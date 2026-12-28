class_name Pemain extends CharacterBody3D
## Jalan kaki dan naik motor. Tinggi dari peta tinggi, dinding dari Jolt.
var dunia: Dunia; var utama: Node; var orang: Orang; var motor: Kendaraan; var arah := 0.0   # arah hadap motor
var laju := 0.0; var jatuh := 0.0; var y := 0.0; var udara := false; var belok := 0.0; var masukan := Vector2.ZERO; var lari := false; var gas := 0.0; var rem_ := 0.0; var _langkah := 0.0; var guncang := 0.0; var bentuk: CollisionShape3D; var _mendarat := 0.0
signal menabrak(kuat: float); signal langkah; signal ganti_mode
func siap(d: Dunia, u: Node) -> void:
	dunia = d; utama = u; motion_mode = CharacterBody3D.MOTION_MODE_FLOATING; collision_layer = 8; collision_mask = 2 | 4; bentuk = CollisionShape3D.new(); var c := CapsuleShape3D.new(); c.radius = .3; c.height = 1.6; bentuk.shape = c; bentuk.position.y = .95; add_child(bentuk)
	var a := RandomNumberGenerator.new(); a.seed = 1; orang = Orang.buat("pemain", d.gabung, a); orang.badan.lod_bias = 2.0; add_child(orang); orang.warna(Color(.10, .11, .13), Color(.1, .1, .1), Color(.82, .59, .44), Color(.10, .14, .22)); orang.helm.set_instance_shader_parameter("w_dua", Color(.04, .04, .045)); orang.main_("Idle")
func taruh(p: Vector3, h: float) -> void: global_position = p; y = dunia.tinggi(p.x, p.z); global_position.y = y; arah = h; orang.rotation.y = (PI / 2 if motor else h + PI / 2)
func depan() -> Vector3: return Vector3(cos(arah), 0, -sin(arah))
func _physics_process(dt: float) -> void:
	if motor: _motor(dt)
	else: _kaki(dt)
	var j := Vector2(global_position.x, global_position.z) - dunia.pusat
	if j.length() > dunia.radius:   # batas wilayah uji
		var k := j.normalized() * dunia.radius + dunia.pusat; global_position.x = k.x; global_position.z = k.y; laju *= .9; utama.pesan("Sampai sini dulu ya. Jalan lanjutannya dibuka di tahap berikutnya.")
	guncang = move_toward(guncang, 0, dt * 2)
func _naik_turun(dt: float) -> void:
	var t := dunia.tinggi(global_position.x, global_position.z)
	if udara:
		jatuh -= 17.0 * dt; y += jatuh * dt
		if y <= t and jatuh < 0: y = t; udara = false; jatuh = 0; _mendarat = .18; langkah.emit()
	elif t < y - .7: udara = true; jatuh = 0
	else: y = lerpf(y, t, minf(1, dt * 14))
	global_position.y = y
func lompat() -> void:
	if motor or udara: return
	udara = true; jatuh = 5.4; y += .02; orang.kini = ""; orang.main_("Jump", 1.0, .1)
func _kaki(dt: float) -> void:
	var m := masukan.limit_length(1); var k := Basis(Vector3.UP, utama.yaw); var ke := k * Vector3(m.x, 0, m.y); var v := 0.0
	if m.length() > .12: v = 1.55 if m.length() < .55 and not lari else (6.2 if lari else 3.7)
	var h := Vector3(velocity.x, 0, velocity.z).move_toward(ke.normalized() * v, dt * (22 if not udara else 6)); var dulu := global_position; velocity = h; move_and_slide()
	if not udara and dunia.tinggi(global_position.x, global_position.z) > y + .55: global_position = dulu   # dinding taman terlalu tinggi
	_naik_turun(dt); var l := Vector2(global_position.x - dulu.x, global_position.z - dulu.z).length() / dt; laju = l
	if h.length() > .3: orang.rotation.y = lerp_angle(orang.rotation.y, atan2(h.x, h.z), minf(1, dt * 11)); arah = orang.rotation.y - PI / 2
	_mendarat -= dt
	if not udara:
		if l < .35: orang.main_("Idle", 1, .25)
		elif l < 2.3: orang.main_("Walk", clampf(l / 1.25, .6, 1.6))
		elif l < 5.0: orang.main_("Jog_Fwd", clampf(l / 3.6, .8, 1.3))
		else: orang.main_("Sprint", clampf(l / 6.0, .8, 1.2))
		_langkah += l * dt
		if _langkah > (.72 if l < 2.3 else 1.25): _langkah = 0; langkah.emit()
