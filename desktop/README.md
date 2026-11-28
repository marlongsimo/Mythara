# Riftmere für Mac und Windows

Ein kleines Programm, das Riftmere in einem eigenen Fenster öffnet. Das Spiel selbst kommt weiter von
riftmere.de. Updates des Spiels kommen also **ohne neuen Download** an. Neu herunterladen muss man nur,
wenn sich am Programm selbst etwas ändert (selten).

- Fenster mit Titel „Riftmere“ und eigenem Symbol. Größe und Lage werden gemerkt.
- **Vollbild:** F11 (Mac zusätzlich Menü *Darstellung → Vollbild* oder ⌃⌘F).
- Datenschutz, Impressum und alle Seiten außerhalb des Spiels öffnen im normalen Browser.
- Ohne Internet erscheint ein Hinweis, und das Programm versucht es alle paar Sekunden neu.
- Das Spiel erkennt das Programm an `?app=desktop` in der Start-Adresse und an `window.riftmereDesktop`
  (`{ version, plattform: "mac" | "windows" }`).

## Testbuild ausprobieren

1. Auf GitHub: **Actions → Desktop-Build** → oberster grüner Lauf öffnen.
2. Ganz unten unter **Artifacts** liegen `Riftmere-Mac-unsigniert` und `Riftmere-Windows` (ZIP-Dateien, man muss bei GitHub angemeldet sein).
3. ZIP entpacken und wie unten beschrieben installieren.

**Mac (unsignierter Testbuild):** `.dmg` öffnen, Riftmere in den Ordner *Programme* ziehen, starten.
macOS meldet „Riftmere kann nicht geöffnet werden“. Dann: **Systemeinstellungen → Datenschutz & Sicherheit**,
ganz nach unten scrollen, bei „Riftmere wurde blockiert“ auf **Dennoch öffnen** klicken und bestätigen.
Das ist nur nötig, solange die Mac-Datei nicht signiert ist (siehe unten).

## Windows: Hinweis „Unbekannter Herausgeber“

Die Windows-Datei ist bewusst **nicht signiert** (ein Zertifikat kostet jährlich Geld). Deshalb warnt Windows beim ersten Start:

1. Der Browser (z. B. Edge) meldet evtl. „wird nicht häufig heruntergeladen“: auf **…** → **Beibehalten** → **Trotzdem beibehalten**.
2. Beim Öffnen von `Riftmere-Windows-Setup.exe` erscheint „Der Computer wurde durch Windows geschützt“:
   auf **Weitere Informationen** klicken, dann **Trotzdem ausführen**.
3. Das Setup installiert Riftmere ohne Administrator-Rechte. Danach steht Riftmere im Startmenü.

Die `.msi` ist dieselbe App für Firmen-PCs bzw. Installation mit Administrator-Rechten. Für alle anderen: die `.exe`.

## Mac signieren und notarisieren (einmalig einrichten)

Damit Mac-Nutzer Riftmere ohne Warnung öffnen können, muss die Datei mit deinem Apple-Konto signiert werden.
Du brauchst: deinen Mac, das Apple-Developer-Konto (dasselbe wie für die iOS-App) und Zugriff auf die
GitHub-Einstellungen des Repos. Dauer etwa 15 Minuten.

### 1. Zertifikatsanfrage auf dem Mac erstellen
1. Programm **Schlüsselbundverwaltung** öffnen (Spotlight: „Schlüsselbund“).
2. Menü **Schlüsselbundverwaltung → Zertifikatsassistent → Zertifikat einer Zertifizierungsinstanz anfordern …**
3. E-Mail und Namen eintragen, **„Auf der Festplatte sichern“** wählen → Fortfahren → Datei auf dem Schreibtisch sichern.

### 2. „Developer ID Application“-Zertifikat bei Apple holen
1. https://developer.apple.com/account/resources/certificates öffnen und anmelden.
2. Auf **+** klicken, **Developer ID Application** auswählen → Continue.
   (Nur der Kontoinhaber, „Account Holder“, darf das. Falls ausgegraut: mit dem Konto des Inhabers anmelden.)
3. Bei *Profile Type* **G2 Sub-CA** lassen, die Datei vom Schreibtisch hochladen → Continue → **Download**.
4. Die heruntergeladene `.cer`-Datei doppelklicken. Sie landet in der Schlüsselbundverwaltung.

