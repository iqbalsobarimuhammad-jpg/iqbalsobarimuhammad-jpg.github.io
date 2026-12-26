#!/usr/bin/env python3
"""Membuat semua lagu DuniaKu di musik/*.mp3. Butuh numpy dan ffmpeg.

Semua lagu ditulis sendiri dan bunyinya dihitung dari rumus, jadi tidak ada rekaman orang lain.
Tiap lagu digubah di pita melingkar: ekor nada terakhir jatuh ke awal lagu, jadi diulang tanpa putus.
Pakai: python3 alat/lagu.py [id ...]
"""
import os, re, subprocess, sys, tempfile, wave
from multiprocessing import Pool
import numpy as np

SR = 44100
KELUAR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'musik')
PINGGIR = 0.25  # detik lagu yang diulang di depan dan belakang file; pemutar mengulang bagian tengahnya (lihat src/suara.js)
NOT = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

def midi(s):
    n, a, o = re.fullmatch(r'([A-G])([#b]?)(\d)', s).groups()
    return NOT[n] + {'#': 1, 'b': -1, '': 0}[a] + 12 * (int(o) + 1)
def akor(s):  # nada dasar 0-11 dan tiga nadanya, disusun rapat di sekitar C4
    n, a, m = re.fullmatch(r'([A-G])([#b]?)(m?)', s).groups()
    d = (NOT[n] + {'#': 1, 'b': -1, '': 0}[a]) % 12
    return d, sorted(55 + (d + i - 55) % 12 for i in ((0, 3, 7) if m else (0, 4, 7)))
def bar(s):
    r, p = [], 0
    for t in s.split():
        n, l = t.split('/'); l = int(l)
        if n != '-': r.append((p, midi(n), l))
        p += l
    assert p == 16, f'bar bukan 16 langkah: {s}'
    return r

# ---- alat musik: f(nada midi, lama detik) -> gelombang ----
acak = np.random.default_rng(11)
def selubung(n, d, a, r):
    t = np.arange(n) / SR
    return np.minimum(1, t / a) * np.where(t > d, np.exp(-(t - d) / (r / 4)), 1)
def harmonik(m, d, terang, turun, a=.004, r=.06, ganjil=False, det=0, getar=0, naik=0):
    n = int((d + r) * SR); t = np.arange(n) / SR; f = hz(m) * 2 ** (det / 1200)
    ph = 2 * np.pi * f * t + (getar * np.sin(2 * np.pi * 5.4 * t) * np.clip(t * 4 - .6, 0, 1) if getar else 0)
    kc = 1.5 + terang * np.exp(-t * turun) * (np.clip(t / naik, .15, 1) if naik else 1); y = np.zeros(n)
    for k in range(1, max(2, min(22, int(13000 / f) + 1)), 2 if ganjil else 1): y += np.sin(k * ph + k * .7 * (det != 0)) / k * np.exp(-k / kc)
    return y * selubung(n, d, a, r)
def pukul(m, ekor, bagian):  # benda yang dipukul: tiap bagian (kelipatan, keras, cepat hilang)
    t = np.arange(int(ekor * SR)) / SR; f = hz(m)
    return sum(k * np.sin(2 * np.pi * f * q * t) * np.exp(-t * c) for q, k, c in bagian if f * q < 14000) * np.minimum(1, t / .002)
def bising(d, lo, hi):
    n = int(d * SR); X = np.fft.rfft(acak.standard_normal(n)); q = np.maximum(np.fft.rfftfreq(n, 1 / SR), 1)
    y = np.fft.irfft(X / (1 + (lo / q) ** 6) / (1 + (q / hi) ** 6), n); return y / np.abs(y).max()
def dua(f, *a, geser=7, **k): return (f(*a, det=-geser, **k) + f(*a, det=geser, **k)) * .6
def gitar(m, d):
    y = harmonik(m, d, 14, 1.5, r=.05) + harmonik(m + 7, d, 14, 1.5, r=.05) + .6 * harmonik(m + 12, d, 12, 1.5, r=.05)
    return np.tanh(y * 2.4) * .55
def suling(m, d):
    y = harmonik(m, d, 1.1, 0, a=.035, r=.12, getar=.35); y += bising(len(y) / SR + .001, 1500, 7000)[:len(y)] * .035 * selubung(len(y), d, .03, .1); return y * 1.35
