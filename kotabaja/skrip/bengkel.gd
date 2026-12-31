class_name Bengkel extends Node3D
## Bengkel Cak Mono dan garasi: modifikasi kendaraan, cat ulang, beli bekas, jual, kendaraan rusak, dan kendaraan milik sendiri yang selalu ada di tempat terakhir ditinggal.
const HARGA := {"bebek": 900000, "matic": 1500000, "listrik": 1800000, "sport": 5000000, "hatch": 9000000, "mpv": 12000000, "pikap": 11000000, "sedan": 16000000, "cargo": 24000000, "safari": 28000000, "bullet": 45000000, "balap": 60000000}
const CAT := [["Putih", Color(.86, .87, .88)], ["Perak", Color(.52, .54, .57)], ["Hitam", Color(.03, .032, .036)], ["Abu tua", Color(.14, .15, .165)], ["Merah", Color(.60, .025, .02)], ["Marun", Color(.24, .015, .025)], ["Jingga", Color(.82, .27, .02)], ["Kuning", Color(.86, .56, .03)], ["Hijau tua", Color(.02, .16, .08)], ["Hijau stabilo", Color(.36, .72, .04)], ["Biru", Color(.03, .13, .55)], ["Toska", Color(.03, .45, .45)], ["Ungu", Color(.22, .05, .42)], ["Merah muda", Color(.80, .26, .42)]]
const NEON := [["Mati", Color(.10, .10, .12)], ["Biru", Color(.05, .30, 1.0)], ["Hijau", Color(.05, 1.0, .25)], ["Merah", Color(1.0, .06, .04)], ["Ungu", Color(.65, .08, 1.0)], ["Putih", Color(.9, .95, 1.0)], ["Jingga", Color(1.0, .42, .03)]]
## [nama, harga tiap tingkat untuk motor, tulisan tiap tingkat]. Mobil 4 kali lipat.
const BAGIAN := {"mesin": ["Mesin", [150000, 400000, 900000], ["Standar", "Bore-up ringan", "Korek harian", "Korek balap"]], "rem": ["Rem", [90000, 240000], ["Standar", "Kampas racing", "Cakram besar"]], "ban": ["Ban", [100000, 260000], ["Standar", "Ban lengket", "Ban balap"]], "knalpot": ["Knalpot", [160000], ["Standar", "Brong"]], "ceper": ["Kaki-kaki", [120000], ["Standar", "Ceper"]], "sayap": ["Sayap belakang", [220000], ["Tanpa sayap", "Sayap balap"]], "boks": ["Boks antar", [150000], ["Tanpa boks", "Boks delivery"]]}
const SAYAP := ["sedan", "taksi", "hatch", "bullet"]
var u: Node; var aktif := true; var G: Array = []; var K := {}; var laci: Laci; var sasar: Kendaraan; var _t := 0.0; var _pajang: Kendaraan; var _nomor := 0; var _asap: CPUParticles3D; var _putar := 0.0; var _tawar := ""
func siap(ut: Node) -> void:
	u = ut; u.pemain.menabrak.connect(_benturan); _asap = CPUParticles3D.new(); _asap.emitting = false; _asap.amount = 26; _asap.lifetime = 1.5; _asap.direction = Vector3.UP; _asap.spread = 14; _asap.gravity = Vector3(0, 1.1, 0); _asap.initial_velocity_min = .7; _asap.initial_velocity_max = 1.5; _asap.scale_amount_min = .5; _asap.scale_amount_max = 1.5; _asap.local_coords = false; var m := QuadMesh.new(); m.size = Vector2(.7, .7); var b := StandardMaterial3D.new(); b.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES; b.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; b.vertex_color_use_as_albedo = true; b.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; var gr := GradientTexture2D.new(); gr.fill = GradientTexture2D.FILL_RADIAL; gr.fill_from = Vector2(.5, .5); gr.fill_to = Vector2(1, .5); gr.width = 32; gr.height = 32; var w := Gradient.new(); w.set_color(0, Color(1, 1, 1, .55)); w.set_color(1, Color(1, 1, 1, 0)); gr.gradient = w; b.albedo_texture = gr; m.material = b; _asap.mesh = m; var gw := Gradient.new(); gw.set_color(0, Color(1, 1, 1, .8)); gw.set_color(1, Color(1, 1, 1, 0)); _asap.color_ramp = gw; add_child(_asap)
