class_name Lindung extends Node
## Berlindung di balik tembok, mobil, atau tembok pendek sambil memegang senjata api. Tembok pendek: jongkok, berdiri sebentar untuk menembak. Tembok tinggi: punggung menempel, melongok dari ujungnya.
var u: Node; var aktif := false; var calon := {}; var n := Vector3.ZERO; var rendah := false; var intip := 0.0; var sisi := Vector3.ZERO; var dasar := Vector3.ZERO; var _t := 0.0; var _minta := false; var _keluar := 0.0; var _cari := 0.0; var benda: Array[RID] = []
func siap(ut: Node) -> void: u = ut
func _sinar(a: Vector3, b: Vector3) -> Dictionary: return u.get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(a, b, 2 | 4 | 16))
## tempat berlindung di depan badan atau di depan kamera
func _lihat() -> Dictionary:
	var p: Pemain = u.pemain; var P := p.global_position; var K: Vector3 = -u.kamera.global_basis.z; K.y = 0; K = K.normalized(); var h := Vector3(sin(p.hadap), 0, cos(p.hadap))
	for d: Vector3 in [h, K, h.rotated(Vector3.UP, .8), h.rotated(Vector3.UP, -.8)]:
		var r := _sinar(P + Vector3(0, .5, 0), P + Vector3(0, .5, 0) + d * 1.5); if r.is_empty(): continue
		var m: Vector3 = r.normal; m.y = 0; if m.length() < .5: continue
		m = m.normalized(); if m.dot(d) > 0: m = -m
		if m.dot(d) > -.35: continue
		var tg := 1.75 if r.collider.get_parent() is Kendaraan else 1.42   # di balik mobil penumpang masih bisa menembak lewat atap
		return {"n": m, "b": r.rid, "p": Vector3(r.position.x, P.y, r.position.z), "rendah": _sinar(P + Vector3(0, tg, 0), P + Vector3(0, tg, 0) - m * 2.2).is_empty()}
	return {}
func _physics_process(dt: float) -> void:
	if u == null or u.kontrol == null: return
	_cari -= dt; if _cari > 0: return
	_cari = .2; calon = _lihat() if not aktif and u.kelahi.api() and u.kelahi._boleh() else {}
func terlihat() -> bool: return aktif or calon.size() > 0
func tekan() -> void:
	if aktif: lepas()
	elif calon.size(): masuk(calon)
func masuk(c: Dictionary) -> void:
	aktif = true; n = c.n; rendah = c.rendah; dasar = c.p + n * (.46 if rendah else .36); intip = 0; _t = 0; _minta = false; _keluar = 0; sisi = Vector3.ZERO; benda.clear(); if rendah and c.has("b"): benda.append(c.b)
	calon = {}; u.kelahi.bidik = 0; u._bunyi("langkah0", .4)
func lepas() -> void:
	if not aktif: return
	aktif = false; benda.clear(); var o: Orang = u.pemain.orang; o.luwes.turun = 0; o.mode("kaki", .25); u.pemain.dorong = 0; u.pemain.hadap = atan2(-n.x, -n.z) if rendah else u.pemain.hadap
## seberapa besar peluang peluru dari titik itu tetap mengenai pemain: 0 = tertutup penuh
func bocor(dari: Vector3) -> float:
	if not aktif: return 1.0
	var d: Vector3 = dari - u.pemain.global_position; d.y = 0; return 1.0 if d.normalized().dot(-n) < .12 else (0.0 if intip < .4 else .5)
## dipanggil sebelum menembak: melongok dulu. true = sudah boleh menembak
func siap_tembak() -> bool:
	if not aktif: return true
	if intip < .05 and not rendah:
		var t := Vector3.UP.cross(n); var ka: Vector3 = u.kamera.global_basis.x; var ketemu := false; sisi = Vector3.ZERO
		for d: float in [.35, .6, .85, 1.1]:
			for s: float in ([1.0, -1.0] if t.dot(ka) > 0 else [-1.0, 1.0]):
				if not ketemu and _sinar(dasar + Vector3(0, 1.2, 0) + t * s * d, dasar + Vector3(0, 1.2, 0) + t * s * d - n * .9).is_empty() and _sinar(dasar + Vector3(0, 1.0, 0), dasar + Vector3(0, 1.0, 0) + t * s * (d + .5)).is_empty(): ketemu = true; sisi = t * s * (d + .28)
		if not ketemu: u.pesan("Geser ke ujung tembok dulu baru bisa menembak.", 2); u.kelahi._jeda = .6; return false
	_t = .95; _minta = true; return intip > .75
func gerak(dt: float) -> void:   # menggantikan langkah biasa selama berlindung
	var p: Pemain = u.pemain; var K: Kelahi = u.kelahi
	if not K.api() or not K._boleh() or p.udara: lepas(); return
	var d := dasar + Vector3(0, .5, 0); if _sinar(d, d - n * 1.1).is_empty(): lepas(); return
	var m := p.masukan.limit_length(1); var ke := Basis(Vector3.UP, u.yaw) * Vector3(m.x, 0, m.y); var t := Vector3.UP.cross(n); var g := ke.dot(t); _t = maxf(0, _t - dt); var o: Orang = p.orang; var v := 0.0
	_keluar = _keluar + dt if ke.dot(n) > .62 else 0.0; if _keluar > .22 or p.lari and ke.dot(n) > .3: lepas(); return
	if _t <= 0 and intip < .05:
		if absf(g) > .25:
			var s := signf(g); var q := dasar + t * s * .30 + Vector3(0, .5, 0); if not _sinar(q, q - n * .9).is_empty() and _sinar(dasar + Vector3(0, .5, 0), dasar + Vector3(0, .5, 0) + t * s * .5).is_empty(): v = 1.3 * absf(g); dasar += t * s * v * dt; p.menghadap = atan2(t.x * s, t.z * s)
	intip = move_toward(intip, 1.0 if _t > 0 else 0.0, dt * (6.5 if _t > 0 else 4.5)); var tuju := dasar + sisi * smoothstep(0, 1, intip); tuju.y = p.tanah(tuju.x, tuju.z)
	var L := p.global_position; var B := L.lerp(tuju, 1 - exp(-dt * 13)); p.global_position = B; p.y = B.y; p.laju = v; p.dorong = v; p.udara = false; p.velocity = Vector3.ZERO
	var h := p.hadap
	if intip > .15 or K.bidik > 0:
		if p.menghadap != null: h = p.menghadap
	elif v > 0: h = p.menghadap; p.menghadap = null
	else: h = atan2(-n.x, -n.z) if rendah else atan2(n.x, n.z); p.menghadap = null
	p.hadap = lerp_angle(p.hadap, h, 1 - exp(-dt * 13)); p.arah = p.hadap - PI / 2; o.rotation.y = p.hadap; o.akar.rotation = o.akar.rotation.lerp(Vector3.ZERO, minf(1, dt * 9))
	if rendah and intip < .45: o.mode("jongkok", .2); o.T["parameters/jongkok/blend_amount"] = clampf(v / 1.2, 0, 1); o.T["parameters/laju_jongkok/scale"] = maxf(.6, v / 1.1); o.luwes.tapak = 0
	else: o.mode("kaki", .2); o.langkah(v); o.luwes.tapak = 1
	var lh := wrapf(u.yaw + PI - p.hadap, -PI, PI); o.luwes.tengok = Vector2(clampf(lh, -1.2, 1.2) * .8, 0); o.luwes.condong = Vector2.ZERO
	if _minta and intip > .75: _minta = false; if K._jeda <= 0: K._tembak()
