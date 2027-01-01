extends Node
## Uji izin Main Story dengan server tiruan (node server/uji.mjs jaga <folder>). Dijalankan di salinan proyek tanpa berkas cerita: alat/uji_izin.sh
## -- ujiizin pasang [awalan foto] | lagi | lepas | cabut
var t: Node; var u: Node; var z: Izin; var c: Cerita; var F := ""; var n := 0
func pintu(a: String) -> void: var h := HTTPRequest.new(); add_child(h); h.request("http://127.0.0.1:8796" + a); await h.request_completed; h.queue_free()
func sampai(f: Callable, s := 12.0) -> bool:
	for i in int(s * 20):
		if f.call(): return true
		await get_tree().create_timer(.05, true, false, true).timeout
	return false
func tekan(k: String) -> void: z.L.tombol[k].pressed.emit()
func potret(nama: String) -> void:
	if F == "": return
	for i in 3: await get_tree().process_frame
	await RenderingServer.frame_post_draw; get_viewport().get_texture().get_image().save_png(F + nama + ".png")
func teks(a: Node) -> String: return "\n".join((a.find_children("*", "Label", true, false) + a.find_children("*", "Button", true, false)).map(func(l): return l.text))
func main_(m: String, foto: String) -> void:
	u = t.utama; c = u.cerita; z = c.izin; F = foto; var url := []; z.buka_url = func(a): url.append(a)
	c.buka_menu()
	if m == "pasang":
		t.cek("tanpa cerita: game tetap jalan", not c.D.utama and not u.kisah.ada() and Izin.bawaan == 0); t.cek("tokoh dasar ada, tokoh cerita tidak", not Tokoh.ada("tkk_broto") and Tokoh.ada("tk_imas")); t.cek("tombolnya ada di menu", "Main Story" in teks(c.menu)); await potret("menu")
		c.menu.queue_free(); c.menu = null; z.layar(); await potret("awal"); tekan("masuk"); t.cek("browser dibuka dengan kode", await sampai(func(): return url.size() == 1 and z.kode.size()) and "/masuk?kode=" + z.kode.kode in url[0], url); await potret("kode")
		await pintu("/masuk?siapa=andi&kode=" + z.kode.kode); t.cek("masuk, menunggu izin", await sampai(func(): return z.d.get("status", "") == "minta" and z.kode.is_empty())); await sampai(func(): return not z._sibuk); await potret("tunggu")
		t.cek("belum ada tombol unduh", not z.L.tombol.has("unduh")); await pintu("/putus?siapa=andi&status=boleh"); tekan("cek"); t.cek("diizinkan, tombol unduh muncul", await sampai(func(): return z.L.tombol.has("unduh"))); await potret("boleh")
		tekan("unduh"); var lama := Time.get_ticks_msec(); await get_tree().process_frame; await potret("unduh"); t.cek("terunduh dan langsung terpasang", await sampai(func(): return Izin.buka and c.D.utama, 30.0), z.kabar); print("unduh + pasang %d ms" % (Time.get_ticks_msec() - lama)); await potret("jadi")
		t.cek("cerita terbaca", u.kisah.ada() and c.D.adegan.size() > 60 and u.kisah.A.size() == c.D.adegan.size() and u.takdir.D == c.D.takdir and c.D.takdir.size() == 23, [c.D.adegan.size(), c.D.takdir.size()])
		z.L.tutup(); await get_tree().process_frame; t.cek("kembali ke menu", c.menu != null and z.L == null); await _tokoh(); c.menu.queue_free(); c.menu = null; u.kontrol.visible = true; c.baru(); await t.tunggu(.5); c.simpan_bebas(); t.cek("hidup baru dengan cerita", c.V.size() > 40 and not c.baca(c.berkas).is_empty())
	elif m == "lagi":   # buka ulang, server mati
		t.cek("cerita terpasang tanpa internet", Izin.buka and c.D.utama and u.kisah.ada()); await _tokoh(); await sampai(func(): return not z._sibuk, 2.0); await t.tunggu(2.0); t.cek("tetap terpasang", z.d.status == "boleh" and "Main Story" in teks(c.menu)); c.menu.queue_free(); c.menu = null; t.cek("simpanan bisa dilanjut", c.lanjut())
		z.layar(); await sampai(func(): return not z._sibuk); t.cek("layar bilang servernya tidak terhubung", "belum bisa dihubungi" in teks(z.L), teks(z.L)); await potret("luring")
	elif m == "cabut":   # izin dicabut pembuat: diketahui waktu ada internet, hilang waktu itu juga dari menu
		t.cek("awalnya terpasang", Izin.buka); t.cek("ketahuan dicabut", await sampai(func(): return z.d.get("status", "") == "tolak")); await sampai(func(): return not c.D.utama, 3.0); t.cek("cerita tidak dipakai lagi", not c.D.utama and not u.kisah.ada()); await potret("dicabut")
	elif m == "lepas":   # dibuka lagi sesudah dicabut: berkasnya dibuang, simpanan lama tetap bisa dimainkan
		t.cek("berkas cerita terhapus dari HP", (not DirAccess.dir_exists_absolute(Izin.FOLDER) or DirAccess.get_directories_at(Izin.FOLDER).is_empty()) and not c.D.utama and not Tokoh.ada("tkk_broto")); c.menu.queue_free(); c.menu = null; t.cek("simpanan lama tetap jalan tanpa cerita", c.lanjut()); await t.tunggu(3.0)
		z.layar(); await sampai(func(): return not z._sibuk); t.cek("layar bilang belum diizinkan", "belum diizinkan" in teks(z.L)); tekan("hapus"); t.cek("data dihapus", await sampai(func(): return z.d.is_empty())); await sampai(func(): return not z._sibuk); t.cek("bisa masuk lagi dari awal", z.L.tombol.has("masuk")); await potret("hapus")
func _tokoh() -> void:
	var o := c._orang("broto"); await get_tree().process_frame; var a: Array = o.find_children("*", "MeshInstance3D", true, false); var w := load("res://aset/tokoh/tkk_broto_w.png") as Texture2D; t.cek("tokoh cerita dari paket", Tokoh.ada("tkk_broto") and a.size() > 0 and w != null and w.get_width() > 0, a.size()); o.queue_free(); await get_tree().process_frame
