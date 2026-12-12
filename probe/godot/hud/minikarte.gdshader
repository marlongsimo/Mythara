shader_type canvas_item;
// Kreisrunde Maske für die Minikarte (Mittelpunkt/Radius in Bildschirmpixeln, damit gedrehte Zeichnung die Maske nicht mitdreht).
uniform vec2 mitte_px = vec2(0.0);
uniform float radius_px = 80.0;
void fragment() {
	float d = distance(FRAGCOORD.xy, mitte_px);
	COLOR.a *= 1.0 - smoothstep(radius_px - 1.0, radius_px, d);
	// innere Randabdunklung (index.html .rund::after: inset 0 0 22px rgba(0,0,0,.85)), 22 von 78 Einheiten Radius
	float v = smoothstep(radius_px * 0.64, radius_px, d);
	COLOR.rgb *= 1.0 - 0.85 * v * v;
}
