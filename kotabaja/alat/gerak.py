"""Gerakan orang dihitung dari pola langkah manusia (bukan rekaman): tumit mendarat, telapak menggulung,
panggul naik-turun/bergeser/berputar, bahu berlawanan arah, lengan mengayun terlambat sedikit, kepala tetap tenang.
Semua rotasi = rotasi global terhadap pose T. Ruang: x kiri, y atas, z depan. Fase 0 = tumit kiri mendarat."""
import numpy as np
from scipy.spatial.transform import Rotation as Rot
TAU = 2 * np.pi; D = np.pi / 180
def Rx(a): c, s = np.cos(a), np.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def Ry(a): c, s = np.cos(a), np.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def Rz(a): c, s = np.cos(a), np.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
def minrot(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); v = np.cross(a, b); c = a @ b
    if c < -.9999: return np.diag([-1., -1, 1])
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
def lembut(t): t = np.clip(t, 0, 1); return t * t * t * (t * (6 * t - 15) + 10)
def herm(t, a, b, va, vb): return (2 * t ** 3 - 3 * t * t + 1) * a + (t ** 3 - 2 * t * t + t) * va + (3 * t * t - 2 * t ** 3) * b + (t ** 3 - t * t) * vb
def kurva(x, T, per=None):
    """titik kunci (t, nilai) -> lengkung mulus"""
    from scipy.interpolate import PchipInterpolator
    return PchipInterpolator(*zip(*T))(x)
class Badan:
    """bangun rotasi semua tulang dari parameter yang enak dibaca"""
    telunjuk = .75; jempol = (.5, .6); jok = (0., 0.); bebas = 0.; telinga = np.zeros(3); hp = .62   # seberapa ikut mengepal; beda untuk orang hasil pindai
    def __init__(s, P, JN, IND, G0, m2q): s.P, s.JN, s.IND, s.G0, s.m2q = P, JN, IND, G0, m2q; s.kaki = np.linalg.norm(P['DEF-shin.L'] - P['DEF-thigh.L']) + np.linalg.norm(P['DEF-foot.L'] - P['DEF-shin.L']); s.tumit = {k: np.array([P['DEF-foot.' + k][0], 0, P['DEF-foot.' + k][2] - .045]) for k in 'LR'}; s.bola = {k: np.array([P['DEF-toe.' + k][0], .0, P['DEF-toe.' + k][2] + .012]) for k in 'LR'}
    def telapak(s, k, z, x, pitch, yaw):
        """posisi mata kaki bila telapak datar di (x,z) lalu berputar di tumit (pitch>0, jari naik) atau di bola kaki (pitch<0)"""
        A = s.P['DEF-foot.' + k]; p = (s.tumit if pitch > 0 else s.bola)[k]; R = Ry(yaw); v = R @ Rx(-pitch) @ (A - p) + R @ (p - [A[0], 0, A[2]]); return v + [x, 0, z], R @ Rx(-pitch)
    def pose(s, panggul, Rp, dada, kepala, kaki, lengan, jari=(.42, .42), pinggang=None):
        """panggul: posisi; Rp: rotasi panggul; dada, kepala: rotasi global; kaki[k]=(mata kaki, R telapak, R jari, arah lutut); lengan[k]= sudut atau target"""
        P, IND = s.P, s.IND; R = {'root': np.eye(3), 'DEF-hips': Rp}; Q = {'root': np.zeros(3), 'DEF-hips': np.array(panggul, float)}; a, b = Rot.from_matrix(Rp), Rot.from_matrix(dada); d = (b * a.inv()).as_rotvec(); c = (Rot.from_matrix(kepala) * b.inv()).as_rotvec()
        for n, w in (('DEF-spine.001', .25), ('DEF-spine.002', .62), ('DEF-spine.003', 1.)): R[n] = Rot.from_rotvec(d * w).as_matrix() @ Rp
        R['DEF-neck'] = Rot.from_rotvec(c * .45).as_matrix() @ dada; R['DEF-head'] = kepala
        for n in s.JN[1:]:
            p = IND[n]; k = n[-1]; sg = 1 if k == 'L' else -1
            if n != 'DEF-hips': Q[n] = Q[p] + R[p] @ (P[n] - P[p])
            if n in R: continue
            if 'shoulder' in n: L = lengan[k]; R[n] = R[p] @ Ry(-sg * L.get('maju', 0)) @ Rz(sg * L.get('angkat', 0))
            elif 'upper_arm' in n:
                L = lengan[k]; f = n.replace('upper_arm', 'forearm'); h = n.replace('upper_arm', 'hand'); u0, f0 = P[f] - P[n], P[h] - P[f]
                if 'ke' in L:   # IK ke titik
                    R[n], R[f] = s.ik(Q[n], L['ke'], u0, f0, L.get('siku', (sg * .35, -.5, -.6)), R[p]); R[h] = L['tangan'] if 'tangan' in L else None
                else:
                    B = dada @ Rx(-L['ayun']) @ Rz(-sg * (np.pi / 2 - L['buka'])) ; x = np.array([sg, 0., 0]); putar = Rx(sg * 0) ; R[n] = B @ Rot.from_rotvec(x * L.get('puntir', 0) * sg).as_matrix() @ minrot(u0, x); T = R[n] @ minrot(u0, x).T
                    # tekuk siku di bidang depan: sumbu = -y lokal saat lengan tergantung
                    e = L['siku']; R[f] = T @ Ry(-sg * e) @ minrot(f0, x); H = R[f]; R[h] = H @ Rot.from_rotvec(x * L.get('telapak', .25) * sg).as_matrix() @ Rz(-sg * L.get('gelang', .08))
            elif 'forearm' in n: pass
            elif 'hand' in n:
                if R[n] is None: R[n] = R[p]
            elif 'f_' in n or 'thumb' in n:
                h = f'DEF-hand.{k}'; j = int(n.split('.')[1]); g = lengan[k].get('jari', jari); q = (g[0] * (s.telunjuk if 'index' in n else 1.12 if 'pinky' in n else 1.)) if 'f_' in n else g[1] * .35; R[n] = R[p] @ (Rz(-sg * q) if 'f_' in n else Ry(sg * q * s.jempol[0]) @ Rz(-sg * q * s.jempol[1]))
            elif 'thigh' in n: K = kaki[k]; f = n.replace('thigh', 'shin'); h = n.replace('thigh', 'foot'); R[n], R[f] = s.ik(Q[n], K[0], P[f] - P[n], P[h] - P[f], K[3], Rp)
            elif 'foot' in n: R[n] = kaki[k][1]
            elif 'toe' in n: R[n] = kaki[k][2]
        for n in s.JN: assert n in R, n
        return R, Q
    def ik(s, A, T, u0, f0, po, R0):
        a, c = np.linalg.norm(u0), np.linalg.norm(f0); d = np.array(T) - A; L = np.clip(np.linalg.norm(d), abs(a - c) * 1.05, (a + c) * .9985); u = d / np.linalg.norm(d); x = (a * a - c * c + L * L) / (2 * L); h = np.sqrt(max(a * a - x * x, 0)); po = np.array(po, float); po = po - u * (po @ u); po /= np.linalg.norm(po); K = u * x + po * h; E = u * L
        # bangun kerangka tegak lurus bidang tekuk supaya tidak terpuntir
        def bk(v, pl): v = v / np.linalg.norm(v); m = np.cross(v, pl); m /= np.linalg.norm(m); return np.stack([v, np.cross(m, v), m], 1)
        if abs(u0[1]) > abs(u0[0]): r0 = np.array([0, 0, 1.]); return bk(K, po) @ bk(u0, r0).T, bk(E - K, po) @ bk(f0, r0).T
        R = minrot(R0 @ u0, K) @ R0; return R, minrot(R @ f0, E - K) @ R
    def lokal(s, R):
        return {n: s.m2q((R[s.IND[n]] @ s.G0[s.IND[n]][:3, :3]).T @ (R[n] @ s.G0[n][:3, :3])) for n in s.JN[1:]}
