# Handwerk in zwei Berufe teilen: Holzkunst und Schneiderei (Big Update)

Stand 09.12.2026 · Rolle „Big Update“ · Konzept zur Freigabe durch den Nutzer · Spielcode unberührt.
Auftrag der Leitstelle: Handwerk etwa hälftig teilen, nicht zu feingliedrig. Zuordnung aller 114 Handwerk-Rezepte steht in `handwerk-rezepte.csv` (Rezept, Ergebnis, Gruppe, Station, Stufe, neuer Beruf).

## Kurzfassung (Wichtigstes zuerst)

- **Teilung wie vorgeschlagen:** **Holzkunst** (*Woodcraft*): Fernkampf- und Magiewaffen aus Holz. **Schneiderei** (*Tailoring*): Garn, Stoff, Leder und die leichte Rüstung. Mit Schmieden (Nahkampf) sind alle drei Kampfstile abgedeckt.
- **Heute ist es fast schon geteilt:** 64 Rezepte gehen an Holzkunst, 50 an Schneiderei. Beide reichen von Stufe 1 bis 71 bzw. 73 (heutiges Maximum 73). Die Teilung braucht **keine neuen Rezepte**, nur Umzug.
- **Ungleichgewicht, das man beheben sollte:** Holzkunst hat viele Rezepte, aber nur ~26 Endprodukte (21 Waffen plus Quest- und Angelzeug); die übrigen 21 sind Zwischenstufen („Bogen ungespannt“, „spannen“). Schneiderei hat 50 Endprodukte. Vorschlag: Holzkunst bekommt **12 Werkzeug-Rezepte** (Holzbeil und Spitzhacke je 6 Stufen, alle Gegenstände gibt es schon), Schneiderei **2 Einsteiger-Stücke** (Trainings-Robe, Trainings-Wams). Siehe Abschnitt 3.
- **Station:** **zwei Stationen**: die Werkbank bleibt (Holzkunst), dazu ein **Schneidertisch** (Webstuhl mit Gerbrahmen als ein Modell) neben jeder der 7 Werkbänke.
- **Übergang:** beide Berufe starten mit XP und Stufe des alten Handwerks (wie damals bei `UMSTELLUNG_SCHMIEDEN`); niemand verliert Stufen. Quest-Bedingungen „Handwerk N“ werden je Quest einer Hälfte zugeordnet (8 Quests), Quest-Lohn „Handwerk XP“ geht an die passende Hälfte.
- **Meister-Zeichen:** Holzkunst behält das bestehende Handwerk-Zeichen, Schneiderei bekommt ein neues: **„Goldene Spule“**.
- **Aufwand:** etwa **24 Personentage**; Vorschlag: **zusammen mit dem Merge der englischen Fassung**, weil sich die Texte ohnehin ändern.

## 1. Heutiger Stand von Handwerk

- **268 Rezepte** im Spiel (`REZEPTE` in `shared/handwerk.ts`), davon **114 Handwerk**: 79 an der Werkbank, 35 „im Rucksack“ (Station `hand`, z. B. Bogen spannen). Der Rest gehört Schmieden (79), Kräuterkunde (20), Kochen (30), Splitterbinden (24) und Fischen.
- **Werkbänke (7):** Osthof (6530|6426), Weidenhain (6447|6671), Rabenmoor (6309|6703), Sägemühle Erlengrund (6395|7007), Kielmund (6456|7327), Steinhag (7011|5916), Glutbrunn (7123|6953). Jeder Rezeptberuf wird über `rezeptBeruf()` bzw. die Station bestimmt (`berufAn`).
- **Stufen der Materialien:** Garn 1; Leder rau 1, weich 10, gehärtet 20, Moor 35, Splitter 45, Ur 65; Stoff hanf 1, grob 10, fein 20, Mond 35, Splitter 45, Welten 65.
- **Produkte:** Kurzbogen 1/11/21/36/46/66, Langbogen 14/24/39/49/69, Stab (Sternenszepter) 16/26/41/51/71, Armbrust 16/26/41/51/71 (je 3 Rezepte: Schaft oder Rohling, spannen, direkt an der Werkbank). Leichte Rüstung (Jäger, Leder): Kapuze 11/21/36/46/66, Hose 13/23/38/48/68, Wams 18/28/43/53/73; Magier (Stoff): Kapuze, Rock, Robe auf denselben Stufen. Fellfutter und Aufwertungen 40–55.
- **Quest-Rezepte:** Wegstein (10), Schütztafel und Hanftau (15), Fischernetz (20), Brückenplanke (25), Glocken-Kläppel (1), Grubenstempel (45), Wachbogen (1), Reuse (20).
- **Verweise auf Handwerk:** `berufe.ts` (Texte, `UMSTELLUNG_SCHMIEDEN`), `handwerk.ts`, `server/src/handwerk.ts` und `inventar.ts`, 8 Quests mit Bedingung „Handwerk N“, rund 12 Quests mit Lohn „Handwerk XP“ (`quest_umbau.ts` führt die Löhne), `belohnungswahl.ts`, `kartensymbole.ts`, `zunft.ts`, Wiki (`levelguides.json`, `bauen.mjs`), Tests (`kraeuterkunde`, `zunft-rohstoffe` u. a.). Läden: der „Handwerker“ vor der Schmiede verkauft nur Werkzeug und bleibt unberührt.
- **Der Kampf kennt keine Munition als Gegenstand** („Bogen und Munition in einem“, `fernStaerke`). Pfeile und Bolzen als Rezepte würden deshalb das Kampfsystem ändern. **Empfehlung: nicht einführen.**

