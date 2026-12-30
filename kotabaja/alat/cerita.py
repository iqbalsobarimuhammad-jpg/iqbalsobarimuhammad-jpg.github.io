"""Tempat untuk cerita: toko kelontong Bu Rohmah dengan pangkalan ojek di sebelahnya, dan posko pemenangan calon wali kota. Semua nama karangan."""
import numpy as np
from gedung import *
from gedung import silinder
LAHAN = {'toko': [(1145., -589.), -24., 17, 13, 240], 'posko': [(-304., 483.), 103., 16, 13, 240]}
GERBANG = {'toko': (.4, 9.), 'posko': (0., 7.)}
LINGKAR = [(-304., 483., 30.)]
HJ = (.10, .42, .30)
def _tabung_gas(g, x, y, h): silinder(g, x, y, h, h + .34, .15, (.30, .62, .22), 10); silinder(g, x, y, h + .34, h + .46, .07, (.30, .62, .22), 8)
def _galon(g, x, y, h): silinder(g, x, y, h, h + .36, .14, (.42, .66, .84), 10); silinder(g, x, y, h + .36, h + .46, .05, (.20, .36, .62), 8)
def _karung(g, x, y, h, C): g.kotak('d_kain', x - .30, y - .19, x + .30, y + .19, h, h + .16, C)
def toko(g):
    """toko kelontong: meja kasir menghadap teras, rak sembako keliling, gudang kecil; di kanan bangku pangkalan ojek"""
    h, T = .16, 3.2; CL, CD, LS = (.92, .88, .74), (.94, .93, .86), HJ; lu, dl = ('polos', CL), ('d_polos', CD); A, B, Y0, Y1 = -8., 3., -2.4, 5.8
    with g.di('luar'):
        g.datar('paving', -8.5, -6.5, 8.5, 6.5, .03, (.93, .92, .90), .4)
        g.dinding((A, Y0), (B, Y0), 0, h + T, [(.7, 6.3, h + 1.0, h + 2.55, 'lubang'), (7.3, 10.2, h, h + 2.55, 'lubang')], lu, dl, bingkai=LS); g.dinding((B, Y0), (B, Y1), 0, h + T, [(5.2, 7.0, h + 1.2, h + 2.2, 'jendela')], lu, dl, bingkai=LS); g.dinding((B, Y1), (A, Y1), 0, h + T, (), lu, dl); g.dinding((A, Y1), (A, Y0), 0, h + T, (), lu, dl)
        g.kotak('polos', A - .15, Y0 - .15, B + .15, Y1 + .15, h + T, h + T + .22, (.84, .82, .76), .5, bawah=True); g.kotak('polos', A - .1, Y0 - .1, B + .1, Y0 + .05, h + T + .22, h + T + 1.5, HJ, .5); g.tanda('TOKO BU ROHMAH\nSEMBAKO - PULSA - GAS', (A + .3, Y0 - .13), (B - .3, Y0 - .13), h + T + .28, h + T + 1.44, HJ, (1, .93, .62), .04, 128)
        g.q('seng', [(A - .1, Y0 - 2.7, h + 2.62), (B + .1, Y0 - 2.7, h + 2.62), (B + .1, Y0, h + 3.05), (A - .1, Y0, h + 3.05)], C=(.62, .16, .12)); g.q('seng', [(A - .1, Y0, h + 3.03), (B + .1, Y0, h + 3.03), (B + .1, Y0 - 2.7, h + 2.60), (A - .1, Y0 - 2.7, h + 2.60)], C=(.35, .34, .32))
        for x in (A + .1, -2.5, B - .1): g.kotak('polos', x - .05, Y0 - 2.6, x + .05, Y0 - 2.5, 0, h + 2.65, (.30, .32, .34), .5); g.tabrak([(x - .08, Y0 - 2.63), (x + .08, Y0 - 2.63), (x + .08, Y0 - 2.47), (x - .08, Y0 - 2.47)], 0, 2.6)
        g.lantai(A, Y0 - 2.4, B, Y0, h, 'plaza', (.84, .80, .72), tebal=h, tepi=(.55, .52, .46), k=.5); g.pijak(A, Y0 - 3.0, B, Y0 - 2.4, .03, h)
        for x, y in ((-7.5, Y0 - .5), (-7.1, Y0 - .5), (-6.7, Y0 - .5), (-7.3, Y0 - .9)): _galon(g, x, y, h)
        g.kotak('polos', 2.1, Y0 - .75, 2.85, Y0 - .15, h, h + .95, (.86, .16, .10), .5, padat=True); g.tanda('ES KRIM', (2.1, Y0 - .77), (2.85, Y0 - .77), h + .3, h + .8, (.98, .96, .9), (.8, .1, .1), .01, 32)
        # poster calon wali kota di dinding samping dan tiang
        g.tanda('BANG JAGAD\nNOMOR 2\nLANJUTKAN TERANG', (B + .09, -1.6), (B + .09, .4), h + .7, h + 2.6, (.70, .06, .08), (1, .92, .4), .02, 96, bentuk='poster'); g.tanda('BU LESTARI\nNOMOR 1\nKOTA BERSIH', (B + .09, .8), (B + .09, 2.3), h + .9, h + 2.4, (.06, .34, .26), (1, 1, 1), .02, 96, bentuk='poster')
        # pangkalan ojek
        P0, P1 = 4.1, 8.1
        for x, y in ((P0, -3.4), (P1, -3.4), (P1, .2), (P0, .2)): g.kotak('polos', x - .06, y - .06, x + .06, y + .06, 0, 2.6, (.28, .22, .16), .5); g.tabrak([(x - .09, y - .09), (x + .09, y - .09), (x + .09, y + .09), (x - .09, y + .09)], 0, 2.5)
        g.pelana(P0, -3.4, P1, .2, 2.6, .8, 'genteng', (1., .74, .62), .35, True); g.tanda('PANGKALAN OJEK\nTAMAN MASJID', (P0 + .3, -3.84), (P1 - .3, -3.84), 2.4, 2.95, (.98, .74, .10), (.10, .10, .10), .04, 64)
        g.kotak('d_kayu', P0 + .3, -.45, P1 - .3, .05, .40, .47, (.52, .34, .20), bawah=True); [g.kotak('d_polos', x - .04, -.4, x + .04, 0, .03, .40, (.3, .24, .2)) for x in (P0 + .5, 6.1, P1 - .5)]; g.tabrak([(P0 + .3, -.40), (P1 - .3, -.40), (P1 - .3, .05), (P0 + .3, .05)], 0, .9)
    JK = (.06, .42, .22); g.orang(5.0, -.24, .03, -90, 'pria2', 'Sitting_Talking', JK, (.10, .11, .14)); g.orang(7.2, -.24, .03, -90, 'bapak', 'Sitting_Idle', JK, (.16, .14, .12))   # tukang ojek pangkalan menunggu
    for i, (x, j) in enumerate(((5.6, 'bebek'), (6.7, 'matic'), (7.8, 'matic'))): g.kendara(x, -5.0, 92, j)
    g.lampu(-5, Y0 - 1.2, 2.5, j=5.); g.lampu(-2.5, 1.6, 2.7, j=7.); g.lampu(6.1, -1.6, 2.4, j=4.)
    with g.di('dalam0'):
        g.lantai(A, Y0, B, Y1, h, 'd_ubin2', (.92, .88, .78)); g.langit(A, Y0, B, Y1, h + T - .06, 'd_polos', (.90, .90, .86)); [g.lampu_plafon(x, 1.4, h + T - .06, 1.2, .16) for x in (-5.6, -.8)]
        # meja kasir panjang di bawah jendela besar
        g.kotak('d_kayu', A + .75, Y0 + .10, -1.75, Y0 + .62, h, h + .96, (.58, .38, .22), padat=True); g.kotak('d_polos', A + .7, Y0 - .12, -1.7, Y0 + .66, h + .96, h + 1.0, (.90, .88, .82), bawah=True)
        for i, (x, c) in enumerate(((-6.9, (.85, .2, .12)), (-6.45, (.95, .75, .15)), (-6.0, (.2, .5, .25)), (-3.0, (.92, .5, .12)), (-2.6, (.3, .5, .8)))): silinder(g, x, Y0 + .30, h + 1.0, h + 1.26, .13, c, 10); silinder(g, x, Y0 + .30, h + 1.26, h + 1.31, .135, (.8, .8, .8), 10)
        g.kotak('d_polos', -5.35, Y0 + .18, -4.95, Y0 + .48, h + 1.0, h + 1.10, (.16, .17, .19)); g.layar((-5.0, Y0 + .30), (-5.3, Y0 + .30), h + 1.10, h + 1.30, (.45, .75, .45)); g.kotak('d_kayu', -4.5, Y0 + .16, -4.0, Y0 + .50, h + 1.0, h + 1.06, (.30, .20, .13))
        g.rak((A + .1, Y1 - .1), (-4.2, Y1 - .1), h, 2.3, .4, 5, isi='sembako'); g.rak((-4.0, Y1 - .1), (-.4, Y1 - .1), h, 2.3, .4, 5, isi='sembako'); g.rak((A + .1, -.9), (A + .1, 4.9), h, 2.3, .4, 5, isi='sembako'); g.rak((-3.4, 1.9), (-.2, 1.9), h, 1.5, .35, 3, isi='sembako'); g.rak((-.2, 1.95), (-3.4, 1.95), h, 1.5, .35, 3, isi='kosmetik')
        for x, y, z in ((.5, 5.2, 0), (1.15, 5.2, 0), (.5, 5.2, .16), (1.15, 5.2, .16), (.8, 5.2, .32), (1.9, 5.2, 0), (1.9, 5.2, .16)): _karung(g, x, y, h + z, (.90, .88, .80) if x < 1.5 else (.84, .74, .52))
        g.tabrak([(.1, 4.95), (2.3, 4.95), (2.3, 5.5), (.1, 5.5)], h, h + 1.); [_tabung_gas(g, x, y, h) for x in (2.2, 2.6) for y in (3.4, 3.8, 4.2)]; g.tabrak([(2.0, 3.2), (2.9, 3.2), (2.9, 4.4), (2.0, 4.4)], h, h + 1.)
        g.kotak('d_polos', 2.15, .4, 2.9, 1.9, h, h + 1.95, (.10, .22, .50), padat=True); g.tegak('d_nyala', (2.14, 1.8), (2.14, .5), h + .25, h + 1.75, (.62, .82, .90)); [g.kotak('d_barang', 2.05, .55 + i * .16, 2.13, .66 + i * .16, h + .35 + k * .36, h + .56 + k * .36, ((.85, .2, .1), (.95, .6, .1), (.2, .55, .25), (.9, .9, .85))[(i + k) % 4]) for i in range(8) for k in range(4)]
        g.tanda('BUKU UTANG\nJANGAN LUPA YA', (-1.3, Y0 + .09), (-.9, Y0 + .09), h + 1.4, h + 1.9, (.95, .90, .70), (.5, .1, .05), .02, 32, bentuk='kecil'); g.kursi(-5.4, -.6, h, -90, (.70, .16, .12))
    g.titik('masuk', .7, Y0 - 1.6, h, 90); g.titik('kasir', -4.3, Y0 + 1.15, h, -90); g.titik('pembeli', -4.3, Y0 - .75, h, 90); g.titik('antre', 1.6, Y0 - 3.6, .03, 130); g.titik('bu', -2.5, Y0 + 1.5, h, -140); g.titik('dalam', .4, .2, h, 90); g.titik('pangkalan', 6.1, -2.0, .03, -90); g.titik('motor', -2.2, -5.6, .03, -90); g.titik('jalan', .2, -5.7, .03, -90); g.titik('ormas1', -4.9, Y0 - .8, h, 90); g.titik('ormas2', -3.7, Y0 - .95, h, 100)
    g.ruangan('toko', -.4, 0., h); g.ruangan('belakang kasir', -4.3, -1.2, h); g.ruangan('pangkalan', 6.1, -2., .03)
