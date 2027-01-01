class_name Hukum extends Node3D
## Baik dan jahat: mengambil kendaraan orang, menabrak, saksi yang melapor, bintang buron, polisi yang mengejar, dan tertangkap.
class Unit:
	var k: Kendaraan; var v := 0.0; var h := 0.0; var y := 0.0; var jalur := PackedVector2Array(); var i := 0; var t := 0.0; var o: Orang = null; var lampu := []; var macet := 0.0; var turun := 0.0; var tembak := 2.0; var khusus := false; var blok := false; var dekat := false; var runduk := false
	var darah := 100.0; var penuh := 100.0; var nyawa := 130.0; var mogok := false; var oleng := 0.0; var cari := Vector3.INF; var tcari := 0.0; var sabar := 0.0; var pentung := 1.0; var asap: CPUParticles3D = null; var sisi := 1.0; var awas := false; var maks := 0.0; var lawan := false   # lawan: sibuk menghadapi geng
var u: Node; var bintang := 0; var aktif := true; var U: Array[Unit] = []; var lapor := -1.0; var _lapor_n := 0; var lihat := 0.0; var pegang := 0.0; var korban := []; var sirine: AudioStreamPlayer3D; var kedip := 0.0; var _isi := 0.0; var _blokade := 4.0; var _tabrak := 0.0; var _sidang := false; var dikenal := false
const NAMA := ["bersih", "dicari 1", "dicari 2", "dicari 3", "dicari 4", "dicari 5"]
## angka tiap bintang: laju mobil (m/dtk), laju lari, jarak pandang, luas daerah pencarian, lama menghilang sebelum lolos, jeda bala bantuan
const CEPAT := [0.0, 12.0, 14.5, 18.0, 20.0, 22.0]; const LARI := [0.0, 3.4, 4.0, 4.6, 4.9, 5.1]; const PANDANG := [0.0, 42.0, 52.0, 66.0, 78.0, 88.0]; const LUAS := [0.0, 75.0, 105.0, 150.0, 190.0, 230.0]; const HILANG := [0.0, 10.0, 15.0, 24.0, 32.0, 40.0]; const BANTUAN := [0.0, 12.0, 10.0, 7.0, 5.0, 4.0]; const TERKEPUNG := 2.6
var titik := Vector3.ZERO; var tahu := false; var _ulah := 0.0; var _panas := 0.0; var _abai := 0.0; var _lapor_P := Vector3.ZERO; var _menegur := false; var _kasih := false; var P_: Array[Unit] = []
func luas() -> float: return LUAS[bintang]
func dalam(P: Vector3) -> bool: return Vector2(P.x - titik.x, P.z - titik.z).length() < luas()
func siap(ut: Node) -> void:
	u = ut; aktif = not u.nasib.beku or " ".join(OS.get_cmdline_user_args()).contains("hukum"); u.pemain.menabrak.connect(_menabrak); sirine = AudioStreamPlayer3D.new(); var w: AudioStreamWAV = load("res://aset/suara/sirine.wav").duplicate(); w.loop_mode = AudioStreamWAV.LOOP_FORWARD; w.loop_end = int(w.get_length() * w.mix_rate); sirine.stream = w; sirine.max_distance = 260; sirine.unit_size = 14; add_child(sirine)
static func milik(k: Kendaraan) -> bool: return k.has_meta("milik") or k.has_meta("cerita") or k.has_meta("curian") or k.has_meta("dinas")
func saksi(P: Vector3, r := 26.0) -> int:
	var n := 0; r *= .6 if u.gelap else 1.0
	for q in u.pejalan.O: if q.o.visible and q.o.position.distance_to(P) < r: n += 1
	for i in u.lalu.jumlah: var z: Vector3 = u.lalu.K[i].k.position; if z.distance_to(P) < r and z.distance_to(P) > 3.0: n += 1
	return n
## satu perbuatan jahat. nyata: korbannya sendiri yang melapor, tidak perlu saksi lain
func salah(jahat: float, nama: float, P: Vector3, n: int, nyata := false, t := "") -> void:
	if not aktif: return
	if u.gaya.tertutup(): nama *= .4
	u.cerita.ubah("jahat", jahat); u.cerita.ubah("nama", -nama); u.pejalan.takut(P); var s := saksi(P)
	if s > 0 or nyata:
		_lapor_P = P; _lapor_n = maxi(_lapor_n, n); lapor = minf(lapor, 3.0) if lapor > 0 else (randf_range(4.0, 7.0) if nyata else randf_range(5.0, 9.0)); if terlihat(): lapor = .1   # polisinya melihat sendiri
		if t != "": u.pesan(t + (" Ada yang lihat!" if s > 0 else ""), 4)
	elif t != "": u.pesan(t + " Tidak ada yang lihat.", 4)
func ambil(k: Kendaraan) -> void:   # kendaraan parkir milik orang
	if not aktif or milik(k): return
	k.set_meta("curian", true); salah(4, 3, k.global_position, 1, false, "%s orang kamu bawa." % Kendaraan.SIFAT[k.jenis][0]); u.radio.kabar("curi", Kendaraan.SIFAT[k.jenis][0])
