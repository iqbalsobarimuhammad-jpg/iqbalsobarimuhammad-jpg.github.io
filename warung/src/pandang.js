// Panggung 3D: warung, pembeli, dan makanan. Hanya menggambar keadaan dari warung.js, tidak mengubahnya.
import * as THREE from '../lib/three.min.js';
import * as B from './barang.js';
import { buatOrang } from './orang.js';
import { MATANG, GOSONG, MI_MATANG, SATE_SISI, SATE_GOSONG, MEJA_ALAT } from './warung.js';

const Y = 1.0; // permukaan meja
// Letak alat: [x, z, tinggi titik sentuh, lebar sentuh]. Meja kedua memakai tempat yang sama, bergantian.
export const TEMPAT = {
  teko: [-1.72, 1.55, 0.28, 0.74], kerja: [-1.06, 1.62, 0.2, 0.5], gelas: [-1.74, 2.5, 0.22, 0.68], es: [-1.02, 2.5, 0.22, 0.66],
  wajan: [0, 1.6, 0.4, 1.12], pisang: [0, 2.58, 0.18, 0.84],
  bakul: [1.74, 1.5, 0.28, 0.76], kertas: [1.04, 1.62, 0.12, 0.6], telur: [1.04, 2.5, 0.1, 0.64], tempe: [1.74, 2.5, 0.1, 0.64],
  panci: [-1.6, 1.5, 0.4, 0.84], kerjaMi: [-0.86, 1.72, 0.2, 0.5], mi: [-1.74, 2.5, 0.16, 0.68], telurMi: [-1.02, 2.5, 0.16, 0.66],
  bakar: [0.04, 1.6, 0.36, 1.08], sate: [0.04, 2.58, 0.1, 0.86],
  mangkuk: [1.74, 1.5, 0.24, 0.72], kerjaCampur: [1.04, 1.66, 0.2, 0.5], buah: [1.04, 2.5, 0.18, 0.66], sirup: [1.74, 2.5, 0.3, 0.6],
};
const ASAL = { gelas: 'kerja', kertas: 'kertas', wajan: 'wajan', mangkukMi: 'kerjaMi', kerjaCampur: 'kerjaCampur', bakar: 'bakar' }, JAJAR = [-0.34, 0, 0.34];
const laci = (i) => [-0.93 + (i % 4) * 0.62, i < 4 ? 0.74 : 0.42], WJ = [[-0.2, -0.14], [0.21, -0.1], [0, 0.2]];
const LANGIT = [['#4db4ee', '#dff4ff', '#fff3da', 2.5], ['#3f9fe8', '#d6f0ff', '#fffaf0', 2.7], ['#6a7fd0', '#ffd3a0', '#ffc98a', 2.4]]; // pagi, siang, sore
const halus = (q) => q * q * (3 - 2 * q), campur = (a, b, q) => new THREE.Color(a).lerp(new THREE.Color(b), q);
const tenang = matchMedia('(prefers-reduced-motion: reduce)').matches;

