class_name Wirkanzeige
extends HFlowContainer
## Laufende Wirkungen unter der Minikarte (wirkanzeige.ts, Phase 3b): je Wirkung ein kleines grünes Schild mit Symbol, Text und Restzeit („Defense +2 · 4:32“).
## Daten: Spielzustand.wirkungen = [{id, name, text, symbol, bis (Time.get_ticks_msec)}] (Netz._wirkungen), Signal wirkungen_geaendert. Die Uhr läuft hier, Abgelaufene verschwinden von selbst.
## Sitzt rechtsbündig unter dem Kartenring: das HUD setzt Position/Breite (hud.gd _bau_karte). Besitzer: HUD.

const SYMBOL := 18.0 * 3.0     # 18 CSS-Punkte (Bildpunkte)
const MAX_BREITE := 260.0 * 3.0
var _letzt := ""
var _tex := {}

func _init() -> void:
	alignment = FlowContainer.ALIGNMENT_END
	add_theme_constant_override("h_separation", 12)   # 4 CSS-Punkte
	add_theme_constant_override("v_separation", 12)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	custom_minimum_size.x = MAX_BREITE

func _ready() -> void:
	theme = Riftmere.theme()
	Spielzustand.wirkungen_geaendert.connect(_zeichnen)
	_zeichnen()

func _process(_dt: float) -> void:
	if visible:
		_zeichnen()

static func zeit(ms: int) -> String:
	var s := maxi(0, int(ceil(float(ms) / 1000.0)))
	return "%d:%02d" % [s / 60, s % 60]

func _bild(symbol: String) -> Texture2D:
	var n := "res://hud/bilder/wk_%s" % symbol.get_file()
	if not _tex.has(n):
		_tex[n] = load(n) if ResourceLoader.exists(n) else null
	return _tex[n]

func _zeichnen() -> void:
	var jetzt := Time.get_ticks_msec()
	var liste: Array = []
	for w in Spielzustand.wirkungen:
		if int(w.get("bis", 0)) > jetzt:
			liste.append(w)
	visible = not liste.is_empty()
	# nur neu bauen, wenn sich Text oder angezeigte Sekunde ändern
	var schluessel := ""
	for w in liste:
		schluessel += "%s:%s|" % [w.get("id", ""), zeit(int(w["bis"]) - jetzt)]
	if schluessel == _letzt:
		return
	_letzt = schluessel
	for k in get_children():
		k.queue_free()
	for w in liste:
		add_child(_schild(w, jetzt))

func _schild(w: Dictionary, jetzt: int) -> Control:
	var p := PanelContainer.new()
	p.theme_type_variation = "WirkSchild"
	p.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 15)   # 5 CSS-Punkte
	h.mouse_filter = Control.MOUSE_FILTER_IGNORE
	p.add_child(h)
	var ic := TextureRect.new()
	ic.texture = _bild(String(w.get("symbol", "")))
	ic.custom_minimum_size = Vector2(SYMBOL, SYMBOL)
	ic.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	ic.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	ic.mouse_filter = Control.MOUSE_FILTER_IGNORE
	h.add_child(ic)
	var t := Label.new()
	t.theme_type_variation = "WirkText"
	t.text = Tx.t(String(w.get("text", w.get("name", w.get("id", "")))))
	t.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	h.add_child(t)
	var z := Label.new()
	z.theme_type_variation = "WirkZeit"
	z.text = zeit(int(w["bis"]) - jetzt)
	z.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	h.add_child(z)
	return p
