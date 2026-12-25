// Penyimpanan map di HP ini. Kalau penyimpanan diblokir, map ditahan di memori dan pemain diberi tahu.
import { Dunia } from './dunia.js';

const AWAL = 'duniaku.', DAFTAR = 'daftar', PETA = 'peta.', FOTO = 'foto.', AKUN = 'akun', HAPUSAN = 'hapusan';
const memori = new Map();
export let tetap = true;
try { localStorage.setItem(AWAL + 'tes', '1'); localStorage.removeItem(AWAL + 'tes'); } catch { tetap = false; }

const baca = (k) => (tetap ? localStorage.getItem(AWAL + k) : memori.get(k) ?? null);
const tulis = (k, v) => { if (tetap) localStorage.setItem(AWAL + k, v); else memori.set(k, v); };
const buang = (k) => { if (tetap) localStorage.removeItem(AWAL + k); else memori.delete(k); };
const json = (k) => { try { return JSON.parse(baca(k)); } catch { return null; } };

export function daftarMap() {
  let d = json(DAFTAR);
  if (!Array.isArray(d)) { // daftar hilang/rusak: susun ulang dari map yang masih ada
    d = [];
    if (tetap) for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i); if (!k.startsWith(AWAL + PETA)) continue;
      const id = k.slice((AWAL + PETA).length), m = json(PETA + id); if (m) d.push({ id, nama: String(m.nama || 'Map'), t: 0 });
    }
  }
  return d.filter((m) => m && typeof m.id === 'string').sort((a, b) => (b.t || 0) - (a.t || 0));
}
const idBaru = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// Mengembalikan false kalau gagal (misalnya memori penuh). Map lama tidak rusak karena ditulis utuh sekali jalan.
export function simpanMap(dunia, foto, tambahan = {}) {
  try {
    if (!dunia.id) dunia.id = idBaru();
    tulis(PETA + dunia.id, JSON.stringify(dunia.keData()));
    const d = daftarMap(), lama = d.find((m) => m.id === dunia.id) || { id: dunia.id };
    tulis(DAFTAR, JSON.stringify([{ ...lama, nama: dunia.nama, t: Date.now(), ...tambahan }, ...d.filter((m) => m.id !== dunia.id)]));
  } catch { return false; }
  if (foto) try { tulis(FOTO + dunia.id, foto); } catch { /* foto tidak wajib */ }
  return true;
}
export function bukaMap(id) { const d = Dunia.dariData(json(PETA + id)); d.id = id; return d; }
export const fotoMap = (id) => baca(FOTO + id);
// dariAwan: dihapus karena sudah dihapus di HP lain, jadi tidak perlu dilaporkan lagi.
export function hapusMap(id, dariAwan) {
  const w = daftarMap().find((m) => m.id === id)?.awan;
  if (w && !dariAwan) try { tulis(HAPUSAN, JSON.stringify([...hapusan(), { id, a: w.a, rev: w.rev }].slice(-200))); } catch { /* paling buruk map ini muncul lagi */ }
  try { tulis(DAFTAR, JSON.stringify(daftarMap().filter((m) => m.id !== id))); } catch { /* lanjut hapus */ }
  buang(PETA + id); buang(FOTO + id);
}
export function catatRekor(id, detik) {
  const d = daftarMap(), m = d.find((q) => q.id === id); if (!m) return false;
  if (m.terbaik && m.terbaik <= detik) return false;
  m.terbaik = detik; try { tulis(DAFTAR, JSON.stringify(d)); } catch { /* rekor tidak wajib */ }
  return true;
}
export const setelan = json('setelan') || {};
export function simpanSetelan() { try { tulis('setelan', JSON.stringify(setelan)); } catch { /* tidak apa-apa */ } }

// ---- untuk akun.js ----
const hapusan = () => { const h = json(HAPUSAN); return Array.isArray(h) ? h : []; };
export const hapusanAwan = (a) => hapusan().filter((h) => h.a === a);
export function hapusanBeres(id) { try { tulis(HAPUSAN, JSON.stringify(hapusan().filter((h) => h.id !== id))); } catch { /* dicoba lagi nanti */ } }
export const bacaAkun = () => { const a = json(AKUN); return a && typeof a.token === 'string' ? a : null; };
export function tulisAkun(a) { try { if (a) tulis(AKUN, JSON.stringify(a)); else buang(AKUN); } catch { /* masuk lagi lain kali */ } }
export const dataMap = (id) => baca(PETA + id);
const ubahDaftar = (f) => { try { tulis(DAFTAR, JSON.stringify(f(daftarMap()))); return true; } catch { return false; } };
export const tandaiAwan = (id, awan) => ubahDaftar((d) => d.map((m) => (m.id === id ? { ...m, awan } : m)));
export const lepasAwan = (a) => ubahDaftar((d) => d.map((m) => { if (m.awan?.a !== a) return m; const { awan, ...sisa } = m; return sisa; }));
export function pasangMap({ id, nama, t, terbaik, data, foto, awan }) {
  const lama = baca(PETA + id);
  try { tulis(PETA + id, data); } catch { return false; }
  if (!ubahDaftar((d) => [{ id, nama, t, terbaik: terbaik ?? undefined, awan }, ...d.filter((m) => m.id !== id)])) { try { if (lama === null) buang(PETA + id); else tulis(PETA + id, lama); } catch { /* sudah penuh */ } return false; }
  try { if (foto) tulis(FOTO + id, foto); } catch { /* foto tidak wajib */ }
  return true;
}
export function salinMap(id, nama) {
  const baru = idBaru(), m = daftarMap().find((q) => q.id === id); if (!m) return false;
  return pasangMap({ id: baru, nama, t: Date.now(), terbaik: m.terbaik, data: JSON.stringify({ ...json(PETA + id), nama }), foto: baca(FOTO + id) });
}
