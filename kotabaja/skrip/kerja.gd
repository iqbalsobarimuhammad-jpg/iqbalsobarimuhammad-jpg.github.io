class_name Kerja extends Node3D
## Kerja sopir memakai kendaraan juragan: angkot (penumpang naik dan minta turun di jalan, lalu setoran), truk (antar muatan utuh, boleh nekat lebih muatan), ambulans (sirene, berpacu dengan waktu).
## Menumpang di Sampingan: juragannya, papan di layar, dan tanda tujuannya memakai yang sama.
const KENDARAAN := {"angkot": ["angkot", Color(.05, .22, .62)], "truk": ["truk", Color(.72, .72, .70)], "ambulans": ["angkot", Color(.93, .94, .95)]}
const SETORAN := 50000
const NAMA := ["Bu Ijah", "Mang Oman", "Teh Neng", "Pak RT", "Siti", "Kang Asep", "Bu Lilis", "Dedi", "Mbak Wati", "Pak Haji", "Rosi", "Bang Togar"]
const OCEH := ["Geser dikit, Bu. Masih muat empat.", "Bang, jangan ngetem lama-lama, ya.", "Musiknya kencengin, Bang!", "Tadi angkot depan ngebut, untung saya naik yang ini.", "Kiri depan nanti ya, Bang. Eh, belum. Nanti."]
const SAKIT := [["Pak Warno", "Sesak napas. Rumahnya persis di belakang pabrik."], ["Bu Eneng", "Mau melahirkan. Suaminya masih di kapal."], ["Rizal", "Jatuh dari motor, kakinya patah."], ["Mbah Karto", "Pingsan waktu antre bantuan."], ["Dewi", "Demam berdarah, sudah tiga hari."], ["Mang Udin", "Kena serpihan gerinda di tempat kerja."]]
var u: Node; var S: Sampingan; var k: Kendaraan; var sirine := false; var suara: AudioStreamPlayer3D; var lampu := []; var penumpang := []; var jalan_: Orang; var _jauh := 0.0; var _oceh := 0.0; var _kedip := 0.0; var _tunggu := 0.0
func siap(ut: Node, s: Sampingan) -> void:
	u = ut; S = s; suara = AudioStreamPlayer3D.new(); var w: AudioStreamWAV = load("res://aset/suara/sirine.wav").duplicate(); w.loop_mode = AudioStreamWAV.LOOP_FORWARD; w.loop_end = int(w.get_length() * w.mix_rate); suara.stream = w; suara.pitch_scale = .82; suara.volume_db = -9; suara.max_distance = 160; add_child(suara)
	u.pemain.menabrak.connect(_menabrak)
func ada() -> bool: return S != null and S.jenis in KENDARAAN and k != null and is_instance_valid(k)
# ---------------------------------------------------------------- tawaran
func tawar(id: String) -> void:
	var a: Array = Sampingan.ORANG[id]
	match a[0]:
		"angkot": u.pilihan(a[1], "\"Sopirku pulang kampung. Bawa angkotnya satu putaran, setoran %s, sisanya punyamu. Yang bilang kiri ya diturunkan, jangan dibawa keliling.\"" % Layan.rp(SETORAN), [["Narik satu putaran", mulai.bind(id, false)], ["Lain kali", func(): pass]])
		"truk": u.pilihan(a[1], "\"Barang harus utuh sampai tujuan. Kalau berani bawa dobel, upahnya hampir dobel juga. Timbangan? Urusan belakangan.\"", [["Muatan sesuai aturan", mulai.bind(id, false)], ["Muatan dobel", mulai.bind(id, true)], ["Lain kali", func(): pass]])
		"ambulans": u.pilihan(a[1], "\"Sopir ambulansnya cuma satu, sudah jaga dua hari. Bisa bantu? Tiga panggilan saja. Nyalakan sirene, tapi tetap hati-hati, yang di belakang itu orang.\"", [["Siap, saya bawa", mulai.bind(id, false)], ["Lain kali", func(): pass]])
