extends "res://uji/uji_trailer.gd"
## Merekam misi yang benar-benar dimainkan: tombol, percakapan, dan kendaraan digerakkan dengan jari di layar. -- misi <adegan>[,adegan] <awalan gambar>
## rol(nama) mulai menyimpan bingkai (30 per detik), cut() berhenti; di antaranya waktu jalan terus tanpa digambar.
## Dijalankan dengan --write-movie supaya suara permainannya ikut: baris "ROL nama bingkai" mencatat letaknya di rekaman suara.
var on := false; var nama := ""; var ik := 0; var kk := Callable(); var jejak_: Control; var S_ := []; var belok := 0.0; var BATAS_ := []   # BATAS=adegan:dari:sampai[:langkah:mulai] bingkai yang benar-benar digambar
func main_(a: Array) -> void:
	for z in OS.get_environment("BATAS").split(",", false): BATAS_.append(z.split(":"))
	process_priority = 100; var l := CanvasLayer.new(); l.layer = 90; add_child(l); jejak_ = Control.new(); jejak_.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); jejak_.mouse_filter = Control.MOUSE_FILTER_IGNORE; l.add_child(jejak_); jejak_.draw.connect(_gambar_jari)
	await super.main_(a); print("AKHIR ", Engine.get_process_frames())
func _process(dt: float) -> void:
	for x in S_: x[1] += dt
	S_ = S_.filter(func(x): return x[1] < .42); if jejak_: jejak_.queue_redraw()
	if not on: return
	var f := ik; ik += 1; if f % 2 or (f / 2) % langkah: return
	if kk.is_valid(): kk.call(f / 60.0)
	for z in BATAS_: if nama.begins_with(z[0]) and (f / 2 < int(z[1]) or f / 2 >= int(z[2]) or (z.size() > 3 and f / 2 > int(z[4]) and (f / 2) % int(z[3]))): return
	gambar(true); await RenderingServer.frame_post_draw; gambar(false); get_viewport().get_texture().get_image().save_jpg("%s_%s_%04d.jpg" % [awalan, nama, f / 2], .94)
func _gambar_jari() -> void:   # lingkaran di tempat layar disentuh
	for x in S_: var q: float = clampf(x[1] / .42, 0, 1); jejak_.draw_circle(x[0], 24.0 + 10.0 * q, Color(1, 1, 1, .42 * (1 - q))); jejak_.draw_arc(x[0], 26.0 + 26.0 * q, 0, TAU, 40, Color(1, .82, .15, .95 * (1 - q)), 4.0, true)
func rol(n: String, kam := Callable()) -> void:
	nama = n; ik = 0; kk = kam; (K if kam.is_valid() else u.kamera).current = true; on = true; print("ROL ", n, " ", Engine.get_process_frames())
func cut() -> void: on = false; print("CUT ", nama, " ", ik / 2, " ", Time.get_ticks_msec() / 1000); u.kamera.current = true
func sentuh(p: Vector2) -> void:
	S_.append([p, 0.0]); var w := get_window().get_screen_transform(); await t.jari(0, w * p, true); for i in 4: await get_tree().process_frame
	await t.jari(0, w * p, false)
func tek(n: String) -> void: await sentuh(u.kontrol.tombol[n][0])
func tom(b: Control) -> void: await sentuh(b.get_global_rect().get_center())
func opsi(i: int) -> void: var B: Array = u.pilih_.find_children("*", "Button", true, false); await tom(B[i])
func diam(d: float) -> void: for i in int(d * 60): await get_tree().process_frame
## percakapan: baris bernomor di L direkam (awalan nama n), sisanya dilewati. J = jawaban per pertanyaan
func obrol(n: String, L: Array, J := [0], lama := {}) -> void:
	var D: Dialog = u.cerita.dlg; var tanya := 0; var kosong_ := 0
	while kosong_ < 40:
		if not D.visible: kosong_ += 1; await get_tree().process_frame; continue
		kosong_ = 0; var i := D._i; var rk := i in L; if i == lama.get("berhenti", -1): return
		if rk: rol("%s%02d" % [n, i])
		print("   baris ", i, " ", D.nama.text, ": ", D.isi.text.left(60)); var p := D._pilihan.size() > 0
		await diam(lama.get(i, clampf(D.isi.text.length() * .038 + .75, 1.2, 4.8) + (2.3 if p else 0.0)) if rk else .5)
		if p: var b: Button = D.baris.get_child(J[mini(tanya, J.size() - 1)]); tanya += 1; await tom(b)
		else:
			var g := 0
			while D.visible and D._i == i and g < 9: g += 1; await sentuh(Vector2(1000, 560) if rk else Vector2(640, 300)); await diam(.15)
		if rk: cut()
