"""Jalan raya ke Merak dari data peta: dua badan jalan (pergi, pulang) sebagai garis menerus.
Ruas yang di peta cuma satu garis dua arah digeser ke kiri-kanan supaya jadi empat lajur tanpa pembatas."""
import numpy as np, shapely, shapely.ops, heapq, collections
from shapely import LineString, Point
GESER = 3.3
def _graf(S, boleh=lambda s, n, g: s['class'] == 'trunk'):
    E = collections.defaultdict(list)
    for s, g in S:
        n = (s['names'] or {}).get('primary') or ''
        if not boleh(s, n, g): continue
        k = [tuple(np.round(p, 1)) for p in shapely.get_coordinates(g)]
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
    E = _graf(S); return dua_badan(_cari(E, awal[0], akhir[0]), _cari(E, akhir[1], awal[1]))
def dua_badan(a, b):
    satu = []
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

# ---------------------------------------------------------------- kawasan industri dan jalan tembus ke arah Anyer
BARAT = (-17835., -9195.)   # ujung jalan di Anyer, lewat pantai; wilayah main berhenti sedikit sebelumnya
SIMPANG_K = (-3718., 12.)   # jalan kawasan bertemu Katamso
def _patah(L, d=5.):
    n = max(2, int(L.length / d)); Q = np.array([L.interpolate(x).coords[0] for x in np.linspace(0, L.length, n + 1)])
    for _ in range(14): Q[1:-1] = (Q[:-2] + 2 * Q[1:-1] + Q[2:]) / 4
    return LineString(Q)
def kawasan(S, landmark, S_in):
    """-> (E_out, E_in) Asia Raya - Eropa - Australia, dari jalan Merak ke Katamso; (K_out, K_in) Suprapto - Katamso, dari Landmark ke barat; bagian yang menyatu"""
    kws = lambda s, n, g: any(k in n for k in ('Asia Raya', 'Eropa I', 'Australia I')) or (s['class'] == 'service' and g.distance(LineString([(-3718, 20), (-3718, 240)])) < 14 and g.length > 40 and abs(g.bounds[2] - g.bounds[0]) < 60)
    E = _graf(S, kws); ea, eb = _cari(E, (-1541, 2153), SIMPANG_K), _cari(E, SIMPANG_K, (-1548, 2162))
    T = _graf(S, lambda s, n, g: s['class'] == 'trunk' and 'Lingkar' not in n and g.bounds[2] < 120 and g.bounds[1] < 420); ka = _cari(T, landmark, BARAT); kb = _cari(T, BARAT, shapely.get_coordinates(S_in)[-1])
    k = shapely.get_coordinates(kb); i = next(i for i, p in enumerate(k) if Point(p).distance(S_in) < 1.); kb = LineString(k[:i + 1])   # berhenti saat masuk Sudirman
    k = shapely.get_coordinates(ka); i = max(i for i, p in enumerate(k[:60]) if np.hypot(*(p - [52.3, 45.2])) < 26.5); ka = LineString(k[i:])   # mulai saat keluar dari bundaran, bukan ikut memutarinya
    E2, K2 = dua_badan(_patah(ea), _patah(eb)), dua_badan(_patah(ka), _patah(kb)); return E2[:2], K2[:2], E2[2], K2[2]
def belok(a, b, r):
    """dari garis a pindah ke garis b lewat tikungan licin; -> (jalur utuh, tikungannya saja)"""
    p = lambda g: (lambda P: LineString([P[0] - (P[1] - P[0]) / np.hypot(*(P[1] - P[0])) * 30, *P, P[-1] + (P[-1] - P[-2]) / np.hypot(*(P[-1] - P[-2])) * 30]))(shapely.get_coordinates(shapely.remove_repeated_points(g, .05))); a, b = p(a), p(b)
    X = a.intersection(b); X = X if X.geom_type == 'Point' and not X.is_empty else (min(X.geoms, key=lambda q: b.project(q.centroid)).centroid if hasattr(X, 'geoms') and not X.is_empty else shapely.ops.nearest_points(a, b)[0])
    da, db = max(a.project(X) - r, 1), min(b.project(X) + r, b.length - 1); A, B = shapely.ops.substring(a, 30, da), shapely.ops.substring(b, db, b.length - 30); p0, p1, p2 = np.array(A.coords[-1]), np.array(X.coords[0]), np.array(B.coords[0]); t = np.linspace(0, 1, 11)[:, None]; L = p0 * (1 - t) ** 2 + 2 * p1 * t * (1 - t) + p2 * t ** 2
    return LineString(np.vstack([shapely.get_coordinates(A)[:-1], L, shapely.get_coordinates(B)[1:]])), LineString(L)
