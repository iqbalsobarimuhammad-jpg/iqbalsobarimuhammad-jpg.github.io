"""Pantai pasir Anyer dan mercusuar yang bisa dinaiki. Nama tempat usaha karangan; mercusuar mengikuti bentuk umum menara besi putih abad ke-19."""
import numpy as np
from gedung import *
from gedung import silinder
from pabrik import pipa
PASIR = [(-14., 0.), (-10., -.05), (8., -1.38), (14., -1.72), (30., -2.45), (60., -2.6)]   # y setempat -> tinggi pasir; muka laut -1,5
AIR = -1.5
pasir = lambda y: float(np.interp(y, [p[0] for p in PASIR], [p[1] for p in PASIR]))
JERAMI, BAMBU, KY = (.74, .58, .34), (.70, .56, .32), (.46, .31, .19)
def batu(g, x, y, h, r, R, C=(.36, .35, .33), padat=False):
    """bongkah batu: bola gepeng bergerigi"""
    n, m = 8, 4; J = R.uniform(.78, 1.2, (m + 1, n)); J[0] = J[0, 0]; J[-1] = J[-1, 0]; s = R.uniform(.75, 1.15, 3) * [1, 1, .72]; P = lambda i, j: (x + r * J[i, j % n] * s[0] * np.sin(np.pi * i / m) * np.cos(j * 2 * np.pi / n), y + r * J[i, j % n] * s[1] * np.sin(np.pi * i / m) * np.sin(j * 2 * np.pi / n), h + r * J[i, j % n] * s[2] * np.cos(np.pi * i / m)); C = np.array(C) * R.uniform(.8, 1.2)
    for i in range(m - 1 if h > -1 else m):
        for j in range(n): f = R.uniform(.85, 1.1) * (1.05 - .12 * i); g.q('polos', [P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), P(i, j)], C=np.clip(C * f, 0, 1))
def tikungan(P): return np.array(P, float)
def perahu(g, x, y, h, a, L=7., C=(.12, .38, .62), lis=(.92, .90, .84), cadik=True):
    """perahu nelayan berlambung lancip, bercadik bambu"""
    with g.geser(x, y, a):
        X = np.linspace(-1, 1, 11); w = lambda u: .72 * (1 - abs(u) ** 2.6) + .03; z = lambda u: .72 + .55 * abs(u) ** 3; k = lambda u: .30 * abs(u) ** 3; A = lambda u, s, f: (u * L / 2, s * w(u) * f, h + k(u) + (z(u) - k(u)) * (0 if f < .6 else 1))
        for u, v in zip(X[:-1], X[1:]):
            for s in (1, -1):
                Q = [A(u, s, .5), A(v, s, .5), A(v, s, 1.), A(u, s, 1.)]; Q = Q if s < 0 else Q[::-1]; g.q('polos', Q, C=C); g.q('polos', [(p[0], p[1] * .93, p[2]) for p in Q[::-1]], C=(.62, .56, .46)); a_, b_ = A(u, s, 1.), A(v, s, 1.); pipa(g, [a_, b_], .045, lis, 4)
            g.q('polos', [A(u, -1, .5), A(v, -1, .5), A(v, 1, .5), A(u, 1, .5)], C=(.50, .42, .32))
        [g.kotak('polos', u - .14, -.58, u + .14, .58, h + .50, h + .55, KY, .5, bawah=True) for u in (-1.6, 0., 1.6)]
        if cadik:
            for u in (-1.5, 1.5): pipa(g, [(u, -2.5, h + .35), (u, -1.2, h + .95), (u, 1.2, h + .95), (u, 2.5, h + .35)], .045, BAMBU, 5)
            [pipa(g, [(-L * .42, s * 2.5, h + .42), (-L * .36, s * 2.5, h + .32), (L * .36, s * 2.5, h + .32), (L * .42, s * 2.5, h + .5)], .075, BAMBU, 6) for s in (-1, 1)]
def cincin(g, x, y, h, r, t, C, n=16): pipa(g, [(x + r * np.cos(a), y + r * np.sin(a), h) for a in np.linspace(0, 2 * np.pi, n + 1)], t, C, 7)
def pisang(g, x, y, h, a, C=(.95, .76, .06)):   # perahu pisang
    with g.geser(x, y, a):
        pipa(g, [(-2.4, 0, h + .62), (-2.1, 0, h + .42), (1.6, 0, h + .42), (2.2, 0, h + .62), (2.5, 0, h + .85)], .30, C, 9); [pipa(g, [(-1.9, s * .52, h + .20), (1.7, s * .52, h + .20), (2.0, s * .45, h + .34)], .18, (.80, .10, .06), 8) for s in (-1, 1)]; [pipa(g, [(u, -.18, h + .72), (u, -.12, h + .86), (u, .12, h + .86), (u, .18, h + .72)], .025, HTM, 4) for u in np.arange(-1.6, 1.7, .8)]; g.tabrak([(-2.4, -.7), (2.4, -.7), (2.4, .7), (-2.4, .7)], h - .2, h + 1.)
def payung(g, x, y, h, C, D=PUTIH):
    pipa(g, [(x, y, h), (x, y, h + 2.35)], .03, (.85, .85, .83), 5); t = np.linspace(0, 2 * np.pi, 9)
    for i in range(8): A = [(x, y, h + 2.45), (x + 1.35 * np.cos(t[i]), y + 1.35 * np.sin(t[i]), h + 1.95), (x + 1.35 * np.cos(t[i + 1]), y + 1.35 * np.sin(t[i + 1]), h + 1.95)]; [g.q('polos', [*(A if s > 0 else A[::-1]), (A if s > 0 else A[::-1])[-1]], C=np.array(C if i % 2 else D) * (1 if s > 0 else .7)) for s in (1, -1)]
def tikar(g, x, y, h, C, a=0):
    with g.geser(x, y, a): g.kotak('polos', -1., -.7, 1., .7, h, h + .02, C, .5); [g.datar('polos', -.96, -.62 + i * .25, .96, -.54 + i * .25, h + .024, np.array(C) * .6) for i in range(5)]
