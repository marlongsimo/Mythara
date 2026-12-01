// Riftmere für Mac und Windows: ein Fenster, das das Spiel von riftmere.de lädt.
// Spiel-Updates kommen so ohne neuen Download. Die Hülle selbst kann fast nichts:
//  - Startseite (www/index.html) prüft die Verbindung und geht dann ins Spiel (…?app=desktop)
//  - Seiten außerhalb von riftmere.de/echtzeit/ (auch Datenschutz, Impressum) öffnen im normalen Browser
//  - F11 (bzw. ⌃⌘F im Mac-Menü) schaltet Vollbild um, Fenstergröße und -lage werden gemerkt
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::{
    webview::{NewWindowResponse, WebviewWindowBuilder},
    AppHandle, Manager, Url, WebviewUrl,
};
use tauri_plugin_dialog::{DialogExt, MessageDialogKind};
use tauri_plugin_opener::OpenerExt;

const FENSTER: &str = "haupt";

/// Wird in jede Seite des Hauptfensters gegeben, bevor deren eigene Skripte laufen.
/// `window.riftmereDesktop` lässt das Spiel die Hülle erkennen (zusätzlich zu `?app=desktop` in der Start-Adresse).
const VORSPANN: &str = r#"(() => {
  if (window.riftmereDesktop) return;
  Object.defineProperty(window, "riftmereDesktop", { value: Object.freeze({ version: "__VERSION__", plattform: "__PLATTFORM__" }) });
  addEventListener("keydown", (e) => {
    if (e.key !== "F11" || e.repeat) return;
    e.preventDefault();
    const ipc = window.__TAURI_INTERNALS__;
    if (ipc) ipc.invoke("vollbild_umschalten").catch(() => {});
  }, true);
})();"#;

/// Wohin eine Adresse gehört: ins Fenster der Hülle, in den normalen Browser oder nirgends.
#[derive(Debug, PartialEq)]
enum Ziel {
    Fenster,
    Browser,
    Nirgends,
}

fn ziel(url: &Url) -> Ziel {
    match url.scheme() {
        // eigene Startseite der Hülle (Mac: tauri://localhost, Windows: http(s)://tauri.localhost)
        "tauri" | "about" | "data" | "blob" => return Ziel::Fenster,
        "mailto" => return Ziel::Browser,
        "http" | "https" => {}
        _ => return Ziel::Nirgends,
    }
    let host = url.host_str().unwrap_or("");
    if host == "tauri.localhost" || host == "localhost" {
        return Ziel::Fenster;
    }
    if host == "mythara-echtzeit.onrender.com" {
        return Ziel::Fenster;
    }
    if host == "riftmere.de" || host == "www.riftmere.de" {
        let pfad = url.path();
        let rechtliches = pfad.ends_with("/datenschutz.html") || pfad.ends_with("/impressum.html");
        if pfad.starts_with("/echtzeit/") && !rechtliches {
            return Ziel::Fenster;
        }
    }
    Ziel::Browser
}

fn im_browser_oeffnen(app: &AppHandle, url: &Url) {
    let _ = app.opener().open_url(url.as_str(), None::<&str>);
}

#[tauri::command]
fn vollbild_umschalten(fenster: tauri::WebviewWindow) {
    if let Ok(an) = fenster.is_fullscreen() {
        let _ = fenster.set_fullscreen(!an);
    }
}

