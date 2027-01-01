extends Node3D
## Kota Baja: dari Fakultas Teknik Untiba, Landmark, Masjid Agung, sampai Baja Center Mall.
var cerita: Cerita; var kisah: Kisah; var penunjuk: Control; var nasib: Nasib; var peta: PetaBesar; var angkutan: Angkutan; var hukum: Hukum; var tabrakan: Tabrakan; var kelahi: Kelahi; var bengkel: Bengkel; var tarikan: Tarikan; var takdir: Takdir; var niaga: Niaga; var gaya: Gaya; var radio: Radio; var kerja: Kerja; var sampingan: Sampingan; var cuaca: Cuaca; var laut: Laut; var lindung: Lindung; var heli: Heli; var geng: Geng; var hemat: Hemat; var bensin: Bensin; var tanda = null; var nama_tanda := ""; var lintas_tanda := PackedVector2Array(); var aksi := []; var rebut = null; var tirai: ColorRect; var pilih_: Control = null; var _lap: CanvasLayer
const VERSI := "0.19.0"
var dunia: Dunia; var pemain: Pemain; var lalu: LaluLintas; var pejalan: Pejalan; var penghuni: Penghuni; var kontrol: Kontrol; var kamera: Camera3D; var env: Environment; var langit: ShaderMaterial; var surya: DirectionalLight3D; var senter: SpotLight3D
var yaw := 0.0; var pitch := -.16; var _diam_kamera := 9.0; var gelap := false; var mutu := 1; var dekat: Kendaraan = null; var parkir: Array[Kendaraan] = []; var atur := {"malam": false, "mutu": 1, "oto": true, "info": true, "suara": true, "halus": false}; var S := {}; var panel: PanelContainer; var _jarak := 4.2; var _fov := 62.0; var kapan := 0.0; var pusat_kamera := Vector3.ZERO
var _yaw := 0.0; var _pitch := -.16; var _guling := 0.0; var _ayun_k := 0.0
const BERKAS := "user://atur.json"
func _ready() -> void:
	if OS.has_environment("DIAM"): RenderingServer.render_loop_enabled = false   # uji yang hanya menggambar saat memotret
	var lap := CanvasLayer.new(); lap.layer = 5; add_child(lap); _lap = lap; var muat := ColorRect.new(); muat.color = Color(.05, .06, .08); muat.set_anchors_preset(Control.PRESET_FULL_RECT); lap.add_child(muat); var jd := Label.new(); jd.text = "TKP: KOTA BAJA\n\nMenyiapkan kota..."; jd.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; jd.vertical_alignment = VERTICAL_ALIGNMENT_CENTER; jd.set_anchors_preset(Control.PRESET_FULL_RECT); jd.add_theme_font_size_override("font_size", 30); muat.add_child(jd)
	for i in 3: await get_tree().process_frame
	_baca(); _suasana(); dunia = Dunia.new(); add_child(dunia); dunia.mutu = clampi(int(atur.mutu), -1, 2); await get_tree().process_frame; var awal: Array = _awal(); dunia.siapkan(Vector2(awal[0].x, awal[0].z), 420.0); await get_tree().process_frame
	pemain = Pemain.new(); add_child(pemain); pemain.siap(dunia, self); pemain.selesai_turun.connect(func(m): m.set_meta("bekas", true); if m not in parkir: parkir.append(m)); pemain.pintu_bunyi.connect(func(k): if pemain.motor and pemain.motor.pintu: _bunyi("pintu", .25 + .5 * k, 1.5 - .5 * k)); kamera = Camera3D.new(); kamera.near = .12; kamera.far = 900; add_child(kamera); kamera.current = true; kamera.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF; senter = SpotLight3D.new(); senter.spot_range = 30; senter.spot_angle = 34; senter.light_energy = 5; senter.light_color = Color(1, .94, .82); senter.visible = false; senter.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF; add_child(senter)
	_parkir(); await get_tree().process_frame; lalu = LaluLintas.new(); add_child(lalu); lalu.siap(dunia, self); await get_tree().process_frame; pejalan = Pejalan.new(); add_child(pejalan); pejalan.siap(dunia, self); penghuni = Penghuni.new(); add_child(penghuni); penghuni.siap(dunia, self); var hd := Hidup.new(); add_child(hd); hd.siap(dunia, self); _suara()
	kontrol = Kontrol.new(); kontrol.utama = self; lap.add_child(kontrol); lap.move_child(kontrol, 0); var tj: Control = load("res://skrip/penunjuk.gd").new(); tj.k = kontrol; tj.mouse_filter = Control.MOUSE_FILTER_IGNORE; lap.add_child(tj); lap.move_child(tj, 1); penunjuk = tj; nasib = Nasib.new(); nasib.siap(self); cuaca = Cuaca.new(); add_child(cuaca); cuaca.siap(self); cerita = Cerita.new(); add_child(cerita); cerita.siap(self, lap); kisah = Kisah.new(); add_child(kisah); angkutan = Angkutan.new(); add_child(angkutan); angkutan.siap(self); tabrakan = Tabrakan.new(); add_child(tabrakan); tabrakan.siap(self); hukum = Hukum.new(); add_child(hukum); hukum.siap(self); radio = Radio.new(); add_child(radio); radio.siap(self); bengkel = Bengkel.new(); add_child(bengkel); bengkel.siap(self); niaga = Niaga.new(); add_child(niaga); niaga.siap(self); bensin = Bensin.new(); add_child(bensin); bensin.siap(self); lindung = Lindung.new(); add_child(lindung); lindung.siap(self); heli = Heli.new(); add_child(heli); heli.siap(self); hemat = Hemat.new(); add_child(hemat); hemat.siap(self); laut = Laut.new(); add_child(laut); laut.siap(self); gaya = Gaya.new(); add_child(gaya); gaya.siap(self); takdir = Takdir.new(); add_child(takdir); takdir.siap(self); tarikan = Tarikan.new(); add_child(tarikan); tarikan.siap(self, lap); sampingan = Sampingan.new(); add_child(sampingan); sampingan.siap(self, lap); kerja = Kerja.new(); add_child(kerja); kerja.siap(self, sampingan); kelahi = Kelahi.new(); add_child(kelahi); kelahi.siap(self); geng = Geng.new(); add_child(geng); geng.siap(self); kisah.siap(self); kontrol.susun(); peta = PetaBesar.new(); lap.add_child(peta); peta.siap(self); add_child(nasib); tirai = ColorRect.new(); tirai.color = Color(0, 0, 0, 0); tirai.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); tirai.mouse_filter = Control.MOUSE_FILTER_IGNORE; lap.add_child(tirai); _panel(lap); lap.move_child(muat, -1); pemain.menabrak.connect(func(k): _bunyi("benturan", clampf(k / 12.0, .2, 1))); pemain.langkah.connect(func(): _bunyi("langkah%d" % (randi() % 2), .35, randf_range(.9, 1.12))); pemain.ganti_mode.connect(func(): kontrol.bersih(); kontrol.susun())
	pemain.taruh(awal[0], awal[1]); yaw = awal[1] - PI / 2; _yaw = yaw; terapkan(); pusat_kamera = pemain.global_position + Vector3(0, 1.5, 0); get_tree().create_timer(.2, true, true).timeout.connect(muat.queue_free); pass
	if OS.get_cmdline_user_args().is_empty(): cerita.buka_menu()
	if OS.get_cmdline_user_args().size(): var u: Node = load("res://uji/uji.gd").new(); u.utama = self; add_child(u)
