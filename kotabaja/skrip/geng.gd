class_name Geng extends Node3D
## Dua geng yang berebut kota: Anak Jangkar (pelabuhan) dan Barudak Tungku (kawasan pabrik).
## Yang lolos dari bintang tiga diajak lewat telepon. Anggota dibantu waktu dikejar polisi: mobil geng mencegat, orangnya turun melawan, atau pemain dijemput ke markas.
## Rabu dan Sabtu malam kedua geng tawuran memperebutkan satu wilayah; hasilnya tetap jalan walau pemain tidak datang.
const G := {
	"jangkar": {"n": "Anak Jangkar", "p": "Jangkar", "ketua": "imas", "orang": ["tk_jangkar1", "tk_jangkar2"], "j": "safari", "w": Color(.34, .03, .04), "w2": Color(.05, .05, .055), "peta": Color(.70, .10, .12), "markas": [-1640.0, -2330.0, 3.9], "di": "markas Anak Jangkar"},
	"tungku": {"n": "Barudak Tungku", "p": "Tungku", "ketua": "wira", "orang": ["tk_tungku1", "tk_tungku2"], "j": "pikap", "w": Color(.03, .03, .035), "w2": Color(.80, .32, .02), "peta": Color(.90, .44, .05), "markas": [-1360.0, -257.0, -1.3], "di": "markas Barudak Tungku"}}
## wilayah: [nama, titik di jalan, pemilik awal]
const WILAYAH := {"pelabuhan": ["Jalan Pelabuhan Merak", Vector2(-1693.0, -2268.0), "jangkar"], "pantai": ["Pantai Anyer", Vector2(-6430.0, 2560.0), "jangkar"], "antasari": ["Simpang Antasari", Vector2(656.0, 360.0), ""], "krenceng": ["Krenceng", Vector2(-1190.0, -266.0), "tungku"], "kawasan": ["Kawasan Pabrik", Vector2(-2390.0, -590.0), "tungku"]}
const JAM := [21.0, 24.0]; const HARI_RIBUT := [2, 5]; const JATAH := 20000; const CADANGAN := 3
class Mobil:
	var x: Hukum.Unit; var A := []; var turun := false; var t := 0.0; var pergi := false; var q: Hukum.Unit = null; var tiba := false; var kabar := false; var jemput := Vector3.INF; var dari := Vector3.INF; var lama := 0.0
var u: Node; var M: Array[Mobil] = []; var T := {}; var tutup := Vector3.INF; var _t := 0.0; var _tunggu := 9.0; var _puncak := 0; var _dipanggil := false; var _sergap := 200.0; var _hari := -1; var _lama := ""; var _tamat := 0.0; var P_ := {}; var penjaga := []; var _di_markas := ""; var _undang := -1; var _jeda := 0.0
func siap(ut: Node) -> void:
	u = ut; u.hukum.lolos.connect(_lolos)
	for w in WILAYAH: var j: Vector2 = u.cerita.jaring.get_point_position(u.cerita.jaring.get_closest_point(WILAYAH[w][1])); var t: Array = _jalan_di(WILAYAH[w][1]); P_[w] = Vector3(t[2].x, 0, t[2].z) if t.size() else Vector3(j.x, 0, j.y)
func _jalan_di(q: Vector2) -> Array:   # titik lajur terdekat
	var b := []; var n := 3600.0
	for t in u.lalu.titik2.sekitar(Vector3(q.x, 0, q.y), 90.0): var d := Vector2(t[2].x, t[2].z).distance_squared_to(q); if d < n: n = d; b = t
	return b
func V(k: String): return u.cerita.V.get(k)
func atur(k: String, v) -> void: u.niaga.tulis(k, v)
func ikut() -> String: return str(u.cerita.V.get("geng", ""))
static func lawan_(g: String) -> String: return "tungku" if g == "jangkar" else "jangkar"
func pemilik(w: String) -> String: return str(u.cerita.V.geng_wilayah.get(w, WILAYAH[w][2]))
func kuasa(g: String) -> int: return WILAYAH.keys().filter(func(w): return pemilik(w) == g).size()
func percaya(n: float) -> void:
	if ikut() == "": return
	atur("geng_percaya", clampf(float(V("geng_percaya")) + n, 0, 100)); if float(V("geng_percaya")) <= 0: _dikeluarkan()
func kabari(t: String) -> void:   # pesan singkat dari ketua
	u.kisah.toast = [Gaya.sapa(u.cerita.D.tokoh[G[ikut()].ketua].nama, true), t, 8.0]; u._bunyi("klik", .9, 1.9)
func kawan(f: Kelahi.Petarung) -> bool: return f.regu != "" and f.regu == ikut() and not f.musuh
func anggota(g := "") -> Array: return u.kelahi.F.filter(func(f): return f.regu != "" and f.mode == "geng" and (g == "" or f.regu == g))
# ---------------------------------------------------------------- ajakan
func _lolos(_b: int) -> void:
	var n := _puncak; _puncak = 0; if n < 3: return
	atur("geng_lolos", int(V("geng_lolos")) + 1); if ikut() != "" or str(V("geng_tawar")) != "" or int(V("geng_khianat")) >= 2 or int(V("geng_damai")) == 1: return
	var P: Vector3 = u.pemain.global_position; var g: String = "jangkar" if P.z < -1100.0 and P.x < -500.0 or P.x < -3400.0 else ("tungku" if P.x < -640.0 else ["jangkar", "tungku"][randi() % 2]); if str(V("geng_tolak")) == g: g = lawan_(g)
	get_tree().create_timer(14.0).timeout.connect(func(): if ikut() == "": atur("geng_tawar", g))
