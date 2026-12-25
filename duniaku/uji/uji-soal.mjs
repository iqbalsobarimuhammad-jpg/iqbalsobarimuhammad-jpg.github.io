// Jalankan: node uji/uji-soal.mjs. Jawaban diperiksa dengan cara hitung terpisah dari pembuat soalnya.
import assert from 'node:assert/strict'; import { TOPIK as SEMUA, KELAS, buatSoal, Pelajaran, acak } from '../src/soal.js';
const TOPIK = SEMUA.filter((t) => t.mapel === 'mat');
let gagal = 0; const uji = (n, f) => { try { f(); console.log('ok  ' + n); } catch (e) { gagal++; console.log('GAGAL ' + n + ': ' + e.message.slice(0, 500)); } };
const n = (s) => +String(s).replace(/Rp|\.| cm²?| (mm|cm|m|gram|menit|detik)$/g, ''), nilai = (p) => { const [a, b] = p.split('/'); return a / b; };
const bilangan = (t) => (t.match(/Rp[\d.]*\d|\d+(\.\d{3})*/g) || []).map(n);
// Hitung ulang jawaban hanya dari apa yang dilihat anak: tulisan dan gambar.
function hitungUlang(s) {
  const g = s.gambar, b = bilangan(s.tanya);
  if (s.besar && !s.besar.includes('__')) { const [a, o, c] = s.besar.split(' '); return { '+': +a + +c, '-': a - c, x: a * c, ':': a / c }[o]; }
  switch (s.id) {
    case 'hitung': return g.n;
    case 'banding': return Math[s.tanya.includes('besar') ? 'max' : 'min'](...s.pilihan);
    case 'tambah1': return b[0] + b[1]; case 'kurang1': return b[0] - b[1]; case 'bagi3': return b[0] / b[1]; case 'kali2': return b[0] * b[1];
    case 'urut': { const l = s.besar.split(', ').map(Number), i = l.findIndex(Number.isNaN); return (l[i - 1] + l[i + 1]) / 2; }
    case 'nilai': return g ? g.n : s.tanya.includes('puluhannya') ? Math.floor(b[0] / 10) : s.tanya.includes('satuannya') ? b[0] % 10 : b[0] * 10 + b[1];
    case 'uang': return g ? g.l.reduce((x, y) => x + y) : s.tanya.includes('kembalian') ? b[1] - b[0] : b[0] + b[1];
    case 'tempat': { if (s.lv === 2) return Math.max(...s.pilihan.map(n)); if (s.lv === 3) return Math.round(b[0] / 100) * 100; const t = String(b[1]); return b[0] * 10 ** (3 - t.indexOf(b[0])); }
    case 'keliling': return 2 * (g.p + g.l); case 'luas': return g.p * g.l;
    case 'satuan': return b[0] * { 'm cm': 100, 'cm mm': 10, 'km m': 1000, 'kg gram': 1000, 'jam menit': 60, 'menit detik': 60 }[`${s.tanya.split(' ')[1]} ${s.tanya.match(/berapa (\w+)/)[1]}`];
    default: return null;
  }
}
for (const t of TOPIK) uji(`${t.kelas} ${t.id}`, () => {
  const lihat = new Set();
  for (const lv of [1, 2, 3]) for (let i = 0; i < 3000; i++) {
    const s = buatSoal(t.id, lv, i * 7919 + lv), ket = JSON.stringify(s); lihat.add(s.tanya + s.besar + JSON.stringify(s.gambar) + s.pilihan);
    assert.equal(new Set(s.pilihan).size, s.pilihan.length, 'pilihan kembar ' + ket); assert.ok(s.pilihan.length >= 3 && s.pilihan.length <= 4, 'jumlah pilihan ' + ket); assert.ok(s.pilihan.includes(s.benar), ket);
    assert.ok(!/undefined|NaN|null|Infinity/.test(ket), ket); assert.ok(s.petunjuk.length > 5 && s.tanya.length < 90, ket); assert.ok(s.pilihan.every((p) => !/-/.test(p)), 'negatif ' + ket);
    if (s.id === 'jam') { const [j, m] = s.benar.split('.').map(Number); assert.ok(j === s.gambar.jam && m === s.gambar.menit); assert.ok(s.pilihan.every((p) => { const [a, c] = p.split('.').map(Number); return a >= 1 && a <= 12 && c < 60; }), ket); }
    else if (s.id === 'pecahan' && lv === 1) { assert.equal(nilai(s.benar), s.gambar.a / s.gambar.b); assert.equal(s.pilihan.filter((p) => nilai(p) === nilai(s.benar)).length, 1, ket); }
    else if (s.id === 'pecahan') assert.equal(nilai(s.benar), Math.max(...s.pilihan.map(nilai)));
    else if (s.id === 'senilai') { const a = nilai(s.tanya.match(/\d+\/\d+/)[0]); assert.deepEqual(s.pilihan.filter((p) => Math.abs(nilai(p) - a) < 1e-9), [s.benar], ket); }
    else assert.equal(n(s.benar), hitungUlang(s), ket);
  }
  assert.ok(lihat.size > 25, 'variasi ' + lihat.size);
});
uji('batas bilangan sesuai kelas', () => { for (const [id, m] of [['tambah1', 20], ['kurang1', 20], ['tambah2', 100], ['kurang2', 100], ['kali2', 100], ['kali3', 100], ['bagi3', 100], ['ratus', 1000], ['tempat', 10000]]) for (const lv of [1, 2, 3]) for (let i = 0; i < 2000; i++) { const s = buatSoal(id, lv, i); for (const q of [n(s.benar), ...(s.besar ? s.besar.split(/ [-+x:] /).map(Number) : [])]) assert.ok(q >= 0 && q <= m, id + JSON.stringify(s)); } });
uji('soal sama dari benih yang sama', () => assert.deepEqual(buatSoal('uang', 2, 77), buatSoal('uang', 2, 77)));
uji('jawaban benar tidak selalu di tempat yang sama', () => { const h = [0, 0, 0, 0]; for (let i = 0; i < 4000; i++) { const s = buatSoal('kali3', 2, i * 31); h[s.pilihan.indexOf(s.benar)]++; } assert.ok(h.every((q) => q > 800), h.join()); });
uji('pintar naik tingkat, kesulitan turun tingkat', () => {
  for (const kelas of KELAS) { const r = acak(kelas), p = new Pelajaran({ kelas }); for (let i = 0; i < 80; i++) p.catat(p.soal(r), 0); const l = TOPIK.filter((t) => t.kelas === kelas).map((t) => p.keadaan(t.id)[0]); assert.ok(l.every((q) => q === 3), kelas + ':' + l); for (let i = 0; i < 120; i++) p.catat(p.soal(r), 1); assert.ok(TOPIK.filter((t) => t.kelas === kelas).every((t) => p.keadaan(t.id)[0] === 1)); assert.ok(p.data.u.length <= 12); }
});
uji('soal yang salah muncul lagi sesudah beberapa soal, topik tidak berturut-turut', () => {
  const r = acak(5), p = new Pelajaran({ kelas: 3 }), s = p.soal(r); p.catat(s, 1); let ke = 0; for (let i = 1; i < 8 && !ke; i++) { const q = p.soal(r); if (q.benih === s.benih && q.id === s.id) ke = i; p.catat(q, 0); } assert.equal(ke, 3);
  const q = new Pelajaran({ kelas: 2 }); let lalu = null; for (let i = 0; i < 300; i++) { const x = q.soal(r); assert.notEqual(x.id, lalu); lalu = x.id; q.catat(x, 0); }
});
uji('yang masih sulit lebih sering keluar', () => { const r = acak(9), p = new Pelajaran({ kelas: 3 }), h = {}; for (let i = 0; i < 2000; i++) { const s = p.soal(r); h[s.id] = (h[s.id] || 0) + 1; p.catat(s, s.id === 'bagi3' ? 1 : 0); p.data.u = []; } assert.ok(h.bagi3 > 1.5 * h.kali3, JSON.stringify(h)); });
uji('data simpanan yang rusak dirapikan', () => { for (const d of [null, 5, { kelas: 9, t: { kali3: 'x', hitung: [9, 0, -4, 2], __proto__: 1 }, u: [1, ['x', 1, 1, 1], ['jam', 9, 1, 1]] }]) { const p = new Pelajaran(d); assert.equal(p.data.kelas, null); assert.deepEqual(p.data.u, []); } });
uji('kelas bahasa Inggris boleh beda, dan soalnya tidak tercampur', () => {
  const r = acak(3), p = new Pelajaran({ kelas: 3 }); assert.equal(p.kelas('ing'), 3); p.aturKelas(1, 'ing'); assert.deepEqual([p.kelas(), p.kelas('ing')], [3, 1]);
  for (let i = 0; i < 400; i++) for (const m of ['mat', 'ing']) { const s = p.soal(r, m), t = SEMUA.find((q) => q.id === s.id); assert.deepEqual([t.mapel, t.kelas], [m, p.kelas(m)]); p.catat(s, i % 3 ? 0 : 1); }
  assert.deepEqual(new Pelajaran(JSON.parse(JSON.stringify(p.data))).data, p.data);
  const q = new Pelajaran({ kelas: 2 }); q.aturKelas(4); assert.deepEqual([q.kelas(), q.kelas('ing')], [4, 2]); const n = new Pelajaran(null); n.aturKelas(2, 'ing'); assert.deepEqual([n.kelas(), n.kelas('ing')], [2, 2]);
  assert.deepEqual(new Pelajaran({ kelas: 3, t: { kali3: [2, 1, 5, 7] }, u: [['jam', 2, 9, 1]] }).data, { kelas: 3, t: { kali3: [2, 1, 5, 7, 159, 0] }, h: {}, u: [['jam', 2, 9, 1]] }); // data dari 0.6.0
});
console.log(gagal ? `${gagal} tes gagal.` : 'Semua lolos.'); process.exitCode = gagal ? 1 : 0;
