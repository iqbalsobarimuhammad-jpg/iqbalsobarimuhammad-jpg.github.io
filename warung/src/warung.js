// Otak permainan: pesanan, masak, dan hitungan uang. Tidak menyentuh layar, jadi bisa dites lewat node.
import { acak, int, ambil, kocok } from './acak.js';

export const MENU = {
  teh: { nama: 'es teh', harga: 3000 },
  pisang: { nama: 'pisang goreng', harga: 2000 },
  telur: { nama: 'nasi telur', harga: 5000 },
  tempe: { nama: 'nasi tempe', harga: 5000 },
};
export const PECAHAN = [1000, 2000, 5000, 10000]; // isi laci
export const ORANG = ['dito', 'sari', 'pakrt', 'nenek', 'jaka', 'buguru', 'budi', 'rina'];
export const SEHARI = 5, MUAT = 8, MAKS_UANG = 10;
export const MATANG = 4, GOSONG = 16, CUKUP = 0.8; // detik di wajan, dan batas isi gelas
export const TIP = 1000;
export const rp = (n) => 'Rp' + String(n).replace(/\B(?=(\d{3})+$)/g, '.');
export const jumlah = (l) => l.reduce((a, b) => a + b, 0);
export const totalPesanan = (p) => jumlah(p.map((b) => b.n * MENU[b.id].harga));

// ---- pembeli ----
const batas = (kelas, hari) => (kelas === 1 ? (hari <= 2 ? 10000 : 15000) : hari === 1 ? 9000 : 19000);
function buatPesanan(r, kelas, hari, ke) {
  if (hari === 1 && ke === 0) return [{ id: 'teh', n: 1 }]; // perkenalan satu per satu
  if (hari === 1 && ke === 1) return [{ id: 'pisang', n: 2 }];
  if (hari === 2 && ke === 0) return [{ id: 'telur', n: 1 }];
  const ada = hari === 1 ? ['teh', 'pisang'] : Object.keys(MENU);
  for (;;) {
    const p = kocok(r, ada).slice(0, int(r, 1, kelas === 1 ? 2 : 3)).map((id) => ({ id, n: int(r, 1, 3) })), t = totalPesanan(p);
    if (t >= 4000 && t <= batas(kelas, hari) && jumlah(p.map((b) => b.n)) <= 5) return p;
  }
}
// Isi dompet pembeli kelas 1: pasti bisa pas, ditambah satu atau dua lembar pengecoh.
function dompet(r, total) {
  const l = []; let sisa = total;
  while (sisa) { const u = ambil(r, PECAHAN.filter((p) => p <= sisa).slice(-2)); l.push(u); sisa -= u; }
  for (let i = int(r, 1, 2); i--;) l.push(ambil(r, [1000, 2000, 5000]));
  return l.length > 8 ? dompet(r, total) : l.sort((a, b) => b - a);
}
function uangPembeli(r, total, hari) {
  if (total < 5000 && r() < 0.5) return [5000];
  if (total < 10000) return [10000];
  if (hari > 2 && total > 10000 && total < 15000 && r() < 0.4) return [10000, 5000];
  return [20000];
}
export function buatHari(kelas, hari, benih) {
  const r = acak((benih >>> 0) + hari * 7919 + kelas), orang = kocok(r, ORANG); let lalu = '';
  return Array.from({ length: SEHARI }, (_, ke) => {
    let pesanan; do pesanan = buatPesanan(r, kelas, hari, ke); while (JSON.stringify(pesanan) === lalu); lalu = JSON.stringify(pesanan);
    const total = totalPesanan(pesanan);
    return { orang: orang[ke % orang.length], pesanan, total, uang: kelas === 1 ? dompet(r, total) : uangPembeli(r, total, hari) };
  });
}

