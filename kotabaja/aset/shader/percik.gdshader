shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled, shadows_disabled;
global uniform float malam;
uniform float kini; // jam cuaca, supaya umur percikan sama dengan hitungan di naskah
varying float umur;
void vertex() { umur = clamp((kini - INSTANCE_CUSTOM.x) / 0.30, 0.0, 1.0); VERTEX.xz *= 0.25 + umur; VERTEX.y += 0.012; }
void fragment() { float r = length(UV * 2.0 - 1.0); float c = smoothstep(0.62, 0.80, r) * smoothstep(1.0, 0.86, r) + smoothstep(0.25, 0.0, r) * (1.0 - umur * 2.0); ALBEDO = mix(vec3(0.75, 0.79, 0.83), vec3(0.16, 0.15, 0.15), malam); ALPHA = clamp(c, 0.0, 1.0) * (1.0 - umur) * 0.55; }
