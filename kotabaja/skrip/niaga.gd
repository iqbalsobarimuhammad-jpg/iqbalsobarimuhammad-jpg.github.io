class_name Niaga extends Node3D
## Uang di kota: ATM, usaha yang bisa dibeli dan menghasilkan tiap hari, rumah singgah, toko baju, pangkas rambut, dan penjaganya.
## Letak dicari alat uji `cari_kios` (tanah kosong di belakang trotoar), menghadap jalan. [jenis, x, z, tinggi, arah, nama, warna lis, warna dinding]
const TOKO := {
	"atm_l": ["atm", 81.72, -54.11, 0.0, -2.838, "ATM Bundaran", 0, 0], "atm_m": ["atm", 1131.25, 590.8, 0.0, -1.948, "ATM Masjid Agung", 0, 0], "atm_c": ["atm", 1903.39, 987.73, 0.0, 1.028, "ATM Cilegon Center", 0, 0], "atm_u": ["atm", -440.54, -778.17, 0.0, -2.516, "ATM Kampus", 0, 0], "atm_t": ["atm", -1496.8, -2283.72, 0.0, .836, "ATM Terminal", 0, 0], "atm_a": ["atm", -6431.49, 2644.49, 0.0, -.088, "ATM Pantai", 0, 0], "atm_k": ["atm", -2412.86, -603.01, 0.0, 0.0, "ATM Kawasan", 0, 0],
	"baju_m": ["baju", 1232.57, 665.66, 0.0, 1.186, "Distro Tirtayasa", 1, 1], "baju_c": ["baju", 1786.49, 917.83, 0.0, .991, "Butik Cilegon", 2, 2], "baju_t": ["baju", -1463.15, -2241.62, 0.0, .577, "Baju Pelabuhan", 3, 1],
	"pangkas_m": ["pangkas", 864.41, 492.27, 0.0, 1.086, "Pangkas Rambut Asgar", 4, 2], "pangkas_t": ["pangkas", -1433.82, -2136.6, 0.0, -.008, "Pangkas Rambut Merak", 5, 1],
	"cuci": ["usaha", -117.55, -51.59, 0.0, 1.369, "Cuci Motor Kinclong", 3, 1], "kopi_t": ["usaha", -1404.88, -2158.9, 0.0, 3.126, "Warung Kopi Terminal", 6, 2], "konter": ["usaha", 1438.9, 720.2, 0.0, -1.97, "Konter Pulsa Berkah", 5, 1], "laundry_u": ["usaha", -427.07, -714.04, 0.0, .629, "Laundry Kampus", 7, 1], "kelontong_k": ["usaha", -2645.42, 68.35, 0.0, -1.483, "Kelontong Kawasan", 8, 2], "warung_a": ["usaha", -6396.3, 2204.63, 0.0, -.177, "Warung Ikan Bakar", 1, 2],
	"kos_u": ["huni", -496.01, -803.11, 0.0, .598, "Kos Kampus", 5, 3], "petak_t": ["huni", -1421.76, -1930.69, 0.0, 2.646, "Kontrakan Merak", 8, 2], "vila_a": ["huni", -6428.81, 2470.41, 0.0, .012, "Rumah Pantai Anyer", 3, 1]}
