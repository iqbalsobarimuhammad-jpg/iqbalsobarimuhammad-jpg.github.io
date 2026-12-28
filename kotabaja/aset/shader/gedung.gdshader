shader_type spatial;
render_mode diffuse_lambert, specular_schlick_ggx;
#include "umum.gdshaderinc"
uniform sampler2D t_warna : source_color, filter_linear_mipmap_anisotropic;
uniform sampler2D t_nyala : source_color, filter_linear_mipmap;
uniform float kuat = 1.0;
uniform float ambang = 0.35;
uniform float kaca = 1.0;
uniform bool detail = true;
varying vec3 wp; varying vec3 wn;
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; wn = NORMAL; }
void fragment() {
	vec3 t = texture(t_warna, UV).rgb;
	vec3 c = t * COLOR.rgb;
	float bawah = smoothstep(2.4, 0.0, wp.y);
	if (detail) { float n = texture(derau, vec2(wp.x + wp.z, wp.y) * 0.05).g; c *= 0.80 + 0.30 * n - 0.12 * bawah * n; }
	float k = kaca * smoothstep(0.004, 0.03, t.b - t.r) * step(dot(t, vec3(0.33)), 0.16);
	ALBEDO = c;
	ROUGHNESS = mix(0.88, 0.08, k);
	SPECULAR = mix(0.35, 0.7, k);
	vec3 e = texture(t_nyala, UV).rgb;
	EMISSION = c * cahaya_kota(wp, wn) * malam + e * malam * kuat * step(ambang, COLOR.a) * (0.6 + 0.6 * COLOR.a);
}
