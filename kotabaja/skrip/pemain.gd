class_name Pemain extends CharacterBody3D
## Jalan kaki, melompat, naik motor, dan menyetir mobil. Tinggi dari peta tinggi, dinding dari Jolt.
var dunia: Dunia; var utama: Node; var orang: Orang; var motor: Kendaraan; var arah := 0.0   # arah hadap motor
var laju := 0.0; var jatuh := 0.0; var y := 0.0; var udara := false; var belok := 0.0; var masukan := Vector2.ZERO; var lari := false; var gas := 0.0; var rem_ := 0.0; var _langkah := 0.0; var guncang := 0.0; var bentuk: CollisionShape3D
var hadap := 0.0; var dorong := 0.0; var _putar := 0.0; var _lari := 0.0; var _miring := Vector2.ZERO; var _vmiring := Vector2.ZERO; var _tekuk := 0.0; var _vtekuk := 0.0   # gerak kaki
var urusan := ""; var tuju: Kendaraan = null; var waktu := 0.0; var henti := 1.0; var _dudukan := Vector2.ZERO; var _vdudukan := Vector2.ZERO
const SISI := Vector3(-.17, 0, -.52); const LAMA_NAIK := 1.15; const LAMA_TURUN := .95; const KLIP := 1.25
signal menabrak(kuat: float); signal langkah; signal ganti_mode; signal selesai_turun(m: Kendaraan); signal pintu_bunyi(k: float)
var kelahi: Node; var tinju := ""; var waktu_tinju := 0.0; var lama_tinju := 1.0; var cepat_tinju := 1.0; var menghadap = null; var tangkis := false   # berkelahi
var oleng := 0.0; var _tolak := Vector3.ZERO; var _pusing := 0.0   # akibat tabrakan: motor goyang, terdorong ke samping, terputar
var garpu := 0.0; var berenang := false; var _sah := Vector2.ZERO; var _panjat := []; var _kecipak := 0.0; var _selip := 0.0; var _lompat := ""; var _wl := 0.0; var _tabung: CapsuleShape3D; var _bunyi := 0
const LUAR := .97; const Z_LUAR := -.30; const HADAP_LUAR := 1.15; const LAMA_MASUK := 1.75; const KLIP_MASUK := 1.9; const V_LOMPAT := 4.05   # harus sama dengan alat/gerak.py
func siap(d: Dunia, u: Node) -> void:
	dunia = d; utama = u; motion_mode = CharacterBody3D.MOTION_MODE_FLOATING; collision_layer = 8; collision_mask = 2 | 4; bentuk = CollisionShape3D.new(); var c := CapsuleShape3D.new(); c.radius = .3; c.height = 1.6; bentuk.shape = c; _tabung = c; bentuk.position.y = .95; add_child(bentuk)
	ganti_orang("rp_pemain")
## badan baru (dasar tokoh lain) dengan rangka dan gerakannya sendiri
func ganti_orang(j: String) -> void:
	var a := RandomNumberGenerator.new(); a.seed = 1; var lama := orang; orang = Orang.buat(j, dunia.gabung, a); orang.badan.lod_bias = 2.0; add_child(orang); orang.warna(Color(.10, .11, .13), Color(.1, .1, .1), Color(.82, .59, .44), Color(.10, .14, .22));
	if orang.asli: orang.warna_asli(Color(.10, .11, .13), Color(1, 1, 1, 0))
	orang.helm.set_instance_shader_parameter("w_dua", Color(.04, .04, .045)); orang.pohon(); orang.luwes.tanah = tanah
	if lama: orang.transform = lama.transform; orang.helm.visible = lama.helm.visible; lama.get_parent().remove_child(lama); lama.queue_free(); orang.reset_physics_interpolation()
func tanah(x: float, z: float) -> float: return dunia.tinggi_di(x, z, y)
func taruh(p: Vector3, h: float) -> void:
	if dunia.petak.get(Vector2i(floori(p.x / dunia.U), floori(p.z / dunia.U))) == null or global_position.distance_to(p) > 150.0: dunia.siapkan(Vector2(p.x, p.z), 200.0)
	berenang = false; _panjat = []; _sah = utama.dunia.batas(Vector2(p.x, p.z)); global_position = p; y = p.y; y = tanah(p.x, p.z); global_position.y = y; arah = h; hadap = h + PI / 2; dorong = 0; velocity = Vector3.ZERO; orang.rotation.y = (PI / 2 if motor else hadap); reset_physics_interpolation()
func depan() -> Vector3: return Vector3(cos(arah), 0, -sin(arah))
func _physics_process(dt: float) -> void:
	match urusan:
		"perahu": utama.laut.kemudi(dt); return
		"dekati": _dekati(dt)
		"naik": _naiki(dt)
		"turun": _turuni(dt)
		"masuk": _masuki(dt, 1)
		"keluar": _masuki(dt, -1)
		"terpental", "bangkit": pass   # digerakkan Tabrakan
		_:
			if berenang: _renang(dt)
			elif motor == null: _kaki(dt)
			elif motor.dua: _motor(dt)
			else: _mobil(dt)
	var j := Vector2(global_position.x, global_position.z); var k := dunia.batas(j)
	if j.distance_to(k) <= .01: _sah = j
	else: k = _sah if _sah.distance_to(j) < 6.0 else k; global_position.x = k.x; global_position.z = k.y; laju *= .9; utama.pesan("Sampai sini dulu ya. Ini batas petanya.")
	guncang = move_toward(guncang, 0, dt * 2); if orang.asli: Rambut.helm(orang)
