// Penumpang yang sudah bangun: jadwal harian, jalan antar ruangan, dan semua obrolannya. Aturan hati dan bantuan ada di permainan.js.
// ---- jalan ----
const TITIK = { // simpul di lorong dan pintu
  kebunKiri: [-6.9, -4.1], kebunKanan: [6.9, -4.1], depanKiri: [-6.5, 4.3], depanKanan: [6.5, 4.3], tepiKiri: [-6.5, 5.9], tepiKanan: [6.5, 5.9],
  dapur: [9.8, -4.1], beku: [18.8, -4.1], bengkel: [-9.8, 4.3], oksigen: [9.8, 4.3],
  palka: [13.1, 6.1], bawah: [13.1, 12.2], serambi: [18.8, 16.2], // tanjakan ke luar kapal
};
const SAMBUNG = [['kebunKiri', 'kebunKanan'], ['kebunKiri', 'depanKiri'], ['kebunKanan', 'depanKanan'], ['depanKiri', 'tepiKiri'], ['depanKanan', 'tepiKanan'], ['tepiKiri', 'tepiKanan'], ['kebunKanan', 'dapur'], ['dapur', 'beku'], ['depanKiri', 'bengkel'], ['depanKanan', 'oksigen'], ['oksigen', 'palka'], ['palka', 'bawah'], ['bawah', 'serambi']];
// [x, z, arah hadap, simpul yang bisa dituju langsung]
const U = Math.PI;
const TEMPAT = {
  lab: [1.7, -4.4, U, 'kebunKiri', 'kebunKanan'], bank: [3.9, -4.5, U, 'kebunKiri', 'kebunKanan'], tepi: [0.4, 5.9, U, 'tepiKiri', 'tepiKanan'], pakis: [10.9, 6.2, -2.2, 'oksigen'], mesin: [14.2, 4.2, U, 'oksigen'], tempa: [-11.9, 4.2, U, 'bengkel'], landasan: [-14.6, 5, -2.5, 'bengkel'],
  meja1: [11.4, -2.8, 0.8, 'dapur'], meja2: [13.1, -2.7, 0, 'dapur'], meja3: [14.9, -2.8, -0.8, 'dapur'], kompor: [13.7, -4.75, U, 'dapur'], periksa: [21, -3.1, U, 'beku'],
  ladang_luar: [9.1, 17, -U / 2, 'bawah'], dekat_teras: [18.3, 16.8, 2.4, 'bawah'], dekat_jeruk: [27.6, 17.4, 2.4, 'serambi'], teras1: [20.3, 14.6, 1.9, 'serambi'], teras2: [21.5, 15.1, U, 'serambi'], teras3: [22.8, 14.9, -1.9, 'serambi'],
  tidur_sari: [20, -3.9, 0, 'beku'], tidur_bima: [22, -3.9, 0, 'beku'], tidur_laras: [24, -3.9, 0, 'beku'],
};
export const JADWAL = { // [menit mulai, tempat]
  sari: [[0, 'tidur_sari'], [380, 'lab'], [560, 'tepi'], [750, 'meja1'], [840, 'pakis'], [990, 'tepi'], [1110, 'meja1'], [1230, 'tidur_sari']],
  bima: [[0, 'tidur_bima'], [390, 'mesin'], [530, 'tempa'], [755, 'meja3'], [845, 'landasan'], [1000, 'tempa'], [1115, 'meja3'], [1260, 'tidur_bima']],
  laras: [[0, 'tidur_laras'], [370, 'kompor'], [500, 'periksa'], [720, 'kompor'], [800, 'bank'], [930, 'periksa'], [1080, 'meja2'], [1220, 'tidur_laras']],
};
// Setelah mendarat, sebagian jadwal pindah ke luar kapal. Hari hujan semuanya di dalam.
const DI_LUAR = { sari: { 990: 'ladang_luar' }, bima: { 845: 'dekat_teras' }, laras: { 930: 'dekat_jeruk' } }, KUMPUL = { sari: 'teras1', bima: 'teras2', laras: 'teras3' };
let luar = false, teras = false; export const aturJadwal = (l, t) => { luar = l; teras = l && t; };
export const jadwal = (id) => (!luar ? JADWAL[id] : JADWAL[id].map(([m, t], i, a) => [m, DI_LUAR[id][m] || (teras && i === a.length - 2 ? KUMPUL[id] : t)]));
const letak = (n) => TITIK[n] || TEMPAT[n];
const tetangga = (n) => (TEMPAT[n] ? TEMPAT[n].slice(3) : SAMBUNG.flatMap(([a, b]) => (a === n ? [b] : b === n ? [a] : [])));
export function rute(dari, ke) { // jalan terpendek menurut jumlah simpul, tanpa titik awalnya
  if (dari === ke) return []; const asal = { [dari]: null }, antre = [dari], tuju = tetangga(ke);
  while (antre.length) { const n = antre.shift(); if (tuju.includes(n)) { const r = [ke]; for (let x = n; x !== dari; x = asal[x]) r.unshift(x); return r; } for (const m of tetangga(n)) if (!(m in asal)) { asal[m] = n; antre.push(m); } }
  return [ke];
}
export const titik = (n) => ({ x: letak(n)[0], z: letak(n)[1] });
export const tempatKini = (id, menit) => jadwal(id).findLast(([m]) => m <= menit)[1];
export function taruh(id, menit) { const n = tempatKini(id, menit), [x, z, arah] = TEMPAT[n]; return { id, x, z, arah, laju: 0, di: n, jalur: [], sabar: 0 }; }
// Satu langkah. hadap: pemain sedang mengajak bicara, jadi berhenti dan menoleh.
export function langkah(w, menit, dt, pemain, hadap = false) {
  const ke = tempatKini(w.id, menit), menuju = (a) => Math.atan2(a.x - w.x, a.z - w.z);
  if (hadap) { w.laju = 0; w.arah = menuju(pemain); return; }
  if ((w.jalur.at(-1) || w.di) !== ke) { const mulai = w.jalur[0] || w.di; w.jalur = [...(w.jalur.length ? [mulai] : []), ...rute(mulai, ke)]; }
  if (!w.jalur.length) { w.laju = 0; w.arah = TEMPAT[w.di][2]; return; }
  const t = titik(w.jalur[0]), dx = t.x - w.x, dz = t.z - w.z, j = Math.hypot(dx, dz); w.arah = menuju(t);
  const px = pemain.x - w.x, pz = pemain.z - w.z, dekat = Math.hypot(px, pz) < 0.75 && px * dx + pz * dz > 0; // beri jalan sebentar, tapi tidak pernah macet
  if (dekat && w.sabar < 1.5) { w.sabar += dt; w.laju = 0; return; } if (!dekat) w.sabar = 0;
  const v = 1.7 * dt; w.laju = 0.6; if (j <= v) { w.x = t.x; w.z = t.z; w.di = w.jalur.shift(); } else { w.x += dx / j * v; w.z += dz / j * v; }
}

