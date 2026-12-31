"""Rambut, kumis, dan jenggot tokoh: pita-pita helai yang tumbuh dari kulit kepala menurut arah sisiran, ditambah selubung tipis supaya tidak bolong."""
import numpy as np
from scipy.spatial import cKDTree
hal = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
sat = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
class Kepala:
    """V: titik badan (meter), N: arah keluar, B: titik badan dasar (dm) untuk letak baku, T: segitiga kepala"""
    def __init__(s, V, N, B, T): s.V, s.N, s.B, s.T = V, N, B, T; u = np.unique(T); s.u = u; s.t = cKDTree(V[u])
    def akar(s, bobot, n, r):   # n titik acak merata di daerah berbobot; bobot(B) -> 0..1
        A, B, C = (s.V[s.T[:, k]] for k in range(3)); L = np.linalg.norm(np.cross(B - A, C - A), axis=1); m = bobot(s.B[s.T].mean(1)); w = L * (m > .02); w /= w.sum(); i = r.choice(len(w), n * 2, p=w); a, b = r.uniform(0, 1, (2, n * 2)); t = a + b > 1; a[t], b[t] = 1 - a[t], 1 - b[t]; k = np.stack([1 - a - b, a, b], 1); f = lambda X: (X[s.T[i]] * k[..., None]).sum(1); p, q, nn = f(s.V), f(s.B), sat(f(s.N)); ok = r.uniform(0, 1, n * 2) < bobot(q); return p[ok][:n], q[ok][:n], nn[ok][:n]
    def luar(s, p, h):   # dorong titik supaya paling sedikit h di atas kulit
        d, i = s.t.query(p, k=3); w = 1 / (d + 1e-3); w /= w.sum(1, keepdims=True); v = s.u[i]; c = (s.V[v] * w[..., None]).sum(1); n = sat((s.N[v] * w[..., None]).sum(1)); e = ((p - c) * n).sum(1); return p + n * np.maximum(h - e, 0)[:, None], n
def _acak3(B, f, benih):
    q = np.random.default_rng(benih).uniform(0, 6.28, 9); return (np.sin(B[:, 0] * f + q[0]) * np.sin(B[:, 1] * f * 1.3 + q[1]) + np.sin(B[:, 1] * f * .8 + q[2] + B[:, 2] * f) * .7) * .6
def daerah(garis=0., samping=1., tutup=None):
    """kulit kepala berambut di badan dasar (dm): garis dahi, pelipis, cambang, tengkuk. Tepinya berangsur, tidak lurus. tutup: batas atas (di bawah topi)"""
    def f(B):
        x, y, z = np.abs(B[:, 0]), B[:, 1], B[:, 2]; n = _acak3(B, 7., 5) * .035 + _acak3(B, 19., 6) * .018; d = 8.10 + garis - .10 * hal(.10, .45, x) + .10 * hal(.0, .12, .12 - x) * 0 - .30 * hal(.50, .95, x); depan = .62 + .12 * hal(7.75, 7.35, y) * -1.6; t = 7.40 - 1.05 * hal(.45, -.25, z); m = np.where(z > depan + n, hal(-.07, .11, y - d + n), hal(-.05, .09, y - t + n)); kuping = np.hypot(y - 7.12, z - .28) < .40; m = np.where(kuping & (x > .75), 0, m) * np.where(y < 7.75, samping, 1.)
        return m if tutup is None else m * (y < tutup(z))
    return f
