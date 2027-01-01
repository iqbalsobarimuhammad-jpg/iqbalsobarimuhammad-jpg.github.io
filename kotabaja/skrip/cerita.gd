class_name Cerita extends Node3D
## Penjalan cerita: langkah demi langkah dari berkas naskah, tokoh di tempatnya, kamera percakapan, penunjuk jalan, dan simpanan.
const DASAR := "res://aset/cerita/dasar.json"; const KISAH := "res://aset/cerita/kisah.json"; const SIMPANAN := "user://cerita.json"; const VERSI := 5
var u: Node; var D := {}; var V := {}; var V0 := {};   # V0: nilai saat adegan dimulai, yang ditulis bila menyimpan di tengah adegan
var i := 0; var aktif := false; var adegan := {}; var dlg: Dialog; var layan: Layan; var papan: Papan; var menu: Control
var orang := {}; var bonceng: Orang; var tuju = null; var teks := ""; var jarak := 0.0; var sisa := -1.0; var bab := ""   # bab: jenis langkah yang sedang berjalan
var _sorot := ""; var _lawan := ""; var _acak := RandomNumberGenerator.new(); var _antre: Array = []; var _jalan := {}; var _ob := 0; var _tob := 0.0; var subjudul := []; var kabar := []; var berkas := SIMPANAN; var _potong := false; var _pos := Vector3.INF
var jaring := AStar2D.new(); var lintas := PackedVector2Array(); var _tg := 0.0; var pilar: MeshInstance3D; var terang: OmniLight3D; var saran := ""; var izin: Izin
func siap(ut: Node, lap: CanvasLayer) -> void:
	u = ut; _acak.seed = 5; izin = Izin.new(); izin.c = self; izin.d = Izin.baca(); add_child(izin)
	papan = Papan.new(); papan.c = self; lap.add_child(papan); dlg = Dialog.new(); muat(); lap.add_child(dlg); layan = Layan.new(); lap.add_child(layan); V = D["var"].duplicate(true); V0 = V.duplicate(true)
	dlg.selesai.connect(_dialog_selesai); dlg.berbicara.connect(_berbicara); dlg.nilai_berubah.connect(_kabari); layan.beres.connect(_layan_beres)
	var g: Dictionary = u.dunia.D.gps; for k in g.n.size(): jaring.add_point(k, Vector2(g.n[k][0], g.n[k][1]))
	for e in g.e: jaring.connect_points(int(e[0]), int(e[1]), e[2] > 0)
	pilar = MeshInstance3D.new(); var m := CylinderMesh.new(); m.top_radius = 1.0; m.bottom_radius = 1.0; m.height = 2.2; m.cap_top = false; m.cap_bottom = false; m.radial_segments = 28; m.rings = 1
	var s := Shader.new(); s.code = "shader_type spatial; render_mode unshaded, blend_add, cull_disabled, depth_draw_never, shadows_disabled, fog_disabled; uniform vec3 w = vec3(1.,.66,.12); void fragment(){ ALBEDO=w; ALPHA=pow(UV.y*2.,1.5)*(.34+.10*sin(TIME*3.))*smoothstep(1.2,5.,-VERTEX.z); }"; var w := ShaderMaterial.new(); w.shader = s; m.material = w; pilar.mesh = m; pilar.visible = false; add_child(pilar); terang = OmniLight3D.new(); terang.omni_range = 3.6; terang.light_energy = .75; terang.light_color = Color(1, .90, .78); terang.visible = false; add_child(terang)   # cahaya lembut ke wajah saat bicara malam di luar
# ---- naskah ----
var las: Las
## bagian dasar selalu ada; Main Story (kisah) digabung di atasnya kalau berkasnya terpasang
func muat() -> void:
	D = JSON.parse_string(FileAccess.get_file_as_string(DASAR)); D["utama"] = Izin.pasang(); D["langkah"] = []
	if D.utama:
		var K: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(KISAH)); for k in ["var", "tokoh", "barang", "dialog"]: D[k].merge(K[k], true)
		for k in ["adegan", "pesan", "agenda", "takdir"]: D[k] += K[k]
		for k in ["jadwal", "obrol"]: for n in K[k]: D[k][n] = D[k].get(n, []) + K[k][n]
	dlg.tokoh = D.tokoh
## di menu awal: Main Story baru saja terpasang, atau izinnya baru saja berubah
func muat_ulang() -> void: if Izin.pasang() != D.utama: muat(); u.kisah.naskah(); u.takdir.D = D.takdir
# ---- mulai, lanjut, simpan ----
const MOTOR_BAPAK := {"id": 1, "j": "bebek", "p": [1118.85, 0.0, 557.47, -.24], "rumah": true, "w": [.10, .22, .16], "w2": [.10, .22, .16], "mod": {}, "rusak": 0.0, "bensin": 34.0}
func _isi_lain() -> void: u.bengkel.pasang(V.garasi); u.tarikan.pasang(V.tarikan); u.takdir.pasang(V.takdir); u.niaga.segar(); u.gaya.pakai(); u.sampingan.bubar(); u.kisah.pasang(); if u.geng: u.geng.pasang()
## hidup baru: Senin jam enam pagi, di kamar sendiri
func baru(tokoh := {}) -> void:
	_henti(); V = D["var"].duplicate(true); V.gaya = tokoh.duplicate(true); V.garasi = [MOTOR_BAPAK.duplicate(true)]; u.nasib.pasang({}); _isi_lain(); V0 = V.duplicate(true); u.hukum.bersihkan(); u.tandai(null, "")
	var t := titik(["rumah", "bangun"]); _taruh(Vector3(t[0], t[1], t[2]), t[3]); simpan_bebas()
func lanjut() -> bool:   # mulai lagi di tempat dan jam menyimpan
	var s := baca(berkas); if s.is_empty(): return false
	_henti(); V = D["var"].duplicate(true); for k in s["var"]: V[k] = s["var"][k]   # peubah yang tidak dikenal tetap disimpan: mungkin milik Main Story yang belum terpasang
	_jam_dari(s); _isi_lain(); V0 = V.duplicate(true); u.hukum.bersihkan(); u.tandai(null, ""); var p: Array = s.pos; _taruh(Vector3(p[0], p[1], p[2]), p[3]); return true
