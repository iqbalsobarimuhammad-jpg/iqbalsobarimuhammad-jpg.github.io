class_name Orang extends Node3D
## Satu orang: rangka + gerakan, warna pakaian lewat parameter per orang.
const RAMBUT := [Color(.03, .025, .02), Color(.02, .02, .02), Color(.06, .04, .03)]
const BAJU := [Color(.75, .74, .70), Color(.08, .09, .12), Color(.55, .08, .07), Color(.12, .24, .42), Color(.30, .36, .20), Color(.72, .52, .16), Color(.42, .44, .47), Color(.10, .32, .30), Color(.60, .36, .30)]
const KERUDUNG := [Color(.62, .42, .40), Color(.20, .24, .30), Color(.78, .70, .58), Color(.45, .20, .26), Color(.12, .12, .13), Color(.38, .44, .34), Color(.85, .82, .78)]
const CELANA := [Color(.07, .10, .17), Color(.05, .05, .055), Color(.30, .26, .19), Color(.18, .19, .20)]
const KULIT := [Color(.86, .63, .47), Color(.74, .52, .37), Color(.70, .48, .34), Color(.92, .71, .56), Color(.80, .57, .42)]
var A: AnimationPlayer; var badan: MeshInstance3D; var helm: MeshInstance3D; var jenis := ""; var kini := ""; var luwes: Luwes; var akar: Node3D; var T: AnimationTree; var catat := {}; var _mode := ""; var hp: Node3D; var asli := false; var wajah: Wajah
const GANTI := {"rp_pemain": "pemain", "rp_pria1": "pria1", "rp_pria2": "pria2", "rp_wanita": "wanita2", "rp_pemain2": "pria2", "rp_pemain3": "wanita2"}   # kalau model hasil pindai tidak ada
const PINDAI := {"pria1": "rp_pria2", "pria2": "rp_pria1", "bapak": "rp_pria1", "wanita1": "rp_wanita", "wanita2": "rp_wanita"}
## orang di jalan memakai tubuh hasil pindai kalau ada (gerak Kerja dan Las hanya ada di model lama)
static func warga(j: String) -> String: return PINDAI[j] if PINDAI.has(j) and OrangAsli.ada(PINDAI[j]) else j
static var GERAK: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://aset/orang/gerak.json"))
static func buat(j: String, bahan: Material, acak: RandomNumberGenerator, pakai_helm := false) -> Orang:
	if j.begins_with("rp_") and not OrangAsli.ada(j): j = GANTI[j]
	var o := Orang.new(); o.jenis = j; o.asli = j.begins_with("rp_"); if o.asli and not GERAK.has(j): GERAK.merge(JSON.parse_string(FileAccess.get_file_as_string("res://aset/orang_rp/gerak.json")))
	var g: Node3D = load("res://aset/%s/%s.glb" % ["orang_rp" if o.asli else "orang", j]).instantiate(); o.add_child(g); o.akar = g; o.catat = GERAK[j]
	for m: MeshInstance3D in g.find_children("*", "MeshInstance3D", true, false):
		m.lod_bias = .7
		if o.asli and m.name == "badan": var x := OrangAsli.ambil(j); m.mesh = x[0]; m.material_override = x[1]; m.custom_aabb = AABB(Vector3(-1, -.2, -1), Vector3(2, 2.3, 2))
		else: m.mesh = load("res://aset/%s/%s_%s.res" % ["orang_rp" if o.asli else "gabung", j, m.name]); m.material_override = bahan
		if m.name == "helm": o.helm = m; m.visible = pakai_helm
		else: o.badan = m
	o.A = g.find_children("*", "AnimationPlayer", true, false)[0]; o.luwes = Luwes.new(); o.luwes.akar = g; g.find_children("*", "Skeleton3D", true, false)[0].add_child(o.luwes); o.luwes.active = false; var r := func(a: Array): return a[acak.randi() % a.size()]
	o.helm.set_instance_shader_parameter("w_dua", r.call([Color(.03, .03, .035), Color(.6, .05, .05), Color(.75, .75, .75), Color(.05, .30, .12), Color(.08, .14, .4)]))
	if o.asli:
		o.warna_asli(r.call(BAJU) if acak.randf() < .75 else Color(1, 1, 1, 0), r.call(CELANA) if acak.randf() < .5 else Color(1, 1, 1, 0)); var a := RandomNumberGenerator.new(); a.seed = hash([j, acak.state]); Rupa.warga(o, a)
		if a.randf() < .36: o.badan.set_instance_shader_parameter("motif", float([1, 2, 2, 3, 5][a.randi() % 5])); o.badan.set_instance_shader_parameter("w_dua", BAJU[a.randi() % BAJU.size()])
		Rambut.helm(o); return o
	var kr: bool = j.begins_with("wanita"); o.warna(r.call(BAJU), r.call(KERUDUNG) if kr else Color(.1, .1, .1), r.call(KULIT) if not kr else KULIT[[0, 3, 4][acak.randi() % 3]], r.call(CELANA)); return o
