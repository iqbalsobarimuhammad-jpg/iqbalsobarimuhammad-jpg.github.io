"""Merak: terminal bus, Sosoro Mall (terminal eksekutif), dermaga dan kapal feri. Denah dalamnya karangan; bentuk luarnya mengikuti denah bangunan di data peta terbuka."""
import numpy as np, shapely
from gedung import *
from gedung import KERJA, ORANYE, KNG, PTH, MRH, BRU, BIRU, silinder
from pabrik import pipa, garis
H0, FH = .25, 5.4; H1 = H0 + FH; T0, T1 = H1 - .45, H1 + 4.75; PT = (.90, .90, .88); BA = [(.75, .74, .70), (.10, .12, .16), (.52, .10, .09), (.14, .26, .44), (.30, .36, .20), (.72, .52, .16), (.55, .28, .36), (.20, .40, .38), (.86, .84, .80)]; CL = [(.07, .09, .15), (.05, .05, .06), (.28, .24, .18)]
P_ = lambda g, n: g.J.d.get(n)
def poli(g, mat, P, h, k=1., C=PUTIH, bawah=False):
    g.J.poli(g.sim, mat, shapely.Polygon([g.lok(*p) for p in P]), h, k, (*C, 1))
    if bawah: Q = g.J.d[(g.sim, mat)]; Q[1][-1] = -Q[1][-1]; Q[4][-1] = Q[4][-1][:, ::-1]
def segi3(g, mat, A, C, k=.5, naik=True):
    P = [[*g.lok(a[0], a[1]), a[2]] for a in A]; N = np.cross(np.subtract(P[1], P[0]), np.subtract(P[2], P[0])); s = 1 if (N[2] > 0) == naik else -1
    if s < 0: P = P[::-1]; A = A[::-1]
    g.J.quad(g.sim, mat, [*P, P[2]], [(a[0] * k, -a[1] * k) for a in (*A, A[2])], (*C, 1), N=list(N * s))
def koper(g, x, y, h, C, a=0):
    with g.geser(x, y, a): g.kotak('d_polos', -.2, -.13, .2, .13, h + .05, h + .62, C); g.kotak('d_polos', -.12, -.02, .12, .02, h + .62, h + .90, (.2, .2, .22), atas=False); g.bayang(-.2, -.13, .2, .13, h, .1)
def bangku(g, x0, x1, y, h, a, C=(.16, .32, .52), isi=.4):
    """sederet kursi tunggu besi; a = arah hadap (90 / -90); sebagian diduduki"""
    s = 1 if a > 0 else -1; n = max(1, round((x1 - x0) / .58)); w = (x1 - x0) / n; g.bayang(x0, y - .25, x1, y + .25, h, .15); g.kotak('d_polos', x0, y - .03, x1, y + .03, h + .32, h + .38, (.55, .57, .60), atas=False); g.tabrak([(x0, y - .28), (x1, y - .28), (x1, y + .28), (x0, y + .28)], h - .1, h + 1.)
    for x in np.arange(x0 + .4, x1, 2.4): g.kotak('d_polos', x - .03, y - .2, x + .03, y + .2, h, h + .36, (.5, .52, .55), atas=False)
    for i in range(n): x = x0 + (i + .5) * w; g.kotak('d_polos', x - .25, y - .23, x + .25, y + .23, h + .40, h + .45, C, bawah=True); g.kotak('d_polos', x - .25, y - s * .25 - .02, x + .25, y - s * .25 + .02, h + .52, h + .92, C)
    for i in range(n):
        if g.R.random() < isi: duduk(g, x0 + (i + .5) * w, y + s * .04, h, a)
def duduk(g, x, y, h, a): j = ['pria1', 'pria2', 'wanita1', 'wanita2', 'bapak'][g.R.integers(5)]; g.orang(x, y, h, a, j, 'Sitting_Idle' if g.R.random() < .65 else 'Sitting_Talking', BA[g.R.integers(len(BA))], CL[g.R.integers(3)])
def berdiri(g, L, h):
    for x, y, a, gy in L: g.orang(x, y, h, a, ['pria1', 'pria2', 'wanita1', 'wanita2', 'bapak'][g.R.integers(5)], gy, BA[g.R.integers(len(BA))], CL[g.R.integers(3)])
def gerai(g, x, y, h, w, nama, C, T=2.9):
    """gerai makanan, muka di y menghadap +y, punggung di y-3"""
    C = np.array(C, float); fg = (.1, .1, .1) if C.sum() > 2 else (1, 1, 1); g.kotak('d_kayu', x + .1, y - .6, x + w - .1, y, h, h + 1.05, C * .8 + .12, padat=True, Ca=(.88, .87, .84)); g.kotak('d_polos', x + .1, y - 3., x + w - .1, y - 2.9, h, h + T, (.90, .87, .80)); g.kotak('d_polos', x, y - 3., x + .1, y - .3, h, h + T, (.86, .84, .80)); g.kotak('d_polos', x + w - .1, y - 3., x + w, y - .3, h, h + T, (.86, .84, .80)); g.kotak('d_polos', x, y - .5, x + w, y + .1, h + T - .75, h + T, C, bawah=True); g.tanda(nama, (x + w - .15, y + .1), (x + .15, y + .1), h + T - .68, h + T - .08, C, fg, .02, 48)
    g.tabrak([(x, y - .3), (x, y - 3.), (x + w, y - 3.), (x + w, y - .3)], h - .1, h + T, False); n = max(2, int(w / 1.3)); [g.tegak('d_nyala', (x + (i + .92) * w / n, y - 2.88), (x + (i + .12) * w / n, y - 2.88), h + 1.35, h + 2.05, [(.85, .50, .16), (.70, .24, .10), (.40, .58, .20), (.80, .66, .30)][(i + int(x)) % 4]) for i in range(n)]; [silinder(g, x + .6 + i * .5, y - .3, h + 1.05, h + 1.05 + .16 + .1 * (i % 2), .14, [(.8, .8, .8), (.75, .25, .1), (.9, .7, .3)][i % 3], 8) for i in range(int((w - 1) / .5))]
    g.orang(x + w * .5, y - 1.3, h, 90, ['wanita1', 'pria2', 'wanita2', 'pria1'][g.R.integers(4)], 'Diam', C, (.06, .06, .08))
def makan(g, X, Y, h, C=(.70, .50, .30)):
    for x in X:
        for y in Y:
            g.meja(x, y, 1.1, .8, h, .74, C); [g.kursi(x + i * .3, y + s * .68, h, -90 * s, [(.85, .40, .08), (.16, .46, .30), (.14, .30, .50)][int(x + y) % 3]) for s in (-1, 1) for i in (-1, 1)]
            if g.R.random() < .5: [duduk(g, x + i * .3, y + s * .64, h, -90 * s) for s, i in ((-1, -1), (1, 1), (1, -1))[:g.R.integers(1, 4)]]
def eskalator_ganda(g, x, y, h0, h1):
    """naik ke +x di y-1.5, turun di y+1.5; lubang x-6.2..x+6.2, y-3..y+3"""
    with g.geser(x, y, -90): g.eskalator(1.5, -6.2, 6.2, h0, h1); g.eskalator(-1.5, 6.2, -6.2, h0, h1, True)
    for a, b in (((x - 6.2, y - 3), (x + 6.2, y - 3)), ((x - 6.2, y + 3), (x + 6.2, y + 3)), ((x + 6.2, y - 3), (x + 6.2, y - 2.28)), ((x + 6.2, y - .72), (x + 6.2, y + 3)), ((x - 6.2, y - 3), (x - 6.2, y + .72)), ((x - 6.2, y + 2.28), (x - 6.2, y + 3))): g.rel_kaca(a, b, h1)
def lubang(g, x0, y0, x1, y1, h): [g.rel_kaca(a, b, h) for a, b in (((x0, y0), (x1, y0)), ((x1, y0), (x1, y1)), ((x1, y1), (x0, y1)), ((x0, y1), (x0, y0)))]; [g.tegak('d_polos', a, b, h - .45, h, (.90, .90, .88)) for a, b in (((x0, y1), (x1, y1)), ((x1, y0), (x0, y0)), ((x0, y0), (x0, y1)), ((x1, y1), (x1, y0)))]
def lantai_berlubang(g, x0, y0, x1, y1, L, h, C, tk):
    """lantai atas dengan lubang-lubang L (x0, y0, x1, y1; y-nya sama semua), berikut plafon di bawahnya"""
    ya, yb = L[0][1], L[0][3]; Q = [(x0, y0, x1, ya), (x0, yb, x1, y1)]; x = x0
    for a, _, b, _ in sorted(L): Q.append((x, ya, a, yb)); x = b
    for q in (*Q, (x, ya, x1, yb)): g.lantai(*q, h, 'd_ubin', C, ('d_plafon', PT), tk)
def kaca_dinding(g, p, q, h0, h1, n, k0=.2):
    """dinding kaca berangka; muka kanan p->q di luar"""
    p, q = np.array(p, float), np.array(q, float); L = np.hypot(*(q - p)); g.q('kaca_ruang', [(*p, h0), (*q, h0), (*q, h1), (*p, h1)]); d = (q - p) / L; o = np.array([d[1], -d[0]]) * .09
    for i in range(n + 1): c = p + (q - p) * i / n; g.kotak('polos', *(c - .07), *(c + .07), h0, h1, (.86, .87, .88), .5, atas=False)
    for z in (h0, h0 + (h1 - h0) * .5, h1 - .12): [g.tegak('polos', tuple(a + s * o * .8), tuple(b + s * o * .8), z, z + .12, (.84, .85, .86), .5) for s, a, b in ((1, p, q), (-1, q, p))]
# -------------------------------------------------------------------- jembatan orang
def lorong(g, A, B, w, tiang=(), atap=True, warna=(.12, .36, .62), masuk=(0, 0)):
    """jembatan penyeberangan beratap dari A ke B (x, y, h)"""
    L = np.hypot(B[0] - A[0], B[1] - A[1]); a = np.degrees(np.arctan2(B[1] - A[1], B[0] - A[0])) - 90; w /= 2; n = max(2, round(L / 4)); z = lambda y: A[2] + (B[2] - A[2]) * y / L
    with g.geser(A[0], A[1], a):
        for i in range(n):
            y0, y1 = L * i / n, L * (i + 1) / n; h, k = z(y0), z(y1)
            with g.di('dalam_j'): g.q('d_ubin2', [(-w, y0, h), (w, y0, h), (w, y1, k), (-w, y1, k)], [(0, y0), (2 * w, y0), (2 * w, y1), (0, y1)], (.80, .80, .78))
            with g.di('luar'):
                g.q('polos', [(w, y0, h - .5), (-w, y0, h - .5), (-w, y1, k - .5), (w, y1, k - .5)], C=(.55, .56, .58))
                for s in (-1, 1):
                    x = s * w; Q = lambda b, t, dx=0: [(x + dx, y0, h + b), (x + dx, y1, k + b), (x + dx, y1, k + t), (x + dx, y0, h + t)]; o = s * .06
                    for b, t, m, c in ((-.5, .12, 'polos', warna), (1.0, 1.08, 'polos', (.85, .86, .87)), (2.7, 3.0, 'polos', warna)): q = Q(b, t, o); g.q(m, q if s > 0 else q[::-1], C=c); q = Q(b, t, -o); g.q('d_polos' if m == 'polos' else m, q[::-1] if s > 0 else q, C=np.array(c) * .9)
                    g.q('kaca_ruang', Q(.12, 2.7)); g.kotak('polos', x - .07, y0 - .07, x + .07, y0 + .07, h - .4, h + 3., (.88, .89, .90), .5, atas=False)
                if atap:
                    e = [(-w - .3, 3.0), (-w * .5, 3.55), (0, 3.7), (w * .5, 3.55), (w + .3, 3.0)]
                    for (xa, ha), (xb, hb) in zip(e[:-1], e[1:]): q = [(xa, y0, h + ha), (xb, y0, h + hb), (xb, y1, k + hb), (xa, y1, k + ha)]; g.q('polos', q, C=(.84, .88, .92)); g.q('d_polos', [(p[0], p[1], p[2] - .06) for p in q[::-1]], C=(.88, .90, .92))
            if i % 3 == 1:
                with g.di('dalam_j'): g.lampu_plafon(0, (y0 + y1) / 2, (h + k) / 2 + 3.5, .3, 1.4)
        g.pijak(-w, 0, w, L, A[2], B[2]); [g.tabrak([(s * w, masuk[0]), (s * w, L - masuk[1])], min(A[2], B[2]) - .4, max(A[2], B[2]) + 3.2, False) for s in (-1, 1)]
        q = [g.lok(*p) * [1, -1] for p in ((-w, 0), (w, 0), (w, L), (-w, L))]; g.LANGIT.append([r2(v) for p in q for v in p] + [r2(max(A[2], B[2]) + 3.2)])
        with g.di('luar'): [(g.kotak('polos', -.45, y - .45, .45, y + .45, h_, z(y) - .5, (.80, .80, .78), .5, padat=h_ > -1), g.kotak('polos', -w, y - .35, w, y + .35, z(y) - 1., z(y) - .5, (.78, .78, .76), .5, bawah=True)) for y, h_ in tiang]
