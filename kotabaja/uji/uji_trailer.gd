extends "res://uji/uji_kota.gd"
## Merekam adegan trailer: kamera sinematik sendiri, tiap bingkai disimpan. -- trailer <adegan>[,adegan] <awalan gambar>
## BATAS=nama:dari:sampai,...: bingkai yang disimpan saja.   LANGKAH=n: hanya satu dari n bingkai yang digambar (pratinjau cepat).   LAMBAT di rekam(): gerak lambat n kali
var K: Camera3D; var awalan := ""; var langkah := 1; var halus := {}; var bd := RandomNumberGenerator.new()
func main_(a: Array) -> void:
	u = t.utama; awalan = a[1]; langkah = maxi(1, int(OS.get_environment("LANGKAH"))); seed(7); bd.seed = 7; u.kisah.diam = true
	u.cerita.berkas = "user://uji_trailer_%d.json" % OS.get_process_id(); u.lalu.acak.seed = 4; await t.tunggu(.4); u.cerita.bebas(); u.cerita.V.garasi = []; u.bengkel.pasang([]); u.cerita.V.uang = 200000; u.hukum.aktif = false; u.kelahi.aktif = true
	Engine.max_physics_steps_per_frame = 40; u.atur.mutu = 2; u.atur.info = false; u.terapkan(); gambar(false)
	K = Camera3D.new(); K.near = .1; K.far = 1400; K.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF; u.add_child(K)
	for b in a[0].split(","): halus = {}; print("adegan ", b, " ", Time.get_ticks_msec() / 1000); await call(b)
# ------------------------------------------------------------------ alat
## render_loop_enabled saja tidak cukup: mesin tetap menggambar selama ada tekstur yang masuk
func gambar(ya: bool) -> void: RenderingServer.render_loop_enabled = ya; RenderingServer.viewport_set_update_mode(get_viewport().get_viewport_rid(), RenderingServer.VIEWPORT_UPDATE_ALWAYS if ya else RenderingServer.VIEWPORT_UPDATE_DISABLED)
func jam(j: float, c := "cerah") -> void: u.cuaca.paksa(c, 90); u.nasib.jam = j; u.nasib.beku = true; u.nasib.segar(true); u.atur.malam = j > 18.4 or j < 5.6; u.suasana_(Nasib.gelap_di(j), j)
func T(o: Node3D) -> Vector3: return o.get_global_transform_interpolated().origin
func tegak() -> bool: var v := get_viewport().get_visible_rect().size; return v.y > v.x
func lihat(dari: Vector3, ke: Vector3, fov := 50.0, miring := 0.0) -> void: var v := get_viewport().get_visible_rect().size; K.fov = fov if v.x > v.y else minf(fov * 1.45, 88.0); K.look_at_from_position(dari, ke); K.rotate_object_local(Vector3.FORWARD, miring)
func lentur(n: String, v: Vector3, k := .12) -> Vector3: halus[n] = (halus[n] as Vector3).lerp(v, k) if halus.has(n) else v; return halus[n]
## kam(t) menaruh kamera sebelum menggambar, tiap(t) dipanggil setiap langkah fisika (60 per detik)
func rekam(n: String, lama: float, kam: Callable, tiap := Callable(), hud := false, lambat := 1) -> void:
	K.current = true; u.kontrol.get_parent().visible = hud; u._lap.visible = hud; u.kontrol.set_process(hud); var maju := 2; var banyak := int(lama * 30); var f := 0.0; var dari := 0; var sampai := 99999
	for z in OS.get_environment("BATAS").split(","): var q := z.split(":"); if q.size() == 3 and n.begins_with(q[0]) and (n == q[0] or q[0] == "gaya"): dari = int(q[1]); sampai = int(q[2])
	if lambat > 1: maju = 1
	for i in banyak:
		for j in maju:
			if tiap.is_valid(): tiap.call(f / 60.0)
			f += 1; await get_tree().physics_frame
		kam.call(f / 60.0)
		if i % langkah or i < dari: continue
		if i >= sampai: break
		gambar(true); await RenderingServer.frame_post_draw; gambar(false)
		get_viewport().get_texture().get_image().save_jpg("%s_%s_%04d.jpg" % [awalan, n, i], .94)
	u.kontrol.get_parent().visible = true; u._lap.visible = true; u.kontrol.set_process(true); u.kamera.current = true; print("rekam ", n, " ", banyak, " ", Time.get_ticks_msec() / 1000)
