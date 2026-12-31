class_name Heli extends Node3D
## Helikopter polisi: datang di bintang lima, menyorot dan melaporkan letak pemain, penembaknya ikut menembak. Hilang jejak kalau pemain berlindung di bawah atap, dan bisa diusir dengan tembakan.
const NYAWA := 420.0
var u: Node; var g: Node3D; var baling: MeshInstance3D; var ekor: MeshInstance3D; var sorot: SpotLight3D; var kerucut: MeshInstance3D; var bunyi: AudioStreamPlayer3D; var ada := false; var v := Vector3.ZERO; var arah := 0.0; var lihat_ := Vector3.ZERO; var tampak := false; var hilang := 0.0; var darah := NYAWA; var kabur := false; var _putar := 0.0; var _tunda := 7.0; var _tembak := 4.0; var _asap := 0.0; var _cari := 0.0; var _muter := 0.0; var letus := 0; var kedip := []; var silau: MeshInstance3D
func siap(ut: Node) -> void: u = ut
func _bangun() -> void:
	g = Node3D.new(); add_child(g); for z in [["heli_badan", Vector3.ZERO], ["heli_baling", Vector3(-.35, 2.98, 0)], ["heli_ekor", Vector3(-6.35, 1.98, -.16)]]: var m := MeshInstance3D.new(); m.mesh = load("res://aset/gabung/heli_%s.res" % z[0]); m.position = z[1]; m.material_override = u.dunia.gabung; m.set_instance_shader_parameter("w_utama", Color(.045, .07, .15)); m.set_instance_shader_parameter("w_dua", Color(.85, .55, .04)); g.add_child(m); if z[0] == "heli_baling": baling = m
	ekor = g.get_child(2); var cakram := MeshInstance3D.new(); var q := CylinderMesh.new(); q.top_radius = 4.7; q.bottom_radius = 4.7; q.height = .01; q.radial_segments = 28; q.rings = 1; var w := StandardMaterial3D.new(); w.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; w.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; w.albedo_color = Color(.03, .035, .04, .16); w.cull_mode = BaseMaterial3D.CULL_DISABLED; q.material = w; cakram.mesh = q; cakram.position = baling.position; cakram.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; g.add_child(cakram)
	for s: int in [1, -1]: var l := Label3D.new(); l.text = "POLISI"; l.font_size = 72; l.pixel_size = .0052; l.modulate = Color(.95, .96, 1); l.outline_size = 0; l.position = Vector3(-4.6, 1.80, s * .20); l.rotation.y = 0.0 if s > 0 else PI; l.double_sided = false; g.add_child(l)
	for z in [[Vector3(-6.7, 3.05, 0), Color(1, .1, .06)], [Vector3(-.4, .55, 0), Color(1, .1, .06)], [Vector3(-.9, 1.4, .95), Color(.1, 1, .3)], [Vector3(-.9, 1.4, -.95), Color(1, .1, .06)]]: var m := MeshInstance3D.new(); var b := SphereMesh.new(); b.radius = .07; b.height = .14; b.radial_segments = 8; b.rings = 4; var x := StandardMaterial3D.new(); x.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; x.albedo_color = z[1]; b.material = x; m.mesh = b; m.position = z[0]; m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; g.add_child(m); kedip.append(m)
	sorot = SpotLight3D.new(); sorot.light_color = Color(.90, .95, 1.0); sorot.spot_range = 95; sorot.spot_angle = 7.5; sorot.spot_attenuation = .4; sorot.light_energy = 0; sorot.shadow_enabled = false; add_child(sorot)
	kerucut = MeshInstance3D.new(); var c := CylinderMesh.new(); c.top_radius = .14; c.bottom_radius = 1.0; c.height = 1.0; c.radial_segments = 24; c.rings = 1; c.cap_top = false; c.cap_bottom = false; var y := ShaderMaterial.new(); y.shader = load("res://aset/shader/sorot.gdshader"); c.material = y; kerucut.mesh = c; kerucut.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(kerucut)
	silau = MeshInstance3D.new(); var pq := QuadMesh.new(); pq.size = Vector2(9, 9); var pm := StandardMaterial3D.new(); pm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; pm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; pm.blend_mode = BaseMaterial3D.BLEND_MODE_ADD; pm.billboard_mode = BaseMaterial3D.BILLBOARD_ENABLED; pm.disable_fog = true; var gt := GradientTexture2D.new(); gt.fill = GradientTexture2D.FILL_RADIAL; gt.fill_from = Vector2(.5, .5); gt.fill_to = Vector2(1, .5); var gr := Gradient.new(); gr.set_color(0, Color(1, 1, 1, 1)); gr.set_color(1, Color(0, 0, 0, 0)); gr.add_point(.09, Color(.9, .95, 1, .85)); gr.add_point(.22, Color(.5, .6, .75, .25)); gt.gradient = gr; pm.albedo_texture = gt; pq.material = pm; silau.mesh = pq; silau.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(silau)
	bunyi = AudioStreamPlayer3D.new(); var s: AudioStreamWAV = load("res://aset/suara/rotor.wav").duplicate(); s.loop_mode = AudioStreamWAV.LOOP_FORWARD; s.loop_end = int(s.get_length() * s.mix_rate); bunyi.stream = s; bunyi.max_distance = 260; bunyi.unit_size = 22; g.add_child(bunyi)
