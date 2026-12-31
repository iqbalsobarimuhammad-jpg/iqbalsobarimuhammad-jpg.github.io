class_name Kendaraan extends Node3D
## Jaring mobil/motor yang sudah digabung. Muka menghadap +X seperti modelnya. Data mobil (roda, kabin) ditulis oleh alat/mobil.py.
static var RODA := {"matic": [["roda_d", .64, .265, 0], ["roda_b", -.62, .265, 0]], "listrik": [["roda_d", .64, .255, 0], ["roda_b", -.62, .255, 0]], "bebek": [["roda_d", .66, .285, 0], ["roda_b", -.62, .285, 0]], "sport": [["roda_d", .70, .30, 0], ["roda_b", -.68, .30, 0]]}
static var LAMPU := {"matic": [.75, .82, 0.0], "listrik": [.72, .845, 0.0], "bebek": [.72, .84, 0.0], "sport": [.8, .82, 0.0], "mpv": [2.1, .72, .72], "hatch": [1.8, .7, .68], "angkot": [1.9, .75, .62], "truk": [2.15, .85, .72], "sedan": [2.15, .70, .72], "taksi": [2.15, .70, .72], "balap": [2.15, .57, .78], "bullet": [2.46, .70, .60], "safari": [2.22, .90, .62], "cargo": [2.8, .92, .74], "pikap": [2.3, .84, .74], "bus": [3.75, .82, .74], "tronton": [4.1, .78, .86], "forklift": [.66, 1.98, .37]}
static var PANJANG := {"matic": 1.0, "listrik": 1.0, "bebek": 1.0, "sport": 1.0}; static var LEBAR := {}; static var TINGGI := {}; static var KABIN := {}; static var BELOK := {}
const POSE := {"listrik": "matic"}   # motor yang posisi duduknya sama
## nama, laju maks (m/s), tenaga (m/s2), sudut roda (derajat), cengkeraman (m/s2), rem (m/s2), jarak kamera, suara
const SIFAT := {"matic": ["Motor matic", 21.0, 5.2, 38, 8.5, 13.0, 4.7, "motor"], "listrik": ["Skuter listrik", 19.0, 6.4, 38, 8.5, 13.0, 4.7, "listrik"], "bebek": ["Motor bebek", 23.0, 5.6, 38, 8.5, 13.0, 4.7, "motor"], "sport": ["Motor sport", 31.0, 8.0, 38, 8.5, 13.0, 4.7, "motor"],
	"mpv": ["Mobil keluarga", 28.0, 4.4, 34, 7.6, 11.0, 6.4, "mobil"], "hatch": ["Mobil kota", 27.0, 4.3, 36, 7.8, 11.0, 6.0, "mobil"], "sedan": ["BajaSedan LX", 34.0, 5.2, 34, 8.2, 12.0, 6.3, "mobil"], "taksi": ["Taksi", 29.0, 4.6, 34, 7.8, 11.5, 6.3, "mobil"], "bullet": ["Bullet 70 Rebel", 43.0, 8.6, 32, 7.4, 10.5, 6.5, "balap"], "safari": ["Terra Safari 4x4", 31.0, 5.4, 36, 7.4, 11.0, 6.9, "diesel"], "cargo": ["Cargo Master UT", 32.0, 5.6, 33, 7.0, 10.5, 7.6, "diesel"], "balap": ["Apex V8", 48.0, 9.5, 33, 11.5, 15.0, 6.0, "balap"], "angkot": ["Angkot", 23.0, 3.6, 37, 6.4, 9.5, 6.4, "mobil"], "pikap": ["Pikap", 28.0, 4.4, 34, 6.8, 10.5, 6.8, "diesel"], "truk": ["Truk boks", 22.0, 2.9, 36, 5.2, 8.5, 8.2, "diesel"], "bus": ["Bus", 24.0, 2.5, 40, 4.8, 7.5, 11.0, "diesel"], "tronton": ["Truk baja", 20.0, 1.9, 40, 4.2, 6.5, 12.0, "diesel"], "forklift": ["Forklift", 5.2, 2.4, 62, 3.6, 6.0, 5.2, "listrik"]}
