# Warung Cilik

Game jaga warung untuk anak SD: siapkan pesanan, hitung total, lalu bayar atau beri kembalian. Semua bentuk 3D dan suara dibuat lewat kode. Tidak ada data yang dikirim ke mana pun; kemajuan disimpan di HP (`localStorage`, kunci `warungcilik`).

- Menjalankan: `python3 -m http.server` di folder ini, lalu buka di browser. Tidak ada langkah build.
- Tes aturan: `node uji/uji.mjs`

| File | Isi |
|---|---|
| `src/warung.js` | Aturan permainan: pesanan, masak, hitungan uang, petunjuk. Tidak menyentuh layar |
| `src/pandang.js` | Panggung 3D, kamera, dan gerakan |
| `src/barang.js`, `src/orang.js`, `src/bentuk.js` | Bentuk makanan, warung, dan pembeli |
| `src/main.js`, `index.html` | Layar, tombol, dan alur |
| `src/simpan.js`, `src/suara.js` | Simpanan dan efek suara |

Fase 1: satu warung, es teh, pisang goreng, nasi bungkus (telur atau tempe), kelas 1 (uang pas) dan kelas 2 (kembalian). Satu hari berisi 5 pembeli dan bisa dilanjutkan dari pembeli terakhir.

Setiap versi harus tetap bisa membuka simpanan lama: tambah nilai baru lewat `rapikan` di `src/simpan.js`, jangan ganti arti yang sudah ada. `lib/` berisi three.js (MIT) dan huruf Baloo 2 (OFL).
