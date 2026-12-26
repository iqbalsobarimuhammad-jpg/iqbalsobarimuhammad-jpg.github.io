// Otak permainan: pesanan, masak, toko, dan hitungan uang. Tidak menyentuh layar, jadi bisa dites lewat node.
import { acak, int, ambil, kocok } from './acak.js';

// harga: [kelas 1-3, kelas 4]. modal hanya dipakai kelas 4, waktu menghitung untung. meja: 0 depan, 1 meja kedua (dibeli di toko).
export const MENU = {
  teh: { nama: 'es teh', harga: [3000, 3500], modal: 1500, meja: 0 },
  pisang: { nama: 'pisang goreng', harga: [2000, 2500], modal: 1000, meja: 0 },
  telur: { nama: 'nasi telur', harga: [5000, 7500], modal: 4000, meja: 0 },
  tempe: { nama: 'nasi tempe', harga: [5000, 6500], modal: 3500, meja: 0 },
  mi: { nama: 'mi rebus', harga: [7000, 8500], modal: 4500, meja: 1, beli: true },
  campur: { nama: 'es campur', harga: [6000, 9500], modal: 5000, meja: 1, beli: true },
  sate: { nama: 'sate ayam', harga: [10000, 12500], modal: 7500, meja: 1, beli: true },
};
export const TOKO = [
  { id: 'mi', jenis: 'menu', nama: 'Mi rebus', ket: 'Menu baru untuk pembeli', harga: 50000 },
  { id: 'campur', jenis: 'menu', nama: 'Es campur', ket: 'Menu baru untuk pembeli', harga: 80000 },
  { id: 'sate', jenis: 'menu', nama: 'Sate ayam', ket: 'Menu baru untuk pembeli', harga: 120000 },
  { id: 'teko', jenis: 'alat', nama: 'Teko besar', ket: 'Menuang teh lebih cepat', harga: 40000 },
  { id: 'kompor', jenis: 'alat', nama: 'Kompor besar', ket: 'Semua masakan lebih cepat matang', harga: 70000 },
  { id: 'wajan', jenis: 'alat', nama: 'Wajan ajaib', ket: 'Pisang dan sate tidak bisa gosong', harga: 90000 },
  { id: 'lampu', jenis: 'hiasan', nama: 'Lampu hias', harga: 30000 },
  { id: 'umbul', jenis: 'hiasan', nama: 'Bendera warna', harga: 35000 },
  { id: 'kipas', jenis: 'hiasan', nama: 'Kipas angin', harga: 45000 },
  { id: 'sangkar', jenis: 'hiasan', nama: 'Burung kenari', harga: 55000 },
  { id: 'kucing', jenis: 'hiasan', nama: 'Kucing warung', harga: 60000 },
];
export const ORANG = ['dito', 'sari', 'pakrt', 'nenek', 'jaka', 'buguru', 'budi', 'rina'];
export const SEHARI = 5, SEHARI_RAMAI = 8, MUAT = 8, MAKS_UANG = 10;
export const MATANG = 4, GOSONG = 16, CUKUP = 0.8, MI_MATANG = 5, SATE_SISI = 3, SATE_GOSONG = 14; // detik, dan batas isi gelas
export const TIP = 1000, TIP_HIASAN = 500, TIP_CEPAT = 1000, BONUS_UNTUNG = 5000;
export const PECAHAN = { 2: [1000, 2000, 5000, 10000], 3: [1000, 2000, 5000, 10000, 20000], 4: [500, 1000, 2000, 5000, 10000, 20000, 50000] }; // isi laci tiap kelas
export const rp = (n) => (n < 0 ? '-' : '') + 'Rp' + String(Math.abs(n)).replace(/\B(?=(\d{3})+$)/g, '.');
export const jumlah = (l) => l.reduce((a, b) => a + b, 0);
export const harga = (id, kelas) => MENU[id].harga[kelas === 4 ? 1 : 0];
export const totalPesanan = (p, kelas) => jumlah(p.map((b) => b.n * harga(b.id, kelas)));
export const kenalan = (id) => (id === 'telur' || id === 'tempe' ? 'nasi' : id); // cara membuatnya sama, jadi cukup diajari sekali