## stik dan tombol dipegang di layar; x belokan, gas
func pegang(x: float, gas: bool, rem := false, y := 0.0, tombol := "") -> void:
	var k: Kontrol = u.kontrol; k.stik = Vector2(x, y); k.stik_jari = 9; k.jari = {9: "stik"}; if gas: k.jari[8] = "gas"
	if rem: k.jari[8] = "rem"
	if tombol != "": k.jari[8] = tombol
func lepas_() -> void: u.kontrol.jari = {}; u.kontrol.stik = Vector2.ZERO; u.kontrol.stik_jari = -1
func kemudi(c: Curve3D, maks: float, geser := 0.0) -> float:   # mengikuti garis dengan stik dan gas; hasilnya sisa jarak
	var p: Pemain = u.pemain; var P := Vector3(p.global_position.x, 0, p.global_position.z); var m := c.get_baked_length(); var s := c.get_closest_offset(P); var q := s + 6.0 + p.laju * .42; var A := c.sample_baked(minf(q, m)); var B := c.sample_baked(minf(q + 1.5, m)); var C := c.sample_baked(maxf(0, minf(q, m) - 1.5)); var n := (B - C).normalized().cross(Vector3.UP)
	var d := A + n * geser - P; belok = lerpf(belok, clampf(-wrapf(atan2(-d.z, d.x) - p.arah, -PI, PI) * 2.3, -1, 1), .25); var mau := maks
	for z in [10.0, 20.0, 32.0]: var t1 := c.sample_baked(minf(s + z, m)) - c.sample_baked(s); var t2 := c.sample_baked(minf(s + z * 2, m)) - c.sample_baked(minf(s + z, m)); if t1.length() > 1 and t2.length() > 1: mau = minf(mau, sqrt(9.0 * z / maxf(absf(Vector2(t1.x, t1.z).angle_to(Vector2(t2.x, t2.z))), .02)))
	pegang(belok, p.laju < mau, p.laju > mau + 3.0); u.nasib.sehat = 100; u.hukum.pegang = 0; return m - s
func tekuk(c: Curve3D, a: float, b: float) -> float:   # jumlah belokan (radian) dari a sampai b meter
	var n := 0.0; var s := maxf(0, a); while s < b - 12.0: var x := c.sample_baked(s + 6) - c.sample_baked(s); var y := c.sample_baked(s + 12) - c.sample_baked(s + 6); n += absf(Vector2(x.x, x.z).angle_to(Vector2(y.x, y.z))) if x.length() > 1 and y.length() > 1 else 0.0; s += 6.0
	return n
func garis(R: PackedVector2Array) -> Curve3D:
	var c := Curve3D.new(); c.bake_interval = 1.0
	for q in R: if c.point_count == 0 or c.get_point_position(c.point_count - 1).distance_to(Vector3(q.x, 0, q.y)) > 1.0: c.add_point(Vector3(q.x, 0, q.y))
	return c
func di_garis(c: Curve3D, s: float, laju: float, geser := 0.0) -> void: di_jalan(c, s, laju); var p: Pemain = u.pemain; p.global_position += dep().cross(Vector3.UP) * geser; p.reset_physics_interpolation(); u._diam_kamera = 9; u.pusat_kamera = p.global_position + Vector3(0, 1.5, 0); belok = 0.0
func jalan_ke(P: Vector3, r: float, lari := false, batas := 8.0) -> void:   # jalan kaki dengan stik
	for i in int(batas * 60):
		var g: Vector3 = P - u.pemain.global_position; g.y = 0; if g.length() < r: break
		u.yaw = lerp_angle(u.yaw, atan2(-g.x, -g.z), .08); u._diam_kamera = 0; pegang(0, false, false, -1.0, "lari" if lari else ""); await get_tree().process_frame
	lepas_()
func luang(b: Vector2) -> float:   # jarak ke pohon, tong, atau benda jalan terdekat
	var n := 99.0
	for h: MultiMeshInstance3D in u.dunia.find_children("*", "MultiMeshInstance3D", true, false):
		if h.multimesh == null or h.multimesh.mesh in [u.dunia._pohon.get("rumput"), u.dunia._pohon.get("jauh")] or h.multimesh.instance_count > 3000 or h.multimesh.transform_format != MultiMesh.TRANSFORM_3D: continue
		for i in h.multimesh.instance_count: var q: Vector3 = h.global_transform * h.multimesh.get_instance_transform(i).origin; var d := Vector2(q.x, q.z).distance_to(b); n = minf(n, d)
	return n
