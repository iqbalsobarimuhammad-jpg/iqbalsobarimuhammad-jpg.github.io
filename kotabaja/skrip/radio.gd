class_name Radio extends Node
## Radio di kendaraan: tiga stasiun musik (disintesis sendiri, alat/radio.py) dan satu stasiun berita. Beritanya mengikuti ulah pemain.
## Siarannya terus berjalan walau tidak didengar, jadi pindah stasiun tidak mengulang lagu dari awal.
const ST := [["Mati", "", []], ["Goyang 96", "koplo", ["koplo1", "koplo2"]], ["Cadas 101", "metal", ["cadas1", "cadas2"]], ["Senja 88", "lo-fi", ["senja1", "senja2"]], ["Warta 90", "berita", ["warta"]]]
var u: Node; var P: AudioStreamPlayer; var pilih := 1; var _lagu := {}; var _main := ""; var _kuat := 0.0; var jam := 0.0; var antre: Array = []; var teks := ""; var _t := 0.0; var _jeda := 25.0; var papan: PanelContainer; var tulisan: Label; var nama: Label; var suara_id := ""; var _isi := 0; var _iklan := 0; var dibaca := []
func siap(ut: Node) -> void:
	u = ut; P = AudioStreamPlayer.new(); P.volume_db = -80; add_child(P); pilih = clampi(int(u.atur.get("radio", 1)), 0, ST.size() - 1); jam = randf() * 300.0
	if DisplayServer.has_feature(DisplayServer.FEATURE_TEXT_TO_SPEECH) and OS.has_feature("mobile"): _cari_suara.call_deferred()
	papan = PanelContainer.new(); papan.add_theme_stylebox_override("panel", Dialog.gaya(Color(.03, .04, .06, .80), 12, 10)); papan.mouse_filter = Control.MOUSE_FILTER_IGNORE; papan.visible = false; u._lap.add_child(papan); u._lap.move_child(papan, 1); var v := VBoxContainer.new(); v.mouse_filter = Control.MOUSE_FILTER_IGNORE; papan.add_child(v)
	nama = Label.new(); nama.add_theme_font_size_override("font_size", 15); nama.add_theme_color_override("font_color", Kontrol.AKSEN); v.add_child(nama); tulisan = Label.new(); tulisan.add_theme_font_size_override("font_size", 18); tulisan.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; tulisan.custom_minimum_size.x = 600; v.add_child(tulisan)
func _cari_suara() -> void: await get_tree().create_timer(3.0).timeout; var L := DisplayServer.tts_get_voices_for_language("id"); if L.size(): suara_id = L[0]
func boleh() -> bool: var p: Pemain = u.pemain; return p.motor != null and not p.motor.garpu and p.urusan not in ["masuk", "keluar"] or u.angkutan.di_atas() and u.angkutan.ka.is_empty()
func ganti() -> void: pilih = (pilih + 1) % ST.size(); u.atur.radio = pilih; u._simpan(); _henti_bicara(); u._bunyi("klik"); u.pesan("Radio mati" if pilih == 0 else "%s  -  %s" % [ST[pilih][0], ST[pilih][1]], 2.5)
## ---------------- musik
func _process(dt: float) -> void:
	if u == null or u.kontrol == null: return
	jam += dt; var nyala: bool = pilih > 0 and boleh() and not (u.cerita.menu != null); var mau := 0.0
	if nyala: mau = .40 if pilih != 4 else .22; mau *= .45 if teks != "" and pilih != 4 else 1.0; mau *= .35 if u.cerita.dlg.visible or u.cerita.layan.visible else 1.0
	_kuat = move_toward(_kuat, mau, dt * 1.4); P.volume_db = linear_to_db(maxf(_kuat, .0001))
	if nyala: _putar()
	elif _kuat <= .001 and P.playing: P.stop(); _main = ""
	_siaran(dt, nyala)
func _putar() -> void:   # posisi lagu dihitung dari jam siaran
	var L: Array = ST[pilih][2]; for n in L: if not _lagu.has(n): var s: AudioStreamOggVorbis = load("res://aset/radio/%s.ogg" % n); s.loop = true; _lagu[n] = s
	var total := 0.0; for n in L: total += _lagu[n].get_length() * 3.0
	var t := fmod(jam + pilih * 77.0, total); for n in L:
		var l: float = _lagu[n].get_length() * 3.0; if t < l:
			if _main != n or not P.playing: _main = n; P.stream = _lagu[n]; P.play(fmod(t, _lagu[n].get_length()))
			return
		t -= l
