use anyhow::{Context, Result, ensure};
use chrono::DateTime;
use serde_json::{Value, json};
use std::{
    fs,
    os::windows::ffi::OsStrExt,
    path::{Path, PathBuf},
};
use windows_sys::Win32::{
    Foundation::{CloseHandle, HANDLE},
    Storage::FileSystem::{MOVEFILE_REPLACE_EXISTING, MOVEFILE_WRITE_THROUGH, MoveFileExW},
    System::Threading::{CreateMutexW, INFINITE, ReleaseMutex, WaitForSingleObject},
};

pub fn data_dir() -> Result<PathBuf> {
    // Used only by debug smoke tests, never by the distributed executable.
    if cfg!(debug_assertions)
        && let Some(path) = std::env::var_os("WUWA_TAURI_DATA_DIR")
    {
        return Ok(path.into());
    }
    let debug = cfg!(debug_assertions);
    let old = PathBuf::from(std::env::var_os("USERPROFILE").context("USERPROFILE")?)
        .join(if debug { "WwBox-dev" } else { "WwBox" });
    let destination = PathBuf::from(std::env::var_os("LOCALAPPDATA").context("LOCALAPPDATA")?)
        .join(if debug { "WwBoxData-dev" } else { "WwBoxData" });
    migrate_data(&old, &destination)?;
    Ok(destination)
}

const MIGRATION_MARKER: &str = ".userprofile-migration-complete";

fn migrate_data(source: &Path, destination: &Path) -> Result<()> {
    if destination.join(MIGRATION_MARKER).exists() || !source.exists() {
        return Ok(());
    }
    move_missing(source, destination).with_context(|| {
        format!(
            "migrate application data from {} to {}",
            source.display(),
            destination.display()
        )
    })?;
    fs::write(destination.join(MIGRATION_MARKER), b"1")?;
    Ok(())
}

fn move_missing(source: &Path, destination: &Path) -> Result<()> {
    use std::os::windows::fs::MetadataExt;
    if !destination.try_exists()? {
        fs::create_dir_all(
            destination
                .parent()
                .context("migration destination parent")?,
        )?;
        // Renaming preserves the game's resource junctions without copying their targets.
        fs::rename(source, destination)?;
        return Ok(());
    }
    let source_info = fs::symlink_metadata(source)?;
    let destination_info = fs::symlink_metadata(destination)?;
    if !source_info.is_dir()
        || !destination_info.is_dir()
        || source_info.file_attributes() & 0x400 != 0
        || destination_info.file_attributes() & 0x400 != 0
    {
        // Keep the destination authoritative and leave conflicting old data untouched.
        return Ok(());
    }
    for entry in fs::read_dir(source)? {
        let entry = entry?;
        move_missing(&entry.path(), &destination.join(entry.file_name()))?;
    }
    if fs::read_dir(source)?.next().is_none() {
        fs::remove_dir(source)?;
    }
    Ok(())
}