## pemain digeser mengelilingi orangnya sampai pandangan kamera tidak terhalang pohon, tong, atau tembok
func sudut(P: Vector3, r := 1.5) -> void:
	var S := get_viewport().world_3d.direct_space_state; var b := 0.0; var n := -1e9
	for i in 16:
		var a := i * TAU / 16; var d := Vector3(sin(a), 0, cos(a)); var nilai := 0.0
		for g in [-.5, 0.0, .5]:
			var x := PhysicsRayQueryParameters3D.create(P + Vector3(0, 1.5, 0), P + d * (r + 4.0) + d.cross(Vector3.UP) * g + Vector3(0, 1.9, 0)); var h := S.intersect_ray(x); nilai += 5.5 if h.is_empty() else P.distance_to(h.position)
		for T_ in u.dunia.D.get("pohon", []): var q := Vector2(T_[0], T_[1]); if Geometry2D.get_closest_point_to_segment(q, Vector2(P.x, P.z), Vector2(P.x, P.z) + Vector2(d.x, d.z) * 6.0).distance_to(q) < 1.6: nilai -= 6.0
		if nilai > n + .2: n = nilai; b = a
	u.pindah(P + Vector3(sin(b), 0, cos(b)) * r, 0); tatap(P); await diam(.3); print("sudut ", b, " ", n)
func tatap(P: Vector3, serong := .4) -> void: _hadap(P); var g: Vector3 = P - u.pemain.global_position; u.pemain.hadap = atan2(g.x, g.z); u.yaw += serong; u._yaw = u.yaw
func siap_(j: float, c := "cerah", lalu_ := 14) -> void: jam(j, c); u.lalu.atur(lalu_); u.radio.pilih = 0; u.cerita.V.gaya = Gaya.AWAL.duplicate(true)
func pakai(g: Dictionary) -> void: var x: Dictionary = Gaya.AWAL.duplicate(true); x.merge(g, true); u.cerita.V.gaya = x; u.gaya.pakai()
# ------------------------------------------------------------------ 1. tes las
func las_() -> void:
	var c: Cerita = u.cerita; var lewat := OS.get_environment("LEWAT") != ""; siap_(15.5); print("utama ", c.D.utama); var V := c.V; V.daftar = 1; V.berkas = 1; V.uang = 85000; var T: Array = u.kisah.letak("jefri"); var P := Vector3(T[0], T[1], T[2]); var h: float = T[3] + PI / 2
	u.pindah(P + Vector3(sin(h), 0, cos(h)) * 1.5, 0); _hadap(P); c._hadirkan("jefri", P, h); await diam(1.5); c.main({"id": "", "cara": "temui", "langkah": [{"j": "dialog", "id": "jefri_tawar", "siapa": "jefri"}]}); await obrol("calo", [] if lewat else [0, 2, 4, 6, 11], [2])
	print("bengkel"); T = c.titik(["fabrikasi", "las"]); P = Vector3(T[0], T[1], T[2]); h = T[3] + PI / 2; jam(8.5); u.pindah(P + Vector3(sin(h), 0, cos(h)) * 2.7, 0); _hadap(P); print("pindah"); u.dunia.siapkan(Vector2(P.x, P.z), 300.0); print("siapkan"); await diam(2.0); print("siap")
	c.main({"id": "", "cara": "temui", "langkah": [{"j": "bicara", "siapa": "broto", "di": ["fabrikasi", "las"], "teks": "Temui Pak Broto di bilik paling ujung", "id": "tes_broto", "r": 1.6}, {"j": "las", "mode": "tes"}, {"j": "dialog", "siapa": "broto", "id": "tes_nilai"}]})
	await diam(.4); rol("bilik"); await jalan_ke(P, 1.5, false, 3.0); cut(); await obrol("broto", [2, 3, 4, 6])
	for i in 60: await diam(.05); if c.las: break
	await _main_las(c.las); await obrol("nilai", [0], [0], {0: 2.6, "berhenti": 1})
