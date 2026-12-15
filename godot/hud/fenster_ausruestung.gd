extends RFenster
## Ausrüstung im Theme-Look (Original rahmen.ts tabZeichnen „ausruestung“, index.html .kreuz/.ifeld): Kopf oben, Waffe – Brust – Nebenhand in der Mitte,
## Beine unten; leere Felder zeigen das blasse Platzsymbol. Oben links der Knopf „i“ (Werte der Ausrüstung).
## Kurz antippen eines belegten Feldes legt sofort ab (Netz.inventar_ausziehen, ohne Rückfrage, doku/steuerung.md: kurz = erste Aktion);
## lange drücken oder Rechtsklick öffnet das Aktionsmenü. Liest Spielzustand.inventar.ausgeruestet.
## Nur Theme (hud/riftmere.tres). Besitzer: HUD.
static func themed() -> bool: return true
static func titel() -> String: return "Ausrüstung"
## Platz → [Spalte, Zeile]; Reihenfolge wie PLAETZE in shared/gegenstaende.ts
const PLAETZE := [["kopf", 1, 0], ["waffe", 0, 1], ["brust", 1, 1], ["nebenhand", 2, 1], ["beine", 1, 2]]
const PLATZ_NAME := {"kopf": "Kopf", "waffe": "Waffe", "brust": "Brust", "nebenhand": "Nebenhand", "beine": "Beine"}
const PLATZBILD := {
	"kopf": '<path d="M5 14c0-5 3-9 7-9s7 4 7 9v5h-4l-1-5h-4l-1 5H5z"/><path d="M9 10h6"/>',
	"beine": '<path d="M7 3h10l1 7-2 11h-3l-1-9-1 9H8L6 10z"/>',
	"waffe": '<path d="M5 19 15.5 8.5M14 5l5 5M12.5 6.5l5 5M6.5 15.5l2 2M4 20l2-2"/>',
	"brust": '<path d="M8 4 4 7l2 4 2-1v10h8V10l2 1 2-4-4-3c-1 1.5-2.4 2-4 2s-3-.5-4-2z"/>',
	"nebenhand": '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/>',
}
const SLOT := 48.1       ## CSS-Punkte
const LUECKE := 4.2
var _wurzel: Control

func _init() -> void:
	elem = Vector2(177.0, 232.5)

func _inhalt_bauen() -> void:
	# Knopf „i“ (Werte der Ausrüstung): 21,3 × 21,3 CSS-Punkte links im Kopf, Stil wie der Umschalter im Rucksack
	var info := Button.new()
	info.theme_type_variation = "Umschalter"
	info.text = "i"
	info.position = Vector2(15.3, 20.1)
	info.size = Vector2(63.4, 63.4)
	info.focus_mode = Control.FOCUS_NONE
	info.tooltip_text = Tx.t("Werte der Ausrüstung")
	inhalt.add_child(info)
	if Spielzustand.has_signal("inventar_geaendert"):
		Spielzustand.inventar_geaendert.connect(_zeichnen)
	_zeichnen()

func _zeichnen() -> void:
	if _wurzel and is_instance_valid(_wurzel):
		_wurzel.queue_free()
	_wurzel = Control.new()
	_wurzel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	inhalt.add_child(_wurzel)
	var aus: Dictionary = {}
	var inv = Spielzustand.get("inventar")
	if inv is Dictionary and inv.get("ausgeruestet") is Dictionary:
		aus = inv["ausgeruestet"]
	var C := 3.0
	var hoch := 0.0
	for p in PLAETZE:
		var id := String(aus.get(p[0], ""))
		var f := Button.new()
		f.theme_type_variation = "Ifeld"
		f.focus_mode = Control.FOCUS_NONE
		var r := mit_rand(Rect2(Vector2(12.4 + p[1] * (SLOT + LUECKE), 50.4 + p[2] * (SLOT + LUECKE)) * C + Vector2(0, hoch), Vector2(SLOT, SLOT) * C))
		f.position = r.position
		f.size = r.size
		f.tooltip_text = _gegenstandsname(id) if id != "" else Tx.t(PLATZ_NAME[p[0]]) + " (" + Tx.t("leer") + ")"
		var pl: String = p[0]
		if id != "":
			f.button_down.connect(func(): _runter_zeit = Time.get_ticks_msec(); _lang_offen = false; _lang_pruefen(pl, _runter_zeit))
			f.button_up.connect(func(): _hoch(pl))
			f.gui_input.connect(func(e: InputEvent):
				if e is InputEventMouseButton and e.button_index == MOUSE_BUTTON_RIGHT and e.pressed:
					_menue(pl))
		_wurzel.add_child(f)
		var bild := TextureRect.new()
		bild.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		bild.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		bild.mouse_filter = Control.MOUSE_FILTER_IGNORE
		var k := SLOT * C * (0.84 if id != "" else 0.55)
		bild.size = Vector2(k, k)
		bild.position = (f.size - bild.size) * 0.5
		if id != "":
			bild.texture = Bhl.ding_tex(id)
		else:
			bild.texture = GhBau.svg_tex("platz_" + pl, GhBau.strich_svg(PLATZBILD.get(pl, "")), roundi(k), Color("cdb98a"))
			bild.modulate = Color(1, 1, 1, 0.35)
		f.add_child(bild)


## Kurz/lang wie im Rucksack: 0,5 s halten öffnet das Menü, sonst legt Loslassen ab
const LANG_MS := 500
var _runter_zeit := 0
var _lang_offen := false
func _lang_pruefen(pl: String, start: int) -> void:
	await get_tree().create_timer(LANG_MS / 1000.0).timeout
	if _runter_zeit == start and not _lang_offen and is_instance_valid(self):
		_lang_offen = true
		_menue(pl)

func _hoch(pl: String) -> void:
	var war_lang := _lang_offen or Time.get_ticks_msec() - _runter_zeit >= LANG_MS
	_runter_zeit = 0
	if war_lang:
		return
	Netz.inventar_ausziehen(pl)

func _menue(pl: String) -> void:
	_runter_zeit = 0
	_lang_offen = true
	var aus: Dictionary = Spielzustand.inventar.get("ausgeruestet", {}) if Spielzustand.inventar.get("ausgeruestet") is Dictionary else {}
	var id := String(aus.get(pl, ""))
	var h := Bhl.hud_von(self)
	if id == "" or h == null or not h.has_method("fenster_oeffnen"):
		return
	var akt: Array = [{"text": Tx.t("Ablegen"), "sym": "⬇️", "tat": func(): Netz.inventar_ausziehen(pl), "haupt": true}]
	var p: Vector2 = h.get_local_mouse_position()
	h.fenster_oeffnen("aktionsmenue", "aktionsmenue", {"x": p.x, "y": p.y, "gruppen": [{"kopf": Bhl.name_von(id), "farbe": Bhl.name_farbe(Bhl.seltenheit(id)), "aktionen": akt}]})

static func _gegenstandsname(id: String) -> String:
	var g = Netz.gegenstand(id)
	if g is Dictionary and g.has("name"):
		return String(g["name"])
	return id.replace("_", " ").capitalize()
