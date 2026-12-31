class_name Las extends Control
## Permainan ngelas. Kiri ditahan: elektroda diturunkan (kalau dilepas, busurnya makin jauh karena elektroda habis terbakar). Kanan ditahan: jalan maju (kalau dilepas, kolam cairnya melebar).
## Hasilnya direkam per titik dan digambar apa adanya, jadi bentuk lasnya memang bentuk gerakan tangan pemain.
signal beres(nilai: int)
const N := 136; const LAPIS := ["Akar", "Isian", "Tutup"]; const ARUS := [[75, 85], [90, 100], [90, 100]]; const TEPI := Vector2(12, 148)
const JARAK := Vector2(2.0, 4.4); const KOLAM := Vector2(.78, 1.24)   # rentang yang benar: jarak busur (mm) dan lebar kolam (1 = pas)
var u: Node; var tes := false; var daftar := [0]; var ke := 0; var fase := "setel"; var arus := 120; var x := 0.0; var jarak := 3.0; var vj := 0.0; var kolam := 1.0; var laju := 0.0; var padam := 0.0; var waktu := 0.0; var habis := 0.0
var R := []; var kerak := []; var catat := {}; var hasil := []; var tekan := {}; var paksa := []   # paksa: [turun, jalan] dari uji
var uji := false; var aman := Rect2(); var _g: ShaderMaterial; var _im: Image; var _tx: ImageTexture; var _bara := []; var _panel: Control; var _acak := RandomNumberGenerator.new(); var _t := 0.0; var _bunga := 0.0; var _kedip := 1.0; var _px := -1; var _pesan := ""; var _tp := 0.0
static func buka(ut: Node, untuk_tes: bool) -> Las:
	var l := Las.new(); l.u = ut; l.tes = untuk_tes; l.daftar = [0, 1, 2] if untuk_tes else [2]; l.aman = ut.kontrol.aman; ut.kontrol.bersih(); ut.kontrol.visible = false; ut._lap.add_child(l); ut._lap.move_child(ut.tirai, -1); return l
func _ready() -> void:
	set_anchors_and_offsets_preset(PRESET_FULL_RECT); mouse_filter = MOUSE_FILTER_STOP; _acak.randomize(); get_viewport().disable_3d = true; for k in 3: R.append([]); for i in N: R[k].append([0.0, 0.0, 0.0, 0.0])
	for i in 24: kerak.append(0.0)
	_im = Image.create(N, 3, false, Image.FORMAT_RGBAF); _tx = ImageTexture.create_from_image(_im); var b := ColorRect.new(); b.set_anchors_and_offsets_preset(PRESET_FULL_RECT); b.mouse_filter = MOUSE_FILTER_IGNORE; b.show_behind_parent = true; _g = ShaderMaterial.new(); _g.shader = load("res://aset/shader/las.gdshader"); b.material = _g; add_child(b)
	_g.set_shader_parameter("isi", _tx); _g.set_shader_parameter("derau", load("res://aset/tekstur/derau.png")); _g.set_shader_parameter("kampuh", 1.0 if tes else 0.0); _setel()
func lapis() -> int: return daftar[ke]
func _exit_tree() -> void: get_viewport().disable_3d = false   # kota di belakang layar ini tidak perlu digambar
func _mm() -> Vector2: return Vector2(160.0, 160.0 * size.y / maxf(1, size.x))
func _ke_layar(p: Vector2) -> Vector2: var m := _mm(); return Vector2(p.x / m.x, p.y / m.y + .5) * size
# ---- panel antar lapis ----
func _kotak(l: float) -> VBoxContainer:
	if _panel: _panel.queue_free()
	var c := CenterContainer.new(); c.set_anchors_and_offsets_preset(PRESET_FULL_RECT); c.mouse_filter = MOUSE_FILTER_IGNORE; add_child(c); _panel = c; var k := PanelContainer.new(); k.add_theme_stylebox_override("panel", Dialog.gaya(Color(.035, .045, .065, .93), 18, 22)); c.add_child(k)
	var v := VBoxContainer.new(); v.custom_minimum_size.x = l; v.add_theme_constant_override("separation", 10); k.add_child(v); return v
