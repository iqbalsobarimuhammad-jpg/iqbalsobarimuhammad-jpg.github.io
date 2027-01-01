class_name Dialog extends Control
## Kotak percakapan: nama, baris, pilihan. Isinya dari berkas naskah; keadaan cerita (V) milik Cerita, bukan milik tampilan ini.
signal selesai; signal berbicara(siapa: String); signal nilai_berubah(kunci: String, beda: float)
var V := {}; var tokoh := {}; var _graf := []; var _i := -1; var _huruf := 0.0; var _pilihan := []; var _tunggu := 0.0
var kotak: PanelContainer; var nama: Label; var isi: Label; var baris: VBoxContainer; var lanjut: Label; var aman := Rect2(); var telepon := false
static func gaya(w: Color, r := 14, m := 16) -> StyleBoxFlat: var s := StyleBoxFlat.new(); s.bg_color = w; s.set_corner_radius_all(r); s.set_content_margin_all(m); return s
static func tombol(t: String, u := 22, w := Color(.13, .17, .23, .96)) -> Button:
	var b := Button.new(); b.text = t; b.focus_mode = Control.FOCUS_NONE; b.add_theme_font_size_override("font_size", u); b.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	b.add_theme_stylebox_override("normal", gaya(w, 12, 13)); b.add_theme_stylebox_override("hover", gaya(w.lightened(.10), 12, 13)); b.add_theme_stylebox_override("pressed", gaya(Color(.62, .42, .10, .98), 12, 13)); return b
func _ready() -> void:
	set_anchors_and_offsets_preset(PRESET_FULL_RECT); mouse_filter = MOUSE_FILTER_STOP; visible = false
	kotak = PanelContainer.new(); kotak.add_theme_stylebox_override("panel", gaya(Color(.035, .045, .065, .90), 18, 20)); kotak.mouse_filter = MOUSE_FILTER_IGNORE; add_child(kotak)
	var v := VBoxContainer.new(); v.mouse_filter = MOUSE_FILTER_IGNORE; v.add_theme_constant_override("separation", 6); kotak.add_child(v)
	nama = Label.new(); nama.add_theme_font_size_override("font_size", 21); v.add_child(nama)
	isi = Label.new(); isi.add_theme_font_size_override("font_size", 25); isi.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; isi.custom_minimum_size.y = 72; v.add_child(isi)
	lanjut = Label.new(); lanjut.text = "ketuk untuk lanjut"; lanjut.add_theme_font_size_override("font_size", 15); lanjut.add_theme_color_override("font_color", Color(1, 1, 1, .55)); lanjut.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT; v.add_child(lanjut)
	baris = VBoxContainer.new(); baris.add_theme_constant_override("separation", 9); baris.mouse_filter = MOUSE_FILTER_IGNORE; add_child(baris); get_viewport().size_changed.connect(_susun); kotak.minimum_size_changed.connect(func(): _susun.call_deferred())   # tinggi teks dua baris baru ketahuan sesudah lebarnya dipasang
func _susun() -> void:
	if aman.size == Vector2.ZERO: return
	var l := minf(aman.size.x - 40.0, 980.0); var x := aman.position.x + (aman.size.x - l) / 2
	kotak.size = Vector2(l, 0); kotak.position = Vector2(x, aman.end.y - kotak.get_combined_minimum_size().y - 4)
	baris.size = Vector2(minf(l, 760.0), 0); baris.position = Vector2(aman.position.x + (aman.size.x - baris.size.x) / 2, aman.end.y - baris.get_combined_minimum_size().y - 10)
	if baris.visible: kotak.position.y = baris.position.y - kotak.get_combined_minimum_size().y - 10   # pertanyaannya tetap terbaca di atas pilihan
## aturan data: "set" {"kunci": nilai} mengganti, {"+kunci": angka} menambah; "if" daftar [kunci, tanda, nilai] yang semuanya harus benar
## yang bisa ditanya: peubah V, keadaan sekarang (jam, hari, order), "sudah:id" pernah terjadi, "lama:id" berapa jam yang lalu (-1 = belum)
static var kini := {}
static func ambil(V_: Dictionary, k: String) -> Variant:
	if k.begins_with("sudah:"): return V_.get("sudah", {}).has(k.substr(6))
	if k.begins_with("lama:"): var a = V_.get("sudah", {}).get(k.substr(5)); return -1.0 if a == null else float(kini.get("total", 0.0)) - float(a)
	return kini[k] if kini.has(k) else V_.get(k, 0)
static func sama(a, b) -> bool: return a == b if (a is String) == (b is String) else false
static func benar(V_: Dictionary, S) -> bool:
	if S == null: return true
	for c in S:
		var a = ambil(V_, c[0]); var b = c[2]; var ok := false
		match c[1]:
			"==": ok = sama(a, b)
			"!=": ok = not sama(a, b)
			">=": ok = not a is String and a >= b
			"<=": ok = not a is String and a <= b
			"in": ok = b.any(func(x): return sama(a, x))
		if not ok: return false
	return true
