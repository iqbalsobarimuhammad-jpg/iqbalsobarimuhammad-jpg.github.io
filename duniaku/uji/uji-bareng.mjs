// Tes main bareng tanpa Android: satu tuan rumah dan beberapa tamu lewat jaringan pura-pura yang ada jedanya.
import assert from 'node:assert/strict';
import { Ruang, MAKS_PEMAIN, VERSI_JALA } from '../src/ruang.js';
import { Permainan, LANGKAH } from '../src/permainan.js';
import { buatContoh, RUTE } from '../src/contoh.js';
import { Dunia, buatSel as S } from '../src/dunia.js';
import { aturan as A } from '../src/aturan.js';

let gagal = 0; const uji = (n, f) => { try { f(); console.log('ok ', n); } catch (e) { gagal++; console.log('GAGAL', n, '\n     ', e.stack.split('\n').slice(0, 3).join('\n      ')); } };
globalThis.setTimeout = () => 0;
class Jaringan {
  constructor(jeda = 0.08) { this.t = 0; this.jeda = jeda; this.antre = []; this.hp = {}; this.bita = 0; }
  jala(id) { return { kirim: (ke, s) => { this.bita += s.length; this.antre.push([this.t + this.jeda, () => this.hp[ke]?.pesan(id, s)]); }, putus: () => {}, tutup: () => { for (const k in this.hp) if (k !== id) this.hp[k].terputus(id); } }; }
  maju(dt) { this.t += dt; while (this.antre.length && this.antre[0][0] <= this.t) this.antre.shift()[1](); }
}
function siapkan(dunia, n, { jeda, langsung = true } = {}) {
  const net = new Jaringan(jeda), k = {}, minta = [];
  const buat = (id, tuan) => {
    k[id] = []; const catat = (j, x) => k[id].push([j, x]);
    const on = { minta: (q, nama) => { minta.push([q, nama]); if (langsung) r.izinkan(q); }, pemain() {}, masuk() {}, keluar: (nm) => catat('keluar', nm), izin() {}, ditolak: (c) => catat('tolak', c), usai: () => catat('usai'), bubar: (c) => catat('bubar', c),
      mulai: (d, o) => new Permainan(d, catat, o), potret: (l) => l.forEach((m) => r.g.terapkan(m)) };
    const r = net.hp[id] = new Ruang({ jala: net.jala(id), tuan, nama: id, tokoh: {}, on }); return r;
  };
  const h = buat('tuan', true), t = []; const masuk = (id) => { const r = buat(id, false); h.tersambung(id); r.tersambung('tuan'); t.push(r); return r; };
  for (let i = 1; i <= n; i++) masuk('tamu' + i);
  const lari = (detik, gerak = {}) => { for (let i = 0; i < detik * 60; i++) { for (const id in net.hp) { const r = net.hp[id]; r.g?.langkah(gerak[id]?.(r.g) || { x: 0, z: 0, lompat: false }); r.detak(LANGKAH); } net.maju(LANGKAH); } };
  lari(0.5); const mulai = (d = dunia) => { h.mulai(d, (o) => new Permainan(d, (j, x) => k.tuan.push([j, x]), o)); lari(0.5); }; if (dunia) mulai();
  return { net, h, t, k, lari, masuk, mulai, minta, ada: (id, j) => k[id].filter((e) => e[0] === j).length };
}
const datar = (aturan, isi) => { const d = new Dunia('uji'); d.isi(4, 0, 4, 40, 2, 40, S(1)); d.set(10, 3, 10, S(40)); isi?.(d); d.aturan = aturan || []; return d; };
const ke = (x, z) => (g) => { const a = x - g.p.x, b = z - g.p.z, j = Math.hypot(a, b); return j < 0.1 ? null : { x: a / j * Math.min(1, j * 3), z: b / j * Math.min(1, j * 3), lompat: false }; };

