class_name Angkutan extends Node3D
## Angkot, ojek dan mobil online "Tarikan", dan kereta lokal. Semuanya bayar, benar-benar jalan di jalannya, dan boleh dilewati.
var u: Node; var rel: Array[PackedVector2Array] = []; var stasiun := {}; var naik := {}; var ka := {}; var rangkai: Array[Node3D] = []; var _suara: AudioStreamPlayer3D; var _klakson: AudioStreamPlayer3D; var _s_lama := 0.0; var laju_ka := 0.0; var ada := {}; var _sibuk := false; var _dengar := 0.0
const A_KA := .9; const T_KA := 22.0; const HENTI := 26.0   # percepatan (m/s2), lama memacu dan lama berhenti (detik)
const NAMA := {"st_cilegon": "Stasiun Kota Baja", "st_krenceng": "Stasiun Krenceng", "st_merak": "Stasiun Merak"}; const ONGKOS_KA := {"st_cilegonst_krenceng": 3000, "st_krencengst_merak": 4000, "st_cilegonst_merak": 6000}
static var JADWAL: Array = []   # [jam, stasiun, arah: 1 ke Merak, -1 ke Cilegon]
static func jarak_teks(j: float) -> String: return "%d m" % (roundi(j / 10) * 10) if j < 1000 else ("%.1f km" % (j / 1000)).replace(".", ",")
func siap(ut: Node) -> void:
	u = ut; if JADWAL.is_empty():
		for k in 5: for e in [[0.0, "st_cilegon", 1], [.5, "st_krenceng", 1], [1.5, "st_merak", -1], [2.5, "st_krenceng", -1]]: if 6.0 + 3.0 * k + e[0] <= 20.0: JADWAL.append([6.0 + 3.0 * k + e[0], e[1], e[2]])
	for r in u.dunia.D.rel.jalur: var P := PackedVector2Array(); for q in r: P.append(Vector2(q[0], q[1])); rel.append(P)
	for s in u.dunia.D.rel.stasiun: stasiun[s[0]] = [int(s[1]), float(s[2])]
	_suara = AudioStreamPlayer3D.new(); var w: AudioStreamWAV = load("res://aset/suara/mesin_diesel.wav").duplicate(); w.loop_mode = AudioStreamWAV.LOOP_FORWARD; w.loop_end = int(w.get_length() * w.mix_rate); _suara.stream = w; _suara.max_distance = 260; _suara.unit_size = 14; add_child(_suara); _klakson = AudioStreamPlayer3D.new(); _klakson.stream = load("res://aset/suara/klakson_besar.wav"); _klakson.pitch_scale = .72; _klakson.max_distance = 500; _klakson.unit_size = 30; add_child(_klakson)
func di_atas() -> bool: return not naik.is_empty() or not ka.is_empty()
# ---------------------------------------------------------------- tarif dan pesanan
func _jalan_besar(P: Vector3, r: float) -> Variant:
	var t = null; var d := r * r
	for x in u.lalu.titik2.sekitar(P, r): var j: float = Vector2(x[2].x - P.x, x[2].z - P.z).length_squared(); if j < d: d = j; t = x[2]
	return t
static func _bulat(x: float) -> int: return int(ceilf(x / 500.0)) * 500
func tawaran(P: Vector3, j: float, _n: String) -> Array:
	var jam: float = u.nasib.jam; var km := j / 1000.0; var ramai := 1.3 if jam >= 22.0 or jam < 5.0 else 1.0; var L := []; var dekat := j < 120.0
	var a := {"id": "angkot", "t": "Angkot", "harga": _bulat(3000.0 + 1200.0 * km), "bisa": true, "kenapa": ""}
	if dekat: a.bisa = false; a.kenapa = "Dekat, jalan kaki saja."
	elif jam < 5.0 or jam >= 21.0: a.bisa = false; a.kenapa = "Angkot cuma jalan jam 05.00 sampai 21.00."
	elif _jalan_besar(u.pemain.global_position, 110.0) == null: a.bisa = false; a.kenapa = "Angkot cuma lewat jalan besar. Jalan kaki dulu ke pinggir jalan."
	elif _jalan_besar(P, 260.0) == null: a.bisa = false; a.kenapa = "Angkot tidak lewat dekat situ."
	L.append(a); L.append({"id": "motor", "t": "Tarikan Motor", "harga": _bulat(maxf(7000.0, 4000.0 + 2300.0 * km) * ramai), "bisa": not dekat, "kenapa": "Dekat, jalan kaki saja."}); L.append({"id": "mobil", "t": "Tarikan Mobil", "harga": _bulat(maxf(14000.0, 8000.0 + 4000.0 * km) * ramai), "bisa": not dekat, "kenapa": "Dekat, jalan kaki saja."})
	for x in L: if x.bisa and u.cerita.V.uang < x.harga: x.bisa = false; x.kenapa = "Uangmu %s, ongkosnya %s. Belum sanggup." % [Layan.rp(int(u.cerita.V.uang)), Layan.rp(x.harga)]
	return L