def posko(g):
    """posko pemenangan: tenda, kursi plastik, meja, spanduk, sound, dan bendera warna"""
    MR, KN = (.70, .06, .08), (.96, .78, .16)
    with g.di('luar'):
        g.datar('paving', -8, -6.5, 8, 6.5, .03, (.92, .90, .88), .4)
        for x in (-6, 0, 6):
            for y in (-3, 4.5): g.kotak('polos', x - .06, y - .06, x + .06, y + .06, 0, 3.1, (.80, .80, .82), .5); g.tabrak([(x - .1, y - .1), (x + .1, y - .1), (x + .1, y + .1), (x - .1, y + .1)], 0, 3)
        for i in range(12):   # kain tenda belang
            x0, x1 = -6.3 + i * 1.05, -6.3 + (i + 1) * 1.05; C = MR if i % 2 else (.94, .93, .90)
            for a, b, z0, z1 in ((-3.4, .75, 3.0, 3.9), (.75, 4.9, 3.9, 3.0)): g.q('polos', [(x0, a, z0), (x1, a, z0), (x1, b, z1), (x0, b, z1)], C=C); g.q('polos', [(x0, b, z1 - .02), (x1, b, z1 - .02), (x1, a, z0 - .02), (x0, a, z0 - .02)], C=tuple(np.array(C) * .6))
            g.tegak('polos', (x0, -3.4), (x1, -3.4), 2.7, 3.0, C, .5)
        g.tanda('POSKO PEMENANGAN BANG JAGAD - NOMOR 2', (-6.2, -3.46), (6.2, -3.46), 3.02, 3.92, MR, (1, .92, .4), .04, 128); g.dinding((6.2, 4.7), (-6.2, 4.7), 0, 2.9, (), ('polos', (.72, .70, .66)), ('polos', (.88, .87, .84))); g.tanda('BANG JAGAD\nDEKAT DENGAN RAKYAT', (-5.6, 4.6), (-.8, 4.6), .7, 2.7, MR, (1, .92, .4), .02, 128, bentuk='poster'); g.tanda('LANJUTKAN TERANG!', (.6, 4.6), (5.6, 4.6), 1.2, 2.5, KN, MR, .02, 96)
        for i in range(8): x = -7.6 + i * 2.17; g.kotak('polos', x - .02, -6.2, x + .02, -6.16, 0, 3.2, (.7, .6, .45), .5) if abs(x) > 3.6 else None; g.tegak('polos', (x + .02, -6.18), (x + .75, -6.18), 2.3, 3.15, MR if i % 2 else KN, .5) if abs(x) > 3.6 else None; g.tegak('polos', (x + .75, -6.17), (x + .02, -6.17), 2.3, 3.15, MR if i % 2 else KN, .5) if abs(x) > 3.6 else None
    with g.di('dalam0'):
        g.meja(-3.2, 2.2, 2.4, .8, .03, .74, (.62, .44, .28)); [g.kotak('d_kain', -4.2 + i * .42, 2.05, -3.9 + i * .42, 2.4, .77, .77 + .08 * (1 + i % 3), KN if i % 2 else (.95, .94, .92)) for i in range(5)]
        for i in range(3):
            for k in range(3): g.kotak('d_kayu', 3.6 + i * .62, 3.6, 4.15 + i * .62, 4.2, .03 + k * .42, .43 + k * .42, (.66, .50, .32)) if k < 3 - i else None
        g.tabrak([(3.5, 3.5), (5.5, 3.5), (5.5, 4.3), (3.5, 4.3)], 0, 1.3)
        for x in (-1.4, -.6, .2, 1., 1.8): [g.kursi(x, y, .03, a, (.70, .10, .10)) for y, a in ((.2, -90), (1.2, -90))]
        g.kotak('d_polos', -5.7, -2.4, -5.0, -1.8, .03, 1.35, (.10, .10, .11), padat=True); g.kotak('d_polos', 5.0, -2.4, 5.7, -1.8, .03, 1.35, (.10, .10, .11), padat=True)
    g.lampu(0, .5, 2.8, j=8.)
    g.orang(-3.6, 2.95, .03, -90, 'pria2', 'Tunggu', MR, (.08, .08, .10)); g.orang(1., .28, .03, -90, 'bapak', 'Sitting_Talking', MR, (.1, .1, .12)); g.orang(.2, 1.28, .03, -90, 'pria1', 'Sitting_Idle', (.92, .92, .90), (.1, .1, .12))
    [g.kendara(-7.1 + i * .9, -4.6, 95, j) for i, j in enumerate(('matic', 'bebek', 'sport'))]
    g.titik('masuk', 0, -5.2, .03, 90); g.titik('jefri', 1.5, -4.5, .03, -90); g.ruangan('tenda', 0, -1., .03); g.titik('dalam', 0, -1., .03, 90)
BANGUN = {'toko': toko, 'posko': posko}
