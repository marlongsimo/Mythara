class_name Folgenband
extends PanelContainer
## „Du folgst X ✕“ (spielwelt.ts folgen): schmaler Balken oben mittig (top 64 px); ✕ beendet das Folgen (Netz.folgen_ende). Daten: Spielzustand.folgt (Name, "" = niemandem)
## + Signal folgen_geaendert(name). Besitzer: HUD.
var _text: Label

func _init() -> void:
	theme_type_variation = "FolgBand"
	mouse_filter = Control.MOUSE_FILTER_STOP
	visible = false

func _ready() -> void:
	theme = Riftmere.theme()
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 24)   # 8 CSS-Punkte
	h.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(h)
	_text = Label.new()
	_text.theme_type_variation = "FolgText"
	h.add_child(_text)
	var z := Button.new()
	z.theme_type_variation = "FolgZu"
	z.text = "✕"
	z.focus_mode = Control.FOCUS_NONE
	z.pressed.connect(func(): Netz.folgen_ende("selbst"))
	h.add_child(z)
	if Spielzustand.has_signal("folgen_geaendert"):
		Spielzustand.connect("folgen_geaendert", func(_n): _aktualisieren())
	_aktualisieren()

func _aktualisieren() -> void:
	var n := String(Spielzustand.get("folgt")) if Spielzustand.get("folgt") != null else ""
	visible = n != ""
	if visible:
		_text.text = Tx.t("Du folgst %s") % n
		reset_size()
		position.x = (get_parent_area_size().x - size.x * scale.x) * 0.5
