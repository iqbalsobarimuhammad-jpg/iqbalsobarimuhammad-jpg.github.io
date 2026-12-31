class_name Bensin extends Node3D
## Bensin semua kendaraan dan SPBU di kota. Mereknya karangan. Motor yang kehabisan bensin masih bisa didorong, mobil harus diantar bensinnya lewat HP.
## Letak dicari alat uji `cari_kios`: [x, z, arah, nama]
const SPBU := {"spbu_l": [444.4, 200.6, -2.18, "SPBU Bundaran"], "spbu_c": [1880.97, 932.67, -2.108, "SPBU Cilegon Timur"], "spbu_k": [-2376.37, -455.24, 3.102, "SPBU Kawasan"], "spbu_m": [-1417.6, -1493.41, .833, "SPBU Jalan Merak"], "spbu_t": [-1635.5, -2413.1, .819, "SPBU Pelabuhan"], "spbu_w": [-5234.88, 1326.87, -1.135, "SPBU Ciwandan"], "spbu_a": [-6380.24, 1919.34, .152, "SPBU Anyer"]}
const LITER := 10000; const WARNA := Color(.62, .06, .05)
class Pom:
	var id := ""; var T := Transform3D(); var g: Node3D; var lampu: OmniLight3D; var o: Orang
var u: Node; var K := {}; var _t := 0.0; var _isi := 0.0; var _ke := 0.0; var _ingat := 200.0; var beku := false; var acak := RandomNumberGenerator.new()
static func isi_tangki(j: String) -> float: return {"bebek": 4.0, "matic": 4.0, "listrik": 3.0, "sport": 11.0, "truk": 90.0, "tronton": 120.0, "bus": 110.0, "cargo": 70.0, "forklift": 30.0}.get(j, 40.0)
static func sejauh(j: String) -> float: return {"bebek": 26000.0, "matic": 24000.0, "listrik": 18000.0, "sport": 21000.0, "balap": 15000.0, "bullet": 16000.0, "safari": 17000.0}.get(j, 20000.0)   # meter sekali isi penuh
static func nama(m: Kendaraan) -> String: return "Baterai" if m.jenis == "listrik" else "Solar" if m.jenis in ["truk", "tronton", "bus", "forklift"] else "Bensin"
func siap(ut: Node) -> void:
	u = ut; for id in SPBU: _bangun(id)
func _bangun(id: String) -> void:
	var a: Array = SPBU[id]; var k := Pom.new(); k.id = id; k.g = Node3D.new(); k.g.name = id; add_child(k.g); K[id] = k; k.g.position = Vector3(a[0], 0, a[1]); k.g.rotation.y = a[2]; k.T = k.g.transform
	var m := MeshInstance3D.new(); m.mesh = load("res://aset/gabung/kios_spbu.res"); m.material_override = u.dunia.gabung; m.visibility_range_end = 260.0; k.g.add_child(m); m.set_instance_shader_parameter("w_utama", Color(.86, .87, .86)); m.set_instance_shader_parameter("w_dua", WARNA)
	var b := StaticBody3D.new(); b.collision_layer = 2; b.collision_mask = 0; k.g.add_child(b); var atap := StaticBody3D.new(); atap.collision_layer = 32; atap.collision_mask = 0; k.g.add_child(atap)
	Niaga._kotak(b, Vector3(0, .14, 0), Vector3(1.0, .28, 8.6)); for s in [1, -1]: Niaga._kotak(b, Vector3(0, 2.4, s * 3.2), Vector3(.36, 4.8, .36)); Niaga._kotak(b, Vector3(0, 1.1, s * 1.45), Vector3(.56, 2.2, 1.1))
	Niaga._kotak(b, Vector3(0, .6, 0), Vector3(.4, 1.2, .5)); Niaga._kotak(b, Vector3(-4.05, 1.3, -4.9), Vector3(1.05, 2.6, 2.05)); Niaga._kotak(b, Vector3(4.35, 1.7, 5.3), Vector3(.2, 3.4, 1.7)); Niaga._kotak(atap, Vector3(0, 4.98, 0), Vector3(9.2, .6, 12.4))
	for z in [-2.6, 2.6]: k.g.add_child(Niaga.label("ENERGI JAWARA", Vector3(4.645, 4.98, z), .30, Color.WHITE, 4.6))
	k.g.add_child(Niaga.label("ENERGI JAWARA", Vector3(-4.645, 4.98, 0), .30, Color.WHITE, 0, -PI / 2))
	for s in [1, -1]: k.g.add_child(Niaga.label("JAWARA 90   10.000\nSOLAR   10.000\nCAS LISTRIK   ada", Vector3(4.445 if s > 0 else 4.255, 2.28, 5.3), .14, Color(.08, .08, .10), 1.35, PI / 2 * s)); k.g.add_child(Niaga.label("ENERGI JAWARA", Vector3(4.445 if s > 0 else 4.255, 3.18, 5.3), .15, Color.WHITE, 1.5, PI / 2 * s))
	k.g.add_child(Niaga.label("KASIR", Vector3(-3.50, 2.42, -4.9), .11, Color.WHITE)); k.lampu = OmniLight3D.new(); k.lampu.omni_range = 11.0; k.lampu.light_energy = 2.2; k.lampu.light_color = Color(1, .97, .90); k.lampu.shadow_enabled = false; k.lampu.position = Vector3(0, 4.3, 0); k.lampu.visible = false; k.g.add_child(k.lampu)
func _petugas(k: Pom) -> void:
	acak.seed = hash(k.id); k.o = Orang.buat(Orang.warga(["rp_pria1", "rp_pria2", "rp_wanita"][acak.randi() % 3]), u.dunia.gabung, acak); k.g.add_child(k.o); k.o.position = Vector3(.82, .10, 2.55); k.o.rotation.y = PI / 2; k.o.A.active = true; k.o.luwes.active = true; k.o.main_("Diam", 1.0, 0); k.o.reset_physics_interpolation()
