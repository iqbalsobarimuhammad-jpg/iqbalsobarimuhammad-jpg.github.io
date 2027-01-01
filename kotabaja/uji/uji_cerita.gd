extends Node
## Uji cerita. -- ujicerita naskah | las | hidup <jalan> kisah waktu | sentuh kisah waktu | foto=<awalan> "nama;id;ketukan;jam;pilihan/..." kisah
var t: Node; var c: Cerita; var u: Node; var K: Kisah; const B := "user://uji_cerita_%s.json"
func main_(m: String, a: String) -> void:
	u = t.utama; c = u.cerita; K = u.kisah; c.berkas = B % ("foto" + str(OS.get_process_id()) if m.begins_with("fo") or m.begins_with("fi") else m + a)
	if m == "naskah": _naskah(); _simpanan()
	elif m.begins_with("fotolas="): await _foto_las(m.substr(8))
	elif m == "las": _las_hitung(); await _las_sentuh()
	elif m == "hidup": await _hidup(a)
	elif m == "sentuh": await _sentuh(a if "x" in a else "")
	elif m.begins_with("foto="): await _foto(m.substr(5), a.split("/"))
	for x in ["", ".bak", ".tmp"]: if FileAccess.file_exists(c.berkas + x): DirAccess.remove_absolute(c.berkas + x)
# ---------------------------------------------------------------- naskah
const TANDA := ["==", "!=", ">=", "<=", "in"]; const KINI := ["hari", "jam", "hm", "total", "order", "tes_ini", "tes_lewat", "jauh"]; const HITUNG := ["garasi", "tangkap", "pingsan", "jual", "gelut"]
## peubah tak dikenal, tujuan hilang, tokoh tak dikenal, simpul yang tak pernah tercapai
func _salah(D: Dictionary) -> Array:
	var R := []; var ID := {"absen": 1, "mulai_kerja": 1}; for a in D.adegan + D.pesan: ID[a.id] = 1
	var isi := {}; for k in D["var"]: isi[k] = {D["var"][k]: 1} if D["var"][k] is String else {}   # nilai tulisan yang pernah dipasang
	var S := []; for G in D.dialog.values(): for n in G: for x in [n] + n.get("p", []): if x.get("set"): S.append(x["set"])
	for m in D.pesan: for x in [m] + m.get("balas", []) + ([m.telat] if m.has("telat") else []): if x.get("set"): S.append(x["set"])
	for s in S: for k: String in s:
		var n := k.trim_prefix("+"); if not D["var"].has(n): R.append("peubah tak dikenal " + k)
		elif s[k] is String and not s[k].begins_with("@"): isi[n][s[k]] = 1
	for g in Geng.G: isi.geng_tawar[g] = 1   # diisi skrip/geng.gd sesudah lolos dari polisi
	var syarat := func(L, di: String) -> void:
		if L == null: return
		for x in L:
			var k: String = x[0]; if x[1] not in TANDA: R.append(di + ": tanda " + str(x))
			if k.begins_with("sudah:") or k.begins_with("lama:"):
				if not ID.has(k.split(":")[1]): R.append(di + ": adegan tidak ada " + k)
			elif k in KINI or k in HITUNG: pass
			elif not D["var"].has(k): R.append(di + ": peubah " + k)
			else:
				for v in (x[2] if x[1] == "in" else [x[2]]):
					if v is String and not isi[k].has(v): R.append("%s: %s tidak pernah bernilai %s" % [di, k, v])
					if (v is String) != (D["var"][k] is String): R.append("%s: jenis nilai beda %s" % [di, x])
	var pakai := {}
	for a in D.adegan:
		syarat.call(a.get("if"), a.id); if a.cara not in ["temui", "toko", "order", "telepon", "pabrik"]: R.append(a.id + ": cara " + a.cara)
		if a.cara == "temui" and a.siapa != "bagas" and not D.jadwal.has(a.siapa): R.append(a.id + ": tidak punya jadwal " + a.siapa)
		for l in a.langkah:
			syarat.call(l.get("if"), a.id); for k in ["id", "akhir"]: if l.has(k): pakai[l[k]] = 1
			for k in ["siapa", "teman", "bonceng"]: if l.has(k) and not D.tokoh.has(l[k]): R.append(a.id + ": tokoh " + l[k])
			for o in l.get("obrolan", []): if not D.tokoh.has(o[0]): R.append(a.id + ": tokoh " + o[0])
			for k in ["di", "ke"]: if l.has(k) and l[k][0] is String and not u.dunia.D.tempat.get(l[k][0], {}).get("titik", {}).has(l[k][1]): R.append(a.id + ": tempat " + str(l[k]))
	for k in D.jadwal: for j in D.jadwal[k]: syarat.call(j.get("if"), "jadwal " + k); if j.di[0] is String and not u.dunia.D.tempat.get(j.di[0], {}).get("titik", {}).has(j.di[1]): R.append("jadwal %s: tempat %s" % [k, j.di])
	for k in D.obrol: for o in D.obrol[k]: syarat.call(o.get("if"), o.id); pakai[o.id] = 1
	for m in D.pesan: syarat.call(m.get("if"), m.id); for b in m.get("balas", []): syarat.call(b.get("if"), m.id)
	for a in D.agenda + D.takdir: syarat.call(a.get("if", a.get("syarat")), a.id)
	for n in D.dialog:
		var G: Array = D.dialog[n]; if not pakai.has(n): R.append("dialog tak terpakai: " + n)
		var id := {}; for i in G.size(): if G[i].has("id"): id[G[i].id] = i
		var sampai := {}; var antre := [0]
		while antre.size():
			var i: int = antre.pop_back(); if i >= G.size() or sampai.has(i): continue
			sampai[i] = 1; var s: Dictionary = G[i]; syarat.call(s.get("if"), n); if not D.tokoh.has(s.s): R.append(n + ": tokoh " + s.s)
			if s.has("m") and s.m not in ["senang", "ramah", "marah", "sedih", "kaget", "heran", "sinis", "tegang"]: R.append(n + ": raut " + s.m)
			if s.t == "" and not s.has("p"): R.append(n + ": kosong")
			for p in s.get("p", []): syarat.call(p.get("if"), n)
			var T: Array = [s.get("ke", "")] if not s.has("p") else s.p.map(func(p): return p.get("ke", "")); if s.has("if"): T.append(s.get("lw", ""))
			for ke in T:
				if ke == "": antre.append(i + 1)
				elif ke == "fin": pass
				elif id.has(ke): antre.append(id[ke])
				else: R.append(n + ": tujuan " + ke)
		for i in G.size(): if not sampai.has(i): R.append("%s[%d]: tidak pernah tercapai" % [n, i])
	return R