def saung(g, x, y, a=0, u=1.6, orang=()):
    """gazebo bambu beratap rumbia, lantainya setinggi tempat duduk"""
    with g.geser(x, y, a), g.di('luar'):
        g.kotak('polos', -u, -u, u, u, .40, .48, KY, .5, bawah=True); [g.datar('polos', -u + i * .4 + .02, -u, -u + i * .4 + .38, u, .485, np.array(BAMBU) * (.92 + .1 * (i % 2))) for i in range(int(u / .2))]; g.pijak(-u, -u, u, u, .485)
        for sx in (-1, 1):
            for sy in (-1, 1): pipa(g, [(sx * (u - .1), sy * (u - .1), 0), (sx * (u - .1), sy * (u - .1), 2.5)], .06, BAMBU, 6); g.tabrak([(sx * (u - .1) - .06, sy * (u - .1) - .06), (sx * (u - .1) + .06, sy * (u - .1) - .06), (sx * (u - .1) + .06, sy * (u - .1) + .06), (sx * (u - .1) - .06, sy * (u - .1) + .06)], 0, 2.5)
        for s in (-1, 1): pipa(g, [(s * (u - .1), -u + .1, 1.0), (s * (u - .1), u - .1, 1.0)], .035, BAMBU, 5)
        pipa(g, [(-u + .1, -u + .1, 1.0), (u - .1, -u + .1, 1.0)], .035, BAMBU, 5); g.pelana(-u, -u, u, u, 2.45, 1.25, 'genteng', JERAMI, .55, limas=True); g.meja(0, 0, .9, .6, .485, .34, KAYU2, padat=False)
        for (ox, oy, ar), (j, b) in zip(((-.6, u - .15, 90), (.6, u - .15, 90)), orang): g.orang(ox, oy, .03, ar, j, 'Sitting_Talking' if ox > 0 else 'Sitting_Idle', *b)
def warung(g, nama, C, i, w=5.4, d=4.2):
    """warung pantai terbuka, muka di -y"""
    a, b = w / 2, d / 2; T = 2.55
    with g.di('luar'):
        g.kotak('polos', -a, -b, a, b, 0, .12, (.66, .64, .60), .5); g.pijak(-a, -b, a, b, .12); [pipa(g, [(x, y, .1), (x, y, T)], .06, BAMBU, 6) for x in (-a + .1, a - .1) for y in (-b + .1, b - .1)]; [g.tabrak([(x - .08, -b + .02), (x + .08, -b + .02), (x + .08, -b + .18), (x - .08, -b + .18)], 0, T) for x in (-a + .1, a - .1)]
        g.dinding((a, b), (-a, b), 0, T, (), ('polos', BAMBU), ('polos', BAMBU), .08); [g.dinding(p, q, 0, 1.0, (), ('polos', BAMBU), ('polos', BAMBU), .08) for p, q in (((-a, b), (-a, -b + .9)), ((a, -b + .9), (a, b)))]; g.pelana(-a, -b, a, b, T, 1.15, 'genteng' if i % 2 else 'seng', JERAMI if i % 2 else (.80, .56, .44), .7, dinding=BAMBU)
        g.kotak('polos', -a + .9, -b + .35, a - .9, -b + .95, .12, 1.02, C, .5, padat=True); g.kotak('polos', -a + .8, -b + .28, a - .8, -b + 1.02, 1.02, 1.08, KAYU, .5, bawah=True); g.tanda(nama, (-a + .2, -b - .55), (a - .2, -b - .55), T - .28, T + .30, C, (1, 1, .92), .04, 64)
        g.kotak('polos', -a + .3, b - .7, a - .3, b - .3, 1.3, 1.34, KAYU, .5, bawah=True); [g.kotak('polos', x, b - .62, x + .22, b - .4, 1.34, 1.62, c, .5) for x, c in zip(np.arange(-a + .5, a - .6, .32), ((.80, .12, .08), (.95, .72, .08), (.12, .46, .24), (.10, .30, .62), (.90, .42, .08)) * 4)]
        for k in range(5): x = -a + 1.15 + k * .30; silinder(g, x, -b + .55, 1.08, 1.30, .125, (.34, .56, .16), 8, .08); silinder(g, x, -b + .55, 1.30, 1.34, .08, (.86, .82, .66), 8)
    g.orang(.5, .3, .12, -90, ('wanita2', 'bapak', 'wanita2', 'pria1')[i % 4], ('Kerja', 'Diam', 'Hp', 'Kerja')[i % 4], C, (.12, .12, .15)); g.lampu(0, 0, 2.3, (1, .82, .55), 6., 1.)
    for s in (-1, 1):   # meja makan di muka
        with g.di('luar'): g.kotak('polos', s * 1.7 - .8, -b - 2.9, s * 1.7 + .8, -b - 2.1, .70, .75, KAYU, .5, bawah=True); [pipa(g, [(s * 1.7 + u, -b - 2.5, 0), (s * 1.7 + u, -b - 2.5, .7)], .05, KY, 5) for u in (-.6, .6)]; [(g.kotak('polos', s * 1.7 - .8, -b - 2.5 + v - .15, s * 1.7 + .8, -b - 2.5 + v + .15, .42, .46, KAYU2, .5, bawah=True), [pipa(g, [(s * 1.7 + u, -b - 2.5 + v, 0), (s * 1.7 + u, -b - 2.5 + v, .42)], .04, KY, 4) for u in (-.6, .6)]) for v in (-.75, .75)]
        g.tabrak([(s * 1.7 - .8, -b - 3.4), (s * 1.7 + .8, -b - 3.4), (s * 1.7 + .8, -b - 1.6), (s * 1.7 - .8, -b - 1.6)], 0, .9)
