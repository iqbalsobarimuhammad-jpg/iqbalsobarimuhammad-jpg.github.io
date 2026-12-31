"""Daftar tokoh: umur, muka, badan, pakaian, warna. Tokoh Main Story ada di naskah/peran.py (tidak di repo terbuka) dengan awalan tkk_.
Jalankan: python alat/peran.py --sumber <folder sumber> --mentah <folder kerja> <nama,nama>   lalu kemas_tokoh.gd, impor_tokoh.py, gabung.gd (HANYA=<nama>)
umur: 0 = 13 th, .2 = 22, .5 = 45, .8 = 65. warna linear."""
import os, sys
KUNING, SAWO, GELAP, COKLAT = [1.06, 1.05, 1.02], [.88, .84, .80], [.74, .68, .64], [.60, .53, .49]
JEANS, HITAM, KHAKI, ABU, NAVY = [.055, .085, .16], [.018, .018, .022], [.24, .18, .10], [.11, .115, .125], [.018, .028, .07]
def m(**k):   # nama pendek untuk bentuk muka
    P = dict(hidung='nose/nose-scale-horiz', mancung='nose/nose-scale-depth', cuping='nose/nose-nostrils-width', ujung='nose/nose-volume', pipi='cheek/cheek-volume', tulang='cheek/cheek-bones', mata='eyes/eye-scale', kantung='eyes/eye-bag', lipat='eyes/eye-epicanthus', sudut='eyes/eye-corner1', dagu='chin/chin-height', rahang='chin/chin-width', tulang_rahang='chin/chin-bones', maju='chin/chin-prominent', lebar='head/head-scale-horiz', gemuk='head/head-fat', bibir_a='mouth/mouth-upperlip-volume', bibir_b='mouth/mouth-lowerlip-volume', mulut='mouth/mouth-scale-horiz', senyum='mouth/mouth-angles', telinga='ears/ear-wing', dahi='forehead/forehead-scale-vert', alis='eyebrows/eyebrows-trans', alis_miring='eyebrows/eyebrows-angle', dobel='neck/neck-double')
    d = {}
    for n, v in k.items():
        if n in ('bulat', 'oval', 'kotak', 'segitiga', 'panjang', 'lancip'): d['head/head-' + dict(bulat='round', oval='oval', kotak='square', segitiga='triangular', panjang='rectangular', lancip='invertedtriangular')[n]] = v
        else: d[P[n]] = v
    return d
