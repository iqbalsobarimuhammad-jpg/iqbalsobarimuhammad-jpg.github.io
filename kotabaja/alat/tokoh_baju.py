"""Pakaian tokoh: pola dasar dari selubung badan, dilonggarkan, lalu dijatuhkan dengan simulasi kain Blender supaya lipatannya wajar. Ukuran meter, pose asli MakeHuman."""
import numpy as np, bpy, bmesh
from mathutils import Vector
kB = lambda v: np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1); kG = lambda v: np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1)   # y ke atas <-> z ke atas
hal = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def bm_dari(V, F):
    b = bmesh.new(); v = [b.verts.new(p) for p in kB(np.asarray(V, float))]
    for f in F: b.faces.new([v[i] for i in f])
    b.verts.index_update(); return b
def ke_np(b): b.verts.index_update(); b.verts.ensure_lookup_table(); return kG(np.array([v.co[:] for v in b.verts])), [[v.index for v in f.verts] for f in b.faces]
def bersih(V, F): u = np.unique([i for f in F for i in f]); p = {k: i for i, k in enumerate(u)}; return V[u], [[p[i] for i in f] for f in F], u
def potong(V, F, titik, arah, daerah):
    """buang bagian di sisi 'arah' dari bidang, hanya untuk muka yang pusatnya memenuhi daerah(p); tepinya rata"""
    b = bm_dari(V, F); fs = [f for f in b.faces if daerah(kG(np.array([f.calc_center_median()[:]]))[0])]; g = set(fs)
    for f in fs: g.update(f.edges); g.update(f.verts)
    n = kB(np.array([arah], float))[0]; bmesh.ops.bisect_plane(b, geom=list(g), dist=1e-5, plane_co=Vector(kB(np.array([titik], float))[0]), plane_no=Vector(n), clear_outer=True); r = ke_np(b); b.free(); return r
def haluskan_bagi(V, F, n=1):
    b = bm_dari(V, F); me = bpy.data.meshes.new('x'); b.to_mesh(me); b.free(); o = bpy.data.objects.new('x', me); bpy.context.scene.collection.objects.link(o); m = o.modifiers.new('s', 'SUBSURF'); m.levels = n; m.boundary_smooth = 'PRESERVE_CORNERS'
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); r = kG(np.array([v.co[:] for v in e.vertices])), [list(p.vertices) for p in e.polygons]; bpy.data.objects.remove(o); return r
def tepi(F):   # -> daftar lingkar tepi terurut
    c = {}
    for f in F:
        for i in range(len(f)): e = (f[i], f[(i + 1) % len(f)]); c[e] = 1
    b = {e[0]: e[1] for e in c if (e[1], e[0]) not in c}; L = []
    while b:
        s = next(iter(b)); r = [s]; x = b.pop(s)
        while x != s and x in b: r.append(x); x = b.pop(x)
        L.append(r)
    return L
def rata_tetangga(F, n):
    e = np.array([(f[i], f[(i + 1) % len(f)]) for f in F for i in range(len(f))]); e = np.unique(np.sort(np.vstack([e, e[:, ::-1]]), 1), axis=0); return np.vstack([e, e[:, ::-1]])
def lembut(V, F, n, k=.5, kunci=None):
    e = rata_tetangga(F, len(V)); d = np.maximum(np.bincount(e[:, 0], minlength=len(V)), 1)[:, None]; V = V.copy()
    for _ in range(n):
        S = np.zeros_like(V); np.add.at(S, e[:, 0], V[e[:, 1]]); D = (S / d - V) * k
        if kunci is not None: D *= (1 - kunci)[:, None] if V.ndim == 2 else (1 - kunci)
        V += D
    return V
def normal(V, F):
    N = np.zeros_like(V)
    for m in {len(f) for f in F}: T = np.array([f for f in F if len(f) == m]); n = np.cross(V[T[:, 2]] - V[T[:, 0]], V[T[:, -1]] - V[T[:, 1]]) if m > 3 else np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); [np.add.at(N, T[:, k], n) for k in range(m)]
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
def sambung(V, F, ring, titik):
    """tambah lingkar baru di bawah lingkar tepi: titik = daftar larik (n,3)"""
    V = [V]; F = list(F); o = len(V[0]); r = list(ring); n = len(r)
    for q in titik:
        V.append(q); b = list(range(o, o + n)); o += n
        for i in range(n): F.append([r[(i + 1) % n], r[i], b[i], b[(i + 1) % n]])
        r = b
    return np.vstack(V), F