## 2. Zuordnung (Zusammenfassung; alle Rezepte in der CSV)

| Gruppe | Rezepte | Stufen | Neuer Beruf |
|---|---:|---|---|
| Kurzbogen (alle Schritte) | 18 | 1, 11, 21, 36, 46, 66 | Holzkunst |
| Langbogen | 15 | 14, 24, 39, 49, 69 | Holzkunst |
| Stab (Sternenszepter) | 5 | 16, 26, 41, 51, 71 | Holzkunst |
| Armbrust | 15 | 16, 26, 41, 51, 71 | Holzkunst |
| Bogensehne | 2 | 1 | Holzkunst |
| Quest-Holz: Wachbogen, Wegstein, Kläppel, Schütztafel, Brückenplanke, Grubenstempel, Reuse | 9 | 1–45 | Holzkunst |
| Garn, Stoff (6 Stufen) | 7 | 1–65 | Schneiderei |
| Leder (6 Stufen) | 6 | 1–65 | Schneiderei |
| Jäger-Kapuze, -Hose, -Wams (Leder) | 15 | 11–73 | Schneiderei |
| Magier-Kapuze, -Rock, -Robe (Stoff) | 15 | 11–73 | Schneiderei |
| Fell, Fell-Aufwertungen | 5 | 40–55 | Schneiderei |
| Quest-Stoff: Fischernetz, Hanftau | 2 | 15, 20 | Schneiderei |
| Angelrute, Köder (gehören schon Fischen) | – | – | bleibt Fischen |
| **Summe** | **Holzkunst 64 · Schneiderei 50** | | |

Regel: Holzkunst fertigt, was **aus Stämmen** kommt (Waffen, Holzwaren, Quest-Holz). Schneiderei fertigt, was **aus Garn, Stoff, Leder und Fell** kommt. Was beides braucht (Reuse: Stamm und Garn): Beruf des Hauptstoffs, den Rest liefert der Handel oder die Bank.

## 3. Gleichgewicht, Lücken, Vorschläge (nur mit vorhandenen Dingen)

| Stufenband | Holzkunst | Schneiderei |
|---|---|---|
| 1–9 | Jagdbogen (1), Wachbogen, Kläppel | nur Rohstoffe (Garn, Stoff, Leder) – **Lücke** |
| 10–19 | Kurz-/Langbogen 11/14, Stab/Armbrust 16, Wegstein, Tafel | Kapuzen, Hosen, Wams 11–18 |
| 20–29 | 21–26, Brückenplanke, Reuse | 21–28, Netz |
| 30–39 | 36–39, 41 | 35–38 |
| 40–49 | 41–49, Stempel | 40–48 |
| 50–59 | 51 | 53, 55 (Fell) |
| 60–69 | 66, 69 | 65–68 |
| 70+ | 71 | 73 |

Beide Hälften haben im Kern denselben Stufenrhythmus (Tiers 1, 11, 21, 36, 46, 66). **Lücken:**

