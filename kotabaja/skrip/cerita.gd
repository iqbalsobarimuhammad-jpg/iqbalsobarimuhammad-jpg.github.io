class_name Cerita extends Node3D
## Penjalan cerita: langkah demi langkah dari berkas naskah, tokoh di tempatnya, kamera percakapan, penunjuk jalan, dan simpanan.
const NASKAH := "res://aset/cerita/bab1.json"; const SIMPANAN := "user://cerita.json"; const VERSI := 1
var u: Node; var D := {}; var V := {}; var i := 0; var aktif := false; var tamat := false; var dlg: Dialog; var layan: Layan; var papan: Papan; var kartu: Control; var menu: Control
var orang := {}; var motor: Kendaraan; var bonceng: Orang; var tuju = null; var teks := ""; var jarak := 0.0; var sisa := -1.0; var bab := ""   # bab: bagian dari langkah yang sedang berjalan
var _sorot := ""; var _lawan := ""; var _acak := RandomNumberGenerator.new(); var _antre: Array = []; var _jalan := {}; var _ob := 0; var _tob := 0.0; var subjudul := []; var kabar := []; var berkas := SIMPANAN; var _potong := false; var _pos := Vector3.INF
var jaring := AStar2D.new(); var lintas := PackedVector2Array(); var _tg := 0.0; var pilar: MeshInstance3D; var terang: OmniLight3D; var saran := ""
func siap(ut: Node, lap: CanvasLayer) -> void:
	u = ut; D = JSON.parse_string(FileAccess.get_file_as_string(NASKAH)); _acak.seed = 5
	papan = Papan.new(); papan.c = self; lap.add_child(papan); dlg = Dialog.new(); dlg.tokoh = D.tokoh; lap.add_child(dlg); layan = Layan.new(); lap.add_child(layan)
	dlg.selesai.connect(_dialog_selesai); dlg.berbicara.connect(_berbicara); dlg.nilai_berubah.connect(_kabari); layan.beres.connect(_layan_beres)
	var g: Dictionary = u.dunia.D.gps; for k in g.n.size(): jaring.add_point(k, Vector2(g.n[k][0], g.n[k][1]))
	for e in g.e: jaring.connect_points(int(e[0]), int(e[1]), e[2] > 0)
	pilar = MeshInstance3D.new(); var m := CylinderMesh.new(); m.top_radius = 1.0; m.bottom_radius = 1.0; m.height = 2.2; m.cap_top = false; m.cap_bottom = false; m.radial_segments = 28; m.rings = 1
	var s := Shader.new(); s.code = "shader_type spatial; render_mode unshaded, blend_add, cull_disabled, depth_draw_never, shadows_disabled, fog_disabled; void fragment(){ ALBEDO=vec3(1.,.66,.12); ALPHA=pow(UV.y*2.,1.5)*(.34+.10*sin(TIME*3.))*smoothstep(1.2,5.,-VERTEX.z); }"; var w := ShaderMaterial.new(); w.shader = s; m.material = w; pilar.mesh = m; pilar.visible = false; add_child(pilar); terang = OmniLight3D.new(); terang.omni_range = 3.6; terang.light_energy = .75; terang.light_color = Color(1, .90, .78); terang.visible = false; add_child(terang)   # cahaya lembut ke wajah saat bicara malam di luar
# ---- mulai, lanjut, simpan ----
func baru() -> void: _henti(); V = D["var"].duplicate(true); tamat = false; aktif = true; i = -1; motor = null; _maju()
func lanjut() -> bool:
	var s := baca(berkas); if s.is_empty(): return false
	_henti(); V = D["var"].duplicate(true); for k in s["var"]: if V.has(k): V[k] = s["var"][k]
	tamat = s.get("tamat", false); i = clampi(int(s.langkah), 0, D.langkah.size() - 1); var p: Array = s.pos
	if tamat: aktif = false; return true
	aktif = true; u.atur.malam = s.get("malam", false); u.terapkan(); _taruh(Vector3(p[0], p[1], p[2]), p[3])
	if s.get("motor") != null: var q: Array = s.motor; _motor_di(Vector3(q[0], q[1], q[2]), q[3])
	_mulai_langkah(false); return true
