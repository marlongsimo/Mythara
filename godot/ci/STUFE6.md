# Riftmere · Verwaltung und Betriebsüberwachung

## Was wohin gehört

| Änderung | Auslieferung |
|---|---|
| Verwaltung und Datenprüfung | Eigener interner Dienst auf dem vollständigen Quellstand. Er hat keinen Zugriff auf Produktionsschlüssel. |
| Geprüfter Entwurf | Git-Patch in einen Testzweig übernehmen. Die betroffenen Datenpakete, Spielregeln und Modelle wie in [Stufe 5](STUFE5.md) prüfen und ausliefern. |
| Messung und Einwilligung | Ein gemeinsamer neuer App-Stand für Android, iOS, Windows und macOS. Ältere Clients spielen ohne Meldungen weiter. Die Messadresse muss beim App-Bau feststehen. |
| Empfänger, Überwachung und Rückkehr | Getrennte Prozesse mit getrennten Rechten. Für diese Dienste ist kein App-Update erforderlich. |
| Desktop- und Mobilabnahme | [Plattformtests](PLATTFORMTEST.md) auf echten Zielsystemen ausführen und mit den jeweiligen Buildnummern dokumentieren. |

## Inhaltswerkstatt starten

Voraussetzungen sind ein vertrauenswürdiger, vollständiger Checkout, Python ab 3.11,
Node 22 mit npm, Git und Godot 4.6.2. Unter Linux im Projektstamm einmal vorbereiten.

```bash
export GODOT=/opt/godot/Godot_v4.6.2-stable_linux.x86_64
npm ci --prefix realtime --include=dev
"$GODOT" --headless --path godot --import
python3 godot/ci/inhalte_admin_test.py
```

Setze `INHALTE_ADMIN_TOKEN` aus einem Passwortmanager oder über eine verdeckte
Eingabe im Terminal. Verwende mindestens 32 zufällige ASCII-Zeichen. Das Beispiel
startet nur einen Prozess und bindet ihn an die lokale Adresse.

```bash
read -rsp 'Zugangsschlüssel ' INHALTE_ADMIN_TOKEN
export INHALTE_ADMIN_TOKEN
python3 godot/ci/inhalte_admin.py --ordner "$HOME/.riftmere/entwurf" --messungen "$HOME/.riftmere/messung"
```

Lokal im Browser `http://127.0.0.1:8975/` öffnen. Für Fernzugriff eine geschützte
Verbindung verwenden, etwa einen SSH-Tunnel zum Dienst oder einen internen
HTTPS-Reverse-Proxy mit zusätzlicher Anmeldung. Die UI erwartet eine eigene
Origin mit `/` und `/api/`. Authorization durchreichen, Protokollierung von Headern
und Anfragen abschalten, Zugriffe begrenzen und HTTP-Anfragen auf 4 MiB beschränken.
Den Dienst als separaten Benutzer mit schreibgeschütztem Projekt betreiben.
Schreibzugriff nur auf privaten Entwurf und temporäre Dateien erlauben.
Keine Zugangsdaten für GitHub, R2 oder die Spieldatenbank mitgeben.
Der Dienst ist für eine vertrauenswürdige Redaktion mit einem gemeinsamen
Entwurf ausgelegt. Der Zugangsschlüssel ersetzt keine getrennten Benutzerrollen.

### Änderungen prüfen

1. Im Browser verbinden und aus 24 freigegebenen Tabellen wählen. Im Formular oder als JSON arbeiten. Änderungen mehrerer Tabellen gemeinsam speichern. Für neue Waffen kann der Assistent aus der lokalen Werkstatt weiterhin direkt einen Patch erzeugen.
2. Speichern aktualisiert nur den Entwurf. Eine zweite, veraltete Sitzung erhält einen Konflikt. Lokale Änderungen vor dem Neuladen sichern. Die Datei `spielschalter.beispiel.json` ist eine Vorlage, keine aktive Eventkonfiguration.
3. Die Prüfung wertet die geänderten Tabellen über Spielmodule und Godot aus. Unbekannte Dateipfade werden abgelehnt. Die Prüfung umfasst keine vollständige Simulation aller Werte, vollständigen Modellimporte oder visuelle Geräteabnahme.
4. Erst danach den Patch herunterladen. Auf demselben Ausgangsstand in einem Testzweig `git apply --check riftmere.patch` und dann `git apply riftmere.patch` ausführen. Den Diff kontrollieren und mit `bash godot/ci/daten_frisch.sh` die Godot-Daten aktualisieren. Bei geänderten Ausgaben die erzeugten Dateien mitprüfen. Die Werkstatt veröffentlicht selbst nichts.
5. Vor einem Wechsel der Basis den Patch sichern und mit einem neuen Entwurfsverzeichnis starten. Die Verwaltung liest ihre Ausgangstabellen beim Start ein. Nach einem Neustart ist eine neue Prüfung erforderlich.

