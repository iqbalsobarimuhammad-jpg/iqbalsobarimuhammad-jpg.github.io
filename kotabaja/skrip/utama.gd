extends Node3D
## Kota Baja: dari Fakultas Teknik Untirta, Landmark, Masjid Agung, sampai Cilegon Center Mall.
var cerita: Cerita; var penunjuk: Control
var dunia: Dunia; var pemain: Pemain; var lalu: LaluLintas; var pejalan: Pejalan; var penghuni: Penghuni; var kontrol: Kontrol; var kamera: Camera3D; var env: Environment; var langit: ShaderMaterial; var surya: DirectionalLight3D; var senter: SpotLight3D
var yaw := 0.0; var pitch := -.16; var _diam_kamera := 9.0; var gelap := false; var mutu := 1; var dekat: Kendaraan = null; var parkir: Array[Kendaraan] = []; var atur := {"malam": false, "mutu": 1, "info": true, "suara": true, "halus": false}; var S := {}; var panel: PanelContainer; var _jarak := 4.2; var _fov := 62.0; var kapan := 0.0; var pusat_kamera := Vector3.ZERO
var _yaw := 0.0; var _pitch := -.16; var _guling := 0.0; var _ayun_k := 0.0
const BERKAS := "user://atur.json"
func _ready() -> void:
	var lap := CanvasLayer.new(); lap.layer = 5; add_child(lap); var muat := ColorRect.new(); muat.color = Color(.05, .06, .08); muat.set_anchors_preset(Control.PRESET_FULL_RECT); lap.add_child(muat); var jd := Label.new(); jd.text = "KOTA BAJA\nCilegon - kawasan industri - Pelabuhan Merak\n\nMenyiapkan kota..."; jd.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; jd.vertical_alignment = VERTICAL_ALIGNMENT_CENTER; jd.set_anchors_preset(Control.PRESET_FULL_RECT); jd.add_theme_font_size_override("font_size", 30); muat.add_child(jd)
	for i in 3: await get_tree().process_frame
	_baca(); _suasana(); dunia = Dunia.new(); add_child(dunia); dunia.mutu = clampi(int(atur.mutu), 0, 2); await get_tree().process_frame; var awal: Array = _awal(); dunia.siapkan(Vector2(awal[0].x, awal[0].z), 420.0); await get_tree().process_frame
	pemain = Pemain.new(); add_child(pemain); pemain.siap(dunia, self); pemain.selesai_turun.connect(func(m): m.set_meta("bekas", true); parkir.append(m)); pemain.pintu_bunyi.connect(func(k): if pemain.motor and pemain.motor.pintu: _bunyi("pintu", .25 + .5 * k, 1.5 - .5 * k)); kamera = Camera3D.new(); kamera.near = .12; kamera.far = 900; add_child(kamera); kamera.current = true; kamera.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF; senter = SpotLight3D.new(); senter.spot_range = 30; senter.spot_angle = 34; senter.light_energy = 5; senter.light_color = Color(1, .94, .82); senter.visible = false; senter.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF; add_child(senter)
	_parkir(); await get_tree().process_frame; lalu = LaluLintas.new(); add_child(lalu); lalu.siap(dunia, self); await get_tree().process_frame; pejalan = Pejalan.new(); add_child(pejalan); pejalan.siap(dunia, self); penghuni = Penghuni.new(); add_child(penghuni); penghuni.siap(dunia, self); var hd := Hidup.new(); add_child(hd); hd.siap(dunia, self); _suara()
	kontrol = Kontrol.new(); kontrol.utama = self; lap.add_child(kontrol); lap.move_child(kontrol, 0); var tj: Control = load("res://skrip/penunjuk.gd").new(); tj.k = kontrol; tj.mouse_filter = Control.MOUSE_FILTER_IGNORE; lap.add_child(tj); lap.move_child(tj, 1); penunjuk = tj; cerita = Cerita.new(); add_child(cerita); cerita.siap(self, lap); _panel(lap); lap.move_child(muat, -1); pemain.menabrak.connect(func(k): _bunyi("benturan", clampf(k / 12.0, .2, 1))); pemain.langkah.connect(func(): _bunyi("langkah%d" % (randi() % 2), .35, randf_range(.9, 1.12))); pemain.ganti_mode.connect(func(): kontrol.bersih(); kontrol.susun())
	pemain.taruh(awal[0], awal[1]); yaw = awal[1] - PI / 2; _yaw = yaw; terapkan(); pusat_kamera = pemain.global_position + Vector3(0, 1.5, 0); get_tree().create_timer(.2, true, true).timeout.connect(muat.queue_free); pesan("Rumah sendiri. Motor bebek ada di garasi depan.", 6)
	if OS.get_cmdline_user_args().is_empty(): cerita.buka_menu()
	if OS.get_cmdline_user_args().size(): var u: Node = load("res://uji/uji.gd").new(); u.utama = self; add_child(u)
