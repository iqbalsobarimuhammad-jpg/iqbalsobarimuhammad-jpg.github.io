// Denah pesawat: ukuran ruangan, tabrakan, dan benda yang bisa dipakai. Tanpa gambar.
import { LEBAR, DALAM, BARIS_LUAR, BIJIH } from './data.js';
export const PETAK = 1.2;
export const KEBUN = { x0: -8.4, x1: 8.4, z0: -6.4, z1: 6.6 }, KAMAR = { x0: -17.2, x1: -8.8, z0: -6.4, z1: 1.8 }, DAPUR = { x0: 8.8, x1: 17.2, z0: -6.4, z1: 1.8 }, BENGKEL = { x0: -17.2, x1: -8.8, z0: 2.6, z1: 7.6 }, OKSIGEN = { x0: 8.8, x1: 17.2, z0: 2.6, z1: 7.6 }, BEKU = { x0: 17.6, x1: 26, z0: -6.4, z1: 1.8 }, KANDANG = { x0: -8.4, x1: -0.4, z0: 7.4, z1: 12.4 }, KOLAM = { x0: 0.4, x1: 8.4, z0: 7.4, z1: 12.4 }, ANJUNGAN = { x0: 26.4, x1: 34.8, z0: -6.4, z1: 1.8 };
export const LADANG = { x0: -LEBAR * PETAK / 2, z0: -3.1, x1: LEBAR * PETAK / 2, z1: -3.1 + DALAM * PETAK };
export const PINTU = { z0: -5, z1: -3.2 }, PINTU_DEPAN = { z0: 3.4, z1: 5.2 }; // pintu bengkel dan ruang oksigen
const LEWAT = [{ x0: -9.6, x1: -7.6, ...PINTU }, { x0: 7.6, x1: 9.6, ...PINTU }, { x0: -9.6, x1: -7.6, ...PINTU_DEPAN }, { x0: 7.6, x1: 9.6, ...PINTU_DEPAN }, { x0: 16.4, x1: 18.4, ...PINTU }, { x0: 25.2, x1: 27.2, ...PINTU }];
export const GERBANG = { kandang: { x0: -5.1, x1: -3.3, z0: 5.9, z1: 8.1 }, kolam: { x0: 3.3, x1: 5.1, z0: 5.9, z1: 8.1 } }; // pintu ke ruangan di depan kebun
// Di luar kapal: tanahnya TANAH lebih rendah dari lantai, disambung tanjakan dari ruang oksigen
export const TANAH = -1.56, TANJAKAN = { x0: 11.8, x1: 14.4, z0: 6.4, z1: 11.8 }, LUAR = [{ x0: 9.4, x1: 36, z0: 10.8, z1: 29.5 }, { x0: -12, x1: 36, z0: 13.6, z1: 29.5 }], LADANG_LUAR = { x0: -4, z0: 15.2, x1: -4 + LEBAR * PETAK, z1: 15.2 + BARIS_LUAR * PETAK };
export const TERAS = { x: 21.5, z: 14 }, SUMBER = { x: -7.6, z: 17 }, BUKIT = { x: 30, z: 15 }, WAHANA = { x: -8, z: 25 }, PETAK_DALAM = LEBAR * DALAM;
export const diLuar = (x, z) => z > 7.6 && (z > 12.45 || x > 8.7);
export const tinggi = (x, z) => (!diLuar(x, z) ? 0 : x < 14.7 && x > 11.5 && z < 11 ? TANAH * Math.min(1, Math.max(0, (z - 7.7) / 3.2)) : TANAH);
let AREA = [KEBUN, KAMAR, LEWAT[0]], buka = {}, bijih = [];
export const aturBijih = (ada) => { bijih = BIJIH.filter((_, i) => ada[i]); };
export function aturDenah(ruang, luar = false) { buka = { ...ruang, luar }; if (!luar) buka.teras = false; AREA = [KEBUN, KAMAR, LEWAT[0], ...(buka.dapur ? [DAPUR, LEWAT[1]] : []), ...(buka.bengkel ? [BENGKEL, LEWAT[2]] : []), ...(buka.oksigen ? [OKSIGEN, LEWAT[3]] : []), ...(buka.beku ? [BEKU, LEWAT[4]] : []), ...(buka.anjungan ? [ANJUNGAN, LEWAT[5]] : []), ...(buka.kandang ? [KANDANG, GERBANG.kandang] : []), ...(buka.kolam ? [KOLAM, GERBANG.kolam] : []), ...(luar ? [TANJAKAN, ...LUAR] : [])]; }
// Kotak padat [x0, z0, x1, z1]
const PADAT = [
  [-6.3, -6.4, -4.7, -5.1], [-1.1, -6.4, 1.1, -5.35], [4.3, -6.4, 6.1, -5.2], // tangki, lab benih, bank pangan
  [-8.4, 5.3, -7, 6.6], [7, 5.3, 8.4, 6.6], [-3.6, -6.4, -2.2, -5.7], [2.2, -6.4, 3.6, -5.7], [7.2, -6.4, 8.4, -5.5], // pot
  [-16.9, -6.1, -14.9, -2.9], [-14.5, -6.4, -13.6, -5.35], [-13.2, -6.4, -10.6, -5.2], [-17.2, 0.3, -15.6, 1.8], [-9.9, 0.7, -8.8, 1.8],
  [9.2, -6.4, 10.4, -5.3], [10.6, -6.4, 16.2, -5.3], [12.1, -2.1, 14.1, -0.7], [15.9, 0.5, 17.2, 1.8], // dapur: kulkas, meja masak, meja makan, pot
  [-14.5, 2.6, -11.5, 3.7], [-16.8, 2.7, -15.2, 4.3], [-10.8, 2.6, -9.6, 3.4], [-17.2, 6.2, -15.6, 7.6], [-10.9, 6.6, -9.3, 7.6], [-17.2, 4.85, -16.3, 5.65], // bengkel: meja tempa, landasan drone, peti, tong, gerobak alat, dok robot
  [11.3, 2.6, 14.7, 3.7], [15.8, 2.6, 17.2, 6], [8.8, 6.6, 10.2, 7.6], [15.6, 6.6, 17.2, 7.6], // oksigen: mesin udara, tabung, dua bak pakis
  [19.3, -6.4, 20.7, -5.1], [21.3, -6.4, 22.7, -5.1], [23.3, -6.4, 24.7, -5.1], [25, -3, 26, -0.8], [19.6, 0.6, 24.4, 1.8], // beku: tiga kapsul, meja pantau, kapsul rebah
  [29.1, -6.4, 32.1, -5.2], [26.9, -6.4, 28.5, -5.5], [33.3, -3, 34.8, -0.6], [29.9, -2, 31.3, -0.7], [26.9, 0.3, 28.1, 1.5], // anjungan: kemudi, radio, reaktor, meja peta, kursi kapten
  [-8.4, 7.4, -6.5, 8.5], [-2.5, 7.4, -0.4, 8.2], [-8.4, 11.1, -7.1, 12.4], [-1.35, 10.65, -0.4, 12.4], [2.4, 8.9, 7, 11.5], [0.4, 7.4, 2, 8.2], [7.3, 11.4, 8.4, 12.4], // kandang: inkubator, sarang, pakan, jerami. kolam: kolam, bibit, pakan
  // kasur, bioreaktor alga, meja, peti, pot
  [21, 13.4, 22, 14.4], [-9.1, 16, -6.1, 18], [29.8, 14.7, 30.3, 15.2], [-9.4, 24, -6.6, 25.8], // luar: meja teras, mata air, pohon jeruk, wahana
];
export const BENDA = [
  { id: 'air', x: -5.5, z: -4.9, teks: 'Isi air' }, { id: 'lab', x: 0, z: -5.1, teks: 'Lab benih' }, { id: 'bank', x: 5.2, z: -4.9, teks: 'Setor hasil' },
  { id: 'robot', x: -16.6, z: 5.25, teks: 'Periksa', saat: (r) => r.bengkel && !r.robot }, { id: 'dapur', x: 8.3, z: -4.1, teks: 'Periksa', saat: (r) => !r.dapur }, { id: 'kompor', x: 12.6, z: -5, teks: 'Masak', saat: (r) => r.dapur }, { id: 'makan', x: 13.1, z: -1.4, teks: 'Makan', saat: (r) => r.dapur }, { id: 'beku', x: 17.1, z: -4.1, teks: 'Periksa', saat: (r) => r.dapur && !r.beku }, ...['sari', 'bima', 'laras'].map((o, i) => ({ id: 'kapsul_' + o, x: 20 + i * 2, z: -5, teks: 'Kapsul', saat: (r) => r.beku })), { id: 'bengkel', x: -8.3, z: 4.3, teks: 'Periksa', saat: (r) => !r.bengkel }, { id: 'tempa', x: -13, z: 3.45, teks: 'Meja tempa', saat: (r) => r.bengkel }, { id: 'drone', x: -16, z: 4, teks: 'Drone', saat: (r) => r.bengkel }, { id: 'oksigen', x: 8.3, z: 4.3, teks: 'Periksa', saat: (r) => !r.oksigen }, { id: 'mesin', x: 13, z: 3.45, teks: 'Mesin udara', saat: (r) => r.oksigen }, { id: 'kandang', x: -4.2, z: 7, teks: 'Periksa', saat: (r) => !r.kandang }, { id: 'kolam', x: 4.2, z: 7, teks: 'Periksa', saat: (r) => !r.kolam },
  { id: 'anjungan', x: 25.7, z: -4.1, teks: 'Periksa', saat: (r) => r.beku && !r.anjungan }, { id: 'kemudi', x: 30.6, z: -5, teks: 'Kemudi', saat: (r) => r.anjungan }, { id: 'radio', x: 27.7, z: -5.2, teks: 'Radio', saat: (r) => r.anjungan }, { id: 'reaktor', x: 33.2, z: -1.8, teks: 'Isi reaktor', saat: (r) => r.anjungan },
  { id: 'sumber', x: -7.6, z: 17, teks: 'Isi air', saat: (r) => r.luar, jauh: 2.4 }, { id: 'jeruk', x: 30, z: 15.1, teks: 'Pohon jeruk', saat: (r) => r.luar }, { id: 'wahana', x: -8, z: 25, teks: 'Periksa', saat: (r) => r.luar, jauh: 2.4 }, { id: 'teras', x: 21.5, z: 14, teks: 'Bangun', saat: (r) => r.luar && !r.teras, jauh: 3 }, { id: 'teras', x: 21.5, z: 13.9, teks: 'Duduk', saat: (r) => r.luar && r.teras },
  { id: 'eram', x: -7.4, z: 8.3, teks: 'Inkubator', saat: (r) => r.kandang }, { id: 'sarang', x: -1.5, z: 8, teks: 'Ambil telur', saat: (r) => r.kandang }, { id: 'pakan', x: -7.3, z: 11.6, teks: 'Isi pakan', saat: (r) => r.kandang },
  { id: 'bibit', x: 1.2, z: 8, teks: 'Bibit ikan', saat: (r) => r.kolam }, { id: 'pakan', x: 7.7, z: 11.5, teks: 'Isi pakan', saat: (r) => r.kolam }, ...[[3.6, 9.2], [5.8, 9.2], [2.7, 10.2], [6.7, 10.2], [3.6, 11.2], [5.8, 11.2]].map(([x, z]) => ({ id: 'pancing', x, z, teks: 'Pancing', saat: (r) => r.kolam })),
  { id: 'kasur', x: -14.7, z: -4.3, teks: 'Tidur' }, { id: 'alga', x: -14.05, z: -5, teks: 'Makan alga' }, { id: 'meja', x: -11.9, z: -5, teks: 'Catatan' },
];
export const bendaAktif = () => BENDA.filter((b) => !b.saat || b.saat(buka));
export const BANGUN = { x: -14.1, z: -3.6, arah: 0.6 };
const didalam = (L, x, z) => { const a = Math.floor((x - L.x0) / PETAK), b = Math.floor((z - L.z0) / PETAK); return a < 0 || b < 0 || a >= LEBAR || z >= L.z1 ? -1 : a + b * LEBAR; };
export const petakDi = (x, z) => { const i = didalam(LADANG, x, z); if (i >= 0 || !buka.luar) return i; const j = didalam(LADANG_LUAR, x, z); return j < 0 ? -1 : PETAK_DALAM + j; };
export const pusatPetak = (i) => { const luar = i >= PETAK_DALAM, L = luar ? LADANG_LUAR : LADANG, n = luar ? i - PETAK_DALAM : i; return { x: L.x0 + (n % LEBAR + 0.5) * PETAK, z: L.z0 + (Math.floor(n / LEBAR) + 0.5) * PETAK, y: luar ? TANAH : 0 }; };
// Tanah kosong di luar yang boleh ditebari benih: bukan kebun, tanjakan, atau dekat benda
export const tanahKosong = (x, z) => diLuar(x, z) && lega(x, z) && petakDi(x, z) < 0 && !(x > 11 && x < 15.2 && z < 13) && Math.hypot(x - BUKIT.x, z - BUKIT.z) > 1.8 && !(Math.abs(x - TERAS.x) < 3 && Math.abs(z - TERAS.z) < 2.3);

const R = 0.28;
export function lega(x, z, petak) {
  if (!AREA.some((a) => x >= a.x0 + (LEWAT.includes(a) ? 0 : R) && x <= a.x1 - (LEWAT.includes(a) ? 0 : R) && z >= a.z0 + R && z <= a.z1 - R)) return false;
  if (PADAT.some(([a, b, c, d]) => x > a - R && x < c + R && z > b - R && z < d + R)) return false;
  if (buka.luar && bijih.some(([a, b]) => Math.hypot(x - a, z - b) < 0.55 + R)) return false;
  if (petak) for (const dx of [-R, R]) for (const dz of [-R, R]) { const i = petakDi(x + dx, z + dz); if (i >= 0 && petak[i].isi === 'puing') { const p = pusatPetak(i); if (Math.abs(x - p.x) < 0.42 + R && Math.abs(z - p.z) < 0.42 + R) return false; } }
  return true;
}
// Geser per sumbu supaya pemain meluncur di sepanjang dinding
export function geser(o, dx, dz, petak) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.15)); dx /= n; dz /= n;
  for (let i = 0; i < n; i++) { if (lega(o.x + dx, o.z, petak)) o.x += dx; if (lega(o.x, o.z + dz, petak)) o.z += dz; }
}
