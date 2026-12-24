// PETA DUNIA NUSANTARA: geografi seluruh kepulauan, dibuat dari bentuk-bentuk pulau + derau (noise).
// Hasilnya grid petak (sel) berisi jenis medan. Dipakai WorldScene untuk menggambar peta pixel,
// menentukan bisa dilewati / tidak, dan zona monster. Tidak bergantung pada Phaser.

export const W = 360; // lebar peta (petak)
export const H = 200; // tinggi peta (petak)

// Jenis medan
export const T = {
  DALAM: 0, // laut dalam
  LAUT: 1,
  DANGKAL: 2,
  PASIR: 3,
  RUMPUT: 4,
  HUTAN: 5,
  RIMBA: 6, // hutan lebat Tanjung Raya
  BUKIT: 7,
  GUNUNG: 8, // tidak bisa dilewati
  ABU: 9, // lereng gunung api
  SAWAH: 10,
  JALAN: 11,
  PUNCAK: 12, // kawah gunung api (tidak bisa dilewati)
};
export const AIR = (t) => t <= T.DANGKAL;
export const DARAT_BISA = (t) => t >= T.PASIR && t !== T.GUNUNG && t !== T.PUNCAK;

// ---------------- derau (noise) yang selalu sama ----------------
function hash(x, y, s) {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function vnoise(x, y, s) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const a = hash(x0, y0, s);
  const b = hash(x0 + 1, y0, s);
  const c = hash(x0, y0 + 1, s);
  const d = hash(x0 + 1, y0 + 1, s);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
}
export function fbm(x, y, s, oct = 4) {
  let t = 0;
  let amp = 1;
  let f = 1;
  let n = 0;
  for (let i = 0; i < oct; i++) {
    t += vnoise(x * f, y * f, s + i * 17) * amp;
    n += amp;
    amp *= 0.5;
    f *= 2;
  }
  return t / n;
}

// ---------------- bentuk pulau ----------------
// e: elips [cx, cy, rx, ry]   c: rantai titik [[x,y,r], ...] (kapsul bersambung)
const PULAU = [
  { id: 'swarna', zona: 'swarna', c: [[24, 22, 7], [40, 40, 13], [56, 60, 15], [70, 80, 14], [82, 98, 12], [92, 112, 8]] },
  { id: 'raya', zona: 'raya', e: [[150, 52, 36, 26], [186, 60, 30, 24], [168, 84, 26, 14], [132, 72, 20, 14], [204, 38, 16, 14], [118, 52, 10, 10]] },
  { id: 'ugi', zona: 'ugi', c: [[262, 80, 9], [262, 62, 6], [270, 46, 5], [300, 40, 5]] },
  { id: 'ugi', zona: 'ugi', c: [[260, 84, 7], [258, 104, 7], [256, 124, 6]] },
  { id: 'ugi', zona: 'ugi', c: [[266, 88, 6], [280, 100, 6], [292, 114, 5]] },
  { id: 'ugi', zona: 'ugi', c: [[266, 80, 5], [290, 82, 4]] },
  { id: 'wilwa', zona: 'wilwa', c: [[102, 137, 7], [118, 142, 11], [140, 148, 12], [162, 151, 12], [186, 153, 12], [208, 155, 12], [230, 157, 11], [250, 160, 7]] },
  { id: 'garam', zona: 'wilwa', e: [[214, 140, 10, 3]] },
  { id: 'sela', zona: 'benteng', e: [[166, 126, 6, 4]] },
  { id: 'pura', zona: 'pura', e: [[274, 166, 8, 5.5]] },
  { id: 'lontar', zona: 'lontar', e: [[286, 170, 8, 3.5], [304, 172, 7, 3.5], [322, 174, 9, 4], [342, 176, 7, 3.5]] },
  { id: 'rempah', zona: 'rempah', e: [[312, 98, 7, 6], [328, 84, 4, 5], [344, 100, 5, 4], [322, 118, 4, 3], [340, 128, 6, 4], [302, 80, 3, 3], [348, 74, 3, 4]] },
  { id: 'kecil', zona: 'laut', e: [[104, 84, 5, 3], [120, 96, 4, 3], [236, 118, 2.5, 2], [70, 140, 2, 2], [228, 98, 3, 2]] },
];

