shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never, shadows_disabled, fog_disabled;
// berkas lampu sorot helikopter: paling terang di dekat lampu, tepinya larut, tidak menutup layar saat kamera di dekatnya
varying float jauh;
void vertex() { jauh = UV.y * 2.0; }
void fragment() {
	float t = pow(abs(dot(normalize(NORMAL), normalize(VIEW))), 1.6);
	float d = smoothstep(4.0, 26.0, -VERTEX.z);
	ALBEDO = vec3(0.62, 0.72, 0.85); ALPHA = t * d * mix(0.55, 0.06, clamp(jauh, 0.0, 1.0));
}
