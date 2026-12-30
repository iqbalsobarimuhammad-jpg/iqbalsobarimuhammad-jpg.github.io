"""Perkakas gedung yang bisa dimasuki: dinding berlubang, lantai bertingkat, tangga, eskalator, perabot, papan nama.
Denah ditulis di koordinat setempat (meter): x ke kanan, y ke belakang, muka gedung di -y."""
import numpy as np, contextlib
from jaring import Jaring
r2 = lambda v: round(float(v), 2)
PUTIH, KREM, ABU, HTM, KAYU, KAYU2 = (.90, .89, .86), (.86, .80, .68), (.55, .56, .57), (.05, .05, .055), (.62, .40, .22), (.40, .24, .13)
STN = (.62, .63, .65); PAPAN = (.03, .22, .13)
class Tanda:   # noqa
    """atlas tulisan: tempat dipesan saat membangun, digambar di akhir"""
    U, V = 4096, 4096
    def __init__(s): s.y = 0; s.L = []; s.ada = {}; s.rak = []   # satu rak per tinggi huruf
    def pesan(s, teks, rasio, bg, fg, tinggi=64, bentuk=''):
        k = (teks, round(rasio, 2), bg, fg, bentuk)
        if k in s.ada: return s.ada[k]
        if tinggi * rasio > 1000: tinggi = max(48, int(1000 / rasio) // 8 * 8)   # papan sangat lebar tidak perlu setajam itu
        w = min(int(tinggi * rasio), s.U - 4)
        R = [r for r in s.rak if tinggi <= r[2] <= tinggi * 1.5 + 8 and r[0] + w + 4 <= s.U]; r = min(R, key=lambda r: (r[2], s.U - r[0])) if R else None   # rak yang paling pas
        while r is None and s.y + tinggi + 4 > s.V - 8:   # hampir penuh: pakai sisa rak mana pun, kalau perlu huruf sedikit lebih kecil
            R = [r_ for r_ in s.rak if tinggi <= r_[2] and r_[0] + w + 4 <= s.U]; r = min(R, key=lambda r_: r_[2]) if R else None
            if r is None: tinggi = int(tinggi * .85); w = min(int(tinggi * rasio), s.U - 4)
            if tinggi < 20: raise SystemExit('atlas tanda penuh')
            s.kecil = getattr(s, 'kecil', 0) + 1
        if r is None:
            r = [0, s.y, tinggi]; s.rak.append(r); s.y += tinggi + 4
            if s.y > s.V: raise SystemExit('atlas tanda penuh')
        x, y = r[0], r[1]; r[0] += w + 4
        z = (x + 2, y + 2, w, tinggi); s.L.append((z, teks, bg, fg, bentuk)); s.ada[k] = uv = (z[0] / s.U, z[1] / s.V, (z[0] + w) / s.U, (z[1] + tinggi) / s.V); return uv
    def simpan(s, path):
        from PIL import Image, ImageDraw, ImageFont
        im = Image.new('RGB', (s.U, s.V), (90, 90, 90)); d = ImageDraw.Draw(im); w8 = lambda c: tuple(int(255 * v) for v in c); F = '/usr/share/fonts/opentype/inter/Inter-%s.otf'
        for (x, y, w, h), teks, bg, fg, bentuk in s.L:
            d.rectangle([x - 2, y - 2, x + w + 1, y + h + 1], fill=w8(bg))
            if bentuk == 'poster':
                d.rectangle([x + w * .12, y + h * .12, x + w * .88, y + h * .58], fill=w8(np.array(fg) * .8)); d.ellipse([x + w * .3, y + h * .18, x + w * .7, y + h * .52], fill=w8(np.array(bg) * .7))
                [d.rectangle([x + w * .15, y + h * (.66 + .09 * i), x + w * (.85 - .15 * i), y + h * (.70 + .09 * i)], fill=w8(fg)) for i in range(3)]; continue
            if bentuk == 'layar':
                [d.rectangle([x, y + int(h * i / 24), x + w, y + int(h * (i + 1) / 24)], fill=w8(np.array((.95, .45, .15)) * (1 - i / 24) + np.array((.10, .08, .30)) * (i / 24))) for i in range(24)]; d.ellipse([x + w * .80, y + h * .08, x + w * .90, y + h * .08 + w * .10], fill=(255, 226, 150)); d.polygon([(x, y + h), (x, y + h * .7), (x + w * .2, y + h * .5), (x + w * .42, y + h * .75), (x + w * .66, y + h * .45), (x + w, y + h * .8), (x + w, y + h)], fill=(28, 20, 44))
            baris = teks.split('\n'); n = len(baris); u = int(h * .74 / n); f = ImageFont.truetype(F % ('ExtraBold' if n == 1 or bentuk != 'kecil' else 'Bold'), u)
            while max(d.textlength(b, font=f) for b in baris) > w * .92: u -= 1; f = ImageFont.truetype(F % 'ExtraBold', u)
            for i, b in enumerate(baris): d.text((x + w / 2, y + h * (i + .5) / n), b, font=f, fill=w8(fg), anchor='mm')
        im.save(path, quality=93); print('tanda', len(s.L), 'tinggi terpakai', s.y, 'diselipkan', getattr(s, 'kecil', 0))
TANDA = Tanda()
class Gd:
    def __init__(s, nama, c, a, h=0.):
        s.n = nama; s.c = np.array(c, float); s.a = np.radians(a); s.J = Jaring(); s.ATAS = []; s.DND3 = []; s.LANGIT = []; s.ORANG = []; s.KURSI = []; s.LAMPU = []; s.ESK = []; s.PARKIR = []; s.LETAK = []; s.TITIK = {}; s.RUANG = []; s.GERAK = []; s.sel = None; s.sim = 'luar'; s.M = [(np.zeros(2), 0.)]; s.R = np.random.default_rng(sum(map(ord, nama)))
    # -- kerangka
    def lok(s, x, y):
        p = np.array([x, y], float)
        for o, a in reversed(s.M): c, z = np.cos(a), np.sin(a); p = o + np.array([p[0] * c - p[1] * z, p[0] * z + p[1] * c])
        c, z = np.cos(s.a), np.sin(s.a); return s.c + [p[0] * c - p[1] * z, p[0] * z + p[1] * c]
    def sudut(s): return s.a + sum(a for _, a in s.M)
    @contextlib.contextmanager
    def geser(s, x, y, a=0.): s.M.append((np.array([x, y], float), np.radians(a))); yield s; s.M.pop()
    @contextlib.contextmanager
    def di(s, sim): z = s.sim; s.sim = sim; yield s; s.sim = z
    # -- bidang
    def q(s, mat, P, UV=((0, 1), (1, 1), (1, 0), (0, 0)), C=PUTIH):
        C = np.asarray(C, float); C = np.append(C, 1.) if C.ndim == 1 and len(C) == 3 else C; s.J.quad(s.sim, mat, [[*s.lok(p[0], p[1]), p[2]] for p in P], UV, C)
    def datar(s, mat, x0, y0, x1, y1, h, C=PUTIH, k=1., bawah=False):
        P = [(x0, y0, h), (x1, y0, h), (x1, y1, h), (x0, y1, h)]; U = [(p[0] * k, -p[1] * k) for p in P]; s.q(mat, P[::-1] if bawah else P, U[::-1] if bawah else U, C)
    def tegak(s, mat, p, q, h0, h1, C=PUTIH, k=1., ao=False, lebih=0.):
        """dinding tegak, muka di sebelah KANAN arah p->q"""
        L = np.hypot(q[0] - p[0], q[1] - p[1]); u0 = p[0] * abs(q[0] - p[0]) / (L + 1e-9) + p[1] * abs(q[1] - p[1]) / (L + 1e-9); H = [(h0, 1.), (h1, 1.)]
        if ao and h1 - h0 > 1.4: H = [(h0, .70), (h0 + .45, .93), (h1 - .5, 1.), (h1, .82)]
        for (a, fa), (b, fb) in zip(H[:-1], H[1:]):
            ca, cb = [*(np.array(C) * fa), 1.], [*(np.array(C) * fb), 1.]; s.q(mat, [(*p, a), (*q, a), (*q, b), (*p, b)], [(u0 * k, -a * k), ((u0 + L) * k, -a * k), ((u0 + L) * k, -b * k), (u0 * k, -b * k)], [ca, ca, cb, cb])
    def kotak(s, mat, x0, y0, x1, y1, h0, h1, C=PUTIH, k=1., atas=True, bawah=False, padat=False, Ca=None):
        x0, x1 = min(x0, x1), max(x0, x1); y0, y1 = min(y0, y1), max(y0, y1); c = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]; C = np.array(C, float)
        for i in range(4): s.tegak(mat, c[i], c[(i + 1) % 4], h0, h1, C * (.86 if i % 2 else .94), k)
        if atas: s.datar(mat, x0, y0, x1, y1, h1, C if Ca is None else Ca, k)
        if bawah: s.datar(mat, x0, y0, x1, y1, h0, C * .7, k, True)
        if padat: s.tabrak([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], h0 if h0 > .8 else h0 - .1, max(h1, h0 + 1.0) if h1 < 1.3 else h1)
    def tabrak(s, P, h0, h1, tutup=True):
        for i in range(len(P) if tutup else len(P) - 1): a, b = s.lok(*P[i]), s.lok(*P[(i + 1) % len(P)]); s.DND3.append([r2(v) for v in (a[0], -a[1], b[0], -b[1], h0, h0, h1, h1)])
    def bayang(s, x0, y0, x1, y1, h, m=.22): s.datar_uv('bayang', x0 - m, y0 - m, x1 + m, y1 + m, h + .012)
    def datar_uv(s, mat, x0, y0, x1, y1, h, C=PUTIH, uv=((0, 1), (1, 1), (1, 0), (0, 0))): s.q(mat, [(x0, y0, h), (x1, y0, h), (x1, y1, h), (x0, y1, h)], uv, C)
    # -- bagian gedung
    def lantai(s, x0, y0, x1, y1, h, mat='d_ubin2', C=PUTIH, plafon=None, tebal=0., tepi=None, k=1., pijak=True):
        s.datar(mat, x0, y0, x1, y1, h, C, k)
        if tebal and tepi is not None:
            c = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]; [s.tegak('polos', c[i], c[(i + 1) % 4], h - tebal, h, tepi) for i in range(4)]
        if plafon: s.langit(x0, y0, x1, y1, h - tebal - .02, *plafon)
        if pijak: s.pijak(x0, y0, x1, y1, h)
    def pijak(s, x0, y0, x1, y1, h, h2=None):   # h2: tinggi di sisi y1 (landai sepanjang y)
        xm = (x0 + x1) / 2; a, b = s.lok(xm, y0), s.lok(xm, y1); s.ATAS.append([round(float(v), 3) for v in (a[0], -a[1], b[0], -b[1], h, h if h2 is None else h2, abs(x1 - x0) / 2)])
    def langit(s, x0, y0, x1, y1, h, mat='d_polos', C=PUTIH, k=1.):
        s.datar(mat, x0, y0, x1, y1, h, np.array(C) * .97, k, True); s.LANGIT.append([r2(v) for p in ((x0, y0), (x1, y0), (x1, y1), (x0, y1)) for v in (s.lok(*p) * [1, -1])] + [r2(h)])
    def dinding(s, p, q, h0, h1, buka=(), luar=('polos', KREM), dalam=('d_polos', PUTIH), t=.14, bingkai=(.9, .9, .9), tabrak=True):
        """luar = muka kanan arah p->q, dalam = muka kiri. buka: (s0, s1, bawah, atas, jenis) dihitung dari p dan dari h0"""
        p, q = np.array(p, float), np.array(q, float); L = np.hypot(*(q - p)); d = (q - p) / L; n = np.array([d[1], -d[0]]) * t / 2; at = lambda x, sg=0: tuple(p + d * x + n * sg); B = sorted(buka); x = 0.; R = []; padat = [[0., L]]
        for a, b, z0, z1, j in B:
            if a > x: R.append((x, a, h0, h1))
            if z0 > .01: R.append((a, b, h0, h0 + z0))
            if h0 + z1 < h1 - .01: R.append((a, b, h0 + z1, h1))
            x = b
            if j in ('pintu', 'lubang'): e = padat.pop(); padat += [[e[0], a], [b, e[1]]]
        if x < L: R.append((x, L, h0, h1))
        for a, b, z0, z1 in R:
            if luar: s.tegak(luar[0], at(a, 1), at(b, 1), z0, z1, luar[1], .5 if luar[0] in ('polos', 'seng') else 1.)
            if dalam: s.tegak(dalam[0], at(b, -1), at(a, -1), z0, z1, dalam[1], 1., z0 == h0 and z1 == h1)
        bk = np.array(bingkai)
        for a, b, z0, z1, j in B:   # kusen
            z0, z1 = h0 + z0, h0 + z1; m = 'polos' if luar and luar[0] in ('polos', 'seng') else 'd_polos'; s.q(m, [(*at(a, 1), z0), (*at(a, -1), z0), (*at(a, -1), z1), (*at(a, 1), z1)], C=bk * .85); s.q(m, [(*at(b, -1), z0), (*at(b, 1), z0), (*at(b, 1), z1), (*at(b, -1), z1)], C=bk * .85); s.q(m, [(*at(a, -1), z1), (*at(b, -1), z1), (*at(b, 1), z1), (*at(a, 1), z1)], C=bk * .7)
            if z0 > h0 + .01: s.q(m, [(*at(a, 1), z0), (*at(b, 1), z0), (*at(b, -1), z0), (*at(a, -1), z0)], C=bk)
            if j == 'jendela':
                nb = max(1, round((b - a) / 1.1)); s.q('kaca_ruang', [(*at(a), z0), (*at(b), z0), (*at(b), z1), (*at(a), z1)])
                for i in range(nb + 1): c = a + (b - a) * i / nb; c = min(max(c, a + .03), b - .03); [s.tegak('d_polos', at(c - .03 * g, .35 * g), at(c + .03 * g, .35 * g), z0, z1, bk) for g in (1, -1)]
                for zz in (z0, z1 - .06, (z0 * .35 + z1 * .65)): [s.tegak('d_polos', *((at(a, .35), at(b, .35)) if g > 0 else (at(b, -.35), at(a, -.35))), zz, zz + .06, bk) for g in (1, -1)]
            if j == 'pintu':   # daun pintu terbuka menempel dinding
                w = b - a; c = at(b, -1.); e = tuple(np.array(c) + d * w * .97 - n * .6)
                if b + w < L: s.tegak('d_kayu', e, tuple(np.array(c) - n * .6), z0 + .02, z1 - .04, KAYU, .8); s.tegak('d_kayu', tuple(np.array(c) - n * 1.1), tuple(np.array(e) - n * .5), z0 + .02, z1 - .04, KAYU, .8)
        if tabrak:
            for a, b in padat:
                if b - a > .02: s.tabrak([at(a), at(b)], h0 - .1, h1, False)
    def tangga(s, x0, x1, y0, y1, h0, h1, C=ABU, mat='d_ubin2', rel=(True, True), Cr=(.25, .27, .30)):
        """naik dari y0 (h0) ke y1 (h1)"""
        n = max(3, round(abs(h1 - h0) / .17)); dy = (y1 - y0) / n; dh = (h1 - h0) / n; maju = dy > 0
        s.kolong(x0, x1, y0, y1, h0, h1)
        for i in range(n):
            a, b, h = y0 + dy * i, y0 + dy * (i + 1), h0 + dh * (i + 1); s.datar(mat, x0, min(a, b), x1, max(a, b), h, C); s.tegak('d_polos', *(((x0, a), (x1, a)) if maju else ((x1, a), (x0, a))), h - dh, h, np.array(C) * .7)
        U = [(x0, y0, h0 - .12), (x1, y0, h0 - .12), (x1, y1, h1 - .22), (x0, y1, h1 - .22)]; U = U if not maju else U[::-1]; s.q('d_polos', U, C=(.62, .62, .62)); s.pijak(x0, y0, x1, y1, h0, h1)
        for x, ada, sg in ((x0, rel[0], -1), (x1, rel[1], 1)):
            for g in (1, -1): P = [(x, y0, h0 - .15), (x, y1, h1 - .25), (x, y1, h1 + .02), (x, y0, h0 + .06)]; s.q('d_polos', P if g > 0 else P[::-1], C=(.7, .7, .7))
            if ada:
                s.rel((x, y0, h0), (x, y1, h1), Cr); a, b = s.lok(x, y0), s.lok(x, y1); s.DND3.append([r2(v) for v in (a[0], -a[1], b[0], -b[1], h0 - .1, h1 - .3, h0 + 1.2, h1 + 1.2)])
    def rel(s, a, b, C=(.25, .27, .30), n=None, T=1.0):
        a, b = np.array(a, float), np.array(b, float); W = lambda p: [*s.lok(p[0], p[1]), p[2]]; L = np.linalg.norm(b - a); n = n or max(1, int(L / 1.2)); up = np.array([0, 0, 1.]); C = (*C, 1)
        for h in (T, T * .55): s.J.pipa(s.sim, 'polos', [W(a + up * h), W(b + up * h)], .028 if h == T else .016, 4, C)
        for i in range(n + 1): p = a + (b - a) * i / n; s.J.pipa(s.sim, 'polos', [W(p), W(p + up * T)], .018, 3, C)
    def rel_kaca(s, p, q, h):
        s.q('kaca_ruang', [(*p, h), (*q, h), (*q, h + 1.0), (*p, h + 1.0)]); W = lambda a, z: [*s.lok(*a), z]; s.J.pipa(s.sim, 'd_polos', [W(p, h + 1.05), W(q, h + 1.05)], .035, 6, (*STN, 1)); s.tabrak([p, q], h - .3, h + 1.25, False); L = np.hypot(q[0] - p[0], q[1] - p[1])
        for i in range(max(1, round(L / 3.)) + 1): t = i / max(1, round(L / 3.)); a = (p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t); s.J.pipa(s.sim, 'd_polos', [W(a, h), W(a, h + 1.05)], .022, 4, (*STN, 1))
    def kolong(s, x0, x1, y0, y1, h0, h1):
        """tutup kolong rendah di bawah tangga supaya orang tidak menyelinap lalu muncul menembus anak tangga"""
        if abs(h1 - h0) < 2.2: return
        for z in (1.3, 1.9): y = y0 + (y1 - y0) * z / (h1 - h0); s.tabrak([(x0, y), (x1, y)], h0 - .1, h0 + z - .45, False)
    def eskalator(s, x, y0, y1, h0, h1, turun=False):
        """berjalan dari y0 (h0) ke y1 (h1); turun = arah geraknya dibalik"""
        w = .52; d = np.sign(y1 - y0); a, b = y0 + d * 1.1, y1 - d * 1.1; Z = [(y0, h0), (a, h0), (b, h1), (y1, h1)]; s.arah_ = d
        s.kolong(x - w - .06, x + w + .06, a, b, h0, h1)
        for (ya, ha), (yb, hb) in zip(Z[:-1], Z[1:]):
            P = [(x - w, ya, ha + .02), (x + w, ya, ha + .02), (x + w, yb, hb + .02), (x - w, yb, hb + .02)]; L = np.hypot(yb - ya, hb - ha); v = (ya - y0) * d * (-1 if turun else 1); v2 = v + L * (-1 if turun else 1); U = [(0, -v), (1, -v), (1, -v2), (0, -v2)]
            if d < 0: P, U = P[::-1], U[::-1]
            s.q('d_eskalator', P, U, C=(.5, .5, .52))
            for sx in (-1, 1):
                X = x + sx * (w + .06)
                for g in (0, .14):
                    xx = X + sx * g; Q = [(xx, ya, ha - .75), (xx, yb, hb - .75), (xx, yb, hb + .16), (xx, ya, ha + .16)]; s.q('d_polos', Q, C=STN); s.q('d_polos', Q[::-1], C=STN)
                T = [(X, ya, ha + .16), (X, yb, hb + .16), (X + sx * .14, yb, hb + .16), (X + sx * .14, ya, ha + .16)]; T = T if np.cross(np.subtract(T[1], T[0]), np.subtract(T[3], T[0]))[2] > 0 else T[::-1]; s.q('d_polos', T, C=(.75, .75, .77)); s.q('kaca_ruang', [(X + sx * .07, ya, ha + .16), (X + sx * .07, yb, hb + .16), (X + sx * .07, yb, hb + .92), (X + sx * .07, ya, ha + .92)])
                W = lambda y, h: [*s.lok(X + sx * .07, y), h]; s.J.pipa(s.sim, 'd_polos', [W(ya, ha + .95), W(yb, hb + .95)], .045, 6, (.03, .03, .035, 1)); q0, q1 = s.lok(X + sx * .07, ya), s.lok(X + sx * .07, yb); s.DND3.append([r2(v) for v in (q0[0], -q0[1], q1[0], -q1[1], ha - .8, hb - .8, ha + 1.2, hb + 1.2)])
            Q = [(x - w - .2, ya, ha - .75), (x + w + .2, ya, ha - .75), (x + w + .2, yb, hb - .75), (x - w - .2, yb, hb - .75)]; s.q('d_polos', Q[::-1] if d > 0 else Q, C=(.8, .8, .8)); p0, p1 = s.lok(x, ya), s.lok(x, yb); s.ATAS.append([round(float(v), 3) for v in (p0[0], -p0[1], p1[0], -p1[1], ha + .02, hb + .02, w)])
        p0, p1 = s.lok(x, y0), s.lok(x, y1); s.ESK.append([r2(v) for v in ((p1[0], -p1[1], p0[0], -p0[1], h1, h0) if turun else (p0[0], -p0[1], p1[0], -p1[1], h0, h1))] + [w])
    def tanda(s, teks, p, q, h0, h1, bg=(.1, .2, .5), fg=(1, 1, 1), tebal=.08, u=64, nyala=1., bentuk='', dua=False):
        """papan nama; muka di sebelah kanan arah p->q"""
        L = np.hypot(q[0] - p[0], q[1] - p[1]); a, b, c, d = TANDA.pesan(teks, L / (h1 - h0), tuple(bg), tuple(fg), u, bentuk); d_ = np.array([(q[1] - p[1]) / L, -(q[0] - p[0]) / L]) * tebal
        for sg in ((1, -1) if dua else (1,)):
            P, Q = (p, q) if sg > 0 else (q, p); o = d_ * sg; A, B = np.array(P) + o, np.array(Q) + o; s.q('tanda', [(*A, h0), (*B, h0), (*B, h1), (*A, h1)], [(a, d), (c, d), (c, b), (a, b)], (1, 1, 1, nyala))
        if tebal > .03: k = [tuple(np.array(p) + d_ * .98), tuple(np.array(q) + d_ * .98), tuple(np.array(q) - (d_ if dua else 0)), tuple(np.array(p) - (d_ if dua else 0))]; [s.tegak('d_polos', k[i], k[(i + 1) % 4], h0, h1, np.array(bg) * .7) for i in (1, 3)]; [s.q('d_polos', [(*k[i], h) for i in I], C=np.array(bg) * .8) for h, I in ((h1, (0, 1, 2, 3)), (h0, (3, 2, 1, 0)))]
    def pelana(s, x0, y0, x1, y1, h, tk, mat='genteng', C=(1, .86, .8), lebih=.6, limas=False, dinding=KREM):
        """atap pelana, bubungan sejajar x"""
        X0, X1, Y0, Y1 = x0 - lebih, x1 + lebih, y0 - lebih, y1 + lebih; ym = (y0 + y1) / 2; tt = tk * (Y1 - Y0) / (y1 - y0); e = h - (tt - tk); g = (Y1 - Y0) / 2 * .8 if limas else 0; mr = np.hypot((Y1 - Y0) / 2, tt); k = .5; w = X1 - X0
        s.q(mat, [(X0, Y0, e), (X1, Y0, e), (X1 - g, ym, h + tk), (X0 + g, ym, h + tk)], [(0, mr * k), (w * k, mr * k), ((w - g) * k, 0), (g * k, 0)], C); s.q(mat, [(X1, Y1, e), (X0, Y1, e), (X0 + g, ym, h + tk), (X1 - g, ym, h + tk)], [(0, mr * k), (w * k, mr * k), ((w - g) * k, 0), (g * k, 0)], C)
        s.q('polos', [(X0, Y1, e - .02), (X1, Y1, e - .02), (X1, ym, h + tk - .04), (X0, ym, h + tk - .04)], C=(.55, .50, .44)); s.q('polos', [(X1, Y0, e - .02), (X0, Y0, e - .02), (X0, ym, h + tk - .04), (X1, ym, h + tk - .04)], C=(.55, .50, .44))
        for x, A, B in ((X0, Y1, Y0), (X1, Y0, Y1)):
            if limas: gx = X0 + g if x == X0 else X1 - g; s.J.quad(s.sim, mat, [[*s.lok(x, A), e], [*s.lok(x, B), e], [*s.lok(gx, ym), h + tk], [*s.lok(gx, ym), h + tk]], [(0, mr * k), ((Y1 - Y0) * k, mr * k), ((Y1 - Y0) / 2 * k, 0), ((Y1 - Y0) / 2 * k, 0)], (*C, 1), N=[*(s.lok(x, ym) - s.lok((X0 + X1) / 2, ym)), 6])
            else: xx = x0 if x == X0 else x1; yA, yB = (y1, y0) if x == X0 else (y0, y1); s.J.quad(s.sim, 'polos', [[*s.lok(xx, yA), h], [*s.lok(xx, yB), h], [*s.lok(xx, ym), h + tk], [*s.lok(xx, ym), h + tk]], C=(*dinding, 1), N=[*(s.lok(xx, ym) - s.lok((X0 + X1) / 2, ym)), 0])
        for P in (((X0, Y0), (X1, Y0)), ((X1, Y1), (X0, Y1))): s.tegak('polos', *P, e - .14, e + .03, (.35, .22, .16))
    def dudukkan(s):
        """Pinggul pada gerakan duduk ada 29 cm di belakang titik orangnya. Yang dekat kursi dipasang tepat di kursi itu dan ikut arahnya; yang di bangku atau sofa dimajukan 25 cm."""
        for o in s.ORANG:
            if not str(o[5]).startswith('Sitting'): continue
            x, y, k = o[0], -o[2], o[8]; d = np.array([np.sin(o[3]), -np.cos(o[3])]); K = [(np.hypot(c[0] - x, c[1] - y), c) for c in s.KURSI if abs(c[2] - o[1]) < .3 and c[3] * d[0] + c[4] * d[1] > .6]; j, c = min(K, key=lambda z: z[0], default=(9, None))
            if j < .5: d = np.array(c[3:5]); x, y = np.array(c[:2]) + d * (.29 * k - .04); o[3] = r2(np.arctan2(d[0], -d[1]))
            else: x, y = np.array([x, y]) + d * .25 * k
            o[0], o[2] = r2(x), r2(-y)
    def orang(s, x, y, h, a, j, gaya, baju=None, celana=None, skala=1., helm=None):
        """a = arah hadap setempat (derajat, 0 = +x, 90 = +y)"""
        helm = KNG if helm == BRU else helm   # tiga warna saja: kuning pekerja, merah petugas keselamatan, putih pimpinan
        p = s.lok(x, y); b = s.sudut() + np.radians(a); s.ORANG.append([r2(p[0]), r2(h), r2(-p[1]), r2(np.arctan2(np.cos(b), -np.sin(b))), j, gaya, [r2(v) for v in baju] if baju is not None else None, [r2(v) for v in celana] if celana is not None else None, skala] + ([list(helm)] if helm else [])); s.bayang(x - .22, y - .22, x + .22, y + .22, h, .12)
    def lampu(s, x, y, h, w=(1, .93, .82), j=6., k=1.): p = s.lok(x, y); s.LAMPU.append([*p, h, *w, j, k])
    def benda(s, n, x, y, h=0., a=0., sk=1.): p = s.lok(x, y); s.LETAK.append((n, p, h, float(s.sudut() + np.radians(a)), sk))
    def titik(s, n, x, y, h, a=90.): p = s.lok(x, y); s.TITIK[n] = [r2(p[0]), r2(h), r2(-p[1]), round(float(s.sudut() + np.radians(a)), 3)]
    def ruangan(s, n, x, y, h): p = s.lok(x, y); s.RUANG.append([r2(p[0]), r2(h), r2(-p[1]), n])   # untuk uji: harus bisa dicapai dengan jalan kaki
    def kendara(s, x, y, a, j, h=None): p = s.lok(x, y); s.PARKIR.append([r2(p[0]), r2(p[1]), r2(s.sudut() + np.radians(a)), j] + ([r2(h)] if h is not None else []))
    def gerak(s, j, a, b, **k):   # benda bergerak, dihidupkan skrip/hidup.gd: jenis, titik awal, titik akhir (x, y, h setempat)
        z = lambda p: [r2(v) for v in (s.lok(p[0], p[1])[0], p[2], -s.lok(p[0], p[1])[1])]; s.GERAK.append(dict(j=j, a=z(a), b=z(b), **k))
    # -- perabot
    def meja(s, x, y, w, d, h, T=.74, C=KAYU, kaki=(.25, .26, .28), padat=True, panel=False):
        s.kotak('d_kayu', x - w / 2, y - d / 2, x + w / 2, y + d / 2, h + T - .04, h + T, C, bawah=True); s.bayang(x - w / 2, y - d / 2, x + w / 2, y + d / 2, h)
        if panel: s.kotak('d_kayu', x - w / 2 + .04, y - d / 2 + .04, x + w / 2 - .04, y + d / 2 - .12, h, h + T - .04, np.array(C) * .85, atas=False)
        else: [s.kotak('d_polos', x + a * (w / 2 - .05) - .02, y + b * (d / 2 - .05) - .02, x + a * (w / 2 - .05) + .02, y + b * (d / 2 - .05) + .02, h, h + T - .04, kaki, atas=False) for a in (-1, 1) for b in (-1, 1)]
        if padat: s.tabrak([(x - w / 2, y - d / 2), (x + w / 2, y - d / 2), (x + w / 2, y + d / 2), (x - w / 2, y + d / 2)], h - .1, h + 1.05)
    def kursi(s, x, y, h, a=90, C=(.60, .36, .20), T=.45):
        """a = arah hadap orang yang duduk"""
        p = s.lok(x, y); b = s.sudut() + np.radians(a); s.KURSI.append((p[0], p[1], h, np.cos(b), np.sin(b)))
        with s.geser(x, y, a - 90):
            s.kotak('d_polos', -.20, -.20, .20, .20, h + T - .04, h + T, C, bawah=True); s.kotak('d_polos', -.20, -.22, .20, -.19, h + T + .12, h + T + .42, C); [s.kotak('d_polos', i * .18 - .015, j * .18 - .015, i * .18 + .015, j * .18 + .015, h, h + T + (.40 if j < 0 else 0), (.2, .2, .22), atas=False) for i in (-1, 1) for j in (-1, 1)]; s.bayang(-.2, -.2, .2, .2, h, .1)
    def lemari(s, x0, y0, x1, y1, h, T, C=KAYU2, isi=None): s.kotak('d_kayu', x0, y0, x1, y1, h, h + T, C, padat=True); s.bayang(x0, y0, x1, y1, h)
    def rak(s, p, q, h, T=2.1, d=.35, n=5, C=(.80, .78, .74), isi='buku', padat=True):
        """rak isi, punggung di garis p->q, muka di sebelah kanan"""
        p, q = np.array(p, float), np.array(q, float); L = np.hypot(*(q - p)); a = np.degrees(np.arctan2(q[1] - p[1], q[0] - p[0]))
        with s.geser(*p, a):
            s.kotak('d_polos', 0, -d, L, 0, h, h + .10, np.array(C) * .7); s.tegak('d_polos', (0, -.03), (L, -.03), h + .1, h + T, np.array(C) * .82); s.kotak('d_polos', 0, -d, .03, 0, h, h + T, C); s.kotak('d_polos', L - .03, -d, L, 0, h, h + T, C); s.bayang(0, -d, L, 0, h)
            for i in range(n + 1): z = h + .1 + (T - .14) * i / n; s.kotak('d_polos', .03, -d, L - .03, -.03, z, z + .03, C, bawah=i > 0)
            W = {'buku': [(.62, .14, .10), (.12, .26, .52), (.10, .40, .24), (.80, .62, .16), (.45, .16, .40), (.85, .82, .74)], 'kosmetik': [(.95, .62, .70), (.98, .90, .92), (.60, .80, .85), (.90, .75, .50)], 'sembako': [(.85, .16, .10), (.95, .75, .12), (.12, .48, .24), (.92, .92, .88), (.14, .32, .70), (.90, .45, .10)], 'sepatu': [(.92, .92, .92), (.12, .12, .13), (.55, .20, .12), (.20, .35, .60)], 'mainan': [(.95, .25, .20), (.20, .60, .95), (.98, .80, .15), (.30, .80, .35), (.75, .35, .85)]}[isi]
            for i in range(n):
                z = h + .13 + (T - .14) * i / n; hh = (T - .14) / n - .05; x = .06
                while x < L - .12:
                    w = min(s.R.uniform(.14, .55), L - .06 - x); c = np.array(W[s.R.integers(len(W))]) * s.R.uniform(.8, 1.08); t = hh * s.R.uniform(.55, .92); y = -d + .05; s.tegak('d_barang', (x, y), (x + w - .012, y), z, z + t, np.minimum(c, 1), 1.); s.datar('d_polos', x, y, x + w - .012, -.05, z + t, np.minimum(c, 1) * .8); x += w
            if padat: s.tabrak([(0, -d), (L, -d), (L, 0), (0, 0)], h - .1, h + T)
    def gantungan(s, x, y, h, a=0, L=1.6, n=9):
        with s.geser(x, y, a):
            W = lambda x, y, z: [*s.lok(x, y), z]; s.J.pipa(s.sim, 'd_polos', [W(-L / 2, 0, h + 1.45), W(L / 2, 0, h + 1.45)], .018, 4, (*STN, 1)); [s.J.pipa(s.sim, 'd_polos', [W(g * L / 2, 0, h), W(g * L / 2, 0, h + 1.45)], .018, 4, (*STN, 1)) for g in (-1, 1)]; w0 = np.array([(.85, .85, .82), (.12, .13, .16), (.55, .20, .18), (.25, .38, .55), (.75, .62, .42), (.35, .45, .32)][s.R.integers(6)]); s.bayang(-L / 2, -.2, L / 2, .2, h)
            for i in range(n):
                xx = -L / 2 + .12 + (L - .24) * i / (n - 1); c = np.clip(w0 * s.R.uniform(.7, 1.15) + s.R.uniform(-.06, .06, 3), 0, 1); T = [(xx, -.22, h + .62), (xx, .22, h + .62), (xx, .20, h + 1.30), (xx, -.20, h + 1.30)]; s.q('d_kain', T, C=c); s.q('d_kain', T[::-1], C=c * .85); s.tegak('d_kain', (xx - .03, -.21), (xx + .03, -.21), h + .62, h + 1.32, c); s.tegak('d_kain', (xx + .03, .21), (xx - .03, .21), h + .62, h + 1.32, c)
            s.tabrak([(-L / 2, -.25), (L / 2, -.25), (L / 2, .25), (-L / 2, .25)], h - .1, h + 1.5)
    def kasir(s, x, y, h, a=0, w=1.8, C=(.75, .73, .70)):
        with s.geser(x, y, a): s.kotak('d_kayu', -w / 2, -.3, w / 2, .3, h, h + 1.0, C, padat=True); s.kotak('d_polos', -.2, -.05, .2, 0, h + 1.02, h + 1.32, (.08, .08, .1)); s.tegak('d_nyala', (.18, .005), (-.18, .005), h + 1.05, h + 1.29, (.35, .62, .85)); s.bayang(-w / 2, -.3, w / 2, .3, h)
    def layar(s, p, q, h0, h1, C=(.10, .30, .60)): s.tegak('d_polos', p, q, h0, h1, (.03, .03, .03)); d = np.array([q[1] - p[1], p[0] - q[0]], float); d /= np.hypot(*d); a, b = np.array(p, float), np.array(q, float); t = (b - a) / np.hypot(*(b - a)) * .03; s.tegak('d_nyala', tuple(a + t + d * .012), tuple(b - t + d * .012), h0 + .03, h1 - .03, C)
    def lampu_plafon(s, x, y, h, w=.9, d=.25): s.datar('d_nyala', x - w / 2, y - d / 2, x + w / 2, y + d / 2, h - .015, (1., .98, .92), 1., True)
