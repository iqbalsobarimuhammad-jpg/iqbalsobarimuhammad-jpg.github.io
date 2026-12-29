class_name Pemain extends CharacterBody3D
## Jalan kaki dan naik motor. Tinggi dari peta tinggi, dinding dari Jolt.
var dunia: Dunia; var utama: Node; var orang: Orang; var motor: Kendaraan; var arah := 0.0   # arah hadap motor
var laju := 0.0; var jatuh := 0.0; var y := 0.0; var udara := false; var belok := 0.0; var masukan := Vector2.ZERO; var lari := false; var gas := 0.0; var rem_ := 0.0; var _langkah := 0.0; var guncang := 0.0; var bentuk: CollisionShape3D
var hadap := 0.0; var dorong := 0.0; var _putar := 0.0; var _lari := 0.0; var _miring := Vector2.ZERO; var _vmiring := Vector2.ZERO; var _tekuk := 0.0; var _vtekuk := 0.0   # gerak kaki
var urusan := ""; var tuju: Kendaraan = null; var waktu := 0.0; var henti := 1.0; var _dudukan := Vector2.ZERO; var _vdudukan := Vector2.ZERO
const SISI := Vector3(-.17, 0, -.52); const LAMA_NAIK := 1.15; const LAMA_TURUN := .95; const KLIP := 1.25
signal menabrak(kuat: float); signal langkah; signal ganti_mode; signal selesai_turun(m: Kendaraan)
func siap(d: Dunia, u: Node) -> void:
	dunia = d; utama = u; motion_mode = CharacterBody3D.MOTION_MODE_FLOATING; collision_layer = 8; collision_mask = 2 | 4; bentuk = CollisionShape3D.new(); var c := CapsuleShape3D.new(); c.radius = .3; c.height = 1.6; bentuk.shape = c; bentuk.position.y = .95; add_child(bentuk)
	var a := RandomNumberGenerator.new(); a.seed = 1; orang = Orang.buat("rp_pemain", d.gabung, a); orang.badan.lod_bias = 2.0; add_child(orang); orang.warna(Color(.10, .11, .13), Color(.1, .1, .1), Color(.82, .59, .44), Color(.10, .14, .22));
	if orang.asli: orang.warna_asli(Color(.10, .11, .13), Color(1, 1, 1, 0))
	orang.helm.set_instance_shader_parameter("w_dua", Color(.04, .04, .045)); orang.pohon(); orang.luwes.tanah = d.tinggi
func taruh(p: Vector3, h: float) -> void:
	global_position = p; y = dunia.tinggi(p.x, p.z); global_position.y = y; arah = h; hadap = h + PI / 2; dorong = 0; velocity = Vector3.ZERO; orang.rotation.y = (PI / 2 if motor else hadap); reset_physics_interpolation()
func depan() -> Vector3: return Vector3(cos(arah), 0, -sin(arah))
func _physics_process(dt: float) -> void:
	match urusan:
		"dekati": _dekati(dt)
		"naik": _naiki(dt)
		"turun": _turuni(dt)
		_:
			if motor: _motor(dt)
			else: _kaki(dt)
	var j := Vector2(global_position.x, global_position.z) - dunia.pusat
	if j.length() > dunia.radius:   # batas wilayah uji
		var k := j.normalized() * dunia.radius + dunia.pusat; global_position.x = k.x; global_position.z = k.y; laju *= .9; utama.pesan("Sampai sini dulu ya. Jalan lanjutannya dibuka di tahap berikutnya.")
	guncang = move_toward(guncang, 0, dt * 2)
func _naik_turun(dt: float) -> void:
	var t := dunia.tinggi(global_position.x, global_position.z)
	if udara:
		jatuh -= 15.0 * dt; y += jatuh * dt
		if y <= t and jatuh < 0: y = t; udara = false; _vtekuk = clampf(-jatuh * .34, .5, 3.2); jatuh = 0; langkah.emit()   # lutut meredam
	elif t < y - .7: udara = true; jatuh = 0
	else: y = lerpf(y, t, minf(1, dt * 11))
	global_position.y = y
func lompat() -> void:
	if motor or udara or urusan != "": return
	udara = true; jatuh = 4.9; y += .02