BAJU = [((.86, .30, .22), (.12, .16, .26)), ((.95, .80, .22), (.30, .22, .16)), ((.16, .52, .62), (.72, .66, .54)), ((.92, .92, .88), (.10, .26, .42)), ((.62, .22, .46), (.14, .14, .16)), ((.24, .56, .30), (.52, .46, .36))]
def pantai(g):
    W, D = 190, 140; X = W / 2; R = np.random.default_rng(41); BR, KN = (.05, .34, .46), (.95, .74, .10); BJ = lambda: BAJU[R.integers(6)]; OR = lambda: ['pria1', 'pria2', 'wanita2', 'bapak'][R.integers(4)]
    with g.di('luar'):
        g.datar('paving', -X, -70, X, -43, .025, (.74, .72, .68)); g.datar('aspal', -5.4, -70, 5.4, -58, .03); g.datar('aspal', -84, -58, 84, -51, .03); [g.datar('polos', x - .06, -51, x + .06, -46.2, .034, (.92, .92, .9)) for x in [*np.arange(-80, -14, 3.), *np.arange(16, 82, 3.)]]
        YS = [-43, -36, -28, -21, -14, -10, -6, -2, 2, 5, 8, 11, 14, 22, 30, 45, 70]; XS = np.linspace(-X, X, 39); H = lambda y: pasir(y) + (.028 if y < -10 else 0); N = {(x, y): R.uniform(.93, 1.05) for x in XS for y in YS}
        C = lambda x, y: [*(np.array([1., 1., 1.]) * N[(x, y)] * np.interp(y, [-50, -2, 5, 9, 14, 40], [1, 1, .80, .60, .55, .4])), 1]
        for y0, y1 in zip(YS[:-1], YS[1:]):
            for x0, x1 in zip(XS[:-1], XS[1:]): g.q('pasir', [(x0, y0, H(y0)), (x1, y0, H(y0)), (x1, y1, H(y1)), (x0, y1, H(y1))], [(x0, -y0), (x1, -y0), (x1, -y1), (x0, -y1)], [C(x0, y0), C(x1, y0), C(x1, y1), C(x0, y1)])
        YB = [1., 4., 7., 9.6, 12., 17., 25., 36., 55.]; HB_ = lambda y: max(pasir(y) + .02, AIR + .03)   # buih dan air dangkal
        for y0, y1 in zip(YB[:-1], YB[1:]):
            for x0, x1 in zip(XS[:-1], XS[1:]): g.q('buih', [(x0, y0, HB_(y0)), (x1, y0, HB_(y0)), (x1, y1, HB_(y1)), (x0, y1, HB_(y1))], [(x0, y0 - 9.6), (x1, y0 - 9.6), (x1, y1 - 9.6), (x0, y1 - 9.6)])
        # muka: pagar rendah, gapura
        for a, b in ((-X, -6.4), (6.4, X)): g.kotak('polos', a, -69.9, b, -69.6, 0, .8, (.88, .84, .74), .5, padat=True); [g.kotak('polos', x - .2, -70, x + .2, -69.5, 0, 1.2, BR, .5) for x in np.linspace(a, b, 14)]
        for s in (-1, 1): g.kotak('polos', s * 6.3 - .5, -70.3, s * 6.3 + .5, -69.3, 0, 5.2, (.90, .87, .78), .5, padat=True); g.kotak('polos', s * 6.3 - .56, -70.36, s * 6.3 + .56, -69.24, 0, .9, BR, .5); pipa(g, [(s * 6.3, -69.8, 5.2), (s * 6.3, -69.8, 6.8)], .10, BAMBU, 6)
        g.kotak('polos', -6.9, -70.15, 6.9, -69.45, 4.6, 6.1, BR, .5, bawah=True); g.tanda('PANTAI KARANG SENJA', (-6.6, -70.15), (6.6, -70.15), 4.75, 5.95, BR, (1, .93, .70), .03, 96); g.tanda('TERIMA KASIH - HATI-HATI DI JALAN', (6.6, -69.45), (-6.6, -69.45), 4.75, 5.95, BR, (1, 1, 1), .03, 64)
        for s in (-1, 1):   # pagar bambu di sisi, lalu tanggul batu masuk ke laut
            for y in np.arange(-69, -14, 2.4): pipa(g, [(s * 94.6, y, 0), (s * 94.6, y, 1.5)], .06, BAMBU, 5)
            [pipa(g, [(s * 94.6, -69.6, z), (s * 94.6, -14, z)], .04, BAMBU, 5) for z in (.5, .95, 1.4)]
            for y in np.arange(-15, 47, 1.7): [batu(g, s * (92.2 + R.uniform(-1.2, 2.2)), y + R.uniform(-.6, .6), pasir(y) + R.uniform(.05, .55), R.uniform(.8, 1.7), R) for _ in range(3 if y > 0 else 2)]
            g.tabrak([(s * 94.6, -70), (s * 94.6, -14), (s * 90.6, -13), (s * 90.6, 48)], -3, 3.5, False)
        for y, z in ((46.6, 3.5),): g.tabrak([(-93, y), (93, y)], -3.5, z, False)
        for i, x in enumerate(np.arange(-88, 89, 4.)): silinder(g, x, 44.5, AIR - .15, AIR + .22, .22, (.92, .32, .04) if i % 2 else (.94, .94, .92), 8, .16)
        pipa(g, [(x, 44.5, AIR + .03) for x in np.arange(-90, 91, 6.)], .03, (.92, .80, .20), 4)
    g.lampu(0, -66, 4., (1, .86, .6), 12., 2.)
    with g.geser(9.6, -62): kios(g, 2.6, 2.2, 2.5, (.92, .88, .76), BR, 'KARCIS')
    for i, (x, n, c) in enumerate(((-62, 'IKAN BAKAR BU ROH', (.62, .16, .08)), (-46, 'KELAPA MUDA', (.12, .42, .20)), (-30, 'MI REBUS - KOPI', (.70, .42, .06)), (30, 'SATE BANDENG', (.10, .30, .52)), (46, 'OTAK-OTAK SELAT', (.60, .12, .20)), (62, 'ES CAMPUR SENJA', (.06, .42, .46)))):
        with g.geser(x, -36, 180): warung(g, n, c, i)
    with g.di('luar'):   # rumah bilas & musala
        for x, n, m in ((-82., 'KAMAR BILAS', 4), (82., 'MUSALA', 1)):
            g.dinding((x - 5, -41), (x + 5, -41), 0, 2.9, (), ('polos', (.90, .88, .80)), None, .2); g.dinding((x + 5, -41), (x + 5, -35), 0, 2.9, (), ('polos', (.90, .88, .80)), None, .2); g.dinding((x - 5, -35), (x - 5, -41), 0, 2.9, (), ('polos', (.90, .88, .80)), None, .2); g.dinding((x + 5, -35), (x - 5, -35), 0, 2.9, (), ('polos', (.90, .88, .80)), None, .2); g.pelana(x - 5, -41, x + 5, -35, 2.9, 1.7, 'genteng', (1, .80, .70), .7)
            for k in range(m): xx = x + (k - (m - 1) / 2) * 2.3; g.kotak('polos', xx - .5, -34.9, xx + .5, -34.84, 0, 2.05, BR if m > 1 else KAYU, .5)
            g.tanda(n, (x + 1.8, -34.88), (x - 1.8, -34.88), 2.2, 2.7, BR, (1, 1, 1), .04, 64)
    for i, x in enumerate((-74, -56, -38, -20, 20, 38, 56, 74)): saung(g, x, -19 + (i % 2) * 2.2, 0, 1.6 if i % 3 else 2., [(OR(), BJ()), (OR(), BJ())][:i % 3])
    with g.di('luar'):
        WP = ((.80, .12, .08), (.06, .36, .58), (.92, .66, .05), (.10, .46, .30))
        for i, x in enumerate(np.arange(-69, 72, 11.5)):
            y = -5.5 + (i % 3) * 1.6; h = pasir(y); payung(g, x, y, h - .05, WP[i % 4]); tikar(g, x + .5, y + 1.0, pasir(y + 1.6) + .02, WP[(i + 1) % 4], 4)
            if i % 2: [(g.kotak('polos', x + s * 1.7 - .32, y - .8, x + s * 1.7 + .32, y + .7, h + .22, h + .28, (.90, .88, .82), .5, bawah=True), g.q('polos', [(x + s * 1.7 - .32, y - .8, h + .28), (x + s * 1.7 + .32, y - .8, h + .28), (x + s * 1.7 + .32, y - 1.4, h + .8), (x + s * 1.7 - .32, y - 1.4, h + .8)], C=(.90, .88, .82))) for s in (-1, 1)]
        for x, a in ((-44, 80), (-40.5, 95), (52, 88)): pisang(g, x, 5.6, pasir(5.6), a)
        for i, (x, y) in enumerate(((-34, 4.5), (-32.2, 5), (-33.1, 6.4), (47, 4.4), (45.4, 5.4))): cincin(g, x, y, pasir(y) + .24, .55, .22, WP[i % 4])
        for i, (x, y, a, L) in enumerate(((-66, 5.2, 78, 7.5), (-57, 4.8, 96, 6.5), (24, 27, 20, 8.), (-12, 33, -15, 7.), (68, 24, 10, 7.5), (75, 5., 84, 7.))): perahu(g, x, y, pasir(y) + .05 if y < 9 else AIR - .22, a, L, WP[i % 4]); (g.tabrak([(x - 1.3, y - L * .45), (x + 1.3, y - L * .45), (x + 1.3, y + L * .45), (x - 1.3, y + L * .45)], -2, 1.) if y < 9 else None)
        # menara penjaga pantai, jaring voli, papan
        z = pasir(-3); [pipa(g, [(2 + sx * 1.3, -3 + sy * 1.3, z - .3), (2 + sx, -3 + sy, 3.1)], .08, (.92, .90, .84), 5) for sx in (-1, 1) for sy in (-1, 1)]; g.tabrak([(.7, -4.3), (3.3, -4.3), (3.3, -1.7), (.7, -1.7)], -1, 3); g.kotak('polos', .6, -4.4, 3.4, -1.6, 3.1, 3.25, KY, .5, bawah=True); g.pijak(.6, -4.4, 3.4, -1.6, 3.25); [g.rel(p, q, (.92, .90, .84), 2) for p, q in (((.6, -1.6, 3.25), (3.4, -1.6, 3.25)), ((.6, -4.4, 3.25), (.6, -1.6, 3.25)), ((3.4, -4.4, 3.25), (3.4, -1.6, 3.25)))]; g.pelana(.6, -4.4, 3.4, -1.6, 5.6, .8, 'seng_atap', (.86, .22, .12), .3); [pipa(g, [(x, y, 3.2), (x, y, 5.6)], .05, (.92, .90, .84), 5) for x in (.75, 3.25) for y in (-4.25, -1.75)]; g.tanda('PENJAGA PANTAI', (3.3, -1.55), (.7, -1.55), 3.35, 3.85, (.80, .10, .05), (1, 1, 1), .03, 64)
        pipa(g, [(3.6, -4.4, -.3), (3.6, -4.4, 5.4)], .04, (.85, .85, .85), 5); [g.q('polos', q, C=(.84, .08, .05) if k else (.95, .80, .08)) for k in (0, 1) for q in ([(3.6, -4.4, 4.5 + k * .4), (4.7, -4.3, 4.5 + k * .4), (4.7, -4.3, 4.9 + k * .4), (3.6, -4.4, 4.9 + k * .4)], [(3.6, -4.4, 4.9 + k * .4), (4.7, -4.3, 4.9 + k * .4), (4.7, -4.3, 4.5 + k * .4), (3.6, -4.4, 4.5 + k * .4)])]
        for x in (-22, -13): pipa(g, [(x, -9, -.3), (x, -9, 2.45)], .06, (.30, .32, .35), 6); g.tabrak([(x - .06, -9.06), (x + .06, -9.06), (x + .06, -8.94), (x - .06, -8.94)], -1, 2)
        for i in range(19): x = -22 + i * .5; pipa(g, [(x, -9, 1.45), (x, -9, 2.4)], .008, (.92, .92, .9), 3)
        [pipa(g, [(-22, -9, z), (-13, -9, z)], .014 if 1.5 < z < 2.35 else .03, (.95, .95, .92), 3) for z in (1.45, 1.69, 1.93, 2.17, 2.4)]; silinder(g, -15.3, -6.4, -.30, .0, .17, (.95, .82, .25), 8, .05)
        for x, t, c in ((-8, 'UTAMAKAN KESELAMATAN\nBERENANG SAMPAI PELAMPUNG SAJA', (.72, .08, .05)), (14, 'JAGA PANTAI KITA\nBAWA PULANG SAMPAHMU', (.05, .36, .20)), (40, 'SEWA BANANA BOAT\nPERAHU KE KARANG', (.90, .55, .04))): [pipa(g, [(x + s * 1.2, -12.2, -.1), (x + s * 1.2, -12.2, 2.3)], .05, KY, 5) for s in (-1, 1)]; g.tanda(t, (x - 1.5, -12.25), (x + 1.5, -12.25), 1.2, 2.3, c, (1, 1, 1), .04, 96, dua=True)
        # bingkai foto di tepi pasir
        g.kotak('polos', -3.6, -26.2, 3.6, -25.4, 0, .5, (.88, .86, .80), .5, padat=True); g.tanda('ANYER', (-3.3, -25.8), (3.3, -25.8), .55, 2.15, (.84, .10, .06), (1, 1, 1), .16, 128, dua=True)
        for x, y in ((-86, -29), (-10, -40), (11, -40), (86, -29), (-25, -24), (27, -23)): silinder(g, x, y, .03, .85, .28, (.10, .40, .22), 9, .33); g.tabrak([(x - .3, y - .3), (x + .3, y - .3), (x + .3, y + .3), (x - .3, y + .3)], 0, 1)
    for x, y, a, s in [(-90, -24, 1, 1.05), (-80, -25, 20, .9), (-66, -27, 70, 1.), (-52, -13.5, 140, .95), (-28, -15, 200, 1.05), (-12, -31, 260, .9), (12, -30, 300, 1.), (28, -13.5, 30, 1.05), (45, -26, 90, .9), (52, -14, 150, 1.), (66, -27, 220, 1.05), (80, -14, 280, .95), (90, -22, 330, 1.), (-87, -47, 10, 1.), (87, -47, 50, 1.), (-12, -47, 100, .9), (13, -47, 160, .9)]: g.benda('palem', x, y, 0, a, s); g.tabrak([(x - .2, y - .2), (x + .2, y - .2), (x + .2, y + .2), (x - .2, y + .2)], -1, 3)
    lampu = [(-70, -44), (-36, -44), (36, -44), (70, -44), (-50, -10), (0, -14), (50, -10)]
    for x, y in lampu:
        g.lampu(x, y, 5.4, (1, .82, .56), 15., 2.6)
        with g.di('luar'): pipa(g, [(x, y, -.2), (x, y, 5.6)], .08, (.90, .90, .88), 6); g.kotak('polos', x - .4, y - .2, x + .4, y + .2, 5.5, 5.7, BR, .5); g.datar('d_nyala', x - .35, y - .16, x + .35, y + .16, 5.49, (1, .9, .7), 1., True); g.tabrak([(x - .12, y - .12), (x + .12, y - .12), (x + .12, y + .12), (x - .12, y + .12)], -1, 3)
    [g.kendara(x, -48.6, 90, j) for x, j in ((-78.5, 'mpv'), (-72.5, 'hatch'), (-63.5, 'sedan'), (-54.5, 'mpv'), (-42.5, 'pikap'), (-21.5, 'balap'), (23.5, 'mpv'), (32.5, 'taksi'), (47.5, 'sedan'), (59.5, 'hatch'))]; [g.kendara(68 + i * 1.1, -48.4, 90, ('matic', 'bebek', 'sport', 'listrik')[i % 4]) for i in range(10)]; g.kendara(-60, -63, 0, 'bus'); g.kendara(34, -63, 0, 'angkot')
    for x, y, a, m in ((-20, -7.2, -60, 'Diam'), (-14.6, -7, 220, 'Diam'), (-19, -11.4, 60, 'Pinggang'), (-15, -11, 110, 'Diam'), (-36, 3.4, 100, 'Pinggang'), (50, 3, 80, 'Ngobrol'), (50.9, 3.6, 200, 'Ngobrol'), (-4, 2, 90, 'Hp'), (9, 0, 90, 'Diam'), (9.8, .3, 120, 'Ngobrol'), (20, -2, 70, 'Telepon'), (33, 1.6, 90, 'Hp'), (-50, 0, 90, 'Diam'), (-49.2, .2, 100, 'Ngobrol'), (64, .5, 90, 'Pinggang'), (-26, -31.5, 200, 'Ngobrol'), (-26.9, -32, 20, 'Ngobrol'), (1.2, -28.4, 90, 'Hp'), (-1, -60, -90, 'Diam'), (16, -45, 30, 'Telepon'), (28, 11.5, 90, 'Diam'), (-8, 12.2, 80, 'Diam'), (-7.1, 12, 170, 'Ngobrol'), (70, 9.8, 60, 'Pinggang')): g.orang(x, y, pasir(y) + (.03 if y < -14 else 0), a, OR(), m, *BJ())
    g.orang(2, -3, 3.25, 90, 'pria1', 'Pinggang', (.80, .08, .05), (.90, .78, .10))
    g.titik('masuk', 0, -60, .03); g.titik('pasir', 6, -10, -.05); g.titik('air', 14, 12, pasir(12)); g.titik('warung', -38, -30, .03, 200)
    [g.ruangan(*z) for z in (('tepi air', -5, 7, pasir(7)), ('air dangkal', 20, 18, pasir(18)), ('pasir kiri', -80, -3, pasir(-3)), ('pasir kanan', 80, -8, pasir(-8)), ('parkir', -20, -55, .03))]
