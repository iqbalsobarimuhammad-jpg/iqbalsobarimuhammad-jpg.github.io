class_name Dunia extends Node3D
## Kota dimuat per petak 240 m di sekitar pemain, gedung yang bisa dimasuki dimuat sendiri-sendiri.
## Berkas dibaca di utas lain, lalu dipasang sedikit demi sedikit supaya gambar tidak tersendat.
var D: Dictionary; var pusat: Vector2; var radius: float; var U := 240.0; var mutu := 1; var malam := false
var bahan := {}; var gabung: ShaderMaterial; var kilau: MultiMeshInstance3D; var halo: MultiMeshInstance3D
const PEPOHONAN := ["rindang_a", "rindang_b", "sirip", "glodokan", "palem", "palem_kecil", "perdu", "rumput", "jauh"]
const JARAK := {"rumput": 60.0, "perdu": 90.0, "bola": 95.0, "bangku": 95.0, "sampah": 90.0, "pembatas": 160.0, "gerobak": 130.0, "lampu_hias": 190.0, "rambu_parkir": 130.0, "rambu_larang": 130.0, "palem_kecil": 220.0}
const KELUAR := [Vector2(-7.1, -41.9), Vector2(26.5, -40.2), Vector2(23.2, -53.9)]   # celah untuk mobil keluar dari plaza
const MUAT := [480.0, 640.0, 800.0, 380.0]; const KISI := 24.0
class Bagian:
	var k: Vector2i          # nomor petak; tempat memakai nama
	var nama := ""
	var simpul: Node3D
	var isi := {}            # hasil bacaan utas lain
	var T := PackedByteArray()
	var lampu: Image
	var tugas := -1
	var jalur := ""          # berkas jaring, kosong = tidak ada atau sudah diambil
	var siap := false        # tinggi dan pijakan sudah bisa dipakai
	var antre := 0
	var sel: Array = []      # sel kisi pijakan yang diisi bagian ini
	var ruang: Array = []    # [simpul, jenis, kotak]
	var kecil: Array = []    # [gambar, jarak]
	func beres() -> bool: return siap and jalur == "" and antre == 0
var petak := {}; var tempat := {}; var _ada := {}; var _jaring := {}; var _kerja: Array = []; var _pijak := {}; var _lingkar: Array = []; var _garis: Array = []
func _ready() -> void:
	D = JSON.parse_string(FileAccess.get_file_as_string("res://aset/dunia/dunia.json")); pusat = Vector2(D.pusat[0], D.pusat[1]); radius = D.radius; U = D.ukuran
	for k in D.petak: _ada[Vector2i(k[0], k[1])] = true
	for k in D.berjaring: _jaring[Vector2i(k[0], k[1])] = true
	_lingkar = [[pusat, radius]]; for l in D.lingkar: _lingkar.append([Vector2(l[0], l[1]), float(l[2])])
	for w in D.wilayah: for i in w[0].size() - 1: _garis.append([Vector2(w[0][i][0], w[0][i][1]), Vector2(w[0][i + 1][0], w[0][i + 1][1]), float(w[1])])
	gabung = ShaderMaterial.new(); gabung.shader = load("res://aset/shader/gabung.gdshader"); _siapkan_landai(); _siapkan_laut(); _tetap(); _cahaya()
func _exit_tree() -> void:
	for p in petak.values() + tempat.values(): if p.tugas >= 0: WorkerThreadPool.wait_for_task_completion(p.tugas); p.tugas = -1
# ---------------------------------------------------------------- tinggi tanah, pijakan, batas wilayah
var _rl := Rect2(); var _ld: Array = [0.0, 0.0, 1.0, 0.0, 0.0]; var _landai := Curve.new(); var _landai_p := 1.0
func _siapkan_landai() -> void:
	for l in D.get("landai", []):
		_ld = l; var h: Array = l[5]; _landai_p = h[-2]; _landai.min_value = -5.0; _landai.max_value = 1.0; for i in range(0, h.size(), 2): _landai.add_point(Vector2(h[i] / _landai_p, h[i + 1]), 0, 0, Curve.TANGENT_LINEAR, Curve.TANGENT_LINEAR)
		var a := Vector2(l[0], l[1]); var d := Vector2(l[2], l[3]); var n := Vector2(-d.y, d.x) * float(l[4]); _rl = Rect2(a + n, Vector2.ZERO).expand(a - n).expand(a + n + d * _landai_p).expand(a - n + d * _landai_p)