func rute(n: String) -> Curve3D:
	for i in u.dunia.D.rute.size(): if u.dunia.D.rute[i].n == n: return u.lalu.rute[i]
	return null
func punya(j: String, w: Color, w2 := Color(.03, .03, .03), mod := {}) -> Kendaraan:
	var p: Pemain = u.pemain; var m := Kendaraan.buat(j, u.dunia.gabung, w); u.add_child(m); m.warna_dua(w2); m.global_position = p.global_position + Vector3(1.2 if m.dua else 3.0, 0, 0); m.set_meta("milik", true); m.keras(true); u.parkir.append(m)
	if mod.size(): m.mod = mod; m.pasang_mod(mod)
	await _naiki(m); return m
func di_jalan(c: Curve3D, s: float, laju: float) -> void:   # kendaraan pemain ditaruh di lajurnya
	var p: Pemain = u.pemain; var A := c.sample_baked(s); var B := c.sample_baked(s + 3); u.dunia.siapkan(Vector2(A.x, A.z), 640.0); p.global_position = Vector3(A.x, u.dunia.tinggi_di(A.x, A.z, 1.0) + .05, A.z); p.y = p.global_position.y; p.arah = atan2(-(B.z - A.z), B.x - A.x); p.laju = laju; p.reset_physics_interpolation(); u.yaw = p.arah - PI / 2; u._yaw = u.yaw; u.urus_parkir(Vector2(A.x, A.z), 99)
func setir(c: Curve3D, laju: float, geser := 0.0) -> void:
	var p: Pemain = u.pemain; var s := c.get_closest_offset(Vector3(p.global_position.x, 0, p.global_position.z)); var A := c.sample_baked(s + 7.0 + p.laju * .45); var B := c.sample_baked(s + 8.0 + p.laju * .45); var n := (B - A).cross(Vector3.UP).normalized(); var d := A + n * geser - p.global_position
	p.masukan = Vector2(clampf(-wrapf(atan2(-d.z, d.x) - p.arah, -PI, PI) * 2.6, -1, 1), 0); p.gas = 1.0 if p.laju < laju else 0.0; p.rem_ = 0.0; u.nasib.sehat = 100; u.hukum.pegang = 0
func kosong(P: Vector3, r := 40.0) -> void: for x in u.pejalan.O: if x.o.position.distance_to(P) < r: x.o.position += Vector3(0, -80, 0); x.pinjam = true
func dep() -> Vector3: return u.pemain.depan()
func kan() -> Vector3: return u.pemain.depan().cross(Vector3.UP)
func stop_() -> void: var p: Pemain = u.pemain; p.gas = 0; p.laju = 0; p.masukan = Vector2.ZERO
func lepas() -> void:
	var p: Pemain = u.pemain; stop_(); if p.motor == null: return
	var m: Kendaraan = p.turun(); for i in 60: await t.tunggu(.1); if p.urusan == "" and p.motor == null: break
	var k := m if m else null; if k: u.parkir.erase(k); k.queue_free()
# ------------------------------------------------------------------ pagi, kota dan kerja
func udara() -> void:   # fajar di atas masjid agung dan pusat kota
	jam(6.5); u.lalu.atur(30); u.pindah(Vector3(980, 0, 525), 0); u.dunia.siapkan(Vector2(1000, 560), 700.0); await t.tunggu(1.5)
	await rekam("udara", 4.5, func(w: float) -> void: var q := smoothstep(-1.0, 6.0, w); lihat(Vector3(1014 + 12 * q, 16.5 + 8 * q, 533 + 8 * q), Vector3(1066, 17 - q, 616), 50))
func motor_pagi() -> void:   # pemain naik bebek di jalan raya
	jam(16.8); u.lalu.atur(16); u.pindah(Vector3(112, 0, -5.4), 0); await t.tunggu(.5); await punya("bebek", Color(.10, .22, .16)); var c := rute("ST0"); var s := c.get_closest_offset(Vector3(150, 0, 20)); di_jalan(c, s, 11.0); for i in 60: setir(c, 12.0); await get_tree().physics_frame
	var p: Pemain = u.pemain
	await rekam("motor", 4.5, func(w: float) -> void: var P := T(p); lihat(P + dep() * (4.6 - w * .5) - kan() * (2.6 - w * .9) + Vector3(0, .75 + w * .1, 0), lentur("a", P + Vector3(0, 1.05, 0) - Vector3.ZERO, 1.0), 48), func(_w): setir(c, 12.0)); await lepas()
