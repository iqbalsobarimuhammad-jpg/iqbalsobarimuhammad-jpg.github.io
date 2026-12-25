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

// hari: jumlah hari disiram sampai panen. lagi: berbuah lagi setelah sekian hari (0 = sekali panen).
export const TANAMAN = {
  bayam: { nama: 'Bayam', hari: 4, lagi: 0, benih: 10, jual: 25, tenaga: 12, musim: [0, 1, 2, 3], ket: 'Cepat dan murah. Cocok buat mulai.' },
  cabai: { nama: 'Cabai', hari: 6, lagi: 3, benih: 35, jual: 15, tenaga: 4, musim: [0, 2], ket: 'Berbuah terus tiap 3 hari.' },
  tomat: { nama: 'Tomat', hari: 8, lagi: 3, benih: 55, jual: 26, tenaga: 14, musim: [0, 2], ket: 'Lama di awal, lalu berbuah terus.' },
  jagung: { nama: 'Jagung', hari: 10, lagi: 0, benih: 45, jual: 100, tenaga: 25, musim: [0, 1, 3], ket: 'Tahan dingin dan gelap.' },
  semangka: { nama: 'Semangka', hari: 13, lagi: 0, benih: 70, jual: 175, tenaga: 40, musim: [0], ket: 'Paling mahal, paling butuh sabar.' },
};

export const ALAT = {
  tangan: { nama: 'Tangan kosong', tenaga: 0 },
  cangkul: { nama: 'Cangkul', tenaga: 3 },
  penyiram: { nama: 'Penyiram', tenaga: 2 },
  benih: { nama: 'Benih', tenaga: 1 },
  sabit: { nama: 'Sabit', tenaga: 2 },
  palu: { nama: 'Palu', tenaga: 5 },
};
export const URUT_ALAT = Object.keys(ALAT);

export const TENAGA_PENUH = 100, AIR_PENUH = 24;
export const PAGI = 6 * 60, TENGAH_MALAM = 24 * 60, PINGSAN = 26 * 60;
export const TARGET_PANGAN = 1500;

// Misi pembuka sekaligus tutorial. hitung = penghitung di keadaan.hitung
export const MISI = [
  { hitung: 'bersih', target: 3, judul: 'Bersihkan 3 petak', ket: 'Semak pakai Sabit, puing pakai Palu.' },
  { hitung: 'olah', target: 6, judul: 'Cangkul 6 petak', ket: 'Berdiri di kebun, pilih Cangkul, tekan tombol besar.' },
  { hitung: 'tanam', target: 6, judul: 'Tanam 6 benih', ket: 'Pilih Benih, lalu tekan di tanah yang sudah dicangkul.' },
  { hitung: 'siram', target: 6, judul: 'Siram 6 petak', ket: 'Air habis? Isi lagi di tangki air.' },
  { hitung: 'tidur', target: 1, judul: 'Tidur di kamar', ket: 'Kamarmu di sebelah kiri kebun. Tidur menyimpan permainan.' },
  { hitung: 'panen', target: 3, judul: 'Panen 3 hasil kebun', ket: 'Siram tiap hari. Bayam siap dalam 4 hari.' },
  { hitung: 'kirim', target: 3, judul: 'Setor 3 hasil ke Bank Pangan', ket: 'Kreditnya masuk besok pagi.' },
  { hitung: 'beli', target: 1, judul: 'Cetak benih baru', ket: 'Mesin Cetak ada di dekat jendela.' },
];
