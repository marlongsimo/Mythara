extends RefCounted
## Bodenbaukasten (Welt, 15.12.; „erstmal nur Werkstatt“): Godot-Fassung von realtime/werkzeug/welt/bodenbaukasten/boden3d.ts.
## 16 kachelbare Bodenschichten (Gras, Kopfstein, Dielen …) aus img/echtzeit/boden3d/boden_{farbe,hoehe}_512.webp (4 × 4 Raster mit Rand),
## je Bodenart auf ihre Farbe getönt. Übergänge: je Pixel die vier nächsten Feldmitten, nach Höhe gemischt (Steine stehen aus dem Gras);
## Wege, Pflaster, Acker, Dielen, Eis mit scharfem, unruhigem Rand, Wiese/Wald/Sand weich. Fels an steilen Hängen, seitlich projiziert.
## Nur die Werkstatt nutzt das (Schalter „Neuer Boden“); die Spiel-App bleibt beim bisherigen Boden (godot/skripte/gelaende.gd).

const SCHICHTEN := ["gras", "gras_trocken", "gras_blumen", "waldboden", "erde", "lehm_rissig", "schlamm", "sand",
	"kies", "kopfstein", "steinplatten", "fels", "schnee", "eis", "dielen", "acker"]
## wie STANDARD in boden3d.ts: Zeichen -> [Schicht, scharf, hangfest]
const STANDARD := {
	".": ["gras", false, 0.0], ",": ["gras_blumen", false, 0.0], "v": ["gras_trocken", false, 0.0], "j": ["gras", false, 0.0],
	"y": ["gras_trocken", false, 0.0], "T": ["gras_trocken", false, 0.0], "f": ["waldboden", false, 0.0], "t": ["waldboden", false, 0.0],
	"m": ["schlamm", false, 0.0], "e": ["erde", true, 0.0], "l": ["erde", false, 0.0], "L": ["lehm_rissig", false, 0.0],
	"a": ["acker", true, 0.0], "s": ["sand", false, 0.0], "u": ["sand", false, 0.0], "g": ["kies", false, 0.0], "h": ["kies", false, 0.0],
	"k": ["steinplatten", true, 0.0], "p": ["kopfstein", true, 0.0], "d": ["dielen", true, 0.0], "F": ["fels", true, 0.0], "X": ["fels", true, 0.0],
	"S": ["schnee", false, 0.7], "i": ["eis", true, 0.0], "I": ["eis", true, 0.0],
	"~": ["sand", false, 0.0], "w": ["sand", false, 0.0], "M": ["sand", false, 0.0], "o": ["schlamm", false, 0.0], " ": ["gras", false, 0.0],
}
const ANGLEICH := 0.75   ## mittlere Helligkeit der alten Pinselstruktur (wie boden3d.ts)

