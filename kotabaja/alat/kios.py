"""Kios pinggir jalan, isinya, bilik ATM, rumah petak, dan papan DIJUAL. Muka menghadap +X, titik nol di tengah lantai.
blend/bin/python alat/kios.py ao | lihat <f.jpg> <nama,nama>"""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from panel import *
W, D, H = 2.2, 1.6, 2.95   # setengah lebar, setengah dalam, tinggi
def kios():
    """kotak bertembok tiga sisi, muka terbuka, lisplang papan nama, tenda miring"""
    k = Rakit('kios'); k.kotak((0, 0, .06), (2 * D + .1, 2 * W + .1, .12), 'beton', bevel=.012); k.kotak((-.02, 0, .127), (2 * D - .1, 2 * W - .1, .014), 'krem')
    k.kotak((-D + .06, 0, H / 2 + .1), (.12, 2 * W, H - .1), 'cat')
    for s in (1, -1): k.kotak((0, s * (W - .06), H / 2 + .1), (2 * D, .12, H - .1), 'cat'); k.kotak((D - .02, s * (W - .09), H / 2 + .1), (.14, .20, H - .1), 'strip', bevel=.012)
    k.kotak((0, 0, H + .10), (2 * D + .24, 2 * W + .2, .12), 'beton', bevel=.015); k.kotak((0, 0, H + .02), (2 * D - .1, 2 * W - .1, .05), 'putih')
    k.kotak((D + .10, 0, H + .02), (.10, 2 * W + .1, .74), 'strip', bevel=.012); k.kotak((D + .153, 0, H + .02), (.012, 2 * W - .06, .60), 'putih')   # papan nama
    for y in (-1.3, 0, 1.3): k.pipa([(D + .16, y, H + .45), (D + .42, y, H + .50)], .012, 'hitam', 6); k.kotak((D + .44, y, H + .47), (.12, .16, .05), 'hitam', bevel=.01); k.kotak((D + .44, y, H + .443), (.09, .13, .008), 'lampu_putih')
    n = 14   # tenda bergaris
    for i in range(n):
        y0 = -W + 2 * W * i / n; y1 = -W + 2 * W * (i + 1) / n; m = 'strip' if i % 2 else 'putih'; a = D + .06; b = D + 1.10; z0, z1 = H - .38, H - .72
        k.mesh([(a, y0, z0), (a, y1, z0), (b, y1, z1), (b, y0, z1), (b, y0, z1 - .15), (b, (y0 + y1) / 2, z1 - .19), (b, y1, z1 - .15)], [(0, 3, 2, 1), (3, 4, 5, 6, 2)], m); k.mesh([(a, y0, z0 - .015), (a, y1, z0 - .015), (b, y1, z1 - .015), (b, y0, z1 - .015), (b - .01, y0, z1 - .15), (b - .01, (y0 + y1) / 2, z1 - .19), (b - .01, y1, z1 - .15)], [(0, 1, 2, 3), (3, 2, 6, 5, 4)], m)
    for s in (1, -1): k.pipa([(D, s * (W - .04), H - .85), (D + 1.08, s * (W - .04), H - .74)], .014, 'mesin_t', 6)
    k.kotak((-.1, 0, H - .03), (.16, 1.3, .035), 'lampu_putih'); k.kotak((D - .02, W + .02, .9), (.16, .10, .24), 'mesin_t', bevel=.01)
    return k
def rolling():
    k = Rakit('rolling')
    for i in range(26): k.kotak((D - .10, 0, .18 + i * .092), (.018 + .012 * (i % 2), 2 * W - .30, .088), 'mesin_t', bevel=.006)
    k.kotak((D - .08, 0, .17), (.05, 2 * W - .32, .07), 'mesin'); [k.kotak((D - .04, s * 1.2, .24), (.05, .10, .08), 'kuning', bevel=.01) for s in (1, -1)]; return k
