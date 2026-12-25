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
  { id: 'topi', nama: 'Topi', gaya: ['Tanpa', 'Topi', 'Mahkota', 'Peci', 'Helm', 'Kucing', 'Penyihir', 'Bajak laut', 'Unicorn'], warna: KAIN },
  { id: 'baju', nama: 'Baju', gaya: ['Polos', 'Garis', 'Hati', 'Jaket'], warna: KAIN },
  { id: 'bawah', nama: 'Bawahan', gaya: ['Panjang', 'Pendek', 'Rok'], warna: KAIN },
  { id: 'punggung', nama: 'Punggung', gaya: ['Tanpa', 'Ransel', 'Sayap', 'Jubah', 'Balon', 'Roket', 'Sayap naga'], warna: KAIN },
  { id: 'topeng', nama: 'Topeng', gaya: ['Tanpa', 'Ninja', 'Pahlawan', 'Kucing', 'Robot', 'Panda', 'Naga'], warna: KAIN },
  { id: 'tangan', nama: 'Senjata', gaya: ['Tanpa', 'Pedang', 'Wajan', 'Perisai', 'Tongkat', 'Palu', 'Laser'], warna: KAIN },
  { id: 'peliharaan', nama: 'Peliharaan', gaya: ['Tanpa', 'Lebah', 'Burung', 'Hantu', 'Robot', 'Naga'], warna: KAIN },
];
// Gaya yang ada harganya didaftar di dompet.js. Nomor gaya tersimpan: gaya baru selalu ditambahkan di belakang.
// tiap bagian: [gaya, warna]
export const TOKOH_AWAL = { wajah: [0, 1], rambut: [0, 0], topi: [0, 3], baju: [1, 3], bawah: [0, 10], punggung: [1, 8], topeng: [0, 3], tangan: [0, 3], peliharaan: [0, 5] };
export const daftarWarna = (b, gaya) => b.warnaLain?.[gaya] || b.warna;
export function rapikanTokoh(d) {
  const h = {};
  for (const b of BAGIAN) {
    const v = Array.isArray(d?.[b.id]) ? d[b.id] : TOKOH_AWAL[b.id], g = Number.isInteger(v[0]) && b.gaya[v[0]] ? v[0] : 0;
    h[b.id] = [g, Number.isInteger(v[1]) && daftarWarna(b, g)[v[1]] ? v[1] : 0];
  }
  return h;
}
// boleh(bagian, gaya): hanya mengacak yang sudah dipunyai
export const tokohAcak = (boleh = () => true) => Object.fromEntries(BAGIAN.map((b) => { const ada = b.gaya.map((_, i) => i).filter((i) => boleh(b.id, i)), g = ada[Math.floor(Math.random() * ada.length)]; return [b.id, [g, Math.floor(Math.random() * daftarWarna(b, g).length)]]; }));

