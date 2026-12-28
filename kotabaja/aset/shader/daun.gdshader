shader_type spatial;
render_mode cull_disabled, diffuse_lambert, specular_disabled;
#include "umum.gdshaderinc"
uniform sampler2D t_warna : source_color, filter_linear_mipmap;
varying vec3 wp; varying vec3 wn;
void vertex() {
	vec3 w = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	float a = COLOR.a * (sin(TIME * 1.3 + w.x * 0.4 + w.z * 0.3) * 0.10 + sin(TIME * 3.7 + w.x * 1.9 + w.y) * 0.035);
	VERTEX += vec3(a, a * 0.3, a * 0.6);
	wp = w; wn = normalize(mat3(MODEL_MATRIX) * NORMAL);
}
void fragment() {
	vec4 t = texture(t_warna, UV);
	float mip = max(0.0, log2(max(length(dFdx(UV * 1024.0)), length(dFdy(UV * 1024.0)))));
	ALPHA = t.a * (1.0 + mip * 0.28); ALPHA_SCISSOR_THRESHOLD = 0.42;
	vec3 c = t.rgb * COLOR.r * vec3(0.95, 1.12, 0.82) * 1.15;
	ALBEDO = c; ROUGHNESS = 0.8;
	NORMAL = normalize((VIEW_MATRIX * vec4(wn, 0.0)).xyz);
	BACKLIGHT = c * 0.45;
	EMISSION = c * cahaya_kota(wp, vec3(0.0, 0.6, 0.0)) * malam * 0.9;
}
