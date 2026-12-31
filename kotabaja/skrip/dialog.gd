class_name Dialog extends Control
## Kotak percakapan: nama, baris, pilihan. Isinya dari berkas naskah; keadaan cerita (V) milik Cerita, bukan milik tampilan ini.
signal selesai; signal berbicara(siapa: String); signal nilai_berubah(kunci: String, beda: float)
var V := {}; var tokoh := {}; var _graf := []; var _i := -1; var _huruf := 0.0; var _pilihan := []; var _tunggu := 0.0
var kotak: PanelContainer; var nama: Label; var isi: Label; var baris: VBoxContainer; var lanjut: Label; var aman := Rect2()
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
	baris = VBoxContainer.new(); baris.add_theme_constant_override("separation", 9); baris.mouse_filter = MOUSE_FILTER_IGNORE; add_child(baris); get_viewport().size_changed.connect(_susun)
func _susun() -> void:
	if aman.size == Vector2.ZERO: return
	var l := minf(aman.size.x - 40.0, 980.0); var x := aman.position.x + (aman.size.x - l) / 2
	kotak.size = Vector2(l, 0); kotak.position = Vector2(x, aman.end.y - kotak.get_combined_minimum_size().y - 4)
	baris.size = Vector2(minf(l, 760.0), 0); baris.position = Vector2(aman.position.x + (aman.size.x - baris.size.x) / 2, aman.end.y - baris.get_combined_minimum_size().y - 10)
## aturan data: "set" {"kunci": nilai} mengganti, {"+kunci": angka} menambah; "if" daftar [kunci, tanda, nilai] yang semuanya harus benar
static func benar(V_: Dictionary, S) -> bool:
	if S == null: return true
	for c in S:
		var a = V_[c[0]]; var b = c[2]; var ok := false
		match c[1]:
			"==": ok = a == b
			"!=": ok = a != b
			">=": ok = a >= b
			"<=": ok = a <= b
			"in": ok = a in b
		if not ok: return false
	return true
func terapkan(S) -> void:
	if S == null: return
	for k: String in S:
		if not k.begins_with("+"): V[k] = S[k]; continue
		var n := k.substr(1); V[n] = clampf(V[n] + S[k], 0, 100) if n == "nama" else (maxf(0, V[n] + S[k]) if n == "koneksi" else V[n] + S[k]); nilai_berubah.emit(n, float(S[k]))
func isi_teks(t: String, siapa := "dika") -> String: return Gaya.sapa(t.replace("{bukti}", str(int(V.get("bukti", 0)))), siapa in ["dika", "udin"])
func mulai(graf: Array, z: Rect2) -> void: _graf = graf; aman = z; visible = true; modulate.a = 1.0; _ke(0)
func jalan() -> bool: return visible
func _ke(i: int) -> void:
	while i < _graf.size() and not benar(V, _graf[i].get("if")): i += 1
	if i >= _graf.size(): _tutup(); return
	_i = i; var s: Dictionary = _graf[i]; terapkan(s.get("set")); for b in baris.get_children(): baris.remove_child(b); b.queue_free()
	_pilihan = s.get("p", []).filter(func(p): return benar(V, p.get("if"))); var T: Dictionary = tokoh[s.s]; berbicara.emit(s.s)
	kotak.visible = s.t != ""; baris.visible = _pilihan.size() > 0; _tunggu = .22
	if s.t != "": nama.text = ("▣  " if T.get("hp", false) else "") + Gaya.sapa(T.nama, true); nama.add_theme_color_override("font_color", Color(T.w[0], T.w[1], T.w[2])); isi.text = isi_teks(s.t, s.s); isi.visible_characters = 0; _huruf = 0; lanjut.modulate.a = 0
	for k in _pilihan.size(): var b := tombol(isi_teks(_pilihan[k].t)); b.alignment = HORIZONTAL_ALIGNMENT_LEFT; b.custom_minimum_size.x = 700; baris.add_child(b); b.pressed.connect(pilih.bind(k))
	_susun(); _susun.call_deferred()
func pilih(k: int) -> void:
	if not visible or k >= _pilihan.size() or _tunggu > 0: return
	var p: Dictionary = _pilihan[k]; _pilihan = []; terapkan(p.get("set")); _lompat(p.get("ke", ""))
func maju() -> void:   # ketukan pertama menyelesaikan huruf, ketukan berikutnya lanjut
	if not visible or _pilihan.size() or _tunggu > 0: return
	if isi.visible_characters >= 0 and isi.visible_characters < isi.text.length(): _huruf = 9999; isi.visible_characters = -1; lanjut.modulate.a = 1; _tunggu = .12; return
	_lompat(_graf[_i].get("ke", ""))
func _lompat(ke: String) -> void:
	if ke == "": _ke(_i + 1); return
	if ke == "fin": _tutup(); return
	for i in _graf.size(): if _graf[i].get("id", "") == ke: _ke(i); return
	push_error("naskah: tujuan tidak ada: " + ke); _tutup()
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
## pemeriksaan naskah: tujuan yang hilang, peubah tak dikenal, simpul yang tak pernah tercapai, tokoh tak dikenal
static func periksa(D: Dictionary) -> PackedStringArray:
	var R := PackedStringArray(); var pakai := {}
	var cek_v := func(S, di: String) -> void: if S != null: for k: String in S: if not D["var"].has(k.trim_prefix("+")): R.append(di + ": peubah tak dikenal " + k)
	var cek_i := func(S, di: String) -> void: if S != null: for c in S: if not D["var"].has(c[0]) or c[1] not in ["==", "!=", ">=", "<=", "in"]: R.append(di + ": syarat salah " + str(c))
	for l in D.langkah:
		cek_i.call(l.get("if"), "langkah")
		for k in ["id", "akhir"]: if l.has(k): pakai[l[k]] = true; if not D.dialog.has(l[k]): R.append("dialog tidak ada: " + l[k])
		for k in ["siapa", "teman", "bonceng"]: if l.has(k) and not D.tokoh.has(l[k]): R.append("tokoh tidak ada: " + l[k])
	for n in D.dialog:
		var G: Array = D.dialog[n]; var id := {}; if not pakai.has(n): R.append("dialog tak terpakai: " + n)
		for i in G.size(): if G[i].has("id"): id[G[i].id] = i
		var sampai := {}; var antre := [0]
		while antre.size():
			var i: int = antre.pop_back(); if i >= G.size() or sampai.has(i): continue
			sampai[i] = true; var s: Dictionary = G[i]; var di := "%s[%d]" % [n, i]; cek_v.call(s.get("set"), di); cek_i.call(s.get("if"), di); if s.has("if"): antre.append(i + 1)
			if not D.tokoh.has(s.s): R.append(di + ": tokoh tidak ada " + s.s)
			if s.t == "" and not s.has("p"): R.append(di + ": kosong")
			if s.has("p") and s.p.all(func(p): return p.has("if")): R.append(di + ": semua pilihan bersyarat")
			for p in s.get("p", [s]):
				if s.has("p"): cek_v.call(p.get("set"), di); cek_i.call(p.get("if"), di)
				var ke: String = p.get("ke", ""); if ke == "": antre.append(i + 1)
				elif ke != "fin": if id.has(ke): antre.append(id[ke])
				else: if ke != "fin" and not id.has(ke): R.append(di + ": tujuan tidak ada " + ke)
		for i in G.size(): if not sampai.has(i): R.append("%s[%d]: tidak pernah tercapai" % [n, i])
	return R