var jenis := ""; var badan: MeshInstance3D; var roda: Array[MeshInstance3D] = []; var putar := 0.0; var dua := false; var miring: Node3D; var utuh := false; var _m := []; var gantung: Node3D; var stang: Node3D; var pegas := [Vector2.ZERO, Vector2.ZERO, Vector2.ZERO]; var _kasar := 0.0
var kabin := {}; var _isi: Node3D; var pintu: Node3D; var setir: Node3D; var garpu: MeshInstance3D; var angkat := 0.0; var bahan: Material; var _w := Color.WHITE; var _w2 := Color(.1, .1, .1); var _rem := 0.0; var as_ := 2.6; var poros := 0.0; var tubuh: StaticBody3D; var mod := {}; var rusak := 0.0; var bensin := -1.0; var beban := 0.0; var _tambah: Node3D
const POROS := Vector3(.44, 1.0, 0); const SUMBU := Vector3(-.2707, .9627, 0)
static func muat() -> void:   # sekali saja: gabungkan data mobil dari alat/mobil.py
	if KABIN.size(): return
	var D: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://aset/gabung/mobil.json"))
	for j in D: RODA[j] = D[j].roda; PANJANG[j] = D[j].ukuran[0]; LEBAR[j] = D[j].ukuran[1]; TINGGI[j] = D[j].ukuran[2]; KABIN[j] = D[j].kabin; BELOK[j] = D[j].belok.map(func(x): return int(x))
## sifat sesudah dimodifikasi dan sesudah rusak
func sifat() -> Array:
	var s: Array = SIFAT[jenis]; if mod.is_empty() and rusak < 55.0 and bensin != 0.0 and beban == 0.0: return s
	s = s.duplicate(); var m := int(mod.get("mesin", 0)); s[1] *= 1.0 + .07 * m + (.02 if mod.get("knalpot", 0) else 0.0); s[2] *= 1.0 + .17 * m + (.05 if mod.get("knalpot", 0) else 0.0); s[5] *= 1.0 + .20 * int(mod.get("rem", 0)); s[4] *= 1.0 + .13 * int(mod.get("ban", 0)) + (.05 if mod.get("ceper", 0) else 0.0)
	if beban != 0.0: s[1] *= 1.0 - .22 * beban; s[2] *= 1.0 - .42 * beban; s[5] *= 1.0 - .34 * maxf(0, beban)   # muatan berat: lambat dan susah berhenti
	if bensin == 0.0: s[2] = 1.4 if dua and rusak < 100.0 else 0.0; s[1] = 2.2   # motor kosong masih bisa didorong
	elif rusak >= 100.0: s[2] = 0.0
	elif rusak >= 55.0: s[1] *= lerpf(.8, .45, (rusak - 55.0) / 45.0); s[2] *= .7
	return s
func ceper_() -> float: return .055 if mod.get("ceper", 0) else 0.0
## bagian tambahan yang kelihatan: neon kolong, sayap, boks antar
func pasang_mod(d: Dictionary) -> void:
	mod = {}; for b in d: if int(d[b]) > 0: mod[b] = int(d[b])   # angka dari JSON selalu pecahan
	if _tambah: _tambah.queue_free(); _tambah = null
	gantung.position.y = -ceper_(); if ceper_() > 0 and utuh: satu(false)
	if not (mod.has("neon") or mod.has("sayap") or mod.has("boks")): return
	_tambah = Node3D.new(); gantung.add_child(_tambah); var hitam := StandardMaterial3D.new(); hitam.albedo_color = Color(.025, .027, .03); hitam.roughness = .32; hitam.metallic_specular = .6
	var kotak_ := func(u: Vector3, p: Vector3, b: Material, r := Vector3.ZERO) -> void: var x := MeshInstance3D.new(); var m := BoxMesh.new(); m.size = u; x.mesh = m; x.material_override = b; x.position = p; x.rotation = r; _tambah.add_child(x)
	if mod.has("neon"):
		var w: Color = Bengkel.NEON[mod.neon][1]; var x := MeshInstance3D.new(); var m := PlaneMesh.new(); m.size = Vector2(PANJANG[jenis] * 2 + (.5 if dua else 1.0), 1.1 if dua else LEBAR[jenis] * 2 + 1.0); x.mesh = m; var b := ShaderMaterial.new(); b.shader = _neon(); b.set_shader_parameter("w", Vector3(w.r, w.g, w.b)); x.material_override = b; x.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; x.position.y = .05 + ceper_(); _tambah.add_child(x)
		var l := OmniLight3D.new(); l.omni_range = 1.7 if dua else 2.6; l.light_energy = .8; l.light_color = w; l.position.y = .16; l.light_specular = .1; _tambah.add_child(l)
	if mod.has("sayap"):
		var t := _ekor(); var p: float = -PANJANG[jenis] + .24; var l: float = LEBAR[jenis] * .80
		for s in [1, -1]: kotak_.call(Vector3(.16, .20, .022), Vector3(p + .04, t + .07, s * l * .62), hitam, Vector3(0, 0, .25)); kotak_.call(Vector3(.27, .10, .018), Vector3(p, t + .19, s * l), hitam)
		kotak_.call(Vector3(.23, .022, l * 2), Vector3(p, t + .175, 0), hitam, Vector3(0, 0, -.14))
	if mod.has("boks"):
		var h := StandardMaterial3D.new(); h.albedo_color = Color(.02, .30, .22); h.roughness = .55; var T: Array = {"bebek": [-.80, .86], "matic": [-.80, .88], "listrik": [-.80, .87]}.get(jenis, [-.80, .9]); kotak_.call(Vector3(.40, .34, .44), Vector3(T[0] - .07, T[1] + .18, 0), h); kotak_.call(Vector3(.42, .05, .46), Vector3(T[0] - .07, T[1] + .36, 0), hitam); kotak_.call(Vector3(.34, .03, .30), Vector3(T[0], T[1] - .005, 0), hitam)
		for s in [[Vector3(-.275, .19, 0), -PI / 2], [Vector3(-.07, .19, .224), 0.0], [Vector3(-.07, .19, -.224), PI]]: var q := Label3D.new(); q.text = "TARIKAN"; q.font_size = 40; q.pixel_size = .0019; q.outline_size = 0; q.modulate = Color(1, .80, .25); q.position = Vector3(T[0], T[1], 0) + s[0]; q.rotation.y = s[1]; q.visibility_range_end = 22; _tambah.add_child(q)
