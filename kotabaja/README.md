# Kota Baja (nama sementara)

Game dunia terbuka di jalanan Cilegon. Godot 4.8, renderer Mobile, Android.
Versi 0.16.0 = hujan dan badai, bensin dan SPBU, berenang dan perahu, berlindung waktu tembak-tembakan, kerja sopir, helikopter polisi, dan setelan grafis untuk HP yang lebih lemah (lihat "Cuaca, laut, dan polisi udara"); sebelumnya 0.15 = cerita Bab 2 "Tes Las" dengan permainan mengelas, raut muka, rambut yang mengayun, dan bentuk badan yang jelas bedanya (lihat "Bab 2 dan orang yang hidup"); sebelumnya tabrakan menurut hukum fisika, bikin tokoh sendiri, wajah Asia, dan 23 potongan rambut (lihat "Tokoh dan tabrakan"); sebelumnya radio, misi jalanan, properti dan usaha, ganti baju dan rambut, ATM, rampok toko, blokade dan tim khusus (lihat "Kota ala GTA"); sebelumnya berkelahi, bengkel, orderan acak, dan ending menurut pilihan pemain (lihat "Hidup bebas"), kota yang hidup (lihat "Kehidupan kota") dan cerita Bab 1 "Orang Dalam" (jaga toko, lalu ojek online) di atas peta yang dirapatkan: dari rumah ke Sosoro Mall 4,6 km (tadinya 12,6), ke pantai Anyer 9,2 km (tadinya 23,8). Isi peta: kota Cilegon, jalan raya ke Merak, dan jalan pesisir ke Anyer: Fakultas Teknik Untirta - Bundaran Landmark - Masjid Agung - Cilegon Center Mall, lalu ke utara lewat Terminal Terpadu Merak, Sosoro Mall, dan dermaga feri. Dari jalan Merak ada jalan tembus sekitar 4 km lewat kawasan industri (Asia Raya - Eropa - Australia) ke Jalan Katamso, arah Anyer, dan dari sana balik ke Bundaran Landmark lewat Jalan Suprapto. Di kiri-kanannya ada puluhan pabrik; empat bisa dimasuki: pabrik baja, bengkel fabrikasi (las), pabrik mi dan tepung, dan pembangkit listrik. Jalan Anyer lewat Ciwandan (kawasan pabrik kimia), menyusuri laut, sampai mercusuar 60 m yang bisa dinaiki dan pantai yang landai. Dua puluh tempat bisa dimasuki: toko kelontong Bu Rohmah, posko pemenangan, rumah tokoh utama, TK, SD, SMP, SMA, kampus, mal 4 lantai, empat pabrik, dua pabrik kimia, mercusuar, pantai, terminal bus, Sosoro Mall, dan pelabuhan dengan satu kapal feri (geladak kendaraan, ruang penumpang, anjungan). Peta dimuat per petak 240 m di sekitar pemain. Bentuk luar gedung kira-kira mengikuti denah peta terbuka; isi gedung, kapal, dan bukit adalah karangan, bukan tiruan aslinya. Semua nama perusahaan ("PT Lava Baja Nusantara", "PT Tekun Karya Fabrikasi", dan lainnya), nama kapal, toko, dan PO bus adalah nama karangan. Sejak 0.10.2 orang yang duduk dipasang tepat di kursinya (`Gd.dudukkan` di `alat/gedung.py`; ukurannya dari `-- ukurduduk`).

## Isi
- `utama.tscn`, `skrip/` : permainan (dunia, pemain, motor, lalu lintas, pejalan, kontrol sentuh)
- `aset/shader/` : aspal basah, gedung, daun, pantulan lampu, langit
- `alat/` : pembuat aset. Semua model, tekstur atlas, suara, dan kota dibuat oleh skrip di sini
- `uji/` : uji otomatis dan foto sudut pandang

