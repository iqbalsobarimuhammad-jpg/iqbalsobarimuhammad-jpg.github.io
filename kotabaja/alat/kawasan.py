"""Kawasan industri: lahan pabrik yang bisa dimasuki (baja, fabrikasi, pembangkit listrik, pengemasan) dan daerah kawasannya. Semua nama perusahaan karangan."""
import numpy as np, shapely, susut
from shapely import Polygon, LineString, Point
from shapely.ops import unary_union
from gedung import *
from gedung import KERJA, ORANYE, KNG, PTH, MRH, BRU, BIRU, silinder
from pabrik2 import fabrikasi, kemasan, pembangkit
from pabrik import baja, pipa, garis, aula, rel_derek, gulung, rol
DAERAH = susut.bentuk(Polygon([(-1610, 2150), (-1250, 1500), (-700, 900), (-420, 440), (-900, 300), (-1700, 420), (-2400, 330), (-3000, 130), (-3700, 60), (-4200, 45), (-5300, 265), (-6900, 60), (-6900, 2750), (-1900, 2750)]))
LAHAN = {'baja': [(-2190., 1682.), 180., 200, 220, 420], 'fabrikasi': [(-3194., 1590.), 90., 124, 112, 330], 'kemasan': [(-3034., 1690.), -90., 124, 112, 330], 'pembangkit': [(-3812., 140.), 90., 150, 150, 380]}
GERBANG = {'baja': (-30., 13.), 'fabrikasi': (-38., 11.), 'kemasan': (38., 11.), 'pembangkit': (-48., 11.)}
LINGKAR = [(-2190., 1682., 160.), (-3194., 1590., 100.), (-3034., 1690., 100.), (-3812., 140., 118.)]
LAHAN = {n: [susut.titik(*c), *r] for n, (c, *r) in LAHAN.items()}; LINGKAR = [(*susut.titik(x, y), r) for x, y, r in LINGKAR]
BANGUN = {'baja': baja, 'fabrikasi': fabrikasi, 'kemasan': kemasan, 'pembangkit': pembangkit}

# -------------------------------------------------------------------- isi kawasan di luar lahan: pabrik karangan, pagar, papan nama, tangki, cerobong
NAMA = ['PT PIPA LINTANG RAYA', 'PT GAS KENCANA SELAT', 'PT KAWAT TIGA NAGA', 'PT SEMEN KARANG TIRTA', 'PT TIMAH PELAT ARUNIKA', 'PT GUDANG JANGKAR BIRU', 'PT KABEL SURYA LAUTAN', 'PT KIMIA LEMBAYUNG', 'PT PROFIL RANGKA JAYA', 'PT CAT PELANGI PESISIR', 'PT AIR BERSIH KAWASAN', 'PT BAUT MUR SAMUDERA', 'PT LOGISTIK CAMAR PUTIH', 'PT TABUNG BAJA GIRI', 'PT KACA BENING SELAT', 'PT PUPUK DAUN EMAS', 'PT PALET KAYU MERANTI', 'PT RODA GILING UTAMA', 'PT TEKNIK LISTRIK FAJAR', 'PT GARAM MURNI PANTURA']
WARNA = [BIRU, (.62, .12, .06), (.08, .34, .20), (.90, .90, .88), (.86, .44, .05), (.12, .14, .17), (.05, .38, .46)]
HB = [(.70, .72, .74), (.82, .82, .80), (.52, .58, .62), (.76, .70, .56)]
def tambah_hall(E, KM, halang, n, R):
    """hall karangan di tanah kosong kawasan, sejajar jalan; -> poligon"""
    L = []; P = shapely.prepared.prep(halang) if hasattr(shapely, 'prepared') else halang
    for _ in range(6000):
        if len(L) >= n: break
        d = R.uniform(30, E.length - 30); p = np.array(E.interpolate(d).coords[0]); q = np.array(E.interpolate(d + 2).coords[0]); t = (q - p) / np.hypot(*(q - p)); o = np.array([-t[1], t[0]]) * (1 if R.random() < .5 else -1); w, h = R.uniform(46, 96), R.uniform(30, 58); c = p + o * (34 + 100 * R.random() ** 1.7 + h / 2)
        g = Polygon([c + t * a + o * b for a, b in ((-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2))]); g = shapely.orient_polygons(g)
        if not KM.contains(g) or halang.intersects(g) or any(g.distance(z) < 14 for z in L): continue
        L.append(g)
    return L
