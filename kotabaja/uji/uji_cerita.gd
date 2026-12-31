extends Node
## Uji cerita. -- ujicerita naskah | -- ujicerita main <pilihan 0..3>  : dimainkan dari awal sampai tamat, naik motor lewat garis petunjuk
var t: Node; var c: Cerita; var u: Node; const B := "user://uji_cerita_%s.json"
func main_(m: String, a: String) -> void:
	u = t.utama; c = u.cerita; c.berkas = B % ("foto" + str(OS.get_process_id()) if m.begins_with("fo") or m.begins_with("fi") else m + a)
	if m == "naskah": _naskah(); _naskah2(); _simpanan()
	elif m.begins_with("fotolas="): await _foto_las(m.substr(8))
	elif m == "las": _las_hitung(); await _las_sentuh()
	elif m == "bab2": var z := a.split(","); bab = 2; await _main(int(z[0]), int(z[1]) if z.size() > 1 else 0, int(z[2]) if z.size() > 2 else 0)
	elif m == "main": var z := a.split(","); await _main(int(z[0]), int(z[1]) if z.size() > 1 else 0, int(z[2]) if z.size() > 2 else 0)
	elif m == "sentuh": await _sentuh(a)
	elif m.begins_with("foto="): await _foto(m.substr(5), a.split("/"))
	elif m.begins_with("film="): await _foto(m.substr(5), a.split("/"), true)
	for x in ["", ".bak", ".tmp"]: if FileAccess.file_exists(c.berkas + x): DirAccess.remove_absolute(c.berkas + x)
## semua cabang tiap percakapan dijalani dengan setiap nilai peubah yang mungkin
func _naskah() -> void:
	var R := Dialog.periksa(c.D); t.cek("naskah utuh", R.is_empty(), R); var rusak: Dictionary = c.D.duplicate(true); rusak.dialog.pagi[5].p[0].ke = "ngawur"; t.cek("pemeriksa mengenali naskah rusak", Dialog.periksa(rusak).size() > 0)
	var S := [c.D["var"].duplicate(true)]; var jalur := 0; var aneh := []; var akhir := {}   # keadaan cerita unik, maju per langkah
	for l in c.D.langkah:
		for kunci in ["id", "akhir"]:
			if not l.has(kunci): continue
			var N := {}
			for V in S:
				if not Dialog.benar(V, l.get("if")): _simpan_ujung(N, V); continue
				var antre := [[0, V, 0]]
				while antre.size():
					var z: Array = antre.pop_back(); var i: int = z[0]; var W: Dictionary = z[1]; var G: Array = c.D.dialog[l[kunci]]
					while i < G.size() and not Dialog.benar(W, G[i].get("if")): i += 1
					if i >= G.size() or z[2] > 60: if z[2] > 60: t.cek("percakapan berputar: " + l[kunci], false)
					if i >= G.size() or z[2] > 60: jalur += 1; _simpan_ujung(N, _ringkas(W)); continue
					W = W.duplicate(); _pasang(W, G[i].get("set")); var P: Array = G[i].get("p", []).filter(func(p): return Dialog.benar(W, p.get("if"))); if G[i].has("p") and P.is_empty(): t.cek("jalan buntu: " + l[kunci], false); continue
					for p in (P if P.size() else [G[i]]):
						var X := W.duplicate(); if P.size(): _pasang(X, p.get("set"))
						var ke: String = p.get("ke", ""); var j: int = i + 1 if ke == "" else (99999 if ke == "fin" else range(G.size()).filter(func(q): return G[q].get("id", "") == ke)[0]); antre.append([j, X, z[2] + 1])
			S = N.values()
	for V in S: c.V = V; akhir[c.gelar()] = akhir.get(c.gelar(), 0) + 1; aneh += [V] if V.uang < 0 or V.calo == "" or V.rara == "" or V.ormas == "" else []
	t.cek("akhir cerita wajar", aneh.is_empty(), [aneh.size(), aneh.slice(0, 1)])
	t.cek("semua jalan cerita sampai akhir", S.size() > 100, "%d jalur percakapan, %d keadaan akhir" % [jalur, S.size()]); t.cek("kelima julukan akhir bisa didapat", akhir.size() == 5, akhir)
