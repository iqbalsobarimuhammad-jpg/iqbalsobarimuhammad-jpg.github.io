shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, shadows_disabled;
// gelap lembut di kaki perabot dan orang
void fragment() { vec2 q = abs(UV - 0.5) * 2.0; ALBEDO = vec3(0.02, 0.015, 0.01); ALPHA = 0.42 * smoothstep(1.0, 0.45, q.x) * smoothstep(1.0, 0.45, q.y); }
