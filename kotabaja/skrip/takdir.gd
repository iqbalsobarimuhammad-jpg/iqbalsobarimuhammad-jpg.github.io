class_name Takdir extends Node3D
## 30 variasi ending. Satu permainan berujung di satu ending, ditentukan oleh pilihan dan cara main. Syaratnya tidak pernah ditampilkan ke pemain; ending yang pernah dilihat dicatat untuk menu awal.
const BUKU := "user://takdir.json"
var u: Node; var D := []; var H := {}; var buku := {}; var berkas := BUKU; var _tawar := {}; var _main := {}; var _n := 0; var _t := 0.0; var _layar: Control; var _isi: Label; var _putar := 0.0
func siap(ut: Node) -> void: u = ut; D = JSON.parse_string(FileAccess.get_file_as_string("res://aset/cerita/takdir.json")); pasang({}); baca_buku()
func baca_buku() -> void:
	buku = {}; if FileAccess.file_exists(berkas): var j := JSON.new(); if j.parse(FileAccess.get_file_as_string(berkas)) == OK and j.data is Dictionary: buku = j.data
func pasang(d) -> void: H = {"tangkap": 0, "pingsan": 0, "jual": 0, "gelut": 0, "jawab": {}}; _tawar = {}; if d is Dictionary: H.merge(d.duplicate(true), true)
func data() -> Dictionary: return H.duplicate(true)
func tambah(k: String) -> void: H[k] = int(H[k]) + 1; periksa.call_deferred()
func catat(id: String, pilih: int) -> void: H.jawab[id] = pilih
func nilai() -> Dictionary: var V: Dictionary = u.cerita.V; return {"order": u.tarikan.T.n, "garasi": u.bengkel.G.size(), "hari": u.nasib.hari, "tangkap": H.tangkap, "pingsan": H.pingsan, "jual": H.jual, "gelut": H.gelut, "uang": V.uang + V.bank, "nama": V.nama, "jahat": V.jahat, "bukti": V.bukti, "bintang": V.bintang, "koneksi": V.koneksi, "jalur": V.jalur, "kerja": V.kerja, "lulus": V.lulus, "las": V.las, "yuda": V.yuda, "calo": V.calo}
func terbuka(e: Dictionary) -> bool: return e.has("syarat") and Dialog.benar(nilai(), e.syarat)
func dilihat() -> Array: return D.filter(func(e): return buku.has(e.id))
## dipanggil sesudah hal penting terjadi; menawarkan ending yang baru terbuka
func periksa() -> void:
	if not _main.is_empty() or u.nasib.beku and not u.hukum.aktif: return
	for e in D:
		if buku.has(e.id) or u.nasib.total() < _tawar.get(e.id, -1.0) or not terbuka(e): continue
		if u.sibuk() or u.cerita.aktif or u.berhenti(): get_tree().create_timer(6.0).timeout.connect(periksa); return
		_tawar[e.id] = u.nasib.total() + 48.0;   # ditolak: ditanya lagi dua hari kemudian
		u.pilihan("Ujung jalan", "Semua yang kamu pilih selama ini membawamu ke sini. Kalau diteruskan, ceritamu tamat dengan cara ini.", [["Teruskan sampai tamat", mainkan.bind(e)], ["Belum, aku masih mau jalan lain", func(): pass]]); return
# ---- adegan penutup ----
func mainkan(e: Dictionary) -> void:
	if not _main.is_empty(): return
	if u.sibuk() or u.pemain.motor != null: u.pesan("Turun dari kendaraan dan selesaikan urusanmu dulu.", 4); return
	var p: Pemain = u.pemain; _main = {"e": e, "p": p.global_position, "h": p.arah, "jam": u.nasib.jam}; _layar = Control.new(); _layar.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); _layar.mouse_filter = Control.MOUSE_FILTER_STOP; u.pilih_ = _layar; u.kontrol.bersih(); u.kontrol.visible = false; u._lap.add_child(_layar); u._lap.move_child(u.tirai, -1)
	await u.gelapkan(); var a: Array = u.dunia.D.tempat[e.tempat].titik["dalam" if e.tempat == "rumah" else "masuk"]; u.pindah(Vector3(a[0], a[1], a[2]), a[3]); u.nasib.jam = e.jam; u.nasib.segar(true); await get_tree().create_timer(.4).timeout
	for y in [0.0, 1.0]: var r := ColorRect.new(); r.color = Color.BLACK; r.mouse_filter = Control.MOUSE_FILTER_IGNORE; r.anchor_right = 1; r.anchor_top = y; r.anchor_bottom = y; r.offset_top = 0 if y == 0 else -128; r.offset_bottom = 74 if y == 0 else 0; _layar.add_child(r)
	_isi = Label.new(); _isi.anchor_right = 1; _isi.anchor_top = 1; _isi.anchor_bottom = 1; _isi.offset_top = -122; _isi.offset_bottom = -10; _isi.offset_left = 120; _isi.offset_right = -120; _isi.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; _isi.vertical_alignment = VERTICAL_ALIGNMENT_CENTER; _isi.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; _isi.add_theme_font_size_override("font_size", 25); _isi.mouse_filter = Control.MOUSE_FILTER_IGNORE; _layar.add_child(_isi)
	_layar.gui_input.connect(func(x): if x is InputEventMouseButton and x.pressed and _t > .5: _maju()); _putar = u.pemain.hadap + .5; _n = -1; _maju(); u.terangkan()