func _awal() -> Array:   # bangun di kamar sendiri
	var u := OS.get_cmdline_user_args(); if u.size() and not "rumah" in u: return [Vector3(-2, 0, -45), atan2(-(dunia.pusat.y + 45.0), dunia.pusat.x + 2.0)]   # titik uji lama: plaza Landmark
	var t: Array = dunia.D.tempat.rumah.titik.bangun; return [Vector3(t[0], t[1], t[2]), t[3]]
func _baca() -> void:
	if FileAccess.file_exists(BERKAS):
		var d = JSON.parse_string(FileAccess.get_file_as_string(BERKAS))
		if d is Dictionary: atur.merge(d, true)
	atur.mutu = clampi(int(atur.mutu), -1, 2)
func _simpan() -> void: var f := FileAccess.open(BERKAS, FileAccess.WRITE); if f: f.store_string(JSON.stringify(atur))
func _suasana() -> void:
	env = Environment.new(); var s := Sky.new(); langit = ShaderMaterial.new(); langit.shader = load("res://aset/shader/langit.gdshader"); langit.set_shader_parameter("pano", load("res://aset/langit_siang.png")); s.sky_material = langit; s.radiance_size = Sky.RADIANCE_SIZE_128; s.process_mode = Sky.PROCESS_MODE_INCREMENTAL if OS.get_cmdline_user_args().is_empty() else Sky.PROCESS_MODE_QUALITY; env.background_mode = Environment.BG_SKY; env.sky = s; env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY; env.reflected_light_source = Environment.REFLECTION_SOURCE_SKY; env.tonemap_mode = Environment.TONE_MAPPER_ACES; env.fog_enabled = true; env.fog_sky_affect = 0.0; var w := WorldEnvironment.new(); w.environment = env; add_child(w)
	surya = DirectionalLight3D.new(); surya.rotation_degrees = Vector3(-46, 128, 0); surya.shadow_bias = .09; surya.shadow_normal_bias = 2.6; surya.shadow_blur = 1.2; add_child(surya)
## cahaya mengikuti jam: g = 0 siang, 1 malam. Langit hanya diperbarui kalau berubah cukup banyak supaya ringan
var _g := -1.0
func suasana_(g: float, jam: float) -> void:
	var k := 1.0 - g; var t := 53.0 * sin((jam - 6.0) / 12.0 * PI); var siang := g < .92; var rendah := 1.0 - smoothstep(6.0, 30.0, t); var lama := gelap; gelap = g > .4
	surya.rotation_degrees = Vector3(-maxf(t, 9.0), 128.0 + (jam - 10.0) * 14.0, 0) if siang else Vector3(-46, 128, 0); surya.light_color = Color(1, .955, .87).lerp(Color(1, .62, .34), rendah) if siang else Color(.55, .65, .95); surya.light_energy = maxf(.10, 2.1 * k * lerpf(1.0, .55, rendah)); surya.shadow_enabled = g < .8 and mutu > 0
	env.ambient_light_energy = lerpf(1.0, 1.7, g); env.tonemap_exposure = lerpf(.92, 1.15, g); env.tonemap_white = lerpf(5.0, 4.0, g); env.fog_light_color = Color(.66, .75, .84).lerp(Color(.80, .56, .42), rendah * k).lerp(Color(.055, .040, .035), g); env.fog_density = lerpf(.0013, .0022, g) * (1.9 if mutu < 0 else 1.0); env.glow_enabled = gelap and mutu == 2
	var aw: float = cuaca.awan if cuaca else 0.0; var hj: float = cuaca.hujan if cuaca else 0.0; surya.light_energy *= lerpf(1.0, .16, smoothstep(.25, 1.0, aw)); surya.light_color = surya.light_color.lerp(Color(.80, .87, .95) if siang else surya.light_color, aw); surya.shadow_opacity = 1.0 - .75 * smoothstep(.5, 1.0, aw)
	env.fog_light_color = env.fog_light_color.lerp(Color(.40, .445, .49).lerp(Color(.050, .040, .037), g), aw); env.fog_density = lerpf(env.fog_density, .0062, hj * .9) + aw * .0006
	if RenderingServer.get_current_rendering_method() == "gl_compatibility":   # mode cadangan HP lawas: hitungan cahayanya beda
		surya.light_energy = lerpf(1.05, .35, g); env.ambient_light_energy = lerpf(1.5, 5.0, g); env.tonemap_mode = Environment.TONE_MAPPER_LINEAR; env.tonemap_exposure = lerpf(.9, 1.5, g)
	if absf(g - _g) > .03 or _g < 0 or (g != _g and (g == 0 or g == 1)):
		_g = g; RenderingServer.global_shader_parameter_set("malam", g); langit.set_shader_parameter("malam_ini", g); langit.set_shader_parameter("senja", 4.0 * g * k)
	if lama != gelap or dunia.malam != gelap: dunia.atur(mutu, gelap)
	for n in ["kota", "malam"]: if S.has(n): S[n].volume_db = linear_to_db(maxf(.0001, lerpf(.5, .18, g) if n == "kota" else .5 * g))