// Gunung api: [x, y, radius abu]
export const GUNUNG_API = [
  [181, 150, 5], // Gunung Kawah Suci
  [124, 145, 3],
  [226, 158, 3],
  [44, 42, 3],
  [74, 86, 3],
  [275, 166, 2],
];
// Pegunungan tambahan (kapsul) di bagian dalam pulau besar
const PEGUNUNGAN = [
  [[30, 32], [50, 52], 4],
  [[62, 70], [86, 102], 4],
  [[150, 40], [190, 48], 5],
  [[140, 66], [176, 74], 4],
  [[262, 58], [264, 74], 2],
];

function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

// Seberapa "di dalam" pulau: 1 = pusat, 0 = garis pantai dasar, negatif = laut
function inside(x, y) {
  let best = -9;
  let who = null;
  for (const p of PULAU) {
    if (p.e) {
      for (const [cx, cy, rx, ry] of p.e) {
        const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
        const v = 1 - d;
        if (v > best) [best, who] = [v, p];
      }
    }
    if (p.c) {
      for (let i = 0; i < p.c.length - 1; i++) {
        const [ax, ay, ar] = p.c[i];
        const [bx, by, br] = p.c[i + 1];
        const dx = bx - ax;
        const dy = by - ay;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
        const r = ar + (br - ar) * t;
        const v = 1 - Math.hypot(x - (ax + t * dx), y - (ay + t * dy)) / r;
        if (v > best) [best, who] = [v, p];
      }
    }
  }
  return [best, who];
}

// Tempat-tempat yang harus berada di darat (dipaksa jadi tanah di sekitarnya)
let CACHE = null;

