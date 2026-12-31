class_name Sampingan extends Node3D
## Kerjaan sampingan dari orang di jalan: balapan liar, paket gelap, tagih utang, dan copet yang muncul sendiri. Semuanya boleh ditolak, dan tiap jalan punya akibat ke nama, kejahatan, dan ending.
## [jenis, nama, model, x, z, jam mulai, jam selesai]
const ORANG := {"balap_c": ["balap", "Bang Ipul", "rp_pria2", 1290.0, 690.0, 20.0, 4.0], "balap_a": ["balap", "Kang Derus", "rp_pria1", -6400.0, 2150.0, 20.0, 4.0],
	"paket_l": ["paket", "Mas Tebe", "bapak", -190.0, 95.0, 15.0, 2.0], "paket_t": ["paket", "Bang Lontong", "rp_pria1", -1500.0, -2200.0, 15.0, 2.0],
	"utang_c": ["utang", "Bu Haji Enok", "rp_wanita", 1600.0, 850.0, 8.0, 19.0], "utang_k": ["utang", "Koh Awi", "bapak", -2600.0, 60.0, 8.0, 19.0],
	"angkot_c": ["angkot", "Haji Mamat", "bapak", 1750.0, 900.0, 5.0, 21.0], "angkot_m": ["angkot", "Mak Onah", "rp_wanita", -1440.0, -2060.0, 5.0, 21.0], "truk_k": ["truk", "Mandor Darto", "bapak", -2300.0, 120.0, 6.0, 23.0], "ambulans_c": ["ambulans", "Suster Rini", "rp_wanita", 960.0, 540.0, 0.0, 24.0]}
const HURUF := {"balap": ["?", Color(.80, .20, .55)], "paket": ["?", Color(.45, .22, .62)], "utang": ["?", Color(.72, .46, .06)], "angkot": ["AK", Color(.05, .28, .66)], "truk": ["TR", Color(.40, .30, .16)], "ambulans": ["+", Color(.78, .08, .08)]}
const PENGUTANG := [["Pak Kosim", "bapak", "Bengkelku sepi, Bos. Anak masuk sekolah pula. Minggu depan, ya?"], ["Mas Hari", "rp_pria1", "Gajiku ditahan yayasan. Katanya nunggu tanda tangan. Tiga bulan, Mas."], ["Mbak Yanti", "rp_wanita", "Pinjam sejuta, dibalikin dua juta masih kurang. Bunganya dihitung pakai apa, sih?"], ["Bang Ucok", "rp_pria2", "Utang? Utang yang mana? Lagian situ siapa?"]]
class Lawan:
	var k: Kendaraan; var o: Orang; var s := 0.0; var v := 0.0; var geser := 0.0; var mau := 0.0; var maks := 14.0; var sampai := false; var y := 0.0; var h := 0.0; var n := ""
var u: Node; var K := {}; var jenis := ""; var tahap := ""; var D := {}; var L: Array[Lawan] = []; var tuju = null; var pilar: MeshInstance3D; var orang: Orang; var waktu := 0.0; var papan: Papan; var judul := ""; var isi := ""; var bagian := -1.0; var _t := 0.0; var acak := RandomNumberGenerator.new(); var _copet := 300.0; var copet: Kelahi.Petarung = null; var korban: Orang; var hitung := 0.0; var _keluar := 0.0; var _sela := 0.0
func siap(ut: Node, lap: CanvasLayer) -> void:
	u = ut; acak.randomize(); papan = Papan.new(); papan.s = self; lap.add_child(papan); lap.move_child(papan, 2); _copet = acak.randf_range(260, 480)
	pilar = u.cerita.pilar.duplicate(); var w := ShaderMaterial.new(); w.shader = (u.cerita.pilar.mesh.material as ShaderMaterial).shader; w.set_shader_parameter("w", Color(1.0, .30, .62)); pilar.material_override = w; pilar.visible = false; add_child(pilar)
	for id in ORANG: var a: Array = ORANG[id]; K[id] = {"P": _pinggir(Vector2(a[3], a[4])), "o": null}
func _pinggir(c: Vector2) -> Vector3:   # di sisi dalam trotoar terdekat, supaya tidak menghalangi pejalan
	var b := Vector2.ZERO; var n := 1e9; for q: Vector2 in u.tarikan._tepi: var d := q.distance_squared_to(c); if d < n: n = d; b = q
	var j: Vector2 = u.cerita.jaring.get_point_position(u.cerita.jaring.get_closest_point(b)); var a := (b - j).normalized(); b += a * 1.1; return Vector3(b.x, 0, b.y)
