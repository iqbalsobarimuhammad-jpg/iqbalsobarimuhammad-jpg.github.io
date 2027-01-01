class_name Kelahi extends Node3D
## Berkelahi: tangan kosong, pipa, dan senjata api gelap. Lawannya orang di jalan, preman, dan polisi. Tidak ada darah; yang kalah pingsan lalu kabur.
## Penghuni sekolah, rumah, dan toko tidak bisa disentuh, dan senjata tidak bisa dipakai di lahan sekolah.
class Petarung:
	var o: Orang; var darah := 100.0; var mode := "lawan"; var t := 0.0; var asal = null; var jeda := .6; var kena := -1.0; var pukul := ""; var preman := false; var dulu := Transform3D(); var dompet := 0; var jauh := 0.0; var wanita := false
	var regu := ""; var sasar = null; var api := ""; var tembak := 1.0; var bela := false; var musuh := false; var mobil = null; var cek := 0.0; var lihat := false; var penuh := 100.0; var pukul_tambah := 1.0; var gaya_tunggu := "Diam"   # anggota geng (Geng)
var u: Node; var F: Array[Petarung] = []; var pakai := ""; var aktif := false; var S := {}; var bidik := 0.0; var _jeda := 0.0; var _kombo := 0; var _pukul := ""; var _tp := 0.0; var _kena := false; var _sasar: Petarung = null; var kilat := 0.0; var alat := {}; var _efek := []; var penjual: Orang; var _kaget := 0.0; var _begal := 420.0; var _isi := 0.0; var menangkis := false; var pukul_terakhir := 99.0; var _bunyi_tembak := 0.0
const ISI := {"": ["Tangan", 0, 0], "pipa": ["Pipa besi", 0, 1.15], "pistol": ["Garda 9", 12, .42], "senapan": ["Rimba 12", 5, .95], "kayu": ["Balok kayu", 0, 1.0], "smg": ["Kilat 9", 30, .105], "laras": ["Rajawali 5", 25, .15]}   # nama karangan, isi magasin, jeda
const URUT := ["", "kayu", "pipa", "pistol", "smg", "senapan", "laras"]; const DAYA := {"pistol": 70.0, "smg": 30.0, "laras": 46.0}; const LAPAK := Vector2(208.0, 63.0); const SEKOLAH := ["tk", "sd", "smp", "sma", "untirta"]
const KLIP := {"Punch_Jab": [.80, .30, 1.45], "Punch_Cross": [.95, .36, 1.45], "Hit_Chest": [.33, 9.0, 1.0]}   # lama klip, saat kena, percepatan
static var _klip := {}
func siap(ut: Node) -> void:
	u = ut; aktif = not u.nasib.beku or " ".join(OS.get_cmdline_user_args()).contains("hukum"); u.pemain.kelahi = self
	for n in ["pukulan", "tembak", "tembak_besar", "ayun"]: var p := AudioStreamPlayer3D.new(); p.stream = load("res://aset/suara/%s.wav" % n); p.max_distance = 160 if n.begins_with("tembak") else 40; p.unit_size = 12 if n.begins_with("tembak") else 5; p.max_polyphony = 4; add_child(p); S[n] = p
func bunyi(n: String, P: Vector3, t := 1.0) -> void: S[n].global_position = P; S[n].pitch_scale = t * randf_range(.94, 1.06); S[n].play()
## gerakan memukul dan lari dipinjam dari model pemain; semua rangka orang memakai nama tulang yang sama
static func klip(n: String) -> Animation:
	if _klip.is_empty():
		var g: Node = load("res://aset/tokoh/pp_1.glb").instantiate(); var A: AnimationPlayer = g.find_children("*", "AnimationPlayer", true, false)[0]; for z in ["Punch_Jab", "Punch_Cross", "Hit_Chest", "Lari1", "Lari2", "Lari3"]: if A.has_animation(z): _klip[z] = A.get_animation(z)
		g.free()
	return _klip.get(n)
static func siapkan(o: Orang) -> void:
	klip(""); var L := o.A.get_animation_library(""); for n in _klip: if not L.has_animation(n): L.add_animation(n, _klip[n])
	for n in ["Lari1", "Lari2", "Lari3"]: if not o.catat.has(n): o.catat[n] = Tokoh.catat("pp_1").gerak[n]