func rebut(q) -> Kendaraan:   # kendaraan yang sedang berhenti di jalan, pengemudinya disuruh turun
	var a: Kendaraan = q.k; var k := Kendaraan.buat(a.jenis, u.dunia.gabung, a._w); u.add_child(k); k.warna_dua(a._w2); k.global_transform = a.global_transform; k.keras(true); k.set_meta("curian", true); k.set_meta("bekas", true); k.reset_physics_interpolation(); var kn := a.global_basis.z
	var o := Orang.buat(Orang.warga(q.orang.jenis if q.orang else ["pria1", "pria2", "bapak"][randi() % 3]), u.dunia.gabung, u.lalu.acak, a.dua); add_child(o); o.A.active = true; o.global_position = a.global_position - kn * (float(Kendaraan.LEBAR.get(a.jenis, .4)) + .7); korban.append([o, 14.0]); if not u.lalu._sekitar(q, u.pemain.global_position, 60.0): q.k.position += Vector3(0, -60, 0); q.s = 0; q.v = 0
	salah(7, 6, k.global_position, 1, true, "%s kamu rebut dari yang punya." % Kendaraan.SIFAT[k.jenis][0]); u.radio.kabar("rebut", Kendaraan.SIFAT[k.jenis][0]); return k
func _menabrak(kuat: float) -> void:
	if not aktif or u.pemain.motor == null or _tabrak > 0: return
	_tabrak = 2.0; if kuat > 7 and not u.pemain.motor.dua: u.nasib.terluka((kuat - 6) * .8)   # naik motor: lukanya dihitung Tabrakan
	var P: Vector3 = u.pemain.global_position; for i in u.lalu.jumlah: if u.lalu.K[i].k.position.distance_to(P) < 6.5 and kuat > 5:
		_ulah += 1.0 if kuat < 11 else 1.6   # senggolan biasa belum jadi urusan polisi; yang berulang atau keras baru dilaporkan
		if _ulah < 2.5: u.cerita.ubah("jahat", .5); u.pesan("Kamu nyenggol kendaraan orang. Pelan-pelan.", 3)
		else: _ulah = 0; salah(2, 1, P, 1, kuat > 11, "Kamu menabrak kendaraan orang.")
		break
func tertabrak(P: Vector3) -> void: salah(9, 7, P, 2 if bintang > 0 else 1, true, "Kamu menabrak orang!"); u.radio.kabar("tabrak")
## penampilan berganti waktu polisi kehilangan pandangan: ciri yang disiarkan sudah tidak cocok
func mengecoh() -> void:
	if bintang <= 2: var b := bintang; bersihkan(true); lolos.emit(b); u.pesan("Polisi mencari orang dengan ciri lama. Kamu lolos.", 5)
	else: lolos.emit(bintang); bintang -= 2; for x in U.duplicate(): if x.k.position.distance_to(u.pemain.global_position) > 30.0: U.erase(x); _buang(x)
func terlihat() -> bool: return bintang > 0 and U.size() > 0 and lihat < .5
func naikkan(n: int) -> void:
	var b := clampi(bintang + n, 0, 5); if bintang == 0: titik = u.pemain.global_position; _isi = 2.0
	if b > bintang: u.pesan("Polisi mau negur kamu." if b == 1 else "Polisi mengejarmu.", 4)
	bintang = b; lihat = 0.0; _panas = 0.0; _abai = 0.0
## laporan sampai ke polisi: bintang mengikuti beratnya perbuatan, dan baru bertambah lagi kalau diulang
func _dilaporkan() -> void:
	var n := maxi(_lapor_n, 1); _lapor_n = 0; var tempat := _lapor_P
	if bintang == 0: naikkan(n); titik = tempat; _pernah = false
	elif n > bintang: naikkan(n - bintang)
	else:
		_panas += .5 * n / bintang; if _panas >= 1.0: naikkan(1)
func bersihkan(pulang := false) -> void:   # pulang: polisinya membubarkan diri, tidak lenyap begitu saja
	bintang = 0; _pernah = false; _khusus = false; _blokade = 4.0; lapor = -1; _lapor_n = 0; pegang = 0; _panas = 0; _abai = 0; _ulah = 0; tahu = false; _kasih = false; _menegur = false; lihat = 0.0
	for x in U:
		if pulang and not x.mogok and not x.blok: _naik_lagi(x); x.t = 0; x.cari = Vector3.INF; x.sabar = 0; for l in x.lampu: l.visible = false
		if pulang and not x.mogok and not x.blok: P_.append(x)
		else: _buang(x)
	if not pulang: for x in P_: _buang(x)
	if not pulang: P_.clear()
	U.clear(); sirine.stop()
func _naik_lagi(x: Unit) -> void:
	if x.o: x.o.queue_free(); x.o = null
	if x.k.has_meta("sopir"): x.k.get_meta("sopir").visible = true
func _buang(x: Unit) -> void:
	if x.o: x.o.queue_free(); x.o = null
	x.k.queue_free()