func bebas(tokoh := {}) -> void: if not lanjut(): baru(tokoh)
func _jam_dari(s: Dictionary) -> void:
	if s.get("nasib") is Dictionary: u.nasib.pasang(s.nasib)
	else: u.nasib.pasang({"jam": 19.5 if s.get("malam", false) else 8.0})
	if u.nasib.beku: u.atur.malam = s.get("malam", false); u.terapkan()
## nilai yang berubah di luar naskah (ongkos, makan, denda, kejahatan) ikut masuk ke simpanan tengah langkah
func ubah(k: String, n: float) -> void:
	for W in [V, V0]: W[k] = clampf(float(W.get(k, 0)) + n, 0, 100) if k in ["nama", "jahat"] else (maxf(0, W.get(k, 0) + n) if k == "uang" else (clampf(W.bintang + n, 1, 5) if k == "bintang" else W.get(k, 0) + n))
	_kabari(k, n)
func bayar(n: int) -> void: ubah("uang", -n)
func ada_simpanan() -> bool: return not baca(berkas).is_empty()
func _henti() -> void:
	aktif = false; adegan = {}; if u.tarikan: u.tarikan.batal("")
	for k in orang.keys(): _hapus(k)
	if bonceng: bonceng.queue_free(); bonceng = null
	tuju = null; teks = ""; saran = ""; sisa = -1; lintas = PackedVector2Array(); subjudul = []; kabar = []; _antre = []; _jalan = {}; bab = ""; _sorot = ""; dlg.visible = false; layan.visible = false; pilar.visible = false
	if las: las.queue_free(); las = null; u.kontrol.visible = true
func simpan_bebas() -> void: _tulis(V0 if aktif else V)   # di titik simpan, sesudah tidur, dan sesudah satu urusan selesai
func _tulis(W: Dictionary) -> void:
	W.garasi = u.bengkel.data(); W.tarikan = u.tarikan.data(); W.takdir = u.takdir.data(); var p: Vector3 = u.pemain.global_position; var d := {"versi": VERSI, "nasib": u.nasib.data(), "var": W, "pos": [p.x, p.y, p.z, u.pemain.arah]}
	if tulis(berkas, d) != OK: u.pesan("Simpanan gagal ditulis. Cek ruang di HP ya.", 5)
static func tulis(f: String, d: Dictionary) -> Error:   # berkas sementara dulu, simpanan lama jadi cadangan, baru ganti nama
	var t := FileAccess.open(f + ".tmp", FileAccess.WRITE); if t == null: return FileAccess.get_open_error()
	if not t.store_string(JSON.stringify(d)): return ERR_FILE_CANT_WRITE
	t.close(); if FileAccess.file_exists(f): DirAccess.rename_absolute(f, f + ".bak")
	return DirAccess.rename_absolute(f + ".tmp", f)
static func baca(f: String) -> Dictionary:
	for p in [f, f + ".bak"]:
		if not FileAccess.file_exists(p): continue
		var j := JSON.new(); if j.parse(FileAccess.get_file_as_string(p)) != OK: continue
		var d = j.data; if not d is Dictionary: continue
		if int(d.get("versi", 0)) != VERSI: continue   # sebelum 0.17 ceritanya beda sama sekali; dari versi yang lebih baru: jangan dipaksa
		if d.get("var") is Dictionary and d.get("pos") is Array and d.pos.size() == 4: return d
	return {}
# ---- langkah ----
func L() -> Dictionary: return D.langkah[i] if i >= 0 and i < D.langkah.size() else {}
## menjalankan satu adegan dari awal sampai habis
func main(a: Dictionary) -> void:
	if aktif: return
	adegan = a; D.langkah = a.langkah; V0 = V.duplicate(true); aktif = true; i = -1; dlg.telepon = a.cara == "telepon"; _maju()
func _beres() -> void:
	var a := adegan; aktif = false; adegan = {}; tuju = null; teks = ""; saran = ""; sisa = -1; lintas = PackedVector2Array(); subjudul = []; bab = ""; _sorot = ""; dlg.telepon = false
	for k in orang: if not orang[k].has_meta("warga"): orang[k].set_meta("usang", true)
	if a.id != "": V.sudah[a.id] = snappedf(u.nasib.total(), .01)
	if a.has("waktu"): u.nasib.maju(a.waktu)
	V0 = V.duplicate(true); u.kontrol.bersih(); u.kontrol.susun(); if a.id != "" and u.kisah.shift.is_empty() and not a.has("akhir"): simpan_bebas()
	if a.has("akhir"): a.akhir.call()
	u.kisah.selesai(a)
## pemain meninggalkan urusan di tengah jalan: semua kembali seperti sebelum adegan ini
func tinggalkan() -> void:
	if not aktif: return
	var a := adegan; V = V0.duplicate(true); _henti(); u.kontrol.bersih(); u.kontrol.susun(); u.kisah.order_ditolak(a)
func kunci() -> bool: return dlg.visible or layan.visible or menu != null or las != null or u.pilih_ != null or (u.peta != null and u.peta.visible)   # pemain tidak boleh bergerak
func terikat() -> bool: return aktif and (kunci() or sisa >= 0 or bonceng != null or bab in ["datang", "layani", "antre"])
func _maju() -> void:
	if not aktif: return
	u.kisah.kini(); i += 1; while i < D.langkah.size() and not Dialog.benar(V, L().get("if")): i += 1
	if i >= D.langkah.size(): _beres(); return
	_mulai_langkah()
