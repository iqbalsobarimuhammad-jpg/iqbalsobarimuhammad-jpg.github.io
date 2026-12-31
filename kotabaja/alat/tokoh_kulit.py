"""Kulit tokoh: letak gambar (UV) kepala sendiri dan lukisan kulit, bibir, alis, kerut, jenggot tipis. Semua dilukis di sini, tanpa foto siapa pun.
Letak dihitung di badan dasar MakeHuman (CC0) yang belum diubah, jadi satu lukisan pas untuk bentuk muka apa pun."""
import numpy as np, os
from PIL import Image
from scipy.ndimage import gaussian_filter as G
N = 1024; Y0, Y1 = 5.35, 8.60; PITA = .115; ZC = .30   # dm; pita bawah: tangan, lengan, kaki, isi mulut
def halus(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def f_sudut(t): a = np.abs(t); return np.sign(t) * np.where(a < 1.25, a / 1.25 * .74, .74 + (a - 1.25) / (np.pi - 1.25) * .26)
def uv_kepala(p): t = np.arctan2(p[..., 0], p[..., 2] - ZC); return np.stack([.5 + f_sudut(t) * .5, PITA + (1 - PITA) * (p[..., 1] - Y0) / (Y1 - Y0)], -1)
def rasa(n, skala, benih):   # derau halus -1..1
    r = np.random.default_rng(benih).standard_normal((n, n)); r = G(r, skala, mode='wrap'); return r / (np.abs(r).max() * .6 + 1e-9)
class Peta:
    """per piksel: letak 3D di badan dasar + letak di gambar MakeHuman (untuk topeng bibir, kelopak, kuku)"""
    def __init__(s, V, tri, uv, uvm):
        s.P = np.full((N, N, 3), np.nan); s.M = np.zeros((N, N, 2)); dalam = np.full((N, N), -9.); s.T = np.full((N, N), -1)
        for k in range(len(tri)):
            q = uv[k] * [N, N]; p = V[tri[k]]; r = np.hypot(p[:, 0], p[:, 2] - ZC).mean() if q[:, 1].mean() > PITA * N else 1.
            for g in ((0,) if q[:, 0].max() < N else (0, -N)):
                w = q + [g, 0]; a, b = np.floor(w.min(0)).astype(int), np.ceil(w.max(0)).astype(int) + 1; a = np.maximum(a, 0); b = np.minimum(b, N)
                if (b <= a).any(): continue
                X, Y = np.meshgrid(np.arange(a[0], b[0]) + .5, np.arange(a[1], b[1]) + .5); d = (w[1, 1] - w[2, 1]) * (w[0, 0] - w[2, 0]) + (w[2, 0] - w[1, 0]) * (w[0, 1] - w[2, 1])
                if abs(d) < 1e-9: continue
                l0 = ((w[1, 1] - w[2, 1]) * (X - w[2, 0]) + (w[2, 0] - w[1, 0]) * (Y - w[2, 1])) / d; l1 = ((w[2, 1] - w[0, 1]) * (X - w[2, 0]) + (w[0, 0] - w[2, 0]) * (Y - w[2, 1])) / d; l2 = 1 - l0 - l1
                sl = np.s_[a[1]:b[1], a[0]:b[0]]; ok = (l0 > -.02) & (l1 > -.02) & (l2 > -.02) & (r > dalam[sl]); dalam[sl][ok] = r; L = np.stack([l0, l1, l2], -1); s.P[sl][ok] = (L @ p)[ok]; s.M[sl][ok] = (L @ uvm[k])[ok]; s.T[sl][ok] = k
        isi = ~np.isnan(s.P[..., 0]); from scipy.ndimage import distance_transform_edt as D
        i = D(~isi, return_distances=False, return_indices=True); s.P = s.P[i[0], i[1]]; s.M = s.M[i[0], i[1]]; s.isi = isi
    def topeng(s, f):
        g = np.array(Image.open(f).convert('L'), float) / 255; h, w = g.shape; return g[((1 - s.M[..., 1]) * h).astype(int).clip(0, h - 1), (s.M[..., 0] * w).astype(int).clip(0, w - 1)]
KULIT = np.array([.46, .245, .150])   # warna acuan (linear); tiap tokoh dikalikan warna kulitnya sendiri di shader
def srgb(c): c = np.clip(c, 0, 1); return np.where(c < .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)
class Kuas:
    """helai rambut halus digambar 2x lebih besar lalu diperkecil"""
    def __init__(s, m, benih):
        from PIL import ImageDraw; from scipy.spatial import cKDTree
        s.g = Image.new('L', (2 * N, 2 * N), 0); s.d = ImageDraw.Draw(s.g); s.r = np.random.default_rng(benih); P = m.P; ok = np.zeros((N, N), bool); ok[::2, ::2] = True; ok &= (P[..., 2] > .2) & m.isi; ok[:int(PITA * N) + 4] = False; s.i = np.argwhere(ok); s.t = cKDTree(P[ok][:, :2]); s.z = P[ok][:, 2]
    def px(s, q):
        d, k = s.t.query(q, k=3); w = 1 / (d + 1e-3); w /= w.sum(-1, keepdims=True); return ((s.i[k][..., ::-1] * w[..., None]).sum(-2) + .5) * 2
    def garis(s, A, l, a, tebal, kuat, lengkung=0.):   # A pangkal (dm), l panjang, a arah (rad, 0 = +x, pi/2 = atas)
        T = np.linspace(0, 1, 5); p = np.stack([A + (l * t)[:, None] * np.stack([np.cos(a + lengkung * t), np.sin(a + lengkung * t)], -1) for t in T], 1); q = s.px(p.reshape(-1, 2)).reshape(len(A), 5, 2)
        for i in range(len(A)):
            for k in range(4): s.d.line([tuple(q[i, k]), tuple(q[i, k + 1])], fill=int(255 * kuat[i] * (1 - .16 * k)), width=max(1, int(round(tebal[i] * (1 - k * .2)))))
    def hasil(s): return np.array(s.g.resize((N, N), Image.BOX), float) / 255
BULU = {}; GARIS = 0.
def _kulit_kepala(ax, y, z, n1, n2, kepala):
    dep = halus(-.05, .05, y - (np.where(z > .55, 8.10 + kepala - .10 * halus(.10, .45, ax) - .30 * halus(.50, .95, ax), 0) + np.where(z <= .55, 7.40 - 1.05 * halus(.45, -.25, z), 0)) + .05 * n1 + .03 * n2); return dep * (1 - halus(.12, .0, np.hypot((y - 7.12) / 1.0, (z - .28)) - .22) * (ax > .85))
def lukis(m, MH, o):
    """m: Peta; o: pilihan tokoh. Hasil: warna (linear, N x N x 3), ketinggian (dm), kekasaran"""
    P = m.P; x, y, z = P[..., 0], P[..., 1], P[..., 2]; ax = np.abs(x); r = np.random.default_rng(o.get('benih', 1)); U = o.get('umur', .2); L = o.get('pria', True); kep = np.zeros((N, N), bool); kep[int(PITA * N) + 1:] = True; depan = halus(.35, .9, z) * kep
    T = lambda n: m.topeng(MH + f'textures/mpfb_{n}.jpg'); bibir = G(T('lips'), 1.2) * kep; dalam = T('inside-mouth'); kuku = np.maximum(T('fingernails'), T('toenails')); kelopak = G(T('eyelids'), 3)
    b = lambda X, Y, sx, sy: np.exp(-((ax - X) / sx) ** 2 - ((y - Y) / sy) ** 2) * depan
    c = np.ones((N, N, 3)) * KULIT; n1, n2, n3 = rasa(N, 40, 5), rasa(N, 9, 6), rasa(N, 2.2, 7)
    c *= 1 + (.045 * n1 + .04 * n2 + .035 * n3)[..., None]; c *= 1 + (n2 * .03)[..., None] * [1, -.6, -1.]
    merah = .55 * b(.62, 6.95, .30, .24) + .55 * b(0, 6.98, .20, .16) + .25 * b(0, 6.30, .30, .15) + .5 * halus(1.0, 1.25, ax) * (np.abs(y - 7.1) < .5) * kep * (z < .8); c *= 1 - merah[..., None] * np.array([.02, .16, .16]) * (1. if L else 1.25)
    c *= 1 + (b(0, 7.95, .7, .33) * .06 + b(.38, 7.08, .25, .10) * .05 + b(0, 7.2, .07, .25) * .07)[..., None]   # dahi, tulang pipi, batang hidung lebih terang
    gelap = b(.32, 7.22, .26, .10) * (.16 + .22 * U) + b(.16, 7.30, .10, .12) * .20 + b(.32, 7.45, .28, .07) * .14 + b(.20, 6.88, .06, .07) * .25 + kelopak * .10 + b(0, 6.42, .26, .05) * .16; c *= 1 - gelap[..., None] * [.55, .75, .72]
    if L: jg = halus(6.95, 6.65, y - .10 * ax) * halus(5.9, 6.2, y + .15 * np.maximum(0, .8 - z)) * halus(.0, .5, z) * (1 - np.clip(bibir * 2, 0, 1)) * kep; c *= 1 - (jg * o.get('bayang', .5) * (.20 + .05 * n3))[..., None] * [1.05, .9, .7]
    # bibir
    B = np.array(o.get('bibir', [.335, .138, .105] if L else [.395, .125, .105])); gb = 1 + .05 * np.sin(x * 95 + 3 * n2) * (np.abs(x) < .6) + .08 * n3; bb = np.clip(bibir * 1.15, 0, 1)[..., None]; c = c * (1 - bb * .86) + bb * .86 * B * gb[..., None]
    celah = np.exp(-((y - (6.632 + .02 * (ax / .25) ** 2)) / .012) ** 2) * (ax < .27) * depan; 
    # kerut
    h = np.zeros((N, N)); kerut = np.zeros((N, N)); k = halus(.25, .85, U)
    def lekuk(X, Y, w, kuat): kerut[...] = np.maximum(kerut, kuat * np.exp(-((y - Y) / w) ** 2) * X * depan)
    for i, Y in enumerate((7.78, 7.92, 8.06)): lekuk(halus(.62, .35, ax + .05 * n1), Y + .02 * np.sin(x * 9 + i) + .018 * n1 - .05 * ax, .011, k * (.8 - .15 * i))
    for s in (-1, 1):
        q = s * x
        for a in (-.45, -.1, .28): d = (y - 7.30) - a * (q - .60); lekuk(halus(.60, .66, q) * halus(.88, .76, q), 7.30 + a * (q - .60), .008, k * .7)
        t = np.clip((7.02 - y) / .45, 0, 1); d = q - (.20 + .20 * t ** .8 + .02 * n1); kerut = np.maximum(kerut, (k * .95 + .12) * np.exp(-(d / (.014 + .010 * t)) ** 2) * halus(7.04, 6.96, y) * halus(6.52, 6.66, y) * depan)   # garis senyum
        d = (y - 7.10) + .35 * (q - .30) ** 2 * 3 + .12 * (q - .16); kerut = np.maximum(kerut, (k * .75 + .06) * np.exp(-(d / .012) ** 2) * halus(.14, .2, q) * halus(.52, .40, q) * depan)   # kantung mata
        kerut = np.maximum(kerut, k * .6 * np.exp(-((q - .07 - .02 * n1) / .009) ** 2) * halus(7.40, 7.46, y) * halus(7.66, 7.56, y) * depan)
        kerut = np.maximum(kerut, k * .5 * np.exp(-((q - .30 - .3 * (6.55 - y)) / .012) ** 2) * halus(6.62, 6.54, y) * halus(6.26, 6.40, y) * depan)
    for Y in (6.02, 5.86): kerut = np.maximum(kerut, (k * .5 + .1) * np.exp(-((y - Y - .02 * n1) / .012) ** 2) * (z > .2) * kep)
    lipat = np.exp(-((y - (7.425 - .55 * (ax - .31) ** 2)) / .010) ** 2) * halus(.12, .18, ax) * halus(.53, .46, ax) * depan; kerut = np.maximum(kerut, o.get('lipat', .55) * lipat)
    kerut *= 1 + .3 * n2; c *= 1 - np.clip(kerut, 0, 1)[..., None] * [.17, .26, .28]; h -= .0065 * G(kerut, 1.6)
    if U > .45:
        for _ in range(int(26 * U)): X, Y = r.uniform(-1.0, 1.0), r.uniform(6.5, 8.2); s = r.uniform(.010, .030); c *= 1 - (r.uniform(.08, .22) * np.exp(-((x - X) ** 2 + (y - Y) ** 2) / s ** 2) * depan)[..., None] * [.7, 1, 1]
    for X, Y, s in o.get('tahi', []): d = np.exp(-(((x - X) ** 2 + (y - Y) ** 2) / s ** 2) ** 2) * depan; c *= 1 - d[..., None] * [.72, .8, .8]; h += .006 * d
    pori = rasa(N, .8, 9); h += (.0011 * pori + .0008 * n3) * (1 - .6 * bb[..., 0]) + .0009 * np.sin(x * 95 + 3 * n2) * bb[..., 0] * (np.abs(x) < .6)
    # rambut di kulit: alis, bulu mata, kulit kepala, kumis dan jenggot
    H = np.array(o.get('rambut', [.012, .009, .008])); ku = Kuas(m, o.get('benih', 1) + 3); a = o.get('alis', {}); n = int(270 * a.get('lebat', 1.)); 
    for s in (-1, 1):
        t = r.uniform(0, 1, n) ** .92; W = a.get('tebal', .060 if L else .034); lb = W * np.where(t < .15, .65 + t * 2.3, 1.02 - .80 * np.clip((t - .45) / .55, 0, 1) ** 1.2); Xb = .115 + a.get('jarak', 0.) + (.47 + a.get('panjang', 0.)) * t; Yb = 7.535 + a.get('naik', 0.) + a.get('lengkung', .075 if L else .095) * np.sin(np.pi * np.clip(t * .86, 0, 1)) ** 1.2 - .075 * t ** 2.2; v = r.uniform(-.5, .5, n)
        arah = np.where(t < .2, 1.15 - 2.2 * t, .62 - 1.05 * t) + r.normal(0, .13, n) - v * .9 * (t > .15); A = np.stack([s * (Xb - .02), Yb + v * lb * 1.7 - .018], -1); ku.garis(A, r.uniform(.055, .10, n) * (1 - .35 * t), np.where(s > 0, arah, np.pi - arah), r.uniform(1.3, 2.3, n), r.uniform(.55, 1., n))
        n_ = 300; t = r.uniform(0, 1, n_); X = .125 + .385 * t; ku.garis(np.stack([s * X, 7.375 - .72 * (X - .305) ** 2 * 1.15 + r.normal(0, .006, n_)], -1), np.full(n_, .012), np.full(n_, 1.57), np.full(n_, 2.), np.full(n_, .5 if L else .85))
    al = ku.hasil(); al = np.clip(al * 1.30 + G(al, 5) * .55, 0, 1) * a.get('kuat', .92 if L else .56); H_a = H * (1 + .5 * U * o.get('uban', 0.)) + o.get('uban', 0.) * .12; c = c * (1 - al[..., None]) + H_a * al[..., None]; h += .004 * al
    J = o.get('jenggot', ''); w = np.zeros((N, N)); ka = lambda q: 1 - np.clip(bibir * 1.8 * q, 0, 1)
    kum = halus(.37, .27, ax) * halus(6.70, 6.735, y + .20 * ax) * halus(6.905, 6.865, y + .16 * ax) * halus(1.2, 1.4, z) * ka(1); dg = halus(.30, .18, ax) * halus(6.44, 6.37, y) * halus(.6, .95, z) * halus(6.0, 6.12, y); sis = halus(.27, .33, ax) * halus(.44, .38, ax) * halus(6.86, 6.72, y) * halus(1.0, 1.2, z); br = halus(6.66, 6.46, y - .62 * np.maximum(ax - .30, 0)) * halus(6.06, 6.20, y - .42 * np.maximum(0, 1.05 - z)) * halus(.15, .35, z) * ka(1); br = np.maximum(br, halus(7.35, 7.2, y) * halus(6.7, 6.8, y) * halus(.98, 1.06, ax) * halus(.25, .4, z) * halus(1.0, .8, z))
    BULU.update(kum=kum, dg=dg, sis=sis, br=br, kepala=_kulit_kepala(ax, y, z, n1, n2, GARIS) * kep, derau=rasa(N, .9, 21) * .5 + .5)   # dipakai kulit pemain yang jenggot dan rambutnya bisa diganti
    w = {'tipis': kum * .75, 'tebal': kum, 'kambing': np.maximum(dg, kum * .5), 'bulat': np.maximum(np.maximum(kum, dg), sis), 'brewok_t': br * .62, 'brewok': br, 'cukur': br * .22}.get(J, w)
    kepala = o.get('garis', None)   # kulit kepala yang berambut
    if kepala is not None:
        dep = _kulit_kepala(ax, y, z, n1, n2, kepala); w = np.maximum(w, dep * kep * o.get('cepak', .9))
    if w.max() > 0:
        s = rasa(N, .9, 21) * .5 + .5; s = np.clip((s - (.92 - w * 1.18)) * 5, 0, 1) * np.clip(w * 2.2, 0, 1); s = np.clip(s * .8 + G(w, 2) * .55, 0, .96); ub = np.clip((rasa(N, .8, 33) * .5 + .5 - (1 - o.get('uban', 0.))) * 6, 0, 1)[..., None]; hc = H * np.ones_like(ub); c = c * (1 - s[..., None]) + hc * s[..., None]; h += .004 * s * n3
    # tangan: kuku lebih terang, buku jari lebih gelap; isi mulut
    kk = np.clip(kuku * 1.5, 0, 1)[..., None] * (~kep)[..., None]; c = c * (1 - kk * .7) + kk * .7 * np.array([.58, .36, .28]); 
    kasar = .52 + .10 * n3 - .10 * bb[..., 0] - .07 * b(0, 7.7, .8, .35) - .08 * b(0, 7.0, .2, .2) + .22 * al
    return np.clip(c, 0, 1), h, np.clip(kasar, .3, .9)
def normal_dari(h, kuat=1.):
    px = (Y1 - Y0) / (N * (1 - PITA)); gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * px); gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / (2 * px); n = np.stack([-gx * kuat, -gy * kuat, np.ones_like(h)], -1); return n / np.linalg.norm(n, axis=-1, keepdims=True)
