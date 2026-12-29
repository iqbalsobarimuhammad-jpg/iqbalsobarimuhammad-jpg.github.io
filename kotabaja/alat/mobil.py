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
    bersih(); k = Rakit(j['nama'])
    if 'st' in j:
        o = badan('badan', j['st'], j['kaca'], j['pilar']); bpy.context.view_layer.update(); T = []
        polos = o.copy(); polos.data = o.data; bpy.context.scene.collection.objects.link(polos); polos.modifiers['halus'].levels = 3
        for vs, fs, m, *r in j['tempel']: T.append(tempel(polos, vs, fs, m, *(r or [.008])))
        for a in j['as']:
            if j.get('lubang', True): potong(o, [a[:2]], (a[2] if len(a) > 2 else j['r']) * 1.13, 3)
        bpy.context.view_layer.update(); k.ambil(o); [k.ambil(t) for t in T]; bpy.data.objects.remove(polos); [bpy.data.objects.remove(c) for c in list(bpy.data.objects) if c.hide_render]
    for c, u, m, *b in j['kotak']:
        for s in ((1, -1) if c[1] else (1,)): k.kotak((c[0], c[1] * s, c[2]), u, m, bevel=b[0] if b else 0)
    if 'tambah' in j: j['tambah'](k)
    b = k.jadi(sudut=35); obs = [b]
    for i, a in enumerate(j['as']):   # (x, z[, jari-jari, lebar, jarak tengah])
        r, w, t = a[2:] if len(a) > 2 else (j['r'], j['w'], j['t']); rd = roda('roda', r, w, j.get('gaya', 5))
        for s in (1, -1):
            q = rd.copy(); q.name = f"roda_{'dbc'[i]}{'ka' if s < 0 else 'ki'}"; bpy.context.scene.collection.objects.link(q); q.location = (a[0], s * t, a[1])
            if s < 0: q.data = q.data.copy(); q.data.transform(Matrix.Rotation(math.pi, 4, 'Z'))
            obs.append(q)
        bpy.data.objects.remove(rd)
    return obs
# --- bisa dimasuki: pintu kanan terpisah, kaca tembus, isi kabin ---
import gerak as GR   # letak kursi, setir, dan pedal harus sama dengan gerakan orangnya
def _pilih(b, nama, ya, dalam=None):
    bm = bmesh.new(); bm.from_mesh(b.data); d = b.get('_pintu')
    if d:
        x0, x1, z0, z1 = d
        for co, no in (((x0, 0, 0), (1, 0, 0)), ((x1, 0, 0), (1, 0, 0)), ((0, 0, z0), (0, 0, 1)), ((0, 0, z1), (0, 0, 1))):
            f = [q for q in bm.faces if max(v.co.y for v in q.verts) < -.25 and x0 - .6 < q.calc_center_median().x < x1 + .6]; g = f + list({e for q in f for e in q.edges}) + list({v for q in f for v in q.verts}); bmesh.ops.bisect_plane(bm, geom=g, plane_co=co, plane_no=no, dist=.0005)
    def kelas(f):
        c = f.calc_center_median(); p = d and x0 < c.x < x1 and z0 < c.z < z1 and c.y < -.42; return bool(p), b.data.materials[f.material_index].name == 'kaca'
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if kelas(f) != ya], context='FACES')
    if dalam:   # lapisan dalam pintu
        q = [f for f in bm.faces if f.calc_center_median().z < dalam]; n = bmesh.ops.duplicate(bm, geom=q + list({e for f in q for e in f.edges}) + list({v for f in q for v in f.verts})); fs = [f for f in n['geom'] if isinstance(f, bmesh.types.BMFace)]; bmesh.ops.reverse_faces(bm, faces=fs); m = b.data.materials.find('plastik')
        for v in [v for v in n['geom'] if isinstance(v, bmesh.types.BMVert)]: v.co.y = max(v.co.y + .05, d[4] if len(d) > 4 else -9)
        for f in fs: f.material_index = m
    me = bpy.data.meshes.new(nama); bm.to_mesh(me); bm.free(); [me.materials.append(m) for m in b.data.materials]; o = bpy.data.objects.new(nama, me); bpy.context.scene.collection.objects.link(o)
    if not len(me.polygons): bpy.data.objects.remove(o); return None
    return o
def kursi(k, x, y, h, rebah, lebar=.48, m='jok', kepala=True):
    k.kotak((x + .03, y, h - .165), (.52, lebar, .15), m, Matrix.Rotation(-.10, 4, 'Y'), bevel=.045); R = Matrix.Rotation(rebah - .04, 4, 'Y'); p = Vector((x - .155, y, h - .10)); q = lambda z: p + R @ Vector((-.055, 0, z)); k.kotak(q(.30), (.13, lebar, .60), m, R, bevel=.045)
    if kepala:
        for y1 in ((y,) if lebar < .7 else (y - lebar * .3, y + lebar * .3)): c = q(.70); k.kotak((c.x, y1, c.z), (.10, .26, .17), m, R, bevel=.04)
def setir_(r):
    k = Rakit('setir'); n = 8; k.putar([(r + .015 * math.cos(2 * math.pi * i / n), .015 * math.sin(2 * math.pi * i / n)) for i in range(n + 1)], 'plastik', 26)
    k.putar([(.001, .012), (.050, .008), (.062, -.02), (.04, -.05)], 'plastik', 14)
    for a in (0, math.pi, -math.pi / 2): k.kotak((0, 0, -.012), (r * .86, .030, .014), 'mesin', Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation((r * .5, 0, 0)))
    return k.jadi(sudut=40)