func _naik_turun(dt: float) -> void:
	var t := tanah(global_position.x, global_position.z)
	if udara:
		jatuh -= (13.0 if motor == null else 15.0) * dt; y += jatuh * dt
		if y <= t and jatuh < 0: y = t; udara = false; _vtekuk = 0.0 if _lompat == "Lompat" else clampf(-jatuh * .30, .4, 1.6); jatuh = 0; langkah.emit()   # lutut meredam
	elif t < y - .7: udara = true; jatuh = 0
	else: y = lerpf(y, t, minf(1, dt * 11))
	global_position.y = y
func lompat() -> void:
	if motor or udara or urusan != "" or _lompat != "" or berenang: return
	if utama.lindung and utama.lindung.aktif: utama.lindung.lepas(); return
	_wl = 0.0
	if dorong > 1.2: _lompat = "LompatR" if orang.tumpuan() == "L" else "LompatL"; udara = true; jatuh = V_LOMPAT; y += .02; orang.di(_lompat, 0.0); orang.mode(_lompat, .09); langkah.emit()   # kaki yang menumpu menolak, yang lain memimpin
	else: _lompat = "Lompat"; orang.di(_lompat, 0.0); orang.mode(_lompat, .06)
## pose lompat mengikuti gerak tubuh sebenarnya: ancang-ancang, melayang menurut laju jatuh, lalu meredam
func _pose_lompat(dt: float) -> void:
	var u := clampf((V_LOMPAT - jatuh) / (2 * V_LOMPAT), 0, 1)
	if _lompat == "Lompat":
		if udara: _wl = maxf(_wl, .20 + .60 * u)
		elif _wl < .20:
			_wl += dt
			if _wl >= .20: _wl = .20; udara = true; jatuh = V_LOMPAT; y += .02
		else: _wl = maxf(_wl, .80) + dt * 1.15
		orang.di(_lompat, minf(_wl, 1.25)); if not udara and (_wl >= 1.25 or (_wl > .98 and masukan.length() > .12)): _lompat = ""; orang.mode("kaki", .18)
	elif udara: _wl = maxf(_wl, u); orang.di(_lompat, _wl)
	else: orang.fase(0.0 if _lompat == "LompatL" else .5); _lompat = ""; orang.mode("kaki", .10)   # mendarat tepat di langkah berikutnya
func _mulai_renang() -> void:
	if udara: utama._bunyi("cebur", .8)
	berenang = true; udara = false; jatuh = 0; _lompat = ""; tinju = ""; tangkis = false; menghadap = null; ganti_mode.emit()
## berenang: badan mengapung di muka air, tenaga cepat habis, bisa memanjat dermaga yang rendah
func _renang(dt: float) -> void:
	if _panjat.size():
		_panjat[2] += dt / .75; var t: float = minf(_panjat[2], 1); global_position = Vector3(lerpf(_panjat[0].x, _panjat[1].x, smoothstep(.45, 1.0, t)), lerpf(_panjat[0].y, _panjat[1].y, smoothstep(0.0, .75, t)), lerpf(_panjat[0].z, _panjat[1].z, smoothstep(.45, 1.0, t))); y = global_position.y; orang.di("LompatL", t * .8); orang.mode("LompatL", .1); if t >= 1: berenang = false; _panjat = []; orang.mode("kaki", .2); ganti_mode.emit()
		return
	var m := masukan.limit_length(1); var v := (1.15 if not lari else 2.0) * smoothstep(.1, .9, m.length()); var ke := Basis(Vector3.UP, utama.yaw) * Vector3(m.x, 0, m.y)
	if m.length() > .12: hadap = lerp_angle(hadap, atan2(ke.x, ke.z), 1 - exp(-dt * 3.2))
	dorong = move_toward(dorong, v, dt * 1.8); var dulu := global_position; velocity = Vector3(sin(hadap), 0, cos(hadap)) * dorong; move_and_slide(); var t := tanah(global_position.x, global_position.z)
	if t > y + .75 or (dorong > .2 and (global_position - dulu).dot(Vector3(sin(hadap), 0, cos(hadap))) < dorong * dt * .7):   # tertahan tepi: coba memanjat
		global_position.x = dulu.x; global_position.z = dulu.z; if m.length() > .3: _coba_panjat(); if _panjat.size(): return
		t = minf(t, y + .2) if t > y + .75 else t
	var maju := clampf(dorong / 1.1, 0, 1); var tj := Laut.AIR - lerpf(1.42, 1.02, maju) + sin(Time.get_ticks_msec() * .0016) * .04; y = lerpf(y, maxf(tj, t), 1 - exp(-dt * 5.0)); global_position.y = y; laju = Vector2(global_position.x - dulu.x, global_position.z - dulu.z).length() / dt; arah = hadap - PI / 2
	orang.rotation.y = hadap; orang.mode("renang", .35); orang.T["parameters/renang/blend_amount"] = maju; orang.T["parameters/laju_renang/scale"] = lerpf(.8, 1.35, clampf(dorong / 2.0, 0, 1)); orang.akar.rotation = Vector3.ZERO; var l := orang.luwes; l.condong = Vector2.ZERO; l.tapak = 0; l.turun = 0; l.tengok = Vector2.ZERO
	_kecipak += laju * dt; if _kecipak > 1.5: _kecipak = 0; utama._bunyi("cebur", .16, 1.5)
	if t > Laut.AIR - .95: berenang = false; orang.mode("kaki", .3); ganti_mode.emit(); return
	if not utama.nasib.beku: utama.nasib.tenaga = maxf(0, utama.nasib.tenaga - dt * (.22 if dorong < .3 else (.42 if not lari else .85)))
	if utama.nasib.tenaga <= .5 and not utama.nasib.pingsan_ and not utama.nasib.beku: berenang = false; utama.pingsan("Kehabisan tenaga di laut. Nelayan menarikmu ke darat.")
