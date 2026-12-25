// Pembuka: Bumi yang mati, kapal terakhir, tidur beku, lalu terbangun sendirian. Lima adegan 3D dengan teks.
import * as T from '../lib/three.min.js';
import { Rakit, kotak, tabung, bola, batu, kerucut, cincin, pengacak, buatAstronot, geoSemak, geoPohon, geoPerintis } from './model.js';
import { bunyi, mainkanLagu, posisiLagu } from './suara.js';

const PI = Math.PI; export const lerp = (a, b, t) => a + (b - a) * t, halus = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const tenang = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const kanvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
const titik = () => kanvas(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.3, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
export const cahayaBulat = (warna, u, kuat = 1) => new T.Mesh(new T.PlaneGeometry(u, u), new T.MeshBasicMaterial({ map: titik(), color: warna, transparent: true, opacity: kuat, depthWrite: false, blending: T.AdditiveBlending, fog: false }));
export const langit = (warna) => { const m = new T.Mesh(new T.SphereGeometry(260, 24, 16), new T.MeshBasicMaterial({ side: T.BackSide, depthWrite: false, fog: false, map: kanvas(8, 256, (g, w, h) => { const d = g.createLinearGradient(0, 0, 0, h); warna.forEach(([p, c]) => d.addColorStop(p, c)); g.fillStyle = d; g.fillRect(0, 0, w, h); }) })); m.renderOrder = -10; return m; };
export function serbuk(n, ruang, u, warna, a) { const p = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) p[i * 3 + j] = lerp(ruang[j][0], ruang[j][1], a()); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); const m = new T.Points(g, new T.PointsMaterial({ size: u, map: titik(), color: warna, transparent: true, depthWrite: false, fog: false })); m.frustumCulled = false; return m; }

// Kapal dari luar, hidung menghadap +y. Kubah kebun ada di sisi +z.
export function buatKapal(mat) {
  const r = new Rakit(), n = new Rakit(), h = new Rakit(), g = new T.Group(), a = pengacak(8), krem = '#f4efe6', teal = '#2f8f8a', oranye = '#ee8840', gelap = '#4b566b';
  r.t(tabung(1.5, 1.7, 7, 26), krem, 0, 0, 0).t(bola(1.5, 26), krem, 0, 3.5, 0, { s: [1, 1.5, 1] }).t(tabung(1.56, 1.6, 0.35, 26), teal, 0, 2.7, 0).t(tabung(1.68, 1.74, 0.5, 26), oranye, 0, -2.4, 0).t(tabung(1.7, 1.3, 0.8, 26), gelap, 0, -3.8, 0);
  for (let i = 0; i < 3; i++) { const s = i * 2.094 + 0.5; r.t(tabung(0.38, 0.62, 0.9, 16), gelap, Math.cos(s) * 0.8, -4.5, Math.sin(s) * 0.8); }
  r.t(cincin(1.22, 0.13, 32), oranye, 0, 0.3, 1.3); for (let i = 0; i < 3; i++) r.t(cincin(1.2, 0.045, 20, PI), krem, 0, 0.3, 1.3, { r: [0, PI / 2 * 0, i * PI / 3], s: [1, 1, 1] });
  for (let i = 0; i < 16; i++) { const s = a() * 6.3, j = a() * 0.75; h.t(batu(0.2 + a() * 0.16, 1), ['#5fae3c', '#8ad152', '#4a9636'][i % 3], Math.cos(s) * j, 0.3 + Math.sin(s) * j, 1.6 + a() * 0.25, { r: [a() * 3, 0, 0] }); }
  for (const s of [-1, 1]) { r.t(kotak(1.5, 0.14, 0.14, 0.05), gelap, s * 2.2, -1, 0); for (let i = 0; i < 3; i++) r.t(kotak(1.15, 2.4, 0.08, 0.03), '#2b4a86', s * (3 + i * 1.22), -1, 0).t(kotak(1.17, 0.07, 0.1, 0.02), krem, s * (3 + i * 1.22), -1, 0); }
  for (let b = 0; b < 3; b++) for (let i = 0; i < 9; i++) { const s = i / 9 * PI * 2 + b * 0.3; if (Math.sin(s) > 0.55 && b < 2) continue; n.t(bola(0.09, 8), i % 4 ? '#ffd98a' : '#8ff0e0', Math.cos(s) * (1.62 - b * 0.03), -1.2 + b * 1.35, Math.sin(s) * (1.62 - b * 0.03)); }
  g.add(new T.Mesh(r.jadi(), mat.halus), new T.Mesh(n.jadi(), mat.nyala), new T.Mesh(h.jadi(), mat.kaku));
  const kaca = new T.Mesh(new T.SphereGeometry(1.2, 24, 12), new T.MeshLambertMaterial({ color: '#c9f4ff', emissive: '#2a6a50', transparent: true, opacity: 0.26, depthWrite: false })); kaca.position.set(0, 0.3, 1.3); kaca.scale.z = 0.85; g.add(kaca);
  const api = new T.Group(), ma = (w, o) => new T.MeshBasicMaterial({ color: w, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false, fog: false });
  for (let i = 0; i < 3; i++) { const s = i * 2.094 + 0.5; for (const [u, p, w, o] of [[0.55, 5, '#ff7a2a', 0.55], [0.32, 3.2, '#ffe9b0', 0.95]]) { const m = new T.Mesh(kerucut(u, p, 14).rotateX(PI).translate(0, -p / 2, 0), ma(w, o)); m.position.set(Math.cos(s) * 0.8, 0, Math.sin(s) * 0.8); api.add(m); } }
  api.position.y = -4.9; const sorot = cahayaBulat('#ff9a4a', 13, 0.85); sorot.position.y = -5.6; g.add(api, sorot); return { g, api, sorot };
}

