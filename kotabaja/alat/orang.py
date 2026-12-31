"""Orang: tubuh MakeHuman (CC0) + gerakan Quaternius (CC0) + pakaian buatan sendiri -> glb siap pakai.
Pakai: python orang.py <nama|semua> --sumber <folder godot scratch>"""
import json, gzip, struct, sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import gerak as GR
from scipy.spatial import cKDTree
SB = sys.argv[sys.argv.index('--sumber') + 1]; MH = SB + '/anny/anny/data/mpfb2/'; UAL = SB + '/oga/ual/Animation Library[Standard]/Godot/AnimationLibrary_Godot_Standard.glb'
OUT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'aset', 'orang'))
# --- sumber rangka & gerakan ---
raw = open(UAL, 'rb').read(); nj = struct.unpack('<I', raw[12:16])[0]; U = json.loads(raw[20:20 + nj]); UB = raw[28 + nj:]
UN = U['nodes']; J = U['skins'][0]['joints']; JN = [UN[i]['name'] for i in J]; PAR = {c: i for i, x in enumerate(UN) for c in x.get('children', [])}
def q2m(q):
    x, y, z, w = q; return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
def m2q(m):
    from scipy.spatial.transform import Rotation as R; return R.from_matrix(m).as_quat()
def lok(i):
    x = UN[i]; m = np.eye(4); m[:3, :3] = q2m(x.get('rotation', [0, 0, 0, 1])); m[:3, 3] = x.get('translation', [0, 0, 0]); return m
def glob(i): return glob(PAR[i]) @ lok(i) if i in PAR else lok(i)
G0 = {UN[i]['name']: glob(i) for i in J}; IND = {n: next((UN[p]['name'] for p in [PAR.get(i)] if p in J), None) for i, n in zip(J, JN)}
def acc(k):
    a = U['accessors'][k]; v = U['bufferViews'][a['bufferView']]; n = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]; assert a['componentType'] == 5126
    return np.frombuffer(UB, np.float32, a['count'] * n, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, n)
PEMAIN = ('pemain', 'rp_pemain', 'rp_pemain2', 'rp_pemain3', 'pp_1', 'pp_2', 'pp_3')
PETA = {'pelvis': 'DEF-hips', 'spine_01': 'DEF-spine.001', 'spine_02': 'DEF-spine.002', 'spine_03': 'DEF-spine.003', 'neck_01': 'DEF-neck', 'head': 'DEF-head', 'Root': 'DEF-hips'}
for a, A in (('l', 'L'), ('r', 'R')):
    for u, v in (('clavicle', 'shoulder'), ('upperarm', 'upper_arm'), ('lowerarm', 'forearm'), ('hand', 'hand'), ('thigh', 'thigh'), ('calf', 'shin'), ('foot', 'foot'), ('ball', 'toe')): PETA[f'{u}_{a}'] = f'DEF-{v}.{A}'
    for f in ('index', 'middle', 'pinky', 'ring'): PETA.update({f'{f}_0{k}_{a}': f'DEF-f_{f}.0{k}.{A}' for k in (1, 2, 3)})
    PETA.update({f'thumb_0{k}_{a}': f'DEF-thumb.0{k}.{A}' for k in (1, 2, 3)})
# --- tubuh ---
VG = json.load(open(MH + 'mesh_metadata/basemesh_vertex_groups.json')); RIG = json.load(open(MH + 'rigs/standard/rig.game_engine.json')); RIG = RIG.get('bones', RIG); W0 = json.load(open(MH + 'rigs/standard/weights.game_engine.json'))['weights']
B0 = []; FF = {}; grp = ''
for l in open(MH + '3dobjs/base.obj'):
    if l.startswith('v '): B0.append([float(x) for x in l.split()[1:4]])
    elif l.startswith('g '): grp = l.split()[1]
    elif l.startswith('f '): FF.setdefault(grp, []).append([int(x.split('/')[0]) - 1 for x in l.split()[1:]])
B0 = np.array(B0)
def target(n, k, V):
    for l in gzip.open(MH + 'targets/macrodetails/' + n + '.target.gz', 'rt'):
        p = l.split()
        if len(p) == 4 and p[0].isdigit(): V[int(p[0])] += k * np.array([float(x) for x in p[1:]])
def minrot(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); v = np.cross(a, b); c = a @ b
    if c < -.9999: return np.diag([-1., -1, 1])
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
def putar(ax, t):
    ax = ax / np.linalg.norm(ax); K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]]); return np.eye(3) + np.sin(t) * K + (1 - np.cos(t)) * K @ K
def anak(n):
    if n.startswith('DEF-hand'): return n.replace('hand', 'f_middle.01')
    c = [k for k in JN if IND[k] == n]; return c[0] if len(c) == 1 else ({'DEF-spine.003': 'DEF-neck', 'DEF-hips': 'DEF-spine.001'}.get(n))