GAYA = {   # arah(B,x,y,z) , panjang (m), angkat, jatuh, banyak, lebar
 'rapi': dict(n=560, l=(.022, .052), angkat=.30, w=.017, jatuh=8, belah=.32),
 'cepak': dict(n=620, l=(.010, .016), angkat=.50, w=.012, jatuh=0),
 'depan': dict(n=600, l=(.018, .048), angkat=.38, w=.016, jatuh=6),
 'sisir': dict(n=560, l=(.020, .078), angkat=.42, w=.019, jatuh=10),
 'ikal': dict(n=900, l=(.022, .048), angkat=.9, w=.013, jatuh=2, ikal=.008),
 'gondrong': dict(n=700, l=(.09, .24), angkat=.35, w=.019, jatuh=16),
 'mullet': dict(n=650, l=(.022, .055), angkat=.5, w=.016, jatuh=9),
 'sebahu': dict(n=850, l=(.15, .26), angkat=.30, w=.022, jatuh=18, belah=.10),
 'cepol': dict(n=850, l=(.12, .20), angkat=.05, w=.020, jatuh=0, ikat=True),
 'ekor': dict(n=850, l=(.12, .20), angkat=.05, w=.020, jatuh=0, ikat=True),
 'tipis': dict(n=380, l=(.016, .030), angkat=.18, w=.013, jatuh=6)}
def _pita(P, N, w, r, kode, ujung=.45):
    """P (n, m, 3) garis tengah helai, N arah keluar; -> titik, segitiga, letak, warna"""
    n, m = P.shape[:2]; d = np.gradient(P, axis=1); s = sat(np.cross(sat(d), N)); k = np.linspace(0, 1, m)[None, :, None]; lb = np.asarray(w).reshape(-1, 1, 1) * (1 - (1 - ujung) * k ** 2.2) * .5; A = np.stack([P - s * lb, P + s * lb], 2); NN = np.stack([sat(N - s * .35), sat(N + s * .35)], 2); kol = r.integers(0, 4, n); U = np.stack([np.stack([(kol[:, None] + .04) * .25 * np.ones((1, m)), np.broadcast_to(k[..., 0], (n, m))], -1), np.stack([(kol[:, None] + .96) * .25 * np.ones((1, m)), np.broadcast_to(k[..., 0], (n, m))], -1)], 2)
    C = np.zeros((n, m, 2, 4)); C[..., 0] = r.uniform(0, 1, n)[:, None, None]; C[..., 1] = k[..., 0][..., None]; C[..., 2] = 1; C[..., 3] = kode; i = np.arange(n * m * 2).reshape(n, m, 2); a, b, c, e = i[:, :-1, 0], i[:, :-1, 1], i[:, 1:, 0], i[:, 1:, 1]; T = np.stack([np.stack([a, b, e], -1), np.stack([a, e, c], -1)], 2).reshape(-1, 3); return A.reshape(-1, 3), T, U.reshape(-1, 2), C.reshape(-1, 4), NN.reshape(-1, 3)
