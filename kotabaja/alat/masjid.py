"""Masjid Agung + pagar, gerbang, tulisan taman. Denah 42,6 x 40,6 m dan letak empat menara dari peta terbuka; susunan bentuknya
(aula di atas teras berpilar, jendela bergigi runcing, menara segi delapan berjendela wajik, kubah hijau berjala emas) meniru suasana masjid aslinya.
Sumbu: +x tangga utama (ke taman), +y sisi jalan raya."""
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
def wajik(k, T, c, z, r, m, maju=.03, m2='putih'):
    k.mesh([(c + r * 1.35 * u, -maju, z + r * 1.6 * v) for u, v in ((0, -1), (1, 0), (0, 1), (-1, 0))], [(0, 1, 2, 3)], m2, T=T); k.mesh([(c + r * u, -maju - .02, z + r * 1.2 * v) for u, v in ((0, -1), (1, 0), (0, 1), (-1, 0))], [(0, 1, 2, 3)], m, T=T)
def menara(k, x, y):
    T = Matrix.Translation((x, y, 0)); s = pi / 8; O = lambda P, m='dinding_masjid': k.putar(P, m, 8, T @ Matrix.Rotation(s, 4, 'Z'), False); ap = math.cos(s); S8 = [T @ Matrix.Rotation(2 * pi * i / 8, 4, 'Z') for i in range(8)]
    O([(2.0, 0), (2.0, 1.0)], 'granit'); O([(1.85, 1.0), (1.85, 12.2)]); O([(1.92, 5.6), (1.92, 5.9)], 'krem')
    for i, R_ in enumerate(S8):   # badan bawah: jendela runcing + wajik
        D = R_ @ Matrix.Translation((0, -1.85 * ap, 0))
        if i % 2 == 0: isi(k, D, 0, .85, 2.7, 7.1, -.03, 'kaca_hijau'); bingkai(k, D, 0, .85, 2.7, 7.1, .14, .10, 'dinding_masjid')
        wajik(k, D, 0, 10.9, .30, 'kaca_hijau')
    def balkon(z, r0, r1):   # kerawang bersusun, melebar ke atas
        for q in range(4): u = q / 4; O([(r0 + (r1 - r0) * u, z - 1.5 + q * .36), (r0 + (r1 - r0) * (u + .25), z - 1.5 + q * .36 + .06), (r0 + (r1 - r0) * (u + .25), z - 1.5 + (q + 1) * .36)], 'krem' if q % 2 else 'dinding_masjid')
        O([(r1, z - .06), (r1, z + .95), (r1 - .14, z + .95), (r1 - .14, z), (.01, z)])
        for R_ in S8:
            for c in (-r1 * .22, 0, r1 * .22): wajik(k, R_ @ Matrix.Translation((0, -r1 * ap, 0)), c, z + .45, .10, 'krem', .01, 'krem')
    balkon(13.6, 1.85, 2.45); O([(1.28, 13.6), (1.12, 28.6)])
    for i, R_ in enumerate(S8):
        for q in range(6): r_ = 1.28 - .16 * (q * 2.3 + (i % 2) * 1.15 + 1.6) / 15; wajik(k, R_ @ Matrix.Translation((0, -r_ * ap, 0)), 0, 15.2 + q * 2.3 + (i % 2) * 1.15, .20, 'kaca_hijau')
    balkon(29.8, 1.12, 1.62); O([(.86, 29.8), (.82, 32.0), (1.0, 32.2), (1.0, 32.5), (.72, 32.7), (.50, 33.8), (.14, 34.6)])
    for R_ in S8: isi(k, R_ @ Matrix.Translation((0, -.85 * ap, 0)), 0, .34, 1.5, 30.2, -.02, 'lampu_hangat')
    k.putar([(.06, 34.5), (.06, 35.2), (.16, 35.35), (.05, 35.5), (.05, 35.8), (.12, 35.9), (.02, 36.6)], 'emas', 6, T)
