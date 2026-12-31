class_name Laut extends Node3D
## Laut dari Anyer sampai Merak: perahu nelayan dan speedboat sewaan, memancing, kendaraan yang nyemplung. Berenangnya di Pemain.
const AIR := -1.5
## [laju tertinggi m/s, tarikan, belok, kursi [x, tinggi lantai], ongkos sewa sehari, jarak kamera, suara, nada]
const SIFAT := {"nelayan": [9.5, 1.9, .55, [-1.05, .10], 35000, 9.5, "mesin_diesel", 1.25], "cepat": [23.0, 5.2, .80, [-.55, .06], 120000, 8.0, "mesin_mobil", 1.2]}
const NAMA := {"nelayan": "Perahu nelayan", "cepat": "Speedboat"}
## pangkalan: [nama, tempat berdiri nelayan, arah hadap (radian, 0 = ke +z), letak tiap perahu [x, z, arah]]
const PANGKAL := {
	"anyer": ["Nelayan Karang Senja", Vector2(-6494.0, 2637.4), -1.66, [["nelayan", -6531.0, 2640.0, 3.05], ["cepat", -6532.0, 2628.0, 3.05]]],
	"merak": ["Nelayan Merak", Vector2(-1765.5, -2346.0), -1.57, [["nelayan", -1784.0, -2349.0, 3.05], ["cepat", -1783.0, -2340.0, 3.05]]],
	"karang": ["Nelayan Karang", Vector2(-6136.6, 1657.4), 3.14, [["nelayan", -6146.0, 1643.0, 1.62], ["cepat", -6154.0, 1640.0, 1.62]]]}
const IKAN := [["Kembung", 9000, 22000], ["Tongkol", 18000, 42000], ["Kerapu", 45000, 90000], ["Kakap merah", 60000, 130000]]
class Kapal:
	var j := ""; var g: Node3D; var m: MeshInstance3D; var laju := 0.0; var belok := 0.0; var arah := 0.0; var asal := Vector3.ZERO; var sewa := -99.0; var goyang := 0.0; var angguk := 0.0; var id := ""
var u: Node; var K: Array[Kapal] = []; var di: Kapal; var O := {}; var _t := 0.0; var _jam := 0.0; var bunyi: AudioStreamPlayer; var buih: CPUParticles3D; var pancing := 0.0; var _gigit := 0.0; var acak := RandomNumberGenerator.new(); var _darat := []; var laci: Laci
func siap(ut: Node) -> void:
	u = ut; acak.randomize()
	var S_ := []; for id in PANGKAL: for a in PANGKAL[id][3]: S_.append([id, a])
	for z in S_:
		var id: String = z[0]; var a: Array = z[1]
		var k := Kapal.new(); k.id = id; k.j = a[0]; k.g = Node3D.new(); add_child(k.g); k.asal = Vector3(a[1], a[3], a[2]); k.arah = a[3]; k.goyang = acak.randf() * 9.0; k.m = MeshInstance3D.new(); k.m.mesh = load("res://aset/gabung/perahu_perahu_%s.res" % k.j); k.m.material_override = u.dunia.gabung; k.m.visibility_range_end = 420.0; k.g.add_child(k.m); K.append(k)
		k.m.set_instance_shader_parameter("w_utama", Color(.80, .82, .80) if k.j == "nelayan" else Color(.84, .86, .88)); k.m.set_instance_shader_parameter("w_dua", {"anyer": Color(.70, .12, .04), "merak": Color(.03, .18, .50), "karang": Color(.04, .36, .24)}[id]); k.g.position = Vector3(a[1], AIR, a[2]); k.g.rotation.y = a[3]
	bunyi = AudioStreamPlayer.new(); bunyi.volume_db = -80; add_child(bunyi); buih = CPUParticles3D.new(); buih.emitting = false; buih.amount = 150; buih.lifetime = 2.6; buih.local_coords = false; buih.direction = Vector3.BACK; buih.spread = 180; buih.flatness = 1.0; buih.gravity = Vector3.ZERO; buih.initial_velocity_min = .2; buih.initial_velocity_max = .9; buih.scale_amount_min = 1.0; buih.scale_amount_max = 2.1
	var q := PlaneMesh.new(); q.size = Vector2(1.1, 1.1); var b := StandardMaterial3D.new(); b.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; b.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; b.vertex_color_use_as_albedo = true; var gr := GradientTexture2D.new(); gr.fill = GradientTexture2D.FILL_RADIAL; gr.fill_from = Vector2(.5, .5); gr.fill_to = Vector2(1, .5); var gg := Gradient.new(); gg.set_color(0, Color(1, 1, 1, .55)); gg.set_color(1, Color(1, 1, 1, 0)); gr.gradient = gg; b.albedo_texture = gr; q.material = b; buih.mesh = q
	var lk := Curve.new(); lk.add_point(Vector2(0, .4)); lk.add_point(Vector2(1, 1.0)); buih.scale_amount_curve = lk; var w := Gradient.new(); w.set_color(0, Color(1, 1, 1, .8)); w.set_color(1, Color(1, 1, 1, 0)); buih.color_ramp = w; buih.emission_shape = CPUParticles3D.EMISSION_SHAPE_BOX; buih.emission_box_extents = Vector3(.6, .0, .7); add_child(buih)
