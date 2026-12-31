class_name Pencipta extends Control
## Layar bikin tokoh: panggung kecil dengan cahaya sendiri di kiri, pilihan di kanan. Kota tidak digambar selama layar ini terbuka supaya HP ringan.
signal jadi(g: Dictionary)
const LEMBAR := [["Dasar", "dasar"], ["Muka", "muka"], ["Rambut", "rambut"], ["Badan", "badan"]]
const PANGGUNG := Vector3(0, -900, 0)
var u: Node; var g := {}; var awal := false; var lembar := "dasar"; var orang: Orang; var laci: Laci; var kamera: Camera3D; var layar: SubViewport; var wadah: TextureRect; var putar := .35; var _tuju := 1.0; var _dekat := 1.0; var nama_: LineEdit; var _baris: HBoxContainer; var _lembar := {}; var _cahaya: Array = []; var _bekas := {}
static func buka(ut: Node, awal_: bool) -> Pencipta:
	var x := Pencipta.new(); x.u = ut; x.awal = awal_; x.g = ut.gaya.simpanan(); x._bekas = x.g.duplicate(true)
	if ut.pilih_: ut.pilih_.queue_free()
	ut.kontrol.bersih(); ut.kontrol.visible = false; ut.pilih_ = x; ut._lap.add_child(x); ut._lap.move_child(ut.tirai, -1); return x
func bebas_rambut() -> bool: return awal or not _bekas.get("jadi", false)   # sesudah tokoh jadi, urusan rambut ada di tukang pangkas
func _ready() -> void:
	set_anchors_and_offsets_preset(PRESET_FULL_RECT); mouse_filter = MOUSE_FILTER_STOP; get_viewport().disable_3d = true
	var bg := TextureRect.new(); var gr := GradientTexture2D.new(); gr.gradient = Gradient.new(); gr.gradient.set_color(0, Color(.20, .25, .31)); gr.gradient.set_color(1, Color(.05, .065, .09)); gr.fill_to = Vector2(0, 1); gr.width = 8; gr.height = 128; bg.texture = gr; bg.set_anchors_and_offsets_preset(PRESET_FULL_RECT); bg.mouse_filter = MOUSE_FILTER_IGNORE; add_child(bg)
	layar = SubViewport.new(); layar.own_world_3d = true; layar.transparent_bg = true; layar.msaa_3d = Viewport.MSAA_4X; layar.render_target_update_mode = SubViewport.UPDATE_ALWAYS; add_child(layar)
	var e := WorldEnvironment.new(); var v := Environment.new(); v.background_mode = Environment.BG_COLOR; v.background_color = Color(0, 0, 0, 0); v.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR; v.ambient_light_color = Color(.80, .84, .92); v.ambient_light_energy = .75; v.tonemap_mode = Environment.TONE_MAPPER_AGX; e.environment = v; layar.add_child(e)
	for z in [[Vector3(-30, 24, 0), 1.9, Color(1, .96, .90)], [Vector3(-14, -130, 0), .4, Color(.75, .85, 1)]]: var l := DirectionalLight3D.new(); l.rotation_degrees = z[0]; l.light_energy = z[1]; l.light_color = z[2]; l.shadow_enabled = z[1] > 1.0; l.directional_shadow_max_distance = 9; layar.add_child(l)
	kamera = Camera3D.new(); kamera.fov = 24; kamera.near = .05; kamera.far = 30; layar.add_child(kamera); kamera.current = true
	wadah = TextureRect.new(); wadah.texture = layar.get_texture(); wadah.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; wadah.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED; wadah.mouse_filter = MOUSE_FILTER_IGNORE; add_child(wadah)
	laci = Laci.new(); laci.u = u; laci.lebar = 520.0; laci.mouse_filter = MOUSE_FILTER_IGNORE; add_child(laci); laci.tutup_.text = "Selesai"; laci.tutup_.custom_minimum_size = Vector2(120, 48); laci.balik = selesai
	_baris = HBoxContainer.new(); _baris.add_theme_constant_override("separation", 7); var k := laci.gulir.get_parent(); k.add_child(_baris); k.move_child(_baris, 1)
	resized.connect(_susun); _susun(); _orang(); _isi()
