"""Tokoh: tiap orang punya tubuh, umur, muka, dan pakaian sendiri. Tubuh, rangka bobot, dan bentuk muka dari MakeHuman (CC0); kulit, baju, kerudung, dan rambut buatan sendiri.
Pakai: python tokoh.py <nama,nama|semua> --sumber <folder godot scratch> --mentah <folder sementara>; lalu godot --headless --path . -s alat/kemas_tokoh.gd -- <folder sementara>"""
import sys, os, json, gzip, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import orang as OR, gerak as GR, tokoh_kulit as KL
from scipy.spatial import cKDTree
arg = lambda n, d=None: sys.argv[sys.argv.index(n) + 1] if n in sys.argv else d
MH = OR.MH; TMP = arg('--mentah', '/tmp'); JN = OR.JN; NB = 13380
# --- jaring dasar dengan letak gambar MakeHuman ---
VT = []; FM = {}; g_ = ''
for l in open(MH + '3dobjs/base.obj'):
    if l.startswith('vt '): VT.append([float(x) for x in l.split()[1:3]])
    elif l.startswith('g '): g_ = l.split()[1]
    elif l.startswith('f '): FM.setdefault(g_, []).append([[int(q or 1) - 1 for q in x.split('/')[:2]] for x in l.split()[1:]])
VT = np.array(VT); B0 = OR.B0
def segitiga(F):   # -> (titik, letak gambar) per segitiga
    a = [[f[0], f[k], f[k + 1]] for f in F for k in range(1, len(f) - 1)]; a = np.array(a); return a[..., 0], a[..., 1]
_t = {}
def target(n):
    if n not in _t:
        i = []; d = []
        for l in gzip.open(MH + 'targets/' + n + '.target.gz', 'rt'):
            p = l.split()
            if len(p) == 4 and p[0].isdigit(): i.append(int(p[0])); d.append([float(q) for q in p[1:]])
        _t[n] = (np.array(i, int), np.array(d).reshape(-1, 3))
    return _t[n]
def tambah(V, n, k):
    if abs(k) > 1e-4: i, d = target(n); V[i] += k * d
def ubah(V, muka):
    """muka: {'nose/nose-scale-horiz': .5} -> nilai positif memakai -incr/-out/-up, negatif lawannya; mata, pipi, telinga dua sisi sekaligus"""
    LW = {'incr': 'decr', 'up': 'down', 'out': 'in', 'forward': 'backward', 'convex': 'concave', 'round': 'square'}
    for n, k in muka.items():
        d, b = n.split('/')
        for s in (('l-', 'r-') if d in ('eyes', 'cheek', 'ears') or b.startswith('hand') else ('',)):
            f = f'{d}/{s}{b}'
            if not os.path.exists(MH + 'targets/' + f + '.target.gz'):
                for u, v in LW.items():
                    p = f + '-' + (u if k >= 0 else v)
                    if os.path.exists(MH + 'targets/' + p + '.target.gz'): f = p; break
                else: raise SystemExit('target tidak ada: ' + n)
            tambah(V, f, abs(k))
def bentuk(o):
    """badan (dm) menurut jenis kelamin, umur 0..1 (0 = 13 th, .2 = 22 th, .5 = 45 th, .8 = 65 th), berat, otot, ras campuran Asia Tenggara, dan muka"""
    V = B0.copy(); jk = 'male' if o['pria'] else 'female'; u = o['umur']; A = {'child': max(0, (.12 - u) / .12) * .55, 'old': np.clip((u - .15) / .85, 0, 1) * .82}; A['young'] = 1 - A['child'] - A['old']; bt, ot = o.get('berat', 0), o.get('otot', 0)
    for a, w in A.items():
        if w <= 0: continue
        for r, k in o.get('ras', {'asian': .74, 'african': .16, 'caucasian': .10}).items(): tambah(V, f'macrodetails/{r}-{jk}-{a}', w * k)
        for m, km in (('averagemuscle', 1 - abs(ot)), ('maxmuscle' if ot > 0 else 'minmuscle', abs(ot))):
            for b, kb in (('averageweight', 1 - abs(bt)), ('maxweight' if bt > 0 else 'minweight', abs(bt))): tambah(V, f'macrodetails/universal-{jk}-{a}-{m}-{b}', w * km * kb)
        if not o['pria']: pass
    ubah(V, o.get('muka', {})); tambah(V, 'expression/units/asian/mouth-open', -.075); g = [OR.VG[f'helper-{x}'][0] for x in ('upper-teeth', 'lower-teeth')]
    for a in g: V[a[0]:a[1] + 1, 2] -= .035
    return V