func mulai(id: String, lebih: bool) -> void:
	var j: String = Sampingan.ORANG[id][0]; S._mulai(j, id); S.tahap = "siap"; S.D["lebih"] = lebih; await u.gelapkan()
	if not _rencana(j): S.bubar("\"Enggak jadi, jalannya ditutup. Besok lagi, ya.\""); u.terangkan(); return
	var p: Pemain = u.pemain; var asal := p.motor; if asal: u.cerita._taruh(p.global_position, p.arah)
	var P: Vector3 = S.K[id].P; var a := Vector2(P.x, P.z); var J: AStar2D = u.cerita.jaring; var c := J.get_closest_position_in_segment(a); var r: PackedVector2Array = S.D.lintas; var i := 0; while i < r.size() - 2 and r[i + 1].distance_to(c) < 9.0: i += 1
	var t := (r[i + 1] - c).normalized(); var q := c + Vector2(t.y, -t.x) * 1.9 + t * 3.0; var dkt := 9.0; var lj := q; var arah_ := t
	for l: Curve3D in u.lalu.rute:   # berdiri di lajur lalu lintas yang searah, bukan di garis tengah jalan
		var of := l.get_closest_offset(Vector3(q.x, 0, q.y)); var z := l.sample_baked(of); var e := l.sample_baked(of + 2.0) - z; var jr := Vector2(z.x, z.z).distance_to(q)
		if jr < dkt and Vector2(e.x, e.z).normalized().dot(t) > .3: dkt = jr; lj = Vector2(z.x, z.z); arah_ = Vector2(e.x, e.z).normalized()
	q = lj; t = arah_; var h := atan2(-t.y, t.x)
	k = Kendaraan.buat(KENDARAAN[j][0], u.dunia.gabung, KENDARAAN[j][1]); u.add_child(k); k.warna_dua(Color(.75, .06, .05) if j == "ambulans" else Color(.90, .72, .10)); k.set_meta("dinas", true); k.bensin = 100.0; k.beban = .9 if lebih else (.25 if j == "truk" else (-.55 if j == "ambulans" else 0.0)); k.global_position = Vector3(q.x, u.dunia.tinggi_di(q.x, q.y, 1.0), q.y); k.rotation.y = h; k.keras(true); k.reset_physics_interpolation(); u.parkir.append(k); if j == "ambulans": _ambulans()
	var kn := Vector2(-t.y, t.x); p.taruh(Vector3(q.x + kn.x * 2.1, k.global_position.y + .1, q.y + kn.y * 2.1), h); u.yaw = h - PI / 2; u._yaw = u.yaw; u._diam_kamera = 0; u.pusat_kamera = p.global_position + Vector3(0, 1.5, 0); p.naik(k); _jauh = 0; _oceh = 16.0; S.tahap = "jalan"; _tunggu = 0
	match j:
		"angkot": u.pesan("Berhenti di dekat orang yang melambai. Kalau ada yang bilang kiri, minggir.", 6); _angkot_tuju()
		"truk": S._ke(S.D.P, S.D.nama); u.pesan("Antar muatan ke %s. Jangan sampai terbentur." % S.D.nama, 6)
		"ambulans": _panggilan()
	await u.terangkan()
func _ambulans() -> void:
	var T: float = Kendaraan.TINGGI[k.jenis]; lampu = []
	for i in 2:
		var m := MeshInstance3D.new(); var b := BoxMesh.new(); b.size = Vector3(.20, .13, .52); var w := StandardMaterial3D.new(); w.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; w.albedo_color = Color(1, .08, .05) if i else Color(.12, .32, 1); b.material = w; m.mesh = b; m.position = Vector3(.45, T + .05, .30 if i else -.30); k.gantung.add_child(m); lampu.append(m)
	for s: int in [1, -1]:
		var l := Label3D.new(); l.text = "AMBULANS"; l.font_size = 64; l.pixel_size = .0042; l.modulate = Color(.72, .04, .04); l.outline_size = 0; l.position = Vector3(-.40, .74, s * (float(Kendaraan.LEBAR[k.jenis]) + .10)); l.rotation.y = 0.0 if s > 0 else PI; l.double_sided = false; k.gantung.add_child(l)