const SHADER := """
shader_type spatial;
render_mode diffuse_lambert, specular_disabled;
uniform sampler2D typ : filter_nearest, repeat_disable;
uniform vec4 bereich;
uniform highp sampler2DArray boden : filter_linear_mipmap_anisotropic, repeat_enable;   // sRGB, Umrechnung unten von Hand
uniform vec4 art[32];      // x Schicht, y 1/Kachelmaß, z scharf, w hangfest
uniform vec3 ton[32];
uniform vec4 hang;         // x Beginn (Normale.y), y voll, z Felsschicht (<0 aus), w 1/Felsmaß
uniform vec3 fels_ton;
uniform float hell = 1.1;
varying highp vec3 wp;
varying vec3 wn;
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; wn = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz); }
int art_bei(ivec2 f) {
	ivec2 ic = clamp(f, ivec2(0), ivec2(int(bereich.z) - 1, int(bereich.w) - 1));
	return int(texelFetch(typ, ic, 0).r * 255.0 + 0.5);
}
vec4 probe(int a, vec2 p, vec2 gx, vec2 gy) {
	vec4 A = art[a];
	vec4 t = textureGrad(boden, vec3(p * A.y, A.x), gx * A.y, gy * A.y);
	return vec4(pow(t.rgb, vec3(2.2)), t.a);
}
void fragment() {
	vec3 gxw = dFdx(wp), gyw = dFdy(wp);
	vec2 xz = wp.xz, gx = gxw.xz, gy = gyw.xz;
	vec2 q = (wp.xz - bereich.xy) - 0.5;
	vec2 ip = floor(q);
	vec2 f = clamp(q - ip, 0.0, 1.0);
	ivec2 b = ivec2(ip);
	int i0 = art_bei(b), i1 = art_bei(b + ivec2(1, 0)), i2 = art_bei(b + ivec2(0, 1)), i3 = art_bei(b + ivec2(1, 1));
	float w0 = (1.0 - f.x) * (1.0 - f.y), w1 = f.x * (1.0 - f.y), w2 = (1.0 - f.x) * f.y, w3 = f.x * f.y;
	if (i1 == i0) { w0 += w1; w1 = 0.0; }
	if (i2 == i0) { w0 += w2; w2 = 0.0; } else if (i2 == i1) { w1 += w2; w2 = 0.0; }
	if (i3 == i0) { w0 += w3; w3 = 0.0; } else if (i3 == i1) { w1 += w3; w3 = 0.0; } else if (i3 == i2) { w2 += w3; w3 = 0.0; }
	vec3 farbe; float fest;
	if (w0 > 0.999) {
		farbe = probe(i0, xz, gx, gy).rgb * ton[i0]; fest = art[i0].w;
	} else {
		vec4 t0 = probe(i0, xz, gx, gy), t1 = probe(i1, xz, gx, gy), t2 = probe(i2, xz, gx, gy), t3 = probe(i3, xz, gx, gy);
		vec4 w = vec4(w0, w1, w2, w3);
		vec4 sch = vec4(art[i0].z, art[i1].z, art[i2].z, art[i3].z) * smoothstep(0.0, 0.3, w);
		float S = max(max(sch.x, sch.y), max(sch.z, sch.w));
		float amp = mix(0.5, 0.24, S), tiefe = mix(0.28, 0.035, S);
		vec4 s = w + amp * (vec4(t0.a, t1.a, t2.a, t3.a) - 0.5);
		s = mix(vec4(-9.0), s, step(0.0001, w));
		float m = max(max(s.x, s.y), max(s.z, s.w));
		vec4 g = max(s - m + tiefe, 0.0); g /= max(1e-4, g.x + g.y + g.z + g.w);
		farbe = g.x * t0.rgb * ton[i0] + g.y * t1.rgb * ton[i1] + g.z * t2.rgb * ton[i2] + g.w * t3.rgb * ton[i3];
		fest = dot(g, vec4(art[i0].w, art[i1].w, art[i2].w, art[i3].w));
	}
	vec3 n = normalize(wn);
	float steil = (1.0 - smoothstep(hang.y, hang.x, n.y)) * (1.0 - fest);
	if (steil > 0.001 && hang.z >= 0.0) {
		vec3 an = abs(n);
		vec2 p = an.x > an.z ? wp.zy : wp.xy;
		vec2 px = an.x > an.z ? gxw.zy : gxw.xy;
		vec2 py = an.x > an.z ? gyw.zy : gyw.xy;
		vec4 r = textureGrad(boden, vec3(p * hang.w, hang.z), px * hang.w, py * hang.w);
		r.rgb = pow(r.rgb, vec3(2.2));
		float k = smoothstep(0.3, 0.7, steil + (r.a - 0.5) * 0.7);
		farbe = mix(farbe, r.rgb * fels_ton, k);
	}
	ALBEDO = farbe * hell;
	ROUGHNESS = 1.0;
}
"""

var mat: ShaderMaterial
var fehler := ""

## Baut das Material aus den Bildern des Bodenbaukastens; gibt null zurück, wenn sie fehlen (dann bleibt der alte Boden)
func bauen(gel, quelle) -> ShaderMaterial:
	var info = quelle.json("realtime/werkzeug/welt/bodenbaukasten/boden_schichten.json")
	var farbe := _bild("boden_farbe_512", quelle)
	var hoehe := _bild("boden_hoehe_512", quelle)
	if not (info is Dictionary) or farbe == null or hoehe == null:
		fehler = "Bodenbaukasten nicht gefunden (Bilder oder boden_schichten.json fehlen)"
		return null
	var arr: Texture2DArray = null
	var cache := "user://werkstatt/boden3d_512.res"
	if FileAccess.file_exists(cache):
		arr = load(cache) as Texture2DArray
	if arr == null:
		arr = _array(farbe, hoehe, int(info.get("rand", {}).get("512", 24)))
		DirAccess.make_dir_recursive_absolute(cache.get_base_dir())
		ResourceSaver.save(arr, cache)
	return _material(gel, quelle, info, arr)

