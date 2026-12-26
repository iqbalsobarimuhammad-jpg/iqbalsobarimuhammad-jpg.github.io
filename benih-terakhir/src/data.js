// Isi dunia: musim, tanaman, alat, misi. Kunci (id) tersimpan di HP pemain: boleh menambah, jangan mengganti nama kunci lama.

export const HARI_MUSIM = 30;
export const LEBAR = 10, DALAM = 7; // petak kebun

// Pesawat melewati empat wilayah antariksa. Tiap wilayah = satu musim.
export const MUSIM = [
  { id: 'bintang', nama: 'Dekat Bintang', ket: 'Hangat dan terang. Semua tanaman suka.' },
  { id: 'es', nama: 'Sabuk Es', ket: 'Dingin. Pilih tanaman yang tahan banting.' },
  { id: 'nebula', nama: 'Kabut Nebula', ket: 'Lembap dan berwarna. Enak buat tanaman buah.' },
  { id: 'gelap', nama: 'Ruang Gelap', ket: 'Jauh dari bintang mana pun. Hemat tenaga.' },
];

// hari: jumlah hari disiram sampai panen. lagi: berbuah lagi setelah sekian hari (0 = sekali panen). buah: hasil sekali panen dari satu benih. biji: benih dari satu buah. jual, tenaga, dan kenyang dihitung per buah.
export const TANAMAN = {
  bayam: { nama: 'Bayam', hari: 4, lagi: 0, buah: 3, biji: 2, jual: 10, tenaga: 6, kenyang: 12, musim: [0, 1, 2, 3], ket: 'Cepat dan tahan di mana saja.' },
  cabai: { nama: 'Cabai', hari: 6, lagi: 3, buah: 3, biji: 2, jual: 6, tenaga: 2, kenyang: 5, musim: [0, 2], ket: 'Berbuah terus tiap 3 hari.' },
  tomat: { nama: 'Tomat', hari: 8, lagi: 3, buah: 3, biji: 2, jual: 11, tenaga: 7, kenyang: 15, musim: [0, 2], ket: 'Lama di awal, lalu berbuah terus.' },
  jagung: { nama: 'Jagung', hari: 10, lagi: 0, buah: 4, biji: 2, jual: 28, tenaga: 10, kenyang: 22, musim: [0, 1, 3], ket: 'Tahan dingin dan gelap.' },
  semangka: { nama: 'Semangka', hari: 13, lagi: 0, buah: 3, biji: 2, jual: 65, tenaga: 20, kenyang: 35, musim: [0, 2], ket: 'Paling berharga, paling butuh sabar.' },
};
export const BENIH_AWAL = { bayam: 6, cabai: 2 };

// Sintesa: sel dua benih dilebur semalaman (di dunia nyata mirip fusi protoplas). daya: kredit untuk listriknya.
export const RAMUAN = [
  { a: 'bayam', b: 'cabai', jadi: 'tomat', daya: 20, petunjuk: 'Masih sekerabat dengan cabai. Kurang sel daun yang tumbuh cepat.' },
  { a: 'bayam', b: 'tomat', jadi: 'jagung', daya: 40, petunjuk: 'Butuh daun yang tahan dingin dan batang yang kuat menopang buah merah.' },
  { a: 'jagung', b: 'tomat', jadi: 'semangka', daya: 80, petunjuk: 'Butuh gula dari biji kuning dan daging buah yang berair.' },
];
export const DAYA_COBA = 20;

export const ALAT = {
  tangan: { nama: 'Tangan kosong', tenaga: 0 },
  cangkul: { nama: 'Cangkul', tenaga: 3 },
  penyiram: { nama: 'Penyiram', tenaga: 2 },
  benih: { nama: 'Benih', tenaga: 1 },
  sabit: { nama: 'Sabit', tenaga: 2 },
  palu: { nama: 'Palu', tenaga: 5 },
};
export const URUT_ALAT = Object.keys(ALAT);

export const TENAGA_PENUH = 100, AIR_PENUH = 24, TANDON_PENUH = 60, DAUR_AIR = 28; // air kapal terbatas, tiap malam didaur ulang sebagian
export const PAGI = 6 * 60, TENGAH_MALAM = 24 * 60, PINGSAN = 26 * 60;
export const TARGET_PANGAN = 1500;