def samakan(V, W, jp):
    """putar tulang supaya pose diamnya sama dengan rangka gerakan; jp = posisi sendi asal"""
    R = {}; P = {}
    for n in JN[1:]:
        p = IND[n]; Rp = R.get(p, np.eye(3)); P[n] = P[p] + Rp @ (jp[n] - jp[p]) if p in P else jp[n].copy(); a = anak(n)
        if a and 'toe' not in n and 'foot' not in n and 'spine' not in n and 'hips' not in n and 'neck' not in n and 'shoulder' not in n: R[n] = minrot(Rp @ (jp[a] - jp[n]), G0[a][:3, 3] - G0[n][:3, 3]) @ Rp
        else: R[n] = np.eye(3) if ('foot' in n or 'toe' in n) else Rp
    for s in 'LR':   # putar lengan agar jempol searah
        h, t = f'DEF-hand.{s}', f'DEF-thumb.01.{s}'; ax = np.array([1. if s == 'L' else -1., 0, 0]); f = lambda v: np.arctan2(v[2], v[1]); m = R[h] @ (jp[t] - jp[h]); g = G0[t][:3, 3] - G0[h][:3, 3]
        d = (f(g) - f(m) + np.pi) % (2 * np.pi) - np.pi; d *= ax[0]
        for n in JN:
            if n.endswith('.' + s) and ('hand' in n or 'f_' in n or 'thumb' in n): R[n] = putar(ax, d) @ R[n]
            elif n == f'DEF-forearm.{s}': R[n] = putar(ax, d * .55) @ R[n]
        for n in JN:
            if n.endswith('.' + s) and ('f_' in n or 'thumb' in n): P[n] = P[IND[n]] + R[IND[n]] @ (jp[n] - jp[IND[n]])
    Z = np.zeros_like(V)
    for k, n in enumerate(JN[1:], 1): Z += W[:, k:k + 1] * ((V - jp[n]) @ R[n].T + P[n])
    return Z, P
def tubuh(jk, berat=0., otot=0., tinggi=1.):
    V = B0.copy(); target(f'asian-{jk}-young', 1, V); u = f'universal-{jk}-young-'; b = abs(berat)
    target(u + 'averagemuscle-averageweight', 1 - b, V); target(u + ('averagemuscle-maxweight' if berat >= 0 else 'averagemuscle-minweight'), b, V)
    V *= .1; c = lambda n: V[VG[n][0][0]:VG[n][0][1] + 1].mean(0); V[:, 1] -= c('joint-ground')[1]; jp = {}
    for b, d in RIG.items():
        if PETA.get(b) and b != 'Root': jp[PETA[b]] = c(d['head']['cube_name']) if d['head'].get('cube_name') else V[d['head']['vertex_indices']].mean(0) if 'vertex_indices' in d['head'] else np.array(d['head']['default_position'])[[0, 2, 1]] * [1, 1, -1]
    W = np.zeros((len(V), len(JN)))
    for b, L in W0.items():
        if b in PETA:
            for i, w in L: W[i, JN.index(PETA[b])] += w
    kosong = np.where(W.sum(1) < 1e-4)[0]; isi = np.where(W.sum(1) >= 1e-4)[0]; W[kosong] = W[isi[cKDTree(V[isi]).query(V[kosong])[1]]]; W /= W.sum(1, keepdims=True)
    Z, P = samakan(V, W, jp)
    dy = min(Z[:13380, 1].min(), 9); Z[:, 1] -= dy; P = {k: v - [0, dy, 0] for k, v in P.items()}; P['root'] = np.zeros(3); s = tinggi
    return Z * s, W, {k: v * s for k, v in P.items()}, {n: Z[VG[n][0][0]:VG[n][0][1] + 1].mean(0) * s for n in VG if n.startswith('joint-') and len(VG[n]) == 1}
# --- alat jaring ---
def tri(F): return np.array([t for f in F for t in ([f[0], f[1], f[2]], [f[0], f[2], f[3]])[:len(f) - 2]])
def normal(V, T):
    n = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); N = np.zeros_like(V); [np.add.at(N, T[:, k], n) for k in range(3)]; return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
def ringkas(V, T, *x):
    u, i = np.unique(T, return_inverse=True); return (V[u], i.reshape(-1, 3), *[a[u] for a in x])
def haluskan(V, T, n, k=.5, kunci=None):
    e = np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); e = np.vstack([e, e[:, ::-1]]); d = np.bincount(e[:, 0], minlength=len(V))[:, None]; V = V.copy()
    for _ in range(n):
        S = np.zeros_like(V); np.add.at(S, e[:, 0], V[e[:, 1]]); D = (S / np.maximum(d, 1) - V) * k
        if kunci is not None: D[kunci] = 0
        V += D
    return V
