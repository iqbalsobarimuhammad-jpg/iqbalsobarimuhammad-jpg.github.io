"""Merakit video promosi dari potongan rekaman.

python3 rakit.py <kerja> <mendatar|tegak> <hasil.mp4> [--suara rekaman.wav] [--tanpa-teks]
<kerja> berisi folder potongan (mendatar/ atau tegak/), <format>-teks/, dan sfx/. Waktu di tulisan.json dalam birama lagu tema.
"""
import json, os, subprocess, sys
import numpy as np
SINI = os.path.dirname(os.path.abspath(__file__)); SR = 48000; FPS = 30; BAR = 60 / 74 * 4; PINGGIR = 0.25
URUT = [('bumi', 1), ('berangkat', .5), ('angkasa', .5), ('sendirian', 1), ('tanam', 1), ('tunas', 1), ('kebun', 1), ('dapur', .5), ('bengkel', .5), ('kandang', .5), ('kolam', .5), ('penumpang', 1), ('embun', 1), ('asteroid', 1), ('mendarat', .5), ('keluar', .5), ('hijau', 1), ('penutup', 1.5 + 0.6 / BAR)]
MULAI, t = {}, 0.0
for n, b in URUT: MULAI[n] = t; t += b * BAR
TOTAL = t
# (adegan, detik di dalam adegan, bunyi, keras)
EFEK = [('bumi', 0, 'angin', .22), ('berangkat', 0, 'gemuruh', .34), ('tanam', .32, 'cangkul', .3), ('tanam', 1.3, 'tanam', .16), ('tanam', 2.3, 'siram', .2), ('tunas', .35, 'tanam', .14), ('tunas', .95, 'tanam', .14), ('tunas', 1.55, 'tanam', .14), ('tunas', 2.1, 'panen', .2),
        ('dapur', .62, 'temuan', .22), ('bengkel', .62, 'tempa', .22), ('kandang', .3, 'ayam', .2), ('kandang', .85, 'kambing', .16), ('kolam', .75, 'sambar', .26), ('penumpang', .3, 'kapsul', .24), ('embun', .15, 'bip', .13), ('embun', .5, 'tetes', .16), ('embun', 1.3, 'tetes', .16), ('embun', 2.1, 'tetes', .16), ('mendarat', 0, 'gemuruh', .26), ('penutup', .4, 'hati', .16)]

def baca(p, kanal=2): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', str(kanal), '-ar', str(SR), '-'], check=True, capture_output=True).stdout, np.float32).reshape(-1, kanal).astype(float)

def musik():
    lagu = baca(os.path.join(SINI, '../../musik/tema.mp3')); y = np.zeros((int(TOTAL * SR) + SR, 2)); x = int(.09 * SR)
    # (birama di video, birama di lagu, panjang, keras): pembuka yang sunyi, naik, puncak, lalu penutup di akor D
    for ke, dari, lama, g in [(0, 0, 4, 1.75), (4, 18, 10, 1), (14, 32, 1.2, 1.5)]:
        a, b, n = int(ke * BAR * SR), int((PINGGIR + dari * BAR) * SR), int(lama * BAR * SR); p = lagu[b - (x if ke else 0):b + n + x] * g; m = np.ones(len(p))
        if ke: m[:x] = np.sin(np.linspace(0, np.pi / 2, x))
        m[-x:] = np.cos(np.linspace(0, np.pi / 2, x)); a -= x if ke else 0; p = (p * m[:, None])[:len(y) - a]; y[a:a + len(p)] += p
    return y[:int(TOTAL * SR)]

def suara(kerja, vo):
    y = musik()
    for ad, d, n, g in EFEK:
        e = np.fromfile(f'{kerja}/sfx/{n}.f32', np.float32).astype(float); e *= g / np.abs(e).max(); a = int((MULAI[ad] + d) * SR); e = e[:len(y) - a]; y[a:a + len(e)] += e[:, None]
    f = np.ones(len(y)); n = int(1.6 * SR); f[-n:] = np.cos(np.linspace(0, np.pi / 2, n)) ** 1.5; y = y * f[:, None]
    if vo:  # musik turun waktu ada yang bicara
        v = baca(vo, 1)[:, 0][:len(y)]; v = np.pad(v, (0, len(y) - len(v))); k = SR // 100; r = np.sqrt(np.convolve(v ** 2, np.ones(k * 5) / (k * 5), 'same')); ada = np.convolve((r > .12 * r.max()).astype(float), np.ones(k * 35) / (k * 35), 'same').clip(0, .5) * 2
        y = y * (1 - .66 * ada)[:, None] + (v / np.abs(v).max() * .85)[:, None]
    return y

def main():
    kerja, fmt, hasil = sys.argv[1:4]; vo = sys.argv[sys.argv.index('--suara') + 1] if '--suara' in sys.argv else None; teks = '--tanpa-teks' not in sys.argv; q = json.load(open(f'{SINI}/tulisan.json'))
    wav = f'{hasil}.f32'; suara(kerja, vo).astype(np.float32).tofile(wav); ukur = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', wav, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr; kuat = -14 - float(ukur.rsplit('I:', 1)[1].split()[0])  # -14 LUFS, naik turunnya musik tetap utuh
    masuk, saring, t = [], [], 0.0
    for i, (n, b) in enumerate(URUT):
        jml = round((t + b * BAR) * FPS) - round(t * FPS); t += b * BAR; masuk += ['-i', f'{kerja}/{fmt}/{n}.mp4']; saring.append(f'[{i}:v]trim=end_frame={jml},setpts=PTS-STARTPTS,settb=1/{FPS}[p{i}]')
    saring.append(''.join(f'[p{i}]' for i in range(len(URUT))) + f'concat=n={len(URUT)}:v=1,fps={FPS}[v]'); kini = 'v'; k = len(URUT)
    lapis = [(f'{i}.png', x['dari'] * BAR, x['sampai'] * BAR) for i, x in enumerate(q['teks'])] + [('penutup.png', q['penutup']['dari'] * BAR, TOTAL + 1)] if teks else []
    for f, a, b in lapis:
        masuk += ['-loop', '1', '-framerate', str(FPS), '-t', f'{b - a:.3f}', '-i', f'{kerja}/{fmt}-teks/{f}']; saring.append(f'[{k}:v]format=rgba,fade=in:st=0:d=0.25:alpha=1,fade=out:st={b - a - .2:.3f}:d=0.2:alpha=1,setpts=PTS+{a:.3f}/TB[o{k}];[{kini}][o{k}]overlay=eof_action=pass:format=auto[w{k}]'); kini = f'w{k}'; k += 1
    saring.append(f'[{kini}]fade=in:st=0:d=0.5,fade=out:st={TOTAL - .7:.3f}:d=0.7,format=yuv420p[vid]'); saring.append(f'[{k}:a]volume={kuat:.2f}dB,alimiter=limit=0.8:attack=4:release=80:level=0[aud]')
    subprocess.run(['ffmpeg', '-y', '-v', 'error', *masuk, '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', wav, '-filter_complex', ';'.join(saring), '-map', '[vid]', '-map', '[aud]', '-t', f'{TOTAL:.3f}', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-profile:v', 'high', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', hasil], check=True); os.remove(wav); print(hasil, f'{TOTAL:.2f} dtk', os.path.getsize(hasil) // 1024, 'KB')
if __name__ == '__main__': main()
