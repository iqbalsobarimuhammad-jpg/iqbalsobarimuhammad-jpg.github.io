// Soal bahasa Inggris SD kelas 1-4. Bentuknya sama dengan soal matematika (lihat src/soal.js), ditambah:
//   suara: dibacakan saat soal muncul; dengar: isinya hanya suara, tulisannya muncul kalau HP tidak punya suara Inggris
//   ucap: dibacakan setelah dijawab; bunyiPetunjuk: dibacakan bersama petunjuk; jelas: arti yang ditunjukkan di akhir
//   lihat: { pilihan: gambar } kalau pilihannya berupa gambar; panjang: pilihannya kalimat
// kamus: kata-kata topik itu, ditampilkan sebelum soal pertama. PENTING: id topik tersimpan di data anak, jangan diubah.
import { int, ambil, kocok, beda } from './acak.js';

const foto = (k) => ({ j: 'foto', k }), F = (k, arti) => [k, arti, foto(k)];
const WARNA = [['red', 'merah', '#f04438'], ['blue', 'biru', '#2f74f2'], ['yellow', 'kuning', '#ffd02e'], ['green', 'hijau', '#35b24a'], ['black', 'hitam', '#20242e'], ['white', 'putih', '#ffffff'], ['orange', 'oranye', '#ff8a1f'], ['purple', 'ungu', '#8a55ee'], ['pink', 'merah muda', '#ff9ccb'], ['brown', 'cokelat', '#8a5230']].map(([k, a, w]) => [k, a, { j: 'warna', w }]);
const HEWAN = [F('cat', 'kucing'), F('dog', 'anjing'), F('cow', 'sapi'), F('chicken', 'ayam'), F('fish', 'ikan'), F('bird', 'burung'), F('rabbit', 'kelinci'), F('duck', 'bebek'), F('elephant', 'gajah'), F('frog', 'katak'), F('lion', 'singa'), F('sheep', 'domba')];
const KELUARGA = [F('father', 'ayah'), F('mother', 'ibu'), F('brother', 'saudara laki-laki'), F('sister', 'saudara perempuan'), F('grandfather', 'kakek'), F('grandmother', 'nenek')];
const TUBUH = [F('eye', 'mata'), F('nose', 'hidung'), F('ear', 'telinga'), F('mouth', 'mulut'), F('hand', 'tangan'), F('foot', 'kaki'), F('hair', 'rambut'), F('stomach', 'perut')];
const MAKANAN = [F('apple', 'apel'), F('banana', 'pisang'), F('egg', 'telur'), F('milk', 'susu'), F('rice', 'nasi'), F('water', 'air'), F('bread', 'roti'), F('cake', 'kue'), F('orange', 'jeruk'), F('carrot', 'wortel'), F('ice cream', 'es krim'), F('watermelon', 'semangka')];
const SEKOLAH = [F('book', 'buku'), F('pencil', 'pensil'), F('bag', 'tas'), F('chair', 'kursi'), F('table', 'meja'), F('ruler', 'penggaris'), F('eraser', 'penghapus'), F('door', 'pintu'), F('clock', 'jam dinding'), F('board', 'papan tulis')];
const KERJA = [F('run', 'berlari'), F('jump', 'melompat'), F('sit', 'duduk'), F('sleep', 'tidur'), F('eat', 'makan'), F('drink', 'minum'), F('read', 'membaca'), F('write', 'menulis'), F('swim', 'berenang'), F('sing', 'bernyanyi')];
const KEGIATAN = [['wake up', 'bangun tidur'], ['take a bath', 'mandi'], ['brush my teeth', 'menyikat gigi'], ['eat breakfast', 'sarapan'], ['go to school', 'pergi ke sekolah'], ['do my homework', 'mengerjakan PR'], ['play football', 'main sepak bola'], ['go to bed', 'pergi tidur']];
const LETAK = [['on', 'di atas'], ['under', 'di bawah'], ['in', 'di dalam'], ['next to', 'di samping']], HL = [['cat', 'kucing'], ['dog', 'anjing'], ['rabbit', 'kelinci'], ['duck', 'bebek']];
const tempat = (l) => (l === 'in' ? 'the box' : 'the table'), tempatId = (l) => (l === 'in' ? 'kotak' : 'meja');
const SEDANG = [['run', 'running', 'berlari', 'He'], ['sit', 'sitting', 'duduk', 'He'], ['eat', 'eating', 'makan', 'He'], ['write', 'writing', 'menulis', 'He'], ['swim', 'swimming', 'berenang', 'He'], ['jump', 'jumping', 'melompat', 'She'], ['sleep', 'sleeping', 'tidur', 'She'], ['drink', 'drinking', 'minum', 'She'], ['read', 'reading', 'membaca', 'She'], ['sing', 'singing', 'bernyanyi', 'She']];
const AN = ['apple', 'egg', 'orange', 'elephant', 'eraser', 'ice cream'], SATU = ['banana', 'carrot', 'cat', 'dog', 'rabbit', 'book', 'pencil', 'bag', 'chair', 'clock', 'ruler', 'cake'];
export const BILANG = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const ID = ['nol', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas', 'dua belas'];
const BENDA = [['apel', 'apples'], ['bola', 'balls'], ['bintang', 'stars'], ['balon', 'balloons']];
const HARI = [['Monday', 'Senin'], ['Tuesday', 'Selasa'], ['Wednesday', 'Rabu'], ['Thursday', 'Kamis'], ['Friday', 'Jumat'], ['Saturday', 'Sabtu'], ['Sunday', 'Minggu']];
const BULAN = [['January', 'Januari'], ['February', 'Februari'], ['March', 'Maret'], ['April', 'April'], ['May', 'Mei'], ['June', 'Juni'], ['July', 'Juli'], ['August', 'Agustus'], ['September', 'September'], ['October', 'Oktober'], ['November', 'November'], ['December', 'Desember']];
// [kelompok, tanya, arti, jawab, arti]. Jawaban yang mirip bentuknya sekelompok, dan baru dicampur di tingkat 3.
const TANYA = [
  ['kabar', 'How are you?', 'Apa kabar?', "I'm fine, thank you.", 'Aku baik, terima kasih.'], ['nama', 'What is your name?', 'Siapa namamu?', 'My name is Siti.', 'Namaku Siti.'], ['umur', 'How old are you?', 'Berapa umurmu?', "I'm nine years old.", 'Umurku sembilan tahun.'],
  ['rumah', 'Where do you live?', 'Di mana kamu tinggal?', 'I live in Bandung.', 'Aku tinggal di Bandung.'], ['its', 'What time is it?', 'Jam berapa sekarang?', "It's seven o'clock.", 'Sekarang jam tujuh.'], ['its', 'What color is it?', 'Apa warnanya?', "It's blue.", 'Warnanya biru.'],
  ['its', 'Where is the cat?', 'Di mana kucingnya?', "It's under the table.", 'Di bawah meja.'], ['ya', 'Can you swim?', 'Bisakah kamu berenang?', 'Yes, I can.', 'Ya, aku bisa.'], ['ya', 'Do you like milk?', 'Apakah kamu suka susu?', 'Yes, I do.', 'Ya, aku suka.'],
  ['punya', 'How many books do you have?', 'Berapa buku yang kamu punya?', 'I have three books.', 'Aku punya tiga buku.'], ['dia', 'Who is she?', 'Siapa dia?', 'She is my sister.', 'Dia saudara perempuanku.'], ['suka', 'What is your hobby?', 'Apa hobimu?', 'My hobby is drawing.', 'Hobiku menggambar.'], ['balas', 'Thank you!', 'Terima kasih!', "You're welcome.", 'Sama-sama.'],
];

// ---- soal kosakata: dengar lalu pilih gambar, lihat gambar lalu pilih kata, huruf yang hilang, arti ----
function soalKata(r, lv, daftar, { tanya, kata = (k) => k, huruf = true, artinya = (a) => a }) {
  const pakai = lv === 1 ? daftar.slice(0, 6) : daftar, [k, arti, g] = ambil(r, pakai), lain = kocok(r, pakai.filter((q) => q[0] !== k)), u = kata(k), p = r();
  const dasar = { ucap: u, jelas: `${u} = ${artinya(arti)}`, bunyiPetunjuk: u, hanya: true, panjang: kata !== KATA_SAJA && u.length > 14 };
  if (lv === 1 || (lv === 2 && p < 0.5)) {
    const q = lain.slice(0, lv === 1 ? 2 : 3);
    return { ...dasar, panjang: false, tanya: 'Dengar, lalu pilih gambarnya.', suara: u, dengar: lv > 1, besar: u, benar: u, salah: q.map((x) => kata(x[0])), lihat: Object.fromEntries([[u, g], ...q.map((x) => [kata(x[0]), x[2]])]), petunjuk: `${u} artinya ${artinya(arti)}.` };
  }
  if (lv === 3 && huruf && p < 0.35 && /^[a-z]{3,}$/.test(k)) {
    const vokal = [...k].map((h, i) => [h, i]).filter(([h]) => 'aiueo'.includes(h)), [h, i] = vokal.length && r() < 0.65 ? ambil(r, vokal) : ambil(r, [...k].map((x, n) => [x, n])), kel = 'aiueo'.includes(h) ? 'aiueo' : 'bcdfghklmnprstw';
    return { ...dasar, panjang: false, tanya: 'Huruf apa yang hilang?', besar: `${k.slice(0, i)}__${k.slice(i + 1)}`, gambar: g, benar: h, salah: kocok(r, [...kel].filter((x) => x !== h)).slice(0, 3), petunjuk: `Ini ${artinya(arti)}. Dengarkan katanya baik-baik.` };
  }
  const pil = { benar: u, salah: lain.slice(0, 3).map((x) => kata(x[0])), petunjuk: `Ini ${artinya(arti)}. Tulisannya mulai dengan "${u.startsWith('I ') ? u.split(' ').slice(0, 2).join(' ') : u[0]}".` };
  if (lv === 3 && p > 0.75) return { ...dasar, ...pil, tanya: `Apa bahasa Inggrisnya "${artinya(arti)}"?`, petunjuk: 'Lihat gambarnya dan dengarkan.', gambarPetunjuk: g };
  return { ...dasar, ...pil, tanya, gambar: g };
}
const KATA_SAJA = (k) => k;
const kosakata = (id, kelas, nama, daftar, tanya) => ({ id, kelas, nama, kamus: daftar.map(([k, a, g]) => ({ k, a, g })), buat: (r, lv) => soalKata(r, lv, daftar, { tanya, kata: KATA_SAJA }) });

export function bacaJam(j, m) { return m === 0 ? `${BILANG[j]} o'clock` : m === 30 ? `half past ${BILANG[j]}` : m === 15 ? `quarter past ${BILANG[j]}` : `quarter to ${BILANG[(j % 12) + 1]}`; }
const jamId = (j, m) => (m === 0 ? `jam ${ID[j]}` : m === 30 ? `setengah ${ID[(j % 12) + 1]}` : m === 15 ? `jam ${ID[j]} lewat seperempat` : `jam ${ID[(j % 12) + 1]} kurang seperempat`);
const urutan = (r, l, [apa, tanya], mundur) => { const i = int(r, 0, l.length - 1), n = l.length, j = (i + (mundur ? n - 1 : 1)) % n, [k, a] = l[i], [b, ab] = l[j]; return { tanya, besar: mundur ? `__ → ${k}` : `${k} → __`, suara: k, benar: b, salah: kocok(r, l.filter((q) => q[0] !== b && q[0] !== k)).slice(0, 3).map((q) => q[0]), hanya: true, ucap: b, jelas: `${b} = ${ab}`, petunjuk: `${k} artinya ${a}. ${mundur ? 'Sebelum' : 'Sesudah'} ${a} adalah ${apa === 'bulan' ? 'bulan ' : ''}${ab}.` }; };
const arti = (r, l, apa) => { const [k, a] = ambil(r, l); return { tanya: `Apa bahasa Inggrisnya ${apa} ${a}?`, benar: k, salah: kocok(r, l.filter((q) => q[0] !== k)).slice(0, 3).map((q) => q[0]), hanya: true, ucap: k, bunyiPetunjuk: k, jelas: `${k} = ${a}`, petunjuk: `Tulisannya mulai dengan "${k.slice(0, 2)}".` }; };

export const TOPIK_INGGRIS = [
  // ---- kelas 1 ----
  kosakata('en-warna', 1, 'Colors (warna)', WARNA, 'Warna apa ini?'),
  { id: 'en-angka', kelas: 1, nama: 'Numbers (angka)', kamus: Array.from({ length: 20 }, (_, i) => ({ k: BILANG[i + 1], a: String(i + 1) })), buat(r, lv) {
    const m = [6, 10, 20][lv - 1], n = int(r, 1, m), lain = beda(r, 4, () => int(r, Math.max(1, n - 5), Math.min(m, n + 5))).filter((q) => q !== n).slice(0, 3), u = BILANG[n], sama = { hanya: true, ucap: u, bunyiPetunjuk: u, jelas: `${u} = ${n}` };
    if (lv === 1 || r() < 0.5) return { ...sama, tanya: 'Dengar, lalu pilih angkanya.', suara: u, dengar: lv > 1, besar: u, benar: n, salah: lain, petunjuk: `Hitung dalam bahasa Inggris: ${BILANG.slice(Math.max(1, n - 2), n + 1).join(', ')}.`, gambarPetunjuk: { j: 'benda', n, b: 'bintang' } };
    const [b, nama] = ambil(r, BENDA); return { ...sama, tanya: n === 1 ? `How many ${nama}?` : `How many ${nama}? (Ada berapa?)`, gambar: { j: 'benda', n, b }, benar: u, salah: lain.map((q) => BILANG[q]), petunjuk: `Ada ${n}. Tulisannya mulai dengan "${u.slice(0, 2)}".` };
  } },
  kosakata('en-hewan', 1, 'Animals (hewan)', HEWAN, 'Hewan apa ini?'),
  // ---- kelas 2 ----
  kosakata('en-keluarga', 2, 'Family (keluarga)', KELUARGA, 'Siapa ini?'),
  kosakata('en-tubuh', 2, 'Body (tubuh)', TUBUH, 'Bagian tubuh apa yang dilingkari?'),
  kosakata('en-makanan', 2, 'Food (makanan)', MAKANAN, 'Makanan atau minuman apa ini?'),
  // ---- kelas 3 ----
  kosakata('en-sekolah', 3, 'School things (benda sekolah)', SEKOLAH, 'Benda apa ini?'),
  kosakata('en-kerja', 3, 'Actions (kata kerja)', KERJA, 'Sedang apa dia?'),
  { id: 'en-letak', kelas: 3, nama: 'Where is it? (letak benda)', kamus: LETAK.map(([k, a]) => ({ k, a, g: foto(`cat ${k}`) })), buat(r, lv) {
    const [h, hid] = ambil(r, HL), [l, lid] = ambil(r, LETAK), lain = LETAK.filter((q) => q[0] !== l).map((q) => q[0]), utuh = (q) => `The ${h} is ${q} ${tempat(q)}.`, jelas = `${l} = ${lid}`;
    const sama = { hanya: true, ucap: utuh(l), jelas };
    if (lv === 1) return { ...sama, tanya: 'Baca dan dengar, lalu pilih gambarnya.', suara: utuh(l), besar: utuh(l), benar: utuh(l), salah: lain.map(utuh), lihat: Object.fromEntries(LETAK.map(([q]) => [utuh(q), foto(`${h} ${q}`)])), bunyiPetunjuk: utuh(l), petunjuk: `${l} artinya ${lid}. Cari ${hid} yang ada ${lid} ${tempatId(l)}.` };
    const petunjuk = `${hid[0].toUpperCase()}${hid.slice(1)}nya ada ${lid} ${tempatId(l)}. ${LETAK.map(([a, b]) => `${a} = ${b}`).join(', ')}.`;
    if (lv === 2) return { ...sama, tanya: 'Lengkapi kalimatnya.', besar: `The ${h} is __ ${tempat(l)}.`, gambar: foto(`${h} ${l}`), benar: l, salah: lain, petunjuk };
    const its = (q) => `It's ${q} ${tempat(q)}.`; return { ...sama, ucap: its(l), tanya: `Where is the ${h}?`, suara: `Where is the ${h}?`, gambar: foto(`${h} ${l}`), benar: its(l), salah: lain.map(its), panjang: true, petunjuk };
  } },
  { id: 'en-kalimat', kelas: 3, nama: 'Sentences (kalimat pendek)', kamus: [{ k: 'I can swim.', a: 'Aku bisa berenang.', g: foto('swim') }, { k: 'He is running.', a: 'Dia (laki-laki) sedang berlari.', g: foto('run') }, { k: 'She is reading.', a: 'Dia (perempuan) sedang membaca.', g: foto('read') }, { k: 'This is a book.', a: 'Ini sebuah buku.', g: foto('book') }, { k: 'This is an apple.', a: 'Ini sebuah apel.', g: foto('apple') }], buat(r, lv) {
    if (lv === 1) { const [k, a, g] = ambil(r, KERJA), s = (q) => `I can ${q}.`; return { tanya: 'Kalimat mana yang cocok?', gambar: g, benar: s(k), salah: kocok(r, KERJA.filter((q) => q[0] !== k)).slice(0, 3).map((q) => s(q[0])), hanya: true, panjang: true, ucap: s(k), bunyiPetunjuk: s(k), jelas: `Aku bisa ${a}.`, petunjuk: `"I can" artinya "aku bisa". Gambar ini: ${a}.` }; }
    if (lv === 2) { const an = r() < 0.5, k = ambil(r, an ? AN : SATU), b = an ? 'an' : 'a'; return { tanya: 'Pilih a atau an.', besar: `This is __ ${k}.`, gambar: foto(k), benar: b, salah: [an ? 'a' : 'an'], hanya: true, ucap: `This is ${b} ${k}.`, jelas: `This is ${b} ${k}.`, petunjuk: 'Pakai "an" kalau katanya diawali bunyi vokal, seperti an apple dan an egg. Selain itu pakai "a".' }; }
    const [k, ing, a, dia] = ambil(r, SEDANG), lain = ambil(r, SEDANG.filter((q) => q[0] !== k)), balik = dia === 'He' ? 'She' : 'He', s = (d, q) => `${d} is ${q}.`; return { tanya: 'Kalimat mana yang cocok?', gambar: foto(k), benar: s(dia, ing), salah: [s(balik, ing), s(dia, lain[1]), s(balik, lain[1])], hanya: true, panjang: true, ucap: s(dia, ing), jelas: `Dia sedang ${a}.`, petunjuk: `He untuk laki-laki, She untuk perempuan. Gambar ini sedang ${a}.` };
  } },
  // ---- kelas 4 ----
  { id: 'en-waktu', kelas: 4, nama: 'Telling time (jam)', kamus: [[3, 0], [3, 30], [3, 15], [3, 45]].map(([j, m]) => ({ k: `It's ${bacaJam(j, m)}.`, a: jamId(j, m), g: { j: 'jam', jam: j, menit: m } })), buat(r, lv) {
    const mm = [[0], [0, 30], [0, 15, 30, 45]][lv - 1], s = (j, m) => `It's ${bacaJam(j, m)}.`, j = int(r, 1, 12), m = lv > 1 && r() < 0.8 ? ambil(r, mm.slice(1)) : 0, geser = (n) => ((j + n + 11) % 12) + 1, g = (a, b) => ({ j: 'jam', jam: a, menit: b });
    const lain = kocok(r, [[geser(1), m], [geser(-1), m], [geser(2), m], ...(lv > 1 ? [[j, m === 0 ? 30 : 0]] : []), ...(lv > 2 ? [[j, (m + 30) % 60]] : [])].filter(([a, b], i, l) => l.findIndex((q) => s(...q) === s(a, b)) === i)).slice(0, 3), b = s(j, m);
    const sama = { benar: b, salah: lain.map((q) => s(...q)), hanya: true, ucap: b, jelas: `${bacaJam(j, m)} = ${jamId(j, m)}`, petunjuk: m === 0 ? `Sekarang ${jamId(j, m)}. o'clock artinya tepat.` : m === 30 ? `half past ${BILANG[j]} artinya jam ${ID[j]} lewat 30 menit, atau ${jamId(j, m)}.` : m === 15 ? 'quarter past artinya lewat 15 menit (seperempat jam).' : 'quarter to artinya kurang 15 menit (seperempat jam) lagi.' };
    if (r() < 0.45) return { ...sama, tanya: 'Dengar, lalu pilih jamnya.', suara: b, dengar: lv > 1, besar: b, bunyiPetunjuk: b, lihat: Object.fromEntries([[b, g(j, m)], ...lain.map((q) => [s(...q), g(...q)])]) };
    return { ...sama, tanya: 'What time is it?', suara: 'What time is it?', gambar: g(j, m), panjang: true };
  } },
  { id: 'en-hari', kelas: 4, nama: 'Days and months (hari dan bulan)', kamus: [...HARI, ...BULAN].map(([k, a]) => ({ k, a })), buat(r, lv) {
    if (lv === 1) return arti(r, HARI, 'hari'); if (lv === 2) return r() < 0.6 ? urutan(r, HARI, ['hari', 'Hari apa sesudahnya?']) : arti(r, BULAN, 'bulan');
    return r() < 0.35 ? urutan(r, HARI, ['hari', 'Hari apa sebelumnya?'], true) : urutan(r, BULAN, ['bulan', 'Bulan apa sesudahnya?']);
  } },
  { id: 'en-kegiatan', kelas: 4, nama: 'Daily activities (kegiatan harian)', kamus: KEGIATAN.map(([k, a]) => ({ k: `I ${k}.`, a: `Aku ${a}.`, g: foto(k) })), buat(r, lv) {
    if (lv === 3 && r() < 0.6) { const [k, a] = ambil(r, KEGIATAN), [v, ...s] = k.split(' '), boleh = { wake: ['brush', 'eat', 'do'], take: ['go', 'eat', 'play'], brush: ['play', 'go', 'wake'], eat: ['go', 'play', 'brush'], go: ['eat', 'brush', 'do'], do: ['go', 'eat', 'play'], play: ['eat', 'brush', 'go'] }[v]; return { tanya: 'Lengkapi kalimatnya.', besar: `I __ ${s.join(' ')}.`, gambar: foto(k), benar: v, salah: boleh, hanya: true, ucap: `I ${k}.`, bunyiPetunjuk: `I ${k}.`, jelas: `Aku ${a}.`, petunjuk: `Kalimatnya: aku ${a}.` }; }
    return soalKata(r, lv, KEGIATAN.map(([k, a]) => [k, a, foto(k)]), { tanya: 'Apa yang dia lakukan?', kata: (k) => `I ${k}.`, huruf: false, artinya: (a) => `aku ${a}` });
  } },
  { id: 'en-tanya', kelas: 4, nama: 'Questions (tanya jawab)', kamus: TANYA.map(([, t, a, j, b]) => ({ k: `${t} ${j}`, a: `${a} ${b}` })), buat(r, lv) {
    const [kel, t, a, j, b] = ambil(r, TANYA), beda1 = kocok(r, TANYA.filter((q) => q[0] !== kel)), sama = kocok(r, TANYA.filter((q) => q[0] === kel && q[1] !== t)), salah = []; // kelompok 'its' cukup diwakili satu
    for (const q of [...(lv === 3 ? sama : []), ...beda1]) if (salah.length < 3) salah.push(q[3]);
    return { tanya: lv === 1 ? `Jawaban mana yang cocok? (${a})` : 'Jawaban mana yang cocok?', besar: t, suara: t, dengar: lv === 3, benar: j, salah, hanya: true, panjang: true, ucap: j, jelas: `${j} = ${b}`, bunyiPetunjuk: t, petunjuk: `${t} artinya "${a}" Jawabannya: "${b}"` };
  } },
];
for (const t of TOPIK_INGGRIS) t.mapel = 'ing';
// Nama hewan yang bisa ditaruh di map (nomor id di src/blok.js).
export const SEBUT = Object.fromEntries([[57, 'cat'], [58, 'dog'], [59, 'cow'], [60, 'chicken'], [61, 'rabbit'], [62, 'elephant'], [63, 'duck']].map(([id, k]) => [id, HEWAN.find((h) => h[0] === k).slice(0, 2)]));
