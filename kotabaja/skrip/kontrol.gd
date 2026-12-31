class_name Kontrol extends Control
## Kontrol sentuh multi-jari: kiri = stik, kanan kosong = kamera, tombol bulat di kanan bawah. Papan ketik juga jalan.
var utama: Node; var jari := {}; var stik := Vector2.ZERO; var pangkal := Vector2.ZERO; var stik_jari := -1; var tombol := {}; var F: Font; var skala := 1.0; var aman := Rect2(); var teks_pesan := ""; var waktu_pesan := 0.0; var info := ""; var peta: Texture2D; var bahan_peta: ShaderMaterial; var kotak_peta: ColorRect; var panel: Control; var L_ := Vector2(1280, 720)
const TINTA := Color(.96, .97, .98); const DASAR := Color(.04, .06, .09, .46); const AKSEN := Color(1.0, .70, .16)
func _ready() -> void:
	set_anchors_preset(PRESET_FULL_RECT); mouse_filter = MOUSE_FILTER_IGNORE; F = ThemeDB.fallback_font; get_viewport().size_changed.connect(susun); kotak_peta = ColorRect.new(); kotak_peta.mouse_filter = MOUSE_FILTER_IGNORE; bahan_peta = ShaderMaterial.new(); var s := Shader.new()
	s.code = "shader_type canvas_item; uniform sampler2D t : filter_linear; uniform vec2 pos; uniform float a; uniform vec2 z = vec2(.13); void fragment(){ vec2 q=UV-.5; float r=length(q)*2.; vec2 w=vec2(q.x*cos(a)-q.y*sin(a), q.x*sin(a)+q.y*cos(a))*z; vec3 c=texture(t,pos+w).rgb; float e=fwidth(r); COLOR=vec4(mix(c,vec3(.96),smoothstep(.95-e,.95,r)), (1.-smoothstep(1.-e,1.,r))*.94);}"
	bahan_peta.shader = s; kotak_peta.material = bahan_peta; add_child(kotak_peta); susun()
func susun() -> void:
	L_ = get_viewport_rect().size; var u := L_; aman = Rect2(Vector2.ZERO, u)
	if OS.has_feature("mobile"):
		var sf := Rect2(DisplayServer.get_display_safe_area()); var w := Vector2(DisplayServer.window_get_size()); var k := u.x / maxf(w.x, 1); aman = Rect2(sf.position * k, sf.size * k).intersection(aman)
	aman = aman.grow_individual(-22, -16, -22, -18); var kn := aman.end; var mtr: bool = utama != null and utama.pemain != null and utama.pemain.motor != null
	tombol = {"atur": [Vector2(kn.x - 30, aman.position.y + 30), 30.0]}
	if utama != null and utama.angkutan != null and utama.angkutan.di_atas():
		tombol["lewati"] = [kn - Vector2(78, 84), 64.0]; if utama.angkutan.ka.is_empty(): tombol["henti"] = [kn - Vector2(222, 62), 50.0]
	elif utama != null and utama.laut != null and utama.laut.di: tombol.merge({"gas": [kn - Vector2(78, 84), 74.0], "rem": [kn - Vector2(236, 62), 56.0], "turun": [kn - Vector2(64, 232), 44.0], "aksi": [kn - Vector2(190, 200), 56.0]})
	elif mtr:
		tombol.merge({"gas": [kn - Vector2(78, 84), 74.0], "rem": [kn - Vector2(236, 62), 56.0], "turun": [kn - Vector2(64, 232), 44.0], "klakson": [kn - Vector2(180, 188), 44.0], "aksi": [kn - Vector2(66, 342), 52.0]})
		if not utama.pemain.motor.garpu: tombol["radio"] = [kn - Vector2(292, 172), 36.0]
		if utama.pemain.motor.garpu: tombol.merge({"garpu_naik": [kn - Vector2(352, 150), 44.0], "garpu_turun": [kn - Vector2(352, 50), 44.0]})
	else: tombol.merge({"lari": [kn - Vector2(78, 84), 70.0], "lompat": [kn - Vector2(222, 62), 52.0], "naik": [kn - Vector2(168, 186), 54.0], "aksi": [kn - Vector2(52, 232), 50.0], "aksi2": [kn - Vector2(54, 340), 46.0]})
	if not mtr and utama != null and (utama.laut == null or utama.laut.di == null and not utama.pemain.berenang) and utama.kelahi != null and utama.kelahi.aktif and not tombol.has("lewati"): tombol.merge({"pukul": [kn - Vector2(348, 60), 50.0], "tangkis": [kn - Vector2(290, 172), 42.0], "lindung": [kn - Vector2(290, 172), 44.0], "senjata": [kn - Vector2(458, 46), 40.0]})
	if not tombol.has("lewati"): var kr := Tarikan.Kartu.letak(aman); tombol.merge({"hp": [Vector2(kn.x - 30, aman.position.y + 100), 30.0], "ambil": [Vector2(kr.end.x + 62, kr.get_center().y), 52.0], "tolak": [Vector2(kr.end.x + 164, kr.get_center().y), 40.0]})
	pangkal = Vector2(aman.position.x + 128, kn.y - 126); kotak_peta.position = aman.position; kotak_peta.size = Vector2(150, 150); queue_redraw()
