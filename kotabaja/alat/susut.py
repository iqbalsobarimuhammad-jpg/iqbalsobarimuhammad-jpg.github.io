"""Merapatkan peta: dunia dipotong jadi beberapa bagian, ruas jalan di antaranya dibuang, lalu bagian-bagiannya digeser sampai menempel lagi.
Isi tiap bagian (lebar jalan, gedung, pabrik) tetap ukuran asli. Letak potongan dipilih di ruas yang arah jalannya sama, dan geserannya cocok
di semua putaran jalan (kota - kawasan - Katamso - kota). BAGIAN: nama -> (daerah di peta baru, geseran dari peta asli)."""
import numpy as np, shapely, shapely.affinity, shapely.ops
from shapely import Polygon, LineString, Point, box
from shapely.ops import unary_union
T = (-700., 330.)   # tempat bagian kota, kawasan, dan Katamso bertemu
_CN = [(-368, 620), (500, 1250), (2500, 5000), (2700, 6000)]; _NM = [(-3357, 760), (-3240, 960), (-3010, 1080), (-2760, 1130), (-2480, 1105), (-2200, 1165), (-1980, 1150), (-1760, 1270), (-1424, 1513), (-1000, 2078), (1500, 5400), (1900, 6000)]
_E = [(-801, -5500), (1687, -841), (5000, 5363)]
B = (-9000, -5500, 5000, 6000)
G_ = dict(E=(-996.6, 462.4), N=(717., -1007.), W=(682., -102.), M=(3118., -6270.), B1=(6569., 1167.), B2=(11153., 4712.), B3=(11216., 5706.))
_timur = Polygon([*_E, (5000, -5500)])
_merak = Polygon([(-9000, 1250), (-3357, 1250), *_NM, (-9000, 6000)])
_kawasan = Polygon([(-3357, 369), (-2390, 369), T, *_CN, *_NM[::-1]])
_pantai = Polygon([(-9000, -5500), (-4700, -5500), (-5560, -2180), (-9000, -2180)])
_pesisir = Polygon([(-9000, 1250), (-6600, 1250), (-6600, 250), (-6200, -690), (-5809, -1612), (-5560, -2180), (-9000, -2180)])
_kimia = Polygon([(-3357, 1250), (-3357, -5500), (-4700, -5500), (-5560, -2180), (-5809, -1612), (-6200, -690), (-6600, 250), (-6600, 1250)])
_barat = Polygon([(-3357, 369), (-2390, 369), T, (-437, 139), (-437, -5500), (-3357, -5500)])
_kota = box(*B).difference(unary_union([_timur, _merak, _kawasan, _pantai, _pesisir, _kimia, _barat]).buffer(.01))
BAGIAN = {'kota': (_kota, (0., 0.)), 'timur': (_timur.difference(_kawasan), G_['E']), 'kawasan': (_kawasan, G_['N']), 'barat': (_barat, G_['W']), 'merak': (_merak, G_['M']), 'kimia': (_kimia, G_['B1']), 'pesisir': (_pesisir, G_['B2']), 'pantai': (_pantai, G_['B3'])}
ASAL = {n: shapely.affinity.translate(p, -v[0], -v[1]) for n, (p, v) in BAGIAN.items()}   # daerah yang sama di peta asli
for p_ in ASAL.values(): shapely.prepare(p_)
JAHIT = unary_union([p.boundary for p, _ in BAGIAN.values()]).intersection(box(*B).buffer(-50))   # garis jahitan di peta baru

JAHIT_ASAL = unary_union([p.boundary for p in ASAL.values()]); shapely.prepare(JAHIT_ASAL)
def bagian(x, y): return next((n for n, p in ASAL.items() if shapely.contains_xy(p, x, y)), None)
def titik(x, y, n=None):
    """titik peta asli -> peta baru; n: nama bagian (kalau titiknya di ruas yang dibuang)"""
    n = n or bagian(x, y)
    if n is None: raise ValueError(f'titik ({x}, {y}) ada di ruas yang dibuang')
    v = BAGIAN[n][1]; return float(x + v[0]), float(y + v[1])
