# Kota Baja (nama sementara)

Game dunia terbuka di jalanan Cilegon. Godot 4.8, renderer Mobile, Android.
Versi 0.2.0 = tes gerak: Bundaran Landmark dan jalan di sekitarnya, radius 330 m.

## Isi
- `utama.tscn`, `skrip/` : permainan (dunia, pemain, motor, lalu lintas, pejalan, kontrol sentuh)
- `aset/shader/` : aspal basah, gedung, daun, pantulan lampu, langit
- `alat/` : pembuat aset. Semua model, tekstur atlas, suara, dan kota dibuat oleh skrip di sini
- `uji/` : uji otomatis dan foto sudut pandang

## Sistem gerak
- `alat/gerak.py` menghitung pose dari pola langkah manusia. Semua gerakan jalan/lari = 1 langkah penuh per detik; laju aslinya di `aset/orang/gerak.json`, jadi bisa dicampur tanpa telapak meluncur
- `skrip/luwes.gd` menambah condong badan, tolehan kepala, dan tapak/tangan yang menempel di atas gerakan itu
- `skrip/kendaraan.gd` punya suspensi berpegas dan setang yang berputar
- `uji/gerak.tscn` mencetak lembar pose; `utama.tscn -- film <awalan> jalan|mulai|belok|naik|motor|orang` mencetak urutan gambar dalam permainan

## Membuat ulang aset
Butuh Python 3.13 (bpy, numpy, scipy, shapely, pyarrow, pillow) dan data sumber di luar repo.
1. `python alat/mobil.py mpv ao` (juga hatch, angkot, truk) dan `python alat/motor.py matic ao` (juga bebek, sport)
2. `python alat/landmark.py`, `perabot.py`, `pohon.py`, `atlas.py --sumber <folder berisi ph/ dari Poly Haven>`, `suara.py`
3. `python alat/orang.py semua --sumber <folder MakeHuman + Quaternius>`
4. `python alat/dunia.py --peta <folder parquet Overture>`
5. `godot --headless --path . --import` lalu `godot --headless --path . -s alat/gabung.gd`

## Uji dan APK
- `godot --headless --fixed-fps 60 --path . res://utama.tscn -- uji`
- `alat/apk.sh <kunci.properties> <keluaran.apk>` (kunci tetap di luar repo)

## Sumber dan lisensi data
- Bentuk jalan dan bangunan: (c) kontributor OpenStreetMap, ODbL 1.0; Overture Maps Foundation; Google Open Buildings, CC BY 4.0; Microsoft Buildings, ODbL. Data turunan di `aset/dunia/` ikut ODbL 1.0.
- Tekstur, langit, daun: Poly Haven, CC0
- Gerakan lompat, duduk di bangku: Quaternius Universal Animation Library, CC0. Jalan, lari, diam, naik motor: dihitung sendiri oleh `alat/gerak.py`
- Bentuk tubuh: MakeHuman / MPFB2, CC0
- Suara, kendaraan, menara, dan perabot jalan: dibuat sendiri. Nama toko karangan.
