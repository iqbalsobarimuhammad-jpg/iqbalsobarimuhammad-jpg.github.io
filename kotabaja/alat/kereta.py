"""Kereta lokal (lokomotif diesel + gerbong penumpang) dan ekskavator. Muka menghadap +X. Corak dan nama karangan, bukan operator sungguhan.
blend/bin/python alat/kereta.py lok|gerbong|ekskavator [lihat] [f.jpg:sudut:tinggi:jarak]"""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from panel import *
WARNA.update({'kuning': ((.82, .50, .03), .1, .4, 0), 'galvanis': ((.40, .42, .43), .7, .48, 0), 'boks': ((.72, .73, .74), .1, .42, 0), 'kaca_bening': ((.30, .36, .38), 0, .06, 0)})
def _boogie(k, x, r=.43, n=2, jarak=2.2):
    """rangka roda: dua gandar, per keong, kotak gandar"""
    for i in range(n):
        gx = x + (i - (n - 1) / 2) * jarak
        for s in (1, -1): k.putar([(.05, .47), (r - .05, .47), (r + .03, .475), (r + .03, .50), (r, .51), (r, .60), (r - .06, .62), (.10, .60)][::1] if s > 0 else [(.10, -.60), (r - .06, -.62), (r, -.60), (r, -.51), (r + .03, -.50), (r + .03, -.475), (r - .05, -.47), (.05, -.47)], 'mesin', 22, TY((gx, 0, r))); k.kotak((gx, s * .78, r), (.30, .20, .30), 'mesin_t', bevel=.03); per(k, (gx - .28, s * .80, r + .05), (gx - .28, s * .80, r + .40), .075, .018, 4, 'hitam'); per(k, (gx + .28, s * .80, r + .05), (gx + .28, s * .80, r + .40), .075, .018, 4, 'hitam')
        k.pipa([(gx, -.6, r), (gx, .6, r)], .07, 'mesin', 10)
    L = jarak * (n - 1) + 1.3
    for s in (1, -1): k.kotak((x, s * .80, r + .42), (L, .12, .16), 'hitam', bevel=.02); k.kotak((x, s * .80, r + .24), (.7, .14, .28), 'hitam', bevel=.02)
    k.kotak((x, 0, r + .42), (.7, 1.6, .14), 'hitam')