func _main_las(l: Las) -> void:
	for z in 3:
		var a: Array = Las.ARUS[l.lapis()]; rol("setel%d" % z); await diam(1.5 if z == 0 else .5)
		for i in 30:
			if l.arus <= a[1] and l.arus >= a[0]: break
			var B: Array = l.find_children("*", "Button", true, false); await tom(B[0] if l.arus > a[1] else B[1]); await diam(.05)
		await diam(.5); await tom(l.find_children("*", "Button", true, false)[2]); cut(); rol("las%d" % z); var turun := false; var jl := false; var w := get_window().get_screen_transform(); var salah := z != 0
		while l.fase == "las":
			if z == 0 and not salah and l.x > .30: salah = true; l.jarak = .9
			var x: bool = l.jarak > 3.2 or (z == 0 and salah and l.catat[0].lengket == 0); var y: bool = l.kolam > 1.0
			if x != turun: turun = x; await t.jari(0, w * Vector2(200, l.size.y - 60), x)
			if y != jl: jl = y; await t.jari(1, w * Vector2(1080, l.size.y - 60), y)
			await get_tree().process_frame
		for i in 2: await t.jari(i, w * Vector2(600, 300), false)
		cut(); rol("ketok%d" % z); await diam(.5)
		for k in 24: if l.kerak[k] > 0: await sentuh(Vector2((Las.TEPI.x + (k + 2.5) / 24 * (Las.TEPI.y - Las.TEPI.x)) / 160.0 * l.size.x, l.size.y / 2)); await diam(.16)
		await diam(.7); await tom(l.find_child("lanjut", true, false)); cut()
	rol("hasil"); await diam(3.2); await tom(l.find_children("*", "Button", true, false)[0]); cut()
# ------------------------------------------------------------------ 2. sopir ambulans
func ambulans_() -> void:
	var S: Sampingan = u.sampingan; siap_(16.6, "cerah", 6); S.acak.seed = 12; u.tabrakan.bisa_lempar = false; await ke_orang("ambulans_c"); await sudut(S.K.ambulans_c.P); await diam(.6)
	for z in 20: if u.aksi.is_empty(): await diam(.25)
	rol("tawar"); await diam(.8); await tek("aksi"); await diam(3.4); await opsi(0); await diam(.5); cut()
	for z in 80: await diam(.25); if S.tahap == "jalan" and u.pemain.motor and u.pemain.urusan == "" and u.tirai.color.a < .05: break
	u.lalu.atur(5); var W: Kerja = u.kerja; var D: Dictionary = S.D; var R: Array = D.L.duplicate(); R.sort_custom(func(x, y): return ("melahirkan" in x[1]) and not ("melahirkan" in y[1]) or "Pingsan" in x[1] and not ("melahirkan" in y[1] or "Pingsan" in y[1])); D.L = R; var baik := 1e9; var simpan_ := []
	for i in 60:   # rute yang paling lurus di awal dan di ujungnya
		if not W._cari_pasien(): continue
		var c0 := garis(D.lintas); var m := c0.get_baked_length(); var n := tekuk(c0, 0, 190) + tekuk(c0, m - 150, m) * 1.5; if n < baik: baik = n; simpan_ = [D.lintas, D.m, D.b]
	D.lintas = simpan_[0]; D.m = simpan_[1]; D.b = simpan_[2]; W._panggilan(); var c := garis(D.lintas); print("lintas ", c.get_baked_length(), " ", D.z, " tekuk ", baik); di_garis(c, 12.0, 9.0, -2.2); rol("berangkat"); await _antar_(c, 6.0, 17.0); cut()
	di_garis(c, c.get_baked_length() - 62.0, 14.0, -2.2); await diam(.1); rol("jemput"); await _antar_(c, 99.0, 14.0, 9.5); lepas_(); cut(); if S.orang:
		var O: Vector3 = S.orang.global_position; var a: Vector3 = W.k.global_position - O; a.y = 0; a = a.normalized(); var n := a.cross(Vector3.UP); S.orang.rotation.y = atan2(n.x, n.z); W._tunggu = .01
		rol("tandu", func(w: float) -> void: K.fov = 50; K.look_at_from_position(O - a * (2.9 - w * .12) + n * (1.9 - w * .25) + Vector3(0, 1.75, 0), O + a * 1.3 + Vector3(0, .55, 0)))
	await diam(2.9); cut(); print("angkut ", D.angkut)
	var b := PackedVector2Array(D.lintas); b.reverse(); c = garis(b); di_garis(c, 25.0, 12.0, -2.2); D.darah = 46.0; rol("klinik"); await _antar_(c, 7.5, 20.0, -1.0, 28.0); cut(); D.darah = 17.0; D.laju = 2.4
	di_garis(c, c.get_baked_length() - 75.0, 16.0, -2.2); await diam(.1); rol("sampai"); await _antar_(c, 99.0, 15.0, 9.0, 9.0); lepas_(); await diam(3.0); cut()
	for z in 40: if u.pilih_ == null: W._tunggu = minf(W._tunggu, .1); await diam(.25)
	await diam(.2); rol("pejabat"); await diam(8.0); cut()