func _exit_tree() -> void: get_viewport().disable_3d = false
func _susun() -> void:
	var a: Rect2 = u.kontrol.aman; var l := size.x - laci.lebar - (size.x - a.end.x); wadah.position = Vector2.ZERO; wadah.size = Vector2(l, size.y); var f: float = get_window().size.y / maxf(size.y, 1.0); layar.size = Vector2i(maxi(64, int(l * f)), maxi(64, int(size.y * f)))
func _orang() -> void:
	if orang: orang.queue_free()
	var b := int(g.dasar); var a := RandomNumberGenerator.new(); a.seed = 1; orang = Orang.buat(Rupa.DASAR[b].m, u.dunia.gabung, a); Diri.halus(orang, 4.0); layar.add_child(orang); orang.position = PANGGUNG; orang.main_("Diam"); _pakai()
func _pakai() -> void: Gaya.kenakan(orang, g)
func _process(dt: float) -> void:
	var kepala := lembar in ["muka", "rambut"]; _tuju = 0.0 if kepala else 1.0; _dekat = lerpf(_dekat, _tuju, 1 - exp(-dt * 7)); var b: Dictionary = Rupa.DASAR[int(g.dasar)]; var t := lerpf(b.mata.y - .035, .88, _dekat); var j := lerpf(1.02, 4.7, _dekat); var P := PANGGUNG + Vector3(0, t, 0); kamera.position = P + Vector3(0, .02, j); kamera.look_at(P); orang.rotation.y = lerp_angle(orang.rotation.y, putar, 1 - exp(-dt * 12))
func _gui_input(e: InputEvent) -> void:
	if e is InputEventMouseMotion and e.button_mask & 1 or e is InputEventScreenDrag: putar += e.relative.x * .009; accept_event()
	elif (e is InputEventMouseButton or e is InputEventScreenTouch) and e.pressed and nama_ and is_instance_valid(nama_): nama_.release_focus()
