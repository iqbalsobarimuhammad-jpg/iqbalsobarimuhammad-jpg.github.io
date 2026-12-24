// SANG DALANG: "otak" dunia terbuka Nusantara.
// Seperti dalang yang menggerakkan wayang, modul ini menjalankan dunia sendiri: jam dan hari berjalan,
// kota bisa diduduki, dijarah, berpesta, atau dilanda wabah; rombongan (Pasukan Bayang, bajak laut, kafilah,
// pemburu, perampok, biang monster, pendekar kelana, laskar sekutu) benar-benar berjalan di peta.
// Semua keputusan ditimbang dari keadaan dunia DAN cara pemain bermain:
//  - kota yang sering ditolong Banyu justru jadi sasaran balas dendam Mahesa,
//  - Pasukan Bayang menyerang di tempat yang jauh dari Banyu,
//  - wilayah yang sering dipakai berburu memunculkan biang monster,
//  - kantong tebal mengundang perampok, sering kabur membuat musuh makin berani,
//  - kota yang dibiarkan diduduki akan dijarah, kota yang dibantu akan berpesta,
//  - saat kelompok sekarat, Dalang menahan musuh dan mengirim pedagang keliling.
// Keadaan disimpan di flags.dunia (ikut tersimpan bersama permainan). Modul ini murni logika (bisa diuji di node).
import { W, H, T, AIR, DARAT_BISA, labuh, Heap } from './nusantara.js';
import { TEMPAT, TEMPAT_ID } from './tempat.js';
import { ZONES, MONSTERS } from '../battle/data.js';

export const MENIT_PETAK = { darat: 2.2, laut: 1.4 }; // waktu dunia per petak yang ditempuh pemain
const HARI = 1440;
export const KOTA_D = TEMPAT.filter((t) => t.kota).map((t) => t.id);
const PERTAHANAN = { saunggalih: 0.25, ugi: 0.8, swarna: 0.9, giri: 1, pandan: 1.1, blambang: 1, lada: 0.8, sungai: 0.7, lontar: 0.6 };
const nama = (id) => TEMPAT_ID[id]?.name.split(',')[0] ?? id;

// Jenis rombongan. laju = petak per menit dunia. kejar = radius mengejar pemain (petak).
export const JENIS = {
  pasukan: { nama: 'Pasukan Bayang', pihak: 'musuh', laut: false, laju: 1 / 7, ikon: 'rb-pasukan' },
  kapalBayang: { nama: 'Kapal Bayang', pihak: 'musuh', laut: true, laju: 1 / 4.5, ikon: 'rb-kapalhitam' },
  bajak: { nama: 'Bajak Laut', pihak: 'musuh', laut: true, laju: 1 / 4, ikon: 'rb-bajak', kejar: 8, rad: 12 },
  pemburu: { nama: 'Pemburu Bayang', pihak: 'musuh', laut: false, laju: 1 / 3.6, ikon: 'rb-pemburu', kejar: 10, rad: 18 },
  perampok: { nama: 'Perampok', pihak: 'musuh', laut: false, laju: 1 / 4.4, ikon: 'rb-perampok', kejar: 7, rad: 10 },
  biang: { nama: 'Biang Wabah', pihak: 'musuh', laut: false, laju: 1 / 10, ikon: 'rb-biang', kejar: 4, rad: 7, berani: true },
  kafilah: { nama: 'Kafilah Dagang', pihak: 'netral', laut: false, laju: 1 / 8, ikon: 'rb-kafilah' },
  kapalDagang: { nama: 'Kapal Dagang', pihak: 'netral', laut: true, laju: 1 / 5, ikon: 'rb-kapaldagang' },
  pendekar: { nama: 'Pendekar Kelana', pihak: 'netral', laut: false, laju: 1 / 14, ikon: 'rb-pendekar', rad: 4 },
  kujang: { nama: 'Laskar Kujang Saunggalih', pihak: 'kawan', laut: false, laju: 1 / 5, ikon: 'rb-kujang', rad: 45 },
  pinisi: { nama: 'Pinisi Ugi', pihak: 'kawan', laut: true, laju: 1 / 3.5, ikon: 'rb-pinisi', rad: 50 },
};
const MUSUH_DARAT = new Set(['pasukan', 'pemburu', 'perampok']);
const MUSUH_LAUT = new Set(['bajak', 'kapalBayang']);

