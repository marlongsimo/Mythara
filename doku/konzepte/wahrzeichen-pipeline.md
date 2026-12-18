# Wahrzeichen und Objekte für die Pipeline des Nutzers (Vorschlag)

Stand 16.12.2026 (Leitstelle). Wunschliste für die eigene Gebäude-/Objekt-Pipeline, nach Nutzen fürs Spiel sortiert.
Alles passt zur Lore v2 („Die Gerufenen“) und zum Stil der Kontore und der Karawane: weich schattiert, Farbe in COLOR_0, zwei Materialien (matt/metall).

## Feste Regeln für alle Stücke

- **Maßstab:** 1 Einheit = 1 m. Ursprung am Boden in der Mitte, vorn = −Y in Blender (+Z in glTF). Tiefster Punkt auf 0.
- **Dreiecke:** Deko ≤ 1.800, Blickfang ≤ 2.600, Wahrzeichen bis ca. 12.000 nah. Wahrzeichen bekommen **immer eine Fernstufe** (≤ 3.500), große Gebäude zusätzlich ein **Innen-/Außen-Dach** wie die Kontore.
- **Kollision:** Kinder `<Name>_kol<i>-convcolonly` als Quader. Begehbare Flächen (Treppen, Stege, Plattformen) als eigene flache Quader.
- **Leuchten:** Splitterkraft ist **grün**, nur beim Rabenorden **violett**. Leuchtflächen als eigene Fläche mit Eckenfarbe, damit das Spiel sie glühen lassen kann.
- **Bewegliche Teile** (Flügel, Glocke, Flammen, Wasserrad) als eigene Knoten `<Name>.<teil>` mit Drehpunkt an der Achse.
- **Lieferung** wie bei der Karawane: roh + meshopt, JSON mit Maßen und Kollision, LIESMICH, Bilder (vorn, seitlich, hinten, im Spiel).

---

## A. Wahrzeichen (Priorität hoch)

### 1. Das Leuchtfeuer von Ankerholm
- **Ort:** Einsteigerinsel Ankerholm, auf der Klippe. **Das erste Wahrzeichen, das jeder Spieler sieht.**
- **Größe:** Turm ca. 14 m hoch, Sockel Ø 6 m, Laternenhaus oben Ø 3,5 m, außen eine Wendeltreppe oder Leiter.
- **Aussehen:** Alter Wachtturm aus grauem, salzverkrustetem Bruchstein, Algen- und Moosränder unten. Laternenhaus aus Messing mit grünlicher Patina, Glas mit Sprüngen. Oben das Wappen der Wacht (Turm über drei Wellen) in Stein.
- **Besonderheiten:**
  - Zwei Zustände: **„nur Öllampe“** (schwaches gelbes Licht) und **„erwacht“** (helles **grünes** Splitterlicht). Das Licht als eigener Knoten, damit es beim Quest-Abschluss umschaltet.
  - Ein **Siegelstein** im Laternenhaus oder am Fuß, den der Held berührt (Stehplatz davor).
  - Gute Fernstufe: Der Turm ist von der ganzen Insel und vom Meer aus sichtbar.

### 2. Die Vogtsburg (Steinhag)
- **Ort:** Steinhag, auf dem Fels über dem See. Wahrzeichen der Hauptstadt Nord.
- **Größe:** Burganlage ca. 40 × 30 m, Bergfried ca. 22 m, Palas mit Thronsaal, Wehrgang auf der Ringmauer.
- **Aussehen:** Granit wie das Steinhag-Kontor, Schieferdächer, Kupferhauben mit Patina, Banner blau-bronze.
- **Besonderheiten:**
  - **Baukasten statt Einzelstück:** Bergfried, Palas, Torhaus, Mauerstück, Eckturm einzeln, damit Welt & Werkstatt die Burg an den Fels anpassen kann.
  - Thronsaal als Innenraum (Dach aus/an wie beim Kontor). Wehrgang begehbar.
  - Torhaus mit Fallgitter als eigener Knoten.

