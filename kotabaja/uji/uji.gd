extends Node
## Otomatis: foto beberapa sudut & uji gerak. -- foto <awalan> | -- uji
var utama: Node
func _ready() -> void:
	var a := OS.get_cmdline_user_args(); await get_tree().create_timer(.3).timeout
	if a[0] == "foto": await _foto(a[1], a[2] if a.size() > 2 else "siang", a[3] if a.size() > 3 else "")
	if a[0] == "uji": await _uji()
	if a[0] == "dekat": await _dekat(a[1])
	if a[0] == "film": await _film(a[1], a[2])
	if a[0] == "naik": await _naik(a[1], a[2])
	get_tree().quit()
var gagal := 0
func cek(n: String, ok: bool, ket = "") -> void:
	print("OK    " if ok else "GAGAL ", n, "  ", ket)
	if not ok: gagal += 1
func tunggu(d: float) -> void:
	for i in int(d * 60): await get_tree().physics_frame
func _uji() -> void:
	var p: Pemain = utama.pemain; var k: Kontrol = utama.kontrol; var c := Vector3(utama.dunia.pusat.x, 0, utama.dunia.pusat.y); k.set_process(false); utama.lalu.atur(0); await tunggu(.5)
	var a := p.global_position; utama.yaw = atan2(-(c - a).x, -(c - a).z); utama._diam_kamera = 0; p.masukan = Vector2(0, -1); await tunggu(2); cek("stik penuh = jalan, bukan lari", p.laju > 1.4 and p.laju < 2.1, p.laju); var sl: Array = await _luncur(p, 3.0); cek("telapak tidak meluncur saat jalan", sl[0] < .22 and sl[1] > 40, "%.2f m/dtk, %d contoh" % sl); p.taruh(Vector3(112, 0, -5.4), -.62); utama.yaw = -.62 - PI / 2; utama.lalu.atur(0); p.lari = true; await tunggu(2.4); sl = await _luncur(p, 1.5); cek("telapak tidak meluncur saat lari", sl[0] < .75 and sl[1] > 10, "%.2f m/dtk, %d contoh, laju %.1f" % [sl[0], sl[1], p.laju])
	p.taruh(a, 0); p.lari = true; var puncak := 0.0
	for i in 60 * 14: await get_tree().physics_frame; utama.yaw = atan2(-(c - p.global_position).x, -(c - p.global_position).z); puncak = maxf(puncak, p.global_position.y); p.masukan = Vector2(1, -.3) if i % 60 < 20 and p.laju < 1.0 and puncak < 3 else (p.masukan if i % 60 < 20 and p.masukan.x > .5 else Vector2(0, -1))
	cek("naik tangga menara", puncak > 3.2, puncak); cek("ditahan tiang menara", Vector2(p.global_position.x - c.x, p.global_position.z - c.z).length() > 3.6, Vector2(p.global_position.x - c.x, p.global_position.z - c.z).length()); p.masukan = Vector2.ZERO; p.lari = false; p.lompat(); await tunggu(.2); cek("lompat", p.udara); await tunggu(1.2); cek("mendarat", not p.udara)
	await _sentuh()
	p.taruh(Vector3(5.6, 0, -42.0), 0); await tunggu(.6); cek("motor terdeteksi", utama.dekat != null); utama.tekan("naik"); await tunggu(.1); cek("jalan dulu ke motor", p.urusan == "dekati", p.urusan); await tunggu(4.2); cek("naik motor", p.motor != null and p.orang.helm.visible and p.urusan == "", p.urusan); var tg: Array = _tangan(p); cek("tangan menempel setang", tg.max() < .05, tg)
	# melaju di Tirtayasa menjauh dari bundaran
	p.taruh(Vector3(112, 0, -5.4), 0.0); p.arah = -.62; p.gas = 1; await tunggu(3.0); cek("motor ngebut", p.laju > 9, p.laju); var h := p.arah; p.masukan = Vector2(1, 0); await tunggu(.35); cek("belok kanan", p.arah < h - .05, p.arah - h); p.masukan = Vector2.ZERO; p.gas = 0; p.rem_ = 1; await tunggu(2.2); cek("rem", absf(p.laju) < 2.4, p.laju); p.rem_ = 0; await tunggu(1.5)
	# tabrak tembok ruko tegak lurus
	var tembus := 0; var n := 0
	for d in utama.dunia.D.dinding:
		var A := Vector2(d[0], -d[1]); var B := Vector2(d[2], -d[3]); var m := (A + B) / 2
		if A.distance_to(B) < 6 or m.distance_to(utama.dunia.pusat) > 200: continue
		var t := (B - A).normalized(); var o := Vector2(-t.y, t.x)   # luar gedung
		var mulai := m + o * 7.0
		if not utama.get_world_3d().direct_space_state.intersect_ray(PhysicsRayQueryParameters3D.create(Vector3(mulai.x, 1, mulai.y), Vector3(m.x, 1, m.y) + Vector3(o.x, 0, o.y) * .3, 2)).is_empty(): continue
		p.taruh(Vector3(mulai.x, 0, mulai.y), atan2(o.y, -o.x)); p.laju = 24; p.gas = 1; await tunggu(.7); n += 1; var j := (Vector2(p.global_position.x, p.global_position.z) - m).dot(o)
		if j < 0 and absf((Vector2(p.global_position.x, p.global_position.z) - m).dot(t)) < A.distance_to(B) / 2: tembus += 1
		if n >= 24: break
	p.gas = 0; cek("tidak tembus tembok saat 86 km/jam", tembus == 0 and n >= 20, "%d dari %d" % [tembus, n]); p.laju = 0; var np: int = utama.parkir.size(); utama.tekan("turun"); utama.tekan("turun"); await tunggu(1.4); cek("turun motor", p.motor == null and p.orang.get_parent() == p and utama.parkir.size() == np + 1)
	p.taruh(Vector3(c.x + 500, 0, c.z), 0); await tunggu(.2); cek("batas wilayah", Vector2(p.global_position.x, p.global_position.z).distance_to(utama.dunia.pusat) < utama.dunia.radius + 1); p.taruh(Vector3(-20, 0, -60), 0)
	# lalu lintas
	utama.lalu.atur(34); var macet := 0; var tumpuk := 0; var pertama := {}; var jarak := 0.0
	for s in 90:
		await tunggu(1.0); var K: Array = utama.lalu.K
		for i in 34:
			jarak += K[i].v
			if K[i].diam > 8: macet += 1
			for m in range(i + 1, 34):
				if K[i].k.position.distance_to(K[m].k.position) < (1.0 if K[i].k.dua or K[m].k.dua else 2.4): tumpuk += 1
	cek("lalu lintas mengalir", jarak / 90 / 34 > 4.0, "rata-rata %.1f km/jam" % (jarak / 90 / 34 * 3.6)); cek("jarang macet", macet < 60, macet); cek("jarang bertumpuk", tumpuk < 90, tumpuk)
	print("gagal: ", gagal)