func jumlah(k: String) -> int: return int(u.cerita.V.jalanan.get(k, 0))
func catat(k: String, v) -> void: var d: Dictionary = u.cerita.V.jalanan.duplicate(true); d[k] = v; u.niaga.tulis("jalanan", d)
func buka(id: String) -> bool: var a: Array = ORANG[id]; var j: float = u.nasib.jam; return (j >= a[5] and j < a[6]) if a[5] < a[6] else (j >= a[5] or j < a[6])
func bebas() -> bool: return jenis == "" and u.tarikan.fase == "" and not u.cerita.terikat() and not u.angkutan._sibuk and u.hukum.bintang == 0
func tempat() -> Array:
	var A := []; for id in ORANG: if buka(id): var h: Array = HURUF[ORANG[id][0]]; A.append([h[0], Vector2(K[id].P.x, K[id].P.z), ORANG[id][1] + {"balap": " (balapan liar)", "paket": " (titipan)", "utang": " (tagih utang)", "angkot": " (sopir angkot)", "truk": " (sopir truk)", "ambulans": " (sopir ambulans)"}[ORANG[id][0]], h[1]])
	return A
# ---------------------------------------------------------------- tombol
func aksi() -> Array:
	var P: Vector3 = u.pemain.global_position
	if jenis == "paket" and tahap == "antar" and u.di_titik("polsek", "masuk", 6.0): return ["Lapor", _lapor]
	if jenis == "utang" and tahap == "ke" and orang and orang.global_position.distance_to(P) < 2.6: return ["Tagih", _tagih]
	if jenis == "utang" and tahap == "balik" and P.distance_to(K[D.id].P) < 3.0: return ["Setor", _setor]
	if jenis == "copet" and tahap == "balik" and korban and korban.global_position.distance_to(P) < 2.8: return ["Kembalikan", _kembalikan]
	if not bebas(): return []
	for id in K: if K[id].o and K[id].o.global_position.distance_to(P) < (2.8 if u.pemain.motor == null else 5.0): return ["Bicara", _bicara.bind(id)]
	return []
func _bicara(id: String) -> void:
	var a: Array = ORANG[id]; var V: Dictionary = u.cerita.V
	match a[0]:
		"balap":
			var m: Kendaraan = u.pemain.motor; if m == null: u.pesan("\"Balapan pakai apa, Bos? Bawa kendaraannya ke sini.\"", 4); return
			if m.garpu or m.jenis in ["bus", "truk", "tronton", "cargo"]: u.pesan("\"Itu mau balapan apa mau pindahan?\"", 4); return
			var O := []; for n in [50000, 200000, 1000000]: if V.uang >= n: O.append(["Taruhan %s   menang %s" % [Layan.rp(n), Layan.rp(n * 3)], func(): _balap(id, n)])
			if O.is_empty(): u.pesan("\"Taruhan paling kecil lima puluh ribu, tunai. Balik lagi kalau ada.\"", 4); return
			O.append(["Lain kali", func(): pass]); u.pilihan(a[1], "\"Empat orang, satu garis akhir. Yang kalah pulang jalan kaki. Bercanda. Yang kalah bayar.\"\nDompet %s" % Layan.rp(int(V.uang)), O)
		"angkot", "truk", "ambulans": u.kerja.tawar(id)
		"paket": u.pilihan(a[1], "\"Cuma nganter. Jangan dibuka, jangan ditanya, jangan telat. Kalau ada razia, itu bukan punya saya.\"", [["Antar paketnya", func(): _paket(id)], ["Tolak", func(): u.cerita.ubah("nama", 1); u.pesan("\"Ya sudah. Anggap kita enggak pernah ketemu.\"", 4)]])
		"utang": u.pilihan(a[1], "\"Ada yang pinjam, janjinya manis, bayarnya pahit. Tolong tagihkan. Seperempatnya buat kamu.\"", [["Kerjakan", func(): _utang(id)], ["Tidak, makasih", func(): pass]])
func _mulai(j: String, id: String) -> void: jenis = j; D = {"id": id}; u.tarikan.nyala(false); _keluar = 0
func _ke(P, n: String) -> void: tuju = P; u.tandai(P, n)
func _tinggi(p: Vector2, y := 1.0) -> Vector3: return Vector3(p.x, u.dunia.tinggi_di(p.x, p.y, y), p.y)
## selesai atau batal: semua yang dimunculkan dibereskan
func bubar(t := "") -> void:
	if jenis in Kerja.KENDARAAN and u.kerja: u.kerja.bubar()
	for x in L: x.k.queue_free()
	L.clear(); if orang and is_instance_valid(orang): var o := orang; get_tree().create_timer(20).timeout.connect(func(): if is_instance_valid(o): o.queue_free())
	if korban and is_instance_valid(korban): var o := korban; get_tree().create_timer(20).timeout.connect(func(): if is_instance_valid(o): o.queue_free())
	if tuju != null: u.tandai(null, "")
	orang = null; korban = null; copet = null; tuju = null; jenis = ""; tahap = ""; judul = ""; isi = ""; bagian = -1; D = {}; hitung = 0; if pilar: pilar.visible = false
	if t != "": u.pesan(t, 6)
