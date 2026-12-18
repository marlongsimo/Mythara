# Held v5 fürs Spiel bauen

Baut aus `fabrik/assets/helden.v5` (Zweig `claude/held-v5`) das Spielpaket unter `img/figuren-echt3d/held5/`.
Die Skripte enthalten noch Pfade aus der Arbeitsumgebung der Figuren-Sitzung; vor erneutem Lauf anpassen.

1. `koerper.py <g> <helden.v5> <aus.glb>`: Körper + Grundkleidung (als `koerper.rumpf/hose/fuesse`) + Frisuren/Bärte (`kopf.haar.*`, `kopf.bart.*`) + 50 Bewegungen.
2. `griff.py <held4<g>_entpackt.glb> <aus.glb> <ziel.glb>`: Griffknochen `RightHand`, `LeftHand`, `LeftLowerArm` (wie v4) an `hand_r`, `hand_l`, `lowerarm_l`, ausgerichtet an Bewegung `ruhe`, Bild 0; die Handflächenmitte (bzw. Unterarmmitte) von v4 fällt auf die von v5. Damit sitzen alle Waffen, Schilde und Werkzeuge aus `held4<g>.teile` ohne Umbau.
3. `brauen.py <ziel.glb>`: eigenes dunkles Material für die Augenbrauen.
4. `teile.py <g> <helden.v5> <ordner>`: Rüstungsteile je Platz und Stufe (`kopf.helm.*`, `ruestung.brust.*`, `ruestung.beine.*`).
5. `manifest.py`: `held5<g>.json` (Aufbau wie `held4<g>.json`, dazu `koerper.grundkleidung` und `waffen_aus`).
6. `komp_webp.mjs`: Meshopt + WebP. `vorschau.py`: Vorschaubild.

## Handy-Fassung „halb“
Mit `HALB=1` bauen `koerper.py` und `teile.py` die halbe Fassung aus denselben Quellen, also nicht aus den vollen Spieldateien. Gesicht und Hände werden auf 70 % verkleinert, Magier und Bosssets auf 60 %, die Bergwächter-Brust auf 80 % (sonst verschwindet die Rune), alles andere auf 50 %. Texturen haben 512 Pixel (Normal/ORM 256). Danach wie bei voll `griff.py`, `brauen.py` und `komp_webp.mjs`, Ausgabe mit `.halb` vor der Endung (`held5<g>.halb.glb`, `held5<g>.teile/<teil>[.<stufe>].halb.glb`). Die Haut ist `held5<g>.haut.<farbe>.halb.webp`, die volle Hauttextur auf 512 verkleinert. `NUR=<set>,…` baut nur einzelne Sets. `manifest.py` trägt alles unter `halb` in `held5<g>.json` ein.

## Haarfarbe und Oberteilfarbe (15.12.)
- `brauen.py`: Die Augenbrauen (`koerper.brauen`) bleiben grau wie Haar und Bart (gebaut [143,144,141]). Das Spiel färbt alle drei mit der Haarfarbe.
- Oberteilfarben: 10 Fassungen (`leinen` Standard, himmelblau, marine, schwarz, senf, steingrau, terrakotta, violett, waldgruen, weinrot) als Texturen zum Tauschen. Grundkleidung: `held5<g>.oberteil.grund.<farbe>.webp`, das sind die fertig gemalten Albedos aus `grundkleidung/<g>/farben`. Training: `held5<g>.oberteil.training.<farbe>.webp`. Dort ist nur der Umhang gefärbt: Flächen per `oberteil/umhang_flaechen.py` (Inseln über der Schulterhöhe nahe der Mitte, Cremeton), Farbe = Palettenton × Helligkeit der Vorlage. Handy-Fassungen haben `.halb` vor `.webp` (512 Pixel).

## Bewegungen (Animationspipeline, 15.12.)
Die 50 Bewegungen sind verbessert (Sohle auf dem Boden, Fußkontakt fest, Schleifen geschlossen, Ausreißer geglättet), dazu kommen 15 neue: Gehen und Laufen rückwärts und seitwärts, Springen, Treffer, Winken, Aufheben, Jubeln, Sitzen, Ruhe, Gehen und Laufen neu. Quelle ist die Animationspipeline des Nutzers (`bewegungen/riftmere_anim`, Beschreibung `bewegungen/Animationspipeline.md`).
`anim_tausch.mjs` setzt die Bewegungen nach Knotennamen in die vorhandenen Körperdateien (voll und `.halb`), damit Netze, Materialien und Griffknochen unverändert bleiben. Die neuen Griffknochen `griff_r`/`griff_l` der Pipeline sind (noch) nicht im Spielkörper.
Schleifen heißen in der Datei `<name>-loop`: Godot setzt beim Import den Loop und entfernt die Endung. In `held5<g>.json` stehen die Namen ohne Endung (`aktionen.<name>.datei_name` = Name in der Datei).
