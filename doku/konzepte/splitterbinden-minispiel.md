# Splitterbinden ohne Aufladen: „Die Lichtergrotte“

*Konzept-Chat, 30.11.2026. Vom Nutzer als **Konzept behalten** (30.11.), noch nicht zur Umsetzung.* Eigener Riftmere-Entwurf.

## Warum

Heute levelt man Splitterbinden ab der Mitte fast nur über das **Waffenladen**: viele Waffen, viele Splitter.
Wunsch des Nutzers: ein Weg **ohne Aufladen**, ein **Minispiel**, das **langsamer, aber günstiger** ist.

## Die Lichtergrotte (Hauptvorschlag, Nutzer 30.11.)

Vorgaben des Nutzers: **eine Instanz**, davor ein **Wächter, bei dem man handelt**. Der Eintritt **kostet etwas, aber wenig** (immer noch weniger als das Waffenladen). Die Tätigkeit ist **ruhig, aber mit etwas Aktivität** (nicht zu AFK, Nutzer 30.11.).

### Ort und Wächter
- Eine Grotte am Rand des **Rabenmoors**, in der sich Seelenlichter sammeln, still, mit Wasser und leuchtendem Moos.
- Vor dem Eingang steht der **Lichterhüter** (Name folgt). Er nimmt den Eintritt und führt den **Tauschladen** (Punkte gegen Lohn, siehe unten).
- Bank oder Bankkiste in der Nähe (Vorschlag).

### Eintritt
- etwa **10 Splitter je Durchgang** (10 Minuten, Richtwert).
- Faustregel: Die XP einer halben Stunde kosten höchstens **ein Zehntel** dessen, was dieselben XP beim Waffenladen kosten würden.
- Man kann jederzeit gehen. Die Zeit läuft dann ab, ohne Erstattung.
- Jeder bekommt **seine eigene Instanz** (Vorschlag; gemeinsam auf Wunsch möglich).

### Die Tätigkeit: sammeln, binden, bringen (Nutzer 30.11.)
Ein **Durchgang** dauert etwa **10 Minuten**. Drei Schritte im Kreislauf (eigene Riftmere-Form, nur die Idee „sammeln → verarbeiten → abliefern“ ist angelehnt):

1. **Sammeln:** Über dem Wasser entstehen Seelenlichter. Sie **verlöschen nach etwa 12 s**, man muss sie also **rechtzeitig** einsammeln (dicht vorbeilaufen). Man trägt höchstens **12** (Lichter und Kristalle zusammen).
   **Höhere Lichter nur mit dem Level:** Irrlicht ab 1, Nebellicht ab 30, Mondlicht ab 50, Sternlicht ab 70. Lichter darüber sieht man, sie tragen ein Schloss.
2. **Binden:** Am **leuchtenden Bindestein** stehen bleiben, dann werden die Lichter nacheinander zu **Kristallen** gebunden. Es gibt mehrere Bindesteine, und **der aktive wandert** alle 35–50 s (der nächste glimmt vorher).
3. **Bringen:** Die Kristalle zu den **Laternen der Grotte** tragen. Die Laternen werden langsam dunkler. Ein Kristall macht sie wieder hell; wer eine fast erloschene Laterne rettet, bekommt doppelte Punkte. **Erlischt eine Laterne**, entstehen weniger Lichter, bis man sie mit 3 Kristallen neu entzündet.

**Störung:** Ein **Irrwisch** zieht zu einer Laterne und lässt sie schneller verlöschen. Antippen verscheucht ihn.

### Gewonnen oder verloren (Nutzer 30.11.)
- **Erfolgreich** ist ein Durchgang, wenn **nach Ablauf der Zeit noch mindestens eine Laterne brennt**. Dann gibt es End-XP, Lichtmarken und eine **Lootchance**.
- **Sind alle Laternen aus, ist der Durchgang verloren**, und man **fliegt sofort hinaus** vor die Grotte. Die XP aus den Aktionen hat man schon; es gibt aber keine End-XP, keine Marken und keine Lootchance.

### XP: für einzelne Aktionen und am Ende (Nutzer 30.11.)
- **Je Aktion:** kleine XP fürs Sammeln, mehr fürs Binden, dazu XP fürs Bringen und fürs Verscheuchen.
- **Am Ende des Durchgangs:** XP nach **Punkten × Level** und danach, **wie viele Laternen noch brennen**.
- Richtwert: etwa die Hälfte der XP aus Aktionen, die Hälfte am Ende.
- **Die XP aus Aktionen werden sofort gutgeschrieben** (der Server vermerkt sie direkt, die XP-Anzeige kommt sofort). **Nur nach erfolgreichem Abschluss** gibt es den **gesonderten End-XP-Drop** (Nutzer 30.11.).

Prototyp zum Ausprobieren: https://claude.ai/artifact/2kCbWbVvKsCFhQ2aBoRdhE

- **XP:** etwa **60–70 %** des Waffenladens in derselben Zeit.
- **Bot-Schutz:** Lichter entstehen an wechselnden Stellen und verlöschen, der Bindestein wandert, und Irrwische wählen zufällige Laternen.

## Belohnung: Lichtmarken zum Eintauschen (Nutzer 30.11.)

