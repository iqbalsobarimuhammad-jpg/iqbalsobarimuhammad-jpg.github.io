// Naskah cerita akhir Bab 1 sampai Bab 5.
// Kunci: '<tempat>.<id>' — tempat = id peta jelajah (kalisari, markas, rempah, pura, padang, kawah)
// atau 'laut'. Naskah di sini didahulukan daripada cerita.js; kalau keadaannya bukan
// urusan naskah ini, ia meneruskan ke naskah lama (CERITA).
// s = scene yang menjalankan: punya say, battle, join, picture, chapterCard, choose, goto, objective, ...
import { CERITA } from './cerita.js';
import { restParty, getParty, fixForm } from '../battle/data.js';
import { HD_BODY, HD_TITLE } from '../ui.js';
import { epilogDalang } from './dalang.js';

const bs = (text) => ({ who: 'Banyu', face: 'banyu-senang', text });
const bm = (text) => ({ who: 'Banyu', face: 'banyu-marah', text });
const sekar = (text) => ({ who: 'Sekar', face: 'sekar', text });
const galih = (text) => ({ who: 'Empu Galih', face: 'empu-galih', text });
const mbok = (text) => ({ who: 'Mbok Sari', face: 'mboksari', text });
const darmo = (text) => ({ who: 'Kakek Darmo', face: 'warga', text });
const lamba = (text) => ({ who: 'Daeng Lamba', face: 'daeng-lamba', text });
const lintang = (text) => ({ who: 'Lintang', face: 'lintang', text });
const kencana = (text) => ({ who: 'Dyah Kencana', face: 'dyah-kencana', text });
const mahesa = (text) => ({ who: 'Mahapatih Mahesa', face: 'mahesa', text });
const paksi = (text) => ({ who: 'Paksi Anom', face: 'paksi-anom', text });
const bagus = (text) => ({ who: 'Kang Bagus', text });
const ningsih = (text) => ({ who: 'Ningsih', text });
const resi = (text) => ({ who: 'Resi Wiradharma', text });
const prajurit = (text) => ({ who: 'Prajurit Bayang', text });
const narasi = (text) => ({ text });

const lama = (key) => (s) => CERITA[key]?.(s);
const bab = (s) => s.flags.bab ?? 1;

function giliran(s, key, pilihan) {
  const n = s.flags[`n_${key}`] ?? 0;
  s.flags[`n_${key}`] = n + 1;
  return pilihan[Math.min(n, pilihan.length - 1)];
}

// Pertarungan cerita: tidak bisa kabur. Kalah = ulangi (diatur layar tarung).
const tarung = (s, o) => s.battle({ noFlee: true, ...o });

const punya = (s, id) => getParty(s).members.some((m) => m.id === id);
const petani = (text) => ({ who: 'Tetua Petani', text });
const geni = (text) => ({ who: 'Senapati Geni', text });
const jaya = (text) => ({ who: 'Prabu Jayasena', text });

// Anggota pergi dari kelompok (pilihan pemain)
function pisah(s, id, nama) {
  const p = getParty(s);
  p.members = p.members.filter((m) => m.id !== id);
  fixForm(p);
  s.flags.party = (s.flags.party ?? []).filter((n) => n !== nama);
}

function pulihkan(s) {
  restParty(getParty(s));
  s.sfx((a, t) => a.shimmer(t, 0.8));
  s.cam.flash(500, 255, 244, 214);
}

const TOKO_MARKAS = (s) => (bab(s) >= 3 ? ['jamu', 'kelapa', 'madu', 'minyak'] : ['jamu', 'kelapa', 'madu']);

// Layar akhir (tamat): teks bergantian di layar hitam, lalu ke layar judul
async function layarAkhir(s, pages) {
  s.leaving = true;
  s.audio?.seq.play('cahaya');
  const shade = s.U(s.add.rectangle(480, 270, 960, 540, 0x000000, 0).setDepth(400));
  s.tweens.add({ targets: shade, fillAlpha: 1, duration: 1500 });
  await s.wait(1700);
  for (const [judul, isi] of pages) {
    const t1 = s.U(s.add.text(480, isi ? 220 : 270, judul, { fontFamily: HD_TITLE, fontSize: isi ? '34px' : '48px', fontStyle: '700', color: '#fff1c8', align: 'center' }).setOrigin(0.5).setResolution(2).setDepth(401).setAlpha(0));
    const t2 = isi ? s.U(s.add.text(480, 300, isi, { fontFamily: HD_BODY, fontSize: '19px', color: '#d9cdb4', align: 'center', wordWrap: { width: 760 }, lineSpacing: 6 }).setOrigin(0.5, 0).setResolution(2).setDepth(401).setAlpha(0)) : null;
    const objs = [t1, t2].filter(Boolean);
    s.tweens.add({ targets: objs, alpha: 1, duration: 1000 });
    await s.wait(isi ? 5200 : 3600);
    s.tweens.add({ targets: objs, alpha: 0, duration: 800, onComplete: () => objs.forEach((o) => o.destroy()) });
    await s.wait(900);
  }
  s.scene.start('Title');
}

