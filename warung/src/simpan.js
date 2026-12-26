// Simpanan di HP. Yang rusak atau tidak dikenal diganti nilai awal, jadi game selalu bisa dibuka.
// Selalu ada dua salinan: kalau yang utama tidak terbaca, cadangan dipakai. Kode simpanan dipakai untuk pindah HP.
import { TOKO, MENU, kenalan, SEHARI, SEHARI_RAMAI } from './warung.js';
import { rapikanRumah } from './omah.js';
// Huruf, angka, dan spasi saja, jadi aman ditampilkan apa adanya walau datang dari HP lain.
export const rapikanPanggilan = (n) => (typeof n === 'string' ? n.replace(/[^\p{L}\p{N} ]/gu, '').replace(/ +/g, ' ').trim().slice(0, 10).trim() : '');
const KUNCI = 'warungcilik', CADANGAN = 'warungcilik.cadangan', bulat = (v, a, b, x) => (Number.isSafeInteger(v) && v >= a && v <= b ? v : x), saring = (l, boleh) => [...new Set(Array.isArray(l) ? l.filter((x) => boleh.includes(x)) : [])];
const KENAL = [...new Set(Object.keys(MENU).map(kenalan))], objek = (d) => !!d && typeof d === 'object' && !Array.isArray(d);
export function rapikan(d) {
  if (!objek(d)) d = {};
  const j = d.jalan, hari = bulat(d.hari, 1, 99999, 1), lama = !Array.isArray(d.kenal); // simpanan fase 1 belum mencatat makanan yang dikenal
  return {
    v: 1, kelas: bulat(d.kelas, 1, 4, 0), hari, uang: bulat(d.uang, 0, 1e12, 0), benih: bulat(d.benih, 1, 0xffffffff, 0) || 1 + Math.floor(Math.random() * 0xfffffffe), bisu: d.bisu === true, tanpaMusik: d.tanpaMusik === true, ramai: d.ramai === true,
    nama: rapikanPanggilan(d.nama), bareng: bulat(d.bareng, 0, 99999, 0), // main bareng: nama panggilan, dan berapa hari yang sudah selesai
    punya: saring(d.punya, TOKO.map((t) => t.id)), kenal: lama ? KENAL.slice(0, hari > 2 ? 3 : hari > 1 ? 2 : 0) : saring(d.kenal, KENAL), rumah: rapikanRumah(d.rumah),
    // hari yang belum selesai: pembeli ke berapa, uang masuk, tip, yang langsung tepat, dan modal
    jalan: objek(j) && bulat(j.ke, 1, (d.ramai === true ? SEHARI_RAMAI : SEHARI) - 1, 0) ? { ke: j.ke, masuk: bulat(j.masuk, 0, 1e9, 0), tip: bulat(j.tip, 0, 1e9, 0), tepat: bulat(j.tepat, 0, j.ke, 0), modal: bulat(j.modal, 0, 1e9, 0) } : null,
  };
}
export function beli(d, id) { // mengubah simpanan; false kalau sudah punya atau uangnya kurang
  const t = TOKO.find((x) => x.id === id); if (!t || d.punya.includes(id) || d.uang < t.harga) return false; d.uang -= t.harga; d.punya.push(id); return true;
}
const urai = (s) => { try { const d = JSON.parse(s); return objek(d) ? d : null; } catch { return null; } };
export function baca(toko = localStorage) { let d = null; try { d = urai(toko.getItem(KUNCI)) || urai(toko.getItem(CADANGAN)); } catch { /* penyimpanan dilarang */ } return rapikan(d); }
export function tulis(d, toko = localStorage) {
  try { const lama = toko.getItem(KUNCI); if (urai(lama)) toko.setItem(CADANGAN, lama); toko.setItem(KUNCI, JSON.stringify(d)); return true; } catch { return false; }
}
// ---- kode simpanan: huruf dan angka saja, dengan tanda periksa di depan supaya salah salin ketahuan ----
const periksa = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return h.toString(36).padStart(7, '0'); };
export function keKode(d) { const { bisu, tanpaMusik, ...isi } = d, s = btoa(JSON.stringify(isi)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); return 'WC1' + periksa(s) + s; }
export function dariKode(t) { // null kalau bukan kode Warung Cilik atau ada yang salah salin
  const m = /^WC1([0-9a-z]{7})([\w-]+)$/.exec(String(t).replace(/\s+/g, '')); if (!m || periksa(m[2]) !== m[1]) return null;
  try { const d = urai(atob(m[2].replace(/-/g, '+').replace(/_/g, '/'))); return d && d.kelas ? rapikan(d) : null; } catch { return null; }
}