## Sistem gerak
- `alat/gerak.py` menghitung pose dari pola langkah manusia. Semua gerakan jalan/lari = 1 langkah penuh per detik; laju aslinya di `aset/orang/gerak.json`, jadi bisa dicampur tanpa telapak meluncur
- `skrip/luwes.gd` menambah condong badan, tolehan kepala, dan tapak/tangan yang menempel di atas gerakan itu
- `skrip/dunia.gd` memuat dan melepas petak (`aset/dunia/petak/`) serta tempat (`aset/dunia/tempat/`); `skrip/penghuni.gd` memunculkan orang terdekat di dalam gedung; `skrip/hidup.gd` menggerakkan baja menyala, busur las, barang di ban berjalan, derek, asap, api, sorot mercusuar, dan kapal yang berlayar
- `skrip/kendaraan.gd` punya suspensi berpegas dan setang yang berputar
- `uji/gerak.tscn` mencetak lembar pose; `utama.tscn -- film <awalan> jalan|mulai|belok|naik|motor|orang|lompat|lompat_lari|plaza|setir|pintu` (setir dan pintu: `MOBIL=sedan` dst.) mencetak urutan gambar dalam permainan

## Cerita
- `aset/cerita/bab1.json` : seluruh isi bab, yaitu peubah, tokoh, barang toko, urutan langkah, dan percakapan bercabang. Menambah misi cukup lewat berkas ini. Semua orang, partai, ormas, LSM, pabrik, dan pejabat di cerita ini karangan
- `skrip/cerita.gd` menjalankan langkah, kamera percakapan, penumpang, simpanan (`user://cerita.json`, dengan cadangan), menu, dan layar akhir; `skrip/dialog.gd` percakapan; `skrip/layan.gd` meja kasir
- `alat/gps.py` membuat jaring penunjuk jalan misi dari arah arus lalu lintas (kunci `gps` di `aset/dunia/dunia.json`). `alat/susut.py` merapatkan peta
- Uji: `-- ujicerita sentuh` (menu, percakapan, stik, naik motor, gas, tamat dengan ketukan jari sungguhan), `-- ujicerita naskah` (semua cabang percakapan dan simpanan), `-- ujicerita main 0` sampai `3` (Bab 1 dimainkan otomatis dari awal sampai tamat dengan pilihan berbeda; `1,13,18` = mulai langkah 13, berhenti di 18), `-- ujicerita foto=<awalan> nama,langkah,ketukan,s` (gambar adegan)

## Arahan pembuat (wajib)
Game ini harus memakai prinsip dasar GTA dengan cerita sendiri: dunia bebas, kendaraan milik orang, saksi, bintang buron, polisi, berkelahi, senjata (baru terbuka di tingkat kejahatan tinggi), modifikasi kendaraan, peta dengan penunjuk arah, siang-malam, dan sekitar 30 akhir cerita menurut pilihan pemain. Perpindahan jauh harus lewat angkutan berbayar yang perjalanannya kelihatan, bukan pindah instan.

## Kehidupan kota
- `skrip/nasib.gd` : jam (90 detik = 1 jam), hari, siang-malam, tenaga/kenyang/sehat, tidur, makan, pingsan
- `skrip/peta_besar.gd` : ketuk peta bulat untuk peta penuh (geser, cubit, ketuk tempat), tandai tujuan, garis arah, pesan angkutan
- `skrip/angkutan.gd` : angkot, "Tarikan" motor dan mobil, kereta lokal berjadwal (Cilegon 06.00, Krenceng 06.30, Merak 07.30, bolak-balik sampai malam). Rel dan stasiun dibuat `alat/rel.py`, kereta dan ekskavator oleh `alat/kereta.py`
- `skrip/hukum.gd` : kendaraan orang, saksi, kejahatan, bintang, kejaran, tertangkap
- Simpan: hanya di titik simpan (`TITIK_SIMPAN` di `skrip/utama.gd`: rumah, masjid, bengkel, tiga stasiun, pantai), sesudah tidur, dan otomatis tiap langkah misi selesai. Tidak ada simpan otomatis berkala
- Uji: `-- ujikota peta|motor|mobil|angkot|kereta|hidup|hukum|simpan|alat` (ketukan jari sungguhan)

