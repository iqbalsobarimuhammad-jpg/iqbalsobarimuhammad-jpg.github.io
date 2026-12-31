class_name Pejalan extends Node3D
## Pejalan: tiap orang punya langkah sendiri, kadang berhenti lihat HP, menoleh ke pemain yang lewat.
var dunia: Dunia; var utama: Node; var O: Array = []; var acak := RandomNumberGenerator.new(); var jumlah := 26; var titik2 := Dunia.Kisi.new()
class Isi:
	var o: Orang
	var c: Curve3D
	var s: float
	var arah := 1.0
	var v := 1.3
	var diam := false
	var jeda := 0.0
	var hindar := 0.0
	var laju := 0.0
	var lagi := 20.0
	var gaya := ""
	var jatuh := 0.0
	var jatuh_lama := 1.0
	var takut := 0.0
	var lemas := false   # sedang terpental (Tabrakan)
	var payung: MeshInstance3D
	var pinjam := false   # sedang digerakkan Kelahi
func siap(d: Dunia, u: Node) -> void:
	dunia = d; utama = u; acak.seed = 5; var jalur := []
	for r in d.D.jalan_kaki: var c := Curve3D.new(); c.bake_interval = 1.0; for p in r: c.add_point(Vector3(p[0], 0, p[1])); jalur.append(c); for s in range(1, int(c.get_baked_length()) - 1, 9): titik2.isi([c, float(s), c.sample_baked(s)])
	var dekat := jalur.filter(func(c): return Vector2(c.sample_baked(c.get_baked_length() / 2).x, c.sample_baked(c.get_baked_length() / 2).z).distance_to(d.pusat) < 190)
	for i in 20:
		var q := Isi.new(); q.o = _orang(i); q.c = dekat[acak.randi() % dekat.size()]; q.s = acak.randf() * q.c.get_baked_length(); q.arah = 1.0 if acak.randf() < .5 else -1.0; q.v = q.o.catat.Jalan1[0] * acak.randf_range(.9, 1.14); q.laju = q.v; q.lagi = acak.randf_range(8, 45); O.append(q); q.o.jalan(q.v, 0); q.o.A.seek(acak.randf() * 2)
	var bangku: Array = d.D.bangku.duplicate(); bangku.sort_custom(func(a, b): return Vector2(a[0], a[2]).distance_to(d.pusat) < Vector2(b[0], b[2]).distance_to(d.pusat))
	for i in 7: var b: Array = bangku[i * 3]; var z := Basis(Vector3.UP, b[3]); _diam(i + 3, Vector3(b[0], b[1], b[2]) + z * Vector3(.35 if i % 2 else -.35, 0, .45), b[3], "Sitting_Idle" if i % 3 else "Sitting_Talking")
	for i in 3:   # kelompok ngobrol di plaza
		var l: Curve3D = jalur[jalur.size() - 1 - i % 2]; var p := l.sample_baked(l.get_baked_length() * (.16 + .3 * i))
		for k in 3: var a := TAU * k / 3 + i; var t := p + Vector3(cos(a), 0, sin(a)) * .75; t.y = d.tinggi(p.x, p.z); _diam(i * 3 + k, t, atan2(-cos(a), -sin(a)), ["Ngobrol", "Pinggang", "Ngobrol", "Tunggu", "Ngobrol", "Diam", "Ngobrol", "Hp", "Ngobrol"][i * 3 + k])
	for i in 6:   # duduk dan ngobrol di halaman masjid & taman
		var L2: Array = d.D.bangku.filter(func(b): return Vector2(b[0], b[2]).distance_to(Vector2(1120, 632)) < 90); if L2.is_empty(): break
		var b: Array = L2[(i * 5 + 1) % L2.size()]; var z := Basis(Vector3.UP, b[3]); _diam(i, Vector3(b[0], b[1], b[2]) + z * Vector3(.35 if i % 2 else -.35, 0, .45), b[3], "Sitting_Idle" if i % 2 else "Sitting_Talking")
	if OrangAsli.ada("rp_hijab"): _patung("rp_hijab", Vector3(-9.5, 0, -57.5), -1.9)
## orang hasil pindai yang posenya tetap (berdiri dengar musik)
func _patung(n: String, p: Vector3, h: float) -> void:
	var x := OrangAsli.ambil(n); var m := MeshInstance3D.new(); m.mesh = x[0]; m.material_override = x[1]; m.lod_bias = .8; add_child(m); m.position = Vector3(p.x, dunia.tinggi(p.x, p.z), p.z); m.rotation.y = h
	var b := StaticBody3D.new(); var c := CollisionShape3D.new(); var k := CapsuleShape3D.new(); k.radius = .28; k.height = 1.6; c.shape = k; c.position.y = .8; b.add_child(c); m.add_child(b)
