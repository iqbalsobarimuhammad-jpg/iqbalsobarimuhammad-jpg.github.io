# Benih Terakhir

Game bertani 3D di pesawat luar angkasa untuk Android, dengan irama seperti Harvest Moon: Back to Nature.
Cerita, nama, model, suara, dan musiknya asli. Semua bentuk 3D dan bunyi dibuat lewat kode, tanpa gambar atau rekaman dari luar. Lagu di `musik/` dicetak oleh `alat/lagu.py`.

- Coba di komputer: `python3 -m http.server 8123` di folder ini, lalu buka http://127.0.0.1:8123.
- Tombol: WASD jalan, Spasi/E aksi (bisa ditahan), 1-6 atau Q ganti alat (pilih alat yang sama lagi untuk menyimpannya), B tas, Esc menu.
- Tes aturan: `node uji/uji.mjs` (termasuk robot yang mengukur berapa hari sampai target).
- Tes main lewat sentuhan: `node uji/main-sentuh.cjs` (butuh Playwright dan server di atas).

## Tahapan
1. **Jalan:** kubah kebun, kamar, 5 tanaman, tenaga, jam, tidur, setor hasil, simpan, APK pertama.
2. Pesawat: ruangan baru yang diperbaiki satu-satu, oksigen, robot teman.
3. Penumpang: 6 orang pertama, jadwal, dialog, hadiah.
4. Ternak dan jelajah: kandang, kolam, asteroid, masak, tingkatan alat.
5. Cerita: sekitar 15 penumpang, pernikahan, acara, beberapa akhir cerita.
6. Rilis: keseimbangan, musik, tutorial, tes di beberapa HP, Play Store.

## Aturan inti
- Satu musim 30 hari, empat wilayah antariksa: Dekat Bintang, Sabuk Es, Kabut Nebula, Ruang Gelap.
- Tanaman tumbuh hanya kalau disiram hari itu. Lupa menyiram tidak mematikan. Ganti musim melayukan yang tidak cocok.
- Satu jam di game = 38 detik. Tidur lewat tengah malam: tenaga 75. Sampai jam 2: ambruk, tenaga 50.
- Setoran ke Bank Pangan dibayar besok paginya. Target Tahap 1: 1.500 pangan, sekitar hari ke-23 kalau rajin dan ke-42 kalau santai menurut robot uji.

## Isi kode
| File | Isi |
|---|---|
| `src/data.js` | Musim, tanaman, alat, misi. Id tersimpan di HP pemain: jangan diganti |
| `src/permainan.js` | Aturan main tanpa gambar |
| `src/simpan.js` | 3 slot, cadangan, dan perapian simpanan. Bentuk simpanan berubah? Naikkan `VERSI` dan isi `PINDAH` |
| `src/ruang.js` | Denah, tabrakan, benda yang bisa dipakai |
| `src/model.js`, `src/gambar.js` | Bentuk 3D dan penggambaran |
| `src/pembuka.js` | Scene pembuka 3D. Wajib ditonton sekali, lalu bisa dilewati atau ditonton lagi dari layar judul |
| `alat/lagu.py` | Membuat semua lagu di `musik/` (numpy dan ffmpeg). Setelah mengubah panjang lagu, samakan `PANJANG` di `src/suara.js` |
| `src/kendali.js`, `src/suara.js` | Sentuhan dan papan ketik, bunyi dan musik |
| `src/main.js` | Alur layar dan putaran utama |
| `android/` | Aplikasi Android: WebView berisi game, tanpa izin internet |

`lib/three.min.js` adalah three.js 0.186.1 (MIT) yang dipangkas; `lib/baloo2.woff2` font Baloo 2 (OFL).

## Membuat APK
Butuh JDK 17+, Gradle 8.13+, dan Android SDK 36.

```bash
cd android && BENIH_KUNCI=/lokasi/kunci.properties gradle assembleRelease
```