def rambut(K, gaya, r, garis=0., k=1., tutup=None):
    g = GAYA[gaya]; samping = {'mullet': .8}.get(gaya, 1.); p, B, n = K.akar(daerah(garis + .02, samping, tutup), int(g['n'] * (1. if tutup is None else .5)), r); x, y, z = B[:, 0], B[:, 1], B[:, 2]; m = 6 if g['l'][1] < .1 else 9; atas = hal(7.7, 8.25, y); L = (g['l'][0] + (g['l'][1] - g['l'][0]) * atas) * r.uniform(.8, 1.1, len(p)) * k; up = np.array([0, 1., 0]); ones = np.ones(len(x)); dpn = hal(.55, 1.2, z)
    turun = np.stack([0 * x, -ones, -.25 * ones], 1); pusar = np.stack([x * .9, 0 * x, z - .15], 1)
    if gaya in ('rapi', 'sebahu'): b = g['belah']; s = np.where(x > b, 1., -1.); d = np.stack([s * 1., .0 * x, .25 * dpn - .30], 1); d = d * atas[:, None] + turun * (1 - atas[:, None])
    elif gaya == 'sisir': d = np.stack([x * .4, .25 * dpn, -ones], 1) * atas[:, None] + (turun + [0, 0, -.8]) * (1 - atas[:, None])
    elif gaya in ('depan', 'cepak', 'tipis', 'mullet'): d = np.stack([x * .5 + .25, 0 * x, .9 * hal(-.4, .6, z) - .25], 1) * atas[:, None] + (turun + [0, 0, -.15]) * (1 - atas[:, None])
    elif gaya == 'ikal': d = r.normal(0, 1, (len(x), 3))
    elif gaya == 'gondrong': d = np.stack([np.sign(x + .02) * 1., -.1 * ones, -.3 * ones], 1)
    if g.get('ikat'):
        ik = {'cepol': np.array([0, 7.55, -.62]), 'ekor': np.array([0, 7.75, -.60])}[gaya]; pusat_b = cKDTree(K.B[K.u]).query(ik)[1]; I = K.V[K.u[pusat_b]] + K.N[K.u[pusat_b]] * .012; d = I - p; L = np.linalg.norm(I - p, axis=1) * 1.08 + .004
    d = d + r.normal(0, .16 if gaya != 'ikal' else 0, d.shape); d = sat(d - n * (d * n).sum(1, keepdims=True)); d = sat(d + n * g['angkat'] * (1 - .55 * (1 - atas))[:, None]); q = p - n * .001; P = [q]; Nn = [n]; dl = (L / (m - 1))[:, None]; u = r.uniform(0, 6.28, len(p)); lapis = r.uniform(.0015, .010 if gaya not in ('cepak', 'tipis') else .004, len(p)) * (.5 + .5 * atas)
    for i in range(1, m):
        t = i / (m - 1)
        if g.get('ikat'): d = sat(sat(I - q) * (.25 + .75 * t) + d * .55)
        elif g['jatuh']: d = sat(d + np.array([0, -1., 0]) * (g['jatuh'] * dl * (.4 + t)) - n * .10 * (g['jatuh'] > 0) * t)
        if g.get('ikal'): a = u + i * 1.9; b1 = sat(np.cross(n, [0.3, 1., .2])); b2 = np.cross(n, b1); d = sat(b1 * np.cos(a)[:, None] + b2 * np.sin(a)[:, None] + n * .35)
        q = q + d * dl; q, nn = K.luar(q, lapis * min(1., t * 2 + .2)); P.append(q); Nn.append(nn)
    P = np.stack(P, 1); Nn = np.stack(Nn, 1)
    if gaya in ('sebahu', 'gondrong'):   # helai yang lewat muka digeser ke samping
        h = K.V[K.u]; ym = np.percentile(h[:, 1], 45); mk = hal(ym + .075, ym + .045, P[..., 1]) * (P[..., 2] > np.percentile(h[:, 2], 55)); P[..., 0] = np.where(mk > .01, np.sign(P[..., 0] + 1e-4) * np.maximum(np.abs(P[..., 0]), .058 * mk), P[..., 0])
    bb = K.B[K.u][K.t.query(P.reshape(-1, 3))[1]].reshape(P.shape); muka = (bb[..., 1] < (7.72 if gaya in ('depan', 'mullet', 'ikal') else 7.86)) & (np.abs(bb[..., 0]) < .66) & (bb[..., 2] > .55); ok = ~muka[:, 1:].any(1); P, Nn, p = P[ok], Nn[ok], p[ok]   # helai yang jatuh ke muka dibuang
    X = [_pita(P, Nn, g['w'] * r.uniform(.8, 1.25, len(p)), r, 1.)]
    if g.get('ikat'):
        c = I + np.array([0, .004, -.022])
        if gaya == 'cepol':
            N_ = 260; i = np.arange(N_) + .5; f = np.arccos(1 - 2 * i / N_); th = np.pi * (1 + 5 ** .5) * i; nn = np.stack([np.cos(th) * np.sin(f), np.cos(f), np.sin(th) * np.sin(f)], 1); ax = np.array([.15, .35, -1.]); t1 = sat(np.cross(nn, ax)); Q = np.stack([c + sat(nn * np.cos(a) + t1 * np.sin(a)) * (.034 + .003 * np.sin(3 * a + i)[:, None]) * [1.05, 1., .82] for a in np.linspace(0, 1.3, 6)], 1); X.append(_pita(Q, sat(Q - c), .016 * np.ones(N_), r, 1., .7))
        else:
            N_ = 240; a = r.uniform(0, 6.28, N_); b = np.sqrt(r.uniform(0, 1, N_)) * .016; q = I + np.stack([np.cos(a) * b, np.sin(a) * b, -.004 * np.ones(N_)], 1); d = sat(np.stack([np.cos(a) * .3, .2 + .2 * np.sin(a), -np.ones(N_)], 1)); l = .26 * r.uniform(.75, 1.05, N_); Q = [q]
            for j in range(1, 9): d = sat(d + np.array([0, -1., 0]) * (12 * l[:, None] / 8) + np.stack([-q[:, 0] * 3, 0 * a, 0 * a], 1)); q = q + d * l[:, None] / 8; q[:, 2] = np.minimum(q[:, 2], I[2] - .012 - .01 * (np.sin(a) * .5 + .5)); Q.append(q)
            Q = np.stack(Q, 1); X.append(_pita(Q, sat((Q - Q.mean(0, keepdims=True)) * [1, 0, 1] + [0, 0, -.006]), .014 * np.ones(N_), r, 1.))
    return X
