# Godot-WebView – Machbarkeitstest (Zweig `claude/godot-webview`)

Stand 11.12.2026 · Rolle „Godot-WebView“. Ziel: das HUD des heutigen Web-Spiels **ohne Nachbau** in der Godot-App,
als durchsichtige WebView über der Godot-Welt. Godot ersetzt nur `realtime/client/src/welt3d` (three.js).

## 1. Gewählte Lösung (iOS)

**Eigene GDExtension `WebAnsicht`** (`src/webansicht.mm`, ~250 Zeilen Objective-C++, godot-cpp `godot-4.5-stable`, läuft ab Godot 4.5, also auch 4.6.2).

- **Kein Fremd-Plugin.** Geprüft: godot-wry (MIT) kann kein iOS; kommerzielle WebView-Plugins scheiden aus. Lizenz: godot-cpp **MIT**, WebKit ist Systembibliothek von iOS, Rest eigener Code.
- `WKWebView` als Unteransicht der Godot-Ansicht, durchsichtig (`opaque=NO`, klarer Hintergrund, kein Scrollen/Federn).
- **Dateien in der App:** Die Seite liegt als `web.zip` im Spielpaket (`res://webansicht/web.zip`) und wird über ein eigenes Schema `riftmere://app/…` ausgeliefert (`WKURLSchemeHandler` liest direkt aus der ZIP). Vorteil gegenüber `file://`: `fetch()` auf eigene JSON-Dateien geht, keine Kopie beim Start, nichts aus dem Netz.
- Benutzerkennung enthält `RiftmereApp` → `index.html` schaltet wie in der heutigen iOS-App auf `viewport-fit=cover` (Safe-Area).
- Stirbt der WebContent-Prozess (Speichernot), lädt die Ansicht neu und meldet `fehler`.
- Gebaut im Workflow `ios-godot-probe.yml` (nur auf diesem Zweig): godot-cpp + Plugin mit `scons platform=ios`, als `.xcframework` (statisch); Godots iOS-Export bindet statische GDExtensions selbst ein.

**Godot-Schnittstelle** (`ClassDB.instantiate("WebAnsicht")`): `oeffnen(zip, seite)`, `js(code)`, `sichtbar_setzen()`, `durchlass_setzen()`, `flaechen_setzen()`, `groesse_punkte()`, `app_speicher_mb()`, `treffer()`; Signale `nachricht(text)`, `geladen`, `fehler(text)`.

**Android (nur Bewertung):** machbar, gleiches Muster. Godot-Android-Plugin v2 (AAR, Kotlin, ohne Engine-Quellen), `android.webkit.WebView` mit durchsichtigem Hintergrund über der `SurfaceView`; Durchlass über `dispatchTouchEvent` → `false` außerhalb der Flächen (das Ereignis geht dann an die Godot-Ansicht). Seite aus der ZIP über `WebViewAssetLoader`/`shouldInterceptRequest`. Aufwand ~1,5–2 Tage.
**Desktop (nur Bewertung):** Godot hat keine System-WebView. Möglich mit godot-wry (MIT, Win/macOS/Linux), aber für den Desktop gibt es das Web-Spiel ohnehin – Empfehlung: Desktop bleibt Browser/Desktop-App wie heute.

## 2. Touch-Weiterleitung

- Die Seite meldet **Trefferflächen** (Rechtecke in CSS-Pixeln = UIKit-Punkten): Raster 24 px mit `elementFromPoint`, dazu alle Bedienelemente (Knöpfe, Fächer …), deren Mitte wirklich sie trifft, dazu deren Eltern mit `pointer-events` ≠ none. Welt = `html`, `body`, `#ez-feld`. Gemeldet bei jeder DOM-Änderung (gebündelt ≤ 60 ms) und 350 ms danach noch einmal (Übergänge).
- Die WebView überschreibt `hitTest`: Punkt in einer Fläche → WebView, sonst `nil` → UIKit gibt die Berührung **unverändert an die Godot-Ansicht**. Dadurch bleiben Ziehen, langes Drücken, Zwei-Finger-Zoom und Kamera-Drehen echte Godot-Gesten (main.gd unverändert).
- Die Flächen setzt die WebView **selbst** (Nachricht `{flaechen:[…]}`), ohne Umweg über Godot.
- Grenzen: Eine Geste, die auf dem HUD beginnt, bleibt im HUD (wie im Browser). Ein Zwei-Finger-Zoom mit einem Finger auf dem HUD geht nicht. Runde Formen zählen als Rechteck (Ecken der Minikarte).

