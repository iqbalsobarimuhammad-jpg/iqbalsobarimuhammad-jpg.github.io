// Bentuk 3D dan tekstur, semuanya dibuat lewat kode (tidak ada file gambar dari luar).
import * as THREE from '../lib/three.min.js';
import { TIPE, WARNA } from './blok.js';

const UBIN = ['putih', 'rumput', 'tanah', 'pasir', 'batu', 'kayu', 'bata', 'polos', 'kaca', 'air', 'lava'];
const ATLAS = 1024, PETAK = 128, ISI = 64, PAD = 32;
export function uvUbin(nama) {
  const n = UBIN.indexOf(nama), x = (n % 8) * PETAK + PAD, y = Math.floor(n / 8) * PETAK + PAD;
  return [x / ATLAS, y / ATLAS, (x + ISI) / ATLAS, (y + ISI) / ATLAS];
}
const [pu0, pv0, pu1, pv1] = uvUbin('putih');
const PUTIH = [(pu0 + pu1) / 2, (pv0 + pv1) / 2];

const cacheWarna = new Map();
export function rgb(hex) { // ruang warna linear, sesuai kebutuhan three.js
  let c = cacheWarna.get(hex);
  if (!c) { const w = new THREE.Color(hex); c = [w.r, w.g, w.b]; cacheWarna.set(hex, c); }
  return c;
}
export const warnaBenda = (tipe, cat) => WARNA[cat] || TIPE[tipe].warna;

export function buatAtlas() {
  const kanvas = document.createElement('canvas');
  kanvas.width = kanvas.height = ATLAS;
  const g = kanvas.getContext('2d');
  let a = 11;
  const r = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
  const abu = (v) => `rgb(${v},${v},${v})`;
  const bintik = (c, n, lo, hi, mn, mx) => { for (let i = 0; i < n; i++) { c.fillStyle = abu(lo + r() * (hi - lo) | 0); const s = mn + r() * (mx - mn); c.fillRect(r() * ISI | 0, r() * ISI | 0, s, s); } };
  const tepi = (c, terang, gelap) => { // pinggiran lembut: tiap balok terlihat satu-satu
    c.fillStyle = terang; c.fillRect(0, 0, ISI, 2); c.fillRect(0, 0, 2, ISI);
    c.fillStyle = gelap; c.fillRect(0, ISI - 2, ISI, 2); c.fillRect(ISI - 2, 0, 2, ISI);
  };
  const gbr = {
    putih() {},
    rumput(c) { c.fillStyle = abu(236); c.fillRect(0, 0, ISI, ISI); bintik(c, 46, 218, 255, 3, 8); tepi(c, 'rgba(255,255,255,.35)', 'rgba(0,0,0,.07)'); },
    tanah(c) { c.fillStyle = abu(232); c.fillRect(0, 0, ISI, ISI); bintik(c, 34, 200, 250, 4, 9); tepi(c, 'rgba(255,255,255,.2)', 'rgba(0,0,0,.09)'); },
    pasir(c) { c.fillStyle = abu(246); c.fillRect(0, 0, ISI, ISI); bintik(c, 60, 232, 255, 2, 4); tepi(c, 'rgba(255,255,255,.4)', 'rgba(0,0,0,.05)'); },
    batu(c) {
      c.fillStyle = abu(228); c.fillRect(0, 0, ISI, ISI); bintik(c, 20, 212, 246, 6, 14);
      c.strokeStyle = 'rgba(0,0,0,.13)'; c.lineWidth = 2; c.beginPath();
      c.moveTo(0, 22); c.lineTo(20, 26); c.lineTo(30, 14); c.lineTo(64, 18); c.moveTo(20, 26); c.lineTo(26, 48); c.lineTo(64, 44); c.moveTo(26, 48); c.lineTo(18, 64); c.stroke();
      tepi(c, 'rgba(255,255,255,.3)', 'rgba(0,0,0,.12)');
    },
    kayu(c) {
      for (let i = 0; i < 4; i++) {
        c.fillStyle = abu(228 + (i % 2) * 14); c.fillRect(0, i * 16, ISI, 16);
        c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(0, i * 16 + 14, ISI, 2);
        c.fillStyle = 'rgba(0,0,0,.06)'; for (let k = 0; k < 3; k++) c.fillRect(r() * 40, i * 16 + 3 + k * 4, 10 + r() * 24, 1);
        c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(i % 2 ? 20 : 46, i * 16, 2, 14);
      }
    },
    bata(c) {
      c.fillStyle = '#fff'; c.fillRect(0, 0, ISI, ISI);
      for (let b = 0; b < 4; b++) for (let k = -1; k < 3; k++) { c.fillStyle = abu(204 + r() * 26 | 0); c.fillRect(k * 32 + (b % 2) * 16 + 1, b * 16 + 1, 30, 14); }
    },
    polos(c) { c.fillStyle = abu(246); c.fillRect(0, 0, ISI, ISI); c.fillStyle = '#fff'; c.fillRect(6, 6, 52, 52); tepi(c, '#fff', 'rgba(0,0,0,.12)'); },
    kaca(c) {
      c.fillStyle = 'rgba(255,255,255,.34)'; c.fillRect(0, 0, ISI, ISI);
      c.fillStyle = 'rgba(255,255,255,.95)'; c.fillRect(0, 0, ISI, 4); c.fillRect(0, 60, ISI, 4); c.fillRect(0, 0, 4, ISI); c.fillRect(60, 0, 4, ISI);
      c.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 14; i++) { c.fillRect(12 + i, 30 - i, 5, 2); c.fillRect(34 + i, 48 - i, 3, 2); }
    },
    air(c) { c.fillStyle = 'rgba(235,235,235,.7)'; c.fillRect(0, 0, ISI, ISI); c.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 6; i++) c.fillRect(r() * 44, 5 + i * 10, 10 + r() * 12, 2); },
    lava(c) {
      c.fillStyle = '#fff2e6'; c.fillRect(0, 0, ISI, ISI);
      for (let i = 0; i < 9; i++) { c.fillStyle = i % 3 ? '#ffffff' : 'rgba(225,120,90,.45)'; c.beginPath(); c.ellipse(r() * 64, r() * 64, 5 + r() * 9, 3 + r() * 6, r() * 3, 0, 7); c.fill(); }
    },
  };
  g.fillStyle = '#fff'; g.fillRect(0, 0, ATLAS, ATLAS);
  UBIN.forEach((nama, n) => {
    const t = document.createElement('canvas'); t.width = t.height = ISI;
    const c = t.getContext('2d');
    if (nama !== 'kaca' && nama !== 'air') { c.fillStyle = '#fff'; c.fillRect(0, 0, ISI, ISI); }
    gbr[nama](c);
    const x = (n % 8) * PETAK, y = Math.floor(n / 8) * PETAK;
    g.clearRect(x, y, PETAK, PETAK);
    g.imageSmoothingEnabled = false;
    // pinggir ditarik keluar supaya warna ubin sebelah tidak bocor dari kejauhan
    for (const [sx, sw, dx, dw] of [[0, 1, 0, PAD], [ISI - 1, 1, PAD + ISI, PAD], [0, ISI, PAD, ISI]])
      for (const [sy, sh, dy, dh] of [[0, 1, 0, PAD], [ISI - 1, 1, PAD + ISI, PAD], [0, ISI, PAD, ISI]])
        g.drawImage(t, sx, sy, sw, sh, x + dx, y + dy, dw, dh);
  });
  const tex = new THREE.CanvasTexture(kanvas);
  tex.flipY = false; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter;
  return tex;
}