def jenggot(K, jenis, r):
    """kumis dan jenggot sebagai helai pendek; daerahnya sama dengan lukisan di kulit"""
    def m(B):
        x, y, z = np.abs(B[:, 0]), B[:, 1], B[:, 2]; bibir = np.hypot(x / .30, (y - 6.615) / .125) < 1; kum = (x < .36) & (y > 6.70 - .20 * x + .02) & (y < 6.89 - .16 * x) & (z > 1.3); dg = (x < .27) & (y < 6.42) & (y > 6.17) & (z > .75); sis = (x > .28) & (x < .43) & (y < 6.84) & (y > 6.3) & (z > 1.05); br = (y < 6.52 + .62 * np.maximum(x - .30, 0) + .06 * _acak3(B, 14., 3)) & (y > 6.16 + .42 * np.maximum(0, 1.05 - z)) & (z > .25); return ({'tipis': kum, 'tebal': kum, 'kambing': dg | kum, 'bulat': kum | dg | sis, 'brewok_t': br | kum, 'brewok': br | kum}[jenis] & ~bibir).astype(float)
    n, l, w = {'tipis': (110, .006, .004), 'tebal': (260, .012, .006), 'kambing': (300, .014, .006), 'bulat': (420, .011, .006), 'brewok_t': (600, .006, .005), 'brewok': (620, .012, .008)}[jenis]; p, B, nn = K.akar(m, n, r); d = np.stack([np.sign(B[:, 0]) * .45 * (B[:, 1] > 6.6) + B[:, 0] * .3, -np.ones(len(p)), 0 * p[:, 0]], 1) + r.normal(0, .18, p.shape); d = sat(sat(d - nn * (d * nn).sum(1, keepdims=True)) + nn * .38); L = l * r.uniform(.7, 1.15, len(p))[:, None]; P = []; q = p - nn * .0008
    for i in range(4): P.append(q); q = q + d * L / 3; d = sat(d - nn * .14 + [0, -.10, 0])
    return [_pita(np.stack(P, 1), np.repeat(nn[:, None], 4, 1), w * r.uniform(.8, 1.2, len(p)), r, 1.)]