func _process(dt: float) -> void:
	if u == null or u.kontrol == null: return
	kedip += dt; _tabrak -= dt
	for x in U: if x.lampu.size(): var a := fmod(kedip * 3.2, 1.0) < .5; x.lampu[0].visible = a; x.lampu[1].visible = not a
	for z in korban.duplicate():
		var o: Orang = z[0]; z[1] -= dt; var g: Vector3 = o.global_position - u.pemain.global_position; g.y = 0; if z[1] <= 0 or g.length() > 60: korban.erase(z); o.queue_free(); continue
		g = g.normalized(); var q := o.global_position + g * 2.3 * dt; q.y = u.dunia.tinggi_di(q.x, q.z, q.y + .3); o.global_position = q; o.rotation.y = lerp_angle(o.rotation.y, atan2(g.x, g.z), 1 - exp(-dt * 8)); o.jalan(2.3)
func _jelas(a: Vector3, b: Vector3) -> bool: return get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(a + Vector3(0, 1.1, 0), b + Vector3(0, 1.1, 0), 2)).is_empty()
func _physics_process(dt: float) -> void:
	if u == null or u.kontrol == null or not aktif: return
	if u.berhenti() or u.angkutan._sibuk or _sidang: return
	_ulah = maxf(0, _ulah - dt / 25.0); if lapor > 0: lapor -= dt; if lapor <= 0: _dilaporkan()
	var p: Pemain = u.pemain; var P := p.global_position
	for x in P_.duplicate():
		x.sabar += dt
		if x.sabar > 40.0 or x.k.position.distance_to(P) > (90.0 if not u.kamera.is_position_in_frustum(x.k.position) else 190.0): P_.erase(x); _buang(x)
		else: _keliling(x, dt, x.k.position, 220.0)
	if bintang == 0: tahu = false; return
	_isi -= dt; if _isi <= 0: _isi = 1.0; if U.filter(func(x): return not x.blok and not x.mogok).size() < [0, 1, 2, 3, 3, 4][bintang]: _tambah(titik); _isi = BANTUAN[bintang] if U.size() > 1 or bintang < 3 else 1.5
	_blokade -= dt; if bintang >= 4 and _blokade <= 0: _blokade = 3.0; if lihat < 8.0 and not U.any(func(x): return x.blok) and _pasang_blokade(P): _blokade = 26.0
	var terlihat := false; var terdekat := 999.0; var n := 0; var mencari := false
	for x in U: x.awas = _awas(x, P); terlihat = terlihat or x.awas
	if u.heli.ada and not u.heli.kabur and u.heli.tampak: terlihat = true
	if terlihat: _pernah = true; lihat = 0.0
	tahu = _pernah and lihat < 2.5; if tahu: titik = P; _kasih = true   # sesaat sesudah hilang, polisi masih bisa menebak arahnya
	for x in U.duplicate():
		if x.blok and not x.lawan: _jaga(x, dt, P); continue
		var A: Vector3 = x.o.global_position if x.o else x.k.position; var d: float = A.distance_to(P); terdekat = minf(terdekat, d); if d < terdekat + .1: sirine.global_position = x.k.position
		if d > 270.0 and A.distance_to(titik) > luas() + 60.0 or x.mogok and d > 75.0: U.erase(x); _buang(x); continue   # ketinggalan jauh: menyerah, tidak dipindah mendekat
		mencari = mencari or A.distance_to(titik) < luas()
		if x.lawan: u.geng.polisi(x, dt)
		elif x.o == null and tahu: _gerak(x, dt, P, d)
		elif x.o == null: _keliling(x, dt, titik, luas())
		elif u.kelahi.lawan(x.o) == null: x.k.rem(1.0); x.v = 0; if _petugas(x, dt, P): n += 1
	if U.size() and bintang > 1 and not sirine.playing: sirine.play()
	if not terlihat: lihat += dt * (2.0 if not dalam(P) else (1.0 if mencari else (.35 if U.is_empty() else .2)))
	if _kasih and lihat > 2.5: _kasih = false; u.pesan("Polisi kehilangan kamu. Keluar dari lingkaran di peta, atau sembunyi.", 5)
	if lihat > HILANG[bintang]: var b := bintang; bersihkan(true); u.pesan("Polisi kehilangan jejak. Aman, untuk sekarang.", 5); u.radio.kabar("lolos"); lolos.emit(b); return
	if bintang == 1: _tegur(dt, P); return
	pegang = pegang + dt * (1.0 if n > 1 else .6) if n > 0 and not u.angkutan.di_atas() else maxf(0, pegang - dt * 1.4)   # satu polisi lebih lama memborgol; bergerak berarti lepas
	if pegang > TERKEPUNG: tertangkap()
signal lolos(b: int)
## polisi melihat ke depan dan sekelilingnya yang dekat; tembok, gang, dan gelap menghalangi
func _awas(x: Unit, P: Vector3) -> bool:
	if x.lawan or x.o and u.kelahi.lawan(x.o) and u.kelahi.lawan(x.o).mode == "jatuh" or x.mogok and x.o == null: return false
	var A := x.o.global_position if x.o else x.k.position; var g := P - A; g.y = 0; var d := g.length(); if d > PANDANG[bintang] * (.72 if u.gelap else 1.0): return false
	var h := x.o.global_basis.z if x.o else Vector3(cos(x.h), 0, -sin(x.h)); if d > 16.0 and h.dot(g / d) < -.1: return false
	return _jelas(A, P)
