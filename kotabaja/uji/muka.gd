extends Node3D
## alat lihat jaring tokoh tanpa rangka: godot --path . res://uji/muka.tscn -- <keluaran.png> <kolom> <jarak> <tinggi pusat | mata> <nama,nama> <sudut,sudut> [raut=nilai,...]
func _ready() -> void:
	var a := OS.get_cmdline_user_args(); var e := WorldEnvironment.new(); var v := Environment.new(); v.background_mode = Environment.BG_COLOR; v.background_color = Color(.32, .35, .38); v.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; v.ambient_light_color = Color(.75, .8, .9); v.ambient_light_energy = .55; v.tonemap_mode = Environment.TONE_MAPPER_AGX; e.environment = v; add_child(e)
	for z in [[Vector3(-30, -28, 0), 1.7], [Vector3(-12, 120, 0), .5]]: var l := DirectionalLight3D.new(); l.rotation_degrees = z[0]; l.light_energy = z[1]; l.shadow_enabled = z[1] > 1.0; l.directional_shadow_max_distance = 12; add_child(l)
	var c := Camera3D.new(); add_child(c); c.fov = 20; c.current = true; var kol := int(a[1]); var U := Vector2i(1280 / kol, 0); U.y = int(U.x * (1.2 if float(a[2]) < 2.5 else 2.0)); var L := []; for n in a[4].split(","): for s in a[5].split(","): L.append([n, float(s)])
	var g := Image.create(U.x * kol, U.y * ceili(float(L.size()) / kol), false, Image.FORMAT_RGB8); get_window().size = U; get_window().content_scale_mode = Window.CONTENT_SCALE_MODE_DISABLED; var R := {}; if a.size() > 6: for z in a[6].split(","): R[z.get_slice("=", 0)] = float(z.get_slice("=", 1))
	for i in L.size():
		var m := MeshInstance3D.new(); add_child(m); m.mesh = Tokoh.jaring(L[i][0]); m.rotation.y = deg_to_rad(L[i][1]); m.lod_bias = 9
		for z in R: m.set_blend_shape_value(m.find_blend_shape_by_name(z), R[z])
		var y := float(a[3]) if a[3].is_valid_float() else m.mesh.get_aabb().end.y - .12; c.position = Vector3(0, y + .02, float(a[2])); c.look_at(Vector3(0, y, 0))
		for f in 4: await RenderingServer.frame_post_draw
		var p := get_viewport().get_texture().get_image(); p.convert(Image.FORMAT_RGB8); p.resize(U.x, U.y); g.blit_rect(p, Rect2i(Vector2i.ZERO, U), Vector2i(i % kol, i / kol) * U); m.queue_free()
	g.save_png(a[0]); print("SELESAI"); get_tree().quit()