static func warna_data(c: Color) -> Array: return [snappedf(c.r, .001), snappedf(c.g, .001), snappedf(c.b, .001)]
static func data_warna(a: Array) -> Color: return Color(a[0], a[1], a[2])
# ---- garasi: G daftar data kendaraan milik sendiri, K kendaraan yang sedang ada di dunia ----
func pasang(d) -> void:   # dari simpanan
	for i in K: if is_instance_valid(K[i]) and u.pemain.motor != K[i]: u.parkir.erase(K[i]); K[i].queue_free()
	K = {}; G = d.duplicate(true) if d is Array else []; _nomor = 0; for g in G: g.id = int(g.id); _nomor = maxi(_nomor, g.id)
	u.dekat = null
func data() -> Array: _catat(); return G.duplicate(true)
func _catat() -> void:
	for g in G: if K.has(g.id) and is_instance_valid(K[g.id]): var k: Kendaraan = K[g.id]; var P := k.global_position; g.p = [snappedf(P.x, .01), snappedf(P.y, .01), snappedf(P.z, .01), snappedf(u.pemain.arah if u.pemain.motor == k else k.rotation.y, .001)]; g.w = warna_data(k._w); g.w2 = warna_data(k._w2); g["mod"] = k.mod.duplicate(true); g.rusak = snappedf(k.rusak, .1); g.bensin = snappedf(k.bensin, .1)
func punya(k: Kendaraan) -> int:
	for i in K: if K[i] == k: return i
	return 0
func ada_rumah() -> bool: return G.any(func(g): return g.get("rumah", false))
func daftarkan(k: Kendaraan, rumah := false) -> void:
	if punya(k): return
	_nomor += 1; G.append({"id": _nomor, "j": k.jenis, "p": [0, 0, 0, 0], "rumah": rumah}); K[_nomor] = k; k.set_meta("milik", true); k.set_meta("garasi", true); k.remove_meta("curian"); _catat()
func _hadirkan(g: Dictionary) -> Kendaraan:
	var k := Kendaraan.buat(g.j, u.dunia.gabung, data_warna(g.w)); u.add_child(k); k.warna_dua(data_warna(g.w2)); k.position = Vector3(g.p[0], u.dunia.tinggi_di(g.p[0], g.p[2], g.p[1] + .4), g.p[2]); k.rotation.y = g.p[3]; k.pasang_mod(g.get("mod", {})); k.rusak = float(g.get("rusak", 0)); k.bensin = float(g.get("bensin", 100)); k.set_meta("milik", true); k.set_meta("garasi", true); k.keras(true); if k.dua: k.miring.rotation.x = -.12
	k.reset_physics_interpolation(); u.parkir.append(k); K[g.id] = k; return k
func antar(id: int, P: Vector3, h: float) -> void:   # dipanggil ke tempat pemain
	for g in G:
		if g.id != id: continue
		_catat(); g.p = [P.x, P.y, P.z, h]
		if K.has(id) and is_instance_valid(K[id]): u.parkir.erase(K[id]); K[id].queue_free(); K.erase(id)
		_hadirkan(g)
func _physics_process(dt: float) -> void:
	if u == null or u.kontrol == null or not aktif: return
	_t -= dt; var m: Kendaraan = u.pemain.motor; if m and m.rusak > 55.0: _asap.global_position = m.global_position + m.basis.x * (Kendaraan.PANJANG[m.jenis] * (.0 if m.dua else .72)) + Vector3(0, .8 if m.dua else 1.0, 0); _asap.emitting = true; var g := lerpf(.75, .08, clampf((m.rusak - 55) / 45, 0, 1)); _asap.color = Color(g, g, g)
	else: _asap.emitting = false
	if _t > 0: return
	_t = .5; var q: Vector3 = u.pemain.global_position
	for g in G:
		var k = K.get(g.id); if k != null and not is_instance_valid(k): K.erase(g.id); k = null
		if k == null: if Vector2(q.x - g.p[0], q.z - g.p[2]).length() < 95.0: _hadirkan(g)
		elif true: pass
		if k != null and k != m and k.global_position.distance_to(q) > 170.0: _catat(); u.parkir.erase(k); k.queue_free(); K.erase(g.id)
