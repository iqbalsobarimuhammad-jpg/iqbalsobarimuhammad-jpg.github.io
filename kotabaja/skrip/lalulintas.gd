class_name LaluLintas extends Node3D
## Mobil & motor mengikuti rute asli: masuk dari kaki jalan, memutari bundaran searah jarum jam, keluar.
var dunia: Dunia; var utama: Node; var rute: Array = []; var K: Array = []; var acak := RandomNumberGenerator.new(); var jumlah := 26; var titik2 := Dunia.Kisi.new()   # [rute, jarak, tempat] tiap 15 m, untuk memunculkan kendaraan di sekitar pemain
const LEPAS := 250.0; const DEKAT := 130.0; const JAUH := 225.0
class Isi:
	var k: Kendaraan
	var r: int
	var s: float
	var v := 8.0
	var vmaks := 11.0
	var tubuh: AnimatableBody3D
	var orang: Orang
	var rem := false
	var belok := 0.0
	var geser := 0.0; var minggir := 0.0
	var diam := 0.0
	var silang := false
	var setir := 0.0
	var henti := 0.0
	var lama := 0.0
	var vo := Vector3.ZERO   # terdorong tabrakan: laju, geseran, putaran
	var wo := 0.0
	var off := Vector3.ZERO
	var offr := 0.0
	var kaget := 0.0
	var geger := false
	var roboh := false
	var sisi := 1.0
	var sudut := 0.0
	var vs := 0.0
func siap(d: Dunia, u: Node) -> void:
	dunia = d; utama = u; acak.seed = 21
	for r in d.D.rute:
		var c := Curve3D.new(); c.bake_interval = 1.5
		for p in r.p: c.add_point(Vector3(p[0], 0, p[1]))
		rute.append(c); for s in range(0, int(c.get_baked_length()) - 40, 15): titik2.isi([rute.size() - 1, float(s), c.sample_baked(s)])
	for i in 34: _tambah(i); _sekitar(K[i], u.pemain.global_position if u.pemain else Vector3.ZERO, 30.0)
	atur(jumlah)
func _tambah(i: int) -> void:
	var q := Isi.new(); var j: String = ["matic", "mpv", "bebek", "angkot", "listrik", "taksi", "sport", "bus", "matic", "safari", "cargo", "sedan", "bebek", "tronton", "matic", "bullet", "balap", "truk", "matic", "hatch", "pikap", "mpv", "angkot", "listrik", "sedan", "bebek", "hatch"][i % 27]; q.k = Kendaraan.buat(j, dunia.gabung, Kendaraan.warna_acak(j, acak)); add_child(q.k); q.k.warna_dua(Kendaraan.warna_dua_acak(j, acak)); q.r = acak.randi() % rute.size(); q.s = acak.randf() * rute[q.r].get_baked_length(); q.vmaks = acak.randf_range(9.5, 13.0) if q.k.dua else (acak.randf_range(7.5, 11.0) if Kendaraan.PANJANG[j] < 3.0 else acak.randf_range(6.0, 7.5)); q.geser = acak.randf_range(-.9, .9) if q.k.dua else 0.0
	if q.k.dua:
		q.orang = Orang.buat(Orang.warga(["rp_pria1", "rp_pria2", "wanita2", "bapak"][acak.randi() % 4]), dunia.gabung, acak, true); q.k.gantung.add_child(q.orang); q.orang.rotation.y = PI / 2; q.orang.setang(j, false, 0.0)
	q.tubuh = AnimatableBody3D.new(); q.tubuh.sync_to_physics = false; q.tubuh.collision_layer = 4; q.tubuh.collision_mask = 0; var c := CollisionShape3D.new(); var b := Kendaraan.kotak(j); c.shape = b; c.position.y = b.size.y / 2 + .1; q.tubuh.add_child(c); q.k.add_child(q.tubuh); K.append(q)
func atur(n: int) -> void:
	jumlah = n
	for i in K.size(): var a := i < n; K[i].k.visible = a; K[i].tubuh.process_mode = Node.PROCESS_MODE_INHERIT if a else Node.PROCESS_MODE_DISABLED; K[i].tubuh.collision_layer = 4 if a else 0