func bebas() -> void: _henti(); aktif = false
func ada_simpanan() -> bool: return not baca(berkas).is_empty()
func _henti() -> void:
	for k in orang.keys(): _hapus(k)
	if bonceng: bonceng.queue_free(); bonceng = null
	tuju = null; teks = ""; saran = ""; sisa = -1; lintas = PackedVector2Array(); subjudul = []; kabar = []; _antre = []; _jalan = {}; bab = ""; _sorot = ""; dlg.visible = false; layan.visible = false; pilar.visible = false; if kartu: kartu.queue_free(); kartu = null
func simpan() -> void:
	var p: Vector3 = u.pemain.global_position; var d := {"versi": VERSI, "bab": 1, "langkah": i, "tamat": tamat, "malam": u.atur.malam, "var": V, "pos": [p.x, p.y, p.z, u.pemain.arah], "motor": null}
	if motor and is_instance_valid(motor) and motor.is_inside_tree(): var q := motor.global_position; d.motor = [q.x, q.y, q.z, u.pemain.arah if u.pemain.motor == motor else motor.rotation.y]
	if tulis(berkas, d) != OK: u.pesan("Simpanan gagal ditulis. Cek ruang di HP ya.", 5)
static func tulis(f: String, d: Dictionary) -> Error:   # berkas sementara dulu, simpanan lama jadi cadangan, baru ganti nama
	var t := FileAccess.open(f + ".tmp", FileAccess.WRITE); if t == null: return FileAccess.get_open_error()
	if not t.store_string(JSON.stringify(d)): return ERR_FILE_CANT_WRITE
	t.close(); if FileAccess.file_exists(f): DirAccess.rename_absolute(f, f + ".bak")
	return DirAccess.rename_absolute(f + ".tmp", f)
static func baca(f: String) -> Dictionary:
	for p in [f, f + ".bak"]:
		if not FileAccess.file_exists(p): continue
		var j := JSON.new(); if j.parse(FileAccess.get_file_as_string(p)) != OK: continue
		var d = j.data; if not d is Dictionary: continue
		if int(d.get("versi", 0)) < 1 or int(d.versi) > VERSI: continue   # dari versi game yang lebih baru: jangan dipaksa
		if d.get("var") is Dictionary and d.get("pos") is Array and d.pos.size() == 4 and d.has("langkah"): return d
	return {}
# ---- langkah ----
func L() -> Dictionary: return D.langkah[i]
func kunci() -> bool: return dlg.visible or layan.visible or kartu != null or menu != null   # pemain tidak boleh bergerak
func terikat() -> bool: return aktif and (kunci() or sisa >= 0 or bonceng != null or bab in ["datang", "layani", "antre"])
func _maju() -> void:
	i += 1; while i < D.langkah.size() and not Dialog.benar(V, L().get("if")): i += 1
	_mulai_langkah(true)
func _mulai_langkah(simpan_: bool) -> void:
	var s := L(); tuju = null; teks = s.get("teks", ""); saran = ""; sisa = -1; lintas = PackedVector2Array(); subjudul = []; _ob = 0; _tob = 0; bab = s.j; _tg = 0; _pos = u.pemain.global_position
	var tinggal: Array = [s.get("siapa", ""), s.get("teman", "")] + ([L_sebelum()] if s.has("lepas") else []); 
	for k in orang.keys():
		if s.j == "kartu": _hapus(k)
		elif k not in tinggal and not _jalan.has(k): orang[k].set_meta("usang", true)   # menghilang sendiri setelah pemain menjauh
	if simpan_ and s.j != "tamat": simpan()
	match s.j:
		"kartu": _kartu(s)
		"dialog": _buka(s.id)
		"bicara": var t := titik(s.di); _hadirkan(s.siapa, Vector3(t[0], t[1], t[2]), t[3] + PI / 2); tuju = Vector3(t[0], t[1], t[2])
		"pergi":
			var t := titik(s.ke); tuju = Vector3(t[0], t[1], t[2]); if s.has("bonceng"): _naikkan(s.bonceng)
		"layani": var t := titik(["toko", "kasir"]); tuju = Vector3(t[0], t[1], t[2]); teks = "Layani pembeli di meja kasir"; _datangkan(s.siapa, "pembeli")
		"datang": var t := titik(["toko", "kasir"]); tuju = Vector3(t[0], t[1], t[2]); teks = "Ada yang datang ke toko"; _datangkan(s.siapa, "ormas1"); _datangkan(s.teman, "ormas2")
		"tamat": _tamat()
	if s.get("waktu", false): _hitung_lintas(); sisa = _panjang() / 8.5 + 35.0
	if s.get("motor", false) and motor and u.pemain.motor == null and motor.global_position.distance_to(u.pemain.global_position) > 70.0 and not kunci(): var q: Vector3 = u.pemain.global_position + Vector3(2.2, 0, 0); _motor_di(q, u.pemain.arah)
	u.kontrol.bersih(); u.kontrol.susun()
