shader_type spatial;
#include "umum.gdshaderinc"
// bola mata (UV = sudut dari tengah), gigi, lidah (COLOR.r memilih)
instance uniform vec4 lirik : instance_index(1) = vec4(0.);   // x, y arah pandang
varying vec3 wp; varying vec3 wn;
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.)).xyz; wn = normalize(mat3(MODEL_MATRIX) * NORMAL); }
void fragment() {
	vec3 c; float ks = .22;
	if (COLOR.r < .2) {
		vec2 u = vec2(UV.x, 1. - UV.y); vec2 q = u - lirik.xy; float d = length(q); float a = atan(q.y, q.x); float s = .5 + .5 * sin(a * 23. + sin(a * 7.) * 2.); float ir = smoothstep(.505, .475, d); float pu = smoothstep(.215, .195, d);
		vec3 iris = mix(vec3(.060, .026, .011), vec3(.135, .062, .026), s * smoothstep(.2, .36, d) * smoothstep(.50, .38, d)); iris *= mix(1., .35, smoothstep(.41, .50, d));
		vec3 putih = mix(vec3(.70, .66, .62), vec3(.60, .40, .35), smoothstep(.62, 1.15, abs(u.x))); c = mix(putih, mix(iris, vec3(.004), pu), ir); c *= mix(1., .42, smoothstep(.10, .55, u.y)) * mix(1., .75, smoothstep(.7, 1.2, length(u))); ks = .14; SPECULAR = .3;
		vec2 g = u - vec2(-.14, .17); EMISSION = vec3(.55) * smoothstep(.065, .035, length(g)) * (.25 + .75 * malam);
	} else if (COLOR.r < .5) { c = vec3(.52, .48, .40) * .7; SPECULAR = .2; } else c = vec3(.34, .10, .09);
	ALBEDO = c; ROUGHNESS = ks; EMISSION += c * (cahaya_kota(wp, wn) * malam + cahaya_ruang(wp, wn));
}
