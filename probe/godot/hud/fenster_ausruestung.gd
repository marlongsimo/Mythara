extends Control
## Ausrüstung im Leder-Look des Live-Spiels (rahmen.ts tabZeichnen „ausruestung“, index.html .kreuz/.ifeld, body.leder):
## Kopf oben, Waffe – Brust – Nebenhand in der Mitte, Beine unten; leere Felder zeigen das blasse Platzsymbol.
## Antippen eines belegten Feldes zeigt unten Name + „Ablegen“ (Netz.inventar_ausziehen). Liest Spielzustand.inventar.ausgeruestet.
## Gegenstandsbilder (im Live-Spiel 3D-Symbole) fehlen noch: belegte Felder zeigen vorerst den Namen. Besitzer: HUD.

static func titel() -> String: return "Ausrüstung"
static func groesse() -> Vector2: return LederFenster.STANDARD
static func position(hud: Vector2) -> Vector2: return Vector2(hud.x - 481.7, 233.0)

const Z := 86.0          # Feldgröße
const LUECKE := 6.0
const RASTER := Vector2(36, 226)   # linke obere Ecke des Kreuzes (Fenster-Koordinaten)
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
var _wahl := ""
var _wurzel: Control
var _info: Control

class Platz extends GhBau.LederFeld:
	var platz := ""
	var name_id := ""     # Gegenstand-Id, leer = frei
	var anzeige := ""
	var _tex: Texture2D
	signal geklickt(p: String)
	func _init() -> void:
		mouse_filter = Control.MOUSE_FILTER_STOP
	func _gui_input(e: InputEvent) -> void:
		if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
			geklickt.emit(platz)
	func _draw() -> void:
		super._draw()
		if name_id == "":
			if _tex == null:
				_tex = GhBau.svg_tex("platz_" + platz, GhBau.strich_svg(PLATZBILD.get(platz, "")), roundi(size.x * 0.55), Color("cdb98a"))
			var k := size.x * 0.55
			draw_texture_rect(_tex, Rect2((size - Vector2(k, k)) * 0.5, Vector2(k, k)), false, Color(1, 1, 1, 0.35))
		else:
			var w := size.x - 10.0
			var gr := 13
			var f := GhBau.serif()
			# Name mittig, bei Bedarf in zwei Zeilen; ein zu langes Wort wird verkleinert (min. 9)
			var zeilen: PackedStringArray = []
			while true:
				zeilen = []
				var z := ""
				for t in anzeige.split(" "):
					var probe := (z + " " + t).strip_edges()
					if f.get_string_size(probe, HORIZONTAL_ALIGNMENT_LEFT, -1, gr).x > w and z != "":
						zeilen.append(z)
						z = t
					else:
						z = probe
				zeilen.append(z)
				var breit := 0.0
				for q in zeilen:
					breit = maxf(breit, f.get_string_size(q, HORIZONTAL_ALIGNMENT_LEFT, -1, gr).x)
				if breit <= w or gr <= 9:
					break
				gr -= 1
			var y0 := size.y * 0.5 - zeilen.size() * (gr + 3) * 0.5 + f.get_ascent(gr) - 1.0
			for i in zeilen.size():
				draw_string(f, Vector2(5, y0 + i * (gr + 3)), zeilen[i], HORIZONTAL_ALIGNMENT_CENTER, w, gr, Color("f3e3b5"))

func _ready() -> void:
	var inh := get_parent()
	if inh is Control:
		set_position(-(inh as Control).position + Vector2(1.7, 3.0))   # Koordinaten wie bei Fenster (1520, 236)
	size = groesse()
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	GhBau.lf_aufraeumen(self)
	GhBau.kopflinie(self, 57.3)
	if Spielzustand.has_signal("inventar_geaendert"):
		Spielzustand.inventar_geaendert.connect(_zeichnen)
	_zeichnen()
	_info_setzen.call_deferred()