# --- letak gambar kulit ---
TB, TBu = segitiga(FM['body']); PSB = B0[TB].mean(1); _gm = KL.Image.open(MH + 'textures/mpfb_inside-mouth.jpg').convert('L'); _gm = np.array(_gm, float) / 255; _c = VT[TBu].mean(1); DALAM = _gm[((1 - _c[:, 1]) * 2047).astype(int).clip(0, 2047), (_c[:, 0] * 2047).astype(int).clip(0, 2047)] > .5
KEPALA = (PSB[:, 1] > 5.42) & (abs(PSB[:, 0]) < 1.45) & ~DALAM
TELINGA = KEPALA & (abs(PSB[:, 0]) > .70) & (PSB[:, 2] < .62) & (PSB[:, 2] > -.15) & (PSB[:, 1] > 6.6) & (PSB[:, 1] < 7.75)
def uv_kulit():
    """letak per sudut segitiga badan: kepala dan leher di atas, sisanya (tangan, lengan, kaki) dikecilkan ke pita bawah"""
    u = np.zeros((len(TB), 3, 2)); q = KL.uv_kepala(B0[TB]); s = (q[..., 0].max(1) - q[..., 0].min(1)) > .5; q[s, :, 0] = np.where(q[s, :, 0] < .5, q[s, :, 0] + 1, q[s, :, 0]); u[KEPALA] = q[KEPALA]; m = VT[TBu]
    b = m * [.98, KL.PITA * .96 / 1.0] + [.01, .002]; tangan = (m[..., 1].mean(1) < .21) & (m[..., 0].mean(1) < .78); b[tangan] = m[tangan] * [1.25, KL.PITA * .96 / .21] + [0, .001]; b[~tangan] = m[~tangan] * [.10, .10] + [.89, .005]; u[~KEPALA] = b[~KEPALA]; u[DALAM] = [.985, .10]; return u
UVK = uv_kulit()
def peta_kulit():
    f = TMP + '/peta_kulit.npz'; m = KL.Peta.__new__(KL.Peta)
    if os.path.exists(f): z = np.load(f); m.P, m.M, m.isi = z['P'], z['M'], z['isi']; return m
    k = ~DALAM; m = KL.Peta(B0, TB[k], UVK[k], VT[TBu[k]]); np.savez(f, P=m.P, M=m.M, isi=m.isi); return m
# --- rangka ---
def bobot_dasar():
    W = np.zeros((len(B0), len(JN)))
    for b, L in OR.W0.items():
        if b in OR.PETA:
            for i, w in L: W[i, JN.index(OR.PETA[b])] += w
    ko = np.where(W.sum(1) < 1e-4)[0]; isi = np.where(W.sum(1) >= 1e-4)[0]; W[ko] = W[isi[cKDTree(B0[isi]).query(B0[ko])[1]]]; return W / W.sum(1, keepdims=True)
WD = bobot_dasar()
class Badan:
    """tubuh satu tokoh dalam meter, pose asli MakeHuman (lengan turun 45 derajat), plus cara membawanya ke pose diam rangka gerakan (lengan lurus ke samping)"""
    def __init__(s, o):
        V = bentuk(o) * .1; c = lambda n: V[OR.VG[n][0][0]:OR.VG[n][0][1] + 1].mean(0); V[:, 1] -= c('joint-ground')[1]; s.k = 1.; t = V[:NB, 1].max() - V[:NB, 1].min(); s.k = o['tinggi'] / t; V *= s.k; s.V = V; jp = {}
        for b, d in OR.RIG.items():
            h = d['head']
            if OR.PETA.get(b) and b != 'Root': jp[OR.PETA[b]] = c(h['cube_name']) if h.get('cube_name') else V[h['vertex_indices']].mean(0) if 'vertex_indices' in h else np.array(h['default_position'])[[0, 2, 1]] * [1, 1, -1] * s.k
        s.jp = jp; s.C = {n: c(n) for n in OR.VG if n.startswith('joint-') and len(OR.VG[n]) == 1}; Z, P = OR.samakan(V, WD, jp); s.dy = Z[:NB, 1].min(); s.P = {n: p - [0, s.dy, 0] for n, p in P.items()}; s.P['root'] = np.zeros(3); s.pohon = cKDTree(V[:NB])
    def pose(s, V, W): return OR.samakan(V, W, s.jp)[0] - [0, s.dy, 0]
    def bobot(s, V): d, i = s.pohon.query(V, k=4); w = 1 / (d + .002) ** 2; w /= w.sum(1, keepdims=True); return (WD[i] * w[..., None]).sum(1)
RAUT = {'mulut': {'mouth-open': .62}, 'senyum': {'mouth-corner-puller': .85, 'eye-left-slit': .25, 'eye-right-slit': .25}, 'alis': {'eyebrows-left-up': .75, 'eyebrows-right-up': .75, 'eye-left-opened-up': .3, 'eye-right-opened-up': .3}, 'kerut': {'eyebrows-left-down': .9, 'eyebrows-right-down': .9, 'eye-left-slit': .3, 'eye-right-slit': .3}, 'kedip': {'eye-left-closure': 1., 'eye-right-closure': 1.}}
def raut(o, e):
    D = np.zeros_like(B0)
    for n, k in RAUT[e].items(): tambah(D, 'expression/units/asian/' + n, k)
    return D
