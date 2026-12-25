// Aturan main tanpa gambar. Semua fungsi mengubah "k" (keadaan) dan mengembalikan hasil untuk ditampilkan.
import { HARI_MUSIM, LEBAR, DALAM, MUSIM, TANAMAN, ALAT, TENAGA_PENUH, AIR_PENUH, PAGI, TENGAH_MALAM, PINGSAN, TARGET_PANGAN, MISI } from './data.js';

export const VERSI = 1;

// Pengacak yang benihnya ikut disimpan, supaya muat ulang tidak mengubah nasib.
function acak(k) {
  k.acak = (k.acak + 0x6d2b79f5) >>> 0; let t = k.acak;
  t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const petakKosong = () => ({ isi: null, olah: false, basah: false, tanam: null, umur: 0, siap: false, layu: false });

export function baru({ nama = 'Astronot', rupa = 0, benih = Date.now() } = {}) {
  const k = {
    versi: VERSI, nama, rupa, acak: benih >>> 0,
    hari: 1, menit: PAGI, tenaga: TENAGA_PENUH, kredit: 150, pangan: 0, air: AIR_PENUH,
    alat: 'tangan', benihPilih: 'bayam', benih: { bayam: 9 }, hasil: {}, setoran: {},
    petak: Array.from({ length: LEBAR * DALAM }, petakKosong),
    hitung: {}, misi: 0, tamat1: false, tempat: null,
  };
  for (let i = 0; i < k.petak.length; i++) {
    const x = i % LEBAR, y = Math.floor(i / LEBAR), r = acak(k);
    if (x >= 3 && x <= 5 && y >= 4) { if (y === 4) k.petak[i].isi = 'semak'; continue; } // sudut depan lega untuk mulai
    k.petak[i].isi = r < 0.2 ? 'puing' : r < 0.55 ? 'semak' : null;
  }
  return k;
}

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
  if (m) return { ...m, ada: Math.min(m.target, k.hitung[m.hitung] || 0) };
  if (!k.tamat1) return { judul: 'Isi Bank Pangan', ket: 'Kumpulkan cukup pangan untuk membangunkan penumpang pertama.', ada: Math.min(k.pangan, TARGET_PANGAN), target: TARGET_PANGAN };
  return null;
}

// Apa yang akan terjadi kalau tombol aksi ditekan di petak i. Tidak mengubah apa pun.
export function tawaran(k, i) {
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
    return k.air > 0 ? bisa('siram', 'Siram') : tidak('Air habis. Isi di tangki air.');
  }
  if (a === 'benih') {
    if (p.tanam) return tidak('Sudah ada tanamannya.');
    if (!p.olah) return tidak('Cangkul dulu petaknya.');
    if (!(k.benih[k.benihPilih] > 0)) return tidak('Benih habis. Cetak lagi di Mesin Cetak.');
    if (!cocok(k.benihPilih, k.hari)) return tidak(`${TANAMAN[k.benihPilih].nama} tidak tahan di ${MUSIM[musimKe(k.hari)].nama}.`);
    return bisa('tanam', 'Tanam');
  }
  if (a === 'sabit') return tidak('Belum ada yang perlu dibabat.');
  return tidak('Tidak ada puing di sini.');
}

export function kerjakan(k, i) {
  const t = tawaran(k, i); if (!t) return null;
  if (!t.aksi) return { gagal: t.pesan };
  if (k.tenaga < t.tenaga) return { gagal: 'Tenagamu habis. Makan sesuatu atau tidur.', lelah: true };
  const p = k.petak[i]; k.tenaga -= t.tenaga;
  const hasil = { aksi: t.aksi };
  if (t.aksi === 'panen') {
    hasil.dapat = p.tanam; k.hasil[p.tanam] = (k.hasil[p.tanam] || 0) + 1;
    const T = TANAMAN[p.tanam]; p.siap = false;
    if (T.lagi) p.umur = T.hari - T.lagi; else { p.tanam = null; p.umur = 0; }
    hasil.misi = catat(k, 'panen');
  } else if (t.aksi === 'palu' || t.aksi === 'sabit') {
    hasil.dari = p.isi || 'layu'; Object.assign(p, p.layu ? { tanam: null, umur: 0, layu: false } : { isi: null });
    hasil.misi = catat(k, 'bersih');
  } else if (t.aksi === 'cangkul') { p.olah = true; p.basah = false; hasil.misi = catat(k, 'olah'); }
  else if (t.aksi === 'siram') { p.basah = true; k.air--; hasil.misi = catat(k, 'siram'); }
  else if (t.aksi === 'tanam') {
    p.tanam = k.benihPilih; p.umur = 0;
    if (--k.benih[k.benihPilih] <= 0) { // pindah ke benih lain yang masih ada dan cocok
      delete k.benih[k.benihPilih];
      const lain = Object.keys(k.benih).find((b) => cocok(b, k.hari)); if (lain) k.benihPilih = lain;
    }
    hasil.misi = catat(k, 'tanam');
  }
  return hasil;
}