## rute dan isinya; false kalau tidak ketemu jalan yang pantas
func _rencana(j: String) -> bool:
	var D: Dictionary = S.D; var a := Vector2(S.K[D.id].P.x, S.K[D.id].P.z); var A: Cerita = u.cerita
	match j:
		"angkot":
			for c in 30:
				var b = u.tarikan._di_tepi(a, 700, 1300); if b == null: continue
				var r: PackedVector2Array = A.jalur_ke(a, b); var n: float = A.panjang_(r); if n < 800 or n > 1900: continue
				var bl := A.jalur_ke(b, a); r.append_array(bl); D["lintas"] = r; if _tebar(r): return true
			return false
		"truk":
			var N := []; for g in u.GEDUNG:
				if g in ["rumah", "toko", "tk", "sd", "smp", "sma", "polsek", "mercusuar", "pantai"] or g.begins_with("st_"): continue
				var z: Array = u.dunia.D.tempat[g].titik.masuk; var q := Vector2(z[0], z[2]); var d := q.distance_to(a); if d > 700.0 and d < 4200.0: N.append([g, q])
			if N.is_empty(): return false
			var x: Array = N[S.acak.randi() % N.size()]; var b := Vector2.ZERO; var n := 1e9; for q: Vector2 in u.tarikan._tepi: var d := q.distance_squared_to(x[1]); if d < n: n = d; b = q
			var r: PackedVector2Array = A.jalur_ke(a, b); var m: float = A.panjang_(r); D.merge({"lintas": r, "m": m, "P": S._tinggi(b), "nama": u.GEDUNG[x[0]][2], "isi": 100.0, "upah": int((70000 + m * 55.0) * (1.75 if D.lebih else 1.0) / 5000.0) * 5000, "timbang": bool(D.lebih) and S.acak.randf() < .65, "balik": false}); return true
		"ambulans":
			D.merge({"n": 0, "selamat": 0, "upah": 0, "L": SAKIT.duplicate()}); D.L.shuffle(); return _cari_pasien()
	return false
func _tebar(r: PackedVector2Array) -> bool:   # calon penumpang di trotoar sepanjang rute, masing-masing turun beberapa ratus meter kemudian
	var c := Curve3D.new(); c.bake_interval = 4.0; for q in r: if c.point_count == 0 or c.get_point_position(c.point_count - 1).distance_to(Vector3(q.x, 0, q.y)) > 1.0: c.add_point(Vector3(q.x, 0, q.y))
	var m := c.get_baked_length(); penumpang = []; var s := 110.0
	while s < m - 420.0:
		var q = _tepi_di(c, s); var e := minf(s + S.acak.randf_range(260, 620), m - 60.0); var t = _tepi_di(c, e)
		if q != null and t != null: penumpang.append({"s": s, "e": e, "P": q, "Q": t, "n": S.acak.randi_range(2, 3), "st": "tunggu", "o": null, "nama": NAMA[(penumpang.size() + S.D.id.length()) % NAMA.size()], "sekolah": false})
		s += S.acak.randf_range(150, 240)
	if penumpang.size() < 6: return false
	penumpang[2 + S.acak.randi() % 3].sekolah = true; S.D.merge({"c": c, "m": m, "s": 0.0, "dapat": 0, "muat": 0}); return true
func _tepi_di(c: Curve3D, s: float) -> Variant:
	var P := c.sample_baked(s); var t := c.sample_baked(s + 3) - c.sample_baked(s - 3); var kiri := Vector2(t.z, -t.x).normalized(); var a := Vector2(P.x, P.z) + kiri * 6.0; var b = null; var n := 13.0
	for q: Vector2 in u.tarikan._tepi: var d := q.distance_to(a); if d < n and (q - Vector2(P.x, P.z)).dot(kiri) > 1.0: n = d; b = q
	return b
# ---------------------------------------------------------------- angkot
func _maju_s() -> void:   # kemajuan di rute; dicari di sekitar posisi terakhir karena pulang lewat jalan yang sama
	var c: Curve3D = S.D.c; var P := Vector3(u.pemain.global_position.x, 0, u.pemain.global_position.z); var b: float = S.D.s; var n := 1e9
	for i in range(-6, 22): var s := clampf(S.D.s + i * 5.0, 0, S.D.m); var d := c.sample_baked(s).distance_to(P); if d < n - .01: n = d; b = s
	if n < 45.0: S.D.s = b
