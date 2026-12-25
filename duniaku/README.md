# DuniaKu

Game 3D balok untuk anak: bikin map sendiri, lalu dimainkan. Nama sementara.
Tidak memakai nama, logo, atau aset Roblox. Semua model, tekstur, dan suara dibuat lewat kode.

- Coba di komputer: `python3 -m http.server` di folder ini, lalu buka alamatnya.
- Tes aturan main: `node uji/uji.mjs` (termasuk robot yang menamatkan map contoh).

## Tahapan
1. **Selesai:** bikin map, main, simpan, bagikan lewat kode map.
2. **Selesai:** aturan JIKA-MAKA tanpa ngoding, template permainan, ganti tampilan karakter.
3. APK Android dan main bareng tanpa internet (Nearby Connections, cadangan hotspot).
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
| `src/simpan.js`, `src/suara.js`, `src/ikon.js` | Penyimpanan, suara, ikon |

`lib/three.min.js` adalah three.js 0.186.1 (MIT) yang sudah dipangkas; `lib/baloo2.woff2` font Baloo 2 (OFL).

Format map: versi 2 (versi 1 belum punya aturan). `uji/map-v1.txt` menjaga supaya map lama selalu bisa dibuka; tambah contoh baru tiap format berubah.