const gelapkan = (hex, k) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();
// Mainan yang digenggam tangan kanan. Digambar berdiri di sepanjang gagangnya, lalu direbahkan ke depan.
function senjata(n, w) {
  const c = new Cetakan(), R = 0.62, KY = '#a8703f', KM = '#7a4d28', PT = '#c9d3e2';
  const di = (geo, warna, y, x = 0, z = 0, o = {}) => c.tambah(geo, warna, x - 0.02, -0.34 + y * Math.cos(R) - z * Math.sin(R), y * Math.sin(R) + z * Math.cos(R), { ...o, rx: R + (o.rx || 0) });
  if (n === 1) { di(tabung(0.03, 0.03, 0.24, 8), KM, 0); di(bulat(0.26, 0.06, 0.08, 0.02), w, 0.13); di(bulat(0.1, 0.56, 0.05, 0.02), KY, 0.43); di(tabung(0, 0.055, 0.1, 4), KY, 0.75); }
  if (n === 2) { di(tabung(0.03, 0.03, 0.4, 8), KM, 0.06); di(tabung(0.21, 0.18, 0.07, 16), '#39435a', 0.46, 0, 0, { rx: Math.PI / 2 }); di(tabung(0.16, 0.16, 0.02, 16), '#59657f', 0.46, 0, 0.04, { rx: Math.PI / 2 }); di(tabung(0.1, 0.1, 0.02, 12), '#ffffff', 0.45, 0, 0.055, { rx: Math.PI / 2 }); di(bola(0.05, 8, 6), w, 0.45, 0, 0.065); }
  if (n === 3) { c.tambah(bulat(0.08, 0.6, 0.5, 0.035), w, -0.14, -0.26, 0.06).tambah(bulat(0.05, 0.68, 0.58, 0.02), PT, -0.12, -0.26, 0.06).tambah(tabung(0.1, 0.1, 0.04, 12), '#ffd02e', -0.19, -0.26, 0.06, { rz: Math.PI / 2 }); for (const s of [-1, 1]) c.tambah(kotak(0.03, 0.44, 0.05), '#ffffff', -0.178, -0.26, 0.06 + s * 0.15); }
  if (n === 4) { di(tabung(0.024, 0.03, 0.72, 8), KM, 0.2); di(tabung(0.05, 0.05, 0.05, 8), '#ffd02e', 0.56); di(kotak(0.2, 0.2, 0.07), w, 0.7, 0, 0, { rz: Math.PI / 4 }); di(kotak(0.2, 0.2, 0.06), w, 0.7); di(bola(0.06, 8, 6), '#ffffff', 0.7, 0, 0.04); }
  if (n === 5) { di(tabung(0.035, 0.035, 0.62, 8), KM, 0.16); di(bulat(0.46, 0.26, 0.26, 0.06), w, 0.56); for (const s of [-1, 1]) di(bulat(0.06, 0.29, 0.29, 0.025), PT, 0.56, s * 0.22); }
  if (n === 6) { di(tabung(0.04, 0.04, 0.24, 10), '#5b6678', 0); di(tabung(0.055, 0.055, 0.04, 10), PT, 0.13); di(tabung(0.045, 0.045, 0.66, 10), w, 0.48); di(tabung(0.022, 0.022, 0.67, 8), '#ffffff', 0.48, 0, 0.032); di(bola(0.045, 8, 6), w, 0.81); }
  return c;
}
// Teman kecil yang melayang di samping bahu.
function hewan(n, w) {
  const c = new Cetakan(), T = '#1b2340', mata = (x, y, z, u = 0.045) => { for (const s of [-1, 1]) c.tambah(bulat(u, u * 1.4, 0.025, 0.01), T, s * x, y, z).tambah(kotak(u * 0.35, u * 0.4, 0.012), '#ffffff', s * x + u * 0.15, y + u * 0.3, z + 0.014); };
  if (n === 1) { c.tambah(bulat(0.24, 0.22, 0.32, 0.1), '#ffd02e', 0, 0, 0); for (const z of [-0.1, 0]) c.tambah(bulat(0.25, 0.23, 0.05, 0.02), T, 0, 0, z); mata(0.06, 0.02, 0.165); c.tambah(tabung(0, 0.03, 0.08, 6), T, 0, 0, -0.19, { rx: -Math.PI / 2 }); for (const s of [-1, 1]) c.tambah(bulat(0.2, 0.03, 0.13, 0.012), '#e8f6ff', s * 0.15, 0.14, -0.03, { rz: s * 0.5 }).tambah(tabung(0.008, 0.008, 0.1, 4), T, s * 0.05, 0.15, 0.1, { rz: -s * 0.3 }).tambah(bola(0.022, 6, 5), w, s * 0.066, 0.2, 0.1); }
  if (n === 2) { c.tambah(bulat(0.26, 0.27, 0.27, 0.11), w, 0, 0, 0).tambah(bulat(0.18, 0.15, 0.05, 0.02), '#ffffff', 0, -0.05, 0.12).tambah(tabung(0, 0.045, 0.1, 4), '#ff8a1f', 0, 0.01, 0.17, { rx: Math.PI / 2 }).tambah(bulat(0.12, 0.04, 0.16, 0.015), gelapkan(w, 0.75), 0, -0.02, -0.19, { rx: 0.3 }).tambah(tabung(0, 0.04, 0.1, 5), gelapkan(w, 0.75), 0, 0.17, 0, { rx: -0.4 }); mata(0.07, 0.06, 0.135); for (const s of [-1, 1]) c.tambah(bulat(0.2, 0.04, 0.16, 0.015), gelapkan(w, 0.75), s * 0.2, 0.03, -0.02, { rz: s * 0.35 }); }
  if (n === 3) { c.tambah(bulat(0.28, 0.3, 0.24, 0.115), '#ffffff', 0, 0.02, 0).tambah(bulat(0.07, 0.05, 0.02, 0.008), T, 0, -0.04, 0.12); for (const [x, z] of [[-0.09, 0.05], [0.09, 0.05], [0, -0.05], [-0.09, -0.06], [0.09, -0.06]]) c.tambah(bulat(0.09, 0.14, 0.09, 0.04), '#eaf1ff', x, -0.14, z); mata(0.065, 0.05, 0.12, 0.055); for (const s of [-1, 1]) c.tambah(bulat(0.05, 0.03, 0.02, 0.008), '#ffb7d5', s * 0.105, -0.015, 0.115).tambah(bulat(0.09, 0.07, 0.07, 0.03), '#ffffff', s * 0.17, -0.01, 0.03, { rz: s * 0.5 }); c.tambah(bulat(0.18, 0.05, 0.18, 0.02), w, 0, 0.18, 0).tambah(bulat(0.12, 0.09, 0.12, 0.03), w, 0, 0.23, 0); }
  if (n === 4) { c.tambah(bulat(0.3, 0.24, 0.24, 0.06), '#e6ecf5', 0, 0.02, 0).tambah(bulat(0.24, 0.14, 0.03, 0.012), T, 0, 0.03, 0.12).tambah(tabung(0.05, 0.11, 0.08, 8), '#8794aa', 0, -0.13, 0).tambah(tabung(0.04, 0, 0.12, 8), '#62c8ff', 0, -0.22, 0).tambah(tabung(0.01, 0.01, 0.1, 4), '#8794aa', 0, 0.18, 0).tambah(bola(0.035, 8, 6), w, 0, 0.24, 0); for (const s of [-1, 1]) c.tambah(bulat(0.055, 0.06, 0.02, 0.008), w, s * 0.06, 0.035, 0.138).tambah(bulat(0.06, 0.13, 0.1, 0.025), w, s * 0.18, 0, 0); }
  if (n === 5) { c.tambah(bulat(0.22, 0.2, 0.3, 0.08), w, 0, -0.04, -0.05).tambah(bulat(0.24, 0.2, 0.2, 0.08), w, 0, 0.12, 0.12).tambah(bulat(0.15, 0.09, 0.1, 0.035), gelapkan(w, 0.85), 0, 0.075, 0.22).tambah(bulat(0.15, 0.13, 0.05, 0.02), '#ffe9b0', 0, -0.06, 0.09).tambah(bulat(0.09, 0.08, 0.18, 0.03), w, 0, -0.07, -0.24, { rx: 0.4 }).tambah(tabung(0, 0.05, 0.1, 4), '#ff8a1f', 0, 0, -0.35, { rx: -1.2 }); mata(0.065, 0.15, 0.215); for (const s of [-1, 1]) c.tambah(bulat(0.28, 0.04, 0.16, 0.015), gelapkan(w, 0.75), s * 0.21, 0.08, -0.08, { rz: s * 0.55 }).tambah(tabung(0, 0.028, 0.1, 5), '#ffe9b0', s * 0.06, 0.25, 0.09, { rx: -0.4 }).tambah(bulat(0.07, 0.08, 0.09, 0.025), w, s * 0.08, -0.16, 0); for (const z of [0.02, -0.08, -0.17]) c.tambah(tabung(0, 0.03, 0.08, 4), '#ff8a1f', 0, 0.08, z); }
  return c;
}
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
  if (T === 6) { k.tambah(tabung(0.46, 0.48, 0.05, 16), topi, 0, 0.52, -0.02); for (const [x, y, r1, r2, h, rz] of [[0, 0.66, 0.2, 0.3, 0.26, 0], [0.02, 0.86, 0.11, 0.2, 0.2, -0.12], [0.08, 1.02, 0, 0.11, 0.2, -0.45]]) k.tambah(tabung(r1, r2, h, 12), topi, x, y, -0.02, { rz }); k.tambah(tabung(0.3, 0.31, 0.07, 12), '#ffc92e', 0, 0.575, -0.02).tambah(kotak(0.1, 0.1, 0.03), '#ffffff', 0.02, 0.72, 0.235, { rz: 0.78, rx: -0.3 }); }
  if (T === 7) { k.tambah(bulat(0.7, 0.2, 0.64, 0.09), topi, 0, 0.53, -0.02).tambah(bulat(0.92, 0.3, 0.09, 0.04), topi, 0, 0.6, 0.29, { rx: -0.12 }).tambah(bulat(0.8, 0.26, 0.09, 0.04), topi, 0, 0.58, -0.35, { rx: 0.12 }).tambah(bulat(0.17, 0.14, 0.04, 0.018), '#ffffff', 0, 0.65, 0.345, { rx: -0.12 }).tambah(kotak(0.09, 0.05, 0.03), '#ffffff', 0, 0.565, 0.35); for (const s of [-1, 1]) k.tambah(kotak(0.035, 0.04, 0.02), TINTA, s * 0.035, 0.655, 0.37).tambah(kotak(0.2, 0.03, 0.03), '#ffffff', s * 0.14, 0.56, 0.34, { rz: s * 0.4 }); }
  if (T === 8) { const y = tertutup ? 0.5 : 0.6; k.tambah(tabung(0, 0.075, 0.42, 8), '#ffd95a', 0, y + 0.2, 0.16, { rx: 0.35 }).tambah(tabung(0.05, 0.056, 0.03, 8), '#ffffff', 0, y + 0.13, 0.135, { rx: 0.35 }).tambah(tabung(0.027, 0.034, 0.03, 8), '#ffffff', 0, y + 0.25, 0.18, { rx: 0.35 }); for (const s of [-1, 1]) k.tambah(tabung(0, 0.09, 0.2, 5), '#ffffff', s * 0.23, y + 0.06, 0, { rz: -s * 0.25 }); ['#ff7ac0', '#ffd02e', '#62c8ff', topi].forEach((c, i) => k.tambah(bulat(0.16, 0.2, 0.15, 0.06), c, 0, y + 0.03 - i * 0.12, -0.12 - i * 0.09 + (i === 3 ? 0.05 : 0))); }

  // ---- topeng: menempel di depan wajah ----
  const P = g('topeng'), tp = w('topeng'), lubang = (y, l, t, z, warna = '#ffffff') => { for (const s of [-1, 1]) k.tambah(bulat(l, t, 0.03, 0.012), warna, s * 0.14, y, z).tambah(bulat(l * 0.45, t * 0.72, 0.03, 0.01), TINTA, s * 0.13, y, z + 0.012); };
  if (P === 1) { k.tambah(bulat(0.7, 0.27, 0.63, 0.15, 0.05), tp, 0, 0.075, 0.015).tambah(bulat(0.655, 0.13, 0.59, 0.17, 0.03), tp, 0, 0.42, 0.01).tambah(bulat(0.2, 0.1, 0.03, 0.012), '#c9d3e2', 0, 0.42, 0.305); for (const s of [-1, 1]) k.tambah(kotak(0.07, 0.26, 0.03), tp, s * 0.07, 0.3, -0.36, { rz: s * 0.5, rx: 0.25 }); }
  if (P === 2) { for (const s of [-1, 1]) k.tambah(bulat(0.29, 0.19, 0.05, 0.02), tp, s * 0.145, 0.265, 0.285, { rz: s * 0.16 }).tambah(tabung(0, 0.07, 0.16, 4), tp, s * 0.31, 0.37, 0.27, { rz: -s * 0.6 }); k.tambah(bulat(0.655, 0.07, 0.58, 0.17, 0.02), tp, 0, 0.27, -0.01); lubang(0.265, 0.13, 0.09, 0.312); }
  if (P === 3) { k.tambah(bulat(0.62, 0.5, 0.09, 0.04), tp, 0, 0.27, 0.29).tambah(bulat(0.24, 0.15, 0.06, 0.028), '#ffffff', 0, 0.14, 0.345).tambah(bulat(0.08, 0.055, 0.04, 0.018), '#ff7a9c', 0, 0.2, 0.375); lubang(0.3, 0.13, 0.15, 0.335, '#fff3a8'); for (const s of [-1, 1]) { k.tambah(tabung(0, 0.12, 0.22, 4), tp, s * 0.2, 0.58, 0.29, { rz: -s * 0.25 }).tambah(tabung(0, 0.06, 0.13, 4), '#ffb7d5', s * 0.2, 0.565, 0.34, { rz: -s * 0.25 }); for (const y of [0.16, 0.11]) k.tambah(kotak(0.2, 0.014, 0.014), TINTA, s * 0.25, y, 0.35, { rz: s * (y - 0.13) * 5 }); } }
  if (P === 4) { k.tambah(bulat(0.66, 0.52, 0.12, 0.03), '#b9c4d6', 0, 0.27, 0.285).tambah(bulat(0.54, 0.19, 0.05, 0.02), TINTA, 0, 0.32, 0.345); for (const s of [-1, 1]) k.tambah(bulat(0.12, 0.09, 0.03, 0.012), tp, s * 0.13, 0.32, 0.372).tambah(tabung(0.06, 0.06, 0.08, 8), tp, s * 0.36, 0.28, 0.24, { rz: Math.PI / 2 }).tambah(kotak(0.03, 0.03, 0.02), '#6a7688', s * 0.27, 0.46, 0.35).tambah(kotak(0.03, 0.03, 0.02), '#6a7688', s * 0.27, 0.07, 0.35); for (let i = 0; i < 5; i++) k.tambah(kotak(0.045, 0.08, 0.02), i % 2 ? '#6a7688' : tp, -0.12 + i * 0.06, 0.12, 0.35); k.tambah(tabung(0.016, 0.016, 0.2, 6), '#6a7688', 0, 0.62, 0.29).tambah(bola(0.05, 8, 6), tp, 0, 0.74, 0.29); }
  if (P === 5) { k.tambah(bulat(0.64, 0.52, 0.09, 0.04), '#ffffff', 0, 0.27, 0.29).tambah(bulat(0.2, 0.13, 0.05, 0.024), '#eef2f8', 0, 0.14, 0.345).tambah(bulat(0.09, 0.055, 0.04, 0.018), TINTA, 0, 0.185, 0.37).tambah(bulat(0.56, 0.05, 0.03, 0.012), tp, 0, 0.47, 0.335); for (const s of [-1, 1]) k.tambah(bulat(0.17, 0.2, 0.04, 0.018), TINTA, s * 0.145, 0.3, 0.33, { rz: s * 0.45 }).tambah(bulat(0.06, 0.08, 0.03, 0.012), '#ffffff', s * 0.135, 0.3, 0.355).tambah(kotak(0.03, 0.045, 0.02), TINTA, s * 0.13, 0.3, 0.373).tambah(bola(0.1, 8, 6), TINTA, s * 0.27, 0.53, 0.27); }
  if (P === 6) { k.tambah(bulat(0.64, 0.5, 0.1, 0.045), tp, 0, 0.29, 0.29).tambah(bulat(0.34, 0.2, 0.22, 0.07), tp, 0, 0.14, 0.37).tambah(bulat(0.3, 0.035, 0.03, 0.012), TINTA, 0, 0.09, 0.485); lubang(0.33, 0.13, 0.12, 0.34, '#ffe14a'); for (const s of [-1, 1]) k.tambah(tabung(0, 0.07, 0.3, 6), '#ffe9b0', s * 0.2, 0.62, 0.26, { rz: -s * 0.35 }).tambah(kotak(0.035, 0.035, 0.02), TINTA, s * 0.07, 0.19, 0.485).tambah(tabung(0.028, 0, 0.07, 4), '#ffffff', s * 0.1, 0.055, 0.47).tambah(kotak(0.16, 0.045, 0.03), gelapkan(tp, 0.65), s * 0.15, 0.425, 0.34, { rz: -s * 0.35 }); for (const [y, z] of [[0.52, 0.3], [0.44, 0.35]]) k.tambah(tabung(0, 0.05, 0.12, 4), '#ff8a1f', 0, y, z); }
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
  if (g('punggung') === 4) { b.tambah(bulat(0.12, 0.12, 0.08, 0.03), gelapkan(pg, 0.8), 0, 0.3, -0.18); for (const [x, y, z, c] of [[-0.26, 1.22, -0.42, '#f04438'], [0.24, 1.34, -0.4, pg], [0, 1.5, -0.55, '#ffd02e']]) { const L = Math.hypot(x, y - 0.3, z + 0.18); b.tambah(bola(0.19, 10, 8), c, x, y, z).tambah(tabung(0.01, 0.01, L, 4), '#ffffff', x / 2, (y + 0.3) / 2, (z - 0.18) / 2, { rx: Math.atan2(z + 0.18, y - 0.3), rz: -Math.atan2(x, y - 0.3) }).tambah(tabung(0, 0.05, 0.05, 6), c, x, y - 0.2, z); } }
  if (g('punggung') === 5) { for (const s of [-1, 1]) b.tambah(tabung(0.11, 0.12, 0.42, 10), pg, s * 0.135, 0.24, -0.26).tambah(tabung(0, 0.11, 0.16, 10), '#ffffff', s * 0.135, 0.53, -0.26).tambah(tabung(0.07, 0.11, 0.08, 10), '#5b6678', s * 0.135, -0.01, -0.26).tambah(tabung(0.07, 0, 0.2, 8), '#ff8a1f', s * 0.135, -0.14, -0.26).tambah(tabung(0.04, 0, 0.13, 8), '#ffe14a', s * 0.135, -0.11, -0.2); b.tambah(bulat(0.16, 0.24, 0.1, 0.03), gelapkan(pg, 0.7), 0, 0.26, -0.22); }
  if (g('punggung') === 6) for (const s of [-1, 1]) { b.tambah(bulat(0.56, 0.07, 0.07, 0.03), gelapkan(pg, 0.7), s * 0.38, 0.55, -0.24, { rz: s * 0.5, ry: s * 0.2 }); for (const [x, y, h, r] of [[0.24, 0.32, 0.4, 0.1], [0.42, 0.4, 0.46, 0.22], [0.6, 0.52, 0.42, 0.36]]) b.tambah(bulat(0.22, h, 0.035, 0.015), pg, s * x, y, -0.23, { rz: s * r }).tambah(tabung(0.05, 0, 0.12, 4), gelapkan(pg, 0.7), s * (x + Math.sin(r) * h / 2), y - Math.cos(r) * h / 2 - 0.04, -0.23); b.tambah(tabung(0, 0.05, 0.14, 5), '#ffe9b0', s * 0.63, 0.75, -0.26); }
  pasang('tubuh', b, 0, 0.5, 0);
  const LENGAN = g('baju') === 3 || R === 4;
  for (const [n, s] of [['tanganKi', 1], ['tanganKa', -1]]) pasang(n, (s < 0 ? senjata(g('tangan'), w('tangan')) : new Cetakan()).tambah(bulat(0.15, 0.24, 0.17, 0.06), baju, s * 0.02, -0.08, 0).tambah(bulat(0.14, LENGAN ? 0.18 : 0.24, 0.15, 0.06), LENGAN ? baju : kulit, s * 0.02, LENGAN ? -0.23 : -0.27, 0).tambah(bulat(0.13, 0.1, 0.14, 0.045), kulit, s * 0.02, -0.34, 0), s * 0.3, 0.9, 0);
  for (const [n, s] of [['kakiKi', 1], ['kakiKa', -1]]) {
    const c = new Cetakan(), pj = g('bawah') === 0;
    c.tambah(bulat(0.2, pj ? 0.42 : 0.26, 0.22, 0.06), g('bawah') === 2 ? (R === 4 ? gelapkan(bawah, 0.6) : kulit) : bawah, 0, pj ? -0.2 : -0.12, 0);
    if (!pj) c.tambah(bulat(0.17, 0.3, 0.19, 0.06), g('bawah') === 2 && R === 4 ? gelapkan(bawah, 0.6) : kulit, 0, -0.28, 0);
    pasang(n, c.tambah(bulat(0.21, 0.14, 0.3, 0.05), '#ffffff', 0, -0.45, 0.04), s * 0.12, 0.52, 0);
  }
  if (g('peliharaan')) { pasang('peliharaan', hewan(g('peliharaan'), w('peliharaan')), 0.72, 1.35, -0.1); }
  badan.userData = bagian; bagian.bersenjata = g('tangan') > 0;
  return badan;
}
