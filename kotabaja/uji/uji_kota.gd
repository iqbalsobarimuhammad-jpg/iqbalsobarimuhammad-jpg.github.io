extends Node
## Uji kehidupan kota dengan ketukan jari sungguhan: peta penuh, Tarikan, angkot, kereta, tidur, makan, kejahatan. -- ujikota <bagian>[,bagian] [waktu] [hukum] [foto=awalan]
var t: Node; var u: Node; var foto := ""; var hanya := []
func main_(a: Array) -> void:
	u = t.utama; print("mulai ", Time.get_ticks_msec())
	for x in a:
		if x.begins_with("foto="): foto = x.substr(5)
		elif x.begins_with("hanya="): hanya = Array(x.substr(6).split(","))
	u.cerita.berkas = "user://uji_kota_%d.json" % OS.get_process_id(); for e in ["", ".bak"]: if FileAccess.file_exists(u.cerita.berkas + e): DirAccess.remove_absolute(u.cerita.berkas + e)
	u.lalu.acak.seed = 4; await t.tunggu(.4); u.cerita.bebas(); if not ["hukum", "bengkel", "narik", "kejadian", "kejadian2"].any(func(x): return x in a[0].split(",")): u.cerita.V.garasi = []; u.bengkel.pasang([])
	u.cerita.V.uang = 200000   # selain bagian itu: tanpa motor Bapak, memakai motor parkiran
	if OS.get_environment("TUBUH") != "": var d := OS.get_environment("TUBUH").split(","); u.gaya.atur("dasar", int(d[0])); if d.size() > 1: u.gaya.atur("rambut", d[1]); u.gaya.atur("topi", d[2])
	if foto != "": Engine.max_physics_steps_per_frame = 40; u.atur.mutu = 2; u.atur.info = false; u.terapkan(); RenderingServer.render_loop_enabled = false
	print("siap ", Time.get_ticks_msec()); for b in a[0].split(","): await call(b)
func ketuk(p: Vector2) -> void: var w := get_window().get_screen_transform(); for x in [true, false]: await t.jari(0, w * p, x)
func tb(b: Button) -> void: await ketuk(b.get_global_rect().get_center())
func tk(n: String) -> void: await ketuk(u.kontrol.tombol[n][0])
func jepret(n: String) -> void:
	if foto != "": print("foto? ", n, " ", Time.get_ticks_msec() / 1000)
	if foto == "" or (hanya.size() and n not in hanya): return
	RenderingServer.render_loop_enabled = true; for i in 2: await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(foto + "_" + n + ".png"); print("foto ", n); hanya.erase(n); if hanya.is_empty() and " hanya=" in " ".join(OS.get_cmdline_user_args()): get_tree().quit()
	RenderingServer.render_loop_enabled = false
func terang() -> void: for i in 240: await get_tree().physics_frame; if u.tirai.color.a < .02 and not u.angkutan._sibuk: return
func cari(n: String) -> Button: return u.peta.baris.get_node_or_null(n)
func di(n: String, k := "masuk") -> Vector3: var x: Array = u.dunia.D.tempat[n].titik[k]; u.pindah(Vector3(x[0], x[1], x[2]), x[3]); return Vector3(x[0], x[1], x[2])
func peta() -> void:
	di("rumah"); await t.tunggu(.4); await jepret("hud"); await ketuk(u.kontrol.kotak_peta.position + Vector2(75, 75)); await t.tunggu(.3); t.cek("ketuk peta bulat membuka peta penuh", u.peta.visible and not u.kontrol.visible); await jepret("peta1")
	var P: PetaBesar = u.peta; var a := P.pusat; var w := get_window().get_screen_transform(); await t.jari(0, w * Vector2(640, 300), true); await t.geser(0, w * Vector2(500, 300), Vector2(-140, 0)); await t.jari(0, w * Vector2(500, 300), false); t.cek("geser peta", P.pusat.x > a.x + 150 and P.pilih == null, P.pusat - a)
	var k0 := P.skala; await t.jari(0, w * Vector2(560, 300), true); await t.jari(1, w * Vector2(700, 300), true); await t.geser(1, w * Vector2(900, 300), Vector2(200, 0)); await t.jari(1, w * Vector2(900, 300), false); await t.jari(0, w * Vector2(560, 300), false); t.cek("cubit membesarkan peta", P.skala > k0 * 1.6 and P.pilih == null, [k0, P.skala])
	P.pusat = Vector2(1066, 616); P.skala = .5; await ketuk(P.ke_layar(Vector2(1066, 616)) + Vector2(5, 4)); await t.tunggu(.2); t.cek("ketuk masjid menandainya", P.nama == "Masjid Agung Nurul Ikhlas", P.nama); await jepret("peta2")
	var a0 := Time.get_ticks_usec(); for i in 20: P.queue_redraw(); await get_tree().process_frame
	var a1 := Time.get_ticks_usec(); for i in 20: u.pemain.taruh(u.pemain.global_position, 0); await get_tree().process_frame
	print("peta digambar ", (a1 - a0) / 20000.0, " ms, taruh ", (Time.get_ticks_usec() - a1) / 20000.0, " ms")
	await tb(P.baris.get_child(0)); await t.tunggu(.3); t.cek("Arahkan memasang tanda dan garis", u.tanda != null and u.lintas_tanda.size() > 2 and not P.visible and u.kontrol.visible, u.lintas_tanda.size()); await jepret("arah")
	var buntu := []; for n in u.GEDUNG: var z: Array = u.dunia.D.tempat[n].titik.masuk; var L: PackedVector2Array = u.cerita.jalur_ke(Vector2(u.pemain.global_position.x, u.pemain.global_position.z), Vector2(z[0], z[2])); if L[-2].distance_to(L[-1]) > 45: buntu.append([n, roundi(L[-2].distance_to(L[-1]))])
	t.cek("semua tempat punya jalur", buntu.is_empty(), buntu); u.pindah(u.tanda + Vector3(5, 0, 0), 0); await t.tunggu(.6); t.cek("sampai di tanda: garis hilang", u.tanda == null and u.lintas_tanda.is_empty())
	await ketuk(u.kontrol.kotak_peta.position + Vector2(75, 75)); await t.tunggu(.2); await tb(P.tutup_); await t.tunggu(.2); t.cek("tombol Tutup peta", not P.visible and u.kontrol.visible)
func _pesan(id: String, dari: String, ke: String) -> void:
	di(dari); await t.tunggu(.4); await ketuk(u.kontrol.kotak_peta.position + Vector2(75, 75)); await t.tunggu(.2); var P: PetaBesar = u.peta; var z: Array = u.dunia.D.tempat[ke].p; P.pusat = Vector2(z[0], z[1]); P.skala = .9; await ketuk(P.ke_layar(P.pusat)); await t.tunggu(.2)
	var b := cari("a_" + id); var uang: int = u.cerita.V.uang; var h := b.text; await tb(b); await terang(); await t.tunggu(.5); t.cek(id + ": naik dan dibayar", not u.angkutan.naik.is_empty() and u.cerita.V.uang < uang and u.pemain.motor != null, [h, uang - int(u.cerita.V.uang)])
func motor() -> void:
	await _pesan("motor", "rumah", "smp"); print("naik ", Time.get_ticks_msec()); var A: Angkutan = u.angkutan; var a: Vector3 = u.pemain.global_position; await t.tunggu(9); await jepret("ojek"); t.cek("ojek berjalan sendiri", u.pemain.global_position.distance_to(a) > 40, u.pemain.global_position.distance_to(a)); t.cek("penumpang duduk di jok", u.pemain.orang.get_parent() == u.pemain.motor.gantung)
	var lama := 0; while not A.naik.is_empty() and lama < 60 * 200: await get_tree().physics_frame; lama += 1
	await terang(); var m: Array = u.dunia.D.tempat.smp.titik.masuk; t.cek("ojek sampai di tujuan", u.pemain.global_position.distance_to(Vector3(m[0], m[1], m[2])) < 4 and u.pemain.motor == null and u.pemain.urusan == "", [lama / 60, u.pemain.global_position]); var b: Vector3 = u.pemain.global_position; u.kontrol.stik = Vector2(0, -1); u.kontrol.stik_jari = 7; await t.tunggu(1.5); u.kontrol.bersih(); t.cek("bisa jalan lagi sesudah turun", u.pemain.global_position.distance_to(b) > .8, u.pemain.global_position.distance_to(b))
func mobil() -> void:
	await _pesan("mobil", "toko", "baja"); await t.tunggu(7); await jepret("mobil"); await tk("lewati"); await terang(); await t.tunggu(.4); var m: Array = u.dunia.D.tempat.baja.titik.masuk; t.cek("Lewati: langsung sampai", u.pemain.global_position.distance_to(Vector3(m[0], m[1], m[2])) < 4 and u.pemain.motor == null and u.pemain.orang.visible, u.pemain.global_position)
	u.cerita.V.uang = 500; di("toko"); await t.tunggu(.3); u.peta.buka(); u.peta._tunjuk(Vector2(u.dunia.D.tempat.baja.p[0], u.dunia.D.tempat.baja.p[1])); await t.tunggu(.2); await tb(cari("a_mobil")); await t.tunggu(.5); t.cek("uang kurang: tidak bisa naik", u.angkutan.naik.is_empty() and "Belum sanggup" in u.peta.ket.text, u.peta.ket.text); u.peta.tutup(); u.cerita.V.uang = 200000
func angkot() -> void:
	await _pesan("angkot", "rumah", "mall"); await t.tunggu(8); await jepret("angkot"); await tk("henti"); await terang(); await t.tunggu(.4); t.cek("Turun di tengah jalan", u.angkutan.naik.is_empty() and u.pemain.motor == null and u.pemain.orang.visible)
	u.nasib.jam = 23.0; var T: Array = u.angkutan.tawaran(Vector3(0, 0, 0), 1500, ""); t.cek("angkot tidak jalan malam", not T[0].bisa, T[0].kenapa); u.nasib.jam = 10.0
func kereta() -> void:
	var A: Angkutan = u.angkutan; u.nasib.beku = false; u.nasib.jam = 5.2; di("st_cilegon"); await t.tunggu(.5); t.cek("jadwal: lima kali dari Cilegon, terakhir sebelum jam 20", A.JADWAL.filter(func(e): return e[1] == "st_cilegon").map(func(e): return e[0]) == [6.0, 9.0, 12.0, 15.0, 18.0], A.JADWAL.size()); await jepret("stasiun"); t.cek("tombol Tunggu kereta", u.aksi.size() and u.aksi[0] == "Tunggu kereta", u.aksi); await tk("aksi"); await terang(); t.cek("menunggu di peron", absf(u.nasib.jam - 5.5) < .12, u.nasib.teks_jam())
	var n := 0; while (A.ada.is_empty() or not A.ada.henti) and n < 60 * 40: await get_tree().physics_frame; n += 1
	await t.tunggu(1); await jepret("kereta1"); t.cek("kereta masuk dan berhenti di peron", A.ada.henti and A.laju_ka == 0, n / 60); di("st_cilegon", "naik"); await t.tunggu(.4); t.cek("tombol Naik kereta", u.aksi.size() and u.aksi[0] == "Naik kereta", u.aksi); await tk("aksi"); await t.tunggu(.3); t.cek("pilih stasiun", u.pilih_ != null); await jepret("tiket"); var B: Array = u.pilih_.find_children("*", "Button", true, false); var uang: int = u.cerita.V.uang; await tb(B[1]); await terang(); t.cek("bayar tiket ke Merak", uang - u.cerita.V.uang == 6000 and not A.ka.is_empty(), uang - u.cerita.V.uang)
	await t.tunggu(12); await jepret("kereta2"); t.cek("kereta melaju", A.ka.v > 14, A.ka.v); n = 0; while not A.ka.is_empty() and n < 60 * 330: await get_tree().physics_frame; n += 1; if A.ka.get("i", 0) == 2 and not has_meta("f"): set_meta("f", 1); await t.tunggu(6); await jepret("kereta3")
	await terang(); var m: Array = u.dunia.D.tempat.st_merak.titik.peron; t.cek("sampai di Merak jam 07.30", u.pemain.global_position.distance_to(Vector3(m[0], m[1], m[2])) < 3 and absf(u.nasib.jam - 7.3) < .3, [u.nasib.teks_jam(), n / 60]); t.cek("kereta menunggu balik", not A.di_stasiun("st_merak").is_empty()); await jepret("merak")
	u.nasib.jam = 20.6; await t.tunggu(.4); await tk("aksi"); await t.tunggu(.3); t.cek("lewat jam 20: kereta habis", "besok" in u.kontrol.teks_pesan, u.kontrol.teks_pesan); u.nasib.beku = true
func hidup() -> void:
	var N: Nasib = u.nasib; N.beku = false; N.jam = 16.9; N.tenaga = 40; N.kenyang = 50; var a := N.jam; await t.tunggu(9); t.cek("jam berjalan: 90 detik per jam", absf(N.jam - a - .1) < .02, N.jam - a); var L := []; for j in [17.0, 17.9, 18.1, 18.4, 19.0, 5.4, 5.8, 6.5]: N.jam = j; N.segar(true); L.append(snappedf(u.surya.light_energy, .01)); if foto != "": await t.tunggu(.3); await jepret("jam%d" % roundi(j * 10))
	t.cek("siang ke malam berangsur", L[0] > L[1] and L[1] > L[2] and L[2] > L[3] and L[3] > L[4] and L[5] < L[6] and L[6] < L[7], L); di("rumah", "bangun"); N.jam = 22.0; N.segar(true); await t.tunggu(.5); t.cek("tombol Tidur di kasur", u.aksi.size() and u.aksi[0] == "Tidur", u.aksi); await tk("aksi"); await terang(); t.cek("tidur sesuai lelah: bangun pagi", N.jam > 3 and N.jam < 8 and N.hari == 1 and N.tenaga > 95, [N.teks_jam(), N.tenaga]); await t.tunggu(.4); await tk("aksi"); await t.tunggu(.6); t.cek("tidak bisa tidur lagi kalau segar", "ngantuk" in u.kontrol.teks_pesan or N.jam < 5.2, u.kontrol.teks_pesan)
	di("rumah", "ibu"); await t.tunggu(.4); var k := N.kenyang; await tk("aksi"); await t.tunggu(.2); t.cek("makan di rumah", N.kenyang > k + 30, [k, N.kenyang]); N.kenyang = 30; N.jam = 12.0; var g: Array = u.dunia.D.gerobak[0]; u.pindah(Vector3(g[0] + 1.4, 0, g[1] + 1.0), 0); await t.tunggu(.5); t.cek("tombol Jajan di gerobak", u.aksi.size() and u.aksi[0] == "Jajan", u.aksi); await tk("aksi"); await t.tunggu(.3); await jepret("jajan"); var B: Array = u.pilih_.find_children("*", "Button", true, false); var uang: int = u.cerita.V.uang; await tb(B[0]); await t.tunggu(.2); t.cek("beli bakso", uang - u.cerita.V.uang == 15000 and N.kenyang > 70, N.kenyang)
	var s: Dictionary = Cerita.baca(u.cerita.berkas); t.cek("jam dan badan ikut tersimpan", s.has("nasib") and int(s.nasib.hari) == 1 and not s.has("langkah"), s.get("nasib")); u.cerita.V.uang = 1; u.cerita.simpan_bebas(); u.cerita.V.uang = 9; u.cerita.bebas(); t.cek("Jelajah bebas meneruskan simpanan", u.cerita.V.uang == 1 and N.hari == 1, [u.cerita.V.uang, N.hari])
	u.cerita.V.uang = 100000; N.jam = 14.0; di("toko"); N.tenaga = .01; await t.tunggu(3.5); t.cek("tenaga habis: pingsan, bangun di rumah", u.di_titik("rumah", "bangun", 2.5) and N.tenaga > 40 and u.cerita.V.uang == 88000, [N.tenaga, u.cerita.V.uang]); N.beku = true
func petugas() -> void:   # petugas yang turun harus sampai ke pemain dari segala arah, walau ada penghalang
	var H: Hukum = u.hukum; H.aktif = true; u.lalu.atur(0); u.nasib.beku = true; u.pindah(Vector3(4.6, 0, -41.4), 0); await t.tunggu(.8); var P: Vector3 = u.pemain.global_position; H.bintang = 1; H.titik = P; H._pernah = true; H._isi = 999.0; H._tambah(P); await t.tunggu(.2); var x = H.U[0]; if x.o == null: H._turun(x)
	H.set_physics_process(false); var lama := []; var gagal := []
	for i in 24:
		var a := Vector2.from_angle(TAU * i / 24) * (11.0 if i % 2 else 17.0); var q := Vector3(P.x + a.x, 0, P.z + a.y); q.y = u.dunia.tinggi(q.x, q.z); if not H._jelas(q, P): continue
		x.o.global_position = q; x.sisi = 1.0; var n := 0.0; var s := false
		while n < 14.0 and not s: await get_tree().physics_frame; n += 1 / 60.0; H.lihat = 0.0; x.awas = true; s = H._petugas(x, 1 / 60.0, P)
		lama.append(snappedf(n, .1)); if not s: gagal.append([q, x.o.global_position])
	t.cek("petugas sampai dari segala arah", gagal.is_empty() and lama.size() > 8, [lama, gagal]); H.set_physics_process(true); H.bersihkan()
func tegur() -> void:   # bintang satu berulang kali: petugas selalu sampai, atau polisi tidak menemukan dan bintangnya hilang
	var H: Hukum = u.hukum; var p: Pemain = u.pemain; H.aktif = true; u.nasib.beku = true; u.cerita.V.uang = 900000; var L := [Vector3(4.6, 0, -41.4), Vector3(150, 0, 21), Vector3(30, 0, -36)]; var macet := []; var jadi := 0; var hilang := 0
	var m := Kendaraan.buat("matic", u.dunia.gabung, Color.RED); u.add_child(m); m.set_meta("milik", true); m.keras(true); u.parkir.append(m); u.pindah(L[0], 0); await t.tunggu(.5); m.global_position = p.global_position + Vector3(1.2, 0, 0); await _naiki(m)
	for i in 9:
		H.bersihkan(); u.pindah(L[i % 3], 0) if p.motor == null else p.taruh(L[i % 3], 0); await t.tunggu(.5); H.titik = p.global_position; H.naikkan(1); var n := 0
		while u.pilih_ == null and H.bintang > 0 and n < 60 * 110:
			await get_tree().physics_frame; n += 1
		if u.pilih_: jadi += 1; await tb((u.pilih_ as Control).find_children("*", "Button", true, false)[0]); await t.tunggu(1.0)
		elif H.bintang == 0: hilang += 1
		else: macet.append([i, p.global_position, p.laju, p.motor != null, H._menegur, u.sibuk_tegur(), p.urusan, p.udara, H.U.map(func(x): return [x.k.position, x.o.global_position if x.o else null, x.awas, x.sabar, x.tembak])])
	t.cek("teguran tidak pernah macet", macet.is_empty() and jadi >= 4, [jadi, hilang, macet]); H.bersihkan()
func daerah_foto() -> void:   # daerah pencarian di peta bulat dan peta penuh
	var H: Hukum = u.hukum; H.aktif = true; u.pindah(Vector3(30, 0, -36), 0); await t.tunggu(1.0); H.bintang = 2; H.titik = u.pemain.global_position + Vector3(40, 0, -30); H.lihat = 0.0; await t.tunggu(1.5); await jepret("daerah_kecil"); await ketuk(u.kontrol.kotak_peta.position + Vector2(75, 75)); await t.tunggu(.6); await jepret("daerah_besar"); H.bersihkan()
func hukum() -> void:
	var H: Hukum = u.hukum; var p: Pemain = u.pemain; H.aktif = true; u.cerita.V.nama = 50; di("rumah"); await t.tunggu(.6); var ms: Array = u.parkir.filter(func(k): return k.has_meta("milik")); t.cek("motor di garasi milik sendiri", ms.size() > 0, ms.size()); if ms.size(): p.taruh(ms[0].global_position + Vector3(.7, 0, .7), 0); await t.tunggu(.5); await tk("naik"); await t.tunggu(3); t.cek("motor sendiri: tidak berdosa", p.motor != null and u.cerita.V.jahat == 0); u.tekan("turun"); await t.tunggu(1.6)
	u.pindah(Vector3(5.6, 0, -42.0), 0); await t.tunggu(.6); t.cek("motor orang ditandai", u.dekat != null and not Hukum.milik(u.dekat)); await jepret("ambil"); await tk("naik"); await t.tunggu(3.2); t.cek("ambil motor orang: jahat naik, nama turun", u.cerita.V.jahat >= 4 and u.cerita.V.nama <= 47, [u.cerita.V.jahat, u.cerita.V.nama]); var n := 0
	while H.bintang == 0 and n < 60 * 12: await get_tree().physics_frame; n += 1
	t.cek("saksi melapor: dicari bintang satu", H.bintang == 1 and n > 60, [H.bintang, n / 60.0, u.kontrol.teks_pesan]); n = 0
	while u.pilih_ == null and n < 60 * 150:   # rute mobilnya kadang memutar; kalau keburu hilang jejak, laporkan lagi
		await get_tree().physics_frame; n += 1
		if H.bintang == 0: H.titik = p.global_position; H.naikkan(1)
	t.cek("bintang satu: polisi datang menegur, bukan menangkap", u.pilih_ != null and H.bintang == 1, [H.U.size(), n / 60, H.bintang, H.lihat, H.titik, p.global_position, H.U.map(func(x): return [x.k.position, x.o.global_position if x.o else null, x.awas, x.mogok, x.sabar, x.sisi])]); await jepret("polisi"); var du: int = u.cerita.V.uang
	if u.pilih_: await tb((u.pilih_ as Control).find_children("*", "Button", true, false)[0]); await t.tunggu(3.2)
	t.cek("denda dibayar: bersih, motor curian disita", H.bintang == 0 and u.cerita.V.uang < du and p.motor == null and u.pilih_ == null, [H.bintang, du - int(u.cerita.V.uang), p.motor]); t.cek("polisinya pergi, tidak lenyap", H.P_.size() > 0, H.P_.size()); await jepret("bebas")
	for i in 2: H._tabrak = 0; H._ulah = float(i); u.lalu.K[0].k.position = p.global_position; p.motor = u.parkir[0]; H._menabrak(7.0); p.motor = null
	t.cek("senggolan kecil tidak jadi laporan", H.lapor <= 0 and H.bintang == 0, H.lapor)
	u.pindah(Vector3(150, 0, 21), 0); H.naikkan(2); n = 0
	while H.bintang > 0 and n < 60 * 70: await get_tree().physics_frame; n += 1
	await terang(); var z: Array = u.dunia.D.tempat.polsek.titik.lepas; t.cek("bintang dua, diam saja: terkepung lalu ditahan", p.global_position.distance_to(Vector3(z[0], z[1], z[2])) < 4 and H.U.is_empty(), [p.global_position, n / 60]); u.pindah(Vector3(150, 0, 21), 0); await t.tunggu(.5)
	H.naikkan(3); await t.tunggu(4.0); var jauh := 0; for x in H.U: x.k.position = p.global_position + Vector3(400, 0, 0); H.titik = p.global_position + Vector3(300, 0, 0); H._pernah = true; H.lihat = 3.0; H._isi = 99.0
	for i in 60 * 6:
		await get_tree().physics_frame
		for x in H.U: if x.k.position.distance_to(p.global_position) < 95.0: jauh += 1
	t.cek("polisi yang ketinggalan tidak muncul lagi di dekat pemain", jauh == 0, jauh); t.cek("di luar lingkaran: bintangnya cepat habis", H.lihat > 13.0 or H.bintang == 0, H.lihat); H.bersihkan()
	H.naikkan(2); H._isi = 99.0; var x_: Hukum.Unit = H._mobil("sedan", p.global_position + Vector3(12, 0, 2), PI); await t.tunggu(.2); H.rusakkan(x_, 60.0); await t.tunggu(.2); await jepret("darah_mobil"); H.rusakkan(x_, 60.0); await t.tunggu(.6); t.cek("mobil polisi habis darahnya: mogok, polisinya turun", x_.mogok and x_.o != null, [x_.darah, x_.o]); await jepret("mogok")
	u.nasib.sehat = 0.0; u.pingsan("x"); await t.tunggu(2.5); await terang(); t.cek("roboh waktu dikejar: dibawa polisi", p.global_position.distance_to(Vector3(z[0], z[1], z[2])) < 4 and u.nasib.sehat >= 45, [p.global_position, u.nasib.sehat]); n = 0
	H.naikkan(2); await t.tunggu(3); t.cek("dua polisi dikirim", H.U.size() >= 1, H.U.size()); di("pantai"); for x in H.U: x.k.position += Vector3(4000, 0, 0); H.set_physics_process(false); H.lihat = 13.5; H.set_physics_process(true); n = 0; while H.bintang > 0 and n < 60 * 30: await get_tree().physics_frame; n += 1
	t.cek("lolos kalau polisi kehilangan jejak", H.bintang == 0, n / 60); di("jalan_") if false else null; u.pindah(Vector3(112, 0, -5.4), -.62); await t.tunggu(1.0); var q = null; for i in u.lalu.jumlah: if u.lalu.K[i].k.position.distance_to(p.global_position) < 200: q = u.lalu.K[i]; break
	q.vmaks = 0.0; q.v = 0; await t.tunggu(.3); p.taruh(q.k.global_position - q.k.global_basis.z * (float(Kendaraan.LEBAR.get(q.k.jenis, .4)) + .6), 0); await t.tunggu(.5); t.cek("kendaraan berhenti bisa direbut", u.rebut != null, u.dekat); var j: float = u.cerita.V.jahat; await tk("naik"); await t.tunggu(6.5); t.cek("rebut: pengemudi kabur, kita menyetir", p.motor != null and H.korban.size() > 0 and u.cerita.V.jahat >= j + 7, [p.urusan, H.korban.size(), u.cerita.V.jahat]); await jepret("rebut"); q.vmaks = 9.0
	H.bersihkan(); var o = null; var ca := Vector3.ZERO; var cb := Vector3.ZERO
	for x in u.pejalan.O:   # yang jalur di belakangnya bebas dari bangku, pot, dan tiang
		if x.diam or not x.o.visible: continue
		ca = x.c.sample_baked(x.s); cb = x.c.sample_baked(x.s - 6.0 if x.s > 8 else x.s + 6.0); var tg: float = x.o.position.y; var qs := PhysicsShapeQueryParameters3D.new(); var bx := BoxShape3D.new(); bx.size = Vector3(1.8, .9, 11.0); qs.shape = bx; qs.collision_mask = 6; qs.exclude = [p.get_rid()]; var w := ca - cb; qs.transform = Transform3D(Basis(Vector3.UP, atan2(w.x, w.z)), cb.lerp(ca, .35) + Vector3(0, tg + .75, 0)); o = x; if p.get_world_3d().direct_space_state.intersect_shape(qs, 1).is_empty(): break
	var g := ca - cb; p.taruh(cb, atan2(-g.z, g.x)); o.jeda = 9.0; o.gaya = "Hp"; o.takut = 0; p.laju = 9; p.gas = 1; print("orang di ", o.o.position, " jalur ", ca, " pemain ", p.global_position); await t.tunggu(1.1); p.gas = 0; print("sesudah: orang ", o.o.position, " pemain ", p.global_position, " laju ", p.laju); t.cek("menabrak orang: jatuh dan dihitung", u.pejalan.O.any(func(x): return x.jatuh > 0) and u.cerita.V.jahat > j + 10, [o.jatuh, u.cerita.V.jahat]); await jepret("tabrak"); H.bersihkan(); H.aktif = false