func ojek() -> void:   # mengantar penumpang lewat masjid
	jam(8.5); u.lalu.atur(16); u.pindah(Vector3(900, 0, 470), 0); await t.tunggu(.5); var m := await punya("matic", Color(.62, .06, .05)); var b := Orang.buat(Orang.warga("wanita1"), u.dunia.gabung, bd); m.gantung.add_child(b); Cerita.dudukkan(b, m, true); b.helm.visible = true
	var c := rute("ST0"); di_jalan(c, c.get_closest_offset(Vector3(900, 0, 470)), 10.0); for i in 60: setir(c, 11.0); await get_tree().physics_frame
	var p: Pemain = u.pemain
	await rekam("ojek", 4.0, func(w: float) -> void: var P := T(p); lihat(P + dep() * (1.8 - w * 1.2) + kan() * -4.2 + Vector3(0, 1.0, 0), P + Vector3(0, 1.1, 0) + dep() * .2, 46), func(_w): setir(c, 11.0)); await lepas()
func pabrik() -> void:   # pabrik baja waktu senja
	jam(18.25); u.lalu.atur(20); u.pindah(Vector3(-1473, 0, -560), 0); u.dunia.siapkan(Vector2(-1473, -640), 700.0); await t.tunggu(1.5)
	await rekam("pabrik", 4.0, func(w: float) -> void: lihat(Vector3(-1640 + w * 9, 13 + w, -500 - w * 4), Vector3(-1420, 33, -658), 30))
func laut() -> void:   # speedboat sore di Anyer
	jam(17.3); u.lalu.atur(0); var L: Laut = u.laut; u.dunia.siapkan(Vector2(-6640, 2600), 500.0); var k: Laut.Kapal = L.K[1]; var p: Pemain = u.pemain; k.g.position = Vector3(-6660, Laut.AIR, 2760); k.arah = PI / 2 - .25; k.sewa = u.nasib.total(); p.taruh(k.g.position, 0); L.naiki(k); u.kontrol.set_process(false); k.laju = float(Laut.SIFAT[k.j][0]) * .9; p.gas = 1; await t.tunggu(1.5)
	await rekam("laut", 4.5, func(w: float) -> void: var P: Vector3 = T(k.g); var d := Vector3(cos(k.arah), 0, -sin(k.arah)); var n := d.cross(Vector3.UP); lihat(P + d * (7.5 - w * 2.6) - n * (4.5 + w * .8) + Vector3(0, 1.3, 0), P + Vector3(0, .9, 0), 52, sin(w * 2.0) * .02), func(w: float): p.gas = 1; p.masukan.x = .35 * sin(w * 1.6)); p.gas = 0; p.masukan = Vector2.ZERO; L._lepas()
func gaya_() -> void:   # satu tempat, banyak tokoh: dipotong mengikuti ketukan
	jam(9.0); u.lalu.atur(12); u.pindah(Vector3(30, 0, -36), 0); await t.tunggu(.8); kosong(u.pemain.global_position, 14.0); var p: Pemain = u.pemain; var P := p.global_position; u.pemain.hadap = .5
	var R := [{"dasar": 0, "rambut": "undercut", "baju": "flanel", "w": 2, "mata": "hitam"}, {"dasar": 2, "rambut": "ekor", "baju": "kaos", "w": 3, "celana": 1}, {"dasar": 1, "rambut": "cepak", "baju": "batik", "jenggot": "penuh", "badan": {"gemuk": .9}}, {"dasar": 2, "topi": "kerudung", "baju": "flanel", "w": 1}, {"dasar": 0, "rambut": "asli", "topi": "snap", "masker": "kain", "baju": "kaos", "w": 4, "badan": {"otot": .9}}, {"dasar": 1, "rambut": "asli", "mata": "hitam", "baju": "kaos", "w": 1, "cat": 2}]
	for i in R.size():
		var g: Dictionary = Gaya.AWAL.duplicate(true); g.merge(R[i], true); u.cerita.V.gaya = g; u.gaya.pakai(); p.taruh(P, .5 - PI / 2); var a: float = .5 + [-.5, .45, -.2, .6, -.6, .2][i]; var toleh := func(_w: float) -> void: u.yaw = a + PI; u._yaw = u.yaw; u.pitch = -.16
		toleh.call(0.0); await t.tunggu(.6)
		await rekam("gaya%d" % i, .9, func(w: float) -> void: var d := Vector3(sin(a), 0, cos(a)); lihat(P + d * (1.75 - w * .3) + Vector3(0, 1.5, 0), P + Vector3(0, 1.36, 0), 42), toleh)
	u.cerita.V.gaya = Gaya.AWAL.duplicate(true); u.gaya.pakai()