func _tulang(p: Pemain, n: String) -> Vector3: var s: Skeleton3D = p.orang.find_children("*", "Skeleton3D", true, false)[0]; var i := s.find_bone("DEF-" + n); return s.global_transform * s.get_bone_global_pose(i if i >= 0 else s.find_bone("DEF-" + n.replace(".", "_"))).origin
## rata-rata laju mendatar ujung kaki selama menapak (0 = menempel sempurna)
func _luncur(p: Pemain, d: float) -> Array:
	var L := {}; var j := 0.0; var n := 0; var r: Skeleton3D = p.orang.luwes.get_parent(); var batas := {}
	for b in r.get_bone_count(): batas[r.get_bone_name(b).replace("_", ".").trim_prefix("DEF-")] = r.get_bone_global_rest(b).origin.y + .008   # menapak = setinggi sendi saat berdiri diam
	for i in int(d * 60):
		await get_tree().process_frame
		for k in ["toe.L", "toe.R"]:
			var q := _tulang(p, k); var t: float = q.y - utama.dunia.tinggi(q.x, q.z)
			if L.has(k) and t < batas[k] and L[k][1] < batas[k]: j += Vector2(q.x - L[k][0].x, q.z - L[k][0].z).length() * 60; n += 1
			L[k] = [q, t]
	return [j / maxi(n, 1), n]
func _tangan(p: Pemain) -> Array:
	var o := []
	for k in ["hand.L", "hand.R"]: var q: Vector3 = p.motor.stang.global_transform.affine_inverse() * _tulang(p, k); o.append(q.distance_to({"matic": Vector3(.345, 1.075, .295), "bebek": Vector3(.325, 1.065, .31), "sport": Vector3(.30, .955, .285)}[p.motor.jenis] * Vector3(1, 1, -1 if k == "hand.L" else 1) - Kendaraan.POROS))
	return o
