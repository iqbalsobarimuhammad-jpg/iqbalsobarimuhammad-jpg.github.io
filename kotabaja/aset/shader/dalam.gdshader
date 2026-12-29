shader_type spatial;
render_mode unshaded, shadows_disabled;
#include "umum.gdshaderinc"
// ruang dalam: cahayanya tidak dihitung, tetapi dilukis (terang per arah, tepi gelap, pantulan lampu di ubin). lapis = COLOR.a * 16
uniform sampler2DArray t_warna : source_color, repeat_enable, filter_linear_mipmap_anisotropic;
varying vec3 wp; varying vec3 wn; varying flat int lp;
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; wn = NORMAL; lp = int(COLOR.a * 16.0 + 0.5); }
void fragment() {
	vec2 uv = UV; if (lp == 7) uv.y -= TIME * 0.95;
	vec3 c = texture(t_warna, vec3(uv, float(lp))).rgb * COLOR.rgb * COLOR.rgb;
	float a = wn.y > 0.5 ? 0.62 : (wn.y < -0.5 ? 0.50 : 0.44 + 0.20 * abs(wn.x * 0.8 + wn.z * 0.6));
	if (lp == 8) { ALBEDO = c * mix(1.5, 1.7, malam); }
	else {
		c *= a * mix(1.0, 0.80, malam);
		if (wn.y > 0.5) { float d = length((wp - orang_di.xyz) * vec3(1.0, 1.0, 1.0)); c *= 1.0 - 0.42 * exp(-d * d * 9.0); }
		if (wn.y > 0.5 && (lp == 1 || lp == 2)) { // lampu plafon memantul di ubin mengilap
			vec3 v = normalize(wp - CAMERA_POSITION_WORLD); float f = pow(1.0 - clamp(-v.y, 0.0, 1.0), 4.0); vec2 p = wp.xz + v.xz / max(-v.y, 0.04) * (lp == 1 ? 4.6 : 3.4);
			vec2 g = abs(fract(p / vec2(3.0, 3.4)) - 0.5) * vec2(3.0, 3.4); float w = 0.16 + f * 0.5; float l = exp(-dot(g, g) / (w * w)); c += (vec3(0.30, 0.29, 0.27) * f + l * mix(0.10, 0.32, f)) * (lp == 1 ? 0.75 : 0.30);
		}
		ALBEDO = c;
	}
	FOG = vec4(0.0);
}
