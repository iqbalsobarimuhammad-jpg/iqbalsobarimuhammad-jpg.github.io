// Aturan main tanpa gambar. Semua fungsi mengubah "k" (keadaan) dan mengembalikan hasil untuk ditampilkan.
import { HARI_MUSIM, LEBAR, DALAM, MUSIM, TANAMAN, ALAT, TENAGA_PENUH, AIR_PENUH, PAGI, TENGAH_MALAM, PINGSAN, TARGET_PANGAN, MISI, BENIH_AWAL, RAMUAN, DAYA_COBA, TANDON_PENUH, DAUR_AIR, KENYANG_PENUH, LAPAR_HARIAN, LAPAR, ALGA_KENYANG, ALGA_PENUH, RUANGAN, LOGAM_PUING, MASAKAN, AIR_MASAK, LAMA_MASAK, ALAT_TEMPA, TINGKAT_MAKS, LAMA_TEMPA, TEMPA, PETAK_TINGKAT, AIR_TINGKAT, RUTE, UDARA_PENUH, NAPAS, UDARA_TANAMAN, UDARA_MESIN, AIR_MESIN, TIPIS, SESAK, SARING_AWAL, SARING_KOTOR, RAWAT, ORANG, PANGAN_BANGUN, UDARA_BANGUN, MAKAN_ORANG, HATI, HEWANI, BARANG, PAKAN, PAKAN_PENUH, HEWAN, SAYANG, ELUS, IKAN, IKAN_PENUH, IKAN_AWAL, TENAGA_PANCING, LAMA_PANCING, JARAK, SABUK, MEMUTAR, BAKAR_PENUH, LAJU, DARAT, UDARA_LUAR, HIJAU_PENUH, MUSIM_PLANET, BARIS_LUAR, BIJIH, TUMBUH_BIJIH, TENAGA_BIJIH, JERUK, WAHANA_LOGAM, DUDUK_TENAGA, JARAK_TEBAR, PELUANG_HUJAN, ROBOT } from './data.js';
import { KISAH } from './kisah.js';

export const VERSI = 12, PETAK_DALAM = LEBAR * DALAM, PETAK_SEMUA = PETAK_DALAM + LEBAR * BARIS_LUAR;