`kunci.properties` (`berkas`, `sandi`, `alias`) dan file `.jks` di sebelahnya **tidak boleh masuk repo**. Kalau kuncinya hilang, versi baru tidak bisa dipasang menimpa yang lama.
Naikkan `versionCode` tiap rilis. Alamat `ASAL` di `LayarUtama.java` jangan diubah, karena simpanan pemain ada di situ. Butuh Android 7+ dan WebView 102+.

## Makan

Kenyang turun 60 tiap 24 jam (`LAPAR_HARIAN`). Bioreaktor alga di kamar menumbuhkan 1 porsi (+40) tiap pagi, jadi sisanya harus dari hasil kebun. Bangun dengan kenyang di bawah 20 memberi 75% tenaga, dan 50% kalau kosong sama sekali. Lapar tidak pernah mematikan. Setor ke Bank Pangan memberi kredit dan mengisi target untuk membangunkan penumpang.

## Ruangan dan dapur

Puing yang dihancurkan palu memberi logam (`LOGAM_PUING`). Ruangan diperbaiki dengan logam dan kredit (`RUANGAN` di `src/data.js`), statusnya di `k.ruang`, dan denahnya dibuka oleh `aturDenah` di `src/ruang.js`. Setiap permainan baru dijamin punya cukup puing untuk memperbaiki dapur. Masakan (`MASAKAN`) memakai hasil kebun dan air kapal, dan lebih mengenyangkan daripada bahannya dimakan mentah.

Simpanan contoh `uji/simpan-v4.json` berasal dari APK 0.2.2.

## Bengkel

Diperbaiki dengan logam dan kredit juga. Setiap permainan baru punya puing yang cukup untuk dapur dan bengkel sekaligus. Di meja tempa, penyiram, cangkul, dan sabit naik sampai tingkat 3 (`TEMPA`, `PETAK_TINGKAT`, `AIR_TINGKAT`): 1, 3, lalu 9 petak dengan tenaga yang sama. `tawaran` mengembalikan `kena`, daftar petak yang akan terkena. Drone pemulung (`RUTE`) pergi hari ini dan pulang saat `tidur`, jadi logam tidak pernah habis.

Simpanan contoh `uji/simpan-v5.json` dibuat dengan aturan 0.3.0.

## Udara

`k.udara` (0 sampai 100) turun `NAPAS` tiap malam dan naik dari tanaman yang hidup. Di bawah `TIPIS` dan `SESAK` tenaga pulih lebih sedikit, tapi tidak pernah mematikan. Ruang oksigen melipatgandakan hasil tanaman dan menyuling air tambahan, sebanding dengan kebersihan saringan (`RAWAT`). Ruangan ini mensyaratkan bengkel, karena logam dari puing saja hanya cukup untuk dapur dan bengkel. `hitungUdara` dipakai layar mesin dan `tidur`, jadi angkanya selalu cocok.

Simpanan contoh `uji/simpan-v6.json` dibuat dengan aturan 0.4.0.

## Penumpang

`ORANG` di `src/data.js` berisi bantuan dan kesukaan, `src/penumpang.js` berisi jadwal, jalan antar ruangan, dan semua obrolan. Membangunkan satu orang butuh pangan (`PANGAN_BANGUN`) dan udara (`UDARA_BANGUN`). Yang sudah bangun makan `MAKAN_ORANG` pangan semalam dan ikut bernapas. Kalau Bank Pangan kosong mereka berhenti membantu, tapi tidak pernah mati. Hati naik dari obrolan dan hadiah sekali sehari, dan dua cerita terbuka saat jadi teman dan akrab. Posisi mereka tidak disimpan, selalu dihitung dari jam. Kalau menambah tempat di `TEMPAT`, tes jadwal memeriksa rutenya tidak menembus perabot.

Simpanan contoh `uji/simpan-v7.json` dibuat dengan aturan 0.5.0.

