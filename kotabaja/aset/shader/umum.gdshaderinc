global uniform float malam;
global uniform float basah;
global uniform vec4 lampu_area;
global uniform sampler2D peta_lampu;
global uniform sampler2D derau : repeat_enable;
global uniform vec4 orang_di; // tempat pemain; w = seberapa di dalam ruangan
// lampu ruangan untuk orang dan benda di sekitar pemain saat ia di dalam gedung
vec3 cahaya_ruang(vec3 p, vec3 n) { return vec3(1.0, 0.96, 0.90) * orang_di.w * smoothstep(48.0, 34.0, distance(p, orang_di.xyz)) * (0.62 + 0.30 * n.y); }
// cahaya semua lampu kota yang sudah dihitung sebelumnya, dibaca dari atas
vec3 cahaya_kota(vec3 p, vec3 n) {
	vec2 q = (p.xz + n.xz * 1.2 - lampu_area.xy) / lampu_area.zw; vec2 t = step(vec2(0.0), q) * step(q, vec2(1.0));
	vec3 c = texture(peta_lampu, q).rgb * t.x * t.y;
	return c * c * exp(-max(p.y - 3.2, 0.0) * 0.30) * (0.62 + 0.38 * n.y) * 1.5;
}