// ---------------- acak yang tersimpan (tiap permainan berbeda, tapi konsisten saat dimuat) ----------------
function acak(st) {
  let t = (st.seed = (st.seed + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const peluang = (st, p) => acak(st) < p;
function pilihBobot(st, list) {
  const tot = list.reduce((a, x) => a + Math.max(0, x[1]), 0);
  if (tot <= 0) return null;
  let r = acak(st) * tot;
  for (const [it, w] of list) {
    r -= Math.max(0, w);
    if (r <= 0) return it;
  }
  return list[list.length - 1][0];
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------------- keadaan ----------------
export function siapkan(flags) {
  if (flags.dunia?.v === 1) return flags.dunia;
  const bab = flags.bab ?? 1;
  const st = {
    v: 1,
    seed: (Math.random() * 2 ** 31) | 0,
    menit: 6 * 60,
    kota: {},
    rep: { rakyat: 0, bayang: Math.max(0, (bab - 2) * 8) },
    prof: { menang: 0, kabur: 0, kalah: 0, bebaskan: 0, cegat: 0, abaikan: 0, sedekah: 0, bajak: 0, biang: 0, duel: 0, pesta: 0, laut: 0 },
    amarah: {},
    rb: [],
    log: [],
    nid: 1,
    ai: { bosan: 0, tegang: 0 },
  };
  for (const id of KOTA_D) st.kota[id] = { st: 'aman', sejak: 1, makmur: 50 + Math.floor(acak(st) * 25), dukung: 0 };
  flags.dunia = st;
  return st;
}

export function waktu(st) {
  const hari = Math.floor(st.menit / HARI) + 1;
  const m = st.menit % HARI;
  const jam = Math.floor(m / 60);
  const mnt = Math.floor(m % 60);
  const bagian = jam >= 4 && jam < 10 ? 'Pagi' : jam >= 10 && jam < 15 ? 'Siang' : jam >= 15 && jam < 18 ? 'Sore' : 'Malam';
  const j = m / 60;
  let gelap = 0;
  if (j >= 17.5 && j < 20) gelap = ((j - 17.5) / 2.5) * 0.55;
  else if (j >= 20 || j < 4.5) gelap = 0.55;
  else if (j >= 4.5 && j < 6.5) gelap = (1 - (j - 4.5) / 2) * 0.55;
  const senja = j >= 16.5 && j < 19.5 ? 1 - Math.abs(j - 18) / 1.5 : j >= 4.5 && j < 7 ? 1 - Math.abs(j - 5.75) / 1.25 : 0;
  return { hari, jam, mnt, bagian, gelap, senja: clamp(senja, 0, 1), malam: jam >= 20 || jam < 5 };
}

const isl = (G, at) => G.isl[at[1] * W + at[0]];
const okAt = (G, x, y, laut) => {
  const tx = Math.floor(x);
  const ty = Math.floor(y);
  if (tx < 1 || ty < 1 || tx >= W - 1 || ty >= H - 1) return false;
  const t = G.ter[ty * W + tx];
  return laut ? AIR(t) : DARAT_BISA(t);
};
const dekatTempat = (x, y, r) => TEMPAT.some((t) => Math.hypot(t.at[0] + 0.5 - x, t.at[1] + 0.5 - y) < r);

// petak air di pantai terdekat (pelabuhan), mencari lebih jauh dari labuh() biasa
function pelabuhan(G, at) {
  const l = labuh(G, at);
  if (l) return l;
  let best = null;
  let bd = 1e9;
  for (let y = at[1] - 26; y <= at[1] + 26; y++) {
    for (let x = at[0] - 26; x <= at[0] + 26; x++) {
      if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1 || !AIR(G.ter[y * W + x])) continue;
      if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => DARAT_BISA(G.ter[(y + dy) * W + x + dx]))) continue;
      const d = Math.hypot(x - at[0], y - at[1]);
      if (d < bd) [bd, best] = [d, [x, y]];
    }
  }
  return best;
}

// petak darat yang bisa dipijak di sekitar sebuah tempat
function pijakan(G, [x, y]) {
  for (let r = 1; r <= 4; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (DARAT_BISA(G.ter[(y + dy) * W + x + dx])) return [x + dx, y + dy];
  return null;
}

// ---------------- pencarian jalur (A*, 8 arah) ----------------
const BIAYA_D = { [T.JALAN]: 0.55, [T.RUMPUT]: 1, [T.SAWAH]: 1.1, [T.PASIR]: 1.2, [T.HUTAN]: 1.7, [T.RIMBA]: 2.3, [T.BUKIT]: 2, [T.ABU]: 1.6 };
let BUF = null;
export function cariJalan(G, a, b, laut, maxN = 120000) {
  if (!a || !b) return null;
  const { ter } = G;
  const ok = (i) => (laut ? AIR(ter[i]) : DARAT_BISA(ter[i]));
  const start = a[1] * W + a[0];
  const goal = b[1] * W + b[0];
  if (!ok(start) || !ok(goal)) return null;
  BUF ??= { g: new Float32Array(W * H), from: new Int32Array(W * H) };
  const { g, from } = BUF;
  g.fill(Infinity);
  from.fill(-1);
  const open = new Heap();
  open.push(0, start);
  g[start] = 0;
  let n = 0;
  let found = false;
  while (open.size && n++ < maxN) {
    const i = open.pop();
    if (i === goal) {
      found = true;
      break;
    }
    const x = i % W;
    const y = (i / W) | 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 1 || ny < 1 || nx >= W - 1 || ny >= H - 1) continue;
        const j = ny * W + nx;
        if (!ok(j)) continue;
        if (dx && dy && (!ok(y * W + nx) || !ok(ny * W + x))) continue;
        const c = (dx && dy ? 1.414 : 1) * (laut ? (ter[j] === T.DANGKAL ? 1.15 : 1) : BIAYA_D[ter[j]] ?? 1.5);
        const ng = g[i] + c;
        if (ng < g[j]) {
          g[j] = ng;
          from[j] = i;
          open.push(ng + Math.hypot(nx - b[0], ny - b[1]) * (laut ? 1.05 : 0.85), j);
        }
      }
    }
  }
  if (!found) return null;
  const out = [];
  for (let i = goal; i !== -1; i = from[i]) out.push(i % W, (i / W) | 0);
  const p = [];
  for (let k = out.length - 2; k >= 0; k -= 2) p.push(out[k], out[k + 1]);
  return p;
}

// ---------------- rombongan ----------------
function baru(st, j, [x, y], o = {}) {
  const r = { id: st.nid++, j, x: x + 0.5, y: y + 0.5, lv: 5, home: [x + 0.5, y + 0.5], jeda: 0, kenal: false, ...o };
  st.rb.push(r);
  return r;
}
function hapus(st, r) {
  st.rb = st.rb.filter((x) => x !== r);
}

// Titik acak yang bisa dipijak (atau diarungi) di cincin sekitar (cx, cy)
function titikSekitar(st, G, cx, cy, rMin, rMax, laut, pulau = null) {
  for (let k = 0; k < 40; k++) {
    const a = acak(st) * Math.PI * 2;
    const d = rMin + acak(st) * (rMax - rMin);
    const x = Math.floor(cx + Math.cos(a) * d);
    const y = Math.floor(cy + Math.sin(a) * d);
    if (!okAt(G, x + 0.5, y + 0.5, laut)) continue;
    if (!laut && pulau && G.isl[y * W + x] !== pulau) continue;
    if (!laut && dekatTempat(x + 0.5, y + 0.5, 3.5)) continue;
    return [x, y];
  }
  return null;
}

function coba(G, r, ux, uy, s, laut) {
  const nx = r.x + ux * s;
  const ny = r.y + uy * s;
  if (okAt(G, nx, ny, laut)) return ((r.x = nx), (r.y = ny), true);
  if (ux && okAt(G, nx, r.y, laut)) return ((r.x = nx), true);
  if (uy && okAt(G, r.x, ny, laut)) return ((r.y = ny), true);
  return false;
}

function arahBaru(st, r) {
  const a = acak(st) * Math.PI * 2;
  r.hx = Math.cos(a);
  r.hy = Math.sin(a);
}