class Jaring:
    """kumpulan bagian; tiap bagian: titik (pose asli), segitiga, letak gambar, warna titik, bobot, geseran raut"""
    def __init__(s, b, o): s.b = b; s.o = o; s.S = {}
    def tambah(s, bahan, V, T, U, C, W=None, U2=None, D=None, N=None):
        V = np.asarray(V, float); n = len(V); W = s.b.bobot(V) if W is None else W; N = OR.normal(V, T) if N is None else N; s.S.setdefault(bahan, []).append((V, T, U, np.zeros((n, 2)) if U2 is None else U2, C, W, D or {}, N))
    def tulis(s, nama):
        inf = {'bagian': []}; bin = b''; RT = getattr(s, 'raut', None) or list(RAUT)
        for bahan, L in s.S.items():
            o = 0; X = [[] for _ in range(9)]
            for V, T, U, U2, C, W, D, N in L:
                Z = s.b.pose(V, W); Zn = s.b.pose(V + N * 1e-3, W) - Z; Zn /= np.maximum(np.linalg.norm(Zn, axis=1, keepdims=True), 1e-9); k = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, k, 1); w /= w.sum(1, keepdims=True); G = []
                for e in RT: G.append(s.b.pose(V + D[e], W) if e in D else Z)
                for a, x in zip(X, (Z, Zn, U, U2, C, k, w, T + o, np.stack(G))): a.append(x)
                o += len(V)
            A = [np.concatenate(a, 1 if i == 8 else 0) for i, a in enumerate(X)]; A[7] = A[7][:, [0, 2, 1]]; geser = bool(np.abs(A[8] - A[0]).max() > 1e-5)
            f = lambda x, t='<f4': x.astype(t).tobytes(); b = f(A[0]) + f(A[1]) + f(A[2] * [1, -1] + [0, 1]) + f(A[3]) + f(A[4]) + f(A[5], '<i4') + f(A[6]) + f(A[7], '<i4') + (f(A[8]) if geser else b''); inf['bagian'].append(dict(bahan=bahan, titik=o, segitiga=len(A[7]), raut=geser, mulai=len(bin))); bin += b
        open(f'{TMP}/{nama}.raw', 'wb').write(bin); inf['raut'] = RT; inf['pangkas'] = getattr(s, 'pangkas', 0); json.dump(inf, open(f'{TMP}/{nama}.json', 'w')); return {x['bahan']: x['segitiga'] for x in inf['bagian']}
def pecah(T, *x):
    """satukan sudut yang titik dan letak gambarnya sama -> indeks titik lama, letak, segitiga baru"""
    k = np.hstack([T.reshape(-1, 1)] + [np.round(a.reshape(-1, a.shape[-1]) * 8192) for a in x]).astype(np.int64); u, i, j = np.unique(k, axis=0, return_index=True, return_inverse=True); return T.reshape(-1)[i], [a.reshape(-1, a.shape[-1])[i] for a in x], j.reshape(-1, 3)
def kulit(J, b, pakai):
    """badan yang terlihat; pakai = topeng segitiga"""
    N = OR.normal(b.V[:NB], TB); D = {e: raut(J.o, e)[:NB] * .1 * b.k for e in RAUT}; i, (u,), t = pecah(TB[pakai], UVK[pakai]); J.tambah('kulit', b.V[i], t, u, np.ones((len(i), 4)), WD[i], None, {e: d[i] for e, d in D.items()}, N[i])
def mata(J, b):   # bola mata, gigi, lidah
    hw = np.zeros(len(JN)); hw[JN.index('DEF-head')] = 1
    for s in 'lr':
        r0 = OR.VG[f'helper-{s}-eye'][0]; q = b.V[r0[0]:r0[1] + 1]; c = (q.max(0) + q.min(0)) / 2; r = np.ptp(q[:, 1]) / 2; th = np.linspace(0, 1.75, 13); a = np.linspace(0, 2 * np.pi, 22, endpoint=False); P = np.array([[np.sin(t) * np.cos(x), np.sin(t) * np.sin(x), np.cos(t)] for t in th for x in a]); M = 22
        T = np.array([x for j in range(12) for i in range(M) for x in ([j * M + i, (j + 1) * M + i, (j + 1) * M + (i + 1) % M], [j * M + i, (j + 1) * M + (i + 1) % M, j * M + (i + 1) % M])]); U = np.stack([np.repeat(th, M) * np.cos(np.tile(a, 13)), np.repeat(th, M) * np.sin(np.tile(a, 13))], 1); tonjol = 1 + .035 * np.exp(-(np.repeat(th, M) / .42) ** 2)
        J.tambah('mata', c + P * r * tonjol[:, None], T, U, np.tile([0, 0, 0, 1.], (len(P), 1)), np.tile(hw, (len(P), 1)), None, None, P)
    for g, w in (('helper-upper-teeth', .33), ('helper-lower-teeth', .33), ('helper-tongue', .66)):
        T, _ = segitiga(FM[g]); u, t = np.unique(T, return_inverse=True); t = t.reshape(-1, 3); D = {e: raut(J.o, e)[u] * .1 * b.k for e in ('mulut',)}; J.tambah('mata', b.V[u], t, np.zeros((len(u), 2)), np.tile([w, 0, 0, 1.], (len(u), 1)), np.tile(hw, (len(u), 1)), None, D)
def simpan_kulit(nama, o):
    c, h, k = KL.lukis(peta_kulit(), MH, o); g = lambda a: KL.Image.fromarray((np.clip(a, 0, 1)[::-1] * 255 + .5).astype(np.uint8)); g(KL.srgb(c)).save(f'{TMP}/{nama}_w.png'); g(KL.normal_dari(h) * .5 + .5).resize((512, 512), KL.Image.BOX).save(f'{TMP}/{nama}_n.png')
# --- pakaian ---
import tokoh_baju as BJ, tokoh_rambut as RB, tokoh_pelengkap as PL
_sel = [[x[0] for x in q] for q in FM['helper-tights']]; _bdn = [[x[0] for x in q] for q in FM['body']]
def tanpa_telinga(badan):
    V = badan[0].copy(); q = B0[:len(V)]; m = (abs(q[:, 0]) > .74) & (q[:, 1] > 6.6) & (q[:, 1] < 7.8) & (q[:, 2] > -.2) & (q[:, 2] < .65); V[m, 0] *= .74 / abs(q[m, 0]); V[m, 2] *= .6; return V, badan[1]
