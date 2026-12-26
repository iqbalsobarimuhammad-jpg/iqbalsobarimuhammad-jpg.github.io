"""Memotong satu rekaman narasi per kalimat dan menaruhnya di waktu tulisannya.

python3 narasi.py <rekaman> <hasil.wav>   lalu: rakit.py ... --suara hasil.wav
Rekaman dibaca urut sesuai tulisan.json, ditutup "Benih Terakhir." dan kalimat ajakan, dengan jeda di antara kalimat.
"""
import json, os, subprocess, sys
import numpy as np
from rakit import BAR, SINI, SR, TOTAL
SARING = 'highpass=f=85,afftdn=nr=10:nf=-52,equalizer=f=250:t=q:w=1:g=-2,equalizer=f=3500:t=q:w=1:g=2.5,deesser=i=0.3,acompressor=threshold=-24dB:ratio=3:attack=8:release=140:makeup=2'
def bagian(v, jeda=28, pendek=60):  # potongan bersuara, dalam detik
    h = SR // 100; r = 20 * np.log10(np.sqrt((v[:len(v) // h * h].reshape(-1, h) ** 2).mean(1)) + 1e-9); on = r > np.percentile(r, 95) - 22; hasil, i = [], 0
    while i < len(on):
        if not on[i]: i += 1; continue
        j = i
        while j < len(on) and on[j:j + jeda].any(): j += 1
        if j - i >= pendek: hasil.append((i / 100, j / 100))
        i = j
    return hasil
def main():
    sumber, hasil = sys.argv[1:3]; q = json.load(open(f'{SINI}/tulisan.json')); mulai = [x['dari'] * BAR + .15 for x in q['teks']] + [q['penutup']['dari'] * BAR + .1, 0]; nama = [x['t'] for x in q['teks']] + ['Benih Terakhir.', q['penutup']['ajak']]
    buka = lambda saring: np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', sumber, *saring, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], check=True, capture_output=True).stdout, np.float32).astype(float)
    v = buka(['-af', SARING]); p = bagian(buka([]));  # jeda dicari di rekaman asli, karena kompresor mengangkat suara napas
    assert len(p) == len(mulai), f'{len(p)} potong, seharusnya {len(mulai)}: {p}'
    y = np.zeros(int(TOTAL * SR)); akhir = 0
    for i, (a, b) in enumerate(p):
        t = mulai[i] or akhir + .4; e = v[int((a - .08) * SR):int((b + .22) * SR)].copy(); m = np.abs(e) > .02; e *= .13 / np.sqrt((e[m] ** 2).mean()); n = int(.05 * SR); e[:n] *= np.linspace(0, 1, n); n = int(.16 * SR); e[-n:] *= np.linspace(1, 0, n)
        k = int((t - .08) * SR); y[k:k + len(e)] += e[:len(y) - k]; akhir = t + b - a; batas = ([x for x in mulai[i + 1:] if x] + [TOTAL - .3])[0]; print(f'{t:5.2f}-{akhir:5.2f}  sisa {batas - akhir:4.2f}  {nama[i]}'); assert akhir < batas
    y = np.tanh(y / .75) * .75; subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', hasil], input=y.astype(np.float32).tobytes(), check=True)
if __name__ == '__main__': main()
