// Menggambar pesawat, kebun, astronot, dan antariksa di luarnya.
import * as T from '../lib/three.min.js';
import { ORANG, HEWAN, PAKAN_PENUH, IKAN_PENUH, JARAK, HIJAU_PENUH, BAKAR_PENUH, TANAMAN, LEBAR, DALAM, ALGA_PENUH, BARIS_LUAR, BIJIH, JERUK } from './data.js';
import { Rakit, kotak, tabung, bola, batu, kerucut, cincin, kapsul, pengacak, geoTanaman, tahapTanaman, geoSemak, geoPuing, geoGundukan, geoAlat, geoDrone, geoMasakan, geoHasil, geoPohon, geoBunga, geoBijih, geoJeruk, geoPerintis, geoRobot, geoMataRobot, buatHewan, buatAstronot } from './model.js';
import { kulitPlanet } from './tamat.js';
import * as P from './permainan.js';
import { DOK } from './robot.js';
import { PETAK, KEBUN, KAMAR, DAPUR, BENGKEL, OKSIGEN, BEKU, KANDANG, KOLAM, ANJUNGAN, LADANG, PINTU, PINTU_DEPAN, LADANG_LUAR, TANAH, TERAS, SUMBER, BUKIT, WAHANA, PETAK_DALAM, diLuar, tinggi, pusatPetak } from './ruang.js';

const PI = Math.PI, N = LEBAR * (DALAM + BARIS_LUAR), lerp = (a, b, t) => a + (b - a) * t;

// Cahaya matahari buatan sepanjang hari: [menit, langit-langit, kuat, matahari, kuat, lampu malam]
const CAHAYA = [
  [360, '#ffe6d6', 1.5, '#ffc79a', 1.7, 0.3], [450, '#fbf3ea', 1.7, '#ffebcb', 2.3, 0], [600, '#f3f7ff', 1.7, '#fff3d8', 2.6, 0], [960, '#fff4e2', 1.65, '#ffecc4', 2.5, 0],
  [1070, '#ffd2ab', 1.4, '#ff9f5a', 2.1, 0.35], [1170, '#9d97e0', 1.25, '#a98be8', 0.9, 1], [1290, '#7f8ede', 1.1, '#8fa6ff', 0.7, 1], [1560, '#7384d6', 1.0, '#8fa6ff', 0.6, 1],
];
const LANGIT = [
  { dasar: ['#1a1030', '#3a1a3c'], kabut: ['#ff9a4a', '#ff5f6d', '#ffcf6b'], benda: '#ffb84a', nyala: '#fff0b8', batu: '#8a6a5c', bintang: '#ffe9c9' },
  { dasar: ['#081a33', '#0f3350'], kabut: ['#4ab8ff', '#8fe6ff', '#3d6bd6'], benda: '#8fd0ee', nyala: null, batu: '#d4f1ff', bintang: '#dff4ff' },
  { dasar: ['#1c0f3d', '#3b1557'], kabut: ['#d65bd6', '#6f6bff', '#ff7fb0', '#48d0c8'], benda: '#c58af0', nyala: null, batu: '#7d5fa8', bintang: '#ffe0ff' },
  { dasar: ['#04060f', '#090d1f'], kabut: ['#1d2a55', '#2a1f4a'], benda: '#3a4468', nyala: null, batu: '#39415a', bintang: '#9fb0e0' },
];

const LANGIT_PLANET = [['#8fd0ee', '#cfeefa'], ['#a9c4dc', '#e2edf5'], ['#7fa9bd', '#b9d3dc'], ['#b9b3c4', '#dcd6e0']].map((dasar) => ({ dasar, kabut: ['#ffffff', '#fff3dd'], benda: '#ffffff', nyala: null, batu: '#a5764c', bintang: '#ffffff' }));

function kanvas(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
const papan = (warna, a) => { // lantai kayu
  const t = kanvas(512, 512, (g) => {
    for (let b = 0; b < 8; b++) for (let k = 0; k < 2; k++) {
      const x = (k * 256 + (b % 2) * 128) % 512, r = a(); g.fillStyle = warna[Math.floor(r * warna.length)];
      for (const o of [0, -512]) { g.fillRect(x + o, b * 64, 256, 64); g.save(); g.globalAlpha = 0.09; g.strokeStyle = '#5a3416'; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.beginPath(); const y = b * 64 + 10 + i * 14 + a() * 6; g.moveTo(x + o + 6, y); g.bezierCurveTo(x + o + 90, y + a() * 8 - 4, x + o + 170, y + a() * 8 - 4, x + o + 250, y); g.stroke(); } g.restore(); g.fillStyle = 'rgba(70,38,16,.38)'; g.fillRect(x + o, b * 64, 256, 3); g.fillRect(x + o, b * 64, 3, 64); g.fillStyle = 'rgba(255,240,210,.18)'; g.fillRect(x + o + 3, b * 64 + 3, 253, 3); g.fillStyle = warna[Math.floor(r * warna.length)]; }
    }
  }); t.wrapS = t.wrapT = T.RepeatWrapping; return t;
};