static var _sn: Shader
static func _neon() -> Shader:
	if _sn == null: _sn = Shader.new(); _sn.code = "shader_type spatial; render_mode unshaded, blend_add, depth_draw_never, shadows_disabled, cull_disabled; uniform vec3 w; global uniform float malam; void fragment(){ vec2 q=abs(UV-.5)*2.; float a=(1.-smoothstep(.45,1.,q.x))*(1.-smoothstep(.35,1.,q.y)); ALBEDO=w*(.28+.72*malam); ALPHA=a*a*.9; }"
	return _sn
static var _ek := {}
func _ekor() -> float:   # tinggi bodi di dekat ujung belakang
	if not _ek.has(jenis):
		var t := 0.0; var p: float = PANJANG[jenis]
		for i in _m[0].get_surface_count(): for v: Vector3 in _m[0].surface_get_arrays(i)[Mesh.ARRAY_VERTEX]: if v.x < -p + .42 and v.x > -p + .10: t = maxf(t, v.y)
		_ek[jenis] = t
	return _ek[jenis]
static func jaring(n: String) -> Mesh: var p := "res://aset/gabung/%s.res" % n; return load(p) if ResourceLoader.exists(p) else null
static func buat(j: String, b: Material, w: Color) -> Kendaraan:
	muat(); var k := Kendaraan.new(); k.jenis = j; k.bahan = b; k.dua = RODA[j].size() == 2; k.kabin = KABIN.get(j, {}); k.miring = Node3D.new(); k.add_child(k.miring); k.gantung = Node3D.new(); k.miring.add_child(k.gantung); var tutup := jaring("%s_%s" % [j, j]); k.badan = k._bagian(tutup if tutup else jaring(j + "_badan"), k.gantung); k.badan.lod_bias = 3.0 if j == "forklift" else 1.0
	for r in RODA[j]: var m := k._bagian(jaring("%s_%s" % [j, r[0]]), k.miring); m.position = Vector3(r[1], r[2], r[3]); m.lod_bias = .5 if RODA[j].size() == 2 else 1.6; k.roda.append(m)
	if k.dua: k.stang = Node3D.new(); k.stang.position = POROS; k.gantung.add_child(k.stang); var g := k._bagian(jaring(j + "_stang"), k.stang); g.position = -POROS; g.lod_bias = .6; k.as_ = RODA[j][0][1] - RODA[j][1][1]
	else:   # jarak sumbu & letak poros yang tidak berbelok
		var bl := 0.0; var tt := 0.0; var nt := 0
		for i in RODA[j].size():
			if i / 2 in BELOK[j]: bl = RODA[j][i][1]
			else: tt += RODA[j][i][1]; nt += 1
		k.poros = tt / nt; k.as_ = absf(bl - k.poros)
	var gp := jaring(j + "_garpu"); if gp: k.garpu = k._bagian(gp, k.gantung); k.garpu.lod_bias = .6
	k._m = [k.badan.mesh, jaring(j + "_utuh")]; k.warna(w); k.satu(true); return k
