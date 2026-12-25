// Kemajuan belajar: penilaian tiap topik untuk halaman orang tua, dan penggabungan kemajuan dari beberapa HP.
// Tanpa layar, supaya bisa dites. Bentuk datanya (dibuat oleh Pelajaran di soal.js):
//   { kelas, ing?, kunci?, t: { topik: [tingkat, runtun, benar, total, ingat, hari] }, h: { hari: [benar, total] }, u: [...] }
//   "benar" berarti langsung benar tanpa salah dulu; ingat: 8 jawaban terakhir sebagai bit, diawali satu bit 1.
import { TOPIK, Pelajaran, hariIni, HARI_DISIMPAN } from './soal.js';
import { gabungDompet } from './dompet.js';

const KOSONG = [1, 0, 0, 0, 1, 0];
export function terakhir(ingat) { const s = ingat.toString(2).slice(1); return { n: s.length, benar: [...s].filter((q) => q === '1').length }; }

// lancar: sudah di tingkat tersulit dan hampir selalu langsung benar; latihan: lebih sering salah.
export function status(a) {
  if (!a?.[3]) return 'belum';
  const { n, benar } = terakhir(a[4]);
  if (n >= 3 && benar * 2 < n) return 'latihan';
  return a[0] === 3 && n >= 5 && benar * 4 >= n * 3 ? 'lancar' : 'belajar';
}
const URUT = { latihan: 0, belajar: 1, lancar: 2, belum: 3 };
export function daftarTopik(data, mapel, pakai) {
  return TOPIK.filter((t) => t.mapel === mapel && pakai(t)).map((t) => { const a = data.t[t.id] || KOSONG; return { id: t.id, nama: t.nama, kelas: t.kelas, status: status(a), ...terakhir(a[4]), total: a[3], hari: a[5] }; }).sort((a, b) => URUT[a.status] - URUT[b.status] || (a.n && b.n ? a.benar / a.n - b.benar / b.n : 0));
}
export function seminggu(data, kini = hariIni()) { return Array.from({ length: HARI_DISIMPAN }, (_, i) => { const hari = kini - HARI_DISIMPAN + 1 + i, [benar, total] = data.h[hari] || [0, 0]; return { hari, benar, total }; }); }

// ---- akun ----
// Yang dikirim ke akun. Antrean soal salah (u) tetap di HP masing-masing. Urutannya tetap supaya bisa dibandingkan sebagai teks.
export function ringkas(d) {
  const { kelas, ing, kunci, t, h } = Pelajaran.rapikan(d); if (!kelas && !Object.keys(t).length) return null;
  return { kelas, ...(ing ? { ing } : {}), ...(kunci ? { kunci } : {}), t: Object.fromEntries(TOPIK.filter((q) => t[q.id]).map((q) => [q.id, t[q.id]])), h };
}
const jumlah = (a, b, c) => { const n = Math.max(0, b[1] + c[1] - a[1]); return [Math.min(n, Math.max(0, b[0] + c[0] - a[0])), n]; };
// dasar: keadaan terakhir yang sama di HP ini dan di akun (null kalau baru masuk). Tambahan dari kedua sisi dijumlahkan;
// tanpa dasar tidak bisa dibedakan mana yang tambahan, jadi dipakai yang lebih banyak supaya tidak terhitung dua kali.
export function gabungBelajar(dasar, sini, sana) {
  if (!sana || !sini) return sini || sana || null;
  const pilih = (k) => (dasar ? (sini[k] !== dasar[k] ? sini[k] : sana[k]) : sana[k] ?? sini[k]), h = { kelas: pilih('kelas') ?? null, ing: pilih('ing'), kunci: pilih('kunci'), t: {}, h: {} };
  for (const { id } of TOPIK) {
    const a = dasar?.t?.[id] || KOSONG, b = sini.t[id] || KOSONG, c = sana.t?.[id] || KOSONG; let hasil;
    if (!dasar) hasil = b[3] > c[3] ? b : c;
    else { const [benar, n] = jumlah(a.slice(2, 4), b.slice(2, 4), c.slice(2, 4)), ubahB = String(a) !== String(b), ubahC = String(a) !== String(c), m = !ubahC ? b : !ubahB ? c : b[5] > c[5] || (b[5] === c[5] && b[3] >= c[3]) ? b : c; hasil = [m[0], m[1], benar, n, m[4], m[5]]; }
    if (hasil[3]) h.t[id] = hasil;
  }
  for (const k of new Set([...Object.keys(sini.h || {}), ...Object.keys(sana.h || {})])) {
    const nol = [0, 0], b = sini.h?.[k] || nol, c = sana.h?.[k] || nol, q = dasar ? jumlah(dasar.h?.[k] || nol, b, c) : b[1] > c[1] ? b : c; if (q[1]) h.h[k] = q;
  }
  return ringkas(h);
}
// Isi profil akun: { tokoh, panggilan, belajar, dompet }. Selain belajar dan dompet: yang diubah di HP ini menang, kalau tidak ikut akun.
export function gabungProfil(dasar, sini, sana) {
  const hasil = {}, teks = JSON.stringify;
  for (const k of Object.keys(sini)) hasil[k] = k === 'dompet' ? (sini.dompet || sana?.dompet ? gabungDompet(sini.dompet, sana?.dompet) : null) : k === 'belajar' ? gabungBelajar(dasar?.belajar ? dasar.belajar : null, sini.belajar, sana?.belajar) : sana?.[k] === undefined || (dasar && teks(sini[k]) !== teks(dasar[k])) ? sini[k] : sana[k];
  return hasil;
}
