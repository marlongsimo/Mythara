# v4-Mann von Meshy gerigged (Versuch 11.12.2026)

Eingabe: `eingabe_statisch.glb` = der v4-Grundkörper (`mann/grundkoerper/grundkoerper.glb`) ohne Skelett, die 5 Teile zu einem Netz verbunden (`statisch.py`), 2.885 Dreiecke, 1,80 m, Textur unverändert.
Auftrag: Meshy Rigging API v1, `skeleton_template=mixamo`, `include_fingers=true`, `height_meters=1.8`. Dauer unter einer Minute, 5 Credits laut Preisliste (Kontostand nicht geprüft).

| Datei | Inhalt |
|---|---|
| `gerigged_mixamo.glb` | Körper mit Mixamo-Skelett, 66 Gelenke (3 Gelenke je Finger plus Endknochen, Zehen, Kopfspitze), Verwiegung von Meshy |
| `gehen.glb`, `laufen.glb` | derselbe Körper mit der Bewegung `Armature|walking_man|baselayer` bzw. Laufen |
| `vorschau_gehen_laufen.png` | oben Gehen, unten Laufen: Seite, Dreiviertel, Nahaufnahmen von Schulter und Hüfte |

Ergebnis: Die Verwiegung ist sauber, in Gehen und Laufen sehe ich keine Verzerrungen an Schulter, Achsel, Hüfte oder Knie. Die Körpergröße und die Textur bleiben.

Was das Ergebnis nicht hat:
- **Teile:** das Netz ist wieder ein Stück (Kopf, Oberkörper, Unterkörper, Hände, Füße müssten wieder getrennt werden, die Zuordnung kenne ich aus dem Original).
- **Rüstungen und unsere 56 Bewegungen** hängen am v4-Skelett (43 Knochen). Auf dem Mixamo-Skelett bräuchten sie eine Übertragung bzw. neue Verwiegung.
- Andere Skelett-Vorlagen sind bei Meshy möglich (`unity_humanoid`, `ue5_mannequin`, `max_biped` u. a.).