// Satu langkah kecil (<= 0.5 petak)
function langkah(st, r, s, ctx) {
  const G = ctx.G;
  const J = JENIS[r.j];
  r.mode = 'jalan';
  // Mengejar / lari dari pemain
  if (J.kejar && st.menit >= r.jeda && !!ctx.naik === J.laut) {
    const dx = ctx.x - r.x;
    const dy = ctx.y - r.y;
    const d = Math.hypot(dx, dy) || 0.001;
    if (d < J.kejar) {
      if (!J.berani && ctx.plv >= r.lv + 7) {
        if (coba(G, r, -dx / d, -dy / d, s, J.laut)) return void (r.mode = 'lari');
      } else if (!ctx.aman) {
        if (coba(G, r, dx / d, dy / d, Math.min(s, d), J.laut)) return void (r.mode = 'kejar');
      }
    }
  }
  // Laskar sekutu memburu musuh terdekat
  if (J.pihak === 'kawan') {
    let best = null;
    let bd = 16;
    for (const o of st.rb) {
      if (JENIS[o.j].pihak !== 'musuh' || JENIS[o.j].laut !== J.laut || o.j === 'biang') continue;
      const d = Math.hypot(o.x - r.x, o.y - r.y);
      if (d < bd) [bd, best] = [d, o];
    }
    if (best && coba(G, r, (best.x - r.x) / bd, (best.y - r.y) / bd, Math.min(s, bd), J.laut)) return void (r.mode = 'buru');
  }
  // Menyusuri jalur
  if (r.p) {
    r.i = (r.i ?? 0) + s;
    const n = r.p.length / 2;
    const k = Math.floor(r.i);
    if (k >= n - 1) {
      r.x = r.p[(n - 1) * 2] + 0.5;
      r.y = r.p[(n - 1) * 2 + 1] + 0.5;
      r.tiba = true;
      return;
    }
    const f = r.i - k;
    r.x = r.p[k * 2] + 0.5 + (r.p[k * 2 + 2] - r.p[k * 2]) * f;
    r.y = r.p[k * 2 + 1] + 0.5 + (r.p[k * 2 + 3] - r.p[k * 2 + 1]) * f;
    return;
  }
  // Berkeliaran di sekitar rumahnya
  const rad = r.rad ?? J.rad ?? 8;
  const dh = Math.hypot(r.home[0] - r.x, r.home[1] - r.y);
  if (dh > rad) {
    r.hx = (r.home[0] - r.x) / dh;
    r.hy = (r.home[1] - r.y) / dh;
  } else if (r.hx === undefined || peluang(st, 0.04 * s * 4)) arahBaru(st, r);
  if (!coba(G, r, r.hx, r.hy, s, J.laut)) arahBaru(st, r);
}

function gerak(st, r, dm, ctx) {
  let s = JENIS[r.j].laju * dm;
  if (r.diam) return;
  let n = 0;
  while (s > 1e-6 && n++ < 800 && !r.tiba) {
    const k = Math.min(0.5, s);
    langkah(st, r, k, ctx);
    s -= k;
  }
}

// ---------------- berita & catatan ----------------
function kabarkan(st, out, teks, o = {}) {
  const b = { teks, hari: waktu(st).hari, ...o };
  out.push(b);
  st.log.unshift({ h: b.hari, t: teks, k: o.kota ?? null });
  if (st.log.length > 40) st.log.length = 40;
}

// ---------------- jalannya waktu ----------------
// ctx: { G, flags, plv, x, y (petak, pecahan), naik, aman (dekat tempat), hp (0..1), kepeng }
export function majukan(st, dm, ctx) {
  const out = [];
  if (!(dm > 0)) return out;
  const m0 = st.menit;
  st.menit += dm;
  if (ctx.naik) st.prof.laut += dm;
  for (const r of st.rb) gerak(st, r, dm, ctx);
  for (const r of [...st.rb]) if (r.tiba) tiba(st, r, ctx, out);
  for (const r of st.rb) if (!r.kenal && Math.hypot(r.x - ctx.x, r.y - ctx.y) < 11) r.kenal = true;
  antarRombongan(st, ctx, out);
  const h0 = Math.floor(m0 / 60);
  const h1 = Math.min(Math.floor(st.menit / 60), h0 + 24 * 10);
  for (let h = h0 + 1; h <= h1; h++) jamBaru(st, h, ctx, out);
  return out;
}

function jamBaru(st, h, ctx, out) {
  const jam = h % 24;
  const f = ctx.flags;
  st.ai.bosan += 1;
  st.ai.tegang *= 0.85;
  // habis masa
  for (const r of [...st.rb]) {
    if (r.umur && st.menit > r.umur) pergi(st, r, out);
    else if (r.j === 'perampok' && jam === 6) pergi(st, r, out);
  }
  if (jam === 6) hariBaru(st, ctx, out);
  // ---- Dalang menimbang apa yang terjadi berikutnya ----
  const bab = f.bab ?? 1;
  const hitung = (j) => st.rb.filter((r) => r.j === j).length;
  const dekat = dalangDekat(st, ctx); // seberapa "berani" Dalang mengganggu di dekat pemain
  const per = (sehari) => sehari / 24;

  // serbuan Pasukan Bayang (sebelum tamat dari Trowangga; sesudah tamat sisa-sisanya)
  let rSerbu = bab >= 2 ? 0.4 + Math.min(0.5, st.rep.bayang / 120) : 0;
  if (f.tamat) rSerbu = 0.12;
  if (f.geniAmpun) rSerbu *= 0.75;
  if (berani(st)) rSerbu *= 1.25;
  const susah = KOTA_D.filter((id) => ['dikuasai', 'terbakar'].includes(st.kota[id].st)).length;
  if (susah < (bab >= 4 ? 3 : 2) && hitung('pasukan') + hitung('kapalBayang') < 2 && peluang(st, per(rSerbu))) serbu(st, ctx, out);

  // bajak laut
  if (bab >= 2 && f.kapal && hitung('bajak') < 2 && peluang(st, per(0.35 * (f.ugiSekutu ? 0.6 : 1) * (st.prof.laut > 600 ? 1.4 : 1)))) bajak(st, ctx, out);
  // pelaut lama diincar bajak di dekatnya
  if (ctx.naik && st.prof.laut > 900 && hitung('bajak') < 2 && peluang(st, per(0.5) * dekat)) bajak(st, ctx, out, true);

  // kafilah & kapal dagang
  if (hitung('kafilah') + hitung('kapalDagang') < 3 && peluang(st, per(1.3))) dagang(st, ctx, out);
  // kelompok sekarat dan sepi: pedagang keliling datang mendekat
  if (ctx.hp < 0.4 && st.ai.bosan > 3 && !ctx.naik && peluang(st, 0.25) && !st.rb.some((r) => r.j === 'kafilah' && Math.hypot(r.x - ctx.x, r.y - ctx.y) < 20)) dagang(st, ctx, out, true);

  // pendekar kelana menantang
  if (bab >= 2 && hitung('pendekar') < 1 && peluang(st, per(0.3) * dekat)) pendekar(st, ctx, out);

  // biang wabah: muncul di wilayah yang terlalu sering dijadikan tempat berburu, atau acak
  if (ctx.plv >= 5 && hitung('biang') < 1) {
    const marah = Object.entries(st.amarah).sort((a, b) => b[1] - a[1])[0];
    if (marah && marah[1] >= 6 && peluang(st, per(1.2) * dekat)) wabah(st, ctx, out, marah[0]);
    else if (peluang(st, per(0.18))) wabah(st, ctx, out, null);
  }

  // pemburu kepala: makin terkenal di mata Bayang, makin sering diburu
  if (bab >= 3 && !f.tamat && st.rep.bayang >= 25 && hitung('pemburu') < 2 && peluang(st, per(0.5 * (st.rep.bayang / 50)) * dekat)) pemburu(st, ctx, out);

  // perampok malam mengincar kantong tebal
  const malam = jam >= 20 || jam < 4;
  if (malam && bab >= 2 && ctx.kepeng >= 600 && !ctx.naik && hitung('perampok') < 1 && peluang(st, Math.min(0.25, 0.05 * (ctx.kepeng / 1000)) * dekat)) perampok(st, ctx, out);

  // laskar sekutu (hasil pilihan cerita) menjaga wilayahnya
  if (f.jayasenaHidup && f.padangSelesai && hitung('kujang') < 1) {
    const a = titikSekitar(st, ctx.G, ...TEMPAT_ID.saunggalih.at, 3, 8, false);
    if (a) baru(st, 'kujang', a, { lv: ctx.plv + 2, home: [TEMPAT_ID.pandan.at[0] + 0.5, TEMPAT_ID.pandan.at[1] + 0.5] });
  }
  if (f.ugiSekutu && hitung('pinisi') < 1) {
    const a = pelabuhan(ctx.G, TEMPAT_ID.ugi.at);
    if (a) baru(st, 'pinisi', a, { lv: ctx.plv + 2 });
  }
}