KERJA = ((.10, .19, .36), (.10, .19, .36)); ORANYE = ((.86, .34, .05), (.09, .13, .24)); KNG, PTH, MRH, BRU = (.93, .66, .03), (.88, .88, .86), (.75, .06, .04), (.05, .20, .60); BIRU = (.05, .20, .42)
def silinder(g, x, y, h0, h1, r, C, n=14, r1=None, tutup=True, padat=False, mat=None, k=.5):
    mat = mat or ('d_polos' if g.sim[0] != 'l' else 'polos'); r1 = r if r1 is None else r1; t = np.linspace(0, 2 * np.pi, n + 1); c, z = np.cos(t), np.sin(t); C = np.asarray(C, float)
    for i in range(n):
        f = .86 + .14 * np.cos(t[i] - .8); P = [(x + r * c[i], y + r * z[i], h0), (x + r * c[i + 1], y + r * z[i + 1], h0), (x + r1 * c[i + 1], y + r1 * z[i + 1], h1), (x + r1 * c[i], y + r1 * z[i], h1)]; w = 2 * np.pi * r / n; g.q(mat, P, [(i * w * k, 0), ((i + 1) * w * k, 0), ((i + 1) * w * k, -(h1 - h0) * k), (i * w * k, -(h1 - h0) * k)], C * f)
        if tutup and r1 > .02: g.q(mat, [(x, y, h1), (x + r1 * c[i], y + r1 * z[i], h1), (x + r1 * c[i + 1], y + r1 * z[i + 1], h1), (x, y, h1)], C=C)
    if padat: g.tabrak([(x + r * np.cos(a), y + r * np.sin(a)) for a in np.arange(0, 6.2, np.pi / 4)], h0 - .1, h1)