### 3. Die Leuchtturm-Mole (Kielmund)
- **Ort:** Kielmund, Hafeneinfahrt. Wahrzeichen der Hauptstadt Süd.
- **Größe:** Mole ca. 60 m lang, 6 m breit, Leuchtturm am Ende ca. 18 m.
- **Aussehen:** Heller Kalkstein, rot-weiß gestreifter Turm, Bronzefeuer oben. Poller, Taue, Anker an der Mole.
- **Besonderheiten:**
  - Mole in **Stücken** (Anfang, Mittelstück zum Wiederholen, Ende mit Turm).
  - Oben ein **Wegstein/Bindestein-Platz** (laut Konzept Hauptstädte).
  - Flamme als eigener Knoten, nachts heller.

### 4. Der Glockenturm der Abtei Grauwacht
- **Ort:** Grauwacht. Die Glocken gibt es schon (heil, gesprungen, neu), es fehlt der Turm dazu.
- **Größe:** ca. 18 m, Glockenstube oben offen mit vier Bögen.
- **Aussehen:** Dunkler Schiefer, verwittert, Efeu, eingestürzte Ecke, Stützbalken. Wachtwappen über dem Tor.
- **Besonderheiten:**
  - **Glockenaufhängung** als Knoten, damit die vorhandenen Glocken eingehängt und geschwungen werden können.
  - Zwei Zustände: **verfallen** (Loch im Dach, Glocke gesprungen) und **wiederhergestellt** (für den Questverlauf).

### 5. Der Stein der Wacht (Waldmark)
- **Ort:** Waldmark, hier erwacht der Held nach dem Tod.
- **Größe:** Steinkreis Ø ca. 8 m, Mittelstein ca. 3,5 m.
- **Aussehen:** Ein großer, alter Siegelstein mit eingeritzten Wachtzeichen, außen 6–8 kleinere Steine. Grüne Adern im Mittelstein.
- **Besonderheiten:**
  - Wichtig für das Spielgefühl beim Tod: **Leuchtadern** als eigene Fläche (Glühen beim Erwachen).
  - Flacher Boden in der Mitte als Erscheinungsplatz.

---

## B. Wahrzeichen (Priorität mittel)

### 6. Das Wrack der Seeschwalbe
- **Ort:** Riffe vor Ankerholm, der Spielbeginn. Die Region `wrack_kajuete` gibt es schon als Innenraum.
- **Größe:** Zweimaster, ca. 24 m lang, schräg auf dem Riff, Bug unter Wasser.
- **Aussehen:** Gebrochener Hauptmast, zerrissene Segel, Planken mit Löchern, grüne Splitterspuren am Rumpf (vom Splittersturm).
- **Besonderheiten:**
  - Liegt halb im Wasser: Wasserlinie beachten, unter Wasser weniger Details.
  - Eingang zur Kajüte als markierte Stelle (Region wechselt).

### 7. Das Seelenbecken des Rabenordens (Aschenwerth)
- **Ort:** Aschenwerth, Sitz des Rabenordens.
- **Größe:** Becken Ø ca. 7 m, umgeben von 4 Rabensäulen à 5 m.
- **Aussehen:** Schwarzer Basalt, Rabenköpfe auf den Säulen, Ketten. In der Mitte **violett** leuchtende Flüssigkeit mit Splittern darin.
- **Besonderheiten:**
  - **Einzige violette Lichtquelle** der Welt (Lore-Regel).
  - Oberfläche als eigener Knoten, damit sie wabern kann.

### 8. Ruinen von Mythara (Glutsande)
- **Ort:** Glutsande, halb in den Dünen. Zeugen des Magierkriegs vor tausend Jahren.
- **Größe:** Baukasten: Säule (6 m, auch umgestürzt), Torbogen (8 m), Mauerrest, Treppe, umgekippter Obelisk.
- **Aussehen:** Heller Sandstein, glatt poliert, mit fremden Zeichen (nicht die der Wacht), stellenweise türkis glasiert.
- **Besonderheiten:**
  - Unterteil soll **im Sand versinken** können, also kein sauberer Sockel, sondern ein unregelmäßiger Bruch.
  - Passt zu den Splittersteinen, die laut Lore aus Mythara stammen: in einige Steine ein Zapfstein-Loch einbauen.

