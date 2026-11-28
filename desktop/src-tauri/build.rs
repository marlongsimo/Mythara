fn main() {
    // Eigene Befehle, die das Spiel auf riftmere.de aufrufen darf (Freigabe in capabilities/riftmere.json)
    tauri_build::try_build(
        tauri_build::Attributes::new()
            .app_manifest(tauri_build::AppManifest::new().commands(&["vollbild_umschalten", "extern_oeffnen"])),
    )
    .expect("tauri-build fehlgeschlagen");
}
