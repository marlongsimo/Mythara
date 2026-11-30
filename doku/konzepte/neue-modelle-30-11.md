# Neue Modelle des Nutzers (30.11.): wo sie ins Spiel kommen

*Konzept-Chat, 30.11.2026. **Vom Nutzer abgesegnet (30.11.)**: Quellen, Stufen, Chancen und Namen (Hörnerhelm, Federhut, Sternenhut).*
Wunsch des Nutzers: **möglichst über bestehende Gegner und Quests** einbauen. Kanon-Vorgabe: **vorerst kein Flächenschaden**. Die Waffen der Stufe 70 gibt es nur in der Rissgrube, darum liegen alle Teile hier darunter.

## Die Modelle

| Datei | Was | Art |
|---|---|---|
| Weapon_Glaive_Seelenschnitter | Glefe (Stangenwaffe) | Nahkampf, zweihändig |
| Weapon_Spear_Wuestenwind | Speer | Nahkampf (Speer gibt es schon als Art) |
| Weapon_Scythe_Mondsichel | Sense | Nahkampf, zweihändig |
| Weapon_Grimoire_Arkanum | Zauberbuch | Magie, einhändig (neue Form) |
| Weapon_Chakram_Donnerrad | Wurfring | Fernkampf, kehrt zurück, ohne Munition (neue Form) |
| StaerkeHelm (Mann/Frau) | Hörnerhelm | Kopf, Nahkampf |
| FernkampfHut (Mann/Frau) | grüner Federhut | Kopf, Fernkampf |
| MagieHut (Mann/Frau) | lila Sternenhut | Kopf, Magie |

## Vorschlag: Quelle, Stufe, Kniff

### Die drei Kopfteile = die „Ausrüstung mit Stilboni“ (Kanon „für später“)
Die Hüte passen genau zur Idee des Nutzers vom 27.11.: Teile mit Zusatzbonus je Kampfstil (Nahkampf Stärke, Fernkampf Fernkampf-Stärke, Magie % Magieschaden). Statt eines eigenen Minispiels kommen sie als **seltene Boss- und Gegner-Drops**.

| Teil (Name-Vorschlag) | Quelle | Stufe | Bonus | Chance |
|---|---|---|---|---|
| **Hörnerhelm** | **Tjark Sölde** (Söldner, Nahkampf; Boss „sicher“) | 45 | **+4 Stärke**, Abwehr etwas unter einem normalen Helm der Stufe | 1 : 150 je Sieg |
| **Federhut** | **Federmutter Ravena** (Federn; Boss „sicher“) | 40 | **+4 Fernkampf-Stärke** | 1 : 150 je Sieg |
| **Sternenhut** | **Kerkermeister** im Rabengrund (Rabenkult, normaler Gegner) | 45 | **+3 % Magieschaden** | 1 : 400 je Kill |

### Die fünf Waffen

| Waffe | Quelle | Stufe | Kniff (nur ein Ziel) | Chance |
|---|---|---|---|---|
| **Wüstenwind** (Speer) | **Karawanenräuber** in den Glutsanden (normale Gegner) | 50 | **flink:** Takt 3 statt 4 wie andere Speere, dafür etwas schwächer; Reichweite 2 Felder | 1 : 500 je Kill |
| **Seelenschnitter** (Glefe) | **Der Graue Hauptmann** (untot, alte Wacht; Boss „gefährlich“) | 55 | **Seelenernte:** wer mit ihm einen Gegner tötet, heilt 2 Leben | 1 : 200 je Sieg |
| **Mondsichel** (Sense) | **die normalen Rabensoldaten**: Novize und Akoluthen des Rabenordens (Rabenmoor, Rabengrund) – Nutzer 30.11. | **40** (Voraussetzung **Geschick 40**, Nutzer 30.11.) | **Nachtschnitt:** +10 % Max Hit gegen Untote und Rabenkult | **1 : 250** je Kill (Nutzer) |
| **Arkanum** (Zauberbuch) | **Turmwächter** im Grünen Turm (Ostufer, normaler Gegner) | 55 | einhändig, **Nebenhand frei**; jeder 5. Zauber kostet keine Zeit (sofort der nächste) | 1 : 400 je Kill |
| **Donnerrad** (Chakram) | **Die Sturmschwinge** (Hüterin des Grauhorns; „gefährlich“) | 65 | fliegt hin und **kehrt zurück**, **ohne Munition**. Nutzer 30.11.: **schneller als ein Kurzbogen** (2 Ticks statt 3), **kürzere Reichweite** (4 statt 5 Felder), **leicht schwächer** (Max Hit etwa 90 % eines Kurzbogens gleicher Stufe). Keine Betäubung, **das Tempo ist die Besonderheit** (Nutzer 30.11.) | 1 : 150 je Sieg (zusätzlich zur Rüstung) |

