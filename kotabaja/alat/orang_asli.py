"""Orang hasil pindai Renderpeople -> rangka & gerakan game. Hasil ditulis ke aset/orang_rp (TIDAK masuk repo, lisensi melarang disebar).
Pakai: python orang_asli.py <nama> --sumber <folder godot scratch> --rp <folder hasil bongkar zip> --mentah <folder sementara>
Sesudah semua nama selesai: godot --headless --path . -s alat/kemas_orang.gd -- <folder sementara>"""
import sys, os, glob, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import orang as OR, gerak as GR
arg = lambda n: sys.argv[sys.argv.index(n) + 1]
RP, TMP = arg('--rp'), arg('--mentah'); OR.OUT = os.path.join(os.path.dirname(OR.OUT), 'orang_rp'); os.makedirs(OR.OUT, exist_ok=True); os.makedirs(TMP, exist_ok=True); JN = OR.JN; GR.Badan.telunjuk = .96; GR.Badan.jempol = (.85, .05); GR.Badan.jok = (-.085, -.05); GR.Badan.bebas = .024; GR.Badan.telinga = np.array([-.012, -.032, -.050]); GR.Badan.hp = .36
# nama: folder sumber, tinggi (m), sisa segitiga, jenis gerak
DAFTAR = {'rp_pemain': ('manuel', 1.74, 1.0), 'rp_pemain2': ('nathan', 1.76, 1.0), 'rp_pemain3': ('sophia', 1.65, 1.0), 'rp_pria1': ('nathan', 1.76, .42), 'rp_pria2': ('manuel', 1.71, .40), 'rp_wanita': ('sophia', 1.63, .50), 'rp_hijab': ('posed', 1.62, .26)}
for n, m in (('rp_pemain', 'pemain'), ('rp_pemain2', 'pemain'), ('rp_pemain3', 'pemain'), ('rp_pria1', 'pria1'), ('rp_pria2', 'pria2'), ('rp_wanita', 'wanita2')): OR.GERAK[n] = OR.GERAK[m]; OR.DIAM[n] = OR.DIAM[m]
PETA = {'root': 'DEF-hips', 'hip': 'DEF-hips', 'spine_01': 'DEF-spine.001', 'spine_02': 'DEF-spine.002', 'spine_03': 'DEF-spine.003', 'neck': 'DEF-neck', 'head': 'DEF-head'}
for a, A in (('l', 'L'), ('r', 'R')):
    for u, v in (('shoulder', 'shoulder'), ('upperarm', 'upper_arm'), ('lowerarm', 'forearm'), ('hand', 'hand'), ('upperleg', 'thigh'), ('lowerleg', 'shin'), ('foot', 'foot'), ('ball', 'toe'), ('upperarm_twist', 'upper_arm'), ('lowerarm_twist', 'forearm'), ('upperleg_twist', 'thigh'), ('lowerleg_twist', 'shin')): PETA[f'{u}_{a}'] = f'DEF-{v}.{A}'
    for k in (1, 2, 3): PETA[f'thumb_0{k}_{a}'] = f'DEF-thumb.0{k}.{A}'; PETA.update({f'{f}_0{k}_{a}': f'DEF-f_{f}.0{k}.{A}' for f in ('index', 'middle', 'ring', 'pinky')})
def baca(f, sisa):
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=f, use_anim=False)
    o = max((x for x in bpy.data.objects if x.type == 'MESH'), key=lambda x: len(x.data.vertices)); rangka = next((x for x in bpy.data.objects if x.type == 'ARMATURE'), None); y = lambda q: np.array([q[0], q[2], -q[1]]); jp = {}; nm = [g.name for g in o.vertex_groups]
    if rangka:
        for b in rangka.data.bones: jp[b.name] = y(rangka.matrix_world @ b.head_local)
    M = o.matrix_world.copy(); o.modifiers.clear(); o.parent = None
    if sisa < 1: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = sisa; m.use_collapse_triangulate = True
    me = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); me.calc_loop_triangles(); V = np.array([y(M @ v.co) for v in me.vertices]); L = np.array([t.loops[:] for t in me.loop_triangles]); T = np.array([t.vertices[:] for t in me.loop_triangles]); uv = np.zeros(len(me.loops) * 2); me.uv_layers.active.data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
    G = [[(nm[g.group], g.weight) for g in v.groups] for v in me.vertices]; return V, T, L, uv, G, jp
def tekstur(nama, sumber):
    from PIL import Image, ImageFilter
    Image.MAX_IMAGE_PIXELS = None; f = lambda *a: next(x for k in a for x in glob.glob(f'{RP}/{sumber}/tex/*_{k}.jpg')); buka = lambda p, s, m='RGB': Image.open(p).convert(m).resize((s, s), Image.LANCZOS)
    pindai = sumber != 'posed'; w = buka(f('dif', 'basecolor'), 2048); w.save(f'{TMP}/{nama}_w.png'); buka(f('norm', 'normals'), 1024).save(f'{TMP}/{nama}_n.png')
    k = np.array(buka(f('gloss'), 1024, 'L') if pindai else buka(f('roughness'), 1024, 'L'), float) / 255; k = 1 - k * .8 if pindai else k; b, c = [np.array(buka(f(x), 1024, 'L').filter(ImageFilter.MaxFilter(7)), float) / 255 if pindai else np.zeros((1024, 1024)) for x in ('mask01', 'mask02')]
    Image.fromarray((np.stack([k, b, c], 2).clip(0, 1) * 255).astype(np.uint8)).save(f'{TMP}/{nama}_k.png'); g = (np.array(w.resize((1024, 1024)), float) / 255) ** 2.2 @ [.2126, .7152, .0722]; return [float((g * m).sum() / max(m.sum(), 1e-6)) if m.sum() > 100 else .3 for m in (b, c)]