func _awal() -> Array:   # bangun di kamar sendiri
	var u := OS.get_cmdline_user_args(); if u.size() and not "rumah" in u: return [Vector3(-2, 0, -45), atan2(-(dunia.pusat.y + 45.0), dunia.pusat.x + 2.0)]   # titik uji lama: plaza Landmark
	var t: Array = dunia.D.tempat.rumah.titik.bangun; return [Vector3(t[0], t[1], t[2]), t[3]]
func _baca() -> void:
	if FileAccess.file_exists(BERKAS):
		var d = JSON.parse_string(FileAccess.get_file_as_string(BERKAS))
		if d is Dictionary: atur.merge(d, true)
	atur.mutu = clampi(int(atur.mutu), 0, 2)
func _simpan() -> void: var f := FileAccess.open(BERKAS, FileAccess.WRITE); if f: f.store_string(JSON.stringify(atur))
func _suasana() -> void:
	env = Environment.new(); var s := Sky.new(); langit = ShaderMaterial.new(); langit.shader = load("res://aset/shader/langit.gdshader"); langit.set_shader_parameter("pano", load("res://aset/langit_siang.png")); s.sky_material = langit; s.radiance_size = Sky.RADIANCE_SIZE_128; s.process_mode = Sky.PROCESS_MODE_QUALITY; env.background_mode = Environment.BG_SKY; env.sky = s; env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY; env.reflected_light_source = Environment.REFLECTION_SOURCE_SKY; env.tonemap_mode = Environment.TONE_MAPPER_ACES; env.fog_enabled = true; env.fog_sky_affect = 0.0; var w := WorldEnvironment.new(); w.environment = env; add_child(w)
	surya = DirectionalLight3D.new(); surya.rotation_degrees = Vector3(-46, 128, 0); surya.shadow_bias = .09; surya.shadow_normal_bias = 2.6; surya.shadow_blur = 1.2; add_child(surya)
func terapkan() -> void:
	var hz := DisplayServer.screen_get_refresh_rate(); hz = hz if hz > 40 else 60.0; Engine.max_fps = roundi(hz if atur.halus else hz / maxf(1, roundf(hz / 66.0)))   # kelipatan layar supaya tidak tersendat
	gelap = atur.malam; mutu = atur.mutu; var g := 1.0 if gelap else 0.0; RenderingServer.global_shader_parameter_set("malam", g); RenderingServer.global_shader_parameter_set("basah", g); langit.set_shader_parameter("malam_ini", g)
	surya.light_color = Color(.55, .65, .95) if gelap else Color(1, .955, .87); surya.light_energy = .10 if gelap else 2.1; surya.shadow_enabled = not gelap and mutu > 0; surya.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS if mutu == 2 else DirectionalLight3D.SHADOW_ORTHOGONAL; surya.directional_shadow_max_distance = 85.0 if mutu == 2 else 42.0
	env.ambient_light_sky_contribution = 1.0; env.ambient_light_energy = 1.7 if gelap else 1.0; env.tonemap_exposure = 1.15 if gelap else .92; env.tonemap_white = 5.0 if not gelap else 4.0; env.fog_light_color = Color(.055, .040, .035) if gelap else Color(.66, .75, .84); env.fog_density = .0022 if gelap else .0013; env.fog_aerial_perspective = 0.0; env.glow_enabled = gelap and mutu == 2; env.glow_intensity = .5; env.glow_bloom = .05
	if RenderingServer.get_current_rendering_method() == "gl_compatibility":   # mode cadangan HP lawas: hitungan cahayanya beda
		surya.light_energy = .35 if gelap else 1.05; env.ambient_light_energy = 5.0 if gelap else 1.5; env.tonemap_mode = Environment.TONE_MAPPER_LINEAR; env.tonemap_exposure = 1.5 if gelap else .9
	var vp := get_viewport(); vp.scaling_3d_scale = [.50, .66, .85][mutu] if OS.has_feature("mobile") else 1.0; vp.msaa_3d = Viewport.MSAA_DISABLED if mutu == 0 else Viewport.MSAA_2X; vp.mesh_lod_threshold = [3.0, 1.8, 1.0][mutu]
	kamera.far = [520.0, 720.0, 950.0][mutu]; dunia.atur(mutu, gelap); penghuni.atur([10, 16, 22][mutu]); lalu.atur([16, 26, 34][mutu]); pejalan.atur([8, 15, 20][mutu]); _simpan()
	for n in ["kota", "malam"]: if S.has(n): S[n].volume_db = linear_to_db(.5 if (n == "malam") == gelap else (.18 if n == "kota" else .0001))
	AudioServer.set_bus_mute(0, not atur.suara)