export const CERITA2 = {
  // =====================================================================
  // BAB 1 (akhir) — Dermaga Kalisari
  // =====================================================================
  'kalisari.dermaga': async (s) => {
    await s.say([
      narasi('Di ujung dermaga, sebuah kapal hitam berbendera api berlabuh. Prajurit berpakaian gelap turun satu per satu.'),
      bm('Hei! Hentikan! Kalian nggak berhak membakar rumah kami!'),
      prajurit('Bocah? Minggir, atau kau ikut terbakar bersama gubukmu.'),
      galih('Bersiaplah, Banyu. Orang-orang seperti mereka tidak mendengar kata-kata.'),
      sekar('Tunggu! Aku ikut!'),
      bs('Sekar?! Bukannya kamu bilang aku nekat?'),
      sekar('Memang. Makanya harus ada yang menjagamu. Panahku untuk yang jauh, tongkat Empu untuk yang dekat.'),
    ]);
    s.hideNpc('sekar');
    await s.join('sekar', 3);
    await s.say([narasi('Tips: Sekar memanah dari barisan belakang. Ketuk "Menu" lalu "Formasi" untuk mengatur barisan.')]);
    await tarung(s, { zone: 'pesisir', enemies: [{ id: 'bayang', lv: 2 }, { id: 'bayang', lv: 3 }] });
    s.hideNpc('prajurit');
    await s.say([
      { who: '???', text: 'Hah! Tiga orang desa mengalahkan prajuritku? Menarik.' },
      narasi('Seorang perwira bertubuh besar melompat turun dari kapal. Pedangnya berpendar merah seperti bara.'),
      { who: 'Senapati Geni', text: 'Aku Senapati Geni, tangan kanan Mahapatih. Desa ini menolak upeti, jadi desa ini harus jadi abu.' },
      galih('Geni... Dulu kau murid paling berbakat di barak istana. Sekarang kau membakar rumah rakyat?'),
      { who: 'Senapati Geni', text: 'Tua bangka! Mahapatih bilang, negeri ini hanya bisa disatukan dengan api!' },
    ]);
    await tarung(s, { zone: 'pesisir', enemies: [{ id: 'senapati', lv: 4, pos: [300, 360] }] });
    await s.say([{ who: 'Senapati Geni', text: 'Ugh... Bocah ini... bukan anak desa biasa...' }, narasi('Tiba-tiba udara menjadi panas. Laut di sekitar dermaga mendidih.')]);
    s.audio?.seq.play('sumpah');
    await s.picture('intro-sumpah', 900);
    await s.say([
      mahesa('Cukup, Geni. Kau mempermalukan panjiku.'),
      bs('Ma... Mahapatih Mahesa? Yang dulu menyelamatkan desa-desa dari bajak laut...?'),
      mahesa('Hm. Jadi kau yang membuat keributan. Ada sesuatu yang bergetar di pinggangmu, bocah.'),
      mahesa('Tunjukkan padaku. Atau aku akan mengambilnya.'),
    ]);
    await s.hidePicture(500);
    await s.battle({ zone: 'pesisir', enemies: [{ id: 'mahesa', lv: 30, hp: 99999, pos: [300, 360] }], noFlee: true, endAfter: 2, loseOk: true });
    await s.say([
      narasi('Satu ayunan tombak Mahesa menghempaskan mereka bertiga ke papan dermaga.'),
      mahesa('Ada bara di matamu, bocah. Kelak kau akan mengerti, Nusantara hanya bisa disatukan lewat api.'),
      mahesa('Keris patah itu... Tirta Wening. Jadi pusaka itu memilih anak nelayan. Lucu.'),
      mahesa('Bawa semua yang masih kuat bekerja. Galangan kapal dan kawah suci membutuhkan tangan.'),
      mbok('Lepaskan! Le! Banyu!'),
      bm('Mbok...! MBOK!'),
      narasi('Pandangan Banyu menggelap. Teriakan Mbok Sari adalah hal terakhir yang ia dengar.'),
    ]);
    s.flags.tahap = 'abu';
    s.flags.restAt = 'kalisari';
    restParty(getParty(s));
    s.objective('');
    return s.goto('kalisari', 'istirahat');
  },

  'kalisari.masuk': async (s) => {
    if (s.flags.tahap === 'abu' && !s.flags.lihatAbu) {
      s.flags.lihatAbu = true;
      await s.wait(500);
      await s.say([
        narasi('Malam itu, Kalisari tinggal abu dan bara.'),
        sekar('Banyu... syukurlah kamu sadar. Kamu pingsan hampir setengah hari.'),
        bm('Mbok... Mbok Sari mana?!'),
        galih('Dibawa. Bersama Bagus dan para pemuda desa. Dirantai ke kapal hitam itu.'),
        galih('Kerja paksa. Rodi. Mahesa sedang membangun sesuatu di kawah gunung suci.'),
        bm('Aku harus mengejar mereka!'),
        galih('Dengan apa? Dengan keris patah dan dua tangan kosong? Kau baru saja melihat sendiri kekuatan orang itu.'),
        galih('Pasukan Bayang akan kembali besok pagi untuk memeriksa sisa desa. Kita harus pergi malam ini juga.'),
        sekar('Ke mana? Jalan selatan dijaga prajurit.'),
        galih('Lewat laut. Ada benteng tua di Pulau Sela, di ujung karang utara. Tak ada yang berani ke sana karena kabarnya dihuni siluman.'),
        bs('...Perahu Bapak! Perahu Bapak masih tersembunyi di balik karang, di pantai timur desa.'),
        sekar('Pantai timur... ujung kanan desa, lewat belakang rumah-rumah. Ayo, sebelum fajar!'),
      ]);
      s.objective('Naik perahu Bapak di pantai timur (ujung kanan desa)');
      return;
    }
    if (bab(s) >= 2 && !s.flags.lihatSepi) {
      s.flags.lihatSepi = true;
      await s.wait(400);
      await s.say([narasi('Desa Kalisari sunyi. Hanya angin laut dan sisa arang yang menyambut.'), bs('(Suatu hari, kita akan membangun desa ini lagi. Aku janji, Mbok.)')]);
      return;
    }
    return lama('kalisari.masuk')(s);
  },

  'kalisari.gerbangTutup': async (s) =>
    s.say([narasi('Di balik gerbang, obor-obor prajurit Bayang masih terlihat berjaga di jalan selatan.'), sekar('Jangan ke sana, Banyu. Kita lewat laut saja, pakai perahu Bapakmu di pantai timur. Ikuti segitiga emas itu.')]),

  // Ujung dermaga saat malam abu: bukan tempat berangkat
  'kalisari.ujung': async (s) => {
    if (s.flags.tahap === 'abu') return s.say([narasi('Laut utara gelap. Lampu kapal hitam Pasukan Bayang masih terlihat di kejauhan.'), sekar('Jangan dari dermaga, Banyu, mereka bisa melihat kita. Perahu Bapakmu kan disembunyikan di pantai timur, di balik karang ujung kanan desa.')]);
    return lama('kalisari.ujung')(s);
  },

  'kalisari.perahu': async (s) => {
    if (s.flags.tahap === 'abu') {
      await s.say([
        narasi('Perahu Bapak masih utuh, tersembunyi di balik batu karang.'),
        darmo('Banyu! Kalian mau berlayar? Bawa ini, bekal dari gudang yang tidak sempat mereka jarah.'),
        narasi('Kakek Darmo memberi 3 Jamu Kunyit.'),
        darmo('Kakek dan Ningsih akan bersembunyi di gua karang. Kalau keadaan aman, kami menyusul.'),
        bm('Kek... jaga Ningsih baik-baik.'),
      ]);
      const p = getParty(s);
      p.items.jamu = (p.items.jamu ?? 0) + 3;
      s.audio?.seq.play('laut');
      await s.picture('intro-malam', 1000);
      await s.say([
        narasi('Di bawah bulan purnama, perahu kecil itu meninggalkan Kalisari yang masih berasap.'),
        sekar('Banyu, kamu menangis?'),
        bm('...Angin lautnya kencang. Mataku kelilipan.'),
        galih('Tidurlah kalian. Biar aku yang memegang kemudi.'),
      ]);
      await s.hidePicture(600);
      await s.chapterCard(2, 'Benteng di Ujung Karang');
      s.flags.tahap = 'sela';
      return s.goto('markas', 'dermaga');
    }
    if (bab(s) >= 2) return s.say([narasi('Bekas tempat perahu Bapak. Perahunya kini tertambat di dermaga Pulau Sela.')]);
    return lama('kalisari.perahu')(s);
  },

  'kalisari.darmo': async (s) => {
    if (s.flags.tahap === 'abu') return s.say([darmo('Mereka membawa Sari, Bagus, dan hampir semua pemuda... Kakek terlalu tua, jadi mereka tinggalkan.'), darmo('Pergilah, Nak. Selamatkan dirimu dulu. Hanya yang hidup yang bisa melawan.')]);
    return lama('kalisari.darmo')(s);
  },
  'kalisari.ningsih': async (s) => {
    if (s.flags.tahap === 'abu') return s.say([ningsih('Kak Banyu... Mbok Sari dibawa orang jahat...'), bs('Kakak akan menjemput Mbok Sari pulang. Kakak janji, Ningsih.')]);
    return lama('kalisari.ningsih')(s);
  },
  'kalisari.rumahBanyu': async (s) => {
    if (bab(s) >= 2 || s.flags.tahap === 'abu') {
      await s.say([narasi('Rumah Banyu. Separuh atapnya terbakar, tapi tikar pandan di sudut masih bisa dipakai beristirahat.')]);
      return s.rest();
    }
    return lama('kalisari.rumahBanyu')(s);
  },
  'kalisari.sumur': async (s) => (bab(s) >= 2 || s.flags.tahap === 'abu' ? s.say([narasi('Sumur desa. Airnya masih jernih, seolah tidak tahu apa yang terjadi.')]) : lama('kalisari.sumur')(s)),
  'kalisari.kapal': async (s) => {
    const v = await s.choose('Si Camar, kapal Daeng Lamba, berlabuh di ujung dermaga.', ['Naik kapal dan berlayar', 'Nanti saja']);
    if (v === 0) return s.goto('laut', 'kalisari');
  },

  // =====================================================================
  // BAB 2 — Benteng Pulau Sela
  // =====================================================================
  'markas.masuk': async (s) => {
    if (s.flags.tahap !== 'sela' || s.flags.selaMasuk) return;
    s.flags.selaMasuk = true;
    await s.wait(500);
    await s.say([
      narasi('Fajar menyingsing di atas Pulau Sela. Tembok batu tua menjulang, ditumbuhi lumut dan akar beringin.'),
      sekar('Jadi ini benteng yang katanya berhantu...'),
      galih('Benteng ini dibangun para leluhur Wilwa, jauh sebelum ada kerajaan. Di tengahnya ada prasasti tua.'),
      galih('Kalau ingatanku benar, prasasti itu bercerita tentang keris yang kau bawa, Banyu.'),
      bs('Tentang Tirta Wening? Ayo kita lihat!'),
      galih('Hati-hati. "Siluman" yang ditakuti nelayan itu mungkin bukan sekadar dongeng.'),
    ]);
    s.objective('Periksa prasasti di tengah benteng');
  },
  'markas.belumBoleh': async (s) =>
    s.say([galih('Perahu Bapakmu terlalu kecil untuk laut lepas, Banyu. Kita butuh kapal sungguhan untuk pergi lebih jauh.')]),

  'markas.prasasti': async (s) => {
    if (!s.flags.selaAman) {
      await s.say([
        narasi('Prasasti batu berdiri di bawah beringin raksasa. Tulisannya aksara kuno, setengah tertutup lumut.'),
        galih('"Dua pusaka ditempa dari satu batu bintang: Keris Tirta Wening si penyejuk, Tombak Bara Murka si pembakar."'),
        galih('"Bila bara memerintah tanpa tirta, negeri terbakar. Bila tirta memerintah tanpa bara, negeri tenggelam."'),
        galih('"Hanya bila keduanya bersaudara, Nusantara berdiri."'),
        bs('Bara Murka... tombak merah menyala yang dibawa Mahesa!'),
        galih('...Ya. Dan akulah yang dulu membangkitkan tombak itu untuknya.'),
        sekar('Empu...?!'),
        galih('Dulu aku percaya Mahesa akan melindungi rakyat kecil. Aku kabur setelah melihat pembantaian pertamanya. Sejak itu aku bersembunyi di pinggir Kalisari.'),
        galih('Kalau kalian tak lagi percaya padaku, aku mengerti.'),
        bs('Empu ikut menyelamatkan Kalisari. Buatku itu sudah cukup.'),
        sekar('Banyu, tanahnya bergetar...!'),
        narasi('Dari kolam di balik prasasti, seekor naga bersisik karang bangkit dengan raungan.'),
      ]);
      s.audio?.seq.play('perang');
      await tarung(s, { zone: 'benteng', enemies: [{ id: 'nagakarang', lv: 8, pos: [300, 370] }] });
      s.flags.selaAman = true;
      await s.say([
        narasi('Naga Karang terbenam kembali ke kolam dan berubah menjadi batu.'),
        galih('Itulah "siluman" Pulau Sela. Penjaga prasasti. Sepertinya ia mengakui kita sekarang.'),
        sekar('Tempat ini... bisa jadi rumah baru untuk orang-orang Kalisari.'),
        bs('Benteng kita sendiri. Tempat kita menyusun kekuatan untuk menjemput Mbok dan yang lain!'),
        galih('Istirahatlah dulu di barak. Kalian berdua hampir roboh.'),
      ]);
      s.audio?.seq.play('desa');
      s.objective('Istirahat di barak');
      return;
    }
    return s.say([galih('"Hanya bila keduanya bersaudara, Nusantara berdiri." ...Kata-kata itu terus mengganggu pikiranku.')]);
  },

  'markas.barak': async (s) => {
    await s.say([narasi('Barak tua yang sudah dibersihkan. Tikar-tikar digelar rapi.')]);
    await s.rest();
    if (s.flags.selaAman && !s.flags.istirahatSela) {
      s.flags.istirahatSela = true;
      await s.wait(400);
      await s.say([
        narasi('Keesokan paginya, sebuah perahu penuh orang merapat di dermaga benteng.'),
        ningsih('Kak Banyu! Kak Sekar!'),
        darmo('Kami menyusul seperti janji Kakek. Dan lihat siapa yang kami temukan terapung di laut!'),
        bagus('Banyu... syukurlah kalian selamat.'),
        bm('Kang Bagus! Kakang lolos dari kapal hitam itu?!'),
        bagus('Aku melompat ke laut waktu kapal mereka singgah di muara. Tapi Mbok Sari dan yang lain... dibawa ke kawah gunung suci.'),
        bagus('Mereka dipaksa menggali siang malam. Membangun candi untuk "membangunkan api", kata para mandor.'),
        galih('Membangunkan api kawah... Mahesa ingin kekuatan Bara Murka berlipat ganda.'),
        bagus('Aku tidak bisa bertarung, Banyu. Tapi aku bisa berdagang. Aku buka warung di benteng ini, ya.'),
        galih('Dan aku akan menyalakan tungku di sudut barat. Senjata kalian perlu ditempa kalau mau melawan Pasukan Bayang.'),
      ]);
      s.makeNpcs();
      s.objective('Bicara dengan warga, lalu cek dermaga');
    }
  },

  'markas.kapalDatang': async (s) => {
    s.flags.kapal = true; // jangan terpicu dua kali
    s.cam.shake(300, 0.003);
    s.sfx((a, t) => a.kentongan(t, 4, 1));
    await s.say([
      narasi('Dentum meriam terdengar dari laut. Sebuah kapal pinisi berlayar putih meluncur ke dermaga, dikejar perahu-perahu hitam Pasukan Bayang.'),
      { who: '???', text: 'Hoi, yang di dermaga! Kalian penghuni benteng ini? Bagus! Bantu aku menghajar tikus-tikus ini!' },
      narasi('Seorang pelaut berbadan kekar melompat ke dermaga sambil mengayunkan dayung besar.'),
      lamba('Daeng Lamba dari Tanah Ugi, nakhoda Si Camar! Mereka mengejarku karena aku menolak mengangkut budak rodi!'),
      bm('Musuh Pasukan Bayang adalah kawan kami! Ayo!'),
    ]);
    await s.join('lamba', 9);
    s.audio?.seq.play('perang');
    await tarung(s, { zone: 'laut', bg: 'tarung-laut', enemies: [{ id: 'bayang', lv: 8 }, { id: 'bayang2', lv: 8 }, { id: 'bayang', lv: 9 }] });
    await s.say([
      lamba('Ha! Lihat mereka kabur seperti ikan teri! Kalian lumayan juga, anak-anak!'),
      lamba('Jadi kalian mau melawan Mahesa? Sendirian, dari benteng kosong ini?'),
      bs('Nggak sendirian lagi kalau Daeng mau ikut.'),
      lamba('Ha! Lancang! ...Aku suka. Laut ini milik semua orang, bukan milik satu Mahapatih.'),
      lamba('Si Camar siap berlayar ke mana pun kalian mau. Panggil aku di dermaga.'),
    ]);
    s.makeNpcs();
    await s.chapterCard(3, 'Panji Sedulur');
    s.flags.tahap = 'rempah';
    await s.say([
      galih('Banyu. Kalau kita ingin melawan Bara Murka, Tirta Wening harus utuh kembali.'),
      galih('Untuk menempanya, aku butuh dua hal: besi bintang, dan air suci dari Pura Tirta di Nusa Pura.'),
      lamba('Besi bintang? Ada batu jatuh dari langit di Kepulauan Rempah bulan lalu! Tapi Syahbandar di sana menyita semuanya.'),
      sekar('Syahbandar yang tunduk pada Mahesa, pasti.'),
      bs('Kalau begitu tujuan pertama: Kepulauan Rempah!'),
    ]);
    s.objective('Berlayar ke Kepulauan Rempah (dari dermaga)');
  },

  'markas.darmo': async (s) =>
    s.say(giliran(s, 'darmo2', [[darmo('Benteng ini lebih kokoh dari rumah Kakek dulu. Ningsih senang sekali bisa lari-lari di sini.')], [darmo('Kalau lelah, istirahatlah di barak. Kakek yang menjaga tikar-tikarnya tetap bersih.')]])),
  'markas.ningsih': async (s) => s.say(giliran(s, 'ningsih2', [[ningsih('Kak, kata Kakek, prasasti itu bisa bicara! Benar nggak?')], [ningsih('Kalau Kakak jemput Mbok Sari, aku mau bikin kalung kerang buat Mbok!')]])),
  'markas.bagus': async (s) => {
    await s.say([bagus('Mau belanja, Banyu? Harga teman, tapi tetap bayar ya!')]);
    return s.shop('Warung Kang Bagus', TOKO_MARKAS(s));
  },
  'markas.warung': async (s) => {
    if (!s.flags.istirahatSela) return s.say([narasi('Bekas warung tua. Rak-raknya kosong dan berdebu.')]);
    return s.shop('Warung Kang Bagus', TOKO_MARKAS(s));
  },
  'markas.menara': async (s) => s.say([narasi('Menara pengawas. Dari atas sini, laut terlihat sampai ke cakrawala.'), ...(s.flags.tujuan ? [narasi(`Tujuan saat ini: ${s.flags.tujuan}.`)] : [])]),
  'markas.lamba': async (s) => {
    await s.say(giliran(s, 'lamba', [[lamba('Si Camar sudah kubersihkan dari ujung ke ujung. Siap berangkat kapan saja!')], [lamba('Mau berlayar? Bilang saja tujuannya!')]]));
    const v = await s.choose('Berlayar dengan Si Camar?', ['Ya, angkat sauh!', 'Nanti saja']);
    if (v === 0) return s.goto('laut', 'markas');
  },
  'markas.pendeta': async (s) => {
    await s.say(giliran(s, 'resi', [[resi('Pulau ini menyimpan doa para leluhur. Aku merasakannya di setiap batu.'), resi('Kalau tubuh kalian lelah, biar aku doakan.')], [resi('Kemarilah, Nak. Biar air doa menyegarkan kalian.')]]));
    pulihkan(s);
    await s.wait(500);
    await s.say([narasi('HP dan Tenaga semua anggota pulih.')]);
  },

  // Tungku Empu Galih: tempa senjata, dan menempa ulang Tirta Wening (Bab 4)
  'markas.tungku': async (s) => {
    if (!s.flags.istirahatSela) return s.say([narasi('Tungku tua yang sudah lama dingin. Abu di dalamnya mengeras seperti batu.')]);
    if (s.flags.tahap === 'tempa') return CERITA2['markas.tempaKeris'](s);
    await s.say(giliran(s, 'tungku', [[galih('Senjata yang tajam menyelamatkan nyawa. Bawa kepeng, akan kutempa senjatamu.')], [galih('Mau kutempa lagi? Palu ini sudah tidak sabar.')]]));
    return s.forge();
  },

  'markas.tempaKeris': async (s) => {
    s.flags.tahap = 'padang';
    s.audio?.seq.play('sumpah');
    await s.say([
      galih('Besi bintang dari Kepulauan Rempah. Air suci dari Pura Tirta. Saatnya, Banyu.'),
      resi('Aku akan melantunkan mantra penyatuan. Empu, mulailah.'),
      narasi('Tiga hari tiga malam, palu Empu Galih berdentang tanpa henti. Doa Resi menggema di seluruh benteng.'),
    ]);
    for (let i = 0; i < 4; i++) {
      s.sfx((a, t) => a.hit(t, 1));
      s.cam.shake(120, 0.002);
      await s.wait(420);
    }
    s.sfx((a, t) => {
      a.gong(t, 44, 1);
      a.shimmer(t + 0.1, 1);
    });
    s.cam.flash(900, 180, 230, 255);
    await s.wait(700);
    await s.picture('intro-cahaya', 900);
    s.flags.kerisUtuh = true;
    await s.say([
      narasi('Pada malam ketiga, cahaya biru menyelimuti tungku. Tirta Wening utuh kembali.'),
      galih('Pusaka penyejuk... Sudah ratusan tahun tidak ada yang melihatnya utuh.'),
      bs('Keris ini... hangat. Seperti tangan Mbok.'),
      narasi('Banyu mempelajari jurus "Tirta Wening": serang semua musuh sekaligus memulihkan kawan.'),
    ]);
    await s.hidePicture(600);
    await s.say([
      narasi('Pagi harinya, sebuah perahu nelayan merapat. Seorang pemuda berkain lusuh turun, tapi langkahnya tegap seperti bangsawan.'),
      punya(s, 'lintang') ? lintang('...Tidak mungkin. Itu Prabu Paksi Anom. Raja Wilwapura.') : lamba('...Tunggu. Wajah itu ada di koin perak Wilwa. Itu Prabu Paksi Anom! Raja Wilwapura!'),
      paksi('Ssst. Tidak ada yang tahu aku di sini. Bagi istana, Prabu sedang bersemedi di kamarnya.'),
      paksi('Aku raja yang tidak punya kuasa. Setiap titahku ditulis oleh Mahesa. Tapi kali ini aku tidak bisa diam saja.'),
      paksi('Putri Dyah Kencana dari Saunggalih sedang dalam perjalanan ke Trowangga untuk menikah denganku. Rombongannya berkemah di Padang Ratri.'),
      paksi('Mahesa ingin sang putri diserahkan sebagai tanda takluk Saunggalih, bukan sebagai pengantin. Kalau mereka menolak, Senapati Geni sudah menunggu dengan pasukan.'),
      bm('Itu jebakan! Kita harus ke Padang Ratri sekarang!'),
      paksi('Kumohon, lindungi dia. Aku harus kembali sebelum Mahesa sadar aku pergi.'),
      galih('Padang Ratri ada di timur ibu kota. Berlayarlah ke dermaga Kalisari, lalu ikuti jalan besar.'),
    ]);
    s.flags.tandai = 'padang';
    s.objective('Ke Padang Ratri (berlayar ke Tanah Wilwa)');
  },

  // =====================================================================
  // BAB 3 — Kepulauan Rempah & Nusa Pura
  // =====================================================================
  'rempah.masuk': async (s) => {
    if (s.flags.rempahMasuk) return;
    s.flags.rempahMasuk = true;
    await s.say([
      narasi('Bandar Rempah. Pelabuhan ramai yang wangi pala dan cengkih, tapi wajah para petaninya muram.'),
      lamba('Dulu tempat ini pasar paling meriah di Nusantara. Sekarang pajaknya mencekik.'),
      sekar('Gudang batu besar di ujung alun-alun itu dijaga prajurit Bayang. Pasti di sana besi bintangnya.'),
    ]);
    s.objective('Selidiki Gudang Syahbandar');
  },
  'rempah.pasar': async (s) => {
    await s.say([{ who: 'Pedagang Rempah', text: 'Silakan, silakan! Ramuan dari rempah pilihan, ampuh untuk luka apa saja!' }]);
    return s.shop('Pasar Rempah', ['jamu', 'kelapa', 'madu', 'minyak', 'ramuan']);
  },
  'rempah.kedai': async (s) => {
    if (s.flags.rempahSelesai && s.flags.rempahDijual) return s.say([{ who: 'Pemilik Kedai', text: 'Syahbandar sudah pergi, rempah kami juga ikut pergi. ...Mau pesan apa? Cepat saja.' }]);
    if (s.flags.rempahSelesai) return s.say([{ who: 'Pemilik Kedai', text: 'Gudang Syahbandar sudah dibuka untuk rakyat! Rempah kami kembali jadi milik kami. Terima kasih, anak-anak muda!' }]);
    return s.say(
      giliran(s, 'kedai', [
        [{ who: 'Pemilik Kedai', text: 'Batu bintang? Ssst! Jatuh di kebun pala bulan lalu. Juragan Durga, Syahbandar kita, langsung menyitanya.' }, { who: 'Pemilik Kedai', text: 'Katanya mau dikirim ke istana Trowangga untuk Mahapatih.' }],
        [{ who: 'Pemilik Kedai', text: 'Hati-hati. Ada yang bilang, seorang pembunuh bayaran Mahesa ikut menjaga gudang itu. Perempuan bermata dingin.' }],
        [{ who: 'Pemilik Kedai', text: 'Kalau kalian butuh obat, pasar di sebelah menjual ramuan rempah yang manjur.' }],
      ]),
    );
  },
  'rempah.gudang': async (s) => {
    if (s.flags.rempahSelesai && s.flags.rempahDijual) return s.say([narasi('Gudang itu kosong melompong. Dua petani di depannya memandang kalian dengan dingin.')]);
    if (s.flags.rempahSelesai) return s.say([narasi('Pintu gudang terbuka lebar. Para petani bergantian mengambil kembali karung-karung rempah mereka.')]);
    await s.say([
      narasi('Pintu gudang syahbandar dijaga ketat. Karung-karung rempah rampasan menumpuk sampai langit-langit.'),
      prajurit('Berhenti! Ini gudang milik Mahapatih!'),
      bm('Bukan. Ini milik petani yang menanamnya!'),
    ]);
    s.audio?.seq.play('perang');
    await tarung(s, { zone: 'rempah', bg: 'tarung-pesisir', enemies: [{ id: 'bayang2', lv: 11 }, { id: 'bayang', lv: 11 }, { id: 'bayang2', lv: 11 }] });
    await s.say([
      { who: 'Juragan Durga', text: 'Siapa yang berani mengacau di gudangku?! Kalian tahu berapa nilai rempah di sini?' },
      lamba('Lebih dari nilai nyawamu, Juragan gendut!'),
      { who: 'Juragan Durga', text: 'Kurang ajar! Pengawal! ...Ah, sudahlah, biar kuhajar sendiri!' },
    ]);
    await tarung(s, { zone: 'rempah', bg: 'tarung-pesisir', enemies: [{ id: 'senapati', lv: 12, name: 'Juragan Durga', tint: 0xffd27a, pos: [300, 360] }, { id: 'bayang', lv: 10 }] });
    await s.say([
      narasi('Di balik karung-karung rempah, sebongkah batu hitam berkilau perak: besi bintang!'),
      galih('Ini dia. Besi dari langit, bahan yang sama dengan Tirta Wening.'),
      { who: '???', text: 'Letakkan batu itu.' },
      narasi('Sosok berpakaian gelap turun dari kasau atap tanpa suara. Dua pisau tipis berkilat di tangannya.'),
      lintang('Aku Lintang dari Pasukan Bayang. Perintahku: batu itu sampai ke Trowangga. Dan pembawa Tirta Wening dibawa hidup-hidup.'),
      sekar('Banyu, hati-hati. Dia jauh lebih berbahaya dari prajurit biasa.'),
    ]);
    await tarung(s, { zone: 'rempah', bg: 'tarung-pesisir', enemies: [{ id: 'lintangmusuh', lv: 13, pos: [300, 360] }] });
    s.flags.rempahSelesai = true;
    s.flags.tahap = 'pura';
    s.makeNpcs?.(); // penjaga gudang pergi
    const p = getParty(s);
    await s.say([
      lintang('Kau... bertarung bukan untuk dirimu sendiri. Aneh.'),
      bs('Kamu juga, kan? Matamu nggak kelihatan seperti orang yang suka membunuh.'),
      lintang('...Jangan sok tahu.'),
      narasi('Lintang melempar bom asap dan menghilang.'),
      narasi('Gudang itu kini tanpa penjaga. Ratusan karung pala dan cengkih sitaan menumpuk sampai langit-langit.'),
      lamba('Rempah sebanyak ini... kalau dijual ke saudagar Swarna, bisa membiayai perang kita setahun penuh.'),
      sekar('Tapi ini rempah milik petani di sini. Mereka yang menanam dan memetiknya.'),
    ]);
    const v = await s.choose('Apa yang dilakukan dengan rempah sitaan?', ['Kembalikan kepada para petani', 'Jual untuk biaya perang']);
    if (v === 0) {
      s.flags.rempahDibagi = true;
      p.kepeng += 150;
      await s.say([
        narasi('Kalian membuka pintu gudang lebar-lebar. Para petani berebut masuk, menangis sambil memeluk karung-karung rempah mereka.'),
        petani('Kami tidak punya banyak. Terimalah 150 kepeng ini.'),
        petani('Dan ingat, anak muda: kalau suatu hari kalian butuh bantuan di laut, perahu-perahu kami akan datang.'),
      ]);
    } else {
      s.flags.rempahDijual = true;
      p.kepeng += 900;
      await s.say([
        narasi('Rempah sitaan dijual kepada saudagar Swarna. Kalian mendapat 900 kepeng.'),
        petani('...Jadi kalian sama saja dengan Syahbandar. Cuma beda bendera.'),
        bm('...'),
        lamba('Perang butuh biaya, Pak Tua. Kelak kalian akan mengerti.'),
      ]);
    }
    await s.say([galih('Besi bintang sudah di tangan. Sekarang air suci dari Nusa Pura.')]);
    s.objective('Berlayar ke Nusa Pura');
  },
  'rempah.penjaga': async (s) => s.say([prajurit('Minggir, bocah! Gudang Syahbandar ini milik Mahapatih. Yang mendekat pintu, kami tangkap!')]),
  'rempah.lamba': async (s) => {
    const v = await s.choose(s.flags.rempahSelesai ? 'Daeng Lamba: "Si Camar siap. Berlayar sekarang?"' : 'Daeng Lamba: "Besi bintangnya belum didapat. Tetap mau berlayar?"', ['Angkat sauh!', 'Nanti dulu']);
    if (v === 0) return s.goto('laut', 'rempah');
  },

  'pura.masuk': async (s) => {
    if (s.flags.puraMasuk) return;
    s.flags.puraMasuk = true;
    await s.say([
      narasi('Nusa Pura. Pulau berhutan lebat yang diselimuti kabut. Suara genta samar terdengar dari kejauhan.'),
      sekar('Tempat ini... damai sekali. Tapi ada yang mengawasi kita dari pepohonan.'),
      lamba('Monyet-monyet batu penjaga pura. Konon mereka tidak suka tamu yang membawa senjata.'),
    ]);
    s.objective('Cari Pura Tirta di balik gerbang');
  },
  'pura.kolam': async (s) => {
    if (!s.flags.puraSelesai) return s.say([narasi('Kolam batu berisi teratai. Airnya jernih, tapi bukan air suci yang dicari. Mata air suci ada di dalam pura.')]);
    return s.say([narasi('Air kolam berkilau tenang. Dari sini terdengar genta dari dalam pura.')]);
  },
  'pura.pelinggih': async (s) => {
    if (s.flags.puraSesaji) return s.say([narasi('Pelinggih kecil berukir. Asap dupa mengepul pelan.')]);
    s.flags.puraSesaji = true;
    const p = getParty(s);
    p.items.madu = (p.items.madu ?? 0) + 2;
    return s.say([narasi('Di sisi pelinggih ada sarang lebah hutan yang sudah ditinggalkan. Dapat 2 Madu Hutan.')]);
  },
  'pura.gerbang': async (s) => {
    await s.say([
      narasi('Gerbang pura bercelah, diapit dua arca kera raksasa. Salah satu arca itu tiba-tiba membuka mata.'),
      { who: 'Wanara Agung', text: 'MANUSIA BERSENJATA. BUKTIKAN HATIMU, ATAU PERGILAH.' },
    ]);
    s.audio?.seq.play('perang');
    await tarung(s, { zone: 'pura', enemies: [{ id: 'wanara', lv: 15, name: 'Wanara Agung', big: 1.45, tint: 0xe8d8b0, hp: 1100, pos: [300, 384] }, { id: 'wanara', lv: 13 }, { id: 'wanara', lv: 13 }] });
    await s.say([
      { who: 'Wanara Agung', text: 'HATIMU... SEJERNIH AIR. MASUKLAH.' },
      narasi('Di dalam pura, seorang resi tua sedang menimba air dari mata air yang berkilau.'),
      resi('Sudah lama aku menunggu pembawa Tirta Wening. Namaku Wiradharma.'),
      resi('Ambillah air suci ini. Dan bila kalian izinkan, aku akan ikut. Mantra penyatuan pusaka harus dibacakan saat keris ditempa.'),
      bs('Terima kasih, Resi!'),
      narasi('Tiba-tiba terdengar teriakan dari luar gerbang. Lintang terhuyung masuk, bahunya berdarah.'),
      lintang('Kalian... lari... Mereka datang...'),
      prajurit('Itu dia pengkhianatnya! Mahapatih bilang, yang gagal tidak berguna lagi! Habisi dia!'),
      sekar('Mereka mau membunuh rekan sendiri?!'),
      bm('Lintang, berdiri di belakangku!'),
      lintang('...Kenapa kau menolongku? Aku musuhmu.'),
      bs('Hari ini, kita sama-sama dikejar Pasukan Bayang. Itu sudah cukup.'),
    ]);
    await s.join('lintang', 15);
    await tarung(s, { zone: 'pura', enemies: [{ id: 'bayang', lv: 15 }, { id: 'bayang2', lv: 16 }, { id: 'bayang', lv: 15 }, { id: 'bayang2', lv: 16 }] });
    s.flags.puraSelesai = true;
    s.flags.resi = true;
    s.flags.tahap = 'tempa';
    await s.say([
      lintang('Aku yatim sejak kecil. Mahesa menemukanku di desa yang terbakar dan membesarkanku di barak Bayang.'),
      lintang('Dia bilang bajak laut yang membakar desaku. Hari ini, prajurit tadi mengaku... desaku dibakar atas perintah Mahesa sendiri.'),
      bm('Sama seperti Kalisari...'),
      lintang('Izinkan aku ikut, Banyu. Pisauku untukmu, sampai Mahesa membayar semuanya.'),
      lamba('Hati-hati, Banyu. Kemarin dia masih menodongkan pisau ke leher kita.'),
    ]);
    const v = await s.choose('Lintang ingin ikut bertarung bersama kalian.', ['"Selamat datang, Lintang."', '"Maaf. Aku belum bisa percaya padamu."']);
    if (v === 0) {
      await s.say([
        bs('Selamat datang, Lintang. Musuh kita sama sekarang.'),
        lintang('...Terima kasih. Aku tidak akan membuatmu menyesal.'),
      ]);
    } else {
      s.flags.lintangDiusir = true;
      pisah(s, 'lintang', 'Lintang');
      await s.say([
        bm('Maaf. Kemarin kau hampir menangkap kami. Aku belum bisa percaya padamu.'),
        lintang('...Wajar. Aku pun tidak akan percaya pada diriku sendiri.'),
        lintang('Aku akan mencari jalanku sendiri. Mungkin pulang ke tempat aku dulu kehilangan rumah.'),
        narasi('Lintang membalut bahunya, lalu menghilang ke balik kabut Nusa Pura.'),
        sekar('...Kau yakin, Banyu?'),
      ]);
    }
    await s.say([galih('Besi bintang dan air suci sudah lengkap. Kita pulang ke Pulau Sela.')]);
    await s.chapterCard(4, 'Tragedi Padang Ratri');
    s.objective('Pulang ke Pulau Sela, temui Empu Galih di tungku');
  },
  'pura.pura': async (s) => {
    await s.say([narasi('Pura Tirta sunyi. Mata air suci mengalir jernih. Kalian membasuh muka dan merasa segar kembali.')]);
    pulihkan(s);
    await s.wait(400);
    await s.say([narasi('HP dan Tenaga semua anggota pulih.')]);
  },

  // =====================================================================
  // BAB 4 — Padang Ratri
  // =====================================================================
  'padang.masuk': async (s) => {
    if (s.flags.padangSelesai || s.flags.padangMasuk) return;
    s.flags.padangMasuk = true;
    await s.say([
      narasi('Padang Ratri. Tenda-tenda berpanji kuning-hijau Saunggalih berdiri di tengah padang, dikepung prajurit Bayang dan prajurit asing berbaju besi.'),
      lamba('Mereka sudah mulai! Pengawal sang putri bertahan mati-matian!'),
    ]);
    s.objective('Selamatkan rombongan Saunggalih');
  },
  'padang.medan': async (s) => {
    s.audio?.seq.play('perang');
    await s.say([
      narasi('Dari punggung bukit, medan perang terlihat terbelah dua. Di barat, kemah komando Senapati Geni berpanji api. Di timur, tenda besar Saunggalih mulai dikepung.'),
      lamba('Kalau kita hantam kemah komandonya, pasukan mereka kehilangan kepala!'),
      sekar('Tapi barisan di depan tenda raja hampir jebol! Kalau kita terlambat...'),
    ]);
    const v = await s.choose('Ke mana Banyu memimpin kawan-kawannya?', ['Terobos ke tenda raja Saunggalih', 'Serbu kemah komando Geni']);
    const tenda = v === 0;
    s.flags.padangJalan = tenda ? 'tenda' : 'kemah';
    if (tenda) {
      await s.say([narasi('Kalian menerjang ke tengah pertempuran, langsung menuju tenda raja.'), prajurit('Ada pemberontak membantu orang Saunggalih! Hadang mereka!')]);
      await tarung(s, { zone: 'padang', enemies: [{ id: 'bayang', lv: 18 }, { id: 'bayang2', lv: 18 }, { id: 'bayang', lv: 18 }] });
    } else {
      await s.say([narasi('Kalian memutar lewat ilalang tinggi dan menyerbu kemah komando dari belakang.'), prajurit('Serangan dari belakang! Lindungi peta perang!')]);
      await tarung(s, { zone: 'padang', enemies: [{ id: 'bayang', lv: 18 }, { id: 'bayang2', lv: 18 }, { id: 'bayang', lv: 18 }] });
      getParty(s).kepeng += 400;
      s.flags.petaArmada = true;
      await s.say([
        narasi('Di meja komando tergeletak peti kepeng dan sebuah peta laut bertanda merah: tempat berlabuhnya Armada Langit Utara.'),
        lamba('Peta armada! Dengan ini aku tahu celah di antara kapal-kapal mereka!'),
        narasi('Dapat 400 kepeng dan Peta Armada.'),
        narasi('Tapi dari timur terdengar jerit para dayang. Asap hitam membubung dari tenda Saunggalih.'),
        bm('Tenda raja! Cepat!'),
      ]);
    }
    await s.say([
      narasi('Seorang perempuan berkain hijau menebas barisan prajurit dengan kipas besinya, melindungi para dayang di belakangnya.'),
      { who: '???', text: 'Siapa kalian? Prajurit Mahesa tidak bertarung melawan rekannya sendiri.' },
      bs('Kami dari Pulau Sela! Prabu Paksi Anom sendiri yang meminta kami datang!'),
      kencana('Paksi... Jadi dia tidak mengkhianati kami. Aku Dyah Kencana, putri Saunggalih. Saunggalih tidak akan berlutut. Bertarunglah di sisiku!'),
    ]);
    await s.join('kencana', 20);
    await tarung(s, { zone: 'padang', enemies: [{ id: 'utara', lv: 19 }, { id: 'utara', lv: 19 }, { id: 'bayang2', lv: 19 }] });
    await s.say([
      kencana('Prajurit berbaju besi itu... bukan orang Nusantara. Itu prajurit Armada Langit Utara!'),
      geni('Hahaha! Bocah Kalisari! Kita bertemu lagi!'),
      geni('Serahkan sang putri sebagai tanda takluk Saunggalih, dan sisa rombongannya boleh pulang hidup-hidup!'),
      kencana('Saunggalih datang membawa persahabatan, bukan upeti!'),
      galih('Geni... Kau bahkan bersekutu dengan orang asing sekarang?'),
      geni('Mahapatih punya rencana besar, tua bangka. Kali ini aku tidak akan kalah!'),
    ]);
    if (tenda) {
      await s.say([
        narasi('Senapati Geni mengangkat tangan. Di belakangnya, seorang pemanah membidik Prabu Jayasena yang berdiri di depan tenda.'),
        bm('AWAS!'),
        narasi('Banyu melompat dan menangkis anak panah itu dengan Tirta Wening. Panah patah dua dan jatuh di kaki sang raja.'),
        jaya('Anak muda...!'),
      ]);
    }
    await tarung(s, { zone: 'padang', enemies: [{ id: 'senapati', lv: 21, pos: [300, 360] }, { id: 'utara', lv: 19 }, { id: 'utara', lv: 19 }] });
    await s.say([
      geni('Kenapa... kenapa aku kalah... dengan pedang yang sama yang diajarkan Empu...'),
      galih('Karena pedangmu bertarung untuk ketakutan, Geni.'),
    ]);
    const a = await s.choose('Senapati Geni berlutut dengan pedang patah. Apa yang dilakukan?', ['Biarkan dia pergi', 'Tawan dia']);
    if (a === 0) {
      s.flags.geniAmpun = true;
      await s.say([
        bs('Pergilah. Kalau masih ada hati, tinggalkan Mahesa.'),
        galih('Dengarkan anak ini, Geni. Pulanglah.'),
        geni('...Kau masih memanggilku dengan nama itu, Empu. Seperti dulu.'),
        narasi('Senapati Geni pergi seorang diri, tanpa menoleh. Sisa pasukannya kocar-kacir.'),
      ]);
    } else {
      s.flags.geniDitawan = true;
      await s.say([
        kencana('Dia akan diadili di Saunggalih.'),
        geni('Hah... Silakan. Tapi dengar ini, bocah. Bara Murka melemah kalau disiram air suci. Mahesa tidak pernah mau ada yang tahu itu.'),
        galih('...Kenapa kau memberi tahu kami?'),
        geni('Karena aku muak jadi anjingnya.'),
        narasi('Senapati Geni dibawa sebagai tawanan Saunggalih. Sisa pasukannya kocar-kacir.'),
      ]);
    }
    if (tenda) {
      s.flags.jayasenaHidup = true;
      await s.say([
        jaya('Kencana, putriku... Anak-anak muda inilah yang menyelamatkan nyawa ayahmu.'),
        kencana('Ayahanda! Syukurlah...'),
        jaya('Saunggalih datang membawa persahabatan, dan hari ini persahabatan itu dibalas dengan panah. Tapi tidak oleh kalian.'),
        jaya('Kencana, bergandengan tanganlah dengan anak muda ini. Bukan berlutut, bukan pula membakar.'),
        narasi('Banyak prajurit dan dayang Saunggalih gugur hari itu, tapi sang raja selamat. Kabar Padang Ratri menyebar ke seluruh Nusantara.'),
        narasi('Saunggalih memutuskan hubungan dengan istana dan berdiri bersama panji Pulau Sela.'),
      ]);
    } else {
      await s.say([
        narasi('Sang putri selamat, tapi dengan harga yang mahal.'),
        narasi('Di dalam tenda yang koyak, Prabu Jayasena, raja Saunggalih dan ayah Dyah Kencana, terbaring dengan luka panah di dadanya.'),
        jaya('Kencana... jangan balas api dengan api... Bergandengan tanganlah dengan anak muda ini... bukan berlutut, bukan pula membakar...'),
        kencana('Ayahanda...!'),
        narasi('Prabu Jayasena menghembuskan napas terakhirnya saat matahari tenggelam di Padang Ratri.'),
        narasi('Kabar tragedi itu menyebar ke seluruh Nusantara. Saunggalih memutuskan hubungan dengan istana dan berdiri bersama panji Pulau Sela.'),
      ]);
    }
    s.flags.padangSelesai = true;
    s.flags.tandai = null;
    s.makeNpcs?.();
    await s.chapterCard(5, 'Bara dan Tirta');
    s.flags.tahap = 'armada';
    await s.say([
      kencana('Mata-mata Saunggalih membawa kabar. Mahesa berjanji memberikan rempah Nusantara kepada Armada Langit Utara.'),
      kencana('Sebagai gantinya, mereka memberinya meriam dan kapal untuk menundukkan semua pulau.'),
      punya(s, 'lintang') ? lintang('Armada itu sedang berlabuh di laut utara, menunggu sinyal untuk menyerang Pulau Sela.') : kencana('Armada itu berlabuh di laut utara, menunggu sinyal untuk menyerang Pulau Sela.'),
      lamba('Kalau begitu kita serang duluan! Si Camar kecil, tapi lincah!'),
      bm('Kita hadang mereka di laut. Lalu kita ke kawah. Mbok Sari dan semua orang menunggu.'),
    ]);
    s.objective('Hadang Armada Utara di laut (berlayar dari dermaga)');
  },
  'padang.desa': async (s) => {
    await s.say([{ who: 'Dayang Saunggalih', text: 'Perkemahan Saunggalih selalu terbuka untuk kalian. Beristirahatlah, dan ambil bekal yang kalian perlukan.' }]);
    pulihkan(s);
    await s.wait(400);
    await s.say([narasi('HP dan Tenaga semua anggota pulih.')]);
    return s.shop('Perbekalan Saunggalih', ['jamu', 'kelapa', 'madu', 'minyak', 'ramuan']);
  },
  'padang.musuh': async (s) => CERITA2['padang.medan'](s),

  // =====================================================================
  // BAB 5 — Armada Utara & Kawah Suci
  // =====================================================================
  'laut.armada': async (s) => {
    s.audio?.seq.play('perang');
    await s.picture('intro-armada', 900);
    await s.say([
      narasi('Puluhan kapal besar Armada Langit Utara memenuhi laut. Meriam-meriam mereka mengarah ke Nusantara.'),
      lamba('Pegangan yang kuat! Si Camar akan menyelinap di antara kapal-kapal raksasa itu!'),
      kencana('Kita naiki kapal induknya dan jatuhkan laksamana mereka. Tanpa pemimpin, armada akan kacau.'),
    ]);
    await s.hidePicture(500);
    if (s.flags.ugiSekutu) {
      await s.say([
        narasi('Dari balik tanjung, belasan pinisi berlayar merah muncul memotong jalur kapal-kapal pengawal.'),
        lamba('Ha! Galangan Ugi menepati janjinya! Saudara-saudaraku akan menahan kapal pengawal!'),
        narasi('Gelombang pertama Armada Utara tertahan oleh pinisi-pinisi Tanah Ugi.'),
      ]);
    } else {
      await tarung(s, { zone: 'laut', bg: 'tarung-laut', enemies: [{ id: 'utara', lv: 23 }, { id: 'utara', lv: 23 }, { id: 'utara', lv: 24 }] });
    }
    if (s.flags.petaArmada) {
      await s.say([
        narasi('Berkat peta rampasan dari kemah Geni, Daeng Lamba menyelipkan Si Camar lewat celah sempit, langsung ke lambung kapal induk.'),
        lamba('Mereka tidak tahu kita sudah di bawah hidung mereka!'),
      ]);
    } else {
      await s.say([narasi('Kalian melompat dari kapal ke kapal, menembus barisan pelaut asing.')]);
      await tarung(s, { zone: 'laut', bg: 'tarung-laut', enemies: [{ id: 'utara', lv: 24 }, { id: 'gurita', lv: 24 }, { id: 'utara', lv: 24 }, { id: 'todak', lv: 23 }] });
    }
    await s.say([
      { who: 'Laksamana Utara', text: 'Penduduk pulau berani naik ke kapalku? Mahesa bilang kalian cuma nelayan dan petani.' },
      bm('Nelayan dan petani yang tanahnya mau kalian rampas!'),
      { who: 'Laksamana Utara', text: 'Rempah, emas, budak... Negeri kalian terlalu kaya untuk dibiarkan bebas. Habisi mereka!' },
    ]);
    if (s.flags.rempahDibagi) {
      await s.say([
        narasi('Tiba-tiba puluhan perahu kecil merapat ke lambung kapal induk. Para petani Bandar Rempah naik membawa air, ramuan, dan nasi bungkus.'),
        petani('Kami datang membalas budi, anak muda! Makan dulu, baru bertarung!'),
      ]);
      pulihkan(s);
      await s.wait(400);
      await s.say([narasi('HP dan Tenaga semua anggota pulih.')]);
    }
    await tarung(s, { zone: 'laut', bg: 'tarung-laut', enemies: [{ id: 'laksamana', lv: 25, pos: [300, 360] }, { id: 'utara', lv: 22 }, { id: 'utara', lv: 22 }] });
    await s.say([narasi('Laksamana Utara tumbang. Terompet mundur terdengar, dan kapal-kapal asing mulai berputar meninggalkan perairan Nusantara.')]);
    s.audio?.seq.play('sumpah');
    await s.picture('intro-sumpah', 900);
    await s.say([
      narasi('Sebuah kapal hitam merapat. Mahapatih Mahesa berdiri di haluannya, Bara Murka menyala di tangannya.'),
      mahesa('Kalian mengusir Armada Utara. Hal yang tidak sanggup dilakukan kerajaan selama sepuluh tahun.'),
      mahesa('Mereka mengkhianatiku. Mereka ingin seluruh Nusantara, bukan hanya rempahnya. Sekarang kau lihat, bocah? Negeri ini lemah karena terpecah.'),
      mahesa('Ikutlah denganku. Satukan Keris Tirta Wening dan Tombak Bara Murka di kawah suci. Dengan api kawah, tak ada armada asing yang berani mendekat lagi.'),
      sekar('Dengan membakar desa-desa kita sendiri?'),
      mahesa('Persatuan selalu menuntut pengorbanan.'),
    ]);
    const v = await s.choose('Apa jawaban Banyu kepada Mahesa?', ['"Bebaskan para pekerja rodi dulu, baru kita bicara."', '"Persatuan yang dipaksa dengan api bukan persatuan."']);
    s.flags.pilihan = v === 0 ? 'tawar' : 'tolak';
    if (v === 0) {
      await s.say([
        bm('Bebaskan Mbok Sari dan semua pekerja rodi. Hentikan pembakaran desa. Baru kami mau mendengarmu.'),
        mahesa('...Kau berani menawar dengan Mahapatih Wilwa.'),
        narasi('Untuk sesaat, ada keraguan di mata Mahesa. Lalu bara di ujung tombaknya menyala lebih terang.'),
        mahesa('Tidak. Api kawah akan bangun malam ini, dengan atau tanpa kerismu. Datanglah, kalau kau ingin menghentikanku.'),
      ]);
    } else {
      await s.say([
        bm('Persatuan yang dipaksa dengan api bukan persatuan! Itu penjara!'),
        mahesa('Kalau begitu, kau akan terbakar bersama semua yang kau lindungi.'),
        mahesa('Malam ini, api kawah bangun. Datanglah, kalau berani.'),
      ]);
    }
    await s.hidePicture(500);
    await s.say([
      kencana('Kalau kawah itu meletus, seluruh Tanah Wilwa akan hancur. Termasuk para pekerja rodi di sana!'),
      galih('Jalur Kawah Suci ada di lereng gunung, di tengah Tanah Wilwa. Kita harus bergegas.'),
    ]);
    s.flags.tahap = 'kawah';
    s.flags.armadaSelesai = true;
    s.flags.tandai = 'kawah';
    s.objective('Naik ke Kawah Suci (lewat Tanah Wilwa)');
    return s.goto('laut', 'markas');
  },

  'kawah.masuk': async (s) => {
    if (s.flags.tamat || s.flags.kawahMasuk) return;
    s.flags.kawahMasuk = true;
    await s.say([
      narasi('Kawah Suci. Tanah bergetar, udara berbau belerang. Di dinding kawah, ratusan pekerja rodi dirantai.'),
      bm('Mbok... Mbok Sari pasti ada di antara mereka!'),
      punya(s, 'lintang') ? lintang('Tenang. Kalau kita gegabah, para mandor akan melukai mereka. Kita langsung ke puncak, ke Mahesa.') : sekar('Tenang, Banyu. Kalau kita gegabah, para mandor akan melukai mereka. Kita langsung ke puncak.'),
    ]);
    if (s.flags.geniAmpun) {
      const p = getParty(s);
      p.items.ramuan = (p.items.ramuan ?? 0) + 2;
      await s.say([
        geni('Bocah Kalisari. Jangan pandangi aku begitu. Aku bukan anjing Mahesa lagi.'),
        geni('Mandor-mandor di lereng ini dulu anak buahku. Biar aku yang urus mereka dan rantai para pekerja. Kalian naik ke puncak.'),
        galih('Geni...'),
        geni('Ambil ini, Empu. Ramuan dari barak. Aku tidak membutuhkannya lagi.'),
        narasi('Dapat 2 Ramuan Tabib.'),
      ]);
    }
    s.objective('Hentikan Mahesa di puncak kawah');
  },
  'kawah.mandor': async (s) =>
    s.say([
      s.flags.geniAmpun && !s.flags.tamat
        ? { who: 'Mandor Rodi', text: 'Senapati Geni menyuruh kami minggir... Ka-kalian lewat saja. Jangan bilang Mahapatih.' }
        : { who: 'Mandor Rodi', text: 'Kembali bekerja, kalian! ...Eh? Kalian bukan pekerja. Pe-penyusup! Mahapatih ada di puncak, kalian tidak akan bisa lewat!' },
    ]),
  'kawah.pondok': async (s) => {
    if (s.flags.tamat) return s.say([narasi('Pondok para pekerja kosong. Rantai-rantai sudah dilepas.')]);
    return s.say([
      narasi('Di dalam pondok, para pekerja rodi beristirahat dengan kaki dirantai. Wajah mereka penuh debu belerang.'),
      { who: 'Pekerja Rodi', text: 'Anak muda... kalau kau mau ke puncak, hati-hati. Mahapatih tidak pernah turun dari sana sejak candi itu selesai.' },
    ]);
  },
  'kawah.puncak': async (s) => {
    const v = await s.choose('Puncak kawah. Mahesa menunggu di sana. Siap?', ['Maju!', 'Persiapan dulu']);
    if (v !== 0) return;
    s.audio?.seq.play('sumpah');
    await s.say([
      narasi('Di bibir kawah, Mahesa berdiri di depan candi merah yang baru selesai dibangun. Lahar bergolak di bawahnya.'),
      mahesa('Kau datang. Bagus. Aku ingin kau melihat sendiri lahirnya Nusantara yang baru.'),
      bm('Yang kulihat cuma orang-orang yang dirantai dan desa yang terbakar!'),
      mahesa('Sejarah tidak mengingat abu. Sejarah mengingat siapa yang berdiri di atasnya.'),
      galih('Mahesa! Aku menempa tombak itu untukmu karena kau bersumpah melindungi rakyat kecil! Ingatkah kau?!'),
      mahesa('Aku ingat, Galih. Dan aku sadar, sumpah tanpa kekuatan hanyalah kata-kata kosong.'),
    ]);
    await tarung(s, { zone: 'kawah', enemies: [{ id: 'mahesa', lv: 28, pos: [300, 360] }] });
    await s.say([
      mahesa('Hhh... kekuatan Tirta Wening... Tapi belum cukup!'),
      narasi('Mahesa menancapkan Bara Murka ke tanah. Lahar menyembur dan membungkus tubuhnya dalam api.'),
      mahesa('API KAWAH, BANGUNLAH! JADIKAN AKU BARA ITU SENDIRI!'),
    ]);
    s.cam.shake(600, 0.006);
    if (s.flags.geniDitawan) {
      await s.say([
        sekar('Ingat kata Geni! Bara Murka melemah kalau disiram air suci!'),
        resi('Air dari Pura Tirta masih ada padaku. Terimalah!'),
        narasi('Resi Wiradharma menyiramkan air suci ke arah Mahesa. Api di tubuhnya mendesis dan meredup.'),
      ]);
    }
    await tarung(s, { zone: 'kawah', enemies: [{ id: 'mahesa', lv: 30, name: 'Mahesa, Bara Murka', tint: 0xff8a60, big: 1.12, hp: s.flags.geniDitawan ? 1600 : 2200, pos: [300, 370] }] });
    s.audio?.seq.play('cahaya');
    await s.picture('intro-cahaya', 1000);
    await s.say([
      narasi('Banyu mengangkat Tirta Wening tinggi-tinggi. Cahaya biru menyapu kawah, dan lahar perlahan mendingin menjadi batu.'),
      narasi('Bara Murka terlepas dari tangan Mahesa. Untuk pertama kalinya dalam ratusan tahun, dua pusaka itu tergeletak berdampingan.'),
    ]);
    if (s.flags.pilihan === 'tawar') {
      await s.say([
        mahesa('Kau... masih mau mengulurkan tangan... pada orang yang membakar desamu?'),
        bs('Mbok bilang, api yang paling panas pun bisa padam kalau disiram dengan sabar.'),
        mahesa('...Lepaskan rantai para pekerja. Semuanya. Itu perintah terakhirku sebagai Mahapatih.'),
        mahesa('Galih. Antarkan aku ke hadapan Prabu Paksi Anom. Aku akan menanggung semua dosaku.'),
      ]);
    } else {
      await s.say([
        mahesa('Jadi... inikah akhirnya. Dikalahkan anak nelayan dan sebilah keris air.'),
        bm('Pegang tanganku! Masih ada waktu!'),
        mahesa('Simpan tanganmu untuk mereka yang masih bisa diselamatkan, bocah. Bara tidak pernah belajar meminta tolong.'),
        narasi('Mahesa melangkah mundur ke dalam asap kawah, dan tidak pernah terlihat lagi.'),
        galih('...Selamat jalan, kawan lama.'),
      ]);
    }
    await s.hidePicture(600);
    await s.say([
      s.flags.geniAmpun
        ? narasi('Di lereng, Senapati Geni sudah memutus rantai-rantai itu satu per satu. Ratusan pekerja rodi turun dari dinding kawah, saling berpelukan dan menangis.')
        : narasi('Rantai-rantai dilepas. Ratusan pekerja rodi turun dari dinding kawah, saling berpelukan dan menangis.'),
      mbok('Le...? Banyu...?'),
      bm('MBOK!'),
      mbok('Anak Mbok... Anak Mbok datang menjemput...'),
      bs('Aku sudah janji, Mbok. Ayo kita pulang.'),
    ]);
    s.flags.tamat = true;
    s.flags.tahap = 'tamat';
    s.flags.tandai = null;
    s.objective('');
    return layarAkhir(s, epilog(s));
  },
};