nama = sys.argv[1]; sumber, tinggi, sisa = DAFTAR[nama]; V, T, L, uv, G, jp = baca(glob.glob(f'{RP}/{sumber}/*.fbx')[0], sisa); s = tinggi / (V[:, 1].max() - V[:, 1].min()); aw = next((k for k in jp if k.endswith('_root')), '')[:-4]; g0 = jp[aw + 'hip'] if jp else (V.max(0) + V.min(0)) / 2; V = (V - [g0[0], V[:, 1].min(), g0[2]]) * s; dasar = np.array([g0[0], 0, g0[2]]); jp = {k: v - dasar for k, v in jp.items()}; W = np.zeros((len(V), len(JN)))
if jp:
    J = {}
    for k, v in jp.items():
        d = PETA.get(k[len(aw):])
        if d and 'twist' not in k and not k.endswith('_root'): J[d] = v * s
    for i, g in enumerate(G):
        for k, w in g: W[i, JN.index(PETA.get(k[len(aw):], 'DEF-head'))] += w
    W /= np.maximum(W.sum(1, keepdims=True), 1e-9); print(nama, 'sendi tanpa pasangan', [n for n in JN[1:] if n not in J], 'titik tanpa bobot', int((W.sum(1) < .5).sum())); V, P = OR.samakan(V, W, J); dy = V[:, 1].min(); V[:, 1] -= dy; P = {k: v - [0, dy, 0] for k, v in P.items()}; P['root'] = np.zeros(3)
    kp = V[W[:, JN.index('DEF-head')] > .6]; kp = kp[kp[:, 1] > P['DEF-head'][1] + .02]; mata = P['DEF-head'][1] + (jp[aw + 'eye_l'][1] - jp[aw + 'head'][1]) * s; kn = W[:, JN.index('DEF-head')] > .5
    b = [('kulit', V[:3] * 0 + P['DEF-hips'], np.array([[0, 1, 2]]), W[:3], np.ones((3, 3)))]; ub = kp[kp[:, 1] > mata - .02]; OR.buat_helm(b, kp[:, 1].max(), mata, (ub[:, 2].max() + ub[:, 2].min()) / 2 - .004, ub); OR.tulis(nama, b, 1, P)
    f = OR.OUT + '/gerak.json'; import fcntl
    with open(OR.OUT + '/.kunci', 'w') as q: fcntl.flock(q, fcntl.LOCK_EX); g = json.load(open(f)) if os.path.exists(f) else {}; g.update(OR.INFO); json.dump(g, open(f, 'w'), sort_keys=True)
N = OR.normal(V, T); ku = np.hstack([L.reshape(-1, 1) * 0 + T.reshape(-1, 1), np.round(uv[L.reshape(-1)] * 16384)]).astype(np.int64); u, i0, I = np.unique(ku, axis=0, return_index=True, return_inverse=True); v = T.reshape(-1)[i0]; UV = uv[L.reshape(-1)][i0] * [1, -1] + [0, 1]; k = np.argsort(-W[v], 1)[:, :4]; w = np.take_along_axis(W[v], k, 1); w /= np.maximum(w.sum(1, keepdims=True), 1e-9)
I = I.reshape(-1, 3)[:, [0, 2, 1]]   # Godot: searah jarum jam
lum = tekstur(nama, sumber)
def rambut_panjang():   # rambut Sophia terurai sampai dada: tandai titiknya supaya bisa diganti potongan lain
    from PIL import Image, ImageFilter
    w = Image.open(f'{TMP}/{nama}_w.png').convert('RGB').resize((1024, 1024)); a = (np.array(w, float) / 255) ** 2.2; k = np.array(Image.open(f'{TMP}/{nama}_k.png').convert('RGB'), float) / 255; l = a @ [.2126, .7152, .0722]; L = Image.fromarray((l.clip(0, 1) ** .45 * 255).astype(np.uint8)); r = np.array(L.filter(ImageFilter.GaussianBlur(3)), float); beda = np.array(Image.fromarray(np.abs(np.array(L, float) - r).clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(6)), float)
    m = ((l < .20) | (beda > 5)) & (k[..., 1] < .4) & (k[..., 2] < .4); m = np.array(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(9)).filter(ImageFilter.GaussianBlur(4)), float) / 255
    p = V[v]; q = m[(UV[:, 1] * 1023).astype(int).clip(0, 1023), (UV[:, 0] * 1023).astype(int).clip(0, 1023)]; muka = ((p[:, 0] / .056) ** 2 + ((p[:, 1] - 1.522) / np.where(p[:, 1] > 1.522, .080, .088)) ** 2 < 1) & (p[:, 2] > .035); return ((q > .5) & ~muka & (p[:, 1] > 1.18) & (np.abs(p[:, 0]) < .20)).astype(np.uint8)
RT = rambut_panjang().tobytes() if sumber == 'sophia' else b''
open(f'{TMP}/{nama}.raw', 'wb').write(b''.join([V[v].astype('<f4').tobytes(), N[v].astype('<f4').tobytes(), UV.astype('<f4').tobytes(), k.astype('<i4').tobytes(), w.astype('<f4').tobytes(), I.astype('<i4').tobytes(), RT])); json.dump(dict(sumber=sumber, titik=len(v), segitiga=len(I), rangka=bool(jp), lum=lum, rambut=bool(RT)), open(f'{TMP}/{nama}.json', 'w'))
print(nama, 'titik', len(v), 'segitiga', len(I), 'tinggi', round(V[:, 1].max(), 3), 'terang baju/celana', [round(x, 3) for x in lum])
