"""Alat bentuk untuk motor: kulit bodi dari jaring titik, badan lonjong, pita tempelan, spakbor, per, rantai, cakram, velg palang, mesin."""
import numpy as np
from bantu import *
V3 = Vector
def _obj(bm, m, cermin, halus, tebal, dalam, bagi=()):
    """bmesh kasar -> dihaluskan, ditebalkan ke dalam, dicerminkan"""
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); d = V3(dalam); s = sum(((f.calc_center_median() - d).dot(f.normal) * f.calc_area() for f in bm.faces), 0.)
    if s < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    for f in bm.faces: f.smooth = True
    me = bpy.data.meshes.new('p'); bm.to_mesh(me); bm.free(); [me.materials.append(mat(x)) for x in ([m] if isinstance(m, str) else m)]; o = bpy.data.objects.new('p', me); bpy.context.scene.collection.objects.link(o)
    if cermin: r = o.modifiers.new('c', 'MIRROR'); r.use_axis = (False, True, False); r.use_clip = True; r.merge_threshold = .0015
    if halus: q = o.modifiers.new('h', 'SUBSURF'); q.levels = q.render_levels = halus; q.boundary_smooth = 'PRESERVE_CORNERS'
    if tebal: t = o.modifiers.new('t', 'SOLIDIFY'); t.thickness = tebal; t.offset = -1; t.use_even_offset = False; t.use_rim_only = True
    bpy.context.view_layer.update(); return o
def kulit(k, G, m, halus=2, tebal=.007, cermin=True, lb=(), lk=(), dalam=(-.1, 0, .5), tahan=False, bh=None):
    """G[baris][kolom] = titik (x, y, z). lb/lk = baris/kolom yang dilipat tajam. bh(i,j)->nomor bahan bila m berupa daftar"""
    bm = bmesh.new(); cr = bm.edges.layers.float.new('crease_edge'); V = [[bm.verts.new(p) for p in r] for r in G]
    for i in range(len(G) - 1):
        for j in range(len(G[0]) - 1): f = bm.faces.new((V[i][j], V[i][j + 1], V[i + 1][j + 1], V[i + 1][j])); f.material_index = bh(i, j) if bh else 0
    for i in lb:
        for j in range(len(G[0]) - 1): bm.edges.get((V[i][j], V[i][j + 1]))[cr] = .8
    for j in lk:
        for i in range(len(G) - 1): bm.edges.get((V[i][j], V[i + 1][j]))[cr] = .8
    o = _obj(bm, m, cermin, halus, tebal, dalam); k.ambil(o) if not tahan else None
    if tahan:
        import copy; w = o.copy(); w.data = o.data; bpy.context.scene.collection.objects.link(w); bpy.context.view_layer.update(); k.ambil(w); return o
def loft(k, st, m, halus=2, lk=(), lb=(), tahan=False, bh=None):
    """st = [(x, [(y, z[, dx]) dari tengah-bawah ke tengah-atas])]; separuh kanan dicerminkan, kedua ujung ditutup"""
    bm = bmesh.new(); cr = bm.edges.layers.float.new('crease_edge'); V = [[bm.verts.new((x + (p[2] if len(p) > 2 else 0), p[0], p[1])) for p in r] for x, r in st]; n = len(st[0][1])
    for i in range(len(V) - 1):
        for j in range(n - 1): f = bm.faces.new((V[i][j], V[i][j + 1], V[i + 1][j + 1], V[i + 1][j])); f.material_index = bh(i, j) if bh else 0
    for r in (V[0], V[-1]):
        a, z = 0, n - 1
        while z - a >= 3: bm.faces.new((r[a], r[a + 1], r[z - 1], r[z])); a += 1; z -= 1
        if z - a == 2: bm.faces.new((r[a], r[a + 1], r[z]))
    for j in lk:
        for i in range(len(V) - 1): bm.edges.get((V[i][j], V[i + 1][j]))[cr] = .8
    for i in lb:
        for j in range(n - 1): bm.edges.get((V[i][j], V[i][j + 1]))[cr] = .8
    c = sum((v.co for r in V for v in r), V3()) / (len(V) * n); o = _obj(bm, m, True, halus, 0, (c.x, 0, c.z))
    if tahan: w = o.copy(); bpy.context.scene.collection.objects.link(w); bpy.context.view_layer.update(); k.ambil(w); return o
    k.ambil(o)