## seberapa dalam kaki terendam air laut di pantai (0 = kering)
func rendam(P: Vector3) -> float: return maxf(0.0, -1.5 - P.y) if P.y < -1.5 and laut_di(P.x, P.z) > -40.0 else 0.0
## laut: x = jarak ke garis pantai (positif di air, negatif di darat), y = jarak ke tepi laut yang digambar (alat/laut.py)
var _lb := PackedByteArray(); var _lh := PackedFloat32Array()
func _siapkan_laut() -> void: var b := FileAccess.get_file_as_bytes("res://aset/dunia/laut.bin"); _lh = b.slice(0, 20).to_float32_array(); _lb = b.slice(20).decompress_dynamic(-1, FileAccess.COMPRESSION_GZIP)
func laut_(x: float, z: float) -> Vector2:
	var a := (x - _lh[0]) / _lh[2]; var b := (z - _lh[1]) / _lh[2]; var w := int(_lh[3]); var i := floori(a); var j := floori(b); if i < 0 or j < 0 or i >= w - 1 or j >= int(_lh[4]) - 1: return Vector2(-250, 0)
	var c := (j * w + i) * 2; var p := a - i; var q := b - j; var d := c + w * 2; return Vector2((lerpf(lerpf(_lb[c], _lb[c + 2], p), lerpf(_lb[d], _lb[d + 2], p), q) - 128.0) * 2.0, lerpf(lerpf(_lb[c + 1], _lb[c + 3], p), lerpf(_lb[d + 1], _lb[d + 3], p), q) * 4.0)
func laut_di(x: float, z: float) -> float: return laut_(x, z).x
var _kt := Vector2i(99999, 0); var _tt := PackedByteArray(); var _nt := 0
func tinggi(x: float, z: float) -> float:
	if x < -6200.0 and _rl.has_point(Vector2(x, z)):   # pasir pantai menurun sampai di bawah muka laut
		var s: float = (x - _ld[0]) * _ld[2] + (z - _ld[1]) * _ld[3]
		if s > 0.0 and absf((x - _ld[0]) * _ld[3] - (z - _ld[1]) * _ld[2]) < _ld[4]: return _landai.sample(s / _landai_p) - clampf((s - 30.0) * .11, 0.0, 2.4)   # makin ke tengah makin dalam, sampai harus berenang
	var k := Vector2i(floori(x / U), floori(z / U))
	if k != _kt: _kt = k; _la = _berlaut(k); var p: Bagian = petak.get(k); _tt = p.T if p and p.siap else PackedByteArray(); _nt = int(sqrt(_tt.size()))
	if _nt == 0: return -5.0 if _la and laut_(x, z).x > 0.0 else 0.0
	var a := (x - k.x * U) * 2.0 + .5; var b := (z - k.y * U) * 2.0 + .5; var i := int(a); var j := int(b); var c := j * _nt + i; var p := a - i; var q := b - j
	var t := lerpf(lerpf(_tt[c], _tt[c + 1], p), lerpf(_tt[c + _nt], _tt[c + _nt + 1], p), q) * .02
	if _la and t < .06: var d := laut_(x, z).x; if d > 0.0: return -1.7 - minf(d * .8, 3.3)   # dasar laut
	return t
var _la := false; var _ln := {}
## apakah petak ini berisi air laut
func _berlaut(k: Vector2i) -> bool:
	if _ln.has(k): return _ln[k]
	var ya := false
	for i in 13: for j in 13: if laut_((k.x + i / 12.0) * U, (k.y + j / 12.0) * U).x > -20.0: ya = true
	_ln[k] = ya; return ya
## tinggi pijakan bagi sesuatu yang kakinya di y: lantai di atasnya hanya terhitung kalau sudah setinggi itu
func tinggi_di(x: float, z: float, y: float) -> float:
	var t := tinggi(x, z); var L = _pijak.get(Vector2i(floori(x / KISI), floori(z / KISI)))
	if L == null: return t
	for a: PackedFloat32Array in L:   # [ax, az, dx, dz, panjang, ha, hb, setengah lebar]
		var u := x - a[0]; var v := z - a[1]; var s := u * a[2] + v * a[3]
		if s < 0.0 or s > a[4] or absf(u * a[3] - v * a[2]) > a[7]: continue
		var h := lerpf(a[5], a[6], s / a[4]); if h <= y + .6 and h > t: t = h
	return t
