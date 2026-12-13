class_name RuestungAnlegen
extends RefCounted
## Modulare Rüstung auf einen Charakter setzen (Godot 4).
##
## Die Rüstungs-GLB enthält fünf skinnte Teile (helm, oberkoerper, unterkoerper, schuhe, handschuhe) am selben
## 65-Knochen-Skelett wie der Körper. Jedes Teil trägt in seinen glTF-Extras `verdeckt`: die Körperteile, die es abdeckt.
##
## Beispiel:
##   var skelett: Skeleton3D = $Charakter/Skeleton3D
##   var set := RuestungAnlegen.anlegen(skelett, load("res://ruestung_mann.glb"))
##   RuestungAnlegen.abnehmen(skelett, "helm")                       # Teil wieder ausziehen, Kopf sichtbar
##   RuestungAnlegen.farbe_setzen(skelett, load("res://texturen/ruestung_mann_albedo_bronze.jpg"))

const TEILE := ["helm", "oberkoerper", "unterkoerper", "schuhe", "handschuhe"]
const MARKE := "ruestung_teil"   # Meta-Schlüssel auf den eingehängten Teilen

static func _norm(n: String) -> String:
	return n.replace(".", "_").to_lower()

## Hängt die gewünschten Teile an das Skelett und blendet die verdeckten Körperteile aus.
static func anlegen(skelett: Skeleton3D, glb: PackedScene, teile: Array = TEILE) -> Dictionary:
	var quelle: Node = glb.instantiate()
	var eingehaengt := {}
	for name in teile:
		var m := quelle.find_child(name, true, false) as MeshInstance3D
		if m == null:
			push_warning("Rüstungsteil fehlt: " + name); continue
		var verdeckt: String = ""
		if m.has_meta("extras"):
			verdeckt = str((m.get_meta("extras") as Dictionary).get("verdeckt", ""))
		m.get_parent().remove_child(m)
		skelett.add_child(m)
		m.skeleton = NodePath("..")          # Skin-Knochen werden über ihre Namen am Charakter-Skelett gefunden
		m.set_meta(MARKE, name)
		m.set_meta("verdeckt", verdeckt)
		eingehaengt[name] = m
		_koerper_umschalten(skelett, verdeckt, false)
	quelle.queue_free()
	return eingehaengt

## Nimmt ein Teil wieder ab und zeigt den Körper darunter.
static func abnehmen(skelett: Skeleton3D, name: String) -> void:
	for k in skelett.get_children():
		if k is MeshInstance3D and k.has_meta(MARKE) and k.get_meta(MARKE) == name:
			_koerper_umschalten(skelett, str(k.get_meta("verdeckt")), true)
			k.queue_free()

## Tauscht die Farbvariante: nur das Albedo-Bild wird ersetzt (Normal/ORM bleiben).
static func farbe_setzen(skelett: Skeleton3D, albedo: Texture2D) -> void:
	for k in skelett.get_children():
		if k is MeshInstance3D and k.has_meta(MARKE):
			var mat := k.get_active_material(0)
			if mat is StandardMaterial3D:
				var kopie := (mat as StandardMaterial3D).duplicate() as StandardMaterial3D
				kopie.albedo_texture = albedo
				k.material_override = kopie

static func _koerper_umschalten(skelett: Skeleton3D, verdeckt: String, sichtbar: bool) -> void:
	for teil in verdeckt.split(",", false):
		var ziel := _norm(teil)
		for k in skelett.get_children():
			if k is MeshInstance3D and not k.has_meta(MARKE) and _norm(String(k.name)) == ziel:
				k.visible = sichtbar