func _coba_panjat() -> void:
	for z: Vector2 in [Vector2(.9, 0), Vector2(1.3, 0), Vector2(1.8, 0), Vector2(1.5, .6), Vector2(1.5, -.6), Vector2(2.4, 0), Vector2(2.2, .5), Vector2(2.2, -.5), Vector2(3.0, 0)]:
		var q := global_position + Vector3(sin(hadap + z.y), 0, cos(hadap + z.y)) * z.x; var h := dunia.tinggi_di(q.x, q.z, .9); if h < -1.45 or h > 1.3 or not dunia.darat_boleh(Vector2(q.x, q.z)): continue
		if utama.laut._padat(Vector3(q.x, h, q.z)): continue
		_panjat = [global_position, Vector3(q.x, h, q.z), 0.0]; return
func _kaki(dt: float) -> void:
	if utama.lindung and utama.lindung.aktif: utama.lindung.gerak(dt); return
	var m := masukan.limit_length(1); var v := 0.0; _lari = move_toward(_lari, 1.0 if lari and m.length() > .3 else 0.0, dt * (.55 if lari else 2.0))
	if m.length() > .12: v = lerpf(.75, 1.75, smoothstep(.15, .95, m.length())) if not lari else lerpf(3.1, 5.2, smoothstep(.25, 1.0, _lari))
	if _lompat == "Lompat" and not udara: v *= .12
	if tinju != "" or tangkis: v *= .30 if tangkis else .16
	v *= 1.0 - .55 * smoothstep(.10, .85, dunia.rendam(global_position))   # berat melangkah di air
	var lama := dorong; var beda := 0.0; var w := 0.0
	if v > 0:   # badan berputar dulu, langkah mengikuti arah hadap: belokan jadi melengkung
		var ke := Basis(Vector3.UP, utama.yaw) * Vector3(m.x, 0, m.y); beda = wrapf(atan2(ke.x, ke.z) - hadap, -PI, PI); w = clampf(beda * 9.0, -1, 1) * minf(absf(beda) * 9.0, lerpf(8.5, 4.6, clampf(dorong / 5.2, 0, 1))); v *= lerpf(.32, 1.0, clampf(cos(beda) * 1.3, 0, 1))
	if menghadap != null: beda = wrapf(menghadap - hadap, -PI, PI); hadap = lerp_angle(hadap, menghadap, 1 - exp(-dt * 16)); w = 0.0; if absf(beda) < .05: menghadap = null
	_putar = lerpf(_putar, w, 1 - exp(-dt * 13.0)); hadap = wrapf(hadap + _putar * dt, -PI, PI); dorong = move_toward(dorong, v, dt * ((5.2 if v < 2.5 else 6.5) if v > dorong else (7.5 if dorong < 2.5 else 9.0)) * (.3 if udara else 1.0))
	if not udara: var e := dunia.eskalator(global_position); if e != Vector3.ZERO: global_position += e * dt   # dibawa eskalator
	var dulu := global_position; velocity = Vector3(sin(hadap), 0, cos(hadap)) * dorong; move_and_slide()
	if not udara and tanah(global_position.x, global_position.z) > y + .55: global_position = dulu   # dinding taman terlalu tinggi
	_naik_turun(dt); if y < Laut.AIR - 1.15 and dunia.laut_di(global_position.x, global_position.z) > -30.0: _mulai_renang(); return
	laju = Vector2(global_position.x - dulu.x, global_position.z - dulu.z).length() / dt; arah = hadap - PI / 2; orang.rotation.y = hadap
	if laju < dorong * .5: dorong = maxf(laju, minf(dorong, .9))   # tertahan dinding
	if udara and _lompat == "" and y > tanah(global_position.x, global_position.z) + .25: _lompat = "Lompat"; _wl = .45; orang.mode(_lompat, .2)   # jatuh dari tepian
	if _lompat != "": _pose_lompat(dt)
	elif tinju != "":
		waktu_tinju += dt * cepat_tinju; orang.di(tinju, minf(waktu_tinju, lama_tinju)); orang.mode(tinju, .09); if waktu_tinju >= lama_tinju - .10: tinju = ""; menghadap = null
	elif tangkis: orang.di("Punch_Jab", .02); orang.mode("Punch_Jab", .12)
	else: orang.mode("kaki")
	orang.langkah(lerpf(dorong, laju, .3)); var mj := (dorong - lama) / dt
	# condong: maju saat memacu, ke dalam saat berbelok; berpegas sedikit supaya tidak kaku
	var t := Vector2(clampf(mj * .016, -.13, .11), clampf(-_putar * dorong * .021, -.24, .24)); _vmiring += ((t - _miring) * 90.0 - _vmiring * 13.0) * dt; _miring += _vmiring * dt; orang.akar.rotation = Vector3(_miring.x, 0, _miring.y); orang.luwes.condong = Vector2(_miring.x * .6, -_miring.y * .35)
	_vtekuk += (-_tekuk * 150.0 - _vtekuk * 17.0) * dt; _tekuk = clampf(_tekuk + _vtekuk * dt, -.04, .30); orang.luwes.turun = _tekuk; orang.luwes.tapak = lerpf(orang.luwes.tapak, 0.0 if udara else 1.0, minf(1, dt * 14))
	var lh := wrapf(utama.yaw + PI - hadap, -PI, PI); orang.luwes.tengok = Vector2(clampf(lh, -1.1, 1.1) * (1.0 if absf(lh) < 2.2 else 0.0) * (.75 if dorong < .3 else .35) + _putar * .06, clampf(-utama.pitch - .16, -.3, .35) * .6)
	if not udara and _lompat == "":
		_langkah += laju * dt
		if _langkah > (.66 if dorong < 2.3 else 1.12): _langkah = 0; langkah.emit()