# -------------------------------------------------------------------- isi ruang
SERAGAM = {'sd': ((.74, .74, .73), (.42, .03, .03)), 'smp': ((.74, .74, .73), (.02, .05, .20)), 'sma': ((.74, .74, .73), (.30, .32, .35)), 'tk': ((.95, .62, .12), (.10, .32, .60)), 'guru': ((.52, .42, .26), (.45, .35, .20)), 'batik': ((.40, .18, .10), (.06, .06, .08))}
def isi_ruang(g, jenis, w, d, h, T, tk='sd', orang=True):
    """ruang 0..w x 0..d, pintu di dinding y=0 sebelah kiri; papan tulis di dinding kanan (x=w)"""
    g.ruangan(jenis, 2.95 if jenis == 'perpus' else w / 2, d / 2, h); R = g.R; ks = {'tk': .72, 'sd': .86}.get(tk, 1.)
    for x in np.arange(w * .25, w, w * .5):
        for y in (d * .28, d * .72): g.lampu_plafon(x, y, h + T, 1.1, .28)
    if jenis == 'kelas':
        g.tegak('d_polos', (w - .10, d * .22), (w - .10, d * .78), h + .85, h + 2.05, (.50, .34, .18)); g.tegak('d_polos', (w - .115, d * .22 + .06), (w - .115, d * .78 - .06), h + .91, h + 1.99, (.93, .94, .94) if tk in ('sma', 'kuliah') else PAPAN); g.meja(w - .95, d * .24, .7, 1.2, h, .74, KAYU2, panel=True); g.kursi(w - .45, d * .24, h, 180)
        for i, (t, c, f) in enumerate((('A B C D E', (.98, .86, .30), (.7, .1, .1)), ('1 2 3 4 5', (.35, .75, .95), (1, 1, 1))) if tk in ('tk', 'sd') else (('RAJIN PANGKAL PANDAI', (.12, .30, .55), (1, 1, 1)), ('JADWAL PIKET', (.92, .92, .88), (.1, .1, .1)))): g.tanda(t, (1.2 + i * 2.6 + 1.9, d - .09), (1.2 + i * 2.6, d - .09), h + T - .95, h + T - .5, c, f, .02, 48)
        nx, ny = (4, 3) if w > 6 else (3, 3); sr = SERAGAM.get(tk, SERAGAM['sma']); ts = .74 * ks if tk != 'tk' else .5
        for i in range(nx):
            for j in range(ny):
                x, y = .95 + i * (w - 3.0) / (nx - .4), d * (.20 + .30 * j) + .1; cm = [(.95, .35, .30), (.98, .80, .20), (.30, .70, .95), (.40, .80, .40)][(i + j) % 4] if tk == 'tk' else KAYU; g.meja(x + .52, y, .5, 1.05, h, ts, cm)
                for z in (-.26, .26):
                    g.kursi(x + .02, y + z, h, 0, cm if tk == 'tk' else (.55, .34, .20), .45 * ks)
                    if orang and R.random() < .42: cw = R.random() < .5; g.orang(x + .06, y + z, h, 0, 'wanita2' if cw else ['pria1', 'pria2'][R.integers(2)], 'Sitting_Idle' if R.random() < .7 else 'Sitting_Talking', *sr, round(ks * R.uniform(.96, 1.02), 2))
        if orang: g.orang(w - 1.0, d * .55, h, 180, ['wanita2', 'bapak'][R.integers(2)], 'Ngobrol', *SERAGAM['guru'])
    elif jenis == 'hrd':   # meja wawancara dan deretan pelamar
        g.meja(w * .62, d * .62, 1.8, .8, h, .74, KAYU2, panel=True); g.kursi(w * .62, d * .62 + .75, h, -90, HTM); g.kotak('d_polos', w * .62 - .5, d * .62 - .1, w * .62 - .2, d * .62 + .2, h + .74, h + .80, (.92, .92, .9)); g.layar((w * .62 + .7, d * .62 + .05), (w * .62 + .25, d * .62 + .05), h + .82, h + 1.12); [g.kursi(w * .62 + x, d * .62 - .85, h, 90, (.12, .20, .36)) for x in (-.4, .4)]
        [g.kursi(.45, y, h, 0, (.12, .20, .36)) for y in np.arange(1.8, d - .6, .75)]; g.lemari(w - .5, 1., w - .1, d - .8, h, 1.9, (.52, .55, .58)); g.tanda('LOWONGAN KERJA', (3.6, d - .09), (1.2, d - .09), h + 1.5, h + 2.3, (.08, .26, .50), (1, .9, .4), .02, 48)
        if orang: g.orang(w * .62, d * .62 + .7, h, -90, 'wanita2', 'Sitting_Talking', *SERAGAM['batik']); g.orang(w * .62 - .4, d * .62 - .8, h, 90, 'pria1', 'Sitting_Idle', (.90, .90, .88), (.05, .05, .07)); g.orang(.5, 2.55, h, 0, 'pria2', 'Sitting_Idle', (.90, .90, .88), (.05, .05, .07)); g.orang(.5, 4.05, h, 0, 'wanita1', 'Sitting_Idle', (.86, .86, .84), (.05, .05, .07))
    elif jenis == 'k3':   # helm, rompi, poster keselamatan
        for j_ in range(3): g.kotak('d_kayu', .5, d - .5, w - .5, d - .1, h + .5 + j_ * .5, h + .54 + j_ * .5, (.60, .58, .52), bawah=True); [silinder(g, x, d - .3, h + .54 + j_ * .5, h + .72 + j_ * .5, .13, [(.95, .75, .08), (.92, .92, .90), (.85, .16, .10), (.14, .34, .70)][int(x / 1.6) % 4], 8, .07) for x in np.arange(.8, w - .6, .42)]
        g.tabrak([(.4, d - .5), (w - .4, d - .5)], h - .1, h + 1.8, False); [g.kursi(x, y, h, 180, (.20, .42, .32)) for x in (1.4, 2.3, 3.2) for y in np.arange(1.9, d - 1.4, .7)]; g.gantungan(w - 1.3, d - 1.4, h, 0, 1.6, 8); g.tanda('UTAMAKAN KESELAMATAN', (.09, 1.2), (.09, d - 1.6), h + 1.5, h + 2.2, (.06, .42, .22), (1, 1, 1), .02, 48)
        if orang: g.orang(1.4, 2.6, h, 180, 'pria1', 'Sitting_Idle', *KERJA, helm=KNG); g.orang(2.3, 3.3, h, 180, 'pria2', 'Sitting_Idle', *KERJA, helm=KNG); g.orang(.75, d * .55, h, 0, 'bapak', 'Ngobrol', (.82, .84, .84), (.08, .09, .13), helm=PTH)
    elif jenis in ('rapat', 'direksi'):
        L_ = w * .5 if jenis == 'rapat' else 1.9; g.meja(w * .5, d * .52, L_, 1.3 if jenis == 'rapat' else .9, h, .74, KAYU2, panel=True)
        if jenis == 'rapat': [g.kursi(x, d * .52 + s_ * 1.0, h, -90 * s_, HTM) for x in np.arange(w * .5 - L_ / 2 + .4, w * .5 + L_ / 2, .8) for s_ in (-1, 1)]; g.layar((w - .1, d * .30), (w - .1, d * .74), h + 1.0, h + 2.1, (.12, .30, .50))
        else: g.kursi(w * .5, d * .52 + .9, h, -90, (.16, .08, .05), .5); [g.kursi(w * .5 + x, d * .52 - .95, h, 90, (.16, .08, .05)) for x in (-.5, .5)]; g.lemari(.8, d - .5, w - .8, d - .1, h, 1.2); g.tanda('PT LAVA BAJA NUSANTARA', (w * .5 + 1.9, d - .09), (w * .5 - 1.9, d - .09), h + 1.7, h + 2.2, BIRU, (1, 1, 1), .02, 48); g.kotak('d_kain', w - 1.1, 1.6, w - .3, 4.2, h + .1, h + .45, (.24, .12, .08), padat=True)
        if orang: g.orang(w * .5, d * .52 + (1.0 if jenis == 'rapat' else .85), h, -90, 'bapak', 'Sitting_Talking', (.88, .88, .86), (.04, .05, .09)); g.orang(w * .5 - .4, d * .52 - .95, h, 90, 'pria1', 'Sitting_Idle', *SERAGAM['batik'])
    elif jenis == 'loker':
        for y0_, sg_ in ((d - .1, 1), (d * .45, 1)):
            for i in range(int((w - 1.6) / .5)): x = .5 + i * .5; g.kotak('d_polos', x, y0_ - .5, x + .48, y0_, h, h + 1.9, (.34, .44, .52) if i % 2 else (.40, .50, .58)); g.kotak('d_polos', x + .36, y0_ - .52, x + .40, y0_ - .5, h + .9, h + 1.1, STN)
            g.tabrak([(.5, y0_ - .5), (.5 + int((w - 1.6) / .5) * .5, y0_ - .5), (.5 + int((w - 1.6) / .5) * .5, y0_), (.5, y0_)], h - .1, h + 1.9)
        g.kotak('d_kayu', 1.2, d * .68, w - 1.8, d * .68 + .4, h + .38, h + .44, KAYU, padat=True, bawah=True)
        if orang: g.orang(2.4, d * .62 + .1, h, 60, 'pria2', 'Pinggang', *KERJA)
    elif jenis == 'musala':
        g.datar('d_kain', .3, 1.2, w - .3, d - .3, h + .012, (.30, .52, .34)); [g.datar('d_kain', x, y, x + .7, y + 1.25, h + .02, (.60, .22, .20)) for x in np.arange(.7, w - 1, .85) for y in (d - 1.7, d - 3.2)]; g.rak((w - .1, 3.), (w - .1, 1.4), h, 1.2, .3, 3)
    elif jenis in ('guru', 'dosen', 'admin'):
        for i in range(3):
            for j in range(2): x, y = 1.6 + i * (w - 2.2) / 2.6, d * .32 + j * d * .36; g.meja(x, y, 1.2, .6, h, .74, KAYU2, panel=True); g.kursi(x, y + .55, h, -90, (.12, .12, .14)); g.kotak('d_polos', x - .5, y - .2, x - .2, y + .15, h + .74, h + .74 + R.uniform(.05, .22), (.92, .92, .9)); g.layar((x + .42, y + .02), (x + .02, y + .02), h + .80, h + 1.08)
        g.lemari(w - .5, d * .3, w - .1, d * .8, h, 1.9); g.lemari(.6, d - .5, 2.6, d - .1, h, 1.1, (.5, .52, .54)); g.tanda({'guru': 'RUANG GURU', 'dosen': 'RUANG DOSEN', 'admin': 'ADMINISTRASI'}[jenis], (3.2 + 2, d - .09), (3.2, d - .09), h + 1.9, h + 2.3, (.12, .30, .22), tebal=.02, u=48)
        if orang: g.orang(1.6, d * .32 + .5, h, -90, 'wanita2', 'Sitting_Idle', *SERAGAM['guru']); g.orang(w * .62, d * .55, h, 200, 'bapak', 'Ngobrol', *SERAGAM['batik']); g.orang(w * .62 - .8, d * .52, h, 20, 'wanita1', 'Ngobrol', *SERAGAM['guru'])
    elif jenis == 'perpus':
        for i in range(3): x = 2.2 + i * 1.5; g.rak((x, 1.8), (x, d - .5), h, 1.9); g.rak((x + .02, d - .5), (x + .02, 1.8), h, 1.9)
        g.rak((w - .1, d - .3), (w - .1, 1.), h, 2.1); g.meja(1.0, d * .6, .8, 2.4, h, .74, KAYU); [g.kursi(.45 if k else 1.6, d * .6 + z, h, 0 if k else 180) for k in (0, 1) for z in (-.8, 0, .8)]; g.kasir(w * .55, .75, h, 0, 1.6, KAYU2)
        if orang: g.orang(.52, d * .6, h, 0, 'wanita2', 'Sitting_Idle', *SERAGAM.get(tk, SERAGAM['sma']), ks); g.orang(1.6, d * .6 + .8, h, 180, 'pria1', 'Sitting_Idle', *SERAGAM.get(tk, SERAGAM['sma']), ks)
    elif jenis == 'komputer':
        for j in range(3):
            y = 1.5 + j * (d - 2.2) / 2.6; g.meja(w * .5, y, w - 2.6, .6, h, .74, (.80, .80, .78))
            for i in range(5): x = 1.7 + i * (w - 3.4) / 4; g.layar((x + .22, y - .05), (x - .22, y - .05), h + .84, h + 1.14, (.12, .34, .58)); g.kotak('d_polos', x - .23, y - .10, x + .23, y - .055, h + .82, h + 1.16, HTM); g.kursi(x, y + .52, h, -90, (.10, .11, .14)); (orang and R.random() < .35) and g.orang(x, y + .48, h, -90, ['pria1', 'pria2', 'wanita2'][R.integers(3)], 'Sitting_Idle', *SERAGAM.get(tk, SERAGAM['sma']))
        g.tanda('LAB KOMPUTER', (w * .5 + 1.4, d - .09), (w * .5 - 1.4, d - .09), h + 2.2, h + 2.7, (.08, .20, .42), tebal=.02, u=48)
    elif jenis == 'ipa':
        for i in range(3): x = 1.6 + i * (w - 3) / 2.2; g.meja(x, d * .52, .9, d - 3.0, h, .85, (.16, .18, .20), panel=True); [g.kotak('d_polos', x - .15, y, x + .02, y + .12, h + .85, h + 1.05 + .1 * (k % 2), [(.4, .75, .9), (.9, .5, .3), (.5, .85, .5)][k % 3]) for k, y in enumerate(np.arange(d * .52 - (d - 3.2) / 2, d * .52 + (d - 3.4) / 2, .7))]
        g.lemari(w - .5, 1., w - .1, d - 1, h, 2.0, (.72, .74, .75)); g.tanda('LAB IPA', (3.2, d - .09), (1.2, d - .09), h + 2.1, h + 2.6, (.10, .36, .30), tebal=.02, u=48)
        if orang: g.orang(2.6, d * .5, h, 180, 'wanita2', 'Pinggang', (.93, .94, .95), (.1, .1, .14))
    elif jenis == 'kantin':
        g.kotak('d_ubin2', .4, d - 1.6, w - .4, d - 1.0, h, h + 1.0, (.90, .88, .82), padat=True); g.rak((w - .4, d - .1), (.4, d - .1), h, 2.0, .3, 4, isi='sembako'); g.tanda('KANTIN', (1.2 + 2.6, d - 1.62), (1.2, d - 1.62), h + 2.3, h + 2.85, (.75, .16, .08), (1, .92, .5), .06, 48)
        for i in range(2): x = 2.0 + i * 3.2; g.meja(x, d * .36, 1.8, .7, h, .74, (.72, .50, .28)); [g.kursi(x + z, d * .36 + s_ * .62, h, -90 * s_, (.15, .45, .75)) for z in (-.5, .5) for s_ in (-1, 1)]
        if orang: g.orang(w * .5, d - .62, h, -90, 'wanita2', 'Diam', (.70, .20, .25), (.1, .1, .12)); g.orang(2.5, d * .36 + .58, h, -90, 'pria2', 'Sitting_Talking', *SERAGAM.get(tk, SERAGAM['sma']), ks); g.orang(1.5, d * .36 - .58, h, 90, 'pria1', 'Sitting_Talking', *SERAGAM.get(tk, SERAGAM['sma']), ks)
    elif jenis == 'uks':
        for i in range(2): x = 1.8 + i * 2.4; g.kotak('d_polos', x - .45, d - 2.2, x + .45, d - .2, h + .25, h + .55, (.92, .94, .95), padat=True); g.kotak('d_kain', x - .4, d - .6, x + .4, d - .25, h + .55, h + .66, (.75, .88, .92)); g.bayang(x - .45, d - 2.2, x + .45, d - .2, h)
        g.lemari(w - .5, 1.2, w - .1, 2.6, h, 1.8, (.86, .88, .88)); g.meja(w - 1.6, 1.4, 1.2, .6, h, .74, KAYU2, panel=True); g.tanda('UKS', (w - .09, d * .75), (w - .09, d * .45), h + 1.9, h + 2.4, (.92, .95, .95), (.75, .06, .06), .02, 48)