func bersih() -> void: jari.clear(); stik = Vector2.ZERO; stik_jari = -1
func _tidak(n: String) -> bool: return n == "lindung" and not utama.lindung.terlihat() or n == "tangkis" and utama.lindung.terlihat() or utama.pemain.berenang and n in ["pukul", "tangkis", "senjata", "lompat", "naik"] or n in ["ambil", "tolak"] and utama.tarikan.fase != "tawar" or n == "naik" and utama.dekat == null and utama.rebut == null or n == "aksi" and utama.aksi.is_empty() or n == "aksi2" and utama.aksi2.is_empty() or n in ["pukul", "tangkis"] and not utama.kelahi.terlihat() or n == "tangkis" and utama.kelahi.pukul_terakhir > 12.0 and not utama.kelahi.ada_lawan() or n == "senjata" and (utama.cerita.V.senjata.is_empty() or not utama.kelahi.terlihat())
func _di(p: Vector2) -> String:
	for n in tombol:
		if _tidak(n): continue
		if p.distance_to(tombol[n][0]) < tombol[n][1] * 1.18: return n
	if p.distance_to(kotak_peta.position + kotak_peta.size / 2) < 78.0: return "peta"
	return ""
func _unhandled_input(e: InputEvent) -> void:
	if utama.cerita and utama.cerita.kunci() or not visible: return
	if utama.panel == null or (utama.panel.visible and not (e is InputEventScreenTouch and not e.pressed)): return
	if e is InputEventScreenTouch:
		if e.pressed:
			if e.index == stik_jari: stik_jari = -1   # tekanan ganda untuk jari yang sama: mulai lagi, jangan jadi kamera
			var n := _di(e.position)
			if n != "": jari[e.index] = n; utama.tekan(n)
			elif e.position.x < L_.x * .42 and stik_jari < 0: jari[e.index] = "stik"; stik_jari = e.index; pangkal = e.position.clamp(aman.position + Vector2(90, 90), aman.end - Vector2(90, 90)); stik = Vector2.ZERO
			else: jari[e.index] = "kamera"
		else:
			if e.index == stik_jari: stik_jari = -1; stik = Vector2.ZERO; pangkal = Vector2(aman.position.x + 128, aman.end.y - 126)
			jari.erase(e.index)
		queue_redraw()
	elif e is InputEventScreenDrag:
		match jari.get(e.index, ""):
			"stik": stik = ((e.position - pangkal) / 82.0).limit_length(1); queue_redraw()
			"kamera": utama.geser_kamera(e.relative)