func _kaki(dt: float) -> void:
	var m := masukan.limit_length(1); var v := 0.0; _lari = move_toward(_lari, 1.0 if lari and m.length() > .3 else 0.0, dt * (.55 if lari else 2.0))
	if m.length() > .12: v = lerpf(.75, 1.75, smoothstep(.15, .95, m.length())) if not lari else lerpf(3.1, 5.2, smoothstep(.25, 1.0, _lari))
	var lama := dorong; var beda := 0.0; var w := 0.0
	if v > 0:   # badan berputar dulu, langkah mengikuti arah hadap: belokan jadi melengkung
		var ke := Basis(Vector3.UP, utama.yaw) * Vector3(m.x, 0, m.y); beda = wrapf(atan2(ke.x, ke.z) - hadap, -PI, PI); w = clampf(beda * 9.0, -1, 1) * minf(absf(beda) * 9.0, lerpf(8.5, 4.6, clampf(dorong / 5.2, 0, 1))); v *= lerpf(.32, 1.0, clampf(cos(beda) * 1.3, 0, 1))
	_putar = lerpf(_putar, w, 1 - exp(-dt * 13.0)); hadap = wrapf(hadap + _putar * dt, -PI, PI); dorong = move_toward(dorong, v, dt * ((5.2 if v < 2.5 else 6.5) if v > dorong else (7.5 if dorong < 2.5 else 9.0)) * (.3 if udara else 1.0))
	var dulu := global_position; velocity = Vector3(sin(hadap), 0, cos(hadap)) * dorong; move_and_slide()
	if not udara and dunia.tinggi(global_position.x, global_position.z) > y + .55: global_position = dulu   # dinding taman terlalu tinggi
	_naik_turun(dt); laju = Vector2(global_position.x - dulu.x, global_position.z - dulu.z).length() / dt; arah = hadap - PI / 2; orang.rotation.y = hadap
	if laju < dorong * .5: dorong = maxf(laju, minf(dorong, .9))   # tertahan dinding
	orang.mode("udara" if udara else "kaki"); orang.langkah(lerpf(dorong, laju, .3)); var mj := (dorong - lama) / dt
	# condong: maju saat memacu, ke dalam saat berbelok; berpegas sedikit supaya tidak kaku
	var t := Vector2(clampf(mj * .016, -.13, .11), clampf(-_putar * dorong * .021, -.24, .24)); _vmiring += ((t - _miring) * 90.0 - _vmiring * 13.0) * dt; _miring += _vmiring * dt; orang.akar.rotation = Vector3(_miring.x, 0, _miring.y); orang.luwes.condong = Vector2(_miring.x * .6, -_miring.y * .35)
	_vtekuk += (-_tekuk * 150.0 - _vtekuk * 17.0) * dt; _tekuk = clampf(_tekuk + _vtekuk * dt, -.04, .30); orang.luwes.turun = _tekuk; orang.luwes.tapak = lerpf(orang.luwes.tapak, 0.0 if udara else 1.0, minf(1, dt * 14))
	var lh := wrapf(utama.yaw + PI - hadap, -PI, PI); orang.luwes.tengok = Vector2(clampf(lh, -1.1, 1.1) * (1.0 if absf(lh) < 2.2 else 0.0) * (.75 if dorong < .3 else .35) + _putar * .06, clampf(-utama.pitch - .16, -.3, .35) * .6)
	if not udara:
		_langkah += laju * dt
		if _langkah > (.66 if dorong < 2.3 else 1.12): _langkah = 0; langkah.emit()