// 0..2.5: makin lama sepi, makin berani Dalang mengirim sesuatu ke dekat pemain. Kalau kelompok sekarat atau
// baru saja bertarung terus, Dalang menahan diri.
function dalangDekat(st, ctx) {
  let k = clamp(0.4 + st.ai.bosan / 10, 0.4, 2.5);
  if (ctx.hp < 0.35) k *= 0.15;
  if (st.ai.tegang > 8) k *= 0.3;
  return k;
}
// pemain yang sering kabur membuat musuh makin berani
function berani(st) {
  const p = st.prof;
  return p.kabur >= 4 && p.kabur / Math.max(1, p.menang + p.kabur) > 0.3;
}

function hariBaru(st, ctx, out) {
  const { hari } = waktu(st);
  for (const id of KOTA_D) {
    const k = st.kota[id];
    if (k.st === 'dikuasai') {
      k.makmur = Math.max(0, k.makmur - 4);
      if (hari > k.batas) {
        k.st = 'terbakar';
        k.sejak = hari;
        k.dibantu = false;
        k.makmur = Math.max(0, k.makmur - 30);
        k.dukung = Math.max(-3, k.dukung - 1);
        st.rep.rakyat -= 6;
        st.prof.abaikan++;
        kabarkan(st, out, `Pasukan Bayang menjarah dan membakar ${nama(id)}. Warganya mengungsi ke hutan.`, { penting: true, kota: id });
      }
    } else if (k.st === 'terbakar') {
      if (hari - k.sejak >= (k.dibantu ? 3 : 7)) {
        k.st = 'aman';
        k.sejak = hari;
        k.makmur = Math.max(k.makmur, 25);
        kabarkan(st, out, `Warga ${nama(id)} mulai membangun kembali rumah-rumah mereka.`, { kota: id });
      }
    } else if (k.st === 'pesta') {
      if (hari >= k.sampai) {
        k.st = 'aman';
        k.ikutPesta = false;
      }
    } else if (k.st === 'wabah') {
      if (!st.rb.some((r) => r.j === 'biang' && r.kotaW === id)) k.st = 'aman';
    } else if (k.st === 'aman' && id !== 'trowangga') {
      k.makmur = clamp(k.makmur + (60 - k.makmur) * 0.08, 0, 100);
      const p = 0.03 + Math.max(0, k.makmur - 60) / 400 + Math.max(0, st.rep.rakyat) / 900 + Math.max(0, k.dukung) * 0.012;
      if (peluang(st, p)) {
        k.st = 'pesta';
        k.sampai = hari + 2;
        k.ikutPesta = false;
        kabarkan(st, out, `${nama(id)} menggelar pesta rakyat! Penginapan gratis dan harga toko turun.`, { penting: k.dukung > 0 || st.rep.rakyat > 15, kota: id });
      }
    }
  }
  // bajak laut menjarah pelabuhan di dekatnya
  for (const r of st.rb) {
    if (r.j !== 'bajak' || !r.kota || !peluang(st, 0.35)) continue;
    const k = st.kota[r.kota];
    k.makmur = Math.max(0, k.makmur - 8);
    kabarkan(st, out, `Bajak laut merompak perahu-perahu nelayan ${nama(r.kota)}.`, { kota: r.kota });
  }
  for (const z of Object.keys(st.amarah)) st.amarah[z] *= 0.8;
}

// ---------------- kejadian ----------------
function lvMusuh(ctx, plus) {
  return clamp(Math.round(ctx.plv + plus), 2, 40);
}

function serbu(st, ctx, out) {
  const G = ctx.G;
  const f = ctx.flags;
  const asal = TEMPAT_ID.trowangga.at;
  const pulauAsal = isl(G, asal);
  const cand = [];
  for (const id of KOTA_D) {
    if (id === 'trowangga') continue;
    const k = st.kota[id];
    if (k.st !== 'aman' && k.st !== 'pesta') continue;
    if (st.rb.some((r) => r.tuju === id)) continue;
    const t = TEMPAT_ID[id];
    const samaPulau = isl(G, t.at) === pulauAsal;
    if (!samaPulau && !f.kapal) continue; // sebelum punya kapal, hanya Tanah Wilwa
    let w = PERTAHANAN[id] ?? 1;
    w *= 1 + Math.max(0, k.dukung) * 0.5; // balas dendam: kota yang membantu Banyu
    const d = Math.hypot(t.at[0] - ctx.x, t.at[1] - ctx.y);
    w *= d > 35 ? 1.5 : d < 12 ? 0.3 : 0.8; // menyerang di tempat yang jauh dari Banyu
    if (samaPulau) w *= 1.3;
    if (id === 'saunggalih' && f.jayasenaHidup) w *= 0.4;
    if (id === 'ugi' && f.ugiSekutu) w *= 0.5;
    cand.push([id, w]);
  }
  const id = pilihBobot(st, cand);
  if (!id) return;
  const tuj = TEMPAT_ID[id];
  const lv = lvMusuh(ctx, (ctx.flags.bab ?? 1) >= 4 ? 1 : 0);
  let r = null;
  if (f.tamat) {
    // sisa-sisa Bayang muncul dari persembunyian di dekat sasaran
    const a = titikSekitar(st, G, ...tuj.at, 14, 26, false, isl(G, tuj.at));
    const b = pijakan(G, tuj.at);
    const p = a && cariJalan(G, a, b, false);
    if (p) r = baru(st, 'pasukan', a, { p, i: 0, tuju: id, lv, sisa: true });
  } else if (isl(G, tuj.at) === pulauAsal) {
    const a = pijakan(G, asal);
    const p = cariJalan(G, a, pijakan(G, tuj.at), false);
    if (p) r = baru(st, 'pasukan', a, { p, i: 0, tuju: id, lv });
  } else {
    const a = pelabuhan(G, asal);
    const p = cariJalan(G, a, pelabuhan(G, tuj.at), true);
    if (p) r = baru(st, 'kapalBayang', a, { p, i: 0, tuju: id, lv });
  }
  if (!r) return;
  r.kenal = true; // diumumkan lewat kabar angin
  const dari = f.tamat ? 'Sisa-sisa Pasukan Bayang keluar dari persembunyian' : r.j === 'kapalBayang' ? 'Kapal-kapal hitam Bayang berlayar dari Trowangga' : 'Pasukan Bayang berbaris keluar dari Trowangga';
  kabarkan(st, out, `${dari} menuju ${nama(id)}! Hadang mereka sebelum sampai.`, { penting: true, kota: id, rb: r.id });
}

