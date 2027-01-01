class_name Kisah extends Node3D
## Hidup bebas: orang-orang punya jadwal sendiri, pesan dan telepon masuk sendiri, kesempatan ada tanggalnya. Pemain yang memutuskan mau menemui siapa dan kapan.
## Isinya dari naskah (alat/naskah.py): dasar.json selalu ada, kisah.json (Main Story) hanya ada kalau dipasang.
const DEKAT := 46.0; const UPAH := {1: 75000, 2: 90000}; const PEMBELI := 5; const GAJI := 230000; const GAJI_REGU := 300000
var u: Node; var c: Cerita; var A := {}; var _t := 0.0; var _hari := -1; var toast := []; var shift := {}; var tunda := {}; var _terakhir := {}; var _sela := 0.0; var acak := RandomNumberGenerator.new(); var diam := false; var _dering := 0.0
func siap(ut: Node) -> void:
	u = ut; c = u.cerita; acak.randomize(); naskah()
	diam = OS.get_cmdline_user_args().size() > 0 and not "kisah" in OS.get_cmdline_user_args()   # uji lain tidak diganggu telepon dan orang lewat
	kini()
func naskah() -> void: A = {}; for a in c.D.adegan: A[a.id] = a
func pasang() -> void: shift = {}; tunda = {}; toast = []; _hari = u.nasib.hari; _terakhir = {}; _sela = 5.0; kini()
func ada() -> bool: return c.D.get("utama", false)   # Main Story terpasang
# ---------------------------------------------------------------- keadaan yang bisa ditanya naskah
func kini() -> void:
	var N: Nasib = u.nasib; var th := int(c.V.get("tes_hari", -1)); var p: Vector3 = u.pemain.global_position; var r: Array = u.dunia.D.tempat.rumah.titik.bangun
	Dialog.kini = {"hari": N.hari, "jam": N.jam, "hm": N.hari % 7, "total": N.total(), "order": u.tarikan.T.n if u.tarikan else 0, "tes_ini": 1 if th == N.hari else 0, "tes_lewat": 1 if th >= 0 and N.hari > th else 0, "jauh": Vector2(p.x - r[0], p.z - r[2]).length()}
static func _jam(a: Dictionary, j: float) -> bool:
	if not a.has("jam"): return true
	return (j >= a.jam[0] and j < a.jam[1]) if a.jam[0] < a.jam[1] else (j >= a.jam[0] or j < a.jam[1])
func waktunya(a: Dictionary) -> bool: return _jam(a, u.nasib.jam) and (not a.has("hari") or u.nasib.hari % 7 in a.hari.map(func(x): return int(x)))
func bisa(a: Dictionary) -> bool:
	if c.V.sudah.has(a.id) and (not a.has("ulang") or u.nasib.total() - float(c.V.sudah[a.id]) < a.ulang): return false
	return u.nasib.total() >= tunda.get(a.id, -1.0) and waktunya(a) and Dialog.benar(c.V, a.get("if"))
func cari(cara: String, siapa := "") -> Array:
	kini(); var L: Array = c.D.adegan.filter(func(a): return a.cara == cara and (siapa == "" or a.get("siapa", "") == siapa) and bisa(a)); L.sort_custom(func(a, b): return a.get("urut", 0) > b.get("urut", 0)); return L
# ---------------------------------------------------------------- orang ada di tempatnya menurut jadwal
func letak(id: String) -> Variant:
	for j in c.D.jadwal.get(id, []): if waktunya(j) and Dialog.benar(c.V, j.get("if")): return c.titik(j.di)
	return null
func _hadirkan() -> void:
	var p: Vector3 = u.pemain.global_position; var dipakai := []
	if c.aktif: for l in c.D.langkah: dipakai += [l.get("siapa", ""), l.get("teman", ""), l.get("bonceng", ""), l.get("lepas", "") if l.get("lepas") is String else ""]
	for id in c.D.jadwal:
		if id in dipakai: continue
		var t = letak(id); var ada_: bool = c.orang.has(id) and is_instance_valid(c.orang[id]); var P := Vector3(t[0], t[1], t[2]) if t != null else Vector3.INF
		if ada_:
			var o: Orang = c.orang[id]; if c._jalan.has(id): continue
			var salah: bool = t == null or o.global_position.distance_to(P) > 1.5
			if (salah and o.global_position.distance_to(p) > 14.0) or o.global_position.distance_to(p) > DEKAT + 14: c._hapus(id)
			elif not salah: o.set_meta("warga", true); o.remove_meta("usang")
		elif t != null and P.distance_to(p) < DEKAT and (P.distance_to(p) > 12.0 or _sela > 0 or not _kelihatan(P)): c._hadirkan(id, P, t[3] + PI / 2); c.orang[id].set_meta("warga", true)
