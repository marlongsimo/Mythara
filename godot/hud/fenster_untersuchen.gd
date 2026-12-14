class_name FensterUntersuchen
extends Control
## Mitspieler „Untersuchen“ (spielwelt.ts spielerKarteZeigen): Karte mit Name, Level und Ausrüstung. Daten aus Netz.spieler_karte(id) + Spielzustand.spieler[id].ausruestung/waffe,
## Gegenstandsnamen über Netz.gegenstand(id). Öffnen: hud.fenster_oeffnen("untersuchen", "untersuchen", {"id": spieler_id}). Schließen: ×, Esc oder daneben tippen.
signal schliessen
static func titel() -> String: return "Untersuchen"
static func frei() -> bool: return true

const P := 3.0
const RAND := 14.0
const B := 300.0
const ZEILE := 17.0
const PLAETZE := [["kopf", "Kopf"], ["waffe", "Waffe"], ["brust", "Brust"], ["nebenhand", "Nebenhand"], ["beine", "Beine"]]
var daten: Dictionary = {}
var _wurzel: Control

func _ready() -> void:
	theme = Riftmere.theme()
	var hud := GhHilfe.hud_von(self)
	position = Vector2.ZERO
	size = hud.size
	RTafel.abdunkeln(self, RTafel.DUNKEL, func(): schliessen.emit())
	# Name/Level/Ausrüstung kommen mit der Namensliste, ggf. nach der Figur: beim Eintreffen neu zeichnen
	Spielzustand.spieler_geaendert.connect(func(i): if is_inside_tree() and str(i) == str(daten.get("id", "")): _bauen())
	_bauen()

func _unhandled_key_input(e: InputEvent) -> void:
	if e is InputEventKey and e.pressed and e.keycode == KEY_ESCAPE:
		get_viewport().set_input_as_handled()
		schliessen.emit()

func _gegenstand_name(id: String) -> String:
	if id == "":
		return "–"
	var g: Dictionary = Netz.gegenstand(id)
	return String(g.get("name", id))

func _bauen() -> void:
	if _wurzel and is_instance_valid(_wurzel):
		_wurzel.queue_free()
	var id = daten.get("id", -1)
	var karte: Dictionary = Netz.spieler_karte(id)
	var s: Dictionary = Spielzustand.spieler.get(id, Spielzustand.spieler.get(int(id) if str(id).is_valid_int() else id, {}))
	var name := String(karte.get("name", s.get("name", "")))
	var aus: Dictionary = s.get("ausruestung", {}) if s.get("ausruestung") is Dictionary else {}
	var zeilen: Array = []
	zeilen.append([Tx.t("Level"), str(int(karte.get("level", s.get("level", 1))))])
	for p in PLAETZE:
		var gid := String(aus.get(p[0], ""))
		if p[0] == "waffe" and gid == "":
			gid = String(karte.get("waffe", s.get("waffe", "")))
		zeilen.append([Tx.t(p[1]), _gegenstand_name(gid)])
	var h := 36.5 + zeilen.size() * ZEILE + 12.0
	var inh := RTafel.tafel(self, "SetRahmen", Vector2(B, h), RAND)
	_wurzel = inh.get_parent()
	inh.add_child(RTafel.label("FensterTitel", name.to_upper(), Vector2(10.9, 6.6)))
	RTafel.zierlinie(inh, 10.9, 31.6, B - 21.8)
	var z := RTafel.knopf("SetZu", Rect2(B - 31.0, 9.6, 21.3, 21.3), 3.0)
	z.text = "×"
	z.pressed.connect(func(): schliessen.emit())
	inh.add_child(z)
	var y := 38.0
	for r in zeilen:
		inh.add_child(RTafel.label("FmKlein", String(r[0]), Vector2(10.9, y), 90.0))
		inh.add_child(RTafel.label("SvBlockName", String(r[1]), Vector2(100.0, y - 2.0), B - 110.0))
		y += ZEILE

static func testdaten(_art: String) -> Dictionary:
	Spielzustand.spieler[7] = {"name": "Mira", "level": 12, "ausruestung": {"kopf": "lederhelm", "brust": "lederwams"}, "waffe": "ritterschwert"}
	return {"id": 7}
