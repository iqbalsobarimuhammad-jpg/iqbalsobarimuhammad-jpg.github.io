// Robot teman: gerak dan semua kata-katanya. Aturan hariannya (baterai, pekerjaan, tingkat) ada di permainan.js.
import { KEBUN, pusatPetak } from './ruang.js';
export const DOK = { x: -16.75, z: 5.25 }; // tempat ia ditemukan di bengkel
const CEPAT = 4.8, DEKAT = 1.25, JEJAK = 0.4, PANJANG = 500;
// Di dalam satu kawasan yang sama robot boleh terbang lurus. Di luar itu ia menyusuri jejak pemain supaya tidak menembus dinding.
export const kawasan = (x, z) => (x > KEBUN.x0 && x < KEBUN.x1 && z > KEBUN.z0 && z < KEBUN.z1 ? 'dalam' : z > 13.8 ? 'luar' : null);
export function taruhRobot(orang, lega = () => true) { // di belakang pemain, atau di sampingnya kalau di belakang ada dinding
  const [x, z] = [Math.PI, 1.9, -1.9, 0].map((s) => [orang.x + Math.sin(orang.arah + s) * 0.9, orang.z + Math.cos(orang.arah + s) * 0.9]).find(([a, b]) => lega(a, b)) || [orang.x, orang.z]; return { x, z, arah: orang.arah, laju: 0, jejak: [], ke: null, sibuk: 0 };
}
// cariKerja(kawasan, x, z) mengembalikan nomor petak atau -1. kerja(i) dipanggil saat robot sudah di atas petaknya.
export function langkahRobot(o, dt, orang, cariKerja, kerja) {
  const akhir = o.jejak.at(-1); if (!akhir || Math.hypot(orang.x - akhir[0], orang.z - akhir[1]) > JEJAK) o.jejak.push([orang.x, orang.z]); if (o.jejak.length > PANJANG) { Object.assign(o, taruhRobot(orang)); return; }
  o.laju = 0; if (o.sibuk > 0) { o.sibuk -= dt; return; }
  const sini = kawasan(o.x, o.z); if (o.ke === null && sini && (o.jeda = (o.jeda || 0) - dt) <= 0) { const i = cariKerja(sini, o.x, o.z); o.jeda = 0.4; if (i >= 0) o.ke = i; }
  if (o.ke !== null) { const q = pusatPetak(o.ke); if (maju(o, q.x, q.z, 0.05, dt)) { const i = o.ke; o.ke = null; if (kerja(i)) { o.sibuk = 0.75; o.jeda = 0; } } return; }
  const j = Math.hypot(orang.x - o.x, orang.z - o.z); if (j < 1.7 || (sini && sini === kawasan(orang.x, orang.z))) { o.jejak.length = 0; o.jejak.push([orang.x, orang.z]); if (j > DEKAT) maju(o, orang.x, orang.z, DEKAT, dt); else o.arah = Math.atan2(orang.x - o.x, orang.z - o.z); return; }
  if (sini) { const n = o.jejak.findLastIndex(([x, z]) => kawasan(x, z) === sini); if (n > 0) o.jejak.splice(0, n); }
  let sisa = dt; for (let i = 0; i < 4 && sisa > 0 && o.jejak.length > 1; i++) { const [x, z] = o.jejak[0], d = Math.hypot(x - o.x, z - o.z), t = Math.min(sisa, d / CEPAT); if (maju(o, x, z, 0.02, t + 1e-6)) o.jejak.shift(); sisa -= t; }
}
function maju(o, x, z, henti, dt) { const dx = x - o.x, dz = z - o.z, j = Math.hypot(dx, dz); if (j <= henti) return true; const v = Math.min(CEPAT * dt, j - henti * 0.9); o.x += dx / j * v; o.z += dz / j * v; o.arah = Math.atan2(dx, dz); o.laju = 1; return j - v <= henti; }

