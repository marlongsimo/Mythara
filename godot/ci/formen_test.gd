extends Node
## Godot --headless --path godot res://ci/formen_test.tscn
## Benötigt importierte Modelle von Federmutter und Sturmschwinge, keine Verbindung und keine gebaute Welt.
class RuhigeWelt extends "res://skripte/main.gd":
	func _ready() -> void:
		pass

var welt := RuhigeWelt.new()
var figuren := preload("res://figuren/figuren.gd").new()
var anker_ids := {}
var fehler := 0

func steh_hoehe(_x, _y) -> float:
	return 0.0

func hoehe_bei(_x, _y) -> float:
	return 0.0

func _pruefen(ok: bool, text: String) -> void:
	if not ok:
		fehler += 1
		push_error(text)

func _bild(stil: int, clip: String, ev: Array = [], lp := 10, phase := 0) -> void:
	var z := {"w": [[42, 0, "federmutter", 0, 200, 200, 0, lp, 10, 0, lp == 0, 0, 0, 0]], "ev": ev}
	z.w.append([43, 0, "sturmschwinge", 0, 204, 200, 0, 10, 10, 0, false, 0, 0, 0])
	if stil >= 0:
		z["formen"] = {"42": {"stil": stil, "phase": 0}, "43": {"stil": 0, "phase": phase}}
	Netz._zustand(JSON.parse_string(JSON.stringify(z)))
	figuren._process(1.0 / 60.0)
	_figur("Gegner_42", "federmutter", clip)
	_figur("Gegner_43", "sturmschwinge", "fliegen" if phase == 1 else "kreisen")

func _figur(pfad: String, art: String, clip: String) -> void:
	var fg: Dictionary = figuren.knoten.get(pfad, {}).get("fg", {})
	var knoten := welt.get_node_or_null(pfad)
	if not anker_ids.has(pfad) and knoten != null:
		anker_ids[pfad] = knoten.get_instance_id()
	_pruefen(knoten != null and knoten.get_instance_id() == anker_ids[pfad] and knoten == fg.get("wurzel") and not knoten.is_queued_for_deletion(), clip + ": HUD-Anker gewechselt")
	_pruefen(fg.get("art") == art, clip + ": Modelltyp gewechselt")
	var ap := fg.get("ap") as AnimationPlayer
	if ap == null:
		_pruefen(false, clip + ": AnimationPlayer fehlt")
		return
	ap.advance(0.01)
	_pruefen(ap.current_animation == clip and ap.is_playing(), "Erwartet %s, aktiv %s" % [clip, ap.current_animation])

# Kampfüberlagerungen verwenden die reale Uhr, auch wenn Godot im Test schneller läuft.
func _auslaufen() -> void:
	var fg: Dictionary = figuren.knoten.get("Gegner_42", {}).get("fg", {})
	var bis := int(fg.get("ueber_bis", 0))
	while Time.get_ticks_msec() <= bis:
		await get_tree().process_frame

func _ready() -> void:
	welt.process_mode = Node.PROCESS_MODE_DISABLED
	welt.gelaende_obj = self
	add_child(welt)
	var daten: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://daten/welt/gegner.json"))
	for art in ["federmutter", "sturmschwinge"]:
		welt.FIG[art] = daten.typen[art].duplicate(true)
		welt.FIG[art].merge({"ruhe": "ruhe", "lauf": "gehen"})
	figuren.haupt = welt
	figuren.process_mode = Node.PROCESS_MODE_DISABLED
	add_child(figuren)
	var kampf := preload("res://figuren/kampf.gd").new()
	add_child(kampf)
	kampf.starten(welt, figuren)
	Spielzustand.verbindung = "im_spiel"
	_bild(1, "ruhe_bogen")
	_bild(1, "bogen", [{"a": "hieb", "id": 42}])
	_bild(2, "wechsel_speer", [{"a": "stil", "id": 42, "nr": 2, "fx": "wechsel_speer"}])
	await _auslaufen()
	_bild(2, "ruhe_speer")
	_bild(2, "treffer_speer", [{"a": "schaden", "id": 42, "n": 1}], 9)
	_bild(2, "tod_speer", [], 0)
	await _auslaufen()
	_bild(0, "ruhe")
	_bild(1, "ruhe_bogen", [], 10, 1)
	_bild(1, "ruhe_bogen")
	_bild(-1, "ruhe")
	print("FORMEN: ", fehler, " Fehler")
	get_tree().quit(0 if fehler == 0 else 1)