// ---- 1 & 2: Bumi ----
function dunia(mat, rupa) {
  const s = new T.Scene(), a = pengacak(77), r = new Rakit(), k = new Rakit(), n = new Rakit(); s.fog = new T.Fog('#b0633c', 18, 165);
  s.add(langit([[0, '#2a1a2a'], [0.3, '#5e2f33'], [0.44, '#b8623a'], [0.5, '#e79a55'], [0.56, '#b0633c'], [1, '#6b3a28']]), new T.HemisphereLight('#ffc79a', '#4a2a20', 1.25)); const l = new T.DirectionalLight('#ffb274', 1.9); l.position.set(-14, 9, -20); s.add(l);
  const matahari = cahayaBulat('#ffc27a', 60, 0.75); matahari.position.set(-34, 20, -120); s.add(matahari);
  const t = new T.PlaneGeometry(260, 200, 90, 70).rotateX(-PI / 2), p = t.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), j = Math.min(1, Math.hypot(x, z - 4) / 26); p.setY(i, (Math.sin(x * 0.13 + z * 0.05) * 0.7 + Math.sin(z * 0.19 - x * 0.07) * 0.6) * j + (a() - 0.5) * 0.12); } t.computeVertexNormals();
  s.add(new T.Mesh(t, new T.MeshLambertMaterial({ color: '#8d5337', flatShading: true })));
  for (let i = 0; i < 74; i++) { // kota yang runtuh
    const x = (a() - 0.5) * 120, z = -26 - a() * 62, w = 2.2 + a() * 3.4, h = 3 + a() * a() * 24 * (1 - Math.abs(x) / 95), m = (a() - 0.5) * (a() < 0.3 ? 0.35 : 0.05), c = ['#5b4440', '#6b4f47', '#4d3c3e', '#765848'][i % 4];
    r.t(new T.BoxGeometry(w, h, w), c, x, h / 2 - 0.6, z, { r: [0, a() * 0.6, m], gelap: -0.25 }); r.t(new T.BoxGeometry(w * 0.55, h * 0.24, w * 0.6), c, x - w * 0.2, h * 1.06 - 0.6, z, { r: [0, a() * 0.6, m + (a() - 0.5) * 0.5] });
    for (let j = 0; j < 5; j++) r.t(new T.BoxGeometry(w * 0.13, 0.55, 0.1), '#2a1f24', x + (a() - 0.5) * w * 0.8, a() * h * 0.8, z + w * 0.56); if (a() < 0.5) r.t(batu(0.7 + a() * 1.3), c, x + (a() - 0.5) * 7, 0.2, z + 3 + a() * 3, { r: [a() * 3, a() * 3, 0] });
  }
  for (let b = 0; b < 7; b++) { const z = 3.4 - b * 1.6; r.t(kotak(17, 0.3, 0.7, 0.14), '#7a452e', 0, 0, z, { gelap: 0.3 }); for (let i = 0; i < 15; i++) { if (a() < 0.3 || (b < 2 && Math.abs(i - 7.5) < 3)) continue; const x = -8 + i * 1.15 + a() * 0.3, h = 0.3 + a() * 0.75; k.t(tabung(0.02, 0.04, h, 5), '#5d4630', x, h / 2 + 0.1, z, { r: [(a() - 0.5) * 0.9, 0, (a() - 0.5) * 0.9] }); for (let j = 0; j < 3; j++) k.t(batu(0.16), ['#8a6a42', '#6f5236'][j % 2], x + (a() - 0.5) * 0.3, 0.2 + a() * h * 0.7, z + (a() - 0.5) * 0.3, { s: [1.3, 0.16, 0.5], r: [a() * 2, a() * 3, a() * 2] }); } } // ladang kering
  const cabang = (x, y, z, p, u, sx, sz, d) => { k.t(tabung(u * 0.6, u, p, 6), '#3d2b28', x + Math.sin(-sz) * p / 2, y + Math.cos(sz) * Math.cos(sx) * p / 2, z + Math.sin(sx) * p / 2, { r: [sx, 0, sz] }); if (d) for (let i = 0; i < 3; i++) cabang(x + Math.sin(-sz) * p * 0.92, y + Math.cos(sz) * Math.cos(sx) * p * 0.92, z + Math.sin(sx) * p * 0.92, p * 0.62, u * 0.58, sx + (a() - 0.5) * 1.3, sz + (i - 1) * 0.65 + (a() - 0.5) * 0.3, d - 1); };
  cabang(-6.6, 0, -4.5, 2.7, 0.3, 0, -0.1, 3); cabang(9.5, 0, -11, 2.3, 0.26, 0, 0.12, 3);
  r.t(kotak(3.2, 0.75, 1.5, 0.2), '#7c4a3a', 6.7, 0.35, -2.2, { r: [0.1, 0.7, 0.22] }).t(kotak(1.7, 0.7, 1.3, 0.2), '#4a3a3c', 6.6, 0.9, -2.2, { r: [0.1, 0.7, 0.22] }); for (let i = 0; i < 3; i++) r.t(tabung(0.34, 0.34, 0.22, 12), '#2b2326', 5.7 + i * 0.95, 0.2, -1.4 - i * 0.7, { r: [PI / 2, 0, 0.7] }); // mobil tertimbun
  s.add(new T.Mesh(r.jadi(), mat.kaku), new T.Mesh(k.jadi(), mat.kaku));
  const debu = serbuk(420, [[-26, 26], [0, 14], [-30, 12]], 0.16, '#ffd2a0', a); s.add(debu);
  // astronot memungut tunas terakhir
  const o = buatAstronot(rupa, mat, 'sedih'); o.g.position.set(0, 0.12, 1.9); o.g.rotation.y = 0.35; o.tangan[0].rotation.set(-1.15, 0, 0.35); o.tangan[1].rotation.set(-1.15, 0, -0.35); o.kepala.rotation.x = 0.28; s.add(o.g);
  const pot = new Rakit().t(tabung(0.15, 0.11, 0.17, 14), '#b9824c', 0, 0, 0).t(tabung(0.13, 0.13, 0.02, 14), '#3f2a20', 0, 0.085, 0).t(tabung(0.015, 0.02, 0.16, 6), '#6fcf4a', 0, 0.16, 0); for (const q of [-1, 1]) pot.t(batu(0.1, 1), '#9be85e', q * 0.085, 0.27, 0, { s: [1.2, 0.4, 0.7], r: [0, 0, q * 0.5] });
  const mp = new T.Mesh(pot.jadi(), mat.halus); mp.position.set(0, 0.62, 0.42); o.g.add(mp); const sinar = cahayaBulat('#a8ff70', 1.1, 0.4); sinar.position.set(0, 0.82, 0.44); o.g.add(sinar); const lt = new T.PointLight('#d6ff9a', 0.55, 3, 1.6); lt.position.set(0, 0.95, 0.75); o.g.add(lt);
  // kapal dan asapnya
  const kapal = buatKapal(mat); kapal.g.position.set(17, 4, -58); kapal.g.scale.setScalar(1.9); s.add(kapal.g); const asap = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshLambertMaterial({ color: '#d9a27c', emissive: '#5a2a16' }), 150); asap.frustumCulled = false; s.add(asap);
  const da = Array.from({ length: 150 }, () => ({ s: a() * 6.3, v: 0.5 + a(), u: 1 + a() * 1.5, m: a() * 2.6 })), M = new T.Matrix4();
  return { s, tiap(w, dt) { const q = debu.geometry.attributes.position; for (let i = 0; i < q.count; i++) { let x = q.getX(i) + dt * (1.6 + (i % 5) * 0.35); if (x > 26) x -= 52; q.setXYZ(i, x, q.getY(i) + Math.sin(w * 1.3 + i) * dt * 0.25, q.getZ(i)); } q.needsUpdate = true; sinar.material.opacity = 0.3 + Math.sin(w * 2.4) * 0.08; }, sinar, matahari, o,
    luncur(t, w) { const y = 6 + (t > 0 ? 0.55 * t * t + 0.045 * t * t * t : 0); kapal.g.position.y = y; const f = t < -0.6 ? 0 : (0.82 + Math.sin(w * 41) * 0.1 + Math.sin(w * 67) * 0.08) * Math.min(1, t + 0.6); kapal.api.scale.set(1.2, Math.max(0.01, f * 1.7), 1.2); kapal.sorot.material.opacity = Math.max(0, f); kapal.sorot.scale.setScalar(0.8 + f * 0.7);
      da.forEach((p, i) => { const e = Math.max(0, t + 0.6 - p.m), j = 2 + Math.sqrt(e) * 9 * p.v, u = e <= 0 ? 0 : p.u * Math.min(1, e) * Math.min(2.3, 1 + e * 0.35); M.makeScale(u, u * 0.8, u).setPosition(17 + Math.cos(p.s) * j, 0.4 + u * 0.5, -58 + Math.sin(p.s) * j * 0.8); asap.setMatrixAt(i, M); }); asap.instanceMatrix.needsUpdate = true; }, kapal };
}

