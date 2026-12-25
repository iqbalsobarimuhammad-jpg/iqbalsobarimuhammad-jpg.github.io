// Data satu map: petak 64 x 32 x 64. Tidak bergantung ke gambar, jadi bisa dites dan nanti dikirim ke HP lain.
import { TIPE, KOTAK, PILIH, putarTitik } from './blok.js';
import { rapikanAturan } from './aturan.js';

export const UK = 64;  // panjang dan lebar
export const TG = 32;  // tinggi
export const VERSI = 5; // 1: balok saja, 2: + aturan JIKA-MAKA, 3: + gerbang dan peti soal, 4: + gerbang ABC, peti ABC, hewan, 5: + isi istana
const JUMLAH = UK * UK * TG;
export const LANGIT = ['siang', 'sore', 'malam'];
export const LAGU = { padang: 'Santai', pulau: 'Pantai', inggris: 'Riang', menara: 'Menara', istana: 'Kerajaan', angka: 'Petualang', koin: 'Istana', parkour: 'Semangat', balap: 'Ngebut', kejar: 'Kabur', tanpa: 'Tanpa lagu' };

// Satu sel = tipe (7 bit) | warna (4 bit) | putaran (2 bit)
export const buatSel = (tipe, warna = 0, rot = 0) => tipe | (warna << 7) | (rot << 11);
export const tipeSel = (v) => v & 127;
export const warnaSel = (v) => (v >> 7) & 15;
export const rotSel = (v) => (v >> 11) & 3;

export const idx = (x, y, z) => x + z * UK + y * UK * UK;
export const diDalam = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < UK && y < TG && z < UK;
export const posisi = (i) => [i % UK, Math.floor(i / (UK * UK)), Math.floor(i / UK) % UK];

