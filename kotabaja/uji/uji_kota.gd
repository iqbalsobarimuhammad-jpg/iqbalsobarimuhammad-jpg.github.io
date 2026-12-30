extends Node
## Uji kehidupan kota dengan ketukan jari sungguhan: peta penuh, Tarikan, angkot, kereta, tidur, makan, kejahatan. -- ujikota <bagian>[,bagian] [waktu] [hukum] [foto=awalan]
var t: Node; var u: Node; var foto := ""; var hanya := []
func main_(a: Array) -> void:
	u = t.utama; print("mulai ", Time.get_ticks_msec())
	for x in a:
		if x.begins_with("foto="): foto = x.substr(5)
		elif x.begins_with("hanya="): hanya = Array(x.substr(6).split(","))
	u.cerita.berkas = "user://uji_kota_%d.json" % OS.get_process_id(); for e in ["", ".bak"]: if FileAccess.file_exists(u.cerita.berkas + e): DirAccess.remove_absolute(u.cerita.berkas + e)
	u.lalu.acak.seed = 4; await t.tunggu(.4); u.cerita.bebas(); u.cerita.V.uang = 200000; if foto != "": Engine.max_physics_steps_per_frame = 40; u.atur.mutu = 2; u.atur.info = false; u.terapkan(); RenderingServer.render_loop_enabled = false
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
	var s: Dictionary = Cerita.baca(u.cerita.berkas); t.cek("jam dan badan ikut tersimpan", s.has("nasib") and int(s.nasib.hari) == 1 and int(s.langkah) == -1, s.get("nasib")); u.cerita.V.uang = 1; u.cerita.simpan_bebas(); u.cerita.V.uang = 9; u.cerita.bebas(); t.cek("Jelajah bebas meneruskan simpanan", u.cerita.V.uang == 1 and N.hari == 1, [u.cerita.V.uang, N.hari]); t.cek("Lanjut cerita tidak menerima simpanan jelajah", not u.cerita.lanjut())
	u.cerita.V.uang = 100000; N.jam = 14.0; di("toko"); N.tenaga = .01; await t.tunggu(3.5); t.cek("tenaga habis: pingsan, bangun di rumah", u.di_titik("rumah", "bangun", 2.5) and N.tenaga > 40 and u.cerita.V.uang == 85000, [N.tenaga, u.cerita.V.uang]); N.beku = true