# ---- rusak ----
func _benturan(kuat: float) -> void:
	var m: Kendaraan = u.pemain.motor; if m == null or not aktif or u.nasib.beku and not u.hukum.aktif or kuat < 4.0: return
	rusakkan(m, (kuat - 3.0) * (1.5 if m.dua else 1.25))
func rusakkan(m: Kendaraan, n: float) -> void:
	var lama := m.rusak; m.rusak = minf(100, m.rusak + n)
	if lama < 100 and m.rusak >= 100: u.pesan("Mesinnya mati total. Turun, lalu derek lewat HP kalau ini punyamu.", 6)
	elif lama < 55 and m.rusak >= 55: u.pesan("Mesin berasap. Bawa ke Bengkel Cak Mono.", 5)
# ---- tombol ----
func aksi() -> Array:
	if not aktif: return []
	var p: Pemain = u.pemain; var m := p.motor
	if m: return ["Bengkel", buka_modif] if absf(p.laju) < 2.5 and p.urusan == "" and u.dunia.di_lahan("bengkel", p.global_position, 1.5) and boleh_modif(m) and u.angkutan.di_atas() == false and u.cerita.bonceng == null else []
	return ["Bicara", buka_toko] if u.di_titik("bengkel", "mono", 2.4) else []
static func boleh_modif(m: Kendaraan) -> bool: return HARGA.has(m.jenis) or m.jenis == "taksi"
static func kali(m: Kendaraan) -> int: return 1 if m.dua else 4
func bayar(n: int) -> bool:
	return u.niaga.bayar(n)   # dompet dulu, sisanya kartu bank
# ---- modifikasi ----
func buka_modif() -> void:
	sasar = u.pemain.motor; u.pemain.laju = 0; if sasar.dua == false: sasar.rinci(true)
	if sasar.has_meta("milik") and not sasar.has_meta("cerita") and not punya(sasar): daftarkan(sasar, true)
	laci = Laci.buka(u, "Bengkel Cak Mono"); laci.ditutup.connect(_selesai); _putar = u.pemain.arah + 2.5; _tawar = ""; _isi_modif()
func _isi_modif() -> void:
	var m := sasar; var x := kali(m); var g := laci.gulir.scroll_vertical; laci.balik = Callable(); laci.kosong(); laci.judul("Bengkel Cak Mono", "%s    Uangmu %s" % [Kendaraan.SIFAT[m.jenis][0], Layan.rp(int(u.cerita.V.uang))])
	if m.rusak > 1.0: laci.baris("servis", "Perbaiki, rusak %d%%" % ceili(m.rusak), Layan.rp(ongkos_servis(m)), _servis)
	for b in BAGIAN:
		if not _cocok(m, b): continue
		var B: Array = BAGIAN[b]; var kini: int = int(m.mod.get(b, 0)); laci.tulisan("%s: %s" % [B[0], B[2][kini]], 19, Kontrol.AKSEN)
		if kini < B[1].size(): laci.baris(b, B[2][kini + 1], Layan.rp(B[1][kini] * x), _pasang.bind(b))
		elif b in ["mesin", "rem", "ban"]: laci.baris(b, "Sudah paling mentok", "", func(): pass, true)
		if kini > 0 and b in ["ceper", "sayap", "boks", "knalpot"]: laci.baris(b + "_lepas", "Lepas, kembali standar", "gratis", _lepas.bind(b))
	laci.tulisan("Cat bodi, %s" % Layan.rp(60000 * x), 19, Kontrol.AKSEN); laci.warna("cat", CAT.map(func(c): return c[1]), _warna_ke(m._w), _cat.bind(false)); laci.tulisan("Cat kedua, %s" % Layan.rp(35000 * x), 19, Kontrol.AKSEN); laci.warna("dua", CAT.map(func(c): return c[1]), _warna_ke(m._w2), _cat.bind(true))
	laci.tulisan("Neon kolong, %s" % Layan.rp(80000 * x), 19, Kontrol.AKSEN); laci.warna("neon", NEON.map(func(c): return c[1]), int(m.mod.get("neon", 0)), _neon)
	var id := punya(m); if id: laci.tulisan("Bosan?", 19, Kontrol.AKSEN); laci.baris("jual", "Yakin dijual?" if _tawar == "jual" else "Jual kendaraan ini", "+" + Layan.rp(harga_jual(m)), _jual.bind(id))
	laci.gulir.set_deferred("scroll_vertical", g)
