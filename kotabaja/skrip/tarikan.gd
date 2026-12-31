class_name Tarikan extends Node3D
## Narik ojek online: aplikasi dinyalakan, keliling cari orderan, jemput, antar, dan kejadian di jalan yang berbeda untuk tiap pemain.
const TAWAR := 14.0; const RADIUS := 8.5
var u: Node; var D := {}; var online := false; var T := {}; var fase := ""; var O := {}; var orang: Orang; var tuju = null; var teks := ""; var saran := ""; var waktu := 0.0; var jarak := 0.0; var pancing := 0.0; var butuh := 400.0; var pilar: MeshInstance3D; var kartu: Kartu; var kendaraan: Kendaraan; var _tepi := []; var acak := RandomNumberGenerator.new(); var _tabrak := 0; var _obr := []; var _tob := 0.0; var _sisa := -1.0; var _kej := {}; var _lemas := false; var _tg := 0.0; var beruntun := 0
func siap(ut: Node, lap: CanvasLayer) -> void:
	u = ut; D = JSON.parse_string(FileAccess.get_file_as_string("res://aset/cerita/tarikan.json")); acak.randomize(); pasang({}); kartu = Kartu.new(); kartu.t = self; lap.add_child(kartu); lap.move_child(kartu, 2); u.pemain.menabrak.connect(func(k): if fase == "antar" and k > 4: _tabrak += 1; if O.jenis == "orang" and _tabrak in [1, 3]: ucap(O.nama, "Aduh! Pelan-pelan, Bang!" if _tabrak == 1 else "Bang, saya masih mau hidup!"))
	pilar = u.cerita.pilar.duplicate(); var w := ShaderMaterial.new(); w.shader = (u.cerita.pilar.mesh.material as ShaderMaterial).shader; w.set_shader_parameter("w", Color(.10, .78, 1.0)); pilar.material_override = w; pilar.visible = false; add_child(pilar)
	for r in u.dunia.D.jalan_kaki:   # titik jemput dan antar: di pinggir jalan, tempat orang memang lewat
		var s := 6.0; for i in r.size() - 1:
			var a := Vector2(r[i][0], r[i][1]); var b := Vector2(r[i + 1][0], r[i + 1][1]); var l := a.distance_to(b)
			while s < l: _tepi.append(a.lerp(b, s / l)); s += 34.0
			s -= l
func pasang(d) -> void: batal(""); T = {"n": 0, "harian": 0, "hari": -1, "pakai": []}; if d is Dictionary: T.merge(d.duplicate(true), true); T.n = int(T.n); T.harian = int(T.harian); T.hari = int(T.hari); online = false; pancing = 0
func data() -> Dictionary: return T.duplicate(true)
# ---- aplikasi ----
func bisa(m: Kendaraan) -> bool: return m != null and Bengkel.boleh_modif(m) and not m.has_meta("curian") and m.rusak < 100
func nyala(ya: bool) -> void:
	online = ya; pancing = 0; butuh = acak.randf_range(260, 620); beruntun = 0; if not ya and fase == "tawar": fase = ""
func ramai(q: Vector2) -> Array:   # [seberapa ramai, nama tempat]
	var n := 1.0; var t := ""; var jam: float = u.nasib.jam
	for z in D.zona:
		var j := _zona(z).distance_to(q); if j > 220.0: continue
		for w in z[2]: if jam >= w[0] and jam < w[1]: var b: float = 1.0 + 2.2 * w[2] * clampf(1.35 - j / 220.0, 0, 1); if b > n: n = b; t = z[0]
	return [n, t]
func _zona(z: Array) -> Vector2: return Vector2(z[1][0], z[1][1]) if z[1] is Array else Vector2(u.dunia.D.tempat[z[1]].titik.masuk[0], u.dunia.D.tempat[z[1]].titik.masuk[2])
func zona_ramai() -> Array:   # yang ramai jam segini, dari yang terdekat
	var L := []; var q := Vector2(u.pemain.global_position.x, u.pemain.global_position.z); for z in D.zona: for w in z[2]: if u.nasib.jam >= w[0] and u.nasib.jam < w[1]: L.append([z[0], _zona(z), _zona(z).distance_to(q)]); break
	L.sort_custom(func(a, b): return a[2] < b[2]); return L
# ---- mencari orderan ----
func _di_tepi(q: Vector2, a: float, b: float) -> Variant:
	var L := []; for p in _tepi: var j: float = p.distance_to(q); if j > a and j < b: L.append(p)
	if L.is_empty(): return null
	return L[acak.randi() % L.size()]