func dalam(x: float, z: float) -> bool: return u.dunia.laut_di(x, z) > 0.0
func sewa_(k: Kapal) -> bool: return u.nasib.total() - k.sewa < 24.0 and u.nasib.total() >= k.sewa - .01
func tempat() -> Array: return PANGKAL.values().map(func(a): return ["PR", a[1], a[0], Color(.04, .40, .52)])
func _process(dt: float) -> void:
	if u == null or u.kontrol == null: return
	_jam += dt; var P: Vector3 = u.pemain.global_position
	for k in K:
		if k.g.position.distance_squared_to(P) > 250000.0: continue
		var ombak: float = .7 + 1.5 * u.cuaca.hujan; var y := AIR + sin(_jam * 1.1 + k.goyang) * .06 * ombak; k.angguk = lerpf(k.angguk, clampf(k.laju / float(SIFAT[k.j][0]), 0, 1) * (.13 if k.j == "cepat" else .05), 1 - exp(-dt * 2.0)); k.g.position.y = y + k.angguk * .8
		k.m.rotation = Vector3(sin(_jam * .83 + k.goyang * 2.0) * .035 * ombak + k.belok * clampf(k.laju / 12.0, 0, 1) * (.26 if k.j == "cepat" else .05), 0, k.angguk + sin(_jam * 1.27 + k.goyang) * .022 * ombak)
	var v := absf(di.laju) if di else 0.0; bunyi.volume_db = linear_to_db(maxf(.0001, lerpf(db_to_linear(bunyi.volume_db), (.16 + .30 * u.pemain.gas) if di else 0.0, minf(1, dt * 6))))
	if di: bunyi.pitch_scale = lerpf(bunyi.pitch_scale, float(SIFAT[di.j][7]) * (.62 + v / float(SIFAT[di.j][0]) * .75 + u.pemain.gas * .15), minf(1, dt * 5)); buih.global_position = di.g.position + di.g.basis.x * -3.6; buih.global_position.y = AIR + .05
	elif bunyi.playing and bunyi.volume_db < -60: bunyi.stop()
	buih.emitting = di != null and v > 2.0 or u.pemain.berenang and u.pemain.laju > .8; if di == null: buih.global_position = Vector3(P.x, AIR + .04, P.z)
	_t -= dt; if _t <= 0: _t = .5; _urus(P)
func _urus(P: Vector3) -> void:
	var p: Pemain = u.pemain
	for id in PANGKAL:   # nelayan penjaga pangkalan
		var a: Array = PANGKAL[id]; var d: float = a[1].distance_to(Vector2(P.x, P.z))
		if d < 70.0 and not O.has(id): var r := RandomNumberGenerator.new(); r.seed = hash(id); var o := Orang.buat(Orang.warga(["bapak", "rp_pria1", "rp_pria2"][r.randi() % 3], str(id)), u.dunia.gabung, r); add_child(o); O[id] = o; o.position = Vector3(a[1].x, u.dunia.tinggi_di(a[1].x, a[1].y, 1.0), a[1].y); o.rotation.y = a[2]; o.A.active = true; o.luwes.active = true; o.main_("Pinggang" if o.A.has_animation("Pinggang") else "Diam"); o.reset_physics_interpolation()
		elif d > 90.0 and O.has(id): O[id].queue_free(); O.erase(id)
	for k in K: if k != di and k.g.position.distance_to(P) > 380.0 and Vector2(k.asal.x - k.g.position.x, k.asal.z - k.g.position.z).length() > 3.0: k.g.position = Vector3(k.asal.x, AIR, k.asal.z); k.arah = k.asal.y; k.g.rotation.y = k.arah; k.laju = 0; k.sewa = -99.0
	if p.urusan == "" and not p.berenang and not p.udara and u.dunia.laut_di(P.x, P.z) < -5.0: _darat = [P, p.arah]
