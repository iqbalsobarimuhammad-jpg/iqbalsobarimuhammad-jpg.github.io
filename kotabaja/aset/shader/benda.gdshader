shader_type spatial;
render_mode diffuse_lambert, specular_schlick_ggx, cull_back;
#include "umum.gdshaderinc"
uniform sampler2D t_warna : source_color, repeat_enable, filter_linear_mipmap, hint_default_white;
uniform vec3 warna : source_color = vec3(1.0);
uniform float skala = 1.0;
uniform float kasar = 0.8;
uniform float metal = 0.0;
uniform float kotor = 0.0;
uniform float kena_basah = 0.0;
varying vec3 wp; varying vec3 wn;
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; wn = normalize(mat3(MODEL_MATRIX) * NORMAL); }
void fragment() {
	vec3 c = texture(t_warna, UV * skala).rgb * warna * COLOR.rgb;
	c *= 1.0 - kotor * texture(derau, vec2(wp.x + wp.z, wp.y + wp.z) * 0.11).g;
	float b = basah * kena_basah;
	ALBEDO = c * mix(1.0, 0.6, b); METALLIC = metal; ROUGHNESS = mix(kasar, 0.22, b);
	EMISSION = ALBEDO * cahaya_kota(wp, wn) * malam;
}