func hukum() -> void:
	var H: Hukum = u.hukum; var p: Pemain = u.pemain; H.aktif = true; u.cerita.V.nama = 50; di("rumah"); await t.tunggu(.6); var ms: Array = u.parkir.filter(func(k): return k.has_meta("milik")); t.cek("motor di garasi milik sendiri", ms.size() > 0, ms.size()); if ms.size(): p.taruh(ms[0].global_position + Vector3(.7, 0, .7), 0); await t.tunggu(.5); await tk("naik"); await t.tunggu(3); t.cek("motor sendiri: tidak berdosa", p.motor != null and u.cerita.V.jahat == 0); u.tekan("turun"); await t.tunggu(1.6)
	u.pindah(Vector3(5.6, 0, -42.0), 0); await t.tunggu(.6); t.cek("motor orang ditandai", u.dekat != null and not Hukum.milik(u.dekat)); await jepret("ambil"); await tk("naik"); await t.tunggu(3.2); t.cek("ambil motor orang: jahat naik, nama turun", u.cerita.V.jahat >= 4 and u.cerita.V.nama <= 47, [u.cerita.V.jahat, u.cerita.V.nama]); await t.tunggu(3.0); t.cek("saksi melapor: buron", H.bintang >= 1 and H.lihat < 4, [H.bintang, u.kontrol.teks_pesan]); var n := 0; while n < 60 * 35 and not H.U.any(func(x): return x.k.position.distance_to(p.global_position) < 20): await get_tree().physics_frame; n += 1
	t.cek("polisi datang", H.U.size() > 0 and n < 60 * 35, [H.U.size(), n / 60]); await jepret("polisi"); n = 0; while H.bintang > 0 and n < 60 * 40: await get_tree().physics_frame; n += 1
	await terang(); var z: Array = u.dunia.D.tempat.polsek.titik.lepas; t.cek("diam saja: tertangkap, denda, di kantor polisi", p.global_position.distance_to(Vector3(z[0], z[1], z[2])) < 4 and u.cerita.V.uang < 200000 and p.motor == null and H.U.is_empty(), [u.cerita.V.uang, n / 60]); await jepret("bebas")
	H.naikkan(2); await t.tunggu(3); t.cek("dua polisi dikirim", H.U.size() >= 1, H.U.size()); di("pantai"); for x in H.U: x.k.position += Vector3(4000, 0, 0); H.set_physics_process(false); H.lihat = 18.5; H.set_physics_process(true); n = 0; while H.bintang > 0 and n < 60 * 30: await get_tree().physics_frame; n += 1
	t.cek("lolos kalau polisi kehilangan jejak", H.bintang == 0, n / 60); di("jalan_") if false else null; u.pindah(Vector3(112, 0, -5.4), -.62); await t.tunggu(1.0); var q = null; for i in u.lalu.jumlah: if u.lalu.K[i].k.position.distance_to(p.global_position) < 200: q = u.lalu.K[i]; break
	q.vmaks = 0.0; q.v = 0; await t.tunggu(.3); p.taruh(q.k.global_position - q.k.global_basis.z * (float(Kendaraan.LEBAR.get(q.k.jenis, .4)) + .6), 0); await t.tunggu(.5); t.cek("kendaraan berhenti bisa direbut", u.rebut != null, u.dekat); var j: float = u.cerita.V.jahat; await tk("naik"); await t.tunggu(6.5); t.cek("rebut: pengemudi kabur, kita menyetir", p.motor != null and H.korban.size() > 0 and u.cerita.V.jahat >= j + 7, [p.urusan, H.korban.size(), u.cerita.V.jahat]); await jepret("rebut"); q.vmaks = 9.0
	H.bersihkan(); var o = u.pejalan.O.filter(func(x): return not x.diam and x.o.visible)[0]; var ca: Vector3 = o.c.sample_baked(o.s); var cb: Vector3 = o.c.sample_baked(o.s - 6.0 if o.s > 8 else o.s + 6.0); var g := ca - cb; p.taruh(cb, atan2(-g.z, g.x)); o.jeda = 9.0; o.gaya = "Hp"; o.takut = 0; p.laju = 9; p.gas = 1; await t.tunggu(1.1); p.gas = 0; t.cek("menabrak orang: jatuh dan dihitung", o.jatuh > 0 and u.cerita.V.jahat > j + 10, [o.jatuh, u.cerita.V.jahat]); await jepret("tabrak"); H.bersihkan(); H.aktif = false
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
	u.lalu.atur(0); u.cerita.baru(); await t.tunggu(1.0); u.cerita.tutup_kartu(); await t.tunggu(.5); u.cerita.dlg.visible = false; u.kontrol.visible = true; u.cerita.i = 1; u.cerita._maju(); await t.tunggu(1.0); print("langkah ", u.cerita.i, " ", u.cerita.L().j)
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
func lama() -> void:   # simpanan dari versi 0.10.2 (tanpa jam, badan, kejahatan) tetap bisa dibuka
	u.cerita.simpan_bebas(); var d := Cerita.baca(u.cerita.berkas); d.erase("nasib"); d["var"].erase("jahat"); d["var"].uang = 4321; var f := FileAccess.open(u.cerita.berkas, FileAccess.WRITE); f.store_string(JSON.stringify(d)); f.close(); u.nasib.hari = 5; u.nasib.beku = false; u.cerita.bebas(); await t.tunggu(.5)
	t.cek("simpanan lama terbuka", u.cerita.V.uang == 4321 and u.cerita.V.get("jahat", -1) == 0 and u.nasib.hari == 0 and absf(u.nasib.jam - 8.0) < .1 and u.nasib.tenaga > 90, [u.cerita.V.uang, u.cerita.V.get("jahat"), u.nasib.data()])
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
func takdir() -> void:   # syarat, tawaran, adegan, buku, dan tersimpan walau main ulang
	var K: Takdir = u.takdir; K.berkas = "user://uji_takdir_%d.json" % OS.get_process_id(); K.baca_buku(); u.lalu.atur(0); u.nasib.beku = false; u.nasib.jam = 10.0; di("mall"); await t.tunggu(.5); t.cek("30 ending", K.D.size() == 30 and K.dilihat().is_empty())
	t.cek("awalnya semua terkunci", K.D.all(func(e): return not K.terbuka(e))); var S := {"raja_aspal": func(): u.tarikan.T.n = 40; u.cerita.V.bintang = 4.8, "juragan": func(): for i in 5: u.bengkel.G.append({"id": 50 + i, "j": "bebek", "p": [9000.0, 0.0, 9000.0, 0.0], "w": [1, 1, 1], "w2": [0, 0, 0]}), "bui": func(): K.H.tangkap = 5, "nama_baik": func(): u.cerita.V.nama = 96; u.cerita.V.jahat = 0, "penadah": func(): K.H.jual = 8; u.cerita.V.jahat = 80, "jagoan": func(): K.H.gelut = 12, "tumbang": func(): K.H.pingsan = 4, "map_cokelat": func(): u.cerita.V.bukti = 20, "bus_malam": func(): u.nasib.hari = 31; u.cerita.V.uang = 50000, "okb": func(): u.cerita.V.uang = 100000000}; t.cek("sepuluh ending bebas diuji semua", K.D.filter(func(e): return e.has("syarat")).size() == S.size())
	var hanya := OS.get_environment("HANYA"); for id in S:
		if hanya != "" and id not in hanya: continue
		S[id].call(); var e: Dictionary = K.D.filter(func(x): return x.id == id)[0]; t.cek("syarat %s terpenuhi" % id, K.terbuka(e)); var P: Vector3 = u.pemain.global_position; K.periksa(); await t.tunggu(.3); t.cek("ditawarkan: " + id, u.pilih_ != null and K._tawar.has(id), u.pilih_); if u.pilih_ == null: continue
		await tb(u.pilih_.find_children("*", "Button", true, false)[0]); for i in 40: await t.tunggu(.1); if K._isi != null and K._n == 0 and u.tirai.color.a < .02: break
		await t.tunggu(1.4); await jepret("t_" + id)
		for i in e.naskah.size(): await t.tunggu(.55); await ketuk(Vector2(500, 300)); if i == 0: await t.tunggu(.6); await jepret("u_" + id)
		await t.tunggu(.4); if id == "raja_aspal": await jepret("t_kartu")
		var B: Array = u.pilih_.find_children("*", "Button", true, false) if u.pilih_ else []; t.cek("tamat: " + id, B.size() == 2 and K.buku.has(id)); if B.size(): await tb(B[0])
		for i in 40: await t.tunggu(.1); if K._main.is_empty() and u.tirai.color.a < .02: break
		t.cek("kembali main di tempat semula", u.pilih_ == null and u.kontrol.visible and u.pemain.global_position.distance_to(P) < 1.0, u.pemain.global_position.distance_to(P)); u.pilih_ = u.pilih_; await t.tunggu(.2)
	Hp.buka(u); await t.tunggu(.2); t.cek("HP tidak memajang daftar ending", not (u.pilih_ as Laci).tombol.has("takdir")); await tb((u.pilih_ as Laci).tutup_); await t.tunggu(.3); u.cerita.buka_menu(); await t.tunggu(.3); var M: Array = u.cerita.menu.find_children("*", "Button", true, false).filter(func(b): return b.text.begins_with("Ending")); t.cek("menu awal: ending yang pernah dilihat", M.size() == 1); await tb(M[0]); await t.tunggu(.4); await jepret("buku"); await tb((u.pilih_ as Laci).tutup_); await t.tunggu(.3); t.cek("kembali ke menu awal", u.cerita.menu != null); u.cerita.menu.queue_free(); u.cerita.menu = null; u.cerita.baru(); K.baca_buku(); t.cek("catatan tetap ada sesudah mulai baru", K.dilihat().size() == (10 if hanya == "" else hanya.split(",").size()) and K.H.tangkap == 0); DirAccess.remove_absolute(K.berkas)
