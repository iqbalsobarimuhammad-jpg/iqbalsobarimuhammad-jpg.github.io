"""Terminal bus, Sosoro Mall, dan pelabuhan Merak; juga laut, tanggul, dan bukit di latar.
Kerangka pelabuhan: s = sepanjang dermaga (ke utara), n = ke arah laut, titik nol di ujung utara gedung Sosoro."""
import numpy as np, shapely
from shapely import Polygon, LineString, Point, box
from shapely.ops import unary_union
from gedung import *
from gedung import KERJA, ORANYE, KNG, PTH, MRH, BRU, BIRU, silinder
from jaring import Jaring
from pabrik import pipa, garis
import kawasan as kws, anyer, susut
AP = 62.28; T0 = np.array(susut.titik(-4826., 8541.)); xs, ys = np.array([np.cos(np.radians(AP)), np.sin(np.radians(AP))]), np.array([-np.sin(np.radians(AP)), np.cos(np.radians(AP))])
W = lambda s, n: tuple(float(v) for v in T0 + xs * s + ys * n)
LAHAN = {'terminal': [susut.titik(-4673., 8551.), 135., 112, 80, 330], 'sosoro': [W(-90, -50), AP, 188, 104, 380], 'pelabuhan': [W(-83, 80), AP, 202, 156, 420]}
GERBANG = {'terminal': (-38., 17.)}
JALAN_TAMBAH = [(3.5, [W(16, 30), W(24, 34), susut.titik(-4852, 8587)]), (3.5, [susut.titik(-4748, 8463), W(-33, -101)])]
KAPAL = (-30., 59., 10., 92.)   # s sumbu kapal, n haluan, setengah lebar, panjang
def tepi_dermaga():
    kotak = lambda a, b, c, d: Polygon([W(a, c), W(b, c), W(b, d), W(a, d)])
    q = unary_union([kotak(-184, -66, 1.5, 35.5), kotak(-66, 18, 1.5, 59)]); return q, kotak(-184, 18, 30, 158).difference(q), kotak(KAPAL[0] - 5.2, KAPAL[0] + 5.2, 50, 66)
# -------------------------------------------------------------------- laut, tebing pantai, bukit
def _derau(x, y, s):
    x, y = x / s, y / s; i, j = np.floor(x), np.floor(y); f, g = x - i, y - j; f, g = f * f * (3 - 2 * f), g * g * (3 - 2 * g); h = lambda a, b: np.modf(np.abs(np.sin(a * 127.1 + b * 311.7) * 43758.5453))[0]
    return (h(i, j) * (1 - f) + h(i + 1, j) * f) * (1 - g) + (h(i, j + 1) * (1 - f) + h(i + 1, j + 1) * f) * g
BUKIT = []
def tinggi_bukit(x, y, rumah, laut, main):
    P = shapely.points(x, y); d = lambda t: t.query_nearest(P, return_distance=True, all_matches=False)[1]; a = np.minimum(np.minimum(d(rumah) - 45, d(laut) - 25), d(main) - 60); a = np.maximum(a, 0)
    return 150 * (1 - np.exp(-a / 330)) * (.45 + .75 * _derau(x, y, 420.) * (.6 + .4 * _derau(x + 90, y, 130.)) + .12 * _derau(x, y, 55.))