uji('semua pemain masuk, saling melihat, dan berdiri di tempat berbeda', () => {
  const s = siapkan(datar(), 3), semua = [s.h, ...s.t]; for (const r of semua) { assert.equal(r.g.lain.size, 3); assert.equal(r.pemain.size, 4); }
  assert.equal(new Set(semua.map((r) => `${r.g.p.x.toFixed(1)},${r.g.p.z.toFixed(1)}`)).size, 4);
  s.lari(2, { tamu1: ke(20.5, 12.5) }); s.lari(0.6);
  for (const r of [s.h, s.t[1], s.t[2]]) { const o = r.g.lain.get(1); assert.ok(Math.hypot(o.x - s.t[0].g.p.x, o.z - s.t[0].g.p.z) < 0.1, `${o.x},${o.z}`); }
});
uji('koin dihitung bersama, tidak pernah dobel walau diambil bersamaan', () => {
  const s = siapkan(datar([A('koin', 0, 'buka', 5)], (d) => { d.set(14, 3, 10, S(43)); d.set(18, 3, 10, S(43)); d.set(30, 3, 30, S(46, 5)); }), 2, { jeda: 0.3 });
  s.lari(1.5, { tuan: ke(14.5, 10.5), tamu1: ke(14.5, 10.5), tamu2: ke(14.5, 10.5) }); s.lari(1);
  for (const r of [s.h, ...s.t]) { assert.equal(r.g.dapat, 1); assert.ok(r.g.kunci.has(5)); }
  s.lari(1.5, { tamu2: ke(18.5, 10.5) }); s.lari(1); for (const r of [s.h, ...s.t]) { assert.equal(r.g.dapat, 2); assert.ok(!r.g.kunci.has(5) && r.g.pintu[0].tetap); }
});
uji('soal saat main bareng: gerbang untuk sendiri, peti untuk semua', () => {
  const s = siapkan(datar([A('jawab', 0, 'buka', 5), A('peti', 0, 'cepat', 9)], (d) => { d.set(18, 3, 14, S(53, 0, 1)); d.set(18, 3, 20, S(54)); d.set(30, 3, 30, S(46, 5)); }), 2), [a, b] = s.t, gb = (r) => r.g.soal.find((q) => !q.peti), pt = (r) => r.g.soal.find((q) => q.peti);
  s.lari(2.5, { tamu1: ke(17.3, 14.5), tamu2: ke(17.3, 20.5) }); assert.ok(a.g.menjawab && b.g.menjawab && !s.h.g.menjawab);
  s.lari(3); assert.ok(a.g.menjawab, 'permainan jalan terus, soal menunggu');
  a.g.jawab(a.g.menjawab); s.lari(0.5); assert.ok(gb(a).buka && !gb(b).buka && !gb(s.h).buka); assert.equal(s.h.g.terjawab.size, 1); assert.ok(s.h.g.kunci.has(5));
  b.g.jawab(b.g.menjawab); s.lari(0.5); for (const r of [s.h, a, b]) { assert.ok(pt(r).buka); assert.equal(r.g.dapat, 5); assert.ok(r.g.pintu[0].tetap); } assert.ok(b.g.p.cepat > 0 && !a.g.p.cepat); assert.deepEqual([s.h.g.bintang, a.g.bintang, b.g.bintang], [0, 1, 1]);
  const t = s.masuk('telat'); s.lari(0.6); assert.ok(pt(t).buka && !gb(t).buka); assert.equal(t.g.dapat, 5); // yang baru datang tetap menjawab gerbangnya sendiri
  s.h.pesan('tamu1', JSON.stringify({ t: 'e', ke: s.h.mainKe, e: ['j', 'ngawur'] })); assert.equal(s.h.g.terjawab.size, 2);
});
uji('dua anak menjawab peti yang sama: koin tidak dobel', () => {
  const s = siapkan(datar([], (d) => d.set(18, 3, 20, S(54))), 2, { jeda: 0.3 }); s.lari(2.5, { tamu1: ke(17.3, 20.5), tamu2: ke(19.8, 20.5) }); const [a, b] = s.t; a.g.jawab(a.g.menjawab); b.g.jawab(b.g.menjawab); s.lari(1.2); for (const r of [s.h, a, b]) assert.equal(r.g.dapat, 5);
});
uji('tombol tamu memunculkan balok di semua HP; tulisan teman hanya untuk yang bertemu', () => {
  const s = siapkan(datar([A('tombol', 5, 'muncul', 9), A('teman', 3, 'pesan', 'Halo!')], (d) => { d.set(14, 3, 10, S(48, 5)); d.set(25, 3, 25, S(49, 9)); d.set(10, 3, 16, S(52, 3)); }), 2);
  assert.ok(s.t.every((r) => !r.g.ajaib[0].ada)); s.lari(1.5, { tamu1: ke(14.5, 10.5), tamu2: ke(10.5, 16.4) }); s.lari(0.5);
  for (const r of [s.h, ...s.t]) assert.ok(r.g.ajaib[0].ada); assert.deepEqual(['tuan', 'tamu1', 'tamu2'].map((q) => s.ada(q, 'pesan')), [0, 0, 1]);
});
uji('aturan mulai tampil sekali di tiap HP; yang telat masuk mendapat keadaan terbaru', () => {
  const s = siapkan(datar([A('mulai', 0, 'pesan', 'Ayo!'), A('koin', 1, 'buka', 5)], (d) => { d.set(14, 3, 10, S(43)); d.set(18, 3, 18, S(43)); d.set(30, 3, 30, S(46, 5)); }), 1);
  assert.deepEqual([s.ada('tuan', 'pesan'), s.ada('tamu1', 'pesan')], [1, 1]); s.lari(1.5, { tamu1: ke(14.5, 10.5) }); s.lari(2);
  const r = s.masuk('telat'); s.lari(1); assert.equal(r.g.dapat, 1); assert.ok(!r.g.kunci.has(5)); assert.ok(Math.abs(r.g.waktu - s.h.g.waktu) < 0.5); assert.equal(r.g.lain.size, 2); assert.equal(s.ada('telat', 'pesan'), 1); assert.equal(s.h.g.lain.size, 2);
});
uji('siapa pun sampai Finish, permainan selesai di semua HP dengan pemenang yang sama', () => {
  const s = siapkan(datar(null, (d) => d.set(16, 3, 10, S(41))), 2); s.lari(2, { tamu2: ke(16.5, 10.5) }); s.lari(0.5);
  for (const r of [s.h, ...s.t]) { assert.ok(r.g.selesai && r.g.menang); assert.equal(r.g.pemenang, 2); } assert.equal(s.ada('tuan', 'menang'), 1); assert.equal(s.ada('tamu1', 'menang'), 1);
  s.mulai(); for (const r of [s.h, ...s.t]) { assert.ok(!r.g.selesai); assert.equal(r.g.lain.size, 2); } s.h.keRuang(); s.lari(0.3); assert.equal(s.ada('tamu1', 'usai'), 1); assert.equal(s.t[0].g, null);
});
uji('musuh terlihat di tempat yang sama, bisa diinjak tamu, dan mengejar yang terdekat', () => {
  const s = siapkan(datar([A('mulai', 0, 'kejar')], (d) => { d.set(30, 3, 30, S(47)); }), 1); s.t[0].g.p.x = 28.5; s.t[0].g.p.z = 22.5; s.t[0].g.p.kebal = 9; s.lari(1);
  const a = s.h.g.musuh[0], b = s.t[0].g.musuh[0]; assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 0.8); assert.ok(a.z < 29, 'harus mendekati tamu'); s.lari(6); assert.ok(s.t[0].g.jatuh >= 0);
  const u = siapkan(datar(null, (d) => { d.set(30, 3, 30, S(47)); d.isi(29, 3, 29, 31, 3, 29, S(4)); d.isi(29, 3, 31, 31, 3, 31, S(4)); d.set(29, 3, 30, S(4)); d.set(31, 3, 30, S(4)); }), 2);
  const m = u.t[0].g; Object.assign(m.p, { x: 30.5, y: 6, z: 30.5, vy: 0 }); u.lari(1.2); for (const r of [u.h, ...u.t]) assert.ok(!r.g.musuh[0].hidup); assert.equal(u.h.g.injak, 1);
});
uji('tamu memukul monster: kalah di semua HP, ayunannya terlihat, dan dihitung satu kali', () => {
  const u = siapkan(datar(null, (d) => { d.set(30, 3, 30, S(47)); d.isi(29, 3, 29, 31, 3, 29, S(4)); d.set(29, 3, 30, S(4)); d.set(31, 3, 30, S(4)); d.isi(29, 3, 31, 31, 3, 31, S(4)); }), 2), g = u.t[0].g;
  Object.assign(g.p, { x: 30.5, y: 4.01, z: 28.6, vy: 0, arah: 0, kebal: 9 }); u.lari(0.4); Object.assign(g.p, { x: 30.5, z: 29.2 }); u.lari(0.2); assert.ok(g.pukul()); assert.equal(g.pukul(), false); const lihat = new Set();
  for (let i = 0; i < 20; i++) { u.lari(0.05); for (const r of [u.h, u.t[1]]) if (r.g.lain.get(1).ayun) lihat.add(r); } assert.equal(lihat.size, 2, 'ayunan terlihat di dua HP lain'); for (const r of [u.h, ...u.t]) assert.ok(!r.g.musuh[0].hidup); assert.equal(u.h.g.injak, 1); assert.ok(!u.h.g.lain.get(1).ayun);
});
uji('aturan gagal dihitung per tim', () => {
  const s = siapkan(datar([A('gagal', 2, 'kalah')], (d) => d.isi(14, 2, 4, 15, 2, 40, S(44))), 1), l = ke(14.9, 10.5);
  s.lari(3.6, { tamu1: l }); assert.ok(!s.h.g.selesai); s.lari(6, { tamu1: l, tuan: l }); assert.ok(s.h.g.selesai && !s.h.g.menang && s.t[0].g.selesai);
});
uji('tamu pergi dan tuan rumah pergi', () => {
  const s = siapkan(datar(), 2); s.t[0].tutup(); s.lari(0.4); assert.equal(s.h.g.lain.size, 1); assert.equal(s.t[1].g.lain.size, 1); assert.equal(s.ada('tuan', 'keluar'), 1); s.h.tutup(); assert.equal(s.ada('tamu2', 'bubar'), 1);
});
uji('izin: sebelum diizinkan tidak dapat apa-apa; ditolak, penuh, dan beda versi', () => {
  const s = siapkan(datar(), 0, { langsung: false }), r = s.masuk('asing'); s.lari(0.5); assert.equal(s.minta.length, 1); assert.equal(r.g, null); assert.equal(s.h.g.lain.size, 0);
  s.net.hp.tuan.pesan('asing', '{"t":"e","ke":1,"e":["f",0]}'); assert.ok(!s.h.g.selesai); s.h.tolak('asing', 'tolak'); s.lari(0.3); assert.deepEqual(s.k.asing.at(-1), ['tolak', 'tolak']);
  const p = siapkan(datar(), MAKS_PEMAIN); assert.equal(p.h.pemain.size, MAKS_PEMAIN); assert.equal(p.ada('tamu' + MAKS_PEMAIN, 'tolak'), 1);
  p.h.kabel.set('lama', { no: null }); p.h.pesan('lama', '{"t":"halo","v":99,"nama":"x"}'); assert.ok(!p.h.kabel.has('lama'));
});
uji('pesan rusak dari HP lain tidak menjatuhkan permainan', () => {
  const s = siapkan(datar(null, (d) => d.set(14, 3, 10, S(43))), 1);
  for (const x of ['', '{', 'null', '[]', '5', '{"t":"p","ke":1,"d":null}', '{"t":"p","ke":1,"d":[1,2]}', '{"t":"p","ke":1,"d":["a",0,0,0,0,0,0,0]}', '{"t":"e","ke":1,"e":["k",99999]}', '{"t":"e","ke":1,"e":["s",-1]}', '{"t":"e","ke":1,"e":["r",{}]}', '{"t":"e","ke":1,"e":[]}', '{"t":"halo"}', '{"t":"siap","ke":77}']) s.h.pesan('tamu1', x);
  for (const x of ['{"t":"main"}', '{"t":"main","map":{"v":1}}', '{"t":"s"}', '{"t":"s","p":[[0,null]],"m":[[1]]}', '{"t":"e"}', '{"t":"pemain"}']) s.t[0].pesan('tuan', x);
  s.lari(1, { tamu1: ke(14.5, 10.5) }); s.lari(0.5); assert.equal(s.h.g.dapat, 1); assert.ok(Number.isFinite(s.h.g.lain.get(1).x)); assert.ok(Number.isFinite(s.t[0].g.musuh.length));
});
uji('nama kembar dibedakan', () => { const s = siapkan(null, 0); for (const id of ['a', 'b', 'c']) { const kirim = s.net.hp.tuan; kirim.tersambung(id); kirim.pesan(id, JSON.stringify({ t: 'halo', v: VERSI_JALA, nama: '  Budi  ' })); }
  assert.deepEqual(s.h.daftar().map((p) => p.nama), ['tuan', 'Budi', 'Budi 2', 'Budi 3']); });
