"""Tempat untuk cerita: toko kelontong Bu Rohmah dengan pangkalan ojek di sebelahnya, dan posko pemenangan calon wali kota. Semua nama karangan."""
import numpy as np
from gedung import *
from gedung import silinder
LAHAN = {'toko': [(1145., -589.), -24., 17, 13, 240], 'posko': [(-304., 483.), 103., 16, 13, 240], 'bengkel': [(1241., -629.6), -22.6, 18, 14, 240], 'polsek': [(108.6, 30.1), -45.3, 18, 14, 240], 'st_cilegon': [(1110.99, -823.29), 158.4, 40, 13.2, 240], 'st_krenceng': [(-1252.38, 240.6), -178.1, 40, 13.2, 240], 'st_merak': [(-1412.79, 2219.92), -72.5, 40, 14.2, 240]}
GERBANG = {'toko': (.4, 9.), 'posko': (0., 7.), 'bengkel': (0., 11.), 'polsek': (0., 7.), 'st_cilegon': (0., 7.), 'st_krenceng': (0., 7.), 'st_merak': (0., 7.)}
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
def _ban(g, x, y, n, h=.05): [silinder(g, x, y, h + i * .17, h + .155 + i * .17, .30, (.06, .06, .065), 14) for i in range(n)]; g.tabrak([(x - .28, y - .28), (x + .28, y - .28), (x + .28, y + .28), (x - .28, y + .28)], 0, 1.)
def bengkel(g):
    """bengkel dua lubang: kiri servis dan modif, kanan ruang cat; motor bekas dijual di depan"""
    T = 3.9; CL, OR, HT = (.86, .87, .86), (.88, .40, .06), (.14, .15, .17); lu, dl = ('polos', CL), ('d_polos', (.80, .82, .82)); A, B, Y0, Y1 = -8.4, 8.4, -.8, 6.6; h = .05
    with g.di('luar'):
        g.datar('trotoar', -9, -7, 9, 7, .03, (.80, .80, .79), .45)
        g.dinding((A, Y0), (B, Y0), 0, T, [(1.0, 7.4, 0, 3.0, 'lubang'), (8.6, 13.4, 0, 3.0, 'lubang'), (14.2, 16.0, 1.0, 2.2, 'jendela')], lu, dl, bingkai=HT); g.dinding((B, Y0), (B, Y1), 0, T, [(4.8, 6.8, 1.4, 2.5, 'jendela')], lu, dl, bingkai=HT); g.dinding((B, Y1), (A, Y1), 0, T, (), lu, dl); g.dinding((A, Y1), (A, Y0), 0, T, (), lu, dl)
        g.kotak('polos', A - .15, Y0 - .15, B + .15, Y1 + .15, T, T + .2, (.55, .56, .57), .5, bawah=True); g.kotak('polos', A - .1, Y0 - .22, B + .1, Y0 - .05, T - .65, T + 1.25, HT, .5); g.tanda('BENGKEL CAK MONO\nSERVIS - CAT - MODIF', (A + .4, Y0 - .24), (B - .4, Y0 - .24), T - .55, T + 1.15, HT, (1, .62, .10), .04, 128)
        for x0, x1 in ((A + 1.0, A + 7.4), (A + 8.6, A + 13.4)): g.kotak('polos', x0, Y0 - .04, x1, Y0 + .16, 2.72, 3.0, (.62, .64, .66), .5, bawah=True)   # gulungan pintu
        for s in (A + .55, A + 8.0): g.kotak('polos', s - .1, Y0 - .24, s + .1, Y0 - .15, .3, 3.0, OR, .5)
        _ban(g, -8.2, -2.2, 4, .03); _ban(g, -7.5, -2.2, 3, .03); _ban(g, -7.85, -2.85, 2, .03)
        g.kotak('polos', 6.7, -6.55, 6.8, -6.45, 0, 2.3, (.4, .4, .42), .5); g.tanda('MOTOR BEKAS\nBISA NEGO', (5.7, -6.56), (7.8, -6.56), 1.5, 2.4, (.96, .80, .14), (.10, .10, .10), .04, 64)
    for x, j in ((5.4, 'sport'), (6.5, 'matic'), (7.6, 'bebek')): g.kendara(x, -3.6, 95, j)
    g.lampu(-4.2, 2.6, 3.3, j=8.); g.lampu(2.6, 2.6, 3.3, j=7.); g.lampu(0, -3., 3.2, j=6.)
    with g.di('dalam0'):
        g.lantai(A, Y0, B, Y1, h, 'd_polos', (.46, .47, .47)); g.langit(A, Y0, B, Y1, T - .06, 'd_polos', (.84, .85, .85)); [g.lampu_plafon(x, y, T - .06, 1.5, .2) for x in (-5.6, -2.6, 2.4) for y in (1.2, 4.4)]
        g.dinding((-.2, Y0), (-.2, Y1), h, T - .06, [(2.2, 4.2, 0, 2.4, 'lubang')], dl, dl, .12, HT)
        for y in (.6, 3.6): g.datar('d_polos', -7.2, y, -1.6, y + .09, h + .006, (.92, .74, .10))
        # dinding perkakas, meja kerja, laci, dongkrak, drum oli
        g.meja(-5.6, 6.05, 3.6, .8, h, .86, (.40, .30, .22), panel=True); g.kotak('d_polos', -7.4, 6.46, -3.8, 6.52, 1.35, 2.75, (.20, .32, .44))
        for i in range(12): x = -7.2 + i * .29; g.kotak('d_polos', x, 6.42, x + .05, 6.46, 1.55 + (i % 3) * .1, 2.1 + (i * 5 % 4) * .12, (.78, .79, .80) if i % 3 else (.80, .14, .08))
        g.kotak('d_polos', -3.3, 5.7, -2.5, 6.4, h, h + 1.05, (.74, .10, .06), padat=True); [g.kotak('d_polos', -3.2, 5.66, -2.6, 5.70, h + .12 + i * .23, h + .28 + i * .23, (.86, .16, .10)) for i in range(4)]
        [silinder(g, x, y, h, h + .86, .28, c, 14) for x, y, c in ((-8.0, 5.9, (.10, .24, .46)), (-8.0, 5.2, (.10, .24, .46)), (-8.0, 4.5, (.62, .12, .06)))]; g.tabrak([(-8.35, 4.2), (-7.7, 4.2), (-7.7, 6.3), (-8.35, 6.3)], 0, 1.); _ban(g, -1.0, 6.0, 5); _ban(g, -1.0, 5.3, 4)
        # ruang cat: tirai plastik, kaleng cat, rak
        for i in range(10): g.tegak('d_polos', (4.9, .2 + i * .6), (4.9, .72 + i * .6), .3, 3.2, (.74, .84, .90) if i % 2 else (.82, .88, .92)) if i < 6 else None
        g.rak((8.25, 6.4), (8.25, 2.2), h, 2.0, .4, 4, isi='sembako'); [silinder(g, 1.0 + i * .42, 6.1, h, h + .32, .16, c, 12) for i, c in enumerate(((.80, .06, .04), (.95, .60, .05), (.06, .28, .62), (.08, .44, .20), (.90, .90, .88), (.05, .05, .06)))]; g.tabrak([(.7, 5.9), (3.4, 5.9), (3.4, 6.4), (.7, 6.4)], 0, .5)
        g.meja(6.6, .5, 1.6, .7, h, .78, (.50, .36, .24)); g.kursi(6.6, 1.15, h, -90, (.12, .12, .14)); g.tanda('DILARANG NGUTANG\nKECUALI KENAL', (5.4, 6.5), (7.4, 6.5), 1.7, 2.6, (.95, .93, .84), (.6, .1, .05), .02, 48, bentuk='kecil')
    g.orang(-5.4, 5.35, h, 90, 'pria1', 'Kerja', (.12, .20, .34), (.10, .12, .18)); g.orang(6.6, 1.15, h, -90, 'bapak', 'Sitting_Idle', (.70, .32, .08), (.10, .10, .12)); g.orang(-.9, -1.9, .03, -60, 'pria2', 'Pinggang', (.12, .20, .34), (.10, .12, .18))
    g.titik('masuk', 0, -5.4, .03, 90); g.titik('servis', -4.3, 2.1, h, 90); g.titik('cat', 2.5, 2.2, h, 90); g.titik('dalam', -2.0, 1.0, h, 90); g.titik('mono', -.9, -1.9, .03, -60); g.titik('keluar', -4.2, -4.4, .03, -90); g.ruangan('servis', -4.3, 2.1, h); g.ruangan('cat', 2.5, 2.2, h)
