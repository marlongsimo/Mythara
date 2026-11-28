# Riftmere für Android

Dieselbe Hülle wie die iOS-App (Capacitor, Ordner `app/`). Sie zeigt den Startbildschirm aus `www/` und lädt dann
das Spiel von riftmere.de (`anmelden.html?app=android`, User-Agent enthält `RiftmereApp/1.0 Android`). Spiel-Updates kommen
also ohne neue App. Es gibt nur eine **APK zum Herunterladen**, keinen Play Store (Entscheidung des Nutzers vom 28.11.).

## Gebaut wird zusammen mit Mac und Windows

Der Workflow `.github/workflows/desktop-build.yml` baut die APK bei jedem Push auf `claude/app-desktop` als Artefakt
(`Riftmere-Android` bzw. `Riftmere-Android-test`). Bei einem neuen Release (Tag `desktop-v…`, siehe `desktop/README.md`)
hängt er sie als **Riftmere-Android.apk** an. Fester Link:
https://github.com/marlongsimo/Mythara/releases/latest/download/Riftmere-Android.apk

## Signatur-Schlüssel (einmalig)

Android verlangt, dass jede Version mit **demselben Schlüssel** signiert ist, sonst lässt sich ein Update nicht über die
alte App installieren. Der Schlüssel liegt nur als GitHub-Secret vor, nie im Repo:

| Secret | Inhalt |
|---|---|
| `ANDROID_KEYSTORE` | Schlüsseldatei `.jks`, als base64 (eine lange Zeile) |
| `ANDROID_KEYSTORE_PASSWORD` | Passwort der Schlüsseldatei |
| `ANDROID_KEY_ALIAS` | `riftmere` |

Eintragen: Repo auf GitHub → **Settings → Secrets and variables → Actions → New repository secret**.
Die `.jks`-Datei und das Passwort zusätzlich sicher aufbewahren (z. B. Passwort-Manager). **Geht der Schlüssel verloren,
kann die App nie mehr per Update ersetzt werden.**

Fehlen die Secrets, signiert der Build mit einem wechselnden Test-Schlüssel: Die APK lässt sich installieren, aber vor jeder
neuen Version muss man die alte App löschen.

## Installieren (für Spieler)

1. Auf dem Handy die Download-Seite öffnen und **Für Android laden** tippen.
2. Datei öffnen. Android fragt, ob der Browser Apps installieren darf: **Einstellungen** → **Zulassen** → zurück → **Installieren**.
3. Google Play Protect warnt evtl. „Unbekannte App“: **Weitere Details** → **Trotzdem installieren**.

Läuft ab Android 7.

## Für Entwickler

```
cd app
npm ci
npx cap sync android
python3 werkzeug/android-icons.py      # Symbole und Startbilder neu (überschreibt res/)
cd android && ./gradlew assembleDebug  # braucht JDK 21 und Android-SDK
```