func _antar_(c: Curve3D, lama: float, v: float, henti := -1.0, sehat := 0.0) -> void:   # menyetir di jalur sampai waktunya habis atau tinggal henti meter
	for i in int(minf(lama, 20.0) * 60):
		if sehat > 0: u.sampingan.D.darah = maxf(u.sampingan.D.darah, sehat)
		var s := kemudi(c, v if henti < 0 else minf(v, sqrt(maxf(.2, 9.0 * (c.get_baked_length() - c.get_closest_offset(Vector3(u.pemain.global_position.x, 0, u.pemain.global_position.z)) - henti)))), -2.2); if henti > 0 and s < henti + .8: break
		await get_tree().process_frame
	if henti > 0: for i in 90: pegang(0, false, true); await get_tree().process_frame; if u.pemain.laju < .4: break
# ------------------------------------------------------------------ 3. rampok toko
func rampok_() -> void:
	var H: Hukum = u.hukum; siap_(18.15, "cerah", 8); pakai({"baju": "jaket", "w": 1, "topi": "snap", "masker": "kain"}); u.cerita.V.uang = 35000; H.aktif = true; u.kelahi.aktif = true; var k: Niaga.Kios = ke_kios("konter", Vector3(9.0, 0, 1.2)); u.kelahi.beri("pistol", 24); u.kelahi.pakai = "pistol"; u.kelahi._pasang(); await diam(1.6)
	var m := Kendaraan.buat("sedan", u.dunia.gabung, Color(.03, .12, .42)); u.add_child(m); m.set_meta("milik", true); m.keras(true); var Q: Vector3 = k.T * Vector3(10.5, 0, -3.6); Q.y = u.dunia.tinggi_di(Q.x, Q.z, 1.0); m.global_position = Q; m.rotation.y = k.g.rotation.y + PI / 2; m.reset_physics_interpolation(); u.parkir.append(m); _hadap(k.P); await diam(.5)
	rol("toko"); await jalan_ke(k.T * Vector3(2.0, 0, .3), .5); _hadap(k.P); await diam(.5); print("aksi ", u.aksi); await tek("aksi"); await diam(2.6); await opsi(0); await diam(.2); cut()
	rol("tas", func(w: float) -> void: var q := minf(w * .05, .3); K.fov = 52; K.look_at_from_position(k.T * Vector3(3.3 - q, 1.75, 2.1 - q), k.T * Vector3(.4, 1.25, .0))); for i in 60 * 9: u.kelahi.bidik = 1.0; await get_tree().process_frame; if u.niaga.merampok == "": break
	await diam(.9); cut(); H.bintang = 3; u.pindah(k.T * Vector3(4.6, 0, .3), 0); tatap(m.global_position, 0.0); await diam(.1); rol("kabur"); await jalan_ke(m.global_position + (k.T * Vector3(0, 0, 0) - m.global_position).normalized() * 1.6, 1.6, true, 4.0)
	for z in 40: if u.dekat == null: await diam(.05)
	await diam(.15); await tek("naik"); await diam(1.7); cut(); print("naik ", u.pemain.motor, u.pemain.urusan)
	for z in 60: await diam(.1); if u.pemain.motor and u.pemain.urusan == "": break
	await _dikejar("kejar", 3, 7.0); await _adang("adang")
func _dikejar(n: String, b: int, lama: float) -> void:   # dikejar tiga mobil polisi dengan layar permainan
	var H: Hukum = u.hukum; var p: Pemain = u.pemain; u.lalu.atur(0); u.tabrakan.bisa_lempar = false; if p.motor == null: await punya("sedan", Color(.03, .12, .42))
	var c := rute("ST0"); di_garis(c, c.get_closest_offset(Vector3(150, 0, 20)), 17.0); H.aktif = true; H.bersihkan(); H.bintang = b; H.set_physics_process(false); var L := []
	for i in 3: var x: Hukum.Unit = H._mobil("sedan", p.global_position - dep() * (9.0 + 6.0 * i), p.arah); L.append([x, [5.2, 9.0, 14.5][i], [-2.3, 1.9, -.4][i], c.get_closest_offset(p.global_position)]); lampu_sirine(x.k)
	H.sirine.play(); var w := [0.0]; for i in 50: kemudi(c, 19.0); iring(L, c, 0.0); H.lihat = 0; await get_tree().physics_frame
	rol(n)
	for i in int(lama * 60): w[0] += 1 / 60.0; kemudi(c, 19.5, .9 * sin(w[0] * 1.3)); L[0][1] = 5.2 - 2.4 * sin(w[0] * .8); iring(L, c, w[0]); kedip(L, w[0]); H.sirine.global_position = L[0][0].k.global_position; H.lihat = 0; await get_tree().physics_frame
	cut(); H.set_physics_process(true)