## tempat parkir tersebar sepanjang jalan; kendaraannya baru dibuat saat pemain dekat dan dilepas saat jauh
const DEKAT := 125.0; const JAUH := 165.0
var slot: Array = []; var _acak_p := RandomNumberGenerator.new(); var _giliran := 0
func _parkir() -> void:
	var a := _acak_p; a.seed = 9; Kendaraan.muat(); var letak: Array = dunia.D.parkir.duplicate(); letak.append([6.5, 40.5, 2.4, "sport"]); letak.append([4.6, 41.4, 2.4, "matic"]); letak.append([2.7, 42.2, 2.4, "listrik"]); letak.append([.9, 43.0, 2.4, "bebek"])
	for p in letak: if p[3] in ["mpv", "hatch"]: p[3] = ["mpv", "hatch", "sedan", "pikap", "mpv", "taksi", "hatch", "balap"][a.randi() % 8]
	var baris := Vector2(17, -50); var arah_b := Vector2(-24.5, -17.5).normalized(); var hadap := Vector2(arah_b.y, -arah_b.x); var maju := 0.0   # deretan kendaraan di plaza, moncong sejajar menghadap jalan
	for j in ["balap", "sedan", "pikap", "taksi", "angkot", "truk", "forklift", "bus", "tronton"]: var l: float = Kendaraan.LEBAR[j]; maju += l; var c := baris + arah_b * maju - hadap * float(Kendaraan.PANJANG[j]); letak.append([c.x, -c.y, atan2(-hadap.y, hadap.x), j]); maju += l + 1.75
	for p in letak: slot.append({"p": Vector2(p[0], -p[1]), "a": p[2], "j": p[3], "w": Kendaraan.warna_acak(p[3], a), "w2": Kendaraan.warna_dua_acak(p[3], a), "h": p[4] if p.size() > 4 else -9.0, "k": null, "habis": false})
	urus_parkir(Vector2(_awal()[0].x, _awal()[0].z), 9999)
func urus_parkir(q: Vector2, banyak: int) -> void:
	var buat := 0; var n := slot.size()
	for u in n:   # bergiliran supaya tidak menumpuk di satu langkah
		var i := (_giliran + u) % n; var s: Dictionary = slot[i]; if s.habis or (s.k == null and q.distance_squared_to(s.p) > DEKAT * DEKAT): continue
		var j: float = q.distance_squared_to(s.p)
		if s.k == null and j < DEKAT * DEKAT:
			if buat >= banyak: _giliran = i; return
			buat += 1; var k := Kendaraan.buat(s.j, dunia.gabung, s.w); add_child(k); k.position = Vector3(s.p.x, maxf(dunia.tinggi(s.p.x, s.p.y), s.h), s.p.y); k.rotation.y = s.a; k.warna_dua(s.w2); parkir.append(k); s.k = k
			for m in k.find_children("*", "MeshInstance3D", true, false): m.visibility_range_end = 135.0
			k.keras(true)   # motor parkir hanya menahan mobil, bukan orang
			if k.dua: k.miring.rotation.x = -.12
		elif s.k != null and j > JAUH * JAUH: parkir.erase(s.k); if dekat == s.k: dekat = null
		if s.k != null and j > JAUH * JAUH: s.k.queue_free(); s.k = null
	var bebas := parkir.filter(func(k): return k.has_meta("bekas") and not k.has_meta("cerita"))   # bekas dipakai pemain: simpan 12 terakhir saja
	if bebas.size() > 12 and bebas[0].global_position.distance_to(pemain.global_position) > JAUH: parkir.erase(bebas[0]); bebas[0].queue_free()
