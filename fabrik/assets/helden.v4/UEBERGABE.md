# Helden v4 – Übergabe der Spieldateien

Die Spieldateien liegen neben Helden v3 und stören es nicht: `img/figuren-echt3d/held4mann.*` und `held4frau.*`.
Live ist weiterhin v3 (`basemann3d`, `basefrau3d`). Umgestellt wird erst, wenn Client (Systeme) und Gegenstände (Integration) so weit sind.

Gebaut mit `fabrik/v4_spiel.sh` (ein Lauf: Bewegungen, Stufen, Teile, Hauttexturen, Regeln, Handy-Fassungen), danach `node werkzeug/modelle_komprimieren.mjs`.

## Dateien je Figur (`<f>` = `held4mann` oder `held4frau`)

| Datei | Inhalt |
|---|---|
| `<f>.glb`, `<f>.mobil.glb` | Grundfigur: Skelett (43 Knochen), Körperstellen, Frisuren, Bärte (nur Mann), 30 Bewegungen |
| `<f>.json` | Verzeichnis: alle Teile, Bewegungen, Frisuren, Bärte, Hautfarben, Zuordnung v3 → v4 |
| `<f>.haut.<farbe>.webp` | Körpertextur je Hautfarbe (`hell`, `mittel`, `oliv`, `braun`, `dunkel`) – wie bei v3 auf alle Netze `koerper.*` legen |
| `<f>.teile/<id>.glb` (+ `.mobil.glb`) | ein Teil je Datei; Grundsets und einige Waffen je Stufe als `<id>.<stufe>.glb` |

## Was gleich bleibt wie bei v3

- Aufbau: Grunddatei + `.teile/` + json; Teile heißen weiter `kopf.helm.*`, `ruestung.brust.*`, `ruestung.beine.*`, `ruestung.umhang.*`, `waffe.*`, `schild.*`.
- Rüstungsteile sind gehäutete Netze mit eigenem Skelett (Knochen über den Namen binden).
- Waffen, Schilde und Umhänge sind starre Netze unter einem Knoten, der wie der Knochen heißt; ihre ids und Stufen sind dieselben wie bei v3
  (umgesetzt mit `fabrik/v4_waffen.py`, gleiche Dateinamen).
- Regeln stehen als `extras` am Netz der Teil-Datei (`verdeckt`, `haar`, `bart`) und im json.
- Namen der Bewegungen (`ruhe`, `gehen`, `stich`, `hieb2h`, `werk_hammer`, `angeln` …).

## Was sich ändert

- **Knochennamen:** `Hips, Spine, Chest, UpperChest, Neck, Head, Left/Right Shoulder, UpperArm, LowerArm, Hand, UpperLeg, LowerLeg, Foot, Toes`
  und je Hand `Thumb1–2, Index1–2, Middle1–2, Ring1–2, Little1–2`. Starre Teile hängen an `RightHand`, `LeftHand`, `LeftLowerArm` (Schild), `UpperChest` (Umhang)
  statt `hand.R`, `hand.L`, `unterarm.L`, `brust`.
- **Körperstellen:** `koerper.schaedel`, `koerper.gesicht`, `koerper.hals`, `koerper.rumpf`, `koerper.beine`, `koerper.hose`, `koerper.haende`, `koerper.fuesse` (v3 hatte neun).
  Welche es gibt und was ein Teil verdeckt, immer aus den Dateien lesen (`extras.stelle`, `extras.verdeckt`) – nicht fest im Client hinterlegen.
  Kopf: geschlossene Helme verdecken `schaedel`, `gesicht`, `hals`; die Kapuzen von Magier und Frostmagier `schaedel` und `hals` (Gesicht schaut heraus);
  die Fellhaube nur `schaedel` (Gesicht, Kinn und Hals schauen heraus; `bart` bleibt sichtbar – Entscheidung des Nutzers: Bart überall, wo man das ganze Gesicht sieht).
  Beine: alle Beinteile verdecken `beine` und `hose`; nur die Rabenmoor-Beine verdecken allein `beine` – sie werden über der Hose getragen.
  Beim Mann ist `koerper.beine` leer und fehlt in der Datei (seine Hose ist ganz `koerper.hose`); bei der Frau bleiben dort nur zwei Flächen. Brust verdeckt `rumpf`.
  Hände und Füße: Handschuhe (`ruestung.haende.*`) verdecken `haende`, Schuhe (`ruestung.fuesse.*`) verdecken `fuesse` (Etappe 2, siehe unten).