## 3. Brücke

- Seite → Godot: `webkit.messageHandlers.godot.postMessage(JSON)` → Signal `nachricht`.
- Godot → Seite: `js("__bruecke.…(…)")` (`evaluateJavaScript`).
- Testszene misst Rundreisen in beide Richtungen, den Kamera-Takt (16 Zahlen je Bild an die Seite) und die Minikarte als JPEG.

## 4. Test-Seite (Original-HUD)

`bauen_web.mjs` übernimmt `realtime/client/index.html` **unverändert** (nur Netz-/Supabase-/spiel.js-Skripte raus, Hintergrund durchsichtig) und baut `seite/hud_test.ts`, das **die Original-Module** aufruft: `anschluss3D.menue` (= `menue3D`: Leiste, rechte Leiste, Minikarte, Bögen für Leben/Lauf), `chatAnzeigen`, Rucksack über `seitenTab`/`taschenTafel`, Inventar über `inventarVomServer`, `aktionsMenue`, `tatZeigen`. Statt `Spielwelt3D` steht ein Stellvertreter `GodotWelt implements WeltKern`. Bilder und Schriften (323 Dateien) kommen mit in die ZIP (14,9 MB, Skript 4,9 MB – das ist praktisch das ganze Spiel-Skript, weil `welt.ts`/`anschluss.ts` alles ziehen).

`realtime/` wurde nicht geändert. Testszene: `test.tscn` (auf diesem Zweig Startszene): Welt `main.tscn` offline, Godot-HUD ausgeblendet, darüber die WebView. Knopf **„Messlauf“**: je 5 s ohne WebView / WebView ruhig / + Kamera 60 Hz / + Minikarte.

## 5. Messwerte

| Wert | Browser (Chromium, iPhone-quer emuliert) | iPhone (TestFlight) |
|---|---|---|
| Flächen abtasten | 7–8 ms (4× CPU gedrosselt: 31–35 ms) | offen |
| Treffsicherheit (20 000 Zufallspunkte je Zustand) | 99,25 % grund · 98,95 % Rucksack · 99,03 % Chat · 98,42 % Aktionsmenü | offen |
| davon „Welt als HUD“ (Tipp geht verloren) | 0,6–1,0 % (Ecken runder Formen) | |
| davon „HUD als Welt“ (Tipp geht in die Welt) | 0,17–0,57 % (Einblendungen kurz nach dem Öffnen) | |
| FPS ohne / mit WebView | – | offen |
| Speicher App (ohne WebContent-Prozess) | – | offen |
| Brücke Godot→Seite→Godot / Seite→Godot→Seite | – | offen |

## 6. Was wird aus welt3d? (Schnittstelle und Umfang)

**Naht ist schon da:** `welt/anschluss.ts` definiert `WeltKern` (≈15 Felder/Methoden: `gesperrt, hier, held, ort, pfad, laeuft, halt(), profil(), abblenden(), teleportAbreise(), springen?(), versetzen?(), blick?(), kampfNeu?(), mitspielerNeu?() …`) und `MitArt`. Die 2D-Welt (Phaser) und `Spielwelt3D` erfüllen sie beide. Außerhalb von `welt3d/` nutzt der Client nur: `Spielwelt3D`/`welt3dAn` (main.ts), `oberflaeche.ts` (reines HTML, bleibt), `heldbild/heldbild4/teilbild` (Porträt- und Gegenstandsbilder, kleine three-Renderings → bleiben vorerst in der WebView), `grafikStufe` (Einstellung) und Ereignisse `ez-holz`, `ez-berg` … (welt.ts → welt3d-Module).

