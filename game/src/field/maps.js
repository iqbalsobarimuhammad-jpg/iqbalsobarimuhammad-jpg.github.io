// Data peta jelajah. Koordinat ditulis dalam skala 2000 lebar (seperti saat gambar dilihat),
// lalu dikali K supaya cocok dengan gambar asli 2048x1152.
const K = 1.024;
const P = (pts) => pts.map(([x, y]) => [x * K, y * K]);
const pt = (x, y) => [x * K, y * K];
const rect = (x0, y0, x1, y1) => [x0 * K, y0 * K, (x1 - x0) * K, (y1 - y0) * K];
const oct = (cx, cy, r) => P(Array.from({ length: 8 }, (_, i) => [cx + r * Math.cos((i * Math.PI) / 4), cy + r * 0.8 * Math.sin((i * Math.PI) / 4)]));

export const SKALA_TOKOH = 0.55; // sprite HD (tinggi ~220 px) -> ~120 px di peta

export const MAPS = {
  kalisari: {
    name: 'Desa Kalisari',
    image: 'peta-kalisari',
    file: 'assets/peta/kalisari.webp',
    size: [2048, 1152],
    music: (f) => (f.tahap === 'serangan' || f.tahap === 'abu' ? 'sumpah' : (f.bab ?? 1) >= 2 ? 'laut' : 'desa'),
    walk: [
      P([[245, 235], [600, 228], [935, 240], [1092, 240], [1400, 245], [1700, 262], [1710, 380], [1760, 600], [1790, 790], [1610, 980], [1565, 1050], [1120, 1055], [1115, 1125], [935, 1125], [930, 1060], [410, 1060], [390, 880], [330, 800], [330, 600], [290, 520], [300, 380], [240, 300]]),
      P([[937, 15], [1090, 15], [1090, 250], [937, 250]]), // dermaga
    ],
    blocks: [
      P([[290, 300], [395, 195], [640, 255], [645, 470], [600, 490], [370, 480], [300, 380]]),
      P([[330, 600], [525, 482], [710, 545], [705, 770], [610, 810], [390, 805], [335, 700]]),
      P([[1330, 300], [1450, 230], [1560, 205], [1675, 330], [1670, 480], [1610, 500], [1400, 500], [1335, 420]]),
      P([[1295, 640], [1430, 540], [1580, 510], [1705, 700], [1700, 800], [1640, 835], [1360, 830], [1300, 780]]),
      oct(1012, 695, 60), // sumur
      P([[945, 590], [1085, 590], [1085, 640], [945, 640]]),
      P([[660, 250], [835, 250], [835, 330], [660, 330]]),
      P([[670, 410], [845, 365], [850, 450], [800, 530], [690, 500]]),
      P([[1100, 230], [1260, 230], [1260, 300], [1100, 300]]),
      P([[1200, 345], [1280, 280], [1360, 330], [1340, 550], [1300, 565], [1215, 370]]),
      P([[1570, 960], [1740, 790], [1785, 800], [1600, 985]]),
      P([[1640, 400], [1810, 400], [1810, 600], [1640, 600]]),
      P([[400, 880], [530, 815], [860, 845], [860, 1060], [420, 1060]]),
      P([[1155, 860], [1430, 850], [1560, 950], [1560, 1100], [1160, 1100]]),
      P([[905, 985], [935, 985], [935, 1125], [905, 1125]]),
      P([[1112, 985], [1170, 985], [1170, 1125], [1112, 1125]]),
    ],
    spawns: {
      awal: { at: pt(1000, 540), dir: 'down' },
      dariDunia: { at: pt(1022, 975), dir: 'up' },
      istirahat: { at: pt(770, 800), dir: 'down' }, // depan rumah Banyu
      dermaga: { at: pt(1012, 150), dir: 'down' }, // turun dari perahu
    },
    npcs: [
      { id: 'mboksari', name: 'Mbok Sari', sprite: 'npc-mboksari', at: pt(815, 750), when: (f) => f.tahap === 'ikan' || f.tahap === 'serangan' },
      { id: 'sekar', name: 'Sekar', sprite: 'npc-sekar', at: pt(1150, 470), when: (f) => f.tahap === 'ikan' },
      { id: 'sekar', name: 'Sekar', sprite: 'npc-sekar', at: pt(880, 600), when: (f) => f.tahap === 'serangan' },
      { id: 'darmo', name: 'Kakek Darmo', sprite: 'npc-nelayan-tua', at: pt(1190, 625), when: (f) => (f.bab ?? 1) === 1 },
      { id: 'bagus', name: 'Kang Bagus', sprite: 'npc-nelayan-muda', at: pt(1015, 120), when: (f) => f.tahap === 'ikan' },
      { id: 'ningsih', name: 'Ningsih', sprite: 'npc-bocah', at: pt(880, 800), path: P([[880, 800], [1140, 800], [1140, 880], [880, 880]]), when: (f) => f.tahap === 'ikan' },
      { id: 'ningsih', name: 'Ningsih', sprite: 'npc-bocah', at: pt(1250, 640), when: (f) => f.tahap === 'abu' },
      { id: 'prajurit', name: 'Prajurit Bayang', sprite: 'npc-prajurit', at: pt(985, 170), when: (f) => f.tahap === 'serangan' },
      { id: 'prajurit', name: 'Prajurit Bayang', sprite: 'npc-prajurit', at: pt(1050, 120), flip: true, when: (f) => f.tahap === 'serangan' },
    ],
    spots: [
      { id: 'sumur', at: pt(1012, 700), r: 95, label: 'Periksa' },
      { id: 'perahu', at: pt(1675, 890), r: 100, label: 'Periksa' },
      { id: 'ujung', at: pt(1012, 30), r: 80, label: 'Periksa', when: (f) => !f.kapal },
      { id: 'kapal', at: pt(1012, 60), r: 110, label: 'Naik kapal', when: (f) => f.kapal },
      { id: 'rumahBanyu', at: pt(690, 770), r: 70, label: 'Periksa' },
      { id: 'rumahLurah', at: pt(590, 495), r: 70, label: 'Periksa' },
      { id: 'rumahDarmo', at: pt(1330, 455), r: 70, label: 'Periksa' },
      { id: 'rumahSekar', at: pt(1310, 800), r: 70, label: 'Periksa' },
      { id: 'jaring', at: pt(750, 335), r: 80, label: 'Periksa' },
    ],
    exits: [{ rect: rect(935, 1020, 1112, 1125), to: 'kalisari', when: (f) => f.tahap !== 'abu', script: 'kalisari.gerbangTutup' }],
    triggers: [{ id: 'dermaga', rect: rect(925, 200, 1100, 530), when: (f) => f.tahap === 'serangan' }],
  },

  bengkel: {
    name: 'Bengkel Empu Galih',
    image: 'peta-bengkel',
    file: 'assets/peta/bengkel.webp',
    size: [2048, 1152],
    music: () => 'hutan',
    walk: [
      P([[300, 480], [360, 440], [700, 300], [790, 280], [800, 330], [1350, 330], [1430, 420], [1620, 450], [1720, 560], [1730, 680], [1740, 1000], [1620, 1100], [1160, 1100], [1150, 1125], [860, 1125], [850, 1080], [420, 1090], [380, 820], [300, 700], [280, 560]]),
    ],
    blocks: [
      P([[305, 330], [450, 200], [600, 150], [690, 300], [680, 350], [620, 420], [520, 450], [470, 500], [360, 460], [320, 400]]),
      P([[680, 470], [770, 330], [965, 150], [1350, 330], [1320, 520], [1215, 700], [1140, 715], [905, 670], [900, 560], [760, 560], [680, 545]]),
      P([[420, 640], [500, 560], [585, 640], [560, 790], [430, 790]]),
      P([[1230, 700], [1300, 510], [1600, 520], [1700, 640], [1720, 1000], [1600, 1090], [1170, 1090], [1170, 840], [1290, 830]]),
      P([[400, 880], [520, 800], [840, 820], [840, 1080], [420, 1080]]),
    ],
    spawns: {
      dariDunia: { at: pt(1005, 1040), dir: 'up' },
      istirahat: { at: pt(600, 565), dir: 'up' }, // depan gubuk Empu Galih
    },
    npcs: [{ id: 'galih', name: 'Empu Galih', sprite: 'npc-empu-galih', at: pt(1070, 770), when: (f) => !f.galih }],
    spots: [
      { id: 'tungku', at: pt(1000, 640), r: 110, label: 'Periksa' },
      { id: 'landasan', at: pt(500, 720), r: 95, label: 'Periksa' },
      { id: 'gubuk', at: pt(560, 490), r: 80, label: 'Periksa' },
    ],
    exits: [{ rect: rect(860, 1090, 1150, 1125), to: 'bengkel' }],
    triggers: [],
  },

  markas: {
    name: 'Benteng Pulau Sela',
    image: 'peta-markas',
    file: 'assets/peta/markas.webp',
    size: [2048, 1152],
    music: (f) => (f.selaAman ? 'desa' : 'hutan'),
    walk: [
      [[563, 320], [819, 284], [1280, 284], [1446, 294], [1453, 614], [1843, 614], [1843, 928], [1325, 928], [1318, 896], [1203, 896], [1197, 1150], [902, 1150], [896, 896], [781, 896], [768, 928], [307, 928], [307, 832], [602, 832], [614, 435], [563, 429]],
    ],
    blocks: [
      [[941, 602], [998, 538], [1075, 538], [1158, 570], [1171, 627], [1114, 640], [1024, 646], [954, 640]], // beringin & prasasti
      [[1530, 768], [1613, 666], [1843, 659], [1843, 922], [1587, 928], [1530, 870]], // tenda kanan bawah
      [[518, 858], [717, 858], [717, 928], [518, 928]], // peti kayu
    ],
    spawns: {
      dermaga: { at: [1050, 1085], dir: 'up' },
      istirahat: { at: [440, 880], dir: 'down' },
      awal: { at: [1050, 770], dir: 'down' },
    },
    npcs: [
      { id: 'darmo', name: 'Kakek Darmo', sprite: 'npc-nelayan-tua', at: [690, 770], when: (f) => f.istirahatSela },
      { id: 'ningsih', name: 'Ningsih', sprite: 'npc-bocah', at: [840, 800], path: [[840, 800], [1280, 800], [1280, 870], [840, 870]], when: (f) => f.istirahatSela },
      { id: 'bagus', name: 'Kang Bagus', sprite: 'npc-nelayan-muda', at: [1410, 430], when: (f) => f.istirahatSela },
      { id: 'lamba', name: 'Daeng Lamba', sprite: 'npc-lamba', at: [1130, 1010], when: (f) => f.kapal },
      { id: 'pendeta', name: 'Resi Wiradharma', sprite: 'npc-pendeta', at: [880, 700], when: (f) => f.resi },
    ],
    spots: [
      { id: 'barak', at: [435, 835], r: 80, label: 'Istirahat' },
      { id: 'prasasti', at: [1133, 610], r: 95, label: 'Periksa' },
      { id: 'tungku', at: [540, 372], r: 95, label: 'Periksa' },
      { id: 'warung', at: [1455, 488], r: 80, label: 'Periksa' },
      { id: 'menara', at: [1440, 300], r: 80, label: 'Periksa' },
    ],
    exits: [{ rect: [902, 1118, 295, 40], to: 'laut', when: (f) => f.kapal, script: 'markas.belumBoleh' }],
    triggers: [{ id: 'kapalDatang', rect: [880, 900, 340, 200], when: (f) => f.selaAman && f.istirahatSela && !f.kapal }],
    encounter: { zone: 'benteng', when: (f) => !f.selaAman },
  },
};

