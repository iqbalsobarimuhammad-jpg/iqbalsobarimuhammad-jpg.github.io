# DuniaKu

Game 3D balok untuk anak: bikin map sendiri, lalu dimainkan. Nama sementara.
Tidak memakai nama, logo, atau aset Roblox. Semua model, tekstur, dan suara dibuat lewat kode.

- Coba di komputer: `python3 -m http.server` di folder ini, lalu buka alamatnya.
- Tes soal pelajaran: `node uji/uji-soal.mjs` dan `node uji/uji-inggris.mjs` (jawaban tiap soal dihitung ulang dengan cara terpisah).
- Tes aturan main: `node uji/uji.mjs` (termasuk robot yang menamatkan map contoh).
- Tes dompet koin dan aksesoris: `node uji/uji-dompet.mjs` (belanja, gabungan dua HP, harga).
- Tes kemajuan belajar: `node uji/uji-kemajuan.mjs` (status topik, catatan harian, gabungan dua HP).
- Tes main bareng: `node uji/uji-bareng.mjs`, dan `bash android/uji/jalan.sh` untuk jalur WiFi.
- Tes akun: `WRANGLER=/lokasi/wrangler node uji/uji-akun.mjs` (beberapa HP tiruan, server menyala sendiri).
- Coba main bareng di satu komputer: buka dua tab dengan akhiran alamat `#uji-bareng`.

## Tahapan
1. **Selesai:** bikin map, main, simpan, bagikan lewat kode map.
2. **Selesai:** aturan JIKA-MAKA tanpa ngoding, template permainan, ganti tampilan karakter.
3. **Selesai:** APK Android dan main bareng tanpa internet (Nearby Connections, cadangan WiFi/hotspot). Sudah dicoba di dua HP asli.
4. **Selesai:** online pakai kode ruang, dengan sapaan siap pakai pengganti chat. Login Google opsional untuk menyimpan map ke server (lihat Akun).
5. **Jalan:** belajar sambil main. Sudah: gerbang dan peti soal, matematika kelas 1-4, map Petualangan Angka. Bahasa Inggris kelas 1-4 dengan gambar 3D dan suara, map English Island, halaman orang tua, dan catatan belajar di akun.

## Soal pelajaran
- Permainan hanya meminta soal lewat `kabar('soal', s)`; isi soal, pilihan kelas, dan kemajuan ada di HP masing-masing. Jadi saat main bareng tiap anak dapat soal sesuai kelasnya.
- Gerbang terbuka hanya untuk yang menjawab, peti terbuka untuk semua. Gerbang sewarna yang menempel dihitung satu.
- Soal dibuat ulang dari tiga angka (topik, tingkat, benih). Mengubah pembuat soal boleh, id topik jangan diganti karena tersimpan di HP.
- Gerbang dan peti punya mapel: 123 (matematika) atau ABC (bahasa Inggris). Kelas bahasa Inggris boleh beda dari kelas matematika.
- Kalau suara Inggris belum ada di HP, soal mendengar berubah jadi soal membaca dan game menawarkan memasang suaranya.
- Status topik: "Perlu latihan" kalau kurang dari separuh dari 8 soal terakhir langsung benar (minimal 3 soal); "Lancar" kalau sudah di tingkat tersulit dan paling sedikit 3 dari 4 langsung benar (minimal 5 soal).
- Pertanyaan perkalian di depan halaman orang tua hanya pagar supaya anak kecil tidak masuk tanpa sengaja, bukan pengaman.
- Materi tiap kelas disusun sendiri; cocokkan dengan buku sekolah sebelum menambah.

