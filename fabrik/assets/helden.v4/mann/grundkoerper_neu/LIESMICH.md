# Neuer Grundkörper Mann (MaleGrund) – Machbarkeitstest 11.12.2026

Der Nutzer hat `MaleGrund.glb` geliefert (reines Netz, 3.196 Dreiecke, ohne UVs, Material und Skelett, 1 Einheit hoch, A-leicht, sehr muskulös).
Wunsch des Nutzers: soll der neue Helden-Baustein werden.

**Ergebnis:** Das bestehende Skelett (`skelett/skelett_humanoid.glb`, 43 Knochen) und seine Bewegungen (Idle, Walk, Run) laufen auf dem neuen Körper
(`grundkoerper_neu.glb`, Vorschau `vorschau_walk.png`).

## So entstanden
1. `schritt1_einpassen.py`: Körper auf 1,80 m skaliert, Knochen an die Gelenke des neuen Körpers gesetzt (Beine, Arme, Hände mit Fingern, Rumpf), automatische Gewichte.
2. `schritt2_apose.py`: Körper in die Ruhepose des alten Skeletts gedreht (jeder Knochen bekommt die Richtung des alten Knochens), Netz festgeschrieben,
   altes Skelett mit den neuen Gelenkabständen darunter. Dadurch gelten Idle, Walk, Run und alle Bewegungen aus `fabrik/v4_bewegungen.py` ohne Umrechnung.

3. `schritt3_textur.py` (11.12.): UVs (Smart UV Project), Ambient-Occlusion gebacken, Haut (mittel), braune Hose mit Gürtel und Schuhen, Gesicht (Augen, Brauen, Mund) aus 3D-Positionen gemalt, 2048 px.
   Der neue Körper ist jetzt texturiert (`grundkoerper_neu.glb`, Vorschau `vorschau_textur.png`). Haut im Orange-Bereich, die Hautfarben-Pipeline sollte greifen (noch nicht getestet).
4. `bewegungen_neu.glb`: alle 56 Bewegungen aus `fabrik/v4_bewegungen.py` auf dem neuen Körper ausgerechnet, Vorschau `bewegungen.gif` (17 Bewegungen, ohne Waffen).

## Offen
- Gewichte sind automatisch, an Schulter, Achsel und Schritt noch zu prüfen. Der Körper ist deutlich massiger (Schultern, Oberschenkel) als der bisherige.
- Alle Rüstungen, Frisuren und Bärte sind auf den alten Körper gebaut und passen nicht mehr. Neu verwiegen oder neu erzeugen.
- Teile (Head, UpperBody, LowerBody, Hands, Feet) gibt es nicht, das Netz ist aus einem Stück.
- Frau-Gegenstück fehlt.
