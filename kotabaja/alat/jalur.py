"""Jalan raya ke Merak dari data peta: dua badan jalan (pergi, pulang) sebagai garis menerus.
Ruas yang di peta cuma satu garis dua arah digeser ke kiri-kanan supaya jadi empat lajur tanpa pembatas."""
import numpy as np, shapely, heapq, collections
from shapely import LineString, Point
GESER = 3.3
def _graf(S):
    E = collections.defaultdict(list)
    for s, g in S:
        if s['class'] != 'trunk': continue
        n = (s['names'] or {}).get('primary') or ''; k = [tuple(np.round(p, 1)) for p in shapely.get_coordinates(g)]
        for a, z in zip(k[:-1], k[1:]): l = float(np.hypot(a[0] - z[0], a[1] - z[1])) * (1.8 if 'Akses' in n else 1); E[a].append((z, l)); E[z].append((a, l * 5))   # melawan arah gambar = mahal
    return E
def _cari(E, s, t):
    s, t = (min(E, key=lambda q: np.hypot(q[0] - p[0], q[1] - p[1])) for p in (s, t)); D = {s: 0}; Q = [(0, s)]; B = {}
    while Q:
        d, u = heapq.heappop(Q)
        if u == t: break
        if d > D[u]: continue
        for v, l in E[u]:
            if d + l < D.get(v, 1e18): D[v] = d + l; B[v] = u; heapq.heappush(Q, (d + l, v))
    o = [t]
    while o[-1] != s: o.append(B[o[-1]])
    return LineString(o[::-1])
def merak(S, awal, akhir):
    """awal: (titik ujung badan pergi, titik ujung badan pulang) yang sudah ada; akhir: (pergi, pulang) di Merak"""
    E = _graf(S); a, b = _cari(E, awal[0], akhir[0]), _cari(E, akhir[1], awal[1]); satu = []
    def geser(g, lain):
        L = g.length; d = np.linspace(0, L, int(L / 6)); P = np.array([g.interpolate(x).coords[0] for x in d]); t = np.gradient(P, axis=0); t /= np.hypot(*t.T)[:, None]; r = np.array([Point(p).distance(lain) for p in P])
        k = np.clip(1 - r / (2 * GESER), 0, 1); k = np.convolve(np.pad(k, 6, 'edge'), np.ones(13) / 13, 'valid'); Q = P + np.stack([-t[:, 1], t[:, 0]], 1) * (GESER * k)[:, None]
        for _ in range(3): Q[1:-1] = (Q[:-2] + 2 * Q[1:-1] + Q[2:]) / 4
        return LineString(Q), P, r
    ga, P, r = geser(a, b); gb = geser(b, a)[0]; i = 0
    while i < len(P):
        if r[i] < 1.:
            j = i
            while j < len(P) and r[j] < 1.: j += 1
            if j - i > 3: satu.append(LineString(P[i:j]))
            i = j
        i += 1
    return ga, gb, satu
