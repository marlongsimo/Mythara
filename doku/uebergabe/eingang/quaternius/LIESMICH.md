# Quaternius-Figuren: Übergabe an Figuren & 3D (Leitstelle, 12.12.2026)

Alles CC0 (Quaternius). Rohpakete liegen im Google Drive des Nutzers (Download direkt):
- Universal Base Characters **Source**: https://drive.usercontent.google.com/download?id=11GHeFrC7q67gktFmbtm8F2VBdakL3bRw&export=download&confirm=t
- Modular Character Outfits Fantasy **Source**: https://drive.usercontent.google.com/download?id=1c563XrKbJxzK_jlCv6giFr1bnGugHPHN&export=download&confirm=t
- Animationsbibliothek (UAL1, 43 Bewegungen inkl. Idle_Loop, Walk_Loop): `UAL1_Standard.glb` hier im Ordner. Gleiches Skelett wie Körper und Outfits.

## Was in der Vorschau sauber sitzt (vom Nutzer so freigegeben)
- Körper: `Regular_Male_*` bzw. `Regular_Female_*` (nicht Superhero).
- Je Outfit den passenden Körper-Ausschnitt: Ritter, Adliger, Magier → `*_OnlyHead`; Bauer → `*_FullBody` und Rumpf, Schlüsselbein, Oberarm, Becken, Beine, Füße ausblenden (Unterarme und Hände bleiben).
- Outfits mit Formvariante **„Size“ = 1** (sonst sticht der Körper an Brust und Rumpf durch).
- **Bauer, Arme (`Male_Peasant_Arms`): Stulpe am Ellbogen 3 cm nach außen geweitet** (Punkte im Umkreis von 12 cm um das Ellbogengelenk, entlang der Normalen, nach außen abnehmend auf 50 %). Bild: `stulpe_geweitet.png`. Bitte in Blender fest ins Modell übernehmen.
- Vorschau-Code (three.js) mit allen Einstellungen: `vorschau_bauer.html`.