def masuk(j, b):
    """pecah badan jadi: badan (tanpa kaca & pintu, plus isi kabin), kaca, pintu, pintu_kaca, setir"""
    K = j['kabin']; m = GR.KABIN[K['pose']]; dz = K.get('dz', 0); h = m['h'] + dz; kx, lat = K['x'], K['y']; fl = m['lantai'] + dz; lb = K['lebar']; x0, x1 = K['ruang']; d = K.get('pintu'); obs = []
    if d: b['_pintu'] = list(d)
    s = _pilih(b, 'badan', (False, False)); k = Rakit('isi'); y = -lat
    k.kotak(((x0 + x1) / 2, 0, fl - .02), (x1 - x0, 2 * lb, .03), 'plastik'); kursi(k, kx, y, h, m['rebah'])
    if K.get('sebelah', True): kursi(k, kx, lat, h, m['rebah'])
    for q in K.get('baris', []): kursi(k, q, 0, h + .02, -.22, 2 * lb - .16)
    zs = m['setir'][0] + dz; xs = kx + m['setir'][1]; q = m['tegak']; ax = Vector((-math.cos(q), 0, math.sin(q))); S = Vector((xs, y, zs)); dx = K.get('dasbor', xs + .30)
    k.pipa([S - ax * .03, S - ax * .34], .030, 'plastik', 8); dt = K.get('dasbor_z', zs - .04)
    if dx: k.kotak((dx, 0, dt - .13), (.34, 2 * lb - .02, .26), 'plastik', Matrix.Rotation(.12, 4, 'Y'), bevel=.05); k.kotak((dx - .10, y, dt + .03), (.16, .34, .08), 'plastik', Matrix.Rotation(.25, 4, 'Y'), bevel=.03); k.kotak((dx - .175, 0, dt - .08), (.02, .24, .13), 'kaca', Matrix.Rotation(.12, 4, 'Y')); k.kotak((dx - .22, 0, (fl + dt) / 2 - .16), (.42, .20, (dt - fl) * .55), 'plastik', bevel=.03)
    for p, w in ((.10, .07), (-.10, .06)): k.kotak((kx + m['kaki'][2] + .13, y + p, m['kaki'][1] + dz + .02), (.03, w, .11), 'mesin', Matrix.Rotation(-.6, 4, 'Y'))
    if K.get('dinding'): k.kotak((x0 + .02, 0, (fl + K['dinding']) / 2), (.03, 2 * lb, K['dinding'] - fl), 'plastik')
    i = k.jadi(sudut=35)
    if b.data.color_attributes: a = i.data.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER'); [setattr(e, 'color', (.85, .85, .85, 1)) for e in a.data]; i.data.color_attributes.active_color = a
    if s: bpy.ops.object.select_all(action='DESELECT'); i.select_set(True); s.select_set(True); bpy.context.view_layer.objects.active = s; bpy.ops.object.join()
    else: s = i; s.name = 'badan'
    obs.append(s); obs.append(_pilih(b, 'kaca', (False, True)))
    if d: obs.append(_pilih(b, 'pintu', (True, False), K.get('dalam', d[2] + .55))); obs.append(_pilih(b, 'pintu_kaca', (True, True)))
    for o in obs[2:]:
        if o: o.data.transform(Matrix.Translation((-d[1], lb + .06, 0)))   # engsel depan di titik nol
    obs.append(setir_(m['r'])); return [o for o in obs if o], dict(pose=K['pose'], dz=dz, kursi=[kx, lat], setir=[xs, zs, lat, q], engsel=[d[1], lb + .06] if d else None)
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
    return dict(nama='mpv', st=st, kaca=g, pilar=p, tempel=t, **{'as': [(1.33, .315), (-1.33, .315)]}, r=.315, w=.205, t=.74, kabin=dict(pose='mobil', x=-.06, y=.36, lebar=.76, ruang=(-1.95, 1.0), pintu=(-.27, .985, .385, 1.625), dalam=.93, baris=[-.98, -1.68], dasbor_z=.90), ukuran=(2.2, .87, 1.72), kotak=[((.93, .955, 1.0), (.13, .2, .13), 'cat', .035), ((-2.03, 0, 1.635), (.24, 1.0, .03), 'cat', .012), ((-2.215, 0, .45), (.1, 1.0, .08), 'plastik', .02)])
