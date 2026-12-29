extends Node3D
## lembar gerakan: godot --path . res://uji/gerak.tscn -- <keluaran.png> <orang> <gerakan> [jumlah]
func _ready() -> void:
	var a := OS.get_cmdline_user_args(); var e := WorldEnvironment.new(); var v := Environment.new(); v.background_mode = Environment.BG_COLOR; v.background_color = Color(.55, .6, .66); v.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; v.ambient_light_color = Color(.8, .85, .9); v.ambient_light_energy = .7; e.environment = v; add_child(e)
	var l := DirectionalLight3D.new(); l.rotation_degrees = Vector3(-40, 40, 0); l.light_energy = 1.4; add_child(l); var n := int(a[3]) if a.size() > 3 else 8; var sudut := deg_to_rad(float(a[4])) if a.size() > 4 else 0.0; var gr: Array = Array(a[2].split(",")); var c := Camera3D.new(); add_child(c); c.projection = Camera3D.PROJECTION_ORTHOGONAL; c.size = float(a[5]) if a.size() > 5 else 4.4; c.position = Vector3(0, 1.0, 20); c.current = true
	for b in 2: for i in n:
		var o: Node3D = load("res://aset/%s/%s.glb" % ["orang_rp" if OrangAsli.ada(a[1]) else "orang", a[1]]).instantiate(); add_child(o)
		if OrangAsli.ada(a[1]): var bd: MeshInstance3D = o.find_child("badan", true, false); bd.mesh = OrangAsli.ambil(a[1])[0]; bd.material_override = OrangAsli.ambil(a[1])[1]; bd.lod_bias = 4
		else: Bahan.pasang(o, {"baju": Color(.75, .2, .15), "celana": Color(.15, .25, .5), "kulit": Color(.86, .63, .47)}); o.find_child("helm", true, false).visible = false
		var p: AnimationPlayer = o.find_children("*", "AnimationPlayer", true, false)[0]; var g: String = gr[b % gr.size()] if gr.size() > 1 else a[2]; p.play(g); p.seek((float(i) / n) if g.begins_with("Jalan") or g.begins_with("Lari") else p.current_animation_length * i / n, true); p.pause()
		if "_" in g and g.get_slice("_", 0) in ["Naik", "Kemudi", "Henti"]: var m: Node3D = load("res://aset/model/%s.glb" % g.get_slice("_", 1)).instantiate(); Bahan.pasang(m, {"cat": Color(.8, .8, .8)}); o.add_child(m); m.rotation.y = -PI / 2; m.find_child("stang", true, false).visible = true
		o.position = Vector3((i - (n - 1) / 2.0) * 7.6 / n, 1.05 - b * 2.1, 0); o.rotation.y = PI / 2 if b == 0 or gr.size() > 1 else 0.0; o.rotation.y -= sudut
	for f in 5: await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(a[0]); get_tree().quit()