def meja(k, x=.70, y=0, l=2.3): k.kotak((x, y, .55), (.52, l, .86), 'strip', bevel=.012); k.kotak((x, y, 1.0), (.60, l + .06, .05), 'kayu', bevel=.012); k.kotak((x + .265, y, .62), (.012, l - .3, .5), 'putih'); k.kotak((x - .05, y + l / 2 - .35, 1.12), (.30, .34, .20), 'hitam', bevel=.02); k.kotak((x - .14, y + l / 2 - .35, 1.32), (.02, .30, .22), 'layar', Matrix.Rotation(-.2, 4, 'Y'))
WB = ['merah_plastik', 'biru', 'kuning', 'hijau_muda', 'jingga', 'putih', 'hitam', 'krem', 'kubah_muda', 'emas']
def isi_usaha():
    """rak barang di dinding belakang, meja kasir, kulkas minuman"""
    k = Rakit('isi_usaha'); meja(k, .75, -.75, 2.2); r = np.random.default_rng(4)
    for z in (.55, 1.05, 1.55, 2.05):
        k.kotak((-D + .32, -.35, z), (.38, 3.2, .03), 'galvanis'); y = -1.85
        while y < 1.15:
            w = r.uniform(.10, .24); h = r.uniform(.16, .36); m = WB[r.integers(len(WB))]
            for j in range(r.integers(1, 4)):
                if y + w > 1.2: y = 9; break
                k.kotak((-D + .34, y + w / 2, z + .015 + h / 2), (.26, w * .92, h), m, bevel=.01); y += w
    for y in (-1.95, 1.25): k.kotak((-D + .32, y, 1.15), (.38, .03, 2.1), 'galvanis')
    k.kotak((-D + .45, 1.68, 1.10), (.62, .66, 1.95), 'biru', bevel=.03); k.kotak((-D + .765, 1.68, 1.12), (.015, .54, 1.45), 'kaca_bening'); [[k.putar([(.03, 0), (.034, .02), (.034, .15), (.014, .19), (.014, .22), (.001, .22)], WB[(i + j) % 4], 8, Matrix.Translation((-D + .69, 1.46 + i * .11, .45 + j * .34))) for i in range(5)] for j in range(4)]; k.kotak((-D + .77, 1.68, 1.96), (.02, .56, .14), 'lampu_putih')
    return k
def isi_baju():
    """gantungan baju dua sisi, kaus dilipat di rak, cermin, meja kasir"""
    k = Rakit('isi_baju'); meja(k, .72, 1.25, 1.2); r = np.random.default_rng(9)
    def kaus(x, y, z, m, putar, s=1.):   # kaus tergantung: badan dan dua lengan
        P = [(-.23, 0), (.23, 0), (.24, .46), (.40, .36), (.45, .46), (.24, .66), (.09, .68), (0, .64), (-.09, .68), (-.24, .66), (-.45, .46), (-.40, .36), (-.24, .46)]; c, q = math.cos(putar), math.sin(putar); vs = []
        for t in (-.022, .022): vs += [(x + a * s * c - t * q, y + a * s * q + t * c, z + b * s) for a, b in P]
        n = len(P); k.mesh(vs, [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], m)
    for s in (-1,):
        k.pipa([(-1.2, s * 1.85, 1.75), (1.2, s * 1.85, 1.75)], .016, 'krom', 8); [k.pipa([(x, s * 1.85, 1.75), (x, s * 2.05, 1.75)], .012, 'krom', 6) for x in (-1.1, 1.1)]
        for i in range(15): kaus(-1.05 + i * .15, s * 1.85, 1.02, WB[r.integers(len(WB))], math.pi / 2 + r.uniform(-.08, .08), .92)
    k.kotak((-D + .14, -.2, 2.1), (.03, 3.2, .03), 'krom')
    for i, y in enumerate((-1.45, -.75, -.05, .65)): kaus(-D + .17, y, 1.38, ['hitam', 'merah_plastik', 'putih', 'biru'][i], math.pi / 2, 1.05)
    for z in (.45, .85): k.kotak((-D + .34, -.3, z), (.42, 2.9, .03), 'kayu'); [k.kotak((-D + .34, -1.55 + i * .36, z + .015 + h / 2), (.32, .30, h), WB[r.integers(len(WB))], bevel=.02) for i in range(8) for h in [r.uniform(.10, .24)]]
    [k.kotak((-D + .34, y, .5), (.42, .03, .78), 'kayu') for y in (-1.76, 1.16)]
    k.kotak((-D + .15, 1.62, 1.25), (.03, .62, 1.75), 'kayu', bevel=.01); k.kotak((-D + .17, 1.62, 1.25), (.012, .54, 1.66), 'cermin')
    k.pipa([(.55, -.55, .13), (.55, -.55, 1.30)], .018, 'krom', 8); k.putar([(.17, 0), (.17, .015), (.02, .03), (.001, .03)], 'krom', 16, Matrix.Translation((.55, -.55, .134))); [k.putar([(.105, 0), (.112, .01), (.10, .09), (.05, .115), (.001, .118)], m, 14, Matrix.Translation((.55 + a, -.55 + b, z))) for a, b, z, m in ((.16, 0, 1.0, 'merah_plastik'), (-.16, .02, 1.0, 'hitam'), (0, .16, 1.24, 'biru'), (0, -.16, .78, 'kuning'))]; k.pipa([(.39, -.55, 1.0), (.71, -.55, 1.0)], .008, 'krom', 6); k.pipa([(.55, -.71, .78), (.55, -.39, 1.24)], .008, 'krom', 6)
    return k
