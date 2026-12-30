"""Dua pabrik kimia di Jalan Raya Anyer: petrokimia (tungku perengkahan, menara distilasi, tangki bola, obor, silo pelet) dan klor-alkali (gudang garam, ruang elektrolisis, tangki klorin & soda, silo resin). Nama perusahaan karangan."""
import numpy as np
from gedung import *
from gedung import KERJA, ORANYE, KNG, PTH, MRH, BRU, BIRU, silinder
from pabrik import pipa, garis, aula, KN
from pabrik2 import halaman, lampu_tiang, serakan, mesin, sabuk, lintasan, kardus, silinder_x, balok
BS, PRK, PTI, MRP = (.36, .38, .42), (.72, .74, .76), (.86, .87, .86), (.78, .26, .10)
HJP, KNP, BRP, MR_ = (.16, .46, .26), (.86, .68, .08), (.10, .30, .56), (.66, .12, .08)
SAFETY = ((.75, .10, .06), (.09, .13, .24)); PIM = ((.85, .86, .86), (.08, .09, .14))
def bola(g, x, y, h, r, C, m=8, n=16):
    C = np.array(C)
    for i in range(m):
        a, b = -np.pi / 2 + np.pi * i / m, -np.pi / 2 + np.pi * (i + 1) / m; silinder(g, x, y, h + r * np.sin(a), h + r * np.sin(b), max(r * np.cos(a), .02), C * (.72 + .28 * (i + .5) / m), n, max(r * np.cos(b), .02), False)
def lampu_kecil(g, x, y, z, C=(1., .90, .66), s=.17): g.kotak('d_nyala', x - s, y - s, x + s, y + s, z, z + s * 1.3, C, bawah=True)
def tangki_bola(g, x, y, r, C, nama):
    z = r + 1.6; bola(g, x, y, z, r, C); silinder(g, x, y, z - .25, z + .25, r + .03, BRP, 16, tutup=False)
    for a in np.arange(0, 6.2, np.pi / 4): p = (x + r * .98 * np.cos(a), y + r * .98 * np.sin(a)); pipa(g, [(*p, 0), (*p, z)], .24, PTI, 6)
    for a in np.arange(0, 6.2, np.pi / 4): b = a + np.pi / 4; p, q = [(x + r * .98 * np.cos(v), y + r * .98 * np.sin(v)) for v in (a, b)]; pipa(g, [(*p, .3), (*q, z - 1.5)], .06, PTI, 4)
    g.tabrak([(x + r * np.cos(a), y + r * np.sin(a)) for a in np.arange(0, 6.2, np.pi / 4)], 0, 5); pipa(g, [(x + r + .8, y - 3, 0), (x + r + .8, y + 1, z), (x + .6, y + 1, z + r)], .10, KN, 5); pipa(g, [(x + r + 1.5, y - 3, 0), (x + r + 1.5, y + 1, z), (x + .6, y + 1.6, z + r)], .10, KN, 5); silinder(g, x, y, z + r - .1, z + r + .7, .35, BS, 8); w = 1.7; g.tanda(nama, (x - w, y - r - .02), (x + w, y - r - .02), z + .5, z + 1.5, (.95, .95, .93), MR_, .06, 48)
def kolom(g, x, y, T, r, C, a=0, cincin=5., pita=None):
    """menara distilasi: badan, pelataran berpagar, tangga, pipa puncak"""
    silinder(g, x, y, 0, 2.2, r * 1.18, BS, 14, padat=True); silinder(g, x, y, 2.2, T, r, C, 14, tutup=False); silinder(g, x, y, T, T + r * .6, r, C, 14, r * .25)
    if pita: silinder(g, x, y, T * .8, T * .8 + 1.6, r + .03, pita, 14, tutup=False)
    for k, z in enumerate(np.arange(cincin + 2, T, cincin)):
        q = [(x + (r + 1.05) * np.cos(t), y + (r + 1.05) * np.sin(t)) for t in np.linspace(0, 2 * np.pi, 11)]; silinder(g, x, y, z - .10, z, r + 1.05, BS, 10); [pipa(g, [(*q[i], z + .95), (*q[i + 1], z + .95)], .03, KN, 3) for i in range(10)]; [pipa(g, [(*q[i], z), (*q[i], z + .95)], .025, KN, 3) for i in range(10)]; [lampu_kecil(g, x + (r + 1.05) * np.cos(t), y + (r + 1.05) * np.sin(t), z + 1.7) for t in (.6 + k, 2.7 + k, 4.8 + k)]
    lampu_kecil(g, x, y, T + r * .6 + .1, (1., .12, .06), .24); c, s = np.cos(np.radians(a)), np.sin(np.radians(a)); W = lambda d, e, z: (x + c * d - s * e, y + s * d + c * e, z); pipa(g, [W(0, 0, T + r * .5), W(0, 0, T + r + .7), W(r + .75, 0, T + r + .7), W(r + .75, 0, 5.6)], r * .20 + .08, PRK, 8); [pipa(g, [W(-r - .35, e, 0), W(-r - .35, e, T - 1)], .035, KN, 3) for e in (-.28, .28)]
    for z in np.arange(4, T - 2, 7.): pipa(g, [W(r * .9, .3, z), W(r + .75, .3, z)], .10, PRK, 5)