r2 = lambda v: round(float(v), 2)
# -------------------------------------------------------------------- terminal bus
PO = [('PO SINAR SELAT', 'JAKARTA', (.78, .10, .08)), ('PO LINTAS BAJA', 'SERANG', (.06, .30, .62)), ('PO CAHAYA BANTEN', 'BANDUNG', (.06, .44, .24)), ('PO DUA PULAU', 'BOGOR', (.90, .52, .06)), ('PO BAHARI JAYA', 'LEBAK', (.40, .12, .46)), ('PO GUNUNG KRAKAL', 'YOGYA', (.10, .12, .16))]
def terminal(g):
    from tempat import petak
    X, Y0, Y1 = 45., -4., 24.; BT, BB = (.90, .90, .88), (.10, .36, .62)
    with g.di('luar'):
        g.datar('aspal', -55.8, -39.8, 55.8, -10, .03); g.datar('aspal', -55.8, 27, 55.8, 39.8, .03); g.datar('paving', -55.8, -10, 55.8, 27, .028, (.88, .86, .84)); g.kotak('trotoar', -X - 4, -10, X + 4, Y0, 0, H0, (.90, .90, .88), .5); g.pijak(-X - 4, -10, X + 4, Y0, H0); g.pijak(-X - 4, -10.8, X + 4, -10, .03, H0)
        [g.q('polos', [(x, -27, .045), (x + .15, -27, .045), (x + 9.4, -11, .045), (x + 9.25, -11, .045)], C=(.95, .82, .20)) for x in np.arange(-42, 40, 8.)]; [g.datar('polos', x, -34.1, x + 3, -33.9, .045, (.9, .9, .88)) for x in np.arange(-52, 52, 7.)]
        # kanopi peron
        g.q('seng_atap', [(-X - 3, -14, 5.4), (X + 3, -14, 5.4), (X + 3, Y0 + .1, 4.6), (-X - 3, Y0 + .1, 4.6)], [(0, 5), (46, 5), (46, 0), (0, 0)], (.52, .70, .88)); g.q('polos', [(X + 3, -14, 5.3), (-X - 3, -14, 5.3), (-X - 3, Y0, 4.5), (X + 3, Y0, 4.5)], C=(.80, .82, .84)); g.kotak('polos', -X - 3, -14.1, X + 3, -13.9, 5.1, 5.6, BB, .5, bawah=True)
        [(g.kotak('polos', x - .2, -9.2, x + .2, -8.8, H0, 5.0, BT, .5, atas=False, padat=True), g.tanda(f'JALUR {i + 1}', (x + 1.5, -9.24), (x + 3.7, -9.24), 3.5, 4.1, BB, tebal=.05, u=32, dua=True)) for i, x in enumerate(np.arange(-40, 41, 10.))]
        # dinding luar
        D = [(a, a + 4, 0, 3., 'lubang') for a in (13, 33, 53, 73)]; g.dinding((-X, Y0), (X, Y0), 0, T0, [(a, b, 0, t + H0, j) for a, b, _, t, j in D] + [(a, a + 14, 1.2, 4.0, 'jendela') for a in (18, 38, 58)] + [(2, 11, 1.2, 4., 'jendela'), (79, 88, 1.2, 4., 'jendela')], ('polos', BT), ('d_polos', PT), .3, (.2, .34, .5))
        g.dinding((X, Y1), (-X, Y1), 0, T0, [(40, 44, 0, 3.2, 'lubang'), (74, 78, 0, 3.2, 'lubang')], ('polos', BT), ('d_polos', PT), .3, (.2, .34, .5)); g.dinding((-X, Y1), (-X, Y0), 0, T0, (), ('polos', BT), ('d_polos', PT), .3); g.dinding((X, Y0), (X, Y1), 0, T0, (), ('polos', BT), ('d_polos', PT), .3)
        g.dinding((-X, Y0), (X, Y0), T0, T1, [(a, a + 9, 1.35, 3.7, 'jendela') for a in np.arange(2.5, 86, 10.6)], ('polos', BT), ('d_polos', PT), .3, (.2, .34, .5)); g.dinding((X, Y1), (-X, Y1), T0, T1, [(2.4, 5.6, .45, 3.2, 'lubang')] + [(a, a + 9, 1.35, 3.7, 'jendela') for a in np.arange(13, 86, 11.)], ('polos', BT), ('d_polos', PT), .3, (.2, .34, .5)); g.dinding((-X, Y1), (-X, Y0), T0, T1, [(3, 25, 1.35, 3.7, 'jendela')], ('polos', BT), ('d_polos', PT), .3); g.dinding((X, Y0), (X, Y1), T0, T1, [(3, 25, 1.35, 3.7, 'jendela')], ('polos', BT), ('d_polos', PT), .3)
        for s in (Y0 - .22, Y1 + .22): p, q = ((-X, s), (X, s)) if s < 0 else ((X, s), (-X, s)); g.tegak('polos', p, q, T0 - .3, T0 + .5, BB, .5); g.tegak('polos', p, q, T1 - .4, T1 + .3, BB, .5)
        g.pelana(-X, Y0, X, Y1, T1 + .2, 4.2, 'seng_atap', (.44, .62, .84), 2.2, limas=True, dinding=BT); g.kotak('polos', -14, Y0 - 1.2, 14, Y0, T0 + 1.2, T1 + 2.6, BT, .5); g.tanda('TERMINAL TERPADU MERAK', (-13, Y0 - 1.25), (13, Y0 - 1.25), T1 - 2.2, T1 + .4, BB, tebal=.12, u=128); g.tanda('ANTAR KOTA ANTAR PROVINSI', (-13, Y0 - 1.25), (13, Y0 - 1.25), T1 - 3.3, T1 - 2.35, (.95, .95, .93), BB, .05, 48); g.tanda('TERMINAL TERPADU MERAK', (13, Y1 + .25), (-13, Y1 + .25), 6.4, 9.0, BB, tebal=.1, u=128)
        g.kotak('polos', -29.2, -39.4, -27.8, -38.6, 0, 9., BB, .5, padat=True); g.tanda('TERMINAL BUS', (-28.5 - 3.4, -39.), (-28.5 + 3.4, -39.), 6.4, 8.6, BB, tebal=.5, u=64, dua=True); g.kotak('polos', -48, -38.8, -47.4, -38.2, 0, 5.4, BT, .5, padat=True)
        for x0, x1 in ((-55.8, -48), (-27.4, 34), (50, 55.8)): g.kotak('polos', x0, -39.7, x1, -39.4, 0, .9, BT, .5, padat=True); [g.benda('perdu', x, -38.9, .03, x, .8) for x in np.arange(x0 + 1, x1, 2.4)]
        [g.benda('palem', x, -37.6, .03, x * 7, .85) for x in (-22, -10, 2, 14, 26)]; [g.benda('rindang_a', x, 38, .03, x * 3, .8) for x in (-50, -30, -10, 10)]
        for i, x in enumerate(np.arange(-34, 38, 8.)): g.kotak('polos', x + 6.4, -10.9, x + 8.2, -10.6, 0, .18, (.9, .75, .1), .5)
    for i, (x, j) in enumerate(((-36, 'bus'), (-28, 'bus'), (-20, 'bus'), (-4, 'bus'), (4, 'bus'), (20, 'bus'), (28, 'bus'))): g.kendara(x + 1.6, -18.2, 60, j)
    [g.kendara(x, 34, 0, j) for x, j in ((-44, 'angkot'), (-37, 'angkot'), (-30, 'angkot'), (-23, 'angkot'), (6, 'taksi'), (13, 'taksi'), (22, 'mpv'))]; [g.kendara(34 + i * 1.1, 29, 90, ['matic', 'bebek', 'matic', 'sport', 'listrik'][i % 5]) for i in range(12)]
    with g.di('dalam0'):
        g.lantai(-X, Y0, X, Y1, H0, 'd_ubin', (.88, .87, .84)); [g.pijak(a, Y1, b, Y1 + 1., H0, .03) for a, b in ((1, 5), (-33, -29))]
        [g.kotak('d_polos', x - .35, y - .35, x + .35, y + .35, H0, T0, (.86, .87, .88), atas=False, padat=True) for x in (-34, -22, -10, 10, 22) for y in (3, 13.5)]
        # loket bus di dinding belakang kiri
        for i, (n, tj, c) in enumerate(PO):
            x = -44.6 + i * 6.6 if i < 2 else -28.6 + (i - 2) * 6.6; w = 5.6; g.kotak('d_kayu', x, 20.2, x + w, 20.8, H0, H0 + 1.05, np.array(c) * .7 + .15, padat=True, Ca=(.9, .9, .88)); g.q('kaca_ruang', [(x, 20.5, H0 + 1.05), (x + w, 20.5, H0 + 1.05), (x + w, 20.5, 3.), (x, 20.5, 3.)]); g.kotak('d_polos', x, 20.1, x + w, 20.9, 3., 3.9, c, bawah=True); g.tanda(n, (x + .2, 20.1), (x + w - .2, 20.1), 3.05, 3.85, c, tebal=.02, u=48); g.tanda(tj, (x + 1.2, 20.1), (x + w - 1.2, 20.1), 3.95, 4.5, (.95, .95, .92), c, .02, 32); [g.kotak('d_polos', z - .06, 20.2, z + .06, 23.9, H0, 3., (.88, .88, .86)) for z in (x, x + w)]; g.tabrak([(x, 20.4), (x + w, 20.4), (x + w, 23.9), (x, 23.9)], H0 - .1, 3.6)
            g.orang(x + w * .5, 21.6, H0, -90, ['wanita1', 'pria1', 'wanita2', 'pria2', 'wanita1', 'bapak'][i], 'Diam', np.array(c) * .8 + .1, (.05, .06, .09))
        g.tanda('LOKET', (-28, 23.7), (-20, 23.7), 4.55, 5.1, BB, tebal=.03, u=32)
        # papan jadwal, kursi tunggu
        g.kotak('d_polos', -7, 13.3, 7, 13.7, 3.1, 5.0, (.10, .12, .15), bawah=True); g.tanda('KEBERANGKATAN BUS', (-6.8, 13.3), (6.8, 13.3), 4.45, 4.95, (.05, .06, .08), (1, .78, .2), .02, 32); [g.layar((-6.7 + k * 4.5, 13.28), (-2.5 + k * 4.5, 13.28), 3.2, 4.35, (.08, .22, .40)) for k in range(3)]
        [bangku(g, x, x + 8.4, y, H0, a, isi=.42) for x in (-33, -21.2) for y, a in ((1.0, -90), (5.5, 90), (6.3, -90), (10.6, 90))]; [bangku(g, 11.5, 20.5, y, H0, a, (.55, .22, .12), .5) for y, a in ((1.0, -90), (6., 90), (6.8, -90))]
        for i, (n, w_) in enumerate((('MART MERAK', (.86, .12, .08)), ('OLEH OLEH BANTEN', (.80, .46, .08)), ('APOTEK SEGAR', (.08, .50, .34)))):
            with g.geser(8.4 + i * 12.2, 14.0): g.sel = 'isi0_t'; petak(g, 'rak', 12., 9.8, H0, T0, n, w_, 0); g.sel = None
        for x, y in ((24.6, 1), (24.6, 3.5), (33, 9)): g.kotak('d_polos', x - .4, y - .4, x + .4, y + .4, H0, H0 + 1.9, [(.80, .10, .08), (.10, .34, .66), (.95, .95, .93)][int(y) % 3], padat=True); g.tegak('d_nyala', (x - .3, y - .41), (x + .3, y - .41), H0 + .9, H0 + 1.7, (.7, .85, .95))
        for i, (n, c) in enumerate((('BAKSO PAK MIN', (.76, .14, .08)), ('KOPI SELAT', (.30, .18, .10)))): pass
        [g.lampu_plafon(x, y, T0, 1.4, .3) for x in np.arange(-41, 45, 7.4) for y in (-1, 8, 17) if not (abs(x) < 9 and y == 8)]; [koper(g, x, y, H0, c, a) for x, y, c, a in ((-30, 2, (.75, .15, .12), 10), (-26, 9.6, (.12, .26, .5), 40), (-17, 1.9, (.1, .1, .12), 0), (15, 5.2, (.9, .6, .1), 20), (-3, -2, (.3, .5, .4), 60))]
        eskalator_ganda(g, 0, 8, H0, H1)
    berdiri(g, ((-12, 18.6, 90, 'Tunggu'), (-12.2, 17.4, 90, 'Hp'), (-19, 18.8, 90, 'Diam'), (-2.4, -1.6, 0, 'Telepon'), (4, 18, -90, 'Ngobrol'), (4.4, 17.1, 100, 'Ngobrol'), (30, 4, 180, 'Hp'), (38, 10, 90, 'Diam')), H0); berdiri(g, ((-30, -6, -90, 'Tunggu'), (-14, -7, -90, 'Hp'), (-13, -6.6, 200, 'Ngobrol'), (10, -7.4, -90, 'Diam'), (26, -6, -60, 'Telepon'), (36, -7, -90, 'Tunggu')), H0)
    g.orang(-24, -11.6, .03, 60, 'pria2', 'Pinggang', (.10, .20, .42), (.05, .06, .1)); g.orang(1, -11.6, .03, 200, 'bapak', 'Ngobrol', (.10, .20, .42), (.05, .06, .1))
    with g.di('dalam1'):
        lantai_berlubang(g, -X, Y0, X, Y1, [(-6.2, 5, 6.2, 11)], H1, (.84, .85, .86), .45); g.langit(-X, Y0, X, Y1, T1 - .05, 'd_plafon'); [g.lampu_plafon(x, y, T1 - .05, 1.4, .3) for x in np.arange(-41, 45, 7.4) for y in (-1, 8, 17)]
        [g.kotak('d_polos', x - .35, y - .35, x + .35, y + .35, H1, T1, (.86, .87, .88), atas=False, padat=True) for x in (-34, -22, -10, 10, 22, 34) for y in (3, 13.5)]
        for i, (n, c) in enumerate((('SATE BANDENG', (.62, .12, .08)), ('RABEG KHAS BANTEN', (.55, .30, .08)), ('BAKSO PAK MIN', (.80, .16, .08)), ('NASI SUM SUM', (.10, .40, .24)), ('KOPI SELAT', (.26, .16, .10)), ('ES DAWET', (.12, .48, .40)))): gerai(g, -43 + i * 6.6, Y0 + 3.4, H1, 6.2, n, c)
        makan(g, (-42, -38.4, -30.4, -26.6, -18.4, -14.6), (2.6, 6.6, 10.8), H1); [bangku(g, x, x + 9, y, H1, 90, isi=.35) for x in (-42, -30, -18) for y in (17, 20)]
        lw = ('d_polos', (.88, .90, .90))
        for i, (n, j) in enumerate((('MUSALA', 'musala'), ('POS KESEHATAN', 'uks'))):
            with g.geser(12 + i * 9, Y0 + .2): isi_ruang(g, j, 8.8, 7., H1, 4.5, 'sma'); g.ruangan(n.lower(), 4.4, 5.6, H1)
            a = 12 + i * 9; g.dinding((a + 8.8, 3.4), (a, 3.4), H1, T1, [(3.4, 5., 0, 2.3, 'lubang')], lw, lw); g.dinding((a, Y0), (a, 3.4), H1, T1, (), lw, lw); g.dinding((a + 8.8, 3.4), (a + 8.8, Y0), H1, T1, (), lw, lw); g.tanda(n, (a + 6.6, 3.5), (a + 2.2, 3.5), H1 + 2.5, H1 + 3.1, (.08, .40, .28), tebal=.03, u=32)
        g.tanda('KE SOSORO MALL', (44.4, Y1 - .2), (37.2, Y1 - .2), H1 + 3.3, H1 + 4.2, (.92, .46, .06), tebal=.04, u=48); [garis(g, 40.4, y, 41.6, y + .8, H1 + .008, (.95, .62, .10)) for y in np.arange(8, 22, 2.4)]
    berdiri(g, ((-4, 14.4, 0, 'Hp'), (28, 16, 180, 'Telepon'), (37, 18, 90, 'Tunggu'), (36.2, 17.6, 60, 'Ngobrol')), H1)
    lorong(g, (41, Y1, H1), JEMB, 4., [(y, 0) for y in (13, 30, 47, 64, 79)], warna=(.92, .50, .10), masuk=(0, .3))
    [g.lampu(x, y, 5., j=9.) for x in (-40, -20, 0, 20, 40) for y in (-7, 30)]; [g.lampu(x, -30, 7., (1, .85, .65), 20., 5.) for x in (-30, 0, 30)]
    with g.di('luar'): [(pipa(g, [(x, -31.4, 0), (x, -31.4, 7.6)], .11, (.5, .52, .54), 6), g.kotak('polos', x - .6, -31.6, x + .6, -31.2, 7.5, 7.7, (.9, .88, .8), .5), g.tabrak([(x - .15, -31.5), (x + .15, -31.5), (x + .15, -31.2), (x - .15, -31.2)], 0, 3)) for x in (-30, 0, 30)]
    g.titik('masuk', -38, -36, .03); g.titik('dalam', -30, 14.6, H0, 0); g.titik('atas', -34, 14, H1, -60); g.titik('jembatan', 41, 21, H1); g.ruangan('peron', 0, -7, H0); g.ruangan('ruang tunggu bus', -12, 16, H0); g.ruangan('makan terminal', -22, 14.5, H1); g.ruangan('atas timur', 41, 12, H1); g.ruangan('belakang terminal', 0, 30, .03)