func L_sebelum() -> String: return D.langkah[i - 1].get("bonceng", "") if i > 0 else ""
func titik(t: Array) -> Array: return [t[0], u.dunia.tinggi_di(t[0], t[1], .5), t[1], t[2]] if t[0] is float else u.dunia.D.tempat[t[0]].titik[t[1]]
func _taruh(p: Vector3, h: float) -> void:
	var pm: Pemain = u.pemain
	if pm.motor or pm.urusan != "":   # turun paksa sebelum dipindah
		if pm.motor: pm._lepas()
		pm.urusan = ""; pm.tuju = null; pm.orang.helm.visible = false
	pm.taruh(p, h); u.yaw = h - PI / 2; u._yaw = u.yaw; u._diam_kamera = 0; u.pusat_kamera = pm.global_position + Vector3(0, 1.5, 0); u.urus_parkir(Vector2(p.x, p.z), 6)
func _motor_di(p: Vector3, h: float) -> void:
	if motor == null or not is_instance_valid(motor): motor = Kendaraan.buat("bebek", u.dunia.gabung, Color(.10, .22, .16)); u.add_child(motor); motor.set_meta("cerita", true); motor.miring.rotation.x = -.12; motor.keras(true)
	if u.pemain.motor == motor: return
	motor.global_position = Vector3(p.x, u.dunia.tinggi_di(p.x, p.z, p.y + .3), p.z); motor.rotation = Vector3(0, h, 0); motor.reset_physics_interpolation(); if motor not in u.parkir: u.parkir.append(motor)
func _buka(id: String) -> void:
	u.pemain.masukan = Vector2.ZERO; u.pemain.gas = 0; u.pemain.rem_ = 0; u.kontrol.bersih(); dlg.V = V; dlg.mulai(D.dialog[id], u.kontrol.aman); u.kontrol.visible = false
func _dialog_selesai() -> void:
	var s := L(); _sorot = ""; u.kontrol.visible = true; for k in orang: _gaya(k, false)
	match s.j:
		"layani":
			if bab == "antre": bab = "ambil"; layan.mulai(D.barang, s.minta, int(s.bayar), D.tokoh[s.siapa].nama, u.kontrol.aman, s.get("diam", false)); u.kontrol.visible = false; _sorot = s.siapa; _lawan = s.siapa; _potong = true; return
			_pulangkan(s.siapa); _maju()
		"datang": _pulangkan(s.siapa); _pulangkan(s.teman); _maju()
		"dialog":
			if s.has("lepas"): for k in orang: orang[k].set_meta("usang", true)
			_maju()
		"bicara":
			if s.get("waktu", false): u._bunyi("klik")
			_maju()
		_: _maju()
func _layan_beres(selisih: int) -> void:
	if selisih > 0: V.uang -= selisih; _kabari("uang", -selisih); u.pesan("Kembaliannya kelebihan %s. Dipotong dari upahmu." % Layan.rp(selisih), 5)
	if layan.salah == 0: V.nama = minf(100, V.nama + 1); _kabari("nama", 1)
	u._bunyi("klik"); bab = "akhir"; _buka(L().akhir)
func _kabari(k: String, n: float) -> void:
	var t: String = {"uang": ("+" if n > 0 else "") + Layan.rp(int(n)), "nama": "Nama baik %+d" % n, "koneksi": "Koneksi %+d" % n, "bukti": "Bukti %+d" % n, "bintang": "Bintang %+.1f" % n}.get(k, ""); if t and n != 0: kabar.append([t, 3.6, n > 0])