def simulasi(V, F, pin, tabrak, bingkai=30, kaku=8., lipat=.25, massa=.25, susut=0., jarak=.004, gesek=8., mutu=6):
    """pin 0..1 per titik; tabrak = [(V, F)]; hasil: titik sesudah jatuh"""
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.frame_start = 1; sc.frame_end = bingkai + 2; sc.render.fps = 25
    for i, (v, f) in enumerate(tabrak):
        b = bm_dari(v, f); me = bpy.data.meshes.new('b%d' % i); b.to_mesh(me); b.free(); o = bpy.data.objects.new('b%d' % i, me); sc.collection.objects.link(o); o.modifiers.new('c', 'COLLISION'); o.collision.thickness_outer = jarak; o.collision.thickness_inner = .03; o.collision.cloth_friction = gesek; o.collision.damping = .6
    b = bm_dari(V, F); me = bpy.data.meshes.new('k'); b.to_mesh(me); b.free(); o = bpy.data.objects.new('k', me); sc.collection.objects.link(o); g = o.vertex_groups.new(name='pin')
    for i, w in enumerate(pin):
        if w > 0: g.add([i], float(w), 'REPLACE')
    m = o.modifiers.new('k', 'CLOTH'); s = m.settings; s.quality = mutu; s.mass = massa; s.tension_stiffness = kaku; s.compression_stiffness = kaku; s.shear_stiffness = kaku * .6; s.bending_stiffness = lipat; s.tension_damping = 5; s.compression_damping = 5; s.air_damping = 2.; s.vertex_group_mass = 'pin'; s.pin_stiffness = 4.; s.shrink_min = susut
    c = m.collision_settings; c.use_collision = True; c.distance_min = jarak; c.collision_quality = 2; c.use_self_collision = False; m.point_cache.frame_start = 1; m.point_cache.frame_end = bingkai + 2
    for k in range(1, bingkai + 1): sc.frame_set(k)
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); return kG(np.array([v.co[:] for v in e.vertices]))
class Pola:
    """pola pakaian untuk satu badan (b = tokoh.Badan); selubung = helper-tights MakeHuman"""
    def __init__(s, b, Fs, Fk):
        s.b = b; s.V, s.F, _ = bersih(b.V, Fs); s.kulit, s.Fkulit, _ = bersih(b.V, Fk); j = b.jp; s.bahu, s.siku, s.tgn, s.leher, s.pgl, s.lutut, s.kaki = (j['DEF-' + k] for k in ('upper_arm.L', 'forearm.L', 'hand.L', 'neck', 'hips', 'shin.L', 'foot.L')); s.k = b.V[:13380, 1].max() / 1.72; s.selangkang = s.pgl[1] - .085 * s.k
    def lengan(s, V):   # jarak sepanjang lengan dari sendi bahu (0..1 = pergelangan) dan jarak dari sumbunya; sisi kiri kanan sama
        q = np.asarray(V) * [1, 1, 1]; q = np.stack([np.abs(q[:, 0]), q[:, 1], q[:, 2]], 1); a, b, c = s.bahu, s.siku, s.tgn; l1, l2 = np.linalg.norm(b - a), np.linalg.norm(c - b); d1, d2 = (b - a) / l1, (c - b) / l2; t1 = (q - a) @ d1; t2 = (q - b) @ d2; at = t2 > 0; t = np.where(at, l1 + t2, np.minimum(t1, l1)); p = np.where(at[:, None], b + d2 * t2[:, None], a + d1 * np.minimum(t1, l1)[:, None]); return t / (l1 + l2), np.linalg.norm(q - p, axis=1), np.where(at[:, None], d2, d1), p
    def di_lengan(s, V): t, d, _, _ = s.lengan(V); return (t > .02) & (d < .115 * s.k) & (np.abs(np.asarray(V)[:, 0]) > s.bahu[0] * .93)
    def jari(s, y, th, tebal=.03, V=None):   # jari-jari terluar badan (tanpa lengan) di ketinggian y menurut sudut
        V = s.V if V is None else V; q = V[(np.abs(V[:, 1] - y) < tebal) & ~s.di_lengan(V)]; r = np.zeros(len(th))
        for i, a in enumerate(th): d = np.array([np.sin(a), np.cos(a)]); u = q[:, [0, 2]] @ d; r[i] = u.max() if len(q) else 0   # tumpuan (selubung cembung)
        return r
    def atasan(s, lengan=.40, bawah=.0, longgar=.014, perut=.5, leher=(.0, .030), mekar=0., lebar_lengan=.018, bagi=1):
        """lengan: panjang 0..1; bawah: tinggi kelim dari panggul (meter, negatif = lebih rendah); perut: seberapa kain jatuh lurus dari dada; leher: (turun belakang, turun depan)"""
        k = s.k; V, F = s.V, s.F; pg = s.pgl[1] - .015 * k
        V, F = potong(V, F, [0, pg, 0], [0, -1, 0], lambda p: not s.di_lengan(p[None])[0]); a = s.bahu; t, _, _, _ = s.lengan(V)
        L = np.linalg.norm(s.siku - s.bahu) + np.linalg.norm(s.tgn - s.siku); l1 = np.linalg.norm(s.siku - s.bahu); d = lengan * L; P, D = (s.bahu + (s.siku - s.bahu) * d / l1, s.siku - s.bahu) if d < l1 else (s.siku + (s.tgn - s.siku) * (d - l1) / (L - l1), s.tgn - s.siku)
        for m in (1, -1): V, F = potong(V, F, P * [m, 1, 1], D * [m, 1, 1], lambda p: p[0] * m > 0 and s.di_lengan(p[None])[0])
        lh = s.leher; V, F = potong(V, F, [0, lh[1] + .012 * k - leher[0], lh[2] - .055 * k], [0, 1, (leher[1] - leher[0] + .012) / (.115 * k)], lambda p: abs(p[0]) < .125 * k and p[1] > lh[1] - .16 * k); V, F, _ = bersih(V, F)
        c = {i for f in F for i in f}; N = normal(V, F); t, dl, ar, pp = s.lengan(V); lg = s.di_lengan(V); e = np.where(lg, .006 + lebar_lengan * hal(.0, .30, t) * (1 - .55 * hal(.75, 1., t)), longgar * hal(lh[1] + .01, lh[1] - .16 * k, V[:, 1]) + .004); V = V + N * e[:, None]
        cz = s.pgl[2]; th = np.linspace(-np.pi, np.pi, 72, endpoint=False); dada = s.bahu[1] - .10 * k; rd = s.jari(dada, th); rp = np.maximum(s.jari(pg - .03 * k, th), s.jari(pg + .03, th)); tr = ~lg & (V[:, 1] < dada); a_ = np.arctan2(V[tr, 0], V[tr, 2]); u = hal(dada, pg, V[tr, 1]); f = lambda R: np.interp(a_, np.append(th, np.pi), np.append(R, R[0])); r0 = np.hypot(V[tr, 0], V[tr, 2]); mau = (f(rd) * (1 - u) + f(rp) * u + longgar) * .985; r1 = np.maximum(r0, r0 + (mau - r0) * perut); V[tr, 0] *= r1 / r0; V[tr, 2] *= r1 / r0
        ujung = s.pgl[1] + bawah
        if ujung < pg - .01:
            R = [L_ for L_ in tepi(F) if abs(V[L_][:, 1].mean() - pg) < .03][0]; q = V[R]; a_ = np.arctan2(q[:, 0], q[:, 2]); r0 = np.hypot(q[:, 0], q[:, 2]); n = max(1, int(round((pg - ujung) / .035))); T_ = []
            for i in range(1, n + 1):
                y = pg + (ujung - pg) * i / n; R_ = s.jari(max(y, s.kaki[1]), th, .035); r0 = np.maximum(r0, np.interp(a_, np.append(th, np.pi), np.append(R_, R_[0])) + longgar + .004) if y > s.lutut[1] else r0; r = r0 + mekar * (pg - y); T_.append(np.stack([np.sin(a_) * r, np.full(len(R), y), np.cos(a_) * r], 1))
            V, F = sambung(V, F, R, T_)
        else: V, F = potong(V, F, [0, ujung, 0], [0, -1, 0], lambda p: not s.di_lengan(p[None])[0]); V, F, _ = bersih(V, F)
        if bagi: V, F = haluskan_bagi(V, F, bagi)
        return V, F
    def celana(s, atas=.075, bawah=.03, longgar=.010, lurus=.6, lebar=.085, bagi=1):
        """atas: pinggang di atas panggul; bawah: tinggi ujung kaki celana; lurus: kaki celana jatuh lurus selebar 'lebar'"""
        k = s.k; V, F = potong(s.V, s.F, [0, s.pgl[1] + atas, 0], [0, 1, 0], lambda p: True); V, F = potong(V, F, [0, s.kaki[1] + .03, 0], [0, -1, 0], lambda p: True); V, F, _ = bersih(V, F); V = V + normal(V, F) * (.004 + longgar * hal(s.pgl[1] + atas, s.pgl[1] - .1, V[:, 1]))[:, None]
        for m in (1, -1):
            i = (V[:, 0] * m > .004) & (V[:, 1] < s.selangkang); y = V[i, 1]; pj = np.clip((s.pgl[1] - y) / (s.pgl[1] - s.lutut[1]), 0, 1)[:, None]; pk = np.clip((s.lutut[1] - y) / (s.lutut[1] - s.kaki[1]), 0, 1)[:, None]; hp = s.b.jp['DEF-thigh.L']; c = hp * (1 - pj) + s.lutut * pj; c = c * (1 - pk) + s.kaki * pk; c = c * [m, 1, 1]; q = V[i] - c; r = np.hypot(q[:, 0], q[:, 2]); t = lurus * hal(s.selangkang, s.lutut[1] + .06, y); r1 = np.maximum(r, r + (lebar * k - r) * t); V[i, 0] = c[:, 0] + q[:, 0] * r1 / r; V[i, 2] = c[:, 2] + q[:, 2] * r1 / r
        y1 = s.kaki[1] + .03; R = [L for L in tepi(F) if V[L][:, 1].mean() < y1 + .02]
        for L in R:
            n = max(1, int(round((y1 - bawah) / .03))); q = V[L]; V, F = sambung(V, F, L, [np.stack([q[:, 0], q[:, 1] * 0 + y1 + (bawah - y1) * i / n, q[:, 2]], 1) for i in range(1, n + 1)])
        if bagi: V, F = haluskan_bagi(V, F, bagi)
        return V, F