func _isi() -> void:
	var geser := laci.gulir.scroll_vertical if laci.has_meta("l") and laci.get_meta("l") == lembar else 0; laci.set_meta("l", lembar); laci.kosong(); laci.judul("Bikin tokohmu" if awal else "Ubah tokoh", ""); nama_ = null
	for c in _baris.get_children(): _baris.remove_child(c); c.queue_free()
	for z in LEMBAR:
		var b := Dialog.tombol(z[0], 18, Color(.62, .42, .10, .98) if z[1] == lembar else Color(.13, .17, .23, .96)); b.autowrap_mode = TextServer.AUTOWRAP_OFF; b.size_flags_horizontal = SIZE_EXPAND_FILL; b.custom_minimum_size.y = 46; _baris.add_child(b); laci.tombol["l_" + z[1]] = b; b.pressed.connect(func(): u._bunyi("klik"); lembar = z[1]; _isi())
	match lembar:
		"dasar":
			laci.tulisan("Nama", 19, Kontrol.AKSEN); nama_ = LineEdit.new(); nama_.text = g.nama; nama_.max_length = 12; nama_.placeholder_text = "Dika"; nama_.custom_minimum_size.y = 50; nama_.add_theme_font_size_override("font_size", 22); nama_.add_theme_stylebox_override("normal", Dialog.gaya(Color(.10, .13, .18), 10, 12)); nama_.mouse_filter = MOUSE_FILTER_STOP; nama_.text_changed.connect(func(t): g.nama = rapikan(t)); nama_.text_submitted.connect(func(_t): nama_.release_focus()); laci.daftar.add_child(nama_)
			if awal or bebas_rambut():
				laci.tulisan("Tubuh", 19, Kontrol.AKSEN)
				for i in Rupa.DASAR.size(): if Rupa.ada(i) or i == 0: laci.baris("d%d" % i, Rupa.DASAR[i].n, "", _dasar.bind(i), false, int(g.dasar) == i)
			laci.tulisan("Warna kulit", 19, Kontrol.AKSEN); laci.warna("k", Rupa.KULIT.slice(1), int(g.kulit) - 1, func(i): _ganti("kulit", i + 1)); laci.baris("acak", "Acak semuanya", "", acak); laci.tulisan("Geser tokohnya untuk memutar.", 16)
		"muka":
			for z in Rupa.MUKA: _geser("muka", z[0], z[1])
			laci.baris("rata", "Kembalikan ke bentuk awal", "", func(): g.muka = {}; _pakai(); _isi())
		"rambut":
			if not bebas_rambut(): laci.tulisan("Potongan, warna rambut, dan jenggot sekarang urusan tukang pangkas. Cari tandanya di peta.", 19)
			else:
				laci.tulisan("Warna rambut", 19, Kontrol.AKSEN); laci.warna("cat", [Color(.02, .02, .02)] + Gaya.CAT_RAMBUT.slice(1), int(g.cat), func(i): _ganti("cat", i))
				if cewek(): laci.baris("kerudung", "Pakai kerudung", "ya" if g.topi == "kerudung" else "tidak", _kerudung, false, g.topi == "kerudung")
				if g.topi == "kerudung": laci.tulisan("Warna kerudung", 17); laci.warna("wt", Gaya.WARNA, int(g.wt), func(i): _ganti("wt", i))
				if not cewek():
					laci.tulisan("Kumis dan jenggot", 19, Kontrol.AKSEN); for n in Rupa.JENGGOT: laci.baris("j_" + n, Rupa.JENGGOT[n], "", _ganti.bind("jenggot", n), false, g.jenggot == n)
				laci.tulisan("Potongan", 19, Kontrol.AKSEN); for n in Rambut.daftar(int(g.dasar)): laci.baris("r_" + n, Rambut.GAYA[n][0], "", _ganti.bind("rambut", n), false, g.rambut == n)
		"badan":
			laci.tulisan("Bentuk badan", 19, Kontrol.AKSEN)
			for z in Rupa.TUBUH: laci.baris("b_" + z[0], z[1], "", func(): g.badan = {"gemuk": z[2], "otot": z[3]}; _pakai(); _isi(), false, is_equal_approx(g.badan.get("gemuk", 0.0), z[2]) and is_equal_approx(g.badan.get("otot", 0.0), z[3]))
			for z in Rupa.BADAN: _geser("badan", z[0], z[1])
			laci.tulisan("Warna baju", 19, Kontrol.AKSEN); laci.warna("w", Gaya.WARNA, int(g.w), func(i): _ganti("w", i)); laci.tulisan("Celana", 19, Kontrol.AKSEN); laci.warna("c", [Color(.10, .16, .28)] + Gaya.CELANA.slice(1), int(g.celana), func(i): _ganti("celana", i)); laci.tulisan("Baju, topi, dan kacamata lain dijual di toko baju.", 16)
	laci.gulir.set_deferred("scroll_vertical", geser)
