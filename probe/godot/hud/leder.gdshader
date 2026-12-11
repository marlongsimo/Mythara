shader_type canvas_item;
// Leder-Fenster des Live-Spiels (body.leder in index.html): Leder, Randringe, gestrichelte Naht. Besitzer: HUD.
uniform sampler2D leder : repeat_enable, filter_linear;
uniform vec2 groesse = vec2(300.0, 300.0);
uniform float radius = 14.0;
uniform float rand_aussen = 7.0;      // Ringe außerhalb (2 + 3 + 2)
uniform float naht_abstand = 6.0;
uniform bool kreis = false;
uniform float fuell_alpha = 1.0;      // < 1: durchscheinender Grund statt Leder (Chat)
uniform vec3 fuell_farbe = vec3(0.157, 0.094, 0.047);
uniform vec4 ring_farbe2 = vec4(0.290, 0.184, 0.094, 1.0);

float sd_box(vec2 p, vec2 half, float r) {
	vec2 q = abs(p) - half + vec2(r);
	return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void fragment() {
	vec2 p = UV * groesse;
	vec2 mitte = groesse * 0.5;
	vec2 half = mitte - vec2(rand_aussen);
	float r = kreis ? min(half.x, half.y) : radius;
	float d = sd_box(p - mitte, half, r);
	vec4 c = vec4(0.0);
	vec3 rand_f = vec3(0.110, 0.071, 0.039);
	vec3 braun = ring_farbe2.rgb;
	if (d < 0.0) {
		vec3 t = texture(leder, p / 150.0).rgb;
		float v = clamp(p.y / groesse.y, 0.0, 1.0);
		t = t * mix(0.88, 0.60, v);
		// Lichtkante oben innen
		t += vec3(1.0, 0.86, 0.63) * 0.20 * (1.0 - smoothstep(0.0, 3.0, -d)) * (1.0 - v);
		// Kante 1px
		t = mix(t, rand_f, smoothstep(-1.5, -0.5, d));
		// gestrichelte Naht
		float dn = abs(d + naht_abstand);
		vec2 q = p - mitte;
		float lauf = (abs(q.x) / half.x > abs(q.y) / half.y) ? p.y : p.x;
		float strich = step(0.5, fract(lauf / 9.0));
		float naht = (1.0 - smoothstep(0.6, 1.3, dn)) * strich;
		t = mix(t, vec3(0.925, 0.816, 0.557), naht * 0.85);
		if (fuell_alpha < 1.0) { c = vec4(mix(fuell_farbe, t, naht * 0.85 + 0.0), mix(fuell_alpha, 0.95, naht * 0.85)); } else { c = vec4(t, 1.0); }
	} else {
		
		float a2 = 1.0 - smoothstep(4.5, 5.5, d);
		float a3 = 1.0 - smoothstep(6.5, 7.5, d);
		vec3 col = rand_f;
		float al = a3;
		if (d > 2.0) { col = braun; al = a2; }
		if (d > 5.0) { col = rand_f; al = a3; }
		if (d <= 2.0) { col = rand_f; al = 1.0; }
		c = vec4(col, al);
		// weicher Schatten
		float sh = (1.0 - smoothstep(7.0, 14.0, d)) * 0.35 * step(7.0, d) * (fuell_alpha < 1.0 ? 0.4 : 1.0);
		c = mix(vec4(0.0, 0.0, 0.0, sh), c, c.a);
	}
	COLOR = c;
}
