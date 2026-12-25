// Map awal yang bisa dipilih saat bikin map baru.
import { Dunia, UK, buatSel as S, bangunan } from './dunia.js';

const KOIN = 43, CEK = 42, FINISH = 41, MULAI = 40, LAVA = 44, TRAMPOLIN = 45, PINTU = 46, MUSUH = 47;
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

export const CONTOH = [
  { id: 'padang', nama: 'Padang rumput', ket: 'Luas dan datar, siap dibangun', buat: padang },
  { id: 'pulau', nama: 'Pulau', ket: 'Ada pantai, gunung, dan rumah', buat: pulau },
  { id: 'parkour', nama: 'Parkour lava', ket: 'Contoh jadi, boleh diubah', buat: parkour },
];
export const buatContoh = (id) => (CONTOH.find((c) => c.id === id) || CONTOH[0]).buat();