def blok(g, n, lt, ruang, tk, luar, lis, tangga=True, FH=3.5, h0=.30, w=7.2, d=7., s=2.2, orang_lt=(0, 1), atap=(1, .82, .74), W2=None):
    """sebaris ruang kelas berselasar; ruang 0..n*w x 0..d, selasar di y -s..0, tangga di ujung kanan"""
    LX = n * w; TX = LX + (3.2 if tangga and lt > 1 else 0); nama = g.sim; T = FH - .18; lc = np.array(lis); w2 = W2 or lis
    for l in range(lt):
        h = h0 + l * FH
        with g.di(f'dalam{l}'):
            g.lantai(0, 0, LX, d, h, 'd_ubin2', (.88, .88, .84)); g.lantai(0, -s, TX, 0, h, 'd_ubin2', (.78, .74, .68))
            for i in range(n):
                jn = ruang[(l * n + i) % len(ruang)]; g.langit(i * w, 0, (i + 1) * w, d, h + T, 'd_plafon')
                with g.geser(i * w, 0), g.di(f'isi{l}_{int(g.lok(i * w, 0)[0] // 16)}_{int(g.lok(i * w, 0)[1] // 16)}'): isi_ruang(g, jn, w, d, h, T, tk, l in orang_lt)
            g.langit(0, -s, TX, 0, h + T, 'd_polos', (.86, .86, .84)); [g.lampu_plafon(x, -s / 2, h + T, .5, .5) for x in np.arange(w / 2, LX, w)]
            for i in range(1, n): g.dinding((i * w, 0), (i * w, d), h, h + T, luar=('d_polos', (.90, .89, .84)), dalam=('d_polos', (.90, .89, .84)))
        with g.di('luar'):
            for a, b, t in (((TX, d), (0, d), 0), ((0, d), (0, 0), 1), ((LX if TX == LX else TX, 0), (TX, d), 2)):
                L = np.hypot(b[0] - a[0], b[1] - a[1]); B = [(TX - (i + 1) * w + 1.0 + (LX - TX) * 0 - (TX - LX) * 0, TX - (i + 1) * w + 1.0 + 4.6, 1.5, 2.6, 'jendela') for i in range(n)] if t == 0 and TX == LX else [(TX - LX + (n - 1 - i) * w + 1.2, TX - LX + (n - 1 - i) * w + 6.0, 1.5, 2.6, 'jendela') for i in range(n)] if t == 0 else []
                g.dinding(a, b, h - (h0 if l == 0 else .18), h + T, [(p, q_, z0 + (h0 if l == 0 else .18), z1 + (h0 if l == 0 else .18), j) for p, q_, z0, z1, j in B], ('polos', luar), ('d_polos', (.90, .89, .84)))
            B = [z for i in range(n) for z in ((i * w + .5, i * w + 1.5, 0, 2.15, 'pintu'), (i * w + 2.7, i * w + 6.8, .95, 2.35, 'jendela'))]; g.dinding((0, 0), (LX, 0), h, h + T, B, ('polos', luar), ('d_polos', (.90, .89, .84)), bingkai=np.minimum(lc * 1.1 + .1, 1)); g.tegak('polos', (0, -.085), (.5, -.085), h, h + .9, lis, .5)
            for i in range(n): g.tegak('polos', (i * w + 1.5, -.085), ((i + 1) * w + (.5 if i < n - 1 else 0), -.085), h, h + .9, lis, .5); g.tanda({'kelas': f'KELAS {l * n + i + 1}', 'guru': 'RUANG GURU', 'perpus': 'PERPUSTAKAAN', 'komputer': 'LAB KOMPUTER', 'ipa': 'LAB IPA', 'kantin': 'KANTIN', 'uks': 'UKS', 'dosen': 'RUANG DOSEN', 'hrd': 'HRD', 'k3': 'RUANG K3', 'rapat': 'RUANG RAPAT', 'direksi': 'DIREKSI', 'loker': 'LOKER', 'musala': 'MUSALA', 'admin': 'ADMINISTRASI'}[ruang[(l * n + i) % len(ruang)]], (i * w + .5, -.08), (i * w + 1.5, -.08), h + 2.22, h + 2.45, (.10, .16, .24), tebal=.02, u=32)
            for x in np.arange(0, LX + .1, w / 2): x = min(max(x, .12), LX - .12) if TX == LX else max(x, .12); g.kotak('polos', x - .13, -s + .02, x + .13, -s + .28, (0 if l == 0 else h - .18), h + T, (.92, .91, .87), .5, atas=False); g.tabrak([(x - .13, -s), (x + .13, -s), (x + .13, -s + .28), (x - .13, -s + .28)], h - .3, h + T)
            g.tegak('polos', (0, -s), (TX, -s), h - (h0 if l == 0 else .18) - .0, h, (.62, .60, .56), .5); g.kotak('polos', -.05, -s - .05, TX + .05, -s + .12, h + T - .30, h + T + .18, luar, .5, bawah=True)
            if l:   # pagar selasar atas
                g.kotak('polos', 0, -s, TX, -s + .12, h, h + .92, luar, .5); g.kotak('polos', 0, -s - .03, TX, -s + .15, h + .92, h + 1.02, lis, .5); g.tabrak([(0, -s + .06), (TX, -s + .06)], h - .3, h + 1.35, False); g.dinding((0, 0), (0, -s), h, h + .95, (), ('polos', luar), ('polos', luar)); g.dinding((TX, -s), (TX, 0), h, h + .95, (), ('polos', luar), ('polos', luar))
    if h0 > .2: g.pijak(0, -s - .75, TX, -s, 0.02, h0); g.kotak('polos', 0, -s - .38, TX, -s, 0, h0 / 2, (.66, .64, .60), .5)
    H = h0 + lt * FH
    if TX > LX:
        for l in range(lt - 1):
            h = h0 + l * FH
            with g.di(f'dalam{l}'):
                if l == 0: g.lantai(LX, 0, TX, d, h, 'd_ubin2', (.70, .68, .64))
                g.dinding((LX, 0), (LX, d), h, h + FH, luar=('d_polos', (.90, .89, .84)), dalam=None, tabrak=False); xm = LX + 1.62; g.tangga(xm + .08, TX - .08, .05, 4.5, h, h + FH / 2, (.74, .72, .68), rel=(True, False)); g.lantai(LX + .08, 4.5, TX - .08, 6.9, h + FH / 2, 'd_ubin2', (.74, .72, .68)); g.datar('d_polos', LX + .08, 4.5, TX - .08, 6.9, h + FH / 2 - .15, (.7, .7, .7), 1., True); g.tangga(LX + .08, xm - .08, 4.5, .05, h + FH / 2, h + FH, (.74, .72, .68), rel=(False, True))
                if l == 0: g.tabrak([(LX + .08, 1.6), (xm - .08, 1.6)], h - .1, h + 2.0, False)
        with g.di(f'dalam{lt - 1}'): g.dinding((LX, 0), (LX, d), h0 + (lt - 1) * FH, H - .18, luar=('d_polos', (.90, .89, .84)), dalam=None, tabrak=False); g.langit(LX, 0, TX, d, H - .2); g.rel((LX + 1.62, .05, H - FH), (TX - .08, .05, H - FH)); g.tabrak([(LX + 1.62, .05), (TX - .08, .05)], H - FH - .2, H - FH + 1.2, False)
    with g.di('luar'): g.pelana(0, -s, TX, d, H - .02, 2.3, 'genteng', atap, .7, dinding=luar)
    return TX