// Misi pembuka sekaligus tutorial. hitung = penghitung di keadaan.hitung
// Makan: kenyang turun LAPAR_HARIAN tiap 24 jam. Bioreaktor memberi 1 porsi alga tiap pagi, belum cukup untuk sehari penuh, sisanya dari kebun.
export const KENYANG_PENUH = 100, LAPAR_HARIAN = 60, LAPAR = 20, ALGA_KENYANG = 40, ALGA_PENUH = 4; // stok awal cukup sampai panen pertama

// Ruangan yang bisa diperbaiki. Logam didapat dari puing yang dihancurkan palu.
export const LOGAM_PUING = 2;
export const RUANGAN = { dapur: { nama: 'Dapur', logam: 10, kredit: 120 }, bengkel: { nama: 'Bengkel', logam: 10, kredit: 250 }, oksigen: { nama: 'Ruang oksigen', logam: 14, kredit: 250, syarat: 'bengkel' }, beku: { nama: 'Ruang tidur beku', logam: 20, kredit: 350, syarat: 'oksigen' }, kandang: { nama: 'Kandang', logam: 14, kredit: 300, syarat: 'bengkel' }, kolam: { nama: 'Kolam ikan', logam: 14, kredit: 300, syarat: 'bengkel' }, anjungan: { nama: 'Anjungan', logam: 30, kredit: 600, syarat: 'beku' }, teras: { nama: 'Teras', logam: 40, kredit: 500, syarat: 'oksigen' } }; // syarat: tanpa drone, logam dari puing tidak cukup untuk ketiganya

// Udara kapal, 0 sampai 100. Tiap malam berkurang NAPAS dan bertambah dari tanaman yang hidup. Mesin udara melipatgandakan
// hasil tanaman dan menyuling air dari sisa napas, sebanyak kebersihan saringannya.
export const UDARA_PENUH = 100, NAPAS = 8, UDARA_TANAMAN = 0.5, UDARA_MESIN = 3, AIR_MESIN = 16, TIPIS = 40, SESAK = 15;
export const SARING_AWAL = 40, SARING_KOTOR = 8;
export const RAWAT = { cuci: { nama: 'Cuci saringan', air: 10, tambah: 40 }, ganti: { nama: 'Ganti saringan', logam: 4, tambah: 100 } };

// Bengkel. Indeks = tingkat alat. Tenaga sekali pakai tetap sama walau petaknya lebih banyak.
export const ALAT_TEMPA = ['penyiram', 'cangkul', 'sabit'], TINGKAT_MAKS = 3, LAMA_TEMPA = 60;
export const TEMPA = { 2: { logam: 6, kredit: 120 }, 3: { logam: 14, kredit: 350 } };
export const PETAK_TINGKAT = [0, 1, 3, 9], AIR_TINGKAT = [0, 24, 36, 60];
// Drone pemulung pergi hari ini, pulang besok pagi. Puing di kebun terbatas, jadi ini sumber logam yang tidak habis.
export const RUTE = {
  dekat: { nama: 'Sabuk puing', kredit: 15, logam: [3, 4], hilang: 0 },
  jauh: { nama: 'Bangkai stasiun', kredit: 40, logam: [8, 12], hilang: 0.25 },
};