# ------------------------------------------------------------------ malam, mobil dan balapan
func mobil_() -> void:   # deretan mobil dengan neon
	jam(20.5); u.cuaca.basah = 1.0; u.lalu.atur(0); u.pindah(Vector3(30, 0, -44), 0); await t.tunggu(1.0); u.pemain.visible = false; kosong(Vector3(28, 0, -30), 30.0); var W := {"sedan": [Color(.03, .12, .42), 1], "balap": [Color(.92, .55, .02), 2], "bullet": [Color(.36, .02, .025), 3], "safari": [Color(.17, .23, .12), 4]}; var x := 0.0
	for j in W: var k := Kendaraan.buat(j, u.dunia.gabung, W[j][0]); u.add_child(k); k.satu(false); k.position = Vector3(20 + x, u.dunia.tinggi(20 + x, -30), -30); k.rotation.y = -1.25; k.mod = {"neon": W[j][1]}; k.pasang_mod(k.mod); k.lampu(true) if k.has_method("lampu") else null; x += 4.2
	await rekam("mobil", 4.0, func(w: float) -> void: var X := 20.5 + w * 2.9; lihat(Vector3(X, u.dunia.tinggi(X, -23.5) + .75, -23.6), Vector3(X + 2.4, .75, -30), 46)); u.pemain.visible = true
func balapan() -> void:   # balapan liar malam
	jam(22.0); u.lalu.atur(0); u.tabrakan.bisa_lempar = false; u.pindah(Vector3(112, 0, -5.4), 0); await t.tunggu(.5); await punya("sport", Color(.75, .04, .03), Color(.03, .03, .03), {"neon": 2}); var p: Pemain = u.pemain; var c := rute("ST0"); var s := c.get_closest_offset(Vector3(60, 0, -30)); di_jalan(c, s, 20.0)
	var s0 := [s]; var L := []
	for i in 3:
		var m := Kendaraan.buat(["sport", "matic", "sport"][i], u.dunia.gabung, [Color(.05, .2, .7), Color(.8, .7, .1), Color(.1, .5, .15)][i]); u.add_child(m); m.satu(false); var o := Orang.buat(Orang.warga(["rp_pria1", "rp_pria2", "bapak"][i]), u.dunia.gabung, bd, true); m.gantung.add_child(o); o.rotation.y = PI / 2; o.setang(m.jenis, false, 0.0); L.append([m, [-2.6, -6.5, -9.5][i], [-1.9, 1.5, -1.0][i], [1.3, .5, .9][i]])
		if m.has_method("keras"): m.keras(false)
	var gerak := func(w: float) -> void:
		setir(c, 20.5)
		var s1 := c.get_closest_offset(Vector3(p.global_position.x, 0, p.global_position.z)); s0[0] = lerpf(s0[0], s1, .25)
		for x in L: var q: float = s0[0] + x[1] + x[3] * sin(w * .9 + x[2]); var A := c.sample_baked(q); var B := c.sample_baked(q + 1.5); var d := (B - A).normalized(); var n := d.cross(Vector3.UP); var g: float = x[2] + .3 * sin(w * 1.7 + x[2]); var m: Kendaraan = x[0]; m.position = Vector3(A.x, 0, A.z) + n * g; m.position.y = u.dunia.tinggi_di(m.position.x, m.position.z, p.y + .5); m.rotation.y = atan2(-d.z, d.x); m.miring.rotation.x = .12 * cos(w * 1.7 + x[2]); m.gelinding(p.laju / 60.0, 0)
	for i in 50: gerak.call(i / 60.0); await get_tree().physics_frame
	await rekam("balap", 4.5, func(w: float) -> void: var P := T(p); lihat(P + dep() * (6.5 - w * 1.0) + kan() * (1.6 - w * .9) + Vector3(0, .6 + w * .12, 0), lentur("b", P + Vector3(0, .9, 0) - dep() * 2.0, 1.0), 56, .05), gerak)
	for x in L: x[0].queue_free()
	await lepas(); u.tabrakan.bisa_lempar = true
func badai() -> void:   # hujan badai, payung
	jam(20.0, "badai"); u.lalu.atur(18); u.cerita.V.payung = 1; var c := rute("ST0"); u.pindah(Vector3(118, 0, 6.5), -.62); u.dunia.siapkan(Vector2(118, 0), 500.0); await t.tunggu(1.5); var p: Pemain = u.pemain; u.set_process(false); var d := Vector3(cos(-.62), 0, -sin(-.62))
	await rekam("badai", 4.5, func(w: float) -> void: var P := T(p); lihat(P + d * (4.2 - w * .2) + Vector3(.5, 1.0, .9), P + Vector3(0, 1.35, 0), 48); u.kamera.global_transform = K.global_transform, func(_w): u.yaw = -.62 - PI / 2; u.pemain.masukan = Vector2(0, -.55)); u.set_process(true); stop_()