## bab 2: semua jalur, dengan nilai las bagus, sedang, dan jelek
func _naskah2() -> void:
	c.muat(2); var R := Dialog.periksa(c.D); t.cek("bab 2: naskah utuh", R.is_empty(), R); var jalur := 0; var ujung := {}; var takdir := {}; var S := []; var aneh := []
	for ca in ["terima", "rekam", "tantang", "tolak"]: for ra in ["kasih", "tahan", "tolak"]: for ug in [100000, 900000]: var V: Dictionary = c.D["var"].duplicate(true); V.merge({"calo": ca, "rara": ra, "uang": ug, "bukti": 3, "nama": 60}, true); S.append(V)
	for l in c.D.langkah:
		if l.j == "las":
			var B := []
			for V in S:
				if not Dialog.benar(V, l.get("if")): B.append(V); continue
				for n in [30, 60, 90]: var W: Dictionary = V.duplicate(); W["las" if l.mode == "tes" else "latih"] = n; B.append(W)
			S = B
		if not l.has("id"): continue
		var N := {}
		for V in S:
			if not Dialog.benar(V, l.get("if")): N[JSON.stringify(V)] = V; continue
			var antre := [[0, V, 0]]
			while antre.size():
				var z: Array = antre.pop_back(); var i: int = z[0]; var W: Dictionary = z[1]; var G: Array = c.D.dialog[l.id]
				while i < G.size() and not Dialog.benar(W, G[i].get("if")): i += 1
				if i >= G.size() or z[2] > 60: jalur += 1; if z[2] > 60: t.cek("percakapan berputar: " + l.id, false)
				if i >= G.size() or z[2] > 60: W = W.duplicate(); W.nama = 60; W.koneksi = 0; W.bukti = 3; W.uang = 900000 if W.uang >= 750000 else 100000; N[JSON.stringify(W)] = W; continue
				W = W.duplicate(); _pasang(W, G[i].get("set")); var P: Array = G[i].get("p", []).filter(func(p): return Dialog.benar(W, p.get("if"))); if G[i].has("p") and P.is_empty(): t.cek("jalan buntu: " + l.id, false); continue
				if W.uang < 0: aneh.append(l.id)
				for p in (P if P.size() else [G[i]]):
					var X := W.duplicate(); if P.size(): _pasang(X, p.get("set"))
					var ke: String = p.get("ke", ""); var j: int = i + 1 if ke == "" else (99999 if ke == "fin" else range(G.size()).filter(func(q): return G[q].get("id", "") == ke)[0]); antre.append([j, X, z[2] + 1])
		S = N.values()
	for V in S:
		c.V = V; ujung[c.gelar()] = ujung.get(c.gelar(), 0) + 1; var E: Array = u.takdir.D.filter(func(e): return e.bab == 2 and e.has("syarat") and Dialog.benar(u.takdir.nilai(), e.syarat)).map(func(e): return e.id); var kk := "%s/%s" % [V.jalur, V.kerja]; takdir[kk] = E
		if V.jalur == "" or V.kerja == "" or V.yuda == "" or E.size() > 1 or (V.kerja == "ya" and V.lulus != 1): aneh.append([V.jalur, V.kerja, V.yuda, E])
	t.cek("bab 2: akhir wajar, paling banyak satu ending", aneh.is_empty(), aneh.slice(0, 3)); t.cek("bab 2: kelima julukan bisa didapat", ujung.size() == 5, [ujung, "%d percakapan, %d keadaan" % [jalur, S.size()]])
	var L := {}; for k in takdir: for e in takdir[k]: L[e] = true
	t.cek("bab 2: tiga ending bisa dicapai", L.size() == 3, takdir); c.muat(1)
## robot ngelas: jago = sekecil apa selisih yang dibiarkan
static func _atur(l: Las, jago: bool, f: int) -> void:
	if l.fase != "las": return
	l.paksa = [l.jarak > 3.2 + l.vj * -.12, l.kolam > 1.02] if jago else [f / 34 % 2 == 0, f / 50 % 4 != 0]
func _las_hitung() -> void:   # hitungan murni tanpa layar: orang teliti lulus, orang asal tidak, arus dan kerak berpengaruh
	var L := {}
	for z in [["teliti", true, 0, true], ["asal", false, 0, true], ["arus salah", true, 40, true], ["kerak dibiarkan", true, 0, false]]:
		var J := []
		for ulang in 6:
			var l := Las.new(); l.u = u; l.tes = true; l.daftar = [0, 1, 2]; for k in 3: l.R.append([]); for i in Las.N: l.R[k].append([0.0, 0.0, 0.0, 0.0])
			l._acak.seed = 100 + ulang
			for k in 3:
				l.ke = k; l.arus = Las.ARUS[k][0] + 5 + z[2]; l.fase = "las"; l.x = 0; l.jarak = 3.2; l.vj = 0; l.kolam = .9; l.laju = 0; l._px = -1; l.catat[k] = {"n": 0, "j": 0.0, "k": 0.0, "lengket": 0, "jebol": 0, "undercut": 0, "porositi": 0, "numpuk": 0, "arus": l.arus, "kerak": 0.0 if z[3] else 1.0}
				var f := 0; while l.x < 1.0 and f < 60 * 90: f += 1; _atur(l, z[1], f); l.set_meta("f", f); _satu(l)
			J.append(l.nilai()); l.free()
		J.sort(); L[z[0]] = J
	t.cek("las: teliti selalu lulus", L.teliti[0] >= 80, L); t.cek("las: asal tidak lulus", L.asal[-1] < 70); t.cek("las: arus salah menurunkan nilai", L["arus salah"][3] < L.teliti[3] - 4); t.cek("las: kerak menurunkan nilai", L["kerak dibiarkan"][3] <= L.teliti[3] - 8)