function bajak(st, ctx, out, dekatPemain = false) {
  const G = ctx.G;
  let a = null;
  let kota = null;
  if (dekatPemain) a = titikSekitar(st, G, ctx.x, ctx.y, 9, 14, true);
  else {
    const pel = ['giri', 'ugi', 'swarna', 'lontar', 'blambang', 'pandan'].filter((id) => st.kota[id].st !== 'terbakar');
    kota = pel[Math.floor(acak(st) * pel.length)];
    const l = pelabuhan(G, TEMPAT_ID[kota].at);
    if (l) a = titikSekitar(st, G, l[0], l[1], 4, 9, true);
  }
  if (!a) return;
  const r = baru(st, 'bajak', a, { lv: lvMusuh(ctx, 1 + Math.floor(acak(st) * 3)), umur: st.menit + 6 * HARI, kota });
  if (dekatPemain) {
    r.kenal = true;
    kabarkan(st, out, 'Layar hitam terlihat di cakrawala. Bajak laut mengincar kapal kalian!', { penting: true, rb: r.id });
  } else kabarkan(st, out, `Bajak laut terlihat di perairan ${nama(kota)}. Harga di sana naik.`, { kota });
}

function dagang(st, ctx, out, dekatPemain = false) {
  const G = ctx.G;
  if (dekatPemain) {
    const a = titikSekitar(st, G, ctx.x, ctx.y, 5, 9, false, isl(G, [Math.floor(ctx.x), Math.floor(ctx.y)]));
    if (!a) return;
    const r = baru(st, 'kafilah', a, { lv: ctx.plv, umur: st.menit + HARI, keliling: true, rad: 3 });
    r.kenal = true;
    st.ai.bosan = 0;
    kabarkan(st, out, 'Seorang pedagang keliling terlihat tidak jauh dari sini. Mungkin dia menjual obat.', { penting: true, rb: r.id });
    return;
  }
  const ids = KOTA_D.filter((id) => st.kota[id].st !== 'terbakar' && (id !== 'trowangga' || ctx.flags.tamat));
  const a = ids[Math.floor(acak(st) * ids.length)];
  const lain = ids.filter((id) => id !== a);
  const sama = lain.filter((id) => isl(G, TEMPAT_ID[id].at) === isl(G, TEMPAT_ID[a].at));
  const b = sama.length && peluang(st, 0.6) ? sama[Math.floor(acak(st) * sama.length)] : lain[Math.floor(acak(st) * lain.length)];
  if (!b) return;
  const darat = isl(G, TEMPAT_ID[a].at) === isl(G, TEMPAT_ID[b].at);
  const pa = darat ? pijakan(G, TEMPAT_ID[a].at) : pelabuhan(G, TEMPAT_ID[a].at);
  const pb = darat ? pijakan(G, TEMPAT_ID[b].at) : pelabuhan(G, TEMPAT_ID[b].at);
  const p = cariJalan(G, pa, pb, !darat);
  if (!p || p.length < 8) return;
  baru(st, darat ? 'kafilah' : 'kapalDagang', pa, { p, i: 0, dari: a, tuju: b, lv: ctx.plv });
}

function pendekar(st, ctx, out) {
  if (ctx.naik) return;
  const G = ctx.G;
  const a = titikSekitar(st, G, ctx.x, ctx.y, 10, 16, false, isl(G, [Math.floor(ctx.x), Math.floor(ctx.y)]));
  if (!a) return;
  const r = baru(st, 'pendekar', a, { lv: lvMusuh(ctx, 2), umur: st.menit + 3 * HARI });
  st.ai.bosan = 0;
  kabarkan(st, out, 'Seorang pendekar kelana bercaping lebar terlihat di dekat sini, mencari lawan tanding.', { rb: r.id });
}

function wabah(st, ctx, out, zona) {
  const G = ctx.G;
  let a = null;
  if (zona && !ctx.naik) {
    a = titikSekitar(st, G, ctx.x, ctx.y, 8, 15, false, isl(G, [Math.floor(ctx.x), Math.floor(ctx.y)]));
  } else {
    const ids = KOTA_D.filter((id) => st.kota[id].st === 'aman' && id !== 'trowangga');
    const id = ids[Math.floor(acak(st) * ids.length)];
    if (id) a = titikSekitar(st, G, ...TEMPAT_ID[id].at, 6, 11, false, isl(G, TEMPAT_ID[id].at));
  }
  if (!a) return;
  // monster setempat yang jadi biang
  const zi = G.zona[a[1] * W + a[0]];
  const zid = ZONES[zi] ? zi : 'lereng';
  const pool = ZONES[zid].pool.filter((e) => MONSTERS[e[0]] && !['bayang', 'bayang2', 'utara'].includes(e[0]));
  const mon = (pool[Math.floor(acak(st) * pool.length)] ?? ['celeng'])[0];
  // kota terdekat ikut terancam
  let kotaW = null;
  let bd = 18;
  for (const id of KOTA_D) {
    const t = TEMPAT_ID[id];
    const d = Math.hypot(t.at[0] - a[0], t.at[1] - a[1]);
    if (d < bd && st.kota[id].st === 'aman') [bd, kotaW] = [d, id];
  }
  const r = baru(st, 'biang', a, { lv: lvMusuh(ctx, 3), mon, zona: zid, kotaW, umur: st.menit + 5 * HARI });
  if (zona) st.amarah[zona] = 0;
  if (kotaW) st.kota[kotaW].st = 'wabah';
  st.ai.bosan = 0;
  const m = MONSTERS[mon].name;
  kabarkan(st, out, zona ? `Bumi bergetar. Terlalu banyak darah tumpah di sini: Biang ${m} bangkit di dekatmu!` : `Biang ${m} mengamuk${kotaW ? ` di sekitar ${nama(kotaW)}` : ''}. Monster di sana makin ganas.`, { penting: !!zona || !!kotaW, kota: kotaW, rb: r.id });
  if (zona) r.kenal = true;
}

function pemburu(st, ctx, out) {
  if (ctx.naik) return;
  const G = ctx.G;
  const a = titikSekitar(st, G, ctx.x, ctx.y, 12, 17, false, isl(G, [Math.floor(ctx.x), Math.floor(ctx.y)]));
  if (!a) return;
  const r = baru(st, 'pemburu', a, { lv: lvMusuh(ctx, 1), umur: st.menit + 1.5 * HARI, home: [ctx.x, ctx.y] });
  st.ai.bosan = 0;
  kabarkan(st, out, 'Kau merasa diawasi. Pemburu bayaran Mahesa sedang melacak jejak kalian.', { penting: true, rb: r.id });
}

