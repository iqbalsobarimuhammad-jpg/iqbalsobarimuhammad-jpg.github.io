// Tiga slot simpan di HP ini. Simpanan lama selalu disisihkan dulu sebagai cadangan.
import { VERSI, luarBaru, PETAK_DALAM, PETAK_SEMUA, bukaKebunLuar, baru, namaRobot } from './permainan.js';
import { TANAMAN, ALAT, TENAGA_PENUH, AIR_TINGKAT, ALAT_TEMPA, TINGKAT_MAKS, RUTE, UDARA_PENUH, SARING_AWAL, ORANG, HATI, BARANG, HEWAN, IKAN, IKAN_PENUH, PAKAN_PENUH, BAKAR_PENUH, JARAK, MEMUTAR, LAJU, HIJAU_PENUH, TANDON_PENUH, KENYANG_PENUH, ALGA_PENUH, MASAKAN, RUANGAN, PAGI, PINGSAN, MISI, ROBOT } from './data.js';

const AWAL = 'benih.', memori = new Map();
export const SLOT = [1, 2, 3];
export let tetap = true;
try { localStorage.setItem(AWAL + 'tes', '1'); localStorage.removeItem(AWAL + 'tes'); } catch { tetap = false; }
const baca = (n) => (tetap ? localStorage.getItem(AWAL + n) : memori.get(n) ?? null);
const tulis = (n, v) => { if (tetap) localStorage.setItem(AWAL + n, v); else memori.set(n, v); };
const buang = (n) => { if (tetap) localStorage.removeItem(AWAL + n); else memori.delete(n); };

// Naikkan VERSI kalau bentuk simpanan berubah, lalu tambah di sini: PINDAH[1] mengubah versi 1 menjadi 2, dan seterusnya.
const PINDAH = {
  // 2: benih tidak dijual lagi, ada Lab Benih, air kapal terbatas, tanaman bisa mati kering
  1: (d) => ({ ...d, tandon: 36, sintesa: null, misi: Math.min(d.misi || 0, 6), gen: { kenal: [...new Set(['bayam', 'cabai', ...Object.keys(d.benih || {}), ...Object.keys(d.hasil || {}), ...(d.petak || []).map((p) => p?.tanam).filter(Boolean)])], coba: {}, jadi: {} } }),
  // 3: satu benih memberi beberapa buah. Hasil lama dikali jumlah buahnya supaya nilainya tidak turun
  2: (d) => { const kali = (o) => Object.fromEntries(Object.entries(o || {}).filter(([id]) => TANAMAN[id]).map(([id, n]) => [id, n * TANAMAN[id].buah])); return { ...d, hasil: kali(d.hasil), setoran: kali(d.setoran) }; },
  // 4: rasa lapar dan bioreaktor alga, dengan misi makan di urutan pertama
  3: (d) => ({ ...d, kenyang: 70, alga: 3, misi: (d.misi || 0) + 1 }),
  // 5: dapur dan logam. Puing yang sudah dihancurkan sebelum ada logam tetap dihitung
  4: (d) => ({ ...d, masakan: {}, ruang: { dapur: false }, logam: 2 * Math.max(0, 12 - (d.petak || []).filter((p) => p?.isi === 'puing').length) }),
  // 6: bengkel, tingkat alat, drone pemulung
  5: (d) => ({ ...d, ruang: { ...d.ruang, bengkel: false }, tingkat: {}, drone: null }),
  // 7: udara kapal dan ruang oksigen. Udaranya dibuat cukup supaya pemain lama tidak langsung sesak
  6: (d) => ({ ...d, ruang: { ...d.ruang, oksigen: false }, udara: 85, saring: SARING_AWAL }),
  // 8: ruang tidur beku dan penumpang
  7: (d) => ({ ...d, ruang: { ...d.ruang, beku: false }, penumpang: {} }),
  // 9: kandang dan kolam ikan
  8: (d) => ({ ...d, ruang: { ...d.ruang, kandang: false, kolam: false }, pakan: 0, hewan: [], eram: null, sarang: 0, kolam: {} }),
  // 10: anjungan, perjalanan, dan mendarat
  9: (d) => ({ ...d, ruang: { ...d.ruang, anjungan: false }, jalan: { sisa: JARAK, laju: 0, sabuk: false, dengar: 0 }, bakar: 0, mendarat: null, planet: '', hijau: 0 }),
  // 11: berjalan di luar kapal. Yang sudah mendarat langsung dapat kebun luar.
  10: (d) => { const k = { ...d, ruang: { ...d.ruang, teras: false }, luar: luarBaru() }; if (k.mendarat) { k.petak = [...d.petak]; bukaKebunLuar(k); } return k; },
  // 12: robot teman
  11: (d) => ({ ...d, robot: null }),
};

