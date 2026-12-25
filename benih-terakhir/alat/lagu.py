#!/usr/bin/env python3
"""Membuat semua lagu Benih Terakhir di musik/*.mp3. Butuh numpy dan ffmpeg.

Satu melodi tema dipakai di semua lagu: sendu di pembuka, penuh harapan di layar judul, santai di kebun, lembut di malam hari.
Lagu digubah sendiri dan semua bunyinya dihitung dari rumus, tanpa rekaman atau sampel.
Lagu yang diulang ditulis di pita melingkar: gema nada terakhir jatuh ke awal lagu, jadi sambungannya tidak terdengar.
Pakai: python3 alat/lagu.py [nama ...]
"""
import os, re, subprocess, sys, tempfile, wave, zlib
from multiprocessing import Pool
import numpy as np

SR = 44100
KELUAR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'musik')
PINGGIR = 0.25  # detik yang diulang di depan dan belakang file. Sama dengan PINGGIR di src/suara.js
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
NOT = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
A = np.random.default_rng(7)

def midi(s):
    n, a, o = re.fullmatch(r'([A-G])([#b]?)(\d)', s).groups(); return NOT[n] + {'#': 1, 'b': -1, '': 0}[a] + 12 * (int(o) + 1)
def melodi(s, mulai=0):
    """'A4/4 D5/4 | ...' (angka = seperenambelas). Hasil: (bar, langkah, nada, panjang)."""
    r = []
    for b, isi in enumerate(s.split('|')):
        p = 0
        for t in isi.split():
            n, l = t.split('/'); l = int(l)
            if n != '-': r.append((mulai + b, p, midi(n), l))
            p += l
        assert p == 16, f'bar {b} bukan 16 langkah: {isi}'
    return r
SIFAT = {'': (0, 4, 7), 'm': (0, 3, 7), 'maj7': (0, 4, 7, 11), 'm7': (0, 3, 7, 10), 'sus': (0, 5, 7), '7sus': (0, 5, 7, 10), 'add9': (0, 2, 4, 7), 'm9': (0, 2, 3, 7, 10)}
def akor(s):
    s, _, bas = s.partition('/'); n, a, q = re.fullmatch(r'([A-G])([#b]?)(.*)', s).groups(); d = NOT[n] + {'#': 1, 'b': -1, '': 0}[a]
    return (NOT[bas[0]] + ('#' in bas) if bas else d) % 12, [(d + i) % 12 for i in SIFAT[q]]
def urutan(s, mulai=0):
    """'D | Em7 A' jadi (bar, langkah, panjang, nada bas, nada-nada akor)."""
    r = []
    for b, isi in enumerate(s.split('|')):
        c = isi.split(); l = 16 // len(c); r += [(mulai + b, i * l, l, *akor(x)) for i, x in enumerate(c)]
    return r
def susun(kelas, sebelum, tengah, n=4):
    """Suara akor bergerak ke nada terdekat dari akor sebelumnya, seperti paduan suara."""
    calon = sorted(m for m in range(tengah - 11, tengah + 12) if m % 12 in kelas)
    if not sebelum: sebelum = [tengah - 7 + round(i * 14 / (n - 1)) for i in range(n)]
    r = []
    for s in sebelum: r.append(min((c for c in calon if c not in r), key=lambda c: abs(c - s) + 0.01 * abs(c - tengah)))
    return sorted(r)

# ---- alat musik: f(nada, detik, kuat) -> gelombang mono (n,) atau stereo (2, n) ----
def halus(x): x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)
def saring(y, lo=0, hi=20000, curam=4, melingkar=False):
    n = y.shape[-1]; N = n if melingkar else next(c for e in range(4, 26) for c in (3 << (e - 2), 1 << e) if c >= n)  # panjang yang cepat dihitung
    q = np.maximum(np.fft.rfftfreq(N, 1 / SR), 1); return np.fft.irfft(np.fft.rfft(y, N) / (1 + (lo / q) ** curam) / (1 + (q / hi) ** curam), N)[..., :n]
def bising(n): return A.standard_normal(n)