1. **Stufe 1–9 bei Schneiderei:** Es gibt nur Rohstoffe. Vorschlag: **Trainings-Wams** (aus rauem Leder und Garn, Stufe 3) und **Trainings-Robe** (Stufe 5). Beide Gegenstände gibt es heute als Startausrüstung („Lederwams“, „Zauberrobe“, Training), nur das Rezept fehlt.
2. **Holzkunst hat wenige Endprodukte** (Zwischenstufen zählen mit). Vorschlag: **Werkzeug aus der Hälfte Holz:** Holzbeil und Spitzhacke je 6 Stufen (Stufen 1, 10, 20, 35, 45, 65; Stamm plus 1 Barren). Die Gegenstände gibt es (Training bis Mythisch, die Läden führen die ersten beiden Stufen). Das füllt die Stufen 35, 45, 65 und gibt der Holzkunst einen sinnvollen Kreislauf (Beil → Holz → Bogen). Neu: 12 Rezepte, 0 neue Gegenstände.
3. **Mitte 27–35 und 52–65 bei Holzkunst** sind dünn: die genannten Werkzeug-Rezepte decken 35 und 65; Rest kann bei Etappe 3 (neue Umhänge) und später mit neuen Waffen kommen.
4. **Umhänge (Etappe 3):** Schneiderei übernimmt sie (Stoff und Leder), das füllt 25–55. Das ist eine Etappen-3-Entscheidung, nicht Teil dieser Teilung.
5. **Köcher und Beutel** (Idee der Leitstelle) gibt es heute nicht als Gegenstand. Neu, und nur sinnvoll, wenn sie etwas bewirken (Rucksack-Platz?). **Empfehlung: nicht jetzt**, später mit einem eigenen Konzept.
6. **Gaunerei** (Big Update) nimmt ein Stück davon: Wurfseil (Schneiderei, Stufe 20, aus Garn) und der Griff des Dietrichs (Holzkunst); der Dietrich selbst bleibt beim Schmieden.

## 4. Stationen

| Frage | Vorschlag |
|---|---|
| Reicht eine Station? | **Zwei sind sinnvoll.** Eine gemeinsame Werkbank würde die Teilung unsichtbar machen und zwei Tabs im selben Fenster brauchen. |
| Holzkunst | **Werkbank** bleibt (7 Stellen), nur der Name im Fenster ändert sich nicht. Bogen spannen bleibt „im Rucksack“. |
| Schneiderei | Neu: **Schneidertisch** (Webstuhl mit Gerbrahmen, **ein** Modell, ein Symbol). Gerben und Weben im selben Tisch, damit es bei „zwei Stationen“ bleibt. Leder und Stoff sind die Zwischenstufen derselben Station. |
| Standorte | **Neben jeder der 7 Werkbänke**, höchstens 5 Felder entfernt: Osthof (6530\|6426), Weidenhain (6447\|6671), Rabenmoor, Erlengrund, Kielmund, Steinhag, Glutbrunn. Welt setzt die Stellen fest (Platzprüfung wie `werkstattErreichbar`). |
| Technik | `WeltStation` bekommt `schneidertisch`; `berufAn` ordnet ihn der Schneiderei zu; `werkTat` „weben“ ist schon vorhanden. |

## 5. Übergang für bestehende Spieler

1. **Einmalige Umstellung** `UMSTELLUNG_HANDWERKSTEILUNG` in `berufe.ts` (Merker im Inventar, wie bei Schmieden): `holzkunst = handwerk`, `schneiderei = handwerk` (XP gleich). Der alte Eintrag bleibt als Rückfall gespeichert, wird aber nicht mehr angezeigt. Neue Helden: nichts umzustellen.
2. **Quest-Bedingungen** („Handwerk N“, 8 Quests) werden zugeordnet:

| Quest | Stufe | Neuer Beruf |
|---|---:|---|
| Der Wegstein (B1) | 10 | Holzkunst |
| B2 (Handwerk 15) | 15 | Holzkunst |
| Kielmund-Quest „Kiel auf Stapel“ (Segeltuch) | 15 | Schneiderei |
| Netze für die Möwenbucht (G4) | 20 | Schneiderei |
| Das Leuchtfeuer (G2, Linse polieren) | 25 | beide, „eines von beiden“ |
| Brückenplanken (C1) | 25 | Holzkunst |
| Der Tafelberg (I3, Lore) | 25 | beide, „eines von beiden“ |
| Tiefer als erlaubt (H3, Grubenstempel) | 45 | Holzkunst |

   „Die Mühle steht still“ (Osthof) hat keine Bedingung, nur Rezeptstufen: Schütztafel (15) geht an Holzkunst, Hanftau (15) an Schneiderei.

   Für „beide“ braucht das Quest-System die neue Bedingung `skill: { k: ["holzkunst","schneiderei"], min }` (eines von beiden). 