func cahaya() -> void:
	u.pindah(Vector3(150, 0, 30), 2.6); await t.tunggu(.5); for j in [17.0, 17.9, 18.4, 5.7]: u.nasib.jam = j; u.nasib.segar(true); await jepret("j%d" % roundi(j * 10))
func rel_() -> void:   # stasiun, kereta di peron, dan pos polisi dari luar
	u.nasib.jam = 6.0 - 10.0 / 90.0; u.nasib.segar(true)
	for x in [["st_cilegon", "luar", Vector2(4, -24), 3.2], ["st_cilegon", "peron", Vector2(-19, 8.0), 2.6], ["polsek", "luar", Vector2(0, -16), 3.0]]:
		if hanya.size() and "%s_%s" % [x[0], x[1]] not in hanya: continue
		di(x[0], "naik" if x[1] == "peron" else "masuk"); await t.tunggu(.8); var k: Dictionary = u.dunia.D.tempat[x[0]]; var a := deg_to_rad(k.a); var q: Vector2 = (x[2] as Vector2).rotated(a); var o := Vector3(k.p[0] + q.x, x[3], k.p[1] - q.y); u.set_process(false); u.kontrol.get_parent().visible = false; u.kamera.fov = 62; u.kamera.look_at_from_position(o, Vector3(k.p[0], 2.0, k.p[1]) if x[1] == "luar" else Vector3(k.p[0], 2.0, k.p[1]) + Vector3(cos(a), 0, -sin(a)) * 6.0 + Vector3(-sin(a), 0, -cos(a)) * 7.0); await t.tunggu(.1); await jepret("%s_%s" % [x[0], x[1]]); u.set_process(true); u.kontrol.get_parent().visible = true
func lapang() -> void:   # cari tanah kosong 15 x 13 m di sekitar pabrik untuk alat berat
	for n in ["pembangkit"]:
		var m := di(n); await t.tunggu(2.0); var k: Dictionary = u.dunia.D.tempat[n]; var a := deg_to_rad(k.a); var L := []; var q := PhysicsShapeQueryParameters3D.new(); var b := BoxShape3D.new(); b.size = Vector3(15, 3, 13); q.shape = b; q.collision_mask = 2 | 32
		for i in range(-9, 10): for j in range(-9, 10):
			var v := Vector2(i * 8.0, j * 8.0); if absf(v.x) > k.w / 2 + 25 or absf(v.y) > k.d / 2 + 25: continue
			var g := v.rotated(a); var P := Vector3(k.p[0] + g.x, 0, k.p[1] - g.y); P.y = u.dunia.tinggi_di(P.x, P.z, 1.0); q.transform = Transform3D(Basis(Vector3.UP, a), P + Vector3(0, 1.9, 0)); var jl: Vector2 = u.cerita.jaring.get_point_position(u.cerita.jaring.get_closest_point(Vector2(P.x, P.z)))
			if get_viewport().world_3d.direct_space_state.intersect_shape(q, 1).is_empty() and get_viewport().world_3d.direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(P + Vector3(0, 60, 0), P + Vector3(0, .5, 0))).is_empty() and jl.distance_to(Vector2(P.x, P.z)) > 13.0: L.append([roundi(P.distance_to(m)), v, P])
		L.sort_custom(func(x, y): return x[0] < y[0]); print(n, " ", k.w, " ", k.d, " ", L.map(func(e): return [e[0], e[1]]))
func alat() -> void:
	for x in [["baja", Vector3(-1436, 0, -742)], ["pembangkit", Vector3(-3192, 0, 20)]]:
		di(x[0]); await t.tunggu(2.5); var H: Hidup = u.get_children().filter(func(n): return n is Hidup)[0]; var ada := H._ada.values().filter(func(n): return n.get_meta("g")[0].j == "ekskavator"); t.cek("ekskavator di " + x[0], ada.size() == 1, ada.size()); u.set_process(false); u.kontrol.get_parent().visible = false; u.kamera.fov = 55; u.kamera.look_at_from_position(x[1] + Vector3(-9, 4.2, 11), x[1] + Vector3(1, 1.6, 0)); await t.tunggu(.8); await jepret("alat_" + x[0]); u.set_process(true); u.kontrol.get_parent().visible = true
func lambat() -> void:   # cari bagian yang menghabiskan waktu saat cerita jalan
	u.lalu.atur(0); u.cerita.baru(); await t.tunggu(1.0)
	var N := {"-": null, "cerita": u.cerita, "papan": u.cerita.papan, "penunjuk": u.penunjuk, "kontrol": u.kontrol, "angkutan": u.angkutan, "hukum": u.hukum, "nasib": u.nasib, "peta": u.peta, "utama": u, "pejalan": u.pejalan, "penghuni": u.penghuni, "lalu": u.lalu, "dunia": u.dunia}
	for n in N:
		if N[n]: N[n].process_mode = Node.PROCESS_MODE_DISABLED
		await t.tunggu(.1); var a := Time.get_ticks_usec(); await t.tunggu(.5); print("tanpa ", n, " ", (Time.get_ticks_usec() - a) / 30000.0, " ms/langkah"); if N[n]: N[n].process_mode = Node.PROCESS_MODE_INHERIT
func simpan() -> void:   # titik simpan bisa didatangi, tersimpan hanya kalau ditekan, tidak bisa saat dikejar
	var N: Nasib = u.nasib; N.beku = false; N.jam = 9.0; for s in u.TITIK_SIMPAN:
		var q: Vector2 = u.titik_simpan(s); u.pindah(Vector3(q.x, .1, q.y), 0); await t.tunggu(.6); var P: Vector3 = u.pemain.global_position; var sh := PhysicsShapeQueryParameters3D.new(); var b := CapsuleShape3D.new(); b.radius = .3; b.height = 1.5; sh.shape = b; sh.collision_mask = 2; sh.transform = Transform3D(Basis.IDENTITY, P + Vector3(0, 1.0, 0)); var bebas: bool = u.get_world_3d().direct_space_state.intersect_shape(sh, 1).is_empty()
		u.cerita.V.uang = 1000 + int(q.x); await tk("aksi2"); await t.tunggu(.3); var d := Cerita.baca(u.cerita.berkas); t.cek("simpan di " + s[2], bebas and u.pilar_.visible and d.has("var") and int(d["var"].uang) == 1000 + int(q.x), [bebas, d.get("var", {}).get("uang"), u.kontrol.teks_pesan])
	di("toko"); u.cerita.V.uang = 5; u.notification(NOTIFICATION_APPLICATION_PAUSED); await t.tunggu(50); var d := Cerita.baca(u.cerita.berkas); t.cek("tidak tersimpan sendiri selagi jalan-jalan", int(d["var"].uang) != 5, d["var"].uang)
	u.cerita.bebas(); t.cek("buka lagi: lanjut dari simpanan terakhir", u.cerita.V.uang == d["var"].uang and u.pemain.global_position.distance_to(Vector3(d.pos[0], d.pos[1], d.pos[2])) < 1.0, u.cerita.V.uang); u.hukum.aktif = true; u.hukum.naikkan(1); var q: Vector2 = u.titik_simpan(u.TITIK_SIMPAN[2]); u.pindah(Vector3(q.x, 0, q.y), 0); await t.tunggu(.6); u.cerita.V.uang = 77; await tk("aksi2"); await t.tunggu(.2); t.cek("dikejar polisi: tidak bisa simpan", int(Cerita.baca(u.cerita.berkas)["var"].uang) != 77, u.kontrol.teks_pesan); u.hukum.bersihkan()
func layar() -> void:   # layar-layar yang perlu dilihat
	var q: Vector2 = u.titik_simpan(u.TITIK_SIMPAN[1]); u.pindah(Vector3(q.x + 1.2, 0, q.y + 1.2), 2.4); await t.tunggu(1.2); await jepret("simpan"); u.tekan("atur"); await t.tunggu(.3); await jepret("panel"); u.panel.visible = false; u.cerita.buka_menu(); await t.tunggu(.3); await jepret("menu"); u.cerita.menu.queue_free(); u.cerita.menu = null; u.cerita.buka_credit(); await t.tunggu(.3); await jepret("credit")
func samping() -> void:   # penumpang dan pengemudi dilihat dari samping, dan dua stasiun lain dari luar
	di("rumah"); await t.tunggu(1); u.cerita.V.uang = 900000; var P: Array = u.dunia.D.tempat.mall.titik.masuk; u.angkutan.pesan("motor", Vector3(P[0], P[1], P[2]), "Mal", 1000); await t.tunggu(16); var p: Pemain = u.pemain; u.set_process(false); u.kontrol.get_parent().visible = false
	get_tree().paused = true
	for i in 2: var a := p.arah + 1.35 + i * .9; u.kamera.fov = 45; u.kamera.look_at_from_position(p.global_position + Vector3(cos(a) * 4.6, 1.5, -sin(a) * 4.6), p.global_position + Vector3(0, .9, 0)); await jepret("ojek%d" % i)
	for n in ["st_krenceng", "st_merak"]:
		var k: Dictionary = u.dunia.D.tempat[n]; get_tree().paused = false; u.set_process(true); u.angkutan._sibuk = false; di(n); await t.tunggu(4); print(n, " dimuat ", u.dunia.get_children().filter(func(z): return z.name.contains(n)).size(), " ", u.pemain.global_position, k.p); u.set_process(false); var m: Array = k.titik.masuk; var c := Vector3(k.p[0], 3, k.p[1]); var d := (Vector3(m[0], 3, m[2]) - c); d.y = 0; u.kamera.fov = 60; u.kamera.look_at_from_position(c + d.normalized() * 19 + Vector3(0, 9, 0), c); await jepret(n)
func krenceng() -> void:
	var k: Dictionary = u.dunia.D.tempat.st_krenceng; di("st_krenceng"); await t.tunggu(3); u.set_process(false); u.kontrol.get_parent().visible = false; var m: Array = k.titik.masuk; var c := Vector3(k.p[0], 3, k.p[1]); var d := Vector3(m[0], 3, m[2]) - c; u.kamera.fov = 60; u.kamera.look_at_from_position(c + d.normalized() * 24 + Vector3(0, 8, 0), c); await jepret("krenceng"); u.set_process(true)
func lama() -> void:   # simpanan sebelum 0.17 ceritanya beda: tidak dibuka, menu menawarkan mulai main; simpanan sekarang dengan peubah asing tetap utuh
	u.cerita.V.uang = 4321; u.cerita.simpan_bebas(); var d := Cerita.baca(u.cerita.berkas); t.cek("simpanan sekarang terbaca", not d.is_empty() and int(d["var"].uang) == 4321); d["var"].erase("jahat"); d["var"].uji_asing = 7; Cerita.tulis(u.cerita.berkas, d); t.cek("lanjut", u.cerita.lanjut() and u.cerita.V.uang == 4321 and u.cerita.V.jahat == 0 and u.cerita.V.uji_asing == 7, u.cerita.V.get("uji_asing")); u.cerita.simpan_bebas(); t.cek("peubah asing ikut tersimpan lagi", Cerita.baca(u.cerita.berkas)["var"].get("uji_asing") == 7)
	for v in [3, 1, Cerita.VERSI + 1]: var e: Dictionary = d.duplicate(true); e.versi = v; Cerita.tulis(u.cerita.berkas, e); DirAccess.remove_absolute(u.cerita.berkas + ".bak"); t.cek("versi %d tidak dibuka" % v, Cerita.baca(u.cerita.berkas).is_empty() and not u.cerita.lanjut())
	u.cerita.buka_menu(); await t.tunggu(.3); var B: Array = u.cerita.menu.find_children("*", "Button", true, false); t.cek("menu: Mulai main", B[0].text == "Mulai main", B[0].text); u.cerita.menu.queue_free(); u.cerita.menu = null
func kelahi() -> void:   # pukul, tangkis, dompet, pistol, polisi menembak; semua tombol dengan ketukan jari
	var K: Kelahi = u.kelahi; var p: Pemain = u.pemain; var N: Nasib = u.nasib; N.beku = false; N.jam = 10.0; u.lalu.atur(0); u.pindah(Vector3(30, 0, -36), 0); await t.tunggu(1.0); for q in u.pejalan.O: if q.o.position.distance_to(p.global_position) < 40: q.o.position += Vector3(0, -80, 0); q.pinjam = true
	await tk("pukul"); await t.tunggu(.25); t.cek("tombol Pukul: tangan melayang", p.tinju != "" or K._pukul != "", p.tinju); await t.tunggu(1.0); t.cek("sesudah memukul bisa jalan lagi", p.tinju == "")
	K.munculkan_preman(1); await t.tunggu(.3); t.cek("preman minta uang", u.pilih_ != null); await jepret("preman"); var B: Button = u.pilih_.find_children("*", "Button", true, false)[1]; await tb(B); var f := K.F[0]; await t.tunggu(3.0); t.cek("preman memukul", N.sehat < 100, N.sehat); await jepret("dipukul")
	var s0 := N.sehat; var w := get_window().get_screen_transform(); await t.jari(1, w * u.kontrol.tombol.tangkis[0], true); await t.tunggu(5.0); var luka := s0 - N.sehat; await jepret("tangkis"); await t.jari(1, w * u.kontrol.tombol.tangkis[0], false); t.cek("tangkis menahan sebagian besar pukulan", luka < 6.0 and luka >= 0, luka)
	N.sehat = 100; await t.jari(1, w * u.kontrol.tombol.pukul[0], true); var ada := false
	for i in 40: await t.tunggu(.2); if f.kena > 0 and not ada: ada = true; await jepret("kena"); if f.mode == "jatuh": break
	await t.jari(1, w * u.kontrol.tombol.pukul[0], false); t.cek("preman roboh", f.mode == "jatuh", [f.darah, f.mode, p.global_position.distance_to(f.o.global_position)]); await t.tunggu(1.2); await jepret("roboh"); p.taruh(f.o.global_position + Vector3(.8, 0, 0), PI); await t.tunggu(.5); var uang: float = u.cerita.V.uang; t.cek("tombol Ambil dompet", u.aksi.size() and u.aksi[0] == "Ambil dompet", u.aksi); await tk("aksi"); t.cek("uangnya masuk", u.cerita.V.uang > uang, u.cerita.V.uang - uang)
	await t.tunggu(17.5); t.cek("bangun lalu kabur", f.mode == "lari" or f not in K.F, f.mode); K.bubar(); await t.tunggu(.2)
	sasaran()
func sasaran() -> Orang:   # satu orang berdiri dekat pemain untuk diuji
	var o := u.pejalan._orang(3) as Orang; var q := Pejalan.Isi.new(); q.o = o; q.diam = true; q.gaya = "Diam"; o.position = u.pemain.global_position + Vector3(1.1, 0, 0); u.pejalan.O.append(q); o.set_meta("q", q); return o
func senjata() -> void:
	var K: Kelahi = u.kelahi; var p: Pemain = u.pemain; var N: Nasib = u.nasib; N.beku = false; N.jam = 10.0; u.lalu.atur(0); u.pindah(Vector3(30, 0, -36), 0); await t.tunggu(1.0); for x in u.pejalan.O: if x.o.position.distance_to(p.global_position) < 40: x.o.position += Vector3(0, -80, 0); x.pinjam = true
	var o := sasaran(); var q: Pejalan.Isi = o.get_meta("q"); await t.tunggu(.2); var j0: float = u.cerita.V.jahat; for i in 5: await tk("pukul"); await t.tunggu(.75)
	t.cek("memukul orang biasa: kejahatan naik", u.cerita.V.jahat > j0, [u.cerita.V.jahat - j0, K.F.size(), o.global_position - p.global_position, o.visible, K._calon(3).size(), q.pinjam, p.hadap]); K.bubar(); q.pinjam = true; o.position.y = -80
	u.hukum.bersihkan(); u.cerita.V.jahat = 45.0; u.cerita.V.uang = 9000000; N.jam = 22.0; u.pindah(Vector3(K.LAPAK.x + 1.4, 0, K.LAPAK.y + 1.2), 2.4); await t.tunggu(1.0); t.cek("penjual muncul malam hari", K.penjual != null); await jepret("penjual"); t.cek("tombol Bicara", u.aksi.size() and u.aksi[0] == "Bicara", u.aksi); await tk("aksi"); await t.tunggu(.3); await jepret("dagangan"); seed(5); await tb(u.pilih_.find_children("*", "Button", true, false)[1]); await t.tunggu(.3); t.cek("pistol terbeli", K.pakai == "pistol" and K.peluru("pistol") == 24, u.cerita.V.senjata); u.hukum.bersihkan()
	N.jam = 10.0; u.pindah(Vector3(30, 0, -36), 0); await t.tunggu(.6); q.pinjam = false; q.jatuh = 0; o.position = p.global_position + Vector3(11, 0, 1); await t.tunggu(.3); await tk("pukul"); await t.tunggu(.25); await jepret("tembak"); await sisi("bidik1"); await t.tunggu(.5); var h := K.lawan(o); t.cek("tembakan kena sasaran", h != null and h.darah < 100, h.darah if h else null); t.cek("peluru berkurang", K.peluru("pistol") == 23, K.peluru("pistol")); await tk("pukul"); await t.tunggu(.6); t.cek("dua tembakan merobohkan", h.mode == "jatuh", h.mode); await jepret("bidik")
	u.hukum.bintang = 3; N.sehat = 100; var kena := false
	for i in 70:
		await t.tunggu(.5); if u.hukum.letus > 0: kena = true
		if not kena: continue
		await jepret("polisi_tembak"); for x in u.hukum.U: if x.o and x.o.has_meta("pistol"): await sisi("polisi2", x.o); break
		break
	t.cek("bintang tiga: polisi menembak", kena, [N.sehat, u.hukum.U.size()]); u.hukum._sidang = false; u.hukum.tertangkap(); await t.tunggu(1.5); t.cek("tertangkap: senjata disita", u.cerita.V.senjata.is_empty() and K.pakai == "", u.cerita.V.senjata)
	u.cerita.V.uang = 100000; N.beku = false; K.kena(200, p.global_position); await t.tunggu(3.0); t.cek("roboh: bangun di rumah", N.sehat >= 45 and u.dunia.di_lahan("rumah", p.global_position, 2.0), [N.sehat, p.global_position])
func sisi(n: String, o: Orang = null) -> void:   # potret dari samping
	if foto == "": return
	if o == null: o = u.pemain.orang
	var P := o.global_position; var h := o.global_rotation.y + 1.1; u.set_process(false); u.kontrol.get_parent().visible = false; u.kamera.fov = 42; u.kamera.look_at_from_position(P + Vector3(sin(h) * 2.9, 1.5, cos(h) * 2.9), P + Vector3(0, 1.0, 0)); await jepret(n); u.set_process(true); u.kontrol.get_parent().visible = true
func pose() -> void:   # semua senjata dari samping
	var K: Kelahi = u.kelahi; u.nasib.beku = false; u.pindah(Vector3(30, 0, -36), 0); await t.tunggu(.6)
	for n in ["pistol", "senapan"]: K.beri(n, 20); K.pakai = n; K._pasang(); K.bidik = 60.0; await t.tunggu(1.2); K.bidik = 60.0; await sisi("pose_" + n)
	K.beri("pipa", 1); K.pakai = "pipa"; K._pasang(); await t.tunggu(.6); await sisi("pose_pipa"); K.serang(); await t.tunggu(.28); await sisi("pose_ayun")
func pukulan() -> void:   # lembar gerak memukul
	var p: Pemain = u.pemain; u.pindah(Vector3(30, 0, -36), 0); await t.tunggu(.6)
	for n in ["Punch_Jab", "Punch_Cross"]:
		p.set_physics_process(false); p.orang.mode(n, 0.0)
		for i in 6: p.orang.di(n, i * .15); await t.tunggu(.15); p.orang.di(n, i * .15); await get_tree().process_frame; await sisi("%s%d" % [n, i])
func ayun() -> void:   # gerak lambat satu ayunan penuh, tangan kosong lalu pipa
	var K: Kelahi = u.kelahi; var p: Pemain = u.pemain; u.nasib.beku = false; u.pindah(Vector3(30, 0, -36), 0); u.lalu.atur(0); await t.tunggu(.6); K._kombo = 1
	for n in ["", "pipa"]:
		if n != "": K.beri(n, 1); K.pakai = n; K._pasang(); await t.tunggu(.6)
		Engine.time_scale = .04; K.serang(); var w0 := -1.0; var i := 0
		while i < 9:
			await get_tree().process_frame; if p.tinju != "" and p.waktu_tinju < i * .11: continue
			print("ayun ", n, " ", i, " ", p.tinju, " ", snappedf(p.waktu_tinju, .01)); await sisi("%s%d" % ["p" if n else "t", i]); i += 1
		Engine.time_scale = 1.0; await t.tunggu(1.0)
func pamer() -> void:   # potret tiap mobil di plaza, dari depan dan belakang
	u.lalu.atur(0); u.nasib.beku = true; u.pindah(Vector3(30, 0, -36), 0); await t.tunggu(1.0); u.set_process(false); u.kontrol.get_parent().visible = false
	var W := {"sedan": Color(.03, .12, .42), "balap": Color(.92, .55, .02), "bullet": Color(.36, .02, .025), "safari": Color(.17, .23, .12), "cargo": Color(.82, .83, .84)}; var x := 0.0; var K := {}
	for j in W: var k := Kendaraan.buat(j, u.dunia.gabung, W[j]); u.add_child(k); k.warna_dua(Kendaraan.warna_dua_acak(j, RandomNumberGenerator.new()) if j != "bullet" else Color(.03, .03, .03)); k.satu(false); k.position = Vector3(20 + x, u.dunia.tinggi(20 + x, -30), -30); k.rotation.y = -1.25; x += 3.6; K[j] = k
	u.kamera.fov = 40; u.kamera.look_at_from_position(Vector3(27.5, 6.2, -14.5), Vector3(27.3, .5, -30)); await t.tunggu(.5); await jepret("jajar")
	for j in W:
		var P: Vector3 = K[j].position; for q in W: K[q].visible = q == j
		for i in 2: var a := 1.25 + .62 + i * 2.2; u.kamera.look_at_from_position(P + Vector3(cos(a) * 7.2, 1.9, sin(a) * 7.2), P + Vector3(0, .7, 0)); await jepret("%s%d" % [j, i])
func duduk() -> void:   # sopir di dalam tiap mobil baru: pintu terbuka, menyetir, dari luar dan dari kaca depan
	u.lalu.atur(0); u.nasib.beku = true; u.pindah(Vector3(30, 0, -36), 0); await t.tunggu(1.0); var p: Pemain = u.pemain
	for j in ["sedan", "balap", "bullet", "safari", "cargo"]:
		var k := Kendaraan.buat(j, u.dunia.gabung, {"sedan": Color(.03, .12, .42), "balap": Color(.92, .55, .02), "bullet": Color(.36, .02, .025), "safari": Color(.17, .23, .12), "cargo": Color(.82, .83, .84)}[j]); u.add_child(k); k.warna_dua(Color(.05, .05, .06)); k.position = Vector3(24, u.dunia.tinggi(24, -31), -31); k.rotation.y = -.35; k.satu(false); k.keras(true); p.taruh(k.to_global(Vector3(.2, 0, float(Kendaraan.LEBAR[j]) + 1.0)), 0); await t.tunggu(.3); p.naik(k); var n := 0.0
		while p.motor == null and n < 9: await t.tunggu(.1); n += .1; if k.pintu and k.pintu.rotation.y > .9 and not k.has_meta("f"): k.set_meta("f", 1); await pot_(k, "duduk_%s_a" % j, Vector3(1.2, 1.7, 4.4), Vector3(0, .8, .3))
		while p.urusan != "" and n < 14: await t.tunggu(.1); n += .1
		await t.tunggu(.4); await pot_(k, "duduk_%s_b" % j, Vector3(2.9, 1.75, 2.6), Vector3(0, .95, .2)); print("naik ", j, " ", p.motor == k, " ", p.urusan); p.laju = 0; p.turun(); await t.tunggu(3.0); k.position.y = -90; await t.tunggu(.2)
