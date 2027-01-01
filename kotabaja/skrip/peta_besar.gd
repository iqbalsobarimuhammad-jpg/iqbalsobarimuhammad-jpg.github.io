class_name PetaBesar extends Control
## Peta satu layar penuh: geser, cubit, ketuk tempat atau titik mana pun, lalu minta diarahkan atau pesan angkutan ke sana.
var u: Node; var pusat := Vector2.ZERO; var skala := .30; var pilih = null; var nama := ""; var F: Font; var gambar := []; var jari := {}; var _geser := 0.0; var _cubit := 0.0; var baris: HBoxContainer; var kartu: PanelContainer; var judul: Label; var ket: Label; var tutup_: Button; var rute := PackedVector2Array(); var _naik := ""
const KECIL := .10; const BESAR := 1.6
func siap(ut: Node) -> void:
	u = ut; F = ThemeDB.fallback_font; set_anchors_and_offsets_preset(PRESET_FULL_RECT); mouse_filter = MOUSE_FILTER_STOP; clip_contents = true; visible = false
	kartu = PanelContainer.new(); kartu.add_theme_stylebox_override("panel", Dialog.gaya(Color(.035, .045, .065, .94), 16, 14)); add_child(kartu); var v := VBoxContainer.new(); v.add_theme_constant_override("separation", 8); kartu.add_child(v)
	var h := HBoxContainer.new(); h.add_theme_constant_override("separation", 18); v.add_child(h); judul = Label.new(); judul.add_theme_font_size_override("font_size", 25); judul.add_theme_color_override("font_color", Kontrol.AKSEN); h.add_child(judul); ket = Label.new(); ket.add_theme_font_size_override("font_size", 19); ket.size_flags_horizontal = SIZE_EXPAND_FILL; ket.clip_text = true; h.add_child(ket)
	baris = HBoxContainer.new(); baris.add_theme_constant_override("separation", 10); v.add_child(baris)
	tutup_ = Dialog.tombol("Tutup peta", 21, Color(.35, .12, .10, .96)); tutup_.autowrap_mode = TextServer.AUTOWRAP_OFF; tutup_.pressed.connect(tutup); add_child(tutup_); get_viewport().size_changed.connect(_susun)
func buka(naik := "") -> void:
	if visible: return
	_naik = naik; gambar = []; for i in u.dunia.D.peta.size(): var T: Array = u.dunia.D.peta[i]; gambar.append([load("res://aset/dunia/peta%s.jpg" % (str(i) if i else "")), Rect2(T[0], T[1], T[2], T[3])])
	gambar.reverse(); jari = {}; visible = true; u.kontrol.bersih(); u.kontrol.visible = false; u.pemain.masukan = Vector2.ZERO; u.pemain.gas = 0
	pusat = _diri(); skala = .34; pilih = null; if u.tanda != null: _tunjuk(Vector2(u.tanda.x, u.tanda.z), u.nama_tanda)
	else: _kosong()
	_susun()
func tutup() -> void: visible = false; gambar = []; u.kontrol.visible = true; u.kontrol.bersih(); u._bunyi("klik")
func _diri() -> Vector2: return Vector2(u.pemain.global_position.x, u.pemain.global_position.z)
func _susun() -> void:
	if u == null or not visible: return
	var a: Rect2 = u.kontrol.aman; tutup_.reset_size(); tutup_.position = Vector2(a.end.x - tutup_.size.x, a.position.y); kartu.custom_minimum_size.x = minf(a.size.x, 1240.0); kartu.reset_size(); kartu.position = Vector2(a.get_center().x - kartu.size.x / 2, a.end.y - kartu.size.y)
func ke_layar(q: Vector2) -> Vector2: return (q - pusat) * skala + size / 2
func ke_dunia(p: Vector2) -> Vector2: return (p - size / 2) / skala + pusat
func _bersih() -> void: for b in baris.get_children(): baris.remove_child(b); b.queue_free()
func _tombol(t: String, w: Color, f: Callable, mati := false) -> Button:
	var b := Dialog.tombol(t, 19, w if not mati else Color(.12, .13, .15, .9)); b.autowrap_mode = TextServer.AUTOWRAP_OFF; b.size_flags_horizontal = SIZE_EXPAND_FILL; if mati: b.add_theme_color_override("font_color", Color(.62, .64, .67))
	baris.add_child(b); b.pressed.connect(f); return b