func _angkot_berikut() -> Array:   # [penumpang, titik, "naik"/"turun"] yang paling dekat di depan
	var b := []; var n := 1e9
	for x in penumpang:
		if x.st == "tunggu" and x.s < n: n = x.s; b = [x, x.P, "naik"]
		elif x.st == "duduk" and x.e < n: n = x.e; b = [x, x.Q, "turun"]
	return b
func _angkot_tuju() -> void:
	var b := _angkot_berikut(); if b.is_empty(): S.D["ujung"] = true; S._ke(S._tinggi(Vector2(S.K[S.D.id].P.x, S.K[S.D.id].P.z)), "Pangkalan"); return
	S._ke(S._tinggi(b[1]), b[0].nama if b[2] == "naik" else "tempat turun " + b[0].nama); S.D["b"] = b
func _angkot(dt: float) -> void:
	var D: Dictionary = S.D; var p: Pemain = u.pemain; _maju_s(); S.judul = "Penumpang %d dari 11" % D.muat; S.isi = "%s   setoran %s" % [Layan.rp(D.dapat), Layan.rp(SETORAN)]; S.bagian = clampf(D.s / D.m, 0, 1)
	for x in penumpang:
		if x.st == "tunggu" and x.o == null and Vector2(p.global_position.x, p.global_position.z).distance_to(x.P) < 110.0: x.o = _orang(x.P); x.o.main_("Melambai" if x.o.A.has_animation("Melambai") else "Hp", 1.0, 0)
	if D.has("ujung"):
		if _di_tuju(12.0) and p.motor == k and absf(p.laju) < 1.5: _angkot_setor()
		return
	var b: Array = D.b; var x: Dictionary = b[0]; var s0: float = x.s if b[2] == "naik" else x.e
	if b[2] == "turun" and not x.has("bilang") and D.s > s0 - 70.0: x["bilang"] = true; u.tarikan.ucap(x.nama, "Kiri, Bang! Depan situ, ya.")
	if D.s > s0 + 48.0:   # kelewatan
		if b[2] == "naik": x.st = "lewat"; _pergi(x)
		else: x.st = "selesai"; D.muat -= x.n; D.dapat += 3000 * x.n; u.cerita.ubah("nama", -1); u.tarikan.ucap(x.nama, "Kiri dari tadi, Bang! Kelewatan jauh ini. Bayarnya separuh!")
		_angkot_tuju(); return
	if not _di_tuju(11.0) or p.motor != k or p.urusan != "" or absf(p.laju) > 1.2: _tunggu = 0; return
	if b[2] == "naik":
		if D.muat + x.n > 11: x.st = "lewat"; _pergi(x); u.pesan("Penuh. Yang ini naik angkot belakang.", 3); _angkot_tuju(); return
		_tunggu += dt; p.gas = 0; p.rem_ = 0; p.laju = 0; var g: Vector3 = k.global_position - x.o.global_position if x.o else Vector3.ZERO; g.y = 0
		if x.o and g.length() > 1.8 and _tunggu < 5.0: _langkah(x.o, g, dt); return
		_hapus(x); x.st = "duduk"; D.muat += x.n; u._bunyi("klik", .6); if x.n > 1: u.pesan("%s naik berombongan, %d orang." % [x.nama, x.n], 3)
		_angkot_tuju()
	else:
		D.muat -= x.n; x.st = "selesai"; var o := _orang(b[1]); o.global_position = _pintu(); o.main_("Diam", 1.0, 0); _nanti(o); u._bunyi("klik", .6)
		if x.sekolah: x.sekolah = false; p.laju = 0; u.pilihan(x.nama, "\"Bang, uangku tinggal dua ribu. Buat besok sekolah.\"", [["Simpan saja uangnya", func(): u.cerita.ubah("nama", 3); u.pesan("Dia turun sambil lari kecil, lalu melambai.", 4)], ["Dua ribu juga jadi", func(): D.dapat += 2000], ["Suruh bayar penuh", func(): D.dapat += 6000; u.cerita.ubah("nama", -3); u.pesan("Penumpang lain mendadak diam semua.", 4)]])
		else: D.dapat += 8000 * x.n
		_angkot_tuju()
	_tunggu = 0