func jari(i: int, p: Vector2, tekan: bool) -> void: var e := InputEventScreenTouch.new(); e.index = i; e.position = p; e.pressed = tekan; Input.parse_input_event(e); await get_tree().process_frame; await get_tree().process_frame
func geser(i: int, p: Vector2, r: Vector2) -> void: var e := InputEventScreenDrag.new(); e.index = i; e.position = p; e.relative = r; Input.parse_input_event(e); await get_tree().process_frame; await get_tree().process_frame
func _sentuh() -> void:
	var k: Kontrol = utama.kontrol; var p: Pemain = utama.pemain; k.set_process(true); p.taruh(Vector3(-14, 0, -55), 0); await tunggu(.3); var u := get_window().get_screen_transform(); var a := p.global_position; var y: float = utama.yaw
	await jari(0, u * Vector2(200, 560), true); await geser(0, u * Vector2(200, 470), Vector2(0, -90)); await jari(1, u * Vector2(800, 300), true); await geser(1, u * Vector2(900, 300), Vector2(100, 0)); cek("dua jari: jalan + putar kamera", k.stik.y < -.9 and absf(utama.yaw - y) > .3, [k.stik, utama.yaw - y]); await tunggu(1.0); cek("stik menggerakkan orang", a.distance_to(p.global_position) > .9, a.distance_to(p.global_position))
	await jari(1, u * Vector2(900, 300), false); await jari(2, u * k.tombol.lari[0], true); await tunggu(2.2); cek("tahan Lari jadi sprint", p.laju > 5, p.laju); await jari(2, u * k.tombol.lari[0], false); await jari(0, u * Vector2(200, 470), false); await tunggu(.8); cek("lepas jari berhenti", p.laju < .2, p.laju)
	for x in 2: await jari(0, u * Vector2(200, 560), true)
	await geser(0, u * Vector2(200, 470), Vector2(0, -90)); cek("tekan ganda tetap jadi stik", k.stik.y < -.9, k.stik); await jari(0, u * Vector2(200, 470), false); await tunggu(.5)
	await jari(3, u * k.tombol.atur[0], true); await jari(3, u * k.tombol.atur[0], false); cek("menu terbuka", utama.panel.visible); var B: Array = utama.panel.find_children("*", "Button", true, false); var tb: Button = B[1]
	for x in [true, false]: await jari(0, u * tb.get_global_rect().get_center(), x)
	cek("tombol malam", utama.gelap, tb.text); for x in [true, false]: await jari(0, u * B[0].get_global_rect().get_center(), x)
	cek("tombol siang", not utama.gelap); for x in [true, false]: await jari(0, u * B[-1].get_global_rect().get_center(), x)
	cek("menu tertutup", not utama.panel.visible and k.stik == Vector2.ZERO); k.set_process(false); p.masukan = Vector2.ZERO
func _dekat(k: String) -> void:
	utama.atur.malam = false; utama.atur.mutu = 2; utama.terapkan(); utama.set_process(false); utama.kontrol.get_parent().visible = false; utama.kontrol.set_process(false); var p: Pemain = utama.pemain; p.set_physics_process(false); var A := RandomNumberGenerator.new(); var i := 0; var c := Vector3(-14, .16, -52)
	for j in ["matic", "bebek", "sport"]:
		var m := Kendaraan.buat(j, utama.dunia.gabung, Color(.6, .04, .04)); utama.add_child(m); m.position = c + Vector3(0, 0, i * 2.6); m.satu(false); var o := Orang.buat("pemain", utama.dunia.gabung, A, true); m.gantung.add_child(o); o.rotation.y = PI / 2; o.setang(j, i == 1, .3 * (i - 1)); m.gelinding(0, .3 * (i - 1)); i += 1
		for s in 2: utama.kamera.fov = 38; utama.kamera.look_at_from_position(m.position + (Vector3(2.4, 1.5, 1.7) if s else Vector3(.3, 1.2, -2.9)), m.position + Vector3(.15, .85, 0)); for f in 3: await RenderingServer.frame_post_draw; if f == 2: get_viewport().get_texture().get_image().save_png("%s_dk%d%d.png" % [k, i, s])