func _mulai_langkah() -> void:
	var s := L(); tuju = null; teks = s.get("teks", ""); saran = ""; sisa = -1; lintas = PackedVector2Array(); subjudul = []; _ob = 0; _tob = 0; bab = s.j; _tg = 0; _pos = u.pemain.global_position
	var tinggal: Array = [s.get("siapa", ""), s.get("teman", "")] + ([L_sebelum()] if s.has("lepas") else []); 
	for k in orang.keys():
		if k not in tinggal and not _jalan.has(k) and not orang[k].has_meta("warga"): orang[k].set_meta("usang", true)   # menghilang sendiri setelah pemain menjauh
	match s.j:
		"dialog": _buka(s.id)
		"las": _las(s)
		"muncul": var h: float = u.pemain.arah - PI / 2; var P: Vector3 = u.pemain.global_position + Vector3(sin(h), 0, cos(h)) * 1.5; _hadirkan(s.siapa, Vector3(P.x, u.dunia.tinggi_di(P.x, P.z, P.y + .3), P.z), h + PI); _maju()
		"preman": u.kelahi.munculkan_preman(2, false); _maju()
		"bicara":
			var t := titik(s.di); _hadirkan(s.siapa, Vector3(t[0], t[1], t[2]), t[3] + PI / 2); tuju = Vector3(t[0], t[1], t[2])
			if s.has("temandi"): var q := titik(s.temandi); _hadirkan(s.teman, Vector3(q[0], q[1], q[2]), q[3] + PI / 2)
		"pergi":
			var t := titik(s.ke); tuju = Vector3(t[0], t[1], t[2]); if s.has("bonceng"): _naikkan(s.bonceng)
		"layani": var t := titik(["toko", "kasir"]); tuju = Vector3(t[0], t[1], t[2]); teks = "Layani pembeli di meja kasir"; _datangkan(s.siapa, "pembeli")
		"datang": var t := titik(["toko", "kasir"]); tuju = Vector3(t[0], t[1], t[2]); teks = "Ada yang datang ke toko"; _datangkan(s.siapa, "ormas1"); _datangkan(s.teman, "ormas2")
	if s.get("waktu", false): _hitung_lintas(); sisa = _panjang() / 8.5 + 35.0
	u.kontrol.bersih(); u.kontrol.susun()
func L_sebelum() -> String: return D.langkah[i - 1].get("bonceng", "") if i > 0 else ""
func titik(t: Array) -> Array: return [t[0], u.dunia.tinggi_di(t[0], t[1], .5), t[1], t[2]] if t[0] is float else u.dunia.D.tempat[t[0]].titik[t[1]]
func _taruh(p: Vector3, h: float) -> void:
	var pm: Pemain = u.pemain
	if pm.urusan in ["terpental", "bangkit"]: u.tabrakan.bubar()
	if pm.motor or pm.urusan != "":   # turun paksa sebelum dipindah
		if pm.motor: pm._lepas()
		pm.urusan = ""; pm.tuju = null; pm.orang.helm.visible = false
	pm.taruh(p, h); u.yaw = h - PI / 2; u._yaw = u.yaw; u._diam_kamera = 0; u.pusat_kamera = pm.global_position + Vector3(0, 1.5, 0); u.urus_parkir(Vector2(p.x, p.z), 6)
func _buka(id: String) -> void:
	u.pemain.masukan = Vector2.ZERO; u.pemain.gas = 0; u.pemain.rem_ = 0; u.kontrol.bersih(); dlg.V = V; dlg.mulai(D.dialog[id], u.kontrol.aman); u.kontrol.visible = false
func _dialog_selesai() -> void:
	var s := L(); _sorot = ""; u.kontrol.visible = true; for k in orang: _gaya(k, false); if orang[k].wajah: orang[k].wajah.diam()
	if u.pemain.orang.wajah: u.pemain.orang.wajah.diam()
	match s.j:
		"layani":
			if s.minta.is_empty(): _pulangkan(s.siapa); _maju(); return
			if bab == "antre": bab = "ambil"; layan.mulai(D.barang, s.minta, int(s.bayar), D.tokoh[s.siapa].nama, u.kontrol.aman, s.get("diam", false)); u.kontrol.visible = false; _sorot = s.siapa; _lawan = s.siapa; _potong = true; return
			_pulangkan(s.siapa); _maju()
		"datang": _pulangkan(s.siapa); _pulangkan(s.teman); _maju()
		"dialog":
			if s.has("lepas"): for k in orang: if not orang[k].has_meta("warga"): orang[k].set_meta("usang", true)
			_maju()
		"bicara":
			if s.get("waktu", false): u._bunyi("klik")
			_maju()
		_: _maju()
func _layan_beres(selisih: int) -> void:
	if selisih > 0: V.uang -= selisih; _kabari("uang", -selisih); u.pesan("Kembaliannya kelebihan %s. Dipotong dari upahmu." % Layan.rp(selisih), 5)
	if layan.salah == 0: V.nama = minf(100, V.nama + 1); _kabari("nama", 1)
	u._bunyi("klik"); bab = "akhir"; _buka(L().akhir)
func _kabari(k: String, n: float) -> void:
	var t: String = {"uang": ("+" if n > 0 else "") + Layan.rp(int(n)), "nama": "Nama baik %+d" % n, "koneksi": "Koneksi %+d" % n, "bukti": "Bukti %+d" % n, "bintang": "Bintang %+.1f" % n, "jahat": "Kejahatan %+d" % n}.get(k, ""); if t and n != 0: kabar.append([t, 3.6, n > 0, k == "jahat"])
func _process(dt: float) -> void:
	if u == null or u.kontrol == null: return
	kabar = kabar.filter(func(k): return k[1] > 0); for k in kabar: k[1] -= dt
	_gerakkan(dt); if kunci(): _tahan(dt)
	if not aktif: pilar.visible = false; return
	var p: Pemain = u.pemain; var s := L()
	if p.global_position.distance_to(_pos) > 200 and s.j == "layani": pass
	if tuju != null and not kunci():
		jarak = Vector2(p.global_position.x - tuju.x, p.global_position.z - tuju.z).length(); _tg -= dt; if _tg <= 0: _tg = 1.2; _hitung_lintas()
		if sisa >= 0: sisa = maxf(0, sisa - dt); V.tepat = 1 if sisa > 0 else 0
		_obrolan(dt, s); saran = ""
		match s.j:
			"pergi", "bicara":
				if jarak < s.r and absf(p.global_position.y - tuju.y) < 2.4:
					if s.has("bonceng") and (p.motor == null or bonceng == null or bonceng.global_position.distance_to(p.global_position) > 4): saran = "Penumpangmu ikut jatuh. Naik lagi ke motormu" if bonceng and bonceng.get_parent() == u.tabrakan else "Penumpangmu masih di motor"
					elif s.get("dua", false) and (p.motor == null or not p.motor.dua): saran = "Naik motor dulu. Penumpangnya mau dibonceng"
					elif p.motor and not s.get("atas", false) and s.j != "pergi": saran = "Turun dulu dari kendaraan"
					elif p.motor and absf(p.laju) > 3.0: saran = "Berhenti di sini"
					elif p.urusan != "" or p.udara: pass
					elif s.j == "pergi": u._bunyi("klik"); _maju()
					else: _buka(s.id)
			"layani", "datang":
				var datang := not _jalan.has(s.siapa) and not _jalan.has(s.get("teman", "")); var di := jarak < 2.0 and p.motor == null
				teks = ("Pembeli sudah menunggu di meja kasir" if s.j == "layani" else "Hadapi tamu dari balik meja kasir") if datang and not di else ("Layani pembeli di meja kasir" if s.j == "layani" else "Ada yang datang ke toko")
				if datang and di: bab = "antre"; _buka(s.id)
	pilar.visible = tuju != null and not kunci() and jarak < 260; if pilar.visible: pilar.global_position = tuju + Vector3(0, 1.1, 0); var r: float = clampf(float(s.get("r", 1.2)) * .35, .5, 1.7); pilar.scale = Vector3(r, 1, r)