// ---- pembeli ----
export const menuHari = (hari, punya = []) => Object.keys(MENU).filter((id) => (MENU[id].beli ? punya.includes(id) : hari > 1 || id === 'teh' || id === 'pisang'));
const batas = (kelas, hari) => ({ 1: hari <= 2 ? 10000 : 15000, 2: hari === 1 ? 9000 : 19000, 3: 49000, 4: 99000 }[kelas]);
function buatPesanan(r, kelas, hari, ada) {
  for (let i = 0; ; i++) {
    const p = kocok(r, ada).slice(0, int(r, 1, [0, 2, 3, 3, 4][kelas])).map((id) => ({ id, n: int(r, 1, kelas > 2 ? 4 : 3) })), t = totalPesanan(p, kelas), n = jumlah(p.map((b) => b.n));
    if (t >= (kelas > 2 ? 8000 : 4000) && t <= batas(kelas, hari) && n <= (kelas > 2 ? 6 : 5)) return p;
  }
}
// Isi dompet pembeli kelas 1: pasti bisa pas, ditambah satu atau dua lembar pengecoh.
function dompet(r, total) {
  const l = []; let sisa = total;
  while (sisa) { const u = ambil(r, PECAHAN[2].filter((p) => p <= sisa).slice(-2)); l.push(u); sisa -= u; }
  for (let i = int(r, 1, 2); i--;) l.push(ambil(r, [1000, 2000, 5000]));
  return l.length > 8 ? dompet(r, total) : l.sort((a, b) => b - a);
}
function uangPembeli(r, total, kelas, hari) { // selalu lebih dari total, jadi selalu ada kembalian
  const lembar = [5000, 10000, 20000, 50000, 100000].slice(0, kelas + 1), cukup = lembar.filter((u) => u > total), pilih = [[cukup[0]]];
  if (cukup[1] && total < 10000) pilih.push([cukup[1]]);
  if (hari > 2 && total > 10000) { const a = lembar.filter((u) => u < total).pop(), b = lembar.find((u) => u > total - a); if (a + b - total < Math.min(a, b)) pilih.push([a, b].sort((x, y) => y - x)); }
  return ambil(r, pilih);
}
// kenal: makanan yang sudah pernah dibuat. Yang belum dipesan sendirian lebih dulu, mulai dari pembeli ke-`mulai`.
export function buatHari(kelas, hari, benih, { punya = [], kenal = [], mulai = 0, banyak = SEHARI } = {}) {
  const ada = menuHari(hari, punya), baru = [...new Set(ada.map(kenalan))].filter((k) => !kenal.includes(k)), orang = kocok(acak((benih >>> 0) + hari * 7919), ORANG); let lalu = '';
  return Array.from({ length: banyak }, (_, ke) => {
    const r = acak(((benih >>> 0) ^ Math.imul(hari, 0x9e3779b1)) + ke * 104729 + kelas), k = ke >= mulai ? baru[ke - mulai] : null; let pesanan;
    if (k) pesanan = [{ id: k === 'nasi' ? 'telur' : k, n: k === 'pisang' ? 2 : 1 }]; else do pesanan = buatPesanan(r, kelas, hari, ada); while (JSON.stringify(pesanan) === lalu);
    lalu = JSON.stringify(pesanan); const total = totalPesanan(pesanan, kelas);
    return { orang: orang[ke % orang.length], pesanan, total, uang: kelas === 1 ? dompet(r, total) : uangPembeli(r, total, kelas, hari), baru: !!k };
  });
}