func titik(q: Isi, s: float) -> Vector3:
	var c: Curve3D = rute[q.r]; return c.sample_baked(clampf(s, 0, c.get_baked_length()))
func _physics_process(dt: float) -> void:
	var pp: Vector3 = utama.pemain.global_position; var l := 0; var pm: Kendaraan = utama.pemain.motor; var lp: float = Kendaraan.PANJANG[pm.jenis] * .8 if pm and not pm.dua else 0.0
	var pelan: float = 1.0 - .24 * (utama.cuaca.hujan if utama.cuaca else 0.0)   # hujan: semua orang menyetir lebih pelan
	for i in jumlah:
		var q: Isi = K[i]; var P := q.k.position; var arah := q.k.basis.x; var batas := q.vmaks * pelan; var c: Curve3D = rute[q.r]; var ke_pusat := Vector2(P.x, P.z).distance_to(dunia.pusat)
		if ke_pusat < 42.0: batas = minf(batas, 7.0)
		if (Engine.get_physics_frames() + i) % 3 == 0:   # lihat ke depan
			var jarak := 99.0; q.silang = false; var pj: float = Kendaraan.PANJANG[q.k.jenis]
			for m in jumlah:
				if m == i: continue
				var o: Isi = K[m]; var d := o.k.position - P
				if absf(d.x) > 26 or absf(d.z) > 26: continue
				var maju := d.dot(arah); var samping := absf(d.dot(q.k.basis.z))
				if maju > 0 and samping < (1.0 if q.k.dua and o.k.dua else (1.5 if q.k.dua or o.k.dua else 2.1)):
					var j2: float = maju - pj - Kendaraan.PANJANG[o.k.jenis]; if j2 < jarak: jarak = j2; q.silang = i < m and o.v < .5 and arah.dot(o.k.basis.x) < .82   # saling menunggu dari arah berbeda: satu saja yang jalan duluan
				elif ke_pusat > 27 and ke_pusat < 40 and o.r != q.r and maju > -1 and maju < 15 and samping < 13 and q.k.global_position.distance_to(Vector3(dunia.pusat.x, 0, dunia.pusat.y)) > o.k.position.distance_to(Vector3(dunia.pusat.x, 0, dunia.pusat.y)) + 3.0 and arah.dot(Vector3(dunia.pusat.x, 0, dunia.pusat.y) - P) > 0 and d.dot(o.k.basis.x) < 2: jarak = minf(jarak, 3.0 + maju * .35)   # dahulukan yang di bundaran
			var e := pp - P
			if absf(e.x) < 24 and absf(e.z) < 24: jarak = minf(jarak, e.dot(arah) - pj - .9) - lp if e.dot(arah) > 0 and absf(e.dot(q.k.basis.z)) < 1.7 + (lp if lp > 0 else 0.0) * .6 else jarak
			q.belok = clampf((jarak - 1.6) * 1.15, 0, 99)
		batas = minf(batas, q.belok); var ingin := 0.0
		if utama.kerja and utama.kerja.sirine and pm: var sd := P - pp; var dp: Vector3 = utama.pemain.depan(); if sd.dot(dp) > -4.0 and sd.dot(dp) < 60.0 and absf(sd.dot(Vector3(-dp.z, 0, dp.x))) < 9.0: ingin = 1.0; batas = minf(batas, 3.0)   # ada sirene di belakang: menepi
		if utama.geng and utama.geng.tutup != Vector3.INF: var et: Vector3 = utama.geng.tutup - P; if et.dot(arah) > 0 and et.length() < 44.0: batas = minf(batas, maxf(0.0, (et.length() - 27.0) * .6)); q.diam = 0   # ada tawuran di depan
		q.minggir = move_toward(q.minggir, ingin, dt * .9)
		if batas < .3: q.diam += dt
		else: q.diam = 0
		if q.diam > (2.5 if q.silang else 9.0): batas = 2.5   # jangan macet selamanya; yang saling menunggu di persilangan gantian lebih cepat
		if q.kaget > 0 or q.roboh: q.kaget -= dt; batas = 0; q.diam = 0; q.v = 0   # habis ditabrak: berhenti dulu
		var lama := q.v; q.v = move_toward(q.v, batas, dt * (9.0 if batas < q.v else 2.6)); q.rem = q.v < lama - .02 or q.v < .3; q.s += q.v * dt
		if q.s >= c.get_baked_length() - 1.0:
			if not _lanjut(q): _ulang(q, pp)
			continue
		if (Engine.get_physics_frames() + i * 7) % 24 == 0 and P.distance_squared_to(pp) > LEPAS * LEPAS and _sekitar(q, pp, DEKAT): continue   # ikut pemain ke mana pun
		var pr := q.k.as_ / 2; var a := c.sample_baked(q.s + pr); var b := c.sample_baked(maxf(q.s - pr, 0)); var t := (a - b).normalized(); var w := atan2(-t.z, t.x); var beda := wrapf(w - q.k.rotation.y, -PI, PI)
		var z := (a + b) / 2 + Vector3(-t.z, 0, t.x) * (q.geser - q.minggir * 1.7) - t * (q.k.poros + pr if not q.k.dua else 0.0); if q.geger: z = _terdorong(q, z, t, dt); w += q.offr
		z.y = dunia.tinggi(z.x, z.z); q.k.position = z; q.k.rotation.y = w
		var dekat: bool = z.distance_squared_to(pp) < 1600.0; q.k.satu(not dekat)
		var w_ := beda / maxf(dt, .001); q.setir = lerpf(q.setir, clampf(beda * 6.0, -.5, .5), .15)
		if dekat: q.k.gelinding(q.v * dt, q.setir); q.k.rem(1.0 if q.rem else 0.0); q.k.ayun(dt, clampf((q.v - lama) / dt, -9, 5), clampf(w_ * q.v, -7, 7), q.v)
		if q.k.dua and not q.roboh:
			q.k.miring.rotation.x = lerpf(q.k.miring.rotation.x, clampf(w_ * q.v / 9.8, -.5, .5) * -1.0, .09)
			if dekat: q.henti = move_toward(q.henti, 1.0 if q.v < .7 else 0.0, dt * 4); q.orang.setang(q.k.jenis, q.henti > .5, q.setir)
		if utama.gelap and z.distance_squared_to(pp) < 19600.0 and l < 46:
			var L: Array = Kendaraan.LAMPU[q.k.jenis]; var de: float = L[0]
			dunia.lampu_bebas(l, z + t * de + Vector3(0, L[1], 0), Color(1, .93, .8) * (1.0 if t.dot(utama.kamera.global_position - z) > 0 else 0.0), .8, 2.2 if not q.k.dua else 1.0); dunia.lampu_bebas(l + 1, z - t * de * 1.1 + Vector3(0, .85, 0), Color(1, .06, .03) * (.9 if t.dot(utama.kamera.global_position - z) < 0 else 0.0), .34, 1.6 if not q.k.dua else .7); l += 2
	if utama.gelap: for i in range(l, 46): dunia.lampu_bebas(i, Vector3(0, -50, 0), Color.BLACK, 0)