func _ganti_geng() -> void:
	var g := ikut(); _lama = g; if g == "": return
	if float(V("geng_percaya")) <= 0: atur("geng_percaya", 20)
	atur("geng_kuasa", kuasa(g)); u.pesan("Kamu sekarang orang %s. Lihat menu Geng di HP." % G[g].n, 7); u.cerita.simpan_bebas()
func _dikeluarkan() -> void:
	var g := ikut(); kabari("Kamu nggak pernah datang waktu dibutuhin. Mulai sekarang jalan sendiri."); atur("geng_tolak", g); atur("geng", ""); atur("geng_percaya", 0); _lama = ""
func keluar() -> void:
	var g := ikut(); atur("geng_khianat", int(V("geng_khianat")) + 1); atur("geng_tolak", g); atur("geng", ""); atur("geng_percaya", 0); _lama = ""; u.pesan("Kamu keluar dari %s. Jangan lewat wilayah mereka malam-malam." % G[g].n, 7); u.cerita.simpan_bebas(); u.takdir.periksa.call_deferred()
# ---------------------------------------------------------------- menu di HP
func baris_hp(L: Laci, balik: Callable) -> void:
	if ikut() != "": L.baris("geng", "Geng", G[ikut()].n, func(): L.balik = balik; menu(L))
func menu(L: Laci) -> void:
	var g := ikut(); var p := float(V("geng_percaya")); L.kosong(); L.judul(G[g].n, "Kepercayaan %d dari 100    Wilayah %d dari %d" % [int(p), kuasa(g), WILAYAH.size()])
	var a := acara(u.nasib.hari); if a.size(): L.tulisan("Malam ini jam sembilan: tawuran di %s." % WILAYAH[a.w][0], 18, Kontrol.AKSEN); L.baris("ke", "Tunjukkan jalannya", "", func(): L.tutup(); u.tandai(P_[a.w], WILAYAH[a.w][0]))
	L.tulisan("Wilayah", 19, Kontrol.AKSEN); for w in WILAYAH: var o := pemilik(w); L.baris("w_" + w, WILAYAH[w][0], G[o].n if o != "" else "kosong", func(): L.tutup(); u.tandai(P_[w], WILAYAH[w][0]), false, o == g)
	L.tulisan("Wilayah sendiri kasih jatah %s sehari." % Layan.rp(JATAH), 16)
	if a.is_empty() and p >= 35 and int(V("geng_damai")) == 0 and u.nasib.jam < JAM[0]: for w in WILAYAH: if pemilik(w) != g: L.baris("r_" + w, "Ajak rebut " + WILAYAH[w][0], "malam ini", func(): _rencana(w); menu(L))
	L.baris("markas", "Ke markas", "", func(): L.tutup(); var m: Array = G[g].markas; u.tandai(Vector3(m[0], 0, m[1]), G[g].di))
	L.baris("keluar", "Keluar dari geng", "", func(): L.tutup(); u.pilihan("Keluar dari %s?" % G[g].n, "Mereka nggak akan lupa. Bantuan berhenti, dan kamu dianggap musuh.", [["Batal", func(): pass], ["Keluar", keluar]]))
func _rencana(w: String) -> void: atur("geng_rencana", {"hari": u.nasib.hari, "w": w}); kabari("Oke. Jam sembilan malam di %s. Kamu harus datang." % WILAYAH[w][0])
# ---------------------------------------------------------------- jadwal tawuran
func acara(h: int) -> Dictionary:
	if int(V("geng_damai")) == 1 or int(V("geng_beres")) == h: return {}
	var r: Dictionary = V("geng_rencana"); var w := ""; var s := ""
	if int(r.get("hari", -1)) == h and ikut() != "": w = r.w; s = ikut()
	elif h % 7 in HARI_RIBUT: w = WILAYAH.keys()[absi(hash("ribut%d" % h)) % WILAYAH.size()]; s = lawan_(pemilik(w)) if pemilik(w) != "" else "tungku"
	if w == "" or pemilik(w) == s: return {}
	return {"w": w, "serang": s, "jaga": lawan_(s)}
func jamnya() -> bool: return u.nasib.jam >= JAM[0] and u.nasib.jam < JAM[1]
func _hasil(w: String, menang: String, hadir: bool, h: int) -> void:
	atur("geng_beres", h); var d: Dictionary = V("geng_wilayah").duplicate(); d[w] = menang; atur("geng_wilayah", d); var g := ikut(); u.radio.kabar("tawuran", WILAYAH[w][0])
	if g == "": return
	atur("geng_kuasa", kuasa(g))
	if hadir: atur("geng_menang", int(V("geng_menang")) + (1 if menang == g else 0)); percaya(12 if menang == g else 4); if menang == g: u.cerita.ubah("uang", 75000); u.pesan("%s sekarang punya %s. Bagianmu %s." % [WILAYAH[w][0], G[g].n, Layan.rp(75000)], 7)
	if hadir and menang != g: u.pesan("Kalah. %s dipegang %s." % [WILAYAH[w][0], G[menang].n], 7)
	elif not hadir: kabari(("Kita menang di %s, tapi kamu ke mana?" if menang == g else "Kita kalah di %s. Kamu ke mana tadi malam?") % WILAYAH[w][0]); percaya(-3 if menang == g else -8)
	u.takdir.periksa.call_deferred()
func _hari_baru() -> void:
	var lalu: int = u.nasib.hari - 1; var a := acara(lalu) if T.is_empty() else {}
	if a.size(): var s := .5; s = (.35 if a.serang == ikut() else (.65 if a.jaga == ikut() else .5)); _hasil(a.w, a.serang if randf() < s else a.jaga, false, lalu)
	var g := ikut(); if g != "" and kuasa(g) > 0 and _hari >= 0: var n := kuasa(g) * JATAH; u.cerita.ubah("uang", n); u.pesan("Jatah wilayah dari %s: %s." % [G[g].n, Layan.rp(n)], 6)
	_hari = u.nasib.hari