func _tambah_pijakan(p: Bagian, L: Array) -> void:
	for a in L:
		var A := Vector2(a[0], a[1]); var B := Vector2(a[2], a[3]); var d := B - A; var j := d.length(); if j < .01: continue
		d /= j; var e := PackedFloat32Array([A.x, A.y, d.x, d.y, j, a[4], a[5], a[6]]); var n: Vector2 = Vector2(-d.y, d.x) * float(a[6]); var r := Rect2(A + n, Vector2.ZERO).expand(A - n).expand(B + n).expand(B - n)
		for i in range(floori(r.position.x / KISI), floori(r.end.x / KISI) + 1): for m in range(floori(r.position.y / KISI), floori(r.end.y / KISI) + 1): var k := Vector2i(i, m); _pijak.get_or_add(k, []).append(e); p.sel.append([k, e])
## eskalator menggeser orang yang berdiri di atasnya
func eskalator(P: Vector3) -> Vector3:
	for t: Bagian in tempat.values():
		if t.siap: for e in t.isi.esk:
			var A := Vector2(e[0], e[1]); var d := Vector2(e[2], e[3]) - A; var j := d.length(); d /= j; var q := Vector2(P.x, P.z) - A; var s := q.dot(d)
			if s > .2 and s < j - .1 and absf(q.cross(d)) < float(e[6]) + .05 and absf(tinggi_di(P.x, P.z, P.y) - P.y) < .5 and absf(clampf(remap(s, 1.1, j - 1.1, e[4], e[5]), minf(e[4], e[5]), maxf(e[4], e[5])) - P.y) < .7: return Vector3(d.x, 0, d.y) * .95
	return Vector3.ZERO
## laut boleh dilayari sampai dekat tepi luarnya
func darat_boleh(q: Vector2) -> bool: return _batas(q).distance_squared_to(q) < 1e-5
func batas(q: Vector2) -> Vector2: var n := laut_(q.x, q.y); return q if n.x > 0.0 and n.y > 24.0 else _batas(q)
## titik terdekat yang masih di dalam wilayah main
func _batas(q: Vector2) -> Vector2:
	var j := INF; var dekat := q
	for l in _lingkar: var k: Vector2 = l[0] + (q - l[0]).limit_length(l[1]); var r := k.distance_squared_to(q); if r < j: j = r; dekat = k; if r == 0.0: return q
	for g in _garis: var c := Geometry2D.get_closest_point_to_segment(q, g[0], g[1]); var k := c + (q - c).limit_length(g[2]); var r := k.distance_squared_to(q); if r < j: j = r; dekat = k; if r < 1e-6: return q
	return dekat
# ---------------------------------------------------------------- bahan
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
		"rel": m = _shader("benda", {"kasar": .4, "metal": .6})
		"gedung": m = _shader("gedung", {"t_warna": _tex("muka_w.jpg"), "t_nyala": _tex("muka_e.jpg"), "kuat": 1.5, "ambang": .42})
		"papan": m = _shader("gedung", {"t_warna": _tex("papan.jpg"), "t_nyala": _tex("papan.jpg"), "kuat": 1.25, "ambang": .55, "kaca": 0.0, "detail": false})
		"marka": m = _shader("marka", {}); m.render_priority = 1
		"daun_kartu": m = _shader("daun", {"t_warna": _tex("daun_atlas.png")})
		"kulit_kayu": m = _shader("benda", {"t_warna": _tex("kulit_kayu.jpg"), "warna": Color(.62, .55, .48), "kasar": .95})
		"dalam": m = _shader("dalam", {"t_warna": _tex("lapis_dalam.jpg")})
		"tanda": m = _shader("tanda", {"t_warna": _tex("tanda.jpg")})
		"bayang": m = _shader("bayang", {}); m.render_priority = 1
		"kaca_ruang": m = _shader("kaca_ruang", {}); m.render_priority = 2
		"kaca_gedung": m = _shader("kaca_gedung", {})
		"laut": m = _shader("laut", {})
		"buih": m = _shader("buih", {}); m.render_priority = 1
		_: push_error("bahan tidak dikenal: " + n)
	bahan[n] = m; return m
