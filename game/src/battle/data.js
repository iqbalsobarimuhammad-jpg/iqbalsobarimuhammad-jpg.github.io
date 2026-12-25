// Data pertarungan: tokoh, jurus, barang, monster, zona peta dunia, dan rumus-rumusnya.
// Semua stat dihitung dari level: nilai dasar + pertumbuhan x (level - 1).

export const XP_LEVEL = 100; // EXP untuk naik satu level (selalu sama)
export const MAX_LV = 60;

// range: dekat (hanya bisa menyerang dari barisan depan) | sedang | jauh
export const HEROES = {
  banyu: {
    name: 'Banyu', face: 'banyu-senang', idle: 'tarung-banyu-diam', hit: 'tarung-banyu-serang', range: 'sedang', weapon: 'Serampang',
    base: { hp: 62, tp: 12, atk: 12, def: 6, mag: 9, spd: 11 },
    grow: { hp: 11, tp: 2, atk: 2.6, def: 1.6, mag: 1.9, spd: 1.2 },
    jurus: [{ id: 'embun', lv: 1 }, { id: 'gelombang', lv: 3 }, { id: 'tirta', lv: 1, flag: 'kerisUtuh' }],
  },
  galih: {
    name: 'Empu Galih', face: 'empu-galih', idle: 'tarung-galih-diam', hit: 'tarung-galih-serang', range: 'dekat', weapon: 'Palu Tempa',
    base: { hp: 80, tp: 8, atk: 15, def: 9, mag: 5, spd: 7 },
    grow: { hp: 12, tp: 1.5, atk: 2.6, def: 1.8, mag: 1, spd: 0.8 },
    jurus: [{ id: 'bara', lv: 1 }, { id: 'gempa', lv: 6 }],
  },
  sekar: {
    name: 'Sekar', face: 'sekar', idle: 'tarung-sekar-diam', hit: 'tarung-sekar-serang', range: 'jauh', shoot: true, weapon: 'Busur',
    base: { hp: 54, tp: 14, atk: 11, def: 5, mag: 11, spd: 12 },
    grow: { hp: 9.5, tp: 2.2, atk: 2.4, def: 1.4, mag: 2.1, spd: 1.2 },
    jurus: [{ id: 'ramuan', lv: 1 }, { id: 'hujanpanah', lv: 5 }, { id: 'tabib', lv: 12 }],
  },
  lamba: {
    name: 'Daeng Lamba', face: 'daeng-lamba', idle: 'tarung-lamba-diam', hit: 'tarung-lamba-serang', range: 'dekat', weapon: 'Dayung',
    base: { hp: 96, tp: 8, atk: 17, def: 9, mag: 4, spd: 8 },
    grow: { hp: 13.5, tp: 1.4, atk: 2.8, def: 1.7, mag: 0.8, spd: 0.9 },
    jurus: [{ id: 'dayung', lv: 1 }, { id: 'badai', lv: 14 }],
  },
  lintang: {
    name: 'Lintang', face: 'lintang', idle: 'tarung-lintang-diam', hit: 'tarung-lintang-serang', range: 'sedang', weapon: 'Belati Kembar',
    base: { hp: 66, tp: 12, atk: 15, def: 6, mag: 8, spd: 17 },
    grow: { hp: 10, tp: 1.8, atk: 2.7, def: 1.3, mag: 1.4, spd: 1.5 },
    jurus: [{ id: 'tikam', lv: 1 }, { id: 'pisau', lv: 1 }, { id: 'racun', lv: 20 }],
  },
  kencana: {
    name: 'Dyah Kencana', face: 'dyah-kencana', idle: 'tarung-kencana-diam', hit: 'tarung-kencana-serang', range: 'sedang', weapon: 'Kujang',
    base: { hp: 58, tp: 18, atk: 11, def: 6, mag: 14, spd: 12 },
    grow: { hp: 9, tp: 2.6, atk: 2, def: 1.4, mag: 2.5, spd: 1.2 },
    jurus: [{ id: 'angin', lv: 1 }, { id: 'restu', lv: 1 }, { id: 'akasa', lv: 24 }],
  },
};