ALAT = {
    'marimba': lambda m, d: pukul(m, .7, [(1, 1, 7), (4, .28, 16), (10, .06, 40)]),
    'lonceng': lambda m, d: pukul(m, 1.3, [(1, .8, 4), (2.76, .3, 7), (5.4, .12, 14)]),
    'panci': lambda m, d: pukul(m, .8, [(1, 1, 6), (2, .5, 8), (3.01, .28, 11), (4.1, .12, 18)]) * (1 + .12 * np.sin(2 * np.pi * 7 * np.arange(int(.8 * SR)) / SR)),
    'harpa': lambda m, d: harmonik(m, .02, 9, 9, a=.002, r=1.5),
    'ukulele': lambda m, d: harmonik(m, .02, 12, 18, a=.002, r=.55),
    'pizi': lambda m, d: harmonik(m, .02, 7, 22, a=.002, r=.3) * 1.3,
    'piano': lambda m, d: harmonik(m, min(d, .5), 9, 7, a=.002, r=.35) * .9,
    'kotak': lambda m, d: harmonik(m, d, 9, 3, ganjil=True, getar=.25, r=.07),
    'gigi': lambda m, d: dua(harmonik, m, d, 13, 2.5, getar=.25, r=.09),
    'terompet': lambda m, d: dua(harmonik, m, d, 9, .8, a=.02, naik=.07, r=.08, geser=4),
    'suling': suling, 'gitar': gitar,
    'tusuk': lambda m, d: dua(harmonik, m, d, 12, 6, r=.08, geser=10),
    'awan': lambda m, d: dua(harmonik, m, d, 3, .1, a=.15, r=.5, geser=9),
    'bas': lambda m, d: harmonik(m, d, 6, 7, r=.05), 'basBulat': lambda m, d: harmonik(m, d, 2.2, 3, a=.006, r=.09) * 1.3, 'basGigi': lambda m, d: harmonik(m, d, 10, 5, r=.04),
}
def tik(d, lo, hi, c, k=1): q = bising(d, lo, hi); return q * np.exp(-np.arange(len(q)) / SR * c) * k
def dentum(f0, f1, c, d, k=1): t = np.arange(int(d * SR)) / SR; return np.tanh(1.8 * np.sin(2 * np.pi * (f1 * t + (f0 - f1) / 32 * (1 - np.exp(-32 * t)))) * np.exp(-t * c)) * k
def tambah(*x): y = np.zeros(max(map(len, x))); [y.__setitem__(slice(0, len(q)), y[:len(q)] + q) for q in x]; return y
DRUM = {
    'K': dentum(170, 48, 10, .3), 'k': dentum(130, 60, 16, .2, .6), 'S': tambah(tik(.2, 1200, 9000, 20, .8), dentum(260, 180, 22, .14, .45)), 's': tik(.1, 1500, 8000, 40, .3),
    'C': tik(.2, 900, 7000, 24, .8), 'h': tik(.05, 7000, 16000, 90, .35), 'H': tik(.2, 6500, 16000, 18, .4), 'x': tik(.09, 4500, 13000, 45, .3), 'r': tambah(tik(.03, 1500, 6000, 150, .5), dentum(900, 800, 60, .05, .4)),
    'T': dentum(210, 110, 9, .3, .7), 't': dentum(290, 160, 12, .22, .6), 'b': dentum(420, 330, 22, .14, .5), 'B': dentum(300, 230, 18, .18, .55), 'P': tik(1.1, 3000, 14000, 4, .5), 'm': tambah(tik(.12, 5000, 14000, 26, .35), tik(.03, 7000, 15000, 80, .3)),
}

