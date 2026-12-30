class_name Hukum extends Node3D
## Baik dan jahat: mengambil kendaraan orang, menabrak, saksi yang melapor, bintang buron, polisi yang mengejar, dan tertangkap.
class Unit:
	var k: Kendaraan; var v := 0.0; var h := 0.0; var y := 0.0; var jalur := PackedVector2Array(); var i := 0; var t := 0.0; var o: Orang = null; var lampu := []; var macet := 0.0; var turun := 0.0; var tembak := 2.0
var u: Node; var bintang := 0; var aktif := true; var U: Array[Unit] = []; var lapor := -1.0; var _lapor_n := 0; var lihat := 0.0; var pegang := 0.0; var korban := []; var sirine: AudioStreamPlayer3D; var kedip := 0.0; var _isi := 0.0; var _tabrak := 0.0; var _sidang := false; var dikenal := false
const NAMA := ["bersih", "dicari 1", "dicari 2", "dicari 3", "dicari 4", "dicari 5"]
func siap(ut: Node) -> void:
	u = ut; aktif = not u.nasib.beku or " ".join(OS.get_cmdline_user_args()).contains("hukum"); u.pemain.menabrak.connect(_menabrak); sirine = AudioStreamPlayer3D.new(); var w: AudioStreamWAV = load("res://aset/suara/sirine.wav").duplicate(); w.loop_mode = AudioStreamWAV.LOOP_FORWARD; w.loop_end = int(w.get_length() * w.mix_rate); sirine.stream = w; sirine.max_distance = 260; sirine.unit_size = 14; add_child(sirine)
static func milik(k: Kendaraan) -> bool: return k.has_meta("milik") or k.has_meta("cerita") or k.has_meta("curian")
func saksi(P: Vector3, r := 26.0) -> int:
	var n := 0; r *= .6 if u.gelap else 1.0
	for q in u.pejalan.O: if q.o.visible and q.o.position.distance_to(P) < r: n += 1
	for i in u.lalu.jumlah: var z: Vector3 = u.lalu.K[i].k.position; if z.distance_to(P) < r and z.distance_to(P) > 3.0: n += 1
	return n
## satu perbuatan jahat. nyata: korbannya sendiri yang melapor, tidak perlu saksi lain
func salah(jahat: float, nama: float, P: Vector3, n: int, nyata := false, t := "") -> void:
	if not aktif: return
	u.cerita.ubah("jahat", jahat); u.cerita.ubah("nama", -nama); u.pejalan.takut(P); var s := saksi(P)
	if s > 0 or nyata:
		lapor = minf(lapor, 2.5) if lapor > 0 else randf_range(2.5, 5.0); _lapor_n = maxi(_lapor_n, n); if t != "": u.pesan(t + (" Ada yang lihat!" if s > 0 else ""), 4)
	elif t != "": u.pesan(t + " Tidak ada yang lihat.", 4)
func ambil(k: Kendaraan) -> void:   # kendaraan parkir milik orang
	if not aktif or milik(k): return
	k.set_meta("curian", true); salah(4, 3, k.global_position, 1, false, "%s orang kamu bawa." % Kendaraan.SIFAT[k.jenis][0])
func rebut(q) -> Kendaraan:   # kendaraan yang sedang berhenti di jalan, pengemudinya disuruh turun
	var a: Kendaraan = q.k; var k := Kendaraan.buat(a.jenis, u.dunia.gabung, a._w); u.add_child(k); k.warna_dua(a._w2); k.global_transform = a.global_transform; k.keras(true); k.set_meta("curian", true); k.set_meta("bekas", true); k.reset_physics_interpolation(); var kn := a.global_basis.z
	var o := Orang.buat(q.orang.jenis if q.orang else ["pria1", "pria2", "bapak"][randi() % 3], u.dunia.gabung, u.lalu.acak, a.dua); add_child(o); o.A.active = true; o.global_position = a.global_position - kn * (float(Kendaraan.LEBAR.get(a.jenis, .4)) + .7); korban.append([o, 14.0]); if not u.lalu._sekitar(q, u.pemain.global_position, 60.0): q.k.position += Vector3(0, -60, 0); q.s = 0; q.v = 0
	salah(7, 6, k.global_position, 1, true, "%s kamu rebut dari yang punya." % Kendaraan.SIFAT[k.jenis][0]); return k
