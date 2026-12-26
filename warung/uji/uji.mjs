// Tes aturan permainan: node uji/uji.mjs
import assert from 'node:assert/strict';
import { MENU, PECAHAN, SEHARI, MATANG, GOSONG, MUAT, ORANG, TIP, Warung, buatHari, caraTotal, caraKembalian, totalPesanan, jumlah, rp } from '../src/warung.js';
import { rapikan } from '../src/simpan.js';
let gagal = 0; const uji = (n, f) => { try { f(); console.log('ok  ' + n); } catch (e) { gagal++; console.log('GAGAL ' + n + ': ' + e.message.split('\n')[0] + ' ' + (e.stack.match(/uji\.mjs:\d+/) || '')); } };
const bisaPas = (l, t) => { const s = new Set([0]); for (const u of l) for (const x of [...s]) s.add(x + u); return s.has(t); };
// Robot yang hanya mengikuti petunjuk, sama seperti anak yang menuruti layar.
function masak(w) {
  for (let i = 0; i < 400; i++) {
    const { ke } = w.saran();
    if (ke === 'sajikan') return; else if (ke === 'gelas') assert.ok(w.ambilGelas()); else if (ke === 'teko') w.tuang(0.2); else if (ke === 'es') assert.ok(w.beriEs());
    else if (ke === 'pisang') assert.ok(w.goreng()); else if (ke === 'wajan') assert.ok(w.angkat()); else if (ke === 'bakul') assert.ok(w.ambilNasi()); else if (ke === 'telur' || ke === 'tempe') assert.ok(w.beriLauk(ke));
    else if (ke === 'kertas') assert.ok(w.bungkus()); else if (ke?.[0] === 'n') assert.ok(w.buang(+ke.slice(1)));
    w.langkah(0.2);
  }
  throw new Error('petunjuk berputar-putar: ' + JSON.stringify(w.pembeli.pesanan));
}
function bayar(w) {
  let sisa = w.harusnya;
  if (w.kelas === 2) { for (const p of [...PECAHAN].reverse()) while (sisa >= p) { assert.ok(w.pegang(p)); sisa -= p; } return; }
  const cari = (i, s, l) => (s === 0 ? l : i >= w.pembeli.uang.length || s < 0 ? null : cari(i + 1, s - w.pembeli.uang[i], [...l, i]) || cari(i + 1, s, l));
  for (const i of cari(0, sisa, [])) assert.ok(w.pegang(w.pembeli.uang[i], i));
}

