// Semua bentuk 3D dibuat dari kode. Rakit menggabung banyak bagian jadi satu geometri supaya ringan digambar.
import * as T from '../lib/three.min.js';

const PI = Math.PI, W = new T.Color(), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), V = new T.Vector3(), S = new T.Vector3();

// Balok bersudut tumpul
export function kotak(w, h, d, r = 0.05) {
  r = Math.min(r, w / 2, h / 2, d / 2); const g = new T.BoxGeometry(1, 1, 1, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal, b = [w / 2 - r, h / 2 - r, d / 2 - r];
  for (let i = 0; i < p.count; i++) {
    V.fromBufferAttribute(p, i); const t = [Math.sign(V.x), Math.sign(V.y), Math.sign(V.z)];
    V.set(V.x - t[0] / 6, V.y - t[1] / 6, V.z - t[2] / 6).normalize(); n.setXYZ(i, V.x, V.y, V.z);
    p.setXYZ(i, b[0] * t[0] + V.x * r, b[1] * t[1] + V.y * r, b[2] * t[2] + V.z * r);
  }
  return g;
}
export const tabung = (a, b, h, n = 14) => new T.CylinderGeometry(a, b, h, n);
export const bola = (r, n = 14) => new T.SphereGeometry(r, n, Math.round(n * 0.7));
export const batu = (r, d = 0) => new T.IcosahedronGeometry(r, d);
export const kerucut = (r, h, n = 7) => new T.ConeGeometry(r, h, n);
export const cincin = (r, t, n = 24, busur = PI * 2) => new T.TorusGeometry(r, t, 7, n, busur);
export const kapsul = (r, h) => new T.CapsuleGeometry(r, h, 4, 10);

export class Rakit {
  constructor() { this.pos = []; this.nor = []; this.kol = []; this.idx = []; }
  // o: p posisi, r putaran, s skala, gelap: seberapa gelap bagian bawahnya (bayangan palsu)
  t(g, warna, x = 0, y = 0, z = 0, o = {}) {
    const [rx = 0, ry = 0, rz = 0] = o.r || [], s = o.s ?? 1, [sx, sy, sz] = Array.isArray(s) ? s : [s, s, s];
    M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz));
    const p = g.attributes.position, n = g.attributes.normal, awal = this.pos.length / 3; W.set(warna);
    g.computeBoundingBox(); const lo = g.boundingBox.min.y, ti = Math.max(1e-6, g.boundingBox.max.y - lo), gelap = o.gelap || 0;
    const v = new T.Vector3(), nn = new T.Vector3(), balik = new T.Vector3(1 / sx, 1 / sy, 1 / sz);
    for (let i = 0; i < p.count; i++) {
      const k = 1 - gelap * (1 - (p.getY(i) - lo) / ti);
      v.fromBufferAttribute(p, i).applyMatrix4(M); nn.fromBufferAttribute(n, i).multiply(balik).applyQuaternion(Q).normalize();
      this.pos.push(v.x, v.y, v.z); this.nor.push(nn.x, nn.y, nn.z); this.kol.push(W.r * k, W.g * k, W.b * k);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.idx.push(awal + g.index.getX(i)); else for (let i = 0; i < p.count; i++) this.idx.push(awal + i);
    return this;
  }
  jadi() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.kol, 3));
    g.setIndex(this.idx); g.computeBoundingSphere(); return g;
  }
}
export function pengacak(a) { return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }

// ---- tanaman ----
const HIJAU = ['#5fae3c', '#74c247', '#4a9636', '#8ad152'];
function daun(r, w, x, y, z, arah, naik, pj, lb) { // satu daun yang mencuat dari pangkal (x,y,z)
  const c = Math.cos(naik), px = x + Math.cos(arah) * c * pj / 2, pz = z - Math.sin(arah) * c * pj / 2, py = y + Math.sin(naik) * pj / 2;
  r.t(batu(0.5, 1), w, px, py, pz, { r: [0, arah, naik], s: [pj, 0.035, lb], gelap: 0.2 });
}
function rimbun(r, a, x, y, z, u, n) { for (let i = 0; i < n; i++) r.t(batu(u * (0.6 + a() * 0.4), 1), HIJAU[Math.floor(a() * 4)], x + (a() - 0.5) * u * 1.5, y + (a() - 0.3) * u, z + (a() - 0.5) * u * 1.5, { r: [a() * 3, a() * 3, 0], gelap: 0.35 }); }

