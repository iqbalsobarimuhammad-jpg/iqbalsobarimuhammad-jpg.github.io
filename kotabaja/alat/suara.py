"""Suara dibuat sendiri dengan hitungan, bebas hak cipta."""
import numpy as np, wave, os
D = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'aset', 'suara')) + '/'; os.makedirs(D, exist_ok=True); F = 22050; R = np.random.default_rng(3)
def simpan(n, x, k=.85): x = x / np.abs(x).max() * k; w = wave.open(D + n + '.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(F); w.writeframes((x * 32767).astype('<i2').tobytes()); w.close()
def saring(x, lo, hi): f = np.fft.rfftfreq(len(x), 1 / F); X = np.fft.rfft(x); X *= 1 / (1 + (f / hi) ** 4) * (f / lo) ** 2 / (1 + (f / lo) ** 2); return np.fft.irfft(X, len(x))   # melingkar: tetap mulus diulang
def mesin(hz, putar, kasar, lo, hi):   # ledakan silinder berulang
    n = int(F * putar / hz); x = np.zeros(n); 
    for i in range(putar):
        a = int(i * F / hz); m = int(F * .05); t = np.arange(m) / F; b = np.exp(-t * 90) * np.sin(2 * np.pi * (95 + R.normal() * 4) * t) + .5 * np.exp(-t * 160) * np.sin(2 * np.pi * 240 * t) + kasar * np.exp(-t * 120) * R.normal(size=m); np.add.at(x, (a + np.arange(m)) % n, b * R.uniform(.88, 1.1))
    return np.tanh(saring(x, lo, hi) * 1.6)
simpan('mesin_motor', mesin(27, 54, .30, 45, 2600)); simpan('mesin_mobil', mesin(46, 92, .12, 35, 900), .7)
n = F * 8; t = np.arange(n) / F; x = saring(R.normal(size=n), 60, 420) * (1 + .4 * np.sin(2 * np.pi * t / 8)) + .25 * saring(R.normal(size=n), 700, 2400) * (.5 + .5 * np.sin(2 * np.pi * t / 4 + 1)); simpan('kota', x, .6)
x = saring(R.normal(size=n), 1500, 7000); e = np.zeros(n)
for k in range(5, 9): e += .25 * (1 + np.sin(2 * np.pi * t * k * 5 + k))
simpan('malam', x * .12 + np.sin(2 * np.pi * 4200 * t) * np.clip(np.sin(2 * np.pi * 14 * t), 0, 1) * np.clip(np.sin(2 * np.pi * t / 2), 0, 1) * .10 + saring(R.normal(size=n), 60, 300) * .25, .5)
for i in range(2): m = int(F * .16); t = np.arange(m) / F; simpan(f'langkah{i}', saring(np.pad(R.normal(size=m) * np.exp(-t * 48), 200), 120, 1700 + 500 * i)[200:-200] * np.minimum(1, t * 900), .6)
t = np.arange(int(F * .55)) / F; simpan('klakson', np.tanh(2 * (np.sin(2 * np.pi * 410 * t) + np.sin(2 * np.pi * 512 * t) + .4 * np.sin(2 * np.pi * 1230 * t))) * np.minimum(1, np.minimum(t * 80, (t[-1] - t) * 40)), .6)
t = np.arange(int(F * .3)) / F; simpan('benturan', (saring(R.normal(size=len(t)), 80, 1500) + .6 * np.sin(2 * np.pi * 85 * t)) * np.exp(-t * 16), .8); n = F * 2; simpan('ban', saring(R.normal(size=n), 900, 2600), .5)
t = np.arange(int(F * .07)) / F; simpan('klik', np.sin(2 * np.pi * 880 * t) * np.exp(-t * 60), .5)
from PIL import Image   # derau berulang utk genangan, 2 saluran
def der(k): q = R.normal(size=(256, 256)); f = np.hypot(*np.meshgrid(np.fft.fftfreq(256) * 256, np.fft.fftfreq(256) * 256)); z = np.fft.ifft2(np.fft.fft2(q) * (1 / (1 + (f / k) ** 2.6))).real; r = z.argsort(axis=None).argsort().reshape(256, 256) / 65535; return (r * 255).astype(np.uint8)
Image.fromarray(np.dstack([der(3), der(9), der(30)])).save(os.path.dirname(D[:-1]) + '/tekstur/derau.png')