// target: musuh | kawan | semuaMusuh | semuaKawan
export const JURUS = {
  embun: { name: 'Tetes Embun', tp: 4, target: 'kawan', kind: 'pulih', power: 14, fx: 'air', info: 'Pulihkan HP satu kawan' },
  gelombang: { name: 'Gelombang Pasang', tp: 6, target: 'semuaMusuh', kind: 'sakti', power: 6, fx: 'ombak', info: 'Serang semua musuh' },
  tirta: { name: 'Tirta Wening', tp: 12, target: 'semuaMusuh', kind: 'sakti', power: 34, fx: 'ombak', healAll: 1, info: 'Banjir suci: serang semua, pulihkan kawan' },
  bara: { name: 'Hantaman Bara', tp: 4, target: 'musuh', kind: 'fisik', mult: 1.8, fx: 'api', info: 'Pukulan api yang kuat' },
  gempa: { name: 'Gempa Paron', tp: 7, target: 'semuaMusuh', kind: 'fisik', mult: 1.05, fx: 'gempa', info: 'Guncang semua musuh' },
  ramuan: { name: 'Ramuan Daun', tp: 3, target: 'kawan', kind: 'pulih', power: 20, fx: 'daun', info: 'Pulihkan HP satu kawan' },
  hujanpanah: { name: 'Hujan Panah', tp: 6, target: 'semuaMusuh', kind: 'fisik', mult: 0.8, fx: 'panah', info: 'Panah menghujani semua musuh' },
  tabib: { name: 'Doa Tabib', tp: 10, target: 'semuaKawan', kind: 'pulih', power: 18, fx: 'daun', info: 'Pulihkan HP semua kawan' },
  dayung: { name: 'Sapuan Dayung', tp: 4, target: 'semuaMusuh', kind: 'fisik', mult: 0.8, fx: 'sapu', info: 'Sapu semua musuh' },
  badai: { name: 'Amuk Badai', tp: 8, target: 'musuh', kind: 'fisik', mult: 2.6, fx: 'api', info: 'Pukulan dahsyat ke satu musuh' },
  tikam: { name: 'Tikam Bayang', tp: 4, target: 'musuh', kind: 'fisik', mult: 1.25, crit: true, fx: 'bayang', info: 'Selalu kena titik lemah' },
  pisau: { name: 'Pisau Terbang', tp: 5, target: 'semuaMusuh', kind: 'fisik', mult: 0.7, fx: 'pisau', info: 'Lempar pisau ke semua musuh' },
  racun: { name: 'Kabut Racun', tp: 9, target: 'semuaMusuh', kind: 'sakti', power: 20, fx: 'racun', info: 'Kabut beracun ke semua musuh' },
  angin: { name: 'Tari Angin', tp: 5, target: 'semuaMusuh', kind: 'sakti', power: 8, fx: 'angin', info: 'Pusaran angin ke semua musuh' },
  restu: { name: 'Restu Kujang', tp: 8, target: 'semuaKawan', kind: 'pulih', power: 12, fx: 'angin', info: 'Pulihkan HP semua kawan' },
  akasa: { name: 'Petir Akasa', tp: 12, target: 'semuaMusuh', kind: 'sakti', power: 30, fx: 'petir', info: 'Petir langit ke semua musuh' },
};