export function generate(places = []) {
  if (CACHE) return CACHE;
  const N = W * H;
  const ter = new Uint8Array(N);
  const zona = new Array(N);
  const isl = new Array(N);
  const land = new Uint8Array(N);
  const core = new Float32Array(N);
  const I = (x, y) => y * W + x;

  // 1. Darat / laut
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const [f, p] = inside(x + 0.5, y + 0.5);
      const n = fbm(x / 9, y / 9, 3) * 0.33 + fbm(x / 3.5, y / 3.5, 7, 2) * 0.1;
      const v = f + n;
      const i = I(x, y);
      core[i] = v;
      if (v > 0.02 && x > 1 && y > 1 && x < W - 2 && y < H - 2) {
        land[i] = 1;
        isl[i] = p.id;
        zona[i] = p.zona;
      }
    }
  }
  // Tempat penting selalu di darat (lingkaran kecil)
  for (const pl of places) {
    if (pl.laut) continue;
    const [px, py] = pl.at;
    for (let y = py - 2; y <= py + 2; y++) {
      for (let x = px - 2; x <= px + 2; x++) {
        if (Math.hypot(x - px, y - py) > 2.2) continue;
        const i = I(x, y);
        if (!land[i]) {
          land[i] = 1;
          const [, p] = inside(x + 0.5, y + 0.5);
          isl[i] = p.id;
          zona[i] = p.zona;
          core[i] = 0.1;
        }
      }
    }
  }
  // Buang daratan satu petak yang menyendiri dan lubang laut satu petak
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 1; y < H - 1; y++) {
      for (let x = 1; x < W - 1; x++) {
        const i = I(x, y);
        let n = 0;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) n += land[I(x + dx, y + dy)];
        if (land[i] && n <= 1) land[i] = 0;
        else if (!land[i] && n >= 3) {
          land[i] = 1;
          const j = land[I(x + 1, y)] ? I(x + 1, y) : land[I(x - 1, y)] ? I(x - 1, y) : land[I(x, y + 1)] ? I(x, y + 1) : I(x, y - 1);
          isl[i] = isl[j];
          zona[i] = zona[j];
        }
      }
    }
  }

  // 2. Jarak ke darat (untuk kedalaman laut) dan jarak ke laut (untuk pantai)
  const dist = (src) => {
    const d = new Int16Array(N).fill(999);
    const q = [];
    for (let i = 0; i < N; i++) if (src[i]) (d[i] = 0), q.push(i);
    for (let h = 0; h < q.length; h++) {
      const i = q[h];
      const x = i % W;
      const y = (i / W) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = I(nx, ny);
        if (d[j] > d[i] + 1) {
          d[j] = d[i] + 1;
          q.push(j);
        }
      }
    }
    return d;
  };
  const toLand = dist(land);
  const sea = land.map((v) => 1 - v);
  const toSea = dist(sea);

  // 3. Medan darat
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = I(x, y);
      if (!land[i]) {
        ter[i] = toLand[i] <= 2 ? T.DANGKAL : toLand[i] <= 7 ? T.LAUT : T.DALAM;
        zona[i] = toLand[i] <= 7 ? 'laut' : 'samudra';
        continue;
      }
      const e = core[i] * 0.8 + fbm(x / 6, y / 6, 11) * 0.35;
      const wet = fbm(x / 11, y / 11, 23);
      let t = T.RUMPUT;
      if (toSea[i] <= 1 && e < 0.5) t = T.PASIR;
      else if (e > 0.74 && toSea[i] >= 4 && isl[i] !== 'wilwa') t = T.GUNUNG;
      else if (e > 0.6 && toSea[i] >= 3) t = T.BUKIT;
      else if (isl[i] === 'raya') t = wet > -0.25 ? T.RIMBA : T.HUTAN;
      else if (wet > 0.12) t = T.HUTAN;
      ter[i] = t;
    }
  }
  // Pegunungan tambahan
  for (const [[ax, ay], [bx, by], r] of PEGUNUNGAN) {
    for (let y = Math.min(ay, by) - r; y <= Math.max(ay, by) + r; y++) {
      for (let x = Math.min(ax, bx) - r; x <= Math.max(ax, bx) + r; x++) {
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const i = I(x, y);
        if (!land[i] || toSea[i] < 3) continue;
        const d = segDist(x, y, ax, ay, bx, by) + fbm(x / 3, y / 3, 41) * 1.5;
        if (d < r * 0.55) ter[i] = T.GUNUNG;
        else if (d < r && ter[i] !== T.GUNUNG) ter[i] = T.BUKIT;
      }
    }
  }
  // Gunung api: abu di lereng, kawah di puncak
  for (const [gx, gy, r] of GUNUNG_API) {
    for (let y = gy - r - 2; y <= gy + r + 2; y++) {
      for (let x = gx - r - 2; x <= gx + r + 2; x++) {
        const i = I(x, y);
        if (!land[i]) continue;
        const d = Math.hypot(x - gx, (y - gy) * 1.2) + fbm(x / 2.5, y / 2.5, 51) * 0.8;
        if (d < 1.6) ter[i] = T.PUNCAK;
        else if (d < r * 0.6) ter[i] = T.GUNUNG;
        else if (d < r + 0.8) ter[i] = T.ABU;
      }
    }
  }
  // Sawah di dataran rendah Tanah Wilwa
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = I(x, y);
      if (isl[i] !== 'wilwa' || ter[i] !== T.RUMPUT) continue;
      if (fbm(x / 6, y / 6, 61) > 0.08 && toSea[i] >= 2) ter[i] = T.SAWAH;
    }
  }
  // Sekitar tempat penting: tanah terbuka (bukan gunung/hutan lebat)
  for (const pl of places) {
    if (pl.laut) continue;
    const [px, py] = pl.at;
    const r = pl.lapang ?? 2;
    for (let y = py - r; y <= py + r; y++) {
      for (let x = px - r; x <= px + r; x++) {
        const i = I(x, y);
        if (!land[i] || Math.hypot(x - px, y - py) > r + 0.3) continue;
        if (ter[i] === T.GUNUNG || ter[i] === T.RIMBA || ter[i] === T.BUKIT || ter[i] === T.PUNCAK || (ter[i] === T.HUTAN && !pl.medan)) ter[i] = pl.medan ?? T.RUMPUT;
      }
    }
  }

  CACHE = { W, H, ter, zona, isl, toLand, toSea };
  return CACHE;
}

