"""Alat bantu Blender bersama untuk semua model Kota Baja."""
import bpy, bmesh, math, os
from mathutils import Vector, Matrix
OUT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'aset', 'model'))
WARNA = {  # nama: (warna, metal, kasar, pancar)
 'cat': ((.55, .56, .58), .25, .28, 0), 'kaca': ((.015, .02, .025), .0, .06, 0), 'plastik': ((.02, .02, .022), 0, .6, 0),
 'krom': ((.75, .76, .78), 1, .18, 0), 'lampu_depan': ((.85, .9, .95), .1, .08, 0), 'lampu_belakang': ((.45, .01, .01), 0, .15, 0),
 'sein': ((.9, .35, .02), 0, .2, 0), 'velg': ((.5, .51, .53), .85, .35, 0), 'ban': ((.018, .018, .02), 0, .85, 0), 'pelat': ((.85, .85, .85), 0, .5, 0),
 'jok': ((.03, .03, .032), 0, .7, 0), 'mesin': ((.12, .12, .13), .7, .45, 0), 'cat2': ((.03, .03, .035), .1, .35, 0)}
def bersih():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(n):
    m = bpy.data.materials.get(n)
    if m: return m
    c, me, r, e = WARNA.get(n, ((.6, .6, .6), 0, .7, 0)); m = bpy.data.materials.new(n); m.use_nodes = True
    b = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Metallic'].default_value = me; b.inputs['Roughness'].default_value = r; m.diffuse_color = (*c, 1)
    return m
class Rakit:
    """Kumpulan bagian -> satu objek dengan banyak bahan."""
    def __init__(s, nama): s.nama = nama; s.bm = bmesh.new(); s.mats = []
    def _m(s, n):
        if n not in s.mats: s.mats.append(n)
        return s.mats.index(n)
    def mesh(s, vs, fs, m, halus=False, T=None):
        i = s._m(m); V = [s.bm.verts.new(T @ Vector(v) if T else v) for v in vs]; o = []
        for f in fs:
            try: q = s.bm.faces.new([V[k] for k in f]); q.material_index = i; q.smooth = halus; o.append(q)
            except ValueError: pass
        return o
    def kotak(s, c, u, m, T=None, tirus=1.0, bevel=0):
        x, y, z = [k / 2 for k in u]; t = tirus
        vs = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x * t, -y * t, z), (x * t, -y * t, z), (x * t, y * t, z), (-x * t, y * t, z)]
        M = Matrix.Translation(c) @ (T or Matrix()); fs = s.mesh(vs, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], m, T=M)
        if bevel:
            e = {k for f in fs for k in f.edges}; r = bmesh.ops.bevel(s.bm, geom=list(e), offset=bevel, segments=2, affect='EDGES', profile=.6)
            for f in r['faces']: f.smooth = True; f.material_index = s._m(m)
        return fs
    def putar(s, prof, m, n=16, T=None, halus=True, tutup=False, sudut=(0, 2 * math.pi)):
        """prof: [(r, z)] diputar pada sumbu z."""
        a0, a1 = sudut; penuh = abs(a1 - a0 - 2 * math.pi) < 1e-6; k = n if penuh else n + 1
        vs = [(r * math.cos(a0 + (a1 - a0) * i / n), r * math.sin(a0 + (a1 - a0) * i / n), z) for r, z in prof for i in range(k)]
        fs = [(j * k + i, j * k + (i + 1) % k, (j + 1) * k + (i + 1) % k, (j + 1) * k + i) for j in range(len(prof) - 1) for i in range(n)]
        if tutup: fs += [tuple(range(k))[::-1], tuple((len(prof) - 1) * k + i for i in range(k))]
        return s.mesh(vs, fs, m, halus, T)
    def pipa(s, pts, r, m, n=8, tutup=True):
        P = [Vector(p) for p in pts]; R = r if isinstance(r, (list, tuple)) else [r] * len(P); vs = []; ref = None
        for i, p in enumerate(P):
            d = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized()
            if ref is None: ref = Vector((0, 0, 1)) if abs(d.z) < .9 else Vector((1, 0, 0))
            u = d.cross(ref).normalized(); w = u.cross(d).normalized(); ref = w
            vs += [p + (u * math.cos(2 * math.pi * k / n) + w * math.sin(2 * math.pi * k / n)) * R[i] for k in range(n)]
        fs = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(P) - 1) for i in range(n)]
        if tutup: fs += [tuple(range(n))[::-1], tuple((len(P) - 1) * n + i for i in range(n))]
        return s.mesh(vs, fs, m, True)
    def ambil(s, ob):
        """gabungkan objek (sudah diterapkan modifier) ke rakitan."""
        dg = bpy.context.evaluated_depsgraph_get(); me = ob.evaluated_get(dg).to_mesh(); W = ob.matrix_world
        peta = [s._m(k.material.name) for k in ob.material_slots]; V = [s.bm.verts.new(W @ v.co) for v in me.vertices]
        for p in me.polygons:
            try: f = s.bm.faces.new([V[i] for i in p.vertices]); f.material_index = peta[p.material_index]; f.smooth = p.use_smooth
            except ValueError: pass
        bpy.data.objects.remove(ob)
    def jadi(s, uv=1.0, pivot=None, sudut=40):
        s.bm.normal_update(); me = bpy.data.meshes.new(s.nama); L = s.bm.loops.layers.uv.new('UVMap')
        for f in s.bm.faces:
            n = f.normal; a = max(range(3), key=lambda k: abs(n[k]))
            for l in f.loops: c = l.vert.co; l[L].uv = ((c.y, c.z) if a == 0 else (c.x, c.z) if a == 1 else (c.x, c.y)); l[L].uv *= uv
        s.bm.to_mesh(me); s.bm.free(); [me.materials.append(mat(m)) for m in s.mats]
        o = bpy.data.objects.new(s.nama, me); bpy.context.scene.collection.objects.link(o)
        if sudut:
            for p in me.polygons: p.use_smooth = True
            me.set_sharp_from_angle(angle=math.radians(sudut))
        if pivot: me.transform(Matrix.Translation(-Vector(pivot))); o.location = pivot
        return o