func _menabrak(kuat: float) -> void:
	if not aktif or u.pemain.motor == null or _tabrak > 0: return
	_tabrak = 2.0; if kuat > 7: u.nasib.terluka((kuat - 6) * (1.6 if u.pemain.motor.dua else .5))
	var P: Vector3 = u.pemain.global_position; for i in u.lalu.jumlah: if u.lalu.K[i].k.position.distance_to(P) < 6.5 and kuat > 5: salah(2, 1, P, 1, kuat > 11, "Kamu menabrak kendaraan orang."); break
func tertabrak(P: Vector3) -> void: salah(9, 7, P, 2 if bintang > 0 else 1, true, "Kamu menabrak orang!")
func terlihat() -> bool: return bintang > 0 and U.size() > 0 and lihat < .5
func naikkan(n: int) -> void:
	var b := clampi(bintang + n, 0, 5); if b > bintang: u.pesan("Polisi mencarimu.", 4)
	bintang = b; lihat = 0.0
func bersihkan() -> void:
	bintang = 0; lapor = -1; _lapor_n = 0; pegang = 0; for x in U: _buang(x)
	U.clear(); sirine.stop()
func _buang(x: Unit) -> void:
	if x.o: x.o.queue_free(); x.o = null
	x.k.queue_free()
func _process(dt: float) -> void:
	if u == null or u.kontrol == null: return
	kedip += dt; _tabrak -= dt
	for x in U: if x.lampu.size(): var a := fmod(kedip * 3.2, 1.0) < .5; x.lampu[0].visible = a; x.lampu[1].visible = not a
	for z in korban.duplicate():
		var o: Orang = z[0]; z[1] -= dt; var g: Vector3 = o.global_position - u.pemain.global_position; g.y = 0; if z[1] <= 0 or g.length() > 60: korban.erase(z); o.queue_free(); continue
		g = g.normalized(); var q := o.global_position + g * 2.3 * dt; q.y = u.dunia.tinggi_di(q.x, q.z, q.y + .3); o.global_position = q; o.rotation.y = lerp_angle(o.rotation.y, atan2(g.x, g.z), 1 - exp(-dt * 8)); o.jalan(2.3)
func _jelas(a: Vector3, b: Vector3) -> bool: return get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(a + Vector3(0, 1.1, 0), b + Vector3(0, 1.1, 0), 2)).is_empty()
func _physics_process(dt: float) -> void:
	if u == null or u.kontrol == null or not aktif: return
	if u.berhenti() or u.angkutan._sibuk or _sidang: return
	if lapor > 0: lapor -= dt; if lapor <= 0: naikkan(maxi(_lapor_n, 1)); _lapor_n = 0
	if bintang == 0: return
	var p: Pemain = u.pemain; var P := p.global_position; _isi -= dt
	if _isi <= 0: _isi = 1.0; if U.size() < mini([0, 1, 2, 3, 3, 4][bintang], 4): _tambah(P)
	var terlihat := false; var terdekat := 999.0; var kena := false
	for x in U:
		var d := x.k.position.distance_to(P); terdekat = minf(terdekat, d); if d < terdekat + .1: sirine.global_position = x.k.position
		if d < 22.0 or (d < 80.0 and _jelas(x.k.position, P)): terlihat = true
		_gerak(x, dt, P, d); if x.o and u.kelahi.lawan(x.o) == null and _petugas(x, dt, P): kena = true
	if U.size() and not sirine.playing: sirine.play()
	lihat = 0.0 if terlihat or U.is_empty() else lihat + dt   # baru bisa lolos sesudah ada yang mengejar
	if lihat > 9.0 + 5.0 * bintang: bersihkan(); u.pesan("Polisi kehilangan jejak. Aman, untuk sekarang.", 5); return
	pegang = pegang + dt if kena else maxf(0, pegang - dt * .7)
	if pegang > 1.3: tertangkap()