def hatch():
    st = [(-1.80, kap(.66, .46, .70, .78, .98, .60, .34)), (-1.72, pot(.74, .42, .79, .96, 1.36, .50, .26, .02)), (-1.45, pot(.77, .40, .825, .96, 1.47, .55)), (-1.02, pot(.77, .38, .83, .94, 1.51, .57)), (-.94, pot(.77, .38, .83, .94, 1.513, .57)),
          (-.22, pot(.77, .38, .83, .92, 1.515, .575)), (-.13, pot(.77, .38, .83, .92, 1.51, .575)), (.36, pot(.77, .38, .83, .905, 1.465, .56)), (1.06, pot(.77, .39, .825, .895, .95, .72, gelas=.94)), (1.16, kap(.77, .40, .825, .87, .945, .72)),
          (1.52, kap(.75, .42, .81, .79, .87, .70, .26)), (1.76, kap(.66, .44, .72, .70, .77, .58, .28)), (1.86, kap(.54, .46, .58, .62, .68, .46, .32))]
    m = mpv(); d = lambda x: x - .30 if x > 0 else x + .38
    t = []
    for q in m['tempel']:
        vs = [((v[0] - .30 if v[0] > 1.5 else v[0] + .38 if v[0] < -1.5 else v[0] * .82), v[1] * .95, v[2] - .02) for v in q[0]]; t.append((vs, *q[1:]))
    return dict(nama='hatch', st=st, kaca=m['kaca'], pilar=m['pilar'], tempel=t, **{'as': [(1.15, .30), (-1.17, .30)]}, r=.30, w=.19, t=.72, gaya=8, kabin=dict(pose='mobil', x=-.12, y=.34, lebar=.74, ruang=(-1.55, .85), pintu=(-.22, .86, .385, 1.43), dalam=.90, baris=[-.92], dasbor_z=.87), ukuran=(1.86, .85, 1.52), kotak=[((.80, .925, .97), (.13, .19, .12), 'cat', .035), ((-1.66, 0, 1.435), (.22, .9, .03), 'cat', .012)])
def angkot():
    st = [(-2.0, kap(.70, .44, .735, .90, 1.10, .68, .34)), (-1.90, pot(.73, .42, .765, .98, 1.80, .60, .28)), (-1.10, pot(.74, .40, .775, .97, 1.86, .62)), (-1.03, pot(.74, .40, .775, .97, 1.862, .62)), (-.20, pot(.74, .40, .775, .96, 1.865, .62)), (-.12, pot(.74, .40, .775, .96, 1.865, .62)),
          (.62, pot(.74, .40, .775, .95, 1.845, .61)), (.70, pot(.74, .40, .775, .95, 1.84, .61)), (.98, pot(.74, .40, .775, .94, 1.77, .59)), (1.50, pot(.74, .40, .77, .93, 1.02, .68, gelas=1.0)), (1.60, kap(.73, .42, .765, .84, .97, .66, .28)), (1.80, kap(.70, .44, .735, .72, .82, .62, .30)), (1.88, kap(.60, .46, .64, .62, .70, .52, .34))]
    g = {(i, 5) for i in (1, 3, 5, 7, 8, 9)} | {(8, 6), (8, 7), (0, 6), (0, 7)}; p = {(2, 5), (4, 5), (6, 5)}
    b = lambda z0, z1, x, y0, y1: ([(x, y0, z0), (x, y1, z0), (x, y1, z1), (x, y0, z1)], [(0, 1, 2, 3)])
    t = [([(2.0, .38, .66), (1.9, .74, .66), (1.75, .84, .80), (1.9, .42, .82)], [(0, 1, 2, 3)], 'lampu_depan', .014), ([(-2.2, .56, .66), (-2.05, .9, .66), (-2.05, .9, .94), (-2.2, .56, .94)], [(0, 1, 2, 3)], 'lampu_belakang', .014), (*b(.66, .78, 2.2, 0, .34), 'plastik', .01), (*b(.46, .56, 2.2, 0, .23), 'pelat', .02), (*b(.56, .67, -2.3, 0, .23), 'pelat', .02),
         (*garis([(1.35, .92), (1.18, .60), (1.12, .38)]), 'plastik', .004), (*garis([(.66, .95), (.66, .38)]), 'plastik', .004), (*garis([(-.16, .96), (-.16, .38)]), 'plastik', .004), (*garis([(-1.06, .97), (-1.06, .38)]), 'plastik', .004), (*garis([(-1.8, .72), (.62, .72)], .02), 'plastik', .006), (*quad(.72, .80, .88, .825, 1.2), 'plastik', .03), (*quad(-1.85, .60, 1.05, .67, 1.2), 'cat2', .005)]
    return dict(nama='angkot', st=st, kaca=g, pilar=p, tempel=t, **{'as': [(1.12, .29), (-1.12, .29)]}, r=.29, w=.17, t=.67, gaya=10, kabin=dict(pose='mobil', x=.56, y=.285, lebar=.70, ruang=(-1.85, 1.5), pintu=(.66, 1.36, .39, 1.77), dalam=.92, baris=[], dasbor_z=.90), ukuran=(1.95, .80, 1.90), kotak=[((1.18, .90, 1.02), (.1, .16, .17), 'plastik', .03), ((1.86, 0, .40), (.12, 1.36, .12), 'plastik', .03), ((-2.0, 0, .42), (.1, 1.36, .12), 'plastik', .03), ((.35, 0, 1.915), (.26, .60, .12), 'cat2', .03)])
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
    return dict(nama='truk', st=st, kaca=g, pilar=p, tempel=t, **{'as': [(1.42, .38), (-1.45, .38)]}, r=.38, w=.24, t=.74, gaya=8, tambah=boks, kabin=dict(pose='tinggi', x=1.05, y=.39, lebar=.80, ruang=(.60, 1.98), pintu=(.98, 1.78, .60, 1.88), dalam=1.17, dinding=1.85, dasbor=1.80, dasbor_z=1.15), ukuran=(2.7, .95, 2.72), kotak=[((1.86, 1.0, 1.42), (.06, .16, .34), 'plastik', .025), ((2.16, 0, .50), (.1, 1.66, .2), 'plastik', .03)])
