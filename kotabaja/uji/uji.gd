extends Node
## Otomatis: foto beberapa sudut & uji gerak. -- foto <awalan> | -- uji
var utama: Node
func _ready() -> void:
	var a := OS.get_cmdline_user_args(); if a[0] == "ujikota" and "foto=" in " ".join(a): RenderingServer.render_loop_enabled = false
	await get_tree().create_timer(.3).timeout
	if a[0] == "foto": await _foto(a[1], a[2] if a.size() > 2 else "siang", a[3] if a.size() > 3 else "")
	if a[0] == "uji": await _uji()
	if a[0] == "lod":
		for j in Kendaraan.RODA: var q := []; var am: ArrayMesh = Kendaraan.jaring(j + "_utuh"); var sf := RenderingServer.mesh_get_surface(am.get_rid(), 0); for l in sf.lods: q.append([snappedf(l.edge_length, .001), l.index_data.size() / (2 if sf.vertex_count <= 65535 else 4) / 3]); print(j, " ", sf.index_count / 3, " ", q)
	if a[0] == "ujimobil": await _semua_mobil(utama.pemain, Array(a[1].split(",")) if a.size() > 1 else Kendaraan.KABIN.keys()); print("gagal: ", gagal)
	if a[0] == "ujitabrak": await _tabrak(utama.pemain); print("gagal: ", gagal)
	if a[0] == "ujijalan": await _jalan_panjang(utama.pemain); print("gagal: ", gagal)
	if a[0] == "ukur": await _ukur()
	if a[0] == "dekat": await _dekat(a[1])
	if a[0] == "film": await _film(a[1], a[2])
	if a[0] == "ujigedung": await _uji_gedung(a[1].split(",")); print("GAGAL " if gagal else "SELESAI ", gagal)
	if a[0] == "memori": await _memori()
	if a[0] == "ukurduduk": await _ukur_duduk()
	if a[0] == "fotobonceng": await _foto_bonceng(a[1])
	if a[0] == "ujipergi": await _uji_pergi(a[1] if a.size() > 1 else "", a[2] if a.size() > 2 else ""); print("GAGAL " if gagal else "SELESAI ", gagal)
	if a[0] == "telusur": await _telusur(a[1], a[2].split_floats(","), a[3].split_floats(","))
	if a[0] == "ujimacet": utama.lalu.acak.seed = int(a[1]); for q in utama.lalu.K: utama.lalu._sekitar(q, Vector3(-20, 0, -60), 30.0)
	if a[0] == "ujimacet": utama.pemain.taruh(Vector3(-20, 0, -60), 0); await _uji_macet()
	if a[0] == "ujilanjut": await _uji_lanjut(); print("GAGAL " if gagal else "SELESAI ", gagal)
	if a[0] == "ujijauh": await _uji_jauh(a[1], float(a[2]), float(a[3])); print("GAGAL " if gagal else "SELESAI ", gagal)
	if a[0] == "lihat": await _lihat(a[1], a[2], a.slice(3))
	if a[0] == "naik": await _naik(a[1], a[2])
	if a[0] == "misi": var c3: Node = load("res://uji/uji_misi.gd").new(); c3.t = self; add_child(c3); await c3.main_(a.slice(1)); print("SELESAI"); get_tree().quit(); return
	if a[0] == "trailer": var c2: Node = load("res://uji/uji_trailer.gd").new(); c2.t = self; add_child(c2); await c2.main_(a.slice(1)); print("SELESAI"); get_tree().quit(); return
	if a[0] == "ujikota": var c: Node = load("res://uji/uji_kota.gd").new(); c.t = self; add_child(c); await c.main_(a.slice(1)); print("GAGAL " if gagal else "SELESAI ", gagal)
	if a[0] == "ujiizin": var c: Node = load("res://uji/uji_izin.gd").new(); c.t = self; add_child(c); await c.main_(a[1], a[2] if a.size() > 2 else ""); print("GAGAL " if gagal else "SELESAI ", gagal)
	if a[0] == "ujicerita": var c: Node = load("res://uji/uji_cerita.gd").new(); c.t = self; add_child(c); await c.main_(a[1], a[2] if a.size() > 2 else ""); print("GAGAL " if gagal else "SELESAI ", gagal)
	get_tree().quit()
var gagal := 0
func cek(n: String, ok: bool, ket = "") -> void:
	print("OK    " if ok else "GAGAL ", n, "  ", ket)
	if not ok: gagal += 1
func tunggu(d: float) -> void:
	for i in int(d * 60): await get_tree().physics_frame
func _uji() -> void:
	var p: Pemain = utama.pemain; var k: Kontrol = utama.kontrol; var c := Vector3(utama.dunia.pusat.x, 0, utama.dunia.pusat.y); k.set_process(false); utama.lalu.atur(0); await tunggu(.5)
	var a := p.global_position; utama.yaw = atan2(-(c - a).x, -(c - a).z); utama._diam_kamera = 0; p.masukan = Vector2(0, -1); await tunggu(2); cek("stik penuh = jalan, bukan lari", p.laju > 1.4 and p.laju < 2.1, p.laju); var sl: Array = await _luncur(p, 3.0); cek("telapak tidak meluncur saat jalan", sl[0] < .22 and sl[1] > 40, "%.2f m/dtk, %d contoh" % sl); p.taruh(Vector3(112, 0, -5.4), -.62); utama.yaw = -.62 - PI / 2; utama.lalu.atur(0); p.lari = true; await tunggu(2.4); sl = await _luncur(p, 1.5); cek("telapak tidak meluncur saat lari", sl[0] < .75 and sl[1] > 10, "%.2f m/dtk, %d contoh, laju %.1f" % [sl[0], sl[1], p.laju])
	p.taruh(a, 0); p.lari = true; var puncak := 0.0
	for i in 60 * 14: await get_tree().physics_frame; utama.yaw = atan2(-(c - p.global_position).x, -(c - p.global_position).z); puncak = maxf(puncak, p.global_position.y); p.masukan = Vector2(1, -.3) if i % 60 < 20 and p.laju < 1.0 and puncak < 3 else (p.masukan if i % 60 < 20 and p.masukan.x > .5 else Vector2(0, -1))
	cek("naik tangga menara", puncak > 3.2, puncak); cek("ditahan tiang menara", Vector2(p.global_position.x - c.x, p.global_position.z - c.z).length() > 3.6, Vector2(p.global_position.x - c.x, p.global_position.z - c.z).length()); p.masukan = Vector2.ZERO; p.lari = false; p.lompat(); await tunggu(.35); cek("lompat", p.udara and p._lompat == "Lompat", p._lompat); await tunggu(1.4); cek("mendarat", not p.udara and p._lompat == "", p._lompat)
	await _sentuh()
	p.taruh(Vector3(5.6, 0, -42.0), 0); await tunggu(.6); cek("motor terdeteksi", utama.dekat != null); utama.tekan("naik"); await tunggu(.1); cek("jalan dulu ke motor", p.urusan == "dekati", p.urusan); await tunggu(4.2); cek("naik motor", p.motor != null and p.orang.helm.visible and p.urusan == "", p.urusan); var tg: Array = _tangan(p); cek("tangan menempel setang", tg.max() < .05, tg)
	# melaju di Tirtayasa menjauh dari bundaran
	p.taruh(Vector3(112, 0, -5.4), 0.0); p.arah = -.62; p.gas = 1; await tunggu(3.0); cek("motor ngebut", p.laju > 9, p.laju); var h := p.arah; p.masukan = Vector2(1, 0); await tunggu(.35); cek("belok kanan", p.arah < h - .05, p.arah - h); p.masukan = Vector2.ZERO; p.gas = 0; p.rem_ = 1; await tunggu(2.2); cek("rem", absf(p.laju) < 2.4, p.laju); p.rem_ = 0; await tunggu(1.5)
	# tabrak tembok ruko tegak lurus
	var tembus := 0; var n := 0; utama.tabrakan.bisa_lempar = false
	for d in _semua_dinding():
		var A := Vector2(d[0], -d[1]); var B := Vector2(d[2], -d[3]); var m := (A + B) / 2
		if A.distance_to(B) < 6 or m.distance_to(utama.dunia.pusat) > 200: continue
		var t := (B - A).normalized(); var o := Vector2(-t.y, t.x)   # luar gedung
		var mulai := m + o * 7.0
		if not utama.get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(Vector3(mulai.x, 1, mulai.y), Vector3(m.x, 1, m.y) + Vector3(o.x, 0, o.y) * .3, 2)).is_empty(): continue
		p.taruh(Vector3(mulai.x, 0, mulai.y), atan2(o.y, -o.x)); p.laju = 24; p.gas = 1; await tunggu(.7); n += 1; var j := (Vector2(p.global_position.x, p.global_position.z) - m).dot(o)
		if j < 0 and absf((Vector2(p.global_position.x, p.global_position.z) - m).dot(t)) < A.distance_to(B) / 2: tembus += 1
		if n >= 24: break
	p.gas = 0; utama.tabrakan.bisa_lempar = true; cek("tidak tembus tembok saat 86 km/jam", tembus == 0 and n >= 20, "%d dari %d" % [tembus, n]); p.laju = 0; var np: int = utama.parkir.size(); utama.tekan("turun"); utama.tekan("turun"); await tunggu(1.4); cek("turun motor", p.motor == null and p.orang.get_parent() == p and utama.parkir.any(func(z): return z.global_position.distance_to(p.global_position) < 2.5), [p.motor == null, p.orang.get_parent() == p, p.urusan, np, utama.parkir.size(), p.global_position])
	p.taruh(Vector3(c.x + 500, 0, c.z), 0); await tunggu(.2); cek("batas wilayah", Vector2(p.global_position.x, p.global_position.z).distance_to(utama.dunia.pusat) < utama.dunia.radius + 1); p.taruh(Vector3(-20, 0, -60), 0)
	# lalu lintas
	await _uji_macet()
	print("gagal: ", gagal)