fn fenster_bauen(app: &AppHandle) -> tauri::Result<()> {
    let plattform = if cfg!(target_os = "macos") { "mac" } else if cfg!(windows) { "windows" } else { "linux" };
    let vorspann = VORSPANN
        .replace("__VERSION__", &app.package_info().version.to_string())
        .replace("__PLATTFORM__", plattform);
    let a1 = app.clone();
    let a2 = app.clone();
    // Nur im Debug-Bau (Prüfstand desktop-sw-probe): Start-Adresse über RIFTMERE_TEST_URL, z. B. http://localhost:8765/probe/
    #[cfg(debug_assertions)]
    let start = std::env::var("RIFTMERE_TEST_URL")
        .ok()
        .and_then(|u| u.parse().ok())
        .map(WebviewUrl::External)
        .unwrap_or(WebviewUrl::App("index.html".into()));
    #[cfg(not(debug_assertions))]
    let start = WebviewUrl::App("index.html".into());
    WebviewWindowBuilder::new(app, FENSTER, start)
        .title("Riftmere")
        .inner_size(1440.0, 900.0)
        .min_inner_size(960.0, 600.0)
        .center()
        .background_color(tauri::window::Color(13, 11, 10, 255))
        .initialization_script(vorspann)
        .on_navigation(move |url| match ziel(url) {
            Ziel::Fenster => true,
            Ziel::Browser => {
                im_browser_oeffnen(&a1, url);
                false
            }
            Ziel::Nirgends => false,
        })
        // target="_blank" und window.open: nie ein zweites Fenster, sondern der normale Browser
        .on_new_window(move |url, _| {
            if ziel(&url) != Ziel::Nirgends {
                im_browser_oeffnen(&a2, &url);
            }
            NewWindowResponse::Deny
        })
        .build()?;
    Ok(())
}

/// Windows: Nach einem harten Absturz halten WebView2-Prozesse den Datenordner noch einige Sekunden fest,
/// dann scheitert das Fenster mit „The requested resource is in use“. Deshalb mehrmals mit kurzer Pause neu versuchen.
const VERSUCHE: u32 = 10;
const PAUSE_MS: u64 = 1500;

fn fenster_mit_neuversuch(app: &AppHandle) -> Result<(), String> {
    let mut fehler = String::new();
    for versuch in 1..=VERSUCHE {
        // Nur im Debug-Bau (Absturz-Test): RIFTMERE_TEST_FEHLSTART=n lässt die ersten n Versuche absichtlich scheitern
        #[cfg(debug_assertions)]
        let gewollt = std::env::var("RIFTMERE_TEST_FEHLSTART").ok().and_then(|n| n.parse::<u32>().ok()).unwrap_or(0) >= versuch;
        #[cfg(not(debug_assertions))]
        let gewollt = false;
        let ergebnis = if gewollt { Err("Test: Fehlstart".to_string()) } else { fenster_bauen(app).map_err(|e| e.to_string()) };
        match ergebnis {
            Ok(()) => return Ok(()),
            Err(e) => {
                fehler = e;
                eprintln!("Riftmere: Fenster konnte nicht erstellt werden (Versuch {versuch}/{VERSUCHE}): {fehler}");
                if let Some(f) = app.get_webview_window(FENSTER) {
                    let _ = f.destroy();
                }
                if versuch < VERSUCHE {
                    std::thread::sleep(std::time::Duration::from_millis(PAUSE_MS));
                }
            }
        }
    }
    Err(fehler)
}

#[cfg(target_os = "macos")]
fn mac_menue(app: &AppHandle) -> tauri::Result<()> {
    use tauri::menu::{AboutMetadata, Menu, MenuItem, PredefinedMenuItem as P, Submenu};
    let ueber = AboutMetadata { name: Some("Riftmere".into()), ..Default::default() };
    let menue = Menu::with_items(
        app,
        &[
            &Submenu::with_items(app, "Riftmere", true, &[
                &P::about(app, Some("Über Riftmere"), Some(ueber))?,
                &P::separator(app)?,
                &P::hide(app, Some("Riftmere ausblenden"))?,
                &P::hide_others(app, Some("Andere ausblenden"))?,
                &P::show_all(app, Some("Alle einblenden"))?,
                &P::separator(app)?,
                &P::quit(app, Some("Riftmere beenden"))?,
            ])?,
            // ohne dieses Menü gehen ⌘C/⌘V/⌘A im Chat nicht
            &Submenu::with_items(app, "Bearbeiten", true, &[
                &P::undo(app, Some("Widerrufen"))?,
                &P::redo(app, Some("Wiederholen"))?,
                &P::separator(app)?,
                &P::cut(app, Some("Ausschneiden"))?,
                &P::copy(app, Some("Kopieren"))?,
                &P::paste(app, Some("Einsetzen"))?,
                &P::select_all(app, Some("Alles auswählen"))?,
            ])?,
            &Submenu::with_items(app, "Darstellung", true, &[
                &MenuItem::with_id(app, "neu_laden", "Neu laden", true, Some("CmdOrCtrl+R"))?,
                &MenuItem::with_id(app, "vollbild", "Vollbild ein/aus", true, Some("Ctrl+Cmd+F"))?,
            ])?,
            &Submenu::with_items(app, "Fenster", true, &[
                &P::minimize(app, Some("Im Dock ablegen"))?,
                &P::maximize(app, Some("Zoomen"))?,
                &P::separator(app)?,
                &P::close_window(app, Some("Fenster schließen"))?,
            ])?,
        ],
    )?;
    app.set_menu(menue)?;
    app.on_menu_event(|app, ereignis| {
        let Some(f) = app.get_webview_window(FENSTER) else { return };
        match ereignis.id().as_ref() {
            "vollbild" => vollbild_umschalten(f),
            "neu_laden" => {
                let _ = f.reload();
            }
            _ => {}
        }
    });
    Ok(())
}