# ---- bagian jadi: titik, muka (segi banyak), letak kain per sudut (meter), kode warna, kode rincian ----
TRI = lambda F: np.array([[f[0], f[i], f[i + 1]] for f in F for i in range(1, len(f) - 1)])
class Bagian:
    def __init__(s, V, F, warna, rinci=0, uv=None, W=None, tepi_=True): s.V = V; s.F = F; s.warna = warna; s.rinci = rinci; s.uv = uv; s.W = W; s.t = tepi_
def koordinat(P, V, F, tinggi=None):
    """letak kain dalam meter per sudut segitiga: badan (keliling, tinggi), lengan (keliling + 2, panjang)"""
    T = TRI(F); lg = P.di_lengan(V); t, d, ar, pp = P.lengan(V); L = np.linalg.norm(P.siku - P.bahu) + np.linalg.norm(P.tgn - P.siku); q = V - pp * np.stack([np.sign(V[:, 0]) + (V[:, 0] == 0), np.ones(len(V)), np.ones(len(V))], 1); a = np.arctan2(V[:, 0], V[:, 2] - P.pgl[2]); b = np.arctan2(q[:, 2], q[:, 1]); U = np.zeros((len(T), 3, 2)); l3 = lg[T].sum(1) >= 2
    A = a[T].copy(); s = np.ptp(A, 1) > np.pi; A[s] = np.where(A[s] < 0, A[s] + 2 * np.pi, A[s]); U[..., 0] = A * .165; U[..., 1] = V[T][..., 1]; B = b[T].copy(); s = np.ptp(B, 1) > np.pi; B[s] = np.where(B[s] < 0, B[s] + 2 * np.pi, B[s]); U[l3, :, 0] = 2 + B[l3] * .06; U[l3, :, 1] = (P.bahu[1] - t * L)[T][l3]; return U
