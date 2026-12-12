shader_type canvas_item;
// Füllung der Werte-Röhren (index.html body.leder .ez-werte .bal .fuell): vertikal oben→unten, darüber ein waagrechter Lichtverlauf, abgerundet.
uniform vec2 groesse = vec2(20.0, 100.0);
uniform vec4 oben : source_color = vec4(0.91, 0.314, 0.235, 1.0);
uniform vec4 unten : source_color = vec4(0.541, 0.102, 0.071, 1.0);
uniform float radius = 7.0;
uniform float anteil = 1.0;     // Füllhöhe 0..1 (von unten)
void fragment() {
	vec2 p = UV * groesse;
	// Füllung nur im unteren Anteil
	float y0 = groesse.y * (1.0 - anteil);
	if (p.y < y0) { COLOR = vec4(0.0); }
	else {
		vec2 q = abs(p - groesse * 0.5) - (groesse * 0.5 - vec2(radius));
		float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
		float a = 1.0 - smoothstep(-0.7, 0.3, d);
		float v = clamp((p.y - y0) / max(1.0, groesse.y - y0), 0.0, 1.0);
		vec3 base = mix(oben.rgb, unten.rgb, v);
		float u = UV.x;
		float w = u < 0.38 ? mix(0.5, 0.0, u / 0.38) : mix(0.0, 0.0, 0.0);
		float s = u < 0.38 ? 0.0 : mix(0.0, 0.28, (u - 0.38) / 0.62);
		vec3 c = mix(base, vec3(1.0), w);
		c = mix(c, vec3(0.0), s);
		// innerer Lichtstreifen oben (inset 3px white .4)
		float top = 1.0 - smoothstep(0.0, 3.0, p.y - y0);
		c = mix(c, vec3(1.0), top * 0.4);
		// Glanz: left 18 %, width 22 %, top 4px
		float gx = step(0.18, u) * (1.0 - step(0.40, u));
		float gy = clamp(1.0 - (p.y - y0 - 4.0) / max(1.0, (groesse.y - y0) * 0.6), 0.0, 1.0);
		float gl = gx * gy * 0.38 * step(y0 + 4.0, p.y);
		c = mix(c, vec3(1.0), gl);
		COLOR = vec4(c, a);
	}
}
