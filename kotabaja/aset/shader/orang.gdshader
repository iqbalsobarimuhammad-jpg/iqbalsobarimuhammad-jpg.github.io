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
instance uniform vec4 ekspresi = vec4(0.);   // x kelopak menutup 0..1, y mulut terbuka 0..1
uniform vec4 mata_ = vec4(.0290, 1.6130, .0155, .0060);   // tengah x, y, setengah lebar, setengah tinggi celah mata (ruang baku)
uniform vec3 mulut_ = vec3(.024, 1.545, 1.545);   // sudut bibir x, garis bibir di tengah, di sudut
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
	float r = kulit0.a > .5 ? step(.75, COLOR.r) : COLOR.r * (1. - smoothstep(.06, .20, l)); float halus = 0., rongga = 0.; vec3 kulit = kulit0.rgb;
	if (jenggot > .5) { float gelap = smoothstep(.72, .30, l / dot(kulit, vec3(.2126, .7152, .0722))); c = mix(c, kulit * vec3(.86, .84, .84), tanda.g * gelap * .92); }
	if (w_rambut.a > .001 && cukur < .001) c = mix(c, w_rambut.rgb * (.30 + min(l / kilap, 3.) * .34), r * w_rambut.a);
	float t1 = texture(derau, UV * 34.).g; float blus = 0., leher = 0.;
	if (lengan > 1.5) {   // blus: tubuh atas tertutup rapi walau rambut panjang bawaan pindaiannya diganti
		vec2 q = vec2(UV2.x / .080, min((UV2.y - 1.452) / .062, 0.)); float w = fwidth(length(q)) + .02; leher = smoothstep(1. + w, 1., length(q)) * step(1.36, UV2.y); leher = max(leher, step(1.478, UV2.y) * step(abs(UV2.x), .15)); blus = (1. - leher) * smoothstep(.302, .298, abs(UV2.x)) * step(UV2.y, 1.53) * step(1.0, UV2.y);
		c = mix(c, max(c, b * .86), blus * smoothstep(1.16, 1.20, UV2.y));
	}
	if (cukur > .001) {
		float bawah = smoothstep(.08, .34, tanda.b) * (1. - leher); vec3 hitam = max(w_rambut.rgb * w_rambut.a, vec3(.012)); float lama = kulit0.a > .5 ? max(step(.75, COLOR.r), min(COLOR.r * 2., 1.) * (1. - smoothstep(.15, .30, l))) : min(COLOR.r * 1.6, 1.) * (1. - smoothstep(.12, .28, l));
		c = mix(c, kulit * (.86 + .14 * t1), max(lama, leher * smoothstep(.05, .2, tanda.b))); c = mix(c, b * .82, bawah); vec3 cepak = mix(kulit * .10, hitam, smoothstep(.5, .3, cukur) * .25 + .72) * (.65 + .7 * t1);
		c = mix(c, cepak, COLOR.g * (1. - smoothstep(.6, 1., cukur)) * (1. - bawah)); halus = max(lama, COLOR.g); kasar = mix(kasar, mix(.75, .42, smoothstep(.6, 1., cukur)), halus);
	}
	if (tanda.r > .5 && UV2.y > 1.57) c = mix(c, vec3(.020, .011, .007) * (.6 + l * 6.), smoothstep(.0, .02, c.b - c.r) * smoothstep(.5, .3, l));   // mata biru jadi cokelat tua
	if (tanda.r > .5 && ekspresi.x > .01) {   // kelopak mata digambar turun menutup mata
		vec2 e = vec2(abs(UV2.x) - mata_.x, UV2.y - mata_.y) / mata_.zw; float bs = sqrt(max(1. - e.x * e.x, 0.));
		if (abs(e.x) < 1. && abs(e.y) < 2.) { float a = bs * 1.15, bw = -bs * .95, g = mix(a, bw, ekspresi.x); float t = smoothstep(g - .10, g + .04, e.y) * smoothstep(a + .75, a + .25, e.y) * smoothstep(0., .25, bs);
			vec3 kl = kulit * vec3(.70, .60, .56) * mix(1., .72, smoothstep(a - .7, a + .1, e.y)) * mix(.7, 1., smoothstep(.1, .8, bs)); c = mix(c, kl, t); c = mix(c, vec3(.012, .008, .006), exp(-pow((e.y - g) / .24, 2.)) * smoothstep(0., .3, bs) * .92); kasar = mix(kasar, .6, t); halus = max(halus, t); }
	}
	if (tanda.r > .5 && ekspresi.y > .02) {   // rongga mulut di garis bibir
		float q = 1. - pow(UV2.x / mulut_.x, 2.); if (q > 0.) { float h = .0021 * q * min(ekspresi.y * 2.2, 1.); float d = UV2.y - mix(mulut_.y, mulut_.z, 1. - q); float t = smoothstep(h, h * .6, abs(d)); vec3 rg = mix(vec3(.030, .008, .007), vec3(.42, .38, .33), smoothstep(h * .10, h * .35, d) * smoothstep(.35, .8, ekspresi.y) * .8); c = mix(c, rg, t); kasar = mix(kasar, .9, t); rongga = t; halus = max(halus, t); }
	}
	if (w_kulit.a > .5) { float jenuh = (c.r - c.b) / max(c.r, .001); float s = tanda.r * (1. - max(k.g, k.b)) * smoothstep(.08, .24, jenuh) * step(c.g, c.r) * (1. - COLOR.g * step(.001, cukur) * (1. - smoothstep(.6, 1., cukur))); vec3 w = w_kulit.rgb; float lk = dot(kulit, vec3(.2126, .7152, .0722)); c = mix(c, mix(c * w / kulit, w * min(dot(c, vec3(.2126, .7152, .0722)) / lk, 1.7), .55), s); }
	if (jenggot > .5 && COLOR.b > .01) { float g2 = texture(derau, UV * vec2(90., 26.)).g; float a = smoothstep(1. - COLOR.b * 1.05, 1.25 - COLOR.b * .75, g2 * .55 + .35 + COLOR.b * .25); c = mix(c, max(w_rambut.rgb * w_rambut.a, vec3(.014)) * (.6 + .8 * g2), a * min(COLOR.b * 1.5, .86)); kasar = mix(kasar, .8, a); }
	if (lengan > .5) { float ta = lengan > 1.5 && lengan < 2.5 ? 0. : tanda.a;
		float k2 = max(ta * (1. - k.g), blus * (1. - k.g * .5)) * (1. - k.b); c = mix(c, (w_baju.a > .5 ? b : vec3(.55, .50, .46)) * (.75 + .5 * dot(c, vec3(.6))), k2); kasar = mix(kasar, .9, k2); }
	ALBEDO = c; ROUGHNESS = max(kasar, .46); SPECULAR = .4 * (1. - rongga); NORMAL_MAP = mix(texture(tex_n, UV).rgb, vec3(.5, .5, 1.), halus);
	EMISSION = c * (cahaya_kota(wp, wn) * malam + cahaya_ruang(wp, wn));
}
