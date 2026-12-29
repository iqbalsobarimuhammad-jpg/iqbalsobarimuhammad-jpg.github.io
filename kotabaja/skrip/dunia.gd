class_name Dunia extends Node3D
## Kota: jaring dari kota.glb, benda berulang lewat MultiMesh, tinggi tanah, dinding.
var D: Dictionary; var pusat: Vector2; var radius: float
var _t: PackedByteArray; var _n: int; var _u: float; var _x: float; var _z: float
var bahan := {}; var daun_mm: Array[MultiMeshInstance3D] = []; var kecil_mm: Array[MultiMeshInstance3D] = []
var gabung: ShaderMaterial; var kilau: MultiMeshInstance3D; var halo: MultiMeshInstance3D
const PEPOHONAN := ["rindang_a", "rindang_b", "sirip", "glodokan", "palem", "palem_kecil", "perdu", "rumput", "jauh"]
const JARAK := {"rumput": 60.0, "perdu": 90.0, "bola": 95.0, "bangku": 95.0, "sampah": 90.0, "pembatas": 160.0, "gerobak": 130.0, "lampu_hias": 190.0, "rambu_parkir": 130.0, "rambu_larang": 130.0, "palem_kecil": 220.0}
const KELUAR := [Vector2(-7.1, -41.9), Vector2(26.5, -40.2), Vector2(23.2, -53.9)]   # celah untuk mobil keluar dari plaza
func _ready() -> void:
	D = JSON.parse_string(FileAccess.get_file_as_string("res://aset/dunia/dunia.json")); pusat = Vector2(D.pusat[0], D.pusat[1]); radius = D.radius
	_t = FileAccess.get_file_as_bytes("res://aset/dunia/tinggi.bin"); _n = int(D.tinggi.n); _u = D.tinggi.u; _x = D.tinggi.x; _z = D.tinggi.z
	for n in ["bola", "perdu"]: D.letak[n] = D.letak[n].filter(func(a): return not KELUAR.any(func(k): return k.distance_to(Vector2(a[0], a[2])) < 3.0))
	var L: Array = D.lampu_peta; RenderingServer.global_shader_parameter_set("lampu_area", Vector4(L[0], L[1], L[2], 0))
	gabung = ShaderMaterial.new(); gabung.shader = load("res://aset/shader/gabung.gdshader")
	_kota(); _benda(); _dinding(); _cahaya()
func tinggi(x: float, z: float) -> float:
	var a := (x - _x) / _u - .5; var b := _n - 1 - ((z - _z) / _u - .5); var i := int(floor(a)); var j := int(floor(b))
	if i < 0 or j < 0 or i >= _n - 1 or j >= _n - 1: return 0.0
	var p := a - i; var q := b - j; var k := j * _n + i
	return (lerpf(lerpf(_t[k], _t[k + 1], p), lerpf(_t[k + _n], _t[k + _n + 1], p), q)) * .02
func _shader(n: String, p: Dictionary) -> ShaderMaterial:
	var m := ShaderMaterial.new(); m.shader = load("res://aset/shader/%s.gdshader" % n)
	for k in p: m.set_shader_parameter(k, p[k])
	return m
func _tex(n: String) -> Texture: return load("res://aset/tekstur/" + n)
func _bahan(n: String) -> Material:
	if bahan.has(n): return bahan[n]
	var m: ShaderMaterial
	match n:
		"lantai": m = _shader("lantai", {"t_warna": _tex("lapis_lantai.jpg"), "t_normal": _tex("lapis_lantai_n.jpg")})
		"atap": m = _shader("atap", {"t_warna": _tex("lapis_atap.jpg")})
		"kabel": m = _shader("benda", {"warna": Color(.05, .05, .055), "kasar": .7})
		"gedung": m = _shader("gedung", {"t_warna": _tex("muka_w.jpg"), "t_nyala": _tex("muka_e.jpg"), "kuat": 1.5, "ambang": .42})
		"papan": m = _shader("gedung", {"t_warna": _tex("papan.jpg"), "t_nyala": _tex("papan.jpg"), "kuat": 1.25, "ambang": .55, "kaca": 0.0, "detail": false})
		"marka": m = _shader("marka", {}); m.render_priority = 1
		"daun_kartu": m = _shader("daun", {"t_warna": _tex("daun_atlas.png")})
		"kulit_kayu": m = _shader("benda", {"t_warna": _tex("kulit_kayu.jpg"), "warna": Color(.62, .55, .48), "kasar": .95})
	bahan[n] = m; return m