## tiap jenis kendaraan: datangi, masuk, jalan, belok, rem, keluar
func _semua_mobil(p: Pemain, daftar: Array) -> void:
	utama.kontrol.set_process(false); utama.lalu.atur(0); await tunggu(.5)
	p.taruh(Vector3(112, 0, -5.4), -.62); p.lari = true; p.masukan = Vector2(0, -1); utama.yaw = -.62 - PI / 2; await tunggu(2.0); p.lompat(); var g := p._lompat; await tunggu(.3); var y1 := p.udara; await tunggu(.7); cek("lompat sambil lari", g in ["LompatL", "LompatR"] and y1 and not p.udara and p._lompat == "" and p.laju > 3.5, [g, p.laju]); p.lari = false; p.masukan = Vector2.ZERO; await tunggu(.6)
	for j: String in daftar:
		p.taruh(Vector3(8, 0, -55), 0); utama.urus_parkir(Vector2(8, -55), 9999)
		var m: Kendaraan = null
		for x: Kendaraan in utama.parkir: if x.jenis == j and x.position.distance_to(Vector3(8, 0, -55)) < 40.0: m = x
		if m == null: for x: Kendaraan in utama.parkir: if x.jenis == j and (m == null or x.position.distance_to(Vector3(8, 0, -55)) < m.position.distance_to(Vector3(8, 0, -55))): m = x
		if m == null: cek(j + " ada", false); continue
		p.taruh(m.global_position + m.global_transform.basis * Vector3(Kendaraan.PANJANG[j] + .9, 0, -.4), 0); await tunggu(.6); var ada: bool = utama.dekat != null; utama.dekat = m; utama.tekan("naik"); var lama := 0.0
		while (p.urusan != "" or p.motor == null) and lama < 12.0: await tunggu(.1); lama += .1
		var masuk: bool = p.motor == m and p.urusan == ""; await tunggu(.3); var tg := 0.0
		if masuk: for k in ["hand.L", "hand.R"]: tg = maxf(tg, absf(m.setir.global_position.distance_to(_tulang(p, k)) - .20))
		p.taruh(Vector3(196, 0, 53.6), 2.56); p.gas = 1; await tunggu(3.0); var v := p.laju; var h := p.arah; p.masukan = Vector2(1, 0); await tunggu(.7); var bl := h - p.arah; p.masukan = Vector2.ZERO; p.gas = 0; p.rem_ = 1; lama = 0.0
		while p.laju > .1 and lama < 6.0: await tunggu(.1); lama += .1
		await tunggu(.8); var mundur := p.laju; p.rem_ = 0; await tunggu(2.0); p.laju = 0; utama.tekan("turun"); await tunggu(2.4)
		cek(j, ada and masuk and tg < .09 and v > (3.0 if j == "forklift" else 4.0) and bl > .08 and mundur < -.8 and p.motor == null and p.bentuk.shape is CapsuleShape3D and m.tubuh != null, "tombol %s, masuk %s, tangan %.2f, %.0f km/jam, belok %.2f, mundur %.1f, keluar %s" % [ada, masuk, tg, v * 3.6, bl, mundur, p.motor == null]); utama.parkir.erase(m); m.queue_free()
## mobil tidak boleh menembus tembok, dan harus bisa keluar dari plaza lewat celah pembatas
func _tabrak(p: Pemain) -> void:
	utama.kontrol.set_process(false); utama.lalu.atur(0); await tunggu(.5)
	for j in ["balap", "bus"]:
		p.taruh(Vector3(8, 0, -55), 0); utama.urus_parkir(Vector2(8, -55), 9999)
		var m: Kendaraan; for x: Kendaraan in utama.parkir: if x.jenis == j: m = x
		p.taruh(m.global_position + m.global_transform.basis * (p.sisi_pintu(m) + Vector3(0, 0, .4)), 0); await tunggu(.3); utama.dekat = m; utama.tekan("naik"); await tunggu(4.0); cek(j + " siap", p.motor == m and p.urusan == "", p.urusan)
		# dinding ruko di selatan jalan: pilih tembok panjang terdekat, tabrak tegak lurus
		var w: Array = []; for d: Array in _semua_dinding(): if Vector2(d[0] - d[2], d[1] - d[3]).length() > 20.0 and Vector2(d[0], -d[1]).distance_to(Vector2(-20, -30)) < 45.0: w = d; break
		var a := Vector2(w[0], -w[1]); var b := Vector2(w[2], -w[3]); var t := (a + b) / 2; var n := (b - a).orthogonal().normalized(); if (Vector2(0, -45) - t).dot(n) < 0: n = -n
		var tembus := 9.0
		for v in [12.0, 30.0]:
			var s := t + n * 14.0; p.taruh(Vector3(s.x, 0, s.y), 0); p.arah = atan2(n.y, -n.x); p.laju = v; p.gas = 1.0
			for i in 150: await get_tree().physics_frame; tembus = minf(tembus, (Vector2(p.global_position.x, p.global_position.z) - t).dot(n))
		p.gas = 0; cek(j + " ditahan tembok", tembus > Kendaraan.PANJANG[j] * .8 and tembus < 9.0, tembus); p.laju = 0; p.rem_ = 0
		for g: Vector2 in utama.dunia.KELUAR:
			var arah := (g - Vector2(6, -56)).normalized(); if g.y > -45 and g.x < 10: arah = Vector2(.24, .97)   # tegak lurus tepi plaza
			var s := g - arah * 9.0; p.taruh(Vector3(s.x, 0, s.y), 0); p.arah = atan2(-arah.y, arah.x); p.laju = 0; p.gas = .8; await tunggu(3.2 if j == "balap" else 6.0); p.gas = 0; var maju := (Vector2(p.global_position.x, p.global_position.z) - g).dot(arah); p.laju = 0; cek("%s keluar lewat celah %s" % [j, g], maju > 1.0, maju)
		utama.tekan("turun"); await tunggu(2.5)
## dari bundaran ke Masjid Agung: naik JPO, berkendara tanpa celah, lalu lintas & parkir ikut, batas wilayah
func _arah_ke(p: Pemain, t: Vector2) -> void: var d := t - Vector2(p.global_position.x, p.global_position.z); utama.yaw = atan2(-d.x, -d.y); utama._diam_kamera = 0; p.masukan = Vector2(0, -1)
func _jalan_panjang(p: Pemain) -> void:
	utama.kontrol.set_process(false); utama.lalu.atur(0); await tunggu(.4); var J: Dictionary = utama.dunia.D.jpo[0]; var v := func(a: Array) -> Vector2: return Vector2(a[0], -a[1])
	var L := [v.call(J.a), v.call(J.b), v.call(J.q)]; var s: Vector2 = v.call(J.p); p.taruh(Vector3(s.x, 0, s.y), 0); var tinggi := 0.0; var atas := false
	for t in L:
		for i in 60 * 16: _arah_ke(p, t); await get_tree().physics_frame; tinggi = maxf(tinggi, p.global_position.y); if Vector2(p.global_position.x, p.global_position.z).distance_to(t) < .5: break
		if t == L[1]: atas = p.global_position.y > 5.4
	cek("JPO: naik tangga sampai atas", tinggi > 5.5 and tinggi < 5.8, tinggi); cek("JPO: menyeberang di atas", atas); cek("JPO: turun di seberang", p.global_position.y < .3 and Vector2(p.global_position.x, p.global_position.z).distance_to(L[2]) < .6, p.global_position)
	var m: Vector2 = (L[0] + L[1]) / 2; p.masukan = Vector2.ZERO; p.taruh(Vector3(m.x, 0, m.y) + Vector3(-6, 0, 0), 0); await tunggu(.2); cek("JPO: di bawahnya tetap jalan raya", p.global_position.y < .4, p.global_position.y)
	p.taruh(Vector3(m.x, 5.6, m.y), 0); await tunggu(.3); var s0 := p.global_position; var kel := (L[1] - L[0]).orthogonal().normalized() as Vector2
	for i in 90: _arah_ke(p, m + kel * 20); p.lompat(); await get_tree().physics_frame
	cek("JPO: pagar menahan", p.global_position.y > 5.3 and Vector2(p.global_position.x, p.global_position.z).distance_to(m) < 2.0, p.global_position); p.masukan = Vector2.ZERO
	# naik motor lewat jalur kiri sampai depan masjid
	p.taruh(Vector3(5.6, 0, -42.0), 0); await tunggu(.8); utama.tekan("naik"); await tunggu(4.5); cek("naik motor", p.motor != null)
	var c: Curve3D; for i in utama.dunia.D.rute.size(): if utama.dunia.D.rute[i].n == "ST0": c = utama.lalu.rute[i]
	utama.lalu.atur(34); var km := 0.0; var ys := 0.0; var laju := 0.0; var n := 0; var parkir := 0; var ada := 0; var dpn := 0; var diam := 0.0; var mulai := 330.0
	for i in 1700: if c.sample_baked(i * 10.0).distance_to(Vector3(100, 0, -8)) < 14: mulai = i * 10.0; break
	var sb := mulai; var P := c.sample_baked(sb); p.taruh(P, 0); p.arah = atan2(-(c.sample_baked(sb + 2).z - P.z), c.sample_baked(sb + 2).x - P.x)
	while n < 60 * 210:
		sb = c.get_closest_offset(Vector3(p.global_position.x, 0, p.global_position.z)); var t := c.sample_baked(sb + 9.0 + p.laju * .5); var d := t - p.global_position; var beda := wrapf(atan2(-d.z, d.x) - p.arah, -PI, PI)
		var halang := false; for q in utama.lalu.K: var e: Vector3 = q.k.position - p.global_position; if e.dot(p.depan()) > 0 and e.length() < 9 + p.laju * 1.1 and absf(e.cross(p.depan()).y) < 2.0: halang = true
		p.masukan = Vector2(clampf(-beda * 2.6, -1, 1), 0); p.gas = 0.0 if halang or p.laju > 15 else 1.0; p.rem_ = 1.0 if halang and p.laju > 5 else 0.0; await get_tree().physics_frame; n += 1; laju += p.laju / 60.0; ys = maxf(ys, absf(p.global_position.y)); diam = diam + 1 / 60.0 if p.laju < .5 else 0.0
		if n % 60 == 0: parkir = maxi(parkir, utama.parkir.size()); var dk := 0; for q in utama.lalu.K: if q.k.position.distance_to(p.global_position) < 230: dk += 1
		if n % 120 == 0:
			for q in utama.lalu.K:
				var e2: Vector3 = q.k.position - p.global_position; if q.k.visible and e2.length() < 120 and e2.normalized().dot(p.depan()) > .8: dpn += 1
		if n % 300 == 0: for q in utama.lalu.K: if q.k.position.distance_to(p.global_position) < 230: ada += 1
		if p.global_position.distance_to(Vector3(1130, 0, 593)) < 16 or diam > 12: break
	cek("sampai Masjid Agung naik motor", p.global_position.distance_to(Vector3(1130, 0, 593)) < 17, "%.0f m dalam %d detik, di %s" % [laju, n / 60, p.global_position]); cek("jalan rata sepanjang jalan", ys < .3, ys); cek("lalu lintas ikut pemain", ada / maxf(n / 300, 1) > 20, "%.0f dari 34 kendaraan dalam 230 m" % (ada / maxf(n / 300, 1))); cek("jalan di depan ramai", dpn / maxf(n / 120, 1) > 3.0, "%.1f kendaraan di depan dalam 120 m" % (dpn / maxf(n / 120.0, 1))); cek("kendaraan parkir dilepas saat jauh", parkir < 140, parkir)
	p.gas = 0; p.rem_ = 1; p.masukan = Vector2.ZERO; await tunggu(3); p.rem_ = 0; utama.tekan("turun"); await tunggu(1.6); cek("turun di masjid", p.motor == null)
	# masuk serambi masjid
	var M: Dictionary = utama.dunia.D.masjid; var u := Vector2(cos(M.a), -sin(M.a)); var w := Vector2(-sin(M.a), -cos(M.a)); var pm := Vector2(M.p[0], M.p[1]); var lok := func(x: float, y: float) -> Vector2: return pm + u * x + w * y
	var z: Vector2 = lok.call(26, 6.0); p.taruh(Vector3(z.x, 0, z.y), 0)
	for i in 60 * 9: _arah_ke(p, lok.call(12, 6.0)); await get_tree().physics_frame
	var q := Vector2(p.global_position.x, p.global_position.z) - pm; cek("serambi masjid bisa dimasuki, ruang utama tertutup", q.dot(u) < 20.2 and q.dot(u) > 16.0 and p.global_position.y > .4, "%.1f m, tinggi %.2f" % [q.dot(u), p.global_position.y]); p.masukan = Vector2.ZERO
	z = lok.call(32, 0); p.taruh(Vector3(z.x, 0, z.y), 0)
	for i in 60 * 12:
		var tj: Vector2 = lok.call(19, 0); _arah_ke(p, tj); await get_tree().physics_frame
		if Vector2(p.global_position.x, p.global_position.z).distance_to(tj) < .5: break
	cek("masjid: naik tangga ke teras", absf(p.global_position.y - 4.7) < .1, p.global_position.y)
	for i in 60 * 14:
		var tj: Vector2 = lok.call(18.9, 14) if i < 60 * 6 else lok.call(40, 14); _arah_ke(p, tj); await get_tree().physics_frame
	q = Vector2(p.global_position.x, p.global_position.z) - pm; cek("masjid: pagar teras menahan", absf(p.global_position.y - 4.7) < .1 and q.dot(u) < 21.3, "%.1f m, tinggi %.2f" % [q.dot(u), p.global_position.y]); p.masukan = Vector2.ZERO
	z = lok.call(27, 27); p.taruh(Vector3(z.x, 0, z.y), 0)
	for i in 60 * 13: _arah_ke(p, lok.call(27, 9)); await get_tree().physics_frame
	q = Vector2(p.global_position.x, p.global_position.z) - pm; cek("masjid: gerbang bisa dilewati", q.dot(w) < 11, q.dot(w)); p.masukan = Vector2.ZERO
	for b in [Vector3(1400, 0, 400), Vector3(700, 0, 100), Vector3(700, 0, 700), Vector3(3480, 0, 1812), Vector3(-2600, 0, -1500), Vector3(-3900, 0, -6000), Vector3(-5130, 0, -8500), Vector3(2300, 0, 700)]: p.taruh(b, 0); await tunggu(.2); var e := Vector2(p.global_position.x, p.global_position.z); cek("batas wilayah koridor", (utama.dunia.laut_(b.x, b.z).x > 0 and utama.dunia.laut_(b.x, b.z).y > 24 and p.berenang) or utama.dunia.batas(e).distance_to(e) < .1 and e.distance_to(Vector2(b.x, b.z)) > 50, e)
	var orang := 0; p.taruh(Vector3(800, 0, 432), 0); await tunggu(6); for o in utama.pejalan.O: if not o.diam and o.o.visible and o.o.position.distance_to(p.global_position) < 125: orang += 1
	cek("pejalan ikut pemain", orang >= 8, orang)