func _satu(l: Las) -> void: l.uji = true; l.langkah(1.0 / 60.0)
func _foto_las(k: String) -> void:
	var l := Las.buka(u, true); await t.tunggu(.8); await _jepret(k + "_setel")
	for z in 3:
		var l0 := l.lapis(); l.arus = Las.ARUS[l0][0] + 5; l._mulai(); var f := 0; var foto := false
		l.set_physics_process(false)
		while l.fase == "las" and f < 60 * 60:
			f += 1; if f % 24 == 0: await get_tree().process_frame
			if l.fase != "las": break
			l.langkah(1.0 / 60); l._process(1.0 / 60); _atur(l, not (l.x > .45 and l.x < .7 and z == 2), f); if l.x > .55 and not foto: foto = true; await _jepret(k + "_las%d" % z)
		await t.tunggu(.6); if z == 2: await _jepret(k + "_kerak"); for i in 12: l.ketok(12 + i * 7.0)
		if z == 2: await t.tunggu(.5); await _jepret(k + "_separuh")
		for i in 40: l.ketok(12 + i * 3.4)
		await t.tunggu(1.0); if l._panel and l.fase == "ketok": l._panel.visible = false; await _jepret(k + "_bersih%d" % z); l._panel.free(); l._sesudah_ketok()
	await t.tunggu(.5); await _jepret(k + "_hasil"); l.tutup()
func _jepret(n: String) -> void:
	RenderingServer.render_loop_enabled = true
	for f in 2: await RenderingServer.frame_post_draw
	get_viewport().get_texture().get_image().save_png(n + ".png"); RenderingServer.render_loop_enabled = false
func _las_sentuh() -> void:   # dimainkan pakai dua jempol di layar
	var R := get_viewport().get_screen_transform()
	for tes in [false, true]:
		var l := Las.buka(u, tes); c.las = l; var N := [-1]; l.beres.connect(func(n): N[0] = n; c.las = null); await t.tunggu(.4); var f := 0; var ada := {}; var turun := false; var jalan := false
		while N[0] < 0 and f < 60 * 160:
			await get_tree().process_frame; f += 1; ada[l.fase] = true
			if l.fase == "setel":
				var B := _tombol(l); if B.size() < 3: continue
				var a: Array = Las.ARUS[l.lapis()]; if l.arus > a[1]: await _ketuk(_tengah(B[0]))
				elif l.arus < a[0]: await _ketuk(_tengah(B[1]))
				else: await _ketuk(_tengah(B[2]))
			elif l.fase == "las":
				var a: bool = l.jarak > 3.2; var b: bool = l.kolam > 1.0
				if a != turun: turun = a; await t.jari(0, R * Vector2(200, l.size.y - 60), a)
				if b != jalan: jalan = b; await t.jari(1, R * Vector2(1080, l.size.y - 60), b)
			elif l.fase == "ketok":
				turun = false; jalan = false; for k in 24: if l.kerak[k] > 0: await _ketuk(Vector2((Las.TEPI.x + (k + .5) / 24 * (Las.TEPI.y - Las.TEPI.x)) / 160.0 * l.size.x, l.size.y / 2)); break
				var s := 0.0; for k in l.kerak: s += k
				if s == 0: var B := _tombol(l); await _ketuk(_tengah(B[0])); await t.tunggu(.2)
			elif l.fase == "selesai": await t.tunggu(.2); var B := _tombol(l); await _ketuk(_tengah(B[0])); await t.tunggu(.3)
		t.cek("las %s dimainkan dengan sentuhan" % ("tes" if tes else "latihan"), N[0] >= 60 and ada.size() == 4, [N[0], ada.keys(), f]); await t.tunggu(.3); t.cek("kembali ke permainan", u.kontrol.visible and not c.kunci())
## uang dan angka digabung kasar supaya jumlah keadaan tetap kecil; pilihan cerita tetap utuh
func _ringkas(V: Dictionary) -> Dictionary: var W := V.duplicate(); W.uang = 25000 if W.uang >= 25000 else W.uang; W.koneksi = 0; W.sikap = ""; W.bintang = 5.0; return W
## keadaan yang hanya beda nama baik: simpan yang tertinggi dan terendah
func _simpan_ujung(N: Dictionary, V: Dictionary) -> void:
	var k := V.duplicate(); k.erase("nama"); var j := JSON.stringify(k); if not N.has(j + "a") or N[j + "a"].nama < V.nama: N[j + "a"] = V
	if not N.has(j + "b") or N[j + "b"].nama > V.nama: N[j + "b"] = V