### 9. Ein Splitterkrater
- **Ort:** Mehrere Stellen in der Welt, wo große Splitter einschlugen (Weg zur Lore: „Splitter regneten über das Land“).
- **Größe:** Krater Ø ca. 12 m, Mittelkristall ca. 4 m.
- **Aussehen:** Aufgeworfene Erde, verkohlte Wurzeln, ein großer **grüner** Kristall schräg im Boden, kleinere Splitter im Rand.
- **Besonderheiten:**
  - **Drei Größen** (klein, mittel, groß) für verschiedene Regionen.
  - Bodenrand als flacher Übergang, damit er in jedes Gelände passt.

### 10. Wachtposten-Ruine (Glutwacht, Eiswacht, Passwacht)
- **Ort:** Glutsande, Hochpass, Pass nach Steinhag. Reste der alten Wacht.
- **Größe:** Turmstumpf ca. 8 m, Mauerreste, kleiner Hof ca. 12 × 12 m.
- **Aussehen:** Ein Grundmodell mit **drei Farbfassungen**: Sandstein (Glutwacht), Stein mit Eis und Schnee (Eiswacht), Granit mit Moos (Passwacht).
- **Besonderheiten:**
  - Ein **erloschener Siegelstein** im Hof (Verbindung zum Splitternetz).
  - Ein Modell, drei Farben, spart Arbeit.

### 11. Die Alte Linde
- **Ort:** Waldmark oder Weidenhain, eine der „alten Mächte“ der Lore.
- **Größe:** ca. 16 m hoch, Krone Ø 18 m, Stamm Ø 3 m.
- **Aussehen:** Riesig, knorrig, aber **gesund und hell** (Gegenstück zum kranken Kernbaum). Bänder und kleine Opfergaben in den Ästen, Steinbank am Fuß.
- **Besonderheiten:**
  - Krone in **wenigen großen Blattmassen**, sonst wird es zu teuer.
  - Kein Splitterlicht (die alten Mächte nehmen keine Splitter an), höchstens warmes goldenes Licht.

---

## C. Objekte und Deko (Priorität niedrig, schnell gemacht)

| # | Objekt | Ort | Größe | Besonderheit |
|---|---|---|---|---|
| 12 | **Meilenstein der Boten** | an allen Straßen | 1,2 m | Wachtwappen und Entfernung; dient als Wegmarke |
| 13 | **Sterneisen-Brocken** | Hochlande, Drachenarm | Ø 2–4 m | dunkler Meteorit mit Glitzerflächen, Verbindung zur Lore vom Sterneisen |
| 14 | **Windmühle von Haferstedt** | Haferstedt | ca. 12 m | Flügel als eigener Knoten (dreht sich), passt zur Kochzunft |
| 15 | **Raben-Totem** | Rabenmoor | ca. 4 m | Pfahl mit Rabenschädeln und Federn, Grenzmarke des Ordens |
| 16 | **Steinkreis der Hüter** | Hochlande | Ø 10 m | alte Mächte, schlafende Hüter, ohne Leuchten |
| 17 | **Botenschrein** | Kreuzungen | 2 m | kleiner Schrein mit Laterne, Opfergaben; günstig, oft nutzbar |
| 18 | **Zunftschilder** | Zunfthäuser | 1 m | je Beruf ein Schild (Spitzhacke, Amboss, Axt, Angel, Kessel, Kochlöffel) |

---

## Vorschlag zur Reihenfolge

1. **Leuchtfeuer von Ankerholm** (jeder Spieler sieht es zuerst, wichtig für die Lore)
2. **Stein der Wacht** (Tod und Rückkehr, oft gesehen)
3. **Splitterkrater** und **Wachtposten-Ruine** (an vielen Stellen nutzbar)
4. **Vogtsburg** und **Leuchtturm-Mole** (wenn die Hauptstädte ausgebaut werden)
5. Rest nach Lust und Laune

Eingebaut werden die Stücke wie bisher von Welt & Werkstatt. Lieferung bitte als ZIP an die Leitstelle.