## Hidup bebas
- `skrip/kelahi.gd` : pukul, tangkis, dompet, senjata, polisi menembak. Penjual gelap di `LAPAK` baru muncul jam 20.00-04.00 dan melayani kalau kejahatan 40 ke atas; dia juga menadah kendaraan curian
- `skrip/bengkel.gd` : Bengkel Cak Mono (mesin, rem, ban, knalpot, ceper, sayap, boks, cat, neon), beli dan jual kendaraan, garasi, derek, kerusakan. Laci menunya di `skrip/laci.gd`
- `skrip/tarikan.gd` + `aset/cerita/tarikan.json` : ojek online. Orderan hanya datang kalau keliling, lebih cepat di tempat yang sedang ramai menurut jam; penumpang, barang, dan 16 kejadian berpilihan diacak. Bab 1 memakai mesin yang sama: orderan acak dulu, lalu orderan cerita, dan urutan tiga babaknya berbeda tiap permainan (`_urutkan` di `skrip/cerita.gd`)
- `skrip/takdir.gd` + `aset/cerita/takdir.json` : 30 variasi ending. Satu permainan berujung di satu ending, ditentukan pilihan dan cara main. Tiga belas sudah bisa dicapai (ada `syarat` dan `naskah`), sisanya menunggu bab berikutnya. Syarat dan jumlahnya tidak ditampilkan ke pemain; yang pernah dilihat tersimpan di `user://takdir.json` dan muncul di menu awal
- `skrip/hp.gd` : tombol HP (Tarikan Mitra, garasi, peta, kabar diri)
- Uji: `-- ujikota kelahi|senjata|bengkel|narik|kejadian|kejadian2|takdir|tepi|sangkut|lama`

## Kota ala GTA
- `skrip/niaga.gd` : 21 kios di pinggir jalan (ATM, toko baju, pangkas rambut, usaha), rumah singgah, usaha yang setor tiap hari, rampok toko. Uang di bank aman, dompet berkurang kalau ditangkap atau masuk rumah sakit. Model kios dari `alat/kios.py`
- `skrip/gaya.gd` : baju, celana, topi, kacamata, masker, potongan dan cat rambut; ganti penampilan tanpa kelihatan polisi menghilangkan kejaran. Bagian rambut dan motif baju ditandai di `skrip/orang_asli.gd` dan digambar `aset/shader/orang.gdshader`
- `skrip/radio.gd` : empat stasiun (Goyang 96, Cadas 101, Senja 88, Warta 90). Semua lagu dibuat sendiri oleh `alat/radio.py`; penyiar memakai suara baca dari HP, dan teksnya selalu tampil. Berita mengikuti ulah pemain
- `skrip/sampingan.gd` : balapan liar, paket gelap, tagih utang, kejar copet
- `skrip/hukum.gd` : blokade mulai bintang 4, tim khusus di bintang 5
- Uji: `-- ujikota niaga|gaya|radio|rampok|blokade|balap|jalanan|numpuk|tokoh|tabrakan|tabrakan2|dinding`, foto: `kios_foto|wajah`

## Cuaca, laut, dan polisi udara
- `skrip/cuaca.gd` : cerah, mendung, gerimis, hujan, badai; aspal basah lebih licin, warga berpayung dan memakai jas hujan
- `skrip/bensin.gd` : isi tangki per kendaraan, SPBU ENERGI JAWARA; motor yang kehabisan bisa didorong, mobil dipesankan bensin lewat HP
- `skrip/laut.gd` : berenang (menguras tenaga), kendaraan bisa tenggelam, naik lagi ke dermaga, sewa perahu di Merak, Karang, dan Anyer, memancing. Peta laut dari `alat/laut.py`; bibir dermaga direndahkan `alat/tanggul.py`
- `skrip/lindung.gd` : tombol Lindung di balik mobil atau tembok, mengintip untuk menembak; polisi ikut merunduk. Senjata baru: balok kayu, Kilat 9, Rajawali 5
- `skrip/kerja.gd` : sopir angkot (setoran), truk (muatan utuh atau nekat lebih muatan), ambulans (sirene, kendaraan lain minggir)
- `skrip/heli.gd` : bintang lima mendatangkan helikopter berlampu sorot; berlindung di bawah atap, atau tembak sampai mundur
- `skrip/hemat.gd` : grafik Irit/Ringan/Sedang/Tinggi, dan "Jaga lancar" yang menurunkan ketajaman lalu detail sendiri kalau gambar tersendat

