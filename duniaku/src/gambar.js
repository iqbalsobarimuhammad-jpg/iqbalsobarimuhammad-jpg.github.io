// Menggambar dunia 3D: balok digabung per potongan 16x16 supaya ringan di HP.
import * as THREE from '../lib/three.min.js';
import { TIPE, putarTitik } from './blok.js';
import { UK, TG, tipeSel, warnaSel, rotSel, sinar } from './dunia.js';
import { rapikanTokoh } from './tokoh.js';
import { MODEL, siapkanModel, buatAtlas, uvUbin, rgb, warnaBenda, bulat, Cetakan, gembok } from './model.js';
import { gambarKata, letakKamera } from './model-kata.js';
import { buatTokoh } from './tokoh.js';

const P = 16, NP = UK / P;
const SISI = [
  { n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0] }, { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
  { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1] }, { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
  { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] }, { n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0] },
];
const SUDUT = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
const REDUP = [0.58, 0.74, 0.88, 1];
const COS = [1, 0, -1, 0], SIN = [0, 1, 0, -1];

const LANGIT = {
  siang: { atas: '#2f8ff0', bawah: '#c9ecff', laut: '#2aa9e0', surya: '#fff4dc', kuat: 2.3, langit: '#e4f3ff', tanah: '#b9a88a', rata: 2.0 },
  sore: { atas: '#5a5fc8', bawah: '#ffc38a', laut: '#3f7fc4', surya: '#ffb46b', kuat: 2.4, langit: '#ffd9c2', tanah: '#8a6f8f', rata: 1.7 },
  malam: { atas: '#0b1338', bawah: '#33437e', laut: '#17306b', surya: '#a9bcff', kuat: 1.7, langit: '#93a5ea', tanah: '#4a5285', rata: 2.1 },
};

// Nama di atas kepala pemain lain
function papanNama(nama, latar = '#14284bd9', tinta = '#ffffff') {
  const c = document.createElement('canvas'), g = c.getContext('2d'), huruf = '700 44px "Baloo 2",sans-serif'; g.font = huruf;
  const w = c.width = Math.ceil(g.measureText(nama).width) + 44; c.height = 64; g.font = huruf;
  g.fillStyle = latar; g.beginPath(); if (g.roundRect) g.roundRect(0, 0, w, 64, 24); else g.rect(0, 0, w, 64); g.fill();
  g.fillStyle = tinta; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nama, w / 2, 35);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w / 64 * 0.34, 0.34), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); m.renderOrder = 5; return m;
}

export class Pandangan {
  constructor(kanvas) {
    this.kanvas = kanvas;
    this.r = new THREE.WebGLRenderer({ canvas: kanvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.r.outputColorSpace = THREE.SRGBColorSpace;
    this.r.setClearColor(0, 0);
    this.skala = Math.min(window.devicePixelRatio || 1, 2);
    this.kamera = new THREE.PerspectiveCamera(60, 1, 0.1, 320);
    this.s = new THREE.Scene();
    this.hemi = new THREE.HemisphereLight('#fff', '#888', 2);
    this.surya = new THREE.DirectionalLight('#fff', 2);
    this.surya.position.set(0.55, 1, 0.75);
    this.s.add(this.hemi, this.surya);
    siapkanModel();
    const map = buatAtlas();
    this.mat = {
      padat: new THREE.MeshLambertMaterial({ map, vertexColors: true }),
      nyala: new THREE.MeshBasicMaterial({ map, vertexColors: true }),
      bening: new THREE.MeshLambertMaterial({ map, vertexColors: true, transparent: true, side: THREE.DoubleSide }),
    };
    this.dunia = null; this.main = false; this.potong = []; this.kotorSet = new Set();
    this.grupPotong = new THREE.Group(); this.s.add(this.grupPotong);
    this.buatLatar();
    this.buatPercikan();
    this.buatPenanda();
    this.lain = new Map(); this.gelembung = new Map(); this.infoLain = () => null; // pemain di HP lain
    this.gantiTokoh(null);
    this.bayangan = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#0a1330', transparent: true, opacity: 0.32, depthWrite: false }));
    this.bayangan.visible = false; this.s.add(this.bayangan);
    this.grupHidup = new THREE.Group(); this.s.add(this.grupHidup);
    this.lambat = 0; this.dtRata = 16;
    this.ukuran();
  }

  buatLatar() {
    const g = new THREE.SphereGeometry(280, 24, 16);
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
    this.kubah = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
    this.kubah.renderOrder = -10; this.s.add(this.kubah);
    this.laut = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#2aa9e0' }));
    this.laut.position.set(UK / 2, -0.4, UK / 2); this.s.add(this.laut);
    const c = new Cetakan();
    let a = 5; const r = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
    for (let i = 0; i < 16; i++) {
      const s = i / 16 * Math.PI * 2, j = 85 + r() * 70, x = Math.cos(s) * j, z = Math.sin(s) * j, y = 30 + r() * 26, u = 6 + r() * 7;
      c.tambah(bulat(u * 2.2, u * 0.7, u, u * 0.28), '*', x, y, z).tambah(bulat(u * 1.1, u * 0.8, u * 0.9, u * 0.3), '*', x + u * 0.2, y + u * 0.45, z);
    }
    this.awan = new THREE.Mesh(c.geometri('#ffffff'), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, fog: false }));
    this.awan.position.set(UK / 2, 0, UK / 2); this.s.add(this.awan);
    this.s.fog = new THREE.Fog('#c9ecff', 70, 230);
    this.kisi = new THREE.GridHelper(UK, UK / 4, '#ffffff', '#ffffff');
    this.kisi.position.set(UK / 2, 0.02, UK / 2); this.kisi.material.transparent = true; this.kisi.material.opacity = 0.35; this.kisi.visible = false;
    this.s.add(this.kisi);
  }
  aturLangit(nama) {
    const l = LANGIT[nama] || LANGIT.siang, a = new THREE.Color(l.atas), b = new THREE.Color(l.bawah), c = new THREE.Color();
    const p = this.kubah.geometry.attributes.position, k = this.kubah.geometry.attributes.color;
    for (let i = 0; i < p.count; i++) { c.lerpColors(b, a, Math.min(1, Math.max(0, p.getY(i) / 280) ** 0.7 * 1.15)); k.setXYZ(i, c.r, c.g, c.b); }
    k.needsUpdate = true;
    this.laut.material.color.set(l.laut); this.s.fog.color.set(l.bawah);
    this.hemi.color.set(l.langit); this.hemi.groundColor.set(l.tanah); this.hemi.intensity = l.rata;
    this.surya.color.set(l.surya); this.surya.intensity = l.kuat;
    this.awan.material.color.set(nama === 'malam' ? '#46558f' : nama === 'sore' ? '#ffdcc4' : '#ffffff');
  }

