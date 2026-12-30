"""Tempat-tempat yang bisa dimasuki pemain. Letaknya dari peta terbuka; bentuk, isi, dan nama toko/sekolah karangan."""
import numpy as np, susut, merak, kawasan as kws
from gedung import Gd, blok, isi_ruang, tiang_bendera, pagar_keliling, kios, lapangan, KREM, PUTIH, ABU, KAYU, KAYU2, STN, HTM, SERAGAM
KRM = (.86, .82, .72)
# nama: [pusat (x, y), sudut sumbu x (derajat), lebar, dalam, jarak muat]
LAHAN = {'rumah': [(1112.8, -559.5), 76.4, 13, 21, 260], 'tk': [(1153.5, -536.5), -103.6, 24, 24, 260], 'sd': [(1099.5, -519.), 73., 38, 52, 280], 'smp': [(1212., -790.), -100., 44, 62, 300], 'sma': [(962., -716.), -16., 56, 40, 300], 'untirta': [susut.titik(-1228., 1746.), 124.5, 58, 92, 360], 'mall': [susut.titik(2966., -1320.), -6.1, 52, 172, 460]}
import cerita; LAHAN.update(merak.LAHAN | cerita.LAHAN); GERBANG, JALAN_TAMBAH, dermaga, dasar = merak.GERBANG | cerita.GERBANG, merak.JALAN_TAMBAH, merak.tepi_dermaga, merak.dasar
def lukisan(g, x, y, h, s, w=.72, t=.46):
    """lukisan gunung kecil berbingkai di dinding; s = sisi muka (-1 = menghadap -y)"""
    a, b = (x - w / 2, x + w / 2) if s < 0 else (x + w / 2, x - w / 2); y0, y1 = sorted((y, y + s * .03)); g.kotak('d_kayu', x - w / 2 - .04, y0, x + w / 2 + .04, y1, h - .04, h + t + .04, KAYU2)
    L = lambda k, z0, z1, u0, u1, C: g.tegak('d_polos', (a + (b - a) * u0, y + s * (.032 + k * .002)), (a + (b - a) * u1, y + s * (.032 + k * .002)), h + t * z0, h + t * z1, C)
    L(0, 0, 1, 0, 1, (.62, .78, .88)); L(1, .30, .62, .10, .52, (.40, .55, .62)); L(1, .30, .74, .52, .86, (.34, .49, .58)); L(2, 0, .34, 0, 1, (.36, .56, .30)); L(3, .0, .16, .42, .60, (.74, .66, .48)); L(1, .74, .86, .22, .30, (.98, .86, .45))
def rumah(g):
    """rumah awal tokoh utama: teras, ruang tamu, dua kamar, dapur, kamar mandi"""
    T, h = 3.1, .25; CL, CD, LS = (.80, .86, .80), (.90, .91, .86), (.34, .20, .13); W = 6.2; dl = ('d_polos', CD); lu = ('polos', CL)
    with g.di('luar'):
        g.datar('trotoar', -W, -10.2, W, 10.2, .03, (.95, .94, .92), .45)
        for a, b, t in (((W + .15, -10.2), (W + .15, 10.2), 1.7), ((W + .15, 10.2), (-W - .15, 10.2), 1.9), ((-W - .15, 10.2), (-W - .15, -10.2), 1.7), ((-W - .15, -10.2), (.9, -10.2), .8)): g.dinding(a, b, 0, t, (), lu, lu, .14); d = np.subtract(b, a) / np.hypot(*np.subtract(b, a)); n = np.array([-d[1], d[0]]) * .1; g.q('polos', [(*np.array(a) - n, t), (*np.array(b) - n, t), (*np.array(b) + n, t), (*np.array(a) + n, t)], C=LS)
        W_ = lambda x, z: [*g.lok(x, -10.2), z]; [g.J.pipa('luar', 'polos', [W_(x, .8), W_(x, 1.45)], .014, 3, (*LS, 1)) for x in np.arange(-W, .9, .24)]; g.J.pipa('luar', 'polos', [W_(-W, 1.4), W_(.9, 1.4)], .025, 4, (*LS, 1)); g.tabrak([(-W, -10.2), (.9, -10.2)], 0, 2, False)
        for x in (.9, 5.9): g.kotak('polos', x - .2, -10.4, x + .2, -10., 0, 1.75, CL, .5); g.kotak('polos', x - .25, -10.45, x + .25, -9.95, 1.75, 1.86, LS, .5); g.tabrak([(x - .2, -10.4), (x + .2, -10.4), (x + .2, -10.), (x - .2, -10.)], 0, 2.4)
        g.rel((5.65, -10.0, .05), (5.65, -5.6, .05), LS, 16, 1.4); g.tabrak([(5.65, -10.0), (5.65, -5.6)], 0, 2, False)
        g.dinding((-W, -3.5), (W, -3.5), 0, h + T, [(1.0, 3.9, h + .75, h + 2.15, 'jendela'), (4.8, 6.0, h, h + 2.15, 'pintu'), (8.3, 10.6, h + .8, h + 2.15, 'jendela')], lu, dl, bingkai=LS); g.dinding((W, -3.5), (W, 9.7), 0, h + T, [(5.6, 7.6, h + 1., h + 2.1, 'jendela')], lu, dl, bingkai=LS); g.dinding((W, 9.7), (-W, 9.7), 0, h + T, [(8.8, 10.8, h + 1.05, h + 2.1, 'jendela')], lu, dl, bingkai=LS); g.dinding((-W, 9.7), (-W, -3.5), 0, h + T, (), lu, dl)
        g.tegak('polos', (-W, -3.59), (-1.3, -3.59), h, h + .6, (.45, .36, .28), .5); g.tegak('polos', (-.1, -3.59), (W, -3.59), h, h + .6, (.45, .36, .28), .5)
        g.pelana(-W, -3.5, W, 9.7, h + T, 2.7, 'genteng', (1., .80, .70), .7, True); g.kotak('polos', -W, -6.3, 1.0, -3.4, h + T - .35, h + T - .15, (.88, .88, .84), .5, bawah=True); g.kotak('polos', -W - .1, -6.45, 1.1, -6.25, h + T - .5, h + T - .05, LS, .5, bawah=True)
        for x in (-W + .3, .75): g.kotak('polos', x - .13, -6.25, x + .13, -5.99, 0, h + T - .35, CL, .5); g.kotak('polos', x - .18, -6.3, x + .18, -5.94, 0, 1., (.45, .36, .28), .5); g.tabrak([(x - .18, -6.3), (x + .18, -6.3), (x + .18, -5.94), (x - .18, -5.94)], 0, 3)
        g.lantai(-W, -6.2, 1.0, -3.5, h, 'plaza', (.86, .70, .58), tebal=h, tepi=(.55, .42, .34), k=.5); g.pijak(-W, -6.8, 1.0, -6.2, .03, h); g.pijak(1.0, -4.6, 1.6, -3.5, h)
        for x, a in ((-4.9, -70), (-3.5, -110)): g.kursi(x, -4.2, h, a, (.45, .24, .12))
        g.meja(-4.2, -4.3, .5, .5, h, .5, KAYU2)
        for x in (-5.8, .2): g.kotak('polos', x - .17, -5.8, x + .17, -5.46, h, h + .35, (.60, .28, .18), .5); g.benda('perdu', x, -5.63, h + .3, 20, .55)
        [g.benda('perdu', x, -9.5, 0., x * 40, .7) for x in (-5.4, -4.2, -2.8, -1.5, -.2)]; g.benda('palem_kecil', -5.2, -8.1, 0., 0, .75); g.tanda('No. 17', (-.45, -3.6), (.35, -3.6), h + 2.3, h + 2.55, (.12, .20, .16), tebal=.02, u=32)
    g.kendara(3.4, -5.4, 90, 'bebek'); g.lampu(-2.5, -5, 2.6, j=4.); g.lampu(0, 2, 2.6, j=4.)
    with g.di('dalam0'):
        g.lantai(-W, -3.5, W, 9.7, h, 'd_ubin2', (.90, .86, .78)); g.langit(-W, -3.5, W, 9.7, h + T - .1, 'd_polos', (.92, .92, .90)); dd = lambda p, q, b=(): g.dinding(p, q, h, h + T - .1, b, dl, dl, .12, LS)
        dd((.2, -3.5), (.2, 9.7), [(3.0, 4.1, 0, 2.1, 'pintu'), (5.9, 7.0, 0, 2.1, 'pintu'), (10.7, 11.75, 0, 2.05, 'pintu')]); dd((.2, 1.1), (W, 1.1)); dd((.2, 6.1), (W, 6.1)); dd((3.0, 6.1), (3.0, 9.7)); dd((-W, 2.), (.2, 2.), [(2.4, 5.2, 0, 2.3, 'lubang')])
        [g.lampu_plafon(x, y, h + T - .1, .4, .4) for x, y in ((-3, -.8), (-3, 5.6), (3.2, -1.2), (3.2, 3.6), (1.6, 7.9))]
        # ruang tamu
        g.kotak('d_kain', -W + .12, -2.6, -W + .95, .6, h + .12, h + .42, (.42, .20, .16), padat=True); g.kotak('d_kain', -W + .12, -2.6, -W + .35, .6, h + .42, h + .85, (.36, .17, .14)); [g.kotak('d_kain', -W + .12, y, -W + .95, y + .16, h + .12, h + .60, (.36, .17, .14)) for y in (-2.76, .6)]; g.bayang(-W, -2.8, -W + .95, .8, h); g.meja(-4.2, -1., .6, 1.2, h, .42, KAYU2); g.datar('d_kain', -5.0, -2.2, -2.9, .2, h + .01, (.30, .36, .42)); g.kotak('d_kayu', -.35, -3.0, .05, -1.1, h, h + .5, KAYU2, padat=True); g.layar((.02, -1.4), (.02, -2.7), h + .62, h + 1.36, (.05, .14, .24)); lukisan(g, -5.0, 1.94, h + 1.45, -1)
        # kamar pemain
        g.kotak('d_kayu', 4.2, -3.2, 6.05, -1.0, h, h + .35, KAYU2, padat=True); g.kotak('d_kain', 4.25, -3.15, 6.0, -1.05, h + .35, h + .52, (.88, .88, .85)); g.kotak('d_kain', 4.25, -2.6, 6.0, -1.05, h + .4, h + .56, (.10, .26, .50)); g.kotak('d_kain', 4.6, -3.1, 5.6, -2.75, h + .52, h + .64, (.94, .94, .92)); g.bayang(4.2, -3.2, 6.05, -1.0, h); g.lemari(4.6, .5, 6.05, 1.0, h, 1.95, KAYU2); g.meja(2.75, .72, 1.3, .6, h, .74, KAYU); g.kursi(2.75, .05, h, 90, (.12, .12, .14)); g.kotak('d_polos', 2.5, .75, 3.0, .78, h + .78, h + 1.06, HTM); g.layar((2.53, .74), (2.97, .74), h + .8, h + 1.04, (.20, .40, .62)); lukisan(g, 3.6, 1.04, h + 1.45, -1)
        # kamar orang tua
        g.kotak('d_kayu', 4.0, 2.4, 6.05, 4.4, h, h + .4, KAYU2, padat=True); g.kotak('d_kain', 4.05, 2.45, 6.0, 4.35, h + .4, h + .6, (.55, .30, .34)); [g.kotak('d_kain', 5.45, y, 5.9, y + .7, h + .6, h + .72, (.94, .92, .88)) for y in (2.6, 3.5)]; g.bayang(4.0, 2.4, 6.05, 4.4, h); g.lemari(1.4, 5.5, 3.4, 6.0, h, 2.0, (.45, .28, .16))
        # dapur & ruang makan
        g.meja(-2.4, 4.8, 1.0, 1.7, h, .74, KAYU); [g.kursi(-2.4 + sx * .72, 4.8 + y, h, 180 if sx > 0 else 0, KAYU2) for sx in (-1, 1) for y in (-.42, .42)]; g.kotak('d_ubin2', -W + .1, 5.6, -W + .7, 9.6, h, h + .86, (.80, .82, .80), padat=True); g.kotak('d_ubin2', -W + .7, 9.0, -1.2, 9.6, h, h + .86, (.80, .82, .80), padat=True); g.kotak('d_polos', -W + .16, 6.6, -W + .62, 7.3, h + .86, h + .96, (.14, .14, .15)); g.kotak('d_polos', -.75, 8.95, -.05, 9.6, h, h + 1.65, (.78, .82, .84), padat=True); g.rak((-2.35, 9.62), (-1.0, 9.62), h + 1.3, .8, .3, 2, isi='sembako', padat=False)
        # kamar mandi
        g.datar('d_ubin2', .27, 6.17, 2.93, 9.63, h + .008, (.62, .78, .84)); g.kotak('d_ubin2', 1.9, 8.6, 2.9, 9.6, h, h + .75, (.55, .72, .80), padat=True); g.datar('d_polos', 2.0, 8.7, 2.8, 9.5, h + .70, (.40, .62, .70)); g.kotak('d_polos', 2.2, 6.4, 2.75, 6.9, h, h + .4, (.95, .95, .95), padat=True)
    [g.ruangan(*z, h) for z in (('tamu', -3., -.5), ('makan', -4.2, 7.), ('kamar pemain', 2.8, -1.), ('kamar orang tua', 2., 3.6), ('kamar mandi', 1.2, 8.), ('teras', -2.5, -5.))]; g.ruangan('garasi', 3.4, -8., .03)
    g.orang(-3.3, 4.4, h, 0, 'wanita2', 'Sitting_Talking', (.55, .24, .34), (.10, .10, .14)); g.titik('bangun', 3.2, -1.6, h, 200); g.titik('masuk', 2.0, -8.8, .03, 110); g.titik('dalam', -2.6, .6, h, 90); g.titik('ibu', -2.87, 4.38, h, 0)
