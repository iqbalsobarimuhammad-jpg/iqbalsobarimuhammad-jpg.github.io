"""Lapis tekstur ruang dalam (dibuat sendiri): aset/tekstur/lapis_dalam.jpg, 10 lapis 512 px, dan hitam.png"""
import numpy as np, os
from PIL import Image, ImageFilter
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'aset', 'tekstur') + '/'; R = np.random.default_rng(4); N = 512; Y, X = np.mgrid[0:N, 0:N]
def awan(u, k=1.):   # derau halus yang menyambung di tepi
    a = np.asarray(Image.fromarray(np.tile(R.random((u, u)), (3, 3)).astype(np.float32)).resize((N * 3, N * 3), Image.BICUBIC))[N:2 * N, N:2 * N]; return (a - .5) * k
def ubin(n, dasar, beda, nat, tebal=3, halus=.03):
    s = N // n; T = R.uniform(-beda, beda, (n, n)); g = dasar + T[Y // s % n, X // s % n] + awan(24, halus) + awan(90, halus * .6); e = np.minimum(np.minimum(X % s, s - 1 - X % s), np.minimum(Y % s, s - 1 - Y % s)); return np.where(e < tebal, nat, g) * np.where((e >= tebal) & (e < tebal + 2), 1.02, 1.)
L = [np.full((N, N), .97) + awan(60, .03), ubin(2, .95, .012, .78, 2, .05), ubin(4, .94, .02, .70, 2, .04)]
s = N // 6; papan = np.repeat(R.uniform(.72, .98, 7), s + 1)[:N][:, None] * np.ones((1, N)); serat = np.asarray(Image.fromarray(R.random((N, 24)).astype(np.float32)).resize((N, N), Image.BICUBIC)); kayu = papan * (.86 + .2 * serat); kayu[np.arange(N) % s < 2] *= .55; L.append(kayu)
pl = .93 + R.random((N, N)) * .05; e = np.minimum(np.minimum(X % 128, 127 - X % 128), np.minimum(Y % 128, 127 - Y % 128)); pl = np.where(e < 3, .80, pl); L.append(pl)
L.append(.90 + .07 * (((X // 3 + Y // 3) % 2) * 2 - 1) * R.uniform(.5, 1., (N, N)) + awan(20, .08))
br = np.full((N, N), .94); w = N // 8   # label kemasan barang
for i in range(8):
    for j in range(8): x0, y0 = i * w, j * w; br[y0 + 12:y0 + 34, x0 + 8:x0 + w - 8] = .72 if (i + j) % 2 else 1.0; br[y0 + 42:y0 + 46, x0 + 14:x0 + w - 14] = .6; br[:, x0:x0 + 2] = .7
L.append(br)
v = (Y / N * 3) % 1; es = np.where((X // 9) % 2, .95, .60); es = np.where(v < .06, 1.6, es); es = np.where(v > .94, .15, es); L.append(es); L.append(np.ones((N, N)))
b = ubin(1, .93, 0, .8, 0, .06); bh = N // 10; bw = N // 5; gx = (X + (Y // bh % 2) * bw // 2) % bw; b = np.where((Y % bh < 3) | (gx < 3), .74, b); L.append(b)
o = np.vstack([np.clip(z, 0, 1) for z in L]); Image.fromarray((o * 255).astype(np.uint8)).convert('RGB').save(D + 'lapis_dalam.jpg', quality=92); Image.new('RGB', (4, 4)).save(D + 'hitam.png'); print('lapis', len(L))
s = open(D + 'lapis_atap.jpg.import').read()
import re
s = re.sub(r'uid="[^"]*"\n', '', s); s = re.sub(r'path\.\w+=.*\n', '', s); s = re.sub(r'dest_files=.*\n', '', s); s = s.replace('lapis_atap.jpg', 'lapis_dalam.jpg').replace('slices/vertical=7', 'slices/vertical=10'); open(D + 'lapis_dalam.jpg.import', 'w').write(s)