func _beres(k: String) -> void: catat(k, jumlah(k) + 1); if not u.cerita.aktif: u.cerita.simpan_bebas()
# ---------------------------------------------------------------- balapan liar
func lintasan(a: Vector2) -> PackedVector2Array:   # lewat jalan asli, 1,4 sampai 2,6 km
	var B := PackedVector2Array(); for c in 40:
		var b = u.tarikan._di_tepi(a, 900, 1900); if b == null: b = u.tarikan._di_tepi(a, 500, 4000)
		if b == null: break
		B = u.cerita.jalur_ke(a, b); var m: float = u.cerita.panjang_(B); if m > 1300 and m < 2700: break
	return B
func _balap(id: String, taruhan: int) -> void:
	_mulai("balap", id); tahap = "siap"; await u.gelapkan(); var p: Pemain = u.pemain; var A := lintasan(Vector2(p.global_position.x, p.global_position.z)); if A.size() < 3 or p.motor == null: bubar("Balapannya bubar."); u.terangkan(); return
	u.cerita.bayar(taruhan); var c := Curve3D.new(); c.bake_interval = 2.0; for q in A: if c.point_count == 0 or c.get_point_position(c.point_count - 1).distance_to(Vector3(q.x, 0, q.y)) > 1.0: c.add_point(Vector3(q.x, 0, q.y))
	var n := c.get_baked_length(); D.merge({"c": c, "m": n, "taruhan": taruhan, "cek": [], "i": 0, "jarak": 0.0}); var s := 170.0
	while s < n - 90.0: D.cek.append(s); s += 170.0
	D.cek.append(n - 4.0); var J: Array = ["bullet", "sport", "bebek", "matic"] if p.motor.dua else ["balap", "sedan", "hatch", "safari"]; var sf: Array = p.motor.sifat()
	for i in 4:   # tiga lawan dan pemain, dua baris
		var g := 14.0 - int(i / 2) * 8.0; var l := 1.5 if i % 2 else -1.5
		if i == 3: _taruh_pemain(c, g, l); break
		var x := Lawan.new(); var j: String = J[(i + acak.randi()) % 4]; x.k = Kendaraan.buat(j, u.dunia.gabung, Kendaraan.warna_acak(j, acak)); add_child(x.k); x.k.warna_dua(Kendaraan.warna_dua_acak(j, acak)); x.k.satu(false); x.n = ["Si Jabrik", "Mat Gober", "Yudi Racing"][i]; x.s = g; x.geser = l; x.mau = l; x.maks = sf[1] * [.775, .735, .69][i] * (1.0 if taruhan < 1000000 else 1.05)
		var b := AnimatableBody3D.new(); b.sync_to_physics = false; b.collision_layer = 4; b.collision_mask = 0; var q := CollisionShape3D.new(); q.shape = Kendaraan.kotak(j); q.position.y = q.shape.size.y / 2 + .1; b.add_child(q); x.k.add_child(b)
		if x.k.dua: x.o = Orang.buat(Orang.warga(["rp_pria1", "rp_pria2", "bapak"][i]), u.dunia.gabung, acak, true); x.k.gantung.add_child(x.o); x.o.rotation.y = PI / 2; x.o.setang(j, false, 0.0)
		L.append(x); _letak(x, 0.0, true)
	tahap = "hitung"; hitung = 3.99; _t = 0; _cek_berikut(); await u.terangkan()
func _taruh_pemain(c: Curve3D, s: float, l: float) -> void:
	var p: Pemain = u.pemain; var t := (c.sample_baked(s + 2) - c.sample_baked(s)).normalized(); var P := c.sample_baked(s) + Vector3(-t.z, 0, t.x) * l; P.y = u.dunia.tinggi_di(P.x, P.z, 1.0); p.global_position = P + Vector3(0, .05, 0); p.y = P.y; p.arah = atan2(-t.z, t.x); p.laju = 0; p.belok = 0; u.yaw = p.arah - PI / 2; u._yaw = u.yaw; u._diam_kamera = 0; p.reset_physics_interpolation(); u.pusat_kamera = P + Vector3(0, 1.5, 0)
