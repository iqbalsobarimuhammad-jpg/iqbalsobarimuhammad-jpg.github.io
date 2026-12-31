class_name Gaya extends Node3D
## Penampilan tokoh utama: baju, celana, topi, kacamata, masker, dan rambut. Penampilan baru bisa mengecoh polisi yang sudah kehilangan pandangan.
const WARNA := [Color(.010, .012, .015), Color(.80, .80, .78), Color(.42, .03, .03), Color(.03, .08, .28), Color(.05, .22, .09), Color(.62, .34, .03), Color(.12, .13, .15), Color(.55, .20, .28), Color(.20, .10, .32), Color(.40, .30, .18), Color(.02, .28, .30), Color(.68, .60, .42), Color(.03, .30, .08), Color(.14, .06, .03)]
## [nama, harga, motif, warna kedua]
const BAJU := {"kaos": ["Kaos polos", 0, 0, 1], "garis": ["Kaos garis", 85000, 1, 1], "dada": ["Kaos klub", 95000, 5, 1], "flanel": ["Kemeja flanel", 165000, 2, 0], "batik": ["Kemeja batik", 220000, 3, 11], "jaket": ["Jaket ojek", 180000, 4, 0]}
const CELANA := [Color(1, 1, 1, 0), Color(.012, .014, .018), Color(.30, .24, .15), Color(.03, .05, .12), Color(.22, .22, .23), Color(.08, .11, .05)]
const TOPI := {"": ["Tanpa topi", 0], "snap": ["Topi snapback", 75000], "balik": ["Topi dibalik", 75000], "bucket": ["Topi bucket", 90000], "kupluk": ["Kupluk", 60000], "peci": ["Peci hitam", 45000], "kerudung": ["Kerudung", 55000]}
const MATA := {"": ["Tanpa kacamata", 0], "hitam": ["Kacamata hitam", 80000], "bening": ["Kacamata baca", 65000]}
const MASKER := {"": ["Tanpa masker", 0], "kain": ["Masker kain", 15000], "medis": ["Masker medis", 8000]}
const CAT_RAMBUT := [Color(0, 0, 0, 0), Color(.055, .022, .010), Color(.30, .165, .055), Color(.22, .022, .012), Color(.20, .21, .22), Color(.02, .07, .18), Color(.13, .055, .020), Color(.10, .006, .012), Color(.42, .10, .16), Color(.10, .03, .16), Color(.03, .14, .06), Color(.58, .56, .52)]
const AWAL := {"baju": "kaos", "w": 0, "celana": 0, "topi": "", "wt": 0, "mata": "", "masker": "", "rambut": "asli", "cat": 0, "kulit": 3, "jenggot": "asli", "muka": {}, "badan": {}, "dasar": 0, "nama": "Dika", "jadi": false, "punya": ["kaos"]}
var u: Node; var laci: Laci; var kios := ""; var _isi := Callable(); var pasangan := {}; var _dulu := ""; var _coba := {}; var _awal := {}; var _pangkas := false
static var NAMA := "Dika"; static var CEWEK := false; static var _rx: RegEx
## tulisan cerita memanggil tokoh menurut nama dan tubuh yang dipilih; diri = kalimat tokoh sendiri (panggilan ke orang lain tidak ikut berubah)
static func sapa(t: String, diri := false) -> String:
	if CEWEK and not diri:
		if _rx == null: _rx = RegEx.create_from_string("\\b(Mas|Bang|Abang)\\b(?! (?!Dika)[A-Z])")
		var h := ""; var k := 0
		for m in _rx.search_all(t): h += t.substr(k, m.get_start() - k) + {"Mas": "Mbak", "Bang": "Kak", "Abang": "Kakak"}[m.get_string(1)]; k = m.get_end()
		t = (h + t.substr(k)).replace("kalau laki-laki saya", "kalau perempuan saya")
	return t.replace("Dika", NAMA) if NAMA != "Dika" else t
func siap(ut: Node) -> void: u = ut; pakai()
func simpanan() -> Dictionary: var g: Dictionary = AWAL.duplicate(true); g.merge(u.cerita.V.get("gaya", {}), true); return g
## yang sedang dipakai; selama mencoba di toko = yang di cermin, belum tentu dibayar
func G() -> Dictionary: return _coba if _coba.size() else simpanan()
func punya(n: String) -> bool: return n == "" or n in simpanan().punya
var _jas := false
## jas hujan biru dipakai sendiri selama naik motor kehujanan
func jas(ya: bool) -> void:
	if ya == _jas: return
	_jas = ya; pakai()
func ciri(g := G()) -> String: return "%s %d %d %s %s %s %s %d %s" % [g.baju, g.w, g.celana, g.topi, g.mata, g.masker, g.rambut, g.cat, g.jenggot]
func nama() -> String: return str(G().nama)
func cewek() -> bool: return Rupa.DASAR[int(G().dasar)].p
## muka tertutup: orang susah mengenali
func tertutup() -> bool: var o: Orang = u.pemain.orang; return G().masker != "" or o.helm.visible
func atur(k: String, v) -> void:
	var g := G(); g[k] = v
	if _coba.is_empty(): u.niaga.tulis("gaya", g)
	pakai()