## alfa 0 = pakai warna asli kainnya
func warna_asli(b: Color, c: Color) -> void: badan.set_instance_shader_parameter("w_baju", b); badan.set_instance_shader_parameter("w_celana", c)
func warna(b: Color, d: Color, k: Color, c: Color) -> void:
	if asli: warna_asli(b, c); return
	badan.set_instance_shader_parameter("w_utama", b); badan.set_instance_shader_parameter("w_dua", d); badan.set_instance_shader_parameter("w_kulit", k); badan.set_instance_shader_parameter("w_celana", c)
## geseran supaya a tidak menembus b
static func sela(a: Vector3, b: Vector3, r := .72) -> Vector3:
	var d := Vector3(a.x - b.x, 0, a.z - b.z); var j := d.length(); if j >= r or absf(a.y - b.y) > 1.5: return Vector3.ZERO
	return (d / j if j > .01 else Vector3(.7, 0, .7)) * minf(r - j, .05)
func main_(n: String, laju := 1.0, campur := .22) -> void:
	A.speed_scale = laju
	if n == kini: return
	kini = n; A.play(n, campur); var pakai := n == "Hp" or n == "Telepon"; if pakai and hp == null: _buat_hp()
	if hp: hp.visible = pakai
	if n == "Las" and topeng.is_empty(): _buat_topeng()
	for x in topeng: x.visible = n == "Las"
var topeng: Array = []; const UJUNG_LAS := Vector3(.0, 1.07, .54)   # sama dengan letak api las di alat/pabrik2.py
func _buat_topeng() -> void:   # kedok las di kepala dan stang las di tangan kanan
	var r: Skeleton3D = luwes.get_parent(); var bh := {}; for b in r.get_bone_count(): bh[r.get_bone_name(b).replace("_", ".")] = b
	var pasang := func(tulang: String, p: Vector3, u: Vector3, w: Color, q := Basis.IDENTITY) -> void:
		var i: int = bh[tulang]; var a := BoneAttachment3D.new(); a.bone_name = r.get_bone_name(i); r.add_child(a); var k := MeshInstance3D.new(); var m := BoxMesh.new(); m.size = u; var z := StandardMaterial3D.new(); z.albedo_color = w; z.roughness = .5; m.material = z; k.mesh = m; k.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; var t := r.get_bone_global_rest(i); k.transform = t.affine_inverse() * Transform3D(q, t.origin + p); a.add_child(k); topeng.append(a)
	pasang.call("DEF-head", Vector3(0, .105, .150), Vector3(.20, .27, .035), Color(.05, .055, .06)); pasang.call("DEF-head", Vector3(0, .145, .172), Vector3(.115, .055, .01), Color(.05, .22, .10))
	for s in [-1, 1]: pasang.call("DEF-head", Vector3(s * .105, .115, .085), Vector3(.02, .24, .14), Color(.05, .055, .06))
	# stang las dari genggaman lurus ke titik api (UJUNG_LAS, setempat orang): dihitung dari pose las yang sebenarnya
	A.play("Las", 0.0); A.seek(.5, true); var ih: int = bh["DEF-hand.R"]; var ke := global_transform.affine_inverse() * r.global_transform; var H := ke * r.get_bone_global_pose(ih); var F := (ke * r.get_bone_global_pose(bh["DEF-forearm.R"])).origin
	var P := H.origin + (H.origin - F).normalized() * .085; var d := UJUNG_LAS - P; var L := d.length(); d /= L; var sx := d.cross(Vector3.UP).normalized(); var q := Basis(sx, d, sx.cross(d)); var a2 := BoneAttachment3D.new(); a2.bone_name = r.get_bone_name(ih); r.add_child(a2); topeng.append(a2)
	for z: Array in [[-.05, L - .14, .024, Color(.10, .10, .11)], [L - .14, L - .015, .009, Color(.75, .50, .30)]]:
		var k := MeshInstance3D.new(); var m := BoxMesh.new(); m.size = Vector3(z[2], z[1] - z[0], z[2]); var w := StandardMaterial3D.new(); w.albedo_color = z[3]; w.roughness = .5; m.material = w; k.mesh = m; k.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; k.transform = H.affine_inverse() * Transform3D(q, P + d * (z[0] + z[1]) / 2.0); a2.add_child(k)
