# DuniaKu

Game 3D balok untuk anak: bikin map sendiri, lalu dimainkan. Nama sementara.
Tidak memakai nama, logo, atau aset Roblox. Semua model, tekstur, dan suara dibuat lewat kode.

- Coba di komputer: `python3 -m http.server` di folder ini, lalu buka alamatnya.
- Tes aturan main: `node uji/uji.mjs` (termasuk robot yang menamatkan map contoh).
- Tes main bareng: `node uji/uji-bareng.mjs`, dan `bash android/uji/jalan.sh` untuk jalur WiFi.
- Coba main bareng di satu komputer: buka dua tab dengan akhiran alamat `#uji-bareng`.

## Tahapan
1. **Selesai:** bikin map, main, simpan, bagikan lewat kode map.
2. **Selesai:** aturan JIKA-MAKA tanpa ngoding, template permainan, ganti tampilan karakter.
3. **Dikerjakan:** APK Android dan main bareng tanpa internet (Nearby Connections, cadangan WiFi/hotspot). Jalur WiFi sudah diuji di emulator Android 10; Bluetooth dan HP asli belum.
4. Online pakai kode room (tanpa chat bebas).

## Isi kode
| File | Isi |
|---|---|
| `src/blok.js` | Daftar benda. Nomor id tersimpan di map pemain: jangan diubah atau dipakai ulang |
| `src/dunia.js` | Data map, simpan/muat, tabrakan, bangunan jadi |
| `src/permainan.js` | Aturan main, tanpa gambar, supaya bisa dites dan dijalankan HP tuan rumah |
| `src/aturan.js`, `src/panel-aturan.js` | Daftar JIKA dan MAKA, dan layar penyusunnya. Kunci aturan juga tersimpan di map |
| `src/contoh.js` | Map awal dan template (`gambar/` berisi fotonya) |
| `src/tokoh.js`, `src/panel-tokoh.js` | Bentuk karakter dan layar Karakter |
| `src/model.js`, `src/gambar.js` | Bentuk 3D dan penggambaran |
| `src/bikin.js`, `src/main.js`, `src/sentuh.js` | Mode bikin, alur layar, sentuhan |
| `src/ruang.js`, `src/jala.js`, `src/bareng.js` | Main bareng: aturan ruang dan pesan, sambungan antar HP, layarnya |
| `android/` | Aplikasi Android: WebView berisi game, `JalaNearby` (Bluetooth), `JalaWifi` (WiFi/hotspot) |
| `src/simpan.js`, `src/suara.js`, `src/ikon.js` | Penyimpanan, suara, ikon |

`lib/three.min.js` adalah three.js 0.186.1 (MIT) yang sudah dipangkas; `lib/baloo2.woff2` font Baloo 2 (OFL).

Format map: versi 2 (versi 1 belum punya aturan). `uji/map-v1.txt` menjaga supaya map lama selalu bisa dibuka; tambah contoh baru tiap format berubah.

## Main bareng
- Tiap HP menggerakkan pemainnya sendiri. HP tuan rumah memegang koin, musuh, aturan, dan menang/kalah, lalu menyiarkan hasilnya 12 kali per detik.
- Tamu harus diizinkan tuan rumah sebelum menerima apa pun. Tidak ada chat.
- Isi pesan berubah? Naikkan `VERSI_JALA` di `src/ruang.js`, supaya HP beda versi ditolak dengan pesan yang jelas.

## Membuat APK
Butuh JDK 17+, Gradle 8.13+, dan Android SDK 36.

```bash
cd android && DUNIAKU_KUNCI=/lokasi/kunci.properties gradle assembleRelease
```

`kunci.properties` (`berkas`, `sandi`, `alias`) dan file `.jks` di sebelahnya **tidak boleh masuk repo**. Kunci harus selalu sama: kalau hilang, versi baru tidak bisa dipasang menimpa yang lama.
Naikkan `versionCode` di `android/app/build.gradle` tiap rilis. Alamat `ASAL` di `LayarUtama.java` jangan diubah, karena map pemain tersimpan di situ.
Butuh Android System WebView 94 ke atas; di bawah itu muncul pesan untuk memperbaruinya. Di Android 17, Nearby bisa gagal karena izin (google/nearby #4732); jalur WiFi/hotspot tetap jalan.
