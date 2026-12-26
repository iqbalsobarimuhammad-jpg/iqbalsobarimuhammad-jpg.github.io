// Simpanan di HP. Yang rusak atau tidak dikenal diganti nilai awal, jadi game selalu bisa dibuka.
const KUNCI = 'warungcilik', bulat = (v, a, b, x) => (Number.isSafeInteger(v) && v >= a && v <= b ? v : x);
export function rapikan(d) {
  if (!d || typeof d !== 'object') d = {};
  const j = d.jalan, hari = bulat(d.hari, 1, 99999, 1);
  return {
    v: 1, kelas: bulat(d.kelas, 1, 2, 0), hari, uang: bulat(d.uang, 0, 1e12, 0), benih: bulat(d.benih, 1, 0xffffffff, 0) || 1 + Math.floor(Math.random() * 0xfffffffe), bisu: d.bisu === true,
    // hari yang belum selesai: pembeli ke berapa, uang masuk, tip, dan yang langsung tepat
    jalan: j && typeof j === 'object' && bulat(j.ke, 1, 4, 0) ? { ke: j.ke, masuk: bulat(j.masuk, 0, 1e9, 0), tip: bulat(j.tip, 0, 1e9, 0), tepat: bulat(j.tepat, 0, j.ke, 0) } : null,
  };
}
export function baca() { let d = null; try { d = JSON.parse(localStorage.getItem(KUNCI)); } catch { /* rusak atau dilarang */ } return rapikan(d); }
export function tulis(d) { try { localStorage.setItem(KUNCI, JSON.stringify(d)); return true; } catch { return false; } }
