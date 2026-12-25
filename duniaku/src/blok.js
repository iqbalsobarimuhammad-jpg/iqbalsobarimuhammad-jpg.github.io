// Daftar semua benda yang bisa ditaruh di map.
// PENTING: nomor id ikut tersimpan di map pemain, jadi jangan pernah diubah atau dipakai ulang.

// Warna cat. Nomor 0 = warna asli benda.
export const WARNA = [null, '#ffffff', '#9aa5b5', '#2f3542', '#f04438', '#ff8a1f', '#ffd02e', '#a4dd3c',
  '#35b24a', '#1fc4b0', '#62c8ff', '#2f74f2', '#8a55ee', '#ff7ac0', '#96592f', '#f6dfb3'];
export const NAMA_WARNA = ['Asli', 'Putih', 'Abu', 'Hitam', 'Merah', 'Oranye', 'Kuning', 'Hijau muda',
  'Hijau', 'Toska', 'Biru muda', 'Biru', 'Ungu', 'Pink', 'Cokelat', 'Krem'];

export const KATEGORI = [
  { id: 'balok', nama: 'Balok' },
  { id: 'bentuk', nama: 'Bentuk' },
  { id: 'alam', nama: 'Hiasan' },
  { id: 'ajaib', nama: 'Ajaib' },
  { id: 'belajar', nama: 'Belajar' },
  { id: 'istana', nama: 'Istana' },
];

const PENUH = [[0, 0, 0, 1, 1, 1]];
const miring = [];
for (let i = 0; i < 8; i++) miring.push([0, 0, i / 8, 1, 1 - (i + 0.5) / 8, (i + 1) / 8]);

