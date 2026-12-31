class_name Penghuni extends Node3D
## Orang di sekolah, kampus, mal, dan rumah. Hanya yang terdekat yang benar-benar ada; sisanya menunggu giliran.
var dunia: Dunia; var utama: Node; var jumlah := 16; var acak := RandomNumberGenerator.new(); var _hidup := {}; var _simpan := {}; var _t := 0.0; var _perlu: Array = []
func siap(d: Dunia, u: Node) -> void: dunia = d; utama = u; acak.seed = 77
func atur(n: int) -> void: jumlah = n
func _process(dt: float) -> void:
	var pp: Vector3 = utama.pemain.global_position; _t -= dt
	if _t <= 0:
		_t = .35; var L := []
		for t: Dunia.Bagian in dunia.tempat.values():
			if not t.siap or not dunia.di_lahan(t.nama, pp, 30.0): continue
			for i in t.isi.orang.size():
				var o: Array = t.isi.orang[i]; if utama.cerita and utama.cerita.ada_di(o[0], o[2]): continue
				var b := absf(o[1] - pp.y); var j := Vector2(o[0] - pp.x, o[2] - pp.z).length() + (0.0 if b < 1.5 else 14.0 + b * 2.0) - (4.0 if _hidup.has(t.nama + str(i)) else 0.0)
				if j < 42.0: L.append([j, t.nama + str(i), o])
		L.sort_custom(func(a, b): return a[0] < b[0]); L.resize(mini(L.size(), jumlah)); var mau := {}; for l in L: mau[l[1]] = l[2]
		for k in _hidup.keys(): if not mau.has(k): _istirahat(k)
		_perlu.clear(); for k in mau: if not _hidup.has(k): _perlu.append([k, mau[k]])
	if _perlu.size(): var z: Array = _perlu.pop_front(); _hadir(z[0], z[1])   # satu orang tiap gambar
	var f := Engine.get_process_frames(); var n := 0
	for k in _hidup:
		n += 1; if (f + n) % 6: continue
		var o: Orang = _hidup[k]; var ke := pp - o.position; var j := ke.length(); o.A.active = j < 30.0; o.luwes.active = j < 12.0
		if j < 12.0: var d := wrapf(atan2(ke.x, ke.z) - o.rotation.y, -PI, PI); o.luwes.tengok = Vector2(clampf(d, -1.0, 1.0) * .8, 0) if j < 3.6 and absf(d) < 1.7 and o.kini != "Hp" else Vector2.ZERO
func _istirahat(k: String) -> void: var o: Orang = _hidup[k]; _hidup.erase(k); o.visible = false; o.A.active = false; o.luwes.active = false; _simpan.get_or_add(o.jenis, []).append(o)
func _hadir(k: String, d: Array) -> void:
	var o: Orang; var j: String = d[4]; var t := Tokoh.penghuni(j, d.size() > 9, d[8]); if t != "": j = t
	if _simpan.get(j, []).size(): o = _simpan[j].pop_back()
	else: o = Orang.buat(j, dunia.gabung, acak); add_child(o); for m in [o.badan, o.muka, o.get_meta("helai") if o.has_meta("helai") else null]: if m: m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	o.helm.visible = false; o.pakai_helm_proyek(Color(d[9][0], d[9][1], d[9][2]) if d.size() > 9 else Color(0, 0, 0, 0))   # kuning pekerja, merah petugas keselamatan, putih pimpinan
	o.visible = true; o.position = Vector3(d[0], d[1], d[2]); o.rotation.y = d[3]; o.scale = Vector3.ONE * (d[8] if not j.begins_with("tk_s") else minf(d[8] * 1.12, 1.0)); Rambut.helm(o)
	var pil := func(a: Array) -> Color: return a[acak.randi() % a.size()]
	var w := func(c, lain: Color) -> Color: return Color(c[0], c[1], c[2]) if c != null else lain
	o.warna(w.call(d[6], pil.call(Orang.BAJU)), (Color(.80, .80, .79) if d[8] < .95 or (d[6] != null and d[6][0] > .73 and d[6][2] > .7) else pil.call(Orang.KERUDUNG)) if d[4].begins_with("wanita") else Color(.1, .1, .1), pil.call(Orang.KULIT), w.call(d[7], pil.call(Orang.CELANA)))
	o.A.active = true; o.kini = ""; o.main_(d[5], acak.randf_range(.88, 1.1), 0.0); o.A.seek(acak.randf() * 6.0, true); o.reset_physics_interpolation(); _hidup[k] = o