def rak(g, x0, x1, y, L=5.2, h=6.2, C=((KNP), (PRK), (HJP), (PRK), (MRP), (BRP)), jalan=(), lanjut=True):
    """rak pipa sejajar x; jalan = (a, b) daerah tanpa kaki"""
    X = np.arange(x0, x1 + .1, (x1 - x0) / max(1, round((x1 - x0) / 7)))
    for x in X:
        if any(a < x < b for a, b in jalan): continue
        for s in (-1, 1): g.kotak('polos', x - .16, y + s * L / 2 - .16, x + .16, y + s * L / 2 + .16, 0, h + 2.6, BS, .5, atas=False, padat=True)
    for x in X: [g.kotak('polos', x - .12, y - L / 2 - .3, x + .12, y + L / 2 + .3, z - .28, z, BS, .5, bawah=True) for z in (h, h + 2.6)]
    [lampu_kecil(g, x, y - L / 2 - .34, h + 1.5) for x in X[::1]]
    for i, c in enumerate(C): o = -L / 2 + .55 + i * (L - 1.1) / (len(C) - 1); r = (.24, .15, .19, .28, .13, .20)[i % 6]; pipa(g, [(x0 - .6, y + o, h + r), (x1 + .6, y + o, h + r)], r, c, 7); pipa(g, [(x0 - .6, y + o + .1, h + 2.6 + r), (x1 + .6, y + o + .1, h + 2.6 + r)], (.15, .26, .12, .18, .24, .14)[i % 6], C[(i + 2) % len(C)], 6)
def tungku(g, x, y, no):
    """tungku perengkahan: kotak api tinggi di atas kaki, cerobong, lubang intip menyala"""
    a, b = 5.2, 8.; g.kotak('polos', x - a, y - b, x + a, y + b, 2.6, 13.5, (.58, .60, .60), .5, bawah=True); g.kotak('polos', x - a - .06, y - b - .06, x + a + .06, y + b + .06, 12.2, 13.0, MRP, .5, atas=False); g.kotak('polos', x - 2.6, y - b + 1, x + 2.6, y + b - 1, 13.5, 20., (.66, .68, .68), .5); [g.kotak('polos', x - 2.6 - .3, y + k, x + 2.6 + .3, y + k + .3, 13.5, 20.2, BS, .5) for k in np.arange(-6.5, 6.6, 3.2)]
    for sx in (-1, 0, 1):
        for sy in (-1, 0, 1): g.kotak('polos', x + sx * (a - .4) - .3, y + sy * (b - .4) - .3, x + sx * (a - .4) + .3, y + sy * (b - .4) + .3, 0, 2.7, BS, .5, atas=False)
    g.tabrak([(x - a, y - b), (x + a, y - b), (x + a, y + b), (x - a, y + b)], 0, 4)
    for z in (6., 9.6):
        for s in (-1, 1): g.kotak('polos', x + s * (a + .55) - .55, y - b, x + s * (a + .55) + .55, y + b, z - .1, z, BS, .5, bawah=True); g.rel((x + s * (a + 1.1), y - b, z), (x + s * (a + 1.1), y + b, z), KN, 6); [lampu_kecil(g, x + s * (a + 1.1), y + k, z + 1.7) for k in (-7.6, 0, 7.6)]; [g.kotak('d_nyala', x + s * (a + .02) - .02, y + k - .16, x + s * (a + .02) + .02, y + k + .16, z + 1., z + 1.32, (1, .52, .12)) for k in np.arange(-6.4, 6.5, 1.6)]
    for k in np.arange(-6.8, 6.9, 1.36): [pipa(g, [(x + s * 3.4, y + k, 2.6), (x + s * 3.4, y + k, 1.4), (x + s * 5.9, y + k, 1.4), (x + s * 5.9, y + k, 5.2)], .09, PRK, 5) for s in (-1, 1)]
    for s in (-1, 1): silinder(g, x, y + s * 4., 20., 31., 1.05, PTI, 12, .85); silinder(g, x, y + s * 4., 28., 29.4, .98, MR_, 12, .95, False); g.gerak('uap', (x, y + s * 4, 31), (x, y + s * 4, 31), w=2)
    g.tanda(f'TUNGKU {no}', (x - 2., y - b - .07), (x + 2., y - b - .07), 10.2, 11.6, (.95, .95, .93), BRP, .05, 64)
def penukar(g, x, y, n=3):   # penukar panas mendatar bertumpuk
    for k in range(n): z = 1.3 + k * 1.5; pipa(g, [(x - 2.8, y, z), (x + 2.8, y, z)], .62, PRK, 12); [silinder_x(g, x + s * 2.8, y, z, .62, s, BRP if s > 0 else PRK, 12) for s in (-1, 1)]; [g.kotak('polos', x + s * 1.8 - .14, y - .6, x + s * 1.8 + .14, y + .6, z - 1.3 + (.6 if k else 0), z - .4, BS, .5) for s in (-1, 1)]
    g.tabrak([(x - 3.4, y - .75), (x + 3.4, y - .75), (x + 3.4, y + .75), (x - 3.4, y + .75)], 0, 4)
def pompa(g, x, y, C=BRP):
    g.kotak('polos', x - 1., y - .4, x + 1., y + .4, 0, .3, (.62, .62, .60), .5); pipa(g, [(x - .85, y, .75), (x + .05, y, .75)], .32, C, 10); pipa(g, [(x + .05, y, .75), (x + .4, y, .75)], .10, PRK, 6); pipa(g, [(x + .4, y, .75), (x + .75, y, .75)], .38, C, 10); pipa(g, [(x + .6, y, .9), (x + .6, y, 1.9), (x + .6, y + 1.2, 1.9)], .11, PRK, 6); g.tabrak([(x - 1, y - .45), (x + 1, y - .45), (x + 1, y + .45), (x - 1, y + .45)], 0, 1.4)
