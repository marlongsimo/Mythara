class_name HeldVorschau
extends SubViewportContainer
## 3D-Vorschau des Helden v5 für Heldeneditor und Nias Salon: Körper held5<g>.glb mit Grundkleidung, Frisur/Bart nach daten/held_aussehen.json (Spiel-Kennung → v5-Netz, KANON 15.12.), Haarfarbe getönt,
## Hautton über die fertig gefärbte Körpertextur (held5<g>.haut.<farbe>.webp), drehbar (richtung 0–7 wie RICHTUNGEN im Editor, 2 = vorn). „kopf“ = Nahansicht Gesicht, „ganz“ = ganze Figur.
## Die Figur wird wie in main.gd _figur_bauen aufgebaut (eigene Kopie, ohne Waffe/Rüstung; Zusammenlegen mit main.gd ist Sache der Lead). Besitzer: HUD.
const Aussehen := preload("res://figuren/aussehen.gd")

var _modus := "ganz"
var _a := {}
var _richtung := 2
var _ap: AnimationPlayer
var _ruhe := ""
var _wurzel: Node3D

## Erzeugt die Vorschau in rect (Bildpunkte des Eltern-Controls); a = Aussehen {g, frisur, bart, haar, haut}
static func neu(eltern: Control, rect: Rect2, modus: String, richtung: int, a: Dictionary) -> HeldVorschau:
	var v := HeldVorschau.new()
	v._modus = modus
	v._a = a.duplicate()
	v._richtung = richtung
	v.position = rect.position
	v.size = rect.size
	v.stretch = true
	v.mouse_filter = Control.MOUSE_FILTER_IGNORE
	eltern.add_child(v)
	return v

func _ready() -> void:
	var vp := SubViewport.new()
	vp.size = Vector2i(maxi(2, int(size.x)), maxi(2, int(size.y)))
	vp.transparent_bg = true
	vp.own_world_3d = true
	vp.msaa_3d = Viewport.MSAA_4X
	vp.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	add_child(vp)
	var env := Environment.new()
	env.background_mode = Environment.BG_CLEAR_COLOR
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.82, 0.78, 0.72)
	env.ambient_light_energy = 0.75
	var we := WorldEnvironment.new()
	we.environment = env
	vp.add_child(we)
	var sonne := DirectionalLight3D.new()
	sonne.rotation_degrees = Vector3(-35.0, 25.0, 0.0)
	sonne.light_energy = 1.15
	vp.add_child(sonne)
	var fuell := DirectionalLight3D.new()
	fuell.rotation_degrees = Vector3(-10.0, 200.0, 0.0)
	fuell.light_energy = 0.35
	vp.add_child(fuell)
	_wurzel = _figur_bauen()
	vp.add_child(_wurzel)
	_ruhe_starten()
	_erst_zeigen()
	_wurzel.rotation_degrees.y = (float(_richtung) - 2.0) * 45.0
	var k := Camera3D.new()
	k.fov = 30.0
	if _modus == "kopf":
		k.position = Vector3(0.0, 1.80, 1.55)
		vp.add_child(k)
		k.look_at(Vector3(0.0, 1.70, 0.0))
	else:
		k.position = Vector3(0.0, 1.0, 3.9)
		vp.add_child(k)
		k.look_at(Vector3(0.0, 0.98, 0.0))

func _figur_bauen() -> Node3D:
	var fig := {}
	var key := Aussehen.art_fuer(fig, _a, "schwert", {})
	var f: Dictionary = fig.get(key, {})
	var wurzel := Node3D.new()
	if f.is_empty():
		return wurzel
	var ps = load(String(f["pfad"]))
	if not (ps is PackedScene):
		push_warning("HeldVorschau: Modell fehlt: %s" % String(f["pfad"]))
		return wurzel
	var inst: Node3D = (ps as PackedScene).instantiate()
	wurzel.add_child(inst)
	inst.scale = Vector3.ONE * float(f["h"]) / 1.8
	var aus: Array = f.get("aus", [])
	var sicht: Array = f.get("sicht", [])
	var stapel: Array = [inst]
	while stapel.size() > 0:
		var n: Node = stapel.pop_back()
		for c in n.get_children():
			stapel.append(c)
		if n is MeshInstance3D:
			var name := String(n.name)
			for a in aus:
				if name.begins_with(String(a).replace(".", "_")):
					n.visible = false
					for v in sicht:
						if name.begins_with(String(v).replace(".", "_")):
							n.visible = true
							var hc: Color = f["haar"]
							var gb: Color = f["bart_gebaut"] if String(v).begins_with("kopf.bart") else f["haar_gebaut"]
							var mi := n as MeshInstance3D
							for si in mi.mesh.get_surface_count():
								var m := mi.get_active_material(si)
								if m is StandardMaterial3D:
									var m2 := (m as StandardMaterial3D).duplicate() as StandardMaterial3D
									var hl := hc.srgb_to_linear()
									var gl := gb.srgb_to_linear()
									m2.albedo_color = Color(hl.r / maxf(gl.r, 0.01), hl.g / maxf(gl.g, 0.01), hl.b / maxf(gl.b, 0.01))
									mi.set_surface_override_material(si, m2)
	if f.has("haut") and ResourceLoader.exists(String(f["haut"])):
		_haut_tauschen(inst, load(String(f["haut"])))
	if f.has("oberteil_grund") and ResourceLoader.exists(String(f["oberteil_grund"])):
		_material_tauschen(inst, "grundkleidung", load(String(f["oberteil_grund"])))   # Oberteilfarbe: Hemd (wie main.gd _figur_bauen)
	if f.has("haar") and f.has("haar_gebaut"):
		_brauen_toenen(inst, f["haar"], f["haar_gebaut"])   # eine Haarfarbe für Haare, Bart und Augenbrauen
	var ap := _ap_finden(inst)
	if ap != null:
		var ruhe := String(f.get("ruhe", "ruhe"))
		if not ap.has_animation(ruhe):
			for n2 in ap.get_animation_list():
				if String(n2).contains("ruhe") or String(n2).contains("idle"):
					ruhe = String(n2)
					break
		if ap.has_animation(ruhe):
			ap.get_animation(ruhe).loop_mode = Animation.LOOP_LINEAR
			_ap = ap
			_ruhe = ruhe
	return wurzel

