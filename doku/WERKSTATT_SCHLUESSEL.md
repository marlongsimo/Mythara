# Werkstatt-Schlüssel (Schnittstelle „Server statt App“)

Die Reiter **Gegner** und **Beute und Läden** der Werkstatt fragen den Spielserver nach den wirksamen Werten und lassen dort rechnen und prüfen
(`/werkstatt/daten`, `/werkstatt/pruefen`, `/werkstatt/rechner/…`). Die Schnittstelle ist nur lesend und rechnend, ohne Spielerdaten, und braucht einen Schlüssel.
**Der Schlüssel steht nie in einer Datei, nie im Repo, nie in einem Chat.**

## Wer macht was
| Wer | Was |
|---|---|
| **Integration** | erzeugt einen langen Zufallswert (mindestens 32 Zeichen) und trägt ihn auf Hetzner als Umgebungsvariable `WERKSTATT_SCHLUESSEL` des Spielservers ein (dort, wo auch die anderen Geheimnisse des Servers liegen); startet den Server neu. Fehlt die Variable, antwortet die Schnittstelle mit 503 („aus“). |
| **Julian (Nutzer)** | bekommt den Wert **einmal auf einem sicheren Weg** (nicht im Chat, nicht per E-Mail im Klartext; z. B. Passwort-Manager oder persönlich) und trägt ihn in der Werkstatt ein. |
| **Werkstatt** | speichert ihn im **Mac-Schlüsselbund** (Eintrag „riftmere-werkstatt / werkstatt-schluessel“); außerhalb von macOS in einer verschlüsselten Datei unter `user://`. |

## Eintragen, ersetzen, löschen (Nutzer)
1. Werkstatt öffnen. Beim ersten Öffnen des Reiters **Gegner** oder **Beute und Läden** fragt sie nach dem Schlüssel – eintragen, „Speichern“.
2. Später ändern: unten rechts in der **Statusleiste** auf „● Server-Schlüssel gesetzt“ (bzw. „○ … fehlt“) klicken → neuen Schlüssel eintragen oder „Löschen“.
3. Meldungen: *„Die Schnittstelle ist auf dem Server noch aus“* = Integration hat den Schlüssel noch nicht gesetzt; *„Der Schlüssel ist falsch“* = Wert stimmt nicht mit dem Server überein; *„Zu viele Anfragen“* = kurz warten (60 je Minute).

## Erneuern (z. B. wenn er sich verbreitet hat oder verloren ging)
Integration erzeugt einen neuen Wert, setzt ihn auf Hetzner und startet den Server neu; Julian ersetzt ihn in der Werkstatt (Schritt 2). Der alte Wert gilt sofort nicht mehr.

## Was der Schlüssel erlaubt – und was nicht
Erlaubt: Gegner-, Beute- und Ladenwerte lesen, Anpassungen prüfen, Balance und Drops rechnen (nichts wird auf dem Server gespeichert).
Nicht erlaubt: Spielerdaten lesen, Server ändern, Inhalte veröffentlichen (das läuft weiter über einen Pull Request mit dem GitHub-Token der Werkstatt und die Integration).