func _tempat(p: Vector2) -> Vector3: return Vector3(p.x, u.dunia.tinggi_di(p.x, p.y, 1.0), p.y)
func _ongkos(m: float) -> int: var jam: float = u.nasib.jam; return int((11000 + 14 * m) * (1.3 if jam >= 22 or jam < 5 else 1.0) * (1.0 if kendaraan == null or kendaraan.dua else 1.8) / 500.0) * 500
func buat_order(paksa := {}) -> bool:
	kendaraan = u.pemain.motor; var q := Vector2(u.pemain.global_position.x, u.pemain.global_position.z)
	var ks: Dictionary = u.kisah.order(kendaraan) if paksa.is_empty() and T.n > 0 and acak.randf() < .45 else {}
	if ks.size(): O = ks; O["cerita"] = true; O["nama"] = O.t; fase = "tawar"; waktu = TAWAR; u._bunyi("klakson", .35, 2.1); return true
	var x := acak.randf(); var boks: bool = kendaraan.mod.has("boks"); var j := "orang" if x < (.42 if boks else .56) else ("makanan" if x < .8 else "barang"); if not kendaraan.dua and j == "makanan": j = "orang"
	_kej = {}; var jam: float = u.nasib.jam; var K: Array = D.kejadian.filter(func(k): return k.id not in T.pakai and (not k.has("jam") or jam >= k.jam[0] and jam < k.jam[1])); if K.is_empty(): T.pakai = []
	if K.size() and (acak.randf() < .62 or T.n == 0): _kej = K[acak.randi() % K.size()]; j = _kej.jenis; if j == "makanan" and not kendaraan.dua: _kej = {}; j = "orang"
	if paksa.has("kejadian"): _kej = D.kejadian.filter(func(k): return k.id == paksa.kejadian)[0]; j = _kej.jenis
	if paksa.has("jenis"): _kej = {}; j = paksa.jenis
	var a = _di_tepi(q, 70, 420); if a == null: a = _di_tepi(q, 70, 1400)
	if a == null: a = _di_tepi(q, 30, 6000)
	if a == null: return false
	var b = null; var nb := ""; var jb := acak.randf_range(420, 1500)
	if _kej.has("ke") or acak.randf() < .5:   # ke tempat yang bernama
		var N := []; for n in u.GEDUNG: if n not in ["rumah", "toko", "bengkel", "polsek"]: var z: Array = u.dunia.D.tempat[n].titik.masuk; var p := Vector2(z[0], z[2]); var jj := p.distance_to(a); if (jj > 300 and jj < 1900) or _kej.get("ke", "") == n and jj > 150 and jj < 3000: N.append([n, p, n == _kej.get("ke", "")])
		var U := N.filter(func(z): return z[2]); if U.size(): N = U
		if N.size(): var z: Array = N[acak.randi() % N.size()]; b = z[1]; nb = u.GEDUNG[z[0]][2]
	if b == null: b = _di_tepi(a, jb * .7, jb * 1.35); if b != null: nb = u.nama_di(b)
	if b == null: return false
	var P: Array = D.penumpang[acak.randi() % D.penumpang.size()]; var m: float = u.cerita.panjang_(u.cerita.jalur_ke(a, b)); if m > 4200 and not _kej.has("ke"): return false
	var n: String = P[0] if j == "orang" else D[j][acak.randi() % D[j].size()]; O = {"cerita": false, "jenis": j, "nama": n, "t": n, "ambil": u.nama_di(a), "antar": nb, "A": _tempat(a), "B": _tempat(b), "ongkos": int(_ongkos(m) * (1.25 if boks and j != "orang" else 1.0) / 500.0) * 500, "m": m, "orang": P, "tip": 0}
	fase = "tawar"; waktu = TAWAR; u._bunyi("klakson", .35, 2.1); return true
func ambil() -> void:
	if fase != "tawar": return
	u._bunyi("klik"); beruntun = 0; if O.cerita: var ad: Dictionary = O.adegan; fase = ""; O = {}; online = false; u.cerita.main(ad); return
	fase = "jemput"; _ke(O.A, "Jemput " + O.nama if O.jenis == "orang" else "Ambil " + O.nama)
func tolak(habis := false) -> void:
	if fase != "tawar": return
	fase = ""; nyala_lagi(); if O.cerita: u.kisah.order_ditolak(O.adegan); return
	beruntun += 1; if beruntun >= 3: beruntun = 0; butuh += 500; u.cerita.ubah("bintang", -.1); u.pesan("Tiga kali dilewat. Aplikasi menurunkan prioritasmu.", 4)
	elif habis: u.pesan("Ordernya diambil mitra lain.", 3)
