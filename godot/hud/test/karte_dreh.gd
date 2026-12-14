extends Node
## Testszene: HUD mit Kamera, die um yaw gedreht ist (Umgebungsvariable YAW in Grad) – prüft Drehung der Minikarte und der Nordmarke.
func _ready() -> void:
	var t = load("res://hud/test/testdaten.gd")
	t.fuellen(get_tree().root, "hud")
	var cam := Camera3D.new()
	add_child(cam)
	cam.rotation = Vector3(-0.9, deg_to_rad(float(OS.get_environment("YAW"))), 0)
	cam.current = true
	add_child(load("res://hud/hud.tscn").instantiate())