// Serangan gabungan: dipakai oleh anggota pertama, giliran anggota lain ikut terpakai
export const UNITES = [
  { id: 'tirtabara', name: 'Uap Tirta Bara', members: ['banyu', 'galih'], target: 'semuaMusuh', mult: 1.0, fx: 'uap', info: 'Air dan api meledak jadi uap panas' },
  { id: 'sumpahkalisari', name: 'Sumpah Kalisari', members: ['banyu', 'sekar', 'galih'], target: 'semuaMusuh', mult: 1.3, fx: 'uap', info: 'Tiga sahabat Kalisari menyerang bersama' },
  { id: 'panahembun', name: 'Panah Embun', members: ['banyu', 'sekar'], target: 'musuh', mult: 1.7, heal: true, fx: 'air', info: 'Satu musuh + pulihkan semua kawan' },
  { id: 'ombakpinisi', name: 'Ombak Pinisi', members: ['banyu', 'lamba'], target: 'semuaMusuh', mult: 1.15, fx: 'ombak', info: 'Ombak besar menyapu semua musuh' },
  { id: 'bayangkembar', name: 'Bayang Kembar', members: ['sekar', 'lintang'], target: 'musuh', mult: 2.3, fx: 'bayang', info: 'Panah dan belati dari dua arah' },
  { id: 'tarikujang', name: 'Tari Tirta Kujang', members: ['banyu', 'kencana'], target: 'semuaMusuh', mult: 1.2, fx: 'angin', info: 'Air dan angin berputar bersama' },
];

// Barang. HP & Tenaga tidak pulih sendiri: harus istirahat atau memakai barang ini.
export const ITEMS = {
  jamu: { name: 'Jamu', info: 'Pulihkan 60 HP', hp: 60, harga: 15 },
  kelapa: { name: 'Air Kelapa', info: 'Pulihkan 10 Tenaga', tp: 10, harga: 25 },
  madu: { name: 'Madu Hutan', info: 'Pulihkan 150 HP', hp: 150, harga: 45 },
  minyak: { name: 'Minyak Sereh', info: 'Pulihkan 25 Tenaga', tp: 25, harga: 70 },
  ramuan: { name: 'Ramuan Tabib', info: 'Pulihkan 120 HP semua kawan', hp: 120, all: true, harga: 110 },
};