func _physics_process(dt: float) -> void:
	if u == null or u.kontrol == null: return
	var p: Pemain = u.pemain; if p.motor and p.urusan == "" and p.global_position.y < AIR - .35 and dalam(p.global_position.x, p.global_position.z): _nyemplung()
	for k in K:
		if k == di or absf(k.laju) < .02: continue
		k.laju = move_toward(k.laju, 0, dt * 1.5); var q: Vector3 = k.g.position + k.g.basis.x * k.laju * dt
		if muat(k, q, k.arah): k.g.position = q
		else: k.laju = 0
## kendaraan masuk laut: pengemudinya berenang, kendaraannya tenggelam
func _nyemplung() -> void:
	var p: Pemain = u.pemain; var m := p.motor; var P := p.global_position; u._bunyi("cebur", .9); var o := p.orang; o.get_parent().remove_child(o); p.add_child(o); p.terlempar(); p.urusan = ""; p.orang.helm.visible = false; p.orang.rotation = Vector3(0, p.hadap, 0); p.orang.T.active = true; p.berenang = true; p.ganti_mode.emit(); u.tarikan.batal("Kendaraannya tenggelam. Order batal.")
	var sayang: bool = m.has_meta("cerita") or u.bengkel.punya(m)
	if sayang and _darat.size():
		m.global_position = _darat[0]; m.rotation.y = _darat[1]; m.reset_physics_interpolation()
		if not m.has_meta("cerita"): m.rusak = 100.0
		u.pesan("Kendaraanmu ditarik warga ke darat. %s" % ("Mesinnya kemasukan air, harus diservis." if not m.has_meta("cerita") else "Untung masih hidup."), 6); return
	u.parkir.erase(m); if u.dekat == m: u.dekat = null
	m.keras(false); var tw := create_tween(); tw.tween_property(m, "position:y", -5.0, 3.0); tw.parallel().tween_property(m.miring, "rotation:z", -.5, 2.0); tw.tween_callback(m.queue_free); u.pesan("Kendaraannya tenggelam. Berenang ke darat!", 5)
# ---- mengemudi ----
func muat(k: Kapal, P: Vector3, h: float) -> bool:
	var f := Vector3(cos(h), 0, -sin(h)); var s := Vector3(f.z, 0, -f.x); var L := 3.4 if k.j == "nelayan" else 2.8; var w := 1.6 if k.j == "nelayan" else .9
	for a in [f * L, -f * L, s * w, s * -w]: var q: Vector3 = P + a; var n: Vector2 = u.dunia.laut_(q.x, q.z); if n.x < 1.0 or n.y < 24.0 or u.dunia.tinggi_di(q.x, q.z, .2) > -1.9: return false
	var W: PhysicsDirectSpaceState3D = get_world_3d().direct_space_state; return W.intersect_ray(PhysicsRayQueryParameters3D.create(P - f * L + Vector3(0, .8, 0), P + f * (L + .3) + Vector3(0, .8, 0), 2)).is_empty()
func kemudi(dt: float) -> void:   # dipanggil Pemain tiap langkah fisika
	var p: Pemain = u.pemain; var k := di; var sf: Array = SIFAT[k.j]; var lama := k.laju
	if pancing > 0 or _gigit > 0: p.gas = 0; _mancing(dt)
	if p.gas > 0: k.laju += p.gas * float(sf[1]) * (1.0 - clampf(k.laju / float(sf[0]), 0, 1) ** 1.7) * dt
	if p.rem_ > 0: k.laju = move_toward(k.laju, -2.6, float(sf[1]) * (1.3 if k.laju > 0 else .6) * dt)
	k.laju = move_toward(k.laju, 0, (.10 + k.laju * k.laju * .006 + (.7 if p.gas <= 0 else 0.0)) * dt); k.belok = lerpf(k.belok, clampf(p.masukan.x, -1, 1), 1 - exp(-dt * 2.6)); var h := k.arah - k.belok * float(sf[2]) * clampf(absf(k.laju) / 4.0, 0, 1) * signf(k.laju) * lerpf(1.25, .75, clampf(k.laju / 20.0, 0, 1)) * dt
	var f := Vector3(cos(h), 0, -sin(h)); var q: Vector3 = k.g.position + f * k.laju * dt
	if muat(k, q, h): k.g.position = q; k.arah = h
	elif muat(k, q, k.arah): k.g.position = q
	else:
		if absf(k.laju) > 3.0: p.guncang = minf(1, absf(k.laju) / 10.0); u._bunyi("benturan", .5)
		k.laju *= -.25; var ld: Vector2 = u.dunia.laut_(q.x, q.z); if ld.y < 60.0: u.pesan("Ombak di luar terlalu besar. Putar balik.", 3)
	k.g.rotation.y = k.arah; p.laju = k.laju; p.arah = k.arah; p.hadap = k.arah + PI / 2; _dudukkan(clampf((k.laju - lama) / dt, -6, 6))