func _dipakai(k: Kendaraan) -> void:
	k.set_meta("bekas", true)
	for s in slot: if s.k == k: s.k = null; s.habis = true
## nama tempat muncul saat memasuki daerahnya, dan jadi penanda di peta mini: [huruf, x, z, warna, nama, jarak]
const TUJUAN := [["L", 52.3, -45.2, Color(.85, .52, .06), "Bundaran Landmark", 60.0], ["M", 1066.3, 616.1, Color(.05, .45, .26), "Masjid Agung Nurul Ikhlas", 46.0]]
const TEMPAT := [["Jembatan penyeberangan", 215.0, 59.0, 26.0], ["Taman Nurul Ikhlas", 1160.0, 646.0, 40.0], ["Simpang Jalan Pangeran Antasari", 656.0, 360.0, 34.0], ["Simpang Jalan Sastradikarta", 806.0, 443.0, 34.0]]
const GEDUNG := {"rumah": ["R", Color(.80, .28, .16), "Rumah"], "toko": ["T", Color(.10, .42, .30), "Toko Bu Rohmah"], "posko": ["P", Color(.70, .06, .08), "Posko Bang Jagad"], "tk": ["TK", Color(.90, .45, .10), "TK Melati Ceria"], "sd": ["SD", Color(.72, .10, .08), "SDN Kota Baja 2"], "smp": ["SMP", Color(.10, .20, .55), "SMPN Kota Baja 1"], "sma": ["SMA", Color(.36, .40, .46), "SMAN Kota Baja 1"], "untirta": ["FT", Color(.52, .06, .08), "Fakultas Teknik Untirta"], "mall": ["CCM", Color(.55, .20, .62), "Cilegon Center Mall"], "baja": ["LBN", Color(.86, .36, .05), "PT Lava Baja Nusantara"], "fabrikasi": ["LAS", Color(.10, .30, .62), "PT Tekun Karya Fabrikasi"], "kemasan": ["PSM", Color(.10, .48, .24), "PT Pangan Selat Makmur"], "pembangkit": ["PLTU", Color(.62, .12, .08), "PLTU Lentera Kawasan"], "terminal": ["BUS", Color(.10, .36, .62), "Terminal Terpadu Merak"], "sosoro": ["SM", Color(.90, .44, .06), "Sosoro Mall"], "pelabuhan": ["PM", Color(.05, .42, .50), "Pelabuhan Merak"], "etilena": ["ENK", Color(.05, .36, .50), "PT Etilena Nusa Karang"], "klorin": ["SKS", Color(.16, .46, .20), "PT Soda Klorin Selat"], "mercusuar": ["MS", Color(.05, .28, .44), "Mercusuar Anyer"], "pantai": ["PA", Color(.80, .50, .10), "Pantai Karang Senja"]}
const PERGI := [["Rumah", "rumah", "bangun"], ["Pabrik baja", "baja", "masuk"], ["Bengkel las", "fabrikasi", "masuk"], ["Pabrik makanan", "kemasan", "masuk"], ["Pembangkit", "pembangkit", "masuk"], ["Terminal bus", "terminal", "masuk"], ["Sosoro Mall", "sosoro", "masuk"], ["Pelabuhan", "pelabuhan", "masuk"], ["Petrokimia", "etilena", "masuk"], ["Pabrik soda", "klorin", "masuk"], ["Mercusuar", "mercusuar", "masuk"], ["Pantai Anyer", "pantai", "masuk"]]
## pindah cepat dari menu; kendaraan yang sedang dipakai ditinggal
func pergi(t: String, n: String) -> void:
	if pemain.urusan != "" or pemain.motor: pesan("Turun dari kendaraan dulu."); return
	if cerita.terikat(): pesan("Selesaikan dulu urusan yang ini."); return
	var a: Array = dunia.D.tempat[t].titik[n]; pemain.taruh(Vector3(a[0], a[1], a[2]), a[3]); yaw = a[3] - PI / 2; _diam_kamera = 0; pusat_kamera = pemain.global_position + Vector3(0, 1.5, 0); urus_parkir(Vector2(a[0], a[2]), 6); pesan(GEDUNG[t][2])
func _menu_cerita() -> void:
	panel.visible = false; _bunyi("klik")
	if cerita.terikat(): pesan("Selesaikan dulu urusan yang ini.")
	else: cerita.buka_menu()
