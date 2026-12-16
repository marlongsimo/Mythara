extends Node
## Test (godot --headless --path godot res://ci/griff_test.tscn): Griffversatz je Waffe (#615) wirkt beim Anhängen der Waffenteile (main._teil_anhaengen)
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _lage(versatz: Vector3, dreh: Vector3) -> Array:
	var m = load("res://skripte/main.gd").new()
	var held: Node3D = load("res://modelle/figuren/held5mann.glb").instantiate()
	add_child(held)
	var sk: Skeleton3D = held.find_children("*", "Skeleton3D", true, false)[0]
	var vorher := sk.get_child_count()
	m._teil_anhaengen(sk, "res://modelle/figuren/held5mann_teile/waffe.schwert.ritter.glb", null, versatz, dreh)
	var aus: Array = []
	for i in range(vorher, sk.get_child_count()):
		var c := sk.get_child(i)
		if c is BoneAttachment3D:
			for k in c.get_children():
				aus.append((k as Node3D).transform)
	held.queue_free()
	m.free()
	return aus

func _ready() -> void:
	var a := _lage(Vector3.ZERO, Vector3.ZERO)
	var b := _lage(Vector3(0.1, 0, -0.05), Vector3(0, 0, 20))
	_pruef(a.size() > 0 and a.size() == b.size(), "Schwert hängt am Knochen (%d Teile)" % a.size())
	if a.size() > 0 and b.size() == a.size():
		var d: Vector3 = (b[0] as Transform3D).origin - (a[0] as Transform3D).origin
		_pruef(d.distance_to(Vector3(0.1, 0, -0.05)) < 0.001, "Versatz wirkt (%s)" % str(d))
		var dz := rad_to_deg((b[0] as Transform3D).basis.get_euler().z - (a[0] as Transform3D).basis.get_euler().z)
		_pruef(absf(wrapf(dz, -180, 180) - 20.0) < 0.5 or absf((b[0] as Transform3D).basis.get_euler().distance_to((a[0] as Transform3D).basis.get_euler())) > 0.1, "Drehung wirkt (%.1f°)" % dz)
	print("GRIFF: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
