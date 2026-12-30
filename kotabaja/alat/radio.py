"""Musik radio dalam game: disusun dan disintesis sendiri, tidak memakai rekaman siapa pun.
blend/bin/python alat/radio.py <lagu> [map keluar]    lagu: koplo1 koplo2 cadas1 cadas2 senja1 senja2 warta"""
import numpy as np, sys, subprocess, os, wave
SR = 32000; R = np.random.default_rng(3)
def hz(m): return 440. * 2 ** ((m - 69) / 12)
def T(d): return np.arange(int(d * SR)) / SR
def lp(x, f, n=2):   # saringan lewat rendah lewat FFT, halus
    X = np.fft.rfft(x); q = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(X / np.sqrt(1 + (q / f) ** (2 * n)), len(x))
def hp(x, f, n=2): X = np.fft.rfft(x); q = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(X * (q / f) ** n / np.sqrt(1 + (q / f) ** (2 * n)), len(x))
class Lagu:
    def __init__(s, bpm, bar, birama=4): s.b = 60. / bpm; s.n = int(bar * birama * s.b * SR); s.L = np.zeros(s.n + SR * 4); s.K = np.zeros(s.n + SR * 4)
    def taruh(s, x, ketuk, v=1., pan=0.):
        i = int(round(ketuk * s.b * SR)); i = max(i, 0); a = s.L[i:i + len(x)]; n = len(a); s.L[i:i + n] += x[:n] * v * np.cos((pan + 1) * np.pi / 4) * 1.41; s.K[i:i + n] += x[:n] * v * np.sin((pan + 1) * np.pi / 4) * 1.41
    def selesai(s, gema=.18, lama=.9, redam=4200, atas=1.1):
        for a in (s.L, s.K): a[:SR * 4] += 0; e = a[s.n:].copy(); a[:len(e)] += e   # ekor dilipat ke awal supaya sambungannya mulus
        X = np.stack([s.L[:s.n], s.K[:s.n]]); m = X.mean(0)
        if gema:
            for c in (0, 1): h = R.normal(size=int(lama * SR)) * np.exp(-T(lama)[:int(lama * SR)] * 5.5 / lama); h = lp(h, redam); h /= np.sqrt((h ** 2).sum()); n = s.n; X[c] += gema * np.fft.irfft(np.fft.rfft(m) * np.fft.rfft(np.pad(h, (0, n - len(h)))), n)
        q = np.fft.rfftfreq(s.n, 1 / SR); w = (q / 45) ** 2 / (1 + (q / 45) ** 2) * (.42 + .58 / (1 + (170 / np.maximum(q, 1)) ** 4)) * (1 + atas / (1 + (2600 / np.maximum(q, 1)) ** 2)); X = np.fft.irfft(np.fft.rfft(X) * w, s.n)   # pengeras HP: bas dikurangi, suara tengah dan atas diangkat
        X = np.tanh(X / np.percentile(np.abs(X), 99.6) * .95) * .86; return X
def adsr(n, a=.005, d=.1, s=.7, r=.05):
    e = np.ones(n) * s; A, D, Q = int(a * SR), int(d * SR), int(r * SR); A = min(A, n); e[:A] = np.linspace(0, 1, A); D = min(D, n - A); e[A:A + D] = np.linspace(1, s, D); Q = min(Q, n); e[-Q:] *= np.linspace(1, 0, Q); return e
