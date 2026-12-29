shader_type spatial;
// orang hasil pindai: warna baju & celana bisa diganti tanpa menghapus lipatan kainnya
uniform sampler2D tex_w : source_color, filter_linear_mipmap_anisotropic;
uniform sampler2D tex_n : hint_normal, filter_linear_mipmap;
uniform sampler2D tex_k : filter_linear_mipmap; // r kasar, g baju, b celana
uniform vec2 terang = vec2(.3, .1);
instance uniform vec4 w_baju : source_color = vec4(1., 1., 1., 0.);
instance uniform vec4 w_celana : source_color = vec4(1., 1., 1., 0.);
void fragment() {
	vec3 c = texture(tex_w, UV).rgb; vec3 k = texture(tex_k, UV).rgb; float l = dot(c, vec3(.2126, .7152, .0722));
	c = mix(c, w_baju.rgb * min(l / terang.x, 2.2), k.g * w_baju.a); c = mix(c, w_celana.rgb * min(l / terang.y, 2.6), k.b * w_celana.a);
	ALBEDO = c; ROUGHNESS = k.r; SPECULAR = .4; NORMAL_MAP = texture(tex_n, UV).rgb;
}