# ---------------------------------------------------------------- memunculkan orang
func _orang(g: String, P: Vector3, h: float, alat := "") -> Kelahi.Petarung:
	var f := Kelahi.Petarung.new(); f.o = Orang.buat(G[g].orang[randi() % 2], u.dunia.gabung, u.pejalan.acak); u.kelahi.add_child(f.o); f.regu = g; f.mode = "geng"; f.darah = 100.0; f.penuh = 100.0; f.cek = randf() * .3; f.jeda = randf_range(.4, 1.4); f.dompet = randi_range(2, 9) * 5000; Kelahi.siapkan(f.o); f.o.helm.visible = false; f.o.A.active = true; f.o.main_("Diam", 1.0, 0.0)
	P.y = u.dunia.tinggi_di(P.x, P.z, P.y + .8); f.o.global_position = P; f.o.rotation.y = h; f.o.reset_physics_interpolation(); u.kelahi.F.append(f)
	if Kelahi.tumpul(alat): Kelahi.pegang(f.o, alat); f.o.luwes.genggam = true; f.pukul_tambah = 1.5
	elif alat != "": f.api = alat
	return f
# ---------------------------------------------------------------- bantuan waktu dikejar
func _bantuan(dt: float) -> void:
	var H: Hukum = u.hukum; var g := ikut()
	if H.bintang < 2 or g == "" or H._sidang or u.ruang > .5: if H.bintang == 0: _tunggu = 9.0; _dipanggil = false
	if H.bintang < 2 or g == "" or H._sidang or u.angkutan.di_atas() or u.laut.di: return
	_tunggu -= dt; if _tunggu > 0 or H.U.is_empty(): return
	var maks := 2 if float(V("geng_percaya")) >= 45 or H.bintang >= 4 else 1
	if M.filter(func(m): return not m.pergi).size() >= maks: return
	if not _kirim(): _tunggu = 3.0; return
	_tunggu = 14.0 if maks > M.size() else 45.0
	if not _dipanggil: _dipanggil = true; atur("geng_bantu", int(V("geng_bantu")) + 1); percaya(-1); if ikut() != "": kabari(["Tahan sebentar. Anak-anak jalan ke tempatmu.", "Jangan berhenti. Mobil kita sudah dekat.", "Terus gerak. Polisinya kita yang urus."][randi() % 3])
func _kirim() -> bool:
	var g := ikut(); var p: Pemain = u.pemain; var t: Array = u.hukum.titik_rute(p.global_position, p.motor != null and absf(p.laju) > 5.0); if t.is_empty(): return false
	var d: Vector3 = p.global_position - t[2]; var m := Mobil.new(); m.x = buat_mobil(g, t[2], atan2(-d.z, d.x)); m.x.v = 10.0; M.append(m); return true
func buat_mobil(g: String, P: Vector3, h: float) -> Hukum.Unit:
	var x := Hukum.Unit.new(); var j: String = G[g].j; x.k = Kendaraan.buat(j, u.dunia.gabung, G[g].w); add_child(x.k); x.k.warna_dua(G[g].w2); x.k.satu(false); x.k.position = Vector3(P.x, u.dunia.tinggi(P.x, P.z), P.z); x.y = x.k.position.y; x.h = h; x.k.rotation.y = h; x.maks = 20.0
	var b := AnimatableBody3D.new(); b.sync_to_physics = false; b.collision_layer = 4; b.collision_mask = 0; var s := CollisionShape3D.new(); s.shape = Kendaraan.kotak(j); s.position.y = s.shape.size.y / 2 + .1; b.add_child(s); x.k.add_child(b); x.k.reset_physics_interpolation(); return x
func _polisi_dekat(P: Vector3, r: float) -> Hukum.Unit:
	var b: Hukum.Unit = null; var n := r
	for q in u.hukum.U:
		var f = u.kelahi.lawan(q.o) if q.o else null; if f and f.mode != "lawan" or q.mogok and q.o == null: continue
		var d: float = (q.o.global_position if q.o else q.k.position).distance_to(P); if d < n: n = d; b = q
	return b
func _urus_mobil(m: Mobil, dt: float) -> void:
	var H: Hukum = u.hukum; var x := m.x; var p: Pemain = u.pemain; var P := p.global_position; var A := x.k.position; m.t += dt; m.lama += dt
	m.A = m.A.filter(func(f): return f in u.kelahi.F and f.mode == "geng")
	if m.turun:
		x.v = move_toward(x.v, 0, dt * 14); if x.v > 0: x.k.position += Vector3(cos(x.h), 0, -sin(x.h)) * x.v * dt
		if m.A.is_empty(): m.turun = false; m.t = 0; if m.lama > 1.5 and m.q == null and not m.tiba: m.pergi = true
		return
	if H.bintang == 0 or m.pergi or m.lama > 150.0:   # selesai: mobilnya bubar seperti patroli
		M.erase(m); x.maks = 10.0; x.cari = Vector3.INF; x.sabar = 0; H.P_.append(x); return
	if A.distance_to(P) > 330.0: M.erase(m); x.k.queue_free(); return
	m.q = _polisi_dekat(P, 120.0) if p.motor else _polisi_dekat(P, 60.0); m.tiba = false
	if p.motor == null and not u.sibuk_tegur() and (m.q == null or A.distance_to(P) < 7.0 or M.any(func(z): return z != m and z.turun)):   # pemain jalan kaki dan longgar: dijemput
		if m.jemput == Vector3.INF or m.dari.distance_to(P) > 22.0: m.dari = P; m.jemput = _titik_jemput(A, P); x.jalur.clear(); m.kabar = false
		var C := m.jemput; var d := Vector2(A.x - C.x, A.z - C.z).length(); H._gerak(x, dt, C, d, false); m.tiba = d < 9.0 and x.v < 4.0
		if m.tiba and not m.kabar and A.distance_to(P) > 7.0: m.kabar = true; u.pesan("Mobilnya nunggu di jalan. Lari ke sana!", 5); u._bunyi("klakson", .5, 1.1)
		return
	if m.q == null: H._gerak(x, dt, P, A.distance_to(P), false); return
	var q := m.q; var Q: Vector3 = q.o.global_position if q.o else q.k.position; var j := A.distance_to(Q); x.maks = 21.0; H._gerak(x, dt, Q, j + 4.0, false)
	if q.o == null and A.distance_to(q.k.position) < 5.4 and x.v > 5.0:   # diseruduk
		var m1 := Tabrakan.massa(x.k); var m2 := Tabrakan.massa(q.k); u._bunyi("benturan", .7, .9); H.diseruduk(q.k, 9.0, m1, m2); x.v *= .25; q.lawan = true; _turunkan(m)
	elif j < 24.0 and H._jelas(A, Q): q.lawan = true; if j < 15.0 or q.v < 2.0 and j < 20.0: _turunkan(m)
