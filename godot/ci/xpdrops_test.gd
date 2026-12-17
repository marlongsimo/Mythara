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
	# Build 118: zweiter Zuwachs gleich danach (anderer Skill) → dieselbe Zeile, Werte zusammen; keine zweite, überlagerte Zeile
	var k1: String = GhBau.SKILLS[1]
	Spielzustand.held = {"id": "a", "skills": {k0: 5018, k1: 100}, "berufe": {b0: 80000}}
	Spielzustand.held_geaendert.emit()   # k1 erstmals bekannt: Basis
	Spielzustand.held = {"id": "a", "skills": {k0: 5018, k1: 112}, "berufe": {b0: 80000}}
	Spielzustand.held_geaendert.emit()
	var zeile: Control = x.get_child(0).get_child(0)
	var texte := []
	for h in zeile.get_children():
		for c in h.get_children():
			if c is Label: texte.append((c as Label).text)
	_ok(x.get_child_count() == 1 and texte == ["+18", "+12"], "Zuwächse kurz nacheinander: eine Zeile, zusammengefasst %s" % str(texte))
	# später (nach ZUSAMMEN): neue Zeile, die ältere rückt nach oben
	x._letzte["t0"] = float(x._letzte["t0"]) - 1.0   # „später“: über ZUSAMMEN hinaus (Zeit im Testlauf nicht wanduhrgenau)
	var y_alt: float = (x.get_child(0) as Control).position.y
	Spielzustand.held = {"id": "a", "skills": {k0: 5026, k1: 112}, "berufe": {b0: 80000}}
	Spielzustand.held_geaendert.emit()
	await get_tree().create_timer(0.25).timeout
	_ok(x.get_child_count() == 2 and (x.get_child(0) as Control).position.y < y_alt - 10.0, "neue Zeile schiebt die ältere nach oben (%.0f → %.0f)" % [y_alt, (x.get_child(0) as Control).position.y])
	print("FEHLER: %d" % fehler)
	get_tree().quit(fehler)
