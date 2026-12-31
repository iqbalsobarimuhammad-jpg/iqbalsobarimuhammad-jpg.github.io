"""Perahu nelayan bercadik dan speedboat. Haluan ke +X, titik nol di garis air, tengah kapal.
blend/bin/python alat/perahu.py ekspor | lihat <f.jpg>"""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from panel import *
WARNA.update({'biru': ((.03, .16, .46), 0, .4, 0), 'kuning': ((.85, .55, .04), 0, .4, 0), 'putih': ((.84, .85, .84), 0, .35, 0), 'kayu': ((.30, .17, .08), 0, .7, 0), 'bambu': ((.62, .47, .22), 0, .55, 0), 'hitam': ((.02, .02, .022), 0, .5, 0)})
def lambung(k, L, lebar, lunas, sisi, lantai, haluan, buritan, C, tebal=.06, naik=.55, nb=22, lancip=1.9, papak=False):
    """C = bahan per jalur luar dari lunas ke bibir. papak: buritan datar"""
    st = []
    for i in range(nb + 1):
        t = i / nb; x = -L / 2 + L * t; f = max(0., 1 - ((t - .40) / .60) ** lancip) if t > .40 else (1 if papak else max(0., 1 - ((.40 - t) / .40) ** 2.4) ** .8)
        if papak and t < .4: f = .86 + .14 * (t / .4)
        b = max(lebar * f ** .75, .025); h = sisi + haluan * max(0, (t - .5) / .5) ** 2.2 + buritan * max(0, (.4 - t) / .4) ** 2; q = -lunas * (1 - (max(0, (t - .62) / .38)) ** 2.4) if papak else -lunas * (1 - abs(2 * t - .95) ** 3.2)
        q = min(q + max(0, (t - .9) / .1) * .2, h - .15); st.append((x, b, h, q))
    n = len(C); V = []; F = [[] for _ in C]
    for x, b, h, q in st:
        P = [(0, q)] + [(b * (1 - (1 - (j / n)) ** (2.2 if not papak else 1.7)), q + (h - q) * (j / n) ** naik ** .5 if False else q + (h - q) * (j / n) ** 1.25) for j in range(1, n + 1)]; V.append(P)
    for s in (1, -1):
        for j in range(n):
            vs = [(st[i][0], s * V[i][a][0], V[i][a][1]) for i in range(nb + 1) for a in (j, j + 1)]; fs = [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1)[::-s] for i in range(nb)]; k.mesh(vs, fs, C[j], True)
        g = lambda i, a, z: (st[i][0], s * max(st[i][1] - a, 0), z); I = [i for i in range(nb + 1) if st[i][1] > tebal * 1.3]
        def pita(A, B, m): k.mesh([p for q in zip(A, B) for p in q], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1)[::s] for i in range(len(A) - 1)], m)
        pita([g(i, 0, st[i][2]) for i in range(nb + 1)], [g(i, tebal, st[i][2]) for i in range(nb + 1)], 'kayu' if not papak else 'putih'); fl = lambda i: max(lantai, st[i][3] + .12); pita([g(i, tebal, st[i][2]) for i in I], [g(i, tebal + .04, fl(i)) for i in I], 'putih'); pita([g(i, tebal + .04, fl(i)) for i in I], [(st[i][0], 0, fl(i)) for i in I], 'kayu' if not papak else 'krem')
    if papak: x, b, h, q = st[0]; k.mesh([(x, s * p[0], p[1]) for s in (1,) for p in V[0]] + [(x, -p[0], p[1]) for p in V[0][:0:-1]], [tuple(range(2 * n + 1))], C[-1]); k.kotak((x + .05, 0, (h + lantai) / 2), (.08, 2 * b - .1, h - lantai), 'putih')
    return st