func _zeichnen() -> void:
	if _wurzel and is_instance_valid(_wurzel):
		_wurzel.queue_free()
	_wurzel = Control.new()
	_wurzel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_wurzel)
	var aus: Dictionary = {}
	var inv = Spielzustand.get("inventar")
	if inv is Dictionary and inv.get("ausgeruestet") is Dictionary:
		aus = inv["ausgeruestet"]
	if _wahl != "" and String(aus.get(_wahl, "")) == "":
		_wahl = ""
	var hoch := -22.0 if _wahl != "" else 0.0
	for p in PLAETZE:
		var f := Platz.new()
		f.platz = p[0]
		f.name_id = String(aus.get(p[0], ""))
		if f.name_id != "":
			f.anzeige = _gegenstandsname(f.name_id)
			f.tooltip_text = f.anzeige
		else:
			f.tooltip_text = Tx.t(PLATZ_NAME[p[0]]) + " (" + Tx.t("leer") + ")"
		f.set_position(RASTER + Vector2(p[1] * (Z + LUECKE), p[2] * (Z + LUECKE) + hoch))
		f.size = Vector2(Z, Z)
		f.geklickt.connect(func(pl): _wahl = "" if (_wahl == pl or String(aus.get(pl, "")) == "") else pl; _zeichnen())
		_wurzel.add_child(f)
	if _wahl != "":
		_auswahl_bauen(_gegenstandsname(String(aus[_wahl])))

static func _gegenstandsname(id: String) -> String:
	var g = Netz.gegenstand(id)
	if g is Dictionary and g.has("name"):
		return String(g["name"])
	return id.replace("_", " ").capitalize()

## Titelzeile: Info-Knopf „i“ rechts neben dem Titel (.kopf .info 26 px, Rand #c89b52)
func _info_setzen() -> void:
	var lf := get_parent().get_parent() if get_parent() else null
	var x := 165.0
	if lf is LederFenster and lf._titel_l:
		x = lf._titel_l.position.x + lf._titel_l.get_minimum_size().x + 10.0
	if _info and is_instance_valid(_info):
		_info.queue_free()
	var b := Control.new()
	b.set_position(Vector2(x, 36.7 - 14.0))
	b.size = Vector2(28, 28)
	b.mouse_filter = Control.MOUSE_FILTER_STOP
	b.tooltip_text = Tx.t("Werte der Ausrüstung")
	b.draw.connect(func():
		b.draw_circle(Vector2(14, 14), 13.5, Color("2e2519"))
		b.draw_arc(Vector2(14, 14), 13.0, 0.0, TAU, 48, Color("c89b52"), 1.0, true)
		b.draw_string(GhBau.serif_kursiv(), Vector2(0, 19.5), "i", HORIZONTAL_ALIGNMENT_CENTER, 28, 16, Color("ffe7a8")))
	add_child(b)
	_info = b

## „Auswahl“ unten (.twahl): Name links, rechts „Ablegen“ und ✕
func _auswahl_bauen(name_: String) -> void:
	var y := 612.0
	var h := 36.0
	var p := Control.new()
	p.set_position(Vector2(25, y))
	p.size = Vector2(290, h)
	p.mouse_filter = Control.MOUSE_FILTER_IGNORE
	p.draw.connect(func():
		var sb := StyleBoxFlat.new()
		sb.bg_color = Color(0, 0, 0, 0.35)
		sb.border_color = Color("6a5232")
		sb.set_border_width_all(1)
		sb.set_corner_radius_all(8)
		p.draw_style_box(sb, Rect2(Vector2.ZERO, p.size)))
	_wurzel.add_child(p)
	GhBau.lbl_m(p, name_, 8, h * 0.5, GhBau.cinzel(), 13, GhBau.TEXT_HELL, 120.0)
	var x := 290.0 - 7.0
	for e in [["✕", 28.0, false], [Tx.t("Ablegen"), 64.0, true]]:
		var bw: float = e[1]
		x -= bw
		var k := Button.new()
		k.text = e[0]
		k.focus_mode = Control.FOCUS_NONE
		k.set_position(Vector2(x, 5))
		k.size = Vector2(bw, 26)
		var sb := StyleBoxFlat.new()
		sb.bg_color = Color("6a4f28") if e[2] else Color("2e2519")
		sb.border_color = Color("c89b52") if e[2] else Color("8a6a3a")
		sb.set_border_width_all(1)
		sb.set_corner_radius_all(7)
		for n in ["normal", "hover", "pressed", "focus"]:
			k.add_theme_stylebox_override(n, sb)
		k.add_theme_font_override("font", GhBau.serif())
		k.add_theme_font_size_override("font_size", 12)
		k.add_theme_color_override("font_color", Color("ffe7a8") if e[2] else Color("f3e3b5"))
		if e[2]:
			k.pressed.connect(func(): Netz.inventar_ausziehen(_wahl); _wahl = ""; _zeichnen())
		else:
			k.pressed.connect(func(): _wahl = ""; _zeichnen())
		p.add_child(k)
		x -= 4.0
