"""Bangun dunia dari data peta terbuka: python dunia.py --peta <folder parquet>
Keluar: aset/dunia/kota.glb, dunia.json (letak benda, jalur kendaraan), tinggi.bin, lampu.png
Data peta (c) kontributor OpenStreetMap (ODbL), Overture Maps, Google Open Buildings, Microsoft."""
import sys, os, json, numpy as np, shapely, struct, time
from shapely import Point, Polygon, LineString, MultiPolygon, box
from shapely.ops import unary_union, linemerge
import pyarrow.parquet as pq
from jaring import Jaring
t0 = time.time(); PETA = sys.argv[sys.argv.index('--peta') + 1] + '/'; ASET = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'aset')); OUT = ASET + '/dunia/'; os.makedirs(OUT, exist_ok=True)
X0, Y0 = 106.0432, -6.0122; K = 111320 * np.cos(np.radians(6.0122)), 110574; M = lambda g: shapely.transform(g, lambda a: (a - [X0, Y0]) * K); R = np.random.default_rng(11)
C = np.array([52.3, 45.2]); PC = Point(C); RD, RJ, RB = 330., 640., 760.   # radius rinci, jalan, bangunan
X2 = lambda a, b: a[..., 0] * b[..., 1] - a[..., 1] * b[..., 0]
G = lambda g: list(getattr(g, 'geoms', [g])) if g is not None and not g.is_empty else []
xy = lambda g: shapely.get_coordinates(g)
def buka(g, r): return g.buffer(-r).buffer(r)
def tutup(g, r): return g.buffer(r).buffer(-r)
# ---------------------------------------------------------------- jalan
S = [(s, M(shapely.from_wkb(s['geometry']))) for s in pq.read_table(PETA + 'detail_segment.parquet').to_pylist() if s['subtype'] == 'road']
S2 = [(s, M(shapely.from_wkb(s['geometry']))) for s in pq.read_table(PETA + 'segment.parquet').to_pylist() if s['subtype'] == 'road'] if 1 else []
S2 = [x for x in S2 if x[1].distance(PC) < RJ]
UT = [(s, g) for s, g in S if s['class'] in ('trunk', 'tertiary') and g.distance(PC) < RJ]; nm = lambda s: (s['names'] or {}).get('primary') or ''
def rantai(cocok): m = linemerge([g for s, g in UT if cocok(s, g)]); return max(G(m), key=lambda q: q.length)
T_in = rantai(lambda s, g: 'Tirtayasa' in nm(s) and xy(g)[-1][0] < 58); T_out = rantai(lambda s, g: 'Tirtayasa' in nm(s) and xy(g)[-1][0] > 58); S_out = rantai(lambda s, g: 'Sudirman' in nm(s) and (xy(g)[0][0] == xy(g)[0][0]) and np.hypot(*(xy(g)[-1] - [39.6, 59.8])) > 5 and g.distance(Point(33.8, 51.3)) < 330 and xy(g)[-1][0] < xy(g)[0][0] and xy(g)[-1][1] > 60 and np.hypot(*(xy(g)[-1] - [39.6, 59.8])) > 5)
S_in = rantai(lambda s, g: 'Sudirman' in nm(s) and np.hypot(*(xy(g)[-1] - [39.6, 59.8])) < 2); P_out = rantai(lambda s, g: 'Suprapto' in nm(s)); B_in = rantai(lambda s, g: 'Beji' in nm(s))
LEN = dict(T=4.5, S=3.9, P=4.6, B=4.0); potong = lambda g: g.intersection(PC.buffer(RJ))
bT, bS, bP, bB = unary_union([T_in, T_out]).buffer(LEN['T']), unary_union([S_in, S_out]).buffer(LEN['S']), P_out.buffer(LEN['P']), B_in.buffer(LEN['B'])
hub = [g for s, g in UT if s['class'] == 'trunk' and nm(s) == '' and g.distance(PC) > 40]; bh = unary_union(hub).buffer(4) if hub else Polygon()
jauh = PC.buffer(75)
isiS = Polygon([*xy(S_out)[:4], *xy(S_in)[-5:]]).buffer(0)   # Sudirman satu badan jalan
def sela(a, b): return Polygon(np.vstack([xy(a), xy(b)[::-1] if np.hypot(*(xy(b)[-1] - xy(a)[-1])) < np.hypot(*(xy(b)[0] - xy(a)[-1])) else xy(b)])).buffer(0)
mS = sela(S_out, S_in); mS = mS.intersection(unary_union([S_out, S_in]).buffer(9)); mT = sela(T_in, T_out)
UTAMA = unary_union([bT, bS, bP, bB, bh, PC.buffer(25.6), mS])
UTAMA = tutup(UTAMA, 5).intersection(PC.buffer(RJ)); MED = mT.difference(unary_union([T_in, T_out]).buffer(3.72)); MED = unary_union([q for q in G(buka(MED, .22)) if q.area > 6]).difference(PC.buffer(29)); MED = buka(MED, .25)
KEC = []; lebar = {'residential': 2.5, 'unclassified': 3, 'living_street': 2, 'service': 2.3, 'secondary': 3.5, 'tertiary': 3.5, 'primary': 4}
for s, g in S2:
    if s['class'] in lebar and not (s['class'] == 'tertiary' and 'Beji' in nm(s)): KEC.append(g.buffer(lebar[s['class']], cap_style='flat' if 0 else 'round'))
KECIL = unary_union(KEC).difference(UTAMA).intersection(PC.buffer(RJ)); JALAN = unary_union([UTAMA, KECIL]); PULAU = PC.buffer(13.0, 24); ASPAL_U = UTAMA.difference(PULAU).difference(MED)
# ---------------------------------------------------------------- plaza & trotoar
def baji(a, b, r, luar):   # daerah antara dua ruas mulai dari bundaran
    pa = [a.interpolate(d if np.hypot(*(xy(a)[0] - C)) < 40 else a.length - d) for d in np.linspace(0, r, 12)]; pb = [b.interpolate(d if np.hypot(*(xy(b)[0] - C)) < 40 else b.length - d) for d in np.linspace(0, r, 12)]; return Polygon([*[(p.x, p.y) for p in pa], *[(p.x, p.y) for p in pb[::-1]]]).buffer(0)