func terapkan() -> void:
	var hz := DisplayServer.screen_get_refresh_rate(); hz = hz if hz > 40 else 60.0; Engine.max_fps = roundi(hz if atur.halus else hz / maxf(1, roundf(hz / 66.0)))   # kelipatan layar supaya tidak tersendat
	mutu = maxi(-1, int(atur.mutu) - (hemat.turun() if hemat and atur.oto else 0)); if nasib and nasib.beku: gelap = atur.malam; nasib.jam = 21.0 if gelap else 10.0
	surya.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS if mutu == 2 else DirectionalLight3D.SHADOW_ORTHOGONAL; surya.directional_shadow_max_distance = 85.0 if mutu == 2 else 42.0
	env.ambient_light_sky_contribution = 1.0; env.fog_aerial_perspective = 0.0; env.glow_intensity = .5; env.glow_bloom = .05; _g = -1.0; suasana_(Nasib.gelap_di(nasib.jam), nasib.jam)
	var vp := get_viewport(); ketajaman(); vp.msaa_3d = Viewport.MSAA_DISABLED if mutu <= 0 else Viewport.MSAA_2X; vp.mesh_lod_threshold = [3.0, 1.8, 1.0, 5.0][mutu]   # nilai terakhir untuk tingkat -1 (Irit)
	kamera.far = [520.0, 720.0, 950.0, 400.0][mutu]; dunia.atur(mutu, gelap); penghuni.atur([10, 16, 22, 6][mutu]); lalu.atur([16, 26, 34, 10][mutu]); pejalan.atur([8, 15, 20, 5][mutu]); if cuaca: cuaca.atur(mutu)
	_simpan()
	AudioServer.set_bus_mute(0, not atur.suara)
func _ubah_atur(n: String) -> void:
	if n in ["mutu", "oto"]: hemat.ulang()
	terapkan()
func ketajaman() -> void: get_viewport().scaling_3d_scale = [.50, .66, .85, .42][mutu] * (hemat.skala() if hemat and atur.oto else 1.0) if OS.has_feature("mobile") else 1.0
## tempat parkir tersebar sepanjang jalan; kendaraannya baru dibuat saat pemain dekat dan dilepas saat jauh
const DEKAT := 125.0; const JAUH := 165.0
var slot: Array = []; var _acak_p := RandomNumberGenerator.new(); var _giliran := 0
func _parkir() -> void:
	var a := _acak_p; a.seed = 9; Kendaraan.muat(); var letak: Array = dunia.D.parkir.filter(func(v): return Bensin.SPBU.values().all(func(s): return Vector2(s[0], s[1]).distance_squared_to(Vector2(v[0], -v[1])) > 121.0)); letak.append([6.5, 40.5, 2.4, "sport"]); letak.append([4.6, 41.4, 2.4, "matic"]); letak.append([2.7, 42.2, 2.4, "listrik"]); letak.append([.9, 43.0, 2.4, "bebek"])
	for p in letak: if p[3] in ["mpv", "hatch"]: p[3] = ["mpv", "hatch", "sedan", "pikap", "mpv", "taksi", "hatch", "balap", "safari", "cargo", "bullet"][a.randi() % 11]
	var baris := Vector2(17, -50); var arah_b := Vector2(-24.5, -17.5).normalized(); var hadap := Vector2(arah_b.y, -arah_b.x); var maju := 0.0   # deretan kendaraan di plaza, moncong sejajar menghadap jalan
	for j in ["balap", "bullet", "safari", "cargo", "sedan", "pikap", "taksi", "angkot", "truk", "forklift", "bus", "tronton"]: var l: float = Kendaraan.LEBAR[j]; maju += l; var c := baris + arah_b * maju - hadap * float(Kendaraan.PANJANG[j]); letak.append([c.x, -c.y, atan2(-hadap.y, hadap.x), j]); maju += l + 1.75
	for p in letak: slot.append({"p": Vector2(p[0], -p[1]), "a": p[2], "j": p[3], "w": Kendaraan.warna_acak(p[3], a), "w2": Kendaraan.warna_dua_acak(p[3], a), "h": p[4] if p.size() > 4 else -9.0, "k": null, "habis": false})
	urus_parkir(Vector2(_awal()[0].x, _awal()[0].z), 9999)
func urus_parkir(q: Vector2, banyak: int) -> void:
	var buat := 0; var n := slot.size()
	for u in n:   # bergiliran supaya tidak menumpuk di satu langkah
		var i := (_giliran + u) % n; var s: Dictionary = slot[i]; if s.habis or (s.k == null and q.distance_squared_to(s.p) > DEKAT * DEKAT): continue
		var j: float = q.distance_squared_to(s.p)
		if s.k == null and j < DEKAT * DEKAT:
			if buat >= banyak: _giliran = i; return
			buat += 1; var k := Kendaraan.buat(s.j, dunia.gabung, s.w); add_child(k); k.position = Vector3(s.p.x, maxf(dunia.tinggi(s.p.x, s.p.y), s.h), s.p.y); k.rotation.y = s.a; k.warna_dua(s.w2); parkir.append(k); s.k = k; if dunia.di_lahan("rumah", k.position, 4.0): k.set_meta("milik", true); if bengkel and bengkel.ada_rumah(): parkir.erase(k); k.queue_free(); s.k = null; s.habis = true; continue
			for m in k.find_children("*", "MeshInstance3D", true, false): m.visibility_range_end = 135.0
			k.keras(true)   # motor parkir hanya menahan mobil, bukan orang
			if k.dua: k.miring.rotation.x = -.12
		elif s.k != null and j > JAUH * JAUH: parkir.erase(s.k); if dekat == s.k: dekat = null
		if s.k != null and j > JAUH * JAUH: s.k.queue_free(); s.k = null
	var bebas := parkir.filter(func(k): return k.has_meta("bekas") and not k.has_meta("cerita") and not k.has_meta("garasi"))   # bekas dipakai pemain: simpan 12 terakhir saja
	if bebas.size() > 12 and bebas[0].global_position.distance_to(pemain.global_position) > JAUH: parkir.erase(bebas[0]); bebas[0].queue_free()
func _dipakai(k: Kendaraan) -> void:
	k.set_meta("bekas", true)
	for s in slot: if s.k == k: s.k = null; s.habis = true