def ulang(P, n):
    """bagi rata garis patah jadi n titik; dihaluskan Catmull-Rom"""
    P = np.array(P, float)
    if len(P) > 2:
        Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); R = []
        for i in range(1, len(Q) - 2):
            for t in np.linspace(0, 1, 8, endpoint=False): a, b, c, d = Q[i - 1:i + 3]; R.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
        P = np.array(R + [P[-1]])
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; s = np.linspace(0, L[-1], n); return np.stack([np.interp(s, L, P[:, i]) for i in range(P.shape[1])], 1)
def pita(k, sasar, A, B, m, arah='sisi', off=.004, n=14, r=3, lurus=False):
    """tempelan yang mengikuti lekuk badan. A dan B = dua tepi, titik (x, z) dilihat dari samping atau (y, z) dari depan/belakang"""
    f = (lambda P: np.stack([np.interp(np.linspace(0, len(P) - 1, n), range(len(P)), np.array(P)[:, i]) for i in (0, 1)], 1)) if lurus else (lambda P: ulang(P, n)); a, b = f(A), f(B); bm = bmesh.new(); G = []
    for j in range(r + 1): q = a + (b - a) * j / r; G.append([bm.verts.new({'sisi': (p[0], .6, p[1]), 'depan': (1.4, p[0], p[1]), 'belakang': (-1.6, p[0], p[1]), 'atas': (p[0], p[1], 1.6)}[arah]) for p in q])
    for j in range(r):
        for i in range(n - 1): bm.faces.new((G[j][i], G[j][i + 1], G[j + 1][i + 1], G[j + 1][i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); ax = {'sisi': (0, 1, 0), 'depan': (1, 0, 0), 'belakang': (-1, 0, 0), 'atas': (0, 0, 1)}[arah]
    if sum((q.normal.dot(V3(ax)) for q in bm.faces), 0.) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    for q in bm.faces: q.smooth = True
    me = bpy.data.meshes.new('t'); bm.to_mesh(me); bm.free(); me.materials.append(mat(m)); o = bpy.data.objects.new('t', me); bpy.context.scene.collection.objects.link(o)
    s = o.modifiers.new('s', 'SHRINKWRAP'); s.target = sasar; s.wrap_method = 'PROJECT'; s.wrap_mode = 'ABOVE_SURFACE'; s.offset = off; s.use_negative_direction = True; s.use_positive_direction = True
    s.use_project_x, s.use_project_y, s.use_project_z = arah in ('depan', 'belakang'), arah == 'sisi', arah == 'atas'; bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(dg); W = [v.co.copy() for v in e.data.vertices]; ix = {'sisi': 1, 'depan': 0, 'belakang': 0, 'atas': 2}[arah]; awal = {'sisi': .6, 'depan': 1.4, 'belakang': -1.6, 'atas': 1.6}[arah]
    F = [tuple(p.vertices) for p in o.data.polygons if all(abs(W[i][ix] - awal) > .02 for i in p.vertices) and max(abs(W[i][ix] - W[j][ix]) for i in p.vertices for j in p.vertices) < .06]; bpy.data.objects.remove(o)   # titik yang meleset dari badan dibuang
    k.mesh(W, F, m, True); k.mesh([(v.x, -v.y, v.z) for v in W], [f[::-1] for f in F], m, True)
def buang(*o):
    for x in o: bpy.data.objects.remove(x)
def TY(c): return Matrix.Translation(c) @ Matrix.Rotation(-math.pi / 2, 4, 'X')   # sumbu putar = +y
def lempeng(k, P, y0, y1, m, bevel=.004):
    """pelat tebal dari garis luar (x, z), tepinya ditumpulkan"""
    if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(P, P[1:] + P[:1])) < 0: P = P[::-1]
    n = len(P); a, b = min(y0, y1), max(y0, y1); vs = [(x, a, z) for x, z in P] + [(x, b, z) for x, z in P]; fs = k.mesh(vs, [tuple(range(n)), tuple(range(n, 2 * n))[::-1]] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)], m)
    if bevel:
        r = bmesh.ops.bevel(k.bm, geom=list({e for f in fs[:2] for e in f.edges}), offset=bevel, segments=2, affect='EDGES', profile=.6)
        for f in r['faces']: f.smooth = True; f.material_index = k._m(m)