def tiang_bendera(g, x, y):
    with g.di('luar'):
        g.kotak('polos', x - .9, y - .9, x + .9, y + .9, 0, .25, (.86, .84, .80), .5); g.kotak('polos', x - .5, y - .5, x + .5, y + .5, .25, .5, (.92, .90, .86), .5, padat=True); W = lambda a, b, z: [*g.lok(a, b), z]; g.J.pipa('luar', 'polos', [W(x, y, .5), W(x, y, 8.2)], .045, 8, (.88, .88, .90, 1)); P = [(0, 0), (.5, .10), (1.0, -.06), (1.5, .05)]
        for (a, b), (c, d) in zip(P[:-1], P[1:]):
            for z0, z1, w in ((7.55, 8.05, (.78, .03, .03)), (7.05, 7.55, (.94, .94, .94))): Q = [(x + a + .05, y + b, z0 - a * .10), (x + c + .05, y + d, z0 - c * .10), (x + c + .05, y + d, z1 - c * .10), (x + a + .05, y + b, z1 - a * .10)]; g.q('polos', Q, C=w); g.q('polos', Q[::-1], C=w)
def pagar_keliling(g, W, D, gx, gw, nama, bg, fg=(1, 1, 1), C=(.86, .80, .68), besi=(.10, .30, .22), sub=None, T=1.9, pos=True):
    """tembok sisi & belakang, pagar besi di muka, gapura bertulisan; gx = tengah gerbang, gw = lebarnya"""
    X, Y = W / 2 - .15, D / 2 - .15
    with g.di('luar'):
        for a, b in (((X, -Y), (X, Y)), ((X, Y), (-X, Y)), ((-X, Y), (-X, -Y))): g.dinding(a, b, 0, T, (), ('polos', C), ('polos', C), .16); d = np.subtract(b, a); L = np.hypot(*d); d = d / L; n = np.array([-d[1], d[0]]) * .12; P = [np.array(a) - n, np.array(b) - n, np.array(b) + n, np.array(a) + n]; g.q('polos', [(*p, T) for p in P], C=np.array(C) * .8)
        for a, b in ((-X, gx - gw / 2 - .5), (gx + gw / 2 + .5, X)):
            if b - a < .4: continue
            g.kotak('polos', a, -Y - .1, b, -Y + .1, 0, .55, C, .5); g.tabrak([(a, -Y), (b, -Y)], 0, T + .4, False); n = max(1, round((b - a) / 3)); [g.kotak('polos', a + (b - a) * i / n - .16, -Y - .17, a + (b - a) * i / n + .16, -Y + .17, 0, T, C, .5) for i in range(n + 1)]; W_ = lambda x, z: [*g.lok(x, -Y), z]; [g.J.pipa('luar', 'polos', [W_(a, z), W_(b, z)], .025, 4, (*besi, 1)) for z in (.75, T - .2)]; [g.J.pipa('luar', 'polos', [W_(x, .55), W_(x, T - .05)], .012, 3, (*besi, 1)) for x in np.arange(a + .2, b, .22)]
        TG = 3.6 if gw < 7 else 4.6
        for x in (gx - gw / 2 - .3, gx + gw / 2 + .3): g.kotak('polos', x - .32, -Y - .32, x + .32, -Y + .32, 0, TG, C, .5); g.kotak('polos', x - .36, -Y - .36, x + .36, -Y + .36, 0, .7, np.array(bg) * .9, .5); g.tabrak([(x - .32, -Y - .32), (x + .32, -Y - .32), (x + .32, -Y + .32), (x - .32, -Y + .32)], 0, 5)
        g.kotak('polos', gx - gw / 2 - .8, -Y - .25, gx + gw / 2 + .8, -Y + .25, TG - .15, TG + 1.05, np.array(bg) * .8, .5, bawah=True); g.tanda(nama, (gx - gw / 2 - .5, -Y - .25), (gx + gw / 2 + .5, -Y - .25), TG, TG + .92, bg, fg, .03, 96); g.tanda(sub or nama, (gx + gw / 2 + .5, -Y + .25), (gx - gw / 2 - .5, -Y + .25), TG, TG + .92, bg, fg, .03, 64)
        for sg in (-1, 1): x = gx + sg * (gw / 2 - .1); g.rel((x, -Y + .1, .05), (x, -Y + gw / 2, .05), besi, 8, 1.6); g.tabrak([(x, -Y + .1), (x, -Y + gw / 2)], 0, 2, False)
        if pos:   # pos satpam
            px = gx + (gw / 2 + 2.3) * (1 if gx + gw / 2 + 4 < X else -1); py = -Y + 2.6
            with g.geser(px, py): kios(g, 2.2, 2.0, 2.5, (.90, .88, .82), bg, 'POS SATPAM')
        g.lampu(gx, -Y + 1, 3.4)
