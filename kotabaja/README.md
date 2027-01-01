# TKP: Kota Baja

Game dunia terbuka di kota industri rekaan di ujung barat Jawa. Godot 4.8, renderer Mobile, Android. Rating dewasa (18+). Versi beta.
Versi 0.20.0 = beta publik: game tanpa Main Story bisa dimainkan siapa saja, Main Story diunduh sesudah masuk dengan Gmail dan diizinkan (lihat "Izin Main Story"). Versi 0.19 = dua geng yang berebut kota (lihat "Dua geng"). Versi 0.18 = semua tokoh dibuat ulang (muka, umur, badan, baju, rambut, kerudung), pemain bisa dibentuk dari tiga badan baru, dan polisi lebih adil (lihat "Tokoh dan tabrakan" dan "Polisi"). Sejak 0.17 hidup bebas tanpa bab: pemain bangun di rumah dan menentukan sendiri harinya; tokoh punya jadwal, kesempatan punya tanggal, dan 18 ending bergantung pada hidup yang dijalani (lihat "Cerita"). Nama game, sampul, dan nama tempat di kota ini plesetan atau karangan. Riwayat: 0.16 cuaca, laut, bensin, kerja sopir, helikopter; 0.15 mengelas dan raut muka; 0.14 bikin tokoh dan tabrakan; 0.13 radio, usaha, misi jalanan; 0.12 berkelahi, bengkel, orderan acak.

Isi peta: Fakultas Teknik Untiba - Bundaran Landmark - Masjid Agung - Baja Center Mall, ke utara lewat Terminal Terpadu Merak, Soroso Mall, dan dermaga feri. Dari jalan Merak ada jalan tembus sekitar 4 km lewat kawasan industri ke Jalan Katamso, arah Anyer, dan balik ke bundaran lewat Jalan Suprapto. Rumah ke Soroso Mall 4,6 km, ke pantai Anyer 9,2 km. Puluhan pabrik di kiri-kanannya; empat bisa dimasuki.

## Isi
- `utama.tscn`, `skrip/` : permainan (dunia, pemain, motor, lalu lintas, pejalan, kontrol sentuh)
- `aset/shader/` : aspal basah, gedung, daun, pantulan lampu, langit
- `alat/` : pembuat aset. Semua model, tekstur atlas, suara, dan kota dibuat oleh skrip di sini
- `uji/` : uji otomatis dan foto sudut pandang

## Sistem gerak
- `alat/gerak.py` menghitung pose dari pola langkah manusia. Semua gerakan jalan/lari = 1 langkah penuh per detik; laju aslinya di `aset/tokoh/*.json`, jadi bisa dicampur tanpa telapak meluncur
- `skrip/luwes.gd` menambah condong badan, tolehan kepala, dan tapak/tangan yang menempel di atas gerakan itu
- `skrip/dunia.gd` memuat dan melepas petak (`aset/dunia/petak/`) serta tempat (`aset/dunia/tempat/`); `skrip/penghuni.gd` memunculkan orang terdekat di dalam gedung; `skrip/hidup.gd` menggerakkan baja menyala, busur las, barang di ban berjalan, derek, asap, api, sorot mercusuar, dan kapal yang berlayar
- `skrip/kendaraan.gd` punya suspensi berpegas dan setang yang berputar
- `uji/gerak.tscn` mencetak lembar pose; `utama.tscn -- film <awalan> jalan|mulai|belok|naik|motor|orang|lompat|lompat_lari|plaza|setir|pintu` (setir dan pintu: `MOBIL=sedan` dst.) mencetak urutan gambar dalam permainan