func _process(dt: float) -> void:
	if u == null or u.kontrol == null: return
	_t -= dt; if _t > 0: return
	_t = .5; var P: Vector3 = u.pemain.global_position
	for id in K:
		var k: Pom = K[id]; var d := k.T.origin.distance_to(P); k.lampu.visible = u.gelap and d < 90.0
		if d < 50.0 and k.o == null: _petugas(k)
		elif d > 65.0 and k.o: k.o.queue_free(); k.o = null
## bensin berkurang menurut jarak dan tarikan gas
func _physics_process(dt: float) -> void:
	if u == null or u.kontrol == null: return
	var p: Pemain = u.pemain; var m := p.motor
	if m == null: _isi = 0; return
	if m.bensin < 0: m.bensin = 100.0 if m.has_meta("milik") or m.has_meta("cerita") else acak.randf_range(24.0, 95.0)
	if _isi > 0:   # sedang diisi: kendaraan ditahan di tempat
		p.laju = 0; _isi = maxf(0, _isi - dt); m.bensin = move_toward(m.bensin, _ke, dt * 45.0); if _isi == 0: m.bensin = _ke; u.pesan("%s %d%%. Hati-hati di jalan." % [nama(m), roundi(m.bensin)], 3)
		return
	if beku or u.nasib.beku or m.bensin <= 0 or u.angkutan.di_atas() or (u.cerita.aktif and m.has_meta("cerita")): return
	var lama := m.bensin; m.bensin = maxf(0, m.bensin - (absf(p.laju) * (1.0 + .35 * p.gas) + (.35 if p.gas > 0 else .06)) * dt / sejauh(m.jenis) * 100.0 / 1.2)
	if lama > 15.0 and m.bensin <= 15.0: u.pesan("%s tinggal sedikit. Yang terdekat %s." % [nama(m), terdekat(p.global_position)[0]], 5)
	elif m.bensin <= 0: u.pesan("%s habis. %s" % [nama(m), "Dorong pelan-pelan ke SPBU, atau pesan antar lewat HP." if m.dua else "Pesan antar bensin lewat HP."], 7)
func terdekat(P: Vector3) -> Array:
	var d := 1e9; var n := ""; var q := Vector2.ZERO; for id in SPBU: var a := Vector2(SPBU[id][0], SPBU[id][1]); var j := a.distance_to(Vector2(P.x, P.z)); if j < d: d = j; n = SPBU[id][3]; q = a
	return ["%s, %s" % [n, Angkutan.jarak_teks(d)], q, n]
func tempat() -> Array: return SPBU.values().map(func(a): return ["SP", Vector2(a[0], a[1]), a[3], Color(.66, .10, .06)])
# ---- tombol ----
func aksi() -> Array:
	var p: Pemain = u.pemain
	for id in K:
		var k: Pom = K[id]; if k.T.origin.distance_squared_to(p.global_position) > 110.0: continue
		var l := k.T.affine_inverse() * p.global_position
		if p.motor: return ["Isi " + nama(p.motor).to_lower(), buka] if _isi <= 0 and absf(p.laju) < 1.2 and p.motor.bensin < 98.0 and absf(l.x) > .6 and absf(l.x) < 5.4 and absf(l.z) < 5.6 else []
		if l.x > -3.6 and l.x < -1.6 and absf(l.z + 4.9) < 1.7: return ["Belanja", warung]
	return []
func warung() -> void: u.pilihan("Kasir SPBU", u.niaga.uangmu(), [["Roti dan kopi botol   Rp14.000", u.nasib.makan.bind(14000, 24.0, "roti dan kopi")], ["Mi seduh   Rp10.000", u.nasib.makan.bind(10000, 26.0, "mi seduh")]] + u._jualan_hujan() + [["Tidak jadi", func(): pass]])
static func ongkos(m: Kendaraan, n: float) -> int: return maxi(1000, roundi(n / 100.0 * isi_tangki(m.jenis) * (LITER if m.jenis != "listrik" else 4000) / 1000.0) * 1000)
func buka() -> void:
	var m: Kendaraan = u.pemain.motor; if m == null: return
	var penuh := ongkos(m, 100.0 - m.bensin); var O := [["Penuh   " + Layan.rp(penuh), isi.bind(100.0, penuh)]]
	for n in ([10000, 20000] if m.dua else [50000, 100000]): if n < penuh: O.append([Layan.rp(n), isi.bind(minf(100, m.bensin + n * 100.0 / (isi_tangki(m.jenis) * (LITER if m.jenis != "listrik" else 4000))), n)])
	O.append(["Tidak jadi", func(): pass]); u.pilihan("Energi Jawara", "\"Mulai dari nol, ya.\"\n%s %d%%    %s" % [nama(m), roundi(m.bensin), u.niaga.uangmu()], O)
func isi(ke: float, n: int) -> void:
	if u.pemain.motor == null or not u.niaga.bayar(n): return
	_ke = ke; _isi = 2.4; u._bunyi("klik")
## dipanggil dari HP waktu kehabisan di jalan
func ongkos_antar(m: Kendaraan) -> int: return ongkos(m, 25.0) + (8000 if m.dua else 30000)
func antar() -> void:
	var m: Kendaraan = u.pemain.motor if u.pemain.motor else u.dekat; if m == null or not u.niaga.bayar(ongkos_antar(m)): return
	await u.gelapkan(); u.nasib.maju(.25); m.bensin = minf(100, maxf(m.bensin, 0) + 25.0); u.pesan("%s sudah diantar. Cukup sampai SPBU." % nama(m), 4); await u.terangkan()
