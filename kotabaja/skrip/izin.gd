class_name Izin extends Node
## Main Story dipasang terpisah: pemain masuk dengan Gmail lewat browser, pembuat mengizinkan di halaman /admin, lalu ceritanya diunduh dan dipakai tanpa internet.
## Servernya di server/. Game hanya menyambung ke internet kalau pemain menekan tombol Main Story, atau kalau ia sudah pernah masuk.
const SERVER := "https://tkp-kota-baja.asterix13.workers.dev"; const BERKAS := "user://izin.json"; const FOLDER := "user://kisah/"; const KISAH := "res://aset/cerita/kisah.json"
const SKEMA := 1   # naik kalau bentuk naskahnya berubah; cerita dari skema lain tidak dipasang
static var bawaan := -1; static var paket := 0; static var buka := false   # cerita ikut di dalam aplikasi? ; versi paket yang termuat ; boleh dipakai sekarang?
var c: Cerita; var d := {}; var L: Laci; var kode := {}; var unduh: HTTPRequest; var maju := 0.0; var total := 0.0; var kabar := ""; var _t := 0.0; var _sibuk := false; var _cek := false; var buka_url := func(a: String): OS.shell_open(a)
# ---------------------------------------------------------------- berkas di HP
static func baca() -> Dictionary:
	var x = JSON.parse_string(FileAccess.get_file_as_string(BERKAS)) if FileAccess.file_exists(BERKAS) else null; return x if x is Dictionary else {}
func simpan() -> void: var f := FileAccess.open(BERKAS, FileAccess.WRITE); if f: f.store_string(JSON.stringify(d))
static func _lokasi(p: Dictionary, b: Dictionary) -> String: return FOLDER + "%d/%s" % [int(p.versi), b.nama]
static func utuh(p) -> bool:
	if not p is Dictionary or int(p.get("skema", 0)) != SKEMA or p.get("berkas", []).is_empty(): return false
	for b in p.berkas: var f := FileAccess.open(_lokasi(p, b), FileAccess.READ); if f == null or f.get_length() != int(b.besar): return false
	return true
static func _buang(kecuali := 0) -> void:   # cerita lama, atau yang izinnya dicabut. Hanya sebelum ada paket yang termuat
	for v in DirAccess.get_directories_at(FOLDER) if DirAccess.dir_exists_absolute(FOLDER) else []:
		if int(v) == kecuali: continue
		for n in DirAccess.get_files_at(FOLDER + v): DirAccess.remove_absolute(FOLDER + v + "/" + n)
		DirAccess.remove_absolute(FOLDER + v)
## dipanggil sebelum naskah dibaca. Mengembalikan: Main Story bisa dipakai?
static func pasang() -> bool:
	if bawaan < 0: bawaan = 1 if FileAccess.file_exists(KISAH) and not "tanpakisah" in OS.get_cmdline_user_args() else 0
	if bawaan == 1: return true
	var x := baca(); var p = x.get("pasang"); var boleh: bool = x.get("status", "") == "boleh" and utuh(p); if paket == 0: _buang(int(p.versi) if boleh else 0)
	if boleh and paket == 0:
		for b in p.berkas: if not ProjectSettings.load_resource_pack(_lokasi(p, b), false): boleh = false
		if boleh: paket = int(p.versi)
	buka = boleh and paket == int(p.versi) and FileAccess.file_exists(KISAH); return buka
# ---------------------------------------------------------------- server
static func alamat() -> String: return OS.get_environment("TKP_SERVER") if OS.is_debug_build() and OS.has_environment("TKP_SERVER") else SERVER
func minta(aksi: String, isi := {}) -> Array:
	var h := HTTPRequest.new(); h.timeout = 20.0; add_child(h); var k := PackedStringArray(["Content-Type: application/json"]); if d.has("token"): k.append("Authorization: Bearer " + d.token)
	if h.request(alamat() + "/api/" + aksi, k, HTTPClient.METHOD_POST, JSON.stringify(isi)) != OK: h.queue_free(); return [0, {}]
	var r: Array = await h.request_completed; h.queue_free(); var j = JSON.parse_string(r[3].get_string_from_utf8()) if r[0] == HTTPRequest.RESULT_SUCCESS else null; return [r[1] if r[0] == HTTPRequest.RESULT_SUCCESS else 0, j if j is Dictionary else {}]