## Cerita
Tidak ada bab, urutan wajib, atau penunjuk tujuan. Cerita datang dari orang yang ditemui, telepon, pesan HP, penumpang, dan agenda bertanggal. Yang terlewat ya lewat, dan ada akibatnya.
- `naskah/*.txt` : naskah yang ditulis tangan. `python3 alat/naskah.py` mengubahnya jadi `aset/cerita/dasar.json` (dari `naskah/dasar.txt`: hidup dasar, ikut repo) dan `aset/cerita/kisah.json` (Main Story). Main Story dan naskahnya **tidak disimpan di repo ini**; tanpa berkas itu game tetap jalan, hanya tokoh cerita, pesan, agenda, dan ending yang tidak ada
- Bentuk naskah: `@adegan id` lalu `cara:`, `siapa:`, `jam:`, `if:`; baris `kamu:` dan `nama(raut):`; `* pilihan {uang-=5000}`, `* [syarat] pilihan`, `? syarat`, `-> selesai`. Semua peubah wajib ditulis di `@var`. Syarat memakai `== != >= <= in`
- `skrip/kisah.gd` : jadwal tokoh, siapa menyapa kapan, jaga toko, kerja pabrik, pesan dan telepon, agenda, orderan cerita. `skrip/cerita.gd` : menjalankan satu adegan, kamera, penumpang, simpanan, menu. `skrip/dialog.gd` : percakapan. `skrip/layan.gd` : kasir. `skrip/las.gd` : mengelas. `skrip/hp.gd` : HP
- `skrip/takdir.gd` : ending. Sesudah tamat hidup lanjut dengan peran barunya (misalnya karyawan tetap). Syarat dan jumlah ending tidak ditampilkan ke pemain; yang pernah dilihat ada di `user://takdir.json`
- Simpanan `user://cerita.json` versi 4. Simpanan sebelum 0.17 tidak dibuka karena ceritanya beda sama sekali
- `alat/gps.py` membuat jaring penunjuk jalan (kunci `gps` di `aset/dunia/dunia.json`). `alat/susut.py` merapatkan peta
- Uji: `-- ujicerita naskah` (semua jalur percakapan, tidak ada jalan buntu, tidak ada pilihan yang tidak terbayar), `sentuh` (ketukan jari sungguhan), `las`, `hidup jujur|titipan|narik|pantau|toko|ormas` (robot menjalani satu cara hidup sampai ending), `foto=<awalan> "nama;adegan;ketukan;jam;pilihan"`

## Arahan pembuat (wajib)
Game ini harus memakai prinsip dasar GTA dengan cerita sendiri: dunia bebas, kendaraan milik orang, saksi, bintang buron, polisi, berkelahi, senjata (baru terbuka di tingkat kejahatan tinggi), modifikasi kendaraan, peta dengan penunjuk arah, siang-malam, dan sekitar 30 akhir cerita menurut pilihan pemain. Perpindahan jauh harus lewat angkutan berbayar yang perjalanannya kelihatan, bukan pindah instan.

## Kehidupan kota
- `skrip/nasib.gd` : jam (90 detik = 1 jam), hari, siang-malam, tenaga/kenyang/sehat, tidur, makan, pingsan
- `skrip/peta_besar.gd` : ketuk peta bulat untuk peta penuh (geser, cubit, ketuk tempat), tandai tujuan, garis arah, pesan angkutan
- `skrip/angkutan.gd` : angkot, "Tarikan" motor dan mobil, kereta lokal berjadwal (Kota Baja 06.00, Krenceng 06.30, Merak 07.30, bolak-balik sampai malam). Rel dan stasiun dibuat `alat/rel.py`, kereta dan ekskavator oleh `alat/kereta.py`
- `skrip/hukum.gd` : polisi. Pelanggaran baru dihitung kalau dilihat polisi atau dilaporkan saksi; senggolan kecil diabaikan. Bintang satu cuma ditegur dan didenda, dikejar hanya kalau kabur atau berulah lagi. Bintang 1-2 lebih pelan dan cepat kehilangan jejak, mulai bintang 3 galak. Daerah pencarian digambar di peta bulat dan peta penuh; keluar dari situ, sembunyi, ganti baju, atau ganti kendaraan menurunkan bintang. Mobil dan orangnya punya darah. Tertangkap hanya kalau tumbang, atau kendaraan mati dan terkepung
- Simpan: hanya di titik simpan (`TITIK_SIMPAN` di `skrip/utama.gd`: rumah, masjid, bengkel, tiga stasiun, pantai), sesudah tidur, dan otomatis tiap satu urusan cerita selesai. Tidak ada simpan otomatis berkala
- Uji: `-- ujikota peta|motor|mobil|angkot|kereta|hidup|hukum|simpan|alat` (ketukan jari sungguhan)