func tubuh() -> void:   # tiga tubuh pemain di motor dan di mobil, helm di atas rambut dan kerudung
	u.lalu.atur(0); u.nasib.beku = true; u.pindah(Vector3(30, 0, -36), 0); await t.tunggu(1.0); var p: Pemain = u.pemain; var K := []
	for j in ["bebek", "sport", "sedan"]: var k := Kendaraan.buat(j, u.dunia.gabung, Color(.45, .05, .05)); u.add_child(k); k.satu(false); k.keras(true); K.append(k)
	for z in [[0, "kribo", "", "bebek", "a"], [1, "", "", "sport", "b"], [2, "ekor", "", "bebek", "c"], [2, "", "kerudung", "bebek", "d"], [1, "", "", "sedan", "e"], [2, "", "kerudung", "sedan", "f"]]:
		if OS.has_environment("TB") and z[4] not in OS.get_environment("TB"): continue
		u.gaya.atur("dasar", z[0]); if z[1] != "": u.gaya.atur("rambut", z[1])
		u.gaya.atur("topi", z[2]); var k: Kendaraan = K[["bebek", "sport", "sedan"].find(z[3])]; for x in K: x.position = Vector3(24, -90, -31)
		k.position = Vector3(24, u.dunia.tinggi(24, -31), -31); k.rotation = Vector3(0, -.35, 0); p.taruh(k.to_global(Vector3(-.2, 0, -.9) if k.dua else Vector3(.2, 0, float(Kendaraan.LEBAR[z[3]]) + 1.0)), 0); await t.tunggu(.3); p.naik(k); var n := 0.0
		while (p.motor == null or p.urusan != "") and n < 14: await t.tunggu(.1); n += .1
		await t.tunggu(.5); await pot_(k, "tubuh_" + z[4], Vector3(1.9, 1.5, 2.6) if k.dua else Vector3(2.4, 1.6, 2.2), Vector3(0, .95, 0)); t.cek("duduk " + z[4], p.motor == k); p.laju = 0; p.turun(); await t.tunggu(3.0)
func pot_(k: Kendaraan, n: String, a: Vector3, b: Vector3) -> void:
	if foto == "": return
	u.set_process(false); u.kontrol.get_parent().visible = false; u.kamera.fov = 45; u.kamera.look_at_from_position(k.to_global(a), k.to_global(b)); await jepret(n); u.set_process(true); u.kontrol.get_parent().visible = true
func laci_(k: String) -> void:   # gulir sampai barisnya kelihatan lalu ketuk
	var L: Laci = u.pilih_; if L == null or not L.tombol.has(k): t.cek("baris %s ada di laci" % k, false, L.tombol.keys() if L else null); return
	await t.tunggu(.12); var b: Button = L.tombol[k]; L.gulir.ensure_control_visible(b); await t.tunggu(.12); await tb(b); await t.tunggu(.2)
func bengkel() -> void:   # modifikasi, neon, beli, rusak, derek, jual, dan semuanya ikut tersimpan
	var p: Pemain = u.pemain; var B: Bengkel = u.bengkel; var N: Nasib = u.nasib; N.beku = false; N.jam = 10.0; u.lalu.atur(0); u.cerita.V.uang = 100000000; u.cerita.V0.uang = 100000000; u.hukum.bersihkan()
	var a: Vector3 = di("rumah"); await t.tunggu(.5); var m: Kendaraan = null; for k in u.parkir: if k.has_meta("milik"): m = k
	t.cek("motor rumah ada", m != null); u.pindah(m.global_position + Basis(Vector3.UP, m.rotation.y) * Vector3(0, 0, -.9), m.rotation.y); await t.tunggu(.5); await tk("naik"); for i in 60: await t.tunggu(.1); if p.motor and p.urusan == "": break
	var T: Array = u.dunia.D.tempat.bengkel.titik.masuk; p.global_position = Vector3(T[0], T[1] + .1, T[2]); p.y = T[1]; p.arah = T[3]; p.laju = 0; u.yaw = T[3] - PI / 2; await t.tunggu(.8); t.cek("tombol Bengkel saat naik motor", u.aksi.size() and u.aksi[0] == "Bengkel", u.aksi); await jepret("tombol"); await tk("aksi"); await t.tunggu(.4); t.cek("laci modifikasi terbuka", u.pilih_ is Laci and B.sasar == m)
	var s0 := m.sifat(); var u0: float = u.cerita.V.uang; await laci_("mesin"); await laci_("mesin"); await laci_("rem"); await laci_("ban"); await laci_("knalpot"); await laci_("boks"); await laci_("cat6"); await laci_("dua2"); await laci_("neon1"); await jepret("motor"); var s1 := m.sifat(); t.cek("mesin, rem, ban naik", s1[1] > s0[1] * 1.1 and s1[2] > s0[2] * 1.3 and s1[5] > s0[5] and s1[4] > s0[4], [s0, s1]); t.cek("uang terpakai", u0 - u.cerita.V.uang == 150000 + 400000 + 90000 + 100000 + 160000 + 150000 + 60000 + 35000 + 80000, u0 - u.cerita.V.uang); t.cek("cat berubah", m._w.is_equal_approx(Bengkel.CAT[6][1]))
	await tb((u.pilih_ as Laci).tutup_); await t.tunggu(.3); t.cek("laci tertutup, tombol kembali", u.pilih_ == null and u.kontrol.visible); t.cek("motor rumah masuk garasi", B.G.size() == 1 and B.G[0].rumah, B.G)
	p.laju = 0; p.global_position = Vector3(T[0], T[1] + .1, T[2]); p.y = T[1]; await t.tunggu(.3); await tk("turun"); for i in 60: await t.tunggu(.1); if p.motor == null and p.urusan == "": break
	m.global_position += Vector3(-9, 0, 4); var q: Array = u.dunia.D.tempat.bengkel.titik.mono; u.pindah(Vector3(q[0], q[1], q[2]), q[3]); await t.tunggu(.6); t.cek("tombol Bicara ke Cak Mono", u.aksi.size() and u.aksi[0] == "Bicara", u.aksi); await tk("aksi"); await t.tunggu(.3); await jepret("toko"); await laci_("bullet"); await laci_("cat4"); await t.tunggu(.4); await jepret("beli"); await laci_("beli"); t.cek("mobil terbeli", B.G.size() == 2 and B.G[1].j == "bullet" and u.pilih_ == null, B.G)
	var mb: Kendaraan = B.K[2]; u.pindah(mb.to_global(p.sisi_pintu(mb)), 0); await t.tunggu(.6); t.cek("tombol Masuk, bukan Ambil", u.dekat == mb and Hukum.milik(mb), u.dekat); await tk("naik"); for i in 80: await t.tunggu(.1); if p.motor and p.urusan == "": break
	await t.tunggu(.4); await tk("aksi"); await t.tunggu(.3); for x in ["mesin", "ceper", "sayap", "neon4", "cat2", "dua6"]: await laci_(x)
	await jepret("mobil"); t.cek("mobil dimodif", mb.mod == {"mesin": 1, "ceper": 1, "sayap": 1, "neon": 4}, mb.mod); u.hukum.bintang = 1; await laci_("cat10"); t.cek("cat ulang menghapus bintang", u.hukum.bintang == 0); await tb((u.pilih_ as Laci).tutup_); await t.tunggu(.3)
	for i in 9: B._benturan(9.0)
	t.cek("sering nabrak: rusak dan berasap", mb.rusak > 55 and mb.sifat()[1] < 43, [mb.rusak, mb.sifat()[1]]); await t.tunggu(.8); await jepret("asap"); for i in 9: B._benturan(9.0)
	t.cek("mesin mati total", mb.rusak == 100 and mb.sifat()[2] == 0.0); await tk("turun"); for i in 60: await t.tunggu(.1); if p.motor == null and p.urusan == "": break
	u.cerita.simpan_bebas(); u.pindah(Vector3(30, 0, -36), 0); u.cerita.bebas(); await t.tunggu(1.2); t.cek("garasi ikut tersimpan", B.G.size() == 2 and B.K.has(2) and B.K[2].mod == {"mesin": 1, "ceper": 1, "sayap": 1, "neon": 4} and B.K[2].rusak == 100 and B.K[2]._w.is_equal_approx(Bengkel.CAT[10][1]), [B.G, B.K.keys()])
	u.pindah(Vector3(30, 0, -36), 0); await t.tunggu(1.0); t.cek("kendaraan jauh dilepas dari dunia", B.K.is_empty(), B.K); B.laci = Laci.buka(u, "Garasi"); B.isi_garasi(); await t.tunggu(.3); await jepret("garasi"); await laci_("antar2"); await terang(); await t.tunggu(.6); t.cek("derek mengantar mobil yang sudah diperbaiki", B.K.has(2) and B.K[2].global_position.distance_to(p.global_position) < 12 and B.K[2].rusak == 0, B.G); await jepret("derek")
	mb = B.K[2]; var ub: float = u.cerita.V.uang; u.pindah(mb.to_global(p.sisi_pintu(mb)), 0); await t.tunggu(.6); await tk("naik"); for i in 80: await t.tunggu(.1); if p.motor and p.urusan == "": break
	p.global_position = Vector3(T[0], T[1] + .1, T[2]); p.y = T[1]; p.arah = T[3]; await t.tunggu(.8); await tk("aksi"); await t.tunggu(.3); await laci_("jual"); await laci_("jual"); await t.tunggu(.6); t.cek("mobil terjual", B.G.size() == 1 and u.cerita.V.uang > ub + 20000000 and p.motor == null, [B.G.size(), u.cerita.V.uang - ub, p.motor])
func _ke_(P: Vector3) -> void:   # kendaraan dipindah ke dekat titik
	var p: Pemain = u.pemain; p.global_position = Vector3(P.x + 1.5, P.y + .1, P.z + 1.5); p.y = P.y; p.laju = 0; p.reset_physics_interpolation(); await t.tunggu(.4)
func _naiki(m: Kendaraan) -> void:
	var p: Pemain = u.pemain; u.pindah(m.to_global(p.sisi_pintu(m) if not m.dua else Vector3(0, 0, -.9)), m.rotation.y); await t.tunggu(.5); await tk("naik"); for i in 80: await t.tunggu(.1); if p.motor and p.urusan == "": break
func _satu_order(pilih: int, foto_ := "") -> void:   # dari tawaran sampai dibayar
	var R: Tarikan = u.tarikan; var lama := 0; var awal := true
	while (R.fase != "" or awal) and lama < 400:
		lama += 1
		if u.pilih_ and foto_ != "": await jepret(foto_ + "tanya")
		if u.pilih_: await tb(u.pilih_.find_children("*", "Button", true, false)[pilih]); await t.tunggu(.15); awal = false; continue
		if R.fase == "tawar":
			if foto_ != "": await jepret(foto_ + "tawar")
			await tk("ambil")
		elif R.fase == "jemput":
			awal = false
			if R.jarak > 6: await _ke_(R.tuju)
			if foto_ != "" and R.orang: await jepret(foto_ + "jemput")
		elif R.fase == "antar":
			if foto_ != "": u.yaw = u.pemain.arah + .9; u._diam_kamera = -5; await t.tunggu(1.0); await jepret(foto_ + "antar")
			if R._kej.size() and R._kej.kapan == "jalan" and not R._kej.has("sudah"): R._tob = 21.0; await t.tunggu(.2)
			elif R.tuju != null and R.jarak > 6: await _ke_(R.tuju)
		await t.tunggu(.1)
	t.cek("order tidak macet", lama < 400, [R.fase, R.O, R._kej, R.jarak])
func narik() -> void:   # HP, zona ramai, tawaran, tolak, tiga jenis order, mobil, semua kejadian
	var p: Pemain = u.pemain; var R: Tarikan = u.tarikan; var N: Nasib = u.nasib; N.beku = false; N.jam = 10.0; u.lalu.atur(0); u.hukum.bersihkan(); di("rumah"); await t.tunggu(.5); var m: Kendaraan = null; for k in u.parkir: if k.has_meta("milik"): m = k
	await _naiki(m); t.cek("naik motor sendiri", p.motor == m); await tk("hp"); await t.tunggu(.2); t.cek("HP terbuka", u.pilih_ is Laci); await jepret("hp"); await laci_("tarikan"); await laci_("nyala"); t.cek("Tarikan aktif", R.online); await jepret("mitra"); await laci_("zona0"); t.cek("zona ditandai", u.tanda != null and u.pilih_ == null, u.nama_tanda); u.tandai(null, "")
	R.acak.seed = 7; var J: PackedVector2Array = u.cerita.jalur_ke(Vector2(700, 380), Vector2(1900, 940)); p.global_position = Vector3(J[8].x, .1, J[8].y); p.y = 0; p.arah = atan2(-(J[12] - J[8]).y, (J[12] - J[8]).x); p.laju = 0
	await t.tunggu(.6); var s0 := p.global_position; R.pancing = 0; R.butuh = 40; await t.tunggu(3.0); t.cek("diam saja: orderan tidak datang", R.fase == "", R.pancing); await t.jari(0, get_window().get_screen_transform() * u.kontrol.tombol.gas[0], true); for i in 60: await t.tunggu(.1); if R.fase == "tawar": break
	await t.jari(0, get_window().get_screen_transform() * u.kontrol.tombol.gas[0], false); t.cek("keliling: orderan muncul", R.fase == "tawar", [p.global_position.distance_to(s0), R.pancing]); await tk("tolak"); t.cek("bisa dilewat", R.fase == "" and R.beruntun == 1); R.buat_order(); await t.tunggu(15.0); t.cek("tawaran habis waktunya", R.fase == "" and R.beruntun == 2, R.fase)
	for j in ["orang", "makanan", "barang"]:
		var u0: float = u.cerita.V.uang; var n0: int = R.T.n; t.cek("order %s dibuat" % j, R.buat_order({"jenis": j}), R.O); await _satu_order(0, j if j == "orang" else ""); t.cek("order %s dibayar" % j, R.T.n == n0 + 1 and u.cerita.V.uang > u0 + 5000, u.cerita.V.uang - u0)
	var x := Kendaraan.buat("sedan", u.dunia.gabung, Color(.1, .1, .12)); u.add_child(x); x.global_position = p.global_position + Vector3(5, 0, 0); x.set_meta("milik", true); x.keras(true); u.parkir.append(x); await tk("turun"); for i in 40: await t.tunggu(.1); if p.motor == null and p.urusan == "": break
	await _naiki(x); t.cek("naik mobil", p.motor == x); R.buat_order({"jenis": "orang"}); t.cek("ongkos mobil lebih tinggi", R.O.ongkos > 20000, R.O.ongkos); await _satu_order(0, "mobil"); u.hukum.bersihkan()
	var d := Cerita.baca(u.cerita.berkas); t.cek("jumlah order tersimpan", int(d["var"].tarikan.n) == R.T.n, d["var"].tarikan)
func kejadian() -> void: await _kejadian(0, 8)
func kejadian2() -> void: await _kejadian(8, 16)
func _kejadian(dari_: int, ke_: int) -> void:   # setiap kejadian dijalani sampai selesai
	var p: Pemain = u.pemain; var R: Tarikan = u.tarikan; var N: Nasib = u.nasib; N.beku = false; N.jam = 10.0; u.lalu.atur(0); u.hukum.bersihkan(); di("rumah"); await t.tunggu(.5); for k in u.parkir: if k.has_meta("milik"): await _naiki(k); break
	R.acak.seed = 3; for k in R.D.kejadian.slice(dari_, ke_):
		N.jam = 10.0; p.laju = 0; N.tenaga = 100; N.kenyang = 100; N.sehat = 100; var pilih := (R.D.kejadian as Array).find(k) % 3; if k.p[pilih].get("aksi", "") == "berantem": pilih = 0
		var V0: Dictionary = u.cerita.V.duplicate(); t.cek("kejadian %s dibuat" % k.id, R.buat_order({"kejadian": k.id})); await _satu_order(pilih, k.id if k.id == "uangaman" else ""); var ok := R._kej.is_empty() or R._kej.has("sudah"); for x in k.p[pilih].set: if x in ["+jahat", "+koneksi", "+bukti"]: ok = ok and u.cerita.V[x.trim_prefix("+")] != V0[x.trim_prefix("+")]
		t.cek("kejadian %s, pilihan %d" % [k.id, pilih], ok and k.id in R.T.pakai and u.takdir.H.jawab.has(k.id), [u.cerita.V.nama, u.cerita.V.jahat, u.cerita.V.bukti])
func takdir() -> void: await _takdir(0, 6)
func takdir2() -> void: await _takdir(6, 12)
func takdir3() -> void: await _takdir(12, 18)
func takdir4() -> void: await _takdir(18, 23)
func _takdir(dari_: int, ke_: int) -> void:   # syarat, tawaran, adegan, hidup lanjut, catatan, dan tetap ada walau main ulang
	var K: Takdir = u.takdir; K.berkas = "user://uji_takdir_%d.json" % OS.get_process_id(); K.baca_buku(); u.lalu.atur(0); u.kisah.set_process(false); u.nasib.beku = false; u.nasib.jam = 10.0; u.cerita.V.uang = 900000; di("mall"); await t.tunggu(.5); t.cek("23 ending tertulis", K.D.size() == 23 and K.dilihat().is_empty(), K.D.size())
	t.cek("awalnya semua terkunci", K.D.all(func(e): return not K.terbuka(e))); var hanya := OS.get_environment("HANYA"); var n := 0
	for e in K.D.slice(dari_, ke_):
		if hanya != "" and e.id not in hanya: continue
		n += 1; K.H.jeda = 0.0
		for x in e.syarat:
			if x[0] in K.H: K.H[x[0]] = x[2]
			elif x[0] == "order": u.tarikan.T.n = x[2]; u.cerita.V.order = x[2]
			elif x[0] == "garasi": for z in x[2]: u.bengkel.G.append({"id": 50 + z, "j": "bebek", "p": [9000.0, 0.0, 9000.0, 0.0], "w": [1, 1, 1], "w2": [0, 0, 0]})
			elif x[0] == "hari": u.nasib.hari = int(x[2])
			else: u.cerita.V[x[0]] = float(x[2]) if x[0] == "uang" else x[2]
		t.cek("syarat %s terpenuhi" % e.id, K.terbuka(e), e.syarat); for y in K.D: if y.id != e.id and y.id not in K.H.lihat and K.terbuka(y): K._tawar[y.id] = 1e9
		var P: Vector3 = u.pemain.global_position; K._tawar.erase(e.id); K.periksa(); await t.tunggu(.3); t.cek("ditawarkan: " + e.id, u.pilih_ != null and K._tawar.has(e.id), u.pilih_); if u.pilih_ == null: continue
		await tb(u.pilih_.find_children("*", "Button", true, false)[0]); for i in 40: await t.tunggu(.1); if K._isi != null and K._n == 0 and u.tirai.color.a < .02: break
		await t.tunggu(1.4); await jepret("t_" + e.id)
		for i in e.naskah.size(): await t.tunggu(.55); await ketuk(Vector2(500, 300)); if i == 0: await t.tunggu(.6); await jepret("u_" + e.id)
		await t.tunggu(.4); if e.id == "raja_aspal": await jepret("t_kartu")
		var B: Array = u.pilih_.find_children("*", "Button", true, false) if u.pilih_ else []; t.cek("tamat: " + e.id, B.size() == 2 and K.buku.has(e.id)); if B.size(): await tb(B[0])
		for i in 40: await t.tunggu(.1); if K._main.is_empty() and u.tirai.color.a < .02: break
		t.cek("hidup lanjut di tempat semula", u.pilih_ == null and u.kontrol.visible and u.pemain.global_position.distance_to(P) < 1.0 and (not e.has("peran") or u.cerita.V.peran.t == e.peran), [u.pemain.global_position.distance_to(P), u.cerita.V.peran]); u.cerita.V.uang = 900000; await t.tunggu(.2)
	Hp.buka(u); await t.tunggu(.2); t.cek("HP tidak memajang daftar ending", not (u.pilih_ as Laci).tombol.has("takdir")); await tb((u.pilih_ as Laci).tutup_); await t.tunggu(.3); u.cerita.buka_menu(); await t.tunggu(.3); var M: Array = u.cerita.menu.find_children("*", "Button", true, false).filter(func(b): return b.text.begins_with("Ending")); t.cek("menu awal: ending yang pernah dilihat", M.size() == 1); if M.is_empty(): return
	await tb(M[0]); await t.tunggu(.4); await jepret("buku"); await tb((u.pilih_ as Laci).tutup_); await t.tunggu(.3); t.cek("kembali ke menu awal", u.cerita.menu != null); u.cerita.menu.queue_free(); u.cerita.menu = null; u.cerita.baru(); K.baca_buku(); t.cek("catatan tetap ada sesudah mulai baru", K.dilihat().size() == n and K.H.tangkap == 0, [K.dilihat().size(), n]); DirAccess.remove_absolute(K.berkas)
func sangkut() -> void:   # motor yang menempel tembok harus bisa lepas
	var p: Pemain = u.pemain; u.lalu.atur(0); di("untirta"); await t.tunggu(1.0); var m := Kendaraan.buat("bebek", u.dunia.gabung, Color.RED); u.add_child(m); m.global_position = p.global_position + Vector3(1.2, 0, 0); m.set_meta("milik", true); m.keras(true); u.parkir.append(m); await _naiki(m); p.global_position = Vector3(-477.8486, 0.1, -767.6343); p.y = 0; p.arah = -38.8394818178471; p.laju = 0; await t.tunggu(.4); u.kontrol.set_process(false)
	for mode in [[1, 0, -.15], [0, 1, -.15], [0, 1, 1.0], [0, 1, -1.0], [1, 0, 1.0], [1, 0, -1.0], [1, 0, 1.0], [1, 0, 0]]:
		var a := p.global_position; p.gas = mode[0]; p.rem_ = mode[1]; p.masukan = Vector2(mode[2], 0); await t.tunggu(1.5); var L := []; for i in p.get_slide_collision_count(): var c := p.get_slide_collision(i); L.append([c.get_collider(), c.get_normal(), c.get_position(), c.get_depth()])
		print(mode, " pindah ", p.global_position - a, " laju ", p.laju, " arah ", p.arah, " ", L)
	t.cek("motor lepas dari celah sempit", p.global_position.distance_to(Vector3(-477.8486, 0, -767.6343)) > 3.0, p.global_position); u.kontrol.set_process(true)
func sangkut2() -> void:   # titik dekat rumah tempat robot cerita pernah berhenti
	var p: Pemain = u.pemain; di("rumah"); await t.tunggu(1.0); var m := Kendaraan.buat("bebek", u.dunia.gabung, Color.RED); u.add_child(m); m.global_position = p.global_position + Vector3(1.2, 0, 0); m.set_meta("milik", true); m.keras(true); u.parkir.append(m); await _naiki(m); u.kontrol.set_process(false)
	for w in [[1121.662, 528.9292, 1.533]]:
		p.global_position = Vector3(w[0], .1, w[1]); p.y = 0; p.arah = w[2]; p.laju = 0; p.reset_physics_interpolation(); await t.tunggu(.3)
		for mode in [[1, 0, -.23], [0, 1, -.23], [0, 1, 1.0], [1, 0, -1.0], [1, 0, 1.0], [1, 0, 0]]:
			var a := p.global_position; p.gas = mode[0]; p.rem_ = mode[1]; p.masukan = Vector2(mode[2], 0); await t.tunggu(1.5); var L := []; for i in p.get_slide_collision_count(): var c := p.get_slide_collision(i); var k := Tabrakan.pemilik(c.get_collider()); L.append([c.get_collider(), k.jenis if k else "", k.global_position if k else 0, c.get_normal(), c.get_position()])
			print(mode, " pindah ", p.global_position - a, " laju ", p.laju, " arah ", p.arah, " ", L)
	for k in u.parkir: if k.global_position.distance_to(p.global_position) < 12: print("parkir ", k.jenis, " ", k.global_position)
func tepi() -> void:   # semua titik jemput harus di pinggir jalan, bukan di lapangan
	var p: Pemain = u.pemain; var R: Tarikan = u.tarikan; u.lalu.atur(0); var g: Dictionary = u.dunia.D.gps; var J := []; for q: Vector2 in R._tepi:
		var b := 1e9; for x in g.e: var a := Vector2(g.n[x[0]][0], g.n[x[0]][1]); var c := Vector2(g.n[x[1]][0], g.n[x[1]][1]); b = minf(b, Geometry2D.get_closest_point_to_segment(q, a, c).distance_to(q))
		J.append(b)
	J.sort(); print("titik ", J.size(), " jarak ke jalan: ", J[0], " / ", J[J.size() / 2], " / ", J[-1])
	R.acak.seed = 11; for i in 8:
		var q: Vector2 = R._tepi[R.acak.randi() % R._tepi.size()]; u.dunia.siapkan(q); u.pindah(Vector3(q.x, .1, q.y), 0); for k in 60: await t.tunggu(.1); if k > 8 and not u.dunia.sibuk(): break
		var gx := p.global_position; u.tandai(gx, "x"); u.yaw = i * .8; u.pitch = -.6; u._diam_kamera = -9; await t.tunggu(.6); print("tepi", i, " ", gx, " ", u.nama_di(q), " tinggi ", p.y); await jepret("tepi%d" % i)