def sekolah_dasar(g):
    bg = (.62, .06, .05); C, L = (.90, .84, .66), (.60, .10, .08)
    with g.di('luar'): g.datar('paving', -18.8, -25.8, 18.8, 25.8, .02, (.92, .90, .86))
    pagar_keliling(g, 38, 52, 0, 5.4, 'SDN KOTA BAJA 2', bg, C=(.88, .82, .66), besi=(.55, .10, .08), sub='SELAMAT JALAN')
    with g.geser(-14.4, 17.6): blok(g, 4, 1, ['kelas'], 'sd', C, L)
    with g.geser(-11.0, -13.5, 90): blok(g, 4, 1, ['guru', 'kelas', 'kelas', 'perpus'], 'sd', C, L)
    with g.geser(11.0, 9.5, -90): blok(g, 2, 1, ['kantin', 'uks'], 'sd', C, L)
    lapangan(g, 0, 1.0, 13, 20); tiang_bendera(g, 0, 13.2); [g.benda('rindang_b', x, y, 0, x * 7, .8) for x, y in ((14.5, -9.5), (-15.5, -21.5), (15.5, -17), (14.8, 12.6))]
    for i, (x, y, j, m) in enumerate(((2.2, -2, 'pria1', 'Ngobrol'), (3.1, -2.4, 'pria2', 'Ngobrol'), (2.4, -3.1, 'wanita2', 'Ngobrol'), (-3.5, 4, 'pria2', 'Pinggang'), (-6.0, -8, 'wanita2', 'Diam'))): g.orang(x, y, .04, i * 77, j, m, *SERAGAM['sd'], .84)
    g.titik('masuk', 0, -21, .02); g.titik('dalam', -13.3, 19.5, .30)
def taman_kanak(g):
    C, L = (.95, .82, .36), (.10, .45, .75)
    with g.di('luar'): g.datar('rumput', -11.8, -11.8, 11.8, 11.8, .02); g.datar('paving', -7.5, -11.8, 2.2, 3.4, .03, (.95, .72, .62))
    pagar_keliling(g, 24, 24, -3, 3.6, 'TK MELATI CERIA', (.95, .42, .10), C=(.55, .82, .60), besi=(.95, .35, .40), sub='SAMPAI BESOK', T=1.5, pos=False)
    with g.geser(-10.6, 4.4): blok(g, 2, 1, ['kelas'], 'tk', C, L, s=1.8, d=6.6, atap=(.55, .78, 1.)); 
    with g.geser(5.2, 4.4): blok(g, 1, 1, ['guru'], 'tk', C, L, w=6., s=1.8, d=6.6, atap=(.55, .78, 1.))
    M, B, K, H = (.85, .10, .08), (.08, .35, .80), (.95, .70, .05), (.12, .55, .20)
    with g.di('luar'):
        W = lambda x, y, z: [*g.lok(x, y), z]; P = lambda A, r, c: g.J.pipa('luar', 'polos', [W(*a) for a in A], r, 6, (*c, 1))
        for x in (5.0, 8.4): P([(x, -7.7, 0), (x, -7., 2.2), (x, -6.3, 0)], .05, M)   # ayunan
        P([(5., -7, 2.2), (8.4, -7, 2.2)], .05, B)
        for x in (5.9, 7.5): [P([(x + i, -7, 2.2), (x + i, -7, .5)], .012, (.4, .4, .4)) for i in (-.22, .22)]; g.kotak('polos', x - .26, -7.15, x + .26, -6.85, .46, .5, K, .5, bawah=True)
        P([(-8.6, -4.2, 0), (-8.6, -4.2, 2.6)], .05, H); P([(-8.6, -5.4, 0), (-8.6, -5.4, 2.6)], .05, H); P([(-7.4, -4.2, 0), (-7.4, -4.2, 2.6)], .05, H); P([(-7.4, -5.4, 0), (-7.4, -5.4, 2.6)], .05, H); g.kotak('polos', -8.7, -5.5, -7.3, -4.1, 1.35, 1.45, K, .5, bawah=True); g.pelana(-8.6, -5.4, -7.4, -4.2, 2.6, .6, 'polos', M, .15, dinding=M)
        for sg in (1, -1): Q = [(-8.4, -5.5, 1.42), (-7.6, -5.5, 1.42), (-7.6, -8.6, .25), (-8.4, -8.6, .25)]; g.q('polos', Q if sg < 0 else Q[::-1], C=B)
        for x in (-8.4, -7.6): [g.q('polos', q_, C=M) for q_ in ([(x, -5.5, 1.42), (x, -8.6, .25), (x, -8.6, .5), (x, -5.5, 1.7)], [(x, -5.5, 1.7), (x, -8.6, .5), (x, -8.6, .25), (x, -5.5, 1.42)])]
        [P([(-8.4, -4.1 + .7 * (1 - i / 5), 1.4 * i / 5 + .1), (-7.6, -4.1 + .7 * (1 - i / 5), 1.4 * i / 5 + .1)], .03, K) for i in range(6)]
        for r_, z in ((1.1, .35), (.8, .9)): P([(6.6 + r_ * np.cos(t), -1.2 + r_ * np.sin(t), z) for t in np.linspace(0, 2 * np.pi, 15)], .035, K)
        P([(6.6, -1.2, 0), (6.6, -1.2, 1.2)], .06, B); [P([(6.6, -1.2, .35), (6.6 + 1.1 * np.cos(t), -1.2 + 1.1 * np.sin(t), .35), (6.6 + .8 * np.cos(t), -1.2 + .8 * np.sin(t), .9)], .025, M) for t in np.arange(0, 6.2, 1.047)]
    g.tabrak([(-8.8, -8.6), (-7.2, -8.6), (-7.2, -4.), (-8.8, -4.)], 0, 2.4); g.tabrak([(5.6, -2.2), (7.6, -2.2), (7.6, -.2), (5.6, -.2)], 0, 1.5); [g.benda('rindang_a', x, y, 0, x * 9, .6) for x, y in ((10, -10), (-10.3, -10.4))]; tiang_bendera(g, 2.9, -.4)
    g.orang(1.0, -4, .03, 200, 'wanita2', 'Pinggang', *SERAGAM['guru']); [g.orang(x, y, .03, a, j, m, *SERAGAM['tk'], .66) for x, y, a, j, m in ((-.3, -4.6, 20, 'pria1', 'Ngobrol'), (-.6, -3.7, -20, 'wanita2', 'Ngobrol'), (4.2, -4.8, 120, 'pria2', 'Diam'))]; g.titik('masuk', -3, -8.5, .03); g.titik('dalam', -9.4, 6.4, .30)