func _pasang(V: Dictionary, s) -> void: var d := Dialog.new(); d.V = V; d.terapkan(s); d.free()
func _simpanan() -> void:
	var f := B % "tulis"; var a := {"versi": 1, "bab": 1, "langkah": 7, "tamat": false, "malam": true, "var": {"uang": 105000, "ormas": "rekam"}, "pos": [1.5, 0, -2.25, .5], "motor": null}; var b := a.duplicate(true); b.langkah = 9
	t.cek("simpanan versi 1 dipindah", Cerita._pindahkan({"versi": 1, "langkah": 15, "var": {}}).langkah == 17 and c.D.langkah[17].get("siapa", "") == "ningsih" and Cerita._pindahkan({"versi": 1, "langkah": 25, "var": {}}).langkah == 28 and c.D.langkah[28].j == "tamat")
	t.cek("simpan dua kali", Cerita.tulis(f, a) == OK and Cerita.tulis(f, b) == OK); var d := Cerita.baca(f); t.cek("simpanan terbaca utuh", int(d.langkah) == 9 and d["var"].uang == 105000 and d["var"].ormas == "rekam" and d.pos == [1.5, 0.0, -2.25, .5] and d.malam)
	var w := FileAccess.open(f, FileAccess.WRITE); w.store_string("{\"versi\": 1, \"lang"); w.close(); t.cek("berkas terpotong: pakai cadangan", int(Cerita.baca(f).get("langkah", -1)) == 7)
	b.versi = 99; w = FileAccess.open(f, FileAccess.WRITE); w.store_string(JSON.stringify(b)); w.close(); t.cek("simpanan versi lebih baru tidak dipaksa", int(Cerita.baca(f).get("langkah", -1)) == 7)
	for x in ["", ".bak", ".tmp"]: if FileAccess.file_exists(f + x): DirAccess.remove_absolute(f + x)
	t.cek("tidak ada simpanan = kosong", Cerita.baca(f).is_empty())
## -- ujicerita foto=<awalan> "nama,langkah,ketukan[,s|m][,detik]/..." : gambar adegan apa adanya di layar HP; langkah -1 = menu, 99 = tamat
## film=<awalan> : sama, tapi [detik] detik direkam tiap gambar (jalankan dengan --fixed-fps 30); percakapan maju sendiri dan motor jalan sendiri
func _foto(k: String, L: PackedStringArray, film := false) -> void:
	var p: Pemain = u.pemain; u.atur.mutu = 2
	for l in L:
		var b := l.split(","); var n := int(b[1]); var ket := int(b[2]); RenderingServer.render_loop_enabled = not film
		c.bebas(); for x in [c.kartu, c.menu]: if x: x.queue_free()
		if "babdua" in OS.get_cmdline_user_args(): c.muat(2)
		c.kartu = null; c.menu = null; c.dlg.visible = false; c.layan.visible = false; u.kontrol.visible = true
		u.atur.malam = b.size() > 3 and b[3] == "m"; u.terapkan(); c.V = c.D["var"].duplicate(true); c.V.merge({"ormas": "bayar", "utang": "catat", "nota": "foto", "uang": 105000, "amplop": "antar", "calo": "rekam", "rara": "tahan"}, true); c.aktif = true; c.tamat = false; if c.nobab == 2: c.V.merge({"kedok": 1, "jalur": "tes", "las": 88, "latih": 74, "yuda": "bantu"}, true); if int(b[1]) == 17: c.V.calo = "tolak"
		if n == -1: c.aktif = false; c.buka_menu()
		else:
			n = mini(n, c.D.langkah.size() - 1); var s: Dictionary = c.D.langkah[n]; var tt = null
			if s.j in ["layani", "datang"]: tt = c.titik(["toko", "kasir"])
			elif s.has("bonceng"): tt = [20.0, .0, -31.5, PI]
			elif s.has("di") or s.has("ke"): tt = c.titik(s.get("di", s.get("ke")))
			else:
				for i in range(n, -1, -1): if c.D.langkah[i].has("di"): tt = c.titik(c.D.langkah[i].di); break
			if tt:
				var q := Vector3(tt[0], tt[1], tt[2]); var h: float = tt[3] + PI / 2; if s.has("di"): q += Vector3(sin(h), 0, cos(h)) * 1.35; h += PI
				u.dunia.siapkan(Vector2(q.x, q.z), 640.0); c._taruh(q, h); u.urus_parkir(Vector2(q.x, q.z), 10)
			if s.has("motor") and (s.get("atas", false) or s.has("bonceng")) and tt: c._motor_di(p.global_position + Vector3(cos(p.hadap), 0, -sin(p.hadap)) * 1.1, p.hadap - PI / 2); await t.tunggu(.3); u.tekan("naik"); await t.tunggu(3.8)
			c.i = n - 1; c._maju()
			if s.j == "layani" or s.j == "datang": await t.tunggu(7.0)
		await t.tunggu(1.2)
		for i in ket: if c.dlg.visible and c.dlg._pilihan.is_empty(): c.dlg.maju(); await t.tunggu(.15); c.dlg.maju(); await t.tunggu(.15)
		if film:
			RenderingServer.render_loop_enabled = true; var N := int(float(b[4]) * 30)
			for f in N:
				if c.dlg.visible and c.dlg._pilihan.is_empty() and f % 62 == 61: c.dlg.maju(); c.dlg.maju()
				if c.layan.visible and f % 11 == 10: await _layani(0)
				if p.motor and not c.kunci(): _setir(p)
				await RenderingServer.frame_post_draw; get_viewport().get_texture().get_image().save_jpg("%s_%s_%04d.jpg" % [k, b[0], f], .92)
			p.gas = 0; p.masukan = Vector2.ZERO; print("film ", b[0], " ", N, " langkah ", c.i); continue
		await t.tunggu(float(b[4]) if b.size() > 4 else 1.5)
		for f in 3: await RenderingServer.frame_post_draw
		get_viewport().get_texture().get_image().save_png("%s_%s.png" % [k, b[0]]); print("foto ", b[0], " langkah ", c.i, " dlg ", c.dlg.visible, " saran ", c.saran, " bab ", c.bab)