## Isi kode
| File | Isi |
|---|---|
| `src/blok.js` | Daftar benda. Nomor id tersimpan di map pemain: jangan diubah atau dipakai ulang |
| `src/dunia.js` | Data map, simpan/muat, tabrakan, bangunan jadi |
| `src/permainan.js` | Aturan main, tanpa gambar, supaya bisa dites dan dijalankan HP tuan rumah |
| `src/aturan.js`, `src/panel-aturan.js` | Daftar JIKA dan MAKA, dan layar penyusunnya. Kunci aturan juga tersimpan di map |
| `src/soal.js` | Pembuat soal matematika kelas 1-4, tingkat kesulitan, dan pengulangan soal yang salah |
| `src/soal-inggris.js` | Topik, kamus, dan pembuat soal bahasa Inggris kelas 1-4 |
| `src/acak.js` | Pengacak bersama untuk pembuat soal |
| `src/model-kata.js` | Gambar 3D untuk kata bahasa Inggris, dan hewan yang bisa ditaruh di map |
| `src/musik.js`, `musik/`, `alat/lagu.py` | Lagu latar: tema dan satu lagu per template. Semua lagu asli, dibuat dari rumus oleh `python3 alat/lagu.py` (butuh numpy dan ffmpeg). Kalau panjang lagu berubah, sesuaikan `PANJANG` di `src/musik.js` |
| `src/bicara.js` | Suara bahasa Inggris: mesin suara HP lewat `Suara.java`, atau suara browser |
| `src/panel-soal.js` | Layar soal: gambar, kenalan kata, dengar, petunjuk, pilih kelas |
| `src/kemajuan.js`, `src/panel-ortu.js` | Status tiap topik, gabungan catatan belajar dari beberapa HP, dan halaman orang tua |
| `src/contoh.js` | Map awal dan template (`gambar/` berisi fotonya) |
| `src/tokoh.js`, `src/panel-tokoh.js` | Bentuk karakter dan aksesoris, layar Karakter yang sekaligus Toko |
| `src/dompet.js` | Dompet koin: harga aksesoris, belanja, dan gabungan dompet beberapa HP |
| `src/model.js`, `src/gambar.js` | Bentuk 3D dan penggambaran |
| `src/bikin.js`, `src/main.js`, `src/sentuh.js` | Mode bikin, alur layar, sentuhan |
| `src/ruang.js`, `src/jala.js`, `src/bareng.js` | Main bareng: aturan ruang dan pesan, sambungan antar HP, layarnya |
| `src/awan.js`, `server/` | Main online: sambungan HP ke server, dan servernya (Cloudflare Workers + Durable Objects) |
| `src/akun.js`, `src/panel-akun.js`, `server/src/akun.js` | Akun Google opsional: menyamakan map dan karakter antar HP |
| `android/` | Aplikasi Android: WebView berisi game, `JalaNearby` (Bluetooth), `JalaWifi` (WiFi/hotspot) |
| `src/simpan.js`, `src/suara.js`, `src/ikon.js` | Penyimpanan, suara, ikon |

`lib/three.min.js` adalah three.js 0.186.1 (MIT) yang sudah dipangkas; `lib/baloo2.woff2` font Baloo 2 (OFL).

Map menyimpan `lagu` (id di `LAGU`, `src/dunia.js`). Map lama tanpa `lagu` dipilihkan dari isinya, dan aplikasi lama mengabaikannya, jadi versi format tidak naik.

Format map: versi 5 (1: balok saja, 2: + aturan, 3: + gerbang dan peti soal, 4: + gerbang dan peti ABC, hewan, 5: + isi istana: takhta, lampu gantung, panji, baju zirah, meja, kue, rak buku). Map tanpa soal tetap ditulis sebagai versi 2 supaya aplikasi lama bisa membukanya. `uji/map-v1.txt`, `uji/map-v3.txt`, `uji/map-v4.txt`, dan `uji/map-v5.txt` menjaga supaya map lama selalu bisa dibuka; tambah contoh baru tiap format berubah.

## Koin dan aksesoris

- Koin dari permainan masuk dompet anak yang mengambilnya (juga saat main bareng): 1 per koin, 5 per peti, 2 per gerbang soal, 10 kalau menang (main lebih dari 15 detik). Paling banyak 100 sekali main. Tidak ada pembelian dengan uang.
- Dompet (`setelan.dompet`) menyimpan jumlah koin yang pernah didapat **per HP** dan huruf barang yang dimiliki. Saldo = jumlah koin dikurangi harga barang. Karena itu dompet dua HP bisa digabung kapan saja tanpa koin dobel.
- Huruf dan harga di `BARANG` tidak boleh diganti: saldo anak dihitung ulang dari situ. Barang baru memakai huruf baru.
- Senjata berupa mainan. Mengayunnya hanya mengalahkan monster, tidak berpengaruh ke pemain lain.

