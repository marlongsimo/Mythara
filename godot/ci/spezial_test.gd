extends Node
## Test (godot --headless --path godot res://ci/spezial_test.tscn): Etappe 1 – Spezialangriff im Kampfstil-Fenster und als Bewegung
##  - ohne Etappe: kein Knopf; mit Etappe, aber ohne „kann“: gesperrter Knopf (Build 120: halb durchsichtig); mit „kann“: Knopf, unter 50 % gesperrt, ab 50 % frei, markiert = frei (zurücknehmen)
##  - Ereignis „spezial“ (sim.ts): Spezial-Bewegung am Helden
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _knopf(w: Node) -> Button:
	for b in w.find_children("*", "Button", true, false):
		if b.has_meta("spezial_knopf"):
			return b
	return null

func _fenster(spz: Dictionary, etappe: bool) -> Node:
	var S = load("res://hud/fenster_stil.gd")
	S.test_spezial = etappe
	Spielzustand.etappen = [1] if etappe else []
	Spielzustand.held = {"waffe": "waldgottstab", "spezial": spz}
	Spielzustand.inventar = {"ausgeruestet": {"waffe": "waldgottstab"}, "roh": {"angelegtD": {"waffe": {"ladungen": 12}}}}
	var w = S.new()
	add_child(w)
	return w

func _ready() -> void:
	var w = _fenster({"energie": 80.0, "markiert": false, "kann": true}, false)
	await get_tree().process_frame
	_pruef(_knopf(w) == null, "ohne Etappe: kein Spezialknopf")
	w.queue_free()
	w = _fenster({"energie": 80.0, "markiert": false, "kann": false}, true)
	await get_tree().process_frame
	_pruef(_knopf(w) != null and _knopf(w).disabled, "Spezialwaffe, aber „kann“ aus: Knopf da, gesperrt")
	w.queue_free()
	w = _fenster({"energie": 30.0, "markiert": false, "kann": true}, true)
	await get_tree().process_frame
	_pruef(_knopf(w) != null and _knopf(w).disabled, "30 % Energie: Knopf gesperrt")
	w.queue_free()
	w = _fenster({"energie": 70.0, "markiert": false, "kann": true}, true)
	await get_tree().process_frame
	_pruef(_knopf(w) != null and not _knopf(w).disabled, "70 % Energie: Knopf frei")
	var labels: Array = w.find_children("*", "Label", true, false).map(func(l): return l.text)
	_pruef("70 %" in labels, "Energie 70 % angezeigt")
	w.queue_free()
	w = _fenster({"energie": 20.0, "markiert": true, "kann": true}, true)
	await get_tree().process_frame
	_pruef(_knopf(w) != null and not _knopf(w).disabled, "markiert: zurücknehmen geht immer")
	w.queue_free()
	# Bewegung: kampf.gd mit Haupt-Ersatz
	var K = load("res://figuren/kampf.gd").new()
	var haupt := Node3D.new()
	haupt.set_script(load("res://ci/spezial_haupt.gd"))
	add_child(haupt)
	K.haupt = haupt
	K.fig = haupt
	K._ereignis({"art": "spezial", "ziel_id": 1, "ich": true, "s": "wirbelwind", "anim": "spezial_speer", "z": -1})
	_pruef(String(haupt.held.get("ueber", "")) == "spezial_speer", "Ereignis „spezial“: Bewegung spezial_speer am Helden")
	K.free()
	load("res://hud/fenster_stil.gd").test_spezial = false
	print("SPEZIAL: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