# ---- langkah ----
GAYA = {
 'pria':   dict(lebar=.085, goyang=.024, pinggul=4.0, putar=6.0, bahu=7.5, lengan=1.0, buka=9, siku=16, bungkuk=2.5, keluar=8, tinggi=1.0),
 'wanita': dict(lebar=.055, goyang=.026, pinggul=6.5, putar=8.5, bahu=6.0, lengan=.95, buka=12, siku=20, bungkuk=1.0, keluar=4, tinggi=1.0),
 'bapak':  dict(lebar=.125, goyang=.034, pinggul=3.0, putar=5.0, bahu=6.5, lengan=.75, buka=15, siku=22, bungkuk=4.5, keluar=14, tinggi=.985),
 'santai': dict(lebar=.095, goyang=.032, pinggul=4.5, putar=6.0, bahu=9.0, lengan=1.15, buka=10, siku=14, bungkuk=5.0, keluar=11, tinggi=.99)}
def langkah(B, v, gaya='pria', n=24, putaran=3, benih=1):
    """-> daftar (R, Q) selama `putaran` langkah penuh, lama satu langkah penuh (detik)"""
    g = GAYA[gaya]; P = B.P; k = B.kaki / .795; lari = v > 2.45; acak = np.random.default_rng(benih)
    if not lari: S = (.42 + .62 * v) * k ** .8; tumpu = np.interp(v, [.8, 1.4, 2.1], [.655, .615, .575])
    else: S = np.interp(v, [2.5, 3.4, 4.6, 6.2], [1.74, 2.22, 2.78, 3.40]) * k ** .8; tumpu = np.interp(v, [2.5, 3.4, 4.6, 6.2], [.355, .305, .260, .225])
    T = S / v; w = np.interp(v, [1.0, 2.0], [.85, 1.25]) if not lari else 1.0
    if not lari: PT = [(0, 19), (.10 / .615 * tumpu * .8, 0), (.36 / .615 * tumpu * .92, 0), (.50 / .615 * tumpu, -22), (tumpu, -56 * min(1.05, w ** .4))]
    else: q = np.interp(v, [2.5, 6.2], [9, -4]); PT = [(0, q), (tumpu * .22, 0), (tumpu * .50, 0), (tumpu * .78, -26), (tumpu, -62)]
    def pitch(f): return float(kurva(f, PT)) * D
    lb = g['lebar'] / 2 * (.55 if lari else 1); toe = g['keluar'] * D * (.5 if lari else 1); z0 = S * tumpu * (.415 if not lari else np.interp(v, [2.5, 6.2], [.36, .33]))
    def kaki(s, f):
        """mata kaki, R telapak, R jari untuk fase kaki f (0 = mendarat)"""
        sg = 1 if s == 'L' else -1; yw = sg * toe; x = sg * lb; zf = lambda f: z0 - S * f
        if f <= tumpu: p = pitch(f); A, R = B.telapak(s, zf(f), x, p, yw); return A, R, Ry(yw) if p < 0 else R
        t = (f - tumpu) / (1 - tumpu); e = 1e-3; h = 1 - tumpu; A0, _ = B.telapak(s, zf(tumpu), x, pitch(tumpu), yw); Ae, _ = B.telapak(s, zf(tumpu - e), x, pitch(tumpu - e), yw); A1, _ = B.telapak(s, z0, x, pitch(0), yw); Af, _ = B.telapak(s, zf(e), x, pitch(e), yw); v0 = (A0 - Ae) / e * h; v1 = (Af - A1) / e * h
        if not lari: A = herm(t, A0, A1, v0 * [1, .75, .9], v1 * [1, .55, 1.0]); A[1] += .030 * np.sin(np.pi * np.clip(t, 0, 1)) ** 2 * (1 - t) - 0; pt = kurva(t, [(0, PT[-1][1]), (.13, PT[-1][1] * .93), (.45, -6), (.72, 14), (1, 19)])
        else:
            na = np.interp(v, [2.5, 6.2], [.07, .17]) * k; A = herm(t, A0, A1, v0 * [1, .9, .55], v1 * [1, .6, .42]); A[1] += na * np.sin(np.pi * t ** .80) ** 2 * (1 - .35 * t); pt = kurva(t, [(0, -62), (.20, -74 - 2 * v), (.55, -26), (.80, 6), (1, PT[0][1])])
        R = Ry(yw) @ Rx(-pt * D); jr = Ry(yw) @ Rx(-min(0, 0) - pt * D + (0 if t > .35 else -(1 - t / .35) * (-PT[-1][1]) * D * .8)); A[0] += sg * .012 * np.sin(np.pi * t)
        if B.bebas:   # sepatu panjang: ujung kaki harus lepas dari lantai begitu mulai mengayun
            pj = P['DEF-toe.' + s] - P['DEF-foot.' + s]; A[1] += max(0, P['DEF-toe.' + s][1] + B.bebas * lembut(t / .07) * (1 - lembut((t - .6) / .3)) - (A + R @ pj)[1])
        return A, R, jr
    N = n * putaran; F = np.arange(N) / n
    def halus(a, h=(1, 2)):   # variasi kecil antar langkah, tetap menyambung
        return sum(a * acak.normal() * np.cos(TAU * j * F / putaran + acak.random() * TAU) for j in h)
    vr = [halus(.9 * D) for _ in range(6)]; vk = halus(2.2 * D, (1,)), halus(1.2 * D, (1, 2))
    fv = np.clip(v / 1.4, .55, 1.4); hj = np.array([abs(P['DEF-thigh.L'][0]), P['DEF-thigh.L'][1] - P['DEF-hips'][1], P['DEF-thigh.L'][2] - P['DEF-hips'][2]]); parm = []
    for i, f in enumerate(F):
        c = lambda ph, m=1: np.cos(TAU * m * (f - ph))
        if not lari:
            px = g['goyang'] * c(tumpu / 2 - .01) / fv ** .5; py = -.024 * fv * k * c(.055, 2); pz = .010 * c(.18, 2); yaw = -g['putar'] * fv * D * c(-.01) ; rol = g['pinggul'] * D * c(.14); pit = (g['bungkuk'] * .6 + 1.2 * c(.10, 2)) * D
            by = g['bahu'] * fv * D * c(.02) + vr[0][i]; br = -g['pinggul'] * .38 * D * c(.15) + vr[1][i] * .5; bp = (g['bungkuk'] + 1.4 * v + 1.0 * c(.07, 2)) * D + vr[2][i] * .4
        else:
            m = tumpu / 2; px = .010 * c(m); py = -.030 * k * c(m, 2); pz = .012 * c(m + .10, 2); yaw = -np.interp(v, [2.5, 6.2], [7, 12]) * D * c(-.03); rol = 4.5 * D * c(m); pit = np.interp(v, [2.5, 6.2], [5, 11]) * D + 2 * D * c(m, 2)
            by = np.interp(v, [2.5, 6.2], [10, 16]) * D * c(.02) + vr[0][i]; br = -2.0 * D * c(m) + vr[1][i] * .5; bp = np.interp(v, [2.5, 6.2], [7, 15]) * D + 1.8 * D * c(m + .04, 2) + vr[2][i] * .4
        Rp = Ry(yaw) @ Rz(rol) @ Rx(pit); Rd = Ry(by) @ Rz(br) @ Rx(bp); hd = Ry(by * .18 + vk[0][i]) @ Rz(br * .2 + vr[3][i] * .5) @ Rx(bp * (.30 if not lari else .35) + 1.0 * D * c(.12, 2) + vk[1][i]); K = {'L': kaki('L', f % 1), 'R': kaki('R', (f + .5) % 1), 'tapak': {'L': 9 if f % 1 <= tumpu else 0, 'R': 9 if (f + .5) % 1 <= tumpu else 0}}; L = {}
        for s, ph in (('L', 0.), ('R', .5)):
            q = lambda t: np.cos(TAU * (f - ph - t))
            if not lari:
                A = 15.5 * fv ** 1.25 * g['lengan'] * (1.06 if s == 'R' else .94); ay = (3.0 - A * q(.045)) * D + vr[4 if s == 'L' else 5][i]; sk = (g['siku'] + 3 * fv + 10.5 * fv * g['lengan'] * (.5 - .5 * q(.105)) ** 1.3) * D; L[s] = dict(ayun=ay, buka=(g['buka'] + 1.5 * q(.2)) * D, siku=sk, puntir=.12 + .16 * (.5 - .5 * q(.1)), telapak=.18, gelang=.04 - .10 * q(.17), maju=.05 * -q(.03), angkat=.012 * q(.1), jari=(.40 + .04 * q(.2), .4))
            else:
                u = -q(.03); r = np.interp(v, [2.5, 6.2], [0, 1]); mx_ = lambda a, b: a + (b - a) * r   # u: 1 = tangan di depan, -1 = siku di belakang
                ay = (mx_(-15, -12) + mx_(26, 40) * u) * D + bp * .85 + vr[4 if s == 'L' else 5][i]   # terhadap garis tegak, bukan terhadap dada yang condong
                sk = (mx_(90, 86) + mx_(4, 11) * u + mx_(4, 11) * u * u) * D   # menutup di depan, membuka saat lewat pinggul, menutup lagi di belakang
                L[s] = dict(ayun=ay, buka=(12 - 5 * u) * D, siku=sk, puntir=.16 + .10 * u, telapak=-.45, gelang=.02 - .06 * q(.10), maju=.15 * u, angkat=.0, jari=(1.4, 1.2))
        parm.append((px, py, pz, Rp, Rd, hd, K, L))
    # tinggi panggul: setinggi mungkin tanpa lutut terkunci
    bt = 9.; mx = .9985 if not lari else .994
    for px, py, pz, Rp, Rd, hd, K, L in parm:
        for s, sg in (('L', 1), ('R', -1)):
            h = Rp @ (hj * [sg, 1, 1]); A = K[s][0]
            if lari and A[1] > K['tapak'][s]: continue   # kaki di udara boleh lebih pendek dari jangkauan
            d2 = (A[0] - px - h[0]) ** 2 + (A[2] - pz - h[2]) ** 2; bt = min(bt, A[1] + np.sqrt(max((B.kaki * mx) ** 2 - d2, .01)) - h[1] - py)
    if lari: bt = min(bt, P['DEF-hips'][1] * .985)
    bt *= g['tinggi']; H = []
    for px, py, pz, Rp, Rd, hd, K, L in parm:
        kk = {s: (*K[s], Ry((1 if s == 'L' else -1) * toe * .9) @ np.array([0, .1, 1.])) for s in 'LR'}; H.append(B.pose((px, bt + py, pz), Rp, Rd, hd, kk, L))
    return H, T