## Main bareng
- Tiap HP menggerakkan pemainnya sendiri. HP tuan rumah memegang koin, musuh, aturan, dan menang/kalah, lalu menyiarkan hasilnya 12 kali per detik.
- Tamu harus diizinkan tuan rumah sebelum menerima apa pun. Tidak ada chat.
- Isi pesan berubah? Naikkan `VERSI_JALA` di `src/ruang.js`, supaya HP beda versi ditolak dengan pesan yang jelas.

## Server online
- Server hanya meneruskan pesan antar HP di ruang yang sama. Isi permainan, nama, dan map tidak disimpan.
- Sinyal hilang: tempat tuan rumah dijaga 5 menit, tamu 2 menit, lalu keadaan disamakan lagi (`Ruang.lagi`).
- Coba di komputer: `cd server && npx wrangler dev`, tes dengan `node uji.mjs`, lalu buka game dengan akhiran alamat `#uji-online=ws://127.0.0.1:8787`.
- Pasang: `cd server && npx wrangler deploy`. Alamat sekarang `duniaku.asterix13.workers.dev`, ditulis di `SERVER` dalam `src/awan.js` **dan** `LayarUtama.java` (aplikasi memblokir alamat lain).

## Akun
- Opsional. HP tetap tempat simpan utama; server hanya salinannya. Yang disimpan: map, karakter, nama panggilan, kelas, hasil soal, dan sidik nomor akun Google. Email hanya ditampilkan di HP.
- Map berubah di dua HP sekaligus: keduanya disimpan, versi HP itu diberi akhiran "(HP ini)". Aturan lengkapnya di awal `src/akun.js`.
- Catatan belajar dari dua HP dijumlahkan, tidak saling menimpa (`gabungBelajar`). Akun lain masuk di HP yang sama: catatan anak sebelumnya disisihkan, tidak tercampur.
- Isi profil di server paling panjang 2000 huruf; `uji-kemajuan.mjs` menjaga supaya selalu muat walau topik bertambah.
- Butuh dua klien OAuth di Google Cloud: **Android** (paket `id.duniaku.game`, SHA-1 dari kunci rilis) dan **Web application**. ID klien Web diisi di `KLIEN_GOOGLE` (`src/akun.js`) dan `GOOGLE_KLIEN` (`server/wrangler.jsonc`); keduanya harus sama. Kalau kosong, tombol Akun tidak muncul.

## Versi browser

Alamatnya https://iqbalsobarimuhammad-jpg.github.io/duniaku/ (GitHub Pages, isi folder ini di cabang `main`).

- Main online jalan karena alamat itu ada di `ASAL` (`server/src/index.js`) dan di `diWeb` (`src/awan.js`). Kalau alamatnya pindah, ubah keduanya lalu pasang ulang server.
- Kebijakan privasi ada di `privasi.html`. Perbarui kalau data yang disimpan atau dikirim berubah.
- Login Google hanya ada di aplikasi Android. Di browser tombolnya tidak muncul, jadi map tersimpan di browser itu saja.
- Main dekat tanpa internet hanya ada di aplikasi Android.

## Membuat APK
Butuh JDK 17+, Gradle 8.13+, dan Android SDK 36.

```bash
cd android && DUNIAKU_KUNCI=/lokasi/kunci.properties gradle assembleRelease
```

`kunci.properties` (`berkas`, `sandi`, `alias`) dan file `.jks` di sebelahnya **tidak boleh masuk repo**. Kunci harus selalu sama: kalau hilang, versi baru tidak bisa dipasang menimpa yang lama.
Naikkan `versionCode` di `android/app/build.gradle` tiap rilis. Alamat `ASAL` di `LayarUtama.java` jangan diubah, karena map pemain tersimpan di situ.
Butuh Android System WebView 94 ke atas; di bawah itu muncul pesan untuk memperbaruinya. Di Android 17, Nearby bisa gagal karena izin (google/nearby #4732); jalur WiFi/hotspot tetap jalan.

APK untuk publik ada di `unduh/DuniaKu.apk` (link tetap, dipakai landing page). Setiap rilis, timpa berkas itu dengan APK bertanda tangan yang baru.