// ---------------- jalan setapak antar tempat (A*) ----------------
const BIAYA = { [T.PASIR]: 1.8, [T.RUMPUT]: 1, [T.HUTAN]: 2.2, [T.RIMBA]: 3, [T.BUKIT]: 3.5, [T.ABU]: 2.5, [T.SAWAH]: 1.4, [T.JALAN]: 0.45 };

// Antrean prioritas (binary heap) kecil
export class Heap {
  constructor() {
    this.k = [];
    this.v = [];
  }
  push(key, val) {
    const { k, v } = this;
    let i = k.length;
    k.push(key);
    v.push(val);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (k[p] <= k[i]) break;
      [k[p], k[i]] = [k[i], k[p]];
      [v[p], v[i]] = [v[i], v[p]];
      i = p;
    }
  }
  pop() {
    const { k, v } = this;
    const top = v[0];
    const lk = k.pop();
    const lv = v.pop();
    if (k.length) {
      k[0] = lk;
      v[0] = lv;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1;
        const r = l + 1;
        let m = i;
        if (l < k.length && k[l] < k[m]) m = l;
        if (r < k.length && k[r] < k[m]) m = r;
        if (m === i) break;
        [k[m], k[i]] = [k[i], k[m]];
        [v[m], v[i]] = [v[i], v[m]];
        i = m;
      }
    }
    return top;
  }
  get size() {
    return this.k.length;
  }
}

export function buatJalan(G, pairs) {
  const { ter } = G;
  const I = (x, y) => y * W + x;
  const g = new Float32Array(W * H);
  const from = new Int32Array(W * H);
  for (const [a, b] of pairs) {
    const start = I(a[0], a[1]);
    const goal = I(b[0], b[1]);
    g.fill(Infinity);
    from.fill(-1);
    const open = new Heap();
    open.push(0, start);
    g[start] = 0;
    let found = false;
    while (open.size) {
      const i = open.pop();
      if (i === goal) {
        found = true;
        break;
      }
      const x = i % W;
      const y = (i / W) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = I(nx, ny);
        let c = BIAYA[ter[j]];
        if (c === undefined) {
          if (j !== goal) continue;
          c = 1;
        }
        // hindari menyusuri tepi pantai
        if (G.toSea[j] <= 1) c += 0.8;
        const ng = g[i] + c;
        if (ng < g[j]) {
          g[j] = ng;
          from[j] = i;
          open.push(ng + (Math.abs(nx - b[0]) + Math.abs(ny - b[1])) * 0.45, j);
        }
      }
    }
    if (!found) continue;
    for (let i = from[goal]; i !== -1 && i !== start; i = from[i]) ter[i] = T.JALAN;
  }
}

// Petak air terdekat (yang bersebelahan dengan darat yang bisa dipijak) untuk melabuhkan kapal
export function labuh(G, at) {
  const { ter } = G;
  const [px, py] = at;
  let best = null;
  let bd = 1e9;
  for (let y = py - 8; y <= py + 8; y++) {
    for (let x = px - 8; x <= px + 8; x++) {
      if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) continue;
      if (!AIR(ter[y * W + x])) continue;
      let pantai = false;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (DARAT_BISA(ter[(y + dy) * W + x + dx])) pantai = true;
      if (!pantai) continue;
      const d = Math.hypot(x - px, y - py);
      if (d < bd) [bd, best] = [d, [x, y]];
    }
  }
  return best;
}