P = {
 'ibu': dict(pria=False, umur=.60, tinggi=1.53, berat=.30, benih=11, muka=m(bulat=.4, pipi=.4, hidung=.3, kantung=.5, dagu=-.2, senyum=.3), bibir=[.40, .17, .13], baju=dict(atas='daster', celana='kulot', kerudung='segi', sepatu='sandal'), warna=dict(baju=[.42, .14, .20], dua=[.72, .55, .48], celana=[.05, .04, .06], kain=[.60, .50, .42], kulit=SAWO, motif=6)),
 'rohmah': dict(pria=False, umur=.68, tinggi=1.52, berat=.85, benih=12, kacamata='bulat', muka=m(bulat=.7, pipi=.8, hidung=.5, cuping=.4, dobel=.6, kantung=.6, dagu=-.3, lebar=.3), baju=dict(atas='gamis', kerudung='panjang', sepatu='sandal'), warna=dict(baju=[.05, .20, .15], dua=[.55, .42, .16], kain=[.50, .38, .18], kulit=SAWO, motif=3)),
 'wati': dict(pria=False, umur=.45, tinggi=1.55, berat=.45, benih=13, muka=m(oval=.3, pipi=.3, dagu=.3, hidung=.2, mata=.2), baju=dict(atas='tunik', celana='bahan', kerudung='segi', sepatu='sandal'), warna=dict(baju=[.45, .06, .08], dua=[.70, .45, .30], celana=HITAM, kain=[.05, .045, .07], kulit=GELAP, motif=6)),
 'asep': dict(pria=True, umur=.18, tinggi=1.68, berat=-.35, benih=14, gaya_rambut='depan', garis=.02, muka=m(rahang=-.3, pipi=.2, mata=.25, telinga=.4, hidung=.1), jenggot='cukur', baju=dict(atas='kaus', celana='jeans', sepatu='kets'), warna=dict(baju=[.62, .34, .03], dua=[.02, .02, .025], celana=JEANS, kulit=SAWO, motif=5)),
 'tarjo': dict(pria=True, umur=.74, tinggi=1.63, berat=-.25, benih=15, gaya_rambut='tipis', garis=.22, uban=.7, jenggot='tipis', muka=m(pipi=-.5, tulang=.4, hidung=.4, kantung=.6, dagu=.2, telinga=.3), baju=dict(atas='panjang', celana='bahan', sepatu='sandal'), warna=dict(baju=[.14, .22, .28], dua=[.40, .36, .28], celana=[.09, .075, .06], kulit=GELAP, rambut=[.02, .018, .016, .7], motif=2)),
 'lilis': dict(pria=False, umur=.24, tinggi=1.58, berat=-.15, benih=16, muka=m(lancip=.4, mata=.45, pipi=.15, hidung=-.2, bibir_b=.2, dagu=-.1), bibir=[.50, .15, .13], baju=dict(atas='kardigan', celana='jeans', kerudung='pasmina', sepatu='kets'), warna=dict(baju=[.62, .60, .56], dua=[.05, .13, .32], celana=JEANS, kain=[.55, .60, .66], kulit=KUNING)),
 'dedi': dict(pria=True, umur=.32, tinggi=1.71, otot=.4, benih=17, gaya_rambut='rapi', garis=.0, jenggot='tipis', muka=m(kotak=.4, rahang=.4, hidung=.3, alis_miring=-.3), baju=dict(atas='polo', celana='jeans', sepatu='kets'), warna=dict(baju=[.03, .06, .15], dua=[.6, .6, .58], celana=ABU, kulit=GELAP)),
 # warga di jalan
 'w1': dict(pria=True, umur=.22, tinggi=1.70, berat=-.1, benih=21, gaya_rambut='depan', garis=.0, muka=m(oval=.3, mata=.2), baju=dict(atas='kaus', celana='jeans', sepatu='kets'), warna=dict(kulit=SAWO)),
 'w2': dict(pria=True, umur=.40, tinggi=1.66, berat=.45, benih=22, gaya_rambut='rapi', garis=.10, jenggot='tebal', muka=m(bulat=.5, pipi=.5, hidung=.4), baju=dict(atas='polo', celana='bahan', sepatu='sandal'), warna=dict(kulit=GELAP)),
 'w3': dict(pria=True, umur=.30, tinggi=1.73, otot=.3, benih=23, gaya_rambut='cepak', garis=.0, jenggot='cukur', muka=m(kotak=.5, rahang=.3, hidung=.2), baju=dict(atas='kemeja', celana='jeans', sepatu='kets'), warna=dict(kulit=SAWO)),
 'w4': dict(pria=True, umur=.66, tinggi=1.62, berat=.15, benih=24, topi='peci', gaya_rambut='tipis', garis=.1, uban=.8, jenggot='kambing', muka=m(tulang=.3, pipi=-.2, kantung=.5, hidung=.4), baju=dict(atas='koko', celana='bahan', sepatu='sandal'), warna=dict(kulit=GELAP, rambut=[.02, .02, .02, .8])),
 'w5': dict(pria=True, umur=.35, tinggi=1.69, berat=-.2, benih=25, topi='topi', gaya_rambut='rapi', garis=.0, jenggot='brewok_t', muka=m(panjang=.4, pipi=-.3, hidung=.2), baju=dict(atas='jaket', rinci=9, celana='jeans', sepatu='kets'), warna=dict(kulit=GELAP)),
 'w6': dict(pria=False, umur=.28, tinggi=1.57, berat=.05, benih=26, muka=m(oval=.4, mata=.3), baju=dict(atas='tunik', celana='kulot', kerudung='segi', sepatu='kets'), warna=dict(kulit=KUNING)),
 'w7': dict(pria=False, umur=.52, tinggi=1.54, berat=.6, benih=27, muka=m(bulat=.6, pipi=.5, hidung=.4, kantung=.4), baju=dict(atas='gamis', kerudung='panjang', sepatu='sandal'), warna=dict(kulit=SAWO)),
 'w8': dict(pria=False, umur=.23, tinggi=1.60, berat=-.2, benih=28, gaya_rambut='ekor', garis=.0, muka=m(lancip=.3, mata=.3, hidung=-.1), baju=dict(atas='kaus', celana='jeans', sepatu='kets'), warna=dict(kulit=SAWO)),
 'w9': dict(pria=False, umur=.33, tinggi=1.61, berat=.0, benih=29, gaya_rambut='sebahu', garis=.0, muka=m(oval=.3, tulang=.2), bibir=[.50, .13, .11], baju=dict(atas='blus', celana='bahan', sepatu='pantofel', kerah='kemeja', rinci=1), warna=dict(kulit=KUNING)),
 # pekerja pabrik, anak sekolah, polisi
 'k1': dict(pria=True, umur=.28, tinggi=1.69, otot=.35, benih=51, gaya_rambut='cepak', garis=.0, jenggot='cukur', muka=m(kotak=.3, hidung=.3, rahang=.2), baju=dict(atas='gulung', rinci=8, celana='kargo', sepatu='bot', hias=['nama']), warna=dict(baju=NAVY, celana=[.02, .025, .05], kulit=COKLAT)),
 'k2': dict(pria=True, umur=.55, tinggi=1.66, berat=.4, otot=.2, benih=52, gaya_rambut='cepak', garis=.12, uban=.3, jenggot='tebal', muka=m(bulat=.3, pipi=.3, hidung=.4, kantung=.4), baju=dict(atas='kemeja', rinci=8, celana='kargo', luar='rompi', sepatu='bot'), warna=dict(baju=NAVY, dua=[.65, .17, .02], celana=[.02, .025, .05], kulit=GELAP, rambut=[.014, .012, .011, .3])),
 'k3': dict(pria=False, umur=.27, tinggi=1.57, berat=.0, benih=53, muka=m(oval=.3, mata=.2, pipi=.2), baju=dict(atas='blus', rinci=8, celana='kargo', kerudung='sekolah', sepatu='bot', hias=['nama']), warna=dict(baju=NAVY, celana=[.02, .025, .05], kain=[.03, .035, .05], kulit=SAWO)),
 's1': dict(pria=True, umur=.02, tinggi=1.56, berat=-.3, benih=54, gaya_rambut='rapi', garis=.0, muka=m(oval=.3, mata=.4, telinga=.4, hidung=-.1), baju=dict(atas='kemeja', rinci=1, celana='bahan', masuk=True, sepatu='kets', hias=['nama']), warna=dict(baju=[.72, .72, .70], celana=[.10, .11, .125], sepatu=[.012, .012, .014], kulit=GELAP)),
 's2': dict(pria=False, umur=.01, tinggi=1.51, berat=-.1, benih=55, muka=m(bulat=.4, mata=.4, pipi=.4, dagu=-.2), baju=dict(atas='blus', rok=.10, kerudung='sekolah', rinci=1, sepatu='kets'), warna=dict(baju=[.72, .72, .70], celana=[.10, .11, .125], kain=[.72, .72, .70], sepatu=[.012, .012, .014], kulit=SAWO)),
 'polisi': dict(pria=True, umur=.33, tinggi=1.75, otot=.5, berat=.1, benih=56, topi='topi', gaya_rambut='cepak', garis=.0, muka=m(kotak=.4, rahang=.4), baju=dict(atas='kemeja', rinci=8, celana='bahan', masuk=True, sepatu='bot', hias=['nama', 'lencana', 'pangkat']), warna=dict(baju=[.27, .19, .10], dua=[.04, .028, .016], celana=[.055, .040, .024], sepatu=[.012, .011, .010], kulit=SAWO)),
}
P = {'tk_' + k: v for k, v in P.items()}
_f = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'naskah', 'peran.py')
if os.path.exists(_f): exec(compile(open(_f).read(), _f, 'exec'))
if __name__ == '__main__':
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import tokoh as T
    for n in sys.argv[-1].split(','): T.bikin(n, P[n])
