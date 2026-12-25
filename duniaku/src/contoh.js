// Map awal yang bisa dipilih saat bikin map baru.
import { Dunia, UK, buatSel as S, bangunan } from './dunia.js';
import { aturan as A } from './aturan.js';

const KOIN = 43, CEK = 42, FINISH = 41, MULAI = 40, LAVA = 44, TRAMPOLIN = 45, PINTU = 46, MUSUH = 47, TOMBOL = 48, AJAIB = 49, RAPUH = 50, CEPAT = 51, TEMAN = 52, GERBANG = 53, PETI = 54, GERBANG_ABC = 55, PETI_ABC = 56, KUCING = 57, ANJING = 58, SAPI = 59, AYAM = 60, KELINCI = 61, GAJAH = 62, BEBEK = 63;
const tempel = (d, daftar) => { for (const [x, y, z, v] of daftar) d.set(x, y, z, v); };

function acak(benih) { // angka acak yang selalu sama
  let a = benih;
  return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
}

function padang() {
  const d = new Dunia();
  d.isi(0, 0, 0, UK - 1, 1, UK - 1, S(2));
  d.isi(0, 2, 0, UK - 1, 2, UK - 1, S(1));
  d.set(32, 3, 34, S(MULAI));
  return d;
}

function pulau() {
  const d = new Dunia(), r = acak(7);
  const tinggi = (x, z) => {
    const jx = (x - 31.5) / 30, jz = (z - 31.5) / 30, j = Math.hypot(jx, jz);
    const riak = Math.sin(x * 0.23) * 0.8 + Math.cos(z * 0.19 + 1) * 0.9 + Math.sin((x + z) * 0.11) * 0.8;
    const gunung = 9 * Math.exp(-(((x - 20) ** 2 + (z - 19) ** 2) / 60));
    return Math.round((1 - j * j) * 5.2 + riak * (1 - j) + gunung + 0.4);
  };
  for (let x = 0; x < UK; x++) for (let z = 0; z < UK; z++) {
    const h = tinggi(x, z);
    for (let y = 0; y < h; y++) d.set(x, y, z, S(y < h - 1 ? (h > 9 ? 4 : 2) : h <= 3 ? 3 : h > 11 ? 10 : h > 9 ? 4 : 1));
    if (h < 2 && Math.hypot(x - 31.5, z - 31.5) < 31.5) for (let y = Math.max(0, h); y < 2; y++) d.set(x, y, z, S(9));
  }
  for (let n = 0; n < 150; n++) {
    const x = 3 + Math.floor(r() * 58), z = 3 + Math.floor(r() * 58), h = tinggi(x, z);
    if (Math.hypot(x - 33, z - 37) < 7) continue;
    const atas = d.get(x, h - 1, z) & 127;
    if (h < 2 || d.get(x, h, z)) continue;
    const p = r();
    if (atas === 3 && p < 0.4) d.set(x, h, z, S(22, 0, n & 3));
    if (atas === 1) d.set(x, h, z, S(p < 0.3 ? 20 : p < 0.45 ? 23 : p < 0.8 ? 24 : 25, p >= 0.45 && p < 0.8 ? [0, 6, 1, 12][n & 3] : 0, n & 3));
  }
  let h = tinggi(33, 40);
  d.isi(28, h, 33, 37, h + 6, 42, 0);
  d.isi(29, 1, 33, 37, h - 1, 42, S(1));
  tempel(d, bangunan('rumah', 33, h, 38, 0, 4));
  d.set(33, h, 41, S(MULAI, 0, 2));
  d.set(29, h, 40, S(23)); d.set(37, h, 40, S(26));
  return d;
}

// Lintasan contoh. Jaraknya sudah dites bisa diselesaikan (uji/uji.mjs).
// RUTE dipakai robot penguji: [x, z, lompat?]
export const RUTE_PARKOUR = [];
function parkour() {
  const d = new Dunia();
  RUTE_PARKOUR.length = 0;
  d.isi(4, 0, 4, 59, 1, 59, S(2));
  d.isi(4, 2, 4, 59, 2, 59, S(1));
  d.isi(8, 2, 8, 55, 2, 47, S(LAVA));
  const pijak = (x, y, z, w, rx = 1, rz = 1) => { d.isi(x - rx, y, z - rz, x + rx, y, z + rz, S(7, w)); };
  const koin = (x, y, z) => d.set(x, y, z, S(KOIN));
  const ke = (x, z, lompat = 0) => RUTE_PARKOUR.push([x + 0.5, z + 0.5, lompat]);

  d.set(13, 3, 54, S(MULAI, 0, 2));
  koin(13, 3, 51); koin(13, 3, 49); ke(13, 48);
  // 1. lompat antar pijakan
  pijak(13, 3, 44, 4); koin(13, 4, 44); ke(13, 44, 1);
  pijak(13, 3, 39, 5); koin(13, 4, 39); ke(13, 39, 1);
  pijak(13, 4, 34, 6); koin(13, 5, 34); ke(13, 34, 1);
  pijak(13, 5, 29, 8, 2, 1); d.set(13, 6, 29, S(CEK)); ke(13, 29, 1);
  // 2. jembatan sempit
  d.isi(16, 5, 29, 25, 5, 29, S(5)); koin(18, 6, 29); koin(20, 6, 29); koin(22, 6, 29); ke(24, 29);
  // 3. trampolin ke tempat tinggi
  pijak(27, 5, 29, 10); d.set(27, 6, 29, S(TRAMPOLIN)); ke(27, 29);
  d.isi(29, 9, 27, 35, 9, 31, S(1)); koin(29, 11, 29); koin(33, 10, 28); koin(33, 10, 30); ke(32, 29);
  d.set(30, 10, 27, S(20)); d.set(34, 10, 27, S(24, 6)); d.set(30, 10, 31, S(24, 12)); d.set(35, 10, 31, S(26));
  // 4. turun lewat bidang miring, ada musuh yang mondar-mandir
  for (let i = 0; i < 4; i++) d.isi(36 + i, 9 - i, 28, 36 + i, 9 - i, 30, S(11, 0, 1));
  d.isi(40, 5, 26, 50, 5, 32, S(4)); ke(41, 29);
  d.set(44, 6, 27, S(MUSUH, 0, 0)); d.set(47, 6, 31, S(MUSUH, 4, 2));
  koin(43, 6, 31); koin(46, 6, 27); koin(49, 6, 29);
  d.set(50, 6, 26, S(CEK)); ke(50, 26);
  // 5. pijakan kecil naik
  pijak(50, 6, 22, 12, 1, 0); koin(50, 7, 22); ke(50, 22, 1);
  pijak(50, 7, 18, 13, 1, 0); koin(50, 8, 18); ke(50, 18, 1);
  pijak(50, 8, 14, 4, 1, 1); koin(50, 9, 14); ke(50, 14, 1);
  // 6. menuju istana finish
  d.isi(42, 8, 14, 48, 8, 14, S(5)); koin(45, 9, 14); koin(43, 9, 14); ke(42, 14);
  d.isi(30, 0, 9, 41, 7, 19, S(4)); d.isi(30, 8, 9, 41, 8, 19, S(1));
  d.isi(37, 9, 10, 37, 11, 18, S(6)); d.set(37, 9, 14, S(PINTU, 0, 1)); d.set(37, 10, 14, 0);
  for (let z = 10; z <= 18; z += 2) d.set(37, 12, z, S(6));
  ke(39, 14); ke(33, 14);
  d.set(33, 9, 14, S(FINISH, 0, 1));
  d.set(32, 9, 11, S(21)); d.set(32, 9, 17, S(21)); d.set(35, 9, 11, S(26)); d.set(35, 9, 17, S(26));
  // hiasan di tempat mulai
  tempel(d, bangunan('rumah', 24, 3, 55, 2, 11));
  d.set(8, 3, 52, S(20)); d.set(18, 3, 56, S(20)); d.set(6, 3, 56, S(21)); d.set(17, 3, 51, S(24, 6)); d.set(10, 3, 57, S(24));
  d.set(33, 3, 53, S(27, 6, 1)); d.set(40, 3, 55, S(20)); d.set(46, 3, 52, S(22)); d.set(52, 3, 56, S(20)); d.set(56, 3, 51, S(23));
  return d;
}