def kurangi(V, T, rasio, C=None):
    if rasio >= 1: return V, T, C
    import bpy
    me = bpy.data.meshes.new('t'); me.from_pydata(V.tolist(), [], T.tolist()); o = bpy.data.objects.new('t', me); bpy.context.scene.collection.objects.link(o); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = rasio; m.use_symmetry = False
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles(); v = np.array([x.co[:] for x in e.vertices]); t = np.array([x.vertices[:] for x in e.loop_triangles]); bpy.data.objects.remove(o)
    return v, t, None if C is None else C[cKDTree(V).query(v)[1]]
def tepi_halus(V, T, n=6):
    """ratakan garis tepi (kelim baju, lubang muka) tanpa mengubah bagian lain"""
    V = V.copy(); e = np.sort(np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1); u, c = np.unique(e, axis=0, return_counts=True); b = u[c == 1]; b = np.vstack([b, b[:, ::-1]])
    for _ in range(n): S = np.zeros_like(V); np.add.at(S, b[:, 0], V[b[:, 1]]); d = np.bincount(b[:, 0], minlength=len(V)); k = d == 2; V[k] = V[k] * .4 + S[k] / 2 * .6
    return V
def rapikan(t): return np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
def buat_helm(bag, atas, my, z0, ub):
    """atas: ubun-ubun; my: tinggi mata; z0: tengah kepala; ub: titik kepala"""
    H = [atas + .035 - .001]; r0 = .5 * (atas - (my - .055)) + .035; cy = my + .012; th = np.linspace(.12, 2.05, 15); a = np.linspace(-np.pi, np.pi, 32, endpoint=False); hz = z0 + .004
    lz, lx = (ub[:, 2].max() - ub[:, 2].min()) / 2 + .030, abs(ub[:, 0]).max() + .030; ly = atas - cy + .034; ps = [[lx * np.sin(k) * np.sin(x), cy + ly * np.cos(k), hz + lz * np.sin(k) * np.cos(x)] for k in th for x in a] + [[0, cy + ly, hz]]
    f = lambda j, i: [[j * 32 + i, (j + 1) * 32 + i, j * 32 + (i + 1) % 32], [j * 32 + (i + 1) % 32, (j + 1) * 32 + i, (j + 1) * 32 + (i + 1) % 32]]; mk = lambda j, i: abs(a[i] + np.pi / 32) < 1.12 and j >= 6
    for m, ok, k in (('helm', lambda j, i: not mk(j, i), 1.), ('kaca_helm', lambda j, i: mk(j, i) and j <= 11, 1.02)):
        t = [x for j in range(14) for i in range(32) if ok(j, i) for x in f(j, i)] + ([[448 + 32, i, (i + 1) % 32] for i in range(32)] if m == 'helm' else []); q, t = ringkas((np.array(ps) - [0, cy, hz]) * k + [0, cy, hz], np.array(t)); w = np.zeros((len(q), len(JN))); w[:, JN.index('DEF-head')] = 1; bag.append((m, q, t, w, np.ones((len(q), 3))))