## tempat berhenti di jalan: dekat pemain dan cepat dicapai mobilnya (jalan terdekat bisa saja harus memutar jauh)
func _titik_jemput(A: Vector3, P: Vector3) -> Vector3:
	var J: AStar2D = u.cerita.jaring; var b := INF; var h := P; var a := Vector2(A.x, A.z); var p := Vector2(P.x, P.z); var L := []
	for r in [45.0, 75.0]:
		for i in J.get_point_ids(): if J.get_point_position(i).distance_to(p) < r: L.append(J.get_point_position(i))
		if L.size() > 2: break
	if L.is_empty(): L = [J.get_point_position(J.get_closest_point(p))]
	for i in range(0, L.size(), maxi(1, L.size() / 14)): var n: float = u.cerita.panjang_(u.cerita.jalur_ke(a, L[i])) + 1.8 * p.distance_to(L[i]); if n < b: b = n; h = Vector3(L[i].x, 0, L[i].y)
	return h
func _turunkan(m: Mobil) -> void:
	if m.turun: return
	m.turun = true; m.t = 0; var x := m.x; var s := Vector3(sin(x.h), 0, cos(x.h)) * (float(Kendaraan.LEBAR[x.k.jenis]) + .7); var g := ikut() if ikut() != "" else _lama
	for i in 2: var f := _orang(g, x.k.position + s * (1 if i else -1), x.h + PI / 2, ("pistol" if u.hukum.bintang >= 3 else ["pipa", "kayu"][i])); f.bela = true; f.mobil = m; m.A.append(f)
## tombol waktu mobil jemputan sudah di dekat pemain
func aksi() -> Array:
	var p: Pemain = u.pemain; if p.motor or p.urusan != "" or p.udara: return []
	for m in M: if not m.turun and not m.pergi and u.hukum.bintang > 0 and m.x.k.position.distance_to(p.global_position) < 7.5 and m.x.v < 5.0: return ["Masuk", _dijemput.bind(m)]
	return []
func _dijemput(m: Mobil) -> void:
	var g := ikut(); if g == "" or m not in M: return
	M.erase(m); for c in m.x.k.get_children(): if c is AnimatableBody3D: m.x.k.remove_child(c); c.queue_free()
	var k: Array = G[g].markas; u.pesan("Pegangan!", 2); percaya(-3); await u.angkutan.jemput(m.x.k, Vector3(k[0], 0, k[1]), G[g].di)
func sampai_markas() -> void:
	var H: Hukum = u.hukum; if H.bintang > 0: var b := H.bintang; H.bersihkan(true); H.lolos.emit(b)
	if ikut() != "": u.pesan("Anak-anak menutup jalan di belakangmu. Kamu aman di %s." % G[ikut()].di, 6)
# ---------------------------------------------------------------- polisi yang sibuk menghadapi geng
func polisi(x: Hukum.Unit, dt: float) -> void:
	var H: Hukum = u.hukum; var b: Kelahi.Petarung = null; var A: Vector3 = x.o.global_position if x.o else x.k.position; var n := 48.0
	for f in u.kelahi.F: if f.regu != "" and f.mode == "geng": var d: float = f.o.global_position.distance_to(A); if d < n: n = d; b = f
	x.v = move_toward(x.v, 0, dt * 14); if x.v > 0: x.k.position += Vector3(cos(x.h), 0, -sin(x.h)) * x.v * dt
	if b == null: if not M.any(func(m): return m.x.k.position.distance_to(A) < 30.0 and not m.pergi): x.lawan = false
	if b == null: return
	if x.o == null: if x.v < 1.0 and x.oleng <= 0: H._turun(x); x.sabar = 0
	if x.o == null or u.kelahi.lawan(x.o) != null: return
	x.oleng = 0; var o := x.o; x.tembak -= dt; x.pentung -= dt; var g := b.o.global_position - A; g.y = 0
	if H.bintang >= 3 and n > 2.5:
		if _bidik(o, g, dt, "senapan" if x.khusus else "pistol") and x.tembak <= 0 and H._jelas(A, b.o.global_position): x.tembak = randf_range(.8, 1.3) if x.khusus else randf_range(1.4, 2.4); _letus(o, b.o.global_position, randf() < .48); if _tepat: luka(b, 27.0, g.normalized())
		return
	_simpan(o, dt); if n > 1.5: _lari(o, g.normalized(), 3.6, dt)
	else:
		o.rotation.y = lerp_angle(o.rotation.y, atan2(g.x, g.z), 1 - exp(-dt * 9)); o.main_("Diam", 1.0, .2); if x.pentung <= 0: x.pentung = randf_range(1.3, 2.0); luka(b, 19.0, g.normalized())
