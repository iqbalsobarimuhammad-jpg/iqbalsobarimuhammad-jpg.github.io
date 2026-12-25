// Jalankan: node duniaku/uji/uji.mjs
import assert from 'node:assert/strict';
import { Dunia, buatSel as S, sinar, bangunan, UK } from '../src/dunia.js';
import { CONTOH, buatContoh, RUTE_PARKOUR } from '../src/contoh.js';
import { Permainan } from '../src/permainan.js';

const DIAM = { x: 0, z: 0, lompat: false };
const uji = (nama, f) => { f(); console.log('ok  ' + nama); };
const datar = () => { const d = new Dunia(); d.isi(0, 0, 0, UK - 1, 2, UK - 1, S(1)); d.set(10, 3, 10, S(40)); return d; };
const main = (d) => { const k = []; const g = new Permainan(d, (j, x) => k.push([j, x])); for (let i = 0; i < 20; i++) g.langkah(DIAM); return [g, k]; };
const lari = (g, n, inp) => { for (let i = 0; i < n; i++) g.langkah({ ...DIAM, ...inp }); };

uji('simpan lalu muat menghasilkan map yang sama', () => {
  for (const c of CONTOH) {
    const d = c.buat(); d.nama = 'Peta Ñ 😀'; d.langit = 'sore';
    const e = Dunia.dariKode(d.keKode());
    assert.deepEqual(e.sel, d.sel); assert.equal(e.nama, d.nama); assert.equal(e.langit, 'sore');
    console.log(`    ${c.id}: kode ${(d.keKode().length / 1024).toFixed(1)} KB`);
  }
});
uji('kode rusak ditolak, tidak bikin macet', () => {
  const k = buatContoh('padang').keKode();
  for (const s of ['', 'halo', 'DK1.', 'DK1.%%%', k.slice(0, 60), k.slice(0, -20)]) assert.throws(() => Dunia.dariKode(s), Error);
  const d = buatContoh('padang').keData();
  assert.throws(() => Dunia.dariData({ ...d, v: 99 }), /lebih baru/);
  assert.throws(() => Dunia.dariData({ ...d, sel: btoa('\xff\xff\xff\xff\xff') }), /rusak/);
  assert.throws(() => Dunia.dariData({ ...d, uk: [999, 999] }), /rusak/);
});
uji('batas musuh berlaku untuk map kiriman', () => {
  const d = datar(); d.isi(0, 3, 0, 63, 3, 5, S(47));
  assert.equal(Dunia.dariData(d.keData()).hitung(47), 40);
});
uji('lompat cukup untuk 1 balok, tidak cukup untuk 2', () => {
  for (const [t, bisa] of [[1, true], [2, false]]) {
    const d = datar(); d.isi(12, 3, 8, 14, 2 + t, 12, S(4));
    const [g] = main(d); lari(g, 90, { x: 1, lompat: true });
    assert.equal(g.p.x > 12, bisa);
  }
});
uji('naik bidang miring dan tangga tanpa lompat', () => {
  for (const t of [11, 12]) {
    const d = datar(); d.set(12, 3, 10, S(t, 0, 3)); d.isi(13, 3, 10, 16, 3, 10, S(4));
    const [g] = main(d); lari(g, 40, { x: 1 });
    assert.ok(g.p.y > 3.9, `tipe ${t}: y=${g.p.y} x=${g.p.x}`);
  }
});
uji('tembok tidak tembus walau ditabrak terus', () => {
  const d = datar(); d.isi(12, 3, 0, 12, 8, 63, S(4));
  const [g] = main(d); lari(g, 200, { x: 1 }); assert.ok(g.p.x < 11.71);
});
uji('pintu terbuka saat didekati, lalu bisa dilewati', () => {
  const d = datar(); d.isi(13, 3, 0, 13, 8, 63, S(4)); d.set(13, 3, 10, S(46, 0, 1)); d.set(13, 4, 10, 0);
  const [g] = main(d); lari(g, 90, { x: 1 }); assert.ok(g.p.x > 14);
});
uji('lava, jatuh, checkpoint, koin, musuh', () => {
  const d = datar(); d.set(12, 3, 10, S(43)); d.set(14, 3, 10, S(42)); d.set(17, 2, 10, S(44)); d.set(18, 2, 10, S(44));
  const [g, k] = main(d); lari(g, 80, { x: 1 });
  assert.equal(g.dapat, 1); assert.ok(k.some((e) => e[0] === 'kalah' && e[1] === 'lava'));
  lari(g, 80, {}); assert.ok(Math.abs(g.p.x - 14.5) < 0.1, 'kembali ke checkpoint');
  const e = datar(); e.set(10, 3, 14, S(47, 0, 2));
  const [h, l] = main(e); lari(h, 200, {}); assert.ok(l.some((q) => q[1] === 'musuh'));
});
uji('menginjak musuh mengalahkannya', () => {
  const d = datar(); d.set(10, 3, 10, S(47)); d.isi(9, 3, 9, 11, 3, 11, S(4)); d.set(10, 3, 10, S(47)); d.set(20, 3, 20, S(40));
  const g = new Permainan(d); Object.assign(g.p, { x: 10.5, y: 6, z: 10.5 }); lari(g, 60, {});
  assert.equal(g.musuh[0].hidup, false); assert.equal(g.jatuh, 0);
});
uji('trampolin mementalkan', () => {
  const d = datar(); d.set(12, 3, 10, S(45)); const [g] = main(d); let t = 0;
  for (let i = 0; i < 90; i++) { g.langkah({ x: g.p.x < 12.5 ? 1 : 0, z: 0, lompat: false }); t = Math.max(t, g.p.y); }
  assert.ok(t > 7.5, 't=' + t);
});
uji('bisa keluar dari air', () => {
  const d = datar(); d.isi(11, 1, 5, 16, 2, 15, S(9)); const [g] = main(d);
  lari(g, 60, { x: 1 }); assert.ok(g.p.diAir); lari(g, 200, { x: 1, lompat: true }); assert.ok(g.p.x > 17, 'x=' + g.p.x);
});
uji('sentuhan mengenai benda yang benar', () => {
  const d = datar(); d.set(20, 3, 20, S(20));
  let h = sinar(d, [30.5, 10, 30.5], [0, -1, 0], 100); assert.deepEqual([h.x, h.y, h.z, ...h.n], [30, 2, 30, 0, 1, 0]);
  h = sinar(d, [20.5, 5.5, 30], [0, 0, -1], 100); assert.equal(h.y, 3); assert.equal(h.tipe, 20);
  h = sinar(d, [-20, 2.5, 5.5], [1, 0, 0], 100); assert.deepEqual([h.x, ...h.n], [0, -1, 0, 0]);
});
uji('rumah bisa dimasuki dari semua arah putaran', () => {
  for (let r = 0; r < 4; r++) {
    const d = datar(); for (const [x, y, z, v] of bangunan('rumah', 32, 3, 32, r, 0)) d.set(x, y, z, v);
    const a = [[0, 1], [1, 0], [0, -1], [-1, 0]][r];
    d.set(10, 3, 10, 0); d.set(32 + a[0] * 4, 3, 32 + a[1] * 4, S(40));
    const [g] = main(d); lari(g, 70, { x: -a[0], z: -a[1] });
    assert.ok(Math.hypot(g.p.x - 32.5 + a[0] * 2, g.p.z - 32.5 + a[1] * 2) < 1.6, `r${r} ${g.p.x} ${g.p.z}`);
  }
});
uji('menara bisa dipanjat sampai atap', () => {
  const d = datar(); for (const [x, y, z, v] of bangunan('menara', 32, 3, 32, 0, 0)) d.set(x, y, z, v);
  d.set(10, 3, 10, 0); d.set(32, 3, 31, S(40));
  const g = new Permainan(d);
  for (const [x, z] of [[33, 31], [33, 30], [33, 29], [32, 29], [31, 29], [31, 30], [31, 31]])
    for (let i = 0; i < 70; i++) { const ax = x + 0.5 - g.p.x, az = z + 0.5 - g.p.z, j = Math.hypot(ax, az); g.langkah({ x: ax * Math.min(1, 3 * j) / (j || 1), z: az * Math.min(1, 3 * j) / (j || 1), lompat: i > 5 && i < 12 }); }
  assert.ok(g.p.y > 9.4, 'y=' + g.p.y);
});
uji('contoh parkour bisa ditamatkan robot', () => {
  const d = buatContoh('parkour');
  const k = []; const g = new Permainan(d, (j, x) => k.push([j, x]));
  let n = 0, w = 0, tahan = 0;
  while (!g.selesai && w < 60 * 120) {
    w++;
    const t = RUTE_PARKOUR[n]; if (!t) break;
    const ax = t[0] - g.p.x, az = t[1] - g.p.z, j = Math.hypot(ax, az);
    if (g.p.mati > 0) { g.langkah(DIAM); continue; }
    if (j < 0.5 && (g.p.diTanah || g.p.vy > 12)) { n++; continue; }
    // lompat tepat di pinggir pijakan
    const ux = ax / j, uz = az / j, depan = g.tabrakan(g.p.x + ux * 0.35, g.p.y - 0.4, g.p.z + uz * 0.35).some((q) => q.tipe !== 44);
    if (t[2] && g.p.diTanah && !depan) tahan = 3;
    const q = Math.min(1, j * 1.5); g.langkah({ x: ux * q, z: uz * q, lompat: tahan-- > 0 });
  }
  console.log(`    selesai=${g.selesai} titik=${n}/${RUTE_PARKOUR.length} waktu=${g.waktu.toFixed(1)}s koin=${g.dapat}/${g.koin.length} jatuh=${g.jatuh} posisi=${[g.p.x, g.p.y, g.p.z].map((v) => v.toFixed(1))}`, k.filter((e) => e[0] === 'kalah').slice(0, 5));
  assert.ok(g.selesai);
});
console.log('Semua lolos.');