const LIS := [Color(.02, .22, .48), Color(.62, .10, .05), Color(.10, .10, .12), Color(.02, .32, .42), Color(.50, .05, .05), Color(.05, .20, .50), Color(.28, .13, .05), Color(.10, .42, .48), Color(.06, .34, .14)]
const CAT := [Color(.72, .74, .77), Color(.74, .72, .66), Color(.70, .58, .42), Color(.42, .60, .52)]
## harga beli dan hasil bersih sehari
const USAHA := {"cuci": [1800000, 240000], "kopi_t": [2400000, 320000], "konter": [3600000, 470000], "laundry_u": [4200000, 540000], "kelontong_k": [6500000, 820000], "warung_a": [9500000, 1150000]}
const HUNI := {"kos_u": 2500000, "petak_t": 4000000, "vila_a": 35000000}
const IKON := {"atm": ["Rp", Color(.04, .36, .62)], "baju": ["BJ", Color(.60, .16, .42)], "pangkas": ["CR", Color(.45, .10, .10)], "usaha": ["U", Color(.42, .30, .06)], "huni": ["K", Color(.20, .38, .16)]}
const HARI_PENUH := 5.0   # uang usaha yang tidak diambil berhenti menumpuk sesudah sekian hari
class Kios:
	var id := ""; var j := ""; var g: Node3D; var pintu: Node3D; var badan_pintu: CollisionShape3D; var papan: Node3D; var lampu: OmniLight3D; var o: Orang; var buka := true; var P := Vector3.ZERO; var T := Transform3D(); var kaget := 0.0; 
var u: Node; var K := {}; var _t := 0.0; var laci: Laci; var acak := RandomNumberGenerator.new()
func siap(ut: Node) -> void:
	u = ut; acak.seed = 21
	for id in TOKO: _bangun(id)
	segar()
static func label(t: String, p: Vector3, uk: float, w: Color, lebar := 0.0, ry := PI / 2) -> Label3D:   # uk = tinggi huruf dalam meter; menghadap +x
	var l := Label3D.new(); l.text = t; l.font_size = 72; l.outline_size = 0; l.pixel_size = uk / 52.0; l.modulate = w; l.double_sided = false; l.position = p; l.rotation.y = ry; l.visibility_range_end = 110.0; l.line_spacing = -8
	if lebar > 0: var n := ThemeDB.fallback_font.get_string_size(t.split("\n")[0], 0, -1, 72).x * l.pixel_size; if n > lebar: l.pixel_size *= lebar / n
	return l
func _jaring(n: String, ke: Node3D, a: Array) -> MeshInstance3D:
	var m := MeshInstance3D.new(); m.mesh = load("res://aset/gabung/kios_%s.res" % n); m.material_override = u.dunia.gabung; m.visibility_range_end = 190.0 if n in ["kios", "petak", "atm", "rolling"] else 70.0; ke.add_child(m)
	m.set_instance_shader_parameter("w_utama", CAT[a[7]]); m.set_instance_shader_parameter("w_dua", LIS[a[6]]); return m