func _motor(dt: float) -> void:
	var lama := laju; var maks := {"matic": 21.0, "bebek": 23.0, "sport": 31.0}[motor.jenis] as float; var tenaga := {"matic": 5.2, "bebek": 5.6, "sport": 8.0}[motor.jenis] as float
	if gas > 0: laju += gas * tenaga * (1.0 - clampf(laju / maks, 0, 1) ** 1.6) * dt if laju >= -.1 else 14.0 * dt
	if rem_ > 0: laju = move_toward(laju, 0, 13.0 * dt) if laju > .1 else maxf(laju - 3.0 * dt, -2.2)
	laju = move_toward(laju, 0, (.35 + laju * laju * .0035 + (1.6 if gas <= 0 else 0.0)) * dt)
	belok = lerpf(belok, clampf(masukan.x, -1, 1), 1 - exp(-dt * lerpf(7.0, 4.2, clampf(absf(laju) / 20.0, 0, 1)))); var sudut := belok * deg_to_rad(lerpf(38, 5.5, clampf(absf(laju) / 20.0, 0, 1))); var putar := laju / 1.28 * tan(sudut); putar = clampf(putar, -8.5 / maxf(absf(laju), 1), 8.5 / maxf(absf(laju), 1)); arah -= putar * dt
	var dulu := global_position; velocity = depan() * laju; move_and_slide(); _naik_turun(dt)
	if get_slide_collision_count() > 0:
		var n := get_slide_collision(0).get_normal(); var tegak := -depan().dot(n) * signf(laju)
		if tegak > .15: var kuat := absf(laju) * tegak; laju *= 1.0 - clampf(tegak * 1.1, 0, .96); if kuat > 1.2: menabrak.emit(kuat); guncang = minf(1, kuat / 9.0)
	motor.rotation.y = arah; var miring := clampf(atan(laju * putar / 9.8), -.75, .75); motor.miring.rotation.x = lerpf(motor.miring.rotation.x, miring, 1 - exp(-dt * 7.0))
	var d := .62; var a := dunia.tinggi(global_position.x + depan().x * d, global_position.z + depan().z * d); var b := dunia.tinggi(global_position.x - depan().x * d, global_position.z - depan().z * d); motor.miring.rotation.z = lerpf(motor.miring.rotation.z, atan2(a - b, 2 * d), minf(1, dt * 12))
	var setir := -sudut * .8; motor.gelinding(laju * dt, setir); motor.rem(1.0 if rem_ > 0 else 0.0); var mj := clampf((laju - lama) / dt, -13, 9); motor.ayun(dt, mj, 0, laju)
	henti = lerpf(henti, 1.0 if absf(laju) < 1.1 and gas <= 0 else 0.0, 1 - exp(-dt * 7.0)); orang.mode("motor_" + motor.jenis); orang.kemudikan(motor.jenis, henti, setir)
	# badan pengendara: terdorong ke depan saat rem, ke belakang saat gas, ikut rebah saat belok
	var t := Vector2(clampf(-mj * .016 + clampf(laju / 30.0, 0, 1) * .10, -.12, .26), clampf(miring * .28, -.2, .2)); _vdudukan += ((t - _dudukan) * 95.0 - _vdudukan * 12.0) * dt; _dudukan += _vdudukan * dt; orang.luwes.condong = Vector2(_dudukan.x, _dudukan.y); orang.luwes.tapak = 0; orang.luwes.turun = 0; orang.luwes.pegang = true
	var lh := wrapf(utama.yaw - PI / 2 + PI - arah, -PI, PI); orang.luwes.tengok = Vector2(clampf(-belok * .45 + clampf(lh, -1, 1) * (.5 if absf(lh) < 2.0 else 0.0), -.9, .9), -_dudukan.x * .7)
# ---- naik & turun ----
func naik(m: Kendaraan) -> void: tuju = m; urusan = "dekati"; waktu = 0.0; m.satu(false)
func _dekati(dt: float) -> void:   # jalan ke sisi kiri motor
	var h := tuju.rotation.y; var b := Basis(Vector3.UP, h); var dari := b.inverse() * (global_position - tuju.global_position); var ke := tuju.global_position + b * (SISI if dari.z < -.30 else Vector3(-1.35 if dari.x < .3 else 1.25, 0, -.40)) - global_position; var ujung := dari.z < -.30   # dari kanan: memutar lewat ujung motor
	ke.y = 0; var j := ke.length(); waktu += dt; var akhir := h + PI / 2; var v := minf(2.3, j * 6.0 if ujung else 9.0); dorong = move_toward(dorong, v, dt * 9)
	if j > .02: global_position += ke.normalized() * minf(dorong * dt, j)
	hadap = lerp_angle(hadap, atan2(ke.x, ke.z) if j > .45 or not ujung else akhir, 1 - exp(-dt * 11)); orang.rotation.y = hadap; laju = dorong; _naik_turun(dt); orang.mode("kaki"); orang.langkah(dorong); orang.akar.rotation = orang.akar.rotation.lerp(Vector3.ZERO, .2); orang.luwes.condong = Vector2.ZERO; orang.luwes.tengok = Vector2.ZERO; orang.luwes.turun = 0
	if (ujung and j < .06 and absf(wrapf(hadap - akhir, -PI, PI)) < .15) or waktu > 2.6: _tempel()