func _tulis(v: Control, t: String, n: int, w := Color(.90, .92, .95), tengah := false) -> Label:
	var l := Label.new(); l.text = t; l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; l.add_theme_font_size_override("font_size", n); l.add_theme_color_override("font_color", w); if tengah: l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	v.add_child(l); return l
func _setel() -> void:
	fase = "setel"; arus = [120, 60, 125][lapis()] if ke == 0 else arus; for i in 24: kerak[i] = 0.0
	var v := _kotak(700); var a: Array = ARUS[lapis()]; _tulis(v, ("Lapis %d dari 3: %s" % [ke + 1, LAPIS[lapis()]]) if tes else "Latihan di pelat datar", 27, Kontrol.AKSEN)
	_tulis(v, "Lembar prosedur di dinding bilik: lapis %s, elektroda %s, arus %d sampai %d ampere." % [LAPIS[lapis()].to_lower(), "E6010" if lapis() == 0 else "E7018", a[0], a[1]], 21)
	if not tes: _tulis(v, "Tahan sisi KIRI layar untuk menurunkan elektroda. Lepas, busurnya menjauh.\nTahan sisi KANAN layar untuk jalan maju. Lepas, lasannya menumpuk.\nJaga dua jarumnya di bagian hijau sampai ujung.", 21, Color(1, .86, .5))
	var h := HBoxContainer.new(); h.alignment = BoxContainer.ALIGNMENT_CENTER; h.add_theme_constant_override("separation", 18); v.add_child(h); var ku := Dialog.tombol("-", 34); h.add_child(ku); var n := _tulis(h, "%d A" % arus, 40, Color.WHITE, true); n.autowrap_mode = TextServer.AUTOWRAP_OFF; n.custom_minimum_size.x = 190; var ta := Dialog.tombol("+", 34); h.add_child(ta); for z in [ku, ta]: z.custom_minimum_size.x = 96
	for z in [[ku, -5], [ta, 5]]: z[0].pressed.connect(func(): arus = clampi(arus + z[1], 50, 140); n.text = "%d A" % arus; u._bunyi("klik"))
	var b := Dialog.tombol("Turunkan kedok, mulai ngelas", 24, Color(.13, .42, .30)); v.add_child(b); b.pressed.connect(_mulai)
func _mulai() -> void:
	_panel.queue_free(); _panel = null; u._bunyi("klik"); fase = "las"; x = 0; jarak = 3.2; vj = 0; kolam = .9; laju = 0; padam = 0; waktu = 0; habis = 0; tekan = {}; _px = -1; catat[lapis()] = {"n": 0, "j": 0.0, "k": 0.0, "lengket": 0, "jebol": 0, "undercut": 0, "porositi": 0, "numpuk": 0, "arus": arus}
	for i in N: R[lapis()][i] = [0.0, 0.0, 0.0, 0.0]
