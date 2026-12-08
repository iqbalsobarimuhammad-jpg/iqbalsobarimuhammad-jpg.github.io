// Data pertarungan: tokoh, jurus, barang, monster, zona peta dunia, dan rumus-rumusnya.
// Semua stat dihitung dari level: nilai dasar + pertumbuhan x (level - 1).

export const XP_LEVEL = 100; // EXP untuk naik satu level (selalu sama)
export const MAX_LV = 60;

export const HEROES = {
  banyu: {
    name: 'Banyu',
    face: 'banyu-senang',
    idle: 'tarung-banyu-diam',
    hit: 'tarung-banyu-serang',
    base: { hp: 62, tp: 12, atk: 12, def: 6, mag: 9, spd: 11 },
    grow: { hp: 11, tp: 2, atk: 2.6, def: 1.6, mag: 1.9, spd: 1.2 },
    jurus: [
      { id: 'embun', lv: 1 },
      { id: 'gelombang', lv: 3 },
    ],
  },
  galih: {
    name: 'Empu Galih',
    face: 'empu-galih',
    idle: 'tarung-galih-diam',
    hit: 'tarung-galih-serang',
    base: { hp: 80, tp: 8, atk: 15, def: 9, mag: 5, spd: 7 },
    grow: { hp: 12, tp: 1.5, atk: 2.6, def: 1.8, mag: 1, spd: 0.8 },
    jurus: [
      { id: 'bara', lv: 1 },
      { id: 'gempa', lv: 6 },
    ],
  },
};

// target: musuh | kawan | semuaMusuh
export const JURUS = {
  embun: { name: 'Tetes Embun', tp: 4, target: 'kawan', kind: 'pulih', power: 14, fx: 'air', info: 'Pulihkan HP satu kawan' },
  gelombang: { name: 'Gelombang Pasang', tp: 6, target: 'semuaMusuh', kind: 'sakti', power: 6, fx: 'ombak', info: 'Serang semua musuh' },
  bara: { name: 'Hantaman Bara', tp: 4, target: 'musuh', kind: 'fisik', mult: 1.8, fx: 'api', info: 'Pukulan api yang kuat' },
  gempa: { name: 'Gempa Paron', tp: 7, target: 'semuaMusuh', kind: 'fisik', mult: 1.05, fx: 'gempa', info: 'Guncang semua musuh' },
};

// Barang. HP & Tenaga tidak pulih sendiri: harus istirahat atau memakai barang ini.
export const ITEMS = {
  jamu: { name: 'Jamu', info: 'Pulihkan 60 HP', hp: 60 },
  madu: { name: 'Madu Hutan', info: 'Pulihkan 150 HP', hp: 150 },
  kelapa: { name: 'Air Kelapa', info: 'Pulihkan 10 Tenaga', tp: 10 },
};