def cincin(V, F, dekat, jauh=9):   # lingkar tepi yang pusatnya paling dekat ke titik
    L = tepi(F); return min(L, key=lambda r: np.linalg.norm(V[r].mean(0) - dekat))
def urut_depan(V, r):   # mulai dari depan tengah, berputar ke kiri orangnya (+x)
    r = list(r); a = np.arctan2(V[r][:, 0] - V[r][:, 0].mean(), V[r][:, 2] - V[r][:, 2].mean()); i = int(np.argmin(np.abs(a))); r = r[i:] + r[:i]; return r if a[(i + 3) % len(a)] > a[i] else [r[0]] + r[:0:-1]
def rapat(Q, n):   # sampel ulang garis (terbuka) jadi n titik
    d = np.append(0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))); t = np.linspace(0, d[-1], n); return np.stack([np.interp(t, d, Q[:, k]) for k in range(Q.shape[1])], 1)
def kisi(B, tutup=False):   # B: (baris, kolom, 3) -> V, F
    n, m = B.shape[:2]; F = [[i * m + j, (i + 1) * m + j, (i + 1) * m + (j + 1) % m, i * m + (j + 1) % m] for i in range(n - 1) for j in range(m if tutup else m - 1)]; return B.reshape(-1, 3), F
def kerah(P, V, F, jenis, celah=.10, naik=.0065):
    """kerah kemeja (rebah), koko (tegak), polo; dibuat dari lingkar leher bajunya"""
    r = urut_depan(V, cincin(V, F, P.leher)); Q = np.vstack([V[r], V[r[:1]]]); Q = rapat(Q, 121); Q[:, 1] = np.convolve(np.r_[Q[-5:-1, 1], Q[:, 1], Q[1:5, 1]], np.ones(9) / 9, 'valid'); u = np.linspace(0, 1, 121); c = Q.mean(0); k = P.k
    tegak = {'kemeja': .030, 'koko': .032, 'polo': .024, 'jas': .02}[jenis] * k; g = celah / 2 if jenis != 'koko' else .012; i0 = u > g; i0 &= u < 1 - g; Q = rapat(Q[i0], 72); u = np.linspace(0, 1, 72); dp = np.minimum(u, 1 - u) * 2; ar = Q - c; ar[:, 1] = 0; ar /= np.linalg.norm(ar, axis=1, keepdims=True); at = np.array([0, 1, 0]); mk = -ar
    lh = P.leher; ax = np.stack([np.zeros(72), Q[:, 1], np.full(72, lh[2] + .012 * k)], 1)
    if jenis == 'koko': B = [Q - ar * .002, Q + at * tegak * .55 + mk * .004, Q + at * tegak + mk * .007, Q + at * tegak + mk * .010, Q + at * tegak * .5 + mk * .008]; V2, F2 = kisi(np.stack(B)); return V2, F2
    lb = ({'kemeja': .036, 'polo': .030, 'jas': .045}[jenis] + ({'kemeja': .016, 'polo': .009, 'jas': .02}[jenis]) * hal(.35, .02, dp)) * k; ln = hal(.30, .0, dp)
    N = normal(V, F); from scipy.spatial import cKDTree; tr = cKDTree(V); puncak = Q + at * (tegak * (1 - .35 * ln))[:, None] + mk * .008; B = [Q - at * .004 + ar * .002, Q + at * tegak * .5 + mk * .006, puncak, puncak + ar * .006 + at * .002]
    sis = np.stack([-ar[:, 2], 0 * u, ar[:, 0]], 1) * np.where(u < .5, 1, -1)[:, None]   # arah maju di tepi depan
    Vh = lembut(V, F, 4, .5)
    for f in (.30, .55, .8, 1.):   # sayap kerah direbahkan mengikuti permukaan bajunya
        p = puncak * (1 - f) + (Q + ar * (lb * .70)[:, None] - at * (lb * .62)[:, None] - sis * (.010 * k * ln)[:, None]) * f + ar * (.007 * np.sin(np.pi * f)); w = np.clip(f * 1.5 - .3, 0, 1); d, i = cKDTree(Vh).query(p, k=8); g_ = 1 / (d + .004); g_ /= g_.sum(1, keepdims=True); a_ = (Vh[i] * g_[..., None]).sum(1); n_ = (N[i] * g_[..., None]).sum(1); n_ /= np.linalg.norm(n_, axis=1, keepdims=True); t_ = p - n_ * ((p - a_) * n_).sum(1, keepdims=True) + n_ * naik; p = p * (1 - w) + t_ * w
        for _ in range(16): p[1:-1] = (p[:-2] + 2 * p[1:-1] + p[2:]) / 4
        B.append(p)
    B.append(B[-1] - np.array([0, .0015, 0]) - ar * .004); return kisi(np.stack(B))