- **Drei Rüstungsplätze:** Kopf, Brust, Beine. Jedes Set ist in genau diese drei Dateien zerlegt.
- **Stufen der Grundsets:** `plattenpanzer`, `waldlaeufer`, `magier` gibt es nur je Stufe (`<id>.gewoehnlich|selten|episch|legendaer|mythisch.glb`), keine Datei ohne Stufe.
- **Neue Bewegungen:** `ruhe_bogen`, `gehen_bogen`, `laufen_bogen` (Bogen liegt waagerecht in der linken Hand), `schild_laufen`.
  Im json steht je Bewegung `dauer` (s) und `schleife`, nicht mehr `bilder`/`rate`.
- **Frisuren und Bärte:** neue ids (json `frisuren`, `baerte` mit Anzeigenamen). Die Texturen sind grau; je Eintrag steht `gebaut` (mittlere Farbe) als Bezug
  für das Einfärben mit der Haarfarbe (wie `faerben()` bei v3). Die Frau hat keine Bärte.
- **Haut:** keine Bezugshelligkeit mehr (`haut_bezug` 0) – die Hautfarbe kommt nur über die Körpertextur.
- **Einsteigerbogen:** `waffe.bogen.jagd.glb` ist jetzt der neue Trainingsbogen des Nutzers (Entscheidung des Nutzers: ersetzt den Einsteigerbogen zu Beginn).
  Er hat die Spann-Form `Draw` (Morph-Target); `extras.sehne` am Netz und im json: Wert = (Abstand Zughand–Bogenfaust − `ruhe_m` 0,166) / `weg_m` 0,62, begrenzt auf 0…1.
  Dazu gibt es ihn als **Wachbogen** `waffe.bogen.wache.glb` (neu; v3 zeigte dafür `waffe.bogen.jagd`). Stufen-Fassungen des Trainingsbogens gibt es nicht mehr
  (Entscheidung des Nutzers; v3 hatte `waffe.bogen.jagd.selten` … `.mythisch`, für die es keine Gegenstände gibt).
  **Kurz- und Langbogen** (`waffe.mondbogen.kurz`, `waffe.mondbogen.lang`, je ohne Stufe = selten und gewoehnlich, episch, legendaer, mythisch) sind ebenfalls
  aus dem Trainingsbogen gebaut (Länge × 0,85 bzw. × 1,3; Entscheidung des Nutzers: lösen die bisherigen Stufen ab) – gleiche Kennungen wie in v3, eigene Werte in `extras.sehne`.
  Die übrigen Bögen (`waffe.bogen`, `waffe.bogen.hartwig`, `waffe.seelenbogen`) sind die Modelle aus v3 ohne Spann-Form und bleiben starr.
  Die Sehne nur spannen, solange die Zughand in der Bewegung `bogen` an der Sehne ist (etwa 27 % bis 69 % der Dauer); sonst Wert 0. In `ruhe_bogen` und beim Gehen
  liegen die Hände zufällig in ähnlichem Abstand, die Formel allein würde die Sehne dort spannen.
  Die Handy-Fassungen dieser Bögen sind dieselben Dateien (765 Punkte; Ausdünnen würde die Form zerstören).

## Standardwaffen, Schild und Werkzeuge (neue Modelle, 30.11.)