def obor(g, x, y, T=62.):
    pipa(g, [(x, y, 0), (x, y, T)], .42, PRK, 9); q = lambda k, z: (x + (3.6 - 2.7 * z / T) * np.cos(k * 2.094), y + (3.6 - 2.7 * z / T) * np.sin(k * 2.094), z); Z = np.linspace(0, T - 3, 11)
    for k in range(3): pipa(g, [q(k, 0), q(k, T - 3)], .13, MR_, 5)
    for i, (z0, z1) in enumerate(zip(Z[:-1], Z[1:])): [(pipa(g, [q(k, z0), q(k + 1, z1)], .06, MR_ if i % 2 else PTI, 4), pipa(g, [q(k, z1), q(k + 1, z1)], .06, MR_ if i % 2 else PTI, 4)) for k in range(3)]
    [lampu_kecil(g, *q(k, z), (1., .12, .06), .22) for k in range(3) for z in (20, 40, T - 3)]
    silinder(g, x, y, T - 1.5, T + .8, .6, (.20, .20, .22), 10, .75); g.gerak('api', (x, y, T + 1.4), (x, y, T + 1.4), w=2.6); g.gerak('asap', (x, y, T + 9), (x, y, T + 9), w=1.6); silinder(g, x + 6, y - 4, 0, 6, 1.6, PTI, 12, padat=True); pipa(g, [(x + 6, y - 4, 4.6), (x, y, 4.6)], .42, PRK, 8); g.tabrak([(x - 3.8, y - 3.6), (x + 4, y - 3.6), (x + 4, y + 3.6), (x - 3.8, y + 3.6)], 0, 5)
def bejana(g, x, y, L, r, C, nama=None):   # tabung mendatar di atas pelana
    z = r + 1.; pipa(g, [(x - L / 2, y, z), (x + L / 2, y, z)], r, C, 16); [silinder_x(g, x + s * L / 2, y, z, r, s, C, 16) for s in (-1, 1)]; [g.kotak('polos', x + s * L * .3 - .25, y - r * .85, x + s * L * .3 + .25, y + r * .85, 0, z - r * .5, (.62, .62, .60), .5) for s in (-1, 1)]; g.tabrak([(x - L / 2 - r * .4, y - r), (x + L / 2 + r * .4, y - r), (x + L / 2 + r * .4, y + r), (x - L / 2 - r * .4, y + r)], 0, z + r)
    if nama: w = min(L * .4, 2.4); g.tanda(nama, (x - w, y - r - .04), (x + w, y - r - .04), z - .4, z + .4, (.95, .95, .93), MR_, .03, 48)
def tangki_besar(g, x, y, r, h, C, nama, pita=BRP):
    silinder(g, x, y, 0, h, r, C, 26, padat=True); silinder(g, x, y, h, h + r * .14, r, np.array(C) * .95, 26, .5); silinder(g, x, y, h * .78, h * .78 + .7, r + .04, pita, 26, tutup=False); n = 14; q = lambda i: (x + (r + .7) * np.cos(-2.3 + i * .16), y + (r + .7) * np.sin(-2.3 + i * .16), h * i / n); pipa(g, [q(i) for i in range(n + 1)], .10, KN, 4); pipa(g, [(*q(i)[:2], q(i)[2] + 1.) for i in range(n + 1)], .035, KN, 4); w = min(2.6, r * .55); g.tanda(nama, (x - w, y - r - .05), (x + w, y - r - .05), h * .5, h * .5 + 1.2, (.95, .95, .93), pita, .10, 64)
def bak_tangki(g, x0, y0, x1, y1): [g.kotak('polos', *z, 0, .85, (.62, .61, .58), .5, padat=True) for z in ((x0, y0, x1, y0 + .3), (x0, y1 - .3, x1, y1), (x0, y0, x0 + .3, y1), (x1 - .3, y0, x1, y1))]
def karung(g, x, y, h, C=(.90, .90, .88), n=5, pita=BRP):   # palet karung resin
    g.kotak('d_kayu', x - .62, y - .55, x + .62, y + .55, h, h + .14, (.66, .48, .30))
    for k in range(n): d = .02 * (k % 2); [g.kotak('d_polos', x + a - .29, y + b - .25 + d, x + a + .29, y + b + .25 + d, h + .14 + k * .17, h + .14 + k * .17 + .155, np.array(C) * (.94 + .06 * ((k + i) % 2))) for i, (a, b) in enumerate(((-.31, -.27), (.31, -.27), (-.31, .27), (.31, .27)))]; [g.tegak('d_polos', (x + a - .16, y - .525), (x + a + .16, y - .525), h + .18 + k * .17, h + .26 + k * .17, pita) for a in (-.31, .31)]
def ruang_kendali(g, x0, y0, x1, y1, S, warna, judul):
    """ruang kendali berlantai keramik dengan meja layar dan layar dinding"""
    lw = ('d_polos', (.80, .82, .84)); T = 3.6; lu = ('polos', (.88, .88, .86))
    with g.di('luar'): g.dinding((x0, y0), (x1, y0), 0, T, [(1., 3.2, 0, 2.4, 'lubang'), (5, x1 - x0 - 1.5, 1., 2.4, 'jendela')], lu, None, .2); [g.dinding(p, q, 0, T, (), lu, None, .2) for p, q in (((x1, y0), (x1, y1)), ((x1, y1), (x0, y1)), ((x0, y1), (x0, y0)))]; g.kotak('polos', x0 - .4, y0 - .4, x1 + .4, y1 + .4, T, T + .35, warna, .5, bawah=True); g.kotak('polos', x0 + 2, y1 - 3, x0 + 5, y1 - 1, T + .35, T + 1.5, PRK, .5); g.tanda(judul, (x0 + 4.4, y0 - .1), (x1 - 1, y0 - .1), 2.65, 3.35, warna, (1, 1, 1), .06, 64)
    with g.di(S):
        g.lantai(x0, y0, x1, y1, .1, 'd_ubin2', (.82, .83, .82)); g.dinding((x0, y0), (x1, y0), 0, T, [(1., 3.2, 0, 2.4, 'lubang'), (5, x1 - x0 - 1.5, 1., 2.4, 'jendela')], None, lw, .2, tabrak=False); [g.dinding(p, q, 0, T, (), None, lw, .2, tabrak=False) for p, q in (((x1, y0), (x1, y1)), ((x1, y1), (x0, y1)), ((x0, y1), (x0, y0)))]; g.langit(x0, y0, x1, y1, T - .05, 'd_plafon', (.92, .92, .92)); w = x1 - x0; ym = (y0 + y1) / 2
        n = int(w / 3.2); [g.lampu_plafon(x0 + (i + .5) * w / n, y, T - .06, 1.6, .5) for i in range(n) for y in (ym - 2, ym + 2)]
        for i in range(n - 1): a = x0 + 2.6 + i * 3.1; g.layar((a, y1 - .16), (a + 2.8, y1 - .16), 1.5, 2.95, ((.05, .26, .36), (.06, .30, .20), (.30, .20, .06))[i % 3]); [g.tegak('d_nyala', (a + 2.15 - k * .5, y1 - .19), (a + 2.5 - k * .5, y1 - .19), 1.8, 1.9 + (k * 7 + i * 3) % 6 * .14, ((.2, .95, .45), (1., .75, .15), (.35, .75, 1.))[(i + k) % 3]) for k in range(5)]
        for i in range(n - 1):
            a = x0 + 4.1 + i * 3.1; g.meja(a, ym + .6, 2.7, .85, .1, .75, (.52, .56, .60), panel=True); [g.layar((a + z - .42, ym + .72), (a + z + .42, ym + .72), .98, 1.46, ((.06, .30, .24), (.08, .22, .40))[(i + int(z > 0)) % 2]) for z in (-.65, .65)]; g.kursi(a, ym - .35, .1, 90, HTM)
    for i in range(int((x1 - x0) / 3.2) - 1): a = x0 + 4.1 + i * 3.1; (g.orang(a, ym - .32, .1, 90, ('pria1', 'wanita2', 'pria2', 'bapak')[i % 4], 'Sitting_Idle', *KERJA) if i % 3 != 2 else None)
    g.orang(x0 + 6, ym - 2.4, .1, 80, 'bapak', 'Pinggang', *PIM, helm=PTH); g.lampu((x0 + x1) / 2, ym, 3., (.95, .97, 1.), 8., .9)