def polsek(g):
    """pos polisi bundaran: meja jaga, bangku tunggu, satu ruang tahanan kecil"""
    h, T = .2, 3.2; CL, CK = (.92, .91, .86), (.34, .22, .12); lu, dl = ('polos', CL), ('d_polos', (.92, .92, .88)); A, B, Y0, Y1 = -7., 7., -.6, 6.2
    with g.di('luar'):
        g.datar('paving', -9, -7, 9, 7, .03, (.90, .89, .86), .4)
        g.dinding((A, Y0), (B, Y0), 0, h + T, [(1.0, 3.4, h + .9, h + 2.3, 'jendela'), (6.0, 7.8, h, h + 2.3, 'lubang'), (9.6, 12.6, h + .9, h + 2.3, 'jendela')], lu, dl, bingkai=CK); g.dinding((B, Y0), (B, Y1), 0, h + T, (), lu, dl); g.dinding((B, Y1), (A, Y1), 0, h + T, (), lu, dl); g.dinding((A, Y1), (A, Y0), 0, h + T, [(2.0, 4.4, h + .9, h + 2.3, 'jendela')], lu, dl, bingkai=CK)
        g.tegak('polos', (A, Y0 - .02), (A + 6.0, Y0 - .02), h, h + .6, CK, .5); g.tegak('polos', (A + 7.8, Y0 - .02), (B, Y0 - .02), h, h + .6, CK, .5)
        g.pelana(A, Y0, B, Y1, h + T, 1.9, 'genteng', (.80, .56, .46), .7, True); g.kotak('polos', -3., Y0 - 2.6, 3., Y0, h + 2.7, h + 2.95, CK, .5, bawah=True); g.tanda('POS POLISI BUNDARAN', (-2.9, Y0 - 2.62), (2.9, Y0 - 2.62), h + 2.5, h + 3.15, (.10, .16, .30), (1, .86, .34), .04, 96)
        for x in (-2.8, 2.8): g.kotak('polos', x - .1, Y0 - 2.5, x + .1, Y0 - 2.3, 0, h + 2.7, CL, .5); g.tabrak([(x - .13, Y0 - 2.53), (x + .13, Y0 - 2.53), (x + .13, Y0 - 2.27), (x - .13, Y0 - 2.27)], 0, 2.6)
        g.lantai(-3., Y0 - 2.6, 3., Y0, h, 'plaza', (.80, .76, .70), tebal=h, tepi=(.5, .46, .4), k=.5); g.pijak(-3., Y0 - 3.2, 3., Y0 - 2.6, .03, h); [g.benda('perdu', x, -1.4, 0., x * 30, .7) for x in (-6., -4.6, 4.6, 6.)]
    g.lampu(0, -2., 2.7, j=5.); g.lampu(-2.5, 2.6, 2.8, j=7.); g.lampu(4.6, 3., 2.8, j=5.)
    with g.di('dalam0'):
        g.lantai(A, Y0, B, Y1, h, 'd_ubin2', (.86, .86, .82)); g.langit(A, Y0, B, Y1, h + T - .06, 'd_polos', (.92, .92, .90)); [g.lampu_plafon(x, 2.6, h + T - .06, 1.2, .3) for x in (-4., .2, 5.)]
        g.kotak('d_kayu', -5.4, 2.6, -1.8, 3.2, h, h + 1.0, (.46, .30, .18), padat=True); g.layar((-3.4, 3.0), (-4.0, 3.0), h + 1.02, h + 1.36, (.20, .40, .60)); g.kursi(-3.6, 3.9, h, -90, (.12, .12, .14)); g.tanda('LAPOR 24 JAM\nTIDAK DIPUNGUT BIAYA', (-5.6, 6.09), (-1.8, 6.09), h + 1.6, h + 2.5, (.10, .16, .30), (1, 1, 1), .02, 96); g.rak((A + .1, 3.4), (A + .1, 6.), h, 1.9, .35, 4)
        g.kotak('d_kayu', .3, 5.4, 2.6, 5.8, h + .38, h + .45, (.5, .34, .2), bawah=True); g.tabrak([(.3, 5.4), (2.6, 5.4), (2.6, 5.8), (.3, 5.8)], h, h + .9)
        g.dinding((3.2, Y0), (3.2, 1.6), h, h + T - .06, (), dl, dl, .12); g.dinding((3.2, 4.6), (3.2, Y1), h, h + T - .06, (), dl, dl, .12); [g.kotak('d_polos', 3.18, 1.6 + i * .15, 3.22, 1.64 + i * .15, h, h + 2.6, (.22, .23, .25)) for i in range(21)]; g.tabrak([(3.2, 1.6), (3.2, 4.6)], h, h + 2.6, False)   # jeruji
        g.kotak('d_polos', 4.6, 5.3, 6.8, 6.0, h, h + .45, (.62, .62, .60), padat=True)
    COK = (.42, .33, .20); g.orang(-3.6, 3.9, h, -90, 'bapak', 'Sitting_Idle', COK, (.22, .16, .10)); g.orang(1.9, .3, h, -100, 'pria1', 'Tunggu', COK, (.22, .16, .10)); g.orang(5.4, 5.05, h, -90, 'pria2', 'Sitting_Idle', (.86, .42, .06), (.10, .10, .12))
    g.titik('masuk', 0, -5.6, .03, 90); g.titik('lepas', 0, -4.6, .03, -90); g.titik('dalam', 0, 1.0, h, 90); g.ruangan('depan', -1., 1.2, h)
