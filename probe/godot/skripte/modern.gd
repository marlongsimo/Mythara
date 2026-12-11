extends RefCounted
## Stil „Modern“ (klar und kräftig): weicher gebackener Boden mit Detail, Grasbüschel und Blumen im Wind, Himmel mit Dunst,
## Schatten, kräftigere Farben, leichtes Leuchten, Randabdunklung. Geometrie der Häuser, Bäume und Figuren bleibt die echte.

const BODEN_SHADER := """
shader_type spatial;
render_mode diffuse_lambert, specular_disabled;
uniform sampler2D boden : source_color, filter_linear, repeat_disable;
uniform sampler2D detail : filter_linear, repeat_enable;
uniform vec4 bereich;   // x0, z0, Breite, Höhe (Felder = Meter)
varying highp vec3 wp;
varying highp vec2 buv;
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; buv = (wp.xz - bereich.xy) / bereich.zw; }
void fragment() {
	// Ohne Mip-Stufen (filter_linear): am Handy lieferte jede Mip-Auswahl nur den Mittelwert (einheitliches Dunkelgrün)
	vec3 g = texture(boden, buv).rgb;
	highp vec2 p = wp.xz;
	float d1 = texture(detail, p / 2.3).r;
	float d2 = texture(detail, p / 9.0 + vec2(0.37, 0.71)).r;
	ALBEDO = g * (0.82 + 0.36 * d1) * (0.9 + 0.2 * d2);
	ROUGHNESS = 1.0;
}
"""

## Diagnose (Knopf „Diag“): zeigt, was der Boden-Shader am Handy rechnet
const DIAG_SHADER := """
shader_type spatial;
render_mode unshaded;
uniform vec4 bereich;
uniform float modus = 0.0;
varying highp vec3 wp;
varying highp vec2 buv;
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; buv = (wp.xz - bereich.xy) / bereich.zw; }
void fragment() {
	if (modus < 1.5) { ALBEDO = vec3(fract(buv.x * 8.0), fract(buv.y * 8.0), 0.0); }   // 8 x 8 Raster aus der Bild-Koordinate
	else { ALBEDO = vec3(fract(wp.x / 8.0), fract(wp.z / 8.0), 0.5); }                   // Weltkoordinate
}
"""

const GRAS_SHADER := """
shader_type spatial;
render_mode cull_disabled, diffuse_lambert, specular_disabled;
uniform sampler2D boden : source_color, filter_linear_mipmap, repeat_disable;
uniform vec4 bereich;
varying highp vec3 wurzel;
varying highp vec2 guv;
varying float spitze;
varying float blume;
varying vec2 zufall;
void vertex() {
	wurzel = (MODEL_MATRIX * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
	guv = (wurzel.xz - bereich.xy) / bereich.zw;
	spitze = COLOR.r;
	blume = COLOR.g;
	zufall = INSTANCE_CUSTOM.rg;
	float w = sin(TIME * 1.6 + wurzel.x * 0.35 + wurzel.z * 0.22) * 0.6 + sin(TIME * 2.9 + wurzel.x * 1.3 + wurzel.z * 0.8) * 0.25;
	VERTEX.x += w * 0.09 * spitze;
	VERTEX.z += w * 0.04 * spitze;
	NORMAL = vec3(0.0, 1.0, 0.0);
}
void fragment() {
	vec3 g = textureLod(boden, guv, 2.0).rgb;
	vec3 gras = g * mix(0.68, 1.2, spitze) * (0.88 + 0.24 * zufall.x) + vec3(0.03, 0.025, 0.0) * spitze;
	vec3 farben[4] = vec3[](vec3(0.95, 0.80, 0.18), vec3(0.95, 0.93, 0.88), vec3(0.80, 0.22, 0.18), vec3(0.55, 0.40, 0.85));
	vec3 bl = farben[int(zufall.y * 3.99)];
	ALBEDO = mix(gras, bl, step(0.5, blume));
	ROUGHNESS = 1.0;
}
"""

var env: Environment
var boden_mat: ShaderMaterial
var gras_knoten: Node3D
var vignette: TextureRect

