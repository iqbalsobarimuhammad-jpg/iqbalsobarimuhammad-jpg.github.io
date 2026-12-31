shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled, shadows_disabled, fog_disabled;
#include "umum.gdshaderinc"
// tetes hujan: satu jaring kotak-kotak tipis yang selalu mengelilingi kamera. VERTEX = letak acak 0..1, UV = sudut kotaknya
uniform vec3 geser; uniform vec3 v = vec3(0.0, -11.0, 0.0); uniform float kuat = 0.0; const vec3 K = vec3(24.0, 14.0, 24.0);
varying float redup; varying vec3 sinar;
void vertex() {
	vec3 kam = INV_VIEW_MATRIX[3].xyz; float acak = fract(VERTEX.x * 91.7 + VERTEX.z * 47.3); vec3 p = mod(VERTEX * K + geser - kam, K) - K * 0.5; vec3 d = normalize(v); float j = length(p);
	vec3 s = normalize(cross(d, p + vec3(0.001))) * (0.0035 + j * 0.0011); vec3 w = kam + p + d * (UV.y - 0.5) * (0.22 + 0.022 * length(v)) * (0.7 + 0.6 * acak) + s * (UV.x * 2.0 - 1.0);
	float ada = step(acak, kuat) * smoothstep(0.5, 1.6, j); redup = ada * (1.0 - smoothstep(8.0, 12.5, j)); vec2 q = (w.xz - lampu_area.xy) / lampu_area.zw; vec3 c = textureLod(peta_lampu, q, 0.0).rgb * step(0.0, min(q.x, q.y)) * step(max(q.x, q.y), 1.0);
	sinar = mix(vec3(0.62, 0.67, 0.72), vec3(0.055, 0.055, 0.065) + c * c * 1.2, malam); if (ada < 0.01) w = vec3(0.0, -900.0, 0.0);
	POSITION = PROJECTION_MATRIX * (VIEW_MATRIX * vec4(w, 1.0));
}
void fragment() { float t = (1.0 - abs(UV.x * 2.0 - 1.0)) * smoothstep(0.0, 0.3, UV.y) * smoothstep(1.0, 0.8, UV.y); ALBEDO = sinar; ALPHA = redup * t * 0.55; }