def _perangkai(k, x, s): k.kotak((x, 0, .80), (.36, .16, .22), 'mesin', bevel=.02); k.kotak((x + s * .2, 0, .80), (.12, .34, .30), 'mesin', bevel=.03); k.pipa([(x - s * .1, .34, .86), (x + s * .12, .36, .62), (x + s * .2, .30, .66)], .025, 'karet', 7)
def lok():
    """hidung panjang di belakang, kabin di depan-tengah, hidung pendek di muka"""
    k = Rakit('badan'); W = 1.30; k.kotak((0, 0, 1.12), (14.4, 2.5, .26), 'hitam', bevel=.02); k.kotak((0, 0, 1.29), (14.4, 2.62, .08), 'mesin')
    _boogie(k, 4.3, .48, 3, 1.55); _boogie(k, -4.3, .48, 3, 1.55); k.kotak((0, 0, .72), (3.4, 2.1, .72), 'hitam', bevel=.12); _perangkai(k, 7.35, 1); _perangkai(k, -7.35, -1)
    # hidung pendek, kabin, hidung panjang
    k.kotak((5.72, 0, 2.02), (1.75, 1.90, 1.40), 'cat', bevel=.16); k.kotak((3.55, 0, 2.60), (2.60, 2.60, 2.56), 'cat', bevel=.14); k.kotak((-2.35, 0, 2.28), (9.2, 1.94, 1.90), 'cat', bevel=.12)
    k.kotak((3.55, 0, 3.90), (2.8, 2.5, .10), 'hitam', bevel=.04)
    for s in (1, -1):
        k.kotak((-2.35, s * .972, 2.02), (9.16, .012, .34), 'strip'); k.kotak((3.55, s * 1.302, 2.02), (2.56, .012, .34), 'strip'); k.kotak((5.72, s * .952, 2.02), (1.60, .012, .34), 'strip')
        k.kotak((3.95, s * 1.306, 3.02), (1.05, .014, .72), 'kaca', bevel=.004); k.kotak((2.70, s * 1.306, 2.60), (.68, .012, 1.9), 'cat2', bevel=.004); k.kotak((2.70, s * 1.314, 3.05), (.46, .012, .60), 'kaca')
        for x in np.arange(-6.4, 1.6, .92): k.kotak((x, s * .976, 2.52), (.78, .012, .86), 'cat2'); [k.kotak((x, s * .986, 2.20 + i * .16), (.70, .012, .05), 'mesin') for i in range(5)] if int((x + 7) / .92) % 3 else None
        P = [(7.05, s * 1.24), (4.95, s * 1.24)]; Q = [(-7.05, s * 1.24), (2.1, s * 1.24)]
        for A in (P, Q): k.pipa([(*A[0], 2.22), (*A[1], 2.22)], .022, 'kuning', 7); [k.pipa([(x, s * 1.24, 1.32), (x, s * 1.24, 2.22)], .018, 'kuning', 6) for x in np.linspace(A[0][0], A[1][0], 3 if A is P else 7)]
        for x in (7.0, -7.0): [k.kotak((x, s * 1.16, .55 + i * .26), (.26, .30, .03), 'mesin') for i in range(3)]
        k.kotak((4.875, s * .62, 3.12), (.014, .86, .66), 'kaca', bevel=.004); k.kotak((2.225, s * .85, 3.22), (.014, .55, .42), 'kaca', bevel=.004)
        k.putar([(.001, .0), (.13, .0), (.15, .03), (.15, -.05)], 'lampu_depan', 16, Matrix.Translation((6.615, s * .28, 2.42)) @ Matrix.Rotation(math.pi / 2, 4, 'Y')); k.kotak((6.605, s * .70, 1.72), (.03, .20, .14), 'lampu_belakang', bevel=.01); k.kotak((-6.965, s * .62, 2.72), (.03, .22, .16), 'lampu_belakang', bevel=.01)
        k.kotak((7.21, s * .82, 1.06), (.05, .9, .34), 'kuning'); k.kotak((-7.21, s * .82, 1.06), (.05, .9, .34), 'kuning')
    for x in (-1.0, -3.1): k.putar([(.62, 3.22), (.66, 3.24), (.66, 3.40), (.60, 3.42), (.56, 3.36), (.001, 3.34)], 'mesin', 24, Matrix.Translation((x, 0, 0)))
    k.kotak((-5.1, 0, 3.32), (1.2, 1.3, .22), 'hitam', bevel=.05); k.kotak((.9, 0, 3.36), (.5, .34, .30), 'hitam', bevel=.05); [k.pipa([(3.9, s * .22, 3.98), (4.5, s * .22, 4.02)], [.03, .07], 'krom', 10) for s in (1, -1)]
    k.kotak((6.61, 0, 1.95), (.02, .9, .30), 'pelat'); return [k.jadi(sudut=35)]
