class_name Tabrakan extends Node3D
## Tabrakan menurut momentum: J = (1 + e) v / (1/m1 + 1/m2). Yang ringan terlempar, yang berat terdorong sedikit. Pengendara motor tidak terikat,
## jadi badannya terus melaju dengan kecepatan semula ketika motornya berhenti.
const MASSA := {"matic": 112, "listrik": 105, "bebek": 105, "sport": 165, "bullet": 190, "sedan": 1250, "taksi": 1250, "hatch": 1000, "mpv": 1350, "angkot": 1150, "balap": 1450, "safari": 2100, "pikap": 1350, "cargo": 1800, "truk": 5500, "tronton": 14000, "bus": 10500, "forklift": 3500}
const ORANG := 70.0; const E := .14; const LEMPAR := 5.6; const TINGGI_PENUH := ["angkot", "bus", "truk", "tronton", "forklift"]
class Benda:   # kendaraan tanpa sopir yang sedang terdorong atau terguling
	var k: Kendaraan; var v := Vector3.ZERO; var w := 0.0; var roboh := 0.0; var sudut := 0.0; var vs := 0.0; var t := 0.0
class Jatuh:
	var l: Lemas; var o: Orang; var jenis := ""; var q = null; var t := 0.0; var m: Kendaraan = null; var letak := Transform3D.IDENTITY; var gerak := ""; var luka := 0.0; var berdiri := false; var habis := false
var u: Node; var B: Array[Benda] = []; var J: Array[Jatuh] = []; var _bunyi := 0.0; var bisa_lempar := true; var _parah := false
func siap(ut: Node) -> void: u = ut
static func massa(k: Kendaraan) -> float: return float(MASSA.get(k.jenis, 130.0 if k.dua else 1300.0 * pow(Kendaraan.PANJANG[k.jenis] / 2.2, 3)))
## tinggi badan kendaraan di letak x (setempat): kap mesin dan bagasi lebih rendah dari kabin
static func tinggi_di(k: Kendaraan, x: float) -> float:
	if k.dua: return .85
	var t: float = Kendaraan.TINGGI.get(k.jenis, 1.6); if k.jenis in TINGGI_PENUH: return t
	var a: float = x / Kendaraan.PANJANG[k.jenis]; var kap := minf(.95 if t < 1.7 else 1.12, t)
	if k.jenis in ["pikap", "cargo"] and a < -.05: return kap
	return kap if a > .50 else (minf(1.05, t) if a < -.72 and t < 1.6 else t)
static func pemilik(b: Object) -> Kendaraan:
	var x := b as Node
	while x != null and not x is Kendaraan: x = x.get_parent()
	return x as Kendaraan
func _isi(k: Kendaraan):
	for q in u.lalu.K: if q.k == k: return q
	return null
func _benda(k: Kendaraan) -> Benda:
	for b in B: if b.k == k: return b
	var b := Benda.new(); b.k = k; B.append(b); return b
func laju_(k: Kendaraan) -> Vector3:
	var q = _isi(k); if q: return k.global_basis.x * q.v + q.vo
	for b in B: if b.k == k: return b.v
	return Vector3.ZERO
## kendaraan pemain (laju v) menabrak sesuatu; n menjauhi yang ditabrak. Hasil: [kecepatan saling mendekat, perubahan laju kita]
func hantam(m: Kendaraan, v: Vector3, n: Vector3, lain: Object, titik: Vector3) -> Array:
	var k := pemilik(lain); n = Vector3(n.x, 0, n.z).normalized(); if k and not k.dua and not m.dua: n = _sisi(k, n)
	var vn := -(v - (laju_(k) if k else Vector3.ZERO)).dot(n); if vn <= 0: return [0.0, 0.0]
	var m1 := massa(m) + ORANG * (1 + _penumpang(m).size()); if k == null: return [vn, vn * (1 + E)]
	var m2 := massa(k) + (ORANG if _isi(k) else 0.0); var j := (1 + E) * vn / (1 / m1 + 1 / m2); if not m.dua: titik = (k.global_position + m.global_position) * .5
	if vn > .8: dorong(k, -n * j / m2, titik, m2, vn); u.hukum.diseruduk(k, vn, m1, m2)
	return [vn, j / m1]
