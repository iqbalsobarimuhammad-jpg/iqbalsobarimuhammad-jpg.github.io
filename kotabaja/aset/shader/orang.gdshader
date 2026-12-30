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
instance uniform vec4 w_rambut = vec4(0., 0., 0., 0.);
instance uniform float motif = 0.;   // 0 polos, 1 garis, 2 flanel, 3 batik, 4 jaket ojek, 5 garis dada
instance uniform float cukur = 0.;   // 0 asli, .5 kulit kepala berambut, 1 botak
instance uniform vec4 w_kulit = vec4(0., 0., 0., 0.);   // 0 = kulit asli
instance uniform vec4 kulit0 = vec4(.533, .240, .167, 1.);   // kulit rata-rata dasar ini
instance uniform float kilap = .012;   // terang rata-rata rambut bawaan
instance uniform float jenggot = 0.;   // 1 = kumis dan jenggot diatur (COLOR.b), bawaannya dibersihkan
instance uniform float lengan = 0.;   // 1 = manset sampai pergelangan
varying vec3 wp; varying vec3 wn; varying vec4 tanda;   // tanda: r kulit, g daerah jenggot, b rambut di atas baju, a lengan
void vertex() { tanda = CUSTOM0; wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; wn = normalize(mat3(MODEL_MATRIX) * NORMAL); }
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
	vec3 c = texture(tex_w, UV).rgb; vec3 k = texture(tex_k, UV).rgb; if (kulit0.a > .5) k.gb = smoothstep(.06, .45, k.gb); k.gb *= 1. - smoothstep(1.50, 1.515, UV2.y); float l = dot(c, vec3(.2126, .7152, .0722)); vec3 b = w_baju.rgb; float kasar = k.r;
	if (motif > .5) b = pola(b, w_dua.rgb, UV2);
	c = mix(c, b * min(l / terang.x, 2.2), k.g * w_baju.a); c = mix(c, w_celana.rgb * min(l / terang.y, 2.6), k.b * w_celana.a);
	float r = kulit0.a > .5 ? step(.75, COLOR.r) : COLOR.r * (1. - smoothstep(.06, .20, l)); float halus = 0.; vec3 kulit = kulit0.rgb;
	if (jenggot > .5) { float gelap = smoothstep(.72, .30, l / dot(kulit, vec3(.2126, .7152, .0722))); c = mix(c, kulit * vec3(.86, .84, .84), tanda.g * gelap * .92); }
	if (w_rambut.a > .001 && cukur < .001) c = mix(c, w_rambut.rgb * (.30 + min(l / kilap, 3.) * .34), r * w_rambut.a);
	float t1 = texture(derau, UV * 34.).g;
	if (cukur > .001) {
		float bawah = smoothstep(.08, .34, tanda.b); vec3 hitam = max(w_rambut.rgb * w_rambut.a, vec3(.012)); float lama = kulit0.a > .5 ? max(step(.75, COLOR.r), min(COLOR.r * 2., 1.) * (1. - smoothstep(.15, .30, l))) : min(COLOR.r * 1.6, 1.) * (1. - smoothstep(.12, .28, l));
		c = mix(c, kulit * (.86 + .14 * t1), lama); c = mix(c, b * .82, bawah); vec3 cepak = mix(kulit * .10, hitam, smoothstep(.5, .3, cukur) * .25 + .72) * (.65 + .7 * t1);
		c = mix(c, cepak, COLOR.g * (1. - smoothstep(.6, 1., cukur)) * (1. - bawah)); halus = max(lama, COLOR.g); kasar = mix(kasar, mix(.75, .42, smoothstep(.6, 1., cukur)), halus);
	}
	if (tanda.r > .5 && UV2.y > 1.57) c = mix(c, vec3(.020, .011, .007) * (.6 + l * 6.), smoothstep(.0, .02, c.b - c.r) * smoothstep(.5, .3, l));   // mata biru jadi cokelat tua
	if (w_kulit.a > .5) { float jenuh = (c.r - c.b) / max(c.r, .001); float s = tanda.r * (1. - max(k.g, k.b)) * smoothstep(.08, .24, jenuh) * step(c.g, c.r) * (1. - COLOR.g * step(.001, cukur) * (1. - smoothstep(.6, 1., cukur))); vec3 w = w_kulit.rgb; float lk = dot(kulit, vec3(.2126, .7152, .0722)); c = mix(c, mix(c * w / kulit, w * min(dot(c, vec3(.2126, .7152, .0722)) / lk, 1.7), .55), s); }
	if (jenggot > .5 && COLOR.b > .01) { float g2 = texture(derau, UV * vec2(90., 26.)).g; float a = smoothstep(1. - COLOR.b * 1.05, 1.25 - COLOR.b * .75, g2 * .55 + .35 + COLOR.b * .25); c = mix(c, max(w_rambut.rgb * w_rambut.a, vec3(.014)) * (.6 + .8 * g2), a * min(COLOR.b * 1.5, .86)); kasar = mix(kasar, .8, a); }
	if (lengan > .5) { float k2 = tanda.a * (1. - k.g) * (1. - k.b); c = mix(c, (w_baju.a > .5 ? b : vec3(.55, .50, .46)) * (.75 + .5 * dot(c, vec3(.6))), k2); kasar = mix(kasar, .9, k2); }
	ALBEDO = c; ROUGHNESS = kasar; SPECULAR = .4; NORMAL_MAP = mix(texture(tex_n, UV).rgb, vec3(.5, .5, 1.), halus);
	EMISSION = c * (cahaya_kota(wp, wn) * malam + cahaya_ruang(wp, wn));
}