// ---- cara menghitung, dipakai waktu jawaban belum tepat ----
export function caraTotal(pesanan) { // tambah satu per satu
  const l = []; let j = 0;
  for (const b of pesanan) for (let i = 0; i < b.n; i++) { j += MENU[b.id].harga; l.push({ id: b.id, tambah: MENU[b.id].harga, jadi: j }); }
  return l;
}
export function caraKembalian(total, uang) { // hitung maju lewat angka yang gampang: kelipatan 5.000, lalu 10.000
  const l = []; let j = total;
  while (j < uang) { const ke = Math.min(uang, j % 5000 ? Math.ceil(j / 5000) * 5000 : j % 10000 ? j + 5000 : uang); l.push({ dari: j, tambah: ke - j, jadi: ke }); j = ke; }
  return l;
}

let nomor = 0;
export class Warung {
  constructor({ kelas, hari, benih, lanjut }) {
    this.kelas = kelas; this.hari = hari; this.antre = buatHari(kelas, hari, benih);
    this.ke = lanjut?.ke || 0; this.masuk = lanjut?.masuk || 0; this.tip = lanjut?.tip || 0; this.tepat = lanjut?.tepat || 0;
    this.siapkan();
  }
  siapkan() {
    this.gelas = null; this.nasi = null; this.wajan = [null, null, null]; this.nampan = []; this.tangan = []; this.salah = 0; this.pernahSalah = false;
    this.tahap = this.ke < this.antre.length ? 'masak' : 'tutup';
  }
  get pembeli() { return this.antre[this.ke]; }
  get dibayar() { return jumlah(this.pembeli.uang); }
  get kembalian() { return this.dibayar - this.pembeli.total; }
  get harusnya() { return this.kelas === 1 ? this.pembeli.total : this.kembalian; } // jumlah uang yang harus diambil anak

  langkah(dt) { for (const p of this.wajan) if (p) p.t += dt; }
  // Semua gerakan mengembalikan true kalau terjadi.
  ambilGelas() { if (this.tahap !== 'masak' || this.gelas || this.nampan.length >= MUAT) return false; this.gelas = { isi: 0 }; return true; }
  tuang(dt) { if (this.tahap !== 'masak' || !this.gelas || this.gelas.isi >= 1) return false; this.gelas.isi = Math.min(1, this.gelas.isi + dt / 1.5); return true; }
  beriEs() { if (!this.gelas || this.gelas.isi < CUKUP) return false; this.gelas = null; return this.jadi('teh', 'gelas'); }
  goreng() { const i = this.wajan.indexOf(null); if (this.tahap !== 'masak' || i < 0) return false; this.wajan[i] = { t: 0 }; return true; }
  angkat() { // yang gosong dibuang dulu
    const g = this.wajan.findIndex((p) => p?.t >= GOSONG); if (g >= 0) { this.wajan[g] = null; return 'buang'; }
    const m = this.wajan.findIndex((p) => p?.t >= MATANG); if (m < 0 || this.nampan.length >= MUAT) return false;
    this.wajan[m] = null; this.jadi('pisang', 'wajan' + m); return 'angkat';
  }
  ambilNasi() { if (this.tahap !== 'masak' || this.nasi || this.nampan.length >= MUAT) return false; this.nasi = { lauk: null }; return true; }
  beriLauk(id) { if (!this.nasi || this.nasi.lauk) return false; this.nasi.lauk = id; return true; }
  bungkus() { if (!this.nasi?.lauk) return false; const id = this.nasi.lauk; this.nasi = null; return this.jadi(id, 'kertas'); }
  jadi(id, dari) { this.nampan.push({ id, dari, u: ++nomor }); return true; }
  buang(u) { const i = this.nampan.findIndex((b) => b.u === u); if (this.tahap !== 'masak' || i < 0) return false; this.nampan.splice(i, 1); return true; }

