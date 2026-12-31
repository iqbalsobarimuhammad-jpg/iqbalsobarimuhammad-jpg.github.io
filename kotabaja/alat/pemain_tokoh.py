"""Badan tokoh utama: tiga dasar (dua cowok, satu cewek) buatan sendiri dengan muka, badan, baju, rambut, jenggot, topi, dan kacamata yang bisa diganti.
Tiap potong jadi berkas sendiri: pp_1 (kepala), pp_1_badan (kulit), pp_1_b_<baju>, pp_1_celana, pp_1_sepatu, pp_1_kerudung, pp_1_r_<rambut>, pp_1_j_<jenggot>, pp_1_t_<topi, kacamata, masker>.
Pakai: python pemain_tokoh.py --sumber <..> --mentah <..> pp_1 [baju,rambut,lengkap,kulit]"""
import sys, os, json, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import numpy as np; import tokoh as T; from tokoh import *; from peran import m as muka_
SAWO = [.88, .84, .80]
D = {
 'pp_1': dict(pria=True, umur=.16, tinggi=1.71, berat=-.10, otot=.15, garis_=-.07, benih=101, bayang=.18, gerak='santai', muka=muka_(oval=.35, mata=.30, hidung=-.15, mancung=.15, rahang=.10, dagu=.05, pipi=.05, telinga=.1, bibir_b=.1), alis=dict(lebat=1.7, tebal=.044)),
 'pp_2': dict(pria=True, umur=.19, tinggi=1.74, berat=.0, otot=.30, garis_=-.04, benih=102, bayang=.30, gerak='santai', muka=muka_(kotak=.30, rahang=.35, tulang=.35, mata=.10, hidung=.15, mancung=.30, dagu=.15, alis_miring=-.25, bibir_a=-.1), alis=dict(lebat=2.0, tebal=.055)),
 'pp_3': dict(pria=False, umur=.17, tinggi=1.60, berat=-.10, garis_=-.10, benih=103, gerak='wanita', bibir=[.46, .15, .125], muka=muka_(oval=.35, lancip=.15, mata=.42, hidung=-.25, mancung=.10, pipi=.20, bibir_a=.15, bibir_b=.25, dagu=-.10), alis=dict(lebat=1.5, tebal=.030, kuat=.72))}
LH = dict(leher=(-.020, .004))   # leher kaos lebih rapat
BAJU = {'kaos': dict(atas='kaus', ukuran=LH), 'kemeja': dict(atas='kemeja'), 'jaket': dict(atas='kaus', luar='jaket')}; BAJU_K = {'kaos_p': dict(atas='kaus', ukuran=dict(lengan=.97, **LH)), 'kemeja_p': dict(atas='panjang', masuk=False), 'jaket_k': dict(atas='kaus', luar='jaket', kerudung='segi')}
GESER = {   # geseran muka, nilai -1..1
 'lebar': {'head/head-scale-horiz': .55, 'head/head-fat': .25}, 'rahang': {'chin/chin-width': .75, 'chin/chin-bones': .5}, 'dagu': {'chin/chin-height': .75}, 'pipi': {'cheek/cheek-volume': .95}, 'mancung': {'nose/nose-scale-depth': .60, 'nose/nose-hump': .15}, 'hidung': {'nose/nose-scale-horiz': .60, 'nose/nose-nostrils-width': .35}, 'mata': {'eyes/eye-scale': .50}, 'miring': {'eyes/eye-corner1': -.45, 'eyes/eye-corner2': .55}, 'bibir': {'mouth/mouth-upperlip-volume': .75, 'mouth/mouth-lowerlip-volume': .75}, 'telinga': {'ears/ear-wing': .75, 'ears/ear-scale': .35}}