// Epilog: halaman-halamannya bergantung pada pilihan pemain sepanjang cerita
function epilog(s) {
  const f = s.flags;
  const h = [['Bulan berganti bulan...', '']];
  h.push([
    'Prabu Paksi Anom memerintah sendiri',
    f.pilihan === 'tawar'
      ? 'Mahesa diadili di hadapan rakyat, lalu menghabiskan sisa hidupnya membangun kembali desa-desa yang dulu ia bakar. Kerja paksa dihapuskan dan upeti diringankan.'
      : 'Kerja paksa dihapuskan dan upeti diringankan. Nama Mahesa perlahan hilang dari prasasti, seperti asap kawah yang tertiup angin.',
  ]);
  h.push(
    f.jayasenaHidup
      ? ['Saunggalih dan Wilwapura', 'Prabu Jayasena sendiri mengantar putrinya ke Trowangga. Pernikahan Dyah Kencana dan Prabu Paksi Anom menyatukan dua kerajaan sebagai saudara.']
      : ['Saunggalih dan Wilwapura', 'Dyah Kencana naik takhta Saunggalih dan menepati pesan terakhir ayahnya: tidak berlutut, tidak pula membakar. Dua kerajaan berdamai.'],
  );
  h.push(
    f.rempahDibagi
      ? ['Kepulauan Rempah', 'Bandar Rempah kembali menjadi pasar paling meriah di Nusantara. Para petani menamai pala terbaik mereka "Pala Banyu".']
      : ['Kepulauan Rempah', 'Petani Bandar Rempah bangkit dengan tangan mereka sendiri. Mereka tidak lupa siapa yang menjual rempah mereka, tapi mereka belajar memaafkan.'],
  );
  h.push(
    punya(s, 'lintang')
      ? ['Lintang', 'Lintang kembali ke Desa Lada dan membangun rumah di atas abu desanya. Pisau-pisaunya kini dipakai untuk memanen lada.']
      : ['Lintang', 'Konon, seorang perempuan bertudung berkelana sendirian dari pulau ke pulau, memburu sisa-sisa Pasukan Bayang. Tidak ada yang tahu namanya.'],
  );
  if (f.geniAmpun) h.push(['Senapati Geni', 'Geni datang ke Pulau Sela sebagai murid Empu Galih. Kali ini ia belajar menempa bajak dan cangkul, bukan pedang.']);
  else if (f.geniDitawan) h.push(['Senapati Geni', 'Geni menjalani hukumannya di Saunggalih. Pengakuannya membuka semua kejahatan Mahesa di hadapan rakyat.']);
  if (f.ugiSekutu) h.push(['Tanah Ugi', 'Daeng Lamba dan galangan Ugi membangun armada penjaga laut Nusantara, terbuka untuk kapal dari pulau mana pun.']);
  h.push(
    ['Pulau Sela', 'Benteng tua di ujung karang menjadi tempat para utusan dari seluruh pulau bertemu. Di depan prasasti leluhur, mereka bersumpah:'],
    ['"Bhinneka Tunggal Ika"', 'Berbeda-beda, tetapi tetap satu. Tirta Wening dan Bara Murka disimpan berdampingan di benteng itu, sebagai pengingat.'],
    ['Desa Kalisari', 'Dan di sebuah desa nelayan yang mulai ramai lagi, seorang pemuda kembali melaut setiap pagi, dengan perahu peninggalan bapaknya.'],
  );
  if (f.dunia?.v) h.push(['Catatan Sang Dalang', epilogDalang(f.dunia)]);
  h.push(
    ['SUMPAH BARA', 'TAMAT\n\nSetiap pilihanmu membentuk akhir ini.\nTerima kasih sudah bermain!'],
  );
  return h;
}

