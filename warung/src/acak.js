// Pengacak kecil yang dipakai semua pembuat soal. Benih sama, hasil sama.
export function acak(benih) { // mulberry32
  let a = benih >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const int = (r, a, b) => a + Math.floor(r() * (b - a + 1));
export const ambil = (r, l) => l[int(r, 0, l.length - 1)];
export const kocok = (r, l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = int(r, 0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const beda = (r, n, f) => { const s = new Set(); for (let i = 0; s.size < n && i < 500; i++) s.add(f()); return [...s]; };