func _motor(dt: float) -> void:
	var lama := laju; var sf: Array = motor.sifat(); var maks: float = sf[1]; var tenaga: float = sf[2]; var ps: String = Kendaraan.POSE.get(motor.jenis, motor.jenis); var cg: float = utama.cuaca.cengkeram()
	if gas > 0: laju += gas * tenaga * (1.0 - clampf(laju / maks, 0, 1) ** 1.6) * dt if laju >= -.1 else 14.0 * dt
	if rem_ > 0: laju = move_toward(laju, 0, float(sf[5]) * cg * dt) if laju > .1 else maxf(laju - 3.0 * dt, -2.2)
	laju = move_toward(laju, 0, (.35 + laju * laju * .0035 + (1.6 if gas <= 0 else 0.0)) * dt)
	belok = lerpf(belok, clampf(masukan.x, -1, 1), 1 - exp(-dt * lerpf(7.0, 4.2, clampf(absf(laju) / 20.0, 0, 1)))); var sudut := belok * deg_to_rad(lerpf(38, 5.5, clampf(absf(laju) / 20.0, 0, 1))); var putar := laju / 1.28 * tan(sudut); var cs := float(sf[4]) * cg / maxf(absf(laju), 1); putar = clampf(putar, -cs, cs); arah -= putar * dt
	velocity = depan() * laju + _tolak; move_and_slide(); _naik_turun(dt)
	if get_slide_collision_count() > 0 and _kena(.96): return   # terlempar dari motor
	if absf(laju) < .8 and absf(masukan.x) > .3 and gas + rem_ > 0 and get_slide_collision_count() > 0: arah -= signf(masukan.x) * (1.0 if gas > 0 else -1.0) * 1.4 * dt   # terjepit tembok: motor didorong berputar pakai kaki
	motor.rotation.y = arah; var miring := clampf(atan(laju * putar / 9.8), -.75, .75); motor.miring.rotation.x = lerpf(motor.miring.rotation.x, miring, 1 - exp(-dt * 7.0))
	_tolak = _tolak.move_toward(Vector3.ZERO, 8.0 * dt)
	# aspal basah: mengerem keras sambil menikung membuat ban selip, kalau diteruskan motornya jatuh
	if cg < .85 and rem_ > 0 and laju > 9.0 and absf(belok) > .45: _selip += dt * (laju / 11.0) * (1.6 - cg)
	else: _selip = maxf(0, _selip - dt * 1.6)
	if _selip > .22: oleng = maxf(oleng, minf(.95, _selip * 1.1))
	if _selip > .74 and utama.tabrakan.bisa_lempar: _selip = 0; utama.pesan("Ban selip! Aspal basah jangan direm keras sambil belok.", 4); utama.tabrakan.terpental(depan() * laju, Vector3(-sin(arah), 0, -cos(arah)) * signf(belok), 2.4); return
	if oleng > 0: oleng = move_toward(oleng, 0, dt * .9); var g := sin(oleng * 15.0) * oleng; motor.miring.rotation.x += g * .10; arah += g * .55 * dt; belok = clampf(belok + g * .05, -1, 1)
	var d := .62; var a := tanah(global_position.x + depan().x * d, global_position.z + depan().z * d); var b := tanah(global_position.x - depan().x * d, global_position.z - depan().z * d); motor.miring.rotation.z = lerpf(motor.miring.rotation.z, atan2(a - b, 2 * d), minf(1, dt * 12))
	var setir := -sudut * .8; motor.gelinding(laju * dt, setir); motor.rem(1.0 if rem_ > 0 else 0.0); var mj := clampf((laju - lama) / dt, -13, 9); motor.ayun(dt, mj, 0, laju)
	henti = lerpf(henti, 1.0 if absf(laju) < 1.1 and gas <= 0 else 0.0, 1 - exp(-dt * 7.0)); orang.mode("motor_" + ps); orang.kemudikan(motor.jenis, henti, setir)
	# badan pengendara: terdorong ke depan saat rem, ke belakang saat gas, ikut rebah saat belok
	var t := Vector2(clampf(-mj * .016 + clampf(laju / 30.0, 0, 1) * .10, -.12, .26), clampf(miring * .28, -.2, .2)); _vdudukan += ((t - _dudukan) * 95.0 - _vdudukan * 12.0) * dt; _dudukan += _vdudukan * dt; orang.luwes.condong = Vector2(_dudukan.x, _dudukan.y); orang.luwes.tapak = 0; orang.luwes.turun = 0; orang.luwes.pegang = true
	var lh := wrapf(utama.yaw - PI / 2 + PI - arah, -PI, PI); orang.luwes.tengok = Vector2(clampf(-belok * .45 + clampf(lh, -1, 1) * (.5 if absf(lh) < 2.0 else 0.0), -.9, .9), -_dudukan.x * .7)
