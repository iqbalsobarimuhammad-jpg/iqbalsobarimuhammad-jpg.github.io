"""Bangun dunia dari data peta terbuka: python dunia.py --peta <folder parquet>
Keluar: aset/dunia/petak/<i>_<j>.glb + .bin (jaring, benda, dinding, tinggi, lampu per 240 m), aset/dunia/tempat/<nama>.glb + .bin, dunia.json
Data peta (c) kontributor OpenStreetMap (ODbL), Overture Maps, Google Open Buildings, Microsoft."""
import sys, os, json, pickle, tempfile, numpy as np, shapely, struct, time
from shapely import Point, Polygon, LineString, MultiPolygon, box
from shapely.ops import unary_union, linemerge
import pyarrow as pa, pyarrow.parquet as pq
from jaring import Jaring
import gedung, tempat, jalur, susut, rel, gzip, io, glob
t0 = time.time(); PETA = sys.argv[sys.argv.index('--peta') + 1] + '/'; ASET = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'aset')); OUT = ASET + '/dunia/'; os.makedirs(OUT, exist_ok=True)
def cabang(f):   # jalankan f di proses anak; hasilnya diambil belakangan
    fd, p = tempfile.mkstemp(); os.close(fd); sys.stdout.flush(); a = os.fork()
    if a == 0:
        try: pickle.dump(f(), open(p, 'wb'), 5); sys.stdout.flush(); os._exit(0)
        except BaseException: import traceback; traceback.print_exc(); sys.stderr.flush(); os._exit(1)
    def ambil():
        if os.waitpid(a, 0)[1]: raise SystemExit('cabang gagal')
        z = pickle.load(open(p, 'rb')); os.remove(p); return z
    return ambil
def jam(n): print(f'  [{time.time() - t0:5.1f} s] {n}', flush=True)
AMBIL_T = None if '--jalan' in sys.argv else cabang(lambda: (tempat.semua(), gedung.TANDA))
X0, Y0 = 106.0432, -6.0122; K = 111320 * np.cos(np.radians(6.0122)), 110574; M = lambda g: shapely.transform(g, lambda a: (a - [X0, Y0]) * K); R = np.random.default_rng(11)
C = np.array([52.3, 45.2]); PC = Point(C); RD, RJ, RB = 330., 640., 700.   # radius rinci, jalan, bangunan
LK, LJ, LB = 75., 215., 205.   # setengah lebar koridor jalan utama: rinci, jalan, bangunan
XT = susut.titik(3170., -1500.)[0]   # ujung timur (lewat mal) dan barat laut (lewat kampus) wilayah main
LINGKAR = [(1090., -690., 205.), (-270., 190., 100.), *tempat.cerita.LINGKAR, *tempat.kws.LINGKAR, *tempat.merak.anyer.LINGKAR, *[(*susut.titik(x, y), r) for x, y, r in ((2965., -1318., 152.), (-1245., 1722., 118.), (-4676., 8548., 95.), (-4790., 8520., 90.), (-4880., 8480., 165.))]]   # kampung sekitar masjid & sekolah, tikungan Suprapto - Sudirman, mal, kampus, empat pabrik, terminal bus, pelabuhan
X2 = lambda a, b: a[..., 0] * b[..., 1] - a[..., 1] * b[..., 0]
G = lambda g: list(getattr(g, 'geoms', [g])) if g is not None and not g.is_empty else []
xy = lambda g: shapely.get_coordinates(g)
def buka(g, r): return g.buffer(-r).buffer(r)
def tutup(g, r): return g.buffer(r).buffer(-r)
UB = 120.
def petak(g, u=UB):   # potong dua berulang-ulang: daerah besar tidak dipotong dari utuh untuk tiap petak
    if g.is_empty: return
    x0, y0, x1, y1 = g.bounds; A = [(g, int(np.floor(x0 / u)), int(np.ceil(x1 / u)), int(np.floor(y0 / u)), int(np.ceil(y1 / u)))]
    while A:
        g, i0, i1, j0, j1 = A.pop(); i1, j1 = max(i1, i0 + 1), max(j1, j0 + 1)
        if g.is_empty: continue
        if i1 - i0 == 1 and j1 - j0 == 1: q = shapely.clip_by_rect(g, i0 * u, j0 * u, i1 * u, j1 * u); (yield f'{i0}_{j0}', q) if not q.is_empty else None; continue
        if i1 - i0 >= j1 - j0: m = (i0 + i1) // 2; L = ((i0, m, j0, j1), (m, i1, j0, j1))
        else: m = (j0 + j1) // 2; L = ((i0, i1, j0, m), (i0, i1, m, j1))
        A += [(shapely.clip_by_rect(g, a * u, c * u, b * u, d * u), a, b, c, d) for a, b, c, d in L[::-1]]
# ---------------------------------------------------------------- jalan
ANY = tempat.merak.anyer; KOTAK = (-18700, -9500, 3560, 9500); kt_ = (X0 + KOTAK[0] / K[0], Y0 + KOTAK[1] / K[1], X0 + KOTAK[2] / K[0], Y0 + KOTAK[3] / K[1]); kena = lambda b: b['xmin'] < kt_[2] and b['xmax'] > kt_[0] and b['ymin'] < kt_[3] and b['ymax'] > kt_[1]
def baca(f, kolom=None):   # saring kotak dulu, baru jadikan daftar python
    t = pq.read_table(f, columns=kolom); b = t['bbox'].combine_chunks(); f_ = lambda n: b.field(n).to_numpy(); return t.filter(pa.array((f_('xmin') < kt_[2]) & (f_('xmax') > kt_[0]) & (f_('ymin') < kt_[3]) & (f_('ymax') > kt_[1]))).to_pylist()
SG = baca(PETA + 'segment.parquet'); S = [(s, M(shapely.from_wkb(s['geometry']))) for s in SG if s['subtype'] == 'road']; REL = [M(shapely.from_wkb(s['geometry'])) for s in SG if s['subtype'] == 'rail']; S2 = S
UT = [(s, g) for s, g in S if s['class'] in ('trunk', 'tertiary') and g.distance(PC) < RJ]; nm = lambda s: (s['names'] or {}).get('primary') or ''
def rantai(cocok): m = linemerge([g for s, g in UT if cocok(s, g)]); return max(G(m), key=lambda q: q.length)
JT = [(s, g) for s, g in S if s['class'] == 'trunk' and any(k in nm(s) for k in ('Tirtayasa', 'Raya Cilegon', 'Ahmad Yani'))]
RT = G(shapely.line_merge(shapely.MultiLineString([q for s, g in JT for q in G(g)]), directed=True))   # dua badan jalan panjang, arah sesuai arus
T_in = min(RT, key=lambda q: np.hypot(*(xy(q)[-1] - [57, 27])) - q.length * .01); T_out = min(RT, key=lambda q: np.hypot(*(xy(q)[0] - [71.3, 44.4])) - q.length * .01); print('jalan utama', T_in.length, T_out.length, xy(T_in)[0], xy(T_out)[-1])
T_in, T_out = (max(G(g.intersection(box(-400, -2150, 3480, 400))), key=lambda q: q.length) for g in (T_in, T_out))
RS = G(shapely.line_merge(shapely.MultiLineString([q for s, g in S if s['class'] == 'trunk' and ('Sudirman' in nm(s) or (nm(s) == '' and g.distance(PC) > 900)) for q in G(g)]), directed=True))
S_in = min(RS, key=lambda q: np.hypot(*(xy(q)[-1] - [39.6, 59.8])) - q.length * .01); S_out = min(RS, key=lambda q: np.hypot(*(xy(q)[0] - [33.8, 51.3])) - q.length * .01); S_in, S_out = (max(G(g.intersection(box(-1600, 0, 400, 2350))), key=lambda q: q.length) for g in (S_in, S_out)); (E_out, E_in), (K_out, K_in), SATU_E, SATU_K = jalur.kawasan(S, (30, 33), S_in); S_kota = LineString(S_out); m0, m1, SATU = jalur.merak(S, (xy(S_out)[-1], xy(S_in)[0]), ((-5093, 9175), (-5087, 9170)))
def sambung(a, b): P = np.vstack([a, b]); L = LineString(P[np.r_[True, np.hypot(*np.diff(P, axis=0).T) > .3]]); Q = np.array([L.interpolate(x).coords[0] for x in np.linspace(0, L.length, int(L.length / 5))]); return Q
def haluskan(Q, i0, i1):   # rapikan sambungan dan tikungan patah
    for _ in range(4): Q[i0:i1] = (Q[i0 - 1:i1 - 1] + 2 * Q[i0:i1] + Q[i0 + 1:i1 + 1]) / 4
    return LineString(Q)
