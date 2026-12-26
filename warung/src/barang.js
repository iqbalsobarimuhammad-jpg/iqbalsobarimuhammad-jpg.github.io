// Isi warung: makanan, alat masak, bangunan, dan pemandangan. Satuan: meja setinggi 1, lebar warung 4,4.
import { Cetakan, bulat, kotak, tabung, bola, gumpal, gelapkan } from './bentuk.js';
const P2 = Math.PI / 2, KAYU = '#b9763f', KAYU2 = '#8a5228', TOSKA = '#1b9a93', KREM = '#fff1d2', MERAH = '#e2452f', KUNING = '#f4b21a', EMAIL = '#f7f3e6';
const keliling = (n, f) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; f(Math.sin(a), Math.cos(a), i, a); } };
const C = () => new Cetakan();

export const BENDA = {
  // ---- es teh. Gelas bening dan air tehnya dipisah supaya airnya bisa naik. ----
  gelas: () => C().tambah(tabung(0.17, 0.13, 0.44, 16), '#dff3ff', 0, 0.22, 0),
  bibir: () => { const c = C().tambah(tabung(0.135, 0.13, 0.03, 16), '#bfe3f2', 0, 0.015, 0); keliling(16, (s, k, i, a) => c.tambah(kotak(0.07, 0.022, 0.02), '#ffffff', s * 0.17, 0.44, k * 0.17, { ry: a })); return c; },
  air: () => C().tambah(tabung(0.155, 0.12, 1, 16), '#b4541a', 0, 0.5, 0), // tinggi 1, diskala
  esbatu: () => { const c = C(); for (const [x, y, z, r] of [[-0.05, 0.38, 0.05, 0.4], [0.06, 0.4, 0.02, 1], [0, 0.39, -0.07, 0.2]]) c.tambah(bulat(0.11, 0.11, 0.11, 0.025), '#eefaff', x, y, z, { ry: r, rz: r }); return c.tambah(tabung(0.018, 0.018, 0.5, 6), MERAH, 0.07, 0.42, -0.02, { rz: -0.25 }); },
  teko: () => { // teko blirik
    const H = '#23875a', c = C().tambah(tabung(0.2, 0.3, 0.36, 18), H, 0, 0.18, 0).tambah(bola(0.2, 16, 8), H, 0, 0.34, 0).tambah(tabung(0.21, 0.21, 0.03, 18), '#143c2b', 0, 0.38, 0).tambah(bola(0.05), '#143c2b', 0, 0.56, 0);
    c.tambah(tabung(0.045, 0.075, 0.36, 10), H, 0.33, 0.3, 0, { rz: -0.8 }).tambah(tabung(0.05, 0.05, 0.03, 10), '#143c2b', 0.455, 0.42, 0, { rz: -0.8 });
    for (const [x, y, l, r] of [[-0.3, 0.42, 0.24, 1.2], [-0.4, 0.28, 0.24, 0.1], [-0.33, 0.13, 0.2, -1]]) c.tambah(bulat(0.055, l, 0.07, 0.02), '#143c2b', x, y, 0, { rz: r });
    for (let i = 0; i < 26; i++) { const a = i * 2.4, y = 0.05 + (i * 0.37 % 1) * 0.27, r = 0.302 - y * 0.27; c.tambah(kotak(0.03, 0.022, 0.012), '#d9f2df', Math.sin(a) * r, y, Math.cos(a) * r, { ry: a }); } return c;
  },
  rakgelas: () => { const c = C().tambah(bulat(0.62, 0.05, 0.62, 0.02), KAYU2, 0, 0.025, 0); return c; },
  emberes: () => { const c = C().tambah(tabung(0.29, 0.22, 0.3, 18), '#2f8fd6', 0, 0.15, 0).tambah(tabung(0.31, 0.31, 0.04, 18), '#1f6fb0', 0, 0.3, 0).tambah(tabung(0.26, 0.26, 0.02, 18), '#cdebf8', 0, 0.315, 0); for (const [x, z, r] of [[-0.12, 0.05, 0.3], [0.05, 0.12, 0.9], [0.12, -0.05, 0.1], [-0.03, -0.12, 0.6], [0, 0, 1.2]]) c.tambah(bulat(0.14, 0.14, 0.14, 0.03), '#eefaff', x, 0.36, z, { ry: r, rx: r * 0.5 }); return c; },
  // ---- pisang goreng ----
  kompor: () => { const c = C().tambah(bulat(1.1, 0.12, 0.86, 0.04), '#4d5566', 0, 0.06, 0).tambah(tabung(0.05, 0.05, 0.04, 10), MERAH, 0.4, 0.07, 0.44, { rx: P2 }); keliling(4, (s, k) => c.tambah(bulat(0.07, 0.1, 0.07, 0.02), '#2a2f3b', s * 0.26, 0.16, k * 0.26)); return c; },
  api: () => { const c = C(); keliling(9, (s, k, i) => c.tambah(tabung(0, 0.045, 0.13, 6), i % 3 ? '#48a8ff' : '#9fdcff', s * 0.2, 0.17, k * 0.2)); return c; },
  wajan: () => { const c = C().tambah(tabung(0.54, 0.3, 0.2, 26), '#343a47', 0, 0.3, 0).tambah(tabung(0.475, 0.475, 0.02, 26), '#e8a72c', 0, 0.395, 0); keliling(26, (s, k, i, a) => c.tambah(kotak(0.14, 0.05, 0.05), '#474f60', s * 0.525, 0.41, k * 0.525, { ry: a })); for (const s of [-1, 1]) c.tambah(bulat(0.14, 0.05, 0.24, 0.02), KAYU2, s * 0.62, 0.41, 0); return c; },
  pisang: () => { const c = C(); for (const [x, y, z, w, r] of [[0, 0.06, 0, 0.34, 0], [0.04, 0.07, 0.04, 0.24, 0.5], [-0.05, 0.075, -0.03, 0.22, -0.5]]) c.tambah(bulat(w, 0.13, 0.17, 0.055), '#ffffff', x, y, z, { ry: r }); for (const [x, z] of [[-0.13, 0.06], [0.1, -0.07], [0.02, 0.09], [0.15, 0.03]]) c.tambah(gumpal(0.035), '#ffffff', x, 0.11, z); return c; },
  baskom: () => { const c = C().tambah(tabung(0.42, 0.28, 0.24, 22), EMAIL, 0, 0.12, 0).tambah(tabung(0.435, 0.435, 0.03, 22), '#2b5fb0', 0, 0.24, 0).tambah(tabung(0.38, 0.38, 0.02, 22), '#fff0b8', 0, 0.25, 0); for (const [x, z, r] of [[-0.14, 0.06, 0.3], [0.12, 0.12, -0.4], [0.05, -0.15, 0.1]]) c.tambah(bulat(0.34, 0.13, 0.15, 0.06), '#ffe07a', x, 0.29, z, { ry: r }).tambah(bulat(0.05, 0.05, 0.06, 0.015), '#8a6a2a', x + Math.cos(r) * 0.17, 0.3, z - Math.sin(r) * 0.17); return c; },
  // ---- nasi bungkus ----
  bakul: () => { const c = C(); for (let i = 0; i < 4; i++) c.tambah(tabung(0.3 + i * 0.03, 0.27 + i * 0.03, 0.085, 20), i % 2 ? '#d9a55c' : '#c48a43', 0, 0.045 + i * 0.085, 0); return c.tambah(bola(0.35, 18, 9), '#ffffff', 0, 0.24, 0).tambah(bulat(0.09, 0.42, 0.04, 0.015), KAYU, 0.2, 0.6, 0, { rz: -0.6 }); },
  kertas: () => C().tambah(bulat(0.62, 0.015, 0.62, 0.007), '#d9a86a', 0, 0.01, 0, { ry: 0.12 }).tambah(bulat(0.5, 0.012, 0.5, 0.005), '#3f9a4b', 0, 0.022, 0, { ry: 0.12 }),
  nasi: () => C().tambah(bulat(0.36, 0.17, 0.34, 0.08), '#ffffff', 0, 0.1, 0),
  laukTelur: () => C().tambah(tabung(0.17, 0.19, 0.03, 14), '#fffaf0', 0, 0, 0).tambah(bola(0.075, 12, 8), '#ffb21c', 0.02, 0.02, 0.01),
  laukTempe: () => { const c = C(); for (const [x, z, r] of [[-0.06, 0.03, 0.2], [0.07, -0.02, -0.3]]) { c.tambah(bulat(0.2, 0.05, 0.15, 0.015), '#a4622a', x, r > 0 ? 0 : 0.04, z, { ry: r }); for (const q of [-0.05, 0, 0.05]) c.tambah(kotak(0.03, 0.012, 0.03), '#e9c48a', x + q, (r > 0 ? 0 : 0.04) + 0.026, z + q * 0.6, { ry: r }); } return c; },
  piringTelur: () => C().tambah(tabung(0.31, 0.2, 0.07, 20), EMAIL, 0, 0.035, 0).tambah(tabung(0.32, 0.32, 0.015, 20), '#2b5fb0', 0, 0.07, 0),
  bungkusan: () => C().tambah(tabung(0.07, 0.29, 0.3, 4), '#c98f4f', 0, 0.15, 0, { ry: Math.PI / 4 }).tambah(bulat(0.2, 0.09, 0.07, 0.02), '#d9a86a', 0, 0.32, 0).tambah(tabung(0.155, 0.165, 0.025, 4), MERAH, 0, 0.21, 0, { ry: Math.PI / 4 }),
  nampan: () => { const c = C().tambah(bulat(2.5, 0.06, 0.78, 0.03), '#2b7fc0', 0, 0.03, 0).tambah(bulat(2.36, 0.03, 0.66, 0.01), '#e9f5fb', 0, 0.06, 0); for (const s of [-1, 1]) c.tambah(bulat(0.08, 0.05, 0.3, 0.02), '#1f5f94', s * 1.27, 0.08, 0); return c; },
  kresek: () => C().tambah(bulat(0.3, 0.32, 0.18, 0.06), '#e2452f', 0, -0.2, 0).tambah(bulat(0.03, 0.14, 0.12, 0.01), '#c4341f', -0.09, 0, 0).tambah(bulat(0.03, 0.14, 0.12, 0.01), '#c4341f', 0.09, 0, 0),
  hati: () => { const c = C(); for (const s of [-1, 1]) c.tambah(bola(0.08, 10, 8), '#ff4f6d', s * 0.055, 0.05, 0); return c.tambah(kotak(0.135, 0.135, 0.12), '#ff4f6d', 0, -0.01, 0, { rz: Math.PI / 4 }); },
};