## arah dorong antarmobil mengikuti sisi bodi yang kena; arah dari mesin fisika goyang waktu dua sudut bersentuhan
func _sisi(k: Kendaraan, n: Vector3) -> Vector3:
	for z in [k.global_basis.x, -k.global_basis.x, k.global_basis.z, -k.global_basis.z]:
		var s := Vector3(z.x, 0, z.z).normalized(); if s.dot(n) > .75: return s
	return n
func dorong(k: Kendaraan, dv: Vector3, titik: Vector3, m2: float, vn := 9.0) -> void:
	var r := titik - k.global_position; var pj: float = Kendaraan.PANJANG[k.jenis] * 2.0; var lb: float = float(Kendaraan.LEBAR.get(k.jenis, .35)) * 2.0; var w := clampf((r.cross(dv * m2)).y / (m2 * (pj * pj + lb * lb) / 12.0) * (.45 if not k.dua else 1.0), -2.6, 2.6); var q = _isi(k)   # ban ikut menahan putaran
	if q:
		q.vo = (q.vo + dv + k.global_basis.x * q.v).limit_length(16.0); q.wo = clampf(q.wo + w, -2.6, 2.6); q.v = 0.0; q.kaget = maxf(q.kaget, 2.0 + minf(vn * .25, 3.0)); q.geger = true
		if k.dua and vn > 3.5 and not q.roboh: _robohkan(q, dv)
		return
	var b := _benda(k); b.v = (b.v + dv).limit_length(16.0); b.w = clampf(b.w + w, -2.6, 2.6); b.t = 0
	if k.dua and vn > 3.0 and b.roboh == 0: b.roboh = 1.0 if dv.dot(k.global_basis.z) > 0 else -1.0; b.vs = 1.2 * b.roboh
## pengendara lain ikut jatuh; ia bangun, lalu berdiri di dekat motornya sampai pemain pergi
func _robohkan(q, dv: Vector3) -> void:
	q.roboh = true; q.sisi = 1.0 if dv.dot(q.k.global_basis.z) > 0 else -1.0; q.vs = q.sisi * 1.5; var x := _lempar(q.orang, dv * 1.1 + Vector3(0, 1.2, 0), dv, "sopir"); x.q = q; x.m = q.k
func _penumpang(m: Kendaraan) -> Array: return m.gantung.get_children().filter(func(x): return x is Orang and x != u.pemain.orang)
func _sekitar_(P: Vector3) -> Array[Kendaraan]:
	var H: Array[Kendaraan] = []; for q in u.lalu.K: if q.k.visible and q.k.global_position.distance_to(P) < 14: H.append(q.k)
	for k in u.parkir: if is_instance_valid(k) and k.is_inside_tree() and k.global_position.distance_to(P) < 14: H.append(k)
	for x in u.hukum.U: if x.k.global_position.distance_to(P) < 14: H.append(x.k)
	return H
func _lempar(o: Orang, v: Vector3, dv: Vector3, jenis: String) -> Jatuh:
	var x := Jatuh.new(); x.o = o; x.jenis = jenis; x.letak = o.transform; x.gerak = o.kini; var dt := 1.0 / Engine.physics_ticks_per_second; var H := _sekitar_(o.global_position); var sendiri := pemilik(o); H.erase(sendiri)
	x.l = Lemas.pasang(o, func(a, b, c): return u.dunia.tinggi_di(a, b, c)); var sb := Vector3.UP.cross(dv.normalized() if dv.length() > .1 else Vector3.RIGHT); x.l.mulai(v, sb * clampf(dv.length() * .34, 0, 6.5) + Vector3(0, randf_range(-1.2, 1.2), 0), H, dt); var g := o.global_transform
	if sendiri or jenis == "pemain":
		o.get_parent().remove_child(o); (u.pemain if jenis == "pemain" else self).add_child(o); o.global_transform = Transform3D(Basis(Vector3.UP, g.basis.get_euler().y), g.origin); o.reset_physics_interpolation()
	J.append(x); return x