// Masakan: jauh lebih mengenyangkan daripada bahannya dimakan mentah. alga: porsi dari bioreaktor.
export const AIR_MASAK = 2, LAMA_MASAK = 20;
export const MASAKAN = {
  sup_bayam: { nama: 'Sup Bayam', bahan: { bayam: 2 }, kenyang: 42, tenaga: 20 },
  tumis_pedas: { nama: 'Tumis Bayam Pedas', bahan: { bayam: 2, cabai: 1 }, kenyang: 50, tenaga: 35 },
  mi_alga: { nama: 'Mi Alga Pedas', bahan: { cabai: 1 }, alga: 1, kenyang: 62, tenaga: 20 },
  sup_tomat: { nama: 'Sup Tomat', bahan: { tomat: 2, bayam: 1 }, kenyang: 68, tenaga: 40 },
  jagung_bakar: { nama: 'Jagung Bakar', bahan: { jagung: 1, cabai: 1 }, kenyang: 50, tenaga: 45 },
  sayur_kebun: { nama: 'Sayur Kebun', bahan: { bayam: 1, tomat: 1, jagung: 1 }, kenyang: 85, tenaga: 60 },
  telur_dadar: { nama: 'Telur Dadar Pedas', bahan: { telur: 2, cabai: 1 }, kenyang: 62, tenaga: 40 },
  sup_krim: { nama: 'Sup Krim Jagung', bahan: { susu: 1, jagung: 1 }, kenyang: 85, tenaga: 55 },
  nila_bakar: { nama: 'Nila Bakar', bahan: { nila: 1, cabai: 1 }, kenyang: 48, tenaga: 35 },
  pecel_lele: { nama: 'Pecel Lele', bahan: { lele: 1, tomat: 1, cabai: 1 }, kenyang: 72, tenaga: 50 },
  gurame_asam: { nama: 'Gurame Asam Manis', bahan: { gurame: 1, tomat: 1, cabai: 1 }, kenyang: 90, tenaga: 75 },
  es_semangka: { nama: 'Es Semangka', bahan: { semangka: 1 }, kenyang: 60, tenaga: 60 },
};

// Penumpang. Yang bangun makan dari Bank Pangan dan ikut bernapas, lalu membantu sesuai keakraban (indeks 0 sampai 2).
export const ORANG = {
  sari: { nama: 'Sari', kerja: 'Ahli tanaman', x: 20, suka: ['tomat', 'semangka', 'sup_tomat', 'sayur_kebun', 'es_semangka', 'susu', 'sup_krim'], siram: [6, 10, 16] },
  bima: { nama: 'Bima', kerja: 'Teknisi mesin', x: 22, suka: ['cabai', 'jagung', 'tumis_pedas', 'jagung_bakar', 'mi_alga', 'lele', 'pecel_lele', 'telur_dadar'], kotor: [5, 3, 0], logam: [2, 3, 5] },
  laras: { nama: 'Laras', kerja: 'Dokter kapal', x: 24, suka: ['bayam', 'semangka', 'sup_bayam', 'sayur_kebun', 'es_semangka', 'telur', 'nila_bakar', 'gurame_asam'], sarapan: [20, 30, 40] },
};
export const PANGAN_BANGUN = [TARGET_PANGAN, 2000, 3000], UDARA_BANGUN = 50, MAKAN_ORANG = 30;
export const HATI = { penuh: 100, teman: 30, akrab: 70, bicara: 3, suka: 8, biasa: 4, lapar: -4 };

// Ternak dan ikan. PAKAN: nilai pakan tiap hasil kebun. Dimakan tiap malam: ternak dulu, lalu ikan.
export const HEWANI = {
  telur: { nama: 'Telur', jual: 20, tenaga: 8, kenyang: 18 }, susu: { nama: 'Susu', jual: 45, tenaga: 15, kenyang: 28 },
  nila: { nama: 'Nila', jual: 22, tenaga: 8, kenyang: 20, muncul: 3 }, lele: { nama: 'Lele', jual: 28, tenaga: 10, kenyang: 24, muncul: 3 }, gurame: { nama: 'Gurame', jual: 55, tenaga: 16, kenyang: 32, muncul: 1 },
  jeruk: { nama: 'Jeruk', jual: 60, tenaga: 15, kenyang: 20 }, // dari pohon kapten, bukan tanaman ladang
};
export const BARANG = { ...TANAMAN, ...HEWANI }; // semua yang bisa ada di k.hasil
export const PAKAN = { bayam: 1, cabai: 1, tomat: 2, jagung: 4, semangka: 8 }, PAKAN_PENUH = 40;
export const HEWAN = {
  ayam: { nama: 'Ayam', kredit: 120, eram: 2, dewasa: 2, maks: 4, makan: 1, napas: 0.5, hasil: 'telur', julukan: ['Pipit', 'Jambul', 'Kuning', 'Boncel'] },
  kambing: { nama: 'Kambing', kredit: 350, eram: 4, dewasa: 4, maks: 2, makan: 2, napas: 2, hasil: 'susu', julukan: ['Embun', 'Kapas'] },
};
export const SAYANG = 60, ELUS = 5; // hati ternak di atas SAYANG: hasilnya dua
export const IKAN = { nila: { kredit: 40, isi: 4 }, lele: { kredit: 90, isi: 3 }, gurame: { kredit: 220, isi: 2 } }, IKAN_PENUH = 15, IKAN_AWAL = 5, TENAGA_PANCING = 3, LAMA_PANCING = 10;