uji('tulisan rupiah', () => { assert.deepEqual([0, 500, 8000, 12000, 1250000].map(rp), ['Rp0', 'Rp500', 'Rp8.000', 'Rp12.000', 'Rp1.250.000']); });
uji('3.000 hari acak: pesanan sesuai kelas dan selalu bisa dibayar', () => {
  for (let b = 1; b <= 150; b++) for (const kelas of [1, 2]) for (let hari = 1; hari <= 10; hari++) {
    const h = buatHari(kelas, hari, b * 104729); assert.equal(h.length, SEHARI); assert.equal(new Set(h.map((p) => p.orang)).size, SEHARI);
    h.forEach((p, ke) => {
      assert.equal(p.total, totalPesanan(p.pesanan)); assert.ok(p.total % 1000 === 0 && p.total > 0); assert.ok(jumlah(p.pesanan.map((x) => x.n)) <= 5); assert.ok(ORANG.includes(p.orang));
      assert.equal(new Set(p.pesanan.map((x) => x.id)).size, p.pesanan.length); if (hari === 1) assert.ok(p.pesanan.every((x) => x.id === 'teh' || x.id === 'pisang'));
      if (kelas === 1) { assert.ok(p.total <= (hari <= 2 ? 10000 : 15000)); assert.ok(bisaPas(p.uang, p.total)); assert.ok(p.uang.length <= 8 && jumlah(p.uang) > p.total); }
      else { const k = jumlah(p.uang) - p.total; assert.ok(p.total <= 19000 && k > 0 && k < 20000, `total ${p.total}`); assert.ok(p.uang.length === 1 || p.total > 10000); }
      if (ke) assert.notDeepEqual(p.pesanan, h[ke - 1].pesanan);
    });
  }
});
uji('benih sama, hari sama', () => { assert.deepEqual(buatHari(2, 4, 99), buatHari(2, 4, 99)); assert.notDeepEqual(buatHari(2, 4, 99), buatHari(2, 5, 99)); });
uji('robot menuruti petunjuk: 40 hari selesai, semua tepat', () => {
  for (const kelas of [1, 2]) for (let hari = 1; hari <= 20; hari++) {
    const w = new Warung({ kelas, hari, benih: 7 }); let harap = 0;
    while (w.tahap !== 'tutup') { masak(w); assert.deepEqual(w.sajikan(), { kurang: [], lebih: [] }); harap += w.pembeli.total; assert.ok(w.jawabTotal(w.pembeli.total)); bayar(w); assert.ok(w.serahkan(), JSON.stringify(w.pembeli)); w.berikutnya(); }
    assert.deepEqual(w.catatan, { ke: SEHARI, masuk: harap, tip: SEHARI * TIP, tepat: SEHARI });
  }
});
uji('es teh: gelas dulu, teh cukup, baru es', () => {
  const w = new Warung({ kelas: 1, hari: 1, benih: 1 }); assert.equal(w.tuang(1), false); assert.equal(w.beriEs(), false); assert.ok(w.ambilGelas()); assert.equal(w.ambilGelas(), false); w.tuang(0.5); assert.equal(w.beriEs(), false);
  for (let i = 0; i < 20; i++) w.tuang(0.2); assert.equal(w.gelas.isi, 1); assert.ok(w.beriEs()); assert.deepEqual(w.nampan.map((b) => b.id), ['teh']); assert.equal(w.gelas, null);
});
uji('pisang: mentah tidak bisa diangkat, gosong harus dibuang', () => {
  const w = new Warung({ kelas: 1, hari: 1, benih: 1 }); assert.ok(w.goreng() && w.goreng() && w.goreng()); assert.equal(w.goreng(), false); assert.equal(w.angkat(), false); w.langkah(MATANG); assert.equal(w.angkat(), 'angkat'); assert.equal(w.nampan.length, 1);
  w.langkah(GOSONG); assert.equal(w.angkat(), 'buang'); assert.equal(w.angkat(), 'buang'); assert.equal(w.nampan.length, 1); assert.deepEqual(w.wajan, [null, null, null]);
});
uji('nasi: lauk satu, lalu dibungkus', () => { const w = new Warung({ kelas: 1, hari: 2, benih: 1 }); assert.equal(w.beriLauk('telur'), false); assert.ok(w.ambilNasi()); assert.equal(w.bungkus(), false); assert.ok(w.beriLauk('tempe')); assert.equal(w.beriLauk('telur'), false); assert.ok(w.bungkus()); assert.equal(w.nampan[0].id, 'tempe'); });
uji('nampan kurang atau kelebihan ditolak dengan sebabnya, dan nampan tidak pernah lebih dari muatannya', () => {
  const w = new Warung({ kelas: 1, hari: 1, benih: 1 }); assert.deepEqual(w.sajikan(), { kurang: [{ id: 'teh', n: 1 }], lebih: [] }); w.jadi('teh'); w.jadi('teh'); w.jadi('pisang'); assert.deepEqual(w.sajikan(), { kurang: [], lebih: [{ id: 'teh', n: 1 }, { id: 'pisang', n: 1 }] }); assert.equal(w.tahap, 'masak');
  masak(w); assert.equal(w.nampan.length, 1); while (w.nampan.length < MUAT) w.jadi('teh'); assert.equal(w.ambilGelas(), false); assert.equal(w.ambilNasi(), false); w.goreng(); w.langkah(MATANG); assert.equal(w.angkat(), false);
});
uji('salah hitung: tetap di pembeli yang sama, tanpa tip, uang tetap benar', () => {
  const w = new Warung({ kelas: 2, hari: 1, benih: 1 }); masak(w); w.sajikan(); const t = w.pembeli.total; assert.equal(w.jawabTotal(t + 1000), false); assert.equal(w.salah, 1); assert.ok(w.jawabTotal(t)); assert.equal(w.salah, 0);
  w.pegang(1000); assert.equal(w.serahkan(), w.kembalian === 1000); while (w.tangan.length) w.lepas(0); bayar(w); assert.ok(w.serahkan()); assert.equal(w.masuk, t); assert.equal(w.tip, 0); assert.equal(w.serahkan(), false); assert.equal(w.masuk, t);
});
uji('kelas 1 tidak bisa mengambil lembar yang sama dua kali', () => { const w = new Warung({ kelas: 1, hari: 1, benih: 1 }); masak(w); w.sajikan(); w.jawabTotal(w.pembeli.total); const u = w.pembeli.uang[0]; assert.ok(w.pegang(u, 0)); assert.equal(w.pegang(u, 0), false); assert.equal(w.pegang(99000, 1), false); assert.ok(w.lepas(0)); assert.ok(w.pegang(u, 0)); });
uji('cara menghitung selalu sampai ke jawaban yang benar', () => {
  for (let t = 1000; t < 20000; t += 1000) for (const u of [5000, 10000, 15000, 20000]) if (u > t) { const l = caraKembalian(t, u); assert.equal(l[0].dari, t); assert.equal(l.at(-1).jadi, u); assert.equal(jumlah(l.map((x) => x.tambah)), u - t); assert.ok(l.length <= 3); }
  const p = [{ id: 'teh', n: 2 }, { id: 'pisang', n: 1 }]; assert.deepEqual(caraTotal(p).map((x) => x.jadi), [3000, 6000, 8000]); assert.deepEqual(caraKembalian(8000, 10000), [{ dari: 8000, tambah: 2000, jadi: 10000 }]);
});
uji('hari yang terputus dilanjutkan dari pembeli berikutnya', () => {
  const a = { kelas: 1, hari: 3, benih: 5 }, w = new Warung(a); masak(w); w.sajikan(); w.jawabTotal(w.pembeli.total); bayar(w); w.serahkan(); w.berikutnya();
  const s = rapikan(JSON.parse(JSON.stringify({ ...a, uang: 0, jalan: w.catatan }))), x = new Warung({ ...a, lanjut: s.jalan }); assert.equal(x.ke, 1); assert.deepEqual(x.pembeli, w.pembeli); assert.deepEqual(x.catatan, w.catatan);
});
uji('simpanan aneh tidak merusak game', () => {
  for (const d of [null, 5, 'x', [], {}, { kelas: 9, hari: -1, uang: 'banyak', jalan: 7 }, { jalan: { ke: 5 } }, { jalan: { ke: 2, tepat: 9, masuk: NaN } }, { hari: 1e99, benih: -3 }]) {
    const s = rapikan(d); assert.ok([0, 1, 2].includes(s.kelas)); assert.ok(s.hari >= 1 && s.uang >= 0 && s.benih > 0); assert.deepEqual(rapikan(s), s); new Warung({ ...s, kelas: s.kelas || 1, lanjut: s.jalan });
  }
});
console.log(gagal ? `${gagal} tes gagal.` : 'Semua lolos.'); process.exit(gagal ? 1 : 0);