export class Dunia {
  constructor(nama = 'Map baru') {
    this.id = null;
    this.nama = nama;
    this.langit = 'siang';
    this.lagu = 'padang';
    this.aturan = [];
    this.sel = new Uint16Array(JUMLAH);
  }
  get(x, y, z) { return diDalam(x, y, z) ? this.sel[idx(x, y, z)] : 0; }
  set(x, y, z, v) { if (diDalam(x, y, z)) this.sel[idx(x, y, z)] = v; }
  isi(x0, y0, z0, x1, y1, z1, v) {
    for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) this.set(x, y, z, v);
  }
  hitung(tipe) {
    let n = 0;
    for (let i = 0; i < JUMLAH; i++) if ((this.sel[i] & 127) === tipe) n++;
    return n;
  }
  cari(tipe) {
    for (let i = 0; i < JUMLAH; i++) if ((this.sel[i] & 127) === tipe) return i;
    return -1;
  }
  // Map lama belum menyimpan lagu, jadi dipilihkan dari isinya. Hasilnya sama di semua HP.
  tebakLagu() {
    const n = new Uint32Array(128); for (let i = 0; i < JUMLAH; i++) n[this.sel[i] & 127]++;
    return n[55] || n[56] ? 'inggris' : n[53] || n[54] ? 'angka' : n[51] > 3 ? 'balap' : n[47] && !n[41] ? 'kejar' : n[44] > 40 ? 'parkour' : n[43] >= 12 ? 'koin' : n[9] > 300 ? 'pulau' : 'padang';
  }
  // Warna apa saja yang dipakai benda ini di map (untuk pilihan di aturan).
  warnaDipakai(tipe) {
    const w = new Set();
    for (let i = 0; i < JUMLAH; i++) if ((this.sel[i] & 127) === tipe) w.add(warnaSel(this.sel[i]));
    return [...w].sort((a, b) => a - b);
  }
  // Tempat muncul: benda "Mulai", atau permukaan di tengah map.
  mulai() {
    const i = this.cari(40);
    if (i >= 0) { const [x, y, z] = posisi(i); return { x: x + 0.5, y: y + 0.12, z: z + 0.5, rot: rotSel(this.sel[i]) }; }
    const c = UK / 2;
    let y = TG - 1;
    while (y > 0 && !this.get(c, y, c)) y--;
    return { x: c + 0.5, y: y + 1.01, z: c + 0.5, rot: 0 };
  }

  // ---- simpan / muat ----
  // Sel yang sama berurutan diringkas (nilai, jumlah), lalu jadi teks base64.
  keData() {
    const b = [];
    const tulis = (n) => { while (n > 127) { b.push((n & 127) | 128); n >>>= 7; } b.push(n); };
    for (let i = 0; i < JUMLAH;) {
      const v = this.sel[i];
      let j = i + 1;
      while (j < JUMLAH && this.sel[j] === v) j++;
      tulis(v); tulis(j - i);
      i = j;
    }
    let s = '';
    for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.slice(i, i + 8192));
    // Map ditulis dengan versi serendah mungkin, supaya bisa dibuka aplikasi yang belum diperbarui.
    const v = this.sel.some((s) => (s & 127) >= 30 && (s & 127) <= 37) ? 5 : this.sel.some((s) => (s & 127) >= 55) ? 4 : this.hitung(53) || this.hitung(54) || this.aturan.some((a) => a.jika.t === 'jawab' || a.jika.t === 'peti') ? 3 : 2;
    return { v, nama: this.nama, langit: this.langit, lagu: this.lagu, uk: [UK, TG], aturan: this.aturan, sel: btoa(s) };
  }
  // Data bisa datang dari orang lain (kode map), jadi semuanya diperiksa. Gagal = lempar Error.
  static dariData(d) {
    if (!d || typeof d !== 'object') throw new Error('Data map rusak');
    if (!(d.v >= 1)) throw new Error('Data map rusak');
    if (d.v > VERSI) throw new Error('Map ini dibuat di versi yang lebih baru');
    if (!Array.isArray(d.uk) || d.uk[0] !== UK || d.uk[1] !== TG || typeof d.sel !== 'string') throw new Error('Data map rusak');
    const w = new Dunia(rapikanNama(d.nama));
    w.langit = LANGIT.includes(d.langit) ? d.langit : 'siang';
    w.aturan = rapikanAturan(d.aturan); // map versi 1 belum punya aturan
    let s;
    try { s = atob(d.sel); } catch { throw new Error('Data map rusak'); }
    let p = 0;
    const baca = () => {
      let n = 0, g = 0, c;
      do {
        if (p >= s.length || g > 21) throw new Error('Data map rusak');
        c = s.charCodeAt(p++); n |= (c & 127) << g; g += 7;
      } while (c & 128);
      return n;
    };
    let i = 0;
    while (i < JUMLAH) {
      const v = baca(), n = baca();
      if (n < 1 || i + n > JUMLAH) throw new Error('Data map rusak');
      const aman = v < 8192 && TIPE[v & 127] ? v : 0; // benda tak dikenal jadi kosong
      w.sel.fill(aman, i, i + n);
      i += n;
    }
    // Batas jumlah tetap berlaku untuk map kiriman.
    const n = {};
    for (let k = 0; k < JUMLAH; k++) {
      const t = TIPE[w.sel[k] & 127];
      if (!t || !(t.maks || t.tunggal)) continue;
      n[t.id] = (n[t.id] || 0) + 1;
      if (n[t.id] > (t.tunggal ? 1 : t.maks)) w.sel[k] = 0;
    }
    w.lagu = Object.hasOwn(LAGU, d.lagu) ? d.lagu : w.tebakLagu();
    return w;
  }
  keKode() { return 'DK1.' + btoa(unescape(encodeURIComponent(JSON.stringify(this.keData())))); }
  static dariKode(teks) {
    const k = String(teks).replace(/\s+/g, '');
    if (!k.startsWith('DK1.')) throw new Error('Ini bukan kode map DuniaKu');
    let d;
    try { d = JSON.parse(decodeURIComponent(escape(atob(k.slice(4))))); } catch { throw new Error('Kode map tidak lengkap'); }
    return Dunia.dariData(d);
  }
}
export const rapikanNama = (n) => String(n ?? '').replace(/\s+/g, ' ').trim().slice(0, 24) || 'Tanpa nama';

