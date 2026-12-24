// Penggambar peta dunia gaya pixel. Peta dipotong jadi potongan 16x16 petak (256x256 piksel sumber).
// Setiap piksel dihitung dari jenis medan 4 petak di sekitarnya (interpolasi halus), jadi garis pantai,
// tepi hutan, dan sawah tampak membulat, bukan kotak-kotak. Gunung & bukit digambar sebagai sprite kecil.
import { T, W, H, GUNUNG_API } from './nusantara.js';

export const SEL = 16; // piksel sumber per petak
export const POT = 16; // petak per potongan

const rgb = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const pack = (c) => (255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0];
const P = (h) => pack(rgb(h));
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t].map(Math.round);

// Palet
const K = {
  dalam: P(0x1f4f8f), dalamO: P(0x2a62a6),
  laut: P(0x2e75b4), lautO: P(0x4890cc),
  dangkal: P(0x55a8d2), dangkalO: P(0x86c8e4),
  buih: P(0xe6f5fb), buih2: P(0xbfe4f2),
  pasir: P(0xead49c), pasirT: P(0xd9bd84), pasirB: P(0xcfae72),
  rumput: P(0x76bf53), rumputT: P(0x5ea844), rumputS: P(0x7ec65a), rumputD: P(0x6fb64d), rumputB: P(0x5a9a3e), bunga: P(0xfff4f0), bungaT: P(0xf0c040),
  bukit: P(0x6aa84a),
  bayang: P(0x4d8c38),
  sawahA: P(0x9ed867), sawahB: P(0x8ccd5a), sawahC: P(0x74b84a), pematang: P(0x5e9c40), pematangV: P(0x78b04c), sawahAir: P(0x8fcfc4),
  hutanG: P(0x1d5226), hutanA: P(0x4fa44b), hutanB: P(0x388a3d), hutanC: P(0x276b30),
  rimbaG: P(0x163f20), rimbaA: P(0x3a8a3e), rimbaB: P(0x2a6e32), rimbaC: P(0x1e5427),
  batu: P(0x8a7258), batuT: P(0x6e5a45),
  abu: P(0x8d8986), abuT: P(0x6f6a67), abuS: P(0xa29e9a),
  jalan: P(0xc9a66c), jalanT: P(0xa9864f), kerikil: P(0xe0c896),
};

