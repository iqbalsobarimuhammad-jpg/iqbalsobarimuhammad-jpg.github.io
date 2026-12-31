class_name Diri
## Badan tokoh utama buatan sendiri (alat/pemain_tokoh.py): kepala, kulit, baju, rambut, jenggot, topi, dan kacamata terpisah supaya bisa diganti-ganti.
const ASLI := {"pp_1": "pendek", "pp_2": "sampir", "pp_3": "sebahu"}   # rambut bawaan tiap badan
const SETELAN := ["kaos", "kemeja", "jaket", "kaos_p", "kemeja_p"]; const POTONGAN := {"kaos": "kaos", "garis": "kaos", "dada": "kaos", "flanel": "kemeja", "batik": "kemeja", "jaket": "jaket"}
const TOPI := {"snap": Vector2(7.90, 7.42), "balik": Vector2(7.86, 7.60), "bucket": Vector2(7.84, 7.44), "kupluk": Vector2(7.80, 7.20), "peci": Vector2(7.93, 7.58)}   # sama dengan alat/tokoh_pelengkap.py
## bekas cukuran di kulit kepala: padat di atas, padat di bawah, tinggi pudar bawah dan atas
const CUKUR := {"botak": Vector4(.20, .16, 6.8, 7.6), "cepak": Vector4(1, .80, 6.7, 7.3), "undercut": Vector4(1, .42, 7.1, 7.75), "crop": Vector4(1, .25, 6.9, 7.72), "burst": Vector4(1, .25, 6.9, 7.6), "jambul": Vector4(1, .50, 6.9, 7.65), "mohawk": Vector4(.42, .30, 7.0, 7.7)}
const BULU := {"tipis": Vector4(.55, 0, 0, 0), "tebal": Vector4(.9, 0, 0, 0), "kambing": Vector4(.45, .9, 0, 0), "bulat": Vector4(.9, .9, .8, 0), "brewok_t": Vector4(.5, 0, 0, .58), "brewok": Vector4(.9, 0, 0, .92)}
static func ada_rambut(b: int, n: String) -> bool: return n in ["asli", "botak"] or Tokoh.ada("%s_r_%s" % [Rupa.DASAR[b].m, n])
static func punya(o: Orang) -> bool: return o.jenis.begins_with("pp_")
static func _bagian(o: Orang) -> Dictionary:
	if not o.has_meta("diri"): o.set_meta("diri", {})
	return o.get_meta("diri")
## pasang atau ganti satu bagian; n kosong = dilepas
static func _taruh(o: Orang, k: String, n: String) -> MeshInstance3D:
	var B := _bagian(o); var m: MeshInstance3D = B.get(k)
	if n == "" or not Tokoh.ada(o.jenis + "_" + n):
		if m: m.visible = false; m.set_meta("n", "")
		return null
	if m == null: m = Tokoh._ikut(o.badan, null); B[k] = m
	if m.get_meta("n", "") != n: m.set_meta("n", n); m.mesh = Tokoh.jaring(o.jenis + "_" + n)
	m.visible = true; return m
static func pasang(o: Orang) -> void:
	var m := o.badan; m.mesh = Tokoh.jaring(o.jenis + "_badan"); m.material_override = null; m.custom_aabb = AABB(Vector3(-1, -.2, -1), Vector3(2, 2.3, 2)); o.muka = Tokoh._ikut(m, Tokoh.jaring(o.jenis)); o.set_meta("berhelai", false); kenakan(o, Gaya.AWAL)
static func _campur(m: MeshInstance3D, W: Dictionary) -> void:
	if m == null or m.mesh == null: return
	for k in W: var i := m.find_blend_shape_by_name(k); if i >= 0: m.set_blend_shape_value(i, W[k])