## cari tanah kosong di pinggir trotoar untuk kios: [nama, x, z, radius, dalam/2, lebar/2]
const MAU := [["spbu_l", 300, 120, 700, 4.9, 6.5], ["spbu_c", 1700, 900, 700, 4.9, 6.5], ["spbu_k", -2300, -300, 700, 4.9, 6.5], ["spbu_m", -1450, -2000, 700, 4.9, 6.5], ["spbu_a", -6380, 1900, 900, 4.9, 6.5], ["spbu_w", -4500, 900, 900, 4.9, 6.5], ["atm_l", 60, 10, 160, .95, .95], ["atm_m", 1130, 600, 170, .95, .95], ["atm_c", 1900, 960, 220, .95, .95], ["atm_u", -440, -760, 160, .95, .95], ["atm_t", -1500, -2270, 200, .95, .95], ["atm_a", -6440, 2640, 260, .95, .95], ["atm_k", -2400, -600, 260, .95, .95], ["baju_m", 1240, 660, 260, 1.6, 2.2], ["baju_c", 1750, 900, 260, 1.6, 2.2], ["baju_t", -1560, -2230, 260, 1.6, 2.2], ["pangkas_m", 1050, 600, 240, 1.6, 2.2], ["pangkas_t", -1450, -2150, 260, 1.6, 2.2], ["konter", 1480, 780, 260, 1.6, 2.2], ["cuci", -140, 40, 220, 1.6, 2.2], ["kopi_t", -1420, -2050, 260, 1.6, 2.2], ["warung_a", -6400, 2300, 420, 1.6, 2.2], ["laundry_u", -420, -700, 220, 1.6, 2.2], ["kelontong_k", -2650, 60, 320, 1.6, 2.2], ["kos_u", -480, -820, 280, 2.2, 2.4], ["petak_t", -1380, -1950, 300, 2.2, 2.4], ["vila_a", -6420, 2450, 420, 2.2, 2.4]]
func _tenang() -> void:
	for k in 40:
		if not u.dunia.sibuk(): return
		await t.tunggu(.1)
func cari_kios() -> void:
	u.lalu.atur(0); var R: Tarikan = u.tarikan; var W := get_viewport().world_3d.direct_space_state; var pakai := []; var argu := OS.get_environment("HANYA")
	for m in MAU:
		if argu != "" and m[0] not in argu.split(","): continue
		var c := Vector2(m[1], m[2]); var T := R._tepi.filter(func(q): return q.distance_to(c) < m[3]); T.sort_custom(func(a, b): return a.distance_to(c) < b.distance_to(c)); var L := []; var a_ := c * 9
		for q: Vector2 in T:
			if L.size() >= 3: break
			if q.distance_to(a_) > 70.0: a_ = q; u.dunia.siapkan(q, 200.0); u.pindah(Vector3(q.x, .1, q.y), 0); await t.tunggu(.25); await _tenang()
			var j: Vector2 = u.cerita.jaring.get_point_position(u.cerita.jaring.get_closest_point(q)); var d := Vector2.ZERO
			for r in u.dunia.D.jalan_kaki: for i in r.size() - 1: var s := Vector2(r[i][0], r[i][1]); var e := Vector2(r[i + 1][0], r[i + 1][1]); if Geometry2D.get_closest_point_to_segment(q, s, e).distance_to(q) < .3: d = (e - s).normalized()
			if d == Vector2.ZERO: continue
			var n := Vector2(-d.y, d.x); if (j - q).dot(n) > 0: n = -n   # menjauhi jalan
			for z in [1.9, 2.5, 3.2, 4.2]:
				var p: Vector2 = q + n * (z + m[4]); var h := atan2(n.y, -n.x); var y: float = u.dunia.tinggi_di(p.x, p.y, 1.0); var rata := true
				for x in [-1, 0, 1]: for l in [-1, 0, 1]: var o: Vector2 = p + n * x * (m[4] + .3) + d * l * (m[5] + .3); if absf(u.dunia.tinggi_di(o.x, o.y, 1.0) - y) > .10: rata = false
				if not rata: continue
				var b := BoxShape3D.new(); b.size = Vector3(m[4] * 2 + 1.6, 2.6, m[5] * 2 + .8); var s := PhysicsShapeQueryParameters3D.new(); s.shape = b; s.collision_mask = 2 | 16 | 32 | 4; s.transform = Transform3D(Basis(Vector3.UP, h), Vector3(p.x, y + 1.75, p.y) + Vector3(-n.x, 0, -n.y) * .8)
				if not W.intersect_shape(s, 1).is_empty() or not W.intersect_ray(PhysicsRayQueryParameters3D.create(Vector3(p.x, y + 40, p.y), Vector3(p.x, y + .4, p.y))).is_empty(): continue
				if u.dunia.D.parkir.any(func(v): return Vector2(v[0], -v[1]).distance_to(p) < m[5] + 2.6) or u.dunia.D.gerobak.any(func(v): return Vector2(v[0], v[1]).distance_to(p) < m[5] + 2.5) or pakai.any(func(v): return v.distance_to(p) < 9.0) or u.GEDUNG.keys().any(func(k): return u.dunia.di_lahan(k, Vector3(p.x, 0, p.y), 2.5)): continue
				var tutup := false; for l in [-1.0, -.4, 0, .4, 1.0]: for tg in [.7, 1.6]: var o: Vector2 = p + d * l * m[5]; var f := o - n * 7.5; if not W.intersect_ray(PhysicsRayQueryParameters3D.create(Vector3(f.x, y + tg, f.y), Vector3(o.x, y + tg, o.y), 2 | 16 | 32)).is_empty(): tutup = true
				if tutup: continue
				L.append([snappedf(p.x, .01), snappedf(p.y, .01), snappedf(y, .01), snappedf(h, .001), roundi(p.distance_to(c))]); break
		if L.size(): pakai.append(Vector2(L[0][0], L[0][1]))
		print("KIOS ", m[0], " ", L)
func ke_kios(id: String, l := Vector3(2.0, 0, .3)) -> Niaga.Kios: var k: Niaga.Kios = u.niaga.K[id]; u.pindah(k.T * l, k.g.rotation.y + PI); u.dunia.siapkan(Vector2(k.P.x, k.P.z), 200.0); return k
func lc(n: String) -> void:   # ketuk baris laci, digulir dulu kalau perlu
	var b: Button = u.pilih_.tombol[n]; u.pilih_.gulir.ensure_control_visible(b); await t.tunggu(.15); await tb(b); await t.tunggu(.2)
func plh(i: int) -> void: var B: Array = u.pilih_.find_children("*", "Button", true, false); await tb(B[i]); await t.tunggu(.25)
func niaga() -> void:
	var V: Dictionary = u.cerita.V; u.nasib.jam = 10.0; ke_kios("atm_m", Vector3(.9, 0, 0)); await t.tunggu(1.0); t.cek("tombol ATM", u.aksi.size() and u.aksi[0] == "ATM", u.aksi); await tk("aksi"); await t.tunggu(.3); await lc("s100000"); t.cek("setor 100 ribu", V.uang == 100000 and V.bank == 100000, [V.uang, V.bank]); await lc("t_semua"); t.cek("tarik semua", V.uang == 200000 and V.bank == 0, [V.uang, V.bank]); await lc("s_semua"); t.cek("setor semua", V.uang == 0 and V.bank == 200000); await tb(u.pilih_.tutup_); await t.tunggu(.3)
	u.cerita.ubah("uang", 100000); u.cerita.ubah("bank", 2300000); ke_kios("cuci"); await t.tunggu(1.0); t.cek("usaha dijual", u.aksi.size() and u.aksi[0] == "Beli", u.aksi); await tk("aksi"); await t.tunggu(.3); await plh(0); t.cek("usaha terbeli, dompet dulu lalu bank", V.punya.has("cuci") and V.uang == 0 and V.bank == 800000, [V.uang, V.bank, V.punya]); t.cek("papan dijual hilang", not u.niaga.K.cuci.papan.visible)
	u.nasib.hari += 2; t.cek("uang usaha dua hari", u.niaga.terkumpul("cuci") == 480000, u.niaga.terkumpul("cuci")); u.nasib.hari += 9; t.cek("menumpuk paling lama lima hari", u.niaga.terkumpul("cuci") == 1200000, u.niaga.terkumpul("cuci")); await t.tunggu(.5); await tk("aksi"); await t.tunggu(.3); await lc("ambil"); t.cek("uang usaha masuk dompet", V.uang == 1200000 and u.niaga.terkumpul("cuci") == 0, V.uang); await lc("naik"); t.cek("usaha naik tingkat", int(V.punya.cuci.lv) == 2 and u.niaga.hasil_sehari("cuci") == 336000 and V.uang == 300000, [V.punya, V.uang]); await tb(u.pilih_.tutup_); await t.tunggu(.3)
	u.niaga.minta("cuci", 400000); await t.tunggu(.2); await plh(0); t.cek("uang keamanan dibayar", V.uang == 600000 and V.koneksi == 1, [V.uang, V.koneksi])
	u.cerita.ubah("bank", 5000000); ke_kios("kos_u", Vector3(2.9, 0, 1.1)); await t.tunggu(1.0); await tk("aksi"); await t.tunggu(.3); await plh(0); t.cek("kos terbeli", V.punya.has("kos_u")); await t.tunggu(.5); u.nasib.tenaga = 40; var h: float = u.nasib.total(); t.cek("masuk kos", u.aksi.size() and u.aksi[0] == "Masuk", u.aksi); await tk("aksi"); await t.tunggu(.3); await lc("tidur"); await t.tunggu(1.5); t.cek("tidur di kos sendiri", u.nasib.total() > h + 3 and u.pemain.global_position.distance_to(u.niaga.K.kos_u.P) < 6, [u.nasib.total() - h, u.pemain.global_position.distance_to(u.niaga.K.kos_u.P)])
	var s := Cerita.baca(u.cerita.berkas); t.cek("bank dan usaha tersimpan", int(s["var"].bank) == int(V.bank) and s["var"].punya.has("cuci") and s["var"].punya.has("kos_u"), s["var"].punya); u.cerita.bebas(); V = u.cerita.V; t.cek("bank dan usaha dimuat lagi", int(V.punya.cuci.lv) == 2 and V.bank > 0 and not u.niaga.K.cuci.papan.visible)
	u.cerita.ubah("uang", 1000000 - V.uang); var bk: int = V.bank; u.nasib.jam = 12.0; u.hukum.bintang = 3; await u.hukum.tertangkap(); t.cek("tertangkap: dompet berkurang, bank utuh", V.uang == 760000 and V.bank == bk, [V.uang, V.bank]); await u.pingsan("uji"); t.cek("rumah sakit: dompet berkurang, bank utuh", V.uang == 669000 and V.bank == bk, [V.uang, V.bank])
	u.nasib.jam = 23.0; ke_kios("baju_m", Vector3(3.2, 0, .3)); await t.tunggu(3.5); t.cek("malam toko tutup", not u.niaga.K.baju_m.buka and u.aksi.is_empty() and not u.niaga.K.baju_m.badan_pintu.disabled, u.aksi)
func gaya() -> void:
	var V: Dictionary = u.cerita.V; u.cerita.ubah("uang", 800000); u.nasib.jam = 10.0; ke_kios("baju_m"); await t.tunggu(1.0); t.cek("toko baju buka, ada penjaga", u.niaga.K.baju_m.o != null and u.aksi.size() and u.aksi[0] == "Belanja", u.aksi); await tk("aksi"); await t.tunggu(.4)
	await lc("baju_flanel"); t.cek("mencoba flanel belum bayar", u.gaya.G().baju == "flanel" and V.uang == 1000000 and u.gaya._total() == 165000, [u.gaya.G().baju, V.uang]); await lc("bayar"); t.cek("beli flanel", V.gaya.baju == "flanel" and V.uang == 835000 and "flanel" in V.gaya.punya, [V.gaya, V.uang])
	await lc("wb2"); await lc("wc2"); await lc("topi_snap"); await lc("mata_hitam"); await lc("masker_kain"); t.cek("tiga barang masih dicoba", V.uang == 835000 and u.gaya._total() == 170000, u.gaya._total()); await jepret("toko_baju"); await lc("bayar"); t.cek("topi, kacamata, masker", V.gaya.topi == "snap" and V.gaya.mata == "hitam" and V.gaya.masker == "kain" and V.uang == 665000, [V.gaya, V.uang]); t.cek("warna baju", int(V.gaya.w) == 2)
	await lc("masker_"); await lc("baju_kaos"); await lc("baju_batik"); await tb(u.pilih_.tutup_); await t.tunggu(.3); t.cek("keluar tanpa bayar: batik dilepas", V.gaya.baju == "flanel" and "batik" not in V.gaya.punya and V.uang == 665000 and V.gaya.masker == "", [V.gaya, V.uang])
	ke_kios("pangkas_m"); await t.tunggu(1.0); t.cek("tukang pangkas", u.aksi.size() and u.aksi[0] == "Pangkas", u.aksi); await tk("aksi"); await t.tunggu(.4); await lc("r_cepak"); await lc("r_undercut"); await lc("cat2"); t.cek("coba potongan: uang utuh", V.uang == 665000 and u.gaya.G().rambut == "undercut", V.uang); await jepret("pangkas"); await lc("batal"); t.cek("batal kembali seperti tadi", u.gaya.G().rambut == "asli" and int(u.gaya.G().cat) == 0)
	await lc("r_undercut"); await lc("cat2"); await lc("bayar"); t.cek("undercut dan cat dibayar", V.gaya.rambut == "undercut" and int(V.gaya.cat) == 2 and V.uang == 560000, V.uang); await tb(u.pilih_.tutup_); await t.tunggu(.3); var s := Cerita.baca(u.cerita.berkas); t.cek("penampilan tersimpan", s["var"].gaya.rambut == "undercut" and "snap" in s["var"].gaya.punya); t.cek("topi terpasang lagi", V.gaya.topi == "snap" and u.gaya.pasangan.topi[1].visible)
	u.hukum.bintang = 2; u.hukum.lihat = 5.0; ke_kios("pangkas_m"); await t.tunggu(.8); u.hukum.lihat = 5.0; await tk("aksi"); await t.tunggu(.4); u.hukum.lihat = 5.0; await lc("r_botak"); await lc("bayar"); u.hukum.lihat = 5.0; await tb(u.pilih_.tutup_); await t.tunggu(.3); t.cek("penampilan baru mengecoh polisi", u.hukum.bintang == 0, u.hukum.bintang)
	var n: float = V.nama; u.hukum.aktif = true; u.hukum.salah(1, 5, Vector3(9000, 0, 0), 1); var a: float = n - V.nama; u.gaya.atur("masker", "kain"); n = V.nama; u.hukum.salah(1, 5, Vector3(9000, 0, 0), 1); t.cek("masker menyamarkan nama", n - V.nama < a, [a, n - V.nama]); u.pemain.taruh(Vector3(1114.1, .25, 554.4), 0); await t.tunggu(.6); t.cek("lemari di kamar", u.aksi.size() and u.aksi[0] == "Ganti baju", u.aksi)
## layar bikin tokoh: dari menu, dari lemari, tiga tubuh, nama masuk cerita
func tokoh() -> void:
	var c: Cerita = u.cerita; DirAccess.remove_absolute(c.berkas); DirAccess.remove_absolute(c.berkas + ".bak"); c.buka_menu(); await t.tunggu(.3); var B: Array = c.menu.find_children("*", "Button", true, false); await ketuk(B[0].get_global_rect().get_center()); await t.tunggu(.8)
	var p: Pencipta = u.pilih_ as Pencipta; t.cek("layar bikin tokoh terbuka", p != null and get_viewport().disable_3d); if p == null: return
	await jepret("cipta1"); t.cek("wajah awal kulit sawo matang", int(p.g.kulit) == 3); await ltk(p, "d2"); await t.tunggu(.4); t.cek("ganti tubuh cewek", p.orang.jenis == "pp_3"); p.nama_.text = "sari ayu99"; p.nama_.text_changed.emit(p.nama_.text); t.cek("nama dirapikan", p.g.nama == "Sari ayu", p.g.nama); await ltk(p, "l_muka"); await ltk(p, "mancung+"); await ltk(p, "mancung+"); t.cek("ukuran muka", p.g.muka.mancung == .5, p.g.muka); await t.tunggu(.6); await jepret("cipta2")
	await ltk(p, "l_rambut"); await ltk(p, "kerudung"); await t.tunggu(.6); await jepret("cipta3"); await ltk(p, "kerudung"); await ltk(p, "r_ekor"); await t.tunggu(.5); await jepret("cipta4"); await ltk(p, "l_badan"); await ltk(p, "gemuk+"); await ltk(p, "w3"); await t.tunggu(.8); await jepret("cipta5")
	await ltk(p, "l_dasar"); for i in 6: p.acak(); await get_tree().process_frame
	p.g.dasar = 2; p.g.nama = "Sari"; p.g.rambut = "ekor"; p.g.topi = ""; p.g.jenggot = "asli"; var g := p.g.duplicate(true); await tb(p.laci.tutup_); await t.tunggu(.8); t.cek("hidup mulai dengan tokoh pilihan", c.V.gaya.nama == "Sari" and c.V.gaya.rambut == "ekor" and int(c.V.gaya.dasar) == 2 and not get_viewport().disable_3d, c.V.gaya); t.cek("tubuhnya terpasang", u.pemain.orang.jenis == "pp_3", u.pemain.orang.jenis); t.cek("tersimpan", Cerita.baca(c.berkas).get("var", {}).get("gaya", {}).get("nama", "") == "Sari")
	t.cek("sapaan", Gaya.sapa("Serius, Bang? Kata Mas Hendra, Abang alumni. Loh, Bang Dika!") == "Serius, Kak? Kata Mas Hendra, Kakak alumni. Loh, Kak Sari!", Gaya.sapa("Serius, Bang? Kata Mas Hendra, Abang alumni. Loh, Bang Dika!")); t.cek("kalimat sendiri tidak diubah", Gaya.sapa("Ada perlu apa, Bang?", true) == "Ada perlu apa, Bang?")
	c._henti()
	c.aktif = false; u.kontrol.visible = true; u.pemain.taruh(Vector3(1114.1, .25, 554.4), 0); await t.tunggu(.6); await tk("aksi"); await t.tunggu(.4); await lc("rupa"); await t.tunggu(.6); p = u.pilih_ as Pencipta; t.cek("ubah tokoh dari lemari", p != null and not p.bebas_rambut()); if p == null: return
	await ltk(p, "k5"); await tb(p.laci.tutup_); await t.tunggu(.5); t.cek("kulit berubah, laci lemari kembali", int(c.V.gaya.kulit) == 6 and u.pilih_ is Laci and g.nama == c.V.gaya.nama, c.V.gaya); await tb(u.pilih_.tutup_); await t.tunggu(.4); t.cek("kembali main", u.pilih_ == null and u.kontrol.visible)
	for i in 3: u.gaya.atur("dasar", i); await t.tunggu(.3); t.cek("tubuh %d bisa jalan" % i, u.pemain.orang.is_inside_tree() and u.pemain.orang.luwes != null)
func ltk(p: Pencipta, k: String) -> void:
	var b: Button = p.laci.tombol[k]; var gl := p.laci.gulir
	if gl.is_ancestor_of(b): gl.ensure_control_visible(b); await get_tree().process_frame; await get_tree().process_frame
	await ketuk(b.get_global_rect().get_center()); await get_tree().process_frame; await get_tree().process_frame
func radio() -> void:
	var m: Kendaraan = u.parkir.filter(func(k): return k.dua)[0]; u.pemain.taruh(m.global_position + Vector3(.8, 0, .3), 0); await t.tunggu(.6); u.radio.pilih = 1; u.tekan("naik"); await t.tunggu(3.0); t.cek("radio menyala di motor", u.radio._kuat > .3 and u.radio.P.playing and u.radio._main.begins_with("koplo"), [u.radio._kuat, u.radio._main]); var n: String = u.radio._main; await tk("radio"); await t.tunggu(.4); t.cek("ganti stasiun", u.radio._main.begins_with("cadas") and u.radio._main != n, u.radio._main)
	u.radio.kabar("curi", "Motor matic"); u.radio._jeda = 0; u.radio.antre[0][2] = 0; await t.tunggu(.3); t.cek("kabar ulah pemain disiarkan", u.radio.teks != "" and "motor matic" in u.radio.teks and u.radio.papan.visible, u.radio.teks); await jepret("radio"); for i in 3: await tk("radio"); await t.tunggu(.2)
	t.cek("radio mati", u.radio.pilih == 0); await t.tunggu(1.0); t.cek("sunyi", not u.radio.P.playing); for j in Radio.ULAH: u.radio.kabar(j, "Contoh"); t.cek("kalimat " + j, "%" not in u.radio.antre[-1][1], u.radio.antre[-1][1])
func kios_foto() -> void:
	u.lalu.atur(0); u.kontrol.get_parent().visible = false; u.nasib.jam = 10.0; var L: Array = OS.get_environment("HANYA").split(",") if OS.get_environment("HANYA") != "" else Niaga.TOKO.keys()
	for id in L: var k := ke_kios(id, Vector3(6.5, 0, 4.5)); await t.tunggu(1.2); u.set_process(false); u.kamera.fov = 60; var kp := Vector3(6.4, 1.9, .4) if OS.get_environment("DEPAN") != "" else Vector3(7.0, 2.3, 4.2); u.kamera.look_at_from_position(k.T * kp, k.T * Vector3(0, 1.3, 0)); await t.tunggu(.3); await jepret("k_" + id); u.set_process(true)
func kios_cek() -> void:   # tiap kios harus bisa didatangi: tidak ada bangunan di depan atau menimpanya
	u.lalu.atur(0); var W := get_viewport().world_3d.direct_space_state
	for id in Niaga.TOKO:
		var k := ke_kios(id, Vector3(4, 0, 0)); await t.tunggu(.25); await _tenang(); await t.tunggu(.15); var L := []
		for a in [[Vector3(7, 1.2, 0), Vector3(1.9, 1.2, 0)], [Vector3(6, 1.2, 1.2), Vector3(1.9, 1.2, .8)], [Vector3(6, 1.2, -1.2), Vector3(1.9, 1.2, -.8)], [Vector3(2.4, 30, 0), Vector3(2.4, .4, 0)], [Vector3(0, 30, 0), Vector3(0, 3.4, 0)]]:
			var h := W.intersect_ray(PhysicsRayQueryParameters3D.create(k.T * a[0], k.T * a[1], 2 | 16 | 32)); L.append("" if h.is_empty() else "%s %.1f" % [h.collider.name, h.position.distance_to(k.T * a[0])])
		t.cek("kios " + id, L.count("") == 5, L)
func rampok() -> void:
	var V: Dictionary = u.cerita.V; var H: Hukum = u.hukum; H.aktif = true; u.kelahi.aktif = true; u.nasib.jam = 12.0; u.cerita.ubah("uang", -V.uang); ke_kios("konter"); await t.tunggu(1.0); t.cek("tangan kosong: tetap Beli", u.aksi.size() and u.aksi[0] == "Beli", u.aksi)
	u.kelahi.beri("pistol", 12); u.kelahi.pakai = "pistol"; u.kelahi._pasang(); await t.tunggu(1.0); t.cek("bersenjata: Rampok", u.aksi.size() and u.aksi[0] == "Rampok", u.aksi); await tk("aksi"); await t.tunggu(.3); await plh(0); await t.tunggu(1.6); var k: Niaga.Kios = u.niaga.K.konter; t.cek("kasir angkat tangan, tas terisi", k.o.luwes.angkat > .9 and u.sampingan.judul == "Mengisi tas" and u.sampingan.papan.visible, [k.o.luwes.angkat, u.sampingan.judul]); await jepret("rampok"); await t.tunggu(6.5); t.cek("uang laci masuk dompet", V.uang >= 470000 and u.niaga.merampok == "", V.uang); await t.tunggu(2.5); t.cek("polisi langsung mencari", H.bintang >= 3, H.bintang)
	t.cek("tidak bisa dirampok lagi", u.aksi.is_empty(), u.aksi); H.bersihkan(); H.aktif = false; u.pindah(k.T * Vector3(16, 0, 0), 0); await t.tunggu(2.5); t.cek("toko tutup sesudah dirampok", not k.buka); u.nasib.hari += 3; await t.tunggu(1.0); t.cek("dua hari kemudian buka lagi", k.buka); H.aktif = true
	u.kelahi.beri("pipa", 1); u.kelahi.pakai = "pipa"; ke_kios("pangkas_m"); var a: int = V.uang; await t.tunggu(1.0); await tk("aksi"); await t.tunggu(.3); await plh(0); await t.tunggu(2.0); u.pindah(u.niaga.K.pangkas_m.T * Vector3(9, 0, 0), 0); await t.tunggu(.5); t.cek("kabur duluan: dapat sebagian", V.uang > a and V.uang < a + 120000, V.uang - a)
