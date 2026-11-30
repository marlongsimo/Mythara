# Neue Modelle des Nutzers (30.11.): wo sie ins Spiel kommen

*Entwurf Konzept-Chat, 30.11.2026, noch nicht abgesegnet.*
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
| **Wüstenwind** (Speer) | **Karawanenräuber** in den Glutsanden (normale Gegner) | 50 | Reichweite **2 Felder** (wie ein Speer); in den Glutsanden 5 % schneller | 1 : 500 je Kill |
| **Seelenschnitter** (Glefe) | **Der Graue Hauptmann** (untot, alte Wacht; Boss „gefährlich“) | 55 | **Seelenernte:** wer mit ihm einen Gegner tötet, heilt 2 Leben | 1 : 200 je Sieg |
| **Mondsichel** (Sense) | **die normalen Rabensoldaten**: Novize und Akoluthen des Rabenordens (Rabenmoor, Rabengrund) – Nutzer 30.11. | **40** (Voraussetzung **Geschick 40**, Nutzer 30.11.) | **Nachtschnitt:** +10 % Max Hit gegen Untote und Rabenkult | **1 : 250** je Kill (Nutzer) |
| **Arkanum** (Zauberbuch) | **Turmwächter** im Grünen Turm (Ostufer, normaler Gegner) | 55 | einhändig, **Nebenhand frei**; jeder 5. Zauber kostet keine Zeit (sofort der nächste) | 1 : 400 je Kill |
| **Donnerrad** (Chakram) | **Die Sturmschwinge** (Hüterin des Grauhorns; „gefährlich“) | 65 | fliegt hin und **kehrt zurück**, **ohne Munition**. Nutzer 30.11.: **schneller als ein Kurzbogen** (3 Ticks statt 4), **kürzere Reichweite** (4 statt 6 Felder), **leicht schwächer** (Max Hit etwa 90 % eines Kurzbogens gleicher Stufe). Dazu 10 % je Treffer Betäubung 1 s (Vorschlag) | 1 : 150 je Sieg (zusätzlich zur Rüstung) |

Alle Teile: **handelbar**, Seltenheit „episch“ (Hüte „selten“).
**Warum so:** Jede Quelle passt zum Thema (Söldner, Federn, Rabenkult, Wüste, Seelen der Wacht, Sturm), und es kommen nur Drops an Gegner, die es schon gibt. Es braucht keine neue Quest und keinen neuen Ort.

## Was es dafür braucht

| Rolle | Aufgabe |
|---|---|
| Figuren | Modelle einbinden (fabrik): Hüte für Mann und Frau nach den Helm-Regeln (Haare ausblenden); Waffen mit Haltepunkten; **Animationen:** Schlag für Stangenwaffen (Glefe, Sense), **Wurf** für das Donnerrad, **Zaubern mit Buch** |
| Systeme | neue Waffenarten: **Stangenwaffe (zweihändig)**, **Wurfring** (kehrt zurück, ohne Munition), **Zauberbuch** (einhändig, Nebenhand frei); Kniffe: Heilung beim Töten, Betäubung 1 s, „Zauber ohne Zeit“; % Magieschaden am Kopfteil (gibt es durch Frostschleier schon) |
| Integration | Gegenstände mit Werten, Drops an Tjark, Federmutter, Kerkermeister, Karawanenräuber, Grauer Hauptmann, Rabensoldaten (Novize, Akoluthen), Turmwächter, Sturmschwinge |
| Oberfläche | Bilder im Rucksack, Werte im Tooltip |

## Offen (an den Nutzer)
1. ~~Mondsichel~~ entschieden: Rabensoldaten, 1 : 250, Geschick 40. Gewollt: gegen den Obersten Rabenpriester (schwach gegen Nahkampf, Rabenkult) ist sie für Helden um Stufe 40–55 fast die beste Waffe, eine Nahkampf-Schwester zum Lindenstab (+15 % gegen Untote und Rabenkult).
- Donnerrad: Betäubung behalten oder nur Tempo?
2. Passen die **Namen** (Hörnerhelm, Federhut, Sternenhut; die Waffen behalten deine Namen)?
3. **Stufen und Chancen** so, oder sollen die Teile höher liegen?
