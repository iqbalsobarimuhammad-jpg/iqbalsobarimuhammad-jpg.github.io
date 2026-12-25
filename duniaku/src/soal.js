// Pembuat soal matematika SD kelas 1-4 dan pemilih soal (semua pelajaran) yang menyesuaikan kemampuan anak. Tanpa layar, supaya bisa dites.
// Satu soal selalu bisa dibuat ulang dari (topik, tingkat, benih), jadi soal yang salah cukup dicatat tiga angka itu.
//
// buat(r, lv) -> { tanya, besar?, gambar?, benar, salah: [...], hanya?, petunjuk, gambarPetunjuk? }
//   besar: hitungan yang ditulis besar; hanya: pilihannya cukup benar + salah, jangan ditambah angka lain.
//   gambar dilukis oleh src/panel-soal.js. Tulisan "3/4" ditampilkan sebagai pecahan.

import { acak, int, ambil, kocok, beda } from './acak.js';
import { TOPIK_INGGRIS } from './soal-inggris.js';
export { acak };
export const angka = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
const rp = (n) => `Rp${angka(n)}`;
const fpb = (a, b) => (b ? fpb(b, a % b) : a);
const dua = (n) => String(n).padStart(2, '0');
const pukul = (j, m) => `${dua(j)}.${dua(m)}`;

const NAMA = ['Budi', 'Siti', 'Rina', 'Doni', 'Ayu', 'Tono'], BENDA = [['apel', 'apel'], ['bola', 'bola'], ['bintang', 'bintang'], ['balon', 'balon']];
const MAKS1 = [6, 10, 20];