func pakai() -> void:
	var g := G().duplicate(); var i := int(g.dasar); NAMA = str(g.nama); CEWEK = Rupa.DASAR[i].p; var p: Pemain = u.pemain
	if _pangkas: g.topi = ""; g.masker = ""; g.mata = ""
	if Rupa.ada(i) and p.orang.jenis != Rupa.DASAR[i].m: p.ganti_orang(Rupa.DASAR[i].m); u.kelahi.lepas_alat()
	kenakan(p.orang, g, _jas); pasangan = {}; for k in ["topi", "mata", "masker"]: pasangan[k] = [g[k], Diri._bagian(p.orang).get("t_" + k)]
static func kenakan(o: Orang, g: Dictionary, jas_ := false) -> void: Diri.kenakan(o, g, jas_)
func _process(_dt: float) -> void:
	if u == null or u.kontrol == null: return
	var o: Orang = u.pemain.orang; Diri.helm(o, o.helm.visible or (o.proyek != null and o.proyek.visible), o.helm.visible)
# ---------------------------------------------------------------- toko baju, pangkas rambut, lemari
func _boleh_masuk() -> bool:
	if u.hukum.terlihat(): u.pesan("\"Jangan bawa-bawa polisi ke sini!\" Lepaskan diri dulu dari pandangan mereka.", 4); return false
	return true
func toko(id: String) -> void:
	if not _boleh_masuk(): return
	_mulai(id, Niaga.TOKO[id][5]); _isi = _isi_toko.bind(true); _isi.call()
func lemari(L: Laci) -> void:
	laci = L; kios = ""; _dulu = ciri(); if not laci.ditutup.is_connected(_selesai): laci.ditutup.connect(_selesai)
	_isi = _isi_toko.bind(false); _isi.call()
func buka_lemari() -> void: lemari(Laci.buka(u, "Lemari baju"))
func pangkas(id: String) -> void:
	if not _boleh_masuk(): return
	_pangkas = true; _mulai(id, Niaga.TOKO[id][5]); _isi = _isi_pangkas; _isi.call()
func _mulai(id: String, n: String) -> void:
	kios = id; _awal = simpanan(); _dulu = ciri(_awal); _coba = _awal.duplicate(true); pakai(); var k: Niaga.Kios = u.niaga.K[id]; var P := k.T * (Vector3(1.9, 0, -.4) if k.j == "baju" else Vector3(1.95, 0, .2)); u.pindah(P, k.g.rotation.y); laci = Laci.buka(u, n); laci.ditutup.connect(_selesai)
## keluar toko: barang yang belum dibayar dilepas, warna dan barang milik sendiri tetap dipakai
func _selesai() -> void:
	if _coba.size():
		var g := _coba; var lepas := false
		for z in _tagihan(): g[z[0]] = _awal[z[0]]; lepas = true
		_coba = {}; _pangkas = false; u.niaga.tulis("gaya", g); pakai()
		if lepas: u.pesan("Yang belum dibayar dilepas lagi.", 3)
	if _dulu != "" and ciri() != _dulu and u.hukum.bintang > 0 and u.hukum.lihat > 2.0: u.hukum.mengecoh()
	_dulu = ""; if not u.cerita.terikat() and u.hukum.bintang == 0 and kios != "": u.cerita.simpan_bebas()
	kios = ""
## [kunci, tulisan, harga] semua yang dicoba tapi belum dibayar
func _tagihan() -> Array:
	var L := []; if _coba.is_empty(): return L
	for z in [["baju", BAJU], ["topi", TOPI], ["mata", MATA], ["masker", MASKER]]: if not punya(_coba[z[0]]): L.append([z[0], z[1][_coba[z[0]]][0], z[1][_coba[z[0]]][1]])
	if _coba.rambut != _awal.rambut: L.append(["rambut", Rambut.GAYA[_coba.rambut][0], Rambut.GAYA[_coba.rambut][1]])
	if int(_coba.cat) != int(_awal.cat): L.append(["cat", "Cat rambut" if int(_coba.cat) else "Kembali ke warna asli", 60000 if int(_coba.cat) else 20000])
	if _coba.jenggot != _awal.jenggot: L.append(["jenggot", "Kumis dan jenggot", 15000])
	return L
func _total() -> int:
	var n := 0
	for z in _tagihan(): n += z[2]
	return n
func _bayar() -> void:
	var L := _tagihan(); var n := _total(); if n == 0 or not u.niaga.bayar(n): return
	for z in L: if z[0] in ["baju", "topi", "mata", "masker"]: _coba.punya = _coba.punya + [_coba[z[0]]]
	_awal = _coba.duplicate(true); u.niaga.tulis("gaya", _coba.duplicate(true)); u._bunyi("klik"); u.pesan("Dibayar %s. Terima kasih!" % Layan.rp(n), 3); _isi.call()