const TUMBUH = {
  bayam(r, f, siap, a) { const n = 5 + Math.round(f * 6); for (let i = 0; i < n; i++) daun(r, HIJAU[i % 4], 0, 0.03, 0, i * 2.4, i < n / 2 ? 0.45 : 0.95, 0.2 + f * 0.28 + a() * 0.06, 0.12 + f * 0.13); if (siap) r.t(batu(0.09, 1), '#a6e36a', 0, 0.24, 0); },
  cabai(r, f, siap, a) {
    const h = 0.14 + f * 0.3; r.t(tabung(0.025, 0.035, h), '#5b7f3a', 0, h / 2, 0); rimbun(r, a, 0, h, 0, 0.09 + f * 0.11, 3 + Math.round(f * 4)); if (f > 0.4) for (let i = 0; i < 5; i++) rimbun(r, a, Math.cos(i * 1.26) * 0.2 * f, h * 0.75, Math.sin(i * 1.26) * 0.2 * f, 0.1 * f + 0.02, 2);
    if (siap) for (let i = 0; i < 7; i++) { const s = i * 0.9; r.t(kerucut(0.042, 0.2, 6), i % 3 ? '#e5301f' : '#c91c18', Math.cos(s) * 0.34, h - 0.06 + (i % 3) * 0.09, Math.sin(s) * 0.34, { r: [PI - 0.25, s, 0.2] }); }
    else if (f > 0.7) for (let i = 0; i < 4; i++) r.t(batu(0.035), '#fff6e0', Math.cos(i * 1.6) * 0.24, h + 0.08, Math.sin(i * 1.6) * 0.24);
  },
  tomat(r, f, siap, a) {
    const h = 0.25 + f * 0.6; if (f > 0.3) r.t(tabung(0.022, 0.022, 1.05, 6), '#c49a62', 0.05, 0.5, -0.03);
    r.t(tabung(0.025, 0.04, h), '#5b7f3a', 0, h / 2, 0); for (let i = 0; i < 1 + f * 3; i++) rimbun(r, a, 0, 0.2 + i * 0.21 * (0.5 + f / 2), 0, 0.11 + f * 0.1, 3);
    if (siap) for (let i = 0; i < 7; i++) { const s = i * 1.3 + 0.4; r.t(bola(0.085, 9), i % 4 === 3 ? '#ff8a3c' : '#e8382b', Math.cos(s) * 0.25, 0.2 + (i % 4) * 0.18, Math.sin(s) * 0.25); }
    else if (f > 0.7) for (let i = 0; i < 4; i++) r.t(batu(0.035), '#ffe04a', Math.cos(i * 1.5) * 0.25, 0.35 + i * 0.12, Math.sin(i * 1.5) * 0.25);
  },
  jagung(r, f, siap, a) {
    const h = 0.25 + f * 1.05; r.t(tabung(0.03, 0.045, h), '#78b04a', 0, h / 2, 0);
    for (let i = 0; i < 3 + f * 6; i++) daun(r, HIJAU[i % 4], 0, 0.08 + i * h / 10, 0, i * 2.5, 0.75 - i * 0.03, 0.26 + f * 0.24, 0.08 + f * 0.03);
    if (f > 0.7) for (let i = 0; i < 5; i++) r.t(kerucut(0.018, 0.22, 4), '#e8c96a', Math.cos(i * 1.26) * 0.05, h + 0.07, Math.sin(i * 1.26) * 0.05, { r: [Math.sin(i * 1.26) * 0.5, 0, -Math.cos(i * 1.26) * 0.5] });
    if (siap) for (const [s, y] of [[0.6, 0.62], [3.6, 0.82]]) { const x = Math.cos(s) * 0.11, z = Math.sin(s) * 0.11; r.t(kapsul(0.07, 0.19), '#ffcf33', x, y, z, { r: [z * 3, 0, -x * 3] }).t(kerucut(0.1, 0.2, 6), '#8fc95a', x * 0.8, y - 0.11, z * 0.8, { r: [PI + z * 3, 0, -x * 3] }); }
  },
  semangka(r, f, siap, a) {
    const n = 3 + Math.round(f * 7); for (let i = 0; i < n; i++) { const s = i * 2.4, j = 0.1 + f * 0.3 * (i / n + 0.3); daun(r, HIJAU[i % 4], Math.cos(s) * j, 0.05, Math.sin(s) * j, s, 0.35, 0.17 + f * 0.12, 0.15 + f * 0.1); }
    if (siap) { r.t(bola(0.31, 16), '#2f8f3e', 0, 0.27, 0, { s: [1.12, 0.92, 1], gelap: 0.25 }); for (let i = 0; i < 6; i++) r.t(cincin(0.302, 0.02, 14, PI), '#a5dc6b', 0, 0.27, 0, { r: [0, i * PI / 6, 0], s: [1.12, 0.95, 1] }); r.t(tabung(0.018, 0.025, 0.12, 5), '#6b8f3a', 0, 0.6, 0, { r: [0.3, 0, 0.2] }); }
    else if (f > 0.7) r.t(bola(0.13, 10), '#7cc45a', 0.05, 0.12, 0.08);
  },
};
const gudang = new Map(), simpanan = (kunci, buat) => { if (!gudang.has(kunci)) { const r = new Rakit(); buat(r); gudang.set(kunci, r.jadi()); } return gudang.get(kunci); };
// tahap 0 = baru ditanam, 1..3 = tumbuh, 4 = siap panen
export const geoTanaman = (id, tahap) => simpanan(id + tahap, (r) => {
  if (tahap === 0) { r.t(batu(0.09, 1), '#6b4a30', 0, 0.02, 0, { s: [1.5, 0.6, 1.5] }); daun(r, '#9ade5c', 0, 0.05, 0, 0.5, 0.8, 0.13, 0.07); daun(r, '#86cf4c', 0, 0.05, 0, 3.6, 0.8, 0.13, 0.07); return; }
  TUMBUH[id](r, [0, 0.2, 0.55, 1, 1][tahap], tahap === 4, pengacak(id.length * 77 + 5));
});
// Hasil panen lepas, untuk ikon
const RUPA_IKAN = { nila: ['#8fa9b5', '#dfe9ea', 0.85], lele: ['#4d4a5c', '#b9b3bd', 0.62], gurame: ['#e0954a', '#ffe0a8', 1.15] };
// Ikan menghadap +x. rebah: untuk disajikan di piring
function ikan(r, id, x, y, z, k = 1, rebah = false) {
  const [w, p, t] = RUPA_IKAN[id], sk = (a, b, c) => (rebah ? [a, c, b] : [a, b, c]), sirip = (dx, dy, u, rz) => r.t(kerucut(0.09 * k, u * k, 5), w, x + dx * k, y + (rebah ? 0.02 : dy * k), z + (rebah ? -dy * k : 0), { r: rebah ? [-PI / 2, 0, rz] : [0, 0, rz], s: rebah ? [1, 1, 0.3] : [1, 1, 0.3] });
  r.t(bola(0.2 * k, 16), w, x, y, z, { s: sk(id === 'lele' ? 1.75 : 1.45, t, 0.5), gelap: rebah ? 0 : 0.1 }).t(bola(0.17 * k, 14), p, x + 0.03 * k, y - (rebah ? 0 : 0.045 * k), z + (rebah ? 0.045 * k : 0), { s: sk(1.35, t * 0.86, 0.56) });
  sirip(-0.36, 0.06, 0.24, PI / 2 - 2.6 + PI); sirip(-0.36, -0.06, 0.24, PI / 2 - 0.55 + PI); sirip(-0.02, 0.2 * t, 0.16, 0.5); sirip(0.02, -0.19 * t, 0.12, PI - 0.5);
  for (const q of rebah ? [1] : [-1, 1]) r.t(bola(0.03 * k, 8), '#ffffff', x + 0.2 * k, y + (rebah ? 0.08 : 0.03) * k, z + (rebah ? -0.03 : q * 0.075) * k).t(bola(0.017 * k, 6), '#221d2b', x + 0.213 * k, y + (rebah ? 0.1 : 0.03) * k, z + (rebah ? -0.03 : q * 0.098) * k);
  if (id === 'lele') for (const q of [-1, 1]) for (const e of [0.35, -0.25]) r.t(tabung(0.006 * k, 0.01 * k, 0.24 * k, 4), '#2d2a38', x + 0.4 * k, y + (rebah ? 0.02 : e * 0.12 * k), z + q * 0.08 * k, { r: [q * 0.6, 0, -PI / 2 + e] });
  if (id !== 'lele') for (let i = 0; i < 3; i++) r.t(cincin(0.1 * k, 0.008 * k, 8, 1.4), id === 'nila' ? '#6f8996' : '#b96a2c', x - (0.02 + i * 0.07) * k, y + (rebah ? 0.09 * k : 0), z + (rebah ? 0 : 0.1 * k), { r: rebah ? [PI / 2, 0, -0.7] : [0, 0, -0.7] });
}
export const geoHasil = (id) => (id === 'bayam' ? geoTanaman('bayam', 4) : simpanan('hasil' + id, (r) => {
  if (id === 'cabai') for (const [ox, lt, w] of [[-0.09, 0.25, '#d81f1a'], [0.1, -0.2, '#ef3325']]) { for (let i = 0; i < 7; i++) { const t = i / 6; r.t(bola(0.062 * (1 - t * 0.82), 9), w, ox + Math.sin(t * 1.5) * 0.15 * Math.sign(lt), 0.46 - t * 0.44, lt * 0.2, { s: [1, 1.9, 1] }); } r.t(bola(0.066, 9), '#4a9636', ox, 0.52, lt * 0.2, { s: [1, 0.6, 1] }).t(tabung(0.014, 0.02, 0.14, 6), '#5fae3c', ox - 0.02, 0.6, lt * 0.2, { r: [0, 0, 0.25] }); }
  if (id === 'tomat') { r.t(bola(0.25, 20), '#e8382b', 0, 0.23, 0, { s: [1.08, 0.9, 1.08], gelap: 0.2 }); for (let i = 0; i < 5; i++) daun(r, '#5fae3c', 0, 0.45, 0, i * 1.26, 0.1, 0.2, 0.08); r.t(tabung(0.018, 0.022, 0.12, 6), '#4a9636', 0, 0.5, 0); }
  if (id === 'jagung') { r.t(kapsul(0.115, 0.36), '#f2b41c', 0, 0.36, 0); for (let b = 0; b < 9; b++) for (let i = 0; i < 10; i++) { const s = (i + (b % 2) / 2) * 0.628; r.t(batu(0.034, 1), '#ffd84a', Math.cos(s) * 0.11, 0.2 + b * 0.042, Math.sin(s) * 0.11); } for (let i = 0; i < 4; i++) r.t(kerucut(0.13, 0.42, 5), HIJAU[i], Math.cos(i * 1.57 + 0.6) * 0.1, 0.13, Math.sin(i * 1.57 + 0.6) * 0.1, { s: [0.9, 1, 0.9], r: [Math.sin(i * 1.57 + 0.6) * 0.35, 0, -Math.cos(i * 1.57 + 0.6) * 0.35] }); }
  if (RUPA_IKAN[id]) ikan(r, id, 0, 0.25, 0);
  if (id === 'telur') r.t(bola(0.2, 18), '#f3d9b8', -0.13, 0.22, 0, { s: [1, 1.28, 1], gelap: 0.15 }).t(bola(0.2, 18), '#fff3e2', 0.17, 0.2, 0.12, { s: [1, 1.22, 1], r: [0, 0, -0.35], gelap: 0.15 });
  if (id === 'susu') r.t(tabung(0.18, 0.2, 0.46, 20), '#fbfaf5', 0, 0.24, 0, { gelap: 0.12 }).t(tabung(0.1, 0.18, 0.12, 18), '#fbfaf5', 0, 0.53, 0).t(tabung(0.115, 0.115, 0.09, 16), '#ee8840', 0, 0.63, 0).t(tabung(0.203, 0.208, 0.18, 20), '#7cc4d8', 0, 0.25, 0).t(bola(0.05, 10), '#ffffff', 0, 0.26, 0.19, { s: [1, 1.3, 0.4] });
  if (id === 'jeruk') { r.t(bola(0.24, 18), '#ff9a2c', -0.07, 0.24, 0, { gelap: 0.2 }).t(tabung(0.02, 0.02, 0.07, 6), '#4a9636', -0.07, 0.49, 0); daun(r, '#5fae3c', -0.07, 0.48, 0, 0.6, 0.1, 0.24, 0.1); r.t(bola(0.16, 16), '#ffae45', 0.24, 0.16, 0.14, { gelap: 0.2 }); }
  if (id === 'semangka') { r.t(bola(0.31, 20), '#2f8f3e', 0, 0.28, 0, { s: [1.12, 0.92, 1], gelap: 0.25 }); for (let i = 0; i < 6; i++) r.t(cincin(0.302, 0.02, 16, PI), '#a5dc6b', 0, 0.28, 0, { r: [0, i * PI / 6, 0], s: [1.12, 0.95, 1] }); r.t(tabung(0.018, 0.025, 0.12, 5), '#6b8f3a', 0, 0.6, 0, { r: [0.3, 0, 0.2] }); }
}));
// Masakan di mangkuk atau piring, untuk ikon dan meja makan
const KUAH = { sup_bayam: '#7fae3c', tumis_pedas: '#5a8f34', mi_alga: '#6fbf4a', sup_tomat: '#e2532f', jagung_bakar: '#8a5a36', sayur_kebun: '#c98a3a', es_semangka: '#ffd9dc', telur_dadar: '#f6e7c4', sup_krim: '#fbe9ae', nila_bakar: '#e9e3d6', pecel_lele: '#e9e3d6', gurame_asam: '#d9512c' };
export const geoMasakan = (id) => simpanan('masakan' + id, (r) => {
  const a = pengacak(id.length * 31 + 7), sebar = (n, f) => { for (let i = 0; i < n; i++) { const s = a() * 6.3, j = Math.sqrt(a()) * 0.2; f(Math.cos(s) * j, Math.sin(s) * j, i); } }, putih = id === 'jagung_bakar' ? '#e9e3d6' : ['#2f8f8a', '#ee8840', '#f4efe6'][id.length % 3];
  r.t(tabung(0.33, 0.17, 0.2, 24), putih, 0, 0.12, 0, { gelap: 0.2 }).t(cincin(0.325, 0.022, 28), '#fff6e4', 0, 0.22, 0, { r: [PI / 2, 0, 0] }).t(tabung(0.3, 0.3, 0.02, 24), KUAH[id], 0, 0.215, 0);
  if (/bayam|tumis|sayur|tomat/.test(id)) sebar(9, (x, z, i) => r.t(batu(0.075, 1), HIJAU[i % 4], x, 0.24, z, { s: [1.3, 0.35, 0.8], r: [a() - 0.5, a() * 3, a() - 0.5] }));
  if (/pedas|mi_/.test(id)) sebar(6, (x, z) => r.t(cincin(0.04, 0.016, 8), '#e02a1e', x, 0.27, z, { r: [PI / 2 + a() - 0.5, a(), 0] }));
  if (id === 'mi_alga') for (let i = 0; i < 8; i++) r.t(cincin(0.08 + i * 0.022, 0.014, 18, PI * 1.6), i % 2 ? '#a9d85a' : '#86c440', (a() - 0.5) * 0.08, 0.24 + i % 3 * 0.012, (a() - 0.5) * 0.08, { r: [PI / 2, 0, a() * 6] });
  if (/tomat|sayur/.test(id)) sebar(5, (x, z) => r.t(bola(0.06, 10), '#e8382b', x, 0.25, z, { s: [1, 0.7, 1] }));
  if (id === 'sayur_kebun') sebar(14, (x, z) => r.t(batu(0.028, 1), '#ffd84a', x, 0.29, z));
  if (id === 'jagung_bakar') for (const q of [-0.09, 0.09]) { r.t(kapsul(0.08, 0.36), '#f2b41c', q, 0.3, 0, { r: [PI / 2, 0, 0.2] }); for (let i = 0; i < 16; i++) r.t(batu(0.027, 1), i % 5 ? '#ffd84a' : '#8a4a1c', q + (i % 3 - 1) * 0.045, 0.365 - Math.abs(i % 3 - 1) * 0.02, -0.17 + Math.floor(i / 3) * 0.07); }
  if (id === 'telur_dadar') { r.t(bola(0.25, 18), '#ffc93d', 0, 0.23, 0, { s: [1.05, 0.22, 0.85] }).t(bola(0.12, 12), '#ffde7a', 0.05, 0.27, 0.02, { s: [1.3, 0.25, 1] }); sebar(8, (x, z, i) => r.t(batu(0.026, 1), i % 2 ? '#d8261e' : '#4f9a35', x * 0.9, 0.29, z * 0.8)); }
  if (id === 'sup_krim') { sebar(16, (x, z) => r.t(batu(0.03, 1), '#ffd02e', x, 0.232, z)); sebar(5, (x, z, i) => r.t(batu(0.03, 1), HIJAU[i % 4], x, 0.24, z, { s: [1.3, 0.4, 0.8] })); }
  const lauk = { nila_bakar: 'nila', pecel_lele: 'lele', gurame_asam: 'gurame' }[id]; if (lauk) { ikan(r, lauk, 0.02, 0.29, 0, 0.72, true); sebar(7, (x, z, i) => (Math.abs(z) > 0.07 ? r.t(batu(0.045, 1), i % 2 ? '#e8382b' : HIJAU[i % 4], x, 0.25, z, { s: [1, 0.6, 1] }) : null)); if (lauk === 'nila') for (let i = 0; i < 3; i++) r.t(kotak(0.015, 0.02, 0.13, 0.004), '#5a3a26', -0.07 + i * 0.06, 0.355, 0, { r: [0, 0.4, 0] }); }
  if (id === 'es_semangka') { sebar(8, (x, z) => r.t(kotak(0.09, 0.09, 0.09, 0.02), '#ff5a62', x, 0.27, z, { r: [a(), a(), a()] })); sebar(6, (x, z) => r.t(kotak(0.07, 0.07, 0.07, 0.015), '#dff6ff', x, 0.3, z, { r: [a(), a(), a()] })); }
});
// Drone pemulung: badan bulat, empat baling, capit di bawah
export const geoDrone = () => simpanan('drone', (r) => {
  r.t(bola(0.3, 16), '#f4efe6', 0, 0, 0, { s: [1, 0.72, 1], gelap: 0.2 }).t(cincin(0.29, 0.045, 24), '#ee8840', 0, 0, 0, { r: [PI / 2, 0, 0] }).t(bola(0.13, 12), '#1f2b3d', 0, 0.02, 0.22, { s: [1.25, 0.9, 0.7] }).t(bola(0.05, 8), '#8ff0e0', 0.04, 0.05, 0.31);
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) r.t(tabung(0.028, 0.028, 0.34, 6), '#4b566b', x * 0.3, 0.06, z * 0.3, { r: [PI / 2 * z, 0, -PI / 2 * x * 0.5] }).t(cincin(0.17, 0.025, 18), '#2f8f8a', x * 0.42, 0.12, z * 0.42, { r: [PI / 2, 0, 0] }).t(kotak(0.3, 0.015, 0.045, 0.005), '#cfd6dd', x * 0.42, 0.13, z * 0.42, { r: [0, x * z, 0] }).t(tabung(0.035, 0.035, 0.08, 8), '#4b566b', x * 0.42, 0.11, z * 0.42);
  for (const q of [-1, 1]) r.t(tabung(0.022, 0.022, 0.2, 6), '#8a95a2', q * 0.09, -0.27, 0, { r: [0, 0, q * 0.45] }).t(tabung(0.02, 0.012, 0.13, 6), '#8a95a2', q * 0.1, -0.39, 0, { r: [0, 0, -q * 0.6] });
});
// Robot teman (menghadap +z), melayang. t: tingkat. mata: ikut digambar, untuk ikon.
export const geoRobot = (t = 1, mata = false) => simpanan('robot' + t + mata, (r) => {
  const cincinnya = ['#2f8f8a', '#2f8f8a', '#ee8840', '#ffd34d'][t]; r.t(bola(0.27, 20), '#f4efe6', 0, 0, 0, { s: [1, 0.96, 0.94], gelap: 0.22 }).t(bola(0.21, 18), '#1f2b3d', 0, 0.035, 0.1, { s: [1, 0.78, 0.9] }).t(cincin(0.268, 0.032, 26), cincinnya, 0, -0.1, 0, { r: [PI / 2, 0, 0], s: [1, 0.96, 1] });
  r.t(kotak(0.1, 0.1, 0.03, 0.02), '#e2d8c4', -0.13, 0.19, 0.12, { r: [-0.7, 0.3, 0.3] }).t(tabung(0.1, 0.1, 0.2, 14), '#58b8e0', 0, -0.01, -0.27, { gelap: 0.15 }).t(tabung(0.105, 0.105, 0.035, 14), cincinnya, 0, 0.1, -0.27).t(tabung(0.018, 0.026, 0.15, 8), '#8a95a2', 0, -0.17, 0.25, { r: [1.15, 0, 0] }).t(kerucut(0.05, 0.06, 10), '#cfd6dd', 0, -0.2, 0.33, { r: [-1.95, 0, 0] });
  for (const q of [-1, 1]) r.t(bola(0.065, 10), cincinnya, q * 0.29, -0.03, 0.02).t(tabung(0.03, 0.024, 0.14, 8), '#8a95a2', q * 0.33, -0.11, 0.05, { r: [-0.3, 0, q * 0.4] }).t(bola(0.045, 8), '#f4efe6', q * 0.355, -0.18, 0.08);
  r.t(tabung(0.12, 0.07, 0.09, 14), '#4b566b', 0, -0.28, 0).t(tabung(0.055, 0.07, 0.05, 12), '#a5603a', 0, 0.27, 0).t(tabung(0.012, 0.014, 0.14, 6), '#5fae3c', 0, 0.35, 0).t(batu(0.075, 1), '#8ad152', 0.075, 0.43, 0, { s: [1.3, 0.35, 0.75], r: [0, 0, 0.45] }).t(batu(0.075, 1), '#6fbf4a', -0.075, 0.42, 0, { s: [1.3, 0.35, 0.75], r: [0, 0, -0.45] });
  if (t > 1) r.t(cincin(0.13, 0.018, 16), '#cfd6dd', 0.36, -0.24, 0.12, { r: [PI / 2, 0, 0] }); if (t > 2) for (const q of [-1, 1]) r.t(kotak(0.03, 0.12, 0.16, 0.012), '#ffd34d', q * 0.2, 0.2, -0.1, { r: [0.3, 0, -q * 0.7] }); if (mata) r.t(geoMataRobot(), '#8ff0e0', 0, 0, 0);
});
export const geoMataRobot = () => simpanan('matarobot', (r) => { for (const q of [-1, 1]) r.t(bola(0.038, 10), '#8ff0e0', q * 0.075, 0.055, 0.272, { s: [1, 1.35, 0.6] }); });
// Robot penjelajah yang sudah lebih dulu sampai (menghadap +z)
export const geoPerintis = () => simpanan('perintis', (r) => {
  r.t(kotak(0.62, 0.26, 0.8, 0.08), '#e9dcc4', 0, 0.42, 0, { gelap: 0.25 }).t(kotak(0.86, 0.04, 0.6, 0.02), '#2b4a86', 0, 0.6, -0.12, { r: [-0.12, 0, 0] }).t(kotak(0.64, 0.07, 0.82, 0.03), '#ee8840', 0, 0.36, 0).t(tabung(0.035, 0.045, 0.5, 8), '#8a95a2', 0.16, 0.78, 0.26).t(kotak(0.3, 0.17, 0.18, 0.06), '#f4efe6', 0.16, 1.08, 0.28).t(tabung(0.012, 0.012, 0.5, 5), '#8a95a2', -0.22, 0.85, -0.3).t(bola(0.035, 8), '#ff5a4d', -0.22, 1.12, -0.3);
  for (const s of [-1, 1]) { r.t(bola(0.055, 10), '#1f2b3d', 0.16 + s * 0.075, 1.08, 0.36).t(bola(0.022, 6), '#8ff0e0', 0.17 + s * 0.075, 1.095, 0.405); for (const z of [-0.32, 0, 0.32]) r.t(tabung(0.16, 0.16, 0.12, 14), '#3c4453', s * 0.4, 0.17, z, { r: [0, 0, PI / 2] }).t(tabung(0.07, 0.07, 0.13, 10), '#cfd6dd', s * 0.4, 0.17, z, { r: [0, 0, PI / 2] }); }
});
export const geoBunga = () => simpanan('bungaluar', (r) => { const a = pengacak(12); for (let i = 0; i < 9; i++) { const s = a() * 6.3, j = a() * 0.28, t = 0.2 + a() * 0.22, x = Math.cos(s) * j, z = Math.sin(s) * j; r.t(kerucut(0.02, t, 3), '#5fae3c', x, t / 2, z).t(batu(0.06), ['#ffd34d', '#ff9ab0', '#ffffff', '#c9a0ff'][i % 4], x, t, z, { s: [1, 0.6, 1] }); } });
export const geoBijih = () => simpanan('bijih', (r) => { r.t(batu(0.55, 1), '#8a7468', 0, 0.3, 0, { s: [1.15, 0.8, 1], gelap: 0.3 }).t(batu(0.32, 1), '#7b665c', 0.42, 0.18, 0.22); for (const [x, y, z] of [[-0.3, 0.45, 0.36], [0.16, 0.66, 0.2], [0.1, 0.32, 0.5], [-0.42, 0.24, 0.3], [0.44, 0.38, 0.4]]) r.t(batu(0.1), '#ffb04a', x, y, z, { s: [1, 1.4, 1], r: [x * 3, y * 4, z] }); });
export const geoJeruk = (t) => simpanan('jeruk' + t, (r) => { // 0 ranting baru, 1 muda, 2 besar, 3 berbuah
  if (!t) return r.t(tabung(0.02, 0.03, 0.45, 6), '#8a5a34', 0, 0.22, 0).t(batu(0.12, 1), '#6fbf4a', 0.05, 0.48, 0, { s: [1.3, 0.6, 1] }).t(batu(0.09, 1), '#8ad152', -0.08, 0.36, 0.03, { s: [1.3, 0.6, 1] });
  const u = [0, 0.6, 1, 1][t]; r.t(tabung(0.08 * u, 0.13 * u, 1.1 * u, 8), '#8a5a34', 0, 0.55 * u, 0); for (const [x, y, z, j] of [[0, 1.5, 0, 0.62], [0.42, 1.3, 0.12, 0.42], [-0.42, 1.32, 0.05, 0.44], [0.05, 1.35, 0.42, 0.42], [0, 1.9, -0.05, 0.4]]) r.t(batu(j * u, 1), y > 1.6 ? '#6fbf4a' : '#4f9a3c', x * u, y * u, z * u, { gelap: 0.3 });
  if (t === 3) for (const [x, y, z] of [[0.3, 1.2, 0.62], [-0.3, 1.45, 0.58], [0.62, 1.45, 0.4], [-0.62, 1.2, 0.36], [0.08, 1.75, 0.5]]) r.t(bola(0.1, 10), '#ff9a2c', x, y, z);
});
export const geoPohon = () => simpanan('pohon', (r) => r.t(tabung(0.07, 0.11, 0.9, 7), '#8a5a34', 0, 0.45, 0).t(batu(0.5, 1), '#5fae3c', 0, 1.15, 0, { gelap: 0.3 }).t(batu(0.34, 1), '#8ad152', 0.22, 1.42, 0.1));
export const geoLogam = () => simpanan('logam', (r) => {
  r.t(kotak(0.5, 0.07, 0.34, 0.02), '#aab4bf', 0, 0.05, 0, { r: [0, 0.3, 0] }).t(kotak(0.42, 0.07, 0.3, 0.02), '#8a95a2', 0.03, 0.13, 0.02, { r: [0.08, -0.35, 0] }).t(cincin(0.13, 0.05, 14), '#ee8840', -0.05, 0.24, 0.02, { r: [PI / 2 - 0.2, 0, 0] }); for (let i = 0; i < 8; i++) r.t(kotak(0.06, 0.08, 0.06, 0.01), '#ee8840', -0.05 + Math.cos(i * PI / 4) * 0.19, 0.24, 0.02 + Math.sin(i * PI / 4) * 0.19, { r: [0, -i * PI / 4, 0] }); r.t(tabung(0.035, 0.035, 0.34, 8), '#cfd6dd', 0.2, 0.22, -0.02, { r: [0.4, 0, 1.2] });
});
export const tahapTanaman = (p, hari) => (p.siap ? 4 : p.umur <= 0 ? 0 : Math.min(3, 1 + Math.floor((p.umur / hari) * 3)));