def ao(obs, jarak=1.2, contoh=24, kuat=.85):
    """panggang bayangan celah ke warna titik."""
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = contoh; sc.cycles.device = 'CPU'
    if not sc.world: sc.world = bpy.data.worlds.new('w')
    sc.world.light_settings.distance = jarak
    for o in obs:
        a = o.data.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER'); o.data.color_attributes.active_color = a
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
        bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
        for d in a.data: k = 1 - kuat * (1 - min(1, d.color[0] * 1.15)); d.color = (k, k, k, 1)
def simpan(nama, obs=None):
    os.makedirs(OUT, exist_ok=True); bpy.ops.object.select_all(action='DESELECT')
    for o in (obs or bpy.data.objects): o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/{nama}.glb', export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_extras=False)
    print(nama, sum(len(p.vertices) - 2 for o in (obs or bpy.data.objects) if o.type == 'MESH' for p in o.data.polygons), 'segitiga')
def foto(path, dari, ke, lebar=900, tinggi=560, contoh=24, fokus=45, hdr=None):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = contoh; sc.cycles.use_denoising = False
    c = bpy.data.objects.new('kam', bpy.data.cameras.new('kam')); sc.collection.objects.link(c); c.data.lens = fokus; c.location = dari
    c.rotation_euler = (Vector(ke) - Vector(dari)).to_track_quat('-Z', 'Y').to_euler(); sc.camera = c
    if not sc.world or not sc.world.use_nodes:
        sc.world = sc.world or bpy.data.worlds.new('w'); sc.world.use_nodes = True
    if hdr:
        nt = sc.world.node_tree; e = nt.nodes.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(hdr); nt.links.new(e.outputs[0], next(n for n in nt.nodes if n.type == 'BACKGROUND').inputs[0])
    sc.render.resolution_x, sc.render.resolution_y = lebar, tinggi; sc.render.filepath = path; sc.render.image_settings.file_format = 'JPEG'; bpy.ops.render.render(write_still=True); bpy.data.objects.remove(c)