func _angkot_setor() -> void:
	var D: Dictionary = S.D; var n: int = D.dapat; var bos: String = Sampingan.ORANG[D.id][1]; S.tahap = "setor"
	var O := [["Setor %s" % Layan.rp(SETORAN), func(): u.cerita.ubah("uang", n - SETORAN); u.cerita.ubah("nama", 2); _pulang("Setoran beres. Bawa pulang %s." % Layan.rp(n - SETORAN), true)]] if n >= SETORAN else [["Setor semuanya, %s" % Layan.rp(n), func(): _pulang("\"Sepi, ya? Ya sudah, kurangnya enggak usah dipikir.\" Pulang tangan kosong.", true)]]
	O.append(["Bilang jalanan sepi, setor separuh", func(): u.cerita.ubah("uang", maxi(0, n - SETORAN / 2)); u.cerita.ubah("jahat", 2); S.catat("angkot_bohong", S.jumlah("angkot_bohong") + 1); _pulang("Kamu kantongi %s. Juragan melirik bangku yang penuh remah gorengan." % Layan.rp(maxi(0, n - SETORAN / 2)), true)]); u.pilihan(bos, "\"Dapat berapa hari ini?\"\nDi laci ada %s." % Layan.rp(n), O)
# ---------------------------------------------------------------- truk
func _truk(dt: float) -> void:
	var D: Dictionary = S.D; var p: Pemain = u.pemain; S.judul = "Muatan utuh %d%%" % roundi(D.isi); S.isi = "Balikkan truknya" if D.balik else "Upah " + Layan.rp(int(D.upah * D.isi / 100000.0) * 1000); S.bagian = D.isi / 100.0
	if D.isi <= 0 and not D.balik: _pulang("Muatannya hancur semua. Upahnya hangus, mandornya marah besar.", false); u.cerita.ubah("koneksi", -1); return
	var j := Vector2(p.global_position.x - S.tuju.x, p.global_position.z - S.tuju.z).length()
	if D.timbang and j < D.m * .5 and p.motor == k and absf(p.laju) > 3.0: D.timbang = false; _timbang(); return
	if j > 13.0 or p.motor != k or p.urusan != "" or absf(p.laju) > 1.2: _tunggu = 0; return
	if D.balik: _pulang("Truk kembali dengan selamat. Total bawa pulang %s." % Layan.rp(D.jumlah), true); return
	_tunggu += dt; p.gas = 0; p.rem_ = 0; p.laju = 0; S.isi = "Bongkar muatan"; S.bagian = clampf(_tunggu / 4.0, 0, 1); if _tunggu < 4.0: return
	var n: int = int(D.upah * D.isi / 100000.0) * 1000; u.cerita.ubah("uang", n); D["jumlah"] = n + 20000; D.balik = true; k.beban = 0.0; _tunggu = 0; u.pesan("Diterima, utuh %d%%. Dapat %s. Balikkan truknya, ada tambahan %s." % [roundi(D.isi), Layan.rp(n), Layan.rp(20000)], 6); S._ke(S._tinggi(Vector2(S.K[D.id].P.x, S.K[D.id].P.z)), "Gudang")
func _timbang() -> void:   # muatan dobel ketahuan
	u.pemain.laju = 0; var V: Dictionary = u.cerita.V; var O := []
	if V.uang >= 50000: O.append(["Selipkan %s" % Layan.rp(50000), func(): u.cerita.bayar(50000); u.cerita.ubah("jahat", 2); S.catat("suap", S.jumlah("suap") + 1); u.pesan("Amplopnya hilang ke laci. Angka timbangannya ikut berubah.", 5)])
	O.append(["Terima tilang %s" % Layan.rp(150000), func(): S.D.upah = maxi(20000, S.D.upah - 150000); u.cerita.ubah("nama", 2); u.pesan("Ditilang, dipotong dari upah. Setidaknya semuanya tercatat.", 5)]); O.append(["Tancap gas", func(): u.hukum.salah(4, 4, u.pemain.global_position, 2, true, "Truk kelebihan muatan kabur dari timbangan!")])
	u.pilihan("Petugas timbangan", "\"Lebih empat ton, Pak. Jalan rusak itu gara-gara begini. Mau diurus resmi, atau diurus di sini saja?\"", O)