func blokade() -> void:
	var H: Hukum = u.hukum; H.aktif = true; u.nasib.jam = 12.0; u.nasib.sehat = 100; u.lalu.atur(0); var p: Pemain = u.pemain; var i := 0; var best := 0.0; for r in u.lalu.rute.size(): if u.lalu.rute[r].get_baked_length() > best: best = u.lalu.rute[r].get_baked_length(); i = r
	var c: Curve3D = u.lalu.rute[i]; var s := best * .4; var m: Kendaraan = u.parkir.filter(func(k): return not k.dua and not k.garpu)[0]; p.taruh(m.to_global(p.sisi_pintu(m)), 0); await t.tunggu(.3); u.dekat = m; u.tekan("naik"); for z in 80: await t.tunggu(.1); if p.motor and p.urusan == "": break
	t.cek("sudah di mobil", p.motor != null, [m.jenis, m.position, m.get_meta_list(), p.urusan, p.global_position, u.kontrol.teks_pesan, u.aksi]); H.naikkan(4); var ada := false; var foto_ := false
	for z in 60 * 26:
		s += 13.0 / 60; var A := c.sample_baked(s); var B := c.sample_baked(s + 2); p.arah = atan2(-(B.z - A.z), B.x - A.x); p.y = u.dunia.tinggi_di(A.x, A.z, p.y + .5); p.global_position = Vector3(A.x, p.y + .05, A.z); p.laju = 13.0; u.nasib.sehat = 100; H.pegang = 0; await get_tree().physics_frame
		var L := H.U.filter(func(x): return x.blok); if L.size(): ada = true; if L[0].k.position.distance_to(p.global_position) < 42.0 and not foto_: foto_ = true; break
	t.cek("blokade dua mobil di bintang 4", ada and H.U.filter(func(x): return x.blok).size() == 2, H.U.map(func(x): return [x.k.jenis, x.blok])); t.cek("mendekati blokade", foto_); await jepret("blokade"); H.bersihkan(); H.naikkan(5); await t.tunggu(5.0); t.cek("tim khusus di bintang 5", H.U.any(func(x): return x.khusus), H.U.map(func(x): return [x.k.jenis, x.khusus])); t.cek("satuan tidak berlebihan", H.U.size() <= 6, H.U.size())
	p.laju = 0; p.turun(); for z in 60 * 40: await get_tree().physics_frame; u.nasib.sehat = 100; H.pegang = 0; if H.U.any(func(x): return x.khusus and x.o and x.o.has_meta("pistol") and x.o.global_position.distance_to(p.global_position) < 14): break
	var X := H.U.filter(func(x): return x.khusus and x.o); t.cek("tim khusus turun dan membidik", X.size() > 0, H.U.size()); if X.size(): var g: Vector3 = X[0].o.global_position - p.global_position; u.yaw = atan2(-g.x, -g.z); u._yaw = u.yaw; await t.tunggu(.4); await jepret("khusus")
	H.bersihkan()
func kabur() -> void:   # seberapa susah lolos di tiap bintang: bintang 1-2 cukup jalan 14 m/dtk, bintang 3-4 harus ngebut 24 m/dtk
	var H: Hukum = u.hukum; H.aktif = true; u.nasib.jam = 12.0; u.lalu.atur(0); var p: Pemain = u.pemain; var i := 0; var best := 0.0
	for r in u.lalu.rute.size(): if u.lalu.rute[r].get_baked_length() > best: best = u.lalu.rute[r].get_baked_length(); i = r
	var c: Curve3D = u.lalu.rute[i]; var m: Kendaraan = u.parkir.filter(func(k): return not k.dua and not k.garpu)[0]; p.taruh(m.to_global(p.sisi_pintu(m)), 0); await t.tunggu(.3); u.dekat = m; u.tekan("naik")
	for z in 80: await t.tunggu(.1); if p.motor and p.urusan == "": break
	var hasil := []
	for b in [1, 2, 3, 4]:
		var laju_ := 14.0 if b < 3 else 24.0; var s := best * .1; H.bersihkan(); H.naikkan(b); u.nasib.sehat = 100; var n := 0; var maks := 0; var dilihat := 0
		while H.bintang > 0 and n < 60 * 100 and not H._sidang:
			s = fmod(s + laju_ / 60, best * .9); var A := c.sample_baked(s); var B := c.sample_baked(s + 2); p.arah = atan2(-(B.z - A.z), B.x - A.x); p.y = u.dunia.tinggi_di(A.x, A.z, p.y + .5); p.global_position = Vector3(A.x, p.y + .05, A.z); p.laju = laju_; await get_tree().physics_frame; n += 1; maks = maxi(maks, H.bintang); dilihat += int(H.tahu)
		hasil.append([b, "lolos" if H.bintang == 0 and not H._sidang else "belum", n / 60, "puncak", maks, "terlihat", dilihat / 60, "sehat", int(u.nasib.sehat)]); if H._sidang: await terang(); break
	print("KABUR ", hasil); t.cek("bintang satu dan dua gampang ditinggal", hasil.size() > 1 and hasil[0][1] == "lolos" and hasil[1][1] == "lolos", hasil); t.cek("bintang tiga bisa lolos kalau ngebut", hasil.size() > 2 and hasil[2][1] == "lolos", hasil); H.bersihkan(); H.aktif = false
func ke_orang(id: String) -> void: var S: Sampingan = u.sampingan; var P: Vector3 = S.K[id].P; u.pindah(P + Vector3(1.4, 0, 0), 0); u.dunia.siapkan(Vector2(P.x, P.z), 200.0); await t.tunggu(1.3)
func balap() -> void:
	var S: Sampingan = u.sampingan; var V: Dictionary = u.cerita.V; var p: Pemain = u.pemain; u.hukum.aktif = false; u.tabrakan.bisa_lempar = false; u.nasib.jam = 21.0; u.nasib.segar(true); u.cerita.ubah("uang", 1000000 - V.uang); u.lalu.atur(10); await ke_orang("balap_c"); t.cek("orangnya ada malam hari", S.K.balap_c.o != null and u.aksi.size() and u.aksi[0] == "Bicara", u.aksi); await jepret("orang"); var m := Kendaraan.buat("matic", u.dunia.gabung, Color(.5, .05, .05)); u.add_child(m); m.set_meta("milik", true); u.parkir.append(m); m.global_position = p.global_position + Vector3(0, 0, 1.0); await t.tunggu(.6); u.tekan("naik"); for z in 60: await t.tunggu(.1); if p.motor and p.urusan == "": break
	await t.tunggu(.3); await tk("aksi"); await t.tunggu(.3); await plh(1); await t.tunggu(1.5); t.cek("balapan siap: tiga lawan, taruhan dibayar", S.jenis == "balap" and S.L.size() == 3 and V.uang == 800000, [S.tahap, S.L.size(), V.uang]); await jepret("hitung"); for z in 40: await t.tunggu(.1); if S.tahap == "lomba": break
	var c: Curve3D = S.D.c; var n: float = S.D.m; var s: float = S._jauh_pemain(); var jepret_ := false; var tm := 0
	while S.jenis == "balap" and tm < 60 * 200:
		tm += 1; s = minf(s + 15.6 / 60, n - 1.0); var A := c.sample_baked(s); var B := c.sample_baked(s + 1.0); p.arah = atan2(-(B.z - A.z), B.x - A.x); p.y = u.dunia.tinggi_di(A.x, A.z, p.y + .5); p.global_position = Vector3(A.x, p.y + .05, A.z); p.laju = 15.6; await get_tree().physics_frame
		if s > 90 and not jepret_: jepret_ = true; await jepret("lomba")
		if tm % 900 == 0 and S.L.size(): print("OK    lawan ", S.L.map(func(x): return [roundi(x.s), snappedf(x.v, .1)]), " pemain ", roundi(s), " dari ", roundi(n))
	t.cek("balapan selesai, hasil dibayar", S.jenis == "" and S.L.is_empty(), [V.uang, tm / 60, V.jalanan]); t.cek("hadiah masuk akal", int(V.uang) in [800000, 1000000, 1400000], V.uang)
	S._balap("balap_c", 50000); await t.tunggu(6.0); p.laju = 0; tm = 0; for x in S.L: x.s += S.D.m - 330.0
	while S.jenis == "balap" and S.L.size() and not S.L[0].sampai and tm < 60 * 160: tm += 1; await get_tree().physics_frame
	t.cek("lawan sampai sendiri ke garis akhir", S.L.size() and S.L[0].sampai, [tm / 60, S.D.get("m"), S.L.map(func(x): return roundi(x.s))]); S.bubar()
func jalanan() -> void:
	var S: Sampingan = u.sampingan; var V: Dictionary = u.cerita.V; var p: Pemain = u.pemain; u.hukum.aktif = true; u.nasib.jam = 16.0; u.nasib.segar(true); u.lalu.atur(0); u.cerita.ubah("uang", 2000000 - V.uang); V.nama = 50
	await ke_orang("paket_l"); for z in 3: await get_tree().process_frame   # tombol aksi dihitung per gambar; di mode foto gambarnya jarang
	t.cek("titipan", u.aksi.size() and u.aksi[0] == "Bicara", u.aksi); await tk("aksi"); await t.tunggu(.3); await plh(0); t.cek("paket diterima", S.jenis == "paket" and S.tuju != null, S.D); S.D.razia = false; var up: int = S.D.upah; await t.tunggu(.4); await jepret("paket"); u.pindah(S.tuju + Vector3(2, 0, 0), 0); await t.tunggu(1.5); t.cek("paket sampai, dibayar", S.jenis == "" and V.uang == 2000000 + up and V.jahat >= 6, [V.uang, up])
	S._paket("paket_l"); S.D.razia = true; u.pindah(S.tuju + Vector3(30, 0, 0), 0); await t.tunggu(8); t.cek("razia membawa polisi", u.hukum.bintang >= 2, u.hukum.bintang); var Z: Array = u.dunia.D.tempat.polsek.titik.lepas; u.hukum.bersihkan(); u.pindah(Vector3(Z[0], Z[1], Z[2]), 0); await t.tunggu(.8); t.cek("bisa lapor polisi", u.aksi.size() and u.aksi[0] == "Lapor", u.aksi); await tk("aksi"); t.cek("lapor: nama naik", S.jenis == "" and S.jumlah("lapor") == 1, V.jalanan)
	u.nasib.jam = 10.0; await ke_orang("utang_c"); await tk("aksi"); await t.tunggu(.3); await plh(0); t.cek("tagihan diterima", S.jenis == "utang", S.D); u.pindah(S.tuju + Vector3(1.2, 0, 0), 0); await t.tunggu(1.2); t.cek("tombol Tagih", u.aksi.size() and u.aksi[0] == "Tagih", u.aksi); await tk("aksi"); await t.tunggu(.4); await jepret("tagih"); var a: int = V.uang; var n: int = S.D.n; await plh(2); t.cek("dibayarkan dari dompet", V.uang == a - n and S.tahap == "balik", [V.uang, S.tahap]); await ke_orang("utang_c"); t.cek("tombol Setor", u.aksi.size() and u.aksi[0] == "Setor", u.aksi); await tk("aksi"); await t.tunggu(.3); await plh(0); t.cek("bagian seperempat", V.uang == a - n + int(n * .25 / 1000) * 1000 and S.jumlah("utang") == 1, [V.uang, V.jalanan])
	S._utang("utang_c"); u.pindah(S.tuju + Vector3(1.2, 0, 0), 0); await t.tunggu(1.2); S.D.o = Sampingan.PENGUTANG[3]; S._ancam(); await t.tunggu(1.5); t.cek("diancam: temannya datang", S.tahap == "ribut" and u.kelahi.ada_lawan(), S.tahap); for f in u.kelahi.F: u.kelahi.luka(f, 999, Vector3.ZERO)
	await t.tunggu(.5); t.cek("temannya kalah: uang didapat", S.tahap == "balik" and S.D.dapat == S.D.n, S.tahap); S.bubar(); u.kelahi.bubar(); u.hukum.bersihkan(); u.pindah(Vector3(S.K.utang_c.P.x, 0, S.K.utang_c.P.z) + Vector3(8, 0, 3), 0); await t.tunggu(1.0); t.cek("copet muncul", S.munculkan_copet() and S.copet != null); await t.tunggu(1.0); await jepret("copet"); var q: Vector3 = S.copet.o.global_position; await t.tunggu(1.0); t.cek("copet lari", S.copet.o.global_position.distance_to(q) > 3.0); u.pindah(S.copet.o.global_position + Vector3(.8, 0, 0), 0); await t.tunggu(.6); t.cek("copet tertangkap, memilih", S.tahap == "pilih" and u.pilih_ != null, S.tahap); await plh(0); u.pindah(S.korban.global_position + Vector3(1.2, 0, 0), 0); await t.tunggu(.6); a = V.uang; await tk("aksi"); t.cek("tas kembali, dapat terima kasih", V.uang == a + 50000 and S.jumlah("copet") == 1, V.jalanan)
func numpuk() -> void:   # laporan pemain: pembeli yang selesai dilayani berdiri di titik yang sama
	var c: Cerita = u.cerita; di("toko"); await t.tunggu(.6); var I: Array = c.D.tokoh.keys().filter(func(k): return c.D.tokoh[k].has("jenis") and not str(c.D.tokoh[k].get("gaya", "")).begins_with("Sitting")).slice(0, 5); var kecil := 99.0; var lama := 0.0; var terakhir := 0.0; var banyak := 0
	for i in I.size(): c._datangkan(I[i], "beli" if u.dunia.D.tempat.toko.titik.has("beli") else "antre"); await t.tunggu(1.5); c._pulangkan(I[i])
	for z in 60 * 24:
		await get_tree().physics_frame; var A := []; for k in I: if c.orang.has(k) and is_instance_valid(c.orang[k]): A.append(c.orang[k].global_position)
		var m := 99.0; for x in A.size(): for y in x: m = minf(m, A[x].distance_to(A[y]))
		kecil = minf(kecil, m); if m < .5: lama += 1.0 / 60
		banyak = maxi(banyak, A.size()); if z == 600: terakhir = m
		if z == 420: await jepret("numpuk")
	t.cek("pembeli yang pulang tidak menumpuk", banyak == 5 and lama < .3 and kecil > .3, [banyak, kecil, lama]); t.cek("sesudah pulang mereka berpencar", terakhir > 1.5, [terakhir, c.orang.size()])
func wajah() -> void:
	u.nasib.jam = 10.0; u.lalu.atur(0); ke_kios("pangkas_m"); await t.tunggu(1.0); u.gaya.pangkas("pangkas_m"); var i := 0
	for d in [{}, {"rambut": "cepak"}, {"rambut": "botak"}, {"rambut": "asli", "cat": 2}, {"topi": "snap", "wt": 2, "cat": 0}, {"topi": "balik", "wt": 3, "mata": "bening"}, {"topi": "bucket", "wt": 9, "mata": "hitam"}, {"topi": "kupluk", "wt": 5, "mata": ""}, {"topi": "peci", "baju": "batik", "w": 13}, {"topi": "", "masker": "medis", "baju": "jaket", "w": 4}]:
		for k in d: u.gaya.atur(k, d[k])
		await t.tunggu(.3); await jepret("w%d" % i); i += 1
## tabrakan menurut momentum: motor kencang = terpental, pelan = oleng, mobil terdorong menurut berat, tembok, boncengan, pejalan
func _jajar(j: String, jarak: float, laju: float, geser := 0.0, putar := 0.0) -> Array:   # [kendaraan lalu lintas yang diam, arah jalan]
	var L: LaluLintas = u.lalu; var q; for x in L.K: if x.k.jenis == j: q = x; break
	var i := L.K.find(q); L.K.erase(q); L.K.insert(0, q); L.atur(1); L._biasa(q); var r := -1; var s0 := 0.0
	for e in L.titik2.sekitar(Vector3(300, 0, -100), 700.0):   # ruas lurus di tengah kota, jauh dari tepi peta
		var c: Curve3D = L.rute[e[0]]; var es: float = e[1]; if es < 60 or es > c.get_baked_length() - 80: continue
		var A := c.sample_baked(es - 30); var M := c.sample_baked(es); var Z := c.sample_baked(es + 40); if (M - A).normalized().dot((Z - M).normalized()) > .9995 and absf(u.dunia.tinggi(A.x, A.z) - u.dunia.tinggi(Z.x, Z.z)) < .3: r = e[0]; s0 = es; break
	q.r = r; q.s = s0; q.v = 0; L._pindah(q, s0); q.kaget = 30.0; var p: Pemain = u.pemain; p.global_position = q.k.position + Vector3(0, 0, 30); p.laju = 0; p.gas = 0; await get_tree().physics_frame; var a: Vector3 = L.rute[r].sample_baked(s0 - jarak); var z: Vector3 = q.k.position; var d := (z - a).normalized(); var n := Vector3(-d.z, 0, d.x)
	a = z - d * jarak + n * geser; u.dunia.siapkan(Vector2(z.x, z.z), 150.0); p.global_position = a; p.y = u.dunia.tinggi(a.x, a.z); p.global_position.y = p.y; p.arah = atan2(-d.z, d.x) + putar; u.yaw = p.arah - PI / 2; u._yaw = u.yaw; p.reset_physics_interpolation(); p.laju = laju; print("jajar ", j, " mobil ", q.k.position, " tubuh ", q.tubuh.global_position, " lapis ", q.tubuh.collision_layer, " mulai ", a, " arah ", d, " urusan ", p.urusan, " motor ", p.motor, " fisika ", p.is_physics_processing()); return [q, d, n]
func tabrakan() -> void:
	var p: Pemain = u.pemain; var T: Tabrakan = u.tabrakan; u.hukum.aktif = false; u.nasib.beku = false; u.nasib.kenyang = 90.0; u.nasib.tenaga = 90.0; u.nasib.sehat = 100.0; u.pindah(Vector3(112, 0, -5.4), 0); await t.tunggu(.3); var m := Kendaraan.buat("sport", u.dunia.gabung, Color.RED); u.add_child(m); m.global_position = p.global_position + Vector3(1.2, 0, 0); m.set_meta("milik", true); m.keras(true); u.parkir.append(m); await _naiki(m); u.kontrol.set_process(false)
	var x: Array = await _jajar("sedan", 14.0, 17.0); var q = x[0]; var d: Vector3 = x[1]; var z0: Vector3 = q.k.position; p.gas = 1.0; var tinggi := 0.0; var lepas := false; var P0 := Vector3.ZERO; var hz := 0.0
	for i in 60 * 3:
		await get_tree().physics_frame; if i < 60 and p.motor: p.laju = 17.0
		if i % 12 == 0 and i < 60: print("  ", i, " p ", p.global_position, " laju ", p.laju, " mobil ", q.k.position, " tab ", p.get_slide_collision_count())
		if p.urusan == "terpental" and not lepas: lepas = true; P0 = p.global_position; hz = p.orang.global_position.y; print("terpental langkah ", i, " laju mobil ", q.vo, " putar ", q.wo)
		if lepas and T.J.size(): tinggi = maxf(tinggi, T.J[0].l.P[0].y - u.dunia.tinggi(P0.x, P0.z)); await _saat(T.J[0].t, [4, 12, 22, 34, 50, 90], P0 + d * 2.0, d, "tab")
	t.cek("ngebut nabrak mobil: terpental", lepas and p.motor == null, p.urusan); var jl: float = (p.global_position - P0).dot(d); t.cek("badan melayang ke depan melewati mobil", tinggi > 1.2 and jl > 2.5, [tinggi, jl])
	t.cek("mobil yang ditabrak terdorong sedikit", q.k.position.distance_to(z0) > .15 and q.k.position.distance_to(z0) < 4.0, q.k.position.distance_to(z0)); t.cek("motor rebah di jalan", absf(m.miring.rotation.x) > 1.0 and m.get_parent() == u, m.miring.rotation.x); t.cek("badan luka", u.nasib.sehat < 95, u.nasib.sehat)
	for i in 60 * 7:
		await get_tree().physics_frame
		if p.urusan == "bangkit" and T.J.size(): await _saat(T.J[0].l._bangun, [15, 45], p.global_position, d, "bangun")
		if p.urusan == "": break
	t.cek("bangun lagi dan bisa jalan", p.urusan == "" and not p.orang.has_meta("lemas"), p.urusan); await _kam(p.global_position, d, "tegak"); var a := p.global_position; u.kontrol.set_process(true); u.kontrol.stik = Vector2(0, -1); u.kontrol.stik_jari = 7; await t.tunggu(1.0); u.kontrol.bersih(); t.cek("jalan sesudah bangun", p.global_position.distance_to(a) > .5, p.global_position.distance_to(a))
	u.lalu.atur(0); await _naiki(m); t.cek("motor rebah bisa dinaiki lagi", p.motor == m and absf(m.miring.rotation.x) < .2 and m.miring.position.y == 0, [p.motor, m.miring.rotation.x, m.miring.position.y]); if p.motor == null: return
	u.kontrol.set_process(false); await _jajar("mpv", 8.0, 4.0); p.gas = 0; var ol := 0.0
	for i in 150:
		await get_tree().physics_frame
		if true: ol = maxf(ol, p.oleng)
		if p.oleng == 0 and p.motor and ol == 0: p.laju = 4.0
	t.cek("senggol pelan: oleng saja", p.motor == m and p.urusan == "" and ol > .1, [ol, p.laju])
	x = await _jajar("tronton", 18.0, 17.0); z0 = x[0].k.position; p.gas = 1
	for i in 150:
		await get_tree().physics_frame
		if p.motor and i < 80: p.laju = 17.0
	t.cek("truk besar hampir tidak bergeser", p.motor == null and x[0].k.position.distance_to(z0) < .12, [p.urusan, x[0].k.position.distance_to(z0)]); await _pulih(); u.nasib.sehat = 100; u.lalu.atur(0); await _naiki(m); u.kontrol.set_process(false)
	x = await _jajar("matic", 14.0, 16.0); q = x[0]; p.gas = 1
	for i in 110:
		await get_tree().physics_frame
		if p.motor and i < 70: p.laju = 16.0
	await _kam(q.k.position, x[1], "motor_motor"); t.cek("nabrak motor: pengendaranya ikut jatuh", q.roboh and absf(q.k.miring.rotation.x) > .8 and q.orang.get_parent() == T, [q.roboh, q.k.miring.rotation.x]); await _pulih(); await t.tunggu(2.0); t.cek("pengendara lain bangun, berdiri di jalan", T._tunggu.size() == 1 and T.J.is_empty(), [T._tunggu.size(), T.J.size()]); await _kam(q.orang.global_position, x[1], "sopir")
	u.pindah(Vector3(112, 0, -5.4), 0); await t.tunggu(1.0); t.cek("ditinggal jauh: naik motornya lagi", T._tunggu.is_empty() and q.orang.get_parent() == q.k.gantung and not q.roboh, [T._tunggu.size(), q.k.position.distance_to(p.global_position)])
	u.kontrol.set_process(true)
func tabrakan2() -> void:   # berboncengan, tembok, pejalan kaki, mobil lawan mobil, pingsan
	var p: Pemain = u.pemain; var T: Tabrakan = u.tabrakan; u.hukum.aktif = false; u.nasib.beku = false; u.nasib.kenyang = 90.0; u.nasib.tenaga = 90.0; u.nasib.sehat = 100.0; u.pindah(Vector3(112, 0, -5.4), 0); await t.tunggu(.3); var m := Kendaraan.buat("bebek", u.dunia.gabung, Color.RED); u.add_child(m); m.global_position = p.global_position + Vector3(1.2, 0, 0); m.set_meta("milik", true); m.keras(true); u.parkir.append(m); await _naiki(m); u.kontrol.set_process(false)
	var o := Orang.buat("rp_wanita", u.dunia.gabung, u.lalu.acak); m.gantung.add_child(o); o.A.active = true; Cerita.dudukkan(o, m, true); o.helm.visible = true; var lt := o.transform
	var x: Array = await _jajar("sedan", 14.0, 13.0); p.gas = 1
	for i in 170:
		await get_tree().physics_frame
		if p.motor and i < 80: p.laju = 13.0
		if T.J.size(): await _saat(T.J[0].t, [10, 24, 80], x[0].k.position, x[1], "bonceng")
	t.cek("yang dibonceng ikut terpental", p.motor == null and o.get_parent() == T, o.get_parent()); await _pulih(); await t.tunggu(2.5); await _kam(o.global_position, x[1], "bonceng_tegak"); u.lalu.atur(0); await _naiki(m); await t.tunggu(.3); t.cek("dibonceng lagi di tempat semula", o.get_parent() == m.gantung and o.transform.is_equal_approx(lt), [o.get_parent(), o.position]); await _kam(p.global_position, x[1], "bonceng_lagi"); o.queue_free()
	if p.motor == null: return
	u.kontrol.set_process(false); u.nasib.sehat = 3.0; await _jajar("sedan", 14.0, 17.0); p.gas = 1
	for i in 60 * 9:
		await get_tree().physics_frame
		if p.motor and i < 80: p.laju = 17.0
		if u.nasib.sehat > 20: break
	await terang(); await t.tunggu(.5); t.cek("luka parah: pingsan, bangun di rumah", p.urusan == "" and T.J.is_empty() and p.motor == null and u.nasib.sehat > 10, [p.urusan, u.nasib.sehat, T.J.size()]); u.nasib.sehat = 100
	u.kontrol.set_process(true); u.pindah(Vector3(112, 0, -5.4), 0); await t.tunggu(.4); var c := Kendaraan.buat("sedan", u.dunia.gabung, Color.BLUE); u.add_child(c); c.global_position = p.global_position + Vector3(4, 0, 0); c.set_meta("milik", true); c.keras(true); u.parkir.append(c); await _naiki(c); u.kontrol.set_process(false); t.cek("naik sedan", p.motor == c)
	x = await _jajar("hatch", 16.0, 16.0, .7); var z0: Vector3 = x[0].k.position; p.gas = 0; var v2 := 0.0; var putar := 0.0
	for i in 120:
		await get_tree().physics_frame
		if x[0].vo == Vector3.ZERO and v2 == 0: p.laju = 16.0
		if true: v2 = maxf(v2, x[0].vo.length()); putar = maxf(putar, absf(x[0].offr))
	await _kam(x[0].k.position, x[1], "mobil_mobil"); t.cek("mobil lawan mobil: terdorong sesuai momentum", v2 > 7.5 and v2 < 12.5 and x[0].k.position.distance_to(z0) > 3.0, [v2, x[0].k.position.distance_to(z0)]); t.cek("mobil yang kena di pinggir berputar", putar > .08, putar); t.cek("sopir tetap di dalam", p.motor == c); var g: Vector3 = x[0].k.position; x[0].kaget = 0.0; p.laju = 0; p.global_position += x[2] * 9.0; await t.tunggu(4.0)
	t.cek("mobil jalan lagi dan kembali ke lajur", x[0].k.position.distance_to(g) > 4.0 and x[0].off.length() < .8, [x[0].k.position.distance_to(g), x[0].off]); u.lalu.atur(0)
	x = await _jajar("mpv", 14.0, 12.0); u.lalu.atur(0); await t.tunggu(.1); var q = u.pejalan.O.filter(func(w): return not w.diam and w.o.visible)[0]; q.o.position = p.global_position + x[1] * 9.0; q.jeda = 9.0; q.gaya = "Diam"; q.c = Curve3D.new(); q.c.add_point(q.o.position); q.c.add_point(q.o.position + x[2] * 6.0); q.s = .6; var qa: Vector3 = q.o.position
	for i in 100:
		await get_tree().physics_frame
		if i < 40: p.laju = 12.0
		else: p.rem_ = 1
		if q.lemas: await _saat(T.J[0].t, [8, 30], qa + x[1] * 3.0, x[1], "jalan")
	t.cek("orang tertabrak ikut terlempar", q.lemas and q.o.position.distance_to(qa) > 1.5, [q.lemas, q.o.position.distance_to(qa)])
	for i in 60 * 8:
		await get_tree().physics_frame
		if not q.lemas: break
	await t.tunggu(.3); t.cek("orangnya bangun lagi", not q.lemas and q.jatuh <= 0 and not q.o.has_meta("lemas"), [q.lemas, q.jatuh]); p.rem_ = 0; u.kontrol.set_process(true)
