// Map awal yang bisa dipilih saat bikin map baru.
import { Dunia, UK, buatSel as S, bangunan } from './dunia.js';
import { aturan as A } from './aturan.js';

const KOIN = 43, CEK = 42, FINISH = 41, MULAI = 40, LAVA = 44, TRAMPOLIN = 45, PINTU = 46, MUSUH = 47, TOMBOL = 48, AJAIB = 49, RAPUH = 50, CEPAT = 51, TEMAN = 52;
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

export const CONTOH = [
  { id: 'padang', nama: 'Padang rumput', ket: 'Kosong, siap dibangun', buat: padang },
  { id: 'pulau', nama: 'Pulau', ket: 'Pantai, gunung, rumah', buat: pulau },
  { id: 'parkour', nama: 'Parkour lava', ket: 'Lompat sampai istana', buat: parkour },
  { id: 'koin', nama: 'Kumpul koin', ket: 'Buka pintu istana', buat: koin },
  { id: 'balap', nama: 'Balapan', ket: 'Ngebut satu putaran', buat: balap },
  { id: 'kejar', nama: 'Kejar-kejaran', ket: 'Bertahan 60 detik', buat: kejar },
];
export const buatContoh = (id) => (CONTOH.find((c) => c.id === id) || CONTOH[0]).buat();