func pesan(id: String, P: Vector3, n: String, harga: int) -> void:
	var p: Pemain = u.pemain; if _sibuk or di_atas(): return
	if p.motor or p.urusan != "" or p.udara: u.pesan("Turun dari kendaraan dulu."); return
	if u.cerita.terikat(): u.pesan("Selesaikan dulu urusan yang ini."); return
	if u.cerita.V.uang < harga: u.pesan("Uangnya kurang. Ongkosnya %s." % Layan.rp(harga)); return
	_sibuk = true; await u.gelapkan(); u.cerita.bayar(harga); var ke := P; if id == "angkot": var q = _jalan_besar(P, 260.0); if q != null: ke = q
	var c := _lintasan(p.global_position, ke)
	var j: String = {"angkot": "angkot", "motor": "matic", "mobil": "mpv"}[id]; var m := Kendaraan.buat(j, u.dunia.gabung, {"angkot": Color(.05, .22, .62), "motor": Color(.05, .05, .06), "mobil": Color(.62, .64, .66)}[id]); m.warna_dua(Color(.88, .40, .05)); _naiki(m, id, c, P if ke.distance_to(P) < 140.0 or id != "angkot" else ke, n)
	u.pesan({"angkot": "Naik angkot ke %s", "motor": "Ojek Tarikan ke %s", "mobil": "Mobil Tarikan ke %s"}[id] % n, 4); _sibuk = false; await u.terangkan()
## mobil geng menjemput pemain lalu kabur ke markasnya; polisi tetap mengejar
func jemput(m: Kendaraan, P: Vector3, n: String) -> void:
	if _sibuk or di_atas(): return
	_sibuk = true; await u.gelapkan(); m.get_parent().remove_child(m); _naiki(m, "geng", _lintasan(m.position, P), P, n); _sibuk = false; await u.terangkan()
func _lintasan(a: Vector3, ke: Vector3) -> Curve3D:
	var R: PackedVector2Array = u.cerita.jalur_ke(Vector2(a.x, a.z), Vector2(ke.x, ke.z)); if R.size() > 3: R.remove_at(0)
	if R.size() > 3 and R[-1].distance_to(R[-2]) < 90: R.remove_at(R.size() - 1)   # berhenti di jalan, bukan masuk halaman
	for k in 3:   # sudut dibulatkan
		var H := PackedVector2Array([R[0]]); for i in R.size() - 1: var g := minf(.25, 9.0 / maxf(R[i].distance_to(R[i + 1]), .1)); H.append(R[i].lerp(R[i + 1], g)); H.append(R[i].lerp(R[i + 1], 1 - g))
		H.append(R[-1]); R = H
	var c := Curve3D.new(); c.bake_interval = 1.0; for q in R: c.add_point(Vector3(q.x, 0, q.y))
	return c