func nyala_lagi() -> void: pancing = 0; butuh = acak.randf_range(300, 760)
func _ke(P: Vector3, t: String) -> void: tuju = P; teks = t; u.tandai(P, t); _tg = 2.0
## order batal: tidak dibayar
func batal(t: String) -> void:
	if t != "" and fase not in ["", "tawar"]: u.cerita.ubah("bintang", -.2); u.pesan(t, 4)
	if orang and is_instance_valid(orang): orang.queue_free()
	if tuju != null: u.tandai(null, "")
	orang = null; fase = ""; tuju = null; teks = ""; saran = ""; _sisa = -1; _obr = []; O = {}; if pilar: pilar.visible = false
	nyala_lagi()
# ---- jalan ----
func _obrol(t: String) -> void:   # ">" = jawaban pemain
	if not t.begins_with(">"): ucap(O.nama, t); return
	u.cerita.subjudul = [Gaya.sapa("Dika", true), Gaya.sapa(t.substr(1), true), 5.2, Color(.55, .78, 1.0)]; Cerita._wajah(u.pemain.orang, t)
func ucap(n: String, t: String) -> void: u.cerita.subjudul = [n, Gaya.sapa(t), 5.5, Color(.80, .92, 1.0)]; if orang and is_instance_valid(orang): Cerita._wajah(orang, t)
func _process(dt: float) -> void:
	if u == null or u.kontrol == null: return
	var c: Cerita = u.cerita; if c.subjudul.size() and not (c.aktif and c.L().has("obrolan")): c.subjudul[2] -= dt; if c.subjudul[2] <= 0: c.subjudul = []
	if c.kunci(): return
	var p: Pemain = u.pemain; var m := p.motor; saran = ""
	if fase == "tawar":
		waktu -= dt; if waktu <= 0: tolak(true)
		return
	if fase == "":
		if online and not c.aktif and not u.angkutan.di_atas() and u.hukum.bintang == 0:
			if bisa(m) and p.urusan == "":
				var r: float = ramai(Vector2(p.global_position.x, p.global_position.z))[0]; pancing += dt * (absf(p.laju) if absf(p.laju) > 1.0 else (3.0 if r > 1.3 else .8)) * r * (.7 + .06 * c.V.bintang)
				if pancing > butuh:
					for k in 12: if buat_order(): break
			elif m != null: saran = ("Aplikasi tidak menerima kendaraan curian" if m.has_meta("curian") else "Kendaraan ini tidak bisa buat narik")
		return
	if u.hukum.bintang > 0 and fase == "antar" and O.jenis == "orang" and absf(p.laju) < 1.0 and m == kendaraan: ucap(O.nama, "Turun di sini aja, Bang! Saya enggak mau ikut-ikutan!"); _lepas(); batal("Penumpangmu kabur. Order batal."); return
	jarak = Vector2(p.global_position.x - tuju.x, p.global_position.z - tuju.z).length() if tuju != null else 999.0
	_tg -= dt; if _tg <= 0 and tuju != null: _tg = 2.0; if u.tanda == null and jarak > 16: u.tandai(tuju, teks)
	pilar.visible = tuju != null and jarak < 260; if pilar.visible: pilar.global_position = tuju + Vector3(0, 1.1, 0); pilar.scale = Vector3(1.5, 1, 1.5)
	if _sisa >= 0: _sisa = maxf(0, _sisa - dt)
	match fase:
		"jemput":
			if orang == null and jarak < 130: _hadir(O.A)
			if jarak < RADIUS and orang: if m == null or not bisa(m): saran = "Bawa kendaraanmu ke sini"
			elif orang == null: pass
			elif absf(p.laju) > 1.5: saran = "Berhenti di sini"
			elif p.urusan == "": kendaraan = m; fase = "naikkan"; waktu = 0; orang.luwes.active = true
		"naikkan": _jalan_ke(dt)
		"antar":
			_ngobrol(dt); if jarak < RADIUS: if m != kendaraan: saran = "Kendaraannya ketinggalan"
			elif absf(p.laju) > 1.5: saran = "Berhenti di sini"
			elif p.urusan == "": _sampai()
func _hadir(P: Vector3) -> void:
	orang = Orang.buat(Orang.warga(O.orang[1]), u.dunia.gabung, acak); add_child(orang); orang.global_position = P; orang.A.active = true; orang.main_("Hp" if O.jenis == "orang" else "Tunggu", 1.0, 0.0); var a: Vector3 = u.pemain.global_position; orang.rotation.y = atan2(a.x - P.x, a.z - P.z); orang.reset_physics_interpolation()