def sekolah_menengah(g):
    bg = (.05, .14, .42); C, L = (.86, .88, .90), (.08, .20, .50)
    with g.di('luar'): g.datar('paving', -21.8, -30.8, 21.8, 30.8, .02, (.90, .92, .94))
    pagar_keliling(g, 44, 62, 0, 6., 'SMPN KOTA BAJA 1', bg, C=(.84, .86, .88), besi=(.08, .20, .50), sub='HATI-HATI DI JALAN')
    with g.geser(-16.0, 22.6): blok(g, 4, 2, ['kelas', 'kelas', 'kelas', 'komputer', 'kelas', 'kelas', 'ipa', 'kelas'], 'smp', C, L)
    with g.geser(-14.2, -19.5, 90): blok(g, 4, 2, ['guru', 'kelas', 'kelas', 'perpus', 'kelas', 'kelas', 'kelas', 'kelas'], 'smp', C, L)
    with g.geser(14.2, 13.5, -90): blok(g, 3, 1, ['kantin', 'uks', 'kelas'], 'smp', C, L)
    lapangan(g, 0, -1.0, 15, 26); tiang_bendera(g, 0, 16.6); [g.benda('rindang_a', x, y, 0, x * 7, .85) for x, y in ((17.5, -14), (17., -22), (-17.5, -26.5), (18, 18))]; g.benda('sirip', 9.8, -17, 0, 0, .7)
    for i, (x, y, j, m) in enumerate(((2., -4, 'pria1', 'Ngobrol'), (2.9, -4.3, 'pria2', 'Ngobrol'), (-4., 6, 'wanita2', 'Hp'), (8.9, 3, 'wanita2', 'Ngobrol'), (9.3, 3.8, 'wanita2', 'Ngobrol'))): g.orang(x, y, .05, i * 70, j, m, *SERAGAM['smp'], .92)
    [g.kendara(12.6, -28.2 + i * 1.15, 0, j) for i, j in enumerate(('matic', 'bebek', 'matic', 'listrik'))]; g.titik('masuk', 0, -26, .02); g.titik('dalam', -14.9, 24.6, .30); g.titik('atas', 14.4, 21.4, 3.8)
def sekolah_atas(g):
    bg = (.16, .20, .26); C, L = (.88, .84, .76), (.36, .38, .42)
    with g.di('luar'): g.datar('paving', -27.8, -19.8, 27.8, 19.8, .02, (.92, .92, .90))
    pagar_keliling(g, 56, 40, 4, 6., 'SMAN KOTA BAJA 1', bg, C=(.84, .80, .72), besi=(.20, .22, .26), sub='SAMPAI JUMPA')
    with g.geser(-19.6, 12.2): blok(g, 5, 2, ['kelas', 'kelas', 'kelas', 'kelas', 'perpus', 'kelas', 'kelas', 'komputer', 'ipa', 'kelas'], 'sma', C, L)
    with g.geser(-20.4, -17.2, 90): blok(g, 3, 2, ['guru', 'kelas', 'kelas', 'kelas', 'kelas', 'kelas'], 'sma', C, L)
    with g.geser(20.4, 5.4, -90): blok(g, 2, 1, ['kantin', 'uks'], 'sma', C, L)
    lapangan(g, 2, -5., 24, 14, False); tiang_bendera(g, 2, 6.2); [g.benda('rindang_b', x, y, 0, x * 7, .85) for x, y in ((24., -13), (17, -16.8), (-13, -17))]
    for i, (x, y, j, m) in enumerate(((5., -4, 'pria1', 'Ngobrol'), (5.9, -4.3, 'wanita2', 'Ngobrol'), (-4., -7, 'pria2', 'Hp'), (-9.9, 3, 'wanita2', 'Ngobrol'), (-9.3, 3.8, 'pria1', 'Ngobrol'))): g.orang(x, y, .05, i * 70, j, m, *SERAGAM['sma'])
    [g.kendara(-13.5 + i * 1.1, -14.2, 90, j) for i, j in enumerate(('matic', 'sport', 'bebek', 'matic', 'matic', 'listrik'))]; g.titik('masuk', 4, -15.5, .02); g.titik('dalam', -18.5, 14.2, .30); g.titik('atas', 18., 11.1, 3.8)