def piano(m, d, k):  # piano berperedam: dawai agak tidak selaras, nada atas cepat hilang, ketukan palu lembut
    n = int((min(d, 6) + 1.6) * SR); t = np.arange(n) / SR; f = hz(m); y = np.zeros(n); B = 0.00025 * 2 ** ((m - 60) / 14); panjang = 5.2 * 2 ** (-(m - 48) / 17)
    for j in range(1, min(16, int(8000 / f)) + 1):
        fj = f * j * np.sqrt(1 + B * j * j); a = np.exp(-j / (1.5 + 3.4 * k)) * (0.35 + abs(np.sin(np.pi * j / 7.3))) ; h = panjang / (1 + 0.42 * (j - 1))
        for c in (-0.7, 0.8): y += a * np.sin(2 * np.pi * fj * 2 ** (c / 1200) * t + A.random() * 0.4) * (0.72 * np.exp(-t * 3.2 / h) + 0.28 * np.exp(-t / h))
    y *= np.minimum(1, t / 0.006) * np.exp(-np.maximum(0, t - d) * 5.5)
    p = int(0.05 * SR); y[:p] += saring(bising(p), 120, 900) * np.exp(-t[:p] * 90) * 0.5 * k
    return y * k * 0.55
def gesek(m, d, k, a=0.4, r=0.7, suara=7, terang=2600, getar=9):  # kelompok alat gesek: tiap pemain sedikit beda nada dan getarannya
    n = int((d + r) * SR); t = np.arange(n) / SR; f = hz(m); g = np.linspace(0, 1, 2049); tab = np.zeros(2049); potong = terang * (0.55 + 0.75 * k)
    for j in range(1, max(2, int(9000 / f)) + 1):
        q = f * j; badan = 1 + 0.5 * np.exp(-((q - 480) / 190) ** 2) + 0.35 * np.exp(-((q - 1250) / 420) ** 2); tab += np.sin(2 * np.pi * j * g) / j * badan / (1 + (q / potong) ** 2.2)
    o = np.zeros((2, n)); masuk = halus(t / (a + 0.35))
    for i in range(suara):
        c = A.uniform(-7, 7) + getar * masuk * np.sin(2 * np.pi * A.uniform(4.7, 5.9) * t + A.random() * 6.3) + 3 * np.sin(2 * np.pi * A.uniform(0.15, 0.5) * t + A.random() * 6.3)
        x = np.interp((np.cumsum(f * 2 ** (c / 1200)) / SR + A.random()) % 1, g, tab); s = (i / max(1, suara - 1) - 0.5) * 1.3; w = A.uniform(0, 0.05); e = halus((t - w) / a); x *= e
        o[0] += x * np.cos((s + 1) * np.pi / 4); o[1] += x * np.sin((s + 1) * np.pi / 4)
    e = (0.8 + 0.2 * np.sin(np.pi * np.clip(t / d, 0, 1))) * (1 - halus((t - d) / r)); return o * e * k * 0.42 / np.sqrt(suara)
def biola(m, d, k): return gesek(m, d, k, a=0.13, r=0.35, suara=9, terang=3300, getar=13)
def selo(m, d, k): return gesek(m, d, k, a=0.16, r=0.4, suara=4, terang=1700, getar=12)
def koor(m, d, k):  # paduan suara "aa" yang jauh
    y = gesek(m, d, k, a=0.8, r=1.1, suara=8, terang=5200, getar=15); q = np.fft.rfftfreq(y.shape[1], 1 / SR); b = sum(w * np.exp(-((q - c) / l) ** 2) for c, l, w in ((620, 150, 1), (1080, 190, 0.6), (2650, 330, 0.16), (300, 170, 0.45)))
    return np.fft.irfft(np.fft.rfft(y) * b, y.shape[1]) * 1.7
def suling(m, d, k):
    n = int((d + 0.25) * SR); t = np.arange(n) / SR; f = hz(m); v = halus((t - 0.25) / 0.5); ph = 2 * np.pi * np.cumsum(f * 2 ** ((9 * v * np.sin(2 * np.pi * 5 * t) - 18 * np.exp(-t * 26)) / 1200)) / SR
    y = np.sin(ph) + 0.22 * np.sin(2 * ph + 0.4) + 0.09 * np.sin(3 * ph) + 0.03 * np.sin(4 * ph); y *= 1 + 0.1 * v * np.sin(2 * np.pi * 5 * t - 0.8); y += saring(bising(n), f * 0.9, f * 3.5) * 0.09
    return y * halus(t / 0.07) * (1 - halus((t - d) / 0.25)) * k * 0.42
