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
# ---- kendaraan lain ----
def simpan2(n, x, k): simpan(n, x, k)
n = int(F * 1.0); t = np.arange(n) / F; simpan('mesin_listrik', sum(a * np.sin(2 * np.pi * f * t + p) for f, a, p in ((180, 1, 0), (360, .5, 1), (540, .35, 2), (1260, .22, .4), (1261, .22, 0), (2520, .08, 1))) + .06 * saring(R.normal(size=n), 800, 4000), .4)
simpan('mesin_diesel', mesin(24, 48, .45, 28, 1500), .85); x = mesin(58, 116, .22, 40, 3200); simpan('mesin_balap', np.tanh(x * 1.5), .75)
t = np.arange(int(F * .28)) / F; simpan('pintu', (saring(R.normal(size=len(t)), 60, 900) * np.exp(-t * 40) + .9 * np.sin(2 * np.pi * 72 * t) * np.exp(-t * 26) + .25 * saring(R.normal(size=len(t)), 1800, 5000) * np.exp(-((t - .02) * 160) ** 2)) * np.minimum(1, t * 900), .8)
def terompet(f, d): t = np.arange(int(F * d)) / F; e = np.minimum(1, np.minimum(t * 60, (t[-1] - t) * 30)); return np.tanh(1.6 * sum(np.sin(2 * np.pi * f * k * t * (1 + .002 * np.sin(2 * np.pi * 6 * t))) / k for k in (1, 2, 3, 4, 5, 7))) * e
C4 = 311.1; not_ = lambda s: C4 * 2 ** (s / 12)   # telolet: nada buatan sendiri
simpan('telolet', np.concatenate([terompet(not_(s), d) for s, d in ((0, .13), (7, .13), (4, .13), (12, .22), (7, .13), (9, .13), (4, .13), (7, .30))]), .6)
t = np.arange(int(F * .5)) / F; simpan('klakson_besar', np.tanh(2 * sum(np.sin(2 * np.pi * f * t) + .4 * np.sin(4 * np.pi * f * t) for f in (185, 233, 277))) * np.minimum(1, np.minimum(t * 50, (t[-1] - t) * 25)), .65)
# ---- berkelahi dan senjata ----
t = np.arange(int(F * .20)) / F; simpan('pukulan', (saring(R.normal(size=len(t)), 90, 1300) * np.exp(-t * 60) + 1.1 * np.sin(2 * np.pi * (110 - 160 * t) * t) * np.exp(-t * 30)) * np.minimum(1, t * 1500), .8)
t = np.arange(int(F * .24)) / F; simpan('ayun', saring(R.normal(size=len(t)), 500, 2600) * np.exp(-((t - .09) * 18) ** 2), .32)
def letus(d, rendah, ekor): t = np.arange(int(F * d)) / F; return np.tanh(3.0 * (saring(R.normal(size=len(t)), 60, 8000) * np.exp(-t * 55) + .8 * np.sin(2 * np.pi * rendah * t) * np.exp(-t * 24) + ekor * saring(R.normal(size=len(t)), 70, 900) * np.exp(-t * 6.5))) * np.minimum(1, (t[-1] - t) * 20)
simpan('tembak', letus(.7, 120, .22), .85); simpan('tembak_besar', letus(1.0, 70, .42), .92)
# ---- ngelas ----
n = F * 2; t = np.arange(n) / F; e = np.zeros(n); R2 = np.random.default_rng(77)
for i in range(420): a = R2.integers(0, n - 900); m = R2.integers(60, 800); e[a:a + m] += R2.uniform(.2, 1) * np.exp(-np.arange(m) / (m * .22))
simpan('las', np.tanh(1.5 * (saring(R2.normal(size=n), 700, 7500) * (.35 + e) + .28 * np.sign(np.sin(2 * np.pi * 100 * t)) * (.6 + .4 * saring(R2.normal(size=n), 1, 9)) + .10 * np.sin(2 * np.pi * 300 * t))), .6)
t = np.arange(int(F * .22)) / F; simpan('ketok', sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, a, d in ((2150, 1, 34), (3480, .6, 46), (5230, .35, 60), (820, .5, 50))) + saring(R2.normal(size=len(t)), 1500, 8000) * np.exp(-t * 130) * .8, .6)
# ---- cuaca, air, helikopter ----
R3 = np.random.default_rng(16); n = F * 6; x = saring(R3.normal(size=n), 900, 6500) * .55 + saring(R3.normal(size=n), 180, 900) * .30
for i in range(2600): a = R3.integers(0, n); m = R3.integers(40, 130); tt = np.arange(m) / F; np.add.at(x, (a + np.arange(m)) % n, R3.uniform(.2, 1.5) * np.exp(-tt * 420) * np.sin(2 * np.pi * R3.uniform(1800, 5200) * tt))
simpan('hujan', np.tanh(x), .7)
t = np.arange(int(F * 4.2)) / F; e = np.exp(-t * .95) * np.minimum(1, t * 28) + .55 * np.exp(-((t - .9) * 2.4) ** 2) + .35 * np.exp(-((t - 1.9) * 1.7) ** 2); simpan('guntur', np.tanh(2.2 * (saring(R3.normal(size=len(t)), 25, 170) * e * 1.4 + saring(R3.normal(size=len(t)), 200, 1800) * np.exp(-t * 7) * .5)) * np.minimum(1, (t[-1] - t) * 2), .9)

t = np.arange(int(F * .75)) / F; R4 = np.random.default_rng(44); simpan('cebur', saring(R4.normal(size=len(t)), 260, 3800) * np.minimum(1, t * 90) * np.exp(-t * 7) + .5 * saring(R4.normal(size=len(t)), 80, 500) * np.exp(-t * 11) + .16 * np.sin(2 * np.pi * (300 * t + 420 * t * t)) * np.exp(-((t - .30) * 11) ** 2), .6)

R5 = np.random.default_rng(55); n = int(F * 1.0); t = np.arange(n) / F; f = (t * 11.0) % 1.0; g = np.exp(-f * 9.0) + .35 * np.exp(-((f - .5) * 9) ** 2); d = R5.normal(size=n); d = saring(np.concatenate([d, d, d]), 45, 420)[n:2 * n]; q = R5.normal(size=n); q = saring(np.concatenate([q, q, q]), 700, 3200)[n:2 * n]
simpan('rotor', np.tanh(1.8 * (d * g * 1.3 + .16 * q * (.4 + g) + .10 * np.sin(2 * np.pi * 88 * t))))   # baling-baling helikopter, satu detik, menyambung
