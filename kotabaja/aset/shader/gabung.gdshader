shader_type spatial;
render_mode diffuse_lambert, specular_schlick_ggx, cull_disabled;
#include "umum.gdshaderinc"
// Satu bahan untuk semua orang, kendaraan, dan perabot. COLOR.a = nomor celah warna, UV2 = (metal, kasar)
instance uniform vec3 w_utama : source_color = vec3(0.6);
instance uniform vec3 w_dua : source_color = vec3(0.3);
instance uniform vec3 w_kulit : source_color = vec3(0.86, 0.63, 0.47);
instance uniform vec3 w_celana : source_color = vec3(0.08, 0.10, 0.16);
instance uniform float rem = 0.0;
instance uniform float sorot = 0.0; // lampu warna-warni menara
varying vec3 wp; varying vec3 wn; varying flat int celah; varying vec3 warna;
void vertex() {
	wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; wn = normalize(mat3(MODEL_MATRIX) * NORMAL);
	celah = int(COLOR.a * 16.0 + 0.5); warna = COLOR.rgb * COLOR.rgb;
}
void fragment() {
	vec3 c = warna; float m = UV2.x; float r = UV2.y; vec3 e = vec3(0.0);
	if (celah == 1) { c *= w_utama; }
	else if (celah == 2) { c *= w_kulit; }
	else if (celah == 3) { c *= w_utama; }
	else if (celah == 4) { c *= w_celana; }
	else if (celah == 5 || celah == 6 || celah == 11) { c *= w_dua; }
	else if (celah == 7) { e = vec3(1.0, 0.93, 0.80) * malam * 3.0; }
	else if (celah == 8) { e = vec3(1.0, 0.03, 0.02) * (malam * 0.7 + rem * 1.6); }
	else if (celah == 9) { e = vec3(1.0, 0.62, 0.26) * malam * 3.2; }
	else if (celah == 10) { e = vec3(1.0, 0.90, 0.72) * malam * 3.0; }
	else if (celah == 12) { e = vec3(0.75, 0.95, 0.45) * malam * 0.55; } // kaca patri masjid menyala dari dalam
	if ((celah == 1 || celah == 11) && !FRONT_FACING) { c = vec3(0.045); m = 0.0; r = 0.8; } // sisi dalam badan mobil
	if (celah == 3 || celah == 4 || celah == 5) { c *= 0.86 + 0.22 * texture(derau, UV * 1.7).g; }
	ALBEDO = c; METALLIC = m; ROUGHNESS = r; SPECULAR = 0.5;
	if (!FRONT_FACING) NORMAL = -NORMAL;
	if (sorot > 0.0 && wp.y > 6.5) { float h = TIME * 0.035 + (wp.y - 8.6) / 2.35 * 0.13; vec3 k = clamp(abs(fract(h + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); e += (c + 0.04) * mix(vec3(1.0), k, 0.88) * malam * 0.85 * smoothstep(6.5, 8.5, wp.y) * smoothstep(29.0, 23.0, wp.y); }
	if (sorot < 0.0) { e += c * vec3(1.0, 0.86, 0.62) * malam * -sorot * smoothstep(-6.0, 5.0, wp.y) * (0.72 + 0.28 * abs(wn.x * 0.8 + wn.z * 0.6)); } // lampu sorot ke dinding dan kubah
	EMISSION = e + c * (cahaya_kota(wp, wn) * malam + cahaya_ruang(wp, wn));
}
