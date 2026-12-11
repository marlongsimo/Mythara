# Einhand-Schwerthieb (Meshy Text-zu-Bewegung, Prime) auf dem v4-Skelett

Stand 11.12.2026, Figuren. **Nur Vorschau, nicht im Spiel, kein PR.** Nutzungsrechte (Meshy-Plan, Mixamo/Adobe-Vorlagen) sind nicht geprüft.

- `einhand_hieb.glb`: v4-Skelett (`Skeleton_Humanoid`, 43 Knochen) mit **einer** Aktion, 2,97 s, 30 Bilder/s, 165 Kurven. Nur Skelett und Bewegung, kein Netz, keine Waffe.
- `vorschau.gif`: gerüsteter Held (Plattenpanzer) mit Schwert in der Faust, 14 Bilder.
- Die rechte Faust ist **in der Aktion enthalten** (Finger und Daumen um den Griff, rechnerisch aus der Griffachse gesucht). Die linke Hand folgt dem Meshy-Clip.
- Waffensitz: Griffpunkt in der Handfläche (Mitte zwischen Handgelenk und `RightMiddle1`, 1,2 cm zur Handfläche, 3 cm zum Knauf verschoben), Klinge vom Daumen weg. Die Waffe hängt starr am Knochen `RightHand` (siehe `haenge()` im Skript).

## Herkunft
Meshy Text-zu-Bewegung, Modus `prime` (10 Credits), Dauer 3 s, dann Animation auf einen Meshy-Rig des v4-Grundkörpers (3 Credits), danach per Skript `fabrik/v4_bewegung_umlegen.py` auf das v4-Skelett übertragen (Drehungen seit der Ruhepose, Hüfte als Verschiebung).

Text: *A knight fights with a one-handed sword held in the right hand. He starts in a guard stance, winds up by raising the sword over his right shoulder, steps forward with the left foot into a lunge and slashes diagonally downward across his body from right shoulder to left hip, follows through, then returns to the guard stance. The left arm stays near the body.*

## Was die Bewegung macht (Standbilder)
Wache, Ausholen über der Schulter, Schritt mit dem linken Fuß, Hieb nach unten, danach eine Drehung mit gebeugtem Oberkörper und ein zweiter Schwung. Kein sauberer Einzelhieb; der Nutzer findet sie so gut ("cool").

## Offen
- Fingerkrümmung ist für die Ruhepose berechnet und wird nicht nachgeführt (beim Überkopfschlag stehen einzelne Fingerspitzen ab).
- Keine Überblendung zu Idle/Walk, keine Spiegelung für Linkshänder.
