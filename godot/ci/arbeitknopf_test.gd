extends Node
## Test (godot --headless --path godot res://ci/arbeitknopf_test.tscn): Etappe 2, Skilling-Bosse – Knopf „Rinde abschlagen“/„Erz abbauen“ aus dem Ereignis „aufgabe“
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _ready() -> void:
	var k: Control = load("res://hud/arbeitknopf.gd").new()
	add_child(k)
	var chat := [""]
	Spielzustand.meldung_neu.connect(func(z): chat[0] = String(z.get("text", "")))
	Spielzustand.kampf_melden({"a": "aufgabe", "id": 7, "rest": 3, "beruf": "holzfaellerei"})
	_pruef(k._knopf != null and k._knopf.visible, "Berufsphase beginnt: Knopf sichtbar")
	_pruef(k.text() == "Rinde abschlagen (3)", "Text mit Rest (%s)" % k.text())
	k._tipp()
	_pruef(k._dauer, "erster Tipp: Dauerschlagen an")
	_pruef(k.text().begins_with("⏵ "), "Dauerschlagen im Text sichtbar")
	k._tipp()
	_pruef(not k._dauer, "zweiter Tipp: Dauerschlagen aus")
	Spielzustand.kampf_melden({"a": "aufgabe", "id": 8, "rest": 4, "beruf": "bergbau"})
	_pruef(k.text() == "Erz abbauen (4)", "Bergbau-Boss: eigener Text (%s)" % k.text())
	k._tipp()
	Spielzustand.kampf_melden({"a": "aufgabe", "id": 8, "rest": 0, "text": "Der Erzpanzer ist offen – der Steinbohrer ist verwundbar."})
	_pruef(not k._knopf.visible, "Rest 0: Knopf weg")
	_pruef(not k._dauer, "Rest 0: Dauerschlagen aus")
	_pruef(chat[0].begins_with("Der Erzpanzer ist offen"), "Abschlusstext als Meldung (%s)" % chat[0])
	Spielzustand.kampf_melden({"a": "schaden", "id": 8, "n": 5})
	_pruef(not k._knopf.visible, "andere Ereignisse ändern nichts")
	var typen: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://daten/welt/gegner.json"))["typen"]
	_pruef(typen.has("kernbaum") and typen.has("bohrwurm"), "Modelle für Kernbaum und Steinbohrer in gegner.json")
	print("ARBEITKNOPF: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