## Tokoh dan tabrakan
- `skrip/pencipta.gd` : layar bikin tokoh sebelum Bab 1 (nama, tiga tubuh, bentuk muka, kulit, rambut, badan, baju). Nama dan sapaan (Mas/Bang atau Mbak/Kak) ikut masuk percakapan
- `skrip/rupa.gd`, `aset/shader/orang.gdshader` : bentuk muka dan warna kulit dihitung di atas model dasar, dipakai juga supaya warga di jalan berwajah Asia dan berbeda-beda; `skrip/kerudung.gd` + `aset/shader/kain.gdshader` : kerudung
- `skrip/rambut.gd` + `aset/shader/rambut.gdshader` : 26 potongan rambut dan 12 warna. Di pangkas rambut dan toko baju semua dicoba dulu, uang baru berkurang saat ditekan Bayar
- `skrip/tabrakan.gd` : kecepatan sesudah tabrakan dihitung dari massa dan kecepatan kedua benda (momentum, kelentingan .14). Motor yang kehilangan lebih dari 7 m/dtk (25 km/jam) sekaligus melempar pengendara dan yang dibonceng; di bawah itu oleng. Mobil terdorong, berputar kalau kena di pinggir, lalu sopirnya jalan lagi. Pengendara motor lain dan pejalan kaki ikut terlempar
- `skrip/lemas.gd` : tubuh lemas 15 titik (Verlet): gravitasi, tanah, tembok, dan badan kendaraan; sesudah diam melebur ke gerakan bangun

## Membuat ulang aset
Butuh Python 3.13 (bpy, numpy, scipy, shapely, pyarrow, pillow) dan data sumber di luar repo.
1. `python alat/mobil.py mpv ao` (juga hatch, sedan, taksi, balap, bullet, safari, cargo, pikap, angkot, truk, bus, tronton, forklift; bentuk sedan, taksi, balap, bullet, safari, cargo ada di `alat/mobil2.py`) dan `python alat/motor.py matic ao` (juga bebek, sport, listrik). Mobil juga menulis `aset/gabung/mobil.json`: letak roda, kursi, setir, engsel pintu
2. `python alat/landmark.py`, `masjid.py`, `perabot.py`, `pohon.py`, `atlas.py --sumber <folder berisi ph/ dari Poly Haven>`, `suara.py`. Langit: `godot --headless --path . -s alat/langit.gd` (HDR dimampatkan ke PNG 8 bit)
3. `python alat/orang.py semua --sumber <folder MakeHuman + Quaternius>`
4. `python alat/tekstur_dalam.py`, lalu `python alat/dunia.py --peta <folder parquet Overture>`. Jalan ke Merak dan letak tempatnya di `alat/jalur.py` dan `alat/merak.py`, jalan pesisir di `alat/anyer.py`. Isi gedung ada di `alat/tempat.py`, `alat/pabrik.py` (pabrik baja), `alat/pabrik2.py` (fabrikasi, pabrik mi, pembangkit), `alat/kawasan.py` (pagar, gapura, papan arah, pabrik tambahan di kawasan industri), `alat/dermaga.py` (terminal, Sosoro Mall, pelabuhan, kapal), `alat/kimia.py` (petrokimia dan klor-alkali), `alat/pesisir.py` (pantai, mercusuar), `alat/cerita.py` (toko, posko); alat bangunnya di `alat/gedung.py`. Tanpa data peta, tempat dan petak yang ada di repo tetap bisa dipakai
5. `godot --headless --path . --import` lalu `godot --headless --path . -s alat/gabung.gd`

## Orang hasil pindai (Renderpeople)
Pemain dan sebagian pejalan memakai model gratis Renderpeople. Lisensinya membolehkan dipakai di game, tapi melarang filenya disebar, jadi `aset/orang_rp/` tidak ada di repo ini dan di APK modelnya terkunci (AES). Tanpa folder itu game tetap jalan dengan orang buatan sendiri.
1. Unduh sendiri "Animated People" format FBX dari renderpeople.com/free-3d-people, bongkar jadi folder `manuel/`, `nathan/`, `sophia/` (dan model posed ke `posed/`)
2. `python alat/orang_asli.py <rp_pemain|rp_pemain2|rp_pemain3|rp_pria1|rp_pria2|rp_wanita|rp_hijab> --sumber <folder MakeHuman + Quaternius> --rp <folder tadi> --mentah <folder sementara>`
3. `godot --headless --path . -s alat/kemas_orang.gd -- <folder sementara>`, lalu `--import` dan `alat/gabung.gd` seperti biasa

