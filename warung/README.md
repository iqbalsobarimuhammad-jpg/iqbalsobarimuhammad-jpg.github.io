# Warung Cilik

Game jaga warung untuk anak SD kelas 1 sampai 4: siapkan pesanan, hitung uangnya, lalu pakai tabungan untuk menambah menu, menghias warung, dan memperbaiki rumah. Semua bentuk 3D, suara, dan lagu dibuat lewat kode. Tidak ada data yang dikirim ke mana pun.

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
| `android/`, `unduh/` | Bungkus aplikasi Android dan APK jadinya |

## Isi permainan

- Kelas 1 menjumlah dan membayar pas, kelas 2 menghitung kembalian, kelas 3 mengalikan sampai Rp50.000, kelas 4 memakai ratusan lalu menghitung untung dan rugi. Tiap hari kelima di kelas 4 ada sewa warung yang membuat hari itu rugi.
- Santai berisi 5 pembeli tanpa waktu. Ramai berisi 8 pembeli yang mengantre; waktunya hanya berjalan selagi memasak, tidak selagi menghitung, dan pembeli tidak pernah pergi.
- Makanan yang belum pernah dibuat selalu dipesan sendirian dulu dan ditunjukkan langkah demi langkah.

## Simpanan

Disimpan di `localStorage` sesudah tiap pembeli dan tiap pembelian: kunci `warungcilik`, dengan salinan sebelumnya di `warungcilik.cadangan`. Kode simpanan (`WC1...`) berisi data yang sama, untuk pindah HP atau dari browser ke aplikasi.

Setiap versi harus tetap bisa membuka simpanan dan kode lama: tambah nilai baru lewat `rapikan` di `src/simpan.js`, jangan ganti arti yang sudah ada.

## APK

`cd android && ANDROID_HOME=... WARUNG_KUNCI=/jalur/kunci.properties gradle assembleRelease`, lalu salin hasilnya ke `unduh/WarungCilik.apk`. Kunci tanda tangan disimpan di luar repo dan harus selalu sama. Naikkan `versionCode` dan `versionName` di `android/app/build.gradle` tiap rilis.

`lib/` berisi three.js (MIT) dan huruf Baloo 2 (OFL).