func _jalan_ke(dt: float) -> void:   # penumpang jalan kaki ke kendaraan lalu naik; barang diserahkan
	u.pemain.gas = 0; u.pemain.rem_ = 1; var g := kendaraan.global_position - orang.global_position; g.y = 0; waktu += dt
	if g.length() > (1.0 if kendaraan.dua else 1.7) and waktu < 6.0: var a := g.normalized(); var q := orang.global_position + a * 1.9 * dt; q.y = u.dunia.tinggi_di(q.x, q.z, q.y + .3); orang.global_position = q; orang.rotation.y = lerp_angle(orang.rotation.y, atan2(a.x, a.z), 1 - exp(-dt * 8)); orang.jalan(1.9); return
	if _kej.size() and _kej.kapan == "jemput" and not _kej.has("sudah"): _tanya(); return
	if O.is_empty(): return
	if O.jenis == "orang": _dudukkan()
	else: orang.main_("Diam", 1.0, .2); var o := orang; orang = null; get_tree().create_timer(25).timeout.connect(func(): if is_instance_valid(o): o.queue_free())
	fase = "antar"; _tabrak = 0; _tob = 0; _obr = (O.orang[3] as Array).duplicate() if O.jenis == "orang" else []; _ke(O.B, "Antar %s ke %s" % [O.nama, O.antar]); if O.jenis == "makanan": _sisa = O.m / 8.0 + 50.0
	u._bunyi("klik")
func _dudukkan() -> void:
	var m := kendaraan; remove_child(orang); m.gantung.add_child(orang); orang.A.active = true
	if m.dua: Cerita.dudukkan(orang, m, O.orang[2] == 1); orang.helm.visible = true; orang.luwes.active = true; orang.luwes.tapak = 0
	else:   # kursi sebelah sopir: panggulnya sejajar dengan panggul pemain
		var r: Skeleton3D = u.pemain.orang.luwes.get_parent(); var b := 0; for i in r.get_bone_count(): if r.get_bone_name(i).replace("_", ".") in ["DEF-hips", "DEF-spine"]: b = i; break
		var H: Vector3 = m.gantung.global_transform.affine_inverse() * (r.global_transform * r.get_bone_global_pose(b).origin); orang.main_("Sitting_Idle", 1.0, 0.0); orang.position = Vector3(H.x + .29, H.y - .47, -H.z); orang.rotation = Vector3(0, PI / 2, 0)
	orang.reset_physics_interpolation()
func _lepas() -> void:   # turun di sisi kiri, lalu menghilang sendiri sesudah pemain pergi
	if orang == null: return
	var o := orang; orang = null; var m := kendaraan; if o.get_parent() != self: o.get_parent().remove_child(o); add_child(o)
	var kiri: Vector3 = u.pemain.depan().rotated(Vector3.UP, PI / 2) * (1.0 if m.dua else float(Kendaraan.LEBAR[m.jenis]) + .6); var P := m.global_position + kiri; P.y = u.dunia.tinggi_di(P.x, P.z, u.pemain.y + .3); o.helm.visible = false; o.global_position = P; o.rotation = Vector3(0, u.pemain.arah + PI, 0); o.main_("Diam", 1.0, 0.0); o.reset_physics_interpolation(); get_tree().create_timer(25).timeout.connect(func(): if is_instance_valid(o): o.queue_free())
func _ngobrol(dt: float) -> void:
	if absf(u.pemain.laju) > 2.0 or _tob > 0: _tob += dt
	if _obr.size() and _tob > 3.0 + (O.orang[3].size() - _obr.size()) * 5.4: _obrol(_obr.pop_front())
	if _kej.size() and _kej.kapan == "jalan" and not _kej.has("sudah") and (_tob > 20.0 or jarak < 140) and absf(u.pemain.laju) < 40: _tanya()
func _sampai() -> void:
	if O.jenis == "orang": _lepas()
	if _kej.size() and _kej.kapan == "sampai" and not _kej.has("sudah"): fase = "tanya"; _tanya(); return
	_bayar()
# ---- kejadian ----
func _tanya() -> void:
	var k := _kej; _kej = k.duplicate(); _kej["sudah"] = true; T.pakai.append(k.id); u.pemain.laju = 0; u.pilihan(k.siapa, k.t, k.p.map(func(p): return [p.t, _jawab.bind(p, k)]))