func cewek() -> bool: return Rupa.DASAR[int(g.dasar)].p
## satu ukuran: tombol kurang, garis letak, tombol tambah (tujuh sampai sembilan langkah, gampang ditekan jempol)
func _geser(grup: String, k: String, n: String) -> void:
	var nilai: float = g[grup].get(k, 0.0); var h := HBoxContainer.new(); h.add_theme_constant_override("separation", 8); h.mouse_filter = MOUSE_FILTER_PASS; laci.daftar.add_child(h); var l := Label.new(); l.text = n; l.add_theme_font_size_override("font_size", 18); l.size_flags_horizontal = SIZE_EXPAND_FILL; h.add_child(l); var g_ := ProgressBar.new(); g_.show_percentage = false; g_.min_value = -1.2; g_.max_value = 1; g_.value = nilai; g_.custom_minimum_size = Vector2(130, 14); g_.size_flags_vertical = SIZE_SHRINK_CENTER; g_.mouse_filter = MOUSE_FILTER_PASS; g_.add_theme_stylebox_override("fill", _pita(Kontrol.AKSEN)); g_.add_theme_stylebox_override("background", _pita(Color(1, 1, 1, .14)))
	for s in [-1, 1]:
		if s == 1: h.add_child(g_)
		var b := Dialog.tombol("−" if s < 0 else "+", 24); b.autowrap_mode = TextServer.AUTOWRAP_OFF; b.custom_minimum_size = Vector2(56, 46); b.mouse_filter = MOUSE_FILTER_PASS; h.add_child(b); laci.tombol[k + ("-" if s < 0 else "+")] = b
		b.pressed.connect(func(): u._bunyi("klik"); var x := clampf(snappedf(float(g[grup].get(k, 0.0)) + s * .25, .25), -1, 1); g[grup][k] = x; g_.value = x; _pakai())
func _pita(w: Color) -> StyleBoxFlat: var s := StyleBoxFlat.new(); s.bg_color = w; s.set_corner_radius_all(7); return s
func _ganti(k: String, v) -> void: g[k] = v; _pakai(); _isi()
func _dasar(i: int) -> void:
	g.dasar = i; g.muka = {}; if not Diri.ada_rambut(i, g.rambut): g.rambut = "asli"
	if cewek(): g.jenggot = "asli"
	elif g.topi == "kerudung": g.topi = ""
	_orang(); _isi()
func _kerudung() -> void:
	if g.topi == "kerudung": g.topi = ""
	else:
		g.topi = "kerudung"
		if int(g.wt) == 0: g.wt = 3
	_ganti("cat", g.cat)
func acak() -> void:
	var r := RandomNumberGenerator.new(); r.randomize(); var d := int(g.dasar)
	if bebas_rambut(): g.dasar = r.randi() % Rupa.DASAR.size() if Rupa.ada(2) else 0
	g.muka = {}; for z in Rupa.MUKA: g.muka[z[0]] = snappedf(clampf(r.randfn(0, .45), -1, 1), .25)
	g.badan = {"gemuk": snappedf(clampf(r.randfn(0, .5), -1, 1), .25), "otot": snappedf(clampf(r.randfn(.1, .5), -.5, 1), .25)}; g.kulit = 2 + r.randi() % 5; g.w = r.randi() % Gaya.WARNA.size(); g.celana = r.randi() % Gaya.CELANA.size()
	if bebas_rambut():
		var L := Rambut.daftar(int(g.dasar)) if not cewek() else ["asli", "cepol", "ekor", "jepit", "bob", "poni", "panjang", "gelombang", "pendek", "kuncir"]; g.rambut = L[r.randi() % L.size()]; g.jenggot = Rupa.JENGGOT.keys()[r.randi() % Rupa.JENGGOT.size()] if not cewek() else "asli"; g.cat = 0 if r.randf() < .7 else 1 + r.randi() % 7; g.topi = "kerudung" if cewek() and r.randf() < .5 else ""; g.wt = r.randi() % Gaya.WARNA.size()
	if int(g.dasar) != d: _orang()
	else: _pakai()
	_isi()
static func rapikan(t: String) -> String:   # huruf dan spasi saja; kosong = Dika
	var h := ""
	for c in t.strip_edges(): if c.to_upper() != c.to_lower() or c in [" ", "'"]: h += c
	h = h.strip_edges().left(12); return h[0].to_upper() + h.substr(1) if h != "" else "Dika"
func selesai() -> void:
	g.nama = rapikan(str(g.nama)); g.jadi = true
	if g.topi == "kerudung" and "kerudung" not in g.punya: g.punya = g.punya + ["kerudung"]
	u.tutup_pilihan(); jadi.emit(g)
	if not awal: u.niaga.tulis("gaya", g); u.gaya.pakai(); u.gaya.buka_lemari()
