"""Masjid Agung + tulisan taman. Denah 42,6 x 40,6 m dan letak empat menara dari peta terbuka; bentuk atasnya rancangan sendiri.
Sumbu: +x pintu utama (ke taman), +y sisi jalan raya."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from bantu import *
from mathutils.geometry import tessellate_polygon
HX, HY, Z0 = 21.3, 20.3, .48; IX, IY, HL, HS = 16.4, 15.4, 12.0, 5.5   # denah luar, ruang utama, tinggi ruang, tinggi serambi
pi = math.pi
def lengkung(c, w, h, z=0., n=7):
    """bukaan runcing: titik dari kiri bawah ke kanan bawah"""
    hs = h - w * .72; o = [(c - w / 2, z), (c - w / 2, z + hs)]
    for i in range(1, n + 1): t = i / n; o.append((c - w / 2 * math.cos(t * pi / 2) ** .80, z + hs + w * .72 * math.sin(t * pi / 2) ** .92))
    return o + [(2 * c - x, y) for x, y in o[::-1][1:]]
def panel(k, T, W, H, lubang, tebal, m, md=None, z=0., bingkai=None):
    """dinding tegak lebar W (x), tinggi H (z), muka ke -y lokal, dengan lubang lengkung"""
    L = [[Vector((-W / 2, 0, z)), Vector((W / 2, 0, z)), Vector((W / 2, 0, z + H)), Vector((-W / 2, 0, z + H))]] + [[Vector((x, 0, y)) for x, y in q[::-1]] for q in lubang]
    # lubang yang menyentuh lantai: naikkan sedikit supaya pemotongan tetap sah
    for q in L[1:]:
        for v in q: v.z = max(v.z, z + .002)
    F = tessellate_polygon(L); V = [v for q in L for v in q]
    def arah(f, y): a, b, c = (V[i] for i in f); n = (b - a).cross(c - a).y; return f if n * y > 0 else f[::-1]
    k.mesh([(v.x, 0, v.z) for v in V], [arah(f, -1) for f in F], m, T=T); k.mesh([(v.x, tebal, v.z) for v in V], [arah(f, 1) for f in F], md or m, T=T)
    for q in L[1:]:
        n = len(q); k.mesh([(v.x, y, v.z) for y in (0, tebal) for v in q], [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], bingkai or m, T=T)
    for x0, z0, x1, z1 in ((-W / 2, z, -W / 2, z + H), (W / 2, z + H, W / 2, z)): k.mesh([(x0, 0, z0), (x1, 0, z1), (x1, tebal, z1), (x0, tebal, z0)], [(0, 1, 2, 3)], m, T=T)
    k.mesh([(-W / 2, 0, z + H), (W / 2, 0, z + H), (W / 2, tebal, z + H), (-W / 2, tebal, z + H)], [(0, 1, 2, 3)], m, T=T)
def bingkai(k, T, c, w, h, z, tebal, maju, m):
    """pelipit menonjol mengikuti bukaan"""
    a = lengkung(c, w, h, z); b = lengkung(c, w + 2 * tebal, h + tebal * 1.3, z); n = len(a); V = [(x, -maju, y) for x, y in a] + [(x, -maju, y) for x, y in b] + [(x, .02, y) for x, y in b]
    k.mesh(V, [(i, i + 1, n + i + 1, n + i)[::-1] for i in range(n - 1)] + [(n + i, n + i + 1, 2 * n + i + 1, 2 * n + i)[::-1] for i in range(n - 1)], m, T=T)
def isi(k, T, c, w, h, z, y, m):
    q = lengkung(c, w, h, z); k.mesh([(x, y, v) for x, v in q], [tuple(range(len(q)))[::-1]], m, T=T)
SISI = [(Matrix.Rotation(a, 4, 'Z'), a) for a in (pi / 2, pi, -pi / 2, 0)]   # muka -y diputar ke +x, +y, -x, -y
def kubah(k, x, y, z, r, m='kubah', n=32, tinggi=1.0, rusuk=0):
    T = Matrix.Translation((x, y, z)); P = [(1.0, 0), (1.035, .14), (1.03, .30), (.965, .50), (.83, .70), (.63, .88), (.42, 1.02), (.22, 1.14), (.09, 1.24), (.02, 1.32)]; k.putar([(a * r, b * r * tinggi) for a, b in P], m, n, T)
    k.putar([(r * 1.10, -.10 * r), (r * 1.12, -.02 * r), (r * 1.02, .05 * r)], 'emas', n, T); h = 1.30 * r * tinggi; s = max(r * .07, .06)
    k.putar([(s * .6, h - s), (s * .5, h + s * 2), (s * 1.6, h + s * 3.2), (s * .5, h + s * 4.6), (s * 1.1, h + s * 5.8), (s * .3, h + s * 7), (s * .25, h + s * 10)], 'emas', 8, T)
    zb = h + s * 12.4; q = [(math.cos(t), math.sin(t)) for t in [.35 * pi + pi * 1.3 * i / 12 + .2 * pi for i in range(13)]]; luar = [(a * s * 2.6, b * s * 2.6) for a, b in q]; dalam = [(a * s * 1.9 + s * .55, b * s * 1.9) for a, b in q]   # bulan sabit
    V = [(u, yy, zb + v) for yy in (-s * .3, s * .3) for u, v in luar + dalam]; N = 26; k.mesh([Vector(v) for v in V], [f for i in range(12) for f in ((i, i + 1, 13 + i + 1, 13 + i), (N + i, N + 13 + i, N + 14 + i, N + i + 1), (i, N + i, N + i + 1, i + 1), (13 + i, 14 + i, N + 14 + i, N + 13 + i))], 'emas', T=Matrix.Translation((x, y, z)))
    for i in range(rusuk): a = 2 * pi * i / rusuk; k.pipa([(x + math.cos(a) * u * r * 1.005, y + math.sin(a) * u * r * 1.005, z + v * r * tinggi) for u, v in P[:8]], .07, 'emas', 4, False)
def menara(k, x, y):
    T = Matrix.Translation((x, y, 0)); k.kotak((x, y, 4.3), (3.3, 3.3, 8.6), 'putih'); k.kotak((x, y, .5), (3.6, 3.6, 1.0), 'granit'); k.kotak((x, y, 8.7), (3.7, 3.7, .35), 'emas'); s = pi / 8
    O = lambda P, m: k.putar(P, m, 8, T @ Matrix.Rotation(s, 4, 'Z'), False)
    for R_, a in SISI: isi(k, T @ R_, 0, 1.3, 4.6, 2.4, -1.66, 'kaca_hijau'); bingkai(k, T @ R_, 0, 1.3, 4.6, 2.4, .16, 1.72, 'hijau')
    O([(1.78, 8.8), (1.52, 9.6), (1.42, 21.0)], 'putih'); O([(1.50, 14.2), (1.58, 14.3), (1.58, 14.8), (1.50, 14.9)], 'hijau')
    def balkon(z, r0, r1, m='putih'): O([(r0, z - 1.0), (r0 + .25, z - .7), (r1 - .1, z - .12), (r1, z)], 'putih'); O([(r1, z), (0.01, z)], 'granit'); O([(r1, z), (r1, z + .95)], 'putih'); O([(r1 - .1, z + .95), (r1 - .1, z)], 'putih'); O([(r1 + .05, z + .90), (r1 + .05, z + 1.04), (r1 - .15, z + 1.04), (r1 - .15, z + .90)], 'emas')
    balkon(22.0, 1.42, 2.35); O([(1.22, 22.0), (1.14, 28.4)], 'putih')
    for i in range(8):
        a = 2 * pi * i / 8; R_ = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(a, 4, 'Z'); isi(k, R_, 0, .5, 2.6, 24.0, -1.10, 'kaca_hijau')
    balkon(29.3, 1.14, 1.85)
    for i in range(8): a = 2 * pi * (i + .5) / 8; k.putar([(.10, 29.3), (.10, 32.2)], 'putih', 6, Matrix.Translation((x + 1.05 * math.cos(a), y + 1.05 * math.sin(a), 0)))
    O([(1.35, 32.2), (1.45, 32.35), (1.45, 32.6), (1.3, 32.7)], 'emas'); O([(1.35, 32.2), (0.01, 32.2)], 'putih'); k.putar([(.16, 30.6), (.22, 30.9), (.16, 31.3)], 'lampu_hangat', 8, T); kubah(k, x, y, 32.8, 1.32, n=16, tinggi=1.25)
def tulis(k, teks, T, besar, m, tebal=.05, font=None):
    c = bpy.data.curves.new('t', 'FONT'); c.body = teks; c.size = besar; c.extrude = tebal; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.resolution_u = 2; c.space_character = 1.06
    if font: c.font = bpy.data.fonts.load(font, check_existing=True)
    o = bpy.data.objects.new('t', c); bpy.context.scene.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); me = o.evaluated_get(dg).to_mesh(); R_ = T @ Matrix.Rotation(pi / 2, 4, 'X')
    k.mesh([tuple(v.co) for v in me.vertices], [tuple(p.vertices) for p in me.polygons], m, T=R_); bpy.data.objects.remove(o)
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'; FONT = FONT if os.path.exists(FONT) else None
def masjid():
    k = Rakit('masjid'); bx, by = HX - .5, HY - .5
    k.kotak((0, 0, .16), (2 * HX + 2.4, 2 * HY + 2.4, .32), 'granit'); k.kotak((0, 0, .24), (2 * HX + 1.6, 2 * HY + 1.6, .48), 'lantai_masjid')
    # serambi berlengkung di empat sisi
    for (R_, a), W, D in zip(SISI, (2 * by, 2 * bx, 2 * by, 2 * bx), (bx, by, bx, by)):
        W -= 3.0; utama = a in (pi / 2, pi); n = 8; b = W / n; T = R_ @ Matrix.Translation((0, -D, Z0)); H = [lengkung((i - n / 2 + .5) * b, b - 1.0, 4.35) for i in range(n) if not (utama and i in (3, 4))]
        panel(k, T, W, HS, H, .42, 'putih', bingkai='krem')
        for i in range(n):
            c = (i - n / 2 + .5) * b
            if utama and i in (3, 4): continue
            bingkai(k, T, c, b - 1.0, 4.35, 0, .13, .05, 'hijau')
        for i in range(n + 1): c = (i - n / 2) * b; k.kotak(tuple((T @ Vector((c, .2, .35)))), (.74, .74, .7), 'granit')
        k.kotak(tuple(T @ Vector((0, .1, HS + .10))), (W + 3, .75, .2) if a in (0, pi) else (.75, W + 3, .2), 'emas')
        # deretan mahkota kecil
        m = int(W / 1.15)
        for i in range(m): c = (i - m / 2 + .5) * W / m; q = lengkung(c, .72, .95, HS + .2, 4); k.mesh([(x, y, z) for y in (0, .16) for x, z in q], [tuple(range(len(q)))[::-1], tuple(range(len(q), 2 * len(q)))], 'putih', T=T)
        # ruang utama
        Wd, Dd = (2 * IY, IX) if a in (pi / 2, -pi / 2) else (2 * IX, IY); Td = R_ @ Matrix.Translation((0, -Dd, Z0)); nj = 6; bj = Wd / nj; J1 = [lengkung((i - nj / 2 + .5) * bj, 2.5, 3.9) for i in range(nj)]; J2 = [lengkung((i - nj / 2 + .5) * bj, 2.3, 4.5, 6.5) for i in range(nj)]
        panel(k, Td, Wd, HL, J1 + J2, .5, 'krem', bingkai='putih')
        for i in range(nj):
            c = (i - nj / 2 + .5) * bj; pintu = i in (2, 3) if utama else i in (1, 4); isi(k, Td, c, 2.5, 3.9, 0, .30, 'kayu' if pintu else 'kaca_hijau'); isi(k, Td, c, 2.3, 4.5, 6.5, .30, 'kaca_hijau'); bingkai(k, Td, c, 2.3, 4.5, 6.5, .2, .10, 'hijau'); bingkai(k, Td, c, 2.5, 3.9, 0, .16, .06, 'emas')
            for u in (-.42, .42): k.kotak(tuple(Td @ Vector((c + u, .26, 8.2))), (.07, .07, 3.4), 'putih')
            for z in (7.4, 8.5, 9.6): k.kotak(tuple(Td @ Vector((c, .26, z))), (2.2, .07, .07) if a in (0, pi) else (.07, 2.2, .07), 'putih')
            if pintu: k.kotak(tuple(Td @ Vector((c, .26, 1.6))), (.05, .06, 3.2) , 'emas')
        for i in range(nj + 1): c = (i - nj / 2) * bj; k.kotak(tuple(Td @ Vector((c, -.05, 9.0 - .4))), (.55, .55, HL - 5.6), 'putih')
        k.kotak(tuple(Td @ Vector((0, 0, HL + .15))), (Wd + .9, .9, .3) if a in (0, pi) else (.9, Wd + .9, .3), 'emas'); k.kotak(tuple(Td @ Vector((0, .1, HL + .75))), (Wd + .3, .35, .9) if a in (0, pi) else (.35, Wd + .3, .9), 'putih')
        m = int(Wd / 1.5)
        for i in range(m): c = (i - m / 2 + .5) * Wd / m; q = lengkung(c, .95, 1.25, HL + 1.2, 4); k.mesh([(x, y, z) for y in (-.08, .22) for x, z in q], [tuple(range(len(q)))[::-1], tuple(range(len(q), 2 * len(q)))], 'putih', T=Td)
        for i in range(n): c = (i - n / 2 + .5) * b; p = R_ @ Vector((c, -(D + Dd) / 2, Z0 + 4.9)); k.putar([(.05, .3), (.22, .12), (.26, 0), (.16, -.12), (.02, -.16)], 'lampu_hangat', 8, Matrix.Translation(p))
    # atap serambi & atap ruang
    for z, sx, sy, m in ((Z0 + HS, bx, by, 'beton'), (Z0 + HL, IX, IY, 'beton')): k.mesh([(-sx, -sy, z), (sx, -sy, z), (sx, sy, z), (-sx, sy, z)], [(0, 1, 2, 3)], m)
    k.mesh([(-bx, -by, Z0 + HS - .15), (bx, -by, Z0 + HS - .15), (bx, by, Z0 + HS - .15), (-bx, by, Z0 + HS - .15)], [(3, 2, 1, 0)], 'putih')
    # gerbang tinggi: +x (taman) dan +y (jalan raya)
    for R_, D, teks in ((SISI[0][0], bx, 1), (SISI[1][0], by, 1)):
        T = R_ @ Matrix.Translation((0, -D - 1.5, Z0)); W = 10.6; panel(k, T, W, 10.4, [lengkung(0, 5.4, 7.6)], 2.0, 'putih', bingkai='hijau_muda'); bingkai(k, T, 0, 5.4, 7.6, 0, .34, .10, 'emas')
        for u in (-1, 1):
            k.kotak(tuple(T @ Vector((u * W / 2, 1.0, 5.6))), (1.2, 2.3, 11.2) if R_ == SISI[1][0] else (2.3, 1.2, 11.2), 'krem'); p = T @ Vector((u * W / 2, 1.0, 11.2)); kubah(k, *p, .62, n=12, tinggi=1.2)
            for z in (1.2, 3.6, 6.0): isi(k, T, u * 3.95, 1.3, 2.0, z, -.02, 'hijau_muda'); bingkai(k, T, u * 3.95, 1.3, 2.0, z, .10, .06, 'emas')
        k.kotak(tuple(T @ Vector((0, .9, 10.5))), (W + 1, 2.6, .25) if R_ == SISI[1][0] else (2.6, W + 1, .25), 'emas'); q = lengkung(0, 5.2, 3.0, 10.6); k.mesh([(x, y, z) for y in (.3, 1.4) for x, z in q], [tuple(range(len(q)))[::-1], tuple(range(len(q), 2 * len(q)))] + [(i, i + 1, len(q) + i + 1, len(q) + i) for i in range(len(q) - 1)], 'putih', T=T)
        k.kotak(tuple(T @ Vector((0, -.05, 9.1))), (8.6, .12, 1.7) if R_ == SISI[1][0] else (.12, 8.6, 1.7), 'hijau'); tulis(k, 'MASJID AGUNG', T @ Matrix.Translation((0, -.14, 9.5)), .78, 'emas', .03, FONT); tulis(k, 'NURUL IKHLAS', T @ Matrix.Translation((0, -.14, 8.65)), .62, 'emas', .03, FONT); isi(k, T, 0, 5.4, 7.6, 0, 1.96, 'kayu'); k.kotak(tuple(T @ Vector((0, 1.9, 2.4))), (.06, .06, 4.8), 'emas')
        for z in (4.7,): k.kotak(tuple(T @ Vector((0, 1.88, z))), (5.4, .12, .16) if R_ == SISI[1][0] else (.12, 5.4, .16), 'emas')
        k.putar([(.05, .5), (.34, .2), (.4, 0), (.25, -.2), (.03, -.28)], 'lampu_hangat', 10, Matrix.Translation(T @ Vector((0, 1.0, 6.4)))); k.pipa([T @ Vector((0, 1.0, 6.8)), T @ Vector((0, 1.0, 7.5))], .02, 'emas', 4)
    # tambur & kubah utama
    zt = Z0 + HL; k.putar([(10.6, zt), (10.6, zt + .8), (10.0, zt + 1.0), (9.7, zt + 1.0), (9.7, zt + 4.0), (10.1, zt + 4.2), (10.1, zt + 4.6), (9.4, zt + 4.8)], 'putih', 32, None, False)
    for i in range(16): R_ = Matrix.Rotation(2 * pi * i / 16 + pi / 32 * 0, 4, 'Z'); isi(k, R_ @ Matrix.Translation((0, -9.72, 0)), 0, 1.5, 2.3, zt + 1.35, -.02, 'kaca_hijau'); bingkai(k, R_ @ Matrix.Translation((0, -9.72, 0)), 0, 1.5, 2.3, zt + 1.35, .16, .10, 'emas')
    kubah(k, 0, 0, zt + 5.2, 9.0, n=40, rusuk=16)
    for x in (-1, 1):
        for y in (-1, 1): px, py = x * (IX - 2.8), y * (IY - 2.8); k.putar([(2.4, zt), (2.4, zt + 1.9), (2.6, zt + 2.0), (2.6, zt + 2.3)], 'putih', 16, Matrix.Translation((px, py, 0)), False); kubah(k, px, py, zt + 2.5, 2.2, n=20, rusuk=8); menara(k, x * (HX - 1.6), y * (HY - 1.6))
    return k.jadi(sudut=35)
def tulisan(nama, baris, besar, latar='hijau'):
    """tulisan taman berdiri di atas landasan"""
    k = Rakit(nama); p = max(len(b) for b in baris) * besar * .80 + 1; k.kotak((0, 0, .25), (p, 1.1, .5), 'granit' if latar == 'merah' else 'hijau', bevel=.04); k.kotak((0, 0, .53), (p - .3, .8, .06), 'emas')
    for i, b in enumerate(baris): tulis(k, b, Matrix.Translation((0, 0, .56 + besar * .42 + (len(baris) - 1 - i) * besar * .98)), besar, 'merah_plastik' if latar == 'merah' else 'putih', .16, FONT)
    return k.jadi(sudut=30)
if __name__ == '__main__':
    bersih(); o = [masjid(), tulisan('tulisan_taman', ['TAMAN', 'NURUL IKHLAS'], 1.6), tulisan('tulisan_kota', ['CILEGON'], 2.1, 'merah')]; simpan('masjid', o)