## beban gambar per kelompok di sudut awal: sembunyikan satu-satu lalu catat selisihnya
func _ukur() -> void:
	utama.atur.mutu = 1; utama.terapkan(); await tunggu(.5); var K := {}; var hit := func() -> Array:
		for i in 3: await RenderingServer.frame_post_draw
		return [RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME)]
	for m in utama.dunia.get_children():
		if m is MeshInstance3D: K.get_or_add(str(m.name).get_slice("_", 0), []).append(m)
		elif m is MultiMeshInstance3D: K.get_or_add("daun" if m in utama.dunia.daun_mm else "benda", []).append(m)
	K["parkir"] = utama.parkir; K["lalu"] = [utama.lalu]; K["pejalan"] = [utama.pejalan]; K["pemain"] = [utama.pemain]; utama.set_process(false); utama.lalu.set_physics_process(false); utama.pejalan.set_physics_process(false); var s: Array = await hit.call(); print("semua ", s)
	for k in K:
		for m in K[k]: m.visible = false
		var b: Array = await hit.call(); print("%-10s gambar %4d  segitiga %7d" % [k, s[0] - b[0], s[1] - b[1]]); for m in K[k]: m.visible = true
func _tulang(p: Pemain, n: String) -> Vector3: var s: Skeleton3D = p.orang.find_children("*", "Skeleton3D", true, false)[0]; var i := s.find_bone("DEF-" + n); return s.global_transform * s.get_bone_global_pose(i if i >= 0 else s.find_bone("DEF-" + n.replace(".", "_"))).origin
## rata-rata laju mendatar ujung kaki selama menapak (0 = menempel sempurna)
func _luncur(p: Pemain, d: float) -> Array:
	var L := {}; var j := 0.0; var n := 0; var r: Skeleton3D = p.orang.luwes.get_parent(); var batas := {}
	for b in r.get_bone_count(): batas[r.get_bone_name(b).replace("_", ".").trim_prefix("DEF-")] = r.get_bone_global_rest(b).origin.y + .008   # menapak = setinggi sendi saat berdiri diam
	for i in int(d * 60):
		await get_tree().process_frame
		for k in ["toe.L", "toe.R"]:
			var q := _tulang(p, k); var t: float = q.y - utama.dunia.tinggi(q.x, q.z)
			if L.has(k) and t < batas[k] and L[k][1] < batas[k]: j += Vector2(q.x - L[k][0].x, q.z - L[k][0].z).length() * 60; n += 1
			L[k] = [q, t]
	return [j / maxi(n, 1), n]
func _tangan(p: Pemain) -> Array:
	var o := []
	for k in ["hand.L", "hand.R"]: var q: Vector3 = p.motor.stang.global_transform.affine_inverse() * _tulang(p, k); o.append(q.distance_to({"matic": Vector3(.345, 1.075, .295), "bebek": Vector3(.325, 1.065, .31), "sport": Vector3(.30, .955, .285)}[p.motor.jenis] * Vector3(1, 1, -1 if k == "hand.L" else 1) - Kendaraan.POROS))
	return o
func jari(i: int, p: Vector2, tekan: bool) -> void: var e := InputEventScreenTouch.new(); e.index = i; e.position = p; e.pressed = tekan; Input.parse_input_event(e); await get_tree().process_frame; await get_tree().process_frame
func geser(i: int, p: Vector2, r: Vector2) -> void: var e := InputEventScreenDrag.new(); e.index = i; e.position = p; e.relative = r; Input.parse_input_event(e); await get_tree().process_frame; await get_tree().process_frame
func _sentuh() -> void:
	var k: Kontrol = utama.kontrol; var p: Pemain = utama.pemain; k.set_process(true); p.taruh(Vector3(0, 0, -48), 0); await tunggu(.3); var u := get_window().get_screen_transform(); var a := p.global_position; var y: float = utama.yaw
	await jari(0, u * Vector2(200, 560), true); await geser(0, u * Vector2(200, 470), Vector2(0, -90)); await jari(1, u * Vector2(800, 300), true); await geser(1, u * Vector2(900, 300), Vector2(100, 0)); cek("dua jari: jalan + putar kamera", k.stik.y < -.9 and absf(utama.yaw - y) > .3, [k.stik, utama.yaw - y]); await tunggu(1.0); cek("stik menggerakkan orang", a.distance_to(p.global_position) > .9, a.distance_to(p.global_position))
	await jari(1, u * Vector2(900, 300), false); await jari(2, u * k.tombol.lari[0], true); await tunggu(2.2); cek("tahan Lari jadi sprint", p.laju > 5, p.laju); await jari(2, u * k.tombol.lari[0], false); await jari(0, u * Vector2(200, 470), false); await tunggu(.8); cek("lepas jari berhenti", p.laju < .2, p.laju)
	for x in 2: await jari(0, u * Vector2(200, 560), true)
	await geser(0, u * Vector2(200, 470), Vector2(0, -90)); cek("tekan ganda tetap jadi stik", k.stik.y < -.9, k.stik); await jari(0, u * Vector2(200, 470), false); await tunggu(.5)
	await jari(3, u * k.tombol.atur[0], true); await jari(3, u * k.tombol.atur[0], false); cek("menu terbuka", utama.panel.visible); var B: Array = utama.panel.find_children("*", "Button", true, false); var m0: int = utama.atur.mutu
	for x in [true, false]: await jari(0, u * B[1].get_global_rect().get_center(), x)
	cek("tombol grafik ringan", utama.atur.mutu == 0, B[1].text); for x in [true, false]: await jari(0, u * B[2].get_global_rect().get_center(), x)
	cek("tombol grafik sedang", utama.atur.mutu == 1); utama.atur.mutu = m0; utama.terapkan(); for x in [true, false]: await jari(0, u * B[-1].get_global_rect().get_center(), x)
	cek("menu tertutup", not utama.panel.visible and k.stik == Vector2.ZERO); k.set_process(false); p.masukan = Vector2.ZERO
func _dekat(k: String) -> void:
	utama.atur.malam = false; utama.atur.mutu = 2; utama.terapkan(); utama.set_process(false); utama.kontrol.get_parent().visible = false; utama.kontrol.set_process(false); var p: Pemain = utama.pemain; p.set_physics_process(false); var A := RandomNumberGenerator.new(); var i := 0; var c := Vector3(-14, .16, -52)
	for j in ["matic", "bebek", "sport"]:
		var m := Kendaraan.buat(j, utama.dunia.gabung, Color(.6, .04, .04)); utama.add_child(m); m.position = c + Vector3(0, 0, i * 2.6); m.satu(false); var o := Orang.buat("pemain", utama.dunia.gabung, A, true); m.gantung.add_child(o); o.rotation.y = PI / 2; o.setang(j, i == 1, .3 * (i - 1)); m.gelinding(0, .3 * (i - 1)); i += 1
		for s in 2: utama.kamera.fov = 38; utama.kamera.look_at_from_position(m.position + (Vector3(2.4, 1.5, 1.7) if s else Vector3(.3, 1.2, -2.9)), m.position + Vector3(.15, .85, 0)); for f in 3: await RenderingServer.frame_post_draw; if f == 2: get_viewport().get_texture().get_image().save_png("%s_dk%d%d.png" % [k, i, s])