// Rute robot penguji untuk template lain: titik [x, z, lompat?]
export const RUTE = { koin: [], balap: [] };

// Kumpul koin: taman berpagar, pintu istana terkunci sampai semua koin terkumpul.
function koin() {
  const d = new Dunia(), PAGAR = S(1, 8);
  d.isi(8, 0, 8, 55, 1, 55, S(2)); d.isi(8, 2, 8, 55, 2, 55, S(1));
  // jalan setapak
  d.isi(31, 2, 20, 33, 2, 52, S(3)); d.isi(13, 2, 36, 51, 2, 38, S(3));
  // pagar tanaman
  const pagar = (x0, z0, x1, z1) => d.isi(x0, 3, z0, x1, 4, z1, PAGAR);
  pagar(8, 8, 55, 8); pagar(8, 55, 55, 55); pagar(8, 8, 8, 55); pagar(55, 8, 55, 55);
  pagar(14, 42, 14, 50); pagar(14, 50, 24, 50); pagar(24, 44, 24, 50); pagar(18, 42, 18, 46); pagar(18, 46, 21, 46);
  pagar(40, 42, 50, 42); pagar(50, 42, 50, 50); pagar(40, 46, 46, 46); pagar(40, 46, 40, 51);
  pagar(12, 24, 24, 24); pagar(12, 30, 24, 30); pagar(24, 24, 24, 27);
  // kolam dengan pulau kecil, jembatannya muncul setelah tombol biru diinjak
  d.isi(40, 1, 22, 52, 2, 32, S(9)); d.isi(45, 1, 26, 48, 2, 29, S(1)); d.set(47, 3, 28, S(22));
  d.isi(40, 2, 27, 44, 2, 27, S(AJAIB, 11)); d.set(52, 3, 34, S(TOMBOL, 11)); d.set(50, 3, 34, S(TEMAN, 11, 0));
  // istana
  d.isi(25, 3, 11, 39, 8, 20, S(4)); d.isi(26, 3, 12, 38, 8, 19, 0); d.isi(25, 9, 11, 39, 9, 20, S(4, 4));
  for (let x = 25; x <= 39; x += 2) { d.set(x, 10, 20, S(4, 4)); d.set(x, 10, 11, S(4, 4)); }
  for (const x of [24, 40]) for (const z of [10, 21]) { d.isi(x - 1, 3, z - 1, x + 1, 10, z + 1, S(4, 15)); d.isi(x, 11, z, x, 12, z, S(7, 4)); }
  d.set(32, 3, 20, S(PINTU, 4)); d.set(32, 4, 20, 0); d.isi(28, 5, 20, 29, 6, 20, S(8)); d.isi(35, 5, 20, 36, 6, 20, S(8));
  d.set(32, 3, 14, S(FINISH)); d.set(28, 3, 14, S(29)); d.set(36, 3, 14, S(29)); d.isi(31, 2, 13, 33, 2, 19, S(7, 4));
  // koin
  const letak = [[32, 48], [32, 42], [16, 44], [20, 48], [16, 48], [48, 44], [43, 49], [52, 48], [16, 27], [22, 27], [12, 34], [46, 27], [50, 37], [22, 40]];
  for (const [x, z] of letak) d.set(x, 3, z, S(KOIN));
  d.set(20, 3, 34, S(MUSUH, 0, 1)); d.set(44, 3, 40, S(MUSUH, 4, 1)); d.set(18, 3, 27, S(MUSUH, 5, 1));
  d.set(32, 3, 52, S(MULAI, 0, 2)); d.set(29, 3, 51, S(TEMAN, 6, 1));
  for (const [x, z, t, w] of [[11, 52, 20, 0], [52, 52, 20, 7], [11, 12, 21, 0], [18, 14, 20, 0], [48, 13, 20, 7], [52, 18, 21, 0], [28, 46, 26, 0], [36, 46, 26, 0], [28, 26, 26, 0], [36, 26, 26, 0], [35, 50, 24, 6], [36, 40, 24, 0], [28, 40, 24, 12], [35, 33, 24, 1], [28, 33, 24, 0], [20, 18, 23, 0], [46, 18, 23, 0]]) d.set(x, 3, z, S(t, w));
  d.aturan = [
    A('teman', 6, 'pesan', 'Kumpulkan semua koin untuk membuka pintu merah!'),
    A('teman', 11, 'pesan', 'Injak tombol biru, nanti jembatannya muncul.'),
    A('tombol', 11, 'muncul', 11),
    A('koin', 0, 'buka', 4),
    A('koin', 0, 'pesan', 'Pintu merah terbuka! Cepat ke istana!'),
  ];
  RUTE.koin = letak;
  return d;
}

// Balapan: satu putaran, dengan pad cepat, lompatan lava, dan checkpoint.
function balap() {
  const d = new Dunia();
  d.isi(4, 0, 4, 59, 1, 59, S(2)); d.isi(4, 2, 4, 59, 2, 59, S(1));
  const jalan = (x0, z0, x1, z1) => d.isi(x0, 2, z0, x1, 2, z1, S(4, 3));
  jalan(8, 8, 55, 13); jalan(8, 50, 55, 55); jalan(8, 8, 13, 55); jalan(50, 8, 55, 55);
  for (let i = 7; i <= 56; i++) { // pembatas merah putih
    const w = S(7, i % 2 ? 4 : 1);
    for (const [x, z] of [[i, 7], [i, 56], [7, i], [56, i]]) d.set(x, 3, z, w);
    if (i >= 14 && i <= 49) for (const [x, z] of [[i, 14], [i, 49], [14, i], [49, i]]) d.set(x, 3, z, w);
  }
  // tembok antara garis finish dan garis mulai
  d.isi(29, 3, 50, 29, 4, 55, S(6)); for (let z = 50; z <= 55; z++) { d.set(26, 2, z, S(7, z % 2 ? 3 : 1)); d.set(27, 2, z, S(7, z % 2 ? 1 : 3)); }
  for (let z = 50; z <= 55; z++) d.set(27, 3, z, S(FINISH, 0, 1));
  d.set(33, 3, 52, S(MULAI, 0, 1));
  const r = RUTE.balap = [];
  // lurus pertama: pad cepat, lalu lompatan lava
  for (let z = 51; z <= 54; z++) d.set(37, 3, z, S(CEPAT, 0, 1));
  d.isi(43, 2, 50, 45, 2, 55, S(LAVA)); r.push([41, 52.5], [48, 52.5, 1], [52.5, 52.5]);
  d.isi(50, 3, 47, 55, 3, 47, S(CEK, 10));
  // sisi kanan: tiang zigzag dan musuh
  d.isi(50, 3, 40, 52, 4, 40, S(6)); d.isi(53, 3, 34, 55, 4, 34, S(6)); d.isi(50, 3, 28, 52, 4, 28, S(6));
  r.push([54.5, 43], [54.5, 38], [51.5, 36], [51.5, 32], [54.5, 30], [54.5, 26]);
  for (let x = 51; x <= 54; x++) d.set(x, 3, 22, S(CEPAT, 0, 2));
  r.push([52.5, 22], [52.5, 11]);
  // sisi belakang: tanjakan, jembatan balok rapuh di atas lava, turunan
  d.isi(46, 3, 8, 46, 3, 13, S(11, 6, 1)); d.isi(43, 3, 8, 45, 3, 13, S(7, 6));
  d.isi(31, 2, 8, 42, 2, 13, S(LAVA)); d.isi(31, 3, 9, 42, 3, 12, S(RAPUH)); d.isi(28, 3, 8, 30, 3, 13, S(7, 6)); d.isi(27, 3, 8, 27, 3, 13, S(11, 6, 3));
  d.isi(49, 3, 8, 49, 3, 13, S(CEK, 7)); r.push([44, 10.5], [29, 10.5], [24, 10.5]);
  d.isi(19, 3, 8, 19, 3, 13, S(CEK, 5));
  // sisi kiri: dua trampolin melewati tembok
  r.push([11, 10.5], [11, 26]);
  d.isi(8, 3, 28, 13, 3, 28, S(TRAMPOLIN)); d.isi(8, 3, 31, 13, 5, 31, S(6)); r.push([11, 28.5], [11, 35]);
  for (let x = 9; x <= 12; x++) d.set(x, 3, 39, S(CEPAT, 0, 0));
  r.push([11, 48], [11, 52.5], [27.5, 52.5]);
  // tengah: penonton dan hiasan
  for (let i = 0; i < 6; i++) d.set(24 + i * 3, 3, 47, S(TEMAN, [4, 6, 8, 11, 13, 5][i], 0));
  for (const [x, z, t, w, q] of [[20, 20, 20], [28, 24, 21], [40, 20, 20, 7], [44, 30, 21], [20, 40, 20, 7], [30, 34, 27, 4, 1], [34, 38, 27, 11, 0], [38, 32, 27, 6, 2], [18, 30, 22], [42, 42, 22], [25, 30, 23], [36, 26, 24, 6], [33, 28, 24], [22, 34, 25]]) d.set(x, 3, z, S(t, w || 0, q || 0));
  for (const x of [17, 32, 47]) for (const z of [16, 47]) d.set(x, 3, z, S(26));
  d.aturan = [A('mulai', 0, 'pesan', 'Satu putaran secepat mungkin! Injak pad hijau supaya ngebut.')];
  return d;
}