def tulis(k, teks, T, besar, m, tebal=.05, font=None):
    c = bpy.data.curves.new('t', 'FONT'); c.body = teks; c.size = besar; c.extrude = tebal; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.resolution_u = 2; c.space_character = 1.06
    if font: c.font = bpy.data.fonts.load(font, check_existing=True)
    o = bpy.data.objects.new('t', c); bpy.context.scene.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); me = o.evaluated_get(dg).to_mesh(); R_ = T @ Matrix.Rotation(pi / 2, 4, 'X')
    k.mesh([tuple(v.co) for v in me.vertices], [tuple(p.vertices) for p in me.polygons], m, T=R_); bpy.data.objects.remove(o)
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'; FONT = FONT if os.path.exists(FONT) else None
H_, HT_ = 4.7, 9.6   # tinggi lantai teras, tinggi aula di atasnya
def runcing(c, w, h, z): return [(c - w / 2, z), (c - w / 2, z + h * .40), (c, z + h), (c + w / 2, z + h * .40), (c + w / 2, z)]
def masjid():
    k = Rakit('masjid'); D_ = 1.75
    def ktk(T, c, u, m, puter): k.kotak(tuple(T @ Vector(c)), u if puter else (u[1], u[0], u[2]), m)
    k.kotak((0, 0, .16), (2 * HX + 2.4, 2 * HY + 2.4, .32), 'granit'); k.kotak((0, 0, .24), (2 * HX + 1.6, 2 * HY + 1.6, .48), 'lantai_masjid')
    k.kotak((0, 0, H_ - .42), (2 * HX - .5, 2 * HY - .5, .5), 'beton'); k.mesh([(x * (HX - .02), y * (HY - .02), H_) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 1, 2, 3)], 'lantai_masjid')
    for R_, a in SISI:
        lr = a in (0, pi); W, D = (2 * HX, HY) if lr else (2 * HY, HX); T = R_ @ Matrix.Translation((0, -D, 0)); tangga = a == pi / 2
        # bibir teras + pagar besi
        ktk(T, (0, .17, H_ - .42), (W + .04, .38, .98), 'dinding_masjid', lr); ktk(T, (0, .15, H_ + .09), (W + .16, .5, .1), 'krem', lr); ktk(T, (0, .1, H_ - .93), (W + .1, .36, .08), 'krem', lr)
        for c, w in (((-1) * (W / 4 + 2.05), W / 2 - 4.1), (W / 4 + 2.05, W / 2 - 4.1)) if tangga else ((0, W),):
            for z in (.24, 1.06): ktk(T, (c, .2, H_ + z), (w, .05, .05), 'hitam', lr)
            m = int(w / .30)
            for i in range(m + 1): x = c - w / 2 + w * i / m; q = .035 if i % 7 == 0 else .013; h = 1.16 if i % 7 == 0 else 1.06; k.mesh([T @ Vector((x + u * q, .2 + v * q, H_ + z)) for z in (.12, h) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], 'hitam')
            for i in range(int(w / 2.1)): x = c - w / 2 + 2.1 * (i + .5); wajik(k, T @ Matrix.Translation((0, .19, 0)), x, H_ + .65, .13, 'hitam', 0, 'hitam')
        # pilar hijau di bawah teras
        for i in range(9):
            x = (i - 4) * (W - 4) / 8
            if tangga and i == 4: continue
            p = T @ Vector((x, D_, 0)); k.putar([(.44, .48), (.44, .80), (.34, .86), (.34, 3.7), (.46, 3.95), (.46, 4.06)], 'hijau_pilar', 12, Matrix.Translation(p)); p = T @ Vector((x + (W - 4) / 16, D_ + 1.4, 3.98)); k.putar([(.22, .04), (.22, -.04), (.02, -.07)], 'lampu_putih', 8, Matrix.Translation(p)) if i < 8 and i % 2 == 0 else 0
        # ruang bawah: dinding krem berlengkung runcing
        Wd, Dd = (2 * IX, IY) if lr else (2 * IY, IX); Td = R_ @ Matrix.Translation((0, -Dd, 0)); n = 5; b = Wd / n; panel(k, Td, Wd, H_ - .7 - .46, [lengkung((i - 2) * b, 3.4, 3.1, .47) for i in range(n)], .5, 'krem', z=.46, bingkai='dinding_masjid')
        for i in range(n):
            c = (i - 2) * b; isi(k, Td, c, 3.4, 3.1, .47, .3, 'kayu' if i in (1, 2, 3) and tangga else 'kaca_hijau'); bingkai(k, Td, c, 3.4, 3.1, .47, .2, .08, 'emas' if tangga else 'dinding_masjid')
            for u in (-1.1, -.37, .37, 1.1): ktk(Td, (c + u, .27, 1.8), (.05, .05, 2.5), 'emas' if tangga else 'dinding_masjid', lr)
        # aula atas: gigi runcing berkaca hijau, dinding putih berpetak, hiasan krem di tepi atas
        z1 = H_ + HT_; Tw = Td; k.mesh([Tw @ Vector(v) for v in ((-Wd / 2, 0, H_), (Wd / 2, 0, H_), (Wd / 2, 0, z1), (-Wd / 2, 0, z1))], [(0, 1, 2, 3)], 'dinding_masjid'); ng = 7; g = (Wd - 5) / ng
        for i in range(ng):
            c = (i - 3) * g; q = runcing(c, g - .34, 4.9, H_ + .25); l = runcing(c, g + .06, 5.6, H_); pintu = i == 3
            V = [(x, -.55, z) for x, z in l] + [(x, -.55, z) for x, z in q] + [(x, .02, z) for x, z in l] + [(x, -.02, z) for x, z in q]
            k.mesh(V, [f for u in range(4) for f in ((u + 5, u + 6, u + 1, u), (u, u + 1, 11 + u, 10 + u), (15 + u, 16 + u, 6 + u, 5 + u))], 'dinding_masjid', T=Tw); k.mesh([(x, -.06, z) for x, z in q], [(0, 4, 3, 2, 1)], 'kaca_hijau', T=Tw)
            zz = lambda x: H_ + .25 + 4.9 * (1 - .6 * abs(x) / ((g - .34) / 2))
            for u in (-g / 4, 0, g / 4): ktk(Tw, (c + u, -.09, (H_ + .25 + zz(u)) / 2), (.08, .06, zz(u) - H_ - .25), 'hijau_muda', lr)
            for z in (1.4, 2.5): ktk(Tw, (c, -.09, H_ + z), (g - .36, .06, .08), 'hijau_muda', lr)
            if pintu: ktk(Tw, (c, -.12, H_ + 1.25), (g - 1.0, .08, 2.5), 'kayu', lr); ktk(Tw, (c, -.17, H_ + 1.25), (.05, .05, 2.4), 'emas', lr)
        for z in (6.2, 7.5): ktk(Tw, (0, -.005, H_ + z), (Wd, .03, .035), 'beton', lr)
        for i in range(1, 12): ktk(Tw, ((i - 6) * Wd / 12, -.005, H_ + 7.4), (.035, .03, 2.6), 'beton', lr)
        ktk(Tw, (0, -.06, z1 - .55), (Wd + .2, .16, .62), 'krem', lr); ktk(Tw, (0, -.02, z1 - .08), (Wd + .44, .5, .30), 'dinding_masjid', lr); m = int(Wd / .62)
        for i in range(m): wajik(k, Tw @ Matrix.Translation((0, -.14, 0)), (i - m / 2 + .5) * Wd / m, z1 - .55, .13, 'krem', .01, 'dinding_masjid')
    # tangga lebar ke teras
    nt = 27; L_ = 8.64; dz = (H_ - .16) / nt
    for i in range(nt): x = HX + L_ * i / nt; h = H_ - dz * (i + 1); k.mesh([(x, -4, h), (x + L_ / nt, -4, h), (x + L_ / nt, 4, h), (x, 4, h)], [(0, 1, 2, 3)], 'lantai_masjid') if i < nt - 1 else 0; k.mesh([(x, -4, h), (x, 4, h), (x, 4, h + dz), (x, -4, h + dz)], [(0, 1, 2, 3)], 'granit')
    for y in (-1, 1):
        yy = [y * 4.0, y * 4.32]; yy.sort(); V = [(x, q, z) for q in yy for x, z in ((HX, 0), (HX + L_ + .3, 0), (HX + L_ + .3, .7), (HX, H_ + .55))]; k.mesh(V, [(0, 1, 2, 3), (7, 6, 5, 4), (3, 2, 6, 7), (1, 5, 6, 2)], 'dinding_masjid'); k.pipa([(HX, y * 4.16, H_ + 1.1), (HX + L_ + .1, y * 4.16, 1.2)], .035, 'hitam', 6)
        for i in range(8): u = i / 7; k.pipa([(HX + (L_ + .1) * u, y * 4.16, (H_ + .5) * (1 - u) + .65 * u), (HX + (L_ + .1) * u, y * 4.16, (H_ + 1.1) * (1 - u) + 1.2 * u)], .02, 'hitam', 4)
    T = SISI[1][0] @ Matrix.Translation((0, -HY - .03, 0)); tulis(k, 'MASJID AGUNG NURUL IKHLAS', T @ Matrix.Translation((0, 0, H_ - .42)), .62, 'emas', .03, FONT)
    for y, s in ((-11.8, 'MASJID AGUNG'), (11.8, 'NURUL IKHLAS')): tulis(k, s, SISI[0][0] @ Matrix.Translation((y, -HX - .03, H_ - .42)), .62, 'emas', .03, FONT)
    # atap bertingkat, tambur, kubah hijau berjala emas
    zt = H_ + HT_; k.mesh([(x * IX, y * IY, zt - .1) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 1, 2, 3)], 'beton'); k.kotak((0, 0, zt + .5), (25, 24, 1.2), 'dinding_masjid'); k.kotak((0, 0, zt + 1.15), (25.5, 24.5, .2), 'krem')
    O8 = Matrix.Rotation(pi / 8, 4, 'Z'); k.putar([(11.4, zt + 1.2), (11.4, zt + 2.5), (11.7, zt + 2.6), (11.7, zt + 2.9), (10.2, zt + 3.0)], 'dinding_masjid', 8, O8, False); rk = 9.6; z0 = zt + 3.0
    K = [(1.0, 0), (1.03, .12), (1.03, .28), (.975, .46), (.86, .64), (.69, .80), (.49, .93), (.29, 1.04), (.13, 1.13), (.03, 1.22)]; KZ = lambda i: K[min(int(i), 8)]; pro = lambda u: tuple(K[int(u)][q] + (K[min(int(u) + 1, 9)][q] - K[int(u)][q]) * (u - int(u)) for q in (0, 1))
    k.putar([(a_ * rk, z0 + b_ * rk) for a_, b_ in K[:4]], 'kubah_muda', 48); k.putar([(a_ * rk, z0 + b_ * rk) for a_, b_ in K[3:]], 'kubah', 48); k.putar([(rk * 1.06, z0 - .1), (rk * 1.08, z0 + .25), (rk * 1.0, z0 + .5)], 'emas', 48)
    N = 24
    for i in range(N):   # lengkung runcing di pita bawah, lalu jala miring ke puncak
        for sg in (1, -1): k.pipa([(math.cos(t) * r * rk * 1.004, math.sin(t) * r * rk * 1.004, z0 + z * rk) for t, (r, z) in [(2 * pi * (i + .5 + sg * .5 * (1 - (u / 8) ** 1.6)) / N, pro(.3 + 3.1 * u / 8)) for u in range(9)]], .075, 'emas', 4, False)
        for sg in (1, -1): k.pipa([(math.cos(t) * r * rk * 1.004, math.sin(t) * r * rk * 1.004, z0 + z * rk) for t, (r, z) in [(2 * pi * (i + .5 + sg * 3.0 * u / 14) / N, pro(3.4 + 5.0 * u / 14)) for u in range(15)]], .065, 'emas', 4, False)
    zp = z0 + 1.21 * rk; k.putar([(.7, zp - .5), (.35, zp), (.2, zp + .5), (.7, zp + 1.1), (.2, zp + 1.7), (.45, zp + 2.2), (.1, zp + 2.7), (.08, zp + 4.0)], 'emas', 10); s = .42; q = [(math.cos(t), math.sin(t)) for t in [.55 * pi + pi * 1.3 * i / 12 for i in range(13)]]; A = [(a_ * s * 2.6, b_ * s * 2.6) for a_, b_ in q] + [(a_ * s * 1.9 + s * .55, b_ * s * 1.9) for a_, b_ in q]; zb = zp + 5.0
    k.mesh([(u, yy, zb + v) for yy in (-.12, .12) for u, v in A], [f for i in range(12) for f in ((i, i + 1, 14 + i, 13 + i), (26 + i, 39 + i, 40 + i, 27 + i), (i, 26 + i, 27 + i, i + 1), (13 + i, 14 + i, 40 + i, 39 + i))], 'emas')
    for x in (-1, 1):
        for y in (-1, 1): menara(k, x * (HX - 1.6), y * (HY - 1.6))
    gerbang(k); return k.jadi(sudut=35)