def lonjong(a, b, ra, rb, n=9):
    """garis luar dua lingkaran yang disambung: (x,z) a jari ra ke b jari rb"""
    d = math.atan2(b[1] - a[1], b[0] - a[0]); L = math.dist(a, b); s = math.acos(max(-1, min(1, (ra - rb) / L)))
    return [(a[0] + ra * math.cos(d + t), a[1] + ra * math.sin(d + t)) for t in np.linspace(s, 2 * math.pi - s, n)] + [(b[0] + rb * math.cos(d + t), b[1] + rb * math.sin(d + t)) for t in np.linspace(-s, s, n)]
def baut(k, x, y, z, s, r=.007, m='krom'): k.putar([(r, 0), (r, .005), (r * .5, .007)] if s > 0 else [(r * .5, -.007), (r, -.005), (r, 0)], m, 6, TY((x, y, z)), tutup=True)
def per(k, a, b, r, w, n=6, m='per', batang=.011):
    """peredam kejut: batang, tabung, dan ulir per dari a ke b"""
    a, b = V3(a), V3(b); d = b - a; L = d.length; d.normalize(); u = d.cross(V3((0, 1, 0))).normalized(); v = d.cross(u); k.pipa([a, b], batang, 'krom', 8); k.pipa([a + d * L * .02, a + d * L * .34], r * .62, 'plastik', 10); k.pipa([a + d * L * .86, a + d * L * .92], r * 1.05, 'mesin', 10); k.pipa([a + d * L * .10, a + d * L * .15], r * 1.05, 'mesin', 10)
    N = n * 9; k.pipa([a + d * L * (.15 + .71 * i / N) + (u * math.cos(2 * math.pi * n * i / N) + v * math.sin(2 * math.pi * n * i / N)) * r for i in range(N + 1)], w, m, 5)
    for p in (a, b): k.putar([(r * .75, -.014), (r * .75, .014)], 'mesin', 10, TY(p), tutup=True)
