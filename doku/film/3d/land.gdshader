// Hügelland: Höhe aus Rauschen, Gras unten, Fels an steilen Stellen.
shader_type spatial;

uniform float hoehe = 30.0;
uniform float massstab = 0.004;
uniform vec3 gras : source_color = vec3(0.10, 0.14, 0.08);
uniform vec3 felsfarbe : source_color = vec3(0.16, 0.15, 0.14);
uniform float flach_mitte = 0.0; // Plateau-Radius um den Ursprung (0 = keins)

varying vec3 weltpos;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float rauschen(vec2 p) {
	vec2 i = floor(p), f = fract(p);
	vec2 u = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
	float s = 0.0, a = 0.5;
	for (int i = 0; i < 6; i++) { s += a * rauschen(p); p *= 2.02; a *= 0.5; }
	return s;
}
float h_at(vec2 p) {
	float h = (fbm(p * massstab) - 0.35) * hoehe;
	if (flach_mitte > 0.0) {
		float d = length(p);
		h = mix(hoehe * 0.35, h, smoothstep(flach_mitte, flach_mitte * 1.8, d));
	}
	return h;
}

void vertex() {
	vec3 wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	float h = h_at(wp.xz);
	VERTEX.y += h;
	float e = 2.0;
	float hx = h_at(wp.xz + vec2(e, 0.0)) - h;
	float hz = h_at(wp.xz + vec2(0.0, e)) - h;
	NORMAL = normalize(vec3(-hx, e, -hz));
	weltpos = wp + vec3(0.0, h, 0.0);
}

void fragment() {
	float steil = 1.0 - (INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).y;
	float n = fbm(weltpos.xz * 0.15);
	vec3 c = mix(gras * (0.7 + n * 0.6), felsfarbe * (0.8 + n * 0.4), smoothstep(0.25, 0.5, steil + n * 0.2));
	ALBEDO = c;
	ROUGHNESS = 0.95;
}