PLZ1 = max(G(buka(baji(P_out, S_out, 88, 0).difference(JALAN.buffer(.0)), 1.2)), key=lambda g: g.area); PLZ2 = max(G(buka(baji(S_in, B_in, 62, 0).difference(UTAMA), 1.2)), key=lambda g: g.area); PLZ = unary_union([PLZ1, PLZ2]).buffer(-.02)
TROT = UTAMA.buffer(3.1).difference(UTAMA).difference(KECIL.buffer(.6)).intersection(PC.buffer(RD + 80)); TROT = unary_union([q for q in G(buka(TROT, .7)) if q.area > 12]).difference(PLZ)
NAIK = unary_union([PLZ, TROT]); 
# ---------------------------------------------------------------- bangunan
UT33, KC3 = unary_union([UTAMA.buffer(3.3), KECIL.buffer(.3)]), JALAN; UTd, NKd = UTAMA.simplify(.2), NAIK.simplify(.2); [shapely.prepare(x) for x in (UT33, KC3, UTd, NKd)]
BG = []
for b in pq.read_table(PETA + 'building.parquet', columns=['geometry', 'bbox']).to_pylist():
    x = b['bbox']
    if not (106.034 < x['xmin'] < 106.0525 and -6.0215 < x['ymin'] < -6.003): continue
    for g in G(M(shapely.from_wkb(b['geometry']))):
        d = g.distance(PC)
        if d > RB or d < 8: continue
        if (Z := NKd if d < 90 else UTd).intersects(g) and g.intersection(Z).area > .25 * g.area and not g.distance(Point(48, 74)) < 1: continue
        Z = UT33 if d < RD + 100 else KC3; g = (g.difference(shapely.clip_by_rect(Z, g.bounds[0] - 1, g.bounds[1] - 1, g.bounds[2] + 1, g.bounds[3] + 1)) if Z.intersects(g) else g).simplify(.5); g = max(G(g), key=lambda q: q.area, default=None)
        if g is None or g.area < 14 or not g.is_valid: continue
        BG.append(Polygon(shapely.remove_repeated_points(g.exterior, .4)))
tr = shapely.STRtree(BG); buang = set()
for i, j in zip(*tr.query(BG, 'intersects')):
    if i < j and j not in buang and i not in buang and BG[i].intersection(BG[j]).area > .3 * min(BG[i].area, BG[j].area): buang.add(i if BG[i].area < BG[j].area else j)
BG = [b for i, b in enumerate(BG) if i not in buang]; print('bangunan', len(BG), 'dibuang', len(buang), round(time.time() - t0, 1))
SB = unary_union(BG); SBk = SB.buffer(-.15); shapely.prepare(SBk); shapely.prepare(SB); UT08 = UTAMA.buffer(.8); shapely.prepare(UTAMA); shapely.prepare(KECIL)
# ---------------------------------------------------------------- jaring permukaan
J = Jaring(); UB = 120.
def petak(g, u=UB):
    if g.is_empty: return
    x0, y0, x1, y1 = g.bounds
    for i in range(int(np.floor(x0 / u)), int(np.ceil(x1 / u))):
        for j in range(int(np.floor(y0 / u)), int(np.ceil(y1 / u))):
            q = shapely.clip_by_rect(g, i * u, j * u, (i + 1) * u, (j + 1) * u)
            if not q.is_empty: yield f'{i}_{j}', q
def lantai(g, mat, h=0., k=1., Cw=(1, 1, 1, 1), pre='lantai', arah=None):
    for n, q in petak(g): J.poli(f'{pre}_{n}', mat, q, h, k, Cw, arah)
dekat, jauh2 = PC.buffer(RD + 60), PC.buffer(RJ).difference(PC.buffer(RD + 60))
lantai(ASPAL_U, 'aspal'); lantai(KECIL, 'aspal_tambal')
SISA = PC.buffer(RB + 40).difference(JALAN).difference(NAIK).difference(PULAU).difference(MED); PAV = SISA.intersection(UTAMA.buffer(19)).intersection(dekat); PAV = PAV.difference(unary_union([Polygon([(-75, 60), (-10, 40), (30, 45), (-60, 118)]), Polygon([(80, 50), (150, 45), (150, 100), (80, 118), (62, 95)])]).buffer(3)); TNH = SISA.difference(PAV).intersection(SB.simplify(1).buffer(5, quad_segs=1).simplify(1)); RPT = SISA.difference(PAV).difference(TNH)
lantai(PAV, 'paving'); lantai(TNH, 'tanah'); lantai(RPT, 'rumput')
HT = .16; lantai(TROT, 'trotoar', HT); lantai(PLZ, 'plaza', HT, 1 / 6, arah=.72); lantai(MED, 'rumput', .24)
LUAR = ASPAL_U.buffer(.05); shapely.prepare(LUAR)
def kerb(g, h, pre='kerb', w=.24, warna=None, luar=ASPAL_U):
    """batu tepi hitam-putih sepanjang batas yang menghadap aspal"""
    for p in G(g):
        for ring in [p.exterior, *p.interiors]:
            L = ring.length; n = max(3, int(round(L / 1.0))); q = np.array([(a.x, a.y) for a in (ring.interpolate(np.linspace(0, L, n, endpoint=False)))]); sud = xy(ring)   # ikutkan sudut asli
            for c in sud[:-1]: i = np.argmin(np.hypot(*(q - c).T)); q[i] = c
            r = np.roll(q, -1, 0); t = r - q; Ln = np.hypot(*t.T); t /= Ln[:, None] + 1e-9; o = np.stack([t[:, 1], -t[:, 0]], 1); m = (q + r) / 2; dalam = shapely.contains_xy(p, *(m + o * .06).T); o[dalam] *= -1; hadap = shapely.contains_xy(LUAR, *(m + o * .2).T)
            nr = o + np.roll(o, 1, 0); nr /= np.maximum(np.linalg.norm(nr, axis=1, keepdims=True), .3)
            for i in np.where((Ln > .05))[0]:
                k = (i + 1) % n; a, b = (q[i], q[k]) if X2(t[i], o[i]) < 0 else (q[k], q[i]); na, nb = (nr[i], nr[k]) if a is q[i] or (a == q[i]).all() else (nr[k], nr[i]); c = (.07, .07, .07, 1) if i % 2 else (.86, .85, .80, 1)
                if not hadap[i] or (warna and i % 2 == 0): c = warna or (.55, .54, .51, 1)
                s = f'{pre}_{int(m[i][0] // UB)}_{int(m[i][1] // UB)}'; J.quad(s, 'kerb', [[*(a + na * .03), 0], [*(b + nb * .03), 0], [*b, h + .02], [*a, h + .02]], [(0, 0), (1, 0), (1, .2), (0, .2)], c); J.quad(s, 'kerb', [[*a, h + .02], [*b, h + .02], [*(b - nb * w), h + .02], [*(a - na * w), h + .02]], [(0, 0), (1, 0), (1, .3), (0, .3)], c)