## pengendara dan yang dibonceng lepas dari motor. v laju semula, n arah menjauhi yang ditabrak, dv perubahan laju motor
func terpental(v: Vector3, n: Vector3, dv: float) -> void:
	var p: Pemain = u.pemain; var m := p.motor; n = Vector3(n.x, 0, n.z).normalized(); var sisa := v * .92 + Vector3(0, clampf(dv * .30, 1.2, 6.2), 0); var L := _penumpang(m); var vm := v + n * dv; u.kontrol.bersih(); u.nasib.terluka((dv - 4.0) * 1.6)
	for o: Orang in L: var x := _lempar(o, sisa * .9 + Vector3(randf_range(-.8, .8), .3, randf_range(-.8, .8)), -n * dv, "bonceng"); x.m = m
	_parah = u.nasib.sehat <= 0; _lempar(p.orang, sisa, -n * dv, "pemain"); p.terlempar(); var b := _benda(m); b.v = vm; b.w = clampf(randf_range(-1, 1) * dv * .2, -2.4, 2.4); b.roboh = 1.0 if randf() < .5 else -1.0; b.vs = b.roboh * 1.5; b.t = 0
	if u.tarikan.fase == "antar": u.tarikan._tabrak += 2   # penumpang atau barangnya ikut jatuh: bintangnya turun
	u.pesan("Kamu terpental!" if L.is_empty() else "Kalian terpental dari motor!", 3)
## pejalan kaki tertabrak kendaraan
func orang(q, v: Vector3) -> void:
	if J.size() >= 6 or q.lemas: return
	q.lemas = true; q.o.A.active = true; var x := _lempar(q.o, v * .85 + Vector3(0, clampf(v.length() * .22, .8, 4.0), 0), v, "jalan"); x.q = q
func aktif(o: Orang) -> bool: return J.any(func(x): return x.o == o)
func _physics_process(dt: float) -> void:
	_bunyi -= dt
	for b in B.duplicate():
		if not is_instance_valid(b.k) or b.k == u.pemain.motor or b.k == u.pemain.tuju or not b.k.is_inside_tree(): B.erase(b); continue
		_geser(b, dt)
	for x in J.duplicate():
		if not is_instance_valid(x.o): J.erase(x); continue
		_jatuh(x, dt)
func _geser(b: Benda, dt: float) -> void:
	var k := b.k; b.t += dt; var g := 5.2 if b.roboh != 0 else 7.0; var j := b.v.length()
	if j > .05:
		var ke := b.v * dt; var P := k.global_position + Vector3(0, .5, 0); var q := PhysicsRayQueryParameters3D.create(P, P + ke + b.v / j * (.5 if k.dua else float(Kendaraan.LEBAR.get(k.jenis, 1.0))), 2 | 4); var R: Array[RID] = []; for c in k.find_children("*", "CollisionObject3D", true, false): R.append(c.get_rid())
		q.exclude = R; var h := get_world_3d().direct_space_state.intersect_ray(q)
		if h and h.normal.y < .7: var n := Vector3(h.normal.x, 0, h.normal.z).normalized(); b.v = (b.v - n * b.v.dot(n) * 1.25) * .7; ke = b.v * dt
		k.global_position += ke; b.v = b.v.move_toward(Vector3.ZERO, g * dt)
	k.rotation.y += b.w * dt; b.w = move_toward(b.w, 0, 3.2 * dt); k.global_position.y = lerpf(k.global_position.y, u.dunia.tinggi_di(k.global_position.x, k.global_position.z, k.global_position.y), minf(1, dt * 10))
	if b.roboh != 0:
		b.vs += b.roboh * (6.0 * sin(absf(b.sudut)) + .8) * dt; b.sudut += b.vs * dt
		if absf(b.sudut) > REBAH: b.sudut = REBAH * b.roboh; b.vs *= -.22
		rebah(k, b.sudut)
	if b.v.length() < .05 and absf(b.w) < .02 and b.t > 1.6: k.set_meta("rebah", b.sudut); B.erase(b)