## menyisir jalan di sekitar tempat terakhir terlihat
func _keliling(x: Unit, dt: float, C: Vector3, r: float) -> void:
	x.tcari -= dt; if x.mogok: x.v = 0; return
	if x.cari == Vector3.INF or x.tcari <= 0 or x.k.position.distance_to(x.cari) < 12.0:
		var L: Array = u.lalu.titik2.sekitar(C, r); x.tcari = 16.0; x.cari = C if bintang > 0 and x.cari == Vector3.INF or L.is_empty() else L[randi() % L.size()][2]; x.jalur.clear(); x.t = 0
	_gerak(x, dt, x.cari, x.k.position.distance_to(x.cari), false)
## bintang satu: ditegur dan didenda. Yang tidak mau berhenti baru dikejar
func _tegur(dt: float, P: Vector3) -> void:
	if _menegur or u.sibuk_tegur(): return
	var p: Pemain = u.pemain; var L := U.filter(func(x): return x.awas and (x.o.global_position if x.o else x.k.position).distance_to(P) < 24.0); if L.is_empty(): _abai = maxf(0, _abai - dt * .5); return
	if _abai == 0: u.pesan("\"Berhenti dulu, minggir sebentar!\"", 4)
	if absf(p.laju) > 2.5: _abai += dt; if _abai > 9.0: naikkan(1); u.pesan("Kamu enggak mau berhenti. Sekarang polisinya mengejar.", 5)
	else: _abai = maxf(.01, _abai - dt * .3)
	for x in L: if x.o and x.o.global_position.distance_to(P) < 2.9 and absf(p.laju) < 2.5: _menilang(); return
func _menilang() -> void:
	_menegur = true; u.pemain.laju = 0; u.pemain.gas = 0; u.kontrol.bersih(); var V: Dictionary = u.cerita.V; var n := clampi(int(V.uang * .05 / 5000.0) * 5000, 25000, 150000); var m: Kendaraan = u.pemain.motor; var curi := m != null and m.has_meta("curian"); var O := []
	if V.uang >= n: O.append(["Bayar denda resmi %s" % Layan.rp(n), func(): u.cerita.bayar(n); _selesai_tegur("Denda dibayar, dapat surat tilang.")])
	else: O.append(["Terima surat tilang", func(): u.cerita.ubah("nama", -2); _selesai_tegur("Kamu dapat surat tilang. Nama baikmu turun sedikit.")])
	if V.uang >= 20000: O.append(["\"Damai aja, Pak.\" (%s)" % Layan.rp(20000), _nyogok.bind(n)])
	O.append(["Kabur", _kabur])
	u.pilihan("Polisi", "\"Selamat siang. %s Lain kali jangan diulang, ya.\"" % ("Motor ini ada yang melaporkan hilang. Saya sita dulu." if curi and m.dua else ("Mobil ini ada yang melaporkan hilang. Saya sita dulu." if curi else "Ada laporan soal kelakuanmu barusan.")), O)
func _kabur() -> void:
	_menegur = false; naikkan(1); pegang = 0; for x in U: x.sabar = -2.5
func _nyogok(n: int) -> void:
	u.sampingan.catat("suap", u.sampingan.jumlah("suap") + 1); u.cerita.ubah("jahat", 1)
	if randf() < .7: u.cerita.bayar(20000); _selesai_tegur("Uangnya masuk saku. \"Lain kali hati-hati.\"")
	else: u.cerita.bayar(mini(n * 2, int(u.cerita.V.uang))); _selesai_tegur("\"Mau nyogok saya?\" Dendamu jadi dua kali lipat.")
func _selesai_tegur(t: String) -> void:
	_menegur = false; var p: Pemain = u.pemain; var m := p.motor; if m and m.has_meta("curian"): p.turun(); u.parkir.erase(m); u.dekat = null; get_tree().create_timer(2.5).timeout.connect(func(): if is_instance_valid(m) and p.motor != m: u.parkir.erase(m); m.queue_free())
	bersihkan(true); u.pesan(t, 5)
## mobil polisi juga bisa rusak: ditembak atau diseruduk
func rusakkan(x: Unit, n: float) -> void:
	if x.mogok: return
	x.darah -= n; if x.darah > 0: return
	x.darah = 0; x.mogok = true; x.v = 0; sirine.stop(); u.pesan("Mobil polisinya mogok!" if x.k.jenis != "matic" else "Motor polisinya mogok!", 3); x.asap = CPUParticles3D.new(); var q := SphereMesh.new(); q.radius = .28; q.height = .56; q.radial_segments = 8; q.rings = 4; var b := StandardMaterial3D.new(); b.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; b.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; b.vertex_color_use_as_albedo = true; q.material = b
	x.asap.mesh = q; x.asap.amount = 14; x.asap.lifetime = 1.8; x.asap.direction = Vector3.UP; x.asap.spread = 14; x.asap.gravity = Vector3(0, .8, 0); x.asap.initial_velocity_min = .8; x.asap.initial_velocity_max = 1.6; x.asap.color = Color(.10, .10, .10, .38); x.asap.position = Vector3(float(Kendaraan.PANJANG[x.k.jenis]) * .7, 1.0, 0); x.k.add_child(x.asap); if x.o == null: _turun(x)