// Perjalanan ke planet. Jarak dalam juta km, bahan bakar memakai nilai PAKAN, dibakar tiap malam.
export const JARAK = 120, SABUK = 60, MEMUTAR = 20, BAKAR_PENUH = 80;
export const LAJU = [{ nama: 'Mati', bakar: 0, jarak: 0 }, { nama: 'Pelan', bakar: 4, jarak: 3 }, { nama: 'Sedang', bakar: 10, jarak: 5 }, { nama: 'Cepat', bakar: 20, jarak: 8 }];
export const DARAT = { logam: 30, benih: 20, orang: 1 }, UDARA_LUAR = 40, HIJAU_PENUH = 300; // hijau: benih yang ditebar di planet
export const MUSIM_PLANET = [{ nama: 'Musim Hangat', ket: 'Hangat dan terang. Semua tanaman suka.' }, { nama: 'Musim Dingin', ket: 'Dingin. Pilih tanaman yang tahan banting.' }, { nama: 'Musim Hujan', ket: 'Lembap. Enak buat tanaman buah.' }, { nama: 'Musim Kabut', ket: 'Matahari jarang kelihatan. Hemat tenaga.' }];

// Di luar kapal, setelah mendarat. Kebun luar 3 baris, disambung di belakang petak kebun dalam.
export const BARIS_LUAR = 3, BIJIH = [[13, 25], [17.5, 27.6], [24, 26], [29.5, 27.4], [33.4, 22.6], [4, 27], [-2.6, 25.4], [33.6, 12.6]], TUMBUH_BIJIH = 6, TENAGA_BIJIH = 5;
export const JERUK = { tumbuh: 6, jeda: 3, buah: 2 }, WAHANA_LOGAM = 20, DUDUK_TENAGA = 20, JARAK_TEBAR = 0.8, PELUANG_HUJAN = [0.12, 0.06, 0.5, 0.18];