# ---- berdiri ----
def berdiri(B, lama=9.0, fps=12, gaya='pria', benih=1, lengan=None):
    """pindah tumpuan kiri-kanan, napas, melirik; telapak menempel di tanah"""
    g = GAYA[gaya]; P = B.P; r = np.random.default_rng(benih); N = int(lama * fps); H = []; lb = .088 + g['lebar'] * .25; hj = P['DEF-thigh.L'][1] - P['DEF-hips'][1]
    tum = lambda t: float(kurva((t / lama) % 1, [(0, .85), (.06, .9), (.36, .8), (.46, -.75), (.55, -.9), (.88, -.78), (.97, .7), (1., .85)])); lir = lambda t: float(kurva((t / lama) % 1, [(0, .1), (.16, .05), (.22, .62), (.34, .55), (.42, 0), (.60, -.08), (.67, -.5), (.80, -.45), (.88, .1), (1, .1)]))
    for i in range(N):
        t = i / fps; a = tum(t); np_ = np.sin(TAU * t / (lama / round(lama / 3.6))); s = lir(t); ls = lir(t - .18); px = .038 * a; Rp = Ry(-.05 * a + .10 * ls * .4) @ Rz(.060 * a) @ Rx(.03); Rd = Ry(.03 * a + .16 * ls) @ Rz(-.030 * a) @ Rx((g['bungkuk'] * .8 + .9 * -np_) * D); hd = Ry(.75 * s) @ Rz(.02 * a - .05 * s) @ Rx((4 - 1.2 * np_) * D + .03 * abs(s)); K = {}
        for k, sg in (('L', 1), ('R', -1)):
            lepas = max(0, -a * sg); yw = sg * (.16 + .16 * lepas); A, R = B.telapak(k, .02 * sg + .035 * lepas, sg * lb, 0, yw); K[k] = (A, R, R, Ry(yw) @ np.array([0, .1, 1.]))
        y = 9.
        for k, sg in (('L', 1), ('R', -1)):
            h = Rp @ (np.array([sg * abs(P['DEF-thigh.L'][0]), hj, P['DEF-thigh.L'][2] - P['DEF-hips'][2]])); A = K[k][0]; tegang = .9965 if a * sg > 0 else .9985; y = min(y, A[1] + np.sqrt((B.kaki * tegang) ** 2 - (A[0] - px - h[0]) ** 2 - (A[2] - h[2]) ** 2) - h[1])
        L = {k: dict(ayun=(1.5 - 1.2 * sg * a + .8 * np_) * D, buka=(g['buka'] * .75 + 1.5 + .7 * np_ + 1.5 * sg * a) * D, siku=(g['siku'] * .9 + 2 * sg * a + 1.2 * np_) * D, puntir=.10, telapak=.22, gelang=.06, angkat=.012 * np_, jari=(.46, .4)) for k, sg in (('L', 1), ('R', -1))}
        if lengan:
            x = lengan(L, t, np_, B, (px, y, .0), Rd) or {}; kp = x.get('kepala')
            if 'lirik' in x: hd = Ry(.75 * s * x['lirik']) @ Rx((4 - np_) * D)
            if kp: hd = hd @ Ry(kp[1]) @ Rz(kp[2]) @ Rx(kp[0])
        H.append(B.pose((px, y - .002, .0), Rp, Rd, hd, K, L))
    return H, lama
