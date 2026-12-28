"""Menara Landmark: gundukan tangga + taman, tiang bawah, rangka baja bersirip 7 tingkat, atap payung."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from bantu import *
WARNA.update({'baja': ((.20, .26, .29), .35, .42, 0), 'beton_abu': ((.42, .47, .50), 0, .6, 0), 'atap_putih': ((.78, .80, .81), .1, .35, 0), 'panel': ((.16, .18, .19), .4, .3, 0), 'tangga': ((.13, .13, .135), 0, .7, 0), 'daun': ((.10, .22, .04), 0, .8, 0), 'daun_merah': ((.20, .03, .05), 0, .8, 0), 'bata': ((.30, .17, .11), 0, .8, 0), 'lantai_ketupat': ((.45, .33, .25), 0, .7, 0), 'kerb_hitam': ((.02, .02, .02), 0, .6, 0), 'kerb_putih': ((.8, .8, .78), 0, .6, 0), 'kaca_baja': ((.03, .05, .06), 0, .1, 0)})
pol = lambda r, a, z: (r * math.cos(a), r * math.sin(a), z)
def busur(k, r0, z0, r1, z1, a0, a1, m, n=6, tebal=None):
    vs = []; fs = []
    for i in range(n + 1): a = a0 + (a1 - a0) * i / n; vs += [pol(r0, a, z0), pol(r1, a, z1)]
    fs = [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)]
    return k.mesh(vs, [f[::-1] for f in fs], m)
def gundukan():
    k = Rakit('gundukan'); R = 13.0; N = 72
    for i in range(N):   # kerb belang
        a0, a1 = 2 * math.pi * i / N, 2 * math.pi * (i + 1) / N; m = 'kerb_putih' if (i // 1) % 2 else 'kerb_hitam'
        busur(k, R + .04, 0, R, .38, a0, a1, m, 1); busur(k, R, .38, R - .32, .38, a0, a1, m, 1)
    busur(k, R - .32, .38, 11.2, .42, 0, 2 * math.pi, 'lantai_ketupat', 72)
    r0, r1, z1 = 11.2, 5.3, 3.6; seg = 2 * math.pi / 16; langkah = 15
    for s in range(16):
        a0 = s * seg - seg * .5; a1 = a0 + seg
        if s % 2 == 0:   # tangga
            for j in range(langkah):
                ra = r0 + (r1 - r0) * j / langkah; rb = r0 + (r1 - r0) * (j + 1) / langkah; za = .42 + (z1 - .42) * j / langkah; zb = .42 + (z1 - .42) * (j + 1) / langkah
                busur(k, ra, za, ra, zb, a0 + .02, a1 - .02, 'tangga', 3); busur(k, ra, zb, rb, zb, a0 + .02, a1 - .02, 'tangga', 3)
        else:            # petak taman miring
            m = 'daun' if s % 4 == 1 else 'daun_merah'; lain = 'daun_merah' if m == 'daun' else 'daun'
            busur(k, r0, .42, r0, 1.0, a0, a1, 'bata', 4); busur(k, r0, 1.0, r0 - .25, 1.0, a0, a1, 'bata', 4)
            for u0, u1, mm in ((.04, .34, lain), (.34, 1, m)):
                busur(k, r0 + (r1 - r0) * u0, 1.0 + (z1 - .9) * u0, r0 + (r1 - r0) * u1, 1.0 + (z1 - .9) * u1, a0 + .012, a1 - .012, mm, 5)
        for a in (a0, a1):   # dinding samping petak
            k.mesh([pol(r0, a, .4), pol(r1, a, .4), pol(r1, a, z1 + .1), pol(r0, a, 1.0)], [(0, 1, 2, 3), (3, 2, 1, 0)], 'bata')
    busur(k, r1, z1, .01, z1, 0, 2 * math.pi, 'beton_abu', 32); return k.jadi(sudut=None)
def menara():
    k = Rakit('menara'); z0 = 3.6; n = 8
    A = [2 * math.pi * (i + .5) / n for i in range(n)]
    for a in A:   # tiang bawah
        T = Matrix.Translation(pol(4.6, a, z0)) @ Matrix.Rotation(a, 4, 'Z')
        k.putar([(.46, 0), (.46, 4.7), (.52, 4.72), (.52, 5.0), (.40, 5.02), (.001, 5.02)], 'beton_abu', 14, T)
        k.putar([(.44, 0), (.44, .5)], 'baja', 12, Matrix.Translation(pol(2.9, a, z0)))
    def cincin(r, z, t, l, m='baja', n2=n, geser=.5):
        for i in range(n2):
            a, b = 2 * math.pi * (i + geser) / n2, 2 * math.pi * (i + 1 + geser) / n2; p, q = Vector(pol(r, a, z)), Vector(pol(r, b, z)); d = q - p
            k.kotak((p + q) / 2, (d.length + t * .3, t, l), m, Matrix.Rotation(math.atan2(d.y, d.x), 4, 'Z'))
    cincin(4.6, z0 + 3.55, .34, .42, 'beton_abu'); cincin(4.6, z0 + 4.4, .34, .42, 'beton_abu')
    for a in A[::1]: k.kotak(pol(3.7, a, z0 + 4.4), (1.9, .26, .36), 'beton_abu', Matrix.Rotation(a, 4, 'Z'))
    zb, zt, tk = z0 + 4.2, z0 + 20.6, 7; h = (zt - zb) / (tk + .6)
    for a in A:
        T = Matrix.Rotation(a, 4, 'Z'); k.kotak(Vector(pol(2.75, a, (z0 + zt) / 2)), (.34, .30, zt - z0), 'baja', T)
        for s in (-1, 1): k.kotak(Vector(pol(2.75, a, (z0 + zt) / 2)) + T @ Vector((0, s * .16, 0)), (.42, .05, zt - z0), 'baja', T)
    for j in range(tk + 1):
        z = zb + h * j; cincin(2.7, z, .2, .30); cincin(1.55, z, .12, .2)
        busur(k, 2.6, z + .16, 1.6, z + .16, 0, 2 * math.pi, 'panel', 8); busur(k, 1.6, z + .1, 2.6, z + .1, 0, 2 * math.pi, 'panel', 8)
        if j < tk:
            cincin(2.62, z + 1.05, .04, .05); cincin(2.62, z + .65, .03, .03)
            for i in range(0, n, 2):   # silang + tangga dalam
                p, q = Vector(pol(2.6, A[i], z + .2)), Vector(pol(2.6, A[(i + 1) % n], z + h - .15)); k.pipa([p, q], .05, 'baja', 5)
            a = j * math.pi / 2; k.kotak(pol(.9, a, z + h / 2), (.8, 2.0, .1), 'tangga', Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(math.atan2(h, 2.0), 4, 'X'))
            for i, a in enumerate(A):   # sirip miring ke luar-atas
                L = 3.15 + .05 * j; T = Matrix.Translation(pol(2.75, a, z + .25)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(-math.radians(46), 4, 'Y')
                k.kotak(T @ Vector((L / 2, 0, .17)), (L, .40, .05), 'baja', T.to_3x3().to_4x4()); k.kotak(T @ Vector((L / 2, 0, -.17)), (L, .40, .05), 'baja', T.to_3x3().to_4x4()); k.kotak(T @ Vector((L / 2, 0, 0)), (L, .07, .32), 'baja', T.to_3x3().to_4x4())
                k.kotak(T @ Vector((L, 0, 0)), (.05, .40, .39), 'baja', T.to_3x3().to_4x4())
    for i in range(24):   # payung
        a = 2 * math.pi * i / 24; k.pipa([pol(2.6, a, zt - 1.6), pol(3.6, a, zt - .2), pol(6.1, a, zt + 1.5)], .07 if i % 3 else .13, 'baja', 5)
    for r, z in ((3.6, zt - .2), (4.85, zt + .65), (6.1, zt + 1.5)): k.pipa([pol(r, 2 * math.pi * i / 32, z) for i in range(33)], .06, 'baja', 5, False)
    busur(k, 6.12, zt + 1.56, 3.62, zt - .12, 0, 2 * math.pi, 'panel', 32); busur(k, 3.62, zt - .1, 6.12, zt + 1.58, 0, 2 * math.pi, 'panel', 32)
    k.putar([(6.35, zt + 1.45), (6.4, zt + 1.75), (5.9, zt + 2.15), (4.4, zt + 2.6), (2.4, zt + 2.9), (.001, zt + 3.0)], 'atap_putih', 32); k.putar([(6.0, zt + 1.5), (6.35, zt + 1.45)], 'atap_putih', 32); k.pipa([(0, 0, zt + 3), (0, 0, zt + 5)], .03, 'baja', 5)
    return k.jadi(sudut=30)
if __name__ == '__main__':
    bersih(); g = gundukan(); m = menara(); ao([g, m], 2.0, 16); simpan('landmark', [g, m])
    if sys.argv[-1].endswith('.jpg'):
        bpy.ops.mesh.primitive_plane_add(size=200); foto(sys.argv[-1], (24, 15, 2.2), (0, 0, 13), 620, 1000, hdr=__import__('os').path.dirname(__import__('os').path.abspath(__file__)) + '/../aset/langit_siang.hdr', fokus=22, contoh=16)