const LINGKUP := 94.0   # meter yang tampak di peta mini, dari tepi ke tepi
var _ip := -1   # peta mini yang terpasang: 0 kota, 1 Merak, 2 kawasan industri, 3 Ciwandan, 4 Anyer
func ditekan(n: String) -> bool: return n in jari.values()
func _process(dt: float) -> void:
	var p: Pemain = utama.pemain
	if p == null: return
	if utama.cerita and utama.cerita.kunci(): stik = Vector2.ZERO; jari.clear(); waktu_pesan = maxf(0, waktu_pesan - dt); return
	var m := stik; var k := Input.get_vector("ui_left", "ui_right", "ui_up", "ui_down"); m = k if k != Vector2.ZERO else m; p.masukan = m; p.lari = ditekan("lari") or Input.is_key_pressed(KEY_SHIFT)
	if p.motor or utama.laut.di: p.gas = 1.0 if ditekan("gas") or k.y < 0 else 0.0; p.rem_ = 1.0 if ditekan("rem") or k.y > 0 else 0.0; p.garpu = (1.0 if ditekan("garpu_naik") or Input.is_key_pressed(KEY_R) else 0.0) - (1.0 if ditekan("garpu_turun") or Input.is_key_pressed(KEY_F) else 0.0)
	var a: float = utama.yaw; var gx := p.global_position.x; var ip := 1 if p.global_position.z < -1100.0 and gx < -500.0 else (0 if gx > -640.0 else (2 if gx > -3420.0 else (3 if gx > -5860.0 else 4))); var T: Array = utama.dunia.D.peta[ip]; var L := Vector2(T[2], T[3]); if ip != _ip: _ip = ip; bahan_peta.set_shader_parameter("t", load("res://aset/dunia/peta%s.jpg" % (str(ip) if ip else "")))
	bahan_peta.set_shader_parameter("pos", (Vector2(p.global_position.x, p.global_position.z) - Vector2(T[0], T[1])) / L); bahan_peta.set_shader_parameter("z", Vector2.ONE * LINGKUP / L); bahan_peta.set_shader_parameter("a", -a); waktu_pesan = maxf(0, waktu_pesan - dt); queue_redraw()
func _tangki(m: Kendaraan) -> void:   # jarum bensin di kanan angka laju
	if m == null or m.bensin < 0 or utama.angkutan.di_atas(): return
	var a := Vector2(L_.x / 2 + 62, aman.end.y - 34); var f := m.bensin / 100.0; var w := Color(.92, .20, .12) if f < .15 else Color(.96, .72, .20) if f < .3 else Color(.90, .93, .95); if f < .15 and fmod(Time.get_ticks_msec() / 1000.0, .8) < .3: w.a = .35
	draw_rect(Rect2(a - Vector2(2, 2), Vector2(74, 14)), DASAR); draw_rect(Rect2(a, Vector2(70 * f, 10)), w); draw_rect(Rect2(a - Vector2(2, 2), Vector2(74, 14)), Color(1, 1, 1, .45), false, 1.5); _huruf(a + Vector2(35, 26), Bensin.nama(m), 14)
func _huruf(p: Vector2, t: String, u: int, w := TINTA, rata := HORIZONTAL_ALIGNMENT_CENTER) -> void:
	var l := F.get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, u).x; var q := p - Vector2(l / 2 if rata == HORIZONTAL_ALIGNMENT_CENTER else (l if rata == HORIZONTAL_ALIGNMENT_RIGHT else 0.0), -u * .36); draw_string_outline(F, q, t, HORIZONTAL_ALIGNMENT_LEFT, -1, u, 5, Color(0, 0, 0, .55)); draw_string(F, q, t, HORIZONTAL_ALIGNMENT_LEFT, -1, u, w)