# ---- gaya diam ----
def _getar(t, s): return .5 * np.sin(1.9 * t + s) + .3 * np.sin(3.1 * t + 2.1 * s) + .2 * np.sin(4.7 * t + .7 * s)
def ngobrol(L, t, n, B, p, Rd, lama=8.0):
    """tangan ikut bicara; berulang tepat tiap `lama` detik"""
    w = TAU / lama; g = lambda a, s: np.sin(a * w * t + s); bk = np.clip(.55 + .6 * g(2, 0) + .25 * g(5, 1), 0, 1); b2 = np.clip(-.15 + .8 * g(1, 2.2) + .3 * g(3, 0), 0, 1)
    for k, e, s in (('R', bk, 0.), ('L', b2, 1.7)): L[k].update(ayun=(4 + 20 * e + 4 * g(6, s) * e) * D, buka=(9 + 7 * e + 3 * g(7, s) * e) * D, siku=(18 + 66 * e + 13 * g(5, s + 1) * e) * D, puntir=.10 + .22 * e + .26 * g(4, s) * e, telapak=.22 + .9 * e + .2 * g(6, s) * e, gelang=.05 - .18 * e * g(7, s), jari=(.42 - .16 * e, .3))
    return dict(kepala=(.05 * g(6, .4) + .03 * g(9, 1), .10 * g(2, 1), .04 * g(3, .5)))
def main_hp(L, t, n, B, p, Rd):
    for k, sg in (('L', 1), ('R', -1)): L[k].update(ayun=(24 + n) * D, buka=6 * D, siku=(88 + 2 * n + (2.5 * np.sin(TAU * t) if sg < 0 else 0)) * D, puntir=B.hp, telapak=1.35, gelang=.0, jari=(.75, 1.3))
    return dict(kepala=(.50, 0, 0), lirik=.12)
