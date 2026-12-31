shader_type spatial;
render_mode cull_disabled;
#include "umum.gdshaderinc"
// rambut helai: pita-pita tipis dengan lubang di sela helainya; ujung yang panjang ikut arah bumi
uniform sampler2D helai : filter_linear_mipmap_anisotropic; // r terang helai, a isi
instance uniform vec4 warna = vec4(.010, .0085, .008, 1.);
instance uniform vec3 gantung = vec3(0.); // selisih arah bumi dari tegak, dalam ruang kepala
instance uniform vec3 ayun = vec3(0.); // simpangan ujung rambut yang mengayun, dalam ruang kepala (Wajah)
varying vec3 wp; varying vec3 wn; varying vec3 lp;
void vertex() {
	float d = max(1.525 - VERTEX.y, 0.); VERTEX += gantung * d * smoothstep(0., .10, d); VERTEX += ayun * UV2.x; VERTEX.y += dot(ayun, ayun) * 1.8 * UV2.x;
	lp = VERTEX; wp = (MODEL_MATRIX * vec4(VERTEX, 1.)).xyz; wn = normalize(mat3(MODEL_MATRIX) * NORMAL);
}
void fragment() {
	vec4 t = texture(helai, UV); float a = t.a * 1.25 * smoothstep(1.02, .72, COLOR.g + (t.r - .5) * .5);
	if (COLOR.a < .5) a = 1.;
	if (a < .42) discard;
	vec3 c = warna.rgb * mix(.55, 1.9, t.r) * mix(.72, 1.28, COLOR.r) * mix(.35, 1., COLOR.b); ALBEDO = c + vec3(.004) * t.r;
	NORMAL = normalize((VIEW_MATRIX * vec4(wn, 0.)).xyz); ROUGHNESS = .52; SPECULAR = .32 * t.r + .10;
	if (COLOR.a < .5) { c = vec3(.085, .018, .010) * (1. + 1.6 * smoothstep(.35, .75, sin(lp.x * 210. + lp.y * 330.) * sin(lp.y * 270. - lp.z * 190.))); ALBEDO = c; ROUGHNESS = .25; SPECULAR = .5; }
	EMISSION = c * (cahaya_kota(wp, wn) * malam + cahaya_ruang(wp, wn));
}
