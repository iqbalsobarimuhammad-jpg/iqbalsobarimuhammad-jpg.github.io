class_name Orang extends Node3D
## Satu orang: rangka + gerakan, warna pakaian lewat parameter per orang.
const RAMBUT := [Color(.03, .025, .02), Color(.02, .02, .02), Color(.06, .04, .03)]
const BAJU := [Color(.75, .74, .70), Color(.08, .09, .12), Color(.55, .08, .07), Color(.12, .24, .42), Color(.30, .36, .20), Color(.72, .52, .16), Color(.42, .44, .47), Color(.10, .32, .30), Color(.60, .36, .30)]
const KERUDUNG := [Color(.62, .42, .40), Color(.20, .24, .30), Color(.78, .70, .58), Color(.45, .20, .26), Color(.12, .12, .13), Color(.38, .44, .34), Color(.85, .82, .78)]
const CELANA := [Color(.07, .10, .17), Color(.05, .05, .055), Color(.30, .26, .19), Color(.18, .19, .20)]
const KULIT := [Color(.86, .63, .47), Color(.74, .52, .37), Color(.70, .48, .34), Color(.92, .71, .56), Color(.80, .57, .42)]
var A: AnimationPlayer; var badan: MeshInstance3D; var helm: MeshInstance3D; var jenis := ""; var kini := ""
static func buat(j: String, bahan: Material, acak: RandomNumberGenerator, pakai_helm := false) -> Orang:
	var o := Orang.new(); o.jenis = j; var g: Node3D = load("res://aset/orang/%s.glb" % j).instantiate(); o.add_child(g)
	for m: MeshInstance3D in g.find_children("*", "MeshInstance3D", true, false):
		m.mesh = load("res://aset/gabung/%s_%s.res" % [j, m.name]); m.material_override = bahan; m.lod_bias = .7
		if m.name == "helm": o.helm = m; m.visible = pakai_helm
		else: o.badan = m
	o.A = g.find_children("*", "AnimationPlayer", true, false)[0]; var r := func(a: Array): return a[acak.randi() % a.size()]
	var kr: bool = j.begins_with("wanita"); o.warna(r.call(BAJU), r.call(KERUDUNG) if kr else Color(.1, .1, .1), r.call(KULIT) if not kr else KULIT[[0, 3, 4][acak.randi() % 3]], r.call(CELANA)); o.helm.set_instance_shader_parameter("w_dua", r.call([Color(.03, .03, .035), Color(.6, .05, .05), Color(.75, .75, .75), Color(.05, .30, .12), Color(.08, .14, .4)])); return o
func warna(b: Color, d: Color, k: Color, c: Color) -> void:
	badan.set_instance_shader_parameter("w_utama", b); badan.set_instance_shader_parameter("w_dua", d); badan.set_instance_shader_parameter("w_kulit", k); badan.set_instance_shader_parameter("w_celana", c)
func main_(n: String, laju := 1.0, campur := .22) -> void:
	A.speed_scale = laju
	if n == kini: return
	kini = n; A.play(n, campur)