func _bangun(id: String) -> void:
	var a: Array = TOKO[id]; var k := Kios.new(); k.id = id; k.j = a[0]; k.g = Node3D.new(); k.g.name = id; add_child(k.g); K[id] = k; k.P = Vector3(a[1], a[3], a[2]); k.g.position = k.P - Vector3(0, .19 if k.j == "huni" else .10, 0); k.g.rotation.y = a[4]; k.T = Transform3D(Basis(Vector3.UP, a[4]), k.P)
	var b := StaticBody3D.new(); b.collision_layer = 2; b.collision_mask = 0; k.g.add_child(b); var atap := StaticBody3D.new(); atap.collision_layer = 32; atap.collision_mask = 0; k.g.add_child(atap)
	match k.j:
		"atm":
			_jaring("atm", k.g, a); _kotak(b, Vector3(-.91, 1.3, 0), Vector3(.12, 2.6, 1.9)); for s in [1, -1]: _kotak(b, Vector3(0, 1.3, s * .92), Vector3(1.9, 2.6, .08))
			_kotak(b, Vector3(-.55, 1.0, 0), Vector3(.7, 2.0, .8)); _kotak(atap, Vector3(0, 2.6, 0), Vector3(2, .1, 2)); k.g.add_child(label("ATM", Vector3(1.075, 2.47, 0), .30, Color.WHITE)); k.g.add_child(label("BANK KOTA BAJA", Vector3(-.21, 1.80, 0), .055, Color.WHITE))
		"huni":
			_jaring("petak", k.g, a); _kotak(b, Vector3(0, 1.5, 0), Vector3(4.0, 3.0, 4.8)); k.g.add_child(label(a[5], Vector3(2.03, 2.62, -.75), .16, Color(.12, .12, .14), 2.6)); k.papan = _papan(k.g, Vector3(3.2, .19, -1.25), HUNI[id])
		_:
			_jaring("kios", k.g, a); _jaring("isi_" + k.j, k.g, a); _kotak(b, Vector3(-1.54, 1.4, 0), Vector3(.14, 2.8, 4.4)); for s in [1, -1]: _kotak(b, Vector3(0, 1.4, s * 2.13), Vector3(3.2, 2.8, .16))
			if k.j == "usaha": _kotak(b, Vector3(.75, .6, .75), Vector3(.6, 1.2, 2.3)); _kotak(b, Vector3(-1.2, 1.0, 0), Vector3(.7, 2.0, 4.2))
			elif k.j == "baju": _kotak(b, Vector3(.72, .6, -1.25), Vector3(.6, 1.2, 1.3)); _kotak(b, Vector3(-1.25, .6, .3), Vector3(.5, 1.2, 3.0)); _kotak(b, Vector3(0, .8, 1.9), Vector3(2.4, 1.6, .4)); _kotak(b, Vector3(.55, .6, .55), Vector3(.35, 1.2, .35))
			else: _kotak(b, Vector3(-1.3, .5, .1), Vector3(.4, 1.0, 3.2)); for z in [.95, -.75]: _kotak(b, Vector3(-.3, .5, z), Vector3(.8, 1.0, .7))
			_kotak(atap, Vector3(0, 3.0, 0), Vector3(3.3, .1, 4.5)); k.g.add_child(label(a[5], Vector3(1.765, 2.97, 0), .36, LIS[a[6]] * .8, 4.0))
			k.pintu = Node3D.new(); k.g.add_child(k.pintu); _jaring("rolling", k.pintu, a); k.badan_pintu = _kotak(b, Vector3(1.5, 1.4, 0), Vector3(.12, 2.8, 4.2)); if k.j == "usaha": k.papan = _papan(k.g, Vector3(2.1, .10, -1.75), USAHA[id][0])
	k.lampu = OmniLight3D.new(); k.lampu.omni_range = 5.0; k.lampu.light_energy = 1.1; k.lampu.light_color = Color(1, .95, .86); k.lampu.shadow_enabled = false; k.lampu.position = Vector3(.2 if k.j != "huni" else 3.0, 2.3, 0); k.lampu.visible = false; k.g.add_child(k.lampu)
static func _kotak(b: StaticBody3D, p: Vector3, z: Vector3) -> CollisionShape3D: var s := CollisionShape3D.new(); var q := BoxShape3D.new(); q.size = z; s.shape = q; s.position = p; b.add_child(s); return s
func _papan(ke: Node3D, p: Vector3, harga: int) -> Node3D:
	var g := Node3D.new(); g.position = p; ke.add_child(g); _jaring("papan", g, [0, 0, 0, 0, 0, "", 0, 0]); g.add_child(label("DIJUAL", Vector3(.062, 1.32, 0), .22, Color(.65, .04, .03))); g.add_child(label(Layan.rp(harga), Vector3(.062, 1.03, 0), .15, Color(.08, .08, .10), 1.15)); return g
# ---------------------------------------------------------------- simpanan: V.bank (rupiah), V.punya {id: {"t": jam terakhir diambil, "lv": 1..3}}
func tulis(k: String, v) -> void: for W in [u.cerita.V, u.cerita.V0]: W[k] = v.duplicate(true) if v is Dictionary else v
func punya(id: String) -> bool: return u.cerita.V.punya.has(id)
func bank() -> int: return int(u.cerita.V.bank)
func kekayaan() -> int: return int(u.cerita.V.uang) + bank()
func nilai_usaha() -> int:
	var n := 0; for id in u.cerita.V.punya: n += int(USAHA[id][0] if USAHA.has(id) else HUNI.get(id, 0))
	return n
