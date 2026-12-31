class_name Laci extends Control
## Laci di sisi kanan layar: judul, uang, daftar baris yang bisa digulir, dan tombol tutup. Dipakai bengkel, HP, garasi, dan daftar ending.
signal ditutup
var u: Node; var kotak: PanelContainer; var daftar: VBoxContainer; var judul_: Label; var ket: Label; var tutup_: Button; var gulir: ScrollContainer; var tombol := {}; var balik := Callable(); var lebar := 470.0
static func buka(ut: Node, j: String, k := "", l := 470.0) -> Laci:
	if ut.pilih_: ut.pilih_.queue_free()
	ut.kontrol.bersih(); ut.kontrol.visible = false; var x := Laci.new(); x.u = ut; x.lebar = l; ut.pilih_ = x; ut._lap.add_child(x); ut._lap.move_child(ut.tirai, -1); x.judul(j, k); return x
func _init() -> void:
	mouse_filter = MOUSE_FILTER_STOP; kotak = PanelContainer.new(); kotak.add_theme_stylebox_override("panel", Dialog.gaya(Color(.035, .045, .065, .94), 18, 18)); add_child(kotak)
	var v := VBoxContainer.new(); v.add_theme_constant_override("separation", 8); kotak.add_child(v); var h := HBoxContainer.new(); v.add_child(h)
	judul_ = Label.new(); judul_.add_theme_font_size_override("font_size", 25); judul_.add_theme_color_override("font_color", Kontrol.AKSEN); judul_.size_flags_horizontal = SIZE_EXPAND_FILL; judul_.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; h.add_child(judul_)
	tutup_ = Dialog.tombol("Tutup", 19, Color(.13, .42, .30)); tutup_.autowrap_mode = TextServer.AUTOWRAP_OFF; h.add_child(tutup_); tutup_.pressed.connect(kembali)
	ket = Label.new(); ket.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; ket.add_theme_font_size_override("font_size", 18); ket.add_theme_color_override("font_color", Color(.80, .85, .90)); v.add_child(ket)
	gulir = ScrollContainer.new(); gulir.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED; gulir.size_flags_vertical = SIZE_EXPAND_FILL; gulir.scroll_deadzone = 12; v.add_child(gulir); daftar = VBoxContainer.new(); daftar.size_flags_horizontal = SIZE_EXPAND_FILL; daftar.add_theme_constant_override("separation", 7); daftar.mouse_filter = MOUSE_FILTER_PASS; gulir.add_child(daftar)
func _ready() -> void: set_anchors_and_offsets_preset(PRESET_FULL_RECT); _susun(); resized.connect(_susun)
func _susun() -> void: var a: Rect2 = u.kontrol.aman; kotak.size = Vector2(minf(lebar, a.size.x), a.size.y); kotak.position = Vector2(a.end.x - kotak.size.x, a.position.y)
func judul(j: String, k := "") -> void: judul_.text = j; ket.text = k; ket.visible = k != ""
func kosong() -> void:
	tombol = {}
	for c in daftar.get_children(): daftar.remove_child(c); c.queue_free()
