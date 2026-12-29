"""PT Lava Baja Nusantara (karangan): gerbang, kantor, pabrik peleburan, pabrik canai panas, gudang gulungan, tanur tiup, halaman."""
import numpy as np
from gedung import *
from gedung import KERJA, ORANYE, KNG, PTH, MRH, BRU, BIRU, silinder
BR, NYL, NYL2, KN, ABT, GLP = (.30, .33, .36), (1., .50, .14), (1., .72, .30), (.92, .66, .06), (.46, .48, .50), (.20, .21, .23)
def pipa(g, P, r, C, n=6): g.J.pipa(g.sim, 'd_polos' if g.sim[0] != 'l' else 'polos', [[*g.lok(x, y), z] for x, y, z in P], r, n, (*C, 1))
def rol(g, x, y0, y1, h, r, C, n=8): pipa(g, [(x, y0, h), (x, y1, h)], r, C, n)
def pijar(g, sim, L):
    """pantulan cahaya logam panas: warna titik di dekat sumber (x, y, h, kuat) dibuat jingga; hitungannya sekali di sini, bukan di HP"""
    S = [(*g.lok(x, y), h, k) for x, y, h, k in L]
    for (s, m), Q in g.J.d.items():
        if s != sim or m in ('d_nyala', 'kaca_ruang', 'tanda', 'bayang'): continue
        for i in range(len(Q[0])):
            P, N = np.asarray(Q[0][i], float), np.asarray(Q[1][i], float); C = np.array(Q[3][i], float); t = np.zeros(len(P))
            for x, y, h, k in S: v = np.array([x, h, -y]) - P; j = np.linalg.norm(v, axis=1) + 1e-6; t += k * np.clip((v * N).sum(1) / j * .75 + .25, 0, 1) / (1 + (j / 5.) ** 2)
            C[:, :3] = np.minimum(C[:, :3] + np.clip(t, 0, 1.1)[:, None] * np.array([.62, .26, .06]), 1.35); Q[3][i] = C
def garis(g, x0, y0, x1, y1, h, C=(.95, .74, .10)): g.datar('d_polos' if g.sim[0] != 'l' else 'polos', x0, y0, x1, y1, h, C)
def gulung(g, x, y, h, r=.85, w=1.3, C=(.52, .55, .58), a=0, n=14, nyala=False):
    """gulungan baja, porosnya searah sumbu x setempat sesudah diputar a derajat"""
    m = 'd_nyala' if nyala else ('d_polos' if g.sim[0] != 'l' else 'polos'); C = np.array(C, float); ri = r * .34
    with g.geser(x, y, a):
        t = np.linspace(0, 2 * np.pi, n + 1); z = h + r
        for i in range(n):
            (c0, s0), (c1, s1) = (np.cos(t[i]), np.sin(t[i])), (np.cos(t[i + 1]), np.sin(t[i + 1])); f = .72 + .28 * max(0, s0)
            g.q(m, [(-w / 2, r * c0, z + r * s0), (w / 2, r * c0, z + r * s0), (w / 2, r * c1, z + r * s1), (-w / 2, r * c1, z + r * s1)][::-1], C=C * f)
            for sg in (1, -1): Q = [(sg * w / 2, ri * c0, z + ri * s0), (sg * w / 2, r * c0, z + r * s0), (sg * w / 2, r * c1, z + r * s1), (sg * w / 2, ri * c1, z + ri * s1)]; g.q(m, Q if sg > 0 else Q[::-1], C=C * (.60 + .16 * (i % 2)))
        g.kotak(m, -w / 2 + .05, -ri, w / 2 - .05, ri, z - ri * .7, z + ri * .7, C * .22) if n > 10 else None
