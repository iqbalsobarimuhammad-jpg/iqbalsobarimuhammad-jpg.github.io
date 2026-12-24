// Kota & desa singgah di peta dunia: kabar warga (berubah sesuai bab), kejadian opsional,
// dan penjaga gua. Banyak kabar menunjuk ke tempat rahasia di pulau lain, supaya pemain mau menjelajah.
// s = WorldScene (punya say, choose, battle, join, shop, forge, picture, objective, flags, party ...)
import { getParty } from '../battle/data.js';

const narasi = (text) => ({ text });
const warga = (who) => (text) => ({ who, text });
const lamba = (text) => ({ who: 'Daeng Lamba', face: 'daeng-lamba', text });
const lintang = (text) => ({ who: 'Lintang', face: 'lintang', text });
const kencana = (text) => ({ who: 'Dyah Kencana', face: 'dyah-kencana', text });
const bs = (text) => ({ who: 'Banyu', face: 'banyu-senang', text });
const galih = (text) => ({ who: 'Empu Galih', face: 'empu-galih', text });

const bab = (f) => f.bab ?? 1;
const punya = (s, id) => getParty(s).members.some((m) => m.id === id);

// Kabar: [bab minimal, baris-baris]; yang dipakai = entri dengan bab minimal tertinggi yang sudah tercapai
const KABAR = {
  pandan: [
    [1, [warga('Petani tua')('Tikus-tikus makin berani masuk lumbung. Katanya karena hutan di lereng gunung makin panas.'), warga('Petani tua')('Ke barat sana ada Kota Saunggalih. Orang-orangnya bangga, tapi ramah pada tamu.')]],
    [2, [warga('Petani tua')('Kalisari dibakar? Ya Gusti... Pasukan Bayang juga menarik upeti dua kali lipat dari kami.'), warga('Pemuda desa')('Kudengar ada benteng tua di pulau kecil utara Kalisari. Konon berhantu.')]],
    [4, [warga('Petani tua')('Rombongan pengantin Saunggalih lewat sini menuju Padang Ratri. Banyak sekali prajurit Bayang mengiringinya... rasanya bukan pengawalan.')]],
  ],
  saunggalih: [
    [1, [warga('Penjaga gerbang')('Ini Kota Saunggalih. Kerajaan kami setara dengan Wilwapura, jangan lupa itu.'), warga('Pedagang kain')('Putri Dyah Kencana kami cantik dan pandai memanah. Kabarnya beliau akan dilamar raja muda Wilwapura.')]],
    [3, [warga('Pedagang kain')('Mahapatih Mahesa meminta Putri Kencana diantar ke Trowangga. Prabu Jayasena setuju, demi damai dua kerajaan.'), warga('Penjaga gerbang')('Kalau ada yang berani menghina Saunggalih, kujang kami yang menjawab.')]],
    [5, (f) => f.jayasenaHidup
      ? [warga('Penjaga gerbang')('Prabu Jayasena pulang dengan luka di bahu, tapi hidup! Kata beliau, pemuda Kalisari menangkis panah itu dengan kerisnya.'), warga('Pedagang kain')('Panji Saunggalih kini berkibar bersama panji Pulau Sela.')]
      : [warga('Penjaga gerbang')('Panji Saunggalih kini berkibar bersama panji Pulau Sela. Kami tidak lupa Padang Ratri.'), warga('Pedagang kain')('Putri Kencana bersumpah di depan jenazah ayahandanya. Saunggalih tidak akan berlutut.')]],
  ],
  giri: [
    [1, [warga('Nelayan')('Bandar Giri dulu ramai. Sekarang kapal-kapal dagang takut lewat karena bajak laut.')]],
    [2, [warga('Nelayan')('Bajak laut bersarang di gua Pulau Karang, di tengah laut antara Tanah Wilwa dan Tanjung Raya. Rajanya ketam raksasa, katanya!'), warga('Saudagar')('Kalau punya kapal, jangan lewat laut dalam yang gelap tanpa persiapan. Monsternya ganas.')]],
    [4, (f) => [f.rempahDijual ? warga('Saudagar')('Kudengar rempah sitaan Bandar Rempah dijual ke saudagar Swarna. Petaninya tetap miskin. Kasihan.') : warga('Saudagar')('Kudengar petani Bandar Rempah mendapatkan kembali rempahnya! Ada anak muda dari Kalisari yang membuka gudang Syahbandar.')]],
    [5, [warga('Saudagar')('Kapal-kapal besar Armada Utara terlihat di laut utara, di antara Tanjung Raya dan Pulau Sela.')]],
  ],
  blambang: [
    [1, [warga('Pembuat garam')('Di seberang selat timur itu Nusa Pura. Orang-orangnya taat sembahyang dan tidak mau tunduk pada siapa pun.'), warga('Bocah')('Gunung di Nusa Pura kadang mengeluarkan asap. Aku tidak takut!')]],
    [4, [warga('Pembuat garam')('Lebih jauh ke timur ada Nusa Lontar. Pulau kering, tapi orangnya kuat dan jujur.')]],
  ],
  ugi: [
    [1, [warga('Pembuat kapal')('Pinisi dari Tanah Ugi berlayar sampai ujung dunia. Tidak ada pelaut sehebat kami!')]],
    [3, (f) => [warga('Pembuat kapal')(f.ugiSekutu ? 'Pinisi-pinisi kami sudah siap. Begitu Daeng Lamba memanggil, kami berlayar!' : 'Daeng Lamba? Dia anak kampung ini! Kapalnya Si Camar dibuat di galangan bapaknya.'), warga('Saudagar Ugi')('Armada Bayang menyita separuh kapal kami untuk perang. Kami muak.')]],
  ],
  swarna: [
    [1, [warga('Saudagar emas')('Pulau Swarna, pulau emas! Dulu kerajaan laut besar memerintah dari sini.'), warga('Penjaga candi tua')('Di ujung utara pulau ada Candi Emas yang dijaga makhluk bersisik emas. Siapa pun yang masuk tidak kembali.')]],
    [3, [warga('Saudagar emas')('Desa Lada di tengah pulau penghasil lada terbaik. Tapi sejak desa tetangganya dibakar bertahun lalu, orang-orangnya pendiam.')]],
  ],
  lada: [
    [1, [warga('Petani lada')('Lada kami dikirim ke seluruh Nusantara. Tapi upetinya mencekik.')]],
    [3, [warga('Nenek tua')('Bertahun lalu desa sebelah dibakar habis. Ada bocah perempuan yang selamat, lalu dibawa prajurit. Kami tidak pernah melihatnya lagi.')]],
    [4, (f) => [f.lintangDiusir && !f.lintangPulang ? warga('Nenek tua')('Akhir-akhir ini ada perempuan bertudung yang duduk berjam-jam di reruntuhan desa sebelah. Matanya dingin, tapi sedih.') : warga('Nenek tua')('Bertahun lalu desa sebelah dibakar habis. Kami masih berdoa untuk bocah perempuan yang dibawa prajurit itu.')]],
  ],
  sungai: [
    [1, [warga('Pandai besi Raya')('Besi dari hulu sungai Tanjung Raya paling keras di Nusantara. Mau kutempakan senjatamu?'), warga('Pemburu')('Jangan masuk Hutan Tua di barat laut. Raja Kalong bersarang di sana.')]],
  ],
  lontar: [
    [1, [warga('Penyadap lontar')('Selamat datang di Nusa Lontar, ujung timur Nusantara. Air di sini mahal, tapi senyum gratis.')]],
    [4, [warga('Penyadap lontar')('Orang bilang pemuda dari Kalisari sedang mengumpulkan semua pulau. Kalau benar, kami mau dengar sumpahnya.')]],
  ],
  trowangga: [
    [1, [warga('Abdi istana')('Trowangga kembali tenang. Prabu Paksi Anom mulai memerintah sendiri.')]],
  ],
};