# ---------------------------------------------------------------- potongan rambut tokoh utama (nama sama dengan pilihan di tukang pangkas)
# arah: maju, mundur, belah, berdiri, pusar (dari ubun-ubun keluar), acak; l: panjang di atas, s: panjang di samping (0 = dicukur)
P_ = {
 'cepak': dict(n=700, arah='maju', l=(.009, .013), s=.007, angkat=.5, w=.011),
 'pendek': dict(n=760, arah='maju', l=(.026, .052), s=.016, angkat=.42, w=.015, jatuh=7, kusut=.25),
 'undercut': dict(n=640, arah='mundur', l=(.045, .090), s=0, angkat=.55, w=.018, jatuh=9, batas=7.72),
 'crop': dict(n=820, arah='maju', l=(.014, .030), s=0, angkat=.55, w=.013, jatuh=4, batas=7.66, kusut=.35),
 'burst': dict(n=760, arah='berdiri', l=(.020, .044), s=.030, angkat=.9, w=.013, jatuh=2, kusut=.40, kuping=.62),
 'jambul': dict(n=700, arah='jambul', l=(.030, .078), s=.006, angkat=.75, w=.017, jatuh=5, batas=7.60),
 'sampir': dict(n=720, arah='belah', belah=.34, l=(.040, .072), s=.018, angkat=.36, w=.018, jatuh=9),
 'tengah': dict(n=760, arah='belah', belah=.0, l=(.070, .100), s=.026, angkat=.62, w=.018, jatuh=17),
 'mangkok': dict(n=900, arah='pusar', l=(.090, .150), s=.060, angkat=.32, w=.018, jatuh=10, potong=7.66, dahi=True),
 'jabrik': dict(n=520, arah='berdiri', l=(.030, .052), s=.014, angkat=1.4, w=.013, jatuh=0, kusut=.28, ujung=.10),
 'mohawk': dict(n=620, arah='berdiri', l=(.055, .080), s=0, angkat=2.2, w=.017, jatuh=0, kusut=.16, jalur=.20, ujung=.25),
 'ikal': dict(n=1000, arah='acak', l=(.026, .050), s=.018, angkat=.9, w=.012, jatuh=2, ikal=.45),
 'kribo': dict(n=2300, arah='acak', l=(.030, .044), s=.036, angkat=.9, w=.012, ikal=.6, tebal=.062),
 'mullet': dict(n=760, arah='maju', l=(.024, .050), s=.010, angkat=.5, w=.015, jatuh=8, tengkuk=.13),
 'gondrong': dict(n=820, arah='belah', belah=.02, l=(.17, .25), s=.16, angkat=.35, w=.019, jatuh=17, kusut=.10),
 'gimbal': dict(n=300, arah='belah', belah=.05, l=(.15, .22), s=.14, angkat=.55, w=.015, jatuh=15, kusut=.22, ujung=.9, tebal=.010),
 'cepol': dict(n=900, ikat=[(0, 7.55, -.62)], cepol=.034, w=.020),
 'jepit': dict(n=950, arah='belah', belah=.05, l=(.24, .33), s=.24, angkat=.25, w=.021, jatuh=18, jepit=True),
 'kuncir': dict(n=950, ikat=[(.60, 6.98, -.32), (-.60, 6.98, -.32)], ekor=.20, w=.020),
 'ekor': dict(n=900, ikat=[(0, 7.75, -.60)], ekor=.27, w=.020),
 'bob': dict(n=980, arah='belah', belah=.16, l=(.17, .23), s=.13, angkat=.34, w=.021, jatuh=17, potong=6.42),
 'poni': dict(n=950, arah='belah', belah=.0, l=(.26, .34), s=.24, angkat=.28, w=.021, jatuh=18, poni=True),
 'panjang': dict(n=950, arah='belah', belah=.10, l=(.32, .42), s=.30, angkat=.28, w=.022, jatuh=18),
 'gelombang': dict(n=1000, arah='belah', belah=.18, l=(.30, .38), s=.28, angkat=.42, w=.022, jatuh=14, ombak=.012),
 'sebahu': dict(n=950, arah='belah', belah=.10, l=(.19, .27), s=.17, angkat=.30, w=.022, jatuh=18)}