// ---- 3: antariksa ----
function angkasa(mat) {
  const s = new T.Scene(), a = pengacak(5); s.add(langit([[0, '#070512'], [0.5, '#120b26'], [1, '#070512']]), new T.HemisphereLight('#8f9ad8', '#2a1a30', 0.75)); const l = new T.DirectionalLight('#ffe2c0', 2.9); l.position.set(-20, 9, 16); s.add(l);
  s.add(serbuk(700, [[-150, 150], [-90, 90], [-190, -110]], 1.1, '#ffffff', a));
  const kulit = kanvas(1024, 512, (g, W, H) => { g.fillStyle = '#4a4038'; g.fillRect(0, 0, W, H); // laut yang surut, daratan gosong, retakan menyala
    for (let i = 0; i < 34; i++) { let x = a() * W, y = 50 + a() * (H - 100); const n = 60 + a() * 190; for (let j = 0; j < n; j++) { x += (a() - 0.5) * 26; y += (a() - 0.5) * 17; g.fillStyle = ['#8c5634', '#7d4c30', '#9a6239', '#6f4229'][Math.floor(a() * 4)]; g.globalAlpha = 0.8; for (const o of [0, -W, W]) { g.beginPath(); g.ellipse(x + o, y, 3 + a() * 13, 2 + a() * 8, a() * 3, 0, 7); g.fill(); } } }
    for (let i = 0; i < 40; i++) { let x = a() * W, y = 80 + a() * (H - 160), s = a() * 6.3; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 14; j++) { s += (a() - 0.5) * 1.5; x += Math.cos(s) * 7; y += Math.sin(s) * 5; g.lineTo(x, y); } g.strokeStyle = '#ff6a2c'; g.globalAlpha = 0.3; g.lineWidth = 4; g.stroke(); g.strokeStyle = '#ffc26a'; g.globalAlpha = 0.9; g.lineWidth = 1; g.stroke(); }
    g.fillStyle = '#d8b49a'; for (let i = 0; i < 90; i++) { g.globalAlpha = 0.12; g.beginPath(); g.ellipse(a() * W, a() * H, 40 + a() * 110, 4 + a() * 12, (a() - 0.5) * 0.4, 0, 7); g.fill(); } });
  const bumi = new T.Mesh(new T.SphereGeometry(15, 56, 40), new T.MeshLambertMaterial({ map: kulit, emissive: '#1c0c08' })); bumi.position.set(-13, -5, -34); const kabut = cahayaBulat('#e0764a', 46, 0.6); kabut.position.set(-13, -5, -39); s.add(bumi, kabut);
  const kapal = buatKapal(mat); kapal.g.scale.setScalar(0.62); s.add(kapal.g); return { s, bumi, kapal };
}

