shader_type spatial;
render_mode diffuse_lambert, specular_schlick_ggx, shadows_disabled;
#include "umum.gdshaderinc"
// dinding kaca gelap: uv = meter / 2
varying vec3 wp;
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	vec2 q = UV * vec2(1.0, 1.0); vec2 e = abs(fract(q) - 0.5); vec2 w = fwidth(q); float r = max(smoothstep(0.47 - w.x, 0.47, e.x), smoothstep(0.47 - w.y, 0.47, e.y)); float n = fract(sin(dot(floor(q), vec2(12.9, 78.2))) * 437.5);
	ALBEDO = mix(vec3(0.045, 0.085, 0.10) * (0.8 + 0.5 * n), vec3(0.55, 0.57, 0.58), r); ROUGHNESS = mix(0.06 + 0.05 * n, 0.5, r); SPECULAR = mix(0.9, 0.4, r);
	EMISSION = malam * (1.0 - r) * vec3(1.0, 0.86, 0.62) * (0.18 + 0.35 * step(0.45, n));
}