func _pasang(m: Mesh) -> void:
	for i in m.get_surface_count():
		var a := m.surface_get_material(i)
		if a and not a is ShaderMaterial: m.surface_set_material(i, _bahan(a.resource_name))
# ---------------------------------------------------------------- yang selalu ada
var _pohon := {}; var _benda := {}
func _tetap() -> void:
	var s: Node = load("res://aset/model/pohon.glb").instantiate()
	for m: MeshInstance3D in s.find_children("*", "MeshInstance3D", true, false): _pasang(m.mesh); _pohon[str(m.name)] = m.mesh
	s.free()
	_model("masjid_masjid", Vector3(D.masjid.p[0], 0, D.masjid.p[1]), D.masjid.a, -.48, "Masjid")
	for w in D.tulisan: _model("masjid_%s" % w.n, Vector3(w.p[0], .24, w.p[1]), w.a, -.8).visibility_range_end = 260.0
	_model("landmark_gundukan", Vector3(pusat.x, 0, pusat.y), 0.0, 0.0, "Landmark_gundukan"); _model("landmark_menara", Vector3(pusat.x, 0, pusat.y), 0.0, 1.0, "Landmark_menara")
	# tanah di bawah segalanya, laut, tebing pantai, dan bukit: tidak ada lubang di luar petak yang termuat
	var ds: Node = (load("res://aset/dunia/dasar.glb") as PackedScene).instantiate()
	for m: MeshInstance3D in ds.find_children("*", "MeshInstance3D", true, false): m.owner = null; m.get_parent().remove_child(m); _pasang(m.mesh); m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(m)
	ds.free()
	var F := PackedVector3Array(); for i in 24: var p := TAU * i / 24; var c := TAU * (i + 1) / 24; _seg(F, pusat.x + cos(p) * 3.7, pusat.y + sin(p) * 3.7, pusat.x + cos(c) * 3.7, pusat.y + sin(c) * 3.7, -1.0, -1.0, 9.0, 9.0)
	add_child(_tembok(F, 2))
func _model(f: String, p: Vector3, a: float, sorot: float, nama := "") -> MeshInstance3D:
	var m := MeshInstance3D.new(); m.mesh = load("res://aset/gabung/%s.res" % f); m.material_override = gabung; add_child(m); m.position = p; m.rotation.y = a; m.set_instance_shader_parameter("sorot", sorot); if nama != "": m.name = nama
	return m
func _jaring_benda(n: String) -> Mesh:
	if n in PEPOHONAN: return _pohon[n]
	if not _benda.has(n): _benda[n] = load("res://aset/gabung/perabot_%s.res" % n)
	return _benda[n]
static func _seg(F: PackedVector3Array, ax: float, az: float, bx: float, bz: float, la: float, lb: float, ha: float, hb: float) -> void: F.append(Vector3(ax, la, az)); F.append(Vector3(bx, lb, bz)); F.append(Vector3(bx, hb, bz)); F.append(Vector3(ax, la, az)); F.append(Vector3(bx, hb, bz)); F.append(Vector3(ax, ha, az))
static func _tembok(F: PackedVector3Array, lapis: int) -> StaticBody3D:
	var b := StaticBody3D.new(); b.collision_layer = lapis; b.collision_mask = 0; var s := ConcavePolygonShape3D.new(); s.backface_collision = true; s.set_faces(F); var o := b.create_shape_owner(b); b.shape_owner_add_shape(o, s); return b