func _process(dt: float) -> void:
	if u == null or u.kontrol == null: return
	kabar = kabar.filter(func(k): return k[1] > 0); for k in kabar: k[1] -= dt
	_gerakkan(dt); if not aktif: pilar.visible = false; return
	var p: Pemain = u.pemain; var s := L()
	if kunci(): _tahan(dt)
	if p.global_position.distance_to(_pos) > 200 and s.j == "layani": pass
	if tuju != null and not kunci():
		jarak = Vector2(p.global_position.x - tuju.x, p.global_position.z - tuju.z).length(); _tg -= dt; if _tg <= 0: _tg = 1.2; _hitung_lintas()
		if sisa >= 0: sisa = maxf(0, sisa - dt); V.tepat = 1 if sisa > 0 else 0
		_obrolan(dt, s); saran = ""
		match s.j:
			"pergi", "bicara":
				if jarak < s.r and absf(p.global_position.y - tuju.y) < 2.4:
					if s.has("bonceng") and (p.motor == null or bonceng == null or bonceng.global_position.distance_to(p.global_position) > 4): saran = "Penumpangmu masih di motor"
					elif s.get("dua", false) and (p.motor == null or not p.motor.dua): saran = "Naik motor dulu. Penumpangnya mau dibonceng"
					elif p.motor and not s.get("atas", false) and s.j == "bicara": saran = "Turun dulu dari kendaraan"
					elif p.motor and absf(p.laju) > 3.0: saran = "Berhenti di sini"
					elif p.urusan != "" or p.udara: pass
					elif s.j == "pergi": u._bunyi("klik"); _maju()
					else: _buka(s.id)
				elif s.has("motor") and p.motor == null and p.urusan == "" and jarak > 60 and motor and motor.global_position.distance_to(p.global_position) > 3: saran = "Naik motor dulu biar cepat"
			"layani", "datang":
				var datang := not _jalan.has(s.siapa) and not _jalan.has(s.get("teman", "")); var di := jarak < 2.0 and p.motor == null
				teks = ("Pembeli sudah menunggu di meja kasir" if s.j == "layani" else "Hadapi tamu dari balik meja kasir") if datang and not di else ("Layani pembeli di meja kasir" if s.j == "layani" else "Ada yang datang ke toko")
				if datang and di: bab = "antre"; _buka(s.id)
	pilar.visible = tuju != null and not kunci() and jarak < 260; if pilar.visible: pilar.global_position = tuju + Vector3(0, 1.1, 0); var r: float = clampf(float(s.get("r", 1.2)) * .35, .5, 1.7); pilar.scale = Vector3(r, 1, r)
func _tahan(dt: float) -> void:
	var p: Pemain = u.pemain; p.gas = 0; p.rem_ = 0; p.masukan = Vector2.ZERO; p.lari = false; if p.motor: p.laju = move_toward(p.laju, 0, 13.0 * dt)
	var o: Orang = orang.get(_lawan)
	if (dlg.visible or layan.visible) and o:
		var ke := o.global_position - p.global_position
		if ke.length() < 12.0: u.yaw = lerp_angle(u.yaw, atan2(-ke.x, -ke.z), 1 - exp(-dt * 6)); u.pitch = lerpf(u.pitch, -.12, dt * 4); u._diam_kamera = 0; if p.motor == null and p.urusan == "": p.hadap = lerp_angle(p.hadap, atan2(ke.x, ke.z), 1 - exp(-dt * 7))
func _obrolan(dt: float, s: Dictionary) -> void:
	if not s.has("obrolan"): return
	if u.pemain.motor and u.pemain.laju > 2.0 or _tob > 0.0: _tob += dt
	if subjudul.size(): subjudul[2] -= dt; if subjudul[2] <= 0: subjudul = []
	if _ob < s.obrolan.size() and _tob > 3.0 + _ob * 6.4: var b: Array = s.obrolan[_ob]; _ob += 1; subjudul = [D.tokoh[b[0]].nama, b[1], 6.0, Color(D.tokoh[b[0]].w[0], D.tokoh[b[0]].w[1], D.tokoh[b[0]].w[2])]
# ---- tokoh ----
func ada_di(x: float, z: float) -> bool:
	for k in orang: if absf(orang[k].global_position.x - x) < .7 and absf(orang[k].global_position.z - z) < .7: return true
	return false
func _orang(id: String) -> Orang:
	var T: Dictionary = D.tokoh[id]; var o := Orang.buat(T.jenis, u.dunia.gabung, _acak); add_child(o); var w := func(c: Array) -> Color: return Color(c[0], c[1], c[2])
	o.helm.visible = false; o.warna(w.call(T.baju), w.call(T.get("dua", [.1, .1, .1])), Orang.KULIT[absi(id.hash()) % 5] if not T.jenis.begins_with("wanita") else Orang.KULIT[0], w.call(T.celana)); o.scale = Vector3.ONE * float(T.get("skala", 1.0)); o.A.active = true; o.luwes.active = true; o.badan.lod_bias = 2.0; return o
