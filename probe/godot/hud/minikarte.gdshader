shader_type canvas_item;
// Kreisrunde Maske für die Minikarte. Einheitenfrei: Mittelpunkt als Anteil des Bildschirms (SCREEN_UV), Radius in logischen Viewport-Einheiten.
// Hängt nicht von Pixelgrößen ab (Retina, Stretch, Sicherheitsrand); ist die Lage unplausibel, setzt das Skript einen riesigen Radius = keine Maske.
uniform vec2 mitte_uv = vec2(0.5);
uniform vec2 ansicht = vec2(1.0);
uniform float radius_l = 80.0;
void fragment() {
	float d = length((SCREEN_UV - mitte_uv) * ansicht);
	COLOR.a *= 1.0 - smoothstep(radius_l - 1.0, radius_l, d);
	// innere Randabdunklung (index.html .rund::after: inset 0 0 22px rgba(0,0,0,.85)), 22 von 78 Einheiten Radius
	float v = smoothstep(radius_l * 0.64, radius_l, d);
	COLOR.rgb *= 1.0 - 0.85 * v * v;
}
