shader_type spatial;
render_mode unshaded, shadows_disabled;
#include "umum.gdshaderinc"
uniform sampler2D t_warna : source_color, filter_linear_mipmap_anisotropic;
void fragment() { ALBEDO = texture(t_warna, UV).rgb * mix(0.80, 0.95, malam); }