def muka(z0, z1, x, y0, y1): return [(x, y0, z0), (x, y1, z0), (x, y1, z1), (x, y0, z1)], [(0, 1, 2, 3)]
def sedan(taksi=False):
    st = [(-2.24, kap(.64, .46, .70, .78, .90, .60, .34)), (-2.12, kap(.78, .42, .82, .90, .985, .72, .28)), (-1.66, pot(.80, .40, .85, .945, 1.02, .72, gelas=1.005)), (-1.00, pot(.80, .38, .86, .94, 1.415, .57)), (-.62, pot(.80, .38, .86, .93, 1.455, .58)), (-.26, pot(.80, .38, .86, .925, 1.462, .585)), (-.17, pot(.80, .38, .86, .925, 1.46, .585)), (.36, pot(.80, .38, .86, .91, 1.415, .57)), (1.16, pot(.80, .39, .855, .89, .955, .74, gelas=.94)),
          (1.28, kap(.80, .40, .85, .87, .945, .74)), (1.78, kap(.78, .42, .83, .78, .86, .72, .26)), (2.10, kap(.70, .44, .77, .68, .75, .62, .28)), (2.22, kap(.58, .46, .62, .60, .66, .50, .32))]
    g = {(i, 5) for i in (2, 3, 4, 6, 7)} | {(2, 6), (2, 7), (7, 6), (7, 7)}
    t = [([(2.32, .40, .62), (2.32, .62, .62), (1.88, .95, .70), (1.82, .95, .78), (2.04, .74, .78), (2.27, .44, .705)], [(0, 1, 4, 5), (1, 2, 3, 4)], 'lampu_depan', .012), ([(-2.34, .42, .74), (-2.2, .82, .74), (-2.0, .95, .78), (-2.3, .44, .90), (-2.16, .82, .92), (-2.0, .95, .92)], [(0, 1, 4, 3), (1, 2, 5, 4)], 'lampu_belakang', .02), (*muka(.56, .70, 2.45, 0, .36), 'plastik', .008), (*muka(.34, .47, 2.45, 0, .52), 'plastik', .006), (*muka(.695, .712, 2.45, 0, .38), 'krom', .014), (*muka(.47, .57, 2.45, 0, .23), 'pelat', .02), (*muka(.60, .71, -2.5, 0, .23), 'pelat', .02), (*muka(.82, .845, -2.5, 0, .40), 'krom', .012),
         (*garis([(1.08, .90), (1.02, .62), (.96, .37)]), 'plastik', .004), (*garis([(-.215, .93), (-.215, .37)]), 'plastik', .004), (*garis([(-1.12, .95), (-1.16, .8), (-.96, .56), (-.88, .37)]), 'plastik', .004), (*garis([(.96, .37), (-.88, .37)]), 'plastik', .004), (*garis([(-1.62, .965), (1.05, .925)], .016), 'krom', .006), (*quad(.10, .78, .28, .803, 1.2), 'krom', .03), (*quad(-.86, .79, -.68, .813, 1.2), 'krom', .03)]
    K = [((.90, .945, .96), (.13, .19, .12), 'cat', .035), ((-2.20, 0, .42), (.10, .9, .08), 'plastik', .02)]
    if taksi: t += [(*quad(-1.0, .56, .94, .70, 1.2), 'strip', .005)]; K += [((-.30, 0, 1.535), (.17, .46, .13), 'lampu_hangat', .03), ((-.30, 0, 1.475), (.22, .52, .03), 'plastik', .01)]
    return dict(nama='taksi' if taksi else 'sedan', st=st, kaca=g, pilar={(5, 5)}, tempel=t, **{'as': [(1.36, .315), (-1.34, .315)]}, r=.315, w=.21, t=.745, gaya=5 if not taksi else 10, kabin=dict(pose='mobil', x=-.10, y=.37, lebar=.77, ruang=(-1.45, 1.0), pintu=(-.215, .95, .385, 1.385), dalam=.89, baris=[-.98], dasbor_z=.87, dz=-.05), ukuran=(2.25, .88, 1.48), kotak=K)