// ---- 4 & 5: ruang tidur beku ----
function beku(mat, rupa) {
  const s = new T.Scene(), r = new Rakit(), n = new Rakit(), a = pengacak(12); s.fog = new T.Fog('#0a1626', 5, 25); s.add(langit([[0, '#0a1626'], [1, '#0a1626']]));
  const rata = new T.HemisphereLight('#7fb6e8', '#16233a', 0.95), l = new T.DirectionalLight('#a9dcff', 0.9); l.position.set(2, 6, 5); s.add(rata, l); const merah = new T.PointLight('#ff3b28', 0, 30, 1.1); merah.position.set(0, 3.6, 1); s.add(merah);
  r.t(new T.BoxGeometry(7, 0.2, 34), '#3a475c', 0, -0.1, -10).t(new T.BoxGeometry(2.1, 0.03, 34), '#53637c', 0, 0.02, -10).t(new T.BoxGeometry(0.3, 4.4, 34), '#44526a', -3.4, 2.1, -10).t(new T.BoxGeometry(0.3, 4.4, 34), '#44526a', 3.4, 2.1, -10).t(new T.BoxGeometry(7, 0.3, 34), '#303c50', 0, 4.3, -10);
  for (let i = 0; i < 9; i++) { const z = 3 - i * 3; r.t(kotak(6.8, 0.26, 0.24, 0.06), '#5d6d86', 0, 4.05, z + 1.2); for (const q of [-1, 1]) r.t(kotak(0.26, 4.2, 0.24, 0.06), '#5d6d86', q * 3.2, 2, z + 1.2).t(tabung(0.06, 0.06, 34, 6), '#ee8840', q * 3.12, 3.5, -10, { r: [PI / 2, 0, 0] }); n.t(kotak(1.3, 0.05, 0.16, 0.02), '#bfeaff', 0, 4.1, z); }
  const kaca = new T.MeshLambertMaterial({ color: '#9fe0ff', emissive: '#12445e', transparent: true, opacity: 0.32, depthWrite: false }), tidur = [];
  const tabungBeku = (x, z, arah, isi, buka) => {
    const g = new T.Group(), b = new Rakit(), c = new Rakit(); g.position.set(x, 0, z); g.rotation.y = arah; b.t(tabung(0.86, 0.95, 0.35, 20), '#dfe5ec', 0, 0.17, 0).t(tabung(0.8, 0.86, 0.4, 20), '#dfe5ec', 0, 2.55, 0).t(tabung(0.88, 0.88, 0.09, 20), '#2f8f8a', 0, 2.36, 0).t(kotak(1.15, 2.1, 0.22, 0.08), '#7f8ea4', 0, 1.35, -0.68).t(kotak(0.5, 0.16, 0.1, 0.03), '#2a3850', 0, 0.22, 0.92); c.t(kotak(0.95, 1.8, 0.04, 0.02), '#4fc3f0', 0, 1.35, -0.55);
    const lampu = new T.Mesh(kotak(0.42, 0.08, 0.05, 0.02), new T.MeshBasicMaterial({ color: '#7df0ff' })); lampu.position.set(0, 0.22, 0.975); g.add(new T.Mesh(b.jadi(), mat.halus), new T.Mesh(c.jadi(), mat.nyala), lampu);
    const o = buatAstronot(isi, mat, 'tidur'); o.g.position.set(0, 0.36, -0.08); o.kepala.rotation.x = 0.14; g.add(o.g); const p = new T.Mesh(new T.CylinderGeometry(0.76, 0.76, 2.04, 24, 1, true, -PI / 2 - 0.1, PI + 0.2), kaca.clone()); p.position.y = 1.35; g.add(p); s.add(g); return { g, o, p, lampu };
  };
  for (let i = 0; i < 6; i++) for (const q of [-1, 1]) tidur.push(tabungBeku(q * 2.2, 0.4 - i * 3, -q * 1.05, (i + (q > 0 ? 1 : 0)) % 2)); const kamu = tabungBeku(0, -18.6, 0, rupa), bangun = buatAstronot(rupa, mat, 'sedih'); bangun.g.position.copy(kamu.o.g.position); bangun.g.visible = false; kamu.g.add(bangun.g);
  s.add(new T.Mesh(r.jadi(), mat.halus), new T.Mesh(n.jadi(), mat.nyala)); const dingin = serbuk(160, [[-2.4, 2.4], [0, 3], [-20, 4]], 0.09, '#d5f3ff', a), uap = Array.from({ length: 12 }, (_, i) => { const m = cahayaBulat('#cfeeff', 1.5, 0); m.position.set((a() - 0.5) * 1.6, 0.3 + a() * 1.8, -17.5 + a() * 0.5); m.userData.f = i / 12; s.add(m); return m; }); s.add(dingin);
  return { s, rata, merah, tidur, kamu, bangun, uap };
}