export const TOPIK = [
  // ---- kelas 1 ----
  { id: 'hitung', kelas: 1, nama: 'Menghitung benda', buat(r, lv) {
    const n = int(r, ...[[2, 6], [6, 12], [11, 20]][lv - 1]), [b, nama] = ambil(r, BENDA);
    return { tanya: `Ada berapa ${nama}?`, gambar: { j: 'benda', n, b }, benar: n, salah: [n + 1, n - 1, n + 2], petunjuk: 'Tunjuk satu per satu sambil dihitung.', gambarPetunjuk: { j: 'benda', n, b, nomor: true } };
  } },
  { id: 'banding', kelas: 1, nama: 'Membandingkan bilangan', buat(r, lv) {
    const l = beda(r, 3, () => int(r, 1, [9, 20, 50][lv - 1])).sort((a, b) => a - b), besar = r() < 0.6, benar = besar ? l[2] : l[0];
    return { tanya: besar ? 'Mana yang paling besar?' : 'Mana yang paling kecil?', benar, salah: l.filter((n) => n !== benar), hanya: true, petunjuk: 'Di garis bilangan, makin ke kanan makin besar.', gambarPetunjuk: { j: 'garis', l } };
  } },
  { id: 'tambah1', kelas: 1, nama: 'Penjumlahan sampai 20', buat(r, lv) {
    const n = int(r, [2, 5, 11][lv - 1], MAKS1[lv - 1]), a = int(r, 1, n - 1), b = n - a, [bt, nama] = ambil(r, BENDA), cerita = r() < 0.35;
    return { ...(cerita ? { tanya: `${ambil(r, NAMA)} punya ${a} ${nama}, lalu dapat ${b} lagi. Jadi ada berapa?` } : { tanya: 'Berapa hasilnya?', besar: `${a} + ${b}` }),
      benar: n, salah: [n + 1, n - 1, Math.abs(a - b)], petunjuk: `Mulai dari ${Math.max(a, b)}, lalu maju ${Math.min(a, b)} langkah.`, gambarPetunjuk: { j: 'benda', n, b: bt, beda: a } };
  } },
  { id: 'kurang1', kelas: 1, nama: 'Pengurangan sampai 20', buat(r, lv) {
    const a = int(r, [2, 5, 11][lv - 1], MAKS1[lv - 1]), b = int(r, 1, a - 1), [bt, nama] = ambil(r, BENDA), cerita = r() < 0.35;
    return { ...(cerita ? { tanya: `Ada ${a} ${nama}. ${b} diberikan ke teman. Sisa berapa?` } : { tanya: 'Berapa hasilnya?', besar: `${a} - ${b}` }),
      benar: a - b, salah: [a - b + 1, a - b - 1, b], petunjuk: 'Hitung yang tidak dicoret.', gambarPetunjuk: { j: 'benda', n: a, b: bt, coret: b } };
  } },
  { id: 'urut', kelas: 1, nama: 'Urutan bilangan', buat(r, lv) {
    const s = lv === 3 ? 2 : 1, turun = lv > 1 && r() < 0.4, a = int(r, 1, [6, 15, 12][lv - 1]), l = [0, 1, 2, 3].map((i) => a + i * s), h = int(r, 1, 2);
    if (turun) l.reverse(); const benar = l[h];
    return { tanya: 'Angka apa yang hilang?', besar: l.map((n, i) => (i === h ? '__' : n)).join(', '), benar, salah: [benar + 1, benar - 1, benar + 2], petunjuk: `Tiap langkah ${turun ? 'berkurang' : 'bertambah'} ${s}.` };
  } },
  // ---- kelas 2 ----
  { id: 'tambah2', kelas: 2, nama: 'Penjumlahan sampai 100', buat(r, lv) {
    let a, b;
    if (lv === 1) { a = int(r, 1, 8) * 10 + int(r, 1, 5); b = int(r, 1, 9 - (a % 10)); } else if (lv === 2) { const s = int(r, 1, 7), p = int(r, 1, 6); a = p * 10 + s; b = int(r, 1, 8 - p) * 10 + int(r, 1, 9 - s); } else { a = int(r, 1, 6) * 10 + int(r, 3, 9); b = int(r, 1, 8 - Math.floor(a / 10)) * 10 + int(r, 10 - (a % 10), 9); }
    const pa = a - (a % 10), pb = b - (b % 10);
    return { tanya: 'Berapa hasilnya?', besar: `${a} + ${b}`, benar: a + b, salah: [a + b + 10, a + b - 10, a + b + 1], petunjuk: b < 10 ? `Satuannya dulu: ${a % 10} + ${b}. Puluhannya tetap.` : `Puluhannya dulu: ${pa} + ${pb} = ${pa + pb}. Lalu tambah satuannya: ${a % 10} + ${b % 10}.` };
  } },
  { id: 'kurang2', kelas: 2, nama: 'Pengurangan sampai 100', buat(r, lv) {
    let a, b;
    if (lv === 1) { a = int(r, 2, 9) * 10 + int(r, 3, 9); b = int(r, 1, (a % 10) - 1); } else if (lv === 2) { const p = int(r, 3, 9), s = int(r, 2, 9); a = p * 10 + s; b = int(r, 1, p - 1) * 10 + int(r, 1, s - 1); } else { const p = int(r, 3, 9), s = int(r, 1, 7); a = p * 10 + s; b = int(r, 1, p - 2) * 10 + int(r, s + 1, 9); }
    const pb = b - (b % 10);
    return { tanya: 'Berapa hasilnya?', besar: `${a} - ${b}`, benar: a - b, salah: [a - b + 10, a - b - 10, a - b + 1], petunjuk: b < 10 ? `Dari ${a}, mundur ${b} langkah.` : `Kurangi puluhannya dulu: ${a} - ${pb} = ${a - pb}. Lalu kurangi ${b % 10} lagi.` };
  } },
  { id: 'nilai', kelas: 2, nama: 'Puluhan dan satuan', buat(r, lv) {
    const p = int(r, 1, lv === 1 ? 5 : 9), s = beda(r, 1, () => { let q; do q = int(r, 1, 9); while (q === p); return q; })[0], n = p * 10 + s, g = { j: 'puluhan', n };
    if (lv === 1) return { tanya: 'Bilangan berapa ini?', gambar: g, benar: n, salah: [s * 10 + p, n + 10, n + 1], petunjuk: 'Satu batang panjang isinya 10.' };
    if (lv === 2) { const a = r() < 0.5; return { tanya: `Pada bilangan ${n}, angka ${a ? 'puluhannya' : 'satuannya'} berapa?`, benar: a ? p : s, salah: [a ? s : p, n], petunjuk: 'Batang panjang itu puluhan, kotak kecil itu satuan.', gambarPetunjuk: g }; }
    return { tanya: `${p} puluhan dan ${s} satuan sama dengan...`, benar: n, salah: [s * 10 + p, p + s, n + 10], petunjuk: `${p} puluhan itu ${p * 10}.`, gambarPetunjuk: g };
  } },
  { id: 'kali2', kelas: 2, nama: 'Perkalian dasar', buat(r, lv) {
    const b = ambil(r, [[2, 5], [2, 3, 5, 10], [3, 4, 5]][lv - 1]), a = int(r, 2, [5, 5, 6][lv - 1]), g = { j: 'kelompok', a, b }, cerita = lv === 1 || r() < 0.3;
    return { ...(cerita ? { tanya: `Ada ${a} kotak. Tiap kotak berisi ${b} bola. Berapa bola semuanya?`, gambar: g } : { tanya: 'Berapa hasilnya?', besar: `${a} x ${b}`, gambarPetunjuk: g }),
      benar: a * b, salah: [a * b + b, a * b - b, a + b], petunjuk: `${a} x ${b} artinya ${Array(a).fill(b).join(' + ')}.` };
  } },
  { id: 'jam', kelas: 2, nama: 'Membaca jam', buat(r, lv) {
    const j = int(r, 1, 12), m = [0, ambil(r, [0, 30, 30]), ambil(r, [15, 30, 45])][lv - 1], lain = (n) => ((j - 1 + n + 12) % 12) + 1;
    return { tanya: 'Pukul berapa ini?', gambar: { j: 'jam', jam: j, menit: m }, benar: pukul(j, m), salah: m ? [pukul(lain(1), m), pukul(j, 0), pukul(m / 5, (j * 5) % 60)] : [pukul(lain(1), 0), pukul(lain(-1), 0), pukul(12, (j % 12) * 5)],
      petunjuk: `Jarum pendek menunjuk jam, jarum panjang menunjuk menit. ${{ 0: 'Jarum panjang di 12 artinya tepat.', 15: 'Jarum panjang di 3 artinya 15 menit.', 30: 'Jarum panjang di 6 artinya 30 menit.', 45: 'Jarum panjang di 9 artinya 45 menit.' }[m]}` };
  } },
  // ---- kelas 3 ----
  { id: 'kali3', kelas: 3, nama: 'Perkalian sampai 100', buat(r, lv) {
    const a = int(r, ...[[2, 5], [3, 9], [6, 9]][lv - 1]), b = int(r, ...[[2, 9], [2, 9], [6, 10]][lv - 1]);
    return { tanya: 'Berapa hasilnya?', besar: `${a} x ${b}`, benar: a * b, salah: [a * b + a, a * b - a, a * b + b], petunjuk: b > 5 ? `Pecah jadi dua: ${a} x 5 = ${a * 5}, lalu tambah ${a} x ${b - 5}.` : `${a} x ${b} sama dengan ${Array(b).fill(a).join(' + ')}.` };
  } },
  { id: 'bagi3', kelas: 3, nama: 'Pembagian', buat(r, lv) {
    const b = int(r, ...[[2, 5], [2, 9], [6, 9]][lv - 1]), h = int(r, ...[[2, 5], [2, 9], [4, 10]][lv - 1]), n = b * h, cerita = r() < 0.4;
    return { ...(cerita ? { tanya: `${n} permen dibagi rata untuk ${b} anak. Tiap anak dapat berapa?` } : { tanya: 'Berapa hasilnya?', besar: `${n} : ${b}` }), benar: h, salah: [h + 1, h - 1, b === h ? h + 2 : b], petunjuk: `Cari angkanya: ${b} x berapa supaya jadi ${n}?` };
  } },
  { id: 'ratus', kelas: 3, nama: 'Hitungan sampai 1.000', buat(r, lv) {
    const plus = r() < 0.5, k = [100, 10, 1][lv - 1]; let a = int(r, Math.ceil(210 / k), Math.floor(700 / k)) * k + (lv === 1 ? int(r, 0, 9) * 10 : 0), b = lv === 1 ? int(r, 1, 2) * 100 : int(r, Math.ceil(101 / k), Math.floor(200 / k)) * k;
    const h = plus ? a + b : a - b, rb = b - (b % 100);
    return { tanya: 'Berapa hasilnya?', besar: `${a} ${plus ? '+' : '-'} ${b}`, benar: h, salah: [h + 100, h - 100, h + 10], petunjuk: b === rb ? 'Cukup ubah angka ratusannya.' : `Ratusannya dulu: ${a} ${plus ? '+' : '-'} ${rb} = ${plus ? a + rb : a - rb}. Lalu ${plus ? 'tambah' : 'kurangi'} ${b - rb}.` };
  } },
  { id: 'uang', kelas: 3, nama: 'Uang rupiah', buat(r, lv) {
    if (lv === 1) { const l = Array.from({ length: int(r, 2, 4) }, () => ambil(r, [500, 1000, 2000, 5000])).sort((a, b) => b - a), n = l.reduce((a, b) => a + b); return { tanya: 'Berapa jumlah uang ini?', gambar: { j: 'uang', l }, benar: rp(n), salah: [rp(n + 1000), rp(n + 500), rp(n > 1000 ? n - 500 : n + 2000)], petunjuk: 'Jumlahkan mulai dari yang paling besar.' }; }
    const a = int(r, 2, 9) * 500, b = int(r, 2, 9) * 500, [x, y] = kocok(r, ['buku', 'pensil', 'roti', 'susu', 'penghapus']);
    if (lv === 2) return { tanya: `Harga ${x} ${rp(a)} dan ${y} ${rp(b)}. Berapa harga semuanya?`, benar: rp(a + b), salah: [rp(a + b + 500), rp(a + b + 1000), rp(a + b - 500)], petunjuk: 'Jumlahkan ribuannya dulu. Ingat, 500 + 500 = 1.000.' };
    const bayar = a >= 4500 || r() < 0.6 ? 10000 : 5000, k = bayar - a;
    return { tanya: `${ambil(r, NAMA)} beli ${x} ${rp(a)} dan membayar ${rp(bayar)}. Berapa kembaliannya?`, benar: rp(k), salah: [rp(k + 500), rp(k + 1000), rp(k > 500 ? k - 500 : k + 1500)], petunjuk: `Kembalian = uang yang dibayar - harga. Jadi ${angka(bayar)} - ${angka(a)}.` };
  } },
  { id: 'pecahan', kelas: 3, nama: 'Pecahan sederhana', buat(r, lv) {
    if (lv === 1) { const b = ambil(r, [2, 3, 4, 5, 6, 8]), a = int(r, 1, b - 1); return { tanya: 'Berapa bagian yang berwarna?', gambar: { j: 'pecahan', a, b }, benar: `${a}/${b}`, salah: [`${b - a}/${b}`, `${b}/${a}`, `${a}/${b + 1}`, `1/${b + 2}`], petunjuk: 'Angka bawah: semua potongan. Angka atas: potongan yang berwarna.' }; }
    const l = lv === 2 ? (() => { const b = int(r, 5, 9); return beda(r, 3, () => int(r, 1, b - 1)).map((a) => [a, b]); })() : (() => { const a = int(r, 1, 2); return beda(r, 3, () => int(r, a + 1, 9)).map((b) => [a, b]); })();
    l.sort((p, q) => p[0] / p[1] - q[0] / q[1]); const t = (p) => p.join('/');
    return { tanya: 'Pecahan mana yang paling besar?', benar: t(l[2]), salah: [t(l[0]), t(l[1])], hanya: true, petunjuk: lv === 2 ? 'Angka bawahnya sama, jadi lihat angka atasnya.' : 'Makin banyak potongannya, makin kecil tiap potong.', gambarPetunjuk: { j: 'batang', l } };
  } },
  // ---- kelas 4 ----
  { id: 'tempat', kelas: 4, nama: 'Bilangan sampai 10.000', buat(r, lv) {
    if (lv === 1) { const d = beda(r, 4, () => int(r, 1, 9)), i = int(r, 0, 3), k = 10 ** (3 - i); return { tanya: `Berapa nilai angka ${d[i]} pada bilangan ${angka(+d.join(''))}?`, benar: angka(d[i] * k), salah: [1, 10, 100, 1000].filter((q) => q !== k).map((q) => angka(d[i] * q)), hanya: true, petunjuk: 'Urutan dari kiri: ribuan, ratusan, puluhan, satuan.' }; }
    if (lv === 2) { const d = int(r, 1, 9) * 1000, l = beda(r, 3, () => d + int(r, 1, 9) * 100 + int(r, 0, 9) * 10 + int(r, 0, 9)).sort((a, b) => a - b); return { tanya: 'Mana yang paling besar?', benar: angka(l[2]), salah: [angka(l[0]), angka(l[1])], hanya: true, petunjuk: 'Ribuannya sama. Bandingkan ratusannya, lalu puluhannya.' }; }
    const n = int(r, 11, 94) * 100 + ambil(r, [int(r, 11, 44), int(r, 56, 94)]), h = Math.round(n / 100) * 100;
    return { tanya: `${angka(n)} dibulatkan ke ratusan terdekat jadi...`, benar: angka(h), salah: [angka(n % 100 < 50 ? h + 100 : h - 100), angka(Math.round(n / 10) * 10), angka(Math.round(n / 1000) * 1000 === h ? h + 200 : Math.round(n / 1000) * 1000)], petunjuk: 'Lihat puluhannya. Kurang dari 50 turun, 50 ke atas naik.' };
  } },
  { id: 'operasi', kelas: 4, nama: 'Perkalian dan pembagian besar', buat(r, lv) {
    if (lv === 3) { const b = int(r, 3, 9), h = int(r, 11, 24), n = b * h; return { tanya: 'Berapa hasilnya?', besar: `${n} : ${b}`, benar: h, salah: [h + 1, h - 1, h + 10], petunjuk: `${b} x 10 = ${b * 10}. Sisanya ${n - b * 10}, dibagi ${b} lagi.` }; }
    const b = lv === 1 ? int(r, 2, 4) : int(r, 3, 9), a = lv === 1 ? int(r, 1, 2) * 10 + int(r, 1, Math.floor(9 / b)) : int(r, 1, 6) * 10 + int(r, 3, 9), p = a - (a % 10);
    return { tanya: 'Berapa hasilnya?', besar: `${a} x ${b}`, benar: a * b, salah: [a * b + 10, a * b - b, a * b + b], petunjuk: `Pecah: ${p} x ${b} = ${p * b}, lalu tambah ${a % 10} x ${b}.` };
  } },
  { id: 'senilai', kelas: 4, nama: 'Pecahan senilai', buat(r, lv) {
    const b = int(r, 2, [3, 5, 6][lv - 1]); let a = int(r, 1, b - 1); while (fpb(a, b) > 1) a--; const k = int(r, 2, [3, 4, 5][lv - 1]), sama = (p, q) => p * b === q * a;
    const calon = [[a + k, b + k], [a * k + 1, b * k], [a * k, b * k + 1], [a, b * k], [a * k + 1, b * k + 2]].filter(([p, q]) => !sama(p, q) && p < q);
    return { tanya: `Pecahan mana yang sama besar dengan ${a}/${b}?`, benar: `${a * k}/${b * k}`, salah: calon.map((q) => q.join('/')), petunjuk: 'Atas dan bawah dikali dengan angka yang sama.', gambarPetunjuk: { j: 'batang', l: [[a, b], [a * k, b * k]] } };
  } },
  { id: 'keliling', kelas: 4, nama: 'Keliling', buat(r, lv) {
    const p = int(r, 3, [6, 9, 12][lv - 1]), l = lv === 3 && r() < 0.4 ? p : int(r, 2, Math.min(p - 1, 7)), n = 2 * (p + l);
    return { tanya: p === l ? `Persegi dengan sisi ${p} cm. Berapa kelilingnya?` : 'Berapa keliling persegi panjang ini?', gambar: { j: 'petak', p, l }, benar: `${n} cm`, salah: [`${p + l} cm`, `${p * l === n ? n + 4 : p * l} cm`, `${n + 2} cm`], petunjuk: `Jumlahkan keempat sisinya: ${p} + ${l} + ${p} + ${l}.` };
  } },
  { id: 'luas', kelas: 4, nama: 'Luas', buat(r, lv) {
    const p = int(r, 3, [6, 9, 12][lv - 1]), l = lv === 3 && r() < 0.4 ? p : int(r, 2, Math.min(p - 1, 7)), n = p * l;
    return { tanya: p === l ? `Persegi dengan sisi ${p} cm. Berapa luasnya?` : 'Berapa luas persegi panjang ini?', gambar: { j: 'petak', p, l, isi: true }, benar: `${n} cm²`, salah: [`${2 * (p + l) === n ? n + 3 : 2 * (p + l)} cm²`, `${n + p} cm²`, `${n - l} cm²`], petunjuk: `Luas = panjang x lebar. Ada ${l} baris, tiap baris ${p} kotak.` };
  } },
  { id: 'satuan', kelas: 4, nama: 'Mengubah satuan', buat(r, lv) {
    const [a, b, k] = ambil(r, [[['m', 'cm', 100], ['cm', 'mm', 10]], [['km', 'm', 1000], ['kg', 'gram', 1000], ['m', 'cm', 100]], [['jam', 'menit', 60], ['menit', 'detik', 60], ['kg', 'gram', 1000]]][lv - 1]), n = int(r, 2, k === 60 ? 5 : 9), f = (q) => `${angka(q)} ${b}`;
    return { tanya: `${n} ${a} sama dengan berapa ${b}?`, benar: f(n * k), salah: k === 60 ? [f(n * 100), f(n * 10), f(n * 60 + 60)] : [f(n * k * 10), f(n * k / 10), f((n + 1) * k)], petunjuk: `1 ${a} = ${angka(k)} ${b}.` };
  } },
];
for (const t of TOPIK) t.mapel = 'mat';
TOPIK.push(...TOPIK_INGGRIS);
const PETA = new Map(TOPIK.map((t) => [t.id, t]));
export const KELAS = [1, 2, 3, 4];
export const topik = (id) => PETA.get(id);
export const HARI_DISIMPAN = 7;
export const hariIni = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60_000) / 86_400_000); // nomor hari menurut jam HP
// Data sebelum 0.8.0 belum mengingat jawaban terakhir: diperkirakan dari jumlah benar, yang salah dianggap lebih dulu.
const perkiraan = (benar, n) => { const k = Math.min(8, n), b = n ? Math.min(k, Math.round((benar / n) * k)) : 0; return 2 ** k + 2 ** b - 1; };

