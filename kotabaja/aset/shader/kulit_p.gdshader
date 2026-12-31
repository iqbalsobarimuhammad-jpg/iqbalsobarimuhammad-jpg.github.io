shader_type spatial;
#include "umum.gdshaderinc"
// kulit tokoh utama: seperti kulit tokoh lain, tapi kulit kepala, kumis, dan jenggot dilukis menurut pilihan, dan kulit di balik baju disembunyikan
uniform sampler2D tex_w : source_color, filter_linear_mipmap_anisotropic;
uniform sampler2D tex_n : hint_normal, filter_linear_mipmap;
uniform sampler2D tex_a : filter_linear_mipmap;   // r kulit kepala berambut, g kumis, b brewok, a derau
uniform sampler2D tex_c : filter_linear_mipmap;   // r jenggot dagu, g sisi mulut
instance uniform vec4 w_kulit : instance_index(0) = vec4(1.);
instance uniform vec4 w_rambut : instance_index(8) = vec4(.012, .009, .008, 0.);
instance uniform vec4 bulu : instance_index(9) = vec4(0.);   // kumis, dagu, sisi, brewok
instance uniform vec4 kepala : instance_index(10) = vec4(1., 1., 6.9, 7.7);   // padat di atas, padat di bawah, batas pudar (dm)
instance uniform vec4 setelan : instance_index(11) = vec4(-1.);   // x baju ke berapa, y kerudung
varying vec3 wp; varying vec3 wn; varying float tutup;
float bit(float n, float b) { return b < -.5 ? 0. : mod(floor(n / exp2(b)), 2.); }
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.)).xyz; wn = normalize(mat3(MODEL_MATRIX) * NORMAL); float n = floor(COLOR.g * 255. + .5); tutup = max(bit(n, setelan.x), bit(n, 6.) * step(.5, setelan.y)); }
void fragment() {
	if (tutup > .97) discard;
	vec3 c = texture(tex_w, UV).rgb; float bibir = smoothstep(2.35, 2.9, c.r / max(c.g, .001)) * smoothstep(.10, .2, c.r); vec3 k = mix(c * w_kulit.rgb, c * mix(vec3(1.), w_kulit.rgb, .55), bibir); vec3 rb = mix(w_rambut.rgb * .85, vec3(.17, .165, .155), w_rambut.a * .8); c = mix(k, rb, smoothstep(.055, .02, c.r));
	vec4 a = texture(tex_a, UV); vec2 j = texture(tex_c, UV).rg; float y = ((1. - UV.y) - .115) / .885 * 3.25 + 5.35; float w = a.r * mix(kepala.y, kepala.x, smoothstep(kepala.z, kepala.w, y)); w = max(w, max(max(a.g * bulu.x, j.r * bulu.y), max(j.g * bulu.z, a.b * bulu.w)));
	float s = clamp((a.a - (.92 - w * 1.18)) * 5., 0., 1.) * clamp(w * 2.2, 0., 1.); s = max(clamp(s * .30 + w * .85, 0., .97) * step(.01, w), smoothstep(.55, .85, w)); c = mix(c, rb, s);
	float ao = COLOR.r; ALBEDO = c * mix(vec3(.55, .42, .38), vec3(1.), ao); NORMAL_MAP = texture(tex_n, UV).rgb; NORMAL_MAP_DEPTH = 1.; float tp = pow(1. - clamp(dot(NORMAL, VIEW), 0., 1.), 3.);
	ROUGHNESS = mix(.56, .36, bibir) + .1 * tp + .15 * s; SPECULAR = .42 * ao * smoothstep(.02, .14, c.r) * (1. - .8 * s); BACKLIGHT = c * vec3(.16, .05, .03) * ao;
	EMISSION = ALBEDO * (cahaya_kota(wp, wn) * malam + cahaya_ruang(wp, wn));
}
