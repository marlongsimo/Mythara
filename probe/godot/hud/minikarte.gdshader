shader_type canvas_item;
// Kreisrunde Maske für die Minikarte: alles außerhalb des Radius wird verworfen.
uniform vec2 mitte = vec2(80.0, 80.0);
uniform float radius = 80.0;
varying vec2 lp;
void vertex() { lp = VERTEX; }
void fragment() {
	float d = distance(lp, mitte);
	COLOR.a *= 1.0 - smoothstep(radius - 1.0, radius, d);
}