# ---------------------------------------------------------------- membaca berkas (di utas lain; tidak menyentuh simpul)
const UKUR := {"lampu_hias": .16, "lampu_jalan": .16, "tiang_listrik": .18, "bola": .27, "rindang_a": .3, "rindang_b": .34, "sirip": .32, "glodokan": .2, "palem": .3, "palem_kecil": .22, "sampah": .34, "rambu_parkir": .08, "rambu_larang": .08}
const BALOK := {"bangku": Vector3(1.7, .9, .8), "gerobak": Vector3(2.0, 2.2, 1.2), "pembatas": Vector3(1.2, .9, .5)}
func _baca(p: Bagian) -> void:
	var b := FileAccess.get_file_as_bytes("res://aset/dunia/%s.bin" % (("petak/%d_%d" % [p.k.x, p.k.y]) if p.nama == "" else "tempat/" + p.nama)); var a := b.decode_u32(0); var t := b.decode_u32(4); var l := b.decode_u32(8)
	var d: Dictionary = JSON.parse_string(b.slice(12, 12 + a).decompress_dynamic(-1, FileAccess.COMPRESSION_GZIP).get_string_from_utf8())
	if t: p.T = b.slice(12 + a, 12 + a + t).decompress_dynamic(-1, FileAccess.COMPRESSION_GZIP)
	if l: p.lampu = Image.new(); p.lampu.load_webp_from_buffer(b.slice(12 + a + t)); p.lampu.convert(Image.FORMAT_RGB8)
	var F := PackedVector3Array(); for s in d.get("dinding", []): _seg(F, s[0], s[1], s[2], s[3], -1.0, -1.0, 5.0, 5.0)
	for s in d.get("dinding3", []): _seg(F, s[0], s[1], s[2], s[3], s[4], s[5], s[6], s[7])
	d.tembok = F; var G := PackedVector3Array()
	for s in d.get("langit", []): var q := [Vector3(s[0], s[8], s[1]), Vector3(s[2], s[8], s[3]), Vector3(s[4], s[8], s[5]), Vector3(s[6], s[8], s[7])]; for i in [0, 1, 2, 0, 2, 3]: G.append(q[i])
	d.atap = G; var M := []; var K := []
	for n: String in d.get("letak", {}):
		var L: Array = d.letak[n]; if n in ["bola", "perdu"] and p.k in [Vector2i(-1, -1), Vector2i(0, -1)]: L = L.filter(func(e): return not KELUAR.any(func(k): return k.distance_to(Vector2(e[0], e[2])) < 3.0))
		var sel := {}; var u := 240.0 if n in ["jauh", "tiang_listrik", "lampu_jalan"] else (80.0 if n == "lampu_hias" else 120.0)
		for e in L: sel.get_or_add(Vector2i(floori(e[0] / u), floori(e[2] / u)), []).append(e)
		for c in sel:
			var B := PackedFloat32Array(); var o := Vector3(c.x * u + u / 2, 0, c.y * u + u / 2)
			for e in sel[c]: var x := Basis(Vector3.UP, e[3]).scaled(Vector3.ONE * e[4]); B.append_array([x.x.x, x.y.x, x.z.x, e[0] - o.x, x.x.y, x.y.y, x.z.y, e[1], x.x.z, x.y.z, x.z.z, e[2] - o.z])
			M.append([n, o, B])
		if UKUR.has(n) or BALOK.has(n): for e in L: K.append([n, Transform3D(Basis(Vector3.UP, e[3]), Vector3(e[0], e[1], e[2]))])
	d.banyak = M; d.keras = K; d.erase("letak"); d.erase("dinding"); d.erase("dinding3"); d.erase("langit"); p.isi = d
# ---------------------------------------------------------------- memuat & melepas
func _minta(p: Bagian) -> void:
	p.simpul = Node3D.new(); add_child(p.simpul); p.tugas = WorkerThreadPool.add_task(_baca.bind(p)); if p.nama != "" or _jaring.has(p.k): p.jalur = "res://aset/dunia/%s.glb" % (("petak/%d_%d" % [p.k.x, p.k.y]) if p.nama == "" else "tempat/" + p.nama); ResourceLoader.load_threaded_request(p.jalur)
func _terima(p: Bagian) -> void:
	WorkerThreadPool.wait_for_task_completion(p.tugas); p.tugas = -1; _tambah_pijakan(p, p.isi.atas); p.siap = true; _kt = Vector2i(99999, 0); if p.lampu: _lampu_basi = true
	_antre(p, _dinding.bind(p)); if p.isi.atap.size(): _antre(p, func(): p.simpul.add_child(_tembok(p.isi.atap, 32)); p.isi.erase("atap"))
	for m in p.isi.banyak: _antre(p, _banyak.bind(p, m))
	p.isi.erase("banyak")