func _dudukkan(mj := 0.0) -> void:
	var p: Pemain = u.pemain; var k := di; var s: Array = SIFAT[k.j][3]; p.global_position = k.g.position; p.y = k.g.position.y; var B: Basis = k.g.basis * k.m.basis; p.orang.transform = Transform3D(B * Basis(Vector3.UP, PI / 2), B * Vector3(s[0], s[1] - .30, 0)); p.orang.mode("Setir_mobil"); p.orang.di("Setir_mobil", clampf(1.0 + k.belok * .8, 0, 2))
	p.orang.akar.rotation = Vector3.ZERO; var l := p.orang.luwes; l.tapak = 0; l.turun = 0; l.pegang = true; l.condong = Vector2(clampf(-mj * .02, -.08, .08), 0); l.tengok = Vector2(-k.belok * .4, 0)
func naiki(k: Kapal) -> void:
	var p: Pemain = u.pemain; di = k; p.berenang = false; p.urusan = "perahu"; p.udara = false; p.jatuh = 0; p.dorong = 0; p.gas = 0; p.rem_ = 0; p.bentuk.disabled = true; p.orang.T.active = true; bunyi.stream = u.S[SIFAT[k.j][6]].stream; bunyi.play(); _dudukkan(); p.reset_physics_interpolation(); p.ganti_mode.emit(); u.yaw = k.arah - PI / 2; u.pesan("%s. %s" % [NAMA[k.j], "Berhenti di tengah laut kalau mau mancing." if k.j == "nelayan" else "Pegangan, ini kencang."], 4)
func turun(paksa := false) -> void:
	if di == null: return
	if absf(di.laju) > 3.0 and not paksa: u.pesan("Pelan dulu baru turun.", 2); return
	var k := di; var P := k.g.position; var ke = null; pancing = 0; _gigit = 0
	for r: float in [3.0, 4.5, 6.0, 7.5]:
		for i in 16:
			var a := i * TAU / 16; var q := P + Vector3(cos(a), 0, sin(a)) * r; var y: float = u.dunia.tinggi_di(q.x, q.z, .8); if y < -2.4 or y > 1.0 or not u.dunia.darat_boleh(Vector2(q.x, q.z)): continue
			if ke == null and not _padat(Vector3(q.x, y, q.z)): ke = Vector3(q.x, y, q.z)
		if ke != null: break
	_lepas(); var p: Pemain = u.pemain; if ke != null: p.taruh(ke, atan2(-(ke.z - P.z), ke.x - P.x)); return
	var s := Vector3(-sin(k.arah), 0, -cos(k.arah)) * 2.9; p.taruh(P + s, k.arah); p.berenang = true; p.y = AIR - 1.3; p.global_position.y = p.y; u._bunyi("cebur", .5); p.ganti_mode.emit()
func _padat(q: Vector3) -> bool: var s := PhysicsShapeQueryParameters3D.new(); var c := CapsuleShape3D.new(); c.radius = .3; c.height = 1.6; s.shape = c; s.collision_mask = 2 | 4; s.transform.origin = q + Vector3(0, .97, 0); return not get_world_3d().direct_space_state.intersect_shape(s, 1).is_empty()
func _lepas() -> void:
	var p: Pemain = u.pemain; di = null; p.urusan = ""; p.gas = 0; p.rem_ = 0; p.laju = 0; p.bentuk.disabled = false; p.orang.transform = Transform3D(Basis(Vector3.UP, p.hadap), Vector3.ZERO); p.orang.luwes.pegang = false; p.orang.luwes.condong = Vector2.ZERO; p.orang.mode("kaki", 0.0); p.orang.langkah(0); p.ganti_mode.emit()
