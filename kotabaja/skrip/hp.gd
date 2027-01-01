class_name Hp
## HP tokoh utama: pesan, agenda, aplikasi Tarikan, garasi, dan kabar diri.
static func buka(u: Node) -> void:
	if u.tirai.color.a > .01 or u.angkutan.di_atas(): return
	var L := Laci.buka(u, "HP"); depan(u, L)
static func depan(u: Node, L: Laci) -> void:
	var T: Tarikan = u.tarikan; var V: Dictionary = u.cerita.V; L.balik = Callable(); L.kosong(); L.judul("HP", "%s %s    %s\nCuaca: %s" % [u.nasib.nama_hari(), u.nasib.teks_jam(), Layan.rp(int(V.uang)), u.cuaca.ramalan()])
	var K: Kisah = u.kisah; var n := K.baru(); if u.cerita.aktif: L.baris("tinggalkan", "Tinggalkan urusan ini", u.cerita.teks.left(24), func(): L.tutup(); u.cerita.tinggalkan())
	if K.ada(): L.baris("pesan", "Pesan", "%d baru" % n if n else "", func(): L.balik = depan.bind(u, L); pesan(u, L), false, n > 0); L.baris("agenda", "Agenda", "%d" % K.agenda().size() if K.agenda().size() else "", func(): L.balik = depan.bind(u, L); agenda(u, L))
	u.geng.baris_hp(L, depan.bind(u, L)); L.baris("tarikan", "Tarikan Mitra", "Aktif" if T.online else "Mati", func(): L.balik = depan.bind(u, L); mitra(u, L)); L.baris("garasi", "Garasi", "%d kendaraan" % u.bengkel.G.size(), func(): L.balik = depan.bind(u, L); u.bengkel.isi_garasi(false, L)); L.baris("peta", "Peta dan pesan angkutan", "", func(): L.tutup(); u.peta.buka())
	var m: Kendaraan = u.pemain.motor if u.pemain.motor else u.dekat; if m and m.bensin >= 0 and m.bensin < 25.0: L.baris("bensin", "Antar %s ke sini" % Bensin.nama(m).to_lower(), Layan.rp(u.bensin.ongkos_antar(m)), func(): L.tutup(); u.bensin.antar())
	L.tulisan("Kabar dirimu", 19, Kontrol.AKSEN); L.tulisan(("Pekerjaan  %s\n" % V.peran.t if V.peran.size() else ("Pekerjaan  Tukang las PT Tekun\n" if V.get("kerja", "") == "ya" else "")) + "Nama baik  %d\nKejahatan  %d\nKoneksi  %d\nBukti  %d\nBintang mitra  %.2f\nOrder selesai  %d" % [V.nama, V.jahat, V.koneksi, V.bukti, V.bintang, T.T.n], 18)
static func pesan(u: Node, L: Laci) -> void:
	L.kosong(); L.judul("Pesan"); var H: Dictionary = u.cerita.V.hp; var N := H.keys(); N.sort_custom(func(a, b): return float(H[a].t) > float(H[b].t)); if N.is_empty(): L.tulisan("Belum ada pesan.")
	for k in N: L.baris(k, Gaya.sapa(u.cerita.D.tokoh[k].nama, true) if u.cerita.D.tokoh.has(k) else k, "%d baru" % int(H[k].baru) if int(H[k].baru) else ("belum dibalas" if String(H[k].tanya) != "" else ""), func(): L.balik = pesan_balik.bind(u, L); isi(u, L, k), false, int(H[k].baru) > 0)
static func pesan_balik(u: Node, L: Laci) -> void: L.balik = depan.bind(u, L); pesan(u, L)
static func isi(u: Node, L: Laci, k: String) -> void:   # satu percakapan
	var K: Kisah = u.kisah; var h := K.kontak(k); h.baru = 0; K.toast = []; L.kosong(); L.judul(Gaya.sapa(u.cerita.D.tokoh[k].nama, true)); var hari := -1
	for g in h.L:
		var d := int(float(g[2]) / 24.0); if d != hari: hari = d; L.tulisan(Nasib.HARI[d % 7] + (" (hari ini)" if d == u.nasib.hari else ""), 15, Color(.62, .68, .74))
		L.gelembung(Gaya.sapa(g[1], int(g[0]) == 1), int(g[0]) == 1)
	var B := K.balasan(k); if B.size(): L.tulisan("Balas:", 17, Kontrol.AKSEN)
	for i in B.size(): L.pilihan_("balas%d" % i, Gaya.sapa(B[i].t, true), func(): K.jawab(k, B[i]); isi(u, L, k))
	L.ke_bawah()
static func agenda(u: Node, L: Laci) -> void:
	L.kosong(); L.judul("Agenda", "Ketuk salah satu buat lihat jalannya."); var A: Array = u.kisah.agenda(); if A.is_empty(): L.tulisan("Kosong. Harimu bebas.")
	for i in A.size(): var a: Dictionary = A[i]; L.pilihan_("agenda%d" % i, a.judul + "\n" + a.kapan, func(): var t: Array = u.cerita.titik(a.di); L.tutup(); u.tandai(Vector3(t[0], 0, t[2]), a.judul); u.pesan("Ikuti garis biru.", 3))
static func mitra(u: Node, L: Laci) -> void:
	var T: Tarikan = u.tarikan; L.kosong(); L.judul("Tarikan Mitra", "Bintang %.2f    Order %d    Hari ini %d dari 5 untuk bonus" % [u.cerita.V.bintang, T.T.n, int(T.T.harian) % 5 if T.T.hari == u.nasib.hari else 0])
	if T.fase not in ["", "tawar"]: L.tulisan(T.teks, 19); L.baris("batal", "Batalkan order", "bintang turun", func(): L.tutup(); T.batal("Order dibatalkan. Bintangmu turun."))
	else: L.baris("nyala", "Berhenti narik" if T.online else "Mulai narik", "", func(): T.nyala(not T.online); mitra(u, L), false, T.online)
	if not T.online: L.tulisan("Nyalakan, terus keliling pakai motor atau mobil sendiri. Kalau diam aja, ordernya jarang masuk.", 17)
	L.tulisan("Ramai jam segini", 19, Kontrol.AKSEN); var Z := T.zona_ramai(); if Z.is_empty(): L.tulisan("Sepi di mana-mana.", 17)
	for i in mini(6, Z.size()): var z: Array = Z[i]; L.baris("zona%d" % i, z[0], Angkutan.jarak_teks(z[2]), func(): L.tutup(); u.tandai(Vector3(z[1].x, 0, z[1].y), z[0]); u.pesan("Ikuti garis biru ke %s." % z[0], 4))