## ---------------- berita
const ULAH := {
	"curi": ["Sebuah %s dilaporkan hilang di sekitar %s. Pemiliknya cuma sempat beli gorengan sebentar.", "Pencurian %s terjadi lagi di %s. Polisi mengimbau warga pakai kunci ganda, dan jangan titip kunci ke tukang parkir."],
	"rebut": ["Pengemudi %s dipaksa turun di tengah jalan, di %s. Korban selamat, tapi masih mencari sandalnya.", "Perampasan %s di %s. Saksi bilang pelakunya santai sekali."],
	"tabrak": ["Pejalan kaki tertabrak di %s. Pengemudinya, kata warga, kabur sebelum sempat difoto.", "Kecelakaan di %s. Warga minta polisi tidur ditambah, dan pengemudinya jangan ikut tidur."],
	"lolos": ["Polisi kehilangan jejak seorang buronan di %s. Kapolsek bilang, ini bagian dari strategi.", "Pengejaran di %s berakhir tanpa hasil. Bensin mobil patroli dilaporkan habis di jalan."],
	"tangkap": ["Seorang pemuda diamankan polisi dan ditahan %s jam. Keluarganya bilang, dia anak baik-baik."],
	"rampok": ["%s dirampok. Kasir selamat, uang laci amblas. Polisi menyisir semua jalan keluar kota.", "Perampokan di %s. Pemilik toko minta satu hal: CCTV kelurahan yang mati sejak pelantikan segera dibetulkan."],
	"beli": ["%s ganti pemilik. Pengusaha muda, katanya. Semoga pajaknya juga muda-muda bayarnya."],
	"balap": ["Warga %s mengeluh soal balapan liar tengah malam. Taruhannya, kata warga, jutaan rupiah."],
	"blokade": ["Polisi memasang penghalang jalan di %s. Pengguna jalan dimohon sabar, dan jangan ikut kabur."],
	"heli": ["Helikopter polisi berputar rendah di atas %s. Yang jemurannya terbang, harap sabar.", "Ada helikopter polisi di %s. Kalau Anda merasa tidak bersalah, silakan melambai."],
	"tembak": ["Suara tembakan terdengar di %s. Polisi minta warga tetap di rumah."],
	"tawuran": ["Dua kelompok bentrok di %s. Warga menutup warung lebih awal, kecuali tukang kopi.", "Tawuran pecah di %s. Polisi datang setelah semuanya pulang, sesuai jadwal."],
	"copet": ["Seorang warga mengejar dan melumpuhkan copet di %s. Tas korban kembali utuh. Salut."]}
const BIASA := ["Lowongan baru di kawasan industri dibuka. Syaratnya pengalaman lima tahun, umur maksimal dua puluh dua, dan kenal orang dalam.", "Antrean kendaraan ke pelabuhan Merak pagi ini dua kilometer. Sopir truk sudah mulai main kartu.", "Dinas pekerjaan umum memastikan lubang di jalan kawasan akan ditambal. Pernyataan yang sama disampaikan tahun lalu, dan tahun sebelumnya.",
	"Sebuah lembaga swadaya masyarakat mempertanyakan dana lingkungan pabrik. Pihak perusahaan bilang dananya sudah diserahkan, tinggal dicari ke siapa.", "Cuaca hari ini panas, dengan peluang debu dari kawasan industri. Jemuran sebaiknya di dalam.", "Rapat soal upah minimum kembali ditunda. Konsumsinya, menurut peserta, sudah datang tepat waktu.",
	"Proposal kegiatan pemuda membludak menjelang akhir tahun. Beberapa perusahaan mengaku menerima proposal lomba mancing dari organisasi yang sama, tiga kali.", "Harga sembako naik sedikit. Kata pedagang, sedikit itu relatif.", "Sate bandeng tetap jadi oleh-oleh paling dicari. Bandengnya, kata penjual, tidak ikut antre lowongan."]
const IKLAN := ["Tarikan. Ke mana saja, sama siapa saja, dibayar berapa saja.", "Bengkel Cak Mono. Motor sampean ganteng, dompet sampean diet.", "Bank Kota Baja. Uang di dompet bisa hilang. Uang di sini, hilangnya pakai prosedur.", "Pangkas Rambut Asgar. Masuk gondrong, keluar siap wawancara."]
## dipanggil sistem lain waktu pemain berulah
func kabar(j: String, a = null) -> void:
	var L: Array = ULAH[j]; var s: String = L[randi() % L.size()]; var t := "%s" % u.nama_di(Vector2(u.pemain.global_position.x, u.pemain.global_position.z)); if s.count("%s") == 2: s = s % [str(a).to_lower(), t]
	elif s.count("%s") == 1: s = s % (str(a) if j in ["tangkap", "rampok", "beli", "tawuran"] else t)
	antre = antre.filter(func(x): return x[0] != j); antre.append([j, s, jam + 14.0]); if antre.size() > 4: antre.pop_front()
func _siaran(dt: float, nyala: bool) -> void:
	if teks != "":
		_t -= dt; if _t <= 0 or not nyala: _henti_bicara()
	elif nyala and not u.cerita.dlg.visible and not u.cerita.layan.visible:
		_jeda -= dt; var siap_ := antre.filter(func(x): return x[2] <= jam)
		if siap_.size() and (pilih == 4 and _jeda < 8.0 or _jeda < 15.0): antre.erase(siap_[0]); ucap("Kilas Warta" if pilih != 4 else "Warta 90", siap_[0][1]); _jeda = 45.0 if pilih != 4 else 12.0
		elif pilih == 4 and _jeda <= 0: ucap("Warta 90", BIASA[_isi % BIASA.size()]); _isi += 1; _jeda = 11.0
		elif _jeda <= 0: ucap("Iklan", IKLAN[_iklan % IKLAN.size()]); _iklan += 1; _jeda = 150.0
	papan.visible = teks != "" and u.kontrol.visible and nyala
	if papan.visible: papan.reset_size(); var a: Rect2 = u.kontrol.aman; papan.position = Vector2(u.kontrol.L_.x / 2 - papan.size.x / 2, a.end.y - 100 - papan.size.y)
func ucap(n: String, s: String) -> void:
	teks = s; nama.text = n; tulisan.text = s; _t = 3.0 + s.length() * .068; dibaca.append(s); if dibaca.size() > 12: dibaca.pop_front()
	if suara_id != "" and u.atur.suara: DisplayServer.tts_speak(s, suara_id, 90, .95, 1.05, 7, true)
func _henti_bicara() -> void: if teks != "": teks = ""; if suara_id != "": DisplayServer.tts_stop()
func _notification(w: int) -> void: if w == NOTIFICATION_APPLICATION_PAUSED and suara_id != "": DisplayServer.tts_stop()