func _bagian(m: Mesh, ke: Node) -> MeshInstance3D: var x := MeshInstance3D.new(); x.mesh = m; x.material_override = bahan; ke.add_child(x); return x
func warna(w: Color) -> void: _w = w; _warnai()
func warna_dua(w: Color) -> void: _w2 = w; _warnai()
func _warnai() -> void: for m: MeshInstance3D in find_children("*", "MeshInstance3D", true, false): if m.material_override == bahan and not m.get_parent() is Skeleton3D: m.set_instance_shader_parameter("w_utama", _w); m.set_instance_shader_parameter("w_dua", _w2)
## satu jaring saja (roda ikut badan) untuk yang parkir atau jauh
func satu(ya: bool) -> void:
	if utuh == ya: return
	if ya and ceper_() > 0:   # yang ceper tetap memakai roda terpisah
		if _isi: rinci(false)
		gantung.position.y = -ceper_(); return
	utuh = ya; badan.mesh = _m[1 if ya else 0]
	for r in roda: r.visible = not ya
	if stang: stang.visible = not ya
	if garpu: garpu.visible = not ya
	if ya and _isi: rinci(false)
static var _bening: StandardMaterial3D
## bagian dalam: kabin, setir, kaca tembus, pintu yang bisa dibuka. Hanya untuk mobil yang dipakai pemain.
func rinci(ya: bool) -> void:
	if kabin.is_empty(): return
	if not ya:
		if _isi: _isi.queue_free(); _isi = null; pintu = null; setir = null; badan.visible = true
		return
	if _isi: return
	if _bening == null: _bening = StandardMaterial3D.new(); _bening.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; _bening.albedo_color = Color(.05, .07, .08, .30); _bening.roughness = .04; _bening.metallic_specular = .9; _bening.cull_mode = BaseMaterial3D.CULL_DISABLED
	satu(false); _isi = Node3D.new(); gantung.add_child(_isi); badan.visible = false; var b := _bagian(jaring(jenis + "_badan"), _isi); b.lod_bias = 1.5; var kc := jaring(jenis + "_kaca"); if kc: _kaca(kc, _isi)
	setir = Node3D.new(); setir.position = Vector3(kabin.setir[0], kabin.setir[1], kabin.setir[2]); _isi.add_child(setir); _bagian(jaring(jenis + "_setir"), setir); setir_(0)
	if kabin.engsel: pintu = Node3D.new(); pintu.position = Vector3(kabin.engsel[0], 0, kabin.engsel[1]); _isi.add_child(pintu); _bagian(jaring(jenis + "_pintu"), pintu).lod_bias = 1.5; var pk := jaring(jenis + "_pintu_kaca"); if pk: _kaca(pk, pintu)
	_warnai()
func _kaca(m: Mesh, ke: Node) -> void: var x := MeshInstance3D.new(); x.mesh = m; x.material_override = _bening; x.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; ke.add_child(x)
func pintu_(u: float) -> void: if pintu: pintu.rotation.y = u * 1.12
func setir_(a: float) -> void: if setir: setir.basis = Basis(Vector3.BACK, PI / 2 - kabin.setir[3]) * Basis(Vector3.UP, a)
func kursi() -> Vector3: return Vector3(kabin.kursi[0], kabin.dz, kabin.kursi[1])
func garpu_(x: float) -> void: angkat = clampf(x, 0, 1.55); if garpu: garpu.position.y = angkat
func gelinding(jarak: float, belok := 0.0) -> void:
	putar = fposmod(putar - jarak / RODA[jenis][0][2], TAU)
	if dua:
		var q := Basis(SUMBU, belok); stang.basis = q; var R: Array = RODA[jenis][0]; roda[0].position = POROS + q * (Vector3(R[1], R[2], R[3]) - POROS); roda[0].basis = q * Basis(Vector3.BACK, putar); roda[1].basis = Basis(Vector3.BACK, putar); return
	for i in roda.size(): roda[i].basis = Basis(Vector3.UP, (belok if BELOK[jenis][0] == 0 else -belok) if i / 2 in BELOK[jenis] else 0.0) * Basis(Vector3.BACK, putar)