func _kelihatan(P: Vector3) -> bool: var k: Camera3D = u.kamera; return k.is_position_in_frustum(P + Vector3(0, 1, 0))
func dekat() -> String:
	var b := ""; var n := 2.5; var p: Vector3 = u.pemain.global_position
	for id in c.orang:
		var o: Orang = c.orang[id]; if not o.has_meta("warga") or c._jalan.has(id): continue
		var j := o.global_position.distance_to(p); if j < n: n = j; b = id
	return b
# ---------------------------------------------------------------- tombol
var lain := []   # tombol kedua
func aksi() -> Array:
	lain = []
	if c.aktif or c.kunci() or u.hukum.bintang > 0: return []
	var V: Dictionary = c.V; var j: float = u.nasib.jam; kini()
	if u.pemain.motor == null:
		if shift.is_empty() and V.toko_kerja > 0 and j >= 6.5 and j < 12.0 and u.di_titik("toko", "kasir", 1.3) and _terakhir.get("shift", -1) != u.nasib.hari: lain = ["Jaga toko", jaga]
		var id := dekat(); if lain.size() and (id == "" or cari("temui", id).is_empty()):
			var j_ := lain; lain = ["Ngobrol", sapa.bind(id)] if id != "" else []; return j_
		if id != "": return ["Ngobrol", sapa.bind(id)]
	if V.get("kerja", "") == "ya" and u.di_titik("fabrikasi", "masuk", 9.0) and _kerja_hari() and j >= 5.5 and j < 9.0 and int(V.sudah.get("absen", -1)) != u.nasib.hari: return ["Masuk kerja", masuk_kerja]
	return []
func sapa(id: String) -> void:
	var L := cari("temui", id); if L.size(): c.main(L[0]); return
	var bisa_: Array = c.D.obrol.get(id, []).filter(func(x): return Dialog.benar(c.V, x.get("if"))); var O := bisa_.filter(func(x): return x.id not in _terakhir.get(id, []))
	if O.is_empty(): _terakhir[id] = []; O = bisa_
	if O.is_empty(): u.pesan(["%s lagi sibuk.", "%s cuma ngangguk."][acak.randi() % 2] % Gaya.sapa(c.D.tokoh[id].nama, true), 3); return
	var khusus := O.filter(func(x): return x.has("if")); if khusus.size() and acak.randf() < .6: O = khusus   # yang nyambung dengan keadaan sekarang lebih diutamakan
	var o: Dictionary = O[acak.randi() % O.size()]; _terakhir[id] = _terakhir.get(id, []) + [o.id]; c.main({"id": "", "cara": "obrol", "langkah": [{"j": "dialog", "siapa": id, "id": o.id}]})
# ---------------------------------------------------------------- jaga toko: satu hari kerja, pembeli datang satu-satu
func jaga() -> void:
	if u.nasib.tenaga < 25: u.pesan("Badanmu terlalu capek buat jaga toko seharian. Tidur dulu.", 4); return
	var C := cari("toko").filter(func(a): return not a.id.begins_with("beli_")).slice(0, 2); var B := cari("toko").filter(func(a): return a.id.begins_with("beli_")); B.shuffle(); var L := []
	for i in PEMBELI:
		if i % 2 == 1 and C.size(): L.append(C.pop_front()); continue
		var b := B.filter(func(a): return not L.any(func(x): return x.siapa == a.siapa)); if b.size(): L.append(b[0]); B.erase(b[0])   # satu orang sekali sehari
	L = L.filter(func(a): return a != null); u.tarikan.nyala(false); shift = {"L": L, "n": 0, "dari": u.nasib.jam, "t": 1.6, "banyak": L.size()}; _terakhir["shift"] = u.nasib.hari; u.pesan("Kamu mulai jaga toko.", 3)
func _jaga(dt: float) -> void:
	if shift.is_empty() or c.aktif or c.kunci(): return
	var a: Array = c.titik(["toko", "kasir"]); var d: float = u.pemain.global_position.distance_to(Vector3(a[0], a[1], a[2])); if d > 22.0: _pulang(false); return
	shift.t -= dt; if shift.t > 0 or c._jalan.size() > 0 and shift.t > -9.0: return
	if shift.L.is_empty(): _pulang(true); return
	shift.n += 1; shift.t = 1.2; if not u.nasib.beku or not diam: u.nasib.maju(maxf(.2, (15.0 - shift.dari) / (shift.banyak + 1.0)), "")
	c.main(shift.L.pop_front())