func sangkut() -> void:   # motor yang menempel tembok harus bisa lepas
	var p: Pemain = u.pemain; u.lalu.atur(0); di("untirta"); await t.tunggu(1.0); var m := Kendaraan.buat("bebek", u.dunia.gabung, Color.RED); u.add_child(m); m.global_position = p.global_position + Vector3(1.2, 0, 0); m.set_meta("milik", true); m.keras(true); u.parkir.append(m); await _naiki(m); p.global_position = Vector3(-477.8486, 0.1, -767.6343); p.y = 0; p.arah = -38.8394818178471; p.laju = 0; await t.tunggu(.4); u.kontrol.set_process(false)
	for mode in [[1, 0, -.15], [0, 1, -.15], [0, 1, 1.0], [0, 1, -1.0], [1, 0, 1.0], [1, 0, -1.0], [1, 0, 1.0], [1, 0, 0]]:
		var a := p.global_position; p.gas = mode[0]; p.rem_ = mode[1]; p.masukan = Vector2(mode[2], 0); await t.tunggu(1.5); var L := []; for i in p.get_slide_collision_count(): var c := p.get_slide_collision(i); L.append([c.get_collider(), c.get_normal(), c.get_position(), c.get_depth()])
		print(mode, " pindah ", p.global_position - a, " laju ", p.laju, " arah ", p.arah, " ", L)
	t.cek("motor lepas dari celah sempit", p.global_position.distance_to(Vector3(-477.8486, 0, -767.6343)) > 3.0, p.global_position); u.kontrol.set_process(true)
func tepi() -> void:   # semua titik jemput harus di pinggir jalan, bukan di lapangan
	var p: Pemain = u.pemain; var R: Tarikan = u.tarikan; u.lalu.atur(0); var g: Dictionary = u.dunia.D.gps; var J := []; for q: Vector2 in R._tepi:
		var b := 1e9; for x in g.e: var a := Vector2(g.n[x[0]][0], g.n[x[0]][1]); var c := Vector2(g.n[x[1]][0], g.n[x[1]][1]); b = minf(b, Geometry2D.get_closest_point_to_segment(q, a, c).distance_to(q))
		J.append(b)
	J.sort(); print("titik ", J.size(), " jarak ke jalan: ", J[0], " / ", J[J.size() / 2], " / ", J[-1])
	R.acak.seed = 11; for i in 8:
		var q: Vector2 = R._tepi[R.acak.randi() % R._tepi.size()]; u.dunia.siapkan(q); u.pindah(Vector3(q.x, .1, q.y), 0); for k in 60: await t.tunggu(.1); if k > 8 and not u.dunia.sibuk(): break
		var gx := p.global_position; u.tandai(gx, "x"); u.yaw = i * .8; u.pitch = -.6; u._diam_kamera = -9; await t.tunggu(.6); print("tepi", i, " ", gx, " ", u.nama_di(q), " tinggi ", p.y); await jepret("tepi%d" % i)