// Derau berulang (periodik) supaya potongan bersambung mulus
function hash(x, y, s) {
  let h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function periodicNoise(per, cells, seed) {
  const out = new Float32Array(per * per);
  const g = per / cells;
  for (let y = 0; y < per; y++) {
    for (let x = 0; x < per; x++) {
      const fx = x / g;
      const fy = y / g;
      const x0 = Math.floor(fx);
      const y0 = Math.floor(fy);
      const tx = fx - x0;
      const ty = fy - y0;
      const u = tx * tx * (3 - 2 * tx);
      const v = ty * ty * (3 - 2 * ty);
      const c = (i, j) => hash(i % cells, j % cells, seed);
      const a = c(x0, y0);
      const b = c(x0 + 1, y0);
      const cc = c(x0, y0 + 1);
      const d = c(x0 + 1, y0 + 1);
      out[y * per + x] = (a + (b - a) * u + (cc - a) * v + (a - b - cc + d) * u * v) * 2 - 1;
    }
  }
  return out;
}

// Bobot interpolasi per piksel di dalam potongan (sama untuk semua potongan)
const N = POT * SEL;
const IX = new Int32Array(N);
const WX = new Float32Array(N);
for (let p = 0; p < N; p++) {
  const u = (p + 0.5) / SEL - 0.5;
  const i0 = Math.floor(u);
  const f = u - i0;
  IX[p] = i0;
  WX[p] = f * f * (3 - 2 * f);
}

export class Pelukis {
  constructor(G) {
    this.G = G;
    const n = W * H;
    const ter = G.ter;
    const m = (fn) => {
      const a = new Uint8Array(n);
      for (let i = 0; i < n; i++) a[i] = fn(ter[i]) ? 1 : 0;
      return a;
    };
    this.mDarat = m((t) => t >= T.PASIR);
    this.mRumput = m((t) => t >= T.RUMPUT);
    this.mHutan = m((t) => t === T.HUTAN || t === T.RIMBA);
    this.mRimba = m((t) => t === T.RIMBA);
    this.mSawah = m((t) => t === T.SAWAH);
    this.mBatu = m((t) => t === T.GUNUNG || t === T.PUNCAK);
    this.mBukit = m((t) => t === T.BUKIT);
    this.mAbu = m((t) => t === T.ABU || t === T.PUNCAK);
    this.mJalan = m((t) => t === T.JALAN);
    this.mDangkal = m((t) => t >= T.DANGKAL);
    this.mLaut = m((t) => t >= T.LAUT);
    this.n64 = periodicNoise(64, 4, 5);
    this.n16 = periodicNoise(16, 4, 9);
    this.sprites = makeSprites();
  }

  // Gambar satu potongan; kembalikan <canvas> 256x256
  paint(cx, cy) {
    const { G } = this;
    const c = document.createElement('canvas');
    c.width = c.height = N;
    const g = c.getContext('2d');
    const img = g.createImageData(N, N);
    const px = new Uint32Array(img.data.buffer);
    const x0 = cx * POT;
    const y0 = cy * POT;
    const ter = G.ter;
    const n64 = this.n64;
    const n16 = this.n16;
    const M = this;
    const cl = (v, hi) => (v < 0 ? 0 : v > hi ? hi : v);

    for (let ly = 0; ly < N; ly++) {
      const sy = y0 * SEL + ly;
      const j0 = cl(y0 + IX[ly], H - 1);
      const j1 = cl(y0 + IX[ly] + 1, H - 1);
      const wy = WX[ly];
      const r0 = j0 * W;
      const r1 = j1 * W;
      for (let lx = 0; lx < N; lx++) {
        const sx = x0 * SEL + lx;
        const i0 = cl(x0 + IX[lx], W - 1);
        const i1 = cl(x0 + IX[lx] + 1, W - 1);
        const wx = WX[lx];
        const A = r0 + i0;
        const B = r0 + i1;
        const C = r1 + i0;
        const D = r1 + i1;
        const o = ly * N + lx;
        const F = (m) => lerp4(m, A, B, C, D, wx, wy);
        const nb = n64[(sy & 63) * 64 + (sx & 63)];
        const nf = n16[(sy & 15) * 16 + (sx & 15)];
        // Jalur cepat: laut dalam penuh
        if (ter[A] === T.DALAM && ter[B] === T.DALAM && ter[C] === T.DALAM && ter[D] === T.DALAM) {
          px[o] = ombak(sx, sy, K.dalam, K.dalamO, 0.985);
          continue;
        }
        let v;
        // 1. Jalan
        v = F(M.mJalan);
        if (v > 0 && v + nf * 0.05 > 0.62) {
          px[o] = hash(sx, sy, 3) > 0.94 ? K.kerikil : v + nf * 0.05 < 0.68 ? K.jalanT : K.jalan;
          continue;
        }
        // 2. Hutan lebat / hutan
        v = F(M.mHutan);
        if (v > 0 && v + nb * 0.16 + nf * 0.05 > 0.5) {
          const rimba = F(M.mRimba) + nb * 0.1 > 0.5;
          px[o] = tajuk(sx, sy, rimba);
          continue;
        }
        // 3. Bebatuan di bawah gunung
        v = F(M.mBatu);
        if (v > 0 && v + nb * 0.12 > 0.5) {
          px[o] = hash(sx >> 1, sy >> 1, 7) > 0.8 ? K.batuT : K.batu;
          continue;
        }
        // 4. Abu gunung api
        v = F(M.mAbu);
        if (v > 0 && v + nb * 0.15 > 0.5) {
          const h = hash(sx, sy, 13);
          px[o] = h > 0.9 ? K.abuT : h < 0.06 ? K.abuS : K.abu;
          continue;
        }
        // 5. Sawah: teras padi bergaris, pematang hijau tua, sebagian petak tergenang
        v = F(M.mSawah);
        if (v > 0 && v + nb * 0.08 > 0.55) {
          const band = Math.floor(sy / 12);
          const by = sy - band * 12;
          const qx = sx + band * 13;
          const plot = Math.floor(qx / 28);
          if (by === 11) px[o] = K.pematang;
          else if (qx % 28 === 0) px[o] = K.pematangV;
          else if (hash(plot, band, 37) < 0.16) px[o] = by % 3 === 1 && (sx + band) % 3 === 0 ? K.sawahB : K.sawahAir;
          else px[o] = (by & 1) === 0 ? K.sawahA : (sx + by) % 4 === 0 ? K.sawahC : K.sawahB;
          continue;
        }
        // 6. Rumput (dengan rumpun kecil & bunga sesekali), bukit sedikit lebih gelap
        v = F(M.mRumput);
        const vr = v + nb * 0.16 + nf * 0.05;
        if (v > 0 && vr > 0.5) {
          let col = vr < 0.56 ? K.rumputB : nb > 0.25 ? K.rumputS : nb < -0.3 ? K.rumputD : K.rumput;
          if (F(M.mBukit) + nf * 0.1 > 0.55) col = K.bukit;
          const cx8 = sx >> 3;
          const cy8 = sy >> 3;
          const ht = hash(cx8, cy8, 17);
          if (ht < 0.55) {
            const tx = (cx8 << 3) + ((ht * 97) | 0) % 5;
            const ty = (cy8 << 3) + ((ht * 61) | 0) % 6;
            if ((sy === ty && (sx === tx || sx === tx + 2)) || (sy === ty + 1 && sx === tx + 1)) col = K.rumputT;
          }
          const hf = hash(sx >> 4, sy >> 4, 43);
          if (hf > 0.965) {
            const fx = ((sx >> 4) << 4) + 6 + ((hf * 1000) | 0) % 4;
            const fy = ((sy >> 4) << 4) + 6 + ((hf * 700) | 0) % 4;
            if ((sx === fx && Math.abs(sy - fy) <= 1) || (sy === fy && Math.abs(sx - fx) <= 1)) col = sx === fx && sy === fy ? K.bungaT : K.bunga;
          }
          // bayangan di bawah tepi hutan
          if (F(M.mHutan) < 0.5) {
            const sy2 = sy - 4;
            if (sy2 >= 0 && hutanDi(M, sx, sy2) > 0.5) col = K.bayang;
          }
          px[o] = col;
          continue;
        }
        // 7. Pasir & buih
        v = F(M.mDarat);
        const vs = v + nb * 0.14 + nf * 0.05;
        if (v > 0 && vs > 0.5) {
          const h = hash(sx, sy, 19);
          px[o] = vs < 0.55 ? K.pasirB : h > 0.93 ? K.pasirT : K.pasir;
          continue;
        }
        if (v > 0 && vs > 0.42) {
          px[o] = K.buih;
          continue;
        }
        if (v > 0 && vs > 0.36 && hash(sx >> 1, sy, 23) > 0.45) {
          px[o] = K.buih2;
          continue;
        }
        // 8. Air
        v = F(M.mDangkal) + nb * 0.12;
        if (v > 0.5) {
          px[o] = ombak(sx, sy, K.dangkal, K.dangkalO, 0.975);
          continue;
        }
        v = F(M.mLaut) + nb * 0.12;
        px[o] = v > 0.5 ? ombak(sx, sy, K.laut, K.lautO, 0.98) : ombak(sx, sy, K.dalam, K.dalamO, 0.985);
      }
    }
    g.putImageData(img, 0, 0);

    // Sprite gunung & bukit (termasuk dari baris di bawah potongan yang menjorok ke atas)
    const S = this.sprites;
    for (let y = y0 - 1; y < y0 + POT + 2; y++) {
      for (let x = x0 - 1; x < x0 + POT + 1; x++) {
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const t = ter[y * W + x];
        const dx = (x - x0) * SEL;
        const dy = (y - y0) * SEL;
        const h = hash(x, y, 29);
        if (t === T.GUNUNG && !dekatGunungApi(x, y)) {
          const s = S.gunung[(h * S.gunung.length) | 0];
          g.drawImage(s, dx + ((h * 5) | 0) - 4, dy + SEL - s.height + 2);
        } else if (t === T.BUKIT && h < 0.3) {
          const s = S.bukit[((h * 10) | 0) % S.bukit.length];
          g.drawImage(s, dx + (((h * 173) | 0) % 9) - 4, dy + SEL - s.height + (((h * 89) | 0) % 5) - 2);
        }
      }
    }
    return c;
  }
}

function dekatGunungApi(x, y) {
  for (const [gx, gy, r] of GUNUNG_API) if (Math.hypot(x - gx, (y - gy) * 1.2) < r * 0.6 + 1.2) return true;
  return false;
}

function lerp4(m, A, B, C, D, wx, wy) {
  const a = m[A];
  const b = m[B];
  const c = m[C];
  const d = m[D];
  if (a === b && b === c && c === d) return a;
  return a + (b - a) * wx + (c - a) * wy + (a - b - c + d) * wx * wy;
}

function hutanDi(M, sx, sy) {
  const u = (sx + 0.5) / SEL - 0.5;
  const v = (sy + 0.5) / SEL - 0.5;
  const i0 = Math.max(0, Math.min(W - 1, Math.floor(u)));
  const j0 = Math.max(0, Math.min(H - 1, Math.floor(v)));
  const i1 = Math.min(W - 1, i0 + 1);
  const j1 = Math.min(H - 1, j0 + 1);
  let fx = u - Math.floor(u);
  let fy = v - Math.floor(v);
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  const m = M.mHutan;
  const a = m[j0 * W + i0];
  const b = m[j0 * W + i1];
  const c = m[j1 * W + i0];
  const d = m[j1 * W + i1];
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

// Riak air: garis-garis pendek terang
function ombak(sx, sy, base, light, th) {
  if (sy % 5 !== 0) return base;
  return hash(sx >> 2, sy, 31 + ((sy / 5) | 0)) > th ? light : base;
}

// Tajuk pohon: kumpulan bulatan daun dengan sisi terang & gelap
function tajuk(sx, sy, rimba) {
  const s = rimba ? 7 : 8;
  const row = Math.floor(sy / s);
  const ox = (row & 1) * (s >> 1);
  const lx = (((sx + ox) % s) + s) % s;
  const ly = sy % s;
  const c = (s - 1) / 2;
  const d = Math.hypot(lx - c, ly - c);
  if (rimba) {
    if (d > 3.3) return K.rimbaG;
    return lx + ly < s - 3 ? K.rimbaA : lx + ly > s + 1 ? K.rimbaC : K.rimbaB;
  }
  if (d > 3.7) return K.hutanG;
  return lx + ly < s - 3 ? K.hutanA : lx + ly > s + 2 ? K.hutanC : K.hutanB;
}

// ---------------- sprite kecil (kanvas) ----------------
function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}
const css = (h) => `#${h.toString(16).padStart(6, '0')}`;

// Gambar dari "peta karakter": setiap huruf = satu warna
export function pix(rows, pal) {
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length));
  const [c, g] = canvas(w, h);
  rows.forEach((r, y) => {
    for (let x = 0; x < r.length; x++) {
      const k = r[x];
      if (k === '.' || k === ' ' || pal[k] === undefined) continue;
      g.fillStyle = css(pal[k]);
      g.fillRect(x, y, 1, 1);
    }
  });
  return c;
}