func _diam(i: int, p: Vector3, h: float, g: String) -> void: var q := Isi.new(); q.diam = true; q.o = _orang(i); q.o.position = p; q.o.rotation.y = h; q.gaya = g; q.o.main_(g, acak.randf_range(.88, 1.1), 0); q.o.A.seek(acak.randf() * 8); O.append(q)
func _orang(i: int) -> Orang:
	var o := Orang.buat(Orang.warga(["rp_wanita", "rp_pria1", "wanita2", "pria2", "bapak", "rp_pria1", "wanita1", "pria1"][i % 8]), dunia.gabung, acak); add_child(o); return o
func atur(n: int) -> void:
	jumlah = n
	for i in O.size(): O[i].o.visible = O[i].diam or i < n; O[i].o.A.active = O[i].o.visible
## saat hujan sebagian membuka payung, sisanya buru-buru
func _hujan(q: Isi, i: int, dt: float) -> float:
	if utama.cuaca == null: return 1.0
	var h: float = utama.cuaca.hujan; var buka: bool = h > .10 and i % 5 != 2 and not q.pinjam and not q.lemas and q.jatuh <= 0 and not q.gaya.begins_with("Sitting")
	if q.payung == null and buka: q.payung = Cuaca.pasang_payung(q.o, [Color(.55, .05, .05), Color(.05, .16, .45), Color(.03, .035, .04), Color(.08, .34, .18), Color(.62, .40, .05), Color(.40, .10, .34)][(i * 7) % 6])
	if q.payung: q.o.luwes.payung = move_toward(q.o.luwes.payung, 1.0 if buka else 0.0, dt * 3.0); q.payung.visible = q.o.luwes.payung > .5
	return 1.5 if h > .10 and not buka else 1.0
