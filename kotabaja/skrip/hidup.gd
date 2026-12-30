class_name Hidup extends Node3D
## Benda bergerak di dalam tempat: lembaran baja menyala, derek, percikan, asap, api obor, dan kapal yang berlayar.
var dunia: Dunia; var utama: Node; var _ada := {}; var _t := 0.0; var _jam := 0.0; var _kabut: ImageTexture; var kapal: Array = []
func siap(d: Dunia, u: Node) -> void:
	dunia = d; utama = u; var im := Image.create_empty(64, 64, false, Image.FORMAT_RGBA8); var R := RandomNumberGenerator.new(); R.seed = 3; var B: Array = []
	for i in 9: B.append(Vector3(R.randf_range(18, 46), R.randf_range(18, 46), R.randf_range(9, 18)))
	for y in 64: for x in 64:
		var a := 0.0
		for b: Vector3 in B: a = maxf(a, 1.0 - Vector2(x - b.x, y - b.y).length() / b.z)
		im.set_pixel(x, y, Color(1, 1, 1, clampf(a * 1.3, 0, 1)))
	im.generate_mipmaps(); _kabut = ImageTexture.create_from_image(im)
	if ResourceLoader.exists("res://aset/dunia/kapal.glb"):   # kapal lain di laut: ulang-alik pelan antara dermaga dan ujung laut
		var s: Node = load("res://aset/dunia/kapal.glb").instantiate()
		for L in dunia.D.get("layar", []):
			var n := Node3D.new(); add_child(n)
			for m: MeshInstance3D in s.find_children("*", "MeshInstance3D", true, false): var k := MeshInstance3D.new(); k.mesh = m.mesh; k.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; n.add_child(k); dunia._pasang(k.mesh)
			kapal.append([n, L])
		s.free()
func _bahan(c: Color, terang := false) -> StandardMaterial3D: var m := StandardMaterial3D.new(); m.albedo_color = c; m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; m.disable_fog = terang; return m
func _balok(ke: Node3D, p: Vector3, u: Vector3, c: Color, terang := false) -> MeshInstance3D: var m := MeshInstance3D.new(); var b := BoxMesh.new(); b.size = u; b.material = _bahan(c, terang); m.mesh = b; m.position = p; m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; m.visibility_range_end = 130.0; ke.add_child(m); return m
func _butir(n: int, umur: float, c0: Color, c1: Color, u0: float, u1: float, naik: float, sebar: float, lebar: float, bobot := 0.0, tambah := false) -> CPUParticles3D:
	var p := CPUParticles3D.new(); p.amount = n; p.lifetime = umur; p.preprocess = umur; p.direction = Vector3.UP; p.spread = sebar; p.initial_velocity_min = naik * .75; p.initial_velocity_max = naik * 1.15; p.gravity = Vector3(.0, bobot, 0) if bobot != 0 else Vector3(-.16, .02, .10) * naik
	p.emission_shape = CPUParticles3D.EMISSION_SHAPE_SPHERE; p.emission_sphere_radius = lebar; p.angle_max = 360; p.scale_amount_min = .85; p.scale_amount_max = 1.2; var k := Curve.new(); k.add_point(Vector2(0, u0 / u1)); k.add_point(Vector2(1, 1)); p.scale_amount_curve = k
	var g := Gradient.new(); g.set_color(0, Color(c0, 0)); g.set_color(1, Color(c1, 0)); g.add_point(.10, c0); g.add_point(.45, c0.lerp(c1, .6)); p.color_ramp = g
	var q := QuadMesh.new(); q.size = Vector2(u1, u1); var m := _bahan(Color.WHITE, tambah); m.vertex_color_use_as_albedo = true; m.albedo_texture = _kabut; m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES; m.cull_mode = BaseMaterial3D.CULL_DISABLED
	if tambah: m.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	q.material = m; p.mesh = q; p.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; p.fixed_fps = 20; return p