## semua cabang tiap percakapan dijalani, dengan setiap campuran nilai yang ditanya percakapan itu
func _naskah() -> void:
	t.cek("Main Story terpasang", c.D.utama); var R := _salah(c.D); t.cek("naskah utuh", R.is_empty(), R.slice(0, 12)); var rusak: Dictionary = c.D.duplicate(true); rusak.dialog.ibu_pagi[3].p[0].ke = "ngawur"; t.cek("pemeriksa mengenali naskah rusak", _salah(rusak).size() > 0)
	var jalur := 0; var buntu := []; var panjang := 0; var minus := []
	for n in c.D.dialog:
		var G: Array = c.D.dialog[n]; var tanya := {}
		for s in G: for x in [s] + s.get("p", []): for y in (x["if"] if x.get("if") else []):
			var Q: Array = tanya.get_or_add(y[0], []); for v in _coba(y): if v not in Q: Q.append(v)
		var C := [{}]
		for k in tanya:
			var N := []; for x in C: for v in tanya[k]: var z: Dictionary = x.duplicate(); z[k] = v; N.append(z)
			if N.size() < 5000: C = N
		for x in C:
			var V: Dictionary = c.D["var"].duplicate(true); Dialog.kini = {"total": 1000.0, "hari": 5, "jam": 10.0, "hm": 5}
			for k: String in x:
				if k.begins_with("sudah:"):
					if x[k]: V.sudah[k.substr(6)] = 10.0
				elif k.begins_with("lama:"): V.sudah[k.substr(5)] = 1000.0 - x[k]
				elif k in KINI: Dialog.kini[k] = x[k]
				else: V[k] = x[k]
			for a in c.D.adegan + c.D.obrol.values().reduce(func(p, q): return p + q, []): if a.id == n and a.get("if"): for y in a["if"]: if y[0] == "uang" and y[1] == ">=": V.uang = maxf(V.uang, y[2])
			var antre := [[0, V, 0]]
			while antre.size():
				var z: Array = antre.pop_back(); var i: int = z[0]; var W: Dictionary = z[1]
				while i < G.size() and not Dialog.benar(W, G[i].get("if")): i = _ke(G, G[i].lw) if G[i].has("lw") else i + 1
				if i >= G.size(): jalur += 1; panjang = maxi(panjang, z[2]); continue
				if z[2] > 60: buntu.append(n + " berputar"); break
				W = W.duplicate(); _pasang(W, G[i].get("set")); var P: Array = G[i].get("p", []).filter(func(p): return Dialog.benar(W, p.get("if"))); if G[i].has("p") and P.is_empty() and n not in buntu: buntu.append(n)
				for p in (P if P.size() else [G[i]]):
					var X := W.duplicate(); var um: float = p.get("set", {}).get("+uang", 0) if p.get("set") else 0.0; if um < 0 and X.uang + um < 0 and n not in minus: minus.append(n)
					if P.size(): _pasang(X, p.get("set"))
					antre.append([_ke(G, p.get("ke", "")) if p.get("ke", "") != "" else i + 1, X, z[2] + 1])
	t.cek("tidak ada percakapan buntu", buntu.is_empty(), buntu); t.cek("pilihan yang butuh uang hanya muncul kalau uangnya cukup", minus.is_empty(), minus); print("jalur percakapan: ", jalur, ", terpanjang ", panjang, " baris")
func _ke(G: Array, k: String) -> int:
	for i in G.size(): if G[i].get("id", "") == k: return i
	return 99999
func _coba(y: Array) -> Array:   # nilai yang membuat satu syarat benar dan salah
	if y[1] == "in": return y[2] + ["lain"]
	if y[2] is String: return [y[2], "lain"]
	if y[2] is bool: return [true, false]
	return [y[2], y[2] - 1, y[2] + 1]