kerb(PLZ, HT, w=.3); kerb(TROT.intersection(dekat), HT); kerb(MED.intersection(dekat), .25, warna=(.80, .55, .06, 1), w=.16)
# marka
def pita(g, w, mat='marka', putus=None, warna=(1, 1, 1, 1), h=.012):
    for l in G(g):
        if l.geom_type != 'LineString' or l.length < .4: continue
        d = 0.
        while d < l.length:
            e = min(l.length, d + (putus[0] if putus else 4.)); n = max(2, int((e - d) / 2) + 1); P = np.array([(q.x, q.y) for q in l.interpolate(np.linspace(d, e, n))]); t = np.gradient(P, axis=0); t /= np.hypot(*t.T)[:, None] + 1e-9; o = np.stack([-t[:, 1], t[:, 0]], 1) * w / 2
            for i in range(n - 1): J.quad(f'marka_{int(P[i][0] // UB)}_{int(P[i][1] // UB)}', mat, [[*(P[i] - o[i]), h], [*(P[i + 1] - o[i + 1]), h], [*(P[i + 1] + o[i + 1]), h], [*(P[i] + o[i]), h]], [(d + i, 0), (d + i + 1, 0), (d + i + 1, 1), (d + i, 1)], warna)
            d = e + (putus[1] if putus else 0)
KN = (.92, .66, .08, 1); bebas = dekat.difference(PC.buffer(33)); pita(T_in.intersection(bebas), .12, putus=(3, 5)); pita(T_out.intersection(bebas), .12, putus=(3, 5)); pita(P_out.intersection(bebas), .12, putus=(3, 5)); pita(B_in.intersection(bebas), .12, putus=(3, 5), warna=KN)
sm = LineString([((S_out.interpolate(d).x + (q := S_in.interpolate(S_in.project(S_out.interpolate(d)))).x) / 2, (S_out.interpolate(d).y + q.y) / 2) for d in np.arange(24, min(S_out.length, 380), 4)])
for s in (.16, -.16): pita(sm.offset_curve(s).intersection(dekat), .12, warna=KN)
tepi = UTAMA.buffer(-.38).boundary.intersection(dekat); pita(tepi, .11); pita(PULAU.buffer(.45).boundary, .12, warna=KN)
for g, w, ar in ((T_in, 8.2, 0), (T_out, 8.2, 0), (P_out, 8.4, 0), (S_out, 7.0, 0), (S_in, 7.0, 0)):   # zebra
    d = 17 if np.hypot(*(xy(g)[0] - C)) < 40 else g.length - 17; p = g.interpolate(d); q = g.interpolate(d + .5); t = np.array([q.x - p.x, q.y - p.y]); t /= np.hypot(*t); o = np.array([-t[1], t[0]])
    for k in np.arange(-w / 2 + .35, w / 2, .95): c = np.array([p.x, p.y]) + o * k; pita(LineString([c - t * 1.4, c + t * 1.4]).intersection(ASPAL_U), .48)