func _tambah(P: Vector3) -> void:
	var L: Array = u.lalu.titik2.sekitar(P, 175.0); if L.is_empty(): return
	var h: Vector3 = -u.kamera.global_basis.z
	for c in 60:
		var t: Array = L[randi() % L.size()]; var d: Vector3 = t[2] - P; if d.length() < (85.0 if c < 40 else 70.0) or (c < 40 and d.length() < 130.0 and d.dot(h) > .3 * d.length()): continue
		var x := Unit.new(); var j: String = "sedan" if U.size() % 3 != 1 else "matic"; x.k = Kendaraan.buat(j, u.dunia.gabung, Color(.84, .85, .87)); add_child(x.k); x.k.warna_dua(Color(.10, .16, .30)); x.k.satu(false); x.k.position = Vector3(t[2].x, u.dunia.tinggi(t[2].x, t[2].z), t[2].z); x.y = x.k.position.y; x.h = atan2(d.z, -d.x); x.k.rotation.y = x.h; x.v = 9.0
		var b := AnimatableBody3D.new(); b.sync_to_physics = false; b.collision_layer = 4; b.collision_mask = 0; var s := CollisionShape3D.new(); s.shape = Kendaraan.kotak(j); s.position.y = s.shape.size.y / 2 + .1; b.add_child(s); x.k.add_child(b)
		var T: float = Kendaraan.TINGGI.get(j, 1.15); for i in 2:
			var m := MeshInstance3D.new(); var q := BoxMesh.new(); q.size = Vector3(.16, .11, .42) if j == "sedan" else Vector3(.10, .10, .10); var w := StandardMaterial3D.new(); w.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; w.albedo_color = Color(1, .10, .06) if i else Color(.12, .35, 1); q.material = w; m.mesh = q; m.position = Vector3(-.15 if j == "sedan" else -.92, T + .04 if j == "sedan" else 1.02, (.24 if i else -.24) if j == "sedan" else (.12 if i else -.12)); x.k.gantung.add_child(m); x.lampu.append(m)
		if j == "sedan": for s_ in [1, -1]: var l := Label3D.new(); l.text = "POLISI"; l.font_size = 64; l.pixel_size = .0036; l.modulate = Color(.95, .96, 1); l.outline_size = 0; l.position = Vector3(.0, .62, s_ * (float(Kendaraan.LEBAR[j]) + .012)); l.rotation.y = 0.0 if s_ > 0 else PI; l.double_sided = false; x.k.gantung.add_child(l)
		else: var o := _polisi(); x.k.gantung.add_child(o); o.rotation.y = PI / 2; o.setang(j, false, 0.0); o.helm.visible = true; x.k.set_meta("sopir", o)
		x.k.reset_physics_interpolation(); U.append(x); return
