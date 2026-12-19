# Werkstatt-Schlüssel (Schnittstelle „Server statt App“)

Die Reiter **Gegner** und **Beute und Läden** der Werkstatt fragen den Spielserver nach den wirksamen Werten und lassen dort rechnen und prüfen
(`/werkstatt/daten`, `/werkstatt/pruefen`, `/werkstatt/rechner/…`). Die Schnittstelle ist nur lesend und rechnend, ohne Spielerdaten, und braucht einen Schlüssel.
**Der Schlüssel steht nie in einer Datei, nie im Repo, nie in einem Chat.**

## Wer macht was
| Wer | Was |
|---|---|
| **Julian (Nutzer)** | wählt einen langen Zufallswert (mindestens 32 Zeichen, am besten im Passwort-Manager erzeugt) und legt ihn im Repo unter *Settings → Secrets and variables → Actions* als Secret `WERKSTATT_SCHLUESSEL` an; trägt **denselben Wert** in der Werkstatt ein (nicht im Chat, nicht per E-Mail im Klartext). |
| **Integration** | ergänzt in `.github/workflows/hetzner-ausspielen.yml` im Schritt „Ausspielen“ unter `env` die Zeile `WERKSTATT_SCHLUESSEL: ${{ secrets.WERKSTATT_SCHLUESSEL }}` und im `rift-env`-Block `[ -n "$WERKSTATT_SCHLUESSEL" ] && echo "WERKSTATT_SCHLUESSEL=$WERKSTATT_SCHLUESSEL"`; spielt danach einmal neu aus (Workflow „Hetzner ausspielen“ von Hand starten oder beim nächsten Merge). **Nicht von Hand auf Hetzner eintragen:** das Ausspielen schreibt die Umgebung bei jedem Lauf neu, ein Handeintrag wäre beim nächsten Merge weg. Fehlt die Variable, antwortet die Schnittstelle mit 503 („aus“). |
| **Werkstatt** | speichert ihn im **Mac-Schlüsselbund** (Eintrag „riftmere-werkstatt / werkstatt-schluessel“); außerhalb von macOS in einer verschlüsselten Datei unter `user://`. |

## Eintragen, ersetzen, löschen (Nutzer)
1. Werkstatt öffnen. Beim ersten Öffnen des Reiters **Gegner** oder **Beute und Läden** fragt sie nach dem Schlüssel – eintragen, „Speichern“.
2. Später ändern: unten rechts in der **Statusleiste** auf „● Server-Schlüssel gesetzt“ (bzw. „○ … fehlt“) klicken → neuen Schlüssel eintragen oder „Löschen“.
3. Meldungen: *„Die Schnittstelle ist auf dem Server noch aus“* = das Secret ist noch nicht ausgespielt (siehe oben); *„Der Schlüssel ist falsch“* = Wert stimmt nicht mit dem Server überein; *„Zu viele Anfragen“* = kurz warten (60 je Minute).

## Erneuern (z. B. wenn er sich verbreitet hat oder verloren ging)
Julian ändert das Secret `WERKSTATT_SCHLUESSEL` im Repo, Integration spielt neu aus (Workflow „Hetzner ausspielen“), Julian ersetzt den Wert in der Werkstatt (Schritt 2 oben). Der alte Wert gilt nach dem Ausspielen sofort nicht mehr.

## Was der Schlüssel erlaubt – und was nicht
Erlaubt: Gegner-, Beute- und Ladenwerte lesen, Anpassungen prüfen, Balance und Drops rechnen (nichts wird auf dem Server gespeichert).
Nicht erlaubt: Spielerdaten lesen, Server ändern, Inhalte veröffentlichen (das läuft weiter über einen Pull Request mit dem GitHub-Token der Werkstatt und die Integration).
