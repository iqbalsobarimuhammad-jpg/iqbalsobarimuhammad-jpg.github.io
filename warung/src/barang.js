// Isi warung: makanan, alat masak, bangunan, dan pemandangan. Satuan: meja setinggi 1, lebar warung 4,4.
import { Cetakan, bulat, kotak, tabung, bola, gumpal, gelapkan } from './bentuk.js';
const P2 = Math.PI / 2, KAYU = '#b9763f', KAYU2 = '#8a5228', TOSKA = '#1b9a93', KREM = '#fff1d2', MERAH = '#e2452f', KUNING = '#f4b21a', EMAIL = '#f7f3e6';
const keliling = (n, f) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; f(Math.sin(a), Math.cos(a), i, a); } };
const C = () => new Cetakan();

// Bagian yang dipakai di dua tempat: gulungan mi dan tiga tusuk sate.
function mi(c, r, y, n) { for (let i = 0; i < n; i++) { const a = i * 2.4, q = r * Math.sqrt((i + 0.5) / n) * 0.75; c.tambah(bulat(0.2, 0.035, 0.035, 0.012), i % 3 ? '#ffe08a' : '#f7c95c', Math.sin(a) * q, y + (i % 3) * 0.014, Math.cos(a) * q, { ry: a * 1.7 }); } return c; }
function sate(c, w, x = 0, y = 0) { for (const s of [-1, 0, 1]) { c.tambah(tabung(0.012, 0.012, 0.56, 6), '#e3c08a', x + s * 0.11, y + 0.05, 0.05, { rx: P2 }); for (let i = 0; i < 4; i++) c.tambah(bulat(0.095, 0.075, 0.09, 0.03), w, x + s * 0.11, y + 0.055, -0.19 + i * 0.095, { rz: (i % 2 - 0.5) * 0.3 }); } return c; }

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
  // ---- mi rebus ----
  panci: () => { const c = C().tambah(tabung(0.36, 0.34, 0.3, 22), '#c3ccd8', 0, 0.35, 0).tambah(tabung(0.385, 0.385, 0.03, 22), '#e6ebf2', 0, 0.5, 0).tambah(tabung(0.335, 0.335, 0.02, 22), '#f3c96a', 0, 0.512, 0); for (const s of [-1, 1]) c.tambah(bulat(0.14, 0.05, 0.2, 0.02), '#2a2f3b', s * 0.43, 0.42, 0); return c; },
  mipanci: () => mi(C(), 0.27, 0.53, 16),
  pakmi: () => { const c = C().tambah(bulat(0.62, 0.05, 0.6, 0.02), KAYU2, 0, 0.025, 0); for (const [x, z, y, r, w] of [[-0.13, 0.02, 0.11, 0.1, MERAH], [0.15, 0.05, 0.11, -0.15, KUNING], [0.01, 0.02, 0.23, 0.35, MERAH]]) c.tambah(bulat(0.3, 0.12, 0.38, 0.04), w, x, y, z, { ry: r }).tambah(bulat(0.2, 0.02, 0.2, 0.008), KREM, x, y + 0.062, z, { ry: r }); return c; },
  mangkukMi: () => mi(C().tambah(tabung(0.27, 0.15, 0.2, 20), EMAIL, 0, 0.1, 0).tambah(tabung(0.274, 0.255, 0.05, 20), MERAH, 0, 0.165, 0).tambah(tabung(0.245, 0.245, 0.02, 20), '#f0b95a', 0, 0.195, 0), 0.19, 0.21, 13),
  telurRebus: () => { const c = C(); for (const [x, z, r] of [[-0.07, 0.04, 0.4], [0.09, -0.03, -0.5]]) c.tambah(tabung(0.085, 0.07, 0.05, 14), '#ffffff', x, 0.255, z, { rx: 0.25, ry: r }).tambah(tabung(0.048, 0.048, 0.02, 12), '#ff9d1c', x, 0.28, z + 0.006, { rx: 0.25, ry: r }); for (let i = 0; i < 7; i++) c.tambah(kotak(0.035, 0.02, 0.035), '#3f9a4b', Math.sin(i * 2.4) * 0.15, 0.25, Math.cos(i * 2.4) * 0.15, { ry: i }); return c; },
  mangkuktelur: () => { const c = C().tambah(tabung(0.31, 0.2, 0.14, 20), EMAIL, 0, 0.07, 0).tambah(tabung(0.32, 0.32, 0.02, 20), '#2b5fb0', 0, 0.14, 0); for (const [x, z, y] of [[-0.13, 0.08, 0.18], [0.13, 0.1, 0.18], [0, -0.13, 0.18], [0.01, 0.03, 0.27]]) { const g = bola(0.115, 14, 10); g.scale(1, 1.2, 1); c.tambah(g, '#f2c79a', x, y, z, { rx: 1.1, ry: x * 6 }); } return c; },
  // ---- sate ----
  panggangan: () => { const c = C().tambah(bulat(1.1, 0.2, 0.66, 0.04), '#3b404d', 0, 0.2, 0).tambah(bulat(0.98, 0.03, 0.54, 0.01), '#5a2a1c', 0, 0.3, 0); for (let i = 0; i < 22; i++) c.tambah(gumpal(0.05), ['#2b2528', '#e2541f', '#ff8a2a'][i * 7 % 3], -0.44 + (i * 0.37 % 1) * 0.88, 0.31, -0.2 + (i * 0.61 % 1) * 0.4); for (const x of [-0.46, 0.46]) for (const z of [-0.24, 0.24]) c.tambah(kotak(0.06, 0.2, 0.06), '#2a2f3b', x, 0.1, z); for (const z of [-0.29, 0.29]) c.tambah(kotak(1.12, 0.04, 0.05), '#8d95a5', 0, 0.36, z); return c; },
  sate: () => sate(C(), '#ffffff'),
  satejadi: () => C().tambah(bulat(0.46, 0.02, 0.5, 0.008), '#3f9a4b', 0, 0.02, 0).tambah(bulat(0.34, 0.035, 0.24, 0.015), '#8a4a1c', 0, 0.085, -0.05).tambah(kotak(0.05, 0.02, 0.05), MERAH, 0.09, 0.115, -0.02).tambah(kotak(0.05, 0.02, 0.05), '#66c65a', -0.08, 0.115, -0.08),
  piringsate: () => { const c = C().tambah(bulat(0.92, 0.05, 0.6, 0.02), EMAIL, 0, 0.03, 0).tambah(bulat(0.8, 0.02, 0.5, 0.008), '#3f9a4b', 0, 0.06, 0); for (const x of [-0.24, 0.24]) sate(c, '#f0a08c', x, 0.05); return c; },
  // ---- es campur ----
  mangkukEs: () => C().tambah(tabung(0.24, 0.11, 0.2, 20), '#bfe3f2', 0, 0.13, 0).tambah(tabung(0.13, 0.15, 0.03, 16), '#8fc6de', 0, 0.015, 0).tambah(tabung(0.25, 0.25, 0.02, 20), '#ffffff', 0, 0.23, 0).tambah(bola(0.21, 14, 8), '#f6fcff', 0, 0.23, 0),
  buahan: () => { const c = C(); keliling(8, (s, k, i, a) => c.tambah(bulat(0.09, 0.08, 0.09, 0.02), ['#ff5a6e', '#ffc02e', '#66c65a', '#ffffff'][i % 4], s * 0.175, 0.31, k * 0.175, { ry: a })); return c.tambah(bola(0.055), '#c9341f', 0, 0.47, 0); },
  sirupan: () => { const g = bola(0.16, 14, 8); g.scale(1, 0.8, 1); const c = C().tambah(g, '#ff5c8a', 0, 0.325, 0); for (const a of [0.4, 2.5, 4.4]) c.tambah(bulat(0.07, 0.16, 0.05, 0.02), '#ff5c8a', Math.sin(a) * 0.19, 0.27, Math.cos(a) * 0.19, { ry: a, rx: 0.4 }); return c; },
  esserut: () => { const c = C().tambah(bulat(0.62, 0.08, 0.6, 0.03), '#1f6fb0', 0, 0.04, 0).tambah(bola(0.27, 16, 8), '#f3fbff', 0, 0.1, 0); for (let i = 0; i < 12; i++) c.tambah(gumpal(0.05), i % 2 ? '#ffffff' : '#d8f0fb', Math.sin(i * 2.4) * 0.26, 0.11, Math.cos(i * 2.4) * 0.26); return c.tambah(bulat(0.13, 0.05, 0.16, 0.02), '#c3ccd8', 0.12, 0.36, 0.06, { rz: 0.5 }).tambah(tabung(0.022, 0.022, 0.3, 8), KAYU, 0.26, 0.45, 0.06, { rz: -0.9 }); },
  baskombuah: () => { const c = C().tambah(tabung(0.32, 0.22, 0.18, 20), EMAIL, 0, 0.09, 0).tambah(tabung(0.33, 0.33, 0.025, 20), '#23875a', 0, 0.18, 0); for (let i = 0; i < 16; i++) { const r = 0.05 + (i * 0.37 % 1) * 0.2; c.tambah(bulat(0.12, 0.12, 0.12, 0.03), ['#ff5a6e', '#ffc02e', '#66c65a', '#fff4e0'][i % 4], Math.sin(i * 2.4) * r, 0.24 - r * 0.2, Math.cos(i * 2.4) * r, { ry: i, rz: i * 0.4 }); } return c; },
  botolsirup: () => C().tambah(tabung(0.17, 0.18, 0.42, 16), '#ff3f74', 0, 0.21, 0).tambah(tabung(0.06, 0.17, 0.14, 16), '#ff3f74', 0, 0.49, 0).tambah(tabung(0.065, 0.065, 0.1, 12), '#ffffff', 0, 0.6, 0).tambah(tabung(0.183, 0.186, 0.17, 16), KREM, 0, 0.23, 0).tambah(bola(0.05), '#ff3f74', 0, 0.23, 0.17),
  // ---- hiasan dari toko ----
  lampu: () => { const c = C(); for (let i = 0; i < 6; i++) { const x = -0.625 + i * 0.25, y = -0.07 * Math.sin((i + 0.5) / 6 * Math.PI); c.tambah(kotak(0.26, 0.018, 0.018), '#2a2f3b', x, y, 0).tambah(tabung(0.03, 0.035, 0.06, 8), '#2a2f3b', x, y - 0.04, 0).tambah(bola(0.065, 10, 8), ['#ffd84a', '#ff6f91', '#7de0ff', '#a6f07a'][i % 4], x, y - 0.12, 0); } return c; },
  umbul: () => { const c = C(); for (let i = 0; i < 5; i++) { const x = -0.6 + i * 0.3; c.tambah(kotak(0.31, 0.02, 0.02), KREM, x, 0, 0); for (let k = 0; k < 4; k++) c.tambah(kotak(0.24 - k * 0.062, 0.062, 0.015), [MERAH, KUNING, TOSKA, '#6b3fa0', '#2f8fd6'][i], x, -0.035 - k * 0.06, 0); } return c; },
  kipas: () => { const c = C().tambah(tabung(0.14, 0.12, 0.13, 16), KREM, 0, 0, 0).tambah(bola(0.09), KUNING, 0, -0.07, 0); keliling(4, (s, k, i, a) => c.tambah(bulat(0.2, 0.025, 0.46, 0.01, 0.01), KAYU, s * 0.33, 0, k * 0.33, { ry: a })); return c; },
  sangkar: () => { const c = C().tambah(tabung(0.25, 0.25, 0.04, 16), KAYU2, 0, 0, 0).tambah(tabung(0.02, 0.26, 0.16, 16), KAYU2, 0, 0.52, 0).tambah(tabung(0.012, 0.012, 0.5, 6), '#2a2f3b', 0, 0.84, 0); keliling(12, (s, k) => c.tambah(kotak(0.014, 0.46, 0.014), KUNING, s * 0.235, 0.23, k * 0.235)); return c.tambah(kotak(0.4, 0.02, 0.02), KAYU, 0, 0.13, 0).tambah(bola(0.095, 12, 9), '#ffd21c', 0, 0.23, 0).tambah(bola(0.07, 12, 9), '#ffd21c', 0.03, 0.35, 0.02).tambah(kotak(0.05, 0.025, 0.04), '#f08a1c', 0.1, 0.345, 0.03).tambah(bulat(0.14, 0.05, 0.05, 0.02), '#e8b400', -0.12, 0.2, 0, { rz: 0.5 }).tambah(kotak(0.018, 0.022, 0.018), '#231a2b', 0.07, 0.375, 0.07); },
  kucing: () => { const O = '#f0913a', c = C().tambah(bulat(0.3, 0.32, 0.3, 0.11), O, 0, 0.17, 0).tambah(bulat(0.18, 0.22, 0.06, 0.03), '#fff3e2', 0, 0.16, 0.14).tambah(bulat(0.32, 0.25, 0.26, 0.09), O, 0, 0.42, 0.04).tambah(bulat(0.16, 0.09, 0.05, 0.02), '#fff3e2', 0, 0.365, 0.165).tambah(kotak(0.035, 0.025, 0.02), '#ff7f8f', 0, 0.395, 0.195); for (const s of [-1, 1]) c.tambah(tabung(0, 0.065, 0.12, 4), O, s * 0.1, 0.58, 0.03).tambah(bulat(0.04, 0.06, 0.02, 0.008), '#231a2b', s * 0.075, 0.44, 0.17).tambah(bulat(0.09, 0.07, 0.12, 0.03), '#fff3e2', s * 0.08, 0.035, 0.16).tambah(kotak(0.06, 0.02, 0.2), '#c4661c', s * 0.13, 0.5, 0.03); return c.tambah(bulat(0.09, 0.09, 0.34, 0.04), O, 0.2, 0.06, 0.02, { ry: 0.4 }).tambah(bulat(0.09, 0.09, 0.12, 0.04), '#fff3e2', 0.26, 0.06, 0.2).tambah(kotak(0.2, 0.02, 0.08), '#c4661c', 0, 0.55, 0.03); },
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