def balap():
    st = [(-2.20, kap(.72, .40, .80, .76, .90, .66, .30)), (-2.08, kap(.86, .34, .93, .84, .955, .78, .22)), (-1.50, pot(.88, .30, .965, .85, .985, .76, .18, gelas=.965)), (-.62, pot(.88, .28, .955, .80, 1.165, .55, .16)), (-.42, pot(.88, .28, .945, .79, 1.185, .555, .16)), (-.34, pot(.88, .28, .94, .785, 1.188, .555, .16)), (.10, pot(.88, .28, .935, .77, 1.165, .55, .16)), (1.02, pot(.88, .28, .945, .75, .815, .76, .16, gelas=.80)),
          (1.16, kap(.88, .28, .95, .745, .80, .76, .16)), (1.72, kap(.87, .30, .945, .66, .70, .74, .18)), (2.08, kap(.80, .30, .87, .52, .57, .62, .2)), (2.24, kap(.62, .30, .68, .42, .47, .46, .24))]
    g = {(i, 5) for i in (3, 5, 6)} | {(2, 6), (2, 7), (6, 6), (6, 7)}
    t = [([(2.25, .46, .50), (2.12, .74, .53), (1.80, .92, .60), (1.72, .92, .645), (1.98, .74, .60), (2.12, .48, .555)], [(0, 1, 4, 5), (1, 2, 3, 4)], 'lampu_depan', .012), ([(-2.4, .20, .80), (-2.3, .80, .80), (-2.05, .98, .78), (-2.05, .98, .84), (-2.3, .80, .86), (-2.4, .20, .86)], [(0, 1, 4, 5), (1, 2, 3, 4)], 'lampu_belakang', .018), (*muka(.26, .40, 2.45, 0, .60), 'plastik', .008), (*muka(.36, .56, -2.5, 0, .62), 'plastik', .008), (*muka(.60, .71, -2.5, 0, .23), 'pelat', .02), (*muka(.40, .50, 2.45, 0, .22), 'pelat', .02),
         (*garis([(.96, .76), (.92, .5), (.84, .30)]), 'plastik', .004), (*garis([(-.38, .80), (-.44, .55), (-.36, .30)]), 'plastik', .004), ([(-.52, .99, .72), (-.95, .99, .76), (-1.02, .99, .56), (-.62, .99, .50)], [(0, 1, 2, 3)], 'plastik', .006), (*quad(-.30, .66, -.12, .68, 1.2), 'plastik', .02), ([(1.05, 0, 1.0), (1.05, .16, 1.0), (2.2, .10, 1.0), (2.2, 0, 1.0)], [(0, 1, 2, 3)], 'strip', .006), ([(-1.55, 0, 1.3), (-1.55, .16, 1.3), (-2.1, .16, 1.3), (-2.1, 0, 1.3)], [(0, 1, 2, 3)], 'strip', .006)]
    def sayap(k):
        k.kotak((-2.02, 0, 1.17), (.26, 1.62, .025), 'plastik', Matrix.Rotation(.10, 4, 'Y'), bevel=.008)
        for y in (.56, -.56): k.kotak((-1.98, y, 1.06), (.14, .02, .22), 'plastik')
        for y in (.80, -.80): k.kotak((-2.03, y, 1.16), (.28, .02, .12), 'plastik')
        for y in (.42, .54, -.42, -.54): k.pipa([(-2.0, y, .30), (-2.27, y, .30)], .045, 'krom', 12)
        for y in (.92, -.92): k.kotak((0, y, .24), (1.7, .07, .07), 'plastik', bevel=.02)
        k.kotak((2.16, 0, .25), (.20, 1.35, .025), 'plastik', bevel=.008)
    return dict(nama='balap', st=st, kaca=g, pilar={(4, 5)}, tempel=t, **{'as': [(1.38, .335), (-1.36, .345, .345, .29, .80)]}, r=.335, w=.25, t=.81, gaya=10, tambah=sayap, kabin=dict(pose='rendah', x=-.12, y=.36, lebar=.82, ruang=(-.75, .95), pintu=(-.38, .88, .30, 1.10), dalam=.76, dasbor=.62, dasbor_z=.72, dinding=.80), ukuran=(2.27, .97, 1.24), kotak=[((.78, 1.0, .85), (.12, .20, .10), 'cat', .03)])
def pikap():
    D = .10; q = lambda *a, **k: pot(*[v + (D if i in (1, 3, 4) else 0) for i, v in enumerate(a[:6])], .24 + D * 1.6, **{x: v + D for x, v in k.items()}); r = lambda *a: kap(*[v + (D if i in (1, 3, 4) else 0) for i, v in enumerate(a[:6])], a[6] + D * 1.4)
    st = [(-.72, q(.80, .42, .85, .96, 1.58, .60)), (-.64, q(.81, .41, .87, .96, 1.64, .62)), (-.52, q(.81, .41, .87, .96, 1.655, .625)), (-.44, q(.81, .41, .87, .955, 1.655, .625)), (.30, q(.81, .41, .87, .94, 1.61, .61)), (1.02, q(.81, .42, .87, .93, .995, .76, gelas=.98)), (1.14, r(.81, .42, .87, .92, .99, .76, .26)), (1.86, r(.80, .44, .86, .88, .94, .75, .28)), (2.20, r(.76, .46, .81, .80, .87, .66, .30)), (2.32, r(.66, .48, .70, .70, .76, .54, .34))]
    g = {(i, 5) for i in (3, 4)} | {(4, 6), (4, 7)}
    t = [([(2.45, .46, .74), (2.40, .70, .74), (2.0, .98, .78), (2.0, .98, .94), (2.36, .70, .93), (2.42, .46, .90)], [(0, 1, 4, 5), (1, 2, 3, 4)], 'lampu_depan', .014), (*muka(.70, .92, 2.6, 0, .44), 'plastik', .012), (*muka(.80, .825, 2.6, 0, .44), 'krom', .022), (*muka(.56, .67, 2.6, 0, .23), 'pelat', .04), (*muka(1.12, 1.62, -1.2, 0, .55), 'kaca', .01), (*garis([(.96, 1.03), (.90, .72), (.84, .50)]), 'plastik', .004), (*garis([(-.48, 1.05), (-.48, .50)]), 'plastik', .004), (*garis([(.84, .50), (-.48, .50)]), 'plastik', .004), (*quad(-.36, .90, -.18, .925, 1.2), 'krom', .03), (*quad(-.70, .60, 2.0, .66, 1.2), 'strip', .005)]
    def bak(k):
        k.kotak((-1.58, 0, .74), (1.66, 1.62, .05), 'plastik'); k.kotak((-1.4, 0, .52), (2.0, .7, .14), 'plastik')
        for y in (.83, -.83):
            k.kotak((-1.17 - .55, y, 1.06), (.55, .07, .16), 'cat', bevel=.02)   # di atas roda
            k.kotak((-.99, y, .86), (.52, .08, .56), 'cat', bevel=.02); k.kotak((-2.20, y, .86), (.42, .08, .56), 'cat', bevel=.02); k.kotak((-1.58, y, 1.155), (1.66, .10, .035), 'plastik', bevel=.012); k.kotak((-2.425, y * .955, .92), (.03, .13, .30), 'lampu_belakang', bevel=.008); k.kotak((-1.60, y * .88, .87), (.90, .10, .28), 'plastik', bevel=.03)
            k.putar([(.44, -.05), (.47, -.05), (.47, .05), (.44, .05)], 'plastik', 18, Matrix.Translation((-1.60, y * 1.02, .40)) @ Matrix.Rotation(math.pi / 2, 4, 'X'), sudut=(.1, math.pi - .1))
        k.kotak((-2.40, 0, .90), (.06, 1.46, .46), 'cat', bevel=.02); k.kotak((-.78, 0, .95), (.05, 1.60, .42), 'cat', bevel=.015); k.kotak((-2.46, 0, .56), (.12, 1.70, .13), 'krom', bevel=.03); k.kotak((-2.445, 0, .80), (.02, .44, .12), 'pelat')
        k.pipa([(-.80, -.62, 1.15), (-.86, -.60, 1.62), (-.86, .60, 1.62), (-.80, .62, 1.15)], .028, 'krom', 8)
    return dict(nama='pikap', st=st, kaca=g, pilar={(2, 5)}, tempel=t, **{'as': [(1.52, .39), (-1.60, .39)]}, r=.39, w=.25, t=.76, gaya=6, tambah=bak, kabin=dict(pose='mobil', x=-.14, y=.38, lebar=.78, ruang=(-.62, .92), pintu=(-.48, .84, .51, 1.675), dalam=1.03, dz=.17, dasbor=.62, dasbor_z=1.02, dinding=1.10), ukuran=(2.45, .90, 1.78), kotak=[((.80, .98, 1.10), (.13, .22, .19), 'plastik', .035), ((2.34, 0, .52), (.12, 1.5, .13), 'plastik', .03)])