func _pasang(m: Mesh) -> void:
	for i in m.get_surface_count():
		var a := m.surface_get_material(i)
		if a: m.surface_set_material(i, _bahan(a.resource_name))
func _kota() -> void:
	var s: Node = load("res://aset/dunia/kota.glb").instantiate()
	for m: MeshInstance3D in s.find_children("*", "MeshInstance3D", true, false):
		_pasang(m.mesh); var n: String = m.name; m.owner = null; m.get_parent().remove_child(m); add_child(m)
		var datar := n.begins_with("lantai") or n.begins_with("marka") or n.begins_with("kerb") or n.begins_with("kabel") or n.begins_with("jauh")
		if datar: m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		if n.begins_with("kabel") or n.begins_with("marka") or n.begins_with("kerb"): m.visibility_range_end = 230.0; kecil_jaring.append(m)
	s.free()
	for n in ["gundukan", "menara"]:
		var m := MeshInstance3D.new(); m.mesh = load("res://aset/gabung/landmark_%s.res" % n); m.material_override = gabung; m.position = Vector3(pusat.x, 0, pusat.y); add_child(m); m.name = "Landmark_" + n; if n == "menara": m.set_instance_shader_parameter("sorot", 1.0)
var kecil_jaring: Array[MeshInstance3D] = []
func _jaring_benda(n: String) -> Mesh:
	if n in PEPOHONAN: return _pohon[n]
	return load("res://aset/gabung/perabot_%s.res" % n)
var _pohon := {}
func _benda() -> void:
	var s: Node = load("res://aset/model/pohon.glb").instantiate()
	for m: MeshInstance3D in s.find_children("*", "MeshInstance3D", true, false): _pasang(m.mesh); _pohon[str(m.name)] = m.mesh
	s.free()
	for n: String in D.letak:
		var petak := {}; var u := 260.0 if n in ["jauh", "tiang_listrik", "lampu_jalan"] else (70.0 if n == "lampu_hias" else 120.0)
		for a: Array in D.letak[n]: petak.get_or_add(Vector2i(floori(a[0] / u), floori(a[2] / u)), []).append(a)
		for k in petak:
			var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.mesh = _jaring_benda(n); mm.instance_count = petak[k].size(); var tengah := Vector3(k.x * u + u / 2, 0, k.y * u + u / 2)
			for i in petak[k].size(): var a: Array = petak[k][i]; mm.set_instance_transform(i, Transform3D(Basis(Vector3.UP, a[3]).scaled(Vector3.ONE * a[4]), Vector3(a[0], a[1], a[2]) - tengah))
			var h := MultiMeshInstance3D.new(); h.multimesh = mm; h.position = tengah; add_child(h)
			if n in PEPOHONAN: daun_mm.append(h)
			else: h.material_override = gabung
			if JARAK.has(n): h.visibility_range_end = JARAK[n] + 60.0; h.set_meta("jarak", JARAK[n] + 60.0); kecil_mm.append(h)
			if n in ["rumput", "bola", "jauh", "perdu"]: h.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
func _dinding() -> void:
	var b := StaticBody3D.new(); b.collision_layer = 2; b.collision_mask = 0; add_child(b); var F := PackedVector3Array()
	var seg := func(ax: float, az: float, bx: float, bz: float, h: float, lo := -1.0): for v in [[ax, lo, az], [bx, lo, bz], [bx, h, bz], [ax, lo, az], [bx, h, bz], [ax, h, az]]: F.append(Vector3(v[0], v[1], v[2]))
	for d in D.dinding: seg.call(d[0], -d[1], d[2], -d[3], 5.0)
	for i in 24: var a := TAU * i / 24; var c := TAU * (i + 1) / 24; seg.call(pusat.x + cos(a) * 3.7, pusat.y + sin(a) * 3.7, pusat.x + cos(c) * 3.7, pusat.y + sin(c) * 3.7, 9.0)
	var s := ConcavePolygonShape3D.new(); s.backface_collision = true; s.set_faces(F); var cs := CollisionShape3D.new(); cs.shape = s; b.add_child(cs)
	var ukur := {"lampu_hias": .16, "lampu_jalan": .16, "tiang_listrik": .18, "bola": .27, "rindang_a": .3, "rindang_b": .34, "sirip": .32, "glodokan": .2, "palem": .3, "palem_kecil": .22, "sampah": .34, "rambu_parkir": .08, "rambu_larang": .08}
	for n: String in ukur:
		var c := CylinderShape3D.new(); c.radius = ukur[n]; c.height = 3.0 if n != "bola" else .8
		for a in D.letak.get(n, []): var k := CollisionShape3D.new(); k.shape = c; k.position = Vector3(a[0], a[1] + c.height / 2, a[2]); b.add_child(k)
	for q in [["bangku", Vector3(1.7, .9, .8)], ["gerobak", Vector3(2.0, 2.2, 1.2)], ["pembatas", Vector3(1.2, .9, .5)]]:
		var c := BoxShape3D.new(); c.size = q[1]
		for a in D.letak.get(q[0], []): var k := CollisionShape3D.new(); k.shape = c; k.position = Vector3(a[0], a[1] + c.size.y / 2, a[2]); k.rotation.y = a[3]; b.add_child(k)