## menyamakan izin dengan server. Tanpa internet: tidak ada yang berubah, cerita yang sudah terpasang tetap bisa dipakai
func segar() -> int:
	if not d.has("token"): return 401
	var r := await minta("status")
	if r[0] == 401: _lupa()
	elif r[0] == 200: d.status = r[1].status; d.email = r[1].email; d.cerita = r[1].get("cerita"); simpan()
	return r[0]
func _lupa() -> void: d = {}; simpan()
func menu_dibuka() -> void:   # sekali tiap game dibuka, diam-diam
	if _cek or not d.has("token") or bawaan == 1: return
	_cek = true; var s: String = d.get("status", ""); await segar()
	if d.get("status", "") != s and c.menu and L == null: _ulang_menu()
func _ulang_menu() -> void: c.muat_ulang(); c.menu.queue_free(); c.menu = null; c.buka_menu()
func tulisan_menu() -> String:
	if buka: return "Main Story" + (": ada yang baru" if _baru() else "")
	return "Main Story: siap diunduh" if d.get("status", "") == "boleh" else "Main Story: menunggu izin" if d.get("status", "") == "minta" else "Main Story"
func _baru() -> bool: var s = d.get("cerita"); return s is Dictionary and int(s.skema) == SKEMA and int(s.versi) > int(d.get("pasang", {}).get("versi", 0))
# ---------------------------------------------------------------- layar
func layar() -> void:
	L = Laci.buka(c.u, "Main Story", "", 560.0); L.ditutup.connect(_ditutup); kabar = ""; isi()
	if d.has("token") and kode.is_empty(): await _tunggu(segar)
func _ditutup() -> void:
	L = null; kode = {}
	if unduh: unduh.cancel_request(); unduh.queue_free(); unduh = null
	c.muat_ulang(); c.buka_menu()
func _tunggu(f: Callable) -> void:   # satu permintaan pada satu waktu
	if _sibuk: return
	_sibuk = true; var s = await f.call(); _sibuk = false; if s is int and s == 0: kabar = "Server belum bisa dihubungi. Cek internetnya, lalu coba lagi."
	isi()
func isi() -> void:
	if L == null or not is_instance_valid(L): return
	L.kosong(); var s: String = d.get("status", "")
	if unduh: L.tulisan("Mengunduh Main Story...", 21); L.tulisan("%d dari %d MB. Jangan tutup gamenya dulu." % [int(maju / 1e6), ceili(total / 1e6)]); return
	if kode.size():
		L.tulisan("Halaman masuk sudah dibuka di browser. Kodenya:", 19); L.tulisan("%s %s" % [kode.kode.left(3), kode.kode.right(3)], 40, Kontrol.AKSEN); L.tulisan("Cocokkan dengan kode di halaman itu, lalu masuk dengan akun Google kamu. Sesudah itu kembali ke sini.")
		L.pilihan_("lagi", "Buka halamannya lagi", func(): buka_url.call(kode.url)); L.pilihan_("batal", "Nggak jadi", func(): kode = {}; isi())
	elif not d.has("token"):
		L.tulisan("Hidup bebas di Kota Baja bisa dimainkan siapa saja. Main Story dibagikan terbatas selama masih beta.", 19); L.tulisan("Masuk dengan akun Google, lalu permintaan kamu dikirim ke pembuat game. Kalau diizinkan, ceritanya diunduh ke HP ini dan bisa dimainkan tanpa internet.")
		L.tulisan("Yang disimpan di server: alamat Gmail kamu dan status izinnya."); L.pilihan_("masuk", "Masuk dengan Google", func(): _tunggu(_mulai)); L.pilihan_("privasi", "Baca privasinya", func(): buka_url.call(alamat() + "/privasi"))
	else:
		L.tulisan("Masuk sebagai " + d.get("email", ""), 19); var sr = d.get("cerita")
		if s == "minta": L.tulisan("Permintaan kamu sudah terkirim dan menunggu diizinkan pembuat game. Sambil nunggu, hidup bebasnya tetap bisa dimainkan.", 19); L.pilihan_("cek", "Cek sekarang", func(): _tunggu(segar))
		elif s == "tolak": L.tulisan("Akun ini belum diizinkan. Hidup bebasnya tetap bisa dimainkan.", 19); L.pilihan_("cek", "Cek lagi", func(): _tunggu(segar))
		elif utuh(d.get("pasang")) and not _baru():
			if paket != 0 and paket != int(d.pasang.versi): L.tulisan("Main Story yang baru sudah terunduh. Tutup gamenya, lalu buka lagi.", 19, Kontrol.AKSEN)
			else: L.tulisan("Main Story sudah terpasang. Mulai hidup baru atau lanjutkan yang lama, ceritanya jalan sendiri.", 19, Color(.62, .90, .68))
		elif sr is Dictionary and int(sr.skema) > SKEMA: L.tulisan("Main Story yang baru butuh versi game yang lebih baru. Perbarui gamenya dulu.", 19)
		elif sr is Dictionary and int(sr.skema) == SKEMA: L.tulisan("Akun kamu sudah diizinkan.", 19, Color(.62, .90, .68)); L.pilihan_("unduh", "Unduh Main Story (%d MB)" % ceili(_besar(sr) / 1e6), func(): _unduh())
		else: L.tulisan("Akun kamu sudah diizinkan, tapi daftar ceritanya belum terbaca.", 19); L.pilihan_("cek", "Cek lagi", func(): _tunggu(segar))
		L.pilihan_("keluar", "Keluar dari akun ini", func(): _tunggu(_keluar.bind("keluar"))); L.pilihan_("hapus", "Hapus data saya dari server", func(): _tunggu(_keluar.bind("hapus")))
	if kabar != "": L.tulisan(kabar, 18, Color(1, .74, .5))