TUBUH = {   # berat/otot MakeHuman dilebihkan ditambah ukuran perut, pinggang, dada, lengan supaya bedanya kelihatan dari jauh
 'gemuk': (('berat', .95, 1.5), {'torso/measure-waist-circ': 1.1, 'torso/measure-hips-circ': .6, 'torso/measure-underbust-circ': .7, 'torso/torso-scale-depth': .35, 'stomach/stomach-pregnant': .42, 'arms/l-upperarm-fat': .8, 'arms/r-upperarm-fat': .8, 'legs/l-upperleg-fat': .6, 'legs/r-upperleg-fat': .6, 'neck/neck-circ': .35, 'head/head-fat': .55, 'neck/neck-double': .45}),
 'kurus': (('berat', -.85, 1.6), {'torso/measure-waist-circ': -.7, 'torso/measure-hips-circ': -.35, 'torso/measure-underbust-circ': -.6, 'torso/torso-scale-horiz': -.30, 'arms/l-upperarm-fat': -.7, 'arms/r-upperarm-fat': -.7, 'legs/l-upperleg-fat': -.5, 'legs/r-upperleg-fat': -.5, 'head/head-fat': -.4}),
 'otot': (('otot', .95, 1.25), {'torso/torso-vshape': .7, 'torso/torso-muscle-pectoral': .7, 'torso/torso-muscle-dorsi': .8, 'arms/l-upperarm-shoulder-muscle': .8, 'arms/r-upperarm-shoulder-muscle': .8, 'arms/l-upperarm-muscle': .9, 'arms/r-upperarm-muscle': .9, 'neck/neck-circ': .3}),
 'lemas': (('otot', -.70, 1.2), {'torso/torso-vshape': -.3})}
def geseran(o, b):   # geseran tiap bentuk untuk semua titik MakeHuman (meter)
    H = {e: raut(o, e) * .1 * b.k for e in RAUT}; V0 = bentuk(o)
    for n, t in GESER.items():
        q = np.zeros_like(B0)
        for a, k in t.items():
            try: ubah(q, {a: k})
            except SystemExit as e: print(e)
        H[n] = q * .1 * b.k
    sol = np.where(b.V[:NB, 1] < .03)[0]
    for n, ((a, k, kuat), tb) in TUBUH.items():
        d = (bentuk(dict(o, **{a: k})) - V0) * kuat; q = np.zeros_like(B0)
        for t, kk in tb.items():
            try: ubah(q, {t: kk})
            except SystemExit as e: print(e)
        d = (d + q) * .1 * b.k;  d[:, 1] -= d[sol, 1].mean(); lh = hal_(b.C['joint-neck'][1] + .02, b.C['joint-head'][1] + .04, b.V[:, 1]) if n in ('otot', 'lemas') else 0; H[n] = d * (1 - .5 * np.asarray(lh).reshape(-1, 1) if n in ('otot', 'lemas') else 1.)
    return H