func _antre(p: Bagian, f: Callable) -> void: p.antre += 1; _kerja.append([p, f])
func _dinding(p: Bagian) -> void:
	var b := _tembok(p.isi.tembok, 2) if p.isi.tembok.size() else StaticBody3D.new(); b.collision_layer = 2; b.collision_mask = 0
	for e in p.isi.keras:
		var h := .9; if not _bentuk.has(e[0]):
			if BALOK.has(e[0]): var s := BoxShape3D.new(); s.size = BALOK[e[0]]; _bentuk[e[0]] = [s, s.size.y / 2]
			else: var s := CylinderShape3D.new(); s.radius = UKUR[e[0]]; s.height = 3.0 if e[0] != "bola" else .8; _bentuk[e[0]] = [s, s.height / 2]
		h = _bentuk[e[0]][1]; var o := b.create_shape_owner(b); b.shape_owner_add_shape(o, _bentuk[e[0]][0]); var t: Transform3D = e[1]; t.origin.y += h; b.shape_owner_set_transform(o, t)
	p.simpul.add_child(b); p.isi.erase("tembok"); p.isi.erase("keras")
var _bentuk := {}
func _banyak(p: Bagian, x: Array) -> void:
	var n: String = x[0]; var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.mesh = _jaring_benda(n); mm.instance_count = x[2].size() / 12; mm.buffer = x[2]; var h := MultiMeshInstance3D.new(); h.multimesh = mm; h.position = x[1]
	if not n in PEPOHONAN: h.material_override = gabung
	if n in ["rumput", "bola", "jauh", "perdu"]: h.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	if JARAK.has(n): p.kecil.append([h, JARAK[n] + 60.0, false]); h.visibility_range_end = _jangkau(p.kecil[-1])
	p.simpul.add_child(h)
func _jangkau(k: Array) -> float: return [130.0, 190.0, 260.0, 90.0][mutu] if k[2] else k[1] * [.55, .8, 1.1, .38][mutu]
func _pasang_jaring(p: Bagian) -> void:
	var s: Node = (ResourceLoader.load_threaded_get(p.jalur) as PackedScene).instantiate(); p.jalur = ""
	for m: MeshInstance3D in s.find_children("*", "MeshInstance3D", true, false):
		var n: String = m.name; m.owner = null; m.get_parent().remove_child(m)
		_antre(p, func():
			_pasang(m.mesh); p.simpul.add_child(m)
			if p.nama != "":
				p.ruang.append([m, "isi" if n.begins_with("isi") else ("luar" if n.begins_with("luar") else "dalam"), m.mesh.get_aabb()]); m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if n.begins_with("luar") else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; m.visible = n.begins_with("luar"); return
			if n.begins_with("lantai") or n.begins_with("marka") or n.begins_with("kerb") or n.begins_with("kabel") or n.begins_with("jauh"): m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
			if n.begins_with("kabel") or n.begins_with("marka") or n.begins_with("kerb"): p.kecil.append([m, 230.0, true]); m.visibility_range_end = _jangkau(p.kecil[-1]))
	s.free()
func _lepas(p: Bagian) -> void:
	for s in p.sel: var L: Array = _pijak[s[0]]; L.erase(s[1]); if L.is_empty(): _pijak.erase(s[0])
	p.simpul.queue_free(); _kt = Vector2i(99999, 0); if p.nama == "": petak.erase(p.k)
	else: tempat.erase(p.nama)
func _jauh(k: Vector2i, q: Vector2) -> float: return Vector2(maxf(maxf(k.x * U - q.x, q.x - (k.x + 1) * U), 0), maxf(maxf(k.y * U - q.y, q.y - (k.y + 1) * U), 0)).length()
func _perlu(q: Vector2, r: float) -> void:
	var c := Vector2i(floori(q.x / U), floori(q.y / U)); var n := ceili(r / U)
	for i in range(-n, n + 1): for j in range(-n, n + 1):
		var k := c + Vector2i(i, j); if _ada.has(k) and not petak.has(k) and _jauh(k, q) < r: var p := Bagian.new(); p.k = k; petak[k] = p; _minta(p)
	for t in D.tempat: if not tempat.has(t) and q.distance_to(Vector2(D.tempat[t].p[0], D.tempat[t].p[1])) < minf(D.tempat[t].muat, r + D.tempat[t].d): var p := Bagian.new(); p.nama = t; tempat[t] = p; _minta(p)