export const MISI = [
  { hitung: 'makan', target: 1, judul: 'Sarapan dulu', ket: 'Ambil alga di tabung hijau sebelah kasur.' },
  { hitung: 'bersih', target: 3, judul: 'Bersihkan 3 petak', ket: 'Semak pakai Sabit, puing pakai Palu.' },
  { hitung: 'olah', target: 6, judul: 'Cangkul 6 petak', ket: 'Berdiri di kebun, pilih Cangkul, tekan tombol besar.' },
  { hitung: 'tanam', target: 6, judul: 'Tanam 6 benih', ket: 'Pilih Benih, lalu tekan di tanah yang sudah dicangkul.' },
  { hitung: 'siram', target: 6, judul: 'Siram 6 petak', ket: 'Air habis? Isi lagi di tangki air.' },
  { hitung: 'tidur', target: 1, judul: 'Tidur di kamar', ket: 'Kamarmu di sebelah kiri kebun. Tidur menyimpan permainan.' },
  { hitung: 'panen', target: 3, judul: 'Panen 3 tanaman', ket: 'Siram tiap hari. Dua hari kering, tanaman mati.' },
  { hitung: 'ambil', target: 1, judul: 'Ambil benih dari hasil panen', ket: 'Bawa hasil panen ke Lab Benih dekat jendela.' },
  { hitung: 'kirim', target: 3, judul: 'Setor 3 hasil ke Bank Pangan', ket: 'Kreditnya masuk besok pagi.' },
  { hitung: 'sintesa', target: 1, judul: 'Gabungkan dua benih', ket: 'Lebur dua benih berbeda di Lab Benih. Hasilnya besok pagi.' },
  { hitung: 'perbaiki', target: 1, judul: 'Perbaiki dapur', ket: 'Palu puing untuk dapat logam, lalu periksa pintu kanan.' },
  { hitung: 'masak', target: 1, judul: 'Masak sesuatu', ket: 'Kompornya di dapur, sebelah kanan kebun.' },
  { hitung: 'bengkel', target: 1, judul: 'Perbaiki bengkel', ket: 'Pintunya di kiri depan kebun. Butuh logam dan kredit.' },
  { hitung: 'drone', target: 1, judul: 'Kirim drone pemulung', ket: 'Drone di bengkel mencari logam di luar kapal.' },
  { hitung: 'tempa', target: 1, judul: 'Tingkatkan satu alat', ket: 'Bawa logam ke meja tempa di bengkel.' },
  { hitung: 'oksigen', target: 1, judul: 'Perbaiki ruang oksigen', ket: 'Pintunya di kanan depan kebun. Logamnya dari drone.' },
  { hitung: 'saring', target: 1, judul: 'Rawat saringan udara', ket: 'Cuci atau ganti saringan di mesin udara.' },
  { hitung: 'beku', target: 1, judul: 'Perbaiki ruang tidur beku', ket: 'Pintunya di ujung dapur. Penumpang lain ada di baliknya.' },
  // nanti: baru ditampilkan setelah ada penumpang yang bangun
  { hitung: 'kandang', target: 1, judul: 'Perbaiki kandang', ket: 'Pintunya di kiri depan kebun, dekat tepi kapal.', nanti: true },
  { hitung: 'tetas', target: 1, judul: 'Tetaskan seekor ternak', ket: 'Pilih embrio di inkubator, dan isi tempat pakan.', nanti: true },
  { hitung: 'kolam', target: 1, judul: 'Perbaiki kolam ikan', ket: 'Pintunya di kanan depan kebun, dekat tepi kapal.', nanti: true },
  { hitung: 'pancing', target: 1, judul: 'Tangkap seekor ikan', ket: 'Tekan Tarik tepat saat pelampungnya tenggelam.', nanti: true },
  { hitung: 'anjungan', target: 1, judul: 'Perbaiki anjungan', ket: 'Pintunya di ujung ruang tidur beku. Butuh 30 logam dan 600 kredit.', nanti: true },
  { hitung: 'radio', target: 1, judul: 'Dengarkan radio', ket: 'Radionya di sudut kiri anjungan.', nanti: true },
  { hitung: 'mesin', target: 1, judul: 'Nyalakan mesin utama', ket: 'Isi reaktor dengan hasil kebun, lalu pilih kecepatan di kemudi.', nanti: true },
  { hitung: 'sabuk', target: 1, judul: 'Lewati sabuk asteroid', ket: 'Pegang kemudi di anjungan.', nanti: true },
  { hitung: 'mendarat', target: 1, judul: 'Daratkan kapal', ket: 'Siapkan pendaratan di kemudi anjungan.', nanti: true },
  { hitung: 'luar', target: 1, judul: 'Keluar dari kapal', ket: 'Pintunya di ruang oksigen, sebelah kanan kebun.', nanti: true },
  { hitung: 'sapa', target: 1, judul: 'Temui Perintis', ket: 'Robot kecil itu ada di dekat tanjakan kapal.', nanti: true },
  { hitung: 'tanamluar', target: 6, judul: 'Tanam di tanah asli', ket: 'Kebunnya di sebelah kiri tanjakan. Cangkul dulu, lalu tanam.', nanti: true },
  { hitung: 'jeruk', target: 1, judul: 'Tanam jeruk kapten', ket: 'Ada gundukan kecil di ujung kanan, di belakang teras.', nanti: true },
  { hitung: 'teras', target: 1, judul: 'Bangun teras', ket: 'Butuh 40 logam dan 500 kredit. Batu bijih di luar berisi logam.', nanti: true },
];

// Robot teman: ditemukan rusak di bengkel. baterai: jumlah petak yang dikerjakan sehari. Harga tingkat 1 adalah harga memperbaikinya.
export const ROBOT = [null,
  { logam: 10, kredit: 180, baterai: 6, kerja: ['siram'], ket: 'Menyiram tanaman yang kering' },
  { logam: 14, kredit: 450, baterai: 12, kerja: ['siram', 'panen'], ket: 'Menyiram dan memanen' },
  { logam: 26, kredit: 1000, baterai: 20, kerja: ['siram', 'panen', 'bersih', 'cangkul'], ket: 'Menyiram, memanen, membersihkan petak, dan mencangkul' },
];