func _hadirkan(id: String, p: Vector3, h: float) -> void:
	if orang.has(id) and is_instance_valid(orang[id]): _jalan.erase(id); orang[id].remove_meta("usang")
	else: orang[id] = _orang(id)
	var o: Orang = orang[id]; o.global_position = p; o.rotation = Vector3(0, h, 0); o.reset_physics_interpolation(); _gaya(id, false)
func _gaya(id: String, bicara: bool) -> void:
	var T: Dictionary = D.tokoh[id]; var o: Orang = orang[id]; if _jalan.has(id): return
	if T.gaya.begins_with("Sitting"): o.main_(T.gaya if bicara else "Sitting_Idle", 1.0, .35)
	else: o.main_(T.gaya if bicara else T.get("diam", "Diam"), 1.0, .35)
func _hapus(id: String) -> void: orang[id].queue_free(); orang.erase(id); _jalan.erase(id)
func _datangkan(id: String, ke: String) -> void:
	var a := titik(["toko", "antre"]); var b := titik(["toko", ke]); var g := Vector3(0, 0, -.9) if ke == "ormas2" else Vector3.ZERO; _hadirkan(id, Vector3(a[0], a[1], a[2]) + g, 0); _jalan[id] = [Vector3(b[0], b[1], b[2]), b[3] + PI / 2, false]
func _pulangkan(id: String) -> void: var a := titik(["toko", "antre"]); _jalan[id] = [Vector3(a[0], a[1], a[2]), 0.0, true]
func _gerakkan(dt: float) -> void:
	var pp: Vector3 = u.pemain.global_position
	for id in _jalan.keys():
		var o: Orang = orang[id]; var z: Array = _jalan[id]; var g: Vector3 = z[0] - o.global_position; g.y = 0; var v := 1.35 * dt
		if g.length() <= v + .03:
			_jalan.erase(id)
			if z[2]: o.set_meta("usang", true)
			else: o.global_position = z[0]
			_gaya(id, false); continue
		g = g.normalized(); var q := o.global_position + g * v; q.y = lerpf(o.global_position.y, u.dunia.tinggi_di(q.x, q.z, q.y + .3), minf(1, dt * 12)); o.global_position = q; o.rotation.y = lerp_angle(o.rotation.y, atan2(g.x, g.z), 1 - exp(-dt * 8)); o.jalan(1.35)
	for id in orang.keys():
		var o: Orang = orang[id]; if _jalan.has(id): continue
		var ke := pp - o.global_position; var j := ke.length()
		if o.has_meta("usang") and j > 16.0: _hapus(id); continue
		if j < 9.0 and not D.tokoh[id].gaya.begins_with("Sitting"): o.rotation.y = lerp_angle(o.rotation.y, atan2(ke.x, ke.z), 1 - exp(-dt * 4))
		elif j < 6.0: o.luwes.tengok = Vector2(clampf(wrapf(atan2(ke.x, ke.z) - o.rotation.y, -PI, PI), -1.1, 1.1) * .8, 0)
func _naikkan(id: String) -> void:   # duduk menyamping di jok belakang, pakai helm
	if orang.has(id): _hapus(id)
	var m: Kendaraan = u.pemain.motor; if m == null: m = motor
	if m == null: return
	bonceng = _orang(id); remove_child(bonceng); m.gantung.add_child(bonceng); bonceng.position = Vector3(-.50, .31, -.04); bonceng.rotation = Vector3(0, PI, 0); bonceng.helm.visible = true; bonceng.main_("Sitting_Idle", 1.0, 0.0); bonceng.luwes.tapak = 0; bonceng.reset_physics_interpolation()
func _turunkan(id: String) -> void:
	if bonceng == null: return
	var p := bonceng.global_position; bonceng.queue_free(); bonceng = null; var kiri: Vector3 = u.pemain.depan().rotated(Vector3.UP, PI / 2) * .8; p += kiri; p.y = u.dunia.tinggi_di(p.x, p.z, u.pemain.y + .3); _hadirkan(id, p, 0)
# ---- kamera percakapan ----
func _berbicara(s: String) -> void:
	if bonceng and L().has("lepas"): _turunkan(L_sebelum())
	var l := L(); if l.has("siapa"): _lawan = l.siapa
	elif l.has("lepas"): _lawan = L_sebelum()
	else: _lawan = ""
	if orang.has(s): _lawan = s
	var baru_ := s if orang.has(s) else "pemain"; if baru_ != _sorot: _potong = true
	_sorot = baru_; for k in orang: _gaya(k, k == s)