static func main_sekali(o: Orang, n: String, laju := 1.0) -> void: o.kini = ""; o.A.stop(true); o.main_(n, laju, .08)
# ---------------------------------------------------------------- senjata yang dipegang
func punya() -> Array: return URUT.filter(func(n): return n == "" or u.cerita.V.senjata.has(n))
func peluru(n: String) -> int: return int(u.cerita.V.senjata.get(n, 0))
func api() -> bool: return ISI[pakai][1] > 0
static func panjang(n: String) -> bool: return n in ["senapan", "smg", "laras"]
static func tumpul(n: String) -> bool: return n in ["pipa", "kayu"]
func ganti() -> void: var L := punya(); pakai = L[(L.find(pakai) + 1) % L.size()]; _isi = 0; u._bunyi("klik"); _pasang(); u.pesan(ISI[pakai][0] + (", %d peluru" % peluru(pakai) if api() else ""), 2)
func beri(n: String, k: int) -> void:   # simpanan tengah misi juga mencatatnya
	for W in [u.cerita.V, u.cerita.V0]: W.senjata = W.senjata.duplicate(); W.senjata[n] = int(W.senjata.get(n, 0)) + k
static func _balok(P: Vector3, z: Vector3, w: Color, ke: Node3D) -> void: var m := MeshInstance3D.new(); var b := BoxMesh.new(); b.size = z; var q := StandardMaterial3D.new(); q.albedo_color = w; q.roughness = .45; q.metallic = .5 if w.v < .3 else 0.0; b.material = q; m.mesh = b; m.position = P; m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; ke.add_child(m)
## benda senjata: laras ke +z, pegangan di titik nol
static func benda(n: String) -> Node3D:
	var g := Node3D.new(); var h := Color(.07, .075, .08); var k := Color(.30, .17, .08)
	match n:
		"pistol": _balok(Vector3(0, .045, .055), Vector3(.026, .034, .185), h, g); _balok(Vector3(0, .022, .05), Vector3(.022, .016, .13), Color(.15, .155, .16), g); _balok(Vector3(0, -.015, -.012), Vector3(.026, .10, .040), Color(.10, .08, .06), g); _balok(Vector3(0, .066, .135), Vector3(.005, .008, .008), h, g); _balok(Vector3(0, .008, .045), Vector3(.008, .004, .05), h, g)
		"senapan": _balok(Vector3(0, .055, .42), Vector3(.022, .024, .62), h, g); _balok(Vector3(0, .028, .40), Vector3(.024, .022, .50), h, g); _balok(Vector3(0, .030, .34), Vector3(.040, .042, .20), k, g); _balok(Vector3(0, .040, .04), Vector3(.036, .060, .22), h, g); _balok(Vector3(0, -.01, -.20), Vector3(.034, .095, .28), k, g); _balok(Vector3(0, -.03, -.035), Vector3(.030, .06, .05), k, g)
		"smg": _balok(Vector3(0, .048, .10), Vector3(.034, .050, .30), h, g); _balok(Vector3(0, .050, .31), Vector3(.018, .018, .14), Color(.14, .145, .15), g); _balok(Vector3(0, -.035, .10), Vector3(.024, .15, .038), Color(.10, .10, .11), g); _balok(Vector3(0, .018, .24), Vector3(.034, .036, .13), Color(.10, .10, .11), g); _balok(Vector3(0, -.02, -.035), Vector3(.028, .09, .042), h, g); _balok(Vector3(0, .040, -.17), Vector3(.012, .012, .22), Color(.14, .145, .15), g); _balok(Vector3(0, .010, -.28), Vector3(.026, .085, .016), h, g); _balok(Vector3(0, .082, .02), Vector3(.012, .018, .05), h, g)
		"laras": _balok(Vector3(0, .050, .06), Vector3(.038, .066, .32), h, g); _balok(Vector3(0, .052, .52), Vector3(.018, .018, .36), Color(.12, .125, .13), g); _balok(Vector3(0, .036, .31), Vector3(.044, .046, .22), Color(.16, .15, .09), g); _balok(Vector3(0, -.050, .11), Vector3(.024, .16, .056), Color(.10, .10, .11), g); _balok(Vector3(0, -.022, -.045), Vector3(.030, .085, .042), h, g); _balok(Vector3(0, .018, -.23), Vector3(.034, .095, .24), Color(.16, .15, .09), g); _balok(Vector3(0, .100, .04), Vector3(.018, .024, .16), h, g); _balok(Vector3(0, .078, .64), Vector3(.008, .045, .010), h, g)
		"kayu": _balok(Vector3(0, .24, 0), Vector3(.048, .70, .040), Color(.42, .27, .13), g); _balok(Vector3(0, -.05, 0), Vector3(.052, .14, .044), Color(.12, .12, .13), g)
		"pipa": _balok(Vector3(0, .22, 0), Vector3(.032, .62, .032), Color(.42, .30, .24), g); _balok(Vector3(0, .53, 0), Vector3(.046, .06, .046), Color(.30, .22, .18), g)
	return g