## suspensi: maju = percepatan (m/s2), samping = gaya belok, v = laju (jalan tidak rata)
func ayun(dt: float, maju: float, samping: float, v: float) -> void:
	_kasar += v * dt; var ks := minf(absf(v) / 12.0, 1.0); var n := (sin(_kasar * 1.7) * sin(_kasar * .53 + 1.0) + .5 * sin(_kasar * 4.1)) * ks; var S := [clampf(maju * (.011 if dua else .0075), -.09, .07), 0.0 if dua else clampf(samping * .011, -.075, .075), n * (.006 if dua else .008)]; var f := 15.0 if dua else (10.5 if PANJANG[jenis] < 2.6 else 7.0)
	if jenis == "balap" or jenis == "forklift": S[0] *= .4; S[1] *= .35; f = 15.0
	for i in 3: var x: Vector2 = pegas[i]; x.y += ((S[i] - x.x) * f * f - 2 * .32 * f * x.y) * dt; x.x += x.y * dt; pegas[i] = x
	gantung.rotation = Vector3(pegas[1].x, 0, pegas[0].x); gantung.position.y = -ceper_() + pegas[2].x - (absf(pegas[0].x) * .18 if dua else 0.0)
func rem(x: float) -> void:
	if x == _rem: return
	_rem = x; badan.set_instance_shader_parameter("rem", x)
	if _isi: for m: MeshInstance3D in _isi.find_children("*", "MeshInstance3D", true, false): if m.material_override == bahan: m.set_instance_shader_parameter("rem", x)
## badan keras untuk kendaraan parkir (orang & mobil lain tidak tembus)
func keras(ya: bool) -> void:
	if tubuh: tubuh.queue_free(); tubuh = null
	if not ya: return
	tubuh = StaticBody3D.new(); tubuh.collision_layer = 16 if dua else 2; tubuh.collision_mask = 0; var c := CollisionShape3D.new(); c.shape = kotak(jenis); c.position.y = c.shape.size.y / 2 + .1; tubuh.add_child(c); add_child(tubuh)
static func kotak(j: String) -> BoxShape3D: var b := BoxShape3D.new(); b.size = Vector3(PANJANG[j] * 1.94, minf(TINGGI.get(j, 1.6), 1.9), LEBAR[j] * 1.94 if LEBAR.has(j) else .7); return b
static func warna_acak(j: String, a: RandomNumberGenerator) -> Color:
	match j:
		"angkot": return Color(.05, .22, .62) if a.randf() < .7 else Color(.72, .1, .06)
		"truk": return [Color(.75, .55, .06), Color(.08, .25, .55), Color(.8, .8, .78)][a.randi() % 3]
		"taksi": return Color(.10, .36, .72) if a.randf() < .7 else Color(.86, .87, .88)
		"balap": return [Color(.72, .03, .02), Color(.90, .56, .02), Color(.05, .05, .06), Color(.04, .16, .55), Color(.82, .84, .86)][a.randi() % 5]
		"bullet": return [Color(.36, .02, .025), Color(.03, .03, .035), Color(.60, .28, .02), Color(.05, .10, .28)][a.randi() % 4]
		"safari": return [Color(.16, .22, .12), Color(.52, .45, .32), Color(.80, .81, .80), Color(.10, .11, .12)][a.randi() % 4]
		"cargo": return [Color(.82, .83, .84), Color(.05, .05, .06), Color(.42, .04, .03), Color(.06, .12, .26)][a.randi() % 4]
		"pikap": return [Color(.80, .81, .82), Color(.05, .05, .06), Color(.45, .06, .04), Color(.22, .27, .30)][a.randi() % 4]
		"bus": return [Color(.88, .89, .90), Color(.05, .28, .50), Color(.62, .06, .05)][a.randi() % 3]
		"tronton": return [Color(.62, .06, .04), Color(.78, .46, .03), Color(.07, .24, .45), Color(.10, .33, .18)][a.randi() % 4]
		"forklift": return Color(.86, .46, .02)
		"listrik": return [Color(.84, .86, .87), Color(.16, .42, .40), Color(.82, .55, .50), Color(.10, .11, .12)][a.randi() % 4]
	return [Color(.86, .87, .88), Color(.62, .64, .66), Color(.035, .037, .04), Color(.16, .17, .18), Color(.42, .03, .03), Color(.045, .09, .20), Color(.72, .69, .60), Color(.86, .87, .88), Color(.36, .26, .18)][a.randi() % 9]
static func warna_dua_acak(j: String, a: RandomNumberGenerator) -> Color:
	match j:
		"taksi": return Color(.86, .87, .88)
		"safari": return Color(.10, .13, .09)
		"cargo": return Color(.13, .14, .15)
		"bus": return [Color(.85, .42, .03), Color(.80, .82, .84), Color(.88, .68, .08)][a.randi() % 3]
		"tronton": return Color(.10, .11, .12)
		"balap": return Color(.04, .04, .045) if a.randf() < .5 else Color(.85, .86, .88)
		"listrik": return Color(.03, .62, .58)
	return Color(.10, .11, .12)