func _las(s: Dictionary) -> void:
	if las: return
	u.pemain.masukan = Vector2.ZERO; las = Las.buka(u, s.mode == "tes"); las.beres.connect(_las_beres.bind({"tes": "las", "latihan": "latih", "kerja": "nilai_kerja"}[s.mode]))
func _las_beres(n: int, k: String) -> void: las = null; V[k] = n; _maju()
func _tahan(dt: float) -> void:
	var p: Pemain = u.pemain; p.gas = 0; p.rem_ = 0; p.masukan = Vector2.ZERO; p.lari = false; if p.motor: p.laju = move_toward(p.laju, 0, 13.0 * dt)
	var o: Orang = orang.get(_lawan)
	if (dlg.visible or layan.visible) and o:
		var ke := o.global_position - p.global_position
		if ke.length() < 12.0: u.yaw = lerp_angle(u.yaw, atan2(-ke.x, -ke.z), 1 - exp(-dt * 6)); u.pitch = lerpf(u.pitch, -.12, dt * 4); u._diam_kamera = 0; if p.motor == null and p.urusan == "": p.hadap = lerp_angle(p.hadap, atan2(ke.x, ke.z), 1 - exp(-dt * 7))
func _obrolan(dt: float, s: Dictionary) -> void:
	if not s.has("obrolan"): return
	if u.pemain.motor and u.pemain.laju > 2.0 or _tob > 0.0: _tob += dt
	if subjudul.size(): subjudul[2] -= dt; if subjudul[2] <= 0: subjudul = []
	if _ob < s.obrolan.size() and _tob > 3.0 + _ob * 6.4: var b: Array = s.obrolan[_ob]; _ob += 1; var bo: Orang = u.pemain.orang if b[0] == "dika" else bonceng; _wajah(bo, b[1]); subjudul = [Gaya.sapa(D.tokoh[b[0]].nama, true), Gaya.sapa(b[1], b[0] == "dika"), 6.0, Color(D.tokoh[b[0]].w[0], D.tokoh[b[0]].w[1], D.tokoh[b[0]].w[2])]
# ---- tokoh ----
func ada_di(x: float, z: float) -> bool:
	for k in orang: if absf(orang[k].global_position.x - x) < .7 and absf(orang[k].global_position.z - z) < .7: return true
	return false
func _orang(id: String) -> Orang: var o := buat_tokoh(D.tokoh[id], id, u.dunia.gabung, _acak); add_child(o); return o
static func buat_tokoh(T: Dictionary, id: String, bahan: Material, acak: RandomNumberGenerator) -> Orang:
	for t in ["tkk_" + id, "tk_" + id]:   # tokoh dengan badan, umur, dan pakaiannya sendiri
		if not Tokoh.ada(t): continue
		var x := Orang.buat(t, bahan, acak); x.helm.visible = false; x.A.active = true; x.luwes.active = true; Tokoh.halus(x, 2.0); Rambut.helm(x)
		if T.has("helm"): x.pakai_helm_proyek(Color(T.helm[0], T.helm[1], T.helm[2])); Rambut.helm(x)
		return x
	# salinan tanpa berkas cerita: pakai warga biasa
	var o := Orang.buat(Tokoh.warga(str(T.jenis), id), bahan, acak); o.helm.visible = false; o.scale = Vector3.ONE * float(T.get("skala", 1.0)); o.A.active = true; o.luwes.active = true; Tokoh.halus(o, 2.0); if T.has("helm"): o.pakai_helm_proyek(Color(T.helm[0], T.helm[1], T.helm[2]))
	Rambut.helm(o); return o
func _hadirkan(id: String, p: Vector3, h: float) -> void:
	if orang.has(id) and is_instance_valid(orang[id]): _jalan.erase(id); orang[id].remove_meta("usang")
	else: orang[id] = _orang(id)
	var o: Orang = orang[id]; o.global_position = p; o.rotation = Vector3(0, h, 0); o.reset_physics_interpolation(); _gaya(id, false)
func _gaya(id: String, bicara: bool) -> void:
	var T: Dictionary = D.tokoh[id]; var o: Orang = orang[id]; if _jalan.has(id): return
	if T.gaya.begins_with("Sitting"): o.main_(T.gaya if bicara else "Sitting_Idle", 1.0, .35)
	else: o.main_(T.gaya if bicara else T.get("diam", "Diam"), 1.0, .35)
func _hapus(id: String) -> void: orang[id].queue_free(); orang.erase(id); _jalan.erase(id)
func _datangkan(id: String, ke: String) -> void:
	var a := titik(["toko", "antre"]); var b := titik(["toko", ke]); var g := Vector3(0, 0, -.9) if ke == "ormas2" else Vector3.ZERO; _hadirkan(id, Vector3(a[0], a[1], a[2]) + g, 0); _jalan[id] = [Vector3(b[0], b[1], b[2]), b[3] + PI / 2, false]
## pulang: keluar toko, naik ke trotoar, lalu jalan menjauh. Tiap orang ke arah dan titik yang berbeda supaya tidak menumpuk
const TROTOAR := [Vector2(1142.7, 599.2), Vector2(.928, .371)]; var _ke_pulang := 0
func _pulangkan(id: String) -> void:
	var a := titik(["toko", "antre"]); var n := _ke_pulang; _ke_pulang = (_ke_pulang + 1) % 6; var s := 1.0 if n % 2 else -1.0; var L := [Vector3(a[0], a[1], a[2])]
	for j in [s * (1.2 + n * .5), s * (19.0 + n * 2.2)]: var q: Vector2 = TROTOAR[0] + TROTOAR[1] * j; L.append(Vector3(q.x, u.dunia.tinggi(q.x, q.y), q.y))
	_jalan[id] = [L[0], 0.0, true, L.slice(1)]