func kepala(o: Orang) -> Vector3:
	var r: Skeleton3D = o.luwes.get_parent(); if not r.has_meta("kpl"): for b in r.get_bone_count(): if r.get_bone_name(b).replace("_", ".") == "DEF-head": r.set_meta("kpl", b)
	return r.global_transform * r.get_bone_global_pose(r.get_meta("kpl", 0)).origin + Vector3(0, .08, 0)
var _km := Transform3D(); var _kf := 40.0
func kamera_(dt: float) -> bool:   # dipanggil utama sesudah kamera biasa; true = kamera sedang dipinjam
	terang.visible = false
	if not (dlg.visible or layan.visible) or _sorot == "": return false
	var P := kepala(u.pemain.orang); var o: Orang = orang.get(_lawan); var A := P; var ke: Vector3; var L_: Vector3 = Vector3(sin(u.pemain.hadap), 0, cos(u.pemain.hadap)) if u.pemain.motor == null else u.pemain.depan(); var f := 40.0
	if o == null: ke = P + L_ * 1.45 + L_.cross(Vector3.UP) * .55 + Vector3(0, .04, 0)
	else:
		var N := kepala(o); A = N if _sorot != "pemain" else P; var B := P if _sorot != "pemain" else N; var g := A - B; g.y = 0; var j := g.length(); g = g.normalized() if j > .1 else L_; var s := g.cross(Vector3.UP)
		if j < 3.4: ke = B - g * .62 + s * .46 + Vector3(0, .10, 0); f = clampf(rad_to_deg(2 * atan(.62 / maxf(j, .8))), 26, 46)
		else: ke = A - g * 1.9 + s * .55 + Vector3(0, .05, 0); f = 38
	var q := PhysicsRayQueryParameters3D.create(A, ke, 2 | 32); var h := get_world_3d().direct_space_state.intersect_ray(q); if h: ke = A + (ke - A) * maxf(.3, (h.position.distance_to(A) - .18) / ke.distance_to(A))
	ke.y = maxf(ke.y, u.dunia.tinggi_di(ke.x, ke.z, ke.y) + .3); var T := Transform3D(Basis.IDENTITY, ke).looking_at(A - Vector3(0, .42 if layan.visible else .10, 0)); 
	if _potong: _km = T; _kf = f; _potong = false
	else: _km = _km.interpolate_with(T, 1 - exp(-dt * 5)); _kf = lerpf(_kf, f, 1 - exp(-dt * 5))
	u.kamera.global_transform = _km; u.kamera.fov = _kf; terang.visible = u.gelap and h_atap(A); terang.global_position = A + (ke - A).normalized() * 1.3 + Vector3(0, .35, 0); return true
func h_atap(A: Vector3) -> bool:   # benar kalau tidak di bawah atap (di dalam ruangan sudah ada lampu)
	var q := PhysicsRayQueryParameters3D.create(A, A + Vector3(0, 24, 0), 32); q.hit_back_faces = true; return get_world_3d().direct_space_state.intersect_ray(q).is_empty()
# ---- penunjuk jalan ----
func _hitung_lintas() -> void:
	if tuju == null: lintas = PackedVector2Array(); return
	var a := Vector2(u.pemain.global_position.x, u.pemain.global_position.z); var b := Vector2(tuju.x, tuju.z); if a.distance_to(b) < 12: lintas = PackedVector2Array([a, b]) if a.distance_to(b) > 6 else PackedVector2Array(); return
	var r := jaring.get_point_path(jaring.get_closest_point(a), jaring.get_closest_point(b)); while r.size() > 1 and a.distance_to(r[1]) <= r[0].distance_to(r[1]): r.remove_at(0)   # titik yang sudah terlewati
	lintas = PackedVector2Array([a]) + r + PackedVector2Array([b])
func _panjang() -> float:
	var n := 0.0; for k in lintas.size() - 1: n += lintas[k].distance_to(lintas[k + 1])
	return n