// Tempa senjata (Empu Galih di markas): biaya naik ke level berikutnya, tiap level Serang +5
export const TEMPA = [0, 0, 80, 220, 450, 800, 1300, 2000, 3000];
export const TEMPA_ATK = 5;
export const TEMPA_MAX = { 1: 1, 2: 3, 3: 5, 4: 7, 5: 8 }; // batas level senjata per bab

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
  // ---- laut & pulau ----
  gurita: {
    name: 'Gurita Karang', img: 'mon-gurita', scale: 0.55,
    base: { hp: 34, atk: 10, def: 6, mag: 9, spd: 7 }, grow: { hp: 8.5, atk: 1.7, def: 1.2, mag: 1.6, spd: 0.8 },
    xp: 24, kepeng: 14, drops: [['jamu', 0.3], ['kelapa', 0.15]],
    skill: { name: 'Semprot Tinta', chance: 0.3, kind: 'sakti', power: 6 },
  },
  todak: {
    name: 'Ikan Todak', img: 'mon-todak', scale: 0.5, float: 5,
    base: { hp: 28, atk: 12, def: 5, mag: 3, spd: 15 }, grow: { hp: 7, atk: 2, def: 1, mag: 0.5, spd: 1.3 },
    xp: 24, kepeng: 13, drops: [['jamu', 0.3], ['madu', 0.06]],
    skill: { name: 'Tusukan Todak', chance: 0.25, kind: 'fisik', mult: 1.7 },
  },
  buaya: {
    name: 'Buaya Muara', img: 'mon-buaya', scale: 0.62,
    base: { hp: 52, atk: 13, def: 9, mag: 2, spd: 6 }, grow: { hp: 11, atk: 2, def: 1.5, mag: 0.4, spd: 0.7 },
    xp: 32, kepeng: 18, drops: [['jamu', 0.3], ['madu', 0.15]],
    skill: { name: 'Gigitan Maut', chance: 0.25, kind: 'fisik', mult: 1.8 },
  },
  wanara: {
    name: 'Wanara Batu', img: 'mon-wanara', scale: 0.62,
    base: { hp: 46, atk: 12, def: 12, mag: 6, spd: 9 }, grow: { hp: 10, atk: 1.9, def: 1.8, mag: 1, spd: 1 },
    xp: 34, kepeng: 20, drops: [['madu', 0.15], ['minyak', 0.05]],
    skill: { name: 'Tinju Batu', chance: 0.3, kind: 'fisik', mult: 1.6 },
  },
  banaspati: {
    name: 'Banaspati', img: 'mon-banaspati', scale: 0.55, float: 10,
    base: { hp: 36, atk: 8, def: 7, mag: 13, spd: 13 }, grow: { hp: 8, atk: 1.3, def: 1.2, mag: 2.1, spd: 1.2 },
    xp: 36, kepeng: 22, drops: [['kelapa', 0.25], ['minyak', 0.08]],
    skill: { name: 'Lidah Api', chance: 0.35, kind: 'sakti', power: 6, all: true, col: 0xff8a30 },
  },
  // ---- Pasukan Bayang & Armada Utara ----
  bayang: {
    name: 'Prajurit Bayang', img: 'mon-bayang', scale: 0.55,
    base: { hp: 44, atk: 12, def: 8, mag: 4, spd: 10 }, grow: { hp: 10, atk: 2, def: 1.5, mag: 0.6, spd: 1 },
    xp: 30, kepeng: 25, drops: [['jamu', 0.4]],
    skill: { name: 'Tusukan Tombak', chance: 0.25, kind: 'fisik', mult: 1.5 },
  },
  bayang2: {
    name: 'Bayang Belati', img: 'mon-bayang2', scale: 0.55,
    base: { hp: 34, atk: 13, def: 5, mag: 5, spd: 16 }, grow: { hp: 8, atk: 2.2, def: 1.1, mag: 0.8, spd: 1.5 },
    xp: 30, kepeng: 25, drops: [['jamu', 0.3], ['kelapa', 0.15]],
    skill: { name: 'Sabetan Ganda', chance: 0.25, kind: 'fisik', mult: 1.9 },
  },
  utara: {
    name: 'Prajurit Utara', img: 'mon-utara', scale: 0.55,
    base: { hp: 60, atk: 14, def: 12, mag: 5, spd: 9 }, grow: { hp: 11, atk: 2.1, def: 1.7, mag: 0.7, spd: 1 },
    xp: 40, kepeng: 30, drops: [['jamu', 0.35], ['madu', 0.1]],
    skill: { name: 'Tebasan Saber', chance: 0.25, kind: 'fisik', mult: 1.5 },
  },
  // ---- pemimpin (boss) ----
  senapati: {
    name: 'Senapati Geni', img: 'mon-senapati', scale: 0.62, boss: true,
    base: { hp: 170, atk: 14, def: 10, mag: 8, spd: 9 }, grow: { hp: 30, atk: 2.2, def: 1.6, mag: 1.2, spd: 0.9 },
    xp: 160, kepeng: 120, drops: [['madu', 1]],
    skills: [{ name: 'Tebasan Bara', chance: 0.3, kind: 'fisik', mult: 1.25, all: true }],
  },
  nagakarang: {
    name: 'Naga Karang', img: 'mon-nagakarang', scale: 0.62, boss: true,
    base: { hp: 240, atk: 13, def: 10, mag: 12, spd: 7 }, grow: { hp: 30, atk: 2, def: 1.5, mag: 1.8, spd: 0.8 },
    xp: 220, kepeng: 150, drops: [['madu', 1], ['minyak', 1]],
    skills: [{ name: 'Pusaran Karang', chance: 0.35, kind: 'sakti', power: 8, all: true, col: 0xff8a7a }, { name: 'Lilitan', chance: 0.2, kind: 'fisik', mult: 1.7 }],
  },
  lintangmusuh: {
    name: 'Lintang', img: 'tarung-lintang-diam', scale: 0.55, flip: true, boss: true,
    base: { hp: 150, atk: 15, def: 7, mag: 8, spd: 18 }, grow: { hp: 24, atk: 2.5, def: 1.3, mag: 1.4, spd: 1.4 },
    xp: 180, kepeng: 100, drops: [['minyak', 1]],
    skills: [{ name: 'Tikam Bayang', chance: 0.3, kind: 'fisik', mult: 1.8 }],
  },
  laksamana: {
    name: 'Laksamana Utara', img: 'mon-laksamana', scale: 0.62, boss: true,
    base: { hp: 420, atk: 15, def: 13, mag: 12, spd: 10 }, grow: { hp: 34, atk: 2.2, def: 1.7, mag: 1.6, spd: 1 },
    xp: 500, kepeng: 400, drops: [['ramuan', 1], ['madu', 1]],
    skills: [{ name: 'Badai Utara', chance: 0.3, kind: 'sakti', power: 12, all: true, col: 0xbfe8ff }, { name: 'Tombak Es', chance: 0.2, kind: 'fisik', mult: 1.8 }],
  },
  mahesa: {
    name: 'Mahapatih Mahesa', img: 'mon-mahesa', scale: 0.66, boss: true,
    base: { hp: 600, atk: 18, def: 14, mag: 16, spd: 12 }, grow: { hp: 40, atk: 2.4, def: 1.8, mag: 2, spd: 1.1 },
    xp: 0, kepeng: 0, drops: [],
    skills: [{ name: 'Tombak Bara Murka', chance: 0.3, kind: 'fisik', mult: 1.2, all: true }, { name: 'Sumpah Bara', chance: 0.2, kind: 'sakti', power: 16, all: true, col: 0xff6a20 }],
  },
};