def dandan(b, o):
    """kembalikan daftar BJ.Bagian menurut o['baju']"""
    P = BJ.Pola(b, _sel, _bdn); P.JN = JN; k = P.k; L = []; B = o['baju']; badan = (P.kulit, P.Fkulit); pj = P.pgl[1] - .02 * k; c = B.get('celana'); m = lambda **a: a; sv, sf, _ = BJ.sepatu(P, B.get('sepatu', 'kets')); lap = [badan, (sv, sf)]; selimut = (P.V + BJ.normal(P.V, P.F) * .007, P.F)
    if c:
        J = {'jeans': m(lurus=.55, lebar=.080, bawah=.022), 'bahan': m(lurus=.85, lebar=.088, bawah=.020), 'cingkrang': m(lurus=.8, lebar=.085, bawah=.10), 'pendek': m(lurus=.8, lebar=.09, bawah=P.lutut[1]), 'kulot': m(lurus=1., lebar=.125, bawah=.035), 'ketat': m(lurus=.25, lebar=.07, bawah=.05), 'kargo': m(lurus=.95, lebar=.095, bawah=.02)}[c]; V, F = P.celana(**J); pin = BJ.hal(P.pgl[1] + .03, P.pgl[1] + .06, V[:, 1]); V = BJ.simulasi(V, F, pin, lap, 24, kaku=12., lipat=.6 if c != 'kulot' else .15, massa=.35); V = BJ.lembut(V, F, 1, .4); W = BJ.lembut(b.bobot(V), F, 6, .5); x = BJ.Bagian(V, F, 2, 5 if c in ('bahan', 'kulot') else 6, BJ.koordinat(P, V, F), W); L.append(x); lap.append((V, F))
    r = B.get('rok')
    if r: V, F = BJ.rok(P, mekar=r); pin = BJ.hal(P.pgl[1] + .02, P.pgl[1] + .055, V[:, 1]); V = BJ.simulasi(V, F, pin, lap + [BJ.tabung_kaki(P)], 26, kaku=8., lipat=.2); V = BJ.lembut(V, F, 1, .4); L.append(BJ.Bagian(V, F, 2, 0, BJ.koordinat(P, V, F), BJ.bobot_rok(P, V, b.bobot(V), P.pgl[1] - .02))); lap.append((V, F))
    a = B.get('atas', 'kaus'); KK = {'kaus': m(lengan=.40, bawah=-.115 * k, leher=(.004, .034)), 'polo': m(lengan=.40, bawah=-.105 * k, leher=(.0, .030)), 'kemeja': m(lengan=.42, bawah=-.125 * k, leher=(.0, .026), longgar=.018), 'panjang': m(lengan=.97, bawah=-.125 * k, leher=(.0, .026), longgar=.018), 'gulung': m(lengan=.60, bawah=-.125 * k, leher=(.0, .026), longgar=.018), 'koko': m(lengan=.97, bawah=-.19 * k, leher=(.0, .018), longgar=.022), 'blus': m(lengan=.97, bawah=-.13 * k, longgar=.018, perut=.35), 'tunik': m(lengan=.97, bawah=-.42 * k, longgar=.02, mekar=.16, perut=.45), 'gamis': m(lengan=.97, bawah=.055 - P.pgl[1], longgar=.022, mekar=.13, perut=.4), 'daster': m(lengan=.62, bawah=.20 - P.pgl[1], longgar=.03, mekar=.14, perut=.7), 'jaket': m(lengan=.98, bawah=-.08 * k, leher=(.0, .030), longgar=.028, lebar_lengan=.028, perut=.8), 'jas': m(lengan=.97, bawah=-.17 * k, leher=(.0, .030), longgar=.022, lebar_lengan=.022, perut=.35), 'kardigan': m(lengan=.95, bawah=-.34 * k, leher=(.0, .03), longgar=.024, lebar_lengan=.022, perut=.5, mekar=.08)}
    masuk = B.get('masuk'); lr = B.get('luar'); luar_kain = lr in ('jas', 'jaket', 'kardigan'); jn = lr if luar_kain else a; A = dict(KK[jn]); A.update(B.get('ukuran', {})); kr = B.get('kerudung'); krh = B.get('kerah', {'polo': 'polo', 'kemeja': 'kemeja', 'panjang': 'kemeja', 'gulung': 'kemeja', 'koko': 'koko'}.get(a)); kd = B.get('rinci', {'kemeja': 1, 'panjang': 1, 'gulung': 1, 'koko': 3}.get(a, 2)); A['bawah'] = .03 * k if masuk and not luar_kain else A['bawah']
    V, F = P.atasan(**A); pin = BJ.hal(P.leher[1] - .05, P.leher[1] - .015, V[:, 1]) * (abs(V[:, 0]) < .10 * k); bawahan = [(q.V, q.F) for q in L]; panjang = A['bawah'] < -.25
    if masuk and not luar_kain: bw = BJ.hal(P.pgl[1] + .115, P.pgl[1] + .075, V[:, 1]) * ~P.di_lengan(V); pin = np.maximum(pin, bw)
    V = BJ.simulasi(V, F, pin, [badan, selimut] + ([] if masuk and not luar_kain else bawahan) + ([BJ.tabung_kaki(P)] if A['bawah'] < -.06 else []), 26, lipat=(.12 if o['pria'] else .06) if not luar_kain else .5, massa=.22 if not masuk else .30, kaku=8. if not luar_kain else 12.); V = BJ.lembut(V, F, 1, .35)
    for q in BJ.tepi(F):   # lingkar leher dirapikan
        if V[q][:, 1].min() > P.leher[1] - .11 * k:
            for _ in range(5): V[q] = (np.roll(V[q], 1, 0) + 2 * V[q] + np.roll(V[q], -1, 0)) / 4
    if masuk and not luar_kain:   # ujungnya masuk ke dalam celana atau rok
        V0 = V.copy(); q = BJ.hal(P.pgl[1] + .085, P.pgl[1] + .050, V[:, 1]) * ~P.di_lengan(V); th = np.linspace(-np.pi, np.pi, 72, endpoint=False); a_ = np.arctan2(V[:, 0], V[:, 2]); R = np.stack([P.jari(y, th, .014) for y in np.linspace(P.pgl[1] + .02, P.pgl[1] + .10, 9)]); R = (np.roll(R, 1, 1) + R + np.roll(R, -1, 1)) / 3; from scipy.ndimage import map_coordinates; r1 = map_coordinates(np.hstack([R, R[:, :1]]), [np.clip((V[:, 1] - P.pgl[1] - .02) / .01, 0, 8), (a_ + np.pi) / (2 * np.pi) * 72], order=1) + .0035; r0 = np.hypot(V[:, 0], V[:, 2]); g = 1 + (np.minimum(r1 / r0, 1.) - 1) * q; V[:, 0] *= g; V[:, 2] *= g; s_ = np.array([V[f_].mean(0) for f_ in F]); V, F, _ = BJ.tanpa(V, F, (s_[:, 1] < P.pgl[1] + .045) & ~P.di_lengan(s_))
    W = BJ.lembut(b.bobot(V), F, 14 if not panjang else 10, .5); W = BJ.bobot_rok(P, V, W, P.pgl[1] - .03) if panjang else campur_kelim(P, V, F, W) if A['bawah'] < -.06 else W; atasan = (V, F)
    if panjang and c:   # celana di balik rok panjang tidak perlu ada, cuma ujung bawahnya
        q = L[0]; s_ = np.array([q.V[f_].mean(0)[1] for f_ in q.F]); yk = P.pgl[1] + A['bawah'] + .10 * k; ok = s_ < yk; V_, F_, u_ = BJ.tanpa(q.V, q.F, ~ok); L[0] = BJ.Bagian(V_, F_, q.warna, q.rinci, BJ.koordinat(P, V_, F_), None if q.W is None else q.W[u_], q.t) if len(F_) else q
    if luar_kain:   # lapisan luar dibuka di depan; di baliknya hanya bagian kemeja yang kelihatan
        s = np.array([V[f_].mean(0) for f_ in F]); y0 = P.leher[1] - .03 * k; yb = P.pgl[1] + .10 * k; lb = {'jas': .010 + .062 * BJ.hal(yb, y0, s[:, 1]), 'jaket': .030 + .012 * BJ.hal(yb, y0, s[:, 1]), 'kardigan': .040 + .02 * BJ.hal(yb, y0, s[:, 1])}[lr] * k; F2 = [f_ for f_, x, w_ in zip(F, s, lb) if not (x[2] > 0 and abs(x[0]) < w_ and not P.di_lengan(x[None])[0])]; V2, F2, u_ = BJ.bersih(V, F2); W2 = W[u_]
        for q in BJ.tepi(F2):
            d_ = (abs(V2[q][:, 0]) < .13 * k) & (V2[q][:, 2] > 0)
            for _ in range(10): V2[q] = np.where(d_[:, None], (np.roll(V2[q], 1, 0) + 2 * V2[q] + np.roll(V2[q], -1, 0)) / 4, V2[q])
        L.append(BJ.Bagian(V2, F2, 1, B.get('rinci_luar', 0), BJ.koordinat(P, V2, F2), W2)); V3 = BJ.geser(V, F, -.007, 2); F3 = [f_ for f_, x, w_ in zip(F, s, lb) if x[2] > -.0 and abs(x[0]) < w_ + .035 and not P.di_lengan(x[None])[0]]; V3, F3, u_ = BJ.bersih(V3, F3); L.append(BJ.Bagian(V3, F3, 0, kd, BJ.koordinat(P, V3, F3), W[u_])); Vk = BJ.geser(V, F, -.006, 1)
        if krh: v, f = BJ.kerah(P, Vk, F, krh, B.get('celah', .10)); L.append(BJ.Bagian(v, f, B.get('w_kerah', 8), 0, None, None, False))
        # kerah jas rebah mengikuti bukaan
        if lr == 'jas':
            for sd in (1, -1):
                u = np.linspace(0, 1, 18); y = y0 + .012 + (yb - y0 - .012) * u; xl = (.010 + .062 * BJ.hal(yb, y0, y)) * k; w_ = (.012 + .058 * np.sin(np.pi * np.clip(u * .92 + .08, 0, 1)) ** .7) * k * (1 - .55 * BJ.hal(.80, 1., u)); dp = np.where(BJ.normal(V, F)[:, 2] > .1)[0]; tr = cKDTree(V[dp][:, :2]); K_ = []
                for t_ in (0, .5, 1.): q = np.stack([sd * (xl - .004 + w_ * t_), y - .006 * t_], 1); K_.append(np.stack([q[:, 0], q[:, 1], np.convolve(np.pad(V[dp[tr.query(q, k=4)[1]]][..., 2].max(1), 2, 'edge'), np.ones(5) / 5, 'valid') + .006 + .003 * t_ * (1 - t_)], 1))
                v, f = BJ.kisi(np.stack(K_)); L.append(BJ.Bagian(v, f if sd > 0 else [g[::-1] for g in f], 1, 0))
    else:
        L.append(BJ.Bagian(V, F, 0, kd, BJ.koordinat(P, V, F), W))
        if krh: v, f = BJ.kerah(P, V, F, krh, B.get('celah', .07), .0175 if lr == 'rompi' else .0065); L.append(BJ.Bagian(v, f, B.get('w_kerah', 8), 0, None, None, False))
    if lr == 'rompi':
        V2 = BJ.geser(V, F, .0075, 2); s = np.array([V2[f_].mean(0) for f_ in F]); t_, _, _, _ = P.lengan(s); y0 = P.leher[1] - .02 * k; lb = (.022 + .030 * BJ.hal(P.pgl[1] + .15, y0, s[:, 1])) * k; ok = ((t_ < .006) | ~P.di_lengan(s)) & (s[:, 1] > P.pgl[1] - .055 * k) & ~((s[:, 2] > 0) & (abs(s[:, 0]) < lb)); F2 = [f_ for f_, q in zip(F, ok) if q]; V2, F2, u_ = BJ.bersih(V2, F2)
        for q in BJ.tepi(F2):
            for _ in range(30): V2[q] = (np.roll(V2[q], 1, 0) + 2 * V2[q] + np.roll(V2[q], -1, 0)) / 4
        L.append(BJ.Bagian(V2, F2, 1, B.get('rinci_luar', 7), BJ.koordinat(P, V2, F2), W[u_])); atasan = (BJ.geser(V, F, .010, 3), F)
    if B.get('hias'): L += BJ.hiasan(P, *atasan, B['hias'], o)
    if masuk and not luar_kain and c: v, f = BJ.pita(P, L[0].V, None, P.pgl[1] + .055 * k, .034, .003); L.append(BJ.Bagian(v, f, 5, 11)); z = v[(abs(v[:, 0]) < .03) & (v[:, 2] > 0)][:, 2].max(); q = np.array([[x, P.pgl[1] + .055 * k + y, z + .003] for y in (-.014, .014) for x in (-.02, .02)]); L.append(BJ.Bagian(q, [[0, 1, 3, 2]], 6, 0))
    if kr:
        V, F, lb = BJ.kerudung(P, tanpa_telinga(badan), kr, B.get('dada', 0.), tabrak=[atasan]); V = BJ.lembut(V, F, 1, .3); t = (BJ.hal(.045 * k, .062 * k, abs(V[:, 0])) * BJ.hal(b.C['joint-mouth'][1] - .06 * k, b.C['joint-mouth'][1] - .02 * k, V[:, 1]))[:, None]; V = V * (1 - t) + BJ.lembut(V, F, 14, .5) * t; W = b.bobot(V)
        for s in 'LR': i, j = JN.index('DEF-upper_arm.' + s), JN.index('DEF-spine.003'); W[:, j] += W[:, i] * .62; W[:, i] *= .38
        W = BJ.lembut(W, F, 12, .5); hd = JN.index('DEF-head'); C = b.C['joint-mouth'][1]; t = BJ.hal(C - .075 * k, C - .035 * k, V[:, 1])[:, None]; H = np.zeros_like(W); H[:, hd] = 1; L.append(BJ.Bagian(V, F, 7, 12, BJ.koordinat(P, V, F), W * (1 - t) + H * t)); b.bungkus = True
    s = B.get('sepatu', 'kets'); v, f, c = BJ.sepatu(P, s); L.append(BJ.Bagian(v, f, np.where(c == 1, {'kets': 4, 'pantofel': 5, 'bot': 5, 'sandal': 5}[s], 3), 11, None, kaki_kaku(P, v), False)); b.P_ = P; b.sepatu = s; return L