## Erst sichtbar, wenn die Ruhe-Pose im Skelett angekommen ist (zwei Bilder): ein frischer Aufbau zeigt sonst ein Bild lang die T-Pose
func _erst_zeigen() -> void:
	modulate.a = 0.0
	for i in 2:
		await get_tree().process_frame
		if not is_inside_tree():
			return
	modulate.a = 1.0

## Ruhe-Animation starten, sobald die Figur im Baum hängt, und die Pose sofort anwenden – sonst zeigt der erste Frame nach jedem Neuaufbau die T-Pose
func _ruhe_starten() -> void:
	if _ap == null or not is_instance_valid(_ap) or not _ap.is_inside_tree():
		return
	_ap.play(_ruhe)
	_ap.advance(0.0)

## Material mit dem Namen mname auf allen Netzen gegen eine Textur tauschen (wie main.gd)
func _material_tauschen(w: Node, mname: String, tex: Texture2D) -> void:
	if tex == null:
		return
	var stapel: Array = [w]
	while stapel.size() > 0:
		var n: Node = stapel.pop_back()
		for c in n.get_children():
			stapel.append(c)
		if n is MeshInstance3D and (n as MeshInstance3D).mesh != null:
			var mi := n as MeshInstance3D
			for si in mi.mesh.get_surface_count():
				var m := mi.get_active_material(si)
				if m is StandardMaterial3D and String((m as StandardMaterial3D).resource_name) == mname:
					var m2 := (m as StandardMaterial3D).duplicate() as StandardMaterial3D
					m2.albedo_texture = tex
					mi.set_surface_override_material(si, m2)

## Augenbrauen (Netz koerper.brauen) wie Haar und Bart tönen (wie main.gd)
func _brauen_toenen(w: Node, hc: Color, gb: Color) -> void:
	var stapel: Array = [w]
	while stapel.size() > 0:
		var n: Node = stapel.pop_back()
		for c in n.get_children():
			stapel.append(c)
		if n is MeshInstance3D and String(n.name).begins_with("koerper_brauen") and (n as MeshInstance3D).mesh != null:
			var mi := n as MeshInstance3D
			for si in mi.mesh.get_surface_count():
				var m := mi.get_active_material(si)
				if m is StandardMaterial3D:
					var m2 := (m as StandardMaterial3D).duplicate() as StandardMaterial3D
					var hl := hc.srgb_to_linear()
					var gl := gb.srgb_to_linear()
					m2.albedo_color = Color(hl.r / maxf(gl.r, 0.01), hl.g / maxf(gl.g, 0.01), hl.b / maxf(gl.b, 0.01))
					mi.set_surface_override_material(si, m2)

func _ap_finden(n: Node) -> AnimationPlayer:
	if n is AnimationPlayer:
		return n
	for c in n.get_children():
		var r := _ap_finden(c)
		if r != null:
			return r
	return null

func _haut_tauschen(wurzel: Node, tex: Texture2D) -> void:
	if tex == null:
		return
	var stapel: Array = [wurzel]
	while stapel.size() > 0:
		var n: Node = stapel.pop_back()
		for c in n.get_children():
			stapel.append(c)
		if n is MeshInstance3D and (n as MeshInstance3D).mesh != null:
			var mi := n as MeshInstance3D
			for si in mi.mesh.get_surface_count():
				var m := mi.get_active_material(si)
				if m is StandardMaterial3D and String((m as StandardMaterial3D).resource_name) == "Body":
					var m2 := (m as StandardMaterial3D).duplicate() as StandardMaterial3D
					m2.albedo_texture = tex
					mi.set_surface_override_material(si, m2)
