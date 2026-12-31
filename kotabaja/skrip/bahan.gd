extends Node
## Semua bahan (material) game di satu tempat. Model glb hanya membawa nama bahannya.
const T := "res://aset/tekstur/"
var kumpulan := {}
var cat_mobil := [Color(.86, .87, .88), Color(.62, .64, .66), Color(.035, .037, .04), Color(.16, .17, .18), Color(.30, .035, .035), Color(.045, .09, .20), Color(.75, .72, .64), Color(.86, .87, .88), Color(.42, .30, .20)]
# nama: [warna, metal, kasar, pancar, bening]
const DASAR := {
	"badan": [Color(.035, .06, .15), .25, .26], "gelap": [Color(.012, .018, .026), 0.0, .08], "bambu": [Color(.52, .37, .15), 0.0, .55],
	"velg_g": [Color(.030, .030, .033), .5, .36], "alur": [Color(.004, .004, .004), 0.0, .95], "cakram": [Color(.36, .37, .38), .9, .34], "per": [Color(.60, .05, .025), .2, .35], "rantai": [Color(.17, .16, .145), .85, .45], "karet": [Color(.017, .017, .017), 0.0, .9], "cermin": [Color(.62, .68, .74), 1.0, .06],
	"kaliper": [Color(.52, .085, .035), .3, .36], "mesin_t": [Color(.29, .29, .295), .8, .42], "tembaga": [Color(.30, .175, .095), .85, .4], "reflektor": [Color(.6, .025, .015), 0.0, .25], "layar": [Color(.05, .13, .17), 0.0, .1], "emas_g": [Color(.50, .28, .05), .8, .32],
	"kaca": [Color(.015, .018, .022), 0.0, .05], "plastik": [Color(.028, .028, .03), 0.0, .62], "krom": [Color(.72, .73, .75), 1.0, .2], "velg": [Color(.45, .46, .48), .9, .36], "ban": [Color(.022, .022, .024), 0.0, .88],
	"pelat": [Color(.8, .8, .8), 0.0, .5], "jok": [Color(.03, .03, .032), 0.0, .66], "mesin": [Color(.11, .11, .12), .7, .45], "cat2": [Color(.03, .03, .035), .1, .35], "boks": [Color(.72, .73, .74), .1, .42], "sein": [Color(.85, .32, .03), 0.0, .2],
	"baja": [Color(.24, .30, .33), .25, .46], "beton_abu": [Color(.44, .50, .53), 0.0, .62], "atap_putih": [Color(.78, .80, .81), 0.0, .42], "panel": [Color(.17, .19, .20), .3, .35], "tangga": [Color(.10, .10, .105), 0.0, .62], "bata": [Color(.24, .15, .11), 0.0, .85], "lantai_ketupat": [Color(.42, .33, .26), 0.0, .7],
	"kerb_hitam": [Color(.03, .03, .03), 0.0, .6], "kerb_putih": [Color(.74, .73, .69), 0.0, .62], "putih": [Color(.76, .74, .68), 0.0, .42], "emas": [Color(.60, .36, .08), .7, .34], "beton": [Color(.50, .48, .44), 0.0, .85], "merah_plastik": [Color(.72, .055, .03), 0.0, .42], "kuning": [Color(.82, .52, .03), 0.0, .5],
	"hitam": [Color(.025, .025, .025), 0.0, .55], "hijau": [Color(.02, .27, .08), 0.0, .5], "kayu": [Color(.17, .075, .045), 0.0, .42], "galvanis": [Color(.40, .42, .43), .7, .48], "tiang": [Color(.13, .13, .125), .1, .7], "biru": [Color(.03, .13, .46), 0.0, .5], "rambu_merah": [Color(.68, .015, .015), 0.0, .4], "rambu_putih": [Color(.85, .85, .85), 0.0, .45],
	"krem": [Color(.70, .62, .47), 0.0, .7], "granit": [Color(.27, .26, .26), 0.0, .35], "lantai_masjid": [Color(.62, .58, .52), 0.0, .28], "kubah": [Color(.004, .055, .028), 0.0, .42], "hijau_muda": [Color(.16, .42, .27), 0.0, .5], "kaca_hijau": [Color(.004, .022, .014), 0.0, .10],
	"dinding_masjid": [Color(.45, .435, .385), 0.0, .74], "hijau_pilar": [Color(.22, .31, .12), 0.0, .62], "kubah_muda": [Color(.03, .18, .14), 0.0, .42], "batu_kali": [Color(.17, .155, .14), 0.0, .9], "polikarbonat": [Color(.14, .17, .20), 0.0, .3], "tiang_hijau": [Color(.04, .22, .17), 0.0, .5], "jingga": [Color(.62, .20, .025), 0.0, .55],
	"terpal": [Color(.62, .10, .06), 0.0, .75], "kaca_bening": [Color(.30, .36, .38), 0.0, .06], "rambut": [Color(.022, .018, .016), 0.0, .52], "mata": [Color(1, 1, 1), 0.0, .12], "celana": [Color(.075, .10, .16), 0.0, .85], "sepatu": [Color(.55, .54, .52), 0.0, .7], "kaca_helm": [Color(.02, .022, .025), .2, .06], "helm": [Color(.03, .03, .035), .1, .18]}
