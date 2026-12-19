# Inhaltsupdates auf Desktop und Mobilgeräten prüfen

## Desktop

Der Workflow **Godot Inhaltsupdates auf Desktop-Systemen** startet bei passenden Pull Requests oder manuell auf Ubuntu, Windows und macOS. Jede Plattform lädt den nativen Godot-Editor 4.6.2. Die Tests laufen ohne Grafikfenster mit dem echten Inhaltslader und einem kleinen Testprojekt. Sie erzeugen weder App-Exporte noch Veröffentlichungen.

Für eine lokale Probe mit Python ab 3.11 setze `GODOT` auf den absoluten Programmpfad. Unter Windows verwende die Variante `_console.exe`. Bei einem Programm namens `godot` im Suchpfad kann die Variable entfallen.

```sh
python3 godot/ci/inhalte_http_test.py
python3 godot/ci/inhalte_geraet_test.py
```

Der erste Test startet einen HTTP-Server auf der lokalen Loopback-Adresse und erzeugt ein eigenes zufälliges Godot-Profil. Der Test kontrolliert die native Plattformkennung, unbekannte Formate, falsche Engine- und Build-Versionen, gestaffelte Freigaben, einen beschädigten Download bei unveränderter Dateigröße und den Rückfall bei fehlendem Manifest. Ein neuer Animationsclip bewegt ein Testobjekt. Eine zweite Paketversion ändert den HUD-Abstand von 13 auf 9. Der Wechsel wird nach dem Neustart geprüft. Anschließend muss ein weiterer Prozess bei geschlossenem Server die zurückgerollten Werte und die Animation aus dem Cache verwenden. Der zweite Test simuliert die Ausgabe der Gerätewerkzeuge.

## Physische Testgeräte

Verwende ein entsperrtes, gekoppeltes Testgerät mit installiertem Entwicklungsbuild und eigenem Test-Endpunkt. Die Routine beendet die laufende App und startet sie neu. Vorher den Spielstand sichern. Sie installiert nichts, löscht keine App-Daten und schaltet das Netzwerk nicht um. Die App kontaktiert ihren eingebauten Inhaltsserver.

- Android benötigt USB-Debugging, `adb` und einen Build, dessen App-Verzeichnis mit `run-as` lesbar ist.
- iOS benötigt macOS mit Xcode und `xcrun devicectl`, aktivierten Entwicklermodus und einen lesbaren App-Datencontainer. Store-Builds können den Zugriff verweigern.
- Halte die zum installierten Build gehörige Datei `daten/inhalte_manifest_basis.json` mit Build-Nummer bereit. Die Beispiele verwenden Platzhalter für die Gerätekennung und die zuvor veröffentlichte Testversion. Bei abweichender App-ID ergänze `--app`.

```sh
python3 godot/ci/inhalte_geraet.py android --geraet "$SERIE" --basis "$ANDROID_BASIS" --version "$ZIEL"
python3 godot/ci/inhalte_geraet.py ios --geraet "$UDID" --basis "$IOS_BASIS" --version "$ZIEL"
```

1. Wähle eine neue Testversion mit mindestens einem geänderten Paket. Starte die passende Routine. Bestätige bei Bedarf die Ladeabfrage auf dem Gerät. Bleibe bis zum Abschluss im Startbildschirm. Die Routine erwartet einen frischen Abschlussmarker und prüft das gespeicherte Manifest, die Build-Grenzen sowie Größe und SHA-256 aller gegenüber dem Basisstand geänderten Pakete.
2. Schalte WLAN und mobile Daten am Gerät aus und wiederhole den Aufruf per USB. Vergleiche zusätzlich den sichtbaren Diagnosestand in der App. Die Routine selbst erkennt weder die Netzverbindung noch die angezeigte Spielwelt.
3. Stelle die Verbindung wieder her. Biete im Testsystem einen inkompatiblen Folgestand an. Verwende weiterhin die zuletzt akzeptierte Version als Erwartungswert und kontrolliere zusätzlich die Ablehnung in der App-Diagnose.
4. Biete einen freigegebenen älteren Stand als Rollback an. Ersetze den erwarteten Versionswert durch dessen Kennung und ergänze `--rollback`. Wiederhole die Prüfung nach einem weiteren Neustart. Der Marker muss genau zur lokalen Basisversion und Build-Nummer passen.

Der Gerätecheck kontrolliert den gespeicherten Zustand. Ein bereits vorhandener Cache allein beweist weder einen neuen Download noch das erfolgreiche Einhängen im Spiel. Für den Nachweis der tatsächlichen Darstellung gehört die Sichtprüfung der geänderten Inhalte auf dem Gerät zur Abnahme.