func _uk(n: String, r: float) -> int: return 15 if n == "garpu_turun" else (19 if n == "rem" and utama.pemain.motor and not utama.pemain.motor.dua and utama.pemain.laju <= .5 else 22 if r > 48 else 18)
func _draw() -> void:
	if utama.pemain == null: return
	draw_circle(pangkal, 92, DASAR); draw_arc(pangkal, 92, 0, TAU, 48, Color(1, 1, 1, .30), 2.5, true); draw_circle(pangkal + stik * 82, 38, Color(1, 1, 1, .72 if stik_jari >= 0 else .42))
	var label := {"gas": "GAS", "rem": "REM", "turun": "Turun", "klakson": "Tiin", "lari": "Cepat" if utama.pemain.berenang else "Lari", "lindung": "Lepas" if utama.lindung.aktif else "Lindung", "lompat": "Lompat", "naik": "Naik", "hp": "HP", "ambil": "Ambil", "tolak": "Lewat", "radio": "Radio", "garpu_naik": "Angkat", "garpu_turun": "Turunkan", "lewati": "Lewati", "pukul": "Tembak" if utama.kelahi.api() else "Pukul", "tangkis": "Tangkis", "senjata": utama.kelahi.ISI[utama.kelahi.pakai][0], "henti": "Turun", "aksi": utama.aksi[0] if utama.aksi.size() else "", "aksi2": utama.aksi2[0] if utama.aksi2.size() else ""}; var mb: bool = utama.pemain.motor != null and not utama.pemain.motor.dua
	if utama.rebut != null: label.naik = "Rebut"
	elif utama.dekat and not Hukum.milik(utama.dekat) and utama.hukum.aktif: label.naik = "Ambil"
	elif utama.dekat and not utama.dekat.dua: label.naik = "Masuk"
	if mb: label.turun = "Keluar"; label.rem = "REM" if utama.pemain.laju > .5 else "MUNDUR"
	for n in tombol:
		if _tidak(n): continue
		var c: Vector2 = tombol[n][0]; var r: float = tombol[n][1]; var t := ditekan(n); var utm: bool = n in ["gas", "naik", "aksi", "lewati", "ambil"]; draw_circle(c, r, Color(AKSEN, .92 if t else .70) if utm else Color(.16, .62, .40, .85) if n == "aksi2" else (Color(1, 1, 1, .35) if t else DASAR)); draw_arc(c, r, 0, TAU, 48, Color(1, 1, 1, .45), 2.5, true)
		if n == "atur": for i in 3: draw_line(c + Vector2(-12, (i - 1) * 9), c + Vector2(12, (i - 1) * 9), TINTA, 3.0, true)
		elif " " in label[n]: var W: PackedStringArray = label[n].split(" "); for i in W.size(): draw_string(F, c + Vector2(-F.get_string_size(W[i], 0, -1, 18).x / 2, 7 + (i - (W.size() - 1) * .5) * 20), W[i], 0, -1, 18, Color(.10, .07, .02) if utm else TINTA)
		else: draw_string(F, c + Vector2(-F.get_string_size(label[n], HORIZONTAL_ALIGNMENT_LEFT, -1, _uk(n, r)).x / 2, 7), label[n], HORIZONTAL_ALIGNMENT_LEFT, -1, _uk(n, r), Color(.10, .07, .02) if utm else TINTA)
	if tombol.has("hp") and not _tidak("hp") and utama.kisah and utama.kisah.baru() > 0: var hb: Vector2 = tombol.hp[0] + Vector2(22, -22); draw_circle(hb, 13, Color(.86, .16, .14)); _huruf(hb + Vector2(0, 6), str(mini(utama.kisah.baru(), 99)), 16)
	var kd: Kendaraan = utama.dekat if utama.dekat else (utama.rebut.k if utama.rebut != null else null); if kd and tombol.has("naik") and utama.pemain.motor == null: _huruf(tombol.naik[0] - Vector2(0, 66), Kendaraan.SIFAT[kd.jenis][0] + ("" if Hukum.milik(kd) or not utama.hukum.aktif else "  (punya orang)"), 18)
	var pt := kotak_peta.position + kotak_peta.size / 2; var h: float = (utama.pemain.arah + PI / 2 if true else 0.0); var d := Vector2(cos(utama.pemain.arah), -sin(utama.pemain.arah)).rotated(utama.yaw); draw_set_transform(Vector2.ZERO)
	_segitiga = [pt, d]
	if utama.pemain.motor or utama.angkutan.di_atas() or utama.laut.di: _huruf(Vector2(L_.x / 2, aman.end.y - 34), "%d" % roundi(absf(utama.pemain.laju) * 3.6), 46); _huruf(Vector2(L_.x / 2, aman.end.y - 2), "km/jam", 16); _tangki(utama.pemain.motor)
	_huruf(Vector2(aman.position.x + 2, aman.position.y + 226), info, 15, Color(.92, .95, .98), HORIZONTAL_ALIGNMENT_LEFT)
	if waktu_pesan > 0: var w := Color(TINTA, minf(1, waktu_pesan)); _huruf(Vector2(L_.x / 2, aman.position.y + (212 if utama.tarikan.fase == "tawar" else 134 if utama.cerita and (utama.cerita.aktif or utama.kisah and utama.kisah.toast.size()) else 78)), teks_pesan, 23, w)
var _segitiga := []
func pesan(t: String, l := 3.5) -> void: teks_pesan = Gaya.sapa(t); waktu_pesan = l