def gerbong():
    """gerbong ekonomi 15 m: jendela lebar, pintu di dua ujung, kursi terlihat dari luar"""
    k = Rakit('badan'); L = 7.35; H0, H1 = 1.02, 3.18; W = 1.30
    k.kotak((0, 0, .95), (2 * L, 2.5, .16), 'hitam'); _boogie(k, 5.0); _boogie(k, -5.0); _perangkai(k, L + .15, 1); _perangkai(k, -L - .15, -1)
    for x, l, b in ((-1.6, 1.7, .6), (.5, 1.2, .5), (2.1, 1.1, .7)): k.kotak((x, .3, .62), (l, 1.4, b * .8), 'hitam', bevel=.05)
    J = [(-5.05 + i * 1.44, 1.10) for i in range(8)]; tepi = sorted([-L] + [v for x, w in J for v in (x - w / 2, x + w / 2)] + [L])
    for s in (1, -1):
        y = s * W; k.kotak((0, y - s * .03, 1.42), (2 * L, .06, .96), 'cat'); k.kotak((0, y - s * .03, 2.93), (2 * L, .06, .46), 'cat')
        for i in range(0, len(tepi), 2): a, b = tepi[i], tepi[i + 1]; k.kotak(((a + b) / 2, y - s * .03, 2.30), (b - a, .06, .84), 'cat')
        for x, w in J: k.kotak((x, y - s * .045, 2.30), (w + .02, .012, .82), 'kaca_bening'); k.kotak((x, y - s * .02, 2.52), (w, .03, .035), 'krom'); [k.kotak((x + d * w / 2, y - s * .012, 2.30), (.035, .035, .84), 'krom') for d in (1, -1)]
        k.kotak((0, y + s * .003, 1.66), (2 * L - .02, .010, .30), 'strip'); k.kotak((0, y + s * .003, 1.42), (2 * L - .02, .010, .07), 'cat2')
        for x in (6.45, -6.45): k.kotak((x, y + s * .006, 2.05), (.86, .014, 1.98), 'cat2'); k.kotak((x, y + s * .014, 2.45), (.46, .012, .72), 'kaca'); k.pipa([(x - .50, y + s * .04, 1.45), (x - .50, y + s * .04, 2.40)], .016, 'krom', 6); k.kotak((x, s * 1.16, .72), (.80, .26, .04), 'mesin'); k.kotak((x, s * 1.16, .45), (.80, .26, .04), 'mesin')
    # atap melengkung
    n = 10; A = [(math.cos(t) * W, H1 - .04 + math.sin(t) * .46) for t in np.linspace(0, math.pi, n + 1)]; vs = [(x, a, b) for x in (-L, L) for a, b in A]; m = n + 1; k.mesh(vs, [(i, i + 1, m + i + 1, m + i) for i in range(n)][::1], 'boks', True)
    for s, x in ((1, L), (-1, -L)): q = [(x, a, b) for a, b in A] + [(x, -W, H0), (x, W, H0)]; k.mesh(q, [tuple(range(len(q)))[::s]], 'cat'); k.kotak((x + s * .02, 0, 2.02), (.05, .84, 1.94), 'hitam'); [k.kotak((x + s * .03, y, 1.5), (.04, .16, .12), 'lampu_belakang', bevel=.01) for y in (1.0, -1.0)]
    for x in (-4.6, -1.6, 1.6, 4.6): k.kotak((x, 0, H1 + .46), (1.4, 1.0, .20), 'mesin_t', bevel=.05)
    # isi: lantai, langit, kursi berhadapan
    k.kotak((0, 0, 1.06), (2 * L - .1, 2.46, .05), 'mesin_t'); k.kotak((0, 0, 3.12), (2 * L - .1, 2.40, .03), 'boks'); [k.kotak((x, 0, 3.09), (1.2, .16, .02), 'lampu_putih') for x in np.arange(-6, 6.1, 1.5)]
    for x in np.arange(-5.05, 5.2, 1.44):
        for s in (1, -1): k.kotak((x, s * .80, 1.50), (1.02, .86, .10), 'biru', bevel=.02); k.kotak((x, s * .80, 1.86), (.12, .86, .72), 'biru', bevel=.03); k.kotak((x, s * .80, 1.26), (.30, .7, .38), 'mesin')
    return [k.jadi(sudut=35)]
