// node uji/uji.mjs
import assert from 'node:assert/strict';
const gudang = new Map();
globalThis.localStorage = { getItem: (k) => gudang.get(k) ?? null, setItem: (k, v) => { gudang.set(k, String(v)); }, removeItem: (k) => { gudang.delete(k); } };
const P = await import('../src/permainan.js'), D = await import('../src/data.js'), S = await import('../src/simpan.js');
let n = 0; const uji = (nama, f) => { f(); n++; console.log('ok  ' + nama); };
const kosongkan = (k) => { for (const p of k.petak) p.isi = null; return k; };
const pakai = (k, alat, i) => { k.alat = alat; return P.kerjakan(k, i); };

uji('bayam: cangkul, tanam, siram 4 hari, panen, setor, dibayar', () => {
  const k = kosongkan(P.baru({ benih: 1 }));
  assert.ok(pakai(k, 'benih', 0).gagal); assert.equal(pakai(k, 'cangkul', 0).aksi, 'cangkul'); assert.equal(pakai(k, 'benih', 0).aksi, 'tanam'); assert.equal(k.benih.bayam, 8);
  for (let h = 0; h < 4; h++) { assert.equal(k.petak[0].siap, false); assert.equal(pakai(k, 'penyiram', 0).aksi, 'siram'); assert.ok(pakai(k, 'penyiram', 0).gagal); P.tidur(k); }
  assert.equal(P.tawaran(k, 0).aksi, 'panen'); assert.equal(pakai(k, 'palu', 0).dapat, 'bayam'); assert.equal(k.petak[0].tanam, null);
  const uang = k.kredit; P.setor(k, 'bayam', 5); assert.equal(k.kredit, uang + 0); const r = P.tidur(k); assert.equal(r.kredit, 25); assert.equal(k.kredit, uang + 25); assert.equal(k.pangan, 25);
});
uji('tidak disiram = tidak tumbuh, tapi tidak mati', () => {
  const k = kosongkan(P.baru({ benih: 1 })); pakai(k, 'cangkul', 3); pakai(k, 'benih', 3); for (let i = 0; i < 10; i++) P.tidur(k);
  assert.equal(k.petak[3].umur, 0); assert.equal(k.petak[3].tanam, 'bayam'); assert.equal(k.petak[3].layu, false);
});
uji('cabai berbuah lagi tiap 3 hari', () => {
  const k = kosongkan(P.baru({ benih: 1 })); P.beli(k, 'cabai'); k.benihPilih = 'cabai'; pakai(k, 'cangkul', 0); pakai(k, 'benih', 0);
  const siap = []; for (let h = 1; h <= 15; h++) { pakai(k, 'penyiram', 0); P.tidur(k); if (k.petak[0].siap) { siap.push(h); pakai(k, 'penyiram', 0); } }
  assert.deepEqual(siap.slice(0, 4), [6, 9, 12, 15]);
});
uji('ganti musim: yang tidak cocok layu, yang cocok bertahan', () => {
  const k = kosongkan(P.baru({ benih: 1 })); k.hari = 30; P.beli(k, 'cabai'); k.benihPilih = 'cabai'; pakai(k, 'cangkul', 0); pakai(k, 'benih', 0); k.benihPilih = 'bayam'; pakai(k, 'cangkul', 1); pakai(k, 'benih', 1);
  const r = P.tidur(k); assert.equal(r.musimBaru, 1); assert.equal(k.petak[0].layu, true); assert.equal(k.petak[1].layu, false); assert.equal(pakai(k, 'sabit', 0).dari, 'layu'); assert.equal(k.petak[0].tanam, null);
  k.benih.cabai = 1; k.benihPilih = 'cabai'; assert.ok(pakai(k, 'benih', 0).gagal);
  assert.equal(P.sempat('semangka', 17), true); assert.equal(P.sempat('semangka', 18), false); assert.equal(P.sempat('jagung', 29), true); assert.equal(P.sempat('jagung', 55), false);
});
uji('alat salah atau tenaga habis: tidak ada yang berubah', () => {
  const k = P.baru({ benih: 1 }), i = k.petak.findIndex((p) => p.isi === 'puing'), a = JSON.stringify({ ...k, alat: 'sabit' }); k.alat = 'sabit'; assert.ok(P.kerjakan(k, i).gagal); assert.equal(JSON.stringify(k), a);
  k.tenaga = 4; k.alat = 'palu'; assert.ok(P.kerjakan(k, i).lelah); assert.equal(k.petak[i].isi, 'puing'); assert.equal(k.tenaga, 4);
});
uji('tangan kosong: bisa memanen, tidak bisa kerja lain, dan ikut tersimpan', () => {
  const k = kosongkan(P.baru({ benih: 1 })); assert.ok(pakai(k, 'tangan', 0).gagal); assert.equal(k.tenaga, 100); pakai(k, 'cangkul', 0); pakai(k, 'benih', 0); assert.ok(pakai(k, 'tangan', 0).gagal); k.petak[0].siap = true; assert.equal(pakai(k, 'tangan', 0).dapat, 'bayam');
  S.simpan(3, k); assert.equal(S.muat(3).k.alat, 'tangan'); S.hapus(3);
});
uji('air terbatas dan bisa diisi', () => {
  const k = kosongkan(P.baru({ benih: 1 })); k.air = 1; for (const i of [0, 1]) pakai(k, 'cangkul', i); assert.equal(pakai(k, 'penyiram', 0).aksi, 'siram'); assert.ok(pakai(k, 'penyiram', 1).gagal); assert.ok(P.isiAir(k)); assert.equal(P.isiAir(k), false); assert.equal(pakai(k, 'penyiram', 1).aksi, 'siram');
});
uji('tidur larut dan ambruk mengurangi tenaga', () => {
  const k = P.baru(); k.tenaga = 3; k.menit = 22 * 60; P.tidur(k); assert.equal(k.tenaga, 100); k.menit = 25 * 60; P.tidur(k); assert.equal(k.tenaga, 75); assert.equal(P.maju(k, 5000), true); assert.equal(P.tidur(k).pingsan, true); assert.equal(k.tenaga, 50); assert.equal(k.menit, 360);
});
uji('beli, makan, dan setor tidak bisa curang', () => {
  const k = P.baru(); k.kredit = 9; assert.ok(P.beli(k, 'bayam').gagal); assert.ok(P.setor(k, 'tomat', 3).gagal); k.hasil.tomat = 1; assert.ok(P.makan(k, 'tomat').gagal); k.tenaga = 95; P.makan(k, 'tomat'); assert.equal(k.tenaga, 100); assert.equal(k.hasil.tomat, undefined);
});
uji('kalender', () => { assert.equal(P.musimKe(30), 0); assert.equal(P.musimKe(31), 1); assert.equal(P.tanggal(31), 1); assert.equal(P.tahun(120), 1); assert.equal(P.tahun(121), 2); assert.equal(P.musimKe(121), 0); assert.equal(P.jam(375), '06.10'); assert.equal(P.jam(1500), '01.00'); });