// Kejar-kejaran: bertahan 60 detik dari musuh yang mengejar.
function kejar() {
  const d = new Dunia();
  d.isi(14, 0, 14, 49, 1, 49, S(2)); d.isi(14, 2, 14, 49, 2, 49, S(5));
  for (let x = 16; x < 48; x += 4) for (let z = 16; z < 48; z += 4) if ((x + z) % 8 === 0) d.isi(x, 2, z, x + 3, 2, z + 3, S(5, 15));
  for (const [x0, z0, x1, z1] of [[14, 14, 49, 14], [14, 49, 49, 49], [14, 14, 14, 49], [49, 14, 49, 49]]) { d.isi(x0, 3, z0, x1, 5, z1, S(6, 12)); d.isi(x0, 6, z0, x1, 6, z1, S(7, 1)); }
  // tempat naik dengan bidang miring, dan tiang untuk bersembunyi
  d.isi(20, 3, 20, 24, 4, 24, S(4, 10)); for (let i = 0; i < 2; i++) { d.isi(25 + i, 4 - i, 21, 25 + i, 4 - i, 23, S(11, 10, 1)); if (!i) d.isi(25, 3, 21, 25, 3, 23, S(4, 10)); }
  d.isi(39, 3, 39, 43, 4, 43, S(4, 13)); for (let i = 0; i < 2; i++) { d.isi(38 - i, 4 - i, 40, 38 - i, 4 - i, 42, S(11, 13, 3)); if (!i) d.isi(38, 3, 40, 38, 3, 42, S(4, 13)); }
  for (const [x, z] of [[40, 22], [22, 40], [31, 24], [32, 39]]) d.isi(x, 3, z, x + 1, 6, z + 1, S(7, 6));
  d.set(18, 3, 32, S(TRAMPOLIN)); d.set(45, 3, 31, S(TRAMPOLIN));
  d.set(22, 5, 22, S(TOMBOL, 9)); d.set(41, 5, 41, S(TOMBOL, 9));
  d.set(32, 3, 32, S(MULAI, 0, 2));
  [[16, 16, 4], [47, 16, 12], [16, 47, 5], [47, 47, 13]].forEach(([x, z, w], i) => d.set(x, 3, z, S(MUSUH, w, i)));
  d.aturan = [
    A('mulai', 0, 'pesan', 'Lari! Bertahan 60 detik, jangan sampai tertangkap 3 kali.'),
    A('mulai', 0, 'kejar'),
    A('tombol', 9, 'cepat', 6),
    A('waktu', 60, 'menang'),
    A('gagal', 3, 'kalah'),
  ];
  return d;
}

