# Warung Cilik

Game jaga warung untuk anak SD kelas 1 sampai 4: siapkan pesanan, hitung uangnya, lalu pakai tabungan untuk menambah menu, menghias warung, dan memperbaiki rumah. Semua bentuk 3D, suara, dan lagu dibuat lewat kode. Bisa dimainkan sendiri tanpa internet, atau berdua dengan dua HP.

- Menjalankan: `python3 -m http.server` di folder ini, lalu buka di browser. Tidak ada langkah build.
- Tes aturan: `node uji/uji.mjs`

| File | Isi |
|---|---|
| `src/warung.js` | Aturan permainan: pesanan, masak, hitungan uang, petunjuk. Tidak menyentuh layar |
| `src/pandang.js` | Panggung 3D, kamera, dan gerakan |
| `src/barang.js`, `src/orang.js`, `src/bentuk.js` | Bentuk makanan, warung, dan pembeli |
| `src/main.js`, `index.html` | Layar, tombol, dan alur |
| `src/omah.js`, `src/omah3d.js` | Rumah: daftar barang dan harganya, lalu gambarnya |
| `src/simpan.js` | Simpanan, cadangan, dan kode simpanan |
| `src/suara.js`, `src/musik.js`, `alat/lagu.py` | Efek suara, pemutar lagu, dan pembuat lagu di `musik/` |
| `src/bareng.js` | Main bareng: ruang, izin masuk, pembagian tugas, dan isi pesan. Tidak menyentuh layar |
| `src/panel-bareng.js` | Layar main bareng dan pita teman |
| `src/jala.js`, `src/awan.js` | Sambungan dekat (WiFi, Bluetooth) dan lewat internet |
| `android/`, `unduh/` | Bungkus aplikasi Android dan APK jadinya |

## Isi permainan

- Kelas 1 menjumlah dan membayar pas, kelas 2 menghitung kembalian, kelas 3 mengalikan sampai Rp50.000, kelas 4 memakai ratusan lalu menghitung untung dan rugi. Tiap hari kelima di kelas 4 ada sewa warung yang membuat hari itu rugi.
- Santai berisi 5 pembeli tanpa waktu. Ramai berisi 8 pembeli yang mengantre; waktunya hanya berjalan selagi memasak, tidak selagi menghitung, dan pembeli tidak pernah pergi.
- Makanan yang belum pernah dibuat selalu dipesan sendirian dulu dan ditunjukkan langkah demi langkah.

## Main bareng

Satu juru masak, satu kasir. Begitu pembeli datang, juru masak memasak dan kasir menghitung totalnya berbarengan; pembayaran menunggu makanannya jadi. Hitungan mengikuti kelas kasir, petunjuk memasak mengikuti pengalaman juru masak, dan menu serta hiasan memakai warung tuan rumah. Tugas ditukar tiap hari. Uangnya masuk ke tabungan dua-duanya setiap satu pembeli selesai, dan hari main sendiri tidak berubah.

- Tiap HP menjalankan `Warung` sendiri dari benih yang sama. Yang dikirim adalah keadaan terakhir, jadi pesan yang hilang tertutup pesan berikutnya. Kalau teman hilang, sisa harinya bisa dilanjutkan sendiri.
- Ruang dibuka lewat semua jalur sekaligus: WiFi atau hotspot yang sama, Bluetooth (Nearby Connections, hanya di aplikasi), dan internet dengan kode 6 huruf. Browser hanya bisa lewat internet.
- Jalur internet memakai server DuniaKu (`duniaku/server`), yang hanya meneruskan pesan. Alamat game harus terdaftar di `ASAL` di sana, dan servernya dipasang ulang kalau daftar itu berubah.
- Yang dikirim ke teman: nama panggilan, kelas, makanan yang sudah dikenal, dan jalannya permainan. Tidak ada chat bebas, hanya sapaan siap pakai.
- Kalau isi pesan berubah, ganti `VERSI` di `src/bareng.js`.
- Tes di komputer: buka dua tab dengan akhiran `#uji-bareng`, atau `#uji-online=ws://127.0.0.1:8787` sambil menjalankan `npx wrangler dev` di `duniaku/server`. Soket WiFi: `bash android/uji/jalan.sh`.

## Simpanan

Disimpan di `localStorage` sesudah tiap pembeli dan tiap pembelian: kunci `warungcilik`, dengan salinan sebelumnya di `warungcilik.cadangan`. Kode simpanan (`WC1...`) berisi data yang sama, untuk pindah HP atau dari browser ke aplikasi.

Setiap versi harus tetap bisa membuka simpanan dan kode lama: tambah nilai baru lewat `rapikan` di `src/simpan.js`, jangan ganti arti yang sudah ada.

## APK

`cd android && ANDROID_HOME=... WARUNG_KUNCI=/jalur/kunci.properties gradle assembleRelease`, lalu salin hasilnya ke `unduh/WarungCilik.apk`. Kunci tanda tangan disimpan di luar repo dan harus selalu sama. Naikkan `versionCode` dan `versionName` di `android/app/build.gradle` tiap rilis.

`lib/` berisi three.js (MIT) dan huruf Baloo 2 (OFL).
