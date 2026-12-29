"""Motor buatan sendiri: matic, sport, bebek. Depan = +X, roda menapak z=0."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from bantu import *
def gembung(k, st, m, halus=2, krs=()):
    """badan melengkung: tiap potongan (x, z_tengah, tinggi, lebar, kotak) -> lonjong, lalu dihaluskan"""
    bm = bmesh.new(); R = []; n = 10
    for x, z, t, l, *q in st:
        p = q[0] if q else .75; r = []
        for i in range(n):
            a = 2 * math.pi * i / n; c, s = math.cos(a), math.sin(a); r.append(bm.verts.new((x + (q[1] * s if len(q) > 1 else 0), math.copysign(abs(c) ** p, c) * l / 2, z + math.copysign(abs(s) ** p, s) * t / 2)))
        R.append(r)
    for a, b in zip(R, R[1:]):
        for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    bm.faces.new(R[0][::-1]); bm.faces.new(R[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces: f.smooth = True
    me = bpy.data.meshes.new('g'); bm.to_mesh(me); bm.free(); me.materials.append(mat(m)); o = bpy.data.objects.new('g', me); bpy.context.scene.collection.objects.link(o)
    s = o.modifiers.new('s', 'SUBSURF'); s.levels = halus; bpy.context.view_layer.update(); k.ambil(o)
def pelat_sisi(k, pts, y0, y1, m, tebal=.012):
    """panel samping (kiri & kanan) dari titik (x, z, y tambahan)"""
    for s in (1, -1):
        vs = [(x, s * (y0 + d), z) for x, z, d in pts] + [(x, s * (y1 + d), z) for x, z, d in pts]; n = len(pts); a = tuple(range(n)); b = tuple(range(n, 2 * n))
        k.mesh(vs, [a if s < 0 else a[::-1], b[::-1] if s < 0 else b] + [((i, (i + 1) % n, n + (i + 1) % n, n + i) if s > 0 else (n + i, n + (i + 1) % n, (i + 1) % n, i)) for i in range(n)], m)
def roda(nama, r, w, jari=5, cakram=True):
    k = Rakit(nama); T = Matrix.Rotation(-math.pi / 2, 4, 'X'); q = r * .74
    k.putar([(q, -w * .42), (r * .9, -w * .5), (r * .975, -w * .3), (r, 0), (r * .975, w * .3), (r * .9, w * .5), (q, w * .42), (q * .95, w * .3), (q * .95, -w * .3), (q, -w * .42)], 'ban', 28, T)
    k.putar([(q, -w * .44), (q * .93, -w * .3), (q * .93, w * .3), (q, w * .44)], 'velg', 28, T); k.putar([(r * .16, -w * .5), (r * .16, w * .5)], 'mesin', 12, T, tutup=True)
    for i in range(jari):
        a = 2 * math.pi * i / jari; k.kotak((0, 0, 0), (q * .86, r * .11, w * .3), 'velg', T @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation((q * .5, 0, 0)) @ Matrix.Rotation(.18, 4, 'Z'), bevel=.004)
    if cakram:
        for s in (1, -1): k.putar([(r * .5, s * w * .62), (r * .28, s * w * .62)], 'krom', 24, T); k.putar([(r * .28, s * w * .625), (r * .5, s * w * .625)], 'krom', 24, T)
    return k.jadi(sudut=35)
def matic():
    k = Rakit('badan'); st = Rakit('stang')
    gembung(k, [(-.90, .80, .08, .10), (-.80, .78, .17, .20), (-.55, .73, .27, .29), (-.25, .70, .27, .28), (-.10, .62, .30, .24), (.02, .45, .28, .22)], 'cat')       # buritan
    gembung(k, [(-.86, .885, .05, .14), (-.60, .87, .10, .27), (-.30, .845, .09, .28), (-.02, .80, .10, .22), (.06, .765, .04, .12)], 'jok')
    gembung(k, [(-.30, .36, .20, .24), (.0, .29, .11, .33), (.25, .29, .10, .34), (.38, .34, .16, .32)], 'plastik')   # dek kaki
    gembung(k, [(.36, .40, .34, .34), (.42, .58, .42, .38), (.47, .76, .36, .34), (.46, .92, .16, .22)], 'cat')  # tameng depan
    gembung(k, [(.40, .62, .44, .26), (.33, .66, .40, .20)], 'plastik')
    gembung(st, [(.36, 1.02, .10, .20), (.44, 1.03, .15, .30), (.53, 1.02, .10, .20)], 'cat')  # kepala stang
    gembung(k, [(.545, .80, .06, .18), (.575, .74, .10, .24), (.565, .68, .05, .16)], 'lampu_depan'); gembung(k, [(-.93, .80, .05, .16), (-.90, .785, .08, .2)], 'lampu_belakang')
    pelat_sisi(k, [(-.78, .70, .0), (-.30, .60, .02), (.0, .50, .01), (.02, .54, 0), (-.28, .67, .02), (-.76, .76, .0)], .125, .15, 'cat2')
    st.pipa([(.40, -.34, 1.06), (.42, -.12, 1.03), (.42, .12, 1.03), (.40, .34, 1.06)], .012, 'mesin')
    for s in (1, -1):
        st.pipa([(.405, s * .24, 1.05), (.395, s * .36, 1.062)], .018, 'plastik'); st.pipa([(.42, s * .19, 1.05), (.40, s * .25, 1.15)], .006, 'plastik', 6); st.kotak((.395, s * .28, 1.18), (.03, .11, .07), 'plastik', bevel=.012)
        st.pipa([(.52, s * .06, .60), (.62, s * .065, .28)], .02, 'mesin'); k.kotak((.555, s * .165, .62), (.03, .05, .09), 'sein', bevel=.01)
        k.pipa([(-.60, s * .115, .62), (-.66, s * .115, .32)], .024, 'krom')
    gembung(st, [(.46, .53, .03, .10), (.60, .58, .05, .13), (.74, .52, .04, .12), (.82, .42, .02, .08)], 'cat')
    gembung(k, [(-.80, .30, .10, .10), (-.62, .28, .20, .13), (-.35, .30, .22, .13), (-.22, .32, .1, .1)], 'mesin'); k.pipa([(-.30, -.10, .24), (-.50, -.15, .24)], .022, 'mesin')
    k.pipa([(-.48, -.155, .26), (-.55, -.16, .29), (-.92, -.17, .40), (-.95, -.17, .41)], [.03, .055, .05, .035], 'plastik', 10)
    k.pipa([(-.74, .10, .92), (-.93, .09, .90), (-.96, 0, .895), (-.93, -.09, .90), (-.74, -.10, .92)], .014, 'mesin'); gembung(k, [(-.80, .58, .02, .10), (-.93, .52, .03, .13), (-1.0, .40, .02, .12)], 'plastik')
    k.kotak((-1.0, 0, .55), (.012, .22, .13), 'pelat', Matrix.Rotation(-.3, 4, 'Y')); k.kotak((.60, 0, .47), (.0, .0, .0), 'pelat')
    return k, st, dict(r=.265, w=.10, a=(.64, -.62), jari=5)
def bebek():
    k = Rakit('badan'); st = Rakit('stang')
    gembung(k, [(-.88, .80, .07, .10), (-.70, .76, .16, .20), (-.40, .70, .20, .22), (-.15, .62, .20, .16), (.15, .56, .20, .13), (.34, .66, .24, .14)], 'cat')
    gembung(k, [(-.86, .875, .04, .14), (-.55, .85, .08, .24), (-.20, .81, .08, .22), (.02, .75, .04, .12)], 'jok')
    pelat_sisi(k, [(.46, .92, 0), (.52, .70, .03), (.42, .42, .05), (.22, .32, .05), (.30, .56, .04), (.36, .84, .01)], .11, .13, 'cat'); gembung(k, [(.40, .86, .20, .20), (.50, .84, .16, .18)], 'cat')
    gembung(st, [(.36, 1.00, .10, .18), (.44, 1.01, .15, .26), (.54, 1.00, .10, .18)], 'cat'); gembung(st, [(.555, 1.01, .05, .12), (.575, 1.0, .08, .16)], 'lampu_depan'); gembung(k, [(-.91, .80, .05, .14), (-.88, .79, .08, .18)], 'lampu_belakang')
    gembung(k, [(-.18, .36, .18, .20), (.05, .36, .26, .24), (.28, .40, .16, .16)], 'mesin')
    for s in (1, -1):
        st.pipa([(.42, s * .1, 1.03), (.38, s * .36, 1.05)], .013, 'mesin'); st.pipa([(.39, s * .25, 1.045), (.375, s * .37, 1.052)], .018, 'plastik'); st.pipa([(.41, s * .19, 1.05), (.40, s * .24, 1.14)], .006, 'plastik', 6); st.kotak((.395, s * .27, 1.17), (.03, .10, .065), 'plastik', bevel=.012)
        st.pipa([(.47, s * .07, .84), (.66, s * .07, .30)], .021, 'mesin'); k.pipa([(-.52, s * .12, .66), (-.62, s * .12, .32)], .024, 'krom'); k.pipa([(-.08, s * .10, .30), (-.08, s * .26, .29)], .016, 'plastik'); k.pipa([(-.15, s * .08, .34), (-.60, s * .08, .30)], .02, 'mesin')
    gembung(st, [(.40, .57, .03, .09), (.62, .60, .05, .12), (.80, .52, .03, .10)], 'cat'); k.pipa([(.1, -.12, .28), (-.3, -.14, .24), (-.45, -.15, .27), (-.85, -.16, .36)], [.018, .022, .045, .04], 'krom', 10)
    k.kotak((-.98, 0, .60), (.012, .22, .13), 'pelat', Matrix.Rotation(-.3, 4, 'Y')); gembung(k, [(-.80, .62, .02, .10), (-.94, .56, .03, .12), (-1.0, .44, .02, .11)], 'plastik')
    return k, st, dict(r=.285, w=.085, a=(.66, -.62), jari=5)
def sport():
    k = Rakit('badan'); st = Rakit('stang')
    gembung(k, [(-.12, .80, .16, .20), (.02, .86, .24, .30), (.22, .88, .25, .33), (.38, .85, .16, .22)], 'cat')   # tangki
    gembung(k, [(-.86, 1.00, .05, .08), (-.68, .95, .10, .20), (-.42, .87, .14, .24), (-.18, .80, .12, .20)], 'cat')  # buntut
    gembung(k, [(-.80, 1.035, .03, .10), (-.62, 1.01, .06, .20), (-.46, .965, .05, .20)], 'jok'); gembung(k, [(-.46, .90, .06, .22), (-.28, .86, .07, .26), (-.08, .87, .05, .18)], 'jok')
    gembung(k, [(.28, .92, .20, .26), (.48, .92, .30, .36), (.66, .84, .24, .30), (.78, .78, .10, .16)], 'cat')  # hidung
    gembung(k, [(.36, 1.08, .06, .16), (.50, 1.06, .12, .24), (.64, .98, .06, .20)], 'kaca')
    pelat_sisi(k, [(.70, .80, -.03), (.52, .50, .02), (.30, .24, .0), (-.10, .24, -.01), (-.16, .36, .0), (.10, .46, .04), (.24, .70, .05), (.44, .86, .02)], .135, .165, 'cat'); pelat_sisi(k, [(.50, .66, .012), (.28, .32, .012), (.06, .30, .01), (.20, .44, .035)], .15, .172, 'cat2')
    for s in (1, -1):
        k.mesh([(.79, s * .02, .80), (.72, s * .15, .86), (.66, s * .16, .80), (.77, s * .03, .755)], [(0, 1, 2, 3) if s < 0 else (3, 2, 1, 0)], 'lampu_depan', T=Matrix.Translation((.018, 0, 0)))
        st.pipa([(.40, s * .10, .94), (.36, s * .33, .92)], .014, 'mesin'); st.pipa([(.37, s * .23, .925), (.355, s * .34, .918)], .019, 'plastik'); k.pipa([(.52, s * .13, 1.02), (.50, s * .27, 1.08)], .007, 'plastik', 6); k.kotak((.49, s * .31, 1.09), (.03, .12, .06), 'plastik', bevel=.012)
        st.pipa([(.46, s * .10, .86), (.68, s * .10, .31)], .028, 'krom'); k.pipa([(-.05, s * .12, .46), (-.68, s * .12, .31)], .03, 'mesin'); k.pipa([(-.18, s * .13, .42), (-.20, s * .27, .42)], .014, 'krom')
        k.kotak((-.80, s * .12, .87), (.08, .05, .03), 'sein', bevel=.008)
    gembung(k, [(-.20, .44, .24, .22), (.08, .44, .34, .28), (.34, .46, .22, .22)], 'mesin'); gembung(st, [(.46, .62, .03, .10), (.68, .645, .05, .15), (.86, .56, .03, .11)], 'cat')
    k.pipa([(.30, -.06, .24), (.0, -.10, .20), (-.28, -.15, .27), (-.42, -.17, .34), (-.78, -.19, .50)], [.025, .025, .03, .055, .05], 'krom', 10); gembung(k, [(-.875, .985, .03, .08), (-.86, .98, .05, .12)], 'lampu_belakang')
    k.pipa([(-.78, 0, .88), (-.96, 0, .70)], .016, 'plastik'); k.kotak((-.98, 0, .66), (.012, .22, .13), 'pelat', Matrix.Rotation(-.35, 4, 'Y'))
    return k, st, dict(r=.30, w=.14, a=(.70, -.68), jari=5, wb=.18)
def listrik():
    """skuter matic listrik: bodi rata, lampu bulat LED, tanpa knalpot; jok & setang sama tinggi dengan matic"""
    k = Rakit('badan'); st = Rakit('stang')
    gembung(k, [(-.88, .74, .16, .16, .5), (-.82, .72, .26, .25, .45), (-.55, .68, .34, .30, .45), (-.22, .66, .32, .29, .45), (-.10, .58, .40, .25, .5), (-.04, .45, .30, .22, .5)], 'cat'); pelat_sisi(k, [(-.80, .60, 0), (-.20, .52, .012), (-.12, .57, .012), (-.80, .655, 0)], .135, .156, 'strip')
    gembung(k, [(-.90, .855, .05, .18, .6), (-.70, .86, .10, .27, .55), (-.30, .86, .10, .28, .55), (-.02, .835, .10, .24, .55), (.05, .80, .05, .14)], 'jok')
    k.kotak((.10, 0, .315), (.64, .32, .10), 'cat', bevel=.035); k.kotak((.10, 0, .372), (.56, .28, .012), 'plastik')
    gembung(k, [(.36, .34, .20, .30, .5), (.40, .55, .46, .36, .5), (.45, .78, .40, .34, .5), (.445, .97, .10, .22, .6)], 'cat'); gembung(k, [(.385, .60, .44, .24, .5), (.335, .64, .38, .18, .5)], 'plastik'); k.kotak((.545, 0, .60), (.02, .05, .34), 'strip', Matrix.Rotation(.10, 4, 'Y'), bevel=.008)
    T = Matrix.Translation((.565, 0, .845)) @ Matrix.Rotation(math.pi / 2 + .12, 4, 'Y'); k.putar([(.092, -.05), (.092, .012), (.074, .020)], 'krom', 24, T); k.putar([(.074, .018), (.052, .022)], 'lampu_depan', 24, T); k.putar([(.052, .020), (.001, .024)], 'plastik', 20, T)
    k.kotak((-.915, 0, .75), (.02, .20, .028), 'lampu_belakang', bevel=.008)
    gembung(st, [(.37, 1.03, .06, .16, .5), (.44, 1.035, .09, .20, .5), (.50, 1.03, .06, .15, .5)], 'cat'); st.kotak((.40, 0, 1.085), (.09, .17, .012), 'kaca', Matrix.Rotation(-.5, 4, 'Y'), bevel=.004)
    st.pipa([(.40, -.34, 1.06), (.42, -.12, 1.03), (.42, .12, 1.03), (.40, .34, 1.06)], .013, 'plastik')
    for s in (1, -1):
        st.pipa([(.405, s * .24, 1.05), (.395, s * .36, 1.062)], .018, 'plastik'); st.pipa([(.42, s * .20, 1.05), (.41, s * .26, 1.16)], .006, 'plastik', 6); st.putar([(.055, -.008), (.055, .008), (.001, .010)], 'plastik', 16, Matrix.Translation((.405, s * .27, 1.20)) @ Matrix.Rotation(math.pi / 2, 4, 'Y'))
        st.pipa([(.53, s * .075, .58), (.64, s * .075, .255)], .022, 'cat'); k.pipa([(-.30, s * .115, .34), (-.62, s * .115, .255)], .026, 'mesin'); k.pipa([(-.66, s * .12, .60), (-.60, s * .12, .28)], .022, 'krom')
    gembung(st, [(.48, .50, .03, .11), (.62, .555, .05, .13), (.78, .49, .04, .12), (.86, .38, .02, .08)], 'cat'); gembung(k, [(-.72, .50, .02, .10), (-.90, .46, .03, .13), (-.98, .34, .02, .11)], 'plastik')
    k.kotak((-.985, 0, .50), (.012, .22, .13), 'pelat', Matrix.Rotation(-.3, 4, 'Y')); T = Matrix.Translation((-.62, 0, .255)) @ Matrix.Rotation(math.pi / 2, 4, 'X'); k.putar([(.13, -.062), (.13, .062)], 'mesin', 22, T, tutup=True)
    return k, st, dict(r=.255, w=.11, a=(.64, -.62), jari=3)
SEMUA = dict(matic=matic, bebek=bebek, sport=sport, listrik=listrik); WARNA['strip'] = ((.1, .5, .5), .1, .3, 0)
if __name__ == '__main__':
    n = sys.argv[1]; bersih(); k, st, p = SEMUA[n](); b = k.jadi(sudut=38); t = st.jadi(sudut=38); d = roda('roda_d', p['r'], p['w'], p['jari']); e = roda('roda_b', p['r'], p.get('wb', p['w'] * 1.1), p['jari']); d.location = (p['a'][0], 0, p['r']); e.location = (p['a'][1], 0, p['r'])
    if 'ao' in sys.argv: ao([b, t], .5)
    simpan(n, [b, t, d, e])
    if sys.argv[-1].endswith('.jpg'):
        bpy.ops.mesh.primitive_plane_add(size=60); H = __import__('os').path.dirname(__import__('os').path.abspath(__file__)) + '/../aset/langit_siang.hdr'; foto(sys.argv[-1], (1.9, 2.3, 1.15), (-.1, 0, .55), 760, 600, hdr=H, fokus=50, contoh=16)