func _kosong() -> void:
	pilih = null; rute = PackedVector2Array(); _bersih(); judul.text = "Peta Kota Baja" if _naik == "" else "Mau ke mana?"; ket.text = "Ketuk tempat atau titik mana pun. Geser dan cubit untuk melihat bagian lain."
	_tombol("Lihat seluruh peta", Color(.13, .17, .23), func(): pusat = Vector2(-2300, -400); skala = KECIL * size.x / 1280.0 * 1.15; queue_redraw()); _tombol("Kembali ke posisiku", Color(.13, .17, .23), func(): pusat = _diri(); skala = .5; queue_redraw()); _susun.call_deferred()
func _tunjuk(q: Vector2, n := "") -> void:
	var d: float = 34.0 / skala; var t := q
	if n == "":
		for k in _tempat(): if q.distance_to(k[1]) < d: d = q.distance_to(k[1]); n = k[2]; t = k[1]
	if n == "": n = "Titik pilihan"; t = u.dunia.batas(q)
	pilih = t; nama = n; var P := Vector3(t.x, 0, t.y); for k in u.GEDUNG: if u.GEDUNG[k][2] == n: var m: Array = u.dunia.D.tempat[k].titik.masuk; P = Vector3(m[0], m[1], m[2])
	rute = u.cerita.jalur_ke(_diri(), Vector2(P.x, P.z)); var j: float = u.cerita.panjang_(rute); _bersih(); judul.text = n; ket.text = "%s dari sini" % Angkutan.jarak_teks(j)
	var sama: bool = u.tanda != null and Vector2(u.tanda.x, u.tanda.z).distance_to(Vector2(P.x, P.z)) < 3
	if sama: _tombol("Hapus tanda", Color(.35, .12, .10), func(): u.tandai(null, ""); _kosong(); queue_redraw())
	else: _tombol("Arahkan\nke sini", Color(.13, .42, .30), func(): u.tandai(P, n); tutup())
	for x in u.angkutan.tawaran(P, j, n):
		var b := _tombol("%s\n%s" % [x.t, Layan.rp(x.harga)], Color(.12, .30, .42) if x.id != _naik else Color(.60, .40, .08), _pilih.bind(x, P, n), not x.bisa); b.name = "a_" + x.id
	queue_redraw(); _susun.call_deferred()
func _pilih(x: Dictionary, P: Vector3, n: String) -> void:
	if x.bisa: tutup(); u.angkutan.pesan(x.id, P, n, x.harga)
	else: ket.text = x.kenapa
func _tempat() -> Array:   # [huruf, titik, nama, warna]
	var L := []; for t in u.TUJUAN: L.append([t[0], Vector2(t[1], t[2]), t[4], t[3]])
	for k in u.GEDUNG: var p: Array = u.dunia.D.tempat[k].p; L.append([u.GEDUNG[k][0], Vector2(p[0], p[1]), u.GEDUNG[k][2], u.GEDUNG[k][1]])
	for t in u.sampingan.tempat() + u.bensin.tempat() + u.laut.tempat() + u.geng.tempat(): L.append(t)
	if skala > .16: for t in u.niaga.tempat(): L.append([t[0], t[1], t[2], t[3]])
	return L
func _gui_input(e: InputEvent) -> void:
	if e is InputEventScreenTouch:
		if e.pressed: jari[e.index] = e.position; if jari.size() == 1: _geser = 0.0
		if e.pressed and jari.size() == 2: _cubit = jari.values()[0].distance_to(jari.values()[1]); _geser = 99
		if not e.pressed and jari.has(e.index):
			jari.erase(e.index); if jari.is_empty() and _geser < 14.0: u._bunyi("klik"); _tunjuk(ke_dunia(e.position))
		accept_event()
	elif e is InputEventScreenDrag and jari.has(e.index):
		jari[e.index] = e.position; _geser += e.relative.length()
		if jari.size() == 1 and _geser > 14.0: pusat -= e.relative / skala
		elif jari.size() == 2:
			var j: float = jari.values()[0].distance_to(jari.values()[1]); if _cubit > 1: _zum(j / _cubit, (jari.values()[0] + jari.values()[1]) / 2)
			_cubit = j
		pusat = pusat.clamp(Vector2(-7300, -3100), Vector2(2640, 3480)); queue_redraw(); accept_event()
	elif e is InputEventMouseButton and e.pressed and e.button_index in [MOUSE_BUTTON_WHEEL_UP, MOUSE_BUTTON_WHEEL_DOWN]: _zum(1.15 if e.button_index == MOUSE_BUTTON_WHEEL_UP else .87, e.position); queue_redraw()