def kampus(g):
    """Fakultas Teknik Untirta: gerbang, gedung kuliah 3 lantai berkoridor tengah, bengkel praktikum, kantin"""
    MR, C, LS = (.46, .05, .07), (.88, .87, .83), (.52, .10, .10); FH, h0, T = 3.8, .45, 3.62; n, w = 5, 7.6; X = n * w / 2; Y0, YK, Y1 = -8.6, 1.6, 8.6; ym = -8.
    with g.di('luar'): g.datar('paving', -28.8, -45.8, 28.8, 45.8, .02, (.90, .88, .86)); [g.datar('rumput', a, -30, b, -19.5, .05) for a, b in ((-26, -7), (7, 14))]
    pagar_keliling(g, 58, 92, 0, 9., 'FAKULTAS TEKNIK UNTIRTA', MR, (1, .92, .72), C=(.80, .79, .76), besi=(.42, .08, .08), sub='SELAMAT JALAN', T=1.7)
    with g.geser(0, -9.):
        jenis = ['kelas', 'komputer', 'kelas', 'dosen', 'kelas', 'kelas', 'perpus', 'kelas', 'ipa', 'kelas', 'kelas', 'dosen']
        k = 0
        for l in range(3):
            h = h0 + l * FH
            with g.di(f'dalam{l}'):
                if l == 0: g.lantai(-X, Y0, X, Y1, h, 'd_ubin', (.84, .80, .74))
                else: g.lantai(-X, Y0, X, YK, h, 'd_ubin', (.84, .80, .74)); [g.lantai(a, YK, b, Y1, h, 'd_ubin', (.84, .80, .74)) for a, b in ((-X, -w / 2), (w / 2, X))]
                g.langit(-X, Y0, X, YK, h + T, 'd_plafon'); [g.langit(a, YK, b, Y1, h + T, 'd_plafon') for a, b in ((-X, -w / 2), (w / 2, X))]; [g.lampu_plafon(x, 0, h + T, 1.1, .3) for x in np.arange(-X + 2, X, 3.8)]
                for i in range(n):
                    x0 = -X + i * w
                    if i == 2: continue
                    dp = ('d_polos', (.90, .89, .85)); kr = ('d_polos', (.86, .84, .78)); g.dinding((x0, -1.6), (x0 + w, -1.6), h, h + T, [(w - 1.6, w - .6, 0, 2.2, 'pintu')], dp, kr, bingkai=LS); g.dinding((x0, YK), (x0 + w, YK), h, h + T, [(.6, 1.6, 0, 2.2, 'pintu')], kr, dp, bingkai=LS)
                    with g.geser(x0 + w, -1.6, 180), g.di(f'isi{l}_{i}a'): isi_ruang(g, jenis[k % 12], w, 7., h, T, 'kuliah', l < 2); k += 1
                    with g.geser(x0, YK), g.di(f'isi{l}_{i}b'): isi_ruang(g, jenis[k % 12], w, 7., h, T, 'kuliah', l < 2); k += 1
                for i in range(1, n): x = -X + i * w; g.dinding((x, Y0), (x, -1.6), h, h + T, (), ('d_polos', (.88, .87, .83)), ('d_polos', (.88, .87, .83))); g.dinding((x, YK), (x, Y1), h, h + T, (), ('d_polos', (.88, .87, .83)), ('d_polos', (.88, .87, .83)))
                if l < 2: g.tangga(.15, w / 2 - .15, YK + .1, 6.2, h, h + FH / 2, (.72, .68, .62), rel=(True, False)); g.lantai(-w / 2 + .1, 6.2, w / 2 - .1, Y1 - .08, h + FH / 2, 'd_ubin2', (.72, .68, .62)); g.datar('d_polos', -w / 2 + .1, 6.2, w / 2 - .1, Y1 - .08, h + FH / 2 - .15, (.7, .7, .7), 1., True); g.tangga(-w / 2 + .15, -.15, 6.2, YK + .1, h + FH / 2, h + FH, (.72, .68, .62), rel=(False, True))
                else: g.rel((.15, YK + .05, h), (w / 2 - .1, YK + .05, h), LS); g.tabrak([(.1, YK + .05), (w / 2, YK + .05)], h - .3, h + 1.2, False); g.langit(-w / 2, YK, w / 2, Y1, h + T)
                if l == 0: g.tabrak([(-w / 2 + .1, 3.4), (-.15, 3.4)], h - .1, h + 2, False); g.kasir(-2.0, -3.4, h, 180, 2.4, (.40, .10, .08)); g.orang(-2.0, -2.7, h, -90, 'wanita1', 'Diam', *SERAGAM['batik']); g.tanda('SELAMAT DATANG', (-w / 2 + .09, -6.8), (-w / 2 + .09, -3.4), h + 1.6, h + 2.4, MR, (1, .92, .72), .03, 48); [g.kotak('d_kain', w / 2 - .95, y, w / 2 - .2, y + 1.7, h + .1, h + .45, (.40, .10, .10), padat=True) for y in (-6.6, -4.4)]
                else: g.meja(0, -5.4, 1.6, .8, h, .74, KAYU); [g.kursi(x, -5.4 + s * .7, h, -90 * s, (.55, .12, .10)) for x in (-.4, .4) for s in (-1, 1)]; g.orang(-.4, -5.4 - .66, h, 90, 'pria1', 'Sitting_Talking', (.15, .22, .40), (.06, .07, .10)); g.orang(.4, -5.4 + .66, h, -90, 'pria2', 'Sitting_Talking', (.55, .55, .50), (.08, .08, .10))
            with g.di('luar'):
                jd = lambda L_, m: [(m * i / 1. + 1.1, m * i + m - 1.1, h - (h if l == 0 else 0) + (0 if l == 0 else 0) + 1.0, (h if l == 0 else 0) + 2.7, 'jendela') for i in range(round(L_ / m))]; b0 = 0 if l == 0 else h; ex = h if l == 0 else 0
                B = [(i * w + 1.1, i * w + w - 1.1, ex + (1.0 if not (l == 0 and i == 2) else 0), ex + 2.7, 'jendela' if not (l == 0 and i == 2) else 'lubang') for i in range(n)]; g.dinding((-X, Y0), (X, Y0), b0, h + FH - .0, B, ('polos', C), ('d_polos', (.9, .89, .85)), bingkai=(.30, .32, .34)); B = [(i * w + 1.1, i * w + w - 1.1, ex + 1.0, ex + 2.7, 'jendela') for i in range(n)]; g.dinding((X, Y1), (-X, Y1), b0, h + FH, B, ('polos', C), ('d_polos', (.9, .89, .85)), bingkai=(.30, .32, .34))
                for a, b in (((X, Y0), (X, Y1)), ((-X, Y1), (-X, Y0))): g.dinding(a, b, b0, h + FH, [(7.4, 9.8, ex + .9, ex + 2.7, 'jendela')], ('polos', C), ('d_polos', (.9, .89, .85)), bingkai=(.30, .32, .34))
                g.kotak('polos', -X - .5, Y0 - .55, X + .5, Y0 + .02, h + FH - .35, h + FH - .1, LS, .5, bawah=True); g.kotak('polos', -X - .5, Y1 - .02, X + .5, Y1 + .55, h + FH - .35, h + FH - .1, LS, .5, bawah=True)
        H = h0 + 3 * FH
        with g.di('luar'):
            for i in range(n + 1): x = -X + i * w; g.kotak('polos', x - .22, Y0 - .5, x + .22, Y0 + .02, 0, H, (.92, .91, .88), .5); g.kotak('polos', x - .22, Y1 - .02, x + .22, Y1 + .5, 0, H, (.92, .91, .88), .5)
            g.pelana(-X, Y0, X, Y1, H, 3.6, 'genteng', (1., .72, .62), 1.1, True); xx = 4.6; g.kotak('polos', -xx, Y0 - 5.2, xx, Y0, 3.9, 4.35, LS, .5, bawah=True); [g.kotak('polos', x - .25, Y0 - 4.9, x + .25, Y0 - 4.4, 0, 3.9, (.92, .91, .88), .5, padat=True) for x in (-4.1, 4.1)]; g.tanda('GEDUNG KULIAH BERSAMA', (-xx, Y0 - 5.2), (xx, Y0 - 5.2), 4.35, 5.25, MR, (1, .92, .72), .10, 64, dua=True)
            g.lantai(-xx, Y0 - 5.2, xx, Y0, h0, 'plaza', (.80, .74, .70), tebal=h0, tepi=(.60, .58, .55), k=.5); g.pijak(-xx, Y0 - 6.4, xx, Y0 - 5.2, .02, h0); [g.kotak('polos', -xx, Y0 - 5.2 - .4 * (i + 1), xx, Y0 - 5.2, 0, h0 * (2 - i) / 3, (.72, .70, .66), .5) for i in range(2)]
            for x0, x1 in ((-X, -xx - .3), (xx + .3, X)): [g.benda('perdu', x, Y0 - 1.6, 0, x * 31, .8) for x in np.arange(x0 + .8, x1, 2.2)]
        for x in (-12, 0, 12): g.lampu(x, Y0 - 2, 3.6)
        g.titik('dalam', 0, -6.5, h0); g.titik('atas', 0, 0, h0 + FH); g.titik('puncak', 0, 0, h0 + 2 * FH)
    # bengkel praktikum
    with g.geser(-9., 29.):
        a, b, H = 15., 9., 6.4
        with g.di('luar'):
            wl, dl = ('polos', (.72, .74, .75)), ('d_bata', (.86, .84, .80)); jn = lambda L: [(1.5 + i * 5, 5. + i * 5, 3.4, 5.2, 'jendela') for i in range(int(L // 5.2))]; g.dinding((-a, -b), (a, -b), 0, H, [(1.5, 6., 3.4, 5.2, 'jendela'), (12.6, 17.4, 0, 4.2, 'lubang'), (24, 28.5, 3.4, 5.2, 'jendela')], wl, dl, .2, (.25, .27, .3)); g.dinding((a, -b), (a, b), 0, H, jn(18), wl, dl, .2, (.25, .27, .3)); g.dinding((a, b), (-a, b), 0, H, jn(30), wl, dl, .2, (.25, .27, .3)); g.dinding((-a, b), (-a, -b), 0, H, jn(18), wl, dl, .2, (.25, .27, .3)); g.pelana(-a, -b, a, b, H, 2.4, 'seng_atap', (.62, .68, .74), .8, dinding=(.72, .74, .75)); g.tanda('LABORATORIUM & BENGKEL', (-5, -b - .1), (5, -b - .1), 4.5, 5.5, MR, (1, .92, .72), .06, 64)
        with g.di('dalam0'):
            g.lantai(-a, -b, a, b, .08, 'd_polos', (.50, .54, .52), pijak=True); g.langit(-a, -b, a, b, H - .05, 'd_polos', (.60, .62, .64)); [g.kotak('d_polos', x - .1, -b, x + .1, b, H - .6, H - .3, (.55, .16, .08), bawah=True) for x in np.arange(-a + 3, a, 4.5)]; [g.lampu_plafon(x, y, H - .6, 1.4, .4) for x in (-9, 0, 9) for y in (-4, 4)]; [g.datar('d_polos', -a + 1, y, a - 1, y + .10, .085, (.90, .70, .08)) for y in (-3.0, 2.9)]
            for i, x in enumerate((-12., -8., -4., 4., 8., 12.)):   # mesin bubut, frais, las
                for y in (-5.8, 5.8):
                    W = [(.16, .34, .28), (.20, .32, .46), (.55, .42, .12)][(i + (y > 0)) % 3]
                    if x == 4. and y < 0: continue
                    if i % 2: g.kotak('d_polos', x - 1.1, y - .4, x + 1.1, y + .4, .08, .85, W, padat=True); g.kotak('d_polos', x - 1.05, y - .35, x - .45, y + .35, .85, 1.45, np.array(W) * 1.1); g.J.pipa('dalam0', 'd_polos', [[*g.lok(x - .45, y), 1.12], [*g.lok(x + .7, y), 1.12]], .06, 8, (*STN, 1)); g.kotak('d_polos', x + .7, y - .2, x + 1.0, y + .2, .85, 1.25, np.array(W) * .8)
                    else: g.kotak('d_polos', x - .5, y - .5, x + .5, y + .5, .08, .9, W, padat=True); g.kotak('d_polos', x - .2, y + .1, x + .2, y + .5, .9, 2.1, W); g.kotak('d_polos', x - .2, y - .45, x + .2, y + .1, 1.7, 2.1, np.array(W) * 1.1); g.J.pipa('dalam0', 'd_polos', [[*g.lok(x, y - .25), 1.0], [*g.lok(x, y - .25), 1.7]], .04, 6, (*STN, 1))
                    g.bayang(x - 1.1, y - .5, x + 1.1, y + .5, .08)
            g.rak((-a + 2, b - .12), (-a + .2 + 6, b - .12), .08, 2.2, .4, 4, isi='sembako') if 0 else None; g.meja(0, 0, 3.2, 1.1, .08, .85, (.40, .42, .44), panel=True); g.kotak('d_polos', -.6, -.2, .5, .25, .93, 1.25, (.45, .47, .5)); g.orang(-1.0, -1.0, .08, 80, 'pria1', 'Pinggang', (.10, .18, .38), (.08, .10, .16)); g.orang(.6, -1.1, .08, 100, 'bapak', 'Ngobrol', (.60, .58, .52), (.08, .08, .10)); g.orang(1.4, -1.0, .08, 130, 'pria2', 'Diam', (.10, .18, .38), (.08, .10, .16)); g.titik('bengkel', 0, -5.5, .08); g.ruangan('bengkel', 0, -5.5, .08); g.ruangan('bengkel ujung', -13.5, 0, .08)
        g.pijak(-3, -b - .8, 3, -b, .02, .08)
    with g.geser(21.4, 36.0, -90): blok(g, 2, 1, ['kantin', 'perpus'], 'kuliah', (.86, .84, .78), LS)
    [g.kendara(16.5 + (i % 2) * 3.4, -40 + (i // 2) * 1.2, 180 if i % 2 else 0, ['matic', 'bebek', 'sport', 'matic', 'listrik'][i % 5]) for i in range(12)]; [g.kendara(-24.5 + i * 3.1, -36.5, 90, j) for i, j in enumerate(('mpv', 'hatch', 'sedan'))]
    [g.benda('rindang_a' if i % 2 else 'rindang_b', x, y, .04, x * 9, .95) for i, (x, y) in enumerate(((-22, -25), (-12, -23), (11, -25), (24.5, -24), (24.5, 8), (-26, 12), (12, 16), (25, -8)))]; [g.benda('bangku', x, -21.2, .02, 0) for x in (-17, -9)]
    for i, (x, y, j, m, b) in enumerate(((3., -28, 'pria1', 'Ngobrol', (.42, .06, .08)), (3.9, -28.4, 'wanita1', 'Ngobrol', (.42, .06, .08)), (3.2, -29.2, 'pria2', 'Ngobrol', (.42, .06, .08)), (-5., -20, 'wanita2', 'Hp', (.75, .70, .60)), (12, 21, 'pria2', 'Telepon', (.20, .24, .30)))): g.orang(x, y, .03, i * 70, j, m, b, (.07, .08, .12))
    g.titik('masuk', 0, -39, .02)
TOKO = {'baju': ['NARA', 'KAIN&CO', 'URBANA', 'SELASAR', 'MODISTA', 'DENIMKU', 'LARAS', 'POLOSAN', 'BATIK RATU', 'KIDDO', 'SPORTIVA', 'OUTDOORIA', 'ANGGUN', 'BASIKA'], 'rak': ['CANTIKA', 'APOTEK SEGAR', 'BUKU KITA', 'GLOWRIA', 'MAINAN CERIA', 'LANGKAH', 'SEPATUKU', 'TOKO BUKU PENA', 'HARUM', 'RUMAHKU', 'PERKAKAS JAYA', 'SOLEA'], 'hp': ['GAWAI', 'SELULARIA', 'DIGITEK', 'KACAMATA OK', 'ARLOJI', 'KOMPUTEK', 'PULSAKU', 'KAMERA KITA'], 'makan': ['KOPI PELABUHAN', 'ROTI PAGI', 'BAKSO BAJA', 'SUSHIKU', 'AYAM GEPREK 88', 'ES TEH KOTA', 'MIE NAGA', 'DIMSUM HAO', 'STEAK HOLIC', 'SATE BANDENG', 'BOBA BUBU', 'NASI SUTRA']}
WT = [(.90, .30, .04), (.72, .06, .05), (.06, .20, .55), (.05, .05, .06), (.08, .42, .30), (.36, .10, .42), (.92, .90, .86), (.80, .55, .10), (.10, .45, .62), (.62, .36, .22)]
def mall(g):
    """mall 4 lantai dengan void panjang, eskalator, 100-an petak toko, bioskop, dan muka melengkung"""
    A, B, T_, FH, h0 = 26., 86., 12., 5.2, .25; P1, P0 = (.90, .87, .80), (.86, .85, .82); YS, YU = -62., 74.; V = [(-55., -11.), (-5., 5.), (11., 62.)]; NL = 4; HT = h0 + NL * FH; R = g.R; PT = (.92, .92, .90)
    toko = {k: list(v) for k, v in TOKO.items()}; [R.shuffle(v) for v in toko.values()]; no = {k: 0 for k in toko}
    def nama(j): no[j] += 1; return toko[j][(no[j] - 1) % len(toko[j])]
    for l in range(NL):
        h = h0 + l * FH; T = h + FH - .55
        with g.di(f'dalam{l}'):
            if l == 0: g.lantai(-A, YS, A, B, h, 'd_ubin', P1)
            else:
                for sg in (-1, 1): g.lantai(min(sg * 6, sg * A), YS, max(sg * 6, sg * A), B, h, 'd_ubin', P1)
                pot = [YS] + [z for v in V for z in v] + [B]; [g.lantai(-6, pot[i], 6, pot[i + 1], h, 'd_ubin', P1) for i in range(0, len(pot), 2)]
                for a, b in V:
                    if a == -5.: [g.rel_kaca((x, a), (x, b), h) for x in (-6, 6)]; continue
                    g.rel_kaca((-6, a), (6, a), h); g.rel_kaca((6, a), (6, b), h); g.rel_kaca((6, b), (-6, b), h); g.rel_kaca((-6, b), (-6, a), h)
                for a, b in V:   # tepi pelat
                    for p, q in (((-6, a), (-6, b)), ((6, b), (6, a)), ((6, a), (-6, a)), ((-6, b), (6, b))): g.tegak('d_polos', q, p, h - .55, h, PT)
                g.tegak('d_polos', (-A, YS), (A, YS), h - .55, h, PT); g.rel_kaca((-A + .2, YS), (A - .2, YS), h)
            # plafon: koridor dan toko (void terbuka)
            Tp = [YS] + [z for v in V for z in v] + [B]
            if l < NL - 1:
                [g.langit(min(sg * 6, sg * A), YS, max(sg * 6, sg * A), B, T, 'd_polos', PT) for sg in (-1, 1)]; [g.langit(-6, Tp[i], 6, Tp[i + 1], T, 'd_polos', PT) for i in range(0, len(Tp), 2)]
            else: [g.langit(min(sg * 6, sg * A), YS, max(sg * 6, sg * A), B, T, 'd_polos', PT) for sg in (-1, 1)]
            [g.lampu_plafon(sg * 9., y, T, .32, .32) for sg in (-1, 1) for y in np.arange(YS + 2, YU, 3.4)]; [g.kotak('d_polos', sg * 6.6 - .45, y - .45, sg * 6.6 + .45, y + .45, h, T, (.90, .89, .86), padat=True) for sg in (-1, 1) for y in (-58.5, -8., 8., 65.)]
            # petak toko
            for sg in (-1, 1):
                y = YS
                while y < YU - 1:
                    p = 8.5 if y + 17 > YU or R.random() < .75 or (l == 3 and sg < 0 and y < 22. < y + 16.) else 17.; bio = l == 3 and sg < 0 and y >= 22.; food = l == 3 and y < -11.
                    if bio: p = YU - y
                    j = 'makan' if food else ['rak', 'baju', 'baju', 'hp'][R.integers(4)] if l < 2 else ['baju', 'rak', 'makan', 'hp', 'makan'][R.integers(5)]; wn = WT[R.integers(len(WT))]
                    with g.geser(sg * T_, y + (p if sg > 0 else 0), -90 if sg > 0 else 90):   # muka toko di y=0 menghadap koridor (-y), dalamnya ke +y
                        petak(g, j if not bio else 'bioskop', p, A - T_ - .2, h, T, nama(j) if not bio else 'BIOSKOP BAJA', wn, l)
                    y += p
            [g.ruangan(f'lantai {l} ujung', x, YU + 6, h) for x in (-18, -2, 18)]; [g.ruangan(f'lantai {l} koridor', x, y, h) for x in (-9, 9) for y in (-58, -30, 0, 40, 70)]; g.ruangan(f'lantai {l} pangkal', 0, YS + 2.5, h)
            if l == 0:   # pasar swalayan di ujung utara
                g.tanda('SEGAR MART', (-8, YU - .1), (8, YU - .1), T - 1.3, T - .1, (.05, .42, .16), (1, .95, .3), .1, 64); [g.dinding((a, YU), (b, YU), h, T, (), ('d_polos', PT), ('d_polos', PT)) for a, b in ((-A, -10), (10, A))]; g.dinding((-10, YU), (10, YU), h + 3.0, T, (), ('d_polos', PT), ('d_polos', PT), tabrak=False)
                for x in np.arange(-20, 21, 4.): g.rak((x, YU + 4), (x, B - 1.2), h, 1.9, .4, 4, isi='sembako'); g.rak((x + .02, B - 1.2), (x + .02, YU + 4), h, 1.9, .4, 4, isi='sembako')
                [g.kasir(x, YU + 1.8, h, 90, 1.8, (.80, .16, .10)) for x in (-6, -3, 3, 6)]; g.orang(-5.2, YU + 1.8, h, 180, 'wanita1', 'Diam', (.05, .42, .16), (.06, .06, .08)); [g.lampu_plafon(x, y, T, 1.4, .3) for x in np.arange(-22, 23, 5.5) for y in (YU + 3, YU + 9)]
            else:
                jd = {1: ('RUMAH GAYA', (.10, .10, .12)), 2: ('ARENA MAIN', (.92, .35, .08)), 3: ('AULA BAJA', (.16, .20, .30))}[l]; g.dinding((-A, YU), (A, YU), h, T, [(A - 7, A + 7, 0, 3.1, 'lubang')], ('d_polos', PT), ('d_polos', PT)); g.tanda(jd[0], (-6, YU - .1), (6, YU - .1), T - 1.35, T - .15, jd[1], tebal=.1, u=64); [g.lampu_plafon(x, y, T, 1.4, .3) for x in np.arange(-22, 23, 5.5) for y in (YU + 3, YU + 9)]
                if l == 1: [g.gantungan(x, YU + 4 + 3 * k, h, 0, 2.2, 11) for x in np.arange(-22, 23, 4.) for k in range(3)]
                if l == 2:
                    for i, x in enumerate(np.arange(-21, 22, 3.)): c = [(.10, .20, .60), (.70, .08, .30), (.85, .55, .05)][i % 3]; g.kotak('d_polos', x - .45, YU + 7, x + .45, YU + 7.8, h, h + 1.9, c, padat=True); g.tegak('d_nyala', (x - .36, YU + 6.985), (x + .36, YU + 6.985), h + 1.05, h + 1.6, [(.3, .9, .9), (1, .5, .8), (.5, 1, .4)][i % 3]); g.kotak('d_polos', x - .45, YU + 6.7, x + .45, YU + 7, h, h + .95, np.array(c) * .8)
                    g.orang(-6, YU + 6.1, h, 90, 'pria1', 'Diam', (.8, .3, .1), (.1, .1, .14)); g.orang(3., YU + 6.1, h, 90, 'pria2', 'Diam', (.2, .3, .6), (.1, .1, .14))
                if l == 3: [g.kursi(x, YU + 3 + k * 1.3, h, 90, (.45, .08, .08)) for x in np.arange(-10, 11, 1.1) for k in range(5)]; g.kotak('d_kayu', -9, B - 2.2, 9, B - .3, h, h + .5, KAYU2, padat=True); g.tanda('JOB FAIR KOTA BAJA', (-7, B - .3), (7, B - .3), h + 1.6, h + 3.6, (.08, .22, .48), (1, .9, .4), .05, 64)
        if l < NL - 1:
            with g.di(f'dalam{l}'): g.eskalator(-3.6, -6.2, 6.2, h, h + FH); g.eskalator(3.6, 6.2, -6.2, h, h + FH, True); g.eskalator(-1.9, -6.2, 6.2, h, h + FH) if l == 0 else None; g.eskalator(1.9, 6.2, -6.2, h, h + FH, True) if l == 0 else None
            if l:   # pagar kaca di sela eskalator
                with g.di(f'dalam{l}'): pass
        if l:
            with g.di(f'dalam{l}'):
                E0 = [-3.6, 3.6] if l < NL - 1 else [3.6]   # di sisi mana saja ada jalan masuk
                naik_dari_bawah = [-3.6] + ([-1.9] if l == 1 else []); turun_ke_bawah = [3.6] + ([1.9] if l == 1 else [])
                for ys, L in ((-5., ([-3.6] if l < NL - 1 else []) + turun_ke_bawah), (5., naik_dari_bawah + ([3.6] if l < NL - 1 else []))):
                    x = -6.
                    for c in sorted(L):
                        if c - .78 - x > .1: g.rel_kaca((x, ys), (c - .78, ys), h)
                        x = c + .78
                    if 6 - x > .1: g.rel_kaca((x, ys), (6, ys), h)
    # area pujasera lantai atas
    h = h0 + 3 * FH
    with g.di('dalam3'):
        for i, y in enumerate((-59.5, -57.2)):
            for x in (-4.4, -1.5, 1.5, 4.4): g.meja(x, y, 1.0, .8, h, .74, (.70, .50, .30)); [g.kursi(x, y + s * .68, h, -90 * s, [(.90, .45, .08), (.20, .55, .30)][i]) for s in (-1, 1)]
        g.orang(-4.4, -59.5 + .64, h, -90, 'wanita2', 'Sitting_Talking', (.25, .42, .60), (.1, .1, .12)); g.orang(-4.4, -59.5 - .64, h, 90, 'wanita1', 'Sitting_Talking', (.70, .30, .35), (.1, .1, .12)); g.orang(1.5, -57.2 + .64, h, -90, 'pria1', 'Sitting_Idle', (.12, .14, .2), (.1, .1, .12))
        # atap void: putih, rangka, dan kaca langit
        Z = HT + .9
        g.langit(-6, YS, 6, B, Z, 'd_polos', PT); [g.tegak('d_polos', p, q, HT - .55, Z, PT) for p, q in (((-6, B), (-6, YS)), ((6, YS), (6, B)))]; [g.tegak('d_polos', q, p, HT - .55, Z, PT) for p, q in ()]
        for y in np.arange(YS + 3, B, 4.): g.kotak('d_polos', -6, y - .15, 6, y + .15, Z - .45, Z, (.86, .86, .85), atas=False, bawah=True); g.datar('d_nyala', -5., y + .9, 5., y + 3.1, Z - .02, (.86, .93, 1.), 1., True)
        g.kotak('d_polos', -A, YS, -6, YS + .1, HT - .55, HT + .9, PT, atas=False) if 0 else None
    # kios tengah di lantai dasar
    with g.di('dalam0'):
        for i, y in enumerate((-48, -38, -28, -18, 18, 28, 38, 48, 58)):
            c = WT[(i * 3) % len(WT)]; g.kotak('d_kayu', -1.8, y - 1.3, 1.8, y + 1.3, h0, h0 + 1.0, np.array(c) * .8 + .1, padat=True, Ca=(.92, .92, .9)); g.bayang(-1.8, y - 1.3, 1.8, y + 1.3, h0); [g.kotak('d_polos', a * 1.7 - .05, y + b * 1.2 - .05, a * 1.7 + .05, y + b * 1.2 + .05, h0 + 1, h0 + 2.5, STN, atas=False) for a in (-1, 1) for b in (-1, 1)]; g.kotak('d_polos', -1.9, y - 1.4, 1.9, y + 1.4, h0 + 2.5, h0 + 2.95, c, bawah=True); n = nama('makan' if i % 2 else 'hp'); g.tanda(n, (1.92, y - 1.3), (1.92, y + 1.3), h0 + 2.55, h0 + 2.9, c, (.1, .1, .1) if sum(c) > 2 else (1, 1, 1), .02, 32); g.tanda(n, (-1.92, y + 1.3), (-1.92, y - 1.3), h0 + 2.55, h0 + 2.9, c, (.1, .1, .1) if sum(c) > 2 else (1, 1, 1), .02, 32); g.orang(0, y + 1.7, h0, -90, ['wanita1', 'pria2'][i % 2], 'Diam', c, (.08, .08, .1)) if i % 3 == 0 else None
        for x, y, a, j, m, b in ((-8, -50, 60, 'wanita2', 'Hp', (.65, .60, .52)), (8.5, -33, 200, 'pria1', 'Ngobrol', (.20, .30, .50)), (7.7, -33.4, 20, 'wanita1', 'Ngobrol', (.80, .55, .60)), (-9, -22, 90, 'bapak', 'Tunggu', (.35, .25, .18)), (8, 22, 0, 'wanita1', 'Diam', (.35, .20, .45)), (-8.6, 34, 180, 'pria2', 'Telepon', (.60, .62, .60)), (-2, -68, 80, 'bapak', 'Diam', (.03, .05, .12)), (4, -76, 100, 'pria1', 'Ngobrol', (.55, .15, .12)), (4.7, -75.3, 220, 'pria2', 'Ngobrol', (.12, .30, .25))): g.orang(x, y, h0, a, j, m, b, (.07, .08, .11))
    with g.di('dalam1'): [g.orang(x, y, h0 + FH, a, j, m, b, (.07, .08, .11)) for x, y, a, j, m, b in ((8, -30, 180, 'wanita2', 'Ngobrol', (.50, .25, .30)), (7.2, -30.3, 10, 'wanita1', 'Ngobrol', (.25, .45, .45)), (-8, 20, 0, 'pria1', 'Hp', (.30, .32, .35)))]
    # lobi depan setinggi gedung, muka kaca melengkung
    n = 16; th = np.pi + np.arange(n + 1) * np.pi / n; kel = [(A * np.cos(t), YS + 24. * np.sin(t)) for t in th]; kel[0] = (-A, YS); kel[-1] = (A, YS)
    with g.di('dalam0'):
        import shapely; pg = shapely.Polygon([*kel]); g.J.poli('dalam0', 'd_ubin', shapely.Polygon([g.lok(*p) for p in kel]), h0, 1., (*P1, 1)); [g.pijak(-w_, ya, w_, yb, h0) for w_, ya, yb in ((25.6, YS - 4, YS), (23.4, YS - 10, YS - 4), (18.8, YS - 16.5, YS - 10), (9.6, YS - 24., YS - 16.5))]; [g.kotak('d_polos', x - .5, y - .5, x + .5, y + .5, h0, HT + .2, (.90, .89, .86), padat=True) for x, y in ((-14, -68), (14, -68), (-9, -79), (9, -79))]
        g.kasir(-6.5, -71, h0, 90, 3., (.90, .88, .84)); g.tanda('INFORMASI', (-6.15, -72.5), (-6.15, -69.5), h0 + .35, h0 + .8, (.92, .42, .06), tebal=.02, u=32); g.orang(-7.3, -71, h0, 0, 'wanita1', 'Diam', (.90, .42, .06), (.05, .05, .07)); [g.benda('palem_kecil', x, y, h0 + .4, 0, .8) for x, y in ((-18, -70), (18, -70))]; [g.kotak('d_polos', x - .5, y - .5, x + .5, y + .5, h0, h0 + .5, (.35, .33, .30), padat=True) for x, y in ((-18, -70), (18, -70))]
    with g.di('dalam3'): g.J.poli('dalam3', 'd_polos', shapely.Polygon([g.lok(*p) for p in kel]), HT + .88, 1., (.9, .9, .88, 1)); Q = g.J.d[('dalam3', 'd_polos')]; Q[1][-1] *= -1; Q[4][-1] = Q[4][-1][:, ::-1]; g.tegak('d_polos', (-6, YS), (-A, YS), HT - .55, HT + .9, PT); g.tegak('d_polos', (A, YS), (6, YS), HT - .55, HT + .9, PT)
    PJ = (7, 8)   # ruas pintu masuk
    with g.di('luar'):
        for i in range(n):
            p, q = kel[i], kel[i + 1]; L = np.hypot(q[0] - p[0], q[1] - p[1]); d = np.array([q[0] - p[0], q[1] - p[1]]) / L; o = np.array([d[1], -d[0]]); masuk = i in PJ
            if not masuk: g.q('kaca_ruang', [(*p, .0), (*q, .0), (*q, FH), (*p, FH)]); g.tabrak([p, q], 0, FH, False)
            g.dinding(p, q, FH - .5, FH + .5, (), ('polos', (.92, .91, .88)), ('d_polos', PT), .3, tabrak=False); g.kotak('polos', p[0] - .16, p[1] - .16, p[0] + .16, p[1] + .16, 0, HT + .9, (.92, .91, .88), .5, atas=False)
            for l in range(1, NL):
                a, b = FH * l + .5, FH * (l + 1) - (.0 if l < NL - 1 else -1.1); g.q('kaca_gedung', [(*p, a), (*q, a), (*q, b), (*p, b)], [(0, 0), (L / 2, 0), (L / 2, (b - a) / 2), (0, (b - a) / 2)]); g.q('kaca_gedung', [(*q, a), (*p, a), (*p, b), (*q, b)], [(0, 0), (L / 2, 0), (L / 2, (b - a) / 2), (0, (b - a) / 2)])
                if l < NL - 1: g.dinding(p, q, b, b + .5, (), ('polos', (.92, .91, .88)), ('d_polos', PT), .3, tabrak=False)
            g.dinding(p, q, HT + .9, HT + 2.4, (), ('polos', (.94, .93, .90)), ('polos', (.8, .8, .78)), .4, tabrak=False)
        pt = [kel[7], kel[8], kel[9]]; g.kotak('polos', -11, YS - 33, 11, YS - 23.2, 4.0, 4.6, (.92, .92, .90), .5, bawah=True); [g.kotak('polos', x - .3, YS - 32.3, x + .3, YS - 31.7, 0, 4., (.92, .92, .90), .5, padat=True) for x in (-10, 10)]; g.tanda('CILEGON CENTER MALL', (-11, YS - 33), (11, YS - 33), 4.6, 6.6, (.95, .95, .94), (.75, .10, .12), .25, 128)
        c = lambda i, f: tuple(np.array(kel[i]) * [1, 1] + (np.array(kel[i]) - [0, YS]) * f); g.tanda('CILEGON CENTER', c(5, .02), c(11, .02), HT + 3.3, HT + 6.2, (.10, .12, .20), (1, 1, 1), 2.0, 128); [g.tegak('polos', *z, HT + 3.3, HT + 6.2, (.1, .12, .2), .5) for z in ((c(11, .02), c(5, .02)),)]
        # badan gedung: panel terang dengan sirip warna-warni
        SR = [(.85, .10, .14), (.92, .42, .08), (.95, .72, .10), (.20, .60, .28), (.08, .48, .70), (.30, .16, .52)]
        for a, b in (((A, YS), (A, B)), ((A, B), (-A, B)), ((-A, B), (-A, YS))):
            L = np.hypot(b[0] - a[0], b[1] - a[1]); d = np.subtract(b, a) / L; o = np.array([d[1], -d[0]]); m = max(1, round(L / 8.5)); g.tabrak([a, b], 0, HT, False)
            for i in range(m):
                p, q = np.array(a) + d * L * i / m, np.array(a) + d * L * (i + 1) / m; g.tegak('polos', tuple(p), tuple(q), 0, 1.2, (.40, .41, .43), .5)
                for l in range(NL): z0, z1 = max(1.2, l * FH + h0), (l + 1) * FH + h0 + (1.6 if l == NL - 1 else 0); g.tegak('polos', tuple(p), tuple(q), z0, z1, np.array((.90, .89, .86) if (i + l) % 3 else (.78, .77, .75)), .5)
                g.dinding(tuple(p), tuple(q), h0, HT + .4, (), None, ('d_polos', PT), .1, tabrak=False) if 0 else None
                if i % 4 == 1:
                    for k in range(3): u = p + d * (1.2 + k * 1.5); s = SR[(i + k) % 6]; w0, w1 = u + o * .02, u + d * .5 + o * .02; e0, e1 = w0 + o * .7, w1 + o * .7; z0, z1 = 5.5 + k * 1.2, HT + 2.2 - k * .8; [g.tegak('polos', tuple(a_), tuple(b_), z0, z1, np.array(s) * f, .5) for a_, b_, f in ((e0, e1, 1.), (w0, e0, .8), (e1, w1, .8))]
                if i % 4 == 3 and L > 60: j = ('poster', nama('baju')); pp, qq = p + d * .6 + o * .0, q - d * .6 + o * .0; g.tanda(j[1], tuple(pp), tuple(qq), 9., 15., WT[i % len(WT)], (.1, .1, .1) if sum(WT[i % len(WT)]) > 2 else (1, 1, 1), .15, 128)
        g.J.poli('luar', 'polos', shapely.Polygon([g.lok(*p) for p in [*kel, (A, B), (-A, B)]]), HT + 1.2, .25, (.75, .76, .76, 1)); [g.kotak('seng_atap', x - 3, y - 2, x + 3, y + 2, HT + 1.2, HT + 3.6, (.72, .75, .78), .3) for x in (-15, 15) for y in (-30, 0, 30, 60)]
        g.datar('paving', -26, YS - 48, 26, YS - 20, .035, (.94, .92, .90), .4); [g.datar('aspal', -26, YS - a, 26, YS - b, .045, (.9, .9, .9), .28) for a, b in ((44, 37),)]; [g.benda('palem', x, YS - 35.6, .04, x * 9, .9) for x in (-23, -17.5, 17.5, 23)]; [g.benda('perdu', x, YS - 34.9, .04, x * 9, .9) for x in (-25, -21, -19, 19, 21, 25)]
        g.datar('plaza', -14, YS - 36, 14, YS - 20, .06, (.80, .76, .72), .4); g.pijak(-14, YS - 25.5, 14, YS - 22.5, .06, h0)
    [g.lampu(x, y, 3.4, (1, .95, .88), 9., 1.6) for x in (-9, 9) for y in np.arange(YS - 14, B, 14)]; [g.lampu(x, YS - 28, 3.6, (1, .9, .8), 7., 1.3) for x in (-7, 7)]
    [g.lampu(x, YS - y, 5., j=11.) for x in (-20, 0, 20) for y in (46, 34, 24)]
    g.titik('masuk', 0, YS - 30, .06); g.titik('dalam', 0, YS - 12, h0); g.titik('eskalator', -3.6, -7.4, h0); g.titik('lantai1', 8.5, 9, h0 + FH); g.titik('lantai3', 0, 8.5, h0 + 3 * FH); g.titik('bioskop', -9., 30., h0 + 3 * FH, 180)
def petak(g, j, w, d, h, T, nama, wn, l):
    """satu petak toko: 0..w sepanjang koridor, muka di y=0, dalam sampai y=d"""
    g.ruangan(nama, w / 2, 2. if j == 'bioskop' else d / 2, h); R = g.R; TS = T - .02; gelap = sum(wn) < 1.9; fg = (1, 1, 1) if gelap else (.10, .10, .12); DW = np.clip(np.array(wn) * .25 + .68, 0, 1) if j != 'makan' else np.array((.80, .68, .52)); bio = j == 'bioskop'; DW = np.array((.10, .10, .13)) if bio else DW; TF = 3.3
    g.tegak('d_polos', (0, -.02), (w, -.02), h + TF, T, wn if not bio else (.12, .12, .15)); g.datar('d_polos', 0, -.02, w, .5, h + TF, np.array(wn) * .7, 1., True); tw = min(w * .8, 1.05 * (T - h - TF) * max(3, len(nama) * .72)); g.tanda(nama, (w / 2 - tw / 2, -.03), (w / 2 + tw / 2, -.03), h + TF + .12, T - .12, wn if not bio else (.12, .12, .15), fg if not bio else (1, .8, .3), .02, 48)
    if j == 'bioskop': DW = np.array((.36, .30, .42))
    [g.kotak('d_polos', x - .12, -.05, x + .12, .3, h, h + TF, np.array(wn) * .85, padat=True, atas=False) for x in (.12, w - .12)]
    g.dinding((w, 0), (w, d), h, T, (), None, ('d_polos', DW), .08, tabrak=False); g.dinding((w, d), (0, d), h, T, (), None, ('d_polos', DW * .94), .08, tabrak=False); g.dinding((0, d), (0, 0), h, T, (), None, ('d_polos', DW), .08, tabrak=False); g.tabrak([(w, 0), (w, d)], h - .2, T, False); g.tabrak([(w, d), (0, d)], h - .2, T, False); g.tabrak([(0, d), (0, 0)], h - .2, T, False); [g.lampu_plafon(x, y, T, .25, .25) for x in np.arange(1.4, w - .5, 2.4) for y in (2., 5.5, 9.5)] if not bio else None
    if not bio and j != 'makan':   # etalase kaca di kiri-kanan pintu
        k = w * .30; [g.q('kaca_ruang', [(a, .05, h), (b, .05, h), (b, .05, h + TF), (a, .05, h + TF)]) for a, b in ((.24, k), (w - k, w - .24))]; [g.tabrak([(a, .05), (b, .05)], h - .2, h + TF, False) for a, b in ((.24, k), (w - k, w - .24))]; [g.kotak('d_polos', a, .35, b, .95, h, h + .22, (.85, .84, .80)) for a, b in ((.4, k - .2), (w - k + .2, w - .4))]
    asal = g.sim; g.sim = g.sel or f'isi{l}_{int(np.floor((g.M[1][0][1] + 62) / 34))}{int(g.M[1][0][0] > 0)}'   # isi toko digambar hanya saat selantai
    if j == 'baju':
        [g.gantungan(x, y, h, 0, 1.7, 8) for x in np.arange(1.9, w - 1, 2.7) for y in (3.0, 5.6, 8.2)]; g.rak((w - .1, d - 1.), (w - .1, 2.), h, 2.1, .35, 4, isi='sepatu'); g.kasir(w / 2, d - 1.6, h, 180, 2.2, np.array(wn) * .6 + .2); g.orang(w / 2, d - .95, h, -90, ['wanita1', 'wanita2'][R.integers(2)], 'Diam', (.08, .08, .10), (.06, .06, .08)) if R.random() < .4 else None
        for x in (w * .15, w * .85): maneken(g, x, .65, h + .22)
    elif j == 'rak':
        t = 'kosmetik' if nama in ('CANTIKA', 'GLOWRIA', 'HARUM', 'APOTEK SEGAR') else 'buku' if 'BUKU' in nama else 'mainan' if 'MAINAN' in nama else 'sepatu' if nama in ('LANGKAH', 'SEPATUKU', 'SOLEA') else 'sembako'; g.rak((w - .1, d - .4), (w - .1, 1.6), h, 2.3, .35, 5, isi=t); g.rak((.1, 1.6), (.1, d - .4), h, 2.3, .35, 5, isi=t)
        for x in np.arange(2.6, w - 2., 2.4): g.rak((x, 3.), (x, d - 4.), h, 1.4, .35, 3, isi=t); g.rak((x + .02, d - 4.), (x + .02, 3.), h, 1.4, .35, 3, isi=t)
        g.kasir(w / 2, d - 1.6, h, 180, 2.2, np.array(wn) * .6 + .2)
    elif j == 'hp':
        for x in np.arange(1.9, w - 1, 2.4):
            for y in (3., 6., 9.): g.meja(x, y, 1.5, .75, h, .86, (.80, .66, .48)); [g.kotak('d_polos', x + z - .05, y - .1, x + z + .05, y + .1, h + .87, h + .90, HTM) for z in (-.5, -.2, .1, .4)]
        g.tegak('d_nyala', (w - 1., d - .07), (1., d - .07), h + 1.2, h + 2.8, np.clip(np.array(wn) * .6 + .35, 0, 1)); g.kasir(w - 1.6, d - 1.6, h, 180, 1.6, (.9, .9, .9))
    elif j == 'makan':
        g.kotak('d_kayu', .6, d - 4.2, w - .6, d - 3.6, h, h + 1.05, np.array(wn) * .5 + .3, padat=True); [g.layar((x, d - .06), (x + 1.6, d - .06), h + 2.1, h + 2.9, (.80, .45, .12)) if 0 else g.tegak('d_nyala', (x + 1.7, d - .07), (x, d - .07), h + 2.1, h + 2.95, [(.95, .60, .15), (.85, .25, .10), (.25, .60, .30)][int(x) % 3]) for x in np.arange(.8, w - 2, 2.1)]; g.kotak('d_polos', .6, d - .8, w - .6, d - .1, h, h + .9, STN); g.orang(w / 2, d - 2.4, h, -90, ['pria1', 'wanita2', 'pria2'][R.integers(3)], 'Diam', wn, (.06, .06, .08)) if R.random() < .5 else None
        for x in np.arange(1.7, w - 1, 2.5):
            for y in (2.2, 5.4): g.meja(x, y, .9, .8, h, .74, (.66, .46, .28)); [g.kursi(x, y + s * .66, h, -90 * s, (.22, .22, .24)) for s in (-1, 1)]; g.orang(x, y + .62, h, -90, ['wanita1', 'pria1', 'pria2', 'wanita2'][R.integers(4)], 'Sitting_Talking', R.uniform(.1, .8, 3), (.08, .08, .1)) if R.random() < .16 else None
        for x in np.arange(1.7, w - 1, 2.5): g.kotak('d_polos', x - .2, 3.6, x + .2, 4.0, T - 1.3, T - .9, (.95, .75, .40), bawah=True); g.kotak('d_polos', x - .01, 3.79, x + .01, 3.81, T - .9, T, HTM, atas=False)
    else:   # bioskop: lobi gelap + satu studio berundak
        g.datar('d_kain', 0, 0, w, d, h + .012, (.50, .20, .24)); g.datar('d_polos', 0, .1, w, d, T - .07, (.26, .22, .32), 1., True); [g.lampu_plafon(x, y, T - .08, .5, .12) for x in np.arange(2., 13, 3.) for y in (2.5, 6.)]; g.kasir(w * .16, 5., h, 180, 5., (.55, .36, .10)); g.orang(w * .16, 5.8, h, -90, 'wanita1', 'Diam', (.45, .05, .08), (.05, .05, .06)); [g.tanda(t, (4.6 + i * 2.2 + 1.7, d - .06), (4.6 + i * 2.2, d - .06), h + .9, h + 3.3, c, f, .04, 128, bentuk='poster') for i, (t, c, f) in enumerate((('Film A', (.55, .08, .08), (1, .85, .4)), ('Film B', (.06, .16, .34), (.6, .9, 1)), ('Film C', (.12, .30, .20), (.95, .95, .7))))]
        x0 = 14.; g.dinding((x0, 0), (x0, d), h, T, [(1.2, 3.0, 0, 2.4, 'lubang')], ('d_polos', (.36, .30, .42)), ('d_polos', (.24, .20, .30)), .15); g.tanda('STUDIO 1', (x0 - .1, 3.1), (x0 - .1, 1.1), h + 2.5, h + 3.0, (.10, .10, .13), (1, .8, .3), .02, 48); g.dinding((x0, .02), (w, .02), h, T, (), ('d_polos', (.36, .30, .42)), ('d_polos', (.24, .20, .30)), .1); [g.tanda(t, (x0 + 3 + i * 6., -.05), (x0 + 5. + i * 6., -.05), h + .5, h + 3.1, c, f, .04, 128, bentuk='poster') for i, (t, c, f) in enumerate((('Film A', (.55, .08, .08), (1, .85, .4)), ('Film B', (.06, .16, .34), (.6, .9, 1)), ('Film C', (.12, .30, .20), (.95, .95, .7)), ('Film A', (.55, .08, .08), (1, .85, .4)), ('Film B', (.06, .16, .34), (.6, .9, 1))))]
        # layar di dinding dekat pintu; kursi naik menjauhi layar, jadi penonton masuk di lantai bawah lalu naik lorong landai
        g.tanda('ANAK BAJA', (x0 + .22, 3.8), (x0 + .22, d - .8), h + .9, T - .2, (.1, .1, .1), (1, .92, .6), .02, 256, bentuk='layar'); nb = 9; x1 = x0 + 8.; lb = (w - .1 - x1) / nb
        for i in range(nb):
            a = x1 + i * lb; hh = h + i * .26; h2 = h + min(i + 1, nb - 1) * .26
            with g.geser(a, 0, -90):
                g.lantai(-d + .1, 0, -3.2, lb, hh, 'd_kain', (.44, .18, .22)); g.tegak('d_polos', (-d + .1, 0), (-3.2, 0), max(h, hh - .26), hh, (.28, .12, .15)) if i else None
                [g.kursi(-y, .9, hh, -90, (.74, .16, .18)) for y in np.arange(4., d - 1.2, .62)]; g.pijak(-3.2, 0, -.1, lb, hh, h2); g.q('d_kain', [(-3.2, 0, hh), (-.1, 0, hh), (-.1, lb, h2), (-3.2, lb, h2)], C=(.56, .26, .28)); g.kotak('d_nyala', -3.24, .1, -3.18, .3, hh, hh + .05, (.9, .6, .25))
        g.titik('studio', x0 + 6., 2.2, h, 180); g.ruangan('studio bawah', x0 + 4., d / 2, h); g.ruangan('studio atas', w - 1.4, 2.2, h + (nb - 1) * .26)
    g.sim = asal
def maneken(g, x, y, h):
    c = (.92, .90, .86); b = g.R.uniform(.1, .8, 3); W = lambda x, y, z: [*g.lok(x, y), z]; s = g.sim; g.J.pipa(s, 'd_polos', [W(x, y, h + .8), W(x, y, h + 1.05), W(x, y, h + 1.38), W(x, y, h + 1.45)], .15, 7, (*b, 1)); [g.J.pipa(s, 'd_polos', [W(x + k * .08, y, h), W(x + k * .08, y, h + .85)], .06, 5, (*(b * .4), 1)) for k in (-1, 1)]; [g.J.pipa(s, 'd_polos', [W(x + k * .19, y, h + 1.38), W(x + k * .24, y, h + .85)], .04, 5, (*b, 1)) for k in (-1, 1)]; g.J.pipa(s, 'd_polos', [W(x, y, h + 1.45), W(x, y, h + 1.55), W(x, y, h + 1.72)], .08, 7, (*c, 1))
BANGUN = {**merak.BANGUN, **cerita.BANGUN, 'rumah': rumah, 'tk': taman_kanak, 'sd': sekolah_dasar, 'smp': sekolah_menengah, 'sma': sekolah_atas, 'untirta': kampus, 'mall': mall}
def semua():
    O = {}
    for n, (c, a, w, d, r) in LAHAN.items(): g = Gd(n, c, a); BANGUN[n](g); g.dudukkan(); O[n] = g; print(n, 'segitiga', g.J.jumlah(), 'orang', len(g.ORANG), 'pijak', len(g.ATAS), 'dinding', len(g.DND3))
    return O
if __name__ == '__main__': semua()