## helm keselamatan proyek: kubah, lidah depan, tiga rusuk. Ukurannya mengikuti kepala (dari helm motor bawaan model); warna bening = tidak dipakai
var proyek: MeshInstance3D; static var _cat := {}
func pakai_helm_proyek(w: Color) -> void:
	if proyek: proyek.visible = w.a > 0
	if w.a == 0: return
	if proyek == null:
		var r: Skeleton3D = luwes.get_parent(); var i := -1; for b in r.get_bone_count(): if r.get_bone_name(b).replace("_", ".") == "DEF-head": i = b
		var a := BoneAttachment3D.new(); a.bone_name = r.get_bone_name(i); r.add_child(a); proyek = MeshInstance3D.new(); if not _cat.has(jenis): _cat[jenis] = _jaring_helm(helm.mesh.get_aabb())
		proyek.mesh = _cat[jenis]; proyek.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; proyek.transform = r.get_bone_global_rest(i).affine_inverse(); a.add_child(proyek)
	if not _cat.has(w): var m := StandardMaterial3D.new(); m.albedo_color = w; m.roughness = .34; m.cull_mode = BaseMaterial3D.CULL_DISABLED; _cat[w] = m
	proyek.material_override = _cat[w]
static func _jaring_helm(b: AABB) -> ArrayMesh:
	var rx := b.size.x / 2 - .007; var rz := b.size.z / 2 - .006; var y0 := b.end.y - .112; var h := .106; var z0 := b.get_center().z; var S := SurfaceTool.new(); S.begin(Mesh.PRIMITIVE_TRIANGLES); const N := 24; const M := 8
	var kubah := func(j: int, i: int) -> Vector3: var t := sin(PI / 2 * j / M); var q := pow(maxf(1.0 - pow(t, 2.4), 0.0), 1 / 2.2); var u := TAU * i / N; return Vector3(rx * q * sin(u), y0 + h * t, z0 + rz * q * cos(u))
	var bibir := func(i: int) -> Vector3: var u := TAU * i / N; var l := .013 + .042 * pow(maxf(cos(u), 0.0), 1.6); return Vector3((rx + l) * sin(u), y0 - .004 - .010 * maxf(cos(u), 0.0), z0 + (rz + l) * cos(u))
	var kotak := func(p: Vector3, q: Vector3, r: Vector3, s: Vector3) -> void: for v: Vector3 in [p, r, q, p, s, r]: S.add_vertex(v)
	S.set_smooth_group(0)
	for j in M: for i in N: kotak.call(kubah.call(j, i), kubah.call(j, i + 1), kubah.call(j + 1, i + 1), kubah.call(j + 1, i))
	S.set_smooth_group(1); for i in N: kotak.call(bibir.call(i), bibir.call(i + 1), kubah.call(0, i + 1), kubah.call(0, i))
	S.set_smooth_group(-1)
	for x: float in [-.030, 0.0, .030]:   # rusuk
		var P := []; var e := .009 if x == 0.0 else .006
		for k in 11: var z := lerpf(-.86, .86, k / 10.0); var q := minf(sqrt(x * x / rx / rx + z * z), .999); P.append(Vector3(x, y0 + h * pow(1.0 - pow(q, 2.2), 1 / 2.4), z0 + rz * z))
		for k in 10:
			var n0 := Vector3(0, (P[k].y - y0) / h, (P[k].z - z0) / rz).normalized(); var n1 := Vector3(0, (P[k + 1].y - y0) / h, (P[k + 1].z - z0) / rz).normalized(); var w := Vector3(.007, 0, 0); var a0: Vector3 = P[k] - n0 * .004; var a1: Vector3 = P[k + 1] - n1 * .004; var b0: Vector3 = P[k] + n0 * e; var b1: Vector3 = P[k + 1] + n1 * e
			kotak.call(b0 - w * .7, b1 - w * .7, b1 + w * .7, b0 + w * .7); kotak.call(a0 - w, a1 - w, b1 - w * .7, b0 - w * .7); kotak.call(b0 + w * .7, b1 + w * .7, a1 + w, a0 + w)
	S.generate_normals(); S.index(); return S.commit()