## Hidup bebas
- `skrip/kelahi.gd` : pukul, tangkis, dompet, senjata, polisi menembak. Penjual gelap di `LAPAK` baru muncul jam 20.00-04.00 dan melayani kalau kejahatan 40 ke atas; dia juga menadah kendaraan curian
- `skrip/bengkel.gd` : Bengkel Cak Mono (mesin, rem, ban, knalpot, ceper, sayap, boks, cat, neon), beli dan jual kendaraan, garasi, derek, kerusakan. Laci menunya di `skrip/laci.gd`
- `skrip/tarikan.gd` + `aset/cerita/tarikan.json` : ojek online. Orderan hanya datang kalau keliling, lebih cepat di tempat yang sedang ramai menurut jam; penumpang, barang, dan 16 kejadian berpilihan diacak. Baris obrolan yang diawali `>` diucapkan pemain
- Uji: `-- ujikota kelahi|senjata|bengkel|narik|kejadian|kejadian2|takdir|takdir2|takdir3|takdir4|tepi|sangkut|lama|pintu`

## Dua geng
- `skrip/geng.gd` : Anak Jangkar (pelabuhan, merah, ketua Ceu Imas) dan Barudak Tungku (kawasan pabrik, hitam-jingga, ketua Kang Wira). Dua-duanya rekaan. Percakapannya di `naskah/dasar.txt`
- Ajakan: sesudah lolos dari bintang 3 ke atas salah satu ketua menelepon; bisa ikut, ketemu dulu, atau menolak. Menu Geng di HP: wilayah, kepercayaan, ajak rebut, markas, keluar
- Bantuan: dikejar di bintang 2 ke atas, mobil geng mencegat polisi dan dua orangnya turun melawan. Kalau pemain jalan kaki, mobilnya menunggu di jalan terdekat dan membawanya ke markas. Polisi yang sibuk melawan geng (`Unit.lawan`) berhenti mengejar pemain
- Lima wilayah. Rabu dan Sabtu jam 21.00 tawuran berebut satu wilayah, ditambah ajakan pemain sendiri; hasilnya tetap jalan walau pemain tidak datang. Wilayah sendiri memberi jatah harian. Di wilayah lawan malam-malam anggota bisa disergap
- Kepercayaan habis = dikeluarkan. Pindah geng dihitung khianat. Kedua ketua bisa didamaikan lewat percakapan, sesudah itu tidak ada tawuran lagi
- Uji: `-- ujikota geng|geng_bantu|geng_jemput|tawuran`

## Izin Main Story
- Game publik tidak memuat `kisah.json` dan badan tokoh `tkk_*`. `skrip/izin.gd` (tombol Main Story di menu awal): masuk dengan Google lewat browser memakai kode, menunggu izin, mengunduh paket, lalu memasangnya dengan `load_resource_pack`. Sesudah terpasang bisa dimainkan tanpa internet. Kalau izinnya dicabut, paketnya dibuang begitu game tersambung ke internet.
- `server/` : Cloudflare Worker `tkp-kota-baja`. `/masuk` untuk pemain, `/admin` untuk pembuat (Izinkan, Tolak, Cabut izin), `/privasi`. Yang disimpan: alamat Gmail, sidik nomor akun, status, tanggal.
- Paket cerita: `python3 alat/paket.py <versi>` mengisi `server/berkas/` (tidak ikut repo). Naikkan versinya tiap cerita berubah; game menawarkan unduhan baru. Naikkan `SKEMA` di `izin.gd` kalau bentuk naskahnya berubah.
- Pasang server: isi `GOOGLE_KLIEN` di `server/wrangler.jsonc`, `cd server && npx wrangler deploy`, lalu isi rahasia `ADMIN` (Gmail pembuat) di dasbor Cloudflare. Ceritanya dikirim dengan `server/unggah.mjs` selama rahasia `UNGGAH` terpasang; hapus rahasia itu sesudahnya. Klien Google jenis Web application dengan asal JavaScript `https://tkp-kota-baja.asterix13.workers.dev`.
- Uji: `WRANGLER=... node server/uji.mjs` (server) dan `WRANGLER=... alat/uji_izin.sh` (server tiruan sampai cerita terpasang; `EKSPOR=1` memakai hasil ekspor Android).

