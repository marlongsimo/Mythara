extends Node
## XP-Drops: der erste Stand (auch ein später nachgereichter Berufsstand) ist Basis, kein Zuwachs (Fehlerliste F-B).
var fehler := 0

func _ok(b: bool, t: String) -> void:
	print(("ok   " if b else "FEHLT ") + t)
	if not b:
		fehler += 1

func _ready() -> void:
	var x := Control.new()
	x.set_script(load("res://hud/xpdrops.gd"))
	add_child(x)
	var k0: String = GhBau.SKILLS[0]
	var b0: String = GhBau.BERUFE[0]
	Spielzustand.held = {"id": "a", "skills": {k0: 5000}}
	Spielzustand.held_geaendert.emit()
	_ok(x.get_child_count() == 0, "erster Stand: kein Drop")
	Spielzustand.held = {"id": "a", "skills": {k0: 5000}, "berufe": {b0: 80000}}   # Berufe kommen später mit dem Inventar
	Spielzustand.held_geaendert.emit()
	_ok(x.get_child_count() == 0, "nachgereichter Berufsstand: kein Drop")
	Spielzustand.held = {"id": "a", "skills": {k0: 5010}, "berufe": {b0: 80000}}
	Spielzustand.held_geaendert.emit()
	_ok(x.get_child_count() == 1, "echter Zuwachs: Drop")
	print("FEHLER: %d" % fehler)
	get_tree().quit(fehler)
