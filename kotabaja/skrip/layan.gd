class_name Layan extends Control
## Jaga kasir: ambil barang yang diminta, lalu susun uang kembalian.
signal beres(selisih: int)
const UANG := [[500, Color(.44, .44, .47)], [1000, Color(.55, .60, .56)], [2000, Color(.50, .54, .60)], [5000, Color(.66, .48, .28)], [10000, Color(.46, .34, .62)], [20000, Color(.24, .52, .36)]]
var barang := {}; var minta := {}; var ambil := {}; var bayar := 0; var total := 0; var kembali := 0; var nama := ""; var tahap := ""; var diam := false; var T := {}
var kotak: PanelContainer; var judul: Label; var daftar: Label; var kisi: GridContainer; var bawah: HBoxContainer; var angka: Label; var aman := Rect2(); var catatan := ""; var salah := 0
static func rp(n: int) -> String:
	var s := str(absi(n)); var r := ""
	while s.length() > 3: r = "." + s.right(3) + r; s = s.left(-3)
	return ("-" if n < 0 else "") + "Rp" + s + r
func _ready() -> void:
	set_anchors_and_offsets_preset(PRESET_FULL_RECT); mouse_filter = MOUSE_FILTER_STOP; visible = false; kotak = PanelContainer.new(); kotak.add_theme_stylebox_override("panel", Dialog.gaya(Color(.035, .045, .065, .92), 18, 20)); add_child(kotak)
	var h := HBoxContainer.new(); h.add_theme_constant_override("separation", 24); kotak.add_child(h); var v := VBoxContainer.new(); v.custom_minimum_size.x = 300; v.add_theme_constant_override("separation", 8); h.add_child(v)
	judul = Label.new(); judul.add_theme_font_size_override("font_size", 24); judul.add_theme_color_override("font_color", Kontrol.AKSEN); v.add_child(judul); daftar = Label.new(); daftar.add_theme_font_size_override("font_size", 22); daftar.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; daftar.size_flags_vertical = SIZE_EXPAND_FILL; v.add_child(daftar)
	angka = Label.new(); angka.add_theme_font_size_override("font_size", 27); v.add_child(angka); var k := VBoxContainer.new(); k.add_theme_constant_override("separation", 12); h.add_child(k); kisi = GridContainer.new(); kisi.columns = 3; kisi.add_theme_constant_override("h_separation", 10); kisi.add_theme_constant_override("v_separation", 10); k.add_child(kisi); bawah = HBoxContainer.new(); bawah.alignment = BoxContainer.ALIGNMENT_END; bawah.add_theme_constant_override("separation", 10); k.add_child(bawah); get_viewport().size_changed.connect(_susun)
func _susun() -> void: if visible: kotak.size = Vector2.ZERO; kotak.size = kotak.get_combined_minimum_size(); kotak.position = aman.get_center() - kotak.size / 2 + Vector2(0, aman.size.y * .5 - kotak.size.y / 2 - 4)
func mulai(b: Dictionary, m: Dictionary, uang: int, n: String, z: Rect2, senyap := false) -> void:
	barang = b; minta = m; bayar = uang; nama = n; aman = z; diam = senyap; ambil = {}; kembali = 0; salah = 0; catatan = ""; total = 0; for k in m: total += int(m[k]) * int(b[k][1])
	tahap = "ambil"; visible = true; _isi()
func _bersih(n: Node) -> void: for c in n.get_children(): n.remove_child(c); c.queue_free()
func _isi() -> void:
	_bersih(kisi); _bersih(bawah); T = {}
	if tahap == "ambil":
		judul.text = nama + " minta:"
		for k in barang:
			var b := Dialog.tombol("%s\n%s" % [barang[k][0], rp(int(barang[k][1]))], 19); b.custom_minimum_size = Vector2(206, 92); b.alignment = HORIZONTAL_ALIGNMENT_RIGHT; var g := Gambar.new(); g.b = k; g.mouse_filter = MOUSE_FILTER_IGNORE; g.position = Vector2(8, 12); g.size = Vector2(64, 68); b.add_child(g); kisi.add_child(b); T[k] = b; b.pressed.connect(ketuk.bind(k))
	else:
		judul.text = nama + " bayar " + rp(bayar)
		for u in UANG: var b := Dialog.tombol(rp(u[0]), 24, u[1]); b.custom_minimum_size = Vector2(206, 84); kisi.add_child(b); T[str(u[0])] = b; b.pressed.connect(tambah.bind(u[0]))
		var a := Dialog.tombol("Ulang", 21); a.custom_minimum_size = Vector2(150, 0); bawah.add_child(a); a.pressed.connect(ulang); var s := Dialog.tombol("Kasih kembalian", 21, Color(.13, .42, .30)); s.custom_minimum_size = Vector2(240, 0); bawah.add_child(s); s.pressed.connect(kasih); T["kasih"] = s
	_tulis(); _susun.call_deferred()
