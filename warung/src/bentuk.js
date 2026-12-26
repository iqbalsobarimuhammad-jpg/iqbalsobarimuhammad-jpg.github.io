// Perakit bentuk 3D dari balok, tabung, dan bola. Semua benda dibuat lewat kode, tanpa file gambar dari luar.
import * as THREE from '../lib/three.min.js';
const cacheWarna = new Map();
export function rgb(hex) { let c = cacheWarna.get(hex); if (!c) { const w = new THREE.Color(hex); c = [w.r, w.g, w.b]; cacheWarna.set(hex, c); } return c; }
export const gelapkan = (hex, k) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();
export class Cetakan {
  constructor() { this.b = { pos: [], nor: [], kol: [], idx: [] }; }
  tambah(geo, warna, x = 0, y = 0, z = 0, o = {}) {
    geo.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0)), new THREE.Vector3(1, 1, 1)));
    const b = this.b, p = geo.attributes.position, n = geo.attributes.normal, mulai = b.pos.length / 3, c = rgb(warna);
    for (let i = 0; i < p.count; i++) { b.pos.push(p.getX(i), p.getY(i), p.getZ(i)); b.nor.push(n.getX(i), n.getY(i), n.getZ(i)); b.kol.push(...c); }
    for (let i = 0; i < (geo.index ? geo.index.count : p.count); i++) b.idx.push(mulai + (geo.index ? geo.index.getX(i) : i));
    geo.dispose(); return this;
  }
  jadi() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.b.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.b.nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.b.kol, 3)); g.setIndex(this.b.idx); return g;
  }
}
export const kotak = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export function bulat(w, h, d, r, ry = r) { // kotak bersudut tumpul, gaya mainan (ry: tumpul tegak)
  const g = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal, S = [w / 2, h / 2, d / 2], v = [0, 0, 0], a = [0, 0, 0];
  for (let i = 0; i < p.count; i++) {
    for (let k = 0; k < 3; k++) { const c = p.getComponent(i, k), s = Math.sign(c); a[k] = s * (S[k] - (k === 1 ? ry : r)); v[k] = Math.abs(c) > 0.4 ? s : 0; }
    const L = Math.hypot(...v) || 1; p.setXYZ(i, a[0] + v[0] / L * r, a[1] + v[1] / L * ry, a[2] + v[2] / L * r); n.setXYZ(i, v[0] / L, v[1] / L, v[2] / L);
  }
  return g;
}
export const tabung = (r1, r2, h, s = 14) => new THREE.CylinderGeometry(r1, r2, h, s);
export const bola = (r, w = 12, h = 8) => new THREE.SphereGeometry(r, w, h);
export const gumpal = (r) => new THREE.IcosahedronGeometry(r, 1);
