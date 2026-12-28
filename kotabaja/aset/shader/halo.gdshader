shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, cull_disabled, shadows_disabled, fog_disabled;
global uniform float malam;
varying vec4 w;
void vertex() {
	vec4 p = VIEW_MATRIX * vec4(MODEL_MATRIX[3].xyz, 1.0); float j = -p.z; p.xy += VERTEX.xy * INSTANCE_CUSTOM.y * (1.0 + j * 0.006); p.z += min(0.35, j * 0.5);
	POSITION = PROJECTION_MATRIX * p; w = COLOR * malam * smoothstep(330.0, 120.0, j);
}
void fragment() { float r = length(UV * 2.0 - 1.0); float a = pow(max(1.0 - r, 0.0), 3.2) + 0.9 * exp(-r * r * 90.0); ALBEDO = w.rgb * a * 0.75; }