Zwölf Reihen haben neue Modelle des Nutzers (`fabrik/assets/helden.v4/waffen/standard/`): Schwert, Dolch, Zweihänder, Streitkolben, Speer, Stab, Holzbeil,
Spitzhacke, Armbrust, Kurzbogen, Langbogen, Schild – Training bis legendär aus dem Grundmodell, mythisch aus dem Prunkmodell. Kennungen und Stufen-Dateien
sind dieselben wie vorher, an den Gegenständen ist nichts zu ändern. Stufenfarbe = Farbe der Seltenheit im Spiel (Training grau, gewöhnlich hell,
selten grün, episch blau, legendär orange, mythisch magenta), Leuchten ab episch.
- Kurz- und Langbogen haben neue Werte in `extras.sehne`; die Armbrust hat die Spann-Form `Draw` (bisher nicht angesteuert, bleibt entspannt).
- Pfeil und Bolzen der neuen Modelle sind noch nicht dabei – das Spiel müsste sie beim Spannen ein- und ausblenden.
- Der neue Schild ist ein Spitzschild (etwa 1 m hoch). Die breite Seite zeigt in allen Schild-Bewegungen nach oben (Entscheidung des Nutzers); der Winkel ist dafür aus den Bewegungen errechnet.
- Alt bleiben: die Einzelstücke, Hammer, Angelrute, Sichel, Fischreuse; Trainings- und Wachbogen behalten ihr Modell.

## Zuordnung der Rüstungen v3 → v4 (Vorschlag, json `ersetzt`)

| v3 | v4 |
|---|---|
| Eisenwacht (`kopf.helm.eisenwacht`, `ruestung.brust.eisenwacht`, `ruestung.beine.eisenschienen`) | `…plattenpanzer` (in Stufen) |
| Jäger (`kopf.helm.jaegerkapuze`, `ruestung.brust.jaeger`, `ruestung.beine.jaeger`) | `…waldlaeufer` (in Stufen) |
| Magier (`kopf.helm.magierkapuze`, `ruestung.brust.magier`, `ruestung.beine.magierrock`) | `…magier` (in Stufen) |
| Rabe | `…rabenmoor` |
| Steinvogt (Löwenwacht) | `…gladiator` |
| Sturmfeder | `…goldadler` |
| Frostschleier | `…frostmagier` |
| `ruestung.brust.lederpanzer` | `ruestung.brust.trainingsleder` |
| `ruestung.brust.magiepanzer` | `ruestung.brust.trainingsrobe` |
| `kopf.helm.fellhaube` | `kopf.helm.fellhaube` (neues Modell des Nutzers, nur Helm) |

Laut Leitstelle (30.11.) bleiben die **Spielnamen** der Boss-Sets Löwenwacht, Sturmfeder und Frostschleier; Gladiator, Goldadler und Frostmagier sind nur die Namen der Modelle und Dateien.

Teile von v3 ohne Gegenstück, die es als Dateien noch gibt (`wacht`, `sternplatte`, `sturmzahn`), sind nicht umgesetzt.

## Gespeicherte Helden: alte Frisuren und Bärte → neue (Vorschlag, json `frisur_ersetzt`, `bart_ersetzt`)

Bestehende Spielstände werden nicht verändert (Vorgabe des Nutzers). Der Client übersetzt die gespeicherte Kennung beim Laden.

| Mann, alt | neu | | Frau, alt | neu |
|---|---|---|---|---|
| Glatze `glatze` | Glatze `glatze` | | Glatze `glatze` | Glatze `glatze` |
| Kurz (Militär) `militaer` | Undercut `undercut` | | Dutt `dutt_hoch` | Dutt `dutt` |
| Undercut mit Knoten `undercut_bun` | Haarknoten `knoten` | | Hochgesteckt `wuschel_hoch` | Gewellt `wellen` |
| Zerzaust `zerzaust` | Stachelig `stachel` | | Pixie `pixie` | Bob `bob` |
| Zopf `zopf_eng` | Langer Zopf `langzopf` | | Zopf `zopf_wild` | Seitenzopf `seitenzopf` |
| Scheitel `scheitel` | Schulterlang `offen` | | Seitenbob `seitenbob` | Bob `bob` |