# ---- ngelas ----
func _beda_arus() -> float: var a: Array = ARUS[lapis()]; return (float(arus) - (a[0] + a[1]) * .5) / ((a[0] + a[1]) * .5)
func turun() -> bool: return paksa[0] if paksa.size() else tekan.values().any(func(v): return v == 0) or Input.is_key_pressed(KEY_A)
func jalan() -> bool: return paksa[1] if paksa.size() else tekan.values().any(func(v): return v == 1) or Input.is_key_pressed(KEY_D)
func langkah(dt: float) -> void:   # satu langkah hitungan; dipakai layar dan uji
	var c: Dictionary = catat[lapis()]; var d := _beda_arus(); waktu += dt; var susah := 1.0 if tes else .8
	if padam > 0:   # elektroda menempel, ditarik, lalu dinyalakan lagi
		padam -= dt; laju = 0; if padam <= 0: jarak = 3.4; vj = 0; kolam = .8
		return
	var g := _acak.randfn(0.0, .55 * susah); vj = lerpf(vj, (-3.9 if turun() else 2.7 * (1.0 + .7 * d)) + g, 1 - exp(-dt * 7)); jarak = clampf(jarak + vj * dt, 0, 8.5); laju = lerpf(laju, 1.0 if jalan() else .0, 1 - exp(-dt * 6))
	kolam = clampf(kolam + ((.62 * (1.0 + 1.1 * d) if jarak < 7.0 else -.5) - laju * 1.02 * (.45 + .55 * kolam)) * dt * susah, .3, 1.9); x = minf(1.0, x + laju * dt * .115); habis += dt
	if jarak < .55 + maxf(0, -d) * 1.4:
		padam = .9; c.lengket += 1; if not uji: _kata("Elektroda menempel!"); u._bunyi("benturan", .35, 1.7); Input.vibrate_handheld(70)
		return
	var i := clampi(int(x * N), 0, N - 1); var bj := clampf((maxf(JARAK.x - jarak, jarak - JARAK.y)) / 2.2, 0, 1); var bk := clampf(maxf(KOLAM.x - kolam, kolam - KOLAM.y) / .34, 0, 1); c.n += 1; c.j += 1 - bj; c.k += 1 - bk
	var cacat := 0.0; if jarak > 5.6: cacat = 1.0
	if kolam > 1.62 and lapis() == 0: cacat = 2.0
	for z in range(maxi(_px, 0) if i > _px else i, i + 1):
		var q: Array = R[lapis()][z]
		if z > _px and cacat == 0.0 and q[2] == 0.0 and kolam < .60: c.undercut += 1
		R[lapis()][z] = [maxf(kolam, q[0] * .98) if z == i and q[3] > 0 else kolam, 1.0, maxf(q[2], cacat), 1.0]
	if cacat == 1.0: c.porositi += dt
	if cacat == 2.0: c.jebol += 1; kolam = .7; x = minf(1, x + .02); if not uji: _kata("Jebol! Kelamaan di satu titik."); Input.vibrate_handheld(90)
	if kolam > 1.45: c.numpuk += dt
	_px = i; if x >= 1.0 and not uji: _habis_lapis()
func _kata(t: String) -> void: _pesan = t; _tp = 1.4
func nilai_lapis(k: int) -> int:
	var c: Dictionary = catat[k]; if c.n == 0: return 0
	var a: Array = ARUS[k]; var luar := maxi(0, maxi(a[0] - int(c.arus), int(c.arus) - a[1])); var kr: float = c.get("kerak", 0.0)
	return clampi(roundi(100.0 * (.5 * c.j / c.n + .5 * c.k / c.n) - 5 * c.lengket - 9 * c.jebol - minf(12, c.undercut * .4) - minf(14, c.porositi * 5.0) - minf(10, c.numpuk * 3.0) - minf(12, luar * .4) - 10.0 * kr), 0, 100)
func nilai() -> int:
	var n := 0.0; for k in daftar: n += nilai_lapis(k)
	return roundi(n / daftar.size())
func _habis_lapis() -> void:
	fase = "ketok"; for i in 24: kerak[i] = 1.0
	_kata(""); u._bunyi("klik"); var b := Dialog.tombol("Lanjut", 24, Color(.13, .42, .30)); b.name = "lanjut"; add_child(b); b.position = Vector2(aman.end.x - 210, aman.end.y - 74); b.custom_minimum_size = Vector2(200, 0); b.pressed.connect(func(): b.queue_free(); _sesudah_ketok()); _panel = b
