extends Node
## Test (godot --headless --path godot res://ci/modelle_absicherung_test.tscn): Absicherung nachgeladener Modelle (Wahrzeichen, 16.12.)
## modelle.knoten_aus blendet Knoten aus (Standard Leuchtfeuer.licht_erwacht), modelle.material_deckend macht Materialien deckend
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _modell() -> Node3D:
	var o := Node3D.new()
	for n in ["Leuchtfeuer_licht", "Leuchtfeuer_licht_erwacht", "Leuchtfeuer_Netz"]:
		var mi := MeshInstance3D.new()
		mi.name = n
		var bm := BoxMesh.new()
		var glas := StandardMaterial3D.new()
		glas.resource_name = "Props_Glas"
		glas.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		glas.albedo_color = Color(1, 1, 1, 0.12)
		bm.material = glas
		var am := ArrayMesh.new()
		am.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, bm.get_mesh_arrays())
		am.surface_set_material(0, glas)
		mi.mesh = am
		o.add_child(mi)
	return o

func _ready() -> void:
	var W = load("res://skripte/welt.gd")
	var Wt = load("res://hud/werte.gd")
	var o := _modell()
	W.absichern(o)
	_pruef(o.get_node_or_null("Leuchtfeuer_licht_erwacht") == null, "Standard: Leuchtfeuer.licht_erwacht ausgeblendet")
	_pruef(o.get_node_or_null("Leuchtfeuer_licht") != null and o.get_node_or_null("Leuchtfeuer_Netz") != null, "andere Knoten bleiben")
	var m: BaseMaterial3D = (o.get_node("Leuchtfeuer_Netz") as MeshInstance3D).mesh.surface_get_material(0)
	_pruef(m.transparency != BaseMaterial3D.TRANSPARENCY_DISABLED, "ohne Einstellung bleibt Glas durchsichtig")
	o.free()
	Wt.setzen({"modelle": {"knoten_aus": [], "material_deckend": ["Props_Glas"]}})
	var o2 := _modell()
	W.absichern(o2)
	_pruef(o2.get_node_or_null("Leuchtfeuer_licht_erwacht") != null, "knoten_aus leer: alles sichtbar")
	var m2: BaseMaterial3D = (o2.get_node("Leuchtfeuer_Netz") as MeshInstance3D).mesh.surface_get_material(0)
	_pruef(m2.transparency == BaseMaterial3D.TRANSPARENCY_DISABLED and is_equal_approx(m2.albedo_color.a, 1.0), "material_deckend: Props_Glas deckend")
	o2.free()
	print("MODELLE_ABSICHERUNG: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
