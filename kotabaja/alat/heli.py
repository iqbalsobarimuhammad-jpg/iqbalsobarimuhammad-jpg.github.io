"""Helikopter polisi. Hidung ke +X, titik nol di tengah badan setinggi rangka pendarat.
blend/bin/python alat/heli.py ekspor | lihat <f.jpg>"""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from panel import *
WARNA.update({'badan': ((.045, .07, .15), 0, .3, 0), 'putih': ((.84, .85, .86), 0, .32, 0), 'emas': ((.85, .55, .04), 0, .4, 0), 'hitam': ((.02, .02, .022), 0, .5, 0), 'gelap': ((.012, .018, .026), 0, .08, 0)})
def telur(k):
    """badan: irisan melintang dari hidung ke ekor; kaca depan memakai bahan gelap"""
    S = [(2.55, .02, .95, .02), (2.42, .30, .98, .26), (2.10, .60, 1.06, .52), (1.60, .80, 1.18, .74), (1.00, .90, 1.28, .86), (.20, .92, 1.34, .92), (-.70, .88, 1.38, .88), (-1.40, .66, 1.46, .70), (-2.00, .38, 1.58, .42), (-2.50, .22, 1.66, .24)]
    n = 24; vs = []
    for x, b, zc, h in S:
        for j in range(n):
            a = 2 * math.pi * j / n; e = .86; c, s = math.cos(a), math.sin(a); vs.append((x + (.10 * s if x > 1.5 else 0), b * math.copysign(abs(c) ** e, c), zc + h * math.copysign(abs(s) ** e, s)))
    P = {}
    for i in range(len(S) - 1):
        for j in range(n):
            a = 360 * (j + .5) / n; f = (i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j)
            m = 'gelap' if (i in (1, 2, 3) and -12 < (a if a < 270 else a - 360) < 192 and (i > 1 or 20 < a < 160)) else ('putih' if 188 < a < 214 or 326 < a < 352 else 'badan')
            if i in (4, 5) and (8 < a < 44 or 136 < a < 172): m = 'gelap'
            P.setdefault(m, []).append(f)
    for m, F in P.items(): k.mesh(vs, F, m, True)
def heli():
    k = Rakit('heli_badan'); telur(k)
    k.pipa([(-2.3, 0, 1.64), (-4.2, 0, 1.78), (-6.2, 0, 1.92)], .19, 'badan', 14); k.pipa([(-3.4, 0, 1.72), (-3.8, 0, 1.75)], .205, 'emas', 14, False)
    for z0, z1, x1 in ((1.9, 3.05, -6.75), (1.85, 1.25, -6.45)): k.mesh([(-5.75, y, z0) for y in (.05, -.05)] + [(-6.35, y, z0) for y in (.05, -.05)] + [(x1 - .30, y, z1) for y in (.02, -.02)] + [(x1 + .18, y, z1) for y in (.02, -.02)], [(0, 2, 4, 6), (1, 7, 5, 3), (0, 6, 7, 1), (6, 4, 5, 7), (2, 3, 5, 4)], 'putih')
    k.kotak((-5.3, 0, 1.86), (.42, 2.0, .05), 'badan', bevel=.02); [k.kotak((-5.35, s * 1.0, 1.95), (.55, .04, .36), 'putih', bevel=.015) for s in (1, -1)]
    k.kotak((-.45, 0, 2.38), (1.9, .74, .42), 'badan', bevel=.14); k.kotak((.42, 0, 2.38), (.12, .52, .22), 'hitam', bevel=.03); [k.pipa([(-1.2, s * .30, 2.42), (-1.75, s * .40, 2.50)], .10, 'mesin', 10) for s in (1, -1)]
    k.pipa([(-.35, 0, 2.5), (-.35, 0, 2.98)], .075, 'krom', 10)
    for s in (1, -1):   # rangka pendarat
        k.pipa([(2.0, s * 1.02, .14), (1.75, s * 1.05, .04), (-1.5, s * 1.05, .04), (-1.7, s * 1.05, .06)], .042, 'hitam', 8)
        for x in (1.0, -.8): k.pipa([(x, s * .55, .62), (x, s * .92, .40), (x, s * 1.05, .05)], .034, 'hitam', 8)
        k.kotak((.35, s * .925, 1.15), (.02, .012, 1.05), 'hitam'); k.kotak((-.55, s * .905, 1.15), (.02, .012, 1.05), 'hitam'); k.kotak((-.15, s * .945, 1.12), (.14, .02, .035), 'krom')
    k.kotak((1.55, 0, .33), (.22, .26, .16), 'hitam', bevel=.04); k.putar([(.001, -.10), (.15, -.10), (.17, .06), (.10, .12), (.001, .12)], 'hitam', 14, Matrix.Translation((1.75, 0, .22)) @ Matrix.Rotation(-.9, 4, 'Y')); return k
def baling():
    k = Rakit('heli_baling'); k.putar([(.001, -.06), (.16, -.06), (.18, .02), (.08, .10), (.001, .11)], 'mesin', 12)
    for i in range(4):
        R = Matrix.Rotation(i * math.pi / 2, 4, 'Z'); k.kotak(R @ Vector((.40, 0, .02)), (.60, .10, .05), 'mesin', R, bevel=.01); k.kotak(R @ Vector((2.65, 0, .02)), (4.0, .24, .025), 'hitam', R @ Matrix.Rotation(.08, 4, 'X')); k.kotak(R @ Vector((4.55, 0, .02)), (.22, .242, .027), 'emas', R @ Matrix.Rotation(.08, 4, 'X'))
    return k
def ekor():
    k = Rakit('heli_ekor'); k.kotak((0, 0, 0), (.12, .10, .12), 'mesin', bevel=.02)
    for i in range(2): k.kotak((0, .02, (.42, -.42)[i]), (.12, .02, .72), 'hitam'); k.kotak((0, .02, (.74, -.74)[i]), (.122, .022, .10), 'merah_plastik')
    return k
if __name__ == '__main__':
    a = sys.argv[1:]; bersih(); O = [f().jadi(sudut=40) for f in (heli, baling, ekor)]; print({o.name: sum(len(q.vertices) - 2 for q in o.data.polygons) for o in O})
    if a[0] == 'lihat': O[1].location = (-.35, 0, 2.98); O[2].location = (-6.35, .16, 1.98); bpy.ops.mesh.primitive_plane_add(size=80); foto(a[1], (8.5, -8.6, 3.4), (-1.2, 0, 1.4), 1100, 640, hdr=os.path.dirname(os.path.abspath(__file__)) + '/../aset/langit_siang.hdr', contoh=12)
    else:
        for o in O:
            for q in O: q.hide_render = q is not o
            ao([o], 1.1, 24, .8)
        for q in O: q.hide_render = False
        simpan('heli', O)
