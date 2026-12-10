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
varying vec3 wp;
varying vec3 wn;
varying float y_lokal;
vec3 tri(sampler2D t, vec3 p, vec3 n, float s) {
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
		// Abdunklung unten (Boden, Sockel) und leichte Aufhellung oben – nimmt den „gemalten“ Eindruck
		float ao = mix(0.52, 1.0, smoothstep(0.0, 1.3, y_lokal));
		ALBEDO = c * ao;
		ROUGHNESS = rau;
		SPECULAR = glanz;
	}
}
