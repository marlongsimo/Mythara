# Lokale Freigabe von Inhaltsupdates

Das Werkzeug arbeitet mit lokalen Kopien fertiger Pakete unter Python 3.11 oder neuer. Es baut keine Pakete und hat keine Verbindung zu R2. Verwende ein eigenes Arbeitsverzeichnis. Nur dieses Werkzeug darf während des Tests dessen Zeiger schreiben. Eine Sperre pro Plattform koordiniert parallele Aufrufe.

## Einen Stand testen

Voraussetzung ist ein vollständig freigegebener Vorgänger mit gültigem Zeiger und allen Paketen in `$ROOT/live/ios/`. Lege den neuen Versionsordner in `$QUELLE/ios/` ab. Verwende für jede Version die Ordnerstruktur des Paketbaus mit `<version>/manifest.ios.<version>.json` und allen darin genannten PCK-Dateien.

Beispiel für Bash im Projektstamm mit vorbereiteten lokalen Daten

```bash
ROOT=/tmp/riftmere-probe
QUELLE=godot/build/pakete
V=20261218000000-aabbccd
probe() {
  python3 godot/ci/inhalte_rollout.py --root "$ROOT" --plattform ios --version "$V" "$@"
}
probe stage --quelle "$QUELLE"
# Jetzt den Stand unter $ROOT/staging/ios/ auf Testgeräten prüfen.
probe promote --rollout 10
```

Staging prüft das Manifest und alle Pakete einschließlich Größe, SHA-256, Godot-Version und verbotener Einträge. Der Vorgänger muss den ganzen neuen Build-Bereich abdecken. Prüfe zusätzlich, ob beide Stände zum Server passen. Die Freigabe kopiert die geprüften Bytes aus Staging ohne Neubau. Sie ersetzt ausschließlich den Live-Zeiger atomar, nachdem alle Versionsdaten vorliegen. Bereits vorhandene abweichende Versionsordner blockieren den Vorgang.

Der erste Anteil ist frei wählbar. Bei 0 bis 99 Prozent enthält der Zeiger nur `manifest_v3` als Manifestverweis. Frühere Clients ignorieren ihn. Bei 100 Prozent verwendet das Werkzeug für Build-Grenzen `manifest_v2` und sonst `manifest`. Ein neuer Staging-Lauf nach einer Vollfreigabe legt den neuen Rückfallstand fest.

## Messdaten und Rückkehr

Übergebe pro Version, Plattform und laufender Stufe eine vertrauenswürdige Zusammenfassung. Zähle für `fehler` und `abstuerze` jeweils die Zahl der betroffenen Starts. Als Beispiel dienen hier synthetische Werte.

```bash
cat > "$ROOT/messung.json" <<EOF
{"plattform":"ios","version":"$V","rollout":10,"starts":200,"fehler":8,"abstuerze":1,"zeit":$(date +%s)}
EOF
probe check --messung "$ROOT/messung.json" --rollout 100
```

- `zeit` ist das Messende in Unix-Sekunden. Es darf maximal 15 Minuten zurückliegen und muss zur aktiven Stufe gehören. Ungültige Messdaten brechen den Lauf ohne Zeigerwechsel ab.
- Die lokalen Beispielschwellen greifen ab 100 Starts. Mindestens 5 % fehlerhafte Starts oder mindestens 2 % Abstürze lösen bei jedem `check` automatisch die Rückkehr zum erneut geprüften Vorgänger aus. Dessen Zeiger trägt `manifest_v2` und `rollback: true`. Bereits aktive Clients benötigen unter Umständen einen Neustart.
- Unter 100 Starts bleibt die Stufe bestehen. Ausnahme ist die 0-Prozent-Stufe ohne Teilnehmer. Sie lässt sich mit einer Messung mit null Starts, Fehlern und Abstürzen öffnen.
- Bei gesunden Messwerten erhöht nur ein ausdrücklich angegebenes `--rollout` den Anteil. Für die reine Überwachung einschließlich automatischer Rückkehr verwende `probe check --messung "$ROOT/messung.json"` auch nach Erreichen von 100 Prozent mit aktuellen Werten der neuen Stufe.

Das Werkzeug sammelt keine Telemetrie und läuft nicht dauerhaft. Der Aufrufer muss pro Messfenster einen neuen Check ausführen. Die Messwerte steuern den lokalen Zeiger. Für reale Freigaben müssen Erhebung, Schwellen und Zugriffsrechte separat festgelegt werden.

Die lokale Simulation `python3 godot/ci/inhalte_rollout_test.py` erzeugt alle Testdaten selbst.
