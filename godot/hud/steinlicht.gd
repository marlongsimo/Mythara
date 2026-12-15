class_name Steinlicht
extends Control
## Leuchten beim Binden eines Splittersteins (splitternetz.ts leuchten(): kurz, über dem ganzen Bild, radialer Schein rgba(120,210,255,.55) → rgba(60,140,255,.18) bei 35 % → transparent bei 65 %, 1,6 s: 0 → 1 bei 20 % → 0).
## Auslöser: Spielzustand.splitterstein_ergebnis(ok: bool, text: String) (Netz, falls vorhanden; per has_signal) oder direkt Steinlicht.leuchten(hud). Besitzer: HUD.
var _verlauf: GradientTexture2D
var _tween: Tween
var _bild: TextureRect

func _init() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	set_anchors_preset(Control.PRESET_FULL_RECT)
	modulate.a = 0.0
	z_index = 40

func _ready() -> void:
	var g := Gradient.new()
	g.colors = PackedColorArray([Color(120.0 / 255.0, 210.0 / 255.0, 1.0, 0.55), Color(60.0 / 255.0, 140.0 / 255.0, 1.0, 0.18), Color(60.0 / 255.0, 140.0 / 255.0, 1.0, 0.0)])
	g.offsets = PackedFloat32Array([0.0, 0.35, 0.65])
	_verlauf = GradientTexture2D.new()
	_verlauf.gradient = g
	_verlauf.fill = GradientTexture2D.FILL_RADIAL
	_verlauf.fill_from = Vector2(0.5, 0.5)
	_verlauf.fill_to = Vector2(1.0, 0.55)
	_verlauf.width = 512
	_verlauf.height = 512
	_bild = TextureRect.new()
	_bild.texture = _verlauf
	_bild.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_bild.stretch_mode = TextureRect.STRETCH_SCALE
	_bild.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_bild)
	resized.connect(_anordnen)
	_anordnen()
	if Spielzustand.has_signal("splitterstein_ergebnis"):
		Spielzustand.connect("splitterstein_ergebnis", func(ok: bool, _text: String): if ok: leuchten_los())

## „circle at 50% 55%“: Kreis um (50 %, 55 %), Länge des Strahls = Abstand zur fernsten Ecke
func _anordnen() -> void:
	var mitte := Vector2(size.x * 0.5, size.y * 0.55)
	var weit := maxf(mitte.x, size.x - mitte.x)
	var hoch := maxf(mitte.y, size.y - mitte.y)
	var l := sqrt(weit * weit + hoch * hoch)
	_bild.size = Vector2(l, l) * 2.0
	_bild.position = mitte - Vector2(l, l)

func leuchten_los() -> void:
	if _tween and _tween.is_valid():
		_tween.kill()
	modulate.a = 0.0
	_tween = create_tween()
	_tween.tween_property(self, "modulate:a", 1.0, 0.32)
	_tween.tween_property(self, "modulate:a", 0.0, 1.28)

## Von außen auslösen (z. B. direkt nach dem Binden)
static func leuchten(hud: Node) -> void:
	var s = hud.get_node_or_null("Steinlicht")
	if s != null:
		s.leuchten_los()