func _naiki(m: Kendaraan, id: String, c: Curve3D, tj: Vector3, n: String) -> void:
	var p: Pemain = u.pemain; var j := m.jenis; m.transform = Transform3D.IDENTITY; m.satu(false); p.set_physics_process(false); p.bentuk.disabled = true; p.add_child(m); p.motor = m; p.urusan = "tumpang"; p.gas = 0; p.laju = 0
	naik = {"id": id, "c": c, "s": 0.0, "v": 0.0, "L": c.get_baked_length(), "ke": tj, "n": n, "macet": 0.0, "terobos": 0.0}
	if m.dua:
		var a := RandomNumberGenerator.new(); a.randomize(); var o := Orang.buat(Orang.warga(["rp_pria1", "rp_pria2", "bapak"][a.randi() % 3]), u.dunia.gabung, a, true); o.warna_asli(Color(.80, .32, .03), Color(.05, .05, .06))
		m.gantung.add_child(o); o.rotation.y = PI / 2; o.setang(j, false, 0.0); o.luwes.active = true; naik.sopir = o; p.remove_child(p.orang); m.gantung.add_child(p.orang); p.orang.T.active = false; p.orang.akar.rotation = Vector3.ZERO; p.orang.kini = ""; Cerita.dudukkan(p.orang, m, false); p.orang.helm.visible = true; p.orang.luwes.tapak = 0; p.orang.luwes.condong = Vector2.ZERO
	else: p.orang.visible = false
	_letak(true); p.ganti_mode.emit()
func _letak(awal := false, dt := .016) -> void:
	var p: Pemain = u.pemain; var c: Curve3D = naik.c; var m := p.motor; var pr := m.as_ / 2; var a := c.sample_baked(minf(naik.s + pr, naik.L)); var b := c.sample_baked(maxf(naik.s - pr, 0.0)); var t := (a - b).normalized() if a.distance_to(b) > .05 else p.depan(); var z := (a + b) / 2; var w := atan2(-t.z, t.x); z.y = u.dunia.tinggi_di(z.x, z.z, (p.y if not awal else 0.0) + .4)
	if not awal: z.y = lerpf(p.y, z.y, minf(1, dt * 10))
	var beda := wrapf(w - p.arah, -PI, PI); if awal: beda = 0; p.arah = w
	else: p.arah = wrapf(p.arah + beda * minf(1, dt * 9), -PI, PI)
	p.global_position = z; p.y = z.y; p.hadap = p.arah + PI / 2; p.laju = naik.v; m.rotation.y = p.arah; m.gelinding(naik.v * dt, clampf(beda * 2.5, -.5, .5)); m.miring.rotation.x = lerpf(m.miring.rotation.x, clampf(-beda * naik.v * .5, -.35, .35) if m.dua else 0.0, minf(1, dt * 5))
	if awal: p.reset_physics_interpolation(); u.yaw = p.arah - PI / 2; u._yaw = u.yaw; u._diam_kamera = 0; u.pusat_kamera = z + Vector3(0, 1.5, 0)
func _physics_process(dt: float) -> void:
	if u == null or u.pemain == null: return
	if not naik.is_empty(): _jalan(dt)
	_kereta(dt)
func _jalan(dt: float) -> void:
	if _sibuk or u.cerita.kunci(): return
	var p: Pemain = u.pemain; var c: Curve3D = naik.c; var maks: float = {"angkot": 11.5, "motor": 15.5, "mobil": 15.0, "geng": 21.0}[naik.id]; var s: float = naik.s; var sis: float = naik.L - s
	for d in [8.0, 20.0, 34.0]:
		var t0 := c.sample_baked(minf(s + d, naik.L)) - c.sample_baked(minf(s + d - 5, naik.L)); var t1 := c.sample_baked(minf(s + d + 8, naik.L)) - c.sample_baked(minf(s + d + 3, naik.L)); if t0.length() > 1 and t1.length() > 1: var k := absf(t0.signed_angle_to(t1, Vector3.UP)) / 8.0; maks = minf(maks, sqrt(5.0 / maxf(k, .01) + 5.0 * maxf(0, d - 8)))
	maks = minf(maks, sqrt(maxf(0.1, 5.0 * (sis - .3)))); var gap := 99.0; var P := p.global_position; var dp := p.depan(); var sp := dp.cross(Vector3.UP); naik.terobos = maxf(0, naik.terobos - dt)
	if naik.terobos <= 0: for i in u.lalu.jumlah:
		var q = u.lalu.K[i]; var e: Vector3 = q.k.position - P; if absf(e.x) > 24 or absf(e.z) > 24: continue
		var mj := e.dot(dp); if mj > 0 and absf(e.dot(sp)) < (1.3 if q.k.dua and p.motor.dua else 1.9): gap = minf(gap, mj - Kendaraan.PANJANG[q.k.jenis] - Kendaraan.PANJANG[p.motor.jenis] - 1.4)
	maks = minf(maks, maxf(0, gap * 1.1)); naik.macet = naik.macet + dt if maks < .5 and sis > 3 else 0.0; if naik.macet > (.7 if naik.id == "geng" else 3.0): naik.macet = 0.0; naik.terobos = 4.0
	naik.v = move_toward(naik.v, maks, dt * (8.0 if maks < naik.v else (5.0 if naik.id == "geng" else 2.8))); naik.s = minf(naik.L, s + naik.v * dt); p.gas = 1.0 if maks > naik.v else 0.0; var lama: float = p.laju; _letak(false, dt); p.motor.ayun(dt, clampf((naik.v - lama) / dt, -8, 4), 0, naik.v); p.motor.rem(1.0 if maks < lama - .2 else 0.0)
	if naik.has("sopir"): naik.sopir.setang(p.motor.jenis, naik.v < .7, 0.0)
	if sis < .8: _sampai(true)
