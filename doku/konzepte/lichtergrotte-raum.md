# Lichtergrotte als Raum in der Spielwelt: Plan

*08.12.2026, Entscheidung von Julian: Die Grotte soll als Raum in die Spielwelt, mit dem eigenen Helden, den man direkt steuert.* Ergänzt `lichtergrotte.md`. Die Regeln, der Server und das eigene 3D-Fenster stehen schon und bleiben als Rückfall (Handy, schwache Geräte, Tests).

## Wie es technisch laufen soll

1. **Ein Ort in der Welt.** Eine Höhle von etwa 26 × 20 Feldern am Rand des Rabenmoors, mit Eingang. Dort läuft der Held mit der normalen Steuerung. Der Server nimmt statt des eigenen Raumes die Weltstelle des Helden (`wx`, `wy`) minus den Ursprung der Höhle. Die Regeln (`shared/lichtergrotte.ts`) bleiben unverändert, nur die Eingabe kommt von dort.
2. **Dynamisches Spiel im Weltbild.** Seelenlichter, Kristalle, Irrwisch und die Zustände der Laternen und Bindesteine zeichnet der Browser als Modelle in die Weltszene. Der Server schickt weiter den Stand (privat, nur an den, der spielt). Jeder sieht nur seine eigenen Lichter. Die Höhle selbst (Fels, Pilze, Wasser, Laternen und Steine als feste Schmuckstücke) ist für alle gleich.
3. **Antippen im Weltbild.** Der Irrwisch wird in der Weltszene angetippt (Auswahl wie bei Gegnern).
4. **Anzeige.** Der Streifen oben (Zeit, Trage, Laternen, Punkte) bleibt als kleines Overlay.
5. **Ein- und Ausgang.** Liam zahlt den Eintritt, der Held läuft zum Eingang, der Durchgang beginnt, sobald er in der Höhle steht. Wer sie verlässt, beendet den Durchgang.

## Was von wem gebraucht wird

| Rolle | Aufgabe |
|---|---|
| **Welt** | Die Höhle am Rabenmoor anlegen: flacher Boden, Wände, Eingang, Wasserbecken (nicht begehbar), Platz für 5 Laternen und 4 Bindesteine. Koordinaten und Maße melden. Liams Platz davor, Lichtkiste daneben. |
| **Figuren** | Schmuckstücke in die Bibliothek eintragen (Einträge `lg_*` liegen vor), Wasserfläche, Stimmung (dunkel, Lichter als Hauptquelle). |
| **Systeme (hier)** | Server nimmt die Weltstelle, Browser zeichnet die Modelle in der Weltszene, Antippen, Ein- und Ausgang, Tests. |

Ohne den Ort der Höhle kann ich im Weltbild nicht weiterbauen. Bis dahin läuft die Grotte im eigenen Fenster.

## Reihenfolge

1. Welt legt die Höhle an (Ursprung, Maße, Eingang melden).
2. Server: Weltstelle statt Raumstelle, Ein- und Ausgang, Tests.
3. Browser: Modelle in der Weltszene, Antippen, Stimmung.
4. Probelauf in der Admin-Welt, Abgleich mit dem Fenster, Feinschliff.

## Grober Aufwand

Server und Tests etwa 2 Tage. Browser in der Weltszene etwa 3 bis 4 Tage, weil er in den Hauptmotor eingreift. Welt: die Höhle selbst, Aufwand liegt bei Welt.
