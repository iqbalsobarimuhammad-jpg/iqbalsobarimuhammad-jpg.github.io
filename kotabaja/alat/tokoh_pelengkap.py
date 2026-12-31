"""Kacamata, peci, dan topi yang pas di kepala masing-masing tokoh. K = tokoh_rambut.Kepala, ukuran meter."""
import numpy as np
from scipy.spatial import cKDTree
from tokoh_rambut import sat, hal
def kisi(B, tutup=False):
    m, n = B.shape[:2]; i = np.arange(m * n).reshape(m, n); T = []; N = n if tutup else n - 1
    for a in range(m - 1):
        for b in range(N): c = (b + 1) % n; T += [[i[a, b], i[a, c], i[a + 1, c]], [i[a, b], i[a + 1, c], i[a + 1, b]]]
    return B.reshape(-1, 3), np.array(T)
def batang(P, r, s=6, tutup=False, atas=np.array([0, 1., 0]), pipih=1.):
    P = np.asarray(P, float); d = (np.roll(P, -1, 0) - np.roll(P, 1, 0)) if tutup else np.gradient(P, axis=0); d = sat(d); a = sat(np.cross(d, atas + [1e-4, 0, 2e-4])); b = np.cross(a, d); th = np.arange(s) * 2 * np.pi / s; R = np.stack([P + a * np.cos(t) * r * pipih + b * np.sin(t) * r for t in th], 1); V, T = kisi(np.concatenate([R, R[:1]]) if tutup else R, True); return V, T
def titik(K, x, y, z): return K.V[K.u[cKDTree(K.B[K.u]).query([x, y, z])[1]]]
def kacamata(K, mata, r, gaya, k):
    """mata: pusat bola mata kiri dan kanan. gaya: kotak, bulat, tipis, hitam -> daftar (titik, segitiga, kode warna)"""
    L = []; w, h, tebal, e = {'kotak': (.0255, .0175, .00125, 4.), 'bulat': (.0225, .0205, .00095, 2.2), 'tipis': (.0250, .0155, .00075, 3.2), 'hitam': (.0290, .0215, .0014, 3.2)}[gaya]; w, h = w * k, h * k; kode = 6 if gaya == 'tipis' else 5
    m = np.abs(np.array(mata)).mean(0); cx = m[0] + .0012; y0 = m[1] - .002 * k; alis = titik(K, .25, 7.52, 1.35); z0 = max(m[2] + r + .009 * k, alis[2] + .0035); z = lambda x: z0 - 1.9 * (np.abs(x)) ** 2 / k + 1.9 * cx * cx * .25
    for s in (1, -1):
        a = np.linspace(0, 2 * np.pi, 34, endpoint=False); x = s * cx + w * np.sign(np.cos(a)) * np.abs(np.cos(a)) ** (2 / e); y = y0 + h * np.sign(np.sin(a)) * np.abs(np.sin(a)) ** (2 / e) - .0; P = np.stack([x, y, z(x)], 1); V, T = batang(P, tebal * k, 6, True, np.array([0, 0, 1.])); L.append((V, T, kode))
        if gaya == 'hitam': c = P.mean(0); L.append((np.vstack([P, c]), np.array([[i, (i + 1) % 34, 34] for i in range(34)]), 5))
        kp = titik(K, s * .78, 7.36, .34); x1 = s * (cx + w); A = np.array([x1, y0 + h * .55, z(x1)]); B = kp + [s * .0035, .004, .004]; Q = np.array([A + (B - A) * t + np.array([s * .006, 0, 0]) * np.sin(np.pi * t) for t in np.linspace(0, 1, 9)]); Q[1:-1] = K.luar(Q[1:-1], .0022)[0]; Q = np.vstack([Q, B + [0, -.006, -.014], B + [-s * .003, -.020, -.021]]); V, T = batang(Q, tebal * 1.1 * k, 6, False, np.array([0, 1., 0]), .6); L.append((V, T, kode))
    a = np.linspace(-1, 1, 9); x = a * (cx - w); P = np.stack([x, y0 + h * .30 + .0035 * k * (1 - a * a), z(x) + .001 * (1 - a * a)], 1); V, T = batang(P, tebal * k, 6, False, np.array([0, 0, 1.])); L.append((V, T, kode)); return L
