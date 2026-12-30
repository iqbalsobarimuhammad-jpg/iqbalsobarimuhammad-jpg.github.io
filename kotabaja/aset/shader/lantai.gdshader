shader_type spatial;
render_mode diffuse_lambert, specular_schlick_ggx;
#include "umum.gdshaderinc"
uniform sampler2DArray t_warna : source_color, repeat_enable, filter_linear_mipmap_anisotropic;
uniform sampler2DArray t_normal : hint_normal, repeat_enable, filter_linear_mipmap;
// urutan lapis: aspal, aspal tambal, trotoar, paving, plaza, tanah, rumput, pasir. isi: warna, kasar / serap air, noda, kuat normal
const vec4 W[8] = vec4[](vec4(0.62, 0.62, 0.65, 0.92), vec4(0.80, 0.79, 0.77, 0.95), vec4(0.86, 0.83, 0.77, 0.85), vec4(0.70, 0.67, 0.62, 0.90), vec4(0.92, 0.90, 0.86, 0.55), vec4(0.78, 0.72, 0.66, 1.0), vec4(0.62, 0.86, 0.40, 1.0), vec4(1.0, 0.95, 0.84, 1.0));
const vec3 Q[8] = vec3[](vec3(1.0, 0.5, 0.8), vec3(0.8, 0.5, 1.0), vec3(0.45, 0.35, 1.0), vec3(0.6, 0.55, 1.0), vec3(0.55, 0.3, 0.15), vec3(0.6, 0.45, 1.0), vec3(0.15, 0.5, 1.0), vec3(0.2, 0.18, 1.0));
varying vec3 wp; varying vec3 wn; varying flat int lp;
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; wn = NORMAL; lp = int(COLOR.a * 16.0 + 0.5); TANGENT = vec3(1.0, 0.0, 0.0); BINORMAL = vec3(0.0, 0.0, -1.0); }
void fragment() {
	vec4 w = W[lp]; vec3 q = Q[lp];
	vec3 c = texture(t_warna, vec3(UV, float(lp))).rgb;
	vec3 d = texture(derau, wp.xz * 0.021).rgb;
	float d2 = texture(derau, wp.zx * 0.0063 + 0.3).g;
	c *= w.rgb * COLOR.rgb * (1.0 - q.y * 0.5 + q.y * (d.g * 0.6 + d2 * 0.4));
	float g = smoothstep(0.50, 0.62, d.r * 0.62 + d2 * 0.38 + d.b * 0.05) * basah * q.x;
	float b = basah * (0.55 + 0.45 * q.x);
	c *= mix(1.0, 0.50, b) * mix(1.0, 0.72, g);
	ALBEDO = c;
	ROUGHNESS = mix(mix(w.a, 0.34, b * q.x), 0.045, g);
	SPECULAR = mix(0.4, 0.6, b);
	NORMAL_MAP = texture(t_normal, vec3(UV, float(lp))).rgb;
	NORMAL_MAP_DEPTH = q.z * (1.0 - g) * mix(1.0, 0.5, b);
	EMISSION = c * cahaya_kota(wp, wn) * malam * mix(1.0, 1.25, b);
}