## tabrakan: laju baru dari momentum kedua benda. true = pengendaranya terlempar
func _kena(henti_: float) -> bool:
	var kb := get_slide_collision(0); var n := kb.get_normal(); n.y = 0; n = n.normalized(); var tegak := -depan().dot(n) * signf(laju); var v := depan() * laju; var k := Tabrakan.pemilik(kb.get_collider()); var ada: bool = utama.tabrakan != null
	var vn: float = -(v - (utama.tabrakan.laju_(k) if k and ada else Vector3.ZERO)).dot(n)
	if vn <= 1.2 or not ada:
		if tegak > .15: laju *= 1.0 - clampf(tegak * 1.1, 0, henti_)
		return false
	var h: Array = utama.tabrakan.hantam(motor, v, n, kb.get_collider(), kb.get_position()); var dv: float = h[1]; menabrak.emit(vn); guncang = minf(1, vn / 9.0)
	if motor.dua and dv > Tabrakan.LEMPAR and utama.tabrakan.bisa_lempar: utama.tabrakan.terpental(v, n, dv); return true
	var b := v + n * dv; var gesek := minf(b.length(), dv * .22); if b.length() > .1: b -= b.normalized() * gesek
	laju = b.dot(depan()); _tolak = (b - depan() * laju).limit_length(7.0)
	if motor.dua: oleng = clampf(vn / 6.0, .25, 1.0)
	else: var r := (k.global_position - global_position) * .5 if k else kb.get_position() - global_position; var pj: float = Kendaraan.PANJANG[motor.jenis] * 2.0; _pusing = clampf(r.cross(n * dv).y * 9.0 / (pj * pj), -1.8, 1.8)
	return false
# ---- mobil ----
func _mobil(dt: float) -> void:
	var lama := laju; var sf: Array = motor.sifat(); var maks: float = sf[1]; var tenaga: float = sf[2]; var mundur := -4.0 if motor.jenis == "forklift" else -6.0; var cg: float = utama.cuaca.cengkeram()
	if gas > 0: laju += gas * tenaga * (1.0 - clampf(laju / maks, 0, 1) ** 1.6) * dt if laju >= -.1 else float(sf[5]) * dt
	if rem_ > 0: laju = move_toward(laju, 0, float(sf[5]) * cg * dt) if laju > .1 else maxf(laju - minf(tenaga, 3.2) * dt, mundur)
	laju = move_toward(laju, 0, (.25 + laju * laju * .0016 + (1.1 if gas <= 0 and rem_ <= 0 else 0.0)) * dt)
	belok = lerpf(belok, clampf(masukan.x, -1, 1), 1 - exp(-dt * (4.6 if motor.as_ < 3.2 else 3.0))); var mk := deg_to_rad(sf[3]); var sudut := belok * minf(mk, atan(motor.as_ * float(sf[4]) * cg / maxf(laju * laju, .5))); var putar := laju / motor.as_ * tan(sudut)
	if absf(putar) > .0001:
		if _muat(arah - putar * dt) or not _muat(arah): arah -= putar * dt
		else: putar = 0; laju *= 1.0 - minf(1, dt * 5.0)
	var dulu := global_position; var y0 := y; var kiri := Vector3(-sin(arah), 0, -cos(arah)); bentuk.rotation.y = arah; velocity = depan() * laju + kiri * (motor.poros * putar) + _tolak; move_and_slide(); var pj: float = Kendaraan.PANJANG[motor.jenis]; var uj := global_position + depan() * pj * signf(laju)
	if absf(laju) > .1 and tanah(uj.x, uj.z) > y0 + .75: global_position = dulu; menabrak.emit(absf(laju)); laju *= -.15   # tangga menara, bak taman tinggi
	_naik_turun(dt)
	if get_slide_collision_count() > 0: _kena(.97)
	if absf(_pusing) > .01: if _muat(arah + _pusing * dt): arah += _pusing * dt
	_tolak = _tolak.move_toward(Vector3.ZERO, 8.0 * dt); _pusing = move_toward(_pusing, 0, 3.0 * dt)
	motor.rotation.y = arah; var d := motor.as_ / 2; var f := depan(); var lb: float = Kendaraan.LEBAR[motor.jenis] * .8; var P := global_position; var T := func(v: Vector3) -> float: return tanah(P.x + v.x, P.z + v.z)
	var a: float = (T.call(f * d + kiri * lb) + T.call(f * d - kiri * lb)) / 2; var b: float = (T.call(-f * d + kiri * lb) + T.call(-f * d - kiri * lb)) / 2; var ki: float = T.call(kiri * lb); var ka: float = T.call(-kiri * lb); motor.miring.rotation.z = lerpf(motor.miring.rotation.z, atan2(a - b, 2 * d), minf(1, dt * 9)); motor.miring.rotation.x = lerpf(motor.miring.rotation.x, atan2(ki - ka, 2 * lb), minf(1, dt * 9))
	motor.position.y = lerpf(motor.position.y, clampf(maxf((a + b) / 2, a - (a - b) * .5) - y, -.3, .3), minf(1, dt * 9))
	var sp := belok * lerpf(1.0, .45, clampf(absf(laju) / 22.0, 0, 1)); motor.gelinding(laju * dt, -sudut); motor.setir_(-sp * 1.15); motor.rem(1.0 if rem_ > 0 else 0.0); var mj := clampf((laju - lama) / dt, -12, 9); var gy := clampf(-putar * laju, -9, 9); motor.ayun(dt, mj, gy, laju); if motor.garpu: motor.garpu_(motor.angkat + garpu * .55 * dt)
	var ps: String = motor.kabin.pose; orang.mode("Setir_" + ps); orang.di("Setir_" + ps, clampf(1.0 + sp, 0, 2)); var t := Vector2(clampf(-mj * .008, -.06, .09), clampf(gy * .010, -.09, .09)); _vdudukan += ((t - _dudukan) * 70.0 - _vdudukan * 12.0) * dt; _dudukan += _vdudukan * dt; orang.luwes.condong = _dudukan; orang.luwes.tapak = 0; orang.luwes.turun = 0; orang.luwes.pegang = true; orang.luwes.tengok = Vector2(1.05 if laju < -.4 else -belok * .4, 0)
