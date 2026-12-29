shader_type spatial;
render_mode specular_schlick_ggx;
#include "umum.gdshaderinc"
// laut pelabuhan: riak dari tekstur derau yang digeser dua arah, makin jauh makin halus
varying vec3 wp;
void vertex() { wp = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }
void fragment() {
	float j = length(wp - CAMERA_POSITION_WORLD); float t = TIME;
	vec2 a = texture(derau, wp.xz * 0.043 + vec2(t * 0.012, t * 0.007)).rg; vec2 b = texture(derau, wp.zx * 0.017 - vec2(t * 0.006, -t * 0.004)).gb; vec2 e = texture(derau, wp.xz * 0.0041 + t * 0.0015).rg;
	vec2 n = ((a - 0.5) * 0.26 + (b - 0.5) * 0.36) * mix(1.0, 0.18, smoothstep(15.0, 320.0, j));
	vec3 N = normalize(vec3(n.x, 1.0, n.y)); vec3 V = normalize(CAMERA_POSITION_WORLD - wp);
	float f = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 4.0);
	vec3 siang = mix(vec3(0.030, 0.115, 0.125), vec3(0.055, 0.165, 0.160), e.r); vec3 gelap = vec3(0.006, 0.012, 0.018);
	ALBEDO = mix(siang, gelap, malam) + vec3(0.045, 0.055, 0.055) * smoothstep(0.70, 0.86, a.r * 0.6 + b.r * 0.4) * (1.0 - malam);
	NORMAL = normalize((VIEW_MATRIX * vec4(N, 0.0)).xyz); ROUGHNESS = mix(0.10, 0.26, smoothstep(20.0, 400.0, j)); SPECULAR = 0.5; METALLIC = 0.0;
	EMISSION = cahaya_kota(wp, vec3(0.0, 1.0, 0.0)) * malam * (0.10 + 0.9 * f) * 0.14;
}
