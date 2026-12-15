// Segeltuch: im Wind gebläht, flattert, schmutzig, von hinten durchscheinend.
shader_type spatial;
render_mode cull_disabled;

uniform float zeit = 0.0;
uniform float bauch = 1.2;
uniform float flattern = 0.25;
uniform vec3 tuch : source_color = vec3(0.36, 0.33, 0.27);

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float rauschen(vec2 p) {
	vec2 i = floor(p), f = fract(p);
	vec2 u = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}

void vertex() {
	float b = sin(UV.x * 3.14159) * sin(UV.y * 3.14159 * 0.9 + 0.2);
	float f = sin(UV.x * 9.0 + zeit * 7.0 + UV.y * 3.0) * UV.y * flattern;
	VERTEX += NORMAL * (b * bauch + f);
}

void fragment() {
	float n = rauschen(UV * vec2(6.0, 14.0)) * 0.5 + rauschen(UV * 40.0) * 0.25;
	float naht = smoothstep(0.92, 1.0, fract(UV.x * 6.0)) * 0.25;
	float rand = smoothstep(0.85, 1.0, UV.y) * 0.3;
	ALBEDO = tuch * (0.75 + n * 0.4 - naht - rand);
	ROUGHNESS = 0.95;
	BACKLIGHT = vec3(0.35, 0.33, 0.28);
}
