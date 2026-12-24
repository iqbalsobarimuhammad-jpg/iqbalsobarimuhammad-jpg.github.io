// Tempat-tempat di peta dunia Nusantara (koordinat dalam petak).
// map    : masuk ke peta jelajah (FieldScene)
// kota   : kota/desa singgah (penginapan, toko, kabar, acara)
// gua    : tempat berbahaya opsional (beberapa pertarungan + bos + hadiah)
// laut   : tempat di tengah laut (hanya didekati dengan kapal)
// keluar : petak tempat muncul saat keluar berjalan kaki;  kapal: petak kapal berlabuh
// kunci  : teks / fungsi (bendera -> teks|null). Ada teks = belum bisa masuk.
import { T } from './nusantara.js';

const bab = (f) => f.bab ?? 1;

export const TEMPAT = [
  // ---------------- Tanah Wilwa ----------------
  { id: 'kalisari', name: 'Desa Kalisari', pulau: 'Tanah Wilwa', at: [160, 142], ikon: 'desa', map: 'kalisari', keluar: [160, 144] },
  { id: 'bengkel', name: 'Bengkel Empu Galih', pulau: 'Tanah Wilwa', at: [151, 149], ikon: 'bengkel', map: 'bengkel', keluar: [151, 151], medan: T.HUTAN },
  { id: 'gubuk', name: 'Gubuk Ladang', pulau: 'Tanah Wilwa', at: [168, 148], ikon: 'gubuk', kunci: 'Gubuk peladang yang kosong. Pemiliknya sedang di sawah.' },
  {
    id: 'pandan', name: 'Desa Pandan', pulau: 'Tanah Wilwa', at: [136, 147], ikon: 'desa',
    kota: { lukisan: 'kalisari-pagi', inap: 10, toko: ['jamu', 'kelapa', 'madu'], kabar: 'pandan' },
  },
  {
    id: 'saunggalih', name: 'Kota Saunggalih', pulau: 'Tanah Wilwa', at: [110, 140], ikon: 'kota', lapang: 3,
    kota: { lukisan: 'intro-balairung', inap: 25, toko: ['jamu', 'kelapa', 'madu', 'minyak', 'ramuan'], kabar: 'saunggalih', acara: 'kota.saunggalih' },
  },
  {
    id: 'trowangga', name: 'Trowangga, Ibu Kota', pulau: 'Tanah Wilwa', at: [199, 152], ikon: 'istana', lapang: 3,
    kunci: (f) => (f.tamat ? null : 'Gerbang ibu kota Trowangga dijaga ketat Pasukan Bayang. Rakyat biasa tidak boleh masuk.'),
    kota: { lukisan: 'intro-balairung', inap: 30, toko: ['jamu', 'kelapa', 'madu', 'minyak', 'ramuan'], kabar: 'trowangga' },
  },
  {
    id: 'padang', name: 'Padang Ratri', pulau: 'Tanah Wilwa', at: [214, 153], ikon: 'kemah', map: 'padang', keluar: [214, 155],
    kunci: (f) => (f.tahap === 'padang' || f.padangSelesai ? null : 'Padang rumput luas di timur ibu kota. Belum ada alasan untuk ke sana.'),
  },
  {
    id: 'kawah', name: 'Jalur Kawah Suci', pulau: 'Tanah Wilwa', at: [181, 156], ikon: 'gapura', map: 'kawah', keluar: [181, 158], medan: T.ABU, lapang: 1,
    kunci: (f) => (f.tahap === 'kawah' || f.tamat ? null : 'Gapura batu di kaki Gunung Kawah Suci. Prajurit Bayang menjaga jalan setapaknya.'),
  },
  {
    id: 'giri', name: 'Bandar Giri', pulau: 'Tanah Wilwa', at: [232, 149], ikon: 'pelabuhan',
    kota: { lukisan: 'intro-malam', inap: 20, toko: ['jamu', 'kelapa', 'madu', 'minyak'], kabar: 'giri' },
  },
  {
    id: 'blambang', name: 'Desa Blambang', pulau: 'Tanah Wilwa', at: [247, 160], ikon: 'desa',
    kota: { lukisan: 'tarung-pesisir', inap: 15, toko: ['jamu', 'kelapa', 'madu'], kabar: 'blambang' },
  },
  // ---------------- Pulau Sela ----------------
  { id: 'markas', name: 'Benteng Pulau Sela', pulau: 'Pulau Sela', at: [166, 126], ikon: 'benteng', map: 'markas', spawn: 'dermaga', lapang: 3 },
  // ---------------- pulau-pulau seberang ----------------
  {
    id: 'pura', name: 'Nusa Pura', pulau: 'Nusa Pura', at: [272, 162], ikon: 'pura', map: 'pura', spawn: 'dermaga',
    kunci: (f) => (f.rempahSelesai ? null : 'Kabut tebal menutupi pantai Nusa Pura. Kata Empu Galih: "Besi bintang dari Kepulauan Rempah dulu, Banyu. Baru air suci."'),
  },
  { id: 'rempah', name: 'Bandar Rempah', pulau: 'Kepulauan Rempah', at: [309, 98], ikon: 'pelabuhan', map: 'rempah', spawn: 'dermaga', },
  {
    id: 'ugi', name: 'Bandar Ugi', pulau: 'Tanah Ugi', at: [256, 120], ikon: 'pelabuhan',
    kota: { lukisan: 'intro-malam', inap: 20, toko: ['jamu', 'kelapa', 'madu', 'minyak', 'ramuan'], kabar: 'ugi', acara: 'kota.ugi' },
  },
  {
    id: 'swarna', name: 'Bandar Swarna', pulau: 'Pulau Swarna', at: [88, 101], ikon: 'pelabuhan',
    kota: { lukisan: 'intro-malam', inap: 20, toko: ['jamu', 'kelapa', 'madu', 'minyak', 'ramuan'], kabar: 'swarna' },
  },
  {
    id: 'lada', name: 'Desa Lada', pulau: 'Pulau Swarna', at: [58, 64], ikon: 'desa',
    kota: { lukisan: 'kalisari-pagi', inap: 15, toko: ['jamu', 'madu', 'minyak'], kabar: 'lada', acara: 'kota.lada' },
  },
  {
    id: 'sungai', name: 'Kampung Sungai', pulau: 'Tanjung Raya', at: [168, 94], ikon: 'desa',
    kota: { lukisan: 'tarung-lereng', inap: 15, toko: ['jamu', 'kelapa', 'madu', 'minyak'], kabar: 'sungai', acara: 'kota.sungai' },
  },
  {
    id: 'lontar', name: 'Desa Lontar', pulau: 'Nusa Lontar', at: [304, 171], ikon: 'desa',
    kota: { lukisan: 'tarung-pesisir', inap: 15, toko: ['jamu', 'kelapa', 'madu', 'minyak', 'ramuan'], kabar: 'lontar' },
  },
  // ---------------- tempat berbahaya (opsional) ----------------
  {
    id: 'guabajak', name: 'Gua Bajak Laut', pulau: 'Pulau Karang', at: [120, 96], ikon: 'gua', lapang: 1,
    gua: {
      lukisan: 'tarung-pesisir', zona: 'laut', bg: 'tarung-pesisir',
      gelombang: [[{ id: 'ketam', lv: 14 }, { id: 'gurita', lv: 14 }, { id: 'ketam', lv: 14 }], [{ id: 'todak', lv: 15 }, { id: 'gurita', lv: 15 }, { id: 'todak', lv: 15 }]],
      bos: [{ id: 'ketam', lv: 18, name: 'Raja Ketam', big: 1.6, tint: 0xff8a6a, hp: 1500, pos: [300, 384] }, { id: 'ketam', lv: 15 }, { id: 'ketam', lv: 15 }],
      hadiah: { kepeng: 600, items: { madu: 3 } },
      acara: 'gua.bajak',
    },
  },
  {
    id: 'candiemas', name: 'Candi Emas', pulau: 'Pulau Swarna', at: [36, 32], ikon: 'candi', lapang: 2,
    gua: {
      lukisan: 'tarung-lereng', zona: 'swarna', bg: 'tarung-lereng',
      gelombang: [[{ id: 'lelembut', lv: 20 }, { id: 'memedi', lv: 20 }, { id: 'lelembut', lv: 20 }], [{ id: 'banaspati', lv: 21 }, { id: 'wanara', lv: 21 }, { id: 'banaspati', lv: 21 }]],
      bos: [{ id: 'nagakarang', lv: 24, name: 'Naga Emas', tint: 0xffd45a, big: 1.15, hp: 2600, pos: [300, 360] }],
      hadiah: { kepeng: 1000, items: { ramuan: 2 }, bendera: 'besiEmas', teks: 'Dapat Besi Emas! Empu Galih bisa menempa senjata satu tingkat lebih tinggi.' },
    },
  },
  {
    id: 'hutantua', name: 'Hutan Tua', pulau: 'Tanjung Raya', at: [128, 74], ikon: 'gua', lapang: 2, medan: T.RIMBA,
    gua: {
      lukisan: 'tarung-lereng', zona: 'raya', bg: 'tarung-lereng',
      gelombang: [[{ id: 'kalong', lv: 22 }, { id: 'ulo', lv: 22 }, { id: 'kalong', lv: 22 }], [{ id: 'buaya', lv: 23 }, { id: 'wanara', lv: 23 }, { id: 'buaya', lv: 23 }]],
      bos: [{ id: 'kalong', lv: 27, name: 'Raja Kalong', big: 1.7, tint: 0xb08cff, hp: 3000, pos: [300, 360] }, { id: 'kalong', lv: 23 }, { id: 'kalong', lv: 23 }],
      hadiah: { kepeng: 1200, items: { minyak: 3, ramuan: 1 } },
    },
  },
  // ---------------- di tengah laut ----------------
  {
    id: 'armada', name: 'Armada Langit Utara', pulau: 'Laut Utara', at: [206, 116], ikon: 'armada', laut: true,
    when: (f) => f.tahap === 'armada', script: 'laut.armada',
  },
];

export const TEMPAT_ID = Object.fromEntries(TEMPAT.map((t) => [t.id, t]));

// Jalan setapak antar tempat (dipasang di peta saat dibuat)
export const JALAN = [
  ['saunggalih', 'pandan'],
  ['pandan', 'bengkel'],
  ['bengkel', 'kalisari'],
  ['kalisari', 'gubuk'],
  ['gubuk', 'trowangga'],
  ['trowangga', 'padang'],
  ['padang', 'giri'],
  ['giri', 'blambang'],
  ['gubuk', 'kawah'],
  ['swarna', 'lada'],
];

export function locked(t, f) {
  return typeof t.kunci === 'function' ? t.kunci(f) : t.kunci ?? null;
}
export const visible = (t, f) => !t.when || t.when(f);
export { bab };