def kaki_kaku(P, V):
    W = np.zeros((len(V), len(JN))); t = BJ.hal(P.b.jp['DEF-toe.L'][2] - .02, P.b.jp['DEF-toe.L'][2] + .03, V[:, 2]) * .8
    for s, m in (('L', 1), ('R', -1)): i = V[:, 0] * m > 0; W[i, JN.index('DEF-toe.' + s)] = t[i]; W[i, JN.index('DEF-foot.' + s)] = 1 - t[i]
    return W
def campur_kelim(P, V, F, W):   # kelim di bawah pinggang: gerak paha ikut separuh dan rata kiri kanan
    k = BJ.hal(P.pgl[1] + .05, P.pgl[1] - .08, V[:, 1]) * ~P.di_lengan(V); W2 = BJ.lembut(W, F, 30, .6); W2 = np.clip(W2, 0, None); H = np.zeros_like(W); H[:, JN.index('DEF-hips')] = 1; W2 = W2 * .62 + H * .38; k = k[:, None]; W = W * (1 - k) + W2 * k; return W / W.sum(1, keepdims=True)
def bvh(L):
    from mathutils.bvhtree import BVHTree; V = np.vstack([v for v, _ in L]); o = 0; F = []
    for v, t in L: F += (t + o).tolist(); o += len(v)
    return BVHTree.FromPolygons(V.tolist(), F, epsilon=0.)
