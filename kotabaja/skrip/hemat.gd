class_name Hemat extends Node
## Menjaga kelancaran di HP yang lebih lemah: kalau FPS turun, ketajaman gambar dikurangi sedikit, lalu jumlah kendaraan, orang, dan jarak pandang. Naik lagi pelan-pelan kalau sudah longgar.
const LANGKAH := [[1.0, 0], [.87, 0], [.76, 0], [.82, 1], [.76, 2]]   # [pengali ketajaman, turun berapa tingkat grafis]
const JENDELA := 4.0; const RENDAH := 32.0
var u: Node; var tingkat := 0; var aktif := false; var _t := 0.0; var _n := 0; var _longgar := 0.0; var _naik := -99.0; var _tahan := 0.0; var _jam := 0.0; var _tunggu := 10.0
func siap(ut: Node) -> void: u = ut; aktif = OS.has_feature("mobile")
func skala() -> float: return LANGKAH[tingkat][0]
func turun() -> int: return LANGKAH[tingkat][1]
func ulang() -> void: tingkat = 0; _t = 0; _n = 0; _longgar = 0; _tahan = 0; _tunggu = 6.0
func _process(dt: float) -> void:
	if not aktif or u.kontrol == null or not u.atur.oto: return
	if u.berhenti() or u.tirai.color.a > .01 or dt > .5: _t = 0; _n = 0; _tunggu = maxf(_tunggu, 2.0); return   # layar gelap dan jeda tidak dihitung
	_jam += dt; _tahan -= dt; if _tunggu > 0: _tunggu -= dt; return
	_t += dt; _n += 1; if _t >= JENDELA: nilai(_n / _t); _t = 0; _n = 0
## satu jendela pengukuran selesai
func nilai(fps: float) -> void:
	var batas: float = minf(Engine.max_fps if Engine.max_fps > 0 else 60, 60)
	if fps < RENDAH:
		_longgar = 0; if tingkat >= LANGKAH.size() - 1: return
		if _jam - _naik < 20.0: _tahan = 180.0   # baru dinaikkan langsung berat lagi: jangan dicoba lama
		_pasang(tingkat + 1)
	elif fps > batas * .92:
		_longgar += JENDELA; if _longgar >= 24.0 and tingkat > 0 and _tahan <= 0: _naik = _jam; _pasang(tingkat - 1)
	else: _longgar = 0
func _pasang(n: int) -> void:
	var lama := turun(); tingkat = n; _longgar = 0; _tunggu = 2.5
	if turun() != lama: u.terapkan()
	else: u.ketajaman()