  // ---- balok ----
  pasang(dunia, main = false) {
    this.dunia = dunia; this.main = main;
    this.aturLangit(dunia.langit);
    for (let i = 0; i < NP * NP; i++) this.kotorSet.add(i);
    this.perbarui();
  }
  kotori(x, z) {
    for (const ax of [x - 1, x, x + 1]) for (const az of [z - 1, z, z + 1])
      if (ax >= 0 && az >= 0 && ax < UK && az < UK) this.kotorSet.add(Math.floor(ax / P) + Math.floor(az / P) * NP);
  }
  perbarui() {
    for (const n of this.kotorSet) {
      for (const m of this.potong[n] || []) { this.grupPotong.remove(m); m.geometry.dispose(); }
      this.potong[n] = [];
      const hasil = this.rakitPotongan(n % NP, Math.floor(n / NP));
      for (const g of ['padat', 'nyala', 'bening']) {
        const b = hasil[g]; if (!b.idx.length) continue;
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(b.kol, 3));
        geo.setIndex(b.idx);
        const m = new THREE.Mesh(geo, this.mat[g]); if (g === 'bening') m.renderOrder = 2;
        this.potong[n].push(m); this.grupPotong.add(m);
      }
    }
    this.kotorSet.clear();
  }
  rakitPotongan(px, pz) {
    const baru = () => ({ pos: [], nor: [], uv: [], kol: [], idx: [] });
    const out = { padat: baru(), nyala: baru(), bening: baru() }, d = this.dunia;
    const gelap = (x, y, z) => { const v = d.get(x, y, z); return v !== 0 && TIPE[v & 127].gelap; };
    for (let y = 0; y < TG; y++) for (let z = pz * P; z < (pz + 1) * P; z++) for (let x = px * P; x < (px + 1) * P; x++) {
      const v = d.get(x, y, z); if (!v) continue;
      const t = TIPE[v & 127];
      if (this.main && t.gerak) continue;
      const warna = rgb(warnaBenda(t.id, warnaSel(v)));
      if (t.kubus) this.kubus(out[t.grup], d, gelap, t, v, x, y, z, warna);
      else for (const g in MODEL[t.id].grup) this.tempelModel(out[g], MODEL[t.id].grup[g], x, y, z, rotSel(v), warna);
    }
    return out;
  }
  tempelModel(o, m, x, y, z, r, w) {
    const c = COS[r], s = SIN[r], awal = o.pos.length / 3;
    for (let i = 0; i < m.pos.length; i += 3) {
      const a = m.pos[i] - 0.5, b = m.pos[i + 2] - 0.5, cat = m.cat[i / 3];
      o.pos.push(x + 0.5 + a * c + b * s, y + m.pos[i + 1], z + 0.5 - a * s + b * c);
      o.nor.push(m.nor[i] * c + m.nor[i + 2] * s, m.nor[i + 1], -m.nor[i] * s + m.nor[i + 2] * c);
      if (cat) o.kol.push(m.kol[i] * w[0], m.kol[i + 1] * w[1], m.kol[i + 2] * w[2]); else o.kol.push(m.kol[i], m.kol[i + 1], m.kol[i + 2]);
    }
    for (const u of m.uv) o.uv.push(u);
    for (const i of m.idx) o.idx.push(awal + i);
  }
  kubus(o, d, gelap, t, v, x, y, z, w) {
    const c = [x + 0.5, y + 0.5, z + 0.5], [u0, v0, u1, v1] = uvUbin(t.ubin);
    for (let f = 0; f < 6; f++) {
      const { n, u, v: vv } = SISI[f], nx = x + n[0], ny = y + n[1], nz = z + n[2];
      if (ny < 0) continue;
      if (gelap(nx, ny, nz)) continue;
      if (t.grup === 'bening' && (d.get(nx, ny, nz) & 127) === t.id) continue;
      const ao = SUDUT.map(([su, sv]) => {
        if (t.grup === 'nyala') return 1;
        const a = gelap(nx + su * u[0], ny + su * u[1], nz + su * u[2]), b = gelap(nx + sv * vv[0], ny + sv * vv[1], nz + sv * vv[2]);
        const e = gelap(nx + su * u[0] + sv * vv[0], ny + su * u[1] + sv * vv[1], nz + su * u[2] + sv * vv[2]);
        return REDUP[a && b ? 0 : 3 - a - b - e];
      });
      const sisiTanah = t.sisi && f !== 2, bibir = sisiTanah && f !== 3 && !gelap(x, y + 1, z);
      const lembar = (bawah, atas, warna, uv) => {
        const awal = o.pos.length / 3;
        SUDUT.forEach(([su, sv], i) => {
          const h = sv < 0 ? bawah : atas, k = ao[i];
          for (let a = 0; a < 3; a++) { o.pos.push(c[a] + n[a] / 2 + su * u[a] / 2 + h * vv[a]); o.nor.push(n[a]); o.kol.push(warna[a] * k); }
          o.uv.push(su < 0 ? uv[0] : uv[2], uv[3] + (uv[1] - uv[3]) * (h + 0.5));
        });
        if (ao[0] + ao[2] >= ao[1] + ao[3]) o.idx.push(awal, awal + 1, awal + 2, awal, awal + 2, awal + 3);
        else o.idx.push(awal + 1, awal + 2, awal + 3, awal + 1, awal + 3, awal);
      };
      if (!sisiTanah) lembar(-0.5, 0.5, w, [u0, v0, u1, v1]);
      else {
        lembar(-0.5, bibir ? 0.24 : 0.5, rgb(t.sisi), uvUbin('tanah'));
        if (bibir) lembar(0.24, 0.5, w, [u0, v0, u1, v1]);
      }
    }
  }

  gantiTokoh(data) {
    const lama = this.tokoh, baru = buatTokoh(data, this.mat.padat);
    if (lama) { baru.visible = lama.visible; baru.position.copy(lama.position); baru.rotation.copy(lama.rotation); this.s.remove(lama); lama.traverse((o) => o.geometry?.dispose()); } else baru.visible = false;
    this.tokoh = baru; this.s.add(baru);
  }

  // ---- benda bergerak saat dimainkan ----
  pasangPermainan(g) {
    this.lepasPermainan();
    this.g = g;
    const buat = (o) => {
      const t = tipeSel(o.v), m = new THREE.Mesh(MODEL[t].geometri(warnaBenda(t, warnaSel(o.v))).translate(-0.5, 0, -0.5), this.mat.padat);
      m.position.set(o.x, o.y, o.z); m.rotation.y = o.r * Math.PI / 2; this.grupHidup.add(m); return m;
    };
    for (const m of g.musuh) m.mesh = buat(m);
    for (const m of [...g.cek, ...g.tombol, ...g.teman]) m.mesh = buat(m);
    this.geoGembok = gembok();
    for (const k of g.pintu) { // engsel di sisi kiri
      const m = buat(k); m.geometry.translate(0.5, 0, 0);
      const a = k.r * Math.PI / 2; m.position.x -= Math.cos(a) * 0.5; m.position.z += Math.sin(a) * 0.5; k.mesh = m;
      if (g.kunci.has(k.w)) { k.gembok = new THREE.Mesh(this.geoGembok, this.mat.padat); k.gembok.position.set(0.5, 1, 0); m.add(k.gembok); }
    }
    for (const s of g.soal) for (const k of s.isi) k.mesh = buat(k);
    // Benda yang jumlahnya bisa banyak digambar sekaligus per warna.
    this.kawanan = [];
    for (const [daftar, t] of [[g.koin, 43], [g.ajaib, 49], [g.rapuh, 50]]) for (const w of new Set(daftar.map((k) => k.w))) {
      const isi = daftar.filter((k) => k.w === w), m = new THREE.InstancedMesh(MODEL[t].geometri(warnaBenda(t, w)).translate(-0.5, -0.5, -0.5), this.mat.padat, isi.length);
      m.frustumCulled = false; this.grupHidup.add(m); this.kawanan.push({ m, isi, t, siap: false }); for (const k of isi) k.u = k.ada ? 1 : 0;
    }
    this.tokoh.visible = this.bayangan.visible = true;
  }
  lepasPermainan() {
    for (const m of [...this.grupHidup.children]) { this.grupHidup.remove(m); m.geometry.dispose(); if (m.dispose) m.dispose(); }
    for (const id of [...this.lain.keys()]) this.lepasLain(id);
    for (const id of [...this.gelembung.keys()]) this.lepasSapa(id);
    this.geoGembok?.dispose(); this.kawanan = []; this.g = null; this.tokoh.visible = this.bayangan.visible = false;
  }
  gambarPermainan(t, dt, pos) {
    const g = this.g, p = g.p, o = this.o || (this.o = new THREE.Object3D());
    for (const q of this.kawanan) {
      let ubah = q.t === 43 || !q.siap;
      q.isi.forEach((k, i) => {
        const mau = k.ada ? 1 : 0, goyang = q.t === 50 && k.ada && k.jam > 0;
        if (q.t === 43) { o.position.set(k.x, k.y + Math.sin(t * 3 + k.x) * 0.07, k.z); o.rotation.set(0, t * 3 + k.z, 0); k.u = mau; }
        else {
          if (k.u === mau && !goyang && !k.goyang && q.siap) return;
          k.u += Math.sign(mau - k.u) * Math.min(Math.abs(mau - k.u), dt * 5); k.goyang = goyang; ubah = true;
          o.position.set(k.x + (goyang ? Math.sin(t * 60 + i) * 0.03 : 0), k.y + 0.5, k.z); o.rotation.set(0, 0, 0);
        }
        o.scale.setScalar(k.u); o.updateMatrix(); q.m.setMatrixAt(i, o.matrix);
      });
      if (ubah) q.m.instanceMatrix.needsUpdate = true;
      q.siap = true;
    }
    for (const k of g.tombol) k.mesh.scale.y += ((k.tekan > 0 ? 0.45 : 1) - k.mesh.scale.y) * Math.min(1, 18 * dt);
    for (const k of g.teman) {
      const jx = p.x - k.x, jz = p.z - k.z, mau = Math.hypot(jx, jz) < 6 ? Math.atan2(jx, jz) : k.r * Math.PI / 2, a = mau - k.mesh.rotation.y;
      k.mesh.rotation.y += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, 8 * dt); k.mesh.scale.y = 1 + Math.sin(t * 3 + k.i) * 0.015;
    }
    for (const m of g.musuh) {
      m.gepeng = m.hidup ? 1 : Math.max(0, (m.gepeng ?? 1) - dt * 4);
      m.mesh.visible = m.gepeng > 0; if (!m.mesh.visible) continue;
      const l = Math.abs(Math.sin(t * 9 + m.i));
      m.mesh.position.set(m.x, m.y + l * 0.06, m.z); m.mesh.scale.set(1.06 - l * 0.06, (0.94 + l * 0.08) * Math.max(0.15, m.gepeng), 1.06 - l * 0.06);
      const a = m.arah - m.mesh.rotation.y; m.mesh.rotation.y += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, 10 * dt);
    }
    for (const k of g.pintu) { k.mesh.rotation.y = k.r * Math.PI / 2 - k.a * 1.6; if (k.gembok) k.gembok.visible = !k.tetap; }
    for (const s of g.soal) for (const k of s.isi) { // gerbang tenggelam ke lantai, peti mengecil sampai hilang
      k.mesh.visible = s.a < 0.97; if (!s.peti) k.mesh.position.y = k.y - s.a * 2.05;
      else { const h = Math.max(0, Math.sin(t * 2.5 + k.x)) * (s.buka ? 0 : 0.08); k.mesh.position.y = k.y + h; k.mesh.scale.setScalar(Math.max(0.01, 1 - s.a)); }
    }
    for (const c of g.cek) { const s = c.mesh.scale.y + ((c.aktif ? 1.25 : 1) - c.mesh.scale.y) * Math.min(1, 8 * dt); c.mesh.scale.set(1, s, 1); c.mesh.rotation.y = c.r * Math.PI / 2 + (c.aktif ? Math.sin(t * 3) * 0.12 : 0); }

    this.gambarLain(t, dt);
    const T = this.tokoh; this.gerakkan(T, p, pos, t, dt, g.selesai && g.menang && (g.pemenang === null || !g.bareng || g.pemenang === (this.nomorku?.() ?? 0)));
    const skala = p.mati > 0 ? Math.max(0.01, (p.mati - 0.45) / 0.35) : 1; T.scale.setScalar(Math.min(1, skala));
    this.gambarSapa(dt, pos);
    this.kedip = p.kebal > 0 && Math.sin(t * 28) > 0.2;
    const ds = g.dasar();
    this.bayangan.visible = ds !== null && p.mati <= 0;
    if (ds !== null) { this.bayangan.position.set(pos.x, ds + 0.025, pos.z); this.bayangan.scale.setScalar(Math.max(0.45, 1 - (p.y - ds) * 0.07)); }
  }
  // Ayunan tangan dan kaki, sama untuk pemain sendiri dan pemain di HP lain.
  gerakkan(T, p, pos, t, dt, sorak) {
    const b = T.userData, laju = Math.hypot(p.vx, p.vz); b.kayuh = (b.kayuh || 0) + laju * dt * 2.1;
    const ay = Math.sin(b.kayuh) * Math.min(1, laju / 5) * 0.95, udara = !p.diTanah && !p.diAir;
    T.position.set(pos.x, pos.y, pos.z); T.rotation.y = p.arah;
    if (sorak) { T.position.y += Math.abs(Math.sin(t * 7)) * 0.35; b.tanganKi.rotation.set(0, 0, 2.7); b.tanganKa.rotation.set(0, 0, -2.7); b.kakiKi.rotation.x = b.kakiKa.rotation.x = 0; }
    else if (udara) { b.tanganKi.rotation.set(-0.3, 0, 1.9); b.tanganKa.rotation.set(-0.3, 0, -1.9); b.kakiKi.rotation.x = -0.6; b.kakiKa.rotation.x = 0.45; }
    else { b.tanganKi.rotation.set(-ay, 0, 0.12); b.tanganKa.rotation.set(b.bersenjata ? ay * 0.35 - 0.3 : ay, 0, -0.12); b.kakiKi.rotation.x = ay; b.kakiKa.rotation.x = -ay; }
    // Mengayun senjata: b.pukul naik dari 0 ke 1 selama ayunan, lalu diam di 1 sampai ayunan berikutnya.
    b.pukul = p.ayun > 0 ? Math.min(1, (b.pukul ?? 0) + dt * 4) : 0;
    if (b.bersenjata && b.pukul > 0 && !sorak) { const q = b.pukul, s = q < 0.35 ? q / 0.35 : 1 - (q - 0.35) / 0.65; b.tanganKa.rotation.set(-0.3 - 2.2 * (q < 0.35 ? s : s * s * s), 0, -0.05); }
    // Diam di atas kursi: duduk menghadap arah kursinya. Hanya gambar, jadi tidak perlu dikirim ke HP lain.
    const kursi = !sorak && !udara && laju < 0.4 && !(b.pukul > 0 && b.pukul < 1) ? this.kursi(pos) : null; b.duduk = Math.max(0, Math.min(1, (b.duduk || 0) + (kursi ? dt : -dt) * 6)); if (kursi) b.kursi = kursi;
    if (b.duduk > 0) {
      const q = b.duduk * b.duduk * (3 - 2 * b.duduk), k = b.kursi, a = k.arah - p.arah; T.position.lerp(k, q); T.position.y = pos.y - 0.36 * q; T.rotation.y = p.arah + Math.atan2(Math.sin(a), Math.cos(a)) * q;
      b.kakiKi.rotation.x = b.kakiKa.rotation.x = -1.5 * q; b.tanganKi.rotation.x = -0.75 * q; b.tanganKa.rotation.x = -0.75 * q;
    }
    this.temani(b, t);
    b.tubuh.scale.y = 1 + (laju < 0.5 ? Math.sin(t * 3) * 0.015 : 0);
    b.kepala.position.y = 0.93 + (laju < 0.5 ? Math.sin(t * 3) * 0.012 : Math.abs(ay) * 0.03);
  }
  // Kursi di bawah kaki: titik duduk dan arahnya, atau null.
  kursi(pos) {
    const x = Math.floor(pos.x), y = Math.floor(pos.y + 0.02), z = Math.floor(pos.z), v = this.dunia.get(x, y, z), t = TIPE[tipeSel(v)]; if (!t?.duduk || Math.abs(pos.y - y - t.duduk) > 0.08) return null;
    const r = rotSel(v), [a, b] = putarTitik(0.5, 0.52, r); return { x: x + a, y: pos.y, z: z + b, arah: r * Math.PI / 2 };
  }
  temani(b, t) { const h = b.peliharaan; if (!h) return; h.position.set(0.72 + Math.sin(t * 1.3) * 0.05, 1.35 + Math.sin(t * 2.6) * 0.09, -0.1 + Math.cos(t * 1.1) * 0.06); h.rotation.set(0, Math.sin(t * 0.9) * 0.25, Math.sin(t * 2.6) * 0.08); }
  gambarLain(t, dt) {
    const g = this.g; for (const id of this.lain.keys()) if (!g.lain.has(id)) this.lepasLain(id);
    for (const [id, o] of g.lain) {
      let q = this.lain.get(id); const info = this.infoLain(id) || { nama: '', tokoh: null };
      if (!q || q.nama !== info.nama) {
        if (q) this.lepasLain(id);
        const T = buatTokoh(rapikanTokoh(info.tokoh), this.mat.padat), nama = papanNama(info.nama), bayang = new THREE.Mesh(this.bayangan.geometry, this.bayangan.material);
        q = { T, nama: info.nama, papan: nama, bayang, u: 1 }; this.s.add(T, nama, bayang); this.lain.set(id, q);
      }
      this.gerakkan(q.T, o, o, t, dt, g.selesai && g.menang && (g.pemenang === null || g.pemenang === id));
      q.u += ((o.mati ? 0 : 1) - q.u) * Math.min(1, 10 * dt); q.T.scale.setScalar(Math.max(0.01, q.u)); q.T.visible = q.u > 0.03 && !(o.kebal && Math.sin(t * 28) > 0.2);
      const j = this.kamera.position.distanceTo(q.T.position), s = Math.min(3, Math.max(0.75, j / 9));
      q.papan.visible = q.u > 0.5; q.papan.position.set(o.x, o.y + 1.85 + s * 0.14, o.z); q.papan.quaternion.copy(this.kamera.quaternion); q.papan.scale.setScalar(s);
      const ds = g.dasar({ x: o.x, y: o.y + 0.05, z: o.z }); q.bayang.visible = ds !== null && q.u > 0.5; if (ds !== null) { q.bayang.position.set(o.x, ds + 0.025, o.z); q.bayang.scale.setScalar(Math.max(0.45, 1 - (o.y - ds) * 0.07)); }
    }
  }
  // Sapaan muncul sebentar di atas kepala pemain nomor itu.
  sapa(no, teks) {
    this.lepasSapa(no); const m = papanNama(teks, '#ffffff', '#14284b'); m.renderOrder = 6; this.s.add(m); this.gelembung.set(no, { m, umur: 0 });
  }
  gambarSapa(dt, pos) {
    const aku = this.nomorku?.() ?? 0;
    for (const [no, b] of this.gelembung) {
      b.umur += dt; const o = no === aku ? pos : this.g.lain.get(no); if (b.umur > 3 || !o) { this.lepasSapa(no); continue; }
      const j = Math.hypot(this.kamera.position.x - o.x, this.kamera.position.y - o.y, this.kamera.position.z - o.z), s = Math.min(4, Math.max(1, j / 7)), u = Math.min(1, b.umur * 7);
      b.m.position.set(o.x, o.y + (no === aku ? 1.75 : 1.85 + Math.min(3, Math.max(0.75, j / 9)) * 0.42) + s * 0.2, o.z); b.m.quaternion.copy(this.kamera.quaternion); b.m.scale.setScalar(s * (u + Math.sin(u * Math.PI) * 0.18));
    }
  }
  lepasSapa(no) { const b = this.gelembung.get(no); if (!b) return; this.gelembung.delete(no); this.s.remove(b.m); b.m.geometry.dispose(); b.m.material.map.dispose(); b.m.material.dispose(); }
  lepasLain(id) {
    const q = this.lain.get(id); if (!q) return; this.lain.delete(id); this.s.remove(q.T, q.papan, q.bayang);
    q.T.traverse((o) => o.geometry?.dispose()); q.papan.geometry.dispose(); q.papan.material.map.dispose(); q.papan.material.dispose();
  }

  // ---- percikan ----
  buatPercikan() {
    this.perc = []; const n = 160;
    this.percMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), n);
    this.percMesh.frustumCulled = false; this.percMesh.count = 0; this.percMesh.setColorAt(0, new THREE.Color('#fff')); this.s.add(this.percMesh);
  }
  percik(x, y, z, warna, n = 8, kuat = 3) {
    for (let i = 0; i < n && this.perc.length < 160; i++) {
      const w = Array.isArray(warna) ? warna[i % warna.length] : warna;
      this.perc.push({ x, y, z, vx: (Math.random() - 0.5) * kuat * 2, vy: Math.random() * kuat + kuat * 0.5, vz: (Math.random() - 0.5) * kuat * 2, u: 0.5 + Math.random() * 0.4, s: 0.08 + Math.random() * 0.1, w: new THREE.Color(w) });
    }
  }
  gerakPercikan(dt) {
    const o = this.o || (this.o = new THREE.Object3D());
    this.perc = this.perc.filter((p) => (p.u -= dt) > 0);
    this.perc.forEach((p, i) => {
      p.vy -= 12 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      o.position.set(p.x, p.y, p.z); o.rotation.set(p.u * 6, p.u * 5, 0); o.scale.setScalar(p.s * Math.min(1, p.u * 3)); o.updateMatrix();
      this.percMesh.setMatrixAt(i, o.matrix); this.percMesh.setColorAt(i, p.w);
    });
    this.percMesh.count = this.perc.length; this.percMesh.instanceMatrix.needsUpdate = true; if (this.percMesh.instanceColor) this.percMesh.instanceColor.needsUpdate = true;
  }

  // ---- penanda untuk mode bikin ----
  buatPenanda() {
    this.tanda = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: '#ffffff' }));
    this.isiTanda = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#ffd02e', transparent: true, opacity: 0.35, depthWrite: false }));
    this.tanda.add(this.isiTanda); this.tanda.visible = false; this.s.add(this.tanda);
  }
  tandai(a, b, warna = '#ffd02e') { // a, b: sudut sel [x,y,z]; null = sembunyikan
    this.tanda.visible = !!a; if (!a) return;
    const q = b || a;
    this.tanda.position.set((a[0] + q[0] + 1) / 2, (a[1] + q[1] + 1) / 2, (a[2] + q[2] + 1) / 2);
    this.tanda.scale.set(Math.abs(a[0] - q[0]) + 1.04, Math.abs(a[1] - q[1]) + 1.04, Math.abs(a[2] - q[2]) + 1.04);
    this.isiTanda.material.color.set(warna);
  }

  // ---- kamera ----
  // Berputar mengelilingi titik (x,y,z). halang=true: mendekat kalau ada tembok di antaranya.
  arahkan(x, y, z, yaw, pitch, jarak, halang) {
    const c = Math.cos(pitch), d = [Math.sin(yaw) * c, Math.sin(pitch), Math.cos(yaw) * c];
    if (halang) { const h = sinar(this.dunia, [x, y, z], d, jarak, (t) => !t.tembus && t.id !== 8 && t.id < 20); if (h) jarak = Math.max(0.6, h.jarak - 0.3); }
    this.kamera.position.set(x + d[0] * jarak, Math.max(0.2, y + d[1] * jarak), z + d[2] * jarak);
    this.kamera.lookAt(x, y, z);
    return jarak;
  }
  // Sinar dari titik layar (piksel CSS)
  dariLayar(px, py) {
    const k = this.kanvas.getBoundingClientRect(), v = new THREE.Vector3((px - k.left) / k.width * 2 - 1, -(py - k.top) / k.height * 2 + 1, 0.5);
    this.kamera.updateMatrixWorld(); v.unproject(this.kamera);
    const o = this.kamera.position, d = v.sub(o).normalize();
    return { o: [o.x, o.y, o.z], d: [d.x, d.y, d.z] };
  }
  ukuran() {
    const w = window.innerWidth, h = window.innerHeight; if (!w || !h) return;
    this.r.setPixelRatio(this.skala); this.r.setSize(w, h, false);
    this.kamera.aspect = w / h; this.kamera.fov = w < h ? 68 : 56; this.kamera.updateProjectionMatrix();
  }
  gambar(t, dt) {
    this.kubah.position.copy(this.kamera.position); this.awan.rotation.y = t * 0.004;
    const n = 0.92 + Math.sin(t * 2.4) * 0.08; this.mat.nyala.color.setRGB(n, n, n);
    this.gerakPercikan(dt);
    this.r.render(this.s, this.kamera);
    // HP lambat: turunkan ketajaman pelan-pelan sampai lancar lagi
    this.dtRata += (Math.min(100, dt * 1000) - this.dtRata) * 0.05;
    this.lambat = this.dtRata > 26 ? this.lambat + dt : 0;
    if (this.lambat > 1.5 && this.skala > 0.75) { this.skala = Math.max(0.75, this.skala * 0.8); this.lambat = 0; this.ukuran(); }
  }
  // Foto kecil untuk kartu map
  foto(w = 320, h = 200) {
    this.r.render(this.s, this.kamera);
    const c = document.createElement('canvas'), s = this.kanvas; c.width = w; c.height = h;
    const k = Math.min(s.width / w, s.height / h), sw = w * k, sh = h * k;
    c.getContext('2d').drawImage(s, (s.width - sw) / 2, (s.height - sh) / 2, sw, sh, 0, 0, w, h);
    return c.toDataURL('image/jpeg', 0.72);
  }
  // Karakter saja, berdiri di tempat (layar karakter)
  pose(t, x, y, z, arah) {
    const T = this.tokoh, b = T.userData; T.visible = true; T.scale.setScalar(1); T.position.set(x, y, z); T.rotation.y = arah;
    const s = Math.sin(t * 2.4); b.tanganKi.rotation.set(0, 0, 0.14 + s * 0.04); b.tanganKa.rotation.set(0, 0, -0.14 - s * 0.04); b.kakiKi.rotation.x = b.kakiKa.rotation.x = 0; b.kepala.position.y = 0.93 + s * 0.012; if (b.bersenjata) b.tanganKa.rotation.x = -0.35; this.temani(b, t);
    this.bayangan.visible = true; this.bayangan.scale.setScalar(1); this.bayangan.position.set(x, y + 0.02, z);
  }
  // Geser gambar supaya tokoh tidak tertutup panel (piksel CSS)
  geserLayar(x, y) { if (x || y) this.kamera.setViewOffset(innerWidth, innerHeight, x, y, innerWidth, innerHeight); else this.kamera.clearViewOffset(); }
  // Foto beberapa tokoh sekaligus untuk tombol pilihan
  fotoTokoh(daftar, sudut, px = 120) {
    const s = new THREE.Scene(), k = new THREE.PerspectiveCamera(24, 1, 0.1, 50); s.add(new THREE.HemisphereLight('#ffffff', '#b8b0a8', 2.1)); const l = new THREE.DirectionalLight('#fff6e4', 2.2); l.position.set(0.7, 1, 1); s.add(l);
    this.r.setPixelRatio(1); this.r.setSize(px, px, false); const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d');
    const hasil = daftar.map((d) => {
      const T = buatTokoh(d, this.mat.padat); T.rotation.y = sudut.belakang ? Math.PI + 0.5 : sudut.putar ?? 0.35; s.add(T); const x = sudut.x || 0; if (T.userData.bersenjata) T.userData.tanganKa.rotation.x = -0.35;
      k.position.set(x, sudut.y + 0.15, sudut.jarak); k.lookAt(x, sudut.y, 0); this.r.render(s, k); g.clearRect(0, 0, px, px); g.drawImage(this.kanvas, 0, 0);
      s.remove(T); T.traverse((o) => o.geometry?.dispose()); return c.toDataURL('image/png');
    });
    this.ukuran(); return hasil;
  }
  // Gambar kosakata, dibuat saat pertama kali dibutuhkan lalu disimpan.
  fotoKata(kata, px = 200) {
    const c0 = this.kata || (this.kata = new Map()); if (c0.has(kata)) return c0.get(kata);
    const s = new THREE.Scene(), k = new THREE.PerspectiveCamera(24, 1, 0.1, 100), l = new THREE.DirectionalLight('#fff6e4', 2.2); l.position.set(0.5, 1, 0.9); s.add(new THREE.HemisphereLight('#ffffff', '#b8b0a8', 2.1), l);
    const { grup, bingkai, arah = [0.42, 0.32, 0.85] } = gambarKata(kata, this.mat.padat); s.add(grup); let m = new THREE.Vector3(), jari;
    if (bingkai) { m.set(bingkai[0], bingkai[1], bingkai[2]); jari = bingkai[3]; } else {
      const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], q = new THREE.Vector3(); grup.updateMatrixWorld(true);
      grup.traverse((o) => { const p = o.geometry?.attributes.position; if (p) for (let i = 0; i < p.count; i++) q.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).toArray().forEach((v, n) => { lo[n] = Math.min(lo[n], v); hi[n] = Math.max(hi[n], v); }); });
      m.set(...lo.map((v, i) => (v + hi[i]) / 2)); jari = Math.hypot(...lo.map((v, i) => hi[i] - v)) / 2;
    }
    k.position.set(...letakKamera([m.x, m.y, m.z, jari], arah)); k.lookAt(m);
    this.r.setPixelRatio(1); this.r.setSize(px, px, false); this.r.render(s, k);
    const c = document.createElement('canvas'); c.width = c.height = px; c.getContext('2d').drawImage(this.kanvas, 0, 0); const u = c.toDataURL('image/png');
    grup.traverse((o) => o.geometry?.dispose()); this.ukuran(); c0.set(kata, u); return u;
  }
  // Gambar kecil tiap benda untuk tombol
  ikonBenda(daftar, px = 112) {
    const s = new THREE.Scene(), k = new THREE.PerspectiveCamera(28, 1, 0.1, 100), hasil = {};
    const h = new THREE.HemisphereLight('#ffffff', '#b8b0a8', 2.1), l = new THREE.DirectionalLight('#fff6e4', 2.2); l.position.set(0.7, 1, 0.5); s.add(h, l);
    this.r.setPixelRatio(1); this.r.setSize(px, px, false);
    const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d');
    for (const { kunci, sel } of daftar) {
      const grup = new THREE.Group(), sementara = { pos: [], nor: [], uv: [], kol: [], idx: [] }, out = { padat: sementara, nyala: { pos: [], nor: [], uv: [], kol: [], idx: [] }, bening: { pos: [], nor: [], uv: [], kol: [], idx: [] } };
      const isi = new Map(sel.map(([x, y, z, v]) => [`${x},${y},${z}`, v])), d = { get: (x, y, z) => isi.get(`${x},${y},${z}`) || 0 };
      const gelap = (x, y, z) => { const v = d.get(x, y, z); return v !== 0 && TIPE[v & 127].gelap; };
      for (const [x, y, z, v] of sel) {
        if (!v) continue; const t = TIPE[v & 127], w = rgb(warnaBenda(t.id, warnaSel(v)));
        if (t.kubus) this.kubus(out[t.grup], d, gelap, t, v, x, y, z, w); else for (const q in MODEL[t.id].grup) this.tempelModel(out[q], MODEL[t.id].grup[q], x, y, z, rotSel(v), w);
      }
      for (const q in out) {
        if (!out[q].idx.length) continue; const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(out[q].pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(out[q].nor, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(out[q].uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(out[q].kol, 3)); geo.setIndex(out[q].idx);
        grup.add(new THREE.Mesh(geo, this.mat[q]));
      }
      s.add(grup);
      const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
      for (const q in out) out[q].pos.forEach((v, i) => { lo[i % 3] = Math.min(lo[i % 3], v); hi[i % 3] = Math.max(hi[i % 3], v); });
      const m = lo.map((v, i) => (v + hi[i]) / 2), jari = Math.hypot(...lo.map((v, i) => hi[i] - v)) / 2, j = jari / Math.sin(14 * Math.PI / 180) * 0.98;
      k.position.set(m[0] + j * 0.5, m[1] + j * 0.5, m[2] + j * 0.71); k.lookAt(m[0], m[1], m[2]);
      this.r.render(s, k); g.clearRect(0, 0, px, px); g.drawImage(this.kanvas, 0, 0); hasil[kunci] = c.toDataURL('image/png');
      s.remove(grup); grup.children.forEach((q) => q.geometry.dispose());
    }
    this.ukuran();
    return hasil;
  }
}