def las(L, t, n, B, p, Rd):   # menunduk, stang las di tangan kanan, tangan kiri menahan benda kerja; bergeser pelan
    s = .5 + .5 * np.sin(TAU * t / 4)
    for k, a in (('L', 0.), ('R', 1.)): L[k].update(ayun=(27 + 5 * s * a + n * .5) * D, buka=(5 + 3 * a) * D, siku=(56 - 7 * s * a) * D, puntir=.42 + .10 * a, telapak=1.1, gelang=-.10 * a, jari=(.85, 1.2) if a else (.45, .6))
    return dict(kepala=(.46, .03 * np.sin(TAU * t / 4), 0), lirik=.0)
def kerja(L, t, n, B, p, Rd):   # kedua tangan bergantian mengambil dan menata barang di depan perut
    for k, a in (('L', 0.), ('R', np.pi)): s = .5 + .5 * np.sin(TAU * t / 2 + a); L[k].update(ayun=(16 + 22 * s) * D, buka=(7 + 7 * (1 - s)) * D, siku=(74 - 26 * s) * D, puntir=.30 + .2 * (1 - s), telapak=.8 + .3 * s, gelang=.06 * s, jari=(.35 + .45 * (1 - s), .7))
    return dict(kepala=(.34, .07 * np.sin(TAU * t / 2), 0), lirik=.0)
def telepon(L, t, n, B, p, Rd):   # HP menempel di telinga kanan, telapak menghadap kepala
    P = B.P; kp = np.array(p) + Rd @ (P['DEF-head'] - P['DEF-hips']); u = P['DEF-hand.R'] - P['DEF-forearm.R']; u /= np.linalg.norm(u); m = np.array([0, -1., 0]); m -= u * (m @ u); m /= np.linalg.norm(m)
    d = np.array([.20, .90, .20]); d /= np.linalg.norm(d); h = np.array([1., -.1, .15]); h -= d * (h @ d); h /= np.linalg.norm(h); R = np.stack([d, h, np.cross(d, h)], 1) @ np.stack([u, m, np.cross(u, m)], 1).T
    L['R'].clear(); L['R'].update(ke=kp + B.telinga + [-.118, -.085 + .003 * n, .030], siku=(-.75, -.75, .35), tangan=Rd @ R, jari=(.55, .5), angkat=.05); return dict(kepala=(.05, 0, -.07), lirik=.45)
def pinggang(L, t, n, B, p, Rd):
    q = B.P['DEF-hips']; L['R'].clear(); L['R'].update(ke=(p[0] - .185, p[1] + .10, -.035), siku=(-1., -.05, -.55), tangan=Ry(.95) @ Rz(.55) @ Rx(-.4), jari=(.55, .5), angkat=.03); return {}
def tunggu(L, t, n, B, p, Rd):   # tangan di belakang
    for k, sg in (('L', 1), ('R', -1)): L[k].clear(); L[k].update(ke=(p[0] + sg * .035, p[1] + (.03 if sg > 0 else -.01), -.175), siku=(sg * .8, -.2, -.45), tangan=Ry(sg * -.2) @ Rz(-sg * 1.1) @ Rx(.2), jari=(.7, .6), maju=-.10)
    return {}
# ---- naik motor (ruang orang: x kiri, y atas, z depan) ----
MOTOR = {'matic': dict(duduk=(0, .985, -.27), tangan=(.295, 1.075, .345), kaki=(.13, .43, .22), condong=.10, turun=(.33, -.10), lewat=(.60, .18), siku=(.45, -.6, -.5)),
 'bebek': dict(duduk=(0, .975, -.24), tangan=(.31, 1.065, .325), kaki=(.24, .40, -.03), condong=.13, turun=(.34, -.08), lewat=(1.08, -.72), siku=(.5, -.55, -.5)),
 'sport': dict(duduk=(0, 1.0, -.27), tangan=(.285, .955, .30), kaki=(.24, .52, -.21), condong=.50, tunduk=-.15, turun=(.33, -.06), lewat=(1.22, -.70), siku=(.85, -.4, -.35))}
POROS = np.array([0, 1.0, .44]), np.array([0, .96, -.27]) / np.linalg.norm([0, .96, -.27])
def jangkau(B, j):
    """majukan & condongkan badan sampai kedua tangan sampai ke setang dengan siku tetap menekuk"""
    if j in B.__dict__.setdefault('_jk', {}): return B._jk[j]
    P = B.P; ln = np.linalg.norm(P['DEF-forearm.L'] - P['DEF-upper_arm.L']) + np.linalg.norm(P['DEF-hand.L'] - P['DEF-forearm.L'])
    for i in range(40):
        B._jk[j] = (i * .006, i * .010); r = 0
        for st in (-.3, 0, .3):
            a = duduk(B, j, st, 0.); R, Q = B.pose(*a); r = max(r, *(np.linalg.norm(a[5][k]['ke'] - Q['DEF-upper_arm.' + k]) for k in 'LR'))
        if r < ln * .93: break
    return B._jk[j]
def duduk(B, j, st=0., henti=0.):
    m = MOTOR[j]; dz, dc = jangkau(B, j); c = (m['condong'] + dc) * (1 - .12 * henti); G = Rot.from_rotvec(POROS[1] * st).as_matrix(); pg = np.array(m['duduk']) + [.012 * st + .035 * henti, B.jok[0], B.jok[1] + dz + .02 * henti]; Rp = Rz(-.05 * henti) @ Rx(c * .55); Rd = Ry(st * .22) @ Rz(.02 * henti) @ Rx(c * 1.15); hd = Ry(st * .55) @ Rx(c * .12 + m.get('tunduk', 0)); K = {}; L = {}
    for k, sg in (('L', 1), ('R', -1)):
        a = np.array(m['kaki']) * [sg, 1, 1]; R = Ry(sg * .12) @ Rx(.05); lu = np.array([sg * .55, 1, .3])
        if sg > 0 and henti > 0: A, Rt = B.telapak('L', m['turun'][1], m['turun'][0], 0, .22); a = a * (1 - henti) + A * henti; lu = np.array([.5, .6, 1.]); R = Rt
        K[k] = (a, R, R, lu); h = G @ (np.array(m['tangan']) * [sg, 1, 1] - POROS[0]) + POROS[0]; L[k] = dict(ke=h, siku=np.array(m['siku']) * [sg, 1, 1], tangan=G @ Ry(-sg * (np.pi / 2 - .12)) @ Rz(-sg * .10), jari=(1.02, .9), maju=.10)
    return pg, Rp, Rd, hd, K, L
