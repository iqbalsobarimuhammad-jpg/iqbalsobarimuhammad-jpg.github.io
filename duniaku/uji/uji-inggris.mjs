// Tes soal bahasa Inggris: kunci jawabannya ditulis ulang di sini, terpisah dari src/soal-inggris.js.   node uji/uji-inggris.mjs
import assert from 'node:assert/strict'; import { TOPIK, KELAS, buatSoal, Pelajaran, acak } from '../src/soal.js'; import { SEBUT } from '../src/soal-inggris.js'; import { TIPE } from '../src/blok.js';
let gagal = 0; const uji = (nama, f) => { try { f(); console.log('ok  ' + nama); } catch (e) { gagal++; console.log('GAGAL ' + nama + ': ' + e.message.split('\n').slice(0, 8).join(' ')); } };
const ING = TOPIK.filter((t) => t.mapel === 'ing');
const ARTI = Object.fromEntries('red merah|blue biru|yellow kuning|green hijau|black hitam|white putih|purple ungu|pink merah muda|brown cokelat|cat kucing|dog anjing|cow sapi|chicken ayam|fish ikan|bird burung|rabbit kelinci|duck bebek|elephant gajah|frog katak|lion singa|sheep domba|father ayah|mother ibu|brother saudara laki-laki|sister saudara perempuan|grandfather kakek|grandmother nenek|eye mata|nose hidung|ear telinga|mouth mulut|hand tangan|foot kaki|hair rambut|stomach perut|apple apel|banana pisang|egg telur|milk susu|rice nasi|water air|bread roti|cake kue|carrot wortel|watermelon semangka|book buku|pencil pensil|bag tas|chair kursi|table meja|ruler penggaris|eraser penghapus|door pintu|clock jam dinding|board papan tulis|run berlari|jump melompat|sit duduk|sleep tidur|eat makan|drink minum|read membaca|write menulis|swim berenang|sing bernyanyi|Monday Senin|Tuesday Selasa|Wednesday Rabu|Thursday Kamis|Friday Jumat|Saturday Sabtu|Sunday Minggu|January Januari|February Februari|March Maret|April April|May Mei|June Juni|July Juli|August Agustus|September September|October Oktober|November November|December Desember'.split('|').map((q) => [q.split(' ')[0], q.slice(q.indexOf(' ') + 1)]));
Object.assign(ARTI, { 'ice cream': 'es krim', 'I wake up.': 'aku bangun tidur', 'I take a bath.': 'aku mandi', 'I brush my teeth.': 'aku menyikat gigi', 'I eat breakfast.': 'aku sarapan', 'I go to school.': 'aku pergi ke sekolah', 'I do my homework.': 'aku mengerjakan PR', 'I play football.': 'aku main sepak bola', 'I go to bed.': 'aku pergi tidur' });
const CAT = { '#f04438': 'red', '#2f74f2': 'blue', '#ffd02e': 'yellow', '#35b24a': 'green', '#20242e': 'black', '#ffffff': 'white', '#ff8a1f': 'orange', '#8a55ee': 'purple', '#ff9ccb': 'pink', '#8a5230': 'brown' };
const N = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ');
const JAM = (j, m) => ({ 0: `${N[j]} o'clock`, 15: `quarter past ${N[j]}`, 30: `half past ${N[j]}`, 45: `quarter to ${N[j === 12 ? 1 : j + 1]}` })[m];
const JAWAB = { 'How are you?': "I'm fine, thank you.", 'What is your name?': 'My name is Siti.', 'How old are you?': "I'm nine years old.", 'Where do you live?': 'I live in Bandung.', 'What time is it?': "It's seven o'clock.", 'What color is it?': "It's blue.", 'Where is the cat?': "It's under the table.", 'Can you swim?': 'Yes, I can.', 'Do you like milk?': 'Yes, I do.', 'How many books do you have?': 'I have three books.', 'Who is she?': 'She is my sister.', 'What is your hobby?': 'My hobby is drawing.', 'Thank you!': "You're welcome." };
const PRIA = ['run', 'sit', 'eat', 'write', 'swim'], URUT = [['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']];
const dasar = (v) => { const a = v.replace(/ing$/, ''); return { runn: 'run', sitt: 'sit', swimm: 'swim', writ: 'write' }[a] || a; };
const nama = (g, id) => (g.j === 'warna' ? CAT[g.w] : g.j === 'jam' ? `It's ${JAM(g.jam, g.menit)}.` : id === 'en-kegiatan' ? `I ${g.k}.` : g.k), seh = (id, k) => (id === 'en-warna' && k === 'orange' ? 'oranye' : id === 'en-makanan' && k === 'orange' ? 'jeruk' : ARTI[k]);
// Jawaban yang benar dihitung hanya dari yang terlihat atau terdengar oleh anak.
function kunci(s) {
  const cocok = (f) => { const l = s.pilihan.filter(f); assert.equal(l.length, 1, `harus ada tepat satu jawaban benar: ${l}`); return l[0]; };
  const letak = (q) => { const [, h, l] = q.match(/^(\w+) (.+)$/); return [h, l, l === 'in' ? 'the box' : 'the table']; };
  if (s.lihat) return cocok((p) => { const g = s.lihat[p]; if (s.id === 'en-letak') { const [h, l, t] = letak(g.k); return `The ${h} is ${l} ${t}.` === s.suara; } return nama(g, s.id) === s.suara; });
  if (s.besar?.includes('→')) { const [a, b] = s.besar.split(' → '), l = URUT.find((q) => q.includes(a) || q.includes(b)); return cocok((p) => (a === '__' ? l[(l.indexOf(p) + 1) % l.length] === b : l[(l.indexOf(a) + 1) % l.length] === p)); }
  if (s.id === 'en-angka') return s.gambar ? cocok((p) => p === N[s.gambar.n]) : cocok((p) => N[+p] === s.suara);
  if (s.id === 'en-tanya') return cocok((p) => p === JAWAB[s.besar]);
  if (s.id === 'en-waktu') return cocok((p) => p === nama(s.gambar));
  if (/a atau an/.test(s.tanya)) return cocok((p) => p === (/^[aeiou]/.test(s.gambar.k) ? 'an' : 'a'));
  if (s.id === 'en-letak') { const [h, l, t] = letak(s.gambar.k); return s.besar ? cocok((p) => s.besar.replace('__', p) === `The ${h} is ${l} ${t}.`) : cocok((p) => p === `It's ${l} ${t}.` && s.tanya === `Where is the ${h}?`); }
  if (s.id === 'en-kalimat') return cocok((p) => { const [, d, v] = p.match(/^(I can|He is|She is) (\w+)\.$/); return d === 'I can' ? v === s.gambar.k : dasar(v) === s.gambar.k && (d === 'He is') === PRIA.includes(s.gambar.k); });
  if (s.besar) { const utuh = nama(s.gambar, s.id); return cocok((p) => s.besar.replace('__', p) === utuh); }
  if (s.gambar) return cocok((p) => p === nama(s.gambar, s.id));
  const cari = s.tanya.match(/Inggrisnya "(.+)"\?$/)?.[1] || s.tanya.match(/Inggrisnya (?:hari|bulan) (.+)\?$/)[1]; return cocok((p) => seh(s.id, p) === cari);
}
for (const t of ING) for (const lv of [1, 2, 3]) uji(`${t.id} tingkat ${lv}`, () => {
  const r = acak(lv * 1000 + t.id.length), lihat = new Set(), benar = new Set();
  for (let i = 0; i < 3000; i++) {
    const s = buatSoal(t.id, lv, Math.floor(r() * 2 ** 32)), ket = JSON.stringify(s); lihat.add(JSON.stringify([s.tanya, s.besar, s.gambar, s.benar])); benar.add(s.benar);
    try { assert.equal(kunci(s), s.benar); } catch (e) { throw new Error(e.message + ' ' + ket); }
    assert.equal(new Set(s.pilihan).size, s.pilihan.length, ket); assert.ok(s.pilihan.length === 4 || (s.pilihan.length === 3 && lv === 1) || (s.pilihan.length === 2 && /a atau an/.test(s.tanya)), ket);
    assert.ok(!/undefined|NaN|null/.test(ket), ket); assert.ok(s.ucap && s.jelas && s.petunjuk.length > 8 && s.tanya.length < 90, ket); if (s.dengar) assert.ok(s.suara && s.besar, 'tanpa suara harus bisa dibaca ' + ket);
    if (lv === 1) assert.ok(!s.dengar, 'tingkat 1 selalu ada tulisannya'); if (s.lihat) assert.deepEqual(Object.keys(s.lihat).sort(), [...s.pilihan].sort(), ket);
    if (s.gambar || s.lihat) for (const g of [s.gambar, ...Object.values(s.lihat || {})]) if (g?.j === 'warna') assert.ok(CAT[g.w], ket);
  }
  assert.ok(lihat.size >= 6 && benar.size >= 2, `variasi ${lihat.size}/${benar.size}`);
});
uji('kamus lengkap dan artinya benar', () => { for (const t of ING) { assert.ok(t.kamus.length >= 4 && t.kamus.every((q) => q.k && q.a), t.id); if (['en-waktu', 'en-letak', 'en-kalimat', 'en-tanya', 'en-angka', 'en-kegiatan'].includes(t.id)) continue; for (const q of t.kamus) assert.equal(q.a, seh(t.id, q.k), q.k); } });
uji('tiap kelas punya topik, naik dan turun tingkat', () => { for (const kelas of KELAS) { const l = ING.filter((t) => t.kelas === kelas); assert.ok(l.length >= 3); const r = acak(kelas), p = new Pelajaran({ kelas }); for (let i = 0; i < 90; i++) p.catat(p.soal(r, 'ing'), 0); assert.ok(l.every((t) => p.keadaan(t.id)[0] === 3)); for (let i = 0; i < 120; i++) p.catat(p.soal(r, 'ing'), 1); assert.ok(l.every((t) => p.keadaan(t.id)[0] === 1)); } });
uji('hewan di map menyebut nama yang benar', () => { for (const [id, [k, a]] of Object.entries(SEBUT)) { assert.equal(TIPE[id].nama.toLowerCase(), a); assert.equal(ARTI[k], a); } });
console.log(gagal ? `${gagal} tes gagal.` : 'Semua lolos.'); process.exitCode = gagal ? 1 : 0;
