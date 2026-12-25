// Tes dompet koin dan aksesoris: belanja, gabungan dua HP, dan daftar barang. Jalankan: node uji/uji-dompet.mjs
import assert from 'node:assert/strict';
import { BARANG, MAKS_SEKALI, rapikanDompet, gabungDompet, saldo, punya, beli, tambahKoin, lepasBelumPunya, kosong, Tabungan } from '../src/dompet.js';
import { BAGIAN, rapikanTokoh, tokohAcak, TOKOH_AWAL } from '../src/tokoh.js';
import { gabungProfil } from '../src/kemajuan.js';
let gagal = 0; const uji = (n, f) => { try { f(); console.log('ok  ', n); } catch (e) { gagal++; console.log('GAGAL', n, '\n   ', e.message.slice(0, 600)); } };
const baru = (n = 0, hp = 'aa') => tambahKoin(rapikanDompet(null), hp, n);

uji('huruf dan harga barang tidak berubah', () => { // tersimpan di HP dan akun anak: yang lama tidak boleh diganti, yang baru ditambahkan
  assert.equal(Object.entries(BARANG).map(([b, g]) => `${b}:${Object.entries(g).map(([i, [h, n]]) => i + h + n).join()}`).join(' '),
    'topeng:1a30,2b40,3c60,4d80,5e100,6f150 tangan:1g30,2h50,3i70,4j90,5k120,6l160 peliharaan:1m60,2n80,3o110,4p150,5q200 topi:6r50,7s70,8t90 punggung:4u60,5v120,6w140');
  const h = Object.values(BARANG).flatMap((g) => Object.values(g).map((q) => q[0])); assert.equal(new Set(h).size, h.length);
  for (const [b, g] of Object.entries(BARANG)) for (const i of Object.keys(g)) assert.ok(BAGIAN.find((q) => q.id === b).gaya[i], `${b} ${i} tidak ada bentuknya`);
  for (const [b, v] of Object.entries(TOKOH_AWAL)) assert.ok(punya(baru(), b, v[0]), 'karakter awal gratis');
});
uji('beli: koin berkurang, barang jadi milik, kurang koin ditolak', () => {
  let d = baru(100); assert.ok(!punya(d, 'topeng', 1)); assert.equal(beli(d, 'topeng', 6), null); d = beli(d, 'topeng', 1); assert.equal(saldo(d), 70); assert.ok(punya(d, 'topeng', 1)); assert.deepEqual(beli(d, 'topeng', 1), d, 'tidak bayar dua kali');
  d = beli(d, 'tangan', 3); assert.equal(saldo(d), 0); assert.equal(beli(d, 'tangan', 1), null); assert.equal(saldo(tambahKoin(d, 'aa', 5)), 5); assert.ok(punya(d, 'topi', 2) && punya(d, 'wajah', 1));
});
uji('dua HP: koin dijumlah, barang disatukan, digabung berkali-kali tetap sama', () => {
  let a = baru(50, 'aa'), c = baru(80, 'bb'), g = gabungDompet(a, c); assert.equal(saldo(g), 130); assert.deepEqual(gabungDompet(g, a), g); assert.deepEqual(gabungDompet(c, g), g);
  a = beli(tambahKoin(g, 'aa', 10), 'topeng', 1); c = beli(tambahKoin(g, 'bb', 20), 'tangan', 1); assert.deepEqual(gabungDompet(a, c), gabungDompet(c, a)); assert.equal(saldo(gabungDompet(a, c)), 100);
  assert.equal(saldo(gabungDompet(beli(baru(200), 'peliharaan', 5), beli(baru(200), 'topeng', 6))), 0, 'belanja ganda tanpa internet tidak jadi utang');
});
uji('isi aneh dirapikan', () => {
  for (const x of [null, 5, 'a', [], { k: 3, b: 7 }, { k: { __proto__: 5, 'HP!': 3, aa: -1, bb: 1.5, cc: '9' } }]) assert.ok(kosong(rapikanDompet(x)), JSON.stringify(x));
  assert.deepEqual(rapikanDompet({ k: { b: 2, a: 1e9 }, b: 'gaag!Z' }), { k: { a: 99999, b: 2 }, b: 'Zag' }); assert.equal(Object.keys(rapikanDompet({ k: Object.fromEntries(Array.from({ length: 40 }, (_, i) => [`h${i}`, i + 1])) }).k).length, 8);
});
uji('satu permainan ada batas koinnya', () => { const t = new Tabungan(); assert.equal(t.isi(60), 60); assert.equal(t.isi(60), MAKS_SEKALI - 60); assert.equal(t.isi(5), 0); assert.equal(t.masuk, MAKS_SEKALI); });
uji('karakter hanya memakai barang yang sudah dipunyai', () => {
  const d = beli(baru(100), 'topeng', 1), t = rapikanTokoh({ topeng: [1, 2], tangan: [6, 4], topi: [2, 3] }); assert.deepEqual(lepasBelumPunya(t, d), { ...t, tangan: [0, 4] });
  for (let i = 0; i < 300; i++) for (const [b, v] of Object.entries(tokohAcak((q, g) => punya(d, q, g)))) assert.ok(punya(d, b, v[0]));
  assert.deepEqual(rapikanTokoh({ tangan: [99, 99], topeng: 'x' }).tangan, [0, 0]); assert.equal(rapikanTokoh({ topi: [8, 3] }).topi[0], 8);
});
uji('profil akun: dompet ikut digabung, dan 0.9.0 yang belum mengenalnya tidak menghapusnya', () => {
  const a = beli(baru(100, 'aa'), 'topeng', 1), b = baru(40, 'bb'), p = (dompet) => ({ tokoh: null, panggilan: '', belajar: null, dompet });
  assert.equal(saldo(gabungProfil(p(a), p(a), p(b)).dompet), 110); assert.deepEqual(gabungProfil(p(a), p(a), { tokoh: null, panggilan: 'x' }).dompet, a); assert.equal(gabungProfil(null, p(null), {}).dompet, null); assert.deepEqual(gabungProfil(null, p(null), p(a)).dompet, a);
});
console.log(gagal ? `${gagal} tes gagal.` : 'Semua lolos.'); process.exitCode = gagal ? 1 : 0;