function perampok(st, ctx, out) {
  const G = ctx.G;
  const a = titikSekitar(st, G, ctx.x, ctx.y, 8, 12, false, isl(G, [Math.floor(ctx.x), Math.floor(ctx.y)]));
  if (!a) return;
  const r = baru(st, 'perampok', a, { lv: lvMusuh(ctx, 0), home: [ctx.x, ctx.y] });
  st.ai.bosan = 0;
  kabarkan(st, out, 'Bayangan-bayangan bergerak di balik semak. Ada yang mengincar kantong kepengmu.', { penting: true, rb: r.id });
}

// Rombongan sampai di tujuan
function tiba(st, r, ctx, out) {
  hapus(st, r);
  if (r.j === 'pasukan' || r.j === 'kapalBayang') {
    const k = st.kota[r.tuju];
    if (k.st === 'terbakar' || k.st === 'dikuasai') return;
    const { hari } = waktu(st);
    k.st = 'dikuasai';
    k.sejak = hari;
    k.batas = hari + 4 + (st.rep.rakyat > 30 ? 2 : 0) + (k.makmur > 70 ? 1 : 0);
    kabarkan(st, out, `${nama(r.tuju)} diduduki Pasukan Bayang! Warga memohon pertolongan.`, { penting: true, kota: r.tuju });
  } else if (r.j === 'kafilah' || r.j === 'kapalDagang') {
    const k = st.kota[r.tuju];
    if (k) k.makmur = Math.min(100, k.makmur + 6);
  }
}

// Rombongan pergi sendiri (habis waktunya)
function pergi(st, r, out) {
  hapus(st, r);
  if (r.j === 'biang') {
    if (r.kotaW) {
      const k = st.kota[r.kotaW];
      k.makmur = Math.max(0, k.makmur - 12);
      if (k.st === 'wabah') k.st = 'aman';
      kabarkan(st, out, `Biang ${MONSTERS[r.mon]?.name ?? 'monster'} meninggalkan ${nama(r.kotaW)}, tapi ladang-ladang di sana sudah rusak.`, { kota: r.kotaW });
    }
  } else if (r.j === 'bajak' && r.kota) kabarkan(st, out, `Bajak laut meninggalkan perairan ${nama(r.kota)} dengan kapal penuh rampasan.`, { kota: r.kota });
}

// Rombongan saling bertemu di jalan: perampokan, dan pertempuran laskar sekutu melawan Bayang/bajak
function antarRombongan(st, ctx, out) {
  const rb = st.rb;
  const mati = new Set();
  for (let a = 0; a < rb.length; a++) {
    for (let b = a + 1; b < rb.length; b++) {
      const A = rb[a];
      const B = rb[b];
      if (mati.has(A) || mati.has(B)) continue;
      if (Math.hypot(A.x - B.x, A.y - B.y) > 1.3) continue;
      const pas = (x, y) => (x(A) && y(B) ? [A, B] : x(B) && y(A) ? [B, A] : null);
      // perampokan kafilah
      const rampok = pas((r) => MUSUH_DARAT.has(r.j), (r) => r.j === 'kafilah') ?? pas((r) => MUSUH_LAUT.has(r.j), (r) => r.j === 'kapalDagang');
      if (rampok) {
        const [m, k] = rampok;
        mati.add(k);
        const asal = st.kota[k.dari];
        if (asal) asal.makmur = Math.max(0, asal.makmur - 6);
        kabarkan(st, out, `${JENIS[k.j].nama}${k.dari ? ` dari ${nama(k.dari)}` : ''} dirampok ${JENIS[m.j].nama.toLowerCase()} di tengah jalan.`, { kota: k.dari });
        continue;
      }
      // laskar sekutu melawan musuh
      const tempur = pas((r) => r.j === 'kujang', (r) => MUSUH_DARAT.has(r.j)) ?? pas((r) => r.j === 'pinisi', (r) => MUSUH_LAUT.has(r.j));
      if (tempur) {
        const [s, m] = tempur;
        const p = clamp(0.58 + (s.lv - m.lv) * 0.03, 0.25, 0.85);
        if (peluang(st, p)) {
          mati.add(m);
          kabarkan(st, out, `${JENIS[s.j].nama} memukul mundur ${JENIS[m.j].nama}${m.tuju ? ` yang hendak menyerbu ${nama(m.tuju)}` : ''}!`, { penting: Math.hypot(m.x - ctx.x, m.y - ctx.y) < 25, kota: m.tuju });
        } else {
          mati.add(s);
          kabarkan(st, out, `${JENIS[s.j].nama} kalah melawan ${JENIS[m.j].nama}. Mereka akan kembali setelah memulihkan diri.`);
        }
      }
    }
  }
  if (mati.size) st.rb = st.rb.filter((r) => !mati.has(r));
}

// ---------------- pemain bertemu rombongan ----------------
export function sentuhan(st, x, y, naik) {
  for (const r of st.rb) {
    if (st.menit < r.jeda || JENIS[r.j].laut !== !!naik) continue;
    if (Math.hypot(r.x - x, r.y - y) < (JENIS[r.j].laut ? 1 : 0.9)) return r;
  }
  return null;
}

const T_BAYANG = 0x8c7ab8;
export function musuhUntuk(st, r, ctx) {
  const lv = r.lv;
  const bab = ctx.flags.bab ?? 1;
  const n = clamp(Math.ceil(ctx.n / 2) + 1, 2, 4);
  const isi = (f) => Array.from({ length: n }, (_, i) => f(i));
  switch (r.j) {
    case 'pasukan':
    case 'kapalBayang':
      return isi((i) => ({ id: bab >= 4 && i === 1 ? 'utara' : i % 2 ? 'bayang2' : 'bayang', lv: lv - (i > 1 ? 1 : 0) }));
    case 'pemburu':
      return [{ id: 'bayang2', lv: lv + 1, name: 'Pemburu Bayang', tint: T_BAYANG }, { id: 'bayang', lv, name: 'Pemburu Bayang', tint: T_BAYANG }, ...(n > 2 ? [{ id: 'bayang', lv, name: 'Pemburu Bayang', tint: T_BAYANG }] : [])];
    case 'perampok':
      return isi((i) => ({ id: i ? 'bayang' : 'bayang2', lv, name: 'Perampok', tint: 0xc89a6a }));
    case 'bajak':
      return [{ id: 'bayang2', lv: lv + 1, name: 'Kepala Bajak', tint: 0xd9a46c }, { id: 'bayang', lv, name: 'Bajak Laut', tint: 0xd9a46c }, { id: 'gurita', lv }, ...(n > 3 ? [{ id: 'todak', lv }] : [])];
    case 'biang':
      return [{ id: r.mon, lv: lv + 2, name: `Biang ${MONSTERS[r.mon].name}`, big: 1.4, tint: 0xd08aff, pos: [300, 370] }, { id: r.mon, lv: lv - 1 }, { id: r.mon, lv: lv - 1 }];
    case 'pendekar':
      return [{ id: 'senapati', lv: lv + 1, name: 'Pendekar Kelana', tint: 0x9ad8ff, pos: [300, 360] }];
    default:
      return [{ id: 'bayang', lv }];
  }
}

