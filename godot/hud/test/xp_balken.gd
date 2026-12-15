extends Node
## Testszene: XP-Drops (Zuwachs in held.skills/berufe) und Lebensbalken/Trefferzahlen über einem Gegner (Knoten „Gegner_5“).
func _ready() -> void:
	var cam := Camera3D.new()
	add_child(cam)
	cam.position = Vector3(0, 12, 8)
	cam.look_at(Vector3(0, 0, 0))
	cam.current = true
	var g := Node3D.new()
	g.name = "Gegner_5"
	add_child(g)
	var mesh := MeshInstance3D.new()
	mesh.mesh = CapsuleMesh.new()
	g.add_child(mesh)
	mesh.position.y = 1.0
	var hud = load("res://hud/hud.tscn").instantiate()
	add_child(hud)
	Spielzustand.held_setzen({"id": 1, "name": "Test", "pos": Vector2(0, 0), "lp": 10, "lp_max": 10, "skills": {"staerke": 100, "lp": 50}, "berufe": {"holzfaellerei": 10}})
	await get_tree().create_timer(0.1).timeout
	Spielzustand.gegner_setzen(5, {"art": "waldgolem", "pos": Vector2(0, 0), "lp": 4, "lp_max": 10, "ziel_id": 1, "anim": "idle", "tot": false})
	Spielzustand.kampf = {"ziel_id": 5, "aktiv": true, "ereignisse": []}
	Spielzustand.held_setzen({"id": 1, "name": "Test", "pos": Vector2(0, 0), "lp": 10, "lp_max": 10, "skills": {"staerke": 112, "lp": 53}, "berufe": {"holzfaellerei": 25}})
	await get_tree().create_timer(0.2).timeout
	Spielzustand.kampf_ereignis.emit({"art": "schaden", "ziel_id": 5, "wert": 3})