// Zona pertemuan monster. Zona 'dunia' (Tanah Wilwa) dipilih WorldScene menurut medan & letak;
// zona pulau lain (swarna, raya, ugi, ...) dan laut (laut, samudra) mengikuti petak peta dunia.
// pool: [monster, bobot, level minimal monster itu muncul]. lv naik sesuai bab cerita (lihat BAB_LV).
export const ZONES = {
  pesisir: {
    name: 'Pesisir Utara', bg: 'tarung-pesisir', lv: [1, 4], dunia: true,
    pool: [['ketam', 3, 1], ['camar', 3, 1], ['tikus', 1, 2], ['gurita', 2, 8], ['todak', 1, 10]],
  },
  lereng: {
    name: 'Lereng Gunung', bg: 'tarung-lereng', lv: [1, 8], dunia: true,
    pool: [['ulo', 2, 1], ['kalong', 3, 2], ['celeng', 2, 4], ['lelembut', 1, 5], ['banaspati', 2, 14], ['wanara', 1, 16]],
  },
  kota: {
    name: 'Pinggiran Ibu Kota', bg: 'tarung-sawah', lv: [6, 12], dunia: true,
    pool: [['celeng', 2, 1], ['memedi', 2, 1], ['kalong', 2, 1], ['lelembut', 2, 1], ['bayang', 2, 14], ['bayang2', 1, 16]],
  },
  sawah: {
    name: 'Persawahan', bg: 'tarung-sawah', lv: [1, 6], dunia: true,
    pool: [['tikus', 3, 1], ['camar', 1, 1], ['memedi', 2, 2], ['ulo', 2, 3], ['bayang', 1, 14]],
  },
  // Bukan peta dunia: dipakai pelayaran & peta jelajah tertentu
  laut: { name: 'Perairan Nusantara', bg: 'tarung-laut', lv: [5, 30], pool: [['camar', 2, 1], ['todak', 3, 1], ['gurita', 3, 1]] },
  samudra: { name: 'Laut Lepas', bg: 'tarung-laut', lv: [12, 32], pool: [['todak', 3, 1], ['gurita', 3, 1], ['camar', 1, 1], ['utara', 1, 20]] },
  swarna: { name: 'Pulau Swarna', bg: 'tarung-lereng', lv: [8, 20], pool: [['celeng', 3, 1], ['ulo', 2, 1], ['kalong', 2, 1], ['buaya', 2, 10], ['wanara', 1, 14]] },
  raya: { name: 'Tanjung Raya', bg: 'tarung-lereng', lv: [12, 26], pool: [['buaya', 3, 1], ['wanara', 2, 1], ['kalong', 2, 1], ['ulo', 1, 1], ['lelembut', 1, 16]] },
  ugi: { name: 'Tanah Ugi', bg: 'tarung-pesisir', lv: [10, 22], pool: [['ketam', 2, 1], ['gurita', 2, 1], ['celeng', 2, 1], ['bayang', 2, 14]] },
  lontar: { name: 'Nusa Lontar', bg: 'tarung-pesisir', lv: [14, 28], pool: [['banaspati', 2, 1], ['wanara', 2, 1], ['celeng', 2, 1], ['ketam', 1, 1]] },
  benteng: { name: 'Benteng Pulau Sela', bg: 'tarung-pesisir', lv: [5, 9], pool: [['ketam', 2, 1], ['gurita', 3, 1], ['camar', 1, 1]] },
  rempah: { name: 'Hutan Pala', bg: 'tarung-lereng', lv: [9, 20], pool: [['kalong', 2, 1], ['celeng', 2, 1], ['buaya', 3, 1], ['ulo', 1, 1]] },
  pura: { name: 'Hutan Pura', bg: 'tarung-lereng', lv: [11, 22], pool: [['wanara', 3, 1], ['lelembut', 2, 1], ['banaspati', 2, 1], ['kalong', 1, 1]] },
  padang: { name: 'Padang Ratri', bg: 'tarung-sawah', lv: [16, 26], pool: [['bayang', 3, 1], ['bayang2', 2, 1], ['memedi', 1, 1]] },
  kawah: { name: 'Kawah Suci', bg: 'tarung-kawah', lv: [22, 34], pool: [['banaspati', 3, 1], ['wanara', 2, 1], ['kalong', 1, 1], ['utara', 1, 1]] },
};