# ---- tombol ----
func aksi() -> Array:   # di darat atau sedang berenang
	var P: Vector3 = u.pemain.global_position
	for id in O: if O[id].position.distance_to(P) < 2.6: return ["Nelayan", menu.bind(id)]
	var d := 5.2; var k: Kapal = null; for x in K: var j := Vector2(x.g.position.x - P.x, x.g.position.z - P.z).length(); if j < d: d = j; k = x
	return ["Naik perahu", _coba.bind(k)] if k and P.y < 1.0 else []
func aksi_perahu() -> Array:
	if _gigit > 0: return ["Tarik!", _tarik]
	return ["Mancing", mulai_mancing] if di and pancing <= 0 and absf(di.laju) < .8 and u.dunia.laut_di(di.g.position.x, di.g.position.z) > 25.0 else []
func _coba(k: Kapal) -> void:
	if sewa_(k): naiki(k); return
	var h: int = SIFAT[k.j][4]; u.pilihan(NAMA[k.j], "Perahu ini disewakan %s sehari.\n%s" % [Layan.rp(h), u.niaga.uangmu()], [["Sewa  " + Layan.rp(h), sewa.bind(k)], ["Bawa kabur", _curi.bind(k)], ["Tidak jadi", func(): pass]])
func sewa(k: Kapal, langsung := true) -> bool:
	if not u.niaga.bayar(SIFAT[k.j][4]): return false
	k.sewa = u.nasib.total(); if langsung: naiki(k)
	return true
func _curi(k: Kapal) -> void: k.sewa = u.nasib.total(); naiki(k); u.hukum.salah(6, 5, k.g.position, 1, true, "Nelayannya teriak maling!")
func menu(id: String) -> void:
	var V: Dictionary = u.cerita.V; var L := []; for k in K: if k.id == id: L.append([NAMA[k.j] + "   " + ("sudah disewa" if sewa_(k) else Layan.rp(SIFAT[k.j][4])), _dari_menu.bind(k)])
	if int(V.get("ikan", 0)) > 0: L.push_front(["Jual ikan   +" + Layan.rp(int(V.ikan)), jual])
	L.append(["Tidak jadi", func(): pass]); u.pilihan(PANGKAL[id][0], "\"Mau melaut? Sehari penuh, asal pulang.\"\n" + u.niaga.uangmu(), L)
func _dari_menu(k: Kapal) -> void:
	if not sewa_(k) and not sewa(k, false): return
	if Vector2(k.g.position.x - k.asal.x, k.g.position.z - k.asal.z).length() > 60.0: k.g.position = Vector3(k.asal.x, AIR, k.asal.z); k.arah = k.asal.y; k.g.rotation.y = k.arah
	await u.gelapkan(); naiki(k); await u.terangkan()
func jual() -> void: var n := int(u.cerita.V.ikan); u.niaga.tulis("ikan", 0); u.cerita.ubah("uang", n); u._bunyi("klik"); u.pesan("Ikannya laku %s." % Layan.rp(n), 4)
# ---- memancing ----
func mulai_mancing() -> void: pancing = acak.randf_range(3.0, 8.5); u.pesan("Kail dilempar. Tunggu sampai disambar.", 4)
func _mancing(dt: float) -> void:
	if _gigit > 0:
		_gigit -= dt; if _gigit <= 0: u.pesan("Lepas. Umpannya habis dimakan.", 3)
		return
	pancing -= dt; if pancing <= 0: _gigit = 1.8; pancing = 0; u._bunyi("cebur", .5); u.pesan("Disambar! Tarik!", 2)
func _tarik() -> void:
	if _gigit <= 0: return
	_gigit = 0; var x := acak.randf(); var a: Array = IKAN[0 if x < .45 else 1 if x < .78 else 2 if x < .93 else 3]; var n := int(acak.randf_range(a[1], a[2]) / 1000.0) * 1000; u.niaga.tulis("ikan", int(u.cerita.V.get("ikan", 0)) + n); u.nasib.tenaga = maxf(4, u.nasib.tenaga - .6); u.pesan("Dapat %s, kira-kira %s. Jual ke nelayan di pangkalan." % [a[0].to_lower(), Layan.rp(n)], 5)