## nama tempat muncul saat memasuki daerahnya, dan jadi penanda di peta mini: [huruf, x, z, warna, nama, jarak]
const TUJUAN := [["L", 52.3, -45.2, Color(.85, .52, .06), "Bundaran Landmark", 60.0], ["M", 1066.3, 616.1, Color(.05, .45, .26), "Masjid Agung Nurul Ikhlas", 46.0]]
const TEMPAT := [["Jembatan penyeberangan", 215.0, 59.0, 26.0], ["Taman Nurul Ikhlas", 1160.0, 646.0, 40.0], ["Simpang Jalan Pangeran Antasari", 656.0, 360.0, 34.0], ["Simpang Jalan Sastradikarta", 806.0, 443.0, 34.0]]
const GEDUNG := {"rumah": ["R", Color(.80, .28, .16), "Rumah"], "toko": ["T", Color(.10, .42, .30), "Toko Bu Rohmah"], "posko": ["P", Color(.70, .06, .08), "Posko Bang Jagad"], "bengkel": ["B", Color(.88, .40, .06), "Bengkel Cak Mono"], "polsek": ["PP", Color(.12, .20, .42), "Pos Polisi Bundaran"], "tk": ["TK", Color(.90, .45, .10), "TK Melati Ceria"], "sd": ["SD", Color(.72, .10, .08), "SDN Kota Baja 2"], "smp": ["SMP", Color(.10, .20, .55), "SMPN Kota Baja 1"], "sma": ["SMA", Color(.36, .40, .46), "SMAN Kota Baja 1"], "untirta": ["FT", Color(.52, .06, .08), "Fakultas Teknik Untiba"], "mall": ["BCM", Color(.55, .20, .62), "Baja Center Mall"], "baja": ["LBN", Color(.86, .36, .05), "PT Lava Baja Nusantara"], "fabrikasi": ["LAS", Color(.10, .30, .62), "PT Tekun Karya Fabrikasi"], "kemasan": ["PSM", Color(.10, .48, .24), "PT Pangan Selat Makmur"], "pembangkit": ["PLTU", Color(.62, .12, .08), "PLTU Lentera Kawasan"], "st_cilegon": ["KA", Color(.16, .20, .42), "Stasiun Kota Baja"], "st_krenceng": ["KA", Color(.16, .20, .42), "Stasiun Krenceng"], "st_merak": ["KA", Color(.16, .20, .42), "Stasiun Merak"], "terminal": ["BUS", Color(.10, .36, .62), "Terminal Terpadu Merak"], "sosoro": ["SM", Color(.90, .44, .06), "Soroso Mall"], "pelabuhan": ["PM", Color(.05, .42, .50), "Pelabuhan Merak"], "etilena": ["ENK", Color(.05, .36, .50), "PT Etilena Nusa Karang"], "klorin": ["SKS", Color(.16, .46, .20), "PT Soda Klorin Selat"], "mercusuar": ["MS", Color(.05, .28, .44), "Mercusuar Anyer"], "pantai": ["PA", Color(.80, .50, .10), "Pantai Karang Senja"]}
## pindah tempat di balik layar gelap (angkutan sampai, tidur, pingsan)
func pindah(P: Vector3, h: float) -> void: pemain.taruh(P, h); yaw = h - PI / 2; _yaw = yaw; pitch = -.16; _diam_kamera = 0; pusat_kamera = pemain.global_position + Vector3(0, 1.5, 0); urus_parkir(Vector2(P.x, P.z), 6)
func gelapkan() -> void: tirai.mouse_filter = Control.MOUSE_FILTER_STOP; kontrol.bersih(); var t := create_tween(); t.tween_property(tirai, "color:a", 1.0, .28); await t.finished
func terangkan() -> void: await get_tree().create_timer(.15).timeout; tirai.mouse_filter = Control.MOUSE_FILTER_IGNORE; var t := create_tween(); t.tween_property(tirai, "color:a", 0.0, .35); await t.finished
func berhenti() -> bool: return panel == null or panel.visible or peta.visible or pilih_ != null or cerita.kunci()
func sibuk_tegur() -> bool: return cerita.kunci() or pemain.urusan != "" or pemain.udara or tirai.color.a > .01 or berhenti()
func sibuk() -> bool: return cerita.kunci() or pemain.urusan != "" or pemain.udara or angkutan._sibuk or tirai.color.a > .01 or hukum.bintang > 0
func tandai(P, n: String) -> void: tanda = P; nama_tanda = n; _hitung_tanda()
func _urus_tanda() -> void:
	if tanda == null or cerita.kunci(): return
	if Vector2(pemain.global_position.x - tanda.x, pemain.global_position.z - tanda.z).length() < 12.0:
		if tarikan.fase == "" and sampingan.jenis == "": pesan("Sampai: " + nama_tanda)
		tandai(null, "")
	elif Engine.get_process_frames() % 4 == 0: _hitung_tanda()
func _hitung_tanda() -> void: lintas_tanda = cerita.jalur_ke(Vector2(pemain.global_position.x, pemain.global_position.z), Vector2(tanda.x, tanda.z)) if tanda != null else PackedVector2Array()
## kotak pilihan di tengah layar: opsi = [[tulisan, Callable], ...]
func pilihan(judul: String, isi: String, opsi: Array) -> void:
	if pilih_: pilih_.queue_free()
	kontrol.bersih(); kontrol.visible = false; pilih_ = ColorRect.new(); (pilih_ as ColorRect).color = Color(.01, .015, .025, .55); pilih_.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); _lap.add_child(pilih_); _lap.move_child(tirai, -1); var c := CenterContainer.new(); c.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT); c.mouse_filter = Control.MOUSE_FILTER_IGNORE; pilih_.add_child(c); var k := PanelContainer.new(); k.add_theme_stylebox_override("panel", Dialog.gaya(Color(.035, .045, .065, .96), 18, 22)); c.add_child(k); var v := VBoxContainer.new(); v.custom_minimum_size.x = 620; v.add_theme_constant_override("separation", 10); k.add_child(v)
	for x in [[Gaya.sapa(judul), 27, Kontrol.AKSEN], [Gaya.sapa(isi), 20, Color(.86, .90, .94)]]: if x[0] != "": var l := Label.new(); l.text = x[0]; l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; l.add_theme_font_size_override("font_size", x[1]); l.add_theme_color_override("font_color", x[2]); v.add_child(l)
	for o in opsi: var b := Dialog.tombol(Gaya.sapa(o[0], true), 22); v.add_child(b); b.pressed.connect(func(): tutup_pilihan(); _bunyi("klik"); o[1].call())
func tutup_pilihan() -> void: if pilih_: pilih_.queue_free(); pilih_ = null; kontrol.visible = true; kontrol.bersih()
## tidur, makan, pingsan
func di_titik(t: String, n: String, r: float) -> bool: var a: Array = dunia.D.tempat[t].titik[n]; return pemain.global_position.distance_to(Vector3(a[0], a[1], a[2])) < r
func tidur(di = null) -> void:   # di: [titik, arah] kalau bukan di rumah sendiri
	if tarikan.fase not in ["", "tawar"]: pesan("Antar dulu ordernya."); return
	if sampingan.jenis != "": pesan("Beresin dulu urusan di jalan."); return
	if cerita.terikat(): pesan("Selesaikan dulu urusan yang ini."); return
	if hukum.bintang > 0: pesan("Mana bisa tidur, polisi masih mencari."); return
	if not nasib.boleh_tidur(): pesan("Belum ngantuk. Badanmu masih segar."); return
	var n: float = nasib.lama_tidur(); await gelapkan(); nasib.maju(n, "tidur"); hukum.dikenal = false; var t: Array = dunia.D.tempat.rumah.titik.bangun; pindah(Vector3(t[0], t[1], t[2]) if di == null else di[0], t[3] if di == null else di[1]); cerita.simpan_bebas(); pesan("Tidur %d jam. Bangun %s jam %s. Permainan tersimpan." % [roundi(n), nasib.nama_hari(), nasib.teks_jam()], 6); await terangkan()
