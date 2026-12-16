extends Node
## Test (godot --headless --path godot res://ci/dialog_server_test.tscn): Gespräch vom Server ({npc, dialog:{zeilen, antworten}}) öffnet sich und bleibt offen.
## Befund Build 114: das Fenster las beim ersten Öffnen nur die oberste Ebene, öffnete leer und schloss sofort – bei JEDER Figur.
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1
func _oeffnen(m: Dictionary) -> Array:
	Spielzustand.dialog = m
	var hud := Control.new()
	hud.set_script(load("res://ci/menue_attrappe.gd"))
	add_child(hud)
	var f = load("res://hud/fenster_dialog.gd").new()
	var zu := [false]
	f.schliessen.connect(func(): zu[0] = true)
	hud.add_child(f)
	await get_tree().process_frame
	await get_tree().process_frame
	return [f, zu[0]]
func _ready() -> void:
	var r: Array = await _oeffnen({"t": "dialog", "npc": "grete", "dialog": {"zeilen": [{"wer": "Grete Korn", "text": "Hallo, Wanderer."}], "antworten": [{"id": "a", "text": "Tschüss"}]}})
	_pruef(not r[1] and r[0]._schlange.size() == 1 and r[0]._wahl is Array, "verschachtelt (Server heute): Gespräch offen, 1 Zeile, Antworten da")
	r = await _oeffnen({"t": "dialog", "npc": "grete", "zeilen": [{"wer": "Grete Korn", "text": "Hallo"}], "dialog": {"zeilen": [{"wer": "Grete Korn", "text": "Hallo"}]}})
	_pruef(not r[1] and r[0]._schlange.size() == 1, "doppelt (Server-Rückfall): 1 Zeile, nicht doppelt")
	print("DIALOG_SERVER: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
