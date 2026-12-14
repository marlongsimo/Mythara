# Held v5 – Körper, Grundkleidung, Rüstungen (Stand 14.12.2026)

Quaternius-Körper (Mann/Frau) mit 65-Knochen-Skelett; alle Kleidungs- und Rüstungsteile hängen am selben Skelett und passen ohne Umbau.
Die Bewegungen der Universal Animation Library (UAL1/UAL2) laufen direkt auf diesem Skelett. Nicht in Godot getestet; Ansichten aus Blender (`vorschau_*.jpg`).

## Aufbau
- `koerper/koerper_{mann,frau}.glb` – Körper in Teilen: `koerper.kopf`, `koerper.hals`, `koerper.rumpf`, `koerper.haende`, `koerper.hose`, `koerper.fuesse`; dazu Augen (Material `MI_Eyes`) und Augenbrauen (Material `MI_Hair_*`, Haarbild grau → Farbe im Editor setzen).
- `grundkleidung/{mann,frau}/` – Hemd (oberkoerper), Lederhose (unterkoerper), Schuhe. Wird getragen, solange auf dem Platz kein Rüstungsteil liegt. 10 Hemdfarben unter `farben/albedo_*.jpg`; Hose, Gürtel, Schuhe bleiben braun.
- `ruestung/<set>/{mann,frau}/` – je Set eine GLB mit `helm`, `oberkoerper`, `unterkoerper` (Training ohne Helm). Farbfassungen unter `farben/`: `albedo_<fassung>.jpg`, bei leuchtenden Sets zusätzlich `leuchten_<fassung>.jpg`. Normal- und ORM-Bild sind in der GLB eingebettet und für alle Fassungen gleich.
- `haare/{mann,frau}/` – Frisuren (`frisur_*.glb`), Bärte (`bart_*.glb`, nur Mann) und Brauen-Alternativen (`brauen_*.glb`) am selben Skelett (Quaternius Hairstyles, Kopf-Knochen), Texturen 1024². Grundfarbe grau → im Editor einfärben (Vorschau `vorschau_haare.jpg`).
  Mann: Frisuren balding, buzzed, dreads, mohawk, ponytail, simpleparted, slickback; Bärte beard, moustache, muttonchops; Brauen regular, thick.
  Frau: Frisuren bob, buns, buzzedfemale, long, longdreads, ponytail_2; Brauen female.
- `inhalt.json` – maschinenlesbar: Dateien, Teile, Dreiecke, verdeckte Körperteile, Fassungen.

## Regeln fürs Anlegen
- Jedes Teil trägt in der GLB `extras.verdeckt` (Komma-Liste). Diese Körperteile ausblenden, solange das Teil getragen wird.
- Rüstungssets haben keine Schuhe: Platz Füße trägt immer die Schuhe der Grundkleidung (verdeckt `koerper.fuesse`).
- Geschlossene Helme verdecken Kopf, Hals, Augen, Brauen (Haare/Bart dann auch ausblenden). Magier- und Eiswitwen-Hut verdecken nichts: Gesicht bleibt sichtbar.
- Fassung wechseln = Albedo- (und ggf. Leucht-)Bild im Material tauschen.

## Sets
| Set | Herkunft | Teile | Fassungen |
|---|---|---|---|
| training | Start-/Trainingsausrüstung | Ober, Unter | training |
| embersteel | Standard Nahkampf | Helm, Ober, Unter | embersteel, blutstahl, frostwacht, giftklinge, koenigsgarde, schattenmond, seelenstahl, wuestenbrand (leuchtend) |
| pirscher | Standard Fernkampf | Helm (Kapuze), Ober, Unter | pirscher, nachtpirscher, wuestenpirscher, blutpirscher, frostpirscher, moorpirscher, koenigspirscher, herbstpirscher |
| magier | Standard Magie | Hut, Ober, Unter | magier, erzmagier, nekromant, feuermagier, sturmmagier, erdmagier, astralmagier, hexer (leuchtend) |
| bergwaechter | Bossbeute T80-Nahkampfboss | Helm, Ober, Unter | bergwaechter, frostwaechter, glutwaechter (leuchtend) |
| adlerjaeger | Bossbeute T80-Adlerboss | Helm, Ober, Unter | adlerjaeger, nachtfalke, schneeadler |
| eiswitwe | Bossbeute Eiswitwe | Hut, Ober, Unter | eiswitwe, blutfrost, nachtfrost (leuchtend) |

## Dreiecke je Figur (Körperreste + Teile + Schuhe)
Grundkleidung ~19.600 (M) / 20.200 (F); Training wie Grundkleidung; geschlossene Helm-Sets ~18.000–18.300; Magier/Eiswitwe ~23.000–23.600 (Kopf sichtbar).

## Offen
- Freigabe des Nutzers für das Spiel; Einbau in Godot (Anlegen, Fassungen, Editor) durch den Godot-Lead.
- Magier-Rock klafft beim Schwerthieb etwas auf.
- Unter dem Magier- und Eiswitwen-Hut können lange Frisuren durchstechen (Regel im Editor/Spiel festlegen: z. B. nur kurze Frisuren unter Hüten).
- Mobile Fassung („halb“) noch nicht erzeugt.