func makan_rumah() -> void:
	if nasib.total() - nasib.makan_ibu < 5.0: pesan("Baru saja makan. Nanti lagi."); return
	nasib.makan_ibu = nasib.total(); nasib.kenyang = minf(100, nasib.kenyang + 55); nasib.sehat = minf(100, nasib.sehat + 4); _bunyi("klik"); pesan("Masakan Ibu. Kenyang, gratis pula.", 4)
func jajan() -> void: pilihan("Gerobak pinggir jalan", "Uangmu %s" % Layan.rp(int(cerita.V.uang)), [["Bakso   Rp15.000", nasib.makan.bind(15000, 48.0, "bakso")], ["Nasi goreng   Rp13.000", nasib.makan.bind(13000, 42.0, "nasi goreng")], ["Gorengan dan es teh   Rp6.000", nasib.makan.bind(6000, 18.0, "gorengan")]] + _jualan_hujan() + [["Tidak jadi", func(): pass]])
## pedagang pinggir jalan juga menjual payung dan jas hujan
func _jualan_hujan() -> Array:
	var L := []; for z in [["payung", "Payung", 25000], ["jas", "Jas hujan motor", 40000]]: if cerita.V[z[0]] <= 0: L.append(["%s   %s" % [z[1], Layan.rp(z[2])], beli_hujan.bind(z)])
	return L
func beli_hujan(z: Array) -> void: if niaga.bayar(z[2]): cerita.ubah(z[0], 1); _bunyi("klik"); pesan("%s dipakai sendiri kalau hujan." % z[1], 4)
func pingsan(t: String) -> void:
	if nasib.pingsan_ or cerita.terikat() or hukum._sidang: return
	if hukum.aktif and hukum.bintang > 1 and hukum.U.size() and nasib.sehat <= 0: hukum.tertangkap(); return   # roboh waktu dikejar: polisinya yang membawa
	nasib.pingsan_ = true; await gelapkan(); tarikan.batal("Order batal."); takdir.tambah("pingsan"); if angkutan.di_atas(): angkutan._lepas(pemain.global_position, pemain.arah)
	var b := int(cerita.V.uang * .12 / 500.0) * 500; var a: Array = dunia.D.tempat.rumah.titik.bangun; cerita._taruh(Vector3(a[0], a[1], a[2]), a[3]); hukum.bersihkan(); if b > 0: cerita.bayar(b)
	nasib.maju(6.0, "tidur"); nasib.sehat = maxf(nasib.sehat, 45); nasib.kenyang = maxf(nasib.kenyang, 35); nasib.pingsan_ = false; pesan(t + (" Biaya berobat %s." % Layan.rp(b) if b > 0 else ""), 8); await terangkan()
## menyimpan permainan hanya di tempat tertentu: rumah, masjid, bengkel, stasiun, dan pantai. Misi yang selesai tersimpan sendiri
const TITIK_SIMPAN := [["rumah", "bangun", "Rumah"], ["", Vector2(1101.0, 640.0), "Masjid Agung Nurul Ikhlas"], ["bengkel", "mono", "Bengkel Cak Mono"], ["st_cilegon", "loket", "Stasiun Kota Baja"], ["st_krenceng", "loket", "Stasiun Krenceng"], ["st_merak", "loket", "Stasiun Merak"], ["pantai", "masuk", "Pantai Karang Senja"]]
var pilar_: MeshInstance3D; var aksi2 := []
func titik_simpan(s: Array) -> Vector2:
	if s[1] is Vector2: return s[1]
	var a: Array = dunia.D.tempat[s[0]].titik[s[1]]; return Vector2(a[0], a[2])
func simpan_di(n: String) -> void:
	if hukum.bintang > 0: pesan("Tidak bisa menyimpan selagi dikejar polisi."); return
	if cerita.terikat(): pesan("Selesaikan dulu urusan yang ini."); return
	cerita.simpan_bebas(); _bunyi("klik"); pesan("Permainan tersimpan di %s. %s jam %s." % [n, nasib.nama_hari(), nasib.teks_jam()], 5)
func _cari_simpan(q: Vector2) -> void:
	aksi2 = []; var d := 60.0; var z := []
	for s in TITIK_SIMPAN: var j := titik_simpan(s).distance_to(q); if j < d: d = j; z = s
	if pilar_ == null: pilar_ = cerita.pilar.duplicate(); var w := ShaderMaterial.new(); w.shader = (cerita.pilar.mesh.material as ShaderMaterial).shader; w.set_shader_parameter("w", Color(.12, .95, .50)); pilar_.material_override = w; pilar_.scale = Vector3(.55, .8, .55); add_child(pilar_)
	pilar_.visible = z.size() > 0 and not cerita.kunci(); if z.is_empty(): return
	var t := titik_simpan(z); pilar_.global_position = Vector3(t.x, dunia.tinggi_di(t.x, t.y, pemain.y + .4) + .85, t.y); if d < 2.2 and pemain.motor == null and pemain.urusan == "" and not pemain.udara and not angkutan._sibuk and not cerita.kunci(): aksi2 = ["Simpan", simpan_di.bind(z[2])]