q0 = sambung(xy(S_out), xy(m0)); q1 = sambung(xy(m1), xy(S_in)); S_out = haluskan(q0, int(S_kota.length / 5) - 8, len(q0) - 1); S_in = haluskan(q1, 1, len(q1) - int(S_kota.length / 5) + 8); SATU = shapely.MultiLineString(SATU)
print('Sudirman + Merak', S_in.length, S_out.length, xy(S_in)[0], xy(S_out)[-1], 'dua arah menyatu', round(SATU.length))
SATU_K = shapely.MultiLineString(SATU_K); print('kawasan', round(E_out.length), 'Suprapto + Katamso', round(K_out.length)); B_in = rantai(lambda s, g: 'Beji' in nm(s))
if '--asli' not in sys.argv:   # rapatkan jarak antar lokasi (alat/susut.py); data asli dipakai sampai sini
    T_in, T_out, S_in, S_out, E_out, E_in, K_out, K_in, B_in = (susut.garis(g, n) for n, g in dict(T_in=T_in, T_out=T_out, S_in=S_in, S_out=S_out, E_out=E_out, E_in=E_in, K_out=K_out, K_in=K_in, B_in=B_in).items()); SATU, SATU_K = susut.bentuk(SATU), susut.bentuk(SATU_K); KCL_ = ('trunk', 'primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'living_street', 'service')
    TMB_ = susut.ujung_kecil([z for z in S if z[0]['class'] in KCL_[1:] and susut.JAHIT_ASAL.intersects(z[1])]); S = [(s, q) for s, g in S for q in G(susut.bentuk(g)) if q.geom_type == 'LineString' and q.length > 3] + TMB_; S2 = S; UT = [(s, g) for s, g in S if s['class'] in ('trunk', 'tertiary') and g.distance(PC) < RJ]; REL = rel.sambung([q for g in REL for q in G(susut.bentuk(g)) if q.geom_type == 'LineString'])
P_out = K_out
LEN = dict(T=4.5, S=3.9, P=4.6, B=4.0, K=3.9)
midT = LineString([((T_in.interpolate(T_in.project(p)).x + p.x) / 2, (T_in.interpolate(T_in.project(p)).y + p.y) / 2) for p in (T_out.interpolate(d) for d in np.arange(20, T_out.length, 3))])
midS = LineString([((S_in.interpolate(S_in.project(p)).x + p.x) / 2, (S_in.interpolate(S_in.project(p)).y + p.y) / 2) for p in (S_out.interpolate(d) for d in np.arange(20, S_out.length - 12, 3))])
tengah = lambda a, b, D, dekat=99: LineString([(p + q) / 2 for d in D for p in [np.array(a.interpolate(d).coords[0])] for q in [np.array(b.interpolate(b.project(Point(p))).coords[0])] if np.hypot(*(p - q)) < dekat])
midE, midK = tengah(E_out, E_in, np.arange(4, E_out.length - 4, 3)), tengah(K_out, K_in, np.arange(300, K_out.length, 3), 12)
LJR = dict(E0=(E_out, 1.5), E1=(E_out, -1.4), e0=(E_in, 1.5), e1=(E_in, -1.4), S0=(S_out, 1.5), S1=(S_out, -1.4), s0=(S_in, 1.5), s1=(S_in, -1.4), K0=(K_out, 1.5), K1=(K_out, -1.4), k0=(K_in, 1.5), k1=(K_in, -1.4))   # huruf besar = badan jalan pergi, kecil = pulang; offset + = kiri
def _lajur(g, off): q = max(G(g.offset_curve(off)), key=lambda z: z.length); return q if np.hypot(*(xy(q)[0] - xy(g)[0])) < np.hypot(*(xy(q)[-1] - xy(g)[0])) else q.reverse()
LJR = {k: _lajur(*v) for k, v in LJR.items()}; BELOK = {a + b: jalur.belok(LJR[a], LJR[b], r) for a, b, r in (('S0', 'E0', 15), ('s1', 'E1', 21), ('e0', 'S0', 15), ('e1', 's1', 21), ('E0', 'k0', 15), ('E1', 'K1', 21), ('k0', 'e0', 15), ('K1', 'e1', 21), ('k0', 's0', 16), ('k1', 's1', 16))}; XE = [Point(susut.titik(-1546, 2158)), Point(susut.titik(-3706, 26))]
KORE, KORK = midE, midK.intersection(box(-18000, ANY.UJUNG, -200, 600)); KOR = midT.intersection(box(0, -2500, XT, 200)); KORS = midS.intersection(box(-9000, 0, 200, 8690 + susut.G_['M'][1])); MASJID = Point(1066, -616); TMN = Point(1160, -646)
def gab(*a): return unary_union(a)
LAUT = gab(*[shapely.make_valid(M(shapely.from_wkb(w['geometry']))).intersection(box(-20000, -11500, -3500, 12500)) for w in pq.read_table(PETA + 'water.parquet').to_pylist() if w['subtype'] == 'ocean' or w['class'] in ('ocean', 'sea')]); LAUT = unary_union([z for z in G(LAUT) if z.geom_type == 'Polygon' and z.area > 2000]); JW = box(-4740, 5000, -3500, 9900); JW = JW.difference(gab(*[shapely.make_valid(M(shapely.from_wkb(w['geometry']))).intersection(JW.buffer(50)) for w in pq.read_table(PETA + 'land.parquet').to_pylist() if w['subtype'] == 'land' and w['class'] == 'island' and w['bbox']['xmax'] > 107])); LAUT = tutup(susut.bentuk(tutup(gab(LAUT, JW), 1.)), 1.); LAUT = LAUT.union(tempat.dermaga()[1]).difference(tempat.dermaga()[0]).difference(gab(S_in, S_out, K_out, K_in).buffer(10.5)); LAUT = unary_union([z for z in G(buka(LAUT.simplify(.4), 1.5)) if z.area > 3000]); print('laut', round(LAUT.area / 1e6, 1), 'km2'); shapely.prepare(LAUT)
WK = lambda r: gab(PC.buffer(RD + r), KOR.buffer(LK + r), KORS.buffer(LK - 5 + r), KORE.buffer(LK - 5 + r), KORK.buffer(48 + r), MASJID.buffer(62 + r), TMN.buffer(62 + r), *[Point(x, y).buffer(z + r) for x, y, z in LINGKAR])   # wilayah main + r meter
WJ, WB = gab(PC.buffer(RJ), midT.buffer(LJ), midS.buffer(LJ), midE.buffer(LJ), midK.buffer(140), WK(110)), gab(PC.buffer(RB), midT.buffer(LB), midS.buffer(LB), midE.buffer(LB), midK.buffer(125), WK(100)); W0 = WK(0); shapely.prepare(W0); shapely.prepare(WB); shapely.prepare(WJ); S2 = [x for x in S2 if WJ.intersects(x[1])]
SIMPANG = [Point(656, -360.5), Point(806.5, -443.5), Point(1167, -621.5)] + [p for s, g in S if s['class'] in ('trunk', 'primary', 'secondary', 'tertiary', 'residential', 'unclassified') and g.distance(PC) > 90 and g.length < 400 for m_ in (midT, midS) if g.intersects(m_) for p in G(g.intersection(m_)) if p.geom_type == 'Point' and not (s['class'] == 'trunk' and nm(s) != '')] + [p for s, g in S if g.intersects(midE) for p in G(g.intersection(midE)) if p.geom_type == 'Point']
SIMPANG = [p for i, p in enumerate(SIMPANG) if all(p.distance(q) > 14 for q in SIMPANG[:i])]; print('bukaan pembatas', [(round(p.x), round(p.y)) for p in SIMPANG])   # bukaan pembatas tengah: simpang & putar balik
BUKAAN = gab(*[p.buffer(8.5) for p in SIMPANG], *[p.buffer(27) for p in XE])
bE, bK = gab(E_out, E_in).buffer(LEN['S']), gab(K_out, K_in).buffer(LEN['K']); bT, bS, bP, bB = unary_union([T_in, T_out]).buffer(LEN['T']), unary_union([S_in, S_out]).buffer(LEN['S']), P_out.intersection(PC.buffer(330)).buffer(LEN['P']), B_in.buffer(LEN['B'])
hub = [g for s, g in UT if s['class'] == 'trunk' and nm(s) == '' and g.distance(PC) > 40]; bh = unary_union(hub).buffer(4) if hub else Polygon()
jauh = PC.buffer(75)
isiS = Polygon([*xy(S_out)[:4], *xy(S_in)[-5:]]).buffer(0)   # Sudirman satu badan jalan
def sela(a, b): return Polygon(np.vstack([xy(a), xy(b)[::-1] if np.hypot(*(xy(b)[-1] - xy(a)[-1])) < np.hypot(*(xy(b)[0] - xy(a)[-1])) else xy(b)])).buffer(0)
antara = lambda A, B: unary_union([Polygon([a0, a1, b1, b0]).buffer(.01) for d in np.arange(0, A.length - 6, 6) for a0, a1 in [(A.interpolate(d).coords[0], A.interpolate(d + 6).coords[0])] for b0, b1 in [(B.interpolate(B.project(Point(a0))).coords[0], B.interpolate(B.project(Point(a1))).coords[0])]]).buffer(0); mSp, mEp = antara(S_out, S_in), antara(E_out, E_in); DEKATS = PC.buffer(135); mS = mSp.intersection(DEKATS).intersection(unary_union([S_out, S_in]).buffer(9)); mT = sela(T_in, T_out)
UTAMA = unary_union([bT, bS, bP, bB, bE, bK, *[z[1].buffer(2.5) for z in BELOK.values()], bh, PC.buffer(25.6), mS])
UTAMA = tutup(UTAMA, 5).intersection(WJ); MED = gab(mT.difference(unary_union([T_in, T_out]).buffer(3.72)), mSp.difference(DEKATS.buffer(6)).difference(unary_union([S_in, S_out]).buffer(3.6)), mEp.difference(gab(E_in, E_out).buffer(3.6)).difference(gab(bS, bK))); MED = unary_union([q for q in G(buka(MED, .22)) if q.area > 6]).difference(PC.buffer(29)).difference(BUKAAN); MED = buka(MED, .25)
MED = gab(MED, gab(midT.buffer(.3), midS.difference(DEKATS.buffer(6)).difference(SATU.buffer(9)).buffer(.3)).difference(MED.buffer(1.2)).difference(PC.buffer(90)).difference(BUKAAN))   # jalur rapat: pembatas beton sempit
KEC = []; lebar = {'residential': 2.5, 'unclassified': 3, 'living_street': 2, 'service': 2.3, 'secondary': 3.5, 'tertiary': 3.5, 'primary': 4, 'trunk': 4}
for s, g in S2:
    if s['class'] in lebar and not (s['class'] == 'tertiary' and 'Beji' in nm(s)): KEC.append(g.buffer(lebar[s['class']], cap_style='flat' if 0 else 'round'))
KEC += [LineString(z).buffer(w) for w, z in tempat.JALAN_TAMBAH]
KECIL = unary_union(KEC).difference(UTAMA).difference(LAUT).intersection(WJ); JALAN = unary_union([UTAMA, KECIL]); PULAU = PC.buffer(13.0, 24); ASPAL_U = UTAMA.difference(PULAU).difference(MED)
LHN = {n: shapely.Polygon([(c[0] + np.cos(np.radians(a)) * x - np.sin(np.radians(a)) * y, c[1] + np.sin(np.radians(a)) * x + np.cos(np.radians(a)) * y) for x, y in ((-w / 2, -d / 2 - (24 if n == 'mall' else 0)), (w / 2, -d / 2 - (24 if n == 'mall' else 0)), (w / 2, d / 2), (-w / 2, d / 2))]) for n, (c, a, w, d, _) in tempat.LAHAN.items()}; SL = unary_union([z.buffer(.4, join_style='mitre') for z in LHN.values()]); print('lahan kena jalan utama', [(n, round(z.intersection(UTAMA).area)) for n, z in LHN.items()], 'kena jalan kecil', [(n, round(z.intersection(KECIL).area)) for n, z in LHN.items()])
KECIL = unary_union([z for z in G(KECIL.difference(SL)) if z.area > 40]); JALAN = unary_union([UTAMA, KECIL])   # jalan kecil di dalam lahan sekolah/mal diganti bentuknya sendiri
jam('jalan')
GERBANG = {'rumah': (3.4, 4.6), 'tk': (-3, 3.6), 'sd': (0, 5.4), 'smp': (0, 6.), 'sma': (4, 6.), 'untirta': (0, 9.), **tempat.GERBANG}   # x tengah gerbang, lebar: disambung paving sampai jalan terdekat di depannya
GANG = [[(round(x, 1), round(-y, 1)) for x, y in xy(q)] for g in [g for s, g in S2 if s['class'] in ('residential', 'unclassified', 'living_street', 'service', 'secondary', 'tertiary')] + [LineString(z) for _, z in tempat.JALAN_TAMBAH] for q in G(g.intersection(WJ).difference(UTAMA.buffer(-1)).difference(SL).difference(PC.buffer(100))) if q.geom_type == 'LineString' and q.length > 6]   # jalan kecil untuk penunjuk jalan misi
for n, (x, lb) in GERBANG.items():   # dari jalan lurus masuk gerbang
    c, a, w, d, _ = tempat.LAHAN[n]; a = np.radians(a); u, v = np.array([np.cos(a), np.sin(a)]), np.array([np.sin(a), -np.cos(a)]); P_ = lambda y: np.array(c) + u * x + v * (d / 2 + y); l = LineString([P_(.5), P_(90)]).intersection(JALAN); j = Point(P_(0)).distance(l) if not l.is_empty else 12.; GANG.append([(round(q[0], 1), round(-q[1], 1)) for q in (P_(j + 1.5), P_(0), P_(-3))])
if '--jalan' in sys.argv: pickle.dump(dict(GANG=GANG, ASPAL_U=ASPAL_U, UTAMA=UTAMA, KECIL=KECIL, LAUT=LAUT, LHN=LHN, W0=W0, MED=MED, REL=REL, LJR=LJR, JAHIT=susut.JAHIT, BIN=susut.BAGIAN, garis=dict(T_in=T_in, S_out=S_out, E_out=E_out, K_out=K_out)), open(sys.argv[sys.argv.index('--jalan') + 1], 'wb')); sys.exit()
# ---------------------------------------------------------------- plaza & trotoar
def baji(a, b, r, luar):   # daerah antara dua ruas mulai dari bundaran
    pa = [a.interpolate(d if np.hypot(*(xy(a)[0] - C)) < 40 else a.length - d) for d in np.linspace(0, r, 12)]; pb = [b.interpolate(d if np.hypot(*(xy(b)[0] - C)) < 40 else b.length - d) for d in np.linspace(0, r, 12)]; return Polygon([*[(p.x, p.y) for p in pa], *[(p.x, p.y) for p in pb[::-1]]]).buffer(0)
PLZ1 = max(G(buka(baji(P_out, S_out, 88, 0).difference(JALAN.buffer(.0)), 1.2)), key=lambda g: g.area); PLZ2 = max(G(buka(baji(S_in, B_in, 62, 0).difference(UTAMA), 1.2)), key=lambda g: g.area); PLZ = unary_union([PLZ1, PLZ2]).buffer(-.02)
TROT = UTAMA.buffer(3.1).difference(UTAMA).difference(KECIL.buffer(.6)).intersection(WK(80)); TROT = TROT.difference(box(-18900, -9900, ANY.AWAL, 700).difference(gab(*ANY.KAMPUNG))); TROT = unary_union([q for q in G(buka(TROT, .7)) if q.area > 12]).difference(PLZ)
NAIK = unary_union([PLZ, TROT]); 
# ---------------------------------------------------------------- bangunan
TANAH_ = pq.read_table(PETA + 'land_use.parquet', columns=['class', 'geometry']).to_pylist(); INDUSTRI = gab(*[g_ for g_ in (shapely.make_valid(M(shapely.from_wkb(z['geometry']))) for z in TANAH_ if z['class'] in ('industrial', 'works', 'brownfield')) if -13600 < g_.centroid.x < -6500 and g_.centroid.y < 100 and g_.area < 3e6]).buffer(12); INDUSTRI = susut.bentuk(INDUSTRI).buffer(3); midC = max(G(midK.intersection(box(-6200, -2800, -3500, 400))), key=lambda q: q.length); print('kawasan kimia', round(INDUSTRI.area / 1e4), 'ha, jalan', round(midC.length)); shapely.prepare(INDUSTRI)
W100 = WK(100); UTd, NKd = UTAMA.simplify(.2), NAIK.simplify(.2); [shapely.prepare(x) for x in (W100, UTd, NKd)]
BG = []; KB_ = baca(PETA + 'building.parquet', ['geometry', 'bbox']); SEMUA_B = list(shapely.points((np.array([(x['xmin'] + x['xmax'], x['ymin'] + x['ymax']) for x in (b['bbox'] for b in KB_)]) / 2 - [X0, Y0]) * K)); GB_ = susut.utuh(shapely.get_parts(M(shapely.from_wkb([b['geometry'] for b in KB_]))))[0]; SEMUA_B = list(susut.utuh(SEMUA_B)[0]); b0_ = shapely.area(GB_) > 1800; b0_[b0_] = (shapely.distance(GB_[b0_], midE) < 700) | (shapely.distance(GB_[b0_], midC) < 480) & shapely.intersects(INDUSTRI, GB_[b0_]); GB_ = GB_[shapely.intersects(WB, GB_) | b0_]; PBS = {}
for z, r_ in ((0, UTAMA.buffer(3.3).union(KECIL.buffer(.3))), (1, JALAN)): PBS[z] = [q for _, q in petak(r_, 60.)]; PBS[z] = (shapely.STRtree(PBS[z]), PBS[z])
for g in GB_:
    if True:
        d = g.distance(PC)
        if d < 8 or g.intersects(MASJID): continue
        if LAUT.intersects(g) and g.intersection(LAUT).area > .15 * g.area: continue
        if SL.intersects(g):
            if g.intersection(SL).area > .22 * g.area: continue
            g = max(G(g.difference(SL.buffer(.6))), key=lambda q: q.area)
        if (Z := NKd if d < 90 else UTd).intersects(g) and g.intersection(Z).area > .25 * g.area and not g.distance(Point(48, 74)) < 1: continue
        tz, dz = PBS[0 if W100.intersects(g) else 1]; iz = tz.query(g, 'intersects'); g = (g.difference(unary_union([dz[i] for i in iz]).buffer(.001)) if len(iz) else g).simplify(.5); g = max(G(g), key=lambda q: q.area, default=None)
        if g is None or g.area < 14 or not g.is_valid: continue
        BG.append(Polygon(shapely.remove_repeated_points(g.exterior, .4)))
tr = shapely.STRtree(BG); buang = set()
for i, j in zip(*tr.query(BG, 'intersects')):
    if i < j and j not in buang and i not in buang and BG[i].intersection(BG[j]).area > .3 * min(BG[i].area, BG[j].area): buang.add(i if BG[i].area < BG[j].area else j)
BG = [b for i, b in enumerate(BG) if i not in buang]
KK_ = midE.buffer(260); KMK = tempat.kws.DAERAH.intersection(WB).difference(midS.buffer(60)).difference(midK.buffer(45)); shapely.prepare(KMK); RKW = np.random.default_rng(8); HL_ = lambda b, j, l, KK_=KK_: gab(*[z.buffer(b) for z in BG if KK_.intersects(z)], JALAN.intersection(KK_).buffer(j), SL.intersection(KK_).buffer(l), *[z.intersection(KK_).buffer(7) for z in REL])
h_ = HL_(12, 9, 14); shapely.prepare(h_); HLK = tempat.kws.tambah_hall(midE, KMK, h_, 40, RKW); BG += HLK; h_ = HL_(4, 5, 6); shapely.prepare(h_); BSR = tempat.kws.rencana(midE, KMK, h_, RKW); KKC = midC.buffer(260); shapely.prepare(KKC); KMC = INDUSTRI.intersection(WB).difference(midK.buffer(30)); shapely.prepare(KMC); h_ = HL_(12, 9, 14, KKC); shapely.prepare(h_); HL2 = tempat.kws.tambah_hall(midC, KMC, h_, 24, RKW); BG += HL2; HLK += HL2; h_ = HL_(4, 5, 6, KKC); shapely.prepare(h_); BSR += tempat.kws.rencana(midC, KMC, h_, RKW); KKU, KMU = gab(KK_, KKC), gab(KMK, KMC); shapely.prepare(KKU); shapely.prepare(KMU); SBS = gab(*[z[3] for z in BSR]); print('hall tambahan', len(HLK), 'benda besar', len(BSR)); print('bangunan', len(BG), 'dibuang', len(buang), round(time.time() - t0, 1))
KAKI = Polygon([(1094.2, -606.4), (1055.4, -588.9), (1038.4, -625.8), (1077.2, -643.4)])   # denah Masjid Agung
TAMAN = Polygon([(1127.2, -615.8), (1124.8, -624.2), (1114, -655.4), (1145.2, -661.9), (1146.7, -656.7), (1169.1, -663), (1170, -667.8), (1198.6, -674), (1204.2, -655.6), (1154.2, -633.4), (1156.7, -627.2)])
HLM = shapely.convex_hull(gab(KAKI.buffer(9), Polygon([(1094.2, -606.4), (1077.2, -643.4), (1112, -662), (1130, -612)])))   # halaman depan masjid dikosongkan supaya gerbangnya terlihat
BG = [b for b in BG if not (b.area < 450 and b.intersection(HLM).area > .5 * b.area)]
BG = [b for b in BG if b.intersection(KAKI.buffer(4)).area < .3 * b.area and b.intersection(TAMAN).area < .3 * b.area]
KM_ = box(900, -800, 1300, -480); PLZ3 = gab(*[q for q in G(buka(gab(KAKI.buffer(11, join_style='mitre'), Polygon([(1094.2, -606.4), (1077.2, -643.4), (1112, -662), (1130, -612)]), TAMAN).difference(UTAMA.intersection(KM_).buffer(.02)).difference(KECIL.intersection(KM_).buffer(.4)).difference(unary_union([b for b in BG if KM_.intersects(b)]).buffer(.5)), 1.)) if q.area > 120]); jam('halaman')
PLZ = gab(PLZ, PLZ3.buffer(-.02)); TROT = TROT.difference(PLZ3); NAIK = unary_union([PLZ, TROT]); BGN = BG + [KAKI]
def _susut(g, r):   # buffer negatif tiap bagian sendiri-sendiri, empat utas
    from concurrent.futures import ThreadPoolExecutor as T; P = np.array(G(g)); return shapely.MultiPolygon([q for A in T(4).map(lambda a: shapely.buffer(a, r, quad_segs=2), np.array_split(P[np.argsort(-shapely.get_num_coordinates(P))], 64)) for z in A for q in G(z)])
SB = unary_union(BGN); jam('SB'); SBk = _susut(SB, -.15); shapely.prepare(SBk); shapely.prepare(SB); UT08 = UTAMA.buffer(.8); shapely.prepare(UTAMA); shapely.prepare(KECIL)
jam('bangunan')
# ---------------------------------------------------------------- gedung
def sel(c, b): e = .003; return c / 8 + e, b / 4 + e, 1 / 8 - 2 * e, 1 / 4 - 2 * e
UB = 120.; LAUTAN = (); LAMPU = []; letak = {}; DND = []; DND3 = []; ATAS = []; TUTUPU = UTAMA
CELAH = gab(*[LineString([np.array(g) - np.array(d) / np.hypot(*d) * 10, np.array(g) + np.array(d) / np.hypot(*d) * 5]).buffer(3.1) for g, d in (((-7.1, 41.9), (.24, -.97)), ((26.5, 40.2), (20.5, -15.8)), ((23.2, 53.9), (17.2, -2.1)))]); shapely.prepare(CELAH)   # celah mobil keluar dari plaza (dunia.gd KELUAR): tidak boleh ada benda
POHON_KOTA = {'glodokan', 'rindang_a', 'rindang_b', 'sirip', 'palem', 'palem_kecil', 'jauh'}; LAPANG = gab(LHN['polsek'].buffer(3.), LHN['bengkel'].buffer(2.), *[z.buffer(1.5) for n, z in LHN.items() if n.startswith('st_')]); shapely.prepare(LAPANG)   # tidak boleh ada pohon
def taruh(n, x, y, h=0., a=0., s=1., t=None):
    if n in ('bangku', 'lampu_hias', 'bola', 'perdu', 'lampu_jalan', 'sampah', 'palem') and shapely.contains_xy(CELAH, x, y): return
    if n != 'rumput' and shapely.contains_xy(SMB, x, y) or x < -600 and shapely.contains_xy(LAUT, x, y) and n not in LAUTAN or n in POHON_KOTA and shapely.contains_xy(LAPANG, x, y): return   # mulut gerbang harus kosong, benda tidak di laut
    letak.setdefault(n, []).append([round(float(v), 3) for v in (x, h, -y, a, s)] + ([t] if t is not None else []))
def papan(sm_, a, b, h0, h1, o, i, eps=.12, sisi=False):
    u, v = (i % 2) / 2 + .002, (i // 2 % 8) / 8 + .001; w, k = .496, .123; a, b = a + o * eps, b + o * eps; J.quad(sm_, 'papan', [[*a, h0], [*b, h0], [*b, h1], [*a, h1]], [(u, v + k), (u + w, v + k), (u + w, v), (u, v)], (1, 1, 1, .4 + .6 * R.random()))
WR = [(1, .97, .90), (.93, .90, .84), (1, .93, .78), (.86, .93, .95), (.98, .86, .80), (.88, .95, .82), (1, 1, 1), (.80, .82, .84)]
KWS = gab(tempat.kws.DAERAH, INDUSTRI); shapely.prepare(KWS)
BAGI = lambda c: 0 if c.x >= 700 else 1 if c.x >= -440 else 2 if c.y > 1000 else 3 if c.x > ANY.AWAL else 4
def gedung_semua(barat):   # dikerjakan proses anak, bersamaan dengan permukaan jalan
    global J, LAMPU, DND, R; J = Jaring(); LAMPU = []; DND = []; POSC = None; R = np.random.default_rng(21 + barat)
    LP = []; nr_ = 0; arah0 = lambda t: float(np.arctan2(t[1], t[0])); CAT = [(1, .84, .52), (.98, .68, .46), (.60, .82, .92), (.66, .88, .64), (.96, .62, .58), (1, 1, 1), (1, .95, .78), (.56, .72, .90), (.86, .78, .95), (.52, .80, .78), (1, .90, .62), (.93, .93, .95)]; LIS = [(.62, .14, .10), (.10, .24, .48), (.92, .92, .90), (.12, .38, .24), (.88, .58, .10), (.30, .30, .33)]
    for ib, g in enumerate(BG):
        if BAGI(g.centroid) != barat: continue
        d = g.distance(PC); g = shapely.orient_polygons(g) if hasattr(shapely, 'orient_polygons') else g; q = xy(g.exterior)[:-1]; ar = g.area; ctr = np.array(g.centroid.coords[0]); dU = DS(g, UTAMA); dK = DS(g, KECIL); rinci = W0.intersects(g); sm_ = (f'gdg_{int(ctr[0] // UB)}_{int(ctr[1] // UB)}' if rinci else f'jauh_{int(ctr[0] // 240)}_{int(ctr[1] // 240)}')
        if X2(q[1] - q[0], q[2] - q[1]) == 0 and len(q) < 4: continue
        if not g.exterior.is_ccw: q = q[::-1]
        pos = g.distance(Point(48, 74)) < 1 and ar < 80; ruko = (dU < 24 and ar > 45 and not pos) or (dK < 5 and ar > 180 and R.random() < .45); besar = ar > 1500
        pabrik = ar > 900 and ctr[0] < -20 and ctr[1] > 330 and midS.project(Point(ctr)) > 0 and X2(np.array([-.6, .8]), ctr - np.array([-250., 420.])) > 0; kw_ = KWS.contains(Point(ctr)); pabrik = pabrik or (kw_ and ar > 150); ruko = ruko and not pabrik and not kw_; besar = besar and not pabrik; fl = 1 if pabrik else 3 if besar else (int(R.choice([2, 2, 3, 3, 4])) if ruko else int(R.choice([1, 1, 1, 1, 2]))); fh = (15. if ar > 4000 else 10.5 if ar > 900 else 7. if ar > 420 else 5.2) if pabrik else 4.2 if besar else (3.7 if ruko else 3.3); fh = 3 if pos else fh; fl = 1 if pos else fl; H = fl * fh; mr = shapely.minimum_rotated_rectangle(g); kotak = ar / mr.area > .80; pelana = not ruko and not besar and kotak and not pos and (ar < 420 and not kw_ or pabrik)
        n = len(q); wr = np.array(CAT[R.integers(12)]) if ruko and R.random() < .72 else np.array(WR[R.integers(8)]); ls = LIS[R.integers(6)]; lc = 4.4 if rinci else 8.; kol = int([0, 1, 6, 6][R.integers(4)]) if ruko else int(R.integers(8)); acu = UTAMA if dU < 24 else KECIL
        for i in range(n):
            a, b = q[i], q[(i + 1) % n]; t = b - a; L = np.hypot(*t)
            if L < .5: continue
            t /= L; o = np.array([t[1], -t[0]]); m = (a + b) / 2; pt = Point(m); dm = DS(pt, acu); depan = ruko and L > 3 and dm < 26 and dm - DS(m + o * 2, acu) > 1.2 and not SBk.contains(Point(m + o * 1.2)); nc = max(1, int(round(L / lc))); tetangga = SBk.intersects(Point(m + o * .7)) if rinci else False
            if pabrik:   # dinding seng pabrik & gudang
                w5 = [(.46, .56, .66), (.70, .72, .72), (.40, .50, .46), (.62, .60, .54)][ib % 4]; J.quad(sm_, 'polos', [[*a, 0], [*b, 0], [*b, 1.4], [*a, 1.4]], C=(.42, .42, .42, 1)); J.quad(sm_, 'seng', [[*a, 1.4], [*b, 1.4], [*b, H], [*a, H]], [(0, H / 3), (L / 3, H / 3), (L / 3, 0), (0, 0)], (*w5, 1)); J.quad(sm_, 'polos', [[*(a + o * .03), H * .62], [*(b + o * .03), H * .62], [*(b + o * .03), H * .72], [*(a + o * .03), H * .72]], C=(.10, .14, .17, 1)); nc = 0
                if kw_ and rinci and L > 16 and not SBk.intersects(Point(m + o * 3)):   # pintu gulung truk
                    for s_ in np.arange(-int((L - 10) / 60), int((L - 10) / 60) + 1) * 30.:
                        p_ = m + t * s_; tp = min(5.6, H * .62 - .4); J.quad(sm_, 'polos', [[*(p_ - t * 3.1 + o * .05), 0], [*(p_ + t * 3.1 + o * .05), 0], [*(p_ + t * 3.1 + o * .05), tp + .35], [*(p_ - t * 3.1 + o * .05), tp + .35]], C=(.88, .62, .08, 1)); J.quad(sm_, 'seng', [[*(p_ - t * 2.8 + o * .08), 0], [*(p_ + t * 2.8 + o * .08), 0], [*(p_ + t * 2.8 + o * .08), tp], [*(p_ - t * 2.8 + o * .08), tp]], [(0, 2), (0, 0), (2, 0), (2, 2)], (.34, .37, .40, 1))
            for c in range(nc):
                p0, p1 = a + t * L * c / nc, a + t * L * (c + 1) / nc; kk = int(R.integers(8)) if (depan and ruko) else kol; w2 = (wr if R.random() < .62 else np.array(CAT[R.integers(12)])) if depan else wr; rn = R.random()
                for f in range(fl):
                    if L < 2.2 or tetangga: sc = 5 + kol % 3, 3
                    elif f == 0: sc = (kk, 0) if depan else ((kol % 5, 3) if (c + i) % 2 == 0 and not ruko and not besar else (5 + kol % 3, 3))
                    else: sc = (((0, 1, 6, 7, 1, 6)[kk % 6]) if ruko else kk, 1 + (f + kk) % 2) if depan or (c + f + i) % 2 == 0 else (5 + kol % 3, 3)
                    u, v, uw, vh = sel(*sc); br = .72 if f == 0 else .93; br2 = .97; J.quad(sm_, 'gedung', [[*p0, f * fh], [*p1, f * fh], [*p1, (f + 1) * fh], [*p0, (f + 1) * fh]], [(u, v + vh), (u + uw, v + vh), (u + uw, v), (u, v)], [(*(w2 * br), rn), (*(w2 * br), rn), (*(w2 * br2), rn), (*(w2 * br2), rn)])
                if depan and rinci:   # tiang & lis lantai menonjol supaya muka ruko tidak rata
                    for f in range(1, fl + 1): z = f * fh - (.0 if f < fl else .12); A_, B_ = p0 + o * .28, p1 + o * .28; J.quad(sm_, 'polos', [[*A_, z - .16], [*B_, z - .16], [*B_, z + .10], [*A_, z + .10]], C=(*ls, 1)); J.quad(sm_, 'polos', [[*A_, z + .10], [*B_, z + .10], [*p1, z + .10], [*p0, z + .10]], C=(*ls, 1)); J.quad(sm_, 'polos', [[*p0, z - .16], [*p1, z - .16], [*B_, z - .16], [*A_, z - .16]], C=(*[x * .5 for x in ls], 1))
                    for q_ in ([p0, p1] if c == nc - 1 else [p0]): A_, B_ = q_ - t * .14, q_ + t * .14; C_ = (*(wr * .88), 1); J.quad(sm_, 'polos', [[*(A_ + o * .2), 0], [*(B_ + o * .2), 0], [*(B_ + o * .2), H], [*(A_ + o * .2), H]], C=C_); J.quad(sm_, 'polos', [[*A_, 0], [*(A_ + o * .2), 0], [*(A_ + o * .2), H], [*A_, H]], C=C_); J.quad(sm_, 'polos', [[*(B_ + o * .2), 0], [*B_, 0], [*B_, H], [*(B_ + o * .2), H]], C=C_)
                    nr_ += 1; wk = [(.55, .16, .12), (.12, .22, .42), (.62, .60, .56), (.10, .32, .2), (.55, .42, .12)][nr_ % 5]; e0, e1 = p0 + t * .05, p1 - t * .05; lo = 1.5; kn = 3.15; J.quad(sm_, 'seng', [[*(e0 + o * lo), kn - .45], [*(e1 + o * lo), kn - .45], [*e1, kn], [*e0, kn]], [(0, 1), (L / nc * .4, 1), (L / nc * .4, 0), (0, 0)], (*wk, 1)); J.quad(sm_, 'seng', [[*(e1 + o * lo), kn - .46], [*(e0 + o * lo), kn - .46], [*e0, kn - .01], [*e1, kn - .01]], C=(.2, .2, .2, 1))
                    J.quad(sm_, 'polos', [[*(e0 + o * (lo + .01)), kn - .6], [*(e1 + o * (lo + .01)), kn - .6], [*(e1 + o * (lo + .01)), kn - .42], [*(e0 + o * (lo + .01)), kn - .42]], C=(*[min(1, x * 1.25) for x in wk], 1))
                    lb = np.hypot(*(e1 - e0)); tg = min(1.25, lb / 4.); mid = (e0 + e1) / 2; hw = min(lb, tg * 4) / 2; ip = int(R.integers(16)); papan(sm_, mid - t * hw, mid + t * hw, kn + .06, kn + .06 + tg, o, ip, .16)
                    bk = [mid - t * hw, mid + t * hw]; J.quad(sm_, 'polos', [[*(bk[1]), kn + .02], [*(bk[1] + o * .15), kn + .02], [*(bk[1] + o * .15), kn + .08 + tg], [*bk[1], kn + .08 + tg]], C=(.2, .2, .2, 1)); J.quad(sm_, 'polos', [[*(bk[0] + o * .15), kn + .02], [*bk[0], kn + .02], [*bk[0], kn + .08 + tg], [*(bk[0] + o * .15), kn + .08 + tg]], C=(.2, .2, .2, 1)); J.quad(sm_, 'polos', [[*(bk[0] + o * .15), kn + .08 + tg], [*(bk[1] + o * .15), kn + .08 + tg], [*bk[1], kn + .08 + tg], [*bk[0], kn + .08 + tg]], C=(.3, .3, .3, 1))
                    if kk in (1, 2, 4, 6, 7): LAMPU.append([*(mid + o * 2.4), 2.6, .9, .74, .50, 5.0, .85])
                    if R.random() < .16 and dm < 22:   # papan tiang di tepi jalan
                        z = mid + o * 3.4
                        if not UT08.contains(Point(z)): J.pipa(sm_, 'polos', [[*z, 0], [*z, 5.4]], .07, 5, (.35, .36, .38, 1)); ip2 = int(R.integers(16)); s2 = np.array([o[0], o[1]]); [papan(sm_, z - s2 * 1.5 * y_, z + s2 * 1.5 * y_, 5.0, 5.75, t * -y_, ip2, .07) for y_ in (1, -1)]; J.kotak(sm_, 'polos', z, (3.04, .12), (4.97, 5.78), np.arctan2(o[1], o[0]), (.15, .15, .16, 1))
            if besar and rinci and L > 15 and dm < 75 and dm - DS(m + o * 2, acu) > 1.0 and not tetangga:   # gedung besar: papan raksasa & sirip warna
                w_ = min(L * .42, 13.); ip = int(R.integers(16)); papan(sm_, m - t * w_ / 2, m + t * w_ / 2, H - w_ / 4 - .5, H - .5, o, ip, .30); J.kotak(sm_, 'polos', m + o * .14, (w_ + .4, .28), (H - w_ / 4 - .7, H - .3), arah0(t), (.9, .9, .9, 1), True)
                for k_ in np.arange(-L / 2 + 1.2, L / 2 - 1, 5.2):
                    if abs(k_) > w_ / 2 + .5: J.kotak(sm_, 'polos', m + t * k_ + o * .22, (1.1, .44), (fh, H + .9), arah0(t), (*ls, 1), True)
            if rinci and L > 1: DND.append([round(float(v), 2) for v in (*a, *b)])
        if pelana:   # atap limasan / pelana
            r = xy(mr.exterior)[:4]; r = r if np.hypot(*(r[1] - r[0])) >= np.hypot(*(r[2] - r[1])) else np.roll(r, -1, 0); r = r if Polygon(r).exterior.is_ccw else r[::-1]; r = r if np.hypot(*(r[1] - r[0])) >= np.hypot(*(r[2] - r[1])) else np.roll(r, -1, 0); c = r.mean(0); r = c + (r - c) * (1 + 1.1 / np.maximum(np.linalg.norm(r - c, axis=1, keepdims=True), 1)); nb_ = max(1, round(np.hypot(*(r[2] - r[1])) / 30)) if pabrik else 1; rr = r; gaya_ = (R.random(), R.random(), R.uniform(.72, 1.05) * np.array([1, R.uniform(.9, 1.03), R.uniform(.85, 1.03)]))
            for i_ in range(nb_):   # hall lebar beratap berderet
                r = np.array([rr[0] + (rr[3] - rr[0]) * i_ / nb_, rr[1] + (rr[2] - rr[1]) * i_ / nb_, rr[1] + (rr[2] - rr[1]) * (i_ + 1) / nb_, rr[0] + (rr[3] - rr[0]) * (i_ + 1) / nb_]); c = r.mean(0); lbr = np.hypot(*(r[2] - r[1])); pj = np.hypot(*(r[1] - r[0])); tk = lbr / 2 * (.16 if pabrik else .52); m0, m1 = (r[0] + r[3]) / 2, (r[1] + r[2]) / 2; ax = (m1 - m0) / pj; ge = min(lbr / 2 * .8, pj / 2 - .1) if gaya_[0] < .6 and not pabrik else .02; k0, k1 = m0 + ax * ge, m1 - ax * ge; mt = 'seng_atap' if pabrik else 'genteng' if gaya_[1] < .72 else 'seng_karat'; w3 = tuple(gaya_[2]); e = H - .12; sk = .5; mir = np.hypot(lbr / 2, tk)
                J.quad(sm_, mt, [[*r[0], e], [*r[1], e], [*k1, e + tk], [*k0, e + tk]], [(0, mir * sk), (pj * sk, mir * sk), ((pj - ge) * sk, 0), (ge * sk, 0)], (*w3, 1)); J.quad(sm_, mt, [[*r[2], e], [*r[3], e], [*k0, e + tk], [*k1, e + tk]], [(0, mir * sk), (pj * sk, mir * sk), ((pj - ge) * sk, 0), (ge * sk, 0)], (*w3, 1))
                for A_, B_, k in ((r[1], r[2], k1), (r[3], r[0], k0)): J.quad(sm_, mt if ge > .1 else 'polos', [[*A_, e], [*B_, e], [*k, e + tk], [*k, e + tk]], [(0, mir * sk), (lbr * sk, mir * sk), (lbr / 2 * sk, 0), (lbr / 2 * sk, 0)], (*w3, 1) if ge > .1 else (.8, .78, .72, 1), N=[*( (A_ + B_) / 2 - c), 4])
                if rinci: J.quad(sm_, 'polos', [[*r[3], e - .01], [*r[2], e - .01], [*r[1], e - .01], [*r[0], e - .01]], C=(.3, .27, .23, 1))
        else:
            pr = .55 if rinci else 0; seng = besar or R.random() < .4
            for z, h in ((g, H + (.05 if pr else 0)),): J.poli(sm_, 'seng_atap' if seng else 'beton_atap', z, h, .25, (*[(.95, .95, .95), (.80, .84, .88), (.86, .74, .66)][R.integers(3)], 1))
            if pr:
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

    return J.d, LAMPU, DND, POSC, nr_
# ---------------------------------------------------------------- jaring permukaan
J = Jaring(); UB = 120.
POHON_ = {}
def DS(p, g):   # jarak titik ke daerah besar: daerahnya dipotong per 60 m dan dicari lewat indeks
    P_ = p if hasattr(p, 'geom_type') else Point(p)
    if id(g) not in POHON_:
        if len(xy(g)) < 400: return P_.distance(g)
        POHON_[id(g)] = (shapely.STRtree([z for _, q in petak(g, 60.) for z in G(q)]), g)
    return float(POHON_[id(g)][0].query_nearest(P_, return_distance=True, all_matches=False)[1][0])
TGL = []
def lantai(g, mat, h=0., k=1., Cw=(1, 1, 1, 1), pre='lantai', arah=None):
    for n, q in petak(g): J.poli(f'{pre}_{n}', mat, q, h, k, Cw, arah)
AMBIL_ = [cabang(lambda i=i: gedung_semua(i)) for i in range(5)]; dekat = WK(60)
NAIK = NAIK.difference(SL); TROT = TROT.difference(SL)
lantai(ASPAL_U, 'aspal'); lantai(KECIL, 'aspal_tambal')
SISA = WB.buffer(40).difference(LAUT).difference(JALAN).difference(SL).difference(NAIK).difference(PULAU).difference(MED); midA = midK.intersection(box(-18200, -9400, ANY.AWAL, 400)); HIJAU = gab(gab(midS, midE).buffer(70).difference(PC.buffer(420)), midA.buffer(70).difference(gab(*ANY.KAMPUNG))); PAV = SISA.intersection(gab(UTAMA.buffer(19).difference(HIJAU), LHN['mall'].buffer(26), LHN['untirta'].buffer(9))).intersection(dekat); PAV = gab(PAV, gab(*[z.buffer(13, join_style='mitre') for z in BG if z.area > 420 and KKU.intersects(z) and KMU.intersects(z)], SBS.buffer(2, join_style='mitre')).intersection(SISA).intersection(KMU))
def sambungan(n):
    c, a, w, d, _ = tempat.LAHAN[n]; a = np.radians(a); u, v = np.array([np.cos(a), np.sin(a)]), np.array([np.sin(a), -np.cos(a)]); x, lb = GERBANG[n]; P = lambda x, y: tuple(np.array(c) + u * x + v * (d / 2 + y)); L = LineString([P(x, .5), P(x, 90)]).intersection(JALAN); j = LineString([P(x, 0), P(x, 0)]).distance(L) if not L.is_empty else 12.; print('gerbang', n, 'ke jalan', round(j, 1), 'm')
    return unary_union([Polygon([P(x - lb / 2 - .4, -.6), P(x + lb / 2 + .4, -.6), P(x + lb / 2 + 1., j + 1.5), P(x - lb / 2 - 1., j + 1.5)]), Polygon([P(-w / 2, -.6), P(w / 2, -.6), P(w / 2, 1.8), P(-w / 2, 1.8)])])
SMB = unary_union([sambungan(n) for n in GERBANG]); shapely.prepare(SMB); print('gerbang terhalang gedung', [n for n in GERBANG if sambungan(n).buffer(-1).intersects(SB)]); PAV = PAV.union(SMB.intersection(SISA)); PAV = PAV.difference(unary_union([Polygon([(-75, 60), (-10, 40), (30, 45), (-60, 118)]), Polygon([(80, 50), (150, 45), (150, 100), (80, 118), (62, 95)])]).buffer(3)); TNH = SISA.difference(PAV).intersection(gab(SB.simplify(1).buffer(5, quad_segs=1).simplify(1), midA.buffer(6.8))); RPT = SISA.difference(PAV).difference(TNH)
lantai(PAV, 'paving'); lantai(SL.difference(unary_union(list(LHN.values()))).buffer(.05).intersection(unary_union([SMB, LHN['mall'].buffer(2)])), 'paving', .025); lantai(TNH, 'tanah'); lantai(RPT, 'rumput')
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
def pita(g, w, mat='marka', putus=None, warna=(1, 1, 1, 1), h=.012):
    for l in G(g):
        if l.geom_type != 'LineString' or l.length < .4: continue
        d = 0.
        while d < l.length:
            e = min(l.length, d + (putus[0] if putus else 4.)); n = max(2, int((e - d) / 2) + 1); P = np.array([(q.x, q.y) for q in l.interpolate(np.linspace(d, e, n))]); t = np.gradient(P, axis=0); t /= np.hypot(*t.T)[:, None] + 1e-9; o = np.stack([-t[:, 1], t[:, 0]], 1) * w / 2
            for i in range(n - 1): J.quad(f'marka_{int(P[i][0] // UB)}_{int(P[i][1] // UB)}', mat, [[*(P[i] - o[i]), h], [*(P[i + 1] - o[i + 1]), h], [*(P[i + 1] + o[i + 1]), h], [*(P[i] + o[i]), h]], [(d + i, 0), (d + i + 1, 0), (d + i + 1, 1), (d + i, 1)], warna)
            d = e + (putus[1] if putus else 0)
PERSIMPANGAN = gab(*[p.buffer(24) for p in XE])
def tepi_marka():
    global J; J = Jaring()
    kerb(PLZ, HT, w=.3); kerb(TROT.intersection(dekat), HT); kerb(MED.intersection(dekat), .25, warna=(.80, .55, .06, 1), w=.16)
    # marka
    KN = (.92, .66, .08, 1); bebas = dekat.difference(PC.buffer(33)); pita(T_in.intersection(bebas), .12, putus=(3, 5)); pita(T_out.intersection(bebas), .12, putus=(3, 5)); pita(P_out.intersection(bebas), .12, putus=(3, 5)); [pita(z.intersection(bebas).difference(DEKATS).difference(PERSIMPANGAN), .12, putus=(3, 5)) for z in (S_in, S_out, E_in, E_out, K_in)]; pita(B_in.intersection(bebas), .12, putus=(3, 5), warna=KN)
    smS = gab(midS.intersection(SATU.buffer(9)), midK.intersection(SATU_K.buffer(9)).difference(XE[1].buffer(19))); [pita(z.offset_curve(s).intersection(bebas), .12, warna=KN) for z in G(linemerge(smS) if smS.geom_type == 'MultiLineString' else smS) if z.geom_type == 'LineString' and z.length > 8 for s in (.16, -.16)]
    sm = LineString([((S_out.interpolate(d).x + (q := S_in.interpolate(S_in.project(S_out.interpolate(d)))).x) / 2, (S_out.interpolate(d).y + q.y) / 2) for d in np.arange(24, 118, 4)])
    for s in (.16, -.16): pita(sm.offset_curve(s).intersection(dekat), .12, warna=KN)
    tepi = UTAMA.buffer(-.38).boundary.intersection(dekat).difference(KECIL.buffer(.8)); pita(tepi, .11); pita(PULAU.buffer(.45).boundary, .12, warna=KN)
    for g, w, ar in ((T_in, 8.2, 0), (T_out, 8.2, 0), (P_out, 8.4, 0), (S_out, 7.0, 0), (S_in, 7.0, 0)):   # zebra
        d = 17 if np.hypot(*(xy(g)[0] - C)) < 40 else g.length - 17; p = g.interpolate(d); q = g.interpolate(d + .5); t = np.array([q.x - p.x, q.y - p.y]); t /= np.hypot(*t); o = np.array([-t[1], t[0]])
        for k in np.arange(-w / 2 + .35, w / 2, .95): c = np.array([p.x, p.y]) + o * k; pita(LineString([c - t * 1.4, c + t * 1.4]).intersection(ASPAL_U), .48)
    return J.d
AMBIL_K = cabang(tepi_marka)
# laut, tanggul, bukit: berkas sendiri yang selalu termuat
HUTAN = tempat.dasar(OUT, LAUT, SEMUA_B, W0, INDUSTRI)
for l in G(LAUT.boundary.intersection(WK(30)).difference(LHN['pantai'].buffer(.5))):   # tanggul rendah di bibir laut
    for l in (G(linemerge(l)) if l.geom_type == 'MultiLineString' else [l]):
        if l.geom_type != 'LineString' or l.length < 1: continue
        P = xy(l.segmentize(12.)); 
        for a, b in zip(P[:-1], P[1:]):
            if tempat.dermaga()[2].intersects(LineString([a, b])): continue
            t = (b - a) / (np.hypot(*(b - a)) + 1e-9); o = np.array([-t[1], t[0]]) * .4; o = o if not LAUT.contains(Point((a + b) / 2 + o)) else -o; a1, b1 = a + o, b + o; s_ = f'tanggul_{int(a[0] // UB)}_{int(a[1] // UB)}'; TGL.append((a1, b1)); sg = X2(b - a, o) > 0; f_ = lambda Q: Q if sg else Q[::-1]
            J.quad(s_, 'polos', f_([[*b1, -.1], [*a1, -.1], [*a1, .62], [*b1, .62]]), C=(.70, .69, .66, 1)); J.quad(s_, 'polos', f_([[*a, .62], [*b, .62], [*b1, .62], [*a1, .62]]), C=(.80, .79, .75, 1)); J.quad(s_, 'polos', f_([[*a, -.3], [*b, -.3], [*b, .62], [*a, .62]]), C=(.55, .54, .52, 1))
print('permukaan', J.jumlah(), round(time.time() - t0, 1))
for k_, q_ in AMBIL_K().items(): J.d[k_] = q_
nr_ = 0; POSC = None
for a_ in AMBIL_:
    GD_ = a_(); LAMPU += GD_[1]; DND += GD_[2]; POSC = POSC if GD_[3] is None else GD_[3]; nr_ += GD_[4]
    for k_, q_ in GD_[0].items(): J.d[k_] = q_
print('gedung', J.jumlah(), 'unit toko', nr_, round(time.time() - t0, 1))
# ---------------------------------------------------------------- benda
TP = shapely.prepare(TROT); arah = lambda t: float(np.arctan2(t[1], t[0]))
def telusur(g, jarak, awal=0.):
    for l in G(linemerge(g) if g.geom_type == 'MultiLineString' else g):
        if l.geom_type != 'LineString': continue
        for d in np.arange(awal, l.length, jarak):
            p, q = l.interpolate(d), l.interpolate(min(l.length, d + .4)); t = np.array([q.x - p.x, q.y - p.y]); L = np.hypot(*t)
            if L > .05: yield np.array([p.x, p.y]), t / L, d
gt = lambda r: UTAMA.buffer(r).boundary.intersection(TROT.buffer(-.15)).intersection(WK(20))
hias = gab(PC.buffer(300), MASJID.buffer(115), TMN.buffer(75)); shapely.prepare(hias); LH = []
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
W4, MD1, MD5 = WK(40), MED.buffer(-.15), MED.buffer(-.5); [shapely.prepare(x) for x in (W4, MD1, MD5)]
for k, (p, t, d) in enumerate([*telusur(midT, 2.6, 3), *telusur(midS.difference(DEKATS), 2.6, 3), *telusur(midE, 2.6, 3)]):
    if not MD1.contains(Point(p)) or not W4.contains(Point(p)): continue
    if k % 11 == 5: taruh('lampu_jalan', *p, .22, arah(t) + np.pi / 2); [LAMPU.append([*(p + s * 2.4 * np.array([-t[1], t[0]])), 9., 1., .86, .62, 11., 1.5]) for s in (1, -1)]
    elif not MD5.contains(Point(p)): continue
    elif k % 11 in (0, 8): taruh('palem_kecil', *p, .22, R.random() * 6, R.uniform(.8, 1.1))
    else: taruh('perdu' if k % 3 else 'rumput', *p, .22, R.random() * 6, R.uniform(.6, .85))
TR1, PL2 = TROT.buffer(1), PLZ.buffer(.2); shapely.prepare(TR1); shapely.prepare(PL2)
for g, dd in ((P_out, 4.9), (S_out.intersection(DEKATS), 4.4), (B_in, 4.4)):   # lampu jalan tepi
    for p, t, d in telusur(g.offset_curve(dd if g is not S_out else dd).intersection(PC.buffer(RD)), 34, 26):
        if TR1.contains(Point(p)) and not PL2.contains(Point(p)): taruh('lampu_jalan', *p, HT, arah(t) + np.pi / 2); LAMPU.append([*p, 9., 1., .86, .62, 11., 1.4])
for k, (p, t, d) in enumerate([*telusur(S_out.offset_curve(4.7).intersection(SATU.buffer(14)).intersection(WK(150)), 46, 12), *telusur(K_out.offset_curve(4.7).intersection(SATU_K.buffer(14)).difference(XE[1].buffer(20)).intersection(WK(150)), 46, 12)]): taruh('lampu_jalan', *p, HT if NAIK.contains(Point(p)) else 0, arah(t) + np.pi / 2); LAMPU.append([*p, 9., 1., .86, .62, 12., 1.5])   # ruas tanpa pembatas
for l in G(UTAMA.buffer(3.3).boundary.intersection(W0).difference(PC.buffer(40)).difference(SL.buffer(3)).difference(LHN['mall'].buffer(60)).difference(KECIL.buffer(1.0)).difference(PLZ3.buffer(2))):   # tiang listrik + kabel
    if l.geom_type != 'LineString' or l.length < 30: continue
    X = [(p, t) for p, t, d in telusur(l, 31, 3) if PLZ.distance(Point(p)) > 3]
    for i, (p, t) in enumerate(X):
        if SB.contains(Point(p)) or p[0] < ANY.AWAL and K_out.distance(Point(p)) < K_in.distance(Point(p)): continue   # ke Anyer: tiang di sisi darat saja
        taruh('tiang_listrik', *p, 0, arah(t))
        if i + 1 < len(X) and np.hypot(*(X[i + 1][0] - p)) < 40:
            z = X[i + 1][0]; o = np.array([-t[1], t[0]])
            for off, h, sg in ((-.8, 9.1, .7), (0, 9.15, .62), (.8, 9.1, .75), (.1, 7.2, .95), (.12, 6.9, 1.15), (.1, 6.7, 1.0)): J.pipa(f'kabel_{int(p[0] // UB)}_{int(p[1] // UB)}', 'kabel', [[*(p + o * off + (z - p) * s), h - sg * 4 * s * (1 - s)] for s in np.linspace(0, 1, 9)], .016 if h > 8 else .024)
for a in (-.95, -2.75, 2.55, 1.05): p = C + 29.5 * np.array([np.cos(a), np.sin(a)]); [taruh('pembatas', *(p + 1.35 * k * np.array([-np.sin(a), np.cos(a)])), 0 if not NAIK.contains(Point(p)) else HT, a + np.pi / 2) for k in (-.5, .5)]
for g, d in ((T_in, 40), (T_in, 120), (T_out, 60), (P_out, 60), (S_in, 60)):
    q = g.interpolate(g.length - d if g in (T_in, S_in) else d); p = min((x for x, _, _ in telusur(gt(.55), 2)), key=lambda x: np.hypot(*(x - [q.x, q.y]))); t = g.interpolate(g.project(q) + 1); taruh('rambu_larang' if d % 40 else 'rambu_parkir', *p, HT, arah(np.array([q.x - t.x, q.y - t.y])))
jam('benda')
# pohon
def cukup(p, r): return DS(p, JALAN) > r and DS(p, SB) > r and DS(p, NAIK) > r * .5
for k, (p, t, d) in enumerate(telusur(T_out.offset_curve(10.2).intersection(PC.buffer(210)).difference(PC.buffer(34)), 4.6, 2)):
    if DS(p, SB) > 1.2 and DS(p, JALAN) > 1.5: taruh('glodokan', *p, 0, R.random() * 6, R.uniform(.8, 1.08))
KPL = [(-62, 88), (-50, 74), (-38, 82), (-55, 100), (-40, 66), (-70, 72), (-26, 74), (-80, 84), (-18, 128), (-2, 142), (12, 134), (22, 150), (6, 122), (30, 134), (82, 60), (92, 78), (86, 98), (102, 58), (100, 100), (118, 66), (112, 88), (76, 82), (126, 98), (96, 40), (112, 36)]
for x, y in KPL:
    p = np.array([x, y]) + R.normal(size=2) * 1.5
    if DS(p, SB) > 1.5 and DS(p, UTAMA) > 4 and DS(p, PLZ) > .5 and DS(p, KECIL) > .8: taruh(['rindang_a', 'rindang_b', 'rindang_b', 'sirip'][R.integers(4)], *p, 0, R.random() * 6, R.uniform(.85, 1.2))
shapely.prepare(PAV)
def dekat_(P, g, r):   # titik mana yang lebih dekat dari r ke g
    m = np.zeros(len(P), bool); m[np.unique(shapely.STRtree(shapely.buffer(np.array([z for _, q in petak(g) for z in G(q)]), r, quad_segs=2)).query(shapely.points(P), 'intersects')[0])] = True; return m
for k, (p, t, d) in enumerate(telusur(gt(2.55).difference(PC.buffer(190)).difference(PLZ3.buffer(4)), 13, 6)):   # peneduh trotoar sepanjang Tirtayasa
    if DS(p, KECIL) < 3 or DS(p, SB) < 1.3 or R.random() < .30: continue
    n_ = ['sirip', 'glodokan', 'rindang_a', 'sirip', 'palem_kecil'][R.integers(5)]; taruh(n_, *p, HT, R.random() * 6, R.uniform(.50, .68) if n_ in ('sirip', 'rindang_a') else R.uniform(.8, 1.0))
# pohon di sela rumah dan di tepi jalan, sepanjang koridor; dihitung sekaligus supaya cepat
N_ = 170000; ML_ = (midS, midS, midS, midS, midT, midE, midK, midK, midK, midK, midK); jl_ = np.arange(N_) % len(ML_); PH_ = np.zeros((N_, 2)); JD_ = np.zeros(N_)
def pada_(m, d): q = xy(m); l = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; return np.stack([np.interp(d, l, q[:, 0]), np.interp(d, l, q[:, 1])], 1)
def jarak_(P, m): q = xy(m); return shapely.STRtree(shapely.linestrings(np.stack([q[:-1], q[1:]], 1))).query_nearest(shapely.points(P), return_distance=True, all_matches=False)[1]
for u_, m_ in enumerate(ML_): m_ = max(G(m_), key=lambda z: z.length); k_ = np.where(jl_ == u_)[0]; PH_[k_] = pada_(m_, R.uniform(240 if u_ < 5 else 0, m_.length, len(k_))) + R.uniform(-LB, LB, (len(k_), 2)); JD_[k_] = jarak_(PH_[k_], m_)
ok_ = np.hypot(*(PH_ - C).T) >= 330
for g_, r_ in ((SB, 1.8), (SL, 1.), (SBS, 2.), (JALAN, 2.2), (NAIK, 1.5), (PAV, .01)): k_ = np.where(ok_)[0]; ok_[k_] = ~dekat_(PH_[k_], g_, r_)
for p, j_ in zip(PH_[ok_][:15000], JD_[ok_][:15000]): taruh('jauh' if j_ > 85 else 'palem' if p[0] < -5800 and R.random() < .55 else ['rindang_a', 'sirip', 'palem', 'rindang_b'][R.integers(4)], *p, 0, R.random() * 6, R.uniform(.7, 1.1))
nj = 0
for _ in range(5200):
    r = RB * np.sqrt(R.random()) * .98; a = R.random() * 6.283; p = C + r * np.array([np.cos(a), np.sin(a)]); q = Point(p)
    if DS(q, SB) < 1.8 or DS(q, JALAN) < 2.2 or DS(q, NAIK) < 1.5 or PAV.contains(q): continue
    nj += 1
    if nj > 900: break
    taruh('jauh' if r > 270 else ['rindang_a', 'sirip', 'palem', 'rindang_a', 'rindang_b'][R.integers(5)], *p, 0, R.random() * 6, R.uniform(.7, 1.15))
DND += [[round(float(v), 2) for v in (*a, *b)] for a, b in TGL]; [taruh('jauh', x, y, h, R.random() * 6, R.uniform(.8, 1.5)) for x, y, h in HUTAN]
# ---------------------------------------------------------------- JPO asli di depan mal (titik dari peta), bisa dinaiki
def dinding3(a, b, l0, l1, h0, h1): DND3.append([round(float(v), 2) for v in (a[0], -a[1], b[0], -b[1], l0, l1, h0, h1)])
def atas(a, b, ha, hb, lb): ATAS.append([round(float(v), 3) for v in (a[0], -a[1], b[0], -b[1], ha, hb, lb)])
def tegak(c): return np.array([-c[1], c[0]])
def jpo(pt, H=5.6, sisi=((1, 1), (-1, -1))):
    d = midT.project(Point(pt)); a, b = (np.array(midT.interpolate(d + s).coords[0]) for s in (-2, 2)); m = (a + b) / 2; t = (b - a) / np.hypot(*(b - a)); n = tegak(t); s_ = 'jpo'; BJ, GL, KU = (.16, .34, .46, 1), (.30, .31, .32, 1), (.86, .70, .16, 1); w = 1.25; LT = .85; tepi = []
    for sg in (1, -1): r = next(r for r in np.arange(3, 30, .1) if not UTAMA.contains(Point(m + n * sg * r))); tepi.append(r)
    A, B = m + n * (tepi[0] + 2.9), m - n * (tepi[1] + 2.9); A1, B1 = A + n * LT, B - n * LT; Lb = np.hypot(*(A1 - B1)); e = -n   # A sisi utara, B sisi selatan; e = A -> B
    kt = lambda p, q, h0, h1, C_, bw=False: J.kotak(s_, 'polos', (p + q) / 2, (np.hypot(*(q - p)), bw or .1), (h0, h1), arah(q - p), C_, True)
    J.kotak(s_, 'polos', (A1 + B1) / 2, (Lb, 2 * w), (H - .32, H), arah(e), GL, True); atas(A1, B1, H, H, w)
    for sg in (1, -1):
        o = t * sg * w; kt(A1 + o, B1 + o, H - .55, H + .02, BJ, .14)
        for (P, f), sc in zip(((A, 1), (B, -1)), sisi): pass
        nt = int(Lb / 1.9); buka_ = [(0, 2 * LT) if sisi[0][0] == sg else None, (Lb - 2 * LT, Lb) if sisi[1][0] == sg else None]; masuk_ = lambda x: any(z and z[0] - .01 < x < z[1] + .01 for z in buka_); lo = 2 * LT if buka_[0] else 0; hi = Lb - 2 * LT if buka_[1] else Lb
        for h in (.35, .72, 1.12): J.pipa(s_, 'polos', [[*(A1 + o + e * lo), H + h], [*(A1 + o + e * hi), H + h]], .035 if h > 1 else .02, 5, KU if h > 1 else BJ)
        for i in range(nt + 1):
            x = Lb * i / nt; J.pipa(s_, 'polos', [[*(A1 + o + e * x), H], [*(A1 + o + e * x), H + 2.75]], .045, 5, BJ)
        dinding3(A1 + o + e * lo, A1 + o + e * hi, H - .3, H - .3, H + 1.3, H + 1.3)
        J.pipa(s_, 'polos', [[*(A1 + o), H + 2.75], [*(B1 + o), H + 2.75]], .05, 5, BJ)
        for c, pj in ((m + n * tepi[0] * .52, 5.2), (m - n * tepi[1] * .52, 5.2)):   # papan iklan di atas jalan
            J.kotak(s_, 'polos', c + o * 1.09, (pj + .2, .10), (H - .55, H + .92), arah(e), (.12, .12, .13, 1), True); a_, b_ = (c - n * pj / 2, c + n * pj / 2); a_, b_ = (a_, b_) if X2(b_ - a_, t * sg) < 0 else (b_, a_); papan(s_, a_ + o * 1.09, b_ + o * 1.09, H - .47, H + .84, t * sg, int(R.integers(16)), .07)
    for i in range(12):   # atap lengkung
        f0, f1 = (i / 12 * 2 - 1), ((i + 1) / 12 * 2 - 1); z = lambda f: H + 2.75 + .55 * (1 - f * f); P = [[*(A1 + t * f0 * 1.45), z(f0)], [*(B1 + t * f0 * 1.45), z(f0)], [*(B1 + t * f1 * 1.45), z(f1)], [*(A1 + t * f1 * 1.45), z(f1)]]
        P = P if np.cross(np.array(P[1]) - P[0], np.array(P[3]) - P[0])[2] > 0 else P[::-1]; J.quad(s_, 'seng_atap', P, [(0, 0), (Lb * .3, 0), (Lb * .3, .1), (0, .1)], (.55, .70, .78, 1)); J.quad(s_, 'polos', [[x, y, h - .02] for x, y, h in P[::-1]], C=(.4, .42, .44, 1))
    for P in (A1, B1): dinding3(P + t * w, P - t * w, H - .3, H - .3, H + 1.3, H + 1.3); [J.pipa(s_, 'polos', [[*(P + t * w), H + h], [*(P - t * w), H + h]], .03, 5, BJ) for h in (.35, .72, 1.12)]
    tiang = [A + t * .9, A - t * .9, B + t * .9, B - t * .9] + ([m] if MED.contains(Point(m)) else [])
    for p in tiang: J.pipa(s_, 'polos', [[*p, 0], [*p, H - .3]], .19, 10, BJ); c_ = [p + .24 * np.array(q) for q in ((1, 1), (-1, 1), (-1, -1), (1, -1))]; [dinding3(c_[i], c_[(i + 1) % 4], 0, 0, H - .4, H - .4) for i in range(4)]
    nl = 32; ld = .345; Ls = nl * ld
    for P, (sg, _) in zip((A, B), sisi):   # tangga sejajar jalan
        q0 = P + t * sg * w; dr = t * sg; q1 = q0 + dr * Ls; hg = HT; hh = lambda i: H - (H - hg) * i / nl
        for i in range(nl):
            c, c2 = q0 + dr * ld * i, q0 + dr * ld * (i + 1); h = hh(i + 1); k0 = n * LT; T_ = [[*(c - k0), h], [*(c2 - k0), h], [*(c2 + k0), h], [*(c + k0), h]]; T_ = T_ if X2(np.array(T_[1][:2]) - T_[0][:2], np.array(T_[3][:2]) - T_[0][:2]) > 0 else T_[::-1]
            if i < nl - 1: J.quad(s_, 'polos', T_, C=GL)
            V_ = [[*(c - k0), h], [*(c + k0), h], [*(c + k0), hh(i)], [*(c - k0), hh(i)]]; V_ = V_ if np.dot(np.cross(np.array(V_[1]) - V_[0], np.array(V_[3]) - V_[0])[:2], dr) > 0 else V_[::-1]; J.quad(s_, 'polos', V_, C=(.62, .56, .22, 1) if i % 2 else (.24, .24, .25, 1))
        a0, a1 = q0, q1
        for s2 in (1, -1):
            o = n * LT * s2; J.quad(s_, 'polos', [[*(a0 + o), H - .35], [*(a1 + o), hg - .1], [*(a1 + o), hg + .22], [*(a0 + o), H + .12]], C=BJ); J.quad(s_, 'polos', [[*(a0 + o), H + .12], [*(a1 + o), hg + .22], [*(a1 + o), hg - .1], [*(a0 + o), H - .35]], C=BJ)
            for h in (.55, 1.05): J.pipa(s_, 'polos', [[*(a0 + o), H + h], [*(a1 + o), hg + h]], .032, 5, KU if h > 1 else BJ)
            for i in range(0, nl + 1, 4): p = a0 + o + dr * ld * i; J.pipa(s_, 'polos', [[*p, hh(i)], [*p, hh(i) + 1.05]], .03, 5, BJ)
            dinding3(a0 + o, a1 + o, 0, 0, H + 1.2, hg + 1.2)
        U_ = [[*(a0 - n * LT), H - .35], [*(a0 + n * LT), H - .35], [*(a1 + n * LT), hg - .1], [*(a1 - n * LT), hg - .1]]; J.quad(s_, 'polos', U_, C=(.22, .23, .25, 1)); J.quad(s_, 'polos', U_[::-1], C=(.22, .23, .25, 1)); dinding3(a0 - n * LT, a0 + n * LT, 0, 0, H - .4, H - .4); atas(q0 - dr * .2, q1, H, hg, LT)
        LAMPU.append([*(P + dr), 3.2, .9, .95, 1., 4.5, .7])
    print('JPO', m.round(1), 'panjang', round(float(Lb), 1), 'gedung kena', (lambda z: [round(b.area) for b in BG if b.intersects(z)])(gab(LineString([A1, B1]).buffer(1.3), LineString([A, A + t * sisi[0][0] * (w + Ls)]).buffer(.9), LineString([B, B + t * sisi[1][0] * (w + Ls)]).buffer(.9))))
    return dict(p=[round(float(v), 2) for v in (*(A + t * sisi[0][0] * (w + Ls + 1.2) ),)], a=[round(float(v), 2) for v in A], b=[round(float(v), 2) for v in B], q=[round(float(v), 2) for v in (B + t * sisi[1][0] * (w + Ls + 1.2))])
JPO = [jpo((215.7, -58.4), sisi=((1, 1), (1, 1)))]
# ---------------------------------------------------------------- Masjid Agung & taman
c = np.array(KAKI.centroid.coords[0]); u_ = xy(KAKI)[0] - xy(KAKI)[1]; u_ /= np.hypot(*u_); v_ = tegak(u_); lok = lambda x, y: c + u_ * x + v_ * y; HX, HY, IX, IY = 21.3, 20.3, 16.4, 15.4
def pagar(P, h=4.0, l=0.):
    for i in range(len(P)): dinding3(P[i], P[(i + 1) % len(P)], l, l, h, h)
def kotak_(x, y, a, b): return [lok(x - a, y - b), lok(x + a, y - b), lok(x + a, y + b), lok(x - a, y + b)]
pagar(kotak_(0, 0, IX, IY), 14); HT_M, LT_ = 4.7, 8.64   # tinggi teras, panjang tangga (sama dengan alat/masjid.py)
for x in (-1, 1):
    for y in (-1, 1): pagar(kotak_(x * (HX - 1.6), y * (HY - 1.6), 1.72, 1.72), 14)
for D_, W_, su in ((HX, 2 * HY, 1), (HX, 2 * HY, -1), (HY, 2 * HX, 2), (HY, 2 * HX, -2)):   # pilar bawah teras & pagar terasnya
    s_ = np.sign(su); satu = abs(su) == 1
    for i in range(9):
        z = (i - 4) * (W_ - 4) / 8
        if su == 1 and i == 4: continue
        pagar(kotak_(s_ * (D_ - 1.75), z, .34, .34) if satu else kotak_(z, s_ * (D_ - 1.75), .34, .34), 4.2)
    for a, b in ((-W_ / 2, -4.1), (4.1, W_ / 2)) if su == 1 else ((-W_ / 2, W_ / 2),):
        p, q = (lok(s_ * (D_ - .25), a), lok(s_ * (D_ - .25), b)) if satu else (lok(a, s_ * (D_ - .25)), lok(b, s_ * (D_ - .25))); dinding3(p, q, HT_M - .9, HT_M - .9, HT_M + 1.5, HT_M + 1.5)
    dx = (HX - IX) / 2; dy = (HY - IY) / 2; atas(lok(s_ * (IX + dx), -HY), lok(s_ * (IX + dx), HY), HT_M, HT_M, dx) if satu else atas(lok(-HX, s_ * (IY + dy)), lok(HX, s_ * (IY + dy)), HT_M, HT_M, dy)
atas(lok(HX - .05, 0), lok(HX + LT_, 0), HT_M, HT, 4.0)
for y in (-4.12, 4.12): dinding3(lok(HX, y), lok(HX + LT_ + .3, y), 0, 0, HT_M + 1.4, 1.5)
dinding3(lok(HX + 1.6, -4), lok(HX + 1.6, 4), 0, 0, 3.0, 3.0)   # kolong tangga tertutup
YP, XP, GB = 23.0, (-28.5, 40.5), (24.6, 34.4)   # pagar besi, ujungnya, bukaan gerbang
for a, b in ((XP[0], GB[0]), (GB[1], XP[1])): pagar(kotak_((a + b) / 2, YP, (b - a) / 2 + .3, .28), 5)
for x, sg in ((GB[0], 1), (GB[1], -1)): dinding3(lok(x + sg * .3, YP), lok(x + sg * .8, YP - 4.2), 0, 0, 4, 4)
GX = sum(GB) / 2; pagar(kotak_(GX, 15.9, 1.25, 2.6), 4.5); GRB = Polygon([lok(*p) for p in ((XP[0] - .8, YP - .9), (XP[1] + .8, YP - .9), (XP[1] + .8, YP + .9), (XP[0] - .8, YP + .9))]).union(Polygon(kotak_(GX, 18.5, 5.6, 6.5)))
for x in (-4.4, 4.4):
    for y in (13.4, 17.8): pagar(kotak_(GX + x, y, .08, .08), 4)
MSJ = dict(p=[round(float(c[0]), 2), round(float(-c[1]), 2)], a=round(arah(u_), 4))
for x in (-12, 0, 12): [LAMPU.append([*lok(*p), 3.7, 1., .88, .66, 6.5, 1.1]) for p in ((x, HY - 2.6), (HX - 2.6, x), (-HX + 2.6, x))]
LAMPU.append([*lok(GX, 15.6), 3.8, 1., .88, .66, 6.0, 1.1])
tm = TAMAN.intersection(PLZ3); hj = tm.buffer(-4.2); sb_ = np.array([1204.2 - 1114, -655.6 + 640.]); sb_ /= np.hypot(*sb_); ct = np.array(tm.centroid.coords[0])
for k in (-32, -10, 12, 34): q = ct + sb_ * k; hj = hj.difference(LineString([q - tegak(sb_) * 60, q + tegak(sb_) * 60]).buffer(1.7))
HIJ = [z for z in G(buka(hj, .8)) if z.area > 18]; print('taman', round(tm.area), 'petak', [round(z.area) for z in HIJ])
for z in HIJ:   # petak rumput bertepi bata, bisa diduduki
    s = f'lantai_{int(z.centroid.x // UB)}_{int(z.centroid.y // UB)}'; P = xy(z.simplify(.15).exterior)[:-1]; P = P if Polygon(P).exterior.is_ccw else P[::-1]; zz = Polygon(P); m_ = len(P)
    for i in range(m_): a, b = P[i], P[(i + 1) % m_]; J.quad(s, 'polos', [[*a, HT], [*b, HT], [*b, HT + .42], [*a, HT + .42]], C=(.66, .62, .55, 1)); DND.append([round(float(v), 2) for v in (*a, *b)])
    J.poli(s, 'polos', zz.difference(zz.buffer(-.3)), HT + .42, 1, (.80, .77, .70, 1)); J.poli(s, 'rumput', zz.buffer(-.3), HT + .34)
    for _ in range(int(z.area / 16)):
        x0, y0, x1, y1 = z.bounds; p = np.array([R.uniform(x0, x1), R.uniform(y0, y1)])
        if zz.buffer(-1.3).contains(Point(p)): taruh(['perdu', 'rumput', 'perdu', 'palem_kecil'][R.integers(4)], *p, HT + .32, R.random() * 6, R.uniform(.7, 1.0))
    q = shapely.maximum_inscribed_circle(zz); q = q.coords[0]; taruh(['rindang_b', 'rindang_a', 'palem'][R.integers(3)], *q, HT + .3, R.random() * 6, R.uniform(.85, 1.1))
for z in HIJ:   # lampu taman di jalan setapaknya
    for p, t, d in telusur(z.buffer(.85).exterior, 17, 5):
        if PLZ3.contains(Point(p)): taruh('lampu_hias', *p, HT, arah(t), .92); LAMPU.append([*p, 3.3, 1., .68, .36, 6.5, 1.0])
def tulisan(nama, p, h_): return dict(n=nama, p=[round(float(p[0]), 2), round(float(-p[1]), 2)], a=round(float(h_), 4))
TLS = []
for nama, sasar, pj in (('tulisan_taman', ct + sb_ * 8, 15.), ('tulisan_kota', ct + sb_ * -24, 12.)):
    t0_ = T_in.project(Point(sasar)); p0, p1 = (np.array(T_in.interpolate(t0_ + s).coords[0]) for s in (-1, 1)); tj_ = (p1 - p0) / 2; o = tegak(tj_); o = o if np.dot(o, np.array(sasar) - p0) > 0 else -o; pp_ = (p0 + p1) / 2; r = next((r for r in np.arange(6, 40, .25) if PLZ3.buffer(-1.0).contains(LineString([pp_ + o * r - tj_ * pj / 2, pp_ + o * r + tj_ * pj / 2]))), None)
    if r is None: print('TIDAK MUAT', nama); continue
    p = pp_ + o * r; mk = arah(-o) + np.pi / 2; TLS.append(tulisan(nama, p, mk)); a, b = p - tj_ * pj / 2, p + tj_ * pj / 2; pagar([a - o * .5, b - o * .5, b + o * .5, a + o * .5], 2.6); LAMPU.append([*(p - o * 2), 2.2, 1., .9, .7, 4.5, 1.1])
    for n_ in letak: letak[n_] = [q for q in letak[n_] if n_ == 'jauh' or abs(q[0] - p[0]) > 30 or LineString([a, b]).distance(Point(q[0], -q[2])) > 1.7]
DKT = [KAKI.buffer(1.2), GRB] + [LineString([(ATAS[i][0], -ATAS[i][1]), (ATAS[i][2], -ATAS[i][3])]).buffer(ATAS[i][6] + .5) for i in range(len(ATAS))]; DKT = gab(*DKT); shapely.prepare(DKT)
for n_ in letak: q_ = np.array([(q[0], -q[2]) for q in letak[n_]]); m_ = shapely.contains_xy(DKT, q_[:, 0], q_[:, 1]); letak[n_] = [q for q, m in zip(letak[n_], m_) if not m]   # jangan ada benda menembus masjid / tangga JPO
jam('taman')
# tempat yang bisa dimasuki: rumah, sekolah, kampus, mal
TPT, gedung.TANDA = AMBIL_T(); LAMPU2 = []
for n_, o_ in TPT.items():
    LAMPU2 += o_.LAMPU
    for b_, p, h, a, k in o_.LETAK: taruh(b_, *p, h, a, k)
jam('tempat')
# kawasan industri di luar lahan: pagar, papan nama, tangki, cerobong, gapura, papan arah, palang kereta
KW = tempat.kws; HG = []; GERAK = []; PRK_ = []
for f_, c_, a_, _ in BSR: g_ = KW._mulai(c_, a_); f_(g_, RKW); HG.append(g_)
h_ = gab(KECIL.intersection(KK_).buffer(2.5), UTAMA.intersection(KK_).buffer(1.), SL.intersection(KK_).buffer(5), *[z.buffer(1.5) for z in BG if KK_.intersects(z)], SBS.buffer(1.), *[z.intersection(KK_).buffer(5) for z in REL], *[p.buffer(70) for p in XE]); shapely.prepare(h_); HG += KW.pagar_kawasan(midE, 21., h_, RKW); h_ = gab(KECIL.intersection(KKC).buffer(2.5), SL.intersection(KKC).buffer(20), SMB.buffer(3), *[z.buffer(1.5) for z in BG if KKC.intersects(z)], SBS.buffer(1.), *[z.intersection(KKC).buffer(5) for z in REL], KKC.difference(INDUSTRI)); shapely.prepare(h_); HG += KW.pagar_kawasan(midC, 15.5, h_, RKW, ANY.NAMA)
_d = lambda g, p: g.project(p); HG += [KW.papan_arah(S_out, _d(S_out, XE[0]) - 85, 'MERAK  ↑\n←  KAWASAN INDUSTRI - ANYER'), KW.papan_arah(S_in, _d(S_in, XE[0]) - 85, 'KOTA BAJA  ↑\nKAWASAN INDUSTRI - ANYER  →'), KW.papan_arah(K_out, _d(K_out, XE[1]) - 85, 'ANYER  ↑\nKAWASAN INDUSTRI - MERAK  →'), KW.papan_arah(K_in, _d(K_in, XE[1]) - 85, 'KOTA BAJA  ↑\n←  KAWASAN INDUSTRI - MERAK'), KW.papan_arah(E_out, E_out.length - 95, '←  KOTA BAJA\nANYER  →'), KW.papan_arah(E_in, E_in.length - 120, '←  MERAK\nKOTA BAJA  →'), KW.papan_arah(K_out, 330, 'ANYER  ↑\nLEWAT CIWANDAN'), *[KW.papan_arah(K_out if s_ else K_in, _d(K_out if s_ else K_in, Point(*p_)) - 40, t_, w_) for p_, s_, t_, w_ in ((susut.titik(-10370, -1539), 1, 'CIWANDAN  ↑\nANYER  ↑', (.02, .30, .16)), (susut.titik(-17330, -6390), 1, 'MERCUSUAR  →\nPANTAI  ↑', (.36, .20, .08)), (susut.titik(-17595, -7950), 1, 'PANTAI PASIR\n400 M  →', (.36, .20, .08)), (susut.titik(-17760, -8800), 0, 'CIWANDAN  ↑\nKOTA BAJA  ↑', (.02, .30, .16)), (susut.titik(-17100, -6345), 0, 'KAWASAN KIMIA  ↑\nKOTA BAJA  ↑', (.02, .30, .16)))]]
for g, d, t1, t2 in ((E_out, 62, 'KAWASAN INDUSTRI KOTA BAJA', 'TERIMA KASIH - SELAMAT JALAN'), (E_in, 52, 'KAWASAN INDUSTRI KOTA BAJA', 'TERIMA KASIH - SELAMAT JALAN')): l_ = np.hypot(*(np.array(g.interpolate(d).coords[0]) - (E_in if g is E_out else E_out).interpolate((E_in if g is E_out else E_out).project(g.interpolate(d))).coords[0])); HG.append(KW.gapura(g, d, -7.2, l_ + 7.2, t1, t2) if g is E_out else KW.gapura(g, d, -7.2, l_ + 7.2, t1, t2))
for m_, a_, b_ in ((midE, E_out, E_in), (midK, K_out, K_in)):
    for r_ in REL:
        for x_ in G(r_.intersection(m_)):
            if x_.geom_type == 'Point': HG += [KW.palang(g, _d(g, x_) - 9, 5.4) for g in (a_, b_)]
for g_ in HG:
    LAMPU2 += g_.LAMPU; DND3 += g_.DND3; GERAK += g_.GERAK; PRK_ += g_.PARKIR
    for (n_, m_), q_ in g_.J.d.items():
        z_ = J.d.setdefault((n_, m_), [[], [], [], [], [], 0]); [z_[i].extend(q_[i]) for i in range(4)]; z_[4] += [t + z_[5] for t in q_[4]]; z_[5] += q_[5]
print('hiasan kawasan', len(HG), 'gerak', len(GERAK)); jam('kawasan')
# rel kereta
bl = unary_union([r.buffer(1.7) for r in REL]).intersection(WB).difference(JALAN); shapely.prepare(bl); bl = bl.difference(gab(*[b.buffer(.3) for b in BGN if bl.intersects(b)])); lantai(bl, 'tanah', .05, Cw=(.62, .60, .58, 1), pre='kerb')
for r in REL:
    if not WB.intersects(r): continue
    for of in (-.53, .53): pita(r.offset_curve(of).intersection(WK(60)), .09, 'rel', None, (.42, .36, .32, 1), .16)
# parkir & gerobak
parkir = PRK_ + [z for o_ in TPT.values() for z in o_.PARKIR]
for k, (p, t, d) in enumerate(telusur(UTAMA.buffer(6.2).boundary.intersection(PAV).intersection(gab(PC.buffer(240), KOR.buffer(LK - 10), KORS.buffer(40), KORK.buffer(40))), 5.5, 3)):
    if DS(p, SB) < 3.2 or DS(p, KECIL) < 3 or DS(p, NAIK) < 1.4 or DS(p, DKT) < 1.5 or DS(p, SL) < 2.5 or SMB.contains(Point(*p)): continue
    u = R.random()
    if u < .30: parkir += [[round(float(v), 2) for v in (*(p + t * s), arah(np.array([-t[1], t[0]])) + R.normal() * .06)] + [['matic', 'bebek', 'matic', 'sport'][R.integers(4)]] for s in (-1.4, -.45, .5, 1.4)]
    elif u < .52 and DS(p, SB) > 4.2: parkir.append([round(float(v), 2) for v in (*p, arah(t))] + [['mpv', 'hatch', 'mpv'][R.integers(3)]])
    elif u < .66: taruh('gerobak', *p, 0, arah(t)); LAMPU.append([*p, 2., 1., .8, .5, 3.6, .8])
jam('parkir')
# ---------------------------------------------------------------- jalur kendaraan
GAB_ = [BELOK['k0s0'][0], BELOK['k1s1'][0]]   # dari Katamso masuk ke Sudirman
def lajur(g, off, balik=False, L=RD + 45):
    L = 9e9 if any(g is z for z in (T_in, T_out, S_in, S_out, K_out, *GAB_)) else L
    q = g.offset_curve(off) if off else g; q = max(G(q), key=lambda z: z.length); q = q if np.hypot(*(xy(q)[0] - xy(g)[0])) < np.hypot(*(xy(q)[-1] - xy(g)[0])) else q.reverse(); P = np.array([(z.x, z.y) for z in q.interpolate(np.arange(0, q.length, 3.))]); r = np.hypot(*(P - C).T); return P[(r > 29) & (r < L)]
def urut(P, awal):   # ambil potongan menerus dari ujung bundaran
    P = P if not awal else P[::-1]; i = 0; o = [P[-1]]
    for p in P[::-1][1:]:
        if np.hypot(*(p - o[-1])) > 9: break
        o.append(p)
    return np.array(o[::-1]) if not awal else np.array(o)
BRT = K_out.project(Point(-3560, 0)); masuk = {'T0': (T_in, 2.1), 'T1': (T_in, -1.3), 'S0': (S_in, 1.5), 'S1': (S_in, -1.4), 'B0': (B_in, 1.6), 'B1': (B_in, -1.5), 'K0': (GAB_[0], 0), 'K1': (GAB_[1], 0)}; keluar = {'T0': (T_out, 2.1), 'T1': (T_out, -1.3), 'S0': (S_out, 1.5), 'S1': (S_out, -1.4), 'P0': (P_out, 1.6), 'P1': (P_out, -1.5)}
dkt_ = lambda P: P[(P[:, 0] > -3300) | (shapely.line_locate_point(K_out, shapely.points(P)) < BRT)]; I = {k: urut(dkt_(lajur(*v)) if k[0] == 'K' else lajur(*v), False) for k, v in masuk.items()}; O = {k: urut(dkt_(lajur(*v)) if k[0] == 'P' else lajur(*v), True) for k, v in keluar.items()}; sud = lambda p: np.arctan2(*(p - C)[::-1])
def mulus(P, n=5):
    P = np.array(P)
    for _ in range(n): P[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4
    l = LineString(P); return pada_(l, np.linspace(0, l.length, int(l.length / 2.5) + 1))
RUTE = []
for ki, a in I.items():
    for ko, b in O.items():
        if ki[1] != ko[1]: continue   # 0 = kiri/luar, 1 = kanan/dalam
        if ki[0] + ko[0] in ('SS', 'KP'): continue
        r = 21.6 if ki[1] == '0' else 17.0; s0, s1 = sud(a[-1]), sud(b[0]); sp = (s0 - s1) % (2 * np.pi); pad = min(.42, sp * .3); th = s0 - np.linspace(pad, sp - pad, max(3, int(sp * r / 3))); ring = C + r * np.stack([np.cos(th), np.sin(th)], 1); P = mulus(np.vstack([a, ring, b])); RUTE.append(dict(n=ki[0] + ko[0] + ki[1], p=[[round(float(x), 2), round(float(-y), 2)] for x, y in P]))
for nr__, U_ in (('LINGKAR0', 'S0 E0 k0 s0'), ('ANYER1', 's1 E1 K1'), ('LINGKAR1', 'K1 e1 s1'), ('MERAK0', 'k0 e0 S0')):   # lewat kawasan: tiap pasang disambung di tikungannya
    U_ = U_.split(); q = LJR[U_[0]]
    for b in U_[1:]: q = jalur.belok(q, LJR[b], 16 if b[1] == '0' else 21)[0]
    P = xy(q.segmentize(2.5)); P = dkt_(P[np.hypot(*(P - C).T) > 34]); P = mulus(P, 2); RUTE.append(dict(n=nr__, p=[[round(float(x), 2), round(float(-y), 2)] for x, y in P]))
# ruas ke Anyer jadi jalur sendiri supaya titiknya tidak ditulis berulang; dunia menyambungnya di ujung (lanjut)
for nr__, l_ in (('PESISIR0', 'K0'), ('PESISIR1', 'K1'), ('PULANG0', 'k0'), ('PULANG1', 'k1')):
    P = xy(LJR[l_].segmentize(4.)); P = P[(P[:, 0] < -3300) & (shapely.line_locate_point(K_out, shapely.points(P)) > BRT - 3)]; P = P[np.r_[True, np.hypot(*np.diff(P, axis=0).T) > 1.]]; P = xy(LineString(P).simplify(.06)); print(nr__, len(P), P[0].round(), P[-1].round()); RUTE.append(dict(n=nr__, p=[[round(float(x), 1), round(float(-y), 1)] for x, y in P]))
for a_ in RUTE:
    ar_ = lambda p, q: (lambda v: v / np.hypot(*v))(np.subtract(q, p)); L_ = [i for i, b_ in enumerate(RUTE) if b_ is not a_ and np.hypot(*np.subtract(a_['p'][-1], b_['p'][0])) < 8 and np.dot(ar_(a_['p'][-2], a_['p'][-1]), ar_(b_['p'][0], b_['p'][1])) > .8 and abs(X2(ar_(a_['p'][-2], a_['p'][-1]), np.subtract(b_['p'][0], a_['p'][-1]))) < 1.2]
    if L_:
        a_['lanjut'] = L_; q_ = RUTE[L_[0]]['p'][0]; d_ = np.subtract(q_, a_['p'][-1])
        if all(np.hypot(*np.subtract(RUTE[i]['p'][0], q_)) < .5 for i in L_):   # celah atau tumpang tindih di sambungan dirapikan supaya kendaraan tidak melompat
            u_ = ar_(a_['p'][-2], a_['p'][-1]); n0_ = len(a_['p'])
            while len(a_['p']) > n0_ - 6 and np.dot(np.subtract(q_, a_['p'][-1]), u_) < .5: a_['p'].pop()
            a_['p'].append(list(q_))
print('sambungan jalur', {a_['n']: [RUTE[i]['n'] for i in a_['lanjut']] for a_ in RUTE if 'lanjut' in a_})
# jalur pejalan
JP = []
for l in G(linemerge(UTAMA.buffer(1.75).boundary.intersection(unary_union([TROT, PLZ, KECIL])).intersection(WK(-12)))):
    if l.geom_type == 'LineString' and l.length > 25: JP.append([[round(q.x, 2), round(-q.y, 2)] for q in l.interpolate(np.arange(0, l.length, 2.5))])
for z in (PLZ1, PLZ2): l = z.buffer(-4.3).exterior if z.buffer(-4.3).geom_type == 'Polygon' else z.buffer(-2.5).exterior; JP.append([[round(q.x, 2), round(-q.y, 2)] for q in l.interpolate(np.arange(0, l.length, 2.5))])
jam('rute')
# ---------------------------------------------------------------- peta tinggi (u8, 2 cm)
PETA_KOTAK = [(-1200, -1680, 2640, 1320), (-3000, 900, -200, 3120), (-4000, -720, -240, 1680), (-6480, -2640, -2880, 600), (-7320, -3480, -4920, -1080)]; UP = 240; u = .5; b_ = W0.bounds; ox, oy = (np.floor((b_[k] - 30) / UP) * UP for k in (0, 1)); nx, ny = (int(np.ceil((b_[k + 2] + 30 - o) / UP) * UP / u) for k, o in ((0, ox), (1, oy))); HH = np.zeros((ny + 2, nx + 2), np.uint8); Hh = HH[1:-1, 1:-1]
def isi(g, h):   # hanya di kotak tiap potongan, supaya cepat
    for p in G(g):
        q0, q1, q2, q3 = p.bounds
        for a0 in np.arange(np.floor(q0 / 120) * 120, q2, 120):   # potongan besar dibagi supaya hemat memori
            for b0 in np.arange(np.floor(q1 / 120) * 120, q3, 120):
                pp = shapely.clip_by_rect(p, a0, b0, a0 + 120, b0 + 120)
                if pp.is_empty or pp.area < .02: continue
                i0, j0, i1, j1 = [int(v) for v in ((pp.bounds[0] - ox) / u - 1, (pp.bounds[1] - oy) / u - 1, (pp.bounds[2] - ox) / u + 2, (pp.bounds[3] - oy) / u + 2)]; i0, j0, i1, j1 = max(i0, 0), max(j0, 0), min(i1, nx), min(j1, ny)
                if i1 <= i0 or j1 <= j0: continue
                shapely.prepare(pp); X, Y = np.meshgrid(ox + (np.arange(i0, i1) + .5) * u, oy + (np.arange(j0, j1) + .5) * u); m = shapely.contains_xy(pp, X, Y); Hh[j0:j1, i0:i1][m] = int(h * 50 + .5)
isi(NAIK.buffer(-.1), HT); isi(MED.buffer(.05), .24); KK = Polygon(kotak_(0, 0, HX, HY)); isi(KK.buffer(1.2, join_style='mitre'), .32); isi(KK.buffer(.8, join_style='mitre'), .48); [isi(z, HT + .42) for z in HIJ]
b = open(ASET + '/model/landmark.glb', 'rb').read(); nj_ = struct.unpack('<I', b[12:16])[0]; jl = json.loads(b[20:20 + nj_]); bb = b[28 + nj_:]; f = lambda i: (lambda a, v: np.frombuffer(bb, {5126: np.float32, 5125: np.uint32, 5123: np.uint16}[a['componentType']], a['count'] * {'VEC3': 3, 'SCALAR': 1}[a['type']], v.get('byteOffset', 0) + a.get('byteOffset', 0)))(jl['accessors'][i], jl['bufferViews'][jl['accessors'][i]['bufferView']])
ms = next(x for x in jl['nodes'] if x['name'] == 'gundukan')['mesh']
for pr_ in jl['meshes'][ms]['primitives']:
    if jl['materials'][pr_['material']]['name'].startswith('daun'): continue
    V = f(pr_['attributes']['POSITION']).reshape(-1, 3).astype(float); T = f(pr_['indices']).reshape(-1, 3)
    for t in V[T]:
        P = np.stack([t[:, 0] + C[0], -t[:, 2] + C[1]], 1); lo = np.floor((P.min(0) - [ox, oy]) / u - .5).astype(int); hi = np.ceil((P.max(0) - [ox, oy]) / u + .5).astype(int); X, Y = np.meshgrid(np.arange(lo[0], hi[0]), np.arange(lo[1], hi[1])); px, py = ox + (X + .5) * u, oy + (Y + .5) * u; d = (P[1, 1] - P[2, 1]) * (P[0, 0] - P[2, 0]) + (P[2, 0] - P[1, 0]) * (P[0, 1] - P[2, 1])
        if abs(d) < 1e-9: continue
        l0 = ((P[1, 1] - P[2, 1]) * (px - P[2, 0]) + (P[2, 0] - P[1, 0]) * (py - P[2, 1])) / d; l1 = ((P[2, 1] - P[0, 1]) * (px - P[2, 0]) + (P[0, 0] - P[2, 0]) * (py - P[2, 1])) / d; ok = (l0 >= -.02) & (l1 >= -.02) & (l0 + l1 <= 1.02); z = l0 * t[0, 1] + l1 * t[1, 1] + (1 - l0 - l1) * t[2, 1]; Hh[Y[ok], X[ok]] = np.maximum(Hh[Y[ok], X[ok]], np.clip(z[ok] * 50, 0, 255).astype(np.uint8))
print('tinggi puncak', Hh.max() / 50)
for a in np.arange(0, 6.2, .785): LAMPU.append([*(C + 10.5 * np.array([np.cos(a), np.sin(a)])), 2.8, .95, .72, .5, 4.2, .62])
for q in LAMPU:
    if q[2] > 8: q[3:6] = 1., .78, .48
px = .8; NL_ = int(UP / px); LMP = {}
for x, y, h, r_, g_, b_, jj, kuat in LAMPU + LAMPU2:   # peta lampu per petak, z ke bawah
    z = -y; w = jj * 4
    for ti in range(int(np.floor((x - w) / UP)), int(np.floor((x + w) / UP)) + 1):
        for tj in range(int(np.floor((z - w) / UP)), int(np.floor((z + w) / UP)) + 1):
            c0, c1 = (int(np.clip((v - ti * UP) / px, 0, NL_)) for v in (x - w, x + w)); r0, r1 = (int(np.clip((v - tj * UP) / px, 0, NL_)) for v in (z - w, z + w))
            if c1 <= c0 or r1 <= r0: continue
            X, Y = np.meshgrid(ti * UP + (np.arange(c0, c1) + .5) * px - x, tj * UP + (np.arange(r0, r1) + .5) * px - z); I_ = kuat * np.maximum(1 / (1 + (X * X + Y * Y) / (jj * jj)) ** 1.8 - .035, 0); LMP.setdefault((ti, tj), np.zeros((NL_, NL_, 3), np.float32))[r0:r1, c0:c1] += I_[:, :, None] * [r_, g_, b_]
from PIL import Image
jam('tinggi+lampu')
# gabung bahan: nomor lapis di warna alfa, skala uv dibakar
LANTAI = {'aspal': (0, .28), 'aspal_tambal': (1, .22), 'trotoar': (2, .45), 'paving': (3, .32), 'plaza': (4, 1.), 'tanah': (5, .25), 'rumput': (6, .30), 'pasir': (7, .22)}; ATAP = {'polos': 0, 'kerb': 1, 'genteng': 2, 'seng': 3, 'seng_atap': 4, 'seng_karat': 5, 'beton_atap': 6}
gedung.gabung_bahan(J, LANTAI, ATAP); [gedung.gabung_bahan(o_.J, LANTAI, ATAP, 1.8) for o_ in TPT.values()]; kl_ = tempat.merak.dmg.kapal_lain(); gedung.gabung_bahan(kl_.J, LANTAI, ATAP, 1.8); kl_.J.simpan(OUT + 'kapal.glb')
for d_ in ('petak', 'tempat'):
    os.makedirs(OUT + d_, exist_ok=True); [os.remove(f) for f in glob.glob(OUT + d_ + '/*') if not f.endswith('.import')]
def bungkus(path, data, tinggi=b'', lampu=b''): a = gzip.compress(json.dumps(data, separators=(',', ':')).encode(), 9, mtime=0); b = gzip.compress(tinggi, 9, mtime=0) if tinggi else b''; open(path, 'wb').write(struct.pack('<III', len(a), len(b), len(lampu)) + a + b + lampu)
kunci = lambda x, z: (int(np.floor(x / UP)), int(np.floor(z / UP))); PT = {}; ambil = lambda k: PT.setdefault(k, dict(letak={}, dinding=[], dinding3=[], atas=[]))
JT_ = {}
for (n_, m_), q_ in J.d.items(): V = np.vstack(q_[0]); c_ = (V.min(0) + V.max(0)) / 2; JT_.setdefault(n_, []).append((m_, q_, c_, len(V)))
JP_ = {}
for n_, L_ in JT_.items(): c_ = max(L_, key=lambda z: z[3])[2]; j_ = JP_.setdefault(kunci(c_[0], c_[2]), Jaring()); [j_.d.__setitem__((n_, m_), q_) for m_, q_, _, _ in L_]
for n_, L_ in letak.items(): [ambil(kunci(q[0], q[2]))['letak'].setdefault(n_, []).append(q) for q in L_]
for d in DND: ambil(kunci((d[0] + d[2]) / 2, -(d[1] + d[3]) / 2))['dinding'].append([d[0], round(-d[1], 2), d[2], round(-d[3], 2)])
for d in DND3: ambil(kunci((d[0] + d[2]) / 2, (d[1] + d[3]) / 2))['dinding3'].append(d)
for d in ATAS: ambil(kunci((d[0] + d[2]) / 2, (d[1] + d[3]) / 2))['atas'].append(d)
Hz = HH[::-1]; oz = -(oy + ny * u); n_t = int(UP / u); besar_ = 0   # baris ke arah +z
for k in sorted(set(PT) | set(JP_)):
    i, j = k; nm_ = f'{OUT}petak/{i}_{j}'; a0, b0 = int(round((i * UP - ox) / u)), int(round((j * UP - oz) / u)); hh = Hz[b0:b0 + n_t + 2, a0:a0 + n_t + 2] if 0 <= a0 <= nx - n_t and 0 <= b0 <= ny - n_t else np.zeros(1, np.uint8); lb = b''
    if k in LMP: f_ = io.BytesIO(); Image.fromarray((np.clip(1 - np.exp(-LMP[k] * .62), 0, 1) ** .5 * 255).astype(np.uint8)).save(f_, 'WEBP', quality=86); lb = f_.getvalue()
    bungkus(nm_ + '.bin', ambil(k), hh.tobytes() if hh.any() else b'', lb)
    if k in JP_: JP_[k].simpan(nm_ + '.glb')
for n_, o_ in TPT.items(): o_.J.simpan(f'{OUT}tempat/{n_}.glb'); bungkus(f'{OUT}tempat/{n_}.bin', dict(atas=o_.ATAS, dinding3=o_.DND3, langit=o_.LANGIT, ruang=o_.RUANG, orang=o_.ORANG, esk=o_.ESK, gerak=o_.GERAK))
gedung.TANDA.simpan(ASET + '/tekstur/tanda.jpg')
wl = lambda g: [[round(float(v), 1) for v in (x, -y)] for x, y in xy(g.simplify(1.))]
json.dump(dict(pusat=[round(float(C[0]), 2), round(float(-C[1]), 2)], radius=RD, wilayah=[[wl(KOR), LK], [wl(KORS), LK - 5], [wl(KORE), LK - 5], [wl(KORK), 48]], lingkar=[[1066, 616, 62], [1160, 646, 62]] + [[x, -y, r] for x, y, r in LINGKAR], masjid=MSJ, tulisan=TLS, jpo=JPO, ukuran=UP, petak=[list(k) for k in sorted(set(PT) | set(JP_))], berjaring=[list(k) for k in sorted(JP_)],
    tempat={n: dict(p=[round(float(c[0]), 2), round(float(-c[1]), 2)], a=a, w=w, d=d, muat=r, titik=TPT[n].TITIK) for n, (c, a, w, d, r) in tempat.LAHAN.items()}, peta=[[k[0], -k[3], k[2] - k[0], k[3] - k[1]] for k in PETA_KOTAK], parkir=parkir, layar=tempat.merak.LAYAR, rel=rel.semua(REL, LHN), gerobak=[[round(float(v), 1) for v in (q[0], q[2])] for q in letak.get('gerobak', [])], landai=ANY.landai(), gerak=GERAK, rute=RUTE, jalan_kaki=JP, bangku=letak['bangku'], lampu=[[round(float(v), 2) for v in (l[0], l[2], -l[1], *l[3:])] for l in LAMPU], pos=[round(float(POSC[0]), 2), round(float(-POSC[1]), 2)] if POSC is not None else None), open(OUT + 'dunia.json', 'w'), separators=(',', ':'))
import gps; gps.ke_berkas(GANG, ASPAL_U)   # penunjuk jalan misi
print({k: len(v) for k, v in letak.items()}, 'petak', len(PT), 'parkir', len(parkir), 'rute', len(RUTE), 'jalan kaki', len(JP), 'lampu', len(LAMPU), 'dinding', len(DND), round(time.time() - t0, 1), 's')
# peta mini: kota, jalan ke Merak, kawasan industri
from PIL import ImageDraw
def peta_mini(nama, x0, y0, x1, y1):
    sk = 1.0; W_, H_ = int((x1 - x0) * sk), int((y1 - y0) * sk); pm = Image.new('RGB', (W_, H_), (58, 74, 60)); dr = ImageDraw.Draw(pm); tp = lambda c: [((x - x0) * sk, H_ - (y - y0) * sk) for x, y in c]; kt = box(x0, y0, x1, y1)
    for g, w in ((LAUT, (52, 92, 118)), (PAV, (92, 92, 90)), (bl, (96, 84, 74)), (KECIL, (150, 154, 160)), (TROT, (120, 122, 124)), (UTAMA, (214, 218, 224)), (MED, (88, 130, 84)), (PLZ, (196, 182, 150)), (PULAU, (240, 170, 50)), (SB, (112, 106, 100)), (SL.difference(LAUT), (146, 122, 96))):
        for p in G(shapely.clip_by_rect(g, x0, y0, x1, y1)):
            if p.geom_type != 'Polygon' or p.area < 6: continue
            if not p.interiors or g is SB: dr.polygon(tp(xy(p.exterior)), fill=w); continue
            for t in shapely.constrained_delaunay_triangles(p).geoms: dr.polygon(tp(xy(t)), fill=w)
    for n_ in TPT:
        if kt.intersects(LHN[n_]): dr.polygon(tp(xy(LHN[n_])), outline=(240, 214, 150))
    pm.save(OUT + nama, quality=88); print(nama, pm.size)
[peta_mini(f'peta{i}.jpg' if i else 'peta.jpg', *k) for i, k in enumerate(PETA_KOTAK)]
print('selesai', round(time.time() - t0, 1), 's')