// ---- perakit bentuk ----
export class Cetakan {
  constructor() { this.grup = {}; }
  bagian(n) { return this.grup[n] || (this.grup[n] = { pos: [], nor: [], uv: [], kol: [], cat: [], idx: [] }); }
  // warna '*' = ikut warna cat, '*0.8' = warna cat yang digelapkan
  tambah(geo, warna, x = 0, y = 0, z = 0, o = {}) {
    const g = geo.clone();
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0)), new THREE.Vector3(1, 1, 1)));
    const b = this.bagian(o.grup || 'padat'), p = g.attributes.position, n = g.attributes.normal, mulai = b.pos.length / 3;
    const cat = warna[0] === '*' ? (parseFloat(warna.slice(1)) || 1) : 0, c = cat ? [cat, cat, cat] : rgb(warna);
    for (let i = 0; i < p.count; i++) {
      b.pos.push(p.getX(i), p.getY(i), p.getZ(i)); b.nor.push(n.getX(i), n.getY(i), n.getZ(i));
      b.uv.push(PUTIH[0], PUTIH[1]); b.kol.push(c[0], c[1], c[2]); b.cat.push(cat ? 1 : 0);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) b.idx.push(mulai + g.index.getX(i));
    else for (let i = 0; i < p.count; i++) b.idx.push(mulai + i);
    return this;
  }
  geometri(hexCat, nama = 'padat') {
    const b = this.grup[nama], w = rgb(hexCat), g = new THREE.BufferGeometry();
    const kol = b.kol.map((v, i) => (b.cat[Math.floor(i / 3)] ? v * w[i % 3] : v));
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(kol, 3));
    g.setIndex(b.idx);
    return g;
  }
}

export const kotak = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export function bulat(w, h, d, r, ry = r) { // kotak bersudut tumpul, gaya mainan (ry: tumpul tegak)
  const g = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal;
  const S = [w / 2, h / 2, d / 2], v = [0, 0, 0], a = [0, 0, 0];
  for (let i = 0; i < p.count; i++) {
    for (let k = 0; k < 3; k++) {
      const c = p.getComponent(i, k), s = Math.sign(c), dalam = S[k] - (k === 1 ? ry : r);
      a[k] = s * dalam; v[k] = Math.abs(c) > 0.4 ? s : 0;
    }
    const L = Math.hypot(...v) || 1;
    p.setXYZ(i, a[0] + v[0] / L * r, a[1] + v[1] / L * ry, a[2] + v[2] / L * r);
    n.setXYZ(i, v[0] / L, v[1] / L, v[2] / L);
  }
  return g;
}
export const tabung = (r1, r2, h, s = 10) => new THREE.CylinderGeometry(r1, r2, h, s);
export const bola = (r, w = 10, h = 7) => new THREE.SphereGeometry(r, w, h);
const gumpal = (r) => new THREE.IcosahedronGeometry(r, 1);
function baji() {
  const g = new THREE.BufferGeometry(), A = [0, 0, 1], B = [1, 0, 1], C = [1, 0, 0], D = [0, 0, 0], E = [0, 1, 0], F = [1, 1, 0];
  const s = Math.SQRT1_2, pos = [], nor = [];
  const sisi = (n, ...t) => t.forEach((q) => { pos.push(...q); nor.push(...n); });
  sisi([0, s, s], A, B, F, A, F, E); sisi([0, 0, -1], C, D, E, C, E, F); sisi([0, -1, 0], A, D, C, A, C, B);
  sisi([1, 0, 0], B, C, F); sisi([-1, 0, 0], D, A, E);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}

