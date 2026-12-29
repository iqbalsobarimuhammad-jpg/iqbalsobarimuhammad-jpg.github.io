class_name Orang extends Node3D
## Satu orang: rangka + gerakan, warna pakaian lewat parameter per orang.
const RAMBUT := [Color(.03, .025, .02), Color(.02, .02, .02), Color(.06, .04, .03)]
const BAJU := [Color(.75, .74, .70), Color(.08, .09, .12), Color(.55, .08, .07), Color(.12, .24, .42), Color(.30, .36, .20), Color(.72, .52, .16), Color(.42, .44, .47), Color(.10, .32, .30), Color(.60, .36, .30)]
const KERUDUNG := [Color(.62, .42, .40), Color(.20, .24, .30), Color(.78, .70, .58), Color(.45, .20, .26), Color(.12, .12, .13), Color(.38, .44, .34), Color(.85, .82, .78)]
const CELANA := [Color(.07, .10, .17), Color(.05, .05, .055), Color(.30, .26, .19), Color(.18, .19, .20)]
const KULIT := [Color(.86, .63, .47), Color(.74, .52, .37), Color(.70, .48, .34), Color(.92, .71, .56), Color(.80, .57, .42)]
var A: AnimationPlayer; var badan: MeshInstance3D; var helm: MeshInstance3D; var jenis := ""; var kini := ""; var luwes: Luwes; var akar: Node3D; var T: AnimationTree; var catat := {}; var _mode := ""; var hp: Node3D; var asli := false
const GANTI := {"rp_pemain": "pemain", "rp_pria1": "pria1", "rp_pria2": "pria2", "rp_wanita": "wanita2"}   # kalau model hasil pindai tidak ada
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
	if o.asli: o.warna_asli(r.call(BAJU) if acak.randf() < .75 else Color(1, 1, 1, 0), r.call(CELANA) if acak.randf() < .5 else Color(1, 1, 1, 0)); return o
	var kr: bool = j.begins_with("wanita"); o.warna(r.call(BAJU), r.call(KERUDUNG) if kr else Color(.1, .1, .1), r.call(KULIT) if not kr else KULIT[[0, 3, 4][acak.randi() % 3]], r.call(CELANA)); return o
## alfa 0 = pakai warna asli kainnya
func warna_asli(b: Color, c: Color) -> void: badan.set_instance_shader_parameter("w_baju", b); badan.set_instance_shader_parameter("w_celana", c)
func warna(b: Color, d: Color, k: Color, c: Color) -> void:
	if asli: return
	badan.set_instance_shader_parameter("w_utama", b); badan.set_instance_shader_parameter("w_dua", d); badan.set_instance_shader_parameter("w_kulit", k); badan.set_instance_shader_parameter("w_celana", c)
func main_(n: String, laju := 1.0, campur := .22) -> void:
	A.speed_scale = laju
	if n == kini: return
	kini = n; A.play(n, campur); var pakai := n == "Hp" or n == "Telepon"; if pakai and hp == null: _buat_hp()
	if hp: hp.visible = pakai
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
func setang(j: String, henti: bool, belok: float) -> void:
	main_(("Henti_" if henti else "Kemudi_") + Kendaraan.POSE.get(j, j), 0.0, .35); A.seek(clampf(1.0 + belok / .61, 0, 2), false)
const LAJU := [["Jalan1", .9], ["Jalan2", 1.45], ["Jalan3", 2.05], ["Lari1", 2.9], ["Lari2", 4.0], ["Lari3", 5.2]]
## pohon gerak pemain: jalan..lari dicampur menurut laju pada fase langkah yang sama
func pohon() -> void:
	var t := AnimationNodeBlendTree.new(); var kl := func(n: String) -> AnimationNodeAnimation: var a := AnimationNodeAnimation.new(); a.animation = n; return a
	var r := AnimationNodeBlendSpace1D.new(); r.min_space = 0; r.max_space = 7; r.sync = true
	for x in LAJU: r.add_blend_point(kl.call(x[0]), x[1], -1, x[0])
	t.add_node("ruang", r); t.add_node("fase", AnimationNodeTimeSeek.new()); t.connect_node("fase", 0, "ruang"); t.add_node("tempo", AnimationNodeTimeScale.new()); t.connect_node("tempo", 0, "fase"); t.add_node("diam", kl.call("Diam")); t.add_node("kaki", AnimationNodeBlend2.new()); t.connect_node("kaki", 0, "diam"); t.connect_node("kaki", 1, "tempo");
	md = AnimationNodeTransition.new(); md.xfade_time = .22; t.add_node("mode", md); var masuk := func(n: String, dari: String): md.add_input(n); t.connect_node("mode", md.get_input_count() - 1, dari)
	var geser := func(n: String): t.add_node(n, kl.call(n)); t.add_node("s" + n, AnimationNodeTimeSeek.new()); t.connect_node("s" + n, 0, n)
	masuk.call("kaki", "kaki")
	for n in ["Lompat", "LompatL", "LompatR"]: geser.call(n); masuk.call(n, "s" + n)
	for j in ["matic", "bebek", "sport"]:
		for q in ["Kemudi_", "Henti_", "Naik_"]: geser.call(q + j)
		t.add_node("b" + j, AnimationNodeBlend2.new()); t.connect_node("b" + j, 0, "sKemudi_" + j); t.connect_node("b" + j, 1, "sHenti_" + j); masuk.call("motor_" + j, "b" + j); masuk.call("naik_" + j, "sNaik_" + j)
	for j in ["rendah", "mobil", "tinggi"]:
		for q in ["Setir_", "Masuk_"]: geser.call(q + j); masuk.call(q + j, "s" + q + j)
	t.connect_node("output", 0, "mode"); T = AnimationTree.new(); T.tree_root = t; akar.add_child(T); T.anim_player = T.get_path_to(A); T.active = true; luwes.active = true; mode("kaki")
var md: AnimationNodeTransition
func mode(n: String, campur := .22) -> void:
	if n != _mode: _mode = n; md.xfade_time = campur; T["parameters/mode/transition_request"] = n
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