func tulisan(t: String, uk := 18, w := Color(.86, .90, .94)) -> void: var l := Label.new(); l.text = t; l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; l.add_theme_font_size_override("font_size", uk); l.add_theme_color_override("font_color", w); l.mouse_filter = MOUSE_FILTER_PASS; daftar.add_child(l)
## satu baris: tulisan kiri, keterangan kanan (harga, "terpasang"), f dipanggil bila ditekan
func baris(kunci: String, t: String, kanan: String, f: Callable, mati := false, pakai := false) -> Button:
	var b := Dialog.tombol("", 20, Color(.62, .42, .10, .98) if pakai else Color(.13, .17, .23, .96)); b.mouse_filter = MOUSE_FILTER_PASS; b.custom_minimum_size.y = 50; b.disabled = mati; b.add_theme_stylebox_override("disabled", Dialog.gaya(Color(.62, .42, .10, .85) if pakai else Color(.09, .11, .14, .9), 12, 13)); var h := HBoxContainer.new(); h.set_anchors_and_offsets_preset(PRESET_FULL_RECT, PRESET_MODE_MINSIZE, 13); h.mouse_filter = MOUSE_FILTER_IGNORE; b.add_child(h)
	for x in [[t, true], [kanan, false]]: var l := Label.new(); l.text = x[0]; l.add_theme_font_size_override("font_size", 19 if x[1] else 17); l.add_theme_color_override("font_color", Color.WHITE if (x[1] and (not mati or pakai)) else Color(.70, .75, .80)); l.size_flags_horizontal = SIZE_EXPAND_FILL if x[1] else SIZE_SHRINK_END; l.clip_text = x[1]; l.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS if x[1] else TextServer.OVERRUN_NO_TRIMMING; h.add_child(l)
	b.pressed.connect(func(): u._bunyi("klik"); f.call()); daftar.add_child(b); tombol[kunci] = b; return b
## tombol yang tulisannya boleh lebih dari satu baris
func pilihan_(kunci: String, t: String, f: Callable) -> void: var b := Dialog.tombol(t, 19, Color(.12, .30, .42, .96)); b.alignment = HORIZONTAL_ALIGNMENT_LEFT; b.mouse_filter = MOUSE_FILTER_PASS; b.pressed.connect(func(): u._bunyi("klik"); f.call()); daftar.add_child(b); tombol[kunci] = b
func gelembung(t: String, sendiri: bool) -> void:   # satu isi pesan: punya sendiri di kanan
	var h := HBoxContainer.new(); h.mouse_filter = MOUSE_FILTER_PASS; daftar.add_child(h); var j := Control.new(); j.custom_minimum_size.x = 64; j.mouse_filter = MOUSE_FILTER_PASS; var p := PanelContainer.new(); p.mouse_filter = MOUSE_FILTER_PASS; p.size_flags_horizontal = SIZE_EXPAND_FILL; p.add_theme_stylebox_override("panel", Dialog.gaya(Color(.10, .34, .26) if sendiri else Color(.15, .18, .23), 12, 11)); var l := Label.new(); l.text = t; l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; l.add_theme_font_size_override("font_size", 18); l.mouse_filter = MOUSE_FILTER_PASS; p.add_child(l)
	for x in ([j, p] if sendiri else [p, j]): h.add_child(x)
func ke_bawah() -> void:
	for i in 3: await get_tree().process_frame
	if is_instance_valid(gulir): gulir.scroll_vertical = 1 << 20
func warna(kunci: String, W: Array, pilih: int, f: Callable) -> void:   # deretan bulatan warna
	var g := GridContainer.new(); g.columns = 7; g.add_theme_constant_override("h_separation", 8); g.add_theme_constant_override("v_separation", 8); g.mouse_filter = MOUSE_FILTER_PASS; daftar.add_child(g)
	for i in W.size():
		var b := Button.new(); b.focus_mode = FOCUS_NONE; b.mouse_filter = MOUSE_FILTER_PASS; b.custom_minimum_size = Vector2(52, 44); var c: Color = (W[i] as Color).linear_to_srgb()
		for n in ["normal", "hover", "pressed"]: var s := Dialog.gaya(c, 10, 4); s.set_border_width_all(4 if i == pilih else 2); s.border_color = Kontrol.AKSEN if i == pilih else Color(1, 1, 1, .28); b.add_theme_stylebox_override(n, s)
		b.pressed.connect(func(): u._bunyi("klik"); f.call(i)); g.add_child(b); tombol[kunci + str(i)] = b
func kembali() -> void:
	u._bunyi("klik")
	if balik.is_valid(): var f := balik; balik = Callable(); f.call()
	else: tutup()
func tutup() -> void: if u.pilih_ == self: u.tutup_pilihan(); ditutup.emit()