// ---- tembak garis: benda apa yang kena sentuhan / menghalangi kamera ----
function kenaKotak(o, d, x, y, z, k) {
  let t0 = 0, t1 = Infinity, sumbu = -1, tanda = 0;
  const m = [x, y, z];
  for (let a = 0; a < 3; a++) {
    const lo = m[a] + k[a] - o[a], hi = m[a] + k[a + 3] - o[a];
    if (Math.abs(d[a]) < 1e-9) { if (lo > 0 || hi < 0) return null; continue; }
    let p = lo / d[a], q = hi / d[a], s = -1;
    if (p > q) { [p, q] = [q, p]; s = 1; }
    if (p > t0) { t0 = p; sumbu = a; tanda = s; }
    if (q < t1) t1 = q;
    if (t0 > t1) return null;
  }
  if (sumbu < 0) return null; // mulai dari dalam kotak
  const n = [0, 0, 0]; n[sumbu] = tanda;
  return { jarak: t0, n };
}
// saring(tipe) -> false berarti dilewati
export function sinar(dunia, o, d, maks, saring) {
  let x = Math.floor(o[0]), y = Math.floor(o[1]), z = Math.floor(o[2]);
  const st = d.map((v) => (v > 0 ? 1 : -1));
  const dt = d.map((v) => (Math.abs(v) < 1e-9 ? Infinity : Math.abs(1 / v)));
  const c = [x, y, z];
  const tm = d.map((v, a) => (Math.abs(v) < 1e-9 ? Infinity : ((v > 0 ? c[a] + 1 - o[a] : o[a] - c[a]) * dt[a])));
  let t = 0, terbaik = null;
  while (t <= maks) {
    // benda tinggi: selnya di bawah, tapi badannya sampai ke sini
    for (let k = 0; k < 4; k++) {
      const v = dunia.get(c[0], c[1] - k, c[2]);
      if (!v) continue;
      const tp = TIPE[v & 127];
      if (tp.tinggi <= k || (saring && !saring(tp))) continue;
      const h = kenaKotak(o, d, c[0], c[1] - k, c[2], PILIH[tp.id][rotSel(v)]);
      if (h && h.jarak <= maks && (!terbaik || h.jarak < terbaik.jarak)) terbaik = { ...h, x: c[0], y: c[1] - k, z: c[2], tipe: tp.id };
    }
    const a = tm[0] < tm[1] ? (tm[0] < tm[2] ? 0 : 2) : (tm[1] < tm[2] ? 1 : 2);
    if (terbaik && terbaik.jarak <= tm[a]) return terbaik;
    t = tm[a]; tm[a] += dt[a]; c[a] += st[a];
  }
  return terbaik;
}

// ---- tabrakan ----
// Kumpulkan kotak yang bersentuhan dengan badan (x,z tengah, y kaki, hw setengah lebar, t tinggi).
export function tabrak(dunia, x, y, z, hw, t, opsi = {}) {
  const x0 = x - hw, x1 = x + hw, y1 = y + t, z0 = z - hw, z1 = z + hw, hasil = [];
  const { semua = false, lewati = null } = opsi;
  for (let cy = Math.max(0, Math.floor(y) - 3); cy <= Math.min(TG - 1, Math.floor(y1)); cy++)
    for (let cz = Math.floor(z0) - 1; cz <= Math.floor(z1) + 1; cz++)
      for (let cx = Math.floor(x0) - 1; cx <= Math.floor(x1) + 1; cx++) {
        const v = dunia.get(cx, cy, cz);
        if (!v) continue;
        const tp = TIPE[v & 127];
        if (tp.tembus && !semua) continue;
        if (cy + tp.tinggi <= y - 0.001) continue;
        if (lewati && lewati.has(idx(cx, cy, cz))) continue;
        for (const k of KOTAK[tp.id][rotSel(v)]) {
          if (cx + k[3] > x0 && cx + k[0] < x1 && cy + k[4] > y && cy + k[1] < y1 && cz + k[5] > z0 && cz + k[2] < z1)
            hasil.push({ x0: cx + k[0], y0: cy + k[1], z0: cz + k[2], x1: cx + k[3], y1: cy + k[4], z1: cz + k[5], tipe: tp.id, i: idx(cx, cy, cz) });
        }
      }
  return hasil;
}