export const geoSemak = (n) => simpanan('semak' + n, (r) => {
  const a = pengacak(n * 91 + 3); for (let i = 0; i < 9; i++) { const s = a() * 6.3, j = a() * 0.3; r.t(kerucut(0.05 + a() * 0.03, 0.3 + a() * 0.3, 4), ['#4f8f6a', '#3f7d5e', '#6aa873'][i % 3], Math.cos(s) * j, 0.16, Math.sin(s) * j, { r: [Math.sin(s) * j * 1.6, 0, -Math.cos(s) * j * 1.6], gelap: 0.4 }); }
  for (let i = 0; i < 3; i++) r.t(batu(0.045), ['#ffb3d1', '#ffe27a', '#d9b8ff'][n % 3], (a() - 0.5) * 0.6, 0.32 + a() * 0.12, (a() - 0.5) * 0.6);
});
export const geoPuing = (n) => simpanan('puing' + n, (r) => {
  const a = pengacak(n * 53 + 11), k = ['#9aa3ad', '#828c98', '#b4bcc4'];
  r.t(batu(0.33), k[n % 3], 0, 0.17, 0, { r: [a() * 3, a() * 3, a()], s: [1, 0.8, 1], gelap: 0.3 }).t(batu(0.2), k[(n + 1) % 3], 0.27, 0.1, 0.17, { r: [a() * 3, a(), 0], gelap: 0.3 });
  r.t(kotak(0.5, 0.05, 0.34, 0.015), '#e8e2d2', -0.12, 0.33, 0.08, { r: [0.5, a() * 3, 0.35] }).t(kotak(0.12, 0.055, 0.345, 0.01), '#f08a3c', -0.12, 0.332, 0.08, { r: [0.5, a() * 0 + 1, 0.35] });
  r.t(tabung(0.035, 0.035, 0.42, 7), '#5f6b78', 0.12, 0.28, -0.18, { r: [0.9, 0.4, 0.5] });
});
export const geoGundukan = () => simpanan('gundukan', (r) => { for (const z of [-0.36, 0, 0.36]) r.t(kotak(1.1, 0.17, 0.31, 0.075), '#ffffff', 0, 0.02, z, { gelap: 0.45 }); });