## Ternak dan ikan

`HEWAN`, `IKAN`, `HEWANI`, dan `PAKAN` ada di `src/data.js`. Semua yang bisa masuk `k.hasil` ada di `BARANG` (hasil kebun ditambah `HEWANI`), jadi pakai `BARANG` untuk nama dan harga, dan `TANAMAN` hanya untuk yang bisa ditanam. Tempat pakan dipakai bersama: tiap malam ternak makan dulu, lalu ikan. Yang lapar berhenti memberi hasil, tidak pernah mati. Hati ternak di atas `SAYANG` membuat hasilnya dua. Ikan sejenis bertambah kalau ada dua ekor atau lebih, dan setiap empat ikan mempercepat satu tanaman tiap malam, paling banyak tiga. Gerak ternak (`src/ternak.js`) cuma tampilan dan tidak disimpan. Misi bertanda `nanti` baru muncul setelah ada penumpang yang bangun.

Simpanan contoh `uji/simpan-v8.json` dibuat dengan aturan 0.6.0.

## Anjungan dan perjalanan

Jarak ke planet, laju, dan bahan bakar ada di `src/data.js` (`JARAK`, `LAJU`, `PAKAN` dipakai juga sebagai nilai bakar). Kapal maju saat pemain tidur (`malamJalan`), dan berhenti di `SABUK` sampai sabuk asteroid dilewati. Menurut robot uji, yang rajin memperbaiki anjungan sekitar hari 35 sampai 47 dan mendarat sekitar hari 56 sampai 67.

| File | Isi |
|---|---|
| `src/kisah.js` | Cerita utama di radio, terbuka menurut sisa jarak. Hanya boleh ditambah di akhir, karena urutannya tersimpan |
| `src/terbang.js`, `src/sabuk.js` | Aturan dan gambar terbang di sabuk asteroid. Gagal berarti mundur dan boleh diulang, dan memutar selalu bisa dipilih |
| `src/tamat.js` | Film pendaratan. Memakai kelas `Film` di `src/pembuka.js`, sama dengan scene pembuka |

Setelah mendarat (`k.mendarat` berisi harinya) game berlanjut: nama wilayah berganti jadi musim (`namaMusim`), udara dari luar masuk tiap malam, dan benih yang ditebar menaikkan `k.hijau` sampai `HIJAU_PENUH`. Nama planet diketik pemain, jadi selalu lewat `aman()` sebelum masuk HTML.

Simpanan contoh `uji/simpan-v9.json` dibuat dengan aturan 0.7.0.

## Di luar kapal

Terbuka setelah mendarat, lewat tanjakan di ruang oksigen (`TANJAKAN` di `src/ruang.js`). Tanahnya `TANAH` lebih rendah dari lantai kapal, jadi apa pun yang digambar di luar memakai `tinggi(x, z)` atau `y` dari `pusatPetak`. Kebun luar adalah petak ke-70 dan seterusnya di `k.petak` (`PETAK_DALAM`, `BARIS_LUAR`), baru ditambahkan saat mendarat. Panen di sana lebih satu buah, dan hujan (`hujan(k)`, ditentukan oleh harinya) menyiram semuanya.

`k.luar` menyimpan batu bijih, pohon jeruk kapten, benih yang ditebar satu per satu, dan kapan terakhir menyapa Perintis. `src/luar.js` berisi gerak Perintis dan semua kata-kata di luar. Penumpang ikut keluar menurut `DI_LUAR` di `src/penumpang.js`, kecuali hari hujan. Menambah benda di luar? Tambahkan kotaknya ke `PADAT`; tes denah memeriksa semuanya bisa dicapai. Tumbuhan liar hanya digambar di sekitar kamera (`saringLuar`), karena semuanya sekaligus terlalu berat untuk HP.

Simpanan contoh `uji/simpan-v10.json` dibuat dengan aturan 0.8.0, sudah mendarat.

