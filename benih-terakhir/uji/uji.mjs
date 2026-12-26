// node uji/uji.mjs
import { Terbang, BATAS } from '../src/terbang.js';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const gudang = new Map();
globalThis.localStorage = { getItem: (k) => gudang.get(k) ?? null, setItem: (k, v) => { gudang.set(k, String(v)); }, removeItem: (k) => { gudang.delete(k); } };
const L = await import('../src/luar.js');
const B = await import('../src/robot.js'), { KISAH } = await import('../src/kisah.js');
const P = await import('../src/permainan.js'), D = await import('../src/data.js'), S = await import('../src/simpan.js');
let n = 0; const uji = (nama, f) => { f(); n++; console.log('ok  ' + nama); };
const kosongkan = (k) => { for (const p of k.petak) p.isi = null; return k; };
const W = await import('../src/penumpang.js'), R = await import('../src/ruang.js'), T = await import('../src/ternak.js');
const pakai = (k, alat, i) => { k.alat = alat; return P.kerjakan(k, i); };

uji('bayam: cangkul, tanam, siram 4 hari, panen, setor, dibayar', () => {
  const k = kosongkan(P.baru({ benih: 1 }));
  assert.ok(pakai(k, 'benih', 0).gagal); assert.equal(pakai(k, 'cangkul', 0).aksi, 'cangkul'); assert.equal(pakai(k, 'benih', 0).aksi, 'tanam'); assert.equal(k.benih.bayam, 5);
  for (let h = 0; h < 4; h++) { assert.equal(k.petak[0].siap, false); assert.equal(pakai(k, 'penyiram', 0).aksi, 'siram'); assert.ok(pakai(k, 'penyiram', 0).gagal); P.tidur(k); }
  assert.equal(P.tawaran(k, 0).aksi, 'panen'); assert.equal(pakai(k, 'palu', 0).dapat, 'bayam'); assert.equal(k.hasil.bayam, 3); assert.equal(k.petak[0].tanam, null);
  const uang = k.kredit; P.setor(k, 'bayam', 5); assert.equal(k.kredit, uang + 0); const r = P.tidur(k); assert.equal(r.kredit, 30); assert.equal(k.kredit, uang + 30); assert.equal(k.pangan, 30);
});
uji('sehari kering masih selamat, dua hari kering mati', () => {
  const k = kosongkan(P.baru({ benih: 1 })); for (const i of [3, 4]) { pakai(k, 'cangkul', i); pakai(k, 'benih', i); } let r = P.tidur(k);
  assert.equal(r.kering, 2); assert.equal(k.petak[3].umur, 0); assert.equal(k.petak[3].layu, false); pakai(k, 'penyiram', 3); r = P.tidur(k); assert.equal(r.mati, 1); assert.equal(k.petak[4].layu, true); assert.equal(k.petak[3].umur, 1); assert.equal(k.petak[3].haus, 0);
});
uji('cabai berbuah lagi tiap 3 hari', () => {
  const k = kosongkan(P.baru({ benih: 1 })); k.benihPilih = 'cabai'; pakai(k, 'cangkul', 0); pakai(k, 'benih', 0);
  const siap = []; for (let h = 1; h <= 15; h++) { pakai(k, 'penyiram', 0); P.tidur(k); if (k.petak[0].siap) { siap.push(h); pakai(k, 'penyiram', 0); } }
  assert.deepEqual(siap.slice(0, 4), [6, 9, 12, 15]);
});
uji('ganti musim: yang tidak cocok layu, yang cocok bertahan', () => {
  const k = kosongkan(P.baru({ benih: 1 })); k.hari = 30; k.benihPilih = 'cabai'; pakai(k, 'cangkul', 0); pakai(k, 'benih', 0); k.benihPilih = 'bayam'; pakai(k, 'cangkul', 1); pakai(k, 'benih', 1);
  const r = P.tidur(k); assert.equal(r.musimBaru, 1); assert.equal(k.petak[0].layu, true); assert.equal(k.petak[1].layu, false); assert.equal(pakai(k, 'sabit', 0).dari, 'layu'); assert.equal(k.petak[0].tanam, null);
  k.benih.cabai = 1; k.benihPilih = 'cabai'; assert.ok(pakai(k, 'benih', 0).gagal);
  assert.equal(P.sempat('semangka', 17), true); assert.equal(P.sempat('semangka', 18), false); assert.equal(P.sempat('jagung', 29), true); assert.equal(P.sempat('jagung', 55), false); assert.equal(P.sempat('semangka', 80), false);
});
uji('alat salah atau tenaga habis: tidak ada yang berubah', () => {
  const k = P.baru({ benih: 1 }), i = k.petak.findIndex((p) => p.isi === 'puing'), a = JSON.stringify({ ...k, alat: 'sabit' }); k.alat = 'sabit'; assert.ok(P.kerjakan(k, i).gagal); assert.equal(JSON.stringify(k), a);
  k.tenaga = 4; k.alat = 'palu'; assert.ok(P.kerjakan(k, i).lelah); assert.equal(k.petak[i].isi, 'puing'); assert.equal(k.tenaga, 4);
});
uji('tangan kosong: bisa memanen, tidak bisa kerja lain, dan ikut tersimpan', () => {
  const k = kosongkan(P.baru({ benih: 1 })); assert.ok(pakai(k, 'tangan', 0).gagal); assert.equal(k.tenaga, 100); pakai(k, 'cangkul', 0); pakai(k, 'benih', 0); assert.ok(pakai(k, 'tangan', 0).gagal); k.petak[0].siap = true; assert.equal(pakai(k, 'tangan', 0).dapat, 'bayam');
  S.simpan(3, k); assert.equal(S.muat(3).k.alat, 'tangan'); S.hapus(3);
});
uji('air kapal terbatas dan didaur ulang tiap malam', () => {
  const k = kosongkan(P.baru({ benih: 1 })); k.air = 1; k.tandon = 10; for (const i of [0, 1]) pakai(k, 'cangkul', i); assert.equal(pakai(k, 'penyiram', 0).aksi, 'siram'); assert.ok(pakai(k, 'penyiram', 1).gagal); assert.equal(P.isiAir(k), 10); assert.equal(k.tandon, 0); assert.equal(P.isiAir(k), 0); P.tidur(k); assert.equal(k.tandon, D.DAUR_AIR); assert.equal(k.air, 10); k.tandon = 59; P.tidur(k); assert.equal(k.tandon, D.TANDON_PENUH);
});
uji('ambil benih dari hasil panen', () => { const k = P.baru({ benih: 1 }); assert.ok(P.ambilBenih(k, 'bayam').gagal); k.hasil.bayam = 1; assert.equal(P.ambilBenih(k, 'bayam').n, 2); assert.equal(k.benih.bayam, 8); assert.equal(k.hasil.bayam, undefined); });
uji('sintesa: benih habis dipakai, hasil besok pagi, gagal menaikkan peluang', () => {
  const k = P.baru({ benih: 1 }); assert.ok(P.mulaiSintesa(k, 'bayam', 'bayam').gagal); assert.ok(P.mulaiSintesa(k, 'bayam', 'tomat').gagal); assert.deepEqual(P.kabarPasangan(k, 'cabai', 'bayam'), { baru: true });
  let malam = 0, jadi = null; while (!jadi) { k.kredit = 500; k.benih.cabai = 1; k.benih.bayam = 5; const sebelum = P.peluang(k, 'bayam', 'cabai'); assert.ok(!P.mulaiSintesa(k, 'cabai', 'bayam').gagal); assert.equal(k.benih.cabai, undefined); assert.ok(P.mulaiSintesa(k, 'bayam', 'cabai').gagal); const r = P.tidur(k).sintesa; malam++; jadi = r.jadi; if (!jadi) { assert.equal(r.cocok, true); assert.ok(r.peluang > sebelum); } assert.ok(malam <= 12); }
  assert.equal(jadi, 'tomat'); assert.equal(k.benih.tomat, 1); assert.ok(k.gen.kenal.includes('tomat')); assert.equal(P.kabarPasangan(k, 'bayam', 'cabai').jadi, 'tomat');
  k.benih = { cabai: 1, tomat: 1 }; P.mulaiSintesa(k, 'cabai', 'tomat'); const g = P.tidur(k).sintesa; assert.equal(g.jadi, null); assert.equal(g.cocok, false); assert.deepEqual(P.kabarPasangan(k, 'tomat', 'cabai'), { buntu: true });
});
uji('lapar: turun 60 sehari kapan pun tidur, perut kosong mengurangi tenaga, tidak pernah mati', () => {
  const k = P.baru({ benih: 1 }); assert.equal(k.alga, 4); assert.equal(P.makanAlga(k).kenyang, 40); assert.equal(k.kenyang, 75); assert.equal(P.kenyangBesok(k), 15); let r = P.tidur(k); assert.equal(Math.round(k.kenyang), 15); assert.equal(r.lapar, 1); assert.equal(k.tenaga, 75); assert.equal(k.alga, 4);
  k.kenyang = 90; P.maju(k, 900); r = P.tidur(k); assert.equal(Math.round(k.kenyang), 30); assert.equal(r.lapar, 0); assert.equal(k.tenaga, 100); k.kenyang = 95; assert.ok(P.makanAlga(k).gagal); k.alga = 0; k.kenyang = 0; assert.ok(P.makanAlga(k).gagal);
  for (let i = 0; i < 9; i++) { k.udara = 100; r = P.tidur(k); } /* hanya lapar yang diuji */ assert.equal(r.lapar, 2); assert.equal(k.tenaga, 50); assert.equal(k.kenyang, 0); assert.equal(k.alga, 4); k.hasil.bayam = 1; P.makan(k, 'bayam'); assert.equal(k.kenyang, 12);
});
uji('dapur: logam dari puing, perbaiki, masak, makan', () => {
  for (let b = 1; b < 200; b++) assert.ok(P.baru({ benih: b }).petak.filter((p) => p.isi === 'puing').length * D.LOGAM_PUING >= D.RUANGAN.dapur.logam, 'logam cukup di setiap permainan');
  const k = P.baru({ benih: 1 }); assert.ok(P.masak(k, 'sup_bayam').gagal); assert.ok(P.perbaiki(k, 'dapur').gagal); k.kredit = 500; assert.ok(P.perbaiki(k, 'dapur').gagal);
  k.petak.forEach((p, i) => { if (p.isi === 'puing' && k.logam < 10) { k.tenaga = 100; assert.equal(pakai(k, 'palu', i).logam, 2); } }); assert.equal(k.logam, 10); assert.ok(!P.perbaiki(k, 'dapur').gagal); assert.equal(k.logam, 0); assert.equal(k.kredit, 380); assert.equal(k.ruang.dapur, true); assert.ok(P.perbaiki(k, 'dapur').gagal);
  k.hasil = { bayam: 3 }; const air = k.tandon, jam = k.menit; assert.ok(!P.masak(k, 'sup_bayam').gagal); assert.deepEqual(k.hasil, { bayam: 1 }); assert.equal(k.tandon, air - 2); assert.equal(k.menit, jam + 20); assert.ok(P.masak(k, 'sup_bayam').gagal); k.kenyang = 10; k.tenaga = 10; P.makanMasakan(k, 'sup_bayam'); assert.equal(k.kenyang, 52); assert.equal(k.tenaga, 30); assert.deepEqual(k.masakan, {});
  k.hasil = { cabai: 1 }; k.alga = 1; P.masak(k, 'mi_alga'); assert.equal(k.alga, 0); k.menit = 1550; k.hasil = { bayam: 2 }; assert.ok(P.masak(k, 'sup_bayam').gagal);
  for (const m of Object.values(D.MASAKAN)) assert.ok(m.kenyang > (m.alga || 0) * D.ALGA_KENYANG + Object.entries(m.bahan).reduce((a, [b, n]) => a + D.BARANG[b].kenyang * n, 0) * 1.3 - (m.alga ? 2 : 0), m.nama + ' lebih mengenyangkan dari bahannya');
});
uji('simpanan versi 4 (APK 0.2.2) dapat logam dari puing yang sudah dihancurkan', () => { const k = S.rapikan(JSON.parse(fs.readFileSync(new URL('simpan-v4.json', import.meta.url)))), sisa = k.petak.filter((p) => p.isi === 'puing').length; assert.equal(k.versi, P.VERSI); assert.equal(k.logam, 2 * Math.max(0, 12 - sisa)); assert.equal(k.ruang.dapur, false); assert.deepEqual(k.hasil, { bayam: 5 }); assert.equal(P.misiKini(k).judul, 'Perbaiki dapur'); const j = S.rapikan({ ...k, ruang: { dapur: 'ya', x: true }, masakan: { batu: 3, sup_bayam: 2, toString: 1 } }); assert.deepEqual(j.ruang, { dapur: false, bengkel: false, oksigen: false, beku: false, kandang: false, kolam: false, anjungan: false, teras: false }); assert.deepEqual(j.masakan, { sup_bayam: 2 }); });
uji('simpanan versi 5 (APK 0.3.0) terbuka utuh, lalu misi bengkel', () => {
  const lama = JSON.parse(fs.readFileSync(new URL('simpan-v5.json', import.meta.url))), k = S.rapikan(structuredClone(lama)); assert.equal(k.versi, P.VERSI); for (const x of ['logam', 'kredit', 'hasil', 'masakan', 'benih', 'petak', 'misi', 'air', 'gen']) assert.deepEqual(k[x], lama[x], x);
  assert.deepEqual(k.ruang, { dapur: true, bengkel: false, oksigen: false, beku: false, kandang: false, kolam: false, anjungan: false, teras: false }); assert.deepEqual(k.tingkat, { penyiram: 1, cangkul: 1, sabit: 1 }); assert.equal(k.drone, null); assert.equal(P.misiKini(k).judul, 'Perbaiki bengkel');
  const j = S.rapikan({ ...k, tingkat: { penyiram: 9, cangkul: 'x', palu: 3 }, drone: 'toString', air: 999 }); assert.deepEqual(j.tingkat, { penyiram: 3, cangkul: 1, sabit: 1 }); assert.equal(j.drone, null); assert.equal(j.air, 60);
});
uji('bengkel: logam selalu cukup tanpa drone, tempa butuh logam dan kredit', () => {
  for (let b = 1; b < 60; b++) assert.ok(P.baru({ benih: b }).petak.filter((p) => p.isi === 'puing').length * D.LOGAM_PUING >= D.RUANGAN.dapur.logam + D.RUANGAN.bengkel.logam);
  const k = P.baru({ benih: 1 }); assert.ok(P.tempa(k, 'cangkul').gagal); assert.ok(P.kirimDrone(k, 'dekat').gagal); k.logam = 40; k.kredit = 900; k.misi = 10; P.perbaiki(k, 'bengkel'); assert.equal(k.misi, 10, 'misi dapur tidak selesai oleh bengkel'); assert.equal(k.ruang.bengkel, true); assert.equal(k.logam, 30); assert.equal(k.kredit, 650);
  const jam = k.menit; assert.equal(P.tempa(k, 'penyiram').tingkat, 2); assert.equal(k.menit, jam + 60); assert.equal(P.kapasitas(k), 36); P.tempa(k, 'penyiram'); assert.equal(k.logam, 10); assert.equal(k.kredit, 180); assert.ok(P.tempa(k, 'penyiram').gagal); assert.ok(P.tempa(k, 'palu').gagal); k.menit = 1510; k.kredit = 900; assert.ok(P.tempa(k, 'sabit').gagal);
});
uji('alat bertingkat: 3 petak sejajar badan, lalu 9, tenaga sama', () => {
  const k = kosongkan(P.baru({ benih: 1 })); k.tingkat.cangkul = 2; k.alat = 'cangkul'; k.tenaga = 100; assert.deepEqual(P.kerjakan(k, 33).kena, [33, 32, 34]); assert.equal(k.tenaga, 97); assert.deepEqual(P.kerjakan(k, 36, true).kena, [36, 26, 46]); assert.deepEqual(P.kerjakan(k, 0).kena, [0, 1]); assert.deepEqual(P.tawaran(k, 32).kena, [31], 'petak yang sudah jadi dilewati');
  k.tingkat.penyiram = 3; k.alat = 'penyiram'; k.air = 2; assert.equal(P.kerjakan(k, 33).kena.length, 2, 'sebanyak sisa air'); assert.equal(k.air, 0); assert.ok(P.kerjakan(k, 33).gagal); for (const p of k.petak) Object.assign(p, { olah: true, basah: false }); k.air = 60; assert.equal(P.kerjakan(k, 33).kena.length, 9); assert.equal(k.air, 51);
  Object.assign(k.petak[33], { tanam: 'bayam', siap: true }); k.petak[34].isi = 'semak'; k.petak[32].isi = 'puing'; k.tingkat.sabit = 3; k.alat = 'sabit'; assert.equal(P.tawaran(k, 33).aksi, 'panen'); assert.deepEqual(P.kerjakan(k, 43).kena, [34], 'hanya semak, panen dan puing aman'); assert.equal(k.petak[33].siap, true); assert.equal(k.petak[32].isi, 'puing');
});
uji('drone pulang besok pagi, rute jauh kadang kosong', () => {
  const k = P.baru({ benih: 4 }); k.ruang.bengkel = true; let kosong = 0, total = 0; for (let i = 0; i < 400; i++) { k.kredit = 50; const jauh = i % 2, a = k.logam; assert.ok(!P.kirimDrone(k, jauh ? 'jauh' : 'dekat').gagal); assert.ok(P.kirimDrone(k, 'dekat').gagal); const r = P.tidur(k).drone; assert.equal(k.logam - a, r.logam); assert.equal(k.drone, null); if (jauh) { total += r.logam; kosong += !r.logam; } else assert.ok(r.logam === 3 || r.logam === 4); }
  assert.ok(kosong > 30 && kosong < 75, 'kosong ' + kosong); assert.ok(total / 200 > 6.5 && total / 200 < 8.5); k.kredit = 5; assert.ok(P.kirimDrone(k, 'dekat').gagal); assert.equal(P.tidur(k).drone, undefined);
});
uji('simpanan versi 6 (APK 0.4.0) terbuka utuh, lalu misi oksigen', () => {
  const lama = JSON.parse(fs.readFileSync(new URL('simpan-v6.json', import.meta.url))), k = S.rapikan(structuredClone(lama)); assert.equal(k.versi, P.VERSI); for (const x of ['logam', 'kredit', 'hasil', 'masakan', 'benih', 'petak', 'misi', 'air', 'gen', 'tingkat', 'drone']) assert.deepEqual(k[x], lama[x], x);
  assert.deepEqual(k.ruang, { dapur: true, bengkel: true, oksigen: false, beku: false, kandang: false, kolam: false, anjungan: false, teras: false }); assert.equal(k.udara, 85); assert.equal(P.misiKini(k).judul, 'Perbaiki ruang oksigen'); const j = S.rapikan({ ...k, udara: 'x', saring: 900 }); assert.equal(j.udara, 85); assert.equal(j.saring, 100);
});
uji('udara: turun tanpa tanaman, naik dengan kebun, tidak pernah mematikan', () => {
  const k = kosongkan(P.baru({ benih: 1 })); for (let i = 0; i < 30; i++) { const b = P.hitungUdara(k).besok; k.kenyang = 100; const r = P.tidur(k); assert.equal(k.udara, b, 'layar mesin menunjukkan angka yang benar'); assert.equal(r.udara.air, 0); } assert.equal(k.udara, 0); assert.equal(k.tenaga, 65); k.kenyang = 0; P.tidur(k); assert.ok(k.tenaga >= 35);
  for (let i = 0; i < 24; i++) Object.assign(k.petak[i], { tanam: 'cabai', olah: true, basah: true }); P.tidur(k); assert.equal(k.udara, 4); k.udara = 30; k.kenyang = 100; for (const p of k.petak) p.basah = true; P.tidur(k); assert.equal(k.tenaga, 85);
});
uji('ruang oksigen: butuh bengkel dulu, melipatgandakan udara, menyuling air, saringan kotor', () => {
  const k = kosongkan(P.baru({ benih: 1 })); k.logam = 40; k.kredit = 900; assert.ok(P.perbaiki(k, 'oksigen').gagal, 'supaya logam puing tidak habis di sini'); assert.equal(k.logam, 40); assert.ok(P.rawat(k, 'cuci').gagal); P.perbaiki(k, 'bengkel'); assert.ok(!P.perbaiki(k, 'oksigen').gagal); assert.equal(k.logam, 16);
  k.tandon = 20; P.rawat(k, 'cuci'); assert.equal(k.tandon, 10); assert.equal(k.saring, 80); k.saring = 40; k.tandon = 5; assert.ok(P.rawat(k, 'cuci').gagal); P.rawat(k, 'ganti'); assert.equal(k.saring, 100); assert.equal(k.logam, 12); assert.ok(P.rawat(k, 'ganti').gagal); assert.ok(P.rawat(k, 'toString').gagal);
  for (let i = 0; i < 10; i++) Object.assign(k.petak[i], { tanam: 'cabai', olah: true, basah: true }); k.udara = 50; k.tandon = 0; k.kenyang = 100; const r = P.tidur(k); assert.equal(k.udara, 55); assert.equal(k.tandon, D.DAUR_AIR + 16); assert.equal(r.udara.air, 16); assert.equal(k.saring, 92); k.tandon = 55; assert.equal(P.tidur(k).udara.air, 0, 'yang dilaporkan hanya air yang benar-benar tertampung');
  k.saring = 0; assert.equal(P.hitungUdara(k).air, 0);
});
uji('simpanan versi 7 (APK 0.5.0) terbuka utuh, lalu misi ruang beku', () => {
  const lama = JSON.parse(fs.readFileSync(new URL('simpan-v7.json', import.meta.url))), k = S.rapikan(structuredClone(lama)); assert.equal(k.versi, P.VERSI); for (const x of ['logam', 'kredit', 'hasil', 'pangan', 'udara', 'saring', 'petak', 'misi', 'tingkat', 'tamat1']) assert.deepEqual(k[x], lama[x], x);
  assert.deepEqual(k.penumpang, {}); assert.equal(k.ruang.beku, false); assert.equal(P.misiKini(k).judul, 'Perbaiki ruang tidur beku'); const j = S.rapikan({ ...k, penumpang: { sari: { hati: 900, cerita: 'x' }, bima: 3, toString: {} } }); assert.deepEqual(j.penumpang, { sari: { hati: 100, bicara: 0, hadiah: 0, cerita: 0 } });
});
const kapal = () => { const k = kosongkan(P.baru({ benih: 1 })); k.logam = 99; k.kredit = 9999; for (const r of ['dapur', 'bengkel', 'oksigen', 'beku']) assert.ok(!P.perbaiki(k, r).gagal, r); k.misi = D.MISI.length; k.pangan = 1500; k.saring = 100; k.kenyang = 100; return k; };
uji('membangunkan penumpang: butuh pangan dan udara, ikut makan dan bernapas', () => {
  const k = kapal(); k.pangan = 1499; assert.ok(P.bangunkan(k, 'sari').gagal); assert.equal(P.misiKini(k).judul, 'Isi Bank Pangan'); k.pangan = 1500; k.udara = 49; assert.ok(P.bangunkan(k, 'sari').gagal); k.udara = 100; assert.equal(P.misiKini(k).judul, 'Bangunkan penumpang'); assert.ok(!P.bangunkan(k, 'sari').gagal); assert.ok(P.bangunkan(k, 'sari').gagal); assert.ok(P.bangunkan(k, 'toString').gagal); assert.equal(P.misiKini(k).target, 2000);
  assert.equal(P.hitungUdara(k).napas, 16); P.tidur(k); assert.equal(k.pangan, 1470); assert.equal(k.udara, 87); k.pangan = 5000; P.bangunkan(k, 'bima'); P.bangunkan(k, 'laras'); assert.equal(P.misiKini(k), null); k.misi = D.MISI.findIndex((m) => m.hitung === 'kandang'); assert.equal(P.misiKini(k).judul, 'Perbaiki kandang'); k.penumpang = {}; assert.equal(P.misiKini(k).judul, 'Bangunkan penumpang', 'penumpang pertama didahulukan');
});
uji('bantuan penumpang, dan berhenti kalau mereka kelaparan', () => {
  const k = kapal(); k.pangan = 9000; for (const o of Object.keys(D.ORANG)) P.bangunkan(k, o); for (let i = 0; i < 20; i++) Object.assign(k.petak[i], { olah: true, tanam: 'cabai', basah: true }); k.tandon = 0; k.udara = 60; k.kenyang = 90; P.kirimDrone(k, 'dekat'); const logam = k.logam; let r = P.tidur(k);
  assert.equal(r.disiram, 6); assert.equal(k.petak.filter((p) => p.basah).length, 6); assert.equal(k.tandon, 44 - 6); assert.ok(k.logam - logam >= 5); assert.equal(k.saring, 95); assert.equal(r.sarapan, 20); assert.equal(k.kenyang, 90 - 60 + 20); assert.equal(r.jatah, 90);
  k.pangan = 40; k.penumpang.sari.hati = 10; for (const p of k.petak) p.basah = true; r = P.tidur(k); assert.equal(r.orangLapar, true); assert.equal(k.pangan, 0); assert.equal(r.disiram, undefined); assert.equal(r.sarapan, undefined); assert.equal(k.saring, 87); assert.equal(k.penumpang.sari.hati, 6);
});
uji('hati: sekali sehari, hadiah kesukaan lebih berarti, cerita terbuka berurutan', () => {
  const k = kapal(); P.bangunkan(k, 'bima'); assert.deepEqual(P.ngobrol(k, 'bima'), { baru: true, cerita: null, akrab: 0 }); assert.equal(P.ngobrol(k, 'bima').baru, false); assert.equal(k.penumpang.bima.hati, 3); k.hasil = { cabai: 1, bayam: 1 }; assert.equal(P.beri(k, 'bima', 'cabai').suka, true); assert.equal(k.penumpang.bima.hati, 11); assert.deepEqual(k.hasil, { bayam: 1 }); assert.ok(P.beri(k, 'bima', 'bayam').gagal); k.hari++; assert.ok(P.beri(k, 'bima', 'cabai').gagal); assert.equal(P.beri(k, 'bima', 'bayam').suka, false);
  k.penumpang.bima.hati = 95; assert.equal(P.ngobrol(k, 'bima').cerita, 0); assert.equal(P.ngobrol(k, 'bima').cerita, 1); assert.equal(P.ngobrol(k, 'bima').cerita, null); assert.ok(P.ngobrol(k, 'sari').gagal);
  for (const o of Object.values(D.ORANG)) for (const s of o.suka) assert.ok(D.BARANG[s] || D.MASAKAN[s], s); for (const id in D.ORANG) { const t = W.KATA[id]; assert.equal(t.cerita.length, 2); for (const x of ['baru', 'teman', 'akrab']) assert.ok(t[x].length >= 4); }
});
uji('penumpang berjalan sesuai jadwal tanpa menembus dinding atau perabot', () => {
  R.aturDenah({ dapur: true, bengkel: true, oksigen: true, beku: true, kandang: true, kolam: true, anjungan: true }); const jauh = { x: 99, z: 99 };
  for (const id in D.ORANG) { const w = W.taruh(id, 360); for (let t = 360; t < 1560; t += 60 / 38 / 20) { const a = [w.x, w.z]; W.langkah(w, t, 0.05, jauh); assert.ok(R.lega(w.x, w.z), `${id} tersangkut di ${w.x.toFixed(2)}, ${w.z.toFixed(2)} menuju ${w.jalur}`); assert.ok(Math.hypot(w.x - a[0], w.z - a[1]) < 0.09, 'tidak melompat'); } assert.equal(w.di, W.JADWAL[id].at(-1)[1]); assert.equal(w.jalur.length, 0);
    for (const [m, t] of W.JADWAL[id]) { const v = W.taruh(id, m); assert.equal(v.di, t); assert.ok(R.lega(v.x, v.z), t); }
    const h = W.taruh(id, 360); for (let i = 0; i < 6000; i++) W.langkah(h, 600, 0.05, { x: h.x, z: h.z + 0.1 }); assert.equal(h.di, W.tempatKini(id, 600), 'pemain yang menghalangi tidak membuat macet'); }
  R.aturDenah({});
});
uji('simpanan versi 8 (APK 0.6.0) terbuka utuh, lalu misi kandang', () => {
  const lama = JSON.parse(fs.readFileSync(new URL('simpan-v8.json', import.meta.url))), k = S.rapikan(structuredClone(lama)); assert.equal(k.versi, P.VERSI); for (const x of ['logam', 'kredit', 'hasil', 'pangan', 'udara', 'saring', 'petak', 'misi', 'penumpang', 'benih']) assert.deepEqual(k[x], lama[x], x);
  assert.equal(P.misiKini(k).judul, 'Perbaiki kandang'); const j = S.rapikan({ ...k, hasil: { telur: 2, toString: 1 }, hewan: [{ jenis: 'ayam', nama: 'A', hati: 999 }, { jenis: 'naga' }, null], kolam: { nila: 99, hiu: 3 }, eram: { jenis: 'x' }, pakan: -4 }); assert.deepEqual(j.hasil, { telur: 2 }); assert.equal(j.hewan.length, 1); assert.equal(j.hewan[0].hati, 100); assert.deepEqual(j.kolam, { nila: 15 }); assert.equal(j.eram, null); assert.equal(j.pakan, 0);
});
const ladang = () => { const k = kapal(); for (const r of ['kandang', 'kolam']) assert.ok(!P.perbaiki(k, r).gagal, r); return k; };
uji('kandang: menetas, tumbuh, bertelur, lapar tidak mati', () => {
  const k = ladang(); assert.ok(P.isiPakan(k, 'bayam').gagal); k.hasil = { bayam: 3, jagung: 20, telur: 1 }; assert.ok(P.isiPakan(k, 'telur').gagal); assert.equal(P.isiPakan(k, 'jagung', 99).n, 10); assert.equal(k.pakan, 40); assert.ok(P.isiPakan(k, 'bayam').gagal); assert.equal(k.hasil.jagung, 10); k.kolam = {};
  k.kredit = 100; assert.ok(P.tetaskan(k, 'ayam').gagal); k.kredit = 1000; assert.ok(!P.tetaskan(k, 'ayam').gagal); assert.ok(P.tetaskan(k, 'kambing').gagal); P.tidur(k); assert.equal(k.hewan.length, 0); assert.equal(P.tidur(k).lahir.nama, 'Pipit'); assert.equal(k.pakan, 40); P.tidur(k); assert.equal(k.sarang, 0); let r = P.tidur(k); assert.equal(r.telur, 1); assert.equal(k.sarang, 1); assert.equal(k.pakan, 38);
  assert.equal(P.elus(k, 0).baru, true); assert.equal(P.elus(k, 0).baru, false); assert.equal(k.hewan[0].hati, 25); k.hewan[0].hati = 70; r = P.tidur(k); assert.equal(r.telur, 2); assert.equal(P.ambilTelur(k).n, 3); assert.equal(k.hasil.telur, 4); assert.ok(P.ambilTelur(k).gagal);
  k.pakan = 0; for (let i = 0; i < 20; i++) r = P.tidur(k); assert.equal(r.ternakLapar, 1); assert.equal(k.hewan.length, 1); assert.equal(k.hewan[0].hati, 0); assert.equal(k.sarang, 0);
  k.hewan = [{ jenis: 'kambing', nama: 'Embun', umur: 9, hati: 0, elus: 0, susu: 0 }]; k.pakan = 9; assert.equal(P.hitungUdara(k).napas, 10); P.tidur(k); assert.equal(P.perah(k, 0).n, 1); assert.ok(P.perah(k, 0).gagal); assert.equal(k.pakan, 7); k.setoran = {}; P.setor(k, 'susu', 1); assert.equal(P.tidur(k).kredit, 45);
  k.hewan = Array.from({ length: 4 }, () => ({ jenis: 'ayam' })); assert.ok(P.halanganTetas(k, 'ayam')); assert.equal(P.halanganTetas(k, 'kambing'), null);
});
uji('kolam: berkembang kalau makan, dipancing, menyuburkan kebun', () => {
  const k = ladang(); assert.deepEqual(k.kolam, { nila: 5 }); assert.equal(P.tidur(k).ikanLapar, true); assert.equal(P.jumlahIkan(k), 5); k.pakan = 40; Object.assign(k.petak[0], { tanam: 'cabai', olah: true, basah: true, umur: 0 }); let r = P.tidur(k); assert.equal(k.pakan, 38); assert.equal(r.ikanBaru, 1); assert.equal(r.subur, 1); assert.equal(k.petak[0].umur, 2);
  for (let i = 0; i < 12; i++) { k.pakan = 40; P.tidur(k); } assert.equal(P.jumlahIkan(k), 15); assert.ok(P.beliIkan(k, 'lele').gagal); k.kolam = { nila: 1 }; k.kredit = 500; assert.equal(P.beliIkan(k, 'gurame').n, 2); assert.ok(P.beliIkan(k, 'toString').gagal);
  k.tenaga = 100; const m = k.menit; assert.equal(P.pancing(k, false).lepas, true); assert.equal(k.tenaga, 97); assert.equal(k.menit, m + 10); const n = P.jumlahIkan(k), d = P.pancing(k, true).dapat; assert.equal(P.jumlahIkan(k), n - 1); assert.equal(k.hasil[d], 1); k.kolam = { nila: 0 }; assert.ok(P.pancing(k, true).gagal); k.kolam.nila = 3; k.tenaga = 2; assert.ok(P.pancing(k, true).gagal);
  k.benih = {}; k.hasil = { telur: 3 }; for (const p of k.petak) p.tanam = null; assert.equal(P.tidur(k).darurat, true, 'telur saja tidak bisa ditanam');
});
uji('simpanan versi 9 (APK 0.7.0) terbuka utuh, lalu misi anjungan', () => {
  const lama = JSON.parse(fs.readFileSync(new URL('simpan-v9.json', import.meta.url))), k = S.rapikan(structuredClone(lama)); assert.equal(k.versi, P.VERSI); for (const x of ['logam', 'kredit', 'hasil', 'pangan', 'udara', 'petak', 'misi', 'penumpang', 'benih', 'hewan', 'kolam', 'pakan', 'sarang']) assert.deepEqual(k[x], lama[x], x);
  assert.equal(P.misiKini(k).judul, 'Perbaiki anjungan'); assert.deepEqual(k.jalan, { sisa: 120, laju: 0, sabuk: false, dengar: 0 }); const j = S.rapikan({ ...k, jalan: { sisa: -5, laju: 99, sabuk: 'ya', dengar: null }, bakar: 1e9, mendarat: 'x', planet: 7, hijau: -1 }); assert.deepEqual(j.jalan, { sisa: 0, laju: 3, sabuk: false, dengar: 0 }); assert.equal(j.bakar, 80); assert.equal(j.mendarat, null); assert.equal(j.hijau, 0);
});
uji('perjalanan: bahan bakar, sabuk, mendarat, lalu hidup di planet', () => {
  const k = kapal(); k.logam = 500; k.kredit = 9000; P.perbaiki(k, 'beku'); assert.ok(P.aturLaju(k, 1).gagal); assert.equal(P.pesanAda(k), 0); assert.ok(!P.perbaiki(k, 'anjungan').gagal); assert.equal(P.pesanAda(k), 1); assert.equal(P.dengar(k).i, 0); assert.ok(P.dengar(k).gagal);
  const malam = () => { k.udara = 100; k.kenyang = 100; return P.tidur(k); }; assert.equal(malam().jalan.jarak, 0); assert.ok(P.aturLaju(k, 1).gagal, 'tangki kosong'); k.hasil = { jagung: 30, telur: 1 }; assert.ok(P.isiBakar(k, 'telur').gagal); assert.equal(P.isiBakar(k, 'jagung', 99).n, 20); assert.equal(k.bakar, 80); assert.ok(!P.aturLaju(k, 2).gagal); let r = malam(); assert.equal(r.jalan.jarak, 5); assert.equal(k.bakar, 70); assert.equal(k.jalan.sisa, 115);
  P.aturLaju(k, 3); k.bakar = 12; r = malam(); assert.equal(r.jalan.kurang, true); assert.equal(r.jalan.jarak, 5); assert.equal(k.bakar, 2); assert.equal(malam().jalan.jarak, 0); k.pangan = 5000; P.bangunkan(k, 'bima'); k.bakar = 80; assert.equal(P.hitungJalan(k).jarak, 9);
  assert.ok(P.lewatiSabuk(k, null).gagal); let pesan = 0; for (let i = 0; i < 30 && !P.diSabuk(k); i++) { k.bakar = 80; pesan += malam().pesan; } assert.equal(k.jalan.sisa, 60); assert.equal(P.pesanAda(k), 4); assert.equal(pesan, 3); k.bakar = 80; malam(); assert.equal(k.bakar, 80, 'tertahan tidak membakar'); assert.equal(k.jalan.sisa, 60);
  const sal = structuredClone(k); assert.equal(P.lewatiSabuk(sal, null).logam, 0); assert.equal(sal.jalan.sisa, 80); while (!P.dengar(sal).gagal); sal.jalan.dengar = 4; for (let i = 0; i < 6; i++) { sal.bakar = 80; sal.udara = sal.kenyang = 100; if (P.tidur(sal).pesan) break; } assert.ok(sal.jalan.sisa <= 38, 'pesan lama tidak diumumkan lagi'); const u = k.udara; assert.equal(P.lewatiSabuk(k, { selamat: false, logam: 9 }).mundur, true); assert.equal(k.udara, u - 5); assert.ok(P.diSabuk(k)); const l = k.logam; P.lewatiSabuk(k, { selamat: true, logam: 6 }); assert.equal(k.logam, l + 6);
  assert.ok(P.daratkan(k, 'X').gagal); for (let i = 0; i < 30 && k.jalan.sisa; i++) { k.bakar = 80; malam(); } assert.equal(k.jalan.sisa, 0); assert.equal(P.pesanAda(k), 7); k.benih = { bayam: 5 }; assert.ok(P.daratkan(k, 'X').gagal); k.benih = { bayam: 25 }; assert.ok(!P.daratkan(k, '  Rumah Baru Kita ').gagal); assert.equal(k.planet, 'Rumah Baru K'); assert.ok(P.daratkan(k, 'Y').gagal); assert.equal(P.pesanAda(k), 8);
  assert.equal(P.namaMusim(k).nama, D.MUSIM_PLANET[P.musimKe(k.hari)].nama); assert.equal(P.misiKini(k).judul, 'Hijaukan Rumah Baru K'); k.udara = 50; assert.ok(P.hitungUdara(k).besok > 70); assert.equal(P.tidur(k).jalan, undefined); assert.equal(P.tebar(k, 'bayam', 99).n, 25); assert.equal(k.hijau, 35); assert.ok(P.tebar(k, 'bayam').gagal); k.benih = { bayam: 400 }; assert.equal(P.tebar(k, 'bayam', 400).penuh, true); assert.equal(k.hijau, 300);
  const m = S.rapikan(JSON.parse(JSON.stringify(k))); assert.equal(m.mendarat, k.mendarat); assert.equal(m.planet, k.planet); assert.equal(D.MISI.filter((q) => q.nanti).length, 14);
});
uji('sabuk asteroid: diam kalah, menghindar bisa lolos, kapal tetap di layar', () => {
  const acak = (s) => () => ((s = (s * 48271) % 2147483647) / 2147483647), pilihan = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]], jepit = (v, b) => Math.max(-b, Math.min(b, v));
  const pilih = (m) => { let nilai = -1e9, arah; for (const [x, y] of pilihan) { let q = -(Math.abs(m.x + x) + Math.abs(m.y - y)) * 0.02; for (const b of m.batu) { const t = -b.z / m.laju, g = Math.min(t, 0.7); if (t < 0 || t > 1) continue; const j = Math.hypot(b.x - jepit(m.x + x * 9 * g, BATAS.x), b.y - jepit(m.y - y * 7 * g, BATAS.y)) - b.r * 0.85 - 0.45; if (j < 0.7) q -= (0.8 - j) / (0.3 + t); } if (q > nilai) { nilai = q; arah = { x, y }; } } return arah; };
  const main = (n, pintar) => { const m = new Terbang(acak(n * 7919 + 1)); let arah = { x: 0, y: 0 }, u = 0; while (!m.selesai) { u -= 1 / 60; if (pintar && u <= 0) { u = 0.3; arah = pilih(m); } m.maju(1 / 60, arah); assert.ok(Math.abs(m.x) <= BATAS.x && Math.abs(m.y) <= BATAS.y); } return m.perisai > 0; };
  const lolos = (p) => Array.from({ length: 40 }, (_, i) => main(i, p)).filter(Boolean).length; assert.equal(lolos(false), 0); const n = lolos(true); assert.ok(n >= 24, `cuma ${n} dari 40`);
});
uji('simpanan versi 10 (APK 0.8.0) yang sudah mendarat dapat kebun luar', () => {
  const lama = JSON.parse(fs.readFileSync(new URL('simpan-v10.json', import.meta.url))), k = S.rapikan(structuredClone(lama)); assert.equal(k.versi, P.VERSI); for (const x of ['logam', 'kredit', 'hasil', 'pangan', 'misi', 'penumpang', 'benih', 'hewan', 'mendarat', 'planet', 'hijau']) assert.deepEqual(k[x], lama[x], x);
  assert.deepEqual(k.petak.slice(0, 70), lama.petak); assert.equal(k.petak.length, 100); assert.ok(k.petak.slice(70).some((p) => p.isi === 'puing')); assert.equal(P.misiKini(k).judul, 'Keluar dari kapal'); assert.deepEqual(S.rapikan(JSON.parse(JSON.stringify(k))), k);
  const j = S.rapikan({ ...k, luar: { bijih: ['x', -4], tanam: [[1, 2, 3], [1, 'a', 2], null], jeruk: { siap: 'x' }, sapa: null } }); assert.deepEqual(j.luar, { ...P.luarBaru(), tanam: [[1, 2, 3]] }); assert.throws(() => S.rapikan({ ...k, petak: k.petak.slice(0, 70) })); assert.equal(S.rapikan(JSON.parse(fs.readFileSync(new URL('simpan-v9.json', import.meta.url)))).petak.length, 70);
});
uji('di luar kapal: kebun, hujan, bijih, Perintis, jeruk, teras, tebar', () => {
  const k = S.rapikan(JSON.parse(fs.readFileSync(new URL('simpan-v10.json', import.meta.url)))); Object.assign(k, { tenaga: 100, logam: 100, kredit: 2000, benih: { bayam: 60 }, benihPilih: 'bayam' }); k.petak.forEach((p) => Object.assign(p, { isi: null, olah: true, tanam: null })); k.tingkat.penyiram = 3; k.air = 24;
  k.alat = 'penyiram'; assert.deepEqual(P.tawaran(k, 65).kena.filter((i) => i >= 70), [], 'siraman tidak loncat ke kebun luar'); assert.ok(P.tawaran(k, 75).kena.every((i) => i >= 70)); assert.ok(P.tawaran(k, 95).kena.every((i) => i < 100));
  k.alat = 'benih'; k.hari = Math.ceil(k.hari / 30) * 30 + 61; while (P.musimKe(k.hari) !== 2) k.hari += 30; const cocok = Object.keys(D.TANAMAN).find((t) => P.cocok(t, k.hari)); k.benih = { [cocok]: 40 }; k.benihPilih = cocok; P.kerjakan(k, 70); P.kerjakan(k, 0); assert.equal(k.hitung.tanamluar, 1); for (const i of [0, 70]) k.petak[i].siap = true; k.alat = 'tangan'; assert.equal(P.kerjakan(k, 70).n, P.kerjakan(k, 0).n + 1);
  let basah = 0, kering = 0; for (let i = 0; i < 25; i++) { k.udara = k.kenyang = 100; const r = P.tidur(k); assert.equal(!!r.hujan, P.hujan(k)); const olah = k.petak.slice(70).filter((p) => p.olah); if (r.hujan) { basah++; assert.ok(olah.every((p) => p.basah)); assert.ok(!k.petak[1].basah, 'di dalam tidak kehujanan'); } else { kering++; assert.ok(!olah.some((p) => p.basah && !p.tanam)); } } assert.ok(basah > 5 && kering > 5, `${basah} hujan`);
  k.tenaga = 100; k.alat = 'tangan'; assert.ok(P.pukulBijih(k, 0).gagal); k.alat = 'palu'; const l = k.logam, n = P.pukulBijih(k, 0).n; assert.equal(k.logam, l + n); assert.ok(P.pukulBijih(k, 0).gagal); k.hari += D.TUMBUH_BIJIH; assert.ok(P.bijihAda(k, 0)); k.tandon = 0; k.air = 0; assert.ok(P.isiSumber(k) > 0); assert.equal(k.tandon, 0);
  assert.equal(P.sapaPerintis(k).ke, 0); assert.equal(P.sapaPerintis(k).baru, false); const dapat = []; for (let i = 0; i < 4; i++) { k.hari++; const r = P.sapaPerintis(k); dapat.push(r.benih ? 'benih' : r.logam); } assert.deepEqual(dapat, [2, 2, 2, 'benih']); assert.equal(P.bukaWahana(k).logam, 20); assert.ok(P.bukaWahana(k).gagal);
  assert.ok(!P.jerukSiap(k)); P.tanamJeruk(k); assert.ok(P.tanamJeruk(k).gagal); assert.ok(P.petikJeruk(k).gagal); k.hari += 6; assert.equal(P.petikJeruk(k).n, 2); assert.equal(k.hasil.jeruk, 2); assert.ok(P.petikJeruk(k).gagal); k.hari += 3; assert.ok(P.jerukSiap(k)); k.tenaga = 40; assert.ok(P.makan(k, 'jeruk').tenaga > 0);
  assert.ok(P.duduk(k).gagal); assert.ok(!P.perbaiki(k, 'teras').gagal); k.tenaga = 40; k.menit = 600; assert.equal(P.duduk(k).n, 20); assert.equal(k.menit, 630); assert.ok(P.duduk(k).gagal);
  k.benih = { bayam: 3 }; const h = k.hijau; assert.ok(!P.tebarDi(k, 'bayam', 10, 25).gagal); assert.ok(P.tebarDi(k, 'bayam', 10.3, 25).gagal); assert.ok(!P.tebarDi(k, 'bayam', 12, 25).gagal); assert.equal(k.hijau, h + 2); assert.deepEqual(k.luar.tanam.map((q) => q[0]), [10, 12]); assert.deepEqual(S.rapikan(JSON.parse(JSON.stringify(k))).luar, k.luar);
});
uji('denah luar: semua tempat bisa dicapai dari ruang oksigen, penumpang tidak menembus apa pun', () => {
  const ruang = { dapur: true, bengkel: true, oksigen: true, beku: true, anjungan: true, kandang: true, kolam: true, teras: true }; R.aturDenah(ruang, false); assert.ok(!R.lega(13.1, 12)); assert.equal(R.petakDi(-3, 16), -1); R.aturDenah(ruang, true); R.aturBijih(D.BIJIH.map(() => true));
  const kunci = (x, z) => Math.round(x * 5) + ',' + Math.round(z * 5), sudah = new Set([kunci(13, 6.2)]), antre = [[13, 6.2]]; while (antre.length) { const [x, z] = antre.pop(); for (const [a, b] of [[0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]]) { const q = kunci(x + a, z + b); if (!sudah.has(q) && R.lega(x + a, z + b)) { sudah.add(q); antre.push([x + a, z + b]); } } }
  const dekat = (x, z, j) => [...sudah].some((q) => { const [a, b] = q.split(',').map((v) => v / 5); return R.diLuar(a, b) && Math.hypot(a - x, b - z) < j; }); for (const b of R.bendaAktif().filter((q) => ['sumber', 'jeruk', 'wahana', 'teras'].includes(q.id))) assert.ok(dekat(b.x, b.z, (b.jauh || 1.35) - 0.1), b.id); for (const [x, z] of D.BIJIH) assert.ok(dekat(x, z, 1.2), 'bijih'); for (let i = 70; i < 100; i++) { const q = R.pusatPetak(i); assert.equal(R.petakDi(q.x, q.z), i); assert.ok(dekat(q.x, q.z, 0.3)); assert.ok(!R.tanahKosong(q.x, q.z)); }
  assert.equal(R.tinggi(13, 7), 0); assert.equal(R.tinggi(13, 12), R.TANAH); assert.equal(R.tinggi(-4, 11), 0); let y = 0; for (let z = 7; z < 13; z += 0.05) { const t = R.tinggi(13, z); assert.ok(t <= y + 1e-9 && y - t < 0.05, 'tanjakan mulus'); y = t; }
  const jauh = { x: 99, z: 99 }; for (const teras of [false, true]) { W.aturJadwal(true, teras); for (const id in D.ORANG) { const w = W.taruh(id, 360); for (let t = 360; t < 1560; t += 60 / 38 / 20) { W.langkah(w, t, 0.05, jauh); assert.ok(R.lega(w.x, w.z), `${id} tersangkut di ${w.x.toFixed(2)}, ${w.z.toFixed(2)} menuju ${w.jalur}`); } assert.equal(w.di, 'tidur_' + id); } } W.aturJadwal(false); assert.equal(W.jadwal('sari'), W.JADWAL.sari);
  const o = L.taruhPerintis(); for (let t = 0; t < 400; t += 0.05) { L.langkahPerintis(o, 0.05, jauh); assert.ok(R.lega(o.x, o.z) && R.petakDi(o.x, o.z) < 0, `Perintis di ${o.x}, ${o.z}`); } R.aturDenah({}, false);
});
uji('ternak berkeliaran tanpa keluar kandang', () => {
  R.aturDenah({ kandang: true }); const h = ['ayam', 'ayam', 'kambing', 'kambing'].map((jenis) => ({ jenis })), t = T.taruh(h); let jalan = 0; for (let i = 0; i < 20000; i++) for (const o of t) { T.langkah(o, h[o.i], 0.05); jalan += o.laju; assert.ok(R.lega(o.x, o.z) && o.x > R.KANDANG.x0 && o.x < R.KANDANG.x1 && o.z > R.KANDANG.z0, `${o.x}, ${o.z}`); } assert.ok(jalan > 5000);
  assert.ok(R.lega(-4.2, 6.9) && R.lega(-4.2, 7.7)); assert.ok(!R.lega(4.2, 6.9), 'kolam rusak masih tertutup'); for (let z = 6; z < 8.4; z += 0.05) assert.ok(R.lega(-4.2, z)); R.aturDenah({});
});
uji('satu bibit cukup untuk mengisi kebun', () => {
  const k = kosongkan(P.baru({ benih: 1 })); k.benih = { bayam: 1 }; const tanaman = [];
  for (let panen = 0; panen < 3; panen++) {
    const n = Math.min(12, k.benih.bayam); for (const p of k.petak) Object.assign(p, { isi: null, olah: true }); for (let i = 0; i < n; i++) { assert.equal(pakai(k, 'benih', i).aksi, 'tanam'); }
    for (let h = 0; h < 4; h++) { for (let i = 0; i < n; i++) { if (!k.air) P.isiAir(k); assert.equal(pakai(k, 'penyiram', i).aksi, 'siram'); } P.tidur(k); }
    for (let i = 0; i < n; i++) pakai(k, 'tangan', i); tanaman.push(n); assert.equal(k.hasil.bayam, n * 3); for (let i = 0; i < n * 2; i++) P.ambilBenih(k, 'bayam'); P.setor(k, 'bayam', 99); // 2 dari 3 dijadikan benih
  }
  assert.deepEqual(tanaman, [1, 4, 12]);
});
uji('tidak pernah buntu: semua habis, dapat 2 benih bayam', () => { const k = P.baru({ benih: 1 }); k.benih = {}; const r = P.tidur(k); assert.equal(r.darurat, true); assert.deepEqual(k.benih, { bayam: 2 }); k.benih = {}; k.hasil = { cabai: 1 }; assert.equal(P.tidur(k).darurat, undefined); });
uji('simpanan versi 1 (APK 0.1) terbuka utuh', () => {
  const lama = JSON.parse(fs.readFileSync(new URL('simpan-v1.json', import.meta.url))), k = S.rapikan(structuredClone(lama)); assert.equal(k.versi, P.VERSI); assert.equal(k.kenyang, 70); assert.equal(k.nama, 'Lama'); assert.deepEqual(k.benih, lama.benih); assert.equal(k.hasil.bayam, lama.hasil.bayam * 3, 'nilai hasil lama tidak turun'); assert.equal(k.kredit, lama.kredit); assert.equal(k.petak[1].tanam, 'jagung'); assert.deepEqual(k.gen.kenal, ['bayam', 'cabai', 'jagung']); assert.equal(k.misi, 7); P.ambilBenih(k, 'bayam'); assert.equal(k.misi, 9, 'setor sudah pernah, langsung ke sintesa'); P.tidur(k);
});
uji('tidur larut dan ambruk mengurangi tenaga', () => {
  const k = P.baru(); k.kenyang = 100; k.tenaga = 3; k.menit = 22 * 60; P.tidur(k); assert.equal(k.tenaga, 100); k.menit = 25 * 60; k.kenyang = 100; P.tidur(k); assert.equal(k.tenaga, 75); k.kenyang = 100; assert.equal(P.maju(k, 5000), true); assert.equal(P.tidur(k).pingsan, true); assert.equal(k.tenaga, 50); assert.equal(k.menit, 360);
});
uji('makan dan setor tidak bisa curang', () => {
  const k = P.baru(); assert.ok(P.setor(k, 'tomat', 3).gagal); k.hasil.tomat = 1; k.kenyang = 100; assert.ok(P.makan(k, 'tomat').gagal); k.tenaga = 95; P.makan(k, 'tomat'); assert.equal(k.tenaga, 100); assert.equal(k.hasil.tomat, undefined);
});
uji('kalender', () => { assert.equal(P.musimKe(30), 0); assert.equal(P.musimKe(31), 1); assert.equal(P.tanggal(31), 1); assert.equal(P.tahun(120), 1); assert.equal(P.tahun(121), 2); assert.equal(P.musimKe(121), 0); assert.equal(P.jam(375), '06.10'); assert.equal(P.jam(1500), '01.00'); });

