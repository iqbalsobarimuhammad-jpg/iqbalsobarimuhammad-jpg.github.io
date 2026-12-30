"""Jalur kereta: rangkai ruas rel dari data peta menjadi dua lintasan mulus (lewat Cilegon - Krenceng, dan lewat Merak) untuk kereta di skrip/kereta.gd."""
import numpy as np, heapq
from shapely.geometry import LineString, Point
from shapely.ops import unary_union, linemerge
def lintasan(REL, titik):
    """titik: urutan (x, y) yang harus dilewati; hasil daftar titik berjarak 4 m, dihaluskan"""
    g = {}; K = {}
    def kunci(p):
        for q in ((round(p[0] / 2) + i, round(p[1] / 2) + j) for i in (0, -1, 1) for j in (0, -1, 1)):
            for r in K.get(q, ()):
                if np.hypot(r[0] - p[0], r[1] - p[1]) < 1.6: return r
        r = (float(p[0]), float(p[1])); K.setdefault((round(p[0] / 2), round(p[1] / 2)), []).append(r); return r
    m = linemerge(unary_union([r.simplify(.05) for r in REL])); jalan = []
    for l in getattr(m, 'geoms', [m]):
        s = np.linspace(0, l.length, max(2, int(l.length / 6) + 1)); P = [kunci(l.interpolate(x).coords[0]) for x in s]
        for a, b in zip(P[:-1], P[1:]):
            if a != b: w = float(np.hypot(a[0] - b[0], a[1] - b[1])); g.setdefault(a, {})[b] = w; g.setdefault(b, {})[a] = w
    def cari(a, b):   # Dijkstra; keadaan ikut membawa titik sebelumnya supaya kereta tidak berbalik arah di wesel
        Q = [(0., a, None)]; D = {(a, None): 0.}; dari = {}
        while Q:
            d, p, o = heapq.heappop(Q)
            if p == b:
                H = [p]; k = (p, o)
                while k in dari: k = dari[k]; H.append(k[0])
                return H[::-1]
            if d > D[(p, o)]: continue
            for q, w in g[p].items():
                if o and np.dot(np.subtract(p, o), np.subtract(q, p)) < .3 * w * np.hypot(p[0] - o[0], p[1] - o[1]): continue
                if d + w < D.get((q, p), 1e18): D[(q, p)] = d + w; dari[(q, p)] = (p, o); heapq.heappush(Q, (d + w, q, p))
        raise SystemExit(f'rel terputus {a} {b} terjauh {min(D, key=lambda k: np.hypot(k[0][0] - b[0], k[0][1] - b[1]))[0]}')
    N = list(g); X = np.array(N); dekat = lambda p: N[int(np.argmin(np.hypot(*(X - p).T)))]; L = []
    for a, b in zip(titik[:-1], titik[1:]): z = cari(dekat(a), dekat(b)); L += z if not L else z[1:]
    l = LineString(L); n = int(l.length / 4); P = np.array([l.interpolate(i / n, normalized=True).coords[0] for i in range(n + 1)])
    for _ in range(6): P[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4
    return P
def semua(REL, LHN):
    """[lintasan], [[nama, lintasan ke-, jarak dari awal]]"""
    R = unary_union(REL); st = {}
    for n in ('st_cilegon', 'st_krenceng', 'st_merak'):
        z = LHN[n]; q = np.array(z.exterior.coords); c = np.array(z.centroid.coords[0]); st[n] = min((R.interpolate(R.project(Point((q[i] + q[i + 1]) / 2))).coords[0] for i in range(4)), key=lambda p: Point(p).distance(z))
    L = [lintasan(REL, [(1670, -1050), st['st_cilegon'], st['st_krenceng'], (-2323, 367)]), lintasan(REL, [(-1370, 1585), st['st_merak'], (-1784, 2640)])]; S = []
    for n, k in (('st_cilegon', 0), ('st_krenceng', 0), ('st_merak', 1)): l = LineString(L[k]); S.append([n, k, round(l.project(LHN[n].centroid), 1), round(l.distance(LHN[n]), 2)])
    for P in L: t = np.diff(P, axis=0); a = np.arctan2(t[:, 1], t[:, 0]); b = np.abs((np.diff(a) + np.pi) % (2 * np.pi) - np.pi); print('rel', len(P), 'panjang', round(np.hypot(*t.T).sum()), 'tekuk terbesar', round(np.degrees(b.max()), 1), 'di', P[b.argmax() + 1].round())
    print('stasiun', S); return dict(jalur=[[[round(float(x), 2), round(float(-y), 2)] for x, y in P] for P in L], stasiun=[s[:3] for s in S])
def sambung(REL, x0=-437., lebar=110.):
    """petanya dirapatkan di x0, jadi rel di kedua sisinya meleset 16 m: dilengkungkan halus sampai bertemu"""
    A = [c for r in REL for c in r.coords if abs(c[0] - x0) < 1. and 0 < c[1] < 200]; ka = [c[1] for r in REL if r.bounds[0] > x0 - 1 for c in r.coords if abs(c[0] - x0) < 1 and 0 < c[1] < 200]; ki = [c[1] for r in REL if r.bounds[2] < x0 + 1 for c in r.coords if abs(c[0] - x0) < 1 and 0 < c[1] < 200]
    if not ka or not ki: raise SystemExit(f'sambungan rel tidak ketemu {A}')
    a, b = np.mean(ka), np.mean(ki); m = (a + b) / 2; H = []
    for r in REL:
        if r.distance(Point(x0, m)) > 20: H.append(r); continue
        s = np.arange(0, r.length, 4.); P = np.array([r.interpolate(x).coords[0][:2] for x in s] + [r.coords[-1][:2]]); u = np.clip(1 - np.abs(P[:, 0] - x0) / lebar, 0, 1); u = u * u * (3 - 2 * u); P[:, 1] += np.where(P[:, 0] > x0, m - a, m - b) * u; P[:, 0] = np.where(np.abs(P[:, 0] - x0) < 1, x0, P[:, 0]); H.append(LineString(P))
    print('rel disambung', round(a, 1), round(b, 1), len(REL)); return H