def lingkar(K, y_depan, y_belakang, n=48, lepas=.005):
    """garis lingkar kepala pada bidang miring (tinggi di ruang dasar, dm)"""
    a, b = titik(K, 0, y_depan, 1.4), titik(K, 0, y_belakang, -.9); P = K.V[K.u]; m = (a[1] - b[1]) / (a[2] - b[2]); d = P[:, 1] - (a[1] + m * (P[:, 2] - a[2])); q = P[np.abs(d) < .012]; q = q[np.abs(q[:, 0]) < np.percentile(np.abs(q[:, 0]), 96)]; c = np.array([0, 0, (q[:, 2].max() + q[:, 2].min()) / 2]); th = np.arange(n) * 2 * np.pi / n; u = np.arctan2(q[:, 0], q[:, 2] - c[2]); R = np.hypot(q[:, 0], q[:, 2] - c[2]); r = np.array([R[np.abs((u - t + np.pi) % (2 * np.pi) - np.pi) < .22].max(initial=0.) for t in th]); r = np.where(r < .04, np.median(r), r)
    r = np.maximum(r, r[(-np.arange(n)) % n]); s = np.convolve(np.r_[r[-6:], r, r[:6]], np.hanning(9) / np.hanning(9).sum(), 'same')[6:-6]; r = np.maximum(s, r * .985) + lepas; x = np.sin(th) * r; z = np.cos(th) * r + c[2]; return np.stack([x, a[1] + m * (z - a[2]), z], 1), c
def peci(K, k):
    A, c = lingkar(K, 7.93, 7.58, 48, .0045); tg = .088 * k; pus = A.mean(0); R = [A - [0, .001, 0]]
    for t in (0., .25, .5, .75, .94, 1.): q = pus + (A - pus) * [1 - .035 * t, 1, 1 - .02 * t]; q[:, 1] = A[:, 1] * (1 - t * .55) + t * .55 * pus[1] + tg * t - .003 * (t == 1.); q = q + (pus - q) * [.012 * (t == 1.), 0, .012 * (t == 1.)]; R.append(q)
    top = R[-1]
    for f in (.96, .72, .40, .02): q = pus + (top - pus) * [f, 1, .3 + .7 * f if f > .5 else f]; q[:, 1] = top[:, 1] * f + top[:, 1].mean() * (1 - f) - .010 * k * hal(1., .2, f); R.append(q)
    V, T = kisi(np.stack(R), True); V2, T2 = kisi(np.stack([A - [0, .001, 0], pus + (A - pus) * [.97, 1, .97] + [0, .02, 0]]), True); return [(V, T, 5), (V2, T2, 5)]
def topi(K, k, kode=1):
    A, c = lingkar(K, 7.90, 7.42, 48, .009); pus = A.mean(0); P = K.V[K.u]; atas = P[:, 1].max() + .017 * k; R = [A]; h = atas - A[:, 1]
    for t in np.linspace(.08, 1, 10): f = np.maximum(1 - t ** 3.4, 0) ** .45 if t < 1 else .02; q = pus + (A - pus) * [f, 1, f]; q[:, 1] = A[:, 1] + h * t; R.append(q)
    V, T = kisi(np.stack(R), True); L = [(V, T, kode)]; th = np.linspace(-1.02, 1.02, 25); n = len(A); i = th / (2 * np.pi) * n; F = lambda j: np.stack([np.interp(i, np.arange(-n, n), np.r_[A[:, m], A[:, m]]) for m in range(3)], 1); D = F(0); B = []
    for t in (0., .35, .7, 1.): l = .072 * k * np.clip(np.cos(th * 1.45), 0, 1) ** .55; B.append(D + np.stack([np.sin(th) * l * t * .25, -.010 * t * l / .072 / k - .010 * np.sin(th) ** 2 * t, l * t], 1) + [0, .003, 0])
    B = np.stack(B); at = np.concatenate([B, B[::-1] - [0, .003, 0]]); V, T = kisi(at); L.append((V, T, kode)); b = np.array([[0, atas + .001, pus[2]]]); return L
# ---------------------------------------------------------------- topi dan masker tokoh utama
def balik(K, k):
    """topi dipakai terbalik: lidahnya di tengkuk"""
    V0 = K.V; mn, mx = K.V[K.u][:, 2].min(), K.V[K.u][:, 2].max(); A, c = lingkar(K, 7.86, 7.60, 48, .009); pus = A.mean(0); P = K.V[K.u]; atas = P[:, 1].max() + .015 * k; h = atas - A[:, 1]; R = [A]
    for t in np.linspace(.08, 1, 10): f = np.maximum(1 - t ** 3.4, 0) ** .45 if t < 1 else .02; q = pus + (A - pus) * [f, 1, f]; q[:, 1] = A[:, 1] + h * t; R.append(q)
    V, T = kisi(np.stack(R), True); L = [(V, T, 1)]; th = np.linspace(-1.02, 1.02, 25) + np.pi; n = len(A); F = np.stack([np.interp(th / (2 * np.pi) * n, np.arange(0, 2 * n), np.r_[A[:, m], A[:, m]]) for m in range(3)], 1); B = []; e = th - np.pi
    for t in (0., .35, .7, 1.): l = .068 * k * np.clip(np.cos(e * 1.45), 0, 1) ** .55; B.append(F + np.stack([-np.sin(e) * l * t * .25, -.022 * t * l / .068 / k - .010 * np.sin(e) ** 2 * t, -l * t], 1) + [0, .003, 0])
    B = np.stack(B); V, T = kisi(np.concatenate([B, B[::-1] - [0, .003, 0]])); L.append((V, T, 1)); return L