uji('simpan dan muat sama persis, cadangan dipakai kalau rusak', () => {
  const k = P.baru({ nama: 'Uji', rupa: 1, benih: 5 }); pakai(k, 'cangkul', 64); k.tempat = { x: 1.5, z: 2 }; assert.ok(S.simpan(1, k));
  const { waktu, ...m } = S.muat(1).k; assert.deepEqual(m, k); k.kredit = 777; S.simpan(1, k); assert.equal(S.muat(1).k.kredit, 777);
  gudang.set('benih.slot1', gudang.get('benih.slot1').slice(0, 200)); const c = S.muat(1); assert.equal(c.cadangan, true); assert.equal(c.k.kredit, 150);
  k.kredit = 888; S.simpan(1, k); assert.equal(JSON.parse(gudang.get('benih.cadang1')).kredit, 150, 'yang rusak tidak menimpa cadangan');
  gudang.set('benih.slot2', JSON.stringify({ ...k, versi: 99 })); assert.ok(S.muat(2).rusak); assert.ok(S.muat(3).kosong); S.hapus(1); assert.ok(S.muat(1).kosong);
});
uji('simpanan aneh dirapikan', () => { const k = P.baru(); k.tenaga = 9999; k.benih = { bayam: -3, batu: 5, cabai: 2 }; k.menit = 'x'; const r = S.rapikan(JSON.parse(JSON.stringify(k))); assert.equal(r.tenaga, 100); assert.deepEqual(r.benih, { cabai: 2 }); assert.equal(r.menit, 360); });

// Robot pemain: seberapa cepat pemain biasa mencapai target?
function robot(maksPetak, pilih) {
  const k = P.baru({ benih: 7 }); let target = null;
  for (let h = 0; h < 90 && !target; h++) {
    const kerja = (alat, i) => { k.alat = alat; if (alat === 'penyiram' && !k.air) P.isiAir(k); return P.kerjakan(k, i); };
    k.petak.forEach((p, i) => { if (p.siap) P.kerjakan(k, i); });
    k.petak.forEach((p, i) => { if (p.tanam && !p.basah) kerja('penyiram', i); });
    for (const id of Object.keys(k.hasil)) P.setor(k, id, 99);
    for (let i = 0; i < 70; i++) {
      const p = k.petak[i]; if (p.tanam && !p.layu) continue; if (k.petak.filter((q) => q.tanam).length >= maksPetak || k.tenaga < 12) break;
      if (p.isi || p.layu) kerja(p.isi === 'puing' ? 'palu' : 'sabit', i); if (!p.olah) kerja('cangkul', i);
      if (!Object.keys(k.benih).some((b) => P.sempat(b, k.hari))) { const id = pilih.find((b) => P.sempat(b, k.hari) && k.kredit >= D.TANAMAN[b].benih); if (!id) break; P.beli(k, id); }
      k.benihPilih = Object.keys(k.benih).find((b) => P.sempat(b, k.hari)); kerja('benih', i); kerja('penyiram', i);
    }
    if (P.tidur(k).target) target = k.hari;
  }
  return { hari: target, kredit: k.kredit, misi: k.misi };
}
uji('target Tahap 1 tercapai di musim pertama kalau rajin', () => {
  const santai = robot(12, ['bayam']), biasa = robot(22, ['tomat', 'jagung', 'bayam']), rajin = robot(34, ['semangka', 'tomat', 'jagung', 'bayam']);
  console.log('    santai', santai, '\n    biasa ', biasa, '\n    rajin ', rajin);
  assert.ok(biasa.hari >= 12 && biasa.hari <= 32); assert.ok(santai.hari && santai.hari <= 60); assert.equal(biasa.misi, D.MISI.length);
});
console.log(`\n${n} uji lolos`);