var _tempat := ""
func _nama_tempat(q: Vector2) -> void:
	var n := _tempat; var u := -q.y   # u: ke utara
	if q.x < -5640.0: n = "Jalan Raya Anyer" if u > -2180.0 else "Pesisir Anyer"
	elif q.x < -3357.0: n = "Jalan Raya Anyer - Ciwandan"
	elif u > 1513.0: n = "Jalan Raya Merak"
	elif u > 1180.0 or (u > 620.0 and q.x > -880.0 + (1180.0 - u) * .75 - 60.0): n = "Jalan Raya Cilegon - Merak"
	elif q.x < -700.0 and u > 330.0: n = "Jalan Asia Raya - Kawasan Industri" if u > 760.0 else ("Jalan Eropa I - Kawasan Industri" if q.x < -2230.0 else "Kawasan Industri Kota Baja")
	elif q.x < -2560.0 and u > 60.0: n = "Jalan Australia I - Kawasan Industri"
	elif q.x < -640.0: n = "Jalan Brigjen Katamso"
	elif q.x < -70.0 and u < 95.0 - q.x * .19: n = "Jalan R. Suprapto"
	elif q.x < -20.0 and u > 110.0: n = "Jalan Jenderal Sudirman"
	elif q.x > 1690.0: n = "Jalan Ahmad Yani"
	elif q.x > 130.0: n = "Jalan Sultan Ageng Tirtayasa"
	for t in TUJUAN: if q.distance_to(Vector2(t[1], t[2])) < t[5]: n = t[4]
	for t in TEMPAT: if q.distance_to(Vector2(t[1], t[2])) < t[3]: n = t[0]
	for t in GEDUNG: if dunia.di_lahan(t, Vector3(q.x, 0, q.y), 1.0): n = GEDUNG[t][2]
	if n != _tempat and kontrol.waktu_pesan <= 0: _tempat = n; pesan(n, 2.6)
## seberapa di dalam ruangan: dari ada tidaknya plafon di atas kepala
var ruang := 0.0; var _beratap := false
func _suara() -> void:
	for n in ["kota", "malam", "mesin_motor", "mesin_mobil", "mesin_listrik", "mesin_diesel", "mesin_balap", "ban"]: var p := AudioStreamPlayer.new(); var w: AudioStreamWAV = load("res://aset/suara/%s.wav" % n).duplicate(); w.loop_mode = AudioStreamWAV.LOOP_FORWARD; w.loop_end = int(w.get_length() * w.mix_rate); p.stream = w; p.volume_db = -80; add_child(p); p.play(); S[n] = p
	for n in ["langkah0", "langkah1", "klakson", "klakson_besar", "telolet", "pintu", "benturan", "klik"]: var p := AudioStreamPlayer.new(); p.stream = load("res://aset/suara/%s.wav" % n); p.max_polyphony = 3; add_child(p); S[n] = p
func _bunyi(n: String, k := 1.0, t := 1.0) -> void: S[n].volume_db = linear_to_db(k); S[n].pitch_scale = t; S[n].play()
func pesan(t: String, l := 3.5) -> void: kontrol.pesan(t, l)
func geser_kamera(d: Vector2) -> void: yaw -= d.x * .0052; pitch = clampf(pitch - d.y * .0042, -1.15, .75); _diam_kamera = 0
func tekan(n: String) -> void:
	match n:
		"lompat": pemain.lompat()
		"naik":
			if dekat and pemain.urusan == "" and not pemain.udara:
				parkir.erase(dekat); _dipakai(dekat); pemain.naik(dekat); pesan(Kendaraan.SIFAT[dekat.jenis][0] + {"bus": "  -  tekan Tiin untuk telolet!", "forklift": "  -  garpunya bisa naik turun"}.get(dekat.jenis, "")); dekat = null; _bunyi("klik")
		"turun": if pemain.urusan != "": pass
		elif absf(pemain.laju) < 2.5: pemain.turun(); _bunyi("klik")
		elif true: pesan("Pelan dulu baru turun.")
		"klakson": var j: String = pemain.motor.jenis if pemain.motor else ""; _bunyi("telolet" if j == "bus" else "klakson_besar" if j in ["truk", "tronton"] else "klakson", .6, 1.18 if pemain.motor and pemain.motor.dua else 1.35 if j == "forklift" else 1.0)
		"atur": panel.visible = true; kontrol.bersih(); _bunyi("klik")
