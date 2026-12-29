shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled, shadows_disabled;
#include "umum.gdshaderinc"
varying vec3 wp;
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	float f = pow(1.0 - abs(dot(normalize(NORMAL), normalize(VIEW))), 3.0); float g = smoothstep(0.86, 1.0, sin((wp.x + wp.z) * 0.9 + wp.y * 1.4)) * 0.10; // kilap miring khas kaca
	ALBEDO = mix(vec3(0.62, 0.74, 0.76), vec3(0.30, 0.34, 0.38), malam); ALPHA = 0.10 + f * 0.42 + g;
}
