"""Tanggul di bibir laut tadinya dinding tak terlihat setinggi 5 m. Diturunkan jadi setinggi tanggulnya (0,62 m) supaya orang bisa melompat ke laut; kendaraan tetap tertahan.
Yang dikenali: rantai garis terbuka yang seluruhnya menempel garis pantai (bukan keliling bangunan yang tertutup). Jalankan sekali sesudah alat/dunia.py. python3 alat/tanggul.py"""
import struct, gzip, json, glob, numpy as np
from collections import defaultdict
b = open('aset/dunia/laut.bin', 'rb').read(); x0, z0, C, W, H = struct.unpack('<5f', b[:20]); W, H = int(W), int(H); S = (np.frombuffer(gzip.decompress(b[20:]), np.uint8).reshape(H, W, 2)[..., 0].astype(int) - 128) * 2
def laut(x, z): i, k = int((x - x0) / C), int((z - z0) / C); return S[k, i] if 0 <= i < W and 0 <= k < H else -256
B = {}; A = []
for f in sorted(glob.glob('aset/dunia/petak/*.bin')):
    b = open(f, 'rb').read(); a, t, l = struct.unpack('<3I', b[:12]); B[f] = (json.loads(gzip.decompress(b[12:12 + a])), t, l, b[12 + a:]); A += [(f, i, s) for i, s in enumerate(B[f][0].get('dinding', []))]
Kt = lambda x, z: (round(x * 2), round(z * 2)); N = defaultdict(list)
for q, (f, i, s) in enumerate(A): N[Kt(s[0], s[1])].append(q); N[Kt(s[2], s[3])].append(q)
lihat = set(); pilih = defaultdict(set); m = 0; tot = 0.
for q0 in range(len(A)):
    if q0 in lihat: continue
    K = [q0]; lihat.add(q0)
    for q in K:
        s = A[q][2]
        for k in (Kt(s[0], s[1]), Kt(s[2], s[3])):
            for r in N[k]:
                if r not in lihat: lihat.add(r); K.append(r)
    ujung = defaultdict(int)
    for q in K: s = A[q][2]; ujung[Kt(s[0], s[1])] += 1; ujung[Kt(s[2], s[3])] += 1
    J_ = [laut(*A[q][2][j:j + 2]) for q in K for j in (0, 2)]; dekat = min(J_) > -24; buka = sum(v == 1 for v in ujung.values()) >= 1
    if dekat and buka and (len(K) > 7 or max(J_) - min(J_) < 14 and min(J_) > -13):
        m += 1; tot += sum(np.hypot(A[q][2][0] - A[q][2][2], A[q][2][1] - A[q][2][3]) for q in K)
        for q in K: pilih[A[q][0]].add(A[q][1])
print('rantai', m, 'garis', sum(map(len, pilih.values())), 'panjang', round(tot), 'm')
import sys
if 'tulis' in sys.argv:
    for f, I in pilih.items():
        d, t, l, ekor = B[f]; D = d['dinding']; d.setdefault('dinding3', []).extend([*D[i], -1., -1., .62, .62] for i in sorted(I)); d['dinding'] = [s for i, s in enumerate(D) if i not in I]
        j = gzip.compress(json.dumps(d, separators=(',', ':'), ensure_ascii=False).encode(), 9, mtime=0); open(f, 'wb').write(struct.pack('<3I', len(j), t, l) + j + ekor)
json.dump([A[q][2] + [1 if A[q][1] in pilih[A[q][0]] else 0] for q in range(len(A)) if laut(*A[q][2][:2]) > -30], open('/tmp/claude-0/s/801131197598/scratchpad/godot/out/tgl.json', 'w'))