def teduh(pohon, V, N, n=18, jauh=.16, angkat=.003):
    """bayangan lipatan: bagian langit yang terlihat dari tiap titik"""
    i = np.arange(n) + .5; f = np.arccos(1 - i / n * .92); t = np.pi * (1 + 5 ** .5) * i; A = np.stack([np.sin(f) * np.cos(t), np.sin(f) * np.sin(t), np.cos(f)], 1); w = A[:, 2]; r = np.zeros(len(V)); u = np.where(np.abs(N[:, :1]) < .9, [[1., 0, 0]], [[0, 1., 0]]); X = np.cross(N, u); X /= np.linalg.norm(X, axis=1, keepdims=True); Y = np.cross(N, X); cast = pohon.ray_cast
    for v in range(len(V)):
        p = (V[v] + N[v] * angkat).tolist(); D = A[:, :1] * X[v] + A[:, 1:2] * Y[v] + A[:, 2:] * N[v]; s = 0.
        for k in range(n):
            h = cast(p, D[k], jauh)[3]; s += w[k] * (1. if h is None else min(1., h / jauh) * .8)
        r[v] = s / w.sum()
    return r
def jarak_tepi(V, F):
    L = BJ.tepi(F)
    if not L: return np.ones(len(V))
    q = np.vstack([V[r] for r in L]); q = np.vstack([q + (np.vstack([np.roll(V[r], -1, 0) for r in L]) - q) * u for u in (0, .33, .66)]); return np.clip(cKDTree(q).query(V)[0] / .06, 0, 1)