// Akibat mengalahkan rombongan. Mengembalikan hadiah dan kalimat.
export function menang(st, r, ctx) {
  hapus(st, r);
  st.ai.bosan = 0;
  const lv = r.lv;
  const h = { kepeng: 0, items: {}, teks: [] };
  const naikRep = (k, v) => (st.rep[k] = (st.rep[k] ?? 0) + v);
  switch (r.j) {
    case 'pasukan':
    case 'kapalBayang': {
      h.kepeng = 40 + lv * 8;
      h.items.jamu = 2;
      st.prof.cegat++;
      naikRep('rakyat', 5);
      naikRep('bayang', 6);
      const k = st.kota[r.tuju];
      if (k) k.dukung += 1;
      h.teks.push(`Pasukan yang hendak menyerbu ${nama(r.tuju)} tercerai-berai! Kabar ini pasti cepat menyebar.`);
      st.log.unshift({ h: waktu(st).hari, t: `Banyu menghadang pasukan Bayang yang hendak menyerbu ${nama(r.tuju)}.`, k: r.tuju });
      break;
    }
    case 'pemburu':
      h.kepeng = 30 + lv * 6;
      h.items.madu = 1;
      naikRep('bayang', 4);
      h.teks.push('Para pemburu bayaran lari tunggang-langgang. Mahesa pasti makin geram.');
      break;
    case 'perampok':
      h.kepeng = 60 + lv * 10;
      naikRep('rakyat', 2);
      h.teks.push('Perampok kabur meninggalkan kantong-kantong rampasan mereka.');
      break;
    case 'bajak': {
      h.kepeng = 80 + lv * 10;
      h.items.ramuan = 1;
      st.prof.bajak++;
      naikRep('rakyat', 3);
      const k = st.kota[r.kota];
      if (k) {
        k.makmur = Math.min(100, k.makmur + 8);
        k.dukung += 1;
      }
      h.teks.push(`Kapal bajak laut karam! ${r.kota ? `Nelayan ${nama(r.kota)} bisa melaut lagi.` : 'Laut kembali tenang.'}`);
      st.log.unshift({ h: waktu(st).hari, t: `Banyu menenggelamkan kapal bajak laut${r.kota ? ` di perairan ${nama(r.kota)}` : ''}.`, k: r.kota ?? null });
      break;
    }
    case 'biang': {
      h.kepeng = 60 + lv * 8;
      h.items.madu = 2;
      h.items.minyak = 1;
      st.prof.biang++;
      naikRep('rakyat', 4);
      if (r.kotaW) {
        const k = st.kota[r.kotaW];
        if (k.st === 'wabah') k.st = 'aman';
        k.dukung += 1;
      }
      if (r.zona) st.amarah[r.zona] = 0;
      h.teks.push(`Biang ${MONSTERS[r.mon].name} tumbang. Monster-monster di sekitarnya kembali tenang.`);
      st.log.unshift({ h: waktu(st).hari, t: `Banyu menumpas Biang ${MONSTERS[r.mon].name}${r.kotaW ? ` di dekat ${nama(r.kotaW)}` : ''}.`, k: r.kotaW ?? null });
      break;
    }
    case 'pendekar':
      h.kepeng = 50 + lv * 5;
      h.items.minyak = 1;
      st.prof.duel++;
      h.teks.push('Pendekar Kelana: "Hebat! Sudah lama aku tidak kalah. Terimalah ini sebagai tanda hormat."');
      break;
  }
  return h;
}

export function catatTarung(st, hasil, zona) {
  if (hasil === 'menang') {
    st.prof.menang++;
    if (zona) st.amarah[zona] = (st.amarah[zona] ?? 0) + 1;
  } else if (hasil === 'kabur') st.prof.kabur++;
  st.ai.tegang += 3;
  st.ai.bosan = 0;
}

// ---------------- kota ----------------
export function bebaskan(st, id) {
  const k = st.kota[id];
  k.st = 'aman';
  k.sejak = waktu(st).hari;
  k.makmur = Math.min(100, k.makmur + 10);
  k.dukung += 2;
  st.rep.rakyat += 8;
  st.rep.bayang += 8;
  st.prof.bebaskan++;
  st.log.unshift({ h: waktu(st).hari, t: `Banyu membebaskan ${nama(id)} dari Pasukan Bayang.`, k: id });
}
export function sumbang(st, id, kepeng) {
  const k = st.kota[id];
  k.dibantu = true;
  k.makmur = Math.min(100, k.makmur + 10);
  k.dukung += 1;
  st.rep.rakyat += 3;
  st.prof.sedekah += kepeng;
  st.log.unshift({ h: waktu(st).hari, t: `Banyu menyumbang untuk membangun kembali ${nama(id)}.`, k: id });
}
export function singgah(st, id) {
  // sering menginap/berbelanja = warga makin akrab (dan Mahesa makin curiga pada kota itu)
  const k = st.kota[id];
  if (k) k.dukung = Math.min(6, k.dukung + 0.25);
}

export function hargaKali(st, id) {
  const k = st.kota[id];
  let m = 1;
  if (k?.st === 'dikuasai') m *= 1.5;
  if (k?.st === 'pesta') m *= 0.7;
  if (k?.makmur < 30) m *= 1.2;
  if (st.rb.some((r) => r.j === 'bajak' && r.kota === id)) m *= 1.25;
  m *= 1 - clamp(st.rep.rakyat, -40, 60) / 300;
  return Math.round(m * 100) / 100;
}

// Pengaruh pada pertemuan monster biasa: malam dan biang membuat monster lebih sering dan lebih kuat
export function pengaruhMonster(st, x, y, naik) {
  const w = waktu(st);
  let kali = w.malam ? 1.35 : 1;
  let lv = w.malam ? 1 : 0;
  let tambah = 0;
  if (!naik && st.rb.some((r) => r.j === 'biang' && Math.hypot(r.x - x, r.y - y) < 16)) {
    kali *= 1.7;
    lv += 3;
    tambah = 1;
  }
  if (berani(st)) kali *= 1.15;
  return { kali, lv, tambah };
}

// ---------------- kabar angin ----------------
function arah(dx, dy) {
  const a = (Math.atan2(dy, dx) * 180) / Math.PI;
  const n = ['timur', 'tenggara', 'selatan', 'barat daya', 'barat', 'barat laut', 'utara', 'timur laut'];
  return n[(Math.round(a / 45) + 8) % 8];
}
const ORANG = ['Pedagang', 'Nelayan', 'Petani', 'Pemuda desa', 'Nenek tua', 'Penjaga', 'Juragan', 'Bocah', 'Tukang perahu', 'Penjual jamu'];