def dasar(OUT, LAUT, rumah, main, pabrik):
    KP = anyer.kolam_pantai(); LAUT = LAUT.union(KP).buffer(0); MK = LineString(shapely.get_coordinates(KP.exterior)[:2]).buffer(3); J = Jaring(); U = 480.; D = box(*susut.B); GW = (.62, .74, .52, 1)
    def bagi(g):
        x0, y0, x1, y1 = g.bounds
        for i in range(int(x0 // U), int(x1 // U) + 1):
            for j in range(int(y0 // U), int(y1 // U) + 1):
                q = shapely.clip_by_rect(g, i * U, j * U, (i + 1) * U, (j + 1) * U)
                if not q.is_empty: yield i, j, q
    dk = main.buffer(1050).simplify(20); darat = D.intersection(dk).difference(LAUT)
    for i, j, q in bagi(darat): J.poli(f'tanah_{i}_{j}', 'rumput', q, -.28, 1., GW)
    for i, j, q in bagi(LAUT.simplify(.5).intersection(dk)): J.poli(f'laut_{i}_{j}', 'laut', q.segmentize(120.), -1.5, 1.)
    for p in getattr(LAUT, 'geoms', [LAUT]):   # tebing batu
        for r in (p.exterior, *p.interiors):
            c = shapely.get_coordinates(r.segmentize(25.)); c = c if r.is_ccw == (r is p.exterior) else c[::-1]
            for a, b in zip(c[:-1], c[1:]):
                if shapely.distance(main, Point(a)) > 1040 or np.hypot(*(b - a)) < .05 or MK.contains(LineString([a, b])): continue
                J.quad(f'tebing_{int(a[0] // U)}_{int(a[1] // U)}', 'polos', [[*b, -2.6], [*a, -2.6], [*a, .02], [*b, .02]], C=(.42, .41, .39, 1))
    tr = [shapely.STRtree(z) for z in (rumah, [q for _, _, q in bagi(LAUT)], [q for _, _, q in bagi(unary_union([main, kws.DAERAH, pabrik.buffer(40)]))])]; R = np.random.default_rng(5); O = []; dkm = main.buffer(420); shapely.prepare(dkm); shapely.prepare(dk)
    for X0, X1, Y0, Y1, banyak in ((-4600, 1200, 900, 5000, 4200), (-8400, -2600, -4900, 700, 4200)): O.append(_bukit(J, tr, dk, dkm, R, U, X0, X1, Y0, Y1, banyak))
    print('dasar', J.jumlah()); gabung_bahan(J, {'rumput': (6, .30)}, {'polos': 0}); J.simpan(OUT + 'dasar.glb'); return np.vstack(O)
def _bukit(J, tr, dk, dkm, R, U, X0, X1, Y0, Y1, banyak):
    s = 40.; X = np.arange(X0, X1, s); Y = np.arange(Y0, Y1, s); XX, YY = np.meshgrid(X, Y); inn = shapely.contains_xy(dk, XX, YY); H = np.full(XX.shape, -1.); H[inn] = tinggi_bukit(XX[inn], YY[inn], *tr); H[H < 1.5] = -1.
    N = np.stack([-np.gradient(H, s, axis=1), -np.gradient(H, s, axis=0), np.ones_like(H)], -1); n = 0
    for j, i in zip(*np.where(inn[:-1, :-1] & inn[1:, 1:] & inn[1:, :-1] & inn[:-1, 1:])):
        h = [H[j, i], H[j, i + 1], H[j + 1, i + 1], H[j + 1, i]]
        if max(h) <= 0: continue
        c = [(*(np.array([.30, .42, .22]) * (.75 + .5 * _derau(XX[b, a], YY[b, a], 90.)) * (1 - .22 * min(max(H[b, a], 0) / 150, 1))), 1.) for b, a in ((j, i), (j, i + 1), (j + 1, i + 1), (j + 1, i))]
        J._t(f'bukit_{int(X[i] // U)}_{int(Y[j] // U)}', 'rumput', [[X[a], H[b, a], -Y[b]] for b, a in ((j, i), (j, i + 1), (j + 1, i + 1), (j + 1, i))], [[N[b, a, 0], N[b, a, 2], -N[b, a, 1]] / np.linalg.norm(N[b, a]) for b, a in ((j, i), (j, i + 1), (j + 1, i + 1), (j + 1, i))], [[X[a] * .25, Y[b] * .25] for b, a in ((j, i), (j, i + 1), (j + 1, i + 1), (j + 1, i))], c, [[0, 1, 2], [0, 2, 3]]); n += 1
    print('bukit', n, 'tertinggi', round(float(H.max()))); x = R.uniform(X0, X1, 90000); y = R.uniform(Y0, Y1, 90000); m = shapely.contains_xy(dkm, x, y); x, y = x[m], y[m]; fx, fy = (x - X0) / s, (y - Y0) / s; i, j = np.minimum(fx.astype(int), len(X) - 2), np.minimum(fy.astype(int), len(Y) - 2); p, q = fx - i, fy - j; h = (H[j, i] * (1 - p) + H[j, i + 1] * p) * (1 - q) + (H[j + 1, i] * (1 - p) + H[j + 1, i + 1] * p) * q; ok = h > 3
    return np.stack([x[ok], y[ok], h[ok] - .8], 1)[:banyak]
# -------------------------------------------------------------------- tempat
import dermaga as dmg
def _setempat(n, P): c, a, *_ = LAHAN[n]; a = np.radians(a); d = np.subtract(P, c); return float(d[0] * np.cos(a) + d[1] * np.sin(a)), float(-d[0] * np.sin(a) + d[1] * np.cos(a))
_m = np.array(dmg.AP_) + (np.array(dmg.KA) - dmg.AP_) * 5.5 / 7; dmg.JEMB = (*_setempat('terminal', W(_m[0] - 90, _m[1] - 50)), dmg.H1)   # jembatan orang masuk sayap kaca Sosoro di lantai atas
LAHAN |= kws.LAHAN | anyer.LAHAN; GERBANG |= kws.GERBANG | anyer.GERBANG
_l = lambda x, y: (lambda q: (q[0], -q[1]))(susut.titik(x, y, 'merak'))
LAYAR = [[*_l(-5110., 8735.), *_l(-6900., 8480.), 560., .10], [*_l(-5200., 8990.), *_l(-7000., 9350.), 640., .45], [*_l(-5760., 8230.), *_l(-5800., 8180.), 900., .3], *anyer.LAYAR]
BANGUN = {'terminal': dmg.terminal, 'sosoro': dmg.sosoro, 'pelabuhan': dmg.pelabuhan, **kws.BANGUN, **anyer.BANGUN}