var _tepat := false
func _bidik(o: Orang, g: Vector3, dt: float, alat: String) -> bool:
	var pj := Kelahi.panjang(alat); o.rotation.y = lerp_angle(o.rotation.y, atan2(g.x, g.z), 1 - exp(-dt * 9)); o.main_("Diam", 1.0, .2); o.luwes.active = true; o.luwes.laras = pj; o.luwes.bidik = move_toward(o.luwes.bidik, 1.0, dt * 6)
	if not o.has_meta("pistol"): var s := Kelahi.benda(alat); o.akar.add_child(s); s.position = Luwes.LARAS[1 if pj else 0]; o.set_meta("pistol", s)
	o.get_meta("pistol").visible = o.luwes.bidik > .5; return o.luwes.bidik > .9
func _simpan(o: Orang, dt: float) -> void:
	o.luwes.bidik = move_toward(o.luwes.bidik, 0.0, dt * 6); if o.has_meta("pistol"): o.get_meta("pistol").visible = o.luwes.bidik > .5
func _letus(o: Orang, B: Vector3, kena: bool) -> void:
	_tepat = kena; var g := B - o.global_position; g.y = 0; u.kelahi.letusan(o.global_position + Vector3(0, 1.4, 0) + g.normalized() * .6, B + Vector3(0, 1.1, 0) + (Vector3.ZERO if kena else Vector3(randf_range(-1, 1), randf_range(-.2, .8), randf_range(-1, 1))))
func _lari(o: Orang, a: Vector3, v: float, dt: float) -> void:
	var R := get_world_3d().direct_space_state; var c := o.global_position
	for s in [0.0, .6, -.6, 1.15, -1.15, 1.7, -1.7]:
		var b := a.rotated(Vector3.UP, s); if R.intersect_ray(PhysicsRayQueryParameters3D.create(c + Vector3(0, .9, 0), c + Vector3(0, .9, 0) + b * (v * dt + .55), 2 | 4)): continue
		var q := c + b * v * dt; q.y = u.dunia.tinggi_di(q.x, q.z, c.y + .5); o.global_position = q; o.rotation.y = lerp_angle(o.rotation.y, atan2(b.x, b.z), 1 - exp(-dt * 9)); if v > 2.4: o.lari(v)
		else: o.jalan(v)
		return
	o.main_("Diam", 1.0, .2)
# ---------------------------------------------------------------- perilaku anggota geng
func luka(f: Kelahi.Petarung, n: float, arah: Vector3) -> void:   # kena dari orang lain, bukan dari pemain
	if f.mode != "geng": return
	f.darah -= n; f.kena = .33; f.pukul = ""; f.jeda = maxf(f.jeda, .5); f.o.global_position += arah * .14; if f.o.global_position.distance_to(u.pemain.global_position) < 45.0: u.kelahi.bunyi("pukulan", f.o.global_position + Vector3(0, 1.3, 0))
	if f.darah > 0: Kelahi.main_sekali(f.o, "Hit_Chest")
	else: f.mode = "jatuh"; f.t = 0; _lucuti(f.o); f.o.main_("Diam", 1.0, .15)
func _lucuti(o: Orang) -> void: o.luwes.bidik = 0; if o.has_meta("pistol"): o.get_meta("pistol").visible = false
func dipukul(f: Kelahi.Petarung) -> void:   # pemain memukul atau menembak anggota geng
	if T.size(): T.ikut = true
	for b in u.kelahi.F: if b.regu == f.regu: b.musuh = true
func dijatuhkan(f: Kelahi.Petarung) -> void: _lucuti(f.o); u.cerita.ubah("jahat", 1); if f.regu != ikut() and ikut() != "": percaya(1)
func _musuh_pemain(f: Kelahi.Petarung) -> bool:
	if u.pemain.motor or u.nasib.pingsan_ or u.sibuk_tegur() and u.pemain.motor: return false
	return f.musuh or T.size() > 0 and T.mulai and ikut() != "" and f.regu != ikut()
func _letak(s) -> Vector3: return s.o.global_position if s is Kelahi.Petarung else ((s.o.global_position if s.o else s.k.position) if s is Hukum.Unit else s.global_position)
func _sah(s) -> bool:
	if s is Kelahi.Petarung: return is_instance_valid(s.o) and s.mode == "geng"
	if s is Hukum.Unit: return is_instance_valid(s.k) and s in u.hukum.U and (s.o != null and u.kelahi.lawan(s.o) == null or s.o == null and not s.mogok)
	return s is Pemain
func _cari(f: Kelahi.Petarung) -> void:
	var b = null; var n := 60.0; var A := f.o.global_position; var ramai := {}
	for z in u.kelahi.F: if z != f and z.regu == f.regu and z.sasar != null: ramai[z.sasar] = ramai.get(z.sasar, 0) + 1
	var L := []; if T.is_empty() or T.mulai: for z in u.kelahi.F: if z.regu != "" and z.regu != f.regu: L.append(z)
	if f.bela: L += u.hukum.U
	if _musuh_pemain(f): L.append(u.pemain)
	for s in L: if _sah(s): var d: float = A.distance_to(_letak(s)) + 2.6 * ramai.get(s, 0); if d < n: n = d; b = s
	f.sasar = b; f.lihat = b != null and u.hukum._jelas(A, _letak(b))