// Petualangan Angka: pulau-pulau di langit yang dihubungkan jembatan bergerbang soal.
const ANGKA = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001001001', '111101111101111', '111101111001111'];
function angka() {
  const d = new Dunia(), LT = 7, r = RUTE.angka = []; // LT: tinggi berdiri
  const pulau = (cx, cz, rx, rz, atas = S(1)) => {
    for (const [y, k, v] of [[6, 1, atas], [5, 1, S(2)], [4, 0.82, S(2)], [3, 0.6, S(4)], [2, 0.35, S(4)]])
      for (let x = Math.ceil(cx - rx); x <= cx + rx; x++) for (let z = Math.ceil(cz - rz); z <= cz + rz; z++) if (Math.abs((x - cx) / (rx * k)) ** 4 + Math.abs((z - cz) / (rz * k)) ** 4 <= 1.02) d.set(x, y, z, v);
  };
  const tulis = (n, x, z, w) => [...ANGKA[n]].forEach((q, i) => { if (+q) d.set(x + (i % 3), LT + 4 - Math.floor(i / 3), z, S(7, w)); }); // angka besar dari balok
  // Jembatan 3 lajur dengan pagar; gerbang soal di tengahnya.
  const jembatan = (x0, z0, x1, z1, w, lantai = S(5)) => {
    const datar = z1 - z0 === 4, mx = (x0 + x1) >> 1, mz = (z0 + z1) >> 1;
    d.isi(x0, 6, z0, x1, 6, z1, lantai);
    if (datar) { d.isi(x0, LT, z0, x1, LT, z0, S(15, 1)); d.isi(x0, LT, z1, x1, LT, z1, S(15, 1)); d.isi(mx, 6, z0, mx, 9, z1, S(4)); d.isi(mx, LT, z0 + 1, mx, 8, z1 - 1, 0); d.isi(mx, LT, z0 + 1, mx, LT, z1 - 1, S(GERBANG, w, 1)); }
    else { d.isi(x0, LT, z0, x0, LT, z1, S(15, 1, 1)); d.isi(x1, LT, z0, x1, LT, z1, S(15, 1, 1)); d.isi(x0, 6, mz, x1, 9, mz, S(4)); d.isi(x0 + 1, LT, mz, x1 - 1, 8, mz, 0); d.isi(x0 + 1, LT, mz, x1 - 1, LT, mz, S(GERBANG, w)); }
  };
  const hias = (l) => { for (const [x, z, t, w, q] of l) d.set(x, LT, z, S(t, w || 0, q || 0)); };
  const cek = (x0, z0, x1, z1, w) => d.isi(x0, LT, z0, x1, LT, z1, S(CEK, w, x0 === x1 ? 1 : 0));
  const koin = (...l) => { for (const [x, z, y] of l) d.set(x, y || LT, z, S(KOIN)); };

  for (const [x, z] of [[12, 54], [32, 54], [52, 54], [52, 33], [32, 33], [12, 33], [12, 12]]) pulau(x, z, 7.5, 6.5);
  pulau(43, 12, 17, 7);
  [[14, 48, 4], [34, 48, 5], [47, 48, 6], [47, 27, 8], [34, 27, 9], [14, 27, 11], [7, 6, 12]].forEach(([x, z, w], i) => tulis(i + 1, x, z, w));

  // 1. mulai
  tempel(d, bangunan('rumah', 9, LT, 52, 0, 11)); d.set(9, LT, 54, S(MULAI, 0, 1)); d.set(11, LT, 57, S(TEMAN, 11, 2)); koin([13, 54], [15, 54], [17, 54]);
  hias([[6, 57, 20], [15, 58, 24, 6], [17, 51, 24, 12], [8, 59, 23]]);
  jembatan(20, 52, 24, 56, 5); r.push([18, 54.5], [21, 54.5], [24, 54.5]);
  // 2. taman koin
  cek(26, 53, 26, 55, 4); koin([29, 52], [32, 51], [35, 52], [36, 54], [35, 57], [29, 57]); d.set(32, LT, 57, S(PETI, 13, 2)); d.isi(31, 6, 53, 33, 6, 55, S(9)); d.isi(31, 5, 53, 33, 5, 55, S(3));
  hias([[28, 59, 20], [37, 58, 21], [27, 50, 24, 6], [37, 51, 24, 1], [30, 59, 24]]); r.push([29.5, 56.5], [32.5, 55.9], [36, 56], [38.5, 54.5]);
  jembatan(40, 52, 44, 56, 6); r.push([41, 54.5], [44, 54.5]);
  // 3. trampolin ke peti di atas
  cek(46, 53, 46, 55, 5); d.set(51, LT, 57, S(TRAMPOLIN)); d.isi(53, LT, 56, 56, 9, 58, S(4, 10)); d.isi(53, 10, 56, 56, 10, 58, S(1)); d.set(55, 11, 57, S(PETI, 13, 3)); koin([54, 56, 11], [54, 58, 11], [51, 57, 10], [49, 52], [51, 51]);
  hias([[48, 58, 20], [57, 52, 21], [57, 54, 24, 12], [47, 51, 24, 6]]); r.push([49, 57.5], [51.5, 57.5], [54.2, 57.5], [54.2, 54.5], [52.5, 50]);
  jembatan(50, 40, 54, 47, 8); r.push([52.5, 46], [52.5, 41]);
  // 4. musuh
  cek(51, 39, 53, 39, 6); d.set(49, LT, 35, S(MUSUH, 0, 1)); d.set(55, LT, 31, S(MUSUH, 13, 3)); koin([49, 36], [55, 36], [57, 33], [55, 30], [52, 29]); d.set(57, LT, 29, S(PETI, 5, 3));
  hias([[57, 37, 20], [47, 37, 23], [58, 35, 24, 6], [51, 27, 24, 12]]); r.push([52.5, 37.5], [52.5, 34], [48, 33.5]);
  jembatan(40, 31, 44, 35, 9); r.push([44.5, 33.5], [40, 33.5]);
  // 5. peti biru memunculkan jembatan
  cek(38, 32, 38, 34, 8); d.set(32, LT, 36, S(PETI, 11, 0)); d.set(29, LT, 36, S(TEMAN, 11, 1)); koin([35, 30], [32, 30], [29, 30], [35, 36]);
  hias([[27, 29, 21], [37, 37, 20], [36, 28, 24, 6], [27, 37, 24], [32, 38, 26]]); r.push([34, 33.5], [32.5, 35.7], [30, 33.5], [26, 33.5]);
  jembatan(20, 31, 24, 35, 11, S(AJAIB, 11)); d.isi(20, LT, 31, 21, LT, 35, 0); d.isi(23, LT, 31, 24, LT, 35, 0); r.push([23.5, 33.5], [20, 33.5]);
  // 6. tangga balok
  cek(18, 32, 18, 34, 9); for (const [x, h] of [[14, 0], [12, 1], [10, 2]]) d.isi(x - 1, LT, 35, x, LT + h, 37, S(7, [6, 5, 4][h])); koin([13, 36, 8], [11, 36, 9], [15, 31], [9, 31]); d.set(9, LT + 3, 36, S(PETI, 9, 1));
  hias([[7, 30, 20], [17, 37, 23], [16, 29, 24, 1], [8, 38, 24, 6]]); r.push([15, 33.5], [12.5, 30], [12.5, 28]);
  jembatan(10, 19, 14, 26, 13); r.push([12.5, 25], [12.5, 20]);
  // 7. pad cepat
  cek(11, 18, 13, 18, 11); koin([12, 15], [9, 13], [9, 10], [12, 9], [15, 9]); hias([[17, 8, 20], [16, 16, 21], [7, 14, 24, 12], [8, 16, 23]]);
  for (let z = 11; z <= 13; z++) d.set(14, LT, z, S(CEPAT, 0, 1)); r.push([12.5, 15], [12.5, 12.5], [18, 12.5]);
  jembatan(20, 10, 25, 14, 4); r.push([21, 12.5], [25, 12.5]);
  // 8. istana
  cek(28, 11, 28, 13, 12); d.isi(38, LT, 7, 54, 11, 17, S(4, 15)); d.isi(39, LT, 8, 53, 11, 16, 0); d.isi(39, 6, 8, 53, 6, 16, S(7, 6)); d.isi(39, 6, 11, 53, 6, 13, S(7, 4)); d.isi(38, 12, 7, 54, 12, 17, S(4, 5));
  for (let i = 38; i <= 54; i += 2) for (const z of [7, 17]) d.set(i, 13, z, S(4, 5)); for (let z = 7; z <= 17; z += 2) for (const x of [38, 54]) d.set(x, 13, z, S(4, 5));
  for (const [x, z] of [[37, 6], [37, 17]]) { d.isi(x, LT, z, x + 1, 14, z + 1, S(4, 1)); d.isi(x, 15, z, x + 1, 15, z + 1, S(7, 4)); }
  d.set(38, LT, 12, S(PINTU, 6, 1)); d.set(38, 8, 12, 0); d.isi(38, 9, 9, 38, 10, 9, S(8)); d.isi(38, 9, 15, 38, 10, 15, S(8));
  d.set(49, LT, 12, S(FINISH, 0, 1)); for (const z of [9, 15]) for (const x of [42, 46, 50]) d.set(x, LT, z, S(26)); koin([42, 12], [44, 12], [46, 12], [32, 10], [32, 14]);
  hias([[31, 7, 20], [34, 16, 21], [35, 8, 24, 6], [31, 16, 24, 12], [57, 12, 20], [34, 14, TEMAN, 6, 3]]); r.push([34, 12.5], [37, 12.5], [41, 12.5], [49.5, 12.5]);
  d.aturan = [
    A('mulai', 0, 'pesan', 'Jawab soal di tiap gerbang untuk sampai ke istana!'),
    A('teman', 11, 'pesan', 'Peti biru di pulau 5 bisa memunculkan jembatan.'),
    A('peti', 11, 'muncul', 11), A('peti', 11, 'pesan', 'Hebat! Jembatannya muncul.'),
    A('peti', 5, 'cepat', 8), A('peti', 9, 'tinggi', 12),
    A('jawab', 8, 'buka', 6), A('jawab', 8, 'pesan', '8 soal benar! Pintu istana sudah terbuka.'),
    A('teman', 6, 'pesan', 'Pintu kuning terbuka kalau sudah 8 soal benar.'),
  ];
  return d;
}