func _gerakkan(dt: float) -> void:
	var pp: Vector3 = u.pemain.global_position
	for id in _jalan.keys():
		var o: Orang = orang[id]; var z: Array = _jalan[id]; var g: Vector3 = z[0] - o.global_position; g.y = 0; var v := 1.35 * dt
		if g.length() <= v + .03:
			if z.size() > 3 and z[3].size(): z[0] = z[3].pop_front(); continue
			_jalan.erase(id)
			if z[2]: o.set_meta("usang", true)
			else: o.global_position = z[0]
			_gaya(id, false); continue
		g = g.normalized(); var q := o.global_position + g * v; q.y = lerpf(o.global_position.y, u.dunia.tinggi_di(q.x, q.z, q.y + .3), minf(1, dt * 12)); o.global_position = q; o.rotation.y = lerp_angle(o.rotation.y, atan2(g.x, g.z), 1 - exp(-dt * 8)); o.jalan(1.35)
	for id in orang.keys():
		var o: Orang = orang[id]
		if o.has_meta("usang") or (_jalan.has(id) and _jalan[id][2]): _jaga_jarak(o)
		if _jalan.has(id): if _jalan[id][2] and o.global_position.distance_to(pp) > 34.0: _hapus(id)
		if not orang.has(id) or _jalan.has(id): continue
		var ke := pp - o.global_position; var j := ke.length()
		if o.has_meta("usang") and j > 16.0: _hapus(id); continue
		if j < 9.0 and not D.tokoh[id].gaya.begins_with("Sitting"): o.rotation.y = lerp_angle(o.rotation.y, atan2(ke.x, ke.z), 1 - exp(-dt * 4))
		elif j < 6.0: o.luwes.tengok = Vector2(clampf(wrapf(atan2(ke.x, ke.z) - o.rotation.y, -PI, PI), -1.1, 1.1) * .8, 0)
func _jaga_jarak(o: Orang) -> void:   # orang tidak berdiri menembus orang lain
	for k in orang: var b: Orang = orang[k]; if b != o and is_instance_valid(b): o.global_position += Orang.sela(o.global_position, b.global_position)
## jok belakang tiap motor: [mundur, tinggi pinggul]. Pinggul pada gerakan duduk ada 29 cm di belakang dan 47 cm di atas titik orangnya.
const JOK := {"bebek": [-.47, .90], "matic": [-.46, .90], "listrik": [-.46, .90], "sport": [-.50, .98]}
static func dudukkan(o: Orang, m: Kendaraan, nyamping: bool) -> void:
	var J: Array = JOK[m.jenis]; if nyamping: o.position = Vector3(J[0], J[1] - .47, -.29); o.rotation = Vector3(0, PI, 0); o.main_("Sitting_Idle", 1.0, 0.0)
	else: o.position = Vector3(-.40, J[1] - .84, 0); o.rotation = Vector3(0, PI / 2, 0); o.setang(m.jenis, false, 0.0)
func _naikkan(id: String) -> void:   # duduk di jok belakang, pakai helm; perempuan yang minta: menyamping
	if orang.has(id): _hapus(id)
	var m: Kendaraan = u.pemain.motor
	if m == null: return
	bonceng = _orang(id); remove_child(bonceng); m.gantung.add_child(bonceng); dudukkan(bonceng, m, D.tokoh[id].get("nyamping", false)); bonceng.helm.visible = true; bonceng.luwes.tapak = 0; bonceng.reset_physics_interpolation()
func _turunkan(id: String) -> void:
	if bonceng == null: return
	var p := bonceng.global_position; bonceng.queue_free(); bonceng = null; var kiri: Vector3 = u.pemain.depan().rotated(Vector3.UP, PI / 2) * .8; p += kiri; p.y = u.dunia.tinggi_di(p.x, p.z, u.pemain.y + .3); _hadirkan(id, p, 0)
# ---- kamera percakapan ----
func _berbicara(s: String) -> void:
	if bonceng and L().has("lepas"): _turunkan(L_sebelum())
	var l := L(); if l.has("siapa"): _lawan = l.siapa
	elif l.has("lepas"): _lawan = L_sebelum()
	else: _lawan = ""
	if orang.has(s): _lawan = s
	var baru_ := s if orang.has(s) else "pemain"; if baru_ != _sorot: _potong = true
	_sorot = baru_; for k in orang: _gaya(k, k == s)
	var n: Dictionary = dlg._graf[dlg._i]; for k in orang: _wajah(orang[k], dlg.isi_teks(n.t, s) if k == s else "", n.get("m", ""))
	_wajah(u.pemain.orang, dlg.isi_teks(n.t, s) if s == "dika" else "", n.get("m", "")); if bonceng: _wajah(bonceng, dlg.isi_teks(n.t, s) if s == L().get("bonceng", "") else "", n.get("m", ""))
static func _wajah(o: Orang, t: String, m := "") -> void:
	if o == null or o.wajah == null: return
	if t != "": o.wajah.bicara(t, m)
	else: o.wajah.teks = ""
func kepala(o: Orang) -> Vector3:
	var r: Skeleton3D = o.luwes.get_parent(); if not r.has_meta("kpl"): for b in r.get_bone_count(): if r.get_bone_name(b).replace("_", ".") == "DEF-head": r.set_meta("kpl", b)
	return r.global_transform * r.get_bone_global_pose(r.get_meta("kpl", 0)).origin + Vector3(0, .08, 0)