func _tempel() -> void:
	var m := tuju; tuju = null; motor = m; arah = m.rotation.y; global_position = Vector3(m.global_position.x, m.global_position.y, m.global_position.z); y = global_position.y; m.get_parent().remove_child(m); add_child(m); m.position = Vector3.ZERO; m.rotation = Vector3(0, arah, 0)
	remove_child(orang); m.gantung.add_child(orang); orang.position = Vector3.ZERO; orang.rotation = Vector3(0, PI / 2, 0); orang.akar.rotation = Vector3.ZERO; laju = 0; belok = 0; dorong = 0; henti = 1; _miring = Vector2.ZERO; _dudukan = Vector2.ZERO; (bentuk.shape as CapsuleShape3D).radius = .42; urusan = "naik"; waktu = 0; orang.naiki(m.jenis, 0); orang.T.active = true; orang.mode("naik_" + m.jenis); orang.luwes.tapak = 0; reset_physics_interpolation(); ganti_mode.emit()
func _naiki(dt: float) -> void:
	waktu += dt; var u := waktu / LAMA_NAIK; orang.naiki(motor.jenis, minf(u, 1) * KLIP); motor.miring.rotation.x = lerpf(-.12, 0, smoothstep(.45, .95, u)); motor.ayun(dt, 0, 0, 0); if u > .62 and not orang.helm.visible: orang.helm.visible = true; motor.pegas[2].y = -.22   # jok turun tertindih
	if u >= 1 or (u > .86 and gas > 0): urusan = ""; motor.miring.rotation.x = 0
func turun() -> Kendaraan: urusan = "turun"; waktu = 0; orang.luwes.pegang = false; laju = 0; gas = 0; motor.rem(0); motor.gelinding(0, 0); orang.luwes.condong = Vector2.ZERO; orang.luwes.tengok = Vector2.ZERO; orang.naiki(motor.jenis, KLIP); orang.mode("naik_" + motor.jenis); return motor
func _turuni(dt: float) -> void:
	waktu += dt; var u := waktu / LAMA_TURUN; orang.naiki(motor.jenis, (1 - minf(u, 1)) * KLIP); motor.miring.rotation.x = lerpf(0, -.12, smoothstep(.55, 1, u)); motor.miring.rotation.z = lerpf(motor.miring.rotation.z, 0, .1); motor.ayun(dt, 0, 0, 0)
	if u > .3: orang.helm.visible = false
	if u >= 1: _lepas()
func _lepas() -> void:
	var m := motor; urusan = ""; m.gantung.remove_child(orang); add_child(orang); remove_child(m); motor = null; utama.add_child(m); m.global_position = Vector3(global_position.x, y, global_position.z); m.rotation = Vector3(0, arah, 0); m.miring.rotation = Vector3(-.12, 0, 0); m.gantung.transform = Transform3D.IDENTITY; m.satu(true); m.reset_physics_interpolation()
	(bentuk.shape as CapsuleShape3D).radius = .3; orang.position = Vector3.ZERO; hadap = arah + PI / 2; orang.rotation = Vector3(0, hadap, 0); laju = 0; dorong = 0; velocity = Vector3.ZERO; var b := Basis(Vector3.UP, arah)
	for s in [SISI, SISI * Vector3(1, 1, -1), Vector3(-1.5, 0, 0), Vector3(1.5, 0, 0)]:
		if not test_move(global_transform, b * s): global_position += b * s; break
	y = dunia.tinggi(global_position.x, global_position.z); global_position.y = y; orang.T.active = true; orang.mode("kaki"); orang.langkah(0); reset_physics_interpolation(); ganti_mode.emit(); selesai_turun.emit(m)