// English Island: satu pulau dengan tujuh taman, dipisah tembok bergerbang ABC. Hewannya menyebut namanya.
const HURUF = { A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011' };
function inggris() {
  const d = new Dunia(), LT = 6, r = RUTE.inggris = [], T = (x, z, t, w = 0, q = 0, y = LT) => d.set(x, y, z, S(t, w, q)), koin = (...l) => { for (const [x, z, y] of l) d.set(x, y || LT, z, S(KOIN)); };
  for (const [y, tepi, v] of [[5, 0, 1], [4, 0, 2], [3, 3, 2], [2, 8, 4], [1, 15, 4]]) d.isi(4 + tepi, y, 4 + tepi, 59 - tepi, y, 59 - tepi, S(v));
  for (let i = 4; i <= 59; i++) { T(i, 4, 15, 1); T(i, 59, 15, 1); T(4, i, 15, 1, 1); T(59, i, 15, 1, 1); }
  // Tembok setinggi 3 balok dengan rumput di atasnya, sedikit keluar dari pulau supaya tidak bisa diputari.
  const tembok = (x0, z0, x1, z1) => { d.isi(x0, 3, z0, x1, LT + 1, z1, S(4)); d.isi(x0, LT + 2, z0, x1, LT + 2, z1, S(1)); };
  tembok(22, 2, 22, 61); tembok(41, 23, 41, 61); tembok(2, 22, 61, 22); tembok(2, 41, 61, 41);
  // Gerbang 3 lajur, hurufnya berdiri di atas tembok.
  const gerbang = (h, x, z, w, datar, kanan = 1) => { // kanan: sisi kanan pemain yang datang, supaya hurufnya tidak terbalik
    if (datar) { d.isi(x, LT, z - 1, x, LT + 1, z + 1, 0); d.isi(x, LT, z - 1, x, LT, z + 1, S(GERBANG_ABC, w, 1)); } else { d.isi(x - 1, LT, z, x + 1, LT + 1, z, 0); d.isi(x - 1, LT, z, x + 1, LT, z, S(GERBANG_ABC, w)); }
    [...HURUF[h]].forEach((q, i) => { if (+q) { const k = (i % 3) - 1, y = LT + 7 - Math.floor(i / 3); if (datar) d.set(x, y, z + k * kanan, S(7, w)); else d.set(x + k, y, z, S(7, w)); } });
  };
  gerbang('A', 22, 50, 4, true); gerbang('B', 41, 50, 5, true); gerbang('C', 50, 41, 6, false); gerbang('D', 41, 32, 8, true, -1); gerbang('E', 22, 32, 10, true, -1); gerbang('F', 13, 22, 12, false); gerbang('G', 22, 13, 13, true);
  const jalan = (x0, z0, x1, z1) => { for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) if ((d.get(x, LT - 1, z) & 127) === 1) d.set(x, LT - 1, z, S(3)); };
  const cek = (x0, z0, x1, z1, w) => d.isi(x0, LT, z0, x1, LT, z1, S(CEK, w, x0 === x1 ? 1 : 0)), hias = (l) => { for (const [x, z, t, w, q] of l) T(x, z, t, w, q); };

  // A. Rumah: kucing dan anjing
  jalan(9, 49, 21, 51); tempel(d, bangunan('rumah', 8, LT, 48, 1, 11)); T(12, 50, MULAI, 0, 1); T(15, 48, KUCING, 0, 0); T(18, 52, ANJING, 0, 2); T(13, 54, TEMAN, 11, 2); koin([15, 50], [17, 50], [19, 50]);
  hias([[7, 56, 20], [19, 57, 20], [18, 44, 21], [10, 57, 24, 6], [20, 46, 24, 13], [11, 44, 23], [20, 54, 24, 12], [6, 52, 26]]); r.push([17.5, 50.5], [21, 50.5], [24, 50.5]);
  // B. Peternakan: sapi, ayam, bebek
  cek(24, 49, 24, 51, 4); jalan(25, 49, 40, 51); T(28, 45, SAPI, 0, 0); T(29, 48, SAPI, 14, 0); for (let x = 25; x <= 36; x++) T(x, 47, 15); T(31, 47, 0);
  for (const [x, z, h] of [[38, 44, 1], [39, 44, 2], [38, 43, 2], [39, 43, 3]]) d.isi(x, LT, z, x, LT + h - 1, z, S(7, 6)); T(39, 45, AYAM, 0, 0); T(36, 52, AYAM, 14, 2); T(38, 56, AYAM, 0, 3);
  d.isi(26, LT - 1, 53, 31, LT - 1, 57, S(9)); d.set(28, LT - 1, 55, S(7, 6)); T(28, 55, BEBEK, 0, 0); T(33, 57, PETI_ABC, 5, 2); koin([27, 50], [30, 50], [33, 50], [36, 50], [31, 45], [39, 43, LT + 3]);
  hias([[25, 44, 20], [24, 58, 21], [38, 58, 23], [34, 54, 24, 6], [25, 52, 24, 1]]); r.push([33, 50.5], [40, 50.5], [43, 50.5]);
  // C. Taman bunga: kelinci, dan peti di atas balok
  cek(43, 49, 43, 51, 5); jalan(44, 49, 51, 51); jalan(49, 42, 51, 48); for (const [x, z, w] of [[45, 46, 4], [46, 45, 13], [47, 46, 6], [45, 54, 12], [47, 55, 5], [49, 54, 13], [55, 46, 6], [56, 48, 4], [55, 50, 12], [57, 52, 13], [44, 57, 4], [53, 44, 1]]) T(x, z, 24, w);
  T(47, 52, KELINCI, 0, 2); T(55, 44, KELINCI, 9, 3); T(53, 53, TRAMPOLIN); d.isi(54, LT, 55, 57, LT + 2, 57, S(6, 13)); d.isi(54, LT + 3, 55, 57, LT + 3, 57, S(1)); T(56, 56, PETI_ABC, 13, 3, LT + 4); koin([46, 50], [48, 50], [50, 47], [50, 44], [55, 55, LT + 4], [57, 57, LT + 4]);
  hias([[57, 43, 20], [44, 44, 21], [49, 57, 20]]); r.push([50.5, 50.5], [50.5, 42], [50.5, 39.9]);
  // D. Gunung api: lompat di atas lava
  d.isi(42, LT - 1, 34, 58, LT - 1, 39, S(LAVA)); d.isi(48, LT - 1, 39, 52, LT - 1, 39, S(4)); d.isi(49, LT - 1, 36, 51, LT - 1, 37, S(7, 5)); d.isi(54, LT, 24, 58, LT + 1, 28, S(4)); d.isi(55, LT + 2, 25, 57, LT + 3, 27, S(4)); d.set(56, LT + 4, 26, S(LAVA)); d.isi(55, LT + 3, 27, 55, LT + 3, 27, 0);
  cek(43, 32, 43, 32, 6); d.set(43, LT, 32, 0); cek(49, 33, 51, 33, 6); jalan(42, 31, 52, 33); T(46, 30, ANJING, 3, 0); T(48, 27, KELINCI, 4, 0); T(50, 25, BEBEK, 12, 1); koin([50, 36], [47, 32], [45, 32], [52, 28], [47, 29]);
  hias([[44, 29, 25], [52, 24, 22], [43, 24, 21], [57, 31, 23]]); r.push([50.5, 38.7], [50.5, 37, 1], [50.5, 32.5, 1], [47, 32.5], [42.2, 32.5], [39.8, 32.5]);
  // E. Hutan gajah: jembatan muncul setelah peti biru dibuka
  cek(39, 31, 39, 33, 8); T(37, 30, GAJAH, 0, 0); T(37, 37, GAJAH, 13, 2); T(33, 36, PETI_ABC, 11, 2); T(36, 34, TEMAN, 11, 1); T(33, 26, MUSUH, 0, 1); d.isi(25, 0, 23, 29, LT, 40, 0); for (let x = 25; x <= 29; x++) for (const z of [31, 32, 33]) d.set(x, LT - 1, z, S(AJAIB, 11)); jalan(30, 31, 40, 33);
  for (const x of [25, 29]) d.set(x, LT, 22, S(4)); koin([37, 32], [35, 32], [31, 32], [32, 26], [38, 25], [31, 38]); hias([[31, 24, 20], [39, 24, 20], [38, 29, 21], [31, 29, 20], [39, 39, 20], [30, 39, 23], [35, 24, 24, 12], [34, 39, 24, 6]]); r.push([36, 32.5], [33.5, 35.7], [31, 32.5], [24, 32.5], [21, 32.5]);
  // F. Sekolah
  cek(20, 31, 20, 33, 10); jalan(12, 23, 14, 30); d.isi(6, LT, 30, 15, LT + 3, 39, S(6, 15)); d.isi(7, LT, 31, 14, LT + 3, 38, 0); d.isi(6, LT + 4, 30, 15, LT + 4, 39, S(7, 4)); d.isi(7, LT - 1, 31, 14, LT - 1, 38, S(5)); d.isi(15, LT, 34, 15, LT + 1, 35, 0); for (const z of [32, 37]) d.set(15, LT + 1, z, S(8)); for (const x of [8, 9, 12, 13]) d.set(x, LT + 1, 30, S(8));
  d.isi(7, LT + 1, 33, 7, LT + 2, 36, S(7, 3)); for (const [x, z] of [[10, 32], [10, 37], [12, 32], [12, 37]]) T(x, z, 28, 0, 3); T(9, 35, PETI_ABC, 9, 1); T(8, 32, TEMAN, 9, 1);
  [...'ABC'].forEach((h, n) => [...HURUF[h]].forEach((q, i) => { if (+q) d.set(15, LT + 9 - Math.floor(i / 3), 38 - n * 4 - (i % 3), S(7, [4, 6, 11][n])); })); jalan(16, 31, 21, 35);
  koin([18, 32], [13, 28], [13, 25], [12, 35]); hias([[19, 38, 20], [18, 26, 21], [7, 26, 20], [10, 27, 24, 13], [16, 28, 24, 6], [20, 24, 23]]); T(18, 34, KUCING, 3, 2); T(15, 25, AYAM, 6, 3); r.push([17.8, 32.5], [17.8, 28], [13.5, 27.5], [13.5, 23], [13.5, 19.8]);
  // G. Jalan cepat
  cek(12, 20, 14, 20, 12); jalan(12, 12, 21, 19); for (let z = 12; z <= 14; z++) T(17, z, CEPAT, 0, 1); T(9, 9, SAPI, 13, 1); T(16, 16, ANJING, 0, 2); T(8, 15, KELINCI, 0, 1); koin([13, 17], [13, 14], [16, 13], [19, 13], [8, 7]); hias([[6, 19, 20], [6, 7, 21], [12, 6, 20], [19, 7, 24, 5], [10, 13, 23], [18, 9, 24, 12], [15, 7, 26]]); r.push([13.5, 14.5], [15, 13.5], [21, 13.5], [24.5, 13.5]);
  // Istana pelangi
  cek(24, 12, 24, 14, 13); jalan(25, 12, 43, 14); T(30, 17, PETI_ABC, 6, 2); T(30, 9, GAJAH, 11, 0); T(36, 11, BEBEK, 0, 0); T(38, 18, KUCING, 0, 2); T(41, 16, TEMAN, 6, 3); koin([28, 13], [31, 13], [34, 13], [37, 13], [40, 13]);
  hias([[26, 7, 20], [26, 19, 21], [33, 19, 24, 6], [34, 6, 24, 4], [40, 7, 20], [40, 20, 23], [57, 7, 20], [57, 19, 21]]);
  [4, 5, 6, 8, 11, 12].forEach((w, n) => { d.isi(44, LT + n, 8, 55, LT + n, 18, S(7, w)); d.isi(45, LT + n, 9, 54, LT + n, 17, 0); }); d.isi(44, LT + 6, 8, 55, LT + 6, 18, S(7, 13)); d.isi(47, LT + 7, 10, 52, LT + 8, 16, S(7, 1)); d.isi(48, LT + 9, 11, 51, LT + 9, 15, S(7, 6)); d.isi(45, LT - 1, 9, 54, LT - 1, 17, S(7, 15)); d.isi(45, LT - 1, 12, 54, LT - 1, 14, S(7, 13));
  for (const z of [9, 17]) { d.set(44, LT + 2, z, S(8)); d.set(44, LT + 3, z, S(8)); } T(44, 13, PINTU, 6, 1); d.set(44, LT + 1, 13, 0); T(52, 13, FINISH, 0, 1); for (const x of [47, 50]) for (const z of [10, 16]) T(x, z, 26); koin([46, 13], [48, 13], [50, 13]); r.push([30, 13.5], [42.5, 13.5], [46, 13.5], [52.5, 13.5]);
  d.aturan = [
    A('mulai', 0, 'pesan', 'Welcome to English Island! Ayo jawab soal di tiap gerbang.'),
    A('teman', 11, 'pesan', 'Hello! Dekati hewan untuk mendengar bahasa Inggrisnya.'),
    A('peti', 11, 'muncul', 11), A('peti', 11, 'pesan', 'Well done! Jembatannya muncul.'),
    A('peti', 5, 'cepat', 8), A('peti', 9, 'tinggi', 12),
    A('teman', 9, 'pesan', 'Good morning! Ada peti di dalam kelas ini.'),
    A('jawab', 8, 'buka', 6), A('jawab', 8, 'pesan', 'Great! 8 soal benar, pintu istana terbuka.'),
    A('teman', 6, 'pesan', 'Pintu kuning terbuka kalau sudah 8 soal benar.'),
  ];
  return d;
}

