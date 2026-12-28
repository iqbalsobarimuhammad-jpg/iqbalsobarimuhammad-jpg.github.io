"""Pohon ringan: batang + kartu daun dari daun_atlas. Warna titik: r = teduh, a = lentur angin."""
import numpy as np, os; from jaring import Jaring
R = np.random.default_rng(5); A = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'aset', 'model'))
SEL = {'rimbun': (0, 0), 'sirip': (.5, 0), 'palem': (0, .5), 'rumput': (.5, .5)}
def uv(s): x, y = SEL[s]; e = .004; return [(x + e, y + .5 - e), (x + .5 - e, y + .5 - e), (x + .5 - e, y + e), (x + e, y + e)]
def kartu(J, n, p, pus, u, sel, t=1., a=.5, tegak=0.):
    """kartu daun menghadap acak, normal keluar dari pusat tajuk supaya bayangannya lembut"""
    d = R.normal(size=3); d[2] = d[2] * (1 - tegak) + .15; d /= np.linalg.norm(d); x = np.cross(d, R.normal(size=3)); x /= np.linalg.norm(x); y = np.cross(d, x); p = np.asarray(p, float); N = p - pus; N = N / (np.linalg.norm(N) + 1e-6) + [0, 0, .35]
    J.quad(n, 'daun_kartu', [p - x * u - y * u, p + x * u - y * u, p + x * u + y * u, p - x * u + y * u], uv(sel), (t, t, t, a), N)
def batang(J, n, P, r, sisi=6):
    P = np.asarray(P, float)
    for i in range(len(P) - 1):
        a = 2 * np.pi * np.arange(sisi + 1) / sisi; c = np.stack([np.cos(a), np.sin(a), 0 * a], 1); L = np.linalg.norm(P[i + 1] - P[i])
        for k in range(sisi): J.quad(n, 'kulit_kayu', [P[i] + c[k] * r[i], P[i] + c[k + 1] * r[i], P[i + 1] + c[k + 1] * r[i + 1], P[i + 1] + c[k] * r[i + 1]], [(k / sisi, i * L / 2), ((k + 1) / sisi, i * L / 2), ((k + 1) / sisi, (i + 1) * L / 2), (k / sisi, (i + 1) * L / 2)], (1, 1, 1, 0), c[k] + c[k + 1])
def rindang(J, n, T=8.5, r=3.9, kn=170, sel='rimbun', u=(.75, 1.25)):
    h = T - r * .95; batang(J, n, [[0, 0, -.2], [.1, .05, h * .45], [0, .15, h * .85]], [.24, .17, .13]); pus = np.array([0, 0, h + r * .25]); G = [np.array([np.cos(a) * r * q, np.sin(a) * r * q, h + z]) for a, q, z in [(k * 2.4, .28 + .1 * (k % 3), R.uniform(-.2, r * .75)) for k in range(6)]]
    for g in G: batang(J, n, [[0, .15, h * .75], g * [.6, .6, 1] - [0, 0, .5]], [.09, .04], 4)
    for i in range(kn):
        g = G[i % 6]; d = R.normal(size=3); d /= np.linalg.norm(d); d *= [1, 1, .72]; p = g + d * r * .56 * R.uniform(.55, 1); t = .42 + .58 * np.clip((p[2] - h + r * .35) / (r * 1.3), 0, 1) * np.clip(.35 + np.linalg.norm(p - pus) / r, 0, 1); kartu(J, n, p, pus, R.uniform(*u), sel, t, .5)
def glodokan(J, n, T=9.5):
    batang(J, n, [[0, 0, -.2], [0, 0, T * .9]], [.12, .04], 5)
    for i in range(120): z = R.random() ** 1.15; q = .16 + .95 * np.sin(np.pi * min(1, .16 + z * .86)) ** .8; a = R.random() * 6.283; h = .9 + z * (T - .9); rr = q * np.sqrt(R.uniform(.3, 1)); p = [rr * np.cos(a), rr * np.sin(a), h]; kartu(J, n, p, np.array([0, 0, h - .3]), R.uniform(.42, .72), 'rimbun', .4 + .6 * rr / (q + .01), .25, .6)
def palem(J, n, T=7.5, kn=17, L=3.1):
    batang(J, n, [[0, 0, -.2], [.05, 0, T * .3], [.02, .03, T * .7], [0, 0, T]], [.27, .22, .19, .15], 7)
    for i in range(kn):
        a = i * 2.4; e = 1.15 - 1.5 * i / kn; w = .82; P = []; p = np.array([0, 0, T]); 
        for k in range(5): P.append(p.copy()); s = e - k * .36; p = p + np.array([np.cos(a) * np.cos(s), np.sin(a) * np.cos(s), np.sin(s)]) * L / 4
        d = np.array([-np.sin(a), np.cos(a), 0])
        for k in range(4):
            x, y = SEL['palem']; u0, u1 = x + .5 * k / 4 + .002, x + .5 * (k + 1) / 4 - .002; t = .55 + .45 * (1 - i / kn)
            for sd in (1, -1): dn = np.array([0, 0, -.22 * w]); J.quad(n, 'daun_kartu', [P[k], P[k + 1], P[k + 1] + d * sd * w + dn, P[k] + d * sd * w + dn], [(u0, y + .25), (u1, y + .25), (u1, y + (.004 if sd > 0 else .496)), (u0, y + (.004 if sd > 0 else .496))], [(t * .75,) * 3 + (.3 + .15 * k,), (t * .75,) * 3 + (.45 + .15 * k,), (t, t, t, .5 + .15 * k), (t, t, t, .3 + .15 * k)], np.array([np.cos(a) * .4, np.sin(a) * .4, 1]) + d * sd * .4)
def perdu(J, n, r=.6, kn=22):
    for i in range(kn): d = R.normal(size=3); d /= np.linalg.norm(d); d[2] = abs(d[2]) * .9; p = d * r * R.uniform(.4, .85); kartu(J, n, p + [0, 0, .08], np.zeros(3), r * R.uniform(.45, .7), 'rimbun', .35 + .65 * p[2] / r, .2)
def rumput(J, n):
    for a in (0, 1.05, 2.1): c, s = np.cos(a) * .55, np.sin(a) * .55; J.quad(n, 'daun_kartu', [[-c, -s, 0], [c, s, 0], [c, s, .62], [-c, -s, .62]], uv('rumput'), [(.5, .5, .5, 0), (.5, .5, .5, 0), (1, 1, 1, .5), (1, 1, 1, .5)], [0, 0, 1])
J = Jaring(); rindang(J, 'rindang_a'); rindang(J, 'rindang_b', 11, 5.2, 210, 'rimbun', (1., 1.6)); rindang(J, 'sirip', 9.5, 5., 150, 'sirip', (1.2, 1.9)); glodokan(J, 'glodokan'); palem(J, 'palem'); palem(J, 'palem_kecil', 3.4, 13, 2.0); perdu(J, 'perdu'); rumput(J, 'rumput')
rindang(J, 'jauh', 9, 4.6, 26, 'rimbun', (1.9, 2.6)); J.simpan(A + '/pohon.glb'); print({n: sum(len(t) for t in q[4]) for (n, m), q in J.d.items() if m == 'daun_kartu'})