func _cek_berikut() -> void:
	var s: float = D.cek[D.i]; var P: Vector3 = D.c.sample_baked(s); _ke(_tinggi(Vector2(P.x, P.z)), "Garis akhir" if D.i == D.cek.size() - 1 else "Pos %d" % (D.i + 1))
func _jauh_pemain() -> float: return D.c.get_closest_offset(Vector3(u.pemain.global_position.x, 0, u.pemain.global_position.z))
func _letak(x: Lawan, dt: float, awal := false) -> void:
	var c: Curve3D = D.c; var a := c.sample_baked(x.s); var t := (c.sample_baked(minf(x.s + 2.0, D.m)) - c.sample_baked(maxf(x.s - 1.0, 0))).normalized(); var P := a + Vector3(-t.z, 0, t.x) * x.geser; var w := atan2(-t.z, t.x) - (x.mau - x.geser) * .05; var beda := wrapf(w - x.h, -PI, PI); x.h = w if awal else x.h + beda * minf(1, dt * 7); var y: float = u.dunia.tinggi_di(P.x, P.z, 1.0 if awal else x.y + .5); x.y = y if awal else lerpf(x.y, y, minf(1, dt * 10)); P.y = x.y; x.k.position = P; x.k.rotation.y = x.h
	if awal: x.k.reset_physics_interpolation(); return
	x.k.gelinding(x.v * dt, clampf(beda * 4, -.5, .5)); x.k.ayun(dt, 0, clampf(beda * x.v, -6, 6), x.v); if x.k.dua: x.k.miring.rotation.x = lerpf(x.k.miring.rotation.x, clampf(-beda * 5.0, -.6, .6), .09); x.o.setang(x.k.jenis, x.v < .7, clampf(beda * 4, -.4, .4))
func _lomba(dt: float) -> void:
	var p: Pemain = u.pemain; if tahap == "hitung":
		p.gas = 0; p.laju = 0; hitung -= dt; if hitung <= 0: tahap = "lomba"; waktu = 0; u._bunyi("klakson", .7, 1.5); hitung = -1.0
		return
	hitung -= dt; waktu += dt; var sp := _jauh_pemain(); var c: Curve3D = D.c; D.jarak = sp
	for i in L.size():
		var x := L[i]; var m := x.maks * clampf(1.0 - (x.s - sp - 25.0) * .0022, .80, 1.14); var a := c.sample_baked(x.s); for z in [9.0, 20.0]: var t1 := c.sample_baked(x.s + z) - a; var t2 := c.sample_baked(x.s + z * 2) - c.sample_baked(x.s + z); var bl := absf(Vector2(t1.x, t1.z).angle_to(Vector2(t2.x, t2.z))) if t1.length() > .5 and t2.length() > .5 else 0.0; m = minf(m, sqrt(8.0 * z / maxf(bl, .02)))
		var f := x.k.global_basis.x; for y in u.lalu.jumlah: var g: Vector3 = u.lalu.K[y].k.position - x.k.position; var d := g.dot(f); if d > 0 and d < 26.0 and absf(g.dot(x.k.global_basis.z)) < 2.2: x.mau = -2.6 if g.dot(x.k.global_basis.z) + x.geser > 0 else 2.6; m = minf(m, maxf(d * .9, 3.0)) if absf(x.mau - x.geser) > 1.2 else m   # menyalip yang di depannya
		for y in L: if y != x and y.s > x.s and y.s - x.s < 7.0 and absf(y.geser - x.geser) < 1.3: x.mau = clampf(y.geser + (2.0 if y.geser < 0 else -2.0), -2.8, 2.8)
		if x.sampai: m = 4.0
		x.v = move_toward(x.v, m, dt * (9.0 if m < x.v else 5.4)); x.geser = move_toward(x.geser, x.mau, dt * 2.4); x.s = minf(x.s + x.v * dt, D.m - .5); if x.s >= D.m - 5.0: x.sampai = true
		_letak(x, dt)
	var P := p.global_position; if tuju != null and Vector2(P.x - tuju.x, P.z - tuju.z).length() < 15.0:
		u._bunyi("klik", .8, 1.4); D.i += 1; if D.i >= D.cek.size(): _finis(); return
		_cek_berikut(); if D.i == 3 and acak.randf() < .4: u.hukum.salah(2, 1, P, 1, true, "Warga melapor ada balapan liar!"); u.radio.kabar("balap")
	var pos := 1 + L.filter(func(x): return x.sampai or x.s > sp + 1.0).size(); D["pos"] = pos; judul = "Posisi %d dari 4" % pos; isi = "%s %d   %s" % ["Pos", D.i + 1, _jam(waktu)]; bagian = clampf(sp / D.m, 0, 1)
	_keluar = _keluar + dt if p.motor == null or (c.sample_baked(sp) - Vector3(P.x, 0, P.z)).length() > 130.0 else 0.0
	if _keluar > 12.0: bubar("Kamu keluar dari lintasan. Taruhannya hangus.")
	elif L.all(func(x): return x.sampai) and waktu > D.m / 8.0 + 60: bubar("Yang lain sudah pulang. Taruhannya hangus.")