**welt3d:** 51 Dateien, 5 018 (sehr lange) Zeilen. Drei Sorten:
1. **Spiellogik mit Darstellung vermischt** – `spielwelt.ts` (635: Laufen, Stellen, Aktionsmenü, Folgen, Handeln, Minikarte), `quest3d`, `sammeln3d` (+ holz/berg/fischen/kräuter/lichter/pflanzen), `handwerk3d`, `bank3d`, `haendler3d`, `schiffe3d`, `kampf3d`, `mitspieler`. Die Logik **bleibt JS**; nur ihre Aufrufe an den Motor gehen künftig an Godot.
2. **Reine Darstellung** – `motor`, `welt3d`, `natur`, `bauten`, `deko3d`, `weltglb`, `held3d`, `npc3d`, `leute3d`, `teile`, `amulett`, `spezialfx`, `geschosse3d`, `wetter3d`, `werkstatt` … → entfallen bzw. hat Godot (Welt, Figuren, Kampf gibt es in der Probe schon).
3. **HTML-Schilder an 3D-Punkten** – `schildAn()`/`aufEbene()` setzt HTML über Weltpunkte.

**Vorschlag:** `spielwelt.ts` bekommt statt `Welt3D` ein Interface **`Darsteller`** (≈30–40 Methoden: `boden(px,py)`, `hoehe(x,y)`, `aufEbene(x,y,z)`, `gieren`, `springen`, Figur anlegen/bewegen/animieren/entfernen, Marke, Effekt, Kamera …) mit zwei Umsetzungen: three (Web, wie heute) und **GodotDarsteller** (Brücke). Die Logik liegt dann einmal vor und läuft im Browser wie in der App.

### Langes Drücken / Aktionsmenü (Ergänzung der Leitstelle)
- Menüfenster `aktionsmenue.ts`: **1:1 übernommen** (im Test schon das Original).
- Einträge: **1:1 übernommen**, `menueBei()` in spielwelt.ts bleibt wortgleich. Es fragt vier Dinge „was liegt unter dem Finger“: `motor.boden(px,py)`, `anschluss3D.spielerBei`, `kampfAmSchirm`, `stelleAmSchirm`. **Braucht Brücke:** Godot macht beim Tipp/langen Druck den Treffertest und schickt ein **Treffer-Paket** mit `{px,py, boden:{x,z}, figuren:[{art,id}] }`; der GodotDarsteller beantwortet damit die vier Fragen. Ausführen (`ausfuehren`, `aufheben`, `kampfZiel` …) bleibt Original-Code.
- Schließen „daneben tippen“: `aktionsmenue.ts` hört auf `pointerdown` am Fenster – Godot-Tipps werden deshalb zusätzlich als synthetisches `pointerdown` an die Seite gegeben.

### Anzeigen über der Welt
| Anzeige | heute | Godot-Fassung |
|---|---|---|
| Tätigkeit „Eiche fällen“ … (`#ez-tat`, `tatZeigen`) | HTML | **1:1 übernommen** |
| XP-Drops (skills.ts) | HTML, oberer Rand | **1:1 übernommen** |
| Moment-Hinweis (Kernschlag/Riss), Texte | HTML (`hinweis`) | **1:1 übernommen** |
| Moment-Leuchten der Adern | Shader (three) | **braucht Brücke**: `{moment: id}` → Godot lässt die Stelle leuchten |
| Trefferzahlen (`ez-splat`, `ez-zahl3d`) | HTML an 3D-Punkt (`schildAn`) | **1:1 übernommen + Kamera-Brücke** (Godot schickt je Bild die Kamera-Matrix; im Test gemessen) |
| Lebensbalken (`ez-balken3d`), Sprechblasen, Quest-„!“, Wahl-Knöpfe, Namen am Boden | HTML an 3D-Punkt | **1:1 übernommen + Kamera-Brücke** (+ Höhe: Godot liefert die Ankerhöhe der Figur mit) |
| Leben/Lauf-Bögen, Leiste, Chat, Rucksack, alle Fenster | HTML | **1:1 übernommen** |
| Minikarte | three rendert die Szene von oben | **braucht Brücke**: Empfehlung Godot zeichnet sie selbst genau in das Rechteck, das die Seite für `#ez-karte` meldet (kein Bildtransport); Alternative JPEG alle 1,2 s (im Test gemessen) |
| Laufmarke, Lichtsäule, Treffer-Effekte, Geschosse | three | **Godot zeichnet** (Befehl über die Brücke) |
| Held-Porträt, Gegenstandsbilder | three (offscreen) | vorerst **1:1** in der WebView, später optional Godot |