// ---- cara menghitung, dipakai waktu jawaban belum tepat ----
export function caraTotal(pesanan, kelas) { // kelas 1-2: tambah satu per satu
  const l = []; let j = 0; for (const b of pesanan) for (let i = 0; i < b.n; i++) { const h = harga(b.id, kelas); j += h; l.push({ id: b.id, tambah: h, jadi: j }); } return l;
}
export const caraKali = (pesanan, kelas) => pesanan.map((b) => ({ id: b.id, n: b.n, harga: harga(b.id, kelas), jadi: b.n * harga(b.id, kelas) })); // kelas 3-4
export function caraKembalian(total, uang) { // hitung maju lewat angka yang gampang: kelipatan 1.000, 5.000, lalu 10.000
  const l = []; let j = total;
  while (j < uang) { const k = [1000, 5000, 10000].find((x) => j % x), ke = Math.min(uang, k ? Math.ceil(j / k) * k : uang); l.push({ dari: j, tambah: ke - j, jadi: ke }); j = ke; }
  return l;
}

let nomor = 0;
export class Warung {
  // peran (main bareng): 'masak' hanya memasak, 'kasir' hanya menghitung; keduanya mengerjakan pembeli yang sama berbarengan. Kosong berarti satu anak mengerjakan semuanya.
  constructor({ kelas, hari, benih, lanjut, punya = [], kenal = [], ramai = false, peran = '', antre }) {
    Object.assign(this, { kelas, hari, punya, ramai, benih, peran, saji: [], gosong: 0, tambahan: 0, ke: lanjut?.ke || 0, masuk: lanjut?.masuk || 0, tip: lanjut?.tip || 0, tepat: lanjut?.tepat || 0, modal: lanjut?.modal || 0 });
    this.antre = antre || buatHari(kelas, hari, benih, { punya, kenal, mulai: this.ke, banyak: ramai ? SEHARI_RAMAI : SEHARI }); this.bonus = TIP + TIP_HIASAN * TOKO.filter((t) => t.jenis === 'hiasan' && punya.includes(t.id)).length; this.siapkan();
  }
  siapkan() { this.bersih(); this.nampan = []; this.tangan = []; this.salah = 0; this.pernahSalah = false; this.cepat = false; this.arah = null;
    this.tahap = this.ke < this.antre.length ? (this.peran === 'kasir' ? 'total' : 'masak') : this.peran === 'masak' ? 'tunggu' : this.kelas === 4 ? 'untung' : 'tutup'; if (this.pembeli) this.sabar = this.sabarAwal = 18 + jumlah(this.pembeli.pesanan.map((b) => 6 + b.n * 8)); } // detik, mode ramai
  bersih() { this.gelas = this.nasi = this.panci = this.mangkukMi = this.campur = null; this.wajan = [null, null, null]; this.bakaran = [null, null, null]; }
  get pembeli() { return this.antre[this.ke]; }
  get dibayar() { return jumlah(this.pembeli.uang); }
  get kembalian() { return this.dibayar - this.pembeli.total; }
  get harusnya() { return this.kelas === 1 ? this.pembeli.total : this.kembalian; } // jumlah uang yang harus diambil anak
  // Kelas 4: tiap hari kelima membayar sewa yang lebih besar dari untungnya, supaya anak bertemu rugi juga.
  get sewa() { return this.kelas === 4 && this.hari % 5 === 0 ? Math.max(0, this.masuk - this.bahan) + 5000 * int(acak((this.benih >>> 0) + this.hari), 2, 6) : 0; }
  get bahan() { return this.modal + this.gosong; }
  get keluar() { return this.bahan + this.sewa; }
  get untung() { return this.masuk - this.keluar; } // minus berarti rugi
  bisa(id) { return this.tahap === 'masak' && (!MENU[id].beli || this.punya.includes(id)); }
  get penuh() { return this.nampan.length >= MUAT; }

