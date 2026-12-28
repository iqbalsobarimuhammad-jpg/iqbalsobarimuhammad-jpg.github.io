shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, cull_disabled, shadows_disabled, fog_disabled;
#include "umum.gdshaderinc"
// pantulan lampu memanjang di aspal basah
varying vec3 wp; varying vec4 w; varying float redup;
void vertex() {
	vec3 L = MODEL_MATRIX[3].xyz; vec3 K = CAMERA_POSITION_WORLD; float ch = max(K.y, 0.3);
	vec2 a = L.xz - K.xz; float j = length(a); vec2 d = a / max(j, 0.01); vec2 s = vec2(-d.y, d.x);
	float r = j * ch / (ch + L.y); float pj = 0.8 + r * 0.42; float lb = (0.16 + r * 0.011) * INSTANCE_CUSTOM.x;
	float maju = r + VERTEX.y * pj * (VERTEX.y > 0.0 ? 0.75 : 1.0);
	wp = vec3(K.x + d.x * maju + s.x * VERTEX.x * lb, 0.045, K.z + d.y * maju + s.y * VERTEX.x * lb);
	VERTEX = (inverse(MODEL_MATRIX) * vec4(wp, 1.0)).xyz; w = COLOR;
	redup = basah * malam * smoothstep(150.0, 60.0, j) * smoothstep(0.5, 3.0, r);
}
void fragment() {
	vec2 q = UV * 2.0 - 1.0; float a = exp(-q.x * q.x * 5.0) * pow(max(1.0 - abs(q.y), 0.0), 1.6);
	float n = texture(derau, wp.xz * 0.021).r * 0.62 + texture(derau, wp.zx * 0.0063 + 0.3).g * 0.38;
	float g = mix(0.30, 1.0, smoothstep(0.47, 0.60, n)) * (0.55 + 0.9 * texture(derau, wp.xz * 0.23 + 0.5).b);
	ALBEDO = w.rgb * a * g * redup * 1.15;
}