## tanggal di naskah: "@sabtu" = Sabtu yang akan datang, "@hari+2" = dua hari lagi
static func tanggal(t: String) -> int:
	var h: int = kini.get("hari", 0); if t.begins_with("@hari"): return h + int(t.substr(5))
	var n := Nasib.HARI.find(t.substr(1).capitalize()); var d := posmod(n - h % 7, 7); return h + (d if d > 0 else 7)
func terapkan(S) -> void:
	if S == null: return
	for k: String in S:
		if not k.begins_with("+"): V[k] = tanggal(S[k]) if S[k] is String and S[k].begins_with("@") else S[k]; continue
		var n := k.substr(1); var a: float = V.get(n, 0) + S[k]; V[n] = clampf(a, 0, 100) if n in ["nama", "jahat"] else (maxf(0, a) if n in ["koneksi", "uang"] else a); nilai_berubah.emit(n, float(S[k]))
func isi_teks(t: String, siapa := "dika") -> String:
	if "{" in t: for k in ["las", "latih", "bukti"]: t = t.replace("{%s}" % k, str(int(V.get(k, 0))))
	return Gaya.sapa(t, siapa in ["dika", "udin"])
func mulai(graf: Array, z: Rect2) -> void: _graf = graf; aman = z; visible = true; modulate.a = 1.0; _ke(0)
func jalan() -> bool: return visible
func _ke(i: int) -> void:
	while i < _graf.size() and not benar(V, _graf[i].get("if")): i = _cari(_graf[i].lw) if _graf[i].has("lw") else i + 1   # bagian bersyarat dilewati utuh
	if i >= _graf.size(): _tutup(); return
	_i = i; var s: Dictionary = _graf[i]; terapkan(s.get("set")); for b in baris.get_children(): baris.remove_child(b); b.queue_free()
	_pilihan = s.get("p", []).filter(func(p): return benar(V, p.get("if"))); if s.t == "" and _pilihan.is_empty(): _lompat(s.get("ke", "")); return
	var T: Dictionary = tokoh[s.s]; berbicara.emit(s.s)
	kotak.visible = s.t != ""; baris.visible = _pilihan.size() > 0; isi.custom_minimum_size.y = 36 if baris.visible else 72; lanjut.visible = not baris.visible; _tunggu = .22
	if s.t != "": nama.text = ("Telepon   " if telepon else "") + Gaya.sapa(T.nama, true); nama.add_theme_color_override("font_color", Color(T.w[0], T.w[1], T.w[2])); isi.text = isi_teks(s.t, s.s); isi.visible_characters = 0; _huruf = 0; lanjut.modulate.a = 0
	for k in _pilihan.size(): var b := tombol(isi_teks(_pilihan[k].t)); b.alignment = HORIZONTAL_ALIGNMENT_LEFT; b.custom_minimum_size.x = 700; baris.add_child(b); b.pressed.connect(pilih.bind(k))
	_susun(); _susun.call_deferred()
func pilih(k: int) -> void:
	if not visible or k >= _pilihan.size() or _tunggu > 0: return
	var p: Dictionary = _pilihan[k]; _pilihan = []; terapkan(p.get("set")); _lompat(p.get("ke", ""))
func maju() -> void:   # ketukan pertama menyelesaikan huruf, ketukan berikutnya lanjut
	if not visible or _pilihan.size() or _tunggu > 0: return
	if isi.visible_characters >= 0 and isi.visible_characters < isi.text.length(): _huruf = 9999; isi.visible_characters = -1; lanjut.modulate.a = 1; _tunggu = .12; return
	_lompat(_graf[_i].get("ke", ""))
func _lompat(ke: String) -> void: _ke(_i + 1 if ke == "" else _cari(ke))
func _cari(ke: String) -> int:
	if ke == "fin": return 1 << 20
	for i in _graf.size(): if _graf[i].get("id", "") == ke: return i
	push_error("naskah: tujuan tidak ada: " + ke); return 1 << 20
func _tutup() -> void: visible = false; _i = -1; _pilihan = []; selesai.emit()
func _process(dt: float) -> void:
	if not visible: return
	_tunggu = maxf(0, _tunggu - dt)
	if kotak.visible and isi.visible_characters >= 0:
		_huruf += dt * 52.0; isi.visible_characters = int(_huruf)
		if _huruf >= isi.text.length(): isi.visible_characters = -1; lanjut.modulate.a = 1
func _gui_input(e: InputEvent) -> void:
	if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT: maju(); accept_event()
func _unhandled_key_input(e: InputEvent) -> void:
	if visible and e.is_pressed() and not e.is_echo():
		if e.keycode in [KEY_SPACE, KEY_ENTER]: maju(); get_viewport().set_input_as_handled()
		elif e.keycode >= KEY_1 and e.keycode <= KEY_4: pilih(e.keycode - KEY_1); get_viewport().set_input_as_handled()
