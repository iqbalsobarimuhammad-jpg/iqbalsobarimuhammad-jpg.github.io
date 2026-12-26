// Tes aturan permainan: node uji/uji.mjs
import assert from 'node:assert/strict';
import { MENU, TOKO, PECAHAN, SEHARI, MATANG, GOSONG, MI_MATANG, SATE_SISI, SATE_GOSONG, MUAT, ORANG, TIP, Warung, buatHari, menuHari, caraTotal, caraKali, caraKembalian, totalPesanan, jumlah, harga, rp } from '../src/warung.js';
import { rapikan, beli, baca, tulis, keKode, dariKode } from '../src/simpan.js';
import { Bareng, SAPAAN, kabarMasak, kabarKasir, pasangAlat, rapikanKabar } from '../src/bareng.js';
import { RUMAH, tingkatkan, lanjutan, terbuka } from '../src/omah.js';
let gagal = 0; const uji = (n, f) => { try { f(); console.log('ok  ' + n); } catch (e) { gagal++; console.log('GAGAL ' + n + ': ' + e.message.split('\n')[0] + ' ' + (e.stack.match(/uji\.mjs:\d+/) || '')); } };
const bisaPas = (l, t) => { const s = new Set([0]); for (const u of l) for (const x of [...s]) s.add(x + u); return s.has(t); };
const SEMUA = ['mi', 'campur', 'sate'], KENAL = ['teh', 'pisang', 'nasi', ...SEMUA];
const AKSI = { gelas: 'ambilGelas', es: 'beriEs', pisang: 'goreng', wajan: 'angkat', bakul: 'ambilNasi', kertas: 'bungkus', mi: 'rebus', panci: 'angkatMi', telurMi: 'beriTelur', sate: 'bakar', bakar: 'urusSate', mangkuk: 'ambilMangkuk', buah: 'beriBuah', sirup: 'beriSirup' };
// Robot yang hanya mengikuti petunjuk, sama seperti anak yang menuruti layar.
function masak(w) {
  for (let i = 0; i < 600; i++) {
    const { ke } = w.saran();
    if (ke === 'sajikan') return; else if (ke === 'teko') w.tuang(0.2); else if (ke === 'telur' || ke === 'tempe') assert.ok(w.beriLauk(ke)); else if (ke?.[0] === 'n') assert.ok(w.buang(+ke.slice(1))); else if (ke) assert.ok(w[AKSI[ke]](), ke);
    w.langkah(0.2);
  }
  throw new Error('petunjuk berputar-putar: ' + JSON.stringify(w.pembeli.pesanan));
}
function bayar(w) {
  let sisa = w.harusnya;
  if (w.kelas > 1) { for (const p of [...PECAHAN[w.kelas]].reverse()) while (sisa >= p) { assert.ok(w.pegang(p)); sisa -= p; } return; }
  const cari = (i, s, l) => (s === 0 ? l : i >= w.pembeli.uang.length || s < 0 ? null : cari(i + 1, s - w.pembeli.uang[i], [...l, i]) || cari(i + 1, s, l));
  for (const i of cari(0, sisa, [])) assert.ok(w.pegang(w.pembeli.uang[i], i));
}