## Meldungen und Überwachung

[Empfänger und Datenschutz](inhalte_messung.md) beschreibt den separaten Dienst
auf Port 8976. Nur dessen Messpfad kommt an die öffentliche HTTPS-Adresse.
Die Variable `INHALTE_MESS_URL` im App-Workflow setzt diese Adresse, zum Beispiel
`https://updates.example.org/inhalte/messung`. Ohne Adresse bleibt die Funktion
deaktiviert. Das optionale Einverständnis gilt nur für die gewählte Adresse.
Die Meldung enthält das Ergebnis eines kompatiblen Updateversuchs in einer
Teilfreigabe. Ein erfolgreicher Download beweist keine anschließende Spielstabilität.

Die Werkstatt liest aus dem angegebenen Messverzeichnis pro Plattform eine
JSON-Datei, zum Beispiel `ios.json`. Der Status basiert auf freiwilligen Meldungen,
ohne Gerätekennung. Ab 100 Meldungen und mindestens fünf Prozent Fehlern
erscheint eine Warnung. Keine Hochstufung und kein automatisches Zurücksetzen
durch diese Meldungen. Bei älteren Messungen als 15 Minuten wird der Status ungültig.

### Automatische Rückkehr mit unabhängigen Messungen

Die Wache läuft getrennt von Empfänger und Verwaltung. Ein geschützter Plan je
Plattform legt Version, Anteil und frühesten zulässigen Messzeitpunkt in Unix-Sekunden
fest. Beispiel eines Plans im reinen Beobachtungsmodus

```json
{"plattform":"ios","version":"20261218000000-aabbccd","rollout":10,"seit":1797552000}
```

```bash
python3 godot/ci/inhalte_wache.py --plan plan.json --messung messung/ios.json --intervall 60
```

Ohne Intervall läuft eine einzelne Prüfung. Fehlende, alte oder nicht zum Plan
passende Daten führen zum Abbruch. Einen Prozesswächter mit Alarm bei Abbruch
einrichten. Bei Stufenwechsel den Plan erneuern und die Wache neu starten.

Für die automatische Rückkehr ist ein unabhängiger, vertrauenswürdiger
Betriebsmonitor erforderlich. Er schreibt die Datei atomar in ein geschütztes
Verzeichnis. Das Format entspricht [ROLLOUT.md](ROLLOUT.md) mit zusätzlichem
Feld `"quelle":"betrieb"` und einer gemessenen ganzzahligen Absturzzahl. Ein
Feldname allein authentifiziert keine Quelle. Nur der Betriebsmonitor darf diese
Datei schreiben. Öffentliche Meldungen dürfen sie nie ersetzen.

1. Im [Rollback-Trockenlauf](ROLLBACK.md) die frühere freigegebene Version und den aktuellen Zeiger prüfen. Im geschützten Plan nur bei gewünschter Vorabfreigabe `ziel` und den exakten Prüfwert `freigabe` ergänzen. Die Freigabe ist an Plattform, Zeiger und Zielmanifest gebunden.
2. Nur diesem separaten Prozess die AWS-CLI und die R2-Zugangsdaten aus dem Rollback-Workflow bereitstellen. Auf Leserechte für die betroffene Plattform und Schreibzugriff auf ihren Zeiger beschränken. Ohne Vorabfreigabe bleiben schlechte Werte eine Warnung.
3. Bei mindestens 100 Starts und mindestens fünf Prozent fehlerhaften Starts oder zwei Prozent Abstürzen prüft die Wache die Build-Grenzen, die Zielpakete und die Freigabe. Nur bei unverändertem Zeiger wird dieser mit If-Match umgestellt. Die Wache endet nach dem Wechsel. Sie erhöht den Anteil nie selbstständig.
4. Vor produktivem Einsatz in einem getrennten Test-Bucket prüfen. Serverstand und Spielstände sind vom Inhaltsrollback unabhängig.

## Die 98 Prozent messen

Die leere Vorlage liegt in `godot/ci/buildquote.csv.example`. Die Endung verhindert
einen Import als Godot-Übersetzung. Extern eine Kopie für den vereinbarten
Berichtszeitraum führen. Eine Zeile je veröffentlichter fachlicher Änderung mit
Nachweis, einschließlich Änderungen mit App-Build. Auswertung mit
`python3 godot/ci/buildquote.py protokoll.csv`. Eine Plattform mit notwendigem
App-Build reicht aus, um die gesamte Änderung als App-Update zu zählen.