POSTER = [('PAKAI HELM\nDAN SEPATU', (.04, .24, .60), (1, 1, 1)), ('KERJA AMAN\nPULANG SELAMAT', (.06, .40, .22), (1, 1, 1)), ('AWAS\nFORKLIFT', (.95, .74, .06), (.08, .08, .08)), ('DILARANG\nMEROKOK', (.90, .90, .88), (.75, .06, .04)), ('TITIK KUMPUL\nDI HALAMAN', (.06, .40, .22), (1, 1, 1))]
def aula(g, x0, y0, x1, y1, H, tk, muka, sim, C=(.62, .68, .74), pita=BIRU, lantai=(.52, .53, .53), nama=None):
    """gedung pabrik berdinding seng; muka = {'b'|'t'|'d'|'k': [(s0, s1, tinggi)]} bukaan di sisi belakang(+y) / kiri(-x) / depan(-y) / kanan(+x), s dari kiri kalau dilihat dari luar"""
    S = {'d': ((x0, y0), (x1, y0)), 'k': ((x1, y0), (x1, y1)), 'b': ((x1, y1), (x0, y1)), 't': ((x0, y1), (x0, y0))}
    for k, (p, q) in S.items():
        L = np.hypot(q[0] - p[0], q[1] - p[1]); B = [(a, b, 0, t, 'lubang') for a, b, t in muka.get(k, ())]
        with g.di('luar'):
            g.dinding(p, q, 0, H, B, ('seng', C), None, .3, (.30, .33, .36)); d = np.subtract(q, p) / L; o = np.array([d[1], -d[0]]) * .2; g.tegak('polos', tuple(p + o), tuple(q + o), H * .74, H * .74 + 1.1, pita, .5); g.tegak('polos', tuple(p + o * .95), tuple(q + o * .95), H * .84, H * .84 + 1.3, (.12, .16, .20), .5)
            x = 0.
            for a, b, _, t, _ in [*sorted(B), (L, L, 0, 0, 0)]: (g.tegak('polos', tuple(p + d * x + o), tuple(p + d * a + o), 0, 1.3, (.52, .52, .50), .5) if a - x > .2 else None); x = b
            for a, b, _, t, _ in B: [g.kotak('polos', *(p + d * z + o * 1.6 - .14), *(p + d * z + o * 1.6 + .14), 0, t + .2, KN, .5) for z in (a - .15, b + .15)]
        with g.di(sim):
            g.dinding(p, q, 0, H, B, None, ('d_polos', (.64, .67, .70)), .3, tabrak=False); n = max(1, round(L / 7)); d2 = -o / .2; [g.kotak('d_polos', *(p + d * L * i / n + d2 * .35 - .2), *(p + d * L * i / n + d2 * .35 + .2), 0, H, (.36, .40, .45), atas=False) for i in range(n + 1) if not any(a - .3 < L * i / n < b + .3 for a, b, *_ in B)]
            x = 0.; dl = np.array(pita) * .55 + .12   # lis cat bawah, poster keselamatan, tabung pemadam
            for a, b, _, t, _ in [*sorted(B), (L, L, 0, 0, 0)]:
                if a - x > .4: g.tegak('d_polos', tuple(p + d * a + d2 * .165), tuple(p + d * x + d2 * .165), .1, 1.5, dl); g.tegak('d_polos', tuple(p + d * a + d2 * .17), tuple(p + d * x + d2 * .17), 1.5, 1.62, KN)
                x = b
            for i in range(n):
                z = L * (i + .5) / n
                if i % 2 or any(a - 1.6 < z < b + 1.6 for a, b, *_ in B): continue
                c = p + d * z + d2 * .19; k_ = POSTER[(i // 2 + 'dkbt'.index(k)) % len(POSTER)]; g.tanda(k_[0], tuple(c + d * 1.3), tuple(c - d * 1.3), 2.1, 3.5, k_[1], k_[2], .02, 64); e = c + d * 2.; g.kotak('d_polos', *(e - .09), *(e + .09), .9, 1.45, (.82, .06, .04))
            q0, q1 = p + d2 * .17, q + d2 * .17; g.tegak('d_nyala', tuple(q1), tuple(q0), H * .84, H * .84 + 1.1, (.66, .78, .90))
    with g.di('luar'): g.pelana(x0, y0, x1, y1, H, tk, 'seng_atap', (.70, .74, .78), .8, dinding=np.array(C) * .95); n = max(2, int((x1 - x0) / 14)); [g.kotak('polos', x0 + (i + .5) * (x1 - x0) / n - 2.2, (y0 + y1) / 2 - 1.3, x0 + (i + .5) * (x1 - x0) / n + 2.2, (y0 + y1) / 2 + 1.3, H + tk - .5, H + tk + 1.5, (.55, .60, .64), .5) for i in range(n)]
    with g.di(sim):
        g.pijak(x0, y0, x1, y1, .1); mx, my = int((x1 - x0) / 4), int((y1 - y0) / 4); [g.datar('d_polos', x0 + (x1 - x0) * i / mx, y0 + (y1 - y0) * j / my, x0 + (x1 - x0) * (i + 1) / mx, y0 + (y1 - y0) * (j + 1) / my, .1, np.array(lantai) * (1 + .03 * ((i + j) % 2))) for i in range(mx) for j in range(my)]; g.langit(x0, y0, x1, y1, H - .05, 'd_polos', (.40, .43, .47)); nx = max(2, round((x1 - x0) / 7))
        for i in range(nx + 1):
            x = x0 + (x1 - x0) * i / nx; x = min(max(x, x0 + .3), x1 - .3); g.kotak('d_polos', x - .12, y0, x + .12, y1, H - .5, H - .25, (.44, .24, .14), bawah=True, atas=False); g.kotak('d_polos', x - .12, y0, x + .12, y1, H - 1.9, H - 1.7, (.44, .24, .14), bawah=True); m = max(2, round((y1 - y0) / 4))
            for j in range(m): a, b = y0 + (y1 - y0) * j / m, y0 + (y1 - y0) * (j + 1) / m; z0, z1 = (H - 1.75, H - .4) if j % 2 else (H - .4, H - 1.75); pipa(g, [(x, a, z0), (x, b, z1)], .05, (.44, .24, .14), 4)
        for i in range(nx): [g.lampu_plafon(x0 + (x1 - x0) * (i + .5) / nx, y, H - .1, 3.2, .9) for y in (y0 + (y1 - y0) * f for f in (.2, .5, .8))]
        if nama: g.tanda(nama, ((x0 + x1) / 2 + 7, y1 - .4), ((x0 + x1) / 2 - 7, y1 - .4), H * .5, H * .5 + 1.6, BIRU, (1, 1, 1), .06, 64)
    for x in np.arange(x0 + 8, x1, 16): g.lampu(x, (y0 + y1) / 2, 4., (1, .9, .75), 9., .7)
def rel_derek(g, x0, x1, y0, y1, H):
    for y in (y0 + 1.0, y1 - 1.0): g.kotak('d_polos', x0 + .5, y - .25, x1 - .5, y + .25, H - 3.6, H - 3.0, (.80, .56, .06), bawah=True)
def canai(g):
    """pabrik canai panas: tungku pemanas -> meja rol -> kasar -> lima dudukan -> pendingin -> penggulung"""
    x0, x1, y0, y1, H = -20., 98., -54., -16., 17.; S = 'dalam_a'; Y = -37.
    aula(g, x0, y0, x1, y1, H, 3.4, {'d': [(24, 32, 6), (92, 100, 6)], 'b': [(56, 64, 6)], 't': [(14, 21, 6)]}, S, nama='HOT STRIP MILL')
    with g.di('luar'): g.tanda('PABRIK CANAI PANAS', (24, y0 - .3), (54, y0 - .3), 8.2, 11., (.92, .92, .90), BIRU, .12, 96); g.tanda('WAJIB HELM', (5.2, y0 - .3), (11.2, y0 - .3), 6.4, 7.6, (.04, .24, .60), tebal=.05, u=48)
    with g.di(S):
        rel_derek(g, x0, x1, y0, y1, H)
        g.kotak('d_bata', -14, Y - 7, 13, Y + 7, .1, 5.6, (.70, .42, .34), padat=True, Ca=(.40, .36, .33)); g.kotak('d_polos', -14.3, Y - 7.3, 13.3, Y + 7.3, 5.6, 6.1, (.34, .36, .40))
        for x in np.arange(-12, 13, 4.): [g.kotak('d_polos', x - .2, Y + s * 7.25 - .2, x + .2, Y + s * 7.25 + .2, .1, 6.6, (.26, .29, .33)) for s in (-1, 1)]; [g.tegak('d_nyala', *z, 1.5, 2.1, NYL) for z in (((x + 1.4, Y - 7.03), (x + 2.6, Y - 7.03)), ((x + 2.6, Y + 7.03), (x + 1.4, Y + 7.03)))]
        g.tegak('d_nyala', (13.04, Y - 2.6), (13.04, Y + 2.6), .7, 2.6, NYL2); g.kotak('d_polos', 13., Y - 3.4, 14., Y + 3.4, 2.7, 3.6, KN, bawah=True); pipa(g, [(-8, Y, 6.1), (-8, Y, H - 1)], 1.1, (.42, .38, .36), 12); g.tanda('TUNGKU PEMANAS 1200 C', (-9, Y - 7.32), (9, Y - 7.32), 4.0, 5.2, (.80, .12, .06), (1, .95, .7), .05, 48)
        # meja rol
        for s in (-1, 1): g.kotak('d_polos', 13.2, Y + s * 2.2 - .25, 88, Y + s * 2.2 + .25, .1, 1.05, (.30, .36, .34))
        g.datar('d_polos', 13.2, Y - 2, 88, Y + 2, .35, (.16, .17, .18)); [rol(g, x, Y - 2, Y + 2, .78, .17, (.58, .60, .62), 6) for x in np.arange(13.8, 82, .95)]; g.tabrak([(13, Y - 2.5), (90, Y - 2.5)], 0, 3., False); g.tabrak([(13, Y + 2.5), (90, Y + 2.5)], 0, 3., False)
        for i, x in enumerate((27., 43., 49., 55., 61., 67.)):   # dudukan canai
            t = 6.6 if i == 0 else 5.4; w = 1.5 if i == 0 else 1.1; c = (.16, .34, .56) if i else (.14, .42, .34)
            for s in (-1, 1): g.kotak('d_polos', x - w, Y + s * 3.1 - .55, x + w, Y + s * 3.1 + .55, .1, t, c); g.kotak('d_polos', x - w * .55, Y + s * 3.72 - .1, x + w * .55, Y + s * 3.72 + .1, 1., t - 1, np.array(c) * .75)
            g.kotak('d_polos', x - w, Y - 3.6, x + w, Y + 3.6, t, t + .9, c, bawah=True); [rol(g, x, Y - 2.5, Y + 2.5, z, r, (.66, .68, .70), 12) for z, r in ((1.42, .38), (2.45, .62))]; g.kotak('d_polos', x - .5, Y - 1., x + .5, Y + 1., 3.2, t, np.array(c) * .8, bawah=True); pipa(g, [(x, Y + 3.6, 1.4), (x, Y + 8.4, 1.4)], .16, STN, 8); g.kotak('d_polos', x - 1., Y + 8.4, x + 1., Y + 11.2, .1, 2.3, (.20, .42, .50), padat=True)
            if i: g.tanda(f'F{i}', (x - .5, Y - 3.68), (x + .5, Y - 3.68), 3.6, 4.5, (.95, .95, .93), (.1, .1, .1), .03, 48)
        for x in np.arange(71, 82, 2.2): g.kotak('d_polos', x - .15, Y - 2.6, x + .15, Y + 2.6, 2.6, 2.9, (.30, .50, .60), bawah=True); [pipa(g, [(x, Y + z, 2.6), (x, Y + z, 1.0)], .035, (.72, .84, .92), 4) for z in (-1.4, -.7, 0, .7, 1.4)]
        g.kotak('d_polos', 83.5, Y - 3.2, 89.5, Y + 3.2, .1, 1.3, (.24, .28, .32)); g.kotak('d_polos', 83.5, Y - 3.2, 84.1, Y + 3.2, 1.3, 4., KN); gulung(g, 86.8, Y, 1.3, 1.15, 2.2, NYL, 90, 16, True); g.tabrak([(83, Y - 3.3), (90, Y - 3.3), (90, Y + 3.3), (83, Y + 3.3)], 0, 4.)
        for i, x in enumerate((74., 78., 82., 86., 90., 94.)): gulung(g, x, -23.5, .1, 1.05, 2., (.62, .34, .24) if i < 2 else (.46, .47, .50), 90); gulung(g, x, -28., .1, 1.05, 2., (.44, .45, .48), 90) if i > 1 else None
        g.tabrak([(72.5, -24.7), (95.4, -24.7), (95.4, -22.3), (72.5, -22.3)], 0, 2.4); g.tabrak([(80.5, -29.2), (95.4, -29.2), (95.4, -26.8), (80.5, -26.8)], 0, 2.4)
        # jalur aman, pagar, jembatan silang + ruang kendali
        garis(g, x0 + .4, -48.4, x1 - .4, -48.25, .112); garis(g, x0 + .4, -46.4, x1 - .4, -46.25, .112); g.datar('d_polos', x0 + .4, -48.25, x1 - .4, -46.4, .106, (.20, .44, .32))
        for a, b in ((14, 33.4), (36.4, 82)): g.rel((a, -42.6, .1), (b, -42.6, .1), KN); g.tabrak([(a, -42.6), (b, -42.6)], 0, 1.3, False)
        g.tangga(34, 36, -51.2, -43.2, .1, 5.1, (.42, .44, .47), 'd_polos', Cr=KN); g.lantai(34, -43.2, 36, -29.4, 5.1, 'd_polos', (.42, .44, .47)); g.datar('d_polos', 34, -43.2, 36, -29.4, 4.96, (.3, .32, .34), 1., True)
        for x in (34, 36): b = -29.4 if x == 34 else -29.4; g.rel((x, -43.2, 5.1), (x, b, 5.1), KN); g.tabrak([(x, -43.2), (x, b)], 4.6, 6.3, False)
        [g.kotak('d_polos', x - .12, y - .12, x + .12, y + .12, .1, 5., (.34, .37, .41), atas=False) for x in (34, 36) for y in (-42.9, -31.4)]
        P = (22., 48., -29.4, -18.4); g.kotak('d_polos', P[0], P[2], P[1], P[3], 4.7, 5.08, (.36, .38, .42), bawah=True); g.lantai(P[0], P[2], P[1], P[3], 5.1, 'd_ubin2', (.80, .80, .78)); [g.kotak('d_polos', x - .25, y - .25, x + .25, y + .25, .1, 4.7, (.34, .37, .41), atas=False, padat=True) for x in (22.6, 35, 47.4) for y in (-28.8, -19)]
        lw = ('d_polos', (.76, .78, .80)); g.dinding((P[0], P[2]), (P[1], P[2]), 5.1, 8.2, [(.6, 11.4, .9, 2.4, 'jendela'), (12.1, 13.9, 0, 2.3, 'lubang'), (14.6, 25.4, .9, 2.4, 'jendela')], lw, lw, bingkai=(.2, .22, .25)); [g.dinding(a, b, 5.1, 8.2, (), lw, lw) for a, b in (((P[1], P[2]), (P[1], P[3])), ((P[1], P[3]), (P[0], P[3])), ((P[0], P[3]), (P[0], P[2])))]; g.kotak('d_polos', P[0] - .2, P[2] - .2, P[1] + .2, P[3] + .2, 8.2, 8.4, (.5, .53, .56), bawah=False); g.langit(P[0], P[2], P[1], P[3], 8.18, 'd_plafon'); g.tanda('RUANG KENDALI', (24, P[2] - .1), (33, P[2] - .1), 7.55, 8.15, BIRU, tebal=.03, u=48)
        for x in np.arange(24, 47, 3.4): (g.meja(x, -27.7, 2.6, .8, 5.1, .76, (.46, .50, .54), panel=True), [g.layar((x + z + .5, -27.95), (x + z - .4, -27.95), 5.98, 6.52, [(.10, .42, .30), (.12, .30, .55), (.55, .34, .08)][int(x + z * 3) % 3]) for z in (-.65, .55)], g.kursi(x, -26.8, 5.1, -90, HTM), g.lampu_plafon(x, -24, 8.18, 1.2, .3)) if abs(x - 35) > 1.8 else None
        g.layar((46, P[3] - .1), (24, P[3] - .1), 6.2, 7.8, (.10, .34, .48))
    [g.orang(x, -26.85, 5.1, -90, j, 'Sitting_Idle', *KERJA) for x, j in ((24, 'pria1'), (30.8, 'wanita2'), (41., 'bapak'))]; g.orang(37.5, -23., 5.1, 200, 'bapak', 'Ngobrol', (.85, .86, .86), (.08, .09, .14), helm=PTH); g.orang(36.4, -23.4, 5.1, 20, 'pria2', 'Ngobrol', *KERJA, helm=KNG)
    for x, y, a, j, m, b, hl in ((20, -47.3, 90, 'pria1', 'Pinggang', KERJA, KNG), (45, -44.2, 90, 'pria2', 'Diam', ORANYE, KNG), (46.2, -44.6, 150, 'bapak', 'Ngobrol', KERJA, PTH), (70, -44, 90, 'pria1', 'Tunggu', ORANYE, KNG), (92, -43, 180, 'pria2', 'Hp', KERJA, KNG), (52, -21, 200, 'pria1', 'Ngobrol', ORANYE, KNG), (51, -21.4, 20, 'pria2', 'Ngobrol', KERJA, BRU), (-17, -26, 0, 'bapak', 'Diam', ORANYE, MRH)): g.orang(x, y, .1, a, j, m, *b, helm=hl)
    g.gerak('bilah', (15, Y, 1.02), (80, Y, 1.02), w=2.6, t=16); g.gerak('derek', (4, (y0 + y1) / 2, H - 3), (78, (y0 + y1) / 2, H - 3), w=y1 - y0 - 2, t=46); g.gerak('uap', (76, Y, 2.), (76, Y, 2.), w=5)
    g.titik('canai', 30, -47.3, .1, 0); g.titik('kendali', 35, -25, 5.1, 200); g.ruangan('canai panas', 8, -50, .1); g.ruangan('canai timur', 94, -46, .1); g.ruangan('belakang tungku', -17, -24, .1); g.ruangan('jembatan silang', 35, -40, 5.1); g.ruangan('ruang kendali', 30, -24, 5.1); g.ruangan('ujung penggulung', 96, -34, .1); g.kendara(4, -23, 0, 'forklift')
def lebur(g):
    """pabrik peleburan: tanur listrik, ladel, mesin tuang lembaran"""
    x0, x1, y0, y1, H = -97., -42., -54., 2., 25.; S = 'dalam_b'; T = 5.2
    aula(g, x0, y0, x1, y1, H, 4., {'k': [(5, 13, 7), (40, 48, 7)], 'd': [(22, 30, 7)]}, S, (.60, .58, .56), (.62, .14, .08), (.44, .43, .42), 'PELEBURAN BAJA')
    with g.di('luar'): g.tanda('PABRIK PELEBURAN', (x1 + .3, -39), (x1 + .3, -16), 10, 13, (.92, .92, .90), (.62, .12, .06), .12, 96)
    with g.di(S):
        rel_derek(g, x0, x1, y0, y1, H)
        # panggung tanur
        g.kotak('d_polos', -97, -14, -60, 1.8, T - .4, T, (.38, .38, .40), bawah=True); g.pijak(-97, -14, -60, 1.8, T); [g.kotak('d_polos', x - .35, y - .35, x + .35, y + .35, .1, T - .4, (.34, .36, .40), atas=False, padat=True) for x in (-95, -84, -73, -61) for y in (-13.2, -1)]
        for a, b in (((-97, -14), (-86.6, -14)), ((-73.4, -14), (-60, -14)), ((-60, -14), (-60, -7.6)), ((-60, -5.4), (-60, 1.8))): g.rel((*a, T), (*b, T), KN); g.tabrak([a, b], T - .4, T + 1.3, False)
        with g.geser(-60, -6.5, -90): g.tangga(-1.1, 1.1, 9.0, 0., .1, T, (.42, .44, .46), 'd_polos', Cr=KN)
        cx, cy = -80., -8.5; silinder(g, cx, cy, 2.6, T + 2.2, 4.9, (.42, .30, .26), 20, 5.4, True); silinder(g, cx, cy, T + 2.2, T + 3.3, 5.6, (.52, .50, .48), 20, 2.6); g.tabrak([(cx + 6. * np.cos(a), cy + 6. * np.sin(a)) for a in np.arange(0, 6.2, np.pi / 5)], .0, T + 4)
        [silinder(g, cx + 1.25 * np.cos(a), cy + 1.25 * np.sin(a), T + 3., T + 9.5, .38, (.22, .22, .24), 10, mat='d_polos') for a in (.5, 2.6, 4.7)]; [silinder(g, cx + 1.25 * np.cos(a), cy + 1.25 * np.sin(a), T + 3.3, T + 3.7, .62, NYL2, 10, mat='d_nyala') for a in (.5, 2.6, 4.7)]; g.kotak('d_polos', cx - 1.8, cy - 1.8, cx + 8, cy + 1.8, T + 9.4, T + 10.4, (.70, .48, .10), bawah=True); g.kotak('d_polos', cx + 7, cy - 1, cx + 8.6, cy + 1, T, T + 10.4, (.34, .36, .40), padat=True)
        P = [(cx + 5.35 * np.cos(a), cy + 5.35 * np.sin(a)) for a in (-2.1, -1.04)]; g.tegak('d_nyala', P[0], P[1], T + .6, T + 1.8, NYL2); pipa(g, [(cx, cy + 0, T + 9), (cx - 3, cy + 6, H - 3)], 1.2, (.40, .38, .36), 12)
        # ceratan ke ladel
        pipa(g, [(cx, cy - 5.2, T - .2), (cx, cy - 6.6, T - .6), (cx, cy - 7.6, T - 1.8), (cx, cy - 8.0, 3.1)], .24, (1, .8, .4), 6) if 0 else g.J.pipa(S, 'd_nyala', [[*g.lok(cx + a, cy - b), z] for a, b, z in ((0, 5., T), (0, 6.4, T - .5), (0, 7.5, T - 1.6), (0, 8., 2.9))], .26, 6, (*NYL2, 1))
        lx, ly = cx, cy - 8.4; silinder(g, lx, ly, .75, 3.7, 1.75, (.40, .36, .34), 16, 2.05, False); silinder(g, lx, ly, 3.0, 3.05, 1.9, NYL2, 16, mat='d_nyala'); [g.kotak('d_polos', lx - 2.5, ly + s * 1.3 - .25, lx + 2.5, ly + s * 1.3 + .25, .35, .8, KN) for s in (-1, 1)]; [garis(g, lx - 9, ly + s * 1.3 - .07, lx + 12, ly + s * 1.3 + .07, .115, (.62, .62, .64)) for s in (-1, 1)]; g.tabrak([(lx - 2.6, ly - 2.2), (lx + 2.6, ly - 2.2), (lx + 2.6, ly + 2.2), (lx - 2.6, ly + 2.2)], 0, 4.)
        # mesin tuang: menara, untaian menyala, meja rol, lembaran
        mx = -90.; g.kotak('d_polos', mx - 4, -52.6, mx + 4, -46.6, 11.5, 12., (.40, .42, .46), bawah=True); [g.kotak('d_polos', mx + a * 3.6 - .3, y - .3, mx + a * 3.6 + .3, y + .3, .1, 11.5, (.34, .37, .41), atas=False, padat=True) for a in (-1, 1) for y in (-52.2, -47)]; silinder(g, mx, -49.6, 12.6, 15.6, 1.7, (.40, .36, .34), 16, 2.); silinder(g, mx, -49.6, 15.6, 15.64, 1.8, NYL2, 16, mat='d_nyala'); g.kotak('d_polos', mx - 1.9, -51, mx + 1.9, -48.2, 12., 12.6, KN)
        for x in (-1, 1):
            K = [(x * 1.4 + mx, -50.6 + 10.4 * (1 - np.cos(t)), 1.25 + 10.2 * (1 - np.sin(t))) for t in np.linspace(0, np.pi / 2, 9)]
            for a, b in zip(K[:-1], K[1:]): [g.q('d_nyala', Q, C=c) for w, c in ((.62, NYL),) for Q in ([(a[0] - w, a[1], a[2]), (a[0] + w, a[1], a[2]), (b[0] + w, b[1], b[2]), (b[0] - w, b[1], b[2])],)]
            g.kotak('d_nyala', mx + x * 1.4 - .62, -40.2, mx + x * 1.4 + .62, -28, 1.0, 1.25, NYL); g.kotak('d_polos', mx + x * 1.4 - .62, -26.6, mx + x * 1.4 + .62, -18.6, 1.0, 1.25, (.60, .22, .12))
        [rol(g, mx - 2.4 + 0, y, y, .8, .1, STN) if 0 else pipa(g, [(mx - 2.4, y, .82), (mx + 2.4, y, .82)], .15, (.52, .54, .56), 6) for y in np.arange(-40, -18, 1.1)]; [g.kotak('d_polos', mx + s * 2.6 - .2, -45, mx + s * 2.6 + .2, -17.6, .1, 1.3, (.30, .34, .36)) for s in (-1, 1)]; g.tabrak([(mx - 2.8, -46), (mx + 2.8, -46), (mx + 2.8, -17.5), (mx - 2.8, -17.5)], 0, 3.); g.tanda('MESIN TUANG', (mx + 4.05, -52.4), (mx + 4.05, -46.8), 9.8, 11.2, BIRU, tebal=.04, u=48)
        for i in range(3):
            for k in range(4 - i): x = -66 + i * 7.5; [g.kotak('d_polos', x - 2.6, -48 + z, x + 2.6, -46.4 + z, .3 + k * .32, .56 + k * .32, (.42 - .03 * k, .26, .22)) for z in (0, 4.)]
            g.tabrak([(x - 2.7, -48.2), (x + 2.7, -48.2), (x + 2.7, -42.2), (x - 2.7, -42.2)], 0, 1.7)
        # tumpukan besi tua + pagar jalur
        R = g.R; [g.kotak('d_polos', x, y, x + R.uniform(.5, 1.5), y + R.uniform(.4, 1.2), .1, .1 + max(.3, 2.3 - np.hypot(x + 54, y + 29) * .5) * R.uniform(.6, 1.1), np.array((.50, .34, .26)) * R.uniform(.6, 1.2)) for x, y in zip(R.uniform(-58, -50, 60), R.uniform(-33, -25, 60))]; g.tabrak([(-58.6, -33.6), (-49, -33.6), (-49, -24), (-58.6, -24)], 0, 2.6)
        for a, b in (((-74, -21), (-58.8, -21)), ((-74, -21), (-74, -34)), ((-86.6, -34), (-74, -34))): g.rel((*a, .1), (*b, .1), KN); g.tabrak([a, b], 0, 1.3, False)
        g.datar('d_polos', -62, -39.6, x1, -37.6, .106, (.20, .44, .32)); g.tanda('AWAS LOGAM PANAS', (-60.4, -21.1), (-66.4, -21.1), 1.3, 2.3, (.95, .74, .06), (.08, .08, .08), .03, 48, dua=True)
    for x, y, h, a, j, m, b, hl in ((-68, -11, T, 170, 'bapak', 'Pinggang', ORANYE, PTH), (-66.6, -11.6, T, 160, 'pria1', 'Diam', ORANYE, KNG), (-64, -36, .1, 120, 'pria2', 'Ngobrol', KERJA, KNG), (-65, -35.4, .1, -40, 'pria1', 'Ngobrol', ORANYE, KNG), (-46, -40, .1, 180, 'bapak', 'Diam', KERJA, MRH), (-83, -30, .1, 200, 'pria2', 'Pinggang', ORANYE, KNG), (-62, -18, .1, 150, 'pria1', 'Tunggu', KERJA, KNG)): g.orang(x, y, h, a, j, m, *b, helm=hl)
    g.gerak('percik', (cx, cy - 8.2, 3.2), (cx, cy - 8.2, 3.2), w=1.); g.gerak('derek', (-88, (y0 + y1) / 2, H - 3), (-50, (y0 + y1) / 2, H - 3), w=y1 - y0 - 2, t=60)
    g.titik('lebur', -64, -37, .1, 130); g.titik('tanur', -65, -10, T, 175); g.ruangan('peleburan', -48, -44, .1); g.ruangan('panggung tanur', -64, -11, T); g.ruangan('panggung ujung', -92, -11, T); g.ruangan('mesin tuang', -80, -44, .1); g.ruangan('peleburan utara', -46, -4, .1)
def gudang(g):
    x0, x1, y0, y1, H = -20., 98., -2., 34., 12.; S = 'dalam_c'
    aula(g, x0, y0, x1, y1, H, 3., {'d': [(56, 64, 6)], 'b': [(20, 28, 6), (90, 98, 6)], 't': [(14, 22, 6)]}, S, (.58, .66, .62), (.10, .36, .24), nama='GUDANG GULUNGAN')
    with g.di('luar'): g.tanda('GUDANG BAJA GULUNGAN', (x0 - .3, 22), (x0 - .3, 4), 7, 9.2, (.92, .92, .90), (.08, .32, .20), .1, 96)
    with g.di(S):
        rel_derek(g, x0, x1, y0, y1, H)
        for a, b in ((-15., 32.), (46., 92.)):
            for k, y in enumerate((3.4, 12.0, 20.0, 29.0)):
                n = 0
                for x in np.arange(a, b, 2.3):
                    c = np.array([(.60, .62, .64), (.50, .52, .55), (.44, .46, .50), (.62, .60, .54)][int(x * 1.7 + k) % 4]); gulung(g, x, y, .22, 1.05, 1.9, c, 90, 12); n += 1
                    if k in (0, 3) and x + 2.3 < b and int(x) % 5: gulung(g, x + 1.15, y, 1.98, 1.05, 1.9, c * .94, 90, 12)
                g.kotak('d_polos', a - 1.2, y - .5, a + n * 2.3 - 1.1, y - .3, .1, .3, (.35, .26, .16)); g.kotak('d_polos', a - 1.2, y + .3, a + n * 2.3 - 1.1, y + .5, .1, .3, (.35, .26, .16)); g.tabrak([(a - 1.2, y - 1), (a + n * 2.3 - 1.2, y - 1), (a + n * 2.3 - 1.2, y + 1), (a - 1.2, y + 1)], 0, 3.9 if k in (0, 3) else 2.3)
        g.datar('d_polos', x0 + .4, 14.6, x1 - .4, 17.2, .106, (.20, .44, .32)); [garis(g, x0 + .4, y, x1 - .4, y + .12, .112) for y in (14.5, 17.2)]; [garis(g, x, y0 + .4, x + .12, y1 - .4, .112) for x in (34.6, 43.4)]; g.meja(39, 31.5, 2.4, .8, .1, .8, (.50, .52, .54), panel=True); g.layar((39.8, 31.6), (39.1, 31.6), .95, 1.4)
    g.kendara(39, 9, 90, 'forklift', .1); g.kendara(39, 24, 90, 'tronton', .1); [g.orang(x, y, .1, a, j, m, *b, helm=h) for x, y, a, j, m, b, h in ((39, 32.4, -90, 'pria1', 'Diam', KERJA, KNG), (36, 25, 0, 'bapak', 'Pinggang', ORANYE, PTH), (10, 16, 180, 'pria2', 'Hp', KERJA, KNG), (70, 15.6, 90, 'pria1', 'Tunggu', ORANYE, KNG))]
    g.gerak('derek', (0, 16, H - 3), (80, 16, H - 3), w=34, t=52); g.titik('gudang', 38, 15.9, .1, 0); g.ruangan('gudang', 39, 4, .1); g.ruangan('gudang barat', -17, 16, .1); g.ruangan('gudang timur', 95, 16, .1)
def tanur(g):
    """tanur tiup setinggi 46 m di luar, tungku udara panas, cerobong, ban berjalan, tumpukan bijih"""
    with g.di('luar'):
        cx, cy = -72., 46.; KT = (.36, .22, .17); BS = (.34, .36, .40)
        g.kotak('polos', cx - 12, cy - 11, cx + 12, cy + 11, 0, 6.2, (.44, .42, .40), .5, padat=True); g.kotak('polos', cx - 12.4, cy - 11.4, cx + 12.4, cy + 11.4, 6.2, 6.8, BS, .5); [g.tegak('polos', (cx + a, cy - 11.05), (cx + a + 3.4, cy - 11.05), 1., 4.6, (.95, .40, .10) if a == -1.7 else (.16, .17, .18), .5) for a in (-9, -1.7, 5.6)]
        for a, b, r, r1 in ((6.8, 12, 5.0, 5.8), (12, 17, 5.8, 5.6), (17, 32, 5.6, 3.9), (32, 34.5, 3.9, 2.6), (34.5, 37, 2.6, 1.8)): silinder(g, cx, cy, a, b, r, KT, 18, r1)
        for z in (12, 18, 24, 30, 36):
            q = 6.9 - max(0, z - 17) * .09; g.kotak('polos', cx - q, cy - q, cx + q, cy + q, z, z + .22, BS, .5, bawah=True); c = [(cx - q, cy - q), (cx + q, cy - q), (cx + q, cy + q), (cx - q, cy + q)]; [g.rel((*c[i], z + .2), (*c[(i + 1) % 4], z + .2), KN, 4) for i in range(4)]
        for sx in (-1, 1):
            for sy in (-1, 1): pipa(g, [(cx + sx * 7.4, cy + sy * 7.4, 6.8), (cx + sx * 5.2, cy + sy * 5.2, 41)], .32, BS, 6)
        for z0, z1 in ((7, 18), (18, 30), (30, 41)):
            for i in range(4): f = lambda z: 7.4 - (z - 6.8) * .0643; s = [(-1, -1), (1, -1), (1, 1), (-1, 1)]; a, b = s[i], s[(i + 1) % 4]; pipa(g, [(cx + a[0] * f(z0), cy + a[1] * f(z0), z0), (cx + b[0] * f(z1), cy + b[1] * f(z1), z1)], .13, BS, 4)
        g.kotak('polos', cx - 5.6, cy - 5.6, cx + 5.6, cy + 5.6, 41, 41.4, BS, .5, bawah=True); [pipa(g, [(cx + s * 1.4, cy, 36), (cx + s * 3.2, cy, 44), (cx, cy, 47.5)], .55, KT, 8) for s in (-1, 1)]; pipa(g, [(cx, cy, 47.5), (cx + 12, cy + 14, 30), (cx + 14, cy + 20, 18)], .9, KT, 10); silinder(g, cx + 14, cy + 20, 5, 18, 2.8, KT, 14); silinder(g, cx + 14, cy + 20, 1.5, 5, .7, KT, 14, 2.8, False); [pipa(g, [(cx + 14 + a * 2.6, cy + 20 + b * 2.6, 0), (cx + 14 + a * 2.6, cy + 20 + b * 2.6, 8)], .2, BS, 5) for a in (-1, 1) for b in (-1, 1)]
        for i, y in enumerate((30, 39.5, 49)):   # tungku udara panas berkubah
            silinder(g, -91, y, 0, 27, 3.1, (.62, .63, .64), 16, tutup=False, padat=True); [silinder(g, -91, y, 27 + 3.1 * np.sin(a), 27 + 3.1 * np.sin(a + .39), 3.1 * np.cos(a), (.66, .67, .68), 16, 3.1 * np.cos(a + .39), a > 1.1) for a in (0, .39, .78, 1.17)]; [silinder(g, -91, y, z, z + .3, 3.3, BS, 16) for z in (9, 18)]; pipa(g, [(-88, y, 11), (cx - 5.5, y if i == 1 else cy + (y - cy) * .4, 11)], .7, (.55, .53, .50), 8)
        for x, y, t in ((-91, 62, 52), (-54, 66, 44)):   # cerobong merah putih
            for k in range(8): z0, z1 = t * k / 8, t * (k + 1) / 8; r = lambda z: 2.3 - z / t * 1.0; silinder(g, x, y, z0, z1, r(z0), (.86, .84, .80) if k % 2 else ((.70, .12, .08) if k > 3 else (.60, .58, .56)), 14, r(z1), k == 7, k == 0)
            g.gerak('asap', (x, y, t), (x, y, t), w=2.6)
        P0, P1 = (-46., 100.), (cx, cy); L = [(P0[0] + (P1[0] - P0[0]) * f, P0[1] + (P1[1] - P0[1]) * f, 3 + 36 * f) for f in np.linspace(0, 1, 9)]   # ban berjalan miring
        for a, b in zip(L[:-1], L[1:]):
            d = np.array([b[0] - a[0], b[1] - a[1]]); d /= np.hypot(*d); o = np.array([-d[1], d[0]]) * 1.5; Q = lambda s, h: [(a[0] + s * o[0], a[1] + s * o[1], a[2] + h), (b[0] + s * o[0], b[1] + s * o[1], b[2] + h)]; A0, A1, B0, B1 = Q(-1, 0), Q(-1, 2.6), Q(1, 0), Q(1, 2.6)
            g.q('seng', [A0[0], A0[1], A1[1], A1[0]], [(0, 1), (3, 1), (3, 0), (0, 0)], (.50, .56, .62)); g.q('seng', [B0[1], B0[0], B1[0], B1[1]], [(0, 1), (3, 1), (3, 0), (0, 0)], (.50, .56, .62)); g.q('seng', [A1[0], A1[1], B1[1], B1[0]], [(0, 1), (3, 1), (3, 0), (0, 0)], (.60, .64, .68)); g.q('polos', [A0[1], A0[0], B0[0], B0[1]], C=(.3, .3, .32))
        for x, y, z in L[1:-2:2]: [pipa(g, [(x + s * 1.6, y + s, 0), (x + s * .8, y + s * .5, z)], .22, BS, 5) for s in (-1, 1)]
        for x, y, r, h, c in ((-88, 84, 9.5, 6.5, (.34, .19, .13)), (-70, 92, 8.5, 5.6, (.13, .13, .14)), (-84, 100, 6.5, 4.4, (.52, .47, .40))): silinder(g, x, y, 0, h * .55, r, c, 16, r * .55, False, True); silinder(g, x, y, h * .55, h, r * .55, np.array(c) * 1.08, 16, .3)
        g.gerak('api', (-54, 82, 30), (-54, 82, 30), w=1.6); pipa(g, [(-54, 82, 0), (-54, 82, 30)], .42, BS, 8); [pipa(g, [(-54 + a * 4, 82 + b * 4, 0), (-54, 82, 26)], .08, BS, 4) for a, b in ((1, 0), (-.5, .87), (-.5, -.87))]
        [g.kotak('d_nyala', cx + a * 5.4 - .25, cy + b * 5.4 - .25, cx + a * 5.4 + .25, cy + b * 5.4 + .25, z, z + .4, (1, .82, .5)) for z in (15.6, 21.6, 27.6, 33.6, 39.6) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; [g.kotak('d_nyala', x - .3, y - .3, x + .3, y + .3, z, z + .6, (1, .10, .06)) for x, y, z in ((cx, cy, 48.2), (-91, 62, 52), (-54, 66, 44))]; g.lampu(cx, cy - 16, 8., (1, .5, .2), 18., 4.)
        for x, y in ((64, 76), (84, 76)):   # menara pendingin air
            z = [(0, 9.), (6, 7.8), (13, 6.6), (19, 6.3), (24, 6.9)]; [silinder(g, x, y, a[0], b[0], a[1], (.70, .69, .66), 20, b[1], False, a[0] == 0) for a, b in zip(z[:-1], z[1:])]; silinder(g, x, y, 22.4, 22.5, 6.5, (.20, .22, .24), 20); g.gerak('asap', (x, y, 24), (x, y, 24), w=6., putih=1)
        for i in range(5): pipa(g, [(-40 + i * .9 - 2, 6 + i * 0, 7.2 + (i % 2) * .8), (-40 + i * .9 - 2, 104, 7.2 + (i % 2) * .8)], .26, [(.62, .60, .20), (.55, .57, .60), (.20, .45, .30), (.62, .60, .56), (.60, .22, .14)][i], 6)   # jembatan pipa
        [(g.kotak('polos', -43.2, y - .2, -37, y + .2, 6.4, 6.8, BS, .5, bawah=True), g.kotak('polos', -43, y - .2, -42.6, y + .2, 0, 6.4, BS, .5, padat=True), g.kotak('polos', -37.6, y - .2, -37.2, y + .2, 0, 6.4, BS, .5, padat=True)) for y in np.arange(8, 105, 12)]
def baja(g):
    with g.di('luar'):
        g.datar('aspal', -36, -109.8, -24, 109, .03, k=1.); g.datar('aspal', -99, -68, 99, -58, .03); g.datar('aspal', -24, -14.5, 99, -3.5, .03); g.datar('aspal', -24, 36, 99, 50, .03); g.datar('aspal', -99, 4, -36, 14, .03); g.datar('paving', -99, 14, -45, 109, .025, (.62, .60, .58)); g.datar('paving', -24, 50, 99, 109, .025, (.80, .78, .75)); g.datar('paving', -24, -95, 99, -68, .03, (.92, .90, .87)); g.datar('paving', -99, -95, -36, -68, .03, (.92, .90, .87)); g.datar('paving', -99, -58, -36, 4, .025, (.7, .68, .66)); g.datar('paving', -24, -58, 99, 36, .024, (.7, .68, .66))
        g.datar('rumput', -99, -109.8, -38, -95, .05); g.datar('rumput', -22, -109.8, 99, -95, .05)
        [g.datar('polos', x - .08, y, x + .08, y + 3, .045, (.9, .9, .88)) for x in (-30,) for y in np.arange(-100, 106, 7.)]
    pagar_keliling(g, 200, 220, -30, 13., 'PT LAVA BAJA NUSANTARA', BIRU, (1, 1, 1), C=(.74, .75, .75), besi=(.14, .24, .36), sub='UTAMAKAN KESELAMATAN', T=2.2)
    with g.di('luar'):   # papan nama besar + tulisan taman
        g.kotak('polos', 14, -104.6, 44, -103.4, 0, 1.2, (.40, .41, .43), .5, padat=True); g.tanda('PT LAVA BAJA NUSANTARA', (14.5, -104.3), (43.5, -104.3), 1.2, 4.0, BIRU, (1, 1, 1), .2, 96, dua=True); g.kotak('polos', -24.6, -98.4, -24.2, -92, 0, 1.1, KN, .5) if 0 else None
        for x in np.arange(-94, 97, 11.): (g.benda(['palem', 'rindang_a', 'palem'][int(x) % 3], x, -100.5, .05, x * 7, .95) if not -42 < x < -16 and not 10 < x < 48 else None); (g.benda('perdu', x + 4, -102.5, .05, x, .9) if not -44 < x < -16 else None)
        for x in (15, 44): g.benda('palem', x + (3 if x > 20 else -3), -103.5, .05, x, .8)
    tiang_bendera(g, 47., -72.)
    with g.geser(-12, -86.): blok(g, 6, 2, ['admin', 'hrd', 'k3', 'admin', 'uks', 'kantin', 'rapat', 'direksi', 'komputer', 'rapat', 'admin', 'direksi'], 'kuliah', (.86, .87, .87), BIRU, atap=(.52, .62, .78), d=7.6)
    with g.geser(-95, -86.): blok(g, 6, 1, ['loker', 'kantin', 'kantin', 'loker', 'musala', 'k3'], 'kuliah', (.84, .85, .84), (.10, .36, .24), atap=(.52, .72, .62), d=7.6)
    g.lampu(-30, -88, 7., j=18., k=4.); [g.lampu(x, y, 7., (1, .80, .56), 19., 5.) for x, y in ((-30, -63), (-30, -30), (-30, 0), (-30, 40), (-30, 80), (40, -63), (85, -63), (40, -9), (85, -9), (20, 43), (70, 43), (-70, -63), (-60, 9), (20, 90), (70, 95), (-60, 80))]
    with g.di('luar'): [(pipa(g, [(x, y, 0), (x, y, 7.6)], .11, (.5, .52, .54), 6), g.kotak('polos', x - .5, y - .2, x + .5, y + .2, 7.5, 7.7, (.9, .88, .8), .5), g.datar('d_nyala', x - .45, y - .17, x + .45, y + .17, 7.49, (1, .9, .7), 1., True), g.tabrak([(x - .15, y - .15), (x + .15, y - .15), (x + .15, y + .15), (x - .15, y + .15)], 0, 3)) for x, y in ((-23, -30), (-23, 0), (-23, 40), (-23, 80), (40, -57), (85, -57), (40, -3.0), (85, -3.0), (20, 51), (70, 51), (-70, -57), (-60, 15), (20, 90), (70, 95))]
    lebur(g); canai(g); gudang(g); tanur(g); Y = -37.
    pijar(g, 'dalam_b', [(-80, -17, 4.2, 1.3), (-80, -8.5, 9., .9), (-90, -49.6, 16.2, .7), (-90, -46, 6, .7), (-90, -36, 1.6, .9), (-90, -30, 1.6, .7)]); pijar(g, 'dalam_a', [(14.6, Y, 1.8, 1.1), (18, Y, 1.4, .7), (86.8, Y, 2.6, .9)])
    with g.di('luar'):   # halaman produk
        for i in range(4):
            for k in range(3): x, y = -14 + i * 9., 62 + k * 9; [g.kotak('polos', x, y, x + 6.4, y + 2.2, .2 + z * .34, .46 + z * .34, np.array((.34, .28, .25)) * (1 - .06 * (z % 2)), .5) for z in range(2 + (i + k) % 4)]; g.tabrak([(x, y), (x + 6.4, y), (x + 6.4, y + 2.2), (x, y + 2.2)], 0, 2.2)
        for i in range(8): gulung(g, 28 + i * 2.5, 64, .05, 1.05, 1.8, (.52, .54, .57), 90, 12); gulung(g, 28 + i * 2.5, 69, .05, 1.05, 1.8, (.46, .48, .52), 90, 12)
        [g.tabrak([(26.6, y - 1), (47, y - 1), (47, y + 1), (26.6, y + 1)], 0, 2.2) for y in (64, 69)]
        [silinder(g, x, 98, 0, 9, 5.2, c, 18, padat=True) for x, c in ((60, (.82, .82, .80)), (74, (.82, .82, .80)), (88, (.70, .74, .78)))]; g.tanda('AIR', (58, 92.7), (62, 92.7), 5, 7, (.10, .36, .60), tebal=.1, u=64)
        for i, x in enumerate((0, 8, 16)): g.kotak('seng', x - 3, 98, x + 3, 104, 0, 3.4, (.24, .40, .58) if i % 2 else (.62, .28, .14), .3, padat=True)
    [g.kendara(56 + i * 3.1, -88.5, 90, ['mpv', 'hatch', 'sedan', 'mpv', 'pikap', 'hatch', 'mpv'][i]) for i in range(7)]; [g.kendara(56 + i * 1.1, -74, 90, ['matic', 'bebek', 'sport', 'matic', 'bebek'][i % 5]) for i in range(24)]; g.kendara(-40, -63, 0, 'truk') if 0 else None; [g.kendara(x, 43, a, 'tronton') for x, a in ((10, 0), (30, 0))]; g.kendara(54, 56, 90, 'forklift'); g.kendara(-54, 9, 180, 'truk'); g.kendara(78, 60, 0, 'pikap')
    for x, y, a, j, m, b, hl in ((-22, -90, 180, 'bapak', 'Diam', ((.05, .07, .14), (.04, .05, .09)), None), (-12, -71, 60, 'pria1', 'Ngobrol', KERJA, KNG), (-11, -70.2, -120, 'pria2', 'Ngobrol', KERJA, KNG), (-52, -73, 90, 'pria1', 'Hp', KERJA, KNG), (10, -73, 200, 'wanita2', 'Telepon', SERAGAM['batik'], None), (-22, 20, 180, 'pria2', 'Diam', ORANYE, KNG), (56, 52, -90, 'bapak', 'Tunggu', ORANYE, PTH), (-47, 20, 100, 'pria1', 'Pinggang', ORANYE, KNG), (24, 60, 0, 'pria2', 'Ngobrol', KERJA, KNG), (25, 60.5, 180, 'bapak', 'Ngobrol', ORANYE, PTH)): g.orang(x, y, .03, a, j, m, *b, helm=hl)
    g.titik('masuk', -30, -101, .03); g.titik('tanur_luar', -46, 12, .03, 130); g.ruangan('halaman belakang', 50, 56, .03); g.ruangan('kaki tanur', -56, 25, .03)