def menara_dingin(g, x, y, n=3, C=(.62, .56, .46)):
    for i in range(n): a = x + i * 8.; g.kotak('polos', a - 3.9, y - 4, a + 3.9, y + 4, 0, 1.2, (.6, .6, .58), .5, padat=True); g.kotak('seng', a - 3.8, y - 3.9, a + 3.8, y + 3.9, 1.8, 8.2, C, .4); g.kotak('polos', a - 3.6, y - 3.7, a + 3.6, y + 3.7, 1.2, 1.8, (.08, .10, .12), .5, atas=False); silinder(g, a, y, 8.2, 10.4, 2.9, PTI, 16, 3.1, False); silinder(g, a, y, 8.2, 8.9, 2.85, (.12, .13, .14), 16); g.gerak('asap', (a, y, 10.6), (a, y, 10.6), w=1.9, putih=1)
def petugas(g, L):
    for x, y, h, a, j, m, b, hl in L: g.orang(x, y, h, a, j, m, *b, helm=hl)
# -------------------------------------------------------------------- petrokimia
def etilena(g):
    W, D = 190, 180; TS = (.04, .32, .46); halaman(g, W, D, -62, 12, [(-68, -89.8, -56, 84), (-56, -46, 88, -36), (-56, 26, 88, 36), (76, -36, 86, 26)]); pagar_keliling(g, W, D, -62., 12., 'PT ETILENA NUSA KARANG', TS, C=(.84, .84, .82), besi=(.10, .26, .34), sub='UTAMAKAN KESELAMATAN', T=2.4); tiang_bendera(g, -34., -80)
    with g.geser(-46, -76): blok(g, 7, 3, ['admin', 'k3', 'rapat', 'hrd', 'uks', 'kantin', 'loker', 'komputer', 'admin', 'rapat', 'komputer', 'admin', 'rapat', 'komputer', 'direksi', 'rapat', 'komputer', 'admin', 'rapat', 'komputer', 'admin'], 'kuliah', (.90, .91, .91), TS, atap=(.54, .62, .68), d=7.6)
    # gudang resin: kantong pelet plastik
    x0, x1, y0, y1, H = 20., 72., -82., -54., 11.; S = 'dalam_g'; aula(g, x0, y0, x1, y1, H, 2.6, {'b': [(6, 13, 5.2), (30, 37, 5.2)], 't': [(10, 14, 3.4)]}, S, (.80, .83, .84), TS, (.50, .52, .53), nama='PENGANTONGAN PELET')
    with g.di('luar'): g.tanda('GUDANG RESIN', (56, y1 + .3), (38, y1 + .3), 6.4, 8.6, (.94, .94, .92), TS, .12, 96)
    with g.di(S):
        for i, y in enumerate((-76.4, -68.4)):
            silinder(g, 27, y, 4.4, 7.2, 1.5, PRK, 14); silinder(g, 27, y, 3., 4.4, .3, PRK, 14, 1.5, False); [g.kotak('d_polos', 27 + a * 1.5 - .1, y + b * 1.5 - .1, 27 + a * 1.5 + .1, y + b * 1.5 + .1, .1, 5, BS, atas=False) for a in (-1, 1) for b in (-1, 1)]; mesin(g, 25.6, y - .9, 28.4, y + .9, 2.7, TS, f'KANTONG {i + 1}'); sabuk(g, 28.6, 44, y, .7, .8); g.gerak('barang', (28.8, y, .93), (43.8, y, .93), u=(.75, .20, .5), c=(.92, .92, .90), n=9, t=27); mesin(g, 44.2, y - 1.2, 47.4, y + 1.2, 2.9, (.86, .56, .06), 'SUSUN')
            pipa(g, [(27, y, 7.2), (27, y, 10.4)], .22, PRK, 8)
        for i in range(6):
            for j in range(3): karung(g, 53 + i * 2.3, -79.6 + j * 2.0, .1, n=6 - (i + j) % 3, pita=(BRP, HJP, MR_)[j]); g.tabrak([(52.3 + i * 2.3, -80.3 + j * 2.), (53.7 + i * 2.3, -80.3 + j * 2.), (53.7 + i * 2.3, -78.9 + j * 2.), (52.3 + i * 2.3, -78.9 + j * 2.)], 0, 1.7)
        lintasan(g, 21, -64.2, 71.4, -61.8); serakan(g, [('drum', 21.4, -80.6), ('troli', 34, -73), ('bak', 49.6, -67), ('kabel', 70.6, -57)])
    g.kendara(60, -70.6, 180, 'forklift'); g.kendara(51, -58, 90, 'forklift')
    # ruang kendali
    ruang_kendali(g, -50, -33.5, -28, -22, 'dalam_k', TS, 'RUANG KENDALI UTAMA')
    with g.di('luar'):
        # tungku, menara, rak pipa
        for i, x in enumerate((-36., -19., -2.)): tungku(g, x, 9, i + 1)
        rak(g, -52, 74, -5.5, jalan=()); rak(g, -40, 74, 22.2)
        [pipa(g, [(x, 1, 5.2), (x, -3.4, 5.2), (x, -3.4, 6.2)], .30, MRP, 8) for x in (-36, -19, -2)]; [pipa(g, [(x, 17, 9.), (x, 20.6, 9.), (x, 20.6, 8.8)], .30, PRK, 8) for x in (-36, -19, -2)]
        kolom(g, 16, 11, 46., 2.3, PRK, -90, 6.5, TS); kolom(g, 26, 7, 58., 1.7, PTI, -90, 7.5, MR_); kolom(g, 36, 11, 38., 2.6, PRK, -90, 6., TS); kolom(g, 46, 6.6, 50., 1.5, PRK, -90, 7., MR_); kolom(g, 56, 11, 31., 2.1, PTI, -90, 6., TS)
        for i, x in enumerate((17, 28, 39, 50)): penukar(g, x, -14 if i % 2 else -13, 3 if i % 2 else 2)
        [pompa(g, x, y, c) for x, y, c in ((12, -1.4, BRP), (20, -1.4, HJP), (31, -.4, BRP), (41, -.6, MRP), (51, -1., BRP), (61, 2, HJP), (64, 6, BRP), (12, 17.6, BRP), (24, 17.6, MRP), (41, 17.6, BRP), (50, 17.6, HJP))]
        bejana(g, 66, 14, 9., 1.5, PTI, 'PROPILENA'); bejana(g, 66, -14.5, 11., 1.7, PTI, 'ETANA'); [bejana(g, x, -28.5, 8.5, 1.4, PRK) for x in (-12, 0)]
        # tangki bola, tangki besar, obor
        for x, y, n in ((-40, 52, 'ETILENA'), (-20, 52, 'ETILENA'), (0, 52, 'BUTADIENA')): tangki_bola(g, x, y, 7.2, PTI, n)
        tangki_besar(g, 30, 60, 11.5, 13., PTI, 'NAFTA 01', TS); tangki_besar(g, 57, 60, 11.5, 13., PTI, 'NAFTA 02', TS); bak_tangki(g, 16, 46, 71, 74); obor(g, 80, 78)
        for x in (18, 25, 32, 39): silinder(g, x, -24, 5, 20, 3., (.84, .86, .87), 16, tutup=False); silinder(g, x, -24, 20, 21.6, 3., PTI, 16, .5); silinder(g, x, -24, 2.2, 5, .5, PRK, 16, 3., False); [g.kotak('polos', x + a * 2.5 - .16, -24 + b * 2.5 - .16, x + a * 2.5 + .16, -24 + b * 2.5 + .16, 0, 6, BS, .5, atas=False) for a in (-1, 1) for b in (-1, 1)]; g.tanda('PE', (x - 1, -27.05), (x + 1, -27.05), 14, 16, PTI, TS, .02, 48)
        g.kotak('polos', 14.6, -25, 42.4, -23, 21.6, 23., BS, .5, bawah=True); [lampu_kecil(g, x, -25.1, z) for x in np.arange(15, 42.5, 4.5) for z in (24.1,)]; [g.rel(p, q, KN) for p, q in (((14.6, -25, 23.), (42.4, -25, 23.)), ((14.6, -23, 23.), (42.4, -23, 23.)))]; g.tabrak([(14.6, -27), (42.4, -27), (42.4, -21), (14.6, -21)], 0, 6); pipa(g, [(18, -24, 2.4), (18, -30, 2.4), (18, -30, 7), (18, -48, 7), (27, -54.4, 9.5)], .18, PRK, 7)
        g.tanda('DILARANG MEROKOK - AREA MUDAH TERBAKAR', (-55.7, 12.), (-55.7, 0.) if 0 else (-55.7, 24.), 1.1, 2.3, MR_, (1, 1, 1), .05, 64) if 0 else None
        for x, y, t, c in ((-54, -20, 'WAJIB HELM\nDAN SEPATU KESELAMATAN', BRP), (-54, 24.5, 'DILARANG MEROKOK\nAREA MUDAH TERBAKAR', MR_), (74.8, -34, 'TITIK KUMPUL', HJP)): [pipa(g, [(x, y + s * 1.5, 0), (x, y + s * 1.5, 2.6)], .05, BS, 5) for s in (-1, 1)]; g.tanda(t, (x - .04, y + 1.8), (x - .04, y - 1.8), 1.3, 2.6, c, (1, 1, 1), .04, 96, dua=True)
        for x in (-48, -8, 70): silinder(g, x, 38.4, 0, .9, .12, MR_, 8); silinder(g, x, 38.4, .9, 1.05, .2, MR_, 8); [pipa(g, [(x - .28, 38.4, .7), (x + .28, 38.4, .7)], .07, MR_, 6)]
    menara_dingin(g, -44, 76, 4)
    for x in (-26, -9): g.gerak('uap', (x, -1, 3), (x, -1, 3), w=2)
    lampu_tiang(g, [(-54, -48), (-54, -8), (-54, 40), (0, -47.4), (44, -47.4), (72, -48), (-8, 39.2), (40, 39.4), (74, 8)]); [g.kendara(-90 + i * 3.1, -82, 90, j) for i, j in enumerate(('mpv', 'sedan', 'hatch', 'pikap', 'mpv'))]; [g.kendara(-90 + i * 1.1, -70, 90, ('matic', 'bebek', 'sport')[i % 3]) for i in range(15)]; g.kendara(-88, -52, 90, 'bus'); g.kendara(30, -41, 0, 'tronton'); g.kendara(10, 31, 0, 'truk'); g.kendara(-72, 10, 90, 'pikap')
    petugas(g, [(-66, -84, .03, 80, 'bapak', 'Diam', ((.05, .07, .14), (.04, .05, .09)), None), (-52, -44, .03, 200, 'pria1', 'Ngobrol', KERJA, KNG), (-53, -44.6, .03, 30, 'bapak', 'Ngobrol', PIM, PTH), (-10, -9.6, .03, 90, 'pria2', 'Pinggang', KERJA, KNG), (22, 1, .03, 90, 'pria1', 'Kerja', ORANYE, KNG), (23.6, 1.6, .03, 200, 'bapak', 'Hp', SAFETY, MRH), (44, -9.6, .03, 0, 'pria2', 'Kerja', KERJA, KNG), (61, 0, .03, 90, 'pria1', 'Kerja', KERJA, KNG), (-30, 40, .03, 90, 'pria2', 'Telepon', SAFETY, MRH), (24, 41, .03, 90, 'bapak', 'Pinggang', PIM, PTH), (34, -74.2, .1, 90, 'pria1', 'Kerja', KERJA, KNG), (40, -66.6, .1, -90, 'wanita2', 'Kerja', KERJA, KNG), (49.4, -76, .1, 180, 'pria2', 'Diam', ORANYE, KNG), (46, -60, .1, 200, 'bapak', 'Ngobrol', PIM, PTH), (45, -60.4, .1, 20, 'wanita2', 'Ngobrol', SAFETY, MRH), (76, -31, .03, 90, 'pria2', 'Diam', SAFETY, MRH)])
    g.titik('masuk', -62, -80, .03); g.titik('proses', -10, -41, .03, 60); g.titik('kendali', -45, -30.6, .1, 45); g.titik('gudang', 48.5, -57.5, .1, 230); g.titik('bola', -26, 38, .03, 90)
    [g.ruangan(*z) for z in (('ruang kendali', -36, -31, .1), ('gudang resin', 46, -72.4, .1), ('kaki tungku', -10.5, 6, .03), ('depan tangki bola', -10, 42, .03), ('halaman belakang', 6, 78, .03))]