## apakah badan mobil muat bila diputar ke arah h (tidak menusuk tembok)
func _muat(h: float) -> bool:
	var q := PhysicsShapeQueryParameters3D.new(); var b: BoxShape3D = (bentuk.shape as BoxShape3D).duplicate(); b.size -= Vector3(.10, .1, .10); q.shape = b; q.transform = Transform3D(Basis(Vector3.UP, h), global_position + Vector3(0, bentuk.position.y, 0)); q.collision_mask = 2 | 16; return get_world_3d().direct_space_state.intersect_shape(q, 1).is_empty()
func sisi_pintu(m: Kendaraan) -> Vector3: return Vector3(m.kabin.kursi[0] + Z_LUAR, 0, m.kabin.kursi[1] + LUAR)
func _dekati_mobil(dt: float) -> void:   # memutari mobil sampai pintu kanan
	var m := tuju; var h := m.rotation.y; var b := Basis(Vector3.UP, h); var dari := b.inverse() * (global_position - m.global_position); var pj: float = Kendaraan.PANJANG[m.jenis] + .55; var lb: float = Kendaraan.LEBAR[m.jenis] + .42; var pt := sisi_pintu(m); var ke := pt; var ujung := dari.z > minf(lb, pt.z) - .12   # mobil lebar: pintunya lebih dekat dari batas samping, jangan bolak-balik
	if not ujung: var s := signf(dari.x - pt.x * .3) if absf(dari.x) < pj - .1 else signf(dari.x); ke = Vector3(s * pj, 0, dari.z) if absf(dari.x) < pj - .1 else Vector3(s * pj, 0, lb + .1)
	var g := m.global_position + b * ke - global_position; g.y = 0; var j := g.length(); waktu += dt; var akhir := h + PI / 2 + HADAP_LUAR; dorong = move_toward(dorong, minf(3.0, j * 5.0) if ujung else 3.0, dt * 9)
	if j > .02: global_position += g.normalized() * minf(dorong * dt, j)
	hadap = lerp_angle(hadap, atan2(g.x, g.z) if j > .45 or not ujung else akhir, 1 - exp(-dt * 11)); orang.rotation.y = hadap; laju = dorong; _naik_turun(dt); orang.mode("kaki"); orang.langkah(dorong); orang.akar.rotation = orang.akar.rotation.lerp(Vector3.ZERO, .2); orang.luwes.condong = Vector2.ZERO; orang.luwes.tengok = Vector2.ZERO; orang.luwes.turun = 0
	if (ujung and j < .05 and absf(wrapf(hadap - akhir, -PI, PI)) < .12) or waktu > 8.0: _masuk_mulai()
func _masuk_mulai() -> void:
	var m := tuju; tuju = null; motor = m; m.keras(false); collision_mask = 2 | 4 | 16; arah = m.rotation.y; global_position = m.global_position; y = global_position.y; m.get_parent().remove_child(m); add_child(m); m.position = Vector3.ZERO; m.rotation = Vector3(0, arah, 0); remove_child(orang); m.gantung.add_child(orang); var k := m.kursi(); orang.position = Vector3(k.x, 0, k.z); orang.rotation = Vector3(0, PI / 2, 0); orang.akar.rotation = Vector3.ZERO
	laju = 0; belok = 0; dorong = 0; _miring = Vector2.ZERO; _dudukan = Vector2.ZERO; bentuk.shape = Kendaraan.kotak(m.jenis); bentuk.position.y = bentuk.shape.size.y / 2 + .28; bentuk.rotation.y = arah; urusan = "masuk"; waktu = 0; _bunyi = 0; orang.T.active = true; orang.di("Masuk_" + m.kabin.pose, 0); orang.mode("Masuk_" + m.kabin.pose, 0.0); orang.T.advance(0); orang.luwes.tapak = 0; reset_physics_interpolation(); ganti_mode.emit()