def kios(g, w, d, T, C, lis, nama, orang=True):
    a, b = w / 2, d / 2
    with g.di('luar'):
        g.dinding((-a, -b), (a, -b), 0, T, [(.4, w - .4, 1., 2.1, 'jendela')], ('polos', C)); g.dinding((a, -b), (a, b), 0, T, [(.4, d - .4, 1., 2.1, 'jendela')], ('polos', C)); g.dinding((a, b), (-a, b), 0, T, [(w - 1.2, w - .3, 0, 2.05, 'lubang')], ('polos', C)); g.dinding((-a, b), (-a, -b), 0, T, [(.4, d - .4, 1., 2.1, 'jendela')], ('polos', C)); g.kotak('polos', -a - .35, -b - .35, a + .35, b + .35, T, T + .18, lis, .5, bawah=True); g.tanda(nama, (-a + .1, -b - .07), (a - .1, -b - .07), T - .36, T - .08, lis, tebal=.03, u=32)
    with g.di('dalam0'): g.lantai(-a, -b, a, b, .06, 'd_ubin2'); g.meja(.2, -b + .45, 1.2, .5, .06, .74, KAYU2); g.kursi(.2, -b + .95, .06, -90, HTM)
    if orang: g.orang(.2, -b + .92, .06, -90, 'bapak', 'Sitting_Idle', (.92, .92, .90), (.03, .04, .09))