func _jam(t: float) -> String: return "%d:%02d" % [int(t) / 60, int(t) % 60]
func _finis() -> void:
	var pos := 1 + L.filter(func(x): return x.sampai).size(); var n: int = D.taruhan; var t := "Finis nomor %d, waktu %s. Taruhan %s melayang." % [pos, _jam(waktu), Layan.rp(n)]
	if pos == 1: u.cerita.ubah("uang", n * 3); t = "JUARA! Waktu %s. Dapat %s." % [_jam(waktu), Layan.rp(n * 3)]; catat("balap", jumlah("balap") + 1)
	elif pos == 2: u.cerita.ubah("uang", n); t = "Finis kedua, waktu %s. Taruhanmu balik, gengsinya enggak." % _jam(waktu)
	u.cerita.ubah("jahat", 1); u.radio.kabar("balap"); bubar(t); if not u.cerita.aktif: u.cerita.simpan_bebas()
# ---------------------------------------------------------------- paket gelap
func _paket(id: String) -> void:
	var a := Vector2(K[id].P.x, K[id].P.z); var b = u.tarikan._di_tepi(a, 700, 1700); if b == null: u.pesan("\"Batal. Orangnya enggak jadi.\""); return
	_mulai("paket", id); tahap = "antar"; var m: float = u.cerita.panjang_(u.cerita.jalur_ke(a, b)); D.merge({"m": m, "upah": int((120000 + m * 130.0) / 10000.0) * 10000, "razia": acak.randf() < .5, "P": b}); waktu = m / 9.0 + 45.0; D["lama"] = waktu; _ke(_tinggi(b), "Antar paket"); u.pesan("Antar paketnya ke %s. Bisa juga dilaporkan ke Pos Polisi." % u.nama_di(b), 6)
func _antar(dt: float) -> void:
	waktu -= dt; judul = "Paket  " + _jam(maxf(0, waktu)); isi = "Upah " + Layan.rp(D.upah); bagian = clampf(waktu / D.lama, 0, 1); var p: Pemain = u.pemain; var j := Vector2(p.global_position.x - tuju.x, p.global_position.z - tuju.z).length()
	if waktu <= 0: catat("paket_gagal", jumlah("paket_gagal") + 1); u.cerita.ubah("koneksi", -1); bubar("Telat. Orangnya sudah pergi, dan namamu dicoret dari daftar."); return
	if D.razia and j < D.m * .5: D.razia = false; u.hukum.salah(3, 0, p.global_position, 2, true, "Razia! Ada yang membocorkan plat nomormu.")
	if orang == null and j < 120.0: _hadir("rp_pria2", Vector2(tuju.x, tuju.z), "Tunggu")
	if j < 5.0 and absf(p.laju) < 1.5:
		if u.hukum.bintang > 0: isi = "Lepaskan polisinya dulu"; return
		var n: int = D.upah; u.cerita.ubah("uang", n); u.cerita.ubah("jahat", 6); u.cerita.ubah("koneksi", 1); catat("paket", jumlah("paket") + 1); bubar("Paket diterima tanpa kata-kata. Dapat %s." % Layan.rp(n)); if not u.cerita.aktif: u.cerita.simpan_bebas()
func _lapor() -> void: u.cerita.ubah("nama", 8); u.cerita.ubah("jahat", -6); u.cerita.ubah("bukti", 1); u.hukum.bersihkan(); catat("lapor", jumlah("lapor") + 1); u.cerita.ubah("uang", 100000); bubar("Isinya oli palsu dan pita cukai palsu. Petugas mencatat namamu baik-baik. Uang lelah %s." % Layan.rp(100000)); if not u.cerita.aktif: u.cerita.simpan_bebas()
func _hadir(j: String, q: Vector2, g: String) -> void: orang = Orang.buat(Orang.warga(j), u.dunia.gabung, acak); add_child(orang); orang.global_position = _tinggi(q); orang.A.active = true; orang.main_(g, 1.0, 0.0); var a: Vector3 = u.pemain.global_position; orang.rotation.y = atan2(a.x - q.x, a.z - q.y); orang.reset_physics_interpolation()
# ---------------------------------------------------------------- tagih utang
func _utang(id: String) -> void:
	var a := Vector2(K[id].P.x, K[id].P.z); var b = u.tarikan._di_tepi(a, 250, 900); if b == null: return
	_mulai("utang", id); tahap = "ke"; var O: Array = PENGUTANG[(jumlah("utang") + jumlah("ikhlas") + (1 if id == "utang_k" else 0)) % PENGUTANG.size()]; D.merge({"o": O, "n": acak.randi_range(6, 16) * 50000, "dapat": 0, "P": b}); _ke(_tinggi(b), "Tagih " + O[0]); u.pesan("Cari %s di %s. Utangnya %s." % [O[0], u.nama_di(b), Layan.rp(D.n)], 6)
