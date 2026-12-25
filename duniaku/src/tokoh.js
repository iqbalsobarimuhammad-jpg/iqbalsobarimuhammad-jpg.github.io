// Tampilan karakter pemain. Datanya cuma angka kecil, jadi gampang disimpan dan nanti dikirim ke HP lain.
import * as THREE from '../lib/three.min.js';
import { WARNA } from './blok.js';
import { Cetakan, bulat, kotak, tabung, bola } from './model.js';

const KULIT = ['#fbd7b5', '#f2b98a', '#d99a66', '#b87443', '#8a5230', '#5d3822'];
const RAMBUT = ['#3a2a22', '#15151c', '#7a4526', '#c98a3c', '#f3d27a', '#e2543c', '#2f74f2', '#ff7ac0', '#c9d0da'];
const KAIN = WARNA.slice(1);
export const BAGIAN = [
  { id: 'wajah', nama: 'Wajah', gaya: ['Senyum', 'Kacamata', 'Kedip', 'Keren'], warna: KULIT },
  { id: 'rambut', nama: 'Rambut', gaya: ['Pendek', 'Panjang', 'Jabrik', 'Kuncir', 'Kerudung', 'Botak'], warna: RAMBUT, warnaLain: { 4: KAIN } },
  { id: 'topi', nama: 'Topi', gaya: ['Tanpa', 'Topi', 'Mahkota', 'Peci', 'Helm', 'Kucing'], warna: KAIN },
  { id: 'baju', nama: 'Baju', gaya: ['Polos', 'Garis', 'Hati', 'Jaket'], warna: KAIN },
  { id: 'bawah', nama: 'Bawahan', gaya: ['Panjang', 'Pendek', 'Rok'], warna: KAIN },
  { id: 'punggung', nama: 'Punggung', gaya: ['Tanpa', 'Ransel', 'Sayap', 'Jubah'], warna: KAIN },
];
// tiap bagian: [gaya, warna]
export const TOKOH_AWAL = { wajah: [0, 1], rambut: [0, 0], topi: [0, 3], baju: [1, 3], bawah: [0, 10], punggung: [1, 8] };
export const daftarWarna = (b, gaya) => b.warnaLain?.[gaya] || b.warna;
export function rapikanTokoh(d) {
  const h = {};
  for (const b of BAGIAN) {
    const v = Array.isArray(d?.[b.id]) ? d[b.id] : TOKOH_AWAL[b.id], g = Number.isInteger(v[0]) && b.gaya[v[0]] ? v[0] : 0;
    h[b.id] = [g, Number.isInteger(v[1]) && daftarWarna(b, g)[v[1]] ? v[1] : 0];
  }
  return h;
}
export const tokohAcak = () => Object.fromEntries(BAGIAN.map((b) => { const g = Math.floor(Math.random() * b.gaya.length); return [b.id, [g, Math.floor(Math.random() * daftarWarna(b, g).length)]]; }));

