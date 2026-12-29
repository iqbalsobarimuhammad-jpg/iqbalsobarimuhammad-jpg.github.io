"""Tiga pabrik lain di kawasan industri yang bisa dimasuki: bengkel fabrikasi (las), pabrik mi & tepung, pembangkit listrik. Nama perusahaan karangan."""
import numpy as np
from gedung import *
from gedung import KERJA, ORANYE, KNG, PTH, MRH, BRU, BIRU, silinder
from pabrik import pipa, rol, garis, gulung, aula, rel_derek, KN, NYL, NYL2
BESI, MENI, HJ, CAT = (.40, .43, .46), (.50, .20, .13), (.20, .44, .32), (.60, .63, .66)
LAS = ((.16, .20, .26), (.12, .15, .20)); PUTIH_ = ((.86, .88, .90), (.80, .82, .84))
def balok(g, x0, y0, x1, y1, h, t=.36, C=BESI):
    """baja profil H mendatar sejajar x atau y, alas di h"""
    s = .16; k = 'd_polos' if g.sim[0] != 'l' else 'polos'
    for z0, z1, w in ((h, h + .04, s), (h + .04, h + t - .04, .03), (h + t - .04, h + t, s)): (g.kotak(k, x0, y0 - w, x1, y0 + w, z0, z1, C, bawah=z0 > h + .1) if abs(x1 - x0) > abs(y1 - y0) else g.kotak(k, x0 - w, y0, x0 + w, y1, z0, z1, C, bawah=z0 > h + .1))
def sabuk(g, x0, x1, y, w=.8, h=.9, C=(.72, .74, .76), padat=True):
    g.kotak('d_polos', x0, y - w / 2, x1, y + w / 2, h - .10, h, (.10, .11, .12)); [g.kotak('d_polos', x0, y + s * (w / 2 + .03) - .03, x1, y + s * (w / 2 + .03) + .03, h - .16, h + .06, C) for s in (-1, 1)]
    [g.kotak('d_polos', x - .03, y + s * w / 2 - .03, x + .03, y + s * w / 2 + .03, .1, h - .1, C, atas=False) for x in np.arange(x0 + .3, x1, 2.2) for s in (-1, 1)]
    if padat: g.tabrak([(x0, y - w / 2 - .1), (x1, y - w / 2 - .1), (x1, y + w / 2 + .1), (x0, y + w / 2 + .1)], 0, 1.6)
def mesin(g, x0, y0, x1, y1, T, C, nama=None, pinggir=(.24, .27, .30)):
    g.kotak('d_polos', x0, y0, x1, y1, .1, .35, pinggir); g.kotak('d_polos', x0 + .06, y0 + .06, x1 - .06, y1 - .06, .35, T, C); g.bayang(x0, y0, x1, y1, .1, .4); g.tabrak([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], 0, max(T, 2.))
    for x in np.arange(x0 + .5, x1 - .6, 1.4): g.tegak('d_polos', (x, y0 + .045), (x + 1.0, y0 + .045), .55, T * .52, np.array(C) * .8)
    g.layar((x0 + .6, y0 + .05), (x0 + 1.2, y0 + .05), T * .62, T * .62 + .4, (.12, .42, .34)); [g.kotak('d_nyala', x0 + 1.4 + i * .16, y0 + .02, x0 + 1.5 + i * .16, y0 + .06, T * .64, T * .64 + .1, c) for i, c in enumerate(((.1, .9, .3), (1, .7, .1), (1, .15, .1)))]
    if nama: g.tanda(nama, (x1 - min(3.4, (x1 - x0) * .55), y0 + .04), (x1 - .2, y0 + .04), T * .70, T * .70 + .42, (.92, .92, .90), (.10, .14, .20), .02, 48)
def lintasan(g, x0, y0, x1, y1): g.datar('d_polos', x0, y0, x1, y1, .106, HJ); (([garis(g, x0, y - .06, x1, y + .06, .112) for y in (y0, y1)]) if x1 - x0 > y1 - y0 else [garis(g, x - .06, y0, x + .06, y1, .112) for x in (x0, x1)])
def halaman(g, W, D, gx, gw, jl):
    with g.di('luar'):
        g.datar('paving', -W / 2 + .3, -D / 2 + .3, W / 2 - .3, D / 2 - .3, .025, (.72, .71, .68)); [g.datar('aspal', *z, .03, k=1.) for z in jl]
def lampu_tiang(g, L):
    for x, y in L:
        g.lampu(x, y, 7., (1, .82, .58), 17., 4.)
        with g.di('luar'): pipa(g, [(x, y, 0), (x, y, 7.4)], .10, (.5, .52, .54), 6); g.kotak('polos', x - .5, y - .2, x + .5, y + .2, 7.3, 7.5, (.9, .88, .8), .5); g.datar('d_nyala', x - .45, y - .17, x + .45, y + .17, 7.29, (1, .9, .7), 1., True); g.tabrak([(x - .15, y - .15), (x + .15, y - .15), (x + .15, y + .15), (x - .15, y + .15)], 0, 3)
def serakan(g, L):
    """barang lantai pabrik: (jenis, x, y)"""
    for j, x, y in L:
        if j == 'drum': [(silinder(g, x + a, y + b, .1, .98, .29, c, 12), silinder(g, x + a, y + b, .5, .54, .30, np.array(c) * .7, 12, tutup=False)) for a, b, c in ((-.32, -.3, (.10, .30, .60)), (.32, -.3, (.10, .30, .60)), (0, .28, (.80, .34, .05)))]; u = (.7, .65, 1.3)
        elif j == 'bak': c = (.86, .56, .05); g.kotak('d_polos', x - .9, y - .6, x + .9, y + .6, .25, .32, c, bawah=True); [g.kotak('d_polos', *z, .32, 1.1, c) for z in ((x - .9, y - .6, x + .9, y - .55), (x - .9, y + .55, x + .9, y + .6), (x - .9, y - .6, x - .85, y + .6), (x + .85, y - .6, x + .9, y + .6))]; [g.kotak('d_polos', x + a, y + b, x + a + .4, y + b + .3, .32, .75 + .2 * abs(a), (.44, .34, .28)) for a, b in ((-.7, -.4), (-.1, -.2), (.3, .1), (-.5, .1))]; u = (.95, .65, 1.3)
        elif j == 'gas': [silinder(g, x + (k - 1.5) * .3, y, .16, 1.6, .13, c, 10) for k, c in enumerate(((.10, .14, .42), (.10, .14, .42), (.55, .10, .08), (.60, .62, .62)))]; [silinder(g, x + (k - 1.5) * .3, y, 1.6, 1.78, .06, (.7, .7, .7), 8) for k in range(4)]; g.kotak('d_polos', x - .7, y - .2, x + .7, y + .2, .1, .16, KN); g.kotak('d_polos', x - .7, y + .16, x + .7, y + .2, .9, 1.0, KN); u = (.72, .25, 1.8)
        elif j == 'troli': g.kotak('d_polos', x - .45, y - .28, x + .45, y + .28, .25, .95, (.76, .07, .05)); [g.kotak('d_polos', x - .42, y - .30, x + .42, y - .28, z, z + .1, (.60, .62, .64)) for z in (.35, .52, .69, .84)]; [pipa(g, [(x + a, y + b, .1), (x + a, y + b, .25)], .05, HTM, 6) for a in (-.35, .35) for b in (-.2, .2)]; u = (.5, .35, 1.3)
        elif j == 'kabel': pipa(g, [(x - .3, y, .75), (x + .3, y, .75)], .38, (.10, .10, .11), 14); [pipa(g, [(x + a, y, .75), (x + a + .05, y, .75)], .65, (.62, .46, .28), 16) for a in (-.35, .3)]; [silinder_x(g, x + s * .35, y, .75, .65, s, (.66, .50, .30), 16) for s in (-1, 1)]; u = (.45, .65, 1.4)
        elif j == 'kursi': g.kursi(x, y, .1, 90, HTM); continue
        g.bayang(x - u[0], y - u[1], x + u[0], y + u[1], .1); g.tabrak([(x - u[0], y - u[1]), (x + u[0], y - u[1]), (x + u[0], y + u[1]), (x - u[0], y + u[1])], 0, u[2])