def kemudi(k, x, f, meja='putih'):   # tempat duduk dan setir pas dengan gerak Setir_mobil: lantai f, duduk di x
    z = f - .30; C = Vector((x + .385, 0, z + .945)); T = Matrix.Rotation(-(math.pi / 2 - .42), 4, 'Y'); n = 22
    k.pipa([C + T @ Vector((math.cos(a) * .185, math.sin(a) * .185, 0)) for a in np.linspace(0, 2 * math.pi, n + 1)], .016, 'hitam', 7, False); [k.pipa([C, C + T @ Vector((math.cos(a) * .18, math.sin(a) * .18, 0))], .011, 'krom', 5) for a in (0, 2.1, 4.2)]
    k.pipa([C, C + T @ Vector((0, 0, -.30))], .025, 'hitam', 8); k.kotak((x + .72, 0, z + .74), (.26, .74, .92), meja, bevel=.04); k.kotak((x + .70, 0, z + 1.20), (.30, .78, .05), 'hitam', Matrix.Rotation(.25, 4, 'Y'), bevel=.015)
    k.kotak((x - .02, 0, z + .43), (.46, .56, .20), 'jok', bevel=.05); k.kotak((x - .27, 0, z + .80), (.10, .54, .58), 'jok', Matrix.Rotation(-.18, 4, 'Y'), bevel=.045); k.kotak((x - .02, 0, z + .32), (.36, .44, .10), 'hitam')
def tempel(k, x, z):   # mesin tempel di buritan
    k.kotak((x, 0, z + .28), (.36, .30, .42), 'hitam', bevel=.07); k.kotak((x, 0, z + .12), (.37, .31, .06), 'putih', bevel=.02); k.kotak((x, 0, z - .30), (.16, .10, .78), 'mesin', bevel=.03); k.kotak((x + .16, 0, z + .02), (.16, .24, .16), 'mesin', bevel=.02); k.kotak((x, 0, z - .52), (.44, .20, .03), 'mesin', bevel=.01)
    k.putar([(.001, -.16), (.05, -.10), (.055, .10), (.001, .16)], 'mesin', 10, Matrix.Translation((x, 0, z - .66)) @ Matrix.Rotation(math.pi / 2, 4, 'Y')); [k.kotak((x - .17, .10 * math.cos(a), z - .66 + .10 * math.sin(a)), (.012, .07, .17), 'krom', Matrix.Rotation(a, 4, 'X') @ Matrix.Rotation(.5, 4, 'Z')) for a in (0, 2.09, 4.19)]
def nelayan():
    k = Rakit('perahu_nelayan'); st = lambung(k, 8.6, .80, .42, .52, .10, .78, .42, ['biru', 'biru', 'putih', 'kuning', 'cat', 'cat'], .05)
    for x in (-1.9, 1.7):   # cadik: gandar melengkung dan pelampung bambu
        for s in (1, -1): k.pipa([(x, 0, .66), (x, s * .85, .70), (x, s * 1.7, .60), (x, s * 2.25, .28), (x, s * 2.4, .06)], [.045, .045, .04, .035, .03], 'bambu', 7)
    for s in (1, -1): k.pipa([(-3.3, s * 2.4, .10), (-2.4, s * 2.4, .03), (2.2, s * 2.4, .03), (3.3, s * 2.4, .16), (3.7, s * 2.4, .34)], [.05, .07, .07, .06, .03], 'bambu', 8)
    for x in (2.45, -3.0): k.kotak((x, 0, .47), (.30, .84 if x > 0 else .70, .045), 'kayu', bevel=.01)
    kemudi(k, -1.05, .10, 'biru')
    for x in (-2.0, .85): [k.pipa([(x, s * .62, .45), (x, s * .60, 2.12)], .026, 'bambu', 7) for s in (1, -1)]   # tenda terpal
    for i in range(8):
        a0, a1 = -1 + i / 4, -1 + (i + 1) / 4; z = lambda a: 2.30 - .20 * a * a; vs = [(-2.25, a0 * .86, z(a0)), (1.1, a0 * .86, z(a0)), (1.1, a1 * .86, z(a1)), (-2.25, a1 * .86, z(a1))]; k.mesh(vs, [(0, 1, 2, 3)], ('biru', 'jingga')[i % 2]); k.mesh([(x, y, h - .015) for x, y, h in vs], [(3, 2, 1, 0)], 'putih')
    tempel(k, -4.05, .60); k.kotak((1.55, .0, .28), (.62, .64, .36), "jingga", bevel=.03); k.kotak((1.55, 0, .475), (.66, .68, .05), "putih", bevel=.02)   # peti ikan
    for i in range(3): k.putar([(.10, 0), (.12, .05), (.12, .12), (.09, .18), (.001, .20)], ('merah_plastik', 'kuning', 'hijau_muda')[i], 10, Matrix.Translation((3.0 + i * .1, -.2 + i * .2, .36)))
    k.pipa([(3.5, 0, .9), (3.5, 0, 1.75)], .018, 'bambu', 6); k.mesh([(3.5, .005, 1.72), (3.5, .005, 1.42), (3.02, .005, 1.45), (3.02, .005, 1.69), (3.5, -.005, 1.72), (3.5, -.005, 1.42), (3.02, -.005, 1.45), (3.02, -.005, 1.69)], [(0, 1, 2, 3), (7, 6, 5, 4)], 'merah_plastik'); return k
