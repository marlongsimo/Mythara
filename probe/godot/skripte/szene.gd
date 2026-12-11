extends RefCounted
## Lädt die Szene, die export/dump.mjs aus der echten Live-3D-Welt (welt3d) gezogen hat: Gelände, Wasser, Gebäude, Bäume, Kleinteile.
## Geometrie, Vertexfarben, Materialien und Texturen sind die des Live-Clients; hier wird nur umgesetzt (three.js -> Godot).

const WASSER_SHADER := """
shader_type spatial;
render_mode blend_mix, depth_draw_opaque, cull_back;
uniform vec4 farbe : source_color = vec4(0.17, 0.4, 0.5, 1.0);
uniform sampler2D wellen : repeat_enable, filter_linear_mipmap;
uniform float deck = 0.9;
uniform float tempo = 1.0;
varying highp vec2 vw;
void vertex() {
	vec3 wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	vw = wp.xz;
	VERTEX.y += (sin(wp.x * 0.9 + TIME * 1.4) + cos(wp.z * 1.2 + TIME * 1.1)) * 0.03 * tempo;
}
void fragment() {
	float zt = TIME * tempo;
	float w1 = texture(wellen, vw / 5.0 + vec2(zt * 0.035, zt * 0.012)).r;
	float w2 = texture(wellen, vw / 8.0 + vec2(-zt * 0.02, zt * 0.03)).r;
	float w = (w1 + w2) * 0.5;
	ALBEDO = farbe.rgb * COLOR.rgb * (0.62 + 0.75 * w) * 0.55;
	EMISSION = vec3(smoothstep(0.74, 0.86, w) * 0.22);
	ALPHA = deck;
	ROUGHNESS = 1.0;
	SPECULAR = 0.0;
}
"""

var wurzel: Node3D
var j: Dictionary
var buf: PackedByteArray
var texs: Array = []
var mats: Array = []
var meshes := {}          # Schlüssel -> ArrayMesh
var boden_mis: Array = []  # Gelände-Meshes (für den Stil „Modern“: anderes Material)
var boden_mat := -1
var bib_meshes := {}      # Objektart -> ArrayMesh (Bibliothek: Maßstab 1, Fuß im Ursprung)
var alle_mis: Array = []   # alle Mesh-Instanzen (Diagnose)
var ersetzt: Array = []    # Teile alter Gebäude, die im Stil „Modern“ ein eigenes Modell ersetzt

var status := "nicht gestartet"   # Diagnose am Handy (HUD)
func laden(eltern: Node, versatz: Vector3) -> void:
	status = "json?"
	var ex_j := FileAccess.file_exists("res://daten/szene.json")
	var ex_b := FileAccess.file_exists("res://daten/szene.bin")
	var txt := FileAccess.get_file_as_string("res://daten/szene.json")
	status = "json %s (%d B), bin %s" % ["da" if ex_j else "FEHLT", txt.length(), "da" if ex_b else "FEHLT"]
	var pj = JSON.parse_string(txt)
	if pj == null or not ex_b:
		status += " – Abbruch"
		return
	j = pj
	var f := FileAccess.open("res://daten/szene.bin", FileAccess.READ)
	if f == null:
		status += " – bin nicht lesbar"
		return
	buf = f.get_buffer(f.get_length()).decompress(int(j["roh"]), FileAccess.COMPRESSION_DEFLATE)
	status += ", bin %d B" % buf.size()
	for i in j["textures"].size():
		texs.append(load("res://daten/tex%d.png" % i) if ResourceLoader.exists("res://daten/tex%d.png" % i) else null)
	for i in j["materials"].size():
		var m: Dictionary = j["materials"][i]
		if absf(float(m["color"][0]) - 1.1) < 0.001 and bool(m["vc"]) and int(m["map"]) >= 0:
			boden_mat = i   # BODEN aus welt3d.ts: Lambert, Vertexfarben x 1.1, Pinseltextur
		mats.append(_material(m))
	wurzel = Node3D.new()
	wurzel.position = versatz
	eltern.add_child(wurzel)
	for e in j["meshes"]:
		_mesh_setzen(e)
	status += " · Tex %d Mat %d Meshes %d" % [texs.size(), mats.size(), j["meshes"].size()]