def tanpa(V, F, buang):
    F2 = [f for f, b in zip(F, buang) if not b]; return bersih(V, F2)
def pita(P, V, F, y, h, tebal, n=64, depan_turun=0.):
    """sabuk atau karet pinggang mengikuti lingkar luar titik V di tinggi y"""
    th = np.linspace(-np.pi, np.pi, n, endpoint=False); r = P.jari(y, th, h * .8 + .006, V); r = (np.roll(r, 1) + r + np.roll(r, -1)) / 3 + tebal; d = np.stack([np.sin(th), 0 * th, np.cos(th)], 1); B = [d * (r - .006)[:, None] + [0, y - h / 2, 0], d * r[:, None] + [0, y - h / 2 + .002, 0], d * r[:, None] + [0, y + h / 2 - .002, 0], d * (r - .008)[:, None] + [0, y + h / 2, 0]]; V2, F2 = kisi(np.stack(B), True); return V2, F2
def sepatu(P, jenis='kets'):
    """sepatu dibentuk dari irisan sepanjang telapak; kets, pantofel, bot, sandal"""
    H = []
    K = P.b.V[:13380]; f = K[(K[:, 1] < P.kaki[1] + .02) & (K[:, 0] > 0)]; tl = f[f[:, 1] < .035]; z0, z1 = f[:, 2].min(), f[:, 2].max(); m = tl[:, 2] > z0 + .55 * (z1 - z0); a = tl[tl[:, 2] < z0 + .06][:, 0].mean(); xb = (tl[m][:, 0].max() + tl[m][:, 0].min()) / 2; W = np.ptp(tl[m][:, 0]) / 2 + .007; L = z1 - z0 + .024; z0 -= .011; mr = (xb - a) / (.62 * L)
    s = np.array([0, .02, .06, .13, .22, .33, .45, .57, .69, .80, .89, .95, .985, 1.]); lunc = jenis == 'pantofel'; w = np.interp(s, [0, .02, .06, .13, .25, .4, .55, .7, .82, .91, .96, 1.], [.30, .48, .66, .78, .82, .80, .90, 1., .95 if not lunc else .88, .74 if not lunc else .60, .54 if not lunc else .38, .16]) * W; sol = {'kets': .026, 'pantofel': .016, 'bot': .032, 'sandal': .018}[jenis]; ho = {'kets': [.050, .062, .066, .070, .070, .060, .046, .034, .020], 'pantofel': [.044, .052, .055, .058, .054, .045, .036, .028, .014], 'bot': [.070, .080, .086, .092, .086, .070, .058, .050, .034], 'sandal': [0] * 9}[jenis]; h = np.interp(s, [0, .04, .13, .30, .40, .52, .69, .88, 1.], ho) * P.k ** .5; M = 20; a_ = np.linspace(0, np.pi, M)
    V = []; F = []; C = []
    for m_ in (1, -1):
        c = np.stack([a + mr * s * L, np.zeros(len(s)), z0 + s * L], 1); o = len(V); q = []
        def tutup(B, kode):
            v, f_ = kisi(B); n0 = sum(len(x) for x in V); 
            V.append(v * [m_, 1, 1]); F.extend([[n0 + i for i in (g if m_ > 0 else g[::-1])] for g in f_]); C.append(np.full(len(v), kode))
        tumit = .012 * hal(.40, .22, s) if jenis in ('pantofel',) else 0 * s
        # tapak
        ow = w + .004; ring = lambda e, y: np.stack([np.concatenate([c[:, 0] + ow + e, (c[:, 0] - ow - e)[::-1]]), np.concatenate([y, y[::-1]]), np.concatenate([c[:, 2], c[::-1, 2]])], 1); ys = np.full(len(s), .001) + .008 * hal(.82, 1., s); yt = sol + tumit
        B = np.stack([ring(-.012, ys), ring(0., ys + .002), ring(.0015, yt * .6 + ys * .4), ring(-.001, yt), ring(-.02, yt)]); v, f_ = kisi(B, True); n0 = sum(len(x) for x in V); V.append(v * [m_, 1, 1]); F.extend([[n0 + i for i in (g[::-1] if m_ > 0 else g)] for g in f_]); C.append(np.full(len(v), 1))
        if jenis == 'sandal':
            for zc, ls in ((.66, .035), (.80, .03)): pass
            i = np.linspace(0, np.pi, 14); X = np.interp(.66, s, c[:, 0]); WW = np.interp(.66, s, w) + .004; Z = z0 + .64 * L; tutup(np.stack([np.stack([X + WW * np.cos(i), sol + .040 * np.sin(i) ** .8 + .002 * (k_ in (1, 2)), np.full(14, Z) + dz], 1) for k_, dz in enumerate((-.024, -.020, .020, .024))]), 0); continue
        # bagian atas
        pg_ = .62 if jenis != 'pantofel' else .7; B = np.stack([np.stack([c[i, 0] + w[i] * np.sign(np.cos(a_)) * np.abs(np.cos(a_)) ** (.80), yt[i] - .004 + (h[i] + .004) * np.sin(a_) ** pg_, np.full(M, c[i, 2])], 1) for i in range(len(s))]); tutup(B[:, ::-1], 0)
    return np.vstack(V), F, np.concatenate(C)