def rantai(k, a, b, ra, rb, y, w=.010):
    P = lonjong(a, b, ra, rb, 10); C = V3(((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2)); n = len(P); vs = []
    for x, z in P + P[:1]:
        c = a if math.dist((x, z), a) < math.dist((x, z), b) else b; q = math.dist((x, z), c); e = ((x - c[0]) / q, (z - c[1]) / q); vs += [(x, y - w / 2, z), (x + e[0] * .012, y - w / 2, z + e[1] * .012), (x + e[0] * .012, y + w / 2, z + e[1] * .012), (x, y + w / 2, z)]
    k.mesh(vs, [(4 * i + j, 4 * i + (j + 1) % 4, 4 * i + 4 + (j + 1) % 4, 4 * i + 4 + j) for i in range(n) for j in range(4)], 'rantai')
    bmesh.ops.recalc_face_normals(k.bm, faces=k.bm.faces[-4 * n:])
def gir(k, c, r, y, w, m='krom', gigi=0):
    n = gigi or 24; P = [(c[0] + (r if (i // 2) % 2 == 0 else r * .92) * math.cos(math.pi * i / n), c[1] + (r if (i // 2) % 2 == 0 else r * .92) * math.sin(math.pi * i / n)) for i in range(2 * n)] if gigi else [(c[0] + r * math.cos(2 * math.pi * i / n), c[1] + r * math.sin(2 * math.pi * i / n)) for i in range(n)]
    lempeng(k, P, y - w / 2, y + w / 2, m, 0)
def spakbor(k, c, r, a0, a1, w, m, runcing=.45, tinggi=.03, tebal=.006, n=9, bibir=.018):
    """lengkung penutup roda: a0..a1 derajat dari depan (+x) ke atas; ujung meruncing, tengahnya bersudut"""
    G = []
    for i in range(n):
        t = i / (n - 1); a = math.radians(a0 + (a1 - a0) * t); q = 1 - (1 - runcing) * abs(2 * t - 1) ** 3; e = V3((math.cos(a), 0, math.sin(a))); h = w / 2 * q; p = lambda y, dr: tuple(V3((c[0], y, c[1])) + e * (r + dr))
        G.append([p(0, tinggi), p(h * .55, tinggi * .80), p(h * .94, tinggi * .25), p(h, -bibir)])
    kulit(k, G, m, 2, tebal, dalam=(c[0], 0, c[1]), lk=(2,))
def roda(nama, r, w, gaya='y5', cakram=(1,), tromol=False, gir_=None, hub=False, tipis=.70):
    """ban bertapak, velg palang, cakram berlubang, tromol, gir belakang"""
    k = Rakit(nama); T = TY((0, 0, 0)); q = r * tipis; h = w / 2
    k.putar([(q, -h * .62), (q * 1.04, -h * .82), (r * .86, -h), (r * .93, -h * .94), (r * .975, -h * .66), (r, -h * .16), (r, h * .16), (r * .975, h * .66), (r * .93, h * .94), (r * .86, h), (q * 1.04, h * .82), (q, h * .62)], 'ban', 36, T)
    for i in range(22):   # alur tapak miring
        for s in (1, -1): a = 2 * math.pi * (i + (.5 if s < 0 else 0)) / 22; R = T @ Matrix.Rotation(a, 4, 'Z'); f = lambda dr, z, da: (math.cos(da) * (r * dr + .0012), math.sin(da) * (r * dr + .0012), s * h * z); k.mesh([f(1., .06, 0), f(1., .06, .055), f(.978, .62, .155), f(.978, .62, .10)], [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], 'alur', T=R); k.mesh([f(.974, .68, .11), f(.974, .68, .15), f(.938, .92, .175), f(.938, .92, .135)], [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], 'alur', T=R)
    k.putar([(q * 1.045, -h * .80), (q * 1.0, -h * .84), (q * .955, -h * .74), (q * .925, -h * .30), (q * .925, h * .30), (q * .955, h * .74), (q * 1.0, h * .84), (q * 1.045, h * .80)], 'velg_g', 36, T); k.putar([(q * 1.012, h * .845), (q * .985, h * .845)], 'velg', 36, T); k.putar([(q * .985, -h * .845), (q * 1.012, -h * .845)], 'velg', 36, T)
    k.putar([(.001, -h * .95), (r * .09, -h * .95), (r * .15, -h * .7), (r * .17, -h * .3), (r * .17, h * .3), (r * .15, h * .7), (r * .09, h * .95), (.001, h * .95)], 'velg_g', 16, T); k.putar([(.001, -h * 1.0), (r * .045, -h * 1.0), (r * .045, h * 1.0), (.001, h * 1.0)], 'krom', 8, T)
    def palang(p0, p1, b0, b1, t0, t1, m='velg_g'):
        a, b = V3((*p0, 0)), V3((*p1, 0)); d = (b - a).normalized(); s = V3((-d.y, d.x, 0)); vs = [a + s * b0 / 2 * u + V3((0, 0, t0 / 2 * v)) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))] + [b + s * b1 / 2 * u + V3((0, 0, t1 / 2 * v)) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        fs = k.mesh(vs, [(0, 1, 5, 4)[::1], (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], m, T=T); bmesh.ops.recalc_face_normals(k.bm, faces=fs); e = [x for x in {x for f in fs for x in f.edges} if len(x.link_faces) == 2]; z = bmesh.ops.bevel(k.bm, geom=e, offset=min(b0, t0) * .22, segments=1, affect='EDGES')
        for f in z['faces']: f.smooth = True; f.material_index = k._m(m)
    if not hub:
        n = int(gaya[1:])
        for i in range(n):
            a = 2 * math.pi * i / n; P = lambda rr, da: (rr * math.cos(a + da), rr * math.sin(a + da))
            if gaya[0] == 'y':
                palang(P(r * .12, 0), P(q * .50, .05), r * .12, r * .085, w * .46, w * .36); [palang(P(q * .46, .05), P(q * .955, .05 + s * .30), r * .07, r * .06, w * .36, w * .34) for s in (1, -1)]
            elif gaya[0] == 'v': [palang(P(r * .13, s * .30), P(q * .955, s * .17), r * .065, r * .05, w * .42, w * .32) for s in (1, -1)]
            else: palang(P(r * .12, 0), P(q * .955, .22), r * .15, r * .085, w * .5, w * .36)
    for s in cakram:
        R = r * .60; y = s * h * 1.12; n = 30; k.putar([(R, y - .002), (R, y + .002)], 'krom', n, T)
        for u in (1, -1):   # cakram bergelombang, lubang gelap
            k.putar([(R, y + .002 * u), (R * .66, y + .002 * u)][::u], 'cakram', n, T)
            for i in range(10):
                for j, rr in enumerate((.93, .83, .73)): a = 2 * math.pi * i / 10 + j * .16; c = V3((R * rr * math.cos(a), R * rr * math.sin(a), y + .0026 * u)); k.mesh([c + V3((.0065 * math.cos(t), .0065 * math.sin(t), 0)) for t in np.linspace(0, 2 * math.pi, 7)[:-1]], [tuple(range(6))[::u]], 'alur', T=T)
        for i in range(5): a = 2 * math.pi * i / 5; palang((r * .15 * math.cos(a), r * .15 * math.sin(a)), (R * .70 * math.cos(a + .35), R * .70 * math.sin(a + .35)), .020, .016, .005, .005, 'mesin')
    if tromol: k.putar([(.001, -h * .90), (r * .33, -h * .90), (r * .37, -h * .75), (r * .37, h * .1), (r * .30, h * .3)], 'velg', 24, T)
    if gir_: s, rg = gir_; y = s * h * 1.25; gir(k, (0, 0), rg, y, .006, 'rantai', 34); k.putar([(rg * .55, y - .012), (rg * .55, y + .012)][::1], 'velg_g', 16, T, tutup=True)
    if hub: k.putar([(q * .95, -h * .72), (q * .80, -h * .80), (r * .30, -h * 1.02), (.001, -h * 1.04)][::-1], 'velg_g', 32, T); k.putar([(q * .95, h * .72), (q * .80, h * .80), (r * .30, h * 1.02), (.001, h * 1.04)], 'velg_g', 32, T); [k.putar([(q * z + .003, s * h * .83), (q * z - .003, s * h * .83)][::s], 'velg', 32, T) for z in (.76,) for s in (1, -1)]; [palang((q * .30 * math.cos(a), q * .30 * math.sin(a)), (q * .74 * math.cos(a), q * .74 * math.sin(a)), .016, .024, w * 1.06, w * .90, 'velg_g') for a in np.linspace(0, 2 * math.pi, 10)[:-1]]
    return k.jadi(sudut=32)
def kaliper(k, x, y, z, a, m='kaliper'):
    T = Matrix.Translation((x, y, z)) @ Matrix.Rotation(a, 4, 'Y'); k.kotak((0, 0, 0), (.05, .052, .085), m, T, bevel=.012); k.kotak((-.03, 0, 0), (.03, .03, .10), 'mesin', T, bevel=.006)
def spion(k, dasar, pusat, s, m='plastik', u=(.085, .052), gaya='sudut'):
    """tangkai lengkung, rumah bersudut, kaca krom menghadap belakang"""
    a, c = V3(dasar), V3(pusat); k.pipa([a, a + V3((.004, 0, .03)), c + V3((.03, -s * .035, -.045)), c + V3((.012, -s * .01, -.012))], [.0075, .006, .0055, .007], 'plastik', 8); R = Matrix.Translation(c) @ Matrix.Rotation(s * -.16, 4, 'Z') @ Matrix.Rotation(-.10, 4, 'Y')
    n = 14; w, h = u; f = lambda t, q: (q * w * (abs(math.cos(t)) ** (.62 if gaya == 'sudut' else 1.)) * math.copysign(1, math.cos(t)) * (1 + .12 * math.sin(t) * (gaya == 'sudut')), q * h * (abs(math.sin(t)) ** (.62 if gaya == 'sudut' else 1.)) * math.copysign(1, math.sin(t)) + (s * 0))
    R_ = [[(x, *f(2 * math.pi * i / n * s, q)) for i in range(n)] for x, q in ((-.004, .90), (-.012, .97), (-.006, 1.02), (.012, .98), (.030, .72), (.040, .35))]; vs = [p for r in R_ for p in r]
    fs = k.mesh(vs, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(5) for i in range(n)] + [tuple(5 * n + i for i in range(n))], m, True, R); bmesh.ops.recalc_face_normals(k.bm, faces=fs)
    if sum((g.normal.dot(R.to_3x3() @ V3((1, 0, 0))) for g in fs[-1:]), 0.) < 0: bmesh.ops.reverse_faces(k.bm, faces=fs)
    g = k.mesh([(-.0045, *f(2 * math.pi * i / n, .91)) for i in range(n)], [tuple(range(n))], 'cermin', T=R); g[0].normal_update()
    if g[0].normal.dot(R.to_3x3() @ V3((-1, 0, 0))) < 0: bmesh.ops.reverse_faces(k.bm, faces=g)
def gagang(k, x0, y0, z0, x1, y1, z1, s, tuas=True):
    """karet pegangan beralur, bandul, saklar, tuas rem; dari dalam (0) ke luar (1)"""
    a, b = V3((x0, s * y0, z0)), V3((x1, s * y1, z1)); d = b - a; P = []; R = []
    for i in range(17): P.append(a + d * i / 16); R.append(.0175 if i % 2 else .0160)
    k.pipa(P, R, 'karet', 10); k.pipa([a - d * .10, a], .021, 'plastik', 10); k.pipa([b, b + d.normalized() * .018], [.018, .014], 'mesin', 10); k.kotak(a - d * .28, (.045, .050, .040), 'plastik', bevel=.010); k.kotak(a - d * .28 + V3((-.024, 0, .004)), (.006, .014, .010), 'sein', bevel=.002)
    if tuas: k.pipa([a - d * .22 + V3((.030, 0, -.004)), a - d * .02 + V3((.056, 0, -.012)), a + d * .45 + V3((.058, 0, -.016)), a + d * .92 + V3((.046, 0, -.014))], [.008, .007, .006, .007], 'krom', 8); k.kotak(a - d * .20 + V3((.022, 0, .012)), (.040, .034, .024), 'plastik', bevel=.006)
def pelat_nomor(k, x, z, m, off=0):
    T = Matrix.Translation((x, 0, z)) @ Matrix.Rotation(m, 4, 'Y'); k.kotak((.006, 0, 0), (.010, .215, .135), 'plastik', T, bevel=.004); k.kotak((-.001, 0, 0), (.005, .200, .120), 'pelat', T); [k.kotak((-.004, y, .014), (.001, .020, .040), 'hitam', T) for y in (-.075, -.028, -.002, .024, .050)]; [k.kotak((-.004, y, -.040), (.001, .012, .018), 'hitam', T) for y in (-.030, -.010, .012, .030)]
def sirip(k, a, b, u, n, m='mesin', bevel=.006):
    """silinder mesin bersirip dari a ke b; u = (tinggi, lebar)"""
    a, b = V3(a), V3(b); d = (b - a); L = d.length; e = d.normalized(); R = Matrix(((e.x, 0, -e.z, 0), (0, 1, 0, 0), (e.z, 0, e.x, 0), (0, 0, 0, 1))); k.kotak((0, 0, 0), (L, u[1] * .80, u[0] * .80), m, Matrix.Translation((a + b) / 2) @ R, bevel=.012)
    for i in range(n): p = a + d * (i + .5) / n; k.kotak((0, 0, 0), (L / n * .34, u[1], u[0]), 'mesin_t', Matrix.Translation(p) @ R, bevel=bevel)
WARNA.update({'velg_g': ((.03, .03, .033), .6, .35, 0), 'alur': ((.004, .004, .004), 0, .95, 0), 'cakram': ((.42, .43, .44), .95, .32, 0), 'per': ((.62, .06, .03), .2, .35, 0), 'rantai': ((.20, .19, .17), .9, .42, 0), 'karet': ((.018, .018, .018), 0, .9, 0), 'cermin': ((.80, .84, .88), 1, .04, 0), 'kaliper': ((.55, .10, .04), .3, .35, 0), 'mesin_t': ((.33, .33, .335), .85, .40, 0), 'hitam': ((.02, .02, .02), 0, .55, 0), 'tembaga': ((.34, .20, .11), .9, .38, 0), 'reflektor': ((.65, .03, .02), 0, .25, 0), 'layar': ((.05, .12, .16), 0, .1, 0), 'emas_g': ((.52, .30, .06), .85, .30, 0), 'strip': ((.75, .16, .02), .1, .3, 0)})