func _naik(k: String, s: String) -> void:
	utama.atur.malam = s == "malam"; utama.atur.mutu = 2; utama.terapkan(); utama.kontrol.set_process(false); utama.kontrol.waktu_pesan = 0; var p: Pemain = utama.pemain; p.taruh(Vector3(5.6, 0, -42.0), 0); await tunggu(.6); utama.tekan("naik"); await tunggu(4.2)
	p.taruh(Vector3(196, 0, 53.6), 2.56); utama.yaw = 2.56 - PI / 2; p.gas = 1; p.laju = 9; await tunggu(1.5); p.masukan = Vector2(-.12, 0); await tunggu(.5); p.masukan = Vector2.ZERO
	for i in 3: await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("%s_%s_naik.png" % [k, s]); utama.panel.visible = true
	for i in 3: await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("%s_%s_naik2.png" % [k, s])
func _foto(k: String, s: String, pilih: String) -> void:
	utama.atur.malam = s == "malam"; utama.atur.mutu = 2; utama.terapkan(); utama.kontrol.waktu_pesan = 0; utama.set_process(false); utama.kontrol.get_parent().visible = not OS.has_environment("POLOS"); var P := {"ikon": [Vector3(27, 1.7, -27), Vector3(52.3, 16.5, -45.2), 58], "menara": [Vector3(4, 1.7, -40), Vector3(48, 11, -45), 68], "awal": [], "atas": [Vector3(120, 75, 40), Vector3(45, 0, -48), 50], "ruko": [Vector3(100, 1.8, 0.5), Vector3(150, 3.5, 34), 62], "jalan": [Vector3(94, 1.5, 4), Vector3(60, 6, -30), 65], "plaza": [Vector3(-30, 2.2, -62), Vector3(20, 2.5, -48), 62], "tirta": [Vector3(210, 7, 48), Vector3(90, 3, -8), 55], "sudir": [Vector3(-62, 1.7, -132), Vector3(0, 4, -86), 60], "jpo": [Vector3(176, 1.8, 40), Vector3(215, 5.0, 59), 62], "jpo2": [Vector3(238, 1.7, 52), Vector3(214, 4.2, 58), 66], "tengah": [Vector3(520, 1.8, 279), Vector3(600, 4, 326), 62], "simpang": [Vector3(640, 2.2, 341), Vector3(672, 2, 378), 66], "gerbang": [Vector3(1117, 1.7, 583), Vector3(1096, 5.5, 604), 68], "kubah": [Vector3(1120, 9, 622), Vector3(1066, 21, 616), 60], "teras": [Vector3(1099, 6.3, 596), Vector3(1086, 6.5, 622), 74], "kolong": [Vector3(1104, 1.8, 616), Vector3(1080, 2.2, 604), 74], "masjid": [Vector3(1092, 2.0, 585), Vector3(1070, 13, 612), 78], "masjid2": [Vector3(1140, 1.8, 640), Vector3(1080, 13, 620), 66], "masjid3": [Vector3(1010, 2.0, 546), Vector3(1060, 12, 598), 66], "taman": [Vector3(1112, 3.0, 602), Vector3(1160, 1.5, 648), 66], "dek": [Vector3(219, 7.2, 52.4), Vector3(214, 6.3, 70), 70], "tulisan": [Vector3(1152, 1.8, 616), Vector3(1160, 1.6, 637), 66], "udara": [Vector3(1190, 85, 520), Vector3(1080, 0, 620), 55], "udara2": [Vector3(300, 160, 330), Vector3(420, 0, 190), 60]}
	for n in P:
		if pilih != "" and n not in pilih.split(","): continue
		if n == "awal": utama.set_process(true); await get_tree().create_timer(.4).timeout
		else: utama.set_process(false); utama.kamera.fov = P[n][2]; utama.kamera.look_at_from_position(P[n][0], P[n][1])
		if n != "awal" and P[n][0].x > 160: var z: Vector3 = P[n][0]; var mu := (z - (P[n][1] as Vector3)) * Vector3(1, 0, 1); utama.pemain.visible = false; utama.pemain.taruh(Vector3(z.x, 0, z.z) + mu.normalized() * 2.5, 0); utama.urus_parkir(Vector2(z.x, z.z), 999); await tunggu(1.5)
		for i in 3: await RenderingServer.frame_post_draw
		get_viewport().get_texture().get_image().save_png("%s_%s_%s.png" % [k, s, n]); print(n, " gambar ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), " segitiga ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME))
func _semua_dinding() -> Array:   # [x, y utara, x, y] semua petak, dibaca langsung dari berkas
	var o := []
	for k in utama.dunia.D.petak:
		var b := FileAccess.get_file_as_bytes("res://aset/dunia/petak/%d_%d.bin" % k); for d in JSON.parse_string(b.slice(12, 12 + b.decode_u32(0)).decompress_dynamic(-1, FileAccess.COMPRESSION_GZIP).get_string_from_utf8()).dinding: o.append([d[0], -d[1], d[2], -d[3]])
	return o
## jelajahi seluruh isi gedung dari gerbang dengan badan pemain: tiap ruangan harus tercapai
const LK := .25
func _jelajah(n: String, dari: Vector3) -> Dictionary:
	var W: PhysicsDirectSpaceState3D = utama.get_world_3d().direct_space_state; var q := PhysicsShapeQueryParameters3D.new(); var c := CapsuleShape3D.new(); c.radius = .30; c.height = 1.6; q.shape = c; q.collision_mask = 2; var d: Dunia = utama.dunia; var G := {}; var y0 := d.tinggi_di(dari.x, dari.z, dari.y); var a := Vector3i(0, 0, roundi(y0 * 4)); G[a] = [Vector3(dari.x, y0, dari.z), null]; var L := [a]; var i := 0
	while i < L.size():
		var k: Vector3i = L[i]; i += 1; var P: Vector3 = G[k][0]
		for g in [Vector2i(1, 0), Vector2i(-1, 0), Vector2i(0, 1), Vector2i(0, -1)]:
			var x: float = dari.x + (k.x + g.x) * LK; var z: float = dari.z + (k.y + g.y) * LK; var y := d.tinggi_di(x, z, P.y); if absf(y - P.y) > .6: continue
			var b := Vector3i(k.x + int(g.x), k.y + int(g.y), roundi(y * 4)); if G.has(b) or [1, -1].any(func(e): var t := b + Vector3i(0, 0, e); return G.has(t) and absf(G[t][0].y - y) < .16) or not d.di_lahan(n, Vector3(x, y, z), 8.0 if n == "mall" else 1.0): continue
			q.transform = Transform3D(Basis.IDENTITY, Vector3(x, y + .97, z)); if W.intersect_shape(q, 1).size(): continue
			G[b] = [Vector3(x, y, z), k]; L.append(b)
	return G
## garis lurus di dalam tempat: tinggi pijakan dan apa yang menghalangi badan
func _telusur(n: String, A: PackedFloat64Array, B: PackedFloat64Array) -> void:
	var d: Dunia = utama.dunia; var P := ke(n, A[0], A[1], A[2]); utama.pemain.taruh(P, 0); await tunggu(.5); var W: PhysicsDirectSpaceState3D = utama.get_world_3d().direct_space_state; var q := PhysicsShapeQueryParameters3D.new(); var c := CapsuleShape3D.new(); c.radius = .30; c.height = 1.6; q.shape = c; q.collision_mask = 2; var y: float = A[2]
	for i in 61:
		var x := lerpf(A[0], B[0], i / 60.0); var z := lerpf(A[1], B[1], i / 60.0); var v := ke(n, x, z, 0); var h := d.tinggi_di(v.x, v.z, y); q.transform = Transform3D(Basis.IDENTITY, Vector3(v.x, h + .97, v.z)); var L := W.intersect_shape(q, 3).map(func(e): return str(e.collider.get_parent().name) + "/" + str(e.shape)); print("telusur (%.1f, %.1f) tinggi %.2f lahan %s batas %.2f %s" % [x, z, h, d.di_lahan(n, v, 1.0), d.batas(Vector2(v.x, v.z)).distance_to(Vector2(v.x, v.z)), L]); y = h
func _cari(G: Dictionary, P: Vector3, r: float) -> Variant:   # pijakan terdekat yang tidak terhalang tembok
	var W: PhysicsDirectSpaceState3D = utama.get_world_3d().direct_space_state; var u := Vector3(0, 1.75, 0)
	var o = null; var j := r
	for k in G:
		var e: Vector3 = G[k][0]; if absf(e.y - P.y) >= .7: continue
		var s := e.distance_to(P); if s < j and (s < .05 or W.intersect_ray(PhysicsRayQueryParameters3D.create(e + u, P + u, 2)).is_empty()): j = s; o = k
	return o