// Monster peta dunia ikut menguat sesuai bab cerita
export const BAB_LV = { 1: 0, 2: 3, 3: 8, 4: 14, 5: 20 };

const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function pickWeighted(list) {
  const total = list.reduce((s, e) => s + e[1], 0);
  let r = Math.random() * total;
  for (const e of list) if ((r -= e[1]) < 0) return e;
  return list[list.length - 1];
}

// ---------------- kelompok (party) ----------------
// Formasi 6 petak: 0-2 barisan depan, 3-5 barisan belakang
export const FRONT = [0, 1, 2];
export const BACK = [3, 4, 5];

function newMember(id, lv) {
  const m = { id, lv, xp: 0, wl: 1 };
  const s = statsOf(m);
  m.hp = s.hp;
  m.tp = s.tp;
  return m;
}

// Data kelompok disimpan di registry game (dan di simpanan lokal, lihat save.js)
export function getParty(scene) {
  let p = scene.registry.get('party');
  if (!p) {
    p = { kepeng: 0, items: { jamu: 3, madu: 0, kelapa: 1 }, members: [newMember('banyu', 1)] };
    scene.registry.set('party', p);
  }
  // Buang anggota rusak (id tak dikenal) dari simpanan lama
  p.members = p.members.filter((m) => HEROES[m.id]);
  // Empu Galih ikut sejak Banyu meninggalkan bengkel (tahap 'serangan' dan sesudahnya).
  // Simpanan lama yang terkena bug "Galih tidak bergabung" diperbaiki di sini.
  const f = scene.registry.get('flags');
  if (f && f.tahap && f.tahap !== 'ikan') f.galih = true;
  if (f?.galih && !p.members.some((m) => m.id === 'galih')) {
    p.members.push(newMember('galih', Math.max(3, partyLevel(p) + 1)));
    if (f.party && !f.party.includes('Empu Galih')) f.party.push('Empu Galih');
  }
  for (const m of p.members) m.wl ??= 1;
  fixForm(p);
  return p;
}

// Pastikan formasi cocok dengan anggota: yang belum punya petak diberi petak kosong
export function fixForm(p) {
  const ids = p.members.map((m) => m.id);
  if (!Array.isArray(p.form) || p.form.length !== 6) p.form = [null, null, null, null, null, null];
  p.form = p.form.map((id) => (ids.includes(id) ? id : null));
  for (const m of p.members) {
    if (p.form.includes(m.id)) continue;
    const far = HEROES[m.id].range === 'jauh';
    const order = far ? [...BACK, ...FRONT] : [...FRONT, ...BACK];
    const slot = order.find((k) => !p.form[k]);
    if (slot !== undefined) p.form[slot] = m.id;
  }
}