func dinding() -> void:   # badan yang terlempar 86 km/jam tidak boleh menembus tembok
	var T: Tabrakan = u.tabrakan; var tembus := 0; var n := 0; var W: PhysicsDirectSpaceState3D = u.get_world_3d().direct_space_state; u.pindah(Vector3(-20, 0, -60), 0); await t.tunggu(.5); var K := []
	for d in t._semua_dinding():
		var A := Vector2(d[0], -d[1]); var B := Vector2(d[2], -d[3]); var m := (A + B) / 2
		if A.distance_to(B) < 6 or m.distance_to(u.dunia.pusat) > 160: continue
		var tg := (B - A).normalized(); var l := Vector2(-tg.y, tg.x); var a := m + l * 5.0; if W.intersect_ray(PhysicsRayQueryParameters3D.create(Vector3(a.x, 1, a.y), Vector3(m.x, 1, m.y) - Vector3(l.x, 0, l.y) * .5, 2)).is_empty() or not W.intersect_ray(PhysicsRayQueryParameters3D.create(Vector3(a.x, 1, a.y), Vector3(m.x, 1, m.y) + Vector3(l.x, 0, l.y) * .4, 2)).is_empty(): continue
		var o := Orang.buat("pria1", u.dunia.gabung, u.lalu.acak); u.add_child(o); o.global_position = Vector3(a.x, u.dunia.tinggi(a.x, a.y) + .4, a.y); await get_tree().physics_frame; var v := Vector3(-l.x, .08, -l.y) * 24.0; K.append([T._lempar(o, v, v, "uji"), m, l, tg, A.distance_to(B) / 2]); n += 1; if n >= 24: break
	await t.tunggu(1.6); var L := []
	for k in K: var P: Vector3 = k[0].l.P[0] if k[0].l and k[0].l.P.size() else k[0].o.global_position; var q: Vector2 = Vector2(P.x, P.z) - k[1]; if q.dot(k[2]) < -.1 and absf(q.dot(k[3])) < k[4]: tembus += 1; L.append([k[1], q.dot(k[2])])
	t.cek("badan terlempar tidak menembus tembok", tembus == 0 and n >= 16, [tembus, n, L]); var gila := K.filter(func(k): return k[0].o.global_position.distance_to(Vector3(k[1].x, k[0].o.global_position.y, k[1].y)) > 25.0 or k[0].o.global_position.y > 6.0); t.cek("badan tidak meledak ke mana-mana", gila.is_empty(), gila.size())
var _sudah := {}
func _saat(w: float, L: Array, P: Vector3, d: Vector3, n: String) -> void:   # potret sekali pada tiap saat (dalam per-60 detik)
	if foto == "": return
	for z in L: if w * 60 >= z and not _sudah.has(n + str(z)): _sudah[n + str(z)] = 1; await _kam(P, d, "%s_%02d" % [n, z]); return
func _pulih() -> void:
	for i in 60 * 9:
		await get_tree().physics_frame
		if u.pemain.urusan == "" and u.tabrakan.J.is_empty(): break
	u.pemain.gas = 0; u.kontrol.set_process(true)
func _kam(P: Vector3, d: Vector3, n: String) -> void:
	if foto == "": return
	u.set_process(false); u.kontrol.get_parent().visible = false; u.kamera.fov = 50; var s := Vector3(-d.z, 0, d.x); u.kamera.look_at_from_position(P + s * 6.0 - d * 1.5 + Vector3(0, 2.2, 0), P + Vector3(0, .8, 0)); await jepret(n); u.set_process(true); u.kontrol.get_parent().visible = true
## rambut panjang: diam jatuh lurus, lari tertinggal ke belakang, naik motor tertiup, berhenti kembali jatuh
func goyang() -> void:
	u.nasib.jam = 10.0; u.lalu.atur(0); var p: Pemain = u.pemain; var g: Dictionary = Gaya.AWAL.duplicate(true); g.dasar = 2; g.rambut = "ekor"; u.cerita.V.gaya = g; u.gaya.pakai(); u.pindah(Vector3(30, 0, -36), 0); await t.tunggu(1.2)
	var kr: Camera3D = u.kamera; u.set_process(false); u.kontrol.set_process(false); var W: Wajah = p.orang.wajah; var x: MeshInstance3D = p.orang.get_meta("helai"); var nilai := func() -> Vector3: var a = x.get_instance_shader_parameter("ayun"); return x.global_transform.basis * (a if a is Vector3 else Vector3(a.x, a.y, a.z))
	var lihat := func(n: String, z: Vector3) -> void: kr.fov = 30; kr.look_at_from_position(p.orang.global_position + z + Vector3(0, 1.5, 0), p.orang.global_position + Vector3(0, 1.32, 0)); await jepret(n)
	await lihat.call("diam", Vector3(2.4, 0, .0)); var d0: float = nilai.call().length(); var maks := 0.0; var belakang := 0; var n := 0
	for i in 150:
		p.masukan = Vector2(0, -1); p.lari = true; u.yaw = 0.0; kr.look_at_from_position(p.orang.global_position + Vector3(2.6, 1.5, 0), p.orang.global_position + Vector3(0, 1.32, 0)); await get_tree().physics_frame
		if i > 60: var v: Vector3 = nilai.call(); maks = maxf(maks, v.length()); n += 1; belakang += int(v.dot(p.velocity) < 0)
		if i in [90, 100, 112]: await lihat.call("lari%d" % i, Vector3(cos(p.hadap), 0, -sin(p.hadap)) * 2.6)
	p.masukan = Vector2.ZERO; p.lari = false; await t.tunggu(2.5); var d1: float = nilai.call().length(); t.cek("rambut diam: jatuh lurus", d0 < .03, d0); t.cek("lari: ujung rambut mengayun dan tertinggal", maks > .02 and belakang > n * .6, [maks, belakang, n]); t.cek("berhenti: kembali jatuh", d1 < .03, d1); u.set_process(true); u.kontrol.set_process(true)
func hujan() -> void:   # cuaca bergeser, jalan licin, payung, kuyup, tersimpan
	var c: Cuaca = u.cuaca; var p: Pemain = u.pemain; u.lalu.atur(0); u.pindah(Vector3(112, 0, -5.4), -.62); await t.tunggu(1.0); t.cek("awal cerah", c.hujan == 0 and c.basah == 0 and not c.rintik.visible)
	var m := await _punya("matic"); var jarak := []
	for b in ["cerah", "badai"]:
		c.paksa(b, 50); p.taruh(Vector3(112, 0, -5.4), -.62); p.laju = 18.0; p.rem_ = 1; var a := p.global_position; for i in 400: await get_tree().physics_frame; if p.laju < .3: break
		jarak.append(a.distance_to(p.global_position)); p.rem_ = 0; await t.tunggu(.3)
	t.cek("jarak rem di jalan basah lebih panjang", jarak[1] > jarak[0] * 1.3, jarak)
	u.cerita.ubah("jas", 1); await t.tunggu(.3); t.cek("jas hujan dipakai", u.gaya._jas); p.taruh(Vector3(112, 0, -5.4), -.62); p.laju = 19; p.rem_ = 1; p.masukan = Vector2(1, 0); var jatuh := false
	for i in 120: await get_tree().physics_frame; if p.urusan == "terpental": jatuh = true; break
	t.cek("rem keras sambil menikung di hujan bikin jatuh", jatuh, p._selip); p.rem_ = 0; p.masukan = Vector2.ZERO; await _pulih(); c.paksa("cerah", 50); if p.motor == null: m = await _punya("matic")
	p.taruh(Vector3(112, 0, -5.4), -.62); p.laju = 19; p.rem_ = 1; p.masukan = Vector2(1, 0); var sl := 0.0; for i in 60: await get_tree().physics_frame; sl = maxf(sl, p._selip)
	t.cek("di jalan kering ban tidak selip", sl == 0, sl); p.rem_ = 0; p.masukan = Vector2.ZERO; await t.tunggu(.6); if p.motor: p.turun(); await t.tunggu(1.5)
	u.pindah(Vector3(-20, 0, -60), 0.6); c.paksa("hujan", 50); await t.tunggu(1.5); t.cek("tanpa payung tidak ada payung", c.payung_ == null or not c.payung_.visible); u.cerita.ubah("payung", 1); await t.tunggu(1.0); t.cek("payung terbuka", c.payung_.visible); t.cek("pejalan berpayung", u.pejalan.O.any(func(q): return q.payung and q.payung.visible)); 
	var P := di("rumah", "bangun"); await t.tunggu(1.5); t.cek("di dalam rumah kering", c.teduh > .98 and not c.payung_.visible and not c.rintik.visible, c.teduh)
	u.pindah(Vector3(-20, 0, -60), 0.6); u.nasib.beku = false; c.beku = false; u.cerita.ubah("payung", -1); c.kuyup = .98; await t.tunggu(3.0); var s0: float = u.nasib.sehat; await t.tunggu(3.0); t.cek("kuyup menurunkan kesehatan", c.kuyup >= 1.0 and u.nasib.sehat < s0, [c.kuyup, s0, u.nasib.sehat])
	c.paksa("mendung", .02); var J := {}; for i in 60 * 40: u.nasib.jam = fmod(u.nasib.jam + .01, 24.0) if i % 4 == 0 else u.nasib.jam; if i % 4 == 0 and u.nasib.jam < .01: u.nasib.hari += 1
	c.sampai = u.nasib.total() - .01; for i in 240: J[c.jenis] = true; c.sampai = u.nasib.total() - .01; await get_tree().physics_frame
	t.cek("semua cuaca kebagian", J.size() == 6, J.keys()); c.paksa("badai", 2.0); var d: Dictionary = u.nasib.data(); c.paksa("cerah"); u.nasib.pasang(d); t.cek("cuaca tersimpan", c.jenis == "badai" and c.hujan == 1.0, d.cuaca)
## kendaraan milik sendiri, langsung dinaiki; kendali layar dimatikan supaya gas dan rem diatur dari sini
func _punya(j: String) -> Kendaraan:
	var p: Pemain = u.pemain; var m := Kendaraan.buat(j, u.dunia.gabung, Color(.5, .04, .03)); u.add_child(m); m.global_position = p.global_position + Vector3(1.2 if m.dua else 3.0, 0, 0); m.set_meta("milik", true); m.keras(true); u.parkir.append(m); await _naiki(m); u.kontrol.set_process(false); return m
func hujan_foto() -> void:
	var c: Cuaca = u.cuaca; var p: Pemain = u.pemain; u.lalu.atur(0); var J := {"payung": ["hujan", 11.0], "payung_depan": ["hujan", 11.0], "malam": ["badai", 21.0], "mendung": ["mendung", 15.0], "cerah": ["cerah", 11.0], "gerimis": ["gerimis", 8.0]}
	for n in J:
		if hanya.size() and n not in hanya: continue
		u.cerita.V.payung = 1; u.nasib.jam = J[n][1]; c.paksa(J[n][0], 50); u.pindah(Vector3(-20, 0, -60) if n.begins_with("payung") else Vector3(112, 0, -5.4), .6 if n.begins_with("payung") else -.62); if n == "payung_depan": u.yaw += 2.6
		await t.tunggu(1.3); await jepret(n)
	if hanya.is_empty() or "jas" in hanya: u.cerita.V.jas = 1; var m := await _punya("matic"); c.paksa("badai", 50); p.taruh(Vector3(112, 0, -5.4), -.62); p.laju = 12; u.yaw += 2.4; u._diam_kamera = 0; await t.tunggu(.6); await jepret("jas")
func bensin() -> void:   # bensin berkurang, habis, didorong, diisi di SPBU, diantar, tersimpan
	var B: Bensin = u.bensin; var p: Pemain = u.pemain; u.lalu.atur(0); u.pindah(Vector3(112, 0, -5.4), -.62); var m := await _punya("matic"); t.cek("kendaraan sendiri mulai penuh", m.bensin == 100.0, m.bensin); u.nasib.beku = false; p.taruh(Vector3(112, 0, -5.4), -.62)
	m.bensin = 50.0; for i in 120: p.laju = 15.0; await get_tree().physics_frame
	t.cek("bensin berkurang waktu jalan", m.bensin < 50.0 and m.bensin > 49.0, m.bensin); m.bensin = .004; for i in 30: p.laju = 15.0; await get_tree().physics_frame
	t.cek("bisa habis", m.bensin == 0.0, m.bensin); p.taruh(Vector3(112, 0, -5.4), -.62); p.laju = 0; p.gas = 1; await t.tunggu(3.0); t.cek("motor kosong bisa didorong pelan", p.laju > .8 and p.laju < 2.5, p.laju); p.gas = 0; p.laju = 0
	var T: Transform3D = B.K.spbu_l.T; u.dunia.siapkan(Vector2(T.origin.x, T.origin.z), 200.0); p.taruh(T * Vector3(2.5, 0, 0), T.basis.get_euler().y + PI / 2); await t.tunggu(1.2); t.cek("tombol isi muncul", u.aksi.size() and u.aksi[0] == "Isi bensin", u.aksi); await jepret("spbu"); u.cerita.V.uang = 100000
	u.aksi[1].call(); await t.tunggu(.6); await jepret("isi"); var tb_ := cari_tombol("Penuh"); t.cek("menu isi", tb_ != null); if tb_: await tb(tb_)
	await t.tunggu(3.2); t.cek("penuh dan bayar", m.bensin > 99.9 and int(u.cerita.V.uang) == 60000, [m.bensin, u.cerita.V.uang]); await get_tree().physics_frame; t.cek("tidak menembus mesin", absf((T.affine_inverse() * p.global_position).x) > 1.0)
	u.bengkel.daftarkan(m); m.bensin = 37.0; t.cek("bensin ikut tersimpan", u.bengkel.data()[-1].bensin == 37.0); var lain := Kendaraan.buat("sedan", u.dunia.gabung, Color.GRAY); u.add_child(lain); lain.bensin = 0.0; t.cek("mobil kosong tidak bertenaga", lain.sifat()[2] == 0.0); lain.queue_free()
	m.bensin = 5.0; await B.antar(); t.cek("bensin diantar", absf(m.bensin - 30.0) < .1, m.bensin); u.kontrol.set_process(true); p.turun(); await t.tunggu(1.5); u.pindah(T * Vector3(-2.6, 0, -4.9), 0); await t.tunggu(.6); t.cek("kasir jual makanan", u.aksi.size() and u.aksi[0] == "Belanja", u.aksi)
	u.pindah(T * Vector3(9, 0, 9), T.basis.get_euler().y); u.yaw = T.basis.get_euler().y + 2.35; await t.tunggu(.6); await jepret("luar")
func cari_tombol(a: String) -> Button:
	for b in u.find_children("*", "Button", true, false): if b.is_visible_in_tree() and b.text.begins_with(a): return b
	return null
func spbu_foto() -> void:   # tiap SPBU dari jalan
	u.lalu.atur(0); for id in Bensin.SPBU:
		if hanya.size() and id not in hanya: continue
		var T: Transform3D = u.bensin.K[id].T; u.dunia.siapkan(Vector2(T.origin.x, T.origin.z), 260.0); u.nasib.jam = 20.0 if id == "spbu_c" else 10.0; u.nasib.segar(true); u.pindah(T * Vector3(11, 0, 8), T.basis.get_euler().y - PI / 2); u.yaw = T.basis.get_euler().y + PI / 2 - .5; await t.tunggu(1.0); await jepret(id)
func berat() -> void:   # ongkos naskah per bingkai (ms) untuk tiap bagian baru
	var c: Cuaca = u.cuaca; u.pindah(Vector3(112, 0, -5.4), -.62); await t.tunggu(1.0)
	for j in ["cerah", "hujan", "badai"]:
		c.paksa(j, 50); await t.tunggu(.5); for n in [["cuaca", c], ["bensin", u.bensin], ["pejalan", u.pejalan], ["lalu", u.lalu], ["niaga", u.niaga]]:
			var a := Time.get_ticks_usec(); for i in 60: if n[1].has_method("_process"): n[1]._process(.0166)
			var b := Time.get_ticks_usec(); for i in 60: if n[1].has_method("_physics_process"): n[1]._physics_process(.0166)
			print("BERAT ", j, " ", n[0], " proses %.2f fisika %.2f" % [(b - a) / 60000.0, (Time.get_ticks_usec() - b) / 60000.0])
func spbu_letak() -> void:   # lahannya rata, kosong, dan tidak di jalan
	var W := get_viewport().world_3d.direct_space_state; u.lalu.atur(0)
	for id in Bensin.SPBU:
		var k = u.bensin.K[id]; var T: Transform3D = k.T; u.dunia.siapkan(Vector2(T.origin.x, T.origin.z), 200.0); u.pindah(T * Vector3(9, 0, 0), 0); await t.tunggu(.3); await _tenang(); var lo := 9.0; var hi := -9.0
		for x in [-5, -2.5, 0, 2.5, 5]: for z in [-6.5, -3, 0, 3, 6.5]: var q: Vector3 = T * Vector3(x, 0, z); var y: float = u.dunia.tinggi_di(q.x, q.z, 2.0); lo = minf(lo, y); hi = maxf(hi, y)
		var s := PhysicsShapeQueryParameters3D.new(); var b := BoxShape3D.new(); b.size = Vector3(9.6, 3.6, 13); s.shape = b; s.transform = T * Transform3D(Basis.IDENTITY, Vector3(0, 2.4, 0)); s.collision_mask = 2 | 16 | 32; s.exclude = k.g.find_children("*", "StaticBody3D", true, false).map(func(x): return x.get_rid()); var K_ := W.intersect_shape(s, 4)
		t.cek("lahan " + id, K_.is_empty() and lo > -.12 and hi < .25, [lo, hi, K_.map(func(x): return x.collider.get_parent().name)])
func renang() -> void:   # masuk laut, mengapung, berenang, memanjat, kehabisan tenaga, kendaraan nyemplung
	var p: Pemain = u.pemain; var L: Laut = u.laut; u.lalu.atur(0); u.nasib.beku = true; var B := Vector3(-6494.0, 0, 2638.0); u.dunia.siapkan(Vector2(B.x, B.z), 300.0); u.pindah(B, -1.66); await t.tunggu(1.0); u.kontrol.set_process(false)
	t.cek("nelayan menunggu", L.O.has("anyer"), L.O.keys()); u.yaw = 1.66; p.lari = true; p.masukan = Vector2(0, -1); var n := 0
	while not p.berenang and n < 400: n += 1; await t.tunggu(.1)
	t.cek("jalan ke laut lalu berenang", p.berenang, [p.global_position, u.dunia.laut_di(p.global_position.x, p.global_position.z)]); await t.tunggu(2.5); await jepret("renang"); var a := p.global_position; await t.tunggu(3.0); t.cek("berenang maju", a.distance_to(p.global_position) > 3.0, a.distance_to(p.global_position)); t.cek("badan di muka air", absf(p.y - (Laut.AIR - 1.02)) < .2, p.y)
	t.cek("tombol darat hilang", u.kontrol._tidak("pukul") and u.kontrol._tidak("lompat"))
	p.masukan = Vector2.ZERO; await t.tunggu(2.0); await jepret("apung"); u.yaw += PI; p.masukan = Vector2(0, -1); n = 0
	while p.berenang and n < 600: n += 1; await t.tunggu(.1)
	t.cek("balik ke pantai", not p.berenang and p.y > -2.6, [p.global_position]); p.masukan = Vector2.ZERO; p.lari = false; await t.tunggu(1.0); t.cek("berdiri biasa lagi", p.urusan == "" and p.is_physics_processing())
	u.nasib.beku = false; p.taruh(Vector3(-6545, -2.5, 2636), 0); await t.tunggu(.6); t.cek("dicemplungkan: berenang", p.berenang, p.global_position); var tg: float = u.nasib.tenaga; p.masukan = Vector2(0, -1); p.lari = true; await t.tunggu(4.0); t.cek("tenaga berkurang", u.nasib.tenaga < tg - 1.5, [tg, u.nasib.tenaga]); u.nasib.tenaga = .6; await t.tunggu(9.0); p.masukan = Vector2.ZERO; t.cek("kehabisan tenaga: ditolong", not p.berenang and u.nasib.tenaga > 5, [p.global_position, u.nasib.tenaga])
	u.nasib.beku = true; u.kontrol.set_process(true); u.pindah(Vector3(-1762, 0, -2338), 0); await t.tunggu(1.0); var m := await _punya("matic"); m.set_meta("milik", true); p.taruh(Vector3(-1795, 0, -2345), 0); await t.tunggu(1.5); t.cek("motor nyemplung, orangnya berenang", p.berenang and p.motor == null, [p.global_position, p.motor]); await jepret("nyemplung"); await t.tunggu(3.5); t.cek("motornya tenggelam", not is_instance_valid(m)); u.kontrol.set_process(true)
	u.pindah(Vector3(-1775, 0, -2351), 0); await t.tunggu(.8); u.kontrol.set_process(false); u.yaw = PI / 2; p.masukan = Vector2(0, -1); await t.tunggu(.6); p.lompat(); for i in 6: await t.tunggu(.9); if not p.berenang: p.lompat()
	t.cek("melompati tanggul Merak ke laut", p.berenang, p.global_position); u.yaw = -PI / 2; await t.tunggu(9.0); t.cek("memanjat balik ke darat", not p.berenang and p.y > -1.2, p.global_position); p.masukan = Vector2.ZERO; u.kontrol.set_process(true)
	u.pindah(B, 0); await t.tunggu(.5); t.cek("pindah ke darat normal", not p.berenang and p.urusan == "")
func perahu() -> void:   # sewa, jalan, tepi, turun, bawa kabur, mancing, jual
	var p: Pemain = u.pemain; var L: Laut = u.laut; u.lalu.atur(0); u.nasib.beku = true; u.cerita.V.uang = 300000; L.acak.seed = 5
	for k in L.K: u.dunia.siapkan(Vector2(k.asal.x, k.asal.z), 120.0); t.cek("%s %s di air yang cukup" % [k.id, k.j], L.muat(k, k.g.position, k.arah), u.dunia.laut_(k.asal.x, k.asal.z))
	for id in Laut.PANGKAL: var q: Vector2 = Laut.PANGKAL[id][1]; u.dunia.siapkan(q, 120.0); t.cek("nelayan %s di darat" % id, u.dunia.darat_boleh(q) and u.dunia.tinggi_di(q.x, q.y, 1.0) > -1.4 and not L._padat(Vector3(q.x, u.dunia.tinggi_di(q.x, q.y, 1.0), q.y)), [u.dunia.tinggi_di(q.x, q.y, 1.0), u.dunia.laut_(q.x, q.y)])
	var A: Vector2 = Laut.PANGKAL.anyer[1]; u.pindah(Vector3(A.x - 1.2, 0, A.y), 0); await t.tunggu(1.2); t.cek("tombol Nelayan", u.aksi.size() and u.aksi[0] == "Nelayan", u.aksi); await tk("aksi"); await t.tunggu(.4); await jepret("menu_nelayan"); await plh(0); await t.tunggu(2.6)
	t.cek("menyewa dan naik", L.di != null and int(u.cerita.V.uang) == 265000, [L.di, u.cerita.V.uang]); if L.di == null: return
	t.cek("tombol perahu", u.kontrol.tombol.has("gas") and u.kontrol.tombol.has("turun") and not u.kontrol.tombol.has("lompat"), u.kontrol.tombol.keys()); u.kontrol.set_process(false); p.gas = 1; await t.tunggu(6.0); await jepret("nelayan"); t.cek("perahu melaju", L.di.laju > 4.0, L.di.laju); p.masukan.x = 1; var h: float = L.di.arah; await t.tunggu(2.0); await jepret("nelayan_belok"); t.cek("belok kanan", L.di.arah < h - .3, [h, L.di.arah]); p.masukan.x = 0; await t.tunggu(3.0)
	p.gas = 0; p.rem_ = 1; await t.tunggu(3.0); p.rem_ = 0; L.di.laju = 0; await t.tunggu(.5); t.cek("tombol Mancing", u.aksi.size() and u.aksi[0] == "Mancing", [u.aksi, u.dunia.laut_di(p.global_position.x, p.global_position.z)]); L.mulai_mancing(); L.pancing = .3; await t.tunggu(.8); t.cek("disambar", L._gigit > 0, L._gigit); await jepret("mancing"); L._tarik(); t.cek("dapat ikan", int(u.cerita.V.ikan) > 0, u.cerita.V.ikan)
	var P := p.global_position; L.di.g.position = Vector3(-6720, Laut.AIR, 2650); L.di.arah = PI; L.di.laju = 9; p.gas = 1; await t.tunggu(14.0); var n: Vector2 = u.dunia.laut_(p.global_position.x, p.global_position.z); t.cek("tidak bisa keluar peta", n.y > 20.0, [p.global_position, n]); p.gas = 0; L.di.laju = 0
	L.di.g.position = Vector3(-6525, Laut.AIR, 2637); await t.tunggu(.4); u.tekan("turun"); await t.tunggu(1.0); t.cek("turun dari perahu", L.di == null and p.urusan == "" and p.motor == null, [p.global_position, p.berenang]); await jepret("turun_perahu"); u.kontrol.set_process(true)
	u.pindah(Vector3(A.x - 1.2, 0, A.y), 0); await t.tunggu(1.0); var w := int(u.cerita.V.uang); var ik := int(u.cerita.V.ikan); L.jual(); t.cek("ikan terjual", int(u.cerita.V.uang) == w + ik and int(u.cerita.V.ikan) == 0)
	u.hukum.aktif = true; var c: Laut.Kapal = L.K[1]; L._curi(c); await t.tunggu(1.0); t.cek("bawa kabur dicatat polisi", int(u.cerita.V.jahat) > 0 and L.di == c, [u.cerita.V.jahat, u.hukum.bintang]); u.hukum.bersihkan(); u.hukum.aktif = false; u.kontrol.set_process(false); p.gas = 1; await t.tunggu(5.0); await jepret("speedboat"); t.cek("speedboat kencang", c.laju > 12.0, c.laju); p.gas = 0; L.turun(true); t.cek("lompat ke laut", p.berenang, p.global_position); await t.tunggu(1.0); u.kontrol.set_process(true)
