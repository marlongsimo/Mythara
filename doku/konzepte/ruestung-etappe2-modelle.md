# Rüstungsmodelle für das große Update (Helden v5)

Stand 16.12.2026 (Leitstelle). Liste der Ausrüstungsteile, die das große Update braucht und für die der Nutzer neue Modelle für die Helden v5 baut.
Die Werte stehen schon im Spiel (`realtime/shared/gegenstaende.ts`). Heute nutzen alle Teile Platzhalter-Ebenen alter Rüstungen.

## Für alle Teile gleich

- **Passend zu Held v5** (Mann und Frau), am selben Skelett, damit die Animationen mitlaufen. Teile, die sich überdecken (Robe über Hose, Stiefel über Hosenbein), so bauen, dass nichts durchstößt.
- **Je Teil ein eigenes Modell**, damit es einzeln an- und abgelegt werden kann. Der Spielname der Ebene steht in der Tabelle (z. B. `ruestung.brust.magier`), daran hängt Godot das Modell.
- **Symbolbild** je Teil (für Rucksack, Bank, Laden), wie die bisherigen `.webp`.
- Stil wie die übrige Ausrüstung: weich schattiert, wenige Materialien, **Splitterleuchten nur grün**.

---

## 1. Skilling-Boss-Sets (seltene Beute, Stufe 55, episch)

Nur **Oberteil und Unterteil**, Handschuhe und Schuhe gehören nicht zum Set. Mit beiden Teilen gibt es +3 unsichtbare Berufsstufen.

### Waldmagier (Magie-Set, Kranker Kernbaum, Holzfällerei)

| Teil | Platz | Ebene heute | Aussehen |
|---|---|---|---|
| **Waldmagier-Robe** | Brust | `ruestung.brust.magier` | Robe aus Bast und grünem Stoff, Kernholz-Blätter an Schultern und Saum, Harzperlen, ein kleiner grün glimmender Splitter an der Brust. Riecht nach Harz. |
| **Waldmagier-Rock** | Beine | `ruestung.beine.magierrock` | Langer Rock aus Bastlagen und Blättern, Gürtel aus Wurzelgeflecht, Saum ausgefranst wie Laub. |

Gefühl: lebendig, verwachsen, leicht. Kaum Schutz, viel Zauberkraft.

### Bergmann (Fernkampf-Set, Bohrwurm, Bergbau)

| Teil | Platz | Ebene heute | Aussehen |
|---|---|---|---|
| **Bergmann-Jacke** | Brust | `ruestung.brust.jaeger` | Zähes Leder mit aufgenieteten Erzplättchen (Eisen, Kupfer, etwas Silber), Schulterpolster, Grubenlampe-Halter oder Riemen über der Brust. |
| **Bergmann-Hose** | Beine | `ruestung.beine.jaeger` | Lederhose mit **Knieplatten aus Erz**, Werkzeugschlaufen am Gürtel, staubige Säume. |

Gefühl: robust, erdig, Arbeitskleidung mit Rüstung.

---

## 2. Handschuhe (Jagdmarken-Laden) und Schuhe (Liams Laden in der Lichtergrotte), T1

Je ein Paar für Stärke, Fernkampf (Waldläufer) und Magie. Gekauft mit Seelenlicht-Steinen, nicht handelbar.

| Teil | Platz | Ebene heute | Aussehen |
|---|---|---|---|
| **Handschuhe der Stärke** | Hände | `ruestung.haende.staerke` | Feste Lederhandschuhe mit verstärkten Knöcheln, Stulpen mit Riemen. |
| **Stiefel der Stärke** | Füße | `ruestung.fuesse.staerke` | Schwere, hohe Stiefel mit dicker Sohle und Eisenkappe. Sicherer Stand. |
| **Waldläufer-Handschuhe** | Hände | `ruestung.haende.waldlaeufer` | Weiche, fingerlose Handschuhe, am Zeigefinger der Zughand ein Lederschutz für die Sehne. |
| **Waldläufer-Schuhe** | Füße | `ruestung.fuesse.fernkampf` | Leise Wildlederschuhe, knöchelhoch, mit Schnürung und einer kleinen Feder. |
| **Magie-Handschuhe** | Hände | `ruestung.haende.magie` | Dünne Stoffhandschuhe, auf dem Handrücken eine **grün glimmende** Rune. |
| **Magie-Schnabelschuhe** | Füße | `ruestung.fuesse.magie` | Spitze Schnabelschuhe aus Stoff, Spitze leicht nach oben gebogen, mit leisem grünem Leuchten am Saum. |