func _cocok(m: Kendaraan, b: String) -> bool:
	match b:
		"boks": return m.dua and m.jenis != "sport"
		"ceper": return not m.dua and m.jenis not in ["safari", "cargo"]
		"sayap": return m.jenis in SAYAP
		"knalpot": return m.jenis != "listrik"
	return true
func _warna_ke(c: Color) -> int:
	for i in CAT.size(): var d: Color = CAT[i][1]; if absf(d.r - c.r) + absf(d.g - c.g) + absf(d.b - c.b) < .02: return i
	return -1
static func ongkos_servis(m: Kendaraan) -> int: return maxi(5000, roundi(m.rusak * (900 if m.dua else 3500) / 1000.0) * 1000)
static func harga_jual(m: Kendaraan) -> int:
	var h: float = HARGA.get(m.jenis, 8000000) * .55; for b in m.mod: if BAGIAN.has(b): for i in int(m.mod[b]): h += BAGIAN[b][1][i] * kali(m) * .3
	return int(h * (1.0 - m.rusak * .004) / 5000.0) * 5000
func _servis() -> void: if bayar(ongkos_servis(sasar)): sasar.rusak = 0; u.pesan("Beres. Halus lagi suaranya.", 3); _isi_modif()
func _pasang(b: String) -> void:
	var kini: int = int(sasar.mod.get(b, 0)); if not bayar(BAGIAN[b][1][kini] * kali(sasar)): return
	sasar.mod[b] = kini + 1; sasar.pasang_mod(sasar.mod); _isi_modif()
func _lepas(b: String) -> void: sasar.mod.erase(b); sasar.pasang_mod(sasar.mod); _isi_modif()
func _neon(i: int) -> void:
	if i == int(sasar.mod.get("neon", 0)) or i > 0 and not bayar(80000 * kali(sasar)): return
	sasar.mod["neon"] = i; sasar.pasang_mod(sasar.mod); _isi_modif()
func _cat(i: int, dua: bool) -> void:
	if i == _warna_ke(sasar._w2 if dua else sasar._w) or not bayar((35000 if dua else 60000) * kali(sasar)): return
	if dua: sasar.warna_dua(CAT[i][1])
	else:
		sasar.warna(CAT[i][1])
		if u.hukum.bintang > 0:   # cat baru: polisi kehilangan jejak, asal tidak sedang melihat
			if u.hukum.terlihat(): u.pesan("Percuma dicat, polisinya masih lihat kamu.", 4)
			else: u.hukum.bersihkan(); u.pesan("Warna baru. Polisi kehilangan jejak.", 5)
		if u.hukum.lapor > 0 and not u.hukum.terlihat(): u.hukum.lapor = -1.0; u.hukum._lapor_n = 0
	_isi_modif()
func _jual(id: int) -> void:
	if _tawar != "jual": _tawar = "jual"; _isi_modif(); return
	var m := sasar; var h := harga_jual(m); laci.tutup(); var P: Array = u.dunia.D.tempat.bengkel.titik.mono; u.cerita._taruh(Vector3(P[0], P[1], P[2]) + Vector3(-1.2, 0, 1.0), P[3]); lepaskan(id); u.cerita.ubah("uang", h); u.pesan("%s terjual %s." % [Kendaraan.SIFAT[m.jenis][0], Layan.rp(h)], 5); m.queue_free()