def tangki(g, R):
    n = R.integers(2, 5); C = HB[R.integers(2)]
    for i in range(4):
        if i >= n: continue
        x, y = (-7.5, 7.5)[i % 2], (-7.5, 7.5)[i // 2]; h = R.uniform(7, 11); silinder(g, x, y, 0, h, 5.4, C, 16, padat=True); silinder(g, x, y, h, h + 1., 5.4, np.array(C) * .92, 16, .4); silinder(g, x, y, h * .72, h * .72 + .5, 5.46, (.10, .28, .52), 16, tutup=False)
    [g.kotak('polos', *z, 0, .9, (.60, .60, .58), .5, padat=True) for z in ((-15, -15, 15, -14.6), (-15, 14.6, 15, 15), (-15, -15, -14.6, 15), (14.6, -15, 15, 15))]
    pipa(g, [(-13, -10, 1.), (13, -10, 1.)], .22, (.75, .60, .10), 6); pipa(g, [(-13, -10.7, 1.), (13, -10.7, 1.)], .22, (.20, .45, .30), 6)
def cerobong(g, R):
    t = R.uniform(30, 48)
    for k in range(6): z0, z1 = t * k / 6, t * (k + 1) / 6; r = lambda z: 1.9 - z / t * .8; silinder(g, 0, 0, z0, z1, r(z0), (.86, .84, .80) if k % 2 else ((.70, .12, .08) if k > 2 else (.58, .56, .54)), 12, r(z1), k == 5, k == 0)
    g.kotak('polos', -7, -3, -2.4, 3, 0, 6.5, (.46, .48, .50), .5, padat=True); pipa(g, [(-3, 0, 5), (0, 0, 7)], .8, (.42, .40, .38), 8); g.kotak('d_nyala', -.25, -.25, .25, .25, t, t + .5, (1, .10, .06)); g.gerak('asap', (0, 0, t), (0, 0, t), w=2.)
def silo(g, R):
    C = HB[R.integers(4)]
    for i in range(3): x = -7 + i * 7; silinder(g, x, 0, 4, 17, 3.1, C, 14, tutup=False); silinder(g, x, 0, 17, 19, 3.1, np.array(C) * .95, 14, .5); silinder(g, x, 0, 1.6, 4, .5, np.array(C) * .8, 14, 3.1, False); [pipa(g, [(x + a * 2.4, b * 2.4, 0), (x + a * 2.4, b * 2.4, 5)], .16, (.35, .37, .40), 5) for a in (-1, 1) for b in (-1, 1)]
    g.tabrak([(-10, -3), (10, -3), (10, 3), (-10, 3)], 0, 6); g.kotak('polos', -10.6, -1, 10.6, 1, 19, 20.6, (.44, .48, .52), .5, bawah=True); g.kotak('polos', 10.6, -1.3, 13, 1.3, 0, 21.4, (.38, .42, .46), .5, padat=True)
def peti(g, R):
    W = [(.62, .16, .10), (.10, .28, .50), (.10, .38, .26), (.80, .48, .08), (.56, .58, .60)]
    for i in range(3):
        for j in range(2):
            for k in range(R.integers(1, 4)): g.kotak('seng', -10 + i * 7, -4 + j * 3.2, -3.9 + i * 7, -1.5 + j * 3.2, k * 2.6, k * 2.6 + 2.55, W[R.integers(5)], .5)
    g.tabrak([(-10, -4), (10.2, -4), (10.2, 1.8), (-10, 1.8)], 0, 5)
def rak_pipa(g, R):
    for x in np.arange(-24, 25, 8.): [g.kotak('polos', x - .15, y - .15, x + .15, y + .15, 0, 5.4, (.34, .36, .40), .5, atas=False, padat=True) for y in (-1.8, 1.8)]; g.kotak('polos', x - .15, -2.2, x + .15, 2.2, 5.0, 5.3, (.34, .36, .40), .5, bawah=True)
    for i, c in enumerate(((.62, .60, .20), (.60, .62, .64), (.20, .45, .30), (.60, .22, .14))): pipa(g, [(-26, -1.5 + i, 5.6), (26, -1.5 + i, 5.6)], .24, c, 6)
def stok(g, R):
    for i in range(3):
        for k in range(R.integers(2, 5)): [pipa(g, [(-6, -5 + i * 4.4 + a * .75 + k % 2 * .37, .5 + k * .62), (6, -5 + i * 4.4 + a * .75 + k % 2 * .37, .5 + k * .62)], .34, (.42, .28, .22) if i != 1 else (.40, .43, .46), 6) for a in range(4 - k % 2)]
        g.tabrak([(-6, -5.6 + i * 4.4), (6, -5.6 + i * 4.4), (6, -2.2 + i * 4.4), (-6, -2.2 + i * 4.4)], 0, 2.6)
def parkir_truk(g, R): [g.kendara(-9 + i * 5.4, 0, 90, j) for i, j in enumerate((['tronton', 'truk', 'tronton', 'pikap'], ['truk', 'truk', 'tronton', 'forklift'], ['bus', 'bus', 'mpv', 'truk'])[R.integers(3)])]
BENDA = [(tangki, 32, 32, 9), (cerobong, 18, 9, 7), (silo, 28, 10, 7), (peti, 24, 10, 14), (rak_pipa, 54, 7, 9), (stok, 16, 16, 12), (parkir_truk, 28, 18, 14)]
def rencana(E, KM, halang, R):
    """tempat benda besar di sela pabrik -> [(fungsi, tengah, sudut, poligon)]"""
    O = []; A = []
    for f, w, h, n in BENDA:
        k = 0
        for _ in range(900):
            if k >= n: break
            d = R.uniform(20, E.length - 20); p = np.array(E.interpolate(d).coords[0]); q = np.array(E.interpolate(d + 2).coords[0]); t = (q - p) / np.hypot(*(q - p)); o = np.array([-t[1], t[0]]) * (1 if R.random() < .5 else -1); c = p + o * (25 + 150 * R.random() ** 1.6 + h / 2); g = Polygon([c + t * a + o * b for a, b in ((-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2))])
            if not KM.contains(g) or halang.intersects(g) or any(g.distance(z) < 5 for z in A): continue
            O.append((f, c, float(np.degrees(np.arctan2(t[1], t[0]))), g)); A.append(g); k += 1
    return O
def _mulai(c, a): g = Gd('hias', c, a); g.sim = f'luar_{int(np.floor(c[0] / 120))}_{int(np.floor(c[1] / 120))}'; return g
def papan_arah(line, d, teks, bg=(.02, .30, .16), w=6.4, kiri=5.6):
    p, q = np.array(line.interpolate(d).coords[0]), np.array(line.interpolate(d + 1).coords[0]); t = q - p; g = _mulai(p, np.degrees(np.arctan2(t[1], t[0])))   # +x searah jalan, +y kiri
    [pipa(g, [(0, kiri + a, 0), (0, kiri + a, 7.8)], .13, (.5, .52, .54), 6) for a in (0, .5)]; [pipa(g, [(0, kiri + .5, z), (0, kiri - w - .2, z)], .08, (.5, .52, .54), 5) for z in (5.9, 7.5)]; g.tabrak([(-.2, kiri - .2), (.2, kiri - .2), (.2, kiri + .7), (-.2, kiri + .7)], 0, 4)
    g.kotak('polos', .06, kiri - w - .1, .12, kiri - .1, 5.5, 7.9, (.6, .62, .64), .5); g.tanda(teks, (-.14, kiri - .15), (-.14, kiri - w - .05), 5.55, 7.85, bg, (1, 1, 1), .06, 96); return g
def gapura(line, d, a, b, teks, balik):
    p, q = np.array(line.interpolate(d).coords[0]), np.array(line.interpolate(d + 1).coords[0]); t = q - p; g = _mulai(p, np.degrees(np.arctan2(t[1], t[0])) - 90)   # x melintang (kanan), muka menghadap yang datang
    for x in (a, b): g.kotak('polos', x - 1.2, -1.2, x + 1.2, 1.2, 0, 11, (.84, .85, .85), .5, padat=True); g.kotak('polos', x - 1.3, -1.3, x + 1.3, 1.3, 0, 1.2, (.42, .43, .45), .5); g.kotak('polos', x - .5, -1.32, x + .5, 1.32, 2, 10.4, BIRU, .5); g.kotak('d_nyala', x - .5, -.5, x + .5, .5, 11, 11.5, (1, .86, .60))
    g.kotak('polos', a, -.8, b, .8, 7., 9.8, (.16, .30, .46), .5, bawah=True); g.kotak('polos', a, -1., b, 1., 9.8, 10.2, (.90, .60, .08), .5, bawah=True); m, w = (a + b) / 2, min(26, b - a - 4) / 2; g.tanda(teks, (m - w, -.82), (m + w, -.82), 7.2, 9.6, (.05, .15, .30), (1, 1, 1), .06, 128); g.tanda(balik, (m + w, .82), (m - w, .82), 7.2, 9.6, (.05, .15, .30), (1, 1, 1), .06, 128)
    [g.lampu(x, 0, 6.5, (1, .9, .7), 9., 1.6) for x in (a, m, b)]; return g
def palang(line, d, sisi):
    p, q = np.array(line.interpolate(d).coords[0]), np.array(line.interpolate(d + 1).coords[0]); t = q - p; g = _mulai(p, np.degrees(np.arctan2(t[1], t[0])))
    y = sisi; g.kotak('polos', -.3, y - .3, .3, y + .3, 0, 1.3, (.92, .66, .06), .5, padat=True); [pipa(g, [(0, y - (z * .18), 1.1 + z), (0, y - (z + 1.1) * .18, 2.2 + z)], .07, (.80, .10, .07) if i % 2 else (.92, .92, .90), 5) for i, z in enumerate(np.arange(0, 6.6, 1.1))]
    pipa(g, [(-.6, y + .6, 0), (-.6, y + .6, 3.6)], .07, (.86, .86, .84), 5); [pipa(g, [(-.68, y + .6 - .8 * s, 3.2 - .35), (-.68, y + .6 + .8 * s, 3.2 + .35)], .08, (.92, .92, .90), 4) for s in (1, -1)]; g.tanda('AWAS KERETA', (-.70, y + 1.3), (-.70, y - .1), 2.1, 2.55, (.92, .66, .06), (.06, .06, .06), .03, 48); return g
def pagar_kawasan(E, LJ, halang, R, NAMA=NAMA):
    """pagar, papan nama perusahaan, pos jaga di kiri-kanan jalan kawasan; terputus di jalan masuk dan di depan lahan"""
    O = []; no = 0
    for sisi in (1, -1):
        for g0 in getattr(E.offset_curve(sisi * LJ), 'geoms', [E.offset_curve(sisi * LJ)]):
            P = [np.array(g0.interpolate(d).coords[0]) for d in np.arange(0, g0.length, 3.)]; baik = [not halang.intersects(LineString([a, b])) and np.hypot(*(b - a)) < 4 for a, b in zip(P[:-1], P[1:])]; i = 0
            while i < len(baik):
                if not baik[i]: i += 1; continue
                j = i
                while j < len(baik) and baik[j] and j - i < 50: j += 1
                if j - i >= 6:
                    W = WARNA[no % 7]; besi = (.24, .27, .30)
                    for k in range(i, j):
                        a, b = P[k], P[k + 1]; t = b - a; L = np.hypot(*t); g = _mulai(a, np.degrees(np.arctan2(t[1], t[0]))); g.kotak('polos', 0, -.12, L, .12, 0, .8, (.70, .69, .66), .5); [pipa(g, [(0, 0, z), (L, 0, z)], .035, besi, 4) for z in (1.15, 1.6, 2.05)]; g.kotak('polos', -.09, -.09, .09, .09, .8, 2.2, besi, .5); g.tabrak([(0, 0), (L, 0)], 0, 2.4, False); O.append(g)
                    if j - i >= 11:   # papan nama di tengah ruas, menghadap jalan
                        m = P[(i + j) // 2]; c = np.array(E.interpolate(E.project(Point(m))).coords[0]); v = (c - m) / np.hypot(*(c - m)); g = _mulai(m + v * 1.5, np.degrees(np.arctan2(v[1], v[0])) + 90); putih = W[0] > .85; g.kotak('polos', -4.6, -.3, 4.6, .3, 0, .7, (.46, .47, .49), .5, padat=True); g.tanda(NAMA[no % len(NAMA)], (-4.4, -.16), (4.4, -.16), .7, 2.3, W, (.08, .16, .34) if putih else (1, 1, 1), .2, 72, dua=True); g.lampu(0, -2, 2., (1, .92, .8), 5., .9); O.append(g); no += 1
                    if j < len(baik) and j - i < 50:   # pos jaga di dekat jalan masuk
                        a, b = P[j - 3], P[j - 2]; m = (a + b) / 2; c = np.array(E.interpolate(E.project(Point(m))).coords[0]); v = (c - m) / np.hypot(*(c - m)); g = _mulai(m - v * 2.6, np.degrees(np.arctan2(v[1], v[0])) + 90); q = Polygon([g.lok(x, y) for x, y in ((-1.6, -1.6), (1.6, -1.6), (1.6, 1.6), (-1.6, 1.6))])
                        if not halang.intersects(q): g.kotak('polos', -1.5, -1.5, 1.5, 1.5, 0, 1., (.86, .86, .84), .5, padat=True); [g.kotak('polos', x - .08, y - .08, x + .08, y + .08, 1., 2.5, (.3, .33, .36), .5) for x in (-1.4, 1.4) for y in (-1.4, 1.4)]; g.kotak('kaca_gedung', -1.3, -1.3, 1.3, 1.3, 1., 2.4, (.5, .6, .65)); g.kotak('polos', -1.9, -1.9, 1.9, 1.9, 2.5, 2.75, W, .5, bawah=True); g.lampu(0, -1, 2.4, (1, .92, .75), 5., 1.2); O.append(g)
                i = max(j, i + 1)
    return O