func diseruduk(k: Kendaraan, vn: float, m1: float, m2: float) -> void:
	for x in U: if x.k == k and vn > 3.0: x.oleng = clampf(vn * .16 * minf(m1 / m2, 1.5), .4, 2.2); x.v = 0; rusakkan(x, (vn - 2.0) * 3.4 * clampf(m1 / m2, .25, 2.0)); if x.blok: x.blok = false
func dibidik(dari: Vector3, h: Vector3) -> Unit:
	var b: Unit = null; var n := 42.0
	for x in U: var g := x.k.position + Vector3(0, .8, 0) - dari; if x.o == null and not x.mogok and g.length() < n and h.angle_to(g) < .16 + 1.2 / maxf(g.length(), 4.0) and _jelas(dari - Vector3(0, 1.1, 0), x.k.position): b = x; n = g.length()
	return b
func _tambah(P: Vector3) -> void:
	var M := titik_rute(P); if M.is_empty(): return
	var d: Vector3 = M[2] - u.pemain.global_position
	var ks: bool = bintang >= 5 and U.filter(func(x): return x.khusus).size() < 2; _mobil("safari" if ks else ("sedan" if U.size() % 3 != 1 else "matic"), M[2], atan2(d.z, -d.x), ks).v = 9.0; if ks and not _khusus: _khusus = true; u.pesan("Tim khusus diturunkan!", 5)
## tempat munculnya kendaraan: di luar pandangan, rutenya ke P pendek. depan: di arah laju pemain (mobil geng yang mencegat)
func titik_rute(P: Vector3, depan := false) -> Array:
	var L: Array = u.lalu.titik2.sekitar(P, 175.0); if L.is_empty(): return []
	var h: Vector3 = -u.kamera.global_basis.z; var pd: Vector3 = u.pemain.depan()
	var M: Array = []; var dekat := INF; var uji := 0
	for c in 60:   # titik dengan rute jalan terpendek, supaya tidak memutar jauh sebelum sampai
		var t: Array = L[randi() % L.size()]; var d: Vector3 = t[2] - u.pemain.global_position; if d.length() < (95.0 if c < 40 else 75.0) or (c < 40 and d.length() < 140.0 and d.dot(h) > .3 * d.length()) or (depan and c < 40 and d.dot(pd) < .3 * d.length()): continue
		var J: PackedVector2Array = u.cerita.jalur_ke(Vector2(t[2].x, t[2].z), Vector2(P.x, P.z)); var pj := 0.0; for i in J.size() - 1: pj += J[i].distance_to(J[i + 1])
		if pj < dekat: dekat = pj; M = t
		uji += 1; if uji >= 5 or pj < d.length() * 1.35: break
	return M
var _khusus := false; var _pernah := false   # polisi sudah pernah melihat pemain sejak dilaporkan
func _mobil(j: String, A: Vector3, h: float, ks := false) -> Unit:
		var x := Unit.new(); x.khusus = ks; x.k = Kendaraan.buat(j, u.dunia.gabung, Color(.012, .013, .016) if ks else Color(.84, .85, .87)); add_child(x.k); x.k.warna_dua(Color(.03, .03, .035) if ks else Color(.10, .16, .30)); x.k.satu(false); x.k.position = Vector3(A.x, u.dunia.tinggi(A.x, A.z), A.z); x.y = x.k.position.y; x.h = h; x.k.rotation.y = h
		var b := AnimatableBody3D.new(); b.sync_to_physics = false; b.collision_layer = 4; b.collision_mask = 0; var s := CollisionShape3D.new(); s.shape = Kendaraan.kotak(j); s.position.y = s.shape.size.y / 2 + .1; b.add_child(s); x.k.add_child(b)
		var T: float = Kendaraan.TINGGI.get(j, 1.15); for i in 2:
			var m := MeshInstance3D.new(); var q := BoxMesh.new(); q.size = Vector3(.16, .11, .42) if j != "matic" else Vector3(.10, .10, .10); var w := StandardMaterial3D.new(); w.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; w.albedo_color = Color(1, .10, .06) if i else Color(.12, .35, 1); q.material = w; m.mesh = q; m.position = Vector3(-.15 if j != "matic" else -.92, T + .04 if j != "matic" else 1.02, (.24 if i else -.24) if j != "matic" else (.12 if i else -.12)); x.k.gantung.add_child(m); x.lampu.append(m)
		if j != "matic": for s_ in [1, -1]: var l := Label3D.new(); l.text = "TIM KHUSUS" if ks else "POLISI"; l.font_size = 64; l.pixel_size = .0036; l.modulate = Color(.95, .96, 1); l.outline_size = 0; l.position = Vector3(.0, .92 if ks else .62, s_ * (float(Kendaraan.LEBAR[j]) + .012)); l.rotation.y = 0.0 if s_ > 0 else PI; l.double_sided = false; x.k.gantung.add_child(l)
		else: var o := _polisi(); x.k.gantung.add_child(o); o.rotation.y = PI / 2; o.setang(j, false, 0.0); o.helm.visible = true; x.k.set_meta("sopir", o)
		x.penuh = 170.0 if ks else (100.0 if j != "matic" else 60.0); x.darah = x.penuh; x.nyawa = 200.0 if ks else 130.0; x.k.reset_physics_interpolation(); U.append(x); return x