YP, XP, GB = 23.0, (-28.5, 40.5), (24.6, 34.4)   # pagar di tepi trotoar; ujung-ujungnya; bukaan gerbang mobil
def gerbang(k):
    """pagar besi di atas batu kali, gerbang mobil dengan kanopi lengkung, pos jaga, dan portal"""
    for x0, x1 in ((XP[0], GB[0]), (GB[1], XP[1])):
        w = x1 - x0; c = (x0 + x1) / 2; k.kotak((c, YP, .42), (w, .42, .84), 'batu_kali'); k.kotak((c, YP, .88), (w, .52, .10), 'putih'); n = max(round(w / 4.6), 1)
        for i in range(n + 1): x = x0 + w * i / n; k.kotak((x, YP, 1.5), (.62, .62, 3.0), 'beton'); k.kotak((x, YP, 3.05), (.74, .74, .14), 'beton')
        for z in (1.1, 2.55): k.kotak((c, YP, z), (w, .05, .06), 'hitam')
        m = int(w / .24)
        for i in range(m): x = x0 + w * (i + .5) / m; q = .016; k.mesh([(x + u * q, YP + v * q, z) for z in (.9, 2.85) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], 'hitam'); k.mesh([(x + u * .035, YP + v * .035, 2.85) for u, v in ((-1, 0), (0, -1), (1, 0), (0, 1))] + [(x, YP, 3.08)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], 'emas')
    for x, sg in ((GB[0], 1), (GB[1], -1)):   # daun gerbang terbuka ke dalam
        k.kotak((x, YP, 1.8), (.8, .8, 3.6), 'beton'); k.kotak((x, YP, 3.65), (.95, .95, .16), 'beton'); T = Matrix.Translation((x + sg * .3, YP - .3, 0)) @ Matrix.Rotation(-pi / 2 - sg * .12, 4, 'Z')
        for z in (.2, 1.3, 2.7): k.kotak((0, 0, 0), (0, 0, 0), 'hitam') if 0 else k.pipa([T @ Vector((0, 0, z)), T @ Vector((3.9, 0, z))], .035, 'hitam', 4)
        for i in range(17): k.pipa([T @ Vector((3.9 * i / 16, 0, .15)), T @ Vector((3.9 * i / 16, 0, 3.0))], .018, 'hitam', 4)
    cx, cy = (GB[0] + GB[1]) / 2, 15.6; n = 10; lb, pj = 9.6, 4.6; zc = lambda f: 3.9 + 1.25 * (1 - f * f)   # kanopi
    for i in range(n): f0, f1 = i / n * 2 - 1, (i + 1) / n * 2 - 1; P = [(cx + f * lb / 2, y, zc(f)) for f, y in ((f0, cy - pj / 2), (f1, cy - pj / 2), (f1, cy + pj / 2), (f0, cy + pj / 2))]; k.mesh(P, [(0, 1, 2, 3)], 'polikarbonat'); k.mesh([(x, y, z - .03) for x, y, z in P], [(3, 2, 1, 0)], 'polikarbonat')
    for y in (cy - pj / 2 + .1, cy, cy + pj / 2 - .1): k.pipa([(cx + (i / n * 2 - 1) * lb / 2, y, zc(i / n * 2 - 1) - .06) for i in range(n + 1)], .05, 'tiang_hijau', 5)
    for i in range(0, n + 1, 2): f = i / n * 2 - 1; k.pipa([(cx + f * lb / 2, cy - pj / 2, zc(f) - .06), (cx + f * lb / 2, cy + pj / 2, zc(f) - .06)], .035, 'tiang_hijau', 4)
    for x in (cx - 4.4, cx - 1.1, cx + 1.1, cx + 4.4):
        for y in (cy - pj / 2 + .1, cy + pj / 2 - .1): k.pipa([(x, y, .16), (x, y, zc((x - cx) / lb * 2) - .06)], .055, 'tiang_hijau', 6)
    k.kotak((cx, cy, .26), (2.6, 5.4, .22), 'beton'); k.kotak((cx, cy, 1.55), (1.7, 2.2, 2.4), 'putih'); k.kotak((cx, cy, .62), (1.76, 2.26, .5), 'jingga'); k.kotak((cx, cy, 2.86), (2.3, 2.8, .26), 'krem'); k.kotak((cx, cy, 2.86), (2.34, 2.84, .08), 'jingga')   # pos jaga
    for sg in (1, -1): k.kotak((cx + sg * .86, cy + .1, 1.85), (.03, 1.5, .95), 'kaca'); k.kotak((cx + sg * .1, cy + sg * 1.11, 1.85), (1.1, .03, .95), 'kaca')
    for sg in (1, -1): x = cx + sg * 1.0; k.kotak((x, cy + 2.1, .75), (.36, .36, .8), 'jingga'); k.kotak((x, cy + 2.1, 1.25), (.4, .4, .22), 'biru'); d = Vector((sg * .30, 0, .954)); p = Vector((x + sg * .1, cy + 1.88, 1.2)); [k.pipa([p + d * (.55 * i), p + d * (.55 * (i + 1))], .05, 'rambu_merah' if i % 2 else 'rambu_putih', 4) for i in range(6)]   # portal terangkat
def tulisan(nama, baris, besar, latar='hijau'):
    """tulisan taman berdiri di atas landasan"""
    k = Rakit(nama); p = max(len(b) for b in baris) * besar * .80 + 1; k.kotak((0, 0, .25), (p, 1.1, .5), 'granit' if latar == 'merah' else 'hijau', bevel=.04); k.kotak((0, 0, .53), (p - .3, .8, .06), 'emas')
    for i, b in enumerate(baris): tulis(k, b, Matrix.Translation((0, 0, .56 + besar * .42 + (len(baris) - 1 - i) * besar * .98)), besar, 'merah_plastik' if latar == 'merah' else 'putih', .16, FONT)
    return k.jadi(sudut=30)
if __name__ == '__main__':
    bersih(); o = [masjid(), tulisan('tulisan_taman', ['TAMAN', 'NURUL IKHLAS'], 1.6), tulisan('tulisan_kota', ['KOTA BAJA'], 2.1, 'merah')]; simpan('masjid', o)
