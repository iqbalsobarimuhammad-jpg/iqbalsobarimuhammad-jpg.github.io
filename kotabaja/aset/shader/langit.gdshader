shader_type sky;
uniform sampler2D pano : filter_linear, hint_default_black;
uniform float malam_ini = 0.0;
uniform float terang = 1.0;
uniform float senja = 0.0;   // 1 saat matahari terbit dan terbenam
void sky() {
	vec3 c = pow(texture(pano, SKY_COORDS).rgb, vec3(2.2)); c = c / (1.0 - min(c, vec3(0.94))); // terang dimampatkan ke 8 bit, dibuka lagi di sini
	 float h = max(EYEDIR.y, 0.0);
	vec3 siang = mix(c, vec3(0.62, 0.72, 0.82) * 1.05, exp(-h * 9.0) * 0.75) * terang;
	float l = dot(c, vec3(0.3, 0.5, 0.2));
	vec3 gelap = vec3(0.010, 0.014, 0.026) + vec3(0.020, 0.020, 0.028) * l + vec3(0.11, 0.055, 0.022) * exp(-h * 5.5) * (0.6 + 0.5 * l);
	vec3 w = mix(siang, gelap, malam_ini); COLOR = mix(w, vec3(1.0, 0.46, 0.20) * (0.35 + 0.5 * l), senja * 0.72 * exp(-h * 3.2)) + vec3(0.10, 0.03, 0.09) * senja * exp(-h * 1.6);
}