func lewati() -> void:
	if _sibuk: return
	if naik.get("id", "") == "geng" and u.hukum.bintang > 0: u.pesan("Polisinya masih nempel. Pegangan!", 3); return
	if not naik.is_empty(): _sampai(false)
	elif not ka.is_empty(): _ka_sampai(true)
func henti() -> void:
	if naik.is_empty() or _sibuk: return
	_sibuk = true; await u.gelapkan(); var p: Pemain = u.pemain; var k: Vector3 = p.global_position + p.depan().cross(Vector3.UP) * -3.2; _lepas(k, p.arah); _sibuk = false; await u.terangkan()
func _sampai(habis: bool) -> void:
	_sibuk = true; await u.gelapkan(); if not habis: u.nasib.maju((naik.L - naik.s) / 13.0 / Nasib.DETIK_PER_JAM)
	var ke: Vector3 = naik.ke; var uj: Vector3 = naik.c.sample_baked(naik.L); var h: float = u.pemain.arah; var tj := uj; if Vector2(ke.x - uj.x, ke.z - uj.z).length() < 420.0: tj = ke
	for k in u.GEDUNG: var m: Array = u.dunia.D.tempat[k].titik.masuk; if Vector2(m[0] - ke.x, m[2] - ke.z).length() < 2: h = m[3]
	var n: String = naik.n; var gg: bool = naik.id == "geng"; _lepas(tj, h); if gg: u.geng.sampai_markas()
	else: u.pesan("Sampai: " + n)
	_sibuk = false; await u.terangkan()
func _lepas(P: Vector3, h: float) -> void:
	var p: Pemain = u.pemain; var m := p.motor; if p.orang.get_parent() != p: p.orang.get_parent().remove_child(p.orang); p.add_child(p.orang); p.orang.helm.visible = false; p.orang.A.stop(); p.orang.kini = ""
	p.orang.position = Vector3.ZERO; p.orang.rotation = Vector3.ZERO; p.orang.visible = true; if m: p.remove_child(m); m.queue_free()
	p.motor = null; p.urusan = ""; p.gas = 0; naik = {}; ka = {}; p.bentuk.disabled = false; p.set_physics_process(true); p.orang.T.active = true; p.orang._mode = ""; p.orang.mode("kaki", 0.0); p.orang.langkah(0); p.ganti_mode.emit(); u.pindah(P, h)
# ---------------------------------------------------------------- kereta: rangkaian mengikuti rel, jadwalnya mengikuti jam permainan
func _titik(j: int, s: float) -> Vector2: var R := rel[j]; var x := clampf(s / 4.0, 0, R.size() - 1.001); return R[int(x)].lerp(R[int(x) + 1], x - int(x))
func panjang(j: int) -> float: return (rel[j].size() - 1) * 4.0
func _buat_rangkai() -> void:
	for i in 5:
		var k := Node3D.new(); add_child(k); var x := MeshInstance3D.new(); x.mesh = Kendaraan.jaring("lok_badan" if i in [0, 4] else "gerbong_badan"); x.material_override = u.dunia.gabung; x.set_instance_shader_parameter("w_utama", Color(.86, .85, .80)); x.set_instance_shader_parameter("w_dua", Color(.04, .30, .34)); if i == 0: x.rotation.y = PI
		k.add_child(x); var b := AnimatableBody3D.new(); b.sync_to_physics = false; b.collision_layer = 4; b.collision_mask = 0; var c := CollisionShape3D.new(); var q := BoxShape3D.new(); q.size = Vector3(14.6, 3.0, 2.6); c.shape = q; c.position.y = 1.9; b.add_child(c); k.add_child(b); rangkai.append(k)
