extends SceneTree
## Mampatkan langit HDR ke 8 bit (dibuka lagi di langit.gdshader): godot --headless --path . -s alat/langit.gd
func _initialize() -> void:
	var g := Image.load_from_file("res://aset/langit_siang.hdr"); print(g.get_size(), " ", g.get_format()); g.convert(Image.FORMAT_RGBF); var o := Image.create(g.get_width(), g.get_height(), false, Image.FORMAT_RGB8)
	for y in g.get_height(): for x in g.get_width(): var c := g.get_pixel(x, y); o.set_pixel(x, y, Color(pow(c.r / (1 + c.r), 1 / 2.2), pow(c.g / (1 + c.g), 1 / 2.2), pow(c.b / (1 + c.b), 1 / 2.2)))
	o.save_png("res://aset/langit_siang.png"); quit()