func _pasang(V: Dictionary, s) -> void: var d := Dialog.new(); d.V = V; d.terapkan(s); d.free()
func _simpanan() -> void:
	var f := B % "tulis"; var a := {"versi": Cerita.VERSI, "nasib": {}, "var": {"uang": 105000, "ormas": "tolak"}, "pos": [1.5, 0, -2.25, .5]}; var b := a.duplicate(true); b["var"].uang = 9
	t.cek("simpan dua kali", Cerita.tulis(f, a) == OK and Cerita.tulis(f, b) == OK); var d := Cerita.baca(f); t.cek("simpanan terbaca utuh", int(d["var"].uang) == 9 and d["var"].ormas == "tolak" and d.pos == [1.5, 0.0, -2.25, .5])
	var w := FileAccess.open(f, FileAccess.WRITE); w.store_string("{\"versi\": 1, \"lang"); w.close(); t.cek("berkas terpotong: pakai cadangan", int(Cerita.baca(f)["var"].uang) == 105000)
	for v in [4, 99]: b.versi = v; w = FileAccess.open(f, FileAccess.WRITE); w.store_string(JSON.stringify(b)); w.close(); t.cek("simpanan versi %d tidak dipaksa" % v, int(Cerita.baca(f)["var"].uang) == 105000)
	for x in ["", ".bak", ".tmp"]: if FileAccess.file_exists(f + x): DirAccess.remove_absolute(f + x)
	t.cek("tidak ada simpanan = kosong", Cerita.baca(f).is_empty())
	c.baru({"nama": "Uji"}); c.V["masa_depan"] = 7; c.V.uang = 77; c.simpan_bebas(); c.V.uang = 1; t.cek("lanjut dari simpanan", c.lanjut() and c.V.uang == 77 and c.V.gaya.nama == "Uji" and int(c.V.masa_depan) == 7)
	var utama: Dictionary = c.D; c.main(K.A.ibu_pagi); c.dlg.pilih(0); c.dlg.V.uang = 5; c.simpan_bebas(); t.cek("simpan di tengah adegan = keadaan sebelum adegan", int(Cerita.baca(c.berkas)["var"].uang) == 77 and utama == c.D); c.tinggalkan(); t.cek("urusan bisa ditinggalkan", not c.aktif and not c.kunci() and c.V.uang == 77 and not c.V.sudah.has("ibu_pagi"))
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
# ---------------------------------------------------------------- robot yang menjalani satu kehidupan
var mau := []; var nilai_las := 90; var jejak := "jejak" in OS.get_cmdline_user_args(); var ending := []; var macet := false
func _bugar() -> void: var N: Nasib = u.nasib; N.tenaga = 100; N.kenyang = 100; N.sehat = 100
func _kalimat() -> String: return c.dlg.isi.text
## membereskan apa saja yang sedang terbuka sampai pemain bebas lagi
func habiskan() -> void:
	var f := 0; var diam := 0
	while f < 60 * 240:
		f += 1; await get_tree().physics_frame; if f % 3: continue
		if u.takdir._main.size():
			if u.takdir._isi == null or f % 30: continue
			if u.takdir._n < u.takdir._main.e.naskah.size(): u.takdir._maju()
			else: ending.append(u.takdir._main.e.id); u.takdir._selesai(false); await t.tunggu(1.5)
			continue
		if c.las: var l: Las = c.las; c.las = null; l.queue_free(); u.kontrol.visible = true; l.beres.emit(nilai_las)
		elif c.dlg.visible:
			if c.dlg._tunggu > 0: continue
			if c.dlg._pilihan.size():
				var n := _pilih(c.dlg._pilihan.map(func(p): return p.t)); if jejak: print("   > ", c.dlg._pilihan[n].t)
				c.dlg.pilih(n)
			else:
				if jejak and c.dlg.isi.visible_characters < 0: print("  ", c.dlg.nama.text, ": ", _kalimat())
				c.dlg.maju()
		elif c.layan.visible: await _layani(0)
		elif u.pilih_:
			var T := _tombol(u.pilih_); if T.is_empty(): continue
			if u.pilih_ is Laci: (u.pilih_ as Laci).tutup(); continue
			var n := _pilih(T.map(func(b): return b.text)); if jejak: print("   [", T[n].text, "]")
			T[n].pressed.emit()
		elif c.aktif and c.tuju != null:
			var s := c.L()
			if s.j in ["layani", "datang"]:
				if c.jarak > 1.5: u.pemain.taruh(c.tuju, 0)
			elif s.has("bonceng") or s.get("dua", false):
				if u.pemain.motor == null: await naiki()
				if u.pemain.motor and c.jarak > s.r: u.pemain.laju = 0; u.pemain.global_position = c.tuju + Vector3(1.5, .1, 0); u.pemain.y = c.tuju.y; u.pemain.reset_physics_interpolation(); c._tob = 60.0; await t.tunggu(.3)
				u.pemain.gas = 0; u.pemain.laju = 0
			elif c.jarak > s.r or f % 90 == 0:
				if u.pemain.motor: u.pemain._lepas()
				u.pemain.taruh(c.tuju + Vector3(cos(f), 0, sin(f)) * minf(1.1, s.r * .5), 0); await t.tunggu(.1)
		elif c.aktif or u.tirai.color.a > .01: pass
		elif not K.shift.is_empty(): pass
		else:
			diam += 1; if diam > 8: return
			continue
		diam = 0
	macet = true; t.cek("robot macet", false, [c.aktif, c.adegan.get("id"), c.L(), c.dlg.visible, u.pilih_, c.saran, u.pemain.urusan, u.pemain.global_position, c.tuju])
func _pilih(T: Array) -> int:
	for m in mau: for i in T.size(): if m in T[i]: return i
	return 0
func naiki() -> void:
	var g: Dictionary = u.bengkel.G[0]; var m: Kendaraan = u.bengkel.K.get(g.id)
	if m == null: var q: Vector3 = u.pemain.global_position; g.p = [q.x + 1.2, q.y, q.z, 0.0]; await t.tunggu(1.5); m = u.bengkel.K.get(g.id)
	if m == null: t.cek("motor Bapak ada", false); return
	m.global_position = u.pemain.global_position + Vector3(1.0, 0, 0); m.reset_physics_interpolation(); u.pemain.naik(m); var n := 0
	while (u.pemain.motor == null or u.pemain.urusan != "") and n < 400: n += 1; await get_tree().physics_frame
