class_name Nasib extends Node
## Jam permainan, hari, dan badan tokoh utama: tenaga, kenyang, sehat. Siang dan malam bergeser sendiri.
## Saat diuji (ada argumen) jamnya beku kecuali ada argumen "waktu", supaya uji lama tetap sama.
const DETIK_PER_JAM := 90.0; const HARI := ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"]
var u: Node; var jam := 10.0; var hari := 0; var tenaga := 100.0; var kenyang := 100.0; var sehat := 100.0; var beku := false; var makan_ibu := -99.0; var _peringatan := ""; var _g := -1.0; var _t := 0.0; var pingsan_ := false
func siap(ut: Node) -> void: u = ut; var a := OS.get_cmdline_user_args(); beku = a.size() > 0 and not "waktu" in a; if beku: jam = 21.0 if u.atur.malam else 10.0
func total() -> float: return hari * 24.0 + jam
func data() -> Dictionary: return {"jam": jam, "hari": hari, "tenaga": tenaga, "kenyang": kenyang, "sehat": sehat, "ibu": makan_ibu, "cuaca": u.cuaca.data()}
func pasang(d) -> void:   # simpanan lama belum punya ini
	if not d is Dictionary: d = {}
	jam = clampf(float(d.get("jam", 6.0)), 0, 23.999); hari = maxi(0, int(d.get("hari", 0))); tenaga = clampf(float(d.get("tenaga", 100)), 1, 100); kenyang = clampf(float(d.get("kenyang", 90)), 0, 100); sehat = clampf(float(d.get("sehat", 100)), 1, 100); makan_ibu = float(d.get("ibu", -99)); _g = -1; u.cuaca.pasang(d.get("cuaca")); segar(true)
func teks_jam(j := -1.0) -> String: var m := roundi((jam if j < 0 else j) * 60.0) % 1440; return "%02d.%02d" % [m / 60, m % 60]
func nama_hari() -> String: return HARI[hari % 7]
## maju ke jam tertentu; kalau sudah lewat berarti besok
func ke_jam(j: float) -> void: maju(fposmod(j - jam, 24.0), "")
## melewatkan waktu sekaligus (naik kendaraan, menunggu, tidur). cara: "" biasa, "tidur" memulihkan
func maju(n: float, cara := "") -> void:
	jam += n; while jam >= 24.0: jam -= 24.0; hari += 1
	if cara == "tidur": tenaga = minf(100, tenaga + n * 14.0); kenyang = maxf(8, kenyang - n * 2.6); sehat = minf(100, sehat + n * (4.0 if kenyang > 25 else 1.0))
	elif cara == "": tenaga = maxf(4, tenaga - n * 2.4); kenyang = maxf(0, kenyang - n * 4.6)
	_g = -1; segar(true)
## lama tidur tergantung lelah dan sakitnya
func lama_tidur() -> float: return clampf(2.0 + (100 - tenaga) * .06 + (100 - sehat) * .025, 2.0, 10.0)
func boleh_tidur() -> bool: return tenaga < 88 or ((jam >= 20.5 or jam < 4.0) and tenaga < 97)
static func gelap_di(j: float) -> float: return 1.0 - smoothstep(5.1, 6.1, j) if j < 12 else smoothstep(17.7, 18.7, j)
func segar(paksa := false) -> void:
	if beku and not paksa: return
	var g := gelap_di(jam); u.suasana_(g, jam); _g = g
func _process(dt: float) -> void:
	if u == null or u.kontrol == null: return
	if not beku and not u.berhenti():
		jam += dt / DETIK_PER_JAM; if jam >= 24.0: jam -= 24.0; hari += 1
		_badan(dt / DETIK_PER_JAM)
	_t -= dt; if _t <= 0: _t = .5; segar()
func _badan(h: float) -> void:
	var p: Pemain = u.pemain; var pakai := 3.0
	if p.motor == null: pakai += 16.0 if p.laju > 2.6 else (1.6 if p.laju > .4 else 0.0)
	elif p.urusan != "tumpang": pakai += 1.6
	if kenyang < 15: pakai *= 1.7
	tenaga = maxf(0, tenaga - pakai * h); kenyang = maxf(0, kenyang - 5.2 * h)
	if kenyang <= 0: sehat = maxf(0, sehat - 5.0 * h)
	elif kenyang > 45 and tenaga > 30: sehat = minf(100, sehat + 2.5 * h)
	var w := "lapar" if kenyang < 20 else ("lelah" if tenaga < 22 else ("sakit" if sehat < 25 else ""))
	if w != _peringatan:
		_peringatan = w; if w != "": u.pesan({"lapar": "Perut keroncongan. Cari makan dulu.", "lelah": "Badan sudah berat. Pulang, tidur dulu.", "sakit": "Badan sakit semua. Istirahat di rumah."}[w], 5)
	if (tenaga <= 0 or sehat <= 0) and not pingsan_ and not u.cerita.terikat() and p.urusan == "" and not p.udara: u.pingsan("Kecapekan. Orang lewat menggotongmu pulang." if sehat > 0 else "Tidak sadarkan diri. Orang lewat menggotongmu pulang.")
func terluka(n: float) -> void: if not beku: sehat = maxf(0, sehat - n)
func makan(harga: int, isi: float, t: String) -> bool:
	if u.cerita.V.uang < harga: u.pesan("Uangnya kurang. %s harganya %s." % [t, Layan.rp(harga)]); return false
	u.cerita.bayar(harga); kenyang = minf(100, kenyang + isi); tenaga = minf(100, tenaga + isi * .12); sehat = minf(100, sehat + isi * .05); u._bunyi("klik"); u.pesan("Makan %s. Kenyang." % t if kenyang > 80 else "Makan %s." % t); return true