Am Ende jedes Durchgangs bekommt man neben den XP **Lichtmarken** (Name-Vorschlag): etwa **1 Marke je 4 Punkte**, dazu **+1 je Laterne**, die am Ende noch brennt. Ein guter Durchgang bringt etwa **15–25 Marken**.
**Lichtmarken als Gegenstand (Nutzer 30.11.):** stapelbar im **Rucksack** und in der **Bank**; **nicht handelbar**, können **nicht auf den Boden**. **Ablegen zerstört sie**, nach einem Bestätigungsfenster („Lichtmarken wirklich zerstören?“). Beim Tod gelten sie als nicht handelbar, gehen also nie verloren.

Eintauschen beim **Lichterhüter** vor der Grotte (Preise sind Richtwerte):

| Lohn | Marken | Hinweis |
|---|---|---|
| **Handschuhe** | etwa 250 | Ideen kommen vom Nutzer, braucht den Platz **Hände** |
| **Schuhe** | etwa 250 | Ideen kommen vom Nutzer, braucht den Platz **Füße** |
| 10 Seelenlichter | 5 | für Wegstein und Waffenladen |
| Laterne als Wohnschmuck | 60 | kosmetisch |

Also etwa **10–15 Durchgänge** für ein Teil (zwei bis drei Stunden Spiel).

## Lichtkiste: Rohstoffe nach den eigenen Berufen (Nutzer 30.11.: Chancen und Mengen passen)

**Ablauf (Nutzer 30.11.):**
1. Nach jedem **erfolgreichen Durchgang** wird beim Helden eine **Lootchance** vermerkt (kein Gegenstand, ein Zähler). Mehrere Lootchancen sammeln sich.
2. Eingelöst wird an der **Lichtkiste** vor der Grotte, eine Lootchance je Öffnen.
3. **Erster Wurf:** Er entscheidet, wie viele Beutewürfe man bekommt:

| Beutewürfe | Chance |
|---|---|
| 1 | 50 % |
| 2 | 35 % |
| 3 | 15 % |

4. Danach wird **so oft entlang der Tabelle unten** gewürfelt. Die Belohnungen **zählen zusammen** (gleiche Rohstoffe addieren sich) und erscheinen gesammelt im **Belohnungsfenster**.
5. Im Belohnungsfenster kommen große Mengen als **Lagerscheine** (siehe `lagerscheine.md`), damit man sie tragen kann. Dazu die Wahl **„Alles in die Bank“**: direkt in die Bank, ohne den Rucksack.
**Die Rohstoffe richten sich nach den anderen Berufen des Helden:** Man bekommt die **höchste Stufe, die man selbst abbauen könnte**, in 25 % der Fälle eine Stufe darunter. Zunft-Rohstoffe (Mondsalbei, Silberbarsch und höher) gibt es hier nicht, die bleiben den Zunfthäusern.

| Wurf | Chance je Wurf | Menge | richtet sich nach |
|---|---|---|---|
| **Erz** | 20 % | 3–8 | Bergbau: Kupfer (1), Eisen (10), Schwarzeisen (20), Sterneisen (35), Splittereisen (45), Ureisen (65) |
| **Holz** | 20 % | 3–8 | Holzfällerei: Eiche (1), Tanne (10), Eibe (20), Moorweide (35), Kernbaum (45), Weltenbaum (65) |
| **Fisch (roh)** | 18 % | 2–6 | Fischen: Bachling (1), Mühlbarsch (10), Hering (20), Klippenbarsch (35), Seeaal (45), Glutwels (65) |
| **Kräuter** | 14 % | 2–5 | Kräuterkunde: Wegerich (1), Ringelblume (10), Moorglöckchen (20), Eisenhut (35), Nebelkraut (45), Lindenblüte (65) |
| **Lichtmarken** (Nutzer 30.11.) | 12 % | 5–15 | – damit man nicht nur über das Grinden an die Handschuhe und Schuhe kommt |
| **Seelenlichter** | 8 % | 2–5 | Splitterbinden-Level (mehr bei höherem Level) |
| **Splitter** | 6 % | 20–60 | – |
| **Splitterkern** | 1,8 % | 1 | – |
| **Lichtschweif** (kosmetisch, ein Leuchten folgt dem Helden) | 0,2 % | 1 | einmalig, danach statt dessen Splitter |

Die Ausrüstung (Handschuhe, Schuhe) gibt es **nur** über die Marken (die Kiste kann aber Marken geben). Kein Pet aus der Kiste.

## Andere Varianten (zurückgestellt)

- **„Lichterfang“ in der offenen Welt:** Lichter im Moor einfangen, ohne Instanz. Ersetzt durch die Grotte.
- **„Die Klangkammer“:** Kristalle unter dem Bindestein in Steinhag im Takt nachstimmen (Resonanz-Moment). Dem Nutzer zu hektisch.
- **B „Risswacht“:** In einer Arena öffnen sich kleine Risse. Man bindet sie zu (halten, bis der Ring voll ist), sonst kriecht ein schwacher Splitterling heraus. Gut in der Gruppe.

## Abhängigkeiten

- Handschuhe und Schuhe setzen die **neuen Plätze Hände und Füße** voraus (Systeme, Oberfläche, Figuren; siehe Gesprächsstand 30.11.).

## Offen
- Handschuhe und Schuhe: Ideen und Werte des Nutzers.
- Name des Lichterhüters, Punktepreise, genauer Eintritt.
