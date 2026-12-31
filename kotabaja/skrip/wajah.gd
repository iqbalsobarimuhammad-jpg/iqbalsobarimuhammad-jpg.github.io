class_name Wajah extends Node
## Yang hidup di kepala orang: kedip, mulut waktu bicara, raut muka, dan rambut yang mengayun. Hanya bekerja kalau dekat kamera.
const RASA := {"": {}, "senang": {"senyum": .85, "alis": .25}, "ramah": {"senyum": .45}, "marah": {"kerut": 1.0, "senyum": -.45}, "sedih": {"senyum": -.55, "alis": .5, "kerut": .2}, "kaget": {"alis": 1.0}, "heran": {"alis": .7, "kerut": .25}, "sinis": {"senyum": .35, "kerut": .45}, "tegang": {"kerut": .55, "senyum": -.2}}
const VOKAL := {"a": 1.0, "o": .75, "e": .60, "i": .42, "u": .34}
var o: Orang; var teks := ""; var rasa := ""; var pejam := false; var _h := 0.0; var _kedip := 0.0; var _jeda := 1.0; var _dekat := false; var _cek := 0.0; var _mulut := 0.0; var _nilai := {"senyum": 0.0, "alis": 0.0, "kerut": 0.0}; var _ix := {}; var _jaring: Mesh; var _ujung := Vector3.ZERO; var _laju := Vector3.ZERO; var _isi := Vector2.ZERO
var _lirik := Vector2.ZERO; var _lirik_k := Vector2.ZERO; var _lirik_h := 1.0
static func pasang(o_: Orang) -> void:
	if o_.wajah: return
	var w := Wajah.new(); w.o = o_; o_.wajah = w; w._jeda = randf_range(.5, 4.5); w._cek = randf() * .5; o_.add_child(w)
func bicara(t: String, r := "") -> void: teks = t.to_lower(); _h = 0.0; rasa = r if r != "" else tebak(t)
func diam(r := "") -> void: teks = ""; rasa = r
func sedang_bicara() -> bool: return teks != ""
## raut dari kalimatnya, kalau naskah tidak menyebutkan
static func tebak(t: String) -> String:
	var k := t.to_lower()
	for z in [["senang", ["haha", "hehe", "alhamdulillah", "makasih", "terima kasih", "mantap", "syukur"]], ["sedih", ["maaf", "sudah enggak ada", "meninggal", "capek"]], ["marah", ["awas", "jangan main", "kurang ajar", "berani-berani"]]]: for x in z[1]: if x in k: return z[0]
	if t.ends_with("!"): return "kaget"
	if "?" in t: return "heran"
	return ""
func _process(dt: float) -> void:
	_cek -= dt
	if _cek <= 0.0: _cek = .4; var c := get_viewport().get_camera_3d(); _dekat = c != null and o.is_visible_in_tree() and c.global_position.distance_squared_to(o.global_position) < (196.0 if c.fov > 30 else 400.0)
	if not _dekat: return
	dt = minf(dt, .05); _ayunkan(dt)
	_jeda -= dt; if _jeda <= 0.0: _jeda = randf_range(1.8, 5.5) if randf() > .14 else .22; _kedip = 1.0
	if _kedip > 0.0: _kedip = maxf(0, _kedip - dt / .17)
	var tutup := 1.0 if pejam else sin(_kedip * PI); var m := 0.0
	if teks != "":   # bibir mengikuti huruf kira-kira 13 huruf per detik
		_h += dt * 13.0; var i := int(_h)
		if i >= teks.length(): teks = ""
		else: m = VOKAL.get(teks[i], 0.0 if teks[i] in ["m", "b", "p", " ", ".", ",", "?", "!"] else .20)
	_mulut = lerpf(_mulut, m, 1 - exp(-dt * 24.0)); var b := o.muka
	if b.mesh != _jaring: _jaring = b.mesh; _ix = {}; for e in Rupa.EKSPRESI: var k := b.find_blend_shape_by_name(e); if k >= 0: _ix[e] = k
	var isi := Vector2(snappedf(tutup, .02), snappedf(_mulut, .02) if _ix.size() else 0.0)
	if isi != _isi: _isi = isi; b.set_blend_shape_value(b.find_blend_shape_by_name("kedip"), isi.x)
	if _ix.is_empty(): return
	_lirik_h -= dt
	if _lirik_h <= 0.0: _lirik_h = randf_range(.5, 2.8); _lirik = Vector2(randf_range(-.16, .16), randf_range(-.05, .05)) if randf() < .55 else Vector2.ZERO
	_lirik_k = _lirik_k.lerp(_lirik, 1 - exp(-dt * 28.0)); b.set_instance_shader_parameter("lirik", Vector4(_lirik_k.x, _lirik_k.y, 0, 0))
	b.set_blend_shape_value(_ix.mulut, isi.y); if o.has_meta("diri"): Diri.raut(o, isi.y, _nilai.senyum)
	var R: Dictionary = RASA.get(rasa if o._mode not in Orang.PUKUL else "marah", {})
	for e in _nilai: _nilai[e] = move_toward(_nilai[e], R.get(e, 0.0), dt * 3.2); b.set_blend_shape_value(_ix[e], snappedf(_nilai[e], .01))
## ujung rambut panjang = titik berpegas yang tertinggal di belakang kepala dan tertahan angin
func _ayunkan(dt: float) -> void:
	if not o.get_meta("berhelai", false): return
	var x: MeshInstance3D = o.get_meta("helai"); if not x.visible: return
	var T := o.akar.global_transform; var A := T * Vector3(0, 1.45, -.09) + (Vector3.DOWN + T.basis.y.normalized()) * .16
	if A.distance_squared_to(_ujung) > 1.0: _ujung = A; _laju = Vector3.ZERO; return
	for k in 2: _laju += ((A - _ujung) * 105.0 - _laju * 2.1) * dt * .5; _ujung += _laju * dt * .5
	var d := _ujung - A; var j := d.length(); if j > .11: d *= .11 / j; _ujung = A + d; _laju *= .7
	x.set_instance_shader_parameter("ayun", x.global_transform.basis.inverse() * (d + (Vector3.DOWN + T.basis.y.normalized()) * .16))