const LEMARI := Vector2(1114.05, 554.35)   # depan lemari di kamar
func _cari_aksi() -> void:   # tombol yang tergantung tempat
	aksi = geng.aksi(); if aksi.size(): return
	if laut.di: aksi = laut.aksi_perahu(); return
	aksi = []; if pemain.motor == null and pemain.urusan == "" and not cerita.kunci() and not cerita.terikat(): aksi = laut.aksi(); if aksi.size() or pemain.berenang: return
	if pemain.urusan == "" and not pemain.udara and not angkutan._sibuk and not cerita.kunci(): aksi = bengkel.aksi(); if aksi.is_empty() and not cerita.terikat(): aksi = bensin.aksi()
	if pemain.urusan == "" and not pemain.udara and not angkutan._sibuk and not cerita.kunci(): if aksi.is_empty() and pemain.motor == null and not cerita.terikat(): aksi = niaga.aksi()
	if aksi.is_empty() and pemain.urusan == "" and not pemain.udara and not angkutan._sibuk and not cerita.kunci(): aksi = sampingan.aksi()
	if aksi.size() or pemain.motor or pemain.urusan != "" or pemain.udara or angkutan._sibuk or cerita.kunci(): return
	if di_titik("rumah", "bangun", 2.3): aksi = ["Tidur", tidur]
	elif Vector2(pemain.global_position.x - LEMARI.x, pemain.global_position.z - LEMARI.y).length() < 1.3: aksi = ["Ganti baju", gaya.buka_lemari]
	elif di_titik("rumah", "ibu", 2.4): aksi = ["Makan", makan_rumah]
	else:
		aksi = angkutan.aksi(pemain.global_position); if aksi.size(): return
		if kelahi.dekat_penjual() and cerita.V.uang >= 0: aksi = ["Bicara", kelahi.belanja]; return
		var dp := kelahi.dompet(); if dp: aksi = ["Ambil dompet", kelahi.ambil_dompet.bind(dp)]; return
		if nasib.jam > 5.5 and nasib.jam < 23.0: for g in dunia.D.gerobak: if Vector2(g[0] - pemain.global_position.x, g[1] - pemain.global_position.z).length() < 3.0: aksi = ["Jajan", jajan]; break
## orang yang bisa diajak bicara didahulukan; tombol tempatnya pindah ke tombol kedua
func _cari_ngobrol() -> void:
	var n: Array = kisah.aksi(); if n.is_empty() or pemain.urusan != "" or pemain.udara or angkutan._sibuk or pemain.berenang: return
	if kisah.lain.size() and kisah.lain[0] != n[0]: aksi2 = kisah.lain
	elif aksi.size() and aksi2.is_empty(): aksi2 = aksi
	aksi = n
func _menu_cerita() -> void:
	panel.visible = false; _bunyi("klik")
	if cerita.terikat(): pesan("Selesaikan dulu urusan yang ini.")
	else: cerita.buka_menu()
var _tempat := ""
func nama_di(q: Vector2, n := "Jalan kampung") -> String:
	var u := -q.y   # u: ke utara
	if q.x < -5640.0: n = "Jalan Raya Anyer" if u > -2180.0 else "Pesisir Anyer"
	elif q.x < -3357.0: n = "Jalan Raya Anyer - Ciwandan"
	elif u > 1513.0: n = "Jalan Raya Merak"
	elif u > 1180.0 or (u > 620.0 and q.x > -880.0 + (1180.0 - u) * .75 - 60.0): n = "Jalan Raya Kota Baja - Merak"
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
	return n
func _nama_tempat(q: Vector2) -> void:
	var n := nama_di(q, _tempat); if n != _tempat and kontrol.waktu_pesan <= 0: _tempat = n; pesan(n, 2.6)
## seberapa di dalam ruangan: dari ada tidaknya plafon di atas kepala
var ruang := 0.0; var _beratap := false
func _suara() -> void:
	for n in ["kota", "malam", "mesin_motor", "mesin_mobil", "mesin_listrik", "mesin_diesel", "mesin_balap", "ban", "las"]: var p := AudioStreamPlayer.new(); var w: AudioStreamWAV = load("res://aset/suara/%s.wav" % n).duplicate(); w.loop_mode = AudioStreamWAV.LOOP_FORWARD; w.loop_end = int(w.get_length() * w.mix_rate); p.stream = w; p.volume_db = -80; add_child(p); p.play(); S[n] = p
	for n in ["langkah0", "langkah1", "klakson", "klakson_besar", "telolet", "pintu", "benturan", "klik", "ketok", "cebur"]: var p := AudioStreamPlayer.new(); p.stream = load("res://aset/suara/%s.wav" % n); p.max_polyphony = 3; add_child(p); S[n] = p
func _bunyi(n: String, k := 1.0, t := 1.0) -> void: S[n].volume_db = linear_to_db(k); S[n].pitch_scale = t; S[n].play()
func pesan(t: String, l := 3.5) -> void: kontrol.pesan(t, l)
func geser_kamera(d: Vector2) -> void: yaw -= d.x * .0052; pitch = clampf(pitch - d.y * .0042, -1.15, .75); _diam_kamera = 0
func tekan(n: String) -> void:
	match n:
		"lompat": pemain.lompat()
		"naik":
			if dekat == null and rebut != null and pemain.urusan == "" and not pemain.udara: dekat = hukum.rebut(rebut); rebut = null
			if dekat and pemain.urusan == "" and not pemain.udara:
				hukum.ambil(dekat); parkir.erase(dekat); _dipakai(dekat); pemain.naik(dekat); if kontrol.waktu_pesan < 3.4 or not dekat.has_meta("curian"): pesan(Kendaraan.SIFAT[dekat.jenis][0] + {"bus": "  -  tekan Tiin untuk telolet!", "forklift": "  -  garpunya bisa naik turun"}.get(dekat.jenis, "")); dekat = null; _bunyi("klik")
		"turun": if laut.di: laut.turun(); _bunyi("klik")
		elif pemain.urusan != "": pass
		elif absf(pemain.laju) < 2.5: pemain.turun(); _bunyi("klik")
		elif true: pesan("Pelan dulu baru turun.")
		"radio": radio.ganti()
		"klakson": var j: String = pemain.motor.jenis if pemain.motor else ""; _bunyi("telolet" if j == "bus" else "klakson_besar" if j in ["truk", "tronton"] else "klakson", .6, 1.18 if pemain.motor and pemain.motor.dua else 1.35 if j == "forklift" else 1.0)
		"atur": panel.visible = true; kontrol.bersih(); _bunyi("klik")
		"peta": peta.buka(); _bunyi("klik")
		"hp": Hp.buka(self); _bunyi("klik")
		"ambil": tarikan.ambil()
		"tolak": tarikan.tolak()
		"aksi": if aksi.size(): var f: Callable = aksi[1]; aksi = []; _bunyi("klik"); f.call()
		"aksi2": if aksi2.size(): var f: Callable = aksi2[1]; aksi2 = []; f.call()
		"pukul": kelahi.serang()
		"lindung": lindung.tekan()
		"senjata": kelahi.ganti()
		"lewati": angkutan.lewati()
		"henti": angkutan.henti()
func _unhandled_key_input(e: InputEvent) -> void:
	if e.is_pressed() and not e.is_echo():
		if e.keycode == KEY_E: tekan("turun" if pemain.motor else "naik")
		elif e.keycode == KEY_SPACE: pemain.lompat()
		elif e.keycode == KEY_N: nasib.maju(1.0)
		elif e.keycode == KEY_M: tekan("peta")
		elif e.keycode == KEY_Q: tekan("aksi")
		elif e.keycode == KEY_H: tekan("hp")
		elif e.keycode == KEY_Y: tarikan.ambil()
