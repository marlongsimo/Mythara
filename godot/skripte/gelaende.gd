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
uniform vec3 pal[32];        // Grundfarbe je Art
uniform float klasse[32];    // 0 Gras, 1 Erde, 2 Acker, 3 Pflaster, 4 Steinplatten, 5 Wasserboden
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
var b := 0                      # Breite in Feldern
var h := 0
var x0 := 0.0
var z0 := 0.0
var hoehe_b: PackedByteArray    # Höhenbild (RGB8: Rot hoch, Grün tief)
var splat_b: PackedByteArray    # Geländeart je Feld
var geh_b: PackedByteArray      # 0 = begehbar (Probe: mit Zusätzen für den Offline-Modus)
var geh_server_b: PackedByteArray   # 0 = begehbar, reine Weltdaten = Raster des Servers (Spiel mit Server)
var wasser_b: PackedByteArray   # Wasserspiegel je Gitterpunkt (wie Höhenbild; 0 = kein Wasser)
var zeichen: String
var hoehe_max := 1000.0         # Obergrenze der Geländehöhe (Untergrund: Felswände flach halten, sonst verdecken sie den Helden)
var stege: Array = []          # begehbare Brücken: [x0, z0, x1, z1, Höhe]
var nass_art := PackedByteArray()   # je Geländeart: 1 = Wasser

## Weltbilder einlesen (vor allem anderen aufrufen). u = daten/welt/welt.json
func daten(u: Dictionary, ordner := "res://daten/welt") -> void:
	b = int(u["b"])
	h = int(u["h"])
	x0 = float(u["x0"])
	z0 = float(u["z0"])
	zeichen = u["typen"]
	nass_art.resize(zeichen.length())
	for i in zeichen.length():
		nass_art[i] = 1 if int(u["klasse"][i]) == 5 else 0
	var hi := Image.new()
	hi.load_png_from_buffer(FileAccess.get_file_as_bytes(ordner + "/hoehe.bild"))
	hoehe_b = hi.get_data()
	var si := Image.new()
	si.load_png_from_buffer(FileAccess.get_file_as_bytes(ordner + "/splat.bild"))
	splat_b = si.get_data()
	var gi := Image.new()
	gi.load_png_from_buffer(FileAccess.get_file_as_bytes(ordner + "/geh.bild"))
	geh_b = gi.get_data()
	var gs := Image.new()
	gs.load_png_from_buffer(FileAccess.get_file_as_bytes(ordner + "/geh_server.bild"))
	geh_server_b = gs.get_data()
	var wi := Image.new()
	wi.load_png_from_buffer(FileAccess.get_file_as_bytes(ordner + "/wasser.bild"))
	wasser_b = wi.get_data()
	stege = JSON.parse_string(FileAccess.get_file_as_string(ordner + "/stege.json"))
	typ_tex = ImageTexture.create_from_image(si)

## Höhe an einem Gitterpunkt (Zentimeter + 16 m)
func hoehe_punkt(fx: int, fz: int) -> float:
	var i := (clampi(fz, 0, h) * (b + 1) + clampi(fx, 0, b)) * 3
	return minf(float(int(hoehe_b[i]) * 256 + int(hoehe_b[i + 1])) / 100.0 - 16.0, hoehe_max)

## Geländehöhe (wie welt3d.ts: zwei Dreiecke je Feld)
func hoehe_bei(x: float, z: float) -> float:
	var lx := x - x0
	var lz := z - z0
	var xi := clampi(int(floor(lx)), 0, b - 1)
	var zi := clampi(int(floor(lz)), 0, h - 1)
	var fx := clampf(lx - xi, 0.0, 1.0)
	var fz := clampf(lz - zi, 0.0, 1.0)
	var a := hoehe_punkt(xi, zi)
	var bb := hoehe_punkt(xi + 1, zi)
	var c := hoehe_punkt(xi, zi + 1)
	var e := hoehe_punkt(xi + 1, zi + 1)
	if fx + fz < 1.0:
		return a + (bb - a) * fx + (c - a) * fz
	return e + (c - e) * (1.0 - fx) + (bb - e) * (1.0 - fz)