def lapangan(g, x, y, W, D, basket=True):
    with g.di('luar'):
        g.datar('polos', x - W / 2, y - D / 2, x + W / 2, y + D / 2, .035, (.17, .38, .30), .25); P = .055
        for a in ((-W / 2 + .3, -D / 2 + .3, W / 2 - .3, -D / 2 + .38), (-W / 2 + .3, D / 2 - .38, W / 2 - .3, D / 2 - .3), (-W / 2 + .3, -D / 2 + .3, -W / 2 + .38, D / 2 - .3), (W / 2 - .38, -D / 2 + .3, W / 2 - .3, D / 2 - .3), (-W / 2 + .3, -.04, W / 2 - .3, .04)): g.datar('polos', x + a[0], y + a[1], x + a[2], y + a[3], P, (.92, .92, .88))
        n = 20; [g.q('polos', [(x + r_ * np.cos(t), y + r_ * np.sin(t), P) for r_, t in ((1.5, 2 * np.pi * i / n), (1.58, 2 * np.pi * i / n), (1.58, 2 * np.pi * (i + 1) / n), (1.5, 2 * np.pi * (i + 1) / n))], C=(.92, .92, .88)) for i in range(n)]
        if basket:
            for sg in (-1, 1):
                yy = y + sg * (D / 2 - .5); W_ = lambda a, b, z: [*g.lok(a, b), z]; g.J.pipa('luar', 'polos', [W_(x, yy, 0), W_(x, yy, 3.0), W_(x, yy - sg * .9, 3.5)], .07, 6, (.15, .25, .5, 1)); g.kotak('polos', x - .9, yy - sg * .9 - .03, x + .9, yy - sg * .9 + .03, 2.9, 3.95, (.94, .94, .94), .5, bawah=True); g.kotak('polos', x - .3, yy - sg * .9 - .035, x + .3, yy - sg * .9 + .035, 3.05, 3.5, (.75, .12, .08), .5); g.J.pipa('luar', 'polos', [W_(x + .23 * np.cos(t), yy - sg * 1.2 + .23 * np.sin(t), 3.05) for t in np.linspace(0, 2 * np.pi, 11)], .015, 4, (.85, .30, .05, 1)); g.tabrak([(x - .12, yy - .12), (x + .12, yy - .12), (x + .12, yy + .12), (x - .12, yy + .12)], 0, 3)
