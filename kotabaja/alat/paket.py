"""Membungkus Main Story (kisah.json dan badan tokoh tkk_*) jadi berkas unduhan untuk server izin.
python3 alat/paket.py <versi> [folder keluaran] [--uji]     bawaannya server/berkas (tidak ikut repo)
Isinya diambil dari hasil impor Godot, jadi buka proyeknya dulu (godot --headless --import). Tiap zip di bawah 24 MB karena batas Cloudflare 25 MB per berkas.
--uji: ikutkan juga tekstur untuk komputer (s3tc), supaya paketnya bisa dicoba tanpa HP."""
import sys, re, json, hashlib, zipfile, zlib, shutil
from pathlib import Path
A = [a for a in sys.argv[1:] if a != "--uji"]; UJI = "--uji" in sys.argv; R = Path(__file__).resolve().parent.parent; K = Path(A[1]) if len(A) > 1 else R / "server/berkas"; BATAS = 24_000_000; SKEMA = int(re.search(r"const SKEMA := (\d+)", (R / "skrip/izin.gd").read_text()).group(1))
L = [R / "aset/cerita/kisah.json"]
for f in sorted((R / "aset/tokoh").glob("tkk_*")):
    if f.suffix in (".bin", ".json", ".res"): L.append(f)
    elif f.suffix == ".import":
        L.append(f); t = f.read_text()
        for p in re.findall(r'^path(?:\.\w+)?="res://(.+?)"', t, re.M):
            if ".s3tc." in p and not UJI: continue
            assert (R / p).exists(), "belum diimpor: " + p; L.append(R / p)
if K.exists(): shutil.rmtree(K)
K.mkdir(parents=True); H = []; Z = None; n = 0
for f in L:
    d = f.read_bytes(); b = len(zlib.compress(d, 9)) + 400
    if Z is None or n + b > BATAS:
        if Z: Z.close()
        H.append("cerita-%d-%d.zip" % (int(A[0]), len(H) + 1)); Z = zipfile.ZipFile(K / H[-1], "w", zipfile.ZIP_DEFLATED, compresslevel=9); n = 0
    i = zipfile.ZipInfo(str(f.relative_to(R)), (2027, 1, 1, 0, 0, 0)); i.compress_type = zipfile.ZIP_DEFLATED; i.external_attr = 0o644 << 16; Z.writestr(i, d, compresslevel=9); n += b
Z.close(); D = {"versi": int(A[0]), "skema": SKEMA, "berkas": [{"nama": h, "besar": (K / h).stat().st_size, "sha": hashlib.sha256((K / h).read_bytes()).hexdigest()} for h in H]}
(K / "daftar.json").write_text(json.dumps(D)); print("%d berkas -> %s" % (len(L), ", ".join("%s %.1f MB" % (b["nama"], b["besar"] / 1e6) for b in D["berkas"])))