def ekskavator():
    """ukuran mengikuti acuan pembuat game: rantai 0,68 x 4,45 x 0,88 di +-1,15; rumah atas 2,65 x 3,2 x 1,35; lengan 4,8 dan 2,65; ember 1,25. Tiap bagian berporos sendiri"""
    b = Rakit('bawah')
    for s in (1, -1):
        y = s * 1.15; R = .40; X = 1.80; P = [(X + R * math.cos(t), .44 + R * math.sin(t)) for t in np.linspace(-math.pi / 2, math.pi / 2, 9)] + [(-X + R * math.cos(t), .44 + R * math.sin(t)) for t in np.linspace(math.pi / 2, 3 * math.pi / 2, 9)]; L = 0; Q = P + [P[0]]
        sg = [(np.array(Q[i]), np.array(Q[i + 1])) for i in range(len(Q) - 1)]; T = sum(np.hypot(*(q - p)) for p, q in sg); n = 46
        for i in range(n):   # sepatu rantai satu per satu
            d = T * i / n
            for p, q in sg:
                l = np.hypot(*(q - p))
                if d <= l: break
                d -= l
            c = p + (q - p) * d / max(l, 1e-6); a = math.atan2(*(q - p)[::-1]); M = Matrix.Rotation(-a, 4, 'Y'); b.kotak((c[0], y, c[1]), (T / n * .90, .68, .05), 'mesin', M); b.kotak((c[0] + math.sin(a) * .035, y, c[1] - math.cos(a) * .035), (.025, .68, .05), 'mesin', M)
        b.kotak((0, y, .46), (3.3, .34, .34), 'kuning', bevel=.05); [b.putar([(.05, y - .16), (.30, y - .16), (.33, y - .13), (.33, y + .13), (.30, y + .16), (.05, y + .16)], 'mesin_t', 18, TY((x, 0, .44))) for x in (X, -X)]; [b.putar([(.02, y - .2), (.10, y - .2), (.10, y + .2), (.02, y + .2)], 'mesin_t', 12, TY((x, 0, .16))) for x in np.linspace(-1.3, 1.3, 7)]
    b.kotak((0, 0, .62), (1.7, 1.9, .34), 'kuning', bevel=.08); b.putar([(.001, .78), (.62, .78), (.62, .98), (.001, .98)], 'mesin', 28)
    a = Rakit('atas'); a.kotak((-.35, 0, 1.12), (3.2, 2.65, .26), 'hitam', bevel=.05); a.kotak((-1.30, 0, 1.78), (1.30, 2.62, 1.12), 'kuning', bevel=.12); a.kotak((-.05, -.90, 1.62), (1.2, .82, .80), 'kuning', bevel=.08); a.kotak((-1.98, 0, 1.55), (.26, 2.55, .86), 'hitam', bevel=.12)
    a.kotak((-.02, -.90, 2.045), (.9, .6, .04), 'hitam'); [a.kotak((-1.30, s * 1.318, 1.85), (.90, .012, .50), 'hitam') for s in (1, -1)]; [a.kotak((-1.30 + i * .15, s * 1.326, 1.85), (.05, .014, .44), 'mesin_t') for i in range(-2, 3) for s in (1, -1)]; a.pipa([(-1.1, -.75, 2.30), (-1.1, -.75, 2.72), (-1.2, -.75, 2.80)], .055, 'mesin', 10); a.kotak((-1.4, .3, 2.36), (.7, .9, .06), 'kuning', bevel=.02)
    # kabin di kiri: rangka gelap dan kaca
    x0, x1, y0, y1, z0, z1 = -.62, 1.03, .36, 1.31, 1.25, 2.80
    a.kotak(((x0 + x1) / 2, (y0 + y1) / 2, z0 + .22), (x1 - x0, y1 - y0, .46), 'kuning', bevel=.05); a.kotak(((x0 + x1) / 2, (y0 + y1) / 2, z1), (x1 - x0 + .06, y1 - y0 + .06, .10), 'hitam', bevel=.03)
    for x in (x0 + .05, .28, x1 - .05): [a.kotak((x, y, (z0 + .4 + z1) / 2), (.08, .07, z1 - z0 - .4), 'hitam', bevel=.01) for y in (y0 + .04, y1 - .04)]
    for y in (y0 + .02, y1 - .02): a.kotak(((x0 + x1) / 2, y, 2.24), (x1 - x0 - .1, .015, 1.02), 'kaca')
    for x in (x0 + .02, x1 - .02): a.kotak((x, (y0 + y1) / 2, 2.24), (.015, y1 - y0 - .1, 1.02), 'kaca')
    [a.kotak((x1 - .08, y, z1 + .10), (.10, .16, .12), 'lampu_depan', bevel=.02) for y in (y0 + .16, y1 - .16)]; a.pipa([(-.6, 1.36, 1.3), (-.6, 1.36, 2.2), (.2, 1.36, 2.2)], .02, 'kuning', 6)
    for s in (1, -1): lempeng(a, [(.62, 1.15), (1.30, 1.15), (1.32, 1.62), (1.05, 1.80), (.80, 1.70)], s * .20 - .02, s * .20 + .06, 'kuning', .01)
    bm_ = Rakit('boom')   # poros di (0,0): lengan utama melengkung 4,8 m ke depan
    for s in (1, -1): lempeng(bm_, [(-.16, -.14), (.30, -.22), (2.10, .72), (4.72, -.12), (4.95, .02), (4.88, .20), (2.25, 1.36), (1.72, 1.30), (-.12, .20)], s * .17 - .012, s * .17 + .012, 'kuning', .004)
    kl = [(-.12, .20), (1.72, 1.30), (2.25, 1.36), (4.88, .20)]; bw = [(.30, -.22), (2.10, .72), (4.72, -.12)]
    for L_ in (kl, bw):
        for p, q in zip(L_[:-1], L_[1:]): d = math.hypot(q[0] - p[0], q[1] - p[1]); bm_.kotak(((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2), (d, .34, .022), 'kuning', Matrix.Rotation(-math.atan2(q[1] - p[1], q[0] - p[0]), 4, 'Y'))
    for s in (1, -1): bm_.pipa([(.72, s * .30, -.30), (1.35, s * .30, .28)], .095, 'mesin_t', 12); bm_.pipa([(1.35, s * .30, .28), (1.95, s * .30, .84)], .048, 'krom', 10); bm_.pipa([(1.95, s * .36, .84), (1.95, s * .16, .84)], .07, 'mesin', 10)
    bm_.pipa([(2.0, 0, 1.52), (3.35, 0, 1.20)], .10, 'mesin_t', 12); bm_.pipa([(3.55, 0, 1.13), (5.12, 0, .58)], .05, 'krom', 10); bm_.pipa([(.2, .20, .5), (1.8, .20, 1.38), (2.3, .20, 1.42), (4.6, .20, .36)], .022, 'karet', 6); bm_.kotak((1.25, .24, .80), (.12, .10, .14), 'lampu_depan', bevel=.02)
    st = Rakit('stik')   # poros di ujung lengan utama; menjulur 2,65 m ke bawah
    for s in (1, -1): lempeng(st, [(-.20, .55), (.12, .70), (.24, .10), (.13, -2.60), (-.10, -2.62), (-.22, .0)], s * .13 - .012, s * .13 + .012, 'kuning', .004)
    st.kotak((.19, 0, -1.2), (.022, .26, 2.75), 'kuning', Matrix.Rotation(-.045, 4, 'Y')); st.kotak((-.17, 0, -1.25), (.022, .26, 2.7), 'kuning', Matrix.Rotation(.045, 4, 'Y')); st.pipa([(.32, 0, .28), (.34, 0, -1.10)], .08, 'mesin_t', 12); st.pipa([(.34, 0, -1.10), (.38, 0, -2.05)], .042, 'krom', 10); [st.pipa([(.38, s * .16, -2.05), (.05, s * .16, -2.25)], .035, 'mesin', 8) for s in (1, -1)]; [st.pipa([(.38, s * .10, -2.05), (.34, s * .10, -2.62)], .035, 'mesin', 8) for s in (1, -1)]
    em = Rakit('ember'); W = 1.10; pr = [(.42, .02), (.46, -.35), (.34, -.72), (.02, -.95), (-.35, -.92), (-.62, -.72)]
    for p, q in zip(pr[:-1], pr[1:]): d = math.hypot(q[0] - p[0], q[1] - p[1]); em.kotak(((p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2), (d + .03, W, .035), 'mesin', Matrix.Rotation(-math.atan2(q[1] - p[1], q[0] - p[0]), 4, 'Y'))
    for s in (1, -1): lempeng(em, pr + [(-.66, -.62), (-.20, -.05)], s * W / 2 - .015, s * W / 2 + .015, 'mesin', .003); lempeng(em, [(-.16, .12), (.44, .12), (.46, -.12), (-.10, -.12)], s * .16 - .02, s * .16 + .02, 'mesin', .003)
    for i in range(5): em.kotak((-.72, (i - 2) * .245, -.66), (.24, .09, .06), 'mesin_t', Matrix.Rotation(-.62, 4, 'Y'), tirus=.6)
    O = [b.jadi(sudut=35), a.jadi(sudut=35), bm_.jadi(sudut=35), st.jadi(sudut=35), em.jadi(sudut=35)]; return O
SEMUA = dict(lok=lok, gerbong=gerbong, ekskavator=ekskavator)
if __name__ == '__main__':
    n = sys.argv[1]; bersih(); O = SEMUA[n](); print(n, {o.name: sum(len(q.vertices) - 2 for q in o.data.polygons) for o in O})
    if 'lihat' not in sys.argv: simpan(n, O)
    if n == 'ekskavator':   # susun untuk foto
        for o, p, r in zip(O[2:], ((1.05, 0, 1.45), (0, 0, 0), (0, 0, 0)), (0, 0, 0)): o.location = p
        A = .32; c, z = math.cos(A), math.sin(A); O[2].rotation_euler[1] = -A; q = (1.05 + 4.8 * c - .05 * z, 0, 1.45 + 4.8 * z + .05 * c); O[3].location = q; O[3].rotation_euler[1] = .35; O[4].location = (q[0] - 2.55 * math.sin(.35), 0, q[2] - 2.55 * math.cos(.35)); O[4].rotation_euler[1] = .2
    for a in sys.argv[2:]:
        if '.jpg' not in a: continue
        f_, q, h, *j = a.split(':'); q = math.radians(float(q)); j = float(j[0]) if j else 14.; tj = 1.6
        if 'alas' not in bpy.data.objects: bpy.ops.mesh.primitive_plane_add(size=90); bpy.context.object.name = 'alas'; m = bpy.data.materials.new('alas'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs[0].default_value = (.22, .22, .23, 1); bpy.context.object.data.materials.append(m)
        x = 1.6 if n == 'ekskavator' else 0; foto(f_, (x + j * math.cos(q), j * math.sin(q), float(h)), (x, 0, tj), 1000, 600, hdr=None if bpy.context.scene.world and bpy.context.scene.world.node_tree and any(x.type == 'TEX_ENVIRONMENT' for x in bpy.context.scene.world.node_tree.nodes) else os.path.dirname(os.path.abspath(__file__)) + '/../aset/langit_siang.hdr', fokus=50, contoh=10)