// ---- alat ----
export const geoAlat = (id, tingkat = 1) => simpanan('alat' + id + tingkat, (r) => {
  const kayu = ['#c98d4f', '#c98d4f', '#4b566b'][tingkat - 1], besi = ['#d5dde6', '#f0b34a', '#6fe0d2'][tingkat - 1], badan = ['#3bb3a6', '#e0962f', '#5a6fd0'][tingkat - 1];
  if (id === 'tangan') { r.t(kotak(0.36, 0.36, 0.15, 0.07), '#f08a3c', 0, 0, 0, { gelap: 0.15 }).t(kotak(0.34, 0.15, 0.2, 0.07), '#f6f1e6', 0, -0.25, 0); for (let i = 0; i < 4; i++) r.t(kapsul(0.046, 0.15 + (i % 3 ? 0.05 : 0)), '#f08a3c', -0.132 + i * 0.088, 0.25 + (i % 3 ? 0.025 : 0), 0, { r: [0, 0, (1.5 - i) * 0.07] }); r.t(kapsul(0.052, 0.14), '#f08a3c', 0.235, 0.03, 0.02, { r: [0, 0, -0.75] }); }
  if (id === 'cangkul') r.t(tabung(0.028, 0.032, 0.95, 8), kayu, 0, 0.3, 0).t(kotak(0.24, 0.045, 0.2, 0.015), besi, 0, 0.74, 0.12, { r: [0.35, 0, 0] }).t(kotak(0.09, 0.09, 0.09, 0.02), '#f08a3c', 0, 0.75, 0);
  if (id === 'sabit') { r.t(tabung(0.032, 0.036, 0.34, 8), kayu, 0, 0, 0); r.t(cincin(0.22, 0.026, 16, PI * 1.05), besi, 0, 0.34, 0.18, { r: [0, PI / 2, 0], s: [1, 1, 1.4] }); r.t(tabung(0.04, 0.04, 0.06, 8), '#f08a3c', 0, 0.17, 0); }
  if (id === 'palu') r.t(tabung(0.03, 0.036, 0.75, 8), kayu, 0, 0.2, 0).t(kotak(0.2, 0.2, 0.42, 0.04), '#8a96a5', 0, 0.62, 0).t(kotak(0.21, 0.21, 0.08, 0.02), '#f08a3c', 0, 0.62, 0.1);
  if (id === 'penyiram') r.t(tabung(0.17, 0.2, 0.3, 14), badan, 0, 0, 0.05, { gelap: 0.2 }).t(tabung(0.175, 0.175, 0.03, 14), '#f7efe0', 0, 0.15, 0.05).t(tabung(0.03, 0.045, 0.36, 8), badan, 0, 0.06, 0.33, { r: [1, 0, 0] }).t(tabung(0.085, 0.04, 0.07, 10), '#f7efe0', 0, 0.17, 0.5, { r: [1, 0, 0] }).t(cincin(0.13, 0.022, 14, PI), '#f7efe0', 0, 0.14, 0.05, { r: [0, PI / 2, 0] });
  if (id === 'benih') r.t(kotak(0.26, 0.3, 0.14, 0.06), '#d9b27a', 0, 0, 0.05, { gelap: 0.2 }).t(tabung(0.1, 0.07, 0.07, 10), '#c49a62', 0, 0.18, 0.05).t(cincin(0.075, 0.016, 12), '#e5533a', 0, 0.145, 0.05, { r: [PI / 2, 0, 0] }).t(batu(0.06, 1), '#74c247', 0, 0, 0.125, { s: [1, 1.3, 0.4] });
});