function gunungSprite(seed, w = 22, h = 20) {
  const [c, g] = canvas(w, h);
  const peak = w / 2 + (hash(seed, 1, 2) - 0.5) * 4;
  for (let y = 0; y < h; y++) {
    const t = y / (h - 1);
    const half = t * (w / 2 - 0.5) + (hash(seed, y, 3) - 0.5) * 1.6;
    const l = Math.round(peak - half);
    const r = Math.round(peak + half);
    for (let x = l; x <= r; x++) {
      let col;
      if (x === l || x === r || y === 0) col = 0x3e2b1e;
      else if (x < peak - 0.5) col = y < h * 0.25 ? 0xd8c2a0 : hash(x, y, seed) > 0.85 ? 0xa0805a : 0xb8946a;
      else col = y < h * 0.25 ? 0xa8927a : hash(x, y, seed + 1) > 0.85 ? 0x6a4c32 : 0x7a5a3e;
      if (y > h - 4 && x !== l && x !== r) col = x < peak ? 0x6f9a48 : 0x557a38;
      g.fillStyle = css(col);
      g.fillRect(x, y, 1, 1);
    }
    // punggung gunung (garis terang di tengah)
    if (y > 1 && y < h - 3) {
      g.fillStyle = css(0x5e4430);
      g.fillRect(Math.round(peak + (hash(seed, y, 9) - 0.5) * 1.5), y, 1, 1);
    }
  }
  return c;
}