uji('simpan dan muat sama persis, cadangan dipakai kalau rusak', () => {
  const k = P.baru({ nama: 'Uji', rupa: 1, benih: 5 }); pakai(k, 'cangkul', 64); k.tempat = { x: 1.5, z: 2 }; assert.ok(S.simpan(1, k));
  const { waktu, ...m } = S.muat(1).k; assert.deepEqual(m, k); k.kredit = 777; S.simpan(1, k); assert.equal(S.muat(1).k.kredit, 777);
  gudang.set('benih.slot1', gudang.get('benih.slot1').slice(0, 200)); const c = S.muat(1); assert.equal(c.cadangan, true); assert.equal(c.k.kredit, 60);
  k.kredit = 888; S.simpan(1, k); assert.equal(JSON.parse(gudang.get('benih.cadang1')).kredit, 60, 'yang rusak tidak menimpa cadangan');
  gudang.set('benih.slot2', JSON.stringify({ ...k, versi: 99 })); assert.ok(S.muat(2).rusak); assert.ok(S.muat(3).kosong); S.hapus(1); assert.ok(S.muat(1).kosong);
});
uji('simpanan aneh dirapikan', () => { const k = P.baru(); k.tenaga = 9999; k.benih = { bayam: -3, batu: 5, cabai: 2 }; k.menit = 'x'; const r = S.rapikan(JSON.parse(JSON.stringify(k))); assert.equal(r.tenaga, 100); assert.deepEqual(r.benih, { cabai: 2 }); assert.equal(r.menit, 360); });