func _masuki(dt: float, s: int) -> void:
	waktu += dt; var w := waktu / LAMA_MASUK; var u := clampf(w if s > 0 else 1 - w, 0, 1); orang.di("Masuk_" + motor.kabin.pose, u * KLIP_MASUK); orang.position.y = motor.kabin.dz * smoothstep(.36, .82, u); motor.pintu_(smoothstep(.10, .30, u) * (1 - smoothstep(.84, .99, u))); motor.ayun(dt, 0, 0, 0)
	if _bunyi == 0 and w > .10: _bunyi = 1; pintu_bunyi.emit(.4)
	elif _bunyi == 1 and w > .93: _bunyi = 2; pintu_bunyi.emit(1.0); motor.pegas[1].y = -.12
	if w >= 1 and s > 0: urusan = ""
	elif w >= 1: _lepas()
# ---- naik & turun ----
func naik(m: Kendaraan) -> void: oleng = 0; _tolak = Vector3.ZERO; _pusing = 0; tuju = m; urusan = "dekati"; waktu = 0.0; m.satu(false); m.rinci(true); m.keras(not m.dua)
func _dekati(dt: float) -> void:   # jalan ke sisi kiri motor
	if not tuju.dua: _dekati_mobil(dt); return
	if absf(tuju.miring.rotation.x + .12) > .01 or tuju.miring.position.y != 0: Tabrakan.rebah(tuju, move_toward(tuju.miring.rotation.x, -.12, dt * 1.5)); if absf(tuju.miring.rotation.x) < .2: tuju.miring.position.y = 0   # motor yang rebah ditegakkan dulu
	var h := tuju.rotation.y; var b := Basis(Vector3.UP, h); var dari := b.inverse() * (global_position - tuju.global_position); var ke := tuju.global_position + b * (SISI if dari.z < -.30 else Vector3(-1.35 if dari.x < .3 else 1.25, 0, -.40)) - global_position; var ujung := dari.z < -.30   # dari kanan: memutar lewat ujung motor
	ke.y = 0; var j := ke.length(); waktu += dt; var akhir := h + PI / 2; var v := minf(2.3, j * 6.0 if ujung else 9.0); dorong = move_toward(dorong, v, dt * 9)
	if j > .02: global_position += ke.normalized() * minf(dorong * dt, j)
	hadap = lerp_angle(hadap, atan2(ke.x, ke.z) if j > .45 or not ujung else akhir, 1 - exp(-dt * 11)); orang.rotation.y = hadap; laju = dorong; _naik_turun(dt); orang.mode("kaki"); orang.langkah(dorong); orang.akar.rotation = orang.akar.rotation.lerp(Vector3.ZERO, .2); orang.luwes.condong = Vector2.ZERO; orang.luwes.tengok = Vector2.ZERO; orang.luwes.turun = 0
	if ((ujung and j < .06 and absf(wrapf(hadap - akhir, -PI, PI)) < .15) or waktu > 2.6) and absf(tuju.miring.rotation.x) < .3: _tempel()
func _tempel() -> void:
	var m := tuju; tuju = null; motor = m; m.miring.position.y = 0; arah = m.rotation.y; global_position = Vector3(m.global_position.x, m.global_position.y, m.global_position.z); y = global_position.y; m.get_parent().remove_child(m); add_child(m); m.position = Vector3.ZERO; m.rotation = Vector3(0, arah, 0)
	remove_child(orang); m.gantung.add_child(orang); orang.position = Vector3.ZERO; orang.rotation = Vector3(0, PI / 2, 0); orang.akar.rotation = Vector3.ZERO; laju = 0; belok = 0; dorong = 0; henti = 1; _miring = Vector2.ZERO; _dudukan = Vector2.ZERO; (bentuk.shape as CapsuleShape3D).radius = .42; urusan = "naik"; waktu = 0; orang.naiki(m.jenis, 0); orang.T.active = true; orang.mode("naik_" + Kendaraan.POSE.get(m.jenis, m.jenis)); orang.luwes.tapak = 0; reset_physics_interpolation(); ganti_mode.emit()
func _naiki(dt: float) -> void:
	waktu += dt; var u := waktu / LAMA_NAIK; orang.naiki(motor.jenis, minf(u, 1) * KLIP); motor.miring.rotation.x = lerpf(-.12, 0, smoothstep(.45, .95, u)); motor.ayun(dt, 0, 0, 0); if u > .62 and not orang.helm.visible: orang.helm.visible = true; motor.pegas[2].y = -.22   # jok turun tertindih
	if u >= 1 or (u > .86 and gas > 0): urusan = ""; motor.miring.rotation.x = 0