function bukitSprite(seed) {
  const w = 14 + ((hash(seed, 2, 3) * 4) | 0);
  const h = 6 + ((hash(seed, 4, 5) * 2) | 0);
  const [c, g] = canvas(w, h);
  const cx = (w - 1) / 2;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const d = ((x - cx) / (w / 2)) ** 2 + ((h - 0.5 - y) / h) ** 2;
      if (d > 1) continue;
      const edge = d > 0.78;
      let col = x < cx - 1 && y < h - 2 ? 0x8cc866 : x > cx + 1 ? 0x62a044 : 0x78b856;
      if (edge && y < h - 1) col = 0x4f8c38;
      if (!edge && x < cx - 2 && y < h * 0.4) col = 0xa2d878;
      g.fillStyle = css(col);
      g.fillRect(x, y, 1, 1);
    }
  }
  return c;
}

function makeSprites() {
  return {
    gunung: [gunungSprite(1), gunungSprite(2, 20, 18), gunungSprite(3, 24, 22), gunungSprite(4, 18, 17)],
    bukit: [bukitSprite(1), bukitSprite(2), bukitSprite(5)],
  };
}

// Peta kecil: 1 piksel = 1 petak
export function petaKecil(G) {
  const [c, g] = canvas(W, H);
  const img = g.createImageData(W, H);
  const px = new Uint32Array(img.data.buffer);
  const col = {
    [T.DALAM]: P(0x1f4f8f), [T.LAUT]: P(0x2e75b4), [T.DANGKAL]: P(0x55a8d2), [T.PASIR]: P(0xead49c), [T.RUMPUT]: P(0x76bf53),
    [T.HUTAN]: P(0x388a3d), [T.RIMBA]: P(0x22612b), [T.BUKIT]: P(0x92b85a), [T.GUNUNG]: P(0x8a6a48), [T.ABU]: P(0x8d8986),
    [T.SAWAH]: P(0xa6d96e), [T.JALAN]: P(0xd9b77c), [T.PUNCAK]: P(0xd0502a),
  };
  for (let i = 0; i < W * H; i++) px[i] = col[G.ter[i]];
  g.putImageData(img, 0, 0);
  return c;
}

// ---------------- ikon tempat, kapal, gunung api (pixel art) ----------------
const PAL = {
  k: 0x2a1a10, // garis gelap
  a: 0xc98a3c, // atap jerami terang
  A: 0x9a6428, // atap jerami gelap
  d: 0x8a5a32, // dinding kayu
  D: 0x6a4226,
  m: 0xb8463a, // genteng merah
  M: 0x8a2e26,
  b: 0xb85a3e, // bata merah
  B: 0x8a3e2a,
  s: 0xa8a8a0, // batu abu
  S: 0x7a7a74,
  t: 0x2c2c34, // atap ijuk hitam
  T: 0x4a4a52,
  w: 0xf2ead8, // putih/kain
  y: 0xf0c040, // kuning
  g: 0x3a8a3e, // hijau
  G: 0x2a6a30,
  p: 0x5a3a22, // tiang/batang
  r: 0xd84a30, // merah bendera
  o: 0x1a1a22, // gelap pintu
  l: 0x4a8fc8, // air
  f: 0xffb040, // api
};