func ketok(px: float) -> void:   # palu terak: ketuk las yang masih tertutup kerak hitam
	var g := clampi(int((px - TEPI.x) / (TEPI.y - TEPI.x) * 24), 0, 23); var kena := false
	for i in range(maxi(0, g - 2), mini(24, g + 3)): if kerak[i] > 0: kerak[i] = 0.0; kena = true; for n in 5: _tabur(_ke_layar(Vector2(TEPI.x + (i + .5) / 24 * (TEPI.y - TEPI.x), _acak.randf_range(-4, 4))), Color(.10, .08, .07), 260)
	if kena: u._bunyi("ketok", .7, _acak.randf_range(.9, 1.15))
func _sesudah_ketok() -> void:
	_panel = null; var s := 0.0; for k in kerak: s += k
	catat[lapis()]["kerak"] = s / 24; for i in 24: kerak[i] = 0.0
	ke += 1
	if ke < daftar.size(): _setel()
	else: ke -= 1; _tutup()
func temuan() -> Array:   # yang terlihat di hasil las, dengan bahasa bengkel
	var T := []; var L := 0; var jb := 0; var un := 0; var po := 0.0; var nu := 0.0; var kr := 0.0; var ar := 0
	for k in daftar: var c: Dictionary = catat[k]; L += c.lengket; jb += c.jebol; un += c.undercut; po += c.porositi; nu += c.numpuk; kr = maxf(kr, c.get("kerak", 0.0)); var a: Array = ARUS[k]; ar += int(signf(c.arus - a[1])) if c.arus > a[1] else (-1 if c.arus < a[0] else 0)
	if jb: T.append("Akarnya jebol di %d titik. Jalannya kelamaan berhenti." % jb)
	if un > 4: T.append("Undercut: pinggir pelat termakan. Jalannya terlalu cepat.")
	if po > .5: T.append("Porositi: lubang-lubang kecil. Busurnya terlalu jauh.")
	if nu > .8: T.append("Menumpuk: lasnya gendut tapi tidak menggigit.")
	if L: T.append("Elektroda menempel %d kali. Busurnya terlalu rapat." % L)
	if kr > .1: T.append("Masih ada terak terkurung di antara lapisan.")
	if ar: T.append("Arusnya kebesaran dari lembar prosedur." if ar > 0 else "Arusnya kekecilan dari lembar prosedur.")
	if T.is_empty(): T.append("Riaknya rata, kakinya rapat, tidak ada cacat yang terlihat.")
	return T
func _tutup() -> void:
	fase = "selesai"; hasil = daftar.map(nilai_lapis); var v := _kotak(700); _panel.position.y = 120; _tulis(v, "Hasil lasanmu", 27, Kontrol.AKSEN); for t in temuan(): _tulis(v, "•  " + t, 21)
	if not tes: _tulis(v, "Nilai latihan: %d" % nilai(), 25, Color.WHITE)
	var b := Dialog.tombol("Panggil pengujinya" if tes else "Selesai", 24, Color(.13, .42, .30)); v.add_child(b); b.pressed.connect(tutup)
func tutup() -> void:
	var n := nilai(); u._bunyi("klik"); if u.S.has("las"): u.S.las.volume_db = -80
	u.kontrol.visible = true; u.kontrol.bersih(); queue_free(); beres.emit(n)
