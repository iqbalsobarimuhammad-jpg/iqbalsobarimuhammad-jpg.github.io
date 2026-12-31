class_name Cuaca extends Node3D
## Cuaca: cerah, berawan, mendung, gerimis, hujan, badai. Bergeser sendiri menurut jam permainan, dan ikut dirasakan jalan, orang, dan badan pemain.
## [tebal awan, deras hujan, lama paling sebentar, paling lama (jam permainan), nama]
const ISI := {"cerah": [0.0, 0.0, 3.0, 8.0, "Cerah"], "berawan": [.38, 0.0, 1.5, 4.0, "Berawan"], "mendung": [.86, 0.0, .6, 1.6, "Mendung"], "gerimis": [.80, .30, .6, 1.6, "Gerimis"], "hujan": [.96, .72, .8, 2.0, "Hujan"], "badai": [1.0, 1.0, .5, 1.2, "Hujan badai"]}
const LANJUT := {"cerah": [["berawan", 1.0]], "berawan": [["cerah", .48], ["mendung", .52]], "mendung": [["hujan", .50], ["gerimis", .30], ["berawan", .20]], "gerimis": [["hujan", .30], ["berawan", .70]], "hujan": [["badai", .30], ["gerimis", .45], ["mendung", .25]], "badai": [["hujan", 1.0]]}
const TETES := [700, 1600, 3000, 380]
var u: Node; var jenis := "cerah"; var sampai := 6.0; var awan := 0.0; var hujan := 0.0; var basah := 0.0; var kilat := 0.0; var beku := false; var kuyup := 0.0; var teduh := 0.0; var acak := RandomNumberGenerator.new()
var rintik: MeshInstance3D; var percik: MultiMeshInstance3D; var _b: ShaderMaterial; var _bp: ShaderMaterial; var _geser := Vector3.ZERO; var _kam := Vector3.ZERO; var _vk := Vector3.ZERO; var _jam := 0.0; var _i := 0; var _kedip := 9.0; var _guntur := []; var _dulu := -1.0; var _angin := Vector3.ZERO; var payung_: Node3D; var _ingat := false; var bunyi: AudioStreamPlayer; var guruh: AudioStreamPlayer
func siap(ut: Node) -> void:
	u = ut; acak.randomize(); beku = u.nasib.beku; sampai = u.nasib.total() + 5.0; _b = ShaderMaterial.new(); _b.shader = load("res://aset/shader/rintik.gdshader"); _b.render_priority = 4; rintik = MeshInstance3D.new(); rintik.material_override = _b; rintik.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; rintik.custom_aabb = AABB(Vector3.ONE * -9000, Vector3.ONE * 18000); rintik.visible = false; add_child(rintik)
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_custom_data = true; var q := PlaneMesh.new(); q.size = Vector2(.20, .20); mm.mesh = q; mm.instance_count = 90; for i in 90: mm.set_instance_transform(i, Transform3D(Basis.IDENTITY, Vector3(0, -900, 0)))
	percik = MultiMeshInstance3D.new(); percik.multimesh = mm; _bp = ShaderMaterial.new(); _bp.shader = load("res://aset/shader/percik.gdshader"); percik.material_override = _bp; percik.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; percik.custom_aabb = AABB(Vector3.ONE * -9000, Vector3.ONE * 18000); percik.visible = false; add_child(percik)
	bunyi = AudioStreamPlayer.new(); var w: AudioStreamWAV = load("res://aset/suara/hujan.wav").duplicate(); w.loop_mode = AudioStreamWAV.LOOP_FORWARD; w.loop_end = int(w.get_length() * w.mix_rate); bunyi.stream = w; bunyi.volume_db = -80; add_child(bunyi); guruh = AudioStreamPlayer.new(); guruh.stream = load("res://aset/suara/guntur.wav"); guruh.max_polyphony = 2; add_child(guruh); atur(u.mutu)