hal_ = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
class Pemain:
    def __init__(s, nama):
        s.n = nama; s.o = dict(D[nama]); s.b = Badan(s.o); s.b.o = s.o; s.H = geseran(s.o, s.b); s.V = s.b.V[:NB]; s.N = OR.normal(s.V, TB); s.u = np.unique(TB[~DALAM]); s.t = cKDTree(s.V[s.u]); s.KP = RB.Kepala(s.V, s.N, B0[:NB], TB[KEPALA]); s.hw = np.zeros(len(JN)); s.hw[JN.index('DEF-head')] = 1
    def ikut(s, v, bentuk_, k=10, F=None, halus=0, tanpa_tangan=False):   # geseran kulit terdekat, dirata-rata
        t, u = s.t, s.u
        if tanpa_tangan: q = s.u[(WD[s.u][:, [i for i, n in enumerate(JN) if any(z in n for z in ('hand', 'f_', 'thumb', 'palm'))]].sum(1) < .2)]; t, u = cKDTree(s.V[q]), q
        d, i = t.query(v, k=k); w = 1 / (d + .006) ** 2; w /= w.sum(1, keepdims=True); R = {}
        for n in bentuk_:
            q = (s.H[n][u[i]] * w[..., None]).sum(1); R[n] = BJ.lembut(q, F, halus, .5) if halus and F is not None else q
        return R
    def tulis(s, akhir, J, raut_, pangkas=0): J.raut = raut_; J.pangkas = pangkas; return J.tulis(s.n + akhir)
    # ---- baju
    def baju(s):
        t0 = time.time(); b, o = s.b, s.o; S = dict(BAJU); nm = list(S)
        if not o['pria']: S.update(BAJU_K); nm = list(S)
        L = {}; X = {}
        for n in nm:
            o['baju'] = dict(S[n], celana='jeans', sepatu='kets'); L[n] = dandan(b, o)
        b.bungkus = False; bagi = {'celana': [L['kaos'][0]], 'sepatu': [L['kaos'][-1]]}
        for n in [x for x in nm if x != 'jaket_k']: q = L[n][1:-1]; bagi['b_' + n] = [x for x in q if not (np.isscalar(x.warna) and x.warna == 7)]
        for x in bagi['b_jaket']: x.warna = {0: 1, 1: 0}.get(x.warna, x.warna) if np.isscalar(x.warna) else x.warna
        if 'jaket_k' in L: bagi['kerudung'] = [x for x in L['jaket_k'][1:-1] if np.isscalar(x.warna) and x.warna == 7]
        # kulit yang tertutup tiap setelan -> bit
        V, N = s.V, s.N; bit = np.zeros(NB, int); setelan = [n for n in nm if n != 'jaket_k']
        def tertutup(Q):
            kain = bvh([(q.V, BJ.TRI(q.F)) for q in Q]); pk = np.zeros(NB, bool)
            for v in np.unique(TB): pk[v] = kain.ray_cast(V[v].tolist(), N[v].tolist(), .10)[0] is not None or kain.find_nearest(V[v].tolist(), .0015)[0] is not None
            for _ in range(2): buka = np.zeros(NB, bool); q = ~pk[TB].all(1); buka[TB[q].ravel()] = True; pk &= ~buka
            return pk
        dasar_ = tertutup(bagi['celana'] + bagi['sepatu']) | (V[:, 1] < b.P_.kaki[1] - .01); semua = np.ones(NB, bool)
        for i, n in enumerate(setelan): pk = tertutup(bagi['b_' + n] + bagi['celana']) | dasar_; bit |= pk.astype(int) << i; semua &= pk
        if 'kerudung' in bagi: pk = tertutup(bagi['kerudung']); bit |= pk.astype(int) << 6; tl = np.zeros(NB, bool); tl[TB[TELINGA].ravel()] = True; bit |= (tl.astype(int) << 6) * 1
        json.dump(setelan, open(f'{T.TMP}/{s.n}_setelan.jsn', 'w')); print(s.n, 'kain %.0f dtk' % (time.time() - t0)); t0 = time.time()
        # bayangan
        hdr = lambda Q: bvh([(q.V, BJ.TRI(q.F)) for q in Q] + [(V, TB[~DALAM])]); ko = hdr(bagi['b_kaos'] + bagi['celana'] + bagi['sepatu']); ao = np.ones(NB); q = np.unique(TB); ao[q] = np.clip(teduh(ko, V[q], N[q], 14) * 1.25, 0, 1)
        for akhir, topeng, rt in (('', KEPALA | DALAM, list(RAUT) + list(GESER) + list(TUBUH)), ('_badan', ~(KEPALA | DALAM) & ~semua[TB].all(1), list(TUBUH))):
            J = Jaring(b, o); i, (u,), t = pecah(TB[topeng], UVK[topeng]); C = np.ones((len(i), 4)); C[:, 0] = ao[i]; C[:, 1] = bit[i] / 255.; J.tambah('kulit', V[i], t, u, C, WD[i], None, {e: s.H[e][i] for e in rt}, N[i])
            if akhir == '': s.mata(J, rt)
            print(s.tulis(akhir, J, rt))
        tg = np.array([any(z in n for z in ('hand', 'f_', 'thumb', 'palm', 'forearm')) for n in JN])
        for nama, Q in bagi.items():
            J = Jaring(b, o); pohon = ko if nama in ('celana', 'sepatu', 'b_kaos') else hdr(Q + bagi['celana'])
            Ld = {'celana': L['kaos'], 'sepatu': L['kaos'], 'kerudung': L.get('jaket_k')}.get(nama) or L[nama[2:]]
            for q in Q:
                v = q.V; t = BJ.TRI(q.F); n = OR.normal(v, t); a = np.clip(teduh(pohon, v, n, 14) * 1.2, 0, 1); a = BJ.lembut(a[:, None], q.F, 2, .5)[:, 0]; C = np.stack([a, np.broadcast_to(q.warna, len(v)) / 16., np.full(len(v), q.rinci / 16.), jarak_tepi(v, q.F) if q.t else np.ones(len(v))], 1); W = q.W
                if W is None: W = dekat_kain(v, Ld, q) if q.V is not Ld[0].V else b.bobot(v)
                if q.rinci != 11: lg_ = b.P_.di_lengan(v) & (v[:, 1] > b.P_.pgl[1] - .03); W = W.copy(); W[np.ix_(~lg_, tg)] = 0; j_ = W.sum(1); W[j_ < .05, JN.index('DEF-hips')] = 1; W /= W.sum(1, keepdims=True)
                rt = list(TUBUH) + (['lebar'] if nama == 'kerudung' else []); G_ = {} if nama == 'sepatu' else s.ikut(v, rt, 12, q.F, 10, True)
                if nama != 'sepatu': G_['gemuk'] = G_['gemuk'] * 1.05
                uv = q.uv if q.uv is not None else np.stack([v[t][..., 0], v[t][..., 1]], -1); uv = uv - [0, b.P_.bahu[1]]; i, (u2,), t2 = pecah(t, uv); J.tambah('pakaian', v[i], t2, np.zeros((len(i), 2)), C[i], W[i], u2, {e: d[i] for e, d in G_.items()}, n[i])
            print(s.tulis('_' + nama, J, list(TUBUH) + (['lebar'] if nama == 'kerudung' else []), .5))
        print(s.n, 'baju lain %.0f dtk' % (time.time() - t0))
    def mata(s, J, rt):
        J0 = Jaring(s.b, s.o); mata(J0, s.b)
        for k, (V, F, U, U2, C, W, D_, N_) in enumerate(J0.S['mata']):
            R = {}
            if k < 2:
                r0 = OR.VG[f'helper-{"lr"[k]}-eye'][0]; i = np.arange(r0[0], r0[1] + 1); q = s.b.V[i]; c = (q.max(0) + q.min(0)) / 2
                for e in rt:
                    if e in RAUT: continue
                    q2 = q + s.H[e][i]; c2 = (q2.max(0) + q2.min(0)) / 2; R[e] = (V - c) * (np.ptp(q2[:, 1]) / np.ptp(q[:, 1]) - 1) + c2 - c
            else:
                g = ['helper-upper-teeth', 'helper-lower-teeth', 'helper-tongue'][k - 2]; u = np.unique(segitiga(FM[g])[0]); R = {e: s.H[e][u] for e in rt if e == 'mulut' or e not in RAUT}
            J.tambah('mata', V, F, U, C, W, U2, R, N_)
    # ---- rambut, jenggot, pelengkap
    def rambut(s, hanya=None):
        tb = np.unique(TB[~DALAM & ~KEPALA]); tb = tb[s.V[tb][:, 1] > s.b.jp['DEF-hips'][1]]; baju = (s.V[tb] + s.N[tb] * .014, s.N[tb]); ybahu = s.b.jp['DEF-neck'][1] if 'DEF-neck' in s.b.jp else s.V[tb][:, 1].max(); sp = np.zeros(len(JN)); sp[JN.index('DEF-spine.003')] = 1; kos = {}
        for g in [x for x in RB.P_ if x not in (('jepit', 'kuncir', 'poni', 'panjang', 'gelombang', 'sebahu', 'bob') if s.o['pria'] else ('undercut', 'crop', 'burst', 'jambul', 'sampir', 'tengah', 'mangkok', 'jabrik', 'mohawk', 'gondrong', 'gimbal'))]:
            r = np.random.default_rng(s.o['benih'] + 11); J = Jaring(s.b, s.o)
            for v, t, u, c, n in RB.rambut_p(s.KP, g, r, 1., baju, s.o['garis_'], not s.o['pria']):
                w = hal_(ybahu + .02, ybahu - .10, v[:, 1])[:, None] * .75; q = s.KP.u[s.KP.t.query(v)[1]]; J.tambah('helai', v, t, u, c, s.hw * (1 - w) + sp * w, B0[q][:, 1:] * .1, {e: d for e, d in s.ikut(v, ['lebar'], 14).items()}, n)
            kos[g] = s.tulis('_r_' + g, J, ['lebar'])['helai']
        print(s.n, kos)
    def lengkap(s):
        b = s.b; rt = ['mulut', 'senyum'] + [x for x in GESER if x not in ('telinga', 'mata', 'miring')] + ['gemuk', 'kurus']
        if s.o['pria']:
            for j in ('tipis', 'tebal', 'kambing', 'bulat', 'brewok_t', 'brewok'):
                J = Jaring(b, s.o); r = np.random.default_rng(s.o['benih'] + 5)
                for v, t, u, c, n in RB.jenggot(s.KP, j, r): c[:, 2] = 0; i = s.KP.u[s.KP.t.query(v)[1]]; J.tambah('helai', v, t, u, c, WD[i], None, {e: s.H[e][i] for e in rt}, n)
                s.tulis('_j_' + j, J, rt)
        q = [b.V[OR.VG[f'helper-{x}-eye'][0][0]:OR.VG[f'helper-{x}-eye'][0][1] + 1] for x in 'lr']; mt = [(x.max(0) + x.min(0)) / 2 for x in q]; rm = np.ptp(q[0][:, 1]) / 2
        B = {'snap': lambda: PL.topi(s.KP, b.k), 'balik': lambda: PL.balik(s.KP, b.k), 'bucket': lambda: PL.bucket(s.KP, b.k), 'kupluk': lambda: PL.kupluk(s.KP, b.k), 'peci': lambda: PL.peci(s.KP, b.k), 'hitam': lambda: PL.kacamata(s.KP, mt, rm, 'hitam', b.k), 'bening': lambda: PL.kacamata(s.KP, mt, rm, 'kotak', b.k), 'kain': lambda: PL.masker(s.KP, b.k, 1), 'medis': lambda: PL.masker(s.KP, b.k, 1)}
        for n, f in B.items():
            J = Jaring(b, s.o); rt = ['lebar', 'gemuk', 'kurus'] + (['mancung', 'dagu', 'rahang', 'pipi'] if n in ('kain', 'medis') else ['mancung'] if n in ('hitam', 'bening') else [])
            for v, t, w in f(): J.tambah('pakaian', v, t, np.zeros((len(v), 2)), np.tile([1, w / 16., 11 / 16. if n in ('hitam', 'bening') else 0, 1.], (len(v), 1)), np.tile(s.hw, (len(v), 1)), np.stack([v[:, 0] + 3, v[:, 1]], 1), s.ikut(v, rt, 40), OR.normal(v, t))
            s.tulis('_t_' + n, J, rt)
    def kulit(s):
        KL.GARIS = s.o['garis_'] - .01; simpan_kulit(s.n, s.o); B = KL.BULU; g = lambda *a: KL.Image.fromarray((np.clip(np.stack([x.astype(float) for x in a], -1), 0, 1)[::-1] * 255 + .5).astype(np.uint8)); g(B['kepala'], B['kum'], B['br'], B['derau']).save(f'{T.TMP}/{s.n}_a.png'); g(B['dg'], B['sis'], 0 * B['dg']).resize((512, 512), KL.Image.BOX).save(f'{T.TMP}/{s.n}_c.png'); rangka(s.n, s.b, s.o)
if __name__ == '__main__':
    i = sys.argv.index('--mentah') + 2; n = sys.argv[i]; a = sys.argv[i + 1].split(',') if len(sys.argv) > i + 1 else ['baju', 'kulit', 'rambut', 'lengkap']; OR.GERAK[n] = OR.GERAK['pemain']; OR.DIAM[n] = OR.DIAM['pemain']; p = Pemain(n)
    for x in a: t0 = time.time(); getattr(p, x)(); print(n, x, '%.0f dtk' % (time.time() - t0), flush=True)