// Menara 10 Tingkat: delapan lantai naik melingkari menara, lantai 9 di atas menara, dan puncaknya di tengah lantai 9.
// Tiap lantai punya satu misi, dan pintu ke lantai berikutnya baru terbuka kalau misinya selesai. Di lantai soal, gerbangnya yang jadi pintu.
const LANTAI = [ // x, z: sudut; y: tinggi berdiri; w: warna; atas: permukaan
  { x: 5, z: 41, y: 3, w: 4, atas: S(1) }, { x: 23, z: 41, y: 6, w: 5, atas: S(4, 2) }, { x: 41, z: 41, y: 9, w: 6, atas: S(7, 10) }, { x: 41, z: 23, y: 12, w: 8, atas: S(3) }, { x: 41, z: 5, y: 15, w: 9, atas: S(5) },
  { x: 23, z: 5, y: 18, w: 11, atas: S(1) }, { x: 5, z: 5, y: 21, w: 12, atas: S(1, 7) }, { x: 5, z: 23, y: 24, w: 13, atas: S(7, 15) }, { x: 23, z: 23, y: 27, w: 10, atas: S(4) },
];
function menara() {
  const d = new Dunia(), r = RUTE.menara = [], T = (x, y, z, t, w = 0, q = 0) => d.set(x, y, z, S(t, w, q));
  const koin = (y, ...l) => { for (const [x, z, a] of l) d.set(x, y + (a || 0), z, S(KOIN)); }, hias = (y, l) => { for (const [x, z, t, w, q] of l) T(x, y, z, t, w, q); }, ke = (...l) => { for (const [x, z, a] of l) r.push([x + 0.5, z + 0.5, a]); };
  // Badan tiap lantai pejal sampai bawah, dengan tembok tepi dua balok (lompatan biasa tidak sampai) supaya tidak ada yang jatuh keluar.
  for (const { x, z, y, w, atas } of LANTAI) {
    const inti = y === 27; d.isi(x, 0, z, x + 17, y - 3, z + 17, inti ? S(4, 1) : S(6, 15)); d.isi(x, y - 2, z, x + 17, y - 2, z + 17, S(7, w)); d.isi(x, y - 1, z, x + 17, y - 1, z + 17, atas);
    for (let k = 0; k < 18; k++) for (const [a, b] of [[x + k, z], [x + k, z + 17], [x, z + k], [x + 17, z + k]]) { d.isi(a, y, b, a, y + 1, b, S(4, 1)); if (k % 4 < 2) T(a, y + 1, b, 7, w); }
  }
  for (let y = 9; y < 24; y += 5) for (let k = 26; k <= 38; k += 4) for (const [a, b] of [[k, 40], [k, 23], [23, k], [40, k]]) { d.isi(a, y, b, a, y + 1, b, S(7, 11)); T(a, y - 1, b, 7, 14); } // jendela
  // Nomor lantai di permukaannya, terbaca dari arah datang (0: +x, 1: -z, 2: -x, 3: +z). x, z: pojok kiri atas angkanya.
  const nomor = (n, x, z, w, arah) => [...ANGKA[n]].forEach((q, i) => { if (+q) { const a = i % 3, b = Math.floor(i / 3), [p, s] = [[-b, a], [a, b], [b, -a], [-a, -b]][arah]; T(x + p, LANTAI[n - 1].y - 1, z + s, 7, w); } });
  // Jalan naik dari tembok lantai ini ke lantai berikutnya: pintu (kalau w diisi), tiga bidang miring, lalu checkpoint sewarna lantai barunya.
  const naik = (x, z, ax, az, n, w) => {
    const y = LANTAI[n - 1].y, q = ax > 0 ? 3 : ax < 0 ? 1 : az > 0 ? 2 : 0; d.isi(x, y + 3, z, x, y + 5, z, S(7, LANTAI[n].w)); d.isi(x, y, z, x, y + 2, z, 0); if (w) T(x, y, z, PINTU, w, ax ? 1 : 0); // balok di atas pintu: tidak bisa dilompati dari tembok
    for (let k = 1; k <= 3; k++) { d.isi(x + ax * k, y + k - 1, z + az * k, x + ax * k, y + 5, z + az * k, 0); T(x + ax * k, y + k - 1, z + az * k, 11, 0, q); }
    T(x + ax * 4, y + 3, z + az * 4, CEK, LANTAI[n].w, ax ? 1 : 0); ke([x - ax, z - az], [x + ax * 4, z + az * 4]);
  };
  let y = 3; // 1. kumpulkan 10 koin
  T(10, y, 55, MULAI, 0, 1); nomor(1, 16, 51, 4, 0); T(18, y, 47, TEMAN, 4, 3); d.isi(12, y, 48, 13, y, 49, S(7, 6)); koin(y, [12, 55], [15, 56], [18, 55], [19, 45], [15, 44], [11, 45], [8, 45], [8, 49], [10, 52], [13, 48, 1]);
  hias(y, [[6, 57, 20], [21, 57, 20], [6, 42, 21], [20, 42, 23], [13, 42, 24, 6], [6, 47, 24, 12], [16, 57, 24, 13], [20, 53, 24, 4], [10, 47, 23], [21, 44, 26]]);
  ke([12, 55], [15, 56], [18, 55], [14, 53], [10, 52], [8, 49], [8, 45], [11, 45], [11, 47], [13, 48, 1], [15, 46], [15, 44], [19, 45], [20, 48]); naik(22, 50, 1, 0, 1, 4);
  y = 6; // 2. menyeberangi lava, tombolnya di seberang
  nomor(2, 28, 53, 5, 0); d.isi(29, y - 1, 42, 36, y - 1, 57, S(LAVA)); for (const [x, z, h] of [[30, 49, 0], [33, 47, 1], [33, 52, 0], [30, 54, 0]]) d.isi(x, y, z, x + 1, y + h, z + 1, S(7, 5)); T(38, y, 44, TOMBOL, 5);
  koin(y, [31, 50, 1], [34, 48, 2], [34, 53, 1], [31, 55, 1]); hias(y, [[24, 43, 26], [39, 56, 26], [25, 46, 25], [39, 42, 25], [24, 57, 25]]); ke([28, 50], [30.5, 49.5, 1], [33.5, 47.5, 1], [37.5, 47, 1], [38, 44]); naik(40, 51, 1, 0, 2, 5);
  y = 9; // 3. dua gerbang matematika
  nomor(3, 48, 54, 12, 0); for (const [a, b, c, e] of [[49, 42, 49, 57], [50, 48, 57, 48]]) { d.isi(a, y, b, c, y + 2, e, S(6, 5)); d.isi(a, y + 3, b, c, y + 3, e, S(7, 1)); }
  d.isi(49, y, 50, 49, y + 1, 52, 0); d.isi(49, y, 50, 49, y, 52, S(GERBANG, 6, 1)); d.isi(52, y, 48, 54, y + 1, 48, 0); d.isi(52, y, 48, 54, y, 48, S(GERBANG, 4)); T(56, y, 56, PETI, 13, 2);
  koin(y, [46, 44], [43, 47], [55, 53], [51, 55], [51, 44], [57, 43]); hias(y, [[42, 42, 26], [42, 57, 26], [51, 57, 26], [57, 46, 26], [57, 50, 24, 6], [48, 43, 24, 4]]); ke([47, 51], [51, 51], [53, 50], [53, 46]); naik(53, 41, 0, -1, 3, 0);
  y = 12; // 4. kalahkan 3 monster
  nomor(4, 47, 35, 8, 1); for (const [x, z, q, w] of [[44, 33, 1, 12], [50, 30, 0, 4], [55, 26, 3, 11]]) T(x, y, z, MUSUH, w, q); d.isi(45, y, 28, 46, y, 29, S(5)); d.isi(53, y, 29, 54, y, 30, S(5)); koin(y, [45, 28, 1], [46, 29, 1], [53, 29, 1], [54, 30, 1], [42, 25], [57, 38]);
  hias(y, [[42, 39, 22], [57, 24, 22], [42, 30, 25], [57, 31, 25], [44, 38, 24, 5]]); ke([53, 34]); r.push('injak'); naik(46, 23, 0, -1, 4, 8);
  y = 15; // 5. jembatan balok rapuh di atas jurang lava
  nomor(5, 50, 17, 9, 1); d.isi(42, y - 3, 9, 57, y - 1, 15, 0); d.isi(42, y - 3, 9, 57, y - 3, 15, S(LAVA)); for (const [a, b, c, e, w] of [[46, 14, 47, 15, 9], [46, 12, 47, 13, 6], [48, 12, 50, 13, 9], [51, 12, 52, 13, 6], [51, 9, 52, 11, 9]]) d.isi(a, y - 1, b, c, y - 1, e, S(RAPUH, w));
  T(55, y, 7, TOMBOL, 9); koin(y, [46, 14], [49, 13], [51, 11], [47, 7], [44, 7]); hias(y, [[43, 18, 26], [56, 20, 20], [57, 16, 24, 6], [43, 21, 20], [57, 6, 26]]); ke([46.5, 17], [46.5, 12.5], [51.5, 12.5], [51.5, 7.5], [55, 7], [45, 7]); naik(41, 7, -1, 0, 5, 9);
  y = 18; // 6. kenalan dengan hewan, dua gerbang bahasa Inggris
  nomor(6, 35, 21, 11, 2); for (const x of [34, 29]) { d.isi(x, y, 6, x, y + 2, 21, S(6, 11)); d.isi(x, y + 3, 6, x, y + 3, 21, S(1)); } d.isi(34, y, 12, 34, y + 1, 14, 0); d.isi(34, y, 12, 34, y, 14, S(GERBANG_ABC, 11, 1)); d.isi(29, y, 8, 29, y + 1, 10, 0); d.isi(29, y, 8, 29, y, 10, S(GERBANG_ABC, 13, 1));
  hias(y, [[38, 11, KUCING, 0, 0], [35, 9, SAPI, 0, 1], [32, 17, GAJAH, 0, 2], [31, 6, BEBEK, 0, 0], [26, 7, KELINCI, 0, 0], [38, 16, 24, 6], [32, 20, 21], [24, 20, 20], [28, 20, 24, 4], [24, 13, 24, 13], [28, 14, 23]]); T(24, y, 7, PETI_ABC, 4, 1);
  koin(y, [36, 14], [32, 9], [31, 15], [27, 13], [25, 10], [27, 18]); ke([36, 10], [36, 13], [32, 13], [31, 9], [27, 9], [26, 16]); naik(23, 17, -1, 0, 6, 0);
  y = 21; // 7. teman yang tersesat di tengah labirin
  nomor(7, 13, 20, 12, 2); for (const [a, b, c, e] of [[8, 8, 18, 8], [8, 17, 18, 17], [8, 8, 8, 17], [18, 8, 18, 17], [11, 11, 15, 11], [11, 14, 15, 14], [11, 11, 11, 14], [15, 11, 15, 14], [13, 15, 13, 16]]) d.isi(a, y, b, c, y + 1, e, S(1, 8));
  for (const x of [8, 15]) d.isi(x, y, 12, x, y + 1, 13, 0); T(12, y, 12, TEMAN, 12, 1); koin(y, [20, 7], [13, 6], [6, 7], [6, 12], [9, 15], [10, 9], [17, 15], [16, 20], [14, 13]); hias(y, [[21, 6, 26], [6, 6, 21], [21, 21, 24, 13], [6, 21, 24, 6]]);
  ke([19, 20], [7, 20], [6.5, 12.5], [9.5, 12.5], [9.5, 9.5], [16.5, 9.5], [16.5, 12.5], [12.03, 12], [16.5, 12.5], [16.5, 9.5], [9.5, 9.5], [9.5, 12.5], [6.5, 12.5], [7, 20], [9, 20]); naik(9, 22, 0, 1, 7, 12);
  y = 24; // 8. trampolin ke tombol di atas panggung
  nomor(8, 13, 31, 13, 3); d.isi(14, y, 33, 17, y + 2, 36, S(7, 13)); d.isi(14, y + 3, 33, 17, y + 3, 36, S(7, 6)); T(12, y, 34, TRAMPOLIN); T(16, y + 4, 35, TOMBOL, 13); koin(y, [12, 34, 3], [14, 33, 4], [17, 36, 4], [8, 37], [19, 38], [19, 27]);
  hias(y, [[6, 25, 24, 13], [21, 24, 24, 6], [6, 39, 20], [21, 39, 20], [21, 28, 26], [6, 33, 26]]); ke([10, 33.5], [12, 34], [14.6, 34], [16, 35], [19, 33]); naik(22, 31, 1, 0, 8, 13);
  y = 27; // 9. kalahkan semua monster, lalu tangga ajaib ke puncak muncul
  nomor(9, 24, 25, 10, 1); for (const [x, z, q, w] of [[31, 25, 1, 4], [32, 38, 3, 12], [38, 28, 0, 5], [36, 36, 2, 11]]) T(x, y, z, MUSUH, w, q); koin(y, [30, 26], [34, 24], [39, 33], [37, 25], [33, 37], [28, 39], [25, 37]); hias(y, [[39, 24, 26], [39, 39, 26], [24, 39, 26]]);
  // 10. puncak: satu soal terakhir, lalu Finish
  d.isi(28, y, 28, 35, y + 1, 35, S(4, 15)); d.isi(28, y + 1, 28, 35, y + 1, 35, S(7, 6)); d.isi(29, y + 1, 29, 34, y + 1, 34, S(7, 1)); for (let k = 28; k <= 35; k++) for (const [a, b] of [[k, 28], [k, 35], [28, k], [35, k]]) T(a, y + 2, b, 7, k % 2 ? 6 : 4);
  d.isi(35, y + 2, 31, 35, y + 2, 32, S(GERBANG, 13, 1)); d.isi(36, y, 31, 37, y, 32, S(AJAIB, 6)); T(30, y + 2, 31, FINISH, 0, 3); hias(y + 2, [[29, 29, 26], [29, 34, 26], [34, 29, 24, 13], [34, 34, 24, 12]]); koin(y + 2, [32, 30], [32, 33], [30, 33], [30, 29]);
  ke([26, 26]); r.push('pukul'); ke([38, 26], [39, 31.5], [36.5, 31.5, 1], [34, 31.5, 1], [30, 31]);
  d.aturan = [
    A('mulai', 0, 'pesan', 'Lantai 1: kumpulkan 10 koin untuk membuka pintu merah!'), A('koin', 10, 'buka', 4), A('koin', 10, 'pesan', '10 koin! Pintu merah terbuka. Ayo naik!'),
    A('cek', 5, 'pesan', 'Lantai 2: lompati lava, lalu injak tombol di seberang!'), A('tombol', 5, 'buka', 5),
    A('cek', 6, 'pesan', 'Lantai 3: jawab soal hitungan di dua gerbang!'),
    A('cek', 8, 'pesan', 'Lantai 4: kalahkan 3 monster! Lompat ke atas kepalanya.'), A('musuh', 3, 'buka', 8),
    A('cek', 9, 'pesan', 'Lantai 5: baloknya rapuh! Lari terus sampai ke tombol.'), A('tombol', 9, 'buka', 9),
    A('cek', 11, 'pesan', 'Lantai 6: dengarkan hewannya, lalu jawab soal Inggris!'),
    A('cek', 12, 'pesan', 'Lantai 7: temukan teman yang tersesat di labirin!'), A('teman', 12, 'buka', 12),
    A('cek', 13, 'pesan', 'Lantai 8: naik trampolin, injak tombol di atas panggung!'), A('tombol', 13, 'buka', 13),
    A('cek', 10, 'pesan', 'Lantai 9: kalahkan semua monster penjaga puncak!'), A('musuh', 0, 'muncul', 6), A('musuh', 0, 'pesan', 'Tangga ajaib muncul! Lantai 10: soal terakhir, lalu Finish.'),
  ];
  return d;
}

export const CONTOH = [
  { id: 'padang', nama: 'Padang rumput', ket: 'Kosong, siap dibangun', buat: padang },
  { id: 'pulau', nama: 'Pulau', ket: 'Pantai, gunung, rumah', buat: pulau },
  { id: 'angka', nama: 'Petualangan Angka', ket: 'Jawab soal, buka gerbang', buat: angka },
  { id: 'inggris', nama: 'English Island', ket: 'Belajar bahasa Inggris', buat: inggris },
  { id: 'menara', nama: 'Menara 10 Tingkat', ket: 'Tiap lantai ada misinya', buat: menara },
  { id: 'parkour', nama: 'Parkour lava', ket: 'Lompat sampai istana', buat: parkour },
  { id: 'koin', nama: 'Kumpul koin', ket: 'Buka pintu istana', buat: koin },
  { id: 'balap', nama: 'Balapan', ket: 'Ngebut satu putaran', buat: balap },
  { id: 'kejar', nama: 'Kejar-kejaran', ket: 'Bertahan 60 detik', buat: kejar },
];
export const buatContoh = (id) => { const c = CONTOH.find((q) => q.id === id) || CONTOH[0], d = c.buat(); d.lagu = c.id; return d; }; // tiap template punya lagu sendiri