pub fn read(path: &Path) -> Result<Value> {
    Ok(serde_json::from_slice(&fs::read(path)?)?)
}
pub fn write(path: &Path, value: &Value) -> Result<()> {
    fs::create_dir_all(path.parent().context("parent directory")?)?;
    let temp = path.with_extension(format!("{}.tmp", uuid::Uuid::new_v4()));
    fs::write(&temp, serde_json::to_vec_pretty(value)?)?;
    let wide = |p: &Path| {
        p.as_os_str()
            .encode_wide()
            .chain(Some(0))
            .collect::<Vec<_>>()
    };
    let ok = unsafe {
        MoveFileExW(
            wide(&temp).as_ptr(),
            wide(path).as_ptr(),
            MOVEFILE_REPLACE_EXISTING | MOVEFILE_WRITE_THROUGH,
        )
    };
    if ok == 0 {
        let error = std::io::Error::last_os_error();
        let _ = fs::remove_file(temp);
        return Err(error.into());
    }
    Ok(())
}
pub fn settings(dir: &Path) -> Result<Value> {
    let path = dir.join("settings.json");
    let mut value = if path.exists() {
        read(&path)?
    } else {
        json!({})
    };
    ensure!(value.is_object(), "invalid settings");
    for (key, default) in [
        ("gamePath", json!("")),
        ("language", json!("auto")),
        ("theme", json!("auto")),
        ("quality", json!("auto")),
        ("zoom", json!(1.0)),
    ] {
        if value.get(key).is_none() {
            value[key] = default;
        }
    }
    Ok(value)
}
struct AccountsLock(HANDLE);
impl AccountsLock {
    fn new() -> Result<Self> {
        let name: Vec<u16> = "WwBox.Accounts\0".encode_utf16().collect();
        let handle = unsafe { CreateMutexW(std::ptr::null(), 0, name.as_ptr()) };
        ensure!(
            !handle.is_null(),
            "account mutex: {}",
            std::io::Error::last_os_error()
        );
        let lock = Self(handle);
        let status = unsafe { WaitForSingleObject(handle, INFINITE) };
        ensure!(status == 0 || status == 0x80, "account mutex wait failed");
        Ok(lock)
    }
}
impl Drop for AccountsLock {
    fn drop(&mut self) {
        unsafe {
            ReleaseMutex(self.0);
            CloseHandle(self.0);
        }
    }
}
fn valid_uid(uid: &str) -> bool {
    !uid.is_empty() && !uid.starts_with('0') && uid.bytes().all(|b| b.is_ascii_digit())
}
pub fn describe(value: &Value) -> Result<Value> {
    let uid = value["uid"].as_str().context("missing UID")?;
    ensure!(valid_uid(uid), "invalid UID");
    let timestamp = value["capturedAt"]
        .as_str()
        .context("missing capture time")?;
    let parsed = DateTime::parse_from_rfc3339(timestamp)?;
    let ticks = parsed.timestamp() as i128 * 10_000_000
        + parsed.timestamp_subsec_nanos() as i128 / 100
        + 621355968000000000;
    let count = value["count"].as_u64().context("missing count")?;
    let completed = value["completedCount"]
        .as_u64()
        .context("missing completed count")?;
    ensure!(
        value["schemaVersion"] == 3 && value["complete"] == true,
        "unsupported export version"
    );
    ensure!(
        value["achievements"]
            .as_array()
            .is_some_and(|a| a.len() as u64 == count)
            && completed <= count,
        "invalid achievement count"
    );
    Ok(
        json!({"id":format!("{uid}-{ticks}"),"uid":uid,"exportedAt":timestamp,"completedCount":completed,"totalCount":count,"starCount":value["starCount"]}),
    )
}
fn snapshot(path: &Path) -> Result<(Value, Value)> {
    ensure!(
        !fs::symlink_metadata(path)?.file_type().is_symlink(),
        "linked account file"
    );
    let data = read(path)?;
    let entry = describe(&data)?;
    ensure!(
        path.file_stem().and_then(|s| s.to_str()) == entry["uid"].as_str(),
        "account filename mismatch"
    );
    Ok((entry, data))
}
pub fn history(dir: &Path) -> Result<Value> {
    let _lock = AccountsLock::new()?;
    let accounts = dir.join("accounts");
    fs::create_dir_all(&accounts)?;
    let mut entries = fs::read_dir(accounts)?
        .filter_map(|p| snapshot(&p.ok()?.path()).ok().map(|x| x.0))
        .collect::<Vec<_>>();
    entries.sort_by(|a, b| {
        b["id"]
            .as_str()
            .unwrap()
            .split('-')
            .nth(1)
            .cmp(&a["id"].as_str().unwrap().split('-').nth(1))
            .then_with(|| a["uid"].as_str().cmp(&b["uid"].as_str()))
    });
    Ok(json!(entries))
}
pub fn archives(dir: &Path) -> Result<Value> {
    let _lock = AccountsLock::new()?;
    let mut records = serde_json::Map::new();
    let folder = dir.join("accounts");
    fs::create_dir_all(&folder)?;
    for file in fs::read_dir(folder)? {
        let path = file?.path();
        if path.file_name().and_then(|s| s.to_str()) == Some("default.json") {
            records.insert("default".into(), read(&path)?);
        } else if let Ok((entry, data)) = snapshot(&path) {
            records.insert(format!("uid:{}", entry["uid"].as_str().unwrap()), data);
        }
    }
    Ok(Value::Object(records))
}

fn archive_path(dir: &Path, key: &str) -> Result<PathBuf> {
    let name = if key == "default" {
        "default"
    } else {
        let uid = key.strip_prefix("uid:").context("invalid archive key")?;
        ensure!(valid_uid(uid), "invalid archive UID");
        uid
    };
    Ok(dir.join("accounts").join(format!("{name}.json")))
}

pub fn write_archive(dir: &Path, value: &Value) -> Result<()> {
    let _lock = AccountsLock::new()?;
    let key = if value["uid"].is_null() {
        let mut checked = value.clone();
        checked["uid"] = json!("1");
        describe(&checked)?;
        "default".to_owned()
    } else {
        describe(value)?;
        format!("uid:{}", value["uid"].as_str().unwrap())
    };
    write(&archive_path(dir, &key)?, value)
}