const REBAH := 1.28
static func rebah(k: Kendaraan, s: float) -> void: k.miring.rotation.x = s; k.miring.position.y = .24 * absf(sin(s))
func _jatuh(x: Jatuh, dt: float) -> void:
	x.t += dt; x.l.langkah(dt); var o := x.o; var h := x.l.pukulan
	if h > 3.0 and _bunyi <= 0: _bunyi = .12; u._bunyi("benturan", clampf(h * .05, .12, .7), 1.35)
	if h > 4.5 and x.jenis == "pemain" and x.luka < 24: var n := minf((h - 4.0) * 1.1 * (.7 if o.helm.visible else 1.0), 14.0); x.luka += n; u.nasib.terluka(n); _parah = _parah or u.nasib.sehat <= 0
	var P := x.l.P[0]; var y: float = u.dunia.tinggi_di(P.x, P.z, P.y); var p: Pemain = u.pemain
	if not x.l.diam or x.t < 1.1 + (.9 if x.jenis != "pemain" else 0.0):
		if x.jenis == "pemain": p.global_position = Vector3(P.x, y, P.z); p.y = y
		else: o.global_position = Vector3(P.x, y, P.z)
		return
	if not x.berdiri:
		x.berdiri = true; var a := x.l.hadap()
		if x.jenis == "pemain" and _parah and not u.nasib.pingsan_ and not u.cerita.terikat(): x.habis = true; u.pingsan("Kecelakaan parah. Warga membawamu berobat, lalu pulang."); return
		match x.jenis:
			"pemain": p.bangkit(Vector3(P.x, y, P.z), a)
			"jalan": if x.q.c: x.q.s = x.q.c.get_closest_offset(Vector3(P.x, 0, P.z))
			_: o.global_position = Vector3(P.x, y, P.z); o.global_rotation = Vector3(0, a, 0); o.main_("Diam", 1.0, 0)
		x.l.bangun(); return
	if x.habis or not x.l.selesai(): return
	if is_instance_valid(x.l) and x.l.is_inside_tree() and o.has_meta("lemas"): x.l.lepas()
	match x.jenis:
		"pemain": p.pulih(); J.erase(x)
		"jalan": x.q.lemas = false; x.q.jatuh = .01; J.erase(x)
		"bonceng":   # naik lagi begitu motornya ditunggangi lagi
			x.l = null; J.erase(x); _tunggu.append(x); o.main_("Diam", 1.0, .2)
		"sopir": J.erase(x); _tunggu.append(x); o.main_("Telepon", 1.0, .3)
var _tunggu: Array[Jatuh] = []
func _process(_dt: float) -> void:
	for x in _tunggu.duplicate():
		if not is_instance_valid(x.o) or not is_instance_valid(x.m): _tunggu.erase(x); continue
		var j: float = x.m.global_position.distance_to(u.pemain.global_position)
		if x.jenis == "bonceng" and u.pemain.motor == x.m and u.pemain.urusan == "": _duduk(x)
		elif x.jenis == "sopir" and (j > 95.0 or not x.q.roboh): _duduk(x); x.q.roboh = false; x.q.kaget = 0.0; x.q.off = Vector3.ZERO; x.q.offr = 0.0; rebah(x.m, 0); if j > 95.0: u.lalu._sekitar(x.q, u.pemain.global_position, 100.0)
func _duduk(x: Jatuh) -> void:
	_tunggu.erase(x); x.o.get_parent().remove_child(x.o); x.m.gantung.add_child(x.o); x.o.transform = x.letak; x.o.kini = ""; x.o.main_(x.gerak, 1.0, 0) if x.gerak != "" and x.gerak != "Telepon" else null; x.o.reset_physics_interpolation()
## cerita atau order berganti: semua kembali biasa
func bubar() -> void:
	for x in J.duplicate():
		if not is_instance_valid(x.o): continue
		if x.l and is_instance_valid(x.l): x.l.lepas()
		match x.jenis:
			"pemain": u.pemain.pulih()
			"jalan": x.q.lemas = false; x.q.jatuh = 0
			"sopir", "bonceng": x.l = null; _tunggu.append(x)
	J.clear()