func _tagih() -> void:
	var V: Dictionary = u.cerita.V; var n: int = D.n; var O := [["Bujuk baik-baik", _bujuk], ["Ancam", _ancam]]; if V.uang >= n: O.append(["Bayarkan utangnya  " + Layan.rp(n), func(): u.cerita.bayar(n); u.cerita.ubah("nama", 6); D.dapat = n; D["baik"] = true; _balik("\"Serius, Bang? Saya enggak bakal lupa.\"")])
	O.append(["Ikhlaskan saja", func(): u.cerita.ubah("nama", 4); _beres("ikhlas"); var bos: String = ORANG[D.id][1]; bubar("Kamu bilang ke %s orangnya sudah pindah. Mukanya tidak percaya." % bos)]); u.pilihan(D.o[0], "\"%s\"\nUtangnya %s." % [D.o[2], Layan.rp(n)], O)
func _bujuk() -> void:
	if acak.randf() < clampf(u.cerita.V.nama / 110.0, .2, .85): D.dapat = int(D.n / 50000) * 25000 if acak.randf() < .4 else D.n; u.cerita.ubah("nama", 1); _balik("\"Ini, Bang. Makasih enggak bentak-bentak.\" Dapat %s." % Layan.rp(D.dapat))
	else: u.pesan("\"Nanti, nanti. Sumpah nanti.\" Dia belum mau bayar.", 4)
func _ancam() -> void:
	u.cerita.ubah("jahat", 4); u.cerita.ubah("nama", -3); if orang: orang.luwes.active = true; D["angkat"] = true
	if D.o[0] == "Bang Ucok" or acak.randf() < (.15 if u.kelahi.pakai != "" else .45): tahap = "ribut"; u.kelahi.munculkan_preman(2, false); u.pesan("\"Woi! Ada yang main ancam di sini!\" Temannya datang.", 5)
	else: D.dapat = D.n; _balik("\"I-iya, ini! Ambil semuanya!\" Dapat %s." % Layan.rp(D.dapat))
func _balik(t: String) -> void: tahap = "balik"; u.pesan(t, 5); _ke(K[D.id].P, "Setor ke " + ORANG[D.id][1])
func _setor() -> void:
	var n: int = D.dapat; var bagi := int(n * .25 / 1000.0) * 1000; var nama: String = ORANG[D.id][1]; var baik: bool = D.has("baik"); u.pilihan(nama, "\"Mana uangnya?\"  (%s)" % Layan.rp(n), [["Setor semuanya", func(): u.cerita.ubah("uang", bagi); u.cerita.ubah("koneksi", 1); _beres("utang"); bubar("Bagianmu %s. \"%s\"" % [Layan.rp(bagi), "Kok uangnya masih baru semua, ya?" if baik else "Kerja rapi. Besok ada lagi."])], ["Bilang dia cuma bayar separuh", func(): u.cerita.ubah("uang", int(n * .5) + int(bagi * .5)); u.cerita.ubah("jahat", 3); _beres("utang"); bubar("Kamu kantongi %s. Dia menghitung uangnya dua kali sambil melihatmu." % Layan.rp(int(n * .5) + int(bagi * .5)))]])
# ---------------------------------------------------------------- copet
func _cari_copet(dt: float) -> void:
	var p: Pemain = u.pemain; if u.nasib.beku or not bebas() or u.sibuk() or u.cerita.aktif or u.ruang > .1 or u.nasib.jam < 6 or u.nasib.jam > 21 or u.kelahi.F.size(): return
	_copet -= dt; if _copet > 0 or p.motor != null: return
	_copet = acak.randf_range(520, 900); munculkan_copet()
func _dekat_trotoar(P: Vector2) -> Variant:   # titik trotoar sekitar 14 m dari pemain
	var b = null; var n := 22.0
	for r in u.dunia.D.jalan_kaki: for i in r.size() - 1:
		var x := Vector2(r[i][0], r[i][1]); var y := Vector2(r[i + 1][0], r[i + 1][1]); var q := Geometry2D.get_closest_point_to_segment(P, x, y); if q.distance_to(P) > n: continue
		var e := y if y.distance_to(q) > x.distance_to(q) else x; var z := q.move_toward(e, 14.0); if z.distance_to(P) > 8.0: b = z; n = q.distance_to(P)
	return b
