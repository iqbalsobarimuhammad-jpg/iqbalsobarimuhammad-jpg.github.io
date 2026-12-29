"""Penulis glb kecil: kumpulkan sisi per (simpul, bahan) lalu simpan."""
import numpy as np, struct, json, shapely
class Jaring:
    def __init__(s): s.d = {}
    def _t(s, simpul, mat, P, N, UV, C, T):
        q = s.d.setdefault((simpul, mat), [[], [], [], [], [], 0]); q[0].append(np.asarray(P, np.float32)); q[1].append(np.asarray(N, np.float32)); q[2].append(np.asarray(UV, np.float32)); q[3].append(np.asarray(C, np.float32)); q[4].append(np.asarray(T, np.int64) + q[5]); q[5] += len(P)
    def quad(s, simpul, mat, P, UV=((0, 1), (1, 1), (1, 0), (0, 0)), C=(1, 1, 1, 1), N=None):
        """P 4 titik (x timur, y utara, h) berlawanan jarum jam dilihat dari depan"""
        P = np.asarray(P, float); C = np.asarray(C, np.float32)
        if N is None: (a, b, c), (d, e, f) = (P[1] - P[0]).tolist(), (P[3] - P[0]).tolist(); n = (b * f - c * e, c * d - a * f, a * e - b * d)
        else: n = [float(v) for v in N]
        l = (n[0] * n[0] + n[1] * n[1] + n[2] * n[2]) ** .5 + 1e-12; m = (n[0] / l, n[2] / l, -n[1] / l); V = np.empty((4, 3), np.float32); V[:, 0] = P[:, 0]; V[:, 1] = P[:, 2]; V[:, 2] = -P[:, 1]; s._t(simpul, mat, V, (m, m, m, m), UV, (C, C, C, C) if C.ndim == 1 else C, ((0, 1, 2), (0, 2, 3)))
    def poli(s, simpul, mat, G, h=0., k=1., C=(1, 1, 1, 1), arah=None):
        """bidang datar dari poligon shapely; uv = meter * k; arah = sudut putar uv"""
        for p in (getattr(G, 'geoms', [G]) if G is not None else []):
            if p.geom_type != 'Polygon' or p.area < 1e-3: continue
            t = shapely.constrained_delaunay_triangles(p); X = np.array([shapely.get_coordinates(q)[:3] for q in t.geoms])
            if not len(X): continue
            a = (X[:, 1] - X[:, 0]); b = (X[:, 2] - X[:, 0]); f = a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0] < 0; X[f] = X[f][:, ::-1]; v, i = np.unique(X.reshape(-1, 2).round(4), axis=0, return_inverse=True); u = v * k
            if arah: c, z = np.cos(arah), np.sin(arah); u = np.stack([u[:, 0] * c + u[:, 1] * z, -u[:, 0] * z + u[:, 1] * c], 1)
            s._t(simpul, mat, np.stack([v[:, 0], np.full(len(v), h) if np.isscalar(h) else h(v), -v[:, 1]], 1), np.tile([0, 1, 0], (len(v), 1)), u * [1, -1], np.tile(C, (len(v), 1)), i.reshape(-1, 3))
    def kotak(s, simpul, mat, c, u, T, sudut=0., C=(1, 1, 1, 1), bawah=False, k=.5):
        """kotak tegak: pusat (x,y), ukuran (panjang, lebar), tinggi (h0,h1)"""
        a, b = u[0] / 2, u[1] / 2; R = np.array([[np.cos(sudut), -np.sin(sudut)], [np.sin(sudut), np.cos(sudut)]]); q = np.array([[-a, -b], [a, -b], [a, b], [-a, b]]) @ R.T + c; l, h = T
        for i in range(4): j = (i + 1) % 4; w = np.linalg.norm(q[j] - q[i]); s.quad(simpul, mat, [[*q[i], l], [*q[j], l], [*q[j], h], [*q[i], h]], [(0, h * k), (w * k, h * k), (w * k, l * k), (0, l * k)], C)
        s.quad(simpul, mat, [[*x, h] for x in q], [(0, 0), (u[0] * k, 0), (u[0] * k, u[1] * k), (0, u[1] * k)], C)
        if bawah: s.quad(simpul, mat, [[*x, l] for x in q[::-1]], [(0, 0), (u[0] * k, 0), (u[0] * k, u[1] * k), (0, u[1] * k)], C)
    def pipa(s, simpul, mat, P, r, n=3, C=(1, 1, 1, 1)):
        P = np.asarray(P, float); V = []; N = []; T = []
        for i, p in enumerate(P):
            d = P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]; d /= np.linalg.norm(d); a = np.cross(d, [0, 0, 1.] if abs(d[2]) < .9 else [1., 0, 0]); a /= np.linalg.norm(a); b = np.cross(d, a)
            for j in range(n): t = 2 * np.pi * j / n; w = a * np.cos(t) + b * np.sin(t); V.append(p + w * r); N.append(w)
        for i in range(len(P) - 1):
            for j in range(n): q = (j + 1) % n; T += [[i * n + j, i * n + q, (i + 1) * n + j], [i * n + q, (i + 1) * n + q, (i + 1) * n + j]]
        V, N = np.array(V), np.array(N); g = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1); s._t(simpul, mat, g(V), g(N), np.zeros((len(V), 2)), np.tile(C, (len(V), 1)), T)
    def jumlah(s): return sum(sum(len(t) for t in q[4]) for q in s.d.values())
    def simpan(s, path):
        B = bytearray(); BV = []; AC = []; MT = sorted({m for _, m in s.d}); ND = {}
        def a(x, ct, ty, tg, mm=False, nm=False):
            while len(B) % 4: B.append(0)
            b = x.tobytes(); BV.append(dict(buffer=0, byteOffset=len(B), byteLength=len(b), target=tg)); B.extend(b); d = dict(bufferView=len(BV) - 1, componentType=ct, count=len(x), type=ty)
            if mm: d.update(min=x.min(0).tolist(), max=x.max(0).tolist())
            if nm: d['normalized'] = True
            AC.append(d); return len(AC) - 1
        for (n, m), q in sorted(s.d.items()):
            P, N, U, C = (np.vstack(x) for x in q[:4]); T = np.vstack(q[4]); ND.setdefault(n, []).append(dict(attributes=dict(POSITION=a(P, 5126, 'VEC3', 34962, True), NORMAL=a(N, 5126, 'VEC3', 34962), TEXCOORD_0=a(U, 5126, 'VEC2', 34962), COLOR_0=a((np.clip(C, 0, 1) * 255).astype(np.uint8), 5121, 'VEC4', 34962, nm=True)), indices=a(T.astype(np.uint32).reshape(-1), 5125, 'SCALAR', 34963), material=MT.index(m)))
        K = list(ND); j = dict(asset=dict(version='2.0'), scene=0, scenes=[dict(nodes=list(range(len(K))))], nodes=[dict(name=n, mesh=i) for i, n in enumerate(K)], meshes=[dict(name=n, primitives=ND[n]) for n in K], materials=[dict(name=m, pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=.8), doubleSided=m.startswith('daun')) for m in MT], accessors=AC, bufferViews=BV)
        while len(B) % 4: B.append(0)
        j['buffers'] = [dict(byteLength=len(B))]; J = json.dumps(j).encode(); J += b' ' * (-len(J) % 4)
        open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(J) + len(B)) + struct.pack('<I4s', len(J), b'JSON') + J + struct.pack('<I4s', len(B), b'BIN\0') + bytes(B)); print(path.split('/')[-1], 'segitiga', s.jumlah(), 'simpul', len(K), 'KB', len(B) // 1024)