// Anggota baru bergabung. Levelnya mengikuti rata-rata kelompok (paling rendah minLv).
export function joinParty(p, id, minLv = 1) {
  if (p.members.some((m) => m.id === id)) return null;
  const lv = Math.max(minLv, partyLevel(p));
  const m = newMember(id, lv);
  p.members.push(m);
  fixForm(p);
  return m;
}

// Anggota yang ikut bertarung, urut menurut petak formasi
export function battleMembers(p) {
  fixForm(p);
  return p.form.map((id, slot) => (id ? { m: p.members.find((x) => x.id === id), slot } : null)).filter(Boolean);
}

export function rowOf(p, id) {
  const k = p.form.indexOf(id);
  return k >= 3 ? 'belakang' : 'depan';
}

export function statsOf(m) {
  const h = HEROES[m.id];
  const o = {};
  for (const k of Object.keys(h.base)) o[k] = Math.round(h.base[k] + h.grow[k] * (m.lv - 1));
  o.atk += ((m.wl ?? 1) - 1) * TEMPA_ATK; // senjata hasil tempa
  return o;
}

// Jurus yang sudah dikuasai (level cukup & syarat cerita terpenuhi)
export function learnedJurus(m, flags = {}) {
  return HEROES[m.id].jurus.filter((j) => m.lv >= j.lv && (!j.flag || flags[j.flag])).map((j) => j.id);
}

// Pakai barang di luar pertarungan. Mengembalikan teks hasil, atau null kalau tidak berguna.
export function useItemOn(p, k, m) {
  const it = ITEMS[k];
  if (!it || (p.items[k] ?? 0) <= 0) return null;
  if (it.all) {
    // Untuk semua anggota sekaligus
    let total = 0;
    for (const x of p.members) {
      const v = Math.max(0, Math.min(it.hp, statsOf(x).hp - x.hp));
      x.hp += v;
      total += v;
    }
    if (!total) return null;
    p.items[k]--;
    return `memulihkan semua kawan (+${total} HP)`;
  }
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
export function monsterLevel(zoneId, plv, bab = 1) {
  const z = ZONES[zoneId];
  const add = z.dunia ? BAB_LV[bab] ?? 0 : 0;
  return clamp(plv + [-1, 0, 0, 0, 1][rint(0, 4)], z.lv[0] + add, z.lv[1] + add);
}

// Kelompok musuh untuk satu pertarungan
export function rollEncounter(zoneId, party, bab = 1) {
  const z = ZONES[zoneId];
  const plv = partyLevel(party);
  const n = Math.min(6, party.members.length);
  const max = Math.min(5, n + 1);
  // Sendirian: 1-2 musuh. Berkelompok: bisa sampai 5.
  const size = n === 1 ? rint(1, 2) : clamp(rint(1, max) + (Math.random() < 0.35 ? 1 : 0), 1, max);
  const out = [];
  for (let i = 0; i < size; i++) {
    const lv = monsterLevel(zoneId, plv, bab);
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
// Serangan gabungan: kekuatan semua anggota dijumlah
export function uniteDamage(sts, def, mult) {
  const power = sts.reduce((a, s) => a + (s.atk + s.mag) / 2, 0);
  return Math.max(1, Math.round((power * 1.6 - def) * mult * (0.9 + Math.random() * 0.2)));
}

export function physDamage(atk, def, mult = 1) {
  return Math.max(1, Math.round((atk * 1.5 - def) * mult * (0.9 + Math.random() * 0.2)));
}

export function magicDamage(mag, power, tdef, mult = 1) {
  return Math.max(1, Math.round((mag * 1.7 + power - tdef * 0.4) * mult * (0.9 + Math.random() * 0.2)));
}

export function healAmount(mag, power) {
  return Math.round((mag * 2 + power) * (0.95 + Math.random() * 0.1));
}