func gerak(f: Kelahi.Petarung, dt: float) -> void:
	var o := f.o; f.jeda -= dt; f.tembak -= dt; f.cek -= dt; o.luwes.active = o.global_position.distance_to(u.pemain.global_position) < 20.0
	if f.pukul != "": _ayun(f); return
	if f.sasar != null and not _sah(f.sasar): f.sasar = null; f.cek = 0
	if f.cek <= 0: f.cek = randf_range(.35, .6); _cari(f)
	if f.sasar == null: _santai(f, dt); return
	var B := _letak(f.sasar); var g := B - o.global_position; var tg := absf(g.y); g.y = 0; var j := g.length(); var a := g / maxf(j, .01); var mobil: bool = f.sasar is Hukum.Unit and f.sasar.o == null; var raih := 1.3 if not mobil else 2.6
	if f.api != "" and j > 2.6 and j < 30.0 and f.lihat:
		if _bidik(o, g, dt, f.api) and f.tembak <= 0:
			f.tembak = randf_range(.9, 1.7); _letus(o, B - Vector3(0, .35 if mobil else 0.0, 0), randf() < clampf(.72 - j * .014, .2, .7)); if _tepat: _kena(f.sasar, 26.0, a, f)
		return
	_simpan(o, dt)
	if j > raih: _lari(o, a, 4.0 if j > 4.0 else 1.9, dt); return
	o.rotation.y = lerp_angle(o.rotation.y, atan2(g.x, g.z), 1 - exp(-dt * 9)); o.main_("Diam", 1.0, .2)
	if f.jeda <= 0 and tg < 1.6: f.pukul = ["Punch_Jab", "Punch_Cross"][randi() % 2]; f.kena = -1.0; f.jeda = randf_range(1.1, 2.1); Kelahi.main_sekali(o, f.pukul, 1.05); u.kelahi.bunyi("ayun", o.global_position)
func _ayun(f: Kelahi.Petarung) -> void:
	var K: Array = Kelahi.KLIP[f.pukul]; var a: float = f.o.A.current_animation_position if f.o.A.is_playing() else K[0]
	if f.kena > -2 and a >= K[1]:
		f.kena = -3.0; if f.sasar != null and _sah(f.sasar): var g := _letak(f.sasar) - f.o.global_position; g.y = 0; if g.length() < (1.75 if not (f.sasar is Hukum.Unit and f.sasar.o == null) else 3.2): _kena(f.sasar, (17.0 if f.pukul == "Punch_Cross" else 12.0) * f.pukul_tambah * randf_range(.8, 1.2), g.normalized(), f)
	if a >= K[0] - .05: f.pukul = ""; f.kena = -1.0
func _kena(s, n: float, arah: Vector3, f: Kelahi.Petarung) -> void:
	if s is Kelahi.Petarung: luka(s, n, arah)
	elif s is Pemain: u.kelahi.kena(n * .5, f.o.global_position)
	elif s.o == null: u.hukum.rusakkan(s, n * .5)
	else:
		s.nyawa -= n; u.kelahi.bunyi("pukulan", s.o.global_position + Vector3(0, 1.3, 0)); if s.nyawa <= 0: lumpuh(s)
func lumpuh(x: Hukum.Unit) -> void:   # petugas roboh oleh geng: bukan dosa pemain
	var z := Kelahi.Petarung.new(); z.o = x.o; z.asal = x; z.mode = "jatuh"; z.darah = 40.0; z.dulu = x.o.global_transform; x.nyawa = 60.0; Kelahi.siapkan(z.o); _lucuti(z.o); z.o.main_("Diam", 1.0, .15); u.kelahi.F.append(z)
func _santai(f: Kelahi.Petarung, dt: float) -> void:
	_simpan(f.o, dt); var o := f.o
	if f.mobil is Mobil and is_instance_valid(f.mobil.x.k) and f.mobil in M:   # balik ke mobil
		var g: Vector3 = f.mobil.x.k.position - o.global_position; g.y = 0; if g.length() > 2.4: _lari(o, g.normalized(), 4.0, dt)
		else: u.kelahi._selesai(f)
		return
	if f.bela or T.is_empty(): f.mode = "lari"; f.t = 0; return
	var C: Vector3 = T.P - o.global_position; C.y = 0
	if not T.mulai: o.rotation.y = lerp_angle(o.rotation.y, atan2(C.x, C.z), 1 - exp(-dt * 6)); o.main_(f.gaya_tunggu, 1.0, .3)
	elif C.length() > 7.0: _lari(o, C.normalized(), 3.4, dt)
	else: o.main_("Pinggang", 1.0, .3)
# ---------------------------------------------------------------- tawuran
func mulai_tawuran(a: Dictionary) -> void:
	var t := _jalan_di(WILAYAH[a.w][1]); var P: Vector3 = P_[a.w]; P.y = u.dunia.tinggi(P.x, P.z); var arah := Vector3.RIGHT
	if t.size(): var c: Curve3D = u.lalu.rute[t[0]]; arah = (c.sample_baked(t[1] + 3) - c.sample_baked(t[1])).normalized()
	else:
		var J: AStar2D = u.cerita.jaring; var i := J.get_closest_point(Vector2(P.x, P.z)); var z := J.get_point_connections(i); if z.size(): var q := J.get_point_position(z[0]) - J.get_point_position(i); arah = Vector3(q.x, 0, q.y).normalized()
	var n: int = [4, 5, 5, 3][u.mutu]; T = {"a": a, "P": P, "arah": arah, "t": 0.0, "mulai": false, "ikut": false, "hadir": false, "n": n, "sisa": {a.serang: CADANGAN, a.jaga: CADANGAN}, "hari": u.nasib.hari, "tambah": 2.0, "polisi": false}; tutup = P
	for g in [a.serang, a.jaga]: for i in n: _masuk(g, 8.5, i)
func _masuk(g: String, jarak: float, i: int) -> void:
	var s := 1.0 if g == T.a.serang else -1.0; var k: Vector3 = T.arah.cross(Vector3.UP); var P: Vector3 = T.P + T.arah * s * (jarak + randf() * 1.6) + k * (i - (T.n - 1) * .5) * 1.5; P.y = T.P.y; var f := _orang(g, P, atan2(-T.arah.x * s, -T.arah.z * s), ["", "pipa", "", "kayu", ""][i % 5]); f.gaya_tunggu = ["Pinggang", "Ngobrol", "Diam", "Tunggu", "Ngobrol"][randi() % 5]; f.darah = 90.0; f.penuh = 90.0