export function kabar(id, f) {
  const list = KABAR[id] ?? [[1, [narasi('Warga sibuk dengan urusannya masing-masing.')]]];
  let best = list[0][1];
  for (const [b, lines] of list) if (bab(f) >= b) best = lines;
  return typeof best === 'function' ? best(f) : best;
}

// Kejadian per tempat
export const KOTA = {
  pandan: {
    acara: (f) =>
      !f.pandanTikus && bab(f) <= 3
        ? {
            label: 'Bantu usir tikus lumbung',
            run: async (s) => {
              await s.say([warga('Petani tua')('Kalian mau membantu? Tikus-tikus itu sebesar kucing! Lumbungnya di belakang balai desa.')]);
              const lv = Math.max(2, Math.round(getParty(s).members.reduce((a, m) => a + m.lv, 0) / getParty(s).members.length));
              const r = await s.battle({ zone: 'sawah', bg: 'tarung-sawah', enemies: [{ id: 'tikus', lv }, { id: 'tikus', lv: lv + 1, big: 1.3, name: 'Tikus Biang' }, { id: 'tikus', lv }], random: true });
              if (r !== 'menang') return;
              s.flags.pandanTikus = true;
              s.party.kepeng += 80;
              s.party.items.madu = (s.party.items.madu ?? 0) + 2;
              await s.say([warga('Petani tua')('Lumbung kami selamat! Terimalah ini: 80 kepeng dan 2 Madu Hutan.')]);
            },
          }
        : null,
  },

  saunggalih: {
    acara: (f) => {
      if (!f.padangSelesai || f.saunggalihSowan) return null;
      return {
        label: 'Menghadap ke keraton',
        run: async (s) => {
          s.flags.saunggalihSowan = true;
          if (s.flags.jayasenaHidup) {
            await s.say([
              warga('Prabu Jayasena')('Pemuda dari Kalisari. Berkat kalian, aku masih bernapas dan putriku selamat.'),
              warga('Prabu Jayasena')('Saunggalih tidak lupa budi. Bawalah perbekalan ini, dan ketahuilah: pasukan kujang kami siap bila kalian memanggil.'),
              ...(punya(s, 'kencana') ? [kencana('Ayahanda, aku akan pulang setelah semua ini selesai. Aku janji.')] : []),
            ]);
            s.party.kepeng += 500;
            s.party.items.ramuan = (s.party.items.ramuan ?? 0) + 2;
            await s.say([narasi('Dapat 500 kepeng dan 2 Ramuan Tabib.')]);
          } else {
            await s.say([
              narasi('Keraton Saunggalih berselimut kain putih tanda berkabung. Para punggawa menunduk dalam diam.'),
              warga('Patih Saunggalih')('Prabu kami gugur di Padang Ratri. Tapi kami tahu siapa yang menusuk dari belakang, dan siapa yang datang menolong.'),
              ...(punya(s, 'kencana') ? [kencana('...Aku akan menjadi kujang yang ayahanda tinggalkan.')] : []),
            ]);
            s.party.items.ramuan = (s.party.items.ramuan ?? 0) + 1;
            await s.say([narasi('Dapat 1 Ramuan Tabib.')]);
          }
        },
      };
    },
  },

  ugi: {
    acara: (f, s) => {
      if (f.ugiSekutu || !punya(s, 'lamba')) return null;
      return {
        label: 'Ikut Daeng Lamba ke galangan',
        run: async (s) => {
          s.flags.ugiSekutu = true;
          await s.say([
            lamba('Ini galangan bapakku! Hei, Pak Tua! Anakmu pulang membawa kawan-kawan!'),
            warga('Bapak Lamba')('Lamba! Masih hidup kau, anak bandel! Kudengar kau melawan Pasukan Bayang.'),
            lamba('Bukan cuma melawan, Pak. Kami akan menghentikan Mahesa. Tapi lautnya terlalu luas untuk satu kapal.'),
            warga('Bapak Lamba')('...Pelaut Ugi tidak suka diperintah. Tapi kami lebih tidak suka upeti. Kalau tiba saatnya, kirim kabar. Pinisi-pinisi kami akan datang.'),
          ]);
          await s.say([narasi('Tanah Ugi berjanji membantu. (Pilihan ini akan berpengaruh di pertempuran laut kelak.)')]);
        },
      };
    },
  },

  sungai: {
    acara: () => ({
      label: 'Pandai besi Raya (tempa senjata)',
      run: async (s) => {
        await s.say([warga('Pandai besi Raya')('Besi hulu sungai, tangan Tanjung Raya. Tunjukkan senjatamu.')]);
        await s.forge();
      },
    }),
  },

  lada: {
    acara: (f, s) => {
      if (!f.lintangDiusir || f.lintangPulang || punya(s, 'lintang') || bab(f) < 4) return null;
      return {
        label: 'Perempuan bertudung di pinggir desa',
        run: async (s) => {
          await s.say([
            narasi('Di bawah pohon lada tua, seorang perempuan bertudung menatap sisa-sisa rumah yang hangus.'),
            lintang('...Kau lagi. Mau mengusirku dari desaku sendiri juga?'),
            bs('Lintang! Jadi... ini desamu?'),
            lintang('Desa yang dibakar atas perintah Mahesa. Aku kembali untuk mengingat siapa aku sebelum jadi anjingnya.'),
          ]);
          const v = await s.choose('Apa yang Banyu katakan?', ['"Maaf. Waktu itu aku salah. Ikutlah bersama kami."', '"Semoga kau menemukan jalanmu sendiri."']);
          if (v !== 0) {
            await s.say([lintang('...Hmph. Pergilah.')]);
            return;
          }
          s.flags.lintangPulang = true;
          await s.say([
            lintang('Kau minta maaf? Pada mata-mata yang hampir menangkapmu?'),
            lintang('...Baiklah. Pisauku milikmu, Banyu. Bukan karena kau baik. Karena Mahesa harus membayar.'),
          ]);
          await s.join('lintang', 18);
        },
      };
    },
  },

  // Gua Bajak Laut: penjaga dan penutup
  'gua.bajak': {
    bos: async (s) => {
      await s.say([
        narasi('Di dasar gua, tumpukan harta rampasan berkilau. Lalu tumpukan itu bergerak.'),
        warga('Bajak laut')('Raja Ketam bangun! Lari!'),
        ...(punya(s, 'lamba') ? [lamba('Ketam sebesar perahu! Wah, cukup untuk pesta sekampung!')] : []),
      ]);
    },
    selesai: async (s) => {
      await s.say([narasi('Para bajak laut kabur. Barang dagangan rampasan dikembalikan ke saudagar Bandar Giri.')]);
    },
  },
};