## geseran akibat ditabrak: meluncur dan berputar sampai habis tergesek, lalu pelan-pelan kembali ke lajurnya
func _terdorong(q: Isi, z: Vector3, t: Vector3, dt: float) -> Vector3:
	var j := q.vo.length()
	if j > .02:
		var ke := q.vo * dt; var P := q.k.position + Vector3(0, .6, 0); var h := get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(P, P + ke + q.vo / j * float(Kendaraan.LEBAR.get(q.k.jenis, .4)), 2))
		if h and h.normal.y < .7: var n := Vector3(h.normal.x, 0, h.normal.z).normalized(); q.vo = (q.vo - n * q.vo.dot(n) * 1.2) * .7; ke = q.vo * dt
		var maju := maxf(ke.dot(t), -q.s); q.s += maju; z += t * maju; q.off += ke - t * ke.dot(t); q.vo = q.vo.move_toward(Vector3.ZERO, (5.2 if q.roboh else 7.0) * dt)
	q.offr = clampf(q.offr + q.wo * dt, -2.4, 2.4); q.wo = move_toward(q.wo, 0, 3.2 * dt)
	if q.roboh:
		q.vs += q.sisi * (6.0 * sin(absf(q.sudut)) + .8) * dt; q.sudut += q.vs * dt; if absf(q.sudut) > Tabrakan.REBAH: q.sudut = Tabrakan.REBAH * q.sisi; q.vs *= -.22
		Tabrakan.rebah(q.k, q.sudut)
	elif q.kaget <= 0: q.off = q.off.move_toward(Vector3.ZERO, q.v * .30 * dt); q.offr = move_toward(q.offr, 0, q.v * .16 * dt); if q.off.length() < .01 and absf(q.offr) < .01: q.geger = false
	return z + q.off