## dua mobil melintang di jalan di depan pemain, dijaga polisi. Lewat trotoar atau putar balik.
func _pasang_blokade(P: Vector3) -> bool:
	var p: Pemain = u.pemain; if p.motor == null or p.laju < 5.0: return false
	var f := p.depan(); var C := []; for t in u.lalu.titik2.sekitar(P, 165.0): var d: Vector3 = t[2] - P; d.y = 0; var j := d.length(); if j > 95.0 and d.dot(f) > j * .8: C.append([t, j])
	if C.is_empty() or Vector2(P.x, P.z).distance_to(u.dunia.pusat) < 60.0: return false
	var t: Array = C[randi() % C.size()][0]; var c: Curve3D = u.lalu.rute[t[0]]; var a := (c.sample_baked(t[1] + 3) - c.sample_baked(t[1])).normalized(); var n := Vector3(-a.z, 0, a.x); if u.kamera.is_position_in_frustum(t[2] + Vector3(0, 1, 0)) and t[2].distance_to(P) < 120.0 and _jelas(P, t[2]): return false
	for i in [-1, 1]: var x := _mobil("sedan", t[2] + n * i * 2.9, atan2(-n.z, n.x) + .22 * i); x.blok = true; x.o = _polisi(); add_child(x.o); var B: Vector3 = t[2] + n * i * 3.2 + a * 2.4 * (1.0 if a.dot(f) > 0 else -1.0); B.y = u.dunia.tinggi_di(B.x, B.z, 1.0); x.o.global_position = B; x.o.helm.visible = false; x.o.rotation.y = atan2(P.x - B.x, P.z - B.z); x.o.main_("Diam", 1.0, 0); x.o.reset_physics_interpolation()
	u.pesan("Jalan di depan diblokade!", 4); u.radio.kabar("blokade"); return true
func _jaga(x: Unit, dt: float, P: Vector3) -> void:
	var d := x.k.position.distance_to(P); x.dekat = x.dekat or d < 45.0
	if d > 210.0: U.erase(x); _buang(x); return
	if d < 24.0 and absf(u.pemain.laju) < 3.0 or (x.dekat and d > 55.0): x.blok = false; x.jalur.clear(); return   # sudah dilewati atau berhenti: ikut mengejar
	if d < 34.0: _tembak(x, dt, P)
func _polisi(ks := false) -> Orang:
	if ks: var z := Orang.buat(Tokoh.polisi(true), u.dunia.gabung, u.lalu.acak); z.warna(Color(.02, .022, .026), Color(.02, .02, .02), Orang.KULIT[1], Color(.02, .022, .026)); z.A.active = true; z.helm.visible = true; z.helm.set_instance_shader_parameter("w_utama", Color(.02, .02, .024)); z.helm.set_instance_shader_parameter("w_dua", Color(.03, .03, .035)); return z
	var o := Orang.buat(Tokoh.polisi(false), u.dunia.gabung, u.lalu.acak); o.warna(Color(.34, .28, .18), Color(.05, .05, .05), Orang.KULIT[1], Color(.13, .11, .08)); o.A.active = true; o.helm.set_instance_shader_parameter("w_dua", Color(.85, .86, .88)); return o