func _pulang(penuh: bool) -> void:
	var n := int(UPAH.get(int(c.V.toko_kerja), 75000) * (1.0 if penuh else float(shift.n) / shift.banyak) / 1000.0) * 1000; var ada_: bool = shift.n > 0; shift = {}
	if not ada_: u.pesan("Kamu batal jaga toko.", 3); return
	if penuh and u.nasib.jam < 15.0: u.nasib.ke_jam(15.0)
	if penuh: u.nasib.kenyang = minf(100, u.nasib.kenyang + 35)
	c.V.jaga = int(c.V.jaga) + 1; c.ubah("uang", n); u.pesan(("Selesai jaga toko, jam %s. Upah %s." if penuh else "Kamu pulang sebelum selesai, jam %s. Dibayar %s.") % [u.nasib.teks_jam(), Layan.rp(n)], 6); c.simpan_bebas(); u.takdir.periksa()
# ---------------------------------------------------------------- kerja di pabrik: Senin sampai Jumat
func _kerja_hari() -> bool: return u.nasib.hari % 7 <= 4
func masuk_kerja() -> void:
	u.pilihan("PT Tekun Karya Fabrikasi", "Jam %s. Hari ini kerja di bilik las." % u.nasib.teks_jam(), [["Ngelas sendiri (upah ikut hasil)", _kerja.bind(true)], ["Kerja seperti biasa (langsung sore)", _kerja.bind(false)], ["Nggak jadi masuk", func(): pass]])
func _kerja(ngelas: bool) -> void:
	c.V.sudah["absen"] = u.nasib.hari; c.V.bolos = 0; await u.gelapkan(); var t: Array = c.titik(["fabrikasi", "las"]); if u.pemain.motor or u.pemain.urusan != "": c._taruh(Vector3(t[0], t[1], t[2]) + Vector3(-1.4, 0, 1.0), t[3])
	else: u.pindah(Vector3(t[0], t[1], t[2]) + Vector3(-1.4, 0, 1.0), t[3])
	await get_tree().create_timer(.3).timeout; await u.terangkan(); c.V.hadir = int(c.V.hadir) + 1; var L := cari("pabrik"); var G := [{"j": "las", "mode": "kerja"}] if ngelas else []
	if L.size():
		var a: Dictionary = L[0]; G += [{"j": "muncul", "siapa": a.siapa}] + a.langkah; c.main({"id": a.id, "cara": "pabrik", "langkah": G, "akhir": _kerja_beres.bind(ngelas)})
	elif ngelas: c.main({"id": "", "cara": "pabrik", "langkah": G, "akhir": _kerja_beres.bind(true)})
	else: _kerja_beres(false)
func _kerja_beres(ngelas: bool) -> void:
	await u.gelapkan(); var V: Dictionary = c.V; var n := GAJI_REGU if V.jabatan == "regu" else GAJI; var k := clampf(.7 + (int(V.nilai_kerja) - 50) * .01, .7, 1.2) if ngelas else .9; n = int((n * k - float(V.get("potong", 0))) / 1000.0) * 1000
	if u.nasib.jam < 16.0: u.nasib.ke_jam(16.0)
	u.nasib.kenyang = maxf(u.nasib.kenyang, 45); u.nasib.tenaga = maxf(12, u.nasib.tenaga - 14); var t: Array = c.titik(["fabrikasi", "masuk"]); u.pindah(Vector3(t[0], t[1], t[2]), t[3]); c.ubah("uang", n); c.simpan_bebas(); await u.terangkan()
	u.pesan("Pulang kerja, jam 16.00. Upah hari ini %s.%s" % [Layan.rp(n), "  Sudah dipotong cicilan." if float(V.get("potong", 0)) > 0 else ""], 6); u.takdir.periksa()
# ---------------------------------------------------------------- pesan dan telepon
func kontak(id: String) -> Dictionary:
	var h: Dictionary = c.V.hp; if not h.has(id): h[id] = {"L": [], "baru": 0, "tanya": "", "t": 0.0}
	return h[id]
func baru() -> int:
	var n := 0; for k in c.V.hp: n += int(c.V.hp[k].baru)
	return n
func _pesan(id: String) -> Dictionary:
	for m in c.D.pesan: if m.id == id: return m
	return {}
func kirim(m: Dictionary, isi: Array) -> void:
	var k := kontak(m.dari); for t in isi: k.L.append([0, t, snappedf(u.nasib.total(), .01)])
	while k.L.size() > 40: k.L.pop_front()
	k.baru = int(k.baru) + isi.size(); k.t = u.nasib.total(); toast = [Gaya.sapa(c.D.tokoh[m.dari].nama, true), Gaya.sapa(isi[0]), 7.0]; u._bunyi("klik", .9, 1.7); get_tree().create_timer(.14).timeout.connect(func(): u._bunyi("klik", .9, 2.2))