var _km := Transform3D(); var _kf := 40.0
func kamera_(dt: float) -> bool:   # dipanggil utama sesudah kamera biasa; true = kamera sedang dipinjam
	terang.visible = false
	if not (dlg.visible or layan.visible) or _sorot == "": return false
	var P := kepala(u.pemain.orang); var o: Orang = orang.get(_lawan); var A := P; var ke: Vector3; var L_: Vector3 = Vector3(sin(u.pemain.hadap), 0, cos(u.pemain.hadap)) if u.pemain.motor == null else u.pemain.depan(); var f := 40.0
	if o == null: ke = P + L_ * 1.45 + L_.cross(Vector3.UP) * .55 + Vector3(0, .04, 0)
	else:
		var N := kepala(o); A = N if _sorot != "pemain" else P; var B := P if _sorot != "pemain" else N; var g := A - B; g.y = 0; var j := g.length(); g = g.normalized() if j > .1 else L_; var s := g.cross(Vector3.UP)
		if j < 3.4: ke = B - g * .62 + s * .46 + Vector3(0, .10, 0); f = clampf(rad_to_deg(2 * atan(.62 / maxf(j, .8))), 26, 46)
		else: ke = A - g * 1.9 + s * .55 + Vector3(0, .05, 0); f = 38
	var q := PhysicsRayQueryParameters3D.create(A, ke, 2 | 32); var h := get_world_3d().direct_space_state.intersect_ray(q); if h: ke = A + (ke - A) * maxf(.3, (h.position.distance_to(A) - .18) / ke.distance_to(A))
	ke.y = maxf(ke.y, u.dunia.tinggi_di(ke.x, ke.z, ke.y) + .3); var T := Transform3D(Basis.IDENTITY, ke).looking_at(A - Vector3(0, .42 if layan.visible else .10, 0)); 
	if _potong: _km = T; _kf = f; _potong = false
	else: _km = _km.interpolate_with(T, 1 - exp(-dt * 5)); _kf = lerpf(_kf, f, 1 - exp(-dt * 5))
	u.kamera.global_transform = _km; u.kamera.fov = _kf; terang.visible = u.gelap and h_atap(A); terang.global_position = A + (ke - A).normalized() * 1.3 + Vector3(0, .35, 0); return true
func h_atap(A: Vector3) -> bool:   # benar kalau tidak di bawah atap (di dalam ruangan sudah ada lampu)
	var q := PhysicsRayQueryParameters3D.create(A, A + Vector3(0, 24, 0), 32); q.hit_back_faces = true; return get_world_3d().direct_space_state.intersect_ray(q).is_empty()
# ---- penunjuk jalan ----
func _hitung_lintas() -> void:
	if tuju == null: lintas = PackedVector2Array(); return
	var a := Vector2(u.pemain.global_position.x, u.pemain.global_position.z); var b := Vector2(tuju.x, tuju.z); if a.distance_to(b) < 12: lintas = PackedVector2Array([a, b]) if a.distance_to(b) > 6 else PackedVector2Array(); return
	var r := jaring.get_point_path(jaring.get_closest_point(a), jaring.get_closest_point(b)); while r.size() > 1 and a.distance_to(r[1]) <= r[0].distance_to(r[1]): r.remove_at(0)   # titik yang sudah terlewati
	lintas = PackedVector2Array([a]) + r + PackedVector2Array([b])
func jalur_ke(a: Vector2, b: Vector2) -> PackedVector2Array:
	if a.distance_to(b) < 12: return PackedVector2Array([a, b])
	var r := jaring.get_point_path(jaring.get_closest_point(a), jaring.get_closest_point(b), true); while r.size() > 1 and a.distance_to(r[1]) <= r[0].distance_to(r[1]): r.remove_at(0)
	return PackedVector2Array([a]) + r + PackedVector2Array([b])
func panjang_(P: PackedVector2Array) -> float:
	var n := 0.0; for k in P.size() - 1: n += P[k].distance_to(P[k + 1])
	return n
func _panjang() -> float: return panjang_(lintas)
# ---- menu ----
func _layar(w: Color) -> Control: var k := ColorRect.new(); k.color = w; k.set_anchors_preset(Control.PRESET_FULL_RECT); k.mouse_filter = Control.MOUSE_FILTER_STOP; papan.get_parent().add_child(k); return k
func _tulisan(ke: Control, t: String, n: int, w: Color) -> Label: var l := Label.new(); l.text = t; l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; l.add_theme_font_size_override("font_size", n); l.add_theme_color_override("font_color", w); ke.add_child(l); return l
func _tengah(k: Control, l: float) -> VBoxContainer: var c := CenterContainer.new(); c.set_anchors_preset(Control.PRESET_FULL_RECT); c.mouse_filter = Control.MOUSE_FILTER_IGNORE; k.add_child(c); var v := VBoxContainer.new(); v.custom_minimum_size.x = l; v.add_theme_constant_override("separation", 14); c.add_child(v); return v
func buka_menu() -> void:
	if menu: return
	menu = _layar(Color(.02, .03, .045, 1.0)); u.kontrol.visible = false; var s := baca(berkas); var hj := Color(.13, .42, .30); var ab := Color(.10, .13, .18, .94); var a: Rect2 = u.kontrol.aman; var L_: Vector2 = menu.get_viewport_rect().size
	var g := TextureRect.new(); g.texture = load("res://aset/sampul.jpg"); g.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; g.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED; g.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); g.mouse_filter = Control.MOUSE_FILTER_IGNORE; menu.add_child(g)
	var lg := TextureRect.new(); lg.texture = load("res://aset/logo.png"); lg.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; lg.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED; lg.size = Vector2(minf(660, L_.x * .52), minf(420, L_.y * .60)); lg.position = Vector2(a.position.x + 18, L_.y * .5 - lg.size.y * .56); lg.mouse_filter = Control.MOUSE_FILTER_IGNORE; menu.add_child(lg)
	var v := VBoxContainer.new(); v.add_theme_constant_override("separation", 12); v.custom_minimum_size.x = 400; var tg := CenterContainer.new(); tg.position = Vector2(a.end.x - 430, a.position.y); tg.size = Vector2(400, a.size.y); tg.mouse_filter = Control.MOUSE_FILTER_IGNORE; menu.add_child(tg); tg.add_child(v); var P := []
	if not s.is_empty(): P.append(["Lanjut main", func(): lanjut(), hj])
	P.append(["Mulai main" if s.is_empty() else "Mulai hidup baru", func(): _mulai_baru(), hj if s.is_empty() else ab]); if u.takdir.dilihat().size(): P.append(["Ending yang pernah kamu lihat", func(): _buka_ending(), ab])
	if Izin.bawaan == 0: P.append([izin.tulisan_menu(), func(): izin.layar(), ab])
	P.append(["Credit", func(): buka_credit(), ab])
	if not s.is_empty(): var N: Dictionary = s.nasib; _tulisan(v, "%s, %s jam %s, %s" % [Gaya.sapa("Dika", true) if s["var"].get("gaya", {}).get("nama", "") == "" else s["var"].gaya.nama, Nasib.HARI[int(N.hari) % 7], u.nasib.teks_jam(N.jam), Layan.rp(int(s["var"].uang))], 19, Color(.92, .94, .96))
	for p in P: var b := Dialog.tombol(p[0], 25, p[2]); b.alignment = HORIZONTAL_ALIGNMENT_CENTER; v.add_child(b); b.pressed.connect(func(): menu.queue_free(); menu = null; u.kontrol.visible = true; u._bunyi("klik"); p[1].call())
	var bt := _tulisan(menu, "Versi %s BETA. Game ini masih dibuat, jadi masih ada yang berubah. Untuk umur 18 tahun ke atas." % u.VERSI, 16, Color(1, 1, 1, .72)); bt.position = Vector2(a.position.x, a.end.y - 26); bt.size = Vector2(a.size.x, 24); izin.menu_dibuka()