# ------------------------------------------------------------------ polisi
## mobil polisi dijalankan di lajur, j meter di belakang pemain dan g meter ke samping
func iring(L: Array, c: Curve3D, w: float) -> void:
	var s0 := c.get_closest_offset(Vector3(u.pemain.global_position.x, 0, u.pemain.global_position.z))
	for i in L.size():
		var x: Array = L[i]; x[3] = lerpf(x[3], s0, .2); var s: float = x[3] - x[1] + .9 * sin(w * 1.1 + i * 2.0); var A := c.sample_baked(s); var B := c.sample_baked(s + 2.0); var d := (B - A).normalized(); var g: float = x[2] + .5 * sin(w * 1.5 + i * 1.7); var k: Kendaraan = x[0].k
		k.position = Vector3(A.x, 0, A.z) + d.cross(Vector3.UP) * g; k.position.y = u.dunia.tinggi_di(k.position.x, k.position.z, u.pemain.y + .5); k.rotation.y = atan2(-d.z, d.x) - .05 * cos(w * 1.5 + i * 1.7); k.gelinding(u.pemain.laju / 60.0, 0)
func kejar() -> void:   # tiga bintang: dikejar tiga mobil polisi
	var H: Hukum = u.hukum; jam(18.3); u.lalu.atur(0); u.tabrakan.bisa_lempar = false; u.pindah(Vector3(112, 0, -5.4), 0); await t.tunggu(.5); await punya("sedan", Color(.03, .12, .42)); var c := rute("ST0"); di_jalan(c, c.get_closest_offset(Vector3(150, 0, 20)), 17.0); var p: Pemain = u.pemain; H.aktif = true; H.bersihkan(); H.bintang = 3; H.set_physics_process(false); var L := []
	for i in 3: var x: Hukum.Unit = H._mobil("sedan", p.global_position - dep() * (9.0 + 6.0 * i), p.arah); L.append([x, [6.6, 8.4, 13.5][i], [-2.1, 1.9, -.4][i], c.get_closest_offset(p.global_position)]); lampu_sirine(x.k)
	var gerak := func(w: float) -> void: setir(c, 18.0); iring(L, c, w); H.lihat = 0
	for i in 40: gerak.call(0.0); await get_tree().physics_frame
	await rekam("kejar", 5.0, func(w: float) -> void: kedip(L, w); var P := T(p); lihat(P + dep() * (6.4 - w * .5) - kan() * (2.4 - w * .9) + Vector3(0, .95 + w * .2, 0), P + Vector3(0, .75, 0) - dep() * 3.0, 58, -.04), gerak)
	L[0][1] = 2.5; L[0][2] = -2.9; L[1][1] = 14.0; L[2][1] = 20.0; for i in 40: gerak.call(0.0); await get_tree().physics_frame
	await rekam("kejar_hud", 3.0, func(w: float) -> void: kedip(L, w); K.fov = u.kamera.fov; K.global_transform = u.kamera.get_global_transform_interpolated(), gerak, true)
func lampu_sirine(k: Kendaraan) -> void:
	for i in 2: var o := OmniLight3D.new(); o.light_color = Color(1, .06, .04) if i else Color(.08, .22, 1); o.light_energy = 0.0; o.omni_range = 9.0; o.position = Vector3(-.2, 2.1, .8 if i else -.8); k.add_child(o); o.name = "sir%d" % i
func kedip(L: Array, w: float) -> void:
	for n in L.size():
		var k: Kendaraan = L[n][0].k if L[n] is Array else L[n].k
		for i in 2: k.get_node("sir%d" % i).light_energy = 7.0 if int(w * 6.0 + i + n) % 2 == 0 else 0.0
func sampul_() -> void:   # adegan sampul yang bergerak pelan, lampu sirine berkedip
	hanya = ["-"]; foto = ""; await sampul(); var C: Vector3 = u.kamera.global_position; var b: Vector3 = -u.kamera.global_basis.z; var L: Array = u.hukum.find_children("*", "OmniLight3D", true, false).filter(func(x): return x.omni_range == 11.0); print("lampu ", L.size())
	await rekam("sampul", 6.0, func(w: float) -> void: lihat(C - b * (.9 - w * .15) + Vector3(0, .15 - w * .02, 0), C + b * 7.0 + Vector3(0, .1, 0), 44); for i in L.size(): L[i].light_energy = 9.0 if int(w * 5.0 + i) % 2 == 0 else .6)