func bauen(haupt: Node3D, u: Dictionary, hoehe: Callable) -> void:
	var bereich := Vector4(float(u["x0"]), float(u["z0"]), float(u["b"]), float(u["h"]))
	var boden_tex: Texture2D = load("res://daten/boden_modern.png")
	# Boden
	boden_mat = ShaderMaterial.new()
	var sh := Shader.new()
	sh.code = BODEN_SHADER
	boden_mat.shader = sh
	boden_mat.set_shader_parameter("boden", boden_tex)
	boden_mat.set_shader_parameter("detail", load("res://daten/detail.png"))
	boden_mat.set_shader_parameter("bereich", bereich)
	# Gras und Blumen
	var gm := ShaderMaterial.new()
	var gs := Shader.new()
	gs.code = GRAS_SHADER
	gm.shader = gs
	gm.set_shader_parameter("boden", boden_tex)
	gm.set_shader_parameter("bereich", bereich)
	gras_knoten = Node3D.new()
	haupt.add_child(gras_knoten)
	var rng := RandomNumberGenerator.new()
	rng.seed = 99
	var buesche: Array = []
	var blumen: Array = []
	var bo: Array = u["boden"]
	var ge: Array = u["geh"]
	var x0 := float(u["x0"])
	var z0 := float(u["z0"])
	var innen: Array = []   # Innenräume der begehbaren Häuser: dort wächst kein Gras
	for pl in JSON.parse_string(FileAccess.get_file_as_string("res://haus/bauten/bauten.json")):
		for r in pl.get("raeume", []):
			innen.append(Rect2(float(pl["x"]) + float(r[0]) - 0.3, float(pl["y"]) + float(r[2]) - 0.3, float(r[1]) - float(r[0]) + 0.6, float(r[3]) - float(r[2]) + 0.6))
	for fz in int(u["h"]):
		var zeile: String = bo[fz]
		var gz: String = ge[fz]
		for fx in int(u["b"]):
			var c := zeile[fx]
			if gz[fx] != ".":
				continue
			var dichte := 0.0
			if c == "." or c == "v":
				dichte = 1.3
			elif c == ",":
				dichte = 1.3
			elif c == "f":
				dichte = 0.45
			var mitte := Vector2(x0 + fx + 0.5, z0 + fz + 0.5)
			var drin := false
			for rr in innen:
				if (rr as Rect2).has_point(mitte):
					drin = true
			if drin:
				continue
			var n := int(dichte) + (1 if rng.randf() < dichte - int(dichte) else 0)
			for k in n:
				var x := x0 + fx + rng.randf()
				var z := z0 + fz + rng.randf()
				buesche.append(Vector3(x, hoehe.call(x, z), z))
			if c == "," and rng.randf() < 0.9:
				for k in 2:
					var x := x0 + fx + rng.randf()
					var z := z0 + fz + rng.randf()
					blumen.append(Vector3(x, hoehe.call(x, z), z))
			elif (c == "." ) and rng.randf() < 0.05:
				var x := x0 + fx + rng.randf()
				var z := z0 + fz + rng.randf()
				blumen.append(Vector3(x, hoehe.call(x, z), z))
	_multimesh(_busch_mesh(), buesche, gm, rng, 0.8, 1.35)
	_multimesh(_blumen_mesh(), blumen, gm, rng, 0.85, 1.2)
	# Umgebung
	env = Environment.new()
	env.background_mode = Environment.BG_SKY
	var sky := Sky.new()
	var sm := ProceduralSkyMaterial.new()
	sm.sky_top_color = Color("5d8fc9")
	sm.sky_horizon_color = Color("c9dbe6")
	sm.ground_horizon_color = Color("c9dbe6")
	sm.ground_bottom_color = Color("4a5a3a")
	sm.sun_angle_max = 20.0
	sky.sky_material = sm
	env.sky = sky
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color("aab8d0")   # kühles Himmelslicht in den Schatten
	env.ambient_light_energy = 1.25
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	env.tonemap_exposure = 0.6
	for a in OS.get_cmdline_user_args():
		if a.begins_with("mex="): env.tonemap_exposure = float(a.substr(4))
		if a == "ohneglow": env.glow_enabled = false
	env.tonemap_white = 6.0
	env.ssao_enabled = DisplayServer.get_name() != "headless" and not OS.has_feature("mobile")   # Umgebungsverdeckung nur am Rechner; am Handy ist sie in die Farben eingebacken
	env.ssao_radius = 1.2
	env.ssao_intensity = 2.2
	env.ssao_power = 1.6
	env.ssao_detail = 0.4
	env.adjustment_enabled = true
	env.adjustment_contrast = 1.0
	env.adjustment_saturation = 0.92
	env.adjustment_brightness = 1.0
	env.glow_enabled = false   # brachte im Abgleich nichts, kostet nur
	env.glow_intensity = 0.3
	env.glow_strength = 0.9
	env.glow_bloom = 0.0
	env.glow_hdr_threshold = 1.3
	env.glow_blend_mode = Environment.GLOW_BLEND_MODE_SCREEN
	env.fog_enabled = true
	env.fog_mode = Environment.FOG_MODE_DEPTH
	env.fog_light_color = Color("c9dbe6")
	env.fog_depth_begin = 32.0
	env.fog_depth_end = 115.0
	env.fog_depth_curve = 1.3
	env.fog_density = 1.0
	env.fog_sky_affect = 0.0
	# Randabdunklung
	vignette = TextureRect.new()
	var gt := GradientTexture2D.new()
	gt.fill = GradientTexture2D.FILL_RADIAL
	gt.fill_from = Vector2(0.5, 0.5)
	gt.fill_to = Vector2(1.05, 1.05)
	var gr := Gradient.new()
	gr.set_color(0, Color(0, 0, 0, 0))
	gr.set_color(1, Color(0.05, 0.03, 0.02, 0.55))
	gr.add_point(0.55, Color(0, 0, 0, 0))
	gt.gradient = gr
	gt.width = 256
	gt.height = 256
	vignette.texture = gt
	vignette.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	vignette.stretch_mode = TextureRect.STRETCH_SCALE
	vignette.set_anchors_preset(Control.PRESET_FULL_RECT)
	vignette.mouse_filter = Control.MOUSE_FILTER_IGNORE