func lepaskan(id: int) -> void: var k = K.get(id); K.erase(id); G = G.filter(func(g): return g.id != id); if k: u.parkir.erase(k); if u.dekat == k: u.dekat = null
func _selesai() -> void: sasar = null; if _pajang: _pajang.queue_free(); _pajang = null
# ---- toko kendaraan bekas dan garasi ----
func buka_toko() -> void: laci = Laci.buka(u, "Bengkel Cak Mono"); laci.ditutup.connect(_selesai); _isi_toko()
func _isi_toko() -> void:
	sasar = null; if _pajang: _pajang.queue_free(); _pajang = null
	laci.balik = Callable(); laci.kosong(); laci.judul("Bengkel Cak Mono", "\"Mau modif, bawa masuk kendaraannya. Mau beli, tinggal tunjuk.\"\nUangmu %s" % Layan.rp(int(u.cerita.V.uang))); laci.baris("garasi", "Garasimu", "%d kendaraan" % G.size(), isi_garasi.bind(true)); laci.tulisan("Kendaraan bekas", 19, Kontrol.AKSEN)
	for j in HARGA: laci.baris(j, Kendaraan.SIFAT[j][0], Layan.rp(HARGA[j]), _lihat.bind(j))
func _tempat_pajang() -> Array: var t: Array = u.dunia.D.tempat.bengkel.titik.masuk; return [Vector3(t[0], t[1], t[2]), t[3]]
func _lihat(j: String) -> void:
	if _pajang: _pajang.queue_free()
	var T := _tempat_pajang(); _pajang = Kendaraan.buat(j, u.dunia.gabung, CAT[HARGA.keys().find(j) % CAT.size()][1]); u.add_child(_pajang); _pajang.warna_dua(Kendaraan.warna_dua_acak(j, RandomNumberGenerator.new())); _pajang.global_position = T[0]; _pajang.rotation.y = T[1]; sasar = _pajang; _putar = T[1] + 2.4; _isi_beli(j)
func _isi_beli(j: String) -> void:
	var sf: Array = Kendaraan.SIFAT[j]; laci.balik = _isi_toko; laci.kosong(); laci.judul(sf[0], "%s\nUangmu %s" % [Layan.rp(HARGA[j]), Layan.rp(int(u.cerita.V.uang))]); laci.tulisan("Laju tertinggi  %d km/jam" % roundi(sf[1] * 3.6)); laci.tulisan("Tarikan  %s" % "●".repeat(clampi(roundi(sf[2] / 1.6), 1, 6))); laci.tulisan("Cengkeraman  %s" % "●".repeat(clampi(roundi(sf[4] / 1.9), 1, 6)))
	laci.baris("beli", "Beli", Layan.rp(HARGA[j]), _beli.bind(j)); laci.tulisan("Pilih warna", 19, Kontrol.AKSEN); laci.warna("cat", CAT.map(func(c): return c[1]), _warna_ke(_pajang._w), func(i): _pajang.warna(CAT[i][1]); _isi_beli(j))
func _beli(j: String) -> void:
	if not bayar(HARGA[j]): return
	var k := _pajang; _pajang = null; k.keras(true); k.reset_physics_interpolation(); if k.dua: k.miring.rotation.x = -.12
	u.parkir.append(k); daftarkan(k); laci.tutup(); u.cerita.ubah("nama", 1); u.takdir.periksa.call_deferred(); u.pesan("%s sekarang punyamu. Kalau ditinggal jauh, panggil lewat HP." % Kendaraan.SIFAT[j][0], 6)
func isi_garasi(dari_toko := false, L: Laci = null) -> void:
	if L: laci = L
	laci.kosong(); laci.judul("Garasi", "Kendaraan milikmu tetap ada di tempat terakhir kamu tinggal." if G.size() else "Belum punya kendaraan. Bengkel Cak Mono jual kendaraan bekas."); _catat()
	if dari_toko: laci.balik = _isi_toko
	var q: Vector3 = u.pemain.global_position
	for g in G:
		var j := Vector2(q.x - g.p[0], q.z - g.p[2]).length(); laci.tulisan("%s, %s%s" % [Kendaraan.SIFAT[g.j][0], "di sini" if j < 40 else Angkutan.jarak_teks(j) + " dari sini", ", rusak %d%%" % g.rusak if g.get("rusak", 0) > 5 else ""], 19); var o := ongkos_antar(g); laci.baris("antar%d" % g.id, "Derek dan servis di tempat" if g.get("rusak", 0) >= 55 else "Antar ke sini", Layan.rp(o), _panggil.bind(g.id, o), j < 40 and g.get("rusak", 0) < 55 or u.pemain.motor != null)