func _jawab(p: Dictionary, k: Dictionary) -> void:
	for x in p["set"]: u.cerita.ubah(x.trim_prefix("+"), float(p["set"][x]))
	u.takdir.catat(k.id, k.p.find(p)); u.pesan(p.l, 6.5)
	match p.get("aksi", ""):
		"gratis": O.ongkos = 0; O["gratis"] = true
		"lemas": u.nasib.tenaga = maxf(5, u.nasib.tenaga - 25)
		"berantem": var kj := kendaraan; batal(""); if u.pemain.motor == kj: u.pemain.turun(); await get_tree().create_timer(1.2).timeout
	if p.get("aksi", "") == "berantem": u.kelahi.munculkan_preman(2, false); return
	if k.kapan == "jemput" and (k.get("batal", false) or p.t.begins_with("Tolak")): batal(""); u.tandai(null, ""); return
	if fase == "tanya": _bayar()
func _bayar() -> void:
	var g: bool = O.get("gratis", false); var bersih := 0; var nilai := 5.0 - _tabrak * .8 - (1.5 if O.jenis == "makanan" and _sisa == 0 else 0.0); nilai = clampf(nilai, 1, 5); var tip := 0
	if not g: bersih = O.ongkos - int(O.ongkos * .08) - 2000; if nilai >= 5 and acak.randf() < .45: tip = acak.randi_range(2, 8) * 1000
	var hari: int = u.nasib.hari; if T.hari != hari: T.hari = hari; T.harian = 0
	T.n += 1; T.harian += 1; var bonus := 60000 if T.harian % 5 == 0 else 0; if bersih + tip + bonus > 0: u.cerita.ubah("uang", bersih + tip + bonus)
	var b: float = u.cerita.V.bintang; u.cerita.ubah("bintang", snappedf((nilai - b) * .12, .01)); if nilai >= 5 and T.n % 3 == 0: u.cerita.ubah("nama", 1)
	var n := T.n as int; fase = ""; O = {}; batal(""); u._bunyi("klik"); if u.kontrol.waktu_pesan < 3.0: u.pesan("Order ke-%d beres. %s%s%s  Nilai %.1f" % [n, "Gratis." if g else "Bersih %s." % Layan.rp(bersih), "  Tip %s." % Layan.rp(tip) if tip else "", "  Bonus harian %s!" % Layan.rp(bonus) if bonus else "", nilai], 5)
	if not u.cerita.aktif: u.cerita.simpan_bebas()
	u.takdir.periksa()
# ---- kartu orderan di atas layar ----
class Kartu extends Control:
	var t: Tarikan; var F: Font
	func _ready() -> void: set_anchors_and_offsets_preset(PRESET_FULL_RECT); mouse_filter = MOUSE_FILTER_IGNORE; F = ThemeDB.fallback_font
	func _process(_d: float) -> void: visible = t.fase == "tawar" and t.u.kontrol.visible; if visible: queue_redraw()
	static func letak(a: Rect2) -> Rect2: return Rect2(a.get_center().x - 330, a.position.y + 40, 470, 142)
	func _draw() -> void:
		if t.O.is_empty(): return
		var r := letak(t.u.kontrol.aman); draw_style_box(Dialog.gaya(Color(.03, .05, .08, .90), 16, 10), r); draw_rect(Rect2(r.position + Vector2(16, r.size.y - 13), Vector2((r.size.x - 32) * clampf(t.waktu / TAWAR, 0, 1), 5)), Kontrol.AKSEN); var O := t.O; var x := r.position + Vector2(18, 0)
		var J: String = {"orang": "Penumpang", "makanan": "Makanan", "barang": "Kirim barang"}[O.jenis]; draw_string(F, x + Vector2(0, 26), "ORDER MASUK   " + J, 0, -1, 17, Color(.62, .92, .68)); draw_string(F, x + Vector2(0, 54), O.t, 0, 300, 22, Color.WHITE); draw_string(F, Vector2(r.end.x - 18 - F.get_string_size(Layan.rp(O.ongkos), 0, -1, 25).x, r.position.y + 54), Layan.rp(O.ongkos), 0, -1, 25, Color(1, .86, .5))
		draw_string(F, x + Vector2(0, 82), "Jemput: " + O.ambil, 0, r.size.x - 34, 17, Color(.86, .90, .94)); draw_string(F, x + Vector2(0, 106), "Antar: " + O.antar + ("" if not O.has("m") else "   " + Angkutan.jarak_teks(O.m)), 0, r.size.x - 34, 17, Color(.86, .90, .94))
