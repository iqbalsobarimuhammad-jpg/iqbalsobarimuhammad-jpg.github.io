shader_type spatial;
render_mode diffuse_lambert, specular_schlick_ggx;
#include "umum.gdshaderinc"
uniform sampler2DArray t_warna : source_color, repeat_enable, filter_linear_mipmap;
// polos, kerb, genteng, seng warna, seng atap, seng karat, beton atap. isi: kasar, kotor, basah
const vec3 Q[7] = vec3[](vec3(0.75, 0.16, 0.2), vec3(0.6, 0.45, 0.7), vec3(0.85, 0.35, 0.5), vec3(0.55, 0.25, 0.6), vec3(0.5, 0.5, 0.6), vec3(0.8, 0.2, 0.5), vec3(0.85, 0.5, 0.8));
varying vec3 wp; varying vec3 wn; varying flat int lp;
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; wn = NORMAL; lp = int(COLOR.a * 16.0 + 0.5); }
void fragment() {
	vec3 q = Q[lp]; vec3 c = texture(t_warna, vec3(UV, float(lp))).rgb * COLOR.rgb;
	c *= 1.0 - q.y * texture(derau, vec2(wp.x + wp.y * 0.7, wp.z + wp.y) * 0.11).g;
	float b = basah * q.z;
	ALBEDO = c * mix(1.0, 0.6, b); ROUGHNESS = mix(q.x, 0.22, b);
	EMISSION = ALBEDO * cahaya_kota(wp, wn) * malam;
}