# ---------------- gendang dan drum
def dut(f=78, d=.42, naik=26): t = T(d); return np.sin(2 * np.pi * np.cumsum(f + naik * np.exp(-t * 9) + 22 * (1 - np.exp(-t * 7))) / SR) * np.exp(-t * 6.5) * (1 - np.exp(-t * 900)) + .10 * hp(R.normal(size=len(t)), 2000) * np.exp(-t * 160)
def tak(f=330, d=.14): t = T(d); return (.7 * np.sin(2 * np.pi * f * t) + .4 * np.sin(2 * np.pi * f * 1.52 * t) + .3 * np.sin(2 * np.pi * f * 2.3 * t)) * np.exp(-t * 34) + .5 * hp(R.normal(size=len(t)), 1800) * np.exp(-t * 90)
def tung(f=185, d=.3): t = T(d); return (np.sin(2 * np.pi * f * (1 + .06 * np.exp(-t * 30)) * t) + .35 * np.sin(2 * np.pi * f * 1.98 * t)) * np.exp(-t * 13)
def kik(f=48, d=.36, k=1.): t = T(d); return np.tanh(1.8 * np.sin(2 * np.pi * np.cumsum(f + 110 * np.exp(-t * 34)) / SR) * np.exp(-t * 8.5)) + k * .22 * hp(R.normal(size=len(t)), 2500) * np.exp(-t * 260)
def snar(d=.24, f=190, r=20): t = T(d); return .5 * np.sin(2 * np.pi * f * t) * np.exp(-t * 26) + .8 * hp(R.normal(size=len(t)), 1200) * np.exp(-t * r)
def hat(d=.05, r=90): t = T(d); return hp(R.normal(size=len(t)), 7000) * np.exp(-t * r)
def simbal(d=1.6): t = T(d); return hp(R.normal(size=len(t)), 4500) * np.exp(-t * 2.8) * .6
# ---------------- bernada
def bas(m, d, cerah=700): n = int(d * SR); t = T(d)[:n]; f = hz(m); x = sum(np.sin(2 * np.pi * f * k * t) / k for k in range(1, 7)); return lp(x, cerah) * adsr(n, .004, .18, .55, .04)
def suling(m, d, dari=None):
    n = int(d * SR); t = T(d)[:n]; f = np.full(n, hz(m)); 
    if dari is not None: q = min(n, int(.06 * SR)); f[:q] = np.linspace(hz(dari), hz(m), q)
    f = f * (1 + .008 * np.sin(2 * np.pi * 5.6 * t) * np.clip((t - .14) * 6, 0, 1)); p = 2 * np.pi * np.cumsum(f) / SR; x = np.sin(p) + .22 * np.sin(2 * p) + .10 * np.sin(3 * p) + .05 * lp(hp(R.normal(size=n), 1500), 6000) * 2; return x * adsr(n, .035, .1, .85, .06)
def organ(m, d, a=.01): n = int(d * SR); t = T(d)[:n]; f = hz(m); return sum(v * np.sin(2 * np.pi * f * k * t * (1 + .0008 * np.sin(2 * np.pi * 6 * t))) for k, v in ((1, 1), (2, .55), (3, .32), (4, .22), (6, .10))) * adsr(n, a, .1, .75, .05)
def senar(m, d): n = int(d * SR); t = T(d)[:n]; f = hz(m); x = sum(((t * f * (1 + e) + p) % 1) * 2 - 1 for e, p in ((0, 0), (.006, .3), (-.005, .6))); return lp(x, 2400) * adsr(n, .09, .1, .85, .18)
def rodes(m, d): n = int(d * SR); t = T(d)[:n]; f = hz(m); return np.sin(2 * np.pi * f * t + 1.1 * np.exp(-t * 5) * np.sin(2 * np.pi * f * t) + .5 * np.exp(-t * 14) * np.sin(2 * np.pi * f * 7 * t)) * np.exp(-t * 1.5) * adsr(n, .004, .3, .8, .08) * (1 + .14 * np.sin(2 * np.pi * 4.6 * t))
def petik(m, d, redam=.996, terang=.5):   # Karplus-Strong
    N = int(SR / hz(m)); n = int(d * SR); b = lp(R.uniform(-1, 1, N * 4), 5200)[:N]; o = np.zeros(n); k = 0
    while k < n: q = min(N, n - k); o[k:k + q] = b[:q]; b = redam * (terang * b + (1 - terang) * np.roll(b, 1)); k += N
    return o * adsr(n, .001, .05, 1, .03)
def kasar(M, d, mati=False, gain=9.):   # gitar berdistorsi, M = daftar nada
    x = sum(petik(m, d, .9985 if not mati else .955, .62) for m in M); x = hp(x, 90); x = np.tanh(gain * x) + .3 * np.tanh(gain * 3 * x); return lp(hp(x, 110), 4200, 3)