## pastikan sekitar q sudah lengkap sekarang juga (awal permainan, pindah jauh)
func siapkan(q: Vector2, r := 260.0) -> void:
	_perlu(q, r)
	for p: Bagian in petak.values() + tempat.values():
		if p.nama == "" and _jauh(p.k, q) >= r: continue
		if p.tugas >= 0: _terima(p)
		if p.jalur != "": _pasang_jaring(p)
	while _kerja.size(): _satu_kerja()
	_kerja.clear(); _tampil(Vector3(q.x, 0, q.y))
func _satu_kerja() -> void:
	var w: Array = _kerja.pop_front(); w[1].call(); w[0].antre -= 1
var _u := 0; var _q := Vector2.ZERO
## dipanggil tiap gambar dengan tempat pemain
func ikuti(P: Vector3) -> void:
	_u += 1; _q = Vector2(P.x, P.z)
	if _u % 12 == 0:
		_perlu(_q, MUAT[mutu]); var kini: Bagian = petak.get(Vector2i(floori(P.x / U), floori(P.z / U)))
		if kini and not kini.siap: siapkan(_q, 30.0)   # HP terlalu lambat: lebih baik tersendat sebentar daripada berlubang
		for p: Bagian in petak.values(): if p.beres() and _jauh(p.k, _q) > MUAT[mutu] + 150.0: _lepas(p); break
		for p: Bagian in tempat.values(): if p.beres() and _q.distance_to(Vector2(D.tempat[p.nama].p[0], D.tempat[p.nama].p[1])) > D.tempat[p.nama].muat + 120.0: _lepas(p); break
		_tampil(P)
	if _u % 3 == 0:
		for p: Bagian in petak.values() + tempat.values():
			if p.tugas >= 0:
				if WorkerThreadPool.is_task_completed(p.tugas): _terima(p); break
			elif p.jalur != "" and ResourceLoader.load_threaded_get_status(p.jalur) == ResourceLoader.THREAD_LOAD_LOADED: _pasang_jaring(p); break
	var t := Time.get_ticks_usec()
	while _kerja.size() and Time.get_ticks_usec() - t < 2500: _satu_kerja()
	if malam: _jendela_lampu()
func sibuk() -> bool: return _kerja.size() > 0 or (petak.values() + tempat.values()).any(func(p): return not p.beres())
## isi gedung hanya digambar kalau mungkin terlihat; kota disembunyikan saat jauh di dalam mal
var di_mal := false
func setempat(n: String, P: Vector3) -> Vector2: var t: Dictionary = D.tempat[n]; var d := Vector2(P.x - t.p[0], -(P.z - t.p[1])); return d.rotated(-deg_to_rad(t.a))
func di_lahan(n: String, P: Vector3, m := 0.0) -> bool: var s := setempat(n, P); var t: Dictionary = D.tempat[n]; return absf(s.x) < t.w / 2.0 + m and absf(s.y) < t.d / 2.0 + m
func _tampil(P: Vector3) -> void:
	for p: Bagian in tempat.values():
		var masuk := di_lahan(p.nama, P, 2.0); var mal := p.nama == "mall"
		for r in p.ruang:
			if r[1] == "luar": continue
			var k: AABB = r[2]; var j := P.clamp(k.position, k.end).distance_to(P); var b := absf(P.y - k.position.y); var v := false
			if r[1] == "dalam": v = (true if mal else j < 60.0) if masuk else (j < (60.0 if k.position.y < 2.0 or mal and setempat("mall", P).y < -80.0 else 32.0))
			elif masuk: v = j < 46.0 if b < 1.6 else (b < 6.5 and j < (30.0 if mal else 20.0))
			else: v = not mal and j < (38.0 if k.position.y < 2.0 else 24.0)
			r[0].visible = v
	var s := setempat("mall", P); var dm := tempat.has("mall") and absf(s.x) < 25.5 and s.y > -52.0 and s.y < 86.0; if dm or di_mal:
		di_mal = dm; var f: Array = D.tempat.mall.titik.masuk; for p: Bagian in petak.values(): p.simpul.visible = not dm or _jauh(p.k, Vector2(f[0], f[2])) < 40.0