func _uji_gedung(L: Array) -> void:
	var p: Pemain = utama.pemain; var d: Dunia = utama.dunia; utama.kontrol.set_process(false); utama.lalu.atur(0)
	for n: String in L:
		var T: Dictionary = d.D.tempat[n].titik; var m := Vector3(T.masuk[0], T.masuk[1], T.masuk[2]); p.taruh(m, 0); await tunggu(.3); var G := _jelajah(n, m); var hilang := []; for r in d.tempat[n].isi.ruang: if _cari(G, Vector3(r[0], r[1], r[2]), 2.6) == null: hilang.append([r[3], snappedf(r[1], .1), d.setempat(n, Vector3(r[0], r[1], r[2])).snapped(Vector2(.1, .1))])
		cek(n + ": semua ruangan bisa dimasuki", hilang.is_empty(), "%d ruangan, %d pijakan, tidak tercapai: %s" % [d.tempat[n].isi.ruang.size(), G.size(), hilang.slice(0, 12)])
		var jatuh := []; for o in d.tempat[n].isi.orang: if absf(d.tinggi_di(o[0], o[2], o[1] + .1) - o[1]) > (.47 if str(o[5]).begins_with("Sitting") else .12): jatuh.append([d.setempat(n, Vector3(o[0], 0, o[2])).snapped(Vector2(.1, .1)), o[1], d.tinggi_di(o[0], o[2], o[1] + .1)])
		cek(n + ": orang berdiri di lantai", jatuh.is_empty(), jatuh)
		# pemain sungguhan berjalan mengikuti jalur terjauh
		for t in {"toko": ["dalam", "kasir", "pangkalan"], "posko": ["dalam", "jefri"], "rumah": ["bangun"], "tk": ["dalam"], "sd": ["dalam"], "smp": ["atas"], "sma": ["atas"], "untirta": ["puncak", "bengkel"], "mall": ["lantai1", "bioskop", "studio"], "baja": ["kendali", "tanur", "gudang"], "bengkel": ["dalam", "mono", "servis"], "polsek": ["dalam"], "st_cilegon": ["loket", "peron", "naik"], "st_krenceng": ["loket", "peron", "naik"], "st_merak": ["loket", "peron", "naik"], "fabrikasi": ["las", "potong", "cat"], "kemasan": ["kemas", "adonan", "gudang"], "pembangkit": ["turbin", "kendali", "ketel"], "terminal": ["atas", "jembatan"], "sosoro": ["pintu_kapal", "bermain"], "pelabuhan": ["geladak", "penumpang", "anjungan"], "etilena": ["proses", "kendali", "gudang", "bola"], "klorin": ["elektrolisis", "garam", "tangki"], "mercusuar": ["pintu", "puncak"], "pantai": ["pasir", "air", "warung"]}[n]:
			var tj := Vector3(T[t][0], T[t][1], T[t][2]); var k = _cari(G, tj, 1.5); if k == null: cek(n + " ke " + t, false, "tidak ada jalur"); continue
			var J := []; while k != null: J.push_front(G[k][0]); k = G[k][1]
			p.taruh(m, 0); p.lari = true; var i := 0; var f := 0; var mandek := 0; var maks := -9.0
			while i < J.size() - 1 and f < 60 * 100 and mandek < 240:
				var u := mini(i + 3, J.size() - 1); _arah_ke(p, Vector2(J[u].x, J[u].z)); await get_tree().physics_frame; f += 1; mandek += 1; maks = maxf(maks, p.global_position.y)
				while i < J.size() - 1 and Vector2(J[mini(i + 1, J.size() - 1)].x - p.global_position.x, J[mini(i + 1, J.size() - 1)].z - p.global_position.z).length() < .55 and absf(J[i + 1].y - p.global_position.y) < .55: i += 1; mandek = 0
			p.masukan = Vector2.ZERO; p.lari = false; cek(n + " jalan kaki ke " + t, p.global_position.distance_to(tj) < 2.2, "%d dtk, %d m, sampai %s dari %s" % [f / 60, J.size() * LK, [d.setempat(n, p.global_position).snapped(Vector2(.1, .1)), snappedf(p.global_position.y, .1)], [d.setempat(n, tj).snapped(Vector2(.1, .1)), tj.y, "langkah", d.setempat(n, J[i]).snapped(Vector2(.1, .1)), J[i].y]])
		if n == "pantai":   # lari ke laut sambil melompat: tertahan pelampung, langkah jadi berat, dan bisa kembali
			for x in [-60.0, 14.0, 80.0]:
				p.taruh(ke(n, x, 0, 0), 0); p.lari = true; var cepat := 0.0; var lambat := 99.0; var bawah := 9.0; var lalu := p.global_position
				for i in 60 * 24:
					var z := ke(n, x, 90, 0); _arah_ke(p, Vector2(z.x, z.z)); if i % 50 == 5: p.lompat()
					await get_tree().physics_frame; var s := d.setempat(n, p.global_position); bawah = minf(bawah, p.global_position.y); var v := Vector2(p.global_position.x - lalu.x, p.global_position.z - lalu.z).length() * 60.0; lalu = p.global_position
					if s.y < 6: cepat = maxf(cepat, v)
					if s.y > 34 and s.y < 43: lambat = minf(lambat, v)
				var s2 := d.setempat(n, p.global_position); cek("laut di x=%d: langkah berat lalu berenang" % x, s2.y > 47 and p.berenang and lambat < cepat * .7 and bawah > -3.4, [s2, cepat, lambat, bawah, p.berenang])
				for i in 60 * 50:
					var z := ke(n, x, -8, 0); _arah_ke(p, Vector2(z.x, z.z)); await get_tree().physics_frame
					if d.setempat(n, p.global_position).y < -6: break
				p.masukan = Vector2.ZERO; p.lari = false; cek("naik lagi ke pasir", d.setempat(n, p.global_position).y < -5 and p.global_position.y > -.8, p.global_position.y)
		if n == "pelabuhan":   # orang bisa melompat ke laut dan naik lagi; kapal lain berlayar; mobil bisa masuk kapal
			for x in [-60.0, 30.0, 80.0]:
				p.taruh(ke(n, x, -34 if x > 17 else -56, .03), 0); p.lari = true
				for i in 420:
					var z := ke(n, x, 60, 0); _arah_ke(p, Vector2(z.x, z.z)); if i % 50 == 5: p.lompat()
					await get_tree().physics_frame
				var q := d.setempat(n, p.global_position); var dl := p.global_position.y; cek("dermaga x %d: %s" % [x, "melompat ke laut lalu berenang, tidak tembus lambung kapal" if x > 17 else "pagar halaman menahan"], p.berenang and dl > -3.0 and q.y < 0 if x > 17 else q.y < -42.0, [q, dl, p.berenang])
				for i in 60 * 40:
					var z := ke(n, x, -34 if x > 17 else -56, 0); _arah_ke(p, Vector2(z.x, z.z)); await get_tree().physics_frame
					if not p.berenang and d.setempat(n, p.global_position).y < (-24.0 if x > 17 else -44.0): break
				cek("dermaga x %d: bisa naik lagi ke darat" % x, not p.berenang and p.global_position.y > -.3, [d.setempat(n, p.global_position), p.global_position.y])
			p.masukan = Vector2.ZERO; p.lari = false; var kj := Kendaraan.buat("mpv", d.gabung, Color.RED); utama.add_child(kj); var a0 := ke(n, 53, -44, 0); kj.position = a0; kj.rotation.y = deg_to_rad(d.D.tempat[n].a + 90); p.taruh(a0 + Vector3(2, 0, 0), 0); p.naik(kj); for i in 400: await get_tree().physics_frame; if p.motor and p.urusan == "": break
			for i in 60 * 14: var z := ke(n, 53, 40, 0) - p.global_position; var bd := wrapf(atan2(-z.z, z.x) - p.arah, -PI, PI); p.masukan = Vector2(clampf(-bd * 2.6, -1, 1), 0); p.gas = 1.0 if p.laju < 6 else 0.0; await get_tree().physics_frame; if d.setempat(n, p.global_position).y > 5: break
			var q2 := d.setempat(n, p.global_position); p.gas = 0; p.rem_ = 1; await tunggu(1.5); cek("mobil masuk geladak kapal", p.motor != null and q2.y > 4 and absf(p.global_position.y - 1.15) < .15, [q2, p.global_position.y, p.motor != null])
		if n == "mall":   # berdiri diam di eskalator sampai terbawa ke atas; lalu pagar kaca menahan
			var e: Array = d.tempat.mall.isi.esk[0]; var a := Vector2(e[0], e[1]); var b := Vector2(e[2], e[3]); var h := (b - a).normalized(); p.taruh(Vector3(a.x + h.x * .5, e[4], a.y + h.y * .5), 0); await tunggu(16.0); cek("eskalator membawa ke lantai atas", absf(p.global_position.y - e[5]) < .1 and p.laju < .3, p.global_position.y); p.taruh(Vector3(b.x + h.x * 1.5, e[5], b.y + h.y * 1.5), 0); await tunggu(.3); var pg := ke("mall", 6.4, -20, 5.45); p.taruh(pg, 0); p.lari = true
			for i in 120: var z := ke("mall", 0, -20, 0); _arah_ke(p, Vector2(z.x, z.z)); if i % 40 == 5: p.lompat()
			await get_tree().physics_frame; for i in 120: p.lompat(); await get_tree().physics_frame
			cek("pagar kaca menahan di lantai atas", p.global_position.y > 5.3, p.global_position); p.masukan = Vector2.ZERO; p.lari = false
		await tunggu(.2); cek(n + ": penghuni muncul", utama.penghuni._hidup.size() > 0 or n == "rumah", utama.penghuni._hidup.size())
## naik motor jauh: petak harus selalu siap sebelum dilewati
func _uji_jauh(rt: String, dari: float, sampai: float) -> void:
	var p: Pemain = utama.pemain; var d: Dunia = utama.dunia; utama.kontrol.set_process(false); utama.lalu.atur(0); p.taruh(Vector3(5.6, 0, -42.0), 0); await tunggu(.8); utama.tekan("naik"); await tunggu(4.5); cek("naik motor", p.motor != null); var c: Curve3D; for i in d.D.rute.size(): if d.D.rute[i].n == rt: c = utama.lalu.rute[i]
	var P := c.sample_baked(dari); var N := c.sample_baked(dari + 2); p.taruh(P, 0); p.arah = atan2(-(N.z - P.z), N.x - P.x); var n := 0; var ys := 0.0; var diam := 0.0; var bolong := 0; var lama := 0; var sb := dari; var muat := 0; var luar := 0; var kosong := 0; utama.lalu.atur(0)
	while n < 60 * 230 and sb < sampai and diam < 8:
		sb = c.get_closest_offset(Vector3(p.global_position.x, 0, p.global_position.z)); var t := c.sample_baked(sb + 9.0 + p.laju * .5); var z := t - p.global_position; var beda := wrapf(atan2(-z.z, z.x) - p.arah, -PI, PI); p.masukan = Vector2(clampf(-beda * 2.6, -1, 1), 0); var cepat := 27.0; for z_ in [14.0, 28.0, 42.0]: var a1 := c.sample_baked(sb + z_) - c.sample_baked(sb + z_ - 12.0); var a2 := c.sample_baked(sb + z_ + 12.0) - c.sample_baked(sb + z_); cepat = minf(cepat, sqrt(5.0 * 12.0 / maxf(a1.angle_to(a2), .001)))
		p.gas = 1.0 if p.laju < cepat and absf(beda) < .5 or p.laju < 6 else 0.0; p.rem_ = 1.0 if (absf(beda) > .6 and p.laju > 10) or p.laju > cepat + 1.5 else 0.0; await get_tree().physics_frame; n += 1; ys = maxf(ys, absf(p.global_position.y)); diam = diam + 1 / 60.0 if p.laju < .5 else 0.0
		var k: Dunia.Bagian = d.petak.get(Vector2i(floori(p.global_position.x / d.U), floori(p.global_position.z / d.U))); if k == null or not k.siap: bolong += 1
		if n % 15 == 0 and n > 180:   # jaring petak dalam 200 m di depan pemain harus sudah terpasang
			for b: Dunia.Bagian in d.petak.values(): if b.jalur != "" and d._jauh(b.k, Vector2(p.global_position.x, p.global_position.z)) < 200.0: kosong += 1
		muat = maxi(muat, d.petak.size()); if n % 30 == 0: var q := Vector2(p.global_position.x, p.global_position.z); if d.batas(q).distance_to(q) > .05: luar += 1
	cek(rt + " sampai tujuan naik motor", sb >= sampai, "%.0f m dalam %d dtk, berhenti di %s" % [sb - dari, n / 60, p.global_position]); cek("jalan rata", ys < .3, ys); cek("petak selalu siap", bolong == 0, bolong); cek("jaring petak terpasang sebelum didekati", kosong == 0, kosong); for i in 25: await tunggu(.2); OS.delay_msec(120); if i % 8 == 0: print("menunggu ", d.petak.size(), " ", d.petak.values().filter(func(b): return not b.beres()).size())
	var sisa := d.petak.keys().filter(func(k): return d._jauh(k, Vector2(p.global_position.x, p.global_position.z)) > d.MUAT[d.mutu] + 160.0).size(); cek("petak lama dilepas", sisa == 0, "%d tersisa, %d termuat, puncak %d %s" % [sisa, d.petak.size(), muat, d.petak.values().filter(func(b): return not b.beres()).slice(0, 5).map(func(b): return [b.k, ResourceLoader.load_threaded_get_status(b.jalur) if b.jalur != "" else -1, b.antre, b.tugas])]); cek("tidak keluar wilayah", luar == 0, luar)
