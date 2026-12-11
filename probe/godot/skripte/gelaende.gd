extends RefCounted
## Gelände aus Höhenbild (daten/hoehe.bild, 16 Bit auf Rot/Grün) und Splatmap (daten/splat.bild, Index der Geländeart je Feld).
## Godot baut daraus je Chunk (32 x 32 Felder) das Netz; der Boden-Shader zeichnet die Arten mit klaren, schmalen Kanten.
## Füllt außerdem u["hoehe"] und u["boden"] für die übrigen Skripte (Gras, Figuren, Höhe).

const C := 32

const SHADER := """
shader_type spatial;
render_mode diffuse_lambert, specular_disabled;
uniform sampler2D typ : filter_nearest, repeat_disable;
uniform sampler2D detail : filter_linear, repeat_enable;
uniform vec4 bereich;        // x0, z0, Breite, Höhe (Felder = Meter)
uniform vec3 pal[18];        // Grundfarbe je Art
uniform float klasse[18];    // 0 Gras, 1 Erde, 2 Acker, 3 Pflaster, 4 Steinplatten, 5 Wasserboden
varying highp vec3 wp;
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }

int art_bei(highp vec2 q) {
	ivec2 ic = clamp(ivec2(floor(q)), ivec2(0), ivec2(int(bereich.z) - 1, int(bereich.w) - 1));
	return int(texelFetch(typ, ic, 0).r * 255.0 + 0.5);
}
highp float zufall(highp vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
// weiches Wertrauschen (statt der streifigen Detailtextur): ruhige, wellige Kanten ohne Flecken
highp float wrausch(highp vec2 p) {
	highp vec2 i = floor(p);
	highp vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(zufall(i), zufall(i + vec2(1.0, 0.0)), f.x), mix(zufall(i + vec2(0.0, 1.0)), zufall(i + vec2(1.0, 1.0)), f.x), f.y);
}

vec3 farbe(int a, highp vec2 q) {
	vec3 g = pal[a];
	float k = klasse[a];
	float d1 = texture(detail, q / 2.3).r;
	float d2 = texture(detail, q / 9.0 + vec2(0.37, 0.71)).r;
	float d3 = texture(detail, q / 0.9).r;
	if (k > 2.5 && k < 4.5) {                      // Pflaster / Steinplatten: Verband mit schmalen Fugen
		highp float S = k < 3.5 ? 0.42 : 0.55;
		highp vec2 s = q / S;
		s.x += mod(floor(s.y), 2.0) * 0.5;
		highp vec2 id = floor(s);
		highp vec2 f = fract(s);
		float fuge = smoothstep(0.0, 0.07, min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)));
		return g * (0.55 + 0.45 * fuge) * (0.86 + 0.28 * zufall(id)) * (0.92 + 0.16 * d2);
	}
	if (k > 1.5 && k < 2.5) {                      // Acker: Furchen
		return g * (1.0 + 0.12 * sin(q.y * 12.566) + 0.5 * (d2 - 0.8) * 0.4);
	}
	if (k > 0.5) {                                 // Erde, Kies, Wasserboden: körnig
		return g * (0.80 + 0.4 * d3) * (0.9 + 0.2 * d2);
	}
	return g * (0.82 + 0.36 * d1) * (0.9 + 0.2 * d2);   // Gras
}

void fragment() {
	highp vec2 q = wp.xz - bereich.xy;
	// Kanten leicht ausgefranst: Lage der Grenze um wenige Zentimeter verschoben, danach scharf
	vec2 w = (vec2(wrausch(q * 0.85), wrausch(q * 0.85 + vec2(7.3, 2.1))) - 0.5) * 0.9
		+ (vec2(wrausch(q * 3.3), wrausch(q * 3.3 + vec2(4.1, 9.2))) - 0.5) * 0.16;
	highp vec2 p = q + w;
	// vier Abtastungen im Abstand von 4 cm: glättet die Kante auf rund einen Bildpunkt
	vec3 c = vec3(0.0);
	c += farbe(art_bei(p + vec2(-0.04, -0.04)), q);
	c += farbe(art_bei(p + vec2(0.04, -0.04)), q);
	c += farbe(art_bei(p + vec2(-0.04, 0.04)), q);
	c += farbe(art_bei(p + vec2(0.04, 0.04)), q);
	ALBEDO = c * 0.25;
	ROUGHNESS = 1.0;
}
"""