func _buat(g: Dictionary) -> Node3D:
	var n := Node3D.new(); add_child(n); var a := Vector3(g.a[0], g.a[1], g.a[2]); var b := Vector3(g.b[0], g.b[1], g.b[2]); n.position = a; var u := b - a; u.y = 0; if u.length() > .1: n.rotation.y = atan2(-u.z, u.x)
	var gelap: bool = utama.atur.malam; var p: CPUParticles3D
	match g.j:
		"bilah": _balok(n, Vector3(0, .05, 0), Vector3(6.5, .24, g.w), Color(1.0, .42, .10) * 1.3, true)
		"derek":
			for s in [-.9, .9]: _balok(n, Vector3(s, .5, 0), Vector3(.45, 1.1, g.w), Color(.78, .54, .05))
			for s in [-1, 1]: _balok(n, Vector3(0, .1, s * (g.w / 2.0 - .4)), Vector3(3.4, .6, .5), Color(.60, .42, .05))
			var k := Node3D.new(); k.name = "troli"; n.add_child(k); _balok(k, Vector3(0, 1.2, 0), Vector3(2.6, .7, 2.2), Color(.30, .32, .35)); var t := _balok(k, Vector3(0, -2.4, 0), Vector3(.08, 6.0, .08), Color(.1, .1, .1)); t.name = "tali"; _balok(k, Vector3(0, -5.6, 0), Vector3(.7, .7, .5), Color(.85, .60, .05))
		"uap": p = _butir(14, 3.4, Color(.9, .92, .94, .20), Color(.9, .92, .94, .05), 1.4, 5.0, 1.5, 24.0, 1.6)
		"asap":
			var c := Color(.86, .87, .88, .50) if g.get("putih") else Color(.62, .60, .58, .42)
			if gelap: c = Color(c.r * .16, c.g * .16, c.b * .19, c.a)
			p = _butir(26, 11.0, c, Color(c, c.a * .5), g.w * 1.6, g.w * 7.0, 3.4, 8.0, g.w * .4)
		"percik": p = _butir(26, .75, Color(1, .75, .30, .9), Color(1, .3, .05, .7), .10, .05, 5.0, 55.0, .3, -9.0, true); n.add_child(_nyala(Color(1, .55, .15, .30), 6.0))
		"las":   # busur las: titik biru-putih yang berkedip, percikan jatuh, asap tipis
			p = _butir(16, .5, Color(1, .86, .55, .95), Color(1, .40, .08, .6), .05, .025, 2.6, 70.0, .04, -9.0, true); var a1 := _nyala(Color(.55, .75, 1.0, .55), 1.1); a1.name = "busur"; n.add_child(a1); var a2 := _nyala(Color(1, 1, 1, 1), .15); a2.name = "inti"; n.add_child(a2)
			var l := OmniLight3D.new(); l.name = "cahaya"; l.light_color = Color(.62, .80, 1.0); l.omni_range = 5.5; l.shadow_enabled = false; l.light_energy = 2.0; l.position = Vector3(0, .35, 0); l.distance_fade_enabled = true; l.distance_fade_begin = 24.0; l.distance_fade_length = 6.0; n.add_child(l)
		"barang":   # barang berjajar di atas ban berjalan
			var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; var b2 := BoxMesh.new(); b2.size = Vector3(g.u[0], g.u[1], g.u[2]); var w2 := StandardMaterial3D.new(); w2.albedo_color = Color(g.c[0], g.c[1], g.c[2]); w2.roughness = .7; b2.material = w2; mm.mesh = b2; mm.instance_count = int(g.n); var h2 := MultiMeshInstance3D.new(); h2.name = "deret"; h2.multimesh = mm; h2.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; h2.custom_aabb = AABB(Vector3(-1, -1, -2), Vector3(u.length() + 2, 2, 4)); n.add_child(h2)
		"api": var b_: float = g.get("w", 1.0); p = _butir(16, .9, Color(1, .62, .16, .85), Color(1, .22, .04, .5), 1.7 * b_, 1.0 * b_, 5.5 * b_, 10.0, .3 * b_, 1.0, true); n.add_child(_nyala(Color(1, .55, .20, .55), (13.0 if gelap else 6.0) * b_))
		"suar":   # sorot mercusuar yang berputar di malam hari
			var pj := MeshInstance3D.new(); pj.name = "sorot"; var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
			for s: float in [1.0, -1.0]: for t: Vector3 in [Vector3(0, 0, 1), Vector3(0, 1, 0)]:
				for v: Array in [[1.0, -.5, .30], [130.0, -7.0, 0.0], [130.0, 7.0, 0.0], [1.0, -.5, .30], [130.0, 7.0, 0.0], [1.0, .5, .30]]: st.set_color(Color(1, .95, .78, v[2])); st.add_vertex(Vector3(v[0] * s, 0, 0) + t * float(v[1]))
			pj.mesh = st.commit(); var bh := _bahan(Color.WHITE, true); bh.vertex_color_use_as_albedo = true; bh.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; bh.blend_mode = BaseMaterial3D.BLEND_MODE_ADD; bh.cull_mode = BaseMaterial3D.CULL_DISABLED; pj.material_override = bh; pj.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; pj.visible = gelap; n.add_child(pj); n.add_child(_nyala(Color(1, .92, .70, .8 if gelap else .25), 9.0 if gelap else 3.0))
	if p: n.add_child(p); p.visibility_range_end = 900.0 if g.j in ["asap", "api", "suar"] else 110.0
	n.set_meta("g", [g, a, b]); return n