export class Pandang {
  constructor(kanvas) {
    this.r = new THREE.WebGLRenderer({ canvas: kanvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); this.r.shadowMap.enabled = true;
    this.k = new THREE.PerspectiveCamera(34, 1, 0.5, 120); this.s = new THREE.Scene(); this.s.fog = new THREE.Fog('#dff4ff', 26, 70);
    this.bahan = new THREE.MeshLambertMaterial({ vertexColors: true }); this.kaca = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.16, depthWrite: false });
    this.hemi = new THREE.HemisphereLight('#ffffff', '#c9b79a', 2.1); this.surya = new THREE.DirectionalLight('#fff', 2.5); this.surya.position.set(-3.5, 9, 7); this.surya.target.position.set(0, 0, 0.6);
    this.surya.castShadow = true; const q = this.surya.shadow; q.mapSize.set(1024, 1024); q.camera.left = -4.5; q.camera.right = 4.5; q.camera.top = 5; q.camera.bottom = -4; q.camera.near = 1; q.camera.far = 22; q.bias = -0.002; q.normalBias = 0.03; q.radius = 3;
    this.s.add(this.hemi, this.surya, this.surya.target);
    this.geo = Object.fromEntries(Object.entries(B.BENDA).map(([n, f]) => [n, f().jadi()]));
    const tanah = new THREE.Mesh(new THREE.PlaneGeometry(160, 160).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#86c760' })); tanah.position.y = -0.03; tanah.receiveShadow = true; this.s.add(tanah);
    const diam = (c, jatuh, terima = true) => { const m = new THREE.Mesh(c.jadi(), this.bahan); m.castShadow = jatuh; m.receiveShadow = terima; this.s.add(m); return m; };
    diam(B.jalan(), false); diam(B.meja(), true); diam(B.bangunan(), false, false); this.atap = diam(B.atap(), false, false); this.lantai = diam(B.lantai(), false); this.toples = diam(B.toples(), true); this.dinding = diam(B.dinding(), false); this.seberang = diam(B.seberang(), false, false); this.belakang = diam(B.belakang(), false, false); this.papanNama();
    // alat di meja
    const t = (n, id) => this.taruh(n, TEMPAT[id][0], TEMPAT[id][1]);
    this.teko = t('teko', 'teko'); this.rak = t('rakgelas', 'gelas'); this.tumpuk = [[-0.15, -0.14], [0.15, -0.14], [-0.15, 0.15], [0.15, 0.15]].map(([x, z]) => { const g = this.benda('kosong'); g.position.set(TEMPAT.gelas[0] + x, Y + 0.05, TEMPAT.gelas[1] + z); g.scale.setScalar(0.8); this.s.add(g); return g; }); this.ember = t('emberes', 'es');
    this.wadah = t('kompor', 'wajan'); this.api = this.taruh('api', 0, 1.6, new THREE.MeshBasicMaterial({ vertexColors: true })); this.wajan = t('wajan', 'wajan'); this.baskom = t('baskom', 'pisang'); this.bakul = t('bakul', 'bakul');
    this.piring = {}; for (const [id, l] of [['telur', 'laukTelur'], ['tempe', 'laukTempe']]) { this.piring[id] = t('piringTelur', id); for (const [x, y, z, r] of [[-0.09, 0.1, 0.02, 0], [0.1, 0.12, -0.05, 1], [0.02, 0.16, 0.08, 2]]) { const m = this.mesh(l); m.position.set(x, y, z); m.rotation.y = r; m.scale.setScalar(0.85); this.piring[id].add(m); } }
    this.nampan = this.taruh('nampan', 0, 0.58);
    // yang sedang dikerjakan
    this.kerja = this.benda('gelas'); this.kerja.position.set(TEMPAT.kerja[0], Y, TEMPAT.kerja[1]); this.s.add(this.kerja); this.alir = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 1, 8), new THREE.MeshLambertMaterial({ color: '#b4541a' })); this.s.add(this.alir);
    this.kertas = new THREE.Group(); this.kertas.position.set(TEMPAT.kertas[0], Y, TEMPAT.kertas[1]); this.kertas.add(this.mesh('kertas'), this.mesh('nasi')); this.lauk = {}; for (const [id, l] of [['telur', 'laukTelur'], ['tempe', 'laukTempe']]) { this.lauk[id] = this.mesh(l); this.lauk[id].position.y = 0.2; this.kertas.add(this.lauk[id]); } this.s.add(this.kertas);
    this.goreng = WJ.map(([x, z], i) => { const m = new THREE.Mesh(this.geo.pisang, new THREE.MeshLambertMaterial({ vertexColors: true })); m.position.set(x, Y + 0.38, 1.6 + z); m.rotation.y = i * 1.1; this.s.add(m); return m; });
    this.asap = Array.from({ length: 5 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })); m.userData.f = i / 5; this.s.add(m); return m; });
    this.hati = Array.from({ length: 7 }, () => { const m = new THREE.Mesh(this.geo.hati, new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true })); m.visible = false; this.s.add(m); return m; });
    this.penjaga = buatOrang('penjaga', this.bahan); this.penjaga.position.set(0, 0.42, 3.28); this.penjaga.rotation.y = Math.PI; this.penjaga.position.z = 2.95; this.s.add(this.penjaga);