## dua gambar saja untuk semua kilau dan halo lampu kota
static func mm_lampu(n: int, sh: String) -> MultiMeshInstance3D:
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_colors = true; mm.use_custom_data = true; var q := QuadMesh.new(); q.size = Vector2(2, 2); mm.mesh = q; mm.instance_count = n
	var h := MultiMeshInstance3D.new(); h.multimesh = mm; var m := ShaderMaterial.new(); m.shader = load("res://aset/shader/%s.gdshader" % sh); m.render_priority = 3; h.material_override = m; h.custom_aabb = AABB(Vector3(-900, -10, -900), Vector3(1800, 80, 1800)); h.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; return h
func _cahaya() -> void:
	var L: Array = D.lampu; kilau = mm_lampu(L.size() + 90, "kilau"); halo = mm_lampu(L.size() + 90, "halo"); add_child(kilau); add_child(halo); var i := 0
	for l in L:
		var toko: bool = l[1] < 3.0; var t := Transform3D(Basis.IDENTITY, Vector3(l[0], l[1] + (0.0 if toko else .1), l[2])); var w := Color(l[3], l[4], l[5]) * (1.0 if not toko else .8)
		for m in [kilau, halo]: m.multimesh.set_instance_transform(i, t); m.multimesh.set_instance_color(i, w); m.multimesh.set_instance_custom_data(i, Color(2.4 if toko else (1.0 if l[1] < 6 else 1.3), 0.0 if toko else (.85 if l[1] < 6 else 1.5), 0, 0))
		i += 1
	# mahkota menara: lampu warna-warni
	for k in 90:
		for m in [kilau, halo]: m.multimesh.set_instance_transform(L.size() + k, Transform3D(Basis.IDENTITY, Vector3(0, -50, 0))); m.multimesh.set_instance_color(L.size() + k, Color.BLACK); m.multimesh.set_instance_custom_data(L.size() + k, Color(1, .5, 0, 0))
	bebas = L.size()
var bebas := 0; var _w := 0.0
## 42 lampu menara (7 tingkat x 6) berubah warna perlahan, sisanya untuk kendaraan
func _process(dt: float) -> void:
	_w += dt
	if not kilau.visible: return
	for t in 7:
		var c := Color.from_hsv(fposmod(_w * .035 + t * .13, 1.0), .85, 1.0)
		for k in 6: var a := TAU * (k + .5 * (t % 2)) / 6; var i := bebas + t * 6 + k; halo.multimesh.set_instance_transform(i, Transform3D(Basis.IDENTITY, Vector3(pusat.x + cos(a) * 3.1, 8.6 + t * 2.35, pusat.y + sin(a) * 3.1))); halo.multimesh.set_instance_color(i, c); halo.multimesh.set_instance_custom_data(i, Color(1, 1.9, 0, 0))
func lampu_bebas(k: int, p: Vector3, w: Color, besar: float, lebar := 1.0) -> void:
	var i := bebas + 42 + k
	if k >= 48: return
	for m in [kilau, halo]: m.multimesh.set_instance_transform(i, Transform3D(Basis.IDENTITY, p)); m.multimesh.set_instance_color(i, w); m.multimesh.set_instance_custom_data(i, Color(lebar, besar, 0, 0))