func atur(mutu: int) -> void:   # banyak tetes menurut setelan grafis
	var n: int = TETES[clampi(mutu, -1, 2)]; var V := PackedVector3Array(); var U := PackedVector2Array(); var I := PackedInt32Array(); var a := RandomNumberGenerator.new(); a.seed = 3
	for i in n:
		var p := Vector3(a.randf(), a.randf(), a.randf()); for s in [Vector2(0, 0), Vector2(1, 0), Vector2(1, 1), Vector2(0, 1)]: V.append(p); U.append(s)
		for k in [0, 1, 2, 0, 2, 3]: I.append(i * 4 + k)
	var A := []; A.resize(Mesh.ARRAY_MAX); A[Mesh.ARRAY_VERTEX] = V; A[Mesh.ARRAY_TEX_UV] = U; A[Mesh.ARRAY_INDEX] = I; var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, A, [], {}, 0); rintik.mesh = m
func data() -> Dictionary: return {"j": jenis, "sampai": sampai, "basah": basah}
func pasang(d) -> void:
	if not d is Dictionary: d = {"j": "cerah", "sampai": u.nasib.total() + 5.0}
	paksa(d.get("j", "cerah") if ISI.has(d.get("j", "")) else "cerah", float(d.get("sampai", 0.0)) - u.nasib.total()); basah = maxf(basah, float(d.get("basah", 0.0)))
## langsung jadi cuaca ini, selama n jam
func paksa(j: String, n := -1.0) -> void: jenis = j; sampai = u.nasib.total() + (n if n > 0 else acak.randf_range(ISI[j][2], ISI[j][3])); awan = ISI[j][0]; hujan = ISI[j][1]; basah = 1.0 if hujan > .1 else 0.0; kuyup = 0; _dulu = -1; _terap(true)
func ganti(j: String) -> void:
	var dulu := jenis; jenis = j; sampai = maxf(sampai, u.nasib.total() - .5) + acak.randf_range(ISI[j][2], ISI[j][3])
	if u.berhenti() or u.kontrol.waktu_pesan > 1.5: return
	if j == "mendung" and dulu == "berawan": u.pesan("Langit gelap. Sebentar lagi hujan.", 4)
	elif ISI[dulu][1] > 0 and ISI[j][1] == 0: u.pesan("Hujan reda. Aspal masih licin.", 4)
	elif j == "badai": u.pesan("Hujan badai. Pelan-pelan, jalanan licin sekali.", 5)
	elif ISI[dulu][1] == 0 and ISI[j][1] > 0: u.pesan("Hujan turun. Jalanan mulai licin.", 4)
## daya cengkeram ban: 1 kering, turun saat aspal basah
func cengkeram() -> float: return 1.0 - .30 * basah - .08 * hujan
func ramalan() -> String:
	var n := maxf(0, sampai - u.nasib.total()); var t: String = ISI[jenis][4]
	return t + ("" if ISI[jenis][1] == 0 else (", sebentar lagi berubah" if n < .5 else ", kira-kira %d jam lagi" % roundi(maxf(1, n))))
## di luar ruangan dan tidak di dalam mobil
func kehujanan() -> bool: var p: Pemain = u.pemain; return hujan > .15 and u.ruang < .5 and not (p.motor != null and not p.motor.dua) and not u.angkutan.di_atas()
func _process(dt: float) -> void:
	if u == null or u.kontrol == null: return
	_jam += dt; if not beku and not u.berhenti() and u.nasib.total() >= sampai: var x := acak.randf(); for l in LANJUT[jenis]: x -= l[1]; if x <= 0: ganti(l[0]); break
	awan = move_toward(awan, ISI[jenis][0], dt * .055); hujan = move_toward(hujan, ISI[jenis][1] if awan > .7 or ISI[jenis][1] == 0 else 0.0, dt * .09); basah = move_toward(basah, 1.0, dt * hujan * .10) if hujan > .02 else move_toward(basah, 0.0, dt * .012)
	kilat = maxf(0, kilat - dt * 5.5); _terap(false); _gambar(dt); _bunyi(dt); _badan(dt)
	if jenis == "badai" and hujan > .8 and not u.berhenti():
		_kedip -= dt; if _kedip <= 0: _kedip = acak.randf_range(6, 19); kilat = 1.0; _guntur.append(acak.randf_range(.5, 2.6)); get_tree().create_timer(.16).timeout.connect(func(): kilat = maxf(kilat, .7))
	for i in range(_guntur.size() - 1, -1, -1): _guntur[i] -= dt; if _guntur[i] <= 0: _guntur.remove_at(i); guruh.volume_db = linear_to_db(acak.randf_range(.35, .75) * (1.0 - .55 * u.ruang)); guruh.pitch_scale = acak.randf_range(.8, 1.1); guruh.play()