const IKON = {
  desa: [
    '......gg..........',
    '.....gGGg...kk....',
    '..kk.gGGg..kaak...',
    '.kaak.pp..kaaAAk..',
    'kaaAAk.p.kaaaAAAk.',
    'kaaaAAk.p.kddddk..',
    '.kddddk.p.kdodDk..',
    '.kdodDk...kdodDk..',
    '.kdodDk...kkkkkk..',
    '.kkkkkk...p....p..',
    '.p....p...........',
  ],
  kota: [
    '.....kk.........kk.....',
    '....kmmk.......kmmk....',
    '...kmmMMk.....kmmMMk...',
    '..kmmmMMMk...kmmmMMMk..',
    '...kwwwwk..kk.kwwwwk...',
    '...kwowwk.kmmk.kwowwk..',
    '...kwowwkkmmMMkkwowwk..',
    '...kkkkkkmmmMMMkkkkkk..',
    'sssssssskwwwwwkssssssss',
    'SSSSSSSSkwwowwkSSSSSSSS',
    'sssssssskwwowwkssssssss',
    'SSSSSSSSkkkkkkkSSSSSSSS',
  ],
  istana: [
    '.........kk.........kk.........',
    '........kttk.......kttk........',
    '.......kttTTk.....kttTTk.......',
    '........kttk...k...kttk........',
    '.......kttTTk.kbk.kttTTk.......',
    '........kbbk.kbBBk.kbbk........',
    '.......kbbBBkkbBBkkbbBBk.......',
    'kk.....kbbBBkkbo.kkbbBBk.....kk',
    'kbk....kbbBBkkboBBkbbBBk....kbk',
    'kbbkkkkkbbBBkkboBBkbbBBkkkkkbbk',
    'kbbbbbbbbbbbbbbobbbbbbbbbbbbbbk',
    'kbBbBbBbBbBbBbBobBbBbBbBbBbBbBk',
    'kbbbbbbbbbbbbbbobbbbbbbbbbbbbbk',
    'kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk',
  ],
  benteng: [
    '..kk..kk.........kk..kk..',
    '..ksk.ksk.......ksk.ksk..',
    '..kssssk.........kssssk..',
    '..kssSSk.kk.kk.kkssSSk...',
    '..kssSSkksskssksskssSSk..',
    '..kssSSksssssssssssSSk...',
    '..kssSSksssSSSSSsssSSk...',
    '..kssSSksssSkoksSssSSk...',
    '..kssSSksssSkookSssSSk...',
    '..kkkkkkkkkkkkkkkkkkkk...',
  ],
  pura: [
    '......kk.....kk......',
    '.....kttk...kttk.....',
    '....kttTTk.kttTTk....',
    '.....kttk...kttk.....',
    '....kttTTk.kttTTk....',
    '...kttTTTTkttTTTTk...',
    '....kbbBk...kbbBk....',
    '...kbbbBBk.kbbbBBk...',
    '...kbbbBBk.kbbbBBk...',
    '..kbbbbBBBkbbbbBBBk..',
    '..kkkkkkkkkkkkkkkkk..',
  ],
  candi: [
    '.......kk.......',
    '......kssk......',
    '.....kssSSk.....',
    '......kssk......',
    '....kssssSSk....',
    '.....ksssSk.....',
    '...kssssSSSSk...',
    '...kssskoSSSk...',
    '..kssssooSSSSk..',
    '.kkkkkkkkkkkkkk.',
  ],
  kemah: [
    '..r.......y........r..',
    '..rr......yy.......rr.',
    '..p...kk..p...kk...p..',
    '..p..kwwk.p..kyyk..p..',
    '..p.kwwwwk..kyyyyk.p..',
    '...kwwwwwwkkyyyyyyk...',
    '..kwwwwowwwkyyyoyyyk..',
    '..kkkkkkkkkkkkkkkkkk..',
  ],
  gubuk: [
    '....kk....',
    '...kaak...',
    '..kaaAAk..',
    '.kaaaAAAk.',
    '..kddddk..',
    '..kdoddk..',
    '..kdoddk..',
    '..kkkkkk..',
  ],
  bengkel: [
    '......kk.....ss.',
    '.....kaak....ss.',
    '....kaaAAk...kk.',
    '...kaaaAAAk.kssk',
    '....kddddk..kssk',
    '....kdoddk..kssk',
    '....kdoddk.kkkkk',
    '....kkkkkk.kSSSk',
  ],
  pelabuhan: [
    '.....kk.....kk.....',
    '....kmmk...kaak....',
    '...kmmMMk.kaaAAk...',
    '...kwwwwk.kddddk...',
    '...kwowwk.kdoddk...',
    '...kkkkkk.kkkkkk...',
    'ppppppppppppppppppp',
    'p..p..p..p..p..p..p',
  ],
  gua: [
    '.....kkkkk.....',
    '...kksssssk....',
    '..ksssSSSSsk...',
    '.ksssSkkkSSsk..',
    '.kssSkoooksSk..',
    'kssSkooooosSSk.',
    'ksSSkooooosSSSk',
    'kkkkkkkkkkkkkkk',
  ],
  gapura: [
    '..kk......kk..',
    '.kbbk....kbbk.',
    '.kbBk....kbBk.',
    '.kbBkkkkkkbBk.',
    '.kbBbbbbbbbBk.',
    '.kbBk....kbBk.',
    '.kbBk....kbBk.',
    '.kkkk....kkkk.',
  ],
};