const L_TENGAH := Vector2(640, 300)
## ketukan jari sungguhan (InputEventScreenTouch) seperti di HP, bukan memanggil fungsi: menu, kartu judul, percakapan, pilihan, meja kasir
func _ketuk(p: Vector2, d := .07) -> void:
	var L := get_viewport().get_screen_transform() * p; await t.jari(0, L, true); await t.tunggu(d); await t.jari(0, L, false); await t.tunggu(.05)
func _tengah(k: Control) -> Vector2: return k.get_global_rect().get_center()
func _tombol(k: Node) -> Array: return k.find_children("*", "Button", true, false).filter(func(b): return b.is_visible_in_tree())
func _sentuh(ukuran: String) -> void:   # "2712x1220" = bentuk layar HP
	if ukuran: get_window().size = Vector2i(int(ukuran.split("x")[0]), int(ukuran.split("x")[1])); await t.tunggu(.3)
	print("layar ", get_window().size, " ukuran ", get_viewport().get_visible_rect().size)
	c.bebas(); c.buka_menu(); await t.tunggu(.5); var M := _tombol(c.menu); t.cek("menu: ada tombol", M.size() == 4 and M[-1].text == "Credit", M.size()); await _ketuk(_tengah(M[0])); await t.tunggu(.8); t.cek("menu: Mulai membuka layar bikin tokoh", u.pilih_ is Pencipta); if u.pilih_ is Pencipta: await _ketuk(_tengah((u.pilih_ as Pencipta).laci.tutup_))
	await t.tunggu(.8)
	t.cek("menu: ketuk Mulai Bab 1", c.menu == null and c.kartu != null and c.aktif); await t.tunggu(1.0); await _ketuk(Vector2(640, 300)); await t.tunggu(.6)
	t.cek("kartu judul: ketuk membuka percakapan", c.kartu == null and c.dlg.visible, c.i)
	for q in [Vector2(640, 300), Vector2(640, 650), Vector2(120, 600), Vector2(1200, 60)]:   # di mana pun di layar, termasuk di atas kotak teks
		await t.tunggu(3.0); var i0: int = c.dlg._i; var l0 := c.i; await _ketuk(q); await t.tunggu(.4); t.cek("ketuk di %s memajukan percakapan" % q, c.dlg._i != i0 or c.i != l0, [c.dlg._i, c.i, c.dlg.visible])
	var k: Kontrol = u.kontrol; var p: Pemain = u.pemain; var f := 0
	while c.dlg.visible and f < 60: f += 1; await _ketuk(_tengah(c.dlg.baris.get_child(0)) if c.dlg._pilihan.size() else L_TENGAH); await t.tunggu(.3)
	await t.tunggu(.5); t.cek("sesudah percakapan bisa main lagi", c.i == 2 and k.visible and not c.kunci(), [c.i, f]); var a := p.global_position; var R := get_viewport().get_screen_transform()
	await t.jari(0, R * Vector2(200, 560), true); await t.geser(0, R * Vector2(200, 470), Vector2(0, -90)); await t.tunggu(1.0); await t.jari(0, R * Vector2(200, 470), false); t.cek("stik jalan di tengah cerita", p.global_position.distance_to(a) > .5, p.global_position.distance_to(a))
	await _ketuk(k.tombol.atur[0]); await t.tunggu(.2); t.cek("tombol menu saat cerita", u.panel.visible); var B := _tombol(u.panel).filter(func(b): return b.text == "Buka menu cerita"); await _ketuk(_tengah(B[0])); await t.tunggu(.3); t.cek("buka menu cerita", c.menu != null and not u.panel.visible)
	M = _tombol(c.menu); t.cek("ada Lanjut cerita", M.size() == 5 and M[0].text == "Lanjut cerita", M.map(func(b): return b.text)); await _ketuk(_tengah(M[0])); await t.tunggu(.5); t.cek("ketuk Lanjut cerita", c.menu == null and c.aktif and c.i == 2 and not c.kunci(), c.i)
	c.orang.clear(); var z: Array = c.titik(["toko", "motor"]); p.taruh(Vector3(z[0], z[1], z[2]), 0); c.V.merge({"ormas": "bayar", "utang": "catat", "nota": "foto"}, true); c._motor_di(p.global_position + Vector3(1.0, 0, 1.0), z[3]); c.i = 13; c._maju(); u.lalu.atur(0); await t.tunggu(.6)   # tanpa lalu lintas: yang diuji tombolnya, bukan tabrakan
	t.cek("tombol Naik ada", k.tombol.has("naik")); await _ketuk(k.tombol.naik[0]); await t.tunggu(5.0); t.cek("ketuk Naik: di atas motor", p.motor != null and p.urusan == "", p.urusan); a = p.global_position
	await t.jari(1, R * k.tombol.gas[0], true); await t.tunggu(1.6); await t.jari(1, R * k.tombol.gas[0], false); t.cek("tahan GAS: motor jalan", p.global_position.distance_to(a) > 2, p.global_position.distance_to(a)); await t.jari(1, R * k.tombol.rem[0], true); await t.tunggu(1.5); await t.jari(1, R * k.tombol.rem[0], false); await _ketuk(k.tombol.turun[0]); await t.tunggu(3.5); t.cek("ketuk Turun", p.motor == null)
	c.i = c.D.langkah.size() - 2; c._maju(); await t.tunggu(.5); M = _tombol(c.kartu); await _ketuk(_tengah(M[-1])); await t.tunggu(.4); t.cek("layar tamat: Jelajah bebas", c.kartu == null and k.visible and not c.kunci())
	c.buka_menu(); await t.tunggu(.4); M = _tombol(c.menu); t.cek("menu: Mulai Bab 2 muncul sesudah bab 1 tamat", M[0].text == "Mulai Bab 2: Tes Las", M.map(func(b): return b.text)); c.V.calo = "rekam"; if c.V.rara == "": c.V.rara = "lapor"
	c.simpan(); u.nasib.beku = false; var u0: float = c.V.uang; await _ketuk(_tengah(M[0])); await t.tunggu(1.4); t.cek("bab 2 mulai: hari Kamis, pilihan dibawa", c.nobab == 2 and c.kartu != null and c.aktif and u.nasib.nama_hari() == "Kamis" and c.V.ormas == "bayar" and c.V.uang == u0, [c.nobab, u.nasib.nama_hari(), c.V.ormas, c.V.uang, u0]); await _ketuk(L_TENGAH); await t.tunggu(.6); t.cek("bab 2: percakapan pertama", c.dlg.visible and int(Cerita.baca(c.berkas).bab) == 2)
	c.V.nama = 11; c.simpan(); c.mulai_bab(2); await t.tunggu(.5); t.cek("ulang bab 2: bekalnya kembali seperti di awal bab", c.V.nama != 11 and c.V.mula.bab == 2, [c.V.nama, c.V.mula])