def tabung_kaki(P, atas=.02, bawah=.0):
    """penabrak untuk rok: kedua kaki dianggap satu batang supaya kain tidak masuk di selanya"""
    th = np.linspace(-np.pi, np.pi, 48, endpoint=False); d = np.stack([np.sin(th), 0 * th, np.cos(th)], 1); ys = np.linspace(P.pgl[1] + atas, bawah, 22); B = []
    for y in ys: r = P.jari(max(y, .06), th, .04, P.V if y > .09 else P.kulit); B.append(d * r[:, None] + [0, y, 0])
    return kisi(np.stack(B), True)
def geser(V, F, e, n=3): return lembut(V + normal(V, F) * e, F, n, .5)
def kerudung(P, badan, jenis='segi', dada=.0, longgar=1., tabrak=()):
    """kain penutup kepala: mulai dari lonceng longgar di sekitar kepala, dijatuhkan ke bahu dan dada; lubang muka ditahan"""
    b = P.b; K = badan[0][:13380]; k = P.k; C = b.C; my = (C['joint-l-eye'][1] + C['joint-r-eye'][1]) / 2; mu = C['joint-mouth'][1] - .024 * k; hd = K[(K[:, 1] > my - .10 * k)]; atas = hd[:, 1].max(); zc = (hd[:, 2].max() + hd[:, 2].min()) / 2 - .006; N, M = 84, 46; th = np.linspace(-np.pi, np.pi, N, endpoint=False); d = np.stack([np.sin(th), 0 * th, np.cos(th)], 1); dagu = mu - .045 * k
    ujung = P.bahu[1] - {'segi': .13, 'panjang': .26, 'sekolah': .12, 'pasmina': .10}[jenis] * k - dada; ys = np.concatenate([atas + .010 - (atas - my + .01) * (1 - np.cos(np.linspace(0, np.pi / 2, 14))), np.linspace(my, ujung, M - 13)[1:]]); R = np.zeros((M, N)); kp = K[(np.abs(K[:, 0]) < .11 * k) & (K[:, 1] > P.leher[1])]
    for j, y in enumerate(ys):
        q = kp[np.abs(kp[:, 1] - y) < .012]; r = np.array([(q[:, [0, 2]] - [0, zc]) @ [a[0], a[2]] for a in d]).max(1) if len(q) else np.full(N, .012)
        if y > my - .02: r = np.minimum(r, 9)
        R[j] = np.maximum(r, .010) + .007
    jw = int(np.searchsorted(-ys, -(dagu + .02))); tb = s_ = None; depan = hal(.1, .9, np.cos(th))
    for j in range(M):
        if ys[j] < dagu + .02: t = (dagu + .02 - ys[j]) / (dagu + .02 - ujung); x = hal(P.leher[1] + .05, P.bahu[1] - .02, ys[j]) if False else 0; R[j] = R[jw - 1] * (1 + .10 * t) + (.115 * np.abs(np.sin(th)) ** 1.5 + .055 * depan + .045 * hal(-.1, -.9, np.cos(th))) * k * min(1, t * 1.9) + .030 * longgar * t
    for _ in range(2): R[1:-1] = (R[:-2] + 2 * R[1:-1] + R[2:]) / 4; R = (np.roll(R, 1, 1) + 2 * R + np.roll(R, -1, 1)) / 4
    turun = np.zeros(N)
    if jenis in ('segi', 'sekolah'): turun = .075 * k * np.maximum(0, np.cos(th)) ** 3 + .05 * k * np.maximum(0, -np.cos(th)) ** 3   # ujung segitiga di dada dan punggung
    B = np.stack([d * R[j][:, None] + [0, ys[j], zc] - np.outer(turun * hal(P.bahu[1] + .02, ujung, ys[j]), [0, 1, 0]) for j in range(M)]); V, F = kisi(B, True); V = np.vstack([V, [0, atas + .014, zc]]); F += [[M * N, i, (i + 1) % N] for i in range(N)]
    # lubang muka: bulat telur dari atas alis sampai bawah dagu
    cy, ry = (my + .058 * k + dagu + .004) / 2, (my + .058 * k - dagu - .004) / 2; rx = .0585 * k * P.b.o.get('lebar_muka', 1.); e = lambda V: np.hypot(V[:, 0] / rx, (V[:, 1] - cy) / ry); dl = (e(V) < 1.) & (V[:, 2] > zc + .02); F = [f for f in F if not all(dl[i] for i in f)]; V, F, _ = bersih(V, F); r = [q for q in tepi(F) if V[q][:, 1].mean() > dagu - .02][0]; q = V[r]; ee = np.hypot(q[:, 0] / rx, (q[:, 1] - cy) / ry); q[:, 0] /= ee; q[:, 1] = cy + (q[:, 1] - cy) / ee; V[r] = q
    for _ in range(4): V[r] = (np.roll(V[r], 1, 0) + 2 * V[r] + np.roll(V[r], -1, 0)) / 4
    # rapatkan tepi ke muka
    from scipy.spatial import cKDTree; dp = K[(K[:, 2] > zc) & (K[:, 1] > dagu - .03)]; t = cKDTree(dp[:, :2]); dd, i = t.query(V[r][:, :2], k=6); V[r, 2] = dp[i][..., 2].max(1) * .5 + dp[i][..., 2].mean(1) * .5 + .003; kunci = np.zeros(len(V)); kunci[r] = 1; near = cKDTree(V[r]).query(V)[0]; V = lembut(V, F, 6, .5, np.maximum(kunci, hal(.05, .09, near)))
    pin = np.maximum(hal(.030, .008, near), hal(my + .01, my + .05, V[:, 1])) * hal(dagu - .06, dagu - .02, V[:, 1]); V2, F2 = haluskan_bagi(V, F, 1) if False else (V, F)
    Z = simulasi(V, F, pin, [badan] + list(tabrak), 34, kaku=6., lipat=.05, massa=.18, jarak=.005, gesek=14.)
    y = Z[:, 1]; m_ = hal(my - .125 * k, my - .085 * k, y) * hal(my + .075 * k, my + .035 * k, y) * hal(.040 * k, .058 * k, np.abs(Z[:, 0])) * (1 - pin); Fz = np.vstack([np.array(f)[[[0, 1, 2], [0, 2, 3]]] if len(f) == 4 else [f] for f in badan[1]]) if False else None; Nk = normal(badan[0], badan[1]); hk = np.where(badan[0][:, 1] > my - .16 * k)[0]; tk = cKDTree(badan[0][hk])
    for _ in range(3):   # sekitar telinga dan rahang sering kusut: diratakan lalu didorong keluar kepala
        Z = lembut(Z, F, 10, .6, 1 - m_); d, i = tk.query(Z, k=5); i = hk[i]; h = ((Z[:, None] - badan[0][i]) * Nk[i]).sum(2).mean(1); g_ = np.where((d[:, 0] < .03) & (m_ > .01), np.maximum(.0065 - h, 0), 0); u_ = Z - [0, 0, zc]; u_[:, 1] = 0; Z = Z + u_ / np.maximum(np.linalg.norm(u_, axis=1, keepdims=True), 1e-6) * g_[:, None]
    return Z, F, r