func ke_waktu(hm: int, j: float) -> void:   # hari berikutnya yang harinya hm (-1 = kapan saja) jam j
	var N: Nasib = u.nasib; if not (N.jam >= j and N.jam < j + 2.0 and (hm < 0 or N.hari % 7 == hm)): N.ke_jam(j)
	while hm >= 0 and N.hari % 7 != hm: N.maju(24.0, "x")
	_bugar(); await t.tunggu(.7); await habiskan()
## menunggu di tempat sepi sampai semua pesan yang jatuh tempo masuk
func terima() -> void: for i in 3: K._sela = 0; await t.tunggu(.6); await habiskan()
func temui(id: String, hm: int, j: float) -> bool:
	if u.pemain.motor: u.pemain._lepas()
	await ke_waktu(hm, j); K.kini(); var P = K.letak(id); if P == null: t.cek("%s ada di tempatnya hari %d jam %s" % [id, u.nasib.hari % 7, j], false, c.D.jadwal[id]); return false
	var h: float = P[3] + PI / 2; u.pindah(Vector3(P[0], P[1], P[2]) + Vector3(sin(h), 0, cos(h)) * 1.4, 0); await t.tunggu(1.4)
	if u.pilih_: await habiskan()
	var a := K.aksi(); if a.size() and a[0] != "Ngobrol": a = K.lain
	if a.is_empty() or a[0] != "Ngobrol": t.cek("bisa ngobrol dengan " + id, false, [a, c.orang.keys(), K.dekat(), u.pemain.global_position, P, c.aktif, c.kunci()]); return false
	var L := K.cari("temui", id); if jejak: print("== ", id, " ", u.nasib.nama_hari(), " ", u.nasib.teks_jam(), " ", L[0].id if L.size() else "obrolan")
	a[1].call(); await habiskan(); return true
func balas(k: String, isi: String) -> bool:
	await terima(); var L := K.balasan(k); for b in L: if isi in b.t: K.jawab(k, b); if jejak: print("== balas ", k, ": ", b.t, " -> ", b.jawab)
	if b_ada(L, isi): return true
	t.cek("pesan %s bisa dibalas \"%s\"" % [k, isi], false, [L.map(func(b): return b.t), c.V.hp.get(k, {}).get("L", []).slice(-3)]); return false
func b_ada(L: Array, isi: String) -> bool: return L.any(func(b): return isi in b.t)
func jaga(hm: int) -> void:
	await ke_waktu(hm, 7.0); var P := c.titik(["toko", "kasir"]); if u.pemain.motor: u.pemain._lepas()
	u.pindah(Vector3(P[0], P[1], P[2]), P[3]); await t.tunggu(.8); var a := K.aksi(); if a.size() and a[0] != "Jaga toko": a = K.lain
	var j0: int = c.V.jaga; var u0: float = c.V.uang; if a.is_empty() or a[0] != "Jaga toko": t.cek("tombol Jaga toko", false, a); return
	a[1].call(); await t.tunggu(.2); await habiskan(); if jejak: print("== jaga toko selesai ", u.nasib.teks_jam(), " uang ", c.V.uang - u0)
	if c.V.ormas != "lawan" and (int(c.V.jaga) != j0 + 1 or u.nasib.jam < 14.9 or u.nasib.jam > 16.5): t.cek("jaga toko sampai sore", false, [c.V.jaga, u.nasib.teks_jam()])
func order(id: String, hm: int, j: float) -> bool:
	await ke_waktu(hm, j); u.pindah(Vector3(1150, 0, 600), 0); await t.tunggu(.4); await naiki(); if u.pemain.motor == null: return false
	for k in K.A: if K.A[k].cara == "order" and k != id: K.tunda[k] = 1e9
	K._terakhir.erase("order"); var R: Tarikan = u.tarikan; R.T.n = maxi(R.T.n, 1); R.nyala(true); var n := 0
	while not (R.fase == "tawar" and R.O.get("cerita", false)) and n < 60: n += 1; R.fase = ""; R.buat_order(); await get_tree().physics_frame
	if n >= 60: t.cek("order cerita " + id, false, [K.cari("order").map(func(a): return a.id), R.fase]); return false
	if jejak: print("== order ", id)
	var o0: int = R.T.n; R.ambil(); await habiskan(); t.cek("order %s selesai dan dihitung" % id, c.V.sudah.has(id) and R.T.n == o0 + 1 and R.online, [R.T.n, R.online]); K.tunda = {}; R.nyala(false); return true
func kerja(hm := -1) -> void:
	await ke_waktu(hm if hm >= 0 else [0, 1, 2, 3, 4, 0, 0][(u.nasib.hari + 1) % 7], 6.8); if u.pemain.motor: u.pemain._lepas()
	var P := c.titik(["fabrikasi", "masuk"]); u.pindah(Vector3(P[0], P[1], P[2]), P[3]); await t.tunggu(.8); var a := K.aksi(); if a.is_empty() or a[0] != "Masuk kerja": t.cek("tombol Masuk kerja", false, [a, c.V.kerja, u.nasib.nama_hari(), u.nasib.jam]); return
	var u0: float = c.V.uang; var h0: int = c.V.hadir; a[1].call(); await t.tunggu(.2); await habiskan(); if jejak: print("== kerja hari ke-", c.V.hadir, " upah ", c.V.uang - u0, " jam ", u.nasib.teks_jam())
	if int(c.V.hadir) != h0 + 1 or c.V.uang <= u0: t.cek("kerja sehari dibayar", false, [c.V.hadir, c.V.uang - u0])