func munculkan_copet() -> bool:
	var p: Pemain = u.pemain; var q = _dekat_trotoar(Vector2(p.global_position.x, p.global_position.z)); if q == null: return false
	_mulai("copet", ""); tahap = "kejar"; korban = Orang.buat(Orang.warga("wanita2"), u.dunia.gabung, acak); add_child(korban); korban.global_position = _tinggi(q); korban.A.active = true; korban.main_("Diam", 1.0, 0); korban.rotation.y = atan2(p.global_position.x - q.x, p.global_position.z - q.y); korban.reset_physics_interpolation()
	var f := Kelahi.Petarung.new(); f.o = Orang.buat(Orang.warga("pria2"), u.dunia.gabung, acak); u.kelahi.add_child(f.o); f.o.warna(Color(.06, .06, .07), Color(.1, .1, .1), Orang.KULIT[2], Color(.05, .06, .09)); f.preman = true; f.dompet = 0; f.darah = 60; f.mode = "lari"; Kelahi.siapkan(f.o); f.o.A.active = true; var a: Vector3 = (korban.global_position - p.global_position); a.y = 0; f.o.global_position = korban.global_position + a.normalized() * 2.0; f.o.reset_physics_interpolation(); u.kelahi.F.append(f); copet = f
	waktu = 45.0; u.pesan("\"Copet! Tolong, tas saya!\" Kejar dan pepet orangnya.", 5); return true
func _kejar(dt: float) -> void:
	waktu -= dt; var P: Vector3 = u.pemain.global_position; judul = "Kejar copetnya"; isi = _jam(maxf(0, waktu)); bagian = clampf(waktu / 45.0, 0, 1)
	if copet == null or copet not in u.kelahi.F or not is_instance_valid(copet.o) or waktu <= 0: if copet and copet in u.kelahi.F: u.kelahi._selesai(copet)
	if copet == null or copet not in u.kelahi.F: bubar("Copetnya lolos lewat gang."); return
	tuju = copet.o.global_position; if copet.mode != "jatuh" and P.distance_to(copet.o.global_position) < 1.5 and u.pemain.motor == null: u.kelahi.bunyi("pukulan", P + Vector3(0, 1.2, 0)); u.kelahi.luka(copet, 999.0, Vector3.ZERO)
	if copet.mode == "jatuh":
		tahap = "pilih"; judul = ""; isi = ""; bagian = -1; u.pilihan("Tas curian", "Copetnya terkapar. Tasnya di tanganmu, dompetnya tebal.", [["Kembalikan ke pemiliknya", func(): if korban: tahap = "balik"; _ke(korban.global_position, "Pemilik tas")], ["Ambil isinya", func(): var n := acak.randi_range(8, 24) * 10000; u.cerita.ubah("uang", n); u.cerita.ubah("jahat", 6); u.cerita.ubah("nama", -5); bubar("Kamu ambil %s. Dari jauh, orangnya masih menunggu." % Layan.rp(n))]])
func _kembalikan() -> void: u.cerita.ubah("nama", 7); u.cerita.ubah("jahat", -3); u.cerita.ubah("uang", 50000); u.radio.kabar("copet"); _beres("copet"); bubar("\"Ya Allah, makasih, Dik! Ini, jangan ditolak.\" Dapat %s." % Layan.rp(50000))
# ---------------------------------------------------------------- tiap saat
func _process(dt: float) -> void:
	if u == null or u.kontrol == null: return
	_sela -= dt; if _sela <= 0: _sela = .5; _hadirkan()
	if u.berhenti() or u.tirai.color.a > .5: return
	pilar.visible = tuju != null and jenis != "copet" and Vector2(tuju.x - u.pemain.global_position.x, tuju.z - u.pemain.global_position.z).length() < 260.0; if pilar.visible: pilar.global_position = tuju + Vector3(0, 1.1, 0); pilar.scale = Vector3(5.0, 1.6, 5.0) if jenis == "balap" else Vector3(2.6, 1.2, 2.6) if jenis in Kerja.KENDARAAN else Vector3(1.4, 1, 1.4)
	if jenis != "" and tuju != null and u.tanda == null and jenis != "copet" and Vector2(tuju.x - u.pemain.global_position.x, tuju.z - u.pemain.global_position.z).length() > 16.0: u.tandai(tuju, "Tujuan")
	if u.hukum._sidang and jenis != "": bubar("Urusanmu batal gara-gara ditangkap."); return
	if orang and D.get("angkat", false): orang.luwes.angkat = move_toward(orang.luwes.angkat, 1.0 if tahap != "balik" or orang.global_position.distance_to(u.pemain.global_position) < 6 else 0.0, dt * 3)
	if u.nasib.pingsan_ and jenis != "": bubar(); return
	match jenis:
		"": _cari_copet(dt)
		"angkot", "truk", "ambulans": u.kerja.jalan(dt)
		"paket": _antar(dt)
		"utang":
			judul = "Tagih " + D.o[0] if tahap == "ke" else ("Lawan temannya" if tahap == "ribut" else "Setor uangnya"); isi = Layan.rp(D.n if tahap != "balik" else D.dapat); if tahap == "ke" and orang == null and Vector2(tuju.x - u.pemain.global_position.x, tuju.z - u.pemain.global_position.z).length() < 130.0: _hadir(D.o[1], D.P, "Tunggu")
			if tahap == "ribut" and not u.kelahi.ada_lawan(): D.dapat = D.n; _balik("\"Ampun, Bang! Ini uangnya!\" Dapat %s." % Layan.rp(D.dapat))
		"copet": if tahap == "kejar": _kejar(dt)