def kemudi(B, j, henti=0.):
    """5 pose setang -35..35 derajat pada detik 0, .5, 1, 1.5, 2 -> dibaca dengan seek"""
    return [B.pose(*duduk(B, j, a * 35 * D, henti)) for a in (-1, -.5, 0, .5, 1)]
SISI = .52   # berdiri sejauh ini di kiri motor sebelum naik
def naik(B, j, lama=1.25, fps=24):
    """berdiri di kiri motor -> pegang setang -> kaki kanan lewat -> duduk, kaki kiri tetap di tanah"""
    m = MOTOR[j]; pg1, Rp1, Rd1, hd1, K1, L1 = duduk(B, j, 0, 1.); P = B.P; N = int(lama * fps); H = []; z0 = m['duduk'][2] + .10; berd = P['DEF-hips'][1] * .985; la = lambda u, a, b: lembut((u - a) / (b - a)); depan_ = m['lewat'][1] > 0; mix = lambda a, b, w: a * (1 - w) + b * w
    sl = lambda A, C, w: (Rot.from_rotvec((Rot.from_matrix(C) * Rot.from_matrix(A).inv()).as_rotvec() * w) * Rot.from_matrix(A)).as_matrix()
    for i in range(N + 1):
        u = i / N; a = la(u, .06, .62); b = la(u, .55, 1.); hop = np.sin(np.pi * la(u, .30, .86)); x = SISI * (1 - a) + pg1[0] * a; y = berd + .035 * hop; y = mix(y, pg1[1], b) + .05 * hop * (1 if not depan_ else .3); z = mix(z0, pg1[2], la(u, .2, .95)); miring = .20 * hop * (0.6 if depan_ else 1.); cd = .14 * la(u, .02, .3) * (1 - b) + .16 * hop
        Rp = sl(Ry(-.16 * (1 - a)) @ Rz(-miring * .8) @ Rx(cd * .7), Rp1, b); Rd = sl(Ry(-.10 * (1 - a)) @ Rz(-miring * .4) @ Rx(cd * 1.7 + .05), Rd1, b); hd = sl(Ry(-.25 * hop) @ Rx(.30 * hop + .12), hd1, la(u, .7, 1)); K = {}
        s = la(u, .02, .26); A0, _ = B.telapak('L', z0 + .02, SISI + .085, 0, .15); A = mix(A0, K1['L'][0], s) + [0, .06 * np.sin(np.pi * s), 0]; K['L'] = (A, sl(Ry(.15), K1['L'][1], s), sl(Ry(.15), K1['L'][1], s), np.array([.15, .15, 1.]) * (1 - b) + K1['L'][3] * b)
        A0, _ = B.telapak('R', z0 - .04, SISI - .085, 0, -.12); T = la(u, .30, .88); ty, tz = m['lewat']; mid = np.array([.06, ty, tz]); e = K1['R'][0]
        q = (1 - T) ** 3 * A0 + 3 * (1 - T) ** 2 * T * (mid + [.30, .12, .02]) + 3 * (1 - T) * T * T * (mid + [-.36, .16, .0]) + T ** 3 * e; jj = np.sin(np.pi * T); R = sl(Ry(-.12), K1['R'][1], T) @ Rx(.55 * jj * (1 if not depan_ else -.3)); K['R'] = (q, R, R, np.array([-.5 * jj - .1, .4 * jj + .1, 1. - .5 * jj]) * (1 - la(u, .8, 1)) + K1['R'][3] * la(u, .8, 1))
        L = {}
        for k, sg, ta, tb in (('L', 1, .0, .30), ('R', -1, .16, .52)):
            g = la(u, ta, tb); bahu = np.array([x + sg * (abs(P['DEF-upper_arm.L'][0]) + .055), y + P['DEF-upper_arm.L'][1] - P['DEF-hips'][1] - .475, z + .03]); ke = mix(bahu, L1[k]['ke'], g) + np.array([sg * .04, .02, -.03]) * np.sin(np.pi * g); gt = Rz(-sg * 1.45) @ Rx(0); L[k] = dict(ke=ke, siku=np.array([sg * .5, -.4, -.8]) * (1 - g) + L1[k]['siku'] * g, tangan=sl(gt, L1[k]['tangan'], g), jari=(.42 + .6 * g, .4 + .5 * g), maju=.10 * g)
        H.append(B.pose((x, y, z), Rp, Rd, hd, K, L))
    return H