# ---- kartu judul, tamat, menu ----
func _layar(w: Color) -> Control: var k := ColorRect.new(); k.color = w; k.set_anchors_preset(Control.PRESET_FULL_RECT); k.mouse_filter = Control.MOUSE_FILTER_STOP; papan.get_parent().add_child(k); return k
func _tulisan(ke: Control, t: String, n: int, w: Color) -> Label: var l := Label.new(); l.text = t; l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; l.add_theme_font_size_override("font_size", n); l.add_theme_color_override("font_color", w); ke.add_child(l); return l
func _tengah(k: Control, l: float) -> VBoxContainer: var c := CenterContainer.new(); c.set_anchors_preset(Control.PRESET_FULL_RECT); c.mouse_filter = Control.MOUSE_FILTER_IGNORE; k.add_child(c); var v := VBoxContainer.new(); v.custom_minimum_size.x = l; v.add_theme_constant_override("separation", 14); c.add_child(v); return v
func _kartu(s: Dictionary) -> void:
	kartu = _layar(Color(.02, .025, .035)); u.kontrol.visible = false; var v := _tengah(kartu, 820); _tulisan(v, s.judul, 52, Kontrol.AKSEN); _tulisan(v, s.isi, 25, Color(.90, .92, .95)); _tulisan(v, "ketuk untuk mulai", 16, Color(1, 1, 1, .5))
	u.atur.malam = s.get("malam", false); u.terapkan(); await get_tree().process_frame; if kartu == null: return
	var t := titik(s.pindah); _taruh(Vector3(t[0], t[1], t[2]), t[3]); if s.has("motor"): var m := titik(s.motor); var g := Vector3.ZERO if s.motor[0] == "toko" else Vector3(1.6, 0, 1.2); _motor_di(Vector3(m[0], m[1], m[2]) + g, m[3])
	kartu.gui_input.connect(func(e): if e is InputEventMouseButton and e.pressed: tutup_kartu())
func tutup_kartu() -> void:
	if kartu == null: return
	kartu.queue_free(); kartu = null; u.kontrol.visible = true; _maju()
func gelar() -> String:
	if V.rara == "kasih" and V.calo in ["rekam", "tantang", "tolak"]: return "Saksi yang tidak minta nama"
	if V.calo == "rekam" or V.bukti >= 4: return "Diam-diam mencatat"
	if V.calo == "terima": return "Lewat pintu samping"
	if V.nama >= 65: return "Jalan jauh, kepala tegak"
	return "Masih menimbang-nimbang"
func _tamat() -> void:
	tamat = true; aktif = false; simpan(); kartu = _layar(Color(.02, .025, .035, .96)); u.kontrol.visible = false; var v := _tengah(kartu, 820); _tulisan(v, "BAB 1 SELESAI", 46, Kontrol.AKSEN); _tulisan(v, "\"" + gelar() + "\"", 30, Color.WHITE)
	_tulisan(v, "Uang %s     Nama baik %d     Koneksi %d     Bukti %d     Bintang %.1f" % [Layan.rp(int(V.uang)), V.nama, V.koneksi, V.bukti, V.bintang], 21, Color(.82, .87, .92))
	_tulisan(v, "Bersambung ke Bab 2: Tes Las.\nPilihanmu di bab ini tersimpan dan dibawa ke sana.", 21, Color(.82, .87, .92)); var b := Dialog.tombol("Jelajah bebas", 24, Color(.13, .42, .30)); v.add_child(b); b.pressed.connect(func(): kartu.queue_free(); kartu = null; u.kontrol.visible = true; _henti())
func buka_menu() -> void:
	if menu: return
	menu = _layar(Color(.02, .03, .045, .72)); u.kontrol.visible = false; var v := _tengah(menu, 560); _tulisan(v, "KOTA BAJA", 58, Kontrol.AKSEN); _tulisan(v, "Bab 1: Orang Dalam", 23, Color(.90, .92, .95)); var s := baca(berkas); var P := []
	if not s.is_empty() and not s.get("tamat", false): P.append(["Lanjut cerita", func(): lanjut(), Color(.13, .42, .30)])
	P.append(["Mulai Bab 1" if s.is_empty() else "Ulang Bab 1 dari awal", func(): baru(), Color(.13, .42, .30) if s.is_empty() else Color(.13, .17, .23)]); P.append(["Jelajah bebas", func(): bebas(), Color(.13, .17, .23)])
	for p in P: var b := Dialog.tombol(p[0], 26, p[2]); v.add_child(b); b.pressed.connect(func(): menu.queue_free(); menu = null; u.kontrol.visible = true; u._bunyi("klik"); p[1].call())