## Stil „Modern“: feinere Muster (bauen_texturen.py) mit Normal-Map statt der Live-Muster; Stil „Live“: zurück
var muster_live := {}
func muster(modern: bool) -> void:
	if not FileAccess.file_exists("res://daten/muster.json"):
		return
	var zu: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://daten/muster.json"))
	var neu := {}
	for i in j["materials"].size():
		var m: Dictionary = j["materials"][i]
		var t := str(int(m["map"]))
		if not zu.has(t) or not (mats[i] is StandardMaterial3D):
			continue
		var sm: StandardMaterial3D = mats[i]
		var art := String(zu[t])
		if not muster_live.has(i):
			muster_live[i] = sm.albedo_texture
		if modern:
			if not neu.has(art):
				neu[art] = [load("res://daten/muster_%s.png" % art), load("res://daten/muster_%s_n.png" % art)]
			sm.albedo_texture = neu[art][0]
			sm.normal_enabled = true
			sm.normal_texture = neu[art][1]
			sm.normal_scale = 1.0
		else:
			sm.albedo_texture = muster_live[i]
			sm.normal_enabled = false

func _srgb(c: Array) -> Color:
	return Color(c[0], c[1], c[2]).linear_to_srgb()

func _material(m: Dictionary) -> Material:
	if String(m["water"]) != "":
		var sm := ShaderMaterial.new()
		var sh := Shader.new()
		sh.code = WASSER_SHADER
		sm.shader = sh
		sm.set_shader_parameter("farbe", Color("#" + String(m["hex"])))
		sm.set_shader_parameter("wellen", texs[int(m["map"])])
		sm.set_shader_parameter("deck", float(m["op"]))
		sm.set_shader_parameter("tempo", 0.35 if String(m["water"]) == "moor" else 1.0)
		sm.render_priority = 1
		return sm
	var sm := StandardMaterial3D.new()
	sm.albedo_color = _srgb(m["color"])
	sm.vertex_color_use_as_albedo = bool(m["vc"])
	sm.diffuse_mode = BaseMaterial3D.DIFFUSE_LAMBERT
	sm.roughness = 1.0
	sm.metallic_specular = 0.0
	if int(m["map"]) >= 0:
		sm.albedo_texture = texs[int(m["map"])]
		sm.texture_filter = BaseMaterial3D.TEXTURE_FILTER_LINEAR_WITH_MIPMAPS_ANISOTROPIC
	if int(m["side"]) == 2:
		sm.cull_mode = BaseMaterial3D.CULL_DISABLED
	elif int(m["side"]) == 1:
		sm.cull_mode = BaseMaterial3D.CULL_FRONT
	if String(m["mtype"]) == "MeshBasicMaterial":
		sm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	if bool(m["tr"]) and float(m["op"]) < 1.0:
		sm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		sm.albedo_color.a = float(m["op"])
	elif float(m["at"]) > 0.0:
		sm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA_SCISSOR
		sm.alpha_scissor_threshold = float(m["at"])
	return sm

func _f32(p: Array) -> PackedByteArray:
	return buf.slice(int(p[0]), int(p[0]) + int(p[1]) * 4)