func _unhandled_key_input(e: InputEvent) -> void:
	if e.is_pressed() and not e.is_echo():
		if e.keycode == KEY_E: tekan("turun" if pemain.motor else "naik")
		elif e.keycode == KEY_SPACE: pemain.lompat()
		elif e.keycode == KEY_N: atur.malam = not atur.malam; terapkan()
func _notification(w: int) -> void:
	if w == NOTIFICATION_WM_GO_BACK_REQUEST and panel: if panel.visible: panel.visible = false
	else: panel.visible = true if w == NOTIFICATION_WM_GO_BACK_REQUEST and panel else (panel.visible if panel else false)
func _process(dt: float) -> void:
	if kontrol == null: return
	var p := pemain; var m := p.motor != null; var v := absf(p.laju); _diam_kamera += dt
	dunia.ikuti(p.global_position); ruang = move_toward(ruang, 1.0 if _beratap else 0.0, dt * 2.5)
	var tr := p.get_global_transform_interpolated().origin; RenderingServer.global_shader_parameter_set("orang_di", Vector4(tr.x, tr.y, tr.z, ruang * (.55 if gelap else .30)))   # posisi halus di antara langkah fisika
	if m and _diam_kamera > 1.1 and v > 2.0: yaw = lerp_angle(yaw, p.arah - PI / 2, 1 - exp(-dt * 2.6)); pitch = lerpf(pitch, -.13, 1 - exp(-dt * 1.5))
	elif not m and _diam_kamera > 2.2 and v > .8: yaw = lerp_angle(yaw, yaw + clampf(wrapf(p.hadap + PI - yaw, -PI, PI), -1.2, 1.2), (1 - exp(-dt * .55)) if absf(wrapf(p.hadap + PI - yaw, -PI, PI)) < 2.4 else 0.0)
	_yaw = lerp_angle(_yaw, yaw, 1 - exp(-dt * 24.0)); _pitch = lerpf(_pitch, pitch, 1 - exp(-dt * 24.0)); _ayun_k += v * dt; _guling = lerpf(_guling, (p.motor.miring.rotation.x * -.16 if m and p.motor.dua else 0.0), 1 - exp(-dt * 5.0))
	var mobil: bool = m and not p.motor.dua; var sf: Array = Kendaraan.SIFAT[p.motor.jenis] if m else []; var tinggi_: float = maxf(1.45, float(Kendaraan.TINGGI[p.motor.jenis]) * .80) if mobil else (1.45 if m else 1.52); var tj := tr + Vector3(0, tinggi_, 0); if pusat_kamera.distance_squared_to(tj) > 25.0: pusat_kamera = tj
	var kj := 1 - exp(-dt * (16.0 if m else 11.0)); pusat_kamera = Vector3(lerpf(pusat_kamera.x, tj.x, kj), lerpf(pusat_kamera.y, tj.y, 1 - exp(-dt * 9.0)), lerpf(pusat_kamera.z, tj.z, kj)); _jarak = lerpf(_jarak, float(sf[6]) + v * .05 if m else lerpf(3.5, 2.3, ruang), dt * 3); _fov = lerpf(_fov, 62.0 + minf(v, 26) * .75 if m else 62.0 + maxf(v - 2.5, 0) * 1.6, dt * 3); kamera.fov = _fov; var b := Basis.from_euler(Vector3(_pitch, _yaw, _guling)); var geser := b.x * (.0 if m else .38); var ke := pusat_kamera + geser + b.z * _jarak
	var q := PhysicsRayQueryParameters3D.create(pusat_kamera, ke, 2 | 32); var h := get_world_3d().direct_space_state.intersect_ray(q); if h: ke = pusat_kamera + (ke - pusat_kamera) * maxf(.18, (h.position.distance_to(pusat_kamera) - .25) / ke.distance_to(pusat_kamera))
	ke.y = maxf(ke.y, dunia.tinggi_di(ke.x, ke.z, ke.y) + .35)
	if p.guncang > .01: ke += Vector3(randf() - .5, randf() - .5, randf() - .5) * p.guncang * .25
	if not m and v > .4: ke += b.y * sin(_ayun_k * TAU / (.66 if v < 2.5 else 1.15)) * minf(v * .0055, .022) + b.x * sin(_ayun_k * PI / (.66 if v < 2.5 else 1.15)) * minf(v * .004, .016)
	kamera.global_transform = Transform3D(b, ke); penunjuk.visible = kontrol.visible; cerita.kamera_(dt)
	senter.visible = gelap and m
	if senter.visible: senter.global_position = tr + p.depan() * (.9 if not mobil else float(Kendaraan.PANJANG[p.motor.jenis]) + .1) + Vector3(0, .85, 0); senter.global_rotation = Vector3(-.10, p.arah - PI / 2, 0)
	var sm: String = "mesin_" + sf[7] if m else ""; var nyala: bool = m and not (mobil and p.urusan == "masuk" and p.waktu < 1.5) and p.urusan != "keluar"
	for n in ["mesin_motor", "mesin_mobil", "mesin_listrik", "mesin_diesel", "mesin_balap"]:
		var kuat := .0001
		if n == sm and nyala: kuat = {"mesin_motor": .32, "mesin_mobil": .26, "mesin_listrik": .02 + minf(v, 12) * .016, "mesin_diesel": .42, "mesin_balap": .34}[n] + (.4 if n != "mesin_listrik" else .06) * p.gas
		S[n].volume_db = linear_to_db(lerpf(db_to_linear(S[n].volume_db), kuat, minf(1, dt * 9)))
	if m:   # nada mesin ikut perpindahan gigi; listrik naik lurus tanpa gigi
		var lg := {"mesin_motor": 5.2, "mesin_mobil": 7.5, "mesin_diesel": 4.8, "mesin_balap": 9.5, "mesin_listrik": 999.0}[sm] as float; var maju := v / lg; var gigi := fposmod(maju, 1.0) if v > lg else maju; var nada: float = .55 + v * .085 if sm == "mesin_listrik" else .85 + gigi * .75 + v * (.032 if p.motor.dua else .014) + p.gas * .22; S[sm].pitch_scale = lerpf(S[sm].pitch_scale, nada, minf(1, dt * 8))
	S.ban.volume_db = linear_to_db(clampf(v / 60.0, 0.0001, .3) if m else .0001)
	kapan -= dt; if Engine.get_process_frames() % 3 == 0: urus_parkir(Vector2(p.global_position.x, p.global_position.z), 1)
	if kapan <= 0:
		kapan = .25; dekat = null; var pq := Vector2(p.global_position.x, p.global_position.z); _nama_tempat(pq); var qa := PhysicsRayQueryParameters3D.create(p.global_position + Vector3(0, 1.0, 0), p.global_position + Vector3(0, 24, 0), 32); qa.hit_back_faces = true; _beratap = not get_world_3d().direct_space_state.intersect_ray(qa).is_empty()
		if not m:
			var jd := 2.3
			for k in parkir:
				var j := k.global_position.distance_to(p.global_position)
				if not k.dua and j < 8.0: var l := k.global_transform.affine_inverse() * p.global_position; j = Vector2(maxf(absf(l.x) - Kendaraan.PANJANG[k.jenis], 0), maxf(absf(l.z) - Kendaraan.LEBAR[k.jenis], 0)).length() + .5   # jarak ke badan mobil, bukan ke tengahnya
				if j < jd: jd = j; dekat = k
		kontrol.info = "%d FPS   %d gambar   %dk segitiga" % [Engine.get_frames_per_second(), RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME) / 1000] if atur.info else ""