static func tangan(o: Orang) -> BoneAttachment3D:
	if o.has_meta("tangan"): return o.get_meta("tangan")
	var r: Skeleton3D = o.luwes.get_parent(); var a := BoneAttachment3D.new(); for b in r.get_bone_count(): if r.get_bone_name(b).replace("_", ".") == "DEF-hand.R": a.bone_name = r.get_bone_name(b)
	r.add_child(a); o.set_meta("tangan", a); return a
## pipa atau balok di tangan kanan, mengikuti rangka tiap orang
static func pegang(o: Orang, n: String) -> Node3D:
	var g := benda(n); var a := tangan(o); a.add_child(g); var r: Skeleton3D = o.luwes.get_parent(); var ih := r.find_bone(a.bone_name); var t := r.get_bone_global_rest(ih); var s := r.global_basis.get_scale().x; var j := (t.origin - r.get_bone_global_rest(r.get_bone_parent(ih)).origin).normalized(); g.transform = t.affine_inverse() * Transform3D(Basis(Quaternion(Vector3.UP, (Vector3(0, .1, .75) + j).normalized())).scaled(Vector3.ONE / s), t.origin + j * .085 / s); return g
func lepas_alat() -> void: alat = {}; _pasang()   # badan pemain diganti: senjata dipasang ulang
func _pasang() -> void:
	var o: Orang = u.pemain.orang
	for n in alat: alat[n].visible = false
	if pakai != "" and not alat.has(pakai):
		if tumpul(pakai): alat[pakai] = pegang(o, pakai)
		else: alat[pakai] = benda(pakai); o.akar.add_child(alat[pakai])
	if pakai != "": alat[pakai].visible = tumpul(pakai)
	bidik = 0.0; o.luwes.genggam = tumpul(pakai)
# ---------------------------------------------------------------- mencari sasaran
func _boleh() -> bool: var p: Pemain = u.pemain; return aktif and p.motor == null and p.urusan == "" and not p.udara and not u.angkutan._sibuk and not u.cerita.kunci() and not u.cerita.terikat()
func terlihat() -> bool: return aktif and not u.cerita.terikat()
func lawan(o: Orang) -> Petarung:
	for f in F: if f.o == o: return f
	return null
func ada_lawan() -> bool: return F.any(func(f): return f.mode == "lawan" or f.mode == "geng" and f.sasar is Pemain)
## semua orang yang bisa kena: [Orang, asal]
func _calon(r: float) -> Array:
	var L := []; var P: Vector3 = u.pemain.global_position
	for f in F: if f.mode != "jatuh" and not u.geng.kawan(f) and f.o.global_position.distance_to(P) < r: L.append([f.o, f.asal])
	for q in u.pejalan.O: if q.o.visible and q.jatuh <= 0 and not q.pinjam and not q.gaya.begins_with("Sitting") and q.o.global_position.distance_to(P) < r: L.append([q.o, q])
	for x in u.hukum.U: if x.o and lawan(x.o) == null and x.o.global_position.distance_to(P) < r: L.append([x.o, x])
	return L
func _pilih(r: float, sudut: float, arah: Vector3) -> Array:
	var P: Vector3 = u.pemain.global_position; var b := []; var n := 999.0
	for c in _calon(r):
		var g: Vector3 = c[0].global_position - P; if absf(g.y) > 2.5 and not api(): continue
		g.y = 0; var j := g.length(); var a := arah.angle_to(g) if j > .3 else 0.0; if a > sudut: continue
		var f := lawan(c[0]); var z := j + a * (3.0 if not api() else 14.0) - (2.0 if f and f.mode == "lawan" else 0.0); if z < n and (j < 2.5 or _bebas(P, c[0].global_position)): n = z; b = c
	return b
func _bebas(a: Vector3, b: Vector3) -> bool:   # dari balik mobil, peluru lewat di atas mobil itu
	if not u.lindung.aktif: return u.hukum._jelas(a, b)
	var q := PhysicsRayQueryParameters3D.create(a + Vector3(0, 1.42, 0), b + Vector3(0, 1.15, 0), 2); q.exclude = u.lindung.benda; return get_world_3d().direct_space_state.intersect_ray(q).is_empty()
func _pinjam(c: Array) -> Petarung:
	var f := lawan(c[0]); if f: return f
	f = Petarung.new(); f.o = c[0]; f.asal = c[1]; f.dulu = f.o.global_transform; siapkan(f.o); f.wanita = f.o.jenis.contains("wanita") or f.o.jenis.contains("hijab"); f.o.A.active = true
	if f.asal is Pejalan.Isi: f.asal.pinjam = true; f.dompet = randi_range(8, 60) * 1000; f.mode = "lari" if f.wanita or randf() < .5 else "lawan"; u.hukum.salah(5, 8 if f.wanita else 5, f.o.global_position, 1, false, "Kamu memukul orang.")
	elif f.asal is Hukum.Unit: f.darah = f.asal.nyawa; u.hukum.salah(8, 6, f.o.global_position, 1, true, "Kamu menyerang polisi!"); if u.hukum.bintang < 2: u.hukum.naikkan(1)
	F.append(f); return f
