extends Node3D
## alat lihat tokoh tanpa memuat kota: godot --path . res://uji/tokoh.tscn -- <keluaran.png> <kolom> <jarak kamera> <tinggi pusat> <json: [[jenis, sudut derajat, {gaya}], ...]>
func _ready() -> void:
	var a := OS.get_cmdline_user_args(); var e := WorldEnvironment.new(); var v := Environment.new(); v.background_mode = Environment.BG_COLOR; v.background_color = Color(.32, .35, .38); v.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; v.ambient_light_color = Color(.75, .8, .9); v.ambient_light_energy = .55; v.tonemap_mode = Environment.TONE_MAPPER_AGX; e.environment = v; add_child(e)
	for z in [[Vector3(-30, -28, 0), 1.7], [Vector3(-12, 120, 0), .5]]: var l := DirectionalLight3D.new(); l.rotation_degrees = z[0]; l.light_energy = z[1]; l.shadow_enabled = z[1] > 1.0; l.directional_shadow_max_distance = 12; add_child(l)
	var D: Array = JSON.parse_string(FileAccess.get_file_as_string(a[4])); var c := Camera3D.new(); add_child(c); c.fov = 22; c.current = true; var kol := int(a[1]); var n := D.size(); var U := Vector2i((int(OS.get_environment("LEBAR")) if OS.has_environment("LEBAR") else 1280) / kol, 0); U.y = int(U.x * (1.15 if float(a[2]) < 2.2 else 2.0)); var g := Image.create(U.x * kol, U.y * ceili(float(n) / kol), false, Image.FORMAT_RGB8); var R := RandomNumberGenerator.new(); get_window().size = U; get_window().content_scale_mode = Window.CONTENT_SCALE_MODE_DISABLED
	var bahan: Material = load("res://aset/shader/gabung.tres") if ResourceLoader.exists("res://aset/shader/gabung.tres") else StandardMaterial3D.new(); var simpan := {}
	for i in n:
		var d: Array = D[i]; R.seed = i * 7 + 1; var kunci := JSON.stringify([d[0], d[2], i if d[2].has("i") else 0]); var o: Orang = simpan.get(kunci)
		if o == null and d[0] == "@": o = Cerita.buat_tokoh(d[2].T, "x", bahan, R); add_child(o)
		if o == null: o = Orang.buat(d[0], bahan, R); add_child(o); if d.size() > 2 and d[2].size() and not d[2].has("i"): var gy := Gaya.AWAL.duplicate(true); gy.merge(d[2], true); Gaya.kenakan(o, gy); if d[2].has("bj"): o.warna_asli(Color(d[2].bj[0], d[2].bj[1], d[2].bj[2]), Color(d[2].bj[3], d[2].bj[4], d[2].bj[5]))

		if d[2].has("tk"): Tokoh.warnai(o, d[2].tk)
		if d[2].has("e"): var ex: Dictionary = d[2].e; o.badan.set_instance_shader_parameter("ekspresi", Vector4(ex.get("kedip", 0), ex.get("mulut", 0), 0, 0)); for z in Rupa.EKSPRESI: var ib := o.badan.find_blend_shape_by_name(z); if ib >= 0: o.badan.set_blend_shape_value(ib, ex.get(z, 0))
		simpan[kunci] = o; for x in simpan.values(): x.visible = x == o
		if i == 0: print("ms ", Time.get_ticks_msec())
		print("tri %s %d, helai %d" % [o.jenis, o.badan.mesh.surface_get_array_index_len(0) / 3, 0])
		if d[2].has("e") and Diri.punya(o): Diri._campur(o.muka, d[2].e); Diri._campur(Diri._bagian(o).get("jenggot"), d[2].e)
		o.rotation.y = deg_to_rad(d[1]); if o.wajah: o.wajah.set_process(false)
		o.main_(d[2].get("a", "Diam"), 0.0, 0); o.A.seek(.4, true); c.position = Vector3(0, float(a[3]) + .03, float(a[2])); c.look_at(Vector3(0, float(a[3]), 0))
		for f in 4: await RenderingServer.frame_post_draw
		var p := get_viewport().get_texture().get_image(); p.convert(Image.FORMAT_RGB8); p.resize(U.x, U.y); g.blit_rect(p, Rect2i(Vector2i.ZERO, U), Vector2i(i % kol, i / kol) * U)
	g.save_png(a[0]); print("SELESAI"); get_tree().quit()