## bayar belanjaan: dompet dulu, sisanya dari kartu bank
func bayar(n: int) -> bool:
	if kekayaan() < n: u.pesan("Uangmu kurang. Butuh %s." % Layan.rp(n), 3); return false
	var d := mini(n, int(u.cerita.V.uang)); u.cerita.bayar(d); if n > d: u.cerita.ubah("bank", -(n - d))
	return true
func uangmu() -> String: return "Dompet %s    Bank %s" % [Layan.rp(int(u.cerita.V.uang)), Layan.rp(bank())]
func hasil_sehari(id: String) -> int: return int(USAHA[id][1] * (1.0 + .4 * (int(u.cerita.V.punya[id].lv) - 1))) if punya(id) else int(USAHA[id][1])
func terkumpul(id: String) -> int: return int(clampf((u.nasib.total() - float(u.cerita.V.punya[id].t)) / 24.0, 0, HARI_PENUH) * hasil_sehari(id) / 1000.0) * 1000
func segar() -> void:   # sesudah membeli atau memuat simpanan
	for id in K: if K[id].papan: K[id].papan.visible = not punya(id)
# ---------------------------------------------------------------- tiap saat
func _tutup(k: Kios) -> bool: var t := float(u.cerita.V.jalanan.get("r_" + k.id, -999.0)); return u.nasib.total() - t < 48.0 and u.nasib.total() >= t   # habis dirampok, dua hari digaris polisi
func jam_buka(k: Kios) -> bool: return u.nasib.jam >= 7.0 and u.nasib.jam < 22.0 and not _tutup(k)
func _process(dt: float) -> void:
	if u == null or u.kontrol == null: return
	_t -= dt; if _t <= 0: _t = .4; _periksa()
	if merampok != "": _isi_tas(dt)
	for id in K:
		var k: Kios = K[id]; if k.pintu: var y := 2.62 if k.buka else 0.0; if absf(k.pintu.position.y - y) > .01: k.pintu.position.y = move_toward(k.pintu.position.y, y, dt * 1.6); k.pintu.visible = k.pintu.position.y < 2.5
		if k.o: k.kaget = maxf(0, k.kaget - dt); k.o.luwes.angkat = move_toward(k.o.luwes.angkat, 1.0 if k.kaget > 0 else 0.0, dt * 3.5)
func _periksa() -> void:
	var P: Vector3 = u.pemain.global_position
	for id in K:
		var k: Kios = K[id]; var d := k.P.distance_to(P); k.lampu.visible = u.gelap and d < 70.0 and (k.j in ["atm", "huni"] or k.buka); if k.j in ["atm", "huni"]: continue
		k.buka = jam_buka(k) or (k.buka and (k.kaget > 0 or d < 4.0) and d < 14.0); k.badan_pintu.disabled = k.buka
		if d < 48.0 and k.buka and k.o == null: _penjaga(k)
		elif k.o and (d > 60.0 or (not k.buka and d > 8.0)): k.o.queue_free(); k.o = null
func _penjaga(k: Kios) -> void:
	acak.seed = hash(k.id); var pr: bool = k.id in ["baju_c", "laundry_u", "kopi_t", "baju_t"]; var o := Orang.buat(Orang.warga(("rp_wanita" if pr else ["rp_pria1", "rp_pria2", "bapak"][acak.randi() % 3])), u.dunia.gabung, acak); k.o = o; k.g.add_child(o)
	o.position = {"usaha": Vector3(.12, .13, .75), "baju": Vector3(.18, .13, -1.25), "pangkas": Vector3(.25, .13, .10)}[k.j]; o.rotation.y = PI / 2; o.A.active = true; o.luwes.active = true; o.main_("Diam", 1.0, 0); o.reset_physics_interpolation()
