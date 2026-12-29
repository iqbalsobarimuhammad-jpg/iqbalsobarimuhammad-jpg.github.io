# Kota Baja (nama sementara)

Game dunia terbuka di jalanan Cilegon. Godot 4.8, renderer Mobile, Android.
Versi 0.5.0 = jalan raya dari Bundaran Landmark sampai Masjid Agung Nurul Ikhlas (1,3 km) lengkap dengan ruko, JPO yang bisa dinaiki, taman, teras masjid, 4 jenis motor, dan 11 jenis mobil. Lalu lintas, parkir, dan pejalan mengikuti pemain.

## Isi
- `utama.tscn`, `skrip/` : permainan (dunia, pemain, motor, lalu lintas, pejalan, kontrol sentuh)
- `aset/shader/` : aspal basah, gedung, daun, pantulan lampu, langit
- `alat/` : pembuat aset. Semua model, tekstur atlas, suara, dan kota dibuat oleh skrip di sini
- `uji/` : uji otomatis dan foto sudut pandang

## Sistem gerak
- `alat/gerak.py` menghitung pose dari pola langkah manusia. Semua gerakan jalan/lari = 1 langkah penuh per detik; laju aslinya di `aset/orang/gerak.json`, jadi bisa dicampur tanpa telapak meluncur
- `skrip/luwes.gd` menambah condong badan, tolehan kepala, dan tapak/tangan yang menempel di atas gerakan itu
- `skrip/kendaraan.gd` punya suspensi berpegas dan setang yang berputar
- `uji/gerak.tscn` mencetak lembar pose; `utama.tscn -- film <awalan> jalan|mulai|belok|naik|motor|orang|lompat|lompat_lari|plaza|setir|pintu` (setir dan pintu: `MOBIL=sedan` dst.) mencetak urutan gambar dalam permainan

## Membuat ulang aset
Butuh Python 3.13 (bpy, numpy, scipy, shapely, pyarrow, pillow) dan data sumber di luar repo.
1. `python alat/mobil.py mpv ao` (juga hatch, sedan, taksi, balap, pikap, angkot, truk, bus, tronton, forklift) dan `python alat/motor.py matic ao` (juga bebek, sport, listrik). Mobil juga menulis `aset/gabung/mobil.json`: letak roda, kursi, setir, engsel pintu
2. `python alat/landmark.py`, `masjid.py`, `perabot.py`, `pohon.py`, `atlas.py --sumber <folder berisi ph/ dari Poly Haven>`, `suara.py`. Langit: `godot --headless --path . -s alat/langit.gd` (HDR dimampatkan ke PNG 8 bit)
3. `python alat/orang.py semua --sumber <folder MakeHuman + Quaternius>`
4. `python alat/dunia.py --peta <folder parquet Overture>`
5. `godot --headless --path . --import` lalu `godot --headless --path . -s alat/gabung.gd`

## Orang hasil pindai (Renderpeople)
Pemain dan sebagian pejalan memakai model gratis Renderpeople. Lisensinya membolehkan dipakai di game, tapi melarang filenya disebar, jadi `aset/orang_rp/` tidak ada di repo ini dan di APK modelnya terkunci (AES). Tanpa folder itu game tetap jalan dengan orang buatan sendiri.
1. Unduh sendiri "Animated People" format FBX dari renderpeople.com/free-3d-people, bongkar jadi folder `manuel/`, `nathan/`, `sophia/` (dan model posed ke `posed/`)
2. `python alat/orang_asli.py <rp_pemain|rp_pria1|rp_pria2|rp_wanita|rp_hijab> --sumber <folder MakeHuman + Quaternius> --rp <folder tadi> --mentah <folder sementara>`
3. `godot --headless --path . -s alat/kemas_orang.gd -- <folder sementara>`, lalu `--import` dan `alat/gabung.gd` seperti biasa

## Uji dan APK
- `godot --headless --fixed-fps 60 --path . res://utama.tscn -- uji`, lalu `-- ujimobil [jenis,jenis]` untuk masuk, jalan, belok, rem, mundur, dan keluar tiap mobil, dan `-- ujijalan` untuk naik JPO, berkendara dari bundaran ke masjid, naik teras masjid, dan batas wilayah
- `alat/apk.sh <kunci.properties> <keluaran.apk>` (kunci tetap di luar repo)

## Sumber dan lisensi data
- Bentuk jalan dan bangunan: (c) kontributor OpenStreetMap, ODbL 1.0; Overture Maps Foundation; Google Open Buildings, CC BY 4.0; Microsoft Buildings, ODbL. Data turunan di `aset/dunia/` ikut ODbL 1.0.
- Masjid Agung: denah dan letak menara dari data peta; bentuknya dimodelkan sendiri dengan melihat video publik sebagai acuan
- Tekstur, langit, daun: Poly Haven, CC0
- Gerakan duduk di bangku: Quaternius Universal Animation Library, CC0. Jalan, lari, diam, lompat, naik motor, masuk mobil, menyetir: dihitung sendiri oleh `alat/gerak.py`
- Bentuk tubuh orang buatan sendiri: MakeHuman / MPFB2, CC0
- Orang hasil pindai: (c) Renderpeople GmbH, dipakai menurut syaratnya (render waktu nyata dalam game); file model tidak disertakan
- Suara, kendaraan, menara, dan perabot jalan: dibuat sendiri. Nama toko karangan.