## titik setempat gedung (x kanan, y ke belakang, tinggi) ke dunia
func ke(n: String, x: float, y: float, h: float) -> Vector3:
	if n == "-": return Vector3(x, h, y)
	var t: Dictionary = utama.dunia.D.tempat[n]; var d := Vector2(x, y).rotated(deg_to_rad(t.a)); return Vector3(t.p[0] + d.x, h, t.p[1] - d.y)
## foto dari titik setempat: -- lihat <awalan> siang|malam nama:tempat:x,y,h:x,y,h:fov ... ; tempat "-" = koordinat dunia x,z,h
func _lihat(k: String, s: String, L: Array) -> void:
	utama.atur.malam = s == "malam"; utama.atur.mutu = 2; utama.terapkan(); utama.set_process(false); utama.kontrol.get_parent().visible = false; utama.pemain.visible = false
	for l: String in L:
		var b := l.split(":"); var A := Array(b[2].split_floats(",")); var B := Array(b[3].split_floats(",")); var P: Vector3; var Q: Vector3
		if b[1] == "-": P = Vector3(A[0], A[2], A[1]); Q = Vector3(B[0], B[2], B[1])
		else: P = ke(b[1], A[0], A[1], A[2]); Q = ke(b[1], B[0], B[1], B[2])
		utama.dunia.siapkan(Vector2(P.x, P.z), 640.0); utama.pemain.taruh(Vector3(P.x, P.y - 1.4, P.z), 0); utama.urus_parkir(Vector2(P.x, P.z), 999); utama.dunia.ikuti(P); utama.dunia._tampil(P); utama.dunia._q = Vector2(P.x, P.z); if utama.gelap: utama.dunia._lampu_basi = true; utama.dunia._u = 40; utama.dunia._jendela_lampu()
		var qa := PhysicsRayQueryParameters3D.create(P, P + Vector3(0, 24, 0), 32); qa.hit_back_faces = true; await get_tree().physics_frame; var dl: bool = not utama.get_world_3d().direct_space_state.intersect_ray(qa).is_empty(); RenderingServer.global_shader_parameter_set("orang_di", Vector4(P.x, P.y - 1.4, P.z, (.55 if utama.gelap else .30) if dl else 0.0)); utama.kamera.fov = float(b[4]) if b.size() > 4 else 62.0; utama.kamera.look_at_from_position(P, Q); await tunggu(1.2)
		utama.kamera.look_at_from_position(P, Q); for i in 3: await RenderingServer.frame_post_draw
		get_viewport().get_texture().get_image().save_png("%s_%s_%s.png" % [k, s, b[0]]); print(b[0], " gambar ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), " segitiga ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME), " orang ", utama.penghuni._hidup.size())
