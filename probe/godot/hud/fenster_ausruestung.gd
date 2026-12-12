extends RFenster
## Ausrüstung im Theme-Look (Original rahmen.ts tabZeichnen „ausruestung“, index.html .kreuz/.ifeld): Kopf oben, Waffe – Brust – Nebenhand in der Mitte,
## Beine unten; leere Felder zeigen das blasse Platzsymbol. Oben links der Knopf „i“ (Werte der Ausrüstung).
## Antippen eines belegten Feldes zeigt unten Name + „Ablegen“ (Netz.inventar_ausziehen). Liest Spielzustand.inventar.ausgeruestet.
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
var _wahl := ""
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
	if _wahl != "" and String(aus.get(_wahl, "")) == "":
		_wahl = ""
	var C := 3.0
	var hoch := -22.0 if _wahl != "" else 0.0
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
		f.pressed.connect(func(): _wahl = "" if (_wahl == pl or String(aus.get(pl, "")) == "") else pl; _zeichnen())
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
	if _wahl != "":
		_auswahl_bauen(_gegenstandsname(String(aus[_wahl])))

static func _gegenstandsname(id: String) -> String:
	var g = Netz.gegenstand(id)
	if g is Dictionary and g.has("name"):
		return String(g["name"])
	return id.replace("_", " ").capitalize()

## „Auswahl“ unten (.twahl): Name links, rechts „Ablegen“ und ✕
func _auswahl_bauen(name_: String) -> void:
	var C := 3.0
	var rp := mit_rand(Rect2(Vector2(12.4, 205.0) * C, Vector2(152.8, 21.3) * C))
	var p := Panel.new()
	p.theme_type_variation = "Zaehler"
	p.position = rp.position
	p.size = rp.size
	p.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_wurzel.add_child(p)
	var l := Label.new()
	l.theme_type_variation = "KopfZahl"
	l.text = name_
	l.position = Vector2(RAND + 24.0, RAND + 6.0)
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	p.add_child(l)
	var x := rp.size.x - RAND - 12.0
	for e in [["✕", 70.0, false], [Tx.t("Ablegen"), 190.0, true]]:
		var bw: float = e[1]
		x -= bw
		var k := Button.new()
		k.theme_type_variation = "EingabeKnopf"
		k.text = e[0]
		k.focus_mode = Control.FOCUS_NONE
		k.position = Vector2(x, RAND + 4.0)
		k.size = Vector2(bw, rp.size.y - 2.0 * RAND - 8.0)
		if e[2]:
			k.pressed.connect(func(): Netz.inventar_ausziehen(_wahl); _wahl = ""; _zeichnen())
		else:
			k.pressed.connect(func(): _wahl = ""; _zeichnen())
		p.add_child(k)
		x -= 10.0
