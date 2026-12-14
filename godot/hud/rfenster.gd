class_name RFenster
extends Control
## Basis aller Fenster im Theme-Look (hud/riftmere.tres, Variante „Fenster“): gebacken aus dem Original (.seitentab), Schließen-Knopf oben rechts.
## Maße in Bildpunkten (3 × CSS-Punkt); das Fenster skaliert sich selbst mit Riftmere.PX in die HUD-Einheiten. Kein Einzel-Stil – nur Theme.
## Unterklassen setzen `elem` (Größe des Fensterkörpers in CSS-Punkten) vor dem Hinzufügen und bauen ihren Inhalt in `_inhalt_bauen()`;
## `inhalt` hat den Ursprung links oben im Fensterkörper (Bildpunkte). Signal `schliessen` (Schließen-Knopf).
signal schliessen
const PAD := 42.0             ## 14 CSS-Punkte Schatten/Ringe rund um den Körper (im Rahmenbild enthalten)
const PAD_UNTEN := 21.3       ## unten nur 7,1 CSS-Punkte (Fenster sitzt am Rand des nutzbaren Bereichs)
const RAND := 12.0           ## 4 CSS-Punkte Rand in den gebackenen Knopf-/Feldbildern (ifeld, tzu, kopfzaehler …): Control = Körper + 2 × RAND
var elem := Vector2(177.0, 232.5)   ## Fensterkörper in CSS-Punkten (iPhone quer: 172,5 × 228,5; Playwright 177,5 × 241,6)
var inhalt: Control
var _rahmen: Panel

## Größe des ganzen Fensters (Körper + Schatten) in HUD-Entwurfseinheiten
func hud_groesse() -> Vector2:
	return Vector2(elem.x * 3.0 + 2.0 * PAD, elem.y * 3.0 + PAD + PAD_UNTEN) * Riftmere.PX

## Körper-Ursprung relativ zur Fensterecke (HUD-Einheiten)
func hud_koerper_versatz() -> Vector2:
	return Vector2(PAD, PAD) * Riftmere.PX

func _ready() -> void:
	theme = Riftmere.theme()
	scale = Vector2(Riftmere.PX, Riftmere.PX)
	size = Vector2(elem.x * 3.0 + 2.0 * PAD, elem.y * 3.0 + PAD + PAD_UNTEN)
	mouse_filter = Control.MOUSE_FILTER_STOP
	_rahmen = Panel.new()
	_rahmen.theme_type_variation = "Fenster"
	_rahmen.size = size
	_rahmen.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_rahmen)
	# Goldzier oben und unten in der Mitte (Original: Pseudo-Elemente des Fensters), gebacken in hud/theme/zier_stern_*.png
	for oben in [true, false]:
		var z := TextureRect.new()
		z.texture = load("res://hud/theme/zier_stern_%s.png" % ("oben" if oben else "unten"))
		z.position = Vector2(size.x * 0.5 - 36.0, 14.0 if oben else size.y - 68.0)
		z.mouse_filter = Control.MOUSE_FILTER_IGNORE
		add_child(z)
	inhalt = Control.new()
	inhalt.position = Vector2(PAD, PAD)
	inhalt.size = elem * 3.0
	inhalt.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(inhalt)
	# Schließen-Knopf: 21,3 × 21,3 CSS-Punkte, 149,5 / 6,7 vom Körper (gemessen)
	var x := Button.new()
	x.theme_type_variation = "Schliessen"
	x.text = "✕"
	x.position = Vector2((elem.x - 28.0) * 3.0 - RAND, 6.7 * 3.0 - RAND)   # 28 CSS-Punkte Abstand vom rechten Körperrand
	x.size = Vector2(64 + 2 * RAND, 64 + 2 * RAND)
	x.focus_mode = Control.FOCUS_NONE
	x.pressed.connect(func(): schliessen.emit())
	inhalt.add_child(x)
	_inhalt_bauen()

func _inhalt_bauen() -> void:
	pass

## Rechteck eines Körpers (Bildpunkte) → Control-Rechteck für ein gebackenes Theme-Bild mit RAND
static func mit_rand(r: Rect2) -> Rect2:
	return r.grow(RAND)