# -------------------------------------------------------------------- fabrikasi
def bilik_las(g, x0, x1, y0, y1, i):
    """bilik las bertirai: meja kerja, mesin las, juru las, percikan"""
    M = (.78, .22, .06); T = 2.5
    for x in (x0, x1):
        g.kotak('d_polos', x - .04, y0 - .04, x + .04, y0 + .04, .1, T, KN); g.kotak('d_polos', x - .03, y0, x + .03, y1, T - .06, T, KN, bawah=True)
        for s in (1, -1): p, q = ((x + s * .02, y0 + .1), (x + s * .02, y1 - .1)); g.tegak('d_kain', *((p, q) if s > 0 else (q, p)), .35, T - .08, np.array(M) * (.9 if s > 0 else .8))
        g.tabrak([(x, y0), (x, y1)], 0, T, False)
    g.tegak('d_kain', (x0 + .1, y0), (x0 + 1.7, y0), .35, T - .08, M); g.tegak('d_kain', (x0 + 1.7, y0 + .02), (x0 + .1, y0 + .02), .35, T - .08, np.array(M) * .8); g.tabrak([(x0, y0), (x0 + 1.7, y0)], 0, T, False); g.kotak('d_polos', x0, y0 - .03, x1, y0 + .03, T - .06, T, KN, bawah=True)
    xm = (x0 + x1) / 2 + .5; ym = y1 - 2.6; g.kotak('d_polos', xm - 1.5, ym - .6, xm + 1.5, ym + .6, .78, .86, (.30, .31, .33), bawah=True); [g.kotak('d_polos', xm + a * 1.35 - .05, ym + b * .5 - .05, xm + a * 1.35 + .05, ym + b * .5 + .05, .1, .78, (.22, .24, .27), atas=False) for a in (-1, 1) for b in (-1, 1)]; g.bayang(xm - 1.5, ym - .6, xm + 1.5, ym + .6, .1); g.tabrak([(xm - 1.5, ym - .6), (xm + 1.5, ym - .6), (xm + 1.5, ym + .6), (xm - 1.5, ym + .6)], 0, 1.3)
    if i % 3 == 0: balok(g, xm - 1.3, ym, xm + 1.3, ym, .86, .30, BESI); g.kotak('d_polos', xm - .1, ym - .3, xm - .06, ym + .3, .86, 1.24, BESI)
    elif i % 3 == 1: pipa(g, [(xm - 1.2, ym, 1.08), (xm + 1.2, ym, 1.08)], .22, (.46, .40, .36), 12); [pipa(g, [(xm + a, ym, 1.08), (xm + a + .05, ym, 1.08)], .34, BESI, 12) for a in (-1.2, .1, 1.15)]
    else: g.kotak('d_polos', xm - .9, ym - .4, xm + .9, ym + .4, .86, .90, BESI); [g.kotak('d_polos', xm - .7 + k * .45, ym - .35, xm - .66 + k * .45, ym + .35, .90, 1.25, BESI) for k in range(4)]
    g.kotak('d_polos', x1 - 1.1, y1 - 1.0, x1 - .4, y1 - .3, .22, 1.05, [(.80, .14, .08), (.06, .26, .56), (.86, .56, .06)][i % 3], padat=True); [silinder(g, x0 + .5 + k * .35, y1 - .4, .1, 1.55, .13, c, 10, padat=k == 0) for k, c in enumerate(((.10, .34, .20), (.12, .14, .40)))]; pipa(g, [(x1 - .75, y1 - .9, .9), (x1 - 1.2, y1 - 1.6, .15), (xm + .6, ym - .9, .13), (xm + .2, ym - .85, 1.0)], .022, (.05, .05, .06), 4)
    g.kotak('d_polos', x0 + .6, y1 - .3, x1 - .6, y1 - .1, 2.6, 3.1, (.60, .62, .64)); pipa(g, [(xm, ym + .2, 2.2), (xm, y1 - .2, 2.9)], .16, (.76, .60, .12), 8)
    g.orang(xm, ym - .82, .1, 90, ['pria1', 'pria2', 'bapak'][i % 3], 'Las', *LAS, helm=KNG); g.gerak('las', (xm, ym - .28, 1.17), (xm, ym - .28, 1.17), w=1., t=i * 1.7)
