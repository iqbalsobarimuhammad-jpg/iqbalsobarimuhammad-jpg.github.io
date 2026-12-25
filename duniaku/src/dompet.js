// Dompet koin dan aksesoris yang sudah dibeli. Tanpa layar, supaya bisa dites.
// Bentuk datanya: { k: { hp: koin yang pernah didapat di HP itu }, b: 'huruf barang yang sudah dibeli' }.
// Koin dicatat per HP dan hanya bertambah, barang juga hanya bertambah. Jadi dua HP dengan akun yang sama bisa digabung
// kapan saja tanpa ada yang hilang atau terhitung dua kali: tiap HP diambil yang terbanyak, barangnya disatukan.

// bagian karakter -> { nomor gaya: [huruf, harga] }. Huruf tersimpan di HP dan akun: jangan diganti atau dipakai ulang.
export const BARANG = {
  topeng: { 1: ['a', 30], 2: ['b', 40], 3: ['c', 60], 4: ['d', 80], 5: ['e', 100], 6: ['f', 150] },
  tangan: { 1: ['g', 30], 2: ['h', 50], 3: ['i', 70], 4: ['j', 90], 5: ['k', 120], 6: ['l', 160] },
  peliharaan: { 1: ['m', 60], 2: ['n', 80], 3: ['o', 110], 4: ['p', 150], 5: ['q', 200] },
  topi: { 6: ['r', 50], 7: ['s', 70], 8: ['t', 90] },
  punggung: { 4: ['u', 60], 5: ['v', 120], 6: ['w', 140] },
};
export const MAKS_SEKALI = 100, BONUS_MENANG = 10, BONUS_SOAL = 2; // koin paling banyak dari satu permainan, dan hadiahnya
const MAKS_HP = 8, MAKS_KOIN = 99999;
const HARGA = Object.fromEntries(Object.values(BARANG).flatMap((g) => Object.values(g)));

export const barang = (bagian, gaya) => { const q = BARANG[bagian]?.[gaya]; return q ? { huruf: q[0], harga: q[1] } : null; };
// Urutannya selalu sama supaya bisa dibandingkan sebagai teks. Huruf dari versi yang lebih baru tetap disimpan.
export function rapikanDompet(d) {
  const k = Object.entries(d?.k && typeof d.k === 'object' ? d.k : {}).filter(([h, n]) => /^[a-z0-9]{1,6}$/.test(h) && Number.isInteger(n) && n > 0).map(([h, n]) => [h, Math.min(n, MAKS_KOIN)]);
  if (k.length > MAKS_HP) k.sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).length = MAKS_HP;
  return { k: Object.fromEntries(k.sort((a, b) => (a[0] < b[0] ? -1 : 1))), b: [...new Set(typeof d?.b === 'string' ? d.b.slice(0, 99).replace(/[^a-zA-Z]/g, '') : '')].sort().join('') };
}
export function gabungDompet(a, b) {
  const p = rapikanDompet(a), q = rapikanDompet(b), k = { ...p.k }; for (const h in q.k) k[h] = Math.max(k[h] || 0, q.k[h]);
  return rapikanDompet({ k, b: p.b + q.b });
}
export const kosong = (d) => !d.b && !Object.keys(d.k).length;
// Dua HP yang sama-sama belanja tanpa internet bisa menghabiskan lebih dari isinya; barangnya tetap milik anak, saldonya nol.
export const saldo = (d) => Math.max(0, Object.values(d.k).reduce((a, n) => a + n, 0) - [...d.b].reduce((a, h) => a + (HARGA[h] || 0), 0));
export const punya = (d, bagian, gaya) => { const q = barang(bagian, gaya); return !q || d.b.includes(q.huruf); };
export const tambahKoin = (d, hp, n) => rapikanDompet({ k: { ...d.k, [hp]: (d.k[hp] || 0) + n }, b: d.b });
export function beli(d, bagian, gaya) { // null kalau koinnya kurang
  const q = barang(bagian, gaya); if (!q || d.b.includes(q.huruf)) return d;
  return saldo(d) >= q.harga ? rapikanDompet({ k: d.k, b: d.b + q.huruf }) : null;
}
// Karakter tidak memakai barang yang belum dibeli (misalnya sesudah ganti akun).
export const lepasBelumPunya = (tokoh, d) => Object.fromEntries(Object.entries(tokoh).map(([id, v]) => [id, punya(d, id, v[0]) ? v : [0, v[1]]]));
// Tabungan selama satu permainan. Mengembalikan jumlah yang benar-benar masuk.
export class Tabungan {
  constructor() { this.masuk = 0; }
  isi(n) { const m = Math.max(0, Math.min(n, MAKS_SEKALI - this.masuk)); this.masuk += m; return m; }
}