### 3. Zertifikat als Datei exportieren
1. In der Schlüsselbundverwaltung links **Anmeldung**, oben **Meine Zertifikate** wählen.
2. Rechtsklick auf **Developer ID Application: …** → **Exportieren …** → Format **.p12** → sichern.
3. Ein **Passwort** vergeben und merken (das ist gleich `APPLE_CERTIFICATE_PASSWORD`).
4. Programm **Terminal** öffnen und eingeben (Dateiname anpassen):
   `base64 -i ~/Desktop/Zertifikate.p12 | pbcopy`
   Jetzt liegt der Inhalt in der Zwischenablage.

### 4. In GitHub eintragen
Repo auf GitHub → **Settings → Secrets and variables → Actions → New repository secret**:

| Name | Inhalt |
|---|---|
| `APPLE_CERTIFICATE` | Einfügen (⌘V) aus Schritt 3.4 |
| `APPLE_CERTIFICATE_PASSWORD` | Das Passwort aus Schritt 3.3 |

**Notarisierung** (Apple prüft die Datei automatisch): Dafür nimmt der Build den App-Store-Connect-Schlüssel,
der für die iOS-App schon eingetragen ist (`ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8`). Es ist also meist **nichts weiter nötig**.
Nur falls es den nicht gibt, stattdessen eintragen:

| Name | Inhalt |
|---|---|
| `APPLE_ID` | E-Mail deines Apple-Kontos |
| `APPLE_PASSWORD` | Ein **App-spezifisches Passwort**: https://account.apple.com → Anmeldung und Sicherheit → App-spezifische Passwörter → „+“ |
| `APPLE_TEAM_ID` | Team-ID (10 Zeichen, steht unter https://developer.apple.com/account → Mitgliedschaft) |

Die Datei `.p12` danach vom Schreibtisch löschen. Schlüssel und Passwörter **nie** in Dateien oder in den Chat schreiben.

Fertig. Ab dem nächsten Build ist die Mac-Datei signiert und notarisiert. Ohne diese Secrets baut GitHub weiter einen unsignierten Testbuild.

## Neue Version veröffentlichen

So geht es auf GitHub, ganz ohne Kommandozeile (etwa 1 Minute, danach baut GitHub etwa 10 Minuten):

1. Repo auf GitHub öffnen → rechts **Releases** → **Draft a new release**.
2. **Choose a tag** anklicken, `desktop-v1.0.0` eintippen (bei späteren Versionen die neue Nummer) → **Create new tag**.
3. **Target:** den Zweig `claude/app-desktop` wählen (später den Zweig, auf dem `desktop/` liegt).
4. Titel z. B. „Riftmere 1.0.0“. Text und Dateien leer lassen, die trägt GitHub selbst ein.
5. **Publish release** klicken.

Dann startet unter **Actions → Desktop-Build** ein Lauf. Ist er grün, hängen am Release die Dateien, immer unter denselben Namen:

- https://github.com/marlongsimo/Mythara/releases/latest/download/Riftmere-Mac.dmg
- https://github.com/marlongsimo/Mythara/releases/latest/download/Riftmere-Windows-Setup.exe
- https://github.com/marlongsimo/Mythara/releases/latest/download/Riftmere-Windows.msi
- https://github.com/marlongsimo/Mythara/releases/latest/download/Riftmere-Android.apk (Android-App, siehe `app/ANDROID.md`)

Auf diese Adressen zeigt die Download-Seite (Vorschlag in `download-seite/download.html`, Integration stellt sie als `echtzeit/download.html` live), sie muss also bei neuen Versionen nicht geändert werden.

## Für Entwickler

```
cd desktop
npm ci
npm run dev        # Fenster zum Ausprobieren (Linux braucht libwebkit2gtk-4.1-dev)
npm run icons      # Symbole neu aus img/app/mythara-512.png erzeugen
cd src-tauri && cargo test   # Regeln: was im Fenster bleibt, was in den Browser geht
```

- `src-tauri/src/main.rs` – Fenster, Link-Regeln, Vollbild, Mac-Menü
- `src-tauri/capabilities/riftmere.json` – riftmere.de darf nur „Vollbild umschalten“ aufrufen, sonst nichts
- `www/index.html` – Startseite im Programm (Verbindungsprüfung, dann weiter ins Spiel)
- `.github/workflows/desktop-build.yml` – Build für Mac und Windows, Release bei Tag `desktop-v*`