func _biasa(q: Isi) -> void:
	if q.geger or q.roboh: q.geger = false; q.vo = Vector3.ZERO; q.wo = 0; q.off = Vector3.ZERO; q.offr = 0; q.kaget = 0; q.vs = 0; q.sudut = 0; if q.roboh: q.roboh = false; Tabrakan.rebah(q.k, 0)
## taruh di jalan sekitar pemain, di luar pandangan atau cukup jauh. min_: jarak terdekat
func _sekitar(q: Isi, pp: Vector3, min_: float) -> bool:
	var L := titik2.sekitar(pp, JAUH); var n := L.size(); if n == 0: return false
	var m := acak.randi() % n; var kam: Camera3D = utama.kamera; var h := -kam.global_transform.basis.z if kam and kam.is_inside_tree() else Vector3.ZERO; var coba := 0
	for u in mini(400, n * 2):
		var t: Array = L[(m + u * 37) % n]; var d: Vector3 = t[2] - pp; var j := d.length()
		if j < min_ or j > JAUH or (min_ > 50 and j < 185.0 and d.dot(h) > .35 * j): continue
		coba += 1; if coba > 8: return false
		var ok := true
		for o: Isi in K: if o != q and o.k.visible and o.k.position.distance_to(t[2]) < 7.5 + Kendaraan.PANJANG[o.k.jenis] + Kendaraan.PANJANG[q.k.jenis]: ok = false; break
		if ok: q.r = t[0]; q.s = t[1]; q.v = q.vmaks * .8; q.diam = 0; q.belok = 99; _pindah(q, q.s); return true
	return false
## ujung jalur yang bersambung ke jalur lain (misalnya Katamso ke pesisir Anyer): terus jalan tanpa putus
func _lanjut(q: Isi) -> bool:
	var L: Array = dunia.D.rute[q.r].get("lanjut", []); if L.is_empty(): return false
	var a: Vector3 = rute[q.r].sample_baked(q.s); q.r = int(L[acak.randi() % L.size()]); var c: Curve3D = rute[q.r]; var p := c.sample_baked(0); q.s = maxf(0.0, (a - p).dot((c.sample_baked(2.0) - p).normalized())); return true
func _ulang(q: Isi, pp: Vector3) -> void:
	if _sekitar(q, pp, DEKAT): return
	for coba in 6:
		q.r = acak.randi() % rute.size(); var p: Vector3 = rute[q.r].sample_baked(0); var ok := p.distance_to(pp) > 45
		for o: Isi in K: if o != q and o.k.position.distance_to(p) < 6.5 + Kendaraan.PANJANG[o.k.jenis] + Kendaraan.PANJANG[q.k.jenis] * .3: ok = false
		if ok: q.s = 0; q.v = 7; _pindah(q); return
	q.s = 0; q.v = 0; _pindah(q)
func _pindah(q: Isi, s := 0.0) -> void: _biasa(q); q.k.position = rute[q.r].sample_baked(s); q.k.rotation.y = atan2(-(rute[q.r].sample_baked(s + 1).z - q.k.position.z), rute[q.r].sample_baked(s + 1).x - q.k.position.x); q.k.reset_physics_interpolation()