func _multimesh(mesh: Mesh, orte: Array, mat: Material, rng: RandomNumberGenerator, s0: float, s1: float) -> void:
	# in Abschnitte von 32 x 32 Feldern: so greifen Sichtkegel und Sichtweite (Gras weiter weg wird nicht gezeichnet)
	var teile := {}
	for p in orte:
		var k := Vector2i(int(floor(p.x / 32.0)), int(floor(p.z / 32.0)))
		if not teile.has(k):
			teile[k] = []
		teile[k].append(p)
	for k in teile:
		var liste: Array = teile[k]
		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.use_custom_data = true
		mm.mesh = mesh
		mm.instance_count = liste.size()
		for i in liste.size():
			var s := rng.randf_range(s0, s1)
			var b := Basis(Vector3.UP, rng.randf() * TAU).scaled(Vector3(s, s * rng.randf_range(0.85, 1.2), s))
			mm.set_instance_transform(i, Transform3D(b, liste[i]))
			mm.set_instance_custom_data(i, Color(rng.randf(), rng.randf(), 0, 0))
		var mmi := MultiMeshInstance3D.new()
		mmi.multimesh = mm
		mmi.material_override = mat
		mmi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		mmi.visibility_range_end = 70.0
		gras_knoten.add_child(mmi)

func _busch_mesh() -> Mesh:
	# ein Büschel aus 7 Halmen; Vertexfarbe r = Höhe (0 unten, 1 Spitze)
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var r := RandomNumberGenerator.new()
	r.seed = 3
	for i in 7:
		var a := float(i) / 7.0 * TAU + r.randf() * 0.6
		var d := r.randf_range(0.02, 0.13)
		var p := Vector3(cos(a) * d, 0, sin(a) * d)
		var h := r.randf_range(0.22, 0.42)
		var lean := Vector3(cos(a), 0, sin(a)) * r.randf_range(0.04, 0.12)
		var quer := Vector3(-sin(a + 1.2), 0, cos(a + 1.2)) * 0.035
		st.set_color(Color(0, 0, 0))
		st.add_vertex(p - quer)
		st.set_color(Color(1, 0, 0))
		st.add_vertex(p + lean + Vector3(0, h, 0))
		st.set_color(Color(0, 0, 0))
		st.add_vertex(p + quer)
	return st.commit()

func _blumen_mesh() -> Mesh:
	# Stiel + kleine Blüte aus zwei gekreuzten Rauten; g = 1 an der Blüte
	var st := SurfaceTool.new()
	st.begin(Mesh.PRIMITIVE_TRIANGLES)
	var h := 0.32
	st.set_color(Color(0, 0, 0)); st.add_vertex(Vector3(-0.012, 0, 0))
	st.set_color(Color(0.9, 0, 0)); st.add_vertex(Vector3(0, h, 0))
	st.set_color(Color(0, 0, 0)); st.add_vertex(Vector3(0.012, 0, 0))
	var k := Vector3(0, h, 0)
	var s := 0.055
	for q in [[Vector3(s, 0, 0), Vector3(0, 0, s)], [Vector3(0, 0, s), Vector3(-s, 0, 0)], [Vector3(-s, 0, 0), Vector3(0, 0, -s)], [Vector3(0, 0, -s), Vector3(s, 0, 0)]]:
		st.set_color(Color(1, 1, 0)); st.add_vertex(k + Vector3(0, 0.02, 0))
		st.set_color(Color(1, 1, 0)); st.add_vertex(k + q[0])
		st.set_color(Color(1, 1, 0)); st.add_vertex(k + q[1])
	return st.commit()
