# Quaternius-NPC-Baukasten (Vorstufe, nur Vorschau)

Stand 12.12.2026, Figuren & 3D. **Nur Vorschau, nicht im Spiel, kein PR ohne Wort des Nutzers.**
Auftrag der Leitstelle (12.12.): Nachfolger des NPC-Baukastens v4 auf Quaternius-Basis.

## Quellen (nicht im Repo, Lizenz CC0)
Rohpakete liegen im Google Drive des Nutzers und gehören **nie ins Repo** (große Dateien, nur lokal arbeiten):
- Universal Base Characters **Source** (Regular-Körper m/w, OnlyHead, Frisuren, Hauttexturen)
- Modular Character Outfits – Fantasy **Source** (sechs Outfits je m/w, je 3 Texturvarianten)
- Animationsbibliothek UAL1 (`UAL1_Standard.glb`, gleiches Skelett mit 65 Knochen; Idle_Loop, Walk_Loop)
Prüfung der Lizenzdateien: alle vier CC0 1.0. Nicht CC0 ist nur das Paket „Bestiary – Dungeon Monsters Kit“ (Quaternius Asset License), das hier nicht verwendet wird.

Arbeitsordner (`QB_ARBEIT`, Standard `./arbeit/`) mit dieser Aufteilung: `pk/qs/ubc/…` und `pk/qs/mco/…` (entpackte Pakete), `vgl/ual1.glb`.
Frisuren- und Augentexturen aus `Base Characters/Textures` müssen zusätzlich neben die GLTFs der Frisuren (je `Male/`, `Female/`) und `Exports/Godot - UE/` kopiert werden, sonst sind Augen magentafarben.

## Dateien
- `katalog.py` misst je Kleidungsteil Dreiecke, Platz und Körperdeckung und schreibt `katalog.json` (73 Teile m/w, Quelle je Teil).
- `bau.py` baut NPCs aus einer Rezeptdatei (`mix.json`) und rendert Reihen (Idle, Gehen). Aufruf: `blender -b -P bau.py -- mix.json AUSGABE_PREFIX`; Umgebung `ZIEL_AUS=1` (verkleinern), `WALK=1`, `NUR=id,id`, `FING=0.35`.
- `mix.json`: Beispielrezepte (12 Kombinationen).

## Mix & Match (Entscheidung des Nutzers 12.12.: ohne Ausblend-Rechnung)
Ein NPC besteht aus drei Teilen: **oben** (Rumpf, Arme, Zubehör wie Schulterplatten/Gürtel), **unten** (Beine, Füße), **Kopf** (Helm, Hörnerhelm, Kapuze, Krone oder keiner). Je Teil ein Outfit (Ritter, KnightCloth, Noble, Peasant, Ranger, Wizard) und eine Farbvariante 1–3; dazu Haut (Light/Dark), Frisur/Bart, Haarfarbe.
Feste Regeln statt Rechnung:
- Körper = `OnlyHead` (Kopf, Hals, Augen). Die Hände kommen aus den Armteilen der Outfits.
- Geschlossener Helm (Armet, Horns): Kopf, Augen und Brauen des Körpers weg.
- Oberteil „Peasant“: ganzer Körper, nur Kopf, Hals, Unterarme, Hände bleiben (Leitstelle); bei der **Frau** auch Unterarme und Hände weg (Armschiene mit eigenem Handschuh, Nutzer).
- `Size` = 1 fest eingebaut; Stulpe von `Male_Peasant_Arms` am Ellbogen 3 cm geweitet (12-cm-Umkreis, außen auf 50 % abnehmend).
- Finger nur zu 35 % gebeugt (volle Faust klappt die dünnen Handschuhe der Frauen zusammen).
Mischt man Geschlechter, passen Teile nicht (eigene Körper je Geschlecht).

## Dreiecke (gemessen)
Voll 16.000–29.600 je NPC. Verkleinerung (automatisch: flache Flächen zusammenfassen, dann Kollaps, Gesicht/Augen/Haare feste Mindestzahl, Texturen 512 px): Adliger, Magier, Bauer auf rund **3.000** gut; Ritter, Ritter in Stoff, Ranger auf rund **5.000** (darunter franst die Plattenrüstung aus). Handy-Fassung „halb“ (KANON): ca. 50 % der vollen Dreiecke, noch nicht gebaut.

## Offen
GLB-Export mit Skelett, „halb“-Fassung, Gehen/Idle als Video, Rezeptformat fürs Spiel, Abnahme durch den Nutzer.