| Bart, alt | neu |
|---|---|
| Ohne `ohne` | Ohne `ohne` |
| Dreitagebart `stoppeln` | Kurzer Bart `kurz` |
| Vollbart `vollbart` | Vollbart `vollbart` |
| Hufeisen `hufeisen` | Spitzbart `spitzbart` |
| Schnurrbart `schnurrbart` | Spitzbart `spitzbart` |
| Langer Bart `wikinger` | Langer Bart `lang` |

Ohne altes Gegenstück (nur neu wählbar): Frau Pferdeschwanz; Bart Bartzöpfe. Hufeisen und Schnurrbart fallen beide auf den Spitzbart, Pixie und Seitenbob auf den Bob.
Haar- und Hautfarben behalten ihre Kennungen.

## Geprüft und nicht geprüft

- **Haltepunkt der starren Teile:** Am 30.11. hingen Waffen, Schilde und Umhänge um 90° verdreht (Fehler im Bau-Werkzeug, behoben). Seitdem ist für alle
  starren Dateien beider Figuren (auch die Handy-Fassungen) nachgerechnet, dass der Knoten genau wie der Knochen der Grundfigur liegt.
- Geprüft im Browser mit three.js (Heldengenerator, `generator/`): je zehn Fälle für Mann und Frau – Schwert mit Schild, Zweihänder, Trainingsbogen
  (Schuss und Ruhe), Block, Speer, Stab, Armbrust, Gehen mit Schild und Umhang.
- Die Bilder `vorschau/waffen_mann.png`, `waffen_frau.png`, `spielaufbau.png` stammen aus Blender und haben den Fehler nicht gezeigt – als Beleg taugen sie nicht.
- Nicht geprüft: im echten Client geladen; Handy-Fassungen im Bild; die übrigen etwa 40 Waffen und Schilde einzeln; Leuchten der Stufen im Spiel-Licht.
- Bekannt: Die Rüstungsteile sind dichter als bei v3 (bis etwa 7.000 Flächen je Teil in voller Fassung, v3 um 1.500 Punkte).

## Handschuhe, Schuhe und Hüte (Einzelteile des Nutzers, 03.12., Etappe 2)

Quellen: `fabrik/assets/helden.v4/<g>/einzelteile/<Name>.glb` (Frau: die PlainFemale-Fassung), Übersicht `vorschau/einzelteile.webp`.
Gebaut mit `v4_bauen.py … einzel=1 nur=teile` (Liste `EINZEL`), dann Regeln, Handy-Fassungen, Komprimieren wie oben. Je Figur eine Datei ohne Stufen:

| Teil | Platz | verdeckt | Quelle |
|---|---|---|---|
| `ruestung.haende.staerke`, `.waldlaeufer`, `.magie` | haende | `haende` | StaerkeHand, Waldlaeufer, MagieHand |
| `ruestung.fuesse.abwehr`, `.fernkampf`, `.leichtigkeit`, `.magie`, `.staerke` | fuesse | `fuesse` | Abwehr, Fernkampf, Leichtigkeit, Magie, Staerke |
| `kopf.helm.fernkampfhut`, `.magiehut`, `.staerkehelm` | helm | `schaedel` (Haar aus, Bart bleibt – das ganze Gesicht ist zu sehen) | FernkampfHut, MagieHut, StaerkeHelm |

Die Fellhaube des Pakets ist dieselbe Datei wie `kopf.helm.fellhaube` (schon im Spiel).

**Beute Etappe 2 (03.12.):** Sets ohne Kopf aus je einer Datei (`EINZEL`, mehrere Plätze): `ruestung.brust|beine.waldmagier` und `….bergmann` (nur Brust und Beine – Entscheidung des Nutzers; Kernbaum bzw. Bohrwurm).
Waffen (Einzelstücke, `waffen/einzel/README.md`): `waffe.waldgottstab` (rechte Hand), `waffe.steingolembogen` (linke Hand, Spann-Form `Draw`, Handy-Fassung = dieselbe Datei).