uji('sambungan lambat: data tidak menumpuk', () => {
  const s = siapkan(buatContoh('kejar'), 1, { jeda: 2.5 }); s.lari(6); const b = s.net.bita; s.lari(4); console.log(`    jeda 2,5 dtk: ${((s.net.bita - b) / 4096).toFixed(1)} KB/dtk, antrean ${s.net.antre.length}`); assert.ok(s.net.antre.length < 60);
});
uji('8 pemain: lalu lintas tetap kecil', () => {
  const s = siapkan(buatContoh('kejar'), 7), b = s.net.bita; s.lari(3, { tamu1: ke(20, 20), tamu2: ke(40, 40) }); const kb = (s.net.bita - b) / 3072; console.log(`    kejar, 8 HP: total ${kb.toFixed(0)} KB/dtk`); assert.ok(kb < 120);
});
uji('robot: dua pemain membagi koin lalu membuka istana', () => {
  const s = siapkan(buatContoh('koin'), 1); s.h.g.musuh.forEach((m) => { m.hidup = false; m.lahir = 1e9; }); let giliran = 0;
  for (const c of s.h.g.koin) { const r = giliran++ % 2 ? s.t[0] : s.h; Object.assign(r.g.p, { x: c.x, y: c.y - 0.45, z: c.z, vy: 0 }); s.lari(0.25); }
  s.lari(0.6); assert.equal(s.h.g.dapat, s.h.g.koin.length); assert.equal(s.t[0].g.dapat, s.h.g.dapat); assert.ok(s.t[0].g.pintu.some((k) => k.tetap));
});
console.log(gagal ? `${gagal} tes gagal.` : 'Semua lolos.'); process.exitCode = gagal ? 1 : 0;