func _gerak(x: Unit, dt: float, P: Vector3, d: float, kejar := true) -> void:
	var p: Pemain = u.pemain; var A := x.k.position; var diam: bool = absf(p.laju) < 2.0 or p.motor == null; x.t -= dt
	if x.mogok: x.v = 0; if kejar and d < 45.0: _turun(x)
	if x.mogok: return
	if x.oleng > 0: x.oleng -= dt; x.y = x.k.position.y; x.h = x.k.rotation.y; x.v = 0; return   # habis diseruduk
	var ke := P; var lurus := kejar and d < 42.0 and _jelas(A, P)
	if not lurus:
		if x.t <= 0 or x.jalur.is_empty(): x.t = 1.4; x.jalur = u.cerita.jalur_ke(Vector2(A.x, A.z), Vector2(P.x, P.z)); x.i = 1
		while x.i < x.jalur.size() - 1 and x.jalur[x.i].distance_to(Vector2(A.x, A.z)) < 5.5: x.i += 1
		if x.i < x.jalur.size(): ke = Vector3(x.jalur[x.i].x, 0, x.jalur[x.i].y)
	var g := ke - A; var mau := atan2(-g.z, g.x); var beda := wrapf(mau - x.h, -PI, PI); var maks: float = (x.maks if x.maks > 0 else CEPAT[bintang] * (1.0 if kejar else .85) if bintang else 9.0) * lerpf(1.0, .30, clampf(absf(beda) / 1.0, 0, 1))
	if x.maks > 0: maks = minf(maks, sqrt(maxf(0, 14.0 * (d - 5.0))))
	elif lurus and diam: maks = minf(maks, sqrt(maxf(0, 9.0 * (d - 6.0))))
	elif lurus: maks = minf(maks, absf(p.laju) + (clampf(d * .15, .5, 2.0) if bintang < 3 else maxf(2.0, d * .5)))
	x.v = move_toward(x.v, maks, dt * (10.0 if maks < x.v else 5.0)); x.h += clampf(beda * 3.0, -2.0, 2.0) * dt * clampf(x.v / 3.0, 0, 1); var f := Vector3(cos(x.h), 0, -sin(x.h)); var B := A + f * x.v * dt
	x.macet = x.macet + dt if x.v < 1.0 and d > 14.0 else 0.0
	var hit := get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(A + Vector3(0, .8, 0), A + Vector3(0, .8, 0) + f * (Kendaraan.PANJANG[x.k.jenis] + .8), 2)); if hit and lurus: x.v = minf(x.v, 1.5); x.macet += dt * 2; if A.distance_to(hit.position) < Kendaraan.PANJANG[x.k.jenis] + .7: B = A; x.v = 0
	if x.macet > 3.0: x.macet = 0; var c: Vector2 = u.cerita.jaring.get_point_position(u.cerita.jaring.get_closest_point(Vector2(A.x, A.z))); B = Vector3(c.x, A.y, c.y); x.jalur.clear()
	x.y = lerpf(x.y, u.dunia.tinggi_di(B.x, B.z, x.y + .5), minf(1, dt * 10)); x.k.position = Vector3(B.x, x.y, B.z); x.k.rotation.y = x.h; x.k.gelinding(x.v * dt, clampf(beda, -.5, .5)); x.k.ayun(dt, 0, clampf(beda * x.v, -5, 5), x.v); x.k.rem(1.0 if maks < x.v else 0.0)
	if kejar and x.v < 1.2 and d < 15.0 and diam: x.turun += dt
	else: x.turun = 0
	if x.turun > .5: _turun(x)
func _turun(x: Unit) -> void:
	if x.o: return
	var A := x.k.position; var f := Vector3(cos(x.h), 0, -sin(x.h)); x.turun = 0; x.sabar = minf(x.sabar, 0); x.o = _polisi(x.khusus); add_child(x.o); x.o.global_position = A + f.cross(Vector3.UP) * -1.5; x.o.helm.visible = x.khusus; if x.k.has_meta("sopir"): x.k.get_meta("sopir").visible = false
var letus := 0
func _petugas(x: Unit, dt: float, P: Vector3) -> bool:   # berlari ke pemain; true = sudah memegang
	for b in U: if b != x and b.o: x.o.global_position += Orang.sela(x.o.global_position, b.o.global_position, .8)
	var o := x.o; var g := P - o.global_position; var tg := absf(g.y); g.y = 0; var j := g.length(); var p: Pemain = u.pemain; var butuh := 1.35 if p.motor == null else (1.5 if p.motor.dua else float(Kendaraan.LEBAR[p.motor.jenis]) + 1.3)
	if x.sabar < 0: x.sabar += dt; o.main_("Diam", 1.0, .2); return false
	if not x.awas: x.sabar += dt; o.main_("Diam", 1.0, .2); o.rotation.y += sin(x.sabar * 2.2) * dt * 1.4   # menoleh mencari
	else: x.sabar = 0
	if (j > 34.0 or (p.motor and absf(p.laju) > 5.0) or x.sabar > 3.0) and not (x.mogok and j < 60.0): _naik_lagi(x); return false
	if not x.awas: return false
	var lihat_ := _tembak(x, dt, P, butuh + 1.2)
	if lihat_ and (x.tembak < .8 or (j < 9.0 and u.kelahi.api())): o.rotation.y = lerp_angle(o.rotation.y, atan2(g.x, g.z), 1 - exp(-dt * 9)); o.main_("x/Jongkok" if x.runduk else "Diam", 1.0, .2); return false
	o.rotation.y = lerp_angle(o.rotation.y, atan2(g.x, g.z), 1 - exp(-dt * 9)); if j <= butuh and tg < 2.0: o.main_("Diam", 1.0, .2); return absf(p.laju) < 1.6
	x.pentung -= dt; if bintang > 1 and j < butuh + .45 and tg < 2.0 and p.motor == null and x.pentung <= 0: x.pentung = randf_range(1.5, 2.2); u.kelahi.kena(6.0, o.global_position)   # yang lari kena pentung
	var a := g.normalized(); var cepat: float = LARI[bintang] + (.3 if x.khusus else 0.0); var q := o.global_position; var maju := false
	for s in [0.0, .6, -.6, 1.15, -1.15, 1.7, -1.7]:   # memutar menghindari tembok, tidak pernah menembusnya
		var b := a.rotated(Vector3.UP, s * x.sisi); var c := o.global_position; if get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(c + Vector3(0, .9, 0), c + Vector3(0, .9, 0) + b * (cepat * dt + .55), 2)): continue
		q = c + b * cepat * dt; maju = true; o.rotation.y = lerp_angle(o.rotation.y, atan2(b.x, b.z), 1 - exp(-dt * 9)); if s < 0: x.sisi = -x.sisi
		break
	if not maju: o.main_("Diam", 1.0, .2); return false
	q.y = u.dunia.tinggi_di(q.x, q.z, o.global_position.y + .5); o.global_position = q; o.lari(cepat); return false
