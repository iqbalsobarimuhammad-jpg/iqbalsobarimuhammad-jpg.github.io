global uniform float malam;
global uniform float basah;
global uniform vec4 lampu_area;
global uniform sampler2D peta_lampu;
global uniform sampler2D derau : repeat_enable;
// cahaya semua lampu kota yang sudah dihitung sebelumnya, dibaca dari atas
vec3 cahaya_kota(vec3 p, vec3 n) {
	vec3 c = texture(peta_lampu, (p.xz + n.xz * 1.2 - lampu_area.xy) / lampu_area.zw).rgb;
	return c * c * exp(-max(p.y - 3.2, 0.0) * 0.30) * (0.62 + 0.38 * n.y) * 1.5;
}
