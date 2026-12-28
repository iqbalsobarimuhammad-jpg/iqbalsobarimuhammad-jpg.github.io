"""Mobil buatan sendiri: MPV, hatchback, angkot, pikap boks. Depan = +X."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from bantu import *
def badan(nama, st, kaca, pilar, halus=2):
    """st: tiap potongan x -> 9 titik (y,z) dari bawah-tengah ke atap-tengah."""
    n = len(st); bm = bmesh.new(); mats = ['cat', 'kaca', 'plastik']; G = []
    for x, prof in st: G.append([bm.verts.new((x + (p[2] if len(p) > 2 else 0), p[0], p[1])) for p in prof])
    m = len(st[0][1]); cr = bm.edges.layers.float.new('crease_edge')
    def f(q, k):
        w = bm.faces.new(q); w.material_index = k; w.smooth = True
    for i in range(n - 1):
        for j in range(m - 1): f([G[i][j], G[i][j + 1], G[i + 1][j + 1], G[i + 1][j]], 1 if (i, j) in kaca else 2 if (i, j) in pilar or j <= 1 else 0)
    for i, b in ((0, 0), (n - 1, 1)):  # tutup depan/belakang
        q = G[i]; k = m - 1
        a, z = 0, k
        while z - a >= 3: w = [q[a], q[a + 1], q[z - 1], q[z]]; f(w if b else w[::-1], 0); a += 1; z -= 1
        if z - a == 2: w = [q[a], q[a + 1], q[z]]; f(w if b else w[::-1], 0)
    for e in bm.edges:
        ms = {w.material_index for w in e.link_faces}
        if len(ms) > 1: e[cr] = .75
    me = bpy.data.meshes.new(nama); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); [me.materials.append(mat(k)) for k in mats]
    o = bpy.data.objects.new(nama, me); bpy.context.scene.collection.objects.link(o)
    r = o.modifiers.new('cermin', 'MIRROR'); r.use_axis = (False, True, False); r.use_clip = True; r.merge_threshold = .004
    s = o.modifiers.new('halus', 'SUBSURF'); s.levels = s.render_levels = halus; return o
def potong(o, pusat, r, lebar):
    for x, z in pusat:
        bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=lebar, vertices=28, location=(x, 0, z), rotation=(math.pi / 2, 0, 0)); c = bpy.context.object; c.data.materials.append(mat('plastik'))
        b = o.modifiers.new('p', 'BOOLEAN'); b.object = c; b.operation = 'DIFFERENCE'; b.solver = 'EXACT'; b.material_mode = 'TRANSFER'; c.hide_render = True
def roda(nama, r, w, gaya=5, kap=False):
    k = Rakit(nama); T = Matrix.Rotation(-math.pi / 2, 4, 'X')
    q = r * .66
    k.putar([(q, -w * .42), (r * .93, -w * .5), (r, -w * .36), (r, w * .36), (r * .93, w * .5), (q, w * .42), (q * .95, w * .3), (q * .95, -w * .42), (q, -w * .42)], 'ban', 26, T)
    k.putar([(q, w * .43), (q * .92, w * .40), (q * .88, w * .12)], 'velg', 26, T); k.putar([(q * .9, w * .1), (.001, w * .1)], 'plastik', 20, T); k.putar([(r * .13, w * .36), (r * .11, w * .42), (.001, w * .42)], 'velg', 10, T)
    for i in range(gaya):
        for s in ((-.13, .13) if gaya <= 6 else (0,)):
            a = 2 * math.pi * i / gaya; R = Matrix.Rotation(a, 4, 'Z'); b = q * (.13 if gaya <= 6 else .09)
            vs = [(r * .08, s * r * .5 - b * .7, w * .26), (r * .08, s * r * .5 + b * .7, w * .26), (q * .93, s * r * 1.5 + b * .55, w * .34), (q * .93, s * r * 1.5 - b * .55, w * .34)]; vs += [(x, y, z - w * .16) for x, y, z in vs]
            k.mesh(vs, [(0, 1, 2, 3)[::-1], (0, 4, 5, 1)[::-1], (1, 5, 6, 2)[::-1], (3, 2, 6, 7)[::-1], (0, 3, 7, 4)[::-1]], 'velg', False, T @ R)
    return k.jadi()
def tempel(o, vs, fs, m, tebal=.012, halus=False, bagi=3):
    """panel tipis yang menempel ke lekuk badan mobil (kiri & kanan)."""
    bm = bmesh.new(); V = [bm.verts.new(v) for v in vs]; [bm.faces.new([V[i] for i in f]) for f in fs]
    if bagi: bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=bagi, use_grid_fill=True)
    me = bpy.data.meshes.new('t'); bm.to_mesh(me); bm.free(); me.materials.append(mat(m)); t = bpy.data.objects.new('t', me); bpy.context.scene.collection.objects.link(t)
    s = t.modifiers.new('s', 'SHRINKWRAP'); s.target = o; s.wrap_method = 'NEAREST_SURFACEPOINT'; s.wrap_mode = 'ABOVE_SURFACE'; s.offset = tebal
    k = t.modifiers.new('c', 'MIRROR'); k.use_axis = (False, True, False)
    for p in me.polygons: p.use_smooth = True
    return t
def quad(x0, z0, x1, z1, y): return [(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)], [(0, 1, 2, 3)]
def garis(pts, l=.012):
    """garis celah pintu: deret titik (x,z) di sisi."""
    vs = []; fs = []
    for i, (x, z) in enumerate(pts):
        a = pts[max(i - 1, 0)]; b = pts[min(i + 1, len(pts) - 1)]; dx, dz = b[0] - a[0], b[1] - a[1]; h = math.hypot(dx, dz) or 1; nx, nz = -dz / h * l / 2, dx / h * l / 2
        vs += [(x - nx, 1.2, z - nz), (x + nx, 1.2, z + nz)]
        if i: k = 2 * i; fs.append((k - 2, k - 1, k + 1, k))
    return vs, fs
def buat(j):
    bersih(); k = Rakit(j['nama']); st = j['st']; o = badan('badan', st, j['kaca'], j['pilar']); bpy.context.view_layer.update()
    T = []
    polos = o.copy(); polos.data = o.data; bpy.context.scene.collection.objects.link(polos); polos.modifiers['halus'].levels = 3
    for vs, fs, m, *r in j['tempel']: T.append(tempel(polos, vs, fs, m, *(r or [.008])))
    potong(o, j['as'], j['r'] * 1.13, 3); bpy.context.view_layer.update()
    k.ambil(o); [k.ambil(t) for t in T]; bpy.data.objects.remove(polos); [bpy.data.objects.remove(c) for c in list(bpy.data.objects) if c.hide_render]
    for c, u, m, *b in j['kotak']:
        for s in ((1, -1) if c[1] else (1,)): k.kotak((c[0], c[1] * s, c[2]), u, m, bevel=b[0] if b else 0)
    if 'tambah' in j: j['tambah'](k)
    b = k.jadi(sudut=35); obs = [b]
    rd = roda('roda', j['r'], j['w'], j.get('gaya', 5))
    for i, (x, z) in enumerate(j['as']):
        for s in (1, -1):
            q = rd.copy(); q.name = f"roda_{'db'[i]}{'ka' if s < 0 else 'ki'}"; bpy.context.scene.collection.objects.link(q); q.location = (x, s * j['t'], z)
            if s < 0: q.rotation_euler = (0, 0, math.pi)
            obs.append(q)
    bpy.data.objects.remove(rd); return obs
# --- bentuk ---
def pot(bw, sill, wb, belt, top, wt, lantai=.24, tengah=.04, gelas=None):
    """9 titik: lantai tengah, lantai tepi, ambang, tengah pintu, garis bahu, kaca bawah, kaca atas, tepi atap, atap tengah"""
    g0 = belt + .035; g1 = top - .07 if gelas is None else gelas
    return [(0, lantai), (bw - .09, lantai), (bw, sill), (wb, (sill + belt) / 2 + .03), (wb - .02, belt), (wb - .055, g0), (wt + .035, g1), (wt - .06, top - .012), (0, top + tengah)]
def kap(bw, sill, wb, belt, top, wt, lantai=.24, t=.03):
    """potongan kap mesin / hidung: tanpa kaca, atas melengkung"""
    return [(0, lantai), (bw - .09, lantai), (bw, sill), (wb, (sill + belt) / 2 + .02), (wb - .03, belt), (wb - .09, belt + (top - belt) * .55), (wt * .82, top - .008), (wt * .5, top + t * .6), (0, top + t)]
def mpv():
    st = [(-2.18, kap(.70, .46, .74, .80, 1.02, .66, .34)), (-2.10, pot(.77, .42, .82, .98, 1.55, .58, .26, .02)), (-1.92, pot(.80, .40, .845, .98, 1.665, .60)), (-1.25, pot(.80, .38, .85, .97, 1.71, .61)), (-1.17, pot(.80, .38, .85, .97, 1.712, .61)),
          (-.32, pot(.80, .38, .85, .95, 1.715, .615)), (-.22, pot(.80, .38, .85, .95, 1.712, .615)), (.42, pot(.80, .38, .85, .935, 1.665, .60)), (1.20, pot(.80, .39, .845, .925, .99, .74, gelas=.975)), (1.32, kap(.80, .40, .845, .90, .985, .74)),
          (1.78, kap(.78, .42, .83, .82, .90, .72, .26)), (2.06, kap(.70, .44, .76, .72, .79, .62, .28)), (2.17, kap(.58, .46, .62, .64, .70, .50, .32))]
    n = len(st); g = {(i, 5) for i in (1, 2, 4, 6, 7)} | {(7, 6), (7, 7), (0, 6), (0, 7)} | {(8, 5)} ; p = {(3, 5), (5, 5)}
    b = lambda z0, z1, x, y0, y1: ([(x, y0, z0), (x, y1, z0), (x, y1, z1), (x, y0, z1)], [(0, 1, 2, 3)])
    lampu = ([(2.30, .36, .66), (2.30, .60, .66), (1.86, .95, .74), (1.80, .95, .83), (2.02, .72, .83), (2.24, .40, .755)], [(0, 1, 4, 5), (1, 2, 3, 4)])
    ekor = ([(-2.30, .50, .80), (-2.12, .86, .80), (-1.92, .95, .84), (-2.28, .52, 1.00), (-2.10, .86, 1.03), (-1.92, .95, 1.03)], [(0, 1, 4, 3), (1, 2, 5, 4)])
    t = [(*lampu, 'lampu_depan', .012), (*ekor, 'lampu_belakang', .022), (*b(.60, .745, 2.4, -.0, .33), 'plastik', .008), (*b(.36, .50, 2.4, 0, .5), 'plastik', .006), (*b(.735, .755, 2.4, 0, .36), 'krom', .016), (*b(.50, .60, 2.4, 0, .23), 'pelat', .02), (*b(.62, .73, -2.5, 0, .23), 'pelat', .02), (*b(.86, .885, -2.5, 0, .5), 'krom', .014),
         (*garis([(1.12, .93), (1.06, .62), (.98, .36)]), 'plastik', .004), (*garis([(-.27, .96), (-.27, .36)]), 'plastik', .004), (*garis([(-1.21, .97), (-1.24, .8), (-1.02, .56), (-.92, .37)]), 'plastik', .004), (*garis([(.98, .36), (-.92, .36)]), 'plastik', .004),
         (*garis([(-1.9, 1.0), (1.05, .965)], .016), 'krom', .006), (*quad(.06, .80, .24, .825, 1.2), 'krom', .03), (*quad(-1.02, .81, -.84, .835, 1.2), 'krom', .03)]
    return dict(nama='mpv', st=st, kaca=g, pilar=p, tempel=t, **{'as': [(1.33, .315), (-1.33, .315)]}, r=.315, w=.205, t=.74, kotak=[((.93, .955, 1.0), (.13, .2, .13), 'cat', .035), ((-2.03, 0, 1.635), (.24, 1.0, .03), 'cat', .012), ((-2.215, 0, .45), (.1, 1.0, .08), 'plastik', .02)])
def hatch():
    st = [(-1.80, kap(.66, .46, .70, .78, .98, .60, .34)), (-1.72, pot(.74, .42, .79, .96, 1.36, .50, .26, .02)), (-1.45, pot(.77, .40, .825, .96, 1.47, .55)), (-1.02, pot(.77, .38, .83, .94, 1.51, .57)), (-.94, pot(.77, .38, .83, .94, 1.513, .57)),
          (-.22, pot(.77, .38, .83, .92, 1.515, .575)), (-.13, pot(.77, .38, .83, .92, 1.51, .575)), (.36, pot(.77, .38, .83, .905, 1.465, .56)), (1.06, pot(.77, .39, .825, .895, .95, .72, gelas=.94)), (1.16, kap(.77, .40, .825, .87, .945, .72)),
          (1.52, kap(.75, .42, .81, .79, .87, .70, .26)), (1.76, kap(.66, .44, .72, .70, .77, .58, .28)), (1.86, kap(.54, .46, .58, .62, .68, .46, .32))]
    m = mpv(); d = lambda x: x - .30 if x > 0 else x + .38
    t = []
    for q in m['tempel']:
        vs = [((v[0] - .30 if v[0] > 1.5 else v[0] + .38 if v[0] < -1.5 else v[0] * .82), v[1] * .95, v[2] - .02) for v in q[0]]; t.append((vs, *q[1:]))
    return dict(nama='hatch', st=st, kaca=m['kaca'], pilar=m['pilar'], tempel=t, **{'as': [(1.15, .30), (-1.17, .30)]}, r=.30, w=.19, t=.72, gaya=8, kotak=[((.80, .925, .97), (.13, .19, .12), 'cat', .035), ((-1.66, 0, 1.435), (.22, .9, .03), 'cat', .012)])
def angkot():
    st = [(-2.0, kap(.70, .44, .735, .90, 1.10, .68, .34)), (-1.90, pot(.73, .42, .765, .98, 1.80, .60, .28)), (-1.10, pot(.74, .40, .775, .97, 1.86, .62)), (-1.03, pot(.74, .40, .775, .97, 1.862, .62)), (-.20, pot(.74, .40, .775, .96, 1.865, .62)), (-.12, pot(.74, .40, .775, .96, 1.865, .62)),
          (.62, pot(.74, .40, .775, .95, 1.845, .61)), (.70, pot(.74, .40, .775, .95, 1.84, .61)), (.98, pot(.74, .40, .775, .94, 1.77, .59)), (1.50, pot(.74, .40, .77, .93, 1.02, .68, gelas=1.0)), (1.60, kap(.73, .42, .765, .84, .97, .66, .28)), (1.80, kap(.70, .44, .735, .72, .82, .62, .30)), (1.88, kap(.60, .46, .64, .62, .70, .52, .34))]
    g = {(i, 5) for i in (1, 3, 5, 7, 8, 9)} | {(8, 6), (8, 7), (0, 6), (0, 7)}; p = {(2, 5), (4, 5), (6, 5)}
    b = lambda z0, z1, x, y0, y1: ([(x, y0, z0), (x, y1, z0), (x, y1, z1), (x, y0, z1)], [(0, 1, 2, 3)])
    t = [([(2.0, .38, .66), (1.9, .74, .66), (1.75, .84, .80), (1.9, .42, .82)], [(0, 1, 2, 3)], 'lampu_depan', .014), ([(-2.2, .56, .66), (-2.05, .9, .66), (-2.05, .9, .94), (-2.2, .56, .94)], [(0, 1, 2, 3)], 'lampu_belakang', .014), (*b(.66, .78, 2.2, 0, .34), 'plastik', .01), (*b(.46, .56, 2.2, 0, .23), 'pelat', .02), (*b(.56, .67, -2.3, 0, .23), 'pelat', .02),
         (*garis([(1.35, .92), (1.18, .60), (1.12, .38)]), 'plastik', .004), (*garis([(.66, .95), (.66, .38)]), 'plastik', .004), (*garis([(-.16, .96), (-.16, .38)]), 'plastik', .004), (*garis([(-1.06, .97), (-1.06, .38)]), 'plastik', .004), (*garis([(-1.8, .72), (.62, .72)], .02), 'plastik', .006), (*quad(.72, .80, .88, .825, 1.2), 'plastik', .03), (*quad(-1.85, .60, 1.05, .67, 1.2), 'cat2', .005)]
    return dict(nama='angkot', st=st, kaca=g, pilar=p, tempel=t, **{'as': [(1.12, .29), (-1.12, .29)]}, r=.29, w=.17, t=.67, gaya=10, kotak=[((1.18, .90, 1.02), (.1, .16, .17), 'plastik', .03), ((1.86, 0, .40), (.12, 1.36, .12), 'plastik', .03), ((-2.0, 0, .42), (.1, 1.36, .12), 'plastik', .03), ((.35, 0, 1.915), (.26, .60, .12), 'cat2', .03)])
def truk():
    st = [(.55, pot(.84, .62, .87, 1.20, 1.90, .72, .55, .02)), (.62, pot(.85, .60, .88, 1.20, 1.98, .74, .52)), (.95, pot(.85, .60, .88, 1.19, 2.02, .75, .52)), (1.02, pot(.85, .60, .88, 1.19, 2.02, .75, .52)), (1.55, pot(.85, .60, .88, 1.18, 1.96, .73, .52)), (1.98, pot(.85, .58, .88, 1.16, 1.25, .80, .50, gelas=1.23)), (2.05, kap(.85, .56, .875, 1.05, 1.18, .80, .48)), (2.13, kap(.82, .54, .85, .86, .98, .78, .48))]
    g = {(4, 6), (4, 7), (4, 5), (3, 5), (1, 5)}; p = {(2, 5)}
    b = lambda z0, z1, x, y0, y1: ([(x, y0, z0), (x, y1, z0), (x, y1, z1), (x, y0, z1)], [(0, 1, 2, 3)])
    t = [(*b(.70, .86, 2.4, .42, .80), 'lampu_depan', .016), (*b(.88, 1.02, 2.4, 0, .62), 'plastik', .012), (*b(.52, .63, 2.4, 0, .23), 'pelat', .03), (*garis([(1.78, 1.17), (1.60, .80), (1.52, .56)]), 'plastik', .004), (*garis([(.98, 1.19), (.98, .56)]), 'plastik', .004), (*quad(1.04, 1.0, 1.2, 1.03, 1.2), 'plastik', .03)]
    def boks(k):
        k.kotak((-1.05, 0, 1.72), (3.1, 1.86, 1.95), 'boks', bevel=.03); k.kotak((-1.0, 0, .62), (3.3, .7, .16), 'plastik')
        for x in (-2.58, .49):
            for y in (-.9, .9): k.kotak((x, y, 1.72), (.07, .07, 1.97), 'krom')
        for z in (.76, 2.68):
            for y in (-.92, .92): k.kotak((-1.05, y, z), (3.12, .05, .07), 'krom')
        k.kotak((-2.62, 0, 1.72), (.02, .02, 1.85), 'plastik'); k.kotak((-2.66, 0, .50), (.1, 1.7, .1), 'plastik')
        for y in (-.72, .72): k.kotak((-2.70, y, .62), (.04, .26, .11), 'lampu_belakang')
        k.kotak((-2.69, 0, .62), (.02, .44, .13), 'pelat')
        for y in (-.93, .93): k.kotak((-.2, y, .52), (1.5, .03, .22), 'plastik')
    return dict(nama='truk', st=st, kaca=g, pilar=p, tempel=t, **{'as': [(1.42, .38), (-1.45, .38)]}, r=.38, w=.24, t=.74, gaya=8, tambah=boks, kotak=[((1.86, 1.0, 1.42), (.06, .16, .34), 'plastik', .025), ((2.16, 0, .50), (.1, 1.66, .2), 'plastik', .03)])
WARNA['boks'] = ((.75, .76, .77), .2, .45, 0)
SEMUA = dict(mpv=mpv, hatch=hatch, angkot=angkot, truk=truk)
if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    n = a[0]; obs = buat(SEMUA[n]())
    if 'ao' in a: ao(obs[:1])
    simpan(n, obs)
    if len(a) > 1 and a[-1].endswith('.jpg'):
        bpy.ops.mesh.primitive_plane_add(size=60); H = __import__('os').path.dirname(__import__('os').path.abspath(__file__)) + '/../aset/langit_siang.hdr'
        foto(a[-1].replace('.jpg', '1.jpg'), (5.2, 3.6, 1.9), (0, 0, .75), hdr=H); foto(a[-1].replace('.jpg', '2.jpg'), (-5.2, 3.4, 2.2), (0, 0, .75), hdr=H)