# ---------------------------------------------------------------- ambulans
func _cari_pasien() -> bool:
	var D: Dictionary = S.D; var a := Vector2(S.K[D.id].P.x, S.K[D.id].P.z)
	for i in 20:
		var b = u.tarikan._di_tepi(a, 380, 1000); if b == null: return false
		var r: PackedVector2Array = u.cerita.jalur_ke(a, b); var m: float = u.cerita.panjang_(r); if m < 420 or m > 1700: continue
		D["lintas"] = r; D["m"] = m; D["b"] = b; return true
	return false
func _panggilan() -> void:
	var D: Dictionary = S.D; var z: Array = D.L[D.n % D.L.size()]; D["z"] = z; D["darah"] = 100.0; D["laju"] = 100.0 / (D.m * 2.0 / 9.5 + 48.0); D["angkut"] = false; sirine = true; suara.play(); S._ke(S._tinggi(D.b), z[0])
	if D.n == 1 and not D.has("pejabat"): D["pejabat"] = true; u.pilihan("Radio ambulans", "Dua panggilan masuk bareng. %s: %s Yang satu lagi keponakan Pak Kadis, keseleo waktu golf. Ajudannya bilang ada uang bensin %s." % [z[0], z[1], Layan.rp(300000)], [["Jemput " + z[0], func(): u.cerita.ubah("nama", 4); u.pesan("Ajudannya menutup telepon tanpa salam.", 4)], ["Jemput keponakan Pak Kadis", func(): D.z = ["Keponakan Pak Kadis", ""]; D.upah += 300000; D.laju *= .5; D["titip"] = true; u.cerita.ubah("koneksi", 2); u.cerita.ubah("jahat", 3); u.cerita.ubah("nama", -4); S._ke(S.tuju, "keponakan Pak Kadis"); u.pesan("%s dititipkan ke mobil bak tetangganya." % z[0], 5)]])
	else: u.pesan("Panggilan %d dari 3. %s: %s" % [D.n + 1, z[0], z[1]], 6)
func _pasien(dt: float) -> void:
	var D: Dictionary = S.D; var p: Pemain = u.pemain; S.judul = "Kondisi %s" % D.z[0]; S.isi = "Bawa ke klinik" if D.angkut else "Jemput pasiennya"; S.bagian = clampf(D.darah / 100.0, 0, 1); D.darah -= D.laju * dt
	if D.darah <= 0: _habis("Keburu dibawa tetangga pakai mobil bak. Untung masih tertolong." if not D.angkut else "Kondisinya turun. Ambulans lain mengambil alih di jalan."); return
	if not D.angkut and S.orang == null and Vector2(p.global_position.x, p.global_position.z).distance_to(D.b) < 130.0:
		var o := _orang(D.b); S.orang = o; o.main_("Diam", 1.0, 0); o.akar.rotation.x = -PI / 2; o.akar.position.y = .27; _tandu(o); jalan_ = _orang(D.b + Vector2(1.1, .3)); jalan_.main_("Tunggu", 1.0, 0)
	if not _di_tuju(12.0) or p.motor != k or p.urusan != "" or absf(p.laju) > 1.2: _tunggu = 0; return
	_tunggu += dt; p.gas = 0; p.rem_ = 0; p.laju = 0; S.isi = "Angkat ke tandu" if not D.angkut else "Turunkan pasien"; if _tunggu < 2.6: return
	_tunggu = 0
	if D.angkut:
		D.selamat += 1; var n: int = 60000 + int(D.darah * 6) * 100; D.upah += n; u.cerita.ubah("nama", 3); _habis("%s ditangani dokter. Upah %s." % [D.z[0], Layan.rp(n)]); return
	D.angkut = true
	if S.orang: S.orang.queue_free(); S.orang = null
	if jalan_: _nanti(jalan_); jalan_ = null
	S._ke(S._tinggi(Vector2(S.K[D.id].P.x, S.K[D.id].P.z)), "Klinik"); u._bunyi("klik")