func _terap(paksa_: bool) -> void:
	if paksa_ or absf(awan - _dulu) > .035 or (awan != _dulu and awan in [0.0, 1.0]): _dulu = awan; u.langit.set_shader_parameter("awan", awan); u.nasib.segar(true)
	RenderingServer.global_shader_parameter_set("basah", maxf(u.nasib.gelap_di(u.nasib.jam), basah)); RenderingServer.global_shader_parameter_set("hujan", hujan); u.env.tonemap_exposure = lerpf(.92, 1.15, u._g) * (1.0 + 1.9 * kilat * (1.0 - .7 * u.ruang))
func _gambar(dt: float) -> void:
	var ada: bool = hujan > .01 and teduh < .99; rintik.visible = ada; percik.visible = ada; teduh = move_toward(teduh, 1.0 if u._beratap else 0.0, dt * 4.0); if not ada: _kam = u.kamera.global_position; return
	var k: Vector3 = u.kamera.global_position; var v := (k - _kam) / maxf(dt, .001); _kam = k; _vk = _vk.lerp(v if v.length() < 60 else Vector3.ZERO, 1 - exp(-dt * 6)); _angin = _angin.lerp(Vector3(sin(_jam * .13), 0, cos(_jam * .09)) * (4.5 if jenis == "badai" else 1.4), dt * .5)
	var jatuh := Vector3(0, -10.5 - 2.5 * hujan, 0) + _angin; _geser += jatuh * dt; for i in 3: _geser[i] = fposmod(_geser[i], [24.0, 14.0, 24.0][i])
	_b.set_shader_parameter("geser", _geser); _b.set_shader_parameter("v", jatuh - _vk * .75); _b.set_shader_parameter("kuat", hujan * (1.0 - teduh)); _bp.set_shader_parameter("kini", _jam)
	var P: Vector3 = u.pemain.global_position; var h: Vector3 = -u.kamera.global_transform.basis.z; h.y = 0
	for n in int(hujan * dt * 260.0 + acak.randf()):
		var q := P + h * acak.randf_range(-3, 13) + Vector3(-h.z, 0, h.x) * acak.randf_range(-8, 8); q.y = u.dunia.tinggi_di(q.x, q.z, P.y + .3); if u.dunia.laut_di(q.x, q.z) > .5: q.y = maxf(q.y, -1.5)
		percik.multimesh.set_instance_transform(_i, Transform3D(Basis.IDENTITY, q)); percik.multimesh.set_instance_custom_data(_i, Color(_jam, 0, 0, 0)); _i = (_i + 1) % 90
func _bunyi(dt: float) -> void:
	if hujan > .01 and not bunyi.playing: bunyi.play()
	elif hujan <= .01 and bunyi.playing: bunyi.stop()
	var mobil: bool = u.pemain.motor != null and not u.pemain.motor.dua; bunyi.volume_db = linear_to_db(maxf(.0001, lerpf(db_to_linear(bunyi.volume_db), hujan * lerpf(.62, .20, maxf(u.ruang, .55 if mobil else 0.0)), minf(1, dt * 3)))); bunyi.pitch_scale = .84 + .16 * hujan