func blokade_() -> void:   # bintang empat: dua mobil menutup jalan
	var H: Hukum = u.hukum; jam(18.4); u.lalu.atur(0); u.pindah(Vector3(112, 0, -5.4), 0); await t.tunggu(.5); await punya("bullet", Color(.36, .02, .025)); var c := rute("ST0"); var s := c.get_closest_offset(Vector3(150, 0, 20)); di_jalan(c, s, 17.0); var p: Pemain = u.pemain; H.aktif = true; H.bersihkan(); H.bintang = 4; H._blokade = 1e6; H._isi = 1e6
	var X := []; var B := c.sample_baked(s + 66.0); var a := (c.sample_baked(s + 69.0) - B).normalized(); var n := Vector3(-a.z, 0, a.x)
	for i in [-1, 1]:
		var x: Hukum.Unit = H._mobil("sedan", B + n * i * 2.7, atan2(-n.z, n.x) + .22 * i); x.blok = true; x.o = H._polisi(); H.add_child(x.o); var q: Vector3 = B + n * i * 1.35 + a * 2.2; q.y = u.dunia.tinggi_di(q.x, q.z, 1.0); x.o.global_position = q; x.o.helm.visible = false; x.o.rotation.y = atan2(-a.x, -a.z); x.o.main_("Diam", 1.0, 0); x.o.reset_physics_interpolation(); lampu_sirine(x.k); X.append(x)
	await rekam("blokade", 3.6, func(w: float) -> void: kedip(X, w); var C := B + (a * (7.9 - w * .3) - n * (.35 - w * .1) if tegak() else a * (5.2 - w * .3) - n * (.9 - w * .25)); C.y = u.dunia.tinggi_di(C.x, C.z, 1.0) + 1.5; lihat(C, B - a * 16.0 + Vector3(0, 1.0, 0), 50), func(_w): setir(c, 18.0); H.lihat = 0); H.bersihkan(); await lepas(); H.aktif = false
func heli_() -> void:   # bintang lima, malam: lampu sorot helikopter
	var H: Heli = u.heli; var p: Pemain = u.pemain; jam(21.0); u.cuaca.basah = .8; u.lalu.atur(0); u.pindah(Vector3(112, 0, -5.4), -.62); await t.tunggu(.6); u.hukum.aktif = true; u.hukum.bintang = 5; u.hukum._isi = 1e6; u.hukum._blokade = 1e6; H._tunda = .1; H._muter = 0; u.kelahi.aktif = false; await t.tunggu(.6)
	u.hukum.U.map(func(x): u.hukum._buang(x)); u.hukum.U.clear(); var d := Vector3(cos(-.62), 0, -sin(-.62)); H.g.position = p.global_position - d * 45.0 + Vector3(0, 30, 12); H.g.reset_physics_interpolation(); H._cari = 0
	for i in 50: u.yaw = -.62 - PI / 2; p.masukan = Vector2(0, -1); p.lari = true; u.nasib.sehat = 100; await t.tunggu(.06); if H.tampak and H.g.position.distance_to(p.global_position) < 42: break
	H.g.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF; var n := d.cross(Vector3.UP)
	var kam := func(w: float) -> void:
		var P := T(p); H.g.position = P - d * (17.0 - w * 1.2) + n * (-3.5 + w * 1.1) + Vector3(0, 11.5 + .4 * sin(w * 2.0), 0); H.v = Vector3.ZERO; H.lihat_ = P; lihat(P + d * (4.8 - w * .15) + n * 1.2 + Vector3(0, .5, 0), P - d * 3.0 + Vector3(0, 3.1, 0), 66)
	var lr := func(_w): u.yaw = -.62 - PI / 2; p.masukan = Vector2(0, -1); p.lari = true; u.nasib.sehat = 100; u.hukum.lihat = 0
	await rekam("heli", 4.0, kam, lr)
	p.lari = false; stop_(); u.hukum.bersihkan(); u.hukum.aktif = false; H.buang(); u.kelahi.aktif = true