func _buat_hp() -> void:   # HP di genggaman tangan kanan
	var r: Skeleton3D = luwes.get_parent(); var i := -1; var l := -1
	for b in r.get_bone_count():
		var n := r.get_bone_name(b).replace("_", ".")
		if n == "DEF-hand.R": i = b
		elif n == "DEF-forearm.R": l = b
	var t := r.get_bone_global_rest(i); var u := (t.origin - r.get_bone_global_rest(l).origin).normalized(); var m := Vector3.DOWN; m = (m - u * m.dot(u)).normalized()
	hp = BoneAttachment3D.new(); (hp as BoneAttachment3D).bone_name = r.get_bone_name(i); r.add_child(hp); var k := MeshInstance3D.new(); var q := BoxMesh.new(); q.size = Vector3(.072, .150, .009); var w := StandardMaterial3D.new(); w.albedo_color = Color(.03, .03, .035); w.roughness = .25; q.material = w; k.mesh = q; k.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	k.transform = t.affine_inverse() * Transform3D(Basis(u.cross(m), u, m).orthonormalized(), t.origin + u * .095 + m * .032); hp.add_child(k)
## langkah pejalan: ayunan kaki dipaskan dengan laju supaya telapak tidak meluncur
func jalan(v: float, campur := .4) -> void: var c: Array = catat.Jalan1; main_("Jalan1", clampf(v / c[0], .35, 1.7) / c[1], campur)
func lari(v: float) -> void:
	var n := "Lari3" if v > 4.6 else ("Lari2" if v > 3.4 else "Lari1")
	if catat.has(n): main_(n, v / float(catat[n][0]) / float(catat[n][1]), .2)
	else: jalan(v)
func setang(j: String, henti: bool, belok: float) -> void:
	main_(("Henti_" if henti else "Kemudi_") + Kendaraan.POSE.get(j, j), 0.0, .35); A.seek(clampf(1.0 + belok / .61, 0, 2), false)
const LAJU := [["Jalan1", .9], ["Jalan2", 1.45], ["Jalan3", 2.05], ["Lari1", 2.9], ["Lari2", 4.0], ["Lari3", 5.2]]
static var _pustaka := {}
## renang, jongkok, guling, dan lain-lain dari satu pustaka bersama; hanya tinggi panggulnya yang disesuaikan
func tambahan() -> void:
	if A.has_animation_library("x"): return
	if not _pustaka.has(jenis):
		var L: AnimationLibrary = load("res://aset/orang/tambahan.res"); var B := AnimationLibrary.new(); var r: Skeleton3D = luwes.get_parent(); var i := -1; var bh := {}; for b in r.get_bone_count(): bh[r.get_bone_name(b).replace(".", "_")] = r.get_bone_name(b)
		i = r.find_bone(bh["DEF-hips"]); var s := r.get_bone_rest(i).origin.z / float(L.get_meta("istirahat").z)
		for n in L.get_animation_list():
			var a: Animation = L.get_animation(n).duplicate(true)
			for k in a.get_track_count():
				a.track_set_path(k, NodePath("Orang/Skeleton3D:" + bh[str(a.track_get_path(k)).get_slice(":", 1).replace(".", "_")])); if a.track_get_type(k) == Animation.TYPE_POSITION_3D: for q in a.track_get_key_count(k): a.track_set_key_value(k, q, a.track_get_key_value(k, q) * s)
			B.add_animation(n, a)
		_pustaka[jenis] = B
	A.add_animation_library("x", _pustaka[jenis])
