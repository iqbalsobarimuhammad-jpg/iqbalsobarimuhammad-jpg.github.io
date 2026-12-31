class_name Tokoh
## Tokoh buatan sendiri (alat/tokoh.py): jaring lengkap dengan kulit, mata, pakaian, dan rambut.
const F := "res://aset/tokoh/"
static var _j := {}; static var _b := {}
static func ada(n: String) -> bool: return FileAccess.file_exists(F + n + ".bin")
## berkas padat dari alat/padat.gd
static func muat(n: String) -> ArrayMesh:
	var f := FileAccess.open(F + n + ".bin", FileAccess.READ); var b := f.get_32(); var A: Array = bytes_to_var(f.get_buffer(f.get_length() - 4).decompress(b, FileAccess.COMPRESSION_ZSTD))
	var m := ArrayMesh.new(); m.blend_shape_mode = A[1]
	for e in A[0]: m.add_blend_shape(e)
	m.set("_surfaces", A[2]); return m
static func jaring(n: String) -> ArrayMesh:
	if _j.has(n): return _j[n]
	var m := muat(n)
	for s in m.get_surface_count(): m.surface_set_material(s, _bahan(m.surface_get_name(s), n))
	_j[n] = m; return m
static func rambut(n: String) -> ArrayMesh: return jaring(n + "_rambut") if ada(n + "_rambut") else null
static func _bahan(k: String, n: String) -> ShaderMaterial:
	n = n.trim_suffix("_baju"); if n.begins_with("pp_"): n = n.substr(0, 4); if k == "kulit": k = "kulit_p"
	var kunci := k + n if k.begins_with("kulit") else k
	if not _b.has(kunci):
		var b := ShaderMaterial.new(); b.shader = load("res://aset/shader/%s.gdshader" % k); _b[kunci] = b
		if k == "helai": b.set_shader_parameter("helai", load("res://aset/tekstur/helai_tokoh.png"))
		if k == "kulit_p": for x in ["a", "c"]: b.set_shader_parameter("tex_" + x, load(F + n + "_" + x + ".png"))
		if k.begins_with("kulit"): b.set_shader_parameter("tex_w", load(F + n + "_w.png")); b.set_shader_parameter("tex_n", load(F + n + "_n.png"))
	return _b[kunci]
static var _c := {}
static func catat(n: String) -> Dictionary:
	if not _c.has(n): _c[n] = JSON.parse_string(FileAccess.get_file_as_string(F + n + ".json"))
	return _c[n]
## pasang jaring tokoh ke rangka orang. badan = pakaian dan tangan, muka = kepala (beraut), rambut terpisah supaya bisa disembunyikan helm
static func pasang(o: Orang) -> void:
	if Diri.punya(o): Diri.pasang(o); return
	var m := o.badan; var n := o.jenis; m.mesh = jaring(n + "_baju"); m.material_override = null; m.custom_aabb = AABB(Vector3(-1, -.2, -1), Vector3(2, 2.3, 2)); o.muka = _ikut(m, jaring(n)); var h := rambut(n)
	if h: var x := _ikut(m, h); x.visibility_range_end = 40.0; o.set_meta("helai", x); o.set_meta("berhelai", true)
	else: o.set_meta("berhelai", false)
	warnai(o, catat(n).get("warna", {}))
static func halus(o: Orang, l: float) -> void:
	if Diri.punya(o): Diri.halus(o, l)
	o.badan.lod_bias = l; if o.muka: o.muka.lod_bias = l
	if o.has_meta("helai"): (o.get_meta("helai") as MeshInstance3D).lod_bias = l
static func _ikut(m: MeshInstance3D, j: ArrayMesh) -> MeshInstance3D: var x := MeshInstance3D.new(); x.mesh = j; x.skin = m.skin; x.lod_bias = m.lod_bias; m.get_parent().add_child(x); x.transform = m.transform; x.skeleton = m.skeleton; x.custom_aabb = m.custom_aabb; return x
## warna: baju, dua, celana, sepatu, kain (kerudung), kulit, rambut (r, g, b, bagian uban), motif, motif_kain
static func warnai(o: Orang, w: Dictionary) -> void:
	for k in w: if not k.begins_with("motif"): atur(o, "w_" + k, w[k])
	if w.has("motif") or w.has("motif_kain"): o.badan.set_instance_shader_parameter("atur", Vector4(w.get("motif", 0), w.get("motif_kain", 0), 0, 0))
static func atur(o: Orang, k: String, w) -> void:
	var v: Vector4 = Vector4(w[0], w[1], w[2], w[3] if w.size() > 3 else (0.0 if k == "w_rambut" else 1.0)) if w is Array else Rupa._v4((w as Color).srgb_to_linear()); o.badan.set_instance_shader_parameter(k, v)
	if k in ["w_kulit", "w_rambut"]: o.muka.set_instance_shader_parameter(k, v); if o.get_meta("berhelai", false): (o.get_meta("helai") as MeshInstance3D).set_instance_shader_parameter(k, v)
## badan warga di jalan: jenis lama -> pilihan badan baru. kunci yang sama selalu dapat orang yang sama
const WARGA_L := ["tk_w1", "tk_w2", "tk_w3", "tk_w4", "tk_w5"]; const WARGA_P := ["tk_w6", "tk_w7", "tk_w8", "tk_w9"]; const TUA := ["tk_w2", "tk_w4"]; static var _giliran := 0
static func warga(j: String, kunci := "") -> String:
	var L: Array = WARGA_P if j.contains("wanita") else (TUA if j == "bapak" else WARGA_L); if kunci != "": return L[absi(hash(kunci)) % L.size()]
	_giliran += 1; return L[(_giliran * 7 + _giliran / 5) % L.size()]
## penghuni pabrik, sekolah, kantor: seragam menurut tempatnya
static func penghuni(j: String, helm: bool, skala: float) -> String:
	var p := j.contains("wanita")
	if skala < .95: return "tk_s2" if p else "tk_s1"
	if helm or j == "kerja": return "tk_k3" if p else ("tk_k2" if j == "bapak" else "tk_k1")
	return {"pria1": "tk_w1", "pria2": "tk_w3", "bapak": "tk_w2", "wanita1": "tk_w9", "wanita2": "tk_w6"}.get(j, "")
static func acakkan(o: Orang, a: RandomNumberGenerator) -> void:
	var r := func(x: Array): return x[a.randi() % x.size()]
	atur(o, "w_baju", r.call(Orang.BAJU)); atur(o, "w_dua", r.call(Orang.BAJU)); atur(o, "w_celana", r.call(Orang.CELANA)); atur(o, "w_kain", r.call(Orang.KERUDUNG)); atur(o, "w_sepatu", r.call([Color(.10, .10, .11), Color(.30, .22, .16), Color(.75, .75, .73), Color(.16, .20, .32)]))
	var k: Array = catat(o.jenis).get("warna", {}).get("kulit", [.88, .84, .80]); var t := a.randf_range(.86, 1.10); atur(o, "w_kulit", [k[0] * t, k[1] * t, k[2] * t]); var m := 0
	if a.randf() < .5: m = r.call([6, 6, 7, 3, 9] if not catat(o.jenis).get("pria", true) else ([3, 9, 2, 8] if o.jenis != "tk_w1" else [1, 5, 2, 5]))
	o.badan.set_instance_shader_parameter("atur", Vector4(m, r.call([0, 0, 0, 6, 7]) if o.jenis in ["tk_w6", "tk_w7"] else 0, 0, 0))
static func polisi(khusus: bool) -> String: return "tk_k1" if khusus else "tk_polisi"