3. **Quest-Lohn „Handwerk XP“** (rund 12 Quests): je nach Quest an die passende Hälfte, bei neutralen Quests je zur Hälfte. Zuordnung als Tabelle in `quest_umbau.ts`.
4. **Läden:** unberührt (der „Handwerker“ verkauft Werkzeug und heißt weiter so; Name der Figur bleibt).
5. **Wiki:** Levelguide und `bauen.mjs` bekommen zwei Seiten statt einer; Handwerk-Seite verweist.
6. **Bestenliste:** neue Zeilen für beide Berufe. **Frage:** Zählt die Summe aller Berufe beide Hälften voll? Dann würden alle Spieler beim Übergang Punkte gewinnen. **Empfehlung:** in der Summe nur die höhere der beiden Hälften zählen, bis die Hälften auseinanderlaufen (oder einmalig neu rechnen).
7. **Rückbau:** Merker und alter Eintrag bleiben stehen, der Server kann mit einem Schalter auf Handwerk zurückgehen.

## 6. Symbole (Hinweis an Figuren und Oberfläche)

Zwei Berufssymbole in der Größe und dem Stil der übrigen (`img/objekte3d/skilling/symbole/`, groß und klein, WebP):
- **Holzkunst:** Schnitzmesser vor einem Holzscheit mit Bogenansatz.
- **Schneiderei:** Nadel mit Faden vor einer Spule.
Dazu ein Modell des **Schneidertischs** (Abschnitt 4).

## 7. Meister-Zeichen

Das Handwerk hat heute ein Zeichen (Serie der 15). Vorschlag:

- **Holzkunst** behält es (Name und Meister bleiben, der Titel wird „… der Holzkunst“).
- **Schneiderei** bekommt ein neues, das **„Goldene Spule“**: Schulterstück mit einer Spule aus Holz, um die ein grüner Splitterfaden gewickelt ist. Titel „Spulenmeister:in“, Geste „Maß nehmen“. Meisterin: **Ottilie Spindler** (Werft von Kielmund, passend zum Segeltuch der Kielmund-Quest; Name frei, kein Treffer im Code).
- Preis 25.000 Splitter wie die übrigen.
- Reihenfolge der Serie: 15 bestehende, dann Gaunerei („Silberelster“) und Schneiderei, **Zahl der Modelle wird 17**. Figuren braucht zwei neue Modelle.
- Wer das alte Handwerk schon auf 100 hatte, bekäme mit der Umstellung beide Hälften auf 100. Nach heutigem Stand gibt es das nicht (Inhalt endet bei 73); trotzdem als Regel festhalten: **beide Zeichen kann man kaufen, ohne Zusatzbedingung.**

## 8. Aufwand und Zeitpunkt

| Rolle | Aufgabe | Tage |
|---|---|---:|
| Systeme | Beruf-Einträge, `berufAn`, Station `schneidertisch`, Umstellung mit Merker, Bedingung „eines von beiden“, Löhne, Tests | 5 |
| Integration | Zahlen prüfen, CSV einlesen, Merge der englischen Fassung, Wiki-Seiten | 3 |
| Oberfläche | Berufe-Fenster (zwei Zeilen), Rezept-Tabs, Texte | 2 |
| Quests | 9 Bedingungen, rund 12 Löhne, Texte (Hilfen nennen „Handwerk“) | 3 |
| Figuren | 2 Symbole, Schneidertisch, Animation „nähen“ (das Weben gibt es), 2 Meister-Modelle (Spule und Gaunerei folgt separat) | 8 |
| Welt | 7 Schneidertische platzieren, Kartensymbole | 2 |
| Englisch | Texte in `berufe.ts`, Rezepte, Quest-Hilfen, Wiki | 2 |
| Test | Umstellung, Quests, Wiki | 2 |
| **Summe** | | **27** |

**Zeitpunkt:** zusammen mit dem **Merge der englischen Fassung** (dann ändern sich die Texte ohnehin). Wenn das vor Etappe 3 am 18.01. liegt, bitte in der Etappe 3 mitbringen; sonst vor Etappe 4. Die Teilung muss **vor** Gaunerei (Etappe 4) stehen, weil Wurfseil und Dietrich-Griff auf den neuen Berufen aufbauen.

## 9. Offene Fragen (mit Empfehlung)

1. **Teilung wie in Abschnitt 2?** Ja.
2. **Zwei Stationen** (Werkbank und Schneidertisch)? Ja.
3. **Werkzeug-Rezepte (Beil, Spitzhacke) in die Holzkunst** und zwei Einsteiger-Stücke in die Schneiderei? Ja (keine neuen Gegenstände).
4. **Bestenliste-Summe:** nur die höhere Hälfte? Ja.
5. **Pfeile und Bolzen als Gegenstände?** Nein, das ändert das Kampfsystem.
6. **Köcher und Beutel?** Später, mit eigenem Konzept.
7. **Zeitpunkt:** mit dem Merge der englischen Fassung. Ja.