uji('tulisan rupiah', () => { assert.deepEqual([0, 500, 8000, 12000, 1250000].map(rp), ['Rp0', 'Rp500', 'Rp8.000', 'Rp12.000', 'Rp1.250.000']); });
uji('8.000 hari acak: pesanan sesuai kelas dan selalu bisa dibayar', () => {
  const besar = {};
  for (let b = 1; b <= 100; b++) for (const kelas of [1, 2, 3, 4]) for (let hari = 1; hari <= 10; hari++) for (const punya of [[], SEMUA]) {
    const h = buatHari(kelas, hari, b * 104729, { punya, kenal: KENAL }), ada = menuHari(hari, punya); assert.equal(h.length, SEHARI); assert.equal(new Set(h.map((p) => p.orang)).size, SEHARI);
    h.forEach((p, ke) => {
      const n = jumlah(p.pesanan.map((x) => x.n)), k = jumlah(p.uang) - p.total; besar[kelas] = Math.max(besar[kelas] || 0, p.total);
      assert.equal(p.total, totalPesanan(p.pesanan, kelas)); assert.ok(p.total % (kelas === 4 ? 500 : 1000) === 0 && p.total > 0); assert.ok(n <= (kelas > 2 ? 6 : 5) && n <= MUAT); assert.ok(ORANG.includes(p.orang)); assert.ok(p.pesanan.every((x) => ada.includes(x.id)));
      assert.equal(new Set(p.pesanan.map((x) => x.id)).size, p.pesanan.length); assert.ok(k > 0);
      if (kelas === 1) { assert.ok(p.total <= (hari <= 2 ? 10000 : 15000)); assert.ok(bisaPas(p.uang, p.total)); assert.ok(p.uang.length <= 8); }
      else { assert.ok(k < Math.max(...p.uang) && p.uang.length <= 2, `kelas ${kelas}: ${p.total} dibayar ${p.uang}`); assert.ok(p.uang.length === 1 || p.total > 10000 && p.uang.every((u) => k < u), `${p.total} ${p.uang}`); assert.ok(p.uang.every((u) => u <= [0, 0, 20000, 50000, 100000][kelas])); if (kelas === 2) assert.ok(p.total <= 19000); if (kelas === 3) assert.ok(p.total < 50000); }
      if (ke) assert.notDeepEqual(p.pesanan, h[ke - 1].pesanan);
    });
  }
  console.log('    total terbesar tiap kelas', JSON.stringify(besar)); assert.ok(besar[3] > 40000 && besar[4] > 55000);
});
uji('benih sama, hari sama', () => { assert.deepEqual(buatHari(2, 4, 99), buatHari(2, 4, 99)); assert.notDeepEqual(buatHari(2, 4, 99), buatHari(2, 5, 99)); });
uji('makanan baru dipesan sendirian dulu', () => {
  assert.deepEqual(buatHari(1, 1, 5).slice(0, 2).map((p) => p.pesanan), [[{ id: 'teh', n: 1 }], [{ id: 'pisang', n: 2 }]]); assert.deepEqual(buatHari(1, 2, 5, { kenal: ['teh', 'pisang'] })[0].pesanan, [{ id: 'telur', n: 1 }]);
  const h = buatHari(3, 6, 5, { kenal: ['teh', 'pisang', 'nasi'], punya: SEMUA, mulai: 2 }); assert.deepEqual(h.slice(2).map((p) => p.pesanan[0].id), SEMUA); assert.deepEqual(h.map((p) => p.baru), [false, false, true, true, true]);
});
uji('robot menuruti petunjuk: 160 hari selesai, semua tepat', () => {
  for (const kelas of [1, 2, 3, 4]) for (let hari = 1; hari <= 20; hari++) for (const punya of [[], [...SEMUA, 'kompor', 'teko', 'wajan', 'kucing', 'lampu']]) {
    const w = new Warung({ kelas, hari, benih: 7, punya }), tip = punya.length ? TIP + 1000 : TIP; let harap = 0;
    while (w.tahap !== 'tutup') { masak(w); assert.deepEqual(w.sajikan(), { kurang: [], lebih: [] }); harap += w.pembeli.total; assert.ok(w.jawabTotal(w.pembeli.total)); bayar(w); assert.ok(w.serahkan(), JSON.stringify(w.pembeli)); w.berikutnya(); if (w.tahap === 'untung') { assert.equal(w.jawabUntung(1), false); assert.ok(w.jawabArah(w.untung > 0)); assert.ok(w.jawabUntung(Math.abs(w.untung))); } }
    assert.equal(w.masuk, harap); if (kelas === 4) assert.equal(w.tambahan, 5000, "bonus"); assert.equal(w.tip, SEHARI * tip); assert.equal(w.tepat, SEHARI, "tepat"); assert.ok(kelas === 4 && hari % 5 === 0 ? w.untung < 0 && w.untung >= -30000 : w.untung > 0); assert.ok(w.untung % 500 === 0); assert.equal(w.tabungan, harap + w.tip - (kelas === 4 ? w.keluar : 0));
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
uji('mi: rebus, angkat ke mangkuk, beri telur', () => {
  const w = new Warung({ kelas: 1, hari: 3, benih: 1, punya: ['mi'] }); assert.equal(w.angkatMi(), false); assert.ok(w.rebus()); assert.equal(w.rebus(), false); assert.equal(w.angkatMi(), false); w.langkah(MI_MATANG); assert.equal(w.siap(1), 1); assert.ok(w.angkatMi()); assert.ok(w.rebus()); w.langkah(99); assert.equal(w.angkatMi(), false); assert.ok(w.beriTelur()); assert.equal(w.beriTelur(), false); assert.equal(w.nampan[0].id, 'mi'); assert.ok(w.angkatMi());
});
uji('es campur: es, buah, sirup, berurutan', () => { const w = new Warung({ kelas: 1, hari: 3, benih: 1, punya: ['campur'] }); assert.equal(w.beriBuah(), false); assert.ok(w.ambilMangkuk()); assert.equal(w.beriSirup(), false); assert.ok(w.beriBuah()); assert.equal(w.beriBuah(), false); assert.ok(w.beriSirup()); assert.equal(w.nampan[0].id, 'campur'); assert.equal(w.campur, null); });
uji('sate: dibakar dua sisi, bisa gosong, dan gosong menambah modal', () => {
  const w = new Warung({ kelas: 4, hari: 3, benih: 1, punya: ['sate'] }); assert.ok(w.bakar()); assert.equal(w.urusSate(), false); w.langkah(SATE_SISI); assert.equal(w.urusSate(), 'balik'); assert.equal(w.urusSate(), false); w.langkah(SATE_SISI); assert.equal(w.urusSate(), 'angkat'); assert.equal(w.nampan[0].id, 'sate'); assert.equal(w.modal, 0);
  w.bakar(); w.langkah(SATE_GOSONG); assert.equal(w.urusSate(), 'buang'); assert.equal(w.bahan, MENU.sate.modal);
});
uji('alat dari toko: kompor lebih cepat, wajan ajaib tidak gosong, menu yang belum dibeli tidak bisa dibuat', () => {
  const w = new Warung({ kelas: 1, hari: 3, benih: 1, punya: ['kompor', 'wajan', 'sate'] }); w.goreng(); w.bakar(); w.langkah(MATANG / 1.7 + 0.01); assert.equal(w.angkat(), 'angkat'); w.goreng(); w.langkah(999); assert.equal(w.angkat(), 'angkat'); assert.equal(w.urusSate(), 'balik'); assert.equal(w.rebus(), false); assert.equal(w.ambilMangkuk(), false);
});
uji('toko: uang berkurang pas, tidak bisa dobel, tidak bisa kurang uang', () => {
  assert.equal(new Set(TOKO.map((t) => t.id)).size, TOKO.length); const d = rapikan({ uang: 95000 }); assert.ok(beli(d, 'mi')); assert.deepEqual([d.uang, d.punya], [45000, ['mi']]); assert.equal(beli(d, 'mi'), false); assert.equal(beli(d, 'sate'), false); assert.equal(beli(d, 'emas'), false); assert.ok(beli(d, 'kipas')); assert.equal(d.uang, 0); assert.deepEqual(rapikan(JSON.parse(JSON.stringify(d))), d);
});
uji('mode ramai: 8 pembeli, bonus cepat, dan kehabisan sabar tidak mengusir pembeli', () => {
  const w = new Warung({ kelas: 2, hari: 5, benih: 3, ramai: true, kenal: KENAL }); assert.equal(w.antre.length, 8); assert.equal(new Set(w.antre.map((p) => p.orang)).size, 8);
  masak(w); w.sajikan(); assert.ok(w.cepat); w.jawabTotal(w.pembeli.total); bayar(w); w.serahkan(); assert.equal(w.tip, 2 * TIP); w.berikutnya(); w.langkah(9999); assert.equal(w.sabar, 0); masak(w); assert.ok(w.sajikan()); w.jawabTotal(w.pembeli.total); bayar(w); w.serahkan(); assert.equal(w.tip, 3 * TIP);
  const b = new Warung({ kelas: 2, hari: 5, benih: 3, ramai: true }), s = b.sabar; b.langkah(5); assert.equal(b.sabar, s); assert.equal(rapikan({ ramai: true, jalan: { ke: 7, masuk: 1, tip: 0, tepat: 1 } }).jalan.ke, 7); assert.equal(rapikan({ jalan: { ke: 7, masuk: 1, tip: 0, tepat: 1 } }).jalan, null);
});
uji('kelas 4: salah untung tidak dapat bonus', () => { const w = new Warung({ kelas: 4, hari: 6, benih: 3, lanjut: { ke: 5, masuk: 90000, tip: 0, tepat: 0, modal: 50000 } }); assert.equal(w.tahap, 'untung'); assert.equal(w.jawabArah(false), false); assert.ok(w.jawabArah(true)); assert.equal(w.jawabUntung(1), false); assert.ok(w.jawabUntung(40000)); assert.equal(w.tambahan, 0); assert.equal(w.tahap, 'tutup'); });
uji('rumah: urut, butuh rumah tingkat, uang pas, dan bisa sampai lengkap', () => {
  const d = rapikan({ uang: 139999 }); assert.equal(tingkatkan(d, 'dapur'), false); assert.ok(tingkatkan(d, 'rumah')); assert.deepEqual([d.uang, d.rumah.rumah], [39999, 1]); assert.equal(tingkatkan(d, 'tidur'), false); assert.equal(tingkatkan(d, 'istana'), false); assert.equal(terbuka(d.rumah, 'dapur'), false);
  const harga = jumlah(RUMAH.flatMap((b) => b.tingkat.map((t) => t[1]))); d.uang = harga - 100000; for (const b of RUMAH) while (lanjutan(d.rumah, b.id)) assert.ok(tingkatkan(d, b.id), b.id); assert.equal(d.uang, 0); assert.equal(tingkatkan(d, 'rumah'), false); assert.deepEqual(rapikan(JSON.parse(JSON.stringify(d))), d); console.log('    harga semua isi rumah', rp(harga));
  assert.deepEqual(Object.values(rapikan({ rumah: { rumah: 9, tidur: -1, tv: '2', sofa: 3 } }).rumah), RUMAH.map(() => 0));
});
uji('simpanan: cadangan dipakai kalau yang utama rusak', () => {
  const t = new Map(), toko = { getItem: (k) => t.get(k) ?? null, setItem: (k, v) => t.set(k, v) }, a = rapikan({ kelas: 3, hari: 5, uang: 100 }); tulis(a, toko); a.uang = 200; a.hari = 6; tulis(a, toko); assert.equal(baca(toko).uang, 200); t.set('warungcilik', '{"kelas":3,"ha'); assert.equal(baca(toko).uang, 100); assert.equal(baca(toko).hari, 5);
  tulis(a, toko); assert.equal(baca(toko).uang, 200); t.set('warungcilik', 'null'); assert.equal(baca(toko).uang, 100); // tulisan rusak tidak pernah menimpa cadangan
  assert.equal(tulis(a, { getItem: () => null, setItem: () => { throw new Error('penuh'); } }), false);
});
uji('kode simpanan: bolak-balik sama, salah satu huruf ketahuan', () => {
  const a = rapikan({ kelas: 4, hari: 31, uang: 456500, benih: 99, ramai: true, punya: ['mi', 'kucing'], kenal: ['teh', 'mi'], rumah: { rumah: 2, tv: 1 }, jalan: { ke: 6, masuk: 90500, tip: 3000, tepat: 4, modal: 50000 } }), k = keKode(a); assert.match(k, /^WC1[\w-]+$/); console.log('    panjang kode', k.length); assert.deepEqual(dariKode(k), a); assert.deepEqual(dariKode(` ${k.slice(0, 40)}\n${k.slice(40)} `), a);
  for (let i = 0; i < k.length; i++) { assert.equal(dariKode(k.slice(0, i) + (k[i] === 'A' ? 'B' : 'A') + k.slice(i + 1)), null); assert.equal(dariKode(k.slice(0, i)), null); } for (const x of ['', 'halo', null, 'WC1', '{}']) assert.equal(dariKode(x), null);
});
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
  for (let t = 1000; t < 20000; t += 1000) for (const u of [5000, 10000, 15000, 20000, 50000]) if (u > t) { const l = caraKembalian(t, u); assert.equal(l[0].dari, t); assert.equal(l.at(-1).jadi, u); assert.equal(jumlah(l.map((x) => x.tambah)), u - t); assert.ok(l.length <= 3); }
  for (let t = 500; t < 100000; t += 500) { const l = caraKembalian(t, 100000); assert.equal(jumlah(l.map((x) => x.tambah)), 100000 - t); assert.ok(l.length <= 4); }
  const p = [{ id: 'teh', n: 2 }, { id: 'pisang', n: 1 }]; assert.deepEqual(caraTotal(p, 2).map((x) => x.jadi), [3000, 6000, 8000]); assert.deepEqual(caraKali(p, 4).map((x) => x.jadi), [7000, 2500]); assert.deepEqual(caraKembalian(8000, 10000), [{ dari: 8000, tambah: 2000, jadi: 10000 }]);
});
uji('hari yang terputus dilanjutkan dari pembeli berikutnya', () => {
  const a = { kelas: 4, hari: 3, benih: 5, kenal: KENAL, punya: SEMUA }, w = new Warung(a); masak(w); w.sajikan(); w.jawabTotal(w.pembeli.total); bayar(w); w.serahkan(); w.berikutnya();
  const s = rapikan(JSON.parse(JSON.stringify({ ...a, uang: 0, jalan: w.catatan }))), x = new Warung({ ...a, lanjut: s.jalan }); assert.equal(x.ke, 1); assert.deepEqual(x.pembeli, w.pembeli); assert.deepEqual(x.catatan, w.catatan);
});
uji('simpanan aneh tidak merusak game', () => {
  for (const d of [null, 5, 'x', [], {}, { kelas: 9, hari: -1, uang: 'banyak', jalan: 7 }, { jalan: { ke: 5 } }, { jalan: { ke: 2, tepat: 9, masuk: NaN } }, { hari: 1e99, benih: -3 }, { punya: ['mi', 'mi', 7, 'x'], kenal: 'teh' }, { punya: {}, kenal: [null, 'teh'] }]) {
    const s = rapikan(d); assert.ok([0, 1, 2, 3, 4].includes(s.kelas)); assert.ok(s.hari >= 1 && s.uang >= 0 && s.benih > 0); assert.deepEqual(rapikan(s), s); new Warung({ ...s, kelas: s.kelas || 1, lanjut: s.jalan });
  }
});
uji('simpanan fase 1 tetap terbuka dengan isi yang sama', () => {
  const s = rapikan({ v: 1, kelas: 2, hari: 4, uang: 68000, benih: 4242, bisu: true, jalan: { ke: 2, masuk: 15000, tip: 2000, tepat: 2 } }); assert.deepEqual([s.kelas, s.hari, s.uang, s.benih, s.bisu, s.punya, s.kenal], [2, 4, 68000, 4242, true, [], ['teh', 'pisang', 'nasi']]); assert.deepEqual(s.jalan, { ke: 2, masuk: 15000, tip: 2000, tepat: 2, modal: 0 });
});
// ---- main bareng: dua HP tiruan dengan jaringan yang boleh hilang, telat, atau putus ----
function duaHP({ kelas = [2, 1], kenal = [KENAL, KENAL], ramai = false, hilang = 0, r = Math.random } = {}) {
  const pos = [], hp = [0, 1].map((i) => { const h = { i, log: [] }, c = (j) => (...a) => h.log.push([j, ...a]);
    h.jala = { kirim: (id, s) => { if (s.startsWith('{"t":"p"') && r() < hilang) return; pos.push([1 - i, s]); }, putus: c('jalaputus') };
    h.b = new Bareng({ tuan: i === 0, nama: ['Dito', 'Rina'][i], kelas: kelas[i], kenal: kenal[i], ramai, on: { minta: c('minta'), lobi: c('lobi'), ditolak: c('tolak'), sapa: c('sapa'), putus: c('putus'), mulai: (a, peran) => { h.log.push(['mulai', a, peran]); h.w = new Warung({ ...a, peran }); h.peran = peran; h.usai = false; },
      kabar: (d) => { const w = h.w; if (h.peran === 'masak') { Object.assign(w, { masuk: d.masuk, tip: d.tip, tepat: d.tepat, modal: d.modal, tambahan: d.tambahan }); h.lawan = d; } else { w.gosong = d.gosong; w.terimaSaji(d.saji); if (w.tahap !== 'tutup') pasangAlat(w, d.ke === w.ke ? d.alat : null); } } } }); return h; });
  const antar = () => { while (pos.length) { const [i, s] = pos.shift(); hp[i].b.pesan(hp[i].jala, 'k', s); } };
  const detak = (dt) => { for (const h of hp) h.b.detak(dt, () => (h.peran === 'masak' ? kabarMasak(h.w, 0) : kabarKasir(h.w))); antar(); };
  const ikut = () => { hp[0].b.tersambung(hp[0].jala, 'k'); hp[1].b.tersambung(hp[1].jala, 'k'); antar(); }; return { hp, pos, antar, detak, ikut };
}
function mainkan(s, { cepatMasak = 1, cepatKasir = 1 } = {}) { // dua robot bekerja berbarengan sampai warung tutup
  const M = s.hp.find((h) => h.peran === 'masak'), K = s.hp.find((h) => h.peran === 'kasir');
  for (let i = 0; i < 4000; i++) {
    const m = M.w, k = K.w;
    if (i % cepatMasak === 0) { if (m.tahap === 'masak') { const { ke } = m.saran(); if (ke === 'sajikan') assert.ok(m.sajikan()); else if (ke === 'teko') m.tuang(0.2); else if (ke === 'telur' || ke === 'tempe') m.beriLauk(ke); else if (ke) m[AKSI[ke]](); } else if (m.tahap === 'pamit') m.berikutnya(); }
    if (i % cepatKasir === 0) { if (k.tahap === 'total') assert.ok(k.jawabTotal(k.pembeli.total)); else if (k.tahap === 'bayar') { assert.ok(k.saji.length > k.ke); bayar(k); assert.ok(k.serahkan()); } else if (k.tahap === 'pamit') k.berikutnya(); else if (k.tahap === 'untung') { if (!k.arah) k.jawabArah(k.untung > 0); else k.jawabUntung(Math.abs(k.untung)); } }
    if (k.tahap === 'tutup') K.b.selesai(kabarKasir(k)); m.langkah(0.2); s.detak(0.2); if (M.lawan?.tahap === 'tutup' && m.tahap === 'tunggu') m.tahap = 'tutup'; if (m.tahap === 'tutup' && k.tahap === 'tutup') return [M, K];
  }
  throw new Error(`macet: ${M.w.tahap} ${M.w.ke}, ${K.w.tahap} ${K.w.ke}`);
}
uji('main bareng: masuk harus diizinkan, tugas bisa ditukar, hitungan ikut kelas kasir', () => {
  const s = duaHP({ kelas: [4, 1], kenal: [KENAL, []] }), [a, b] = s.hp; s.ikut(); assert.deepEqual(a.log, [['minta', 'Rina']]); assert.equal(b.log.length, 0); b.b.kirim({ t: 'tukar' }); b.b.kirim({ t: 'x', i: 1 }); s.antar(); assert.equal(a.log.length, 1); // belum diizinkan: tidak bisa apa-apa
  a.b.jawab(true); s.antar(); assert.equal(b.b.rekan.nama, 'Dito'); assert.equal(a.b.akuMasak, true); assert.equal(b.b.akuMasak, false); b.b.tukar(); s.antar(); assert.equal(a.b.akuMasak, false); assert.equal(b.b.akuMasak, true);
  a.b.mulai({ hari: 2, nomor: 1, punya: ['sate'], benih: 77 }); s.antar(); assert.equal(b.w.kelas, 4); assert.equal(b.peran, 'masak'); assert.deepEqual(a.w.antre, b.w.antre); assert.equal(b.w.pembeli.baru, true); // si adik belum kenal makanannya, jadi diajari
  a.b.tukar(); a.b.mulai({ hari: 2, nomor: 2, punya: [], benih: 78 }); s.antar(); assert.equal(b.w.kelas, 1); assert.equal(b.peran, 'kasir'); assert.equal(a.w.pembeli.baru, false);
});
uji('main bareng: 320 hari robot, uang di dua HP selalu sama walau pesan hilang', () => {
  let n = 0; for (let x = 1; x <= 40; x++) for (const kelas of [1, 2, 3, 4]) for (const ramai of [false, true]) {
    let a = x * 7919 + kelas; const r = () => { a = Math.imul(a ^ (a >>> 13), 1274126177) >>> 0; return a / 4294967296; };
    const s = duaHP({ kelas: [2, kelas], ramai, hilang: (x % 4) * 0.25, r }); s.ikut(); s.hp[0].b.jawab(true); s.antar(); s.hp[0].b.mulai({ hari: x % 12 + 1, nomor: 1, punya: x % 2 ? SEMUA : [], benih: x * 104729 }); s.antar();
    const [M, K] = mainkan(s, { cepatMasak: 1 + (x % 3), cepatKasir: 1 + (x % 5) * 2 }); assert.equal(M.w.setoran, K.w.setoran); assert.equal(M.w.untung, K.w.untung); assert.equal(K.w.tepat, K.w.antre.length); assert.equal(M.w.masuk, jumlah(K.w.antre.map((p) => p.total))); n++;
  } assert.equal(n, 320);
});
uji('main bareng: kasir menunggu makanan, dan melihat meja juru masak', () => {
  const s = duaHP(); s.ikut(); s.hp[0].b.jawab(true); s.antar(); s.hp[0].b.mulai({ hari: 1, nomor: 1, punya: [], benih: 5 }); s.antar(); const [m, k] = s.hp.map((h) => h.w);
  assert.equal(k.tahap, 'total'); assert.ok(k.jawabTotal(k.pembeli.total)); assert.equal(k.tahap, 'antar'); assert.equal(k.pegang(1000), false); m.ambilGelas(); m.tuang(1); s.detak(0.2); assert.ok(k.gelas.isi > 0.6); masak(m); s.detak(0.2); assert.equal(k.nampan.length, m.nampan.length); m.sajikan(); s.detak(0.2); assert.equal(k.tahap, 'bayar'); assert.equal(k.nampan.length, 0);
});
uji('main bareng: ditolak, penuh, beda versi, sapaan, putus, dan pesan rusak', () => {
  let s = duaHP(), [a, b] = s.hp; s.ikut(); a.b.jawab(false); s.antar(); assert.deepEqual(b.log.at(-1), ['tolak', 'tolak']); assert.deepEqual(a.log.at(-1), ['minta', null]);
  s = duaHP(); [a, b] = s.hp; a.b.tersambung(a.jala, 'k'); a.b.pesan(a.jala, 'k', '{"t":"halo","v":3,"nama":"Budi","tokoh":{}}'); assert.match(s.pos[0][1], /tolak.*versi/); // pemain DuniaKu salah masuk
  s = duaHP(); [a, b] = s.hp; s.ikut(); a.b.jawab(true); s.antar(); a.b.tersambung(a.jala, 'z'); a.b.pesan(a.jala, 'z', JSON.stringify({ t: 'halo', v: 'warung1', nama: 'Orang', kelas: 1, kenal: [] })); assert.match(s.pos.at(-1)[1], /penuh/); s.pos.length = 0;
  assert.ok(b.b.sapa(0)); assert.equal(b.b.sapa(1), false); s.antar(); assert.deepEqual(a.log.at(-1), ['sapa', 0]); assert.equal(b.b.sapa(SAPAAN.length), false);
  a.b.mulai({ hari: 1, nomor: 1, punya: [], benih: 5 }); s.antar(); for (const x of ['', '{', 'null', '[]', '{"t":"p","no":1,"d":null}', '{"t":"p","no":1,"d":{"saji":"x","alat":{"nampan":[{"id":"constructor","dari":"gelas","u":1},null,{"id":"teh","dari":"bulan","u":2}],"wajan":[{"t":"x"}],"gelas":{}}}}', '{"t":"mulai","atur":{"no":9,"kelas":9}}', '{"t":"lobi","nama":"<img src=x>","kelas":"a"}']) b.b.pesan(b.jala, 'k', x);
  assert.equal(b.w.nampan.length, 0); assert.equal(b.w.wajan[0].t, 0); assert.equal(b.b.rekan.nama, 'img srcx'); for (const x of ['{"t":"p","no":1,"d":{"masuk":-5,"tahap":"x","tip":1e99}}']) a.b.pesan(a.jala, 'k', x); assert.deepEqual([a.w.masuk, a.w.tip, a.lawan.tahap], [0, 0, 'total']);
  b.b.terputus(b.jala, 'k'); assert.deepEqual(b.log.at(-1), ['putus', 'img srcx']); assert.equal(rapikanKabar(7), null);
});
uji('main bareng: teman hilang, sisanya dilanjutkan sendiri dengan uang yang sama', () => {
  for (const peran of ['masak', 'kasir']) for (const kelas of [2, 4]) {
    const o = { kelas: 2, hari: 3, benih: 9, punya: [], kenal: KENAL, antre: buatHari(kelas, 3, 9, { kenal: KENAL }) }, w = new Warung({ ...o, kelas, peran: '', lanjut: { ke: 2, masuk: 15000, tip: 2000, tepat: 2, modal: kelas === 4 ? 7000 : 0 } });
    while (w.tahap !== 'tutup') { if (w.tahap === 'untung') { w.jawabArah(w.untung > 0); w.jawabUntung(Math.abs(w.untung)); break; } masak(w); w.sajikan(); w.jawabTotal(w.pembeli.total); bayar(w); w.serahkan(); w.berikutnya(); } assert.equal(w.ke, SEHARI); assert.ok(w.setoran > 0);
  }
});
console.log(gagal ? `${gagal} tes gagal.` : 'Semua lolos.'); process.exit(gagal ? 1 : 0);