func _notification(w: int) -> void:
	if w == NOTIFICATION_WM_GO_BACK_REQUEST and peta and peta.visible: peta.tutup(); return
	if w == NOTIFICATION_WM_GO_BACK_REQUEST and pilih_ is Laci: (pilih_ as Laci).kembali(); return
	if w == NOTIFICATION_WM_GO_BACK_REQUEST and panel: if panel.visible: panel.visible = false
	else: panel.visible = true if w == NOTIFICATION_WM_GO_BACK_REQUEST and panel else (panel.visible if panel else false)
func _process(dt: float) -> void:
	if kontrol == null: return
	var p := pemain; var m := p.motor != null; var v := absf(p.laju); _diam_kamera += dt
	dunia.ikuti(p.global_position); ruang = move_toward(ruang, 1.0 if _beratap else 0.0, dt * 2.5)
	var tr := p.get_global_transform_interpolated().origin; RenderingServer.global_shader_parameter_set("orang_di", Vector4(tr.x, tr.y, tr.z, ruang * (.55 if gelap else .30)))   # posisi halus di antara langkah fisika
	var kpl: bool = laut.di != null
	if (m or kpl) and _diam_kamera > 1.1 and v > 2.0: yaw = lerp_angle(yaw, p.arah - PI / 2, 1 - exp(-dt * 2.6)); pitch = lerpf(pitch, -.13, 1 - exp(-dt * 1.5))
	elif not m and _diam_kamera > 2.2 and v > .8: yaw = lerp_angle(yaw, yaw + clampf(wrapf(p.hadap + PI - yaw, -PI, PI), -1.2, 1.2), (1 - exp(-dt * .55)) if absf(wrapf(p.hadap + PI - yaw, -PI, PI)) < 2.4 else 0.0)
	_yaw = lerp_angle(_yaw, yaw, 1 - exp(-dt * 24.0)); _pitch = lerpf(_pitch, pitch, 1 - exp(-dt * 24.0)); _ayun_k += v * dt; _guling = lerpf(_guling, (p.motor.miring.rotation.x * -.16 if m and p.motor.dua else 0.0), 1 - exp(-dt * 5.0))
	var mobil: bool = m and not p.motor.dua; var sf: Array = Kendaraan.SIFAT[p.motor.jenis] if m else []; var kreta: bool = not angkutan.ka.is_empty(); var tinggi_: float = 2.4 if kpl else (.75 if p.berenang and false else 2.6) if kreta else maxf(1.45, float(Kendaraan.TINGGI[p.motor.jenis]) * .80) if mobil else (1.45 if m else (.75 if p.urusan == "terpental" else 1.52)); var tj := tr + Vector3(0, tinggi_, 0); if pusat_kamera.distance_squared_to(tj) > 25.0: pusat_kamera = tj
	var kj := 1 - exp(-dt * (16.0 if m else 11.0)); pusat_kamera = Vector3(lerpf(pusat_kamera.x, tj.x, kj), lerpf(pusat_kamera.y, tj.y, 1 - exp(-dt * 9.0)), lerpf(pusat_kamera.z, tj.z, kj)); _jarak = lerpf(_jarak, float(sf[6]) + v * .05 if m else (float(Laut.SIFAT[laut.di.j][5]) + v * .06 if kpl else 15.0 if kreta or kpl else lerpf(3.5, 2.3, ruang)), dt * 3); _fov = lerpf(_fov, 62.0 + minf(v, 26) * .75 if m else 62.0 + maxf(v - 2.5, 0) * 1.6, dt * 3); kamera.fov = _fov; var b := Basis.from_euler(Vector3(_pitch, _yaw, _guling)); var geser := b.x * (.0 if m else .38); var ke := pusat_kamera + geser + b.z * _jarak
	var q := PhysicsRayQueryParameters3D.create(pusat_kamera, ke, 2 | 32); var h := get_world_3d().direct_space_state.intersect_ray(q); if h: ke = pusat_kamera + (ke - pusat_kamera) * maxf(.18, (h.position.distance_to(pusat_kamera) - .25) / ke.distance_to(pusat_kamera))
	ke.y = maxf(ke.y, dunia.tinggi_di(ke.x, ke.z, ke.y) + .35)
	if ke.y < -1.0 and dunia.laut_di(ke.x, ke.z) > -3.0: ke.y = -1.0
	if p.guncang > .01: ke += Vector3(randf() - .5, randf() - .5, randf() - .5) * p.guncang * .25
	if not m and not kpl and not p.berenang and v > .4: ke += b.y * sin(_ayun_k * TAU / (.66 if v < 2.5 else 1.15)) * minf(v * .0055, .022) + b.x * sin(_ayun_k * PI / (.66 if v < 2.5 else 1.15)) * minf(v * .004, .016)
	kamera.global_transform = Transform3D(b, ke); penunjuk.visible = kontrol.visible; if not cerita.kamera_(dt) and not takdir.kamera(dt) and not gaya.kamera(dt): bengkel.kamera(dt)
	senter.visible = gelap and m
	if senter.visible: senter.global_position = tr + p.depan() * (.9 if not mobil else float(Kendaraan.PANJANG[p.motor.jenis]) + .1) + Vector3(0, .85, 0); senter.global_rotation = Vector3(-.10, p.arah - PI / 2, 0)
	var sm: String = "mesin_" + sf[7] if m else ""; var nyala: bool = m and not (mobil and p.urusan == "masuk" and p.waktu < 1.5) and p.urusan != "keluar"
	for n in ["mesin_motor", "mesin_mobil", "mesin_listrik", "mesin_diesel", "mesin_balap"]:
		var kuat := .0001
		if n == sm and nyala: kuat = {"mesin_motor": .32, "mesin_mobil": .26, "mesin_listrik": .02 + minf(v, 12) * .016, "mesin_diesel": .42, "mesin_balap": .34}[n] + (.4 if n != "mesin_listrik" else .06) * p.gas; if p.motor.mod.has("knalpot"): kuat *= 1.7
		S[n].volume_db = linear_to_db(lerpf(db_to_linear(S[n].volume_db), kuat, minf(1, dt * 9)))
	if m:   # nada mesin ikut perpindahan gigi; listrik naik lurus tanpa gigi
		var lg := {"mesin_motor": 5.2, "mesin_mobil": 7.5, "mesin_diesel": 4.8, "mesin_balap": 9.5, "mesin_listrik": 999.0}[sm] as float; var maju := v / lg; var gigi := fposmod(maju, 1.0) if v > lg else maju; var nada: float = .55 + v * .085 if sm == "mesin_listrik" else .85 + gigi * .75 + v * (.032 if p.motor.dua else .014) + p.gas * .22; if p.motor.mod.has("knalpot"): nada *= .86
		if p.motor.rusak >= 100 or p.motor.bensin == 0: nada = .4
		S[sm].pitch_scale = lerpf(S[sm].pitch_scale, nada, minf(1, dt * 8))
	S.ban.volume_db = linear_to_db(clampf(v / 60.0, 0.0001, .3) if m else .0001)
	kapan -= dt; if Engine.get_process_frames() % 3 == 0: urus_parkir(Vector2(p.global_position.x, p.global_position.z), 1)
	if kapan <= 0:
		kapan = .25; dekat = null; rebut = null; _urus_tanda(); _cari_aksi(); var pq := Vector2(p.global_position.x, p.global_position.z); _cari_simpan(pq); _cari_ngobrol(); _nama_tempat(pq); var qa := PhysicsRayQueryParameters3D.create(p.global_position + Vector3(0, 1.0, 0), p.global_position + Vector3(0, 24, 0), 32); qa.hit_back_faces = true; _beratap = not get_world_3d().direct_space_state.intersect_ray(qa).is_empty()
		if not m:
			var jd := 2.3
			for k in parkir:
				var j := k.global_position.distance_to(p.global_position)
				if not k.dua and j < 8.0: var l := k.global_transform.affine_inverse() * p.global_position; j = Vector2(maxf(absf(l.x) - Kendaraan.PANJANG[k.jenis], 0), maxf(absf(l.z) - Kendaraan.LEBAR[k.jenis], 0)).length() + .5   # jarak ke badan mobil, bukan ke tengahnya
				if j < jd: jd = j; dekat = k
			if dekat == null and hukum.aktif and p.urusan == "" and not kreta:
				for i in lalu.jumlah:   # kendaraan yang sedang berhenti di jalan
					var qj = lalu.K[i]; if qj.v > 1.2 or qj.k.position.distance_squared_to(p.global_position) > 64.0: continue
					var l: Vector3 = qj.k.global_transform.affine_inverse() * p.global_position; if Vector2(maxf(absf(l.x) - Kendaraan.PANJANG[qj.k.jenis], 0), maxf(absf(l.z) - float(Kendaraan.LEBAR.get(qj.k.jenis, .35)), 0)).length() < 1.5: rebut = qj; break
		kontrol.info = "%d FPS   %d gambar   %dk segitiga" % [Engine.get_frames_per_second(), RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME) / 1000] if atur.info else ""