Gemeinsames Merkmal: ein kleines **Lichtergrotten-Zeichen** (Laterne oder Lichtperle), damit man die Herkunft erkennt.

---

## 3. Die zwei übrigen Schuhe (andere Quellen)

| Teil | Platz | Ebene heute | Quelle | Aussehen |
|---|---|---|---|---|
| **Abwehrschuhe** | Füße | `ruestung.fuesse.abwehr` | Drop der Wiedergänger (Fahle Weiten, 1 : 200) | Schwere Plattenstiefel **wie die alten Stiefel der Wacht**, angelaufen und verwittert, Wachtwappen (Turm über drei Wellen) auf der Kappe. |
| **Schuhe der Leichtigkeit** | Füße | `ruestung.fuesse.leichtigkeit` | Lohn der Kielmund-Quest „Der Brief des Ratsherrn“ | Leichte **geflügelte Laufschuhe** ohne jeden Schutz, kleine Flügel an den Fersen, helles Leder. |

Beide nutzen heute nur geliehene Symbolbilder, deshalb bitte auch je ein eigenes Symbol.

---

## 4. Wenn noch Zeit ist: die zwei Boss-Waffen

Beide Waffen sind fertig im Spiel, sehen aber noch wie andere Waffen aus.

| Waffe | heute geliehen von | Aussehen |
|---|---|---|
| **Waldgottstab** (Magie, zweihändig) | Lindenstab | Stab aus lebendem Holz des Waldgottes, oben eine Krone aus Zweigen mit Blättern, kleine Ranken um den Schaft. Beim Spezialangriff schießen Ranken heraus. |
| **Steingolembogen** (Fernkampf, zweihändig) | Mondlangbogen | Schwerer Langbogen aus Eibe mit **Steinplatten vom Golem** an den Wurfarmen, Risse mit grünem Splitterlicht. Wirkt wuchtig. |

---

## Technisches Format (Angaben von Godot-Spiel, 16.12.)

- **glb**, angepasst an das Skelett der Helden v5. Je Teil **zwei Fassungen**: eine für `held5mann`, eine für `held5frau`.
- **Ablage:** `img/figuren-echt3d/held5/held5mann.teile/` und `held5frau.teile/`.
- **Dateinamen:** `<ebene>.glb`, dazu eine Handy-Fassung `<ebene>.halb.glb`. Vorschlag für die neuen Namen:
  - Sets: `ruestung.brust.waldmagier`, `ruestung.beine.waldmagier`, `ruestung.brust.bergmann`, `ruestung.beine.bergmann`
  - Handschuhe und Schuhe: die Ebenen aus den Tabellen oben (`ruestung.haende.staerke` …)
- **Eintrag** in `held5mann.json` und `held5frau.json` unter „teile“: `platz` (brust, beine, haende, fuesse), `verdeckt` (welche Körperteile darunter ausgeblendet werden, z. B. rumpf, beine, haende, fuesse), bei den Sets `set` (waldmagier, bergmann), `datei`.
- **Größe:** etwa 6.000 Dreiecke je Teil wie die vorhandenen Rüstungen, Handschuhe und Schuhe deutlich weniger. Texturen als webp.
- **Danach:** Server & Systeme stellt die „ebenen“ der Gegenstände auf die neuen Namen um, Godot-Spiel baut die Ausrüstungsdaten neu. Das ist kein neuer Code.
- Kopf, Hände und Füße gehören **nicht** zu den Sets. Ein Set-Helm oder Set-Stiefel wäre ein neues Teil mit eigenen Werten.

## Zusammenfassung

| Gruppe | Anzahl |
|---|---|
| Skilling-Boss-Sets (Robe, Rock, Jacke, Hose) | 4 |
| Liams Laden (3 × Handschuhe, 3 × Schuhe) | 6 |
| Abwehrschuhe, Schuhe der Leichtigkeit | 2 |
| **Rüstung gesamt** | **12** |
| optional: Waldgottstab, Steingolembogen | 2 |

Lieferung bitte als ZIP an die Leitstelle. Godot-Spiel hängt die Modelle an die Ebenen aus der Tabelle.