func _panel(lap: CanvasLayer) -> void:
	panel = PanelContainer.new(); var g := StyleBoxFlat.new(); g.bg_color = Color(.06, .08, .11, .95); g.set_corner_radius_all(18); g.set_content_margin_all(26); panel.add_theme_stylebox_override("panel", g); panel.set_anchors_and_offsets_preset(Control.PRESET_CENTER); panel.grow_horizontal = Control.GROW_DIRECTION_BOTH; panel.grow_vertical = Control.GROW_DIRECTION_BOTH; panel.visible = false; lap.add_child(panel); var v := VBoxContainer.new(); v.custom_minimum_size.x = 640; v.add_theme_constant_override("separation", 13); panel.add_child(v)
	var lb := func(t: String, u: int, w: Color): var l := Label.new(); l.text = t; l.add_theme_font_size_override("font_size", u); l.add_theme_color_override("font_color", w); l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; v.add_child(l)
	var gaya := func(w: Color): var s := StyleBoxFlat.new(); s.bg_color = w; s.set_corner_radius_all(12); s.content_margin_left = 18; s.content_margin_right = 18; s.content_margin_top = 11; s.content_margin_bottom = 11; return s
	var baris := func(judul: String, pilihan: Array, kunci: String, nilai: Array):
		var h := HBoxContainer.new(); h.add_theme_constant_override("separation", 10); v.add_child(h); var l := Label.new(); l.text = judul; l.custom_minimum_size.x = 170; l.add_theme_font_size_override("font_size", 21); h.add_child(l); var T := []
		var segar := func(): for i in T.size(): var on: bool = atur[kunci] == nilai[i]; T[i].add_theme_stylebox_override("normal", gaya.call(Kontrol.AKSEN if on else Color(.17, .21, .27))); T[i].add_theme_color_override("font_color", Color(.1, .07, .02) if on else Color.WHITE)
		for i in pilihan.size(): var b := Button.new(); b.text = pilihan[i]; b.add_theme_font_size_override("font_size", 20); b.size_flags_horizontal = Control.SIZE_EXPAND_FILL; b.focus_mode = Control.FOCUS_NONE; b.add_theme_stylebox_override("hover", gaya.call(Color(.25, .30, .38))); b.add_theme_stylebox_override("pressed", gaya.call(Color(.4, .34, .2))); T.append(b); h.add_child(b); b.pressed.connect(func(): atur[kunci] = nilai[i]; terapkan(); segar.call(); _bunyi("klik"))
		segar.call()
	lb.call("Kota Baja  0.10.2 - Bab 1", 27, Color.WHITE); baris.call("Suasana", ["Siang cerah", "Malam habis hujan"], "malam", [false, true]); baris.call("Grafik", ["Ringan", "Sedang", "Tinggi"], "mutu", [0, 1, 2]); baris.call("Kehalusan", ["Hemat baterai", "Paling halus"], "halus", [false, true]); baris.call("Suara", ["Nyala", "Mati"], "suara", [true, false]); baris.call("Angka FPS", ["Tampil", "Sembunyi"], "info", [true, false])
	var pg := HBoxContainer.new(); var pl := Label.new(); pl.text = "Pergi ke"; pl.custom_minimum_size.x = 96; pl.add_theme_font_size_override("font_size", 21); pg.add_child(pl); v.add_child(pg); var ph := GridContainer.new(); ph.columns = 6; ph.size_flags_horizontal = Control.SIZE_EXPAND_FILL; ph.add_theme_constant_override("h_separation", 8); ph.add_theme_constant_override("v_separation", 8); pg.add_child(ph)
	for x in PERGI: var b := Button.new(); b.text = x[0]; b.focus_mode = Control.FOCUS_NONE; b.size_flags_horizontal = Control.SIZE_EXPAND_FILL; b.add_theme_font_size_override("font_size", 18); b.add_theme_stylebox_override("normal", gaya.call(Color(.12, .30, .42))); b.add_theme_stylebox_override("hover", gaya.call(Color(.16, .38, .52))); b.pressed.connect(func(): panel.visible = false; _bunyi("klik"); pergi(x[1], x[2])); ph.add_child(b)
	var hc := HBoxContainer.new(); hc.add_theme_constant_override("separation", 10); v.add_child(hc); var lc := Label.new(); lc.text = "Cerita"; lc.custom_minimum_size.x = 170; lc.add_theme_font_size_override("font_size", 21); hc.add_child(lc)
	var bc := Dialog.tombol("Buka menu cerita", 20, Color(.12, .30, .42)); bc.size_flags_horizontal = Control.SIZE_EXPAND_FILL; hc.add_child(bc); bc.pressed.connect(_menu_cerita)
	lb.call("Bentuk jalan dan bangunan: © kontributor OpenStreetMap (ODbL), Overture Maps, Google Open Buildings (CC BY 4.0), Microsoft Buildings (ODbL). Tekstur dan langit: Poly Haven (CC0). Gerakan duduk di bangku: Quaternius (CC0). Tubuh: MakeHuman (CC0). Nama toko, sekolah, dan perusahaan di game ini karangan.", 14, Color(.72, .77, .83)); var t := Button.new(); t.text = "Lanjut main"; t.focus_mode = Control.FOCUS_NONE; t.add_theme_font_size_override("font_size", 22); t.add_theme_stylebox_override("normal", gaya.call(Color(.13, .42, .30))); t.add_theme_stylebox_override("hover", gaya.call(Color(.15, .48, .34))); t.pressed.connect(func(): panel.visible = false; _bunyi("klik")); v.add_child(t)