  langkah(dt) {
    if (this.ramai && this.tahap === 'masak' && !this.pembeli.baru) this.sabar = Math.max(0, this.sabar - dt);
    const d = dt * (this.punya.includes('kompor') ? 1.7 : 1), aman = this.punya.includes('wajan');
    for (const p of this.wajan) if (p) p.t = aman ? Math.min(p.t + d, MATANG + 1) : p.t + d;
    for (const s of this.bakaran) if (s) s.t = aman ? Math.min(s.t + d, SATE_SISI + 1) : s.t + d;
    if (this.panci) this.panci.t += d;
  }
  // Semua gerakan mengembalikan nilai benar kalau terjadi.
  ambilGelas() { if (!this.bisa('teh') || this.gelas || this.penuh) return false; this.gelas = { isi: 0 }; return true; }
  tuang(dt) { if (this.tahap !== 'masak' || !this.gelas || this.gelas.isi >= 1) return false; this.gelas.isi = Math.min(1, this.gelas.isi + dt / (this.punya.includes('teko') ? 0.7 : 1.5)); return true; }
  beriEs() { if (!this.gelas || this.gelas.isi < CUKUP) return false; this.gelas = null; return this.jadi('teh', 'gelas'); }
  goreng() { const i = this.wajan.indexOf(null); if (!this.bisa('pisang') || i < 0) return false; this.wajan[i] = { t: 0 }; return true; }
  angkat() { // yang gosong dibuang dulu
    const g = this.wajan.findIndex((p) => p?.t >= GOSONG); if (g >= 0) { this.wajan[g] = null; this.gosong += MENU.pisang.modal; return 'buang'; }
    const m = this.wajan.findIndex((p) => p?.t >= MATANG); if (m < 0 || this.penuh) return false; this.wajan[m] = null; this.jadi('pisang', 'wajan'); return 'angkat';
  }
  ambilNasi() { if (!this.bisa('telur') || this.nasi || this.penuh) return false; this.nasi = { lauk: null }; return true; }
  beriLauk(id) { if (!this.nasi || this.nasi.lauk) return false; this.nasi.lauk = id; return true; }
  bungkus() { if (!this.nasi?.lauk) return false; const id = this.nasi.lauk; this.nasi = null; return this.jadi(id, 'kertas'); }
  rebus() { if (!this.bisa('mi') || this.panci) return false; this.panci = { t: 0 }; return true; }
  angkatMi() { if (!(this.panci?.t >= MI_MATANG) || this.mangkukMi || this.penuh) return false; this.panci = null; this.mangkukMi = {}; return true; }
  beriTelur() { if (!this.mangkukMi) return false; this.mangkukMi = null; return this.jadi('mi', 'mangkukMi'); }
  ambilMangkuk() { if (!this.bisa('campur') || this.campur || this.penuh) return false; this.campur = { buah: false }; return true; }
  beriBuah() { if (!this.campur || this.campur.buah) return false; this.campur.buah = true; return true; }
  beriSirup() { if (!this.campur?.buah) return false; this.campur = null; return this.jadi('campur', 'kerjaCampur'); }
  bakar() { const i = this.bakaran.indexOf(null); if (!this.bisa('sate') || i < 0) return false; this.bakaran[i] = { t: 0, sisi: 0 }; return true; }
  urusSate() { // buang yang gosong, angkat yang matang dua sisi, lalu balik
    const b = this.bakaran, g = b.findIndex((s) => s?.t >= SATE_GOSONG); if (g >= 0) { b[g] = null; this.gosong += MENU.sate.modal; return 'buang'; }
    const m = b.findIndex((s) => s?.sisi && s.t >= SATE_SISI); if (m >= 0 && !this.penuh) { b[m] = null; this.jadi('sate', 'bakar'); return 'angkat'; }
    const q = b.find((s) => s && !s.sisi && s.t >= SATE_SISI); if (!q) return false; q.sisi = 1; q.t = 0; return 'balik';
  }
  jadi(id, dari) { this.nampan.push({ id, dari, u: ++nomor }); return true; }
  buang(u) { const i = this.nampan.findIndex((b) => b.u === u); if (this.tahap !== 'masak' || i < 0) return false; this.nampan.splice(i, 1); return true; }
  // Berapa yang minta disentuh di tiap meja, untuk tanda di tombol pindah meja.
  siap(meja) { return meja ? (this.panci?.t >= MI_MATANG && !this.mangkukMi ? 1 : 0) + this.bakaran.filter((s) => s?.t >= SATE_SISI).length : this.wajan.filter((p) => p?.t >= MATANG).length; }

