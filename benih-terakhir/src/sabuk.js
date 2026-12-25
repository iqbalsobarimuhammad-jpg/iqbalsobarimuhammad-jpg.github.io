// Gambar untuk terbang di sabuk asteroid. Aturannya ada di terbang.js.
import * as T from '../lib/three.min.js';
import { pengacak, geoLogam } from './model.js';
import { buatKapal, langit, serbuk, cahayaBulat } from './pembuka.js';
import { bunyi } from './suara.js';
import { Terbang, LAMA, PERISAI } from './terbang.js';
export class Sabuk {
  constructor(pandang, layar) {
    this.pandang = pandang; this.layar = layar; this.w = 0; this.goyang = 0; this.main = new Terbang(); this.kam = new T.PerspectiveCamera(52, 1, 0.1, 400); const s = this.s = new T.Scene(), a = pengacak(3); s.fog = new T.Fog('#170f2c', 60, 150);
    s.add(langit([[0, '#070512'], [0.42, '#1b1236'], [0.55, '#4a2a4e'], [0.7, '#150d28'], [1, '#070512']]), new T.HemisphereLight('#a9b4ec', '#3a2438', 1.1)); const l = new T.DirectionalLight('#ffe2c0', 2.8); l.position.set(-12, 14, 10); s.add(l);
    this.bintang = serbuk(420, [[-90, 90], [-50, 50], [-190, 10]], 0.7, '#ffffff', a); s.add(this.bintang); const planet = new T.Mesh(new T.SphereGeometry(9, 32, 22), new T.MeshBasicMaterial({ color: '#7fc4d8', fog: false })), sinar = cahayaBulat('#9fe8ff', 46, 0.55); planet.position.set(24, 9, -170); sinar.position.set(24, 9, -168); s.add(planet, sinar); this.sorot = [sinar];
    this.kapal = buatKapal(pandang.mat); this.kapal.g.scale.setScalar(0.26); s.add(this.kapal.g); this.sorot.push(this.kapal.sorot);
    this.mBatu = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshLambertMaterial({ color: '#9a8078', flatShading: true }), this.main.batu.length); this.mBatu.frustumCulled = false; s.add(this.mBatu);
    this.mRongsok = this.main.rongsok.map(() => { const g = new T.Group(), m = new T.Mesh(geoLogam(), pandang.mat.halus), c = cahayaBulat('#ffd34d', 4.5, 0.7); m.scale.setScalar(2.2); g.add(m, c); this.sorot.push(c); s.add(g); return g; });
    layar.innerHTML = `<div class="kartu"><div class="perisai" role="img" aria-label="Perisai">${'<i></i>'.repeat(PERISAI)}</div><div class="bar"><i></i></div><b></b></div>`; this.titik = [...layar.querySelectorAll('.perisai i')]; this.bar = layar.querySelector('.bar i'); this.teks = layar.querySelector('b');
  }
  putar() { return new Promise((r) => { this.beres = r; }); }
  gambar(dt, arah, diam) {
    const m = this.main; this.w += dt; const w = this.w, apa = diam ? null : m.maju(dt, arah); if (apa === 'kena') { this.goyang = 1; bunyi('hantam'); navigator.vibrate?.(90); } if (apa === 'ambil') bunyi('temuan'); this.goyang = Math.max(0, this.goyang - dt * 2.2);
    const g = this.kapal.g; g.position.set(m.x, m.y, 0); g.rotation.set(-Math.PI / 2 + m.vy * 0.045, 0, 0); g.rotation.z = -m.vx * 0.02; g.rotation.y = m.vx * 0.05; g.visible = !m.kebal || Math.sin(w * 34) > -0.3; this.kapal.api.scale.set(0.9, 0.55 + Math.sin(w * 40) * 0.07, 0.9); this.kapal.sorot.material.opacity = 0.45;
    const M = this.M ||= new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3(); m.batu.forEach((b, i) => { M.compose(P.set(b.x, b.y, b.z), Q.setFromEuler(E.set(w * 0.5 + b.p, b.p, w * 0.35)), S.set(b.r, b.r * 0.85, b.r)); this.mBatu.setMatrixAt(i, M); }); this.mBatu.instanceMatrix.needsUpdate = true; m.rongsok.forEach((b, i) => { this.mRongsok[i].position.set(b.x, b.y, b.z); this.mRongsok[i].children[0].rotation.set(w, w * 1.3, 0); });
    const p = this.bintang.geometry.attributes.position; if (!diam) { for (let i = 0; i < p.count; i++) { let z = p.getZ(i) + dt * m.laju * 0.8; if (z > 10) z -= 200; p.setZ(i, z); } p.needsUpdate = true; }
    const k = this.kam, gy = this.goyang * 0.35; k.position.set(m.x * 0.62 + (Math.random() - 0.5) * gy, m.y * 0.6 + 2 + (Math.random() - 0.5) * gy, 8.2); k.lookAt(m.x * 0.7, m.y * 0.65 + 0.5, -14); k.aspect = innerWidth / innerHeight; k.fov = k.aspect < 1.3 ? 70 : 52; k.updateProjectionMatrix();
    for (const o of this.sorot) { o.quaternion.copy(k.quaternion); if (o.parent !== this.s) { o.parent.getWorldQuaternion(Q); o.quaternion.premultiply(Q.invert()); } }
    this.titik.forEach((e, i) => e.classList.toggle('habis', i >= m.perisai)); this.bar.style.width = m.t / LAMA * 100 + '%'; const teks = m.logam ? `+${m.logam} logam` : ''; if (this.teks.textContent !== teks) this.teks.textContent = teks;
    this.pandang.r.render(this.s, k); if (m.selesai && this.beres) { const f = this.beres; this.beres = null; f({ selamat: m.perisai > 0, logam: m.logam }); }
  }
  buang() { const biasa = new Set(Object.values(this.pandang.mat)), geo = geoLogam(); this.s.traverse((o) => { if (o.geometry && o.geometry !== geo) o.geometry.dispose(); if (o.material && !biasa.has(o.material)) { o.material.map?.dispose(); o.material.dispose(); } }); this.layar.innerHTML = ''; }
}
