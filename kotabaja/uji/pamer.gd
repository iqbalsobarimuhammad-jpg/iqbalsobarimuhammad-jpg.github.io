extends Node3D
## alat lihat model: godot --path . res://uji/pamer.tscn -- <keluaran.png>
func _ready() -> void:
	var e := WorldEnvironment.new(); var v := Environment.new(); var s := Sky.new(); var p := PanoramaSkyMaterial.new(); p.panorama = load("res://aset/langit_siang.hdr"); s.sky_material = p
	v.background_mode = Environment.BG_SKY; v.sky = s; v.tonemap_mode = Environment.TONE_MAPPER_AGX; v.ambient_light_source = Environment.AMBIENT_SOURCE_SKY; e.environment = v; add_child(e)
	var l := DirectionalLight3D.new(); l.rotation_degrees = Vector3(-48, 35, 0); l.shadow_enabled = true; l.light_energy = 1.6; l.directional_shadow_max_distance = 40; add_child(l)
	var t := MeshInstance3D.new(); t.mesh = PlaneMesh.new(); t.mesh.size = Vector2(80, 80); var tm := StandardMaterial3D.new(); Bahan.tekstur(tm, "aspal", 20); t.material_override = tm; add_child(t)
	var kulit := Color(.86, .63, .47); var x := -5.0
	for d in [["pemain", {"baju": Color(.55, .08, .07), "kulit": kulit}, "Idle", 0], ["pria1", {"baju": Color(.75, .75, .72), "kulit": Color(.74, .52, .37)}, "Walk", 0], ["wanita1", {"baju": Color(.12, .12, .16), "kerudung": Color(.62, .42, .42), "kulit": Color(.93, .72, .57)}, "Walk", 0], ["bapak", {"baju": Color(.15, .25, .4), "kulit": Color(.70, .48, .34)}, "Idle_Talking", 0], ["wanita2", {"baju": Color(.8, .72, .58), "kerudung": Color(.2, .24, .3), "kulit": Color(.90, .69, .53)}, "Idle", 0], ["pria2", {"baju": Color(.02, .30, .12), "kulit": kulit, "helm": Color(.02, .3, .12)}, "Idle", 1]]:
		var o := orang(d[0], d[1], d[2], d[3]); o.position = Vector3(x, 0, 0); x += .95
	x = 1.7
	for d in [["matic", "pemain", Color(.75, .05, .04)], ["bebek", "wanita2", Color(.03, .08, .2)], ["sport", "pemain", Color(.7, .03, .03)]]:
		var m: Node3D = load("res://aset/model/%s.glb" % d[0]).instantiate(); Bahan.pasang(m, {"cat": d[2]}); m.position = Vector3(x, 0, 0); m.rotation.y = -PI / 2 + .75; add_child(m); x += 1.7
		var o := orang(d[1], {"baju": Color(.1, .12, .14), "kulit": kulit, "kerudung": Color(.5, .2, .25)}, "Motor_" + d[0], 1); o.position = m.position; o.rotation.y = m.rotation.y + PI / 2
	var c := Camera3D.new(); add_child(c); var kam: Array = [[Vector3(-2.6, 1.35, 4.4), Vector3(-2.6, .95, 0), 42], [Vector3(-3.55, 1.6, 1.35), Vector3(-3.55, 1.5, 0), 40], [Vector3(3.6, 1.5, 4.6), Vector3(3.3, .8, 0), 45]]; c.current = true
	var i := 0
	for k in kam:
		c.position = k[0]; c.look_at(k[1]); c.fov = k[2]
		for f in 6: await RenderingServer.frame_post_draw
		get_viewport().get_texture().get_image().save_png(OS.get_cmdline_user_args()[0] + str(i) + ".png"); i += 1
	get_tree().quit()
func orang(n: String, w: Dictionary, g: String, helm: int) -> Node3D:
	var o: Node3D = load("res://aset/orang/%s.glb" % n).instantiate(); add_child(o); Bahan.pasang(o, w); var a: AnimationPlayer = o.find_children("*", "AnimationPlayer", true, false)[0]
	o.find_child("helm", true, false).visible = helm == 1
	for q in o.find_child("badan", true, false).mesh.get_surface_count():
		if helm and o.find_child("badan", true, false).mesh.surface_get_material(q).resource_name == "rambut": pass
	if not a.has_animation(g): print(n, a.get_animation_list()); return o
	a.play(g); a.seek(.35, true); return o
