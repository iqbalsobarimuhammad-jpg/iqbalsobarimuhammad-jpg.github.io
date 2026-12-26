#!/usr/bin/env python3
"""Membuat lagu Warung Cilik di musik/*.mp3. Mesinnya sama dengan DuniaKu (duniaku/alat/lagu.py), lagunya gubahan sendiri.

Pakai: python3 alat/lagu.py [id ...]   Butuh numpy dan ffmpeg. Panjang yang dicetak ditulis ke PANJANG di src/suara.js.
"""
import importlib.util, os, sys
sys.dont_write_bytecode = True  # jangan meninggalkan berkas di folder duniaku
sini = os.path.dirname(os.path.abspath(__file__))
s = importlib.util.spec_from_file_location('mesin', os.path.join(sini, '..', '..', 'duniaku', 'alat', 'lagu.py')); m = importlib.util.module_from_spec(s); sys.modules['mesin'] = m; s.loader.exec_module(m)
m.KELUAR = os.path.join(sini, '..', 'musik'); B = m.B
m.LAGU = {
 'depan': dict(bpm=112, akor='C F G C C Am Dm G F G Em Am F G C C', lead='suling', lead2='marimba', iring='ukulele', pola=(0, 3, 6, 8, 11, 14), bas='basBulat', basPola=((0, 0), (6, 7), (8, 0), (14, 7)), petik=None,
   drum=['K.....k.K.....k.', '....C.......C...', 'x.xxx.xxx.xxx.xx'], melodi=B('''
   G4/2 C5/2 E5/2 C5/2 G5/4 E5/4
   A5/3 G5/1 F5/4 A5/2 C6/2 A5/4
   B5/3 A5/1 G5/4 D5/2 G5/2 B5/4
   C6/4 G5/2 E5/2 C5/8
   G4/2 C5/2 E5/2 C5/2 G5/4 E5/4
   A5/3 E5/1 C5/4 E5/2 A5/2 C6/4
   D6/2 C6/2 A5/2 F5/2 D5/4 F5/4
   G5/2 A5/2 B5/2 D6/2 G5/8
   C6/4 A5/2 F5/2 C6/2 A5/2 F5/4
   D6/4 B5/2 G5/2 D6/2 B5/2 G5/4
   B5/2 G5/2 E5/4 G5/2 B5/2 E6/4
   C6/3 B5/1 A5/4 E5/8
   F5/2 A5/2 C6/2 F6/2 E6/2 C6/2 A5/4
   D6/2 B5/2 G5/2 B5/2 D6/4 F6/4
   E6/3 D6/1 C6/4 G5/4 E5/4
   C6/4 -/4 C6/4 -/4''')),
 'pagi': dict(bpm=100, akor='G C G D G C D G Em C G D C D G G', lead='marimba', lead2='suling', iring='ukulele', pola=(2, 6, 10, 14), bas='basBulat', basPola=((0, 0), (8, 7)), petik=None,
   drum=['k.......k.......', '....r.......r...', 'x...x...x...x.x.'], melodi=B('''
   D5/2 G5/2 B5/4 A5/2 G5/2 D5/4
   E5/2 G5/2 C6/4 B5/2 G5/2 E5/4
   D5/2 G5/2 B5/2 G5/2 D6/4 B5/4
   A5/4 F#5/2 A5/2 D5/8
   D5/2 G5/2 B5/4 A5/2 G5/2 D5/4
   E5/2 G5/2 C6/2 E6/2 D6/2 C6/2 G5/4
   F#5/2 A5/2 D6/4 C6/2 A5/2 F#5/4
   G5/4 B5/4 G5/8
   E5/4 G5/2 B5/2 E6/4 B5/4
   C6/4 G5/2 E5/2 G5/8
   B5/4 G5/2 D5/2 G5/4 B5/4
   A5/2 B5/2 A5/2 F#5/2 D5/8
   E5/2 G5/2 C6/4 E6/4 C6/4
   D6/2 C6/2 A5/2 F#5/2 A5/4 D6/4
   B5/3 A5/1 G5/4 D5/4 G5/4
   G5/2 -/2 G5/2 -/2 G5/8''')),
 'sore': dict(bpm=106, akor='F Bb F C Dm Bb C F Bb C Am Dm Bb C F F', lead='panci', lead2='pizi', iring='ukulele', pola=(0, 4, 6, 10, 12), bas='basBulat', basPola=((0, 0), (3, 7), (8, 0), (11, 7)), petik=None, awan=True,
   drum=['K.......K.k.....', '....C.......C...', 'b..b..B...b.B...'], melodi=B('''
   A5/3 C6/1 A5/4 F5/4 C5/4
   D5/2 F5/2 Bb5/4 A5/2 F5/2 D5/4
   C5/2 F5/2 A5/4 C6/4 A5/4
   G5/4 E5/4 C5/8
   D5/3 F5/1 A5/4 D6/4 A5/4
   Bb5/4 F5/2 D5/2 F5/8
   E5/2 G5/2 C6/4 Bb5/2 G5/2 E5/4
   F5/4 A5/4 F5/8
   D6/4 Bb5/4 F5/4 Bb5/4
   E6/4 C6/4 G5/4 C6/4
   C6/3 A5/1 E5/4 A5/4 C6/4
   D6/4 A5/2 F5/2 D5/8
   Bb5/2 D6/2 F6/4 D6/4 Bb5/4
   C6/2 E6/2 G6/4 E6/2 C6/2 Bb5/4
   A5/3 Bb5/1 C6/4 A5/4 F5/4
   F5/4 -/4 F5/8''')),
}
if __name__ == '__main__':
    os.makedirs(m.KELUAR, exist_ok=True)
    with m.Pool(3) as p:
        for id, d, s in p.imap(m.gubah, sys.argv[1:] or m.LAGU): print(s, f' panjang: {d:.4f}', flush=True)