export function meja() {
  const c = C().tambah(bulat(4.6, 0.12, 3.1, 0.03), KAYU, 0, 0.94, 1.55);
  for (let i = 1; i < 6; i++) c.tambah(kotak(4.58, 0.004, 0.025), gelapkan(KAYU, 0.78), 0, 1.001, i * 0.52); // sambungan papan
  c.tambah(bulat(4.5, 0.86, 0.1, 0.02), TOSKA, 0, 0.45, 0.1);
  for (let i = -4; i <= 4; i++) c.tambah(kotak(0.04, 0.8, 0.02), gelapkan(TOSKA, 0.78), i * 0.5, 0.45, 0.045);
  return c.tambah(bulat(4.62, 0.1, 0.06, 0.02), KREM, 0, 0.9, 0.01).tambah(bulat(4.3, 0.8, 0.1, 0.02), KAYU2, 0, 0.42, 3);
}
export function bangunan() { // tiang, atap terpal, dan rak gantung
  const c = C(); for (const s of [-1, 1]) c.tambah(bulat(0.14, 3.7, 0.14, 0.03), TOSKA, s * 2.3, 1.85, -0.02);
  for (let i = 0; i < 12; i++) { const w = i % 2 ? KREM : MERAH, x = -2.53 + i * 0.46; c.tambah(kotak(0.46, 0.05, 1.3), w, x, 3.5, -0.62, { rx: -0.34 }).tambah(bulat(0.44, 0.26, 0.05, 0.02, 0.1), w, x, 3.2, -1.24); }
  c.tambah(bulat(4.7, 0.08, 0.1, 0.02), KAYU2, 0, 3.32, 0.1);
  const S = ['#7a3f22', '#d8342a', '#23875a', '#f4b21a', '#6b3fa0']; // saset kopi dan jajanan bergantungan
  for (let i = 0; i < 9; i++) if (Math.abs(i - 4) > 1) for (let k = 0; k < 3; k++) c.tambah(bulat(0.2, 0.2, 0.04, 0.012), S[(i * 2 + (i > 4 ? 1 : 0)) % 5], -1.92 + i * 0.48, 3.14 - k * 0.22, 0.12, { rz: (i % 3 - 1) * 0.05 }).tambah(kotak(0.12, 0.05, 0.05), '#ffffff', -1.92 + i * 0.48, 3.14 - k * 0.22, 0.12);
  return c;
}
export function atap() { const c = C().tambah(kotak(5.1, 0.08, 4), '#c8553f', 0, 3.74, 1.9); for (const s of [-1, 1]) c.tambah(bulat(0.14, 3.7, 0.14, 0.03), TOSKA, s * 2.3, 1.85, 3.5); return c; } // hanya dari luar, karena menutupi pandangan dari dalam
export function lantai() { const c = C(); for (let i = -9; i < 9; i++) for (let k = 0; k < 9; k++) c.tambah(kotak(0.97, 0.04, 0.97), (i + k) & 1 ? '#d98a5f' : '#e39a70', i + 0.5, 0.02, k + 0.6); return c.tambah(kotak(18, 0.03, 9), '#b86f4a', 0, 0.01, 4.6); }
export function toples() { // dua toples kerupuk di ujung meja
  const c = C(); for (const s of [-1, 1]) { c.tambah(tabung(0.2, 0.2, 0.4, 16), s < 0 ? '#ffe3b0' : '#ffd0c0', s * 1.95, 1.2, 0.4).tambah(tabung(0.21, 0.21, 0.07, 16), MERAH, s * 1.95, 1.43, 0.4).tambah(bola(0.045), KUNING, s * 1.95, 1.49, 0.4); for (let i = 0; i < 12; i++) c.tambah(tabung(0.07, 0.07, 0.02, 9), i % 2 ? '#fff6e0' : '#ff9a7a', s * 1.95 + Math.sin(i * 2.1) * 0.15, 1.05 + (i * 0.37 % 1) * 0.3, 0.4 + Math.cos(i * 2.1) * 0.15, { rx: P2, ry: i * 2.1 }); } return c;
}
export function dinding() { const c = C().tambah(kotak(4.5, 2.7, 0.08), '#f2c879', 0, 2.3, 3.6); for (let i = -4; i <= 4; i++) c.tambah(kotak(0.03, 2.7, 0.02), '#d9a64f', i * 0.5, 2.3, 3.55); for (const y of [1.7, 2.45]) { c.tambah(bulat(3.8, 0.07, 0.36, 0.02), KAYU2, 0, y, 3.4); for (let i = 0; i < 9; i++) c.tambah(tabung(0.1, 0.1, 0.32, 10), [MERAH, KUNING, '#23875a', '#2f8fd6', KREM][(i * 3 + (y > 2 ? 1 : 0)) % 5], -1.6 + i * 0.4, y + 0.19, 3.38).tambah(tabung(0.06, 0.1, 0.09, 10), '#6b3a20', -1.6 + i * 0.4, y + 0.39, 3.38); } return c; }