export function isiAir(k) { if (k.air >= AIR_PENUH) return false; k.air = AIR_PENUH; return true; }
export function beli(k, id, n = 1) {
  const harga = TANAMAN[id].benih * n;
  if (k.kredit < harga) return { gagal: 'Kreditmu belum cukup.' };
  k.kredit -= harga; k.benih[id] = (k.benih[id] || 0) + n;
  if (!(k.benih[k.benihPilih] > 0)) k.benihPilih = id;
  return { misi: catat(k, 'beli', n) };
}
export function setor(k, id, n = 1) {
  n = Math.min(n, k.hasil[id] || 0); if (n <= 0) return { gagal: 'Tidak ada yang bisa disetor.' };
  k.hasil[id] -= n; if (!k.hasil[id]) delete k.hasil[id];
  k.setoran[id] = (k.setoran[id] || 0) + n;
  return { n, misi: catat(k, 'kirim', n) };
}
export function makan(k, id) {
  if (!(k.hasil[id] > 0)) return { gagal: 'Tidak punya.' };
  if (k.tenaga >= TENAGA_PENUH) return { gagal: 'Tenagamu masih penuh.' };
  if (!--k.hasil[id]) delete k.hasil[id];
  k.tenaga = Math.min(TENAGA_PENUH, k.tenaga + TANAMAN[id].tenaga);
  return { tenaga: TANAMAN[id].tenaga };
}
// true kalau sudah terlalu larut dan pemain ambruk
export function maju(k, menit) { k.menit = Math.min(PINGSAN, k.menit + menit); return k.menit >= PINGSAN; }

// Pergantian hari. Mengembalikan ringkasan untuk layar pagi.
export function tidur(k) {
  const r = { hariLama: k.hari, setoran: [], kredit: 0, tumbuh: 0, siap: 0, kering: 0, layu: 0, pingsan: k.menit >= PINGSAN };
  const larut = k.menit > TENGAH_MALAM;
  for (const [id, n] of Object.entries(k.setoran)) { const nilai = TANAMAN[id].jual * n; r.setoran.push({ id, n, nilai }); r.kredit += nilai; }
  k.kredit += r.kredit; k.pangan += r.kredit; k.setoran = {};
  k.hari++; k.menit = PAGI;
  for (const p of k.petak) {
    if (p.tanam && !p.layu) {
      if (p.siap) { /* menunggu dipanen */ }
      else if (p.basah) { p.umur++; r.tumbuh++; if (p.umur >= TANAMAN[p.tanam].hari) p.siap = true; }
      else r.kering++;
      if (!cocok(p.tanam, k.hari)) { p.layu = true; p.siap = false; r.layu++; }
      if (p.siap) r.siap++;
    } else if (p.olah && !p.tanam) { if (!p.basah && acak(k) < 0.12) p.olah = false; }
    else if (!p.isi && !p.tanam && acak(k) < 0.012) p.isi = 'semak';
    p.basah = false;
  }
  k.tenaga = r.pingsan ? TENAGA_PENUH * 0.5 : larut ? TENAGA_PENUH * 0.75 : TENAGA_PENUH;
  k.air = AIR_PENUH; k.tempat = null;
  r.tenaga = k.tenaga; r.musimBaru = tanggal(k.hari) === 1 ? musimKe(k.hari) : null;
  r.misi = catat(k, 'tidur');
  r.target = !k.tamat1 && k.pangan >= TARGET_PANGAN; if (r.target) k.tamat1 = true;
  return r;
}