func turun() -> Kendaraan:
	if not motor.dua: urusan = "keluar"; waktu = 0; _bunyi = 0; orang.luwes.pegang = false; laju = 0; gas = 0; motor.rem(0); motor.gelinding(0, 0); motor.setir_(0); orang.luwes.condong = Vector2.ZERO; orang.luwes.tengok = Vector2.ZERO; orang.di("Masuk_" + motor.kabin.pose, KLIP_MASUK); orang.mode("Masuk_" + motor.kabin.pose, .12); return motor
	urusan = "turun"; waktu = 0; orang.luwes.pegang = false; laju = 0; gas = 0; motor.rem(0); motor.gelinding(0, 0); orang.luwes.condong = Vector2.ZERO; orang.luwes.tengok = Vector2.ZERO; orang.naiki(motor.jenis, KLIP); orang.mode("naik_" + Kendaraan.POSE.get(motor.jenis, motor.jenis)); return motor
func _turuni(dt: float) -> void:
	waktu += dt; var u := waktu / LAMA_TURUN; orang.naiki(motor.jenis, (1 - minf(u, 1)) * KLIP); motor.miring.rotation.x = lerpf(0, -.12, smoothstep(.55, 1, u)); motor.miring.rotation.z = lerpf(motor.miring.rotation.z, 0, .1); motor.ayun(dt, 0, 0, 0)
	if u > .3: orang.helm.visible = false
	if u >= 1: _lepas()
## lepas dari motor karena tabrakan: badan sudah dipegang Tabrakan, motornya ditinggal di tempat
func terlempar() -> void:
	var m := motor; urusan = "terpental"; motor = null; remove_child(m); utama.add_child(m); m.global_position = Vector3(global_position.x, y + m.position.y, global_position.z); m.rotation = Vector3(0, arah, 0); m.gantung.transform = Transform3D.IDENTITY; m.satu(true); m.keras(true); m.reset_physics_interpolation()
	bentuk.shape = _tabung; _tabung.radius = .3; bentuk.position.y = .95; bentuk.rotation.y = 0; collision_mask = 2 | 4; orang.position = Vector3.ZERO; orang.luwes.pegang = false; orang.luwes.condong = Vector2.ZERO; orang.luwes.tengok = Vector2.ZERO; laju = 0; gas = 0; rem_ = 0; dorong = 0; udara = false; jatuh = 0; oleng = 0; _tolak = Vector3.ZERO; velocity = Vector3.ZERO; orang.mode("kaki", 0.0); orang.langkah(0); ganti_mode.emit(); selesai_turun.emit(m)
func bangkit(p: Vector3, h: float) -> void: urusan = "bangkit"; global_position = p; y = p.y; hadap = h; orang.position = Vector3.ZERO; orang.rotation = Vector3(0, h, 0); orang.akar.rotation = Vector3.ZERO; reset_physics_interpolation()
func pulih() -> void:
	urusan = ""; orang.helm.visible = false; orang.position = Vector3.ZERO; orang.rotation = Vector3(0, hadap, 0); orang.T.active = true; orang.mode("kaki", 0.0); orang.langkah(0)
	for s in [Vector3.ZERO, Vector3(.7, 0, 0), Vector3(-.7, 0, 0), Vector3(0, 0, .7), Vector3(0, 0, -.7), Vector3(1.6, 0, 0), Vector3(-1.6, 0, 0), Vector3(0, 0, 1.6), Vector3(0, 0, -1.6)]:
		var t := global_transform.translated(s); if not test_move(t, Vector3(.01, 0, 0)): global_position += s; break
	y = tanah(global_position.x, global_position.z); global_position.y = y; ganti_mode.emit()
func _lepas() -> void:
	var m := motor; urusan = ""; m.gantung.remove_child(orang); add_child(orang); remove_child(m); motor = null; utama.add_child(m); m.global_position = Vector3(global_position.x, y + m.position.y, global_position.z); m.rotation = Vector3(0, arah, 0); m.gantung.transform = Transform3D.IDENTITY; m.satu(true); m.reset_physics_interpolation()
	if m.dua: m.miring.rotation = Vector3(-.12, 0, 0)
	bentuk.shape = _tabung; _tabung.radius = .3; bentuk.position.y = .95; bentuk.rotation.y = 0; orang.position = Vector3.ZERO; hadap = arah + PI / 2; laju = 0; dorong = 0; velocity = Vector3.ZERO; var b := Basis(Vector3.UP, arah); var q := [SISI, SISI * Vector3(1, 1, -1), Vector3(-1.5, 0, 0), Vector3(1.5, 0, 0)]
	if not m.dua: var s := sisi_pintu(m); var pj: float = Kendaraan.PANJANG[m.jenis] + .5; q = [s, s * Vector3(1, 1, -1), Vector3(-pj, 0, 0), Vector3(pj, 0, 0)]; hadap += HADAP_LUAR
	orang.rotation = Vector3(0, hadap, 0)
	for s in q:
		if not test_move(global_transform, b * s): global_position += b * s; break
	m.keras(true); collision_mask = 2 | 4
	y = tanah(global_position.x, global_position.z); global_position.y = y; orang.T.active = true; orang.mode("kaki", .22 if m.dua else 0.0); orang.langkah(0); orang.T.advance(0); reset_physics_interpolation(); ganti_mode.emit(); selesai_turun.emit(m)