## hujan-hujanan tanpa payung atau jas hujan: kuyup, lalu masuk angin
func _badan(dt: float) -> void:
	var p: Pemain = u.pemain; var V: Dictionary = u.cerita.V; var luar := kehujanan(); var kaki: bool = p.motor == null and p.urusan == "" and not p.berenang; var buka: bool = luar and kaki and V.payung > 0 and not p.udara and p._lompat == "" and p.tinju == "" and not p.tangkis and u.kelahi.pakai == "" and not u.cerita.kunci()
	pakai_payung(p.orang, buka, dt)
	var lindung: bool = buka or p.motor != null and V.jas > 0; u.gaya.jas(luar and p.motor != null and V.jas > 0)
	if beku or u.berhenti(): return
	if luar and not lindung: kuyup = minf(1.6, kuyup + dt * hujan / 55.0)
	else: kuyup = maxf(0, kuyup - dt / (40.0 if not luar else 200.0))
	if kuyup >= 1.0: u.nasib.sehat = maxf(4, u.nasib.sehat - 7.0 * dt / Nasib.DETIK_PER_JAM); if not _ingat: _ingat = true; u.pesan("Badan kuyup. Bisa masuk angin. Berteduh, atau beli payung dan jas hujan di warung.", 6)
	elif kuyup < .2: _ingat = false
# ---------------------------------------------------------------- payung
static var _jp: ArrayMesh; static var _bahan := {}
static func jaring_payung() -> ArrayMesh:
	if _jp: return _jp
	var S := SurfaceTool.new(); S.begin(Mesh.PRIMITIVE_TRIANGLES); var N := 8
	var t := func(i: int, r: float) -> Vector3: var a := TAU * i / N + .2; return Vector3(cos(a) * .56 * r, .23 * (1.0 - r * r) - .02 * r, sin(a) * .56 * r)
	for i in N:
		for j in 4:
			var a := j / 4.0; var b := (j + 1) / 4.0; S.set_color(Color.WHITE if i % 2 == 0 else Color(.72, .72, .72)); var q := [t.call(i, a), t.call(i + 1, a), t.call(i + 1, b), t.call(i, b)]; for k in ([0, 1, 2, 0, 2, 3] if j else [0, 2, 3]): S.add_vertex(q[k])
	S.set_color(Color(.03, .03, .035)); for i in 5: for k in [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]: var a: float = TAU * (i + k[0]) / 5; S.add_vertex(Vector3(cos(a) * .007, .24 - .88 * k[1], sin(a) * .007))
	S.generate_normals(); _jp = S.commit(); return _jp
static func pasang_payung(o: Orang, w: Color) -> MeshInstance3D:
	var m := MeshInstance3D.new(); m.name = "payung"; m.mesh = jaring_payung(); if not _bahan.has(w): var b := StandardMaterial3D.new(); b.vertex_color_use_as_albedo = true; b.albedo_color = w; b.roughness = .55; b.cull_mode = BaseMaterial3D.CULL_DISABLED; _bahan[w] = b
	m.material_override = _bahan[w]; m.position = Vector3(-.13, 1.86, .16); m.rotation = Vector3(-.10, 0, -.06); m.visibility_range_end = 90.0; m.visible = false; o.akar.add_child(m); return m
func pakai_payung(o: Orang, buka: bool, dt: float) -> void:
	if payung_ == null or not is_instance_valid(payung_) or payung_.get_parent() != o.akar:
		if not buka: o.luwes.payung = 0.0; return
		payung_ = pasang_payung(o, Color(.10, .16, .42))
	o.luwes.payung = move_toward(o.luwes.payung, 1.0 if buka else 0.0, dt * 4.0); payung_.visible = o.luwes.payung > .5; payung_.scale = Vector3.ONE * smoothstep(.45, 1.0, o.luwes.payung)