ST = {'st_cilegon': ('STASIUN KOTA BAJA', 13.2), 'st_krenceng': ('STASIUN KRENCENG', 13.2), 'st_merak': ('STASIUN MERAK', 14.2)}   # nama papan, dalam lahan
def stasiun(g):
    """stasiun kecil di pinggir rel: balai tunggu dan loket di depan, peron beratap di belakang. Rel ada 1,8 m di belakang lahan"""
    nama, D = ST[g.n]; h, T = .62, 3.7; CL, HJ, KU = (.93, .91, .84), (.08, .30, .34), (.86, .46, .10); lu, dl = ('polos', CL), ('d_polos', (.93, .92, .88)); A, B = -9., 9.; Yp, Yb = D / 2 - .25, D / 2 - 4.0; Y0 = -D / 2 + 3.4
    with g.di('luar'):
        g.datar('paving', -20, -D / 2, 20, Yb, .03, (.88, .86, .82), .4)
        # peron: lantai menerus dari balai sampai tepi rel, garis kuning, tangga di dua ujung
        g.lantai(-17, Yb, 17, Yp, h, 'd_ubin2', (.74, .73, .70), tebal=h, tepi=(.62, .60, .55)); g.datar('polos', -17, Yp - .75, 17, Yp - .60, h + .01, (.95, .74, .08), .5)
        for s in (1, -1):
            x0, x1 = 17., 19.4
            with g.geser(0, Yb + 1.9, 0): Q = [(s * x0, -1.5, h), (s * x1, -1.5, .03), (s * x1, 1.5, .03), (s * x0, 1.5, h)]; g.q('d_ubin2', Q if s > 0 else Q[::-1], C=(.70, .69, .66)); [g.q('d_polos', [(s * x0, y, 0), (s * x1, y, 0), (s * x1, y, .03), (s * x0, y, h)][::k], C=(.55, .54, .5)) for y, k in ((-1.5, s), (1.5, -s))]
            with g.geser(s * x0, Yb + 1.9, 90 if s < 0 else -90): g.pijak(-1.5, 0, 1.5, x1 - x0, h, .03)
            g.rel((s * 16.95, Yb + .05, h), (s * 16.95, Yb + .4, h), KU); g.rel((s * 16.95, Yb + 3.4, h), (s * 16.95, Yp - .05, h), KU); g.tabrak([(s * 16.95, Yb + 3.4), (s * 16.95, Yp)], h, h + 1.2, False); g.rel((s * 9.1, Yb + .06, h), (s * 16.95, Yb + .06, h), KU); g.tabrak([(s * 9.1, Yb + .06), (s * 16.95, Yb + .06)], 0, h + 1.2, False)
        # balai
        g.dinding((A, Y0), (B, Y0), 0, h + T, [(1.0, 4.4, h + .9, h + 2.6, 'jendela'), (7.0, 11.0, h, h + 2.9, 'lubang'), (13.6, 17.0, h + .9, h + 2.6, 'jendela')], lu, dl, bingkai=HJ); g.dinding((B, Y0), (B, Yb), 0, h + T, (), lu, dl); g.dinding((B, Yb), (A, Yb), 0, h + T, [(1.0, 3.6, h + .9, h + 2.6, 'jendela'), (6.6, 11.4, h, h + 2.9, 'lubang'), (14.4, 17.0, h + .9, h + 2.6, 'jendela')], lu, dl, bingkai=HJ); g.dinding((A, Yb), (A, Y0), 0, h + T, (), lu, dl)
        for a, b in ((A, A + 7.0), (A + 11.0, B)): g.tegak('polos', (a, Y0 - .09), (b, Y0 - .09), 0, h + .55, HJ, .5); g.tegak('polos', (b, Yb + .09), (a, Yb + .09), h, h + .55, HJ, .5)
        g.pelana(A, Y0, B, Yb, h + T, 1.9, 'genteng', (.86, .52, .40), .7, True)
        g.kotak('polos', -4.2, Y0 - 2.7, 4.2, Y0, h + 3.0, h + 3.2, HJ, .5, bawah=True); g.tanda(nama, (-4.1, Y0 - 2.72), (4.1, Y0 - 2.72), h + 2.92, h + 3.72, HJ, (1, .97, .88), .05, 128)
        for x in (-3.9, 3.9): g.kotak('polos', x - .13, Y0 - 2.6, x + .13, Y0 - 2.34, 0, h + 3.0, CL, .5); g.tabrak([(x - .15, Y0 - 2.62), (x + .15, Y0 - 2.62), (x + .15, Y0 - 2.32), (x - .15, Y0 - 2.32)], 0, 3)
        g.lantai(-4., Y0 - 1.5, 4., Y0, h, 'plaza', (.80, .76, .70), tebal=h, tepi=(.5, .46, .4), k=.5); g.q('plaza', [(-2.6, Y0 - 3.1, .035), (2.6, Y0 - 3.1, .035), (2.6, Y0 - 1.5, h), (-2.6, Y0 - 1.5, h)], [(-1.3, 0), (1.3, 0), (1.3, -.9), (-1.3, -.9)], (.74, .70, .64)); g.pijak(-2.6, Y0 - 3.1, 2.6, Y0 - 1.5, .03, h)
        for s in (-1, 1): g.rel((s * 2.7, Y0 - 3.1, .03), (s * 2.7, Y0 - 1.5, h), KU); g.rel((s * 2.7, Y0 - 1.5, h), (s * 4.0, Y0 - 1.5, h), KU); g.tabrak([(s * 2.7, Y0 - 3.1), (s * 2.7, Y0 - 1.5), (s * 4., Y0 - 1.5), (s * 4., Y0)], 0, 1.7, False)
        # atap peron: tiang baja bersayap
        P = [(-16.6, Yb + .9, h + 3.95), (16.6, Yb + .9, h + 3.95), (16.6, Yp - .1, h + 3.45), (-16.6, Yp - .1, h + 3.45)]; g.q('seng', P, C=(.66, .30, .20)); g.q('seng', P[::-1], C=(.62, .62, .60)); g.tegak('polos', (16.6, Yp - .1), (-16.6, Yp - .1), h + 3.22, h + 3.47, HJ, .5)
        for x in np.arange(-15, 15.1, 5.): g.kotak('polos', x - .08, Yb + 1.62, x + .08, Yb + 1.78, h, h + 3.8, HJ, .5); g.kotak('polos', x - .05, Yb + .95, x + .05, Yp - .2, h + 3.30, h + 3.44, HJ, .5, bawah=True); g.tabrak([(x - .1, Yb + 1.6), (x + .1, Yb + 1.6), (x + .1, Yb + 1.8), (x - .1, Yb + 1.8)], h, h + 3)
        for x in (-10.4, 10.4): g.tanda(nama.replace('STASIUN ', ''), (x + 1.3, Yb + 1.5), (x - 1.3, Yb + 1.5), h + 2.5, h + 3.05, HJ, (1, 1, 1), .04, 64, dua=True)
        for x in (-14.5, 14.5): g.benda('perdu', x, Y0 + .4, 0., x * 20, .9)
        [g.benda('bangku', x, Yb + .75, h, 0) for x in (-13.4, 13.4)]
    g.lampu(0, Y0 - 1.6, h + 2.8, j=6.); g.lampu(-4.5, (Y0 + Yb) / 2, h + 3.2, j=8.); g.lampu(4.5, (Y0 + Yb) / 2, h + 3.2, j=8.); [g.lampu(x, Yb + 2., h + 3.1, j=8.) for x in (-12., -4., 4., 12.)]
    with g.di('dalam0'):
        ym = (Y0 + Yb) / 2; g.lantai(A, Y0, B, Yb, h, 'd_ubin2', (.86, .84, .78)); g.langit(A, Y0, B, Yb, h + T - .06, 'd_polos', (.94, .94, .91)); [g.lampu_plafon(x, ym, h + T - .06, 1.3, .3) for x in (-5.6, 0., 5.6)]
        g.kotak('d_kayu', 5.4, Y0 + .3, 5.9, Yb - .3, h, h + 1.05, (.46, .32, .20), padat=True); g.q('kaca_ruang', [(5.62, Yb - .3, h + 1.05), (5.62, Y0 + .3, h + 1.05), (5.62, Y0 + .3, h + 2.3), (5.62, Yb - .3, h + 2.3)]); g.tanda('LOKET', (5.40, Yb - .7), (5.40, Y0 + .7), h + 2.35, h + 2.85, HJ, (1, 1, 1), .03, 64); g.kursi(6.6, ym, h, 180, (.12, .12, .14)); g.layar((6.05, ym + .2), (6.05, ym - .3), h + 1.06, h + 1.4)
        g.tanda('JADWAL KERETA\nKOTA BAJA  06.00 09.00 12.00 15.00 18.00\nKRENCENG KE MERAK  06.30 09.30 12.30 15.30 18.30\nMERAK  07.30 10.30 13.30 16.30 19.30\nKRENCENG KE KOTA BAJA  08.30 11.30 14.30 17.30', (A + .09, Y0 + .3), (A + .09, Yb - .3), h + 1.25, h + 2.95, (.06, .10, .12), (1, .80, .30), .03, 200, bentuk='kecil')
        for x in (-7.4, -5.6, -3.8):
            for k in range(3): g.kursi(x + (k - 1) * .56, Yb - .55, h, -90, (.10, .34, .40))
        g.kotak('d_polos', -2.95, Y0 + .25, -2.45, Y0 + .7, h, h + .7, (.30, .34, .36), padat=True)
    g.orang(6.6, ym, h, 180, 'wanita2', 'Sitting_Idle', (.08, .30, .34), (.08, .09, .12)); g.orang(-5.6, Yb - .55, h, -90, 'bapak', 'Sitting_Idle', (.62, .60, .52), (.14, .12, .12)); g.orang(-3.24, Yb - .55, h, -90, 'wanita1', 'Sitting_Talking', (.52, .20, .30), (.10, .10, .14)); g.orang(7.2, Yb + 2.2, h, 90, 'pria2', 'Tunggu', (.14, .30, .50), (.10, .12, .16)); g.orang(-8.2, Yb + 2.3, h, 60, 'pria1', 'Hp', (.70, .68, .62), (.12, .12, .14))
    g.titik('masuk', 0, -D / 2 + .3, .03, 90); g.titik('loket', 4.6, ym, h, 0); g.titik('peron', 1., Yb + 1.4, h, 90); g.titik('naik', 0, Yp - 1.0, h, 90); g.ruangan('balai', 0, ym, h); g.ruangan('peron', 1., Yb + 2., h)
BANGUN = {'toko': toko, 'posko': posko, 'bengkel': bengkel, 'polsek': polsek, **{n: stasiun for n in ST}}
