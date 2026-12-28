# Kota Baja (nama sementara)

Game dunia terbuka di jalanan Cilegon. Godot 4.8, renderer Mobile, Android.
Versi 0.1.0 = tes awal: Bundaran Landmark dan jalan di sekitarnya, radius 330 m.

## Isi
- `utama.tscn`, `skrip/` : permainan (dunia, pemain, motor, lalu lintas, pejalan, kontrol sentuh)
- `aset/shader/` : aspal basah, gedung, daun, pantulan lampu, langit
- `alat/` : pembuat aset. Semua model, tekstur atlas, suara, dan kota dibuat oleh skrip di sini
- `uji/` : uji otomatis dan foto sudut pandang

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
- Gerakan orang: Quaternius Universal Animation Library, CC0
- Bentuk tubuh: MakeHuman / MPFB2, CC0
- Suara, kendaraan, menara, dan perabot jalan: dibuat sendiri. Nama toko karangan.