func _polisi() -> Orang: var o := Orang.buat("pemain", u.dunia.gabung, u.lalu.acak); o.warna(Color(.34, .28, .18), Color(.05, .05, .05), Orang.KULIT[1], Color(.13, .11, .08)); o.A.active = true; o.helm.set_instance_shader_parameter("w_dua", Color(.85, .86, .88)); return o
func _gerak(x: Unit, dt: float, P: Vector3, d: float) -> void:
	var p: Pemain = u.pemain; var A := x.k.position; var diam: bool = absf(p.laju) < 2.0 or p.motor == null; x.t -= dt
	if d > 240.0: var L: Array = u.lalu.titik2.sekitar(P, 170.0).filter(func(t): return t[2].distance_to(P) > 100.0); if L.size(): var t: Array = L[randi() % L.size()]; x.k.position = Vector3(t[2].x, u.dunia.tinggi(t[2].x, t[2].z), t[2].z); x.y = x.k.position.y; x.jalur.clear(); x.k.reset_physics_interpolation(); return
	if x.o: x.v = 0; x.k.rem(1.0); return
	var ke := P; var lurus := d < 42.0 and _jelas(A, P)
	if not lurus:
		if x.t <= 0 or x.jalur.is_empty(): x.t = 1.4; x.jalur = u.cerita.jalur_ke(Vector2(A.x, A.z), Vector2(P.x, P.z)); x.i = 1
		while x.i < x.jalur.size() - 1 and x.jalur[x.i].distance_to(Vector2(A.x, A.z)) < 5.5: x.i += 1
		if x.i < x.jalur.size(): ke = Vector3(x.jalur[x.i].x, 0, x.jalur[x.i].y)
	var g := ke - A; var mau := atan2(-g.z, g.x); var beda := wrapf(mau - x.h, -PI, PI); var maks := (14.0 + bintang * 1.6) * lerpf(1.0, .30, clampf(absf(beda) / 1.0, 0, 1))
	if lurus and diam: maks = minf(maks, sqrt(maxf(0, 9.0 * (d - 6.0))))
	elif lurus: maks = minf(maks, absf(p.laju) + maxf(2.0, d * .5))
	x.v = move_toward(x.v, maks, dt * (10.0 if maks < x.v else 5.0)); x.h += clampf(beda * 3.0, -2.0, 2.0) * dt * clampf(x.v / 3.0, 0, 1); var f := Vector3(cos(x.h), 0, -sin(x.h)); var B := A + f * x.v * dt
	x.macet = x.macet + dt if x.v < 1.0 and d > 14.0 else 0.0
	var hit := get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(A + Vector3(0, .8, 0), A + Vector3(0, .8, 0) + f * (Kendaraan.PANJANG[x.k.jenis] + .8), 2)); if hit and lurus: x.v = minf(x.v, 1.5); x.macet += dt * 2
	if x.macet > 3.0: x.macet = 0; var c: Vector2 = u.cerita.jaring.get_point_position(u.cerita.jaring.get_closest_point(Vector2(A.x, A.z))); B = Vector3(c.x, A.y, c.y); x.jalur.clear()
	x.y = lerpf(x.y, u.dunia.tinggi_di(B.x, B.z, x.y + .5), minf(1, dt * 10)); x.k.position = Vector3(B.x, x.y, B.z); x.k.rotation.y = x.h; x.k.gelinding(x.v * dt, clampf(beda, -.5, .5)); x.k.ayun(dt, 0, clampf(beda * x.v, -5, 5), x.v); x.k.rem(1.0 if maks < x.v else 0.0)
	if x.v < 1.2 and d < 15.0 and diam: x.turun += dt
	else: x.turun = 0
	if x.turun > .5: x.turun = 0; x.o = _polisi(); add_child(x.o); x.o.global_position = A + f.cross(Vector3.UP) * -1.5; x.o.helm.visible = false; if x.k.has_meta("sopir"): x.k.get_meta("sopir").visible = false