var bab := 1
var jejak := "jejak" in OS.get_cmdline_user_args()
func _main(n: int, awal := 0, henti := 0) -> void:   # "1" = dari awal; "1,0,13" = berhenti sesudah langkah 13; "1,14" = pilihan ke-1 mulai langkah 14, di tempat langkah sebelumnya
	var p: Pemain = u.pemain; u.lalu.atur(0); c.urut_tetap = ["ABC", "BAC", "BCA", ""][n]
	if bab == 1: c.baru()
	else: c.bebas(); c.V.merge({"calo": ["terima", "tolak", "rekam", "tantang"][n], "rara": ["kasih", "tahan", "tolak", "kasih"][n], "uang": 180000, "nama": 60, "bukti": 3}, true); c.mulai_bab(2)
	if awal:
		c.tutup_kartu(); c.dlg.visible = false; u.kontrol.visible = true; c.V.merge({"ormas": "bayar", "utang": "catat", "nota": "foto", "uang": 105000}, true); var s: Dictionary = c.D.langkah[awal - 1]; var tt := c.titik(s.get("di", s.get("ke", ["toko", "motor"]))); p.taruh(Vector3(tt[0], tt[1], tt[2]), 0)
		c._motor_di(p.global_position + Vector3(1.0, 0, 1.0), 0); c.i = awal - 1; c._maju()
	var bingkai := 0; var lama := 0; var li := -1; var dilihat := []; var tempuh := 0.0; var total := 0.0; var dari := Vector3.ZERO; var diam := 0; var uji_lanjut := 0; var mundur := 0; var kali := 0
	while not c.tamat and bingkai < 60 * 1500:
		await get_tree().physics_frame; bingkai += 1; lama += 1; if bingkai % 60 == 1: u.lalu.atur(0)   # lalu lintas diuji sendiri
		if henti and c.i >= henti: t.cek("sampai langkah %d, pilihan ke-%d" % [henti, n + 1], true, "%.1f menit main, cerita %s, acak %s" % [bingkai / 3600.0, order_cerita, order_acak]); return
		if c.i != li:
			li = c.i; lama = 0; dilihat.append(li); dari = p.global_position; diam = 0
			if li % 4 == n % 4 and c.L().j in ["bicara", "pergi"] and p.motor == null and not c.kunci():   # keluar dari cerita lalu lanjut dari simpanan
				var V0 := JSON.stringify(c.V); var i0 := c.i; c.bebas(); await t.tunggu(.2); var ok := c.lanjut(); t.cek("lanjut dari simpanan, langkah %d" % i0, ok and c.i == i0 and JSON.parse_string(JSON.stringify(c.V)) == JSON.parse_string(V0) and p.global_position.distance_to(dari) < 1.0, p.global_position.distance_to(dari)); uji_lanjut += 1
		if jejak and bingkai % 60 == 0: print("jejak ", Time.get_ticks_msec(), " ", c.i, " ", c.L().j, " d", c.dlg.visible, c.kartu != null, " j", c.jarak, " ", c.saran, " u", p.urusan, p.udara, " ", p.global_position, " ", snappedf(p.laju, .1), " ", Array(c.lintas).slice(1, 4))
		if lama > 60 * 330: t.cek("macet di langkah %d %s" % [c.i, c.L().j], false, [p.global_position, c.tuju, c.saran, c.bab, p.urusan]); return
		if c.kartu and lama > 40: await _ketuk(L_TENGAH)
		elif c.kartu: pass
		elif c.las:
			if c.las.fase == "las": _atur(c.las, n < 3, lama)
			elif bingkai % 12 == 0:
				var B := _tombol(c.las); var a: Array = Las.ARUS[c.las.lapis()]
				if c.las.fase == "setel" and B.size() >= 3: await _ketuk(_tengah(B[0 if c.las.arus > a[1] else (1 if c.las.arus < a[0] else 2)]))
				elif c.las.fase == "ketok": for k in 24: if c.las.kerak[k] > 0: c.las.ketok(lerpf(Las.TEPI.x, Las.TEPI.y, (k + .5) / 24.0))
				if c.las.fase in ["ketok", "selesai"] and B.size(): await _ketuk(_tengah(B[0]))
		elif c.dlg.visible:
			p.masukan = Vector2.ZERO
			if bingkai % 22 == 0:
				if c.dlg._pilihan.size(): await _ketuk(_tengah(c.dlg.baris.get_child(n % c.dlg._pilihan.size())))
				else: await _ketuk([L_TENGAH, Vector2(640, 640), Vector2(90, 330)][bingkai % 3])   # di mana pun di layar
		elif c.layan.visible:
			if bingkai % 8 == 0: await _layani(n)
		elif u.pilih_:
			if bingkai % 30 == 2: await _ketuk(_tengah(_tombol(u.pilih_)[n % 3 if u.tarikan._kej.get("id", "") != "uangaman" else 0]))
		elif c.L().j == "keliling": await _keliling(p, bingkai)
		elif c.tuju != null:
			var s := c.L(); var kaki: bool = not s.has("motor")
			if s.j in ["layani", "datang"]:
				if c.jarak > 1.0: p.taruh(c.tuju, 0)
			elif kaki:
				if p.motor:
					p.laju = move_toward(p.laju, 0, .4); p.gas = 0
					if absf(p.laju) < 2.0 and p.urusan == "": u.tekan("turun")
				elif lama > 60 and p.urusan == "":
					var g := Vector3(cos(lama), 0, sin(lama)) * (.45 if s.j == "pergi" else .9); p.taruh(c.tuju + g, 0)
			elif p.motor == null:
				if p.urusan == "":
					if c.jarak < s.r: pass
					else:
						if c.motor.global_position.distance_to(p.global_position) > 1.8: p.taruh(c.motor.global_position + Vector3(1.0, .1, 1.0), 0)
						if bingkai % 30 == 0: u.tekan("naik")
			elif p.urusan == "":
				if s.j == "bicara" and not s.get("atas", false) and c.jarak < s.r: 
					p.gas = 0; if absf(p.laju) < 2: u.tekan("turun")
				elif mundur > 0: mundur -= 1; p.gas = 0; p.rem_ = 1; p.masukan = Vector2(1 if kali % 2 else -1, 0)
				else: _setir(p)
				diam = diam + 1 if absf(p.laju) < 1.1 and c.jarak > s.r and mundur <= 0 else 0
				if diam == 90: mundur = 75; kali += 1; print("mundur di ", p.global_position, " langkah ", c.i, " ", p.arah, " ", p.masukan)   # mundur sebentar seperti pemain, lalu jalan lagi
				if diam > 60 * 6 or kali > 12: t.cek("motor tersangkut, langkah %d" % c.i, false, [p.global_position, c.tuju, c.jarak, p.arah, p.masukan, p.gas, p.rem_, p.laju, p.get_slide_collision_count(), _yang_kena(p), Array(c.lintas).slice(0, 5)]); return
			if p.motor and p.global_position.y < -1.5: t.cek("jatuh dari peta", false, p.global_position); return
	t.cek("tamat, pilihan ke-%d" % (n + 1), c.tamat, "%d langkah, %.1f menit main, julukan \"%s\"" % [dilihat.size(), bingkai / 3600.0, c.gelar()]); t.cek("lanjut dari simpanan dicoba", uji_lanjut >= 1 or awal > 0, uji_lanjut)
	var W := {}; for k in ["uang", "nama", "koneksi", "bukti", "ormas", "utang", "nota", "amplop", "calo", "rara", "tepat", "bintang"]: W[k] = c.V[k]
	if bab == 2:
		for k in ["jalur", "kedok", "las", "latih", "ulang", "wiwin", "ikut", "lulus", "kerja", "yuda"]: W[k] = c.V[k]
		print(W); t.cek("bab 2 tersimpan", Cerita.baca(c.berkas).get("tamat", false) and int(Cerita.baca(c.berkas).bab) == 2); t.cek("layar akhir tampil", c.kartu != null); return
	print(W); t.cek("orderan cerita lengkap", order_cerita.size() == 3 or awal > 13, [c.V.urut, order_cerita, order_acak]); t.cek("uang masuk akal", c.V.uang > 60000 and c.V.uang < 900000, c.V.uang); var d := Cerita.baca(c.berkas); t.cek("tamat tersimpan", d.get("tamat", false)); t.cek("layar akhir tampil", c.kartu != null)
