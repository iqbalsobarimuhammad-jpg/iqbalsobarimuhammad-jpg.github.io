// Pembeli dan penjaga warung.
import * as THREE from '../lib/three.min.js';
import { Cetakan, bulat, kotak, tabung, bola, gelapkan } from './bentuk.js';

// rambut: pendek | kuncir | panjang | sanggul | kerudung. topi: sd | peci | helm. baju: polos | garis | seragam | batik | jaket
export const DATA = {
  dito: { nama: 'Dito', tinggi: 1.2, kulit: '#e0a670', rambut: ['pendek', '#241c1a'], topi: ['sd', '#d8342a'], baju: ['seragam', '#ffffff'], bawah: ['pendek', '#d8342a'], sapa: 'Halo! Aku mau beli ini, ya.' },
  sari: { nama: 'Sari', tinggi: 1.2, kulit: '#f0bd8c', rambut: ['kuncir', '#2a1d18'], baju: ['seragam', '#ffffff'], bawah: ['rok', '#d8342a'], sapa: 'Aku lapar habis sekolah!' },
  pakrt: { nama: 'Pak RT', tinggi: 1.5, kulit: '#c98a55', rambut: ['pendek', '#4a4340'], topi: ['peci', '#1d1b22'], baju: ['batik', '#8a4b2a'], bawah: ['panjang', '#3a3f55'], kumis: '#4a4340', sapa: 'Selamat pagi! Bapak pesan ini.' },
  nenek: { nama: 'Nenek Ijah', tinggi: 1.35, kulit: '#e3b083', rambut: ['sanggul', '#c9ccd6'], baju: ['polos', '#9b5fc4'], bawah: ['rok', '#6b4a2e'], kacamata: '#5a3a22', sapa: 'Nenek mau ini ya, Nak.' },
  jaka: { nama: 'Bang Jaka', tinggi: 1.5, kulit: '#b97a48', rambut: ['pendek', '#1c1718'], topi: ['helm', '#f08a1c'], baju: ['jaket', '#f08a1c'], bawah: ['panjang', '#2b3550'], sapa: 'Istirahat narik dulu. Pesan ini!' },
  buguru: { nama: 'Bu Guru', tinggi: 1.46, kulit: '#eebd8f', rambut: ['kerudung', '#1f8f86'], baju: ['batik', '#d99a2b'], bawah: ['rok', '#2d5d59'], kacamata: '#2d2a3a', sapa: 'Ibu pesan ini, ya.' },
  budi: { nama: 'Mas Budi', tinggi: 1.5, kulit: '#d59a63', rambut: ['pendek', '#3a241a'], baju: ['garis', '#2f74f2'], bawah: ['panjang', '#4a5877'], sapa: 'Wah, harumnya! Aku pesan ini.' },
  rina: { nama: 'Kak Rina', tinggi: 1.44, kulit: '#f3c79b', rambut: ['panjang', '#5a2f1c'], baju: ['polos', '#ff6fa3'], bawah: ['panjang', '#35508a'], sapa: 'Hai! Aku mau yang ini.' },
  penjaga: { nama: 'Kamu', tinggi: 1.24, kulit: '#e8b17c', rambut: ['pendek', '#33221c'], baju: ['garis', '#f4b21a'], bawah: ['pendek', '#35508a'], celemek: '#1b9a93' },
};
const TINTA = '#231a2b';
export function buatOrang(id, bahan) {
  const d = DATA[id], badan = new THREE.Group(), u = {}, pasang = (n, c, x, y, z) => { const q = new THREE.Group(), m = new THREE.Mesh(c.jadi(), bahan); m.castShadow = true; q.position.set(x, y, z); q.add(m); badan.add(q); u[n] = q; };
  const { kulit } = d, [R, wr] = d.rambut, [T, wt] = d.topi || [], [B, wb] = d.baju, [C, wc] = d.bawah;
  // kepala
  const k = new Cetakan().tambah(bulat(0.62, 0.54, 0.56, 0.18), kulit, 0, 0.27, 0);
  for (const s of [-1, 1]) {
    k.tambah(bulat(0.09, 0.14, 0.04, 0.015), TINTA, s * 0.14, 0.25, 0.275).tambah(kotak(0.03, 0.04, 0.02), '#ffffff', s * 0.14 + 0.015, 0.285, 0.295).tambah(bulat(0.08, 0.05, 0.03, 0.012), '#ee8570', s * 0.215, 0.155, 0.262);
    k.tambah(kotak(0.11, 0.025, 0.03), R === 'kerudung' ? '#4a3026' : gelapkan(wr, 0.8), s * 0.14, 0.365, 0.275, { rz: -s * 0.12 });
    if (d.kacamata) for (const [a, b, l, t] of [[0, 0.1, 0.22, 0.025], [0, -0.1, 0.22, 0.025], [0.1, 0, 0.025, 0.2], [-0.1, 0, 0.025, 0.2]]) k.tambah(kotak(l, t, 0.03), d.kacamata, s * 0.15 + a, 0.25 + b, 0.305);
    k.tambah(kotak(0.065, 0.035, 0.03), '#8a3b30', s * 0.07, 0.108, 0.271, { rz: s * 0.7 });
    if (d.kumis) k.tambah(bulat(0.15, 0.05, 0.05, 0.02), d.kumis, s * 0.065, 0.165, 0.285, { rz: -s * 0.2 });
  }
  if (d.kacamata) k.tambah(kotak(0.08, 0.025, 0.03), d.kacamata, 0, 0.27, 0.3);
  k.tambah(kotak(0.1, 0.035, 0.03), '#8a3b30', 0, 0.09, 0.272);
  if (R !== 'kerudung') { if (!T) k.tambah(bulat(0.68, 0.26, 0.62, 0.12), wr, 0, 0.48, -0.03).tambah(bulat(0.3, 0.14, 0.14, 0.06), wr, 0.12, 0.45, 0.25, { rz: -0.25 }); k.tambah(bulat(0.66, 0.36, 0.2, 0.09), wr, 0, 0.34, -0.24); }
  if (R === 'panjang') { k.tambah(bulat(0.64, 0.62, 0.2, 0.09), wr, 0, 0.08, -0.25); for (const s of [-1, 1]) k.tambah(bulat(0.12, 0.6, 0.3, 0.05), wr, s * 0.32, 0.16, -0.08); }
  if (R === 'kuncir') for (const s of [-1, 1]) k.tambah(bulat(0.18, 0.42, 0.18, 0.08), wr, s * 0.42, 0.2, -0.1, { rz: s * 0.25 }).tambah(bulat(0.1, 0.07, 0.12, 0.03), '#d8342a', s * 0.37, 0.4, -0.1);
  if (R === 'sanggul') k.tambah(bola(0.17), wr, 0, 0.5, -0.36).tambah(kotak(0.42, 0.03, 0.03), '#f4b21a', 0, 0.56, -0.38, { rz: 0.3 });
  if (R === 'kerudung') { k.tambah(bulat(0.72, 0.28, 0.66, 0.13), wr, 0, 0.48, -0.02).tambah(bulat(0.7, 0.6, 0.26, 0.11), wr, 0, 0.26, -0.23).tambah(bulat(0.62, 0.2, 0.5, 0.09), wr, 0, -0.03, 0.02); for (const s of [-1, 1]) k.tambah(bulat(0.12, 0.56, 0.5, 0.05), wr, s * 0.32, 0.25, 0.03); }
  if (T === 'sd') k.tambah(bulat(0.7, 0.24, 0.64, 0.11), wt, 0, 0.5, -0.02).tambah(bulat(0.5, 0.05, 0.3, 0.02), gelapkan(wt, 0.75), 0, 0.42, 0.42).tambah(bulat(0.14, 0.12, 0.04, 0.015), '#f4b21a', 0, 0.52, 0.3);
  if (T === 'peci') k.tambah(tabung(0.31, 0.34, 0.27, 18), wt, 0, 0.55, -0.02);
  if (T === 'helm') { k.tambah(bulat(0.76, 0.36, 0.72, 0.16), wt, 0, 0.47, -0.03).tambah(bulat(0.12, 0.38, 0.74, 0.05), '#ffffff', 0, 0.48, -0.03).tambah(bulat(0.62, 0.1, 0.06, 0.02), '#9fd4ea', 0, 0.5, 0.35); for (const s of [-1, 1]) k.tambah(bulat(0.07, 0.3, 0.3, 0.03), gelapkan(wt, 0.75), s * 0.36, 0.24, -0.05); }
  pasang('kepala', k, 0, 0.93, 0);
  // badan
  const b = new Cetakan().tambah(bulat(0.46, 0.46, 0.3, 0.1), wb, 0, 0.22, 0);
  if (B === 'garis') for (const y of [0.14, 0.3]) b.tambah(bulat(0.472, 0.075, 0.312, 0.1, 0.01), '#ffffff', 0, y, 0);
  if (B === 'seragam') { b.tambah(kotak(0.07, 0.24, 0.03), '#d8342a', 0, 0.27, 0.15).tambah(kotak(0.1, 0.06, 0.035), '#d8342a', 0, 0.39, 0.15); for (const s of [-1, 1]) b.tambah(kotak(0.12, 0.05, 0.03), '#e6eaf2', s * 0.08, 0.41, 0.148, { rz: s * 0.5 }); }
  if (B === 'batik') for (const [i, y] of [[0, 0.08], [1, 0.2], [2, 0.32]]) for (const x of [-0.14, 0, 0.14]) b.tambah(kotak(0.065, 0.065, 0.02), i % 2 ? '#ffe2a6' : gelapkan(wb, 0.5), x + (i % 2 ? 0.035 : 0), y, 0.15, { rz: Math.PI / 4 });
  if (B === 'jaket') { b.tambah(kotak(0.13, 0.36, 0.03), '#ffffff', 0, 0.23, 0.143); for (const s of [-1, 1]) b.tambah(bulat(0.06, 0.4, 0.05, 0.02), gelapkan(wb, 0.7), s * 0.09, 0.22, 0.145).tambah(kotak(0.12, 0.03, 0.03), '#ffe9a8', s * 0.16, 0.2, 0.15); }
  if (d.celemek) b.tambah(bulat(0.36, 0.44, 0.06, 0.02), d.celemek, 0, 0.14, 0.15).tambah(bulat(0.16, 0.1, 0.03, 0.01), '#ffffff', 0, 0.12, 0.185);
  if (C === 'rok') b.tambah(tabung(0.2, 0.34, 0.34, 14), wc, 0, -0.08, 0);
  pasang('tubuh', b, 0, 0.5, 0);
  const panjang = B === 'batik' || B === 'jaket' || R === 'kerudung' || R === 'sanggul';
  for (const [n, s] of [['tanganKi', 1], ['tanganKa', -1]]) pasang(n, new Cetakan().tambah(bulat(0.15, 0.24, 0.17, 0.06), wb, s * 0.02, -0.08, 0).tambah(bulat(0.14, panjang ? 0.18 : 0.24, 0.15, 0.06), panjang ? wb : kulit, s * 0.02, panjang ? -0.23 : -0.27, 0).tambah(bulat(0.13, 0.1, 0.14, 0.045), kulit, s * 0.02, -0.34, 0), s * 0.3, 0.9, 0);
  for (const [n, s] of [['kakiKi', 1], ['kakiKa', -1]]) { const c = new Cetakan().tambah(bulat(0.2, C === 'panjang' ? 0.42 : 0.26, 0.22, 0.06), C === 'rok' ? kulit : wc, 0, C === 'panjang' ? -0.2 : -0.12, 0); if (C !== 'panjang') c.tambah(bulat(0.17, 0.3, 0.19, 0.06), kulit, 0, -0.28, 0); pasang(n, c.tambah(bulat(0.21, 0.14, 0.3, 0.05), B === 'seragam' ? '#2b2733' : '#6b4a2e', 0, -0.45, 0.04), s * 0.12, 0.52, 0); }
  badan.userData = u; badan.scale.setScalar(d.tinggi); return badan;
}
