extends Node
## Test (godot --headless --path godot res://ci/kontor_haendler_test.tscn): Händler hinter dem Kontor-Tresen (welt/npc_orte.json „kontor_haendler“, Welt #596)
## kommen mit „kontor“ in Spielzustand.npcs an; Antippen: Spruch im Chat, mit Markt (Etappe 1) hingehen zum Schalter, ohne Markt nur der Spruch.
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _ready() -> void:
	Spielzustand.npcs.clear()
	Netz._npcs_setzen()
	var hs: Array = Spielzustand.npcs.keys().filter(func(id): return String(Spielzustand.npcs[id].get("kontor", "")) != "")
	_pruef(hs.size() == 4, "4 Kontor-Händler in Spielzustand.npcs (%s)" % str(hs))
	var alt: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://netz/npcs.json"))
	_pruef(not alt.keys().any(func(k): return String(k).begins_with("kontor_") or String(k) == "lichterhueter_liam"), "netz/npcs.json (liest auch Build 114) ohne neue Figuren – die stehen in npcs_neu.json")
	var e: Dictionary = Spielzustand.npcs.get("kontor_sandwaage_vorsteher", {})
	_pruef(String(e.get("kontor", "")) == "sandwaage_schalter_2" and e.get("vor") is Array and String(e.get("art", "")) == "npc.haendler_sued", "Vorsteher: Schalter, Stehplatz, Modell")
	var chat := [""]
	Spielzustand.chat_neu.connect(func(z): chat[0] = String(z.get("text", "")))
	var o = load("res://skripte/orte.gd").new()
	var gel = load("res://skripte/gelaende.gd").new()
	gel.daten(JSON.parse_string(FileAccess.get_file_as_string("res://daten/welt/welt.json")))
	o.gel = gel
	var held := Vector2(840.5, 260.0)
	Spielzustand.held = {"pos": held}
	Spielzustand.etappen = []
	Netz._ankunft = {}
	o.kontor_haendler(e, held)
	_pruef(chat[0].begins_with("Idris Qadir: Wer hier verkauft") and Netz._ankunft.is_empty(), "ohne Markt: nur der Spruch")
	Spielzustand.etappen = [1]
	Netz._kontore = {"weit": 3.5, "kontore": [{"id": "sandwaage_schalter_2", "name": "Handelskontor von Sandwaage", "x": 840.5, "y": 238.85}]}
	o.kontor_haendler(e, held)
	_pruef(not Netz._ankunft.is_empty(), "mit Markt: hinlaufen zum Schalter")
	Netz._ankunft = {}
	Netz._kontore = {"weit": 3.5, "kontore": []}
	o.kontor_haendler(e, held)
	_pruef(not Netz._ankunft.is_empty(), "Schalter fehlt in kontore.json: Stehplatz „vor“ des Händlers")
	o.free()
	print("KONTOR_HAENDLER: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