// skill: jurus khusus monster (chance = peluang dipakai tiap giliran)
export const MONSTERS = {
  ketam: {
    name: 'Ketam Karang', img: 'mon-ketam', scale: 0.6,
    base: { hp: 24, atk: 7, def: 5, mag: 2, spd: 5 }, grow: { hp: 7, atk: 1.5, def: 1.1, mag: 0.5, spd: 0.6 },
    xp: 16, kepeng: 6, drops: [['jamu', 0.3]],
    skill: { name: 'Capit Baja', chance: 0.25, kind: 'fisik', mult: 1.5 },
  },
  camar: {
    name: 'Camar Garang', img: 'mon-camar', scale: 0.55, float: 6,
    base: { hp: 18, atk: 7, def: 3, mag: 3, spd: 13 }, grow: { hp: 5, atk: 1.5, def: 0.8, mag: 0.6, spd: 1.2 },
    xp: 14, kepeng: 5, drops: [['jamu', 0.2], ['kelapa', 0.1]],
    skill: { name: 'Sambaran Paruh', chance: 0.2, kind: 'fisik', mult: 1.35 },
  },
  tikus: {
    name: 'Tikus Lumbung', img: 'mon-tikus', scale: 0.55,
    base: { hp: 24, atk: 8, def: 4, mag: 2, spd: 9 }, grow: { hp: 6, atk: 1.6, def: 1, mag: 0.5, spd: 1 },
    xp: 17, kepeng: 9, drops: [['jamu', 0.35]],
    skill: { name: 'Gigitan Rakus', chance: 0.2, kind: 'fisik', mult: 1.3 },
  },
  memedi: {
    name: 'Memedi Sawah', img: 'mon-memedi', scale: 0.55,
    base: { hp: 30, atk: 8, def: 5, mag: 8, spd: 6 }, grow: { hp: 7, atk: 1.5, def: 1.1, mag: 1.5, spd: 0.7 },
    xp: 20, kepeng: 11, drops: [['jamu', 0.3], ['kelapa', 0.1]],
    skill: { name: 'Tatapan Seram', chance: 0.3, kind: 'sakti', power: 6 },
  },
  ulo: {
    name: 'Ulo Lumpur', img: 'mon-ulo', scale: 0.55,
    base: { hp: 28, atk: 9, def: 5, mag: 7, spd: 8 }, grow: { hp: 7, atk: 1.6, def: 1.1, mag: 1.3, spd: 0.9 },
    xp: 20, kepeng: 10, drops: [['jamu', 0.3], ['madu', 0.05]],
    skill: { name: 'Semburan Lumpur', chance: 0.25, kind: 'sakti', power: 5 },
  },
  celeng: {
    name: 'Celeng Alas', img: 'mon-celeng', scale: 0.65,
    base: { hp: 40, atk: 11, def: 7, mag: 2, spd: 7 }, grow: { hp: 10, atk: 1.9, def: 1.3, mag: 0.4, spd: 0.8 },
    xp: 26, kepeng: 14, drops: [['jamu', 0.3], ['madu', 0.12]],
    skill: { name: 'Seruduk', chance: 0.3, kind: 'fisik', mult: 1.6 },
  },
  kalong: {
    name: 'Kalong Merah', img: 'mon-kalong', scale: 0.55, float: 10,
    base: { hp: 26, atk: 9, def: 4, mag: 5, spd: 14 }, grow: { hp: 6, atk: 1.7, def: 0.9, mag: 1, spd: 1.3 },
    xp: 22, kepeng: 12, drops: [['jamu', 0.25], ['madu', 0.08], ['kelapa', 0.12]],
    skill: { name: 'Hisap Darah', chance: 0.25, kind: 'fisik', mult: 1.1, drain: true },
  },
  lelembut: {
    name: 'Lelembut Kabut', img: 'mon-lelembut', scale: 0.55, float: 8,
    base: { hp: 30, atk: 6, def: 8, mag: 11, spd: 10 }, grow: { hp: 7, atk: 1, def: 1.3, mag: 1.8, spd: 1 },
    xp: 28, kepeng: 16, drops: [['madu', 0.15], ['kelapa', 0.25]],
    skill: { name: 'Hawa Dingin', chance: 0.35, kind: 'sakti', power: 3, all: true },
  },
};

// Zona peta dunia (koordinat gambar 2048x1152). Diperiksa berurutan, yang pertama cocok dipakai.
// pool: [monster, bobot, level minimal monster itu muncul]
export const ZONES = {
  pesisir: {
    name: 'Pesisir Utara', bg: 'tarung-pesisir', lv: [1, 4],
    pool: [['ketam', 3, 1], ['camar', 3, 1], ['tikus', 1, 2]],
    match: (x, y) => (x < 640 && y < 470) || x < 200,
  },
  lereng: {
    name: 'Lereng Gunung', bg: 'tarung-lereng', lv: [1, 8],
    pool: [['ulo', 2, 1], ['kalong', 3, 2], ['celeng', 2, 4], ['lelembut', 1, 5]],
    match: (x, y) => x >= 560 && x < 1350 && y < 760,
  },
  kota: {
    name: 'Pinggiran Ibu Kota', bg: 'tarung-sawah', lv: [6, 12],
    pool: [['celeng', 2, 1], ['memedi', 2, 1], ['kalong', 2, 1], ['lelembut', 2, 1]],
    match: (x, y) => x >= 1350 || (x >= 1000 && y >= 760),
  },
  sawah: {
    name: 'Persawahan', bg: 'tarung-sawah', lv: [1, 6],
    pool: [['tikus', 3, 1], ['camar', 1, 1], ['memedi', 2, 2], ['ulo', 2, 3]],
    match: () => true,
  },
};

export function zoneAt(x, y) {
  for (const [id, z] of Object.entries(ZONES)) if (z.match(x, y)) return id;
  return 'sawah';
}

const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function pickWeighted(list) {
  const total = list.reduce((s, e) => s + e[1], 0);
  let r = Math.random() * total;
  for (const e of list) if ((r -= e[1]) < 0) return e;
  return list[list.length - 1];
}