def rangka(nama, b, o):
    """glb berisi rangka, gerakan, dan helm motor seukuran kepalanya"""
    import fcntl; OR.OUT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'aset', 'tokoh')); os.makedirs(OR.OUT, exist_ok=True); g = o.get('gerak') or (('bapak' if o['umur'] > .5 else 'pria') if o['pria'] else 'wanita');
    if nama not in OR.PEMAIN: OR.GERAK[nama] = [('Jalan1', {'bapak': .98, 'pria': 1.2, 'santai': 1.12, 'wanita': 1.08}[g], g)]; gd = 'wanita' if g == 'wanita' else 'bapak' if g == 'bapak' else 'pria'; OR.DIAM[nama] = [(x, gd, 2) for x in ('Ngobrol', 'Hp', 'Telepon', 'Pinggang', 'Tunggu', 'Kerja') + (('Las',) if g != 'wanita' else ())] + [('Diam', g, 1)]
    Z = b.pose(b.V[:NB], WD[:NB]); P = b.P; my = b.pose(b.C['joint-l-eye'][None], np.eye(len(JN))[[JN.index('DEF-head')]])[0, 1]; kp = Z[WD[:NB, JN.index('DEF-head')] > .6]; ub = kp[kp[:, 1] > my - .02]; L = [('kulit', Z[:3] * 0 + P['DEF-hips'], np.array([[0, 1, 2]]), WD[:3], np.ones((3, 3)))]; OR.buat_helm(L, kp[:, 1].max(), my, (ub[:, 2].max() + ub[:, 2].min()) / 2 - .004, ub); OR.INFO.clear(); OR.tulis(nama, L, 1, P)
    j = dict(gerak=OR.INFO[nama], mata=[round(float(my), 4), round(float(ub[:, 2].max()), 4)], kepala=[round(float(kp[:, 1].max()), 4), round(float(abs(ub[:, 0]).max()), 4), round(float(ub[:, 2].min()), 4)], tinggi=round(float(Z[:, 1].max()), 3), warna=o.get('warna', {}), topi=bool(o.get('topi')), pria=bool(o['pria'])); json.dump(j, open(OR.OUT + f'/{nama}.json', 'w'), sort_keys=True)