# ---------------------------------------------------------------- pemain menyerang
func serang() -> void:
	if not _boleh() or _jeda > 0 or menangkis: return
	if api():
		if u.lindung.siap_tembak(): u.lindung._minta = false; _tembak()
		return
	var p: Pemain = u.pemain; var arah := Vector3(sin(p.hadap), 0, cos(p.hadap)); var c := _pilih(2.6, 4.0, arah); _sasar = null; if c.size(): p.menghadap = atan2(c[0].global_position.x - p.global_position.x, c[0].global_position.z - p.global_position.z)
	_pukul = "Punch_Cross" if tumpul(pakai) or _kombo % 2 else "Punch_Jab"; _kombo += 1; _tp = 0; _kena = false; _jeda = (KLIP[_pukul][0] - .12) / KLIP[_pukul][2] * (1.25 if tumpul(pakai) else 1.0); p.tinju = _pukul; p.lama_tinju = KLIP[_pukul][0]; p.cepat_tinju = KLIP[_pukul][2] / (1.25 if tumpul(pakai) else 1.0); p.waktu_tinju = 0.0; bunyi("ayun", p.global_position + Vector3(0, 1.3, 0), .8 if tumpul(pakai) else 1.0)
func _cek_kena() -> void:
	_kena = true; var p: Pemain = u.pemain; var arah := Vector3(sin(p.hadap), 0, cos(p.hadap)); var c := _pilih(1.95 if tumpul(pakai) else 1.6, 1.1, arah); if c.is_empty(): return
	u.nasib.tenaga = maxf(1, u.nasib.tenaga - .5); var f := _pinjam(c); var lemah: float = .6 if u.nasib.tenaga < 20 else 1.0; bunyi("pukulan", c[0].global_position + Vector3(0, 1.3, 0)); luka(f, (48.0 if tumpul(pakai) else (30.0 if _pukul == "Punch_Cross" else 22.0)) * lemah, arah); u.pemain.guncang = .16; pukul_terakhir = 0
func luka(f: Petarung, n: float, arah: Vector3) -> void:
	if f.mode == "jatuh": return
	if f.regu != "": u.geng.dipukul(f)
	f.darah -= n; if f.asal is Hukum.Unit: f.asal.nyawa = maxf(f.darah, 40.0)
	f.kena = .33; f.pukul = ""; f.jeda = maxf(f.jeda, .55); f.o.global_position += arah * .16; main_sekali(f.o, "Hit_Chest")
	if f.darah <= 0: _jatuhkan(f)
	elif f.asal is Pejalan.Isi and f.mode == "lawan" and f.darah < 35 and randf() < .5: f.mode = "lari"
func _jatuhkan(f: Petarung) -> void:
	u.takdir.tambah("gelut"); f.mode = "jatuh"; f.t = 0; f.o.luwes.bidik = 0; f.o.main_("Diam", 1.0, .15); u.pejalan.takut(f.o.global_position)
	if f.regu != "": u.geng.dijatuhkan(f)
	elif f.preman: u.cerita.ubah("nama", 2); u.pesan("Preman itu kapok.", 3)
	elif f.asal is Hukum.Unit: u.hukum.salah(6, 5, f.o.global_position, 3, true)
	else: u.hukum.salah(5, 5, f.o.global_position, 1)