def buat(nama, jk, lengan='pendek', bawah='celana', kepala='rambut', kulit=(.50, .30, .19), detail=1., berat=0., tinggi=1., warna=None):
    V, W, P, C = tubuh(jk, berat, 0, tinggi); BD = tri(FF['body']); TT = tri(FF['helper-tights']); bag = []; tree = cKDTree(V[:18002]); Wt = W[:18002]
    pusat = lambda T: V[T].mean(1)
    neck, hips, hand, elbow, ankle, knee = P['DEF-neck'], P['DEF-hips'], abs(P['DEF-hand.L'][0]), abs(P['DEF-forearm.L'][0]), P['DEF-foot.L'][1], P['DEF-shin.L'][1]; bahu = abs(P['DEF-upper_arm.L'][0])
    ujung = {'pendek': bahu + (elbow - bahu) * .72, 'panjang': hand - .015}[lengan]; pinggang = hips[1] + .02; ujung_baju = hips[1] - .13
    def tambah(v, t, m, c=None, rasio=1., kelim=None):
        v, t, c = kurangi(v, t, rasio, c); w = Wt[tree.query(v)[1]]
        if kelim is not None:
            v = tepi_halus(v, t, 3); w2 = haluskan(w, t, 26, .6); w2 = np.clip(w2, 0, None); k = rapikan((kelim - v[:, 1]) / .12)[:, None]; w = w * (1 - k) + w2 * k; w /= w.sum(1, keepdims=True)
        bag.append((m, v, t, w, c if c is not None else np.ones((len(v), 3))))
    # kulit
    p = pusat(BD); tutup = np.zeros(len(BD), bool); ax = abs(p[:, 0]); torso = (p[:, 1] < neck[1] - .015) & (ax < bahu + .02); lgn = (ax >= bahu - .03) & (ax < ujung - .03) & (p[:, 1] > pinggang); kaki = p[:, 1] < pinggang + .1
    leher = np.linalg.norm((p - neck) * [1, .9, 1], axis=1) < .098; tutup = (torso & ~leher) | lgn | (kaki & (ax < bahu + .1))
    if kepala in ('hijab',): tutup |= (p[:, 1] < neck[1] + .02) & (ax < bahu + .02)
    c = np.ones((len(V), 3)); mata = [C['joint-l-eye'], C['joint-r-eye']]; mulut = C['joint-mouth']; el = lambda q, r: np.clip(1 - np.linalg.norm((V - q) / r, axis=1), 0, 1)[:, None]
    dep = max(V[:13380][abs(V[:13380, 0]) < .01][:, 2][abs(V[:13380][abs(V[:13380, 0]) < .01][:, 1] - mulut[1]) < .01]); lip = np.clip(el([0, mulut[1] - .001, dep - .004], [.030, .0125, .022]) * 2.2, 0, 1); c = c * (1 - lip * [.08, .30, .26])
    for m in mata:
        s = np.sign(m[0]); a = np.clip(el(m + [s * .004, .0225, .02], [.026, .0055, .03]) * 3, 0, 1) * (.92 if jk == 'male' else .75); c = c * (1 - a * .62); c = c * (1 - np.clip(el(m + [0, 0, .008], [.024, .013, .02]) * 1.3, 0, 1) * .06)
    pipi = sum(el([s * .035, mulut[1] + .028, dep - .03], [.028, .024, .03]) for s in (1, -1)); c = c * (1 - pipi * [0, .10, .08])
    v, t, cc = ringkas(V, BD[~tutup], c); kep = v[t].mean(1)[:, 1] > neck[1] + .02; tambah(*ringkas(v, t[kep], cc)[:2], 'kulit', ringkas(v, t[kep], cc)[2], min(1, detail * 1.5)); q = ringkas(v, t[~kep], cc); tambah(q[0], q[1], 'kulit', q[2], detail * .8)
    # mata
    for g, s in (('helper-l-eye', 0), ('helper-r-eye', 1)):
        v, t = ringkas(V, tri(FF[g]))[:2]; d = np.linalg.norm((v - [mata[s][0], mata[s][1], v[:, 2].max()])[:, :2], axis=1); k = (d < .0062)[:, None]; tambah(v, t, 'mata', np.where(k, [.05, .03, .02], [.78, .75, .72]))
    n = normal(V, TT)
    # baju
    p = pusat(TT); ax = abs(p[:, 0]); jubah = bawah == 'gamis'; bj = (p[:, 1] > (ujung_baju if not jubah else hips[1] - .10)) & (ax < ujung) & (np.linalg.norm((p - neck) * [1, .8, 1], axis=1) > .078)
    v, t, nn = ringkas(V, TT[bj], n); v = haluskan(v, t, 7); nn = normal(v, t); u = rapikan((neck[1] - v[:, 1]) / (neck[1] - ujung_baju)); s = rapikan((abs(v[:, 0]) - bahu) / (ujung - bahu)); lebar = .015 + .014 * u * (abs(v[:, 0]) < bahu) + .013 * s
    v = v + nn * lebar[:, None]; 
    pg = v[(v[:, 1] < hips[1] + .10) & (v[:, 1] > hips[1] - .02) & (abs(v[:, 0]) < bahu + .06)]; ex, ez = abs(pg[:, 0]).max() + .006, (pg[:, 2].max() - pg[:, 2].min()) / 2 + .006; cz = (pg[:, 2].max() + pg[:, 2].min()) / 2; bw = (v[:, 1] < hips[1] + .05) & (abs(v[:, 0]) < bahu + .1); q = v[bw] - [0, 0, cz]
    g = np.hypot(q[:, 0] / ex, q[:, 2] / ez) + 1e-6; f = 1 + (np.maximum(1 / g, 1) - 1) * rapikan((hips[1] + .05 - q[:, 1]) / .07); q[:, 0] *= f; q[:, 2] *= f; v[bw] = q + [0, 0, cz]
    k = rapikan((v[:, 1] - ujung_baju) / .30); bawahan = (v[:, 1] < hips[1] + .2) & (abs(v[:, 0]) < bahu); lip = .006 * np.sin(np.arctan2(v[:, 2], v[:, 0]) * 9 + v[:, 1] * 14) * (1 - k); v[bawahan] += (nn * lip[:, None])[bawahan]; tambah(tepi_halus(v, t, 12), t, 'baju', rasio=detail, kelim=hips[1] + .10)
    # bawahan
    if not jubah:
        cl = (p[:, 1] < pinggang + .03) & (p[:, 1] > ankle - .03) & (ax < bahu + .1); v, t = ringkas(V, TT[cl])[:2]; v = haluskan(v, t, 6); nn = normal(v, t); u = rapikan((hips[1] - v[:, 1]) / (hips[1] - ankle)); lip = .004 * np.sin(v[:, 1] * 70 + np.sign(v[:, 0]) + v[:, 2] * 25) * rapikan(1 - abs(v[:, 1] - knee) / .16) + .005 * np.sin(v[:, 1] * 95) * rapikan(1 - abs(v[:, 1] - ankle) / .12)
        tambah(tepi_halus(v + nn * (np.where(v[:, 1] > ujung_baju + .025, -.014, .010 + .017 * u + lip))[:, None], t), t, 'celana', rasio=detail)
    else:
        N = 28; H = 14; ps = []; a = np.linspace(0, 2 * np.pi, N, endpoint=False); vk = V[13380 - 1:0:-1]
        for j in range(H):
            u = j / (H - 1); y = hips[1] + .02 + (ankle - .01 - hips[1] - .02) * u; rx = .168 + .10 * u + .02 * np.sin(np.pi * min(1, u * 3)); rz = .135 + .11 * u; g = 1 + .05 * u * np.sin(a * 7 + 1.3); ps += [[rx * g[i] * np.cos(a[i]), y, hips[2] + .035 + rz * g[i] * np.sin(a[i])] for i in range(N)]
        ps = np.array(ps); t = np.array([x for j in range(H - 1) for i in range(N) for x in ([j * N + i, j * N + (i + 1) % N, (j + 1) * N + i], [j * N + (i + 1) % N, (j + 1) * N + (i + 1) % N, (j + 1) * N + i])]); w = np.zeros((len(ps), len(JN)))
        for i, q in enumerate(ps):
            u = (hips[1] - q[1]) / (hips[1] - ankle); s = rapikan(q[0] / .24 + .5); 
            for sd, k in (('L', s), ('R', 1 - s)): w[i, JN.index('DEF-thigh.' + sd)] = k * min(1, u * 2.2) * (.75 - .3 * max(0, u - .5)); w[i, JN.index('DEF-shin.' + sd)] = k * max(0, u - .5) * .9
            w[i, 1] = 1 - w[i].sum()
        bag.append(('baju', ps, t, w, np.ones((len(ps), 3))))
    # sepatu: selubung cembung telapak kaki
    from scipy.spatial import ConvexHull
    kb = V[:13380]
    for sd in (1, -1):
        f = kb[(kb[:, 1] < ankle + .012) & (kb[:, 0] * sd > 0)]; o = f.mean(0) * [1, 0, 1]; f = (f - o) * [1.10, 1.0, 1.045] + o; f[:, 1] = np.where(f[:, 1] < .03, f[:, 1] * .3, f[:, 1] + .008)
        f = f[np.unique(np.round(f / .011).astype(int), axis=0, return_index=True)[1]]; h = ConvexHull(f); t = h.simplices.copy(); c0 = f.mean(0); m = np.einsum('ij,ij->i', np.cross(f[t[:, 1]] - f[t[:, 0]], f[t[:, 2]] - f[t[:, 0]]), f[t].mean(1) - c0) < 0; t[m] = t[m][:, ::-1]; v, t = ringkas(f, t)[:2]
        tambah(v, t, 'sepatu', np.where((v[:, 1] < .02)[:, None], .95, .38) * np.ones((len(v), 3)), 1)
    # kepala
    hd = P['DEF-head']; ub = V[:13380][V[:13380, 1] > neck[1] + .03]; atas = ub[:, 1].max(); z0 = (ub[:, 2].max() + ub[:, 2].min()) / 2 - .004; my = mata[0][1]; dagu = mulut[1] - .05; kv = V[:13380]
    def cangkang(prof, tebal, muka, m, ikat=None, N=36, luar=None):
        """selubung kepala dari sinar: prof = daftar (y), muka(sudut, y) -> dibuang"""
        a = np.linspace(-np.pi, np.pi, N, endpoint=False); ps = []; pakai = {}; dirs = np.stack([np.sin(a), 0 * a, np.cos(a)], 1); ku = V[:18002]; ku = ku[(abs(ku[:, 0]) < .165)]
        for y in prof:
            for d in dirs:
                b = ku[abs(ku[:, 1] - y) < .016] - [0, 0, z0]; al = b @ d; sm = np.linalg.norm(b - al[:, None] * d - [0, 1, 0] * b[:, 1:2], axis=1) < .022; r = al[sm & (al > 0)].max(initial=.03); ps.append([d[0] * r, y, z0 + d[2] * r])
        ps = np.array(ps); H = len(prof); R = np.linalg.norm(ps[:, [0, 2]] - [0, z0], axis=1).reshape(H, N)
        for _ in range(3): R = (np.roll(R, 1, 1) + 2 * R + np.roll(R, -1, 1)) / 4; R[1:-1] = (R[:-2] + 2 * R[1:-1] + R[2:]) / 4
        R = R + np.array([[tebal(y, x) for x in a] for y in prof]); ps = np.array([[R[j, i] * dirs[i, 0], prof[j], z0 + R[j, i] * dirs[i, 2]] for j in range(H) for i in range(N)]); ps = np.vstack([ps, [0, prof[0] + .006, z0]])
        t = [[H * N, i, (i + 1) % N] for i in range(N)]
        for j in range(H - 1):
            for i in range(N):
                if not muka(a[i] + np.pi / N, (prof[j] + prof[j + 1]) / 2): t += [[j * N + i, (j + 1) * N + i, j * N + (i + 1) % N], [j * N + (i + 1) % N, (j + 1) * N + i, (j + 1) * N + (i + 1) % N]]
        ps, t = ringkas(ps, np.array(t)); w = np.zeros((len(ps), len(JN)))
        ps = tepi_halus(ps, t, 10)
        if ikat: w = ikat(ps)
        else: w[:, JN.index('DEF-head')] = 1
        bag.append((m, ps, t, w, np.ones((len(ps), 3))))
    if kepala == 'rambut':
        garis = lambda x: my + .062 - .085 * rapikan((abs(x) - .75) / .75) - .035 * rapikan((abs(x) - 1.75) / .5)
        cangkang(list(np.linspace(atas + .002, my - .062, 20)), lambda y, x: .009 + .011 * rapikan((y - my) / .08) + .003 * np.sin(x * 11 + y * 160), lambda x, y: y < garis(x), 'rambut', N=48)
    if kepala == 'hijab':
        dd = P['DEF-spine.003'][1] - .02
        def ikat(ps): w = Wt[tree.query(ps)[1]]; k = rapikan((ps[:, 1] - (dagu - .045)) / .06)[:, None]; h = np.zeros_like(w); h[:, JN.index('DEF-head')] = 1; s = np.zeros_like(w); s[:, JN.index('DEF-spine.003')] = 1; return h * k + (1 - k) * (.5 * s + .5 * w)
        cangkang(list(np.linspace(atas + .004, dd, 30)), lambda y, x: .013 + .010 * rapikan((dagu - y) / .05) + .004 * np.sin(x * 7 + y * 40) * rapikan((dagu + .01 - y) / .08), lambda x, y: ((x / .80) ** 2 + ((y - (my - .016)) / .068) ** 2) < 1, 'kerudung', ikat, 48)
    ih = len(bag); buat_helm(bag, atas, my, z0, ub)
    # potong helm agar bahu tidak tertembus: cukup sampai dagu
    return bag, ih, P