func _awal() -> void:
	u.lalu.atur(0); u.pejalan.atur(0); u.hukum.aktif = false; u.takdir.berkas = "user://uji_takdir_%d.json" % OS.get_process_id(); u.takdir.buku = {}; c.baru({"nama": "Uji"}); await t.tunggu(.5)
	t.cek("mulai: Senin jam enam pagi di kamar, bebas", u.nasib.nama_hari() == "Senin" and absf(u.nasib.jam - 6.0) < .1 and u.di_titik("rumah", "bangun", 2.0) and not c.aktif and not c.kunci() and c.teks == "" and u.tanda == null)
func tamat_() -> void:
	await habiskan(); if u.pemain.motor: u.pemain._lepas()
	u.takdir.periksa(); var n := 0
	while u.pilih_ == null and u.takdir._main.is_empty() and n < 540: n += 1; await get_tree().physics_frame
	await habiskan()
func _punya(e: String) -> void:
	var W := {}; if e not in ending: for x in u.takdir.D.filter(func(d): return d.id == e)[0].syarat: W[x[0]] = [x[1], x[2], u.takdir.nilai().get(x[0])]
	t.cek("ending " + e, e in ending, [ending, W, u.takdir.H.jeda, u.nasib.total()] if W else "")
func _hidup(a: String) -> void:
	await _awal(); mau = ["Lihat ending", "Lanjut hidup"]
	match a:
		"jujur":
			mau += ["nyari kerja", "Saya mau, Bu", "Saya catat", "saya foto dulu", "nggak bayar", "Yang tiga puluh", "Besok saya ambil", "Mau, Pak", "beli nasi uduk", "Suratnya masih", "simpan ya, Bu", "Kalau kamu", "cerita begini", "nggak mau, Pak", "Saya bisa bantu", "salin aja", "Coba saya lihat", "Saya terima, Bu", "polisi aja", "Saya punya catatan"]
			await temui("ibu", 0, 7.0); t.cek("uang dari Ibu", c.V.uang == 65000, c.V.uang); await balas("rangga", "Gua mau ikut"); t.cek("tes hari Sabtu", int(c.V.tes_hari) == 5 and K.agenda().any(func(x): return x.id == "tes"), [c.V.tes_hari, K.agenda().map(func(x): return x.id)])
			await temui("rohmah", 0, 8.0); await jaga(0); await temui("ujang", 0, 16.0); await jaga(1); await temui("ibu", 1, 18.0); await temui("petugas", 2, 9.0); t.cek("SKCK dibayar", int(c.V.skck) == 1); await temui("sardi", 2, 14.0); await temui("sardi", 2, 15.0); await temui("petugas", 3, 9.0); t.cek("SKCK jadi besoknya", int(c.V.skck) == 2, c.V.skck); await temui("ibu", 3, 18.0); await jaga(4)
			await temui("yuda", 5, 6.5); await temui("wiwin", 5, 7.0); t.cek("tes dijalani, nilai 90", int(c.V.las) == 90 and int(c.V.berkas) == 1 and int(c.V.tes_hari) == -1, [c.V.las, c.V.berkas]); await ke_waktu(0, 10.0); await balas("wiwin", "Bisa, Bu"); t.cek("diterima", c.V.kerja == "ya")
			await temui("ibu", 0, 18.0); await temui("rohmah", 0, 19.0); for i in 3: await kerja(i + 1)
			await tamat_(); _punya("bara_pertama"); t.cek("sesudah ending hidup lanjut", not c.aktif and not c.kunci() and c.V.peran.get("t", "") != "")
			await temui("darma", 4, 17.0); await temui("darma", 4, 18.0); t.cek("Pak Darma cerita yang sebenarnya", int(c.V.bapak) == 3, [c.V.bapak, c.V.utang]); await kerja(0); await kerja(1); t.cek("menolak jadi saksi bohong", c.V.saksi == "tolak", [c.V.saksi, c.V.hadir]); await temui("rara", 2, 8.0); await temui("rara", 2, 9.0); await temui("rara", 2, 10.0); t.cek("kasus Bapak dibuka lagi", int(c.V.bapak) == 4, c.V.bapak)
			await ke_waktu(3, 10.0); await terima(); if not "sepatu_kosong" in ending: u.takdir.H.jeda = 0.0; await tamat_()
			_punya("sepatu_kosong"); for i in 9: await kerja()
			t.cek("jadi karyawan tetap", int(c.V.tetap) == 1, c.V.hadir); u.takdir.H.jeda = 0.0; await tamat_(); _punya("kartu_tetap")
		"titipan":
			mau += ["Mau narik ojek", "Oke, sini saya", "Saya mau, Bu", "Maaf, Bu. Saya dikasih", "Kasih", "Bisa jadi sekarang", "Dipotong gaji", "Setuju, Pak", "Siap, Bu", "Saya tanda tangan.", "Baik, Pak", "Ini, Pak, lima"]; nilai_las = 45
			await balas("rangga", "Gua mau ikut"); c.V.uang = 300000; await temui("jefri", 0, 11.0); await temui("jefri", 0, 15.0); t.cek("ditawari kursi", c.V.calo == "terima", c.V.calo); await temui("anton", 1, 16.0); t.cek("nama dititip", int(c.V.titip) == 1 and c.V.jalur == "orang"); await temui("wiwin", 5, 7.0); t.cek("tanpa SKCK tetap boleh masuk", int(c.V.berkas) == 1, c.V.berkas); await ke_waktu(0, 10.0); await balas("wiwin", "Siap, Bu"); for i in 3: await kerja(i + 1)
			await tamat_(); _punya("kursi_tambahan"); u.takdir.H.jeda = 1e9; for i in 8: await kerja()
			t.cek("jadi kepala regu sesudah tanda tangan", c.V.saksi == "ya" and c.V.jabatan == "regu", [c.V.saksi, c.V.jabatan, c.V.hadir]); u.takdir.H.jeda = 0.0; await tamat_(); _punya("mandor_diam")
			var b0: int = c.V.bolos; await ke_waktu(3, 12.0); await terima(); await ke_waktu(1, 12.0); await terima(); t.cek("bolos dihitung dan ditegur", c.V.bolos > b0 and c.V.sudah.has("bolos_tegur"), c.V.bolos); await balas("wiwin", "Maaf, Bu"); await ke_waktu(5, 12.0); await terima(); t.cek("lima kali bolos: dipecat", c.V.kerja == "pecat", [c.V.bolos, c.V.kerja])
		"narik":
			mau += ["Belum tahu", "cariin orang", "Pantau Pesisir itu", "Nggak usah, Pak", "Ada yang perlu", "Saya bisa bantu"]; await temui("ibu", 0, 7.0); await temui("ujang", 0, 8.0); await order("order_fajar", 0, 10.0); await order("order_ningsih", 0, 13.0); await order("order_posko", 1, 11.0); t.cek("tiga orderan cerita", c.V.ningsih == "tahan" and int(c.V.tahu_rara) == 1 and c.V.amplop == "tolak", [c.V.ningsih, c.V.tahu_rara, c.V.amplop])
			await balas("rangga", "Gua mau ikut"); await order("order_wiwin", 2, 9.0); await temui("rara", 3, 8.0); await ke_waktu(3, 10.0); await balas("ningsih", "kenalin ke Kak Rara"); await ke_waktu(1, 11.0); await terima(); t.cek("tes terlewat: ada kabar", c.V.sudah.has("rangga_lewat"), c.V.tes_hari); await balas("rangga", "nggak jadi"); c.V.kerja = "tidak"; u.tarikan.T.n = 12; await tamat_(); _punya("kembali_aspal"); t.cek("kabar baik dari Bu Ningsih", c.V.sudah.has("ningsih_kabar") or c.V.ningsih == "rara", c.V.ningsih)
		"pantau":
			mau += ["Saya bisa bantu", "Bisa, Kak", "Bisa. Sekalian", "foto orangnya", "Kirim aja", "Mau, Mas"]; await temui("rara", 0, 8.0); await temui("rara", 0, 11.0); t.cek("contoh air pertama", int(c.V.sampel) == 1, c.V.sampel); await temui("rara", 1, 9.0); t.cek("contoh air kedua", int(c.V.sampel) == 2, c.V.sampel); await ke_waktu(1, 20.0); await balas("nomor", "Saya simpan"); await temui("rara", 2, 8.0); t.cek("laporan dikirim", int(c.V.rilis) == 1); await tamat_(); _punya("pantau")
			await temui("jefri", 2, 11.0); for i in 5: await temui("jefri", [3, 4, 5, 0, 1][i], 11.0)
			u.takdir.H.jeda = 0.0; await tamat_(); _punya("tim_sukses")
		"toko":
			mau += ["Saya mau, Bu", "Maaf Pak, saya nggak", "saya foto dulu", "Maaf, Pak. Toko", "biar saya yang", "Nggak. Keluar", "Ini, pakai uang"]; await temui("rohmah", 0, 7.0); for i in 5: await jaga(i)
			await temui("rohmah", 4, 17.0); await temui("rohmah", 4, 18.0); t.cek("nota curang dilaporkan, upah naik", int(c.V.toko_kerja) == 2, [c.V.nota, c.V.toko_kerja, c.V.sudah.keys()]); await temui("rohmah", 5, 8.0); c.V.uang = 900000; await temui("nisa", 5, 15.0); t.cek("uang ujian Nisa dibantu", c.V.sudah.has("nisa_ujian"), c.V.sudah.keys())
		"ormas":
			mau += ["Maaf Pak, saya nggak", "Nggak. Keluar", "biar saya yang"]; c.V.toko_kerja = 1; c.V.jaga = 2; for k in ["rohmah_kerja", "toko_nisa", "toko_darma", "toko_hendra"]: c.V.sudah[k] = 1.0
			for i in 4: await jaga(i)
			t.cek("ormas ditolak", c.V.ormas == "tolak", c.V.ormas); await temui("rohmah", 5, 9.0); t.cek("gembok dirusak: ada ceritanya", c.V.sudah.has("rohmah_gembok"), [c.V.ormas, c.V.sudah.keys()]); await jaga(1); t.cek("ormas datang lagi dan dilawan", c.V.ormas == "lawan", [c.V.ormas, c.V.sudah.keys()])
	t.cek("robot tidak macet", not macet); t.cek("simpanan bisa dilanjutkan", c.lanjut() and not c.kunci()); print("hidup %s: hari %d, uang %d, ending %s, %d adegan" % [a, u.nasib.hari, c.V.uang, ending, c.V.sudah.size()]); DirAccess.remove_absolute(u.takdir.berkas)
