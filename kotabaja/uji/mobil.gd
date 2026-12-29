extends Node3D
## lembar kendaraan: godot --path . res://uji/mobil.tscn -- <keluaran.png> <nama,..> <tutup|isi> [sudut] [ukuran]
func _ready() -> void:
	var a := OS.get_cmdline_user_args(); var e := WorldEnvironment.new(); var v := Environment.new(); var s := Sky.new(); var p := PanoramaSkyMaterial.new(); p.panorama = load("res://aset/langit_siang.hdr"); s.sky_material = p; v.background_mode = Environment.BG_SKY; v.sky = s; v.ambient_light_source = Environment.AMBIENT_SOURCE_SKY; v.tonemap_mode = Environment.TONE_MAPPER_ACES; e.environment = v; add_child(e)
	var l := DirectionalLight3D.new(); l.rotation_degrees = Vector3(-48, 35, 0); l.shadow_enabled = true; l.light_energy = 1.7; add_child(l); var t := MeshInstance3D.new(); t.mesh = PlaneMesh.new(); t.mesh.size = Vector2(900, 900); var tm := StandardMaterial3D.new(); tm.albedo_color = Color(.33, .34, .35); t.material_override = tm; add_child(t)
	var b := ShaderMaterial.new(); b.shader = load("res://aset/shader/gabung.gdshader"); b.set_shader_parameter("derau", load("res://aset/tekstur/derau.png")); var n: Array = Array(a[1].split(",")); var W := [Color(.62, .03, .03), Color(.86, .87, .88), Color(.05, .22, .62), Color(.82, .52, .05), Color(.10, .28, .20), Color(.55, .57, .6)]
	var c := Camera3D.new(); add_child(c); c.fov = 32; c.current = true; var h: Array = []
	for i in n.size():
		for q in 2:
			var k := Kendaraan.buat(n[i], b, W[i % 6]); add_child(k); k.warna_dua(Color(.95, .75, .1) if i % 2 else Color(.08, .2, .5)); k.position = Vector3(i * 40, 0, q * 40); k.satu(false)
			if a[2] == "isi" and k.kabin: k.rinci(true); k.pintu_(float(a[3]) if a.size() > 3 else 0.0); var o := Orang.buat("rp_pemain", b, RandomNumberGenerator.new()); k.gantung.add_child(o); o.rotation.y = PI / 2; o.position = k.kursi(); o.A.play("Setir_" + k.kabin.pose); o.A.seek(1.0, true); o.A.pause()
			if q == 0: h.append(k)
			for x in k.find_children("*", "MeshInstance3D", true, false): x.lod_bias = 20.0
	var im := Image.create(640 * mini(3, n.size()), 360 * 2 * ceili(n.size() / 3.0), false, Image.FORMAT_RGB8); get_window().size = Vector2i(640, 360)
	for i in n.size():
		var u: float = Kendaraan.PANJANG[n[i]]; var j := (3.1 * u + 1.6) * (float(a[4]) if a.size() > 4 else 1.0)
		for q in 2:
			var d := Vector3(cos(.75), .34, sin(.75)) if q == 0 else Vector3(-cos(.8), .36, sin(.8) if a[2] == "isi" else -sin(.8)); c.look_at_from_position(h[i].position + d * j + Vector3(0, .5, 0), h[i].position + Vector3(0, u * .28 + .2, 0))
			for f in 4: await RenderingServer.frame_post_draw
			var g := get_viewport().get_texture().get_image(); g.convert(Image.FORMAT_RGB8); g.resize(640, 360); im.blit_rect(g, Rect2i(0, 0, 640, 360), Vector2i(640 * (i % 3), 360 * (q + 2 * (i / 3))))
	im.save_png(a[0]); get_tree().quit()