## film pendek untuk menilai gerak: satu gambar tiap 1/12 detik. -- film <awalan> jalan|lari|naik|belok|kerumunan
func _film(k: String, w: String) -> void:
	RenderingServer.render_loop_enabled = false
	utama.atur.malam = OS.has_environment("MALAM"); utama.atur.mutu = 1; utama.terapkan(); utama.kontrol.get_parent().visible = false; utama.kontrol.set_process(false); var p: Pemain = utama.pemain; var n := 0; var lama := 2.0; var sisi := Vector3.ZERO; var aksi := func(_t: float) -> void: pass
	match w:
		"jalan": p.taruh(Vector3(-24, 0, -62), 0); p.masukan = Vector2(0, -1); utama.yaw = -PI / 2; sisi = Vector3(.8, 1.1, 3.6); await tunggu(.6); lama = 1.5
		"lari", "lari_depan": utama.lalu.atur(0); p.taruh(Vector3(112, 0, -5.4), -.62); p.masukan = Vector2(0, -1); p.lari = true; utama.yaw = -.62 - PI / 2; sisi = Basis(Vector3.UP, -.62) * (Vector3(.5, .5, 5.2) if w == "lari" else Vector3(4.6, .7, 2.2)); await tunggu(1.2); lama = 2.6
		"mulai": p.taruh(Vector3(-14, 0, -55), 0); utama.yaw = -PI / 2; sisi = Vector3(1.2, 1.1, 3.8); await tunggu(.6); lama = 3.0; aksi = func(t: float) -> void: p.masukan = Vector2(0, -1) if t < 1.6 else Vector2.ZERO; p.lari = t > .5
		"belok": p.taruh(Vector3(-14, 0, -55), 0); utama.yaw = 0; p.masukan = Vector2(0, -1); p.lari = true; await tunggu(2.0); lama = 2.0; aksi = func(t: float) -> void: p.masukan = Vector2(1, 0) if t < .9 else Vector2(0, 1)
		"lompat": utama.lalu.atur(0); p.taruh(Vector3(-14, 0, -55), 0); utama.yaw = -PI / 2; sisi = Vector3(1.0, .7, 4.6); await tunggu(.6); lama = 1.6; aksi = func(t: float) -> void: if t > .12 and t < .4: p.lompat()
		"lompat_lari": utama.lalu.atur(0); p.taruh(Vector3(112, 0, -5.4), -.62); p.masukan = Vector2(0, -1); p.lari = true; utama.yaw = -.62 - PI / 2; sisi = Basis(Vector3.UP, -.62) * Vector3(1.6, .6, 6.4); await tunggu(1.8); lama = 1.7; aksi = func(t: float) -> void: if t > .3 and t < .42: p.lompat()
		"plaza": utama.set_process(false); lama = 2.5; aksi = func(t: float) -> void: utama.kamera.fov = 50; utama.kamera.look_at_from_position(Vector3(12 - t * 7, 2.4, -38 - t * 6), Vector3(9 - t * 5.5, 1.0, -54 - t * 4))
		"setir":   # masuk mobil lalu jalan, lihat dari kamera permainan. MOBIL=jenis
			var j := OS.get_environment("MOBIL"); var m: Kendaraan; for x: Kendaraan in utama.parkir: if x.jenis == j and x.position.distance_to(Vector3(8, 0, -55)) < 40.0: m = x
			var dp := m.global_transform.basis; p.taruh(m.global_position + dp * (p.sisi_pintu(m) + Vector3(.6, 0, 1.3)), 0); await tunggu(.3); utama.dekat = m; utama.yaw = m.rotation.y + PI - .75 - PI / 2 + PI; utama._yaw = utama.yaw; utama.pitch = -.12; lama = 8.5; utama._diam_kamera = -2.0; aksi = func(t: float) -> void:
				if t < .2 and p.urusan == "" and p.motor == null: utama.dekat = m; utama.tekan("naik")
				p.gas = .7 if t > 3.4 and t < 7 else 0.0; p.rem_ = 1.0 if t > 7.3 else 0.0; p.masukan = Vector2(.5 if t > 4.4 and t < 6.2 else 0.0, 0)
		"pintu":   # masuk mobil dari dekat
			var j := OS.get_environment("MOBIL"); var m: Kendaraan; for x: Kendaraan in utama.parkir: if x.jenis == j and x.position.distance_to(Vector3(8, 0, -55)) < 40.0: m = x
			var dp := m.global_transform.basis; utama.set_process(false); p.taruh(m.global_position + dp * (p.sisi_pintu(m) + Vector3(-.2, 0, .5)), 0); await tunggu(.3); m.reparent(utama); p.naik(m); utama.parkir.erase(m); lama = 2.6; var o := m.global_position + dp * p.sisi_pintu(m); utama.kamera.fov = 48; utama.kamera.look_at_from_position(o + dp * Vector3(-1.7, 1.7, 2.6), o + dp * Vector3(.35, .95, -.6))
		"jalanan":   # menyetir di jalan raya. MOBIL=jenis
			var j := OS.get_environment("MOBIL"); var m: Kendaraan; for x: Kendaraan in utama.parkir: if x.jenis == j: m = x
			p.taruh(m.global_position + m.global_transform.basis * (p.sisi_pintu(m) + Vector3(0, 0, .4)), 0); await tunggu(.3); utama.dekat = m; utama.tekan("naik"); await tunggu(3.5); p.taruh(Vector3(196, 0, 53.6), 2.56); utama.yaw = 2.56 - PI / 2 + .35; utama._yaw = utama.yaw; p.gas = 1; await tunggu(1.2); lama = 3.2; aksi = func(t: float) -> void: p.gas = 1.0 if t < 2.4 else 0.0; p.rem_ = 1.0 if t > 2.6 else 0.0; p.masukan = Vector2(sin(t * 2.6) * .35, 0)
		"layar":   # tampilan tombol saat menyetir. MOBIL=jenis
			var j := OS.get_environment("MOBIL"); var m: Kendaraan; for x: Kendaraan in utama.parkir: if x.jenis == j: m = x
			p.taruh(m.global_position + m.global_transform.basis * (p.sisi_pintu(m) + Vector3(0, 0, .6)), 0); await tunggu(.4); lama = 3.4; aksi = func(t: float) -> void:
				if t > .2 and p.urusan == "" and p.motor == null: utama.dekat = m; utama.tekan("naik")
				if t > .1: utama.kontrol.get_parent().visible = true
				if t > 2.6 and p.motor and p.urusan == "": utama.yaw = p.arah + 2.2; utama._yaw = utama.yaw; utama._diam_kamera = -2.0; p.garpu = 1.0; m.angkat = 1.1
		"jpo":   # naik tangga JPO lalu menyeberang, dari kamera permainan
			var J: Dictionary = utama.dunia.D.jpo[0]; var L := [Vector2(J.a[0], -J.a[1]), Vector2(J.b[0], -J.b[1])]; utama.pemain.taruh(Vector3(J.p[0], 0, -J.p[1]), 0); lama = 14.0; _arah_ke(p, L[0]); utama._yaw = utama.yaw; await tunggu(.4); var kn := [0]; aksi = func(_t: float) -> void:
				if Vector2(p.global_position.x, p.global_position.z).distance_to(L[kn[0]]) < .5: kn[0] = 1
				var ya: float = utama.yaw; _arah_ke(p, L[kn[0]]); var arah_: float = utama.yaw; utama.yaw = lerp_angle(ya, arah_, .10); var bd := wrapf(arah_ - utama.yaw, -PI, PI); p.masukan = Vector2(-sin(bd), -cos(bd)); utama.pitch = -.12; p.lari = false
		"kemasjid", "raya":   # bermotor di Jalan Tirtayasa: raya = lewat bawah JPO, kemasjid = sampai depan masjid
			p.taruh(Vector3(5.6, 0, -42.0), 0); await tunggu(.8); utama.tekan("naik"); await tunggu(4.6); var c: Curve3D; for i in utama.dunia.D.rute.size(): if utama.dunia.D.rute[i].n == "ST0": c = utama.lalu.rute[i]
			var sb := c.get_closest_offset(Vector3(150, 0, 20) if w == "raya" else Vector3(980, 0, 525)); var P := c.sample_baked(sb); p.taruh(P, 0); p.arah = atan2(-(c.sample_baked(sb + 2).z - P.z), c.sample_baked(sb + 2).x - P.x); p.laju = 11; utama.yaw = p.arah - PI / 2; utama._yaw = utama.yaw; utama._diam_kamera = 9; utama.lalu.atur(26); utama.urus_parkir(Vector2(P.x, P.z), 999); lama = 11.0; aksi = func(t: float) -> void:
				var s2 := c.get_closest_offset(Vector3(p.global_position.x, 0, p.global_position.z)); var d := c.sample_baked(s2 + 9.0 + p.laju * .5) - p.global_position; var bd := wrapf(atan2(-d.z, d.x) - p.arah, -PI, PI); p.masukan = Vector2(clampf(-bd * 2.6, -1, 1), 0); var hl := false
				for q in utama.lalu.K: var e: Vector3 = q.k.position - p.global_position; if e.dot(p.depan()) > 0 and e.length() < 9 + p.laju and absf(e.cross(p.depan()).y) < 1.8: hl = true
				p.gas = 0.0 if hl or p.laju > 15 or (w == "kemasjid" and t > 7) else 1.0; p.rem_ = 1.0 if (hl and p.laju > 5) or (w == "kemasjid" and t > 7.5) else 0.0
				if w == "kemasjid" and t > 6.0: utama._diam_kamera = 0; utama.yaw = lerp_angle(utama.yaw, atan2(-(1066 - p.global_position.x), -(616 - p.global_position.z)), .03); utama.pitch = lerpf(utama.pitch, .12, .03)
		"naik": p.taruh(Vector3(5.6, 0, -43.0), 0); utama.yaw = -.6; await tunggu(.6); utama.tekan("naik"); lama = 3.4; p.orang.luwes.active = true
		"orang": p.taruh(Vector3(-30, 0, -50), 0); lama = 4.0; await tunggu(1.0); var L := []; for q in utama.pejalan.O: if q.o.visible: L.append(q.o); L.sort_custom(func(a, b): return a.position.distance_to(p.position) < b.position.distance_to(p.position)); utama.set_process(false); utama.kamera.fov = 45; aksi = func(t: float) -> void: var o: Orang = L[int(t) * 2]; utama.kamera.look_at_from_position(o.position + Vector3(2.2, 1.5, 2.6), o.position + Vector3(0, .9, 0))
		"kumpul":   # barisan orang hasil pindai + orang buatan sendiri, dari dekat
			utama.pejalan.set_physics_process(false); utama.set_process(false); lama = 1.5; var L := []; var c := Vector3(-14, 0, -52); for q in utama.pejalan.O: q.o.visible = false
			for j in ["rp_wanita", "rp_pria1", "wanita2", "rp_pria2", "rp_pria1", "wanita1", "rp_pria2"]: var o := Orang.buat(j, utama.dunia.gabung, utama.pejalan.acak); utama.add_child(o); o.position = c + Vector3((L.size() - 3) * .85, 0, 0); o.position.y = utama.dunia.tinggi(o.position.x, o.position.z); o.main_(["Ngobrol", "Diam", "Hp", "Pinggang", "Telepon", "Tunggu", "Jalan1"][L.size()], 1, 0); L.append(o)
			p.taruh(c + Vector3(0, 0, 8), 0); aksi = func(t: float) -> void: utama.kamera.fov = 38; utama.kamera.look_at_from_position(c + Vector3(-2.2 + t * 2.4, 1.6, 4.6), c + Vector3(-1.2 + t * 1.4, .95, 0))
		"hijab": utama.set_process(false); lama = .4; p.taruh(Vector3(-11, 0, -60), 0); aksi = func(_t: float) -> void: utama.kamera.fov = 40; utama.kamera.look_at_from_position(Vector3(-12.6, 1.8, -58.8), Vector3(-9.5, 1.0, -57.5))
		"hp": utama.pejalan.set_physics_process(false); utama.set_process(false); utama.kamera.fov = 30; lama = .67; var a: Orang = utama.pejalan.O[1].o; var b: Orang = utama.pejalan.O[0].o; a.position = Vector3(-14, utama.dunia.tinggi(-14, -52), -52); b.position = a.position + Vector3(1.1, 0, 0); a.rotation.y = .3; b.rotation.y = .3; a.main_("Telepon", 1, 0); b.main_("Hp", 1, 0); a.A.active = true; b.A.active = true; aksi = func(t: float) -> void: utama.kamera.look_at_from_position(a.position + Vector3(.5, 1.5, 0) + Vector3(sin(t * 9 - 2.4), .05, cos(t * 9 - 2.4)) * 3.2, a.position + Vector3(.5, 1.25, 0))
		"motor": p.taruh(Vector3(5.6, 0, -42.0), 0); await tunggu(.6); utama.tekan("naik"); await tunggu(4.2); p.taruh(Vector3(196, 0, 53.6), 2.56); utama.yaw = 2.56 - PI / 2; lama = 4.5; aksi = func(t: float) -> void: p.gas = 1.0 if t < 2.2 else 0.0; p.masukan = Vector2(sin(t * 3.2) * .8, 0) if t > .8 else Vector2.ZERO; p.rem_ = 1.0 if t > 3.0 else 0.0
	if w.begins_with("geser:"):   # geser:nama:tempat:dari:lihat:ke:lihat2:lama — kamera meluncur; titik = x,y,h setempat
		var q := w.split(":"); w = q[1]; var v := func(t: String) -> Vector3: var c := t.split_floats(","); return ke(q[2], c[0], c[1], c[2])
		var A: Vector3 = v.call(q[3]); var A1: Vector3 = v.call(q[4]); var B: Vector3 = v.call(q[5]); var B1: Vector3 = v.call(q[6]); p.taruh((A + B) / 2, 0); lama = float(q[7]); await tunggu(3.0); utama.set_process(false); p.visible = false; p.set_physics_process(false)
		aksi = func(t: float) -> void: var u := smoothstep(0.0, 1.0, t / lama); utama.kamera.fov = 62; utama.kamera.look_at_from_position(A.lerp(B, u), A1.lerp(B1, u))
	elif w in ["kemerak", "kekawasan", "keanyer", "keciwandan"]:   # naik mobil di jalan raya Merak, jalan kawasan industri, atau jalan pesisir
		var c: Curve3D
		for i in utama.dunia.D.rute.size():
			if utama.dunia.D.rute[i].n == {"kemerak": "TS0", "kekawasan": "LINGKAR0"}.get(w, "PESISIR0"): c = utama.lalu.rute[i]
		var s0: float = {"kemerak": 14250.0, "kekawasan": 3190.0, "keanyer": 13560.0, "keciwandan": 5500.0}[w]; var P := c.sample_baked(s0); var ar := c.sample_baked(s0 + 3) - P; var kj := Kendaraan.buat("mpv", utama.dunia.gabung, Color(.75, .1, .1)); utama.add_child(kj); kj.position = P; kj.rotation.y = atan2(-ar.z, ar.x); p.taruh(P + kj.basis * Vector3(0, 0, 2), 0); await tunggu(2.0); p.naik(kj); await tunggu(4.5); p.laju = 14; utama.yaw = p.arah - PI / 2; utama._yaw = utama.yaw; lama = 7.0
		aksi = func(_t: float) -> void:
			var s2 := c.get_closest_offset(Vector3(p.global_position.x, 0, p.global_position.z)); var d := c.sample_baked(s2 + 9.0 + p.laju * .5) - p.global_position; var bd := wrapf(atan2(-d.z, d.x) - p.arah, -PI, PI); p.masukan = Vector2(clampf(-bd * 2.6, -1, 1), 0); p.gas = 1.0 if p.laju < 17 else 0.0
	elif w.contains(":"):   # ikut:tempat:dari:ke:mulai(m):lama:lari — berjalan di jalur sungguhan, kamera permainan
		var q := w.split(":"); w = q[1] + "_" + q[3]; var T: Dictionary = utama.dunia.D.tempat[q[1]].titik; var v := func(t: String) -> Vector3: return Vector3(T[t][0], T[t][1], T[t][2])
		utama.lalu.atur(0); p.taruh(v.call("masuk"), 0); await tunggu(.4); var G := _jelajah(q[1], v.call("masuk")); var J := []; var kk = _cari(G, v.call(q[2] if q[3] == "masuk" else q[3]), 1.5)
		while kk != null: J.push_front(G[kk][0]); kk = G[kk][1]
		if q[3] == "masuk": J.reverse()
		var H := []
		for i in J.size():
			var z := Vector3.ZERO; var m := 0
			for k2 in range(maxi(i - 3, 0), mini(i + 4, J.size())): z += J[k2]; m += 1
			H.append(z / m)
		var i0 := [mini(int(float(q[4]) / LK), H.size() - 12)]
		if q[4].begins_with("-"):   # sekian meter sebelum eskalator
			var e := v.call("eskalator") as Vector3; var dk := 1e9; for i in H.size(): if H[i].distance_to(e) < dk: dk = H[i].distance_to(e); i0[0] = i
			i0[0] = maxi(i0[0] + int(float(q[4]) / LK), 0)
		print("jalur ", H.size(), " mulai ", i0[0], " ", H[i0[0]]); p.taruh(H[i0[0]] as Vector3, 0); lama = float(q[5]); var ar := (H[i0[0] + 8] - H[i0[0]]) as Vector3; utama.yaw = atan2(-ar.x, -ar.z); utama._yaw = utama.yaw; utama.pitch = -.14; await tunggu(.5)
		aksi = func(_t: float) -> void:
			while i0[0] < H.size() - 1 and Vector2(H[i0[0]].x - p.global_position.x, H[i0[0]].z - p.global_position.z).length() < .7: i0[0] += 1
			if i0[0] >= H.size() - 1: p.masukan = Vector2.ZERO; p.lari = false; return
			var ya: float = utama.yaw; _arah_ke(p, Vector2(H[i0[0]].x, H[i0[0]].z)); var ab: float = utama.yaw; utama.yaw = lerp_angle(ya, ab, .07); var bd := wrapf(ab - utama.yaw, -PI, PI); p.masukan = Vector2(-sin(bd), -cos(bd)); utama.pitch = -.14; p.lari = q[6] == "1"
	var fps := int(OS.get_environment("FILM")) if OS.has_environment("FILM") else 12
	for i in int(lama * fps):
		aksi.call(i / float(fps))
		for f in 60 / fps: await get_tree().physics_frame
		if sisi != Vector3.ZERO: utama.set_process(false); utama.kamera.fov = 27 if w.begins_with("lari") else 38; utama.kamera.look_at_from_position(p.global_position + sisi, p.global_position + Vector3(0, .85, 0))
		RenderingServer.render_loop_enabled = true; await RenderingServer.frame_post_draw; RenderingServer.render_loop_enabled = false; get_viewport().get_texture().get_image().save_jpg("%s_%s_%03d.jpg" % [k, w, n]); n += 1