def cepat():
    k = Rakit('perahu_cepat'); lambung(k, 6.4, 1.06, .38, .62, .06, .34, 0, ['putih', 'putih', 'strip', 'cat', 'cat'], .10, papak=True, lancip=2.3)
    kemudi(k, -.55, .06)
    # geladak depan dan kaca
    k.mesh([(.75, -.93, .70), (.75, .93, .70), (1.7, .84, .82), (1.7, -.84, .82), (2.6, .46, .95), (2.6, -.46, .95), (3.12, .05, 1.0), (3.12, -.05, 1.0)], [(0, 3, 2, 1), (3, 5, 4, 2), (5, 7, 6, 4)], 'putih'); k.kotak((.76, 0, .40), (.05, 1.84, .62), 'putih')
    for a, b in (((.72, -.92), (.98, -.45)), ((.98, -.45), (.98, .45)), ((.98, .45), (.72, .92))): k.mesh([(a[0], a[1], .70), (b[0], b[1], .72), (b[0] - .22, b[1] * .95, 1.18), (a[0] - .22, a[1] * .95, 1.12)], [(0, 1, 2, 3), (3, 2, 1, 0)], 'kaca'); k.pipa([(a[0] - .22, a[1] * .95, 1.12 if abs(a[1]) > .6 else 1.18), (b[0] - .22, b[1] * .95, 1.12 if abs(b[1]) > .6 else 1.18)], .014, 'krom', 6)
    k.kotak((-1.75, 0, .26), (.55, 1.55, .36), 'jok', bevel=.06); k.kotak((-2.06, 0, .62), (.13, 1.55, .46), 'jok', Matrix.Rotation(-.15, 4, 'Y'), bevel=.05); tempel(k, -3.36, .66)
    for s in (1, -1): k.pipa([(1.0, s * .88, .74), (1.05, s * .86, .98), (2.0, s * .72, 1.08), (2.95, s * .20, 1.24), (3.1, 0, 1.26)], .015, 'krom', 7)
    return k
if __name__ == '__main__':
    a = sys.argv[1:]; bersih(); O = [f().jadi(sudut=40) for f in (nelayan, cepat)]; print({o.name: sum(len(q.vertices) - 2 for q in o.data.polygons) for o in O})
    if a[0] == 'lihat': O[1].location = (0, 6.2, 0); bpy.ops.mesh.primitive_plane_add(size=80); foto(a[1], (8.5, -8.0, 4.2), (0, 2.4, .3), 1100, 640, hdr=os.path.dirname(os.path.abspath(__file__)) + '/../aset/langit_siang.hdr', contoh=12)
    else:
        for o in O:
            for q in O: q.hide_render = q is not o
            ao([o], 1.1, 24, .8)
        for q in O: q.hide_render = False
        simpan('perahu', O)