export const KATA_TEMU = ['Ada robot kecil di balik kain ini. Embun, tulisannya. Aku tidak punya catatan apa pun tentangnya.', 'Aneh. Aku mencatat semua yang ada di kapal ini. Seseorang sengaja menyembunyikannya dariku.', 'Badannya penyok karena hantaman, tapi intinya masih hangat. Bisa diperbaiki, kalau kamu mau.'];
export const KATA_BANGUN = [['robot', 'Bip.'], ['robot', '...Air?'], ['nara', 'Dia bangun. Dan hal pertama yang ditanyakannya air. Kurasa dia robot penyiram.'], ['robot', 'Kamu bukan yang dulu. Kamu lebih kecil. Aku ikut kamu.'], ['nara', 'Dia akan mengikutimu dan menyiram kebun yang kering selama baterainya cukup. Malam hari dia mengisi daya sendiri.']];
// Dibuka berurutan, satu tiap hari. butuh: syarat sebelum cerita itu bisa keluar.
export const KATA_ROBOT = [
  { isi: [['robot', 'Aku ingat satu tugas. Siram pohonnya. Tiap hari. Jangan lupa.'], ['robot', 'Pohonnya di mana? Di sini banyak tanaman, tapi tidak ada pohon.'], ['nara', 'Tidak ada pohon di kapal ini, {n}. Setidaknya, tidak di catatanku.']] },
  { isi: [['robot', 'Aku lewat pipa. Pipanya sempit. Karena itu aku dibuat kecil.'], ['robot', 'Kata pembuatku, Nara tidak boleh tahu. Nara nanti khawatir.'], ['nara', 'Aku mendengar itu.']] },
  { isi: [['robot', 'Dulu ada yang bernyanyi waktu aku menyiram. Suaranya jelek. Aku suka.'], ['robot', 'Lalu suatu hari tidak bernyanyi lagi. Aku tetap menyiram.']] },
  { butuh: 'anjungan', isi: [['robot', 'Itu! Itu pohonnya! Kursi merah, pohon jeruk. Aku pulang.'], ['nara', 'Jadi kamu yang menyiramnya. Aku pernah bertanya-tanya selama ini siapa.'], ['robot', 'Tiap hari. Sampai batu itu datang. Pohonnya masih hidup? Berarti tugasku berhasil.']] },
  { butuh: 'kapten', isi: [['nara', 'Aku menemukan catatan pembuatnya. Tahun ketiga. Kapten Wira merakitmu dari sisa pompa dan mainan rusak.'], ['robot', 'Kapten bilang, kalau aku sudah tidak ada, kamu yang jaga. Aku kira maksudnya sebentar.'], ['nara', 'Dua puluh enam tahun. Sendirian, tanpa pernah bolos sehari pun.'], ['robot', 'Tidak sendirian. Ada pohonnya.']] },
  { butuh: 'mendarat', isi: [['robot', 'Langitnya tidak ada tutupnya. Airnya jatuh sendiri dari atas.'], ['robot', 'Kalau air jatuh sendiri, aku masih dibutuhkan?'], ['nara', 'Hujan tidak turun setiap hari. Dan hujan tidak pernah menemani siapa pun berjalan pulang.'], ['robot', 'Bip. Aku ikut.']] },
  { butuh: 'jeruk', isi: [['robot', 'Rantingnya ditanam di tanah. Tanah sungguhan. Kapten pasti bernyanyi.'], ['robot', 'Aku sudah hafal lagunya. Suaraku juga jelek.'], ['nara', 'Nyanyikan saja. Aku sudah menunggu enam puluh satu tahun untuk mendengarnya lagi.']] },
];
export const KATA_BIASA = ['Bayam yang di ujung itu tumbuh sedikit. Aku lihat.', 'Aku menghitung daunnya. Lalu lupa. Lalu menghitung lagi. Menyenangkan.', 'Kamu capek? Aku bisa siram, kamu bisa duduk.', 'Bip. Itu artinya selamat pagi. Atau selamat malam. Tergantung.', 'Tunas di kepalaku asli. Dia ikut aku sejak dulu.', 'Kalau kamu lari, aku juga lari. Aku tidak punya kaki, tapi aku tetap lari.'];
export const KATA_LAGI = ['Hari ini kita sudah bicara. Tapi boleh lagi.', 'Aku di sini. Tepat di belakangmu.'];