## kios yang bisa diajak bicara dari tempat pemain berdiri
func dekat() -> Kios:
	var P: Vector3 = u.pemain.global_position
	for id in K:
		var k: Kios = K[id]; if k.P.distance_squared_to(P) > 30.0: continue
		var l := k.T.affine_inverse() * P
		match k.j:
			"atm": if l.x > -.4 and l.x < 1.9 and absf(l.z) < 1.1: return k
			"huni": if l.x > 1.8 and l.x < 4.0 and l.z > -2.0 and l.z < 2.4: return k
			_: if l.x > -.2 and l.x < 3.0 and absf(l.z) < 2.3: return k
	return null
func aksi() -> Array:
	var k := dekat(); if k == null: return []
	if k.j == "atm": return ["ATM", atm]
	if k.j == "huni": return ["Masuk", rumah.bind(k.id)] if punya(k.id) else ["Beli", tawarkan.bind(k.id)]
	if not k.buka or _tutup(k) or merampok != "": return []
	if u.kelahi.pakai != "" and not punya(k.id): return ["Rampok", tanya_rampok.bind(k.id)]
	if k.j == "usaha": return ["Usaha", usaha.bind(k.id)] if punya(k.id) else ["Beli", tawarkan.bind(k.id)]
	return ["Belanja", u.gaya.toko.bind(k.id)] if k.j == "baju" else ["Pangkas", u.gaya.pangkas.bind(k.id)]
# ---------------------------------------------------------------- merampok: senjata di tangan, kasir angkat tangan, tas diisi pelan-pelan
var merampok := ""; var _tas := 0.0; var _kas := 0; const LAMA_TAS := 7.0
func tanya_rampok(id: String) -> void:
	var n: String = TOKO[id][5]; var O := [["Rampok", rampok.bind(id)], ["Tidak jadi", func(): pass]]; if USAHA.has(id): O.insert(1, ["Beli tokonya", tawarkan.bind(id)])
	u.pilihan(n, "Kasirnya melihat %s di tanganmu. Kalau diteruskan, polisi pasti datang." % Kelahi.ISI[u.kelahi.pakai][0].to_lower(), O)
func rampok(id: String) -> void:
	var k: Kios = K[id]; if k.o == null or _tutup(k): return
	merampok = id; _tas = 0; _kas = {"baju": randi_range(35, 70), "pangkas": randi_range(12, 26)}.get(k.j, 0) * 10000; if k.j == "usaha": _kas = int(USAHA[id][1] * randf_range(1.0, 1.6) / 10000.0) * 10000
	k.kaget = 20.0; k.o.luwes.active = true; u.pesan("\"Ambil, ambil! Jangan sakiti saya!\" Tetap di dalam sampai tasnya penuh.", 5); u.pejalan.takut(k.P, 34.0); if randf() < .5: u.hukum.salah(6, 4, k.P, 2, true, "Kasirnya sempat pencet alarm!")
func _isi_tas(dt: float) -> void:
	var k: Kios = K[merampok]; var S: Sampingan = u.sampingan; if u.berhenti(): return
	var dalam: bool = u.pemain.motor == null and k.P.distance_to(u.pemain.global_position) < 4.2 and not u.hukum._sidang and not u.nasib.pingsan_; _tas = minf(_tas + dt / LAMA_TAS, 1.0); S.judul = "Mengisi tas"; S.isi = Layan.rp(int(_kas * _tas / 1000.0) * 1000); S.bagian = _tas
	if _tas < 1.0 and dalam: return
	var n := int(_kas * _tas / 1000.0) * 1000; var id := merampok; merampok = ""; S.judul = ""; S.isi = ""; S.bagian = -1; k.kaget = 6.0; if u.hukum._sidang or u.nasib.pingsan_: n = 0
	S.catat("r_" + id, u.nasib.total()); S.catat("rampok", S.jumlah("rampok") + 1); u.cerita.ubah("uang", n); u.hukum.salah(10, 9, k.P, 3 if u.kelahi.api() else 2, true); u.hukum.lapor = minf(u.hukum.lapor, 1.5); u.radio.kabar("rampok", TOKO[id][5]); u.pesan("Dapat %s. Lari!" % Layan.rp(n), 4)