// Peta dunia: tempat-tempat yang bisa dimasuki
export const DUNIA = {
  image: 'peta-dunia',
  file: 'assets/peta/dunia.webp',
  size: [2048, 1152],
  nodes: [
    { id: 'kalisari', name: 'Desa Kalisari', at: pt(330, 290), r: 62, map: 'kalisari', keluar: pt(345, 375) },
    { id: 'bengkel', name: 'Bengkel Empu Galih', at: pt(680, 675), r: 48, map: 'bengkel', keluar: pt(620, 745) },
    { id: 'gubuk', name: 'Gubuk Ladang', at: pt(452, 515), r: 44, kunci: 'Gubuk peladang yang kosong. Pemiliknya sedang di sawah.' },
    { id: 'wilwapura', name: 'Wilwapura, Ibu Kota', at: pt(1030, 895), r: 62, kunci: 'Gerbang ibu kota dijaga ketat. Rakyat desa tidak boleh masuk tanpa surat izin.' },
    { id: 'padang', name: 'Padang Ratri', at: [1870, 680], r: 56, singgah: 'padang', when: (f) => (f.bab ?? 1) >= 4, kunci: (f) => (f.tahap === 'padang' || f.padangSelesai ? null : 'Padang rumput luas di timur ibu kota. Belum ada alasan untuk ke sana.') },
    { id: 'kawah', name: 'Jalur Kawah Suci', at: [1290, 640], r: 50, singgah: 'kawah', when: (f) => (f.bab ?? 1) >= 5, kunci: (f) => (f.tahap === 'kawah' ? null : 'Jalan setapak menuju kawah gunung suci. Asapnya makin tebal.') },
  ],
};
