# Kota Baja (nama sementara)

Game dunia terbuka di jalanan Cilegon. Godot 4.8, renderer Mobile, Android.
Versi 0.9.0 = kota Cilegon, jalan raya ke Merak (sekitar 15 km), dan jalan pesisir ke Anyer (16,7 km dari ujung Jalan Katamso): Fakultas Teknik Untirta - Bundaran Landmark - Masjid Agung - Cilegon Center Mall, lalu ke utara lewat Terminal Terpadu Merak, Sosoro Mall, dan dermaga feri. Dari jalan Merak ada jalan tembus sekitar 4 km lewat kawasan industri (Asia Raya - Eropa - Australia) ke Jalan Katamso, arah Anyer, dan dari sana balik ke Bundaran Landmark lewat Jalan Suprapto. Di kiri-kanannya ada puluhan pabrik; empat bisa dimasuki: pabrik baja, bengkel fabrikasi (las), pabrik mi dan tepung, dan pembangkit listrik. Jalan Anyer lewat Ciwandan (kawasan pabrik kimia), menyusuri laut, sampai mercusuar 60 m yang bisa dinaiki dan pantai yang landai. Delapan belas tempat bisa dimasuki: rumah tokoh utama, TK, SD, SMP, SMA, kampus, mal 4 lantai, empat pabrik, dua pabrik kimia, mercusuar, pantai, terminal bus, Sosoro Mall, dan pelabuhan dengan satu kapal feri (geladak kendaraan, ruang penumpang, anjungan). Peta dimuat per petak 240 m di sekitar pemain. Bentuk luar gedung kira-kira mengikuti denah peta terbuka; isi gedung, kapal, dan bukit adalah karangan, bukan tiruan aslinya. Semua nama perusahaan ("PT Lava Baja Nusantara", "PT Tekun Karya Fabrikasi", dan lainnya), nama kapal, toko, dan PO bus adalah nama karangan.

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

## Membuat ulang aset
Butuh Python 3.13 (bpy, numpy, scipy, shapely, pyarrow, pillow) dan data sumber di luar repo.
1. `python alat/mobil.py mpv ao` (juga hatch, sedan, taksi, balap, pikap, angkot, truk, bus, tronton, forklift) dan `python alat/motor.py matic ao` (juga bebek, sport, listrik). Mobil juga menulis `aset/gabung/mobil.json`: letak roda, kursi, setir, engsel pintu
2. `python alat/landmark.py`, `masjid.py`, `perabot.py`, `pohon.py`, `atlas.py --sumber <folder berisi ph/ dari Poly Haven>`, `suara.py`. Langit: `godot --headless --path . -s alat/langit.gd` (HDR dimampatkan ke PNG 8 bit)
3. `python alat/orang.py semua --sumber <folder MakeHuman + Quaternius>`
4. `python alat/tekstur_dalam.py`, lalu `python alat/dunia.py --peta <folder parquet Overture>`. Jalan ke Merak dan letak tempatnya di `alat/jalur.py` dan `alat/merak.py`, jalan pesisir di `alat/anyer.py`. Isi gedung ada di `alat/tempat.py`, `alat/pabrik.py` (pabrik baja), `alat/pabrik2.py` (fabrikasi, pabrik mi, pembangkit), `alat/kawasan.py` (pagar, gapura, papan arah, pabrik tambahan di kawasan industri), `alat/dermaga.py` (terminal, Sosoro Mall, pelabuhan, kapal), `alat/kimia.py` (petrokimia dan klor-alkali), `alat/pesisir.py` (pantai, mercusuar); alat bangunnya di `alat/gedung.py`. Tanpa data peta, tempat dan petak yang ada di repo tetap bisa dipakai
5. `godot --headless --path . --import` lalu `godot --headless --path . -s alat/gabung.gd`

## Orang hasil pindai (Renderpeople)
Pemain dan sebagian pejalan memakai model gratis Renderpeople. Lisensinya membolehkan dipakai di game, tapi melarang filenya disebar, jadi `aset/orang_rp/` tidak ada di repo ini dan di APK modelnya terkunci (AES). Tanpa folder itu game tetap jalan dengan orang buatan sendiri.
1. Unduh sendiri "Animated People" format FBX dari renderpeople.com/free-3d-people, bongkar jadi folder `manuel/`, `nathan/`, `sophia/` (dan model posed ke `posed/`)
2. `python alat/orang_asli.py <rp_pemain|rp_pria1|rp_pria2|rp_wanita|rp_hijab> --sumber <folder MakeHuman + Quaternius> --rp <folder tadi> --mentah <folder sementara>`
3. `godot --headless --path . -s alat/kemas_orang.gd -- <folder sementara>`, lalu `--import` dan `alat/gabung.gd` seperti biasa

## Uji dan APK
- `godot --headless --fixed-fps 60 --path . res://utama.tscn -- uji`, lalu `-- ujimobil [jenis,jenis]` untuk masuk, jalan, belok, rem, mundur, dan keluar tiap mobil, dan `-- ujijalan` untuk naik JPO, berkendara dari bundaran ke masjid, naik teras masjid, dan batas wilayah
- `-- ujigedung rumah,tk,sd,smp,sma,untirta,mall,baja,fabrikasi,kemasan,pembangkit,terminal,sosoro,pelabuhan,etilena,klorin,mercusuar,pantai` : menjelajah tiap gedung dari gerbang dan memastikan semua ruangan bisa dicapai, lalu pemain benar-benar jalan ke sana. `-- ujijauh ST0 260 2500` : naik motor jauh, petak harus selalu siap sebelum dilewati (ST0 mulai dari 700, sebelumnya di luar batas wilayah; jalan kawasan: LINGKAR0 2200 4300, ANYER1 13600 15700; pesisir: PESISIR0 0 16100, pulangnya PULANG1 800 16500, dipecah per 3-4 km). `-- ujilanjut` : jalur kendaraan yang bersambung tidak bercelah. `-- ujipergi` : tombol pindah cepat. `-- telusur <tempat> x,y,h x,y,h` : mencetak tinggi lantai dan dinding di sepanjang garis
- `alat/apk.sh <kunci.properties> <keluaran.apk>` (kunci tetap di luar repo)

## Sumber dan lisensi data
- Bentuk jalan dan bangunan: (c) kontributor OpenStreetMap, ODbL 1.0; Overture Maps Foundation; Google Open Buildings, CC BY 4.0; Microsoft Buildings, ODbL. Data turunan di `aset/dunia/` ikut ODbL 1.0.
- Masjid Agung: denah dan letak menara dari data peta; bentuknya dimodelkan sendiri dengan melihat video publik sebagai acuan
- Tekstur, langit, daun: Poly Haven, CC0
- Gerakan duduk di bangku: Quaternius Universal Animation Library, CC0. Jalan, lari, diam, lompat, naik motor, masuk mobil, menyetir: dihitung sendiri oleh `alat/gerak.py`
- Bentuk tubuh orang buatan sendiri: MakeHuman / MPFB2, CC0
- Orang hasil pindai: (c) Renderpeople GmbH, dipakai menurut syaratnya (render waktu nyata dalam game); file model tidak disertakan
- Suara, kendaraan, menara, dan perabot jalan: dibuat sendiri. Nama toko karangan.