Alle Teile: **handelbar**, Seltenheit „episch“ (Hüte „selten“).
**Warum so:** Jede Quelle passt zum Thema (Söldner, Federn, Rabenkult, Wüste, Seelen der Wacht, Sturm), und es kommen nur Drops an Gegner, die es schon gibt. Es braucht keine neue Quest und keinen neuen Ort.

## Werte (Vorschlag Konzept-Chat, 30.11.)

Eingeordnet zwischen den vorhandenen Stufen **Legendär (45)** und **Mythisch (65)** derselben Waffenart (`gegenstaende.ts`), ungefähr nach Stufe gemittelt.
Schreibweise wie im Spiel: Abwehr `[nah, fern, magie]`, Angriffsboni der Rüstung `mal: [Fernkampf, Magie]`.

### Waffen

| Waffe | Voraussetzung | Takt | Reichweite | Werte | Vergleich |
|---|---|---|---|---|---|
| **Wüstenwind** (Speer, zweihändig) | Geschick 50 | **3** | 2 | Geschick 35, Stärke 40, Abwehr [13, 13, 0] | **flinker Speer** (Nutzer 30.11.): Takt 3 statt 4, dafür etwa 85 % der Werte eines Speers dieser Stufe (Speer legendär 36/42, mythisch 55/60) |
| **Seelenschnitter** (Glefe, zweihändig) | Stärke 55 | 4 | 2 | Geschick 72, Stärke 76, Abwehr [8, 8, 0] | etwas unter dem Zweihänder (legendär 69/70, mythisch 92/93), dafür 2 Felder Reichweite |
| **Mondsichel** (Sense, zweihändig) | Geschick 40 | 4 | 1 | Geschick 50, Stärke 54; **+10 % Max Hit gegen Untote und Rabenkult** | Zweihänder episch 43/44, legendär 69/70 |
| **Arkanum** (Zauberbuch, einhändig) | Magie 55 | 5 | 6 | Genauigkeit 20, Magie-Stärke 196 | Stab legendär 20/192, mythisch 25/208; einhändig, darum knapp darunter |
| **Donnerrad** (Chakram) | Fernkampf 65 | **2** | **4** | Fernkampf-Angriff 62, Fernkampf-Stärke 54 | Kurzbogen mythisch: Takt 3, Reichweite 5, 69/60 (also etwa 90 %) |

### Kopfteile

| Teil | Voraussetzung | Abwehr | Angriffsbonus | Stilbonus | Vergleich |
|---|---|---|---|---|---|
| **Hörnerhelm** | Defense 45 | [26, 26, −1] | – | **+4 Stärke** | Eisenwacht-Helm legendär [30, 30, −1] |
| **Federhut** | Defense 40 | [9, 9, 7] | Fernkampf +5, Magie −1 | **+4 Fernkampf-Stärke** | Jägerkapuze episch [9, 9, 6] / legendär [10, 10, 8] |
| **Sternenhut** | Defense 45 | [6, 6, 6] | Magie +6 | **+3 % Magieschaden** | Magierkapuze legendär [6, 6, 6], Magie +6 |

Die Stilboni nutzen die vorhandenen Felder `bonus.staerke`, `bonus.fernStaerke` und `bonus.magieSchaden`.

## Was es dafür braucht

| Rolle | Aufgabe |
|---|---|
| Figuren | Modelle einbinden (fabrik): Hüte für Mann und Frau nach den Helm-Regeln (Haare ausblenden); Waffen mit Haltepunkten; **Animationen:** Schlag für Stangenwaffen (Glefe, Sense), **Wurf** für das Donnerrad, **Zaubern mit Buch** |
| Systeme | neue Waffenarten: **Stangenwaffe (zweihändig)**, **Wurfring** (kehrt zurück, ohne Munition), **Zauberbuch** (einhändig, Nebenhand frei); Kniffe: Heilung beim Töten, „Zauber ohne Zeit“; % Magieschaden am Kopfteil (gibt es durch Frostschleier schon) |
| Integration | Gegenstände mit Werten, Drops an Tjark, Federmutter, Kerkermeister, Karawanenräuber, Grauer Hauptmann, Rabensoldaten (Novize, Akoluthen), Turmwächter, Sturmschwinge |
| Oberfläche | Bilder im Rucksack, Werte im Tooltip |

## Offen
- Genaue Werte (Integration), Animationen (Figuren).