const angka = (v, a, b, bawaan) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : bawaan);
const tasRapi = (o, daftar = TANAMAN) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([id, n]) => Object.hasOwn(daftar, id) && Number.isInteger(n) && n > 0));
function luarRapi(l) {
  const b = luarBaru(), hari = (v) => Math.floor(angka(v, 0, 1e6, 0)); return { bijih: b.bijih.map((_, i) => hari(l?.bijih?.[i])), tanam: (Array.isArray(l?.tanam) ? l.tanam : []).filter((q) => Array.isArray(q) && q.length === 3 && q.every(Number.isFinite)).slice(0, HIJAU_PENUH),
    jeruk: l?.jeruk && Number.isInteger(l.jeruk.siap) ? { hari: hari(l.jeruk.hari), siap: hari(l.jeruk.siap) } : null, sapa: hari(l?.sapa), kenal: hari(l?.kenal), wahana: l?.wahana === true, duduk: hari(l?.duduk) };
}
function robotRapi(r) {
  if (!r || typeof r !== 'object') return null; const tingkat = Math.floor(angka(r.tingkat, 1, ROBOT.length - 1, 1)), bulat = (v, b) => Math.floor(angka(v, 0, b, 0));
  return { nama: namaRobot(typeof r.nama === 'string' ? r.nama : ''), tingkat, baterai: bulat(r.baterai, ROBOT[tingkat].baterai), kerja: r.kerja !== false, bicara: bulat(r.bicara, 1e6), kenal: bulat(r.kenal, 99) };
}
export function rapikan(d) {
  if (!d || typeof d !== 'object' || !Number.isInteger(d.versi)) throw new Error('rusak');
  if (d.versi > VERSI) throw Object.assign(new Error('Simpanan ini dari versi game yang lebih baru.'), { lebihBaru: true });
  while (d.versi < VERSI) { d = PINDAH[d.versi](d); d.versi++; }
  const b = baru({ benih: 1 });
  if (!Array.isArray(d.petak) || d.petak.length !== (Number.isInteger(d.mendarat) && d.mendarat > 0 ? PETAK_SEMUA : PETAK_DALAM)) throw new Error('rusak');
  const tingkat = Object.fromEntries(ALAT_TEMPA.map((a) => [a, Math.floor(angka(d.tingkat?.[a], 1, TINGKAT_MAKS, 1))])), muatAir = AIR_TINGKAT[tingkat.penyiram];
  return {
    ...b, ...d, tingkat, udara: angka(d.udara, 0, UDARA_PENUH, 85), saring: angka(d.saring, 0, 100, SARING_AWAL),
    jalan: { sisa: Math.floor(angka(d.jalan?.sisa, 0, JARAK + MEMUTAR, JARAK)), laju: Math.floor(angka(d.jalan?.laju, 0, LAJU.length - 1, 0)), sabuk: d.jalan?.sabuk === true, dengar: Math.floor(angka(d.jalan?.dengar, 0, 99, 0)) }, bakar: Math.floor(angka(d.bakar, 0, BAKAR_PENUH, 0)), mendarat: Number.isInteger(d.mendarat) && d.mendarat > 0 ? d.mendarat : null, planet: String(d.planet || (d.mendarat ? 'Tunas' : '')).slice(0, 12), hijau: Math.floor(angka(d.hijau, 0, HIJAU_PENUH, 0)),
    luar: luarRapi(d.luar), robot: robotRapi(d.robot),
    pakan: Math.floor(angka(d.pakan, 0, PAKAN_PENUH, 0)), sarang: Math.floor(angka(d.sarang, 0, 16, 0)), eram: Object.hasOwn(HEWAN, d.eram?.jenis) ? { jenis: d.eram.jenis, sisa: Math.floor(angka(d.eram.sisa, 1, 9, 1)) } : null, kolam: Object.fromEntries(Object.keys(IKAN).filter((i) => Number.isInteger(d.kolam?.[i]) && d.kolam[i] >= 0).map((i) => [i, Math.min(IKAN_PENUH, d.kolam[i])])),
    hewan: (Array.isArray(d.hewan) ? d.hewan : []).filter((h) => Object.hasOwn(HEWAN, h?.jenis)).slice(0, 6).map((h) => ({ jenis: h.jenis, nama: String(h.nama || HEWAN[h.jenis].nama).slice(0, 12), umur: angka(h.umur, 0, 1e6, 0), hati: angka(h.hati, 0, 100, 20), elus: angka(h.elus, 0, 1e6, 0), susu: Math.floor(angka(h.susu, 0, 4, 0)) })),
    penumpang: Object.fromEntries(Object.keys(ORANG).filter((id) => d.penumpang?.[id] && typeof d.penumpang[id] === 'object').map((id) => { const o = d.penumpang[id]; return [id, { hati: angka(o.hati, 0, HATI.penuh, 0), bicara: angka(o.bicara, 0, 1e6, 0), hadiah: angka(o.hadiah, 0, 1e6, 0), cerita: Math.floor(angka(o.cerita, 0, 2, 0)) }]; })), drone: Object.hasOwn(RUTE, d.drone) ? d.drone : null, nama: String(d.nama || b.nama).slice(0, 14), rupa: d.rupa === 1 ? 1 : 0,
    hari: Math.floor(angka(d.hari, 1, 1e6, 1)), menit: angka(d.menit, PAGI, PINGSAN - 1, PAGI), tenaga: angka(d.tenaga, 0, TENAGA_PENUH, TENAGA_PENUH),
    kredit: angka(d.kredit, 0, 1e9, 0), pangan: angka(d.pangan, 0, 1e9, 0), air: Math.floor(angka(d.air, 0, muatAir, muatAir)), tandon: angka(d.tandon, 0, TANDON_PENUH, 36), kenyang: angka(d.kenyang, 0, KENYANG_PENUH, 70), alga: Math.floor(angka(d.alga, 0, ALGA_PENUH, 1)), misi: Math.floor(angka(d.misi, 0, MISI.length, 0)),
    sintesa: TANAMAN[d.sintesa?.a] && TANAMAN[d.sintesa?.b] ? { a: d.sintesa.a, b: d.sintesa.b } : null,
    gen: { kenal: [...new Set(['bayam', 'cabai', ...(Array.isArray(d.gen?.kenal) ? d.gen.kenal : [])])].filter((t) => TANAMAN[t]), coba: { ...d.gen?.coba }, jadi: { ...d.gen?.jadi } },
    alat: ALAT[d.alat] ? d.alat : 'tangan', benihPilih: TANAMAN[d.benihPilih] ? d.benihPilih : 'bayam',
    benih: tasRapi(d.benih), hasil: tasRapi(d.hasil, BARANG), masakan: tasRapi(d.masakan, MASAKAN), logam: Math.floor(angka(d.logam, 0, 1e6, 0)), ruang: Object.fromEntries(Object.keys(RUANGAN).map((r) => [r, d.ruang?.[r] === true])), setoran: tasRapi(d.setoran, BARANG), hitung: { ...(d.hitung || {}) },
    petak: d.petak.map((p) => { const t = TANAMAN[p?.tanam] ? p.tanam : null; return { isi: ['puing', 'semak'].includes(p?.isi) ? p.isi : null, olah: !!p?.olah, basah: !!p?.basah, tanam: t, umur: angka(p?.umur, 0, 99, 0), siap: !!(t && p.siap), layu: !!(t && p.layu), haus: angka(p?.haus, 0, 9, 0) }; }),
  };
}