func _susun_ka(j: int, s: float, tampil: bool) -> void:
	if tampil and rangkai.is_empty(): _buat_rangkai()
	for i in rangkai.size():
		var k := rangkai[i]; var o := s + (i - 2) * 15.15; var ok: bool = tampil and o > 6.0 and o < panjang(j) - 6.0; if k.visible != ok: k.visible = ok; k.get_child(1).collision_layer = 4 if ok else 0; k.reset_physics_interpolation()
		if not ok: continue
		var a := _titik(j, o + 5.0); var b := _titik(j, o - 5.0); var m := (a + b) / 2; var jauh := k.position.distance_to(Vector3(m.x, .17, m.y)) > 20.0; k.position = Vector3(m.x, .17, m.y); k.rotation.y = atan2(-(a.y - b.y), a.x - b.x); if jauh: k.reset_physics_interpolation()
static func _d(t: float) -> float: return .5 * A_KA * t * t if t < T_KA else .5 * A_KA * T_KA * T_KA + (t - T_KA) * A_KA * T_KA
## keadaan kereta menurut jadwal di stasiun st: {} kalau tidak sedang lewat
func di_stasiun(st: String) -> Dictionary:
	for e in JADWAL:
		if e[1] != st: continue
		var t: float = (u.nasib.jam - e[0]) * Nasib.DETIK_PER_JAM; if t < -(HENTI + T_KA + 16.0) or t > T_KA + 16.0: continue
		var datang: int = {"st_cilegon": 1, "st_merak": -1, "st_krenceng": -e[2]}[st]; var pergi: int = {"st_cilegon": 1, "st_merak": -1, "st_krenceng": e[2]}[st]; var s: float = stasiun[st][1]
		return {"e": e, "t": t, "s": s + (datang * _d(-HENTI - t) if t < -HENTI else (pergi * _d(t) if t > 0 else 0.0)), "henti": t >= -HENTI and t <= 0, "v": A_KA * minf(-HENTI - t if t < -HENTI else maxf(t, 0), T_KA)}
	return {}
func berikut(st: String) -> Variant:   # keberangkatan berikutnya hari ini
	for e in JADWAL: if e[1] == st and e[0] > u.nasib.jam - .001: return e
	return null
func _kereta(dt: float) -> void:
	if not ka.is_empty(): _ka_jalan(dt); return
	var P: Vector3 = u.pemain.global_position; var st := ""; var d := 700.0
	for n in stasiun: var q: Array = u.dunia.D.tempat[n].p; var j := Vector2(q[0] - P.x, q[1] - P.z).length(); if j < d: d = j; st = n
	var x := di_stasiun(st) if st != "" else {}; laju_ka = 0.0
	if x.is_empty() and not ada.is_empty(): ada = {}; _susun_ka(0, 0, false); _suara.stop()
	if not x.is_empty():
		var j: int = stasiun[st][0]; if ada.is_empty(): _suara.play()
		if ada.get("t", 0.0) < -HENTI - 14.0 and x.t >= -HENTI - 14.0 or ada.get("t", 1.0) < 0.0 and x.t >= 0.0: _klakson.play()
		ada = x; ada.st = st; laju_ka = x.v; _susun_ka(j, x.s, true); var q := _titik(j, x.s); _suara.global_position = Vector3(q.x, 2, q.y); _klakson.global_position = _suara.global_position; _suara.pitch_scale = .55 + x.v * .02
		if x.v > 3.0 and not u.berhenti() and not _sibuk:   # ketabrak
			for i in 5: var o: Vector3 = rangkai[i].global_transform.affine_inverse() * P; if rangkai[i].visible and absf(o.x) < 7.6 and absf(o.z) < 1.75: u.pingsan("Ketabrak kereta di perlintasan. Untung masih hidup."); break