func _nyala(c: Color, u: float) -> MeshInstance3D: var m := MeshInstance3D.new(); var q := QuadMesh.new(); q.size = Vector2(u, u); var b := _bahan(c, true); b.albedo_texture = _bulat(); b.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; b.blend_mode = BaseMaterial3D.BLEND_MODE_ADD; b.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED; q.material = b; m.mesh = q; m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; return m
func _bulat() -> GradientTexture2D: var g := GradientTexture2D.new(); g.width = 64; g.height = 64; g.fill = GradientTexture2D.FILL_RADIAL; g.fill_from = Vector2(.5, .5); g.fill_to = Vector2(1, .5); var r := Gradient.new(); r.set_color(0, Color(1, 1, 1, 1)); r.set_color(1, Color(1, 1, 1, 0)); r.add_point(.18, Color(1, 1, 1, .55)); r.add_point(.42, Color(1, 1, 1, .13)); r.add_point(.72, Color(1, 1, 1, .025)); g.gradient = r; return g
func _process(dt: float) -> void:
	_t -= dt; _jam += dt; var P: Vector3 = utama.pemain.global_position
	if _t <= 0:
		_t = .6; var mau := {}
		for t: Dunia.Bagian in dunia.tempat.values():
			if not t.siap: continue
			var G: Array = t.isi.get("gerak", []); for i in G.size(): var g: Dictionary = G[i]; if P.distance_to(Vector3(g.a[0], g.a[1], g.a[2])) < (900.0 if g.j in ["asap", "api", "suar"] else (75.0 if g.j in ["las", "barang"] else 170.0)): mau[t.nama + str(i)] = g
		var W_: Array = dunia.D.get("gerak", []); for i in W_.size(): var g: Dictionary = W_[i]; if P.distance_to(Vector3(g.a[0], g.a[1], g.a[2])) < 700.0: mau["luas" + str(i)] = g
		var tanda: bool = utama.atur.malam; if has_meta("malam") and get_meta("malam") != tanda: for k in _ada.keys(): if _ada[k].get_meta("g")[0].j in ["asap", "api"]: _ada[k].queue_free(); _ada.erase(k)
		set_meta("malam", tanda)
		for k in _ada.keys(): if not mau.has(k): _ada[k].queue_free(); _ada.erase(k)
		var baru := mau.keys().filter(func(k): return not _ada.has(k)); baru.sort_custom(func(a, b): return P.distance_squared_to(Vector3(mau[a].a[0], mau[a].a[1], mau[a].a[2])) < P.distance_squared_to(Vector3(mau[b].a[0], mau[b].a[1], mau[b].a[2])))
		for k in baru.slice(0, 2): _ada[k] = _buat(mau[k])   # yang terdekat dulu
		if baru.size() > 2: _t = .12
	for k in _ada:
		var n: Node3D = _ada[k]; var m: Array = n.get_meta("g"); var g: Dictionary = m[0]
		if g.j == "suar": n.rotation.y = _jam * .55
		elif g.j == "bilah": var f := fposmod(_jam / g.t, 1.0); n.position = (m[1] as Vector3).lerp(m[2], f); n.scale = Vector3(1.0 + f * 1.2, 1.0 - f * .7, 1)
		elif g.j == "las":   # menyala beberapa detik, berhenti sebentar, menyala lagi
			var f := fposmod(_jam + g.t * 2.3, 7.0) < 5.2; var kd := randf_range(.55, 1.0) if f else 0.0; n.get_node("busur").scale = Vector3.ONE * maxf(kd, .01); n.get_node("inti").scale = Vector3.ONE * maxf(kd, .01); n.get_node("cahaya").light_energy = 2.6 * kd; (n.get_child(n.get_child_count() - 1) as CPUParticles3D).emitting = f
		elif g.j == "barang":
			var mm: MultiMesh = n.get_node("deret").multimesh; var L := (m[2] as Vector3).distance_to(m[1]); var f := fposmod(_jam / g.t, 1.0)
			for i in mm.instance_count: mm.set_instance_transform(i, Transform3D(Basis.IDENTITY, Vector3(fposmod(f + float(i) / mm.instance_count, 1.0) * L, g.u[1] / 2.0 + .01, 0)))
		elif g.j == "derek":
			var f := .5 - .5 * cos(_jam / g.t * TAU); f = smoothstep(.1, .9, f); n.position = (m[1] as Vector3).lerp(m[2], f); var tr: Node3D = n.get_node("troli"); tr.position.z = sin(_jam / g.t * TAU * 1.7) * g.w * .28
	for x in kapal:
		var n: Node3D = x[0]; var L: Array = x[1]; var f := fposmod(_jam / L[4] + L[5], 1.0); var z := clampf((absf(f * 2.0 - 1.0) - .04) / .92, 0, 1); var a := Vector3(L[0], 0, L[1]); var b := Vector3(L[2], 0, L[3])
		n.position = a.lerp(b, z) + Vector3(0, sin(_jam * .5 + L[5] * 9.0) * .12, 0); var ar := PI * (1.0 - smoothstep(.48, .52, f) - smoothstep(.98, 1.0, f)); n.rotation = Vector3(sin(_jam * .4 + L[5] * 5.0) * .006, atan2(-(b - a).z, (b - a).x) + ar, 0); n.visible = P.distance_to(n.position) < 2600.0