func datang() -> void:
	if g == null: _bangun()
	var P: Vector3 = u.pemain.global_position; var a := randf() * TAU; ada = true; kabur = false; darah = NYAWA; visible = true; g.position = P + Vector3(cos(a) * 190.0, 62.0, sin(a) * 190.0); v = (P - g.position) * Vector3(1, 0, 1) * .12; arah = atan2(-v.z, v.x); lihat_ = P; hilang = 0; _muter = a; _tembak = 5.0; tampak = false; g.reset_physics_interpolation(); bunyi.play(); u.pesan("Helikopter polisi datang! Cari atap.", 5); u.radio.kabar("heli")
func pergi() -> void: kabur = true
func buang() -> void: ada = false; visible = false; _tunda = 22.0; if bunyi: bunyi.stop()
## bebas pandang dari helikopter ke pemain: atap, tembok, dan jembatan menghalangi
func _jelas(P: Vector3) -> bool: return u.get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(g.global_position, P + Vector3(0, 1.3, 0), 2 | 32)).is_empty()
func kena(n: float) -> void:
	if kabur: return
	darah -= n; _asap = .4; if darah <= 0: kabur = true; u.pesan("Helikopternya kena dan mundur!", 5); u.hukum.salah(6, 4, u.pemain.global_position, 5, true)
