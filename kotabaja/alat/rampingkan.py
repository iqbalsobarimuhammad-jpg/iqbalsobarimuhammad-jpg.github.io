"""Mampatkan isi APK yang ditaruh mentah oleh Godot (tekstur VRAM, jaring padat). Isinya tidak berubah; Android membukanya sendiri.
python3 rampingkan.py <masuk.apk> <keluar.apk>   (sesudahnya: zipalign lalu apksigner, dikerjakan alat/apk.sh)"""
import sys, zipfile, zlib
from concurrent.futures import ThreadPoolExecutor
a, b = sys.argv[1:3]; awal = akhir = n = 0
with zipfile.ZipFile(a) as A, zipfile.ZipFile(b, 'w') as B, ThreadPoolExecutor(4) as X:
    L = [i for i in A.infolist() if not (i.filename.startswith('META-INF/') and i.filename.rsplit('.', 1)[-1] in ('SF', 'RSA', 'MF', 'EC', 'DSA'))]
    def padat(i, d): return len(zlib.compress(d, 9)) if i.compress_type == 0 and i.filename.startswith('assets/') and len(d) > 4096 else None
    for q in range(0, len(L), 64):
        D = [A.read(i) for i in L[q:q + 64]]
        for i, d, z in zip(L[q:q + 64], D, X.map(padat, L[q:q + 64], D)):
            t = zipfile.ZipInfo(i.filename, i.date_time); t.external_attr = i.external_attr; t.compress_type = i.compress_type
            if z is not None and z < len(d) * .93: t.compress_type = zipfile.ZIP_DEFLATED; awal += len(d); akhir += z; n += 1
            B.writestr(t, d, compresslevel=9 if t.compress_type else None)
print('ramping %d berkas: %.1f -> %.1f MB' % (n, awal / 1e6, akhir / 1e6))