const alas = (c, w1, w2) => c.tambah(bulat(0.92, 0.1, 0.92, 0.04), w1, 0.5, 0.05, 0.5).tambah(tabung(0.32, 0.32, 0.02, 20), w2, 0.5, 0.11, 0.5);
// Tanda tanya timbul di dua sisi benda
const tanya = (c, y, dz, s, warna = '#ffffff') => { for (const q of [-1, 1]) for (const [x, h, w, t] of [[0, 0.36, 0.3, 0.1], [-0.17, 0.27, 0.1, 0.14], [0.17, 0.22, 0.1, 0.22], [0.06, 0.08, 0.2, 0.1], [0, -0.03, 0.1, 0.16], [0, -0.24, 0.12, 0.12]]) c.tambah(bulat(w * s, t * s, 0.06, 0.02), warna, 0.5 + q * x * s, y + h * s, 0.5 + q * dz); return c; };
// Semua bentuk memakai koordinat sel 0..1, menghadap +z.
// huruf A di sisi depan dan belakang
const hurufA = (c, y, z, u, w) => { for (const q of [-1, 1]) { for (const s of [-1, 1]) c.tambah(bulat(0.1 * u, 0.56 * u, 0.05, 0.02), w, 0.5 + s * 0.105 * u, y, 0.5 + q * z, { rz: s * 0.36 }); c.tambah(kotak(0.24 * u, 0.085 * u, 0.045), w, 0.5, y - 0.07 * u, 0.5 + q * z); } };
const EMAS = '#ffc93c', EMAS2 = '#dc9a2c', HATI = '#ff4f8b';
export const RAKIT = {
  11: (c) => c.tambah(baji(), '*'),
  12: (c) => c.tambah(kotak(1, 0.5, 1), '*', 0.5, 0.25, 0.5).tambah(kotak(1, 0.5, 0.5), '*', 0.5, 0.75, 0.25).tambah(kotak(1.01, 0.06, 0.04), '*0.8', 0.5, 0.47, 0.985).tambah(kotak(1.01, 0.06, 0.04), '*0.8', 0.5, 0.97, 0.485),
  13: (c) => c.tambah(kotak(1, 0.5, 1), '*', 0.5, 0.25, 0.5),
  14: (c) => c.tambah(tabung(0.2, 0.2, 1, 12), '*', 0.5, 0.5, 0.5),
  15: (c) => { for (const x of [0.17, 0.5, 0.83]) c.tambah(bulat(0.2, 1, 0.12, 0.05), '*', x, 0.5, 0.5); c.tambah(kotak(1, 0.1, 0.08), '*0.75', 0.5, 0.3, 0.42).tambah(kotak(1, 0.1, 0.08), '*0.75', 0.5, 0.7, 0.42); },
  20: (c) => c.tambah(tabung(0.14, 0.2, 1.4, 7), '#96592f', 0.5, 0.7, 0.5).tambah(gumpal(0.95), '*', 0.5, 2.1, 0.5).tambah(gumpal(0.6), '*1.15', 0.95, 2.55, 0.65).tambah(gumpal(0.62), '*0.85', 0.05, 1.75, 0.65).tambah(gumpal(0.55), '*0.92', 0.6, 1.8, -0.05),
  21: (c) => c.tambah(tabung(0.13, 0.17, 0.8, 7), '#7d4a28', 0.5, 0.4, 0.5).tambah(tabung(0, 0.95, 1.3, 8), '*0.85', 0.5, 1.35, 0.5).tambah(tabung(0, 0.75, 1.2, 8), '*', 0.5, 2.1, 0.5).tambah(tabung(0, 0.5, 1, 8), '*1.15', 0.5, 2.85, 0.5),
  22: (c) => {
    for (let i = 0; i < 5; i++) c.tambah(tabung(0.12, 0.15, 0.68, 7), i % 2 ? '#b98a52' : '#a87843', 0.5 + i * i * 0.012, 0.32 + i * 0.64, 0.5, { rz: -0.02 * i });
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * Math.PI * 2, X = 0.7;
      c.tambah(bulat(0.34, 0.07, 1, 0.03), i % 2 ? '*' : '*0.82', X + Math.sin(a) * 0.5, 3.32, 0.5 + Math.cos(a) * 0.5, { ry: a, rx: 0.05 });
    }
    for (const [x, z] of [[0.55, 0.65], [0.85, 0.6], [0.68, 0.34]]) c.tambah(bola(0.13, 8, 6), '#7a4a22', x, 3.12, z);
  },
  23: (c) => c.tambah(gumpal(0.42), '*', 0.45, 0.36, 0.5).tambah(gumpal(0.3), '*1.15', 0.75, 0.3, 0.6).tambah(gumpal(0.28), '*0.85', 0.25, 0.26, 0.68),
  24: (c) => { for (const [x, z, h] of [[0.5, 0.5, 0.5], [0.25, 0.68, 0.36], [0.74, 0.32, 0.38]]) { c.tambah(kotak(0.05, h, 0.05), '#3f9a35', x, h / 2, z).tambah(bulat(0.3, 0.1, 0.3, 0.05), '*', x, h, z).tambah(bulat(0.13, 0.12, 0.13, 0.05), '#ffe066', x, h + 0.05, z); } },
  25: (c) => c.tambah(gumpal(0.42), '*', 0.45, 0.28, 0.48).tambah(gumpal(0.25), '*0.85', 0.76, 0.16, 0.68),
  26: (c) => c.tambah(bulat(0.36, 0.14, 0.36, 0.05), '#2f3a56', 0.5, 0.07, 0.5).tambah(tabung(0.05, 0.07, 1.8, 8), '#2f3a56', 0.5, 0.95, 0.5).tambah(tabung(0.05, 0.27, 0.16, 8), '#2f3a56', 0.5, 2.3, 0.5).tambah(bola(0.21, 10, 8), '*', 0.5, 2.05, 0.5, { grup: 'nyala' }),
  27: (c) => {
    c.tambah(bulat(1.2, 0.48, 2.2, 0.14), '*', 0.5, 0.48, 0.5).tambah(bulat(1.02, 0.5, 1.1, 0.12), '#cdeefd', 0.5, 0.88, 0.35).tambah(bulat(1.06, 0.12, 1.02, 0.05), '*', 0.5, 1.14, 0.35);
    for (const x of [-0.08, 1.08]) for (const z of [-0.2, 1.2]) c.tambah(tabung(0.25, 0.25, 0.2, 12), '#2f3542', x, 0.25, z, { rz: Math.PI / 2 }).tambah(tabung(0.12, 0.12, 0.22, 10), '#dfe6ee', x, 0.25, z, { rz: Math.PI / 2 });
    for (const x of [0.1, 0.9]) c.tambah(bulat(0.2, 0.14, 0.06, 0.02), '#fff3b0', x, 0.52, 1.6).tambah(bulat(0.2, 0.12, 0.06, 0.02), '#c22d22', x, 0.52, -0.6);
  },
  28: (c) => { c.tambah(bulat(1, 0.1, 0.5, 0.03), '*', 0.5, 0.42, 0.5).tambah(bulat(1, 0.32, 0.08, 0.03), '*', 0.5, 0.74, 0.22); for (const x of [0.12, 0.88]) c.tambah(kotak(0.08, 0.4, 0.42), '#4a5468', x, 0.2, 0.5).tambah(kotak(0.06, 0.45, 0.05), '#4a5468', x, 0.6, 0.27); },
  29: (c) => c.tambah(bulat(0.84, 0.46, 0.66, 0.05), '*', 0.5, 0.23, 0.5).tambah(bulat(0.88, 0.28, 0.7, 0.1), '*0.85', 0.5, 0.6, 0.5).tambah(kotak(0.9, 0.05, 0.72), '#ffd02e', 0.5, 0.47, 0.5).tambah(bulat(0.18, 0.2, 0.08, 0.03), '#ffd02e', 0.5, 0.46, 0.86),
  30: (c) => {
    c.tambah(bulat(1.7, 0.16, 1.3, 0.05), EMAS2, 0.5, 0.08, 0.55).tambah(bulat(1.16, 0.3, 0.9, 0.05), EMAS, 0.5, 0.27, 0.58).tambah(bulat(1.02, 0.16, 0.84, 0.07), '*', 0.5, 0.46, 0.6)
      .tambah(bulat(1.36, 2.1, 0.2, 0.06), EMAS, 0.5, 1.4, 0.08).tambah(bulat(1.04, 1.6, 0.1, 0.045), '*', 0.5, 1.38, 0.19).tambah(bulat(0.84, 0.22, 0.24, 0.06), EMAS, 0.5, 2.52, 0.08).tambah(bola(0.12, 10, 8), '#2f74f2', 0.5, 2.5, 0.2);
    for (const [x, y] of [[0.26, 1], [0.74, 1], [0.5, 1.3], [0.26, 1.6], [0.74, 1.6], [0.5, 1.9]]) c.tambah(bola(0.05, 6, 5), EMAS, x, y, 0.24);
    for (const [x, w] of [[-0.3, '#35b24a'], [0, '#f04438'], [0.3, '#35b24a']]) c.tambah(tabung(0, 0.13, x ? 0.32 : 0.46, 6), EMAS, 0.5 + x, x ? 2.76 : 2.82, 0.08).tambah(bola(0.07, 8, 6), w, 0.5 + x, x ? 2.94 : 3.08, 0.08);
    for (const s of [-1, 1]) c.tambah(tabung(0.1, 0.12, 2.5, 8), EMAS2, 0.5 + s * 0.7, 1.3, 0.1).tambah(bola(0.16, 10, 8), EMAS, 0.5 + s * 0.7, 2.62, 0.1).tambah(bulat(0.2, 0.16, 0.86, 0.06), EMAS, 0.5 + s * 0.6, 0.88, 0.56).tambah(bulat(0.14, 0.06, 0.6, 0.025), '*', 0.5 + s * 0.6, 0.97, 0.54)
      .tambah(bulat(0.17, 0.72, 0.17, 0.05), EMAS2, 0.5 + s * 0.6, 0.48, 0.9).tambah(bola(0.13, 10, 8), EMAS, 0.5 + s * 0.6, 0.92, 1.02);
  },
  31: (c) => {
    const P = '#fff6ea'; c.tambah(bulat(1.56, 0.14, 1.24, 0.05), EMAS, 0.5, 0.07, 0.55).tambah(bulat(1.1, 0.3, 0.88, 0.07), P, 0.5, 0.27, 0.58).tambah(bulat(1, 0.16, 0.82, 0.07), '*', 0.5, 0.46, 0.6)
      .tambah(bulat(1.12, 1.3, 0.16, 0.05), P, 0.5, 1.02, 0.08).tambah(tabung(0.74, 0.74, 0.16, 22), P, 0.5, 1.68, 0.08, { rx: Math.PI / 2 }).tambah(tabung(0.56, 0.56, 0.1, 22), '*', 0.5, 1.68, 0.14, { rx: Math.PI / 2 }).tambah(bulat(0.86, 1.06, 0.08, 0.035), '*', 0.5, 1.05, 0.16);
    for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * Math.PI * 1.15; if (i !== 4) c.tambah(bola(0.085, 8, 6), EMAS, 0.5 + Math.sin(a) * 0.76, 1.68 + Math.cos(a) * 0.76, 0.1); }
    for (const s of [-1, 1]) c.tambah(bola(0.15, 10, 8), HATI, 0.5 + s * 0.1, 2.6, 0.1).tambah(bulat(0.16, 0.13, 0.84, 0.055), P, 0.5 + s * 0.575, 0.84, 0.56).tambah(tabung(0.06, 0.08, 0.74, 8), EMAS, 0.5 + s * 0.575, 0.45, 0.9).tambah(bola(0.11, 10, 8), EMAS, 0.5 + s * 0.575, 0.87, 1);
    c.tambah(kotak(0.25, 0.25, 0.2), HATI, 0.5, 2.5, 0.1, { rz: Math.PI / 4 });
  },
  32: (c) => {
    c.tambah(tabung(0.035, 0.035, 1.6, 6), '*0.85', 0.5, 1.2, 0.5).tambah(bola(0.17, 10, 8), '*', 0.5, 0.36, 0.5).tambah(bola(0.1, 8, 6), '*', 0.5, 1.12, 0.5).tambah(tabung(0, 0.1, 0.2, 6), '#cdeefd', 0.5, 0.13, 0.5, { rx: Math.PI });
    for (const [n, r, y] of [[10, 0.88, 0.42], [6, 0.44, 0.88]]) for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, x = 0.5 + Math.sin(a) * r, z = 0.5 + Math.cos(a) * r; if (i % 2 === 0) c.tambah(kotak(0.05, 0.05, r), '*0.85', 0.5 + Math.sin(a) * r / 2, y, 0.5 + Math.cos(a) * r / 2, { ry: a });
      c.tambah(kotak(2 * r * Math.sin(Math.PI / n) + 0.04, 0.09, 0.07), '*', 0.5 + Math.sin(a + Math.PI / n) * r * Math.cos(Math.PI / n), y, 0.5 + Math.cos(a + Math.PI / n) * r * Math.cos(Math.PI / n), { ry: a + Math.PI / n });
      c.tambah(tabung(0.05, 0.05, 0.2, 7), '#ffffff', x, y + 0.14, z).tambah(tabung(0, 0.065, 0.17, 7), '#ffe27a', x, y + 0.33, z, { grup: 'nyala' }).tambah(bola(0.05, 6, 5), '#cdeefd', x, y - 0.12, z);
    }
  },
  33: (c) => {
    c.tambah(tabung(0.045, 0.045, 1.04, 8), EMAS, 0.5, 1.9, 0.12, { rz: Math.PI / 2 }).tambah(kotak(0.86, 1.42, 0.05), '*', 0.5, 1.17, 0.1).tambah(kotak(0.86, 0.08, 0.07), EMAS, 0.5, 1.76, 0.1); for (const s of [-1, 1]) c.tambah(bola(0.08, 8, 6), EMAS, 0.5 + s * 0.52, 1.9, 0.12).tambah(kotak(0.3, 0.32, 0.05), '*', 0.5 + s * 0.28, 0.32, 0.1).tambah(kotak(0.3, 0.06, 0.07), EMAS, 0.5 + s * 0.28, 0.17, 0.1).tambah(kotak(0.04, 1.42, 0.06), EMAS, 0.5 + s * 0.41, 1.17, 0.1);
    c.tambah(kotak(0.44, 0.13, 0.04), EMAS, 0.5, 0.98, 0.14); for (const x of [-0.17, 0, 0.17]) c.tambah(kotak(0.13, 0.13, 0.04), EMAS, 0.5 + x, 1.1 + (x ? 0 : 0.04), 0.14, { rz: Math.PI / 4 }).tambah(bola(0.045, 6, 5), '#ffffff', 0.5 + x, 1.24 + (x ? 0 : 0.05), 0.14);
  },
  34: (c) => {
    const B = '#c3cede', G = '#8d9ab0'; c.tambah(bulat(0.92, 0.14, 0.92, 0.04), '#4a5468', 0.5, 0.07, 0.5).tambah(bulat(0.5, 0.52, 0.36, 0.11), B, 0.5, 0.92, 0.5).tambah(bulat(0.44, 0.1, 0.38, 0.04), EMAS, 0.5, 0.68, 0.5).tambah(kotak(0.08, 0.3, 0.03), '*', 0.5, 0.96, 0.685).tambah(kotak(0.24, 0.08, 0.03), '*', 0.5, 1, 0.685)
      .tambah(bulat(0.42, 0.44, 0.44, 0.13), B, 0.5, 1.4, 0.5).tambah(kotak(0.32, 0.06, 0.03), '#1b2340', 0.5, 1.45, 0.715).tambah(kotak(0.05, 0.3, 0.05), EMAS, 0.5, 1.4, 0.715).tambah(bulat(0.1, 0.26, 0.46, 0.045), '*', 0.5, 1.72, 0.42).tambah(tabung(0.03, 0.03, 2.1, 7), '#7d4a28', 0.94, 1.18, 0.62).tambah(tabung(0, 0.09, 0.32, 4), B, 0.94, 2.36, 0.62).tambah(kotak(0.24, 0.05, 0.06), EMAS, 0.94, 2.18, 0.62);
    for (const s of [-1, 1]) c.tambah(bulat(0.2, 0.46, 0.24, 0.06), G, 0.5 + s * 0.13, 0.4, 0.5).tambah(bulat(0.21, 0.12, 0.32, 0.05), B, 0.5 + s * 0.13, 0.2, 0.54).tambah(bola(0.16, 9, 7), B, 0.5 + s * 0.31, 1.1, 0.5).tambah(bulat(0.15, 0.38, 0.17, 0.06), G, 0.5 + s * 0.36, 0.86, s > 0 ? 0.56 : 0.5, { rx: s > 0 ? -0.35 : 0, rz: s * 0.12 });
  },
  35: (c) => { c.tambah(bulat(1, 0.14, 1, 0.02), '#a8703f', 0.5, 0.93, 0.5).tambah(kotak(0.72, 0.012, 1.001), '*', 0.5, 1.002, 0.5); for (const x of [0.14, 0.86]) for (const z of [0.14, 0.86]) c.tambah(bulat(0.14, 0.88, 0.14, 0.03), '#7d4a28', x, 0.44, z); },
  36: (c) => {
    c.tambah(tabung(0.46, 0.3, 0.06, 18), EMAS, 0.5, 0.03, 0.5); let y = 0.06; for (const [r, h] of [[0.4, 0.26], [0.29, 0.22], [0.18, 0.18]]) { c.tambah(tabung(r, r, h, 18), '*', 0.5, y + h / 2, 0.5).tambah(tabung(r + 0.02, r + 0.02, 0.05, 18), '#ffffff', 0.5, y + h - 0.02, 0.5); for (let i = 0; i < 8; i++) c.tambah(bola(0.035, 6, 4), i % 2 ? '#ffffff' : '#f04438', 0.5 + Math.sin(i * Math.PI / 4) * r, y + h + 0.015, 0.5 + Math.cos(i * Math.PI / 4) * r); y += h; }
    c.tambah(tabung(0.1, 0.08, 0.08, 10), EMAS, 0.5, y + 0.05, 0.5); for (let i = 0; i < 5; i++) c.tambah(tabung(0, 0.035, 0.1, 5), EMAS, 0.5 + Math.sin(i * 1.257) * 0.08, y + 0.13, 0.5 + Math.cos(i * 1.257) * 0.08);
  },
  37: (c) => {
    c.tambah(kotak(1, 2, 0.05), '*0.7', 0.5, 1, 0.03); for (const x of [0.03, 0.97]) c.tambah(kotak(0.06, 2, 0.48), '*', x, 1, 0.25); for (const y of [0.04, 0.52, 1, 1.48, 1.96]) c.tambah(kotak(0.98, 0.07, 0.48), '*', 0.5, y, 0.25);
    const W = ['#e0322f', '#2f74f2', '#ffd02e', '#35b24a', '#8a55ee', '#f6dfb3', '#1fc4b0', '#ff8a1f']; for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { const h = 0.28 + ((i * 7 + r * 5) % 4) * 0.035; c.tambah(kotak(0.11, h, 0.3), W[(i * 3 + r * 5) % 8], 0.16 + i * 0.136, 0.08 + r * 0.48 + h / 2, 0.25, { rz: (i + r) % 5 === 4 ? 0.12 : 0 }); }
  },
  40: (c) => alas(c, '*', '#ffffff').tambah(tabung(0, 0.2, 0.32, 3), '*', 0.5, 0.13, 0.56, { rx: Math.PI / 2 }),
  41: (c) => {
    alas(c, '*', '#ffffff');
    for (const x of [0.08, 0.92]) c.tambah(tabung(0.05, 0.05, 1.7, 8), '#f3f6fb', x, 0.9, 0.5);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) c.tambah(kotak(0.14, 0.14, 0.05), (i + j) % 2 ? '#2f3542' : '#ffffff', 0.15 + i * 0.14, 1.34 + j * 0.14, 0.5);
  },
  42: (c) => alas(c, '*', '#ffffff').tambah(tabung(0.04, 0.04, 1.4, 8), '#f3f6fb', 0.2, 0.8, 0.5).tambah(bulat(0.55, 0.38, 0.05, 0.02), '*', 0.5, 1.28, 0.5),
  43: (c) => c.tambah(tabung(0.34, 0.34, 0.12, 18), '*', 0.5, 0.5, 0.5, { rx: Math.PI / 2 }).tambah(tabung(0.25, 0.25, 0.14, 18), '*1.35', 0.5, 0.5, 0.5, { rx: Math.PI / 2 }).tambah(kotak(0.08, 0.26, 0.16), '*0.75', 0.5, 0.5, 0.5),
  45: (c) => { c.tambah(bulat(0.94, 0.12, 0.94, 0.05), '*', 0.5, 0.38, 0.5).tambah(tabung(0.36, 0.36, 0.03, 20), '#ffffff', 0.5, 0.45, 0.5).tambah(tabung(0.2, 0.2, 0.04, 16), '*', 0.5, 0.455, 0.5); for (const [x, z] of [[0.14, 0.14], [0.86, 0.14], [0.14, 0.86], [0.86, 0.86]]) c.tambah(tabung(0.06, 0.06, 0.34, 8), '#4a5468', x, 0.17, z); },
  46: (c) => c.tambah(bulat(0.98, 1.96, 0.18, 0.05), '*', 0.5, 0.98, 0.5).tambah(bulat(0.7, 0.7, 0.22, 0.04), '*1.25', 0.5, 1.45, 0.5).tambah(bulat(0.7, 0.7, 0.22, 0.04), '*1.25', 0.5, 0.55, 0.5).tambah(bola(0.07, 8, 6), '#ffd02e', 0.85, 1, 0.63).tambah(bola(0.07, 8, 6), '#ffd02e', 0.85, 1, 0.37),
  47: (c) => {
    c.tambah(bulat(0.76, 0.66, 0.7, 0.22), '*', 0.5, 0.42, 0.5);
    for (const s of [-1, 1]) {
      c.tambah(bola(0.13, 10, 8), '#ffffff', 0.5 + s * 0.17, 0.52, 0.82).tambah(bola(0.065, 8, 6), '#1b2340', 0.5 + s * 0.15, 0.5, 0.93)
        .tambah(tabung(0, 0.09, 0.24, 6), '#fff0c4', 0.5 + s * 0.26, 0.82, 0.5, { rz: -s * 0.45 }).tambah(bulat(0.24, 0.14, 0.32, 0.06), '*0.7', 0.5 + s * 0.2, 0.07, 0.54)
        .tambah(kotak(0.2, 0.05, 0.05), '*0.5', 0.5 + s * 0.17, 0.67, 0.86, { rz: s * 0.4 });
    }
    c.tambah(kotak(0.07, 0.09, 0.03), '#ffffff', 0.43, 0.27, 0.86).tambah(kotak(0.07, 0.09, 0.03), '#ffffff', 0.57, 0.27, 0.86);
  },
  48: (c) => c.tambah(bulat(0.84, 0.08, 0.84, 0.03), '#4a5468', 0.5, 0.04, 0.5).tambah(tabung(0.29, 0.31, 0.2, 18), '*', 0.5, 0.14, 0.5).tambah(tabung(0.22, 0.22, 0.02, 18), '*1.3', 0.5, 0.25, 0.5),
  49: (c) => {
    c.tambah(bulat(1, 1, 1, 0.1), '*', 0.5, 0.5, 0.5);
    for (const [x, y, z, w, h, d] of [[0.5, 0.5, 1, 1, 1, 0], [0.5, 0.5, 0, 1, 1, 0], [0.5, 1, 0.5, 1, 0, 1], [1, 0.5, 0.5, 0, 1, 1], [0, 0.5, 0.5, 0, 1, 1]]) {
      const u = (s) => new THREE.BoxGeometry(w ? s : 0.03, h ? s : 0.03, d ? s : 0.03), o = w && h ? { rz: Math.PI / 4 } : w ? { ry: Math.PI / 4 } : { rx: Math.PI / 4 };
      c.tambah(u(0.42), '#ffffff', x, y, z).tambah(u(0.42), '#ffffff', x, y, z, o);
    }
  },
  50: (c) => {
    c.tambah(bulat(0.98, 0.98, 0.98, 0.06), '*', 0.5, 0.5, 0.5);
    for (const [x, z, l, r] of [[0.36, 0.4, 0.5, 0.6], [0.62, 0.34, 0.36, -0.7], [0.6, 0.64, 0.48, 0.9], [0.3, 0.74, 0.3, -0.4]]) c.tambah(kotak(l, 0.02, 0.045), '*0.4', x, 0.985, z, { ry: r });
    for (const z of [0.01, 0.99]) for (const [x, y, l, r] of [[0.4, 0.62, 0.5, 0.7], [0.62, 0.36, 0.42, -0.6]]) c.tambah(kotak(l, 0.045, 0.02), '*0.45', x, y, z, { rz: r });
    for (const x of [0.01, 0.99]) for (const [z, y, l, r] of [[0.4, 0.4, 0.5, 0.7], [0.62, 0.66, 0.42, -0.6]]) c.tambah(kotak(0.02, 0.045, l), '*0.45', x, y, z, { rx: r });
  },
  51: (c) => { c.tambah(bulat(0.96, 0.08, 0.96, 0.03), '*', 0.5, 0.04, 0.5); for (const z of [0.3, 0.6]) for (const s of [-1, 1]) c.tambah(kotak(0.42, 0.03, 0.13), '#ffffff', 0.5 + s * 0.14, 0.085, z, { ry: s * 0.75 }); },
  53: (c) => {
    c.tambah(bulat(0.99, 1.97, 0.3, 0.05), '*', 0.5, 0.99, 0.5);
    for (const y of [0.16, 1.84]) c.tambah(bulat(1, 0.18, 0.38, 0.04), '*0.72', 0.5, y, 0.5);
    for (const q of [-1, 1]) c.tambah(tabung(0.41, 0.41, 0.04, 24), '#ffffff', 0.5, 1.02, 0.5 + q * 0.16, { rx: Math.PI / 2 });
    tanya(c, 0.95, 0.2, 1.05, '*0.8');
  },
  54: (c) => {
    c.tambah(bulat(0.84, 0.5, 0.7, 0.05), '*', 0.5, 0.25, 0.5).tambah(bulat(0.88, 0.32, 0.76, 0.12), '*1.2', 0.5, 0.66, 0.5).tambah(kotak(0.9, 0.06, 0.78), '#ffd02e', 0.5, 0.5, 0.5);
    for (const x of [0.14, 0.86]) c.tambah(bulat(0.09, 0.84, 0.8, 0.03), '#ffd02e', x, 0.42, 0.5);
    tanya(c, 0.4, 0.39, 0.82);
  },
  55: (c) => {
    c.tambah(bulat(0.99, 1.97, 0.3, 0.05), '*', 0.5, 0.99, 0.5);
    for (const y of [0.16, 1.84]) c.tambah(bulat(1, 0.18, 0.38, 0.04), '*0.72', 0.5, y, 0.5);
    for (const q of [-1, 1]) c.tambah(tabung(0.41, 0.41, 0.04, 24), '#ffffff', 0.5, 1.02, 0.5 + q * 0.16, { rx: Math.PI / 2 });
    hurufA(c, 1.02, 0.2, 1, '*0.8');
  },
  56: (c) => {
    c.tambah(bulat(0.84, 0.5, 0.7, 0.05), '*', 0.5, 0.25, 0.5).tambah(bulat(0.88, 0.32, 0.76, 0.12), '*1.2', 0.5, 0.66, 0.5).tambah(kotak(0.9, 0.06, 0.78), '#ffd02e', 0.5, 0.5, 0.5);
    for (const x of [0.14, 0.86]) c.tambah(bulat(0.09, 0.84, 0.8, 0.03), '#ffd02e', x, 0.42, 0.5);
    hurufA(c, 0.43, 0.39, 0.8, '#ffffff');
  },
  52: (c) => {
    c.tambah(bulat(0.6, 0.52, 0.54, 0.17), '#e7a878', 0.5, 1.2, 0.5).tambah(bulat(0.66, 0.24, 0.6, 0.11), '#7a4526', 0.5, 1.42, 0.47).tambah(bulat(0.64, 0.4, 0.2, 0.09), '#7a4526', 0.5, 1.24, 0.27)
      .tambah(bulat(0.46, 0.46, 0.3, 0.1), '*', 0.5, 0.72, 0.5).tambah(kotak(0.1, 0.035, 0.03), '#8a3b30', 0.5, 1.03, 0.762).tambah(kotak(0.065, 0.035, 0.03), '#8a3b30', 0.57, 1.048, 0.761, { rz: 0.7 }).tambah(kotak(0.065, 0.035, 0.03), '#8a3b30', 0.43, 1.048, 0.761, { rz: -0.7 });
    for (const s of [-1, 1]) c.tambah(bulat(0.09, 0.13, 0.04, 0.015), '#1b2340', 0.5 + s * 0.14, 1.19, 0.77).tambah(bulat(0.15, 0.4, 0.16, 0.06), '*0.85', 0.5 + s * 0.3, 0.74, 0.5, { rz: s * 0.18 }).tambah(bulat(0.2, 0.46, 0.22, 0.06), '#3d4a6b', 0.5 + s * 0.12, 0.28, 0.5).tambah(bulat(0.21, 0.13, 0.29, 0.05), '#ffffff', 0.5 + s * 0.12, 0.065, 0.54);
  },
};
export function gembok() { // tanda di pintu yang masih terkunci
  const c = new Cetakan();
  for (const s of [-1, 1]) c.tambah(bulat(0.34, 0.28, 0.08, 0.03), '#ffc92e', 0, 0, s * 0.16).tambah(kotak(0.06, 0.12, 0.1), '#7a5200', 0, 0, s * 0.17).tambah(kotak(0.05, 0.18, 0.05), '#dfe6ee', -0.1, 0.2, s * 0.16).tambah(kotak(0.05, 0.18, 0.05), '#dfe6ee', 0.1, 0.2, s * 0.16).tambah(kotak(0.25, 0.05, 0.05), '#dfe6ee', 0, 0.3, s * 0.16);
  return c.geometri('#ffffff');
}
export const MODEL = [];
export function siapkanModel() { for (const id of Object.keys(RAKIT)) { const c = new Cetakan(); RAKIT[id](c); MODEL[id] = c; } }