# ---------------------------------------------------------------- senjata api
func _tembak() -> void:
	var p: Pemain = u.pemain
	for s in SEKOLAH: if u.dunia.di_lahan(s, p.global_position, 25.0): u.pesan("Tidak di sini. Ini sekolah.", 3); _jeda = 1.0; return
	if peluru(pakai) <= 0: u._bunyi("klik", .8, 1.6); u.pesan("Pelurunya habis.", 2); _jeda = .5; return
	var K: Vector3 = -u.kamera.global_basis.z; var datar := Vector3(K.x, 0, K.z).normalized(); var c := _pilih(42.0, .44, datar); var dari: Vector3 = p.global_position + Vector3(0, 1.42, 0); var ke := dari + K * 60.0
	if c.size(): ke = c[0].global_position + Vector3(0, 1.15, 0)
	var heli_: bool = c.is_empty() and u.heli.dibidik(dari, K); if heli_: ke = u.heli.g.global_position + Vector3(0, 1.2, 0)
	var mp: Hukum.Unit = null if c.size() or heli_ else u.hukum.dibidik(dari, K); if mp: ke = mp.k.global_position + Vector3(0, .8, 0)
	p.menghadap = atan2(ke.x - dari.x, ke.z - dari.z); bidik = 1.4 if not u.lindung.aktif else .9; for W in [u.cerita.V, u.cerita.V0]: W.senjata = W.senjata.duplicate(); W.senjata[pakai] = maxi(0, int(W.senjata.get(pakai, 0)) - 1)
	_isi += 1; _jeda = ISI[pakai][2]; if _isi >= ISI[pakai][1]: _isi = 0; _jeda = 1.5; u.pesan("Isi ulang...", 1.4)
	var g := (ke - dari).normalized(); var qs := PhysicsRayQueryParameters3D.create(dari, ke, 2); qs.exclude = u.lindung.benda; var h := get_world_3d().direct_space_state.intersect_ray(qs); letusan(dari + g * (.62 if not panjang(pakai) else .95 if pakai != "smg" else .72), h.position if h else ke, pakai == "senapan", {"smg": 1.35, "laras": .82}.get(pakai, 1.0)); p.guncang = {"pistol": .22, "senapan": .45, "smg": .10, "laras": .18}[pakai]; pukul_terakhir = 0
	u.pejalan.takut(p.global_position, 48.0); if _bunyi_tembak <= 0: _bunyi_tembak = 5.0; u.hukum.salah(3, 2, p.global_position, 2, false, "Suara tembakan terdengar."); u.radio.kabar("tembak")
	if mp: if h.is_empty(): u.hukum.rusakkan(mp, DAYA.get(pakai, 60.0) * .3); u.hukum.salah(4, 3, p.global_position, 2, true)
	if mp: return
	if heli_ and h.is_empty(): u.heli.kena(DAYA.get(pakai, 60.0)); return
	if c.size() and not h and pakai in ["smg", "laras"] and randf() > .92 - dari.distance_to(ke) * (.014 if pakai == "smg" else .005): return   # tembakan beruntun menyebar
	if c.size() and c[1] is Hukum.Unit and c[1].runduk and randf() < .65: return   # polisinya sedang merunduk di balik mobil
	if c.size() and not h: var f := _pinjam(c); var j := dari.distance_to(ke); luka(f, DAYA[pakai] if DAYA.has(pakai) else lerpf(150.0, 25.0, clampf((j - 5.0) / 22.0, 0, 1)), Vector3(g.x, 0, g.z)); if f.mode == "lawan" and f.asal is Pejalan.Isi: f.mode = "lari"
func letusan(a: Vector3, b: Vector3, besar := false, nada := 1.0) -> void:   # kilat di moncong, garis peluru, debu di ujungnya
	bunyi("tembak_besar" if besar else "tembak", a, nada); var L := OmniLight3D.new(); L.light_color = Color(1, .78, .42); L.omni_range = 7; L.light_energy = 3.0; add_child(L); L.global_position = a; _efek.append([L, .05])
	for z: Array in [[a, Vector3(.10, .10, .16) * (1.6 if besar else 1.0), Color(1, .85, .45, .9), .05], [b, Vector3(.12, .12, .12), Color(.75, .72, .66, .55), .22]]: var m := _pendar(z[1], z[2]); m.global_position = z[0]; m.rotation = Vector3(randf(), randf(), randf()) * 3.0; _efek.append([m, z[3]])
	var j := a.distance_to(b); if j > 2.0: var m := _pendar(Vector3(.012, .012, j), Color(1, .92, .65, .55)); m.look_at_from_position((a + b) / 2, b, Vector3.UP if absf((b - a).normalized().y) < .98 else Vector3.RIGHT); _efek.append([m, .05])
func _pendar(z: Vector3, w: Color) -> MeshInstance3D: var m := MeshInstance3D.new(); var b := BoxMesh.new(); b.size = z; var q := StandardMaterial3D.new(); q.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; q.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; q.albedo_color = w; b.material = q; m.mesh = b; m.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; m.physics_interpolation_mode = Node.PHYSICS_INTERPOLATION_MODE_OFF; add_child(m); return m
# ---------------------------------------------------------------- pemain kena
func kena(n: float, dari: Vector3) -> void:
	var p: Pemain = u.pemain; if n > 12.0: u.lindung.lepas()
	if menangkis and p.motor == null: n *= .18; bunyi("pukulan", p.global_position, 1.5)
	else:
		bunyi("pukulan", p.global_position + Vector3(0, 1.2, 0), .9); kilat = .5
		if p.motor == null and p.tinju == "" and p.urusan == "" and p._lompat == "": p.tinju = "Hit_Chest"; p.lama_tinju = .33; p.cepat_tinju = 1.0; p.waktu_tinju = 0.0
	u.nasib.terluka(n); p.guncang = maxf(p.guncang, .3); pukul_terakhir = 0
	if u.nasib.sehat <= 0 and not u.nasib.pingsan_: bubar(); u.pingsan("Kamu roboh. Warga membawamu berobat, lalu pulang.")