func _adang(n: String) -> void:   # blokade dua mobil di depan
	var H: Hukum = u.hukum; var p: Pemain = u.pemain; var c := rute("ST0"); var s := c.get_closest_offset(Vector3(150, 0, 20)) + 170.0; di_garis(c, s, 18.0); H.bersihkan(); H.bintang = 4; H._blokade = 1e6; H._isi = 1e6; H.set_physics_process(false); var X := []; var B := c.sample_baked(s + 86.0); var a := (c.sample_baked(s + 89.0) - B).normalized(); var q := Vector3(-a.z, 0, a.x)
	for i in [-1, 1]:
		var x: Hukum.Unit = H._mobil("sedan", B + q * i * 2.7, atan2(-q.z, q.x) + .22 * i); x.blok = true; x.o = H._polisi(); H.add_child(x.o); var g: Vector3 = B + q * i * 1.35 + a * 2.2; g.y = u.dunia.tinggi_di(g.x, g.z, 1.0); x.o.global_position = g; x.o.helm.visible = false; x.o.rotation.y = atan2(-a.x, -a.z); x.o.main_("Diam", 1.0, 0); x.o.reset_physics_interpolation(); lampu_sirine(x.k); X.append(x)
	H.sirine.play(); H.sirine.global_position = B; rol(n); var w := 0.0
	for i in 60 * 5: w += 1 / 60.0; kemudi(c, 19.0); kedip(X, w); H.lihat = 0; await get_tree().physics_frame; if p.global_position.distance_to(B) < 5.0: break
	cut(); H.set_physics_process(true); H.bersihkan()
# ------------------------------------------------------------------ 4. diajak geng
func geng_() -> void:
	var N: Geng = u.geng; var V: Dictionary = u.cerita.V; siap_(18.6, "cerah", 10); pakai({"baju": "jaket", "w": 0}); u.hukum.aktif = true; V.geng_tawar = "jangkar"; u.pindah(Vector3(112, 0, -5.4), -.62); u.dunia.siapkan(Vector2(112, 0), 400.0); await diam(1.5); u.kisah.kini()
	rol("dering"); await diam(1.0); u.kisah._telepon(u.kisah.A.geng_telp_imas); await diam(2.2); await opsi(0); cut(); await obrol("imas", [0, 4, 5, 6], [0]); await diam(.5)
	var k: Array = Geng.G.jangkar.markas; u.pindah(Vector3(k[0] + cos(k[2]) * 7.5, 0, k[1] - sin(k[2]) * 7.5), 0); u.dunia.siapkan(Vector2(k[0], k[1]), 300.0); _hadap(Vector3(k[0], 0, k[1])); u.kisah.diam = false; u.nasib.jam = 15.5; jam(15.5); await diam(1.6); u.kisah.diam = true; rol("markas"); await jalan_ke(Vector3(k[0], 0, k[1]), 3.0, false, 3.5); cut()
	_geng_siap("jangkar"); jam(21.2); u.cuaca.basah = .5; V.geng_rencana = {"hari": u.nasib.hari, "w": "antasari"}; var P: Vector3 = N.P_.antasari; u.pindah(P + Vector3(26, 0, 6), PI / 2); u.dunia.siapkan(Vector2(P.x, P.z), 400.0); u.lalu.atur(0); await diam(.6)
	if N.T.is_empty(): N.mulai_tawuran({"w": "antasari", "serang": "jangkar", "jaga": "tungku"})
	P = N.T.P; var a: Vector3 = N.T.arah; var q := a.cross(Vector3.UP); P.y = u.dunia.tinggi(P.x, P.z); for i in [-1, 1]: var o := OmniLight3D.new(); o.light_color = Color(1, .84, .62); o.light_energy = 2.4; o.omni_range = 15.0; u.add_child(o); o.global_position = P + q * 3.5 + a * 4.5 * i + Vector3(0, 4.5, 0)
	u.kelahi.beri("pipa", 1); u.kelahi.pakai = "pipa"; u.kelahi._pasang(); u.pemain.taruh(P + a * 11.5, 0); tatap(P, .25); await diam(.4); N.T.t = 0.0; rol("hadap"); await diam(2.6); cut(); N.T.t = 8.0; rol("ribut"); await _ikut_ribut(13.0); cut()
	for f in N.anggota("tungku"): u.kelahi.luka(f, 999, Vector3.ZERO)
	if N.T.size(): N.T.sisa.tungku = 0
	rol("menang"); await diam(4.0); cut()