# -------------------------------------------------------------------- mercusuar
def mercusuar(g):
    LT, FH, N = 15, 4., 16; H = LT * FH; cx, cy = 0., 5.; PT, BR = (.93, .93, .90), (.05, .28, .44); r = lambda h: 5.5 - 1.15 * h / H; RI = 4.05; sd = lambda i: np.radians(-90 + (i - .5) * 360 / N); at = lambda i, q: (cx + q * np.cos(sd(i)), cy + q * np.sin(sd(i))); BK = {0: (0., 2.5)}
    halaman_ = lambda: None
    with g.di('luar'):
        g.datar('paving', -27.7, -30.7, 27.7, 30.7, .025, (.76, .73, .68)); [g.datar('rumput', *z, .05) for z in ((-26, -28, -6, -12), (9, -28, 26, -14), (-26, 16, -9, 29), (10, 16, 26, 29))]
        for l in range(LT):   # cangkang besi: tiap tingkat bergaris sambungan
            z0, z1 = l * FH, (l + 1) * FH
            for i in range(N):
                b = BK.get(i) if l == 0 else None; f = .84 + .16 * np.cos(sd(i + .5) + .6)
                for a_, b_ in (((b[1], z1),) if b else ((z0, z1),)): g.q('polos', [(*at(i, r(a_)), a_), (*at(i + 1, r(a_)), a_), (*at(i + 1, r(b_)), b_), (*at(i, r(b_)), b_)], C=np.array(PT) * f)
            [g.q('polos', [(*at(i, r(z1) + .09), z1 - .10), (*at(i + 1, r(z1) + .09), z1 - .10), (*at(i + 1, r(z1) + .09), z1 + .10), (*at(i, r(z1) + .09), z1 + .10)], C=(.70, .71, .70)) for i in range(N)]; [g.q('polos', [(*at(i, r(z1) + .09), z1 + .10), (*at(i + 1, r(z1) + .09), z1 + .10), (*at(i + 1, r(z1) - .05), z1 + .10), (*at(i, r(z1) - .05), z1 + .10)], C=(.80, .81, .80)) for i in range(N)]
            for i in ((4, 12) if l % 2 else (0, 8)):
                if l == 0: continue
                zz = z0 + 1.5; m = (np.array(at(i, 1)) + np.array(at(i + 1, 1))) / 2 - [cx, cy]; m /= np.hypot(*m); t = np.array([-m[1], m[0]]); c = np.array([cx, cy]) + m * (r(zz) * np.cos(np.pi / N) + .03); g.q('polos', [(*(c - t * .42), zz - .1), (*(c + t * .42), zz - .1), (*(c + t * .42), zz + 1.3), (*(c - t * .42), zz + 1.3)], C=BR); c = c + m * .02; g.q('d_nyala', [(*(c - t * .30), zz), (*(c + t * .30), zz), (*(c + t * .30), zz + 1.2), (*(c - t * .30), zz + 1.2)], C=(.30, .36, .40))
        for s in (0, 1): p = np.array(at(s, 5.6)); g.kotak('polos', *(p - .16), *(p + .16), 0, 2.7, BR, .5)
        a, b = at(0, 5.75), at(1, 5.75); g.tanda('MERCUSUAR 1885', a, b, 2.55, 3.15, BR, (1, 1, 1), .10, 64); q = [np.array(at(i, 5.8)) for i in range(N + 1)]; [g.tegak('polos', tuple(q[i]), tuple(q[i + 1]), 0, .5, (.52, .52, .50), .5) for i in range(1, N)]
    P = [at(i, RI) for i in range(1, N + 1)]; g.tabrak(P, -.1, H, False); a_, b_ = at(0, RI), at(1, RI); g.tabrak([a_, b_], 2.6, H, False); [g.tabrak([at(i, RI), at(i, 5.6)], -.1, 2.6, False) for i in (0, 1)]; PL = [at(i, 5.62) for i in range(1, N + 1)]; g.tabrak(PL, -.1, 8, False)
    # tangga: satu lajur tiap tingkat, bergantian kiri dan kanan
    S, Y0, Y1 = 2.95, cy - 2.15, cy + 2.35
    for l in range(LT + 1):
        h = l * FH if l else .10; ki = l % 2 == 0   # tangga tingkat ini di kiri (naik ke +y) atau kanan (naik ke -y); lubang di lantai ini = tangga tingkat di bawahnya
        with g.di(f'dalam_{min(l, LT - 1) // 3}'):
            I = [at(i, RI + .02) for i in range(N + 1)]
            if l < LT:
                for i in range(N):
                    z0 = 2.5 if l == 0 and i == 0 else l * FH; g.q('d_polos', [(*I[i + 1], z0), (*I[i], z0), (*I[i], (l + 1) * FH), (*I[i + 1], (l + 1) * FH)], C=np.array((.86, .87, .84)) * (.88 + .12 * (i % 2)))
                    if not (l == 0 and i == 0): I2 = [at(i, RI), at(i + 1, RI)]; g.q('d_polos', [(*I2[1], h), (*I2[0], h), (*I2[0], h + 1.1), (*I2[1], h + 1.1)], C=(.12, .34, .44))
            hx0, hx1 = (cx + S - 1.15, cx + S) if ki else (cx - S, cx - S + 1.15); from shapely import Polygon, box, constrained_delaunay_triangles as cdt; KL = Polygon([at(i, RI + .02 if l < LT else 5.9) for i in range(N)]); 
            if l: KL = KL.difference(box(hx0, min(Y0, Y1), hx1, max(Y0, Y1)))
            for t in cdt(KL).geoms:
                c = list(t.exterior.coords)[:3]; c = c if (c[1][0] - c[0][0]) * (c[2][1] - c[0][1]) - (c[1][1] - c[0][1]) * (c[2][0] - c[0][0]) > 0 else c[::-1]; g.q('d_polos', [(*c[0], h), (*c[1], h), (*c[2], h), (*c[2], h)], C=(.46, .48, .49))
                if l: g.q('d_polos', [(*c[2], h - .12), (*c[1], h - .12), (*c[0], h - .12), (*c[0], h - .12)], C=(.74, .75, .73))
            if l == 0: g.pijak(cx - 5.6, cy - 5.9, cx + 5.6, cy + 4.4, h)
            else:
                q = 4.1 if l < LT else 5.9; u0, u1 = (cx - q, hx0) if ki else (hx1, cx + q); g.pijak(u0, cy - q, u1, cy + q, h); g.pijak(hx0 - .01 if ki else cx - q, cy - q, cx + q if ki else hx1 + .01, Y0, h); g.pijak(hx0 - .01 if ki else cx - q, Y1, cx + q if ki else hx1 + .01, cy + q, h)
                if l == LT: g.pijak(cx + S if ki else cx - q, cy - q, cx + q if ki else cx - S, cy + q, h)
                xr = hx0 if ki else hx1; g.rel((xr, Y0, h), (xr, Y1, h), BR); g.tabrak([(xr, Y0), (xr, Y1)], h - .1, h + 1.2, False); yt = Y1 if ki else Y0; g.rel((hx0, yt, h), (hx1, yt, h), BR, 1); g.tabrak([(hx0, yt), (hx1, yt)], h - .1, h + 1.2, False)
                g.langit(cx - 2.8 if ki else hx1, cy - 2.8, hx0 if ki else cx + 2.8, cy + 2.8, h - .14, 'd_polos', (.74, .75, .73))
            if l < LT:
                x0, x1 = (cx - S, cx - S + 1.15) if ki else (cx + S - 1.15, cx + S); ya, yb = (Y0, Y1) if ki else (Y1, Y0); g.tangga(x0, x1, ya, yb, h, (l + 1) * FH, (.40, .43, .45), 'd_polos', (not ki, ki), BR); xs = x0 if ki else x1; g.tabrak([(xs, ya + (yb - ya) * .03), (xs, yb)], h - .1, h + 1.2, False)   # celah antara tangga dan dinding menara ditutup, naik hanya dari ujungnya
            if l < LT and l % 3 == 0: g.lampu_plafon(cx, cy, (l + 1) * FH - .16, .8, .3)
    [g.tanda(f'LANTAI {l + 1}', (cx + .7, cy + 3.93), (cx - .7, cy + 3.93), l * FH + 1.7, l * FH + 2.1, BR, (1, 1, 1), .02, 32) for l in range(0, LT, 2)] if 0 else None
    # ruang lampu dan balkon
    with g.di('luar'):
        RB, RL = 5.9, 2.6; pv = [at(i, RB) for i in range(N + 1)]; [g.q('polos', [(*at(i, r(H)), H - 1.3), (*at(i + 1, r(H)), H - 1.3), (*pv[i + 1], H - .02), (*pv[i], H - .02)], C=(.80, .81, .80)) for i in range(N)]; [g.q('polos', [(*pv[i], H - .1), (*pv[i + 1], H - .1), (*pv[i + 1], H + .06), (*pv[i], H + .06)], C=BR) for i in range(N)]
        pr = [at(i, RB - .15) for i in range(N + 1)]; [g.rel((*pr[i], H), (*pr[i + 1], H), BR, 1, 1.15) for i in range(N)]
    g.tabrak(pr[:-1], H - .3, H + 3.)
    KS = [(-1.7, 0)]   # rumah lampu di tengah, tiang penyangga di luar lubang tangga
    with g.di('luar'):
        ZL = H + 2.7; cincin_ = [at(i, 4.6) for i in range(N + 1)]
        for i in range(0, N, 2): p = at(i, 4.45); pipa(g, [(*p, H), (*p, ZL)], .07, PT, 6)
        for i in range(N): g.q('polos', [(*at(i + 1, 4.7), ZL), (*at(i, 4.7), ZL), (cx, cy, ZL), (cx, cy, ZL)], C=(.80, .81, .79)); g.q('polos', [(*at(i, 4.7), ZL), (*at(i + 1, 4.7), ZL), (*at(i + 1, 4.7), ZL + .25), (*at(i, 4.7), ZL + .25)], C=BR); g.q('polos', [(*at(i, 4.7), ZL + .25), (*at(i + 1, 4.7), ZL + .25), (*at(i + 1, RL), ZL + .5), (*at(i, RL), ZL + .5)], C=PT)
        [pipa(g, [(*at(i, RL), ZL + .4), (*at(i, RL), ZL + 3.4)], .06, PT, 5) for i in range(0, N, 2)]; silinder(g, cx, cy, ZL + .5, ZL + 1.0, .7, (.30, .34, .36), 12); silinder(g, cx, cy, ZL + 1.0, ZL + 2.8, .85, (1., .93, .70), 12, .85, mat='d_nyala')
        [g.q('kaca_ruang', [(*at(i, RL - .05), ZL + .5), (*at(i + 1, RL - .05), ZL + .5), (*at(i + 1, RL - .05), ZL + 3.4), (*at(i, RL - .05), ZL + 3.4)]) for i in range(N)]
        for k in range(4): a0, a1 = k * np.pi / 8, (k + 1) * np.pi / 8; silinder(g, cx, cy, ZL + 3.4 + 2.0 * np.sin(a0), ZL + 3.4 + 2.0 * np.sin(a1), 2.95 * np.cos(a0), BR, N, max(2.95 * np.cos(a1), .03), k == 3)
        silinder(g, cx, cy, ZL + 3.3, ZL + 3.42, 2.95, PT, N); pipa(g, [(cx, cy, ZL + 5.3), (cx, cy, ZL + 7.4)], .06, (.3, .3, .32), 5); g.kotak('d_nyala', cx - .16, cy - .16, cx + .16, cy + .16, ZL + 7.4, ZL + 7.7, (1, .10, .06))
    g.langit(cx - 3.2, cy - 3.2, cx + 3.2, cy + 3.2, ZL - .02, 'd_polos', (.8, .8, .8)); g.gerak('suar', (cx, cy, ZL + 1.9), (cx, cy, ZL + 1.9)); g.lampu(cx, cy, 3.2, (1, .9, .75), 7., .8); g.lampu(cx, cy - 7, 3.2, (1, .86, .6), 9., 1.6)
    # halaman: titik nol, pondasi lama, rumah penjaga
    pagar_keliling(g, 56, 62, 0., 7., 'KAWASAN MERCUSUAR', BR, C=(.92, .91, .86), besi=BR, sub='TITIK NOL ANYER - PANARUKAN', T=1.5, pos=False)
    with g.di('luar'):
        x, y = 16., -4.; silinder(g, x, y, 0, .35, 4.2, (.52, .46, .40), 18, padat=False); g.pijak(x - 3.6, y - 3.6, x + 3.6, y + 3.6, .35); silinder(g, x, y, .35, .7, 2.2, (.60, .54, .46), 14); g.kotak('polos', x - .8, y - .8, x + .8, y + .8, .7, 1.9, PT, .5); [g.tegak('polos', p, q, 1.9, 4.6, PT) for p, q in ()]
        b0 = [(x - .55, y - .55), (x + .55, y - .55), (x + .55, y + .55), (x - .55, y + .55)]; b1 = [(x - .22, y - .22), (x + .22, y - .22), (x + .22, y + .22), (x - .22, y + .22)]; [g.q('polos', [(*b0[i], 1.9), (*b0[(i + 1) % 4], 1.9), (*b1[(i + 1) % 4], 5.2), (*b1[i], 5.2)], C=np.array(PT) * (.9 if i % 2 else 1)) for i in range(4)]; [g.q('polos', [(*b1[i], 5.2), (*b1[(i + 1) % 4], 5.2), (x, y, 5.8), (x, y, 5.8)], C=PT) for i in range(4)]
        for p, q in (((x - .75, y - .8), (x + .75, y - .8)), ((x - .8, y + .75), (x - .8, y - .75))): g.tanda('0 KM\nANYER - PANARUKAN', p, q, .95, 1.75, (.10, .12, .14), (.95, .84, .45), .04, 96)
        g.tabrak([(x + 2.2 * np.cos(a), y + 2.2 * np.sin(a)) for a in np.arange(0, 6.2, np.pi / 4)], 0, 5)
        [pipa(g, [(x - 7, y - 5 + s * 1.3, 0), (x - 7, y - 5 + s * 1.3, 1.5)], .05, KY, 5) for s in (-1, 1)]; g.tanda('PONDASI MENARA LAMA\nRUNTUH DITERJANG TSUNAMI 1883', (x - 7.02, y - 3.4), (x - 7.02, y - 6.6), .9, 1.8, (.24, .17, .11), (.95, .90, .78), .04, 64, dua=True)
        X0, Y_ = -24., -8.; g.dinding((X0, Y_), (X0 + 11, Y_), 0, 3., [(4.6, 5.8, 0, 2.2, 'jendela'), (1.2, 3.2, .9, 2.2, 'jendela'), (7.4, 9.6, .9, 2.2, 'jendela')], ('polos', PT), None, .2); g.dinding((X0 + 11, Y_), (X0 + 11, Y_ + 7), 0, 3., (), ('polos', PT), None, .2); g.dinding((X0 + 11, Y_ + 7), (X0, Y_ + 7), 0, 3., (), ('polos', PT), None, .2); g.dinding((X0, Y_ + 7), (X0, Y_), 0, 3., (), ('polos', PT), None, .2); g.pelana(X0, Y_, X0 + 11, Y_ + 7, 3., 2.2, 'genteng', (1, .72, .60), .9, limas=True); g.tanda('RUMAH PENJAGA', (X0 + 6.4, Y_ - .12), (X0 + 9.6, Y_ - .12), 2.35, 2.75, BR, (1, 1, 1), .04, 48); g.kotak('polos', X0 + 1, Y_ + .3, X0 + 10, Y_ + .4, 0, 3, (.16, .17, .18), .5)
        [(g.kotak('polos', a - .8, b - .22, a + .8, b + .22, .40, .46, KAYU, .5, bawah=True), [g.kotak('polos', a + s * .6 - .06, b - .18, a + s * .6 + .06, b + .18, 0, .40, (.4, .4, .4), .5) for s in (-1, 1)], g.tabrak([(a - .8, b - .22), (a + .8, b - .22), (a + .8, b + .22), (a - .8, b + .22)], 0, .8)) for a, b in ((-4, 27.5), (4, 27.5), (9.4, -18))]
    for x, y, a, s in ((-20, -20, 0, 1.), (-12, 24, 90, 1.05), (20, -23, 40, .95), (20, 23, 170, 1.), (-22, 20, 260, .9)): g.benda('palem', x, y, 0, a, s)
    [g.benda('perdu', x, -13 if x < 0 else -15, .03, x * 7, .8) for x in (-24, -20, -16, -12, -8, 11, 15, 19, 23)]
    for x, y in ((-6.5, -20), (6.5, -20), (-14, 10), (13, 12)):
        g.lampu(x, y, 4., (1, .82, .56), 9., 1.4)
        with g.di('luar'): pipa(g, [(x, y, 0), (x, y, 3.9)], .07, BR, 6); g.kotak('d_nyala', x - .16, y - .16, x + .16, y + .16, 3.9, 4.3, (1, .9, .7)); g.tabrak([(x - .1, y - .1), (x + .1, y - .1), (x + .1, y + .1), (x - .1, y + .1)], 0, 3)
    [g.orang(x, y, h, a, j, m, *b) for x, y, h, a, j, m, b in ((2.4, -8.6, .03, 200, 'bapak', 'Ngobrol', BAJU[3]), (1.4, -9, .03, 20, 'wanita2', 'Diam', BAJU[0]), (12, -8.4, .03, 60, 'pria1', 'Hp', BAJU[2]), (-4, 27.4, .03, 90, 'pria2', 'Sitting_Idle', BAJU[5]), (cx - 3.6, cy + 3.4, H, 130, 'wanita2', 'Hp', BAJU[1]), (cx - 4.7, cy + .4, H, 170, 'pria2', 'Diam', BAJU[0]))]; [g.kendara(-13.5 + i * 1.1, -26, 90, j) for i, j in enumerate(('matic', 'bebek', 'sport'))]; g.kendara(14, -26, 0, 'mpv')
    g.titik('masuk', 0, -22, .03); g.titik('puncak', cx + 1.0 - 1.0, cy + 4.9, H); g.titik('pintu', 0, cy - 7.5, .03); [g.ruangan(*z) for z in (('dalam menara', cx, cy, .10), ('lantai 6', cx, cy, 5 * FH), ('balkon laut', cx, cy + 5.0, H), ('balkon jalan', cx, cy - 5.0, H), ('titik nol', 13, -7, .35))]