export function kabarDunia(st, id, ctx) {
  const t = TEMPAT_ID[id];
  const [ax, ay] = t.at;
  const k = st.kota[id];
  const lines = [];
  const orang = () => ORANG[Math.floor(Math.random() * ORANG.length)];
  const say = (text) => lines.push({ who: orang(), text });
  // keadaan kota sendiri
  if (k?.st === 'dikuasai') say(`(berbisik) Prajurit Bayang menguasai ${nama(id)} sejak hari ke-${k.sejak}. Kalau sampai hari ke-${k.batas} tidak ada yang menolong... mereka akan menjarah semuanya.`);
  if (k?.st === 'terbakar') say(`Rumah kami tinggal arang. ${k.dibantu ? 'Untung ada sumbangan kalian, kami bisa cepat membangun lagi.' : 'Butuh waktu lama untuk membangunnya lagi.'}`);
  if (k?.st === 'pesta') say('Ayo ikut berpesta! Hasil panen tahun ini melimpah.');
  if (k?.dukung >= 2 && st.rep.bayang >= 20) say('Hati-hati, Nak. Orang bilang Mahesa suka membalas dendam pada desa yang menolong kalian.');
  // rombongan di sekitar (kabar angin membuatnya muncul di peta)
  const dekat = st.rb
    .filter((r) => JENIS[r.j].pihak !== 'kawan')
    .map((r) => [r, Math.hypot(r.x - ax, r.y - ay)])
    .filter(([, d]) => d < 50)
    .sort((a, b) => a[1] - b[1])
    .slice(0, 2);
  for (const [r, d] of dekat) {
    r.kenal = true;
    const di = d < 6 ? 'dekat sekali dari sini' : `di ${arah(r.x - ax, r.y - ay)} sini`;
    const s = {
      pasukan: `Pasukan Bayang sedang berbaris ke ${nama(r.tuju)}. Terakhir terlihat ${di}.`,
      kapalBayang: `Kapal-kapal hitam Bayang berlayar ke arah ${nama(r.tuju)}. Terlihat ${di}.`,
      bajak: `Bajak laut berkeliaran di perairan ${di}. Kapal dagang takut berlayar.`,
      kafilah: `Ada kafilah dagang lewat ${di}. Barangnya lengkap, lho.`,
      kapalDagang: `Kapal dagang dari seberang terlihat ${di}.`,
      pemburu: `Orang-orang bertopeng menanyakan rombongan pemuda Kalisari. Mereka terlihat ${di}...`,
      perampok: 'Hati-hati kalau berjalan malam. Perampok mengincar orang berkantong tebal.',
      biang: `Biang ${MONSTERS[r.mon]?.name ?? 'monster'} mengamuk ${di}. Monster-monster jadi ganas, apalagi malam hari.`,
      pendekar: `Seorang pendekar kelana bercaping menantang siapa saja ${di}.`,
    }[r.j];
    if (s) say(s);
  }
  // kota lain yang sedang menderita
  const susah = KOTA_D.filter((o) => o !== id && ['dikuasai', 'terbakar'].includes(st.kota[o].st));
  if (susah.length && lines.length < 3) {
    const o = susah[Math.floor(Math.random() * susah.length)];
    say(st.kota[o].st === 'dikuasai' ? `Kabarnya ${nama(o)} diduduki Pasukan Bayang. Kasihan warganya.` : `${nama(o)} sudah dijarah habis. Pengungsinya ada yang sampai ke sini.`);
  }
  // komentar tentang Banyu sendiri: dunia mengingat apa yang dia lakukan
  const p = st.prof;
  const kom = [];
  const jasa = st.log.find((l) => /^Banyu /.test(l.t));
  if (jasa) kom.push(`Kudengar ${jasa.t.replace(/^Banyu /, 'kau ')} Nama Banyu mulai disebut-sebut di warung.`);
  if (berani(st)) kom.push('Katanya rombongan Banyu sering lari dari pertarungan. Monster dan Pasukan Bayang jadi makin berani, tahu?');
  if (p.abaikan >= 1 && st.rep.rakyat < 5) kom.push('Waktu desa-desa dijarah, ke mana saja kalian? Rakyat butuh lebih dari sekadar janji.');
  if (st.rep.bayang >= 40) kom.push('Pasukan Bayang menempel gambar wajahmu di gerbang-gerbang. Hadiah untuk kepalamu besar sekali.');
  if (ctx.kepeng >= 1200 && p.sedekah < 50) kom.push('Kantongmu tebal sekali. Hati-hati, perampok punya hidung yang tajam.');
  if (p.sedekah >= 100) kom.push('Orang-orang tidak lupa sumbanganmu untuk desa yang terbakar. Semoga Gusti membalas.');
  if (p.biang >= 2) kom.push('Kau yang menumpas biang-biang monster itu, kan? Anak-anak di sini menirukan jurusmu.');
  if (kom.length && lines.length < 4) say(kom[Math.floor(Math.random() * kom.length)]);
  return lines.slice(0, 4);
}

// ---------------- akhir cerita ----------------
export function gelar(st) {
  const p = st.prof;
  if (p.bebaskan + p.cegat >= 4) return 'Perisai Rakyat';
  if (p.biang >= 3) return 'Pemburu Biang';
  if (p.bajak >= 3) return 'Penakluk Bajak Laut';
  if (p.sedekah >= 200) return 'Tangan Dermawan';
  if (berani(st)) return 'Si Kaki Angin';
  if (p.abaikan >= 3) return 'Pahlawan yang Datang Terlambat';
  if (p.duel >= 2) return 'Pendekar Muda';
  return 'Pengelana Nusantara';
}

export function epilogDalang(st) {
  const w = waktu(st);
  const p = st.prof;
  const jasa = [];
  if (p.bebaskan) jasa.push(`membebaskan ${p.bebaskan} kota`);
  if (p.cegat) jasa.push(`menghadang ${p.cegat} pasukan Bayang`);
  if (p.bajak) jasa.push(`menenggelamkan ${p.bajak} kapal bajak laut`);
  if (p.biang) jasa.push(`menumpas ${p.biang} biang monster`);
  const terbakar = KOTA_D.filter((id) => st.kota[id].st === 'terbakar').map(nama);
  let s = `Dalam ${w.hari} hari perjalanan, Banyu ${jasa.length ? jasa.join(', ') : 'menjelajahi pulau demi pulau'}.`;
  if (terbakar.length) s += ` ${terbakar.join(' dan ')} masih menunggu dibangun kembali.`;
  else if (p.abaikan) s += ` Beberapa desa sempat dijarah, tapi kini mulai bangkit.`;
  return `${s} Rakyat menjulukinya "${gelar(st)}".`;
}