# ---- lompat ----
def lompat(B, fps=30):
    """lompat di tempat: 0 berdiri, .12 jongkok ancang-ancang, .20 tolakan, .20-.80 melayang, .80 menyentuh tanah, .92 meredam, 1.25 tegak lagi"""
    P = B.P; berd = P['DEF-hips'][1] * .985; H = []; X = lambda t, *q: float(kurva(t, list(zip((0, .12, .20, .50, .80, .92, 1.25), q)))); N = int(1.25 * fps) + 1; lb = .105
    for i in range(N):
        t = min(i / fps, 1.25); y = berd + X(t, 0, -.25, .085, .03, -.05, -.23, 0); z = X(t, 0, -.10, .03, .0, -.02, -.09, 0); c = X(t, .04, .62, .05, .13, .16, .50, .04); Rp = Rx(c * .62); Rd = Rx(c); hd = Rx(c * .30 - .04 + X(t, 0, -.12, -.10, .12, .20, .06, 0)); K = {}; L = {}
        for k, sg in (('L', 1), ('R', -1)):
            yw = sg * .16; bd = 1 if sg > 0 else -1   # kaki kiri sedikit lebih depan supaya tidak kembar
            if t <= .20: A, R = B.telapak(k, .02 + .02 * bd, sg * lb, -58 * D * lembut((t - .11) / .09), yw); J = Ry(yw) if t > .11 else R
            elif t >= .80: A, R = B.telapak(k, .06 + .03 * bd, sg * lb, -24 * D * (1 - lembut((t - .80) / .06)), yw); J = Ry(yw) if t < .86 else R
            else:
                A0, _ = B.telapak(k, .02 + .02 * bd, sg * lb, -58 * D, yw); A1, _ = B.telapak(k, .06 + .03 * bd, sg * lb, -24 * D, yw); w = (t - .20) / .60; p = kurva(w, [(0, -58), (.3, -40), (.6, -18), (1, -24)]) * D; R = Ry(yw) @ Rx(-p); J = R; g = np.sin(np.pi * w ** .9); A = A0 * (1 - lembut(w)) + A1 * lembut(w) + [sg * .015 * g, (.17 + .05 * bd) * g, (-.10 + .10 * bd) * g]
            K[k] = (A, R, J, Ry(yw) @ np.array([sg * .10, .1, 1.])); m = 1 + .07 * bd
            L[k] = dict(ayun=X(t, .05, -.80, .95, .62, .38, .30, .05) * m, buka=X(t, .16, .22, .34, .80, .74, .42, .16), siku=X(t, .30, .35, .95, 1.15, .95, .80, .30) * m, puntir=.12, telapak=.2, gelang=.05, angkat=X(t, 0, 0, .10, .07, .02, 0, 0), jari=(.42, .4))
        H.append(B.pose((0, y, z), Rp, Rd, hd, K, L))
    return H
def _campur(a, b, w):
    s = lambda A, C: (Rot.from_rotvec((Rot.from_matrix(C) * Rot.from_matrix(A).inv()).as_rotvec() * w) * Rot.from_matrix(A)).as_matrix(); return {n: s(a[0][n], b[0][n]) for n in a[0]}, {'DEF-hips': a[1]['DEF-hips'] * (1 - w) + b[1]['DEF-hips'] * w}
def lompat_lari(B, depan, v=4.0, n=20):
    """lompat sambil lari: tolakan kaki belakang -> kangkang di udara -> mendarat tepat di fase langkah berikutnya. depan = kaki yang memimpin"""
    M = 100; G, _ = langkah(B, v, 'pria', M, 1); f = 0. if depan == 'L' else .5; tolak = G[int((f - .23) % 1 * M)]; darat = G[int(f * M) % M]; P = B.P; sg = 1 if depan == 'L' else -1; lk = 'R' if depan == 'L' else 'L'; y = P['DEF-hips'][1]
    K = {depan: (np.array([sg * .07, .40, .40]), Rx(-.12), Rx(-.12), np.array([sg * .05, .3, 1.])), lk: (np.array([-sg * .07, .36, -.52]), Rx(1.05), Rx(1.25), np.array([-sg * .08, -.2, 1.]))}
    L = {depan: dict(ayun=-.62, buka=.36, siku=1.05, puntir=.15, telapak=-.2, gelang=0, maju=-.10, jari=(.9, .8)), lk: dict(ayun=1.0, buka=.22, siku=1.15, puntir=.2, telapak=-.2, gelang=0, maju=.15, jari=(.9, .8))}
    c = B.pose((0, y * .985, 0), Ry(-sg * .20) @ Rx(.14), Ry(sg * .20) @ Rx(.22), Ry(sg * .03) @ Rx(.06), K, L); H = []
    for i in range(n + 1): t = i / n; H.append(_campur(tolak, c, lembut(t / .5) if t < .5 else 1) if t < .5 else _campur(c, darat, lembut((t - .5) / .5)))
    return H
# ---- mobil (ruang orang: 0 = tepat di bawah kursi; tinggi dari tanah) ----
KABIN = {'rendah': dict(h=.37, kaki=(.10, .235, .84), setir=(.690, .40), rebah=-.46, tegak=.30, lantai=.14, r=.175),
 'mobil': dict(h=.62, kaki=(.11, .400, .74), setir=(.945, .385), rebah=-.24, tegak=.42, lantai=.30, r=.185),
 'tinggi': dict(h=1.06, kaki=(.12, .715, .60), setir=(1.365, .385), rebah=-.10, tegak=.85, lantai=.62, r=.215)}
LUAR = .97   # berdiri sejauh ini dari tengah kursi sebelum masuk
def menyetir(B, j, st=0.):
    m = KABIN[j]; q = m['tegak']; n = np.array([0, np.sin(q), -np.cos(q)]); u = np.array([0, np.cos(q), np.sin(q)]); C = np.array([0, *m['setir']]); K = {}; L = {}; c = m['rebah']
    for k, sg in (('L', 1), ('R', -1)):
        R = Ry(sg * .14) @ Rx(-(.55 if j != 'tinggi' else .30)); K[k] = (np.array(m['kaki']) * [sg, 1, 1], R, R, np.array([sg * .28, 1., .15]))
        a = sg * 1.12 - st; rad = np.array([1., 0, 0]) * np.sin(a) + u * np.cos(a); tg = u * np.sin(a) * -1 + np.array([1., 0, 0]) * np.cos(a); d = -n * .85 + u * .42 - np.array([sg * .12, 0, 0]); d /= np.linalg.norm(d); t = -rad * .8 - n * -.35; t -= d * (t @ d); t /= np.linalg.norm(t)
        u0 = B.P['DEF-hand.' + k] - B.P['DEF-forearm.' + k]; u0 /= np.linalg.norm(u0); m0 = np.array([0, -1., 0]); m0 -= u0 * (m0 @ u0); m0 /= np.linalg.norm(m0); Rt = np.stack([d, t, np.cross(d, t)], 1) @ np.stack([u0, m0, np.cross(u0, m0)], 1).T
        L[k] = dict(ke=C + rad * m['r'] - d * .088 - t * .030, siku=(sg * .55, -.85, -.10), tangan=Rt, jari=(1.02, .9), maju=.06)
    return np.array([0, m['h'], 0.]), Rx(c * .9), Ry(-st * .05) @ Rx(c), Ry(-st * .12) @ Rx(c * .10 + .03), K, L