# ---------------------------------------------------------------- ATM
func atm() -> void:
	if u.hukum.bintang > 0: u.pesan("Jangan sekarang, polisi lagi nyari kamu.", 3); return
	laci = Laci.buka(u, "ATM Bank Kota Baja"); _isi_atm()
func _isi_atm() -> void:
	var V: Dictionary = u.cerita.V; laci.kosong(); laci.judul("ATM Bank Kota Baja", uangmu()); laci.tulisan("Setor", 19, Kontrol.AKSEN); var g := int(V.uang)
	for n in [100000, 500000, 2000000]: laci.baris("s%d" % n, "Setor " + Layan.rp(n), "", geser.bind(n), g < n)
	laci.baris("s_semua", "Setor semua", Layan.rp(g), geser.bind(g), g <= 0); laci.tulisan("Tarik", 19, Kontrol.AKSEN)
	for n in [100000, 500000, 2000000]: laci.baris("t%d" % n, "Tarik " + Layan.rp(n), "", geser.bind(-n), bank() < n)
	laci.baris("t_semua", "Tarik semua", Layan.rp(bank()), geser.bind(-bank()), bank() <= 0); laci.tulisan("Uang di bank aman kalau kamu tertangkap, dicegat preman, atau masuk rumah sakit. Bayar kendaraan, usaha, dan baju otomatis pakai kartu kalau dompet kurang.", 16)
func geser(n: int) -> void:   # n > 0 setor, n < 0 tarik
	if n > int(u.cerita.V.uang) or -n > bank(): return
	u.cerita.ubah("uang", -n); u.cerita.ubah("bank", n); if laci and is_instance_valid(laci): _isi_atm()
# ---------------------------------------------------------------- membeli dan mengurus
func tawarkan(id: String) -> void:
	var n: String = TOKO[id][5]; if USAHA.has(id): var h: Array = USAHA[id]; u.pilihan(n, "Dijual %s. Untung bersih sekitar %s sehari, menumpuk sampai lima hari, kamu yang ambil sendiri ke sini.\n%s" % [Layan.rp(h[0]), Layan.rp(h[1]), uangmu()], [["Beli  " + Layan.rp(h[0]), beli.bind(id)], ["Lihat-lihat saja", func(): pass]])
	else: u.pilihan(n, "Dijual %s. Jadi tempat tidur, menyimpan permainan, dan ganti baju.\n%s" % [Layan.rp(HUNI[id]), uangmu()], [["Beli  " + Layan.rp(HUNI[id]), beli.bind(id)], ["Pikir dulu", func(): pass]])
func beli(id: String) -> void:
	if punya(id) or not bayar(USAHA[id][0] if USAHA.has(id) else HUNI[id]): return
	var d: Dictionary = u.cerita.V.punya.duplicate(true); d[id] = {"t": u.nasib.total(), "lv": 1}; tulis("punya", d); segar(); u.pesan("%s sekarang punyamu." % TOKO[id][5], 5); u.radio.kabar("beli", TOKO[id][5]); if not u.cerita.terikat(): u.cerita.simpan_bebas()
func usaha(id: String) -> void:
	if u.hukum.bintang > 0: u.pesan("Beresin dulu urusan sama polisi.", 3); return
	laci = Laci.buka(u, TOKO[id][5]); _isi_usaha(id)
func _isi_usaha(id: String) -> void:
	var d: Dictionary = u.cerita.V.punya[id]; var n := terkumpul(id); var lv := int(d.lv); laci.kosong(); laci.judul(TOKO[id][5], uangmu()); laci.baris("ambil", "Ambil uang usaha", Layan.rp(n), ambil.bind(id), n <= 0); laci.tulisan("Hasil sehari %s. Tingkat %d dari 3. Uang berhenti menumpuk sesudah lima hari." % [Layan.rp(hasil_sehari(id)), lv], 17)
	if lv < 3: var h := int(USAHA[id][0] * .5); laci.baris("naik", ["Tambah barang dagangan", "Tambah pegawai"][lv - 1], Layan.rp(h), func(): if bayar(h): _atur(id, "lv", lv + 1); _isi_usaha(id)); laci.tulisan("Hasil harian naik 40 persen dari harga awal.", 16)
	laci.baris("jual", "Jual usaha ini", "+" + Layan.rp(int(USAHA[id][0] * .7)), func(): laci.tutup(); u.pilihan("Jual " + TOKO[id][5] + "?", "Kamu dapat %s, masuk ke bank." % Layan.rp(int(USAHA[id][0] * .7)), [["Jual", jual.bind(id)], ["Tidak jadi", func(): pass]]))
