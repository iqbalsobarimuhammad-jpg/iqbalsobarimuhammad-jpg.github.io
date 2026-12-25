// Aturan JIKA -> MAKA buatan pemain. Benda dihubungkan lewat WARNA: "tombol merah" membuka "pintu merah".
// Kunci (t) tersimpan di map, jadi jangan diganti.
// n: angka (0 = "semua" kalau semua:true), w: warna milik benda bertipe tersebut, teks: tulisan bebas
export const JIKA = {
  mulai: { nama: 'Permainan dimulai', gambar: 40 },
  koin: { nama: 'Koin terkumpul', gambar: 43, n: { min: 1, max: 300, awal: 0, langkah: 1, semua: true } },
  tombol: { nama: 'Tombol diinjak', gambar: 48, w: 48 },
  teman: { nama: 'Bertemu teman', gambar: 52, w: 52 },
  cek: { nama: 'Sampai checkpoint', gambar: 42, w: 42 },
  jawab: { nama: 'Soal terjawab benar', gambar: 53, n: { min: 1, max: 99, awal: 1, langkah: 1, semua: true } },
  peti: { nama: 'Peti soal dibuka', gambar: 54, w: 54 },
  musuh: { nama: 'Musuh dikalahkan', gambar: 47, n: { min: 1, max: 40, awal: 0, langkah: 1, semua: true } },
  waktu: { nama: 'Waktu berjalan', gambar: 'jam', n: { min: 5, max: 600, awal: 60, langkah: 5, satuan: 'detik' } },
  gagal: { nama: 'Pemain gagal', gambar: 44, n: { min: 1, max: 99, awal: 3, langkah: 1, satuan: 'kali' } },
};
export const MAKA = {
  buka: { nama: 'Pintu terbuka', gambar: 46, w: 46 },
  muncul: { nama: 'Balok ajaib muncul', gambar: 49, w: 49 },
  hilang: { nama: 'Balok ajaib hilang', gambar: 49, w: 49 },
  pesan: { nama: 'Tampilkan tulisan', gambar: 'pesan', teks: true },
  pindah: { nama: 'Pindah ke checkpoint', gambar: 42, w: 42 },
  cepat: { nama: 'Lari super cepat', gambar: 51, n: { min: 3, max: 60, awal: 10, langkah: 1, satuan: 'detik' } },
  tinggi: { nama: 'Lompat super tinggi', gambar: 45, n: { min: 3, max: 60, awal: 10, langkah: 1, satuan: 'detik' } },
  kejar: { nama: 'Musuh mengejar', gambar: 47 },
  menang: { nama: 'Menang', gambar: 41 },
  kalah: { nama: 'Kalah', gambar: 44 },
};
export const MAKS_ATURAN = 20, MAKS_TEKS = 60;

export function bagianBaru(daftar, t) {
  const j = daftar[t], b = { t };
  if (j.n) b.n = j.n.awal;
  if (j.w) b.w = 0;
  if (j.teks) b.teks = '';
  return b;
}
function rapikanBagian(daftar, b) {
  if (!b || typeof b !== 'object' || !Object.hasOwn(daftar, b.t)) return null;
  const j = daftar[b.t], h = bagianBaru(daftar, b.t);
  if (j.n && Number.isFinite(b.n)) { const n = Math.round(b.n); h.n = j.n.semua && n <= 0 ? 0 : Math.max(j.n.min, Math.min(j.n.max, n)); }
  if (j.w && Number.isInteger(b.w) && b.w >= 0 && b.w < 16) h.w = b.w;
  if (j.teks) h.teks = String(b.teks ?? '').replace(/\s+/g, ' ').slice(0, MAKS_TEKS);
  return h;
}
// Aturan bisa datang dari kode map orang lain: yang tidak dikenal dibuang.
export function rapikanAturan(a) {
  if (!Array.isArray(a)) return [];
  return a.slice(0, MAKS_ATURAN).map((r) => ({ jika: rapikanBagian(JIKA, r?.jika), maka: rapikanBagian(MAKA, r?.maka) })).filter((r) => r.jika && r.maka);
}
export const aturan = (jt, jn, mt, mn) => { // singkatan untuk map contoh
  const j = bagianBaru(JIKA, jt), m = bagianBaru(MAKA, mt);
  if ('n' in j) j.n = jn ?? j.n; if ('w' in j) j.w = jn ?? 0;
  if ('n' in m) m.n = mn ?? m.n; if ('w' in m) m.w = mn ?? 0; if ('teks' in m) m.teks = mn ?? '';
  return { jika: j, maka: m };
};