## cari orderan: naik motor, jalan sampai ada yang masuk, lalu jemput dan antar
func _keliling(p: Pemain, f: int) -> void:
	var R: Tarikan = u.tarikan
	if jejak and f % 120 == 0: print("K ", R.fase, " ", R.pancing, "/", R.butuh, " ", R.online, " ", p.motor, " ", p.urusan, " ", p.global_position, " ", R.bisa(p.motor), " ", c.motor.global_position)
	if p.motor == null:
		if p.urusan == "" and f % 30 == 0: p.taruh(c.motor.global_position + Vector3(1.0, .1, 1.0), 0); await t.tunggu(.3); u.tekan("naik")
	elif p.urusan != "": pass
	elif R.fase == "tawar":
		if R.O.cerita: order_cerita.append(R.O.t)
		else: order_acak.append(R.O.t)
		await t.tunggu(.3); await _ketuk(u.kontrol.tombol.ambil[0])
	elif R.fase == "": p.gas = 0; p.masukan = Vector2.ZERO; R.butuh = minf(R.butuh, 2.0)
	elif R.tuju != null and R.jarak > 6 and R.fase in ["jemput", "antar"]: p.gas = 0; p.laju = 0; p.global_position = R.tuju + Vector3(0, .1, 0); p.y = R.tuju.y; p.reset_physics_interpolation(); R._tob = 21.0; await t.tunggu(.4)
	else: p.gas = 0