def bentuk(g):
    """garis atau daerah: tiap bagiannya dipotong dan digeser"""
    o = []
    for n, p in ASAL.items():
        if p.intersects(g):
            q = g.intersection(p)
            if not q.is_empty: o.append(shapely.affinity.translate(q, *BAGIAN[n][1]))
    return unary_union(o) if o else type(g)()
def utuh(A):
    """larik bangunan: digeser utuh menurut titik tengahnya, yang di ruas terbuang dihapus; -> (larik baru, nomor asal)"""
    A = np.asarray(A); c = shapely.centroid(A); x, y = shapely.get_x(c), shapely.get_y(c); o, k = [], []
    for n, p in ASAL.items():
        i = np.where(shapely.contains_xy(p, x, y))[0]; v = BAGIAN[n][1]; o.append(shapely.transform(A[i], lambda a: a + v)); k.append(i)
    return np.concatenate(o), np.concatenate(k)
def _halus(P, i, r=11, n=60):   # rapikan sekitar titik i
    a, b = max(1, i - r), min(len(P) - 1, i + r)
    for _ in range(n): P[a:b] = (P[a - 1:b - 1] + 2 * P[a:b] + P[a + 1:b + 1]) / 4
def garis(L, nama='', jarak=90., celah=30.):
    """jalan utama yang menerus: potongannya disambung lagi, ujungnya ditarik pelan-pelan sampai bertemu"""
    K = []
    for n, p in ASAL.items():
        q = L.intersection(p); q = [z for z in getattr(q, 'geoms', [q]) if z.geom_type == 'LineString' and z.length > 1]
        if q: q = shapely.ops.linemerge(q) if len(q) > 1 else q[0]; K += [(L.project(Point(z.coords[0])), n, z) for z in getattr(q, 'geoms', [q])]
    K = sorted(((s, n, z if L.project(Point(z.interpolate(1.).coords[0])) >= s else z.reverse()) for s, n, z in K if z.length > 25), key=lambda k: k[0]); O = None
    for s, n, z in K:
        P = shapely.get_coordinates(z.segmentize(6.)) + BAGIAN[n][1]
        if O is None: O = P; continue
        d = P[0] - O[-1]; j = float(np.hypot(*d))
        if j > celah: print('  !! sambungan', nama, n, 'berjarak', round(j, 1)); 
        sa = np.r_[np.cumsum(np.hypot(*np.diff(O[::-1], axis=0).T))[::-1], 0]; sb = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]; f = lambda s: (lambda k: k * k * (3 - 2 * k))(np.clip(1 - s / jarak, 0, 1))[:, None]
        O = O + d / 2 * f(sa); P = P - d / 2 * f(sb); i = len(O) - 1; O = np.vstack([O, P[1:]]); _halus(O, i); print(f'  sambungan {nama} {n}: geser {j:.1f} m')
    return LineString(O)
def ujung_kecil(R, lebar=45.):
    """R: [(info, garis asli)] -> ruas kecil yang menghubungkan jalan kecil di kiri dan kanan jahitan"""
    U = []
    for s, g in R:
        for n, p in ASAL.items():
            q = g.intersection(p)
            for z in getattr(q, 'geoms', [q]):
                if z.geom_type != 'LineString' or z.length < 8: continue
                for a in (z.coords[0], z.coords[-1]):
                    a = np.add(a, BAGIAN[n][1])
                    if JAHIT.distance(Point(a)) < .5: U.append((n, a, s))
    I = sorted((float(np.hypot(*(U[i][1] - U[j][1]))), i, j) for i in range(len(U)) for j in range(i) if U[i][0] != U[j][0]); pakai = set(); O = []
    for d, i, j in I:
        if d > lebar: break
        if i in pakai or j in pakai: continue
        pakai |= {i, j}
        if d > .3: O.append((U[i][2], LineString([U[i][1], U[j][1]])))
    print('jalan kecil di jahitan', len(U), 'tersambung', len(pakai)); return O