func aksi(P: Vector3) -> Array:   # tombol yang muncul di stasiun dan di pinggir jalan
	if di_atas() or _sibuk: return []
	for n in stasiun:
		if not u.dunia.di_lahan(n, P, .5): continue
		var x := di_stasiun(n); var t: Array = u.dunia.D.tempat[n].titik.naik
		if not x.is_empty() and x.henti: return ["Naik kereta", _pilih_ka.bind(n, x.e)] if Vector2(P.x - t[0], P.z - t[2]).length() < 15.0 and u.dunia.setempat(n, P).y > 2.0 else ["Kereta datang", func(): u.pesan("Keretanya sudah di peron. Cepat, sebentar lagi berangkat!")]
		return ["Tunggu kereta", tunggu.bind(n)]
	var jam: float = u.nasib.jam; if jam >= 5.0 and jam < 21.0: for i in u.lalu.jumlah: var q = u.lalu.K[i]; if q.k.jenis == "angkot" and q.k.position.distance_to(P) < 9.0: return ["Stop angkot", func(): u.peta.buka("angkot")]
	return []
func tunggu(st: String) -> void:
	var e = berikut(st); if _sibuk: return
	if e == null or u.nasib.jam < 4.5: u.pesan("Kereta terakhir sudah lewat. Berangkat lagi besok pagi jam 06.00." if e == null else "Loketnya belum buka. Kereta pertama jam 06.00.", 5); return
	var sisa: float = (e[0] - u.nasib.jam) * Nasib.DETIK_PER_JAM; if sisa < HENTI + 30: u.pesan("Kereta ke %s berangkat %s. Tunggu di peron." % ["Merak" if e[2] > 0 else "Kota Baja", u.nasib.teks_jam(e[0])], 5); return
	_sibuk = true; await u.gelapkan(); u.nasib.maju((sisa - HENTI - 16.0) / Nasib.DETIK_PER_JAM); var t: Array = u.dunia.D.tempat[st].titik.peron; u.pindah(Vector3(t[0], t[1], t[2]), t[3]); u.pesan("Kereta ke %s berangkat %s." % ["Merak" if e[2] > 0 else "Kota Baja", u.nasib.teks_jam(e[0])], 6); _sibuk = false; await u.terangkan()
func ongkos(a: String, b: String) -> int: return ONGKOS_KA.get(a + b, ONGKOS_KA.get(b + a, 0))
func _pilih_ka(st: String, e: Array) -> void:
	if u.cerita.terikat(): u.pesan("Selesaikan dulu urusan yang ini."); return
	var T := {"st_cilegon1": ["st_krenceng", "st_merak"], "st_krenceng1": ["st_merak"], "st_krenceng-1": ["st_cilegon"], "st_merak-1": ["st_krenceng", "st_cilegon"]}["%s%d" % [st, e[2]]] as Array
	u.pilihan("Kereta lokal jam " + u.nasib.teks_jam(e[0]), "Turun di mana?", T.map(func(k): return ["%s   %s" % [NAMA[k], Layan.rp(ongkos(st, k))], naik_ka.bind(st, k, e)]) + [["Tidak jadi", func(): pass]])