## pohon gerak pemain: jalan..lari dicampur menurut laju pada fase langkah yang sama
func pohon() -> void:
	tambahan()
	var t := AnimationNodeBlendTree.new(); var kl := func(n: String) -> AnimationNodeAnimation: var a := AnimationNodeAnimation.new(); a.animation = n; return a
	var r := AnimationNodeBlendSpace1D.new(); r.min_space = 0; r.max_space = 7; r.sync = true
	for x in LAJU: r.add_blend_point(kl.call(x[0]), x[1], -1, x[0])
	t.add_node("ruang", r); t.add_node("fase", AnimationNodeTimeSeek.new()); t.connect_node("fase", 0, "ruang"); t.add_node("tempo", AnimationNodeTimeScale.new()); t.connect_node("tempo", 0, "fase"); t.add_node("diam", kl.call("Diam")); t.add_node("kaki", AnimationNodeBlend2.new()); t.connect_node("kaki", 0, "diam"); t.connect_node("kaki", 1, "tempo");
	md = AnimationNodeTransition.new(); md.xfade_time = .22; t.add_node("mode", md); var masuk := func(n: String, dari: String): md.add_input(n); t.connect_node("mode", md.get_input_count() - 1, dari)
	var geser := func(n: String): t.add_node(n, kl.call(n)); t.add_node("s" + n, AnimationNodeTimeSeek.new()); t.connect_node("s" + n, 0, n)
	masuk.call("kaki", "kaki")
	for n in ["Lompat", "LompatL", "LompatR"]: geser.call(n); masuk.call(n, "s" + n)
	for n in PUKUL: geser.call(n); masuk.call(n, "s" + n)
	for z in [["renang", "Apung", "Renang"], ["jongkok", "Jongkok", "JongkokJalan"]]:
		t.add_node("a_" + z[0], kl.call("x/" + z[1])); t.add_node("b_" + z[0], kl.call("x/" + z[2])); t.add_node("laju_" + z[0], AnimationNodeTimeScale.new()); t.connect_node("laju_" + z[0], 0, "b_" + z[0]); t.add_node(z[0], AnimationNodeBlend2.new()); t.connect_node(z[0], 0, "a_" + z[0]); t.connect_node(z[0], 1, "laju_" + z[0]); masuk.call(z[0], z[0])
	t.add_node("Guling", kl.call("x/Guling")); t.add_node("sGuling", AnimationNodeTimeSeek.new()); t.connect_node("sGuling", 0, "Guling"); masuk.call("Guling", "sGuling")
	for j in ["matic", "bebek", "sport"]:
		for q in ["Kemudi_", "Henti_", "Naik_"]: geser.call(q + j)
		t.add_node("b" + j, AnimationNodeBlend2.new()); t.connect_node("b" + j, 0, "sKemudi_" + j); t.connect_node("b" + j, 1, "sHenti_" + j); masuk.call("motor_" + j, "b" + j); masuk.call("naik_" + j, "sNaik_" + j)
	for j in ["rendah", "mobil", "tinggi"]:
		for q in ["Setir_", "Masuk_"]: geser.call(q + j); masuk.call(q + j, "s" + q + j)
	t.connect_node("output", 0, "mode"); T = AnimationTree.new(); T.tree_root = t; akar.add_child(T); T.anim_player = T.get_path_to(A); T.active = true; luwes.active = true; mode("kaki")
var md: AnimationNodeTransition; const PUKUL := ["Punch_Jab", "Punch_Cross", "Hit_Chest"]
func mode(n: String, campur := .22) -> void:
	if n == _mode: return
	if n in PUKUL or _mode in PUKUL: luwes.lebur(campur); campur = 0.0   # percampuran bawaan mesin melipat badan pada klip pukulan
	_mode = n; md.xfade_time = campur; T["parameters/mode/transition_request"] = n
## tempatkan klip yang digeser tangan (lompat, setir, masuk mobil) pada detik t
func di(n: String, t: float) -> void: T["parameters/s%s/seek_request" % n] = t
func fase(f: float) -> void: T["parameters/fase/seek_request"] = f
## kaki mana yang sedang menumpu: yang ujungnya lebih rendah
func tumpuan() -> String:
	var r: Skeleton3D = luwes.get_parent(); var y := {}
	for k in ["L", "R"]: var i := r.find_bone("DEF-toe." + k); y[k] = r.get_bone_global_pose(i if i >= 0 else r.find_bone("DEF-toe_" + k)).origin.y
	return "L" if y.L < y.R else "R"
func langkah(v: float) -> void:
	var w := clampf(v, .9, 5.2); var S := 1.0
	for i in LAJU.size() - 1:
		var a: float = LAJU[i][1]; var b: float = LAJU[i + 1][1]
		if w >= a and w <= b: S = lerpf(a * catat[LAJU[i][0]][1], b * catat[LAJU[i + 1][0]][1], (w - a) / (b - a)); break
	T["parameters/ruang/blend_position"] = w; T["parameters/tempo/scale"] = maxf(v / S, .5); T["parameters/kaki/blend_amount"] = smoothstep(.05, .65, v)
func kemudikan(j: String, henti: float, belok: float) -> void:
	j = Kendaraan.POSE.get(j, j); var t := clampf(1.0 + belok / .61, 0, 2); T["parameters/sKemudi_%s/seek_request" % j] = t; T["parameters/sHenti_%s/seek_request" % j] = t; T["parameters/b%s/blend_amount" % j] = henti
func naiki(j: String, t: float) -> void: T["parameters/sNaik_%s/seek_request" % Kendaraan.POSE.get(j, j)] = t