func _panel(lap: CanvasLayer) -> void:
	panel = PanelContainer.new(); var g := StyleBoxFlat.new(); g.bg_color = Color(.06, .08, .11, .95); g.set_corner_radius_all(18); g.set_content_margin_all(26); panel.add_theme_stylebox_override("panel", g); panel.set_anchors_and_offsets_preset(Control.PRESET_CENTER); panel.grow_horizontal = Control.GROW_DIRECTION_BOTH; panel.grow_vertical = Control.GROW_DIRECTION_BOTH; panel.visible = false; lap.add_child(panel); var v := VBoxContainer.new(); v.custom_minimum_size.x = 640; v.add_theme_constant_override("separation", 13); panel.add_child(v)
	var lb := func(t: String, u: int, w: Color): var l := Label.new(); l.text = t; l.add_theme_font_size_override("font_size", u); l.add_theme_color_override("font_color", w); l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; v.add_child(l)
	var gaya := func(w: Color): var s := StyleBoxFlat.new(); s.bg_color = w; s.set_corner_radius_all(12); s.content_margin_left = 18; s.content_margin_right = 18; s.content_margin_top = 11; s.content_margin_bottom = 11; return s
	var baris := func(judul: String, pilihan: Array, kunci: String, nilai: Array):
		var h := HBoxContainer.new(); h.add_theme_constant_override("separation", 10); v.add_child(h); var l := Label.new(); l.text = judul; l.custom_minimum_size.x = 170; l.add_theme_font_size_override("font_size", 21); h.add_child(l); var T := []
		var segar := func(): for i in T.size(): var on: bool = atur[kunci] == nilai[i]; T[i].add_theme_stylebox_override("normal", gaya.call(Kontrol.AKSEN if on else Color(.17, .21, .27))); T[i].add_theme_color_override("font_color", Color(.1, .07, .02) if on else Color.WHITE)
		for i in pilihan.size(): var b := Button.new(); b.text = pilihan[i]; b.add_theme_font_size_override("font_size", 20); b.size_flags_horizontal = Control.SIZE_EXPAND_FILL; b.focus_mode = Control.FOCUS_NONE; b.add_theme_stylebox_override("hover", gaya.call(Color(.25, .30, .38))); b.add_theme_stylebox_override("pressed", gaya.call(Color(.4, .34, .2))); T.append(b); h.add_child(b); b.pressed.connect(func(): atur[kunci] = nilai[i]; _ubah_atur(kunci); segar.call(); _bunyi("klik"))
		segar.call()
	lb.call("TKP: Kota Baja  " + VERSI, 27, Color.WHITE); baris.call("Grafik", ["Irit", "Ringan", "Sedang", "Tinggi"], "mutu", [-1, 0, 1, 2]); baris.call("Jaga lancar", ["Otomatis", "Mati"], "oto", [true, false]); baris.call("Kehalusan", ["Hemat baterai", "Paling halus"], "halus", [false, true]); baris.call("Suara", ["Nyala", "Mati"], "suara", [true, false]); baris.call("Angka FPS", ["Tampil", "Sembunyi"], "info", [true, false])
	var hc := HBoxContainer.new(); hc.add_theme_constant_override("separation", 10); v.add_child(hc); var lc := Label.new(); lc.text = "Cerita"; lc.custom_minimum_size.x = 170; lc.add_theme_font_size_override("font_size", 21); hc.add_child(lc)
	var bc := Dialog.tombol("Buka menu utama", 20, Color(.12, .30, .42)); bc.size_flags_horizontal = Control.SIZE_EXPAND_FILL; hc.add_child(bc); bc.pressed.connect(_menu_cerita)
	var t := Button.new(); t.text = "Lanjut main"; t.focus_mode = Control.FOCUS_NONE; t.add_theme_font_size_override("font_size", 22); t.add_theme_stylebox_override("normal", gaya.call(Color(.13, .42, .30))); t.add_theme_stylebox_override("hover", gaya.call(Color(.15, .48, .34))); t.pressed.connect(func(): panel.visible = false; _bunyi("klik")); v.add_child(t)