const BERTEKSTUR := {"daun": ["daun", 1.6, Color(.62, .80, .42)], "daun_merah": ["daun", 1.6, Color(.62, .20, .22)]}
func tekstur(m: StandardMaterial3D, n: String, skala := 1.0) -> void:
	m.albedo_texture = load(T + n + "_w.jpg"); m.normal_enabled = true; m.normal_texture = load(T + n + "_n.jpg")
	m.ao_enabled = true; m.ao_texture = load(T + n + "_a.jpg"); m.roughness_texture = m.ao_texture; m.roughness_texture_channel = BaseMaterial3D.TEXTURE_CHANNEL_GREEN; m.roughness = 1.0; m.uv1_scale = Vector3.ONE * skala
func ambil(n: String) -> Material:
	if kumpulan.has(n): return kumpulan[n]
	var m := StandardMaterial3D.new(); m.vertex_color_use_as_albedo = true; m.resource_name = n
	if DASAR.has(n):
		var d: Array = DASAR[n]; m.albedo_color = d[0]; m.metallic = d[1]; m.roughness = d[2]
	elif BERTEKSTUR.has(n): tekstur(m, BERTEKSTUR[n][0], BERTEKSTUR[n][1]); m.albedo_color = BERTEKSTUR[n][2]
	elif n.begins_with("cat"): m.metallic = .15; m.roughness = .3; m.clearcoat_enabled = false
	elif n == "lampu_depan": m.albedo_color = Color(.8, .84, .88); m.roughness = .1; m.emission_enabled = true; m.emission = Color(1, .95, .82); m.emission_energy_multiplier = 0.0
	elif n == "lampu_belakang": m.albedo_color = Color(.42, .012, .012); m.roughness = .15; m.emission_enabled = true; m.emission = Color(1, .03, .02); m.emission_energy_multiplier = 0.0
	elif n == "lampu_hangat": m.albedo_color = Color(.9, .84, .7); m.emission_enabled = true; m.emission = Color(1, .72, .36); m.emission_energy_multiplier = 0.0
	elif n == "lampu_putih": m.albedo_color = Color(.85, .86, .88); m.emission_enabled = true; m.emission = Color(1, .93, .8); m.emission_energy_multiplier = 0.0
	if n in ["kerudung", "helm", "baju"]: m.cull_mode = BaseMaterial3D.CULL_DISABLED
	kumpulan[n] = m; return m
func warna(n: String, w: Color) -> Material:
	var k := n + w.to_html()
	if kumpulan.has(k): return kumpulan[k]
	var m: StandardMaterial3D = ambil(n).duplicate(); m.albedo_color = w; m.resource_name = n
	if n == "cat": m.metallic = .35 if w.v < .8 and w.v > .1 else .05; m.roughness = .24
	if n in ["baju", "kerudung", "celana"]: m.roughness = .88
	if n == "kulit": m.roughness = .58
	kumpulan[k] = m; return m
## pasang bahan ke semua jaring di bawah simpul; ganti = {nama: warna}
func pasang(s: Node, ganti := {}) -> void:
	if s is MeshInstance3D and s.mesh:
		for i in s.mesh.get_surface_count():
			var a: Material = s.mesh.surface_get_material(i); var n := a.resource_name if a else ""
			if n == "": continue
			s.set_surface_override_material(i, warna(n, ganti[n]) if ganti.has(n) else ambil(n))
	for c in s.get_children(): pasang(c, ganti)
