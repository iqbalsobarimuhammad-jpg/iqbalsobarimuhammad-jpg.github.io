"""Jaring penunjuk jalan untuk misi, menuruti arah arus. Hasil: dunia.json 'gps' = {n: [[x, z]...], e: [[a, b, dua arah 0/1]...]}"""
import json, sys, math, pickle
def rapat(P, m=9.):   # jarak antar titik paling jauh m meter (ruas lurus panjang di jalan Anyer titiknya jarang)
    H = [P[0]]
    for p, q in zip(P, P[1:]): n = max(1, math.ceil(math.dist(p, q) / m)); H += [(p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n) for k in range(1, n + 1)]
    return H
def sambung(N, E, m=34.):   # pulau jalan kecil yang ujungnya nyaris menyentuh jaring besar disambung dua arah
    while True:
        U = {}; [(U.setdefault(a, []).append(b), U.setdefault(b, []).append(a)) for a, b in E]; sisa = set(range(len(N))); K = []
        while sisa:
            s = next(iter(sisa)); c = {s}; q = [s]
            while q:
                for y in U.get(q.pop(), ()):
                    if y not in c: c.add(y); q.append(y)
            K.append(c); sisa -= c
        K.sort(key=len, reverse=True); B = [N[i] for i in K[0]]; I = list(K[0]); g = {}; [g.setdefault((int(p[0] // m), int(p[1] // m)), []).append(i) for i, p in zip(I, B)]; ada = 0
        for c in K[1:]:
            d = min(((math.dist(N[i], N[j]), i, j) for i in c for a in (-1, 0, 1) for b in (-1, 0, 1) for j in g.get((int(N[i][0] // m) + a, int(N[i][1] // m) + b), ())), default=(m, 0, 0))
            if d[0] < m: E[(d[1], d[2])] = E[(d[2], d[1])] = 1; ada += 1
        if not ada: return
def pulang(N, E, m=26.):   # setiap tempat harus bisa didatangi dan ditinggalkan: di ujung jalan dua lajur diberi putar balik
    def jangkau(G, s):
        c = {s}; q = [s]
        while q:
            for y in G.get(q.pop(), ()):
                if y not in c: c.add(y); q.append(y)
        return c
    for _ in range(40):
        F, B = {}, {}; [(F.setdefault(a, []).append(b), B.setdefault(b, []).append(a)) for a, b in E]; s = min(range(len(N)), key=lambda i: math.hypot(*N[i])); R, W = jangkau(F, s), jangkau(B, s); g = {}; [g.setdefault((int(N[i][0] // m), int(N[i][1] // m)), []).append(i) for i in W]
        c = [(math.hypot(*N[i]), i, j) for i in R - W for a in (-1, 0, 1) for b in (-1, 0, 1) for j in g.get((int(N[i][0] // m) + a, int(N[i][1] // m) + b), ()) if math.dist(N[i], N[j]) < m]
        if not c: print('putar balik', _, 'tak terjangkau', len(N) - len(R & W)); return
        c = max(c); E[(c[1], c[2])] = 1
def buat(rute, gang=(), taman=None, aspal=None, boleh=None, J=10., R=4.):
    N, A, E, K = [], [], {}, {}; kot = lambda p: (int(p[0] // 16), int(p[1] // 16))
    def dekat(p, r): return sorted((math.dist(p, N[i]), i) for a in (-1, 0, 1) for b in (-1, 0, 1) for i in K.get((kot(p)[0] + a, kot(p)[1] + b), ()) if math.dist(p, N[i]) < r)
    def baru(p, a=None): N.append(p); A.append(a); K.setdefault(kot(p), []).append(len(N) - 1); return len(N) - 1
    def dua(i, j): E[(i, j)] = E[(j, i)] = 1
    for r in rute:   # jalur lalu lintas: satu arah
        P = rapat([tuple(p[:2]) for p in r['p']]); lalu = None; sisa = 0.
        for k, p in enumerate(P):
            if k: sisa += math.dist(p, P[k - 1])
            if lalu is not None and sisa < J: continue
            sisa = 0.; q0, q1 = P[max(k - 2, 0)], P[min(k + 2, len(P) - 1)]; h = math.atan2(q1[1] - q0[1], q1[0] - q0[0]); d = [i for _, i in dekat(p, R) if math.cos(A[i] - h) > .5]
            i = d[0] if d else baru(aspal(p) if aspal else p, h)
            if lalu is not None and lalu != i and math.dist(N[lalu], N[i]) < 40: E[(lalu, i)] = 1
            lalu = i
    utama = len(N)
    for i, p in enumerate(N[:utama]):   # pindah lajur searah (tidak mundur) dan putar balik di celah taman tengah
        for _, j in dekat(p, 15.5):
            if j == i or (taman and taman(p, N[j])): continue
            m = (N[j][0] - p[0]) * math.cos(A[i]) + (N[j][1] - p[1]) * math.sin(A[i]); c = math.cos(A[i] - A[j])
            if (c > .3 and m > 1.) or (c <= .3 and abs(m) < 12): E[(i, j)] = 1
    for L in gang:   # jalan kecil: dua arah, semua titik beloknya ikut; simpang bertemu karena titiknya sama
        Q = []
        for p, q in zip(L, L[1:]): n = max(1, round(math.dist(p, q) / 14)); Q += [(p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n) for k in range(n)]
        Q.append(tuple(L[-1])); lalu = None
        for k, p in enumerate(Q):
            d = [z[1] for z in dekat(p, 3.) if z[1] >= utama]; i = d[0] if d else baru(p)
            if lalu is not None and lalu != i: dua(lalu, i)
            lalu = i
            if k in (0, len(Q) - 1): [dua(i, j) for _, j in [z for z in dekat(p, 15.) if z[1] < utama and not (taman and taman(p, N[z[1]]))][:3]]; [dua(i, j) for _, j in dekat(p, 9.) if j != i and j >= utama]
    if boleh:   # buang yang di luar wilayah main
        B = [boleh(p) for p in N]; no = {}; N = [p for i, p in enumerate(N) if B[i] and no.setdefault(i, len(no)) >= 0]; E = {(no[a], no[b]): 1 for a, b in E if a in no and b in no}
    sambung(N, E); pulang(N, E); return dict(n=[[round(x, 1), round(z, 1)] for x, z in N], e=[[a, b, int((b, a) in E)] for a, b in sorted(E) if a < b or (b, a) not in E])
def wilayah(d, m=3.):   # sama dengan batas() di skrip/dunia.gd, dikurangi m meter
    import shapely
    from shapely.ops import unary_union
    W = unary_union([shapely.Point(d['pusat']).buffer(d['radius'] - m)] + [shapely.Point(x, z).buffer(r - m) for x, z, r in d['lingkar']] + [shapely.LineString(g).buffer(w - m) for g, w in d['wilayah']]); shapely.prepare(W); return lambda p: W.contains(shapely.Point(p))
def penyekat(aspal):   # garis pindah jalur harus di atas aspal: tidak melintasi taman tengah, plaza, atau bundaran
    if aspal is None: return None
    import shapely; m = aspal.buffer(.3); shapely.prepare(m); return lambda a, b: not m.covers(shapely.LineString([(a[0], -a[1]), (b[0], -b[1])]))
def di_aspal(A):   # titik yang menyerempet trotoar digeser ke aspal, 3,2 m dari tepi
    if A is None: return None
    import shapely; D = A.buffer(-3.2); shapely.prepare(D)
    def f(p): q = shapely.Point(p[0], -p[1]); q = q if D.contains(q) else shapely.ops.nearest_points(D, q)[0]; r = (q.x, -q.y); return r if math.dist(r, p) < 5 else p
    import shapely.ops; return f
def ke_berkas(gang=(), aspal=None, f='aset/dunia/dunia.json'):
    d = json.load(open(f)); d['gps'] = buat(d['rute'], gang, penyekat(aspal), di_aspal(aspal), wilayah(d)); json.dump(d, open(f, 'w'), separators=(',', ':')); print('gps', len(d['gps']['n']), 'titik', len(d['gps']['e']), 'sambungan')
if __name__ == '__main__': P = pickle.load(open(sys.argv[1], 'rb')); ke_berkas(P['GANG'], P['ASPAL_U'])