// Bagian kecil untuk menyusun ikon yang lebih besar
const BAGIAN = {
  jerami: IKON.gubuk,
  rumah: ['.....kk.....', '....kaak....', '...kaaAAk...', '..kaaaAAAk..', '.kaaaaAAAAk.', 'kkkkkkkkkkkk', '.kddddddddk.', '.kdoddddodk.', '.kdoddoddDk.', '.kkkkkkkkkk.'],
  genteng: ['...kk....', '..kmmk...', '.kmmMMk..', 'kmmmMMMk.', '.kwwwwk..', '.kwowwk..', '.kwowwk..', '.kkkkkk..'],
  pohon: ['..kkk..', '.kgggk.', 'kgGgggk', 'kggGgGk', '.kgGGk.', '..kpk..', '..kpk..'],
  kelapa: ['.g...g.', 'gGg.gGg', '..gGg..', '.gGpGg.', 'g..p..g', '...p...', '...p...', '...p...'],
  perahu: ['....w....', '...kwk...', '..kwwk...', 'kdddddddk', '.kDDDDDk.'],
};

function susun(w, h, parts) {
  const [c, g] = canvas(w, h);
  const cache = {};
  const spr = (k) => (cache[k] ??= pix(BAGIAN[k] ?? IKON[k], PAL));
  for (const [k, x, y] of [...parts].sort((a, b) => a[2] + spr(a[0]).height - (b[2] + spr(b[0]).height))) g.drawImage(spr(k), x, y);
  return c;
}

function tembok(g, x0, y0, w, h, warna = ['#a8a8a0', '#7a7a74', '#2a1a10']) {
  g.fillStyle = warna[2];
  g.fillRect(x0, y0, w, h);
  g.fillStyle = warna[0];
  g.fillRect(x0 + 1, y0 + 1, w - 2, h - 2);
  g.fillStyle = warna[1];
  for (let x = x0 + 1; x < x0 + w - 1; x += 3) g.fillRect(x, y0 + h - 2, 2, 1);
  for (let x = x0; x < x0 + w; x += 4) {
    g.fillStyle = warna[2];
    g.fillRect(x, y0 - 2, 3, 2);
    g.fillStyle = warna[0];
    g.fillRect(x + 1, y0 - 1, 1, 1);
  }
}

function ikonBesar() {
  const out = {};
  out.desa = susun(36, 22, [['pohon', 0, 5], ['rumah', 4, 8], ['kelapa', 15, 0], ['rumah', 17, 4], ['rumah', 23, 12], ['pohon', 29, 3], ['rumah', 11, 12]]);
  out.pelabuhan = (() => {
    const c = susun(40, 22, [['kelapa', 0, 2], ['genteng', 6, 6], ['rumah', 14, 2], ['genteng', 24, 7], ['rumah', 8, 11]]);
    const g = c.getContext('2d');
    g.fillStyle = css(PAL.p);
    g.fillRect(20, 19, 20, 2);
    for (let x = 21; x < 40; x += 4) g.fillRect(x, 21, 1, 1);
    g.drawImage(pix(BAGIAN.perahu, PAL), 30, 13);
    return c;
  })();
  out.kota = (() => {
    const [c, g] = canvas(46, 28);
    const dalam = susun(46, 28, [['genteng', 4, 3], ['genteng', 13, 1], ['genteng', 22, 3], ['genteng', 31, 1], ['pohon', 39, 4], ['genteng', 8, 10], ['genteng', 26, 10], ['pohon', 17, 9]]);
    g.drawImage(dalam, 0, 0);
    tembok(g, 0, 20, 46, 8, ['#c9a46a', '#a07e4a', '#2a1a10']);
    g.fillStyle = '#2a1a10';
    g.fillRect(19, 21, 8, 7);
    g.fillStyle = '#5a3a22';
    g.fillRect(20, 22, 6, 6);
    g.fillStyle = '#d84a30';
    g.fillRect(22, 13, 1, 8);
    g.fillRect(23, 13, 3, 2);
    return c;
  })();
  out.istana = (() => {
    const [c, g] = canvas(56, 30);
    const utama = pix(IKON.istana, PAL);
    const sisi = susun(56, 30, [['genteng', 2, 9], ['genteng', 45, 9], ['pohon', 0, 16], ['pohon', 49, 16]]);
    g.drawImage(sisi, 0, 0);
    g.drawImage(utama, 12, 6);
    tembok(g, 0, 22, 56, 8, ['#b85a3e', '#8a3e2a', '#2a1a10']);
    g.fillStyle = '#2a1a10';
    g.fillRect(24, 22, 8, 8);
    g.fillStyle = '#5a3a22';
    g.fillRect(25, 23, 6, 7);
    return c;
  })();
  out.benteng = susun(30, 16, [['benteng', 2, 4], ['pohon', 0, 8], ['pohon', 23, 9]]);
  out.pura = susun(28, 16, [['pura', 3, 3], ['kelapa', 0, 6], ['kelapa', 21, 7]]);
  out.kemah = susun(28, 14, [['kemah', 3, 4], ['pohon', 0, 6]]);
  out.bengkel = susun(24, 14, [['bengkel', 4, 4], ['pohon', 0, 5], ['pohon', 17, 6]]);
  out.gubuk = susun(18, 12, [['gubuk', 1, 3], ['pohon', 10, 4]]);
  return out;
}