func _tawuran(dt: float) -> void:
	var P: Vector3 = u.pemain.global_position; var d: float = P.distance_to(T.P); T.t += dt; T.hadir = T.hadir or d < 45.0; var g := ikut()
	if int(T.t / 4.0) != int((T.t - dt) / 4.0): u.pejalan.takut(T.P, 50.0)
	if not T.mulai and (T.t > 7.0 or d < 11.0): T.mulai = true; u.radio.kabar("tawuran", WILAYAH[T.a.w][0]); for f in anggota(): f.cek = 0
	var H := {}; for z in [T.a.serang, T.a.jaga]: H[z] = anggota(z).size()
	if T.mulai:
		T.tambah -= dt; if T.tambah <= 0: T.tambah = 2.6; for z in H: if T.sisa[z] > 0 and H[z] < T.n: T.sisa[z] -= 1; H[z] += 1; _masuk(z, 24.0, randi() % int(T.n))
	if d < 110.0 and u.sampingan.jenis == "": u.sampingan.judul = "Tawuran"; u.sampingan.isi = "%s: %d orang    %s: %d orang" % [G[T.a.serang].p, H[T.a.serang] + T.sisa[T.a.serang], G[T.a.jaga].p, H[T.a.jaga] + T.sisa[T.a.jaga]]; u.sampingan.bagian = -1
	if T.t > 42.0 and not T.polisi: T.polisi = true; u.pesan("Sirene. Ada yang menelepon polisi.", 4) if d < 110.0 else null; if T.ikut and d < 110.0: u.hukum.salah(3, 2, T.P, 2, true)
	var a_: int = H[T.a.serang] + T.sisa[T.a.serang]; var b_: int = H[T.a.jaga] + T.sisa[T.a.jaga]; var habis: bool = T.mulai and (a_ == 0 or b_ == 0) or T.t > 85.0 or d > 210.0
	if habis: _bubar(T.a.serang if a_ > b_ or a_ == b_ and randf() < .5 else T.a.jaga)
func _bubar(menang: String) -> void:
	var t := T; T = {}; tutup = Vector3.INF; if u.sampingan.jenis == "": u.sampingan.judul = ""; u.sampingan.isi = ""
	for f in anggota(): if not f.bela: f.mode = "lari"; f.t = 0; f.sasar = null; f.musuh = false; _lucuti(f.o)
	_hasil(t.a.w, menang, t.hadir, t.hari)
# ---------------------------------------------------------------- disergap di wilayah lawan
func _penyergap(dt: float) -> void:
	var g := ikut(); var p: Pemain = u.pemain; var jm: float = u.nasib.jam; if u.nasib.beku or T.size() or (jm > 4.0 and jm < 19.5) or p.motor or u.hukum.bintang > 0 or u.sibuk() or u.cerita.aktif or u.ruang > .1 or u.sampingan.jenis != "" or anggota().size(): return
	var musuh := lawan_(g) if g != "" else (str(V("geng_tolak")) if int(V("geng_khianat")) > 0 else ""); if musuh == "" or int(V("geng_damai")) == 1: return
	if not P_.keys().any(func(w): return pemilik(w) == musuh and P_[w].distance_to(p.global_position) < 130.0): return
	_sergap -= dt; if _sergap > 0: return
	_sergap = randf_range(260, 420); sergap(musuh, 2); u.pesan("\"Woi! Ini wilayah %s!\"" % G[musuh].n, 4)
func sergap(g: String, n: int) -> void:
	var p: Pemain = u.pemain; var b: Vector3 = u.kamera.global_basis.z; b.y = 0; b = b.normalized()
	for i in n: var P := p.global_position + b.rotated(Vector3.UP, .6 - i * 1.0) * (9.0 if u.hukum._jelas(p.global_position, p.global_position + b.rotated(Vector3.UP, .6 - i * 1.0) * 9.0) else 3.0); P.y = p.y; var f := _orang(g, P, 0.0, ["", "pipa"][i % 2]); f.musuh = true; f.sasar = p
# ---------------------------------------------------------------- penjaga markas
func _jaga_markas() -> void:
	var P: Vector3 = u.pemain.global_position; var g := ""
	for z in G: var k: Array = G[z].markas; if Vector2(k[0] - P.x, k[1] - P.z).length() < 65.0: g = z
	if u.nasib.jam > 3.0 and u.nasib.jam < 9.0: g = ""
	if g != _di_markas:
		for o in penjaga: o.queue_free()
		penjaga = []; _di_markas = g
	if g == "": return
	if penjaga.size(): return
	var k: Array = G[g].markas; penjaga = _hiasan(g, Vector3(k[0], u.dunia.tinggi(k[0], k[1]), k[1]), float(k[2]))
	for i in 2: var o := Orang.buat(G[g].orang[i], u.dunia.gabung, u.pejalan.acak); add_child(o); o.helm.visible = false; var a: float = float(k[2]) + 1.25 * (1 if i else -1); var q := Vector3(k[0] + cos(a) * 2.3, 0, k[1] - sin(a) * 2.3); q.y = u.dunia.tinggi(q.x, q.z); o.global_position = q; o.A.active = true; o.main_(["Hp", "Tunggu"][i], 1.0, 0); o.rotation.y = float(k[2]) + PI / 2; o.reset_physics_interpolation(); penjaga.append(o)