func _ikut_ribut(lama: float) -> void:   # pemain memburu lawan terdekat dan memukul
	var p: Pemain = u.pemain; var tp := 0.0
	for i in int(lama * 60):
		var L: Array = u.geng.anggota("tungku").filter(func(f): return f.mode == "geng"); u.nasib.sehat = maxf(u.nasib.sehat, 45); tp -= 1 / 60.0; if L.is_empty(): lepas_(); await get_tree().process_frame; continue
		L.sort_custom(func(x, y): return x.o.global_position.distance_to(p.global_position) < y.o.global_position.distance_to(p.global_position)); var g: Vector3 = L[0].o.global_position - p.global_position; g.y = 0; u.yaw = lerp_angle(u.yaw, atan2(-g.x, -g.z), .10); u.pitch = lerpf(u.pitch, -.2, .05); u._diam_kamera = 0; var j := g.length()
		if j > 1.35: pegang(0, false, false, -1.0, "lari" if j > 4.0 else "")
		else: lepas_(); if tp <= 0: tp = .62; _tinju()
		await get_tree().process_frame
	lepas_()
# ------------------------------------------------------------------ 5. balapan liar
func balap_() -> void:
	var S: Sampingan = u.sampingan; siap_(22.0, "cerah", 0); u.cuaca.basah = .8; pakai({"baju": "jaket", "w": 2}); u.cerita.V.uang = 1250000; u.tabrakan.bisa_lempar = false; S.acak.seed = 21; await ke_orang("balap_c"); var I: Vector3 = S.K.balap_c.P; await sudut(I, 2.9)
	var g: Vector3 = I - u.pemain.global_position; var m := Kendaraan.buat("sport", u.dunia.gabung, Color(.75, .04, .03)); u.add_child(m); m.mod = {"neon": 2}; m.pasang_mod(m.mod); m.set_meta("milik", true); u.parkir.append(m); m.global_position = u.pemain.global_position; m.rotation.y = atan2(-g.z, g.x) + .5; m.reset_physics_interpolation(); u.pindah(u.pemain.global_position - g.normalized() * .9, 0); await diam(.6); u.dekat = m; u.tekan("naik")
	for z in 80: await diam(.1); if u.pemain.motor and u.pemain.urusan == "": break
	_hadap(I); u.yaw += .35; for z in 20: if u.aksi.is_empty(): await diam(.2)
	rol("ipul"); await diam(1.4); await tek("aksi"); await diam(3.6); await opsi(2); await diam(.5); cut()
	for z in 80: await diam(.05); if S.tahap == "hitung" and u.tirai.color.a < .3: break
	var c: Curve3D = S.D.c; print("lintasan ", S.D.m); rol("start")
	while S.tahap == "hitung": await get_tree().process_frame
	await _lomba_(c, 6.0, 21.0, [15.0, 8.0, 3.0], [13.0, 7.0, -3.0]); cut()
	await _lomba_(c, 3.0, 22.0, [15.0, 7.0, 2.5], [15.0, 7.0, 2.5]); rol("tengah"); await _lomba_(c, 8.0, 24.0, [14.0, 7.0, 3.0], [5.0, -3.0, -7.0]); cut(); print("pos ", S.D.get("pos"), " s ", S._jauh_pemain())
	var s: float = S._jauh_pemain(); S.D.m = s + 250.0; S.D.cek = [S.D.m - 4.0]; S.D.i = 0; S._cek_berikut(); await _lomba_(c, 2.6, 24.0, [5.0, -3.0, -8.0], [5.5, -3.0, -8.0]); rol("akhir"); await _lomba_(c, 7.0, 25.0, [5.5, -3.0, -8.0], [.6, -4.0, -10.0], 16.0); cut(); lepas_(); S.bubar()