// Pengacak yang benihnya ikut disimpan, supaya muat ulang tidak mengubah nasib.
function acak(k) {
  k.acak = (k.acak + 0x6d2b79f5) >>> 0; let t = k.acak;
  t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const luarBaru = () => ({ bijih: BIJIH.map(() => 0), tanam: [], jeruk: null, sapa: 0, kenal: 0, wahana: false, duduk: 0 }); // hari terakhir dipukul, disapa, diduduki
const petakKosong = () => ({ isi: null, olah: false, basah: false, tanam: null, umur: 0, siap: false, layu: false, haus: 0 });

export function baru({ nama = 'Astronot', rupa = 0, benih = Date.now() } = {}) {
  const k = {
    versi: VERSI, nama, rupa, acak: benih >>> 0,
    hari: 1, menit: PAGI, tenaga: TENAGA_PENUH, kredit: 60, pangan: 0, air: AIR_PENUH, tandon: 36, kenyang: 35, alga: ALGA_PENUH,
    alat: 'tangan', benihPilih: 'bayam', benih: { ...BENIH_AWAL }, hasil: {}, setoran: {}, masakan: {}, logam: 0, ruang: { dapur: false, bengkel: false, oksigen: false, beku: false, kandang: false, kolam: false, anjungan: false, teras: false }, jalan: { sisa: JARAK, laju: 0, sabuk: false, dengar: 0 }, bakar: 0, mendarat: null, planet: '', hijau: 0, luar: luarBaru(), penumpang: {}, pakan: 0, hewan: [], eram: null, sarang: 0, kolam: {}, udara: UDARA_PENUH, saring: SARING_AWAL, tingkat: { penyiram: 1, cangkul: 1, sabit: 1 }, drone: null, robot: null,
    petak: Array.from({ length: LEBAR * DALAM }, petakKosong),
    sintesa: null, gen: { kenal: Object.keys(BENIH_AWAL), coba: {}, jadi: {} }, // coba: gagal per pasangan, jadi: berhasil per pasangan
    hitung: {}, misi: 0, tamat1: false, tempat: null,
  };
  for (let i = 0; i < k.petak.length; i++) {
    const x = i % LEBAR, y = Math.floor(i / LEBAR), r = acak(k);
    if (x >= 3 && x <= 5 && y >= 4) { if (y === 4) k.petak[i].isi = 'semak'; continue; } // sudut depan lega untuk mulai
    k.petak[i].isi = r < 0.2 ? 'puing' : r < 0.55 ? 'semak' : null;
  }
  for (let kurang = 10 - k.petak.filter((p) => p.isi === 'puing').length, i = LEBAR - 1; kurang > 0; i += 7) { const p = k.petak[i % (LEBAR * 4)]; if (p.isi !== 'puing') { p.isi = 'puing'; kurang--; } } // logamnya harus cukup untuk dapur
  return k;
}

// Setelah mendarat, empat wilayah antariksa berganti jadi empat musim di planet
export const namaMusim = (k, m = musimKe(k.hari)) => (k.mendarat ? MUSIM_PLANET : MUSIM)[m];
export const musimKe = (hari) => Math.floor((hari - 1) / HARI_MUSIM) % MUSIM.length;
export const tanggal = (hari) => ((hari - 1) % HARI_MUSIM) + 1;
export const tahun = (hari) => Math.floor((hari - 1) / (HARI_MUSIM * MUSIM.length)) + 1;
export const jam = (menit) => { const m = Math.floor(menit / 10) * 10 % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}.${String(m % 60).padStart(2, '0')}`; };
export const cocok = (id, hari) => TANAMAN[id].musim.includes(musimKe(hari));
// Sisa malam di musim ini cukup sampai panen pertama? Musim berikutnya ikut dihitung kalau tanamannya tahan.
export function sempat(id, hari) {
  const t = TANAMAN[id]; if (!cocok(id, hari)) return false;
  return cocok(id, hari + t.hari);
}
export const jumlah = (o) => Object.values(o).reduce((a, b) => a + b, 0);

function catat(k, apa, n = 1) {
  k.hitung[apa] = (k.hitung[apa] || 0) + n;
  let selesai = null;
  while (k.misi < MISI.length && (k.hitung[MISI[k.misi].hitung] || 0) >= MISI[k.misi].target) { selesai = MISI[k.misi]; k.misi++; k.kredit += 10; }
  return selesai;
}
export function misiKini(k) {
  const m = MISI[k.misi];
  if (k.mendarat && !m && k.hijau < HIJAU_PENUH) return { judul: `Hijaukan ${k.planet}`, ket: 'Pegang benih, lalu tebar di tanah kosong di luar kapal.', ada: k.hijau, target: HIJAU_PENUH };
  if (m && !k.mendarat && jumlahOrang(k)) { // dua misi panjang: tampilkan jaraknya selama masih di jalan
    if (m.hitung === 'sabuk' && k.jalan.sisa > SABUK) return { judul: 'Menuju sabuk asteroid', ket: 'Jaga reaktor tetap terisi. Kapal maju tiap malam.', ada: JARAK - k.jalan.sisa, target: JARAK - SABUK };
    if (m.hitung === 'mendarat' && k.jalan.sisa > 0) return { judul: 'Menuju planet', ket: 'Jaga reaktor tetap terisi. Kapal maju tiap malam.', ada: Math.max(0, JARAK - k.jalan.sisa), target: JARAK };
  }
  if (m && !(m.nanti && !jumlahOrang(k))) return { ...m, ada: Math.min(m.target, k.hitung[m.hitung] || 0) };
  const n = jumlahOrang(k), butuh = PANGAN_BANGUN[n]; if (!butuh) return null;
  return k.pangan < butuh ? { judul: 'Isi Bank Pangan', ket: `Kumpulkan cukup pangan untuk membangunkan penumpang ${['pertama', 'kedua', 'ketiga'][n]}.`, ada: Math.floor(k.pangan), target: butuh } : { judul: 'Bangunkan penumpang', ket: 'Pilih satu kapsul di ruang tidur beku.', ada: 0, target: 1 };
  return null;
}

// Apa yang akan terjadi kalau tombol aksi ditekan di petak i. Tidak mengubah apa pun.
// tegak: pemain menghadap kiri atau kanan, jadi baris tiga petaknya memanjang ke depan-belakang.
export function tawaran(k, i, tegak = false) {
  const t = satu(k, i); if (!t) return null; const aksi = { penyiram: 'siram', cangkul: 'cangkul', sabit: 'sabit' }[k.alat];
  if (t.aksi === 'panen' || !aksi || !(k.tingkat[k.alat] > 1)) return t.aksi ? { ...t, kena: [i] } : t;
  let kena = jangkauan(i, PETAK_TINGKAT[k.tingkat[k.alat]], tegak).filter((j) => satu(k, j)?.aksi === aksi); if (aksi === 'siram') kena = kena.slice(0, k.air);
  return kena.length ? { ...satu(k, kena[0]), kena } : t;
}
// Petak yang terjangkau sekali pakai, yang dituju selalu pertama
function jangkauan(i, n, tegak) {
  const awal = i < PETAK_DALAM ? 0 : PETAK_DALAM, baris = awal ? BARIS_LUAR : DALAM, x = i % LEBAR, y = Math.floor((i - awal) / LEBAR), // kebun dalam dan luar tidak saling terjangkau
    geser = [[0, 0], ...(tegak ? [[0, -1], [0, 1]] : [[-1, 0], [1, 0]]), ...(tegak ? [[-1, 0], [1, 0]] : [[0, -1], [0, 1]]), [-1, -1], [1, -1], [-1, 1], [1, 1]];
  return geser.slice(0, n).map(([a, b]) => [x + a, y + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < LEBAR && b < baris).map(([a, b]) => awal + a + b * LEBAR);
}
function satu(k, i) {
  const p = k.petak[i]; if (!p) return null;
  if (p.siap) return { aksi: 'panen', teks: 'Panen', tenaga: 0 };
  const a = k.alat, bisa = (aksi, teks) => ({ aksi, teks, tenaga: ALAT[a].tenaga }), tidak = (pesan) => ({ aksi: null, pesan });
  if (p.isi === 'puing') return a === 'palu' ? bisa('palu', 'Hancurkan') : tidak('Puing ini perlu Palu.');
  if (p.isi === 'semak') return a === 'sabit' ? bisa('sabit', 'Babat') : tidak('Semak ini perlu Sabit.');
  if (p.layu) return a === 'sabit' ? bisa('sabit', 'Babat') : tidak('Tanaman ini sudah layu. Bersihkan pakai Sabit.');
  if (a === 'tangan') return tidak(p.tanam ? 'Belum siap dipanen.' : 'Tanganmu kosong. Pilih alat dulu.');
  if (a === 'cangkul') return p.olah ? tidak(p.tanam ? 'Sudah ada tanamannya.' : 'Petak ini sudah dicangkul.') : bisa('cangkul', 'Cangkul');
  if (a === 'penyiram') {
    if (!p.olah) return tidak('Cangkul dulu petaknya.');
    if (p.basah) return tidak('Petak ini sudah disiram hari ini.');
    return k.air > 0 ? bisa('siram', 'Siram') : tidak(k.tandon > 0 ? 'Air habis. Isi di tangki air.' : 'Air kapal habis. Tunggu didaur ulang besok pagi.');
  }
  if (a === 'benih') {
    if (p.tanam) return tidak('Sudah ada tanamannya.');
    if (!p.olah) return tidak('Cangkul dulu petaknya.');
    if (!(k.benih[k.benihPilih] > 0)) return tidak('Benih habis. Ambil dari hasil panen di Lab Benih.');
    if (!cocok(k.benihPilih, k.hari)) return tidak(`${TANAMAN[k.benihPilih].nama} tidak tahan di ${namaMusim(k).nama}.`);
    return bisa('tanam', 'Tanam');
  }
  if (a === 'sabit') return tidak('Belum ada yang perlu dibabat.');
  return tidak('Tidak ada puing di sini.');
}

function petik(k, i) {
  const p = k.petak[i], id = p.tanam, T = TANAMAN[id], n = T.buah + (i >= PETAK_DALAM ? 1 : 0); // tanah asli lebih subur
  k.hasil[id] = (k.hasil[id] || 0) + n; p.siap = false; if (T.lagi) p.umur = T.hari - T.lagi; else { p.tanam = null; p.umur = 0; } return { dapat: id, n, misi: catat(k, 'panen') };
}
export function kerjakan(k, i, tegak = false) {
  const t = tawaran(k, i, tegak); if (!t) return null;
  if (!t.aksi) return { gagal: t.pesan };
  if (k.tenaga < t.tenaga) return { gagal: 'Tenagamu habis. Makan sesuatu atau tidur.', lelah: true };
  const p = k.petak[t.kena[0]], semua = t.kena.map((j) => k.petak[j]); k.tenaga -= t.tenaga;
  const hasil = { aksi: t.aksi, kena: t.kena };
  if (t.aksi === 'panen') {
    Object.assign(hasil, petik(k, t.kena[0]));
  } else if (t.aksi === 'palu' || t.aksi === 'sabit') {
    hasil.dari = p.isi || 'layu'; if (p.isi === 'puing') { hasil.logam = LOGAM_PUING; k.logam += LOGAM_PUING; } for (const q of semua) Object.assign(q, q.layu ? { tanam: null, umur: 0, layu: false } : { isi: null });
    hasil.misi = catat(k, 'bersih', semua.length);
  } else if (t.aksi === 'cangkul') { for (const q of semua) { q.olah = true; q.basah = false; } hasil.misi = catat(k, 'olah', semua.length); }
  else if (t.aksi === 'siram') { for (const q of semua) q.basah = true; k.air -= semua.length; hasil.misi = catat(k, 'siram', semua.length); }
  else if (t.aksi === 'tanam') {
    p.tanam = k.benihPilih; p.umur = 0; p.haus = 0; const luar = t.kena[0] >= PETAK_DALAM ? catat(k, 'tanamluar') : null;
    if (--k.benih[k.benihPilih] <= 0) { // pindah ke benih lain yang masih ada dan cocok
      delete k.benih[k.benihPilih];
      const lain = Object.keys(k.benih).find((b) => cocok(b, k.hari)); if (lain) k.benihPilih = lain;
    }
    hasil.misi = catat(k, 'tanam') || luar;
  }
  return hasil;
}

export const kapasitas = (k) => AIR_TINGKAT[k.tingkat.penyiram];
export function isiAir(k) { const n = Math.min(kapasitas(k) - k.air, k.tandon); k.air += n; k.tandon -= n; return n; }
// ---- Lab Benih ----
function tambahBenih(k, id, n) { k.benih[id] = (k.benih[id] || 0) + n; if (!(k.benih[k.benihPilih] > 0)) k.benihPilih = id; }
const kurangi = (o, id) => { if (!--o[id]) delete o[id]; };
export function ambilBenih(k, id) {
  if (!(k.hasil[id] > 0) || !TANAMAN[id]) return { gagal: 'Tidak punya.' };
  kurangi(k.hasil, id); tambahBenih(k, id, TANAMAN[id].biji); return { n: TANAMAN[id].biji, misi: catat(k, 'ambil') };
}
export const pasangan = (a, b) => [a, b].sort().join('+');
export const ramuan = (a, b) => RAMUAN.find((r) => pasangan(r.a, r.b) === pasangan(a, b)) || null;
export const dayaSintesa = (a, b) => ramuan(a, b)?.daya ?? DAYA_COBA;
// Tiap percobaan menambah data, jadi peluang berikutnya naik.
export const peluang = (k, a, b) => { const s = pasangan(a, b); return ramuan(a, b) ? Math.min(0.95, 0.4 + 0.2 * (k.gen.coba[s] || 0) + 0.15 * (k.gen.jadi[s] || 0)) : 0; };
// Yang boleh diketahui pemain sebelum mencoba
export function kabarPasangan(k, a, b) {
  const s = pasangan(a, b), r = ramuan(a, b), pernah = k.gen.coba[s] || k.gen.jadi[s]; if (!pernah) return { baru: true };
  return r ? { peluang: peluang(k, a, b), jadi: k.gen.jadi[s] ? r.jadi : null } : { buntu: true };
}
export function mulaiSintesa(k, a, b) {
  if (k.sintesa) return { gagal: 'Lab masih bekerja sampai besok pagi.' };
  if (!a || !b || a === b) return { gagal: 'Pilih dua benih yang berbeda.' };
  if (!(k.benih[a] > 0 && k.benih[b] > 0)) return { gagal: 'Benihnya tidak cukup.' };
  const daya = dayaSintesa(a, b); if (k.kredit < daya) return { gagal: `Butuh ${daya} kredit untuk listriknya.` };
  k.kredit -= daya; kurangi(k.benih, a); kurangi(k.benih, b); if (!(k.benih[k.benihPilih] > 0)) k.benihPilih = Object.keys(k.benih)[0] || 'bayam';
  k.sintesa = { a, b }; return { misi: catat(k, 'sintesa') };
}
function hasilSintesa(k) {
  const { a, b } = k.sintesa, s = pasangan(a, b), r = ramuan(a, b), untung = acak(k) < peluang(k, a, b); k.sintesa = null;
  if (!untung) { k.gen.coba[s] = (k.gen.coba[s] || 0) + 1; return { a, b, jadi: null, cocok: !!r, peluang: peluang(k, a, b) }; }
  const baru = !k.gen.kenal.includes(r.jadi); if (baru) k.gen.kenal.push(r.jadi); k.gen.jadi[s] = (k.gen.jadi[s] || 0) + 1; tambahBenih(k, r.jadi, 1); return { a, b, jadi: r.jadi, cocok: true, baru };
}
export function setor(k, id, n = 1) {
  n = Math.min(n, k.hasil[id] || 0); if (n <= 0) return { gagal: 'Tidak ada yang bisa disetor.' };
  k.hasil[id] -= n; if (!k.hasil[id]) delete k.hasil[id];
  k.setoran[id] = (k.setoran[id] || 0) + n;
  return { n, misi: catat(k, 'kirim', n) };
}
export function makan(k, id) {
  if (!(k.hasil[id] > 0)) return { gagal: 'Tidak punya.' };
  if (k.kenyang >= KENYANG_PENUH && k.tenaga >= TENAGA_PENUH) return { gagal: 'Kamu masih kenyang.' };
  if (!--k.hasil[id]) delete k.hasil[id];
  k.tenaga = Math.min(TENAGA_PENUH, k.tenaga + BARANG[id].tenaga);
  k.kenyang = Math.min(KENYANG_PENUH, k.kenyang + BARANG[id].kenyang);
  return { tenaga: BARANG[id].tenaga, kenyang: BARANG[id].kenyang, misi: catat(k, 'makan') };
}
export function makanAlga(k) {
  if (!(k.alga > 0)) return { gagal: 'Alga habis. Tumbuh satu porsi lagi besok pagi.' };
  if (k.kenyang > KENYANG_PENUH - 15) return { gagal: 'Kamu masih kenyang. Simpan alganya.' };
  k.alga--; k.kenyang = Math.min(KENYANG_PENUH, k.kenyang + ALGA_KENYANG); return { kenyang: ALGA_KENYANG, misi: catat(k, 'makan') };
}
// ---- Ruangan dan dapur ----
export function perbaiki(k, id) {
  const r = RUANGAN[id]; if (k.ruang[id]) return { gagal: 'Sudah diperbaiki.' }; if (r.syarat && !k.ruang[r.syarat]) return { gagal: `Butuh alat dari ${RUANGAN[r.syarat].nama.toLowerCase()} dulu.` };
  if (k.logam < r.logam) return { gagal: `Logam kurang ${r.logam - k.logam}. Hancurkan puing pakai Palu.` };
  if (k.kredit < r.kredit) return { gagal: `Kredit kurang ${r.kredit - k.kredit}. Setor hasil panen dulu.` };
  k.logam -= r.logam; k.kredit -= r.kredit; k.ruang[id] = true; if (id === 'kolam') k.kolam = { nila: IKAN_AWAL }; return { misi: catat(k, id === 'dapur' ? 'perbaiki' : id) };
}
// Alasan belum bisa memasak, atau null kalau bisa
export function halangan(k, id) {
  const m = MASAKAN[id]; for (const b in m.bahan) if (!((k.hasil[b] || 0) >= m.bahan[b])) return `Butuh ${m.bahan[b]} ${BARANG[b].nama.toLowerCase()}`;
  if ((m.alga || 0) > k.alga) return 'Alga di bioreaktor habis'; if (k.tandon < AIR_MASAK) return 'Air kapal habis'; if (k.menit + LAMA_MASAK >= PINGSAN) return 'Sudah terlalu larut'; return null;
}
export function masak(k, id) {
  if (!k.ruang.dapur) return { gagal: 'Dapurnya masih rusak.' }; const h = halangan(k, id); if (h) return { gagal: h + '.' }; const m = MASAKAN[id];
  for (const b in m.bahan) { k.hasil[b] -= m.bahan[b]; if (!k.hasil[b]) delete k.hasil[b]; }
  k.alga -= m.alga || 0; k.tandon -= AIR_MASAK; k.masakan[id] = (k.masakan[id] || 0) + 1; maju(k, LAMA_MASAK); return { misi: catat(k, 'masak') };
}
export function makanMasakan(k, id) {
  if (!(k.masakan[id] > 0)) return { gagal: 'Tidak punya.' }; if (k.kenyang >= KENYANG_PENUH && k.tenaga >= TENAGA_PENUH) return { gagal: 'Kamu masih kenyang.' }; const m = MASAKAN[id];
  if (!--k.masakan[id]) delete k.masakan[id]; k.kenyang = Math.min(KENYANG_PENUH, k.kenyang + m.kenyang); k.tenaga = Math.min(TENAGA_PENUH, k.tenaga + m.tenaga); return { kenyang: m.kenyang, tenaga: m.tenaga, misi: catat(k, 'makan') };
}
// ---- Bengkel ----
export function halanganTempa(k, id) {
  const t = k.tingkat[id]; if (t >= TINGKAT_MAKS) return 'Sudah maksimal'; const b = TEMPA[t + 1];
  if (k.logam < b.logam) return `Butuh ${b.logam} logam`; if (k.kredit < b.kredit) return `Butuh ${b.kredit} kredit`; if (k.menit + LAMA_TEMPA >= PINGSAN) return 'Sudah terlalu larut'; return null;
}
export function tempa(k, id) {
  if (!k.ruang.bengkel || !ALAT_TEMPA.includes(id)) return { gagal: 'Belum bisa.' }; const h = halanganTempa(k, id); if (h) return { gagal: h + '.' };
  const b = TEMPA[++k.tingkat[id]]; k.logam -= b.logam; k.kredit -= b.kredit; maju(k, LAMA_TEMPA); return { tingkat: k.tingkat[id], misi: catat(k, 'tempa') };
}
export function kirimDrone(k, rute) {
  const r = RUTE[rute]; if (!k.ruang.bengkel || !r) return { gagal: 'Belum bisa.' }; if (k.drone) return { gagal: 'Dronenya masih di luar.' };
  if (k.kredit < r.kredit) return { gagal: `Butuh ${r.kredit} kredit.` }; k.kredit -= r.kredit; k.drone = rute; return { misi: catat(k, 'drone') };
}
function dronePulang(k, tambah = 0) {
  const id = k.drone, r = RUTE[id], [a, b] = r.logam; k.drone = null;
  const logam = acak(k) < r.hilang ? 0 : a + Math.floor(acak(k) * (b - a + 1)) + tambah; k.logam += logam; return { rute: id, logam };
}
// ---- Robot teman ----
const KAPTEN_TERAKHIR = 6; // jumlah pesan radio sampai rekaman terakhir kapten
export const halanganRobot = (k) => { const b = ROBOT[(k.robot?.tingkat || 0) + 1]; if (!b) return 'Sudah paling tinggi'; if (k.logam < b.logam) return `Logam kurang ${b.logam - k.logam}`; if (k.kredit < b.kredit) return `Kredit kurang ${b.kredit - k.kredit}`; return null; };
// Memperbaiki pertama kali, lalu menaikkan tingkatnya
export function rakitRobot(k, nama = '') {
  if (!k.ruang.bengkel) return { gagal: 'Belum bisa.' }; const h = halanganRobot(k); if (h) return { gagal: h + '.' }; const t = (k.robot?.tingkat || 0) + 1, b = ROBOT[t]; k.logam -= b.logam; k.kredit -= b.kredit;
  if (k.robot) k.robot.baterai += b.baterai - ROBOT[t - 1].baterai; else k.robot = { nama: namaRobot(nama), tingkat: 0, baterai: b.baterai, kerja: true, bicara: 0, kenal: 0 }; k.robot.tingkat = t; return { tingkat: t };
}
export const namaRobot = (n) => String(n || '').trim().slice(0, 12) || 'Embun';
// Pekerjaan robot di petak i, atau null. Yang paling mendesak bernilai paling kecil.
function tugasRobot(k, i) {
  const p = k.petak[i], bisa = ROBOT[k.robot.tingkat].kerja, luar = i >= PETAK_DALAM;
  if (p.tanam && !p.layu && !p.siap && !p.basah) return luar || k.tandon > 0 ? { aksi: 'siram', urut: 0 } : null; if (p.siap && !p.layu) return bisa.includes('panen') ? { aksi: 'panen', urut: 1 } : null;
  if (p.isi || p.layu) return bisa.includes('bersih') ? { aksi: 'bersih', urut: 2 } : null; if (!p.olah) return bisa.includes('cangkul') ? { aksi: 'cangkul', urut: 3 } : null; return null;
}
// Petak berikutnya di kebun dalam atau luar. jarak(i) menentukan mana yang didahulukan di antara pekerjaan yang sama mendesaknya.
export function kerjaRobot(k, luar, jarak = (i) => i) {
  if (!k.robot?.kerja || k.robot.baterai <= 0) return -1; let baik = -1, nilai = Infinity;
  for (let i = luar ? PETAK_DALAM : 0; i < (luar ? k.petak.length : PETAK_DALAM); i++) { const t = tugasRobot(k, i); if (!t) continue; const n = t.urut * 1000 + jarak(i); if (n < nilai) { nilai = n; baik = i; } } return baik;
}
export function robotKerjakan(k, i) {
  if (!k.robot?.kerja || k.robot.baterai <= 0 || !k.petak[i]) return null; const t = tugasRobot(k, i); if (!t) return null; const p = k.petak[i], r = { aksi: t.aksi }; k.robot.baterai--;
  if (t.aksi === 'siram') { p.basah = true; if (i < PETAK_DALAM) k.tandon--; r.misi = catat(k, 'siram'); }
  else if (t.aksi === 'panen') Object.assign(r, petik(k, i)); else if (t.aksi === 'bersih') { if (p.isi === 'puing') { r.logam = LOGAM_PUING; k.logam += LOGAM_PUING; } Object.assign(p, p.layu ? { tanam: null, umur: 0, layu: false } : { isi: null }); r.misi = catat(k, 'bersih'); }
  else { p.olah = true; p.basah = false; r.misi = catat(k, 'olah'); } return r;
}
// ke: nomor cerita baru yang terbuka, atau null. cerita: daftar { butuh } dari robot.js
export function ngobrolRobot(k, cerita) {
  const r = k.robot, baru = r.bicara !== k.hari; r.bicara = k.hari; const c = cerita[r.kenal], b = c?.butuh, siap = c && (!b || (b === 'anjungan' ? k.ruang.anjungan : b === 'kapten' ? k.jalan.dengar >= KAPTEN_TERAKHIR : b === 'mendarat' ? !!k.mendarat && !!k.hitung.luar : !!k.luar.jeruk));
  return { baru, ke: baru && siap ? r.kenal++ : null };
}
// ---- Penumpang ----
export const jumlahOrang = (k) => Object.keys(k.penumpang).length;
export const akrab = (k, id) => { const h = k.penumpang[id]?.hati ?? 0; return h >= HATI.akrab ? 2 : h >= HATI.teman ? 1 : 0; };
export function halanganBangun(k, id) {
  if (k.penumpang[id]) return 'Sudah bangun'; const butuh = PANGAN_BANGUN[jumlahOrang(k)]; if (k.pangan < butuh) return 'Pangan belum cukup'; if (k.udara < UDARA_BANGUN) return 'Udara terlalu tipis'; return null;
}
export function bangunkan(k, id) {
  if (!k.ruang.beku || !Object.hasOwn(ORANG, id)) return { gagal: 'Belum bisa.' }; const h = halanganBangun(k, id); if (h) return { gagal: h + '.' };
  k.penumpang[id] = { hati: 0, bicara: 0, hadiah: 0, cerita: 0 }; return { misi: catat(k, 'bangun') };
}
const tambahHati = (k, id, n) => { const o = k.penumpang[id]; o.hati = Math.min(HATI.penuh, Math.max(0, o.hati + n)); };
// Hati naik sekali sehari. cerita: nomor cerita baru yang terbuka karena sudah lebih akrab, atau null
export function ngobrol(k, id) {
  const o = k.penumpang[id]; if (!o) return { gagal: 'Belum bangun.' }; const baru = o.bicara !== k.hari; if (baru) { o.bicara = k.hari; tambahHati(k, id, HATI.bicara); }
  const cerita = akrab(k, id) > o.cerita ? o.cerita++ : null; return { baru, cerita, akrab: akrab(k, id) };
}
export function beri(k, id, barang) {
  const o = k.penumpang[id]; if (!o) return { gagal: 'Belum bangun.' }; if (o.hadiah === k.hari) return { gagal: 'Hari ini sudah diberi.' };
  const dari = k.hasil[barang] > 0 ? k.hasil : k.masakan[barang] > 0 ? k.masakan : null; if (!dari) return { gagal: 'Tidak punya.' };
  kurangi(dari, barang); o.hadiah = k.hari; const suka = ORANG[id].suka.includes(barang); tambahHati(k, id, suka ? HATI.suka : HATI.biasa); return { suka };
}
// ---- Kandang ----
export const jumlahIkan = (k) => jumlah(k.kolam);
export const butuhPakan = (k) => ({ ternak: k.hewan.reduce((a, h) => a + HEWAN[h.jenis].makan, 0), ikan: Math.ceil(jumlahIkan(k) / 3) });
export const dewasa = (h) => h.umur >= HEWAN[h.jenis].dewasa;
// Bahan ini sudah pernah bisa didapat? Untuk membuka resep.
export const dikenal = (k, b) => (TANAMAN[b] ? k.gen.kenal.includes(b) : b === 'telur' || b === 'susu' ? k.hewan.some((h) => HEWAN[h.jenis].hasil === b) : b in k.kolam);
export function isiPakan(k, id, n = 1) {
  if (!PAKAN[id] || !(k.hasil[id] > 0)) return { gagal: 'Tidak punya.' }; n = Math.min(n, k.hasil[id], Math.ceil((PAKAN_PENUH - k.pakan) / PAKAN[id])); if (n <= 0) return { gagal: 'Tempat pakan sudah penuh.' };
  k.hasil[id] -= n; if (!k.hasil[id]) delete k.hasil[id]; k.pakan = Math.min(PAKAN_PENUH, k.pakan + n * PAKAN[id]); return { n };
}
export function halanganTetas(k, jenis) {
  const H = HEWAN[jenis]; if (k.eram) return 'Inkubator dipakai'; if (k.hewan.filter((h) => h.jenis === jenis).length >= H.maks) return 'Kandang penuh'; if (k.kredit < H.kredit) return `Butuh ${H.kredit} kredit`; return null;
}
export function tetaskan(k, jenis) {
  if (!k.ruang.kandang || !Object.hasOwn(HEWAN, jenis)) return { gagal: 'Belum bisa.' }; const h = halanganTetas(k, jenis); if (h) return { gagal: h + '.' };
  k.kredit -= HEWAN[jenis].kredit; k.eram = { jenis, sisa: HEWAN[jenis].eram }; return { misi: catat(k, 'tetas') };
}
export function elus(k, i) {
  const h = k.hewan[i]; if (!h) return { gagal: 'Tidak ada.' }; const baru = h.elus !== k.hari; if (baru) { h.elus = k.hari; h.hati = Math.min(100, h.hati + ELUS); } return { baru };
}
export function perah(k, i) { const h = k.hewan[i]; if (!h?.susu) return { gagal: 'Belum ada susunya.' }; const n = h.susu; h.susu = 0; k.hasil.susu = (k.hasil.susu || 0) + n; return { n }; }
export function ambilTelur(k) { const n = k.sarang; if (!n) return { gagal: k.hewan.some((h) => h.jenis === 'ayam') ? 'Belum ada telur. Ayam yang kenyang bertelur tiap pagi.' : 'Sarangnya kosong. Belum ada ayam.' }; k.sarang = 0; k.hasil.telur = (k.hasil.telur || 0) + n; return { n }; }
function malamTernak(k, r) {
  if (k.eram && --k.eram.sisa <= 0) { const { jenis } = k.eram, ada = k.hewan.map((h) => h.nama), nama = HEWAN[jenis].julukan.find((n) => !ada.includes(n)); k.hewan.push({ jenis, nama, umur: 0, hati: 20, elus: 0, susu: 0 }); k.eram = null; r.lahir = { jenis, nama }; }
  r.ternakLapar = 0; r.telur = 0; r.susu = 0;
  for (const h of k.hewan) {
    const H = HEWAN[h.jenis]; if (r.lahir?.nama === h.nama) continue; // yang baru menetas belum makan
    if (k.pakan < H.makan) { r.ternakLapar++; h.hati = Math.max(0, h.hati - 6); continue; }
    k.pakan -= H.makan; h.umur++; if (!dewasa(h)) continue; const n = h.hati >= SAYANG ? 2 : 1;
    if (h.jenis === 'ayam') { k.sarang = Math.min(16, k.sarang + n); r.telur += n; } else { h.susu = Math.min(4, h.susu + n); r.susu += n; }
  }
}
// ---- Kolam ----
export function beliIkan(k, id) {
  const I = Object.hasOwn(IKAN, id) && IKAN[id]; if (!k.ruang.kolam || !I) return { gagal: 'Belum bisa.' }; if (jumlahIkan(k) + I.isi > IKAN_PENUH) return { gagal: 'Kolamnya penuh.' }; if (k.kredit < I.kredit) return { gagal: `Butuh ${I.kredit} kredit.` };
  k.kredit -= I.kredit; k.kolam[id] = (k.kolam[id] || 0) + I.isi; return { n: I.isi };
}
export const halanganPancing = (k) => (!jumlahIkan(k) ? 'Kolamnya kosong. Tetaskan bibit ikan dulu.' : k.tenaga < TENAGA_PANCING ? 'Tenagamu habis. Makan sesuatu atau tidur.' : null);
export function pancing(k, kena) { // dipanggil saat tali ditarik
  const h = halanganPancing(k); if (h) return { gagal: h }; k.tenaga -= TENAGA_PANCING; maju(k, LAMA_PANCING); if (!kena) return { lepas: true };
  const ada = Object.keys(k.kolam).filter((id) => k.kolam[id] > 0), berat = (id) => k.kolam[id] * HEWANI[id].muncul; let u = acak(k) * ada.reduce((a, id) => a + berat(id), 0); const dapat = ada.find((id) => (u -= berat(id)) < 0) || ada[0];
  k.kolam[dapat]--; k.hasil[dapat] = (k.hasil[dapat] || 0) + 1; return { dapat, misi: catat(k, 'pancing') };
}
function malamKolam(k, r) {
  const n = jumlahIkan(k); if (!n) return; const makan = Math.ceil(n / 3); if (k.pakan < makan) { r.ikanLapar = true; return; } k.pakan -= makan; r.ikanBaru = 0;
  for (const id in k.kolam) if (k.kolam[id] >= 2) { const t = Math.min(IKAN_PENUH - jumlahIkan(k), Math.max(1, Math.floor(k.kolam[id] / 3))); if (t > 0) { k.kolam[id] += t; r.ikanBaru += t; } }
  // Kotoran ikan jadi pupuk: air kolam mempercepat beberapa tanaman satu hari
  const calon = k.petak.filter((p) => p.tanam && !p.layu && !p.siap); r.subur = 0; for (let i = Math.min(3, Math.floor(n / 4)); i > 0 && calon.length; i--) { const [p] = calon.splice(Math.floor(acak(k) * calon.length), 1); if (++p.umur >= TANAMAN[p.tanam].hari) { p.siap = true; r.siap++; } r.subur++; }
}
// ---- Anjungan ----
export function isiBakar(k, id, n = 1) {
  if (!PAKAN[id] || !(k.hasil[id] > 0)) return { gagal: 'Tidak punya.' }; n = Math.min(n, k.hasil[id], Math.ceil((BAKAR_PENUH - k.bakar) / PAKAN[id])); if (n <= 0) return { gagal: 'Reaktornya sudah penuh.' };
  k.hasil[id] -= n; if (!k.hasil[id]) delete k.hasil[id]; k.bakar = Math.min(BAKAR_PENUH, k.bakar + n * PAKAN[id]); return { n };
}
export const batasJalan = (k) => (k.jalan.sabuk ? 0 : SABUK);
// Laju yang benar-benar tercapai malam ini. Bahan bakar kurang: turun ke laju yang masih sanggup.
export function hitungJalan(k) {
  if (!k.ruang.anjungan || k.mendarat || k.jalan.sisa <= batasJalan(k)) return { laju: 0, bakar: 0, jarak: 0 };
  let l = k.jalan.laju; while (l && k.bakar < LAJU[l].bakar) l--; return { laju: l, bakar: LAJU[l].bakar, jarak: Math.min(k.jalan.sisa - batasJalan(k), l ? LAJU[l].jarak + (k.penumpang.bima ? 1 : 0) : 0) };
}
export function aturLaju(k, l) {
  if (!k.ruang.anjungan || k.mendarat || !LAJU[l]) return { gagal: 'Belum bisa.' }; if (l && k.bakar < LAJU[l].bakar) return { gagal: 'Bahan bakarnya kurang.' }; k.jalan.laju = l; return { misi: l ? catat(k, 'mesin') : null };
}
export const pesanAda = (k) => (k.ruang.anjungan ? KISAH.filter((q) => (q.sisa < 0 ? k.mendarat : k.jalan.sisa <= q.sisa)).length : 0);
export function dengar(k) { if (k.jalan.dengar >= pesanAda(k)) return { gagal: 'Tidak ada pesan baru.' }; const i = k.jalan.dengar++; return { i, misi: catat(k, 'radio') }; }
export const diSabuk = (k) => k.ruang.anjungan && !k.jalan.sabuk && k.jalan.sisa <= SABUK;
// hasil: { selamat, logam } dari terbang sendiri, atau null kalau memilih memutar
export function lewatiSabuk(k, hasil) {
  if (!diSabuk(k)) return { gagal: 'Belum sampai.' }; if (hasil && !hasil.selamat) { k.udara = Math.max(0, k.udara - 5); return { mundur: true }; }
  k.jalan.sabuk = true; if (hasil) k.logam += hasil.logam; else k.jalan.sisa += MEMUTAR; return { logam: hasil?.logam || 0, misi: catat(k, 'sabuk') };
}
export function syaratDarat(k) { return [['Logam untuk kaki pendarat', k.logam, DARAT.logam], ['Benih untuk memulai', jumlah(k.benih), DARAT.benih], ['Teman yang sudah bangun', jumlahOrang(k), DARAT.orang]]; }
export function daratkan(k, nama) {
  if (!k.ruang.anjungan || k.mendarat || !k.jalan.sabuk || k.jalan.sisa > 0) return { gagal: 'Belum sampai.' }; if (syaratDarat(k).some(([, ada, perlu]) => ada < perlu)) return { gagal: 'Persiapannya belum lengkap.' };
  k.logam -= DARAT.logam; k.jalan.laju = 0; k.mendarat = k.hari; k.planet = String(nama || '').trim().slice(0, 12) || 'Tunas'; k.udara = UDARA_PENUH; k.hijau = 10; bukaKebunLuar(k); return { misi: catat(k, 'mendarat') };
}
export function bukaKebunLuar(k) { while (k.petak.length < PETAK_SEMUA) k.petak.push({ ...petakKosong(), isi: acak(k) < 0.3 ? 'puing' : null }); }
export function tebar(k, id, n = 1) {
  if (!k.mendarat || !(k.benih[id] > 0)) return { gagal: 'Tidak punya benih.' }; n = Math.min(n, k.benih[id], HIJAU_PENUH - k.hijau); if (n <= 0) return { gagal: 'Sudah hijau sejauh mata memandang.' };
  k.benih[id] -= n; if (!k.benih[id]) { delete k.benih[id]; if (k.benihPilih === id) k.benihPilih = Object.keys(k.benih)[0] || 'bayam'; } k.hijau += n; return { n, penuh: k.hijau >= HIJAU_PENUH };
}
// ---- di luar kapal ----
export const hujan = (k, hari = k.hari) => !!k.mendarat && hari > k.mendarat && (Math.imul(hari, 2654435761) >>> 0) / 4294967296 < PELUANG_HUJAN[musimKe(hari)]; // hari yang sama selalu bercuaca sama
export const bijihAda = (k, i) => !k.luar.bijih[i] || k.hari - k.luar.bijih[i] >= TUMBUH_BIJIH;
export function pukulBijih(k, i) {
  if (!k.mendarat || !BIJIH[i] || !bijihAda(k, i)) return { gagal: 'Batunya sudah habis.' }; if (k.alat !== 'palu') return { gagal: 'Batu ini perlu Palu.' }; if (k.tenaga < TENAGA_BIJIH) return { gagal: 'Tenagamu habis. Makan sesuatu atau tidur.' };
  k.tenaga -= TENAGA_BIJIH; k.luar.bijih[i] = k.hari; const n = 2 + Math.floor(acak(k) * 3); k.logam += n; return { n };
}
export function isiSumber(k) { const n = kapasitas(k) - k.air; k.air += n; return n; }
// Sekali sehari. Obrolan ke berapa dipakai untuk memilih kata, dan setelah kenal Perintis membawakan sesuatu.
export function sapaPerintis(k) {
  if (!k.mendarat) return { gagal: 'Belum mendarat.' }; if (k.luar.sapa === k.hari) return { baru: false }; k.luar.sapa = k.hari; const ke = k.luar.kenal++, r = { baru: true, ke };
  if (ke > 0) { if (ke % 4 === 0) { const j = k.gen.kenal[Math.floor(acak(k) * k.gen.kenal.length)]; tambahBenih(k, j, 1); r.benih = j; } else { r.logam = 2; k.logam += 2; } } r.misi = catat(k, 'sapa'); return r;
}
export function bukaWahana(k) { if (k.luar.wahana) return { gagal: 'Sudah kosong.' }; k.luar.wahana = true; k.logam += WAHANA_LOGAM; return { logam: WAHANA_LOGAM }; }
export const keluar = (k) => catat(k, 'luar');
export const jerukSiap = (k) => { const j = k.luar.jeruk; return j ? k.hari >= j.siap : false; };
export function tanamJeruk(k) { if (!k.mendarat || k.luar.jeruk) return { gagal: 'Sudah ditanam.' }; k.luar.jeruk = { hari: k.hari, siap: k.hari + JERUK.tumbuh }; return { misi: catat(k, 'jeruk') }; }
export function petikJeruk(k) { if (!jerukSiap(k)) return { gagal: `Buahnya belum matang. ${k.luar.jeruk.siap - k.hari} hari lagi.` }; k.luar.jeruk.siap = k.hari + JERUK.jeda; k.hasil.jeruk = (k.hasil.jeruk || 0) + JERUK.buah; return { n: JERUK.buah }; }
export function duduk(k) { if (!k.ruang.teras || k.luar.duduk === k.hari) return { gagal: 'Kamu sudah duduk hari ini.' }; if (k.menit + 30 >= PINGSAN) return { gagal: 'Sudah terlalu larut' }; k.luar.duduk = k.hari; const n = Math.min(DUDUK_TENAGA, TENAGA_PENUH - k.tenaga); k.tenaga += n; maju(k, 30); return { n }; }
export const bisaTebar = (k, x, z) => !!k.mendarat && k.hijau < HIJAU_PENUH && !k.luar.tanam.some(([a, b]) => Math.hypot(a - x, b - z) < JARAK_TEBAR);
export function tebarDi(k, id, x, z) {
  if (!bisaTebar(k, x, z)) return { gagal: k.hijau >= HIJAU_PENUH ? 'Sudah hijau sejauh mata memandang.' : 'Terlalu dekat dengan yang sudah tumbuh.' }; if (k.tenaga < 1) return { gagal: 'Tenagamu habis. Makan sesuatu atau tidur.' };
  const r = tebar(k, id, 1); if (r.gagal) return r; k.tenaga--; k.luar.tanam.push([Math.round(x * 10) / 10, Math.round(z * 10) / 10, k.hari]); return r;
}
function malamJalan(k, r) {
  if (!k.ruang.anjungan || k.mendarat) return; const ada = pesanAda(k), j = hitungJalan(k), tertahan = k.jalan.sisa <= batasJalan(k); k.bakar -= j.bakar; k.jalan.sisa -= j.jarak;
  r.jalan = { jarak: j.jarak, bakar: j.bakar, sisa: k.jalan.sisa, kurang: !tertahan && j.laju < k.jalan.laju, sampai: j.jarak > 0 && k.jalan.sisa <= batasJalan(k) ? (k.jalan.sabuk ? 'planet' : 'sabuk') : null }; r.pesan = pesanAda(k) > Math.max(ada, k.jalan.dengar); // sesudah memutar, pesan lama tidak dianggap baru
}
// ---- Udara ----
// Hitungan malam ini. Layar mesin udara dan tidur() memakai angka yang sama.
export function hitungUdara(k) {
  const tanaman = k.petak.filter((p) => p.tanam && !p.layu).length, m = k.ruang.oksigen ? k.saring / 100 : 0, dariTanaman = tanaman * UDARA_TANAMAN * (1 + m), mesin = UDARA_MESIN * m, orang = 1 + jumlahOrang(k), ternak = k.hewan.reduce((a, h) => a + HEWAN[h.jenis].napas, 0), napas = NAPAS * orang + ternak, luar = k.mendarat ? UDARA_LUAR : 0;
  return { tanaman, dariTanaman, mesin, orang, ternak, napas, luar, besok: Math.min(UDARA_PENUH, Math.max(0, k.udara + dariTanaman + mesin + luar - napas)), air: Math.round(AIR_MESIN * m) };
}
export const tingkatUdara = (u) => (u < SESAK ? 2 : u < TIPIS ? 1 : 0);
export function halanganRawat(k, cara) {
  const c = RAWAT[cara]; if (k.saring >= 100) return 'Masih bersih'; if (k.tandon < (c.air || 0)) return `Butuh ${c.air} air`; if (k.logam < (c.logam || 0)) return `Butuh ${c.logam} logam`; return null;
}
export function rawat(k, cara) {
  if (!k.ruang.oksigen || !Object.hasOwn(RAWAT, cara)) return { gagal: 'Belum bisa.' }; const h = halanganRawat(k, cara), c = RAWAT[cara]; if (h) return { gagal: h + '.' };
  k.tandon -= c.air || 0; k.logam -= c.logam || 0; k.saring = Math.min(100, k.saring + c.tambah); return { misi: catat(k, 'saring') };
}
export const kenyangBesok = (k) => Math.max(0, k.kenyang - (1440 + PAGI - k.menit) * LAPAR_HARIAN / 1440);
const lapar = (k, menit) => { k.kenyang = Math.max(0, k.kenyang - menit * LAPAR_HARIAN / 1440); };
// true kalau sudah terlalu larut dan pemain ambruk
export function maju(k, menit) { lapar(k, Math.min(menit, PINGSAN - k.menit)); k.menit = Math.min(PINGSAN, k.menit + menit); return k.menit >= PINGSAN; }

// Pergantian hari. Mengembalikan ringkasan untuk layar pagi.
export function tidur(k) {
  const r = { hariLama: k.hari, setoran: [], kredit: 0, tumbuh: 0, siap: 0, kering: 0, mati: 0, layu: 0, pingsan: k.menit >= PINGSAN };
  const larut = k.menit > TENGAH_MALAM;
  if (k.robot) { r.robot = 0; for (const luar of [false, true]) for (let i; (i = kerjaRobot(k, luar)) >= 0 && tugasRobot(k, i).aksi === 'siram';) { robotKerjakan(k, i); r.robot++; } k.robot.baterai = ROBOT[k.robot.tingkat].baterai; } // sisa baterainya dipakai menyiram sebelum mengisi daya
  for (const [id, n] of Object.entries(k.setoran)) { const nilai = BARANG[id].jual * n; r.setoran.push({ id, n, nilai }); r.kredit += nilai; }
  k.kredit += r.kredit; k.pangan += r.kredit; k.setoran = {};
  lapar(k, 1440 + PAGI - k.menit); // tidur cepat tidak menghemat makanan
  // Penumpang makan dari Bank Pangan. Kalau tidak cukup, hari itu mereka tidak sanggup membantu.
  const orang = Object.keys(k.penumpang), jatah = MAKAN_ORANG * orang.length; r.jatah = Math.min(jatah, k.pangan); r.orangLapar = k.pangan < jatah; k.pangan -= r.jatah; if (r.orangLapar) for (const id of orang) tambahHati(k, id, HATI.lapar);
  const bantu = (id) => k.penumpang[id] && !r.orangLapar;
  const u = hitungUdara(k); r.udara = { dari: k.udara, jadi: u.besok, air: 0 }; k.udara = u.besok; if (k.ruang.oksigen) k.saring = Math.max(0, k.saring - (bantu('bima') ? ORANG.bima.kotor[akrab(k, 'bima')] : SARING_KOTOR));
  k.hari++; k.menit = PAGI; k.alga = Math.min(ALGA_PENUH, k.alga + 1);
  for (const p of k.petak) {
    if (p.tanam && !p.layu) {
      if (p.siap) { /* menunggu dipanen */ }
      else if (p.basah) { p.haus = 0; p.umur++; r.tumbuh++; if (p.umur >= TANAMAN[p.tanam].hari) p.siap = true; }
      else if (++p.haus >= 2) { p.layu = true; r.mati++; } else r.kering++;
      if (!p.layu && !cocok(p.tanam, k.hari)) { p.layu = true; p.siap = false; r.layu++; }
      if (p.siap) r.siap++;
    } else if (p.olah && !p.tanam) { if (!p.basah && acak(k) < 0.12) p.olah = false; }
    else if (!p.isi && !p.tanam && acak(k) < 0.012) p.isi = 'semak';
    p.basah = false;
  }
  if (hujan(k)) { r.hujan = true; for (const p of k.petak.slice(PETAK_DALAM)) if (p.olah || p.tanam) p.basah = true; }
  malamTernak(k, r); malamKolam(k, r); malamJalan(k, r);
  // Perut kosong membuat tidur tidak memulihkan tenaga. Tidak pernah mematikan, supaya selalu bisa bangkit.
  r.larut = larut; r.lapar = k.kenyang <= 0 ? 2 : k.kenyang < LAPAR ? 1 : 0;
  k.tenaga = Math.round(TENAGA_PENUH * Math.max(0.35, (r.pingsan ? 0.5 : larut ? 0.75 : 1) * [1, 0.75, 0.5][r.lapar] * [1, 0.85, 0.65][tingkatUdara(k.udara)]));
  { const daur = Math.min(TANDON_PENUH, k.tandon + DAUR_AIR); k.tandon = Math.min(TANDON_PENUH, daur + u.air); r.udara.air = k.tandon - daur; } k.tempat = null;
  if (bantu('laras')) { r.sarapan = Math.min(KENYANG_PENUH - k.kenyang, ORANG.laras.sarapan[akrab(k, 'laras')]); k.kenyang += r.sarapan; }
  if (bantu('sari')) { r.disiram = 0; for (const p of k.petak) if (r.disiram < ORANG.sari.siram[akrab(k, 'sari')] && k.tandon > 0 && p.tanam && !p.layu && !p.siap) { p.basah = true; k.tandon--; r.disiram++; } }
  if (k.sintesa) r.sintesa = hasilSintesa(k); if (k.drone) r.drone = dronePulang(k, bantu('bima') ? ORANG.bima.logam[akrab(k, 'bima')] : 0);
  // Jangan sampai buntu: benih, hasil, dan tanaman habis semua
  if (!jumlah(k.benih) && !Object.keys(k.hasil).some((id) => TANAMAN[id]) && !k.petak.some((p) => p.tanam && !p.layu)) { k.benih = { bayam: 2 }; k.benihPilih = 'bayam'; r.darurat = true; }
  r.tenaga = k.tenaga; r.musimBaru = tanggal(k.hari) === 1 ? musimKe(k.hari) : null;
  r.misi = catat(k, 'tidur');
  r.target = !k.tamat1 && k.pangan >= TARGET_PANGAN; if (r.target) k.tamat1 = true;
  return r;
}
