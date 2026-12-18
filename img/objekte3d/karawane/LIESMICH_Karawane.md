# Karawane – Kamele und Wagen (Deko für Sandwaage, Erzwagen für Steinhag)

Stand 16.12. · Code: `karawane.py` (Modelle), `export_karawane.py` (Export und Prüfung), `render_karawane.py` (Bilder)

## Props

| Prop | Dreiecke | Budget | meshopt | Maße B × L × H (m) | Kollision |
|---|---|---|---|---|---|
| Kamel_Stehend | 1.540 | 1.800 | 14 KB | 0,78 × 3,34 × 2,41 | 3 Quader (Rumpf, Beine, Hals/Kopf) |
| Kamel_Stehend_Halfter | 1.724 | 1.800 | 16 KB | 0,78 × 3,34 × 2,41 | 3 Quader |
| Kamel_Liegend | 1.724 | 1.800 | 16 KB | 1,11 × 3,06 × 2,04 | 2 Quader |
| Kamel_Beladen | 2.314 | 2.600 | 23 KB | 1,35 × 3,34 × 2,41 | 3 Quader |
| Karawanenwagen | 2.460 | 2.600 | 34 KB | 2,26 × 5,09 × 2,42 | 3 Quader (Kasten mit Plane, Räder, Deichsel) |
| Karawanenkarren | 1.528 | 1.800 | 22 KB | 2,31 × 4,19 × 1,74 | 3 Quader |
| Erzwagen (Steinhag) | 1.162 | 1.800 | 20 KB | 1,88 × 3,54 × 1,61 | 2 Quader |

Zwei Props liegen über deko_gross (1.800): das beladene Kamel und der Planwagen (je bis 2.600). Beide sind Blickfang vor dem Kontor und kommen nur ein- bis zweimal in der Szene vor.

## Aussehen
- **Kamele:** Dromedare, Schulter etwa 1,85 m, Höcker 2,15 m, Kopf 2,3 m. Der Körper ist weich schattiert. Die Eckenfarbe gibt dunklere Beine und Sohlen, einen helleren Bauch, ein dunkles Maul und eine etwas dunklere Höckerkuppe.
  - Halfter: roter Nasen- und Genickriemen mit ockerfarbenen Quasten.
  - Beladen: gestreifte Satteldecke (rot/ocker/türkis) mit Fransen, Holzrahmen vor und hinter dem Höcker, zwei Packtaschen, Teppichrolle quer.
  - Liegend: gekniet, Beine untergeschlagen, Kopf erhoben.
- **Karawanenwagen:** Vierrädriger Planwagen mit Plane in Creme und Rot und drei Spriegeln. Er hat einen Kutschbock und eine Deichsel mit Ortscheit und Stütze. Hinten offen, darin Kisten, Säcke und eine Teppichrolle.
- **Karawanenkarren:** Zweirädriger Karren mit Gabeldeichsel und Stütze, beladen mit Säcken, Tonkrügen, einer Kiste und zwei Teppichrollen.
- **Erzwagen:** Eichenkasten mit Eisenwinkeln und Eisenbändern, Scheibenrädern und Zuggriff. Darauf ein Erzhaufen mit Erz-, Kupfer-, Patina- und Silberbrocken. Passt zum „Erzwagen“ aus dem Steinhag-Umfeld.

## Technik
- **Achsen:** 1 Einheit = 1 m. Ursprung am Boden in der Mitte, vorn = −Y in Blender (+Z in glTF). Alles steht auf y = 0 (geprüft).
- **Netz:** Ein Netz je Prop (`<Name>_Netz`). Die Farbe steckt in COLOR_0. Es gibt nur zwei Materialien, `Props_Matt` und `Props_Metall`; Metall nur dort, wo Eisen vorkommt (Reifen, Beschläge). Die Materialien sind einseitig (doubleSided = false).
- **Kollision:** Kinder `<Name>_kol<i>-convcolonly`, Quader in Prop-Koordinaten (siehe `karawane.json`).
- **Räder:** Die Räder sind fest und nicht drehbar, weil es Deko ist. Wenn ein Wagen fahren soll, kann ich die Räder als Knoten `<Name>.rad_vl` usw. mit Drehpunkt in der Nabe ausgeben.
- **Kamele:** Keine Knochen, weil es statische Deko ist. Für eine Animation fehlt noch die Tiervorlage in der Animationspipeline.

## Prüfung (alle 7 bestanden)
- Z-Fighting exakt (Schnittfläche > 1 mm²): 0
- Rückseiten von außen (2.100–3.300 Strahlen je Prop): 0
- Bodenkontakt: tiefster Punkt 0,0
- Dreiecke im Budget

## Dateien
- `karawane/*.glb` (roh)
- `karawane/meshopt/*.glb` (fürs Spiel)
- `karawane/karawane.json`
- `karawane/bilder/*.jpg`
