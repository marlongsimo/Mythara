// Sturmmeer: Gerstner-Wellen, Gischt an den Kämmen, dunkles Grün-Blau.
shader_type spatial;
render_mode cull_back;

uniform float zeit = 0.0;
uniform float staerke = 1.0; // 1 = Sturm, 0.3 = ruhige See
uniform vec4 w1 = vec4(1.0, 0.3, 0.22, 60.0); // Richtung xz, Steilheit, Wellenlänge
uniform vec4 w2 = vec4(0.7, 0.8, 0.20, 31.0);
uniform vec4 w3 = vec4(1.0, -0.4, 0.18, 17.0);
uniform vec4 w4 = vec4(0.3, 1.0, 0.15, 9.0);
uniform vec4 w5 = vec4(-0.6, 1.0, 0.12, 5.0);
uniform vec3 tief : source_color = vec3(0.008, 0.020, 0.030);
uniform vec3 flach : source_color = vec3(0.03, 0.09, 0.10);
uniform vec3 gischt : source_color = vec3(0.62, 0.70, 0.66);

varying float hoehe;
varying vec3 weltpos;

vec3 gerstner(vec4 w, vec2 p, inout vec3 tan, inout vec3 bin) {
	float k = 6.28318 / w.w;
	float c = sqrt(9.8 / k);
	vec2 d = normalize(w.xy);
	float f = k * (dot(d, p) - c * zeit);
	float st = w.z * staerke;
	float a = st / k;
	float s = st * sin(f), co = st * cos(f);
	tan += vec3(-d.x * d.x * s, d.x * co, -d.x * d.y * s);
	bin += vec3(-d.x * d.y * s, d.y * co, -d.y * d.y * s);
	return vec3(d.x * a * cos(f), a * sin(f), d.y * a * cos(f));
}

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float rauschen(vec2 p) {
	vec2 i = floor(p), f = fract(p);
	vec2 u = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
	float s = 0.0, a = 0.5;
	for (int i = 0; i < 5; i++) { s += a * rauschen(p); p *= 2.03; a *= 0.5; }
	return s;
}

void vertex() {
	vec3 wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	vec3 tan = vec3(1, 0, 0), bin = vec3(0, 0, 1);
	vec3 v = vec3(0.0);
	v += gerstner(w1, wp.xz, tan, bin);
	v += gerstner(w2, wp.xz, tan, bin);
	v += gerstner(w3, wp.xz, tan, bin);
	v += gerstner(w4, wp.xz, tan, bin);
	v += gerstner(w5, wp.xz, tan, bin);
	VERTEX += v;
	hoehe = v.y;
	weltpos = wp + v;
	NORMAL = normalize(cross(bin, tan));
}

void fragment() {
	float n = fbm(weltpos.xz * 0.35 + vec2(zeit * 0.3, 0.0));
	float n2 = fbm(weltpos.xz * 1.7 - vec2(0.0, zeit * 0.5));
	float kamm = smoothstep(2.4, 4.2, hoehe / max(staerke, 0.2) + n * 1.2) * smoothstep(0.3, 0.8, staerke);
	float streifen = fbm(vec2(weltpos.x * 0.6, weltpos.z * 3.0) + zeit * 0.2);
	float schaum = clamp(kamm * smoothstep(0.4, 0.75, streifen) * 0.85 + smoothstep(0.7, 0.85, n2) * 0.06, 0.0, 1.0);
	float fres = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 4.0);
	vec3 farbe = mix(tief, flach, smoothstep(-2.0, 3.0, hoehe) * 0.8);
	ALBEDO = mix(farbe, gischt, schaum);
	ROUGHNESS = mix(0.06, 0.75, schaum);
	SPECULAR = 0.6;
	// etwas durchscheinendes Wasser an den Kämmen
	EMISSION = flach * 0.25 * smoothstep(0.0, 3.0, hoehe) * (1.0 - schaum);
	// feine Riffel
	NORMAL_MAP = normalize(vec3(n2 - 0.5, n - 0.5, 1.0)) * 0.5 + 0.5;
	NORMAL_MAP_DEPTH = 0.6;
}
