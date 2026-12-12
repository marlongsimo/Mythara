shader_type canvas_item;
// Leder-Fenster des Live-Spiels (body.leder in index.html): Leder, Randringe, gestrichelte Naht. Besitzer: HUD.
uniform sampler2D leder : repeat_enable, filter_linear;
uniform vec2 groesse = vec2(300.0, 300.0);
uniform float radius = 14.0;
uniform float rand_aussen = 7.0;      // Ringe außerhalb (2 + 3 + 2)
uniform float naht_abstand = 6.0;
uniform bool kreis = false;
uniform float kante = 1.5;            // dunkle Innenkante (CSS border) in px; Fenster: 2.7
uniform float naht_periode = 9.0;     // Strichabstand der Naht; Fenster: 10
uniform float naht_phase = 4.5;       // Versatz des Strichmusters ab Fensterkante
uniform float naht_dauer = 0.5;       // Anteil „Strich“ je Periode; Fenster: 0.55
uniform float schatten = 0.35;
uniform float ring1 = 2.0;            // Ringe außen: dunkel bis ring1, braun bis ring2, dunkel bis ring3 (Fenster 2/5/7, Rundknopf 2/4/4)
uniform float ring2 = 5.0;
uniform float ring3 = 7.0;
uniform float naht_staerke = 0.85;    // Deckkraft der Naht auf Leder (Fenster 1.0)
uniform float naht_alpha = 0.8;       // nur mit durchscheinendem Grund (Chat: 0.6)
uniform float fuell_alpha = 1.0;      // < 1: durchscheinender Grund statt Leder (Chat)
uniform vec3 fuell_farbe = vec3(0.157, 0.094, 0.047);
uniform bool knopf = false;          // Rundknopf: Kachel 120 px, nur unten innen abgedunkelt (inset 0 -4px 6px rgba(0,0,0,.45)), oben Lichtkante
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
		vec3 t = texture(leder, p / (knopf ? 120.0 : 150.0)).rgb;
		float v = clamp(p.y / groesse.y, 0.0, 1.0);
		if (knopf) {
			float unten = (mitte.y + half.y) - p.y;   // Abstand zum unteren Rand des Knopfes
			t = t * (1.0 - 0.45 * (1.0 - smoothstep(0.0, 6.0, unten)) - 0.12 * v);
		} else {
			t = t * mix(0.88, 0.60, v);
		}
		// Lichtkante oben innen
		t += vec3(1.0, 0.86, 0.63) * 0.20 * (1.0 - smoothstep(0.0, 3.0, -d)) * (1.0 - v);
		// Kante 1px
		t = mix(t, rand_f, smoothstep(-kante, -kante + 1.0, d));
		// gestrichelte Naht
		float dn = abs(d + naht_abstand);
		vec2 q = p - mitte;
		float lauf = (abs(q.x) / half.x > abs(q.y) / half.y) ? p.y : p.x;
		if (kreis) { lauf = atan(q.y, q.x) * max(half.x - naht_abstand, 1.0); }
		float strich = step(fract((lauf - naht_phase) / naht_periode), naht_dauer);
		float naht = (1.0 - smoothstep(0.6, 1.3, dn)) * strich;
		t = mix(t, vec3(0.925, 0.816, 0.557), naht * naht_staerke);
		if (fuell_alpha < 1.0) { c = vec4(mix(fuell_farbe, vec3(0.925, 0.816, 0.557), naht), mix(fuell_alpha, naht_alpha, naht)); } else { c = vec4(t, 1.0); }
	} else {
		
		float a2 = 1.0 - smoothstep(ring2 - 0.5, ring2 + 0.5, d);
		float a3 = 1.0 - smoothstep(ring3 - 0.5, ring3 + 0.5, d);
		vec3 col = rand_f;
		float al = a3;
		if (d > ring1) { col = braun; al = a2; }
		if (d > ring2 && ring3 > ring2 + 0.1) { col = rand_f; al = a3; }
		if (d <= ring1) { col = rand_f; al = 1.0; }
		c = vec4(col, al);
		// weicher Schatten
		float sh = (1.0 - smoothstep(ring3, ring3 + 7.0, d)) * schatten * step(ring3, d) * (fuell_alpha < 1.0 ? 0.4 : 1.0);
		c = mix(vec4(0.0, 0.0, 0.0, sh), c, c.a);
	}
	COLOR = c;
}