// ---- cerita ---- {n} = nama pemain
export const KATA = {
  sari: {
    planet: ['Tanahnya hangat, {n}. Aku lupa tanah bisa hangat.', 'Di sini tanamannya tumbuh lurus. Mereka tahu mana yang atas.', 'Tadi pagi ada embun di daun. Embun sungguhan. Aku sampai memanggil semua orang.', 'Kalau ibuku melihat ini, Ibu pasti langsung mencari cangkul.'],
    kapsul: 'Peneliti tanaman. Yang menyortir sekantong benih terakhir sebelum kapal berangkat.',
    bangun: [['nara', 'Suhu tubuh naik. Jantungnya berdetak. Pelan, tapi berdetak.'], ['sari', '...Dingin. Kita sudah sampai?'], ['nara', 'Belum, Sari. Ada kecelakaan. {n} yang menjaga kapal ini sendirian.'], ['sari', 'Sendirian? Lalu benihnya? Benihnya masih ada?'], ['sari', 'Aku mencium bau tanah. Itu... itu bayam. Kamu menumbuhkan bayam di sini.'], ['sari', 'Terima kasih, {n}. Mulai besok, biar aku bantu menyiram.']],
    baru: ['Aku yang membungkus benih itu satu per satu. Tujuh ratus jenis masuk ke kapal. Yang tersisa dua.', 'Kalau daunnya menguning dari bawah, itu kurang air. Kalau dari atas, itu kurang cahaya.', 'Tanaman di sini tumbuh miring sedikit. Mereka bingung mana yang disebut atas.', 'Jangan cabut akar bayam terlalu cepat. Eh, maaf. Kamu pasti sudah lebih tahu.'],
    teman: ['Tadi pagi aku menyiram sambil bersenandung. Kata Nara, nadaku meleset semua.', 'Ladang terakhir yang kulihat di Bumi warnanya abu-abu. Punyamu hijau. Aku masih suka berhenti cuma untuk melihatnya.', 'Aku mulai mencatat tinggi tiap tanaman. Kebiasaan lama susah hilang.', 'Kalau nanti kita sampai, tanaman apa yang pertama mau kamu tanam di tanah sungguhan?'],
    akrab: ['Dulu aku pikir tugasku menyelamatkan benih. Ternyata benihnya yang menyelamatkan kita.', 'Aku menamai satu tanaman tomat dengan namamu. Jangan marah, yang itu paling bandel.', 'Kalau kamu lelah, duduk saja di pinggir kebun. Biar aku yang jaga.', 'Bau tanah basah sehabis disiram. Itu rumah, {n}. Sesederhana itu.'],
    cerita: [['Boleh aku cerita? Ibuku petani. Saat hujan berhenti, Ibu tetap mencangkul tiap pagi.', 'Aku tanya untuk apa. Katanya, supaya tanahnya tidak lupa.', 'Kemarin aku melihatmu mencangkul petak yang kosong. Aku jadi ingat Ibu.'], ['Ada yang belum kuceritakan. Kantong benih itu seharusnya tidak lolos pemeriksaan. Terlalu berat, kata mereka.', 'Jadi kutinggalkan koperku. Semua fotoku, surat Ibu. Kutukar dengan dua kilo benih.', 'Bertahun-tahun aku tidak yakin itu pilihan yang benar.', 'Sekarang aku yakin. Terima kasih, {n}.']],
    suka: 'Untukku? Ini kesukaanku! Kamu ingat.', biasa: 'Wah, terima kasih. Segar sekali.', lapar: 'Bank Pangannya kosong ya? Tidak apa-apa. Aku bisa tahan. Tapi tanganku gemetar kalau menyiram.', lagi: 'Sampai nanti, {n}. Aku lanjut mengecek daun dulu.',
  },
  bima: {
    planet: ['Langitnya tidak ada bautnya sama sekali. Siapa yang menahannya?', 'Perintis itu rodanya bunyi klik tiga kali. Besok kubongkar. Dengan izin, tentunya.', 'Aku tidur dengan jendela terbuka semalam. Jendela! Terbuka!', 'Tanah di sini rata. Cocok untuk teras. Aku cuma bilang.'],
    kapsul: 'Teknisi mesin. Ikut merakit kapal ini, lalu jadi orang terakhir yang naik.',
    bangun: [['nara', 'Kapsul terbuka. Tekanan darah stabil.'], ['bima', 'Suara kipas itu. Baling-balingnya tidak seimbang.'], ['nara', 'Selamat pagi juga, Bima.'], ['bima', 'Siapa yang memasangnya? Kamu? Tanpa buku petunjuk?'], ['bima', '...Lumayan. Aku pernah lihat yang lebih parah dari orang yang digaji.'], ['bima', 'Namaku Bima. Istirahatkan tanganmu, {n}. Mulai sekarang mesinnya urusanku.']],
    baru: ['Kapal ini punya tiga ratus ribu baut. Aku kenal beberapa di antaranya.', 'Kalau ada bunyi klik dua kali di dinding, biasa. Kalau tiga kali, panggil aku.', 'Drone itu kuberi nama Udin. Jangan bilang Nara.', 'Kopi sudah punah, ya? Jangan dijawab. Biarkan aku berharap.'],
    teman: ['Aku menemukan obeng lamaku di balik panel. Masih ada inisialku. Rasanya seperti ketemu teman.', 'Kamu tahu suara yang paling kutakuti di kapal? Sunyi.', 'Udin pulang dengan baling-baling penyok. Dia tidak mau cerita habis dari mana.', 'Tadi aku membetulkan engsel pintumu. Tidak rusak. Aku cuma tidak tahan bunyinya.'],
    akrab: ['Kalau kita sampai nanti, bangunan pertama yang kubuat adalah teras. Harus ada tempat untuk duduk.', 'Aku jarang bilang begini. Kapal ini lebih terawat sekarang daripada waktu baru.', 'Kursi di dapur sudah kukencangkan. Yang kiri punyamu, jadi yang itu dua kali.', 'Tidurlah, {n}. Malam ini aku yang mendengarkan mesinnya.'],
    cerita: [['Batu yang menghantam kita itu. Aku sudah menghitungnya berkali-kali.', 'Pelat lambung di sisi kiri kupasang tergesa. Hari terakhir, semua orang berteriak supaya cepat.', 'Kalau kupasang lebih rapat, mungkin kamu tidak perlu bangun sendirian.', 'Aku cuma mau kamu tahu itu dariku. Bukan dari catatan Nara.'], ['Adikku seharusnya ikut. Namanya ada di daftar, kapsul nomor empat belas.', 'Di gerbang dia memberikan tempatnya ke seorang anak yang tidak dia kenal.', 'Anak itu masih tidur di dek bawah. Setiap malam aku mengecek kapsulnya.', 'Suatu hari kita bangunkan dia ya, {n}. Aku mau cerita tentang adikku.']],
    suka: 'Nah. Ini baru namanya bahan bakar.', biasa: 'Oh. Buatku? Makasih, ya.', lapar: 'Mesin tanpa bahan bakar tidak jalan, {n}. Begitu juga aku.', lagi: 'Masih di sini? Ambil kunci pas, sekalian bantu.',
  },
  laras: {
    planet: ['Tekanan darah semua orang turun sejak kita mendarat. Resepku kalah oleh angin.', 'Aku berjalan tanpa alas kaki tadi. Sebagai dokter aku melarangnya. Sebagai orang, coba saja.', 'Malam ini aku membacakan sebelas nama itu di luar. Rasanya mereka mendengar.', 'Paru-parumu bersih, {n}. Hirup sepuasnya.'],
    kapsul: 'Dokter kapal. Yang menidurkan semua penumpang, lalu menidurkan dirinya sendiri paling akhir.',
    bangun: [['nara', 'Pernapasan normal. Refleksnya bagus.'], ['laras', 'Tanggal berapa ini, Nara? Berapa kapsul yang masih hidup?'], ['nara', 'Semua masih hidup, Dokter. {n} yang memastikan itu.'], ['laras', 'Coba lihat matamu. Kurang tidur. Kurang makan. Dan alga terlalu banyak.'], ['laras', 'Kamu merawat semua orang di sini, tapi tidak ada yang merawat kamu.'], ['laras', 'Namaku Laras. Besok pagi sarapanmu sudah siap, {n}. Itu perintah dokter.']],
    baru: ['Minum sebelum haus, makan sebelum gemetar. Di sini tidak ada rumah sakit selain aku.', 'Tidur sebelum tengah malam. Tubuhmu masih memakai jam Bumi.', 'Aku mengecek kapsul dua kali sehari. Mereka tidak tahu, tapi aku selalu menyapa.', 'Alga itu bergizi. Aku tidak bilang enak.'],
    teman: ['Detak jantungmu lebih tenang daripada minggu lalu. Ditemani ternyata ada gunanya.', 'Tadi aku memasak sambil menghafal nama penumpang. Sudah sampai huruf M.', 'Kamu tahu obat yang paling sering kuberikan dulu? Didengarkan.', 'Kalau mimpi buruk, bangunkan aku. Aku juga sering terjaga.'],
    akrab: ['Aku berhenti menghitung hari sampai tujuan. Sekarang aku menghitung panen.', 'Kamu sudah jauh lebih sehat, {n}. Aku catat itu sebagai keberhasilanku.', 'Lucu ya. Kita lari dari dunia yang mati, lalu belajar hidup di dalam kaleng.', 'Duduk dulu. Sepuluh menit. Kebunnya tidak akan lari.'],
    cerita: [['Hari keberangkatan, aku menidurkan mereka satu per satu. Semua bertanya hal yang sama.', '"Nanti pasti bangun, kan, Dok?" Dan aku bilang pasti.', 'Padahal aku tidak tahu. Tidak ada yang tahu.', 'Jadi waktu kamu membuka kapsulku, {n}, kamu menepati janji yang kubuat.'], ['Aku sempat menolak naik. Di klinikku masih ada sebelas orang yang tidak kebagian kursi.', 'Mereka yang mendorongku pergi. Kata mereka, dokter yang mati tidak menolong siapa pun.', 'Aku menyimpan sebelas nama itu di saku. Setiap bibit yang tumbuh, kubacakan satu.', 'Kemarin sampai di nama terakhir. Jadi hari ini aku mulai lagi dari awal.']],
    suka: 'Kamu memasak ini untukku? Biasanya aku yang memaksa orang makan.', biasa: 'Terima kasih. Kamu sendiri sudah makan?', lapar: 'Simpanan pangan kita habis. Aku bisa berbagi porsi, tapi tidak bisa mengarang gizi.', lagi: 'Kembali bekerja, tapi pelan-pelan. Itu resepnya.',
  },
};
