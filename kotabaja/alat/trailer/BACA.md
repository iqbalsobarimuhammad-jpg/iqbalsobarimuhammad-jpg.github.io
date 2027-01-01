# Membuat ulang trailer

Semua dijalankan dari satu map kerja di luar repo.

1. Rekam adegan: `BATAS=... LANGKAH=1 godot --fixed-fps 60 --resolution 1920x1080 --path kotabaja res://utama.tscn -- trailer udara,motor_pagi,... <map kerja>/h/f`. Untuk versi tegak pakai `1080x1920` dan simpan ke `v/f`. Daftar adegan ada di `uji/uji_trailer.gd`.
2. `python musik.py` membuat `musik.wav` (140 bpm, 34 birama), `python suara.py` mencampur efek suara game: `m2-biasa.wav` dan `m2-vo.wav` (musik turun di bawah teks).
3. `python gabung.py h cek` untuk lembar periksa, lalu `python gabung.py h` (atau `v`) untuk gambarnya. Susunan potongan dan teks ada di daftar `A` dan `T`. Versi tegak memakai adegan `kejar_hud` dari map `h`.
4. Gabungkan gambar dan suara dengan ffmpeg.