uji('simpanan versi 11 (APK 0.9) terbuka utuh, robot yang aneh dirapikan', () => {
  const lama = JSON.parse(fs.readFileSync(new URL('simpan-v11.json', import.meta.url))), k = S.rapikan(structuredClone(lama)); assert.equal(k.versi, P.VERSI); assert.equal(k.robot, null); for (const x of ['logam', 'kredit', 'hasil', 'misi', 'luar', 'ruang', 'petak', 'benih', 'planet', 'hijau']) assert.deepEqual(k[x], lama[x], x);
  Object.assign(k, { logam: 10, kredit: 180 }); P.rakitRobot(k, '<b>'); assert.deepEqual(S.rapikan(JSON.parse(JSON.stringify(k))).robot, k.robot); const r = S.rapikan({ ...structuredClone(k), robot: { nama: 7, tingkat: 99, baterai: -4, kenal: 'x' } }).robot; assert.deepEqual(r, { nama: 'Embun', tingkat: 3, baterai: 0, kerja: true, bicara: 0, kenal: 0 });
});
uji('robot teman: rakit, baterai, tingkat, dan malam hari', () => {
  const k = P.baru({ benih: 4 }); assert.ok(P.rakitRobot(k).gagal); k.ruang.bengkel = true; assert.ok(P.rakitRobot(k).gagal); Object.assign(k, { logam: 60, kredit: 2000, tandon: 40 }); assert.equal(P.rakitRobot(k, '  Kacang panjang sekali ').tingkat, 1); assert.equal(k.robot.nama, 'Kacang panja'); assert.equal(k.logam, 50); assert.equal(k.kredit, 1820);
  const tanam = (n) => k.petak.forEach((p, i) => Object.assign(p, { isi: null, olah: true, basah: false, tanam: i < n ? 'bayam' : null, umur: 0, siap: false, layu: false, haus: 0 })); tanam(9);
  let n = 0; for (let i; (i = P.kerjaRobot(k, false)) >= 0;) { assert.equal(P.robotKerjakan(k, i).aksi, 'siram'); n++; } assert.equal(n, D.ROBOT[1].baterai); assert.equal(k.tandon, 34); assert.equal(P.robotKerjakan(k, 8), null, 'baterai habis');
  k.kenyang = 100; const r = P.tidur(k); assert.equal(r.robot, 0); assert.equal(k.robot.baterai, 6); k.kenyang = 100; k.tandon = 40; k.petak.forEach((p) => { p.basah = false; }); assert.equal(P.tidur(k).robot, 6, 'sisa baterai dipakai sebelum tidur'); tanam(9); k.robot.kerja = false; assert.equal(P.kerjaRobot(k, false), -1); k.robot.kerja = true; k.tandon = 0; assert.equal(P.kerjaRobot(k, false), -1, 'tanpa air tidak bisa menyiram');
  k.tandon = 40; k.petak[3].siap = true; k.petak.slice(0, 9).forEach((p) => { p.basah = true; }); assert.equal(P.kerjaRobot(k, false), -1, 'tingkat 1 tidak memanen'); assert.equal(P.rakitRobot(k).tingkat, 2); const h = k.hasil.bayam || 0; assert.equal(P.kerjaRobot(k, false), 3); assert.equal(P.robotKerjakan(k, 3).n, D.TANAMAN.bayam.buah); assert.equal(k.hasil.bayam, h + D.TANAMAN.bayam.buah);
  k.petak[5].layu = true; k.petak[20].isi = 'puing'; k.petak[30].olah = false; assert.equal(P.kerjaRobot(k, false), -1); assert.equal(P.rakitRobot(k).tingkat, 3); const l = k.logam, urut = []; for (let i; (i = P.kerjaRobot(k, false)) >= 0;) urut.push(P.robotKerjakan(k, i).aksi); assert.deepEqual(urut, ['bersih', 'bersih', 'cangkul']); assert.equal(k.logam, l + D.LOGAM_PUING); assert.ok(P.rakitRobot(k).gagal);
});
uji('cerita robot terbuka berurutan menurut perjalanan', () => {
  const k = P.baru(); Object.assign(k, { logam: 10, kredit: 180 }); k.ruang.bengkel = true; P.rakitRobot(k); const besok = () => { k.hari++; return P.ngobrolRobot(k, B.KATA_ROBOT); }; assert.equal(P.ngobrolRobot(k, B.KATA_ROBOT).ke, 0); assert.deepEqual(P.ngobrolRobot(k, B.KATA_ROBOT), { baru: false, ke: null });
  assert.equal(besok().ke, 1); assert.equal(besok().ke, 2); assert.equal(besok().ke, null); k.ruang.anjungan = true; assert.equal(besok().ke, 3); assert.equal(besok().ke, null); k.jalan.dengar = 6; assert.equal(besok().ke, 4); k.mendarat = k.hari; assert.equal(besok().ke, null); k.hitung.luar = 1; assert.equal(besok().ke, 5); assert.equal(besok().ke, null); k.luar.jeruk = { hari: 1, siap: 9 }; assert.equal(besok().ke, 6); assert.equal(besok().ke, null);
  assert.ok(KISAH[5].isi.some(([, t]) => t.includes('Tahun ketiga puluh lima'))); for (const [siapa, t] of [...B.KATA_BANGUN, ...B.KATA_ROBOT.flatMap((q) => q.isi)]) { assert.ok(['nara', 'robot'].includes(siapa)); assert.ok(t.length < 150, t); }
});
uji('robot mengikuti lewat semua pintu tanpa menembus dinding, lalu bekerja dan menyusul lagi', () => {
  const ruang = { dapur: true, bengkel: true, oksigen: true, beku: true, anjungan: true, kandang: true, kolam: true, teras: true, robot: true }; R.aturDenah(ruang, true); R.aturBijih([]);
  const o = { x: -14.1, z: -3.6, arah: 0 }, t = B.taruhRobot(o, R.lega), jalur = [[-13, -4.1], [-6.5, -4.1], [-6.5, 4.3], [-13, 4.6], [-6.5, 4.3], [-4.2, 5.6], [-4.2, 9.5], [-4.2, 5.6], [4.2, 5.6], [4.2, 8.2], [4.2, 5.6], [6.5, 4.3], [6.5, -4.1], [14, -4.1], [24.4, -4.1], [28.5, -4.1], [14, -4.1], [6.5, -4.1], [6.5, 4.3], [13.1, 5], [13.1, 12.6], [9.8, 14.4], [2, 20], [2, 14.4], [9.8, 14.4], [13.1, 12.6], [13.1, 5]];
  let jauh = 0, dekat = 0, kerja = 0, tugas = []; const cari = (sini) => { const i = tugas.findIndex((q) => (q >= 70) === (sini === 'luar')); return i < 0 ? -1 : tugas[i]; }, selesai = (i) => { tugas = tugas.filter((q) => q !== i); kerja++; return true; };
  const langkah = () => { B.langkahRobot(t, 1 / 30, o, cari, selesai); const j = Math.hypot(t.x - o.x, t.z - o.z); if (!tugas.length) jauh = Math.max(jauh, j); if (!B.kawasan(t.x, t.z)) { let ada = false; for (const [a, b] of [[0, 0], [0.15, 0], [-0.15, 0], [0, 0.15], [0, -0.15]]) ada ||= R.lega(t.x + a, t.z + b); assert.ok(ada, `robot menembus dinding di ${t.x.toFixed(2)}, ${t.z.toFixed(2)}`); } };
  const ke = (x, z) => { for (let i = 0; i < 900; i++) { const dx = x - o.x, dz = z - o.z, j = Math.hypot(dx, dz); if (j < 0.15) return; o.arah = Math.atan2(dx, dz); R.geser(o, dx / j * 3.7 / 30, dz / j * 3.7 / 30); langkah(); } assert.fail(`pemain tersangkut menuju ${x},${z} di ${o.x.toFixed(2)},${o.z.toFixed(2)}`); };
  for (const [x, z] of jalur) ke(x, z); assert.ok(jauh < 3, `tertinggal ${jauh.toFixed(1)}`); assert.equal(kerja, 0);
  tugas = [70, 99, 85]; ke(13.1, 12.6); ke(9.8, 14.4); ke(4, 20); for (let i = 0; i < 400; i++) langkah(); assert.equal(kerja, 3); tugas = [0, 69, 33]; ke(9.8, 14.4); ke(13.1, 12.6); ke(13.1, 5); ke(6.5, 4.3); ke(6.5, -4.1); ke(24.4, -4.1); for (let i = 0; i < 700; i++) langkah(); assert.equal(kerja, 6); assert.ok(Math.hypot(t.x - o.x, t.z - o.z) < 1.8, 'menyusul sesudah bekerja');
});

