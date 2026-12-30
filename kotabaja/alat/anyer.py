"""Jalan Raya Anyer: kawasan kimia Ciwandan, dua pabrik kimia yang bisa dimasuki, pantai pasir, dan mercusuar. Semua nama perusahaan karangan."""
import numpy as np, shapely, susut
from shapely import Polygon, box
from shapely.ops import unary_union
from gedung import *
from kimia import etilena, klorin
from pesisir import pantai, mercusuar, PASIR
AWAL, UJUNG = -3357., susut.titik(-17760., -8800.)[1]   # x tempat jalan Anyer mulai; y batas selatan wilayah main
LAHAN = {'etilena': [(-12041.7, -2752.2), -155.5, 190, 180, 430], 'klorin': [(-11215.2, -2079.1), 48.7, 160, 140, 380], 'mercusuar': [(-17534.1, -6483.9), 48., 56, 62, 420], 'pantai': [(-17724.1, -8361.2), 84.8, 190, 140, 400]}
GERBANG = {'etilena': (-62., 12.), 'klorin': (50., 11.), 'mercusuar': (0., 7.), 'pantai': (0., 11.)}
LINGKAR = [(-12041.7, -2752.2, 142.), (-11215.2, -2079.1, 118.), (-17534.1, -6483.9, 58.), (-17724.1, -8361.2, 128.)]
LAHAN = {n: [susut.titik(*c), *r] for n, (c, *r) in LAHAN.items()}; LINGKAR = [(*susut.titik(x, y), r) for x, y, r in LINGKAR]
BANGUN = {'etilena': etilena, 'klorin': klorin, 'pantai': pantai, 'mercusuar': mercusuar}
KAMPUNG = [box(*susut.titik(-17620, -6640, 'pesisir'), *susut.titik(-17100, -6200, 'pesisir')), box(*susut.titik(-17900, -8560, 'pantai'), *susut.titik(-17400, -7650, 'pantai'))]   # ruas bertrotoar dan bertoko
NAMA = ['PT RESIN BIRU LAUT', 'PT POLIMER ARUS SELAT', 'PT ASAM TIRTA KENCANA', 'PT KARET SINTETIS WARINGIN', 'PT PELARUT CAHAYA ANYER', 'PT TANGKI SAMUDERA RAYA', 'PT PUPUK DAUN EMAS', 'PT KIMIA LEMBAYUNG', 'PT GAS KENCANA SELAT', 'PT GARAM MURNI PANTURA']
LAYAR = [[-7250., 1500., -7200., 4600., 640., .3], [-6900., 300., -7500., 1900., 700., .6]]
def lok(n, x, y): c, a, *_ = LAHAN[n]; a = np.radians(a); return c[0] + np.cos(a) * x - np.sin(a) * y, c[1] + np.sin(a) * x + np.cos(a) * y
def kotak(n, x0, y0, x1, y1): return Polygon([lok(n, *p) for p in ((x0, y0), (x1, y0), (x1, y1), (x0, y1))])
def kolam_pantai(): c, a, w, d, _ = LAHAN['pantai']; return kotak('pantai', -w / 2, PASIR[1][0], w / 2, d / 2 + 60)   # bagian lahan yang berair: dasar lautnya diteruskan ke bawah pasir
def landai():
    """tanah pantai yang menurun ke laut: [ax, az, dx, dz, setengah lebar, [jarak, tinggi, ...]] untuk dunia.gd"""
    c, a, w, d, _ = LAHAN['pantai']; p, q = lok('pantai', 0, PASIR[0][0]), lok('pantai', 0, PASIR[0][0] + 1); return [[round(p[0], 2), round(-p[1], 2), round(q[0] - p[0], 5), round(-(q[1] - p[1]), 5), w / 2, [round(float(v), 3) for s, h in PASIR for v in (s - PASIR[0][0], h)]]]