func _tulis() -> void:
	if tahap == "ambil":
		var t := ""; for k in minta: var a: int = ambil.get(k, 0); t += "%s  %s  %d/%d\n" % ["✓" if a >= int(minta[k]) else "•", barang[k][0], a, int(minta[k])]
		daftar.text = t + ("\n" + catatan if catatan else ""); var j := 0; for k in ambil: j += ambil[k] * int(barang[k][1])
		angka.text = "Total " + rp(j)
	else: daftar.text = "Belanja  %s\nDibayar  %s\n\nBerapa kembaliannya?%s" % [rp(total), rp(bayar), "\n\n" + catatan if catatan else ""]; angka.text = "Kembali " + rp(kembali)
func ketuk(k: String) -> void:
	if tahap != "ambil": return
	if ambil.get(k, 0) >= int(minta.get(k, 0)): catatan = "Bukan itu, yang diminta lain." if not minta.has(k) else barang[k][0] + " sudah cukup."; salah += 1; _tulis(); return
	ambil[k] = ambil.get(k, 0) + 1; catatan = ""; _tulis()
	for m in minta: if ambil.get(m, 0) < int(minta[m]): return
	if bayar <= 0: _selesai(0); return
	tahap = "uang"; _isi()
func tambah(u: int) -> void: kembali += u; _tulis()
func ulang() -> void: kembali = 0; catatan = ""; _tulis()
func kasih() -> void:
	var s := kembali - (bayar - total)
	if s < 0: catatan = "Kurang, nih. Hitung lagi, ya."; salah += 1; _tulis(); return
	if s > 0 and not diam: catatan = "Eh, ini kelebihan."; salah += 1; kembali = 0; _tulis(); return
	_selesai(s)
func _selesai(s: int) -> void: visible = false; beres.emit(s)
## gambar barang sederhana
class Gambar extends Control:
	var b := ""
	func _draw() -> void:
		var k := func(x: float, y: float, w: float, h: float, c: Color) -> void: draw_rect(Rect2(x, y, w, h), c)
		match b:
			"beras": draw_colored_polygon(PackedVector2Array([Vector2(12, 14), Vector2(52, 14), Vector2(58, 62), Vector2(6, 62)]), Color(.93, .91, .84)); k.call(18, 30, 28, 18, Color(.20, .50, .28)); k.call(10, 10, 44, 6, Color(.80, .72, .5))
			"telur": for p in [Vector2(20, 42), Vector2(44, 42), Vector2(32, 26)]: draw_set_transform(p, 0, Vector2(.8, 1)); draw_circle(Vector2.ZERO, 15, Color(.60, .38, .24)); draw_circle(Vector2(-1, -1), 13, Color(.86, .62, .44)); draw_set_transform(Vector2.ZERO)
			"minyak": k.call(18, 20, 28, 42, Color(.96, .76, .16)); k.call(26, 8, 12, 12, Color(.86, .16, .10)); k.call(18, 32, 28, 16, Color(.95, .95, .9))
			"gula": k.call(12, 18, 40, 44, Color(.96, .96, .95)); k.call(12, 30, 40, 14, Color(.16, .40, .74)); k.call(16, 12, 32, 6, Color(.80, .82, .86))
			"kopi": k.call(16, 8, 32, 54, Color(.30, .17, .10)); draw_circle(Vector2(32, 38), 11, Color(.86, .70, .46)); k.call(16, 8, 32, 5, Color(.90, .20, .14))
			"mi": k.call(6, 18, 52, 38, Color(.92, .40, .10)); for i in 4: draw_arc(Vector2(32, 38), 5.0 + i * 4, .3, 2.9, 12, Color(1, .88, .45), 2.0)
			"sabun": k.call(12, 10, 40, 52, Color(.20, .56, .80)); draw_circle(Vector2(32, 34), 14, Color(.96, .96, .98)); draw_circle(Vector2(26, 30), 4, Color(.62, .84, .95))
			"pulpen": draw_set_transform(Vector2(32, 36), .7); k.call(-26, -5, 40, 10, Color(.12, .24, .66)); k.call(14, -4, 8, 8, Color(.85, .85, .88)); draw_colored_polygon(PackedVector2Array([Vector2(22, -4), Vector2(32, 0), Vector2(22, 4)]), Color(.6, .6, .64)); draw_set_transform(Vector2.ZERO)
			"air": k.call(4, 22, 56, 40, Color(.72, .56, .36)); k.call(4, 34, 56, 14, Color(.24, .56, .84)); k.call(4, 14, 56, 8, Color(.62, .47, .30))