def bus():
    P = lambda top=2.92, wt=1.0: pot(1.05, .50, 1.10, 1.30, top, wt, .42, .035, gelas=2.42); X = [-3.60, -3.48, -2.56, -2.48, -1.56, -1.48, -.56, -.48, .44, .52, 1.44, 1.52, 2.20, 2.28, 3.02, 3.10]
    st = [(-3.70, pot(1.00, .54, 1.04, 1.30, 2.80, .92, .46, .02, gelas=2.36))] + [(x, P()) for x in X] + [(3.24, P(2.86, .98)), (3.62, pot(1.04, .50, 1.08, 1.12, 1.30, .98, .42, .03, gelas=1.24)), (3.70, kap(1.02, .50, 1.06, 1.02, 1.16, .94, .42)), (3.78, kap(.94, .52, .98, .86, .96, .84, .44))]
    n = len(X); g = {(i, 5) for i in range(2, n, 2)} | {(n + 1, 5), (n + 1, 6), (n + 1, 7)}; p = {(i, 5) for i in range(3, n, 2)} | {(n, 5)}
    t = [(*muka(.72, .90, 4.0, .52, .92), 'lampu_depan', .016), (*muka(.92, 1.06, 4.0, 0, .70), 'plastik', .012), (*muka(.56, .67, 4.0, 0, .23), 'pelat', .03), (*muka(1.55, 2.35, -4.0, 0, .78), 'kaca', .012), (*muka(.80, 1.10, -4.0, .74, .94), 'lampu_belakang', .016), (*muka(.62, .74, -4.0, 0, .23), 'pelat', .02), (*muka(2.50, 2.74, 4.2, 0, .60), 'lampu_hangat', .02),
         ([(-3.6, 1.3, .92), (-1.2, 1.3, .92), (1.6, 1.3, 1.22), (1.2, 1.3, 1.22), (-1.4, 1.3, 1.02), (-3.6, 1.3, 1.02)], [(0, 1, 4, 5), (1, 2, 3, 4)], 'strip', .006, False, 5), ([(-3.6, 1.3, .62), (-.2, 1.3, .62), (2.9, 1.3, 1.10), (2.2, 1.3, 1.10), (-.5, 1.3, .80), (-3.6, 1.3, .80)], [(0, 1, 4, 5), (1, 2, 3, 4)], 'strip', .006, False, 5),
         (*garis([(2.26, 1.28), (2.26, .50)], .016), 'plastik', .004), (*garis([(3.10, 1.28), (3.10, .50)], .016), 'plastik', .004), (*quad(2.36, 1.10, 2.52, 1.13, 1.4), 'krom', .03)]
    def atap(k):
        for x in (-1.6, .6): k.kotak((x, 0, 3.02), (1.3, 1.2, .16), 'boks', bevel=.05)
        for y in (1.16, -1.16): k.pipa([(3.40, y * .92, 2.55), (3.72, y * 1.06, 2.45)], .02, 'plastik', 6); k.kotak((3.74, y * 1.08, 2.24), (.07, .20, .40), 'plastik', bevel=.03)
        k.kotak((3.76, 0, .47), (.12, 1.96, .20), 'plastik', bevel=.04); k.kotak((-3.72, 0, .50), (.12, 1.96, .18), 'plastik', bevel=.04)
    return dict(nama='bus', st=st, kaca=g, pilar=p, tempel=t, **{'as': [(1.62, .44), (-2.05, .44, .44, .42, .84)]}, r=.44, w=.26, t=.92, gaya=10, tambah=atap, kabin=dict(pose='tinggi', x=2.50, y=.60, lebar=1.04, ruang=(-3.5, 3.45), pintu=(2.26, 3.08, .50, 2.42), dalam=1.30, dz=.06, sebelah=False, baris=[1.0, .05, -.90, -1.85, -2.80], dasbor=3.30, dasbor_z=1.28), ukuran=(3.78, 1.13, 3.08), kotak=[])