func laut_foto() -> void:
	RenderingServer.render_loop_enabled = foto == ""
	var p: Pemain = u.pemain; var L: Laut = u.laut; u.lalu.atur(0); u.nasib.beku = true; var J := {"laut_nelayan": [0, -6620.0, 2640.0, 2.2], "laut_cepat": [1, -6640.0, 2600.0, 4.2], "laut_mancing": [0, -6610.0, 2640.0, 3.6]}
	var S := hanya.duplicate() if hanya.size() else ["laut_renang", "laut_apung"] + J.keys() + ["pangkal_merak", "pangkal_karang", "pangkal_anyer"]
	for n: String in S:
		if L.di: L._lepas()
		if J.has(n):
			var a: Array = J[n]; u.dunia.siapkan(Vector2(a[1], a[2]), 260.0); var k: Laut.Kapal = L.K[a[0]]; k.g.position = Vector3(a[1], Laut.AIR, a[2]); k.arah = a[3]; k.sewa = u.nasib.total(); p.taruh(k.g.position, 0); L.naiki(k); u.kontrol.set_process(false); if n != "laut_mancing": k.laju = float(Laut.SIFAT[k.j][0]) * .8; p.gas = 1; p.masukan.x = .5
			u.yaw = k.arah - PI / 2 + .7; u.pitch = -.16; await t.tunggu(1.5); u._diam_kamera = -99; await t.tunggu(.5); await jepret(n); p.gas = 0; p.masukan = Vector2.ZERO; u.kontrol.set_process(true)
		elif n.begins_with("laut"): u.dunia.siapkan(Vector2(-6580, 2640), 260.0); p.taruh(Vector3(-6580, -5, 2640), -1.2); await t.tunggu(.6); u.kontrol.set_process(false); u.yaw = .4 if n == "laut_renang" else 2.4; p.masukan = Vector2(-.7, -.7) if n == "laut_renang" else Vector2.ZERO; p.lari = true; await t.tunggu(2.2); await jepret(n); p.masukan = Vector2.ZERO; p.lari = false; u.kontrol.set_process(true)
		else: var id := n.trim_prefix("pangkal_"); var q: Vector2 = Laut.PANGKAL[id][1]; u.dunia.siapkan(q, 260.0); var k: Laut.Kapal = L.K.filter(func(z): return z.id == id)[0]; var d := Vector2(k.asal.x - q.x, k.asal.z - q.y).normalized(); u.pindah(Vector3(q.x - d.x * 2.5 + d.y * 1.2, 0, q.y - d.y * 2.5 - d.x * 1.2), atan2(d.x, d.y)); u.yaw = atan2(-d.x, -d.y); await t.tunggu(1.5); u._diam_kamera = -99; await jepret(n)
## berlindung: mobil (rendah), tembok tinggi, polisi yang ikut merunduk
func _dinding(P: Vector3, z: Vector3) -> StaticBody3D:
	var b := StaticBody3D.new(); b.collision_layer = 2; var s := CollisionShape3D.new(); var q := BoxShape3D.new(); q.size = z; s.shape = q; b.add_child(s); var m := MeshInstance3D.new(); var bm := BoxMesh.new(); bm.size = z; var w := StandardMaterial3D.new(); w.albedo_color = Color(.62, .56, .48); bm.material = w; m.mesh = bm; b.add_child(m); u.add_child(b); b.global_position = P; b.reset_physics_interpolation(); return b
func lindung() -> void:
	var K: Kelahi = u.kelahi; var p: Pemain = u.pemain; var L: Lindung = u.lindung; u.nasib.beku = true; u.lalu.atur(0); u.pindah(Vector3(30, 0, -36), 0); await t.tunggu(.8); for x in u.pejalan.O: if x.o.position.distance_to(p.global_position) < 60: x.o.position += Vector3(0, -80, 0); x.pinjam = true
	var P := p.global_position; t.cek("tanpa senjata api tidak ada tombol Lindung", not L.terlihat()); for n in ["pistol", "smg", "laras", "senapan", "kayu"]: K.beri(n, 200)
	if _perlu(["lindung_mobil", "lindung_mobil2", "lindung_tembak"]): await _lin_mobil(P)
	if _perlu(["lindung_tembok", "lindung_intip"]): await _lin_tembok(P)
	for n in ["smg", "laras", "senapan", "pistol", "kayu"]: K.pakai = n; K._pasang(); p.taruh(P, 0); u.yaw = .6; K.bidik = 4.0; await t.tunggu(.5); if _perlu(["senjata_" + n]): await sisi("senjata_" + n)
	if _perlu(["polisi_runduk"]): await _lin_polisi(P)
func _perlu(L: Array) -> bool: return hanya.is_empty() or L.any(func(n): return hanya.has(n))
func _lin_mobil(P: Vector3) -> void:
	var K: Kelahi = u.kelahi; var p: Pemain = u.pemain; var L: Lindung = u.lindung
	K.pakai = "smg"; K._pasang(); var s := Kendaraan.buat("sedan", u.dunia.gabung, Color(.5, .08, .06)); u.add_child(s); s.keras(true); s.global_position = P + Vector3(0, 0, 2.0); s.reset_physics_interpolation(); p.taruh(P + Vector3(0, 0, .55), 0); u.yaw = PI + .5; u.pitch = -.12; await t.tunggu(.6)
	t.cek("dekat mobil: tombol Lindung muncul", L.calon.size() > 0, L.calon); if L.calon.is_empty(): return
	t.cek("mobil terhitung rendah", L.calon.rendah, L.calon); await tk("lindung"); await t.tunggu(.8); t.cek("jongkok berlindung", L.aktif and p.orang._mode == "jongkok", p.orang._mode); await jepret("lindung_mobil"); await sisi("lindung_mobil2")
	t.cek("peluru dari depan tertahan", L.bocor(P + Vector3(0, 0, 14)) == 0.0); t.cek("dari belakang tetap kena", L.bocor(P + Vector3(0, 0, -14)) == 1.0)
	var o := sasaran(); var q: Pejalan.Isi = o.get_meta("q"); q.pinjam = false; o.position = P + Vector3(1, 0, 13); await t.tunggu(.2); var n0 := K.peluru("smg"); u.yaw = PI + .15; u.kontrol.jari[7] = "pukul"; await t.tunggu(.75); await jepret("lindung_tembak"); await t.tunggu(.6); u.kontrol.jari.erase(7); var h := K.lawan(o)
	t.cek("berdiri menembak dari balik mobil, beruntun", n0 - K.peluru("smg") >= 5, n0 - K.peluru("smg")); t.cek("kena sasaran", h != null and h.darah < 100, h.darah if h else null); await t.tunggu(1.8); t.cek("merunduk lagi", L.aktif and L.intip < .05 and p.orang._mode == "jongkok", [L.intip, p.orang._mode])
	var x0 := p.global_position; p.masukan = Vector2(1, 0); u.kontrol.set_process(false); await t.tunggu(.9); p.masukan = Vector2.ZERO; t.cek("bergeser menyusur mobil", p.global_position.distance_to(x0) > .4 and L.aktif, p.global_position.distance_to(x0)); u.kontrol.set_process(true); await tk("lindung"); await t.tunggu(.4); t.cek("lepas dari lindungan", not L.aktif and p.orang._mode == "kaki", p.orang._mode); K.bubar(); q.pinjam = true; o.position.y = -80; s.queue_free()
func _lin_tembok(P: Vector3) -> void:
	var K: Kelahi = u.kelahi; var p: Pemain = u.pemain; var L: Lindung = u.lindung; var n0 := 0
	K.pakai = "laras"; K._pasang(); var d := _dinding(P + Vector3(-1.5, 1.5, 1.4), Vector3(4.0, 3.0, .3)); p.taruh(P + Vector3(.1, 0, .7), 0); u.yaw = PI + .5; await t.tunggu(.6); t.cek("tembok tinggi: tombol muncul", L.calon.size() > 0 and not L.calon.rendah, L.calon); await tk("lindung"); await t.tunggu(.8); t.cek("menempel di tembok", L.aktif and p.orang._mode == "kaki", p.orang._mode); await sisi("lindung_tembok")
	n0 = K.peluru("laras"); await tk("pukul"); await t.tunggu(.45); await jepret("lindung_intip"); t.cek("melongok lalu menembak", K.peluru("laras") < n0 and L.intip > .7, [n0 - K.peluru("laras"), L.intip]); await t.tunggu(1.6); t.cek("kembali ke balik tembok", L.intip < .05 and L.aktif, L.intip)
	p.taruh(p.global_position, p.hadap); L.lepas(); L.masuk({"n": Vector3(0, 0, -1), "p": P + Vector3(-1.5, 0, 1.25), "rendah": false}); await t.tunggu(.6); n0 = K.peluru("laras"); await tk("pukul"); await t.tunggu(.5); t.cek("di tengah tembok tidak bisa menembak", K.peluru("laras") == n0, n0 - K.peluru("laras")); await tk("lompat"); await t.tunggu(.2); t.cek("tombol lompat melepas", not L.aktif); d.queue_free()
func _lin_polisi(P: Vector3) -> void:
	var K: Kelahi = u.kelahi
	K.pakai = "laras"; K._pasang(); K.aktif = true; u.hukum.aktif = true; u.hukum.bintang = 3; var x: Hukum.Unit = u.hukum._mobil("sedan", P + Vector3(1.5, 0, 14), 0.0); x.blok = true; x.o = u.hukum._polisi(); u.hukum.add_child(x.o); x.o.global_position = P + Vector3(1.5, 0, 15.6); x.o.main_("Diam", 1.0, 0); var r := false; var let0: int = u.hukum.letus
	for i in 60:
		K.pukul_terakhir = 0; u.nasib.sehat = 100; await t.tunggu(.15); if x.runduk and not r: r = true; await t.tunggu(.3); await sisi("polisi_runduk", x.o)
		if r and u.hukum.letus > let0: break
	t.cek("polisi merunduk di balik mobil", r); t.cek("polisi berdiri lagi untuk menembak", u.hukum.letus > let0, u.hukum.letus - let0); u.hukum.bersihkan(); K.bubar()
## kerja sopir: angkot, truk, ambulans
func _sopir(id: String, i: int) -> Kerja:
	u.hukum.aktif = false; u.tabrakan.bisa_lempar = false; u.nasib.beku = true; u.nasib.jam = 10.0; u.lalu.atur(0); await ke_orang(id)
	for z in 12: if u.aksi.is_empty(): await t.tunggu(.25)
	t.cek(id + ": tombol Bicara", u.aksi.size() and u.aksi[0] == "Bicara", [u.aksi, u.sampingan.K[id].P, u.pemain.global_position, u.sampingan.K[id].o != null, u.sampingan.bebas()]); await tk("aksi"); await t.tunggu(.3); await plh(i); for z in 40: await t.tunggu(.25); if u.sampingan.tahap == "jalan" and u.pemain.motor and u.pemain.urusan == "" and u.tirai.color.a < .05: break
	t.cek(id + ": sudah di belakang setir", u.kerja.ada() and u.pemain.motor == u.kerja.k and u.pemain.urusan == "", [u.sampingan.tahap, u.pemain.urusan]); return u.kerja
func _ke_tuju() -> void:   # kendaraan ditaruh persis di tepi titik tujuan
	var S: Sampingan = u.sampingan; var p: Pemain = u.pemain; var q := Vector2(S.tuju.x, S.tuju.z); var c: Vector2 = u.cerita.jaring.get_closest_position_in_segment(q); var P := c.move_toward(q, maxf(0, c.distance_to(q) - 3.4)); u.dunia.siapkan(P, 200.0); p.taruh(Vector3(P.x, u.dunia.tinggi_di(P.x, P.y, 1.0), P.y), p.arah); p.laju = 0; await t.tunggu(.2)
func angkot_kerja() -> void:
	var W: Kerja = await _sopir("angkot_c", 0); var S: Sampingan = u.sampingan; if not W.ada(): return
	t.cek("rutenya berputar", S.D.m > 1500 and W.penumpang.size() >= 6, [S.D.m, W.penumpang.size()]); await jepret("angkot_kerja"); var naik := 0; var turun := 0; var dulu: float = u.cerita.V.uang; var penuh := 0
	for i in 40:
		if S.D.has("ujung"): break
		var b: Array = S.D.b; if naik == 1 and b[2] == "naik" and W.penumpang[2].sekolah == false: S.D.s = b[0].s + 60.0; var pl: Vector3 = S.D.c.sample_baked(S.D.s); u.pemain.taruh(Vector3(pl.x, 1.0, pl.z), u.pemain.arah); await t.tunggu(.3); t.cek("dilewati: orangnya tidak jadi naik", b[0].st == "lewat", b[0].st); naik += 1; continue
		S.D.s = (b[0].s if b[2] == "naik" else b[0].e) - 5.0; await _ke_tuju(); if i == 0: await t.tunggu(.25); await jepret("angkot_naik")
		for z in 30: await t.tunggu(.2); if u.pilih_: await plh(0); if S.D.get("b", []) != b or S.D.has("ujung"): break
		if b[2] == "naik": naik += 1
		else: turun += 1
		penuh = maxi(penuh, S.D.muat)
	t.cek("penumpang naik dan turun semua", naik >= 5 and turun >= 4 and S.D.muat == 0, [naik, turun, S.D.muat]); t.cek("laci terisi", S.D.dapat >= 50000, S.D.dapat); var n: int = S.D.dapat; await _ke_tuju(); await t.tunggu(.5); t.cek("ditanya setoran", u.pilih_ != null); await jepret("angkot_setor"); await plh(0); await t.tunggu(1.6)
	t.cek("uang sisa setoran masuk", int(u.cerita.V.uang - dulu) == n - 50000, [u.cerita.V.uang - dulu, n]); t.cek("angkot dikembalikan", u.pemain.motor == null and S.jenis == "" and W.k == null, S.jenis); t.cek("tercatat", S.jumlah("angkot") == 1)
func truk_kerja() -> void:
	var W: Kerja = await _sopir("truk_k", 1); var S: Sampingan = u.sampingan; if not W.ada(): return
	var p: Pemain = u.pemain; t.cek("muatan dobel: truk jadi berat", W.k.sifat()[2] < Kendaraan.SIFAT.truk[2] * .7, W.k.sifat()[2]); await jepret("truk_kerja"); var s0: float = S.D.isi; p.menabrak.emit(6.0); t.cek("tabrakan merusak muatan", S.D.isi < s0, S.D.isi); u.cerita.ubah("uang", 200000 - u.cerita.V.uang)
	S.D.timbang = true; S.D.m = 1e6; u.kontrol.set_process(false); p.gas = 1; for z in 30: await t.tunggu(.2); if u.pilih_: break
	p.gas = 0; u.kontrol.set_process(true); t.cek("dicegat timbangan", u.pilih_ != null); await jepret("truk_timbang"); await plh(1); await t.tunggu(.3); var upah: int = int(S.D.upah * S.D.isi / 100000.0) * 1000; await _ke_tuju(); for z in 40: await t.tunggu(.2); if S.D.balik: break
	t.cek("muatan diterima dan dibayar", S.D.balik and int(u.cerita.V.uang) == 200000 + upah, [u.cerita.V.uang, upah]); await _ke_tuju(); await t.tunggu(2.0); t.cek("truk dikembalikan", S.jenis == "" and p.motor == null and S.jumlah("truk") == 1, [S.jenis, S.jumlah("truk")])
func ambulans() -> void:
	var W: Kerja = await _sopir("ambulans_c", 0); var S: Sampingan = u.sampingan; if not W.ada(): return
	t.cek("sirene menyala", W.sirine and W.suara.playing); await jepret("ambulans"); await sisi_kendaraan("ambulans2"); var u0: float = u.cerita.V.uang; var n := 0; var sel := 0
	for i in 12:
		if S.tahap in ["pulang", "tutup", ""]: break
		if u.pilih_: await jepret("ambulans_pejabat"); await plh(0); n += 1
		if S.tahap == "jeda": W._tunggu = 0; await t.tunggu(.4); continue
		await _ke_tuju(); if i == 0: await t.tunggu(.6); await jepret("ambulans_pasien")
		var a: bool = S.D.get("angkut", false); for z in 25: await t.tunggu(.2); if S.tahap != "jalan" or S.D.get("angkut", false) != a: break
		sel = maxi(sel, S.D.get("selamat", 0))
	t.cek("tiga pasien selamat", sel == 3, sel); t.cek("pilihan pejabat muncul sekali", n == 1, n); await t.tunggu(2.0); t.cek("ambulans kembali, dibayar", S.jenis == "" and u.cerita.V.uang > u0 + 180000, [S.jenis, u.cerita.V.uang - u0])
	await _sopir("ambulans_c", 0); S.D.darah = .1; await t.tunggu(.6); t.cek("terlambat: pasien lepas, lanjut panggilan berikutnya", S.D.n == 1, S.D.n); var k := W.k; u.pemain.turun(); await t.tunggu(3.0); t.cek("turun dari ambulans", u.pemain.motor == null, u.pemain.urusan); u.pindah(u.pemain.global_position + Vector3(90, 0, 0), 0); W._jauh = 13; await t.tunggu(1.8); t.cek("ditinggal: batal, mobil hilang", S.jenis == "" and not is_instance_valid(k), S.jenis)
func sisi_kendaraan(n: String) -> void:
	var y: float = u.yaw; u.yaw = u.pemain.arah + .9; u.pitch = -.12; u._diam_kamera = -99; await t.tunggu(.6); await jepret(n); u.yaw = y
## helikopter bintang lima
func heli() -> void:
	var H: Heli = u.heli; var p: Pemain = u.pemain; u.nasib.beku = true; u.lalu.atur(0); u.hukum.aktif = true; u.pindah(Vector3(30, 0, -36), 0); await t.tunggu(.6); u.kelahi.aktif = false; u.kelahi.kilat = 0
	u.hukum.bintang = 5; H._tunda = .3; H._muter = 0; await t.tunggu(.6); t.cek("bintang lima: helikopter datang", H.ada); u.hukum.U.map(func(x): u.hukum._buang(x)); u.hukum.U.clear(); u.hukum._isi = 1e6; u.hukum._blokade = 1e6; H.g.position = p.global_position + Vector3(60, 50, 30); H.g.reset_physics_interpolation(); H._cari = 0
	for i in 40: await t.tunggu(.25); u.nasib.sehat = 100; if H.tampak and Vector2(H.g.position.x - p.global_position.x, H.g.position.z - p.global_position.z).length() < 34: break
	t.cek("helikopter melihat pemain", H.tampak, H.g.position - p.global_position); t.cek("terbang di ketinggian aman", H.g.position.y > 24 and H.g.position.y < 60, H.g.position.y); u.hukum.lihat = 5.0; await t.tunggu(.3); t.cek("selama terlihat, polisi tidak kehilangan jejak", u.hukum.lihat < 1.0, u.hukum.lihat)
	if _perlu(["heli_siang", "heli_dekat"]): await _bidik_heli("heli_siang", 0.0); await _bidik_heli("heli_dekat", 1.0)
	u.kelahi.aktif = true; var l0 := H.letus; for i in 24: await t.tunggu(.25); u.nasib.sehat = 100; if H.letus > l0: break
	t.cek("penembaknya menembak", H.letus > l0, H.letus)
	if _perlu(["heli_malam"]): u.atur.malam = true; u.terapkan(); await t.tunggu(1.4); t.cek("malam: lampu sorot menyala", H.sorot.light_energy > 5 and H.kerucut.visible, H.sorot.light_energy); var d := H.g.position - p.global_position; u.yaw = atan2(-d.x, -d.z); u.pitch = .12; u._diam_kamera = -99; await t.tunggu(.5); await jepret("heli_malam"); u.atur.malam = false; u.terapkan()
	var b := _dinding(p.global_position + Vector3(0, 5, 0), Vector3(60, .3, 60)); H._cari = 0; await t.tunggu(.6); t.cek("di bawah atap: hilang dari pandangan", not H.tampak); u.hukum.lihat = 0; u.hukum._pernah = true; b.queue_free(); await t.tunggu(.5)
	u.kelahi.beri("laras", 200); u.kelahi.pakai = "laras"; u.kelahi._pasang(); var n := 0
	for i in 40:
		if H.kabur: break
		u.nasib.sehat = 100; var g := H.g.global_position + Vector3(0, 1.2, 0); u.kamera.look_at(g); u.kelahi._jeda = 0; u.kelahi._isi = 0; u.kelahi._tembak(); n += 1; await t.tunggu(.08)
	t.cek("ditembaki: helikopter mundur", H.kabur, [n, H.darah]); u.hukum.bersihkan(); for i in 60: await t.tunggu(.25); if not H.ada: break
	t.cek("pergi dan hilang", not H.ada and not H.visible); u.kelahi.bubar()
func _bidik_heli(n: String, dekat_: float) -> void:
	var H: Heli = u.heli; var P: Vector3 = u.pemain.global_position; if dekat_ > 0: H.g.position = P + Vector3(15, 9, 6); H.v = Vector3.ZERO; H.g.reset_physics_interpolation()
	var d := H.g.position - P; u.yaw = atan2(-d.x, -d.z); u.pitch = .5 if dekat_ == 0 else .22; u._diam_kamera = -99; await t.tunggu(.25); await jepret(n)
## tingkat grafis dan penjaga kelancaran
func grafik() -> void:
	var H: Hemat = u.hemat; u.nasib.beku = true; await t.tunggu(.4); var a := []
	for m in [2, 1, 0, -1]: u.atur.mutu = m; u.terapkan(); await t.tunggu(1.2); a.append([u.lalu.jumlah, u.kamera.far, RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME)]); if _perlu(["grafik_%d" % m]): await jepret("grafik_%d" % m)
	t.cek("makin rendah makin ringan", a[0][0] > a[1][0] and a[1][0] > a[2][0] and a[2][0] > a[3][0] and a[3][1] < a[2][1], a); t.cek("Irit: tanpa bayangan", not u.surya.shadow_enabled)
	u.atur.mutu = 2; u.atur.oto = true; u.terapkan(); H.aktif = true; H.set_process(false); for i in 2: H.nilai(24.0)
	t.cek("FPS jatuh: ketajaman turun dulu", H.tingkat == 2 and u.mutu == 2 and H.skala() < .8, [H.tingkat, u.mutu]); for i in 2: H.nilai(24.0)
	t.cek("masih berat: tingkat grafis ikut turun", u.mutu == 0 and u.atur.mutu == 2, [u.mutu, u.atur.mutu]); H._jam = 100; for i in 7: H.nilai(60.0)
	t.cek("sudah longgar: naik satu tingkat", H.tingkat == 3 and u.mutu == 1, [H.tingkat, u.mutu]); H._jam = 105; H.nilai(25.0); for i in 20: H.nilai(60.0)
	t.cek("langsung berat lagi: tidak bolak-balik", H.tingkat == 4, H.tingkat); u._ubah_atur("mutu"); t.cek("ganti setelan: mulai dari awal", H.tingkat == 0 and u.mutu == 2, [H.tingkat, u.mutu]); H.aktif = false; H.set_process(true)
	u.panel.visible = true; await t.tunggu(.4); t.cek("panel setelan muat di layar", u.panel.get_global_rect().size.y < u.panel.get_viewport_rect().size.y, u.panel.get_global_rect().size); if _perlu(["grafik_panel"]): await jepret("grafik_panel")
	u.panel.visible = false