func tembak() -> void:   # berlindung di balik mobil, lalu menembak; polisi membalas
	var D: Kelahi = u.kelahi; var p: Pemain = u.pemain; var H: Hukum = u.hukum; jam(18.35); u.lalu.atur(0); u.pindah(Vector3(112, 0, -5.4), 0); await t.tunggu(.8); kosong(p.global_position, 60.0); var d := Vector3(cos(-.62), 0, -sin(-.62)); var P := p.global_position; D.beri("smg", 200); D.pakai = "smg"; D._pasang(); D.aktif = true
	var s := Kendaraan.buat("sedan", u.dunia.gabung, Color(.5, .08, .06)); u.add_child(s); s.keras(true); s.global_position = P + d * 1.95; s.rotation.y = -.62 + PI / 2; s.reset_physics_interpolation(); p.taruh(P + d * .5, atan2(d.x, d.z)); u.yaw = -.62 - PI / 2; u._yaw = u.yaw; u.pitch = -.1; u._diam_kamera = -99; await t.tunggu(.8)
	H.aktif = true; H.bintang = 3; H._isi = 1e6; H._blokade = 1e6; var n := d.cross(Vector3.UP); var X := []
	for i in 2: var A := P + d * (13.0 + i * 3.5) + n * (-3.2 + 4.2 * i); var x: Hukum.Unit = H._mobil("sedan", A, -.62 + 1.2 - i * 2.3); x.blok = true; x.o = H._polisi(); H.add_child(x.o); x.o.global_position = A + d * 1.9; x.o.main_("Diam", 1.0, 0); lampu_sirine(x.k); X.append(x)
	print("lindung ", u.lindung.calon.size()); u.tekan("lindung"); await t.tunggu(.8); print("aktif ", u.lindung.aktif)
	var tiap := func(w: float) -> void:
		u.nasib.sehat = 100; H.lihat = 0; H.pegang = 0
		if fmod(w, 1.6) > .7: u.kontrol.jari[7] = "pukul"
		else: u.kontrol.jari.erase(7)
	print("peluru ", D.peluru("smg")); await rekam("tembak", 5.0, func(w: float) -> void: var Q := T(p); lihat(Q + (n * 1.05 - d * (2.7 - w * .1) if tegak() else n * (2.9 - w * .1) - d * 1.0) + Vector3(0, 1.62, 0), Q + d * 2.6 + Vector3(0, 1.18, 0) - n * (-.15 if tegak() else .4), 54); kedip(X, w), tiap); u.kontrol.jari.erase(7); print("peluru ", D.peluru("smg"))
	H.bersihkan(); H.aktif = false; u.lindung.lepas(); s.queue_free(); D.pakai = ""; D._pasang(); D.bubar()
func tabrak() -> void:   # motor menabrak mobil, pengendaranya terpental; gerak lambat
	var p: Pemain = u.pemain; jam(16.6); u.lalu.atur(6); u.hukum.aktif = false; u.tabrakan.bisa_lempar = true; u.pindah(Vector3(112, 0, -5.4), 0); await t.tunggu(.3); await punya("sport", Color(.75, .04, .03)); u.kontrol.set_process(false)
	var x: Array = await _jajar("sedan", 22.0, 17.0); var q = x[0]; var d: Vector3 = x[1]; var n: Vector3 = x[2]; var Z: Vector3 = q.k.position; var ke := func(w: float): p.gas = 1.0; if w < 1.1 and p.motor: p.laju = 17.0
	for i in 20: ke.call(0.0); await get_tree().physics_frame
	var kam := func(w: float) -> void:
		var J: Array = u.tabrakan.J; var B: Vector3 = J[0].l.P[0] if J.size() else (T(p) + Vector3(0, 1.1, 0)); var m: Vector3 = lentur("b", B.lerp(Z + Vector3(0, .8, 0), .35 if J.is_empty() else .15), .16); lihat(m + n * (6.0 - w * .25) + d * (1.6 - w * .2) + Vector3(0, .5, 0), m, 54)
	await rekam("tabrak", 6.0, kam, ke, false, 2); p.gas = 0
