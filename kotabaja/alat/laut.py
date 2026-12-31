"""Peta laut untuk permainan: jarak ke garis pantai dan jarak ke tepi laut yang digambar, dari jaring laut di aset/dunia/dasar.glb.
Isi berkas: 5 bilangan float (x0, z0, ukuran sel, lebar, tinggi) lalu 2 bita per sel (gzip): [jarak pantai / 2 + 128, jarak tepi luar / 4]."""
import json, struct, numpy as np, gzip, os
from scipy import ndimage
from PIL import Image, ImageDraw
A = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'aset', 'dunia')) + '/'; raw = open(A + 'dasar.glb', 'rb').read(); nj = struct.unpack('<I', raw[12:16])[0]; J = json.loads(raw[20:20 + nj]); B = raw[28 + nj:]
def larik(i):
    a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; t = {5126: '<f4', 5125: '<u4', 5123: '<u2'}[a['componentType']]; n = {'SCALAR': 1, 'VEC3': 3}[a['type']]
    return np.frombuffer(B, t, a['count'] * n, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, n)
C = 5.0; x0, z0, x1, z1 = -8600., -4300., -500., 4300.; W, H = int((x1 - x0) / C), int((z1 - z0) / C); im = Image.new('L', (W, H)); d = ImageDraw.Draw(im); luar = Image.new('L', (W, H)); d2 = ImageDraw.Draw(luar)
for m in J['meshes']:
    for p in m['primitives']:
        n = J['materials'][p['material']]['name']; V = larik(p['attributes']['POSITION']); I = larik(p['indices']).ravel().reshape(-1, 3); Q = (V[:, [0, 2]] - [x0, z0]) / C
        for t in I:
            q = [tuple(Q[k]) for k in t]; d2.polygon(q, fill=255)
            if n == 'laut': d.polygon(q, fill=255)
L = np.array(im) > 0; S_ = np.array(luar) > 0; L = ndimage.binary_closing(L, iterations=1) | L; print('laut', L.mean(), 'ada', S_.mean())
ps = (ndimage.distance_transform_edt(L) - ndimage.distance_transform_edt(~L)) * C   # + di laut, - di darat (ke tepi laut mana pun)
kosong = ~(S_ | L); pantai = ndimage.distance_transform_edt(~(S_ & ~L)) * C; ps = np.where(L, pantai, ps); tepi = ndimage.distance_transform_edt(~kosong) * C
D = np.dstack([np.clip(ps / 2 + 128, 0, 255), np.clip(tepi / 4, 0, 255)]).astype(np.uint8)[::2, ::2]; C *= 2; H, W = D.shape[:2]; open(A + 'laut.bin', 'wb').write(struct.pack('<5f', x0, z0, C, W, H) + gzip.compress(D.tobytes(), 9, mtime=0)); print(os.path.getsize(A + 'laut.bin'), W, H)
import sys
if len(sys.argv) > 1: Image.fromarray(np.dstack([D[:, :, 0], D[:, :, 1], D[:, :, 0] * 0])).save(sys.argv[1])