## 16 Schichten zuschneiden (Rand ab), Farbe + Höhe in RGBA, mit Mipmaps (einmal, danach aus dem Zwischenspeicher)
func _array(farbe: Image, hoehe: Image, rd: int) -> Texture2DArray:
	var g := 512
	var zg := g + 2 * rd
	var bilder: Array[Image] = []
	farbe.convert(Image.FORMAT_RGB8)
	hoehe.convert(Image.FORMAT_RGB8)
	for s in 16:
		var bx := (s % 4) * zg + rd
		var by := (s / 4) * zg + rd
		var fz := farbe.get_region(Rect2i(bx, by, g, g))
		var hz := hoehe.get_region(Rect2i(bx, by, g, g))
		var fd := fz.get_data()
		var hd := hz.get_data()
		var d := PackedByteArray()
		d.resize(g * g * 4)
		for i in g * g:
			d[i * 4] = fd[i * 3]
			d[i * 4 + 1] = fd[i * 3 + 1]
			d[i * 4 + 2] = fd[i * 3 + 2]
			d[i * 4 + 3] = hd[i * 3]
		var im := Image.create_from_data(g, g, false, Image.FORMAT_RGBA8, d)
		im.generate_mipmaps()
		bilder.append(im)
	var arr := Texture2DArray.new()
	arr.create_from_images(bilder)
	return arr

func _material(gel, quelle, info: Dictionary, arr: Texture2DArray) -> ShaderMaterial:
	var schichten: Array = info["schichten"]
	var gj = quelle.json("realtime/welt/bibliothek/gelaende.json")
	var je_zeichen := {}
	if gj is Dictionary:
		for a in gj.get("arten", []):
			je_zeichen[String(a["zeichen"])] = a
	var arten := PackedVector4Array()
	var toene := PackedVector3Array()
	var pal: Array = gel.mat.get_shader_parameter("pal")
	var zeichen: String = gel.zeichen
	var fels := Vector4(0.8, 0.62, SCHICHTEN.find("fels"), 1.0 / float(schichten[SCHICHTEN.find("fels")]["mass"]))
	var fels_ton := Vector3.ONE
	for i in 32:
		var z := zeichen[i] if i < zeichen.length() else "."
		var st: Array = STANDARD.get(z, STANDARD["."])
		var schicht: String = st[0]
		var scharf: bool = st[1]
		var fest: float = st[2]
		var mass := 0.0
		var tn := Color(1, 1, 1)
		var e: Dictionary = je_zeichen.get(z, {})
		var b3 = e.get("boden3d", null)
		if b3 is Dictionary:
			schicht = String(b3.get("schicht", schicht))
			if b3.has("rand"): scharf = String(b3["rand"]) == "scharf"
			if b3.has("hangfest"): fest = float(b3["hangfest"])
			if b3.has("mass"): mass = float(b3["mass"])
			if b3.has("toenung"): tn = Color(String(b3["toenung"]))
		elif not st[1] and e.get("rand", null) is Dictionary and String(e["rand"].get("art", "")) in ["hart", "steine"]:
			scharf = true
		var s := maxi(0, SCHICHTEN.find(schicht))
		var inf: Dictionary = schichten[s]
		if mass <= 0.0:
			mass = float(inf["mass"])
		var ziel: Vector3 = pal[i] if i < pal.size() else Vector3(0.3, 0.45, 0.2)
		var ml: Array = inf["mittel_linear"]
		var t := Vector3(ziel.x / maxf(1e-4, float(ml[0])) * tn.r, ziel.y / maxf(1e-4, float(ml[1])) * tn.g, ziel.z / maxf(1e-4, float(ml[2])) * tn.b) * ANGLEICH
		arten.append(Vector4(s, 1.0 / mass, 1.0 if scharf else 0.0, clampf(fest, 0.0, 1.0)))
		toene.append(t)
		if z == "F":
			fels_ton = t
			fels.z = s
			fels.w = 1.0 / mass
	mat = ShaderMaterial.new()
	var sh := Shader.new()
	sh.code = SHADER
	mat.shader = sh
	mat.set_shader_parameter("typ", gel.typ_tex)
	mat.set_shader_parameter("bereich", Vector4(gel.x0, gel.z0, float(gel.b), float(gel.h)))
	mat.set_shader_parameter("boden", arr)
	mat.set_shader_parameter("art", arten)
	mat.set_shader_parameter("ton", toene)
	mat.set_shader_parameter("hang", fels)
	mat.set_shader_parameter("fels_ton", fels_ton)
	return mat

## Bild aus dem Mac-Build (res://werkstatt/boden3d/, beim Bau kopiert) oder in der Entwicklung aus dem Repo
func _bild(name: String, quelle) -> Image:
	var res := "res://werkstatt/boden3d/%s.webp" % name
	if ResourceLoader.exists(res):
		var t = load(res)
		if t is Texture2D:
			return (t as Texture2D).get_image()
	for p in [quelle.CACHE + "img/echtzeit/boden3d/%s.webp" % name, quelle.repo_pfad("img/echtzeit/boden3d/%s.webp" % name)]:
		if p != "" and FileAccess.file_exists(p):
			var im := Image.load_from_file(p)
			if im != null:
				return im
	return null
