// Jalankan: node duniaku/uji/uji.mjs
import assert from 'node:assert/strict';
import { Dunia, buatSel as S, sinar, bangunan, UK } from '../src/dunia.js';
import { readFileSync } from 'node:fs';
import { CONTOH, buatContoh, RUTE_PARKOUR, RUTE } from '../src/contoh.js';
import { aturan as A, rapikanAturan, MAKS_ATURAN } from '../src/aturan.js';
import { Permainan } from '../src/permainan.js';

const DIAM = { x: 0, z: 0, lompat: false };
let gagal = 0;
const uji = (nama, f) => { try { f(); console.log('ok  ' + nama); } catch (e) { gagal++; console.log('GAGAL ' + nama + ': ' + e.message.split('\n').slice(0, 6).join(' ') + (e.stack.match(/uji.mjs:\d+/) || '')); } };
const datar = () => { const d = new Dunia(); d.isi(0, 0, 0, UK - 1, 2, UK - 1, S(1)); d.set(10, 3, 10, S(40)); return d; };
const main = (d) => { const k = []; const g = new Permainan(d, (j, x) => k.push([j, x])); for (let i = 0; i < 20; i++) g.langkah(DIAM); return [g, k]; };
const lari = (g, n, inp) => { for (let i = 0; i < n; i++) g.langkah({ ...DIAM, ...inp }); };