def gabung_bahan(J, LANTAI, ATAP, cat=1.):
    """nomor lapis tekstur disimpan di alfa warna supaya satu bahan cukup untuk semua lapis"""
    D = {'d_polos': (0, .5), 'd_ubin': (1, 1 / 1.6), 'd_ubin2': (2, 1 / 1.6), 'd_kayu': (3, .6), 'd_plafon': (4, 1 / 2.4), 'd_kain': (5, 1.), 'd_barang': (6, 1.), 'd_eskalator': (7, 1.), 'd_nyala': (8, 1.), 'd_bata': (9, .5)}
    for (n, m), q in list(J.d.items()):
        for T, nama in ((LANTAI, 'lantai'), (ATAP, 'atap'), (D, 'dalam')):
            if m in T:
                lp, sk = T[m] if isinstance(T[m], tuple) else (T[m], 1.); del J.d[(n, m)]; z = J.d.setdefault((n, nama), [[], [], [], [], [], 0]); w = np.vstack(q[3]).copy(); w[:, :3] = np.clip(w[:, :3], 0, 1) ** (cat if nama == 'atap' else 1.); w[:, 3] = lp / 16
                z[4].append(np.vstack(q[4]) + z[5]); z[5] += q[5]; z[0].append(np.vstack(q[0])); z[1].append(np.vstack(q[1])); z[2].append(np.vstack(q[2]) * np.float32(sk)); z[3].append(w); break