func _atur(id: String, k: String, v) -> void: var d: Dictionary = u.cerita.V.punya.duplicate(true); d[id][k] = v; tulis("punya", d)
func jual(id: String) -> void: u.cerita.ubah("bank", int(USAHA[id][0] * .7) + terkumpul(id)); var d: Dictionary = u.cerita.V.punya.duplicate(true); d.erase(id); tulis("punya", d); segar(); u.pesan("Terjual.", 3)
## kalau sudah menumpuk, kadang orang ormas datang minta "uang keamanan"
func ambil(id: String) -> void:
	var n := terkumpul(id); if n <= 0: return
	if n >= hasil_sehari(id) * 1.5 and randf() < .4 and not u.nasib.beku: laci.tutup(); minta(id, n); return
	terima(id, n); if laci and is_instance_valid(laci) and u.pilih_ == laci: _isi_usaha(id)
func terima(id: String, n: int) -> void: _atur(id, "t", u.nasib.total()); u.cerita.ubah("uang", n); u.pesan("Uang usaha %s masuk dompet. Ingat, setor ke ATM biar aman." % Layan.rp(n), 5)
func minta(id: String, n: int) -> void:
	var p := int(n * .25 / 1000) * 1000; u.pilihan("Barisan Putra Dermaga", "Dua orang berseragam ormas menunggu di depan %s. \"Uang keamanan bulan ini, Bos. %s. Biar usahanya lancar.\"" % [TOKO[id][5], Layan.rp(p)], [["Bayar %s" % Layan.rp(p), func(): terima(id, n - p); u.cerita.ubah("koneksi", 1)], ["Tolak. Silakan ribut", func(): terima(id, n); u.kelahi.munculkan_preman(2, false)], ["Catat namanya, lapor polisi", func(): terima(id, n if u.cerita.V.nama >= 50 else n - p); u.cerita.ubah("bukti", 1); u.pesan("Laporanmu diterima. Mereka pergi, tapi matanya menandai kamu." if u.cerita.V.nama >= 50 else "Polisi cuma mencatat. Uangnya tetap diminta.", 6)]])
func rumah(id: String) -> void:
	var k: Kios = K[id]; var P := k.T * Vector3(3.3, 0, 1.1); P.y = u.dunia.tinggi_di(P.x, P.z, P.y + .5); laci = Laci.buka(u, TOKO[id][5], "Rumah sendiri. %s jam %s." % [u.nasib.nama_hari(), u.nasib.teks_jam()])
	laci.baris("tidur", "Tidur", "%d jam" % roundi(u.nasib.lama_tidur()), func(): laci.tutup(); u.tidur([P, k.g.rotation.y])); laci.baris("simpan", "Simpan permainan", "", func(): laci.tutup(); u.simpan_di(TOKO[id][5])); laci.baris("lemari", "Lemari baju", "", func(): u.gaya.lemari(laci))
## untuk peta: [huruf, titik, nama, warna]
func tempat() -> Array:
	var L := []; for id in TOKO: var a: Array = TOKO[id]; var i: Array = IKON[a[0]]; L.append([i[0], Vector2(a[1], a[2]), a[5] + ("" if a[0] not in ["usaha", "huni"] else (" (punyamu)" if punya(id) else " (dijual)")), i[1] if a[0] not in ["usaha", "huni"] or punya(id) else Color(.36, .38, .42)])
	return L
