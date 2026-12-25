// Perintis berjalan di luar kapal, dan semua obrolannya. Aturan hariannya ada di permainan.js (sapaPerintis).
const JALUR = [[10.6, 14.2], [10.6, 21], [16.5, 20.6], [25.5, 20.4], [16.5, 20.6], [2, 21.6], [-5.6, 21.4], [2, 21.6], [10.6, 21]];
export const taruhPerintis = () => ({ x: 14.4, z: 14.2, arah: -0.6, laju: 0, ke: 0, diam: 4 });
export function langkahPerintis(o, dt, pemain) {
  if (Math.hypot(pemain.x - o.x, pemain.z - o.z) < 1.7) { o.laju = 0; o.arah = Math.atan2(pemain.x - o.x, pemain.z - o.z); o.diam = 1.2; return; }
  if (o.diam > 0) { o.diam -= dt; o.laju = 0; return; }
  const [x, z] = JALUR[o.ke], dx = x - o.x, dz = z - o.z, j = Math.hypot(dx, dz), v = 0.8 * dt; o.arah = Math.atan2(dx, dz); o.laju = 0.5;
  if (j <= v) { o.x = x; o.z = z; o.ke = (o.ke + 1) % JALUR.length; o.diam = 3; } else { o.x += dx / j * v; o.z += dz / j * v; }
}
// Dibuka berurutan, satu tiap hari. Sesudah habis berputar di KATA_BIASA.
export const KATA_PERINTIS = [
  ['Perintis di sini. Kalian lebih tinggi daripada di gambar.', 'Aku sudah memeriksa seluruh lembah ini tiga puluh empat kali. Tidak ada apa-apa. Lalu kalian datang.', 'Boleh aku ikut melihat kalian menanam? Aku tidak akan mengganggu.'],
  ['Pertanyaan. Tanaman itu bergerak waktu ada angin. Apakah itu normal?', 'Bagus. Aku akan mencatatnya sebagai normal.'],
  ['Mata air di sebelah kebunmu itu temuan terbaikku. Hari ke tujuh ribu dua puluh satu.', 'Aku menunggunya kering. Ternyata tidak pernah.'],
  ['Roda kiriku macet sejak lama. Hari ini temanmu yang memegang kunci pas menatapnya cukup lama.', 'Apakah aku harus khawatir?'],
  ['Dulu setiap malam aku mengirim laporan ke Bumi. Jawabannya berhenti di hari ke sembilan ratus.', 'Aku tetap mengirim. Kupikir mungkin mereka hanya sibuk.'],
  ['Hari ini tidak ada yang perlu kucari. Aku tidak tahu harus melakukan apa.', 'Jadi aku berjalan-jalan saja. Rasanya menyenangkan. Apakah itu normal?'],
];
export const KATA_BIASA = ['Kutemukan dua belas helai daun baru sejak kemarin. Akan kuhitung ulang, karena menyenangkan.', 'Laporan harian. Kehidupan: ditemukan. Lagi.', 'Aku menyisihkan ini untukmu. Dulu kukumpulkan batu untuk penelitian. Sekarang kukumpulkan untukmu.', 'Hujan membuat rodaku berbunyi. Aku tidak keberatan. Tanahnya kelihatan senang.', 'Semut belum ada. Aku tetap memeriksa di bawah setiap batu. Siapa tahu.'];
export const KATA_PENUH = ['Tugasku mencari kehidupan di planet ini. Statusnya sekarang: selesai.', 'Aku boleh berhenti. Tapi kalau tidak keberatan, aku ingin tetap di sini dan melihatnya tumbuh.'];
export const KATA_KELUAR = [['nara', 'Pintunya terbuka. Tekanannya sama. Kamu bisa bernapas, {n}. Langsung, tanpa mesin.'], ['nara', 'Enam puluh satu tahun tidak ada yang menginjak tanah. Jejakmu yang pertama.'], ['nara', 'Ada tanah subur di kiri, dan mata air di sebelahnya. Dan ada yang sudah lama sekali ingin bertemu kamu.']];
export const KATA_WAHANA = ['Ini wahana yang membawa Perintis ke sini. Tangkinya sudah kosong sejak hari pertama.', 'Ada tulisan tangan di dalam pintunya: "Kalau kamu membaca ini, berarti berhasil. Tolong temani dia."', 'Kerangkanya masih bagus. Perintis bilang boleh diambil. Dia tidak berencana pulang.'];
export const KATA_JERUK = ['Satu ranting dari pohon jeruk kapten. Kapten merawatnya tiga puluh lima tahun, sendirian, untuk satu buah.', 'Sekarang akarnya masuk ke tanah sungguhan.', 'Selamat pagi, Kapten Wira. Kita sudah sampai.'];
export const KATA_TERAS = ['Meja, kursi, lampu, dan pemandangan. Bima pasti pura-pura tidak terharu.', 'Kalau sore, semua yang sudah bangun akan berkumpul di sini. Duduklah sekali sehari. Tenagamu pulih sedikit.'];
