use base64::Engine;
use serde_json::{Value, json};
use std::{
    fs,
    path::{Path, PathBuf},
};

pub fn valid(path: &Path) -> bool {
    path.is_file()
        && path.parent().is_some_and(|r| {
            r.join("Client/Binaries/Win64/Client-Win64-Shipping.exe")
                .is_file()
        })
}
pub fn wegame(path: &Path) -> bool {
    crate::wegame::is_wegame(path)
}
pub fn detect(saved: &str) -> Option<String> {
    let mut paths = vec![PathBuf::from(saved)];
    for hive in [
        winreg::enums::HKEY_LOCAL_MACHINE,
        winreg::enums::HKEY_CURRENT_USER,
    ] {
        for key in [
            "SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall",
            "SOFTWARE\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall",
        ] {
            if let Ok(root) = winreg::RegKey::predef(hive).open_subkey(key) {
                for sub in root.enum_keys().flatten() {
                    if let Ok(key) = root.open_subkey(sub) {
                        let name: String = key.get_value("DisplayName").unwrap_or_default();
                        if (name.contains("Wuthering") || name.contains("鸣潮"))
                            && let Ok(location) = key.get_value::<String, _>("InstallLocation")
                        {
                            let root = PathBuf::from(location);
                            paths.push(root.join("Wuthering Waves.exe"));
                            paths.push(root.join("Wuthering Waves Game/Wuthering Waves.exe"));
                        }
                    }
                }
            }
        }
    }
    for drive in 'C'..='H' {
        for suffix in [
            "Program Files/Wuthering Waves/Wuthering Waves Game",
            "Wuthering Waves/Wuthering Waves Game",
            "WeGameApps/rail_apps/Wuthering Waves(2002137)",
        ] {
            paths.push(PathBuf::from(format!(
                "{drive}:/{suffix}/Wuthering Waves.exe"
            )));
        }
    }
    paths
        .into_iter()
        .find(|p| valid(p))
        .map(|p| p.to_string_lossy().into_owned())
}
pub fn quality(path: &Path) -> Option<Value> {
    if !valid(path) {
        return None;
    }
    let root = path.parent()?;
    let tiers: Vec<_> = ["hd", "sd", "uhd"]
        .into_iter()
        .filter(|tier| {
            fs::read_dir(root.join("Client/Content").join(tier.to_uppercase())).is_ok_and(|files| {
                files.flatten().any(|f| {
                    f.path().extension().is_some_and(|e| e == "pak")
                        && f.path().with_extension("sig").is_file()
                        && f.metadata().is_ok_and(|m| m.len() > 0)
                })
            })
        })
        .collect();
    let state = root
        .parent()
        .and_then(|p| fs::read_to_string(p.join("kr_game_cache/platform_ui_state.bin")).ok())
        .and_then(|s| {
            base64::engine::general_purpose::STANDARD
                .decode(s.trim())
                .ok()
        })
        .and_then(|mut b| {
            b.iter_mut().for_each(|v| *v ^= 0x63);
            serde_json::from_slice::<Value>(b.strip_prefix(&[239, 187, 191]).unwrap_or(&b)).ok()
        });
    let mut selected = state
        .and_then(|v| {
            let active = &v["activeGameScope"];
            [
                if active["gameIdentity"] == "Aki" {
                    active
                } else {
                    &Value::Null
                },
                &v["recentGames"]["Aki"],
            ]
            .into_iter()
            .filter_map(|s| s["bundleName"].as_str().map(str::to_lowercase))
            .find(|s| ["sd", "hd", "uhd"].contains(&s.as_str()))
        })
        .or_else(|| tiers.first().map(|s| s.to_string()));
    if selected.is_none()
        && let Ok(manifest) = crate::storage::read(&root.join("launcherDownloadConfig.json"))
        && let Some(bundles) = manifest["bundles"].as_object()
    {
        let choices: Vec<_> = bundles
            .keys()
            .map(|s| s.to_lowercase())
            .filter(|s| ["sd", "hd", "uhd"].contains(&s.as_str()))
            .collect();
        if choices.len() == 1 {
            selected = choices.into_iter().next();
        }
    }
    Some(json!({"selected":selected,"localTiers":tiers,"wegame":wegame(path)}))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn launcher_cache_quality_and_installed_tiers() {
        let root = std::env::temp_dir().join(uuid::Uuid::new_v4().to_string());
        let game = root.join("game/Wuthering Waves.exe");
        fs::create_dir_all(root.join("game/Client/Binaries/Win64")).unwrap();
        fs::write(&game, b"fixture").unwrap();
        fs::write(
            root.join("game/Client/Binaries/Win64/Client-Win64-Shipping.exe"),
            b"fixture",
        )
        .unwrap();
        fs::create_dir_all(root.join("kr_game_cache")).unwrap();
        let bytes: Vec<_> = br#"{"activeGameScope":{"gameIdentity":"Aki","bundleName":"UHD"}}"#
            .iter()
            .map(|b| b ^ 0x63)
            .collect();
        fs::write(
            root.join("kr_game_cache/platform_ui_state.bin"),
            base64::engine::general_purpose::STANDARD.encode(bytes),
        )
        .unwrap();
        assert_eq!(quality(&game).unwrap()["selected"], "uhd");
        fs::remove_file(root.join("kr_game_cache/platform_ui_state.bin")).unwrap();
        fs::create_dir_all(root.join("game/Client/Content/SD")).unwrap();
        fs::write(root.join("game/Client/Content/SD/data.pak"), b"data").unwrap();
        fs::write(root.join("game/Client/Content/SD/data.sig"), b"sig").unwrap();
        let detected = quality(&game).unwrap();
        assert_eq!(detected["selected"], "sd");
        assert_eq!(detected["localTiers"], json!(["sd"]));
        fs::remove_dir_all(root).unwrap();
    }
}