func bubar() -> void: for f in F.duplicate(): _selesai(f)
func _selesai(f: Petarung) -> void:
	F.erase(f); f.o.akar.rotation.x = 0; f.o.akar.position.y = 0; f.o.luwes.bidik = 0
	if f.asal is Pejalan.Isi:
		var q: Pejalan.Isi = f.asal; q.pinjam = false; q.jatuh = 0; q.takut = 8.0; if q.diam: f.o.global_transform = f.dulu; f.o.kini = ""; f.o.main_(q.gaya, 1.0, 0)
	elif f.asal == null: f.o.queue_free()
# ---------------------------------------------------------------- setiap langkah
func _physics_process(dt: float) -> void:
	if u == null or u.kontrol == null or not aktif: return
	for e in _efek.duplicate(): e[1] -= dt; if e[1] <= 0: _efek.erase(e); e[0].queue_free()
	kilat = maxf(0, kilat - dt * 1.4); if u.berhenti(): return
	var p: Pemain = u.pemain; _jeda = maxf(0, _jeda - dt); _bunyi_tembak -= dt; pukul_terakhir += dt; menangkis = u.kontrol.ditekan("tangkis") and _boleh() and p.tinju == ""; p.tangkis = menangkis
	if _pukul != "":
		_tp += dt * p.cepat_tinju; if not _kena and _tp >= KLIP[_pukul][1]: _cek_kena()
		if _tp >= KLIP[_pukul][0] or p.tinju != _pukul: _pukul = ""
	elif u.kontrol.ditekan("pukul") and _jeda <= 0: serang()
	bidik = maxf(0, bidik - dt); var o: Orang = p.orang; var arah := 1.0 if bidik > 0 and api() and p.motor == null else 0.0; o.luwes.bidik = move_toward(o.luwes.bidik, arah, dt * 9.0); o.luwes.laras = panjang(pakai)
	if api() and alat.has(pakai): alat[pakai].visible = o.luwes.bidik > .5; alat[pakai].position = Luwes.LARAS[1 if panjang(pakai) else 0] + Vector3(0, 0, -.05 * clampf(_jeda / ISI[pakai][2] - .5, 0, 1))
	for f in F.duplicate(): _gerak(f, dt, p)
	_penjual(p); _preman(dt, p)
func _maju(f: Petarung, g: Vector3, v: float, dt: float) -> void:
	var o := f.o; var q := o.global_position + g * v * dt; var R := get_world_3d().direct_space_state
	if R.intersect_ray(PhysicsRayQueryParameters3D.create(o.global_position + Vector3(0, .9, 0), q + Vector3(0, .9, 0) + g * .4, 2)): g = g.rotated(Vector3.UP, 1.2); q = o.global_position + g * v * dt; if R.intersect_ray(PhysicsRayQueryParameters3D.create(o.global_position + Vector3(0, .9, 0), q + Vector3(0, .9, 0) + g * .4, 2)): q = o.global_position
	q.y = lerpf(o.global_position.y, u.dunia.tinggi_di(q.x, q.z, o.global_position.y + .5), minf(1, dt * 12)); o.global_position = q; o.rotation.y = lerp_angle(o.rotation.y, atan2(g.x, g.z), 1 - exp(-dt * 9))
	if v > 2.4: o.lari(v)
	else: o.jalan(v)