// kubus  : ubin tekstur (kalau tidak ada, benda digambar oleh model.js)
// grup   : padat | nyala | bening
// kotak  : kotak tabrakan di dalam selnya (rot 0 menghadap +z)
// tembus : pemain bisa lewat
// tinggi : berapa sel ke atas yang ditempati kotaknya
// gerak  : saat dimainkan digambar terpisah karena bisa berubah
// balik  : saat ditaruh menghadap menjauhi kamera (arah lari)
// duduk  : tinggi alas kursi; karakter yang diam di atasnya digambar duduk
// maks   : batas jumlah per map supaya HP tetap lancar
const T = {
  1: { nama: 'Rumput', kat: 'balok', ubin: 'rumput', warna: '#62c443', sisi: '#a8703f' },
  2: { nama: 'Tanah', kat: 'balok', ubin: 'tanah', warna: '#a8703f' },
  3: { nama: 'Pasir', kat: 'balok', ubin: 'pasir', warna: '#f5da8e' },
  4: { nama: 'Batu', kat: 'balok', ubin: 'batu', warna: '#9ba6b4' },
  5: { nama: 'Kayu', kat: 'balok', ubin: 'kayu', warna: '#cf9250' },
  6: { nama: 'Bata', kat: 'balok', ubin: 'bata', warna: '#db6b4e' },
  7: { nama: 'Polos', kat: 'balok', ubin: 'polos', warna: '#f3f6fb' },
  8: { nama: 'Kaca', kat: 'balok', ubin: 'kaca', warna: '#bfeaff', grup: 'bening' },
  9: { nama: 'Air', kat: 'balok', ubin: 'air', warna: '#2f9df4', grup: 'bening', tembus: true },
  10: { nama: 'Salju', kat: 'balok', ubin: 'pasir', warna: '#f4faff' },

  11: { nama: 'Miring', kat: 'bentuk', warna: '#cf9250', kotak: miring },
  12: { nama: 'Tangga', kat: 'bentuk', warna: '#9ba6b4', kotak: [[0, 0, 0, 1, 0.5, 1], [0, 0.5, 0, 1, 1, 0.5]] },
  13: { nama: 'Setengah', kat: 'bentuk', warna: '#cf9250', kotak: [[0, 0, 0, 1, 0.5, 1]] },
  14: { nama: 'Tiang', kat: 'bentuk', warna: '#f3f6fb', kotak: [[0.3, 0, 0.3, 0.7, 1, 0.7]] },
  15: { nama: 'Pagar', kat: 'bentuk', warna: '#cf9250', kotak: [[0, 0, 0.4, 1, 1, 0.6]] },

  20: { nama: 'Pohon', kat: 'alam', warna: '#4fb83c', kotak: [[0.3, 0, 0.3, 0.7, 1.6, 0.7]], tinggi: 4, pilih: [0, 0, 0, 1, 3.2, 1] },
  21: { nama: 'Cemara', kat: 'alam', warna: '#2f9a5b', kotak: [[0.35, 0, 0.35, 0.65, 1.2, 0.65]], tinggi: 4, pilih: [0, 0, 0, 1, 3.4, 1] },
  22: { nama: 'Kelapa', kat: 'alam', warna: '#5cc13a', kotak: [[0.35, 0, 0.35, 0.65, 3, 0.65]], tinggi: 4, pilih: [0.1, 0, 0.1, 0.9, 3.5, 0.9] },
  23: { nama: 'Semak', kat: 'alam', warna: '#4fb83c', kotak: [[0.1, 0, 0.1, 0.9, 0.7, 0.9]] },
  24: { nama: 'Bunga', kat: 'alam', warna: '#ff5f8f', kotak: [[0.25, 0, 0.25, 0.75, 0.7, 0.75]], tembus: true },
  25: { nama: 'Batu alam', kat: 'alam', warna: '#9ba6b4', kotak: [[0.1, 0, 0.1, 0.9, 0.7, 0.9]] },
  26: { nama: 'Lampu', kat: 'alam', warna: '#ffe27a', kotak: [[0.4, 0, 0.4, 0.6, 2, 0.6]], tinggi: 3, pilih: [0.2, 0, 0.2, 0.8, 2.4, 0.8] },
  27: { nama: 'Mobil', kat: 'alam', warna: '#f04438', kotak: [[-0.1, 0, -0.6, 1.1, 0.7, 1.6], [0, 0.7, -0.2, 1, 1.2, 0.9]], tinggi: 2, pilih: [-0.1, 0, -0.6, 1.1, 1.2, 1.6] },
  28: { nama: 'Bangku', kat: 'alam', warna: '#cf9250', kotak: [[0, 0, 0.2, 1, 0.45, 0.8]], pilih: [0, 0, 0.1, 1, 0.9, 0.8], duduk: 0.45 },
  29: { nama: 'Peti', kat: 'alam', warna: '#c98642', kotak: [[0.08, 0, 0.15, 0.92, 0.75, 0.85]] },

  // Isi istana. Takhta sedikit lebih lebar dari selnya, alasnya bisa dinaiki tanpa melompat.
  30: { nama: 'Takhta raja', kat: 'istana', warna: '#e0322f', kotak: [[0, 0, 0.2, 1, 0.5, 1], [-0.2, 0, 0, 1.2, 2.6, 0.2], [-0.2, 0, 0.2, 0, 0.95, 1], [1, 0, 0.2, 1.2, 0.95, 1]], tinggi: 3, duduk: 0.5, maks: 40 },
  31: { nama: 'Takhta ratu', kat: 'istana', warna: '#ff7ac0', kotak: [[0, 0, 0.2, 1, 0.5, 1], [-0.15, 0, 0, 1.15, 2.4, 0.2], [-0.15, 0, 0.2, 0, 0.9, 1], [1, 0, 0.2, 1.15, 0.9, 1]], tinggi: 3, duduk: 0.5, maks: 40 },
  32: { nama: 'Lampu gantung', kat: 'istana', warna: '#ffc93c', kotak: [[-0.2, 0.1, -0.2, 1.2, 1.2, 1.2]], tinggi: 2, tembus: true, maks: 60 },
  33: { nama: 'Panji', kat: 'istana', warna: '#e0322f', kotak: [[0, 0, 0, 1, 2, 0.25]], tinggi: 2, tembus: true, maks: 120 },
  34: { nama: 'Baju zirah', kat: 'istana', warna: '#e0322f', kotak: [[0.1, 0, 0.1, 0.9, 1.7, 0.9]], tinggi: 3, maks: 60 },
  35: { nama: 'Meja makan', kat: 'istana', warna: '#e0322f' },
  36: { nama: 'Kue raja', kat: 'istana', warna: '#ff9ac6', kotak: [[0.08, 0, 0.08, 0.92, 0.95, 0.92]], maks: 60 },
  37: { nama: 'Rak buku', kat: 'istana', warna: '#a8703f', kotak: [[0, 0, 0, 1, 2, 0.5]], tinggi: 2, maks: 120 },

  40: { nama: 'Mulai', kat: 'ajaib', warna: '#2f74f2', kotak: [[0.05, 0, 0.05, 0.95, 0.1, 0.95]], pilih: [0.05, 0, 0.05, 0.95, 0.4, 0.95], tunggal: true, balik: true },
  41: { nama: 'Finish', kat: 'ajaib', warna: '#ffd02e', kotak: [[0.05, 0, 0.05, 0.95, 0.1, 0.95]], tinggi: 2, pilih: [0.05, 0, 0.05, 0.95, 1.6, 0.95] },
  42: { nama: 'Checkpoint', kat: 'ajaib', warna: '#35b24a', kotak: [[0.05, 0, 0.05, 0.95, 0.1, 0.95]], tinggi: 2, pilih: [0.05, 0, 0.05, 0.95, 1.5, 0.95], gerak: true },
  43: { nama: 'Koin', kat: 'ajaib', warna: '#ffc400', kotak: [[0.1, 0.05, 0.1, 0.9, 1, 0.9]], tembus: true, gerak: true, maks: 300 },
  44: { nama: 'Lava', kat: 'ajaib', ubin: 'lava', warna: '#ff7d1f', grup: 'nyala' },
  45: { nama: 'Trampolin', kat: 'ajaib', warna: '#ff5fb0', kotak: [[0.03, 0, 0.03, 0.97, 0.45, 0.97]] },
  46: { nama: 'Pintu', kat: 'ajaib', warna: '#b56a35', kotak: [[0, 0, 0.38, 1, 2, 0.62]], tinggi: 2, gerak: true, maks: 60 },
  47: { nama: 'Musuh', kat: 'ajaib', warna: '#8a55ee', kotak: [[0.12, 0, 0.12, 0.88, 0.85, 0.88]], tembus: true, gerak: true, maks: 40 },
  48: { nama: 'Tombol', kat: 'ajaib', warna: '#f04438', kotak: [[0.1, 0, 0.1, 0.9, 0.14, 0.9]], pilih: [0.1, 0, 0.1, 0.9, 0.35, 0.9], gerak: true, maks: 40 },
  49: { nama: 'Balok ajaib', kat: 'ajaib', warna: '#8a55ee', gerak: true, maks: 400 },
  50: { nama: 'Balok rapuh', kat: 'ajaib', warna: '#e3b27a', gerak: true, maks: 200 },
  51: { nama: 'Pad cepat', kat: 'ajaib', warna: '#1fc4b0', kotak: [[0.02, 0, 0.02, 0.98, 0.08, 0.98]], pilih: [0.02, 0, 0.02, 0.98, 0.2, 0.98], balik: true },
  52: { nama: 'Teman', kat: 'ajaib', warna: '#2f74f2', kotak: [[0.2, 0, 0.2, 0.8, 1.45, 0.8]], tinggi: 2, gerak: true, maks: 30 },

  53: { nama: 'Gerbang 123', kat: 'belajar', warna: '#ff8a1f', kotak: [[0, 0, 0.3, 1, 2, 0.7]], tinggi: 2, gerak: true, maks: 60 },
  54: { nama: 'Peti 123', kat: 'belajar', warna: '#8a55ee', kotak: [[0.08, 0, 0.12, 0.92, 0.85, 0.88]], gerak: true, maks: 40 },
  55: { nama: 'Gerbang ABC', kat: 'belajar', warna: '#2f74f2', kotak: [[0, 0, 0.3, 1, 2, 0.7]], tinggi: 2, gerak: true, maks: 60 },
  56: { nama: 'Peti ABC', kat: 'belajar', warna: '#35b24a', kotak: [[0.08, 0, 0.12, 0.92, 0.85, 0.88]], gerak: true, maks: 40 },
  // Hewan yang menyebut namanya dalam bahasa Inggris kalau didekati.
  57: { nama: 'Kucing', kat: 'belajar', warna: '#f5a044', kotak: [[0.2, 0, 0.05, 0.8, 0.9, 0.95]], maks: 60 },
  58: { nama: 'Anjing', kat: 'belajar', warna: '#c98642', kotak: [[0.2, 0, 0, 0.8, 0.95, 1]], maks: 60 },
  59: { nama: 'Sapi', kat: 'belajar', warna: '#ffffff', kotak: [[0.12, 0, 0, 0.88, 1, 1]], maks: 60 },
  60: { nama: 'Ayam', kat: 'belajar', warna: '#ffffff', kotak: [[0.2, 0, 0.1, 0.8, 0.95, 0.9]], maks: 60 },
  61: { nama: 'Kelinci', kat: 'belajar', warna: '#f3ece4', kotak: [[0.22, 0, 0.1, 0.78, 0.85, 0.9]], maks: 60 },
  62: { nama: 'Gajah', kat: 'belajar', warna: '#9fb0c6', kotak: [[0.05, 0, 0, 0.95, 1.4, 1]], tinggi: 2, maks: 60 },
  63: { nama: 'Bebek', kat: 'belajar', warna: '#ffd02e', kotak: [[0.22, 0, 0.05, 0.78, 0.9, 0.9]], maks: 60 },
};
export const GERBANG_SOAL = [53, 55], PETI_SOAL = [54, 56]; // yang kedua bahasa Inggris