func _maju() -> void:
	_n += 1; _t = 0; var N: Array = _main.e.naskah
	if _n < N.size(): _isi.text = N[_n]; _isi.modulate.a = 0; _putar = _sudut(3.4 + minf(_n, 4) * .7); return
	if _n > N.size(): return
	buku[_main.e.id] = Time.get_date_string_from_system(); Cerita.tulis(berkas, buku); _isi.text = ""; var k := ColorRect.new(); k.color = Color(.01, .015, .025, .78); k.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); k.mouse_filter = Control.MOUSE_FILTER_IGNORE; _layar.add_child(k); var c := CenterContainer.new(); c.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); c.mouse_filter = Control.MOUSE_FILTER_IGNORE; _layar.add_child(c); var v := VBoxContainer.new(); v.custom_minimum_size.x = 700; v.add_theme_constant_override("separation", 14); c.add_child(v)
	for x in [["TAMAT", 20, Color(.8, .85, .9)], [_main.e.judul, 48, Kontrol.AKSEN], ["Ini ujung dari pilihan-pilihanmu. Pilihan lain, ujungnya lain.", 21, Color(.86, .9, .94)]]: var l := Label.new(); l.text = x[0]; l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; l.add_theme_font_size_override("font_size", x[1]); l.add_theme_color_override("font_color", x[2]); v.add_child(l)
	for z in [["Kembali ke sebelum ending", Color(.13, .42, .30), false], ["Main lagi dari awal", Color(.13, .17, .23), true]]: var b := Dialog.tombol(z[0], 24, z[1]); v.add_child(b); b.pressed.connect(_selesai.bind(z[2]))
func _selesai(ulang: bool) -> void:
	if _main.is_empty() or not _main.has("e"): return
	u._bunyi("klik"); var m := _main; await u.gelapkan(); u.tutup_pilihan(); u.pindah(m.p, m.h); u.nasib.jam = m.jam; u.nasib.segar(true); _main = {}; await u.terangkan()
	if ulang: u.cerita.baru()
	else: periksa()
func _process(dt: float) -> void:
	if _main.is_empty() or _isi == null: return
	_t += dt; if _n < _main.e.naskah.size(): _isi.modulate.a = minf(1, _t / .8); if _t > 8.5: _maju()
## arah kamera yang pandangannya paling lega, lebih suka dari depan, dan ganti sudut tiap kalimat
func _sudut(j: float) -> float:
	var P: Vector3 = u.pemain.global_position + Vector3(0, 1.35, 0); var r := get_world_3d().direct_space_state; var baik := -1e9; var ps := _putar
	for i in 24:
		var a: float = u.pemain.hadap + i * TAU / 24; var d := j
		for g in [-.22, 0.0, .22, .44]:   # termasuk arah geser kamera
			var q := PhysicsRayQueryParameters3D.create(P, P + Vector3(sin(a + g), .06, cos(a + g)) * j, 2 | 32); q.hit_from_inside = true; var h := r.intersect_ray(q); if h: d = minf(d, h.position.distance_to(P))
		var n := d * 1.6 + 1.1 * cos(a - u.pemain.hadap) - (1.2 if _n > 0 and absf(wrapf(a - _putar, -PI, PI)) < .6 else 0.0); if n > baik: baik = n; ps = a
	return ps
func kamera(dt: float) -> bool:   # berputar pelan mengelilingi tokoh utama
	if _main.is_empty() or _isi == null: return false
	_putar += dt * .07; var P: Vector3 = u.pemain.global_position + Vector3(0, 1.35, 0); var j := 3.4 + minf(_n, 4) * .7; var ke := P + Vector3(sin(_putar), .10 + .05 * _n, cos(_putar)) * j; var h := get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(P, ke, 2 | 32)); if h: ke = P + (ke - P) * maxf(.3, (h.position.distance_to(P) - .25) / ke.distance_to(P))
	ke.y = maxf(ke.y, u.dunia.tinggi_di(ke.x, ke.z, ke.y) + .3); u.kamera.fov = 42; u.kamera.global_transform = Transform3D(Basis.IDENTITY, ke).looking_at(P); u.kamera.global_position += u.kamera.global_basis.x * .5; return true