var order_cerita := []; var order_acak := []
func _layani(n: int) -> void:
	var l := c.layan
	if l.tahap == "ambil":
		if n == 1 and l.salah == 0: await _ketuk(_tengah(l.T["sabun"])); return
		for k in l.minta: if l.ambil.get(k, 0) < int(l.minta[k]): await _ketuk(_tengah(l.T[k])); return
	else:
		var s := l.bayar - l.total - l.kembali; if n == 2 and l.salah == 0: await _ketuk(_tengah(l.T.kasih)); return   # sekali kurang
		if n == 3 and l.diam and l.kembali == 0: s += 10000   # kelebihan sepuluh ribu
		for q in [20000, 10000, 5000, 2000, 1000, 500]:
			while q <= s: await _ketuk(_tengah(l.T[str(q)])); s -= q
		await _ketuk(_tengah(l.T.kasih))
func _setir(p: Pemain) -> void:
	var L := c.lintas; if L.size() < 2: p.gas = .5 if c.jarak > c.L().r else 0.0; return
	var a := Vector2(p.global_position.x, p.global_position.z); var k := 0; var jd := 1e9
	for i in L.size() - 1: var q := Geometry2D.get_closest_point_to_segment(a, L[i], L[i + 1]); if a.distance_to(q) < jd - .01: jd = a.distance_to(q); k = i
	var maju := func(m: float) -> Vector2:
		var q := Geometry2D.get_closest_point_to_segment(a, L[k], L[k + 1]); var i := k
		while i < L.size() - 1:
			var d := q.distance_to(L[i + 1]); if d > m: return q.move_toward(L[i + 1], m)
			m -= d; i += 1; q = L[i]
		return L[L.size() - 1]
	var z: Vector2 = maju.call(3.2 + p.laju * .75) - a; var beda := wrapf(atan2(-z.y, z.x) - p.arah, -PI, PI); p.masukan = Vector2(clampf(-beda * 2.6, -1, 1), 0); var v := 17.0; var x: Vector2 = maju.call(24.0) - maju.call(12.0); var y: Vector2 = maju.call(40.0) - maju.call(26.0); v = minf(v, sqrt(55.0 / maxf(absf(x.angle_to(y)), .001))); v = minf(v, 2.0 + maxf(c.jarak - float(c.L().r) * .6, 0) * .5)
	p.gas = 1.0 if p.laju < v and absf(beda) < .6 or p.laju < 4 else 0.0; p.rem_ = 1.0 if p.laju > v + 1.5 or (absf(beda) > .7 and p.laju > 7) else 0.0
func _yang_kena(p: Pemain) -> Array:
	var L := []; for i in p.get_slide_collision_count(): var k := p.get_slide_collision(i); var m := Tabrakan.pemilik(k.get_collider()); L.append([k.get_collider(), m.jenis if m else "", m.global_position if m else Vector3.ZERO, k.get_normal(), k.get_position()])
	return L