function rumah(c, x, z, w, t, cat, atap, arah) {
  c.tambah(bulat(w, t, 2.4, 0.04), cat, x, t / 2, z); const q = z + arah * 1.2; // arah: sisi yang ada pintunya
  for (let i = 0; i < 5; i++) c.tambah(kotak(w + 0.5, 0.3, 2.9 - i * 0.56), i % 2 ? atap : gelapkan(atap, 0.88), x, t + 0.13 + i * 0.26, z);
  c.tambah(bulat(0.7, 1.5, 0.08, 0.03), KAYU2, x, 0.75, q).tambah(bola(0.05), KUNING, x + 0.24, 0.75, q + arah * 0.06);
  for (const s of [-1, 1]) if (w > 3) c.tambah(bulat(0.8, 0.8, 0.08, 0.03), '#ffffff', x + s * w * 0.32, 1.3, q).tambah(kotak(0.64, 0.64, 0.05), '#8fd0ea', x + s * w * 0.32, 1.3, q + arah * 0.03).tambah(kotak(0.05, 0.64, 0.07), '#ffffff', x + s * w * 0.32, 1.3, q + arah * 0.03);
}
function pohon(c, x, z, s = 1, jenis = 0) {
  if (jenis) { c.tambah(tabung(0.1 * s, 0.16 * s, 2.6 * s, 8), '#9a7448', x, 1.3 * s, z, { rz: 0.06 }); keliling(8, (a, b, i, r) => c.tambah(bulat(0.3 * s, 0.05, 1.3 * s, 0.02), i % 2 ? '#3da34a' : '#2f8a3d', x - 0.08 + a * 0.6 * s, 2.55 * s, z + b * 0.6 * s, { ry: r, rx: 0.42 })); for (const q of [0, 2, 4]) c.tambah(bola(0.13 * s), '#7a9a35', x - 0.08 + Math.sin(q) * 0.17, 2.42 * s, z + Math.cos(q) * 0.17); return; }
  c.tambah(tabung(0.12 * s, 0.17 * s, 1.3 * s, 8), '#8a5a34', x, 0.65 * s, z); for (const [a, y, b, r, w] of [[0, 1.8, 0, 0.8, '#4fae4a'], [0.5, 1.5, 0.2, 0.52, '#3f9a40'], [-0.5, 1.55, -0.1, 0.55, '#5cbc52'], [0.1, 2.3, 0.1, 0.5, '#66c65a']]) c.tambah(gumpal(r * s), w, x + a * s, y * s, z + b * s);
}
// Dua sisi pemandangan: seberang jalan (terlihat dari dalam warung) dan belakang warung (terlihat dari jalan).
export function seberang() {
  const c = C(); rumah(c, -5.4, -11, 4.4, 2.3, '#ffd9a0', '#c4532f', 1); rumah(c, -0.1, -11.6, 4, 2.6, '#a8dcd2', '#a8432e', 1); rumah(c, 5.2, -11, 4.6, 2.2, '#ffc2b0', '#5b6f9a', 1); rumah(c, 11.5, -11.4, 4.6, 2.4, '#e9e3ff', '#c4532f', 1); rumah(c, -11.8, -11.4, 4.6, 2.4, '#d8efb4', '#8a4b2a', 1);
  pohon(c, -2.7, -9.4, 1); pohon(c, 2.5, -9.7, 1.5, 1); pohon(c, 8.4, -9.4, 1.1); pohon(c, -8.6, -9.4, 1.6, 1);
  for (let i = -8; i <= 8; i++) if (i % 4) c.tambah(bulat(0.09, 0.6, 0.06, 0.02), '#ffffff', i * 0.9 - 0.2, 0.3, -8.5).tambah(bulat(0.92, 0.07, 0.05, 0.02), '#ffffff', i * 0.9 - 0.2, 0.4, -8.5);
  for (const x of [-7, 7]) c.tambah(tabung(0.07, 0.09, 5, 8), '#8d95a5', x, 2.5, -8.2).tambah(bulat(1.2, 0.08, 0.08, 0.02), '#8d95a5', x, 4.6, -8.2);
  return c.tambah(kotak(14, 0.02, 0.02), '#3a3f4b', 0, 4.66, -8.2);
}
export function belakang() { const c = C(); rumah(c, -5.6, 7, 4.6, 2.4, '#ffd9a0', '#c4532f', -1); rumah(c, 5.8, 7.4, 4.6, 2.5, '#a8dcd2', '#a8432e', -1); pohon(c, -3.1, 4.4, 1.35); pohon(c, 3.2, 4.8, 1.75, 1); pohon(c, 0.2, 8, 1.9); pohon(c, -9, 5, 1.6, 1); pohon(c, 9.2, 5.4, 1.4); return c; }
export function jalan() {
  const c = C().tambah(kotak(80, 0.1, 5.2), '#6b7284', 0, -0.04, -5.2).tambah(kotak(80, 0.14, 0.3), '#d9d3c4', 0, 0, -2.5).tambah(kotak(80, 0.14, 0.3), '#d9d3c4', 0, 0, -7.9);
  for (let i = -8; i <= 8; i++) c.tambah(kotak(1.1, 0.02, 0.14), '#f3ead2', i * 2.4, 0.02, -5.2); c.tambah(kotak(80, 0.06, 2.6), '#e0c391', 0, 0, -1.2);
  for (const [x, w] of [[-2.9, '#e2452f'], [2.9, '#2f8fd6']]) { c.tambah(tabung(0.24, 0.3, 0.42, 14), w, x, 0.21, -0.5).tambah(gumpal(0.36), '#4fae4a', x, 0.68, -0.5).tambah(gumpal(0.24), '#66c65a', x + 0.12, 0.92, -0.45); }
  for (const x of [-1.6, 1.6]) { c.tambah(bulat(1, 0.08, 0.34, 0.03), x < 0 ? '#2f8fd6' : '#f4b21a', x, 0.52, -1.75); for (const s of [-1, 1]) c.tambah(bulat(0.08, 0.48, 0.28, 0.02), KAYU2, x + s * 0.38, 0.25, -1.75); }
  return c;
}