fn main() {
    tauri::Builder::default()
        // zweiter Start: vorhandenes Fenster nach vorn holen statt ein zweites Spiel zu öffnen
        .plugin(tauri_plugin_single_instance::init(|app, _, _| {
            if let Some(f) = app.get_webview_window(FENSTER) {
                let _ = f.unminimize();
                let _ = f.show();
                let _ = f.set_focus();
            }
        }))
        .plugin(tauri_plugin_window_state::Builder::default().build())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![vollbild_umschalten])
        .setup(|app| {
            #[cfg(target_os = "macos")]
            mac_menue(app.handle())?;
            if let Err(fehler) = fenster_mit_neuversuch(app.handle()) {
                // statt still abzustürzen: verständliche Meldung, danach beenden
                let h = app.handle().clone();
                app.dialog()
                    .message(format!(
                        "Riftmere konnte nicht starten, weil Windows die Spieldaten noch belegt.\n\n\
                         Bitte einen Moment warten und Riftmere erneut öffnen. Hilft das nicht, den Computer neu starten.\n\n\
                         (Technisch: {fehler})"
                    ))
                    .title("Riftmere")
                    .kind(MessageDialogKind::Error)
                    .show(move |_| h.exit(1));
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("Riftmere konnte nicht starten");
}

#[cfg(test)]
mod tests {
    use super::*;
    fn z(s: &str) -> Ziel {
        ziel(&Url::parse(s).unwrap())
    }
    #[test]
    fn spiel_bleibt_im_fenster() {
        assert_eq!(z("https://riftmere.de/echtzeit/?app=desktop"), Ziel::Fenster);
        assert_eq!(z("https://riftmere.de/echtzeit/anmelden.html"), Ziel::Fenster);
        assert_eq!(z("https://www.riftmere.de/echtzeit/willkommen.html?weiter=x"), Ziel::Fenster);
        assert_eq!(z("tauri://localhost/index.html"), Ziel::Fenster);
        assert_eq!(z("http://tauri.localhost/index.html"), Ziel::Fenster);
    }
    #[test]
    fn anderes_geht_in_den_browser() {
        assert_eq!(z("https://riftmere.de/echtzeit/datenschutz.html"), Ziel::Browser);
        assert_eq!(z("https://riftmere.de/echtzeit/impressum.html"), Ziel::Browser);
        assert_eq!(z("https://riftmere.de/"), Ziel::Browser);
        assert_eq!(z("https://riftmere.de.boese.example/echtzeit/"), Ziel::Browser);
        assert_eq!(z("https://example.com/"), Ziel::Browser);
        assert_eq!(z("mailto:post@riftmere.de"), Ziel::Browser);
    }
    #[test]
    fn fremde_schemata_nirgends() {
        assert_eq!(z("file:///etc/passwd"), Ziel::Nirgends);
        assert_eq!(z("javascript:alert(1)"), Ziel::Nirgends);
    }
}