## jarak lawan ke pemain diatur dari A ke B (meter di depan) supaya balapannya rapat
func _lomba_(c: Curve3D, lama: float, v: float, A: Array, B: Array, sisa := 0.0) -> void:
	var S: Sampingan = u.sampingan; var n := int(lama * 60)
	for i in n:
		if S.jenis != "balap" or S.D.m - S._jauh_pemain() < sisa: break
		var s: float = S._jauh_pemain(); var v0: float = u.pemain.laju
		for k in S.L.size(): var x = S.L[k]; x.v = clampf(v0 + (s + lerpf(A[k], B[k], float(i) / n) - x.s) * 1.3, 2.0, 30.0) if v0 > 6.0 or i > 90 else minf(x.v, 7.0 + k); x.mau = [-2.3, 2.5, -2.5][k]
		kemudi(c, v, .2); await get_tree().process_frame
# ------------------------------------------------------------------ 6. tagih utang
func utang_() -> void:
	var S: Sampingan = u.sampingan; siap_(10.0, "cerah", 10); pakai({"baju": "kaos", "w": 3}); u.cerita.V.uang = 950000; u.cerita.V.nama = 60; S.acak.seed = 3; u.cerita.V.jalanan = {"utang": 1}; u.kelahi.aktif = true; u.kontrol.susun(); await ke_orang("utang_k"); await sudut(S.K.utang_k.P); await diam(.5); for z in 20: if u.aksi.is_empty(): await diam(.2)
	rol("enok"); await diam(.8); await tek("aksi"); await diam(4.0); await opsi(0); await diam(.4); cut(); print("utang ", S.D.o)
	u.tarikan.acak.seed = 4; var P: Vector3 = S.tuju; var baik := -1.0
	for i in 14:   # tempat yang tidak tertutup pohon atau tong
		var b: Vector2 = u.tarikan._di_tepi(Vector2(S.K.utang_k.P.x, S.K.utang_k.P.z), 250, 900); u.dunia.siapkan(b, 60.0); await get_tree().process_frame; var n := luang(b); if n > baik: baik = n; P = S._tinggi(b)
	print("tempat ", P, " lapang ", baik); u.pindah(P + Vector3(7.0, 0, 0), 0); S._ke(P, "Tagih " + S.D.o[0]); u.dunia.siapkan(Vector2(P.x, P.z), 250.0); _hadap(P); S.orang = null; S.acak.seed = 5; Tokoh._giliran = 40; S._hadir("rp_wanita", Vector2(P.x, P.z), "Diam"); tatap(P, .2); await diam(1.2); rol("datang"); await jalan_ke(P, 1.9); u.yaw += .35; await diam(.6); await tek("aksi"); await diam(6.5); cut(); S.acak.seed = 1
	var D0: Dictionary = S.D.duplicate(); rol("ancam"); await opsi(1); S.tahap = "ribut"; if not u.kelahi.ada_lawan(): u.kelahi.munculkan_preman(2, false); u.pesan("\"Woi! Ada yang main ancam di sini!\" Temannya datang.", 5)
	await _lawan_preman(7.0); cut(); for f in u.kelahi.F: u.kelahi.luka(f, 999, Vector3.ZERO)
	await diam(1.0); u.kelahi.bubar(); u.hukum.bersihkan(); S.D = D0; S.tahap = "ke"; u.pindah(P + Vector3(1.7, 0, 0), 0); S.orang.queue_free(); S.orang = null; S.acak.seed = 5; Tokoh._giliran = 40; S._hadir("rp_wanita", Vector2(P.x, P.z), "Diam"); tatap(P); await diam(1.0); S._tagih(); await diam(.2); rol("bayar"); await diam(1.4); await opsi(2); await diam(4.2); cut()
func _tinju() -> void:
	if u.kontrol.tombol.has("pukul"): S_.append([u.kontrol.tombol.pukul[0], 0.0])
	u.tekan("pukul")
func _lawan_preman(lama: float) -> void:
	var p: Pemain = u.pemain; var tp := .6
	for i in int(lama * 60):
		var L: Array = u.kelahi.F.filter(func(f): return f.mode != "jatuh" and f.mode != "lari"); u.nasib.sehat = maxf(u.nasib.sehat, 45); tp -= 1 / 60.0
		if L.size():
			L.sort_custom(func(x, y): return x.o.global_position.distance_to(p.global_position) < y.o.global_position.distance_to(p.global_position)); var g: Vector3 = L[0].o.global_position - p.global_position; g.y = 0; u.yaw = lerp_angle(u.yaw, atan2(-g.x, -g.z), .10); u._diam_kamera = 0
			if g.length() > 1.35: pegang(0, false, false, -1.0)
			else: lepas_(); if tp <= 0: tp = .66; _tinju()
		else: lepas_()
		await get_tree().process_frame
	lepas_()