def tronton():
    B = lambda top=2.74, wt=1.02, tg=.02: pot(1.14, .98, 1.18, 1.62, top, wt, .86, tg, gelas=2.42)
    st = [(2.28, B(2.62, .98)), (2.36, B()), (2.50, B()), (2.58, B()), (3.42, B()), (3.50, B(2.70, 1.0)), (3.86, pot(1.13, .96, 1.17, 1.42, 1.60, 1.06, .84, .03, gelas=1.55)), (3.94, kap(1.12, .94, 1.16, 1.30, 1.46, 1.02, .84)), (4.02, kap(1.04, .92, 1.08, 1.10, 1.22, .92, .84))]
    g = {(3, 5), (5, 5), (5, 6), (5, 7)}
    t = [(*muka(1.12, 1.44, 4.3, 0, .80), 'plastik', .012), (*muka(1.27, 1.30, 4.3, 0, .80), 'krom', .024), (*garis([(2.54, 1.60), (2.54, 1.0)], .016), 'plastik', .004), (*garis([(3.46, 1.60), (3.46, 1.0)], .016), 'plastik', .004), (*quad(2.64, 1.40, 2.80, 1.43, 1.5), 'plastik', .03), (*quad(2.36, 1.12, 3.8, 1.24, 1.5), 'strip', .005)]
    WARNA.update(galvanis=((.40, .42, .43), .7, .48, 0), kayu=((.17, .075, .045), 0, .5, 0))
    def muatan(k):
        k.kotak((3.98, 0, .72), (.20, 2.24, .42), 'cat', bevel=.05); k.kotak((4.09, 0, .60), (.02, .46, .13), 'pelat')
        for y in (.86, -.86): k.kotak((4.09, y, .78), (.03, .34, .16), 'lampu_depan', bevel=.01); k.kotak((3.70, y * 1.42, 2.10), (.08, .20, .46), 'plastik', bevel=.03); k.pipa([(3.62, y * 1.2, 2.45), (3.70, y * 1.42, 2.30)], .02, 'plastik', 6); k.kotak((2.98, y * 1.33, .62), (.40, .16, .05), 'plastik', bevel=.01); k.pipa([(2.60, y * .42, .84), (-4.2, y * .42, .84)], .10, 'plastik', 6)
        k.kotak((-1.15, 0, 1.12), (6.3, 2.36, .12), 'strip', bevel=.02); k.kotak((-1.15, 0, 1.19), (6.1, 2.2, .03), 'kayu'); k.kotak((1.96, 0, 1.66), (.08, 2.3, .95), 'strip', bevel=.02); k.kotak((-4.28, 0, .84), (.08, 2.2, .14), 'strip')
        for y in (1.02, -1.02): k.kotak((-4.33, y * .88, .84), (.03, .36, .11), 'lampu_belakang'); k.kotak((.6, y, .72), (1.3, .34, .46), 'mesin', bevel=.05); k.kotak((-1.0, y * 1.12, .78), (1.3, .03, .34), 'plastik')
        k.kotak((-4.33, 0, .84), (.02, .44, .13), 'pelat')
        for x in (.75, -1.15, -3.05):   # gulungan baja
            T = Matrix.Translation((x, 0, 1.92)) @ Matrix.Rotation(math.pi / 2, 4, 'X'); R = .66; k.putar([(.27, -.62), (R - .015, -.62), (R, -.60), (R, .60), (R - .015, .62), (.27, .62), (.27, -.62)], 'galvanis', 36, T)
            for r in (.36, .45, .54): k.putar([(r, .624), (r + .012, .624)], 'mesin', 30, T); k.putar([(r + .012, -.624), (r, -.624)], 'mesin', 30, T)
            for s in (.52, -.52): k.kotak((x + s, 0, 1.31), (.22, 1.5, .20), 'kayu', Matrix.Rotation(.5 * (1 if s < 0 else -1), 4, 'Y'))
            for y in (.34, -.34): k.pipa([(x - .95, y, 1.2), (x - .50, y, 2.38), (x - .24, y, 2.565), (x, y, 2.60), (x + .24, y, 2.565), (x + .50, y, 2.38), (x + .95, y, 1.2)], .018, 'mesin', 5)
    return dict(nama='tronton', st=st, kaca=g, pilar={(2, 5), (4, 5)}, tempel=t, lubang=False, **{'as': [(3.02, .50, .50, .30, .98), (-1.95, .50, .50, .52, .88), (-3.10, .50, .50, .52, .88)]}, r=.50, w=.3, t=.98, gaya=10, tambah=muatan, kabin=dict(pose='tinggi', x=2.86, y=.68, lebar=1.10, ruang=(2.34, 3.80), pintu=(2.54, 3.46, 1.0, 2.42), dalam=1.62, dz=.42, dasbor=3.66, dasbor_z=1.58, dinding=2.55), ukuran=(4.33, 1.20, 2.76), kotak=[])