func _habis(t: String) -> void:
	var D: Dictionary = S.D; if S.orang and is_instance_valid(S.orang): S.orang.queue_free()
	S.orang = null; if jalan_: _nanti(jalan_); jalan_ = null
	D.n += 1; sirine = false; suara.stop()
	if D.n >= 3 or not _cari_pasien(): D["akhir"] = t; S.tahap = "pulang"; S._ke(S._tinggi(Vector2(S.K[D.id].P.x, S.K[D.id].P.z)), "Klinik"); u.pesan(t + " Balikkan ambulansnya.", 6); return
	u.pesan(t, 5); S.tahap = "jeda"; _tunggu = 3.5
# ---------------------------------------------------------------- bersama
func _di_tuju(r: float) -> bool: return S.tuju != null and Vector2(u.pemain.global_position.x - S.tuju.x, u.pemain.global_position.z - S.tuju.z).length() < r
func _orang(q: Vector2) -> Orang:
	var o := Orang.buat(Orang.warga(["rp_pria1", "rp_wanita", "bapak", "wanita2", "rp_pria2"][S.acak.randi() % 5]), u.dunia.gabung, S.acak); add_child(o); o.global_position = S._tinggi(q); o.A.active = true; var a: Vector3 = u.pemain.global_position; o.rotation.y = atan2(a.x - q.x, a.z - q.y); o.reset_physics_interpolation(); return o
func _langkah(o: Orang, g: Vector3, dt: float) -> void: var a := g.normalized(); var q := o.global_position + a * 2.4 * dt; q.y = u.dunia.tinggi_di(q.x, q.z, q.y + .3); o.global_position = q; o.rotation.y = lerp_angle(o.rotation.y, atan2(a.x, a.z), 1 - exp(-dt * 8)); o.jalan(2.3)
## pasien dibaringkan di tandu dan diselimuti sampai dada; ikut hilang bersama pasiennya
func _tandu(o: Orang) -> void:
	for x: Array in [[Vector3(.56, .05, 1.95), Vector3(0, .15, -.88), Color(.86, .30, .05)], [Vector3(.05, .05, 2.35), Vector3(.30, .15, -.88), Color(.70, .71, .73)], [Vector3(.05, .05, 2.35), Vector3(-.30, .15, -.88), Color(.70, .71, .73)], [Vector3(.60, .10, .05), Vector3(0, .07, -.25), Color(.15, .15, .16)], [Vector3(.60, .10, .05), Vector3(0, .07, -1.50), Color(.15, .15, .16)], [Vector3(.40, .07, .28), Vector3(0, .20, -1.66), Color(.92, .93, .95)], [Vector3.ZERO, Vector3(0, .20, -.62), Color(.78, .86, .90)]]:
		var m := MeshInstance3D.new(); var w := StandardMaterial3D.new(); w.albedo_color = x[2]; w.roughness = .85
		if x[0] == Vector3.ZERO: var c := CapsuleMesh.new(); c.radius = .30; c.height = 1.50; m.mesh = c; m.rotation.x = PI / 2; m.scale = Vector3(1.14, 1, .74)
		else: var b := BoxMesh.new(); b.size = x[0]; m.mesh = b
		m.material_override = w; m.position = x[1]; o.add_child(m)
func _pintu() -> Vector3: var kiri: Vector3 = u.pemain.depan().rotated(Vector3.UP, PI / 2) * (float(Kendaraan.LEBAR[k.jenis]) + .8); var P := k.global_position + kiri; P.y = u.dunia.tinggi_di(P.x, P.z, P.y + .3); return P
func _nanti(o: Orang) -> void: get_tree().create_timer(18).timeout.connect(func(): if is_instance_valid(o): o.queue_free())
func _hapus(x: Dictionary) -> void:
	if x.o and is_instance_valid(x.o): x.o.queue_free()
	x.o = null
func _pergi(x: Dictionary) -> void:
	if x.o and is_instance_valid(x.o): _nanti(x.o)
	x.o = null