# ---------------------------------------------------------------- foto adegan: "nama;id adegan|menu|hp|pesan|orang:<id>;ketukan;jam;pilihan"
func _foto(k: String, L: PackedStringArray) -> void:
	u.atur.mutu = 2; u.hukum.aktif = false
	for l in L:
		var b := l.split(";"); var ket := int(b[2]) if b.size() > 2 else 0; var jm := float(b[3]) if b.size() > 3 and b[3] != "" else 10.0; RenderingServer.render_loop_enabled = false; c.baru({"nama": "Dika"}); if c.menu: c.menu.queue_free(); c.menu = null; u.kontrol.visible = true
		c.V.merge({"uang": 240000, "ormas": "tolak", "utang": "catat", "nota": "foto", "toko_kerja": 1, "tes_hari": 5, "daftar": 1, "bapak": 2, "las": 88, "latih": 74, "yuda": "kenal", "kerja": "ya", "sudah": {"ibu_pagi": 1.0, "rohmah_kerja": 1.0}}, true); u.nasib.jam = jm; u.nasib.hari = 2; if "sabtu" in l: u.nasib.hari = 5
		u.nasib._g = -1; u.nasib.segar(true); K.pasang(); K._sela = 99.0
		if b[1] == "menu": c.simpan_bebas(); c.buka_menu()
		elif b[1] in ["hp", "pesan", "agenda"]:
			K.kirim(K._pesan("rangga_lowongan"), K._pesan("rangga_lowongan").isi); K.kontak("rangga").tanya = "rangga_lowongan"; K.kirim(K._pesan("ningsih_tanya"), K._pesan("ningsih_tanya").isi); if b[1] == "hp" and ket == 0: pass
			else: Hp.buka(u); await t.tunggu(.3)
			if b[1] == "pesan": Hp.isi(u, u.pilih_, "rangga")
			if b[1] == "agenda": c.V.kerja = ""; Hp.agenda(u, u.pilih_)
		elif b[1].begins_with("orang:"):
			var P = null; for j in c.D.jadwal[b[1].substr(6)]: P = c.titik(j.di); break
			var h: float = P[3] + PI / 2; u.dunia.siapkan(Vector2(P[0], P[2]), 420.0); u.pindah(Vector3(P[0], P[1], P[2]) + Vector3(sin(h), 0, cos(h)) * 2.1, h + PI / 2 * 0 + PI); u.urus_parkir(Vector2(P[0], P[2]), 10); K._hadirkan(); await t.tunggu(1.5)
		else:
			var a: Dictionary = K.A[b[1]]; var s: Dictionary = a.langkah[0]; var P = null; if s.j in ["layani", "datang"]: P = c.titik(["toko", "kasir"])
			elif s.has("di"): P = c.titik(s.di)
			elif a.cara == "pabrik": P = c.titik(["fabrikasi", "las"])
			elif c.D.jadwal.has(a.siapa): P = c.titik(c.D.jadwal[a.siapa][0].di)
			var h: float = P[3] + PI / 2; var q := Vector3(P[0], P[1], P[2]); u.dunia.siapkan(Vector2(q.x, q.z), 420.0); if s.j not in ["layani", "datang"]: q += Vector3(sin(h), 0, cos(h)) * 1.4
			u.pindah(q, h + PI - PI / 2 + PI / 2); u.urus_parkir(Vector2(q.x, q.z), 10); if a.cara == "temui": c._hadirkan(a.siapa, Vector3(P[0], P[1], P[2]), h); c.orang[a.siapa].set_meta("warga", true)
			if a.cara == "pabrik": a = a.duplicate(); a.langkah = [{"j": "muncul", "siapa": a.siapa}] + a.langkah
			c.main(a); if s.j in ["layani", "datang"]: await t.tunggu(7.0)
		await t.tunggu(1.0); mau = b[4].split("|") if b.size() > 4 else []
		for i in ket:
			if c.dlg.visible and c.dlg._pilihan.size() and mau.size(): c.dlg.pilih(_pilih(c.dlg._pilihan.map(func(p): return p.t))); await t.tunggu(.3); continue
			if c.dlg.visible and c.dlg._pilihan.is_empty(): c.dlg.maju(); await t.tunggu(.15); c.dlg.maju(); await t.tunggu(.25)
		if c.dlg.visible: c.dlg.isi.visible_characters = -1
		await t.tunggu(1.3); RenderingServer.render_loop_enabled = true; for f in 3: await RenderingServer.frame_post_draw
		get_viewport().get_texture().get_image().save_png("%s_%s.png" % [k, b[0]]); print("foto ", b[0], " ", c.dlg.visible, " ", c.dlg.nama.text, " | ", c.dlg.isi.text.left(60)); if u.pilih_: u.tutup_pilihan()