func _besar(s: Dictionary) -> float: return s.berkas.reduce(func(n, b): return n + b.besar, 0.0)
func _keluar(aksi: String) -> int:
	var r := await minta(aksi)
	if r[0] in [200, 401]: _lupa(); kabar = "Data kamu sudah dihapus dari server." if aksi == "hapus" else ""
	return r[0]
func _mulai() -> int:
	kabar = ""; var r := await minta("mulai")
	if r[0] == 200 and L: kode = r[1]; kode.sampai = Time.get_unix_time_from_system() + 590; _t = 3.0; buka_url.call(kode.url)
	elif r[0] == 429: kabar = "Terlalu sering mencoba. Tunggu sepuluh menit."
	return r[0]
func _notification(n: int) -> void: if n == NOTIFICATION_APPLICATION_FOCUS_IN or n == NOTIFICATION_APPLICATION_RESUMED: _t = 99.0
func _process(dt: float) -> void:
	if unduh and L: var l := int(maju / 1e6); maju = _sudah + unduh.get_downloaded_bytes(); if int(maju / 1e6) != l: isi()
	if kode.is_empty() or _sibuk: return
	_t += dt; if _t < 3.0: return
	_t = 0.0; _sibuk = true; var r := await minta("cek", {"rahasia": kode.rahasia}); _sibuk = false; if kode.is_empty(): return
	if r[0] == 200 and r[1].has("token"): kode = {}; d = {"token": r[1].token, "email": r[1].email, "status": r[1].status}; simpan(); kabar = ""; await _tunggu(segar)
	elif r[0] == 410 or Time.get_unix_time_from_system() > kode.sampai: kode = {}; kabar = "Kodenya sudah habis waktunya. Coba masuk lagi."; isi()
var _sudah := 0.0
func _unduh() -> void:
	if unduh: return
	var s: Dictionary = d.cerita; kabar = ""; maju = 0; _sudah = 0; total = _besar(s); DirAccess.make_dir_recursive_absolute(FOLDER + str(int(s.versi)))
	for b in s.berkas:
		var ke := _lokasi(s, b); var sem := ke + ".unduh"; unduh = HTTPRequest.new(); unduh.use_threads = true; unduh.download_chunk_size = 1 << 17; unduh.download_file = sem; add_child(unduh); isi(); var h := unduh
		if h.request(alamat() + "/cerita/" + b.nama, ["Authorization: Bearer " + d.token]) != OK: return _gagal("Unduhannya belum bisa dimulai. Coba lagi.")
		var r: Array = await h.request_completed; if unduh != h: return
		if r[0] != HTTPRequest.RESULT_SUCCESS: return _gagal("Unduhannya terputus. Cek internet dan ruang kosong di HP, lalu coba lagi.")
		if r[1] != 200: await segar(); return _gagal("Server menolak unduhannya. Coba lagi.")
		h.queue_free(); unduh = null
		if FileAccess.get_sha256(sem) != b.sha: DirAccess.remove_absolute(sem); return _gagal("Berkasnya rusak di jalan. Coba unduh lagi.")
		DirAccess.rename_absolute(sem, ke); _sudah += b.besar
	d.pasang = s.duplicate(true); simpan(); c.muat_ulang(); c.u._bunyi("klik"); isi()
func _gagal(k: String) -> void:
	if unduh: unduh.queue_free(); unduh = null
	kabar = k; isi()