# ---- layar ----
func _tabur(p: Vector2, w: Color, v: float) -> void: if _bara.size() < 70: _bara.append([p, Vector2.from_angle(_acak.randf_range(-PI, 0) if v < 300 else _acak.randf() * TAU) * _acak.randf_range(.3, 1) * v, _acak.randf_range(.25, .6), w])
func _physics_process(dt: float) -> void: if fase == "las" and not get_tree().paused: langkah(dt)
func _process(dt: float) -> void:
	_t += dt; _tp -= dt; var hidup := fase == "las" and padam <= 0; _kedip = lerpf(_kedip, _acak.randf_range(.72, 1.15), .5); for b in _bara: b[1].y += 900 * dt; b[0] += b[1] * dt; b[2] -= dt
	_bara = _bara.filter(func(b): return b[2] > 0); if hidup: _bunga += dt * (22 + 30 * clampf(jarak - 4, 0, 4)); while _bunga > 1: _bunga -= 1; _tabur(_ke_layar(Vector2(lerpf(TEPI.x, TEPI.y, x), 0)), Color(1, .74, .34), 520)
	var k := lapis(); for l in 3: for i in N: var q: Array = R[l][i]; q[1] = maxf(0, q[1] - dt * (.42 if hidup or l == k else 2.0) * (.35 + q[1])); _im.set_pixel(i, l, Color(q[0], q[1], q[2], q[3]))
	_tx.update(_im); _g.set_shader_parameter("luas", _mm()); _g.set_shader_parameter("lapis", k); _g.set_shader_parameter("busur", Vector2(lerpf(TEPI.x, TEPI.y, x), 0)); _g.set_shader_parameter("nyala", (_kedip * clampf(1.25 - jarak * .06, .5, 1.1)) if hidup else 0.0); _g.set_shader_parameter("gelap", 1.0 if fase == "las" else 0.0); _g.set_shader_parameter("kolam", 4.2 * kolam * [.75, 1.0, 1.35][k]); _g.set_shader_parameter("jauh", jarak); _g.set_shader_parameter("kerak", PackedFloat32Array(kerak))
	if u.S.has("las"): u.S.las.volume_db = linear_to_db(maxf(.0001, (.55 if hidup else 0.0) * _kedip)); u.S.las.pitch_scale = clampf(1.18 - jarak * .06, .7, 1.2)
	queue_redraw()
func _ukur(p: Vector2, l: float, nama: String, isi: float, a: float, b: float, kiri: String, kanan: String) -> void:   # jarum di atas pita; hijau = benar
	var F := ThemeDB.fallback_font; draw_rect(Rect2(p, Vector2(l, 20)), Color(.02, .03, .04, .82)); draw_rect(Rect2(p + Vector2(l * a, 0), Vector2(l * (b - a), 20)), Color(.20, .74, .36, .92)); var q := p + Vector2(l * clampf(isi, 0, 1), 0); draw_colored_polygon(PackedVector2Array([q + Vector2(-9, -11), q + Vector2(9, -11), q + Vector2(0, 5)]), Color.WHITE); draw_rect(Rect2(q - Vector2(2, 6), Vector2(4, 30)), Color.WHITE)
	draw_string_outline(F, p + Vector2(0, -16), nama, 0, -1, 20, 5, Color(0, 0, 0, .8)); draw_string(F, p + Vector2(0, -16), nama, 0, -1, 20, Color(1, .86, .5)); draw_string(F, p + Vector2(0, 40), kiri, 0, -1, 16, Color(1, 1, 1, .8)); draw_string(F, p + Vector2(l - F.get_string_size(kanan, 0, -1, 16).x, 40), kanan, 0, -1, 16, Color(1, 1, 1, .8))