def fabrikasi(g):
    W, D = 124, 112; halaman(g, W, D, -38, 11, [(-45, -55.8, -31, 54), (-31, -37, 61, -25.5), (-31, 27.5, 61, 33)]); pagar_keliling(g, W, D, -38., 11., 'PT TEKUN KARYA FABRIKASI', (.10, .30, .62), C=(.76, .77, .77), besi=(.16, .28, .42), sub='UTAMAKAN KESELAMATAN', T=2.2); tiang_bendera(g, 25.5, -49)
    with g.geser(-22, -46): blok(g, 5, 2, ['admin', 'k3', 'rapat', 'direksi', 'uks', 'komputer', 'admin', 'rapat', 'hrd', 'direksi'], 'kuliah', (.88, .88, .86), (.10, .30, .62), atap=(.55, .62, .74), d=7.6)
    with g.geser(31, -46): blok(g, 4, 1, ['loker', 'kantin', 'kantin', 'musala'], 'kuliah', (.86, .87, .85), (.10, .30, .62), atap=(.55, .62, .74), d=7.6)
    x0, x1, y0, y1, H = -22., 58., -24., 26., 13.; S = 'dalam_a'
    aula(g, x0, y0, x1, y1, H, 3.2, {'d': [(6, 14, 6), (60, 68, 6)], 'b': [(66, 74, 6)], 't': [(22, 29, 6)]}, S, (.66, .70, .74), (.86, .44, .05), nama='BENGKEL FABRIKASI')
    with g.di('luar'): g.tanda('BENGKEL FABRIKASI & LAS', (-4, y0 - .3), (34, y0 - .3), 7.0, 9.4, (.92, .92, .90), (.10, .30, .62), .12, 96); g.tanda('WAJIB HELM DAN SEPATU', (-6, y0 - .3), (2, y0 - .3), 4.6, 5.8, (.04, .24, .60), tebal=.05, u=48)
    with g.di(S):
        rel_derek(g, x0, x1, y0, y1, H); lintasan(g, -16, y0 + .4, -8, y1 - .4) if 0 else None; [garis(g, x - .06, y0 + .4, x + .06, y1 - .4, .112) for x in (-16.4, -7.6)]; lintasan(g, -7.4, -2.6, x1 - .5, -.4); [garis(g, x - .06, y0 + .4, x + .06, -2.7, .112) for x in (37.6, 46.4)]
        # 1 gudang bahan: rak profil dan pelat
        for x in (-5., -1.5, 2., 5.5): [g.kotak('d_polos', x - .1, y - .1, x + .1, y + .1, .1, 3.6, (.10, .28, .52), atas=False) for y in (23.6, 13.)]; [g.kotak('d_polos', x - .06, 12.9, x + .06, 23.7, z, z + .12, (.86, .56, .06), bawah=True) for z in (.5, 1.5, 2.5)]
        [[balok(g, -5.6, 14.2 + k * 1.2, 6.2, 14.2 + k * 1.2, z + .12, .34, [BESI, MENI, (.50, .42, .36)][(k + int(z)) % 3]) for k in range(8)] for z in (.5, 1.5, 2.5)]; g.tabrak([(-5.8, 12.8), (6.4, 12.8), (6.4, 23.8), (-5.8, 23.8)], 0, 3.6)
        for k in range(6): g.kotak('d_polos', -5.4, 3.4, .6, 9.2 - .1 * (k % 2), .12 + k * .09, .19 + k * .09, (.42 + .02 * (k % 2), .40, .39))
        g.tabrak([(-5.6, 3.2), (.8, 3.2), (.8, 9.4), (-5.6, 9.4)], 0, 1.); g.tanda('1. BAHAN', (-5, 12.75), (-1, 12.75), 2.7, 3.4, (.10, .30, .62), tebal=.03, u=48)
        # 2 potong plasma
        g.kotak('d_polos', -4, -20, 10, -13, .1, .85, (.26, .29, .32)); g.datar('d_polos', -3.7, -19.7, 9.7, -13.3, .87, (.12, .13, .14)); [g.kotak('d_polos', x, -19.6, x + .03, -13.4, .85, .95, (.38, .36, .34)) for x in np.arange(-3.6, 9.7, .5)]; g.kotak('d_polos', -2.6, -19, 6.4, -14, .95, .99, (.50, .52, .55)); [g.kotak('d_polos', x, -18.4, x + 1.4, -15, .992, .995, (.16, .16, .17)) for x in (-2, .2)]
        g.tabrak([(-4.4, -20.4), (10.4, -20.4), (10.4, -12.6), (-4.4, -12.6)], 0, 1.6); [g.kotak('d_polos', -4.2, y - .12, 10.2, y + .12, .85, 1.05, KN) for y in (-20.2, -12.8)]; g.kotak('d_polos', 3.0, -20.5, 3.7, -12.5, 1.5, 2.1, (.86, .44, .05), bawah=True); [g.kotak('d_polos', 2.9, y - .2, 3.8, y + .2, 1.05, 1.6, (.20, .22, .25)) for y in (-20.2, -12.8)]; g.kotak('d_polos', 2.7, -16.8, 3.0, -16.2, 1.12, 2.0, (.16, .18, .20)); g.gerak('percik', (2.85, -16.5, 1.05), (2.85, -16.5, 1.05), w=1.); mesin(g, 11.4, -20, 13., -17.4, 1.8, (.70, .72, .74)); g.tanda('2. POTONG PLASMA', (-3, -12.55), (3.4, -12.55), .28, .78, (.10, .30, .62), tebal=.03, u=48) if 0 else g.tanda('2. POTONG PLASMA', (3.4, -12.55), (-3, -12.55), .25, .75, (.10, .30, .62), tebal=.03, u=48)
        # 3 bor & bubut
        for i, x in enumerate((17., 21., 25.)): g.kotak('d_polos', x - .5, -22.6, x + .5, -21.2, .1, .5, (.18, .32, .30), padat=True); silinder(g, x, -22.2, .5, 2.7, .14, STN, 10); g.kotak('d_polos', x - .28, -22.6, x + .28, -21.3, 2.0, 2.7, (.18, .44, .38), bawah=True); g.kotak('d_polos', x - .42, -22.1, x + .42, -21.2, 1.02, 1.1, (.45, .47, .49), bawah=True); pipa(g, [(x, -21.6, 2.0), (x, -21.6, 1.25)], .035, STN, 6)
        g.kotak('d_polos', 16, -12.4, 24, -11.2, .1, .9, (.18, .44, .38), padat=True); g.kotak('d_polos', 16, -12.5, 18, -11.1, .9, 1.6, (.18, .44, .38)); pipa(g, [(18, -11.8, 1.3), (22.6, -11.8, 1.3)], .13, STN, 10); g.kotak('d_polos', 22.6, -12.1, 23.6, -11.5, .9, 1.5, (.16, .36, .32)); g.tanda('3. BOR & BUBUT', (24, -11.15), (19, -11.15), .25, .75, (.10, .30, .62), tebal=.03, u=48)
        g.rak((29, -23.6), (36.5, -23.6), .1, 2.2, .6, 4, (.20, .34, .52), 'sembako') if 0 else g.rak((36.5, -23.7), (29, -23.7), .1, 2.2, .6, 4, (.20, .34, .52), 'sembako')
        for i in range(3): g.meja(31 + i * 2.2, -20.2, 1.8, .8, .1, .85, (.36, .38, .41)); silinder(g, 30.6 + i * 2.2, -20.2, .95, 1.2, .1, (.10, .24, .46), 8)
        # 4 rakit (fit-up)
        for x in (10., 16., 22.): [(g.kotak('d_polos', x - .35, y - .9, x + .35, y + .9, .1, .16, KN), g.kotak('d_polos', x - .08, y - .08, x + .08, y + .08, .16, .75, KN), g.kotak('d_polos', x - .1, y - .8, x + .1, y + .8, .75, .85, KN, bawah=True)) for y in (6., 11., 17.)]
        for y in (5.5, 6.7): balok(g, 9, y, 23.4, y, .85, .42, MENI)
        [g.kotak('d_polos', x - .05, 5.6, x + .05, 6.6, .95, 1.17, MENI) for x in np.arange(10, 23, 2.)]; [balok(g, 9.2, y, 23.2, y, .85, .3, BESI) for y in (10.4, 11.8)]; [pipa(g, [(a, 10.4, 1.05), (a + 1.6, 11.8, 1.05)], .06, BESI, 6) for a in np.arange(9.6, 22, 1.6)]; pipa(g, [(9, 17, 1.35), (23, 17, 1.35)], .5, (.50, .42, .36), 14); [pipa(g, [(x, 17, 1.35), (x + .08, 17, 1.35)], .72, BESI, 14) for x in (9, 15.6, 22.9)]
        [g.tabrak([(8.8, a), (23.6, a), (23.6, b), (8.8, b)], 0, 1.9) for a, b in ((5., 7.2), (9.9, 12.3), (16.1, 17.9))]; g.tanda('4. RAKIT', (13, 24.0), (18, 24.0), 3.4, 4.3, (.10, .30, .62), tebal=.03, u=48) if 0 else g.tanda('4. RAKIT', (19, 25.7), (13, 25.7), 3.4, 4.3, (.10, .30, .62), tebal=.03, u=48)
        # 5 bejana di atas pemutar
        pipa(g, [(31, 5.4, 2.35), (43, 5.4, 2.35)], 1.7, (.52, .46, .42), 22); [silinder_x(g, x, 5.4, 2.35, 1.7, s, (.50, .44, .40)) for x, s in ((31, -1), (43, 1))]; [(g.kotak('d_polos', x - .4, 3.9, x + .4, 6.9, .1, .45, KN), [pipa(g, [(x - .3, y, .72), (x + .3, y, .72)], .3, (.12, .12, .13), 12) for y in (4.5, 6.3)]) for x in (33, 41)]; [pipa(g, [(x, 5.4, 2.35), (x + .05, 5.4, 2.35)], 1.735, (.70, .70, .72), 22) for x in (35, 39)]
        g.tabrak([(29.6, 3.6), (44.4, 3.6), (44.4, 7.2), (29.6, 7.2)], 0, 4.2); g.orang(39.0, 3.60, .1, 90, 'pria2', 'Las', *LAS, helm=KNG); g.gerak('las', (39.0, 4.14, 1.17), (39.0, 4.14, 1.17), w=1.1, t=.6); g.tanda('5. BEJANA TEKAN', (32, 3.55), (38, 3.55), .30, .80, (.10, .30, .62), tebal=.02, u=48) if 0 else None
        for i in range(5): bilik_las(g, 27 + i * 6., 33 + i * 6., 13., 25.6, i)
        g.tanda('5. BILIK LAS - JANGAN MENATAP CAHAYA', (32, 12.9), (52, 12.9), 2.65, 3.75, (.95, .74, .06), (.08, .08, .08), .05, 64)
        # 6 periksa
        g.meja(52, -18, 4, 1.2, .1, .85, (.46, .50, .54), panel=True); pipa(g, [(50.6, -18, 1.13), (53.4, -18, 1.13)], .18, (.60, .62, .65), 10); g.kotak('d_polos', 53.6, -18.3, 53.9, -17.7, .95, 1.35, (.90, .60, .06)); g.tanda('6. PERIKSA LAS', (55.6, y0 + .4), (50, y0 + .4), 3.4, 4.3, (.10, .30, .62), tebal=.03, u=48); mesin(g, 48.6, -10, 56, -7.6, 2., (.84, .85, .84), 'UJI TARIK')
        for x in (47.6,): g.rel((x, -22, .1), (x, -8, .1), KN); g.tabrak([(x, -22), (x, -8)], 0, 1.3, False)
        [g.lemari(-21.6, y, -21., y + .9, .1, 1.9, [(.10, .30, .62), (.62, .64, .66)][k % 2]) for k, y in enumerate(np.arange(-20, -8, 1.))]
        serakan(g, [('drum', 27, -9.5), ('gas', 26, 9.6), ('gas', 46.5, 9.6), ('bak', 13, -7.8), ('bak', 27.6, -14), ('troli', 24.6, 9.4), ('troli', 11, 9.), ('troli', 46.4, 5.6), ('kabel', 2.6, 4.2), ('kabel', 4.4, 4.2), ('drum', -20, 24), ('bak', -19.8, 6), ('troli', 34.6, -8), ('gas', 7.8, 23), ('kabel', 56.6, 8.5), ('troli', 48, -21.6)])
    for x, y, a, j, m, b, h in ((12.2, -15.2, 180, 'pria1', 'Diam', KERJA, KNG), (17, -20.7, -90, 'pria2', 'Kerja', KERJA, KNG), (25, -20.7, -90, 'pria1', 'Kerja', KERJA, KNG), (20.4, -10.7, -90, 'bapak', 'Kerja', KERJA, KNG), (12.5, 4.4, 90, 'pria2', 'Kerja', ORANYE, KNG), (17.4, 8.2, -90, 'pria1', 'Kerja', ORANYE, KNG), (14.6, 13.2, -90, 'pria2', 'Kerja', KERJA, KNG), (19, 14.6, 90, 'bapak', 'Pinggang', KERJA, PTH), (52, -18.9, 90, 'wanita2', 'Kerja', KERJA, BRU), (54.4, -16.8, -120, 'bapak', 'Pinggang', (( .84, .85, .85), (.09, .10, .15)), PTH), (4, -1.4, 0, 'pria1', 'Ngobrol', ORANYE, KNG), (5, -1.0, 200, 'pria2', 'Ngobrol', KERJA, KNG), (33.2, -19.2, -90, 'pria1', 'Kerja', KERJA, KNG), (40, 10.4, 0, 'bapak', 'Tunggu', KERJA, MRH), (17.5, 15.86, 90, 'pria1', 'Las', LAS, KNG)): g.orang(x, y, .1, a, j, m, *b, helm=h)
    g.gerak('las', (17.5, 16.40, 1.17), (17.5, 16.40, 1.17), w=1., t=3.1); g.gerak('derek', (-10, 1, H - 3), (50, 1, H - 3), w=y1 - y0 - 2, t=48); g.kendara(-12, 14, 90, 'forklift', .1); g.kendara(42, -13, 90, 'truk', .1)
    # bengkel cat
    a0, a1, b0, b1, T = -22., 24., 35., 53., 9.; S = 'dalam_b'
    aula(g, a0, b0, a1, b1, T, 2.2, {'d': [(4, 12, 5.4), (36, 43, 5.4)]}, S, (.70, .68, .62), (.62, .14, .08), (.46, .45, .44), 'PASIR SEMPROT & CAT')
    with g.di('luar'): g.tanda('SEMPROT PASIR & CAT', (-4, b0 - .3), (12, b0 - .3), 5.6, 7.2, (.92, .92, .90), (.62, .14, .08), .1, 96)
    with g.di(S):
        for k, y in enumerate((41., 44.2, 47.4)):
            c = [MENI, (.62, .65, .68), (.86, .56, .06)][k]; [g.kotak('d_polos', x - .06, y - .7, x + .06, y + .7, .1, .9, (.24, .27, .30)) for x in (-6, 0, 6)]; [balok(g, -7.4, y + d, 7.4, y + d, .9, .4, c) for d in (-.4, .4)]; g.tabrak([(-7.6, y - .8), (7.6, y - .8), (7.6, y + .8), (-7.6, y + .8)], 0, 1.8)
        M = ('d_polos', (.58, .60, .58)); g.dinding((12.5, 42), (12.5, 52.8), .1, 4.4, (), M, M); g.dinding((12.5, 42), (23.8, 42), .1, 4.4, [(3.5, 7.5, 0, 3.4, 'lubang')], M, M); g.datar('d_polos', 12.6, 42.1, 23.8, 52.8, .108, (.60, .52, .40)); balok(g, 15, 48, 22, 48, .9, .5, (.72, .73, .74)); [g.kotak('d_polos', x - .1, 47.6, x + .1, 48.4, .1, .9, (.24, .27, .30)) for x in (16, 21)]; g.tabrak([(14.8, 47.5), (22.2, 47.5), (22.2, 48.5), (14.8, 48.5)], 0, 1.8); g.tanda('RUANG SEMPROT PASIR', (13, 41.9), (15.9, 41.9), 2.4, 3., (.95, .74, .06), (.08, .08, .08), .02, 48)
        [silinder(g, -20 + (k % 4) * .5, 50.5 + (k // 4) * .5, .1, .5, .2, [(.80, .14, .08), (.62, .64, .66), (.10, .30, .62), (.86, .56, .06)][k % 4], 10) for k in range(8)]; g.kotak('d_polos', -21.6, 45, -20.4, 47, .1, 1.5, (.20, .42, .60), padat=True)
    with g.di(S): serakan(g, [('drum', 9.6, 50), ('drum', -20, 40.4), ('troli', 9.6, 38), ('bak', 10.6, 43.4)])
    g.gerak('uap', (18.5, 46.6, 1.), (18.5, 46.6, 1.), w=3); [g.orang(x, y, .1, a, j, m, *b, helm=h) for x, y, a, j, m, b, h in ((18.5, 46.4, 90, 'pria1', 'Kerja', ((.80, .80, .76), (.80, .80, .76)), KNG), (-2, 42.6, 90, 'pria2', 'Kerja', ((.86, .86, .84), (.80, .80, .78)), KNG), (3, 45.8, 90, 'bapak', 'Pinggang', KERJA, PTH))]
    with g.di('luar'):   # halaman hasil: rangka atap, bejana, stok pipa
        for k in range(3):
            y = 38 + k * 1.4; [pipa(g, [(30, y, z), (56, y, z)], .07, MENI, 5) for z in (.3, 2.1)]; [pipa(g, [(30 + i * 2, y, .3 if i % 2 else 2.1), (32 + i * 2, y, 2.1 if i % 2 else .3)], .05, MENI, 4) for i in range(13)]
        g.tabrak([(29.8, 37.8), (56.2, 37.8), (56.2, 41.2), (29.8, 41.2)], 0, 2.4)
        for x in (33, 45): pipa(g, [(x, 48, 1.9), (x + 8, 48, 1.9)], 1.4, (.84, .85, .85), 18); [silinder_x(g, x + a, 48, 1.9, 1.4, s, (.80, .81, .81)) for a, s in ((0, -1), (8, 1))]; [g.kotak('polos', x + a - .2, 46.8, x + a + .2, 49.2, 0, 1., (.10, .30, .62), .5) for a in (1.6, 6.4)]; g.tabrak([(x - 1, 46.4), (x + 9, 46.4), (x + 9, 49.6), (x - 1, 49.6)], 0, 3.4)
        for k in range(4): x = -57 + k * 2.6; [balok(g, x + i * .55, 8, x + i * .55, 22, .2 + j * .4, .36, [BESI, MENI][(i + j) % 2]) for i in range(4) for j in range(3 - k % 2)]
        g.tabrak([(-57.4, 7.8), (-46.6, 7.8), (-46.6, 22.2), (-57.4, 22.2)], 0, 1.6); [g.kotak('seng', -57, 28 + k * 7, -51, 30.6 + k * 7, 0, 2.6, c, .4, padat=True) for k, c in enumerate(((.10, .30, .62), (.86, .44, .05), (.30, .34, .38)))]
    lampu_tiang(g, [(-30, -34), (-30, 0), (-30, 32), (10, 29.5), (52, 29.5), (28, -34)]); [g.kendara(-57 + i * 3.1, -48, 90, j) for i, j in enumerate(('mpv', 'pikap', 'hatch', 'mpv'))]; [g.kendara(-58 + i * 1.1, -38, 90, ['matic', 'bebek', 'sport'][i % 3]) for i in range(11)]; g.kendara(8, 30.4, 0, 'tronton'); g.kendara(48, -31, 180, 'tronton')
    [g.orang(x, y, .03, a, j, m, *b, helm=h) for x, y, a, j, m, b, h in ((-36, -50, 100, 'bapak', 'Diam', ((.05, .07, .14), (.04, .05, .09)), None), (28, -30, 90, 'pria1', 'Ngobrol', KERJA, KNG), (28.6, -29, 250, 'pria2', 'Ngobrol', ORANYE, KNG), (-48, -34, 0, 'pria1', 'Hp', KERJA, KNG))]
    g.titik('masuk', -38, -48, .03); g.titik('las', 36, 9.6, .1, 60); g.titik('potong', 14, -9., .1, 200); g.titik('cat', -3, 38, .1); [g.ruangan(*z) for z in (('gudang bahan', -12, 20, .1), ('potong', 2, -8, .1), ('bilik las 1', 31.6, 15, .1), ('bilik las 5', 55.6, 15, .1), ('periksa', 55, -13, .1), ('ruang cat', 0, 38, .1), ('ruang pasir', 18, 44.6, .1), ('belakang bejana', 50, 5, .1))]
def silinder_x(g, x, y, z, r, s, C, n=18):
    """tutup lengkung bejana mendatar di x, menghadap sisi s"""
    t = np.linspace(0, 2 * np.pi, n + 1); m = 'd_polos' if g.sim[0] != 'l' else 'polos'
    for f0, f1, a0, a1 in ((1, .72, 0, .32), (.72, 0, .32, .46)):
        for i in range(n): P = [(x + s * a0 * r, y + r * f0 * np.cos(t[i]), z + r * f0 * np.sin(t[i])), (x + s * a0 * r, y + r * f0 * np.cos(t[i + 1]), z + r * f0 * np.sin(t[i + 1])), (x + s * a1 * r, y + r * f1 * np.cos(t[i + 1]), z + r * f1 * np.sin(t[i + 1])), (x + s * a1 * r, y + r * f1 * np.cos(t[i]), z + r * f1 * np.sin(t[i]))]; g.J.quad(g.sim, m, [[*g.lok(*p[:2]), p[2]] for p in (P if s > 0 else P[::-1])], C=(*(np.array(C) * (.8 + .2 * max(0, np.sin(t[i])))), 1), N=[*(g.lok(s, 0) - g.lok(0, 0)), .3 + np.sin(t[i]) * .8])
# -------------------------------------------------------------------- pabrik mi & tepung
def kardus(g, x, y, h, nx=3, ny=2, nz=4, C=(.72, .54, .34), u=(.40, .55, .32)):
    g.kotak('d_kayu', x - nx * u[0] / 2 - .05, y - ny * u[1] / 2 - .05, x + nx * u[0] / 2 + .05, y + ny * u[1] / 2 + .05, h, h + .14, (.66, .48, .30))
    X, Y = nx * u[0] / 2, ny * u[1] / 2; g.kotak('d_polos', x - X, y - Y, x + X, y + Y, h + .14, h + .14 + nz * u[2], C); [g.kotak('d_polos', x - X - .004, y - Y - .004, x + X + .004, y + Y + .004, h + .14 + k * u[2] - .012, h + .14 + k * u[2] + .012, np.array(C) * .7, atas=False) for k in range(1, nz)]
    for s, p, q in ((1, (x - X * .6, y - Y - .006), (x + X * .6, y - Y - .006)), (-1, (x + X * .6, y + Y + .006), (x - X * .6, y + Y + .006))): g.tegak('d_polos', p, q, h + .14 + nz * u[2] * .35, h + .14 + nz * u[2] * .72, (.80, .12, .06))
def kemasan(g):
    W, D = 124, 112; halaman(g, W, D, 38, 11, [(31, -55.8, 45, 54), (-61, -37, 31, -25.5), (-61, 27, 31, 32)]); HJT = (.08, .42, .22); pagar_keliling(g, W, D, 38., 11., 'PT PANGAN SELAT MAKMUR', HJT, C=(.90, .89, .84), besi=(.12, .36, .24), sub='TERIMA KASIH', T=2.2); tiang_bendera(g, 25., -49)
    with g.geser(-22, -46): blok(g, 5, 2, ['admin', 'hrd', 'rapat', 'ipa', 'uks', 'admin', 'direksi', 'komputer', 'rapat', 'ipa'], 'kuliah', (.92, .91, .86), HJT, atap=(.56, .74, .62), d=7.6)
    with g.geser(-58, -46): blok(g, 4, 1, ['loker', 'kantin', 'kantin', 'musala'], 'kuliah', (.92, .91, .86), HJT, atap=(.56, .74, .62), d=7.6)
    x0, x1, y0, y1, H = -58., 28., -24., 25., 10.; S = 'dalam_a'
    aula(g, x0, y0, x1, y1, H, 2.6, {'d': [(4, 11, 5), (76, 82, 5)], 'b': [(4, 11, 5), (70, 77, 5)], 'k': [(20, 27, 5)]}, S, (.88, .88, .84), HJT, (.74, .77, .74), nama='BERSIH - AMAN - HALAL')
    with g.di('luar'): g.tanda('MI LESUNG - TEPUNG CAP PERAHU', (-38, y0 - .3), (6, y0 - .3), 5.4, 7.8, (.98, .86, .20), (.70, .08, .05), .12, 128)
    with g.di(S):
        # 1 pengaduk adonan
        for i, y in enumerate((-15., -4., 7., 17.)):
            x = -50.; g.kotak('d_polos', x - 2, y - 1.6, x + 2, y + 1.6, .1, 1.3, (.70, .73, .75)); pipa(g, [(x - 1.6, y, 2.1), (x + 1.6, y, 2.1)], 1.1, STN, 16); silinder(g, x, y, 3.1, 4.8, .5, STN, 14, 1.3, True); pipa(g, [(x, y, 4.8), (x, y, H - .6)], .22, STN, 8); g.kotak('d_polos', x + 2, y - .5, x + 2.6, y + .5, .1, 1.7, (.10, .40, .24)); g.tabrak([(x - 2.2, y - 1.8), (x + 2.7, y - 1.8), (x + 2.7, y + 1.8), (x - 2.2, y + 1.8)], 0, 3.4)
        pipa(g, [(-50, -20, H - .6), (-50, 22, H - .6)], .26, STN, 8); g.tanda('1. ADUK ADONAN', (-47.8, -21), (-47.8, -14.6), 5.2, 6.2, HJT, tebal=.03, u=48)
        # dua jalur mi: gilas, kukus, goreng, dingin, bungkus
        for k, Y in enumerate((-10., 9.)):
            sabuk(g, -45, 16, Y, 1.0)
            for i in range(4): x = -43 + i * 2.4; g.kotak('d_polos', x - .7, Y - 1.0, x + .7, Y + 1.0, .3, 1.9, (.80, .82, .84)); [rol(g, x - .2, Y - .8, Y + .8, z, .2, STN, 10) for z in (1.15, 1.55)]; g.kotak('d_polos', x - .7, Y - 1.25, x + .7, Y - 1.0, .3, 2.1, HJT)
            for x, L, T, c, t in ((-31, 9., 2.1, (.82, .84, .86), '2. KUKUS'), (-19, 11., 2.3, (.78, .74, .66), '3. GORENG'), (-5, 7., 1.9, (.72, .80, .86), '4. DINGINKAN')):
                g.kotak('d_polos', x - L / 2, Y - .95, x + L / 2, Y + .95, 1.12, T, c, bawah=True); g.kotak('d_polos', x - L / 2, Y - .95, x + L / 2, Y + .95, .15, .74, c); g.tanda(t, (x - 1.8, Y - .97), (x + 1.8, Y - .97), 1.35, 1.85, HJT, tebal=.02, u=48); g.tanda(t, (x + 1.8, Y + .97), (x - 1.8, Y + .97), 1.35, 1.85, HJT, tebal=.02, u=48); pipa(g, [(x, Y, T), (x, Y, H - .4)], .35 if x > -30 else .28, STN, 10); g.tabrak([(x - L / 2, Y - 1), (x + L / 2, Y - 1), (x + L / 2, Y + 1), (x - L / 2, Y + 1)], 0, 2.4)
            g.gerak('uap', (-31, Y + .4, 2.4), (-31, Y + .4, 2.4), w=3); g.gerak('barang', (-36.4, Y, .9), (1.6, Y, .9), n=26, t=30, w=.24, c=[.93, .76, .34], u=[.34, .10, .62]); g.kotak('d_polos', 1.6, Y - .9, 5.4, Y + .9, .9, 2.0, (.86, .88, .90), bawah=True); g.tegak('d_nyala', (2.2, Y - .905), (4.8, Y - .905), 1.35, 1.75, (.55, .80, .70)); g.tegak('d_nyala', (4.8, Y + .905), (2.2, Y + .905), 1.35, 1.75, (.55, .80, .70)); g.gerak('barang', (5.6, Y, .9), (15.6, Y, .9), n=12, t=10, w=.2, c=[.82, .12, .06], u=[.30, .09, .20])
            # meja kemas: orang menata bungkus ke kardus
            for i, x in enumerate((7., 9.6, 12.2, 14.8)):
                for s in (-1, 1): g.meja(x, Y + s * 1.9, 1.5, .7, .1, .82, (.80, .82, .84)); kardus_buka(g, x - .2, Y + s * 1.9, .92); g.orang(x + .1, Y + s * 1.05, .1, 90 * s, ['wanita2', 'wanita1', 'wanita2', 'pria1'][(i + k + (s > 0)) % 4], 'Kerja', *PUTIH_, helm=KNG)
            sabuk(g, 17, 24, Y, .8); g.gerak('barang', (17, Y, .9), (24, Y, .9), n=5, t=9, w=.3, c=[.72, .54, .34], u=[.40, .30, .55]); g.kotak('d_polos', 19.4, Y - .7, 20.8, Y + .7, 1.35, 2.0, (.10, .40, .24), bawah=True); [g.kotak('d_polos', 19.4 + a * 1.3, Y + s * .65 - .05, 19.5 + a * 1.3, Y + s * .65 + .05, .1, 1.4, (.10, .40, .24)) for a in (0, 1) for s in (-1, 1)]
        [garis(g, x0 + .5, y - .06, x1 - .5, y + .06, .112) for y in (-1.6, 1.6)]; g.datar('d_polos', x0 + .5, -1.5, x1 - .5, 1.5, .106, HJ); [kardus(g, x, y, .1) for x, y in ((21, -21), (24, -21), (18, -21), (21, 20), (24, 20), (18, 20), (15, 20))]; g.tabrak([(17, -21.8), (25, -21.8), (25, -20.2), (17, -20.2)], 0, 1.6); g.tabrak([(14, 19.2), (25, 19.2), (25, 20.8), (14, 20.8)], 0, 1.6)
        serakan(g, [('drum', -56, -22), ('drum', -56, 23), ('troli', 3.4, -12.6), ('troli', 3.4, 11.6), ('drum', -27, 23.6), ('bak', 26, 0) if 0 else ('troli', 26.6, 4.2), ('drum', -10, 23.6)])
        mesin(g, -40, 20, -30, 23, 2.4, (.82, .84, .86), 'KETEL UAP'); mesin(g, -24, 20, -12, 23, 2.2, (.82, .84, .86), 'BUMBU'); mesin(g, -30, -22.6, -18, -20, 2.2, (.82, .84, .86), 'MINYAK')
    for x, y, a, j, m, b, h in ((-46.4, -8, 180, 'pria1', 'Diam', PUTIH_, KNG), (-33, -7.4, -90, 'pria2', 'Pinggang', PUTIH_, KNG), (-14, 0, 0, 'bapak', 'Ngobrol', ((.10, .40, .24), (.09, .10, .14)), PTH), (-13, .4, 190, 'wanita2', 'Ngobrol', PUTIH_, KNG), (-20, 6, 90, 'pria1', 'Kerja', PUTIH_, KNG), (24.8, -10, 180, 'pria2', 'Kerja', PUTIH_, KNG), (24.8, 9, 180, 'pria1', 'Kerja', PUTIH_, KNG), (-26, 18.6, 90, 'pria2', 'Diam', PUTIH_, MRH)): g.orang(x, y, .1, a, j, m, *b, helm=h)
    # gudang jadi
    a0, a1, b0, b1, T = -58., 28., 34., 53., 9.; S = 'dalam_b'
    aula(g, a0, b0, a1, b1, T, 2.2, {'d': [(10, 17, 5), (66, 73, 5)], 'k': [(6, 13, 5)]}, S, (.86, .86, .82), HJT, (.62, .64, .62), 'GUDANG JADI')
    with g.di(S):
        for y in (36.6, 50.4):
            for x in np.arange(-38, 6, 3.): [g.kotak('d_polos', x - .06, y + s * .6 - .06, x + .06, y + s * .6 + .06, .1, 6.2, (.08, .26, .50), atas=False) for s in (-1, 1)]
            for z in (2.1, 4.1): [g.kotak('d_polos', -38, y + s * .6 - .05, 4.9, y + s * .6 + .05, z - .12, z, (.90, .46, .05), bawah=True) for s in (-1, 1)]
            for i, x in enumerate(np.arange(-36.5, 4, 3.)): [kardus(g, x + d, y, z, 3, 2, 4 if (i + int(z)) % 4 else 2, (.72 - .06 * ((i + int(z)) % 3), .54 - .04 * ((i + int(z)) % 3), .34)) for z in (.1, 2.1, 4.1) for d in (-.68, .68) if (i * 7 + int(z * 3) + int(d > 0)) % 6]
            g.tabrak([(-38.2, y - .8), (5.2, y - .8), (5.2, y + .8), (-38.2, y + .8)], 0, 6)
        g.datar('d_polos', a0 + .5, 42.2, a1 - .5, 44.8, .106, HJ); [garis(g, a0 + .5, y - .06, a1 - .5, y + .06, .112) for y in (42.1, 44.9)]
    g.kendara(-50, 43.4, 0, 'forklift', .1); g.kendara(10.5, 40, 90, 'forklift', .1); [g.orang(x, y, .1, a, j, m, *b, helm=h) for x, y, a, j, m, b, h in ((-20, 41, 90, 'pria1', 'Hp', KERJA, KNG), (14, 46, 200, 'pria2', 'Pinggang', KERJA, MRH))]
    with g.di('luar'):   # silo tepung dan menara angkat
        for i, (x, y) in enumerate(((50, -14), (57, -14), (50, -6), (57, -6), (50, 2), (57, 2))): silinder(g, x, y, 4.4, 20, 3.2, (.86, .87, .86), 16, tutup=False); silinder(g, x, y, 20, 22.4, 3.2, (.80, .81, .80), 16, .5); silinder(g, x, y, 1.8, 4.4, .5, (.70, .71, .70), 16, 3.2, False); [pipa(g, [(x + a * 2.5, y + b * 2.5, 0), (x + a * 2.5, y + b * 2.5, 5.4)], .18, (.40, .43, .46), 5) for a in (-1, 1) for b in (-1, 1)]; silinder(g, x, y, 15, 16.2, 3.24, HJT, 16, tutup=False)
        g.tabrak([(46.4, -17.6), (60.6, -17.6), (60.6, 5.6), (46.4, 5.6)], 0, 6); g.kotak('seng', 51.6, 7, 55.4, 11, 0, 25, (.84, .84, .80), .4, padat=True); g.kotak('polos', 52.6, -15, 54.4, 7, 22.6, 24.2, (.44, .48, .52), .5, bawah=True); g.tanda('TEPUNG CAP PERAHU', (46.7, 4), (46.7, -16), 11, 14, (.98, .86, .20), (.70, .08, .05), .1, 96); pipa(g, [(51.6, 8, 12), (28, 8, 9)], .3, STN, 8)
        silinder(g, 54, 22, 0, 8, 4.4, (.78, .82, .84), 18, padat=True); g.tanda('AIR BERSIH', (51.4, 17.6), (56.6, 17.6), 4, 6, (.10, .36, .60), tebal=.06, u=64); silinder(g, 54, 36, 0, 24, 1., (.72, .72, .70), 12, .7, padat=True)
    g.gerak('asap', (54, 36, 24), (54, 36, 24), w=1.4, putih=1); lampu_tiang(g, [(29.6, -34), (47, 14), (29.6, 29.5), (-20, 29.5), (-50, 29.5), (47, 40)]); [g.kendara(x, 29.6, 0, 'truk') for x in (-46, 12)]; g.kendara(0, -31, 180, 'tronton'); [g.kendara(50 + i * 3., -48, 90, j) for i, j in enumerate(('mpv', 'hatch', 'sedan'))]; [g.kendara(48 + i * 1.1, -36, 90, ['matic', 'bebek', 'listrik'][i % 3]) for i in range(11)]
    [g.orang(x, y, .03, a, j, m, *b, helm=h) for x, y, a, j, m, b, h in ((40, -50, 100, 'bapak', 'Diam', ((.05, .07, .14), (.04, .05, .09)), None), (-14, -30, 90, 'wanita2', 'Ngobrol', PUTIH_, KNG), (-13.2, -29.4, 220, 'wanita1', 'Ngobrol', PUTIH_, KNG))]
    g.titik('masuk', 38, -48, .03); g.titik('kemas', 10, 0, .1, 60); g.titik('adonan', -40, 0, .1, 180); g.titik('gudang', -46, 43.5, .1, 0); [g.ruangan(*z) for z in (('ruang adonan', -54.6, -12, .1), ('jalur goreng', -20, -14, .1), ('meja kemas', 11, 12.6, .1), ('gudang jadi', -16, 43.5, .1), ('gudang timur', 25, 50, .1), ('jalur belakang', -20, 16, .1))]
def kardus_buka(g, x, y, h):
    c = (.74, .56, .36); g.kotak('d_polos', x - .26, y - .2, x + .26, y + .2, h, h + .26, c, atas=False); g.datar('d_polos', x - .25, y - .19, x + .25, y + .19, h + .20, (.80, .12, .06)); [g.datar('d_polos', x - .26, y + s * .2 - .001, x + .26, y + s * .34, h + .262, np.array(c) * 1.1) if s > 0 else g.datar('d_polos', x - .26, y - .34, x + .26, y - .2, h + .262, np.array(c) * 1.1) for s in (-1, 1)]
# -------------------------------------------------------------------- pembangkit listrik
def turbin(g, x, y, no):
    """turbin uap tiga tingkat + generator di atas alas beton, poros sejajar x"""
    B = (.12, .34, .56); g.kotak('d_polos', x - 15, y - 3, x + 16, y + 3, .1, 1.3, (.56, .56, .54)); g.tabrak([(x - 15.1, y - 3.1), (x + 16.1, y - 3.1), (x + 16.1, y + 3.1), (x - 15.1, y + 3.1)], 0, 5); z = 2.9
    for a, b, r0, r1 in ((-14.02, -14, .3, 1.1), (-6.62, -6.6, .3, 1.2), (-.02, 0, .3, 1.3), (-14, -11, 1.1, 1.5), (-11, -8, 1.5, 1.1), (-6.6, -4, 1.2, 1.9), (-4, -1.4, 1.9, 1.2)): kerucut_x(g, x + a, x + b, y, z, r0, r1, B)
    for a, b, r0, r1 in ((0, 2.6, 1.3, 2.5), (2.6, 5.2, 2.5, 1.3)): kerucut_x(g, x + a, x + b, y, z, r0, r1, (.60, .64, .67))
    pipa(g, [(x - 14.6, y, z), (x + 15.4, y, z)], .34, STN, 10); [g.kotak('d_polos', x + a - .5, y - 1.2, x + a + .5, y + 1.2, 1.3, 3.4, (.34, .38, .42)) for a in (-14.6, -7.3, -.7, 6., 14.6)]; pipa(g, [(x + 7, y, z), (x + 13.6, y, z)], 1.7, (.80, .56, .08), 18); [silinder_x(g, x + a, y, z, 1.7, s, (.76, .52, .08)) for a, s in ((7, -1), (13.6, 1))]; g.kotak('d_polos', x + 7.4, y - 1.8, x + 13.2, y + 1.8, 1.3, 2.4, (.72, .50, .08))
    [pipa(g, [(x + a, y + s, z + .6), (x + a, y + s * 2.6, z + 1.8), (x + a, y + s * 2.6, 9.)], .32, (.80, .82, .84), 8) for a, s in ((-9.6, 1), (-9.6, -1), (-4, 1))]; pipa(g, [(x - 4, y, z + 1.6), (x - 4, y, 6.), (x + 2.6, y, 6.), (x + 2.6, y, z + 2.2)], .62, (.80, .82, .84), 10)
    g.tanda(f'UNIT {no}', (x + 8.4, y - 1.83), (x + 12.2, y - 1.83), 1.5, 2.2, PUTIH, (.10, .14, .20), .02, 48); g.tanda(f'UNIT {no}', (x + 12.2, y + 1.83), (x + 8.4, y + 1.83), 1.5, 2.2, PUTIH, (.10, .14, .20), .02, 48)
def kerucut_x(g, x0, x1, y, z, r0, r1, C, n=18):
    t = np.linspace(0, 2 * np.pi, n + 1); m = 'd_polos' if g.sim[0] != 'l' else 'polos'
    for i in range(n): c0, s0, c1, s1 = np.cos(t[i]), np.sin(t[i]), np.cos(t[i + 1]), np.sin(t[i + 1]); g.q(m, [(x0, y + r0 * c0, z + r0 * s0), (x1, y + r1 * c0, z + r1 * s0), (x1, y + r1 * c1, z + r1 * s1), (x0, y + r0 * c1, z + r0 * s1)][::-1], C=np.array(C) * (.72 + .28 * max(0, s0)))
def menara_listrik(g, x, y, T=26.):
    BS = (.58, .61, .64); f = lambda z: 2.4 * (1 - z / T) + .5
    for s in ((-1, -1), (1, -1), (1, 1), (-1, 1)): pipa(g, [(x + s[0] * f(0), y + s[1] * f(0), 0), (x + s[0] * f(T), y + s[1] * f(T), T)], .11, BS, 4)
    for z0, z1 in zip(np.linspace(0, T, 7)[:-1], np.linspace(0, T, 7)[1:]):
        c = [(-1, -1), (1, -1), (1, 1), (-1, 1)]; [pipa(g, [(x + a[0] * f(z0), y + a[1] * f(z0), z0), (x + b[0] * f(z1), y + b[1] * f(z1), z1)], .05, BS, 3) for a, b in zip(c, c[1:] + c[:1])]
    for z in (T * .72, T * .84, T * .96): [pipa(g, [(x, y - 5, z), (x, y + 5, z)], .10, BS, 4), *[pipa(g, [(x, y + s * 4.8, z), (x, y + s * 4.8, z - 1.4)], .10, (.36, .20, .14), 6) for s in (-1, 1)]]
    g.tabrak([(x - 2.6, y - 2.6), (x + 2.6, y - 2.6), (x + 2.6, y + 2.6), (x - 2.6, y + 2.6)], 0, 4)
def pembangkit(g):
    W, D = 150, 150; MR = (.62, .10, .06); halaman(g, W, D, -48, 11, [(-55, -74.8, -41, 73), (-41, -53, 73, -41), (-41, 37, 40, 45)]); pagar_keliling(g, W, D, -48., 11., 'PLTU LENTERA KAWASAN', MR, C=(.80, .80, .78), besi=(.40, .14, .10), sub='LISTRIK UNTUK KAWASAN', T=2.4); tiang_bendera(g, 22., -66)
    with g.geser(-32, -64): blok(g, 6, 2, ['admin', 'k3', 'rapat', 'hrd', 'uks', 'kantin', 'komputer', 'admin', 'direksi', 'rapat', 'komputer', 'loker'], 'kuliah', (.88, .87, .85), MR, atap=(.70, .56, .52), d=7.6)
    x0, x1, y0, y1, H = -34., 48., -39., -5., 17.; S = 'dalam_a'
    aula(g, x0, y0, x1, y1, H, 3., {'d': [(4, 12, 6), (70, 78, 6)], 'b': [(66, 73, 6)], 't': [(12, 19, 6)]}, S, (.76, .77, .78), MR, (.44, .54, .50), nama='RUANG TURBIN')
    with g.di('luar'): g.tanda('RUANG TURBIN', (-8, y0 - .3), (22, y0 - .3), 8., 11.4, (.92, .92, .90), MR, .12, 96)
    with g.di(S):
        rel_derek(g, x0, x1, y0, y1, H); turbin(g, -4, -15, 1); turbin(g, 28, -15, 2); lintasan(g, x0 + .4, -24.6, x1 - .4, -22.4)
        for a, b in ((-19.6, 12.6), (12.9, 44.6)): g.rel((a, -19.4, .1), (b, -19.4, .1), KN); g.tabrak([(a, -19.4), (b, -19.4)], 0, 1.3, False)
        for i, x in enumerate((-6., 0., 24.)): mesin(g, x, -34.5 if i < 2 else -35, x + 4.6, -32.4, 2.2, (.68, .72, .74), ('PELUMAS', 'POMPA AIR', 'PANEL')[i])
        serakan(g, [('drum', -32.6, -37.4), ('drum', -12, -36), ('troli', -21.6, -20.8) if 0 else ('troli', -11, -27), ('kabel', 32, -36), ('kabel', 33.6, -36), ('bak', -30, -6.6), ('troli', 14, -10.4), ('drum', 46.4, -37.4)])
        # ruang kendali di lantai atas, menghadap turbin
        P = (4., 34., y1 - .3 - 0, 0); lw = ('d_polos', (.76, .78, .80)); X0, X1, Y0, Y1, Z = 3., 25., -38.7, -28.8, 5.1; g.kotak('d_polos', X0, Y0, X1, Y1, 4.7, 5.08, (.36, .38, .42), bawah=True); g.lantai(X0, Y0, X1, Y1, Z, 'd_ubin2', (.80, .80, .78)); [g.kotak('d_polos', x - .25, y - .25, x + .25, y + .25, .1, 4.7, (.34, .37, .41), atas=False, padat=True) for x in (X0 + .4, 14.4, X1 - .4) for y in (Y0 + .5, Y1 - .4)]
        g.dinding((X1, Y1), (X0, Y1), Z, 8.4, [(.6, 10., .9, 2.6, 'jendela'), (11, 21.4, .9, 2.6, 'jendela')], lw, lw, bingkai=(.2, .22, .25)); g.dinding((X0, Y0), (X1, Y0), Z, 8.4, (), lw, lw); g.dinding((X0, Y1), (X0, Y0), Z, 8.4, (), lw, lw); g.dinding((X1, Y0), (X1, Y1), Z, 8.4, [(4.4, 6.4, 0, 2.3, 'lubang')], lw, lw); g.kotak('d_polos', X0 - .2, Y0, X1 + .2, Y1 + .2, 8.4, 8.6, (.5, .53, .56)); g.langit(X0, Y0, X1, Y1, 8.38, 'd_plafon'); g.tanda('RUANG KENDALI', (18, Y1 + .1), (9, Y1 + .1), 7.75, 8.35, MR, tebal=.03, u=48)
        with g.geser(X1 + 1.1, Y1 - 4.5): pass
        g.lantai(X1, Y0 + 3.6, X1 + 2.2, Y0 + 7.2, Z, 'd_polos', (.42, .44, .47)); g.datar('d_polos', X1, Y0 + 3.6, X1 + 2.2, Y0 + 7.2, 4.96, (.3, .32, .34), 1., True); g.tangga(X1 + .1, X1 + 2.1, Y0 + 15.2, Y0 + 7.2, .1, Z, (.42, .44, .47), 'd_polos', Cr=KN); g.rel((X1 + 2.2, Y0 + 3.6, Z), (X1 + 2.2, Y0 + 7.2, Z), KN); g.rel((X1, Y0 + 3.6, Z), (X1 + 2.2, Y0 + 3.6, Z), KN); g.tabrak([(X1 + 2.2, Y0 + 7.2), (X1 + 2.2, Y0 + 3.6), (X1, Y0 + 3.6)], 4.6, 6.4, False)
        for x in (7., 11., 17., 21.): g.meja(x, -31.4, 3.2, .8, Z, .76, (.46, .50, .54), panel=True); [g.layar((x + z - .45, -31.2), (x + z + .45, -31.2), 5.98, 6.52, [(.10, .42, .30), (.12, .30, .55), (.55, .34, .08)][int(x + z * 3) % 3]) if 0 else g.layar((x + z + .45, -31.15), (x + z - .45, -31.15), 5.98, 6.52, [(.10, .42, .30), (.12, .30, .55), (.55, .34, .08)][int(x + z * 3) % 3]) for z in (-.8, .6)] if 0 else [g.layar((x + z - .45, -31.6), (x + z + .45, -31.6), 5.98, 6.52, [(.10, .42, .30), (.12, .30, .55), (.55, .34, .08)][int(x + z * 3) % 3]) for z in (-.8, .6)]; g.kursi(x, -32.5, Z, 90, HTM); g.lampu_plafon(x, -34, 8.38, 1.2, .3)
        g.layar((X1 - 1, Y0 + .1) if 0 else (X1 - 1, Y0 + .12), (X0 + 1, Y0 + .12), 6.2, 7.9, (.10, .34, .48)); [g.tegak('d_nyala', (X0 + 2 + i * 1.6 + .9, Y0 + .16), (X0 + 2 + i * 1.6, Y0 + .16), 6.5 + (i * 7 % 5) * .1, 6.6 + (i * 7 % 5) * .22, [(.2, .95, .4), (1, .7, .1), (.3, .7, 1)][i % 3]) for i in range(12)]
    [g.orang(x, -32.45, Z, 90, j, 'Sitting_Idle', *((.62, .10, .06), (.09, .10, .14))) for x, j in ((7, 'pria1'), (11, 'wanita2'), (21, 'bapak'))]; g.orang(14.4, -35, Z, 60, 'bapak', 'Pinggang', (.85, .86, .86), (.08, .09, .14), helm=PTH)
    for x, y, a, j, m, b, h in ((-10, -21, 90, 'pria1', 'Pinggang', KERJA, KNG), (20, -21, 90, 'pria2', 'Diam', ORANYE, KNG), (21, -20.6, 200, 'bapak', 'Ngobrol', KERJA, PTH), (-3.6, -31.6, -90, 'pria2', 'Kerja', KERJA, KNG), (40, -23, 180, 'pria1', 'Hp', ORANYE, KNG), (26, -31.4, -90, 'pria1', 'Kerja', KERJA, KNG) if 0 else (-26, -9, 0, 'pria1', 'Tunggu', KERJA, MRH)): g.orang(x, y, .1, a, j, m, *b, helm=h)
    g.gerak('derek', (-24, (y0 + y1) / 2, H - 3), (40, (y0 + y1) / 2, H - 3), w=y1 - y0 - 2, t=64); g.gerak('uap', (-6.6, -15, 5.), (-6.6, -15, 5.), w=3)
    with g.di('luar'):   # ketel setinggi 40 m, penyaring debu, cerobong, menara pendingin, batu bara, gardu
        BS = (.34, .36, .40); cx, cy, a, T = 4., 16., 13., 40.
        for x in (-1, 0, 1):
            for y in (-1, 1): g.kotak('polos', cx + x * a - .4, cy + y * a - .4, cx + x * a + .4, cy + y * a + .4, 0, T, BS, .5, atas=False, padat=True)
        for z in np.arange(8, T + 1, 8.): g.kotak('polos', cx - a, cy - a, cx + a, cy + a, z - .4, z, BS, .5, bawah=True); c = [(cx - a, cy - a), (cx + a, cy - a), (cx + a, cy + a), (cx - a, cy + a)]; [g.rel((*c[i], z), (*c[(i + 1) % 4], z), KN, 6) for i in range(4)]
        g.kotak('seng', cx - 8, cy - 9, cx + 8, cy + 9, 7.6, T - 1, (.66, .69, .72), .4); g.kotak('seng', cx - 8.2, cy - 9.2, cx + 8.2, cy + 9.2, 26, 28.4, MR, .4, atas=False); g.kotak('polos', cx - 6, cy - 7, cx + 6, cy + 7, 0, 7.6, (.40, .40, .40), .5, padat=True); [pipa(g, [(cx + s * 10.5, cy - 13, 6), (cx + s * 10.5, cy - 13, 34), (cx + s * 7, cy - 6, 37)], .6, (.80, .82, .84), 10) for s in (-1, 1)]; [pipa(g, [(cx + s * 5, cy - 9, 12), (cx + s * 5, y1 + .2, 12)], .5, (.80, .82, .84), 10) for s in (-1, 1)]
        for z0, z1 in ((0, 8), (16, 24), (32, 40)): [pipa(g, [(cx + s * a, cy - a, z0), (cx, cy - a, z1)], .14, BS, 4) for s in (-1, 1)]; [pipa(g, [(cx + s * a, cy - a, z0), (cx + s * a, cy + a, z1)], .14, BS, 4) for s in (-1, 1)]
        for i in (-1, 1): g.kotak('polos', cx + i * 7 - 6, 47, cx + i * 7 + 6, 56, 5, 14, (.60, .62, .60), .5); [silinder(g, cx + i * 7 + k * 4, 51.5, 1.2, 5, .4, (.52, .54, .52), 4, 2.8, False) for k in (-1, 1)]; [g.kotak('polos', cx + i * 7 + p * 5.6 - .2, y - .2, cx + i * 7 + p * 5.6 + .2, y + .2, 0, 5.4, BS, .5, atas=False) for p in (-1, 1) for y in (47.4, 55.6)]
        g.tabrak([(cx - 13.2, 46.8), (cx + 13.2, 46.8), (cx + 13.2, 56.2), (cx - 13.2, 56.2)], 0, 5); pipa(g, [(cx, cy + 9, 20), (cx, 47, 12)], 1.6, (.52, .52, .50), 12); pipa(g, [(cx, 56, 9), (cx, 64, 9)], 1.8, (.52, .52, .50), 12); t = 72.
        for k in range(9): z0, z1 = t * k / 9, t * (k + 1) / 9; r = lambda z: 3.2 - z / t * 1.4; silinder(g, cx, 66, z0, z1, r(z0), (.86, .84, .80) if k % 2 else ((.70, .12, .08) if k > 4 else (.60, .58, .56)), 16, r(z1), k == 8, k == 0)
        g.kotak('d_nyala', cx - .3, 65.7, cx + .3, 66.3, t, t + .6, (1, .10, .06)); g.gerak('asap', (cx, 66, t), (cx, 66, t), w=3.)
        for x, y in ((58, 24), (58, 50)):
            z = [(0, 11.), (7, 9.4), (15, 8.), (22, 7.4), (30, 8.2)]; [silinder(g, x, y, p[0], q[0], p[1], (.72, .71, .68), 22, q[1], False, p[0] == 0) for p, q in zip(z[:-1], z[1:])]; silinder(g, x, y, 28, 28.1, 7.7, (.20, .22, .24), 22); g.gerak('asap', (x, y, 30), (x, y, 30), w=7., putih=1)
        for x, y, r, h in ((-28, 58, 9, 6.4), (-30, 66, 6, 4.), (-24, 50, 6.5, 4.6)): silinder(g, x, y, 0, h * .55, r, (.10, .10, .11), 16, r * .55, False, True); silinder(g, x, y, h * .55, h, r * .55, (.13, .13, .14), 16, .3)
        L = [np.array((-26., 56., 2.)) * (1 - f) + np.array((cx - 6., cy + 4, 34.)) * f for f in np.linspace(0, 1, 6)]
        for p, q in zip(L[:-1], L[1:]):
            d = (q - p)[:2]; d /= np.hypot(*d); o = np.array([-d[1], d[0]]) * 1.2; Q = lambda s, h: [(p[0] + s * o[0], p[1] + s * o[1], p[2] + h), (q[0] + s * o[0], q[1] + s * o[1], q[2] + h)]; A0, A1, B0, B1 = Q(-1, 0), Q(-1, 2.2), Q(1, 0), Q(1, 2.2); [g.q('seng', z, [(0, 1), (3, 1), (3, 0), (0, 0)], c) for z, c in (([A0[0], A0[1], A1[1], A1[0]], (.52, .56, .60)), ([B0[1], B0[0], B1[0], B1[1]], (.52, .56, .60)), ([A1[0], A1[1], B1[1], B1[0]], (.62, .66, .70)), ([A0[1], A0[0], B0[0], B0[1]], (.30, .30, .32)))]
        for x, y, z in L[1:-1]: [pipa(g, [(x + s * 1.4, y + s, 0), (x + s * .7, y + s * .5, z)], .2, BS, 5) for s in (-1, 1)]
        for i, x in enumerate((36., 50., 64.)):   # gardu: trafo berpendingin sirip
            y = -63.; g.kotak('polos', x - 3, y - 2, x + 3, y + 2, 0, .5, (.62, .62, .60), .5); g.kotak('polos', x - 2, y - 1.2, x + 2, y + 1.2, .5, 3.6, (.44, .50, .48), .5, padat=True); [g.kotak('polos', x - 1.8 + k * .5, y + s * 1.2 - (.7 if s < 0 else 0), x - 1.7 + k * .5, y + s * 1.2 + (.7 if s > 0 else 0), .8, 3.2, (.40, .46, .44), .5) for k in range(8) for s in (-1, 1)]; [silinder(g, x + k * 1.1, y, 3.6 + j * .4, 3.8 + j * .4, .22 - j * .02, (.46, .22, .14), 8) for k in (-1, 0, 1) for j in range(4)]; [pipa(g, [(x + k * 1.1, y, 5.1), (x + k * 1.1, y + 6, 9)], .03, (.1, .1, .1), 3) for k in (-1, 0, 1)]
        pipa(g, [(32, -57, 9), (69, -57, 9)], .14, (.60, .62, .64), 5); [pipa(g, [(x, -57, 0), (x, -57, 9.6)], .16, (.60, .62, .64), 5) for x in (32, 44, 57, 69)]
        for p, q in (((30, -69), (71, -69)), ((71, -69), (71, -55)), ((71, -55), (30, -55)), ((30, -55), (30, -69))): g.rel((*p, .03), (*q, .03), (.60, .62, .64), None, 2.); g.tabrak([p, q], 0, 3, False)
        g.tanda('BAHAYA - TEGANGAN TINGGI', (44, -69.2), (56, -69.2), .9, 1.9, (.95, .74, .06), (.08, .08, .08), .04, 64); menara_listrik(g, 66, -14); menara_listrik(g, 66, 0) if 0 else None; pipa(g, [(66, -57, 9), (66, -19, 18)], .03, (.1, .1, .1), 3)
    lampu_tiang(g, [(-39, -47), (-39, -10), (-39, 36), (20, -40.6), (52, -46), (30, 41), (-39, 66)]); [g.kendara(25 + i * 0 - 56 - 38 + 25 + i * 3.1, -68, 90, 'mpv') for i in range(0)]; [g.kendara(-72 + i * 3.1, -60, 90, j) for i, j in enumerate(('mpv', 'sedan', 'hatch', 'pikap'))]; [g.kendara(-72 + i * 1.1, -48, 90, ['matic', 'bebek', 'sport'][i % 3]) for i in range(12)]; g.kendara(-14, 41, 0, 'truk'); g.kendara(-49, 50, 90, 'tronton')
    [g.orang(x, y, .03, a, j, m, *b, helm=h) for x, y, a, j, m, b, h in ((-46, -69, 100, 'bapak', 'Diam', ((.05, .07, .14), (.04, .05, .09)), None), (-20, -46, 90, 'pria1', 'Ngobrol', KERJA, KNG), (-19.2, -45.4, 220, 'bapak', 'Ngobrol', ORANYE, PTH), (-36, 48, 0, 'pria2', 'Pinggang', ORANYE, KNG))]
    g.titik('masuk', -48, -66, .03); g.titik('turbin', -22, -23.5, .1, 20); g.titik('kendali', 14, -36.6, 5.1, 90); g.titik('ketel', -20, 40, .03, 300); [g.ruangan(*z) for z in (('turbin utara', 6, -8, .1), ('turbin timur', 45, -10, .1), ('ruang kendali', 6, -36, 5.1), ('halaman batu bara', -18, 40, .03), ('kaki pendingin', 44, 36, .03))]