def lengking(m, d): n = int(d * SR); t = T(d)[:n]; f = hz(m) * (1 + .010 * np.sin(2 * np.pi * 5.8 * t) * np.clip((t - .12) * 5, 0, 1)); p = np.cumsum(f) / SR; x = ((p % 1) * 2 - 1) + (((p * 1.004) % 1) * 2 - 1); return lp(np.tanh(3 * lp(x, 2600)), 3800) * adsr(n, .008, .1, .85, .05)
def nada(L, f, M, mulai, v, pan=0., panjang=.92, geser=False):   # M = [(ketuk, nada, lama)]
    a = None
    for k, m, l in M: L.taruh(f(m, l * L.b * panjang, a) if geser else f(m, l * L.b * panjang), mulai + k, v, pan); a = m
# ---------------- lagu
def koplo(nomor):
    bpm, dasar = (134, 57) if nomor == 1 else (126, 55); K = [0, 0, 5, 7, 0, 8, 7, 0] if nomor == 1 else [0, 10, 8, 7, 0, 5, 7, 0]; bar = 32; L = Lagu(bpm, bar)
    mol = lambda r: [r, r + (3 if r % 12 in (0, 5) else 4), r + 7]
    M1 = [(0, 12, .5), (.5, 15, .5), (1, 14, .5), (1.5, 12, .5), (2, 11, .5), (2.5, 12, 1.5), (4, 15, .75), (4.75, 17, .75), (5.5, 15, .5), (6, 14, .5), (6.5, 12, 1.5)]; M2 = [(0, 19, 1), (1, 17, .5), (1.5, 15, .5), (2, 17, 1), (3, 15, .5), (3.5, 14, .5), (4, 15, .5), (4.5, 14, .5), (5, 12, .5), (5.5, 11, .5), (6, 12, 2)]; M3 = [(0, 7, .75), (.75, 8, .25), (1, 10, 1), (2, 12, .5), (2.5, 14, .5), (3, 15, 1), (4, 14, .5), (4.5, 15, .5), (5, 12, 1), (6, 10, .5), (6.5, 8, .5), (7, 7, 1)]
    if nomor == 2: M1, M2 = [(0, 7, .5), (.5, 12, 1), (1.5, 14, .5), (2, 15, 1), (3, 14, .5), (3.5, 12, .5), (4, 10, .5), (4.5, 12, .5), (5, 14, .5), (5.5, 10, .5), (6, 7, 2)], [(0, 15, 1.5), (1.5, 17, .5), (2, 19, 1), (3, 20, .5), (3.5, 19, .5), (4, 17, .5), (4.5, 15, .5), (5, 14, 1), (6, 12, 2)]
    pola = 'd.t.tktd.dktdtk.' if nomor == 1 else 'd.tkt.dd.kt.dtkt'; B = dict(d=(dut(), 1.0), t=(tak(), .55), k=(tung(), .5))
    for b in range(bar):
        r = K[b % 8]; q = b * 4; bagian = b // 8; isi = b % 8 == 7
        for i, c in enumerate(pola if not isi else 'dktkdktkddttktkk'): 
            if c in B: L.taruh(B[c][0], q + i / 4 + (.012 if i % 2 else 0), B[c][1] * (.95 if i % 4 == 0 else .75) * R.uniform(.9, 1.05), -.15 if c == 't' else .12)
        for i in range(8): L.taruh(hat(.05 if i % 2 == 0 else .10, 90 if i % 2 == 0 else 38), q + i / 2, .16 if i % 2 else .10, .35)
        if b % 8 == 0: L.taruh(simbal(), q, .35, -.3)
        for i, (k, o) in enumerate(((0, 0), (1.5, 0), (2, 7), (3, 0), (3.5, 12))): L.taruh(bas(dasar - 24 + r + o, .42 if k else .6), q + k, .42)
        for k in (.5, 1.5, 2.5, 3.5): [L.taruh(organ(dasar + m, .16), q + k, .085, .3) for m in mol(r)]
        if bagian in (1, 3): [L.taruh(senar(dasar + 12 + m, 4 * L.b), q, .035, -.35) for m in mol(r)]
        if b % 2 == 0: P = [M1, M2, M3, M2][bagian]; nada(L, suling, [(k, dasar + 12 + m + (0 if b % 4 == 0 else (0 if bagian % 2 else -0)), l) for k, m, l in P], q, .30, -.12, .95, True)
        elif b % 2 and bagian != 0: L.taruh(suling(dasar + 24, .3), q + 3.5, .10, .2)
    return L.selesai(.16, .8)