// ---- ternak ---- (menghadap +z)
const BULU = [['#fdf6e8', '#e9dcc4'], ['#b8703a', '#8a4a24'], ['#f2c14a', '#d89a2c'], ['#5b5564', '#3d3846']], KAMBING = [['#f7f1e6', '#a5713f'], ['#8d5f3c', '#f2e8d6']];
export function buatHewan(jenis, mat, ke = 0, muda = false) {
  const g = new T.Group(), bagian = (buat, x, y, z) => { const r = new Rakit(), o = new T.Group(); buat(r); const m = new T.Mesh(r.jadi(), mat.halus); m.castShadow = true; o.add(m); o.position.set(x, y, z); g.add(o); return o; };
  if (jenis === 'ayam') {
    const [w, w2] = muda ? ['#ffdc5c', '#f5c02e'] : BULU[ke % 4];
    const badan = bagian((r) => { r.t(bola(0.22, 18), w, 0, 0.05, 0, { s: [0.95, 0.95, 1.15], gelap: 0.12 }); for (const s of [-1, 1]) r.t(bola(0.14, 12), w2, s * 0.19, 0.06, -0.02, { s: [0.35, 0.75, 1.1] }); if (!muda) for (let i = -1; i < 2; i++) r.t(kapsul(0.05, 0.16), w2, i * 0.06, 0.2, -0.25, { r: [-0.65, 0, i * 0.35] }); }, 0, 0.3, 0);
    const kepala = bagian((r) => { r.t(bola(0.135, 16), w, 0, 0.08, 0).t(kerucut(0.045, 0.1, 6), '#f08a2c', 0, 0.06, 0.15, { r: [PI / 2, 0, 0] }); for (const s of [-1, 1]) r.t(bola(0.022, 8), '#221d2b', s * 0.075, 0.1, 0.108); if (!muda) { for (let i = 0; i < 3; i++) r.t(bola(0.042, 8), '#e2362e', 0, 0.215 + (i === 1 ? 0.02 : 0), 0.05 - i * 0.055); r.t(bola(0.032, 8), '#e2362e', 0, -0.01, 0.12, { s: [0.7, 1.3, 0.7] }); } }, 0, 0.47, 0.17);
    const kaki = [-1, 1].map((s) => bagian((r) => r.t(tabung(0.016, 0.016, 0.16, 6), '#f08a2c', 0, -0.08, 0).t(kotak(0.08, 0.02, 0.1, 0.01), '#f08a2c', 0, -0.155, 0.025), s * 0.08, 0.17, 0)); if (muda) { g.scale.setScalar(0.62); kepala.scale.setScalar(1.25); } return { g, badan, kepala, kaki };
  }
  const [w, w2] = KAMBING[ke % 2];
  const badan = bagian((r) => { r.t(kapsul(0.22, 0.36), w, 0, 0, 0, { r: [PI / 2, 0, 0], s: [1, 1, 1] }).t(bola(0.17, 14), w2, 0.1, 0.09, -0.12, { s: [0.95, 0.9, 1.2] }).t(kapsul(0.035, 0.07), w, 0, 0.12, -0.42, { r: [-0.6, 0, 0] }); if (!muda) r.t(bola(0.1, 12), '#f2b3a0', 0, -0.19, -0.16, { s: [1, 0.7, 1] }); r.t(cincin(0.15, 0.025, 16), '#2f8f8a', 0, 0.12, 0.34, { r: [0.5, 0, 0] }).t(bola(0.04, 8), '#ffd34d', 0, -0.02, 0.44); }, 0, 0.5, 0);
  const kepala = bagian((r) => { r.t(bola(0.17, 16), w, 0, 0.1, 0.02, { s: [0.92, 1, 1] }).t(kapsul(0.095, 0.08), w, 0, 0.04, 0.17, { r: [PI / 2 - 0.2, 0, 0] }).t(bola(0.05, 8), '#d98a7c', 0, 0.06, 0.29, { s: [1.1, 0.7, 0.5] }); for (const s of [-1, 1]) { r.t(bola(0.027, 8), '#221d2b', s * 0.105, 0.14, 0.14, { s: [0.8, 1.2, 0.8] }).t(kapsul(0.045, 0.11), w2, s * 0.21, 0.12, -0.02, { r: [0, 0, s * 1.2] }); if (!muda) r.t(tabung(0.012, 0.034, 0.2, 7), '#d9cbb0', s * 0.07, 0.31, -0.05, { r: [-0.45, 0, -s * 0.2] }); } if (!muda) r.t(kerucut(0.045, 0.13, 6), w2, 0, -0.09, 0.2, { r: [PI, 0, 0] }); }, 0, 0.72, 0.38);
  const kaki = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([a, b]) => bagian((r) => r.t(tabung(0.05, 0.042, 0.3, 8), w, 0, -0.15, 0).t(tabung(0.048, 0.055, 0.08, 8), '#4a4048', 0, -0.32, 0), a * 0.12, 0.38, b * 0.2)); if (muda) { g.scale.setScalar(0.58); kepala.scale.setScalar(1.2); } return { g, badan, kepala, kaki };
}

