class_name Hp
## HP tokoh utama: aplikasi Tarikan, garasi, dan kabar diri.
static func buka(u: Node) -> void:
	if u.tirai.color.a > .01 or u.angkutan.di_atas(): return
	var L := Laci.buka(u, "HP"); depan(u, L)
static func depan(u: Node, L: Laci) -> void:
	var T: Tarikan = u.tarikan; var V: Dictionary = u.cerita.V; L.balik = Callable(); L.kosong(); L.judul("HP", "%s %s    %s\nCuaca: %s" % [u.nasib.nama_hari(), u.nasib.teks_jam(), Layan.rp(int(V.uang)), u.cuaca.ramalan()])
	L.baris("tarikan", "Tarikan Mitra", "Aktif" if T.online else "Mati", func(): L.balik = depan.bind(u, L); mitra(u, L)); L.baris("garasi", "Garasi", "%d kendaraan" % u.bengkel.G.size(), func(): L.balik = depan.bind(u, L); u.bengkel.isi_garasi(false, L)); L.baris("peta", "Peta dan pesan angkutan", "", func(): L.tutup(); u.peta.buka())
	var m: Kendaraan = u.pemain.motor if u.pemain.motor else u.dekat; if m and m.bensin >= 0 and m.bensin < 25.0: L.baris("bensin", "Antar %s ke sini" % Bensin.nama(m).to_lower(), Layan.rp(u.bensin.ongkos_antar(m)), func(): L.tutup(); u.bensin.antar())
	L.tulisan("Kabar dirimu", 19, Kontrol.AKSEN); L.tulisan("Nama baik  %d\nKejahatan  %d\nKoneksi  %d\nBukti  %d\nBintang mitra  %.2f\nOrder selesai  %d" % [V.nama, V.jahat, V.koneksi, V.bukti, V.bintang, T.T.n], 18)
static func mitra(u: Node, L: Laci) -> void:
	var T: Tarikan = u.tarikan; L.kosong(); L.judul("Tarikan Mitra", "Bintang %.2f    Order %d    Hari ini %d dari 5 untuk bonus" % [u.cerita.V.bintang, T.T.n, int(T.T.harian) % 5 if T.T.hari == u.nasib.hari else 0]); var wajib := not T.cerita_.is_empty()
	if T.fase not in ["", "tawar"]: L.tulisan(T.teks, 19); L.baris("batal", "Batalkan order", "bintang turun", func(): L.tutup(); T.batal("Order dibatalkan. Bintangmu turun."))
	else: L.baris("nyala", "Berhenti narik" if T.online else "Mulai narik", "", func(): T.nyala(not T.online); mitra(u, L), wajib, T.online)
	if not T.online: L.tulisan("Nyalakan, lalu keliling naik motor atau mobil sendiri. Orderan tidak datang ke orang yang diam.", 17)
	L.tulisan("Ramai jam segini", 19, Kontrol.AKSEN); var Z := T.zona_ramai(); if Z.is_empty(): L.tulisan("Sepi di mana-mana.", 17)
	for i in mini(6, Z.size()): var z: Array = Z[i]; L.baris("zona%d" % i, z[0], Angkutan.jarak_teks(z[2]), func(): L.tutup(); u.tandai(Vector3(z[1].x, 0, z[1].y), z[0]); u.pesan("Ikuti garis biru ke %s." % z[0], 4))
