"""Lukis atlas: daun (alfa), muka bangunan (+peta cahaya malam), papan nama fiktif, ubin plaza."""
import numpy as np, random, math, os
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops
import sys; PH = sys.argv[sys.argv.index('--sumber') + 1] + '/ph/'; D = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'aset', 'tekstur')) + '/'
R = random.Random(7); np.random.seed(7)
def potong(f, kotak=None):
    i = Image.open(PH + 'm/' + f).convert('RGB'); i = i.crop(kotak) if kotak else i; a = np.asarray(i).astype(int).max(2); al = Image.fromarray((np.clip((a - 26) * 9, 0, 255)).astype(np.uint8)).filter(ImageFilter.MinFilter(3)); i = i.convert('RGBA'); i.putalpha(al); return i
def pisah(f, amb=250):
    from scipy import ndimage as nd
    i = potong(f); a = np.asarray(i)[:, :, 3] > 90; l, n = nd.label(a); o = []
    for s in nd.find_objects(l):
        h, w = s[0].stop - s[0].start, s[1].stop - s[1].start
        if h * w > amb * 12: o.append(i.crop((s[1].start, s[0].start, s[1].stop, s[0].stop)))
    return o
def tempel(k, d, x, y, sudut, skala, terang=1.):
    d = d.resize((max(2, int(d.width * skala)), max(2, int(d.height * skala))), Image.LANCZOS).rotate(sudut, expand=True, resample=Image.BICUBIC)
    if terang != 1: r = np.asarray(d).astype(float); r[:, :, :3] *= terang; d = Image.fromarray(np.clip(r, 0, 255).astype(np.uint8))
    k.alpha_composite(d, (max(0, min(k.width - d.width, int(x - d.width / 2))), max(0, min(k.height - d.height, int(y - d.height / 2)))))