func _tembak(x: Unit, dt: float, P: Vector3, dekat_ := 2.5) -> bool:   # tiga bintang ke atas: polisi menembak; tim khusus lebih cepat dan lebih jitu
	var o := x.o; if o == null: return false
	var g := P - o.global_position; g.y = 0; var j := g.length(); var p: Pemain = u.pemain; var ks := x.khusus; x.tembak -= dt; var lihat_: bool = bintang >= 3 and j < (32.0 if ks or x.blok else 26.0) and j > dekat_ and _jelas(o.global_position, P); o.luwes.active = j < 34.0; o.luwes.laras = ks; o.luwes.bidik = move_toward(o.luwes.bidik, 1.0 if lihat_ else 0.0, dt * 6)
	if lihat_ and not o.has_meta("pistol"): var s := Kelahi.benda("senapan" if ks else "pistol"); o.akar.add_child(s); s.position = Luwes.LARAS[1 if ks else 0]; o.set_meta("pistol", s)
	if o.has_meta("pistol"): o.get_meta("pistol").visible = o.luwes.bidik > .5
	if lihat_ and x.blok: o.rotation.y = lerp_angle(o.rotation.y, atan2(g.x, g.z), 1 - exp(-dt * 9))
	var dulu_ := x.runduk; x.runduk = lihat_ and x.tembak > .5 and u.kelahi.pukul_terakhir < 6.0 and u.kelahi.api() and U.any(func(z): return z.k.position.distance_to(o.global_position) < 3.4)   # dibalas tembak: merunduk di balik mobil di antara tembakan
	if x.runduk:
		o.tambahan(); o.main_("x/Jongkok", 1.0, .2); o.luwes.bidik = 0.0
		for z in U:   # tangan dan lutut jangan menembus badan mobil
			var L: Vector3 = z.k.to_local(o.global_position); var rapat: float = float(Kendaraan.LEBAR.get(z.k.jenis, .35)) + .75
			if absf(L.x) < float(Kendaraan.PANJANG[z.k.jenis]) + .4 and absf(L.z) < rapat: L.z = move_toward(L.z, rapat * (1.0 if L.z >= 0 else -1.0), dt * 1.6); var g_: Vector3 = z.k.to_global(L); o.global_position = Vector3(g_.x, o.global_position.y, g_.z)
	elif dulu_: o.main_("Diam", 1.0, .2)
	if lihat_ and x.tembak <= 0 and o.luwes.bidik > .9:
		x.tembak = randf_range(.55, 1.1) if ks else randf_range(1.3, 2.2); letus += 1; var a := o.global_position + Vector3(0, 1.4, 0) + g / j * .6; var kena_: bool = randf() < clampf((.70 if ks else .62) - j * .014 - absf(p.laju) * .05, .10, .6) * u.lindung.bocor(o.global_position); var b := P + Vector3(0, 1.1, 0) + (Vector3.ZERO if kena_ else Vector3(randf_range(-1, 1), randf_range(-.2, .9), randf_range(-1, 1)).normalized() * .9); u.kelahi.letusan(a, b); if kena_: u.kelahi.kena((8.0 if ks else 9.0) if p.motor == null or p.motor.dua else 4.0, a)
	return lihat_
func tertangkap() -> void:
	if _sidang: return
	_sidang = true; var b := bintang; u.radio.kabar("tangkap", 2 + b); await u.gelapkan(); u.tarikan.batal("Order batal."); u.takdir.tambah("tangkap"); var denda := maxi(mini(int(u.cerita.V.uang * .5), 20000 * b), int(u.cerita.V.uang * .08 * b / 1000.0) * 1000); var t: Array = u.dunia.D.tempat.polsek.titik.lepas; var p: Pemain = u.pemain; var bekas := p.motor; if bekas == null: for k in u.parkir: if k.has_meta("curian") and k.global_position.distance_to(p.global_position) < 40: bekas = k
	u.cerita._taruh(Vector3(t[0], t[1], t[2]), t[3])
	if bekas and is_instance_valid(bekas) and bekas.has_meta("curian"):   # kendaraan curian disita
		u.parkir.erase(bekas); u.dekat = null; bekas.queue_free()
	var sita: bool = u.cerita.V.senjata.size() > 0; u.kelahi.disita(); bersihkan(); u.nasib.sehat = maxf(u.nasib.sehat, 45); u.cerita.bayar(denda); u.cerita.ubah("jahat", -4.0 * b); u.nasib.maju(2.0 + b, "sel");
	u.pesan("Tertangkap. Denda %s, ditahan %d jam.%s" % [Layan.rp(denda), 2 + b, " Senjatamu disita." if sita else ""], 7); _sidang = false; await u.terangkan()