def bikin(nama, o):
    import time; t0 = time.time(); b = Badan(o); b.o = o; J = Jaring(b, o); L = dandan(b, o); X = [(q.V, BJ.TRI(q.F)) for q in L]; t1 = time.time()
    # kulit yang tertutup kain dibuang (sisakan dua lapis segitiga di tepi)
    kain = bvh(X); V = b.V[:NB]; N = OR.normal(V, TB); pk = np.zeros(NB, bool); ang = np.unique(TB)
    for v in ang: pk[v] = kain.ray_cast(V[v].tolist(), N[v].tolist(), .10)[0] is not None or kain.find_nearest(V[v].tolist(), .0015)[0] is not None
    for _ in range(2): buka = np.zeros(NB, bool); q = ~pk[TB].all(1); buka[TB[q].ravel()] = True; pk &= ~buka
    kaki_ = PSB[:, 1] * 0 + V[TB].mean(1)[:, 1] < b.P_.kaki[1] - .01; lihat = ~pk[TB].all(1) & ~(kaki_ & (b.sepatu != 'sandal'))
    if getattr(b, 'bungkus', False): lihat &= ~(pk[TB].all(1) & KEPALA) & ~TELINGA
    semua = bvh(X + [(V, TB[~DALAM])]); ao = np.ones(NB); q = np.unique(TB[lihat]); ao[q] = np.clip(teduh(semua, V[q], N[q], 14) * 1.25, 0, 1); D = {e: raut(o, e)[:NB] * .1 * b.k for e in RAUT}; i, (u,), t = pecah(TB[lihat & (KEPALA | DALAM)], UVK[lihat & (KEPALA | DALAM)]); C = np.ones((len(i), 4)); C[:, 0] = ao[i]; J.tambah('kulit', V[i], t, u, C, WD[i], None, {e: d[i] for e, d in D.items()}, N[i]); mata(J, b); K_ = Jaring(b, o); i, (u,), t = pecah(TB[lihat & ~KEPALA], UVK[lihat & ~KEPALA]); C = np.ones((len(i), 4)); C[:, 0] = ao[i]
    if len(t): K_.tambah('kulit', V[i], t, u, C, WD[i], None, None, N[i])
    for q, (v, t) in zip(L, X):
        n = OR.normal(v, t); a = np.clip(teduh(semua, v, n, 14) * 1.2, 0, 1); a = BJ.lembut(a[:, None], q.F, 2, .5)[:, 0]; C = np.stack([a, np.broadcast_to(q.warna, len(v)) / 16., np.full(len(v), q.rinci / 16.), jarak_tepi(v, q.F) if q.t else np.ones(len(v))], 1); W = q.W
        if W is None: W = dekat_kain(v, L, q) if q.V is not L[0].V else b.bobot(v)
        if q.rinci != 11:   # kain badan dan rok tidak ikut tangan yang kebetulan dekat
            tg = np.array([any(z in n for z in ('hand', 'f_', 'thumb', 'palm', 'forearm')) for n in JN]); lg_ = b.P_.di_lengan(v) & (v[:, 1] > b.P_.pgl[1] - .03); W = W.copy(); W[np.ix_(~lg_, tg)] = 0; j_ = W.sum(1); W[j_ < .05, JN.index('DEF-hips')] = 1; W /= W.sum(1, keepdims=True)
        uv = q.uv if q.uv is not None else np.stack([v[t][..., 0], v[t][..., 1]], -1); uv = uv - [0, b.P_.bahu[1]]; i, (u2,), t2 = pecah(t, uv); K_.tambah('pakaian', v[i], t2, np.zeros((len(i), 2)), C[i], W[i], u2, None, n[i])
    KP = RB.Kepala(V, N, B0[:NB], TB[KEPALA]); r = np.random.default_rng(o.get('benih', 1) + 11); H = Jaring(b, o); hw = np.zeros(len(JN)); hw[JN.index('DEF-head')] = 1; tp = o.get('topi'); helai = (RB.rambut(KP, o['gaya_rambut'], r, o.get('garis') or 0., 1., None if not tp else (lambda z: (7.60 if tp == 'peci' else 7.50) + .10 * z)) if o.get('gaya_rambut') and not o['baju'].get('kerudung') else []); bulu = RB.jenggot(KP, o['jenggot'], r) if o.get('jenggot') in ('tipis', 'tebal', 'kambing', 'bulat', 'brewok_t', 'brewok') else []
    for v, t, u, c, n in helai: H.tambah('helai', v, t, u, c, np.tile(hw, (len(v), 1)), None, None, n)
    DR = {e: raut(o, e)[:NB] * .1 * b.k for e in RAUT}; dk = cKDTree(V[np.unique(TB[KEPALA])]); un = np.unique(TB[KEPALA])
    for v, t, u, c, n in bulu: i = un[dk.query(v)[1]]; J.tambah('helai', v, t, u, c, WD[i], None, {e: d[i] for e, d in DR.items()}, n)
    PK = []
    if o.get('kacamata'): q = [b.V[OR.VG[f'helper-{x}-eye'][0][0]:OR.VG[f'helper-{x}-eye'][0][1] + 1] for x in 'lr']; PK += PL.kacamata(KP, [(x.max(0) + x.min(0)) / 2 for x in q], np.ptp(q[0][:, 1]) / 2, o['kacamata'], b.k)
    if tp: PK += getattr(PL, tp)(KP, b.k)
    for v, t, w in PK: n = OR.normal(v, t); K_.tambah('pakaian', v, t, np.zeros((len(v), 2)), np.tile([1, w / 16., (11 if o.get('kacamata') and not tp else 0) / 16., 1.], (len(v), 1)), np.tile(hw, (len(v), 1)), np.stack([v[:, 0] + 3, v[:, 1]], 1), None, n)
    if helai: H.tulis(nama + '_rambut')
    elif os.path.exists(f'{TMP}/{nama}_rambut.json'): os.remove(f'{TMP}/{nama}_rambut.json')
    rangka(nama, b, o)
    print(nama, J.tulis(nama), K_.tulis(nama + '_baju'), 'kain %.0f dtk, sisanya %.0f' % (t1 - t0, time.time() - t1)); simpan_kulit(nama, o); return b
def dekat_kain(v, L, ini):
    V = np.vstack([q.V for q in L if q.W is not None and q is not ini and q.rinci != 11]); W = np.vstack([q.W for q in L if q.W is not None and q is not ini and q.rinci != 11]); d, i = cKDTree(V).query(v, k=4); w = 1 / (d + .002); w /= w.sum(1, keepdims=True); return (W[i] * w[..., None]).sum(1)
