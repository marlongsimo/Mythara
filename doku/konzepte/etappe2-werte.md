# Etappe 2: Werte für Lichtergrotte und Skilling-Bosse (Vorschlag)

*Konzept-Chat, 3.12.2026. Vorschlag, noch nicht abgesegnet.* Schreibweise wie in `gegenstaende.ts`: Abwehr `[nah, fern, magie]`, Angriff `mal: [Fernkampf, Magie]`.

## 1. Liams Laden (Lichtergrotte): 3 Handschuhe + 3 Schuhe, T1
T1 heißt hier: Voraussetzung **Defense 10**, Werte etwa so stark wie ein halbes gewöhnliches Helmteil (Eisenwacht-Helm gewöhnlich [12, 12, −1], Jägerkapuze gewöhnlich [6, 4, 4], Magierkapuze gewöhnlich [0, 0, 2]). Eine spürbare, aber kleine Verbesserung, weil der Platz vorher leer war.

| Teil (Modell) | Abwehr | Boni | Preis |
|---|---|---|---|
| Stärke-Handschuhe (`haende.staerke`) | [3, 3, 0] | Geschick +2, Stärke +2 | 200 Marken |
| Stärke-Stiefel (`fuesse.staerke`) | [4, 4, −1] | Stärke +2 | 200 Marken |
| Waldläufer-Handschuhe (`haende.waldlaeufer`) | [2, 2, 1] | Fernkampf-Angriff +3, Fernkampf-Stärke +1 | 200 Marken |
| Waldläufer-Schuhe (`fuesse.fernkampf`) | [2, 2, 1] | Fernkampf-Angriff +2, Fernkampf-Stärke +1 | 200 Marken |
| Magie-Handschuhe (`haende.magie`) | [0, 0, 2] | Magie-Angriff +3 | 200 Marken |
| Magie-Schnabelschuhe (`fuesse.magie`) | [0, 0, 2] | Magie-Angriff +2, Magieschaden +1 % | 200 Marken |

Ein Paar (Handschuhe + Schuhe) kostet 400 Marken, also etwa **20 Durchgänge** (ein guter Durchgang bringt 15–25 Marken). Bei 10 Minuten je Durchgang rund 3–4 Stunden. Weniger als die 250 je Teil des Richtwerts, weil die Teile nur T1 sind.

## 2. Die zwei übrigen Schuhe (nicht im Laden)

| Teil | Werte | Quelle |
|---|---|---|
| **Abwehrschuhe** (`fuesse.abwehr`, Platte) | Defense 20; [6, 6, −1] | Drop beim **Wiedergänger** (alte Wacht, Fahle Weiten), 1 : 200. Alte Stiefel der Wacht passen dorthin. |
| **Schuhe der Leichtigkeit** (`fuesse.leichtigkeit`, Flügel) | keine Abwehr; Sprint verbraucht 10 % weniger Ausdauer | Lohn der Kielmund-Quest **„Der Brief des Ratsherrn“** (Botengang durch alle Viertel). Laufschuhe für einen Läufer. |

## 3. Normale Beute der Skilling-Bosse
Niveau eines höheren Midgame-Bosses (vgl. Grauer Hauptmann, Sandmutter in `beutetabellen.md`).

**Kranker Kernbaum** (Magie-schwach, Holz)

| Beute | Menge | Chance |
|---|---|---|
| Splitter | 80–160 | immer |
| Kernbaumstamm | 4–8 | immer |
| Weltenbaumstamm | 1–3 | 25 % |
| Seelenlicht | 1–2 | 30 % |
| Mondtuch-Robe / -Rock / Moorweidenstab (episch) | 1 | je 1 : 120 (zusammen 1 : 40) |
| Splittertuch-Robe / -Rock / Kernholzstab (legendär) | 1 | je 1 : 360 (zusammen 1 : 120) |

**Bohrwurm** (Fernkampf-schwach, Erz)

| Beute | Menge | Chance |
|---|---|---|
| Splitter | 80–160 | immer |
| Splittereisenerz | 5–10 | immer |
| Ureisenerz | 2–4 | 25 % |
| Splittereisenbarren | 2–4 | 20 % |
| Moorleder-Wams / -Hose / Moorweiden-Langbogen (episch) | 1 | je 1 : 120 (zusammen 1 : 40) |
| Splitterleder-Wams / -Hose / Kernholz-Langbogen (legendär) | 1 | je 1 : 360 (zusammen 1 : 120) |

Dazu das Berufs-Pet 1 : 400 (entschieden).

## 4. Seltene Beute (Modelle des Nutzers), Nischenteile T50–65

| Teil | Voraussetzung | Werte | Nische | Chance |
|---|---|---|---|---|
| **Waldmagier-Robe** | Defense 55 | [8, 8, 24], Magie-Angriff +28, Magieschaden +1 % | mehr Angriff, kaum Abwehr gegen Nah/Fern (Magierrobe legendär [10, 10, 22] +22, mythisch [50, 50, 30] +30) | 1 : 150 |
| **Waldmagier-Rock** | Defense 55 | [6, 6, 18], Magie-Angriff +22 | wie oben (Rock legendär +17, mythisch +22) | 1 : 150 |
| **Bergmann-Jacke** | Defense 55 | [55, 48, 30], Fernkampf-Angriff +18, Magie −15 | zäher Schütze: viel Abwehr gegen Nahkampf, weniger Angriff (Jägerwams legendär [40, 40, 40] +20, mythisch [54, 55, 50] +30) | 1 : 150 |
| **Bergmann-Hose** | Defense 55 | [30, 24, 15], Fernkampf-Angriff +11, Magie −10 | wie oben (Jägerhose legendär [20, 20, 14] +11, mythisch [25, 27, 24] +17) | 1 : 150 |
| **Waldgottstab** | Magie 60 | Takt 5, Reichweite 6, Genauigkeit 22, Magie-Stärke 198 | zwischen Kernholzstab (20/192) und Weltenbaumstab (25/208); Spezial: Ranken 4 s, 75 % Schaden | 1 : 300 |
| **Steingolembogen** | Fernkampf 60 | Takt **6** (Langbogen 5), Reichweite **8** (Langbogen 7), Fernkampf-Angriff 52, Fernkampf-Stärke 78 | langsamer, weiter, härter; Spezial: alle Verteidigungen −15 % für 10 s | 1 : 300 |

Dazu je Rüstungsteil **+0,5 % Berufs-XP**, beide Teile zusammen **+3 unsichtbare Level** (Kanon). Chance auf irgendein seltenes Teil je Sieg etwa 1 : 60, ähnlich wie bei den Hütern (1 : 75).

## 5. Eintritt 15 Splitter: passt
- Ein Durchgang kostet damit etwa so viel wie **ein bis zwei Kills** eines niedrigen Gegners (12–24 Splitter) und bringt über Lichtkiste, Seelenlichter und XP deutlich mehr zurück.
- Waffenladen für dieselben XP kostet ein Vielfaches (2 Splitter je Ladung). Die Grotte bleibt der **günstige, langsamere** Weg, wie gewollt.
- Neulinge auf Splitterbinden 1 können sich das leisten. Eine echte Senke ist es nicht, das sind Splittersteine (250), Meister-Zeichen (25.000) und Schiffslinien.