func _mesh_von(e: Dictionary) -> ArrayMesh:
	var key := str(e["geo"]) + ":" + str(e["mats"])
	if meshes.has(key):
		return meshes[key]
	var g: Dictionary = j["geos"][int(e["geo"])]
	var pos := _f32(g["pos"]).to_vector3_array()
	var nor := PackedVector3Array()
	if g["nor"] != null:
		nor = _f32(g["nor"]).to_vector3_array()
	var uv := PackedVector2Array()
	if g["uv"] != null:
		uv = _f32(g["uv"]).to_vector2_array()
	var col := PackedColorArray()
	if g["col"] != null:
		col = _f32(g["col"]).to_color_array()
		# Sehr dunkle Vertexfarben (Tannen: Mittel ≈ 0,045) werden mit den neuen Mustern schwarz: auf das Niveau der Laubbäume anheben
		var summe := 0.0
		for c in col:
			summe += (c.r + c.g + c.b) / 3.0
		var mittel := summe / maxf(1.0, float(col.size()))
		if mittel > 0.001 and mittel < 0.06:
			var f := minf(0.115 / mittel, 3.0)
			for i in col.size():
				col[i] = Color(minf(col[i].r * f, 1.0), minf(col[i].g * f, 1.0), minf(col[i].b * f, 1.0), col[i].a)
	var idx := _f32(g["idx"]).to_int32_array()
	var am := ArrayMesh.new()
	var grp: Array = g["groups"]
	var mids: Array = e["mats"]
	if grp.is_empty():
		grp = [[0, idx.size(), 0]]
	for q in grp:
		var arr := []
		arr.resize(Mesh.ARRAY_MAX)
		arr[Mesh.ARRAY_VERTEX] = pos
		if nor.size() == pos.size():
			arr[Mesh.ARRAY_NORMAL] = nor
		if uv.size() == pos.size():
			arr[Mesh.ARRAY_TEX_UV] = uv
		if col.size() == pos.size():
			arr[Mesh.ARRAY_COLOR] = col
		var st := int(q[0])
		var cnt := int(q[1])
		if cnt <= 0 or cnt > idx.size() - st:
			cnt = idx.size() - st
		arr[Mesh.ARRAY_INDEX] = idx.slice(st, st + cnt)
		am.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr)
		var mi := int(q[2]) if mids.size() > 1 else 0
		am.surface_set_material(am.get_surface_count() - 1, mats[int(mids[mi])])
	meshes[key] = am
	return am

func _xf(a: PackedFloat32Array, o: int) -> Transform3D:
	return Transform3D(Basis(Vector3(a[o], a[o + 1], a[o + 2]), Vector3(a[o + 4], a[o + 5], a[o + 6]), Vector3(a[o + 8], a[o + 9], a[o + 10])), Vector3(a[o + 12], a[o + 13], a[o + 14]))

func _mesh_setzen(e: Dictionary) -> void:
	var am := _mesh_von(e)
	var m: Array = e["matrix"]
	var t := _xf(PackedFloat32Array(m), 0)
	if e.has("inst"):
		var n := int(e["n"])
		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.use_colors = e.has("instCol")
		mm.mesh = am
		mm.instance_count = n
		var ia := _f32(e["inst"]).to_float32_array()
		var ca := PackedFloat32Array()
		if e.has("instCol"):
			ca = _f32(e["instCol"]).to_float32_array()
		for i in n:
			mm.set_instance_transform(i, _xf(ia, i * 16))
			if ca.size() > 0:
				mm.set_instance_color(i, Color(ca[i * 3], ca[i * 3 + 1], ca[i * 3 + 2]))
		var mmi := MultiMeshInstance3D.new()
		mmi.multimesh = mm
		mmi.transform = t
		mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if bool(e["cast"]) else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		wurzel.add_child(mmi)
	else:
		var mi := MeshInstance3D.new()
		mi.mesh = am
		mi.transform = t
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if bool(e["cast"]) else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		if String(e["name"]).begins_with("ersetzt:"):
			ersetzt.append(mi)
		if int(e["mats"][0]) == boden_mat:
			mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			boden_mis.append(mi)
		alle_mis.append(mi)
		wurzel.add_child(mi)

## Geometrie einer Objektart aus der Bibliothek (null: nicht in der Bibliothek)
func bib_mesh(typ: String) -> ArrayMesh:
	if bib_meshes.has(typ):
		return bib_meshes[typ]
	if not (j.has("bib") and (j["bib"] as Dictionary).has(typ)):
		return null
	var e: Dictionary = j["bib"][typ]
	var am := _mesh_von({"geo": int(e["geo"]), "mats": e["mats"]})
	bib_meshes[typ] = am
	return am