func _menabrak(kuat: float) -> void:
	if not ada() or u.pemain.motor != k or kuat < 2.5: return
	match S.jenis:
		"truk": if not S.D.balik: S.D.isi = maxf(0, S.D.isi - kuat * (3.4 if S.D.lebih else 2.4))
		"ambulans": if S.D.get("angkut", false): S.D.darah -= kuat * 2.2
		"angkot": if S.D.muat > 0 and _oceh < 10.0: _oceh = 14.0; S.D.dapat = maxi(0, S.D.dapat - 2000); u.tarikan.ucap("Penumpang", "Astaga, Bang! Ini orang, bukan karung!")
## kendaraan dikembalikan di balik layar gelap; baik = pekerjaannya selesai
func _pulang(t: String, baik: bool) -> void:
	S.tahap = "tutup"; await u.gelapkan(); var j := S.jenis; var id: String = S.D.id; var P: Vector3 = S.K[id].P; if u.pemain.motor == k: u.cerita._taruh(P + Vector3(1.3, 0, 0), u.pemain.arah)
	if j == "ambulans": u.cerita.ubah("uang", S.D.upah)
	if baik: S._beres(j)
	S.bubar(t); await u.terangkan()
func bubar() -> void:   # dipanggil Sampingan: semua yang dimunculkan dibereskan
	sirine = false; if suara: suara.stop()
	for x in penumpang: _hapus(x)
	penumpang = []; if jalan_ and is_instance_valid(jalan_): _nanti(jalan_)
	jalan_ = null; lampu = []
	if k and is_instance_valid(k):
		if u.pemain.motor == k or u.pemain.tuju == k and u.pemain.urusan != "": k.beban = 0.0; k.set_meta("bekas", true); k.set_meta("curian", true)   # masih dipakai: dianggap dibawa kabur
		else: u.parkir.erase(k); if u.dekat == k: u.dekat = null
		if k in u.parkir: pass
		elif u.pemain.motor != k: k.queue_free()
	k = null
func jalan(dt: float) -> void:
	if S.tahap in ["siap", "setor", "tutup"]: return
	if not ada(): S.bubar("Kendaraannya hilang. Kerjaannya batal."); return
	var p: Pemain = u.pemain
	if k.rusak >= 100.0: var ganti := mini(150000, int(u.cerita.V.uang)); u.cerita.bayar(ganti); u.cerita.ubah("koneksi", -1); _pulang("Kendaraannya rusak parah dan diderek. Kamu ikut ganti %s." % Layan.rp(ganti), false); return
	_jauh = _jauh + dt if p.motor != k and p.global_position.distance_to(k.global_position) > 60.0 else 0.0; if _jauh > 12.0: _pulang("Kendaraannya kamu tinggal. Yang punya mengambilnya sendiri, sambil ngomel.", false); u.cerita.ubah("nama", -2); return
	_oceh -= dt; suara.global_position = k.global_position; if sirine: _kedip += dt
	for i in lampu.size(): lampu[i].visible = not sirine or fmod(_kedip * 3.2 + i * .5, 1.0) < .5
	match S.jenis:
		"angkot": if S.D.muat > 1 and _oceh < 0 and absf(p.laju) > 3: _oceh = S.acak.randf_range(28, 50); u.tarikan.ucap("Penumpang", OCEH[S.acak.randi() % OCEH.size()])
	match S.jenis + S.tahap:
		"angkotjalan": _angkot(dt)
		"trukjalan": _truk(dt)
		"ambulansjalan": _pasien(dt)
		"ambulansjeda": S.judul = "Siaga"; S.isi = "Menunggu panggilan"; S.bagian = -1; _tunggu -= dt; if _tunggu <= 0: S.tahap = "jalan"; _tunggu = 0; _panggilan()
		"ambulanspulang": S.judul = "Selesai jaga"; S.isi = Layan.rp(S.D.upah); S.bagian = -1; if _di_tuju(13.0) and p.motor == k and absf(p.laju) < 1.5: _pulang("%d dari 3 pasien selamat sampai klinik. Dapat %s." % [S.D.selamat, Layan.rp(S.D.upah)], true)