// ---- bangunan jadi: daftar [x, y, z, sel] ----
export function bangunan(jenis, x, y, z, rot, warna) {
  const out = [];
  const taruh = (lx, ly, lz, tipe, w = 0, r = 0) => {
    const [px, pz] = putarTitik(lx + 0.5, lz + 0.5, rot);
    const cx = x + Math.floor(px), cz = z + Math.floor(pz), cy = y + ly;
    if (diDalam(cx, cy, cz)) out.push([cx, cy, cz, tipe ? buatSel(tipe, w, (r + rot) & 3) : 0]);
  };
  if (jenis === 'rumah') {
    const atap = warna || 4;
    for (let lx = -3; lx <= 3; lx++) for (let lz = -5; lz <= 0; lz++) {
      const tepi = lx === -3 || lx === 3 || lz === -5 || lz === 0;
      const pojok = (lx === -3 || lx === 3) && (lz === -5 || lz === 0);
      for (let ly = 0; ly < 3; ly++) {
        const pintu = lx === 0 && lz === 0 && ly < 2;
        const jendela = ly === 1 && !pojok && ((lz === 0 && Math.abs(lx) === 2) || (Math.abs(lx) === 3 && (lz === -2 || lz === -3)));
        if (pintu) taruh(lx, ly, lz, ly === 0 ? 46 : 0);
        else if (pojok) taruh(lx, ly, lz, 5);
        else if (jendela) taruh(lx, ly, lz, 8);
        else taruh(lx, ly, lz, tepi ? 7 : 0, tepi ? 15 : 0);
      }
      for (let t = 0; t < 3; t++) {
        if (lz === -t) taruh(lx, 3 + t, lz, 11, atap, 0);
        else if (lz === -5 + t) taruh(lx, 3 + t, lz, 11, atap, 2);
        else if (lz < -t && lz > -5 + t) taruh(lx, 3 + t, lz, 7, atap);
      }
    }
  } else { // menara
    for (let ly = 0; ly < 8; ly++) for (let lx = -2; lx <= 2; lx++) for (let lz = -4; lz <= 0; lz++) {
      const tepi = Math.abs(lx) === 2 || lz === -4 || lz === 0;
      const pintu = lx === 0 && lz === 0 && ly < 2;
      if (ly === 7) { if (tepi && (lx + lz) % 2 === 0) taruh(lx, ly, lz, 4, warna); continue; }
      if (pintu) taruh(lx, ly, lz, ly === 0 ? 46 : 0);
      else if (tepi) taruh(lx, ly, lz, ly === 3 && (lx === 0 || lz === -2) ? 8 : 4, ly === 3 && (lx === 0 || lz === -2) ? 0 : warna);
      else taruh(lx, ly, lz, 0);
    }
    // tangga melingkar di dalam, dilompati satu per satu sampai atap
    const putaran = [[1, -1], [1, -2], [1, -3], [0, -3], [-1, -3], [-1, -2], [-1, -1]];
    putaran.forEach(([lx, lz], s) => { taruh(lx, s, lz, 13); if (s) taruh(lx, s - 1, lz, 4, warna); });
  }
  return out;
}
