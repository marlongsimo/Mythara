extends Node
## Test (godot --headless --path godot res://ci/bank_ziehen_test.tscn): Ziehen in der Bank – Fach auf Fach tauscht, Fach auf Reiter legt hinein,
## schnelles Wischen startet kein Ziehen (scrollt), kurzes Tippen hebt weiter ab.
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _maus(fl: Control, pos: Vector2, gedrueckt: bool) -> void:
	var e := InputEventMouseButton.new()
	e.button_index = MOUSE_BUTTON_LEFT
	e.pressed = gedrueckt
	e.position = pos
	fl.gui_input.emit(e)

func _bewegen(fl: Control, pos: Vector2) -> void:
	var e := InputEventMouseMotion.new()
	e.position = pos
	e.button_mask = MOUSE_BUTTON_MASK_LEFT
	fl.gui_input.emit(e)

func _ready() -> void:
	var w = load("res://ci/bank_ziehen_fenster.gd").new()
	w.daten = {"bank": [["holz_eiche", 5], ["erz_kupfer", 3], ["fisch_forelle", 2]], "tabs": {"erz_kupfer": 1}}
	w.size = Vector2(1800, 900)
	add_child(w)
	await get_tree().process_frame
	await get_tree().process_frame
	var sc: ScrollContainer = w.find_children("*", "ScrollContainer", true, false)[0]
	var fl: Control = sc.get_child(0)
	var faecher: Array = []
	for k in fl.get_children():
		if k is Button: faecher.append(k)
	_pruef(faecher.size() >= 3, "Bank zeigt die Fächer")
	var mitte := func(b: Control) -> Vector2: return b.position + b.size * 0.5
	# 1) Fach 0 auf Fach 1 ziehen (kurz halten, dann bewegen)
	_maus(fl, mitte.call(faecher[0]), true)
	await get_tree().create_timer(0.25).timeout
	_bewegen(fl, mitte.call(faecher[0]) + Vector2(40, 0))
	_bewegen(fl, mitte.call(faecher[1]))
	_maus(fl, mitte.call(faecher[1]), false)
	_pruef(w.gesendet.size() == 1 and String(w.gesendet[0].get("tat", "")) == "tauschen", "Fach auf Fach: tauschen %s" % str(w.gesendet))
	# 2) schnelles Wischen: kein Ziehen
	w.gesendet.clear()
	_maus(fl, mitte.call(faecher[0]), true)
	_bewegen(fl, mitte.call(faecher[0]) + Vector2(0, 60))
	_maus(fl, mitte.call(faecher[0]) + Vector2(0, 60), false)
	_pruef(w.gesendet.is_empty(), "schnelles Wischen sendet nichts (scrollt)")
	# 3) Fach auf Reiter 1 ziehen
	w.gesendet.clear()
	var reiter: Control = w._reiter_ziele[1][0] if w._reiter_ziele.size() > 1 else null
	_pruef(reiter != null, "Reiter sind als Ziele bekannt")
	if reiter != null:
		_maus(fl, mitte.call(faecher[0]), true)
		await get_tree().create_timer(0.25).timeout
		_bewegen(fl, mitte.call(faecher[0]) + Vector2(40, 0))
		var ziel_lokal: Vector2 = fl.get_global_transform().affine_inverse() * reiter.get_global_rect().get_center()
		_bewegen(fl, ziel_lokal)
		_maus(fl, ziel_lokal, false)
		_pruef(w.gesendet.size() == 1 and String(w.gesendet[0].get("tat", "")) == "tab", "Fach auf Reiter: in Reiter legen %s" % str(w.gesendet))
	# 4) kurzes Tippen: abheben
	w.gesendet.clear()
	_maus(fl, mitte.call(faecher[2]), true)
	_maus(fl, mitte.call(faecher[2]), false)
	_pruef(w.gesendet.size() == 1 and String(w.gesendet[0].get("tat", "")) == "ab", "Tippen hebt ab %s" % str(w.gesendet))
	print("BANK_ZIEHEN: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