func _mulai_baru() -> void:
	if ada_simpanan(): u.pilihan("Mulai hidup baru?", "Simpanan yang lama akan diganti.", [["Mulai baru", func(): _bikin(baru)], ["Nggak jadi", buka_menu]])
	else: _bikin(baru)
## layar bikin tokoh dulu, sesudah Selesai baru mulai; tokoh dari simpanan lama jadi titik awalnya
func _bikin(f: Callable) -> void:
	var s := baca(berkas); V.gaya = s["var"].get("gaya", {}) if not s.is_empty() else {}; var p := Pencipta.buka(u, true); p.jadi.connect(func(g): f.call(g))
func _buka_ending() -> void:
	var L := Laci.buka(u, "Ending yang pernah kamu lihat", "Hidup yang lain, ujungnya bisa lain."); L.ditutup.connect(buka_menu); for e in u.takdir.dilihat(): L.tulisan(e.judul, 22, Color(1, .86, .5)); L.tulisan(e.naskah[-1], 17)
const CREDIT := [["Pembuat", "Iqbal%s\nCerita, ide, dan arahan. Dibuat bersama Claude Code."], ["Peta", "Bentuk jalan dan bangunan: © kontributor OpenStreetMap (ODbL), Overture Maps, Google Open Buildings (CC BY 4.0), Microsoft Buildings (ODbL)."], ["Orang", "Tubuh, muka, baju, dan rambut semua tokoh dibuat sendiri di atas bentuk dasar MakeHuman (CC0). Gerakan duduk: Quaternius (CC0)."], ["Tekstur dan langit", "Poly Haven (CC0)."], ["Model", "Kendaraan, kereta, ekskavator, gedung, perabot, dan suara dibuat sendiri untuk game ini. Ukuran ekskavator mengikuti acuan dari pembuat game."], ["Mesin game", "Godot Engine (MIT), fisika Jolt (MIT)."], ["Catatan", "Cerita, tokoh, partai, ormas, perusahaan, sekolah, dan aplikasi di game ini karangan. Kemiripan dengan yang sungguhan cuma kebetulan."]]
const KONTAK := "res://aset/pembuat.txt"
func buka_credit() -> void:
	menu = _layar(Color(.02, .03, .045, .94)); u.kontrol.visible = false; var a: Rect2 = u.kontrol.aman; var v := VBoxContainer.new(); v.position = Vector2(a.get_center().x - 460, a.position.y + 8); v.size = Vector2(920, a.size.y - 16); v.add_theme_constant_override("separation", 12); menu.add_child(v); _tulisan(v, "CREDIT", 40, Kontrol.AKSEN); var g := ScrollContainer.new(); g.size_flags_vertical = Control.SIZE_EXPAND_FILL; g.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED; v.add_child(g); var w := VBoxContainer.new(); w.size_flags_horizontal = Control.SIZE_EXPAND_FILL; w.add_theme_constant_override("separation", 6); g.add_child(w)
	var km := "\n" + FileAccess.get_file_as_string(KONTAK).strip_edges() if FileAccess.file_exists(KONTAK) else ""   # alamat pembuat tidak ikut ke repo yang terbuka
	for c in CREDIT: _tulisan(w, c[0], 23, Color(1, .86, .5)); _tulisan(w, (c[1] % km if "%s" in c[1] else c[1]) + "\n", 19, Color(.88, .91, .95))
	var b := Dialog.tombol("Kembali", 24, Color(.13, .42, .30)); v.add_child(b); b.pressed.connect(func(): menu.queue_free(); menu = null; u._bunyi("klik"); buka_menu())