def pukul(ekor, bagian):
    def f(m, d, k):
        t = np.arange(int(ekor * SR)) / SR; h = hz(m); return sum(w * np.sin(2 * np.pi * h * q * t) * np.exp(-t * c) for q, w, c in bagian if h * q < 12000) * np.minimum(1, t / 0.002) * k * 0.4
    return f
lonceng = pukul(2.6, [(1, 1, 1.9), (2.0, 0.16, 3.4), (4.02, 0.2, 6), (6.8, 0.05, 14)])       # selesta, kotak musik
kalimba = pukul(1.5, [(1, 1, 3.2), (2.01, 0.12, 6), (5.4, 0.13, 22), (8.9, 0.05, 45)])
def gitar(m, d, k):  # dawai nilon
    n = int((min(d, 2.5) + 0.5) * SR); t = np.arange(n) / SR; f = hz(m); y = sum(np.sin(np.pi * j * 0.21) / j ** 1.25 * np.sin(2 * np.pi * f * j * (1 + 0.00006 * j * j) * t) * np.exp(-t * (1.3 + 0.75 * j) * 2 ** ((m - 52) / 26)) for j in range(1, min(18, int(7000 / f)) + 1))
    p = int(0.02 * SR); y[:p] += saring(bising(p), 700, 3000) * 0.05; return y * np.minimum(1, t / 0.003) * np.exp(-np.maximum(0, t - d) * 9) * k * 0.62
def bas(m, d, k):
    n = int((d + 0.2) * SR); t = np.arange(n) / SR; p = 2 * np.pi * hz(m) * t; return (np.sin(p) + 0.38 * np.sin(2 * p) * np.exp(-t * 2.4) + 0.14 * np.sin(3 * p) * np.exp(-t * 4)) * np.minimum(1, t / 0.012) * np.exp(-t * 0.75) * (1 - halus((t - d) / 0.2)) * k * 0.6
def dengung(m, d, k):  # bunyi rendah yang bergerak pelan
    n = int((d + 1.5) * SR); t = np.arange(n) / SR; o = np.zeros((2, n))
    for j, w in ((1, 1), (2, 0.55), (3, 0.3), (4, 0.12)):
        for s in (0, 1): o[s] += w * np.sin(2 * np.pi * hz(m) * j * (1 + (s - 0.5) * 0.0022) * t + j) * (0.7 + 0.3 * np.sin(2 * np.pi * t * (0.07 + 0.03 * j) + s * 1.7))
    return o * halus(t / 1.6) * (1 - halus((t - d) / 1.5)) * k * 0.3
def timpani(m, d, k):
    t = np.arange(int(2.4 * SR)) / SR; f = hz(m) * (1 + 0.05 * np.exp(-t * 22)); p = 2 * np.pi * np.cumsum(f) / SR; y = np.sin(p) * np.exp(-t * 2.1) + 0.45 * np.sin(1.5 * p) * np.exp(-t * 3.6) + 0.25 * np.sin(1.98 * p) * np.exp(-t * 5); q = int(0.12 * SR); y[:q] += saring(bising(q), 60, 500) * np.exp(-t[:q] * 40) * 0.8; return y * k * 0.6
def simbal(m, d, k):  # desir yang membesar menuju bagian berikutnya
    n = int((d + 2.2) * SR); t = np.arange(n) / SR; o = np.stack([saring(bising(n), 3200, 11000) for _ in (0, 1)]); return o * np.where(t < d, (t / d) ** 2.6, np.exp(-(t - d) * 1.9)) * k * 0.16
def kocok(m, d, k):
    n = int(0.13 * SR); t = np.arange(n) / SR; return saring(bising(n), 4800, 11000) * np.sin(np.pi * np.minimum(1, t / 0.075)) ** 2 * k * 0.2