export const TIPE = [];
for (const [id, t] of Object.entries(T)) {
  t.id = +id;
  t.kubus = !!t.ubin;
  t.grup = t.grup || 'padat';
  t.kotak = t.kotak || PENUH;
  t.tinggi = t.tinggi || 1;
  t.pilih = t.pilih || t.kotak.reduce((a, b) => [
    Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2]),
    Math.max(a[3], b[3]), Math.max(a[4], b[4]), Math.max(a[5], b[5])]);
  t.gelap = t.kubus && t.grup !== 'bening'; // menutup sisi tetangganya
  TIPE[t.id] = t;
}

// Bangunan jadi: bukan benda baru, tapi langsung menaruh banyak balok sekaligus.
export const BANGUNAN = {
  rumah: { nama: 'Rumah', kat: 'alam' },
  menara: { nama: 'Menara', kat: 'alam' },
};

// Putar titik (x,z) di dalam sel sebanyak r x 90 derajat.
export function putarTitik(x, z, r) {
  const a = x - 0.5, b = z - 0.5;
  if (r === 1) return [b + 0.5, -a + 0.5];
  if (r === 2) return [-a + 0.5, -b + 0.5];
  if (r === 3) return [-b + 0.5, a + 0.5];
  return [x, z];
}
function putarKotak(k, r) {
  const [ax, az] = putarTitik(k[0], k[2], r), [bx, bz] = putarTitik(k[3], k[5], r);
  return [Math.min(ax, bx), k[1], Math.min(az, bz), Math.max(ax, bx), k[4], Math.max(az, bz)];
}
export const KOTAK = TIPE.map((t) => t && [0, 1, 2, 3].map((r) => t.kotak.map((k) => putarKotak(k, r))));
export const PILIH = TIPE.map((t) => t && [0, 1, 2, 3].map((r) => putarKotak(t.pilih, r)));
