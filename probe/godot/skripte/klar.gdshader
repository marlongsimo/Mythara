// Stil „Klar“: flache Flächen in ihrer Farbe, darüber eine feine Materialkörnung je Materialcode (Alphakanal der Vertexfarbe),
// weltfest projiziert (dreiseitig), dazu eine Abdunklung zum Boden hin. Licht-Flächen (Code 1) leuchten.
shader_type spatial;
render_mode diffuse_burley, specular_schlick_ggx;
uniform sampler2D holz : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D stein : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D putz : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D dach : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D stroh : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform float staerke = 1.0;
varying highp vec3 wp;
varying highp vec3 wn;
varying float y_lokal;
uniform float abnutzung = 1.0;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
vec3 tri(sampler2D t, highp vec3 p, highp vec3 n, float s) {
	vec3 b = pow(abs(n), vec3(6.0));
	b /= (b.x + b.y + b.z);
	return texture(t, p.zy * s).rgb * b.x + texture(t, p.xz * s).rgb * b.y + texture(t, vec2(p.x, p.y) * s).rgb * b.z;
}
void vertex() {
	wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	wn = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz);
	y_lokal = VERTEX.y;
}
void fragment() {
	float a = COLOR.a;
	vec3 k = vec3(1.0);
	float rau = 0.9;
	float glanz = 0.15;
	if (a > 0.95) {
		ALBEDO = COLOR.rgb;
		EMISSION = COLOR.rgb * 2.2;
		ROUGHNESS = 0.6;
	} else {
		if (a > 0.005 && a < 0.05) { rau = 0.08; glanz = 1.0; }   // Glas: dunkel, glänzend
		else if (a > 0.05 && a < 0.2) { k = tri(holz, wp, wn, 0.9); rau = 0.82; glanz = 0.22; }
		else if (a >= 0.2 && a < 0.4) { k = tri(stein, wp, wn, 0.55); rau = 0.92; }
		else if (a >= 0.4 && a < 0.6) { k = tri(putz, wp, wn, 0.4); rau = 0.95; glanz = 0.08; }
		else if (a >= 0.6 && a < 0.78) { k = tri(dach, wp, wn, 0.8); rau = 0.8; glanz = 0.25; }
		else if (a >= 0.78 && a < 0.95) { k = tri(stroh, wp, wn, 1.1); rau = 1.0; glanz = 0.05; }
		vec3 c = COLOR.rgb * mix(vec3(1.0), k / 0.85, staerke);
		c = mix(vec3(dot(c, vec3(0.299, 0.587, 0.114))), c, 0.82);   // etwas gedeckter
		// Abnutzung: senkrechte Regenstreifen, Flecken, Moos unten und an der Nordseite, helle Ausbleichung oben
		float horiz = (abs(wn.x) > abs(wn.z)) ? wp.z : wp.x;
		float streifen = vnoise(vec2(horiz * 5.0, wp.y * 0.6)) * vnoise(vec2(horiz * 1.7 + 9.0, wp.y * 0.25));
		float fleck = vnoise(vec2(horiz * 1.3, wp.y * 1.1) + 4.0) * vnoise(wp.xz * 0.7 + wp.y);
		float wand = step(abs(wn.y), 0.6);
		float schmutz = clamp(streifen * 1.6 + fleck * 0.9 - 0.55, 0.0, 1.0) * wand;
		float moos = clamp(smoothstep(0.9, 0.0, y_lokal) * 0.6 + smoothstep(0.55, 1.0, -wn.z) * 0.25, 0.0, 1.0) * vnoise(vec2(horiz * 3.0, wp.y * 2.0) + 2.0) * wand;
		float bleich = smoothstep(0.35, 0.9, vnoise(wp.xz * 0.5 + 3.0)) * 0.12;
		c = mix(c, c * vec3(0.62, 0.58, 0.52), schmutz * 0.55 * abnutzung);
		c = mix(c, vec3(0.28, 0.36, 0.17), moos * 0.32 * abnutzung);
		c = mix(c, c + vec3(0.07, 0.07, 0.06), bleich * abnutzung);
		// Abdunklung unten (Boden, Sockel) und leichte Aufhellung oben – nimmt den „gemalten“ Eindruck
		float ao = mix(0.52, 1.0, smoothstep(0.0, 1.3, y_lokal));
		ALBEDO = c * ao;
		ROUGHNESS = rau;
		SPECULAR = glanz;
	}
}
