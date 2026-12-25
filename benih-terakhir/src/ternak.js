// Gerak ternak di kandang. Hanya untuk tampilan dan jarak elus, tidak disimpan.
import { KANDANG, lega } from './ruang.js';
const LUAS = { x0: KANDANG.x0 + 1.4, x1: KANDANG.x1 - 0.7, z0: KANDANG.z0 + 1.5, z1: KANDANG.z1 - 1.1 };
const acakTitik = () => ({ x: LUAS.x0 + Math.random() * (LUAS.x1 - LUAS.x0), z: LUAS.z0 + Math.random() * (LUAS.z1 - LUAS.z0) });
const bebas = (x, z) => x >= LUAS.x0 && x <= LUAS.x1 && z >= LUAS.z0 && z <= LUAS.z1 && lega(x, z);
export function taruh(hewan) { return hewan.map((_, i) => { let t = acakTitik(); for (let n = 0; n < 40 && !bebas(t.x, t.z); n++) t = acakTitik(); return { i, ...t, arah: Math.random() * 6, laju: 0, diam: Math.random() * 3, ke: null }; }); }
export function langkah(o, hewan, dt) {
  if (o.diam > 0) { o.diam -= dt; o.laju = 0; return; }
  if (!o.ke) o.ke = acakTitik(); const dx = o.ke.x - o.x, dz = o.ke.z - o.z, j = Math.hypot(dx, dz), v = (hewan.jenis === 'ayam' ? 0.9 : 0.6) * dt;
  if (j < 0.1) { o.ke = null; o.diam = 1.5 + Math.random() * 5; o.laju = 0; return; }
  const x = o.x + dx / j * v, z = o.z + dz / j * v; if (!bebas(x, z)) { o.ke = null; o.diam = 0.3; return; }
  o.x = x; o.z = z; o.arah = Math.atan2(dx, dz); o.laju = 1;
}
