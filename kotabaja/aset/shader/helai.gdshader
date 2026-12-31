shader_type spatial;
render_mode cull_disabled;
#include "umum.gdshaderinc"
// rambut tokoh: pita helai halus. COLOR: r beda warna antar helai, g letak sepanjang helai (akar 0, ujung 1), a 1 = rambut
uniform sampler2D helai : filter_linear_mipmap_anisotropic; // r terang, g isi
instance uniform vec4 w_rambut : instance_index(8) = vec4(.012, .009, .008, 0.);   // a = bagian uban
instance uniform vec4 ayun : instance_index(12) = vec4(0.);   // ujung rambut tertinggal gerak badan
instance uniform vec4 topi : instance_index(13) = vec4(0.);   // batas bawah topi di depan dan belakang (dm); rambut di atasnya tidak digambar
varying vec3 wp; varying vec3 wn; varying vec3 arah; varying float atas;
void vertex() { VERTEX += ayun.xyz * COLOR.b * COLOR.b; atas = topi.x < 1. ? -1. : UV2.x * 10. - mix(topi.y, topi.x, clamp((UV2.y * 10. + .9) / 2.3, 0., 1.)); wp = (MODEL_MATRIX * vec4(VERTEX, 1.)).xyz; wn = normalize(mat3(MODEL_MATRIX) * NORMAL); arah = (MODELVIEW_MATRIX * vec4(BINORMAL, 0.)).xyz; }
void fragment() {
	if (atas > 0.) discard;
	vec4 t = texture(helai, UV); float jauh = smoothstep(1.6, 6., length(VERTEX));   // dari jauh: lebih rata dan padat, tidak berbintik
	if (t.g * smoothstep(1.04, .70, COLOR.g + (t.r - .5) * .5) < mix(.34, .16, jauh)) discard;
	float beda = mix(COLOR.r, .5, jauh * .8); t.r = mix(t.r, .45, .25 + .6 * jauh); float ub = w_rambut.a * .35 + .65 * smoothstep(-.45, .45, beda * .8 + t.r * .2 - (1. - w_rambut.a)) * step(.001, w_rambut.a); vec3 dasar = mix(w_rambut.rgb, vec3(.27, .265, .255), ub); vec3 c = dasar * mix(.70, 1.45, t.r) * mix(.88, 1.12, beda) * mix(.45, 1., smoothstep(0., .35, COLOR.g));
	NORMAL = normalize((VIEW_MATRIX * vec4(wn, 0.)).xyz); ALBEDO = c; ROUGHNESS = .62; SPECULAR = .10 * t.r + .05; BACKLIGHT = c * .3;
	EMISSION = c * (cahaya_kota(wp, wn) * malam + cahaya_ruang(wp, wn));
}
