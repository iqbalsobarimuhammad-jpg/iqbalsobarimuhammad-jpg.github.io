"""Perabot jalan: lampu hias, lampu jalan, bola beton, pembatas, bangku, tempat sampah, tiang listrik, rambu, gerobak."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from bantu import *
WARNA.update({'putih': ((.78, .77, .72), 0, .4, 0), 'emas': ((.62, .36, .06), .7, .32, 0), 'lampu_hangat': ((1, .82, .5), 0, .3, 1), 'lampu_putih': ((.95, .95, 1), 0, .3, 1), 'beton': ((.55, .53, .49), 0, .8, 0), 'merah_plastik': ((.75, .05, .03), 0, .38, 0), 'kuning': ((.85, .55, .02), 0, .45, 0), 'hitam': ((.02, .02, .02), 0, .5, 0), 'hijau': ((.02, .30, .08), 0, .5, 0), 'kayu': ((.16, .06, .035), 0, .4, 0), 'galvanis': ((.42, .44, .45), .8, .45, 0), 'tiang': ((.10, .10, .10), .3, .6, 0), 'biru': ((.02, .12, .50), 0, .45, 0), 'rambu_merah': ((.7, .01, .01), 0, .4, 0), 'rambu_putih': ((.9, .9, .9), 0, .4, 0), 'terpal': ((.75, .10, .05), 0, .7, 0), 'kaca_bening': ((.3, .36, .38), 0, .08, 0)})
def lampu_hias():
    k = Rakit('lampu_hias'); k.putar([(.17, 0), (.17, .12), (.11, .2), (.13, .42), (.08, .55), (.06, .62), (.055, 2.6), (.075, 2.64), (.075, 2.74), (.05, 2.8), (.045, 3.6), (.06, 3.65), (.03, 3.72)], 'putih', 12)
    for z, r in ((.32, .14), (.60, .09), (1.6, .068), (2.70, .085), (3.62, .07)): k.putar([(r * .8, z - .04), (r, z), (r * .8, z + .04)], 'emas', 12)
    def bohlam(x, y, z):
        T = Matrix.Translation((x, y, z)); k.putar([(.001, .0), (.05, .03), (.085, .12), (.09, .20), (.075, .25)], 'lampu_hangat', 12, T); k.putar([(.10, .24), (.095, .29), (.05, .33), (.02, .40), (.001, .42)], 'emas', 12, T)
    for i in range(4):
        a = math.pi / 2 * i; c, s = math.cos(a), math.sin(a); P = [(.0, 3.05), (.16, 3.12), (.30, 3.34), (.46, 3.42), (.58, 3.32), (.60, 3.16)]
        k.pipa([(x * c, x * s, z) for x, z in P], .017, 'putih', 6); sp = [(.10 + .10 * math.cos(t) * (1 - t / 9), 3.30 + .10 * math.sin(t) * (1 - t / 9)) for t in [j * .7 for j in range(10)]]
        k.pipa([((x + .12) * c, (x + .12) * s, z - .02) for x, z in sp], .012, 'emas', 5); bohlam(.60 * c, .60 * s, 2.76)
    T = Matrix.Translation((0, 0, 3.72)); k.putar([(.05, 0), (.09, .06), (.095, .15), (.05, .25), (.001, .28)], 'lampu_hangat', 12, T); k.putar([(.03, .26), (.001, .38)], 'emas', 8, T); return k.jadi()
def lampu_jalan():
    k = Rakit('lampu_jalan'); k.pipa([(0, 0, 0), (0, 0, 4), (0, 0, 8.2)], [.10, .08, .06], 'galvanis', 10)
    for s in (1, -1): k.pipa([(0, 0, 8.0), (s * .35, 0, 8.8), (s * 1.1, 0, 9.25), (s * 2.0, 0, 9.35)], .035, 'galvanis', 8); k.kotak((s * 2.25, 0, 9.35), (.62, .26, .1), 'galvanis', bevel=.03); k.kotak((s * 2.27, 0, 9.292), (.46, .2, .02), 'lampu_putih')
    k.kotak((0, 0, .1), (.36, .36, .2), 'beton'); return k.jadi()
def bola():
    k = Rakit('bola'); k.putar([(.001, .0), (.16, .02)] + [(.27 * math.sin(t), .29 - .27 * math.cos(t)) for t in [.7 + 2.44 * i / 9 for i in range(10)]], 'putih', 18); return k.jadi()
def pembatas():
    k = Rakit('pembatas'); P = [(-.24, 0), (-.24, .16), (-.12, .42), (-.09, .86), (.09, .86), (.12, .42), (.24, .16), (.24, 0)]; L = .62
    vs = [(x, y, z) for x in (-L, L) for y, z in P]; k.mesh(vs, [(i, i + 1, i + 9, i + 8)[::-1] for i in range(7)] + [tuple(range(8)), tuple(range(8, 16))[::-1]], 'merah_plastik')
    for s in (1, -1):
        k.kotak((0, s * .105, .66), (.5, .012, .13), 'kuning')
        for i in range(4): k.kotak((-.18 + i * .12, s * .113, .66), (.05, .008, .12), 'hitam', Matrix.Rotation(.5, 4, 'Y'))
        for x in (-.4, .4): k.kotak((x, s * .19, .2), (.12, .05, .22), 'merah_plastik', Matrix.Rotation(s * .4, 4, 'X'))
    return k.jadi()
def bangku():
    k = Rakit('bangku')
    for i in range(6): k.kotak((0, -.40 + i * .16, .44), (1.8, .14, .05), 'kayu', bevel=.008)
    for x in (-.8, .8):
        for y in (-.4, .4): k.kotak((x, y, .21), (.06, .06, .42), 'hitam')
        k.kotak((x, 0, .05), (.06, .8, .05), 'hitam')
    k.kotak((0, .4, .38), (1.6, .05, .05), 'hitam'); k.kotak((0, -.4, .38), (1.6, .05, .05), 'hitam'); return k.jadi()
def sampah():
    k = Rakit('sampah'); k.kotak((0, 0, .48), (.62, .52, .78), 'hijau', Matrix.Rotation(math.pi, 4, 'X'), .82, .02); k.kotak((0, 0, .91), (.68, .58, .09), 'hijau', bevel=.03); k.kotak((0, -.262, .56), (.22, .012, .22), 'putih')
    for x in (-.2, .2): k.putar([(.08, -.03), (.08, .03)], 'hitam', 10, Matrix.Translation((x, .22, .08)) @ Matrix.Rotation(math.pi / 2, 4, 'Y'), tutup=True)
    return k.jadi()
def tiang_listrik():
    k = Rakit('tiang_listrik'); k.pipa([(0, 0, 0), (0, 0, 9.5)], [.15, .09], 'tiang', 10)
    for z in (9.1, 8.3): k.kotak((0, 0, z), (.09, 1.9, .09), 'tiang'); [k.putar([(.04, 0), (.055, .07), (.03, .14)], 'putih', 8, Matrix.Translation((0, y, z + .05)), tutup=True) for y in (-.85, -.4, .4, .85)]
    k.putar([(.26, 0), (.28, .05), (.28, .75), (.24, .8)], 'galvanis', 12, Matrix.Translation((.38, 0, 7.0)), tutup=True); k.kotak((.14, 0, 2.4), (.18, .3, .5), 'galvanis'); return k.jadi()
def bollard():
    k = Rakit('bollard'); k.putar([(.09, 0), (.09, .72), (.10, .74), (.10, .80), (.001, .84)], 'hitam', 12); [k.putar([(.092, z), (.092, z + .05)], 'rambu_putih', 12) for z in (.45, .55, .65)]; return k.jadi()
def rambu(nama, jenis):
    k = Rakit(nama); k.pipa([(0, 0, 0), (0, 0, 2.6)], .03, 'galvanis', 8); T = Matrix.Translation((.035, 0, 2.35)) @ Matrix.Rotation(math.pi / 2, 4, 'Y')
    k.putar([(.32, 0), (.32, .015), (.001, .015)], 'rambu_merah', 24, T); k.putar([(.001, 0), (.32, 0)], 'galvanis', 24, T)
    if jenis == 'larang': k.kotak((.056, 0, 2.35), (.006, .46, .10), 'rambu_putih')
    else:
        k.putar([(.255, .018), (.001, .018)], 'rambu_putih', 24, T); k.kotak((.058, -.06, 2.35), (.006, .055, .3), 'hitam'); k.kotak((.058, .03, 2.46), (.006, .14, .05), 'hitam'); k.kotak((.058, .03, 2.34), (.006, .14, .05), 'hitam'); k.kotak((.058, .085, 2.40), (.006, .05, .13), 'hitam'); k.kotak((.062, 0, 2.35), (.006, .52, .06), 'rambu_merah', Matrix.Rotation(math.pi / 4, 4, 'X'))
    return k.jadi()
def gerobak():
    k = Rakit('gerobak'); k.kotak((0, 0, .72), (1.5, .72, .5), 'biru', bevel=.01); k.kotak((0, 0, .99), (1.6, .8, .04), 'galvanis'); k.kotak((-.3, 0, 1.28), (.85, .66, .55), 'kaca_bening')
    for x in (-.74, .74):
        for y in (-.35, .35): k.kotak((x, y, 1.45), (.04, .04, .95), 'kayu')
    k.mesh([(-.95, -.65, 1.9), (.95, -.65, 1.9), (.95, .65, 1.9), (-.95, .65, 1.9), (-.7, 0, 2.2), (.7, 0, 2.2)], [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4), (3, 2, 1, 0)], 'terpal')
    for y in (-.4, .4): k.putar([(.30, -.025), (.32, 0), (.30, .025), (.26, .02), (.26, -.02), (.30, -.025)], 'ban', 18, Matrix.Translation((.2, y, .32)) @ Matrix.Rotation(math.pi / 2, 4, 'X')); k.kotak((.2, y, .32), (.5, .02, .04), 'galvanis'); k.kotak((.2, y, .32), (.04, .02, .5), 'galvanis')
    k.kotak((-.65, 0, .22), (.06, .6, .44), 'kayu'); k.pipa([(.75, -.3, .9), (1.1, -.3, .95), (1.1, .3, .95), (.75, .3, .9)], .02, 'kayu'); k.kotak((.0, 0, 1.86), (1.0, .06, .05), 'lampu_putih'); return k.jadi()
if __name__ == '__main__':
    bersih(); o = [lampu_hias(), lampu_jalan(), bola(), pembatas(), bangku(), sampah(), tiang_listrik(), bollard(), rambu('rambu_larang', 'larang'), rambu('rambu_parkir', 'parkir'), gerobak()]; ao(o, .6, 16); simpan('perabot', o)
    if sys.argv[-1].endswith('.jpg'):
        for i, q in enumerate(o): q.location.y = (i - 5) * 1.7
        o[1].location.x = o[6].location.x = -2; bpy.ops.mesh.primitive_plane_add(size=200); foto(sys.argv[-1], (13, 0, 2.5), (0, 0, 1.6), 1300, 520, hdr=__import__('os').path.dirname(__import__('os').path.abspath(__file__)) + '/../aset/langit_siang.hdr', fokus=26, contoh=16)