def rok(P, atas=.06, bawah=.06, mekar=.10, longgar=.014):
    """rok panjang dari pinggang; mekar = tambahan jari-jari di kelim"""
    k = P.k; N = 72; th = np.linspace(-np.pi, np.pi, N, endpoint=False); d = np.stack([np.sin(th), 0 * th, np.cos(th)], 1); y0 = P.pgl[1] + atas; ys = np.linspace(y0, bawah, 26); r = np.zeros(N); B = []
    for y in ys: r = np.maximum(r, P.jari(max(y, P.kaki[1] + .05), th, .03) + longgar) if y > P.lutut[1] else r; B.append(d * (r + mekar * ((y0 - y) / (y0 - bawah)) ** .8 * (1 + .10 * np.sin(th * 9)))[:, None] + [0, y, 0])
    V, F = kisi(np.stack(B), True); return V, F
def bobot_rok(P, V, W, mulai):
    """kain di bawah panggul dibagi dua paha dengan peralihan lebar di tengah supaya tidak robek waktu melangkah"""
    J = P.JN; W = W.copy(); y = V[:, 1]; u = np.clip((mulai - y) / (mulai - P.kaki[1]), 0, 1); s = hal(-.13, .13, V[:, 0]); B = np.zeros_like(W); lu = np.clip((mulai - P.lutut[1]) / (mulai - P.kaki[1]), .1, 1); pg = 1 - .92 * hal(0, .30, u); bt = hal(lu - .12, lu + .22, u) * .80
    for sd, k in (('L', s), ('R', 1 - s)): B[:, J.index('DEF-thigh.' + sd)] = k * (1 - pg) * (1 - bt); B[:, J.index('DEF-shin.' + sd)] = k * (1 - pg) * bt
    B[:, J.index('DEF-hips')] = pg; t = hal(0, .10, mulai - y)[:, None]; return W * (1 - t) + B * t