static func kenakan(o: Orang, g: Dictionary, jas := false) -> void:
	var p: bool = not Tokoh.catat(o.jenis).pria; var krd: bool = p and g.topi == "kerudung"; var bj: Array = Gaya.BAJU.get(g.baju, Gaya.BAJU.kaos); var pot: String = "jaket" if jas else POTONGAN.get(g.baju, "kaos"); if krd and pot != "jaket": pot += "_p"
	var w: Color = Gaya.WARNA[int(g.w) % Gaya.WARNA.size()]; var c: Color = Gaya.CELANA[int(g.celana) % Gaya.CELANA.size()]; if c.a == 0: c = Color(.055, .085, .15)
	var dua: Color = Gaya.WARNA[bj[3]] if bj[3] != int(g.w) else Gaya.WARNA[1 if int(g.w) != 1 else 0]; if jas: w = Color(.02, .10, .34); c = Color(.02, .09, .30); dua = Color(.02, .10, .34)
	var gm: float = g.get("badan", {}).get("gemuk", 0.0); var ot: float = g.get("badan", {}).get("otot", 0.0); var W := {"gemuk": maxf(gm, 0), "kurus": maxf(-gm, 0), "otot": maxf(ot, 0), "lemas": maxf(-ot, 0)}; for z in Rupa.MUKA: W[z[0]] = float(g.get("muka", {}).get(z[0], 0.0))
	var L := {"baju": _taruh(o, "baju", "b_" + pot), "celana": _taruh(o, "celana", "celana"), "sepatu": _taruh(o, "sepatu", "sepatu"), "kerudung": _taruh(o, "kerudung", "kerudung" if krd else "")}
	var kain: Color = g.kain if g.has("kain") else Gaya.WARNA[int(g.get("wt", 0)) % Gaya.WARNA.size()]; var V := {"w_baju": w, "w_dua": dua, "w_celana": c, "w_kain": kain, "w_sepatu": Color(.05, .05, .055)}
	for k in L: if L[k]: for s in V: L[k].set_instance_shader_parameter(s, Rupa._v4(V[s])); L[k].set_instance_shader_parameter("atur", Vector4(0.0 if jas else float(bj[2]), 0, 0, 0))
	# kulit, rambut, jenggot
	var ks := int(g.get("kulit", 3)); var K: Color = Rupa.KULIT[3 if ks <= 0 else ks % Rupa.KULIT.size()]; var kulit := Vector4(K.r / .48 * .84, K.g / .25 * .78, K.b / .15 * .72, 1); var ct: Color = Gaya.CAT_RAMBUT[int(g.cat) % Gaya.CAT_RAMBUT.size()]; if ct.a == 0: ct = Color(.012, .009, .008)
	var rb: String = ASLI[o.jenis] if g.rambut != "botak" and not Tokoh.ada("%s_r_%s" % [o.jenis, g.rambut]) else g.rambut; var hl := _taruh(o, "rambut", "" if krd or rb == "botak" else "r_" + rb); o.set_meta("berhelai", hl != null); if hl: o.set_meta("helai", hl)
	var tp: Vector2 = TOPI.get(g.topi, Vector2.ZERO); var j: String = g.get("jenggot", "asli"); var jg := _taruh(o, "jenggot", "j_" + j if j in BULU and not p else ""); L.muka = o.muka; L.badan = o.badan; L.jenggot = jg; L.rambut = hl
	for m: MeshInstance3D in [o.muka, o.badan]: for z in [["w_kulit", kulit], ["w_rambut", Vector4(ct.r, ct.g, ct.b, 0)], ["bulu", BULU.get(j, Vector4.ZERO)], ["kepala", CUKUR.get(rb, Vector4(1, 1, 6.9, 7.7))], ["setelan", Vector4(SETELAN.find(pot), 1.0 if krd else 0.0, 0, 0)]]: m.set_instance_shader_parameter(z[0], z[1])
	for m in [hl, jg]: if m: m.set_instance_shader_parameter("w_rambut", Vector4(ct.r, ct.g, ct.b, 0)); m.set_instance_shader_parameter("topi", Vector4(tp.x, tp.y, 0, 0) if m == hl else Vector4.ZERO)
	for k in ["topi", "mata", "masker"]:
		var n: String = g.get(k, ""); var m := _taruh(o, "t_" + k, "" if n in ["", "kerudung"] else "t_" + n); L["t_" + k] = m
		if m: m.set_instance_shader_parameter("w_dua", Rupa._v4({"kain": Color(.02, .02, .025), "medis": Color(.30, .56, .66)}.get(n, Gaya.WARNA[int(g.get("wt", 0)) % Gaya.WARNA.size()])))
	for k in L: if k != "rambut": _campur(L[k], W)
	_campur(hl, {"lebar": W.lebar + .5 * gm})
	Rambut.helm(o)
static func raut(o: Orang, mulut: float, senyum: float) -> void:   # kumis dan jenggot ikut bibir
	var j: MeshInstance3D = _bagian(o).get("jenggot"); if j and j.visible: _campur(j, {"mulut": mulut, "senyum": senyum})
## topi, rambut, dan kacamata mengikuti helm
static func helm(o: Orang, tutup: bool, muka: bool) -> void:
	var B := _bagian(o); for z in [["t_topi", tutup], ["t_mata", muka], ["t_masker", muka]]: var m: MeshInstance3D = B.get(z[0]); if m: m.visible = m.get_meta("n", "") != "" and not z[1]
static func halus(o: Orang, l: float) -> void:
	o.muka.lod_bias = l; for k in _bagian(o): _bagian(o)[k].lod_bias = l