// ---------------- kelompok (party) ----------------
function newMember(id, lv) {
  const m = { id, lv, xp: 0 };
  const s = statsOf(m);
  m.hp = s.hp;
  m.tp = s.tp;
  return m;
}

// Data kelompok disimpan di registry game (hilang kalau halaman ditutup)
export function getParty(scene) {
  let p = scene.registry.get('party');
  if (!p) {
    p = { kepeng: 0, items: { jamu: 3, madu: 0, kelapa: 1 }, members: [newMember('banyu', 1)] };
    scene.registry.set('party', p);
  }
  // Empu Galih ikut setelah bergabung di cerita; levelnya sedikit di atas Banyu
  const f = scene.registry.get('flags');
  if (f?.galih && !p.members.some((m) => m.id === 'galih')) p.members.push(newMember('galih', Math.max(3, p.members[0].lv + 1)));
  return p;
}

export function statsOf(m) {
  const h = HEROES[m.id];
  const o = {};
  for (const k of Object.keys(h.base)) o[k] = Math.round(h.base[k] + h.grow[k] * (m.lv - 1));
  return o;
}

// Pakai barang di luar pertarungan. Mengembalikan teks hasil, atau null kalau tidak berguna.
export function useItemOn(p, k, m) {
  const it = ITEMS[k];
  if (!it || (p.items[k] ?? 0) <= 0) return null;
  const s = statsOf(m);
  const hp = it.hp ? Math.min(it.hp, s.hp - m.hp) : 0;
  const tp = it.tp ? Math.min(it.tp, s.tp - m.tp) : 0;
  if (hp <= 0 && tp <= 0) return null;
  m.hp += hp;
  m.tp += tp;
  p.items[k]--;
  return hp ? `+${hp} HP` : `+${tp} Tenaga`;
}

export function restParty(p) {
  for (const m of p.members) {
    const s = statsOf(m);
    m.hp = s.hp;
    m.tp = s.tp;
  }
}

export function partyLevel(p) {
  const alive = p.members.filter((m) => m.hp > 0);
  const list = alive.length ? alive : p.members;
  return Math.round(list.reduce((s, m) => s + m.lv, 0) / list.length);
}

// ---------------- monster ----------------
export function monsterStats(id, lv) {
  const d = MONSTERS[id];
  const o = {};
  for (const k of Object.keys(d.base)) o[k] = Math.round(d.base[k] + d.grow[k] * (lv - 1));
  return o;
}

// Level monster mengikuti level kelompok, tapi dibatasi rentang level zona
export function monsterLevel(zoneId, plv) {
  const [lo, hi] = ZONES[zoneId].lv;
  return clamp(plv + [-1, 0, 0, 0, 1][rint(0, 4)], lo, hi);
}

// Kelompok musuh untuk satu pertarungan
export function rollEncounter(zoneId, party) {
  const z = ZONES[zoneId];
  const plv = partyLevel(party);
  const n = party.members.length;
  const max = Math.min(4, n + 1);
  // Sendirian: 1-2 musuh. Berkelompok: bisa sampai 4.
  const size = n === 1 ? rint(1, 2) : clamp(rint(1, max) + (Math.random() < 0.35 ? 1 : 0), 1, max);
  const out = [];
  for (let i = 0; i < size; i++) {
    const lv = monsterLevel(zoneId, plv);
    const pool = z.pool.filter((e) => lv >= e[2]);
    out.push({ id: pickWeighted(pool)[0], lv });
  }
  return out;
}

// EXP: makin tinggi level monster dibanding tokoh, makin besar. Monster lemah hampir tak memberi EXP.
export function xpGain(base, mlv, clv) {
  return Math.max(1, Math.round(base * clamp(1 + 0.4 * (mlv - clv), 0.08, 3)));
}

// ---------------- rumus serangan ----------------
export function physDamage(atk, def, mult = 1) {
  return Math.max(1, Math.round((atk * 1.5 - def) * mult * (0.9 + Math.random() * 0.2)));
}

export function magicDamage(mag, power, tdef, mult = 1) {
  return Math.max(1, Math.round((mag * 1.7 + power - tdef * 0.4) * mult * (0.9 + Math.random() * 0.2)));
}

export function healAmount(mag, power) {
  return Math.round((mag * 2 + power) * (0.95 + Math.random() * 0.1));
}
