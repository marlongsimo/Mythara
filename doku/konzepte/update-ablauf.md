# Wie Updates live gehen

*Konzept-Chat, 30.11.2026. Grundregeln vom Nutzer (30.11.), Ergänzungen als Vorschlag.*

## Entschieden (Nutzer, 30.11.)
- **Updates** (alles außer Fehlerbehebungen) gehen zu einem **vorher genannten Zeitpunkt automatisch live**.
- Davor läuft für **alle Spieler ein 15-Minuten-Countdown**.
- **Beim Live-Gang werden alle hinausgeworfen** und landen auf der **Willkommensseite**.
- **Fehlerbehebungen** gehen weiter einzeln und ohne Countdown live.

## Ablauf (Vorschlag)
1. **Ankündigung im Newsfeed** mit Datum und Uhrzeit, möglichst einen Tag vorher.
2. **15 Minuten vorher:** ein Band oben im Bildschirm für alle: „Update in 15:00 – bitte bring deine Sachen in Sicherheit.“ Dazu eine Chatzeile.
3. Erinnerungen im Chat bei **10, 5 und 1 Minute**, das Band zählt sekundengenau herunter.
4. **Ab 10 Minuten vorher** lassen sich **keine neuen Instanzen** mehr betreten (Boss-Instanzen, Lichtergrotte, später Rissgrube und Raid), damit niemand mitten im Durchgang hinausfliegt. Laufende Kämpfe gehen weiter.
5. **Bei 0:** Der Server speichert alle Helden, trennt alle Verbindungen, alle landen auf der Willkommensseite mit „Riftmere wird aktualisiert …“.
6. Sobald die neue Fassung läuft, zeigt die Willkommensseite „Neu: …“ mit einem Link zum Newsfeed-Eintrag, und man kann sich wieder einloggen.

## Sicherheit beim Hinauswurf (Vorschlag)
- Wer gerade in einer **Instanz** ist, landet beim nächsten Login **vor dem Eingang**, ohne Verlust. Ein angefangener Durchgang (Grotte, Rissgrube) zählt nicht als verloren; der Eintritt wird erstattet.
- **Handel** zwischen Spielern, der gerade offen ist, wird abgebrochen, beide behalten ihre Sachen.
- Ein laufender **Tod** (Todeshaufen) läuft mit seiner Zeit weiter, die Zeit läuft während der Wartung aber nicht ab (Vorschlag: um die Ausfallzeit verlängern).

## Wer was baut
| Rolle | Aufgabe |
|---|---|
| Systeme | Server-Zeitplan für den Live-Gang, Countdown-Nachrichten an alle, Sperre neuer Instanzen, sauberes Speichern und Trennen, Erstattung angefangener Durchgänge |
| Oberfläche | Countdown-Band, Willkommensseite „wird aktualisiert“ und „Neu: …“ |
| Integration | Zeitpunkt je Ausgabe festlegen, Pipeline löst den Live-Gang zum Zeitpunkt aus |
| Leitstelle | Ankündigung im Newsfeed |

## Offen
- Feste Uhrzeit für Updates (Vorschlag: abends, z. B. 19:00 Uhr, wenn viele online sind und es jemand beobachten kann)?