  selisih() { // yang masih kurang dan yang kelebihan di nampan
    const h = { kurang: [], lebih: [] };
    for (const id of Object.keys(MENU)) { const d = (this.pembeli.pesanan.find((b) => b.id === id)?.n || 0) - this.nampan.filter((b) => b.id === id).length; if (d) h[d > 0 ? 'kurang' : 'lebih'].push({ id, n: Math.abs(d) }); }
    return h;
  }
  sajikan() {
    if (this.tahap !== 'masak') return null; const s = this.selisih(); if (s.kurang.length || s.lebih.length) return s;
    this.cepat = this.ramai && this.sabar > 0; this.tahap = 'total'; this.salah = 0; this.bersih(); if (this.peran === 'masak') { this.saji.push(this.cepat); this.tahap = 'pamit'; } return s;
  }
  jawabTotal(n) {
    if (this.tahap !== 'total') return false; if (n !== this.pembeli.total) { this.salah++; this.pernahSalah = true; return false; }
    this.tahap = this.peran === 'kasir' && this.saji.length <= this.ke ? 'antar' : 'bayar'; this.salah = 0; this.tangan = []; return true;
  }
  // Kasir menerima kabar dari juru masak: daftar pesanan yang sudah disajikan (cepat atau tidak). Benar kalau makanan yang sedang ditunggu baru saja jadi.
  terimaSaji(saji) { if (saji.length >= this.saji.length) this.saji = saji.slice(0, this.antre.length); if (this.tahap !== 'antar' || this.saji.length <= this.ke) return false; this.tahap = 'bayar'; return true; }
  // tangan: pecahan yang sedang dipegang anak. Kelas 1 mengambil dari dompet pembeli (i = lembar ke-i), kelas lain dari laci.
  pegang(nilai, i = -1) {
    if (this.tahap !== 'bayar' || this.tangan.length >= MAKS_UANG) return false;
    if (this.kelas === 1 ? this.pembeli.uang[i] !== nilai || this.tangan.some((t) => t.i === i) : !PECAHAN[this.kelas].includes(nilai)) return false;
    this.tangan.push({ nilai, i }); return true;
  }
  lepas(k) { if (this.tahap !== 'bayar' || !this.tangan[k]) return false; this.tangan.splice(k, 1); return true; }
  get dipegang() { return jumlah(this.tangan.map((t) => t.nilai)); }
  serahkan() {
    if (this.tahap !== 'bayar') return false; if (this.dipegang !== this.harusnya) { this.salah++; this.pernahSalah = true; return false; }
    if (this.peran === 'kasir') this.cepat = this.saji[this.ke]; this.tahap = 'pamit'; this.masuk += this.pembeli.total; this.modal += jumlah(this.pembeli.pesanan.map((b) => b.n * MENU[b.id].modal)); if (!this.pernahSalah) { this.tepat++; this.tip += this.bonus; } if (this.cepat) this.tip += TIP_CEPAT; return true;
  }
  berikutnya() { if (this.tahap !== 'pamit') return; this.ke++; this.siapkan(); }
  // Kelas 4, sesudah pembeli terakhir: untung atau rugi, lalu berapa.
  jawabArah(untung) { if (this.tahap !== 'untung' || this.arah) return false; if (untung !== this.untung > 0) { this.salah++; this.pernahSalah = true; return false; } this.arah = untung ? 'untung' : 'rugi'; this.salah = 0; return true; }
  jawabUntung(n) { if (this.tahap !== 'untung' || !this.arah) return false; if (n !== Math.abs(this.untung)) { this.salah++; this.pernahSalah = true; return false; } this.tahap = 'tutup'; if (!this.pernahSalah) this.tambahan = BONUS_UNTUNG; return true; }
  get catatan() { return { ke: this.ke, masuk: this.masuk, tip: this.tip, tepat: this.tepat, modal: this.bahan }; }
  get tabungan() { return this.masuk + this.tip - (this.kelas === 4 ? this.keluar : 0); } // yang masuk tabungan hari ini
  get setoran() { return this.tahap === 'tutup' ? this.tabungan + this.tambahan : this.masuk + this.tip - (this.kelas === 4 ? this.bahan : 0); } // main bareng: yang sudah boleh ditabung sampai saat ini