  selisih() { // yang masih kurang dan yang kelebihan di nampan
    const h = { kurang: [], lebih: [] };
    for (const id of Object.keys(MENU)) {
      const d = (this.pembeli.pesanan.find((b) => b.id === id)?.n || 0) - this.nampan.filter((b) => b.id === id).length;
      if (d) h[d > 0 ? 'kurang' : 'lebih'].push({ id, n: Math.abs(d) });
    }
    return h;
  }
  sajikan() {
    if (this.tahap !== 'masak') return null; const s = this.selisih();
    if (s.kurang.length || s.lebih.length) return s;
    this.tahap = 'total'; this.salah = 0; this.gelas = this.nasi = null; this.wajan = [null, null, null]; return s;
  }
  jawabTotal(n) {
    if (this.tahap !== 'total') return false;
    if (n !== this.pembeli.total) { this.salah++; this.pernahSalah = true; return false; }
    this.tahap = 'bayar'; this.salah = 0; this.tangan = []; return true;
  }
  // tangan: pecahan yang sedang dipegang anak. Kelas 1 mengambil dari dompet pembeli (i = lembar ke-i), kelas 2 dari laci.
  pegang(nilai, i = -1) {
    if (this.tahap !== 'bayar' || this.tangan.length >= MAKS_UANG) return false;
    if (this.kelas === 1 && (this.pembeli.uang[i] !== nilai || this.tangan.some((t) => t.i === i))) return false;
    this.tangan.push({ nilai, i }); return true;
  }
  lepas(k) { if (this.tahap !== 'bayar' || !this.tangan[k]) return false; this.tangan.splice(k, 1); return true; }
  get dipegang() { return jumlah(this.tangan.map((t) => t.nilai)); }
  serahkan() {
    if (this.tahap !== 'bayar') return false;
    if (this.dipegang !== this.harusnya) { this.salah++; this.pernahSalah = true; return false; }
    this.tahap = 'pamit'; this.masuk += this.pembeli.total; if (!this.pernahSalah) { this.tepat++; this.tip += TIP; } return true;
  }
  berikutnya() { if (this.tahap !== 'pamit') return; this.ke++; this.siapkan(); }
  get catatan() { return { ke: this.ke, masuk: this.masuk, tip: this.tip, tepat: this.tepat }; }

  // Langkah berikutnya yang masuk akal: { ke: tempat yang ditunjuk, teks }.
  saran() {
    const { kurang, lebih } = this.selisih(), perlu = (id) => kurang.find((b) => b.id === id)?.n || 0, w = this.wajan.filter(Boolean);
    if (lebih.length) return { ke: 'n' + this.nampan.findLast((b) => b.id === lebih[0].id).u, teks: `Kelebihan ${MENU[lebih[0].id].nama}. Ketuk untuk mengembalikan` };
    if (w.some((p) => p.t >= GOSONG)) return { ke: 'wajan', teks: 'Yah, gosong. Ketuk wajan untuk membuang' };
    if (w.some((p) => p.t >= MATANG)) return { ke: 'wajan', teks: 'Sudah matang! Ketuk wajan' };
    if (this.gelas) return this.gelas.isi < CUKUP ? { ke: 'teko', teks: 'Tahan teko untuk menuang teh' } : { ke: 'es', teks: 'Masukkan es batu' };
    if (this.nasi) { if (this.nasi.lauk) return { ke: 'kertas', teks: 'Ketuk nasinya untuk dibungkus' }; const l = perlu('telur') ? 'telur' : 'tempe'; return { ke: l, teks: `Taruh ${l} di atas nasi` }; }
    if (perlu('pisang') > w.length && w.length < 3) return { ke: 'pisang', teks: 'Masukkan pisang ke wajan' };
    if (perlu('teh')) return { ke: 'gelas', teks: 'Ambil gelas' };
    if (perlu('telur') || perlu('tempe')) return { ke: 'bakul', teks: 'Ambil nasi dari bakul' };
    if (perlu('pisang')) return { ke: null, teks: 'Tunggu pisangnya matang' };
    return { ke: 'sajikan', teks: 'Sudah lengkap. Tekan Sajikan!' };
  }
}