func _draw() -> void:
	var F := ThemeDB.fallback_font; var s := size.x / 160.0; var e := aman.end
	if fase == "las":
		var o := _ke_layar(Vector2(lerpf(TEPI.x, TEPI.y, x), 0)); var a := Vector2(.42, -1).normalized(); var t := Vector2(-a.y, a.x); var u0 := o + a * (jarak if padam <= 0 else .3) * s * .8; var pj := (62.0 - habis * 1.7) * s; pj = maxf(pj, 20 * s); var r := 2.0 * s   # elektroda memendek selama terbakar
		draw_colored_polygon(PackedVector2Array([u0 - t * r, u0 + t * r, u0 + a * pj + t * r, u0 + a * pj - t * r]), Color(.17, .16, .15)); draw_colored_polygon(PackedVector2Array([u0 - t * r, u0 - t * r * .35, u0 + a * pj - t * r * .35, u0 + a * pj - t * r]), Color(.34, .33, .30)); draw_colored_polygon(PackedVector2Array([u0 - t * r, u0 + t * r, u0 + a * 3 * s + t * r, u0 + a * 3 * s - t * r]), Color(.30, .20, .13)); draw_colored_polygon(PackedVector2Array([u0 - t * r * .8, u0 + t * r * .8, u0 + a * 1.6 * s + t * r, u0 + a * 1.6 * s - t * r]), Color(1, .72, .38)); draw_circle(u0, r * .9, Color(1, .97, .88))
		var h := u0 + a * pj; draw_colored_polygon(PackedVector2Array([h - t * r * 2.6 - a * 5 * s, h + t * r * 2.6 - a * 5 * s, h + a * 60 * s + t * r * 3.0, h + a * 60 * s - t * r * 3.0]), Color(.05, .055, .06)); draw_colored_polygon(PackedVector2Array([h - t * r * 2.6 - a * 5 * s, h - t * r * 1.5 - a * 5 * s, h + a * 60 * s - t * r * 1.8, h + a * 60 * s - t * r * 3.0]), Color(.16, .17, .18))
	for b in _bara: draw_line(b[0], b[0] - b[1] * .022, Color(b[3], minf(1, b[2] * 3)), 2.6 if b[3].r > .5 else 5.0)
	if fase == "las":
		var kn := aman.get_center().x; var y := aman.position.y + 44
		_ukur(Vector2(aman.position.x + 24, y), 400, "Jarak elektroda", jarak / 7.0, JARAK.x / 7.0, JARAK.y / 7.0, "menempel", "kejauhan"); _ukur(Vector2(e.x - 424, y), 400, "Lebar lasan", (kolam - .4) / 1.3, (KOLAM.x - .4) / 1.3, (KOLAM.y - .4) / 1.3, "terlalu cepat", "menumpuk")
		for z in [[Rect2(aman.position.x + 10, e.y - 118, 330, 108), "TAHAN: TURUNKAN", turun()], [Rect2(e.x - 340, e.y - 118, 330, 108), "TAHAN: JALAN", jalan()]]: draw_style_box(Dialog.gaya(Color(.62, .42, .10, .80) if z[2] else Color(.10, .14, .18, .66), 18, 0), z[0]); var l := F.get_string_size(z[1], 0, -1, 24).x; draw_string(F, z[0].get_center() + Vector2(-l / 2, 9), z[1], 0, -1, 24, Color.WHITE)
		draw_rect(Rect2(kn - 130, e.y - 30, 260, 8), Color(1, 1, 1, .18)); draw_rect(Rect2(kn - 130, e.y - 30, 260 * x, 8), Kontrol.AKSEN)
	if _tp > 0 and _pesan != "": var l2 := F.get_string_size(_pesan, 0, -1, 30).x; var c := Vector2(size.x / 2 - l2 / 2, size.y * .30); draw_string_outline(F, c, _pesan, 0, -1, 30, 7, Color(0, 0, 0, .85)); draw_string(F, c, _pesan, 0, -1, 30, Color(1, .62, .45))
	if fase == "ketok": var tk := "Ketok kerak hitamnya sampai bersih"; var l3 := F.get_string_size(tk, 0, -1, 28).x; draw_string_outline(F, Vector2(size.x / 2 - l3 / 2, aman.position.y + 60), tk, 0, -1, 28, 7, Color(0, 0, 0, .85)); draw_string(F, Vector2(size.x / 2 - l3 / 2, aman.position.y + 60), tk, 0, -1, 28, Color(1, .86, .5))
func _input(e: InputEvent) -> void:   # dua jempol sekaligus; tiap jari dicatat sendiri
	if not (e is InputEventScreenTouch or e is InputEventScreenDrag): return
	var p: Vector2 = e.position
	if fase == "las":
		if e is InputEventScreenTouch:
			if e.pressed: tekan[e.index] = 0 if p.x < size.x / 2 else 1
			else: tekan.erase(e.index)
	elif fase == "ketok" and absf(p.y - size.y / 2) < size.y * .26 and (e is InputEventScreenDrag or e.pressed): ketok(p.x / size.x * 160.0)