## Zeichen der Geländeart (Feld in Gitterkoordinaten)
func art_zeichen(fx: int, fz: int) -> String:
	return zeichen[splat_b[fz * b + fx]]

## Gehraster der aktuellen Betriebsart: mit Server das Raster des Servers (ohne eigene Zusätze), offline das der Probe
func geh_bytes() -> PackedByteArray:
	return geh_server_b if Spielzustand.verbindung == "im_spiel" else geh_b

func gesperrt(fx: int, fz: int) -> bool:
	if fx < 0 or fz < 0 or fx >= b or fz >= h:
		return true
	return geh_bytes()[fz * b + fx] != 0

## Erreichbarkeit wie der Server (shared/handwerk.ts werkstattErreichbar, auch für die Bank): vom Feld des Helden in höchstens `schritte`
## Schritten über freie Felder (8 Richtungen, keine Ecke durch eine Wand) bis neben das Feld von ort. Godot-Felder (ganzzahliger Versatz zu den Weltfeldern).
func erreichbar(held: Vector2, ort: Vector2, schritte := 4) -> bool:
	var si := int(floor(ort.x))
	var sj := int(floor(ort.y))
	var zu := func(i: int, j: int) -> bool: return gesperrt(int(floor(float(i) - x0)), int(floor(float(j) - z0)))
	var rand: Array = [Vector2i(int(floor(held.x)), int(floor(held.y)))]
	var gesehen := {rand[0]: true}
	for schritt in schritte + 1:
		var neu: Array = []
		for c in rand:
			if absi(c.x - si) <= 1 and absi(c.y - sj) <= 1:
				return true
			if schritt == schritte:
				continue
			for dx in [-1, 0, 1]:
				for dy in [-1, 0, 1]:
					var n := Vector2i(c.x + dx, c.y + dy)
					if (dx == 0 and dy == 0) or gesehen.has(n) or zu.call(n.x, n.y):
						continue
					if dx != 0 and dy != 0 and (zu.call(c.x + dx, c.y) or zu.call(c.x, c.y + dy)):
						continue
					gesehen[n] = true
					neu.append(n)
		rand = neu
	return false

## Felder unter einem Rechteck (Weltfelder x/z) für das Gehen sperren (Stationen: Werkbank, Bankschalter …). Godot hat keine Physik, der Held läuft über das Raster;
## online entscheidet der Server (geh_server), dort muss die Station ebenfalls im Raster stehen.
func sperren(x: float, z: float, breite: float, tiefe: float) -> void:
	var fx0 := int(floor(x - breite * 0.5 - x0))
	var fx1 := int(floor(x + breite * 0.5 - x0))
	var fz0 := int(floor(z - tiefe * 0.5 - z0))
	var fz1 := int(floor(z + tiefe * 0.5 - z0))
	for fz in range(maxi(fz0, 0), mini(fz1, h - 1) + 1):
		for fx in range(maxi(fx0, 0), mini(fx1, b - 1) + 1):
			geh_b[fz * b + fx] = 255
			geh_server_b[fz * b + fx] = 255

func material_bauen(u: Dictionary) -> void:
	mat = ShaderMaterial.new()
	var sh := Shader.new()
	sh.code = SHADER
	mat.shader = sh
	mat.set_shader_parameter("typ", typ_tex)
	mat.set_shader_parameter("detail", load("res://daten/detail.png"))
	mat.set_shader_parameter("bereich", Vector4(x0, z0, float(b), float(h)))
	var pal := PackedVector3Array()
	var kl := PackedFloat32Array()
	for i in 32:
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

