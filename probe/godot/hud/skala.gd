class_name Skala
extends Control
## Wurzel eines Bildschirms: legt einen festen Entwurfsmaßstab fest (Entwurfshöhe in Einheiten), skaliert alles auf die Fensterhöhe
## und gibt `size` in Entwurfseinheiten. Start-Bildschirme: 923 (Web-Referenz 2000×923), HUD: 390. Besitzer: HUD.
@export var entwurf_hoehe := 390.0
signal neu_angeordnet
## Sicherer Bereich (Kerbe/Dynamic Island, Home-Leiste) in Entwurfseinheiten: position = links/oben, size = rechts/unten (Abstände, keine Fläche)
var sicher := Rect2()
## nur für Tests (Bildschirmfotos): feste Abstände links/oben/rechts/unten in Bildschirmpunkten des Viewports
static var test_sicher := Rect2()

func _ready() -> void:
	set_anchors_preset(Control.PRESET_TOP_LEFT)
	get_viewport().size_changed.connect(_anpassen)
	_anpassen()

func _anpassen() -> void:
	var v := get_viewport().get_visible_rect().size
	var k := v.y / entwurf_hoehe
	scale = Vector2(k, k)
	position = Vector2.ZERO
	size = v / k
	sicher = _sicher_berechnen(v, k)
	neu_angeordnet.emit()

func _sicher_berechnen(v: Vector2, k: float) -> Rect2:
	if test_sicher != Rect2():
		return Rect2(test_sicher.position / k, test_sicher.size / k)
	var scr := DisplayServer.screen_get_size()
	var sa := DisplayServer.get_display_safe_area()
	if scr.x <= 0 or sa.size.x <= 0:
		return Rect2()
	var f := v.x / float(scr.x)   # Bildschirmpixel → Viewport-Einheiten
	var l := clampf(sa.position.x * f, 0.0, 160.0)
	var o := clampf(sa.position.y * f, 0.0, 160.0)
	var r := clampf((scr.x - sa.end.x) * f, 0.0, 160.0)
	var u := clampf((scr.y - sa.end.y) * f, 0.0, 160.0)
	return Rect2(Vector2(l, o) / k, Vector2(r, u) / k)

## Nutzbarer Bereich (ohne Kerbe/Home-Leiste) in Entwurfseinheiten
func nutzbar() -> Rect2:
	return Rect2(sicher.position, size - sicher.position - sicher.size)
