shader_type spatial;
render_mode cull_disabled;
#include "umum.gdshaderinc"
// kerudung: kain polos berlipat lembut, bagian muka dibuka menurut letak saat tegak (UV2 = x, y; COLOR.r = depan)
instance uniform vec4 warna = vec4(.2, .05, .06, 1.);
varying vec3 wp; varying vec3 wn;
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.)).xyz; wn = normalize(mat3(MODEL_MATRIX) * NORMAL); }
void fragment() {
	vec2 q = vec2(UV2.x / .0590, (UV2.y - 1.5795) / .0815); float d = length(q); if (COLOR.r > .5 && d < 1.) discard;
	float t = texture(derau, UV * vec2(9., 14.)).g; float tepi = COLOR.r > .5 ? smoothstep(1.16, 1.0, d) : 0.; vec3 n = FRONT_FACING ? wn : -wn;
	ALBEDO = warna.rgb * (.86 + .24 * t) * mix(1., .72, tepi) * (FRONT_FACING ? 1. : .45); ROUGHNESS = .86; SPECULAR = .25;
	EMISSION = ALBEDO * (cahaya_kota(wp, n) * malam + cahaya_ruang(wp, n));
}
