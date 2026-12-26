// Aturan rumah: apa saja yang bisa dibeli dan ditingkatkan dari tabungan. Tidak menyentuh layar.
// butuh: tingkat rumah paling rendah supaya ada tempatnya. tingkat: urutan pembelian; sebelum yang pertama, isinya `awal`.
export const RUMAH = [
  { id: 'rumah', nama: 'Rumah', awal: 'Rumah papan', tingkat: [['Rumah bata', 100000, 'Dinding rapi dan lantai keramik'], ['Rumah tingkat', 250000, 'Ada lantai atas, dapur, dan ruang belajar'], ['Rumah impian', 500000, 'Lantai kayu, atap biru, dan taman']] },
  { id: 'tidur', nama: 'Tempat tidur', awal: 'Tikar', tingkat: [['Kasur', 40000], ['Ranjang', 110000]] },
  { id: 'duduk', nama: 'Tempat duduk', tingkat: [['Kursi plastik', 30000], ['Sofa', 120000]] },
  { id: 'tv', nama: 'Hiburan', tingkat: [['Radio', 35000], ['Televisi', 150000]] },
  { id: 'dapur', nama: 'Dapur', butuh: 2, tingkat: [['Kompor gas', 70000], ['Dapur dan kulkas', 170000]] },
  { id: 'belajar', nama: 'Meja belajar', butuh: 2, tingkat: [['Meja belajar', 60000], ['Meja dan komputer', 200000]] },
  { id: 'karpet', nama: 'Karpet', tingkat: [['Karpet', 25000]] },
  { id: 'lukisan', nama: 'Hiasan dinding', tingkat: [['Lukisan gunung', 30000]] },
  { id: 'tanaman', nama: 'Tanaman', tingkat: [['Tanaman hias', 20000]] },
  { id: 'gantung', nama: 'Lampu', tingkat: [['Lampu gantung', 45000]] },
  { id: 'akuarium', nama: 'Akuarium', butuh: 2, tingkat: [['Akuarium', 90000]] },
  { id: 'sepeda', nama: 'Sepeda', tingkat: [['Sepeda', 80000]] },
];
export const barang = (id) => RUMAH.find((b) => b.id === id);
export const terbuka = (r, id) => r.rumah >= (barang(id).butuh || 0);
export function lanjutan(r, id) { const b = barang(id), t = b?.tingkat[r[id]]; return t ? { nama: t[0], harga: t[1], ket: t[2] } : null; } // pembelian berikutnya, null kalau sudah yang terbaik
export const sekarang = (r, id) => { const b = barang(id); return r[id] ? b.tingkat[r[id] - 1][0] : b.awal || null; };
export function tingkatkan(d, id) { // mengubah simpanan; false kalau belum boleh atau uangnya kurang
  if (!barang(id) || !terbuka(d.rumah, id)) return false; const l = lanjutan(d.rumah, id); if (!l || d.uang < l.harga) return false; d.uang -= l.harga; d.rumah[id]++; return true;
}
export const rapikanRumah = (r) => Object.fromEntries(RUMAH.map((b) => { const v = r?.[b.id]; return [b.id, Number.isInteger(v) && v >= 0 && v <= b.tingkat.length ? v : 0]; }));