## Netz eines Chunks (32 x 32 Felder); ci, cj = Chunk-Nummer im Rechteck der Oberwelt
func chunk_netz(ci: int, cj: int) -> MeshInstance3D:
	var pos := PackedVector3Array()
	var nor := PackedVector3Array()
	var idx := PackedInt32Array()
	var gx0 := ci * C
	var gz0 := cj * C
	for z in C + 1:
		for x in C + 1:
			var fx := gx0 + x
			var fz := gz0 + z
			pos.append(Vector3(x0 + fx, hoehe_punkt(fx, fz), z0 + fz))
			nor.append(Vector3(hoehe_punkt(fx - 1, fz) - hoehe_punkt(fx + 1, fz), 2.0, hoehe_punkt(fx, fz - 1) - hoehe_punkt(fx, fz + 1)).normalized())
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
	return mi

func wasser_punkt(fx: int, fz: int) -> float:
	var i := (clampi(fz, 0, h) * (b + 1) + clampi(fx, 0, b)) * 3
	var v := int(wasser_b[i]) * 256 + int(wasser_b[i + 1])
	if v == 0:
		return hoehe_punkt(fx, fz)
	return float(v) / 100.0 - 16.0

func nass(fx: int, fz: int) -> bool:
	if fx < 0 or fz < 0 or fx >= b or fz >= h:
		return false
	return nass_art[splat_b[fz * b + fx]] == 1

## Wasserfläche eines Chunks wie welt3d.ts: je Wasserfeld zwei Dreiecke auf Höhe des höchsten Geländepunkts ringsum + 6 cm, Schaum am Ufer (Vertexfarbe)
func wasser_chunk(ci: int, cj: int, mat_wasser: Material, mat_moor: Material) -> MeshInstance3D:
	var gx0 := ci * C
	var gz0 := cj * C
	var teile := [{"p": PackedVector3Array(), "c": PackedColorArray()}, {"p": PackedVector3Array(), "c": PackedColorArray()}]
	for lz in C:
		for lx in C:
			var fx := gx0 + lx
			var fz := gz0 + lz
			if not nass(fx, fz):
				continue
			var moor := zeichen[splat_b[fz * b + fx]] == "o"
			var t: Dictionary = teile[1 if moor else 0]
			var ecken := []
			for e in [[0, 0], [1, 0], [0, 1], [1, 1]]:
				var cx: int = fx + e[0]
				var cz: int = fz + e[1]
				var wy := wasser_punkt(cx, cz)
				var f: float
				if nass(cx - 1, cz - 1) and nass(cx, cz - 1) and nass(cx - 1, cz) and nass(cx, cz):
					f = 0.9 if moor else 0.86
				else:
					f = 1.1 if moor else 1.12
				ecken.append([Vector3(x0 + cx, wy, z0 + cz), Color(f, f, f)])
			# Ecken: 0 = (0,0), 1 = (1,0), 2 = (0,1), 3 = (1,1); im Uhrzeigersinn von oben (Godot)
			for tri in [[0, 3, 2], [0, 1, 3]]:
				for i in tri:
					t["p"].append(ecken[i][0])
					t["c"].append(ecken[i][1])
	var am := ArrayMesh.new()
	var mats: Array = []
	for i in 2:
		var t: Dictionary = teile[i]
		if (t["p"] as PackedVector3Array).is_empty():
			continue
		var arr := []
		arr.resize(Mesh.ARRAY_MAX)
		arr[Mesh.ARRAY_VERTEX] = t["p"]
		arr[Mesh.ARRAY_COLOR] = t["c"]
		var nor := PackedVector3Array()
		nor.resize((t["p"] as PackedVector3Array).size())
		nor.fill(Vector3.UP)
		arr[Mesh.ARRAY_NORMAL] = nor
		am.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr)
		mats.append(mat_moor if i == 1 else mat_wasser)
	if am.get_surface_count() == 0:
		return null
	for i in mats.size():
		am.surface_set_material(i, mats[i])
	var mi := MeshInstance3D.new()
	mi.mesh = am
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	return mi

## Standhöhe: Gelände, auf einem Steg (Brücke, Wehr) die Höhe des Stegs
func steh_hoehe(x: float, z: float) -> float:
	var y := hoehe_bei(x, z)
	for st in stege:
		if x > st[0] and x < st[2] and z > st[1] and z < st[3]:
			y = maxf(y, float(st[4]))
	return y