  // Langkah berikutnya yang masuk akal: { ke: tempat yang ditunjuk, teks }.
  saran() {
    const { kurang, lebih } = this.selisih(), perlu = (id) => kurang.find((b) => b.id === id)?.n || 0, w = this.wajan.filter(Boolean), b = this.bakaran.filter(Boolean), s = (ke, teks) => ({ ke, teks });
    if (lebih.length) return s('n' + this.nampan.filter((x) => x.id === lebih[0].id).pop().u, `Kelebihan ${MENU[lebih[0].id].nama}. Ketuk untuk mengembalikan`);
    if (w.some((p) => p.t >= GOSONG)) return s('wajan', 'Yah, gosong. Ketuk wajan untuk membuang');
    if (b.some((p) => p.t >= SATE_GOSONG)) return s('bakar', 'Yah, gosong. Ketuk satenya untuk membuang');
    if (w.some((p) => p.t >= MATANG)) return s('wajan', 'Sudah matang! Ketuk wajan');
    if (b.some((p) => p.sisi && p.t >= SATE_SISI)) return s('bakar', 'Satenya matang! Ketuk untuk mengangkat');
    if (b.some((p) => p.t >= SATE_SISI)) return s('bakar', 'Ketuk satenya untuk dibalik');
    if (this.gelas) return this.gelas.isi < CUKUP ? s('teko', 'Tahan teko untuk menuang teh') : s('es', 'Masukkan es batu');
    if (this.nasi) { if (this.nasi.lauk) return s('kertas', 'Ketuk nasinya untuk dibungkus'); const l = perlu('telur') ? 'telur' : 'tempe'; return s(l, `Taruh ${l} di atas nasi`); }
    if (this.mangkukMi) return s('telurMi', 'Taruh telur di atas mi');
    if (this.campur) return this.campur.buah ? s('sirup', 'Tuang sirup merahnya') : s('buah', 'Taruh buahnya');
    if (this.panci?.t >= MI_MATANG) return s('panci', 'Minya matang! Ketuk panci');
    if (perlu('sate') > b.length && b.length < 3) return s('sate', 'Taruh sate di panggangan');
    if (perlu('pisang') > w.length && w.length < 3) return s('pisang', 'Masukkan pisang ke wajan');
    if (perlu('mi') && !this.panci) return s('mi', 'Masukkan mi ke panci');
    if (perlu('teh')) return s('gelas', 'Ambil gelas');
    if (perlu('telur') || perlu('tempe')) return s('bakul', 'Ambil nasi dari bakul');
    if (perlu('campur')) return s('mangkuk', 'Ambil mangkuk es serut');
    if (kurang.length) return s(null, b.length ? 'Tunggu satenya matang' : this.panci ? 'Tunggu minya matang' : 'Tunggu pisangnya matang');
    return s('sajikan', 'Sudah lengkap. Tekan Sajikan!');
  }
}
// Alat ada di meja mana.
export const MEJA_ALAT = Object.fromEntries([...['gelas', 'teko', 'es', 'pisang', 'wajan', 'bakul', 'telur', 'tempe', 'kertas'].map((a) => [a, 0]), ...['mi', 'panci', 'telurMi', 'sate', 'bakar', 'mangkuk', 'buah', 'sirup'].map((a) => [a, 1])]);
