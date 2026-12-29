"""Kawasan baja, terminal bus, Sosoro Mall, dan pelabuhan Merak; juga laut, tanggul, dan bukit di latar.
Kerangka pelabuhan: s = sepanjang dermaga (ke utara), n = ke arah laut, titik nol di ujung utara gedung Sosoro."""
import numpy as np, shapely
from shapely import Polygon, LineString, Point, box
from shapely.ops import unary_union
from gedung import *
from gedung import KERJA, ORANYE, KNG, PTH, MRH, BRU, BIRU, silinder
from jaring import Jaring
from pabrik import baja, pipa, garis
AP = 62.28; T0 = np.array([-4826., 8541.]); xs, ys = np.array([np.cos(np.radians(AP)), np.sin(np.radians(AP))]), np.array([-np.sin(np.radians(AP)), np.cos(np.radians(AP))])
W = lambda s, n: tuple(float(v) for v in T0 + xs * s + ys * n)
LAHAN = {'baja': [(-2592., 2595.), 165.5, 200, 220, 420], 'terminal': [(-4673., 8551.), 135., 112, 80, 330], 'sosoro': [W(-90, -50), AP, 188, 104, 380], 'pelabuhan': [W(-83, 80), AP, 202, 156, 420]}
GERBANG = {'baja': (-30., 13.), 'terminal': (-38., 17.)}
JALAN_TAMBAH = [(3.5, [W(16, 30), W(24, 34), (-4852, 8587)]), (3.5, [(-4748, 8463), W(-33, -101)])]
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
def dasar(OUT, LAUT, rumah, main):
    J = Jaring(); U = 480.; D = box(-6200, -2600, 4400, 9900); GW = (.62, .74, .52, 1)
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
                if not (-6100 < a[0] < -4300 and 5200 < a[1] < 9850) or np.hypot(*(b - a)) < .05: continue
                J.quad(f'tebing_{int(a[0] // U)}_{int(a[1] // U)}', 'polos', [[*b, -2.6], [*a, -2.6], [*a, .02], [*b, .02]], C=(.42, .41, .39, 1))
    tr = [shapely.STRtree(z) for z in (rumah, [q for _, _, q in bagi(LAUT)], [q for _, _, q in bagi(main)])]; s = 40.; X = np.arange(-6200, 200, s); Y = np.arange(1600, 9900, s); XX, YY = np.meshgrid(X, Y); H = tinggi_bukit(XX.ravel(), YY.ravel(), *tr).reshape(XX.shape); H[H < 1.5] = -1.
    inn = shapely.contains_xy(dk, XX, YY); N = np.stack([-np.gradient(H, s, axis=1), -np.gradient(H, s, axis=0), np.ones_like(H)], -1); n = 0
    for j in range(len(Y) - 1):
        for i in range(len(X) - 1):
            h = [H[j, i], H[j, i + 1], H[j + 1, i + 1], H[j + 1, i]]
            if max(h) <= 0 or not inn[j, i]: continue
            c = [(*(np.array([.30, .42, .22]) * (.75 + .5 * _derau(XX[b, a], YY[b, a], 90.)) * (1 - .22 * min(max(H[b, a], 0) / 150, 1))), 1.) for b, a in ((j, i), (j, i + 1), (j + 1, i + 1), (j + 1, i))]
            J._t(f'bukit_{int(X[i] // U)}_{int(Y[j] // U)}', 'rumput', [[X[a], H[b, a], -Y[b]] for b, a in ((j, i), (j, i + 1), (j + 1, i + 1), (j + 1, i))], [[N[b, a, 0], N[b, a, 2], -N[b, a, 1]] / np.linalg.norm(N[b, a]) for b, a in ((j, i), (j, i + 1), (j + 1, i + 1), (j + 1, i))], [[X[a] * .25, Y[b] * .25] for b, a in ((j, i), (j, i + 1), (j + 1, i + 1), (j + 1, i))], c, [[0, 1, 2], [0, 2, 3]]); n += 1
    print('dasar', J.jumlah(), 'bukit', n, 'tertinggi', round(float(H.max()))); gabung_bahan(J, {'rumput': (6, .30)}, {'polos': 0}); J.simpan(OUT + 'dasar.glb')
    R = np.random.default_rng(5); L = []; x = R.uniform(-6200, 200, 60000); y = R.uniform(1600, 9900, 60000); m = shapely.contains_xy(main.buffer(420), x, y); x, y = x[m], y[m]; h = np.zeros(len(x)); fx, fy = (x + 6200) / s, (y - 1600) / s; i, j = np.minimum(fx.astype(int), len(X) - 2), np.minimum(fy.astype(int), len(Y) - 2); p, q = fx - i, fy - j; h = (H[j, i] * (1 - p) + H[j, i + 1] * p) * (1 - q) + (H[j + 1, i] * (1 - p) + H[j + 1, i + 1] * p) * q; ok = h > 3
    return np.stack([x[ok], y[ok], h[ok] - .8], 1)[:5200]
# -------------------------------------------------------------------- tempat
import dermaga as dmg
def _setempat(n, P): c, a, *_ = LAHAN[n]; a = np.radians(a); d = np.subtract(P, c); return float(d[0] * np.cos(a) + d[1] * np.sin(a)), float(-d[0] * np.sin(a) + d[1] * np.cos(a))
_m = np.array(dmg.AP_) + (np.array(dmg.KA) - dmg.AP_) * 5.5 / 7; dmg.JEMB = (*_setempat('terminal', W(_m[0] - 90, _m[1] - 50)), dmg.H1)   # jembatan orang masuk sayap kaca Sosoro di lantai atas
LAYAR = [[-5110., -8735., -6900., -8480., 560., .10], [-5200., -8990., -7000., -9350., 640., .45], [-5760., -8230., -5800., -8180., 900., .3]]
BANGUN = {'baja': baja, 'terminal': dmg.terminal, 'sosoro': dmg.sosoro, 'pelabuhan': dmg.pelabuhan}