func atur(m: int, g: bool) -> void:
	mutu = m; malam = g; _lampu_basi = true; kilau.visible = g; halo.visible = g
	for p: Bagian in petak.values(): for k in p.kecil: k[0].visibility_range_end = _jangkau(k)
# ---------------------------------------------------------------- lampu: jendela 4x4 petak di sekitar pemain
var _lampu_basi := true; var _lampu_k := Vector2i(99999, 0); var _lampu_t: ImageTexture
func _jendela_lampu() -> void:
	var k := Vector2i(roundi(_q.x / U), roundi(_q.y / U)) - Vector2i(2, 2); if k == _lampu_k and (not _lampu_basi or _u % 40 != 0): return
	_lampu_k = k; _lampu_basi = false; var n := 300; var im := Image.create_empty(n * 4, n * 4, false, Image.FORMAT_RGB8)
	for i in 4: for j in 4: var p: Bagian = petak.get(k + Vector2i(i, j)); if p and p.lampu and p.tugas < 0: im.blit_rect(p.lampu, Rect2i(0, 0, n, n), Vector2i(i * n, j * n))
	if _lampu_t: _lampu_t.update(im)
	else: _lampu_t = ImageTexture.create_from_image(im); RenderingServer.global_shader_parameter_set("peta_lampu", _lampu_t.get_rid())
	RenderingServer.global_shader_parameter_set("lampu_area", Vector4(k.x * U, k.y * U, U * 4, U * 4))
## dua gambar saja untuk semua kilau dan halo lampu kota
static func mm_lampu(n: int, sh: String) -> MultiMeshInstance3D:
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_colors = true; mm.use_custom_data = true; var q := QuadMesh.new(); q.size = Vector2(2, 2); mm.mesh = q; mm.instance_count = n
	var h := MultiMeshInstance3D.new(); h.multimesh = mm; var m := ShaderMaterial.new(); m.shader = load("res://aset/shader/%s.gdshader" % sh); m.render_priority = 3; h.material_override = m; h.custom_aabb = AABB(Vector3(-9000, -10, -6000), Vector3(14000, 90, 11500)); h.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; return h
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
	if not kilau.visible or _q.distance_to(pusat) > 900.0: return
	for t in 7:
		var c := Color.from_hsv(fposmod(_w * .035 + t * .13, 1.0), .85, 1.0)
		for k in 6: var a := TAU * (k + .5 * (t % 2)) / 6; var i := bebas + t * 6 + k; halo.multimesh.set_instance_transform(i, Transform3D(Basis.IDENTITY, Vector3(pusat.x + cos(a) * 3.1, 8.6 + t * 2.35, pusat.y + sin(a) * 3.1))); halo.multimesh.set_instance_color(i, c); halo.multimesh.set_instance_custom_data(i, Color(1, 1.9, 0, 0))
func lampu_bebas(k: int, p: Vector3, w: Color, besar: float, lebar := 1.0) -> void:
	var i := bebas + 42 + k
	if k >= 48: return
	for m in [kilau, halo]: m.multimesh.set_instance_transform(i, Transform3D(Basis.IDENTITY, p)); m.multimesh.set_instance_color(i, w); m.multimesh.set_instance_custom_data(i, Color(lebar, besar, 0, 0))
## titik jalur dibagi per kotak supaya pencarian di sekitar pemain tetap cepat walau kotanya luas
class Kisi:
	var S := {}; var u := 60.0; var _k := Vector2i(99999, 0); var _r := 0.0; var _h: Array = []
	func isi(t: Array) -> void: S.get_or_add(Vector2i(floori(t[2].x / u), floori(t[2].z / u)), []).append(t)
	func sekitar(p: Vector3, r: float) -> Array:
		var k := Vector2i(floori(p.x / u), floori(p.z / u)); if k == _k and r == _r: return _h
		_k = k; _r = r; _h = []; var n := ceili(r / u); for i in range(-n, n + 1): for j in range(-n, n + 1): _h.append_array(S.get(k + Vector2i(i, j), []))
		return _h
