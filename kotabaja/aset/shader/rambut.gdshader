shader_type spatial;
render_mode cull_disabled;
#include "umum.gdshaderinc"
// rambut helai: pita-pita tipis dengan lubang di sela helainya; ujung yang panjang ikut arah bumi
uniform sampler2D helai : filter_linear_mipmap_anisotropic; // r terang helai, a isi
instance uniform vec4 warna = vec4(.010, .0085, .008, 1.);
instance uniform vec3 gantung = vec3(0.); // selisih arah bumi dari tegak, dalam ruang kepala
varying vec3 wp; varying vec3 wn;
void vertex() {
	float d = max(1.525 - VERTEX.y, 0.); VERTEX += gantung * d * smoothstep(0., .10, d);
	wp = (MODEL_MATRIX * vec4(VERTEX, 1.)).xyz; wn = normalize(mat3(MODEL_MATRIX) * NORMAL);
}
void fragment() {
	vec4 t = texture(helai, UV); float a = t.a * 1.25 * smoothstep(1.02, .72, COLOR.g + (t.r - .5) * .5);
	if (a < .42) discard;
	vec3 c = warna.rgb * mix(.55, 1.9, t.r) * mix(.72, 1.28, COLOR.r) * mix(.35, 1., COLOR.b); ALBEDO = c + vec3(.004) * t.r;
	NORMAL = normalize((VIEW_MATRIX * vec4(wn, 0.)).xyz); ROUGHNESS = .52; SPECULAR = .32 * t.r + .10;
	EMISSION = c * (cahaya_kota(wp, wn) * malam + cahaya_ruang(wp, wn));
}