// false kalau gagal, misalnya memori HP penuh
export function simpan(slot, k) {
  try {
    const isi = JSON.stringify({ ...k, waktu: Date.now() }), lama = baca('slot' + slot);
    if (lama) { try { rapikan(JSON.parse(lama)); tulis('cadang' + slot, lama); } catch { /* yang rusak tidak menimpa cadangan */ } }
    tulis('slot' + slot, isi); return true;
  } catch { return false; }
}
// { k } | { k, cadangan: true } | { kosong } | { rusak, pesan }
export function muat(slot) {
  const ada = ['slot', 'cadang'].map((n) => baca(n + slot)); if (!ada[0] && !ada[1]) return { kosong: true };
  for (const [i, isi] of ada.entries()) if (isi) try { const k = rapikan(JSON.parse(isi)); return i ? { k, cadangan: true } : { k }; } catch (e) { if (e.lebihBaru) return { rusak: true, pesan: e.message }; }
  return { rusak: true, pesan: 'Simpanan ini rusak dan tidak bisa dibuka.' };
}
export function hapus(slot) { buang('slot' + slot); buang('cadang' + slot); }

export const setelan = (() => { try { return { suara: true, musik: true, ...JSON.parse(baca('setelan')) }; } catch { return { suara: true, musik: true }; } })();
export function simpanSetelan() { try { tulis('setelan', JSON.stringify(setelan)); } catch { /* tidak apa-apa */ } }