// ---- astronot ----
const RUPA = [{ kulit: '#e2a878', rambut: '#33241f', aksen: '#f0803a' }, { kulit: '#edb98f', rambut: '#4a2a22', aksen: '#35a99c' }];
Object.assign(RUPA, { // penumpang: baju kerja biasa, tanpa ransel dan helm
  sari: { kulit: '#d99a6c', rambut: '#2b1d1a', aksen: '#ffd34d', baju: '#5a9a52', dalam: '#f4efe6' }, bima: { kulit: '#b9794f', rambut: '#1f1a1c', aksen: '#ee8840', baju: '#3f5f8a', dalam: '#d9d3c8' }, laras: { kulit: '#e6b48c', rambut: '#2f8f8a', aksen: '#2f8f8a', baju: '#fbfaf5', dalam: '#7cc4bd' },
  kapten: { kulit: '#c98f66', rambut: '#e9e6e0', aksen: '#ffd34d', baju: '#2b3f63', dalam: '#f4efe6' }, // hanya potret di radio
});
export function buatAstronot(rupa, mat, raut = '') { // raut: '' senyum, 'sedih', atau 'tidur'
  const tidur = raut === 'tidur';
  const c = RUPA[rupa] || RUPA[0], putih = c.baju || '#f6f1e6', g = new T.Group(), bagian = (buat, x, y, z, induk = g) => { const r = new Rakit(), s = new T.Group(); buat(r); const m = new T.Mesh(r.jadi(), mat.halus); m.castShadow = true; s.add(m); s.position.set(x, y, z); induk.add(s); return s; };
  const badan = bagian((r) => {
    if (c.baju) {
      r.t(kotak(0.48, 0.48, 0.34, 0.14), putih, 0, 0.22, 0, { gelap: 0.15 }).t(kotak(0.24, 0.3, 0.04, 0.02), c.dalam, 0, 0.3, 0.16).t(kotak(0.49, 0.06, 0.35, 0.03), rupa === 'laras' ? putih : '#4b566b', 0, 0.08, 0).t(tabung(0.1, 0.12, 0.1, 12), c.kulit, 0, 0.47, 0);
      if (rupa === 'sari') for (const q of [-1, 1]) r.t(kotak(0.06, 0.32, 0.03, 0.01), '#3f7a3c', q * 0.13, 0.32, 0.175).t(batu(0.028, 1), c.aksen, q * 0.13, 0.2, 0.195);
      if (rupa === 'bima') r.t(kotak(0.36, 0.1, 0.1, 0.03), '#a5673a', 0, 0.06, 0.16).t(tabung(0.018, 0.018, 0.2, 6), '#cfd6dd', 0.12, 0.13, 0.2).t(kotak(0.13, 0.08, 0.02, 0.01), c.aksen, -0.13, 0.36, 0.18);
      if (rupa === 'laras') r.t(kotak(0.46, 0.2, 0.36, 0.06), putih, 0, -0.02, 0).t(kotak(0.1, 0.035, 0.02, 0.005), '#e5533a', 0.14, 0.33, 0.178).t(kotak(0.035, 0.1, 0.02, 0.005), '#e5533a', 0.14, 0.33, 0.178);
      return;
    }
    r.t(kotak(0.5, 0.46, 0.36, 0.14), putih, 0, 0.22, 0, { gelap: 0.15 }).t(kotak(0.51, 0.07, 0.37, 0.035), c.aksen, 0, 0.06, 0);
    r.t(kotak(0.2, 0.13, 0.05, 0.02), '#39465a', 0, 0.27, 0.175).t(batu(0.022, 1), '#7dffb0', -0.05, 0.28, 0.205).t(batu(0.022, 1), '#ffd34d', 0.01, 0.28, 0.205).t(batu(0.022, 1), '#ff6f5e', 0.06, 0.28, 0.205);
    r.t(kotak(0.4, 0.42, 0.2, 0.08), '#dcd6c8', 0, 0.25, -0.25, { gelap: 0.2 }).t(kapsul(0.065, 0.2), c.aksen, -0.1, 0.28, -0.35).t(kapsul(0.065, 0.2), c.aksen, 0.1, 0.28, -0.35);
    r.t(cincin(0.23, 0.045, 20), '#cfd6de', 0, 0.46, 0, { r: [PI / 2, 0, 0] });
  }, 0, 0.38, 0);
  const kepala = bagian((r) => {
    r.t(bola(0.29, 20), c.kulit, 0, 0.27, 0, { s: [1, 0.96, 0.94] });
    for (const s of [-1, 1]) (tidur ? r.t(cincin(0.036, 0.009, 8, PI), '#2a2430', s * 0.1, 0.275, 0.268, { r: [0.1, 0, PI] }) : r.t(bola(0.036, 10), '#2a2430', s * 0.1, 0.27, 0.262, { s: [0.85, 1.35, 0.5] }).t(bola(0.011, 6), '#ffffff', s * 0.1 + 0.012, 0.292, 0.282)).t(bola(0.045, 8), '#f08f7c', s * 0.165, 0.195, 0.222, { s: [1, 0.6, 0.35] });
    if (raut) r.t(cincin(0.032, 0.008, 8, PI), '#8a3f35', 0, tidur ? 0.183 : 0.17, 0.262, { r: [-0.25, 0, 0], s: [1, tidur ? 0.25 : 0.6, 1] }); else r.t(cincin(0.04, 0.009, 8, PI), '#8a3f35', 0, 0.2, 0.268, { r: [0.25, 0, PI] });
    if (raut === 'sedih') for (const s of [-1, 1]) r.t(kotak(0.07, 0.014, 0.014, 0.006), c.rambut, s * 0.1, 0.345, 0.262, { r: [0, 0, -s * 0.38] });
    if (rupa === 'laras') { // kerudung membingkai wajah dan jatuh ke bahu
      r.t(bola(0.325, 20), c.rambut, 0, 0.3, -0.06, { s: [1.03, 1, 0.98] }).t(cincin(0.262, 0.05, 26), '#37a39b', 0, 0.27, 0.115, { s: [1, 1.04, 1] }).t(tabung(0.21, 0.32, 0.2, 20), c.rambut, 0, 0.01, -0.02, { gelap: 0.15 }).t(bola(0.12, 10), c.rambut, 0, 0.02, 0.17, { s: [1.3, 0.7, 0.7] }); return;
    }
    r.t(bola(0.305, 18), c.rambut, 0, 0.32, -0.045, { s: [1.02, 0.92, 0.96] });
    if (rupa === 'sari') { r.t(cincin(0.075, 0.03, 12), c.aksen, 0, 0.42, -0.31, { r: [0.5, 0, 0] }).t(kapsul(0.09, 0.3), c.rambut, 0, 0.2, -0.4, { r: [-0.18, 0, 0] }).t(kerucut(0.08, 0.16, 8), c.rambut, 0, -0.03, -0.44, { r: [PI, 0, 0] }).t(batu(0.045, 1), '#ff8fb0', 0.2, 0.47, 0.1).t(batu(0.022, 1), c.aksen, 0.215, 0.48, 0.14); for (const s of [-1, 1]) r.t(kapsul(0.05, 0.14), c.rambut, s * 0.265, 0.24, 0.08, { r: [0, 0, s * 0.1] }); }
    if (rupa === 'bima') { for (let i = 0; i < 16; i++) { const s = i * 2.4, j = 0.08 + (i / 16) * 0.2; r.t(batu(0.085, 1), c.rambut, Math.cos(s) * j, 0.6 - j * j * 2.6, Math.sin(s) * j - 0.04); } r.t(kapsul(0.03, 0.1), c.rambut, 0, 0.225, 0.268, { r: [0, 0, PI / 2] }).t(tabung(0.115, 0.115, 0.02, 14), '#4b566b', -0.1, 0.47, 0.2, { r: [PI / 2 - 0.5, 0, 0] }).t(tabung(0.115, 0.115, 0.02, 14), '#4b566b', 0.1, 0.47, 0.2, { r: [PI / 2 - 0.5, 0, 0] }).t(tabung(0.085, 0.085, 0.03, 14), '#8fd0ee', -0.1, 0.474, 0.206, { r: [PI / 2 - 0.5, 0, 0] }).t(tabung(0.085, 0.085, 0.03, 14), '#8fd0ee', 0.1, 0.474, 0.206, { r: [PI / 2 - 0.5, 0, 0] }); }
    if (rupa === 'kapten') r.t(tabung(0.32, 0.29, 0.13, 22), '#2b3f63', 0, 0.55, -0.04).t(tabung(0.29, 0.31, 0.05, 22), '#1d2a44', 0, 0.47, -0.02).t(kotak(0.36, 0.03, 0.16, 0.015), '#1d2a44', 0, 0.45, 0.27, { r: [0.25, 0, 0] }).t(bola(0.035, 8), '#ffd34d', 0, 0.54, 0.27).t(kapsul(0.035, 0.13), c.rambut, 0, 0.205, 0.27, { r: [0, 0, PI / 2] });
    else for (let i = -2; i <= 2; i++) r.t(batu(0.1, 1), c.rambut, i * 0.095, 0.47 - Math.abs(i) * 0.03, 0.17 - Math.abs(i) * 0.025, { s: [1, 0.6, 0.8] });
    if (rupa === 1) { for (const s of [-1, 1]) r.t(kapsul(0.075, 0.2), c.rambut, s * 0.27, 0.16, -0.04, { r: [0, 0, s * 0.12] }); r.t(bola(0.12, 10), c.rambut, 0, 0.47, -0.26).t(cincin(0.07, 0.025, 12), c.aksen, 0, 0.43, -0.2, { r: [0.7, 0, 0] }); }
    else if (!c.baju) r.t(batu(0.1, 1), c.rambut, 0.05, 0.6, -0.02, { s: [1.2, 0.7, 1] });
    if (!c.baju) for (const s of [-1, 1]) r.t(tabung(0.07, 0.07, 0.06, 12), c.aksen, s * 0.3, 0.27, 0, { r: [0, 0, PI / 2] });
  }, 0, 0.86, 0);
  const helm = new T.Mesh(bola(0.43, 24), mat.helm); helm.position.set(0, 0.28, 0.01); helm.renderOrder = 4; if (!c.baju) kepala.add(helm);
  const tangan = [-1, 1].map((s) => bagian((r) => { r.t(kapsul(0.085, 0.17), putih, 0, -0.13, 0).t(bola(0.09, 10), c.baju ? c.kulit : c.aksen, 0, -0.29, 0).t(cincin(0.08, 0.02, 12), c.baju ? c.dalam : '#cfd6de', 0, -0.21, 0, { r: [PI / 2, 0, 0] }); }, s * 0.31, 0.77, 0));
  const kaki = [-1, 1].map((s) => bagian((r) => { r.t(kapsul(0.1, 0.12), rupa === 'laras' ? '#4b6a7a' : putih, 0, -0.13, 0).t(kotak(0.21, 0.14, 0.3, 0.06), '#4a5568', 0, -0.33, 0.035); }, s * 0.13, 0.41, 0));
  const pegang = new T.Group(); pegang.position.set(0, -0.29, 0.05); pegang.rotation.x = PI / 2; tangan[1].add(pegang);
  return { g, badan, kepala, tangan, kaki, pegang };
}