# ---- lagu: 16 bar melodi; putaran kedua memakai alat lain supaya tidak cepat bosan ----
B = lambda s: [q.strip() for q in s.strip().split('\n')]
LAGU = {
 'tema': dict(bpm=128, akor='F G Am C F G Am C F G Am C F G F G', lead='gigi', lead2='kotak', iring='tusuk', pola=(0, 3, 6, 10, 12), bas='bas', basPola=((2, 0), (3, 0), (6, 0), (7, 12), (10, 0), (11, 0), (14, 0), (15, 12)), petik='ukulele',
   drum=['K..hK.h.K..hK.hh', '..H...H...H...H.', '....C.......C...'], pompa=.5, melodi=B('''
   C5/3 A4/3 C5/2 D5/3 C5/3 A4/2
   B4/3 G4/3 B4/2 D5/4 E5/2 D5/2
   C5/3 A4/3 C5/2 E5/3 D5/3 C5/2
   E5/3 G5/3 E5/2 D5/2 C5/6
   C5/3 A4/3 C5/2 D5/3 C5/3 A4/2
   B4/3 G4/3 B4/2 D5/4 G5/2 D5/2
   C5/3 A4/3 C5/2 E5/3 A5/3 E5/2
   G5/3 E5/3 G5/2 C6/8
   A5/3 F5/3 A5/2 C6/3 A5/3 F5/2
   B5/3 G5/3 B5/2 D6/4 B5/2 G5/2
   A5/3 E5/3 A5/2 C6/3 B5/3 A5/2
   G5/3 E5/3 C5/2 E5/2 G5/6
   A5/2 C6/2 A5/2 F5/2 C5/4 F5/4
   B5/2 D6/2 B5/2 G5/2 D5/4 G5/4
   C6/3 A5/3 F5/2 A5/4 C6/4
   D6/3 B5/3 G5/2 D5/2 B4/2 G4/4''')),
 'padang': dict(bpm=104, akor='C Am F G C Am F G F G Em Am F G C C', lead='lonceng', lead2='suling', iring='ukulele', pola=(0, 4, 6, 10, 12, 14), bas='basBulat', basPola=((0, 0), (6, 7), (8, 0), (14, 7)), petik=None,
   drum=['k.......k.......', 'x.xxx.xxx.xxx.xx', '....r.......r...'], melodi=B('''
   G4/2 C5/2 E5/4 D5/2 C5/2 E5/4
   C5/2 E5/2 A5/4 G5/2 E5/2 C5/4
   F5/4 E5/2 F5/2 A5/4 F5/4
   D5/4 G5/2 F5/2 D5/8
   G4/2 C5/2 E5/4 D5/2 C5/2 E5/4
   C5/2 E5/2 A5/4 G5/2 E5/2 C5/4
   A5/4 G5/2 F5/2 C5/4 F5/4
   D5/2 E5/2 F5/2 D5/2 G5/8
   A5/6 G5/2 F5/4 A5/4
   G5/6 F5/2 D5/4 G5/4
   E5/4 G5/4 B5/6 G5/2
   A5/8 E5/4 C5/4
   F5/2 G5/2 A5/4 C6/4 A5/4
   G5/2 A5/2 B5/4 D6/4 B5/4
   C6/6 G5/2 E5/4 G5/4
   C5/8 -/8''')),
 'pulau': dict(bpm=110, akor='G C D G G C D G Em C G D Em C D G', lead='panci', lead2='marimba', iring='ukulele', pola=(2, 6, 10, 14), bas='basBulat', basPola=((0, 0), (3, 7), (6, 12), (8, 0), (11, 7), (14, 7)), petik=None,
   drum=['K.....k.K.....k.', 'x.xxx.xxx.xxx.xx', 'b..b..B...b.B.B.', '....r.......r...'], melodi=B('''
   D5/3 G5/3 B5/2 A5/3 G5/5
   E5/3 G5/3 C6/2 B5/3 G5/5
   A5/3 F#5/3 D5/2 E5/2 F#5/2 A5/4
   G5/3 B5/3 G5/2 D5/8
   D5/3 G5/3 B5/2 A5/3 G5/5
   E5/3 G5/3 C6/2 B5/3 G5/5
   D6/3 C6/3 A5/2 F#5/2 G5/2 A5/4
   B5/3 A5/3 G5/10
   E5/2 G5/2 B5/4 E5/2 G5/2 B5/4
   C6/3 B5/3 G5/2 E5/8
   D5/2 G5/2 B5/4 D5/2 G5/2 B5/4
   A5/3 B5/3 A5/2 F#5/8
   E5/2 G5/2 B5/4 D6/4 B5/4
   C6/3 D6/3 C6/2 G5/8
   A5/2 B5/2 C6/2 A5/2 F#5/4 D5/4
   G5/3 D5/3 G5/10''')),
 'angka': dict(bpm=120, akor='D G A D Bm G A A D G A Bm G A D D', lead='terompet', lead2='suling', iring='pizi', pola=(0, 2, 4, 6, 8, 10, 12, 14), bas='basBulat', basPola=((0, 0), (4, 7), (8, 0), (12, 7)), petik=None, awan=True,
   drum=['K.......K.......', '....S..s....S.ss', 'x.x.x.x.x.x.x.x.'], melodi=B('''
   D5/4 F#5/2 G5/2 A5/6 F#5/2
   B5/4 A5/2 G5/2 D5/8
   E5/4 F#5/2 G5/2 A5/4 C#6/4
   D6/6 A5/2 F#5/8
   B5/4 F#5/2 B5/2 D6/6 B5/2
   B5/4 A5/2 G5/2 B5/8
   A5/2 B5/2 C#6/4 E6/4 C#6/4
   A5/10 -/6
   D5/4 F#5/2 G5/2 A5/6 F#5/2
   B5/4 A5/2 G5/2 D5/8
   E5/2 F#5/2 G5/2 A5/2 E5/4 C#6/4
   D6/6 C#6/2 B5/8
   B5/4 D6/4 G5/2 A5/2 B5/4
   C#6/4 A5/4 E5/2 F#5/2 A5/4
   F#5/4 A5/4 D6/8
   D5/2 D5/2 A5/4 D5/4 -/4''')),
 'inggris': dict(bpm=118, ayun=.33, akor='F Dm Bb C F Dm Bb C Bb C Am Dm Gm C F F', lead='piano', lead2='lonceng', iring='piano', pola=(4, 12), bas='basBulat', basPola=((0, 0), (8, 7)), petik=None,
   drum=['K.......K.......', '....C.......C...', 'h.h.h.hhh.h.h.hh'], melodi=B('''
   C5/2 F5/2 A5/2 F5/2 C6/4 A5/4
   D5/2 F5/2 A5/2 F5/2 D6/4 A5/4
   Bb5/2 A5/2 G5/2 F5/2 D5/4 F5/4
   G5/4 E5/4 C5/8
   C5/2 F5/2 A5/2 F5/2 C6/4 A5/4
   D5/2 F5/2 A5/2 F5/2 D6/4 A5/4
   Bb5/2 C6/2 D6/4 Bb5/4 F5/4
   C6/2 Bb5/2 A5/2 G5/2 E5/4 G5/4
   D6/4 Bb5/4 F5/2 G5/2 Bb5/4
   C6/4 G5/4 E5/2 F5/2 G5/4
   A5/2 C6/2 E6/4 C6/4 A5/4
   A5/2 F5/2 D5/4 F5/8
   G5/2 Bb5/2 D6/4 Bb5/4 G5/4
   E5/2 G5/2 C6/4 G5/4 E5/4
   A5/2 C6/2 A5/2 F5/2 C5/2 F5/2 A5/2 G5/2
   F5/4 C5/4 F5/4 -/4''')),
 'menara': dict(bpm=124, akor='Gm Eb F Gm Gm Eb F D Bb F Gm Eb Cm Eb F D', lead='terompet', lead2='gigi', iring='pizi', pola=(0, 3, 6, 8, 11, 14), bas='bas', basPola=((0, 0), (3, 0), (6, 7), (8, 0), (11, 0), (14, 7)), petik='marimba',
   drum=['K..k..K.K..k..K.', '....S.......S.ss', 'h.hhh.hhh.hhh.hh', 'T.......T.....t.'], melodi=B('''
   G4/2 Bb4/2 D5/4 G5/6 D5/2
   Eb5/2 F5/2 G5/4 Bb5/8
   A5/3 G5/3 F5/2 C5/4 F5/4
   G5/6 D5/2 Bb4/4 D5/4
   G4/2 Bb4/2 D5/4 G5/6 A5/2
   Bb5/2 A5/2 G5/4 Eb5/4 G5/4
   F5/2 G5/2 A5/4 C6/6 A5/2
   D6/6 C6/2 A5/4 F#5/4
   D6/4 Bb5/2 F5/2 Bb5/4 D6/4
   C6/4 A5/2 F5/2 A5/4 C6/4
   Bb5/4 G5/2 D5/2 G5/4 Bb5/4
   G5/6 F5/2 Eb5/4 Bb5/4
   C5/2 Eb5/2 G5/4 C6/4 G5/4
   Eb5/2 G5/2 Bb5/4 Eb6/4 Bb5/4
   F5/2 A5/2 C6/4 F6/4 C6/4
   D6/4 A5/4 F#5/4 D5/4''')),
 'parkour': dict(bpm=142, akor='Am F G Em Am F G G Dm F G Am Dm F E E', lead='kotak', lead2='gigi', iring='tusuk', pola=(0, 3, 6, 8, 11, 14), bas='basGigi', basPola=tuple((s, 12 if s % 4 == 2 else 0) for s in range(0, 16, 2)), petik='pizi',
   drum=['K...K...K...K.k.', '....S.......S..s', 'h.Hhh.Hhh.Hhh.Hh'], pompa=.35, melodi=B('''
   A5/3 E5/3 A5/2 B5/2 C6/2 A5/4
   A5/3 F5/3 A5/2 C6/8
   B5/3 G5/3 B5/2 D6/2 C6/2 B5/4
   G5/3 E5/3 G5/2 B5/8
   A5/3 E5/3 A5/2 B5/2 C6/2 A5/4
   A5/3 F5/3 A5/2 C6/4 F6/4
   D6/3 B5/3 G5/2 B5/2 C6/2 D6/4
   B5/3 A5/3 G5/2 D5/8
   F5/2 A5/2 D6/4 A5/2 F5/2 D5/4
   A5/2 C6/2 F6/4 C6/2 A5/2 F5/4
   B5/2 D6/2 G6/4 D6/2 B5/2 G5/4
   E6/8 C6/4 A5/4
   D6/3 C6/3 A5/2 F5/8
   C6/3 A5/3 F5/2 A5/8
   B5/2 G#5/2 E5/2 G#5/2 B5/2 D6/2 B5/2 G#5/2
   E6/4 D6/4 B5/4 G#5/4''')),
 'koin': dict(bpm=106, akor='Dm C Dm Am Dm C G Dm F C G Dm F C Am Dm', lead='suling', lead2='harpa', iring='harpa', pola='urai', bas='basBulat', basPola=((0, 0), (8, 7)), petik=None, awan=True,
   drum=['T.....t.T...t.t.', 'm...m...m...m.m.'], melodi=B('''
   D5/4 E5/2 F5/2 A5/4 F5/4
   G5/4 E5/4 C5/4 E5/4
   F5/4 A5/2 B5/2 D6/4 A5/4
   E5/8 A5/8
   D5/4 E5/2 F5/2 A5/4 F5/4
   G5/4 C6/4 E5/2 F5/2 G5/4
   B5/4 D6/4 B5/2 A5/2 G5/4
   A5/10 -/6
   C6/6 A5/2 F5/4 A5/4
   G5/6 E5/2 C5/4 E5/4
   B5/6 G5/2 D5/4 G5/4
   A5/8 F5/4 D5/4
   C6/4 D6/2 C6/2 A5/4 F5/4
   G5/2 A5/2 G5/2 E5/2 C5/8
   A5/2 B5/2 C6/2 B5/2 A5/2 G5/2 E5/4
   D5/10 -/6''')),
 'balap': dict(bpm=156, akor='Em C G D Em C G D C D Em Em C D B B', lead='gigi', lead2='kotak', iring='gitar', pola=(0, 2, 3, 6, 8, 10, 11, 14), bas='basGigi', basPola=tuple((s, 0) for s in range(0, 16, 2)), petik=None,
   drum=['K..K..K.K..K..K.', '....S.......S..S', 'h.h.h.h.h.h.h.H.'], melodi=B('''
   E5/2 E5/2 G5/2 A5/2 B5/4 G5/4
   G5/2 G5/2 A5/2 G5/2 E5/8
   D5/2 G5/2 B5/2 A5/2 G5/4 B5/4
   A5/6 F#5/2 D5/8
   E5/2 E5/2 G5/2 A5/2 B5/4 G5/4
   G5/2 A5/2 G5/2 B5/2 C6/4 G5/4
   D6/2 B5/2 G5/2 B5/2 D6/4 B5/4
   A5/2 B5/2 A5/2 F#5/2 D5/8
   E6/6 D6/2 C6/4 G5/4
   F#6/6 E6/2 D6/4 A5/4
   G6/4 F#6/2 E6/2 B5/8
   E5/2 G5/2 B5/2 E6/2 B5/2 G5/2 E5/4
   C6/2 B5/2 G5/2 E5/2 C6/4 G5/4
   D6/2 E6/2 D6/2 F#5/2 D6/4 A5/4
   D#6/4 B5/4 F#5/4 B5/4
   B5/2 C#6/2 D#6/2 E6/2 F#6/8''')),
 'kejar': dict(bpm=138, akor='Cm Cm Fm G Cm Ab Fm G Ab Eb Fm Cm Ab Fm G G', lead='pizi', lead2='terompet', iring='pizi', pola=(4, 12), bas='bas', basPola=((0, 0), (4, 7), (8, 0), (10, 3), (12, 7), (14, 6)), petik=None,
   drum=['K.....k.K.....k.', '....r..r....r.r.', 'x...x...x...x.xx', '......b.....B.b.'], melodi=B('''
   C5/2 -/2 Eb5/2 -/2 G5/2 F#5/2 G5/2 -/2
   C6/2 -/2 G5/2 -/2 Eb5/2 D5/2 C5/2 -/2
   F5/2 -/2 Ab5/2 -/2 C6/2 B5/2 C6/2 -/2
   B5/2 -/2 G5/2 -/2 D5/2 F5/2 D5/2 -/2
   C5/2 -/2 Eb5/2 -/2 G5/2 F#5/2 G5/2 -/2
   C6/2 -/2 Ab5/2 -/2 Eb5/2 F5/2 Ab5/2 -/2
   F5/2 G5/2 Ab5/2 C6/2 Ab5/2 F5/2 C5/4
   G5/2 F#5/2 G5/2 B5/2 D6/4 -/4
   Eb6/6 C6/2 Ab5/4 C6/4
   Bb5/6 G5/2 Eb5/4 G5/4
   C6/4 Ab5/2 F5/2 Ab5/4 C6/4
   G5/2 Eb5/2 C5/4 G5/8
   C6/2 Ab5/2 Eb5/2 Ab5/2 C6/4 Eb6/4
   F6/4 Eb6/2 C6/2 Ab5/8
   D6/2 B5/2 G5/2 B5/2 D6/2 F6/2 D6/2 B5/2
   G5/2 -/2 G5/2 -/2 G5/2 A5/2 B5/2 -/2''')),
 'istana': dict(bpm=96, akor='D A Bm G D G A A D A Bm F# G D A D', lead='terompet', lead2='harpa', iring='harpa', pola='urai', bas='basBulat', basPola=((0, 0), (8, 7), (12, 0)), petik=None, awan=True,
   drum=['K.......K.....K.', '....s..s....s.ss', 'P...............'], melodi=B('''
   D5/3 D5/1 F#5/4 A5/6 F#5/2
   E5/3 E5/1 A5/4 C#6/8
   D6/4 C#6/2 B5/2 F#5/4 B5/4
   B5/4 A5/2 G5/2 D5/8
   A5/4 F#5/2 D5/2 A5/4 D6/4
   B5/3 C#6/1 D6/4 B5/4 G5/4
   A5/4 E5/2 A5/2 C#6/4 E6/4
   E6/2 D6/2 C#6/2 B5/2 A5/8
   F#5/3 A5/1 D6/4 F#6/6 D6/2
   E6/3 C#6/1 A5/4 E5/4 A5/4
   B5/4 D6/4 F#6/4 D6/4
   C#6/4 A#5/4 F#5/8
   G5/2 B5/2 D6/4 G6/4 D6/4
   F#6/4 D6/2 A5/2 F#5/4 A5/4
   E5/2 A5/2 C#6/2 E6/2 A5/4 C#6/4
   D6/3 D6/1 D6/4 D6/8''')),
}

