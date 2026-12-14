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
- `animationen/animationen_{mann,frau}.glb` – alle 50 Bewegungen des Held v4 mit denselben Namen (ruhe, gehen, laufen, hieb1h, bogen, zauber_stab, angeln, werk_*, tod …), übertragen mit `fabrik/v5_animation_umlegen.py` (Vorschau `vorschau_animationen.jpg`).
- `inhalt.json` – maschinenlesbar: Dateien, Teile, Dreiecke, verdeckte Körperteile, Fassungen.

## Regeln fürs Anlegen
- Jedes Teil trägt in der GLB `extras.verdeckt` (Komma-Liste). Diese Körperteile ausblenden, solange das Teil getragen wird.
- Rüstungssets haben keine Schuhe: Platz Füße trägt immer die Schuhe der Grundkleidung (verdeckt `koerper.fuesse`).
- Jeder Helm und Hut verdeckt die Frisur (`frisur`). Geschlossene Helme verdecken zusätzlich Kopf, Hals, Augen, Brauen und Bart (`bart`). Magier- und Eiswitwen-Hut lassen das Gesicht (mit Bart) sichtbar.
- Fassung wechseln = Albedo- (und ggf. Leucht-)Bild im Material tauschen.

## Sets
| Set | Herkunft | Teile | Fassungen |
|---|---|---|---|
| training | Start-/Trainingsausrüstung | Ober, Unter | training |
| embersteel | Standard Nahkampf | Helm, Ober, Unter | embersteel, blutstahl, frostwacht, giftklinge, koenigsgarde, schattenmond, seelenstahl, wuestenbrand (leuchtend) |
| pirscher | Standard Fernkampf | Helm (Kapuze), Ober, Unter | pirscher, nachtpirscher, wuestenpirscher, blutpirscher, frostpirscher, moorpirscher, koenigspirscher, herbstpirscher |
| magier | Standard Magie | Hut, Ober, Unter | magier, erzmagier, nekromant, feuermagier, sturmmagier, erdmagier, astralmagier, hexer (leuchtend) |
| bergwaechter | Bossbeute Stufe 70: Grumhold | Helm, Ober, Unter | bergwaechter, frostwaechter, glutwaechter (leuchtend) |
| adlerjaeger | Bossbeute Stufe 70: Sturmschwinge | Helm, Ober, Unter | adlerjaeger, nachtfalke, schneeadler |
| rabenmoor | Raben-Set | Helm, Ober, Unter | dunkellila (leuchtend) |
| hoernerhelm | Einzelhelm (Stärke) | Helm | hoernerhelm |
| fellhaube | Einzelhelm (Fernkampf) | Haube | braunbaer |
| federhut | Einzelhelm (Fernkampf-Stärke) | Hut | federhut |
| sternenhut | Einzelhelm (Magie) | Hut | sternenhut |
| eiswitwe | Bossbeute Stufe 70: Frostwitwe | Hut, Ober, Unter | eiswitwe, blutfrost, nachtfrost (leuchtend) |

## Zuordnung im Spiel (Vorschlag, `inhalt.json` → `spiel`)
| Spiel-Satz | v5-Set | Einfach | Selten | Episch | Legendär | Mythisch | Aufwertung |
|---|---|---|---|---|---|---|---|
| Eisenwacht | embersteel | embersteel | giftklinge | frostwacht | wuestenbrand | schattenmond | Wachtstahl: koenigsgarde |
| Jäger | pirscher | wuestenpirscher | pirscher | koenigspirscher | herbstpirscher | blutpirscher | Fellfutter: frostpirscher |
| Magier | magier | erdmagier | hexer | sturmmagier | feuermagier | magier | – |
Raben-Set → rabenmoor (dunkellila); Löwenwacht → bergwaechter (bergwaechter); Sturmfeder → adlerjaeger (schneeadler); Frostschleier → eiswitwe (eiswitwe); Training (Nutzer 14.12.): Oberteil = Trainings-Lederpanzer (Start Fernkampf), Hose = neue Trainingshose statt Trainingsrobe (Start Magie). Waffen und Schilde bleiben die alten Modelle.

## Dreiecke je Figur (Körperreste + Teile + Schuhe)
Grundkleidung ~19.600 (M) / 20.200 (F); Training wie Grundkleidung; geschlossene Helm-Sets ~18.000–18.300; Magier/Eiswitwe ~23.000–23.600 (Kopf sichtbar).

## Offen
- Freigabe des Nutzers für das Spiel; Einbau in Godot (Anlegen, Fassungen, Editor) durch den Godot-Lead.
- Magier-Rock klafft beim Schwerthieb etwas auf.
- Mobile Fassung („halb“) noch nicht erzeugt.