# -------------------------------------------------------------------- klor-alkali
def elektroliser(g, x, y, L, no):
    """deret sel membran: pelat-pelat rapat di antara dua kepala tekan, selang bening, batang tembaga"""
    n = int(L / .16); g.kotak('d_polos', x - .6, y - .9, x + L + .6, y + .9, .1, .7, (.30, .34, .38)); [g.kotak('d_polos', x + s, y - .85, x + s + .4, y + .85, .7, 2.6, (.12, .34, .50)) for s in (-.45, L + .05)]
    for i in range(n): g.kotak('d_polos', x + i * .16 + .01, y - .74, x + i * .16 + .13, y + .74, .75, 2.4, ((.84, .85, .84), (.30, .36, .42), (.72, .74, .74))[i % 3])
    for s in (-1, 1):
        pipa(g, [(x, y + s * .95, .95), (x + L, y + s * .95, .95)], .10, PTI, 7); pipa(g, [(x, y + s * .95, 2.75), (x + L, y + s * .95, 2.75)], .13, (HJP, KNP)[s > 0], 7); [pipa(g, [(x + a, y + s * .74, 2.3), (x + a, y + s * .95, 2.62)], .025, (.86, .92, .90), 4) for a in np.arange(.1, L, .48)]; [pipa(g, [(x + a, y + s * .74, .85), (x + a, y + s * .95, .95)], .025, (.86, .92, .90), 4) for a in np.arange(.1, L, .48)]
    for e in (x - .7, x + L + .7): g.kotak('d_polos', e - .06, y - .5, e + .06, y + .5, .9, 1.25, (.72, .36, .16)); pipa(g, [(e, y, 1.1), (e, y, .1)], .09, (.72, .36, .16), 6)
    g.bayang(x - .8, y - 1.1, x + L + .8, y + 1.1, .1, .4); g.tabrak([(x - .85, y - 1.1), (x + L + .85, y - 1.1), (x + L + .85, y + 1.1), (x - .85, y + 1.1)], 0, 3); g.tanda(f'SEL {no}', (x + L * .5 - .6, y - .92), (x + L * .5 + .6, y - .92), .22, .6, (.95, .95, .93), BRP, .02, 40)