func _naik(k: String, s: String) -> void:
	utama.atur.malam = s == "malam"; utama.atur.mutu = 2; utama.terapkan(); utama.kontrol.set_process(false); utama.kontrol.waktu_pesan = 0; var p: Pemain = utama.pemain; p.taruh(Vector3(5.6, 0, -42.0), 0); await tunggu(.6); utama.tekan("naik"); await tunggu(4.2)
	p.taruh(Vector3(196, 0, 53.6), 2.56); utama.yaw = 2.56 - PI / 2; p.gas = 1; p.laju = 9; await tunggu(1.5); p.masukan = Vector2(-.12, 0); await tunggu(.5); p.masukan = Vector2.ZERO
	for i in 3: await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("%s_%s_naik.png" % [k, s]); utama.panel.visible = true
	for i in 3: await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png("%s_%s_naik2.png" % [k, s])
func _foto(k: String, s: String, pilih: String) -> void:
	utama.atur.malam = s == "malam"; utama.atur.mutu = 2; utama.terapkan(); utama.kontrol.waktu_pesan = 0; utama.set_process(false); utama.kontrol.get_parent().visible = not OS.has_environment("POLOS"); var P := {"ikon": [Vector3(27, 1.7, -27), Vector3(52.3, 16.5, -45.2), 58], "menara": [Vector3(4, 1.7, -40), Vector3(48, 11, -45), 68], "awal": [], "atas": [Vector3(120, 75, 40), Vector3(45, 0, -48), 50], "ruko": [Vector3(100, 1.8, 0.5), Vector3(150, 3.5, 34), 62], "jalan": [Vector3(94, 1.5, 4), Vector3(60, 6, -30), 65], "plaza": [Vector3(-30, 2.2, -62), Vector3(20, 2.5, -48), 62], "tirta": [Vector3(210, 7, 48), Vector3(90, 3, -8), 55], "sudir": [Vector3(-62, 1.7, -132), Vector3(0, 4, -86), 60]}
	for n in P:
		if pilih != "" and n not in pilih.split(","): continue
		if n == "awal": utama.set_process(true); await get_tree().create_timer(.4).timeout
		else: utama.set_process(false); utama.kamera.fov = P[n][2]; utama.kamera.look_at_from_position(P[n][0], P[n][1])
		for i in 3: await RenderingServer.frame_post_draw
		get_viewport().get_texture().get_image().save_png("%s_%s_%s.png" % [k, s, n]); print(n, " gambar ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME), " segitiga ", RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_PRIMITIVES_IN_FRAME))
## film pendek untuk menilai gerak: satu gambar tiap 1/12 detik. -- film <awalan> jalan|lari|naik|belok|kerumunan
func _film(k: String, w: String) -> void:
	RenderingServer.render_loop_enabled = false
	utama.atur.malam = false; utama.atur.mutu = 1; utama.terapkan(); utama.kontrol.get_parent().visible = false; utama.kontrol.set_process(false); var p: Pemain = utama.pemain; var n := 0; var lama := 2.0; var sisi := Vector3.ZERO; var aksi := func(_t: float) -> void: pass
	match w:
		"jalan": p.taruh(Vector3(-24, 0, -62), 0); p.masukan = Vector2(0, -1); utama.yaw = -PI / 2; sisi = Vector3(.8, 1.1, 3.6); await tunggu(.6); lama = 1.5
		"lari", "lari_depan": utama.lalu.atur(0); p.taruh(Vector3(112, 0, -5.4), -.62); p.masukan = Vector2(0, -1); p.lari = true; utama.yaw = -.62 - PI / 2; sisi = Basis(Vector3.UP, -.62) * (Vector3(.5, .5, 5.2) if w == "lari" else Vector3(4.6, .7, 2.2)); await tunggu(1.2); lama = 2.6
		"mulai": p.taruh(Vector3(-14, 0, -55), 0); utama.yaw = -PI / 2; sisi = Vector3(1.2, 1.1, 3.8); await tunggu(.6); lama = 3.0; aksi = func(t: float) -> void: p.masukan = Vector2(0, -1) if t < 1.6 else Vector2.ZERO; p.lari = t > .5
		"belok": p.taruh(Vector3(-14, 0, -55), 0); utama.yaw = 0; p.masukan = Vector2(0, -1); p.lari = true; await tunggu(2.0); lama = 2.0; aksi = func(t: float) -> void: p.masukan = Vector2(1, 0) if t < .9 else Vector2(0, 1)
		"naik": p.taruh(Vector3(5.6, 0, -43.0), 0); utama.yaw = -.6; await tunggu(.6); utama.tekan("naik"); lama = 3.4; p.orang.luwes.active = true
		"orang": p.taruh(Vector3(-30, 0, -50), 0); lama = 4.0; await tunggu(1.0); var L := []; for q in utama.pejalan.O: if q.o.visible: L.append(q.o); L.sort_custom(func(a, b): return a.position.distance_to(p.position) < b.position.distance_to(p.position)); utama.set_process(false); utama.kamera.fov = 45; aksi = func(t: float) -> void: var o: Orang = L[int(t) * 2]; utama.kamera.look_at_from_position(o.position + Vector3(2.2, 1.5, 2.6), o.position + Vector3(0, .9, 0))
		"kumpul":   # barisan orang hasil pindai + orang buatan sendiri, dari dekat
			utama.pejalan.set_physics_process(false); utama.set_process(false); lama = 1.5; var L := []; var c := Vector3(-14, 0, -52); for q in utama.pejalan.O: q.o.visible = false
			for j in ["rp_wanita", "rp_pria1", "wanita2", "rp_pria2", "rp_pria1", "wanita1", "rp_pria2"]: var o := Orang.buat(j, utama.dunia.gabung, utama.pejalan.acak); utama.add_child(o); o.position = c + Vector3((L.size() - 3) * .85, 0, 0); o.position.y = utama.dunia.tinggi(o.position.x, o.position.z); o.main_(["Ngobrol", "Diam", "Hp", "Pinggang", "Telepon", "Tunggu", "Jalan1"][L.size()], 1, 0); L.append(o)
			p.taruh(c + Vector3(0, 0, 8), 0); aksi = func(t: float) -> void: utama.kamera.fov = 38; utama.kamera.look_at_from_position(c + Vector3(-2.2 + t * 2.4, 1.6, 4.6), c + Vector3(-1.2 + t * 1.4, .95, 0))
		"hijab": utama.set_process(false); lama = .4; p.taruh(Vector3(-11, 0, -60), 0); aksi = func(_t: float) -> void: utama.kamera.fov = 40; utama.kamera.look_at_from_position(Vector3(-12.6, 1.8, -58.8), Vector3(-9.5, 1.0, -57.5))
		"hp": utama.pejalan.set_physics_process(false); utama.set_process(false); utama.kamera.fov = 30; lama = .67; var a: Orang = utama.pejalan.O[1].o; var b: Orang = utama.pejalan.O[0].o; a.position = Vector3(-14, utama.dunia.tinggi(-14, -52), -52); b.position = a.position + Vector3(1.1, 0, 0); a.rotation.y = .3; b.rotation.y = .3; a.main_("Telepon", 1, 0); b.main_("Hp", 1, 0); a.A.active = true; b.A.active = true; aksi = func(t: float) -> void: utama.kamera.look_at_from_position(a.position + Vector3(.5, 1.5, 0) + Vector3(sin(t * 9 - 2.4), .05, cos(t * 9 - 2.4)) * 3.2, a.position + Vector3(.5, 1.25, 0))
		"motor": p.taruh(Vector3(5.6, 0, -42.0), 0); await tunggu(.6); utama.tekan("naik"); await tunggu(4.2); p.taruh(Vector3(196, 0, 53.6), 2.56); utama.yaw = 2.56 - PI / 2; lama = 4.5; aksi = func(t: float) -> void: p.gas = 1.0 if t < 2.2 else 0.0; p.masukan = Vector2(sin(t * 3.2) * .8, 0) if t > .8 else Vector2.ZERO; p.rem_ = 1.0 if t > 3.0 else 0.0
	var fps := int(OS.get_environment("FILM")) if OS.has_environment("FILM") else 12
	for i in int(lama * fps):
		aksi.call(i / float(fps))
		for f in 60 / fps: await get_tree().physics_frame
		if sisi != Vector3.ZERO: utama.set_process(false); utama.kamera.fov = 27 if w.begins_with("lari") else 38; utama.kamera.look_at_from_position(p.global_position + sisi, p.global_position + Vector3(0, .85, 0))
		RenderingServer.render_loop_enabled = true; await RenderingServer.frame_post_draw; RenderingServer.render_loop_enabled = false; get_viewport().get_texture().get_image().save_jpg("%s_%s_%03d.jpg" % [k, w, n]); n += 1
