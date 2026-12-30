shader_type spatial;
#include "umum.gdshaderinc"
// orang hasil pindai: warna baju & celana bisa diganti tanpa menghapus lipatan kainnya; pemain juga bisa ganti motif dan rambut
uniform sampler2D tex_w : source_color, filter_linear_mipmap_anisotropic;
uniform sampler2D tex_n : hint_normal, filter_linear_mipmap;
uniform sampler2D tex_k : filter_linear_mipmap; // r kasar, g baju, b celana
uniform vec2 terang = vec2(.3, .1);
instance uniform vec4 w_baju : source_color = vec4(1., 1., 1., 0.);
instance uniform vec4 w_celana : source_color = vec4(1., 1., 1., 0.);
instance uniform vec4 w_dua : source_color = vec4(.02, .02, .02, 1.);   // warna kedua motif
instance uniform vec4 w_rambut : source_color = vec4(0., 0., 0., 0.);
instance uniform float motif = 0.;   // 0 polos, 1 garis, 2 flanel, 3 batik, 4 jaket ojek, 5 garis dada
instance uniform float cukur = 0.;   // 0 asli, .5 cepak, 1 botak
varying vec3 wp; varying vec3 wn;
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; wn = normalize(mat3(MODEL_MATRIX) * NORMAL); }
float lunak(float x, float w) { float f = fwidth(x) + .0001; float t = abs(fract(x) - .5) * 2.; return smoothstep(1. - w - f * 2., 1. - w + f * 2., t); }   // pita selebar w tiap satuan
vec3 pola(vec3 a, vec3 b, vec2 q) {
	float s = abs(q.x) > .22 ? abs(q.x) : q.y;   // lengan: garis melingkar juga
	if (motif < 1.5) return mix(a, b, lunak(s * 17., .42));
	if (motif < 2.5) { float g = lunak(q.x * 13., .45), h = lunak(q.y * 13., .45); vec3 c = mix(a, b, (g + h) * .42); c = mix(c, vec3(.80, .76, .66), max(lunak(q.x * 13. + .5, .06), lunak(q.y * 13. + .5, .06)) * .55); return c; }
	if (motif < 3.5) { vec2 r = mat2(vec2(.8, .6), vec2(-.6, .8)) * q * 15.; float d = lunak(r.x, .16); vec2 z = vec2(fract(r.x) - .5, fract(r.y * 1.25 + floor(r.x) * .5) - .5); float e = length(z * vec2(1.6, 1.)); float w = fwidth(r.y) * 2. + .02; float m = smoothstep(.36 + w, .36, e) - smoothstep(.24 + w, .24, e) + smoothstep(.10 + w, .10, e); return mix(a, b, clamp(max(d, m), 0., 1.)); }
	if (motif < 4.5) { float t = smoothstep(1.262, 1.268, q.y); vec3 c = mix(a, b, t); return mix(c, vec3(.78, .80, .80), smoothstep(1.236, 1.240, q.y) * (1. - smoothstep(1.258, 1.262, q.y)) * step(abs(q.x), .30)); }
	return mix(a, b, smoothstep(1.20, 1.204, q.y) * (1. - smoothstep(1.30, 1.304, q.y)));
}
void fragment() {
	vec3 c = texture(tex_w, UV).rgb; vec3 k = texture(tex_k, UV).rgb; float l = dot(c, vec3(.2126, .7152, .0722)); vec3 b = w_baju.rgb; float kasar = k.r;
	if (motif > .5) b = pola(b, w_dua.rgb, UV2);
	c = mix(c, b * min(l / terang.x, 2.2), k.g * w_baju.a); c = mix(c, w_celana.rgb * min(l / terang.y, 2.6), k.b * w_celana.a);
	float r = COLOR.r * (1. - smoothstep(.06, .20, l));
	if (w_rambut.a > .001) c = mix(c, w_rambut.rgb * (.55 + min(l / .012, 3.) * .42), r * w_rambut.a);
	if (cukur > .001) { vec3 kulit = vec3(.555, .255, .182); float t = texture(derau, UV * 34.).g; c = mix(c, mix(mix(kulit * .20, max(w_rambut.rgb * .8, vec3(.012)), .35 + .3 * w_rambut.a) * (.7 + .6 * t), kulit * (.86 + .14 * t), smoothstep(.55, 1., cukur)), COLOR.r * (1. - smoothstep(.10, .26, l)) * mix(.80, 1., cukur)); kasar = mix(kasar, .42, COLOR.r * smoothstep(.55, 1., cukur)); }
	ALBEDO = c; ROUGHNESS = kasar; SPECULAR = .4; NORMAL_MAP = mix(texture(tex_n, UV).rgb, vec3(.5, .5, 1.), COLOR.r * smoothstep(.0, .5, cukur));
	EMISSION = c * (cahaya_kota(wp, wn) * malam + cahaya_ruang(wp, wn));
}