## papan kecil di layar: tujuan, jarak, nilai, kabar, dan obrolan di jalan
class Papan extends Control:
	var c: Cerita; var F: Font
	func _ready() -> void: set_anchors_and_offsets_preset(PRESET_FULL_RECT); mouse_filter = MOUSE_FILTER_IGNORE; F = ThemeDB.fallback_font
	func _process(_d: float) -> void: visible = c.u != null and c.u.kontrol != null and (c.aktif or c.kabar.size() > 0); queue_redraw()
	func _t(p: Vector2, t: String, n: int, w: Color, rata := 0) -> float:
		var l := F.get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, n).x; var q := p - Vector2(l * rata * .5, 0); draw_string_outline(F, q, t, HORIZONTAL_ALIGNMENT_LEFT, -1, n, 5, Color(0, 0, 0, .6)); draw_string(F, q, t, HORIZONTAL_ALIGNMENT_LEFT, -1, n, w); return l
	func _draw() -> void:
		var a: Rect2 = c.u.kontrol.aman; var x := a.position.x + 166; var y := a.position.y
		if c.aktif and not c.kunci():
			var s := "%s    Nama baik %d    Koneksi %d    Bukti %d" % [Layan.rp(int(c.V.uang)), c.V.nama, c.V.koneksi, c.V.bukti]; draw_rect(Rect2(x - 8, y, F.get_string_size(s, 0, -1, 17).x + 18, 26), Color(.04, .06, .09, .55)); _t(Vector2(x, y + 19), s, 17, Color(1, .86, .5))
			if c.teks != "":
				var j := c._panjang() if c.lintas.size() > 2 else c.jarak; var q := c.teks + ("" if c.tuju == null or j < 8 else ("   %d m" % (roundi(j / 10) * 10) if j < 1000 else "   %.1f km" % (j / 1000)).replace(".", ","))
				_t(Vector2(x, y + 52), q, 21, Color.WHITE)
			if c.sisa >= 0: _t(Vector2(x, y + 80), "Pesanan dingin dalam %d:%02d" % [int(c.sisa) / 60, int(c.sisa) % 60] if c.sisa > 0 else "Pesanannya keburu dingin", 19, Color(.6, .95, .6) if c.sisa > 30 else Color(1, .55, .4))
			if c.saran != "": var ls := F.get_string_size(c.saran, 0, -1, 25).x; draw_rect(Rect2(a.get_center().x - ls / 2 - 14, a.end.y - 145, ls + 28, 38), Color(.03, .04, .06, .62)); _t(Vector2(a.get_center().x, a.end.y - 118), c.saran, 25, Color(1, .82, .4), 1)
			if c.subjudul.size():
				var l := F.get_string_size(c.subjudul[1], 0, -1, 23).x; var tx := a.get_center().x; draw_rect(Rect2(tx - l / 2 - 16, a.end.y - 172, l + 32, 62), Color(.03, .04, .06, .66)); _t(Vector2(tx, a.end.y - 150), c.subjudul[0], 16, c.subjudul[3], 1); _t(Vector2(tx, a.end.y - 122), c.subjudul[1], 23, Color.WHITE, 1)
			if c.tuju != null and c.jarak > 5 and c.jarak < 320:   # tanda di dunia
				var w: Vector3 = c.tuju + Vector3(0, 2.7, 0); var k: Camera3D = c.u.kamera
				if not k.is_position_behind(w) and c.u.get_viewport().get_visible_rect().grow(40).has_point(k.unproject_position(w)): var p := k.unproject_position(w); draw_colored_polygon(PackedVector2Array([p + Vector2(0, 13), p + Vector2(-10, -3), p + Vector2(0, -8), p + Vector2(10, -3)]), Color(.05, .05, .06, .8)); draw_colored_polygon(PackedVector2Array([p + Vector2(0, 9), p + Vector2(-7, -2), p + Vector2(0, -5), p + Vector2(7, -2)]), Kontrol.AKSEN); _t(p + Vector2(0, -14), "%d m" % c.jarak, 16, Color.WHITE, 1)
		for n in c.kabar.size(): var z: Array = c.kabar[n]; _t(Vector2(a.end.x - 6, y + 104 + n * 28), ("▲ " if z[2] else "▼ ") + z[0], 20, Color(Color(.62, .95, .62) if z[2] else Color(1, .62, .5), minf(1, z[1])), 2)