def hiasan(P, V, F, apa, o):
    """potongan kecil di atas kain: tanda nama, lencana, pangkat, lubang tali kartu"""
    N = normal(V, F); from scipy.spatial import cKDTree; dp = np.where(N[:, 2] > .2)[0]; t = cKDTree(V[dp][:, :2]); L = []
    def tempel(x, y, w, h, warna, naik=.004, seg=4):
        X, Y = np.meshgrid(np.linspace(x - w / 2, x + w / 2, seg), np.linspace(y - h / 2, y + h / 2, 3)); d, i = t.query(np.stack([X.ravel(), Y.ravel()], 1), k=4); z = V[dp[i]][..., 2].max(1); z = np.polyval(np.polyfit(X.ravel(), z, 2), X.ravel()) + naik; B = np.stack([X.ravel(), Y.ravel(), z], 1).reshape(3, seg, 3); v, f = kisi(B); L.append(Bagian(v, [g[::-1] for g in f], warna, 0, tepi_=False))
    yb = P.bahu[1]
    for a in apa:
        if a == 'nama': tempel(-.085, yb - .150, .075, .016, 5); tempel(-.085, yb - .150, .058, .005, 4, .0055)
        if a == 'lencana': tempel(.085, yb - .145, .032, .036, 6); tempel(.085, yb - .145, .018, .02, 10, .0055)
        if a == 'kartu':
            tempel(.0, yb - .31, .060, .088, 4, .012); tempel(0, yb - .300, .026, .030, 5, .0135); tempel(0, yb - .335, .044, .006, 8, .0135)
            for m in (1, -1):
                q = np.array([[m * (.062 * (1 - u) ** .7 + .004), yb + .055 - .325 * u, 0] for u in np.linspace(0, 1, 14)]); d, i = t.query(q[:, :2], k=4); q[:, 2] = np.convolve(np.pad(V[dp[i]][..., 2].max(1), 1, 'edge'), [.25, .5, .25], 'valid') + .0065; B = np.stack([q - [.005, 0, 0], q + [.005, 0, 0]], 1); v, f = kisi(B); L.append(Bagian(v, [g[::-1] for g in f], 1, 0, tepi_=False))
    if 'pangkat' in apa:
        dk = cKDTree(V)
        for m in (1, -1):
            q = np.array([[m * x, 0, P.bahu[2] - .005] for x in np.linspace(.080, .148, 6)]); B = []
            for dz in (-.021, .021): p = q + [0, 0, dz]; d, i = cKDTree(V[:, [0, 2]]).query(p[:, [0, 2]], k=12); p[:, 1] = np.polyval(np.polyfit(p[:, 0], V[i][..., 1].max(1), 2), p[:, 0]) + .005; B.append(p)
            v, f = kisi(np.stack(B)); L.append(Bagian(v, f if m > 0 else [g[::-1] for g in f], 9, 0, tepi_=False))
    return L