func _zum(k: float, p: Vector2) -> void: var q := ke_dunia(p); skala = clampf(skala * k, KECIL, BESAR); pusat = q - (p - size / 2) / skala
var _seg := 0.0; var _rel := []
func _process(d: float) -> void: _seg += d; if visible and _seg > .3: _seg = 0.0; queue_redraw()   # digambar ulang kalau digeser, atau tiga kali sedetik
func _garis(L: PackedVector2Array, w: Color, t: float) -> void:
	if L.size() < 2: return
	var A := Transform2D(0, Vector2.ONE * skala, 0, size / 2 - pusat * skala) * L
	draw_polyline(A, Color(.04, .05, .07, .9), t + 4.0, true); draw_polyline(A, w, t, true)
func _draw() -> void:
	if u == null or gambar.is_empty(): return
	var T_ := Transform2D(0, Vector2.ONE * skala, 0, size / 2 - pusat * skala); 
	if _rel.is_empty():
		for r in u.angkutan.rel:
			var P := PackedVector2Array(); for i in range(0, r.size(), 8): P.append(r[i])
			_rel.append(P)
	draw_rect(Rect2(Vector2.ZERO, size), Color(.10, .14, .17)); for g in gambar: draw_texture_rect(g[0], Rect2(ke_layar(g[1].position), g[1].size * skala), false)
	for r in _rel:
		var A: PackedVector2Array = T_ * r; draw_polyline(A, Color(.93, .90, .80), 2.2)
	var H: Hukum = u.hukum; if H.bintang > 0: var ps := ke_layar(Vector2(H.titik.x, H.titik.z)); var wd: Color = Color(.95, .16, .10) if H.tahu else Color(1.0, .70, .14); draw_circle(ps, H.luas() * skala, Color(wd, .22)); draw_arc(ps, H.luas() * skala, 0, TAU, 64, wd, 2.5)
	if u.cerita.aktif: _garis(u.cerita.lintas, Kontrol.AKSEN, 5.0)
	if skala > .22: for s in u.TITIK_SIMPAN: var q: Vector2 = ke_layar(u.titik_simpan(s)) + Vector2(0, -24); draw_circle(q, 8, Color(.04, .05, .07)); draw_circle(q, 6.5, Color(.25, .85, .55)); draw_string(F, q + Vector2(-4, 4), "S", 0, -1, 12, Color(.02, .08, .05))
	_garis(rute if pilih != null else u.lintas_tanda, Color(.25, .75, 1.0), 5.0)
	var L := _tempat(); var terisi: Array[Rect2] = []
	for t in L:
		var p := ke_layar(t[1]); if not Rect2(-40, -40, size.x + 80, size.y + 80).has_point(p): continue
		var r := 13.0 if t[0].length() < 3 else 16.0; draw_circle(p, r + 2, Color(.04, .05, .07)); draw_circle(p, r, t[3]); var n := 14 if t[0].length() < 3 else 11; draw_string(F, p + Vector2(-F.get_string_size(t[0], 0, -1, n).x / 2, 5), t[0], 0, -1, n, Color.WHITE); terisi.append(Rect2(p - Vector2(r, r), Vector2(r, r) * 2))
	if skala > .22: for t in L:
		var p := ke_layar(t[1]); var l := F.get_string_size(t[2], 0, -1, 16).x; var k := Rect2(p.x + 19, p.y - 11, l, 20)
		if terisi.any(func(z): return z.intersects(k)): k.position.x = p.x - l - 19
		if terisi.any(func(z): return z.intersects(k)): continue
		terisi.append(k); draw_string_outline(F, Vector2(k.position.x, p.y + 5), t[2], 0, -1, 16, 6, Color(0, 0, 0, .75)); draw_string(F, Vector2(k.position.x, p.y + 5), t[2], 0, -1, 16, Color.WHITE)
	if u.cerita.aktif and u.cerita.tuju != null: _jarum(ke_layar(Vector2(u.cerita.tuju.x, u.cerita.tuju.z)), Kontrol.AKSEN)
	if pilih != null: _jarum(ke_layar(pilih), Color(.25, .75, 1.0))
	elif u.tanda != null: _jarum(ke_layar(Vector2(u.tanda.x, u.tanda.z)), Color(.25, .75, 1.0))
	var d := Vector2(cos(u.pemain.arah), -sin(u.pemain.arah)); var s := Vector2(-d.y, d.x); var p := ke_layar(_diri()); draw_circle(p, 17, Color(1, 1, 1, .85)); draw_colored_polygon(PackedVector2Array([p + d * 14, p - d * 9 + s * 9, p - d * 4, p - d * 9 - s * 9]), Color(.85, .30, .05))
func _jarum(p: Vector2, w: Color) -> void: draw_line(p, p - Vector2(0, 34), Color(.04, .05, .07), 5); draw_circle(p - Vector2(0, 38), 13, Color(.04, .05, .07)); draw_circle(p - Vector2(0, 38), 10, w); draw_circle(p, 4, w)
