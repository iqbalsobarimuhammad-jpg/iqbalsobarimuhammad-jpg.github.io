shader_type spatial;
#include "umum.gdshaderinc"
// kulit tokoh: lukisan warna dan pori, cahaya sedikit tembus supaya lembut
uniform sampler2D tex_w : source_color, filter_linear_mipmap_anisotropic;
uniform sampler2D tex_n : hint_normal, filter_linear_mipmap;
instance uniform vec4 w_kulit : instance_index(0) = vec4(1.);   // pengali warna kulit
instance uniform vec4 w_rambut : instance_index(8) = vec4(.012, .009, .008, 0.);
varying vec3 wp; varying vec3 wn;
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.)).xyz; wn = normalize(mat3(MODEL_MATRIX) * NORMAL); }
void fragment() {
	vec3 c = texture(tex_w, UV).rgb; float bibir = smoothstep(2.35, 2.9, c.r / max(c.g, .001)) * smoothstep(.10, .2, c.r); vec3 k = mix(c * w_kulit.rgb, c * mix(vec3(1.), w_kulit.rgb, .55), bibir); c = mix(k, mix(w_rambut.rgb * .85, vec3(.17, .165, .155), w_rambut.a * .8), smoothstep(.055, .02, c.r)); float ao = COLOR.r;
	ALBEDO = c * mix(vec3(.55, .42, .38), vec3(1.), ao); NORMAL_MAP = texture(tex_n, UV).rgb; NORMAL_MAP_DEPTH = 1.; float tp = pow(1. - clamp(dot(NORMAL, VIEW), 0., 1.), 3.);
	ROUGHNESS = mix(.56, .36, bibir) + .1 * tp; SPECULAR = .42 * ao * smoothstep(.02, .14, c.r); BACKLIGHT = c * vec3(.16, .05, .03) * ao;
	EMISSION = ALBEDO * (cahaya_kota(wp, wn) * malam + cahaya_ruang(wp, wn));
}
