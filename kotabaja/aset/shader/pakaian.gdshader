shader_type spatial;
render_mode cull_disabled;
#include "umum.gdshaderinc"
// pakaian tokoh. COLOR: r bayangan lipatan, g kode warna (/16), b kode rincian (/16), a jarak dari tepi kain (0..1 = 0..6 cm). UV2: letak kain dalam meter (x keliling dari depan tengah, y dari bahu; lengan mulai x = 2)
instance uniform vec4 w_baju : instance_index(2) = vec4(.55, .56, .58, 1.);
instance uniform vec4 w_dua : instance_index(3) = vec4(.08, .09, .12, 1.);
instance uniform vec4 w_celana : instance_index(4) = vec4(.05, .06, .09, 1.);
instance uniform vec4 w_sepatu : instance_index(5) = vec4(.05, .045, .04, 1.);
instance uniform vec4 w_kain : instance_index(6) = vec4(.5, .5, .5, 1.);
instance uniform vec4 atur : instance_index(7) = vec4(0.);   // x motif baju, y motif kerudung
varying vec3 wp; varying vec3 wn; varying flat float kode; varying flat float rinci;
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.)).xyz; wn = normalize(mat3(MODEL_MATRIX) * NORMAL); kode = floor(COLOR.g * 16. + .5); rinci = floor(COLOR.b * 16. + .5); }
float lunak(float x, float w) { float f = fwidth(x) + .0001; float t = abs(fract(x) - .5) * 2.; return smoothstep(1. - w - f * 2., 1. - w + f * 2., t); }
float garis(float d, float w) { float f = fwidth(d) + .0002; return 1. - smoothstep(w - f, w + f, abs(d)); }
float kotak(vec2 p, vec2 c, vec2 h) { vec2 d = abs(p - c) - h; return max(d.x, d.y); }
float acak(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 pola(float m, vec3 a, vec3 b, vec2 q) {
	if (m < .5) return a;
	if (m < 1.5) return mix(a, b, lunak(q.y * 17., .42));
	if (m < 2.5) { float g = lunak(q.x * 13., .45), h = lunak(q.y * 13., .45); vec3 c = mix(a, b, (g + h) * .42); return mix(c, vec3(.80, .76, .66), max(lunak(q.x * 13. + .5, .06), lunak(q.y * 13. + .5, .06)) * .55); }
	if (m < 3.5) {   // batik kawung dan parang
		vec2 r = mat2(vec2(.8, .6), vec2(-.6, .8)) * q * 15.; float d = lunak(r.x, .16); vec2 z = vec2(fract(r.x) - .5, fract(r.y * 1.25 + floor(r.x) * .5) - .5); float e = length(z * vec2(1.6, 1.)); float w = fwidth(r.y) * 2. + .02; float k = smoothstep(.36 + w, .36, e) - smoothstep(.24 + w, .24, e) + smoothstep(.10 + w, .10, e); return mix(a, b, clamp(max(d, k), 0., 1.)); }
	if (m < 4.5) { float t = smoothstep(-.155, -.149, q.y); vec3 c = mix(a, b, t); return mix(c, vec3(.78, .80, .80), smoothstep(-.181, -.177, q.y) * (1. - smoothstep(-.159, -.155, q.y))); }
	if (m < 5.5) return mix(a, b, smoothstep(-.215, -.211, q.y) * (1. - smoothstep(-.12, -.116, q.y)) * step(q.x, 1.));
	if (m < 6.5) {   // bunga kecil
		vec2 g = q * 17.; vec2 i = floor(g); vec2 o = vec2(acak(i), acak(i + 7.)) * .5 - .25; vec2 z = fract(g) - .5 - o; float h = acak(i + 3.); if (h < .3) return a; float t = atan(z.y, z.x) + h * 6.; float r = length(z); float w = fwidth(g.x) + .02; float k = smoothstep(.02 + w, 0., r - .17 - .08 * cos(t * 5.)); vec3 c = mix(a, mix(b, vec3(.85, .78, .66), step(.65, h)), k); return mix(c, vec3(.80, .56, .14), smoothstep(.06 + w, .05, r)); }
	if (m < 7.5) { vec2 g = q * 26.; float w = fwidth(g.x) + .02; g.x += .5 * mod(floor(g.y), 2.); float r = length(fract(g) - .5); return mix(a, b, 1. - smoothstep(.2, .2 + w, r)); }
	if (m < 8.5) return mix(a, b, max(lunak(q.x * 34., .10), 0.));   // garis tipis tegak
	vec2 r = mat2(vec2(.707, .707), vec2(-.707, .707)) * q * 11.; float s = fract(r.x + .22 * sin(r.y * 6.283)); float w = fwidth(r.x) + .02; float k = smoothstep(.05, .05 + w, s) - smoothstep(.42, .42 + w, s) + smoothstep(.55, .55 + w, s) - smoothstep(.66, .66 + w, s); return mix(a, b, k);   // parang
}
void fragment() {
	vec2 q = UV2; float ao = COLOR.r; float tp = COLOR.a * .06; vec3 c; float ks = .86, lg = 0., sp = .25; bool badan = q.x < 1.; float dl = 0.;   // dl: jahitan
	if (kode < .5) c = pola(atur.x, w_baju.rgb, w_dua.rgb, q); else if (kode < 1.5) c = w_dua.rgb; else if (kode < 2.5) c = w_celana.rgb; else if (kode < 3.5) c = w_sepatu.rgb; else if (kode < 4.5) c = vec3(.62, .61, .58); else if (kode < 5.5) c = vec3(.016, .016, .018); else if (kode < 6.5) { c = vec3(.45, .43, .40); lg = .8; ks = .35; } else if (kode < 7.5) c = pola(atur.y, w_kain.rgb, mix(w_kain.rgb, vec3(.8), .45), q); else if (kode < 8.5) c = w_baju.rgb; else if (kode < 9.5) { c = w_celana.rgb * .5; ks = .45; } else c = vec3(.70, .55, .10);
	dl = garis(tp - .012, .0011) * step(tp, .05) * step(.5, float(kode != 7.));
	if (rinci > .5 && badan) {
		float s = q.x, y = q.y;
		if (rinci < 1.5 || rinci > 7.5 && rinci < 8.5) {   // kemeja dan seragam: belahan kancing, saku
			dl = max(dl, garis(abs(s + .002) - .0165, .0011)); float kb = length(vec2(s, (fract(y / .078 + .35) - .5) * .078)); c = mix(c, vec3(.62, .60, .56) * mix(1., .25, step(7.5, rinci)), 1. - smoothstep(.0048, .0058, kb)); ks = mix(ks, .4, 1. - smoothstep(.0048, .0058, kb));
			float sk = kotak(vec2(rinci > 7. ? abs(s) : s, y), vec2(.092, -.215), vec2(.045, .052)); dl = max(dl, garis(sk, .0013)); if (rinci > 7.) { float tu = kotak(vec2(abs(s), y), vec2(.092, -.170), vec2(.047, .014)); dl = max(dl, garis(tu, .0014)); c *= 1. - .18 * step(tu, 0.); }
		} else if (rinci < 2.5) { }
		else if (rinci < 3.5) { dl = max(dl, garis(abs(s) - .014, .0012) * step(-.24, y)); float kb = length(vec2(s, (fract(y / .055) - .5) * .055)); c = mix(c, w_dua.rgb, (1. - smoothstep(.0042, .0052, kb)) * step(-.23, y)); float bd = (1. - smoothstep(.030, .034, abs(abs(s) - .030) * 2.6)) * step(-.27, y) * step(y, -.02); c = mix(c, w_dua.rgb, bd * (.35 + .4 * lunak(y * 60. + abs(s) * 60., .4))); }   // koko
		else if (rinci < 4.5) { dl = max(dl, garis(s - .004 + .20 * max(y + .30, 0.), .0014) * step(y, .5)); float kb = min(length(vec2(s, y + .33)), length(vec2(s, y + .43))); c = mix(c, vec3(.02), 1. - smoothstep(.007, .008, kb)); }
		else if (rinci < 5.5) { dl = max(dl, garis(abs(abs(s) - .0), .0)); }
		else if (rinci < 7.5 && rinci > 6.5) { float bn = step(abs(y + .30), .025) + step(abs(abs(s) - .095), .018) * step(-.275, y); c = mix(c, vec3(.70, .72, .70), min(bn, 1.)); ks = mix(ks, .35, min(bn, 1.)); }   // pita pantul
		else if (rinci > 8.5 && rinci < 9.5) { float rs = garis(s, .004); c = mix(c, vec3(.30, .30, .31), rs * (.6 + .4 * step(.5, fract(y * 260.)))); dl = max(dl, garis(abs(s) - .012, .0012)); float sk = abs(abs(s) - .10 - (y + .42) * .35); dl = max(dl, garis(sk, .0018) * step(-.49, y) * step(y, -.36)); }   // jaket ritsleting
	}
	if (rinci > 10.5 && rinci < 11.5) { ks = .5; sp = .4; }
	if (rinci > 11.5 && rinci < 12.5) { dl = max(dl * .4, garis(tp - .022, .0008) * .5); ks = .8; }
	float tn = texture(derau, UV2 * vec2(38., 30.)).g; float bl = texture(derau, UV2 * 3.1).r;
	c *= (.90 + .20 * tn) * (.95 + .10 * bl); c *= 1. - .42 * dl; ao = mix(ao, 1., .0); c *= mix(vec3(.30, .30, .34), vec3(1.), smoothstep(0., 1., ao)); if (!FRONT_FACING) c *= .42;
	float hl = pow(1. - clamp(abs(dot(NORMAL, VIEW)), 0., 1.), 4.) * (1. - lg) * step(kode, 8.5);
	ALBEDO = c * (1. + .35 * hl); ROUGHNESS = ks; METALLIC = lg; SPECULAR = sp;
	EMISSION = c * (cahaya_kota(wp, wn) * malam + cahaya_ruang(wp, wn));
}
