shader_type spatial;
render_mode diffuse_lambert, specular_schlick_ggx, depth_draw_never;
#include "umum.gdshaderinc"
varying vec3 wp;
void vertex() { wp = VERTEX; }
void fragment() {
	float n = texture(derau, wp.xz * 0.09).b * 0.5 + texture(derau, wp.xz * 0.35).b * 0.5;
	ALBEDO = COLOR.rgb * 0.72 * mix(1.0, 0.7, basah); ROUGHNESS = mix(0.75, 0.2, basah);
	ALPHA = smoothstep(0.24, 0.46, n) * 0.92;
	EMISSION = ALBEDO * cahaya_kota(wp, vec3(0.0, 1.0, 0.0)) * malam;
}