## Robot teman

Ditemukan rusak di bengkel (`DOK` di `src/robot.js`), diperbaiki dengan harga tingkat 1 di `ROBOT` (`src/data.js`), lalu diberi nama. Aturannya di `src/permainan.js`: `kerjaRobot` memilih petak berikutnya, `robotKerjakan` mengerjakannya dan memakai satu baterai, dan `tidur` memakai sisa baterainya untuk menyiram. Geraknya di `src/robot.js`: di dalam kebun dan di luar kapal ia terbang lurus, selain itu ia menyusuri jejak pemain supaya tidak menembus dinding. Ceritanya (`KATA_ROBOT`) dibuka satu per hari menurut urutan, jadi hanya boleh ditambah di akhir.

Simpanan contoh `uji/simpan-v11.json` dibuat dengan aturan 0.9.0.

## Versi web dan laporan

Folder ini bisa langsung dibuka di browser, jadi menerbitkannya cukup dengan memasukkannya ke cabang yang dipakai GitHub Pages. `laporan.html` adalah halaman cerita pembuatannya, dengan foto di `gambar/`. Keduanya tidak ikut masuk ke APK. Simpanan di browser dan di APK terpisah.

## Video promosi

Alatnya di `alat/promo/`; semua gambar dan suaranya berasal dari game sendiri. Jalankan server di folder ini, lalu:

1. `node alat/promo/rekam.cjs <alamat> <kerja>/mendatar 1920x1080 semua` (dan `<kerja>/tegak 1080x1920`). Tambahkan `foto` di akhir untuk melihat contoh bingkainya dulu.
2. `node alat/promo/bunyi.cjs <alamat> <kerja>/sfx` dan `node alat/promo/tulisan.cjs <alamat> <kerja>`.
3. `python3 alat/promo/rakit.py <kerja> mendatar hasil.mp4`. Untuk narasi, jalankan dulu `python3 alat/promo/narasi.py <rekaman> narasi.wav`, yang memotong satu rekaman per kalimat dan menaruhnya di waktu tulisannya, lalu tambahkan `--suara narasi.wav`. Musik otomatis mengecil waktu ada yang bicara. Rekaman suaranya tidak disimpan di repo.

Potongan gambarnya mengikuti birama lagu tema (74 ketukan per menit), jadi `lama` di `adegan.js` harus sama dengan `URUT` di `rakit.py`.

## Unduhan APK

APK publik ada di `unduh/BenihTerakhir.apk`. Nama dan alamatnya tetap, karena halaman lain menautkannya. Untuk versi baru: naikkan `versionCode`, bangun dengan kunci yang sama, lalu timpa berkas itu. Kunci (`.jks`) dan `kunci.properties` tidak boleh masuk repo.

`privasi.html` adalah kebijakan privasinya. Kalau game mulai menyimpan data baru atau memakai izin baru, halaman itu harus ikut diperbarui.

## Benih dan sintesa

Tidak ada toko benih. Pemain mulai dengan 6 bayam dan 2 cabai. Satu benih memberi beberapa buah sekali panen (`buah` di `src/data.js`, bayam 3), dan satu buah bisa dijadikan 2 benih di Lab Benih, dan jenis baru didapat dengan melebur dua benih berbeda semalaman (`RAMUAN` di `src/data.js`). Kedua benih habis dipakai walau gagal, tapi tiap kegagalan pada pasangan yang cocok menaikkan peluang berikutnya. Air kapal terbatas (`TANDON_PENUH`, `DAUR_AIR`), dan tanaman mati setelah dua hari kering. Kalau benih, hasil panen, dan tanaman habis semua, Nara menemukan 2 benih bayam supaya permainan tidak buntu.

`uji/simpan-v1.json` adalah simpanan dari APK 0.1. Jangan dihapus: dipakai untuk memastikan simpanan lama tetap terbuka.