var letus := 0
func _petugas(x: Unit, dt: float, P: Vector3) -> bool:   # berlari ke pemain; true = sudah memegang
	var o := x.o; var g := P - o.global_position; var tg := absf(g.y); g.y = 0; var j := g.length(); var p: Pemain = u.pemain; var butuh := 1.35 if p.motor == null else (1.5 if p.motor.dua else float(Kendaraan.LEBAR[p.motor.jenis]) + 1.3)
	if j > 34.0 or (p.motor and absf(p.laju) > 5.0):
		o.queue_free(); x.o = null; if x.k.has_meta("sopir"): x.k.get_meta("sopir").visible = true
		return false
	x.tembak -= dt; var lihat_: bool = bintang >= 3 and j < 26.0 and j > butuh + 1.2 and _jelas(o.global_position, P); o.luwes.active = j < 30.0; o.luwes.bidik = move_toward(o.luwes.bidik, 1.0 if lihat_ else 0.0, dt * 6)
	if lihat_ and not o.has_meta("pistol"): var s := Kelahi.benda("pistol"); o.akar.add_child(s); s.position = Luwes.LARAS[0]; o.set_meta("pistol", s)
	if o.has_meta("pistol"): o.get_meta("pistol").visible = o.luwes.bidik > .5
	if lihat_ and x.tembak <= 0 and o.luwes.bidik > .9:   # tiga bintang ke atas: polisi menembak
		x.tembak = randf_range(1.3, 2.2); letus += 1; var a := o.global_position + Vector3(0, 1.4, 0) + g / j * .6; var kena_ := randf() < clampf(.62 - j * .014 - absf(p.laju) * .05, .10, .6); var b := P + Vector3(0, 1.1, 0) + (Vector3.ZERO if kena_ else Vector3(randf_range(-1, 1), randf_range(-.2, .9), randf_range(-1, 1)).normalized() * .9); u.kelahi.letusan(a, b); if kena_: u.kelahi.kena(9.0 if p.motor == null or p.motor.dua else 4.0, a)
	if lihat_ and (x.tembak < .8 or (j < 9.0 and u.kelahi.api())): o.rotation.y = lerp_angle(o.rotation.y, atan2(g.x, g.z), 1 - exp(-dt * 9)); o.main_("Diam", 1.0, .2); return false
	o.rotation.y = lerp_angle(o.rotation.y, atan2(g.x, g.z), 1 - exp(-dt * 9)); if j <= butuh and tg < 2.0: o.main_("Diam", 1.0, .2); return absf(p.laju) < (6.0 if p.motor == null else 1.6)
	var a := g.normalized(); var q := o.global_position + a * 4.7 * dt; if get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(o.global_position + Vector3(0, .9, 0), q + Vector3(0, .9, 0) + a * .35, 2)): q = o.global_position + a.rotated(Vector3.UP, 1.3) * 4.0 * dt
	q.y = u.dunia.tinggi_di(q.x, q.z, o.global_position.y + .5); o.global_position = q; o.lari(4.7); return false
func tertangkap() -> void:
	if _sidang: return
	_sidang = true; var b := bintang; await u.gelapkan(); u.tarikan.batal("Order batal."); u.takdir.tambah("tangkap"); var denda := mini(int(u.cerita.V.uang * .5), 20000 * b); var t: Array = u.dunia.D.tempat.polsek.titik.lepas; var p: Pemain = u.pemain; var bekas := p.motor; if bekas == null: for k in u.parkir: if k.has_meta("curian") and k.global_position.distance_to(p.global_position) < 40: bekas = k
	u.cerita._taruh(Vector3(t[0], t[1], t[2]), t[3])
	if bekas and is_instance_valid(bekas) and bekas.has_meta("curian"):   # kendaraan curian disita
		u.parkir.erase(bekas); u.dekat = null; bekas.queue_free()
	var sita: bool = u.cerita.V.senjata.size() > 0; u.kelahi.disita(); bersihkan(); u.cerita.bayar(denda); u.cerita.ubah("jahat", -4.0 * b); u.nasib.maju(2.0 + b, "sel"); if u.cerita.aktif and u.cerita.motor: u.cerita._motor_di(Vector3(t[0], t[1], t[2]) + Vector3(2.4, 0, 0), t[3])
	u.pesan("Tertangkap. Denda %s, ditahan %d jam.%s" % [Layan.rp(denda), 2 + b, " Senjatamu disita." if sita else ""], 7); _sidang = false; await u.terangkan()