# -------------------------------------------------------------------- Sosoro Mall
AP_ = (60., -32.); KI, KA = (0., 14.), (86., 14.)
kiri = lambda y: KI[0] + (AP_[0] - KI[0]) * (14 - y) / 46; kanan = lambda y: KA[0] + (AP_[0] - KA[0]) * (14 - y) / 46; atap_h = lambda y: 11.2 + (14 - y) / 46 * 4.6
def sosoro(g):
    from tempat import petak, WT, TOKO
    no = {}
    def nama(j): no[j] = no.get(j, 4) + 3; return TOKO[j][no[j] % len(TOKO[j])]
    BT, OR, BB = (.93, .93, .91), (.93, .46, .06), (.06, .30, .52); X = 90.; YA, YB = 14., 50.
    with g.di('luar'):
        g.datar('paving', -93.8, -51.8, 93.8, 51.8, .025, (.90, .88, .85)); g.datar('aspal', -92, -48, 93, -39, .035); g.datar('aspal', -92, -39, -4, 8, .035); g.datar('plaza', 30, -38, 84, -24, .04, (.86, .82, .76), .4); [g.datar('polos', x, -43.6, x + 3, -43.4, .05, (.9, .9, .88)) for x in np.arange(-88, 90, 7.)]
        for y in (-34, -14.5, 4): [g.datar('polos', x, y - 2.4, x + .12, y + 2.4, .05, (.92, .92, .9)) for x in np.arange(-86, -8, 2.8)]
        for y in (-24.4,): g.datar('rumput', -84, y - 1.4, -10, y + 1.4, .06); [g.benda('rindang_a' if int(x) % 2 else 'palem', x, y, .06, x * 9, .8) for x in np.arange(-80, -10, 11.)]
        [g.benda('palem', x, y, .04, x * 5, .95) for x, y in ((24, -33), (34, -36), (46, -37), (74, -36), (84, -30), (90, -20), (91, -8))]; [g.benda('perdu', x, 11.6, .03, x, .9) for x in np.arange(-86, -4, 3.)]; [g.benda('bangku', x, -26, .04, 90 if x > 50 else 60, 1) for x in (33, 80)]
        # badan gedung utama
        W = [(a, a + 13.4, 1.4, 4.3, 'jendela') for a in np.arange(3, 88, 14.6)]; g.dinding((-X, YA), (KI[0], YA), 0, T0, (), ('polos', BT), ('d_polos', PT), .3); g.dinding((-X, YA), (KI[0], YA), T0, T1, [(a, b, z + .3, t, j) for a, b, z, t, j in W], ('polos', BT), ('d_polos', PT), .3, (.30, .34, .38)); g.dinding((KA[0], YA), (X, YA), 0, T1, (), ('polos', BT), ('d_polos', PT), .3)
        g.dinding((X, YA), (X, YB), 0, T0, (), ('polos', BT), ('d_polos', PT), .3); g.dinding((X, YA), (X, YB), T0, T1, [(3, 22, 1.5, 4.5, 'jendela')], ('polos', BT), ('d_polos', PT), .3); g.dinding((-X, YB), (-X, YA), 0, T0, [(14, 19, 0, 3.2, 'lubang')], ('polos', BT), ('d_polos', PT), .3); g.dinding((-X, YB), (-X, YA), T0, T1, [(3, 33, 1.2, 4.5, 'jendela')], ('polos', BT), ('d_polos', PT), .3)
        g.dinding((X, YB), (-X, YB), 0, T0, [(55, 61, 0, 3.4, 'lubang')], ('polos', BT), ('d_polos', PT), .3); g.dinding((X, YB), (-X, YB), T0, T1, [(44.4, 47.6, .45, 3.2, 'lubang'), (24.5, 38, 1.2, 4.6, 'jendela'), (50, 62, 1.2, 4.6, 'jendela')] + [(a, a + 12.6, 1.0, 4.7, 'jendela') for a in np.arange(127, 176, 13.4)], ('polos', BT), ('d_polos', PT), .3, (.30, .34, .38))
        for p, q in (((-X, YA - .22), (KI[0], YA - .22)), ((X, YB + .22), (-X, YB + .22)), ((X + .22, YA), (X + .22, YB)), ((-X - .22, YB), (-X - .22, YA))): g.tegak('polos', p, q, T0 - .2, T0 + .35, OR, .5); g.tegak('polos', p, q, T1 - .1, T1 + .9, BB, .5)
        n = 12; t = np.linspace(0, np.pi, n + 1); py = 32 - 21.5 * np.cos(t); pz = T1 + .7 + 3.6 * np.sin(t) ** .8   # atap lengkung
        for i in range(n): a, b = py[i], py[i + 1]; g.q('seng_atap', [(-X - 2, a, pz[i]), (X + 2, a, pz[i]), (X + 2, b, pz[i + 1]), (-X - 2, b, pz[i + 1])], [(0, i * 2), (92, i * 2), (92, i * 2 + 2), (0, i * 2 + 2)], (.88, .90, .92))
        for s in (-1, 1):
            for i in range(n): Q = [(s * X, py[i], T1 + .5), (s * X, py[i + 1], T1 + .5), (s * X, py[i + 1], pz[i + 1]), (s * X, py[i], pz[i])]; g.q('polos', Q if s > 0 else Q[::-1], C=BT)
        g.tanda('TERMINAL EKSEKUTIF MERAK', (-66, YA - .3), (-26, YA - .3), 1.9, 4.6, BB, tebal=.08, u=96); g.tanda('SOSORO MALL', (30, YB + .3), (8, YB + .3), 6.7, 9.2, OR, tebal=.12, u=96) if 0 else g.tanda('SOSORO MALL', (-36, YB + .4), (-60, YB + .4), T1 - .3, T1 + 2.7, OR, tebal=.2, u=96)
        # sayap kaca segitiga
        for p, q, n in ((KI, AP_, 9), (AP_, KA, 7)):
            p, q = np.array(p), np.array(q)
            for i in range(n):
                a, b = p + (q - p) * i / n, p + (q - p) * (i + 1) / n; L = np.hypot(*(b - a)); m = (a + b) / 2; pintu = i in ((6, 7) if n == 9 else (0, 1)); jb = n == 7 and i == 5; ha, hb = atap_h(a[1]), atap_h(b[1]); z = 3.4 if pintu else H0
                if pintu:
                    d = (b - a) / L; c0, c1 = m - d * 2., m + d * 2.; [kaca_dinding(g, u, v, H0, 3.4, 1) for u, v in ((a, c0), (c1, b))]; g.tabrak([tuple(a), tuple(c0)], 0, 5.4, False); g.tabrak([tuple(c1), tuple(b)], 0, 5.4, False); o = np.array([d[1], -d[0]]); g.kotak('polos', *(m - .01), *(m + .01), 3.4, 3.41); g.q('polos', [(*(c0 - d * .6), 3.5), (*(c1 + d * .6), 3.5), (*(c1 + d * .6 + o * 2.4), 3.3), (*(c0 - d * .6 + o * 2.4), 3.3)][::-1], C=OR); g.q('polos', [(*(c0 - d * .6), 3.45), (*(c1 + d * .6), 3.45), (*(c1 + d * .6 + o * 2.4), 3.25), (*(c0 - d * .6 + o * 2.4), 3.25)], C=(.9, .9, .88))
                else: g.tabrak([tuple(a), tuple(b)], 0, 5.4, False)
                if jb: d = (b - a) / L; JL = [m - d * 2.3, m + d * 2.3]; [(kaca_dinding(g, u, v, H1, H1 + 3.2, 1), g.tabrak([tuple(u), tuple(v)], H1 - .3, 9.4, False)) for u, v in ((a, JL[0]), (JL[1], b))]; kaca_dinding(g, a, b, z, T0, 2)
                else: g.tabrak([tuple(a), tuple(b)], 5.4, 9.4, False)
                zz = H1 + 3.2 if jb else z; g.q('kaca_ruang', [(*a, zz), (*b, zz), (*b, hb), (*a, ha)]); [g.kotak('polos', *(c - .1), *(c + .1), H0 if k == 0 else zz, hh, (.88, .89, .90), .5, atas=False) for k, (c, hh) in enumerate(((a, ha), (m, (ha + hb) / 2)))]; o = np.array([(b - a)[1], -(b - a)[0]]) / L * .1
                [[g.tegak('polos', tuple(u + s * o), tuple(v + s * o), y, y + .14, (.86, .87, .88), .5) for s, u, v in ((1, a, b), (-1, b, a))] for y in ((3.3, T0, 8.7) if not jb else (T0, H1 + 3.1))]; g.kotak('polos', *(a - .25), *(a + .25), 0, H0 + .2, (.5, .5, .5), .5) if i == 0 else None
                if max(a[1], b[1]) > .5: [g.tegak('polos', tuple(u + s * o * 1.2), tuple(v + s * o * 1.2), T0, H1, OR, .5) for s, u, v in ((1, a, b), (-1, b, a))]
        A = [(-5, 14.4, 11.5), (60.6, -38.5, 16.8), (91.4, 14.4, 11.5)]; segi3(g, 'polos', A, (.93, .93, .92)); segi3(g, 'polos', [(a[0], a[1], a[2] - .8) for a in A], (.80, .81, .82), naik=False); [g.J.quad('luar', 'polos', [[*g.lok(*A[i][:2]), A[i][2] - .8], [*g.lok(*A[i + 1][:2]), A[i + 1][2] - .8], [*g.lok(*A[i + 1][:2]), A[i + 1][2]], [*g.lok(*A[i][:2]), A[i][2]]], C=(*OR, 1)) for i in (0, 1)]
        d = np.array([60, -46]) / np.hypot(60, 46); o = np.array([d[1], -d[0]]) * .5; a = np.array(KI) + d * 17 + o; b = np.array(KI) + d * 47 + o; g.tanda('SOSORO MALL', tuple(a), tuple(b), 8.9, 11.6, OR, tebal=.1, u=128); d2 = np.array([26, 46]) / np.hypot(26, 46); o2 = np.array([d2[1], -d2[0]]) * .5; a = np.array(AP_) + d2 * 5 + o2; b = np.array(AP_) + d2 * 27 + o2; g.tanda('SOSORO MALL', tuple(a), tuple(b), 9.4, 11.6, OR, tebal=.1, u=96)
    n = 23
    with g.di('dalam0'):
        g.lantai(-X, YA, X, YB, H0, 'd_ubin', (.90, .88, .84)); poli(g, 'd_ubin', (KI, AP_, KA), H0, 1., (.90, .88, .84)); g.pijak(29, YB, 35, YB + 1.2, H0, .03); g.pijak(-X - 1., 31, -X, 36, H0)
        for i in range(n): a, b = -32 + 46 * i / n, -32 + 46 * (i + 1) / n; g.pijak(kiri(b) - .3, a, kanan(b) + .3, b, H0)
        A = [(KI[0], 14, 11.1), (AP_[0], AP_[1], 15.7), (KA[0], 14, 11.1)]; segi3(g, 'd_polos', A, (.92, .92, .90), naik=False); g.LANGIT.append([r2(v) for p in (KI, AP_, KA, KA) for v in g.lok(*p) * [1, -1]] + [11.])
        for y in np.arange(-26, 13, 5.): g.kotak('d_polos', kiri(y) + .4, y - .12, kanan(y) - .4, y + .12, atap_h(y) - .75, atap_h(y) - .35, (.80, .81, .82), bawah=True, atas=False); g.lampu_plafon((kiri(y) + kanan(y)) / 2, y, atap_h(y) - .75, max(1., (kanan(y) - kiri(y)) * .5), .24)
        # lobi: meja informasi, peta, loket tiket kapal
        silinder(g, 55, -8, H0, H0 + 1.05, 2.6, OR, 18, mat='d_polos', padat=True); silinder(g, 55, -8, H0 + 1.05, H0 + 1.1, 2.8, (.94, .94, .92), 18, mat='d_polos'); g.tanda('INFORMASI', (53, -10.62), (57, -10.62), H0 + .3, H0 + .85, OR, tebal=.02, u=32)
        for i in range(5): x = 22 + i * 4.2 + 6; g.kotak('d_kayu', x, 8.9, x + 3.8, 9.5, H0, H0 + 1.05, (.30, .46, .58), padat=True, Ca=(.9, .9, .88)); g.kotak('d_polos', x + 3.8, 8.9, x + 3.9, 11.6, H0, 3., PT); g.orang(x + 1.9, 10.3, H0, -90, ['wanita2', 'pria1', 'wanita1', 'pria2', 'wanita2'][i], 'Diam', (.93, .93, .92), BB); g.layar((x + 1.6, 9.0), (x + 2.2, 9.0), H0 + 1.1, H0 + 1.5)
        g.kotak('d_polos', 27.6, 11.6, 49.4, 11.8, H0, 3.9, (.88, .88, .86), padat=True); g.kotak('d_polos', 27.6, 8.8, 49.4, 11.8, 3.0, 3.9, BB, bawah=True); g.tanda('TIKET KAPAL', (32, 8.8), (45, 8.8), 3.05, 3.85, BB, tebal=.02, u=48); [g.tabrak([(27.6, 8.9), (27.6, 11.7)], H0 - .1, 3.8, False), g.tabrak([(49.4, 8.9), (49.4, 11.7)], H0 - .1, 3.8, False)]
        for x, y, r in ((40, -5, 1.5), (62.6, -12, 1.3), (30, 1, 1.4), (72, 4, 1.4)): silinder(g, x, y, H0, H0 + .5, r, (.92, .92, .90), 14, mat='d_polos', padat=True); silinder(g, x, y, H0 + .5, H0 + .52, r - .15, (.40, .30, .22), 14, mat='d_polos'); g.benda('palem', x, y, H0 + .4, x * 7, .62); [bangku(g, x - 1.8, x + 1.8, y + s * (r + .7), H0, 90 * s, OR, .4) for s in (-1, 1)]
        for i, (x, y) in enumerate(((36, -9), (47, -17), (68, -8), (60, -22), (26, 0))): c_ = [(.93, .46, .06), (.06, .30, .52), (.10, .50, .42)][i % 3]; h_ = atap_h(y) - .8; [g.tegak('d_kain', p, q, h_ - 5.4, h_ - .2, c_) for p, q in (((x - .8, y), (x + .8, y)), ((x + .8, y), (x - .8, y)))]
        g.datar('d_ubin2', 44, -30, 74, -12, H0 + .004, (.80, .74, .64)) if 0 else poli(g, 'd_kain', [(53, -23), (60, -28.6), (65, -21), (60, -15), (54, -16)], H0 + .012, 1., (.80, .50, .24))
        silinder(g, 55, 1.6, H0, H0 + .8, 2.2, (.92, .92, .90), 16, mat='d_polos', padat=True)   # maket kapal
        with g.geser(55, 1.6, 90): g.kotak('d_polos', -.32, -1.5, .32, 1.5, H0 + .85, H0 + 1.15, (.06, .22, .46)); g.kotak('d_polos', -.32, -1.5, .32, 1.5, H0 + 1.15, H0 + 1.4, (.95, .95, .93)); g.kotak('d_polos', -.26, -.9, .26, 1.1, H0 + 1.4, H0 + 1.62, (.95, .95, .93)); [g.kotak('d_polos', a - .06, .6, a + .06, .9, H0 + 1.62, H0 + 1.85, OR) for a in (-.15, .15)]
        for i in range(3): x = 58 + i * 4.; g.kotak('d_polos', x, 3, x + .9, 3.6, H0, H0 + 1.7, (.92, .93, .94), padat=True); g.tegak('d_nyala', (x + .1, 2.99), (x + .8, 2.99), H0 + .95, H0 + 1.5, (.2, .55, .85))
        for s, y in ((-1, 26.), (1, 36.)): [g.kotak('d_polos', x - .4, y - .4, x + .4, y + .4, H0, T0, (.88, .88, .86), atas=False, padat=True) for x in np.arange(-80, 81, 16.)]
        k = 0   # toko lantai bawah
        for x0, x1, dalam in ((-89.8, 28.6, 1), (35.4, 89.8, 1), (-89.8, -.6, 0)):
            m = round((x1 - x0) / 11.4); w = (x1 - x0) / m
            for i in range(m):
                j = ['makan', 'baju', 'rak', 'hp', 'makan', 'rak', 'baju'][k % 7] if dalam else 'rak'; nm = {0: 'OLEH OLEH BANTEN', 3: 'BUKU PELABUHAN', 5: 'APOTEK SEGAR'}.get(i, nama(j)) if not dalam else nama(j); g.sel = f'isi0_{int((x0 + i * w + 90) // 30)}{dalam}'
                with (g.geser(x0 + i * w, 38.) if dalam else g.geser(x0 + (i + 1) * w, 24.6, 180)): petak(g, j, w - .1, 11.6 if dalam else 10.2, H0, T0, nm, WT[(k * 5 + 2) % len(WT)], 0)
                g.sel = None; k += 1
        [g.tegak('d_polos', *z, H0, T0, PT) for z in (((28.7, 38), (28.7, 50)), ((35.3, 50), (35.3, 38)))]; g.tanda('KE DERMAGA', (28.8, 38), (35.2, 38), 4.0, 4.9, BB, tebal=.03, u=48); g.kotak('d_polos', 28.7, 38, 35.3, 38.2, 3.9, T0, PT, bawah=True)
        [g.lampu_plafon(x, y, T0, 1.6, .3) for x in np.arange(-84, 88, 8.) for y in (26.4, 36) if y == 26.4 or not 28 < x < 36]; [bangku(g, x, x + 4.6, 31, H0, 90, OR, .5) for x in (-74, -62, -50, 40, 52, 66)]; [g.benda('palem_kecil', x, 31, H0, x, .9) for x in (-68, -56, -42, 47, 60, 74)]
        eskalator_ganda(g, 0, 31, H0, H1)
        for x in (-22, 22): g.kotak('d_kayu', x - 2, 29.8, x + 2, 32.2, H0, H0 + 1., np.array(OR) * .7 + .1, padat=True, Ca=(.92, .92, .9)); g.kotak('d_polos', x - 2.1, 29.7, x + 2.1, 32.3, H0 + 2.4, H0 + 2.9, OR if x < 0 else BB, bawah=True); [g.kotak('d_polos', x + a * 1.9 - .05, 31 + b * 1.1 - .05, x + a * 1.9 + .05, 31 + b * 1.1 + .05, H0 + 1, H0 + 2.4, STN, atas=False) for a in (-1, 1) for b in (-1, 1)]; g.tanda('KOPI DERMAGA' if x < 0 else 'ROTI HANGAT', (x - 1.9, 29.7), (x + 1.9, 29.7), H0 + 2.45, H0 + 2.85, OR if x < 0 else BB, tebal=.02, u=32); g.orang(x, 31, H0, -90, 'wanita1', 'Diam', (.12, .12, .14), (.05, .05, .06))
    berdiri(g, ((55, -11.8, 90, 'Ngobrol'), (31, 7.6, 90, 'Tunggu'), (35.4, 7.6, 90, 'Hp'), (35.2, 6.4, 90, 'Diam'), (62, 1.9, 90, 'Diam'), (66, -2, 200, 'Telepon'), (58, -20, -90, 'Hp'), (-60, 27.4, 0, 'Ngobrol'), (-59.2, 27.6, 190, 'Ngobrol'), (-30, 35, 90, 'Hp'), (14, 27, 45, 'Diam'), (32, 36, 90, 'Tunggu'), (48, 28, 180, 'Ngobrol'), (47.2, 27.6, 20, 'Ngobrol'), (74, 35, 90, 'Hp'), (-80, 30, 0, 'Pinggang')), H0); [koper(g, x, y, H0, c, a) for x, y, c, a in ((31.8, 7.2, (.8, .2, .1), 0), (36, 6.6, (.1, .3, .5), 30), (66.6, -2.4, (.1, .1, .12), 50), (33, 35.8, (.9, .7, .1), 10))]
    g.orang(52, -20, H0, -90, 'pria1', 'Diam', (.05, .07, .14), (.04, .05, .09))
    with g.di('dalam1'):
        L = [(-34, 28, -10, 34), (-6.2, 28, 6.2, 34), (10, 28, 34, 34)]; lantai_berlubang(g, -X, YA, X, YB, L, H1, (.86, .87, .88), .45); [lubang(g, *z, H1) for z in (L[0], L[2])]; Q = ((kiri(0), 0), (kanan(0), 0), KA, KI); poli(g, 'd_ubin', Q, H1, 1., (.86, .87, .88)); poli(g, 'd_plafon', Q, T0, 1 / 1., PT, True); m = 7
        for i in range(m): a, b = 14 * i / m, 14 * (i + 1) / m; g.pijak(kiri(b) - .2, a, kanan(b) + .2, b, H1)
        g.LANGIT.append([r2(v) for p in Q for v in g.lok(*p) * [1, -1]] + [r2(T0)]); g.rel_kaca((kiri(0), 0), (kanan(0), 0), H1); g.tegak('d_polos', (kiri(0), 0), (kanan(0), 0), T0, H1, OR); g.langit(-X, YA, X, YB, T1 - .05, 'd_polos', (.92, .92, .90)); [g.kotak('d_polos', x - .12, YA, x + .12, YB, T1 - .5, T1 - .1, (.80, .81, .82), bawah=True, atas=False) for x in np.arange(-86, 90, 8.)]; [g.lampu_plafon(x, y, T1 - .06, 1.8, .3) for x in np.arange(-82, 88, 8.) for y in (19, 27, 36, 45)]
        g.tegak('d_polos', KA, KI, T1 - .3, 11.2, PT); g.tegak('d_polos', KI, KA, T1 - .3, 11.2, PT)
        # ruang tunggu menghadap laut
        g.tanda('RUANG TUNGGU KEBERANGKATAN', (-36, 26), (-36, 38), T1 - 1.7, T1 - .6, BB, tebal=.05, u=48, dua=True)
        [bangku(g, x, x + 10.4, y, H1, 90, BB, .30) for x in (-87, -74.4, -61.8, -49.2) for y in (22, 25.4, 28.8, 36, 39.4, 42.8)]; [g.benda('palem_kecil', x, 32.4, H1, x, 1.) for x in (-75.4, -62.8, -50.2)]; g.kotak('d_polos', -66, 17.6, -56, 18, H1, H1 + 3.2, (.12, .14, .18), padat=True); g.tanda('JADWAL KAPAL', (-56.2, 18.), (-65.8, 18.), H1 + 2.5, H1 + 3.1, (.05, .06, .08), (1, .8, .2), .02, 32); [g.layar((-56.3 - k * 3.2, 18.01), (-59.2 - k * 3.2, 18.01), H1 + 1., H1 + 2.4, (.08, .26, .46)) for k in range(3)]
        # pujasera
        for i, (n, c) in enumerate((('SATE BANDENG', (.62, .12, .08)), ('SOTO SELAT', (.84, .56, .08)), ('AYAM BAKAR BAJA', (.72, .20, .06)), ('SEAFOOD MERAK', (.06, .34, .56)), ('ES KELAPA', (.12, .50, .32)))): gerai(g, -34 + i * 6.8, 17.4, H1, 6.4, n, c)
        g.tanda('PUJASERA', (-10, 27.8), (-24, 27.8), T1 - 1.8, T1 - .7, OR, tebal=.05, u=48, dua=True); makan(g, (-32, -28, -24, -20, -13, -9), (20.6, 24.4), H1)
        # toko & kafe tepi laut
        for i, (j, n) in enumerate((('makan', 'KAFE OMBAK'), ('baju', 'BATIK RATU'), ('rak', 'MART MERAK'), ('makan', 'MIE KOTA'), ('hp', 'GAWAIKU'))):
            g.sel = f'isi1_{i // 2}'
            with g.geser(-34 + i * 11.9, 38.): petak(g, j, 11.8, 11.7, H1, T1 - .05, n, WT[(i * 7 + 1) % len(WT)], 1)
            g.sel = None
        # pintu ke kapal
        g.tanda('KE KAPAL', (40.4, 46.), (47.6, 46.), H1 + 2.8, H1 + 3.7, OR, tebal=.05, u=48, dua=True); [g.kotak('d_polos', x - .14, 45.2, x + .14, 46.8, H1, H1 + 1.05, (.88, .89, .90), padat=True, Ca=BB) for x in (40.6, 42.2, 43.8, 45.4, 47.0)]; [g.kotak('d_polos', x - .08, 45.94, x + .08, 46.06, H1 + 1.05, H1 + 3.7, STN, atas=False) for x in (40.4, 47.6)]; [garis(g, 43.4, y, 44.6, y + .8, H1 + .008, (.95, .62, .10)) for y in np.arange(18, 44, 2.6)]; g.dinding((36.4, 38), (36.4, 50), H1, T1, (), ('d_polos', PT), ('d_polos', PT)) if 0 else None
        [bangku(g, x, x + 4.6, y, H1, 90, OR, .45) for x in (54, 62, 72) for y in (30.6,)]; [g.benda('palem_kecil', x, y, H1, x, 1.) for x, y in ((51, 30.6), (68.4, 30.6), (80, 30.6), (30, 20), (30, 8), (70, 10))]; [bangku(g, x, x + 5.2, 6., H1, -90, BB, .4) for x in (34, 46, 58)]
        # taman bermain anak + ruang laktasi + musala
        lw = ('d_polos', (.94, .90, .84)); g.datar('d_kain', 52, 38.4, 65.6, 49.7, H1 + .012, (.36, .70, .82)); [g.datar('d_kain', 52 + (i % 6) * 2.26, 38.4 + (i // 6) * 2.26, 54.2 + (i % 6) * 2.26, 40.6 + (i // 6) * 2.26, H1 + .02, [(.92, .52, .16), (.40, .72, .30), (.90, .34, .42), (.95, .82, .26)][(i * 3 + i // 6) % 4]) for i in range(0, 30, 2)]
        for a, b in (((52, 38.3), (56, 38.3)), ((59, 38.3), (65.6, 38.3)), ((52, 38.3), (52, 49.8))): g.kotak('d_polos', min(a[0], b[0]) - .06, min(a[1], b[1]) - .06, max(a[0], b[0]) + .06, max(a[1], b[1]) + .06, H1, H1 + .9, (.95, .72, .16), padat=True)
        g.tanda('TAMAN BERMAIN ANAK', (52.4, 38.2), (65.2, 38.2), H1 + 2.8, H1 + 3.6, (.20, .60, .78), tebal=.05, u=48, dua=True); [g.kotak('d_polos', x - .07, 38.13, x + .07, 38.27, H1, H1 + 3.6, (.9, .4, .1), atas=False) for x in (52.2, 65.4)]
        g.kotak('d_polos', 61.6, 46.4, 63.6, 48.4, H1 + 1.5, H1 + 1.65, (.20, .55, .85), bawah=True); [g.kotak('d_polos', x - .08, y - .08, x + .08, y + .08, H1, H1 + 2.8, (.90, .24, .14), atas=False) for x in (61.7, 63.5) for y in (46.5, 48.3)]; g.pelana(61.4, 46.2, 63.8, 48.6, H1 + 2.8, .7, 'polos', (.95, .75, .12), .1); g.q('d_polos', [(62., 43., H1 + .15), (63.2, 43., H1 + .15), (63.2, 46.4, H1 + 1.55), (62., 46.4, H1 + 1.55)], C=(.95, .30, .20)); g.tabrak([(61.5, 43), (63.7, 43), (63.7, 48.5), (61.5, 48.5)], H1 - .1, H1 + 2.)
        for i in range(46): x, y = g.R.uniform(53.4, 57.4), g.R.uniform(45.6, 48.6); silinder(g, x, y, H1 + .1, H1 + .34, .13, [(.92, .2, .16), (.2, .5, .9), (.95, .8, .15), (.3, .75, .35)][i % 4], 6, .06)
        g.kotak('d_polos', 53, 45.2, 57.8, 45.4, H1, H1 + .5, (.30, .62, .86)); g.kotak('d_polos', 57.6, 45.2, 57.8, 49., H1, H1 + .5, (.30, .62, .86)); g.tabrak([(53, 45.2), (57.8, 45.2), (57.8, 49), (53, 49)], H1 - .1, H1 + 1.)
        for i, (n, j, c) in enumerate((('RUANG LAKTASI', 'uks', (.86, .42, .54)), ('MUSALA', 'musala', (.08, .42, .28)), ('POS KESEHATAN', 'uks', (.70, .10, .10)))):
            a = 67. + i * 7.6
            with g.geser(a, 40.), g.di('isi1_9'): isi_ruang(g, j, 7.4, 9.7, H1, 4.6, 'sma'); g.ruangan(n.lower(), 3.7, 5.4, H1)
            g.dinding((a, 40), (a + 7.6, 40), H1, T1, [(2.8, 4.4, 0, 2.3, 'lubang')], lw, lw); g.dinding((a, 50), (a, 40), H1, T1, (), lw, lw); g.tanda(n, (a + 1.2, 39.9), (a + 6.2, 39.9), H1 + 2.5, H1 + 3.1, c, tebal=.03, u=32)
    for x, y, a, j, b, sk in ((55, 41, 40, 'pria1', (.9, .3, .1), .66), (58.6, 43.6, 200, 'wanita2', (.95, .6, .7), .62), (56, 42.4, 220, 'pria2', (.2, .5, .8), .7)): g.orang(x, y, H1 + .02, a, j, 'Diam', b, (.1, .14, .3), sk)
    berdiri(g, ((54, 37, 90, 'Tunggu'), (44, 42, 90, 'Hp'), (43, 40.6, 90, 'Diam'), (70, 36, 180, 'Telepon'), (24, 24, 180, 'Ngobrol'), (23.2, 23.7, 10, 'Ngobrol'), (-40, 33, 90, 'Hp'), (-84, 47.6, 90, 'Tunggu'), (-70, 47.8, 90, 'Ngobrol'), (-69.2, 48, 170, 'Ngobrol'), (40, 3, -90, 'Hp')), H1); g.orang(47.9, 44.6, H1, 200, 'bapak', 'Diam', (.93, .93, .92), BB); [koper(g, x, y, H1, c, a) for x, y, c, a in ((44.6, 41.6, (.75, .12, .1), 0), (-84.8, 26.6, (.1, .26, .46), 20), (-60, 37.4, (.9, .6, .1), 0), (-46, 30, (.12, .12, .14), 45))]
    [g.kendara(-84.6 + i * 2.8, y, a, ['mpv', 'hatch', 'sedan', 'mpv', 'pikap', 'hatch', 'mpv', 'taksi', 'balap'][(i * 5 + int(y)) % 9]) for y, a in ((-34, 90), (-14.5, -90), (4, 90)) for i in range(28) if (i * 7 + int(y)) % 5 < 2]; [g.kendara(x, -45.6, 180, j) for x, j in ((20, 'taksi'), (28, 'taksi'), (74, 'angkot'))]; [g.kendara(6 + i * 1.1, -34, 90, ['matic', 'bebek', 'sport', 'listrik'][i % 4]) for i in range(10)]
    [g.lampu(x, y, 6., j=17., k=3.5) for x, y in ((-70, -24), (-40, -24), (-12, -24), (30, -30), (60, -38), (84, -20), (-60, 10), (-20, 10))]; [g.lampu(x, y, 5., (1, .92, .8), 9., 1.) for x, y in ((40, 2), (60, -12), (62, 4))]
    g.titik('masuk', 34, -42, .035, 40); g.titik('dalam', 52, -17, H0, 100); g.titik('toko', -40, 31, H0, 180); g.titik('atas', -38, 36, H1, 170); g.titik('bermain', 50, 36, H1, 60); g.titik('pintu_kapal', 44, 43, H1); g.ruangan('lobi sosoro', 40, 0, H0); g.ruangan('koridor sosoro', 78, 31, H0); g.ruangan('koridor barat', -86, 28, H0); g.ruangan('tunggu kapal', -44, 32.2, H1); g.ruangan('pujasera', 0, 24, H1); g.ruangan('bermain', 60, 41, H1); g.ruangan('balkon', 50, 3, H1); g.ruangan('atas timur', 88, 20, H1)
# -------------------------------------------------------------------- kapal feri
KD, PD, TD = 1.15, 6.4, 9.6   # geladak kendaraan, geladak penumpang, geladak atas
def feri(g, isi=True, nama='KMP SELAT BAJA', C=(.06, .22, .46)):
    """haluan di y=0 menghadap -y, buritan di y=92; lebar 20"""
    PH, KG = (.92, .92, .90), (.95, .74, .08); K = [(-6.4, 0), (-9., 7), (-10, 15), (-10, 86), (-8.6, 92), (8.6, 92), (10, 86), (10, 15), (9., 7), (6.4, 0)]; M = [(-5.6, 4), (-8, 10), (-9.6, 18), (-9.8, 86), (-8.4, 91), (8.4, 91), (9.8, 86), (9.6, 18), (8, 10), (5.6, 4)]
    with g.di('luar'):
        n = len(K)
        for i in range(n - 1):   # lambung dan pagar geladak (haluan terbuka untuk jembatan mobil)
            a, b, c, d = K[i], K[i + 1], M[i], M[i + 1]; f = 1. if i in (2, 4, 6) else .9
            for z0, z1, p, q, r, s, w in ((-2.2, KD, c, d, a, b, (.42, .10, .08)), (KD, 3.4, a, b, a, b, C), (3.4, PD, a, b, a, b, PH)): g.q('polos', [(*q, z0), (*p, z0), (*r, z1), (*s, z1)], C=np.array(w) * f)
            for z0, z1, w in ((KD, PD - .4, (.80, .82, .82)),): g.q('polos', [(*a, z0), (*b, z0), (*b, z1), (*a, z1)], C=np.array(w) * f * .9)
            g.tabrak([a, b], -2, PD - .3, False)
        g.q('polos', [(M[0][0], 4, -2.2), (M[-1][0], 4, -2.2), (6.4, 0, KD), (-6.4, 0, KD)][::-1], C=(.4, .1, .08)); g.q('polos', [(-6.4, 0, -.2), (6.4, 0, -.2), (6.4, 0, KD), (-6.4, 0, KD)], C=C); poli(g, 'polos', K, KD, .5, (.34, .37, .38))
        T_ = [(6.6, 40), (8.9, 40), (8.9, 49.6), (6.6, 49.6)]; sh = shapely.Polygon(K).difference(shapely.Polygon(T_) if isi else shapely.Polygon())
        g.J.poli('luar', 'polos', shapely.transform(sh, lambda A: np.array([g.lok(*p) for p in A])), PD, .5, (.30, .46, .40, 1))
        g.q('polos', [(-6.4, .02, PD), (-5.4, .02, PD), (-5.4, .02, KD), (-6.4, .02, KD)][::-1], C=PH); g.q('polos', [(5.4, .02, PD), (6.4, .02, PD), (6.4, .02, KD), (5.4, .02, KD)][::-1], C=PH); g.kotak('polos', -6.4, -.3, 6.4, .4, PD - .9, PD, KG, .5, bawah=True); [g.kotak('polos', s * 5.9 - .5, -.4, s * 5.9 + .5, 1.2, KD, PD, KG, .5) for s in (-1, 1)]; [pipa(g, [(s * 5.2, .2, PD - .5), (s * 5.1, -6.6, .3)], .05, (.2, .2, .22), 4) for s in (-1, 1)]
        # jembatan mobil ke dermaga
        g.q('polos', [(-5., -7, .04), (5., -7, .04), (5., 2, KD + .01), (-5., 2, KD + .01)], C=(.42, .44, .46)); [g.q('polos', [(-5., y, .05 + (y + 7) / 9 * (KD - .03)), (5., y, .05 + (y + 7) / 9 * (KD - .03)), (5., y + .15, .05 + (y + 7.15) / 9 * (KD - .03)), (-5., y + .15, .05 + (y + 7.15) / 9 * (KD - .03))], C=(.75, .62, .12)) for y in np.arange(-6.6, 1.8, .9)]; g.kotak('polos', -5, -6.9, 5, 1.5, -.6, -.1, (.3, .3, .32), .5)
        # bangunan atas
        g.kotak('polos', -8.4, 14, 8.4, 76, PD, PD + .9, PH, .5, atas=False) if not isi else None; J = [(a, a + 5.2, .95, 2.15, 'jendela') for a in np.arange(2, 58, 6.2)]
        if isi: [g.dinding(p, q, PD, TD - .1, b, ('polos', PH), ('d_polos', (.88, .89, .88)), .16, (.2, .3, .42)) for p, q, b in (((-8.4, 14), (8.4, 14), [(1.2, 2.6, 0, 2.2, 'lubang'), (4, 12.8, .95, 2.15, 'jendela'), (14.2, 15.6, 0, 2.2, 'lubang')]), ((8.4, 14), (8.4, 76), J), ((8.4, 76), (-8.4, 76), [(1.2, 2.6, 0, 2.2, 'lubang'), (4, 12.8, .95, 2.15, 'jendela'), (14.2, 15.6, 0, 2.2, 'lubang')]), ((-8.4, 76), (-8.4, 14), J))]
        else: [(g.tegak('polos', p, q, PD, TD, PH, .5), g.tegak('polos', tuple(np.array(p) + o), tuple(np.array(q) + o), PD + 1., PD + 2.1, (.10, .18, .26), .5)) for p, q, o in (((-8.4, 14), (8.4, 14), (0, -.05)), ((8.4, 14), (8.4, 76), (.05, 0)), ((8.4, 76), (-8.4, 76), (0, .05)), ((-8.4, 76), (-8.4, 14), (-.05, 0)))]
        g.datar('polos', -9.2, 13, 9.2, 77, TD, (.32, .48, .42), .5); g.datar('polos', -9.2, 13, 9.2, 77, TD - .12, (.84, .85, .84), .5, True); [g.tegak('polos', p, q, TD - .12, TD, C, .5) for p, q in (((-9.2, 13), (9.2, 13)), ((9.2, 13), (9.2, 77)), ((9.2, 77), (-9.2, 77)), ((-9.2, 77), (-9.2, 13)))]
        # anjungan
        g.kotak('polos', -7, 15, 7, 24, TD + 2.8, TD + 3.1, PH, .5, bawah=True); jw = ('polos', PH); jd = ('d_polos', (.80, .82, .82))
        if isi: [g.dinding(p, q, TD, TD + 2.8, b, jw, jd, .14, (.2, .3, .42)) for p, q, b in (((-7, 15), (7, 15), [(.5, 13.5, 1.05, 2.3, 'jendela')]), ((7, 15), (7, 24), [(.5, 5., 1.05, 2.3, 'jendela')]), ((7, 24), (-7, 24), [(6.2, 7.8, 0, 2.2, 'lubang')]), ((-7, 24), (-7, 15), [(4, 8.5, 1.05, 2.3, 'jendela')]))]
        else: g.kotak('polos', -7, 15, 7, 24, TD, TD + 2.8, PH, .5, atas=False); g.tegak('polos', (-6.6, 14.95), (6.6, 14.95), TD + 1.05, TD + 2.3, (.1, .18, .26)); [g.tegak('polos', *z, TD + 1.05, TD + 2.3, (.1, .18, .26)) for z in (((7.05, 15.4), (7.05, 21)), ((-7.05, 21), (-7.05, 15.4)))]
        for s in (-1, 1):
            g.kotak('polos', s * 5.6 - 1.5, 58, s * 5.6 + 1.5, 65, TD, TD + 5.2, C, .5, padat=isi); g.kotak('polos', s * 5.6 - 1.55, 57.95, s * 5.6 + 1.55, 65.05, TD + 3.2, TD + 4.4, KG, .5); g.kotak('polos', s * 5.6 - 1.1, 58.6, s * 5.6 + 1.1, 64.4, TD + 5.2, TD + 5.9, (.10, .10, .11), .5)
            for y in (32, 42): g.kotak('polos', s * 8.5 - .9, y - 2.8, s * 8.5 + .9, y + 2.8, TD + .9, TD + 2.1, (.92, .36, .06), .5, bawah=True); g.kotak('polos', s * 8.5 - .6, y - 2.2, s * 8.5 + .6, y + 2.2, TD + 2.1, TD + 2.7, (.92, .42, .08), .5); [pipa(g, [(s * 8.0, y + a, TD), (s * 8.0, y + a, TD + 3.4), (s * 9.4, y + a, TD + 3.6)], .08, PH, 5) for a in (-2.4, 2.4)]; g.tabrak([(s * 8.5 - .9, y - 2.8), (s * 8.5 + .9, y - 2.8), (s * 8.5 + .9, y + 2.8), (s * 8.5 - .9, y + 2.8)], TD, TD + 2.6) if isi else None
        pipa(g, [(0, 20, TD + 3), (0, 20, TD + 9.5)], .16, PH, 6); g.kotak('polos', -2.2, 19.8, 2.2, 20.2, TD + 6.2, TD + 6.4, PH, .5, bawah=True); g.kotak('polos', -1.2, 19.4, 1.2, 19.7, TD + 5, TD + 5.4, (.85, .85, .85), .5)
        RL = lambda P, h, r=None: [(pipa(g, [(*a, h + z), (*b, h + z)], .03, (.90, .90, .88), 4), g.tabrak([a, b], h - .3, h + 1.35, False) if isi else None) for a, b in zip(P[:-1], P[1:]) for z in ((.5, 1.05) if isi else (1.,))] + [pipa(g, [(*(np.array(a) + (np.array(b) - a) * t), h), (*(np.array(a) + (np.array(b) - a) * t), h + 1.05)], .025, (.9, .9, .88), 4) for a, b in zip(P[:-1], P[1:]) for t in np.arange(0, 1, 2.0 / max(2.01, np.hypot(b[0] - a[0], b[1] - a[1])))] * (1 if isi else 0)
        RL([(-9.5, 11.6), (-9.8, 15), (-9.8, 86), (-8.5, 91.8), (8.5, 91.8), (9.8, 86), (9.8, 15), (8.9, 7.2), (6.3, .2), (-6.3, .2), (-8.9, 7.2), (-9.0, 8.4)], PD); RL([(6.7, 77), (9.1, 77), (9.1, 13.1), (-9.1, 13.1), (-9.1, 77), (4.7, 77)], TD)
        for s in (-1, 1): p, q = ((s * 10.03, 37), (s * 10.03, 55)) if s > 0 else ((s * 10.03, 55), (s * 10.03, 37)); g.tanda(nama, p, q, 3.7, 5.9, PH, C, .02, 96)
        g.tanda(nama, (5., .42 - .75), (-5., .42 - .75), PD - .8, PD - .1, KG, C, .02, 64) if 0 else g.tanda(nama, (-4.6, -.31), (4.6, -.31), PD - .8, PD - .1, KG, C, .02, 48); [silinder(g, s * 7.6, 3.6 if 0 else 9., PD, PD + .7, .3, (.2, .2, .22), 8) for s in (-1, 1)]
        if isi: g.tangga(4.8, 6.6, 82.2, 76.9, PD, TD, PH, 'polos', Cr=PH); [g.tabrak([(x, 82), (x, 77)], PD, TD + 1., False) for x in (4.75, 6.65)]
    if not isi: return
    [g.tabrak([(s * 5.05, -5.6), (s * 5.05, .3)], -.3, 1.6, False) for s in (-1, 1)]; g.pijak(-5., -7, 5., 2, .03, KD); [g.pijak(-w, a, w, b, KD) for w, a, b in ((6.4, 0, 3.4), (7.8, 3.4, 7), (9., 7, 14.9), (10, 14.9, 86), (8.8, 86, 92))]; [g.pijak(*z, PD) for z in ((-6.4, 0, 6.4, 3.4), (-7.8, 3.4, 7.8, 7), (-9.4, 7, 9.4, 14.9), (-10, 14.9, 10, 40), (-10, 40, 6.6, 49.6), (8.9, 40, 10, 49.6), (-10, 49.6, 10, 86), (-8.8, 86, 8.8, 92))]; g.pijak(-9.2, 13, 9.2, 76.9, TD)
    with g.di('dalam_k0'):
        for Z in ([(-6.6, .5), (6.6, .5), (9., 7), (10, 15), (10, 40), (-10, 40), (-10, 15), (-9., 7)], [(-10, 49.6), (10, 49.6), (10, 86), (8.6, 92), (-8.6, 92), (-10, 86)], [(8.8, 40), (10, 40), (10, 49.6), (8.8, 49.6)]): poli(g, 'd_polos', Z, PD - .4, 1., (.62, .64, .64), True)
        poli(g, 'd_polos', [(-10, 40), (6.6, 40), (6.6, 49.6), (-10, 49.6)], PD - .4, 1., (.62, .64, .64), True); g.LANGIT += [[r2(v) for p in P for v in g.lok(*p) * [1, -1]] + [r2(PD - .4)] for P in (((-8.8, 1.2), (8.8, 1.2), (8.8, 40), (-8.8, 40)), ((-8.8, 49.6), (8.8, 49.6), (8.8, 91), (-8.8, 91)))]
        for y in np.arange(4, 90, 5.): g.kotak('d_polos', -9 if y > 8 else -7, y - .12, (6.4 if 39 < y < 50 else 9) if y > 8 else 7, y + .12, PD - .85, PD - .45, (.56, .58, .58), bawah=True, atas=False); [g.kotak('d_polos', s * 9.6 - .15, y - .15, s * 9.6 + .15, y + .15, KD, PD - .4, (.66, .68, .68), atas=False) for s in (-1, 1)] if y > 14 else None; [g.lampu_plafon(x, y + 2, PD - .46, .3, 1.3) for x in (-4.5, 4.5)] if y < 86 else None
        [garis(g, x - .06, 4, x + .06, 88, KD + .012, (.90, .84, .30)) for x in (-6.4, -2.2, 2.2, 6.2)]; g.tangga(6.7, 8.8, 40.2, 49.6, KD, PD, (.40, .48, .46), 'd_polos', Cr=KG); g.dinding((6.55, 41.4), (6.55, 49.6), KD, PD - .4, (), ('d_polos', PH), ('d_polos', PH), .08); g.tanda('KE GELADAK PENUMPANG', (6.5, 48.8), (6.5, 42.2), 3.4, 4.2, (.06, .42, .28), tebal=.02, u=32)
    with g.di('dalam_k1'):
        for Z in (((-8.3, 14.1), (8.3, 14.1), (8.3, 40), (-8.3, 40)), ((-8.3, 40), (6.6, 40), (6.6, 49.6), (-8.3, 49.6)), ((-8.3, 49.6), (8.3, 49.6), (8.3, 75.9), (-8.3, 75.9))): poli(g, 'd_kain', Z, PD + .012, 1., (.22, .36, .50))
        g.langit(-8.3, 14.1, 8.3, 75.9, TD - .15, 'd_polos', (.90, .91, .90)); [g.lampu_plafon(x, y, TD - .15, .9, .3) for x in (-5, 0, 5) for y in np.arange(18, 76, 5.4)]; [g.rel(a, b, C=KG) if 0 else (g.rel((*a, PD), (*b, PD), KG), g.tabrak([a, b], PD - .3, PD + 1.3, False)) for a, b in (((6.6, 40), (6.6, 49.4)), ((6.6, 40), (8.3, 40)))]
        for y in (*np.arange(24, 39, 2.3), *np.arange(52, 66, 2.3)): [bangku(g, a, b, y, PD, -90, (.12, .30, .50), .34) for a, b in ((-7.8, -3.2), (-1.9, 2.7))]; bangku(g, 4., 7.8, y, PD, -90, (.12, .30, .50), .3)
        g.kotak('d_kayu', -7.8, 45.4, -1.4, 46., PD, PD + 1.05, (.62, .34, .12), padat=True, Ca=(.9, .88, .84)); g.kotak('d_polos', -7.8, 45.3, -1.4, 46., PD + 2.2, PD + 2.8, (.86, .40, .06), bawah=True); g.tanda('KANTIN KAPAL', (-7.6, 45.3), (-1.6, 45.3), PD + 2.24, PD + 2.76, (.86, .40, .06), tebal=.02, u=32); g.rak((-1.6, 49.4), (-7.8, 49.4), PD, 2., .35, 4, isi='sembako'); g.orang(-4.6, 47., PD, -90, 'wanita1', 'Diam', (.86, .40, .06), (.05, .05, .07)); g.layar((3, 14.2), (-3, 14.2), PD + 1.6, PD + 2.7, (.12, .40, .62)) if 0 else g.layar((2.2, 21.), (-2.2, 21.), PD + 1.4, PD + 2.6, (.12, .40, .62)); g.kotak('d_polos', -2.4, 20.7, 2.4, 20.98, PD, PD + 2.8, (.30, .34, .38), padat=True)
        g.tegak('d_nyala', (-7.8, 47.4), (-7.8, 48.6), PD + .3, PD + 1.9, (.5, .8, .95)); makan(g, (-5.6, -1.8), (70, 73), PD, (.78, .62, .42))
    with g.di('dalam_k2'):
        g.lantai(-6.95, 15.05, 6.95, 23.95, TD + .012, 'd_ubin2', (.60, .66, .70), pijak=False); g.langit(-6.95, 15.05, 6.95, 23.95, TD + 2.78, 'd_polos', (.88, .89, .88)); g.kotak('d_polos', -5.4, 15.5, 5.4, 16.4, TD, TD + .98, (.36, .42, .46), padat=True, Ca=(.20, .24, .28)); [g.kotak('d_nyala', x, 15.8, x + .7, 16.2, TD + .98, TD + 1.0, c) for x, c in ((-4.8, (.2, .8, .5)), (-3.4, (.9, .6, .1)), (-1.9, (.2, .6, .9)), (1.4, (.2, .8, .5)), (2.8, (.9, .3, .1)), (4., (.3, .6, .9)))]; g.lampu_plafon(0, 20, TD + 2.76, 1.4, .3)
        W_ = lambda t: [*g.lok(.42 * np.cos(t), 16.7), TD + 1.15 + .42 * np.sin(t)]; g.J.pipa(g.sim, 'd_kayu', [W_(t) for t in np.linspace(0, 2 * np.pi, 15)], .035, 5, (.40, .22, .10, 1)); [g.J.pipa(g.sim, 'd_kayu', [W_(t), W_(t + np.pi)], .02, 4, (.40, .22, .10, 1)) for t in (0, np.pi / 3, 2 * np.pi / 3)]; g.meja(-5., 21.6, 1.8, 1., TD, .8, KAYU2); [g.kursi(s * 2.6, 17.6, TD, -90, HTM, .6) for s in (-1, 1)]
    g.orang(0, 17.4, TD, -90, 'bapak', 'Diam', (.93, .93, .92), (.93, .93, .92)); g.orang(3.6, 18.4, TD, -120, 'pria1', 'Telepon', (.93, .93, .92), (.05, .07, .14)); [g.orang(x, y, h, a, 'pria2', 'Pinggang', (.90, .42, .06), (.10, .14, .26), helm=KNG) for x, y, h, a in ((5.6, 3.4, KD, -90), (-4.8, 30, KD, -90))]
    berdiri(g, ((-9., 20 - 8.4, 180, 'Tunggu'), (9., 24, 0, 'Hp'), (3, 88, 90, 'Diam'), (-3, 89, 90, 'Ngobrol'), (-2.1, 89.2, 170, 'Ngobrol'), (-9.1, 60, 180, 'Tunggu')), PD); berdiri(g, ((0, 72, 90, 'Diam'), (1.1, 72.3, 160, 'Ngobrol'), (-6, 50, 180, 'Hp'), (5, 30, 0, 'Tunggu'), (2, 27, 200, 'Telepon')), TD)
    [g.kendara(x, y, 90, j, KD) for x, y, j in ((-4.3, 60, 'truk'), (0, 62, 'tronton'), (4.2, 64, 'bus'), (-4.3, 74, 'mpv'), (4.2, 76, 'hatch'), (-4.3, 82, 'mpv'), (0, 78, 'pikap'), (4.2, 84, 'sedan'))]
    [g.lampu(x, y, z, (1, .95, .85), 9., .9) for x, y, z in ((0, 3, 4.), (-9, 30, PD + 2.2), (9, 60, PD + 2.2), (0, 84, PD + 3))]
def pelabuhan(g):
    K = lambda s, n: (s + 83, n - 80); BT, BB = (.92, .92, .90), (.06, .30, .52); KG = (.95, .74, .08)
    with g.di('luar'):
        g.datar('aspal', -100.8, -77.8, 100.8, -46, .03); g.datar('aspal', 18.5, -46, 100.8, -22.4, .03); g.datar('polos', -100.8, -46, 17, -44.8, .035, (.70, .69, .66), .5); g.datar('polos', 17, -22.4, 100.8, -21.1, .035, (.70, .69, .66), .5); g.datar('polos', 17, -46, 18.5, -22.4, .035, (.70, .69, .66), .5)
        for x, y in [(x, -45.6) for x in np.arange(-96, 14, 11.)] + [(x, -22) for x in (22, 32, 42, 64, 76, 88, 98)]: silinder(g, x, y, .03, .55, .2, KG, 8); silinder(g, x, y, .55, .72, .32, KG, 8); g.tabrak([(x - .3, y - .3), (x + .3, y - .3), (x + .3, y + .3), (x - .3, y + .3)], 0, 1.1)
        for x in np.arange(-98, 16, 5.5): g.kotak('polos', x - .5, -44.6, x + .5, -44.1, -1.6, -.1, (.10, .10, .11), .5)
        for x in [*np.arange(20, 46, 5.), *np.arange(62, 100, 5.)]: g.kotak('polos', x - .5, -21.1, x + .5, -20.6, -1.6, -.1, (.10, .10, .11), .5)
        # jalur antre dan panah ke kapal
        for y in (-72, -68, -64, -60, -56, -52): [g.datar('polos', x, y - .08, x + 5, y + .08, .045, (.92, .92, .90)) for x in np.arange(-94, 26, 9.)]
        for k in range(4): y = -46 + k * 4.4; [g.datar('polos', 52.7, y, 53.3, y + 2, .045, (.92, .92, .9)), g.q('polos', [(52.2, y + 2, .045), (53.8, y + 2, .045), (53, y + 3.2, .045), (53, y + 3.2, .045)], C=(.92, .92, .9))]
        [g.datar('polos', x - .08, -48, x + .08, -28, .045, KG) for x in (47.8, 58.2)]; g.datar('polos', 47.8, -28.2, 58.2, -27.8, .045, (.92, .92, .9))
        # loket kendaraan
        g.kotak('polos', 78, -66, 88, -35, 5.3, 6.3, BT, .5, bawah=True); g.kotak('polos', 77.8, -66.2, 88.2, -34.8, 5.6, 6., BB, .5); g.tanda('PELABUHAN MERAK', (88.3, -64), (88.3, -44), 6.3, 8.5, BB, tebal=.1, u=128); g.tanda('SELAMAT DATANG', (77.7, -44), (77.7, -64), 6.3, 8.3, BB, tebal=.1, u=64)
        for i, y in enumerate((-64.6, -57.2, -49.8, -42.4, -36.2)):
            g.kotak('polos', 78.4, y - .5, 87.6, y + .5, 0, .22, KG, .5, padat=False); [g.kotak('polos', x - .2, y - .2, x + .2, y + .2, 0, 5.3, BT, .5, atas=False, padat=True) for x in (79, 87)]
            if 0 < i < 4:
                with g.geser(83, y, 90): kios(g, 1.7, 2.6, 2.6, BT, BB, 'LOKET', i != 2)
            if i < 4: g.tanda(['MOTOR', 'MOBIL', 'BUS', 'TRUK'][i], (88.25, y + 1.6), (88.25, y + 5.6), 4.5, 5.3, (.06, .44, .24), tebal=.05, u=32); pipa(g, [(80.2, y + .6, 1.), (80.4, y + 3.2, 3.8)], .05, (.9, .2, .1), 5)
        # menara pandu, gudang kecil, lampu sorot
        g.kotak('polos', -70, -77.6, -58, -76.6, 0, 3., BT, .5) if 0 else None; silinder(g, -88, -50, 0, 13, 1.6, BT, 12, 1.4, padat=True); g.kotak('polos', -91.4, -53.4, -84.6, -46.6, 13, 13.4, BB, .5, bawah=True); silinder(g, -88, -50, 13.4, 16, 2.7, (.12, .24, .32), 8, 3.1, False); silinder(g, -88, -50, 16, 16.5, 3.6, BT, 8); pipa(g, [(-88, -50, 16.5), (-88, -50, 21)], .1, (.8, .1, .08), 5); g.tanda('MENARA PANDU', (-85.8, -48.3), (-90.2, -48.3), 9.5, 10.6, BB, tebal=.05, u=48) if 0 else None
        for x, y in ((-60, -48), (-20, -48), (24, -26), (70, -27), (96, -30)): pipa(g, [(x, y, 0), (x, y, 14)], .2, (.62, .64, .66), 7); g.kotak('polos', x - 1.3, y - .3, x + 1.3, y + .3, 13.8, 14.4, (.88, .88, .82), .5, bawah=True); g.datar('d_nyala', x - 1.2, y - .25, x + 1.2, y + .25, 13.79, (1, .95, .8), 1., True); g.tabrak([(x - .25, y - .25), (x + .25, y - .25), (x + .25, y + .25), (x - .25, y + .25)], 0, 4)
        for i, (x, c) in enumerate(((-40, (.70, .20, .10)), (-33.6, (.10, .32, .56)), (-27.2, (.16, .44, .28)), (-37, (.86, .56, .10)), (-30.4, (.60, .60, .62)))): h = 0 if i < 3 else 2.6; g.kotak('seng', x - 3, -50.6, x + 3, -48.2, h, h + 2.55, c, .3, padat=h == 0)
        g.tanda('DERMAGA EKSEKUTIF', (62, -23.), (76, -23.), 3.2, 4.8, BB, tebal=.1, u=64, dua=True); [g.kotak('polos', x - .12, -23.1, x + .12, -22.9, 0, 3.2, BT, .5, padat=True) for x in (63, 75)]
    [g.lampu(x, y, 9., (1, .86, .62), 26., 7.) for x, y in ((-60, -50), (-20, -50), (24, -30), (70, -31), (96, -34), (53, -34))]
    [g.kendara(x, y, 0, j) for x, y, j in ((-80, -70, 'tronton'), (-66, -70, 'truk'), (-52, -70, 'tronton'), (-38, -70, 'truk'), (-20, -70, 'tronton'), (-84, -62, 'bus'), (-70, -62, 'bus'), (-50, -62, 'pikap'), (-42, -62, 'mpv'), (-34, -62, 'hatch'), (-26, -62, 'mpv'), (-10, -62, 'truk'), (92, -54, 'truk'))]; [g.kendara(-6 + i * 1.1, -54, 90, ['matic', 'bebek', 'sport', 'matic'][i % 4]) for i in range(9)]
    for x, y, a, j, m, hl in ((46.4, -29, 90, 'pria1', ORANYE, KNG), (60, -31, 180, 'bapak', ORANYE, PTH), (90, -46, 0, 'pria2', KERJA, KNG), (-58, -66, 40, 'pria1', ORANYE, KNG)): g.orang(x, y, .03, a, j, 'Pinggang', *m, helm=hl)
    berdiri(g, ((-52, -66.2, 180, 'Ngobrol'), (-45, -58.8, 90, 'Hp'), (-28, -59.5, 0, 'Telepon'), (30, -24, 90, 'Tunggu'), (31.2, -23.8, 110, 'Diam')), .03)
    with g.geser(53., -21.): feri(g)
    lorong(g, (37, -80, H1), (37, -13, PD), 3.2, [(19.6, 0), (43., 0), (65, -4)], warna=BB)
    with g.di('luar'):   # ujung jembatan ke pintu kapal
        g.kotak('polos', 35.4, -13, 43.2, -9, PD - .5, PD, BB, .5, bawah=True, Ca=(.66, .68, .70)); g.kotak('polos', 35.2, -13.2, 43.4, -8.8, PD + 3., PD + 3.25, (.84, .88, .92), .5, bawah=True); [(g.q('kaca_ruang', [(*a, PD), (*b, PD), (*b, PD + 3), (*a, PD + 3)]), g.tabrak([a, b], PD - .4, PD + 3, False), g.tegak('polos', a, b, PD, PD + .3, BB, .5), g.tegak('polos', b, a, PD, PD + .3, BB, .5)) for a, b in (((35.4, -9), (35.4, -13)), ((43.2, -9), (35.4, -9)), ((38.6, -13), (43.2, -13)))]; g.kotak('polos', 41.2, -11.6, 42., -10.4, -4, PD - .5, BT, .5); g.tanda('SELAMAT BERLAYAR', (38.8, -13.05), (43., -13.05), PD + 2.3, PD + 2.9, BB, tebal=.03, u=32)
    g.pijak(35.4, -13, 43.4, -9, PD); g.LANGIT.append([r2(v) for p in ((35.4, -13), (43.2, -13), (43.2, -9), (35.4, -9)) for v in g.lok(*p) * [1, -1]] + [PD + 3.])
    g.titik('masuk', 70, -46, .03, 180); g.titik('kapal', 53, -30, .03); g.titik('geladak', 53, -4, KD); g.titik('penumpang', 50, 0, PD); g.titik('anjungan', 53, 13, TD, 90); g.titik('atas_kapal', 53, 8.5 + 20, TD, 110)
    with g.geser(53., -21.): g.ruangan('geladak mobil', -7.6, 30, KD); g.ruangan('buritan mobil', 0, 88.5, KD); g.ruangan('kursi kapal', 3.4, 42, PD); g.ruangan('haluan', 0, 6, PD); g.ruangan('buritan', 0, 84, PD); g.ruangan('geladak atas', 0, 50, TD); g.ruangan('anjungan', 0, 20, TD)
    g.ruangan('dermaga', 30, -30, .03)
def kapal_lain():
    """kapal feri sederhana untuk pemandangan; maju ke +x, tengah di (0, 0)"""
    g = Gd('kapal', (0, 0), 90.)
    with g.geser(0, -46): feri(g, False, 'KMP KRAKAL JAYA', (.62, .12, .08))
    return g