## Uji dan APK
- `godot --headless --fixed-fps 60 --path . res://utama.tscn -- uji`, lalu `-- ujimobil [jenis,jenis]` untuk masuk, jalan, belok, rem, mundur, dan keluar tiap mobil, dan `-- ujijalan` untuk naik JPO, berkendara dari bundaran ke masjid, naik teras masjid, dan batas wilayah
- `-- ujigedung toko,posko,rumah,tk,sd,smp,sma,untirta,mall,baja,fabrikasi,kemasan,pembangkit,terminal,sosoro,pelabuhan,etilena,klorin,mercusuar,pantai` : menjelajah tiap gedung dari gerbang dan memastikan semua ruangan bisa dicapai, lalu pemain benar-benar jalan ke sana. `-- ujijauh ST0 260 2500` : naik motor jauh, petak harus selalu siap sebelum dilewati (jalur di peta 0.10.0: TS0 300-6050, KT0 100-6250, LINGKAR0 2000-7700, PESISIR0 100-4700, PULANG1 450-5000, MERAK0 1500-5350, ANYER1 1500-5900, dipecah per 2-3 km). `-- ujilanjut` : jalur kendaraan yang bersambung tidak bercelah. `-- ujipergi` : tombol pindah cepat. `-- telusur <tempat> x,y,h x,y,h` : mencetak tinggi lantai dan dinding di sepanjang garis
- `alat/apk.sh <kunci.properties> <keluaran.apk>` (kunci tetap di luar repo)

## Sumber dan lisensi data
- Bentuk jalan dan bangunan: (c) kontributor OpenStreetMap, ODbL 1.0; Overture Maps Foundation; Google Open Buildings, CC BY 4.0; Microsoft Buildings, ODbL. Data turunan di `aset/dunia/` ikut ODbL 1.0.
- Masjid Agung: denah dan letak menara dari data peta; bentuknya dimodelkan sendiri dengan melihat video publik sebagai acuan
- Tekstur, langit, daun: Poly Haven, CC0
- Gerakan duduk di bangku: Quaternius Universal Animation Library, CC0. Jalan, lari, diam, lompat, naik motor, masuk mobil, menyetir: dihitung sendiri oleh `alat/gerak.py`
- Bentuk tubuh orang buatan sendiri: MakeHuman / MPFB2, CC0
- Orang hasil pindai: (c) Renderpeople GmbH, dipakai menurut syaratnya (render waktu nyata dalam game); file model tidak disertakan
- Suara, kendaraan, menara, dan perabot jalan: dibuat sendiri. Nama toko karangan.

## Bab 2 dan orang yang hidup
- `aset/cerita/bab2.json` : naskah "Tes Las". Masuk pabrik lewat tes jujur, amplop, atau orang dalam; pilihan Bab 1 (calo, Rara, nama baik) ikut menentukan siapa yang datang. Lima julukan, tiga ending baru (`kursi32`, `bara_pertama`, `kembali_aspal`)
- `skrip/cerita.gd` : beberapa bab dalam satu simpanan. Bekal di awal bab dipotret (`V.mula`), jadi bab bisa diulang dari menu tanpa merusak pilihan sebelumnya. Yang belum main Bab 1 bisa langsung ke Bab 2 dengan pilihan bawaan
- `skrip/las.gd` + `aset/shader/las.gdshader` : mengelas pakai dua jempol. Kiri menurunkan elektroda, kanan menjalankan tangan; arus diatur menurut lembar prosedur, terak diketok di antara jalur. Cacat (lengket, jebol, undercut, porositi, numpuk) dihitung dari cara mengelasnya, lulus mulai nilai 70
- `skrip/wajah.gd` : kedip, alis, senyum, mulut bergerak menurut huruf hidup di kalimatnya, raut ditebak dari kalimat; juga pegas ujung rambut. Hanya bekerja di dekat kamera
- `skrip/rupa.gd` : empat bentuk badan (kurus, atletis, kekar, gemuk) untuk pemain dan warga
- Uji: `-- ujicerita naskah|sentuh|las|bab2`, `-- ujikota goyang|takdir`
- Semua nama pabrik, pejabat, dan orang di cerita ini rekaan