func _kasir() -> void:   # tombol bayar selalu di atas, menyebut totalnya
	var L := _tagihan(); if L.is_empty(): laci.tulisan("Ketuk untuk mencoba di cermin. Uangmu baru berkurang kalau menekan Bayar.", 16); return
	var b := laci.baris("bayar", "Bayar " + ", ".join(L.map(func(z): return z[1])), Layan.rp(_total()), _bayar); for n in ["normal", "hover"]: b.add_theme_stylebox_override(n, Dialog.gaya(Color(.13, .42, .30), 12, 13))
	laci.baris("batal", "Batal, kembalikan seperti tadi", "", func(): _coba = _awal.duplicate(true); pakai(); _isi.call())
func _coba_(k: String, v) -> void: atur(k, v); _isi.call()
func _isi_toko(jualan: bool) -> void:
	var g := G(); var geser := laci.gulir.scroll_vertical; laci.kosong(); laci.judul(Niaga.TOKO[kios][5] if kios != "" else "Lemari baju", u.niaga.uangmu() if jualan else "Pakai yang sudah kamu punya.")
	if jualan: _kasir()
	else: laci.baris("rupa", "Ubah tokoh: muka, kulit, badan, nama", ">", func(): Pencipta.buka(u, false))
	for z in [["Baju", "baju", BAJU], ["Topi dan kerudung", "topi", TOPI], ["Kacamata", "mata", MATA], ["Masker", "masker", MASKER]]:
		laci.tulisan(z[0], 19, Kontrol.AKSEN)
		for n in z[2]: if (jualan or punya(n)) and (n != "kerudung" or cewek()) and (n != "peci" or not cewek()): laci.baris(z[1] + "_" + n, z[2][n][0], ("dipakai" if punya(n) else "dicoba  " + Layan.rp(z[2][n][1])) if g[z[1]] == n else ("punya" if punya(n) else Layan.rp(z[2][n][1])), _coba_.bind(z[1], n), false, g[z[1]] == n)
		if z[1] == "baju": laci.tulisan("Warna baju", 17); laci.warna("wb", WARNA, int(g.w), func(i): _coba_("w", i)); laci.tulisan("Celana", 17); laci.warna("wc", [Color(.10, .16, .28)] + CELANA.slice(1), int(g.celana), func(i): _coba_("celana", i))
		if z[1] == "topi" and g.topi not in ["", "peci"]: laci.tulisan("Warna topi" if g.topi != "kerudung" else "Warna kerudung", 17); laci.warna("wt", WARNA, int(g.wt), func(i): _coba_("wt", i))
	laci.tulisan("Masker dan helm menutup muka: orang lebih susah mengenalimu.", 16); laci.gulir.set_deferred("scroll_vertical", geser)
func _isi_pangkas() -> void:
	var g := G(); var geser := laci.gulir.scroll_vertical; laci.kosong(); laci.judul(Niaga.TOKO[kios][5], u.niaga.uangmu()); _kasir(); laci.tulisan("Potongan", 19, Kontrol.AKSEN)
	for n in Rambut.daftar(int(g.dasar)): laci.baris("r_" + n, Rambut.GAYA[n][0], "sekarang" if _awal.rambut == n else Layan.rp(Rambut.GAYA[n][1]), _coba_.bind("rambut", n), false, g.rambut == n)
	laci.tulisan("Cat rambut  Rp60.000", 19, Kontrol.AKSEN); laci.warna("cat", [Color(.02, .02, .02)] + CAT_RAMBUT.slice(1), int(g.cat), func(i): _coba_("cat", i))
	if not cewek():
		laci.tulisan("Kumis dan jenggot  Rp15.000", 19, Kontrol.AKSEN)
		for n in Rupa.JENGGOT: laci.baris("j_" + n, Rupa.JENGGOT[n], "sekarang" if _awal.jenggot == n else "", _coba_.bind("jenggot", n), false, g.jenggot == n)
	if _awal.topi != "": laci.tulisan("Topimu dilepas dulu selama dipangkas.", 16)
	laci.gulir.set_deferred("scroll_vertical", geser)
## kamera di depan muka selagi memilih; rambut dari dekat, baju seluruh badan
func kamera(_dt: float) -> bool:
	if _dulu == "" or laci == null or not is_instance_valid(laci) or u.pilih_ != laci: return false
	var p: Pemain = u.pemain; var rambut: bool = kios != "" and Niaga.TOKO[kios][0] == "pangkas"; var P := p.global_position + Vector3(0, 1.58 if rambut else 1.05, 0); var a := p.hadap + .42; var j := 1.35 if rambut else 2.9; var ke := P + Vector3(sin(a), .06, cos(a)) * j
	var h := get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(P, ke, 2 | 32)); if h: ke = P + (ke - P) * maxf(.4, (h.position.distance_to(P) - .15) / j)
	u.kamera.fov = 42; u.kamera.global_transform = Transform3D(Basis.IDENTITY, ke).looking_at(P); u.kamera.global_position += u.kamera.global_basis.x * (j * .27); return true