export function buatSoal(id, lv, benih) {
  const r = acak(benih), s = PETA.get(id).buat(r, lv), benar = String(s.benar), pilih = [benar];
  for (const q of kocok(r, s.salah.map(String))) if (pilih.length < 4 && !pilih.includes(q) && !(+q < 0)) pilih.push(q);
  if (!s.hanya && Number.isFinite(+s.benar) && !/[./]/.test(benar)) for (let i = 1; pilih.length < 4; i++) for (const q of [+benar + i, +benar - i]) if (pilih.length < 4 && q >= 0 && !pilih.includes(String(q))) pilih.push(String(q));
  return { ...s, benar, pilihan: kocok(r, pilih), id, lv, benih };
}

// ---- pemilih soal ----
// Data yang disimpan: { kelas, ing (kelas untuk bahasa Inggris, kalau beda), t: { topik: [tingkat, beruntun, benar, jumlah] }, u: [[topik, tingkat, benih, sisa]] }
export class Pelajaran {
  constructor(data) { this.data = Pelajaran.rapikan(data); this.lalu = null; this.ulang = false; }
  static rapikan(d) {
    const h = { kelas: KELAS.includes(d?.kelas) ? d.kelas : null, ...(KELAS.includes(d?.ing) ? { ing: d.ing } : {}), ...(d?.kunci && KELAS.includes(d?.kelas) ? { kunci: 1 } : {}), t: {}, h: {}, u: [] };
    for (const { id } of TOPIK) { const a = d?.t?.[id]; if (Array.isArray(a) && (a.length === 4 || a.length === 6) && a.every(Number.isFinite)) { const n = Math.max(0, a[3]), b = Math.max(0, a[2]); h.t[id] = [Math.max(1, Math.min(3, Math.round(a[0]))), a[1], b, n, a[4] >= 1 && a[4] < 512 ? Math.floor(a[4]) : perkiraan(b, n), Math.max(0, a[5] || 0)]; } }
    for (const [k, a] of Object.entries(d?.h || {}).slice(-HARI_DISIMPAN - 1)) if (/^\d{1,6}$/.test(k) && Array.isArray(a) && a.length === 2 && a.every((n) => Number.isFinite(n) && n >= 0)) h.h[k] = [Math.min(a[0], a[1]), a[1]];
    if (Array.isArray(d?.u)) h.u = d.u.filter((q) => Array.isArray(q) && PETA.has(q[0]) && [1, 2, 3].includes(q[1]) && Number.isFinite(q[2]) && Number.isFinite(q[3])).slice(-12);
    return h;
  }
  keadaan(id) { return this.data.t[id] || [1, 0, 0, 0, 1, 0]; }
  // Kelas bahasa Inggris boleh berbeda dari kelas matematika; awalnya sama.
  kelas(mapel = 'mat') { return (mapel === 'ing' && this.data.ing) || this.data.kelas; }
  aturKelas(n, mapel = 'mat') { if (mapel === 'ing' && this.data.kelas) this.data.ing = n; else { if (mapel === 'mat' && this.data.kelas && !this.data.ing) this.data.ing = this.data.kelas; this.data.kelas = n; } }
  soal(r = Math.random, mapel = 'mat') {
    const kelas = this.kelas(mapel), cocok = (t) => t.kelas === kelas && t.mapel === mapel, milik = TOPIK.filter(cocok), u = this.data.u;
    for (const q of u) if (PETA.get(q[0]).mapel === mapel) q[3]--;
    const i = this.ulang ? -1 : u.findIndex((q) => q[3] <= 0 && cocok(PETA.get(q[0])));
    // Yang dulu salah muncul lagi, tapi selalu diselingi soal baru supaya anak tidak berputar di soal yang sama.
    if (i >= 0) { const [[id, lv, benih]] = u.splice(i, 1); this.lalu = id; this.ulang = true; return { ...buatSoal(id, lv, benih), ulang: true }; }
    this.ulang = false;
    // Yang belum pernah dicoba dan yang masih sulit lebih sering keluar; tidak dua kali berturut-turut.
    const calon = milik.filter((t) => t.id !== this.lalu), bobot = calon.map((t) => { const [lv, , b, n] = this.keadaan(t.id); return n ? 1 + (1 - b / n) * 2 + (3 - lv) * 0.3 : 2; });
    let q = r() * bobot.reduce((a, b) => a + b), k = 0; while (k < calon.length - 1 && (q -= bobot[k]) > 0) k++;
    const id = calon[k].id; this.lalu = id; return buatSoal(id, this.keadaan(id)[0], Math.floor(r() * 2 ** 32));
  }
  serupa(s, r = Math.random) { return buatSoal(s.id, Math.max(1, s.lv - 1), Math.floor(r() * 2 ** 32)); }
  mulaiLagi() { Object.assign(this.data, { t: {}, h: {}, u: [] }); this.lalu = null; this.ulang = false; } // kelas tetap
  // salah: berapa kali salah sebelum benar (0 = langsung benar)
  catat(s, salah, hari = hariIni()) {
    const a = this.data.t[s.id] = [...this.keadaan(s.id)], h = this.data.h; a[3]++; a[4] = a[4] * 2 + (salah ? 0 : 1); if (a[4] > 511) a[4] = (a[4] & 255) + 256; a[5] = hari;
    for (const k of Object.keys(h)) if (k <= hari - HARI_DISIMPAN || k > hari + 1) delete h[k];
    const [b, n] = h[hari] || [0, 0]; h[hari] = [b + (salah ? 0 : 1), n + 1];
    if (!salah) { a[2]++; a[1] = Math.max(0, a[1]) + 1; if (a[1] >= 2 && a[0] < 3 && s.lv >= a[0]) { a[0]++; a[1] = 0; } }
    else { a[1] = Math.min(0, a[1]) - 1; if (a[1] <= -2 && a[0] > 1) { a[0]--; a[1] = 0; } this.data.u = [...this.data.u, [s.id, s.lv, s.benih, s.ulang ? 6 : 3]].slice(-12); }
  }
}