def cadas(nomor):
    bpm, e = (164, 40) if nomor == 1 else (148, 38); bar = 32; L = Lagu(bpm, bar); m5 = lambda r: [e + r, e + r + 7, e + r + 12]
    rif = ['x.x.o...x.x.o.o.', 'xxxxo..xxxxxo.oo'][nomor - 1]; A = [0, 0, 3, 5, 0, 0, 6, 5] if nomor == 1 else [0, 0, 8, 7, 0, 3, 1, 0]; tetap = {}
    def g(r, d, mati): 
        c = (r, round(d, 3), mati)
        if c not in tetap: tetap[c] = (kasar(m5(r) if not mati else [e + r, e + r + 7], d, mati), kasar(m5(r) if not mati else [e + r, e + r + 7], d, mati))
        return tetap[c]
    kk, sn, ht, sb = kik(), snar(.26), hat(.07, 60), simbal(1.9)
    for b in range(bar):
        q = b * 4; r = A[b % 8]; bg = b // 8; ref = bg in (1, 3)
        if ref:
            for z, pn in zip(g(r, 4 * L.b, False), (-.75, .75)): L.taruh(z, q, .20, pn)
            for i in range(16): L.taruh(kk, q + i / 4, .42 if i % 2 else .55)
            for i in range(8): L.taruh(bas(e - 12 + r, .2, 900), q + i / 2, .42)
            for k in (1, 3): L.taruh(sn, q + k, .62)
            for i in range(4): L.taruh(sb[:int(.6 * SR)] * np.linspace(1, 0, int(.6 * SR)), q + i, .24, .4)
        else:
            for i, c in enumerate(rif):
                if c == '.': continue
                rr = r if c == 'x' else r + (3 if i < 12 else 5)
                for z, pn in zip(g(rr, (.22 if c == 'x' else .5) * L.b * (1 if c == 'x' else 1.4), c == 'x'), (-.75, .75)): L.taruh(z, q + i / 4, .24, pn)
                L.taruh(kk, q + i / 4, .55); L.taruh(bas(e - 12 + rr, .16, 900), q + i / 4, .42)
            for k in ((2,) if bg == 0 else (1, 3)): L.taruh(sn, q + k, .62)
            for i in range(8): L.taruh(ht, q + i / 2, .20, .4)
        if b % 8 == 0: L.taruh(sb, q, .5, -.4)
        if b % 8 == 7: [L.taruh(snar(.12, 210 - i * 9, 34), q + 2 + i / 4, .5, -.5 + i / 8) for i in range(8)]
        if ref and b % 2 == 0:
            S_ = [0, 3, 5, 7, 10, 12, 15, 17, 19]; J = [(0, 5, 1.5), (1.5, 6, .5), (2, 7, 1), (3, 6, .5), (3.5, 5, .5), (4, 4, 1), (5, 5, .5), (5.5, 3, .5), (6, 2, 2)] if bg == 1 else [(i / 2, [5, 6, 7, 6, 8, 7, 6, 5, 7, 6, 5, 4, 5, 4, 3, 2][i], .5) for i in range(16)]
            nada(L, lengking, [(k, e + 24 + S_[(m + b // 2) % 9], l) for k, m, l in J], q, .17, .1)
    return L.selesai(.10, .7, 5000, .3)
def senja(nomor):
    bpm = 78 if nomor == 1 else 84; bar = 20; L = Lagu(bpm, bar); C = [[50, 57, 60, 64, 65], [43, 53, 59, 62, 64], [48, 55, 59, 62, 64], [45, 55, 60, 61, 67]] if nomor == 1 else [[53, 60, 64, 67, 69], [52, 59, 62, 67, 69], [50, 57, 60, 64, 65], [48, 55, 59, 62, 67]]
    P = [2, 4, 7, 9, 12, 14, 16, 19]; kk, sn = lp(kik(46, .4, .3), 900), lp(snar(.2, 170, 26), 3400); r = np.random.default_rng(nomor + 5)
    for b in range(bar):
        q = b * 4; c = C[b % 4]
        for i, m in enumerate(c[1:]): L.taruh(rodes(m, 3.6 * L.b), q + i * .035, .20, -.25 + i * .15); L.taruh(rodes(m, 1.1 * L.b), q + 2.52 + i * .02, .11, -.2 + i * .12)
        L.taruh(bas(c[0] - 12, 1.6 * L.b, 320), q, .55); L.taruh(bas(c[0] - 12 + (7 if b % 2 else 12), .7 * L.b, 320), q + 2.5, .40)
        if b >= 2:
            for k in (0, 1.75, 2.5) if b % 2 else (0, 2.25): L.taruh(kk, q + k + .02, .75)
            for k in (1, 3): L.taruh(sn, q + k + .035, .42)
            for i in range(8): L.taruh(lp(hat(.05, 110), 9000), q + i / 2 + (.09 if i % 2 else 0), .10 * r.uniform(.6, 1.1), .3)
        if b % 4 in (1, 2, 3) and b > 3:
            k = 0.
            while k < 3.6: l = r.choice([.5, .5, 1., 1.5]); m = 60 + P[r.integers(8)]; L.taruh(petik(m, l * L.b * 1.6, .994, .45) if nomor == 2 else rodes(m + 12, l * L.b * 1.3), q + k + .03, .22 if nomor == 2 else .13, .25); k += l * r.choice([1, 1, 2])
    n = L.n; der = np.zeros(n); 
    for i in r.integers(0, n - 200, int(n / SR * 9)): der[i:i + 30] += r.uniform(-1, 1) * np.exp(-np.arange(30) / 5.)
    d = lp(r.normal(size=n), 1800) * .010 + lp(der, 5000) * .10; L.L[:n] += d; L.K[:n] += np.roll(d, 40); return L.selesai(.22, 1.4, 3000)
def warta():
    L = Lagu(112, 14); kk, ht = kik(50, .25, .5), hat(.04, 110)
    for b in range(14):
        q = b * 4; r = [0, 0, -4, -2][b // 2 % 4]
        for i in range(16): L.taruh(petik(57 + r + [0, 7, 12, 7, 14, 7, 12, 15][i % 8], .3, .985, .5), q + i / 4, .20, .4 * (-1) ** i)
        for i in range(4): L.taruh(kk, q + i, .34)
        for i in range(8): L.taruh(ht, q + i / 2, .11, .2)
        L.taruh(bas(33 + r, .8, 420), q, .4); L.taruh(bas(33 + r, .3, 420), q + 2.5, .34); [L.taruh(senar(m + r, 4 * L.b), q, .045, p) for m, p in ((57, -.4), (64, .4), (69, 0))]
    return L.selesai(.14, .8)
SEMUA = dict(koplo1=lambda: koplo(1), koplo2=lambda: koplo(2), cadas1=lambda: cadas(1), cadas2=lambda: cadas(2), senja1=lambda: senja(1), senja2=lambda: senja(2), warta=warta)
if __name__ == '__main__':
    n = sys.argv[1]; d = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../aset/radio'); os.makedirs(d, exist_ok=True); X = SEMUA[n](); Y = (np.clip(X.T, -1, 1) * 32000).astype('<i2'); f = f'/tmp/r_{os.getpid()}.wav'
    with wave.open(f, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(Y.tobytes())
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f, '-c:a', 'libvorbis', '-q:a', '1.5', f'{d}/{n}.ogg'], check=True); os.remove(f)
    m = X.mean(0); sp = np.abs(np.fft.rfft(m)) ** 2; q = np.fft.rfftfreq(len(m), 1 / SR); print(n, f'{len(m) / SR:.1f} detik', os.path.getsize(f'{d}/{n}.ogg') // 1024, 'KB', 'rms %.3f' % np.sqrt((m ** 2).mean()), 'rendah/tengah/tinggi', [round(float(sp[(q >= a) & (q < b)].sum() / sp.sum()), 2) for a, b in ((0, 200), (200, 2000), (2000, 16000))], 'sambungan', round(float(abs(m[0] - m[-1])), 3))