def isi_pangkas():
    """dua kursi pangkas menghadap cermin di dinding belakang"""
    k = Rakit('isi_pangkas')
    for y in (-.95, .75):
        k.kotak((-D + .14, y, 1.65), (.03, 1.1, 1.15), 'kayu', bevel=.01); k.kotak((-D + .16, y, 1.65), (.012, 1.0, 1.05), 'cermin'); k.kotak((-D + .30, y, .95), (.36, 1.2, .04), 'kayu', bevel=.01); k.kotak((-D + .17, y, 2.30), (.05, 1.0, .06), 'lampu_putih')
        for i, m in enumerate(('biru', 'putih', 'merah_plastik', 'hitam', 'hijau_muda')): k.putar([(.028, 0), (.03, .02), (.03, .13), (.012, .16), (.012, .20), (.001, .20)], m, 8, Matrix.Translation((-D + .28, y - .42 + i * .12, .97)))
        x = -.30; k.putar([(.26, .13), (.26, .16), (.05, .20), (.05, .42), (.001, .42)], 'krom', 18, Matrix.Translation((x, y, 0))); k.kotak((x, y, .52), (.52, .52, .14), 'jok', bevel=.04); k.kotak((x + .25, y, .92), (.12, .50, .72), 'jok', Matrix.Rotation(.16, 4, 'Y'), bevel=.04); k.kotak((x + .33, y, 1.36), (.09, .26, .16), 'jok', bevel=.03)
        for s in (1, -1): k.kotak((x - .02, y + s * .30, .74), (.42, .07, .05), 'jok', bevel=.015); k.pipa([(x - .1, y + s * .30, .56), (x - .1, y + s * .30, .72)], .015, 'krom', 6)
        k.kotak((x - .40, y, .30), (.10, .40, .03), 'krom', Matrix.Rotation(.4, 4, 'Y')); k.pipa([(x - .2, y, .45), (x - .40, y, .31)], .018, 'krom', 6)
    k.kotak((-.1, W - .42, .38), (1.7, .40, .06), 'kayu', bevel=.01); [k.kotak((x, W - .42, .24), (.05, .34, .24), 'hitam') for x in (-.8, .6)]
    for z in range(3): k.kotak((.95, -W + .20, 1.45 + z * .30), (.55, .02, .24), WB[z], bevel=.004)
    # tiang garis merah putih biru
    for i in range(9): k.putar([(.075, i * .07), (.075, i * .07 + .07)], ('merah_plastik', 'putih', 'biru')[i % 3], 16, Matrix.Translation((D + .16, W - .10, 1.35)))
    for z in (1.31, 1.98): k.putar([(.001, 0), (.10, 0), (.10, .04), (.001, .04)], 'krom', 16, Matrix.Translation((D + .16, W - .10, z)))
    return k