def daun():
    A = Image.new('RGBA', (1024, 1024)); L = [d for d in pisah('island_tree_01/textures/island_tree_01_leaves_diff_1k.jpg') if d.height > 200]; Jk = pisah('jacaranda_tree/textures/jacaranda_tree_leaves_diff_1k.jpg', 2000); Sm = [d for d in pisah('tree_small_02/textures/tree_small_02_leaves_diff_1k.jpg') if d.width < 200 and d.height < 200]
    k = Image.new('RGBA', (512, 512))   # rimbun
    for n in range(230):
        r = 225 * math.sqrt(R.random()); a = R.random() * 6.283; tempel(k, R.choice(L), 256 + r * math.cos(a), 256 + r * math.sin(a), math.degrees(-a) - 90 + R.uniform(-50, 50), R.uniform(.16, .27), .55 + .55 * n / 230)
    A.paste(k, (0, 0)); k = Image.new('RGBA', (512, 512))   # menyirip
    for n in range(26):
        r = 150 * math.sqrt(R.random()); a = R.random() * 6.283; tempel(k, R.choice(Jk), 256 + r * math.cos(a), 256 + r * math.sin(a), R.uniform(0, 360), R.uniform(.22, .38), .6 + .5 * n / 26)
    A.paste(k, (512, 0)); k = Image.new('RGBA', (512, 512)); d = ImageDraw.Draw(k)   # pelepah palem (batang mendatar)
    for s in (1, -1):
        for i in range(62):
            t = i / 61; x = 14 + 470 * t; y = 256 + 46 * t * t * 0; l = 225 * math.sin(math.pi * min(1, .12 + t * .92)) ** .7 * (1 - .25 * t); a = s * (1.12 - .55 * t) + R.uniform(-.07, .07); x2, y2 = x + l * math.cos(a), y + l * math.sin(a); g = R.randint(-14, 18); c = (62 + g + int(22 * t), 92 + g + int(18 * t), 34 + g // 2, 255); n = np.array([-(y2 - y), x2 - x]) / (l + 1) * 4.6
            d.polygon([(x - n[0], y - n[1]), (x + l * .4 * math.cos(a) - n[0] * 1.2, y + l * .4 * math.sin(a) - n[1] * 1.2), (x2, y2), (x + n[0], y + n[1])], fill=c)
    d.line([(0, 256), (500, 256)], fill=(120, 118, 60, 255), width=8); A.paste(k, (0, 512)); k = Image.new('RGBA', (512, 512)); g = potong('grass_medium_01/textures/grass_medium_01_diff_1k.jpg', (0, 760, 860, 1024))   # rumput
    for n in range(9): tempel(k, g.crop((200, 0, 470, 140)) if n % 2 else g.crop((560, 0, 850, 110)), 90 + 41 * n, 430 + R.randint(-24, 10), 0, R.uniform(1.1, 1.6), R.uniform(.8, 1.1))
    A.paste(k, (512, 512)); r = np.asarray(A).copy(); al = r[:, :, 3] > 8   # isi warna di balik alfa
    from scipy import ndimage as nd
    ix = nd.distance_transform_edt(~al, return_distances=False, return_indices=True); r[:, :, :3] = r[:, :, :3][tuple(ix)]; Image.fromarray(r).save(D + 'daun_atlas.png', optimize=True)
    Image.open(PH + 'm/island_tree_01/textures/island_tree_01_branches_diff_1k.jpg').resize((512, 512)).save(D + 'kulit_kayu.jpg', quality=85)
F = lambda s, b=True: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf' if b else '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', s)
def tex(n, w, h, tint=None, k=1.):
    i = Image.open(D + n + '_w.jpg').convert('RGB'); i = i.resize((int(w * k), int(w * k))) ; o = Image.new('RGB', (w, h)); [o.paste(i, (x, y)) for x in range(0, w, i.width) for y in range(0, h, i.height)]
    if tint:   # terangkan dulu ke rata-rata 215 supaya warna cat keluar
        a = np.asarray(o).astype(float); a = a * (222 / a.mean((0, 1))) ; o = Image.fromarray(np.clip(a * np.array(tint) / 255, 0, 255).astype(np.uint8))
    return o
def lembut(k, kotak, a, r=10):
    m = Image.new('L', k.size, 0); ImageDraw.Draw(m).rectangle(kotak, fill=a); k.paste((0, 0, 0), (0, 0), m.filter(ImageFilter.GaussianBlur(r)))
def kaca(k, e, x0, y0, x1, y1, daun=2, kus=(48, 44, 40), nyala=None, tirai=None):
    w, h = x1 - x0, y1 - y0; g = np.linspace(0, 1, h)[:, None, None]; c = np.array([54, 68, 80]) * (1 - g) + np.array([20, 25, 30]) * g; c = np.repeat(c, w, 1); yy, xx = np.mgrid[0:h, 0:w]; c += (((xx + yy * .6) % (w * 1.1) < w * .22)[:, :, None]) * 14
    if tirai: c[: int(h * .86), : int(w * .3)] = c[: int(h * .86), : int(w * .3)] * .5 + np.array(tirai) * .5 * (.85 + .15 * np.sin(xx[: int(h * .86), : int(w * .3)] * .7))[:, :, None]
    k.paste(Image.fromarray(np.clip(c, 0, 255).astype(np.uint8)), (x0, y0)); d = ImageDraw.Draw(k)
    for i in range(daun + 1): x = x0 + w * i // daun; d.rectangle([x - 4, y0, x + 4, y1], fill=kus)
    for y in (y0, y1): d.rectangle([x0 - 4, y - 4, x1 + 4, y + 4], fill=kus)
    d.rectangle([x0 - 10, y1 + 4, x1 + 10, y1 + 13], fill=(140, 136, 128)); lembut(k, [x0, y0 - 4, x1, y0 + 8], 110, 6)
    if nyala: ImageDraw.Draw(e).rectangle([x0 + 5, y0 + 5, x1 - 5, y1 - 5], fill=nyala)
def noda(k, y0=0, n=9, kuat=60):
    m = Image.new('L', k.size, 0); d = ImageDraw.Draw(m)
    for _ in range(n): x = R.randrange(k.width); l = R.randint(40, 190); d.polygon([(x, y0), (x + R.randint(3, 13), y0), (x + 5, y0 + l)], fill=R.randint(kuat // 2, kuat))
    k.paste((34, 32, 28), (0, 0), m.filter(ImageFilter.GaussianBlur(3)))
def muka():
    """8x4 sel 256: baris 0 toko, 1-2 lantai atas, 3 rumah/polos"""
    A = Image.new('RGB', (2048, 1024)); E = Image.new('RGB', (2048, 1024)); C = [(236, 230, 214), (214, 206, 190), (226, 214, 176), (188, 206, 210), (222, 190, 170), (200, 212, 186), (240, 238, 232), (178, 180, 184)]
    for c in range(8):
        k = tex('cat_tembok', 256, 256, C[c]); e = Image.new('RGB', (256, 256)); d = ImageDraw.Draw(k)   # --- toko
        if c in (0, 3, 5):   # rolling door tertutup
            r = tex('rolling', 226, 196, [(150, 160, 170), 0, 0, (120, 146, 120), 0, (178, 150, 120)][c]); k.paste(r, (15, 60)); d.rectangle([13, 50, 243, 62], fill=(66, 66, 66)); lembut(k, [15, 58, 241, 74], 150)
        elif c in (1, 4, 7):   # toko buka
            k.paste({1: (44, 36, 28), 4: (70, 62, 58), 7: (96, 108, 118)}[c], (12, 52, 244, 256)); g = ImageDraw.Draw(k); W_ = lambda a=60, b=210: (R.randint(a, b), R.randint(a, b), R.randint(a, b))
            if c == 1:   # warung sembako: rencengan, stoples, karung
                for y in (128, 170):
                    g.rectangle([18, y, 238, y + 4], fill=(120, 104, 84)); x = 20
                    while x < 228: w = R.randint(9, 17); h = R.randint(16, 28); g.rounded_rectangle([x, y - h, x + w, y], 3, fill=R.choice([(196, 60, 44), (214, 170, 60), (60, 110, 80), (220, 214, 200), (70, 96, 150), (150, 92, 50)])); g.rectangle([x + 2, y - h * .7, x + w - 2, y - h * .4], fill=(236, 232, 220)); x += w + R.randint(1, 4)
                for x in range(22, 236, 13):
                    w = R.choice([(214, 60, 50), (40, 120, 190), (230, 180, 40), (50, 150, 90), (200, 90, 150)]); [g.rectangle([x, y, x + 9, y + 8], fill=w) for y in range(60, 60 + 10 * R.randint(3, 5), 10)]
                for x in range(20, 100, 26): g.rounded_rectangle([x, 206, x + 24, 256], 7, fill=(206, 196, 170))
                g.rectangle([112, 204, 244, 256], fill=(134, 98, 66)); g.rectangle([108, 198, 246, 206], fill=(196, 186, 166)); [g.rounded_rectangle([x, 180, x + 15, 199], 3, fill=W_(90, 220)) for x in range(116, 238, 19)]
            elif c == 4:   # toko baju: gantungan dan manekin
                for y in (74, 150):
                    g.rectangle([20, y, 236, y + 3], fill=(200, 200, 200)); x = 24
                    while x < 222: w = W_(70, 225); q = R.randint(15, 20); g.polygon([(x + 3, y + 4), (x + q - 3, y + 4), (x + q, y + 14), (x + q - 4, y + 16), (x + q - 4, y + 56), (x + 4, y + 56), (x + 4, y + 16), (x, y + 14)], fill=w); x += q + 1
                for x in (52, 196): w = W_(90, 230); g.ellipse([x - 9, 126, x + 9, 148], fill=(222, 200, 180)); g.polygon([(x - 20, 154), (x + 20, 154), (x + 15, 206), (x + 24, 252), (x - 24, 252), (x - 15, 206)], fill=w)
                g.rectangle([90, 214, 160, 256], fill=(150, 110, 80))
            else:   # konter ponsel: dinding terang, poster, etalase kaca
                g.rectangle([12, 52, 244, 190], fill=(196, 206, 214))
                for x in (22, 76, 130, 184): w = W_(40, 220); g.rectangle([x, 72, x + 46, 146], fill=w); g.rounded_rectangle([x + 13, 82, x + 33, 126], 3, fill=(24, 26, 32)); g.rectangle([x + 6, 132, x + 40, 138], fill=(245, 245, 245))
                g.rectangle([12, 176, 244, 256], fill=(60, 92, 120)); g.rectangle([12, 176, 244, 224], fill=(150, 186, 204)); g.rectangle([12, 172, 244, 178], fill=(236, 240, 242))
                for y in (192, 210): [g.rectangle([x, y, x + 9, y + 12], fill=(30, 32, 40)) for x in range(20, 236, 15)]
            g.rectangle([60, 56, 200, 61], fill=(255, 250, 235)); lembut(k, [12, 50, 244, 62], 110); o = k.crop((12, 52, 244, 256)); q = np.asarray(o).astype(float) * [1.15, 1.02, .8]; e.paste(Image.fromarray(np.clip(q, 0, 255).astype(np.uint8)), (12, 52))
        else:   # kaca etalase
            kaca(k, e, 16, 60, 240, 244, 3, (30, 30, 32), (150, 138, 112) if c == 2 else (110, 124, 134)); g = ImageDraw.Draw(k); g.rectangle([92, 60, 94, 244], fill=(180, 180, 180)); g.rectangle([110, 140, 114, 180], fill=(190, 190, 190)); g = ImageDraw.Draw(e); [g.ellipse([x, 74, x + 12, 82], fill=(255, 240, 210)) for x in (50, 120, 190)]
        d = ImageDraw.Draw(k); d.rectangle([0, 0, 255, 8], fill=tuple(int(v * .62) for v in C[c])); noda(k, 8, 4, 40); A.paste(k, (c * 256, 0)); E.paste(e, (c * 256, 0))
        for b in (1, 2):   # --- lantai atas
            k = tex('cat_tembok', 256, 256, C[c]); e = Image.new('RGB', (256, 256)); ny = lambda p: R.choice([(196, 150, 84), (170, 178, 180), (200, 168, 110)]) if R.random() < p else None; g = (c + b * 3) % 6
            if g == 0: kaca(k, e, 34, 70, 116, 186, 2, tirai=(180, 160, 130), nyala=ny(.45)); kaca(k, e, 140, 70, 222, 186, 2, nyala=ny(.3))
            elif g == 1: kaca(k, e, 20, 60, 236, 190, 4, (180, 180, 178), nyala=ny(.4))
            elif g == 2:   # balkon
                kaca(k, e, 90, 50, 166, 222, 2, (90, 60, 40), ny(.5), (150, 100, 80)); d = ImageDraw.Draw(k); d.rectangle([0, 224, 255, 240], fill=(170, 166, 156)); [d.rectangle([x, 160, x + 3, 226], fill=(54, 54, 56)) for x in range(6, 256, 13)]; d.rectangle([0, 156, 255, 162], fill=(54, 54, 56)); lembut(k, [0, 240, 255, 252], 110)
            elif g == 3: kaca(k, e, 60, 78, 196, 178, 3, (110, 70, 45), nyala=ny(.4), tirai=(200, 190, 170)); d = ImageDraw.Draw(k); d.rectangle([46, 60, 210, 72], fill=tuple(int(v * .8) for v in C[c])); lembut(k, [46, 72, 210, 80], 100, 5)
            elif g == 4: [kaca(k, e, x, 56, x + 48, 196, 1, (40, 40, 42), nyala=ny(.3)) for x in (30, 104, 178)]
            else: kaca(k, e, 44, 80, 120, 180, 2, nyala=ny(.4)); d = ImageDraw.Draw(k); d.rectangle([152, 104, 224, 150], fill=(206, 206, 202)); d.ellipse([160, 108, 198, 146], fill=(70, 72, 74)); d.rectangle([152, 150, 224, 154], fill=(60, 60, 60)); lembut(k, [152, 154, 224, 166], 90, 6)
            noda(k, 0, 5, 38); d = ImageDraw.Draw(k); d.rectangle([0, 0, 255, 7], fill=tuple(int(v * .7) for v in C[c])); A.paste(k, (c * 256, b * 256)); E.paste(e, (c * 256, b * 256))
        k = tex(['cat_tembok', 'cat_tembok', 'cat_tembok', 'cat_tembok', 'cat_tembok', 'cat_tembok', 'cat_tembok', 'tembok_kusam'][c], 256, 256, [C[0], (244, 240, 230), C[2], C[3], C[4], C[5], C[1], C[6]][c]); e = Image.new('RGB', (256, 256)); k = Image.blend(k, Image.new('RGB', (256, 256), C[6]), .6) if c == 7 else k   # --- rumah & polos
        if c < 5: kaca(k, e, 136, 84, 232, 176, 2, (96, 58, 34), (200, 156, 90) if c % 2 else None, (190, 170, 140)); d = ImageDraw.Draw(k); d.rectangle([34, 70, 100, 250], fill=(104, 62, 38)); d.rectangle([40, 78, 64, 160], fill=(80, 46, 28)); d.rectangle([70, 78, 94, 160], fill=(80, 46, 28)); d.ellipse([90, 168, 97, 175], fill=(200, 180, 90))
        noda(k, 0, 14, 75); m = Image.new('L', (256, 256), 0); ImageDraw.Draw(m).rectangle([0, 226, 256, 256], fill=90); k.paste((60, 52, 42), (0, 0), m.filter(ImageFilter.GaussianBlur(9))); A.paste(k, (c * 256, 768)); E.paste(e, (c * 256, 768))
    A.save(D + 'muka_w.jpg', quality=88); E.save(D + 'muka_e.jpg', quality=82)
NAMA = [('WARUNG BU ENTIN', 'Nasi Uduk • Lontong Sayur', (196, 32, 28), (255, 236, 90)), ('APOTEK SEHAT BAJA', 'Buka 24 Jam', (10, 120, 70), (255, 255, 255)), ('BENGKEL MAJU JAYA', 'Servis Motor • Ganti Oli', (244, 196, 20), (20, 20, 20)), ('KOPI KROMO', 'kopi susu gula aren', (30, 22, 18), (238, 210, 160)), ('TOKO BERKAH', 'Sembako Murah', (22, 66, 160), (255, 255, 255)), ('BAKSO MAS GONDRONG', 'Mie Ayam • Es Teh', (220, 80, 20), (255, 255, 255)), ('FOTOKOPI PELITA', 'Print • Jilid • ATK', (240, 240, 236), (180, 24, 40)), ('SALON CANTIKA', 'Potong • Creambath', (190, 50, 120), (255, 255, 255)),
        ('TOKO EMAS LOGAM MULYA', 'Jual • Beli • Gadai', (120, 14, 20), (255, 214, 90)), ('KLINIK GIGI SENYUM', 'drg. praktek sore', (236, 246, 250), (12, 110, 160)), ('AYAM GEPREK NAMPOL', 'Level 1 - 10', (250, 206, 20), (190, 20, 20)), ('SELULER KITA', 'Pulsa • Servis HP', (26, 30, 120), (120, 230, 255)), ('BANK NUSA BANTEN', 'Kantor Cabang', (14, 40, 110), (255, 255, 255)), ('TOKO ROTI HARUM', 'Fresh setiap pagi', (120, 72, 36), (255, 240, 214)), ('OPTIK TERANG', 'Kacamata • Softlens', (250, 250, 250), (20, 20, 24)), ('SATE BANDENG IBU IPAH', 'Khas Banten', (16, 90, 60), (255, 230, 120))]
def papan():
    A = Image.new('RGB', (1024, 1024)); 
    for i, (a, b, bg, fg) in enumerate(NAMA):
        k = Image.new('RGB', (512, 128), bg); d = ImageDraw.Draw(k); d.rectangle([0, 0, 511, 127], outline=tuple(int(v * .6) for v in bg), width=5); s = 60
        while F(s).getlength(a) > 470: s -= 2
        d.text((256, 50), a, font=F(s), fill=fg, anchor='mm'); d.text((256, 100), b, font=F(24, False), fill=fg, anchor='mm'); m = Image.effect_noise((512, 128), 16).convert('RGB'); k = Image.blend(k, ImageChops.multiply(k, m.point(lambda v: min(255, v + 128))), .5); A.paste(k, ((i % 2) * 512, (i // 2) * 128))
    A.save(D + 'papan.jpg', quality=88)
def plaza():
    """motif bintang delapan khas plaza Landmark, 1 petak = 6 m"""
    N = 1024; k = tex('ubin', N, N, (196, 190, 180), .34); g = ImageDraw.Draw(k); w = 24; col = (74, 76, 80)
    def bintang(cx, cy, r1, r2): return [(cx + (r1 if i % 2 == 0 else r2) * math.cos(math.pi * i / 8 + math.pi / 8 * 0), cy + (r1 if i % 2 == 0 else r2) * math.sin(math.pi * i / 8)) for i in range(17)]
    for cx, cy in [(x * N / 2 + N / 4, y * N / 2 + N / 4) for x in range(-1, 3) for y in range(-1, 3)]:
        g.line(bintang(cx, cy, N * .205, N * .142), fill=col, width=w, joint='curve')
        for dx, dy in ((1, 0), (0, 1)): g.line([(cx + dx * N * .205, cy + dy * N * .205), (cx + dx * N * .295, cy + dy * N * .295)], fill=col, width=w)
    n = np.asarray(k).astype(float); n *= (.93 + .07 * np.asarray(Image.effect_noise((N, N), 40)).astype(float) / 128)[:, :, None]; Image.fromarray(np.clip(n, 0, 255).astype(np.uint8)).resize((1024, 1024)).save(D + 'plaza_w.jpg', quality=88)
def lapis():
    b = lambda n, u: Image.open(D + n).convert('RGB').resize((u, u), Image.LANCZOS)
    def tumpuk(L, u, n): o = Image.new('RGB', (u, u * len(L))); [o.paste(x if isinstance(x, Image.Image) else b(x, u), (0, i * u)) for i, x in enumerate(L)]; o.save(D + n, quality=88)
    G = ['aspal', 'aspal_tambal', 'trotoar', 'trotoar', 'plaza', 'tanah', 'daun', 'pasir']; tumpuk([g + '_w.jpg' for g in G], 1024, 'lapis_lantai.jpg'); tumpuk([('ubin' if g == 'plaza' else g) + '_n.jpg' for g in G], 512, 'lapis_lantai_n.jpg')
    P = Image.new('RGB', (512, 512), (255, 255, 255)); tumpuk([P, P, 'genteng_w.jpg', 'seng_w.jpg', 'seng_w.jpg', 'seng_karat_w.jpg', 'beton_atap_w.jpg'], 512, 'lapis_atap.jpg')
    for f, v in (('lapis_lantai.jpg', 8), ('lapis_lantai_n.jpg', 8), ('lapis_atap.jpg', 7)): open(D + f + '.import', 'w').write(f'[remap]\n\nimporter="2d_array_texture"\ntype="CompressedTexture2DArray"\n\n[deps]\n\nsource_file="res://aset/tekstur/{f}"\n\n[params]\n\ncompress/mode=2\ncompress/high_quality=false\ncompress/lossy_quality=0.7\ncompress/hdr_compression=1\ncompress/channel_pack=0\nmipmaps/generate=true\nmipmaps/limit=-1\nslices/horizontal=1\nslices/vertical={v}\n')
[globals()[n]() for n in (sys.argv[sys.argv.index('--hanya') + 1].split(',') if '--hanya' in sys.argv else ('daun', 'muka', 'papan', 'plaza', 'lapis'))]