var mat: ShaderMaterial
var typ_tex: ImageTexture
var knoten: Node3D

## Höhen und Arten einlesen (vor allem anderen aufrufen)
func daten(u: Dictionary) -> void:
	var b := int(u["b"])
	var h := int(u["h"])
	var hi := Image.new()
	hi.load_png_from_buffer(FileAccess.get_file_as_bytes("res://daten/hoehe.bild"))
	var hoehe: Array = []
	hoehe.resize((b + 1) * (h + 1))
	for z in h + 1:
		for x in b + 1:
			var p := hi.get_pixel(x, z)
			hoehe[z * (b + 1) + x] = float(int(round(p.r8)) * 256 + int(round(p.g8))) / 100.0 - 16.0
	u["hoehe"] = hoehe
	var si := Image.new()
	si.load_png_from_buffer(FileAccess.get_file_as_bytes("res://daten/splat.bild"))
	var zeichen: String = u["typen"]
	var zeilen: Array = []
	for z in h:
		var s := ""
		for x in b:
			s += zeichen[si.get_pixel(x, z).r8]
		zeilen.append(s)
	u["boden"] = zeilen
	typ_tex = ImageTexture.create_from_image(si)

func bauen(eltern: Node3D, u: Dictionary) -> void:
	var b := int(u["b"])
	mat = ShaderMaterial.new()
	var sh := Shader.new()
	sh.code = SHADER
	mat.shader = sh
	mat.set_shader_parameter("typ", typ_tex)
	mat.set_shader_parameter("detail", load("res://daten/detail.png"))
	mat.set_shader_parameter("bereich", Vector4(float(u["x0"]), float(u["z0"]), float(u["b"]), float(u["h"])))
	var pal := PackedVector3Array()
	var kl := PackedFloat32Array()
	for i in 18:
		if i < (u["pal"] as Array).size():
			var c: Array = u["pal"][i]
			var col := Color(c[0], c[1], c[2])
			col.s = minf(col.s * 1.1, 1.0)                 # kräftigere Grundfarben
			col.v *= 0.97
			if float(u["klasse"][i]) == 0.0 and i > 0:       # Gras: satter und weniger gelblich
				col.s = minf(col.s * 1.12, 1.0)
				col.h = minf(col.h + 0.014, 1.0)
			pal.append(Vector3(col.r, col.g, col.b))
			kl.append(float(u["klasse"][i]))
		else:
			pal.append(Vector3(0.3, 0.45, 0.2))
			kl.append(0.0)
	mat.set_shader_parameter("pal", pal)
	mat.set_shader_parameter("klasse", kl)
	knoten = Node3D.new()
	eltern.add_child(knoten)
	var hh: Array = u["hoehe"]
	var nb := b + 1
	var x0 := float(u["x0"])
	var z0 := float(u["z0"])
	for ck in u["chunks"]:
		var gx0: int = int(ck[0]) * C
		var gz0: int = int(ck[1]) * C
		var pos := PackedVector3Array()
		var nor := PackedVector3Array()
		var idx := PackedInt32Array()
		for z in C + 1:
			for x in C + 1:
				var fx := gx0 + x
				var fz := gz0 + z
				var hz: float = hh[fz * nb + fx]
				pos.append(Vector3(x0 + fx, hz, z0 + fz))
				var hl: float = hh[fz * nb + maxi(fx - 1, 0)]
				var hr: float = hh[fz * nb + mini(fx + 1, b)]
				var hu: float = hh[maxi(fz - 1, 0) * nb + fx]
				var hd: float = hh[mini(fz + 1, int(u["h"])) * nb + fx]
				nor.append(Vector3(hl - hr, 2.0, hu - hd).normalized())
		for z in C:
			for x in C:
				var a := z * (C + 1) + x
				var bb := a + 1
				var c := a + C + 1
				var e := c + 1
				idx.append_array([a, bb, c, bb, e, c])     # Diagonale wie im Spiel (von rechts oben nach links unten)
		var arr := []
		arr.resize(Mesh.ARRAY_MAX)
		arr[Mesh.ARRAY_VERTEX] = pos
		arr[Mesh.ARRAY_NORMAL] = nor
		arr[Mesh.ARRAY_INDEX] = idx
		var am := ArrayMesh.new()
		am.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr)
		var mi := MeshInstance3D.new()
		mi.mesh = am
		mi.material_override = mat
		mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		knoten.add_child(mi)
