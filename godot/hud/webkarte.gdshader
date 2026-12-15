shader_type canvas_item;
// Minikarte der WebView-Fassung: Draufsicht kreisrund ausschneiden (wie #ez-kartenrahmen .rund im Original)
void fragment() {
	vec2 d = UV - vec2(0.5);
	float r = length(d);
	vec4 c = texture(TEXTURE, UV);
	float kante = fwidth(r) * 1.2;
	c.a *= 1.0 - smoothstep(0.5 - kante, 0.5, r);
	COLOR = c;
}