pub fn delete_archive(dir: &Path, key: &str) -> Result<()> {
    let _lock = AccountsLock::new()?;
    let path = archive_path(dir, key)?;
    if path.exists() {
        fs::remove_file(path)?;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn migration_preserves_junctions_and_moves_complete_data() {
        let root = std::env::temp_dir().join(uuid::Uuid::new_v4().to_string());
        let old = root.join("profile/WwBox-dev");
        let new = root.join("local/WwBoxData-dev");
        let resources = root.join("game-resources");
        fs::create_dir_all(&resources).unwrap();
        fs::write(resources.join("game.pak"), "game").unwrap();
        fs::create_dir_all(old.join("accounts")).unwrap();
        fs::write(old.join("accounts/default.json"), "archive").unwrap();
        fs::write(old.join("settings.json"), "settings").unwrap();
        junction::create(&resources, old.join("Content")).unwrap();
        migrate_data(&old, &new).unwrap();
        assert!(!old.exists());
        assert_eq!(
            fs::read_to_string(new.join("accounts/default.json")).unwrap(),
            "archive"
        );
        assert!(junction::exists(new.join("Content")).unwrap());
        assert_eq!(
            fs::read_to_string(new.join("Content/game.pak")).unwrap(),
            "game"
        );
        migrate_data(&old, &new).unwrap();
        crate::retention::remove(&root).unwrap();
    }

    #[test]
    fn migration_merges_missing_files_without_overwriting_or_reimporting_conflicts() {
        let root = std::env::temp_dir().join(uuid::Uuid::new_v4().to_string());
        let old = root.join("WwBox");
        let new = root.join("WwBoxData");
        fs::create_dir_all(old.join("accounts")).unwrap();
        fs::create_dir_all(new.join("accounts")).unwrap();
        fs::write(old.join("settings.json"), "old").unwrap();
        fs::write(new.join("settings.json"), "new").unwrap();
        fs::write(old.join("accounts/123.json"), "archive").unwrap();
        migrate_data(&old, &new).unwrap();
        assert_eq!(
            fs::read_to_string(new.join("settings.json")).unwrap(),
            "new"
        );
        assert_eq!(
            fs::read_to_string(old.join("settings.json")).unwrap(),
            "old"
        );
        assert!(new.join("accounts/123.json").exists());
        fs::remove_file(new.join("settings.json")).unwrap();
        migrate_data(&old, &new).unwrap();
        assert!(!new.join("settings.json").exists());
        crate::retention::remove(&root).unwrap();
    }

    #[test]
    fn unified_archives_replace_and_preserve_default() {
        let dir = std::env::temp_dir().join(uuid::Uuid::new_v4().to_string());
        let mut data = json!({"schemaVersion":3,"complete":true,"uid":"12345","capturedAt":"2026-01-01T00:00:00Z","count":0,"completedCount":0,"achievements":[]});
        write_archive(&dir, &data).unwrap();
        let mut default = data.clone();
        default["uid"] = Value::Null;
        write_archive(&dir, &default).unwrap();
        data["capturedAt"] = json!("2025-01-01T00:00:00Z");
        write_archive(&dir, &data).unwrap();
        let records = archives(&dir).unwrap();
        assert_eq!(records["uid:12345"], data);
        assert_eq!(records["default"], default);
        let mut partial = data.clone();
        partial["complete"] = json!(false);
        assert!(write_archive(&dir, &partial).is_err());
        assert_eq!(archives(&dir).unwrap()["uid:12345"], data);
        partial = data.clone();
        partial["schemaVersion"] = json!(2);
        assert!(write_archive(&dir, &partial).is_err());
        partial = data.clone();
        partial["uid"] = json!(12345);
        assert!(write_archive(&dir, &partial).is_err());
        assert_eq!(history(&dir).unwrap().as_array().unwrap().len(), 1);
        let mut invalid = data.clone();
        invalid["uid"] = json!("../bad");
        assert!(write_archive(&dir, &invalid).is_err());
        assert!(delete_archive(&dir, "uid:../bad").is_err());
        delete_archive(&dir, "uid:12345").unwrap();
        assert!(archives(&dir).unwrap().get("uid:12345").is_none());
        assert_eq!(archives(&dir).unwrap()["default"], default);
        fs::remove_dir_all(dir).unwrap();
    }
}

pub fn resolved_language(language: wuwa_protocol::Language) -> String {
    if language != wuwa_protocol::Language::Auto {
        return language.as_str().to_owned();
    }
    let locale = winreg::RegKey::predef(winreg::enums::HKEY_CURRENT_USER)
        .open_subkey("Control Panel\\International")
        .ok()
        .and_then(|k| k.get_value::<String, _>("LocaleName").ok())
        .unwrap_or_else(|| "en".into());
    let language = if locale.starts_with("zh") {
        if locale == "zh-CN" { "zh-CN" } else { "zh-TW" }
    } else {
        locale.split('-').next().unwrap_or("en")
    };
    if [
        "zh-CN", "zh-TW", "en", "ja", "ko", "de", "es", "fr", "pt", "th",
    ]
    .contains(&language)
    {
        language
    } else {
        "en"
    }
    .to_owned()
}