func tawur() -> void:   # dua geng bentrok di jalan
	var N: Geng = u.geng; var V: Dictionary = u.cerita.V; u.lalu.atur(0); u.hukum.aktif = true; _geng_siap("tungku"); jam(21.2); var h: int = u.nasib.hari; V.geng_rencana = {"hari": h, "w": "antasari"}; var P: Vector3 = N.P_.antasari; u.pindah(P + Vector3(26, 0, 6), PI / 2); u.dunia.siapkan(Vector2(P.x, P.z), 400.0); await t.tunggu(.6)
	if N.T.is_empty(): N.mulai_tawuran({"w": "antasari", "serang": "tungku", "jaga": "jangkar"})
	P = N.T.P; var a: Vector3 = N.T.arah; var k := a.cross(Vector3.UP); u.pemain.taruh(P + k * 16.0, 0); u.pemain.visible = false; await t.tunggu(.6)
	var Y := Vector3(0, u.dunia.tinggi(P.x, P.z), 0); P.y = 0; P += Y; var sm := func(_w): u.nasib.sehat = 100; u.hukum.bintang = 0
	for i in [-1, 1]: var o := OmniLight3D.new(); o.light_color = Color(1, .84, .62); o.light_energy = 2.6; o.omni_range = 15.0; u.add_child(o); o.global_position = P + k * 3.5 + a * 4.5 * i + Vector3(0, 4.5, 0)
	await rekam("geng_hadap", 2.2, func(w: float) -> void: lihat(P + a * 12.5 + k * (1.5 - w * .7) + Vector3(0, 1.75, 0), P - a * 8.0 + Vector3(0, .9, 0), 42), sm); N.T.t = 8.0
	var kam := func(w: float) -> void:
		var M := Vector3.ZERO; var F := N.anggota()
		for f in F: M += f.o.global_position
		M = M / maxf(1, F.size()) if F.size() else P
		var m_: Vector3 = lentur("m", M + Vector3(0, 1.0, 0), .05); lihat(m_ + k * (5.4 - w * .15) + a * (2.0 - w * .5) + Vector3(0, .25, 0), m_, 31)
	await rekam("tawuran", 8.0, kam, sm); u.pemain.visible = true
func dijemput_() -> void:   # dikejar polisi, mobil geng datang menyeruduk
	var H: Hukum = u.hukum; var N: Geng = u.geng; _geng_siap("jangkar"); jam(18.4); u.lalu.atur(0); u.pindah(Vector3(112, 0, -5.4), 0); await t.tunggu(.5); await punya("balap", Color(.92, .55, .02)); var c := rute("ST0"); di_jalan(c, c.get_closest_offset(Vector3(150, 0, 20)), 15.0); var p: Pemain = u.pemain; H.aktif = true; H.bersihkan(); H.bintang = 3; H._isi = 1e6; H._blokade = 1e6
	H.set_physics_process(false); N.set_physics_process(false); var s0 := [c.get_closest_offset(p.global_position)]; var x: Hukum.Unit = H._mobil("sedan", p.global_position, p.arah); lampu_sirine(x.k); var m: Hukum.Unit = N.buat_mobil("jangkar", p.global_position, p.arah); var v := {"y": 0.0, "g": .3, "j": 9.0}
	var taruh_ := func(k: Kendaraan, q: float, g: float, yw: float) -> void:
		var A := c.sample_baked(q); var B := c.sample_baked(q + 2.0); var e := (B - A).normalized(); k.position = Vector3(A.x, 0, A.z) + e.cross(Vector3.UP) * g; k.position.y = u.dunia.tinggi_di(k.position.x, k.position.z, p.y + .5); k.rotation.y = atan2(-e.z, e.x) + yw; k.gelinding(15.0 / 60.0, 0)
	var gerak := func(w: float) -> void:
		setir(c, 15.0); H.lihat = 0; s0[0] = lerpf(s0[0], c.get_closest_offset(Vector3(p.global_position.x, 0, p.global_position.z)), .25)
		if w > 1.5: var z := w - 1.5; v.y = 1.9 * (1.0 - exp(-z * 2.2)); v.g = .3 + 2.6 * (1.0 - exp(-z * 1.8)); v.j = 9.0 - 2.2 * (1.0 - exp(-z * 6.0)) + 7.0 * z * z   # diseruduk: melintir dan tertinggal
		taruh_.call(x.k, s0[0] - v.j, v.g, v.y); taruh_.call(m.k, s0[0] - (9.0 + 4.9 + 11.0 * pow(maxf(0.0, 1.0 - w / 1.5), 1.3)) - .4 + 3.0 * maxf(0.0, w - 1.6), -.5 - .9 * smoothstep(1.5, 2.6, w), .05 * sin(w * 9.0) * float(w > 1.5))
	for i in 40: gerak.call(0.0); await get_tree().physics_frame
	await rekam("seruduk", 4.0, func(w: float) -> void: kedip([x], w); var P := T(p); var Q := P - dep() * 10.5; lihat(Q + dep() * (7.4 - w * .2) - kan() * (3.6 - w * .5) + Vector3(0, 1.1, 0), Q - dep() * 2.0 + Vector3(0, .7, 0), 58), gerak)