## helikopter ada di arah bidikan
func dibidik(dari: Vector3, h: Vector3) -> bool: return ada and not kabur and dari.distance_to(g.global_position) < 95.0 and h.angle_to(g.global_position + Vector3(0, 1.2, 0) - dari) < .16
func _physics_process(dt: float) -> void:
	if u == null or u.kontrol == null or u.hukum == null: return
	if not ada:
		if u.hukum.aktif and u.hukum.bintang >= 5 and not u.berhenti() and not u.hukum._sidang: _tunda -= dt; if _tunda <= 0: datang()
		elif u.hukum.bintang < 5: _tunda = 7.0
		return
	if u.berhenti(): return
	var P: Vector3 = u.pemain.global_position; if u.hukum.bintang < 4 and not kabur: kabur = true
	var j := Vector2(P.x - g.position.x, P.z - g.position.z).length()
	if kabur and j > 230.0 or j > 420.0: buang(); return
	_cari -= dt; if _cari <= 0: _cari = .25; tampak = not kabur and j < 105.0 and not u._beratap and not u.angkutan.di_atas() and _jelas(P)
	if tampak: lihat_ = lihat_.lerp(P, minf(1, dt * 2.6)); hilang = 0
	else: hilang += dt; lihat_ += Vector3(sin(hilang * .9) * 7.0, 0, cos(hilang * .63) * 7.0) * dt   # menyisir sekitar tempat terakhir
	var lj: Vector3 = u.pemain.depan() * u.pemain.laju if u.pemain.motor else Vector3.ZERO; _muter += dt * .22; var ke := lihat_ + (lj * 1.1 if tampak else Vector3.ZERO) + Vector3(cos(_muter), 0, sin(_muter)) * 24.0; ke.y = u.dunia.tinggi(g.position.x, g.position.z) + 34.0 + sin(_muter * 3.1) * 1.5
	if kabur: ke = g.position + (g.position - P) * Vector3(1, 0, 1); ke.y = 80.0
	var mau := (ke - g.position) * .55; mau = mau.limit_length(46.0 if not kabur else 34.0); var a := (mau - v).limit_length(13.0); v += a * dt; g.position += v * dt; var dt_ := Vector3(v.x, 0, v.z); var h := lihat_ - g.position if dt_.length() < 12.0 and not kabur else dt_
	arah = lerp_angle(arah, atan2(-h.z, h.x), 1 - exp(-dt * 1.5)); var b := Basis(Vector3.UP, arah); var l := b.inverse() * (a * .8 + dt_ * .35); g.basis = g.basis.orthonormalized().slerp(b * Basis(Vector3.BACK, clampf(-l.x * .022, -.38, .38)) * Basis(Vector3.RIGHT, clampf(l.z * .026, -.38, .38)), 1 - exp(-dt * 3.0))
	_putar += dt; baling.rotation.y = fmod(_putar * 37.0, TAU); ekor.rotation.z = fmod(_putar * 61.0, TAU); for i in kedip.size(): kedip[i].visible = i > 1 or fmod(_putar * 1.4 + i * .5, 1.0) < .18
	bunyi.pitch_scale = 1.0 + clampf(v.length() * .0035, 0, .15)
	# lampu sorot: malam terang sekali, siang nyaris tidak kelihatan
	var lampu := g.global_transform * Vector3(1.75, .1, 0); var t: Vector3 = lihat_ + Vector3(0, .3, 0); var gelap: bool = u.gelap; sorot.visible = not kabur; sorot.light_energy = move_toward(sorot.light_energy, 26.0 if gelap else 0.0, dt * 20); kerucut.visible = gelap and not kabur; silau.visible = kerucut.visible; silau.position = lampu
	if sorot.visible: sorot.look_at_from_position(lampu, t, Vector3.UP if absf((t - lampu).normalized().y) < .98 else Vector3.RIGHT)
	if kerucut.visible: var d := t - lampu; var n := d.length(); var y := -d / n; var x := y.cross(Vector3.RIGHT if absf(y.x) < .9 else Vector3.UP).normalized(); var r := n * tan(deg_to_rad(7.5)); kerucut.global_transform = Transform3D(Basis(x * r, y * n, x.cross(y) * r), lampu + d / 2)
	if _asap > 0: _asap -= dt; if Engine.get_physics_frames() % 4 == 0: u.kelahi._efek.append([_kepul(), .5])
	if tampak and u.hukum.bintang >= 5:   # penembak di pintu
		_tembak -= dt; if _tembak <= 0 and j < 70.0:
			_tembak = randf_range(1.1, 2.4); letus += 1; var p: Pemain = u.pemain; var asal := g.global_transform * Vector3(-.2, 1.0, 1.1 if (g.global_basis.z).dot(P - g.position) > 0 else -1.1); var tepat: bool = randf() < clampf(.42 - absf(p.laju) * .012, .10, .42) * (.45 if u.lindung.aktif and u.lindung.intip < .4 else 1.0); var s := P + Vector3(0, 1.1, 0); if not tepat: s += Vector3(randf_range(-1, 1), -.9, randf_range(-1, 1)).normalized() * randf_range(1.2, 2.6)
			u.kelahi.letusan(asal, s, false, .9); if tepat: u.kelahi.kena(7.0 if p.motor == null or p.motor.dua else 3.5, asal)
func _kepul() -> MeshInstance3D: var m: MeshInstance3D = u.kelahi._pendar(Vector3.ONE * randf_range(.5, 1.0), Color(.08, .08, .09, .45)); m.global_position = g.global_position + Vector3(randf_range(-.6, .6), 2.6, randf_range(-.6, .6)); m.rotation = Vector3(randf(), randf(), randf()) * 3.0; return m