func _physics_process(dt: float) -> void:
	var pp: Vector3 = utama.pemain.global_position; var f := Engine.get_physics_frames(); var pm: Kendaraan = utama.pemain.motor; var lebar: float = Kendaraan.PANJANG[pm.jenis] if pm and not pm.dua else 0.0
	for i in O.size():
		var q: Isi = O[i]
		if q.diam and not q.pinjam and (f + i) % 20 == 0: q.o.visible = q.o.position.distance_squared_to(pp) < 25600.0
		if q.pinjam or q.lemas or not q.o.visible: if q.payung and q.payung.visible: q.payung.visible = false; q.o.luwes.payung = 0.0
		if q.pinjam or q.lemas or not q.o.visible: continue
		var j := q.o.position.distance_to(pp); var ke := pp - q.o.position; var cepat := _hujan(q, i, dt)
		if (f + i) % 20 == 0: q.o.A.active = j < 85.0; q.o.luwes.active = j < 16.0
		if j < 16.0:   # melirik pemain
			var d := wrapf(atan2(ke.x, ke.z) - q.o.rotation.y, -PI, PI); q.o.luwes.tengok = Vector2(clampf(d, -1.0, 1.0) * .8, 0) if j < 4.5 and absf(d) < 1.7 and q.gaya != "Hp" else Vector2.ZERO
		if q.jatuh > 0:   # terkapar, lalu bangun lagi
			q.jatuh -= dt; var b := smoothstep(0, .35, q.jatuh_lama - q.jatuh) * smoothstep(0, .9, q.jatuh); q.o.akar.rotation.x = -PI / 2 * b; q.o.akar.position.y = .12 * b; if q.jatuh <= 0: q.o.akar.rotation.x = 0; q.o.akar.position.y = 0; q.takut = 8.0
			continue
		if pm and absf(utama.pemain.laju) > 3.4 and j < lebar + 1.6 and absf(ke.y) < 1.5:   # ketabrak kendaraan pemain
			var l: Vector3 = pm.global_transform.affine_inverse() * q.o.position; if absf(l.x) < Kendaraan.PANJANG[pm.jenis] + .25 and absf(l.z) < float(Kendaraan.LEBAR.get(pm.jenis, .35)) + .22 and not q.gaya.begins_with("Sitting"): jatuhkan(q); utama.tabrakan.orang(q, utama.pemain.depan() * utama.pemain.laju); utama._bunyi("benturan", .5); utama.pemain.laju *= .82; utama.pemain.oleng = .8 if pm.dua else 0.0; utama.pemain.guncang = .3; utama.hukum.tertabrak(q.o.position); continue
		if q.diam: continue
		if j > 105.0 and (f + i * 3) % 30 == 0: _sekitar(q, pp)
		var t := (q.c.sample_baked(clampf(q.s + q.arah * .8, 0, q.c.get_baked_length())) - q.c.sample_baked(q.s)).normalized(); var h := 0.0; var mau := q.v * cepat; if q.takut > 0: q.takut -= dt; mau = 2.1; if ke.dot(t) > 0 and j < 14.0 and int(q.takut * 60) % 40 == 0: q.arah = -q.arah
		if q.jeda > 0:
			q.jeda -= dt; mau = 0; if q.jeda <= 0: q.gaya = ""; q.lagi = acak.randf_range(15, 60)
		else:
			q.lagi -= dt
			if j < 2.6 + lebar and ke.dot(t) > 0: h = .8 + lebar * .8
			if j < .95 + lebar and ke.dot(t) > 0: q.jeda = 1.6; q.gaya = "Diam"
			elif q.lagi <= 0 and j > 3: q.jeda = acak.randf_range(5, 11); q.gaya = ["Hp", "Telepon", "Diam"][acak.randi() % 3] if utama.cuaca.hujan < .1 else "Diam"
		var pt := atan2(t.x, t.z) if t.length() > .5 else q.o.rotation.y; var beda := wrapf(pt - q.o.rotation.y, -PI, PI); mau *= lerpf(.15, 1.0, clampf(cos(beda) * 1.4, 0, 1)); q.laju = move_toward(q.laju, mau, dt * (1.6 if mau > q.laju else 2.6))
		if q.laju < .12 and q.jeda > 0: q.o.main_(q.gaya, 1.0, .55); continue
		q.o.jalan(q.laju, .5); q.s += q.laju * q.arah * dt
		if q.s <= .5 or q.s >= q.c.get_baked_length() - .5: q.arah = -q.arah; q.s = clampf(q.s, .6, q.c.get_baked_length() - .6)
		q.hindar = lerpf(q.hindar, h, dt * 1.8); var p := q.c.sample_baked(q.s); var g := Vector3(-t.z, 0, t.x) * (.35 * q.arah + q.hindar * q.arah); var z := p + g; var P := q.o.position; var maks := (q.laju * 1.35 + .05) * dt; var l := Vector3(z.x - P.x, 0, z.z - P.z)
		if l.length() > maks and l.length() < 3.0: z = P + l.normalized() * maks   # geser halus, tidak melompat
		z.y = lerpf(P.y, dunia.tinggi(z.x, z.z), minf(1, dt * 10)) if absf(P.y - z.y) < 3 else dunia.tinggi(z.x, z.z); q.o.position = z; q.o.rotation.y = wrapf(q.o.rotation.y + clampf(beda * 4.0, -3.2, 3.2) * dt, -PI, PI)
func jatuhkan(q: Isi, lama := 6.0) -> void: q.jatuh = lama; q.jatuh_lama = lama; q.jeda = 0; q.laju = 0; q.o.main_("Diam", 1.0, .1)
func takut(P: Vector3, r := 20.0) -> void: for q in O: if not q.diam and q.o.visible and q.o.position.distance_to(P) < r: q.takut = 9.0; q.jeda = 0
## pindahkan ke trotoar sekitar pemain, di belakang kamera atau cukup jauh
func _sekitar(q: Isi, pp: Vector3) -> void:
	var L := titik2.sekitar(pp, 98.0); var n := L.size(); if n == 0: return
	var m := acak.randi() % n; var h: Vector3 = -utama.kamera.global_transform.basis.z
	for u in mini(260, n * 2):
		var t: Array = L[(m + u * 53) % n]; var d: Vector3 = t[2] - pp; var j := d.length()
		if j < 38.0 or j > 98.0 or (j < 74.0 and d.dot(h) > .3 * j): continue
		q.c = t[0]; q.s = t[1]; q.arah = 1.0 if acak.randf() < .5 else -1.0; q.jeda = 0; q.gaya = ""; q.hindar = 0; q.laju = q.v; q.o.position = Vector3(t[2].x, dunia.tinggi(t[2].x, t[2].z), t[2].z); var a: Vector3 = (q.c.sample_baked(q.s + q.arah) - t[2]); q.o.rotation.y = atan2(a.x, a.z); q.o.reset_physics_interpolation(); return
