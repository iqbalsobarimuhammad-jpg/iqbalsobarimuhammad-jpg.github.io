shader_type spatial;
render_mode blend_mix, depth_draw_never, cull_disabled, shadows_disabled, specular_schlick_ggx;
#include "umum.gdshaderinc"
// tepi laut di pantai: air dangkal kehijauan, garis ombak pecah yang merayap ke darat, dan buih yang naik-turun di pasir. UV = meter: x sejajar pantai, y jarak dari garis air (minus = pasir)
varying vec3 wp;
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	float t = TIME; float u = UV.x; float v = UV.y;
	float g = texture(derau, vec2(u * 0.011, t * 0.008)).r; float h = texture(derau, wp.xz * 0.11 + vec2(t * 0.02, -t * 0.013)).g; float k = texture(derau, wp.xz * 0.33 - vec2(t * 0.03, 0.0)).b;
	float tepi = -2.4 + 2.2 * sin(t * 0.62 + g * 9.0) + (g - 0.5) * 4.0 + (h - 0.5) * 1.2;   // batas air naik-turun
	float air = smoothstep(tepi - 0.05, tepi + 0.5, v);
	float renda = air * exp(-max(v - tepi, 0.0) * 1.15) * smoothstep(0.30, 0.62, h * 0.6 + k * 0.5);
	float maju = (v + t * 1.25 + g * 7.0) / 9.5; float f = fract(maju); float puncak = smoothstep(0.80, 0.97, f) * (1.0 - smoothstep(0.97, 1.0, f));
	float pecah = puncak * smoothstep(26.0, 6.0, v) * smoothstep(0.5, 3.0, v) * smoothstep(0.32, 0.55, h * 0.55 + k * 0.45 + 0.10);
	float sisa = smoothstep(16.0, 1.0, v) * air * smoothstep(0.62, 0.74, h * 0.5 + k * 0.5) * 0.35;
	float buih = clamp(renda * 1.3 + pecah + sisa, 0.0, 1.0);
	vec3 dangkal = mix(vec3(0.24, 0.33, 0.25), vec3(0.045, 0.18, 0.18), smoothstep(-3.0, 20.0, v));
	float tutup = air * mix(0.30, 0.97, smoothstep(-4.5, 0.2, v)) * (1.0 - smoothstep(20.0, 44.0, v));   // di garis air sudah pekat supaya batas pasir dan bidang laut tidak tampak
	float basahnya = smoothstep(-8.0, -5.0, v) * (1.0 - air) * 0.30;   // pasir yang baru ditinggal air
	vec3 c = mix(mix(vec3(0.16, 0.12, 0.08), dangkal, air), vec3(0.90, 0.93, 0.92), buih);
	ALBEDO = c * mix(1.0, 0.10, malam); ALPHA = clamp(max(max(tutup, buih * 0.95), basahnya), 0.0, 1.0);
	ROUGHNESS = mix(0.12, 0.8, buih); SPECULAR = mix(0.5, 0.2, buih); vec3 N = normalize(vec3((h - 0.5) * 0.35, 1.0, (k - 0.5) * 0.35)); NORMAL = normalize((VIEW_MATRIX * vec4(N, 0.0)).xyz);
	EMISSION = cahaya_kota(wp, vec3(0.0, 1.0, 0.0)) * malam * 0.25 * (0.3 + buih);
}