const gelapkan = (hex, k) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();
export function buatTokoh(data, material) {
  const d = rapikanTokoh(data), badan = new THREE.Group(), bagian = {};
  const w = (id) => daftarWarna(BAGIAN.find((b) => b.id === id), d[id][0])[d[id][1]], g = (id) => d[id][0];
  const pasang = (nama, c, x, y, z) => { const q = new THREE.Group(); q.position.set(x, y, z); q.add(new THREE.Mesh(c.geometri('#ffffff'), material)); badan.add(q); bagian[nama] = q; };
  const kulit = w('wajah'), rambut = w('rambut'), topi = w('topi'), baju = w('baju'), bawah = w('bawah'), pg = w('punggung'), PIPI = '#f0897a', TINTA = '#1b2340';

  // ---- kepala ----
  const k = new Cetakan().tambah(bulat(0.62, 0.54, 0.56, 0.18), kulit, 0, 0.27, 0);
  for (const s of [-1, 1]) {
    const x = s * 0.14;
    if (g('wajah') === 3) k.tambah(bulat(0.24, 0.13, 0.05, 0.02), TINTA, s * 0.13, 0.27, 0.285).tambah(kotak(0.08, 0.02, 0.02), '#8fa6d8', s * 0.13 - 0.03, 0.3, 0.312);
    else if (g('wajah') === 2 && s === 1) k.tambah(kotak(0.12, 0.03, 0.03), TINTA, x, 0.25, 0.28, { rz: 0.15 });
    else k.tambah(bulat(0.09, 0.14, 0.04, 0.015), TINTA, x, 0.25, 0.275).tambah(kotak(0.03, 0.04, 0.02), '#ffffff', x + 0.015, 0.285, 0.295);
    if (g('wajah') === 1) for (const [a, b, l, t] of [[0, 0.1, 0.22, 0.03], [0, -0.1, 0.22, 0.03], [0.1, 0, 0.03, 0.2], [-0.1, 0, 0.03, 0.2]]) k.tambah(kotak(l, t, 0.03), '#d8342a', s * 0.15 + a, 0.25 + b, 0.305);
    if (g('wajah') !== 3) k.tambah(bulat(0.08, 0.05, 0.03, 0.012), PIPI, s * 0.215, 0.155, 0.262);
  }
  if (g('wajah') === 1 || g('wajah') === 3) k.tambah(kotak(0.08, 0.03, 0.03), g('wajah') === 1 ? '#d8342a' : TINTA, 0, 0.28, 0.3);
  k.tambah(kotak(0.1, 0.035, 0.03), '#8a3b30', 0, 0.105, 0.272); // senyum
  for (const s of [-1, 1]) k.tambah(kotak(0.065, 0.035, 0.03), '#8a3b30', s * 0.07, 0.123, 0.271, { rz: s * 0.7 });
  const R = g('rambut'), T = g('topi'), tertutup = T === 1 || T === 3 || T === 4;
  if (R <= 3) {
    if (!tertutup) k.tambah(bulat(0.68, 0.26, 0.62, 0.12), rambut, 0, 0.48, -0.03);
    k.tambah(bulat(0.66, 0.36, 0.2, 0.09), rambut, 0, 0.34, -0.24);
    if (!tertutup) k.tambah(bulat(0.3, 0.14, 0.14, 0.06), rambut, 0.12, 0.45, 0.25, { rz: -0.25 });
  }
  if (R === 1) { k.tambah(bulat(0.64, 0.62, 0.2, 0.09), rambut, 0, 0.08, -0.25); for (const s of [-1, 1]) k.tambah(bulat(0.12, 0.6, 0.3, 0.05), rambut, s * 0.32, 0.16, -0.08); }
  if (R === 2 && !tertutup) for (const [x, z, r] of [[-0.2, 0.05, 0.4], [0, 0.08, 0], [0.2, 0.05, -0.4], [-0.12, -0.18, 0.2], [0.12, -0.18, -0.2]]) k.tambah(tabung(0, 0.13, 0.34, 5), rambut, x, 0.68, z, { rz: r });
  if (R === 3) for (const s of [-1, 1]) k.tambah(bulat(0.18, 0.42, 0.18, 0.08), rambut, s * 0.42, 0.2, -0.1, { rz: s * 0.25 }).tambah(bulat(0.1, 0.07, 0.12, 0.03), '#ff7ac0', s * 0.37, 0.4, -0.1);
  if (R === 4) { // kerudung
    if (!tertutup) k.tambah(bulat(0.72, 0.28, 0.66, 0.13), rambut, 0, 0.48, -0.02);
    k.tambah(bulat(0.7, 0.6, 0.26, 0.11), rambut, 0, 0.26, -0.23).tambah(bulat(0.62, 0.2, 0.5, 0.09), rambut, 0, -0.03, 0.02);
    for (const s of [-1, 1]) k.tambah(bulat(0.12, 0.56, 0.5, 0.05), rambut, s * 0.32, 0.25, 0.03);
  }
  if (T === 1) k.tambah(bulat(0.7, 0.24, 0.64, 0.11), topi, 0, 0.5, -0.02).tambah(bulat(0.5, 0.05, 0.32, 0.02), gelapkan(topi, 0.75), 0, 0.42, 0.42).tambah(bola(0.05, 8, 6), gelapkan(topi, 0.75), 0, 0.63, -0.02);
  if (T === 2) { const y = tertutup ? 0.5 : 0.66; k.tambah(tabung(0.25, 0.23, 0.12, 10), '#ffc92e', 0, y, -0.02); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; k.tambah(tabung(0, 0.075, 0.18, 4), '#ffc92e', Math.sin(a) * 0.2, y + 0.13, Math.cos(a) * 0.2 - 0.02).tambah(bola(0.035, 6, 5), topi, Math.sin(a) * 0.245, y, Math.cos(a) * 0.245 - 0.02); } }
  if (T === 3) k.tambah(tabung(0.31, 0.34, 0.27, 16), topi, 0, 0.55, -0.02);
  if (T === 4) { k.tambah(bulat(0.76, 0.36, 0.72, 0.16), topi, 0, 0.47, -0.03).tambah(bulat(0.12, 0.38, 0.74, 0.05), '#ffffff', 0, 0.48, -0.03); for (const s of [-1, 1]) k.tambah(bulat(0.07, 0.3, 0.3, 0.03), gelapkan(topi, 0.75), s * 0.36, 0.24, -0.05); }
  if (T === 5) for (const s of [-1, 1]) k.tambah(tabung(0, 0.15, 0.26, 4), topi, s * 0.2, 0.7, -0.02, { rz: -s * 0.2 }).tambah(tabung(0, 0.08, 0.16, 4), '#ffb7d5', s * 0.2, 0.68, 0.05, { rz: -s * 0.2 });
  pasang('kepala', k, 0, 0.93, 0);

  // ---- badan ----
  const b = new Cetakan().tambah(bulat(0.46, 0.46, 0.3, 0.1), baju, 0, 0.22, 0), terang = baju === '#ffffff' || baju === '#f6dfb3' ? '#2f74f2' : '#ffffff';
  if (g('baju') === 1) for (const y of [0.14, 0.3]) b.tambah(bulat(0.472, 0.075, 0.312, 0.1, 0.01), terang, 0, y, 0);
  if (g('baju') === 2) b.tambah(kotak(0.12, 0.12, 0.03), terang, 0, 0.24, 0.145, { rz: Math.PI / 4 }).tambah(tabung(0.06, 0.06, 0.03, 10), terang, -0.045, 0.285, 0.145, { rx: Math.PI / 2 }).tambah(tabung(0.06, 0.06, 0.03, 10), terang, 0.045, 0.285, 0.145, { rx: Math.PI / 2 });
  if (g('baju') === 3) { b.tambah(kotak(0.13, 0.36, 0.03), terang, 0, 0.23, 0.143); for (const s of [-1, 1]) b.tambah(bulat(0.06, 0.4, 0.05, 0.02), gelapkan(baju, 0.7), s * 0.09, 0.22, 0.145); }
  if (g('bawah') === 2) b.tambah(tabung(0.2, 0.34, 0.3, 12), bawah, 0, -0.08, 0);
  if (g('punggung') === 1) b.tambah(bulat(0.34, 0.36, 0.16, 0.05), pg, 0, 0.24, -0.21).tambah(bulat(0.24, 0.14, 0.06, 0.02), gelapkan(pg, 0.75), 0, 0.16, -0.29);
  if (g('punggung') === 2) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.tambah(bulat(0.44 - i * 0.08, 0.13, 0.05, 0.02), i ? gelapkan(pg, 1 - i * 0.12) : pg, s * (0.3 - i * 0.03), 0.4 - i * 0.13, -0.19, { rz: s * (0.55 - i * 0.3) });
  if (g('punggung') === 3) b.tambah(bulat(0.5, 0.72, 0.05, 0.02), pg, 0, 0.06, -0.2, { rx: 0.14 }).tambah(bulat(0.5, 0.08, 0.34, 0.03), gelapkan(pg, 0.8), 0, 0.42, -0.02);
  pasang('tubuh', b, 0, 0.5, 0);
  const LENGAN = g('baju') === 3 || R === 4;
  for (const [n, s] of [['tanganKi', 1], ['tanganKa', -1]]) pasang(n, new Cetakan().tambah(bulat(0.15, 0.24, 0.17, 0.06), baju, s * 0.02, -0.08, 0).tambah(bulat(0.14, LENGAN ? 0.18 : 0.24, 0.15, 0.06), LENGAN ? baju : kulit, s * 0.02, LENGAN ? -0.23 : -0.27, 0).tambah(bulat(0.13, 0.1, 0.14, 0.045), kulit, s * 0.02, -0.34, 0), s * 0.3, 0.9, 0);
  for (const [n, s] of [['kakiKi', 1], ['kakiKa', -1]]) {
    const c = new Cetakan(), pj = g('bawah') === 0;
    c.tambah(bulat(0.2, pj ? 0.42 : 0.26, 0.22, 0.06), g('bawah') === 2 ? (R === 4 ? gelapkan(bawah, 0.6) : kulit) : bawah, 0, pj ? -0.2 : -0.12, 0);
    if (!pj) c.tambah(bulat(0.17, 0.3, 0.19, 0.06), g('bawah') === 2 && R === 4 ? gelapkan(bawah, 0.6) : kulit, 0, -0.28, 0);
    pasang(n, c.tambah(bulat(0.21, 0.14, 0.3, 0.05), '#ffffff', 0, -0.45, 0.04), s * 0.12, 0.52, 0);
  }
  badan.userData = bagian;
  return badan;
}
