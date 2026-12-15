// Sturmhimmel mit grünem Himmelsriss und Blitz-Aufhellung.
shader_type sky;

uniform float zeit = 0.0;
uniform float blitz = 0.0;
uniform float riss = 1.0;      // Stärke des Risses (0 = keiner)
uniform float riss_az = 0.15;  // Mitte des Risses (Richtung)
uniform float riss_hoehe = 0.32;
uniform float wolken = 1.0;
uniform float sterne = 0.0;
uniform float daemmer = 0.0;  // Morgen-/Abendröte am Horizont
uniform float daemmer_az = 0.0;
uniform vec3 daemmerfarbe : source_color = vec3(0.9, 0.5, 0.25);
uniform vec3 oben : source_color = vec3(0.014, 0.020, 0.028);
uniform vec3 horizont : source_color = vec3(0.055, 0.065, 0.075);
uniform vec3 rissfarbe : source_color = vec3(0.35, 1.0, 0.62);

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float rauschen(vec2 p) {
	vec2 i = floor(p), f = fract(p);
	vec2 u = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
	float s = 0.0, a = 0.5;
	for (int i = 0; i < 6; i++) { s += a * rauschen(p); p *= 2.07; a *= 0.5; }
	return s;
}

void sky() {
	vec3 d = EYEDIR;
	float el = d.y;
	float az = atan(d.x, -d.z);
	vec3 farbe = mix(horizont, oben, smoothstep(0.0, 0.6, el));
	// Wolkendecke
	vec2 uv = d.xz / (max(el, 0.0) + 0.12) * 0.9 + vec2(zeit * 0.025, zeit * 0.01);
	float c = fbm(uv);
	float c2 = fbm(uv * 2.3 + vec2(3.1, zeit * 0.04));
	float dicht = smoothstep(0.35, 0.85, c * 0.7 + c2 * 0.4) * wolken;
	// Riss: gezackte Linie, um die Wolken herum leuchtend
	float zack = (abs(fract(az * 5.0) - 0.5) - 0.25) * 0.05 + (fbm(vec2(az * 25.0, 4.0)) - 0.5) * 0.03;
	float kurve = riss_hoehe + 0.02 * sin(az * 4.0) + zack + 0.04 * (fbm(vec2(az * 9.0, 1.7)) - 0.5);
	float abst = abs(el - kurve);
	float maske = smoothstep(0.55, 0.25, abs(az - riss_az));
	float weite = mix(500.0, 45.0, smoothstep(0.3, 0.8, fbm(vec2(az * 6.0, 9.0))) * smoothstep(0.55, 0.0, abs(az - riss_az)));
	float kern = exp(-abst * weite) * maske * (0.7 + 0.3 * fbm(vec2(az * 30.0, zeit)));
	float halo = exp(-abst * 14.0) * maske;
	float licht = (kern * 3.5 + halo * 0.35) * riss;
	vec3 wolkenfarbe = mix(vec3(0.03, 0.038, 0.048), vec3(0.075, 0.085, 0.095), c2);
	wolkenfarbe += rissfarbe * halo * riss * 0.35 * (0.5 + c2);
	farbe = mix(farbe, wolkenfarbe, dicht * smoothstep(-0.05, 0.08, el));
	farbe += rissfarbe * licht * (1.0 - dicht * 0.7);
	farbe += vec3(0.55, 0.75, 0.7) * blitz * 0.35 * (0.3 + dicht) * smoothstep(-0.05, 0.3, el);
	// Sterne
	vec3 zelle = floor(d * 380.0);
	float h = fract(sin(dot(zelle, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
	float stern = step(0.9975, h) * smoothstep(0.02, 0.15, el) * (0.6 + 0.4 * sin(zeit * 3.0 + h * 100.0));
	farbe += vec3(0.9, 0.95, 1.0) * stern * sterne * (1.0 - dicht);
	// Dämmerung
	float dm = exp(-max(el, 0.0) * 7.0) * (0.4 + 0.6 * exp(-pow(az - daemmer_az, 2.0) * 3.0));
	farbe += daemmerfarbe * dm * daemmer * (1.0 - dicht * 0.6);
	COLOR = farbe;
}