export function makeIcons(scene) {
  const besar = ikonBesar();
  for (const k of Object.keys(IKON)) {
    const key = `ikon-${k}`;
    if (scene.textures.exists(key)) continue;
    scene.textures.addCanvas(key, besar[k] ?? pix(IKON[k], PAL)).setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
  const pal = PAL;
  // Kapal pinisi: menyamping (kanan), menghadap bawah, menghadap atas
  if (!scene.textures.exists('kapal-px')) {
    const kanan = pix(
      [
        '.......r..........',
        '.......kk.........',
        '......kwk.........',
        '.....kwwk...k.....',
        '....kwwwk..kwk....',
        '...kwwwwk.kwwk....',
        '..kwwwwwkkwwwk....',
        '..kkkkkkkkkkkk....',
        '.......p...p......',
        'kddddddddddddddddk',
        '.kdDDDDDDDDDDDDdk.',
        '..kkkkkkkkkkkkkk..',
      ],
      pal,
    );
    const depan = pix(
      [
        '....r.....',
        '....kk....',
        '...kwwk...',
        '..kwwwwk..',
        '..kwwwwk..',
        '..kwwwwk..',
        '..kkkkkk..',
        '....pp....',
        '.kddddddk.',
        'kdDDDDDDdk',
        '.kdDDDDdk.',
        '..kkkkkk..',
      ],
      pal,
    );
    const [c, g] = canvas(18 * 3, 12);
    g.drawImage(kanan, 0, 0);
    g.drawImage(depan, 18 + 4, 0);
    g.save();
    g.translate(36, 0);
    g.drawImage(depan, 4, 0);
    g.restore();
    const t = scene.textures.addCanvas('kapal-px', c);
    t.setFilter(Phaser.Textures.FilterMode.NEAREST);
    t.add(0, 0, 0, 0, 18, 12);
    t.add(1, 0, 18, 0, 18, 12);
    t.add(2, 0, 36, 0, 18, 12);
  }
  // Kapal-kapal Armada Utara (gelap, layar merah)
  if (!scene.textures.exists('ikon-armada')) {
    const one = [
      '.....r.....r....',
      '....krk...krk...',
      '...krrk..krrk...',
      '..krrrk.krrrk...',
      '..kkkkkkkkkkk...',
      'kTTTTTTTTTTTTTk.',
      '.kTtTtTtTtTtTk..',
      '..kkkkkkkkkkk...',
    ];
    const s = pix(one, pal);
    const [c, g] = canvas(40, 22);
    g.drawImage(s, 0, 10);
    g.drawImage(s, 22, 12);
    g.drawImage(s, 12, 0);
    scene.textures.addCanvas('ikon-armada', c).setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
  // Gunung api (dengan kawah menyala): besar untuk Kawah Suci, kecil untuk yang lain
  for (const [key, w, h] of [['gunung-api-besar', 104, 60], ['gunung-api', 52, 34]]) {
    if (scene.textures.exists(key)) continue;
    const [c, g] = canvas(w, h);
    const top = Math.round(w * 0.12);
    for (let y = 0; y < h; y++) {
      const t = y / (h - 1);
      const half = top + Math.pow(t, 0.8) * (w / 2 - top - 1) + (hash(y, 3, w) - 0.5) * 1.5;
      const l = Math.round(w / 2 - half);
      const r = Math.round(w / 2 + half);
      for (let x = l; x <= r; x++) {
        let col;
        if (x === l || x === r) col = 0x2e2420;
        else if (y < 3) col = Math.abs(x - w / 2) < top - 2 ? (y === 0 ? 0x2e2420 : 0xff7a30) : 0x2e2420;
        else {
          const kiri = x < w / 2 - 2 + Math.sin(y / 4) * 2;
          col = kiri ? (hash(x, y, 5) > 0.88 ? 0x6e6460 : 0x8a7e76) : hash(x, y, 6) > 0.88 ? 0x463c38 : 0x5e524c;
          // alur-alur di lereng
          if ((x + Math.round(y * 0.3)) % 9 === 0 && y > 4) col = kiri ? 0x786c66 : 0x4c423e;
        }
        if (y > 2 && y < h * 0.55 && Math.abs(x - (w / 2 + Math.sin(y / 3) * 2)) < 0.8) col = 0xff8a30;
        if (y > h - 4 && x !== l && x !== r) col = x < w / 2 ? 0x8a8478 : 0x6a6458;
        g.fillStyle = css(col);
        g.fillRect(x, y, 1, 1);
      }
    }
    scene.textures.addCanvas(key, c).setFilter(Phaser.Textures.FilterMode.NEAREST);
  }
  return GUNUNG_API;
}

// ---------------- Rombongan yang berkeliaran (Sang Dalang) & penanda keadaan kota ----------------
const RPAL = {
  k: 0x1a1418, // garis
  s: 0xe0a878, // kulit
  S: 0xb8805a,
  n: 0x16161c, // hitam
  d: 0x3a3442, // kain gelap
  r: 0xc83a2a, // merah
  w: 0xf0ece0, // putih
  m: 0xc8d0d8, // logam
  b: 0x7a4a28, // cokelat
  B: 0xa87040,
  c: 0xe8d8b0, // layar krem
  g: 0x2f7a36, // hijau
  G: 0x5fb04e,
  y: 0xf0c040, // kuning
  p: 0x4a2a6a, // ungu gelap
  P: 0x9a5ad0, // ungu
  u: 0x2e5a9a, // biru
  U: 0x7aa8e8,
  h: 0xc8a050, // caping
  o: 0xff9a30,
};

const PRAJURIT = ['.....m', '.nnn.k', 'nsssnk', '.sss.k', 'ndrddk', 'nddrdk', '.ddd.k', '.dkd.k', '.d.d..', '.n.n..'];

function regu(warna) {
  const pal = { ...RPAL, ...warna };
  const one = pix(PRAJURIT, pal);
  const [c, g] = canvas(16, 12);
  g.drawImage(one, 5, 0);
  g.drawImage(one, 0, 2);
  g.drawImage(one, 10, 2);
  return c;
}

const KAPAL = [
  '.......r..........',
  '.......kk.........',
  '......kwk.........',
  '.....kwwk...k.....',
  '....kwwwk..kwk....',
  '...kwwwwk.kwwk....',
  '..kwwwwwkkwwwk....',
  '..kkkkkkkkkkkk....',
  '.......b...b......',
  'kddddddddddddddddk',
  '.kdDDDDDDDDDDDDdk.',
  '..kkkkkkkkkkkkkk..',
];

export function makeRombongan(scene) {
  const add = (key, c) => {
    if (!scene.textures.exists(key)) scene.textures.addCanvas(key, c).setFilter(Phaser.Textures.FilterMode.NEAREST);
  };
  add('rb-pasukan', regu({}));
  add('rb-kujang', regu({ d: 0x2f7a36, r: 0xf0c040, n: 0x1e4a22 }));
  add(
    'rb-pemburu',
    pix(['..ppp..', '.pPPPp.', '.pnnnp.', '.pynyp.', '.ppppp.', 'pppPppp', 'pkpPpkp', '.ppppp.', '.pp.pp.', '.pp.pp.', '.nn.nn.'], RPAL),
  );
  add(
    'rb-perampok',
    pix(['..bbb..', '.bbbbb.', '.rrrrr.', '.sksks.', '.sssss.', 'BbbbbbB', 'sbbybbs', '.bbbbb.', '.bb.bb.', '.bb.bb.', '.nn.nn.'], RPAL),
  );
  add(
    'rb-pendekar',
    pix(['....hh....', '..hhhhhh..', 'hhhhhhhhhh', '...ssss...', '...kssk...', '...ssss..m', '..uuUuuum.', '.suuUuum..', '..uuUuu...', '..uuuuu...', '..uu.uu...', '..nn.nn...'], RPAL),
  );
  add(
    'rb-biang',
    pix(['..w........w..', '..ww......ww..', '...pppppppp...', '..pPPPPPPPPp..', '.pPyPPPPPPyPp.', '.pPPPPPPPPPPp.', 'pPPPnwnwnwPPPp', 'pPPPPnnnnPPPPp', '.pPPPPPPPPPPp.', '..pPPp..pPPp..', '..pPp....pPp..', '..nn......nn..'], RPAL),
  );
  add(
    'rb-kafilah',
    pix(['..........cccc....', '.........cbBBbc...', '........cbBBBBbc..', '..ww....kbbbbbbk..', '.wbbbk..kbbbbbbk..', 'wbbbbbbbkkkkkkkkk.', '.bbbbbb..k.....k..', '.b.b.bb.knk...knk.', '.b.b..b..k.....k..'], RPAL),
  );
  const kapal = (w, r, d, D) => pix(KAPAL, { ...RPAL, w, r, d, D, k: 0x141014, b: 0x5a3a22 });
  add('rb-kapalhitam', kapal(0x2c2a34, 0xd83a2a, 0x1c1a22, 0x3a3644));
  add('rb-bajak', kapal(0x463a36, 0xf0ece0, 0x6a4226, 0x8a5a32));
  add('rb-kapaldagang', kapal(0xe8d8b0, 0xf0c040, 0x8a5a32, 0xa87040));
  add('rb-pinisi', kapal(0xd84a3a, 0xf0ece0, 0x8a5a32, 0xb87a42));
  // penanda keadaan kota
  add('st-bendera', pix(['knnnnn.', 'knrrrn.', 'knrnrn.', 'knnnnn.', 'k......', 'k......', 'k......', 'k......', 'k......', 'kk.....'], RPAL));
  add('st-lampion', pix(['..k..', '.yry.', 'rrrrr', 'ryryr', 'rrrrr', '.yry.', '..y..'], RPAL));
  add('st-wabah', pix(['.PPPPP.', 'PPPPPPP', 'PnPPPnP', 'PPPPPPP', '.PnPnP.', '.PPPPP.', '..P.P..'], RPAL));
  add('st-seru', pix(['.kk.', 'kyyk', 'kyyk', 'kyyk', 'kyyk', '.kk.', '....', '.kk.', 'kyyk', '.kk.'], RPAL));
}