export class Pandangan {
  constructor(el) {
    this.r = new T.WebGLRenderer({ canvas: el, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFShadowMap;
    this.skala = Math.min(devicePixelRatio || 1, 2); this.lambat = 0;
    this.s = new T.Scene(); this.kam = new T.PerspectiveCamera(36, 1, 0.5, 400);
    this.hemi = new T.HemisphereLight('#fff', '#8a6a50', 1.5); this.surya = new T.DirectionalLight('#fff', 2.4);
    this.surya.castShadow = true; this.surya.shadow.mapSize.set(2048, 2048); this.surya.shadow.bias = -0.0008; this.surya.shadow.normalBias = 0.03;
    Object.assign(this.surya.shadow.camera, { left: -13, right: 13, top: 11, bottom: -11, near: 1, far: 50 });
    this.lampu = [[-4.2, 2.6, -4.6], [4.2, 2.6, -4.6], [-12.6, 2.6, -3.4]].map((p) => { const l = new T.PointLight('#ffb765', 0, 11, 1.6); l.position.set(...p); this.s.add(l); return l; });
    this.s.add(this.hemi, this.surya, this.surya.target);
    this.mat = {
      halus: new T.MeshLambertMaterial({ vertexColors: true }), kaku: new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
      layu: new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, color: '#8d6a48', emissive: '#4d3218' }), nyala: new T.MeshBasicMaterial({ vertexColors: true }), haus: new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, color: '#e8c987', emissive: '#2c220a' }),
      kaca: new T.MeshLambertMaterial({ color: '#bfeaff', transparent: true, opacity: 0.13, depthWrite: false, side: T.DoubleSide }),
      helm: new T.MeshLambertMaterial({ color: '#dff6ff', transparent: true, opacity: 0.22, depthWrite: false }),
      alga: new T.MeshLambertMaterial({ color: '#5fce3a', transparent: true, opacity: 0.8, emissive: '#1f6a14' }), buih: new T.MeshBasicMaterial({ color: '#d9ffb8' }),
      air: new T.MeshLambertMaterial({ color: '#46b6ee', transparent: true, opacity: 0.75, emissive: '#0c4a78' }),
    };
    this.buatPesawat(); this.buatLadang(); this.buatAntariksa(); this.buatPercik();
    this.fokus = new T.Vector3(0, 0, 0); this.waktu = 0; this.jauh = 1; this.goyang = 0; this.musim = -1;
    this.Grup = T.Group; this.gantiOrang(0); this.aturMusim(0); this.ukuran();
  }
  ukuran() {
    const w = innerWidth, h = innerHeight; this.r.setPixelRatio(this.skala); this.r.setSize(w, h, false);
    this.kam.aspect = w / h; this.kam.fov = w / h < 1.3 ? 48 : 36; this.kam.updateProjectionMatrix();
  }
  tambah(g, mat = this.mat.halus, bayang = true) { const m = new T.Mesh(g, mat); m.castShadow = bayang; m.receiveShadow = true; this.s.add(m); return m; }

  // Dapur: satu kumpulan saat rusak, satu lagi setelah diperbaiki
  buatDapur(pr, pn, lantai) {
    const j = new Rakit(), jn = new Rakit(), x = new Rakit(), a = pengacak(91), krem = '#f4efe6', teal = '#2f8f8a', oranye = '#ee8840', gelap = '#4b566b', kayu = '#b9824c', baja = '#c5ced8';
    // kulkas, meja masak, kompor, oven, bak cuci
    j.t(kotak(1.05, 2, 0.9, 0.12), teal, 9.8, 1, -5.85, { gelap: 0.15 }).t(kotak(1.07, 0.05, 0.92, 0.02), krem, 9.8, 1.35, -5.85).t(kotak(0.06, 0.45, 0.07, 0.03), krem, 10.15, 1.65, -5.38).t(kotak(0.06, 0.6, 0.07, 0.03), krem, 10.15, 0.9, -5.38);
    j.t(kotak(5.5, 0.84, 0.95, 0.06), krem, 13.4, 0.44, -5.85, { gelap: 0.2 }).t(kotak(5.62, 0.1, 1.05, 0.04), kayu, 13.4, 0.9, -5.83); for (let i = 0; i < 5; i++) if (i !== 1) j.t(kotak(0.95, 0.6, 0.04, 0.03), i % 2 ? '#e9dcc4' : '#dfe9e2', 11.2 + i * 1.1, 0.44, -5.36).t(kotak(0.3, 0.05, 0.05, 0.02), oranye, 11.2 + i * 1.1, 0.64, -5.33);
    j.t(kotak(1.15, 0.9, 1.02, 0.05), gelap, 12.5, 0.48, -5.84).t(kotak(1.17, 0.05, 1.04, 0.02), '#2c3444', 12.5, 0.95, -5.84); jn.t(kotak(0.75, 0.36, 0.03, 0.04), '#ff9a3c', 12.5, 0.42, -5.32); for (const q of [-0.27, 0.27]) jn.t(cincin(0.17, 0.03, 20), '#ff6a3a', 12.5 + q, 0.985, -5.8, { r: [PI / 2, 0, 0] }); for (let i = 0; i < 4; i++) j.t(tabung(0.045, 0.045, 0.05, 10), krem, 12.14 + i * 0.24, 0.78, -5.31, { r: [PI / 2, 0, 0] });
    j.t(tabung(0.23, 0.21, 0.3, 20), oranye, 12.23, 1.14, -5.8).t(cincin(0.23, 0.025, 20), krem, 12.23, 1.29, -5.8, { r: [PI / 2, 0, 0] }).t(tabung(0.205, 0.205, 0.02, 18), '#8fbf4a', 12.23, 1.26, -5.8); for (const q of [-1, 1]) j.t(kotak(0.1, 0.05, 0.07, 0.02), gelap, 12.23 + q * 0.27, 1.2, -5.8);
    j.t(tabung(0.24, 0.17, 0.08, 20), gelap, 12.78, 1.02, -5.8).t(kotak(0.05, 0.035, 0.42, 0.015), kayu, 12.86, 1.05, -5.42, { r: [0, 0.25, 0] });
    j.t(kotak(1.2, 0.3, 0.7, 0.08), baja, 12.5, 2.28, -6.05).t(kotak(0.45, 0.7, 0.4, 0.05), baja, 12.5, 2.7, -6.15);
    j.t(kotak(0.85, 0.06, 0.6, 0.05), baja, 14.5, 0.95, -5.8).t(kotak(0.68, 0.05, 0.42, 0.05), '#7c8896', 14.5, 0.965, -5.78).t(tabung(0.03, 0.03, 0.42, 8), baja, 14.5, 1.16, -6.14).t(cincin(0.11, 0.028, 12, PI), baja, 14.5, 1.37, -6.03, { r: [0, PI / 2, 0] });
    j.t(kotak(0.6, 0.05, 0.4, 0.02), '#d9a066', 13.65, 0.98, -5.7, { r: [0, 0.15, 0] }); for (let i = 0; i < 3; i++) j.t(bola(0.075, 10), '#e8382b', 13.5 + i * 0.13, 1.06, -5.72 + (i % 2) * 0.09);
    // rak bumbu dan jendela
    for (const [rx, ry, w] of [[14.6, 1.72, 1.9], [14.6, 2.18, 1.9]]) { j.t(kotak(w, 0.06, 0.32, 0.02), kayu, rx, ry, -6.2); for (let i = 0; i < 6; i++) { const t = 0.16 + a() * 0.12, c = ['#e8382b', '#ffd34d', '#6fbf4a', '#c39bff', '#ee8840', '#8fd0ee'][Math.floor(a() * 6)]; j.t(tabung(0.085, 0.085, t, 12), c, rx - 0.78 + i * 0.31, ry + 0.03 + t / 2, -6.18).t(tabung(0.07, 0.07, 0.05, 12), krem, rx - 0.78 + i * 0.31, ry + 0.05 + t, -6.18); } }
    for (let i = 0; i < 4; i++) j.t(tabung(0.014, 0.014, 0.3, 6), gelap, 11.05 + i * 0.22, 1.85, -6.12).t(i % 2 ? bola(0.075, 10) : kotak(0.12, 0.13, 0.03, 0.02), baja, 11.05 + i * 0.22, 1.66, -6.12, { s: i % 2 ? [1, 1, 0.4] : 1 }); j.t(kotak(1, 0.05, 0.06, 0.02), kayu, 11.38, 2.02, -6.15);
    // meja makan, bangku, karpet, lampu gantung
    j.t(tabung(1.85, 1.85, 0.03, 36), '#f7e6c4', 13.1, 0.02, -1.4).t(tabung(1.6, 1.6, 0.035, 36), '#4fa39b', 13.1, 0.022, -1.4).t(tabung(1.25, 1.25, 0.04, 36), '#f7e6c4', 13.1, 0.024, -1.4);
    j.t(kotak(2, 0.1, 1.2, 0.05), kayu, 13.1, 0.78, -1.4).t(tabung(0.12, 0.3, 0.72, 12), gelap, 13.1, 0.38, -1.4); for (const q of [-1.45, 1.45]) j.t(tabung(0.3, 0.3, 0.1, 18), oranye, 13.1 + q, 0.52, -1.4).t(tabung(0.05, 0.16, 0.48, 10), gelap, 13.1 + q, 0.25, -1.4);
    j.t(tabung(0.11, 0.08, 0.2, 12), krem, 13.1, 0.93, -1.75); for (let i = 0; i < 5; i++) j.t(tabung(0.01, 0.01, 0.24, 4), '#5fae3c', 13.1 + Math.cos(i * 1.3) * 0.05, 1.12, -1.75 + Math.sin(i * 1.3) * 0.05, { r: [Math.sin(i * 1.3) * 0.3, 0, -Math.cos(i * 1.3) * 0.3] }).t(batu(0.055, 1), ['#ff8fb0', '#ffd766', '#ffffff'][i % 3], 13.1 + Math.cos(i * 1.3) * 0.09, 1.25, -1.75 + Math.sin(i * 1.3) * 0.09);
    for (const q of [11.2, 15.4]) { j.t(tabung(0.05, 0.2, 0.16, 14), oranye, q, 2.32, -5.7).t(tabung(0.012, 0.012, 0.5, 5), gelap, q, 2.62, -5.7); jn.t(bola(0.09, 10), '#ffe6a6', q, 2.23, -5.7); }
    jn.t(kotak(0.6, 0.05, 0.9, 0.02), '#8ff0c0', 8.6, 2.54, -4.1);
    j.t(kotak(0.95, 0.55, 0.95, 0.1), krem, 16.55, 0.29, 1.15, { gelap: 0.15 }).t(kotak(0.8, 0.08, 0.8, 0.03), '#5a3b28', 16.55, 0.55, 1.15); for (let i = 0; i < 16; i++) j.t(kerucut(0.06, 0.4 + a() * 0.35, 4), ['#5fae3c', '#74c247', '#3f8f52'][i % 3], 16.55 + (a() - 0.5) * 0.65, 0.78, 1.15 + (a() - 0.5) * 0.65, { r: [(a() - 0.5) * 0.7, 0, (a() - 0.5) * 0.7], gelap: 0.4 });
    // rusak: perabot terguling, pecahan, kabel, lampu mati
    x.t(kotak(1.05, 2, 0.9, 0.12), '#4f6a6c', 10.3, 0.55, -5.3, { r: [0.1, 0.35, 1.25] }).t(kotak(3.4, 0.84, 0.95, 0.06), '#8d8579', 14.3, 0.4, -5.85, { gelap: 0.4, r: [0, 0, 0.05] }).t(kotak(2, 0.1, 1.2, 0.05), '#6b5138', 13, 0.5, -1.6, { r: [0.55, 0.4, 0.35] }).t(tabung(0.3, 0.3, 0.1, 16), '#8a5a36', 11.4, 0.28, -0.6, { r: [1.3, 0, 0.3] }).t(kotak(1.2, 0.3, 0.7, 0.08), '#77808b', 12.2, 0.2, -4.4, { r: [0.2, 0.6, 0.15] });
    for (let i = 0; i < 26; i++) x.t(i % 3 ? batu(0.1 + a() * 0.24) : kotak(0.35 + a() * 0.4, 0.05, 0.25, 0.015), ['#6f7884', '#8b8478', '#57606d', '#a5673a'][i % 4], 9.6 + a() * 7, 0.1 + a() * 0.1, -5 + a() * 6.2, { r: [a() * 3, a() * 3, a() * 3] }); for (let i = 0; i < 5; i++) x.t(tabung(0.02, 0.02, 0.9 + a() * 0.7, 5), i % 2 ? '#2c3444' : '#a5402f', 10 + i * 1.5, 2, -6.0, { r: [0.15, 0, (a() - 0.5) * 0.9] });
    const g = (...m) => { const o = new T.Group(); for (const [r, mat, b] of m) { const q = this.tambah(r.jadi(), mat, b); o.add(q); } this.s.add(o); return o; };
    this.ruangan.dapur = { jadi: g([j, this.mat.halus, true], [jn, this.mat.nyala, false]), rusak: g([x, this.mat.kaku, true], [pr, this.mat.halus, true], [pn, this.mat.nyala, false]), lantai, gelap: this.tirai(DAPUR) };
    this.uapMasak = Array.from({ length: 6 }, (_, i) => { const m = this.tambah(bola(0.1, 8), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false }), false); m.userData.f = i / 6; return m; }); this.lampuRuang = new T.PointLight('#ffd9a0', 0, 9, 1.5); this.s.add(this.lampuRuang); // satu lampu berpindah ke ruangan yang dipakai, supaya ringan di HP
    this.hidangan = this.tambah(geoMasakan('sup_bayam'), this.mat.halus); this.hidangan.position.set(13.1, 0.83, -1.15); this.hidangan.scale.setScalar(0.8);
  }
  tirai(k) { const m = new T.Mesh(new T.PlaneGeometry(k.x1 - k.x0, k.z1 - k.z0).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: '#0b0a1c', transparent: true, opacity: 0.5, depthWrite: false })); m.position.set((k.x0 + k.x1) / 2, 1.16, (k.z0 + k.z1) / 2); this.s.add(m); return m; }
  // Bengkel: meja tempa, landasan drone, papan alat. Perabotnya rendah di belakang supaya kamar tetap kelihatan.
  buatBengkel(pr, pn, lantai) {
    const j = new Rakit(), jn = new Rakit(), x = new Rakit(), a = pengacak(57), krem = '#f4efe6', teal = '#2f8f8a', oranye = '#ee8840', gelap = '#4b566b', baja = '#c5ced8', kayu = '#b9824c', kuning = '#ffd34d';
    // meja tempa dengan ragum, palu, tungku kecil, dan layar rancangan
    j.t(kotak(3, 0.14, 1, 0.04), kayu, -13, 0.84, 3.15).t(kotak(2.8, 0.12, 0.8, 0.03), gelap, -13, 0.24, 3.15); for (const q of [-1.35, 1.35]) for (const z of [2.8, 3.5]) j.t(kotak(0.14, 0.8, 0.14, 0.03), gelap, -13 + q, 0.4, z);
    j.t(kotak(0.8, 0.5, 0.7, 0.05), oranye, -13.85, 0.55, 3.18).t(kotak(0.3, 0.06, 0.04, 0.02), krem, -13.85, 0.62, 3.55).t(kotak(0.55, 0.3, 0.5, 0.05), '#8a95a2', -12.1, 0.45, 3.15);
    j.t(kotak(0.36, 0.16, 0.24, 0.03), gelap, -12.95, 0.99, 3.2).t(kotak(0.62, 0.13, 0.26, 0.04), baja, -12.95, 1.12, 3.2).t(kerucut(0.13, 0.3, 10), baja, -13.4, 1.12, 3.2, { r: [0, 0, PI / 2] }); jn.t(kotak(0.4, 0.035, 0.07, 0.01), '#ff8a3a', -12.9, 1.2, 3.2, { r: [0, 0.3, 0] });
    j.t(tabung(0.24, 0.28, 0.42, 14), '#7a5648', -14.05, 1.12, 3.05).t(cincin(0.24, 0.04, 16), gelap, -14.05, 1.33, 3.05, { r: [PI / 2, 0, 0] }); jn.t(tabung(0.2, 0.2, 0.02, 14), '#ffb040', -14.05, 1.32, 3.05);
    j.t(kotak(0.7, 0.46, 0.05, 0.03), gelap, -12, 1.2, 2.92, { r: [-0.25, -0.15, 0] }); jn.t(kotak(0.6, 0.36, 0.02, 0.02), '#2f7f9a', -12, 1.205, 2.955, { r: [-0.25, -0.15, 0] }).t(cincin(0.1, 0.012, 16), '#bff5ff', -12, 1.21, 2.975, { r: [-0.25, -0.15, 0] }).t(kotak(0.3, 0.012, 0.01, 0.002), '#bff5ff', -12, 1.09, 2.99, { r: [-0.25, -0.15, 0] });
    // landasan drone
    j.t(tabung(0.85, 0.95, 0.16, 28), gelap, -16, 0.08, 3.5).t(tabung(0.7, 0.7, 0.03, 28), '#39455a', -16, 0.17, 3.5).t(kotak(0.12, 0.015, 0.62, 0.005), kuning, -16.2, 0.19, 3.5).t(kotak(0.12, 0.015, 0.62, 0.005), kuning, -15.8, 0.19, 3.5).t(kotak(0.3, 0.015, 0.12, 0.005), kuning, -16, 0.19, 3.5); jn.t(cincin(0.78, 0.03, 30), '#8ff0e0', -16, 0.18, 3.5, { r: [PI / 2, 0, 0] });
    // papan alat di dinding kiri
    j.t(kotak(0.08, 0.95, 2.2, 0.03), '#d9b27a', -17.12, 1.45, 5.1); for (let i = 0; i < 4; i++) j.t(tabung(0.025, 0.025, 0.5, 6), kayu, -17.04, 1.4, 4.3 + i * 0.52).t(i % 2 ? kotak(0.08, 0.14, 0.3, 0.02) : cincin(0.1, 0.03, 12), i % 2 ? '#8a95a2' : oranye, -17.03, 1.7, 4.3 + i * 0.52, { r: i % 2 ? [0, 0, 0] : [0, PI / 2, 0] });
    // peti, tong, gerobak alat
    j.t(kotak(1, 0.6, 0.7, 0.06), teal, -10.2, 0.3, 2.98, { gelap: 0.2 }).t(kotak(1.02, 0.08, 0.72, 0.03), krem, -10.2, 0.4, 2.98).t(kotak(0.55, 0.36, 0.5, 0.05), oranye, -10.35, 0.78, 2.95, { r: [0, 0.2, 0] });
    for (const [px, pz, c] of [[-16.7, 6.65, oranye], [-16.05, 7.1, teal]]) j.t(tabung(0.36, 0.36, 0.85, 20), c, px, 0.43, pz, { gelap: 0.2 }).t(cincin(0.365, 0.03, 20), krem, px, 0.28, pz, { r: [PI / 2, 0, 0] }).t(cincin(0.365, 0.03, 20), krem, px, 0.6, pz, { r: [PI / 2, 0, 0] }).t(tabung(0.32, 0.32, 0.02, 18), gelap, px, 0.86, pz);
    j.t(kotak(1.35, 0.6, 0.7, 0.05), '#c8432f', -10.1, 0.48, 7.1, { gelap: 0.15 }); for (let i = 0; i < 3; i++) j.t(kotak(1.1, 0.03, 0.03, 0.01), krem, -10.1, 0.3 + i * 0.18, 7.46); for (const q of [-0.5, 0.5]) for (const z of [-0.25, 0.25]) j.t(tabung(0.1, 0.1, 0.08, 10), '#2c3444', -10.1 + q, 0.1, 7.1 + z, { r: [0, 0, PI / 2] }); j.t(kotak(0.4, 0.1, 0.12, 0.02), baja, -10.3, 0.84, 7.05, { r: [0, 0.5, 0] }).t(tabung(0.03, 0.03, 0.5, 6), kayu, -9.9, 0.82, 7.15, { r: [PI / 2, 0, 1] });
    j.t(tabung(0.42, 0.48, 0.12, 24), gelap, DOK.x, 0.06, DOK.z).t(tabung(0.34, 0.34, 0.03, 24), '#39455a', DOK.x, 0.125, DOK.z).t(kotak(0.1, 0.7, 0.4, 0.04), teal, DOK.x - 0.4, 0.45, DOK.z); jn.t(cincin(0.38, 0.02, 26), '#8ad152', DOK.x, 0.13, DOK.z, { r: [PI / 2, 0, 0] });
    // garis bahaya di lantai
    for (let i = 0; i < 9; i++) for (const z of [4.55, 6.35]) j.t(kotak(0.24, 0.012, 0.12, 0.003), i % 2 ? '#3c4453' : kuning, -14.2 + i * 0.27, 0.008, z); jn.t(kotak(0.6, 0.05, 0.9, 0.02), '#8ff0c0', -8.6, 2.54, 4.3);
    // rusak
    x.t(kotak(3, 0.14, 1, 0.04), '#6b5138', -13.2, 0.45, 3.5, { r: [0.5, 0.3, 0.25] }).t(tabung(0.36, 0.36, 0.85, 18), '#8a5a36', -15.4, 0.36, 6.3, { r: [PI / 2, 0, 0.6] }).t(kotak(1.35, 0.6, 0.7, 0.05), '#7a4038', -10.6, 0.36, 6.4, { r: [0.2, 0.7, 1.4] }).t(tabung(0.85, 0.95, 0.16, 24), '#39455a', -16, 0.12, 3.6, { r: [0.12, 0, 0.1] }).t(geoDrone().clone(), '#a9a294', -14.6, 0.24, 5.2, { r: [0.5, 0.8, 0.5] });
    for (let i = 0; i < 22; i++) x.t(i % 3 ? batu(0.1 + a() * 0.24) : kotak(0.35 + a() * 0.4, 0.05, 0.25, 0.015), ['#6f7884', '#8b8478', '#57606d', '#a5673a'][i % 4], -16.6 + a() * 7, 0.1 + a() * 0.1, 3 + a() * 4.2, { r: [a() * 3, a() * 3, a() * 3] });
    const g = (...m) => { const o = new T.Group(); for (const [r, mat, b] of m) o.add(this.tambah(r.jadi(), mat, b)); this.s.add(o); return o; };
    this.ruangan.bengkel = { jadi: g([j, this.mat.halus, true], [jn, this.mat.nyala, false]), rusak: g([x, this.mat.kaku, true], [pr, this.mat.halus, true], [pn, this.mat.nyala, false]), lantai, gelap: this.tirai(BENGKEL) };
    this.drone = this.tambah(geoDrone(), this.mat.halus); this.terbang = 0;
    // robot teman: yang rusak di doknya, dan yang hidup melayang di dekat pemain
    const s = new Rakit(); s.t(geoRobot(1).clone(), '#b9b2a4', 0, 0.36, 0, { r: [0.35, 0.9, 0.4] }).t(kotak(0.62, 0.05, 0.5, 0.02), '#8c7f9c', -0.05, 0.62, -0.06, { r: [0.25, 0.5, 0.45] }).t(kotak(0.06, 0.4, 0.5, 0.02), '#7d718d', -0.26, 0.38, -0.05, { r: [0, 0.4, 0.12] }); this.robotRusak = this.tambah(s.jadi(), this.mat.kaku); this.robotRusak.position.set(DOK.x, 0.12, DOK.z);
    this.kedipRobot = this.tambah(bola(0.05, 10), new T.MeshBasicMaterial({ color: '#ff7a5a' }), false); this.kedipRobot.position.set(DOK.x + 0.28, 0.5, DOK.z + 0.12);
    this.robot = new T.Group(); this.robotBadan = new T.Mesh(geoRobot(1), this.mat.halus); this.robotBadan.castShadow = true; this.robotMata = new T.Mesh(geoMataRobot(), this.mat.nyala); this.robotApi = new T.Mesh(kerucut(0.075, 0.2, 12), new T.MeshBasicMaterial({ color: '#8ff0e0', transparent: true, opacity: 0.5, depthWrite: false })); this.robotApi.rotation.x = PI; this.robotApi.position.y = -0.42; this.robot.add(this.robotBadan, this.robotMata, this.robotApi); this.robot.scale.setScalar(1.15); this.robot.visible = false; this.s.add(this.robot);
  }
  gambarRobot(dt, k, o, w) {
    const rusak = !!this.terbuka.bengkel && !k.robot; this.robotRusak.visible = rusak; this.kedipRobot.visible = rusak && w % 1.6 < 0.35; this.robot.visible = !!(o && k.robot); if (!this.robot.visible) return;
    const kerja = o.sibuk > 0, y = tinggi(o.x, o.z) + (kerja ? 0.95 : 0.85) + Math.sin(w * 2.6) * 0.05; let d = o.arah - this.robot.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); this.robot.rotation.y += d * Math.min(1, dt * 9); this.robot.position.set(o.x, Math.abs(this.robot.position.y - y) > 1.2 ? y : lerp(this.robot.position.y, y, Math.min(1, dt * 7)), o.z);
    this.robot.rotation.x = lerp(this.robot.rotation.x, kerja ? 0.45 : o.laju * 0.28, Math.min(1, dt * 8)); this.robotBadan.geometry = geoRobot(k.robot.tingkat); this.robotMata.scale.y = w % 3.7 < 0.13 ? 0.1 : 1; this.robotMata.position.y = w % 3.7 < 0.13 ? 0.05 : 0; this.robotApi.scale.set(1, 0.8 + Math.sin(w * 23) * 0.18 + o.laju * 0.5, 1); if (kerja && o.aksi === 'siram' && Math.random() < 0.6) this.hambur(o.x + Math.sin(o.arah) * 0.2, 0.4, o.z + Math.cos(o.arah) * 0.2, ['#7fd4ff', '#bfeaff'], 1, 0.35);
  }
  // Ruang oksigen: mesin udara dengan kipas besar, tabung pengukur udara, tabung oksigen, dan bak pakis
  buatOksigen(pr, pn, lantai) {
    const j = new Rakit(), jn = new Rakit(), x = new Rakit(), a = pengacak(73), krem = '#f4efe6', teal = '#2f8f8a', oranye = '#ee8840', gelap = '#4b566b', baja = '#c5ced8', biru = '#4f86c6';
    // mesin udara
    j.t(kotak(3.2, 0.9, 0.95, 0.1), krem, 13, 0.5, 3.12, { gelap: 0.2 }).t(kotak(3.26, 0.1, 1, 0.04), teal, 13, 0.92, 3.12).t(kotak(3.1, 0.12, 0.9, 0.04), gelap, 13, 0.06, 3.12);
    j.t(tabung(0.62, 0.62, 0.34, 30), gelap, 12.1, 0.86, 3.5, { r: [PI / 2, 0, 0] }).t(cincin(0.62, 0.07, 32), oranye, 12.1, 0.86, 3.68).t(tabung(0.55, 0.55, 0.02, 28), '#1f2b3d', 12.1, 0.86, 3.68, { r: [PI / 2, 0, 0] });
    j.t(kotak(0.95, 0.5, 0.08, 0.04), gelap, 13.45, 0.52, 3.6); for (let i = 0; i < 6; i++) j.t(kotak(0.8, 0.035, 0.04, 0.01), '#e6dcc4', 13.45, 0.35 + i * 0.07, 3.65); // laci saringan
    jn.t(kotak(0.44, 0.26, 0.03, 0.02), '#2f7f9a', 14.25, 0.68, 3.6); for (let i = 0; i < 3; i++) jn.t(kotak(0.1 + i * 0.09, 0.03, 0.02, 0.005), ['#bff5ff', '#8ff0a0', '#ffd766'][i], 14.2, 0.74 - i * 0.06, 3.62); for (let i = 0; i < 3; i++) j.t(tabung(0.04, 0.04, 0.05, 10), [oranye, teal, '#ffd34d'][i], 14.1 + i * 0.14, 0.42, 3.61, { r: [PI / 2, 0, 0] });
    j.t(tabung(0.1, 0.1, 1.5, 12), baja, 13.4, 1.1, 2.95, { r: [0, 0, PI / 2] }).t(tabung(0.13, 0.13, 0.1, 12), oranye, 13, 1.1, 2.95, { r: [0, 0, PI / 2] });
    // tabung pengukur: tinggi isinya mengikuti udara kapal
    const px = 14.85, pz = 3.1; j.t(tabung(0.27, 0.31, 0.3, 18), gelap, px, 0.15, pz).t(cincin(0.25, 0.035, 20), oranye, px, 0.31, pz, { r: [PI / 2, 0, 0] }).t(tabung(0.27, 0.27, 0.14, 18), krem, px, 1.62, pz).t(cincin(0.25, 0.035, 20), teal, px, 1.54, pz, { r: [PI / 2, 0, 0] }); for (const q of [-1, 1]) j.t(kotak(0.05, 1.25, 0.05, 0.02), krem, px + q * 0.25, 0.93, pz - 0.08); for (let i = 1; i < 5; i++) j.t(kotak(0.12, 0.018, 0.02, 0.005), gelap, px + 0.17, 0.32 + i * 0.24, pz + 0.2);
    // tabung oksigen berjajar di kanan
    for (let i = 0; i < 4; i++) { const z = 3.1 + i * 0.78; j.t(tabung(0.3, 0.3, 1.05, 20), i % 2 ? krem : biru, 16.55, 0.62, z, { gelap: 0.2 }).t(bola(0.3, 16), i % 2 ? krem : biru, 16.55, 1.14, z, { s: [1, 0.6, 1] }).t(cincin(0.305, 0.03, 20), i % 2 ? biru : krem, 16.55, 0.9, z, { r: [PI / 2, 0, 0] }).t(tabung(0.05, 0.05, 0.16, 8), baja, 16.55, 1.36, z).t(cincin(0.08, 0.02, 12), oranye, 16.55, 1.44, z, { r: [PI / 2, 0, 0] }); }
    j.t(kotak(0.12, 0.08, 3.2, 0.03), gelap, 16.2, 0.72, 4.28).t(kotak(0.95, 0.1, 3.3, 0.04), gelap, 16.55, 0.05, 4.28).t(tabung(0.04, 0.04, 2.5, 8), baja, 16.85, 1.3, 4.28, { r: [PI / 2, 0, 0] });
    // pipa di lantai dan karpet lumut
    j.t(tabung(1.35, 1.35, 0.025, 34), '#d7e6d4', 13, 0.015, 5.5).t(tabung(1.12, 1.12, 0.03, 34), '#7fb98a', 13, 0.017, 5.5).t(tabung(0.8, 0.8, 0.035, 34), '#d7e6d4', 13, 0.019, 5.5).t(tabung(0.52, 0.52, 0.04, 34), '#5b9f78', 13, 0.021, 5.5);
    // bak pakis
    for (const [bx, w] of [[9.5, 1.3], [16.4, 1.5]]) { j.t(kotak(w, 0.45, 0.9, 0.08), teal, bx, 0.24, 7.1, { gelap: 0.2 }).t(kotak(w - 0.14, 0.06, 0.76, 0.02), '#5a3b28', bx, 0.46, 7.1); for (let i = 0; i < 22; i++) { const s = a() * 6.3, m = 0.45 + a() * 0.5; j.t(kerucut(0.07, 0.4 + a() * 0.3, 4), ['#4a9636', '#5fae3c', '#7cc653', '#3f8f52'][i % 4], bx + (a() - 0.5) * (w - 0.4) + Math.cos(s) * 0.1, 0.62, 7.1 + (a() - 0.5) * 0.45 + Math.sin(s) * 0.1, { r: [Math.sin(s) * m, 0, -Math.cos(s) * m], s: [1, 1, 0.45], gelap: 0.4 }); } }
    jn.t(kotak(0.6, 0.05, 0.9, 0.02), '#8ff0c0', 8.6, 2.54, 4.3);
    // rusak
    x.t(kotak(3.2, 0.9, 0.95, 0.1), '#8d8579', 13.1, 0.42, 3.3, { r: [0.1, 0.12, 0.08] }).t(cincin(0.62, 0.07, 28), '#8a5a36', 11.6, 0.12, 5, { r: [PI / 2 - 0.15, 0, 0] }).t(tabung(0.27, 0.27, 1.1, 14), '#7c93a0', 14.8, 0.28, 5.6, { r: [PI / 2, 0, 0.7] }); for (let i = 0; i < 4; i++) x.t(tabung(0.3, 0.3, 1.25, 16), i % 2 ? '#a9a294' : '#48617f', 15.6 - i * 0.35, 0.32, 3.6 + i * 0.8, { r: [PI / 2, 0, 0.4 + i * 0.7] });
    for (let i = 0; i < 22; i++) x.t(i % 3 ? batu(0.1 + a() * 0.22) : kotak(0.35 + a() * 0.4, 0.05, 0.25, 0.015), ['#6f7884', '#8b8478', '#57606d', '#a5673a'][i % 4], 9.5 + a() * 7, 0.1 + a() * 0.1, 3 + a() * 4.2, { r: [a() * 3, a() * 3, a() * 3] });
    const g = (...m) => { const o = new T.Group(); for (const [r, mat, b] of m) o.add(this.tambah(r.jadi(), mat, b)); this.s.add(o); return o; }, jadi = g([j, this.mat.halus, true], [jn, this.mat.nyala, false]);
    const k = new Rakit().t(tabung(0.1, 0.12, 0.1, 12), oranye, 0, 0, 0.02, { r: [PI / 2, 0, 0] }); for (let i = 0; i < 5; i++) { const s = i * PI * 0.4; k.t(kotak(0.17, 0.4, 0.03, 0.02), baja, -Math.sin(s) * 0.29, Math.cos(s) * 0.29, 0, { r: [0, 0.5, s] }); }
    this.kipas = this.tambah(k.jadi(), this.mat.halus); this.kipas.position.set(12.1, 0.86, 3.74); jadi.add(this.kipas);
    const isi = new T.CylinderGeometry(0.2, 0.2, 1.2, 18); isi.translate(0, 0.6, 0); this.ukurUdara = new T.Mesh(isi, new T.MeshBasicMaterial({ color: '#8ff0c0' })); this.ukurUdara.position.set(px, 0.32, pz); jadi.add(this.ukurUdara);
    this.ruangan.oksigen = { jadi, rusak: g([x, this.mat.kaku, true], [pr, this.mat.halus, true], [pn, this.mat.nyala, false]), lantai, gelap: this.tirai(OKSIGEN) };
  }
  // Ruang tidur beku: tiga kapsul tegak yang bisa dibuka, kapsul rebah di depan, meja pantau
  buatBeku(pr, pn, lantai) {
    const j = new Rakit(), jn = new Rakit(), x = new Rakit(), a = pengacak(19), krem = '#e9eef2', teal = '#2f8f8a', gelap = '#3d4a63', baja = '#b9c6d3', es = '#dff4ff';
    this.kapsul = {}; this.warga = {}; this.daftarWarga = []; const isi = new T.Group();
    for (const [i, id] of Object.keys(ORANG).entries()) {
      const px = 20 + i * 2, pz = -5.8; j.t(tabung(0.72, 0.8, 0.26, 26), gelap, px, 0.13, pz).t(tabung(0.62, 0.62, 0.05, 26), baja, px, 0.28, pz).t(tabung(0.72, 0.72, 0.3, 26), krem, px, 2.16, pz, { gelap: 0.2 }).t(bola(0.68, 18), krem, px, 2.3, pz, { s: [1, 0.3, 1] }).t(cincin(0.7, 0.045, 26), teal, px, 2.02, pz, { r: [PI / 2, 0, 0] }).t(cincin(0.7, 0.045, 26), teal, px, 0.27, pz, { r: [PI / 2, 0, 0] });
      j.t(kotak(1.16, 1.75, 0.12, 0.04), '#8fa3b8', px, 1.14, pz - 0.5).t(kotak(0.12, 1.75, 0.3, 0.04), krem, px - 0.62, 1.14, pz - 0.2).t(kotak(0.12, 1.75, 0.3, 0.04), krem, px + 0.62, 1.14, pz - 0.2); jn.t(kotak(0.46, 0.1, 0.03, 0.02), '#8fe6ff', px, 2.18, pz + 0.71); for (const q of [-1, 1]) j.t(tabung(0.06, 0.06, 0.8, 8), baja, px + q * 0.45, 2.6, pz - 0.25);
      const A = buatAstronot(id, this.mat, 'tidur'); A.g.position.set(px, 0.3, pz - 0.05); A.kepala.rotation.x = 0.14; A.g.traverse((m) => { if (m.isMesh) m.castShadow = false; }); const kaca = new T.Mesh(new T.CylinderGeometry(0.66, 0.66, 1.76, 24, 1, true, -PI / 2, PI), new T.MeshLambertMaterial({ color: '#9fe0ff', emissive: '#12445e', transparent: true, opacity: 0.4, depthWrite: false })); kaca.position.set(px, 1.15, pz); isi.add(A.g, kaca); this.kapsul[id] = [A.g, kaca];
      const w = buatAstronot(id, this.mat); w.g.visible = false; w.g.traverse((m) => { if (m.isMesh) m.receiveShadow = false; }); this.s.add(w.g); this.warga[id] = { A: w, jalan: 0, laju: 0 };
    }
    // kapsul rebah di depan: sebagian penumpang lain
    for (let i = 0; i < 4; i++) { const px = 20.2 + i * 1.2; j.t(kotak(0.95, 0.4, 1.15, 0.12), krem, px, 0.24, 1.2, { gelap: 0.2 }).t(kotak(0.98, 0.07, 1.18, 0.03), teal, px, 0.36, 1.2).t(kapsul(0.3, 0.45), '#a9dcf2', px, 0.44, 1.2, { r: [PI / 2, 0, 0], s: [1, 1, 0.62] }); jn.t(kotak(0.18, 0.05, 0.03, 0.01), '#8ff0a0', px, 0.2, 1.79); }
    // meja pantau dan denyut penumpang
    j.t(kotak(0.8, 0.8, 2, 0.08), krem, 25.55, 0.42, -1.9, { gelap: 0.2 }).t(kotak(0.86, 0.08, 2.06, 0.03), gelap, 25.55, 0.85, -1.9); for (const z of [-2.5, -1.4]) { j.t(kotak(0.07, 0.55, 0.85, 0.03), gelap, 25.6, 1.25, z, { r: [0, 0, -0.12] }); jn.t(kotak(0.03, 0.44, 0.74, 0.02), '#134a5e', 25.555, 1.255, z, { r: [0, 0, -0.12] }); for (let i = 0; i < 9; i++) jn.t(kotak(0.02, [0.03, 0.03, 0.2, 0.08, 0.03][i % 5], 0.045, 0.005), '#8ff0c0', 25.53, 1.25 + (i % 5 === 3 ? -0.04 : 0), z - 0.3 + i * 0.075); }
    j.t(tabung(0.24, 0.24, 0.08, 16), teal, 24.85, 0.5, -1.9).t(tabung(0.04, 0.12, 0.46, 8), gelap, 24.85, 0.24, -1.9);
    // embun beku di lantai dan garis cahaya
    for (let i = 0; i < 26; i++) j.t(batu(0.05 + a() * 0.09, 1), es, 18.4 + a() * 7.2, 0.01, -5.1 + a() * 0.5, { s: [1.6, 0.2, 1] }); for (const z of [-3.1, -0.4]) jn.t(kotak(6.4, 0.012, 0.05, 0.004), '#7fd8f2', 21.8, 0.012, z);
    jn.t(kotak(0.6, 0.05, 0.9, 0.02), '#8ff0c0', 17.4, 2.54, -4.1); for (let i = 0; i < 4; i++) jn.t(kotak(0.9, 0.07, 0.05, 0.02), '#bfeeff', 19 + i * 2, 2.3, -6.37);
    // rusak
    for (let i = 0; i < 24; i++) x.t(i % 3 ? batu(0.1 + a() * 0.22) : kotak(0.35 + a() * 0.4, 0.05, 0.25, 0.015), ['#6f7884', '#8b98a8', '#57606d', es][i % 4], 18.4 + a() * 7, 0.1 + a() * 0.1, -4.6 + a() * 5, { r: [a() * 3, a() * 3, a() * 3] }); for (let i = 0; i < 6; i++) x.t(tabung(0.02, 0.02, 0.9 + a() * 0.7, 5), i % 2 ? '#2c3444' : '#a5402f', 18.6 + i * 1.4, 2, -6, { r: [0.15, 0, (a() - 0.5) * 0.9] });
    const g = (...m) => { const o = new T.Group(); for (const [r, mat, b] of m) o.add(this.tambah(r.jadi(), mat, b)); this.s.add(o); return o; }; g([j, this.mat.halus, true]).add(isi); // kapsulnya utuh sejak awal, cuma ruangannya yang mati
    this.ruangan.beku = { jadi: g([jn, this.mat.nyala, false]), rusak: g([x, this.mat.kaku, true], [pr, this.mat.halus, true], [pn, this.mat.nyala, false]), lantai, gelap: this.tirai(BEKU) };
    this.kabutBeku = Array.from({ length: 7 }, (_, i) => { const m = this.tambah(bola(0.4, 10), new T.MeshBasicMaterial({ color: '#dff4ff', transparent: true, opacity: 0.12, depthWrite: false }), false); m.userData.f = i / 7; return m; });
  }
  // Kandang: rumput hijau, inkubator, sarang, tempat pakan
  buatKandang(pr, pn, lantai) {
    const j = new Rakit(), jn = new Rakit(), x = new Rakit(), a = pengacak(27), krem = '#f4efe6', teal = '#2f8f8a', oranye = '#ee8840', gelap = '#4b566b', kayu = '#b9824c', jerami = ['#e9c766', '#dcb450', '#f3d88a'];
    j.t(kotak(1.8, 0.85, 1, 0.14), krem, -7.45, 0.44, 7.95, { gelap: 0.15 }).t(kotak(1.86, 0.2, 1.05, 0.06), teal, -7.45, 0.14, 7.95).t(tabung(0.52, 0.56, 0.1, 24), gelap, -7.75, 0.9, 7.95).t(kotak(0.5, 0.36, 0.08, 0.03), gelap, -6.9, 1.08, 7.85, { r: [-0.3, 0, 0] }); jn.t(kotak(0.42, 0.28, 0.02, 0.01), '#ffcf7a', -6.9, 1.09, 7.9, { r: [-0.3, 0, 0] });
    j.t(kotak(2, 0.4, 0.75, 0.05), kayu, -1.45, 0.2, 7.8, { gelap: 0.25 }).t(kotak(2.06, 0.08, 0.8, 0.03), '#d9a86a', -1.45, 0.4, 7.8); for (const q of [-1.95, -0.95]) { j.t(cincin(0.27, 0.09, 18), jerami[1], q, 0.45, 7.8, { r: [PI / 2, 0, 0] }); for (let i = 0; i < 14; i++) { const s = a() * 6.3; j.t(tabung(0.012, 0.012, 0.3, 4), jerami[i % 3], q + Math.cos(s) * 0.25, 0.5, 7.8 + Math.sin(s) * 0.22, { r: [PI / 2 + a() - 0.5, s, 0] }); } }
    j.t(kotak(1.15, 0.34, 0.75, 0.06), teal, -7.75, 0.2, 11.85, { gelap: 0.2 }).t(kotak(0.98, 0.05, 0.58, 0.02), '#3c3a40', -7.75, 0.36, 11.85).t(tabung(0.05, 0.05, 1, 8), gelap, -8.25, 0.6, 12.15).t(tabung(0.24, 0.12, 0.36, 14), krem, -8.2, 1.15, 12.12);
    for (const [px, pz, s] of [[-0.85, 11.85, 0], [-0.95, 11, 0.5]]) { /* jerami ikat di sudut, di luar jangkauan jalan */ j.t(kotak(0.7, 0.42, 0.5, 0.08), jerami[1], px, 0.22, pz, { r: [0, s, 0], gelap: 0.25 }); for (const q of [-0.18, 0.18]) j.t(kotak(0.04, 0.44, 0.52, 0.01), '#a5673a', px + q * Math.cos(s), 0.22, pz - q * Math.sin(s), { r: [0, s, 0] }); }
    for (let i = 0; i < 70; i++) { const px = -7.9 + a() * 7, pz = 8.8 + a() * 3.4; j.t(kerucut(0.035, 0.1 + a() * 0.1, 4), ['#6fae4a', '#8cc45c', '#5a9a40'][i % 3], px, 0.05, pz, { r: [(a() - 0.5) * 0.6, 0, (a() - 0.5) * 0.6] }); } for (let i = 0; i < 26; i++) j.t(kotak(0.24, 0.012, 0.02, 0.004), jerami[i % 3], -3.4 + a() * 2.8, 0.012, 8.4 + a() * 1.4, { r: [0, a() * 3, 0] });
    this.ruangan.kandang = this.kumpul(j, jn, x, pr, pn, lantai, KANDANG, a);
    this.isiPakan = this.tambah(kotak(0.94, 0.16, 0.54, 0.05), new T.MeshLambertMaterial({ color: '#d9b04a' }), false); this.isiPakan.position.set(-7.75, 0.38, 11.85);
    const kubah = new T.Mesh(bola(0.5, 20), new T.MeshLambertMaterial({ color: '#ffe7b0', emissive: '#5a3a08', transparent: true, opacity: 0.32, depthWrite: false })); kubah.position.set(-7.75, 1.05, 7.95); this.telurEram = this.tambah(bola(0.2, 16).scale(1, 1.28, 1), new T.MeshLambertMaterial({ color: '#fff0d8', emissive: '#7a4a10' }), false); this.telurEram.position.set(-7.75, 1.2, 7.95); this.kubah = kubah; this.s.add(kubah);
    this.telurSarang = [-2.04, -1.88, -1.95, -1.03, -0.88, -0.95].map((px, i) => { const m = this.tambah(bola(0.085, 12).scale(1, 1.25, 1), new T.MeshLambertMaterial({ color: i % 2 ? '#f3d9b8' : '#fff3e2' })); m.position.set(px, 0.53, 7.76 + (i % 3 === 2 ? 0.12 : 0)); return m; }); this.ternak = []; this.daftarTernak = [];
  }
  // Kolam: bak air dengan ikan yang berenang, bibit, dan pakan
  buatKolam(pr, pn, lantai) {
    const j = new Rakit(), jn = new Rakit(), x = new Rakit(), a = pengacak(31), krem = '#f4efe6', teal = '#2f8f8a', oranye = '#ee8840', gelap = '#4b566b', cx = 4.7, cz = 10.2;
    for (const s of [-1, 1]) j.t(kotak(4.6, 0.5, 0.3, 0.1), krem, cx, 0.25, cz + s * 1.15, { gelap: 0.2 }).t(kotak(0.3, 0.5, 2.6, 0.1), krem, cx + s * 2.15, 0.25, cz, { gelap: 0.2 }).t(kotak(4.64, 0.07, 0.34, 0.03), teal, cx, 0.5, cz + s * 1.15).t(kotak(0.34, 0.07, 2.64, 0.03), teal, cx + s * 2.15, 0.5, cz); j.t(kotak(4.1, 0.06, 2.1, 0.02), '#1f6f95', cx, 0.05, cz);
    for (let i = 0; i < 22; i++) j.t(batu(0.06 + a() * 0.09, 1), ['#8fa3ad', '#b9c6cc', '#6f8a96'][i % 3], cx - 1.9 + a() * 3.8, 0.1, cz - 0.9 + a() * 1.8, { s: [1, 0.6, 1] }); for (let i = 0; i < 7; i++) j.t(kerucut(0.03, 0.26 + a() * 0.1, 4), '#3f9a5e', cx - 1.75 + (i % 3) * 0.12, 0.2, cz - 0.75 + Math.floor(i / 3) * 0.14, { r: [(a() - 0.5) * 0.5, 0, (a() - 0.5) * 0.5] });
    j.t(tabung(0.07, 0.07, 1.4, 10), gelap, 6.6, 0.75, 8.8).t(tabung(0.07, 0.07, 0.7, 10), gelap, 6.6, 1.42, 9.1, { r: [PI / 2, 0, 0] }).t(tabung(0.09, 0.09, 0.14, 10), oranye, 6.6, 1.34, 9.42);
    j.t(kotak(1.6, 0.5, 0.75, 0.1), krem, 1.2, 0.25, 7.8, { gelap: 0.2 }).t(kotak(1.64, 0.08, 0.79, 0.03), teal, 1.2, 0.5, 7.8).t(kotak(1.5, 0.05, 0.66, 0.02), gelap, 1.2, 1.1, 7.8); for (let i = 0; i < 5; i++) jn.t(bola(0.035, 8), '#ffb04a', 0.72 + i * 0.24, 0.7 + (i % 2) * 0.16, 7.86, { s: [1.7, 1, 0.7] }); jn.t(kotak(1.3, 0.03, 0.08, 0.01), '#bfeeff', 1.2, 1.06, 7.8);
    j.t(tabung(0.4, 0.42, 0.75, 18), oranye, 7.85, 0.38, 11.9, { gelap: 0.2 }).t(tabung(0.43, 0.43, 0.08, 18), krem, 7.85, 0.76, 11.9).t(bola(0.4, 14), krem, 7.85, 0.78, 11.9, { s: [1, 0.35, 1] }).t(kotak(0.24, 0.16, 0.1, 0.03), '#d9b04a', 7.62, 0.42, 11.55, { r: [0, 0.6, 0] });
    for (let i = 0; i < 10; i++) j.t(kotak(0.36, 0.012, 0.16, 0.005), '#9fd4e6', cx - 2 + a() * 4.2, 0.01, (i % 2 ? 8.5 : 11.85) + (a() - 0.5) * 0.3);
    this.ruangan.kolam = this.kumpul(j, jn, x, pr, pn, lantai, KOLAM, a);
    this.airKolam = this.tambah(new T.PlaneGeometry(4.1, 2.1, 10, 6).rotateX(-PI / 2), new T.MeshLambertMaterial({ color: '#58c4ee', emissive: '#0b3f60', transparent: true, opacity: 0.5, depthWrite: false }), false); this.airKolam.position.set(cx, 0.42, cz); const tk = new T.Mesh(kotak(1.5, 0.52, 0.66, 0.03), this.mat.air); tk.position.set(1.2, 0.8, 7.8); this.akuarium = tk; this.s.add(tk);
    const teratai = new Rakit(); for (const [px, pz, u] of [[3.1, 9.45, 0.2], [3.45, 9.35, 0.14], [6.3, 10.95, 0.19], [5.95, 11.05, 0.12]]) teratai.t(tabung(u, u, 0.02, 14), '#5fae4a', px, 0.44, pz); teratai.t(batu(0.07, 1), '#ff9cc0', 3.12, 0.49, 9.45).t(batu(0.035, 1), '#ffe27a', 3.12, 0.54, 9.45); this.teratai = this.tambah(teratai.jadi());
    this.ikan = Array.from({ length: IKAN_PENUH }, (_, i) => { const m = this.tambah(geoHasil('nila'), this.mat.halus, false); m.visible = false; m.userData = { f: i * 2.4, v: (0.35 + a() * 0.35) * (i % 2 ? 1 : -1), rx: 0.7 + a() * 0.85, rz: 0.3 + a() * 0.35, y: 0.12 + a() * 0.12 }; return m; });
    // joran, tali, pelampung
    const jr = new Rakit(); jr.t(tabung(0.012, 0.03, 1.5, 7), '#a5673a', 0, 0.75, 0).t(tabung(0.04, 0.04, 0.3, 8), '#2f3a4c', 0, 0.12, 0).t(cincin(0.05, 0.02, 10), oranye, 0.05, 0.32, 0); this.joran = this.tambah(jr.jadi()); this.tali = this.tambah(tabung(0.006, 0.006, 1, 4), new T.MeshBasicMaterial({ color: '#fff8ea' }), false); const pl = new Rakit(); pl.t(bola(0.075, 12), '#e8382b', 0, 0.02, 0).t(bola(0.074, 12), '#ffffff', 0, -0.015, 0).t(tabung(0.012, 0.012, 0.12, 6), '#fff8ea', 0, 0.1, 0); this.pelampung = this.tambah(pl.jadi(), this.mat.halus, false); this.pancing(null);
  }
  // Anjungan: kemudi menghadap jendela besar, radio, meja peta, reaktor, kursi kapten
  buatAnjungan(pr, pn, lantai) {
    const j = new Rakit(), jn = new Rakit(), x = new Rakit(), a = pengacak(41), krem = '#f4efe6', teal = '#2f8f8a', oranye = '#ee8840', gelap = '#2f3a4c', baja = '#b9c6d3', layar = '#134a5e';
    // kemudi
    j.t(kotak(3, 0.8, 0.8, 0.12), krem, 30.6, 0.42, -5.85, { gelap: 0.2 }).t(kotak(3.06, 0.1, 0.9, 0.04), gelap, 30.6, 0.86, -5.8, { r: [0.12, 0, 0] }).t(kotak(3.04, 0.12, 0.84, 0.04), teal, 30.6, 0.12, -5.85);
    for (const [q, w] of [[-1.02, 0.85], [0, 0.95], [1.02, 0.85]]) { j.t(kotak(w, 0.55, 0.07, 0.03), gelap, 30.6 + q, 1.25, -6, { r: [-0.18, -q * 0.22, 0] }); jn.t(kotak(w - 0.1, 0.45, 0.02, 0.01), layar, 30.6 + q, 1.255, -5.955, { r: [-0.18, -q * 0.22, 0] }); }
    for (let i = 0; i < 12; i++) jn.t(kotak(0.05, 0.08 + a() * 0.2, 0.01, 0.004), i % 3 ? '#8ff0c0' : '#ffd34d', 29.3 + i * 0.05, 1.2, -5.92, { r: [-0.18, 0.2, 0] }); jn.t(cincin(0.15, 0.01, 24), '#8fe6ff', 30.6, 1.27, -5.93, { r: [-0.18, 0, 0] }).t(bola(0.03, 8), '#ffd34d', 30.68, 1.31, -5.92); for (let i = 0; i < 4; i++) jn.t(kotak(0.55 - i * 0.1, 0.03, 0.01, 0.004), '#8ff0e0', 31.55, 1.38 - i * 0.08, -5.92, { r: [-0.18, -0.2, 0] }); for (let i = 0; i < 9; i++) jn.t(kotak(0.08, 0.03, 0.06, 0.01), ['#ff6a4d', '#ffd34d', '#8ff0a0'][i % 3], 29.4 + i * 0.13 + (i > 4 ? 0.75 : 0), 0.94, -5.6);
    j.t(tabung(0.05, 0.07, 0.3, 10), gelap, 30.6, 1, -5.48, { r: [0.5, 0, 0] }).t(cincin(0.2, 0.035, 22), oranye, 30.6, 1.13, -5.38, { r: [-0.5, 0, 0] }).t(kotak(0.36, 0.035, 0.035, 0.01), gelap, 30.6, 1.13, -5.38);
    // radio
    j.t(kotak(1.5, 0.75, 0.7, 0.1), '#b9824c', 27.7, 0.4, -5.95, { gelap: 0.25 }).t(kotak(1.15, 0.6, 0.4, 0.1), krem, 27.7, 1.08, -5.98).t(tabung(0.17, 0.17, 0.05, 18), gelap, 27.42, 1.12, -5.77, { r: [PI / 2, 0, 0] }).t(tabung(0.055, 0.055, 0.07, 10), oranye, 27.85, 0.98, -5.76, { r: [PI / 2, 0, 0] }).t(tabung(0.055, 0.055, 0.07, 10), oranye, 28.05, 0.98, -5.76, { r: [PI / 2, 0, 0] }).t(tabung(0.012, 0.012, 1, 5), baja, 28.1, 1.8, -6.05, { r: [0, 0, -0.25] }).t(kotak(0.14, 0.34, 0.1, 0.04), '#e5533a', 27.02, 0.95, -5.75, { r: [0, 0, 0.2] }); jn.t(kotak(0.36, 0.12, 0.02, 0.01), '#ffcf7a', 27.95, 1.2, -5.775);
    // reaktor
    j.t(tabung(0.62, 0.72, 0.4, 22), gelap, 34.1, 0.2, -1.8).t(tabung(0.62, 0.62, 0.22, 22), krem, 34.1, 1.75, -1.8).t(bola(0.58, 18), krem, 34.1, 1.84, -1.8, { s: [1, 0.4, 1] }).t(cincin(0.6, 0.05, 24), oranye, 34.1, 0.42, -1.8, { r: [PI / 2, 0, 0] }).t(cincin(0.6, 0.05, 24), oranye, 34.1, 1.63, -1.8, { r: [PI / 2, 0, 0] }).t(kotak(0.4, 0.3, 0.6, 0.08), teal, 33.55, 0.62, -1.8, { r: [0, 0, 0.35] }).t(kotak(0.05, 0.16, 0.42, 0.02), gelap, 33.38, 0.72, -1.8, { r: [0, 0, 0.35] }).t(tabung(0.09, 0.09, 1.2, 10), baja, 34.55, 1.2, -2.75, { r: [0.5, 0, 0] }); for (let i = 0; i < 4; i++) j.t(kotak(0.08, 1.2, 0.08, 0.03), krem, 34.1 + Math.cos(i * PI / 2 + 0.78) * 0.58, 1, -1.8 + Math.sin(i * PI / 2 + 0.78) * 0.58);
    // meja peta dan kursi kapten
    j.t(tabung(0.7, 0.78, 0.12, 30), gelap, 30.6, 0.78, -1.35).t(tabung(0.24, 0.42, 0.72, 16), krem, 30.6, 0.37, -1.35, { gelap: 0.2 }).t(cincin(0.71, 0.04, 30), teal, 30.6, 0.84, -1.35, { r: [PI / 2, 0, 0] }); jn.t(tabung(0.6, 0.6, 0.02, 30), '#0f3f55', 30.6, 0.85, -1.35);
    j.t(tabung(0.36, 0.42, 0.12, 18), gelap, 27.5, 0.07, 0.9).t(tabung(0.08, 0.08, 0.35, 10), baja, 27.5, 0.28, 0.9).t(kotak(0.8, 0.18, 0.75, 0.08), '#a5403a', 27.5, 0.5, 0.9).t(kotak(0.2, 0.95, 0.75, 0.08), '#a5403a', 27.13, 0.95, 0.9, { r: [0, 0, 0.12] }).t(kotak(0.22, 0.22, 0.45, 0.08), krem, 27.05, 1.4, 0.9, { r: [0, 0, 0.12] }); for (const q of [-1, 1]) j.t(kotak(0.55, 0.08, 0.12, 0.03), gelap, 27.5, 0.75, 0.9 + q * 0.4);
    // pohon jeruk kapten
    j.t(tabung(0.24, 0.18, 0.34, 16), oranye, 34.3, 0.17, 1.2).t(tabung(0.035, 0.05, 0.6, 7), '#8a5a34', 34.3, 0.6, 1.2).t(batu(0.34, 1), '#4f9a3c', 34.3, 1.05, 1.2, { gelap: 0.3 }).t(batu(0.22, 1), '#6fbf4a', 34.45, 1.28, 1.25).t(bola(0.07, 10), '#ff9a2c', 34.12, 0.95, 1.5);
    for (const z of [-3.2, 0.6]) jn.t(kotak(6.2, 0.012, 0.05, 0.004), '#7fd8f2', 30.6, 0.012, z); jn.t(kotak(0.6, 0.05, 0.9, 0.02), '#8ff0c0', 26.2, 2.54, -4.1);
    this.ruangan.anjungan = this.kumpul(j, jn, x, pr, pn, lantai, ANJUNGAN, a);
    this.inti = this.tambah(tabung(0.42, 0.42, 1.1, 20), new T.MeshBasicMaterial({ color: '#ffb04a', transparent: true, opacity: 0.85 }), false); this.inti.geometry.translate(0, 0.55, 0); this.inti.position.set(34.1, 0.48, -1.8); this.lampuRadio = this.tambah(bola(0.06, 10), new T.MeshBasicMaterial({ color: '#ff5a4d' }), false); this.lampuRadio.position.set(28.22, 1.45, -5.95);
    // peta perjalanan mengambang di atas meja
    const hm = (c, o) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false }); this.holo = new T.Group(); this.holo.position.set(30.6, 1.18, -1.35); const garis = new T.Mesh(kotak(0.86, 0.012, 0.012, 0.004), hm('#8fe6ff', 0.6)), tuju = new T.Mesh(bola(0.13, 16), hm('#7fe0c8', 0.85)); tuju.position.x = 0.44; this.holoSabuk = new T.Group(); for (let i = 0; i < 14; i++) { const m = new T.Mesh(batu(0.018 + a() * 0.018), hm('#ffd9a0', 0.9)); m.position.set((a() - 0.5) * 0.06, (a() - 0.5) * 0.3, (a() - 0.5) * 0.4); this.holoSabuk.add(m); } this.holoKapal = new T.Mesh(kerucut(0.05, 0.14, 10).rotateZ(-PI / 2), hm('#ffd34d', 1)); this.holo.add(garis, tuju, this.holoSabuk, this.holoKapal); this.s.add(this.holo);
    // planet tujuan, makin besar makin dekat
    this.tujuan = this.tambah(new T.SphereGeometry(1, 40, 28), new T.MeshLambertMaterial({ emissive: '#0a1c26' }), false); this.tujuan.receiveShadow = false;
  }
  gambarAnjungan(k, w) {
    const ada = !!this.terbuka.anjungan, jl = k.jalan || { sisa: JARAK }, maju = Math.min(1, Math.max(0, 1 - jl.sisa / JARAK)), jalan = jl.laju > 0 && k.bakar > 0 && !k.mendarat; for (const m of [this.inti, this.lampuRadio, this.holo]) m.visible = ada; this.tujuan.visible = ada && !k.mendarat; if (!ada) return;
    this.inti.scale.y = Math.max(0.03, (k.bakar || 0) / BAKAR_PENUH); this.inti.material.color.set(jalan ? '#ffb04a' : '#a5673a'); this.inti.material.opacity = 0.75 + (jalan ? Math.sin(w * 6) * 0.15 : 0); this.lampuRadio.material.color.set(this.pesanBaru && Math.sin(w * 6) > 0 ? '#ff5a4d' : this.pesanBaru ? '#5a1a16' : '#3f5a4a'); this.lampuRadio.scale.setScalar(this.pesanBaru ? 1.4 : 1);
    this.holoKapal.position.x = -0.43 + (k.mendarat ? 0.86 : maju * 0.7); this.holoSabuk.visible = !jl.sabuk; this.holo.rotation.y = Math.sin(w * 0.25) * 0.5; this.holo.position.y = 1.18 + Math.sin(w * 1.4) * 0.015;
    if (!this.tujuan.visible) return; if (!this.tujuan.material.map) { this.tujuan.material.map = kulitPlanet(pengacak(15)); this.tujuan.material.needsUpdate = true; } const u = 1.6 + maju * maju * 11; this.tujuan.scale.setScalar(u); this.tujuan.position.set(50, -25, -68); this.tujuan.rotation.y = w * 0.03;
  }
  // ---- setelah mendarat: tanah, batu, dan kehidupan yang menyebar dari kapal ----
  buatPlanet() {
    const g = this.planet = new T.Group(), a = pengacak(61), pl = new T.PlaneGeometry(170, 110, 84, 56).rotateX(-PI / 2), p = pl.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, (a() - 0.5) * 0.16); pl.computeVertexNormals(); pl.setAttribute('color', new T.BufferAttribute(new Float32Array(p.count * 3), 3)); this.tanah = new T.Mesh(pl, new T.MeshLambertMaterial({ vertexColors: true, flatShading: true })); this.tanah.position.set(8, -1.62, -8); this.tanah.receiveShadow = true; g.add(this.tanah);
    const ruang = [KEBUN, KAMAR, DAPUR, BENGKEL, OKSIGEN, BEKU, KANDANG, KOLAM, ANJUNGAN], luar = (x, z, m) => Math.min(...ruang.map((q) => Math.hypot(Math.max(q.x0 - x, 0, x - q.x1), Math.max(q.z0 - z, 0, z - q.z1)))) > m; this.jauhKapal = (x, z) => Math.min(...ruang.map((q) => Math.hypot(Math.max(q.x0 - x, 0, x - q.x1), Math.max(q.z0 - z, 0, z - q.z1))));
    const jalan = (x, z, m = 0) => x > -12 - m && x < 36 + m && z > 10.6 - m && z < 29.5 + m, benda = (x, z) => (x > 10.8 && x < 15.4 && z < 13) || (x > LADANG_LUAR.x0 - 0.7 && x < LADANG_LUAR.x1 + 0.7 && z > LADANG_LUAR.z0 - 0.7 && z < LADANG_LUAR.z1 + 0.7) || Math.hypot(x - TERAS.x, z - TERAS.z) < 3.7 || Math.hypot(x - SUMBER.x, z - SUMBER.z) < 2.4 || Math.hypot(x - BUKIT.x, z - BUKIT.z) < 2.4 || Math.hypot(x - WAHANA.x, z - WAHANA.z) < 2.6 || BIJIH.some(([p, q]) => Math.hypot(x - p, z - q) < 1);
    const batuan = new Rakit(), coklat = ['#a5764c', '#8f6440', '#b98a5e'], bt = (x, z, u, i) => batuan.t(batu(u), coklat[i % 3], x, -1.55, z, { r: [a() * 3, a() * 3, 0], s: [1.2, 0.8, 1] }); for (let i = 0; i < 80; i++) { const x = 10 + (a() - 0.5) * 100, z = (a() - 0.5) * 74; if (luar(x, z, 2) && !jalan(x, z, 0.8)) bt(x, z, 0.2 + a() * 0.8, i); }
    for (let i = 0; i < 34; i++) { bt(-13.2 - a() * 0.9, 12 + i * 0.58, 0.45 + a() * 0.6, i); bt(37.2 + a() * 0.9, 10 + i * 0.62, 0.45 + a() * 0.6, i); } for (let i = 0; i < 70; i++) bt(-13 + i * 0.73, 30.5 + a() * 0.7, 0.22 + a() * 0.3, i); g.add(new T.Mesh(batuan.jadi(), this.mat.kaku));
    const titik = Array.from({ length: 1900 }, () => ({ x: 10 + (a() - 0.5) * 92, z: 2 + (a() - 0.5) * 72, u: 0.8 + a() * 1.2, s: a() * 6, pohon: a() < 0.2 })).filter((q) => luar(q.x, q.z, q.pohon ? 2.4 : 1) && !benda(q.x, q.z) && !(q.pohon && (jalan(q.x, q.z, 0.6) || q.z > 28))).map((q) => ({ ...q, j: this.jauhKapal(q.x, q.z) + a() * 3 })).sort((x, y) => x.j - y.j);
    const sebar = (geo, d, mat = this.mat.kaku) => { const m = new T.InstancedMesh(geo, mat, Math.max(1, d.length)); d.forEach((q, i) => m.setMatrixAt(i, this.letak(q.x, q.y ?? -1.6, q.z, q.s, q.u))); m.frustumCulled = false; g.add(m); return m; };
    this.hidupLuar = [(q) => !q.pohon && q.s < 4.2, (q) => !q.pohon && q.s >= 4.2, (q) => q.pohon].map((f, i) => { const d = titik.filter(f); return { m: sebar([geoSemak(1), geoBunga(), geoPohon()][i], d), d }; });
    this.tanaman = [geoSemak(1), geoBunga(), geoPohon()].map((q) => { const m = new T.InstancedMesh(q, this.mat.kaku, HIJAU_PENUH); m.count = 0; m.castShadow = true; m.frustumCulled = false; g.add(m); return m; });
    this.buatHalaman(g, a); this.perintis = new T.Mesh(geoPerintis(), this.mat.halus); this.perintis.scale.setScalar(1.5); this.perintis.castShadow = true; g.add(this.perintis); this.s.add(g);
  }
  letak(x, y, z, putar = 0, u = 1) { const M = this._M ||= new T.Matrix4(), Q = this._Q ||= new T.Quaternion(), E = this._E ||= new T.Euler(), V = this._V ||= new T.Vector3(), S = this._S ||= new T.Vector3(); return M.compose(V.set(x, y, z), Q.setFromEuler(E.set(0, putar, 0)), S.setScalar(u)); }
  // Semua yang bisa didatangi di luar kapal
  buatHalaman(g, a) {
    const j = new Rakit(), n = new Rakit(), Y = TANAH, krem = '#f4efe6', teal = '#2f8f8a', oranye = '#ee8840', gelap = '#4b566b', kayu = '#b9824c', kayu2 = '#a06d3c', baja = '#b9c6d3', pasang = (r, mat = this.mat.halus, b = true) => { const m = new T.Mesh(r.jadi(), mat); m.castShadow = m.receiveShadow = b; g.add(m); return m; };
    // tanjakan dari ruang oksigen
    const pj = Math.hypot(3.3, TANAH), mir = Math.atan2(-TANAH, 3.3); j.t(kotak(2.6, 0.12, pj, 0.04), '#8d99a8', 13.1, TANAH / 2 - 0.05, 9.35, { r: [mir, 0, 0] }); for (let i = 0; i < 8; i++) j.t(kotak(2.4, 0.04, 0.09, 0.02), i % 2 ? '#ffd34d' : gelap, 13.1, -0.12 - i * 0.187, 8 + i * 0.4, { r: [mir, 0, 0] });
    for (const s of [-1, 1]) { j.t(kotak(0.12, 0.2, pj, 0.05), oranye, 13.1 + s * 1.34, TANAH / 2 + 0.04, 9.35, { r: [mir, 0, 0] }).t(tabung(0.05, 0.05, 2, 8), krem, 13.1 + s * 1.5, 0.6, 7.75).t(tabung(0.05, 0.05, 1.7, 8), baja, 13.1 + s * 1.36, -0.62, 10.9); n.t(bola(0.1, 10), '#ffe6a6', 13.1 + s * 1.5, 1.66, 7.75).t(bola(0.1, 10), '#ffe6a6', 13.1 + s * 1.36, 0.28, 10.9); }
    // pagar kebun luar dan tanahnya
    const L = LADANG_LUAR, lw = L.x1 - L.x0, ll = L.z1 - L.z0, cx = (L.x0 + L.x1) / 2, cz = (L.z0 + L.z1) / 2; j.t(kotak(lw + 0.3, 0.06, ll + 0.3, 0.03), '#7a4c30', cx, Y - 0.005, cz); for (const s of [-1, 1]) j.t(kotak(lw + 0.5, 0.18, 0.16, 0.05), kayu, cx, Y + 0.06, cz + s * (ll / 2 + 0.17), { gelap: 0.2 }).t(kotak(0.16, 0.18, ll + 0.5, 0.05), kayu, cx + s * (lw / 2 + 0.17), Y + 0.06, cz, { gelap: 0.2 });
    j.t(tabung(0.05, 0.06, 1.1, 7), kayu2, L.x1 + 0.7, Y + 0.55, L.z1 + 0.3).t(kotak(0.95, 0.42, 0.07, 0.04), kayu, L.x1 + 0.7, Y + 1.05, L.z1 + 0.34).t(batu(0.09, 1), '#6fcf4a', L.x1 + 0.7, Y + 1.08, L.z1 + 0.4, { s: [1.6, 0.8, 0.5] });
    // mata air
    for (let i = 0; i < 17; i++) { const s = i / 17 * 6.283; j.t(batu(0.26 + a() * 0.14), ['#a79a8c', '#8f8478', '#bcae9e'][i % 3], SUMBER.x + Math.cos(s) * 1.42, Y + 0.08, SUMBER.z + Math.sin(s) * 0.98, { r: [a() * 3, a() * 3, 0] }); } this.airSumber = new T.Mesh(new T.CircleGeometry(1.35, 26).rotateX(-PI / 2), new T.MeshLambertMaterial({ color: '#58c4ee', emissive: '#0b3f60', transparent: true, opacity: 0.85 })); this.airSumber.scale.z = 0.7; this.airSumber.position.set(SUMBER.x, Y + 0.1, SUMBER.z); g.add(this.airSumber); this.riak = [0, 1, 2].map((i) => { const m = new T.Mesh(new T.RingGeometry(0.9, 1, 28).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: '#dff6ff', transparent: true, opacity: 0, depthWrite: false })); m.userData.f = i / 3; m.position.set(SUMBER.x, Y + 0.12, SUMBER.z); g.add(m); return m; });
    // wahana Perintis
    const wx = WAHANA.x, wz = WAHANA.z; j.t(tabung(0.95, 1.15, 0.5, 8), '#c9b48f', wx, Y + 0.95, wz, { gelap: 0.25 }).t(tabung(0.5, 0.95, 0.45, 8), '#d9c7a6', wx, Y + 1.42, wz).t(kotak(0.7, 0.05, 1.2, 0.02), '#9c8f7c', wx + 1.05, Y + 0.45, wz + 0.35, { r: [0, 0.2, -0.62] }).t(tabung(0.02, 0.02, 1.3, 5), baja, wx - 0.2, Y + 2.2, wz, { r: [0, 0, 0.14] }).t(kotak(0.55, 0.34, 0.03, 0.01), oranye, wx - 0.02, Y + 2.62, wz, { r: [0, 0, 0.14] }).t(tabung(0.42, 0.3, 0.22, 14), '#4b4a4a', wx, Y + 0.55, wz); for (let i = 0; i < 4; i++) { const s = i * PI / 2 + 0.78; j.t(tabung(0.05, 0.06, 1.15, 7), baja, wx + Math.cos(s) * 1.12, Y + 0.46, wz + Math.sin(s) * 0.95, { r: [Math.sin(s) * 0.45, 0, -Math.cos(s) * 0.45] }).t(tabung(0.2, 0.24, 0.07, 12), gelap, wx + Math.cos(s) * 1.34, Y + 0.05, wz + Math.sin(s) * 1.16); }
    // bukit kecil untuk pohon kapten
    j.t(bola(1, 22), '#9a6a42', BUKIT.x, Y - 0.12, BUKIT.z, { s: [1.7, 0.32, 1.35], gelap: 0.15 }); for (let i = 0; i < 12; i++) { const s = i / 12 * 6.283; j.t(batu(0.16 + a() * 0.07), '#d8cdbb', BUKIT.x + Math.cos(s) * 1.55, Y + 0.06, BUKIT.z + Math.sin(s) * 1.2, { r: [a() * 3, a() * 3, 0] }); } j.t(kotak(0.62, 0.5, 0.14, 0.06), '#cfc6b8', BUKIT.x + 0.95, Y + 0.38, BUKIT.z + 0.62, { r: [-0.12, -0.25, 0] }).t(kotak(0.4, 0.04, 0.02, 0.005), '#7d7468', BUKIT.x + 0.93, Y + 0.48, BUKIT.z + 0.7, { r: [-0.12, -0.25, 0] }).t(kotak(0.28, 0.04, 0.02, 0.005), '#7d7468', BUKIT.x + 0.93, Y + 0.38, BUKIT.z + 0.71, { r: [-0.12, -0.25, 0] });
    pasang(j); this.lampuLuar = pasang(n, this.mat.nyala, false); this.jerukLuar = pasang(new Rakit().t(batu(0.1), '#fff', 0, 0, 0), this.mat.kaku); this.jerukLuar.position.set(BUKIT.x, Y + 0.16, BUKIT.z);
    // teras: patok dan tumpukan papan sebelum dibangun, lalu jadi
    const p = new Rakit(), t = new Rakit(), tn = new Rakit(), tx = TERAS.x, tz = TERAS.z; for (const [x, z] of [[-2.4, -1.6], [2.4, -1.6], [2.4, 1.6], [-2.4, 1.6]]) p.t(tabung(0.04, 0.05, 0.6, 6), oranye, tx + x, Y + 0.3, tz + z); for (let i = 0; i < 6; i++) p.t(kotak(1.9, 0.09, 0.2, 0.02), i % 2 ? kayu : kayu2, tx + (a() - 0.5) * 0.1, Y + 0.07 + Math.floor(i / 2) * 0.1, tz - 0.15 + (i % 2) * 0.26, { r: [0, (a() - 0.5) * 0.12, 0] }); for (const z of [-1.6, 1.6]) p.t(kotak(4.8, 0.015, 0.03, 0.004), '#ffd34d', tx, Y + 0.5, tz + z); for (const x of [-2.4, 2.4]) p.t(kotak(0.03, 0.015, 3.2, 0.004), '#ffd34d', tx + x, Y + 0.5, tz);
    for (let i = 0; i < 12; i++) t.t(kotak(5, 0.08, 0.27, 0.02), i % 2 ? kayu : '#c48d55', tx, Y + 0.005, tz - 1.6 + i * 0.29, { gelap: 0.1 }); for (const x of [-2.4, 2.4]) t.t(tabung(0.07, 0.08, 2.5, 8), kayu2, tx + x, Y + 1.25, tz - 1.7); t.t(kotak(5.1, 0.12, 0.14, 0.04), kayu2, tx, Y + 2.5, tz - 1.7).t(tabung(0.52, 0.52, 0.07, 22), krem, tx, Y + 0.72, tz - 0.1).t(tabung(0.07, 0.1, 0.7, 10), gelap, tx, Y + 0.36, tz - 0.1).t(tabung(0.1, 0.08, 0.16, 12), teal, tx - 0.18, Y + 0.83, tz - 0.05).t(tabung(0.1, 0.08, 0.16, 12), oranye, tx + 0.2, Y + 0.83, tz - 0.2);
    for (const [x, z, s] of [[-1.75, -0.7, 1.2], [1.75, -0.7, -1.2], [0, -1.25, 0]]) t.t(kotak(0.62, 0.08, 0.56, 0.03), teal, tx + x, Y + 0.45, tz + z, { r: [0, s, 0] }).t(kotak(0.62, 0.55, 0.07, 0.03), teal, tx + x - Math.sin(s) * 0.27, Y + 0.75, tz + z - Math.cos(s) * 0.27, { r: [0, s, 0] }).t(kotak(0.5, 0.42, 0.44, 0.04), kayu2, tx + x, Y + 0.22, tz + z, { r: [0, s, 0] });
    for (let i = 0; i < 9; i++) tn.t(bola(0.085, 10), ['#ffe6a6', '#ffd08a', '#fff2cf'][i % 3], tx - 2.2 + i * 0.55, Y + 2.28 - Math.sin(i / 8 * PI) * 0.34, tz - 1.7); t.t(kotak(0.7, 0.3, 0.35, 0.05), '#a5603a', tx - 2, Y + 0.2, tz + 1.4); for (let i = 0; i < 6; i++) t.t(batu(0.13, 1), ['#ff9ab0', '#6fbf4a', '#ffd34d'][i % 3], tx - 2.25 + i * 0.1, Y + 0.42 + (i % 2) * 0.06, tz + 1.4);
    this.terasPatok = pasang(p); this.terasJadi = new T.Group(); for (const [r, mat, b] of [[t, this.mat.halus, true], [tn, this.mat.nyala, false]]) { const m = pasang(r, mat, b); this.terasJadi.add(m); } g.add(this.terasJadi);
    this.bijih = BIJIH.map(([x, z], i) => { const m = new T.Mesh(geoBijih(), this.mat.kaku); m.castShadow = true; m.position.set(x, Y - 0.04, z); m.rotation.y = (i * 1.3) % 1 - 0.5; m.scale.setScalar(0.95 + (i % 3) * 0.12); g.add(m); return m; });
    // jejak kaki dan hujan
    this.jejak = new T.InstancedMesh(new T.CircleGeometry(0.1, 10).rotateX(-PI / 2).scale(0.75, 1, 1.35), new T.MeshBasicMaterial({ color: '#5a3a22', transparent: true, opacity: 0.34, depthWrite: false }), 60); this.jejak.frustumCulled = false; this.jejak.count = 0; this.nJejak = 0; this.jejakAkhir = [0, 0]; g.add(this.jejak);
    this.nHujan = 260; this.rintik = new T.InstancedMesh(new T.BoxGeometry(0.014, 0.5, 0.014), new T.MeshBasicMaterial({ color: '#cfe6f5', transparent: true, opacity: 0.5, depthWrite: false }), this.nHujan); this.rintik.frustumCulled = false; this.rintik.visible = false; this.dHujan = Array.from({ length: this.nHujan }, () => [Math.random(), Math.random(), Math.random()]); g.add(this.rintik);
  }
  gambarLuar(dt, k, o, info, w, luar) {
    const q = info.perintis; if (q) { this.perintis.position.set(q.x, TANAH + (q.laju ? Math.abs(Math.sin(w * 7)) * 0.02 : 0), q.z); let d = q.arah - this.perintis.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); this.perintis.rotation.y += d * Math.min(1, dt * 5); }
    this.saringLuar();
    for (const m of this.riak) { const e = (w * 0.25 + m.userData.f) % 1; m.scale.set(0.2 + e * 1.1, 1, (0.2 + e * 1.1) * 0.7); m.material.opacity = (1 - e) * 0.5; }
    this.bijih.forEach((m, i) => { m.visible = info.bijih ? info.bijih[i] : true; }); this.terasJadi.visible = !!this.terbuka.teras; this.terasPatok.visible = !this.terbuka.teras; const jr = k.luar.jeruk; this.jerukLuar.visible = !!jr; if (jr) { const u = k.hari - jr.hari; this.jerukLuar.geometry = geoJeruk(k.hari >= jr.siap ? 3 : u < 2 ? 0 : u < 4 ? 1 : 2); this.jerukLuar.rotation.z = Math.sin(w * 1.3) * 0.012; }
    if (luar && o.z > 11.2 && o.laju > 0.1 && Math.hypot(o.x - this.jejakAkhir[0], o.z - this.jejakAkhir[1]) > 0.42) { const i = this.nJejak++, s = i % 2 ? 1 : -1; this.jejakAkhir = [o.x, o.z]; this.jejak.setMatrixAt(i % 60, this.letak(o.x + Math.cos(o.arah) * 0.12 * s, TANAH + 0.095, o.z - Math.sin(o.arah) * 0.12 * s, o.arah)); this.jejak.count = Math.min(60, this.nJejak); this.jejak.instanceMatrix.needsUpdate = true; }
    this.rintik.visible = this.hujan && luar; if (this.rintik.visible) { const f = this.fokus; this.dHujan.forEach((h, i) => { h[1] = (h[1] + dt * 1.5) % 1; this.rintik.setMatrixAt(i, this.letak(f.x + (h[0] - 0.5) * 24, TANAH + 8.5 * (1 - h[1]), f.z - 7 + h[2] * 15)); }); this.rintik.instanceMatrix.needsUpdate = true; if (Math.random() < 0.5) this.hambur(f.x + (Math.random() - 0.5) * 16, TANAH + 0.1, f.z + (Math.random() - 0.6) * 12, ['#dff2ff'], 1, 0.2); }
  }
  aturPlanet(k) {
    const di = !!k?.mendarat; if (di !== !!this.diPlanet) { this.diPlanet = di; this.musim = -1; for (const m of [this.bintang, this.benda, this.sinar, this.batuan]) m.visible = !di; } if (!di) { this.hujan = false; if (this.planet) this.planet.visible = false; return; } if (!this.planet) this.buatPlanet(); this.planet.visible = true;
    this.hujan = P.hujan(k); const daftar = [[], [], []]; for (const [x, z, hari] of k.luar.tanam) daftar[[0, 1, 0, 2, 1][Math.abs(Math.round(x * 7 + z * 13)) % 5]].push([x, z, Math.min(1, 0.3 + (k.hari - hari) * 0.18)]); this.tanaman.forEach((m, i) => { m.count = daftar[i].length; daftar[i].forEach(([x, z, u], n) => m.setMatrixAt(n, this.letak(x, TANAH - 0.02, z, x * 5, u * (i === 2 ? 1.15 : 1.3)))); m.instanceMatrix.needsUpdate = true; });
    const jauh = 1.5 + k.hijau / HIJAU_PENUH * 34, p = this.tanah.geometry.attributes.position, c = this.tanah.geometry.attributes.color, A = new T.Color(), H = new T.Color('#7fae52'), a = pengacak(9), jt = this.jauhTitik ||= Float32Array.from({ length: p.count }, (_, i) => this.jauhKapal(p.getX(i) + 8, p.getZ(i) - 8)); for (let i = 0; i < p.count; i++) { const u = Math.min(1, Math.max(0, (jauh - jt[i] + (a() - 0.5) * 4) / 5)); A.set(['#c08a58', '#b98252', '#c79462'][Math.floor(a() * 3)]).lerp(H, u); c.setXYZ(i, A.r, A.g, A.b); } c.needsUpdate = true; this.jauhHijau = jauh; this.saringX = 1e9;
  }
  // Hanya tumbuhan di sekitar kamera yang digambar, dihitung ulang tiap kamera bergeser dua meter
  saringLuar() {
    const f = this.fokus; if (Math.hypot(f.x - this.saringX, f.z - this.saringZ) < 2) return; this.saringX = f.x; this.saringZ = f.z;
    for (const { m, d } of this.hidupLuar) { let n = 0; for (const q of d) { if (q.j > this.jauhHijau) break; if (Math.abs(q.x - f.x) < 13 + (f.z - q.z) * 0.45 && q.z < f.z + 7 && q.z > f.z - 24) m.setMatrixAt(n++, this.letak(q.x, -1.6, q.z, q.s, q.u)); } m.count = n; m.instanceMatrix.needsUpdate = true; }
  }
  kumpul(j, jn, x, pr, pn, lantai, R, a) { // kumpulan saat jadi dan saat rusak
    for (let i = 0; i < 22; i++) x.t(i % 3 ? batu(0.12 + a() * 0.24) : kotak(0.4 + a() * 0.4, 0.05, 0.28, 0.015), ['#6f7884', '#8b98a8', '#57606d', '#a5673a'][i % 4], R.x0 + 0.6 + a() * 6.8, 0.1 + a() * 0.1, R.z0 + 0.6 + a() * 3.8, { r: [a() * 3, a() * 3, a() * 3] });
    const g = (...m) => { const o = new T.Group(); for (const [r, mat, b] of m) o.add(this.tambah(r.jadi(), mat, b)); this.s.add(o); return o; }; return { jadi: g([j, this.mat.halus, true], [jn, this.mat.nyala, false]), rusak: g([x, this.mat.kaku, true], [pr, this.mat.halus, true], [pn, this.mat.nyala, false]), lantai, gelap: this.tirai(R) };
  }
  aturTernak(hewan = []) { for (const q of this.ternak) this.s.remove(q.g); const ke = {}; this.ternak = hewan.map((h) => { const n = (ke[h.jenis] = (ke[h.jenis] ?? -1) + 1), A = buatHewan(h.jenis, this.mat, n, h.umur < HEWAN[h.jenis].dewasa); this.s.add(A.g); return { ...A, jenis: h.jenis, jalan: 0, laju: 0 }; }); }
  gambarTernak(dt, w) {
    for (const o of this.daftarTernak) { const A = this.ternak[o.i]; if (!A) continue; A.g.position.set(o.x, 0.01, o.z); let d = o.arah - A.g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); A.g.rotation.y += d * Math.min(1, dt * 7); A.laju = lerp(A.laju, o.laju, Math.min(1, dt * 9)); A.jalan += dt * (A.jenis === 'ayam' ? 15 : 9) * A.laju; const s = Math.sin(A.jalan) * A.laju; A.kaki.forEach((q, i) => { q.rotation.x = (i === 0 || i === 3 ? s : -s) * 0.6; });
      const makan = o.laju ? 0 : Math.max(0, Math.sin(w * 0.55 + o.i * 2.1) - 0.35) * 1.5; A.kepala.rotation.x = makan * (A.jenis === 'ayam' ? 1 + Math.sin(w * 11) * 0.12 : 0.75); A.kepala.rotation.z = Math.sin(w * 0.9 + o.i) * 0.07; A.badan.rotation.z = s * 0.05; A.kepala.position.z = (A.jenis === 'ayam' ? 0.17 : 0.38) + (A.jenis === 'ayam' ? Math.abs(s) * 0.05 : 0); }
  }
  pancing(p, o) { // p: { x, z, fase }
    this.joran.visible = this.tali.visible = this.pelampung.visible = !!p; if (!p) return; const w = this.waktu, sambar = p.fase === 'sambar', atas = new T.Vector3(0, 1, 0), dx = Math.sin(o.arah), dz = Math.cos(o.arah), dasar = new T.Vector3(o.x + dx * 0.32, 0.72, o.z + dz * 0.32), arah = new T.Vector3(dx, sambar ? 0.7 : 1.05, dz).normalize(), ujung = arah.clone().multiplyScalar(1.5).add(dasar);
    this.joran.position.copy(dasar); this.joran.quaternion.setFromUnitVectors(atas, arah); const y = sambar ? 0.33 + Math.sin(w * 30) * 0.03 : 0.45 + Math.sin(w * 2.6) * 0.012 - (p.goda > 0 ? 0.05 : 0), u = new T.Vector3(p.x, y, p.z); this.pelampung.position.copy(u); this.pelampung.rotation.z = Math.sin(w * 2) * 0.15; const t = u.clone().sub(ujung), l = t.length(); this.tali.position.copy(ujung).addScaledVector(t, 0.5); this.tali.scale.y = l; this.tali.quaternion.setFromUnitVectors(atas, t.normalize());
    this.orang.tangan[1].rotation.x = this.orang.tangan[0].rotation.x = -1.15; if (sambar && Math.random() < 0.4) this.hambur(p.x, 0.45, p.z, ['#ffffff', '#bfeaff'], 1, 0.4);
  }
  gambarDepan(dt, k, w) { // isi kandang dan kolam
    const kd = !!this.terbuka.kandang, kl = !!this.terbuka.kolam; this.kubah.visible = kd; this.telurEram.visible = kd && !!k.eram; this.telurEram.rotation.z = Math.sin(w * 7) * 0.06 * (Math.sin(w * 0.8) > 0.3 ? 1 : 0); const pk = (k.pakan || 0) / PAKAN_PENUH; this.isiPakan.visible = kd && pk > 0; this.isiPakan.position.y = 0.33 + pk * 0.16; this.telurSarang.forEach((m, i) => { m.visible = kd && i < (k.sarang || 0); });
    for (const m of [this.airKolam, this.akuarium, this.teratai]) m.visible = kl; const isi = kl ? Object.entries(k.kolam || {}).flatMap(([id, n]) => Array(n).fill(id)) : [];
    this.ikan.forEach((m, i) => { const id = isi[i]; m.visible = !!id; if (!id) return; m.geometry = geoHasil(id); const q = m.userData, s = w * q.v + q.f, vx = -Math.sin(s) * q.rx * q.v, vz = Math.cos(s) * q.rz * q.v; m.position.set(4.7 + Math.cos(s) * q.rx + Math.sin(w * 0.13 + q.f) * 0.3, q.y - 0.09, 10.2 + Math.sin(s) * q.rz + Math.cos(w * 0.17 + q.f) * 0.2); m.rotation.y = Math.atan2(-vz, vx) + Math.sin(w * 8 + i) * 0.13; m.scale.setScalar(id === 'gurame' ? 0.72 : 0.6); });
    if (kl) { const p = this.airKolam.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.sin(w * 1.8 + p.getX(i) * 3 + p.getZ(i) * 2) * 0.012); p.needsUpdate = true; if (Math.random() < 0.25) this.hambur(6.6, 0.5, 9.45, ['#ffffff', '#bfeaff'], 1, 0.3); }
  }
  aturWarga(penumpang = {}) { for (const id in this.kapsul) { const b = !!penumpang[id]; for (const o of this.kapsul[id]) o.visible = !b; this.warga[id].A.g.visible = false; } }
  gambarWarga(dt, w) { // dipakai untuk penumpang yang sedang berjalan
    for (const o of this.daftarWarga) {
      const q = this.warga[o.id], A = q.A; A.g.visible = true; A.g.position.set(o.x, tinggi(o.x, o.z) + 0.02, o.z); let d = o.arah - A.g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); A.g.rotation.y += d * Math.min(1, dt * 8); q.laju = lerp(q.laju, o.laju, Math.min(1, dt * 10)); q.jalan += dt * 11 * q.laju; const s = Math.sin(q.jalan) * Math.min(1, q.laju * 1.4), n = Math.sin(w * 1.8 + o.id.length);
      A.kaki[0].rotation.x = s * 0.8; A.kaki[1].rotation.x = -s * 0.8; A.tangan[0].rotation.set(-s * 0.65, 0, -0.14 - n * 0.02); A.tangan[1].rotation.set(s * 0.65, 0, 0.14 + n * 0.02); A.badan.position.y = 0.38 + Math.abs(Math.cos(q.jalan)) * 0.04 * q.laju; A.kepala.position.y = 0.86 + n * 0.008; A.kepala.rotation.z = s * 0.04 + n * 0.015;
    }
  }
  aturRuang(ruang = {}) { this.terbuka = ruang; for (const [id, q] of Object.entries(this.ruangan)) { const d = !!ruang[id]; q.jadi.visible = d; q.rusak.visible = q.gelap.visible = !d; q.lantai.material.color.set(d ? '#ffffff' : '#6d6a78'); } for (const u of this.uapMasak) u.visible = !!ruang.dapur; for (const u of this.kabutBeku) u.visible = !!ruang.beku; this.drone.visible = !!ruang.bengkel; this.hidangan.visible = false; }

  buatPesawat() {
    const r = new Rakit(), n = new Rakit(), d = new Rakit(), a = pengacak(42), krem = '#f4efe6', krem2 = '#d9d3c8', teal = '#2f8f8a', oranye = '#ee8840', gelap = '#4b566b', kayu = '#b9824c';
    // lantai
    const lantai = (k, warna, bagi) => { const w = k.x1 - k.x0, l = k.z1 - k.z0, g = new T.PlaneGeometry(w, l).rotateX(-PI / 2), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / bagi, uv.getY(i) * l / bagi); const m = new T.Mesh(g, new T.MeshLambertMaterial({ map: papan(warna, a) })); m.position.set((k.x0 + k.x1) / 2, 0, (k.z0 + k.z1) / 2); m.receiveShadow = true; this.s.add(m); return m; };
    const lantaiDapur = lantai(DAPUR, ['#ece4d2', '#dbe6de', '#f3ecdc', '#cfdfd8'], 3); lantai(KEBUN, ['#dcc09a', '#d3b58c', '#e3c9a5', '#d8bb93'], 3.4); const lantaiBengkel = lantai(BENGKEL, ['#a9b4c0', '#9ba7b5', '#b5bfca', '#a2aebb'], 3); const lantaiOksigen = lantai(OKSIGEN, ['#dfe8e4', '#cfdcd8', '#e8eeea', '#d5e2dc'], 3); const lantaiBeku = lantai(BEKU, ['#cfdbe6', '#c1cfdc', '#dbe5ee', '#c8d5e2'], 3); const lantaiAnjungan = lantai(ANJUNGAN, ['#b4c0cf', '#a6b3c4', '#c0cbd8', '#adb9c9'], 3); const lantaiKandang = lantai(KANDANG, ['#8fb866', '#86ae5e', '#98c070'], 3), lantaiKolam = lantai(KOLAM, ['#cfe3e8', '#bfd8df', '#dcecef'], 3); lantai(KAMAR, ['#c79c70', '#bd9165', '#cfa67b'], 3);
    r.t(kotak(0.9, 0.04, PINTU.z1 - PINTU.z0, 0.01), gelap, -8.6, 0.005, (PINTU.z0 + PINTU.z1) / 2);
    r.t(kotak(0.9, 0.04, PINTU_DEPAN.z1 - PINTU_DEPAN.z0, 0.01), gelap, -8.6, 0.005, (PINTU_DEPAN.z0 + PINTU_DEPAN.z1) / 2).t(kotak(0.9, 0.04, PINTU_DEPAN.z1 - PINTU_DEPAN.z0, 0.01), gelap, 8.6, 0.005, (PINTU_DEPAN.z0 + PINTU_DEPAN.z1) / 2);
    r.t(kotak(0.9, 0.04, PINTU.z1 - PINTU.z0, 0.01), gelap, 8.6, 0.005, (PINTU.z0 + PINTU.z1) / 2);
    for (const k of [KEBUN, KAMAR, DAPUR, BENGKEL, OKSIGEN, BEKU, KANDANG, KOLAM, ANJUNGAN]) { // badan kapal di bawah lantai
      const w = k.x1 - k.x0, l = k.z1 - k.z0, x = (k.x0 + k.x1) / 2, z = (k.z0 + k.z1) / 2;
      r.t(kotak(w + 0.9, 0.7, l + 0.9, 0.2), krem2, x, -0.38, z).t(kotak(w + 0.2, 0.9, l + 0.2, 0.3), gelap, x, -1.05, z).t(kotak(w + 0.95, 0.12, l + 0.95, 0.05), teal, x, -0.5, z);
      for (let i = 0; i < w / 1.6 - 1; i++) n.t(kotak(0.5, 0.09, 0.05, 0.02), i % 3 ? '#ffd98a' : '#8ff0e0', k.x0 + 1.1 + i * 1.6, -0.24, k.z1 + 0.46);
      if (k !== KEBUN) r.t(kotak(w + 0.7, 0.32, 0.34, 0.12), krem, x, 0.12, k.z1 + 0.2); // tepi depan rendah
    }
    // sayap surya dan mesin
    for (let i = 0; i < 3; i++) { r.t(kotak(2.6, 0.08, 1.7, 0.03), '#2b4a86', 20 + i * 2.8, -0.9, 5).t(kotak(2.7, 0.05, 0.08, 0.02), krem, 20 + i * 2.8, -0.85, 5).t(kotak(0.08, 0.05, 1.8, 0.02), krem, 20 + i * 2.8, -0.85, 5); }
    r.t(tabung(0.12, 0.12, 9, 8), gelap, 21.5, -0.98, 5, { r: [0, 0, PI / 2] });
    // dinding: [x, z, panjang, arah]
    const dinding = (x, z, p, tegak, t = 2.5) => { const s = tegak ? [0.4, t, p] : [p, t, 0.4]; r.t(kotak(...s, 0.09), krem, x, t / 2, z, { gelap: 0.12 }).t(kotak(s[0] + 0.03, 0.14, s[2] + 0.03, 0.04), teal, x, 0.72, z).t(kotak(s[0] + 0.05, 0.16, s[2] + 0.05, 0.05), gelap, x, 0.08, z).t(kotak(s[0] + 0.06, 0.14, s[2] + 0.06, 0.06), krem2, x, t, z); };
    const zB = KEBUN.z0 - 0.2, tP = PINTU.z0, tS = PINTU.z1;
    dinding(0, zB, 17.2, false, 1.15); dinding(-8.6, (zB + tP) / 2 - 0.1, tP - zB + 0.2, true, 2.5); dinding(8.6, (zB + tP) / 2 - 0.1, tP - zB + 0.2, true, 2.5);
    dinding(-8.6, (tS + 1.8) / 2 + 0.1, 1.8 - tS + 0.2, true, 1.15); dinding(8.6, 0.1, 6.6, true, 1.15); dinding(8.6, 6.5, 2.6, true, 1.15); dinding(13, OKSIGEN.z0 - 0.2, 8.6, false, 0.95); dinding(17.4, 5, 5.6, true, 1.15); dinding(-8.6, 2.65, 1.5, true, 1.15); dinding(-8.6, 6.5, 2.6, true, 1.15); dinding(-13, BENGKEL.z0 - 0.2, 8.6, false, 0.95); dinding(-17.4, 5, 5.6, true, 1.15);
    dinding(-13, zB, 8.6, false, 2.5); dinding(13, zB, 8.6, false, 2.5); dinding(17.4, (zB + tP) / 2 - 0.1, tP - zB + 0.2, true, 2.5); dinding(17.4, (tS + 1.8) / 2 + 0.1, 1.8 - tS + 0.2, true, 1.15); dinding(-17.4, -2.3, 8.4, true, 1.15); dinding(21.8, zB, 8.6, false, 2.5); dinding(26.2, (zB + tP) / 2 - 0.1, tP - zB + 0.2, true, 2.5); dinding(26.2, (tS + 1.8) / 2 + 0.1, 1.8 - tS + 0.2, true, 1.15); r.t(kotak(0.9, 0.04, tS - tP, 0.01), gelap, 26.2, 0.005, (tP + tS) / 2);
    // anjungan: jendela besar dan hidung kapal
    dinding(30.8, zB, 8.8, false, 0.95); dinding(35, -2.3, 8.4, true, 1.15); for (let i = 0; i < 6; i++) r.t(kotak(0.13, 2.1, 0.16, 0.04), i % 5 ? krem : oranye, 26.9 + i * 1.6, 1.9, zB); r.t(kotak(8.6, 0.22, 0.34, 0.07), krem, 30.8, 2.95, zB).t(kotak(8.6, 0.08, 0.38, 0.03), teal, 30.8, 2.82, zB); r.t(bola(1, 28), krem2, 35.2, -0.75, -2.3, { s: [3.4, 0.62, 4.4], gelap: 0.2 }).t(bola(1, 28), teal, 35.2, -0.82, -2.3, { s: [3.5, 0.3, 4.5] }); for (let i = 0; i < 5; i++) n.t(bola(0.08, 8), i % 2 ? '#8ff0e0' : '#ffd98a', 38.1 - Math.abs(i - 2) * 0.35, -0.55, -4.1 + i * 0.9); r.t(kotak(0.9, 0.04, tS - tP, 0.01), gelap, 17.4, 0.005, (tP + tS) / 2);
    // sekat pendek antara kebun dan dua ruangan depan, rendah supaya kebun tetap kelihatan
    for (const [p0, p1] of [[-8.7, -5.1], [-3.3, 3.3], [5.1, 8.7]]) r.t(kotak(p1 - p0, 0.5, 0.34, 0.09), krem, (p0 + p1) / 2, 0.25, 7, { gelap: 0.15 }).t(kotak(p1 - p0 + 0.04, 0.09, 0.4, 0.03), teal, (p0 + p1) / 2, 0.5, 7);
    for (const q of [-4.2, 4.2]) { r.t(kotak(1.8, 0.04, 0.9, 0.01), gelap, q, 0.004, 7); for (const s of [-1, 1]) { r.t(kotak(0.24, 1, 0.42, 0.08), oranye, q + s * 0.98, 0.5, 7); n.t(bola(0.09, 10), '#ffd98a', q + s * 0.98, 1.08, 7); } } for (const q of [-8.6, 0, 8.6]) dinding(q, 9.9, 5.6, true, 0.95);
    // kusen pintu
    for (const [x, a, b] of [[-8.6, tP, tS], [8.6, tP, tS], [17.4, tP, tS], [26.2, tP, tS], [-8.6, PINTU_DEPAN.z0, PINTU_DEPAN.z1], [8.6, PINTU_DEPAN.z0, PINTU_DEPAN.z1]]) { for (const z of [a, b]) r.t(kotak(0.56, 2.7, 0.22, 0.08), oranye, x, 1.35, z); r.t(kotak(0.56, 0.26, b - a + 0.3, 0.1), oranye, x, 2.68, (a + b) / 2); }
    const daunPintu = (r, n, x, tP = PINTU.z0, tS = PINTU.z1, s = 1) => { r.t(kotak(0.2, 2.5, tS - tP, 0.04), '#7f8b9c', x, 1.25, (tP + tS) / 2).t(kotak(0.24, 0.1, tS - tP, 0.03), '#ffd34d', x - 0.03 * s, 1.2, (tP + tS) / 2); for (let i = 0; i < 5; i++) r.t(kotak(0.25, 0.11, 0.14, 0.01), '#3c4453', x - 0.035 * s, 1.2, tP + 0.25 + i * 0.36); n.t(kotak(0.06, 0.16, 0.3, 0.03), '#ff5a4d', x - 0.15 * s, 1.95, (tP + tS) / 2); };
    const pr = new Rakit(), pn = new Rakit(); daunPintu(pr, pn, 8.65); this.ruangan = {}; this.buatDapur(pr, pn, lantaiDapur); const br = new Rakit(), bn = new Rakit(); daunPintu(br, bn, -8.65, PINTU_DEPAN.z0, PINTU_DEPAN.z1, -1); this.buatBengkel(br, bn, lantaiBengkel); const or = new Rakit(), on = new Rakit(); daunPintu(or, on, 8.65, PINTU_DEPAN.z0, PINTU_DEPAN.z1); this.buatOksigen(or, on, lantaiOksigen); const er = new Rakit(), en = new Rakit(); daunPintu(er, en, 17.45); this.buatBeku(er, en, lantaiBeku); const ar = new Rakit(), an = new Rakit(); daunPintu(ar, an, 26.25); const palang = (q) => { const r = new Rakit(), n = new Rakit(); r.t(kotak(1.75, 0.8, 0.16, 0.04), '#7f8b9c', q, 0.42, 7); for (let i = 0; i < 6; i++) r.t(kotak(0.16, 0.12, 0.18, 0.01), i % 2 ? '#3c4453' : '#ffd34d', q - 0.7 + i * 0.28, 0.6, 7); n.t(kotak(0.3, 0.1, 0.06, 0.02), '#ff5a4d', q, 0.3, 6.9); return [r, n]; }; this.buatKandang(...palang(-4.2), lantaiKandang); this.buatKolam(...palang(4.2), lantaiKolam); this.buatAnjungan(ar, an, lantaiAnjungan); this.aturRuang({}); n.t(kotak(0.6, 0.05, 0.9, 0.02), '#8ff0c0', -8.6, 2.54, (tP + tS) / 2);
    // kubah kaca: rusuk melengkung di belakang
    for (let i = 0; i <= 6; i++) { const x = -8.4 + i * 2.8; r.t(cincin(5.2, i % 3 ? 0.055 : 0.1, 16, PI * 0.36), krem, x, 1.1, -1.4, { r: [0, PI / 2, 0], s: [1, 1, 1] }); }
    r.t(kotak(16.9, 0.1, 0.1, 0.04), krem, 0, 3.6, -5.95).t(kotak(16.9, 0.16, 0.14, 0.05), teal, 0, 1.22, -6.55);
    const kaca = new T.Mesh(new T.CylinderGeometry(5.2, 5.2, 16.8, 12, 1, true, PI, PI * 0.36).rotateZ(PI / 2).rotateX(0), this.mat.kaca); kaca.visible = false; this.s.add(kaca);
    // jendela kamar
    r.t(cincin(0.95, 0.13, 28), oranye, -14.6, 1.5, -6.38).t(cincin(0.55, 0.09, 24), oranye, -10, 1.62, -6.38);
    this.jendela = [[-14.6, 1.5, 0.92], [-10, 1.62, 0.52]].map(([x, y, u]) => { const m = new T.Mesh(new T.CircleGeometry(u, 28), new T.MeshBasicMaterial({ color: '#fff' })); m.position.set(x, y, -6.37); this.s.add(m); return m; });
    // lampu gantung di sepanjang jendela
    this.gantung = [];
    for (let i = 0; i < 9; i++) { const x = -7.4 + i * 1.85, y = 2.95 - Math.sin((i % 3) / 2 * PI) * 0.16; r.t(tabung(0.01, 0.01, 3.62 - y, 4), gelap, x, (3.6 + y) / 2, -5.9); this.gantung.push([x, y - 0.08, -5.9]); }
    this.gantung.push([-12.6, 2.35, -5.9], [-16.6, 1.05, -2.4]);
    const lam = new Rakit(); for (const [x, y, z] of this.gantung) { r.t(tabung(0.05, 0.09, 0.09, 8), teal, x, y + 0.12, z); lam.t(bola(0.115, 10), '#ffffff', x, y, z); }
    this.matLampu = new T.MeshBasicMaterial({ vertexColors: true, color: '#fff' }); this.tambah(lam.jadi(), this.matLampu, false);

    // tangki air
    r.t(tabung(0.78, 0.86, 0.35, 22), gelap, -5.5, 0.17, -5.75).t(tabung(0.8, 0.8, 0.22, 22), krem, -5.5, 1.95, -5.75).t(bola(0.72, 18), krem, -5.5, 2.02, -5.75, { s: [1, 0.35, 1] }).t(cincin(0.76, 0.05, 24), oranye, -5.5, 0.4, -5.75, { r: [PI / 2, 0, 0] });
    for (let i = 0; i < 4; i++) r.t(kotak(0.09, 1.55, 0.09, 0.03), krem, -5.5 + Math.cos(i * PI / 2 + 0.78) * 0.74, 1.1, -5.75 + Math.sin(i * PI / 2 + 0.78) * 0.74);
    r.t(tabung(0.07, 0.07, 0.4, 8), oranye, -5.5, 0.62, -5, { r: [PI / 2, 0, 0] }).t(cincin(0.11, 0.03, 12), '#e5533a', -5.5, 0.78, -4.95, { r: [PI / 2, 0, 0] }).t(tabung(0.05, 0.05, 0.9, 8), gelap, -4.55, 0.3, -6, { r: [0, 0, PI / 2] });
    const air = this.tambah(tabung(0.68, 0.68, 1.42, 22), this.mat.air, false); air.geometry.translate(0, 0.71, 0); air.position.set(-5.5, 0.39, -5.75); this.air = air;
    // lab benih: untai gen berputar di dalam tabung kaca
    r.t(kotak(2, 1.75, 0.95, 0.2), krem, 0, 0.92, -5.9, { gelap: 0.12 }).t(kotak(2.06, 0.3, 1, 0.1), teal, 0, 0.2, -5.9).t(kotak(1.15, 0.72, 0.1, 0.05), gelap, -0.25, 1.28, -5.44).t(kotak(0.95, 0.24, 0.24, 0.05), gelap, -0.25, 0.62, -5.44).t(kotak(0.4, 0.2, 0.26, 0.05), '#d9b27a', -0.3, 0.68, -5.38);
    n.t(kotak(1.03, 0.6, 0.06, 0.03), '#1f6f78', -0.25, 1.28, -5.4);
    for (let i = 0; i < 9; i++) { const x = -0.65 + i * 0.1, y = Math.sin(i * 0.85) * 0.15; n.t(bola(0.032, 6), '#a4f07a', x, 1.28 + y, -5.36).t(bola(0.032, 6), '#7fd4ff', x, 1.28 - y, -5.36).t(kotak(0.014, Math.abs(y) * 2 + 0.01, 0.01, 0.004), '#d8f5ff', x, 1.28, -5.365); }
    const u = new Rakit(); for (let i = 0; i < 12; i++) { const s = i * 0.62, y = i * 0.052; u.t(bola(0.04, 7), '#a4f07a', Math.cos(s) * 0.13, y, Math.sin(s) * 0.13).t(bola(0.04, 7), '#7fd4ff', -Math.cos(s) * 0.13, y, -Math.sin(s) * 0.13).t(tabung(0.01, 0.01, 0.26, 4), '#e8fbff', 0, y, 0, { r: [0, -s, PI / 2] }); }
    this.sel = this.tambah(u.jadi(), this.mat.nyala, false); this.sel.position.set(-0.35, 1.86, -5.9); const kacaLab = this.tambah(tabung(0.26, 0.26, 0.74, 18), this.mat.helm, false); kacaLab.position.set(-0.35, 2.14, -5.9); r.t(tabung(0.29, 0.29, 0.08, 18), oranye, -0.35, 1.82, -5.9).t(tabung(0.29, 0.29, 0.08, 18), oranye, -0.35, 2.52, -5.9);
    for (let i = 0; i < 3; i++) n.t(bola(0.065, 8), ['#ff7d5e', '#ffd34d', '#7df0a0'][i], 0.62, 1.5 - i * 0.22, -5.41); r.t(tabung(0.02, 0.02, 0.45, 5), gelap, 0.75, 1.98, -5.9); n.t(bola(0.07, 8), '#ff7d5e', 0.75, 2.22, -5.9);
    // bank pangan
    r.t(kotak(1.7, 1.05, 1.1, 0.14), kayu, 5.2, 0.55, -5.8, { gelap: 0.2 }); for (const y of [0.3, 0.8]) r.t(kotak(1.76, 0.1, 1.16, 0.03), gelap, 5.2, y, -5.8);
    r.t(tabung(0.62, 0.32, 0.5, 20), oranye, 5.2, 1.3, -5.8).t(cincin(0.62, 0.05, 24), krem, 5.2, 1.55, -5.8, { r: [PI / 2, 0, 0] }).t(tabung(0.5, 0.5, 0.02, 20), '#2c2433', 5.2, 1.46, -5.8);
    n.t(kotak(0.62, 0.42, 0.05, 0.03), '#7a4a18', 5.2, 0.55, -5.22); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) n.t(batu(0.07, 1), '#ffd766', 5.2 + s * 0.07, 0.46 + i * 0.1, -5.185, { s: [0.7, 1.3, 0.3], r: [0, 0, -s * 0.6] });
    // pot dan tanaman hias
    const pot = (x, z, w, l, jenis) => {
      r.t(kotak(w, 0.55, l, 0.1), jenis % 2 ? teal : krem2, x, 0.29, z, { gelap: 0.15 }).t(kotak(w - 0.14, 0.08, l - 0.14, 0.03), '#5a3b28', x, 0.55, z);
      if (jenis === 3) { d.t(tabung(0.07, 0.13, 1.1, 7), '#8a5a36', x, 1.05, z, { r: [0.08, 0, 0.06] }); for (let i = 0; i < 9; i++) d.t(batu(0.42 + a() * 0.2, 1), ['#5fae3c', '#4a9636', '#7cc653'][i % 3], x + (a() - 0.5) * 0.95, 1.65 + a() * 0.6, z + (a() - 0.5) * 0.8, { gelap: 0.35, r: [a() * 3, 0, 0] }); for (let i = 0; i < 6; i++) d.t(bola(0.085, 8), '#ffb03a', x + Math.cos(i * 1.1) * 0.55, 1.5 + (i % 3) * 0.24, z + Math.abs(Math.sin(i * 1.1)) * 0.5); }
      else for (let i = 0; i < w * 9; i++) { const px = x + (a() - 0.5) * (w - 0.3), pz = z + (a() - 0.5) * (l - 0.25), t = 0.3 + a() * 0.45; d.t(kerucut(0.06, t, 4), ['#5fae3c', '#74c247', '#3f8f52'][i % 3], px, 0.55 + t / 2, pz, { r: [(a() - 0.5) * 0.7, 0, (a() - 0.5) * 0.7], gelap: 0.4 }); if (i % 3 === 0) d.t(batu(0.07, 1), ['#ff8fb0', '#ffd766', '#ffffff', '#c39bff'][Math.floor(a() * 4)], px, 0.6 + t, pz); }
    };
    pot(-2.9, -6.05, 1.35, 0.62, 1); pot(2.9, -6.05, 1.35, 0.62, 0); pot(7.8, -5.95, 1.1, 0.8, 1); pot(-7.75, 5.95, 1.2, 1.2, 1); /* pendek, supaya pintu bengkel tidak tertutup */ pot(7.75, 5.95, 1.2, 1.2, 0); pot(-9.35, 1.25, 0.95, 0.95, 3);
    for (let i = 0; i < 11; i++) { const x = -8 + i * 1.6, p = 0.5 + a() * 0.9; for (let j = 0; j < p * 7; j++) d.t(batu(0.1 + a() * 0.05, 0), ['#5fae3c', '#4a9636', '#7cc653'][j % 3], x + (a() - 0.5) * 0.28, 3.55 - j * 0.14, -5.95 + (a() - 0.5) * 0.2, { r: [a() * 3, a() * 3, 0] }); }
    // bingkai ladang
    const lw = LADANG.x1 - LADANG.x0, ll = LADANG.z1 - LADANG.z0, lx = 0, lz = (LADANG.z0 + LADANG.z1) / 2;
    for (const s of [-1, 1]) r.t(kotak(lw + 0.5, 0.17, 0.2, 0.06), kayu, lx, 0.06, lz + s * (ll / 2 + 0.13)).t(kotak(0.2, 0.17, ll + 0.5, 0.06), kayu, lx + s * (lw / 2 + 0.13), 0.06, lz);
    // kamar: kasur, meja, karpet, peti
    r.t(kotak(2, 0.4, 3.2, 0.12), krem2, -15.9, 0.24, -4.5).t(kotak(1.84, 0.26, 3, 0.12), '#fffaf0', -15.9, 0.52, -4.5).t(kotak(1.92, 0.24, 1.95, 0.11), oranye, -15.9, 0.6, -3.95).t(kotak(1.94, 0.25, 0.3, 0.1), '#fff1d6', -15.9, 0.605, -4.8).t(kotak(1.2, 0.24, 0.55, 0.11), '#ffffff', -15.9, 0.72, -5.55, { r: [0.15, 0, 0] }).t(kotak(2.1, 1.1, 0.2, 0.09), teal, -15.9, 0.6, -6.1);
    // bioreaktor alga: tabung hijau bergelembung di antara kasur dan meja
    const ax = -14.05, az = -5.9; r.t(tabung(0.42, 0.46, 0.5, 20), krem2, ax, 0.25, az).t(tabung(0.45, 0.45, 0.07, 20), oranye, ax, 0.52, az).t(tabung(0.42, 0.42, 0.26, 20), krem2, ax, 2.02, az).t(tabung(0.44, 0.44, 0.07, 20), teal, ax, 1.88, az).t(kotak(0.34, 0.12, 0.2, 0.04), gelap, ax, 0.33, az + 0.46).t(tabung(0.05, 0.05, 0.16, 8), oranye, ax, 0.47, az + 0.5).t(tabung(0.035, 0.035, 1.9, 6), gelap, ax + 0.47, 1.1, az - 0.1);
    n.t(kotak(0.05, 1.28, 0.05, 0.02), '#f4ffd0', ax, 1.2, az - 0.36); for (let i = 0; i < 3; i++) n.t(bola(0.035, 6), '#8ff0a0', ax - 0.12 + i * 0.12, 2.03, az + 0.42);
    const alga = this.tambah(tabung(0.36, 0.36, 1.3, 20), this.mat.alga, false); alga.geometry.translate(0, 0.65, 0); alga.position.set(ax, 0.55, az); this.alga = alga; const kacaAlga = this.tambah(tabung(0.4, 0.4, 1.34, 20), this.mat.helm, false); kacaAlga.position.set(ax, 1.2, az);
    this.gelembung = Array.from({ length: 9 }, (_, i) => { const m = this.tambah(bola(0.028 + (i % 3) * 0.012, 6), this.mat.buih, false); m.userData = { x: ax + Math.sin(i * 2.4) * 0.22, z: az + 0.2 + Math.cos(i * 2.4) * 0.12, f: i / 9 }; return m; });
    r.t(kotak(2.4, 0.1, 0.95, 0.04), kayu, -11.9, 0.92, -5.85); for (const x of [-13, -10.8]) r.t(kotak(0.12, 0.9, 0.8, 0.03), gelap, x, 0.45, -5.85);
    r.t(kotak(1.05, 0.68, 0.09, 0.05), gelap, -11.9, 1.42, -6.0, { r: [-0.08, 0, 0] }).t(kotak(0.16, 0.18, 0.1, 0.03), gelap, -11.9, 1.03, -6).t(tabung(0.07, 0.06, 0.15, 10), '#e5533a', -11.05, 1.04, -5.7).t(kotak(0.36, 0.05, 0.26, 0.02), '#7a5bc0', -12.75, 1, -5.7, { r: [0, 0.3, 0] }).t(kotak(0.32, 0.05, 0.24, 0.02), '#e9c46a', -12.73, 1.05, -5.7, { r: [0, 0.1, 0] });
    n.t(kotak(0.95, 0.57, 0.05, 0.03), '#1d5c6e', -11.9, 1.42, -5.955, { r: [-0.08, 0, 0] }); for (let i = 0; i < 4; i++) n.t(kotak(0.3 + (i * 37 % 40) / 100, 0.045, 0.02, 0.01), i ? '#8ff0e0' : '#ffd766', -12.1, 1.6 - i * 0.11, -5.92);
    r.t(tabung(0.3, 0.3, 0.1, 16), teal, -11.9, 0.55, -4.75 - 0.35).t(tabung(0.05, 0.05, 0.5, 8), gelap, -11.9, 0.27, -5.1);
    r.t(tabung(1.75, 1.75, 0.03, 36), '#f3dfc0', -13, 0.02, -1.6).t(tabung(1.45, 1.45, 0.035, 36), '#e07b56', -13, 0.022, -1.6).t(tabung(1.1, 1.1, 0.04, 36), '#f3dfc0', -13, 0.024, -1.6).t(tabung(0.7, 0.7, 0.045, 36), teal, -13, 0.026, -1.6);
    r.t(kotak(1.3, 0.75, 0.95, 0.1), '#c4703f', -16.45, 0.38, 1.1, { gelap: 0.2 }).t(kotak(1.36, 0.16, 1.01, 0.06), krem, -16.45, 0.74, 1.1).t(kotak(0.2, 0.2, 0.06, 0.03), '#ffd34d', -16.45, 0.6, 0.6);
    r.t(kotak(1.1, 0.85, 0.06, 0.03), kayu, -12.55, 1.95, -6.36).t(kotak(0.98, 0.73, 0.07, 0.02), '#14284b', -12.55, 1.95, -6.355); n.t(bola(0.24, 14), '#4aa8e8', -12.55, 1.95, -6.32, { s: [1, 1, 0.15] }).t(batu(0.12, 1), '#6cc46a', -12.6, 2.0, -6.285, { s: [1.1, 0.8, 0.1] }).t(batu(0.07, 1), '#6cc46a', -12.45, 1.85, -6.285, { s: [1, 1, 0.1] });
    r.t(kotak(0.12, 0.5, 0.12, 0.04), gelap, -16.6, 0.7, -2.4).t(kotak(0.6, 0.45, 0.6, 0.08), kayu, -16.6, 0.24, -2.4);
    this.tambah(r.jadi()); this.tambah(d.jadi(), this.mat.kaku); this.tambah(n.jadi(), this.mat.nyala, false);
  }

  buatLadang() {
    const w = LADANG.x1 - LADANG.x0, l = LADANG.z1 - LADANG.z0;
    const tanah = kanvas(512, 360, (g, W, H) => { g.fillStyle = '#8a5d3c'; g.fillRect(0, 0, W, H); const a = pengacak(9); for (let i = 0; i < 1500; i++) { g.fillStyle = ['#7b5233', '#976a47', '#6f492d', '#a27550'][i % 4]; g.globalAlpha = 0.5; g.beginPath(); g.ellipse(a() * W, a() * H, 1 + a() * 5, 1 + a() * 3, a() * 3, 0, 7); g.fill(); } });
    const m = new T.Mesh(new T.PlaneGeometry(w, l).rotateX(-PI / 2), new T.MeshLambertMaterial({ map: tanah })); m.position.set(0, 0.03, (LADANG.z0 + LADANG.z1) / 2); m.receiveShadow = true; this.s.add(m);
    this.gundukan = new T.InstancedMesh(geoGundukan(), this.mat.halus, N); this.gundukan.receiveShadow = true; this.gundukan.frustumCulled = false; this.s.add(this.gundukan);
    this.isi = Array.from({ length: N }, (_, i) => { const q = pusatPetak(i), o = new T.Mesh(geoSemak(0), this.mat.kaku); o.castShadow = o.receiveShadow = true; o.visible = false; o.position.set(q.x, q.y + 0.05, q.z); this.s.add(o); return { o, kunci: '', tumbuh: 1 }; });
    const g = new Rakit(); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.t(kotak(0.34, 0.05, 0.07, 0.02), '#fff', x * 0.4, 0, z * 0.54).t(kotak(0.07, 0.05, 0.34, 0.02), '#fff', x * 0.54, 0, z * 0.4);
    this.tanda = new T.Mesh(g.jadi(), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.95, depthTest: false })); this.tanda.renderOrder = 3; this.tanda.visible = false; this.s.add(this.tanda);
    this.tandaLain = Array.from({ length: 8 }, () => { const m = new T.Mesh(this.tanda.geometry, this.tanda.material); m.renderOrder = 3; m.visible = false; this.s.add(m); return m; });
    const p = new Rakit().t(kerucut(0.17, 0.3, 4), '#ffd34d', 0, 0, 0, { r: [PI, 0, 0] }); this.panah = new T.Mesh(p.jadi(), this.mat.nyala); this.panah.visible = false; this.s.add(this.panah);
  }
  // Samakan ladang dengan keadaan. muncul: beri animasi kecil pada yang berubah.
  ladang(k, muncul = true) {
    const m = new T.Matrix4(), c = new T.Color();
    k.petak.forEach((p, i) => {
      const q = pusatPetak(i); m.makeTranslation(q.x, p.olah || p.tanam ? q.y + 0.05 : -9, q.z); this.gundukan.setMatrixAt(i, m); this.gundukan.setColorAt(i, c.set(p.basah ? '#5d3a26' : '#a9734a'));
      const u = this.isi[i], t = p.tanam ? tahapTanaman(p, TANAMAN[p.tanam].hari) : 0, kunci = p.isi ? p.isi : p.tanam ? p.tanam + t + (p.layu ? 'x' : p.haus && !p.basah && !p.siap ? 'h' : '') : '';
      if (u.kunci === kunci) return; u.kunci = kunci; u.o.visible = !!kunci; if (!kunci) return;
      u.o.geometry = p.isi === 'semak' ? geoSemak(i % 7) : p.isi ? geoPuing(i % 5) : geoTanaman(p.tanam, p.layu ? Math.max(1, Math.min(t, 3)) : t);
      u.o.material = p.layu ? this.mat.layu : kunci.endsWith('h') ? this.mat.haus : p.tanam === 'semangka' && t === 4 ? this.mat.halus : this.mat.kaku; u.o.rotation.y = p.tanam ? (i * 2.4) % 0.9 - 0.45 : i * 1.7; u.o.position.y = q.y + (p.tanam ? 0.11 : 0.04); if (muncul) u.tumbuh = 0;
    });
    for (let i = k.petak.length; i < N; i++) { m.makeTranslation(0, -9, 0); this.gundukan.setMatrixAt(i, m); this.gundukan.setColorAt(i, c); const u = this.isi[i]; u.kunci = ''; u.o.visible = false; } // belum mendarat: kebun luar belum ada
    this.gundukan.instanceMatrix.needsUpdate = true; this.gundukan.instanceColor.needsUpdate = true;
  }

  buatAntariksa() {
    this.langit = new T.Mesh(new T.SphereGeometry(300, 32, 20), new T.MeshBasicMaterial({ side: T.BackSide, depthWrite: false })); this.langit.renderOrder = -10; this.s.add(this.langit);
    const a = pengacak(4), n = 520, p = new Float32Array(n * 3), k = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = (a() - 0.5) * 190; p[i * 3 + 1] = -14 - a() * 70; p[i * 3 + 2] = -95 + a() * 115; const t = 0.45 + a() * 0.55; k.set([t, t, t], i * 3); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('color', new T.BufferAttribute(k, 3));
    const titik = kanvas(32, 32, (c) => { const r = c.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, '#fff'); r.addColorStop(0.35, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = r; c.fillRect(0, 0, 32, 32); });
    this.bintang = new T.Points(g, new T.PointsMaterial({ size: 0.62, map: titik, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); this.bintang.frustumCulled = false; this.s.add(this.bintang);
    this.benda = new T.Mesh(new T.SphereGeometry(19, 40, 28), new T.MeshLambertMaterial()); this.benda.position.set(26, -46, -78); this.s.add(this.benda);
    this.sinar = new T.Mesh(new T.PlaneGeometry(110, 110), new T.MeshBasicMaterial({ map: titik, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.8 })); this.sinar.position.set(26, -46, -84); this.s.add(this.sinar);
    this.matBatu = new T.MeshLambertMaterial({ flatShading: true }); this.batuan = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), this.matBatu, 46); this.batuan.frustumCulled = false; this.s.add(this.batuan);
    this.dataBatu = Array.from({ length: 46 }, () => ({ x: (a() - 0.5) * 110, y: -9 - a() * 28, z: -46 + a() * 62, u: 0.18 + a() * a() * 1.7, v: 0.5 + a() * 0.9, p: a() * 6 }));
  }
  aturMusim(m) {
    if (m === this.musim) return; this.musim = m; const L = this.diPlanet ? LANGIT_PLANET[m] : LANGIT[m], a = pengacak(31 + m * 7);
    this.langit.material.map?.dispose();
    this.langit.material.map = kanvas(1024, 512, (g, W, H) => {
      const d = g.createLinearGradient(0, 0, 0, H); d.addColorStop(0, L.dasar[0]); d.addColorStop(1, L.dasar[1]); g.fillStyle = d; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 70; i++) { const x = a() * W, y = H * 0.35 + a() * H * 0.55, u = 40 + a() * 130; for (const o of [0, -W, W]) { const r = g.createRadialGradient(x + o, y, 0, x + o, y, u); r.addColorStop(0, L.kabut[i % L.kabut.length] + '26'); r.addColorStop(1, L.kabut[i % L.kabut.length] + '00'); g.fillStyle = r; g.fillRect(x + o - u, y - u, u * 2, u * 2); } }
    }); this.langit.material.needsUpdate = true;
    this.benda.material.map?.dispose(); const w = new T.Color(L.benda);
    const pita = kanvas(256, 128, (g) => { for (let y = 0; y < 128; y++) { const t = 0.82 + 0.18 * Math.sin(y * 0.16 + Math.sin(y * 0.05 + m) * 2); g.fillStyle = `#${w.clone().multiplyScalar(t).getHexString()}`; g.fillRect(0, y, 256, 1); } g.globalAlpha = 0.18; g.fillStyle = '#fff'; for (let i = 0; i < 26; i++) { g.beginPath(); g.ellipse(a() * 256, a() * 128, 8 + a() * 26, 1 + a() * 3, 0, 0, 7); g.fill(); } });
    this.benda.material.dispose(); this.benda.material = L.nyala ? new T.MeshBasicMaterial({ map: pita }) : new T.MeshLambertMaterial({ map: pita });
    this.sinar.material.color.set(L.nyala ? L.benda : L.kabut[0]); this.sinar.material.opacity = L.nyala ? 0.95 : 0.35; this.bintang.material.color.set(L.bintang); this.matBatu.color.set(L.batu);
    for (const j of this.jendela) j.material.map?.dispose(), j.material.map = kanvas(128, 128, (g) => { const d = g.createRadialGradient(80, 96, 0, 64, 64, 90); d.addColorStop(0, L.kabut[0]); d.addColorStop(0.4, L.kabut[1]); d.addColorStop(1, L.dasar[0]); g.fillStyle = d; g.fillRect(0, 0, 128, 128); g.fillStyle = '#fff'; for (let i = 0; i < 24; i++) g.fillRect(a() * 128, a() * 128, 1 + a() * 2, 1 + a() * 2); }), j.material.needsUpdate = true;
  }

  gantiOrang(rupa) {
    if (this.orang) this.s.remove(this.orang.g); this.orang = buatAstronot(rupa, this.mat); this.s.add(this.orang.g); this.orang.g.traverse((m) => { if (m.isMesh) m.receiveShadow = false; });
    this.gaya = { jalan: 0, laju: 0, ayun: 0, jenis: null, angkat: 0 }; this.alatKini = null;
  }
  pegang(id, tingkat = 1) {
    if (id === this.alatKini && tingkat === this.tingkatKini) return; this.alatKini = id; this.tingkatKini = tingkat; const w = this.orang.pegang; w.clear(); if (!id) return;
    const m = new T.Mesh(geoAlat(id, tingkat), this.mat.halus); m.castShadow = true; w.add(m); w.rotation.x = id === 'penyiram' || id === 'benih' ? 0.15 : PI / 2 - 0.25; m.position.set(0, id === 'penyiram' ? -0.16 : id === 'benih' ? -0.12 : 0, id === 'penyiram' ? 0.05 : 0);
  }
  ayun(jenis) { this.gaya.ayun = 1; this.gaya.jenis = jenis; }

  buatPercik() {
    this.nP = 90; this.percik = new T.InstancedMesh(new T.IcosahedronGeometry(0.06, 0), new T.MeshLambertMaterial({ emissive: '#222' }), this.nP); this.percik.frustumCulled = false; this.s.add(this.percik);
    this.dP = Array.from({ length: this.nP }, () => ({ u: 0, l: 0, x: 0, y: -9, z: 0, a: 0, b: 0, c: 0, s: 1 })); this.iP = 0; const c = new T.Color('#fff'); for (let i = 0; i < this.nP; i++) this.percik.setColorAt(i, c);
  }
  hambur(x, y, z, warna, n = 12, kuat = 1) {
    const c = new T.Color(); for (let i = 0; i < n; i++) { const j = this.iP++ % this.nP, s = Math.random() * 6.3, v = (0.5 + Math.random()) * kuat; Object.assign(this.dP[j], { u: 1, l: tinggi(x, z) + 0.05, x: x + (Math.random() - 0.5) * 0.4, y, z: z + (Math.random() - 0.5) * 0.4, a: Math.cos(s) * v, b: 1.6 + Math.random() * 1.6 * kuat, c: Math.sin(s) * v, s: 0.6 + Math.random() * 0.9 }); this.percik.setColorAt(j, c.set(warna[i % warna.length])); }
    this.percik.instanceColor.needsUpdate = true;
  }

  cahaya(menit, musim) {
    let i = 0; while (i < CAHAYA.length - 2 && menit >= CAHAYA[i + 1][0]) i++;
    const a = CAHAYA[i], b = CAHAYA[i + 1], t = Math.min(1, Math.max(0, (menit - a[0]) / (b[0] - a[0]))), redup = musim === 3 ? 0.9 : 1, c = this._c ||= new T.Color();
    this.hemi.color.set(a[1]).lerp(c.set(b[1]), t); this.hemi.intensity = lerp(a[2], b[2], t) * redup; this.surya.color.set(a[3]).lerp(c.set(b[3]), t); this.surya.intensity = lerp(a[4], b[4], t) * redup;
    const malam = this.malam = lerp(a[5], b[5], t); if (this.hujan) { this.surya.intensity *= 0.5; this.hemi.intensity *= 0.88; } for (const l of this.lampu) l.intensity = malam * 14; this.matLampu.color.set('#d8c9a8').lerp(c.set('#ffe6a6'), Math.min(1, malam + 0.2));
    const h = Math.min(1, Math.max(0, (menit - 360) / 780)); this.arah = [lerp(-9, 9, h), 14, 7];
  }

  // k: keadaan, o: { x, z, arah, laju } pemain, info: { petak, bisa, benda }
  gambar(dt, k, o, info = {}) {
    this.waktu += dt; const w = this.waktu, g = this.gaya, A = this.orang;
    // astronot
    A.g.position.set(o.x, tinggi(o.x, o.z) + 0.02, o.z); let d = o.arah - A.g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); A.g.rotation.y += d * Math.min(1, dt * 14);
    g.laju = lerp(g.laju, o.laju, Math.min(1, dt * 12)); g.jalan += dt * 11 * g.laju; const s = Math.sin(g.jalan) * g.laju;
    A.kaki[0].rotation.x = s * 0.85; A.kaki[1].rotation.x = -s * 0.85; A.tangan[0].rotation.set(-s * 0.7, 0, -0.14); A.tangan[1].rotation.set(s * 0.35 - (this.alatKini ? 0.45 : 0), 0, 0.14);
    A.badan.position.y = 0.38 + Math.abs(Math.cos(g.jalan)) * 0.045 * g.laju; A.kepala.position.y = 0.86 + Math.abs(Math.cos(g.jalan)) * 0.05 * g.laju + Math.sin(w * 2) * 0.007; A.kepala.rotation.z = s * 0.04; A.badan.rotation.x = g.laju * 0.09;
    if (g.ayun > 0) {
      g.ayun = Math.max(0, g.ayun - dt * (g.jenis === 'tuang' ? 1.9 : 3)); const t = 1 - g.ayun;
      if (g.jenis === 'tuang') { const q = Math.sin(t * PI); A.tangan[1].rotation.x = -0.5 - q * 0.7; A.pegang.rotation.x = 0.15 + q * 0.75; if (t > 0.2 && t < 0.8 && info.tuang) for (let i = 0; i < Math.min(3, info.tuang.length); i++) { const q = info.tuang[Math.floor(Math.random() * info.tuang.length)]; this.hambur(q.x, 0.75, q.z, ['#7fd4ff', '#bfeaff'], 1, 0.35); } }
      else if (g.jenis === 'ambil') { const q = Math.sin(t * PI); A.badan.rotation.x = q * 0.5; for (const h of A.tangan) h.rotation.x = -q * 2; }
      else { const q = t < 0.35 ? -t / 0.35 * 2.6 : lerp(-2.6, -0.35, Math.min(1, (t - 0.35) / 0.22)); A.tangan[1].rotation.x = q; A.tangan[0].rotation.x = q * 0.8; A.badan.rotation.x = t > 0.35 ? 0.28 * Math.min(1, (1 - t) * 3) : -0.1; }
      if (g.ayun === 0) A.pegang.rotation.x = this.alatKini === 'penyiram' || this.alatKini === 'benih' ? 0.15 : PI / 2 - 0.25;
    }
    // tanaman bergoyang dan muncul
    for (let i = 0; i < N; i++) { const u = this.isi[i]; if (!u.o.visible) continue; if (u.tumbuh < 1) { u.tumbuh = Math.min(1, u.tumbuh + dt * 3.2); const t = u.tumbuh, e = 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2; u.o.scale.setScalar(Math.max(0.01, e)); } else if (u.o.scale.x !== 1) u.o.scale.setScalar(1); const dx = o.x - u.o.position.x, dz = o.z - u.o.position.z, dekat = k.petak[i].tanam ? Math.max(0, 1 - Math.hypot(dx, dz) / 0.8) * 0.35 : 0; u.o.rotation.x = Math.sin(w * 1.6 + i) * (k.petak[i].tanam ? 0.035 : 0) - Math.sign(dz) * dekat; u.o.rotation.z = Math.cos(w * 1.3 + i * 2) * (k.petak[i].tanam ? 0.03 : 0) + Math.sign(dx) * dekat; }
    // penanda petak dan benda
    this.tandaLain.forEach((m, i) => { const j = info.petak >= 0 ? info.kena?.[i + 1] : undefined; m.visible = j !== undefined; if (m.visible) { const q = pusatPetak(j); m.position.set(q.x, q.y + 0.16, q.z); m.scale.copy(this.tanda.scale); } });
    this.tanda.visible = info.petak >= 0; if (this.tanda.visible) { const q = pusatPetak(info.kena?.[0] ?? info.petak); this.tanda.position.set(q.x, q.y + 0.16, q.z); this.tanda.scale.setScalar(0.96 + Math.sin(w * 5) * 0.025); this.tanda.material.color.set(info.bisa ? '#ffffff' : '#ff9d86'); this.tanda.material.opacity = info.bisa ? 0.95 : 0.55; }
    const ta = 0.12 + 0.88 * Math.min(1, (k.alga ?? ALGA_PENUH) / ALGA_PENUH); this.alga.scale.y = lerp(this.alga.scale.y, ta, Math.min(1, dt * 3)); for (const m of this.gelembung) { const e = (w * 0.3 + m.userData.f) % 1; m.position.set(m.userData.x + Math.sin(w * 2 + m.userData.f * 9) * 0.02, 0.6 + e * 1.22 * this.alga.scale.y, m.userData.z); }
    const depan = o.z > 2.2 && Math.abs(o.x) > 8.7 && this.terbuka[o.x < 0 ? 'bengkel' : 'oksigen']; const muka = o.z > 7 && Math.abs(o.x) < 8.7; const luar = this.diPlanet && diLuar(o.x, o.z); this.lampuRuang.intensity = luar ? (this.terbuka.teras ? 24 * (this.malam || 0) : 0) : muka || depan || this.terbuka.dapur ? 7 : 0; const anj = o.x > 26 && this.terbuka.anjungan, beku = o.x > 17.5 && this.terbuka.beku; this.lampuRuang.color.set(beku ? '#bfe8ff' : '#ffd9a0'); if (luar) this.lampuRuang.position.set(TERAS.x, 1.1, TERAS.z + 0.3); else if (muka) this.lampuRuang.position.set(o.x < 0 ? -4.2 : 4.4, 2.5, 9.6); else if (anj) this.lampuRuang.position.set(30.8, 2.5, -2.8); else if (beku) this.lampuRuang.position.set(21.8, 2.4, -3.2); else if (depan) this.lampuRuang.position.set(Math.sign(o.x) * 13, 2.4, 5); else this.lampuRuang.position.set(13, 2.4, -3.4);
    this.gambarRobot(dt, k, info.robot, w); this.gambarWarga(dt, w); this.gambarTernak(dt, w); this.gambarDepan(dt, k, w); this.pancing(info.pancing, o); this.gambarAnjungan(k, w); if (this.diPlanet) this.gambarLuar(dt, k, o, info, w, luar); if (this.terbuka.beku) for (const m of this.kabutBeku) { const f = m.userData.f, e = (w * 0.05 + f) % 1; m.position.set(18.6 + e * 6.8, 0.12, -4.7 + Math.sin(f * 40 + w * 0.3) * 0.5); m.scale.set(2.2, 0.35, 1.3); m.material.opacity = Math.sin(e * PI) * 0.16; }
    if (this.terbuka.oksigen) { const u = (k.udara ?? 100) / 100; this.kipas.rotation.z = -w * (1.5 + 5 * (k.saring ?? 100) / 100); this.ukurUdara.scale.y = lerp(this.ukurUdara.scale.y, Math.max(0.03, u), Math.min(1, dt * 3)); this.ukurUdara.material.color.set(u < 0.15 ? '#ff6a4d' : u < 0.4 ? '#ffb03a' : '#8ff0c0'); }
    if (this.drone.visible) { // berangkat naik keluar kapal, pulang turun ke landasan
      this.terbang = lerp(this.terbang, k.drone ? 1 : 0, Math.min(1, dt * (k.drone ? 1.1 : 2.5))); const e = this.terbang; this.drone.position.set(-16 - e * 5, 0.95 + Math.sin(w * 2.2) * 0.05 + e * e * 11, 3.5 - e * 3); this.drone.rotation.set(-e * 0.4, Math.sin(w * 0.7) * 0.25, e * 0.4); this.drone.scale.setScalar(e > 0.97 ? 0.001 : 1.15);
    }
    if (k.ruang?.dapur) { for (const u of this.uapMasak) { const e = (w * 0.35 + u.userData.f) % 1; u.position.set(12.23 + Math.sin(w + u.userData.f * 9) * 0.06, 1.3 + e * 0.8, -5.8); u.scale.setScalar(0.5 + e * 1.4); u.material.opacity = Math.sin(e * PI) * 0.28; } const h = Object.keys(k.masakan || {})[0]; this.hidangan.visible = !!h; if (h) this.hidangan.geometry = geoMasakan(h); }
    this.air.scale.y = lerp(this.air.scale.y, Math.max(0.03, (k.tandon ?? 60) / 60), Math.min(1, dt * 3)); this.sel.rotation.y = w * (k.sintesa ? 3.2 : 0.7);
    this.panah.visible = !!info.panah; if (info.panah) { this.panah.position.set(info.panah.x, info.panah.y + Math.sin(w * 4) * 0.09, info.panah.z); this.panah.rotation.y = w * 2; }
    // percikan
    const m = this._m ||= new T.Matrix4(); this.dP.forEach((p, i) => { if (p.u > 0) { p.u -= dt * 1.5; p.b -= 9 * dt; p.x += p.a * dt; p.y = Math.max(p.l, p.y + p.b * dt); p.z += p.c * dt; } const u = p.u > 0 ? p.s * Math.min(1, p.u * 2) : 0; m.makeScale(u, u, u).setPosition(p.x, p.y, p.z); this.percik.setMatrixAt(i, m); }); this.percik.instanceMatrix.needsUpdate = true;
    // antariksa bergerak pelan: pesawat terus melaju
    const b = this.bintang.geometry.attributes.position; for (let i = 0; i < b.count; i++) { let x = b.getX(i) - dt * 0.9; if (x < -95) x += 190; b.setX(i, x); } b.needsUpdate = true;
    const q = this._q ||= new T.Quaternion(), e = this._e ||= new T.Euler(), v1 = this._v1 ||= new T.Vector3(), v2 = this._v2 ||= new T.Vector3();
    this.dataBatu.forEach((p, i) => { p.x -= dt * p.v; if (p.x < -55) p.x += 110; m.compose(v1.set(p.x, p.y, p.z), q.setFromEuler(e.set(w * 0.2 * p.v + p.p, p.p, w * 0.1)), v2.set(p.u, p.u * 0.8, p.u)); this.batuan.setMatrixAt(i, m); }); this.batuan.instanceMatrix.needsUpdate = true;
    this.benda.rotation.y = w * 0.02; this.langit.rotation.y = w * 0.002;
    // cahaya dan kamera
    this.cahaya(k.menit, this.musim);
    const luarK = this.diPlanet && diLuar(o.x, o.z), ty = luarK ? tinggi(o.x, o.z) : 0; const tx = luarK ? Math.min(32, Math.max(-8.5, o.x)) : Math.min(k.ruang?.anjungan ? 31.2 : k.ruang?.beku ? 22.8 : k.ruang?.dapur || k.ruang?.oksigen ? 14.2 : 5.2, Math.max(-14.2, o.x)), tz = luarK ? Math.min(27, o.z - 0.4) : Math.min(Math.abs(o.x) > 8.7 ? 4.9 : o.z > 6.7 ? 10.2 : this.judul ? 3.6 : 4.6, Math.max(-3.4, o.z)); this.fokus.x = lerp(this.fokus.x, tx, Math.min(1, dt * 5)); this.fokus.z = lerp(this.fokus.z, tz, Math.min(1, dt * 5)); this.fokus.y = lerp(this.fokus.y, ty, Math.min(1, dt * 5)); const fy = this.judul ? 0 : this.fokus.y;
    this.goyang = Math.max(0, this.goyang - dt * 5); const gg = this.goyang * 0.06, j = this.jauh;
    if (this.judul) { const s2 = Math.sin(w * 0.12); this.kam.position.set(-1 + s2 * 2.4, 5.6, 13.2); this.kam.lookAt(-2.2 + s2, 0.6, -2); }
    else { this.kam.position.set(this.fokus.x + (Math.random() - 0.5) * gg, fy + 7.7 * j, this.fokus.z + 8.9 * j + (Math.random() - 0.5) * gg); this.kam.lookAt(this.fokus.x, fy + 0.7, this.fokus.z - 0.3); }
    this.surya.target.position.set(this.fokus.x, fy, this.fokus.z); this.surya.position.set(this.fokus.x + this.arah[0], fy + this.arah[1], this.fokus.z + this.arah[2]);
    this.sinar.quaternion.copy(this.kam.quaternion);
    this.r.render(this.s, this.kam); this.jagaLaju(dt);
  }
  // HP kewalahan: turunkan ketajaman dulu, baru bayangan.
  jagaLaju(dt) {
    if (dt > 0.2) return; this.rata = lerp(this.rata ?? 0.016, dt, 0.04); this.lambat = this.rata > 0.029 ? this.lambat + dt : 0; if (this.lambat < 2.5) return; this.lambat = 0; this.rata = 0.016;
    if (this.skala > 1) { this.skala = Math.max(1, this.skala - 0.35); this.ukuran(); } else if (this.surya.shadow.mapSize.x > 1024) { this.surya.shadow.mapSize.set(1024, 1024); this.surya.shadow.map?.dispose(); this.surya.shadow.map = null; } else if (this.surya.castShadow) this.surya.castShadow = false;
  }

  fotoGrup(g, px = 224) {
    const s = new T.Scene(), l = new T.DirectionalLight('#fff3dd', 2); l.position.set(-2, 4, 5); g.rotation.y = -0.25; s.add(g, new T.HemisphereLight('#ffffff', '#b09a88', 2.2), l); const k = new T.PerspectiveCamera(24, 1, 0.1, 30); k.position.set(0, 1.35, 2.7); k.lookAt(0, 1.02, 0); return this.jepret(s, k, px);
  }
  jepret(s, k, px) {
    const pr = this.r.getPixelRatio(), c = document.createElement('canvas'); c.width = c.height = px; this.r.setPixelRatio(1); this.r.setSize(px, px, false); this.r.setClearColor(0, 0);
    this.r.render(s, k); c.getContext('2d').drawImage(this.r.domElement, 0, 0); this.r.setPixelRatio(pr); this.ukuran(); return c.toDataURL();
  }
  // Gambar kecil untuk tombol dan daftar, diambil dari model yang sama
  ikon(geo, { kaku = false, miring = [0.35, -0.6], px = 128, putar = 0 } = {}) {
    const s = new T.Scene(), m = new T.Mesh(geo, kaku ? this.mat.kaku : this.mat.halus); m.rotation.set(0, miring[1], putar); s.add(m, new T.HemisphereLight('#ffffff', '#b09a88', 2.3)); const l = new T.DirectionalLight('#fff3dd', 2.2); l.position.set(-2, 4, 5); s.add(l);
    m.updateMatrixWorld(); geo.computeBoundingSphere(); const p = geo.boundingSphere, c = p.center.clone().applyMatrix4(m.matrixWorld), k = new T.PerspectiveCamera(24, 1, 0.01, 50), j = p.radius / Math.sin(12 * PI / 180) * 0.94; k.position.set(c.x, c.y + Math.sin(miring[0]) * j, c.z + Math.cos(miring[0]) * j); k.lookAt(c);
    return this.jepret(s, k, px);
  }
}