def garam(g, x, y, r, T, R):   # gunungan garam kasar
    Z = [(0, 1.), (.3, .80), (.6, .52), (.85, .24), (1., .06)]; n = 22; J = R.uniform(.92, 1.08, (len(Z), n)); P = lambda i, j: (x + r * Z[i][1] * J[i, j % n] * np.cos(j * 2 * np.pi / n), y + r * .72 * Z[i][1] * J[i, j % n] * np.sin(j * 2 * np.pi / n), .1 + T * Z[i][0])
    for i in range(len(Z) - 1):
        for j in range(n): g.q('d_polos', [P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j)], C=np.array((.93, .94, .95)) * R.uniform(.90, 1.02) * (1 if np.cos(j * .28 - 2) > -.2 else .88))
    [g.q('d_polos', [P(len(Z) - 1, j), P(len(Z) - 1, j + 1), (x, y, .1 + T * 1.02), (x, y, .1 + T * 1.02)], C=(.95, .96, .97)) for j in range(n)]; g.tabrak([(x + r * .96 * np.cos(a), y + r * .70 * np.sin(a)) for a in np.arange(0, 6.2, np.pi / 6)], 0, 2)
def klorin(g):
    W, D = 160, 140; HJ_ = (.10, .40, .20); R = np.random.default_rng(8); halaman(g, W, D, 50, 11, [(44, -69.8, 56, 64), (-74, -40, 44, -31), (-74, 36, 44, 44), (-78, -31, -69, 36)]); pagar_keliling(g, W, D, 50., 11., 'PT SODA KLORIN SELAT', HJ_, C=(.86, .87, .84), besi=(.12, .30, .18), sub='SELAMAT SAMPAI RUMAH', T=2.4); tiang_bendera(g, 34., -60)
    with g.geser(-10, -56): blok(g, 5, 2, ['admin', 'k3', 'rapat', 'uks', 'kantin', 'komputer', 'admin', 'direksi', 'rapat', 'komputer'], 'kuliah', (.90, .91, .88), HJ_, atap=(.52, .64, .56), d=7.4)
    # ruang elektrolisis
    x0, x1, y0, y1, H = -12., 38., -22., 14., 12.; S = 'dalam_e'; aula(g, x0, y0, x1, y1, H, 2.8, {'d': [(6, 11, 5), (38, 43, 5)], 'k': [(14, 19, 4.6)]}, S, (.82, .85, .84), HJ_, (.30, .46, .44), nama='RUANG SEL MEMBRAN')
    with g.di('luar'): g.tanda('RUANG ELEKTROLISIS', (2, y0 - .3), (22, y0 - .3), 6.6, 9.2, (.94, .94, .92), HJ_, .12, 96)
    with g.di(S):
        for i, y in enumerate((-12.5, -6.5, -.5, 5.5)): elektroliser(g, -7.5, y, 17., i * 2 + 1); elektroliser(g, 15.5, y, 17., i * 2 + 2)
        lintasan(g, 11., -21.4, 13.6, 13.4); lintasan(g, x0 + .4, -18.4, x1 - .4, -16.); [pipa(g, [(x0 + 1, y, 6.6), (x1 - 1, y, 6.6)], .24, c, 8) for y, c in ((-9.5, HJP), (-9., KNP), (2.5, HJP), (3., KNP))]; [pipa(g, [(a, y + .95, 2.75), (a, y + 2.7, 3.4), (a, -9.3 if y < -3 else 2.8, 6.5)], .11, KNP, 6) for a in (-5, 30) for y in (-12.5, -.5)]
        [mesin(g, x, 10.2, x + 5.2, 12.8, 2.6, (.60, .64, .66), n) for x, n in ((-10, 'PENYEARAH 1'), (-3.4, 'PENYEARAH 2'), (16, 'PANEL'), (28.6, 'PENYEARAH 3'))]; serakan(g, [('drum', 36.6, -20.6), ('troli', 13.8, 9), ('drum', -10.8, -20.8)])
        for x, y, t in ((14.6, -21.6, 'WAJIB MASKER\nGAS KLORIN'),): g.tanda(t, (x + 3.2, y + .0), (x, y + .0), 2.2, 3.6, KNP, (.08, .08, .08), .03, 96)
    # gudang garam
    a0, a1, b0, b1 = -64., -22., -24., 12.; G_ = 'dalam_s'; aula(g, a0, b0, a1, b1, 13., 3., {'d': [(6, 15, 7.5), (26, 35, 7.5)], 'k': [(22, 28, 5)]}, G_, (.74, .78, .80), HJ_, (.62, .62, .60), nama='GUDANG GARAM')
    with g.di('luar'): g.tanda('GUDANG GARAM', (-50, b0 - .3), (-38, b0 - .3), 8.6, 10.4, (.94, .94, .92), HJ_, .12, 96)
    with g.di(G_): garam(g, -50, 1, 11.5, 7.2, R); garam(g, -33.5, 3.5, 7.4, 4.8, R); [g.kotak('d_polos', a0 + .4, y, a0 + 1.2, y + 1.5, .1, 1.1, (.62, .62, .6)) for y in np.arange(-6, 11, 1.6)]; g.kotak('d_polos', -39.4, -14.6, -36.6, -11.8, .1, 2.4, KNP, padat=True); silinder(g, -38, -13.2, 2.4, 3.6, .7, KNP, 12, 1.5, False); sabuk(g, -36.6, -23., -13.2, .8, 1.); g.gerak('barang', (-36.4, -13.2, 1.1), (-23.2, -13.2, 1.1), u=(.9, .16, .55), c=(.94, .95, .96), n=14, t=16)
    g.kendara(-56, -17, 20, 'truk'); g.kendara(-42.6, -9.6, 100, 'forklift')
    with g.di('luar'):
        pipa(g, [(-23.2, -13.2, 1.4), (-17, -13.2, 6.), (-17, 18, 6.)], .28, PRK, 8)
        # larutan garam, soda, klorin
        for i, (x, y, r, h, n, p) in enumerate(((-58, 25, 6., 9., 'AIR GARAM', BRP), (-43, 25, 6., 9., 'AIR GARAM', BRP), (-28.6, 25, 5., 8., 'SODA 32%', HJ_), (-16, 25, 5., 8., 'SODA 48%', HJ_))): tangki_besar(g, x, y, r, h, PTI, n, p)
        bak_tangki(g, -66, 17.4, -9.6, 32.8); rak(g, -8, 40, 21., 4.6, 5.6)
        for x in (0, 11, 22): bejana(g, x, 29, 8.4, 1.5, (.90, .86, .62), 'KLORIN CAIR')
        kolom(g, 32, 28.5, 24., 1.5, PTI, 180, 6., HJ_); kolom(g, 38.4, 29, 18., 1.1, PRK, 180, 6., KNP); [pompa(g, x, 24.4, c) for x, c in ((-3, HJP), (6, BRP), (16.5, HJP), (26, MRP))]
        for x, y in ((40.8, -10), (40.8, 33)): pipa(g, [(x, y, 0), (x, y, 2.3), (x, y - .5, 2.3)], .05, HJP, 6); silinder(g, x, y - .5, 2.1, 2.25, .22, HJP, 10, .08); silinder(g, x, y - .1, .8, .95, .28, (.84, .84, .82), 10, .34); g.tanda('PANCURAN DARURAT', (x - .7, y + .1), (x + .7, y + .1), 2.45, 2.8, HJP, (1, 1, 1), .03, 32, dua=True)
        # resin: reaktor & silo
        for i, x in enumerate((-62, -54, -46)): silinder(g, x, 56, 3., 9., 2.3, PRK, 14, tutup=False); silinder(g, x, 56, 9., 10.4, 2.3, PRK, 14, .7); silinder(g, x, 56, 1.8, 3., .5, PRK, 14, 2.3, False); g.kotak('polos', x - .4, 55.6, x + .4, 56.4, 10.4, 12.2, BRP, .5); [g.kotak('polos', x + a * 2.4 - .15, 56 + b * 2.4 - .15, x + a * 2.4 + .15, 56 + b * 2.4 + .15, 0, 7., BS, .5, atas=False) for a in (-1, 1) for b in (-1, 1)]
        g.kotak('polos', -65.4, 52.6, -42.6, 59.4, 6.9, 7.05, BS, .5, bawah=True); [g.rel((*p, 7.05), (*q, 7.05), KN) for p, q in (((-65.4, 52.6), (-42.6, 52.6)), ((-42.6, 52.6), (-42.6, 59.4)), ((-42.6, 59.4), (-65.4, 59.4)), ((-65.4, 59.4), (-65.4, 52.6)))]; g.tabrak([(-65, 53), (-43, 53), (-43, 59), (-65, 59)], 0, 5)
        for x in (-32, -24.5, -17, -9.5): silinder(g, x, 56, 5, 19, 3.2, (.88, .89, .88), 16, tutup=False); silinder(g, x, 56, 19, 20.6, 3.2, PTI, 16, .5); silinder(g, x, 56, 2.4, 5, .5, PRK, 16, 3.2, False); [g.kotak('polos', x + a * 2.6 - .16, 56 + b * 2.6 - .16, x + a * 2.6 + .16, 56 + b * 2.6 + .16, 0, 6, BS, .5, atas=False) for a in (-1, 1) for b in (-1, 1)]; g.tanda('PVC', (x - 1.3, 52.75), (x + 1.3, 52.75), 13, 15, PTI, HJ_, .02, 48)
        g.kotak('polos', -35.4, 55, -6, 57, 20.6, 22., BS, .5, bawah=True); [lampu_kecil(g, x, 54.9, 22.4) for x in np.arange(-35, -5.5, 4.8)]; g.tabrak([(-35, 53), (-6.4, 53), (-6.4, 59), (-35, 59)], 0, 6)
        for x, y, t, c in ((42.6, -26, 'BAHAYA KLORIN\nPAKAI MASKER', MR_), (42.6, 48, 'WAJIB HELM\nDAN KACAMATA', BRP)): [pipa(g, [(x, y + s * 1.5, 0), (x, y + s * 1.5, 2.6)], .05, BS, 5) for s in (-1, 1)]; g.tanda(t, (x + .04, y - 1.8), (x + .04, y + 1.8), 1.3, 2.6, c, (1, 1, 1), .04, 96, dua=True)
        pipa(g, [(8, 48, 0), (8, 48, 9.)], .06, PTI, 5); [silinder_x(g, 8 + i * .6, 48, 8.7, .32 - i * .06, 1, MRP if i % 2 == 0 else PTI, 10) for i in range(4)]
    menara_dingin(g, 14, 56, 3, (.60, .62, .56)); g.gerak('uap', (32, 28.5, 25), (32, 28.5, 25), w=2)
    lampu_tiang(g, [(42, -44), (42, 4), (42, 40), (-20, -43), (-60, -43), (-66.6, 0), (-30, 46.4), (4, 46.4)]); [g.kendara(60 + i * 3.1, -58, 90, j) for i, j in enumerate(('mpv', 'hatch', 'sedan', 'mpv'))]; [g.kendara(60 + i * 1.1, -46, 90, ('bebek', 'matic', 'sport')[i % 3]) for i in range(12)]; g.kendara(-40, -36, 0, 'tronton'); g.kendara(-2, 40, 0, 'truk'); g.kendara(66, 10, 90, 'pikap')
    petugas(g, [(45, -64, .03, 90, 'bapak', 'Diam', ((.05, .07, .14), (.04, .05, .09)), None), (12, -17, .1, 90, 'pria1', 'Pinggang', KERJA, KNG), (13.2, -16.4, .1, 200, 'bapak', 'Ngobrol', PIM, PTH), (0, -9.4, .1, 90, 'wanita2', 'Kerja', KERJA, KNG), (24, -3.4, .1, -90, 'pria2', 'Kerja', ORANYE, KNG), (20, 8.4, .1, 90, 'pria1', 'Hp', SAFETY, MRH), (-40, -16.4, .1, 90, 'pria2', 'Diam', KERJA, KNG), (-46, -14, .1, 200, 'bapak', 'Pinggang', PIM, PTH), (-30, -15, .1, 90, 'pria1', 'Kerja', ORANYE, KNG), (10, 26, .03, 90, 'pria2', 'Kerja', KERJA, KNG), (39, -28, .03, 200, 'pria1', 'Telepon', SAFETY, MRH), (-20, 49, .03, 90, 'pria2', 'Diam', KERJA, KNG)])
    g.titik('masuk', 50, -61, .03); g.titik('elektrolisis', 12.2, -20, .1, 80); g.titik('garam', -31, -20.5, .1, 140); g.titik('tangki', 30, 39, .03, 200)
    [g.ruangan(*z) for z in (('ujung ruang sel', 12.3, 9, .1), ('gudang garam', -42.4, -6, .1), ('halaman tangki', 5, 34, .03), ('kaki silo', -20, 49.6, .03))]