func _gerak(f: Petarung, dt: float, p: Pemain) -> void:
	if not is_instance_valid(f.o): F.erase(f); return
	var o := f.o; var g := p.global_position - o.global_position; var dy := absf(g.y); g.y = 0; var j := g.length(); var h := g / maxf(j, .01); f.t += dt; o.luwes.active = j < 16.0
	if j > (150.0 if f.regu != "" else 70.0): _selesai(f); return
	if f.mode != "jatuh": for b in F: if b != f and b.mode != "jatuh" and is_instance_valid(b.o): o.global_position += Orang.sela(o.global_position, b.o.global_position, .8)
	if f.mode == "jatuh":   # rebah, lalu bangun dan kabur
		var b := smoothstep(0, .4, f.t) * (1 - smoothstep(16.0, 17.2, f.t)); o.akar.rotation.x = -PI / 2 * b; o.akar.position.y = .12 * b
		if f.t > 17.2: f.mode = "lari"; f.darah = 40; f.t = 0
		return
	if f.kena > 0: f.kena -= dt; return
	if f.mode == "geng": u.geng.gerak(f, dt); return
	if f.mode == "lari":
		_maju(f, -h if f.asal is Pejalan.Isi or f.preman or f.asal == null else -h, 4.4, dt); if j > 42.0 or f.t > 20.0 and j > 24.0: _selesai(f)
		return
	if f.asal is Hukum.Unit: if f.t > 1.2: _selesai(f)   # sesudah kena pukul, polisi kembali menangkap
	if p.motor or p.urusan == "tumpang" or u.angkutan._sibuk: f.jauh += dt; o.main_("Diam", 1.0, .3); if f.jauh > 6.0 or absf(p.laju) > 7: _selesai(f)
	if p.motor: return
	f.jeda -= dt
	if f.pukul != "":
		var K: Array = KLIP[f.pukul]; var a: float = o.A.current_animation_position if o.A.is_playing() else K[0]
		if f.kena > -2 and a >= K[1]: f.kena = -3.0; if j < 1.7 and dy < 1.6: kena((9.0 if f.preman else 6.5) * (1.0 if f.pukul == "Punch_Jab" else 1.3), o.global_position)
		if a >= K[0] - .05: f.pukul = ""; f.kena = -1.0
		return
	if j > 34.0: _selesai(f)
	elif j > 1.32: _maju(f, h, 3.6 if j > 4.0 else 1.5, dt)
	else:
		o.rotation.y = lerp_angle(o.rotation.y, atan2(h.x, h.z), 1 - exp(-dt * 9)); o.main_("Diam", 1.0, .2)
		if f.jeda <= 0 and dy < 1.6 and not u.nasib.pingsan_: f.pukul = ["Punch_Jab", "Punch_Cross"][randi() % 2]; f.kena = -1.0; f.jeda = randf_range(1.3, 2.3); main_sekali(o, f.pukul, 1.05); bunyi("ayun", o.global_position)
# ---------------------------------------------------------------- dompet yang jatuh
func dompet() -> Petarung:
	for f in F: if f.mode == "jatuh" and f.dompet > 0 and f.o.global_position.distance_to(u.pemain.global_position) < 1.9: return f
	return null
func ambil_dompet(f: Petarung) -> void: var n := f.dompet; f.dompet = 0; u.cerita.ubah("uang", n); if not f.preman: u.hukum.salah(4, 4, f.o.global_position, 1, false, "Dompetnya kamu ambil.")
# ---------------------------------------------------------------- penjual gelap: hanya untuk yang sudah terkenal jahat, hanya malam
func _penjual(p: Pemain) -> void:
	if Engine.get_physics_frames() % 20: return
	var V: Dictionary = u.cerita.V; var layak: bool = V.jahat >= 40 or V.senjata.size() > 0
	if V.jahat >= 40 and not V.sms_senjata and not u.cerita.terikat(): for W in [u.cerita.V, u.cerita.V0]: W.sms_senjata = 1
	if V.jahat >= 40 and V.sms_senjata == 1 and not u.cerita.terikat(): for W in [u.cerita.V, u.cerita.V0]: W.sms_senjata = 2; u.pesan("Nomor tak dikenal: \"Namamu mulai kedengeran. Butuh barang? Malam, di bawah JPO.\"", 11); u._bunyi("klik")
	var buka: bool = layak and (u.nasib.jam >= 20.0 or u.nasib.jam < 4.0) and u.hukum.bintang == 0 and p.global_position.distance_to(Vector3(LAPAK.x, 0, LAPAK.y)) < 90.0
	if buka and penjual == null: penjual = Orang.buat(Orang.warga("bapak"), u.dunia.gabung, u.pejalan.acak); add_child(penjual); penjual.warna(Color(.06, .06, .07), Color(.1, .1, .1), Orang.KULIT[2], Color(.05, .05, .055)); penjual.A.active = true; penjual.main_("Tunggu", 1.0, 0); penjual.global_position = Vector3(LAPAK.x, u.dunia.tinggi(LAPAK.x, LAPAK.y), LAPAK.y); penjual.rotation.y = 2.2; penjual.reset_physics_interpolation()
	elif not buka and penjual: penjual.queue_free(); penjual = null