// meja kedua: mi, sate, es campur
    this.wadah2 = t('kompor', 'panci'); this.api2 = this.taruh('api', TEMPAT.panci[0], TEMPAT.panci[1], this.api.material); this.panci = t('panci', 'panci'); this.miPanci = t('mipanci', 'panci'); this.pakmi = t('pakmi', 'mi'); this.telurMi = t('mangkuktelur', 'telurMi');
    this.panggangan = t('panggangan', 'bakar'); this.piringSate = t('piringsate', 'sate'); this.esSerut = t('esserut', 'mangkuk'); this.buah = t('baskombuah', 'buah'); this.sirup = t('botolsirup', 'sirup');
    this.kerjaMi = t('mangkukMi', 'kerjaMi'); this.kerjaCampur = new THREE.Group(); this.kerjaCampur.position.set(TEMPAT.kerjaCampur[0], Y, TEMPAT.kerjaCampur[1]); this.buahan = this.mesh('buahan'); this.kerjaCampur.add(this.mesh('mangkukEs'), this.buahan); this.s.add(this.kerjaCampur);
    this.sate = JAJAR.map((x) => { const m = new THREE.Mesh(this.geo.sate, new THREE.MeshLambertMaterial({ vertexColors: true })); m.position.set(TEMPAT.bakar[0] + x, Y + 0.36, 1.6); m.scale.setScalar(0.95); this.s.add(m); return m; });
    // [benda, ukuran, meja, menu yang harus sudah dibeli]
    this.alat = [this.teko, this.rak, ...this.tumpuk, this.ember, this.wadah, this.api, this.wajan, this.baskom, this.bakul, ...Object.values(this.piring)].map((m) => [m, m.scale.x, 0]).concat([[this.wadah2, 0.78, 1, 'mi'], [this.api2, 0.9, 1, 'mi'], ...[this.panci, this.miPanci, this.pakmi, this.telurMi].map((m) => [m, 1, 1, 'mi']), [this.panggangan, 1, 1, 'sate'], [this.piringSate, 1, 1, 'sate'], ...[this.esSerut, this.buah, this.sirup].map((m) => [m, 1, 1, 'campur'])]);
    // hiasan toko
    const H = (id, l) => l.map(([x, y, z, r = 0, u = 1], i) => { const m = this.mesh(id, id === 'lampu' ? this.api.material : this.bahan); m.castShadow = id === 'kucing'; m.receiveShadow = false; m.position.set(x, y, z); m.rotation.y = r; m.scale.setScalar(u); this.s.add(m); return m; });
    this.hias = { lampu: H('lampu', [[-1.5, 3, -1.26], [0, 3, -1.26], [1.5, 3, -1.26]]), umbul: H('umbul', [[-1.5, 0.84, -0.03], [0, 0.84, -0.03], [1.5, 0.84, -0.03], [-1.5, 3.27, 0.2], [0, 3.27, 0.2], [1.5, 3.27, 0.2]]), kipas: H('kipas', [[0, 3.02, -0.8]]), sangkar: H('sangkar', [[1.62, 2.24, -1.1]]), kucing: H('kucing', [[1.98, Y, 0.82, 0.12, 0.88]]) };
    this.emas = new THREE.MeshLambertMaterial({ vertexColors: true, color: '#ffffff', emissive: '#a86a00' }); this.abang = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#8a1c10' });
    this.mj = this.tujuMeja = 0; this.baris = []; this.punya = []; this.hiasi([]);
    this.saji = new Map(); this.pergiBenda = []; this.guncang = {}; this.t = 0; this.pembeli = null; this.lewat = [];
    this.kam = { luar: 1, kasir: 0 }; this.tuju = { luar: 1, kasir: 0 }; this.tutup = 0; this.waktu(0); this.sinkron(null, 0, false);
  }
  hiasi(punya) { // tampilkan yang sudah dibeli
    this.punya = punya; const ada = (id) => punya.includes(id); for (const id in this.hias) for (const m of this.hias[id]) m.visible = ada(id); for (const a of this.alat) if (a[3]) a[0].visible = ada(a[3]);
    this.alat[0][1] = ada('teko') ? 1.24 : 1; this.wajan.material = ada('wajan') ? this.emas : this.bahan; this.wadah.material = this.wadah2.material = ada('kompor') ? this.abang : this.bahan; this.arahkan();
  }
  keMejaAlat(n) { this.tujuMeja = n; }
  mesh(n, bahan = this.bahan) { const m = new THREE.Mesh(this.geo[n], bahan); m.castShadow = m.receiveShadow = true; return m; }
  taruh(n, x, z, bahan) { const m = this.mesh(n, bahan); m.position.set(x, Y, z); this.s.add(m); return m; }
  // Benda jadi: 'teh', 'pisang', 'telur', 'tempe'; atau gelas yang sedang diisi.
  benda(id) {
    const g = new THREE.Group();
    if (id === 'teh' || id === 'gelas' || id === 'kosong') { const a = this.mesh('air'), k = this.mesh('gelas', this.kaca), b = this.mesh('bibir'); a.position.y = 0.025; k.castShadow = false; k.renderOrder = 2; a.scale.y = 0.36; a.visible = id === 'teh'; g.add(a, k, b); g.userData.air = a; if (id === 'teh') g.add(this.mesh('esbatu')); }
    else if (id === 'pisang') { const m = this.mesh('pisang', this.matang ||= new THREE.MeshLambertMaterial({ vertexColors: true, color: '#e59a35' })); m.scale.setScalar(1.15); g.add(m); }
    else if (id === 'mi') g.add(this.mesh('mangkukMi'), this.mesh('telurRebus'));
    else if (id === 'campur') g.add(this.mesh('mangkukEs'), this.mesh('buahan'), this.mesh('sirupan'));
    else if (id === 'sate') g.add(this.mesh('satejadi'), this.mesh('sate', this.sateMatang ||= new THREE.MeshLambertMaterial({ vertexColors: true, color: '#a65a26' })));
    else if (id === 'kompor') g.add(this.mesh('kompor', this.abang), this.mesh('api', this.api.material));
    else if (id !== 'telur' && id !== 'tempe') g.add(this.mesh(id, id === 'wajan' ? this.emas : this.bahan)); // alat dan hiasan, untuk gambar di toko
    else { g.add(this.mesh('bungkusan')); const l = this.mesh(id === 'telur' ? 'laukTelur' : 'laukTempe'); l.position.set(0, 0.2, 0.155); l.rotation.x = 1.15; l.scale.setScalar(0.62); g.add(l); } // gambar lauk di depan bungkusan
    return g;
  }
  papanNama() {
    const k = document.createElement('canvas'); k.width = 1024; k.height = 224; const g = k.getContext('2d'); g.fillStyle = '#fff1d2'; g.fillRect(0, 0, 1024, 224); g.lineWidth = 14; g.strokeStyle = '#1b9a93'; g.strokeRect(16, 16, 992, 192); g.fillStyle = '#d8342a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 158px "Baloo 2", sans-serif'; g.fillText('Warung Cilik', 512, 126, 930);
    const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(4.75, 1.04), new THREE.MeshBasicMaterial({ map: t })); m.rotation.y = Math.PI; m.position.set(0, 4.2, -0.42); const b = new THREE.Mesh(new THREE.BoxGeometry(4.95, 1.22, 0.1), new THREE.MeshLambertMaterial({ color: '#8a5228' })); b.position.set(0, 4.2, -0.35); this.papan = new THREE.Group(); this.papan.add(m, b); this.s.add(this.papan);
  }
  pas(id) { const g = this.geo[id]; g.computeBoundingBox(); const { min, max } = g.boundingBox; return [(min.y + max.y) / 2, Math.max(max.x - min.x, max.y - min.y, (max.z - min.z) * 0.8) * 2.75]; }
  // Foto kecil tiap makanan untuk pesanan dan nota.
  foto(id, px = 144) {
    const s = new THREE.Scene(), k = new THREE.PerspectiveCamera(22, 1, 0.1, 60), l = new THREE.DirectionalLight('#fff6e4', 2.4), b = this.benda(id), T = { teh: [0.3, 1.72], pisang: [0.08, 1.05], telur: [0.18, 1.2], tempe: [0.18, 1.2], mi: [0.13, 1.45], campur: [0.25, 1.5], sate: [0.06, 1.35] }[id] || this.pas(id); l.position.set(-0.6, 1, 0.9); s.add(new THREE.HemisphereLight('#ffffff', '#c9b79a', 2.2), l, b); b.rotation.y = id === 'teh' ? 0.3 : 0.15;
    k.position.set(0, T[0] + T[1] * 0.42, T[1]); k.lookAt(0, T[0], 0); this.r.setPixelRatio(1); this.r.setSize(px, px, false); this.r.render(s, k); const u = this.r.domElement.toDataURL(); if (this.w) this.ukuran(this.w, this.h); return u; // kanvasnya dipakai bersama, jadi ukurannya dikembalikan
  }
  ukuran(w, h) { this.w = w; this.h = h; this.r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); this.r.setSize(w, h, false); this.k.aspect = w / h; this.arahkan(); }
  waktu(q) { // 0 pagi, 1 sore
    const [a, b, f] = q < 0.5 ? [LANGIT[0], LANGIT[1], q * 2] : [LANGIT[1], LANGIT[2], q * 2 - 1]; const bawah = campur(a[1], b[1], f);
    this.surya.color.copy(campur(a[2], b[2], f)); this.surya.intensity = a[3] + (b[3] - a[3]) * f; this.s.fog.color.copy(bawah); document.body.style.background = `linear-gradient(#${campur(a[0], b[0], f).getHexString()}, #${bawah.getHexString()} 62%)`;
  }
  keLuar() { this.tuju = { luar: 1, kasir: 0 }; } keMeja() { this.tuju = { luar: 0, kasir: 0 }; } keKasir(tutup) { this.tuju = { luar: 0, kasir: 1 }; this.tutup = tutup; }
  arahkan() {
    const { w, h, k } = this; if (!w) return; const tf = Math.tan(k.fov * Math.PI / 360), a = w / h, jarak = (lebar, tinggi) => Math.max(lebar / (2 * tf * a), tinggi / (2 * tf)), o = halus(this.kam.luar), c = halus(this.kam.kasir), L = (x, y, z) => { const m = x + (y - x) * c; return m + (z - m) * o; };
    // [jarak, mendongak, titik x y z, geser layar]
    const d = L(jarak(4.7, 6.6), 2.75 / (2 * tf * Math.max(0.3, 1 - this.tutup)), jarak(6, 9)), p = L(0.72, 0.2, 0.1), y = L(1.05, 1.62, 2.55), z = L(0.95, -0.9, 0), g = L(a < 0.8 ? -0.07 : -0.08, this.tutup / 2 - 0.02, a < 0.8 ? 0.05 : 0.13), sudut = o * Math.PI;
    k.position.set(Math.sin(sudut) * Math.cos(p) * d, y + Math.sin(p) * d, z + Math.cos(sudut) * Math.cos(p) * d); k.lookAt(0, y, z); k.setViewOffset(w, h, 0, g * h, w, h); k.updateMatrixWorld();
    this.skala = 1 - c; this.aturAlat(); // di kasir alat masak menyingkir, supaya pembeli dan nampannya terlihat
    const dalam = k.position.z > 0; this.seberang.visible = dalam; this.belakang.visible = !dalam; this.dinding.visible = !dalam; this.penjaga.visible = o > 0.5; this.papan.visible = o > 0.02; this.atap.visible = !dalam || o > 0.6; this.lantai.visible = dalam; this.surya.position.z = 6.5 * Math.cos(sudut); // matahari selalu dari arah kamera
  }
  aturAlat() { for (const [m, s, meja] of this.alat) m.scale.setScalar(Math.max(0.001, s * this.skala * Math.max(0, meja ? 2 * this.mj - 1 : 1 - 2 * this.mj))); }
  titik(x, y, z) { const v = new THREE.Vector3(x, y, z).project(this.k); return [(v.x + 1) / 2 * this.w, (1 - v.y) / 2 * this.h]; }
  tempat(id) { // pusat dan lebar sentuh di layar
    const [x, z, t, l] = TEMPAT[id === 'gelasKerja' ? 'kerja' : id] || [], u = this.titik(x, Y + t, z), e = this.titik(x + l, Y + t, z); return { x: u[0], y: u[1], l: Math.abs(e[0] - u[0]) };
  }
  tempatSaji(i) { const [x, z] = laci(i), u = this.titik(x, Y + 0.2, z), e = this.titik(x + 0.56, Y + 0.2, z); return { x: u[0], y: u[1], l: e[0] - u[0] }; }
  goyang(n) { this.guncang[n] = 0.4; }

  // ---- orang ----
  orangBaru(id) { const T = buatOrang(id, this.bahan); T.position.set(-4.4, 0, -0.62); this.s.add(T); return { id, T, x: -4.4, ke: 0, z: -0.62, kz: -0.62, jalan: true, senang: 0, bingung: 0, tinggi: T.scale.y * 1.55 }; }
  datang(id) { const p = this.baris.find((q) => q.id === id) || this.orangBaru(id); this.baris = this.baris.filter((q) => q !== p); p.ke = 0; p.kz = -0.62; p.jalan = true; this.pembeli = p; }
  antrekan(ids) { this.baris = ids.map((id, i) => { const p = this.baris.find((q) => q.id === id) || this.orangBaru(id); p.ke = -1.35 - i * 0.8; p.kz = -1.28; return p; }); } // yang menunggu giliran
  senang() { if (this.pembeli) this.pembeli.senang = 1.4; this.hati.forEach((m, i) => { m.visible = true; m.userData.t = -i * 0.09; m.userData.x = (i - 3) * 0.24; }); }
  bingung() { if (this.pembeli) this.pembeli.bingung = 1; }
  pulang() { const p = this.pembeli; if (!p) return; const m = this.mesh('kresek'); m.position.set(-0.02, -0.4, 0.05); p.T.userData.tanganKi.add(m); p.ke = 4.6; p.jalan = true; this.lewat.push(p); this.pembeli = null; }
  bubar() { for (const p of [...this.lewat, ...this.baris, this.pembeli]) if (p) this.s.remove(p.T); this.lewat = []; this.baris = []; this.pembeli = null; }
  gerakOrang(p, dt) {
    const u = p.T.userData, t = this.t; p.senang = Math.max(0, p.senang - dt); p.bingung = Math.max(0, p.bingung - dt); const s = Math.sign(p.ke - p.x), d = Math.min(Math.abs(p.ke - p.x), dt * 3.1); p.x += s * d; p.z += Math.sign(p.kz - p.z) * Math.min(Math.abs(p.kz - p.z), dt * 1.8); p.jalan = Math.abs(p.ke - p.x) > 0.01;
    const arah = p.jalan ? s * 1.35 : 0; p.arah = (p.arah ?? arah) + (arah - (p.arah ?? arah)) * Math.min(1, dt * 9); const q = p.jalan ? Math.sin(t * 11) : 0, l = p.senang > 0 && !tenang ? Math.abs(Math.sin(p.senang * 7)) : 0;
    p.T.position.set(p.x, l * 0.16 + Math.abs(q) * 0.03, p.z); p.T.rotation.y = p.arah; u.kakiKi.rotation.x = q * 0.7; u.kakiKa.rotation.x = -q * 0.7; const a = p.senang > 0 ? -2.7 + l * 0.4 : 0; u.tanganKi.rotation.x = -q * 0.6 + a; u.tanganKa.rotation.x = q * 0.6 + a;
    u.kepala.rotation.z = p.bingung > 0 ? 0.22 * Math.min(1, p.bingung * 4) : Math.sin(t * 1.7) * 0.03; u.kepala.rotation.x = Math.sin(t * 2.3) * 0.025; u.tubuh.scale.y = 1 + Math.sin(t * 2.6) * 0.01;
  }

  // ---- menyamakan gambar dengan keadaan permainan ----
  sinkron(w, dt, tuang) {
    const m = w?.tahap === 'masak' || w?.tahap === 'antar' ? w : null, satu = this.mj < 0.5, g = satu && m?.gelas; this.kerja.visible = !!g; if (g) { const a = this.kerja.userData.air; a.visible = g.isi > 0; a.scale.y = 0.02 + g.isi * 0.36; }
    this.miring = (this.miring || 0) + ((tuang ? 1 : 0) - (this.miring || 0)) * Math.min(1, dt * 12); const q = this.miring; this.teko.position.set(TEMPAT.teko[0] + q * 0.22, Y + q * 0.42, TEMPAT.teko[1] + q * 0.06); this.teko.rotation.z = -q * 0.62;
    this.alir.visible = tuang && q > 0.8 && !!g; if (this.alir.visible) { const b = Y + 0.03 + g.isi * 0.36, a = Y + 0.6; this.alir.scale.y = a - b; this.alir.position.set(TEMPAT.kerja[0], (a + b) / 2, TEMPAT.kerja[1]); }
    this.tumpuk.forEach((x, i) => { x.visible = !(m?.gelas && i === 3); });
    const n = satu && m?.nasi; this.kertas.visible = !!n; if (n) for (const id in this.lauk) this.lauk[id].visible = n.lauk === id;
    let panas = false; this.goreng.forEach((x, i) => { const p = satu && m?.wajan[i]; x.visible = !!p; if (!p) return; panas = true; const c = x.material.color, a = Math.min(1, p.t / MATANG), b = Math.max(0, Math.min(1, (p.t - GOSONG + 5) / 5)); c.set('#fff0ae').lerp(new THREE.Color('#e59a35'), a).lerp(new THREE.Color('#2e211b'), b * b); const s = 1 + 0.12 * a; x.scale.setScalar(p.t >= MATANG && b < 0.9 ? s + Math.sin(this.t * 7) * 0.035 : s); x.position.y = Y + 0.375 + Math.sin(this.t * 13 + i * 2) * 0.008; x.userData.b = b; });
    this.sinkronDua(m, !satu); const asalAsap = panas ? [0, Y + 0.5, 1.55] : !satu && m?.bakaran.some(Boolean) ? [TEMPAT.bakar[0], Y + 0.4, 1.55] : !satu && m?.panci ? [TEMPAT.panci[0], Y + 0.5, 1.45] : null;
    this.api.visible = panas && this.kam.kasir === 0; if (this.api.visible) this.api.scale.y = 1 + Math.sin(this.t * 31) * 0.18; const gosong = Math.max(0, ...[...this.goreng, ...this.sate].map((x) => (x.visible ? x.userData.b : 0)));
    for (const a of this.asap) { const f = (this.t * 0.55 + a.userData.f) % 1; a.visible = !!asalAsap; if (!asalAsap) continue; a.position.set(asalAsap[0] + Math.sin(a.userData.f * 40 + f * 3) * 0.2, asalAsap[1] + f * 1.1, asalAsap[2]); a.scale.setScalar(0.5 + f * 1.4); a.material.opacity = (1 - f) * (0.2 + gosong * 0.4); a.material.color.set(gosong > 0.6 ? '#565059' : '#ffffff'); }
    // nampan
    const ada = new Set((w && w.tahap !== 'tutup' ? w.nampan : []).map((b) => b.u));
    (w?.nampan || []).forEach((b, i) => { let x = this.saji.get(b.u); if (!x) { const G = this.benda(b.id), d = b.dari, A = TEMPAT[ASAL[d]]; x = { G, t: 0, x0: A[0], z0: A[1], y0: d === 'wajan' || d === 'bakar' ? 0.4 : 0 }; this.saji.set(b.u, x); this.s.add(G); }
      const [lx, lz] = laci(i); x.t = Math.min(1, x.t + dt / 0.45); const e = halus(x.t); x.lx = (x.lx ?? lx) + (lx - (x.lx ?? lx)) * Math.min(1, dt * 12); x.lz = (x.lz ?? lz) + (lz - (x.lz ?? lz)) * Math.min(1, dt * 12); x.G.position.set(x.x0 + (x.lx - x.x0) * e, Y + x.y0 * (1 - e) + 0.075 * e + Math.sin(e * Math.PI) * 0.55, x.z0 + (x.lz - x.z0) * e); });
    for (const [u, x] of this.saji) if (!ada.has(u)) { this.saji.delete(u); this.pergiBenda.push({ G: x.G, t: 0, p: x.G.position.clone(), jual: !m || !m.nampan.length && this.barusJual }); }
    this.pergiBenda = this.pergiBenda.filter((x) => { x.t += dt / 0.4; const e = Math.min(1, x.t); if (x.jual) x.G.position.set(x.p.x * (1 - e), x.p.y + e * 0.35, x.p.z + (-0.55 - x.p.z) * e); else x.G.position.y = x.p.y + Math.sin(e * 2) * 0.4; x.G.scale.setScalar(Math.max(0.01, 1 - e)); if (e >= 1) this.s.remove(x.G); return e < 1; });
  }
  sinkronDua(m, dua) {
    const p = dua && m?.panci; this.miPanci.visible = !!p; this.api2.visible = !!p; if (p) { const q = Math.min(1, p.t / MI_MATANG); this.api2.scale.y = 0.9 + Math.sin(this.t * 31) * 0.16; this.miPanci.position.y = Y - 0.04 * (1 - q) + Math.sin(this.t * 12) * 0.008 * q; this.miPanci.rotation.y = this.t * 0.25; this.panci.rotation.z = q === 1 ? Math.sin(this.t * 26) * 0.018 : 0; } else this.panci.rotation.z = 0;
    this.kerjaMi.visible = !!(dua && m?.mangkukMi); const e = dua && m?.campur; this.kerjaCampur.visible = !!e; this.buahan.visible = !!e?.buah;
    this.sate.forEach((x, i) => { const s = dua && m?.bakaran[i]; x.visible = !!s; x.userData.b = 0; if (!s) return; const a = (s.sisi + Math.min(1, s.t / SATE_SISI)) / 2, b = Math.max(0, Math.min(1, (s.t - SATE_GOSONG + 5) / 5)), siap = s.t >= SATE_SISI && b < 0.9;
      x.material.color.set('#f0a08c').lerp(new THREE.Color('#a65a26'), a).lerp(new THREE.Color('#2b201c'), b * b); x.userData.b = b; x.userData.g = (x.userData.g ?? 0) + (s.sisi - (x.userData.g ?? 0)) * 0.2; const g = x.userData.g; x.position.y = Y + 0.36 + Math.sin(g * Math.PI) * 0.4 + 0.1 * g; x.rotation.z = g * Math.PI; x.scale.setScalar(siap ? 0.95 + Math.sin(this.t * 7) * 0.05 : 0.95); });
  }
  langkah(dt, w, tuang) {
    this.t += dt; const cepat = tenang ? 99 : 0; let gerak = false;
    for (const n of ['luar', 'kasir']) { const b = this.tuju[n] - this.kam[n]; if (b) { gerak = true; const l = dt * (cepat || (n === 'luar' ? 0.75 : 2.6)); this.kam[n] = Math.abs(b) <= l ? this.tuju[n] : this.kam[n] + Math.sign(b) * l; } }
    if (this.mj !== this.tujuMeja) { const b = this.tujuMeja - this.mj, l = cepat ? 1 : dt * 3.2; this.mj = Math.abs(b) <= l ? this.tujuMeja : this.mj + Math.sign(b) * l; this.aturAlat(); }
    if (gerak) this.arahkan(); this.sinkron(w, dt, tuang);
    this.hias.kipas[0].rotation.y = tenang ? 0 : this.t * 5; this.hias.sangkar[0].rotation.z = Math.sin(this.t * 1.1) * 0.04; const kc = this.hias.kucing[0]; kc.scale.y = 1 + Math.sin(this.t * 2.1) * 0.02; for (const p of this.baris) this.gerakOrang(p, dt);
    if (this.pembeli) this.gerakOrang(this.pembeli, dt); this.lewat = this.lewat.filter((p) => { this.gerakOrang(p, dt); if (!p.jalan) this.s.remove(p.T); return p.jalan; });
    if (this.penjaga.visible) { const u = this.penjaga.userData; u.tanganKa.rotation.x = -2.6; u.tanganKa.rotation.z = Math.sin(this.t * 6) * 0.35 - 0.2; u.kepala.rotation.z = Math.sin(this.t * 1.7) * 0.06; }
    for (const m of this.hati) if (m.visible) { m.userData.t += dt; const f = m.userData.t / 1.1; m.scale.setScalar(f < 0 ? 0.001 : 0.7 + f * 0.8); m.position.set(m.userData.x * (0.5 + f), (this.pembeli?.tinggi || 1.8) * 0.8 + f * 0.75, -0.3); m.material.opacity = Math.min(1, 2 - f * 2); if (f >= 1) m.visible = false; }
    const O = { teko: this.teko, gelas: null, es: this.ember, wajan: this.wajan, pisang: this.baskom, bakul: this.bakul, telur: this.piring.telur, tempe: this.piring.tempe, panci: this.panci, mi: this.pakmi, telurMi: this.telurMi, bakar: this.panggangan, sate: this.piringSate, mangkuk: this.esSerut, buah: this.buah, sirup: this.sirup }; for (const n in this.guncang) { const g = this.guncang[n] -= dt, x = O[n]; if (x && n !== 'teko') x.rotation.y = g > 0 ? Math.sin(g * 40) * 0.12 * g : 0; if (g <= 0) delete this.guncang[n]; }
    this.r.render(this.s, this.k); return gerak;
  }
}