def tulis(nama, bag, ih, P):
    """rakit glb: rangka baru, jaring, gerakan"""
    N = [{'name': 'Orang', 'children': [1]}]; id = {n: k + 1 for k, n in enumerate(JN)}; bin = bytearray(); BV = []; AC = []
    def a(x, ct, ty, tgt=None, mm=False):
        while len(bin) % 4: bin.append(0)
        b = x.tobytes(); BV.append(dict(buffer=0, byteOffset=len(bin), byteLength=len(b), **({'target': tgt} if tgt else {}))); bin.extend(b); d = dict(bufferView=len(BV) - 1, componentType=ct, count=len(x), type=ty)
        if mm: d['min'] = np.atleast_1d(x.min(0)).tolist(); d['max'] = np.atleast_1d(x.max(0)).tolist()
        if ct in (5121,) and ty == 'VEC4' and x.dtype == np.uint8 and tgt == 34962 and mm is None: d['normalized'] = True
        AC.append(d); return len(AC) - 1
    f32 = lambda x: np.ascontiguousarray(x, np.float32)
    for n in JN:
        p = IND[n]; gp = G0[p][:3, :3] if p else np.eye(3); q = m2q(gp.T @ G0[n][:3, :3]); t = gp.T @ (P[n] - P[p]) if p else np.zeros(3); ch = [id[k] for k in JN if IND[k] == n]; N.append(dict(name=n, rotation=[float(v) for v in q], translation=[float(v) for v in t], **({'children': ch} if ch else {})))
    ib = []
    for n in JN: m = np.eye(4); m[:3, :3] = G0[n][:3, :3]; m[:3, 3] = P[n]; ib.append(np.linalg.inv(m).T.flatten())
    MT = []; ms = []; ME = []
    def me(nm, L):
        pr = []
        for m, v, t, w, c in L:
            if m not in ms: ms.append(m); MT.append(dict(name=m, pbrMetallicRoughness=dict(baseColorFactor=[.6, .6, .6, 1], metallicFactor=0, roughnessFactor=.7), doubleSided=m in ('kerudung', 'helm', 'baju')))
            k = np.argsort(-w, 1)[:, :4]; ww = np.take_along_axis(w, k, 1); ww /= ww.sum(1, keepdims=True); col = np.hstack([np.clip(c * 255 / 2.4 if c.max() > 1 else c * 255, 0, 255), np.full((len(c), 1), 255)]).astype(np.uint8)
            uv = np.stack([v[:, 0] * 2, v[:, 1] * 2], 1); AT = dict(POSITION=a(f32(v), 5126, 'VEC3', 34962, True), NORMAL=a(f32(normal(v, t)), 5126, 'VEC3', 34962), TEXCOORD_0=a(f32(uv), 5126, 'VEC2', 34962), JOINTS_0=a(k.astype(np.uint8), 5121, 'VEC4', 34962), WEIGHTS_0=a(f32(ww), 5126, 'VEC4', 34962), COLOR_0=a(col, 5121, 'VEC4', 34962, None)); pr.append(dict(attributes=AT, indices=a(t.astype(np.uint32).reshape(-1), 5125, 'SCALAR', 34963), material=ms.index(m)))
        ME.append(dict(name=nm, primitives=pr)); N.append(dict(name=nm, mesh=len(ME) - 1, skin=0)); N[0]['children'].append(len(N) - 1)
    def satu(L):   # gabung bagian berbahan sama
        o = {}
        for m, v, t, w, c in L:
            if m in o: V, T, Q, D = o[m]; o[m] = (np.vstack([V, v]), np.vstack([T, t + len(V)]), np.vstack([Q, w]), np.vstack([D, c]))
            else: o[m] = (v, t, w, c)
        return [(m, *x) for m, x in o.items()]
    me('badan', satu(bag[:ih])); me('helm', satu(bag[ih:])); AN = []; sk = P['DEF-hips'][1] / G0['DEF-hips'][1, 3]
    pakai = ('Sitting_Idle_Loop', 'Sitting_Talking_Loop') if nama not in PEMAIN else ('Punch_Jab', 'Punch_Cross', 'Hit_Chest', 'Interact')
    simp = {}
    def sampler(S, i, o, ty): S.append(dict(input=i, output=a(f32(o), 5126, ty), interpolation='LINEAR'))
    for an in U['animations']:
        if an['name'] not in pakai: continue
        S = []; CH = []
        for c in an['channels']:
            n = UN[c['target']['node']].get('name'); h = c['target']['path']
            if n not in id or h == 'scale' or (h == 'translation' and n not in ('DEF-hips',)): continue
            s = an['samplers'][c['sampler']]; o = acc(s['output']); 
            if h == 'translation': o = o * sk
            if s['input'] not in simp: simp[s['input']] = a(f32(acc(s['input'])).reshape(-1), 5126, 'SCALAR', None, True)
            sampler(S, simp[s['input']], o, 'VEC3' if h == 'translation' else 'VEC4'); CH.append(dict(sampler=len(S) - 1, target=dict(node=id[n], path=h)))
        AN.append(dict(name=an['name'].replace('_Loop', '-loop'), samplers=S, channels=CH))
    BD = GR.Badan(P, JN, IND, G0, m2q); info = {}
    def rangkai(nm, H, wk, putar_=True):
        S = []; CH = []; n0 = len(H); w = np.array(wk, float); ti = a(f32(w), 5126, 'SCALAR', None, True); t1 = a(f32(np.array([0.])), 5126, 'SCALAR', None, True); L = [BD.lokal(R) for R, _ in H]; gp = G0['root'][:3, :3]; hp = np.array([gp.T @ Q['DEF-hips'] for _, Q in H])
        for n in JN[1:]:
            q = np.array([x[n] for x in L])
            for i in range(1, len(q)):
                if q[i] @ q[i - 1] < 0: q[i] = -q[i]
            diam = np.ptp(q, 0).max() < 1e-4
            if diam: sampler(S, t1, q[:1], 'VEC4')
            else: sampler(S, ti, np.vstack([q, q[:1] * np.sign(q[-1] @ q[0])]) if putar_ else q, 'VEC4')
            CH.append(dict(sampler=len(S) - 1, target=dict(node=id[n], path='rotation')))
        sampler(S, ti, np.vstack([hp, hp[:1]]) if putar_ else hp, 'VEC3'); CH.append(dict(sampler=len(S) - 1, target=dict(node=id['DEF-hips'], path='translation'))); AN.append(dict(name=nm + ('-loop' if putar_ else ''), samplers=S, channels=CH))
    for nm, v, gy in GERAK[nama]:   # semua klip langkah: 1 langkah penuh = 1 detik, laju asli dicatat di gerak.json
        n = 24 if nama in PEMAIN else 16; k = 3 if nama in PEMAIN else 2; H, T = GR.langkah(BD, v, gy, n, k); rangkai(nm, H, np.arange(n * k + 1) / n); info[nm] = [v, round(T, 4)]
    for nm, gy, bn in DIAM[nama]: H, l = GR.berdiri(BD, 9.6 if bn == 1 else 8.0, 10, gy, bn, LENGAN.get(nm)); rangkai(nm, H, np.arange(len(H) + 1) / 10)
    INFO[nama] = info
    for j in GR.MOTOR:
        for h, nm in ((0., 'Kemudi_'), (1., 'Henti_')): rangkai(nm + j, GR.kemudi(BD, j, h), np.arange(5) * .5, False)
        if nama in PEMAIN: H = GR.naik(BD, j); rangkai('Naik_' + j, H, np.arange(len(H)) / 24, False)
    if nama in PEMAIN:
        H = GR.lompat(BD); rangkai('Lompat', H, np.arange(len(H)) / 30, False)
        for k in 'LR': H = GR.lompat_lari(BD, k); rangkai('Lompat' + k, H, np.arange(len(H)) / 20, False)
        for j in GR.KABIN: rangkai('Setir_' + j, GR.setir(BD, j), np.arange(5) * .5, False); H = GR.masuk(BD, j); rangkai('Masuk_' + j, H, np.arange(len(H)) / 24, False)
    ibm = a(f32(np.array(ib)), 5126, 'MAT4')
    while len(bin) % 4: bin.append(0)
    js = json.dumps(dict(asset=dict(version='2.0', generator='kotabaja orang.py'), scene=0, scenes=[dict(nodes=[0])], nodes=N, meshes=ME, materials=MT, skins=[dict(joints=[id[n] for n in JN], inverseBindMatrices=ibm, skeleton=1)], animations=AN, accessors=AC, bufferViews=BV, buffers=[dict(byteLength=len(bin))])).encode(); js += b' ' * (-len(js) % 4); os.makedirs(OUT, exist_ok=True)
    open(f'{OUT}/{nama}.glb', 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(bin)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(bin), b'BIN\0') + bytes(bin)); print(nama, 'segitiga badan', sum(len(x[2]) for x in bag[:ih]), 'helm', sum(len(x[2]) for x in bag[ih:]), 'KB', (28 + len(js) + len(bin)) // 1024)
GERAK = {'pemain': [('Jalan1', .9, 'santai'), ('Jalan2', 1.45, 'pria'), ('Jalan3', 2.05, 'pria'), ('Lari1', 2.9, 'pria'), ('Lari2', 4.0, 'pria'), ('Lari3', 5.2, 'pria')], 'pria1': [('Jalan1', 1.25, 'pria')], 'pria2': [('Jalan1', 1.15, 'santai')], 'bapak': [('Jalan1', .98, 'bapak')], 'wanita1': [('Jalan1', 1.02, 'wanita')], 'wanita2': [('Jalan1', 1.18, 'wanita')]}
DIAM = {n: [(x, y, 2) for x in ('Ngobrol', 'Hp', 'Telepon', 'Pinggang', 'Tunggu', 'Kerja') + (('Las',) if n[0] != 'w' else ()) for y in ('wanita' if n[0] == 'w' else 'bapak' if n == 'bapak' else 'pria',)] * (n != 'pemain') + [('Diam', 'pria' if n in ('pemain', 'pria1') else 'santai' if n == 'pria2' else 'bapak' if n == 'bapak' else 'wanita', 1)] for n in GERAK}; LENGAN = {'Ngobrol': GR.ngobrol, 'Hp': GR.main_hp, 'Telepon': GR.telepon, 'Pinggang': GR.pinggang, 'Tunggu': GR.tunggu, 'Las': GR.las, 'Kerja': GR.kerja}; INFO = {}
ORANG = {'pemain': dict(jk='male', detail=.75, kulit=1), 'pria1': dict(jk='male', detail=.32, berat=-.2, tinggi=.99), 'pria2': dict(jk='male', lengan='panjang', detail=.32, berat=.25, tinggi=1.01), 'bapak': dict(jk='male', detail=.32, berat=.75, tinggi=.97), 'wanita1': dict(jk='female', lengan='panjang', bawah='gamis', kepala='hijab', detail=.34), 'wanita2': dict(jk='female', lengan='panjang', kepala='hijab', detail=.34, berat=.15, tinggi=1.02)}
if __name__ == '__main__':
    k = sys.argv[1]
    for n in ORANG if k == 'semua' else k.split(','): b, ih, P = buat(n, **{**ORANG[n], 'kulit': None}); tulis(n, b, ih, P)
    f = OUT + '/gerak.json'; g = json.load(open(f)) if os.path.exists(f) else {}; g.update(INFO); json.dump(g, open(f, 'w'), sort_keys=True)