## pemakaian memori di beberapa tempat (MB): biasa, gambar kartu, tekstur, bufer
func _foto_bonceng(k: String) -> void:
	utama.atur.mutu = 2; utama.terapkan(); utama.set_process(false); utama.kontrol.get_parent().visible = false; utama.pemain.visible = false; utama.pemain.set_physics_process(false); var c := Vector3(-14, .16, -52); var A := RandomNumberGenerator.new(); var i := 0
	for j in ["bebek", "matic", "listrik", "sport"]:
		for n in 2:
			var m := Kendaraan.buat(j, utama.dunia.gabung, Color(.5, .06, .05)); utama.add_child(m); m.position = c + Vector3(n * 3.2, 0, i * 2.4); m.satu(false); var o := Orang.buat("pp_1", utama.dunia.gabung, A, true); m.gantung.add_child(o); o.rotation.y = PI / 2; o.setang(j, false, 0); m.gelinding(0, 0)
			var b := Orang.buat("wanita2" if n == 0 else "bapak", utama.dunia.gabung, A, true); m.gantung.add_child(b); Cerita.dudukkan(b, m, n == 0)
		i += 1
	var km: Camera3D = utama.kamera; await tunggu(1.0); i = 0
	for s in 4:
		for v in 2:
			for n in 2:
				var q := c + Vector3(n * 3.2 - .2, .85, s * 2.4); km.fov = 40; km.global_position = q + (Vector3(-.6, .5, -2.3) if v == 0 else Vector3(-2.2, .6, 1.0)); km.look_at(q); for f in 3: await RenderingServer.frame_post_draw
				get_viewport().get_texture().get_image().save_png("%s_%d.png" % [k, i]); i += 1
## letak pinggul, lutut, dan punggung tiap model saat duduk, supaya pas di kursi (z+ = depan)
func _ukur_duduk() -> void:
	for j in ["wanita1", "wanita2", "pria1", "pria2", "bapak"]:
		for s in ["Sitting_Idle", "Sitting_Talking"]:
			var o := Orang.buat(j, utama.dunia.gabung, utama.dunia.acak if "acak" in utama.dunia else RandomNumberGenerator.new()); utama.add_child(o); o.A.active = true; o.main_(s, 1.0, 0.0); await tunggu(1.0)
			var k: Skeleton3D = o.find_children("*", "Skeleton3D", true, false)[0]; var R := {}
			for i in k.get_bone_count(): R[k.get_bone_name(i).trim_prefix("DEF-")] = (o.global_transform.affine_inverse() * k.global_transform * k.get_bone_global_pose(i).origin).snapped(Vector3.ONE * .01)
			print(j, " ", s, " ", R if j == "wanita1" and s == "Sitting_Idle" else [R.get("hips"), R.get("shin.L", R.get("shin_L")), R.get("spine.001", R.get("spine_001"))]); o.queue_free()
func _memori() -> void:
	utama.kontrol.set_process(false); utama.atur.mutu = 1; utama.terapkan()
	for n in ["-", "rumah", "mall", "untirta", "sma", "baja", "fabrikasi", "kemasan", "pembangkit", "terminal", "sosoro", "pelabuhan", "etilena", "klorin", "mercusuar", "pantai", "-"]:
		var P := Vector3(40, 0, -30); if n != "-": var TT: Dictionary = utama.dunia.D.tempat[n].titik; var t: Array = TT.get("dalam", TT.masuk); P = Vector3(t[0], t[1], t[2])
		utama.pemain.taruh(P, 0); await tunggu(2.5); var M := func(k: int) -> int: return int(RenderingServer.get_rendering_info(k) / 1048576.0)
		var rss := 0; for b in FileAccess.get_file_as_string("/proc/self/status").split("\n"): if b.begins_with("VmRSS"): rss = b.replace("VmRSS:", "").strip_edges().to_int() / 1024
		print("memori %-8s biasa %d  kartu %d  tekstur %d  bufer %d  petak %d  rss %d" % [n, OS.get_static_memory_usage() / 1048576, M.call(RenderingServer.RENDERING_INFO_VIDEO_MEM_USED), M.call(RenderingServer.RENDERING_INFO_TEXTURE_MEM_USED), M.call(RenderingServer.RENDERING_INFO_BUFFER_MEM_USED), utama.dunia.petak.size(), rss])

## tombol pindah cepat di panel pengaturan: mendarat di lantai, petak siap, bisa jalan. Dengan awalan berkas: foto panel dan peta kecilnya
## arus lalu lintas 90 detik di sekitar Bundaran Landmark. -- ujimacet <benih acak>
func _uji_macet() -> void:
	utama.lalu.atur(34); var macet := 0; var tumpuk := 0; var pertama := {}; var jarak := 0.0
	for s in 90:
		await tunggu(1.0); var K: Array = utama.lalu.K
		for i in 34:
			jarak += K[i].v
			if K[i].diam > 8: macet += 1; var kk := "%s %s" % [utama.dunia.D.rute[K[i].r].n, (K[i].k.position / 10).round() * 10]; pertama[kk] = pertama.get(kk, 0) + 1
			for m in range(i + 1, 34):
				if K[i].k.position.distance_to(K[m].k.position) < (1.0 if K[i].k.dua or K[m].k.dua else 2.4): tumpuk += 1
	cek("lalu lintas mengalir", jarak / 90 / 34 > 4.0, "rata-rata %.1f km/jam" % (jarak / 90 / 34 * 3.6)); cek("jarang macet, tidak ada simpang yang mengunci", macet < 60 and pertama.values().all(func(z): return z <= 12), [macet, pertama.values().max()]); cek("jarang bertumpuk", tumpuk < 90, tumpuk)
## kendaraan di ujung jalur bersambung harus pindah ke jalur berikutnya tanpa melompat
func _uji_lanjut() -> void:
	var l: LaluLintas = utama.lalu; var R: Array = utama.dunia.D.rute; var n := 0
	for i in R.size():
		if not R[i].has("lanjut") or R[i].lanjut.is_empty(): continue
		n += 1; var u: Curve3D = l.rute[i]; var e := u.sample_baked(u.get_baked_length()); var a := []
		for j in R[i].lanjut:
			var v: Curve3D = l.rute[int(j)]; var s := v.get_closest_offset(e); var t := v.sample_baked(s); var A := (e - u.sample_baked(u.get_baked_length() - 6.0)).normalized(); var B := (v.sample_baked(minf(s + 6.0, v.get_baked_length())) - t).normalized(); a.append([R[int(j)].n, snappedf(t.distance_to(e), .01), snappedf(A.dot(B), .01), int(v.get_baked_length() - s), snappedf(s, .1)])
		cek("jalur " + R[i].n + " tersambung", a.all(func(z): return z[1] < 1.5 and z[2] > .9 and z[3] > 100 and z[4] < 1.5), a)
	cek("ada jalur bersambung", n >= 8, n)
func _uji_pergi(k: String, satu := "") -> void:
	var p: Pemain = utama.pemain; RenderingServer.render_loop_enabled = k == ""; utama.kontrol.set_process(false); await tunggu(1.0)
	if k != "" and satu == "":
		utama.tekan("atur"); await tunggu(.5); RenderingServer.render_loop_enabled = true; await RenderingServer.frame_post_draw; await RenderingServer.frame_post_draw; get_viewport().get_texture().get_image().save_jpg(k + "_panel.jpg"); RenderingServer.render_loop_enabled = false; utama.panel.visible = false
	for x in [["Rumah", "rumah", "bangun"]] + ["baja", "fabrikasi", "kemasan", "pembangkit", "terminal", "sosoro", "pelabuhan", "etilena", "klorin", "mercusuar", "pantai", "st_cilegon", "st_krenceng", "st_merak"].map(func(n): return [n, n, "masuk"]):
		if satu != "" and x[1] != satu: continue
		RenderingServer.render_loop_enabled = k == ""; var z_: Array = utama.dunia.D.tempat[x[1]].titik[x[2]]; utama.pindah(Vector3(z_[0], z_[1], z_[2]), z_[3]); var t0 := Time.get_ticks_msec(); var lam := 0; var tl := t0; var kapan := 0
		for i in 180:
			await get_tree().physics_frame; var tk := Time.get_ticks_msec()
			if tk - tl > lam: lam = tk - tl; kapan = i
			tl = tk
		print("  ", x[1], " 3 dtk permainan = ", tl - t0, " ms, bingkai terlama ", lam, " ms di bingkai ", kapan); var a: Array = utama.dunia.D.tempat[x[1]].titik[x[2]]; var P := Vector3(a[0], a[1], a[2]); var ok := p.global_position.distance_to(P) < .6
		if k != "": utama.kontrol.set_process(true); await tunggu(.3); utama.kontrol.set_process(false); RenderingServer.render_loop_enabled = true; await RenderingServer.frame_post_draw; await RenderingServer.frame_post_draw; get_viewport().get_texture().get_image().save_jpg(k + "_" + x[1] + ".jpg"); RenderingServer.render_loop_enabled = false
		p.masukan = Vector2(0, -1); await tunggu(1.5); p.masukan = Vector2.ZERO; cek("pindah cepat ke " + x[0], ok and p.global_position.distance_to(P) > .5 and absf(p.global_position.y - P.y) < 1.0, [p.global_position - P, utama.dunia.petak.size()])