## foto saja: langsung ditempatkan, tanpa menunggu permainannya berjalan
func paket_foto() -> void:
	RenderingServer.render_loop_enabled = foto == ""
	var S: Sampingan = u.sampingan; var H: Heli = u.heli; var p: Pemain = u.pemain; u.nasib.beku = true; u.hukum.aktif = false; u.lalu.atur(8); u.atur.info = false; u.atur.malam = false; u.terapkan()
	for id: String in {"angkot_c": "angkot_kerja", "ambulans_c": "ambulans2", "truk_k": "truk_kerja"}:
		var n: String = {"angkot_c": "angkot_kerja", "ambulans_c": "ambulans2", "truk_k": "truk_kerja"}[id]; if not _perlu([n]): continue
		p.taruh(S.K[id].P + Vector3(1.4, 0, 0), 0); await t.tunggu(.2); if n == "angkot_kerja": S._hadirkan(); await jepret("juragan")
		print("mulai kerja ", Time.get_ticks_msec() / 1000); await u.kerja.mulai(id, false); print("sudah ", Time.get_ticks_msec() / 1000); for z in 30: await t.tunggu(.15); if p.motor and p.urusan == "": break
		u.yaw = p.arah + .95; u.pitch = -.14; u._diam_kamera = -99; await t.tunggu(.4); await jepret(n)
		if n == "ambulans2": await _ke_tuju(); await t.tunggu(.3); u.yaw = p.arah - PI / 2 - .5; u._diam_kamera = -99; await t.tunggu(.4); await jepret("ambulans_pasien")
		if n == "angkot_kerja": S.D.s = S.D.b[0].s - 5.0; await _ke_tuju(); await t.tunggu(.2); await jepret("angkot_naik")
		S.bubar(); if p.motor: p.motor.remove_meta("curian"); u.cerita._taruh(p.global_position, 0)
	if _perlu(["heli_siang", "heli_malam"]):
		u.kelahi.aktif = false; p.taruh(Vector3(30, 0, -36), 0); H.datang(); u.hukum.bintang = 5; u.hukum._isi = 1e6; H._tembak = 99.0; H.g.position = p.global_position + Vector3(17, 11, 8); H.v = Vector3.ZERO; H.g.reset_physics_interpolation(); await t.tunggu(.3); await _bidik_heli("heli_siang", 1.0)
		u.atur.malam = true; u.terapkan(); H.g.position = p.global_position + Vector3(44, 26, 30); H.v = Vector3.ZERO; H.g.reset_physics_interpolation(); await t.tunggu(1.6); await _bidik_heli("heli_malam", 0.0)
	if _perlu(["panel_grafik"]): u.panel.visible = true; await t.tunggu(.2); await jepret("panel_grafik"); u.panel.visible = false
	if _perlu(["polisi_runduk"]): await _lin_polisi(p.global_position)
	u.kelahi.aktif = true
	for n: String in ["smg", "laras", "kayu"]: if _perlu(["senjata_" + n]): u.kelahi.beri(n, 50); u.kelahi.pakai = n; u.kelahi._pasang(); u.kelahi.bidik = 4.0; await t.tunggu(.5); await sisi("senjata_" + n)
## kendaraan kerja berdiri di lajur kiri yang searah, tidak menindih garis tengah
func lajur_kerja() -> void:
	var S: Sampingan = u.sampingan; u.nasib.beku = true
	for id: String in ["angkot_c", "angkot_m", "truk_k", "ambulans_c"]:
		u.pemain.taruh(S.K[id].P + Vector3(1.4, 0, 0), 0); await t.tunggu(.3); await u.kerja.mulai(id, false); if u.kerja.k == null: t.cek(id + ": dapat kendaraan", false); continue
		var k: Kendaraan = u.kerja.k; var P := Vector2(k.global_position.x, k.global_position.z); var f := Vector2(cos(k.rotation.y), -sin(k.rotation.y)); var L := []
		for l: Curve3D in u.lalu.rute: var o := l.get_closest_offset(Vector3(P.x, 0, P.y)); var z := l.sample_baked(o); var e := l.sample_baked(o + 2.0) - z; var j := Vector2(z.x, z.z).distance_to(P); if j < 14.0: L.append([snappedf(j, .1), snappedf(Vector2(e.x, e.z).normalized().dot(f), .01), snappedf((Vector2(z.x, z.z) - P).dot(Vector2(-f.y, f.x)), .1)])
		var c: Vector2 = u.cerita.jaring.get_closest_position_in_segment(P); t.cek(id + ": di lajur searah", L.any(func(z): return z[0] < .6 and z[1] > .8), [P, "jaring", snappedf(c.distance_to(P), .1), L]); S.bubar(); if u.pemain.motor: u.pemain.motor.remove_meta("curian"); u.cerita._taruh(u.pemain.global_position, 0)
func pintu() -> void:   # semua mobil: dari empat sisi, orangnya sampai ke pintu tanpa menunggu batas 8 detik
	var p: Pemain = u.pemain; u.lalu.atur(0); u.pejalan.atur(0); u.hukum.aktif = false; u.pindah(Vector3(150, 0, 21), 0); await t.tunggu(.6)
	for j in Kendaraan.PANJANG:
		var m := Kendaraan.buat(j, u.dunia.gabung, Color(.4, .4, .4)); u.add_child(m); if m.dua or m.kabin.is_empty(): m.queue_free(); continue
		m.global_position = Vector3(150, 0, 14); var L := []
		for v in [Vector3(0, 0, -2.6), Vector3(0, 0, 2.6), Vector3(7, 0, -.4), Vector3(-7, 0, .4)]:
			p.taruh(m.to_global(v), 0); p.naik(m); var n := 0.0; while p.urusan == "dekati" and n < 9.0: await get_tree().physics_frame; n += 1.0 / 60
			L.append(snappedf(n, .1)); while p.urusan != "": await get_tree().physics_frame
			p.turun(); for i in 300: await get_tree().physics_frame; if p.motor == null and p.urusan == "": break
		t.cek("pintu %s" % j, L.max() < 7.5, [L, p.sisi_pintu(m).z, Kendaraan.LEBAR[j]]); u.parkir.erase(m); m.queue_free()
func sampul() -> void:   # gambar sampul: malam habis hujan, garis polisi, dan motor Bapak
	var p: Pemain = u.pemain; var H: Hukum = u.hukum; H.set_physics_process(false); H.set_process(false); u.lalu.atur(0); u.pejalan.atur(0); u.cuaca.paksa("cerah", 90); u.cuaca.basah = 1.0; u.nasib.jam = 18.7; u.nasib.beku = true; u.nasib.segar(true)
	var a := -.62; var d := Vector3(cos(a), 0, -sin(a)); var n := Vector3(-d.z, 0, d.x); var P := Vector3(150, 0, 21.0) + n * 4.4; u.dunia.siapkan(Vector2(P.x, P.z), 640.0); u.pindah(P, 0); await t.tunggu(1.5)
	for x in [[11.5, -1.9, .75], [14.5, 2.9, -.5]]:
		var U_: Hukum.Unit = H._mobil("sedan", P + d * x[0] + n * x[1], a + PI + x[2])
		for i in 2: var o := OmniLight3D.new(); o.light_color = Color(1, .06, .04) if i else Color(.08, .22, 1); o.light_energy = 7.0; o.omni_range = 11.0; o.position = Vector3(-.2, 2.1, .8 if i else -.8); U_.k.add_child(o)
	for z in [[7.2, 1.02, .10], [7.6, .70, -.14]]:   # garis polisi
		var A: Vector3 = P + d * z[0] - n * 3.6; var B: Vector3 = P + d * (z[0] + .5) + n * 4.4; A.y = u.dunia.tinggi_di(A.x, A.z, 1.0) + z[1]; B.y = u.dunia.tinggi_di(B.x, B.z, 1.0) + z[1] + z[2]; var q := MeshInstance3D.new(); var b := BoxMesh.new(); b.size = Vector3(A.distance_to(B), .10, .004); q.mesh = b; var w := StandardMaterial3D.new(); w.albedo_color = Color(.98, .80, .05); w.emission_enabled = true; w.emission = Color(.98, .74, .03); w.emission_energy_multiplier = .35; w.roughness = .5; q.material_override = w; u.add_child(q); q.position = (A + B) / 2; q.look_at_from_position(q.position, q.position + (B - A).cross(Vector3.UP), Vector3.UP)
		for i in 7: var l := Label3D.new(); l.text = "GARIS POLISI"; l.font_size = 48; l.pixel_size = .0017; l.outline_size = 0; l.modulate = Color(.05, .05, .05); q.add_child(l); l.position = Vector3(-b.size.x / 2 + (i + .5) * b.size.x / 7, 0, -.004); l.rotation.y = PI; l.double_sided = true
	var m := Kendaraan.buat("bebek", u.dunia.gabung, Color(.10, .22, .16)); u.add_child(m); m.position = P + d * .9 + n * 1.5; m.position.y = u.dunia.tinggi_di(m.position.x, m.position.z, 1.0); m.rotation.y = a + .55; m.miring.rotation.x = -.12
	p.taruh(P + n * .35 + d * .5, atan2(d.x, d.z) - PI / 2 - .25); var sn := OmniLight3D.new(); sn.light_color = Color(1, .86, .68); sn.light_energy = 1.3; sn.omni_range = 6.0; u.add_child(sn); sn.position = P - d * 1.6 + n * 1.8 + Vector3(0, 2.5, 0)
	u.kontrol.visible = false; u.set_process(false); var C := P - d * 3.0 + n * .6; C.y = u.dunia.tinggi_di(C.x, C.z, 1.0) + 1.25; var K_: Camera3D = u.kamera; K_.fov = 44; await t.tunggu(1.2); u._lap.visible = false; K_.look_at_from_position(C, P + d * 4.0 - n * .15 + Vector3(0, 1.42, 0)); await jepret("sampul")
# ------------------------------------------------------------------ dua geng
func _geng_siap(g: String) -> void:
	var V: Dictionary = u.cerita.V; V.geng = g; V.geng_percaya = 50; V.geng_damai = 0; u.geng._lama = g; u.geng._hari = u.nasib.hari; V.geng_kuasa = u.geng.kuasa(g)
func geng() -> void:   # tempat, ajakan lewat telepon, menu HP, jatah harian, pindah pihak, damai
	var N: Geng = u.geng; var V: Dictionary = u.cerita.V; var S := get_viewport().world_3d.direct_space_state; u.lalu.atur(0); u.nasib.beku = false; u.nasib.jam = 15.0; u.hukum.aktif = true; u.kisah.diam = false; u.cerita.V.gaya = Gaya.AWAL.duplicate(true)
	for g in Geng.G:
		var k: Array = Geng.G[g].markas; u.pindah(Vector3(k[0] + 9, 0, k[1] + 9), 0); u.dunia.siapkan(Vector2(k[0], k[1]), 200.0); await t.tunggu(1.4); var b := BoxShape3D.new(); b.size = Vector3(4, 1.4, 4); var q := PhysicsShapeQueryParameters3D.new(); q.shape = b; q.collision_mask = 2; q.transform.origin = Vector3(k[0], u.dunia.tinggi(k[0], k[1]) + 1.1, k[1]); var R := S.intersect_shape(q)
		t.cek("markas %s di tempat terbuka" % g, R.all(func(x): return N.is_ancestor_of(x.collider)), R.map(func(x): return str(x.collider.get_path()))); t.cek("ketua %s ada di markas" % g, u.kisah.letak(Geng.G[g].ketua) != null and u.cerita.orang.has(Geng.G[g].ketua), u.cerita.orang.keys()); t.cek("penjaga %s" % g, N.penjaga.size() >= 2); u.pindah(Vector3(k[0] + cos(k[2]) * 5.5, 0, k[1] - sin(k[2]) * 5.5), 0); _hadap(Vector3(k[0], 0, k[1])); await t.tunggu(.6); await jepret("markas_" + g)
	t.cek("lima wilayah di jalan", N.P_.size() == 5 and N.P_.keys().all(func(w): return Vector2(N.P_[w].x, N.P_[w].z).distance_to(Geng.WILAYAH[w][1]) < 60), N.P_)
	u.pindah(Vector3(-1600, 0, -2290), 0); await t.tunggu(.5); V.gaya = Gaya.AWAL.duplicate(true); N._puncak = 2; N._lolos(2); t.cek("lolos bintang dua belum ditawari", int(V.geng_lolos) == 0); N._puncak = 3; N._lolos(3); t.cek("lolos bintang tiga tercatat", int(V.geng_lolos) == 1)
	for i in 400: await t.tunggu(.1); if u.pilih_ != null: break
	t.cek("geng pelabuhan menelepon", u.pilih_ != null and str(V.geng_tawar) == "jangkar", [V.geng_tawar, u.pilih_]); await jepret("telepon"); if u.pilih_ == null: return
	await tb(u.pilih_.find_children("*", "Button", true, false)[0])
	await t.tunggu(1.0); await jepret("dialog_geng"); await _ngobrol()
	await t.tunggu(.8); t.cek("jadi anggota Anak Jangkar", N.ikut() == "jangkar" and N._lama == "jangkar" and int(V.geng_kuasa) == 2, [N.ikut(), V.geng_kuasa, V.geng_percaya])
	Hp.buka(u); await t.tunggu(.3); t.cek("menu Geng di HP", (u.pilih_ as Laci).tombol.has("geng")); N.menu(u.pilih_); await t.tunggu(.3); await jepret("hp_geng"); (u.pilih_ as Laci).tutup(); await t.tunggu(.3)
	var uang: int = V.uang; u.nasib.hari += 1; await t.tunggu(.8); t.cek("jatah harian dari dua wilayah", int(V.uang) == uang + 2 * Geng.JATAH, int(V.uang) - uang)
	var h := 0; while N.acara(h).is_empty(): h += 1
	t.cek("tawuran cuma Rabu dan Sabtu", h % 7 in Geng.HARI_RIBUT and range(30).all(func(x): return N.acara(x).is_empty() or x % 7 in Geng.HARI_RIBUT)); u.nasib.hari = h; N._hari = h; var a := N.acara(h); u.nasib.hari = h + 1; await t.tunggu(.8); t.cek("tawuran tetap terjadi tanpa pemain", int(V.geng_beres) == h and N.pemilik(a.w) in ["jangkar", "tungku"], [V.geng_beres, a, V.geng_wilayah])
	# damai: lewat tiga percakapan
	V.geng_percaya = 70; u.nasib.jam = 15.0
	for z in [["imas", 1], ["wira", 2], ["imas", 2]]:
		var k: Array = Geng.G["jangkar" if z[0] == "imas" else "tungku"].markas; u.pindah(Vector3(k[0] + cos(k[2]) * 1.5, 0, k[1] - sin(k[2]) * 1.5), 0); await t.tunggu(1.6); u.kisah.sapa(z[0]); await _ngobrol(); await t.tunggu(.6); t.cek("rembuk dengan " + z[0], int(V.geng_rembuk) == z[1], [V.geng_rembuk, V.geng_damai])
	t.cek("kedua geng berdamai", int(V.geng_damai) == 1); V.geng_damai = 0
	N.keluar(); t.cek("keluar dihitung khianat", N.ikut() == "" and int(V.geng_khianat) == 1); V.geng_damai = 1; t.cek("damai: tidak ada tawuran lagi", range(30).all(func(x): return N.acara(x).is_empty()))
func _kamera_bebas(q: Vector3, d: Vector3, n: String) -> void:
	if foto == "": return
	u.set_process(false); u.kamera.global_position = q + d; u.kamera.look_at(q + Vector3(0, .8, 0)); u.kamera.reset_physics_interpolation(); await jepret(n); u.set_process(true)
func _hadap(P: Vector3) -> void: var g: Vector3 = P - u.pemain.global_position; u.yaw = atan2(-g.x, -g.z); u._yaw = u.yaw; u.pitch = -.16; u._diam_kamera = 0
func _ngobrol(k := 0) -> String:   # jalankan percakapan sampai habis, selalu pilih jawaban ke-k
	var D: Dialog = u.cerita.dlg; var teks := ""
	for i in 400:
		await t.tunggu(.15); if not u.cerita.aktif: break
		if D.visible and D._pilihan.size(): D.pilih(mini(k, D._pilihan.size() - 1))
		elif D.visible: teks += D.isi.text + "|"; D.maju()
	return teks
func geng_bantu() -> void:   # dikejar waktu menyetir, lalu dijemput waktu jalan kaki
	var H: Hukum = u.hukum; var N: Geng = u.geng; _geng_siap("jangkar"); H.aktif = true; u.nasib.beku = false; u.nasib.jam = 13.0; u.lalu.atur(0); var p: Pemain = u.pemain; var i := 0; var best := 0.0
	for r in u.lalu.rute.size(): if u.lalu.rute[r].get_baked_length() > best: best = u.lalu.rute[r].get_baked_length(); i = r
	var c: Curve3D = u.lalu.rute[i]; var m: Kendaraan = u.parkir.filter(func(k): return not k.dua and not k.garpu)[0]; p.taruh(m.to_global(p.sisi_pintu(m)), 0); await t.tunggu(.3); u.dekat = m; u.tekan("naik")
	for z in 80: await t.tunggu(.1); if p.motor and p.urusan == "": break
	var s := best * .1; var A0 := c.sample_baked(s); p.global_position = Vector3(A0.x, u.dunia.tinggi(A0.x, A0.z) + .1, A0.z); await t.tunggu(1.0); H.bersihkan(); H.naikkan(3); var n := 0; var datang := -1; var sibuk := 0; var turun := 0; var f_ := 0; var sudah := false
	while n < 60 * 70 and not H._sidang and H.bintang > 0:
		var lj := 15.0 if sudah else 0.0; sudah = sudah or H.tahu and H.U.any(func(x): return x.k.position.distance_to(p.global_position) < 45); s = fmod(s + lj / 60, best * .9); var A := c.sample_baked(s); var B := c.sample_baked(s + 2); p.arah = atan2(-(B.z - A.z), B.x - A.x); p.y = u.dunia.tinggi_di(A.x, A.z, p.y + .5); p.global_position = Vector3(A.x, p.y + .05, A.z); p.laju = lj; H.pegang = 0; await get_tree().physics_frame; n += 1; u.nasib.sehat = 100
		if N.M.size() and datang < 0 and N.M.any(func(x): return x.x.k.position.distance_to(p.global_position) < 60): datang = n / 60
		if H.U.any(func(x): return x.lawan): sibuk += 1
		if n % 300 == 0: print("  dtk ", n / 60, " bintang ", H.bintang, " tahu ", H.tahu, " polisi ", H.U.map(func(x): return [int(x.k.position.distance_to(p.global_position)), x.lawan, x.mogok]), " geng ", N.M.map(func(x): return [int(x.x.k.position.distance_to(p.global_position)), snappedf(x.x.v, .1), x.turun, x.pergi]), " tunggu ", N._tunggu)
		turun = maxi(turun, N.anggota().size()); 
		if f_ == 0 and sibuk > 40 and N.anggota().size() > 1 and N.anggota()[0].o.global_position.distance_to(p.global_position) < 60: f_ = 1; await _kamera_bebas(N.anggota()[0].o.global_position, Vector3(7, 3.2, 7), "bantu")
	print("BANTU datang dtk ", datang, " polisi sibuk dtk ", sibuk / 60, " orang turun ", turun, " lama ", n / 60, " bintang ", H.bintang, " tugas ", u.cerita.V.geng_bantu)
	t.cek("mobil geng datang waktu dikejar", datang >= 0 and int(u.cerita.V.geng_bantu) == 1, [datang, u.cerita.V.geng_bantu]); t.cek("polisi dibuat sibuk, orangnya turun", sibuk > 60 and turun >= 2, [sibuk, turun]); if H._sidang: await terang()
func geng_jemput() -> void:   # jalan kaki, polisi datang, mobil geng menjemput sampai markas
	var H: Hukum = u.hukum; var N: Geng = u.geng; _geng_siap("jangkar"); H.aktif = true; u.nasib.beku = false; u.nasib.jam = 13.0; u.lalu.atur(0); var p: Pemain = u.pemain; di("mall"); await t.tunggu(1.0); H.bersihkan()
	H.naikkan(3); N._tunggu = 1.0; var dapat := false
	for z in 700:
		await t.tunggu(.1); u.nasib.sehat = 100; H.pegang = 0; if H._sidang: break
		if z % 50 == 0: print("  kaki ", z / 10, " bintang ", H.bintang, " tahu ", H.tahu, " polisi ", H.U.map(func(x): return [int(x.k.position.distance_to(p.global_position)), x.lawan, x.o != null]), " geng ", N.M.map(func(x): return [int(x.x.k.position.distance_to(p.global_position)), snappedf(x.x.v, .1), x.turun, x.pergi]))
		for x in N.M: if x.tiba and x.x.k.position.distance_to(p.global_position) > 7.0: p.global_position = x.x.k.to_global(Vector3(0, .1, 3.0)); p.y = p.global_position.y
		if u.aksi.size() and u.aksi[0] == "Masuk": dapat = true; break
	t.cek("mobil geng menjemput", dapat, [N.M.map(func(x): return [x.turun, x.tiba, x.x.k.position.distance_to(p.global_position)]), H.bintang]); if not dapat: return
	_hadap(N.M.filter(func(x): return not x.turun)[0].x.k.position); await t.tunggu(.3); await jepret("jemput"); u.tekan("aksi"); for z in 40: await t.tunggu(.1); if u.angkutan.di_atas(): break
	t.cek("sudah di dalam mobil geng", u.angkutan.di_atas() and p.motor != null and p.motor.jenis == "safari"); await t.tunggu(3.0); await jepret("kabur_geng"); u.angkutan.naik.s = maxf(u.angkutan.naik.s, u.angkutan.naik.L - 60.0); for z in 200: await t.tunggu(.1); if not u.angkutan.di_atas(): break
	var k: Array = Geng.G.jangkar.markas; t.cek("sampai markas, bintang hilang", H.bintang == 0 and p.motor == null and Vector2(p.global_position.x - k[0], p.global_position.z - k[1]).length() < 45, [H.bintang, p.global_position]); await terang(); await jepret("di_markas")
func tawuran() -> void:   # dua geng ribut: pemain menonton, lalu ikut
	var N: Geng = u.geng; var V: Dictionary = u.cerita.V; u.lalu.atur(8); u.hukum.aktif = true; u.nasib.beku = false; _geng_siap("tungku"); var h: int = u.nasib.hari; u.nasib.jam = 21.2; V.geng_rencana = {"hari": h, "w": "antasari"}; var P: Vector3 = N.P_.antasari; u.pindah(P + Vector3(26, 0, 6), PI / 2); u.dunia.siapkan(Vector2(P.x, P.z), 200.0); u.hukum.bersihkan()
	for i in 60: await t.tunggu(.1); if N.T.size(): break
	t.cek("tawuran mulai di wilayah yang direncanakan", N.T.size() and N.T.a.serang == "tungku" and N.T.a.jaga == "jangkar", N.T); if N.T.is_empty(): return
	t.cek("dua kubu berhadapan", N.anggota("jangkar").size() >= 3 and N.anggota("tungku").size() >= 3, [N.anggota("jangkar").size(), N.anggota("tungku").size()]); await t.tunggu(1.0); u.pemain.taruh(P + N.T.arah.cross(Vector3.UP) * 13.0, 0); _hadap(P); await t.tunggu(.8); _hadap(P); await jepret("hadap"); var n := 0; var jatuh := 0; var kena := 0; var fps := Time.get_ticks_msec(); var s0: float = u.nasib.sehat
	while N.T.size() and n < 1000:
		await t.tunggu(.1); n += 1; u.nasib.sehat = 100; jatuh = maxi(jatuh, u.kelahi.F.filter(func(f): return f.regu != "" and f.mode == "jatuh").size()); if n in [45, 75, 110]: await _kamera_bebas(N.anggota()[0].o.global_position, Vector3(4, 2.4, 7.5), "ribut%d" % n)
	print("TAWURAN lama ", n / 10, " jatuh ", jatuh, " ms ", Time.get_ticks_msec() - fps, " pemilik ", N.pemilik("antasari"), " sehat ", u.nasib.sehat, " bintang ", u.hukum.bintang)
	t.cek("ada yang roboh, lalu selesai", jatuh >= 3 and N.T.is_empty(), [jatuh, n]); t.cek("wilayahnya berpindah ke pemenang", N.pemilik("antasari") in ["jangkar", "tungku"] and int(V.geng_beres) == h); t.cek("cuma menonton tidak bikin bintang", u.hukum.bintang == 0, u.hukum.bintang); for z in 60: await t.tunggu(1.0); if not u.kelahi.F.any(func(f): return f.regu != ""): break
	t.cek("semua orangnya bubar", u.kelahi.F.filter(func(f): return f.regu != "").is_empty(), u.kelahi.F.map(func(f): return [f.regu, f.mode, f.t])); t.cek("jalan dibuka lagi", N.tutup == Vector3.INF and u.sampingan.judul == "")
	u.nasib.sehat = 100; N.sergap("jangkar", 2); await t.tunggu(6.0); t.cek("disergap: pemain kena pukul dan bisa melawan", u.nasib.sehat < 100 and u.kelahi.ada_lawan(), [u.nasib.sehat]); _hadap(N.anggota("jangkar")[0].o.global_position); await jepret("sergap"); var f: Kelahi.Petarung = N.anggota("jangkar")[0]; var j0: int = V.jahat; for i in 12: u.kelahi.luka(f, 20, Vector3.RIGHT)
	t.cek("pemain menjatuhkan penyerang", f.mode == "jatuh" and int(V.jahat) == j0 + 1, [f.mode, V.jahat])