def gubah(id):
    L = LAGU[id]; mel = [bar(s) for s in L['melodi']]; ak = [akor(s) for s in L['akor'].split()]; assert len(mel) == len(ak) == 16, id
    urut = [(i, 0) for i in range(16)] + [(i, 1) for i in (range(16) if L['bpm'] >= 115 else range(8, 16))]
    S = 15 / L['bpm']; N = round(len(urut) * 16 * S * SR); bus = {k: np.zeros((N, 2)) for k in ('drum', 'bas', 'iring', 'lead', 'awan')}; simpan = {}; kick = []
    def waktu(b, s): return b * 16 * S + (s + (L.get('ayun', 0) * 2 if s % 4 == 2 else L.get('ayun', 0) if s % 4 in (1, 3) else 0)) * S
    def taruh(k, t, x, g, pan=0):
        i = np.arange(round(t * SR), round(t * SR) + len(x)) % N; p = (pan + 1) * np.pi / 4
        bus[k][i, 0] += x * g * np.cos(p) * 1.414; bus[k][i, 1] += x * g * np.sin(p) * 1.414
    def main(k, alat, t, m, d, g, pan=0):
        q = (alat, m, round(d, 4))
        if q not in simpan: simpan[q] = ALAT[alat](m, d)
        taruh(k, t, simpan[q], g, pan)
    for b, (i, dua_) in enumerate(urut):
        d, tiga = ak[i]; sepi = dua_ and i in range(8, 12); akhirAnak = i % 4 == 3
        # melodi; putaran kedua ganti alat dan ditemani nada tinggi
        for s, m, l in mel[i]:
            a = L['lead2'] if dua_ else L['lead']; keras = 1 if s % 8 == 0 else .88
            main('lead', a, waktu(b, s), m, l * S * .92, keras, -.08)
            if dua_ and not sepi and s % 4 == 0: main('lead', 'lonceng', waktu(b, s), m + (12 if m < 80 else 0), .1, .22, .4)
        # iringan
        lama = {'gitar': 1.5, 'tusuk': 1.7}.get(L['iring'], 2) * S
        if L['pola'] == 'urai':
            for s, n in enumerate([0, 1, 2, 3, 4, 3, 2, 1]): main('iring', L['iring'], waktu(b, s * 2), (tiga + [q + 12 for q in tiga])[n] + 0, lama, .55, .35 * (-1) ** s)
        elif L['iring'] == 'gitar':
            r = 40 + (d - 4) % 12
            for s in L['pola']: main('iring', 'gitar', waktu(b, s), r, lama * (1.6 if s in (3, 11) else .8), .5, -.3); main('iring', 'gitar', waktu(b, s) + .012, r, lama * (1.6 if s in (3, 11) else .8), .5, .3)
        else:
            for s in L['pola']:
                for n, m in enumerate(tiga): main('iring', L['iring'], waktu(b, s) + n * (.012 if L['iring'] == 'ukulele' else 0), m + (12 if L['iring'] == 'pizi' and id == 'angka' and s % 4 == 2 else 0), lama, .34, (n - 1) * .35)
        if L.get('petik') and not sepi:
            for s in range(0, 16, 2): main('iring', L['petik'], waktu(b, s), tiga[[0, 1, 2, 1][s // 2 % 4]] + 12, S, .3, .55 * (-1) ** (s // 2))
        if L.get('awan') or sepi or L.get('petik'):
            for n, m in enumerate(tiga): main('awan', 'awan', waktu(b, 0), m, 15.5 * S, .5, (n - 1) * .5)
        # bas
        r = 33 + (d - 9) % 12
        for n, (s, j) in enumerate(L['basPola']):
            if sepi and s % 8: continue
            lanjut = (L['basPola'] + ((16, 0),))[n + 1][0]; main('bas', L['bas'], waktu(b, s), r + j, (lanjut - s) * S * .85, 1)
        # drum, dengan isian di akhir tiap 8 bar
        for n, p in enumerate(L['drum']):
            assert len(p) == 16, (id, p)
            for s, c in enumerate(p):
                if c == '.' or (sepi and (n > 1 or c in 'KS') and not (n == 0 and s == 0)): continue
                if i % 8 == 7 and s >= 12 and c in 'SCrK': continue
                taruh('drum', waktu(b, s), DRUM[c] * (1 if s % 4 == 0 else .8), 1, {'x': -.3, 'h': .25, 'H': .25, 'b': -.4, 'B': .4, 'm': .3}.get(c, 0))
                if c == 'K': kick.append(waktu(b, s))
        if i % 8 == 7:
            for s, c in ((12, 't'), (13, 't'), (14, 'T'), (15, 'T')): taruh('drum', waktu(b, s), DRUM[c], .9, (s - 13.5) * .2)
        if i in (0, 8) and id not in ('padang', 'koin'): taruh('drum', waktu(b, 0), DRUM['P'], .35, -.2)
    if L.get('pompa'):
        p = np.ones(N); q = 1 - L['pompa'] * np.exp(-np.arange(int(.24 * SR)) / SR * 14)
        for t in kick: i = np.arange(round(t * SR), round(t * SR) + len(q)) % N; p[i] = np.minimum(p[i], q)
        for k in ('iring', 'awan', 'bas'): bus[k] *= p[:, None]
    # tiap kelompok disetel ke keras yang tetap, jadi alat apa pun seimbang
    rms = lambda x: np.sqrt((x ** 2).mean()) + 1e-9
    KERAS = dict(lead=1, iring=.62, bas=.62, awan=.24, drum=.62); KERAS.update({'balap': dict(iring=.8, drum=.75), 'parkour': dict(drum=.72), 'padang': dict(drum=.4), 'koin': dict(drum=.45, awan=.3)}.get(id, {}))
    mix = sum(bus[k] / rms(bus[k]) * v for k, v in KERAS.items() if bus[k].any())
    kirim = bus['lead'] / rms(bus['lead']) + .5 * bus['iring'] / rms(bus['iring']); n = int(1.3 * SR)
    ir = np.stack([bising(1.3, 300, 6000) * np.exp(-np.arange(n) / SR * 5) for _ in (0, 1)], 1); ir /= np.sqrt((ir ** 2).sum(0))
    mix += np.fft.irfft(np.fft.rfft(kirim, axis=0) * np.fft.rfft(ir, N, axis=0), N, axis=0) * .2
    q = np.fft.rfftfreq(N, 1 / SR); mix = np.fft.irfft(np.fft.rfft(mix, axis=0) * (1 / (1 + (38 / np.maximum(q, .1)) ** 4) * (1 + .5 / (1 + (2500 / np.maximum(q, 1)) ** 2)))[:, None], N, axis=0)  # buang gemuruh, tambah sedikit terang
    mix /= rms(mix); mix = np.tanh(mix * .16 / .8) * .8
    e = int(PINGGIR * SR); tulis = np.concatenate([mix[-e:], mix, mix[:e]]); f = os.path.join(KELUAR, id + '.mp3')
    with tempfile.NamedTemporaryFile(suffix='.wav') as w:
        with wave.open(w.name, 'wb') as o: o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR); o.writeframes((np.clip(tulis, -1, 1) * 32767).astype('<i2').tobytes())
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w.name, '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '64k', '-ar', '32000', f], check=True)
        lufs = re.findall(r'I: +(-?[\d.]+) LUFS', subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr)[-1]
    kuat = [(m % 12 in [x % 12 for x in ak[i][1]]) for i in range(16) for s, m, l in mel[i] if s % 8 == 0]
    X = np.abs(np.fft.rfft(mix[:, 0])) ** 2; pita = [round(100 * X[(q >= a) & (q < c)].sum() / X.sum()) for a, c in ((20, 200), (200, 3000), (3000, 16000))]
    return id, N / SR, f"{id:8} {N / SR:6.2f} dtk  {os.path.getsize(f) // 1024} KB  {lufs} LUFS  bas/tengah/tinggi {pita}  nada kuat pas akor {sum(kuat)}/{len(kuat)}  puncak {np.abs(mix).max():.2f}"

if __name__ == '__main__':
    os.makedirs(KELUAR, exist_ok=True)
    with Pool(min(4, os.cpu_count())) as p:
        for id, d, s in p.imap(gubah, sys.argv[1:] or LAGU): print(s, f' panjang: {d:.4f}', flush=True)