## papan kecil di layar: tujuan, jarak, nilai, kabar, dan obrolan di jalan
class Papan extends Control:
	var c: Cerita; var F: Font
	func _ready() -> void: set_anchors_and_offsets_preset(PRESET_FULL_RECT); mouse_filter = MOUSE_FILTER_IGNORE; F = ThemeDB.fallback_font
	func _process(_d: float) -> void: visible = c.u != null and c.u.kontrol != null and not (c.u.peta and c.u.peta.visible) and c.menu == null; queue_redraw()
	func _t(p: Vector2, t: String, n: int, w: Color, rata := 0) -> float:
		var l := F.get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, n).x; var q := p - Vector2(l * rata * .5, 0); draw_string_outline(F, q, t, HORIZONTAL_ALIGNMENT_LEFT, -1, n, 5, Color(0, 0, 0, .6)); draw_string(F, q, t, HORIZONTAL_ALIGNMENT_LEFT, -1, n, w); return l
	func _bintang(p: Vector2, r: float, isi: bool) -> void:
		var P := PackedVector2Array(); for k in 10: P.append(p + Vector2(0, -r if k % 2 == 0 else -r * .42).rotated(TAU * k / 10)); 
		draw_circle(p, r + 3, Color(.03, .04, .06, .55)); draw_colored_polygon(P, Color(1, .80, .18) if isi else Color(.45, .48, .52, .55))
	func _draw() -> void:
		var a: Rect2 = c.u.kontrol.aman; var x := a.position.x + 166; var y := a.position.y
		if not c.kunci():
			var N: Nasib = c.u.nasib; for n in 3:   # badan: tenaga, kenyang, sehat, di bawah peta bulat
				var q := Vector2(a.position.x + 4, y + 157 + n * 18); var z: float = [N.tenaga, N.kenyang, N.sehat][n] / 100.0; draw_rect(Rect2(q, Vector2(142, 15)), Color(.04, .06, .09, .62)); draw_rect(Rect2(q + Vector2(1, 1), Vector2(140 * z, 13)), [Color(.98, .78, .22), Color(.42, .82, .40), Color(.94, .36, .34)][n] if z > .22 or fmod(Time.get_ticks_msec() / 700.0, 1.0) < .6 else Color(1, 1, 1)); _t(q + Vector2(6, 12.5), ["Tenaga", "Kenyang", "Sehat"][n], 13, Color.WHITE)
			var H: Hukum = c.u.hukum; for n in 5: if H.bintang > 0: _bintang(Vector2(a.end.x - 84 - (4 - n) * 30, y + 30), 13, n < H.bintang and (H.lihat < 1.5 or fmod(H.kedip * 2.4, 1.0) < .55))
			var s := "%s %s    %s    Nama baik %d" % [N.nama_hari(), N.teks_jam(), Layan.rp(int(c.V.uang)), c.V.nama] + ("    Kejahatan %d" % c.V.jahat if c.V.jahat > 0 else ""); draw_rect(Rect2(x - 8, y, F.get_string_size(s, 0, -1, 17).x + 18, 26), Color(.04, .06, .09, .55)); _t(Vector2(x, y + 19), s, 17, Color(1, .86, .5))
			if c.u.tarikan.teks != "": _t(Vector2(x, y + 52), "%s   %s" % [c.u.tarikan.teks, Angkutan.jarak_teks(c.panjang_(c.u.lintas_tanda) if c.u.lintas_tanda.size() > 2 else c.u.tarikan.jarak)], 21, Color.WHITE)
			elif not c.aktif and c.u.tanda != null: _t(Vector2(x, y + 52), "Ke %s   %s" % [c.u.nama_tanda, Angkutan.jarak_teks(c.panjang_(c.u.lintas_tanda))], 21, Color(.62, .86, 1))
			if c.teks != "" and c.u.tarikan.teks == "" and c.u.tarikan.fase != "tawar":
				var j := c._panjang() if c.lintas.size() > 2 else c.jarak; var q := c.teks + ("" if c.tuju == null or j < 8 else ("   %d m" % (roundi(j / 10) * 10) if j < 1000 else "   %.1f km" % (j / 1000)).replace(".", ","))
				_t(Vector2(x, y + 52), q, 21, Color.WHITE)
			var tk: float = c.sisa if c.sisa >= 0 else c.u.tarikan._sisa; var sr: String = c.saran if c.saran != "" else c.u.tarikan.saran
			if tk >= 0: _t(Vector2(x, y + 80), "Pesanan dingin dalam %d:%02d" % [int(tk) / 60, int(tk) % 60] if tk > 0 else "Pesanannya keburu dingin", 19, Color(.6, .95, .6) if tk > 30 else Color(1, .55, .4))
			if sr != "": var ls := F.get_string_size(sr, 0, -1, 25).x; draw_rect(Rect2(a.get_center().x - ls / 2 - 14, a.end.y - 145, ls + 28, 38), Color(.03, .04, .06, .62)); _t(Vector2(a.get_center().x, a.end.y - 118), sr, 25, Color(1, .82, .4), 1)
			if c.subjudul.size():
				var l := F.get_string_size(c.subjudul[1], 0, -1, 23).x; var tx := a.get_center().x; draw_rect(Rect2(tx - l / 2 - 16, a.end.y - 172, l + 32, 62), Color(.03, .04, .06, .66)); _t(Vector2(tx, a.end.y - 150), c.subjudul[0], 16, c.subjudul[3], 1); _t(Vector2(tx, a.end.y - 122), c.subjudul[1], 23, Color.WHITE, 1)
			var tj = c.tuju if c.tuju != null else c.u.tarikan.tuju; var jr: float = c.jarak if c.tuju != null else c.u.tarikan.jarak
			if tj != null and jr > 5 and jr < 320:   # tanda di dunia
				var w: Vector3 = tj + Vector3(0, 2.7, 0); var k: Camera3D = c.u.kamera
				if not k.is_position_behind(w) and c.u.get_viewport().get_visible_rect().grow(40).has_point(k.unproject_position(w)): var p := k.unproject_position(w); draw_colored_polygon(PackedVector2Array([p + Vector2(0, 13), p + Vector2(-10, -3), p + Vector2(0, -8), p + Vector2(10, -3)]), Color(.05, .05, .06, .8)); draw_colored_polygon(PackedVector2Array([p + Vector2(0, 9), p + Vector2(-7, -2), p + Vector2(0, -5), p + Vector2(7, -2)]), Kontrol.AKSEN); _t(p + Vector2(0, -14), "%d m" % jr, 16, Color.WHITE, 1)
		var ks: Kisah = c.u.kisah
		if ks and ks.toast.size() and not c.kunci():   # pesan baru di HP
			var tz: Array = ks.toast; var kd := a.end.x - 452; var tr := minf(1, tz[2] * 3); var bz := clampi(ceili(F.get_multiline_string_size(tz[1], 0, 296, 17).y / F.get_height(17) - .1), 1, 3); draw_style_box(Dialog.gaya(Color(.05, .07, .10, .92 * tr), 14, 8), Rect2(kd, y + 40, 360, 62 + 22 * (bz - 1))); draw_circle(Vector2(kd + 26, y + 71), 13, Color(.16, .62, .40, tr)); draw_string(F, Vector2(kd + 50, y + 64), tz[0], 0, 296, 17, Color(1, .86, .5, tr)); draw_multiline_string(F, Vector2(kd + 50, y + 88), tz[1], 0, 296, 17, 3, Color(1, 1, 1, tr))
		for n in c.kabar.size(): var z: Array = c.kabar[n]; _t(Vector2(a.end.x - 6, y + 172 + n * 28), ("▲ " if z[2] else "▼ ") + z[0], 20, Color(Color(.62, .95, .62) if z[2] != z[3] else Color(1, .62, .5), minf(1, z[1])), 2)