def setir(B, j): return [B.pose(*menyetir(B, j, a * 1.15)) for a in (-1, -.5, 0, .5, 1)]   # putaran setir -66..66 derajat pada detik 0..2
def masuk(B, j, lama=1.9, fps=24):
    """dari samping pintu kanan: raih gagang -> kaki kiri masuk, badan menunduk -> duduk -> kaki kanan menyusul -> pegang setir. u pintu: buka .10-.32, tutup .82-1"""
    m = KABIN[j]; pg1, Rp1, Rd1, hd1, K1, L1 = menyetir(B, j); P = B.P; N = int(lama * fps); H = []; berd = P['DEF-hips'][1] * .985; la = lambda u, a, b: lembut((u - a) / (b - a)); mix = lambda a, b, w: a * (1 - w) + b * w; naik_ = j == 'tinggi'
    sl = lambda A, C, w: (Rot.from_rotvec((Rot.from_matrix(C) * Rot.from_matrix(A).inv()).as_rotvec() * w) * Rot.from_matrix(A)).as_matrix(); z0 = -.30
    for i in range(N + 1):
        u = i / N; yw = mix(1.15, .25, la(u, .16, .44)); a = la(u, .28, .74); b = la(u, .54, .86); tk = np.sin(np.pi * la(u, .36, .90)); x = -LUAR * (1 - a); z = mix(z0, 0, la(u, .24, .78))
        y = mix(berd, m['h'], b) + (.40 * np.sin(np.pi * la(u, .34, .86)) if naik_ else -.07 * np.sin(np.pi * la(u, .38, .70))); cd = (.42 if not naik_ else .34) * tk; ml = (.42 if j == 'rendah' else .30 if not naik_ else .12) * tk
        Rp = sl(Ry(yw) @ Rx(.02), Rp1, b) @ Rx(cd * .5); Rp = Rz(-ml * .5) @ Rp; Rd = Rz(-ml) @ sl(Ry(yw) @ Rx(.05), Rd1, b) @ Rx(cd * 1.1); hd = Rz(-ml * .7) @ sl(Ry(yw + .15) @ Rx(.18), hd1, la(u, .6, .95)) @ Rx(cd * .55); K = {}; fw = np.array([np.sin(yw), 0, np.cos(yw)]); ki = np.array([np.cos(yw), 0, -np.sin(yw)])
        o = np.array([-LUAR, 0, z0]); fl = m['lantai']
        for k, sg, t0, t1 in (('L', 1, .32, .64), ('R', -1, .60, .93)):
            y0 = 1.15 if u < .30 or sg < 0 else 1.15; c0 = np.array([np.cos(y0), 0, -np.sin(y0)]); q = o + c0 * sg * .095 + np.array([np.sin(y0), 0, np.cos(y0)]) * (.02 * sg); pv = mix(y0, .55, la(u, .18, .40)) if sg < 0 else y0
            A0, R0 = B.telapak(k, q[2], q[0], 0, pv); e = K1[k][0]; T = la(u, t0, t1); w = np.sin(np.pi * T)
            if naik_:   # lewat anak tangga
                if sg > 0: st_ = np.array([-.46, .50, .02]); A = mix(A0, st_, la(u, .22, .42)) + [0, .10 * np.sin(np.pi * la(u, .22, .42)), 0]; A = mix(A, e, la(u, .62, .84)) + [0, .16 * np.sin(np.pi * la(u, .62, .84)), 0]; T = la(u, .22, .84)
                else: A = mix(A0, e, la(u, .44, .92)) + [-.10 * np.sin(np.pi * la(u, .44, .92)), .30 * np.sin(np.pi * la(u, .44, .92)), -.05 * np.sin(np.pi * la(u, .44, .92))]; T = la(u, .44, .92)
            else: ang = (.26 if j == 'mobil' else .20); A = mix(A0, e, T) + [0, ang * w * (1.25 if sg < 0 else 1), -.04 * w]
            R = sl(R0, K1[k][1], T); lt = mix(np.array([np.sin(pv), .25, np.cos(pv)]), K1[k][3], la(u, t0 + .1, t1)); K[k] = (A, R, R, lt)
        L = {}
        for k, sg, ta, tb in (('L', 1, .50, .82), ('R', -1, .74, .98)):
            bahu = np.array([x, y, z]) + Rd @ np.array([sg * (abs(P['DEF-upper_arm.L'][0]) + .05), P['DEF-upper_arm.L'][1] - P['DEF-hips'][1] - .46, .05]); gt = Rd @ Rz(-sg * 1.40); ke = bahu; tj = gt; jr = np.array([.45, .4])
            if sg < 0:   # tangan kanan: gagang pintu (ikut berayun keluar), lalu bibir atap
                gg = np.array([-.55, m['h'] + (.30 if not naik_ else .12), -.10]); ay = la(u, .10, .32); gg = gg + np.array([-.34 * ay, 0, .20 * ay]); r = la(u, .0, .09) * (1 - la(u, .32, .46)); ke = mix(ke, gg, r); tj = sl(tj, Ry(1.3) @ Rz(1.2), r * .8); jr = mix(jr, np.array([1.0, .8]), r)
            g = la(u, ta, tb); ke = mix(ke, L1[k]['ke'], g) + np.array([0, .05, -.04]) * np.sin(np.pi * g); tj = sl(tj, L1[k]['tangan'], g); jr = mix(jr, np.array([1.02, .9]), g); L[k] = dict(ke=ke, siku=np.array([sg * .45, -.6, -.7]) * (1 - g) + np.array(L1[k]['siku']) * g, tangan=tj, jari=tuple(jr), maju=.06 * g)
        H.append(B.pose((x, y, z), Rp, Rd, hd, K, L))
    return H