func _motor(dt: float) -> void:
	var maks := {"matic": 21.0, "bebek": 23.0, "sport": 31.0}[motor.jenis] as float; var tenaga := {"matic": 5.2, "bebek": 5.6, "sport": 8.0}[motor.jenis] as float
	if gas > 0: laju += gas * tenaga * (1.0 - clampf(laju / maks, 0, 1) ** 1.6) * dt if laju >= -.1 else 14.0 * dt
	if rem_ > 0: laju = move_toward(laju, 0, 13.0 * dt) if laju > .1 else maxf(laju - 3.0 * dt, -2.2)
	laju = move_toward(laju, 0, (.35 + laju * laju * .0035 + (1.6 if gas <= 0 else 0.0)) * dt)
	belok = lerpf(belok, clampf(masukan.x, -1, 1), minf(1, dt * 6)); var sudut := belok * deg_to_rad(lerpf(38, 5.5, clampf(absf(laju) / 20.0, 0, 1))); var putar := laju / 1.28 * tan(sudut); putar = clampf(putar, -8.5 / maxf(absf(laju), 1), 8.5 / maxf(absf(laju), 1)); arah -= putar * dt
	var dulu := global_position; velocity = depan() * laju; move_and_slide(); _naik_turun(dt); var nyata := (global_position - dulu); nyata.y = 0
	if get_slide_collision_count() > 0:
		var n := get_slide_collision(0).get_normal(); var tegak := -depan().dot(n) * signf(laju)
		if tegak > .15: var kuat := absf(laju) * tegak; laju *= 1.0 - clampf(tegak * 1.1, 0, .96); if kuat > 1.2: menabrak.emit(kuat); guncang = minf(1, kuat / 9.0)
	motor.rotation.y = arah; orang.rotation.y = PI / 2; var miring := clampf(atan(laju * putar / 9.8), -.75, .75); motor.miring.rotation.x = lerpf(motor.miring.rotation.x, miring, minf(1, dt * 9))
	var d := .62; var a := dunia.tinggi(global_position.x + depan().x * d, global_position.z + depan().z * d); var b := dunia.tinggi(global_position.x - depan().x * d, global_position.z - depan().z * d); motor.miring.rotation.z = lerpf(motor.miring.rotation.z, atan2(a - b, 2 * d), minf(1, dt * 12)); motor.gelinding(laju * dt, -sudut * .7); motor.rem(1.0 if rem_ > 0 else 0.0)
	if absf(laju) > 1.0 or gas > 0: orang.main_("Motor_" + motor.jenis, 1, .25)
func naik(m: Kendaraan) -> void:
	m.satu(false); motor = m; arah = m.global_rotation.y; global_position = Vector3(m.global_position.x, y, m.global_position.z); y = dunia.tinggi(global_position.x, global_position.z); m.get_parent().remove_child(m); add_child(m); m.position = Vector3.ZERO; m.rotation = Vector3(0, arah, 0); m.miring.rotation = Vector3.ZERO
	remove_child(orang); m.miring.add_child(orang); orang.position = Vector3.ZERO; orang.rotation = Vector3(0, PI / 2, 0); orang.helm.visible = true; laju = 0; belok = 0; (bentuk.shape as CapsuleShape3D).radius = .42; orang.kini = ""; orang.main_("Motor_" + m.jenis, 1, .15); ganti_mode.emit()
func turun() -> Kendaraan:
	var m := motor; var kiri := Vector3(-sin(arah), 0, -cos(arah)); m.miring.remove_child(orang); add_child(orang); remove_child(m); motor = null; utama.add_child(m); m.global_position = Vector3(global_position.x, y, global_position.z); m.rotation = Vector3(0, arah, 0); m.miring.rotation = Vector3(-.12, 0, 0); m.rem(0); m.satu(true)
	(bentuk.shape as CapsuleShape3D).radius = .3; orang.position = Vector3.ZERO; orang.rotation = Vector3(0, arah + PI / 2, 0); orang.helm.visible = false; laju = 0; velocity = Vector3.ZERO; orang.kini = ""; orang.main_("Idle")
	for s in [1.0, -1.0]:
		if not test_move(global_transform, kiri * .85 * s): global_position += kiri * .85 * s; break
	y = dunia.tinggi(global_position.x, global_position.z); ganti_mode.emit(); return m