def bucket(K, k):
    A, c = lingkar(K, 7.84, 7.44, 48, .010); pus = A.mean(0); P = K.V[K.u]; atas = P[:, 1].max() + .013 * k; h = atas - A[:, 1]; R = []
    for t, r, y in ((1., .040, -.034), (.6, .026, -.020), (.25, .012, -.007)): d = sat((A - pus) * [1, 0, 1]); R.append(A + d * r * k + [0, y * k, 0])
    R.append(A + [0, .001, 0])
    for t in (.3, .6, .85, .96, 1.): f = 1 - .13 * t - .06 * hal(.85, 1., t); q = pus + (A - pus) * [f, 1, f]; q[:, 1] = A[:, 1] + h * t; R.append(q)
    for f in (.7, .35, .02): q = pus + (R[8] - pus) * [f, 1, f]; q[:, 1] = R[8][:, 1] * f + atas * (1 - f) + .003 * (1 - f); R.append(q)
    V, T = kisi(np.stack(R), True); return [(V, T, 1)]
def kupluk(K, k):
    A, c = lingkar(K, 7.80, 7.20, 60, .008); pus = A.mean(0); P = K.V[K.u]; atas = P[:, 1].max() + .026 * k; h = atas - A[:, 1]; R = [A * 1.]; a = np.arange(60)
    for y, r in ((-.002, .004), (.018, .0055), (.036, .0050), (.040, .001)): d = sat((A - pus) * [1, 0, 1]); R.append(A + d * r * k + [0, y * k, 0])
    for t in np.linspace(.25, 1, 11): f = np.maximum(1 - t ** 2.8, 0) ** .5 if t < 1 else .02; q = pus + (A - pus) * [f, 1, f - .0]; q[:, 1] = A[:, 1] + .036 * k + (h - .036 * k) * (t - .2) / .8; q[:, 2] -= .010 * k * t; R.append(q)
    V, T = kisi(np.stack(R), True); return [(V, T, 1)]
def masker(K, k, kode):
    """kain di depan hidung dan mulut: lengkung mulus yang disesuaikan ke titik hidung, pipi, dan dagu, plus tali ke kuping"""
    T = lambda x, y: titik(K, x, y, 1.0 if abs(x) > .4 else 1.6); hd, tg, dg = T(0, 7.02), T(0, 6.72), T(0, 6.22); pp = (T(.72, 6.78) * [1, 1, 1] + T(-.72, 6.78) * [-1, 1, 1]) / 2; F = K.V[K.u]; U = K.B[K.u]; a = np.linspace(-1, 1, 21); v = np.linspace(0, 1, 13); G = np.zeros((13, 21, 3)); zmuka = max(hd[2], tg[2])
    for i, vv in enumerate(v):
        yb = dg[1] - .008 * k; ya = hd[1] + .010 * k; y = yb + (ya - yb) * vv; zc = np.interp(vv, [0, .18, .55, .80, 1.], [dg[2] - .012 * k, dg[2] + .004 * k, zmuka + .001 * k, zmuka + .003 * k, zmuka - .010 * k]) + .005 * k; lb = np.interp(vv, [0, .3, .8, 1.], [.72, .94, 1.0, .93]) * (abs(pp[0]) + .004 * k); zt = pp[2] + (vv - .5) * .012 * k; s = np.abs(a)
        G[i] = np.stack([lb * np.sin(a * 1.32) / np.sin(1.32), y + a * a * (.018 * k * (1 - vv) - .012 * k * vv), zt + (zc - zt) * (np.cos(a * 1.32) - np.cos(1.32)) / (1 - np.cos(1.32))], 1)
    P = K.luar(G.reshape(-1, 3), .0028)[0].reshape(G.shape); Z = P - G
    for _ in range(6): Z[1:-1, 1:-1] = np.maximum(Z[1:-1, 1:-1] * 0 + (Z[:-2, 1:-1] + Z[2:, 1:-1] + Z[1:-1, :-2] + Z[1:-1, 2:]) / 4, 0) * .5 + Z[1:-1, 1:-1] * .5
    G = G + Z; G = K.luar(G.reshape(-1, 3), .0016)[0].reshape(G.shape); V, Tt_ = kisi(G); L = [(V, Tt_, kode), (V - [0, 0, .0012], Tt_[:, ::-1], kode)]
    for s, j in ((1, 20), (-1, 0)):
        kp = titik(K, s * .80, 7.34, .22)
        for i in (1, 11): A = G[i, j]; B = kp + [s * .004, .004 if i > 5 else -.016, -.004]; Q = np.array([A + (B - A) * t for t in np.linspace(0, 1, 8)]); Q[1:-1] = K.luar(Q[1:-1], .002)[0]; Vt, Tt = batang(Q, .0011 * k, 5); L.append((Vt, Tt, kode))
    return L