func _physics_process(dt: float) -> void:
	if jenis == "balap" and tahap in ["hitung", "lomba"] and not u.berhenti() and u.tirai.color.a < .5 and not u.hukum._sidang: _lomba(dt)
func _hadirkan() -> void:   # pemberi kerja berdiri di tempatnya pada jamnya
	for id in K:
		var z: Dictionary = K[id]; var d: float = Vector2(z.P.x - u.pemain.global_position.x, z.P.z - u.pemain.global_position.z).length(); var ada: bool = d < 60.0 and (buka(id) or D.get("id", "") == id)
		if ada and z.o == null: var a: Array = ORANG[id]; acak.seed = hash(id); var o := Orang.buat(Orang.warga(a[2]), u.dunia.gabung, acak); acak.randomize(); add_child(o); z.P.y = u.dunia.tinggi_di(z.P.x, z.P.z, 1.0); o.global_position = z.P; o.A.active = true; o.main_("Tunggu" if a[0] != "paket" else "Hp", 1.0, 0); var j: Vector2 = u.cerita.jaring.get_point_position(u.cerita.jaring.get_closest_point(Vector2(z.P.x, z.P.z))); o.rotation.y = atan2(j.x - z.P.x, j.y - z.P.z); o.reset_physics_interpolation(); z.o = o
		elif not ada and z.o and d > 45.0: z.o.queue_free(); z.o = null
## kotak kecil di atas layar: posisi balapan, sisa waktu, atau isi tas saat merampok
class Papan extends Control:
	var s: Sampingan; var F: Font
	func _ready() -> void: set_anchors_and_offsets_preset(PRESET_FULL_RECT); mouse_filter = MOUSE_FILTER_IGNORE; F = ThemeDB.fallback_font
	func _process(_d: float) -> void: visible = s.u != null and s.u.kontrol != null and s.u.kontrol.visible and (s.judul != "" or s.tahap == "hitung" or s.hitung < 0 and s.hitung > -2.0); if visible: queue_redraw()
	func _draw() -> void:
		var a: Rect2 = s.u.kontrol.aman
		if s.jenis == "balap" and (s.tahap == "hitung" or s.hitung > -2.0): var t := str(ceili(s.hitung)) if s.tahap == "hitung" else "JALAN!"; var l := F.get_string_size(t, 0, -1, 92).x; draw_string_outline(F, Vector2(size.x / 2 - l / 2, size.y * .36), t, 0, -1, 92, 16, Color(0, 0, 0, .7)); draw_string(F, Vector2(size.x / 2 - l / 2, size.y * .36), t, 0, -1, 92, Kontrol.AKSEN)
		if s.judul == "": return
		var r := Rect2(a.get_center().x - 330, a.position.y + 98, 320, 74); draw_style_box(Dialog.gaya(Color(.03, .05, .08, .88), 14, 10), r); draw_string(F, r.position + Vector2(16, 28), s.judul, 0, 290, 22, Color.WHITE); draw_string(F, r.position + Vector2(16, 51), s.isi, 0, 290, 17, Color(.80, .86, .92))
		if s.bagian >= 0: draw_rect(Rect2(r.position + Vector2(16, 60), Vector2(288, 5)), Color(1, 1, 1, .16)); draw_rect(Rect2(r.position + Vector2(16, 60), Vector2(288 * s.bagian, 5)), Kontrol.AKSEN)