static func ongkos_antar(g: Dictionary) -> int: return (15000 if Kendaraan.RODA[g.j].size() == 2 else 40000) + (roundi(float(g.rusak)) * (900 if Kendaraan.RODA[g.j].size() == 2 else 3500) if g.get("rusak", 0) >= 55 else 0)
func _panggil(id: int, o: int) -> void:
	var T = _tepi_jalan(); if T == null: u.pesan("Montirnya tidak bisa masuk ke sini. Keluar ke jalan dulu.", 4); return
	if not bayar(o): return
	for g in G: if g.id == id and g.get("rusak", 0) >= 55: g.rusak = 0; if K.has(id): K[id].rusak = 0
	laci.tutup(); await u.gelapkan(); u.nasib.maju(.25); antar(id, T[0], T[1]); u.pesan("Montir Cak Mono sudah mengantar kendaraanmu.", 4); await u.terangkan()
func _tepi_jalan() -> Variant:   # tempat kosong di dekat pemain yang selevel dengan kakinya
	var P: Vector3 = u.pemain.global_position; if not u.get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(P + Vector3(0, 1, 0), P + Vector3(0, 20, 0), 32)).is_empty(): return null
	for r: float in [3.2, 4.6, 6.5, 9.0]:
		for a in 12:
			var h: float = u.pemain.hadap + a * TAU / 12; var Q := P + Vector3(sin(h), 0, cos(h)) * r; Q.y = u.dunia.tinggi_di(Q.x, Q.z, P.y + .5); if absf(Q.y - P.y) > .5: continue
			var s := PhysicsShapeQueryParameters3D.new(); var b := BoxShape3D.new(); b.size = Vector3(4.8, 1.2, 2.2); s.shape = b; s.collision_mask = 2 | 16; s.transform = Transform3D(Basis(Vector3.UP, h), Q + Vector3(0, .95, 0)); if u.get_world_3d().direct_space_state.intersect_shape(s, 1).is_empty(): return [Q, h]
	return null
## kendaraan curian yang ada di dekat penadah
func curian_dekat(P: Vector3) -> Kendaraan:
	for k in u.parkir: if is_instance_valid(k) and k.has_meta("curian") and HARGA.has(k.jenis) and k.global_position.distance_to(P) < 14.0: return k
	return null
func jual_curian(k: Kendaraan) -> void:
	var h := int(harga_jual(k) * .35 / 5000.0) * 5000; u.parkir.erase(k); if u.dekat == k: u.dekat = null
	k.queue_free(); u.cerita.ubah("uang", h); u.cerita.ubah("jahat", 3); u.takdir.tambah("jual"); u.pesan("Laku %s. Jangan tanya larinya ke mana." % Layan.rp(h), 5)
# ---- kamera di bengkel ----
func kamera(dt: float) -> bool:
	if laci == null or not is_instance_valid(laci) or u.pilih_ != laci: return false
	if sasar == null or not is_instance_valid(sasar):
		if not u.di_titik("bengkel", "mono", 4.0): return false
		var T: Dictionary = u.dunia.D.tempat.bengkel.titik; var M := Vector3(T.mono[0], T.mono[1] + 1.45, T.mono[2]); var d := Vector3(T.masuk[0], M.y, T.masuk[2]) - M; var K_ := M + d.normalized().rotated(Vector3.UP, .35) * 2.5; u.kamera.fov = 46; u.kamera.global_transform = Transform3D(Basis.IDENTITY, K_).looking_at(M); u.kamera.global_position += u.kamera.global_basis.x * .62; return true
	_putar += dt * .10; var j: float = 2.7 if sasar.dua else 3.4 + Kendaraan.PANJANG[sasar.jenis] * 1.05; var P := sasar.get_global_transform_interpolated().origin + Vector3(0, .62 if sasar.dua else .75, 0); var ke := P + Vector3(cos(_putar), .32, -sin(_putar)) * j
	var h := get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(P, ke, 2 | 32, [sasar.tubuh.get_rid()] if sasar.tubuh else [])); if h: ke = P + (ke - P) * maxf(.55, (h.position.distance_to(P) - .2) / ke.distance_to(P))
	u.kamera.fov = 46; u.kamera.global_transform = Transform3D(Basis.IDENTITY, ke).looking_at(P); u.kamera.global_position += u.kamera.global_basis.x * (j * .24); return true
