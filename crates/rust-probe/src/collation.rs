//! Load Windows ICU explicitly: windows-sys also declares these symbols against
//! icuin.dll, which can win static import resolution when linked with Tauri.
use anyhow::{Result, ensure};
use libloading::os::windows::Library;
use std::{
    ffi::{CString, c_char, c_void},
    ptr,
};
type Open = unsafe extern "C" fn(*const c_char, *mut i32) -> *mut c_void;
type Close = unsafe extern "C" fn(*mut c_void);
type SetStrength = unsafe extern "C" fn(*mut c_void, i32);
type GetSortKey = unsafe extern "C" fn(*const c_void, *const u16, i32, *mut u8, i32) -> i32;
pub struct Collator {
    collator: *mut c_void,
    close: Close,
    sort_key: GetSortKey,
    _library: Library,
}
impl Collator {
    pub fn new() -> Result<Self> {
        let mut locale = [0u16; 85];
        let n = unsafe {
            windows_sys::Win32::Globalization::GetUserDefaultLocaleName(
                locale.as_mut_ptr(),
                locale.len() as i32,
            )
        };
        ensure!(n > 0, "cannot read Windows locale");
        let locale = CString::new(String::from_utf16(&locale[..n as usize - 1])?)?;
        // LOAD_LIBRARY_SEARCH_SYSTEM32 avoids depending on a launcher or PATH copy.
        let library = unsafe { Library::load_with_flags("icu.dll", 0x800)? };
        let open: Open = unsafe { *library.get(b"ucol_open\0")? };
        let close: Close = unsafe { *library.get(b"ucol_close\0")? };
        let strength: SetStrength = unsafe { *library.get(b"ucol_setStrength\0")? };
        let sort_key: GetSortKey = unsafe { *library.get(b"ucol_getSortKey\0")? };
        let mut status = 0;
        let collator = unsafe { open(locale.as_ptr(), &mut status) };
        ensure!(
            status <= 0 && !collator.is_null(),
            "ICU collation error {status}"
        );
        unsafe { strength(collator, 1) };
        Ok(Self {
            collator,
            close,
            sort_key,
            _library: library,
        })
    }
    pub fn key(&self, path: &str) -> Result<Vec<u8>> {
        let wide: Vec<_> = path.encode_utf16().collect();
        let length = i32::try_from(wide.len())?;
        let n =
            unsafe { (self.sort_key)(self.collator, wide.as_ptr(), length, ptr::null_mut(), 0) };
        ensure!(n > 0, "ICU sort key failed");
        let mut key = vec![0; n as usize];
        ensure!(
            unsafe { (self.sort_key)(self.collator, wide.as_ptr(), length, key.as_mut_ptr(), n) }
                == n,
            "ICU sort key changed"
        );
        Ok(key)
    }
}
impl Drop for Collator {
    fn drop(&mut self) {
        unsafe { (self.close)(self.collator) }
    }
}
