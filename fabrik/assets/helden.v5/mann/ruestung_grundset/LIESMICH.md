# Grundrüstung v5 (Mann) – Plattenrüstung auf dem Quaternius-Körper

Stand 13.12.2026, **Vorschau-Stand, nicht im Spiel, nicht in Godot geprüft.** Vom Nutzer als neue Grundrüstung mit Stufen vorgemerkt
(Wort des Nutzers: „Merk dir das mal als neue Grundrüstung mit Stufen“, „V5 klappt somit“).

- `ruestung_mann.glb` – Skelett (65 Knochen, Quaternius/UE-Stil, T-Pose) + 3 Teile: `helm`, `oberkoerper`, `unterkoerper`; ein Material (Albedo, Normal, ORM), beidseitig.
  Gegenüber der gelieferten Datei: Handschuhe und Schuhe entfernt (Nutzer: fallen weg), alle Helmpunkte zu 100 % am Knochen `Head` (vorher Dehnung am Kragenrand).
- `ruestung.json` – Teile, Dreiecke (summe 6.9k ohne Handschuhe und Schuhe), `verdeckt`. Hände und Füße des Körpers bleiben sichtbar.
- `texturen/` – Normal, ORM und fünf Albedo-Varianten (2048²). **Die Stufen sind Umfärbungen** (gleiches Netz): Entwurf der Zuordnung in `ruestung.json` unter `stufen_entwurf`.
- `godot/ruestung_anlegen.gd` – Hilfsklasse (anlegen, abnehmen, Farbe tauschen).

## Getestet (Blender, Quaternius-Animationsbibliothek auf demselben Skelett)
Gehen, Hieb: sauber. Hocke/Rolle/Sitzen: Unterkörper dehnt sich um das 2,5- bis 3-Fache (1 % der Kanten), Knie zeigt dunkles Innere, weil `koerper.hose` ausgeblendet ist.

## Offen
- Zackige Ränder an Ärmel- und Beinöffnungen glätten; Helm (Dach, freie Goldbögen) überarbeiten; Streifen im Stahl.
- Hocke: Lederunterlage oder Körper-Hose sichtbar lassen.
- Hände (3.600) und Füße (1.400) des Körpers für Handy stark vereinfachen.
- Godot-Prüfung (Import, Größe, Material). Frau und Bärte/Frisuren: Quaternius-Set „Hairstyles“ (Rigged to Head) vorhanden.
- Herkunft: Panzer aus der Pipeline des Nutzers (`werk/pipeline.py`), Körper Quaternius „Universal Base Characters“ (CC0 1.0).
