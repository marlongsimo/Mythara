extends Control
## Etappe 2, Lichtergrotte: Leiste oben Mitte, solange ein Durchgang im Raum läuft (Web: #ez-grotte-hud in client/src/grotte.ts).
## Zeit, getragene Lichter und Kristalle, brennende Laternen, Punkte/XP und „Aufgeben“ (zweimal tippen). Stand aus Spielzustand.grotte. Besitzer: HUD.
var _pille: Panel
var _label: Label
var _knopf: Button
var _frage := false
var _letzt := ""

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_to_group("dauer")
	Spielzustand.grotte_geaendert.connect(_neu)
	_neu()

## Text der Leiste aus Karte und Stand (für Tests auch ohne Bild)
static func text(g: Dictionary) -> String:
	var k: Dictionary = g.get("karte", {}) if g.get("karte") is Dictionary else {}
	var s: Dictionary = g.get("stand", {}) if g.get("stand") is Dictionary else {}
	var rest := maxi(0, int(k.get("dauer", 1200)) - int(s.get("s", 0)))   # Schritte zu 0,5 s
	var h: Dictionary = s.get("held", {}) if s.get("held") is Dictionary else {}
	var L: Array = s.get("laternen", []) if s.get("laternen") is Array else []
	var brennt := L.filter(func(l): return not bool(l.get("aus", false))).size()
	var n_lat: int = (k.get("laternen", []) as Array).size() if k.get("laternen") is Array else L.size()
	return Tx.t("Zeit %d:%02d") % [rest / 120, (rest / 2) % 60] + "   " + Tx.t("Lichter %d · Kristalle %d") % [(h.get("l", []) as Array).size() if h.get("l") is Array else 0, (h.get("k", []) as Array).size() if h.get("k") is Array else 0] \
		+ "   " + Tx.t("Laternen %d/%d") % [brennt, n_lat] + "   " + Tx.t("Punkte %d · XP %d") % [int(s.get("punkte", 0)), int(s.get("xp", 0))]

func _neu() -> void:
	var g: Dictionary = Spielzustand.grotte
	var an: bool = bool(g.get("laeuft", false)) and bool(g.get("welt", false)) and Werte.an("ui.grotte_leiste", true)
	if not an:
		if _pille != null:
			_pille.visible = false
		_frage = false
		return
	if _pille == null:
		_bauen()
	_pille.visible = true
	var t := text(g)
	var kt := Tx.t("Wirklich aufgeben?") if _frage else Tx.t("Aufgeben")
	if t + kt == _letzt:
		return
	_letzt = t + kt
	_label.text = t
	_knopf.text = kt
	var fnt: Font = _label.get_theme_font("font")
	var bl := fnt.get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, 30).x
	var bk := fnt.get_string_size(kt, HORIZONTAL_ALIGNMENT_LEFT, -1, 28).x + 48.0
	_label.position = Vector2(36, 14)
	_knopf.position = Vector2(36 + bl + 30, 8)
	_knopf.size = Vector2(bk, 56)
	_pille.size = Vector2(bl + bk + 96.0, 72.0)
	var hud := get_parent() as Skala
	var nb: Rect2 = hud.nutzbar() if hud else Rect2(Vector2.ZERO, size)
	var breite := _pille.size.x * Riftmere.PX
	var x := nb.position.x + (nb.size.x - breite) * 0.5
	x = maxf(x, nb.position.x + 416.0 * 1.654 + 16.0)   # nie hinter dem Chat
	x = minf(x, nb.end.x - nb.size.x * 0.23 - breite)   # nie unter Minikarte und Lebensbalken
	_pille.position = Vector2(x, nb.position.y + 10.0 + 100.0 * Riftmere.PX)   # unter der Tat-Anzeige

func _bauen() -> void:
	_pille = Panel.new()
	_pille.theme = Riftmere.theme()
	_pille.theme_type_variation = "TatPille"
	_pille.scale = Vector2(Riftmere.PX, Riftmere.PX)
	_label = Label.new()
	_label.theme_type_variation = "TatText"
	_label.add_theme_font_size_override("font_size", 30)
	_label.add_theme_color_override("font_color", Color("cfeee2"))
	_label.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_pille.add_child(_label)
	_knopf = Button.new()
	_knopf.theme_type_variation = "BwNein"
	_knopf.focus_mode = Control.FOCUS_NONE
	_knopf.add_theme_font_size_override("font_size", 28)
	_knopf.pressed.connect(func():
		if _frage:
			Netz.grotte_senden({"tat": "ende"})
			_frage = false
		else:
			_frage = true
			get_tree().create_timer(3.0).timeout.connect(func(): _frage = false; _neu())
		_neu())
	_pille.add_child(_knopf)
	add_child(_pille)