def rambut_p(K, gaya, r, k=1., tubuh=None, garis=.02, cewek=False):
    """-> daftar (titik, segitiga, letak, warna, arah permukaan). warna.b = seberapa boleh berayun. tubuh: (titik, arah) bahu dan baju supaya rambut panjang tidak menembus"""
    g = P_[gaya]; s0 = g.get('s', .02); batas = g.get('batas', 7.2); D0 = daerah(garis); X = []; tt = cKDTree(tubuh[0]) if tubuh else None; ymata = K.V[K.u][:, 1]; 
    def zona(B):
        x, y, z = np.abs(B[:, 0]), B[:, 1], B[:, 2]; m = D0(B)
        if s0 == 0: m = m * hal(batas - .06, batas + .04, y + .10 * hal(.2, -.8, z))
        if 'jalur' in g: m = m * hal(g['jalur'] + .05, g['jalur'] - .03, x)
        if 'kuping' in g: m = m * hal(g['kuping'] - .06, g['kuping'] + .06, np.hypot(y - 7.12, z - .15))
        return m
    p, B, n = K.akar(zona, int(g['n'] * (.66 if g.get('l', (0, 1))[1] > .12 or 'ikat' in g else .82)), r); x, y, z = B[:, 0], B[:, 1], B[:, 2]; N = len(p); satu = np.ones(N); atas = hal(7.55, 8.10, y); dpn = hal(.45, 1.15, z); L1 = g.get('l', (.1, .1)); L = np.where(atas > 0, s0 + (L1[0] + (L1[1] - L1[0]) * r.uniform(0, 1, N) - s0) * atas, s0) * r.uniform(.85, 1.08, N) * k; turun = np.stack([0 * x, -satu, -.2 * satu], 1); ujung = g.get('ujung', .45); ar = g.get('arah')
    if 'tengkuk' in g: L = np.where((z < -.05) & (y < 7.6), g['tengkuk'] * r.uniform(.7, 1.05, N), L)
    if ar == 'maju': d = np.stack([x * .4 + .22, 0 * x, 1.0 * hal(-.5, .5, z) - .15], 1)
    elif ar == 'mundur': d = np.stack([x * .25, .12 * dpn, -satu], 1)
    elif ar == 'jambul': d = np.stack([x * .2, .9 * dpn, -1.1 + .5 * dpn], 1); L = L * (.55 + .65 * dpn)
    elif ar == 'belah': b = g['belah']; sg = np.where(x > b, 1., -1.); d = np.stack([sg, 0 * x, .10 * dpn - .30], 1)
    elif ar == 'pusar': d = np.stack([x * 1.2, 0 * x, z + .30], 1)
    elif ar == 'berdiri': d = np.stack([x * .5, satu, .15 * z], 1)
    elif ar == 'acak': d = r.normal(0, 1, (N, 3))
    ik = g.get('ikat')
    if ik:
        I = np.array([K.V[K.u[c]] + K.N[K.u[c]] * .012 for c in cKDTree(K.B[K.u]).query(np.array(ik))[1]]); w_ = (x < 0).astype(int) if len(ik) > 1 else np.zeros(N, int); ke = I[w_]; d = ke - p; L = np.linalg.norm(ke - p, axis=1) * 1.07 + .004; m = 7
    else: d = d * atas[:, None] + turun * (1 - atas[:, None]) if ar not in ('acak', 'berdiri') else d; m = 5 if L.max() < .1 else (8 if L.max() < .2 else 10)
    lepas_ = np.zeros(N, bool)
    if g.get('jepit'):   # bagian atas ditarik ke belakang lalu dijepit
        a_ = (y > 7.62); c = cKDTree(K.B[K.u]).query([0, 7.85, -.55])[1]; J_ = K.V[K.u[c]] + K.N[K.u[c]] * .010; lepas_ = a_
    if g.get('poni'): pn = (z > .62) & (y > 7.86) & (np.abs(x) < .62); d = np.where(pn[:, None], np.stack([x * .35, 0 * x, satu], 1), d); L = np.where(pn, .078 * r.uniform(.85, 1.02, N) * k, L)
    else: pn = np.zeros(N, bool)
    ku = g.get('kusut', .15); d = d + r.normal(0, ku, d.shape); d = sat(d - n * (d * n).sum(1, keepdims=True)); ang = (.05 if ik else g.get('angkat', .3)) * (1 - .55 * (1 - atas)); d = sat(d + n * np.asarray(ang)[:, None]); q = p - n * .001
    if 'tebal' in g and ar == 'acak': q = p + n * (r.uniform(0, 1, N) ** .55 * g['tebal'] * k * (.45 + .55 * hal(7.0, 7.9, y)))[:, None]
    P = [q]; Nn = [n]; dl = (L / (m - 1))[:, None]; u = r.uniform(0, 6.28, N); lapis = r.uniform(.0015, g.get('tebal', .010) if ar != 'acak' else .010, N) * (.45 + .55 * atas) * (.4 if g.get('l', (1, 1))[1] < .02 else 1.); jt = g.get('jatuh', 0)
    for i in range(1, m):
        t = i / (m - 1)
        if ik: d = sat(sat(ke - q) * (.25 + .75 * t) + d * .55)
        elif jt:
            d = sat(d + np.array([0, -1., 0]) * (jt * dl * (.4 + t)) - n * .10 * t)
            if lepas_.any(): sasar = sat(J_ - q); jr = np.linalg.norm(J_ - q, axis=1); d = np.where((lepas_ & (P[-1][:, 2] > J_[2] + .012))[:, None], sat(sasar + d * .35), d)
        if g.get('ikal'): a = u + i * 1.9; b1 = sat(np.cross(n, [0.3, 1., .2])); b2 = np.cross(n, b1); d = sat(b1 * np.cos(a)[:, None] + b2 * np.sin(a)[:, None] + n * g['ikal'])
        q = q + d * dl
        if g.get('ombak'): q = q + np.cross(sat(d), nn if i > 1 else n) * (g['ombak'] * np.cos(t * 13. + u * .35) * .5 * t ** .4)[:, None]
        if not (g.get('tebal') and ar == 'acak'): q, nn = K.luar(q, lapis * min(1., t * 2 + .2))
        else: _, nn = K.luar(q, 0 * lapis)
        if tt is not None and L.max() > .12:
            dd, j = tt.query(q); a_ = tubuh[1][j]; e = ((q - tubuh[0][j]) * a_).sum(1); q = q + a_ * (np.maximum(.007 + lapis * .6 - e, 0) * (dd < .06))[:, None]; dekat = (hal(.05, .02, dd) * (q[:, 1] < K.V[K.u][:, 1].min() + .05))[:, None]; nn = sat(nn * (1 - dekat) + a_ * dekat)
        P.append(q); Nn.append(nn)
    P = np.stack(P, 1); Nn = np.stack(Nn, 1); lt = K.V[K.u]
    if 'potong' in g:   # ujungnya dipotong rata
        c = K.V[K.u][cKDTree(K.B[K.u][:, 1:2]).query([g['potong']], k=60)[1], 1].mean(); c = c + r.uniform(-.004, .004, N)[:, None]
        if gaya == 'mangkok': c = c - .022 * hal(.35, .75, np.abs(x))[:, None] - .030 * hal(.3, -.5, z)[:, None]
        P[..., 1] = np.maximum(P[..., 1], c)
    if L.max() > .12 and not ik:   # helai yang lewat muka digeser ke samping
        ym = np.percentile(lt[:, 1], 45); mk = hal(ym + .075, ym + .045, P[..., 1]) * (P[..., 2] > np.percentile(lt[:, 2], 55)) * ~pn[:, None]; P[..., 0] = np.where(mk > .01, np.sign(P[..., 0] + 1e-4) * np.maximum(np.abs(P[..., 0]), .060 * mk), P[..., 0])
    bb = K.B[K.u][K.t.query(P.reshape(-1, 3))[1]].reshape(P.shape); lim = 7.60 if g.get('dahi') else 7.66 if ar in ('maju', 'acak') else 7.80; lim = np.where(pn, 7.56, lim)[:, None]; muka = (bb[..., 1] < lim) & (np.abs(bb[..., 0]) < (.60 if cewek else .66)) & (bb[..., 2] > .55); ok = ~muka[:, 1:].any(1); P, Nn, p, L = P[ok], Nn[ok], p[ok], L[ok]
    def pita(P, Nn, w, uj):
        v, t, uv, c, nn = _pita(P, Nn, w, r, 1., uj); pj = np.linalg.norm(np.diff(P, axis=1), axis=2).cumsum(1); pj = np.concatenate([0 * pj[:, :1], pj], 1); c[:, 2] = np.repeat(np.clip((pj - .06) / .22, 0, 1).reshape(-1), 2); return v, t, uv, c, nn
    X.append(pita(P, Nn, g['w'] * 1.22 * r.uniform(.8, 1.25, len(p)), ujung))
    if ik:
        X[-1][3][:, 2] = 0
        for I_, bk in zip(I, ik):
            sx = np.sign(bk[0]); c = I_ + np.array([.010 * sx, .004, -.022])
            if 'cepol' in g:
                N_ = 260; i = np.arange(N_) + .5; f = np.arccos(1 - 2 * i / N_); th = np.pi * (1 + 5 ** .5) * i; nn = np.stack([np.cos(th) * np.sin(f), np.cos(f), np.sin(th) * np.sin(f)], 1); ax = np.array([.15, .35, -1.]); t1 = sat(np.cross(nn, ax)); Q = np.stack([c + sat(nn * np.cos(a) + t1 * np.sin(a)) * (g['cepol'] + .003 * np.sin(3 * a + i)[:, None]) * [1.05, 1., .82] for a in np.linspace(0, 1.3, 6)], 1); v = pita(Q, sat(Q - c), .016 * np.ones(N_), .7); v[3][:, 2] = 0; X.append(v)
            else:
                N_ = 240 if len(ik) == 1 else 170; a = r.uniform(0, 6.28, N_); b = np.sqrt(r.uniform(0, 1, N_)) * (.016 if len(ik) == 1 else .013); q = I_ + np.stack([np.cos(a) * b, np.sin(a) * b, -.004 * np.ones(N_)], 1); d = sat(np.stack([np.cos(a) * .3 + sx * .9, .2 + .2 * np.sin(a) - .5 * abs(sx), -np.ones(N_) * (1 - .4 * abs(sx))], 1)); l = g['ekor'] * r.uniform(.75, 1.05, N_); Q = [q]
                for j in range(1, 10):
                    d = sat(d + np.array([0, -1., 0]) * (13 * l[:, None] / 9) + np.stack([(I_[0] + sx * .012 - q[:, 0]) * 4, 0 * a, 0 * a], 1)); q = q + d * l[:, None] / 9; q = q.copy()
                    if sx == 0: q[:, 2] = np.minimum(q[:, 2], I_[2] - .012 - .01 * (np.sin(a) * .5 + .5))
                    if tt is not None: dd, jj = tt.query(q); a_ = tubuh[1][jj]; e = ((q - tubuh[0][jj]) * a_).sum(1); q = q + a_ * (np.maximum(.010 + .006 * np.sin(a) - e, 0) * (dd < .08))[:, None]
                    Q.append(q)
                Q = np.stack(Q, 1); X.append(pita(Q, sat((Q - Q.mean(0, keepdims=True)) * [1, 0, 1] + [sx * .004, 0, -.006]), .014 * np.ones(N_), .45))
    return X