def atm():
    """bilik kaca satu orang dengan mesin di dalamnya"""
    k = Rakit('atm'); a, h = .95, 2.45; k.kotak((0, 0, .06), (2 * a + .1, 2 * a + .1, .12), 'granit', bevel=.012); k.kotak((-a + .04, 0, h / 2 + .1), (.08, 2 * a, h), 'cat')
    for s in (1, -1): k.kotak((-.35, s * (a - .03), h / 2 + .1), (1.2, .05, h), 'cat'); k.kotak((.60, s * (a - .03), h / 2 + .1), (.70, .015, h - .2), 'kaca_bening'); k.kotak((a - .03, s * (a - .03), h / 2 + .1), (.06, .06, h), 'galvanis')
    k.kotak((0, 0, h + .16), (2 * a + .14, 2 * a + .14, .12), 'putih', bevel=.01); k.kotak((a + .06, 0, h + .02), (.10, 2 * a + .1, .46), 'strip', bevel=.012); k.kotak((-.1, 0, h + .06), (.5, .9, .03), 'lampu_putih')
    k.kotak((-.55, 0, .82), (.62, .74, 1.40), 'boks', bevel=.03); k.kotak((-.50, 0, 1.72), (.56, .74, .44), 'strip', bevel=.03); k.kotak((-.235, 0, 1.36), (.03, .44, .30), 'hitam', Matrix.Rotation(-.18, 4, 'Y'), bevel=.01); k.kotak((-.219, 0, 1.363), (.012, .36, .24), 'layar', Matrix.Rotation(-.18, 4, 'Y')); k.kotak((-.17, 0, 1.09), (.26, .60, .05), 'mesin_t', Matrix.Rotation(.18, 4, 'Y'), bevel=.01)
    for i in range(12): k.kotak((-.20 + (i // 3) * .035, -.10 + (i % 3) * .045, 1.122 - (i // 3) * .006), (.026, .034, .012), 'galvanis')
    k.kotak((-.232, .24, 1.20), (.03, .12, .03), 'hitam'); k.kotak((-.232, 0, .92), (.02, .34, .05), 'hitam'); k.kotak((-.22, -.26, 1.20), (.02, .10, .10), 'lampu_putih'); return k
def petak():
    """rumah petak satu pintu: teras, pintu, jendela berteralis, atap genting miring"""
    k = Rakit('petak'); w, d, h = 2.4, 2.0, 2.75; k.kotak((.35, 0, .10), (2 * d + .9, 2 * w + .1, .20), 'beton', bevel=.012); k.kotak((d + .35, 0, .207), (.76, 2 * w, .012), 'krem')
    k.kotak((0, 0, h / 2 + .2), (2 * d, 2 * w, h), 'cat'); k.kotak((d + .005, 0, .42), (.03, 2 * w + .01, .46), 'strip')
    k.kotak((d + .02, -1.1, 1.24), (.06, .98, 2.10), 'kayu', bevel=.01); k.kotak((d + .045, -1.1, 1.22), (.05, .84, 1.98), 'strip', bevel=.01); [k.kotak((d + .072, -1.1, z), (.012, .60, .72), 'kayu', bevel=.02) for z in (.78, 1.66)]; k.kotak((d + .09, -.78, 1.22), (.05, .03, .12), 'krom', bevel=.006)
    k.kotak((d + .02, .85, 1.55), (.06, 1.42, 1.16), 'putih', bevel=.01); k.kotak((d + .05, .85, 1.55), (.012, 1.28, 1.02), 'kaca'); [k.pipa([(d + .075, .85 + i * .16, 1.04), (d + .075, .85 + i * .16, 2.06)], .008, 'hitam', 5) for i in range(-4, 5)]; [k.kotak((d + .075, .85, z), (.012, 1.36, .02), 'hitam') for z in (1.30, 1.80)]
    for s in (1, -1): k.pipa([(d + .85, s * (w - .15), .2), (d + .85, s * (w - .15), 2.62)], .05, 'putih', 10)
    # atap dua air: bubungan sejajar jalan
    zt, zp = h + .12, h + 1.15; X0, X1 = -d - .45, d + 1.05; xm = 0
    for (x0, z0), (x1, z1) in (((X0, zt - .02), (xm, zp)), ((xm, zp), (X1, zt - .16))):
        n = 15; L = math.hypot(x1 - x0, z1 - z0)
        for i in range(n):
            t0, t1 = i / n, (i + 1) / n; a = (x0 + (x1 - x0) * (t0 + t1) / 2, 0, z0 + (z1 - z0) * (t0 + t1) / 2); k.kotak((a[0], 0, a[2] + .035), (L / n + .02, 2 * w + .5, .05), 'bata' if i % 2 else 'jingga', Matrix.Rotation(-math.atan2(z1 - z0, x1 - x0) + (.05 if x1 > 0 else -.05), 4, 'Y'))
    for s in (1, -1): k.mesh([(-d, s * w, h + .19), (d, s * w, h + .19), (0, s * w, zp - .06)], [(0, 1, 2)[::s]], 'cat')
    k.pipa([(0, -w - .27, zp + .06), (0, w + .27, zp + .06)], .07, 'jingga', 8); k.kotak((d + .30, -.35, 2.60), (.14, .14, .10), 'lampu_hangat', bevel=.02); k.kotak((d + .03, 2.05, 1.7), (.05, .3, .36), 'mesin_t', bevel=.01)
    k.putar([(.14, 0), (.17, .22), (.19, .24), (.15, .24), (.14, .20), (.001, .20)], 'jingga', 12, Matrix.Translation((d + .6, 2.05, .21))); [k.kotak((d + .6 + math.cos(t) * .09, 2.05 + math.sin(t) * .09, .60), (.03, .10, .42), 'daun', Matrix.Rotation(t, 4, 'Z') @ Matrix.Rotation(.35, 4, 'Y')) for t in np.linspace(0, 5.5, 7)]
    return k
def papan():
    """papan DIJUAL dua tiang; tulisannya dipasang game"""
    k = Rakit('papan'); [k.kotak((0, s * .55, .75), (.06, .06, 1.5), 'kayu', bevel=.006) for s in (1, -1)]; k.kotak((.035, 0, 1.18), (.03, 1.36, .74), 'kuning', bevel=.006); k.kotak((.052, 0, 1.18), (.008, 1.26, .64), 'putih'); return k
def spbu():
    """pom bensin kecil: kanopi dua tiang, dua mesin pengisi di pulau tengah, bilik kasir, tiang papan harga. Jalur isi di x = +-2.5, sejajar jalan"""
    k = Rakit('spbu'); X, Y, H_ = 4.6, 6.2, 4.7; k.kotak((0, 0, .05), (2 * X + .6, 2 * Y + .6, .10), 'beton', bevel=.01)
    for s in (1, -1): k.kotak((s * 2.5, 0, .103), (.08, 9., .006), 'kuning'); [k.kotak((s * 2.5 + a * 1.35, 0, .103), (.07, 11., .006), 'putih') for a in (1, -1)]
    k.kotak((0, 0, .19), (1.0, 8.6, .18), 'beton', bevel=.03); [k.kotak((0, s * 4.32, .19), (1.02, .10, .20), 'kuning', bevel=.02) for s in (1, -1)]
    for s in (1, -1): k.kotak((0, s * 3.2, H_ / 2), (.34, .34, H_), 'putih', bevel=.02); k.kotak((0, s * 3.2, .85), (.37, .37, 1.1), 'strip', bevel=.02)
    k.kotak((0, 0, H_ + .28), (2 * X, 2 * Y, .56), 'putih', bevel=.03); k.kotak((0, 0, H_ - .01), (2 * X - .3, 2 * Y - .3, .03), 'krem')
    for a, b in (((X + .01, 0), (.05, 2 * Y + .04)), ((-X - .01, 0), (.05, 2 * Y + .04)), ((0, Y + .01), (2 * X + .04, .05)), ((0, -Y - .01), (2 * X + .04, .05))): k.kotak((*a, H_ + .28), (*b, .34), 'strip'); k.kotak((*a, H_ + .06), (b[0] + .01, b[1] + .01, .05), 'kuning')
    for x in (-2.5, 2.5): [k.kotak((x, y, H_ - .03), (.5, 1.1, .03), 'lampu_putih') for y in (-3.6, 0, 3.6)]
    for y in (-1.45, 1.45):   # mesin pengisi: dua muka, layar, tombol, dan dua selang tiap muka
        k.kotak((0, y, 1.06), (.52, .92, 1.56), 'putih', bevel=.04); k.kotak((0, y, .62), (.55, .95, .62), 'strip', bevel=.03); k.kotak((0, y, 1.98), (.46, 1.0, .30), 'strip', bevel=.04)
        for s in (1, -1):
            k.kotak((s * .265, y, 1.50), (.015, .66, .34), 'hitam', bevel=.01); k.kotak((s * .275, y, 1.52), (.008, .52, .20), 'layar'); [k.kotak((s * .275, y - .20 + i * .13, 1.25), (.012, .09, .07), WB[i], bevel=.006) for i in range(4)]
            for q in (1, -1): k.kotak((s * .16, y + q * .485, 1.18), (.12, .06, .26), 'hitam', bevel=.015); k.pipa([(s * .16, y + q * .52, 1.10), (s * .17, y + q * .60, .70), (s * .18, y + q * .58, .42), (s * .17, y + q * .52, .60), (s * .14, y + q * .50, 1.80)], .016, 'hitam', 6); k.kotak((s * .17, y + q * .535, 1.24), (.05, .06, .20), ('hijau_muda', 'merah_plastik')[q > 0], bevel=.012)
    k.kotak((0, 0, .75), (.36, .36, .92), 'merah_plastik', bevel=.03); k.putar([(.075, 0), (.08, .05), (.08, .38), (.03, .46), (.001, .46)], 'merah_plastik', 12, Matrix.Translation((0, -.42, .28)))   # bak pasir dan tabung pemadam
    k.kotak((-X + .55, Y - 1.3, 1.30), (1.0, 2.0, 2.40), 'cat', bevel=.02); k.kotak((-X + 1.06, Y - 1.3, 1.62), (.03, 1.6, 1.0), 'kaca'); k.kotak((-X + .57, Y - 1.3, 2.42), (1.08, 2.08, .16), 'strip', bevel=.015)   # bilik kasir
    for s in (1, -1): k.kotak((X - .25, -Y + .9 + s * .72, 1.7), (.12, .12, 3.4), 'putih', bevel=.01)
    k.kotak((X - .25, -Y + .9, 2.55), (.16, 1.7, 1.9), 'strip', bevel=.02); k.kotak((X - .165, -Y + .9, 2.28), (.012, 1.5, 1.18), 'putih'); k.kotak((X - .335, -Y + .9, 2.28), (.012, 1.5, 1.18), 'putih')   # papan harga
    return k
SEMUA = dict(spbu=spbu, kios=kios, rolling=rolling, isi_usaha=isi_usaha, isi_baju=isi_baju, isi_pangkas=isi_pangkas, atm=atm, petak=petak, papan=papan)
if __name__ == '__main__':
    WARNA.update({n: w for n, w in {'galvanis': ((.40, .42, .43), .7, .48, 0), 'boks': ((.72, .73, .74), .1, .42, 0), 'kaca_bening': ((.30, .36, .38), 0, .06, 0)}.items() if n not in WARNA})
    a = sys.argv[1:]; bersih()
    if a and a[0] == 'lihat':
        P = [SEMUA[n]().jadi(sudut=35) for n in a[2].split(',')]; bpy.ops.mesh.primitive_plane_add(size=60); foto(a[1], (6.8, 3.2, 2.3), (0, 0, 1.4), 900, 640, hdr=os.path.dirname(os.path.abspath(__file__)) + '/../aset/langit_siang.hdr', contoh=10)
    else:
        O = [f().jadi(sudut=35) for f in SEMUA.values()]; print({o.name: sum(len(q.vertices) - 2 for q in o.data.polygons) for o in O})
        if 'ao' in a:   # tiap benda dibayangi bangunannya sendiri saja
            for o in O:
                for q in O: q.hide_render = not (q is o or (q.name == 'kios' and o.name.startswith(('isi_', 'rolling'))))
                ao([o], 1.1, 24, .8)
            for q in O: q.hide_render = False
        simpan('kios', O)