func naik_ka(a: String, b: String, e: Array) -> void:
	var p: Pemain = u.pemain; var h := ongkos(a, b); if p.motor or p.urusan != "" or _sibuk: return
	if u.cerita.V.uang < h: u.pesan("Uangnya kurang. Tiketnya %s." % Layan.rp(h)); return
	_sibuk = true; await u.gelapkan(); u.cerita.bayar(h); var arah: int = e[2]; var S := ["st_cilegon", "st_krenceng", "st_merak"]; if arah < 0: S.reverse()
	var W := {"st_cilegonst_krenceng": .5, "st_krencengst_merak": 1.0, "st_merakst_krenceng": 1.0, "st_krencengst_cilegon": .5}; var R := []; var i := S.find(a); var T: float = e[0]
	while S[i] != b:   # [rel, dari, sampai, jam awal, jam akhir, berhenti di stasiun ini]
		var x: String = S[i]; var y: String = S[i + 1]; var w: float = W[x + y]; var sx: Array = stasiun[x]; var sy: Array = stasiun[y]
		if sx[0] == sy[0]: R.append([sx[0], sx[1], sy[1], T, T + w, y])
		else: var ux: float = panjang(0) - 45.0 if sx[0] == 0 else 45.0; var uy: float = 45.0 if sy[0] == 1 else panjang(0) - 45.0; var bg: float = absf(ux - sx[1]) / (absf(ux - sx[1]) + absf(uy - sy[1])); R.append([sx[0], sx[1], ux, T, T + w * bg, ""]); R.append([sy[0], uy, sy[1], T + w * bg, T + w, y])
		T += w; i += 1
	ka = {"R": R, "i": 0, "s": R[0][1], "v": 0.0, "ke": b, "jeda": 1.0, "T": T}; u.nasib.jam = maxf(u.nasib.jam, e[0]); p.set_physics_process(false); p.bentuk.disabled = true; p.urusan = "tumpang"; p.orang.visible = false; if not _suara.playing: _suara.play()
	_ka_letak(true); p.ganti_mode.emit(); _klakson.play(); u.pesan("Naik kereta ke %s" % NAMA[b], 4); _sibuk = false; await u.terangkan()
func _ka_letak(awal := false) -> void:
	var p: Pemain = u.pemain; var r: Array = ka.R[ka.i]; _susun_ka(r[0], ka.s, true); var q := _titik(r[0], ka.s); var t := (_titik(r[0], ka.s + 3) - _titik(r[0], ka.s - 3)).normalized() * signf(r[2] - r[1]); p.global_position = Vector3(q.x, 1.4, q.y); p.y = 0.0; p.arah = atan2(-t.y, t.x); p.hadap = p.arah + PI / 2; p.laju = ka.v; _suara.global_position = p.global_position; _klakson.global_position = p.global_position; _suara.pitch_scale = .55 + ka.v * .02; laju_ka = ka.v
	if awal: p.reset_physics_interpolation(); u.yaw = p.arah - PI / 2 + .75; u._yaw = u.yaw; u.pitch = -.12; u._diam_kamera = 0; u.pusat_kamera = p.global_position + Vector3(0, 1.5, 0); u.dunia.siapkan(q, 260.0)
func _ka_jalan(dt: float) -> void:
	if _sibuk or u.cerita.kunci(): return
	var r: Array = ka.R[ka.i]; if ka.jeda > 0: ka.jeda -= dt; ka.v = 0.0; _ka_letak(); return
	var sis := absf(r[2] - ka.s); var maks := minf(24.0, sqrt(2 * 1.1 * sis) + .4) if r[5] != "" else 24.0; ka.v = move_toward(ka.v, maks, dt * (3.0 if maks < ka.v else 1.5)); ka.s = move_toward(ka.s, r[2], ka.v * dt); u.nasib.jam = lerpf(r[3], r[4], absf(ka.s - r[1]) / absf(r[2] - r[1])); _ka_letak()
	if absf(r[2] - ka.s) > .3: return
	if ka.i == ka.R.size() - 1: _ka_sampai(false); return
	if r[5] == "": _pindah_rel()
	else: ka.i += 1; ka.s = ka.R[ka.i][1]; ka.v = 0.0; ka.jeda = 5.0; u.pesan(NAMA[r[5]] + ". Berhenti sebentar."); _klakson.play()
func _pindah_rel() -> void: _sibuk = true; await u.gelapkan(); ka.i += 1; ka.s = ka.R[ka.i][1]; _ka_letak(true); _sibuk = false; await u.terangkan()
func _ka_sampai(lewat: bool) -> void:
	_sibuk = true; await u.gelapkan(); var b: String = ka.ke; u.nasib.jam = ka.T - (HENTI - 4.0) / Nasib.DETIK_PER_JAM; u.nasib.segar(true); if lewat: u.nasib.tenaga = maxf(4, u.nasib.tenaga - 2)
	var t: Array = u.dunia.D.tempat[b].titik.peron; _lepas(Vector3(t[0], t[1], t[2]), t[3] + PI); ada = {}; u.pesan("Sampai di " + NAMA[b]); _sibuk = false; await u.terangkan()