### Schilder über Figuren im Takt (Frage des Nutzers 11.12.)
Test: Godot schickt jedes Bild die Bildschirmstellen von 50/100/200 Figuren (`__bruecke.schilder`), die Seite setzt die Original-Elemente `.ez-balken3d`/`.ez-splat` in `.ez-ebene3d` wie `schildAn()`; Godot zeichnet rote Referenzpunkte an dieselben Stellen, die Kamera dreht; das Nachhinken wird in Godot-Frames gemessen (Seite meldet je eigenem Bild den zuletzt gesetzten Frame, Rückweg abgezogen).
Browser (emuliert, ohne GPU): JS 0,2/0,3/0,5 ms je Bild für 50/100/200; Bildrate der Seite 61/59/56 (CPU ×4 gedrosselt: 34/21/16) – die Kosten liegen im Zeichnen vieler bewegter Elemente, nicht im JS. Gerätewerte: offen.
Ausweichlösung, falls sichtbar hinkt: nur die Figuren-Schilder zeichnet Godot (CanvasLayer im Original-Stil: Splat-SVG als Textur, Balken 54×6 px, Farben #5fc35a/#e0b040/#d04a3a, Inter 800 15 px mit Rand); Inhalte (Wert, Farbe, sichtbar ja/nein) kommen weiter aus kampf3d.ts/mitspieler.ts als Befehle über die Brücke. ≈ 1,5–2 Tage.

## 7. Aufwand bis zur vollen Umstellung (eine Rolle, Arbeitstage)

| Schritt | Tage |
|---|---|
| Plugin festigen (Tastatur/Chat, Drehen, Safe-Area, Neuladen nach Speichernot, Flächen-Messen nur bei relevanten Änderungen) | 1–1,5 |
| App-Fassung des Clients: `build.mjs`-Eintrag mit GodotDarsteller, ganze Seite (Anmelden, Willkommen, Konto löschen, Datenschutz – alles 1:1 HTML) in der ZIP | 1 |
| `Darsteller`-Interface aus `spielwelt.ts`/`motor` herauslösen, three-Umsetzung bleibt (Web unverändert, Tests grün) | 2–3 |
| GodotDarsteller + Godot-Gegenstück: Figuren, Stellen, Marken, Kamera, Treffer-Paket | 3–4 |
| Fach-Module (Sammeln, Handwerk, Quest, Kampf-Effekte, Schiffe, Wetter …) an den Darsteller | 4–5 |
| Minikarte in Godot, Kamera-Brücke für Schilder | 1 |
| Gerätetests, Feinschliff | 2 |
| **Summe** | **≈ 14–17 Tage**, mit 2–3 Rollen parallel ≈ 7–9 Kalendertage |

Wichtige Folge für die Architektur: Netz, Anmeldung und Spielzustand liegen dann im **Web-Teil** (Original). Godot braucht `Netz.gd`/`Konto.gd` nicht mehr, sondern bekommt den Weltzustand über die Brücke. Das ändert `ARCHITEKTUR.md` (Entscheidung Lead/Leitstelle).

## 8. Bekannte Risiken

- **Speicher:** zwei Prozesse (Godot + WebContent mit 5 MB Skript und WebGL für Porträts). Wert vom Gerät ist entscheidend; der WebContent-Prozess ist im App-Wert nicht enthalten (Xcode-Speicherbericht nötig).
- **Flächen-Messen** läuft im Haupt-Thread der Seite; im echten Spiel ändern Schilder jedes Bild ihr `style` → Beobachter muss diese Ebene auslassen (vorgesehen).
- Statische GDExtension im iOS-Export: im Workflow per Diagnose-Schritt geprüft.