const ADEGAN = [
  { lama: 9.5, teks: [[0.8, 4.4, 'Bumi tidak mati dalam semalam.'], [4.9, 9.1, 'Hujan berhenti turun. Ladang jadi debu. Lalu kota-kota jadi sunyi.']] },
  { lama: 6, teks: [[0.6, 5.6, 'Yang masih hidup hanya sekantong benih.']] },
  { lama: 8, teks: [[0.5, 4, 'Kapal terakhir berangkat membawa benih itu,'], [4.3, 7.6, 'bersama sedikit orang yang tersisa.']] },
  { lama: 8.5, teks: [[0.7, 4.2, 'Tujuannya planet baru, puluhan tahun jauhnya.'], [4.7, 8.1, 'Tidak ada yang bisa pulang.']] },
  { lama: 10.5, teks: [[0.6, 4.6, 'Semua penumpang ditidurkan beku sampai tiba.'], [6.3, 10, 'Lalu sebuah batu menghantam kapal.']] },
  { lama: 8, teks: [[0.7, 3.4, 'Satu tabung terbuka terlalu cepat.'], [4.3, 7.4, 'Tabungmu.']] },
];
const AWAL = ADEGAN.map((_, i) => ADEGAN.slice(0, i).reduce((a, b) => a + b.lama, 0)); // harus sama dengan pembuka() di alat/lagu.py