## spanduk, tong, bangku, dan mobil geng; a = arah ke jalan
func _hiasan(g: String, P: Vector3, a: float) -> Array:
	var W: Color = G[g].w if g == "jangkar" else G[g].w2; var akar := Node3D.new(); add_child(akar); akar.global_position = P; akar.rotation.y = a + PI / 2   # depan akar = +z, ke arah jalan
	_kotak(akar, Vector3(3.6, .95, .03), Vector3(0, 2.35, -2.6), W)
	for s in [-1, 1]: _kotak(akar, Vector3(.07, 2.9, .07), Vector3(s * 1.83, 1.45, -2.6), Color(.30, .31, .33))
	var l := Label3D.new(); l.text = G[g].n.to_upper(); l.font_size = 96; l.pixel_size = .0042; l.outline_size = 0; l.modulate = Color(.95, .93, .88) if g == "jangkar" else Color(.04, .04, .05); l.position = Vector3(0, 2.35, -2.575); akar.add_child(l)
	_kotak(akar, Vector3(1.7, .06, .36), Vector3(-2.7, .44, -1.0), Color(.34, .22, .12)); for s in [-1, 1]: _kotak(akar, Vector3(.08, .42, .30), Vector3(-2.7 + s * .7, .21, -1.0), Color(.24, .16, .09))
	var t := MeshInstance3D.new(); var c := CylinderMesh.new(); c.top_radius = .29; c.bottom_radius = .29; c.height = .88; c.radial_segments = 20; t.mesh = c; t.material_override = _bahan(Color(.10, .20, .34) if g == "jangkar" else Color(.20, .13, .10)); t.position = Vector3(1.9, .44, -1.3); akar.add_child(t)
	if g == "tungku": var b := MeshInstance3D.new(); var d := CylinderMesh.new(); d.top_radius = .25; d.bottom_radius = .25; d.height = .02; b.mesh = d; var m := _bahan(Color(1, .36, .06)); m.emission_enabled = true; m.emission = Color(1, .34, .05); m.emission_energy_multiplier = 2.2; b.material_override = m; b.position = Vector3(1.9, .885, -1.3); akar.add_child(b); var o := OmniLight3D.new(); o.light_color = Color(1, .52, .2); o.omni_range = 7.0; o.light_energy = 1.4 if u.gelap else 0.0; o.position = Vector3(1.9, 1.5, -1.2); akar.add_child(o)
	var x := buat_mobil(g, akar.to_global(Vector3(5.0, 0, -.6)), a + .25); return [akar, x.k]
func _bahan(w: Color) -> StandardMaterial3D: var m := StandardMaterial3D.new(); m.albedo_color = w; m.roughness = .85; return m
func _kotak(a: Node3D, uk: Vector3, P: Vector3, w: Color) -> void: var q := MeshInstance3D.new(); var b := BoxMesh.new(); b.size = uk; q.mesh = b; q.material_override = _bahan(w); q.position = P; a.add_child(q)
# ---------------------------------------------------------------- peta
func tempat() -> Array:   # [huruf, titik, nama, warna]
	var L := []; if ikut() == "" and int(V("geng_lolos")) == 0 and T.is_empty(): return L
	var a := acara(u.nasib.hari) if jamnya() else {}
	for w in WILAYAH: var o := pemilik(w); L.append(["!!" if a.get("w", "") == w or T.size() and T.a.w == w else (G[o].p.left(1) if o != "" else "-"), Vector2(P_[w].x, P_[w].z), "%s (%s)" % [WILAYAH[w][0], G[o].n if o != "" else "wilayah kosong"], G[o].peta if o != "" else Color(.42, .45, .50)])
	if ikut() != "": var k: Array = G[ikut()].markas; L.append(["M", Vector2(k[0], k[1]), G[ikut()].di.left(1).to_upper() + G[ikut()].di.substr(1), G[ikut()].peta])
	return L
func _renggang(dt: float) -> void:   # orang tidak saling menembus
	var A := anggota(); if A.size() < 2: return
	for i in A.size(): for j in range(i + 1, A.size()):
		var s := Orang.sela(A[i].o.global_position, A[j].o.global_position, .95); if s == Vector3.ZERO: continue
		s = s.limit_length(2.4 * dt); A[i].o.global_position += s * .5; A[j].o.global_position -= s * .5
# ---------------------------------------------------------------- tiap langkah
func _physics_process(dt: float) -> void:
	if u == null or u.kontrol == null or u.berhenti() or u.angkutan._sibuk or u.tirai.color.a > .6: return
	for m in M.duplicate(): _urus_mobil(m, dt)
	if T.size(): _tawuran(dt)
	_renggang(dt)
	_t -= dt; if _t > 0: return
	_t = .25; var H: Hukum = u.hukum; if not H.aktif: return
	if H._sidang or u.nasib.pingsan_: _puncak = 0; return
	_puncak = maxi(_puncak, H.bintang); if H.bintang == 0 and H.lapor <= 0: _puncak = 0
	if ikut() != _lama: _ganti_geng()
	_bantuan(.25); _penyergap(.25); _jaga_markas()
	if _hari < 0: _hari = u.nasib.hari
	elif u.nasib.hari != _hari: _hari_baru()
	if T.is_empty() and jamnya() and not u.sibuk() and not u.cerita.aktif:
		var a := acara(u.nasib.hari); if a.size() and P_[a.w].distance_to(u.pemain.global_position) < 95.0: mulai_tawuran(a)
	if ikut() != "" and _undang != u.nasib.hari and u.nasib.jam > 17.5 and u.nasib.jam < 20.5 and not u.sibuk() and u.kisah.toast.is_empty():
		var a := acara(u.nasib.hari); _undang = u.nasib.hari; if a.size(): kabari("Nanti malam jam sembilan, %s. Datang, ya." % WILAYAH[a.w][0])
func pasang() -> void:
	_hari = u.nasib.hari; _lama = ikut(); _undang = -1; _puncak = 0; T = {}; tutup = Vector3.INF
	for m in M: if is_instance_valid(m.x.k): m.x.k.queue_free()
	M.clear()