// Robot pemain: hemat benih dulu, lalu setor. Seberapa cepat target tercapai dan kapan tiap tanaman ditemukan?
function robot(maksPetak, sintesa, benihAcak, laju = 2) {
  const k = P.baru({ benih: benihAcak }), temu = {}; let target = null, lapar = 0, awal = 0, udara = 100, orangLapar = 0; const bangun = [], jualan = {};
  for (let h = 0; h < 120 && !(target && h >= 75 && (temu.mendarat || h > 118)); h++) {
    const kerja = (alat, i) => { k.alat = alat; if (alat === 'penyiram' && !k.air) P.isiAir(k); return P.kerjakan(k, i); }, hidup = () => k.petak.filter((q) => q.tanam && !q.layu).length;
    k.petak.forEach((p, i) => { if (p.siap) P.kerjakan(k, i); }); k.petak.forEach((p, i) => { if (p.tanam && !p.layu && !p.basah) kerja('penyiram', i); });
    if (k.ruang.anjungan && !k.mendarat && !k.jalan.sisa) while (P.jumlah(k.benih) < 22 && !P.ambilBenih(k, Object.keys(k.hasil).find((q) => D.TANAMAN[q])).gagal); for (const id of Object.keys(k.hasil)) while (D.TANAMAN[id] && k.hasil[id] && P.cocok(id, k.hari + 3) && (k.benih[id] || 0) < (id === 'bayam' ? 8 : 5) && hidup() + P.jumlah(k.benih) < maksPetak + 6) P.ambilBenih(k, id);
    while (k.alga && k.kenyang <= 80) P.makanAlga(k); if (!k.ruang.dapur) { P.perbaiki(k, 'dapur'); if (k.ruang.dapur) temu.dapur = k.hari; } else if (!k.ruang.bengkel) { P.perbaiki(k, 'bengkel'); if (k.ruang.bengkel) temu.bengkel = k.hari; } else { if (!k.ruang.oksigen) { if (temu.tempa && !P.perbaiki(k, 'oksigen').gagal) temu.oksigen = k.hari; } else { if (k.saring < 50 && P.rawat(k, 'ganti').gagal) P.rawat(k, 'cuci'); if (!k.ruang.beku && !P.perbaiki(k, 'beku').gagal) temu.beku = k.hari; for (const o of ['sari', 'laras', 'bima']) if (!P.bangunkan(k, o).gagal) { bangun.push(k.hari); break; } if (bangun.length) { if (!k.ruang.kandang) { if (!P.perbaiki(k, 'kandang').gagal) temu.kandang = k.hari; } else if (!k.ruang.kolam) { if (!P.perbaiki(k, 'kolam').gagal) temu.kolam = k.hari; } if (k.ruang.kolam && !k.ruang.anjungan && !P.perbaiki(k, 'anjungan').gagal) temu.anjungan = k.hari; if (k.ruang.anjungan && !k.mendarat) { while (!P.dengar(k).gagal); while (k.bakar < 20 && ['cabai', 'bayam', 'tomat', 'jagung', 'semangka'].some((b) => !P.isiBakar(k, b).gagal)); for (let l = laju; l && P.aturLaju(k, l).gagal; l--); if (P.diSabuk(k)) P.lewatiSabuk(k, sintesa ? { selamat: true, logam: 5 } : null); if (!P.daratkan(k, 'Tunas').gagal) temu.mendarat = k.hari; } if (k.mendarat) { P.sapaPerintis(k); if (!k.luar.jeruk) P.tanamJeruk(k); k.hitung.luar = 1; P.bukaWahana(k); k.alat = 'palu'; for (let i = 0; i < 8; i++) if (P.bijihAda(k, i) && k.tenaga > 30) P.pukulBijih(k, i); for (let i = 70; i < 78; i++) if (k.tenaga > 20) { if (k.petak[i].isi) kerja('palu', i); if (!k.petak[i].olah) kerja('cangkul', i); if (!k.petak[i].tanam) kerja('benih', i); } if (!k.ruang.teras && !P.perbaiki(k, 'teras').gagal) temu.teras = k.hari; } if (k.ruang.kandang) { P.tetaskan(k, k.hewan.filter((q) => q.jenis === 'ayam').length < 4 ? 'ayam' : 'kambing'); const { ternak, ikan } = P.butuhPakan(k); while (k.pakan < (ternak + ikan) * 2 && ['cabai', 'bayam', 'tomat', 'jagung', 'semangka'].some((b) => !P.isiPakan(k, b).gagal)); k.hewan.forEach((q, i) => { P.elus(k, i); P.perah(k, i); }); P.ambilTelur(k); for (let i = 0; i < 4 && P.jumlahIkan(k) > 9; i++) P.pancing(k, i % 3 < 2); } } } if (!temu.tempa || k.ruang.beku) for (const a of D.ALAT_TEMPA) if ((!temu.tempa || k.ruang.kolam) && !P.tempa(k, a).gagal && k.tingkat[a] === 2) temu.tempa ??= k.hari; if (k.logam < 40) P.kirimDrone(k, k.kredit > 100 ? 'jauh' : 'dekat'); } while (P.kenyangBesok(k) < 40 && k.ruang.dapur) { const m = ['es_semangka', 'jagung_bakar', 'tumis_pedas', 'sup_bayam'].find((x) => !P.masak(k, x).gagal); if (!m) break; P.makanMasakan(k, m); }
    while (P.kenyangBesok(k) < D.LAPAR && P.jumlah(k.hasil)) P.makan(k, Object.keys(k.hasil).sort((x, y) => D.BARANG[x].jual / D.BARANG[x].kenyang - D.BARANG[y].jual / D.BARANG[y].kenyang)[0]);
    if (P.kenyangBesok(k) < D.LAPAR) { lapar++; if (h < 5) awal++; } let bekal = 6; for (const id of Object.keys(k.hasil).sort((x, y) => D.BARANG[x].jual - D.BARANG[y].jual)) { const simpan = Math.min(bekal, k.hasil[id]); bekal -= simpan; P.setor(k, id, k.hasil[id] - simpan); }
    if (sintesa) { const r = [...D.RAMUAN].reverse().find((q) => k.benih[q.a] && k.benih[q.b] && !k.gen.kenal.includes(q.jadi)); if (r) P.mulaiSintesa(k, r.a, r.b); }
    for (let i = 0; i < 70; i++) {
      const p = k.petak[i]; if (p.tanam && !p.layu) continue; if (hidup() >= maksPetak || k.tenaga < 12) break; const b = Object.keys(k.benih).filter((q) => P.sempat(q, k.hari)).sort((x, y) => D.TANAMAN[y].jual - D.TANAMAN[x].jual)[0]; if (!b) break;
      if (p.isi || p.layu) kerja(p.isi === 'puing' ? 'palu' : 'sabit', i); if (!p.olah) kerja('cangkul', i); k.benihPilih = b; kerja('benih', i); kerja('penyiram', i);
    }
    if (laju && sintesa && (k.ruang.oksigen || k.robot) && !P.rakitRobot(k).gagal) temu['robot' + k.robot.tingkat] = k.hari; if (k.robot) for (const l of [false, true]) for (let i; (i = P.kerjaRobot(k, l)) >= 0;) P.robotKerjakan(k, i);
    for (let i = 0; i < 70 && !k.ruang.bengkel && k.logam < 10 && k.tenaga >= 5; i++) if (k.petak[i].isi === 'puing') kerja('palu', i);
    for (const q in k.setoran) jualan[q] = (jualan[q] || 0) + k.setoran[q]; const r = P.tidur(k); udara = Math.min(udara, k.udara); for (const id of k.gen.kenal) temu[id] ??= k.hari; if (r.target) target = k.hari; if (r.orangLapar) orangLapar++;
  }
  return { hari: target, temu, misi: k.misi, lapar, awal, tingkat: P.jumlah(k.tingkat), udara, bangun, orangLapar, pangan: k.pangan, kandang: temu.kandang, kolam: temu.kolam, hewan: k.hewan.length, ikan: P.jumlahIkan(k), hewani: Object.keys(D.HEWANI).map((q) => q + ' ' + (jualan[q] || 0)).join(', ') };
}
uji('keseimbangan: target terasa berat tapi tercapai', () => {
  const t = []; for (let b = 1; b <= 30; b++) t.push(robot(24, true, b)); const h = t.map((x) => x.hari).sort((a, b) => a - b), tom = t.map((x) => x.temu.tomat ?? 999).sort((a, b) => a - b), jg = t.map((x) => x.temu.jagung ?? 999).sort((a, b) => a - b), sm = t.map((x) => x.temu.semangka ?? 999).sort((a, b) => a - b), santai = robot(10, false, 3, 1);
  console.log(`    rajin: target hari ${h[0]}/${h[15]}/${h[29]}, dapur ${t.map((x) => x.temu.dapur).sort((a, b) => a - b).filter((_, i) => i % 14 === 0).join('/')}, bengkel ${t.map((x) => x.temu.bengkel).sort((a, b) => a - b).filter((_, i) => i % 14 === 0).join('/')}, alat pertama ${t.map((x) => x.temu.tempa).sort((a, b) => a - b).filter((_, i) => i % 14 === 0).join('/')}, oksigen ${t.map((x) => x.temu.oksigen).sort((a, b) => a - b).filter((_, i) => i % 14 === 0).join('/')}, udara terendah ${Math.round(Math.min(...t.map((x) => x.udara)))}, jumlah tingkat di akhir ${t.map((x) => x.tingkat).sort((a, b) => a - b).filter((_, i) => i % 14 === 0).join('/')}, tomat ${tom[0]}/${tom[15]}/${tom[29]}, jagung ${jg[0]}/${jg[15]}/${jg[29]}, semangka ${sm[0]}/${sm[15]}/${sm[29]} (cepat/tengah/lambat)\n    penumpang bangun, contoh tiga robot: ${t.slice(0, 3).map((x) => x.bangun.join(',')).join(' | ')}, beku ${t.map((x) => x.temu.beku).sort((a, b) => a - b).filter((_, i) => i % 14 === 0).join('/')}, malam penumpang lapar paling banyak ${Math.max(...t.map((x) => x.orangLapar))}, pangan hari 75 ${Math.round(Math.min(...t.map((x) => x.pangan)))}+; santai bangun ${santai.bangun.join(',')}, lapar ${santai.orangLapar}\n    kandang hari ${t[0].kandang}, kolam ${t[0].kolam}; hari 75: ternak ${t[0].hewan}, ikan ${t[0].ikan}, disetor ${t[0].hewani}\n    anjungan hari ${t.map((x) => x.temu.anjungan).sort((a, b) => a - b).filter((_, i) => i % 14 === 0).join('/')}, mendarat ${t.map((x) => x.temu.mendarat ?? 999).sort((a, b) => a - b).filter((_, i) => i % 14 === 0).join('/')}; santai anjungan ${santai.temu.anjungan}, mendarat ${santai.temu.mendarat}\n    santai, bayam saja: hari ${santai.hari}, udara terendah ${Math.round(santai.udara)}, oksigen hari ${santai.temu.oksigen}, malam kelaparan ${santai.lapar} (rajin paling banyak ${Math.max(...t.map((x) => x.lapar))})`);
  console.log(`    robot teman hari ${[1, 2, 3].map((n) => t.map((x) => x.temu['robot' + n] ?? 999).sort((a, b) => a - b).filter((_, i) => i % 14 === 0).join('/')).join(', tingkat berikutnya ')}`);
  assert.ok(h[0] >= 18 && h[29] <= 60 && santai.hari <= 110); for (const x of t) { assert.equal(x.misi, D.MISI.length); assert.equal(x.awal, 0, 'tidak kelaparan sebelum panen pertama'); }
});
console.log(`\n${n} uji lolos`);