class Lagu:
    def __init__(s, tempo, bar=0, detik=0, gema=2.6):
        s.ketuk = 60 / tempo; s.lama = detik or bar * 4 * s.ketuk; s.ulang = not detik; s.n = round(s.lama * SR); s.kering = np.zeros((2, s.n)); s.basah = np.zeros((2, s.n)); s.gema = gema
    def di(s, bar, langkah=0): return (bar * 4 + langkah / 4) * s.ketuk
    def taruh(s, f, det, m, d, k, keras=1, geser=0, gema=0.3, goyang=0.008):
        y = f(m, d, k) * keras; y = np.stack([y * np.cos((geser + 1) * np.pi / 4), y * np.sin((geser + 1) * np.pi / 4)]) if y.ndim == 1 else y * [[min(1, 1 - geser)], [min(1, 1 + geser)]]
        i = max(0, round((det + (A.normal(0, goyang) if goyang else 0)) * SR)); p = 0
        if not s.ulang: y = y[:, :max(0, s.n - i)]
        while p < y.shape[1]:
            q = (i + p) % s.n; l = min(s.n - q, y.shape[1] - p); s.kering[:, q:q + l] += y[:, p:p + l]; s.basah[:, q:q + l] += y[:, p:p + l] * gema; p += l
    def nyanyi(s, f, mel, kuat=0.7, oktaf=0, sambung=1.02, **k):  # frasa menguat ke nada tinggi dan mereda di ujungnya
        tinggi = [m for _, _, m, _ in mel] or [0]; a, b = min(tinggi), max(tinggi)
        for bar, p, m, l in mel: s.taruh(f, s.di(bar, p), m + 12 * oktaf, l / 4 * s.ketuk * sambung, kuat * (0.82 + 0.22 * (m - a) / max(1, b - a) - (0.07 if p % 8 else 0)), **k)
    def lapis(s, f, prog, tengah=60, n=4, kuat=0.5, **k):
        v = None
        for bar, p, l, _, kls in prog:
            v = susun(kls, v, tengah, n)
            for m in v: s.taruh(f, s.di(bar, p), m, l / 4 * s.ketuk, kuat, **k)
    def petik(s, f, prog, pola, tengah=57, kuat=0.5, lama=3, **k):  # pola: urutan nada akor tiap seperdelapan, '.' = diam
        for bar, p, l, bs, kls in prog:
            nada = [36 + (bs - 36) % 12 + 12] + [m for m in range(tengah - 5, tengah + 17) if m % 12 in kls]
            for i in range(l // 2):
                c = pola[(p // 2 + i) % len(pola)]
                if c != '.': s.taruh(f, s.di(bar, p + i * 2), nada[min(int(c), len(nada) - 1)], lama * s.ketuk / 2, kuat * (1 if i % 4 == 0 else 0.76) * A.uniform(0.9, 1.06), **k)
    def alas(s, f, prog, pola=((0, 16),), kuat=0.7, dasar=36, **k):
        for bar, p, l, bs, _ in prog:
            for a, d in pola:
                if a < l: s.taruh(f, s.di(bar, p + a), dasar + (bs - dasar) % 12, min(d, l - a) / 4 * s.ketuk, kuat, **k)
    def jadi(s, target=-16):
        L = int(s.gema * SR); t = np.arange(L) / SR; ir = np.stack([sum(w * saring(bising(L), lo, hi) * np.exp(-t * 6.9 / (s.gema * u)) for lo, hi, u, w in ((90, 500, 1, 1), (500, 2500, 0.85, 1), (2500, 8000, 0.45, 0.7))) for _ in (0, 1)]) * halus(t / 0.03)
        ir /= np.sqrt((ir ** 2).sum(1, keepdims=True)); N = s.n if s.ulang else s.n + L; g = np.fft.irfft(np.fft.rfft(saring(s.basah, 160, 9000, melingkar=s.ulang), N) * np.fft.rfft(ir[:, :N] if L <= N else ir[:, :N], N), N)[:, :s.n]
        y = saring(s.kering + g, 28, 17000, melingkar=s.ulang); y += 0.75 * saring(y, 2300, 14000, 2, s.ulang); y /= np.abs(y).max()  # sedikit lebih terang, supaya jelas di speaker HP
        r = np.sqrt(np.maximum(1e-9, saring((y ** 2).mean(0), 0, 2.5, 2, s.ulang))); y = y * np.minimum(1, (np.percentile(r, 70) / np.maximum(r, 1e-4))) ** 0.35  # kompresi pelan
        if not s.ulang: y *= halus((s.lama - np.arange(s.n) / SR) / 0.6)
        return y, target

# ---- gubahan. Nada dasar D mayor / B minor ----
TEMA = 'A4/4 D5/4 F#5/6 E5/2 | E5/4 D5/4 B4/8 | A4/4 D5/4 F#5/6 A5/2 | G5/4 F#5/4 E5/8 | F#5/4 A5/4 B5/6 A5/2 | A5/4 F#5/4 D5/6 E5/2 | F#5/6 E5/2 D5/4 C#5/4 | D5/12 -/4'
NAIK = 'B5/8 A5/4 F#5/4 | A5/12 F#5/4 | G5/8 F#5/4 D5/4 | E5/12 A4/4 | B5/8 A5/4 F#5/4 | A5/4 D6/8 C#6/4 | B5/6 A5/2 G5/4 E5/4 | F#5/8 E5/8'
TERANG = 'Dadd9 | Gmaj7 | Bm7 | A | Gmaj7 | D/F# | Em7 A7sus | D'
SENDU = 'Bm | Gmaj7 | Bm/A | F#m | Gmaj7 | Bm | Em7 A7sus | Bm'
AKOR_NAIK = 'Gmaj7 | D/F# | Em7 | Asus A | Gmaj7 | Bm7 | Em7 | A7sus A'
TANDINGAN = 'F#3/8 A3/8 | B3/8 D4/8 | D4/8 F#4/8 | E4/8 C#4/8 | D4/8 B3/8 | A3/8 F#3/8 | G3/8 A3/8 | F#3/12 -/4'

def tema():
    s = Lagu(74, bar=36, gema=3.2); buka, a, n, a2, tutup = (urutan('Dadd9 | Bm7 | Gmaj7 | A7sus'), urutan(TERANG, 4), urutan(AKOR_NAIK, 12), urutan(TERANG, 20), urutan('Gmaj7 | D/F# | Em7 | A7sus A | D | Gmaj7 | Dadd9 | A7sus', 28))
    s.petik(piano, buka + a, '01324231', kuat=0.36, gema=0.35, geser=-0.12); s.petik(piano, n + a2, '01234321', kuat=0.42, gema=0.3, geser=-0.15); s.petik(piano, tutup, '01324231', kuat=0.33, gema=0.4, geser=-0.12)
    s.nyanyi(lonceng, melodi('-/8 A5/4 D6/4 | F#6/12 -/4', 2), 0.3, gema=0.6, geser=0.3)
    s.nyanyi(piano, melodi(TEMA, 4), 0.74, sambung=1.5, keras=1.25, gema=0.32, geser=0.06); s.nyanyi(piano, melodi(TEMA, 4), 0.36, oktaf=-1, sambung=1.3, geser=0.02)
    s.lapis(gesek, buka[2:] + a[:4], 60, 3, 0.2, gema=0.5); s.lapis(gesek, a[4:], 60, 4, 0.32, gema=0.5); s.lapis(gesek, n, 60, 4, 0.42, gema=0.45); s.lapis(gesek, a2, 58, 5, 0.42, gema=0.45); s.lapis(gesek, tutup, 60, 4, 0.3, gema=0.5)
    s.alas(selo, a, kuat=0.34, dasar=38, gema=0.3); s.alas(bas, n, ((0, 12), (12, 4)), 0.55, 33); s.alas(bas, a2, ((0, 6), (6, 2), (8, 8)), 0.72, 33); s.alas(selo, n + a2, kuat=0.42, dasar=36, gema=0.3); s.alas(selo, tutup, kuat=0.34, dasar=38, gema=0.3)
    s.nyanyi(selo, melodi(NAIK, 12)[:14], 0.66, oktaf=-1, keras=1.2, geser=0.2, gema=0.35); s.nyanyi(suling, melodi(NAIK, 12), 0.62, keras=1.25, geser=0.25, gema=0.45); s.nyanyi(biola, melodi(NAIK, 12)[8:], 0.62, keras=1.6, geser=-0.2, gema=0.4)
    s.lapis(koor, n[5:], 64, 4, 0.36, gema=0.6); s.lapis(koor, a2, 61, 4, 0.42, gema=0.6)
    s.nyanyi(biola, melodi(TEMA, 20), 0.9, keras=2.3, geser=-0.18, gema=0.38); s.nyanyi(biola, melodi(TEMA, 20), 0.6, oktaf=1, keras=0.85, geser=-0.25, gema=0.45); s.nyanyi(piano, melodi(TEMA, 20), 0.6, sambung=1.4, geser=0.1); s.nyanyi(selo, melodi(TANDINGAN, 20), 0.7, keras=1.1, geser=0.28)
    for b in range(20, 28):
        s.nyanyi(lonceng, melodi('-/8 A6/2 F#6/2 D6/4' if b % 2 else '-/16', b), 0.2, geser=0.45, gema=0.7)
        s.taruh(timpani, s.di(b), [38, 43, 47, 45, 43, 42, 40, 38][b - 20], 1, 0.5 if b % 4 else 0.75, gema=0.4)
        for i in range(8): s.taruh(kocok, s.di(b, i * 2), 60, 1, (0.5, 0.26, 0.36, 0.26)[i % 4], geser=0.35, gema=0.2)
    s.taruh(simbal, s.di(19), 60, 4 * s.ketuk, 0.8, gema=0.4); s.taruh(simbal, s.di(11, 8), 60, 2 * s.ketuk, 0.35, gema=0.4)
    s.nyanyi(suling, melodi('B5/8 A5/8 | A5/12 F#5/4 | G5/8 F#5/8 | E5/16', 28), 0.44, geser=0.2, gema=0.5); s.nyanyi(piano, melodi('A4/4 D5/4 F#5/6 E5/2 | D5/16 | A5/4 F#5/4 D5/8 | E5/16', 32), 0.52, sambung=1.6, keras=1.15, gema=0.4)
    return s

def pembuka():
    """Mengikuti adegan di src/pembuka.js: 0 Bumi, 9.5 tunas, 15.5 lepas landas, 23.5 antariksa, 32 tidur beku (hantaman 37.7), 42.5 terbangun (mata membuka 46.6)."""
    s = Lagu(60, detik=50.5, gema=3.6); k = 1.0
    def frasa(f, mulai, isi, ketuk, kuat, **o):
        t = mulai
        for x in isi.split():
            n, l = x.split('/'); l = float(l) * ketuk
            if n != '-': s.taruh(f, t, midi(n), l * o.get('sambung', 1.5), kuat, **{a: b for a, b in o.items() if a != 'sambung'})
            t += l
    def akord(f, t, d, nada, kuat, **o):
        for x in nada.split(): s.taruh(f, t, midi(x), d, kuat, **o)
    # Bumi: dengung, piano sendirian, akor B minor
    s.taruh(dengung, 0, 35, 9.5, 0.85, gema=0.4); frasa(piano, 1.0, 'A4/1 D5/1 F#5/1.5 E5/.5 E5/1 D5/1 B4/3', 0.92, 0.62, keras=1.3, gema=0.55); akord(piano, 1.0, 4, 'B2 F#3', 0.36, gema=0.5); akord(piano, 4.7, 4.5, 'G2 D3', 0.36, gema=0.5); akord(gesek, 4.6, 5, 'B3 D4 G3', 0.2, gema=0.6)
    # tunas: pertama kali terdengar D mayor
    akord(gesek, 9.6, 3, 'D3 A3 F#4', 0.3, gema=0.6); akord(gesek, 12.6, 3, 'G3 B3 D4', 0.34, gema=0.6); frasa(piano, 9.9, 'A4/1 D5/1 F#5/1.5 A5/.5 G5/1 F#5/1', 0.88, 0.6, keras=1.25, gema=0.5); frasa(lonceng, 10.0, 'D6/2 A6/2 B6/2', 0.88, 0.26, geser=0.3, gema=0.8); s.taruh(simbal, 13.0, 60, 2.6, 0.55, gema=0.4)
    # lepas landas: string mendaki, timpani
    akord(gesek, 15.5, 2.1, 'E3 G3 B3 E4', 0.62, gema=0.4); akord(gesek, 17.5, 2.1, 'F#3 A3 D4 F#4', 0.68, gema=0.4); akord(gesek, 19.5, 2.1, 'G3 B3 D4 G4', 0.76, gema=0.4); akord(gesek, 21.5, 2.2, 'A3 C#4 E4 A4', 0.86, gema=0.4)
    for i, n in enumerate((40, 42, 43, 45)):
        s.taruh(timpani, 15.5 + i * 2, n, 1, 0.55 + i * 0.12, gema=0.4); s.taruh(timpani, 17 + i * 2, n, 1, 0.3 + i * 0.1, gema=0.4); s.taruh(selo, 15.5 + i * 2, n, 2, 0.7, gema=0.3)
        for j in range(8): s.taruh(gesek, 15.5 + i * 2 + j * 0.25, n + (12, 24, 19 if n != 40 else 19, 24)[j % 4], 0.16, 0.4 + i * 0.07, keras=1.2, gema=0.3, geser=0.3)
    frasa(biola, 15.5, 'B4/1 E5/1 F#5/1 A5/1 B5/1.5 A5/.5 C#6/2', 1, 0.8, keras=1.35, gema=0.4, sambung=1.02, geser=-0.2); s.taruh(simbal, 20.6, 60, 2.9, 1, gema=0.4)
    # antariksa: tema penuh di atas B minor
    s.taruh(timpani, 23.5, 35, 1, 0.95, gema=0.6); s.taruh(dengung, 23.5, 35, 8, 0.8, gema=0.4); akord(gesek, 23.5, 2.9, 'B2 F#3 B3 D4 F#4', 0.62, gema=0.55); akord(gesek, 26.4, 2.8, 'G2 D3 G3 B3 F#4', 0.58, gema=0.55); akord(gesek, 29.2, 2.8, 'E3 G3 B3 D4', 0.38, gema=0.6)
    akord(koor, 23.5, 2.9, 'F#4 B4 D5', 0.62, gema=0.7); akord(koor, 26.4, 2.8, 'D4 G4 B4', 0.6, gema=0.7); akord(koor, 29.2, 2.6, 'D4 G4 B4', 0.36, gema=0.7); frasa(biola, 23.5, 'A4/1 D5/1 F#5/1.5 E5/.5 E5/1 D5/1 B4/4', 0.72, 0.84, keras=1.5, gema=0.5, sambung=1.04); frasa(selo, 23.5, 'A3/1 D4/1 F#4/1.5 E4/.5 E4/1 D4/1 B3/4', 0.72, 0.6, gema=0.4, sambung=1.04)
    # tidur beku: kotak musik di ruang dingin, terputus hantaman
    akord(gesek, 32.2, 5.3, 'B4 F#5', 0.16, gema=0.8); frasa(lonceng, 32.6, 'A5/1 D6/1 F#6/1.5 E6/.5 E6/1 D6/1', 0.82, 0.42, gema=0.75, geser=0.15)
    s.taruh(timpani, 37.7, 28, 1, 1, keras=1.4, gema=0.7); s.taruh(dengung, 37.7, 30, 11.4, 0.95, gema=0.4); akord(gesek, 38.0, 4.3, 'B2 C3 F#3', 0.3, gema=0.6)
    for j in range(14): s.taruh(gesek, 38.6 + j * 0.28, 47 + (j % 2), 0.16, 0.32, gema=0.4, geser=-0.3)
    # terbangun: motif tema menggantung, belum selesai
    akord(gesek, 42.6, 4, 'F#5 B5', 0.13, gema=0.8); akord(gesek, 46.5, 3.4, 'G3 D4 A4', 0.3, gema=0.7); frasa(piano, 46.6, 'A4/1 D5/1 F#5/3', 0.72, 0.56, keras=1.3, gema=0.65); return s

def kebun():
    s = Lagu(84, bar=40, gema=1.9); santai = 'Dadd9 | Gmaj7 | Bm7 | A7sus | Gmaj7 | D/F# | Em7 | A7sus A'; p = [urutan(santai if b != 24 else AKOR_NAIK, b) for b in (0, 8, 16, 24, 32)]; semua = sum(p, [])
    s.petik(gitar, semua, '0.23124.', tengah=55, kuat=0.52, lama=2.6, gema=0.22, geser=-0.25); s.alas(bas, p[0][4:] + p[1] + p[2] + p[3] + p[4][:4], ((0, 6), (6, 2), (10, 5)), 0.4, 33, gema=0.08)
    s.nyanyi(kalimba, melodi(TEMA, 8), 0.7, keras=1.2, gema=0.4, geser=0.2)
    s.nyanyi(kalimba, melodi('-/4 D5/2 F#5/2 A5/4 F#5/4 | B5/6 A5/2 F#5/8 | -/4 D5/2 E5/2 F#5/4 D5/4 | E5/16 | -/4 B4/2 D5/2 F#5/4 D5/4 | A5/6 F#5/2 D5/8 | G5/4 F#5/4 E5/4 D5/4 | E5/16', 16), 0.62, gema=0.4, geser=0.2)
    s.nyanyi(suling, melodi(NAIK, 24), 0.42, geser=0.12, gema=0.45); s.nyanyi(kalimba, melodi('A4/4 D5/4 F#5/8 | -/16 | A4/4 D5/4 F#5/6 A5/2 | G5/16 | -/16 | A5/4 F#5/4 D5/8 | -/16 | E5/16', 32), 0.55, gema=0.5, geser=0.2)
    s.lapis(gesek, p[2] + p[3] + p[4], 60, 3, 0.2, gema=0.5); s.lapis(gesek, p[1][4:], 60, 3, 0.15, gema=0.5)
    for b in range(8, 34):
        for i in range(8): s.taruh(kocok, s.di(b, i * 2), 60, 1, (0.42, 0.18, 0.3, 0.2)[i % 4], geser=0.35, gema=0.15)
    return s

def malam():
    s = Lagu(58, bar=24, gema=3.4); p = urutan(SENDU.replace('F#m', 'D/F#')) + urutan('Gmaj7 | D/F# | Em7 | Bm7 | Gmaj7 | D/F# | Em7 | A7sus', 8) + urutan(TERANG, 16)
    s.lapis(gesek, p, 59, 4, 0.3, gema=0.6); s.alas(dengung, p, kuat=0.42, dasar=35, gema=0.3); s.petik(lonceng, p, '..2...4.', tengah=69, kuat=0.17, gema=0.7, geser=-0.35)
    s.nyanyi(lonceng, melodi(TEMA), 0.46, gema=0.6, geser=0.15); s.nyanyi(piano, melodi('B4/16 | A4/12 F#4/4 | G4/8 B4/8 | D5/16 | B4/8 D5/8 | A4/12 F#4/4 | G4/8 F#4/8 | E4/16', 8), 0.42, keras=1.1, sambung=1.4, gema=0.5); s.nyanyi(lonceng, melodi(TEMA, 16), 0.42, gema=0.6, geser=0.15); s.nyanyi(koor, melodi('F#4/16 | F#4/16 | F#4/16 | E4/16 | D4/16 | D4/16 | E4/16 | D4/16', 16), 0.24, gema=0.7)
    return s

LAGU = {'tema': (tema, -16), 'pembuka': (pembuka, -16), 'kebun': (kebun, -19), 'malam': (malam, -21)}
def tulis(id):
    global A
    A = np.random.default_rng(zlib.crc32(id.encode())); f, target = LAGU[id]; s = f(); y, _ = s.jadi()
    if s.ulang: p = int(PINGGIR * SR); y = np.concatenate([y[:, -p:], y, y[:, :p]], 1)
    with tempfile.TemporaryDirectory() as d:
        w = os.path.join(d, 'a.wav')
        def wav(y):
            with wave.open(w, 'wb') as h: h.setnchannels(2); h.setsampwidth(2); h.setframerate(SR); h.writeframes((np.clip(y, -1, 1).T * 32767).astype('<i2').tobytes())
        def ukur(): return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', w, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr)[-1])
        wav(y * 0.8); y = y * 0.8 * 10 ** ((target - ukur()) / 20); y = np.where(np.abs(y) > 0.7, np.sign(y) * (0.7 + 0.24 * np.tanh((np.abs(y) - 0.7) / 0.24)), y); wav(y); keras = ukur()
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-codec:a', 'libmp3lame', '-b:a', '112k', os.path.join(KELUAR, id + '.mp3')], check=True)
    return f'{id}: {s.lama:.4f} detik, {keras} LUFS, puncak {np.abs(y).max():.2f}'
if __name__ == '__main__':
    os.makedirs(KELUAR, exist_ok=True)
    with Pool(4) as p:
        for r in p.imap(tulis, sys.argv[1:] or list(LAGU)): print(r, flush=True)