func terapkan(S) -> void: if S != null: c.dlg.V = c.V; c.dlg.terapkan(S); c.V0 = c.V.duplicate(true)
func jawab(id: String, b: Dictionary) -> void:   # pemain memilih satu balasan
	var k := kontak(id); k.L.append([1, b.t, snappedf(u.nasib.total(), .01)]); k.tanya = ""; terapkan(b.get("set")); for t in b.jawab: k.L.append([0, t, snappedf(u.nasib.total(), .01)])
	k.t = u.nasib.total(); c.simpan_bebas(); u.takdir.periksa()
func balasan(id: String) -> Array:
	var k := kontak(id); if String(k.tanya) == "": return []
	kini(); return _pesan(k.tanya).get("balas", []).filter(func(b): return Dialog.benar(c.V, b.get("if")))
func _masuk() -> void:   # satu pesan tiap kali, tidak pernah menumpuk
	for id in c.V.hp.keys():   # yang dibiarkan terlalu lama
		var k: Dictionary = c.V.hp[id]; if String(k.tanya) == "": continue
		var m := _pesan(k.tanya); if not m.has("habis") or u.nasib.total() - float(k.t) < m.habis: continue
		k.tanya = ""; if m.has("telat"): terapkan(m.telat["set"]); kirim(m, m.telat.isi)
	kini(); var L: Array = c.D.pesan.filter(func(m): return bisa(m) and (not c.V.hp.has(m.dari) or String(c.V.hp[m.dari].tanya) == ""))
	if L.size():
		var m: Dictionary = L[0]; c.V.sudah[m.id] = u.nasib.total(); terapkan(m.get("set")); kirim(m, m.isi); if m.has("balas"): kontak(m.dari).tanya = m.id
	elif _dering <= 0 and absf(u.pemain.laju) < 2.0 and u.sampingan.jenis == "" and shift.is_empty():
		var T := cari("telepon"); if T.size(): _telepon(T[0])
func _telepon(a: Dictionary) -> void:
	_dering = 30.0; for i in 3: get_tree().create_timer(i * .35).timeout.connect(func(): u._bunyi("klakson", .22, 2.6))
	u.pilihan("Telepon masuk", Gaya.sapa(c.D.tokoh[a.siapa].nama, true), [["Angkat", func(): c.main(a)], ["Nggak diangkat", func(): c.V.sudah[a.id] = u.nasib.total()]])
func agenda() -> Array: kini(); return c.D.agenda.filter(func(a): return Dialog.benar(c.V, a["if"]))
# ---------------------------------------------------------------- orderan yang jadi cerita
func order(m: Kendaraan) -> Dictionary:
	if c.aktif or u.nasib.total() < _terakhir.get("order", -9.0) + 1.0: return {}
	for a in cari("order"):
		if not m.dua and a.order.get("dua", false): continue
		var o: Dictionary = a.order.duplicate(); o["adegan"] = a; return o
	return {}
func order_ditolak(a: Dictionary) -> void: tunda[a.id] = u.nasib.total() + 4.0; _terakhir["order"] = u.nasib.total(); shift = {}
func selesai(a: Dictionary) -> void:   # dipanggil Cerita sesudah satu adegan habis
	if a.cara == "order":
		_terakhir["order"] = u.nasib.total(); var T: Dictionary = u.tarikan.T; if T.hari != u.nasib.hari: T.hari = u.nasib.hari; T.harian = 0
		T.n += 1; T.harian += 1; u.tarikan.nyala(true)
	if shift.size(): shift.t = 1.0
	u.takdir.periksa.call_deferred()
# ---------------------------------------------------------------- jalan terus
func _process(dt: float) -> void:
	if u == null or u.kontrol == null or c == null: return
	if toast.size():
		toast[2] -= dt; if toast[2] <= 0: toast = []
	if diam: return
	_jaga(dt); _t -= dt; _sela -= dt; _dering -= dt; if _t > 0: return
	_t = .5
	if u.angkutan._sibuk or u.tirai.color.a > .5: return
	_hadirkan()
	if u.nasib.hari != _hari: _ganti_hari()
	if not c.aktif and not u.berhenti() and u.hukum.bintang == 0 and u.pemain.urusan == "" and _sela <= 0 and c.V.gaya.size(): _sela = 4.0; _masuk()
func _ganti_hari() -> void:
	var lewat: int = u.nasib.hari - _hari; for h in lewat:
		var x: int = _hari + h; if c.V.get("kerja", "") == "ya" and x % 7 <= 4 and int(c.V.sudah.get("absen", -1)) != x and x > int(c.V.sudah.get("mulai_kerja", 1 << 30)): c.V.bolos = int(c.V.bolos) + 1
	_hari = u.nasib.hari; if c.V.get("kerja", "") == "ya" and not c.V.sudah.has("mulai_kerja"): c.V.sudah["mulai_kerja"] = _hari
	u.takdir.harian(lewat); u.takdir.periksa.call_deferred()