# ---------------------------------------------------------------- jari sungguhan
const L_TENGAH := Vector2(640, 300)
## ketukan jari sungguhan (InputEventScreenTouch) seperti di HP, bukan memanggil fungsi: menu, kartu judul, percakapan, pilihan, meja kasir
func _ketuk(p: Vector2, d := .07) -> void:
	var L := get_viewport().get_screen_transform() * p; await t.jari(0, L, true); await t.tunggu(d); await t.jari(0, L, false); await t.tunggu(.05)
func _tengah(k: Control) -> Vector2: return k.get_global_rect().get_center()
func _tombol(k: Node) -> Array: return k.find_children("*", "Button", true, false).filter(func(b): return b.is_visible_in_tree())
func _sentuh(ukuran: String) -> void:   # "2712x1220" = bentuk layar HP
	if ukuran: get_window().size = Vector2i(int(ukuran.split("x")[0]), int(ukuran.split("x")[1])); await t.tunggu(.3)
	print("layar ", get_window().size, " ukuran ", get_viewport().get_visible_rect().size); for x in ["", ".bak"]: if FileAccess.file_exists(c.berkas + x): DirAccess.remove_absolute(c.berkas + x)
	u.lalu.atur(0); u.takdir.buku = {}; c.buka_menu(); await t.tunggu(.5); var M := _tombol(c.menu); t.cek("menu pertama kali: Mulai main, Credit", M.map(func(b): return b.text) == ["Mulai main", "Credit"], M.map(func(b): return b.text)); await _ketuk(_tengah(M[0])); await t.tunggu(.8); t.cek("Mulai main membuka layar bikin tokoh", u.pilih_ is Pencipta); if u.pilih_ is Pencipta: await _ketuk(_tengah((u.pilih_ as Pencipta).laci.tutup_))
	await t.tunggu(1.2); var k: Kontrol = u.kontrol; var p: Pemain = u.pemain; var R := get_viewport().get_screen_transform(); t.cek("langsung bebas di kamar, tanpa kartu dan tanpa perintah", c.menu == null and not c.aktif and not c.kunci() and k.visible and c.teks == "" and u.di_titik("rumah", "bangun", 2.0))
	var a := p.global_position; await t.jari(0, R * Vector2(200, 560), true); await t.geser(0, R * Vector2(200, 470), Vector2(0, -90)); await t.tunggu(1.0); await t.jari(0, R * Vector2(200, 470), false); t.cek("stik jalan", p.global_position.distance_to(a) > .5)
	await t.tunggu(6.0); t.cek("pesan Rangga masuk sendiri", K.baru() == 4 and c.V.hp.has("rangga"), [K.baru(), K.toast]); await _ketuk(k.tombol.hp[0]); await t.tunggu(.3); var L: Laci = u.pilih_ as Laci; t.cek("HP terbuka: ada Pesan dan Agenda", L != null and L.tombol.has("pesan") and L.tombol.has("agenda")); await _ketuk(_tengah(L.tombol.pesan)); await t.tunggu(.2); await _ketuk(_tengah(L.tombol.rangga)); await t.tunggu(.4); t.cek("isi pesan dan balasan", L.tombol.has("balas0") and K.baru() == 0, L.tombol.keys()); await _ketuk(_tengah(L.tombol.balas0)); await t.tunggu(.4); t.cek("balasan terkirim", int(c.V.daftar) == 1 and int(c.V.tes_hari) == 5 and not L.tombol.has("balas0"), [c.V.daftar, c.V.tes_hari])
	await _ketuk(_tengah(L.tutup_)); await t.tunggu(.2); await _ketuk(_tengah(L.tutup_)); await t.tunggu(.2); await _ketuk(_tengah(L.tombol.agenda)); await t.tunggu(.3); t.cek("agenda terisi", L.tombol.has("agenda2"), L.tombol.keys()); await _ketuk(_tengah(L.tombol.agenda0)); await t.tunggu(.3); t.cek("ketuk agenda: jalan ditandai", u.pilih_ == null and u.tanda != null and u.nama_tanda.begins_with("Bikin SKCK"), u.nama_tanda); u.tandai(null, "")
	var P: Array = K.letak("ibu"); var h: float = P[3] + PI / 2; u.pindah(Vector3(P[0], P[1], P[2]) + Vector3(sin(h), 0, cos(h)) * 1.4, 0); await t.tunggu(1.4); t.cek("dekat Ibu: tombol Ngobrol, dan Makan di tombol kedua", u.aksi.size() and u.aksi[0] == "Ngobrol" and u.aksi2.size() and u.aksi2[0] == "Makan", [u.aksi, u.aksi2]); await _ketuk(k.tombol.aksi[0]); await t.tunggu(.4); t.cek("ketuk Ngobrol membuka percakapan", c.dlg.visible and c.aktif)
	for q in [Vector2(640, 300), Vector2(640, 650), Vector2(120, 600)]: await t.tunggu(2.4); var i0: int = c.dlg._i; await _ketuk(q); await t.tunggu(.4); t.cek("ketuk di %s memajukan percakapan" % q, c.dlg._i != i0, [c.dlg._i, i0])
	var f := 0; while c.dlg.visible and f < 60: f += 1; await _ketuk(_tengah(c.dlg.baris.get_child(0)) if c.dlg._pilihan.size() else L_TENGAH); await t.tunggu(.3)
	await t.tunggu(.4); t.cek("sesudah ngobrol bebas lagi", not c.aktif and not c.kunci() and k.visible and c.V.sudah.has("ibu_pagi"), c.V.sudah.keys()); await _ketuk(k.tombol.aksi2[0]); await t.tunggu(.3); t.cek("ketuk Makan", "Ibu" in k.teks_pesan, k.teks_pesan)
	await _ketuk(k.tombol.atur[0]); await t.tunggu(.2); var B_ := _tombol(u.panel).filter(func(b): return b.text == "Buka menu utama"); await _ketuk(_tengah(B_[0])); await t.tunggu(.3); M = _tombol(c.menu); t.cek("menu: Lanjut main ada", M[0].text == "Lanjut main" and M.size() == 3, M.map(func(b): return b.text)); var ug: float = c.V.uang; await _ketuk(_tengah(M[0])); await t.tunggu(.6); t.cek("Lanjut main", c.menu == null and not c.kunci() and c.V.uang == ug and int(c.V.daftar) == 1, [c.V.uang, ug])
	var m: Kendaraan = u.bengkel.K.get(1); u.pindah(Vector3(1118.0, 0, 558.6), 0); await t.tunggu(1.2); m = u.bengkel.K.get(1); t.cek("motor Bapak di depan rumah", m != null and u.dekat == m, u.dekat); await _ketuk(k.tombol.naik[0]); await t.tunggu(5.0); t.cek("naik motor sendiri, tidak berdosa", p.motor == m and int(c.V.jahat) == 0, p.urusan); a = p.global_position; await t.jari(1, R * k.tombol.gas[0], true); await t.tunggu(1.6); await t.jari(1, R * k.tombol.gas[0], false); t.cek("tahan GAS: motor jalan", p.global_position.distance_to(a) > 2, [a, p.global_position, p.arah, p.get_slide_collision_count(), _yang_kena(p)])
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
func _yang_kena(p: Pemain) -> Array:
	var L := []; for i in p.get_slide_collision_count(): var k := p.get_slide_collision(i); L.append([k.get_collider(), k.get_normal(), k.get_position()])
	return L