uji('simpan lalu muat menghasilkan map yang sama', () => {
  for (const c of CONTOH) {
    const d = c.buat(); d.nama = 'Peta Ñ 😀'; d.langit = 'sore';
    const e = Dunia.dariKode(d.keKode());
    assert.deepEqual(e.sel, d.sel); assert.deepEqual(e.aturan, d.aturan); assert.equal(e.nama, d.nama); assert.equal(e.langit, 'sore');
    console.log(`    ${c.id}: kode ${(d.keKode().length / 1024).toFixed(1)} KB`);
  }
});
uji('tiap template punya lagu sendiri, map lama dipilihkan lagu yang sama', () => {
  const ada = new Set();
  for (const c of CONTOH) {
    const d = buatContoh(c.id); assert.equal(d.lagu, c.id); ada.add(d.lagu); assert.equal(Dunia.dariKode(d.keKode()).lagu, c.id);
    if (c.id === 'menara' || c.id === 'istana') continue; // belum ada waktu map belum menyimpan lagu
    const lama = d.keData(); delete lama.lagu; assert.equal(Dunia.dariData(lama).lagu, c.id); // map yang disimpan sebelum ada lagu
    assert.ok(readFileSync(new URL(`../musik/${c.id}.mp3`, import.meta.url)).length > 1e5);
  }
  assert.equal(ada.size, CONTOH.length); readFileSync(new URL('../musik/tema.mp3', import.meta.url));
  const d = buatContoh('balap').keData();
  for (const l of ['../rahasia', 'constructor', 7, null, {}]) assert.equal(Dunia.dariData({ ...d, lagu: l }).lagu, 'balap');
  assert.equal(Dunia.dariData({ ...d, lagu: 'tanpa' }).lagu, 'tanpa');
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
// ---- aturan JIKA -> MAKA ----
const denganAturan = (aturan, isi = () => {}) => { const d = datar(); isi(d); d.aturan = aturan; return main(d); };
const ada = (k, j) => k.filter((e) => e[0] === j).length;
uji('map versi 1 tetap bisa dibuka', () => {
  const d = Dunia.dariKode(readFileSync(new URL('map-v1.txt', import.meta.url), 'utf8'));
  assert.equal(d.nama, 'Map lama'); assert.equal(d.langit, 'sore'); assert.deepEqual(d.aturan, []); assert.equal(d.hitung(43), 19);
});
uji('map versi 3 (dengan soal) tetap bisa dibuka', () => {
  const d = Dunia.dariKode(readFileSync(new URL('map-v3.txt', import.meta.url), 'utf8')), g = new Permainan(d);
  assert.equal(d.nama, 'Map soal'); assert.deepEqual(g.soal.map((s) => [s.peti, s.w, s.isi.length]).sort(), [[false, 4, 3], [true, 11, 1]]); assert.deepEqual(d.aturan, [A('jawab', 2, 'menang'), A('peti', 11, 'cepat', 9)]);
});
uji('map versi 4 (gerbang ABC dan hewan) tetap bisa dibuka', () => {
  const d = Dunia.dariKode(readFileSync(new URL('map-v4.txt', import.meta.url), 'utf8')), g = new Permainan(d); assert.equal(d.nama, 'Map Inggris'); assert.deepEqual(g.soal.map((s) => [s.mapel, s.peti, s.w]).sort(), [['ing', false, 4], ['ing', true, 11], ['mat', false, 4]]); assert.deepEqual(g.hewan.map((h) => h.t).sort(), [57, 58, 59, 60, 61, 62, 63]);
});
uji('map versi 5 (isi istana) tetap bisa dibuka', () => {
  const d = Dunia.dariKode(readFileSync(new URL('map-v5.txt', import.meta.url), 'utf8')); assert.equal(d.nama, 'Map istana'); assert.equal(d.lagu, 'istana'); for (let t = 30; t <= 37; t++) assert.deepEqual([d.hitung(t), d.get(10 + (t - 30) * 4, 3, 20)], [1, S(t, t % 5, t % 4)], 'benda ' + t);
});
uji('aturan kiriman yang aneh dibuang atau dirapikan', () => {
  assert.deepEqual(rapikanAturan('x'), []); assert.deepEqual(rapikanAturan([null, {}, { jika: { t: '__proto__' }, maka: { t: 'menang' } }]), []);
  const [r] = rapikanAturan([{ jika: { t: 'koin', n: 1e9, x: 1 }, maka: { t: 'buka', w: 99 } }]); assert.deepEqual(r, { jika: { t: 'koin', n: 300 }, maka: { t: 'buka', w: 0 } });
  assert.equal(rapikanAturan([{ jika: { t: 'mulai' }, maka: { t: 'pesan', teks: 'a'.repeat(500) } }])[0].maka.teks.length, 60);
  assert.equal(rapikanAturan(Array(99).fill(A('mulai', 0, 'menang'))).length, MAKS_ATURAN);
});
uji('pintu terkunci sampai koin cukup, pintu warna lain tetap biasa', () => {
  const [g, k] = denganAturan([A('koin', 0, 'buka', 4)], (d) => { d.isi(13, 3, 0, 13, 8, 63, S(4)); d.set(13, 3, 10, S(46, 4, 1)); d.set(13, 4, 10, 0); d.set(10, 3, 13, S(43)); d.set(13, 3, 20, S(46, 11, 1)); });
  lari(g, 90, { x: 1 }); assert.ok(g.p.x < 13.1); assert.equal(ada(k, 'kunci'), 1);
  lari(g, 60, { x: -1 }); lari(g, 1, {}); Object.assign(g.p, { x: 10.5, z: 13.2 }); lari(g, 5, {}); assert.equal(ada(k, 'buka'), 1);
  Object.assign(g.p, { x: 11.5, z: 10.5, vx: 0, vz: 0 }); lari(g, 60, { x: 1 }); assert.ok(g.p.x > 14);
  const q = g.pintu.find((x) => x.w === 11); Object.assign(g.p, { x: 12, z: 20.5 }); lari(g, 5, {}); assert.ok(q.buka);
});
uji('tombol memunculkan balok ajaib dengan warna yang sama saja', () => {
  const [g] = denganAturan([A('tombol', 4, 'muncul', 6)], (d) => { d.set(12, 3, 10, S(48, 4)); d.set(16, 3, 10, S(49, 6)); d.set(16, 3, 12, S(49, 7)); });
  assert.deepEqual(g.ajaib.map((b) => b.ada), [false, true]); lari(g, 25, { x: 1 }); assert.deepEqual(g.ajaib.map((b) => b.ada), [true, true]);
  lari(g, 90, { x: 1 }); assert.ok(g.p.x < 15.75, 'balok muncul harus menghalangi');
});
uji('menang dan kalah lewat aturan, hanya sekali', () => {
  const [g, k] = denganAturan([A('waktu', 5, 'menang'), A('waktu', 5, 'kalah')]); assert.equal(g.batas, 5); lari(g, 400, {}); assert.equal(ada(k, 'menang'), 1); assert.equal(ada(k, 'tamat'), 0); assert.ok(g.menang);
  const [h, l] = denganAturan([A('gagal', 2, 'kalah')], (d) => d.isi(12, 2, 8, 13, 2, 12, S(44))); for (let i = 0; i < 4; i++) { lari(h, 60, { x: 1 }); lari(h, 60, {}); } assert.equal(ada(l, 'tamat'), 1); assert.equal(h.menang, false);
});
uji('teman bicara lagi hanya kalau didatangi lagi', () => {
  const [g, k] = denganAturan([A('teman', 3, 'pesan', 'Halo')], (d) => d.set(12, 3, 10, S(52, 3)));
  lari(g, 60, { x: 1 }); assert.equal(ada(k, 'pesan'), 1); lari(g, 60, { x: -1 }); lari(g, 90, { x: 1 }); assert.equal(ada(k, 'pesan'), 2);
});
uji('pindah, saling memindahkan tidak macet', () => {
  const [g, k] = denganAturan([A('cek', 1, 'pindah', 2), A('cek', 2, 'pindah', 1)], (d) => { d.set(12, 3, 10, S(42, 1)); d.set(30, 3, 30, S(42, 2)); });
  lari(g, 30, { x: 1 }); lari(g, 300, {}); assert.ok(ada(k, 'pindah') >= 1 && ada(k, 'pindah') < 12, String(ada(k, 'pindah')));
});
uji('lari cepat, lompat tinggi, dan pad cepat terasa', () => {
  const jauh = (at, isi) => { const [g] = denganAturan(at, isi); lari(g, 60, { x: 1 }); return g.p.x; };
  const biasa = jauh([]); assert.ok(jauh([A('mulai', 0, 'cepat', 5)]) > biasa + 2); assert.ok(jauh([], (d) => d.set(12, 3, 10, S(51, 0, 1))) > biasa + 2);
  const [g] = denganAturan([A('mulai', 0, 'tinggi', 5)]); let t = 0; for (let i = 0; i < 60; i++) { g.langkah({ ...DIAM, lompat: i < 5 }); t = Math.max(t, g.p.y); } assert.ok(t > 6.2, 't=' + t);
});
uji('balok rapuh runtuh lalu kembali', () => {
  const [g, k] = denganAturan([], (d) => { d.isi(9, 2, 9, 11, 2, 11, S(50)); d.set(10, 3, 10, S(40)); d.isi(9, 0, 9, 11, 1, 11, 0); d.set(10, 3, 10, 0); d.set(20, 3, 20, S(40)); });
  Object.assign(g.p, { x: 10.5, y: 3.01, z: 10.5, vy: 0 }); lari(g, 25, {}); assert.ok(g.p.y > 2.9); lari(g, 30, {}); assert.ok(g.p.y < 2.9, 'y=' + g.p.y); assert.ok(ada(k, 'runtuh') >= 1);
  lari(g, 400, {}); assert.ok(g.rapuh.every((b) => b.ada));
});
uji('musuh mengejar memutari dan memanjat satu balok', () => {
  const [g, k] = denganAturan([A('mulai', 0, 'kejar')], (d) => { d.set(10, 3, 20, S(47)); d.isi(6, 3, 15, 14, 3, 16, S(4)); }); lari(g, 360, {}); assert.ok(k.some((e) => e[1] === 'musuh'));
});

// ---- gerbang dan peti soal ----
const denganSoal = (isi, aturan = []) => { const d = datar(); isi(d); d.aturan = aturan; return main(d); };
uji('gerbang soal: berhenti, bertanya sekali, terbuka sesudah benar', () => {
  const [g, k] = denganSoal((d) => { d.isi(13, 3, 0, 13, 8, 63, S(4)); for (let z = 9; z <= 11; z++) { d.set(13, 4, z, 0); d.set(13, 3, z, S(53, 0, 1)); } });
  assert.equal(g.soal.length, 1); lari(g, 90, { x: 1 }); assert.ok(g.p.x < 13.1); assert.equal(ada(k, 'soal'), 1); assert.ok(g.menjawab); assert.ok(g.p.kebal > 0);
  g.batalJawab(); lari(g, 60, { x: 1 }); assert.equal(ada(k, 'soal'), 1, 'tidak bertanya lagi sebelum pergi dulu'); lari(g, 40, { x: -1 }); lari(g, 60, { x: 1 }); assert.equal(ada(k, 'soal'), 2);
  g.jawab(g.menjawab); lari(g, 60, { x: 1 }); assert.ok(g.p.x > 14); assert.equal(g.bintang, 1); assert.equal(ada(k, 'gerbang'), 1);
});
uji('gerbang beda warna atau terpisah dihitung sendiri-sendiri', () => { const [g] = denganSoal((d) => { d.set(20, 3, 20, S(53)); d.set(21, 3, 20, S(53, 4)); d.set(25, 3, 20, S(53)); d.set(25, 5, 20, S(53)); d.set(30, 3, 30, S(54)); }); assert.equal(g.soal.length, 4); });
uji('peti soal memberi koin, ikut hitungan semua koin, dan memicu aturan', () => {
  const [g, k] = denganSoal((d) => { d.set(12, 3, 10, S(54, 4)); d.set(10, 3, 14, S(43)); d.set(20, 3, 10, S(46, 6)); d.set(20, 3, 20, S(49, 7)); d.set(24, 3, 20, S(53)); }, [A('peti', 4, 'muncul', 7), A('koin', 0, 'buka', 6), A('jawab', 0, 'menang'), A('jawab', 1, 'pesan', 'satu')]);
  assert.equal(g.total, 6); lari(g, 30, { x: 1 }); g.jawab(g.menjawab); lari(g, 3, {}); assert.equal(g.dapat, 5); assert.ok(g.ajaib[0].ada); assert.equal(ada(k, 'pesan'), 1); assert.equal(ada(k, 'buka'), 0); assert.ok(!g.selesai);
  Object.assign(g.p, { x: 10.5, z: 14.5 }); lari(g, 5, {}); assert.equal(ada(k, 'buka'), 1); Object.assign(g.p, { x: 24.5, z: 21.4 }); lari(g, 5, {}); g.jawab(g.menjawab); lari(g, 3, {}); assert.ok(g.menang);
});
uji('versi map: tanpa soal tetap versi 2, dengan soal versi 3', () => {
  for (const c of CONTOH) assert.equal(c.buat().keData().v, c.id === 'angka' ? 3 : c.id === 'istana' ? 5 : c.id === 'inggris' || c.id === 'menara' ? 4 : 2, c.id);
  const d = datar(); d.aturan = [A('jawab', 0, 'menang')]; assert.equal(d.keData().v, 3); d.aturan = []; d.set(5, 3, 5, S(54)); assert.equal(d.keData().v, 3);
  assert.deepEqual(rapikanAturan([{ jika: { t: 'jawab', n: -3 }, maka: { t: 'menang' } }, { jika: { t: 'peti', w: 4 }, maka: { t: 'menang' } }]).map((a) => a.jika), [{ t: 'jawab', n: 0 }, { t: 'peti', w: 4 }]);
});

// ---- robot menamatkan template ----
function ikuti(id, rute, maksDetik = 120) {
  const d = buatContoh(id), k = [], g = new Permainan(d, (j, x) => { k.push([j, x]); if (j === 'soal') g.jawab(x); }); let n = 0, w = 0, tahan = 0, keliling = 1; const jatuh = [];
  while (!g.selesai && w++ < 60 * maksDetik) {
    const t = rute()[n]; if (!t) break;
    if (typeof t === 'string') { // berburu monster: 'injak' dengan melompat, 'pukul' dengan mainan di tangan
      const dekat = g.musuh.filter((m) => m.hidup && Math.abs(m.y - g.p.y) < 3).map((m) => [Math.hypot(m.x - g.p.x, m.z - g.p.z), m]).sort((p, q) => p[0] - q[0])[0]; if (!dekat) { n++; continue; }
      if (g.p.mati > 0) { g.langkah(DIAM); continue; }
      const [j, m] = dekat; let ux = (m.x - g.p.x) / (j || 1), uz = (m.z - g.p.z) / (j || 1);
      if (t === 'pukul') { // memutari puncak sampai monster terjangkau
        if (j < 1.9) g.pukul(); const s = [[26, 26], [38, 26], [38, 38], [26, 38]], c = s[keliling % 4]; ux = c[0] - g.p.x; uz = c[1] - g.p.z; const l = Math.hypot(ux, uz); if (l < 0.6) keliling++; ux /= l; uz /= l; if (j < 2.2) { ux = (m.x - g.p.x) / j * 0.2; uz = (m.z - g.p.z) / j * 0.2; }
        g.langkah({ x: ux, z: uz, lompat: false }); continue;
      }
      if (g.p.diTanah && j < 2.6) tahan = 3; const q = Math.min(1, j * 1.5); g.langkah({ x: ux * q, z: uz * q, lompat: tahan-- > 0 }); continue;
    }
    const ax = t[0] - g.p.x, az = t[1] - g.p.z, j = Math.hypot(ax, az);
    if (g.p.mati > 0) { if (jatuh.at(-1) !== n) jatuh.push(n); g.langkah(DIAM); continue; }
    if (j < 0.6 && (g.p.diTanah || g.p.vy > 12)) { n++; continue; }
    const ux = ax / j, uz = az / j, depan = g.tabrakan(g.p.x + ux * 0.35, g.p.y - 0.4, g.p.z + uz * 0.35).some((q) => q.tipe !== 44);
    if (t[2] && g.p.diTanah && (!depan || g.tabrakan(g.p.x + ux * 0.3, g.p.y + 0.6, g.p.z + uz * 0.3).length)) tahan = 3;
    const q = Math.min(1, j * 1.5); g.langkah({ x: ux * q, z: uz * q, lompat: tahan-- > 0 });
  }
  console.log(`    ${id}: menang=${g.menang} titik=${n}/${rute().length} waktu=${g.waktu.toFixed(1)}s koin=${g.dapat}/${g.koin.length} gagal=${g.jatuh} di titik ${jatuh} posisi=${[g.p.x, g.p.y, g.p.z].map((v) => v.toFixed(1))}`);
  assert.ok(g.menang); return [g, k];
}
uji('petualangan angka bisa ditamatkan robot tanpa peti pilihan', () => { const [g, k] = ikuti('angka', () => RUTE.angka); assert.equal(g.jatuh, 0); assert.ok(g.bintang >= 8 && g.bintang <= 10, 'bintang ' + g.bintang); assert.equal(ada(k, 'buka'), 1); });
uji('petualangan angka: semua gerbang wajib, istana dan pulau 6 terkunci', () => {
  const g = new Permainan(buatContoh('angka')); assert.equal(g.soal.filter((s) => !s.peti).length, 7); assert.equal(g.soal.filter((s) => s.peti).length, 5); assert.ok(g.soal.filter((s) => !s.peti).every((s) => s.isi.length === 3)); assert.ok(g.kunci.has(6)); assert.ok(g.ajaib.length && g.ajaib.every((b) => !b.ada));
  // tanpa menjawab, gerbang pertama tidak bisa dilewati walau sambil melompat
  Object.assign(g.p, { x: 18, y: 7.01, z: 54.5 }); for (const z of [0, 0.4, -0.4]) for (let i = 0; i < 200; i++) g.langkah({ x: 1, z, lompat: i % 40 < 5 }); assert.ok(g.p.x < 22.2, 'x=' + g.p.x);
});
uji('english island bisa ditamatkan robot, semua gerbang wajib', () => {
  const [g, k] = ikuti('inggris', () => RUTE.inggris); assert.equal(g.jatuh, 0); assert.ok(g.bintang >= 8 && g.bintang <= 9, 'bintang ' + g.bintang); assert.equal(ada(k, 'buka'), 1); assert.ok(ada(k, 'hewan') >= 8, 'hewan ' + ada(k, 'hewan'));
  const h = new Permainan(buatContoh('inggris')); assert.ok(h.soal.every((s) => s.mapel === 'ing')); assert.deepEqual([h.soal.filter((s) => !s.peti).map((s) => s.isi.length), h.soal.filter((s) => s.peti).length], [[3, 3, 3, 3, 3, 3, 3], 5]); assert.ok(h.kunci.has(6)); assert.ok(h.ajaib.every((b) => !b.ada));
  // tanpa menjawab, tidak ada jalan ke taman berikutnya walau sambil melompat menyusuri tembok
  const q = new Permainan(buatContoh('inggris')); for (let z = 43; z < 59; z += 0.5) { Object.assign(q.p, { x: 20, y: 6.01, z, vy: 0 }); for (let i = 0; i < 90; i++) q.langkah({ x: 1, z: 0, lompat: i % 40 < 5 }); assert.ok(q.p.x < 22.4, `z=${z} x=${q.p.x}`); }
});
uji('istana raja: robot menjelajah semua ruangan, 20 koin membuka ruang harta', () => {
  const [g, k] = ikuti('istana', () => RUTE.istana, 200); assert.equal(g.jatuh, 0); assert.equal(ada(k, 'buka'), 1); assert.ok(g.dapat >= 25, 'koin ' + g.dapat); assert.ok(ada(k, 'pesan') >= 3);
  const d = buatContoh('istana'), h = new Permainan(d); assert.ok(h.kunci.has(6)); assert.ok(h.koin.filter((c) => !(c.x > 42 && c.z < 21 && c.y < 8)).length >= 32, 'koin di luar ruang harta'); assert.deepEqual([d.hitung(30), d.hitung(31), d.hitung(41)], [1, 1, 1]);
  // tanpa koin, ruang harta tidak bisa dimasuki walau sambil melompat
  Object.assign(h.p, { x: 40.5, y: 5.01, z: 19 }); for (let i = 0; i < 400; i++) h.langkah({ x: 1, z: Math.sin(i / 20), lompat: i % 40 < 5 }); assert.ok(h.p.x < 42.3, 'x=' + h.p.x);
});
uji('takhta dan bangku bisa dinaiki tanpa melompat dari depan, dan takhta tidak bisa ditembus', () => {
  for (const t of [28, 30, 31]) for (let r = 0; r < 4; r++) { const a = [[0, 1], [1, 0], [0, -1], [-1, 0]][r], d = datar(); d.set(20, 3, 20, S(t, 0, r)); const [g] = main(d); Object.assign(g.p, { x: 20.5 + a[0] * 1.6, z: 20.5 + a[1] * 1.6, y: 3.01 }); for (let i = 0; i < 60 && Math.hypot(g.p.x - 20.5, g.p.z - 20.5) > 0.25; i++) lari(g, 1, { x: -a[0] * 0.6, z: -a[1] * 0.6 }); lari(g, 20, t === 28 ? {} : { x: -a[0], z: -a[1] }); assert.ok(g.p.diTanah && g.p.y > 3.4 && g.p.y < 3.6, `benda ${t} arah ${r}: y=${g.p.y}`); assert.equal(Math.floor(g.p.x), 20); assert.equal(Math.floor(g.p.z), 20); }
});
uji('menara 10 tingkat bisa ditamatkan robot, tiap lantai dibuka oleh misinya', () => {
  const [g, k] = ikuti('menara', () => RUTE.menara, 240); assert.ok(g.jatuh <= 3, 'gagal ' + g.jatuh); assert.equal(ada(k, 'cek'), 8); assert.equal(ada(k, 'buka'), 6); assert.equal(g.injak, 7); assert.equal(g.bintang, 5);
  assert.equal(new Set(k.filter((e) => e[0] === 'pesan').map((e) => e[1].match(/Lantai \d+/)?.[0])).size, 11); // sepuluh lantai dan satu kabar tanpa nomor
  assert.equal(new Permainan(buatContoh('menara')).koin.filter((c) => c.x < 23 && c.z > 41).length, 10, 'koin lantai 1 pas dengan misinya');
});
uji('menara: tidak ada jalan pintas ke lantai berikutnya', () => {
  // Dari tiap lantai, coba jalan dan lompat ke segala arah tanpa menyelesaikan misi: tingginya tidak boleh sampai lantai berikutnya.
  const L = [[14, 3, 50], [25, 6, 48], [46, 9, 46], [52, 12, 34], [45, 15, 18], [36, 18, 16], [19, 21, 20], [10, 24, 30], [26, 27, 34]];
  L.forEach(([x, y, z], n) => { const batas = n === 8 ? 29 : y + 3; for (let s = 0; s < 16; s++) { const g = new Permainan(buatContoh('menara')); g.musuh = []; Object.assign(g.p, { x: x + 0.5, y: y + 0.01, z: z + 0.5, vy: 0 }); let a = s * 0.7, benih = s + 1; for (let i = 0; i < 900; i++) { if (i % 25 === 0) { benih = (benih * 16807) % 2147483647; a = benih / 2147483647 * 6.283; } g.langkah({ x: Math.cos(a), z: Math.sin(a), lompat: i % 40 < 5 }); if (g.p.mati > 0) break; if (n === 0 && g.dapat >= 10) break; assert.ok(!(g.p.diTanah && g.p.y > batas - 0.3) || (n === 7 && g.p.x < 19), `lantai ${n + 1} ke ${[g.p.x, g.p.y, g.p.z]}`); } } });
});
uji('mengayun mainan mengalahkan monster di depan saja', () => {
  const buat = () => denganAturan([A('musuh', 1, 'menang')], (d) => { d.set(12, 3, 10, S(47)); }), [g, k] = buat(); g.musuh[0].r = 1; const m = g.musuh[0];
  Object.assign(g.p, { x: 10.5, y: 3.01, z: 10.5 }); Object.assign(m, { x: 12, z: 10.5 }); g.p.arah = -Math.PI / 2; assert.ok(g.pukul()); assert.ok(m.hidup, 'di belakang'); assert.ok(!g.pukul(), 'jeda antar ayunan'); lari(g, 40, {});
  Object.assign(m, { x: g.p.x + 1.4, z: g.p.z, y: 3.01 }); g.p.arah = Math.PI / 2; assert.ok(g.pukul()); assert.ok(!m.hidup); assert.equal(g.injak, 1); assert.equal(ada(k, 'injak'), 1); lari(g, 2, {}); assert.ok(g.menang);
});
uji('gerbang 123 dan ABC tidak saling membuka', () => { const [g, k] = denganSoal((d) => { d.set(20, 3, 20, S(53, 4)); d.set(21, 3, 20, S(55, 4)); d.set(12, 3, 10, S(56, 4)); d.set(25, 3, 25, S(54)); }, [A('peti', 4, 'cepat', 5), A('jawab', 0, 'menang')]); assert.deepEqual(g.soal.map((s) => s.mapel + s.peti).sort(), ['ingfalse', 'ingtrue', 'matfalse', 'mattrue']); assert.equal(g.total, 10); lari(g, 30, { x: 1 }); assert.equal(g.menjawab.mapel, 'ing'); g.jawab(g.menjawab); lari(g, 3, {}); assert.equal(g.dapat, 5); assert.equal(ada(k, 'kuat'), 1); });
uji('hewan menyebut nama sekali tiap didekati', () => { const [g, k] = denganSoal((d) => d.set(14, 3, 10, S(57))); lari(g, 60, { x: 1 }); lari(g, 60, {}); assert.equal(ada(k, 'hewan'), 1); lari(g, 60, { x: -1 }); lari(g, 90, { x: 1 }); assert.equal(ada(k, 'hewan'), 2); });
uji('parkour bisa ditamatkan robot', () => ikuti('parkour', () => RUTE_PARKOUR));
uji('balapan bisa ditamatkan robot', () => ikuti('balap', () => RUTE.balap));
uji('kumpul koin: semua koin bisa dicapai jalan kaki, pintu lalu terbuka', () => {
  const d = buatContoh('koin'), g = new Permainan(d); g.musuh = []; // jalurnya yang dites, bukan musuhnya
  const bebas = (x, z) => { const l = g.tabrakan(x + 0.5, 2.5, z + 0.5).filter((q) => q.y1 <= 3.2 && q.tipe !== 44); return l.length && !g.tabrakan(x + 0.5, 3.2, z + 0.5).length; };
  const jalan = (tx, tz) => { // cari jalan per petak, lalu ikuti
    const asal = [Math.floor(g.p.x), Math.floor(g.p.z)], dari = new Map([[asal.join(), null]]), antre = [asal];
    while (antre.length) { const c = antre.shift(); if (c[0] === tx && c[1] === tz) break; for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = [c[0] + ax, c[1] + az]; if (!dari.has(n.join()) && ((n[0] === tx && n[1] === tz) || bebas(...n))) { dari.set(n.join(), c); antre.push(n); } } }
    if (!dari.has([tx, tz].join())) return false;
    const jalur = []; for (let c = [tx, tz]; c; c = dari.get(c.join())) jalur.unshift(c);
    for (const [x, z] of jalur) for (let i = 0; i < 120; i++) { const ax = x + 0.5 - g.p.x, az = z + 0.5 - g.p.z, j = Math.hypot(ax, az); if (j < 0.15) break; g.langkah({ x: ax / j * Math.min(1, j * 4), z: az / j * Math.min(1, j * 4), lompat: false }); }
    return Math.hypot(tx + 0.5 - g.p.x, tz + 0.5 - g.p.z) < 1;
  };
  const jembatan = RUTE.koin.find(([x, z]) => x === 46 && z === 27); assert.ok(!jalan(...jembatan), 'pulau harus tertutup sebelum tombol'); assert.ok(!jalan(32, 14), 'istana harus terkunci');
  assert.ok(jalan(52, 34), 'tombol'); for (const [x, z] of RUTE.koin) assert.ok(jalan(x, z), `koin ${x},${z}`);
  assert.equal(g.dapat, g.koin.length); assert.ok(jalan(32, 19)); jalan(32, 14); assert.ok(g.menang); assert.equal(g.jatuh, 0);
});
uji('kejar-kejaran: diam pasti kalah, menghindar bisa menang', () => {
  const g = new Permainan(buatContoh('kejar')); lari(g, 3700, {}); assert.ok(g.selesai && !g.menang, 'diam harus kalah');
  const h = new Permainan(buatContoh('kejar')); let u = [0, 0]; // robot memilih arah yang paling jauh dari musuh
  for (let i = 0; i < 3700 && !h.selesai; i++) {
    if (i % 6 === 0) {
      let baik = -1e9;
      for (let q = 0; q < 16; q++) {
        const ux = Math.cos(q * Math.PI / 8), uz = Math.sin(q * Math.PI / 8); let nilai = 1e9, x = h.p.x, z = h.p.z;
        for (let l = 0; l < 8; l++) {
          if (!h.tabrakan(x + ux, h.p.y + 0.3, z + uz).length) { x += ux; z += uz; } else nilai -= 0.4;
          nilai = Math.min(nilai, ...h.musuh.filter((m) => m.hidup).map((m) => Math.hypot(m.x - x, m.z - z) + l * 0.6));
        }
        nilai -= Math.hypot(x - 32, z - 32) * 0.12; if (nilai > baik) { baik = nilai; u = [ux, uz]; }
      }
    }
    h.langkah({ x: u[0], z: u[1], lompat: false });
  }
  console.log(`    kejar: menang=${h.menang} gagal=${h.jatuh} waktu=${h.waktu.toFixed(1)} posisi=${h.p.x.toFixed(1)},${h.p.y.toFixed(1)},${h.p.z.toFixed(1)}`); assert.ok(h.menang);
});
console.log(gagal ? `${gagal} tes gagal.` : 'Semua lolos.'); process.exitCode = gagal ? 1 : 0;