print('permukaan', J.jumlah(), round(time.time() - t0, 1))
# ---------------------------------------------------------------- gedung
def sel(c, b): e = .003; return c / 8 + e, b / 4 + e, 1 / 8 - 2 * e, 1 / 4 - 2 * e
LAMPU = []; letak = {}; DND = []; TUTUPU = UTAMA
def taruh(n, x, y, h=0., a=0., s=1., t=None): letak.setdefault(n, []).append([round(float(v), 3) for v in (x, h, -y, a, s)] + ([t] if t is not None else []))
def papan(sm_, a, b, h0, h1, o, i, eps=.12, sisi=False):
    u, v = (i % 2) / 2 + .002, (i // 2 % 8) / 8 + .001; w, k = .496, .123; a, b = a + o * eps, b + o * eps; J.quad(sm_, 'papan', [[*a, h0], [*b, h0], [*b, h1], [*a, h1]], [(u, v + k), (u + w, v + k), (u + w, v), (u, v)], (1, 1, 1, .4 + .6 * R.random()))
WR = [(1, .97, .90), (.93, .90, .84), (1, .93, .78), (.86, .93, .95), (.98, .86, .80), (.88, .95, .82), (1, 1, 1), (.80, .82, .84)]
LP = []; nr_ = 0
for ib, g in enumerate(BG):
    d = g.distance(PC); g = shapely.orient_polygons(g) if hasattr(shapely, 'orient_polygons') else g; q = xy(g.exterior)[:-1]; ar = g.area; ctr = np.array(g.centroid.coords[0]); dU = g.distance(UTAMA); dK = g.distance(KECIL); rinci = d < RD; sm_ = (f'gdg_{int(ctr[0] // UB)}_{int(ctr[1] // UB)}' if rinci else f'jauh_{int(ctr[0] // 240)}_{int(ctr[1] // 240)}')
    if X2(q[1] - q[0], q[2] - q[1]) == 0 and len(q) < 4: continue
    if not g.exterior.is_ccw: q = q[::-1]
    pos = g.distance(Point(48, 74)) < 1 and ar < 80; ruko = (dU < 24 and ar > 45 and not pos) or (dK < 5 and ar > 180 and R.random() < .45); besar = ar > 1500
    fl = 3 if besar else (int(R.choice([2, 2, 3, 3, 4])) if ruko else int(R.choice([1, 1, 1, 1, 2]))); fh = 4.2 if besar else (3.7 if ruko else 3.3); fh = 3 if pos else fh; fl = 1 if pos else fl; H = fl * fh; mr = shapely.minimum_rotated_rectangle(g); kotak = ar / mr.area > .80; pelana = not ruko and not besar and kotak and not pos and ar < 420
    n = len(q); wr = np.array(WR[R.integers(8)]); lc = 4.4 if rinci else 8.; kol = int(R.integers(8)); acu = UTAMA if dU < 24 else KECIL
    for i in range(n):
        a, b = q[i], q[(i + 1) % n]; t = b - a; L = np.hypot(*t)
        if L < .5: continue
        t /= L; o = np.array([t[1], -t[0]]); m = (a + b) / 2; pt = Point(m); dm = pt.distance(acu); depan = ruko and L > 3 and dm < 26 and pt.distance(acu) - Point(m + o * 2).distance(acu) > 1.2 and not SBk.contains(Point(m + o * 1.2)); nc = max(1, int(round(L / lc))); tetangga = SBk.intersects(Point(m + o * .7)) if rinci else False
        for c in range(nc):
            p0, p1 = a + t * L * c / nc, a + t * L * (c + 1) / nc; kk = int(R.integers(8)) if (depan and ruko) else kol; w2 = np.array(WR[R.integers(8)]) if depan else wr; rn = R.random()
            for f in range(fl):
                if L < 2.2 or tetangga: sc = 5 + kol % 3, 3
                elif f == 0: sc = (kk, 0) if depan else ((kol % 5, 3) if (c + i) % 2 == 0 and not ruko and not besar else (5 + kol % 3, 3))
                else: sc = (kk, 1 + (f + kk) % 2) if depan or (c + f + i) % 2 == 0 else (5 + kol % 3, 3)
                u, v, uw, vh = sel(*sc); br = .72 if f == 0 else .93; br2 = .97; J.quad(sm_, 'gedung', [[*p0, f * fh], [*p1, f * fh], [*p1, (f + 1) * fh], [*p0, (f + 1) * fh]], [(u, v + vh), (u + uw, v + vh), (u + uw, v), (u, v)], [(*(w2 * br), rn), (*(w2 * br), rn), (*(w2 * br2), rn), (*(w2 * br2), rn)])
            if depan and rinci:
                nr_ += 1; wk = [(.55, .16, .12), (.12, .22, .42), (.62, .60, .56), (.10, .32, .2), (.55, .42, .12)][nr_ % 5]; e0, e1 = p0 + t * .05, p1 - t * .05; lo = 1.5; kn = 3.15; J.quad(sm_, 'seng', [[*(e0 + o * lo), kn - .45], [*(e1 + o * lo), kn - .45], [*e1, kn], [*e0, kn]], [(0, 1), (L / nc * .4, 1), (L / nc * .4, 0), (0, 0)], (*wk, 1)); J.quad(sm_, 'seng', [[*(e1 + o * lo), kn - .46], [*(e0 + o * lo), kn - .46], [*e0, kn - .01], [*e1, kn - .01]], C=(.2, .2, .2, 1))
                J.quad(sm_, 'polos', [[*(e0 + o * (lo + .01)), kn - .6], [*(e1 + o * (lo + .01)), kn - .6], [*(e1 + o * (lo + .01)), kn - .42], [*(e0 + o * (lo + .01)), kn - .42]], C=(*[min(1, x * 1.25) for x in wk], 1))
                lb = np.hypot(*(e1 - e0)); tg = min(1.25, lb / 4.); mid = (e0 + e1) / 2; hw = min(lb, tg * 4) / 2; ip = int(R.integers(16)); papan(sm_, mid - t * hw, mid + t * hw, kn + .06, kn + .06 + tg, o, ip, .16)
                bk = [mid - t * hw, mid + t * hw]; J.quad(sm_, 'polos', [[*(bk[1]), kn + .02], [*(bk[1] + o * .15), kn + .02], [*(bk[1] + o * .15), kn + .08 + tg], [*bk[1], kn + .08 + tg]], C=(.2, .2, .2, 1)); J.quad(sm_, 'polos', [[*(bk[0] + o * .15), kn + .02], [*bk[0], kn + .02], [*bk[0], kn + .08 + tg], [*(bk[0] + o * .15), kn + .08 + tg]], C=(.2, .2, .2, 1)); J.quad(sm_, 'polos', [[*(bk[0] + o * .15), kn + .08 + tg], [*(bk[1] + o * .15), kn + .08 + tg], [*bk[1], kn + .08 + tg], [*bk[0], kn + .08 + tg]], C=(.3, .3, .3, 1))
                if kk in (1, 2, 4, 6, 7): LAMPU.append([*(mid + o * 2.4), 2.6, .9, .74, .50, 5.0, .85])
                if R.random() < .16 and dm < 22:   # papan tiang di tepi jalan
                    z = mid + o * 3.4
                    if not UT08.contains(Point(z)): J.pipa(sm_, 'polos', [[*z, 0], [*z, 5.4]], .07, 5, (.35, .36, .38, 1)); ip2 = int(R.integers(16)); s2 = np.array([o[0], o[1]]); [papan(sm_, z - s2 * 1.5 * y_, z + s2 * 1.5 * y_, 5.0, 5.75, t * -y_, ip2, .07) for y_ in (1, -1)]; J.kotak(sm_, 'polos', z, (3.04, .12), (4.97, 5.78), np.arctan2(o[1], o[0]), (.15, .15, .16, 1))
        if rinci and L > 1: DND.append([round(float(v), 2) for v in (*a, *b)])
    if pelana:   # atap limasan / pelana
        r = xy(mr.exterior)[:4]; r = r if np.hypot(*(r[1] - r[0])) >= np.hypot(*(r[2] - r[1])) else np.roll(r, -1, 0); r = r if Polygon(r).exterior.is_ccw else r[::-1]; r = r if np.hypot(*(r[1] - r[0])) >= np.hypot(*(r[2] - r[1])) else np.roll(r, -1, 0); c = r.mean(0); r = c + (r - c) * (1 + 1.1 / np.maximum(np.linalg.norm(r - c, axis=1, keepdims=True), 1)); lbr = np.hypot(*(r[2] - r[1])); pj = np.hypot(*(r[1] - r[0])); tk = lbr / 2 * .52; m0, m1 = (r[0] + r[3]) / 2, (r[1] + r[2]) / 2; ax = (m1 - m0) / pj; ge = min(lbr / 2 * .8, pj / 2 - .1) if R.random() < .6 else .02; k0, k1 = m0 + ax * ge, m1 - ax * ge; mt = 'genteng' if R.random() < .72 else 'seng_karat'; w3 = tuple(R.uniform(.72, 1.05) * np.array([1, R.uniform(.9, 1.03), R.uniform(.85, 1.03)])); e = H - .12; sk = .5; mir = np.hypot(lbr / 2, tk)
        J.quad(sm_, mt, [[*r[0], e], [*r[1], e], [*k1, e + tk], [*k0, e + tk]], [(0, mir * sk), (pj * sk, mir * sk), ((pj - ge) * sk, 0), (ge * sk, 0)], (*w3, 1)); J.quad(sm_, mt, [[*r[2], e], [*r[3], e], [*k0, e + tk], [*k1, e + tk]], [(0, mir * sk), (pj * sk, mir * sk), ((pj - ge) * sk, 0), (ge * sk, 0)], (*w3, 1))
        for A_, B_, k in ((r[1], r[2], k1), (r[3], r[0], k0)): J.quad(sm_, mt if ge > .1 else 'polos', [[*A_, e], [*B_, e], [*k, e + tk], [*k, e + tk]], [(0, mir * sk), (lbr * sk, mir * sk), (lbr / 2 * sk, 0), (lbr / 2 * sk, 0)], (*w3, 1) if ge > .1 else (.8, .78, .72, 1), N=[*( (A_ + B_) / 2 - c), 4])
        if rinci: J.quad(sm_, 'polos', [[*r[3], e - .01], [*r[2], e - .01], [*r[1], e - .01], [*r[0], e - .01]], C=(.3, .27, .23, 1))
    else:
        pr = .55 if rinci else 0; seng = besar or R.random() < .4
        for z, h in ((g, H + (.05 if pr else 0)),): J.poli(sm_, 'seng_atap' if seng else 'beton_atap', z, h, .25, (*[(.95, .95, .95), (.80, .84, .88), (.86, .74, .66)][R.integers(3)], 1))
        if pr:
            dl = xy(g.buffer(-.2, join_style='mitre').exterior) if g.buffer(-.2).geom_type == 'Polygon' else None
            for i in range(n):
                a, b = q[i], q[(i + 1) % n]; t = b - a; L = np.hypot(*t)
                if L < .3: continue
                t /= L; o = np.array([t[1], -t[0]]) * .06; a, b = a + o, b + o; cw = (*(wr * .86), 1); J.quad(sm_, 'polos', [[*a, H - .12], [*b, H - .12], [*b, H + pr], [*a, H + pr]], C=cw); J.quad(sm_, 'polos', [[*b, H - .12], [*a, H - .12], [*a, H + pr], [*b, H + pr]], C=(*(wr * .6), 1)) if 0 else None; ii = o / .06 * -.22; J.quad(sm_, 'polos', [[*a, H + pr], [*b, H + pr], [*(b + ii), H + pr], [*(a + ii), H + pr]], C=cw); J.quad(sm_, 'polos', [[*(b + ii), H], [*(a + ii), H], [*(a + ii), H + pr], [*(b + ii), H + pr]], C=(*(wr * .55), 1))
            if ar > 40 and R.random() < .75:
                c = np.array(g.representative_point().coords[0]); w4 = [(.85, .34, .06, 1), (.10, .28, .55, 1), (.62, .64, .66, 1)][R.integers(3)]; J.kotak(sm_, 'polos', c, (1.3, 1.3), (H, H + 1.0), 0, (.5, .5, .5, 1)); a = np.linspace(0, 2 * np.pi, 9); P = np.stack([np.cos(a), np.sin(a)], 1) * .55 + c
                for i in range(8): J.quad(sm_, 'polos', [[*P[i], H + 1], [*P[i + 1], H + 1], [*P[i + 1], H + 2.2], [*P[i], H + 2.2]], C=w4)
                for i in range(8): J.quad(sm_, 'polos', [[*P[i], H + 2.2], [*P[i + 1], H + 2.2], [*c, H + 2.45], [*c, H + 2.45]], C=w4, N=[*(P[i] - c), 1])
    if pos: 
        t = q[1] - q[0]; POSC = ctr
print('gedung', J.jumlah(), 'unit toko', nr_, round(time.time() - t0, 1))
# ---------------------------------------------------------------- benda
TP = shapely.prepare(TROT); arah = lambda t: float(np.arctan2(t[1], t[0]))
def telusur(g, jarak, awal=0.):
    for l in G(linemerge(g) if g.geom_type == 'MultiLineString' else g):
        if l.geom_type != 'LineString': continue
        for d in np.arange(awal, l.length, jarak):
            p, q = l.interpolate(d), l.interpolate(min(l.length, d + .4)); t = np.array([q.x - p.x, q.y - p.y]); L = np.hypot(*t)
            if L > .05: yield np.array([p.x, p.y]), t / L, d
gt = lambda r: UTAMA.buffer(r).boundary.intersection(TROT.buffer(-.15)).intersection(PC.buffer(RD + 20))
hias = PC.buffer(300); LH = []; DS = lambda p, g: Point(p).distance(g)
dekatT = lambda p: DS(p, T_in) < 9 or DS(p, T_out) < 9
for k, (p, t, d) in enumerate(telusur(gt(.75), 15, 4)):   # lampu hias
    if not hias.contains(Point(p)) or np.hypot(*(p - C)) < 28: continue
    taruh('lampu_hias', *p, HT, arah(t)); LAMPU.append([*p, 3.5, 1., .66, .32, 5.5, 1.35])
for k, (p, t, d) in enumerate(telusur(gt(.62), 3.0, 1.5)):
    if k % 5 in (1, 3) and hias.contains(Point(p)): taruh('bola', *p, HT)
    elif k % 5 == 2 and np.hypot(*(p - C)) < 260: taruh('rumput', *p, HT, R.random() * 6, .9)
for k, (p, t, d) in enumerate(telusur(gt(2.5), 13, 7)):
    o = np.array([t[1], -t[0]]); o = o if DS(p + o, UTAMA) > DS(p, UTAMA) else -o
    if k % 4 == 1: taruh('sampah', *p, HT, arah(t))
    elif k % 2 == 0: taruh('bangku', *p, HT, arah(t) + (0 if X2(t, -o) < 0 else np.pi))
B1 = PLZ.buffer(-.8).boundary
for k, (p, t, d) in enumerate(telusur(B1, 7.5, 2)): taruh('lampu_hias', *p, HT, arah(t), .92); LAMPU.append([*p, 3.3, 1., .68, .36, 5.0, .95])
for k, (p, t, d) in enumerate(telusur(PLZ.buffer(-.7).boundary, 2.5, 3.2)): taruh('bola', *p, HT)
for k, (p, t, d) in enumerate(telusur(PLZ.buffer(-3).boundary, 17, 6)): taruh('bangku', *p, HT, arah(t))
for k, (p, t, d) in enumerate(telusur(PLZ.buffer(-1.6).boundary, 4.0, 1)): taruh('perdu' if k % 3 else 'rumput', *p, HT, R.random() * 6, R.uniform(.7, 1.05))
for z in (PLZ1, PLZ2):   # bintang tengah plaza dengan palem
    c = np.array(shapely.maximum_inscribed_circle(z).coords[0]); r = 2.1; P = [c + (r if i % 2 == 0 else r * .72) * np.array([np.cos(i * np.pi / 8), np.sin(i * np.pi / 8)]) for i in range(16)]; s = f'lantai_{int(c[0] // UB)}_{int(c[1] // UB)}'; pg = Polygon(P)
    for i in range(16): a, b = P[i], P[(i + 1) % 16]; J.quad(s, 'polos', [[*a, HT], [*b, HT], [*b, HT + .45], [*a, HT + .45]], C=(.62, .30, .20, 1))
    J.poli(s, 'polos', pg.difference(pg.buffer(-.22)), HT + .45, 1, (.72, .40, .28, 1)); J.poli(s, 'rumput', pg.buffer(-.22), HT + .36); taruh('palem', *c, HT + .3, 1, .85); [taruh('perdu', *(c + 1.15 * np.array([np.cos(a), np.sin(a)])), HT + .32, a, .75) for a in np.arange(0, 6.2, 1.05)]; DND += [[round(float(v), 2) for v in (*P[i], *P[(i + 1) % 16])] for i in range(16)]
    for a in (.4, 2.5, 4.6): p = c + 5.6 * np.array([np.cos(a), np.sin(a)]); (taruh('palem', *p, HT, a, .7), None) if z.buffer(-2).contains(Point(p)) else None
midT = LineString([((T_in.interpolate(T_in.project(p)).x + p.x) / 2, (T_in.interpolate(T_in.project(p)).y + p.y) / 2) for p in (T_out.interpolate(d) for d in np.arange(20, T_out.length, 3))])
for k, (p, t, d) in enumerate(telusur(midT, 2.6, 3)):
    if not MED.buffer(-.15).contains(Point(p)) or np.hypot(*(p - C)) > RD + 40: continue
    if k % 11 == 5: taruh('lampu_jalan', *p, .22, arah(t) + np.pi / 2); [LAMPU.append([*(p + s * 2.4 * np.array([-t[1], t[0]])), 9., 1., .86, .62, 11., 1.5]) for s in (1, -1)]
    elif k % 11 in (0, 8): taruh('palem_kecil', *p, .22, R.random() * 6, R.uniform(.8, 1.1))
    else: taruh('perdu' if k % 3 else 'rumput', *p, .22, R.random() * 6, R.uniform(.6, .85))
for g, dd in ((P_out, 4.9), (S_out, 4.4), (B_in, 4.4)):   # lampu jalan tepi
    for p, t, d in telusur(g.offset_curve(dd if g is not S_out else dd).intersection(PC.buffer(RD)), 34, 26):
        if TROT.buffer(1).contains(Point(p)) and not PLZ.buffer(.2).contains(Point(p)): taruh('lampu_jalan', *p, HT, arah(t) + np.pi / 2); LAMPU.append([*p, 9., 1., .86, .62, 11., 1.4])
for l in G(UTAMA.buffer(3.3).boundary.intersection(PC.buffer(RD)).difference(PC.buffer(40)).difference(KECIL.buffer(1.0))):   # tiang listrik + kabel
    if l.geom_type != 'LineString' or l.length < 30: continue
    X = [(p, t) for p, t, d in telusur(l, 31, 3) if PLZ.distance(Point(p)) > 3]
    for i, (p, t) in enumerate(X):
        if SB.contains(Point(p)): continue
        taruh('tiang_listrik', *p, 0, arah(t))
        if i + 1 < len(X) and np.hypot(*(X[i + 1][0] - p)) < 40:
            z = X[i + 1][0]; o = np.array([-t[1], t[0]])
            for off, h, sg in ((-.8, 9.1, .7), (0, 9.15, .62), (.8, 9.1, .75), (.1, 7.2, .95), (.12, 6.9, 1.15), (.1, 6.7, 1.0)): J.pipa(f'kabel_{int(p[0] // UB)}_{int(p[1] // UB)}', 'kabel', [[*(p + o * off + (z - p) * s), h - sg * 4 * s * (1 - s)] for s in np.linspace(0, 1, 9)], .016 if h > 8 else .024)
for a in (-.95, -2.75, 2.55, 1.05): p = C + 29.5 * np.array([np.cos(a), np.sin(a)]); [taruh('pembatas', *(p + 1.35 * k * np.array([-np.sin(a), np.cos(a)])), 0 if not NAIK.contains(Point(p)) else HT, a + np.pi / 2) for k in (-.5, .5)]
for g, d in ((T_in, 40), (T_in, 120), (T_out, 60), (P_out, 60), (S_in, 60)):
    q = g.interpolate(g.length - d if g in (T_in, S_in) else d); p = min((x for x, _, _ in telusur(gt(.55), 2)), key=lambda x: np.hypot(*(x - [q.x, q.y]))); t = g.interpolate(g.project(q) + 1); taruh('rambu_larang' if d % 40 else 'rambu_parkir', *p, HT, arah(np.array([q.x - t.x, q.y - t.y])))
# pohon
def cukup(p, r): return DS(p, JALAN) > r and DS(p, SB) > r and DS(p, NAIK) > r * .5
for k, (p, t, d) in enumerate(telusur(T_out.offset_curve(10.2).intersection(PC.buffer(210)).difference(PC.buffer(34)), 4.6, 2)):
    if DS(p, SB) > 1.2 and DS(p, JALAN) > 1.5: taruh('glodokan', *p, 0, R.random() * 6, R.uniform(.8, 1.08))
KPL = [(-62, 88), (-50, 74), (-38, 82), (-55, 100), (-40, 66), (-70, 72), (-26, 74), (-80, 84), (-18, 128), (-2, 142), (12, 134), (22, 150), (6, 122), (30, 134), (82, 60), (92, 78), (86, 98), (102, 58), (100, 100), (118, 66), (112, 88), (76, 82), (126, 98), (96, 40), (112, 36)]
for x, y in KPL:
    p = np.array([x, y]) + R.normal(size=2) * 1.5
    if DS(p, SB) > 1.5 and DS(p, UTAMA) > 4 and DS(p, PLZ) > .5 and DS(p, KECIL) > .8: taruh(['rindang_a', 'rindang_b', 'rindang_b', 'sirip'][R.integers(4)], *p, 0, R.random() * 6, R.uniform(.85, 1.2))
nj = 0
for _ in range(5200):
    r = RB * np.sqrt(R.random()) * .98; a = R.random() * 6.283; p = C + r * np.array([np.cos(a), np.sin(a)]); q = Point(p)
    if q.distance(SB) < 1.8 or q.distance(JALAN) < 2.2 or q.distance(NAIK) < 1.5 or PAV.contains(q): continue
    nj += 1
    if nj > 900: break
    taruh('jauh' if r > 270 else ['rindang_a', 'sirip', 'palem', 'rindang_a', 'rindang_b'][R.integers(5)], *p, 0, R.random() * 6, R.uniform(.7, 1.15))
# parkir & gerobak
parkir = []
for k, (p, t, d) in enumerate(telusur(UTAMA.buffer(6.2).boundary.intersection(PAV).intersection(PC.buffer(240)), 5.5, 3)):
    if DS(p, SB) < 3.2 or DS(p, KECIL) < 3 or DS(p, NAIK) < 1.4: continue
    u = R.random()
    if u < .30: parkir += [[round(float(v), 2) for v in (*(p + t * s), arah(np.array([-t[1], t[0]])) + R.normal() * .06)] + [['matic', 'bebek', 'matic', 'sport'][R.integers(4)]] for s in (-1.4, -.45, .5, 1.4)]
    elif u < .52 and DS(p, SB) > 4.2: parkir.append([round(float(v), 2) for v in (*p, arah(t))] + [['mpv', 'hatch', 'mpv'][R.integers(3)]])
    elif u < .66: taruh('gerobak', *p, 0, arah(t)); LAMPU.append([*p, 2., 1., .8, .5, 3.6, .8])
# ---------------------------------------------------------------- jalur kendaraan
def lajur(g, off, balik=False, L=RD + 45):
    q = g.offset_curve(off) if off else g; q = max(G(q), key=lambda z: z.length); q = q if np.hypot(*(xy(q)[0] - xy(g)[0])) < np.hypot(*(xy(q)[-1] - xy(g)[0])) else q.reverse(); P = np.array([(z.x, z.y) for z in q.interpolate(np.arange(0, q.length, 3.))]); r = np.hypot(*(P - C).T); return P[(r > 29) & (r < L)]
def urut(P, awal):   # ambil potongan menerus dari ujung bundaran
    P = P if not awal else P[::-1]; i = 0; o = [P[-1]]
    for p in P[::-1][1:]:
        if np.hypot(*(p - o[-1])) > 9: break
        o.append(p)
    return np.array(o[::-1]) if not awal else np.array(o)
masuk = {'T0': (T_in, 1.8), 'T1': (T_in, -1.7), 'S0': (S_in, 1.5), 'S1': (S_in, -1.4), 'B0': (B_in, 1.6), 'B1': (B_in, -1.5)}; keluar = {'T0': (T_out, 1.8), 'T1': (T_out, -1.7), 'S0': (S_out, 1.5), 'S1': (S_out, -1.4), 'P0': (P_out, 1.8), 'P1': (P_out, -1.7)}
I = {k: urut(lajur(*v), False) for k, v in masuk.items()}; O = {k: urut(lajur(*v), True) for k, v in keluar.items()}; sud = lambda p: np.arctan2(*(p - C)[::-1])
def mulus(P, n=5):
    P = np.array(P)
    for _ in range(n): P[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4
    l = LineString(P); return np.array([(z.x, z.y) for z in l.interpolate(np.linspace(0, l.length, int(l.length / 2.5) + 1))])
RUTE = []
for ki, a in I.items():
    for ko, b in O.items():
        if ki[1] != ko[1]: continue   # 0 = kiri/luar, 1 = kanan/dalam
        if ki[0] == 'S' and ko[0] == 'S': continue
        r = 21.6 if ki[1] == '0' else 17.0; s0, s1 = sud(a[-1]), sud(b[0]); sp = (s0 - s1) % (2 * np.pi); pad = min(.42, sp * .3); th = s0 - np.linspace(pad, sp - pad, max(3, int(sp * r / 3))); ring = C + r * np.stack([np.cos(th), np.sin(th)], 1); P = mulus(np.vstack([a, ring, b])); RUTE.append(dict(n=ki[0] + ko[0] + ki[1], p=[[round(float(x), 2), round(float(-y), 2)] for x, y in P]))
# jalur pejalan
JP = []
for l in G(linemerge(UTAMA.buffer(1.75).boundary.intersection(unary_union([TROT, PLZ, KECIL])).intersection(PC.buffer(RD - 20)))):
    if l.geom_type == 'LineString' and l.length > 25: JP.append([[round(q.x, 2), round(-q.y, 2)] for q in l.interpolate(np.arange(0, l.length, 2.5))])
for z in (PLZ1, PLZ2): l = z.buffer(-4.3).exterior if z.buffer(-4.3).geom_type == 'Polygon' else z.buffer(-2.5).exterior; JP.append([[round(q.x, 2), round(-q.y, 2)] for q in l.interpolate(np.arange(0, l.length, 2.5))])
# ---------------------------------------------------------------- peta tinggi (u8, 2 cm) & peta lampu
n = 1440; u = .5; ox, oy = C[0] - n * u / 2, C[1] - n * u / 2; gx, gy = np.meshgrid(ox + (np.arange(n) + .5) * u, oy + (np.arange(n) + .5) * u); Hh = np.zeros((n, n)); Hh[shapely.contains_xy(NAIK.buffer(-.1), gx, gy)] = HT; Hh[shapely.contains_xy(MED.buffer(.05), gx, gy)] = .24
b = open(ASET + '/model/landmark.glb', 'rb').read(); nj_ = struct.unpack('<I', b[12:16])[0]; jl = json.loads(b[20:20 + nj_]); bb = b[28 + nj_:]; f = lambda i: (lambda a, v: np.frombuffer(bb, {5126: np.float32, 5125: np.uint32, 5123: np.uint16}[a['componentType']], a['count'] * {'VEC3': 3, 'SCALAR': 1}[a['type']], v.get('byteOffset', 0) + a.get('byteOffset', 0)))(jl['accessors'][i], jl['bufferViews'][jl['accessors'][i]['bufferView']])
ms = next(x for x in jl['nodes'] if x['name'] == 'gundukan')['mesh']
for pr_ in jl['meshes'][ms]['primitives']:
    if jl['materials'][pr_['material']]['name'].startswith('daun'): continue
    V = f(pr_['attributes']['POSITION']).reshape(-1, 3).astype(float); T = f(pr_['indices']).reshape(-1, 3)
    for t in V[T]:
        P = np.stack([t[:, 0] + C[0], -t[:, 2] + C[1]], 1); lo = np.floor((P.min(0) - [ox, oy]) / u - .5).astype(int); hi = np.ceil((P.max(0) - [ox, oy]) / u + .5).astype(int); X, Y = np.meshgrid(np.arange(lo[0], hi[0]), np.arange(lo[1], hi[1])); px, py = ox + (X + .5) * u, oy + (Y + .5) * u; d = (P[1, 1] - P[2, 1]) * (P[0, 0] - P[2, 0]) + (P[2, 0] - P[1, 0]) * (P[0, 1] - P[2, 1])
        if abs(d) < 1e-9: continue
        l0 = ((P[1, 1] - P[2, 1]) * (px - P[2, 0]) + (P[2, 0] - P[1, 0]) * (py - P[2, 1])) / d; l1 = ((P[2, 1] - P[0, 1]) * (px - P[2, 0]) + (P[0, 0] - P[2, 0]) * (py - P[2, 1])) / d; ok = (l0 >= -.02) & (l1 >= -.02) & (l0 + l1 <= 1.02); z = l0 * t[0, 1] + l1 * t[1, 1] + (1 - l0 - l1) * t[2, 1]; Hh[Y[ok], X[ok]] = np.maximum(Hh[Y[ok], X[ok]], z[ok])
open(OUT + 'tinggi.bin', 'wb').write(np.clip(Hh * 50, 0, 255).astype(np.uint8).tobytes()); print('tinggi puncak', Hh.max())
for a in np.arange(0, 6.2, .785): LAMPU.append([*(C + 10.5 * np.array([np.cos(a), np.sin(a)])), 2.8, .95, .72, .5, 4.2, .62])
for q in LAMPU:
    if q[2] > 8: q[3:6] = 1., .78, .48
N = 1024; uk = 720.; px = uk / N; ax_ = (np.arange(N) + .5) * px; lm = np.zeros((N, N, 3)); lx, ly = C[0] - uk / 2, C[1] - uk / 2
for x, y, h, r_, g_, b_, jj, kuat in LAMPU:
    c0, r0 = int((x - lx) / px), int((y - ly) / px); w = int(jj * 4 / px)
    if not (w < c0 < N - w and w < r0 < N - w): continue
    X, Y = np.meshgrid(ax_[c0 - w:c0 + w] + lx - x, ax_[r0 - w:r0 + w] + ly - y); d2 = X * X + Y * Y; I_ = kuat * np.maximum(1 / (1 + d2 / (jj * jj)) ** 1.8 - .035, 0); lm[r0 - w:r0 + w, c0 - w:c0 + w] += I_[:, :, None] * [r_, g_, b_]
from PIL import Image
lm = 1 - np.exp(-lm * .62); Image.fromarray((np.clip(lm, 0, 1) ** .5 * 255).astype(np.uint8)[::-1]).save(OUT + 'lampu.png')
# landasan dinding pembatas dunia tidak perlu dilihat; simpan
if 1: json.dump(dict(pusat=[round(float(C[0]), 2), round(float(-C[1]), 2)], radius=RD, tinggi=dict(n=n, u=u, x=ox, z=-(oy + n * u)), lampu_peta=[lx, -(ly + uk), uk], letak=letak, parkir=parkir, rute=RUTE, jalan_kaki=JP, dinding=DND, lampu=[[round(float(v), 2) for v in (l[0], l[2], -l[1], *l[3:])] for l in LAMPU], pos=[round(float(POSC[0]), 2), round(float(-POSC[1]), 2)] if 'POSC' in globals() else None), open(OUT + 'dunia.json', 'w'), separators=(',', ':'))
# gabung bahan: nomor lapis di warna alfa, skala uv dibakar
LANTAI = {'aspal': (0, .28), 'aspal_tambal': (1, .22), 'trotoar': (2, .45), 'paving': (3, .32), 'plaza': (4, 1.), 'tanah': (5, .25), 'rumput': (6, .30)}; ATAP = {'polos': 0, 'kerb': 1, 'genteng': 2, 'seng': 3, 'seng_atap': 4, 'seng_karat': 5, 'beton_atap': 6}
for (n_, m_), q_ in list(J.d.items()):
    if m_ in LANTAI or m_ in ATAP:
        lp, sk = LANTAI.get(m_) or (ATAP[m_], 1.); del J.d[(n_, m_)]; q2 = J.d.setdefault((n_, 'lantai' if m_ in LANTAI else 'atap'), [[], [], [], [], [], 0]); w_ = np.vstack(q_[3]); w_[:, 3] = lp / 16
        q2[4].append(np.vstack(q_[4]) + q2[5]); q2[5] += q_[5]; q2[0].append(np.vstack(q_[0])); q2[1].append(np.vstack(q_[1])); q2[2].append(np.vstack(q_[2]) * np.float32(sk)); q2[3].append(w_)
J.simpan(OUT + 'kota.glb'); print({k: len(v) for k, v in letak.items()}, 'parkir', len(parkir), 'rute', len(RUTE), 'jalan kaki', len(JP), 'lampu', len(LAMPU), 'dinding', len(DND), round(time.time() - t0, 1), 's')
if '--cek' in sys.argv: np.save(sys.argv[sys.argv.index('--cek') + 1], np.array([shapely.to_wkb(x) for x in (ASPAL_U, KECIL, TROT, PLZ, MED, PAV, TNH, SB)], object), allow_pickle=True)

# peta mini 1 px = .5 m
from PIL import ImageDraw
pm = Image.new('RGB', (1440, 1440), (58, 74, 60)); dr = ImageDraw.Draw(pm); tp = lambda c: [((x - ox) / u, n - (y - oy) / u) for x, y in c]
for g, w in ((PAV, (92, 92, 90)), (KECIL, (150, 154, 160)), (TROT, (120, 122, 124)), (UTAMA, (214, 218, 224)), (MED, (88, 130, 84)), (PLZ, (196, 182, 150)), (PULAU, (240, 170, 50)), (SB, (112, 106, 100))):
    for p in G(g):
        if p.geom_type != 'Polygon': continue
        q = Image.new('1', pm.size) if p.interiors and g is not SB else None
        if q is None: dr.polygon(tp(xy(p.exterior)), fill=w)
        else: dq = ImageDraw.Draw(q); dq.polygon(tp(xy(p.exterior)), fill=1); [dq.polygon(tp(xy(i)), fill=0) for i in p.interiors]; pm.paste(w, (0, 0), q)
pm.resize((1024, 1024), Image.LANCZOS).save(OUT + 'peta.jpg', quality=88)