func dekat_penjual() -> bool: return penjual != null and penjual.global_position.distance_to(u.pemain.global_position) < 2.6
const DAGANGAN := [["pipa", 1, 75000, "Pipa besi"], ["pistol", 24, 2500000, "Pistol Garda 9 dan 24 peluru"], ["senapan", 10, 6500000, "Senapan Rimba 12 dan 10 peluru"], ["smg", 60, 4200000, "Kilat 9 dan 60 peluru"], ["laras", 50, 9500000, "Rajawali 5 dan 50 peluru"], ["kayu", 1, 25000, "Balok kayu"]]; const NAMA_JAHAT := {"smg": 50, "laras": 65}; const PELURU := {"pistol": [24, 180000, "24 peluru Garda 9"], "senapan": [10, 240000, "10 peluru Rimba 12"], "smg": [60, 320000, "60 peluru Kilat 9"], "laras": [50, 520000, "50 peluru Rajawali 5"]}
func belanja(di := "Orang di bawah jembatan") -> void:
	var V: Dictionary = u.cerita.V; var L := []
	for d in DAGANGAN: if not V.senjata.has(d[0]) and V.jahat >= NAMA_JAHAT.get(d[0], 0): L.append(["%s   %s" % [d[3], Layan.rp(d[2])], _beli.bind(d[0], d[1], d[2], d[3])])
	for n in PELURU: if V.senjata.has(n): L.append(["%s   %s" % [PELURU[n][2], Layan.rp(PELURU[n][1])], _beli.bind(n, PELURU[n][0], PELURU[n][1], PELURU[n][2])])
	var cu: Kendaraan = u.bengkel.curian_dekat(u.pemain.global_position); if cu: L.append(["Jual %s curian   +%s" % [Kendaraan.SIFAT[cu.jenis][0], Layan.rp(int(Bengkel.harga_jual(cu) * .35 / 5000.0) * 5000)], u.bengkel.jual_curian.bind(cu)])
	L.append(["Tidak jadi", func(): pass]); u.pilihan(di, "\"Barang gelap. Ketahuan polisi, tanggung sendiri.\"\nUangmu %s" % Layan.rp(int(V.uang)), L)
func _beli(n: String, k: int, harga: int, nama: String) -> void:
	if u.cerita.V.uang < harga: u.pesan("\"Uangnya mana? Jangan main-main sama saya.\"", 4); return
	u.cerita.bayar(harga); beri(n, k); u.cerita.ubah("jahat", 2 if tumpul(n) else 5); pakai = n; _pasang(); u.pesan("Dapat %s." % nama, 4)
	if not tumpul(n) and randf() < .12: u.hukum.naikkan(2); u.pesan("Jebakan! Pembeli lain itu polisi.", 5)
func disita() -> void:   # tertangkap: senjata api dan pelurunya hilang
	for W in [u.cerita.V, u.cerita.V0]: W.senjata = {}
	pakai = ""; _pasang(); bubar()
# ---------------------------------------------------------------- preman malam
func _preman(dt: float, p: Pemain) -> void:
	if u.nasib.beku or F.any(func(f): return f.preman): return
	if (u.nasib.jam >= 21.0 or u.nasib.jam < 4.0) and p.motor == null and p.urusan == "" and u.hukum.bintang == 0 and not u.sibuk() and u.ruang < .1: _begal -= dt
	if _begal > 0 or u.cerita.aktif or u.dunia.di_lahan("rumah", p.global_position, 20.0): return
	_begal = randf_range(420, 800); munculkan_preman(2 if u.cerita.V.nama < 70 else 1)
func munculkan_preman(n: int, tanya := true) -> void:
	var p: Pemain = u.pemain; var b: Vector3 = u.kamera.global_basis.z; b.y = 0; b = b.normalized(); var L := []
	for i in n:
		var f := Petarung.new(); f.o = Orang.buat(Orang.warga(["bapak", "pria2"][i % 2]), u.dunia.gabung, u.pejalan.acak); add_child(f.o); f.o.warna(Color(.10, .09, .09) if i else Color(.38, .05, .05), Color(.1, .1, .1), Orang.KULIT[2], Color(.07, .08, .10)); f.preman = true; f.dompet = randi_range(15, 60) * 1000; f.darah = 110; siapkan(f.o); f.o.A.active = true; f.o.main_("Diam", 1.0, 0.0)
		var P := p.global_position + b.rotated(Vector3.UP, .5 - i) * 2.4; P.y = u.dunia.tinggi_di(P.x, P.z, p.y + .5); f.o.global_position = P; f.o.rotation.y = atan2(p.global_position.x - P.x, p.global_position.z - P.z); f.o.reset_physics_interpolation(); f.jeda = 1.0 + i * .7; F.append(f); L.append(f)
	if not tanya: u.pesan("Tahan tombol Tangkis saat dipukul.", 5); return
	var minta := mini(20000, int(u.cerita.V.uang)); u.pilihan("Dicegat preman", "\"Malam-malam sendirian, Bos? Bagi uang rokok.\"", [["Kasih %s" % Layan.rp(minta), func(): u.cerita.bayar(minta); u.pesan("Mereka pergi sambil ketawa.", 4); for f in L: f.mode = "lari"; f.t = 0], ["Lawan", func(): u.pesan("Tahan tombol Tangkis saat dipukul.", 5)]])
