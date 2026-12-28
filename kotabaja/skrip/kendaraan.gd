class_name Kendaraan extends Node3D
## Jaring mobil/motor yang sudah digabung. Muka menghadap +X seperti modelnya.
const RODA := {"mpv": [["roda_dki", 1.33, .315, -.74], ["roda_dka", 1.33, .315, .74], ["roda_bki", -1.33, .315, -.74], ["roda_bka", -1.33, .315, .74]], "hatch": [["roda_dki", 1.15, .3, -.72], ["roda_dka", 1.15, .3, .72], ["roda_bki", -1.17, .3, -.72], ["roda_bka", -1.17, .3, .72]], "angkot": [["roda_dki", 1.12, .29, -.67], ["roda_dka", 1.12, .29, .67], ["roda_bki", -1.12, .29, -.67], ["roda_bka", -1.12, .29, .67]], "truk": [["roda_dki", 1.42, .38, -.74], ["roda_dka", 1.42, .38, .74], ["roda_bki", -1.45, .38, -.74], ["roda_bka", -1.45, .38, .74]], "matic": [["roda_d", .64, .265, 0], ["roda_b", -.62, .265, 0]], "bebek": [["roda_d", .66, .285, 0], ["roda_b", -.62, .285, 0]], "sport": [["roda_d", .70, .30, 0], ["roda_b", -.68, .30, 0]]}
const LAMPU := {"mpv": [2.1, .72, .72], "hatch": [1.8, .7, .68], "angkot": [1.9, .75, .62], "truk": [2.15, .85, .72], "matic": [.75, .82, 0.0], "bebek": [.72, .84, 0.0], "sport": [.8, .82, 0.0]}
const PANJANG := {"mpv": 2.3, "hatch": 1.95, "angkot": 2.1, "truk": 2.8, "matic": 1.0, "bebek": 1.0, "sport": 1.0}
var jenis := ""; var badan: MeshInstance3D; var roda: Array[MeshInstance3D] = []; var putar := 0.0; var dua := false; var miring: Node3D; var utuh := false; var _m := []
static func buat(j: String, bahan: Material, w: Color) -> Kendaraan:
	var k := Kendaraan.new(); k.jenis = j; k.dua = RODA[j].size() == 2; k.miring = Node3D.new(); k.add_child(k.miring); k.badan = MeshInstance3D.new(); k.badan.mesh = load("res://aset/gabung/%s_%s.res" % [j, "badan" if k.dua else j]); k.badan.material_override = bahan; k.badan.lod_bias = .6; k.miring.add_child(k.badan); k.badan.set_instance_shader_parameter("w_utama", w)
	for r in RODA[j]: var m := MeshInstance3D.new(); m.mesh = load("res://aset/gabung/%s_%s.res" % [j, r[0]]); m.material_override = bahan; m.position = Vector3(r[1], r[2], r[3]); m.lod_bias = .5; k.miring.add_child(m); k.roda.append(m)
	k._m = [k.badan.mesh, load("res://aset/gabung/%s_utuh.res" % j)]; k.satu(true); return k
## satu jaring saja (roda ikut badan) untuk yang parkir atau jauh
func satu(ya: bool) -> void:
	if utuh == ya: return
	utuh = ya; badan.mesh = _m[1 if ya else 0]
	for r in roda: r.visible = not ya
func gelinding(jarak: float, belok := 0.0) -> void:
	putar = fposmod(putar - jarak / RODA[jenis][0][2], TAU)
	for i in roda.size(): roda[i].basis = Basis(Vector3.UP, belok if i < roda.size() / 2 else 0.0) * Basis(Vector3.BACK, putar)
func rem(x: float) -> void: badan.set_instance_shader_parameter("rem", x)
static func warna_acak(j: String, a: RandomNumberGenerator) -> Color:
	if j == "angkot": return Color(.05, .22, .62) if a.randf() < .7 else Color(.72, .1, .06)
	if j == "truk": return [Color(.75, .55, .06), Color(.08, .25, .55), Color(.8, .8, .78)][a.randi() % 3]
	return [Color(.86, .87, .88), Color(.62, .64, .66), Color(.035, .037, .04), Color(.16, .17, .18), Color(.42, .03, .03), Color(.045, .09, .20), Color(.72, .69, .60), Color(.86, .87, .88), Color(.36, .26, .18)][a.randi() % 9]