// Film pendek: urutan adegan dengan teks. Turunannya mengisi lukis() yang mengatur kamera dan mengembalikan { s, guncang }.
export class Film {
  constructor(pandang, layar, adegan) { Object.assign(this, { pandang, layar, adegan, i: -1, t: 0, w: 0, habis: false, selesai: null, isi: [] }); this.kam = new T.PerspectiveCamera(38, 1, 0.1, 500); }
  putar() { return new Promise((r) => { this.selesai = r; }); }
  selaras() {}
  maju() { this.i++; this.t = 0; if (this.i < this.adegan.length) this.selaras(); this.bunyi = new Set(); if (this.i >= this.adegan.length) this.tamat(); }
  tamat() { if (this.habis) return; this.habis = true; this.layar.teks.textContent = ''; this.layar.tirai.style.opacity = 1; const biasa = new Set(Object.values(this.pandang.mat)), bersama = new Set([geoSemak(1), geoPohon(), geoPerintis()]); for (const d of this.isi) d.s.traverse((o) => { if (!bersama.has(o.geometry)) o.geometry?.dispose(); if (o.material && !biasa.has(o.material)) { o.material.map?.dispose(); o.material.dispose(); } }); this.selesai?.(); }
  sekali(n, t) { if (this.t >= t && !this.bunyi.has(n + t)) { this.bunyi.add(n + t); bunyi(n); } }
  gambar(dt) {
    if (this.habis) return; this.t += dt; this.w += dt; if (this.t >= this.adegan[this.i].lama) { this.maju(); if (this.habis) return; } const t = this.t, a = this.adegan[this.i], k = this.kam, { s, guncang } = this.lukis(t, t / a.lama, this.w, k, dt);
    if (guncang && !tenang) { k.position.x += (Math.random() - 0.5) * guncang; k.position.y += (Math.random() - 0.5) * guncang; }
    k.aspect = innerWidth / innerHeight; if (k.aspect < 1.3) k.fov *= 1.3; // gambar dipaskan ke bidang di antara bilah atas (8%) dan bilah teks (19%)
    k.fov = 2 * Math.atan(Math.tan(k.fov * PI / 360) / 0.78) * 180 / PI; k.setViewOffset(innerWidth, innerHeight, 0, innerHeight * 0.055, innerWidth, innerHeight); k.updateProjectionMatrix(); s.traverse((o) => { if (o.material?.blending === T.AdditiveBlending && o.geometry.type === 'PlaneGeometry') { o.quaternion.copy(k.quaternion); if (o.parent !== s) { o.parent.getWorldQuaternion(this._q ||= new T.Quaternion()); o.quaternion.premultiply(this._q.invert()); } } });
    const akhir = a.lama - t, lanjutan = this.i === this.adegan.length - 1; this.layar.tirai.style.opacity = Math.max(1 - t / 0.7, 1 - akhir / (lanjutan ? 0.5 : 0.7), 0); const b = a.teks.find(([x, y]) => t >= x && t < y); if (this.layar.teks.textContent !== (b?.[2] || '')) this.layar.teks.textContent = b?.[2] || ''; this.layar.teks.style.opacity = b ? Math.min(1, (t - b[0]) / 0.5, (b[1] - t) / 0.4) : 0;
    this.pandang.r.render(s, k);
  }
}
export class Pembuka extends Film {
  constructor(pandang, rupa, layar) { super(pandang, layar, ADEGAN); const m = pandang.mat; this.bumi = dunia(m, rupa); this.angkasa = angkasa(m); this.beku = beku(m, rupa); this.isi = [this.bumi, this.angkasa, this.beku]; this.maju(); }
  detik() { return AWAL[this.i] + this.t; }
  // Lagu mengikuti gambar: kalau meleset (HP tersendat), lagunya dilompatkan saat ganti adegan
  selaras() { const p = posisiLagu(); if (this.i < ADEGAN.length && (p === null || Math.abs(p - this.detik()) > 0.25)) mainkanLagu('pembuka', () => (this.habis ? 99 : this.detik()), 0.3); }
  lukis(t, f, w, k, dt) {
    let s, guncang = 0;
    if (this.i < 3) { const d = this.bumi; s = d.s; d.tiap(w, dt); d.o.g.visible = this.i < 2;
      if (this.i === 0) { this.sekali('angin', 0); this.sekali('angin', 4.6); d.luncur(-9, w); k.fov = 40; k.position.set(lerp(-4.5, 1.8, halus(f)), lerp(4.6, 2.3, halus(f)), lerp(15, 10.5, halus(f))); k.lookAt(0.5, lerp(5.4, 3, halus(f)), -20); }
      if (this.i === 1) { this.sekali('angin', 0); d.luncur(-9, w); k.fov = 30; k.position.set(lerp(2.7, 1.8, halus(f)), lerp(1.5, 1.35, f), lerp(5.8, 5, halus(f))); k.lookAt(0.12, 1.02, 1.9); d.o.kepala.rotation.x = 0.28 + Math.sin(w * 0.9) * 0.03; }
      if (this.i === 2) { this.sekali('gemuruh', 0.3); this.sekali('gemuruh', 3.4); d.luncur(t - 0.9, w); k.fov = 44; k.position.set(4, 2.2, 12); k.lookAt(15, Math.max(9, d.kapal.g.position.y * 0.82), -58); guncang = t > 0.4 ? 0.1 * (1 - f * 0.7) : 0; } }
    else if (this.i === 3) { const d = this.angkasa; s = d.s; d.bumi.rotation.y = w * 0.025; const q = d.kapal; q.g.position.set(lerp(-1.5, 7.5, f), lerp(-1.6, 2.6, f), lerp(-8, -15, f)); q.g.rotation.set(-0.25, 0.35 + f * 0.25, -1.05); q.api.scale.set(0.8, 0.42 + Math.sin(w * 38) * 0.06, 0.8); q.sorot.material.opacity = 0.7; k.fov = 40; k.position.set(lerp(-1, 1.5, f), 0.5, 7); k.lookAt(lerp(-2.5, 0.5, f), -0.4, -20); }
    else { const d = this.beku; s = d.s; const hantam = this.i === 4 ? t - 5.7 : 5 + t, alarm = hantam > 0 ? (Math.sin(w * 5.2) * 0.5 + 0.5) : 0; d.rata.intensity = hantam > 0 ? (hantam < 0.5 ? 0.15 + Math.random() * 0.6 : 0.5) : 0.95; d.merah.intensity = alarm * 42; d.merah.position.z = this.i === 4 ? -5 : -14; d.kamu.lampu.material.color.set(hantam > 0 ? (alarm > 0.5 ? '#ff4a36' : '#5a1a16') : '#7df0ff');
      if (this.i === 4) { this.sekali('hantam', 5.7); this.sekali('alarm', 6.5); this.sekali('alarm', 8.4); k.fov = 46; k.position.set(Math.sin(f * 2) * 0.35, 1.75, lerp(5.2, -3.6, halus(f))); k.lookAt(0, 1.45, -20); guncang = hantam > 0 ? 0.32 * Math.exp(-hantam * 1.5) : 0; }
      else { this.sekali('alarm', 0.1); this.sekali('buang', 1.3); this.sekali('sadar', 4.2); const b = halus((t - 1.4) / 1.5); d.kamu.p.position.y = 1.35 + b * 2; d.kamu.p.material.opacity = 0.32 * (1 - b); const m = t > 4.1; d.kamu.o.g.visible = !m; d.bangun.g.visible = m; d.bangun.kepala.rotation.x = lerp(0.14, -0.05, halus((t - 4.1) / 0.8)); d.bangun.kepala.rotation.y = Math.sin(Math.max(0, t - 5) * 1.5) * 0.35; k.fov = 34; k.position.set(lerp(0.5, 0, halus(f)), lerp(1.7, 1.52, halus(f)), lerp(-13.2, -15.2, halus(f))); k.lookAt(0, 1.4, -18.6); for (const u of d.uap) { const e = Math.max(0, (t - 1.3) * 0.42 - u.userData.f * 0.5), o = e > 0 && e < 1 ? Math.sin(e * PI) * 0.13 : 0; u.material.opacity = o; u.scale.setScalar(0.7 + e * 1.7); u.position.y += dt * 0.12 * (e > 0 ? 1 : 0); } } }
    return { s, guncang };
  }
}
