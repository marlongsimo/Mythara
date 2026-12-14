shader_type canvas_item;
// Goldring der Minikarte (index.html #ez-kartenrahmen.rund-an .ring): conic-gradient from 200deg, Breite 5 % von --m, dunkle Innenlinie.
uniform vec2 groesse = vec2(170.0);
uniform float dicke = 7.8;       // .05 * m (Ringbreite)
uniform float innenlinie = 1.5;  // ::after Linie rgba(40,26,8,.9)
uniform float linie_abstand = 3.4; // .022 * m vom Rand
void fragment() {
	vec2 p = (UV - vec2(0.5)) * groesse;
	float r = length(p);
	float R = groesse.x * 0.5;
	float a = atan(p.x, -p.y);              // 0 oben, im Uhrzeigersinn
	float t = fract((a / 6.28318530718) + 0.5 - 200.0 / 360.0 + 0.0);
	// Stops (Prozent): 0 f8e3a2, 12 9a6f2c, 25 e9c873, 38 6c4a1a, 52 f3d68b, 66 8d6528, 80 f1d27f, 92 7a5520, 100 f8e3a2
	vec3 c0 = vec3(0.973, 0.890, 0.635); vec3 c1 = vec3(0.780, 0.600, 0.270); vec3 c2 = vec3(0.914, 0.784, 0.451);
	vec3 c3 = vec3(0.640, 0.470, 0.190); vec3 c4 = vec3(0.953, 0.839, 0.545); vec3 c5 = vec3(0.730, 0.560, 0.250);
	vec3 c6 = vec3(0.945, 0.824, 0.498); vec3 c7 = vec3(0.660, 0.490, 0.200);
	vec3 col;
	if (t < 0.12) col = mix(c0, c1, t / 0.12);
	else if (t < 0.25) col = mix(c1, c2, (t - 0.12) / 0.13);
	else if (t < 0.38) col = mix(c2, c3, (t - 0.25) / 0.13);
	else if (t < 0.52) col = mix(c3, c4, (t - 0.38) / 0.14);
	else if (t < 0.66) col = mix(c4, c5, (t - 0.52) / 0.14);
	else if (t < 0.80) col = mix(c5, c6, (t - 0.66) / 0.14);
	else if (t < 0.92) col = mix(c6, c7, (t - 0.80) / 0.12);
	else col = mix(c7, c0, (t - 0.92) / 0.08);
	float px = 1.0 / max(1.0, groesse.x) * 2.0;
	float aussen = 1.0 - smoothstep(R - 0.8, R, r);
	float innen = smoothstep(R - dicke - 0.8, R - dicke, r);
	float ring = aussen * innen;
	// feine dunkle Außenkante (box-shadow 0 0 0 1px)
	float kante = smoothstep(R - 1.6, R - 0.8, r);
	// dunkle Linie knapp innerhalb des Rings
	float lr = R - linie_abstand;
	float li = (1.0 - smoothstep(innenlinie * 0.5, innenlinie * 0.5 + 0.8, abs(r - lr))) * 0.9;
	vec3 mixc = mix(col, vec3(0.157, 0.102, 0.031), li);
	mixc = mix(mixc, vec3(0.05, 0.03, 0.01), kante * 0.8);
	COLOR = vec4(mixc, ring);
}
