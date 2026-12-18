extends Node
## Test (godot --headless --path godot res://ci/banditen_v2_test.tscn): Banditen V2 – neues Modell nur, wenn es da ist; Angriffsdauer je Art.
var _f := 0
func _pruef(ok: bool, was: String) -> void:
	print(("ok      " if ok else "FEHLER  ") + was)
	if not ok: _f += 1
func _ready() -> void:
	var M = load("res://skripte/main.gd")
	var typ := {"pfad": "res://alt.glb", "basis": 1.8, "angriff": "stich", "sicht": ["waffe.dolch"],
		"v2": {"pfad": "res://modelle/figuren/bandit_v2_dolch.glb", "basis": 1.85, "angriff": "angriff", "angriff_dauer": 1.5, "kontakt": 0.78}}
	var alt := {"pfad": "res://alt.glb", "basis": 1.8, "ruhe": "idle", "lauf": "walk", "angriff": "stich", "aus": ["waffe."], "sicht": ["waffe.dolch"]}
	var f := alt.duplicate(true)
	M.fig_v2(f, typ, false)
	_pruef(f == alt, "ohne Modell auf dem Gerät bleibt alles beim Alten")
	f = alt.duplicate(true)
	M.fig_v2(f, typ, true)
	_pruef(f["pfad"] == "res://modelle/figuren/bandit_v2_dolch.glb" and f["basis"] == 1.85 and f["angriff"] == "angriff", "mit Modell: Pfad, Basis, Angriff aus v2")
	_pruef(f["ruhe"] == "ruhe" and f["lauf"] == "gehen" and not f.has("aus") and not f.has("sicht"), "mit Modell: neue Bewegungsnamen, kein Ausblenden")
	_pruef(is_equal_approx(f["angriff_dauer"], 1.5) and is_equal_approx(f["kontakt"], 0.78), "mit Modell: Angriffsdauer und Kontakt")
	f = {"pfad": "res://p.glb"}
	M.fig_v2(f, {"angriff_dauer": 1.083, "kontakt": 0.54}, false)
	_pruef(is_equal_approx(f["angriff_dauer"], 1.083), "Art ohne v2: Angriffsdauer direkt aus typen")
	print("BANDITEN_V2: " + ("ok" if _f == 0 else "FEHLER"))
	get_tree().quit(1 if _f else 0)