def forklift():
    def isi(k):
        k.kotak((-.10, 0, .44), (1.75, 1.06, .34), 'cat', bevel=.05); k.kotak((-.88, 0, .72), (.62, 1.08, .74), 'cat', bevel=.10); k.kotak((-.38, 0, .80), (.70, .84, .22), 'plastik', bevel=.04); k.kotak((.62, 0, .82), (.16, .92, .62), 'cat', Matrix.Rotation(-.12, 4, 'Y'), bevel=.04); k.kotak((-1.20, 0, .66), (.02, .60, .30), 'plastik'); k.kotak((-1.205, 0, .95), (.02, .44, .12), 'pelat')
        k.pipa([(-.98, .0, 1.08), (-.98, 0, 1.18)], .15, 'mesin', 14); k.putar([(.001, 1.48), (.15, 1.46), (.165, 1.40), (.165, 1.10)], 'boks', 18, Matrix.Translation((-.98, 0, 0)))
        for y in (.46, -.46):
            k.pipa([(.62, y, 1.10), (.42, y, 2.12), (-.80, y, 2.16), (-.96, y, 1.05)], .032, 'plastik', 8); k.kotak((-.10, y * 1.06, .30), (.42, .14, .05), 'mesin'); k.kotak((.62, y * .80, 1.98), (.08, .13, .11), 'lampu_depan', bevel=.02); k.kotak((-1.205, y * .82, .84), (.02, .12, .10), 'lampu_belakang')
            k.putar([(.40, -.13), (.40, .13)], 'plastik', 14, Matrix.Translation((.72, y * 1.12, .34)) @ Matrix.Rotation(math.pi / 2, 4, 'X'), sudut=(.2, math.pi - .2)); k.pipa([(1.0, y * .72, .10), (1.0, y * .72, 2.08)], .05, 'mesin', 4); k.pipa([(.55, y * .5, .62), (.96, y * .5, 1.02)], .03, 'krom', 8)
        for i in range(7): k.kotak((.34 - i * .18, 0, 2.15), (.05, .92, .035), 'plastik')
        for z in (.35, 1.2, 2.05): k.kotak((1.0, 0, z), (.06, .70, .07), 'mesin')
        k.kotak((-.30, .30, 2.24), (.10, .10, .10), 'sein', bevel=.03)
    def garpu():
        k = Rakit('garpu'); [k.kotak((1.08, 0, z), (.05, .92, .09), 'mesin') for z in (.16, .52)]; [k.kotak((1.075, y, .52), (.03, .03, .92), 'mesin') for y in (-.42, -.21, 0, .21, .42)]
        for y in (.25, -.25): k.kotak((1.13, y, .30), (.045, .12, .54), 'plastik'); k.kotak((1.66, y, .055), (1.08, .12, .035), 'plastik', bevel=.008)
        return k.jadi(sudut=35)
    return dict(nama='forklift', **{'as': [(.72, .34, .34, .22, .50), (-.80, .27, .27, .18, .44)]}, r=.34, w=.22, t=.5, gaya=6, tambah=isi, garpu=garpu, belok=[1], kabin=dict(pose='tinggi', x=-.16, y=0, lebar=.40, ruang=(.05, .55), sebelah=False, dasbor=0), ukuran=(1.35, .60, 2.2), kotak=[])
WARNA['boks'] = ((.75, .76, .77), .2, .45, 0)
WARNA['strip'] = ((.1, .2, .5), .1, .3, 0); SEMUA = dict(mpv=mpv, hatch=hatch, angkot=angkot, truk=truk, sedan=sedan, taksi=lambda: sedan(True), balap=balap, pikap=pikap, bus=bus, tronton=tronton, forklift=forklift)
if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    n = a[0]; j = SEMUA[n](); obs = buat(j)
    if 'ao' in a: ao(obs[:1], jarak=1.2 if n != 'bus' else .7)
    W = [q for q in obs if q.name.startswith('roda')]; D = dict(roda=[[q.name, round(q.location.x, 3), round(q.location.z, 3), round(-q.location.y, 3)] for q in W], ukuran=j['ukuran'], belok=j.get('belok', [0])); tb, isi = masuk(j, obs[0]); D['kabin'] = isi; obs += tb
    if 'garpu' in j: obs.append(j['garpu']())
    simpan(n, obs); import json, fcntl; f = OUT + '/../gabung/mobil.json'
    with open('/tmp/.kunci_mobil', 'w') as q: fcntl.flock(q, fcntl.LOCK_EX); S = json.load(open(f)) if os.path.exists(f) else {}; S[n] = D; json.dump(S, open(f, 'w'), sort_keys=True, indent=0)
    if len(a) > 1 and a[-1].endswith('.jpg'):
        for o in tb: o.hide_render = True
        bpy.ops.mesh.primitive_plane_add(size=60); H = __import__('os').path.dirname(__import__('os').path.abspath(__file__)) + '/../aset/langit_siang.hdr'
        foto(a[-1].replace('.jpg', '1.jpg'), (5.2, 3.6, 1.9), (0, 0, .75), hdr=H); foto(a[-1].replace('.jpg', '2.jpg'), (-5.2, 3.4, 2.2), (0, 0, .75), hdr=H)