## Kota ala GTA
- `skrip/niaga.gd` : 21 kios di pinggir jalan (ATM, toko baju, pangkas rambut, usaha), rumah singgah, usaha yang setor tiap hari, rampok toko. Uang di bank aman, dompet berkurang kalau ditangkap atau masuk rumah sakit. Model kios dari `alat/kios.py`
- `skrip/gaya.gd` : baju, celana, topi, kacamata, masker, potongan dan cat rambut; ganti penampilan tanpa kelihatan polisi menghilangkan kejaran. Dipasang ke badan oleh `skrip/diri.gd`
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
- `skrip/pencipta.gd` : layar bikin tokoh sebelum mulai (nama, tiga tubuh, bentuk muka, kulit, rambut, badan, baju). Nama dan sapaan (Mas/Bang atau Mbak/Kak) ikut masuk percakapan
- `skrip/tokoh.gd` : memasang tubuh, kulit, mata, baju, dan rambut warga; `skrip/diri.gd` : badan pemain (19 ukuran muka dan badan, baju, topi, masker, jenggot, potongan rambut). Shader: `kulit`, `kulit_p`, `mata`, `pakaian`, `helai`
- `skrip/rupa.gd` : daftar pilihan bentuk muka, warna kulit, dan badan
- `skrip/rambut.gd` : daftar potongan rambut dan harganya (18 potongan untuk badan cowok, 14 untuk cewek) dan 12 warna. Di pangkas rambut dan toko baju semua dicoba dulu, uang baru berkurang saat ditekan Bayar
- `skrip/tabrakan.gd` : kecepatan sesudah tabrakan dihitung dari massa dan kecepatan kedua benda (momentum, kelentingan .14). Motor yang kehilangan lebih dari 7 m/dtk (25 km/jam) sekaligus melempar pengendara dan yang dibonceng; di bawah itu oleng. Mobil terdorong, berputar kalau kena di pinggir, lalu sopirnya jalan lagi. Pengendara motor lain dan pejalan kaki ikut terlempar
- `skrip/lemas.gd` : tubuh lemas 15 titik (Verlet): gravitasi, tanah, tembok, dan badan kendaraan; sesudah diam melebur ke gerakan bangun

## Membuat ulang aset
Butuh Python 3.13 (bpy, numpy, scipy, shapely, pyarrow, pillow) dan data sumber di luar repo.
1. `python alat/mobil.py mpv ao` (juga hatch, sedan, taksi, balap, bullet, safari, cargo, pikap, angkot, truk, bus, tronton, forklift; bentuk sedan, taksi, balap, bullet, safari, cargo ada di `alat/mobil2.py`) dan `python alat/motor.py matic ao` (juga bebek, sport, listrik). Mobil juga menulis `aset/gabung/mobil.json`: letak roda, kursi, setir, engsel pintu
2. `python alat/landmark.py`, `masjid.py`, `perabot.py`, `pohon.py`, `atlas.py --sumber <folder berisi ph/ dari Poly Haven>`, `suara.py`. Langit: `godot --headless --path . -s alat/langit.gd` (HDR dimampatkan ke PNG 8 bit)
3. Orang: lihat "Membuat tokoh"
4. `python alat/tekstur_dalam.py`, lalu `python alat/dunia.py --peta <folder parquet Overture>`. Jalan ke Merak dan letak tempatnya di `alat/jalur.py` dan `alat/merak.py`, jalan pesisir di `alat/anyer.py`. Isi gedung ada di `alat/tempat.py`, `alat/pabrik.py` (pabrik baja), `alat/pabrik2.py` (fabrikasi, pabrik mi, pembangkit), `alat/kawasan.py` (pagar, gapura, papan arah, pabrik tambahan di kawasan industri), `alat/dermaga.py` (terminal, Soroso Mall, pelabuhan, kapal), `alat/kimia.py` (petrokimia dan klor-alkali), `alat/pesisir.py` (pantai, mercusuar), `alat/cerita.py` (toko, posko); alat bangunnya di `alat/gedung.py`. Tanpa data peta, tempat dan petak yang ada di repo tetap bisa dipakai
5. `godot --headless --path . --import` lalu `godot --headless --path . -s alat/gabung.gd`

