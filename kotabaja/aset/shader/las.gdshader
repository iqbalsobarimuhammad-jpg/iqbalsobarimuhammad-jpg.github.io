shader_type canvas_item;
// Sambungan las dilihat dari balik kedok: kampuh V, tiga lapis isian, riak, cacat, terak, dan kolam cair. Satuan milimeter.
uniform vec2 luas = vec2(160.0, 90.0);
uniform sampler2D isi : filter_linear, repeat_disable;   // tiap baris satu lapis: x lebar, y panas, z cacat, w sudah dilas
uniform sampler2D derau : filter_linear_mipmap, repeat_enable;
uniform int lapis = 0; uniform vec2 busur = vec2(-99.0, 0.0); uniform float nyala = 0.0; uniform float gelap = 0.0; uniform float kolam = 8.0; uniform float kampuh = 1.0; uniform float jauh = 3.0;
uniform float kerak[24]; uniform vec2 tepi = vec2(12.0, 148.0);
const float DASAR[3] = float[](-5.2, -2.0, 0.5); const float LEBAR[3] = float[](3.0, 5.4, 8.6);
vec4 baca(float x, int k) { return texture(isi, vec2((x - tepi.x) / (tepi.y - tepi.x), (float(k) + 0.5) / 3.0)); }
float goyang(float x, float s) { return texture(derau, vec2(x * 0.021 + s, s * 0.37)).r - 0.5; }
// tinggi permukaan di satu titik; m: 0 pelat, 1 las, 2 lubang
float tinggi(vec2 p, out float m, out vec4 d) {
	float ay = abs(p.y); float h = 0.0; m = 0.0; d = vec4(0.0);
	if (kampuh > 0.5) { h = -clamp((7.2 - ay) / 6.4, 0.0, 1.0) * 8.0; if (ay < 0.75) { h = -11.0; m = 2.0; } }
	if (p.x < tepi.x || p.x > tepi.y) return h;
	for (int k = 0; k < 3; k++) {
		if (kampuh < 0.5 && k < 2) continue;
		vec4 b = baca(p.x, k); if (b.w < 0.5) continue;
		float r = LEBAR[k] * clamp(b.x, 0.35, 1.7) + goyang(p.x, float(k) * 0.31 + (p.y > 0.0 ? 0.5 : 0.0)) * 1.1;
		if (ay < r) {
			float q = ay / r; float ri = fract((p.x + q * q * r * 0.62 + goyang(p.x, 0.77) * 2.4 + goyang(p.y * 3.0, 0.21) * 0.8) / 1.75); ri = ri < 0.80 ? ri / 0.80 : (1.0 - ri) / 0.20;   // riak: naik landai, turun cepat
			float z = DASAR[k] + (1.0 - q * q) * (1.1 + 1.5 * clamp(b.x - 0.7, 0.0, 1.2)) * (k == 2 ? 1.5 : 1.0) + (ri - 0.5) * 0.30 * (1.0 - q * q * 0.6);
			if (b.z > 1.5) z -= 7.0 * smoothstep(1.0, 0.55, q);   // jebol
			if (z > h || k == lapis) { h = max(z, k == lapis ? z : h); d = b; m = b.z > 1.5 ? 2.0 : 1.0; }
		} else if (b.x < 0.72 && ay < r + 1.8) h -= 0.9 * smoothstep(1.8, 0.4, ay - r) * smoothstep(0.72, 0.5, b.x);   // undercut di kaki las
	}
	return h;
}
void fragment() {
	vec2 p = vec2(UV.x * luas.x, (UV.y - 0.5) * luas.y); float m; vec4 d; float m2; vec4 d2;
	float e = 0.22; float h = 0.0; float hx = 0.0; float hy = 0.0; m = 0.0; d = vec4(0.0);
	if (abs(p.y) < 17.0) { h = tinggi(p, m, d); hx = tinggi(p + vec2(e, 0.0), m2, d2); hy = tinggi(p + vec2(0.0, e), m2, d2); }   // pelat rata tidak perlu dihitung
	vec3 n3 = texture(derau, p * vec2(0.012, 0.05)).rgb; vec3 n4 = texture(derau, p * 0.09).rgb;
	vec3 N = normalize(vec3(-(hx - h) / e * 0.8, -(hy - h) / e * 0.8, 1.0));
	float serat = texture(derau, p * vec2(0.55, 0.018)).b * 0.6 + texture(derau, p * vec2(1.9, 0.05) + 0.3).b * 0.4; float bercak = texture(derau, p * 0.35).b;
	vec3 baja = vec3(0.40, 0.415, 0.44) * (0.62 + 0.30 * n3.r + 0.34 * bercak); float kasar = 0.5;
	float gerinda = smoothstep(15.0, 11.0, abs(p.y)); baja = mix(baja * vec3(0.66, 0.58, 0.54), vec3(0.52, 0.535, 0.56) * (0.62 + 0.66 * serat), gerinda);   // pinggir kampuh digerinda sampai mengilap
	float px = p.x; float hangus = 0.0; float jalur = 0.0;
	if (px > tepi.x && px < tepi.y) for (int k = 0; k < 3; k++) { vec4 b = baca(px, k); if (b.w > 0.5) { float r = LEBAR[k] * b.x; hangus = max(hangus, smoothstep(r + 9.0, r + 1.0, abs(p.y))); jalur = max(jalur, r); } }
	if (m < 0.5) { baja = mix(baja, baja * vec3(1.0, 0.80, 0.52), hangus * 0.55 * smoothstep(jalur + 8.0, jalur + 4.0, abs(p.y))); baja = mix(baja, baja * vec3(0.42, 0.52, 0.86), hangus * 0.75 * smoothstep(jalur + 5.0, jalur + 1.5, abs(p.y))); }
	if (m > 0.5 && m < 1.5) { baja = vec3(0.47, 0.48, 0.50) * (0.78 + 0.32 * n4.r); baja = mix(baja, baja * vec3(0.72, 0.74, 0.92), 0.4 * n3.g); kasar = 0.34; }
	if (m > 1.5) baja = vec3(0.012);
	if (m > 0.5 && m < 1.5 && d.z > 0.5 && d.z < 1.5) { vec2 g = floor(p / 1.9); vec2 c = fract(p / 1.9) - 0.5; vec3 a = texture(derau, (g + 0.5) * vec2(0.071, 0.113)).rgb; float t = step(0.52, a.r) * smoothstep(0.34 * a.g + 0.10, 0.02, length(c + (a.gb - 0.5) * 0.4)); baja *= 1.0 - 0.95 * t; }   // porositi
	float kr = 0.0;   // terak menutup las sampai diketok
	if (nyala < 0.01 && m > 0.5 && px > tepi.x && px < tepi.y) { int g = int((px - tepi.x) / (tepi.y - tepi.x) * 24.0); float t = kerak[clamp(g, 0, 23)]; if (baca(px, lapis).w > 0.5) kr = t * step(0.17, n4.b + 0.12) * smoothstep(1.02, 0.94, abs(p.y) / max(LEBAR[lapis] * d.x, 0.1)); }
	baja = mix(baja, vec3(0.055, 0.045, 0.04) * (0.7 + 0.8 * n4.r), kr); kasar = mix(kasar, 0.16, kr);
	// cahaya bengkel dari kiri atas, dan cahaya busur
	vec3 L = normalize(vec3(-0.45, -0.62, 0.62)); vec3 H = normalize(L + vec3(0.0, 0.0, 1.0)); float dif = max(dot(N, L), 0.0); float kil = pow(max(dot(N, H), 0.0), mix(90.0, 12.0, kasar)) * mix(1.0, 0.25, kasar);
	vec3 w = baja * (0.34 + 1.0 * dif) + vec3(1.0, 0.96, 0.9) * kil * 0.55 * (m > 1.5 ? 0.0 : 1.0); w *= 1.0 - 0.30 * clamp(-h / 9.0, 0.0, 1.0);
	vec3 K = vec3(busur - p, 5.0 + jauh); float j2 = dot(K, K); vec3 Kn = K / sqrt(j2); float ds = max(dot(N, Kn), 0.0) * 130.0 / (j2 + 12.0); float ks = pow(max(dot(N, normalize(Kn + vec3(0.0, 0.0, 1.0))), 0.0), 26.0) * 90.0 / (j2 + 20.0);
	w = mix(w, w * vec3(0.085, 0.125, 0.105), gelap); w += nyala * (baja * ds * 1.5 + vec3(ks * 0.8)) * mix(vec3(0.85, 0.94, 1.0), vec3(0.60, 1.0, 0.72), gelap);
	// logam panas di belakang busur
	if (m > 0.5 && m < 1.5) { float t = d.y; vec3 bara = vec3(2.6, 0.62, 0.10) * pow(t, 2.2) + vec3(1.6, 1.3, 0.7) * smoothstep(0.80, 1.0, t); w += bara * (1.0 - 0.35 * n4.r) * mix(1.0, 0.75, gelap); }
	vec2 q = (p - busur) / vec2(kolam * 0.85, kolam * 0.62); q.x += 0.35; float kl = smoothstep(1.0, 0.82, length(q)) * step(0.01, nyala); w = mix(w, vec3(1.7, 1.25, 0.62) * (0.75 + 0.5 * texture(derau, p * 0.05 + TIME * 0.35).r), kl * 0.9);
	float rj = length((p - busur) * vec2(1.0, 1.15)); w += nyala * vec3(0.72, 0.95, 1.0) * (1.6 * exp(-rj * rj / (3.0 + jauh * jauh * 0.55)) + 0.30 * exp(-rj / 9.0));
	vec2 v = UV - 0.5; w *= 1.0 - 0.55 * smoothstep(0.32, 0.78, length(v * vec2(1.05, 1.0)));
	COLOR = vec4(w, 1.0);
}