## Membuat tokoh
1. `alat/peran.py` : daftar warga dan tokoh (umur, tinggi, berat, bentuk muka, baju, rambut). Tokoh Main Story dibaca dari `naskah/peran.py`, yang tidak ada di repo ini. `alat/tokoh.py` membentuk tubuh dari MakeHuman (CC0), `tokoh_baju.py` menjahit baju, `tokoh_kulit.py` melukis kulit, `tokoh_rambut.py` menanam helai, `tokoh_pelengkap.py` membuat topi, kacamata, dan masker
2. `python alat/peran.py --sumber <folder MakeHuman> --mentah <folder sementara> tk_ibu` dan `python alat/pemain_tokoh.py` (tiga badan pemain: pp_1, pp_2, pp_3)
3. `godot --headless --path . -s alat/kemas_tokoh.gd -- <folder sementara> tk_ibu`, `--import`, `python alat/impor_tokoh.py`, `--import` lagi, lalu `-s alat/gabung.gd`. Jaringnya disimpan padat (`alat/padat.gd`, `.bin`) dan dibaca `Tokoh.muat`
4. Tanpa tokoh Main Story, `skrip/tokoh.gd` memakai warga biasa sebagai gantinya

## Uji dan APK
- `godot --headless --fixed-fps 60 --path . res://utama.tscn -- uji`, lalu `-- ujimobil [jenis,jenis]` untuk masuk, jalan, belok, rem, mundur, dan keluar tiap mobil, dan `-- ujijalan` untuk naik JPO, berkendara dari bundaran ke masjid, naik teras masjid, dan batas wilayah
- `-- ujigedung toko,posko,rumah,tk,sd,smp,sma,untirta,mall,baja,fabrikasi,kemasan,pembangkit,terminal,sosoro,pelabuhan,etilena,klorin,mercusuar,pantai` : menjelajah tiap gedung dari gerbang dan memastikan semua ruangan bisa dicapai, lalu pemain benar-benar jalan ke sana. `-- ujijauh ST0 260 2500` : naik motor jauh, petak harus selalu siap sebelum dilewati (jalur di peta 0.10.0: TS0 300-6050, KT0 100-6250, LINGKAR0 2000-7700, PESISIR0 100-4700, PULANG1 450-5000, MERAK0 1500-5350, ANYER1 1500-5900, dipecah per 2-3 km). `-- ujilanjut` : jalur kendaraan yang bersambung tidak bercelah. `-- ujipergi` : tombol pindah cepat. `-- telusur <tempat> x,y,h x,y,h` : mencetak tinggi lantai dan dinding di sepanjang garis
- `alat/apk.sh <kunci.properties> <keluaran.apk> [publik]` (kunci tetap di luar repo; `publik` = tanpa Main Story dan berhenti kalau ada isi cerita yang terbawa). Isi APK dimampatkan ulang oleh `alat/rampingkan.py`, lalu ditandatangani

## Sumber dan lisensi data
- Bentuk jalan dan bangunan: (c) kontributor OpenStreetMap, ODbL 1.0; Overture Maps Foundation; Google Open Buildings, CC BY 4.0; Microsoft Buildings, ODbL. Data turunan di `aset/dunia/` ikut ODbL 1.0.
- Masjid Agung: denah dan letak menara dari data peta; bentuknya dimodelkan sendiri dengan melihat video publik sebagai acuan
- Tekstur, langit, daun: Poly Haven, CC0
- Gerakan duduk di bangku: Quaternius Universal Animation Library, CC0. Jalan, lari, diam, lompat, naik motor, masuk mobil, menyetir: dihitung sendiri oleh `alat/gerak.py`
- Bentuk dasar tubuh semua orang: MakeHuman / MPFB2, CC0. Baju, rambut, kerudung, dan warna kulit dibuat sendiri
- Suara, kendaraan, menara, dan perabot jalan: dibuat sendiri. Nama toko karangan.

## Orang yang hidup
- `skrip/las.gd` + `aset/shader/las.gdshader` : mengelas pakai dua jempol. Kiri menurunkan elektroda, kanan menjalankan tangan; arus diatur menurut lembar prosedur, terak diketok di antara jalur. Cacat (lengket, jebol, undercut, porositi, numpuk) dihitung dari cara mengelasnya, lulus mulai nilai 70
- `skrip/wajah.gd` : kedip, alis, senyum, mulut bergerak menurut huruf hidup di kalimatnya, raut ditebak dari kalimat; juga pegas ujung rambut. Hanya bekerja di dekat kamera
- `skrip/rupa.gd` : empat bentuk badan (kurus, atletis, kekar, gemuk) untuk pemain dan warga
- Semua nama pabrik, kampus, mall, partai, ormas, LSM, pejabat, dan orang di game ini rekaan
- Uji: `-- ujikota goyang`
