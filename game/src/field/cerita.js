// Naskah percakapan & kejadian di peta jelajah Bab 1.
// Tiap fungsi menerima s = FieldScene (punya s.say, s.flags, s.join, dst).
const B = 'Banyu';
const bs = (text) => ({ who: B, face: 'banyu-senang', text });
const bm = (text) => ({ who: B, face: 'banyu-marah', text });
const mbok = (text) => ({ who: 'Mbok Sari', face: 'mboksari', text });
const sekar = (text) => ({ who: 'Sekar', face: 'sekar', text });
const darmo = (text) => ({ who: 'Kakek Darmo', face: 'warga', text });
const galih = (text) => ({ who: 'Empu Galih', face: 'empu-galih', text });
const narasi = (text) => ({ text });

// Bergiliran: kalimat berbeda tiap kali diajak bicara
function giliran(s, key, pilihan) {
  const n = s.flags[`n_${key}`] ?? 0;
  s.flags[`n_${key}`] = n + 1;
  return pilihan[Math.min(n, pilihan.length - 1)];
}

export const CERITA = {
  // ---------------- DESA KALISARI (pagi) ----------------
  'kalisari.mboksari': async (s) => {
    if (s.flags.tahap === 'serangan') {
      return s.say([mbok('Le, jangan dekat-dekat dermaga! Mbok mohon...'), bm('Maaf, Mbok. Aku nggak bisa diam saja.')]);
    }
    return s.say(
      giliran(s, 'mbok', [
        [mbok('Kakapnya sudah Mbok bungkus daun pisang. Antarkan ke Empu Galih, ya, Le.'), mbok('Bengkelnya di bukit sebelah barat. Keluar lewat gerbang desa di selatan, lalu ikuti jalan setapak.'), bs('Beres, Mbok!')],
        [mbok('Bilang terima kasih ke Empu Galih, ya. Jangan cuma diletakkan terus kabur.'), bs('Iya, iya...')],
      ]),
    );
  },
  'kalisari.sekar': async (s) => {
    if (s.flags.tahap === 'serangan') {
      return s.say([sekar('Kalau kamu tetap mau ke dermaga, aku ikut. Busurku sudah siap.'), bm('Sekar...'), sekar('Jangan salah paham. Aku cuma nggak mau mengobati kamu sendirian nanti.')]);
    }
    return s.say(
      giliran(s, 'sekar', [
        [sekar('Ke bengkel Empu Galih? Hati-hati. Katanya dia pernah melempar palu ke pencuri ayam.'), bs('Ah, itu kan cuma cerita.'), sekar('Pencurinya masih pincang sampai sekarang.'), bs('...')],
        [sekar('Cepat sana. Nanti sore kita lihat armada lewat dari dermaga, kan?'), bs('Pasti!')],
      ]),
    );
  },
  'kalisari.darmo': async (s) => {
    if (s.flags.tahap === 'serangan') {
      return s.say([darmo('Mereka mengambil semua ikan di gudang... Bagaimana kami makan bulan ini?')]);
    }
    return s.say(
      giliran(s, 'darmo', [
        [darmo('Ombak pagi ini tenang sekali, Banyu. Terlalu tenang...'), darmo('Waktu Kakek muda, laut setenang ini selalu datang sebelum badai besar.'), bs('Kakek ini, pagi-pagi sudah bikin merinding.')],
        [darmo('Hati-hati di jalan, Nak. Akhir-akhir ini banyak prajurit asing lewat jalan selatan.')],
      ]),
    );
  },
  'kalisari.bagus': async (s) =>
    s.say(
      giliran(s, 'bagus', [
        [{ who: 'Kang Bagus', text: 'Kakap tangkapanmu tadi besar sekali, Banyu! Bapakmu pasti bangga kalau melihatnya.' }, bs('...Iya, Kang. Terima kasih.')],
        [{ who: 'Kang Bagus', text: 'Pagi ini ikannya malas makan umpan. Seperti ada yang membuat mereka takut.' }],
      ]),
    ),
  'kalisari.ningsih': async (s) =>
    s.say(
      giliran(s, 'ningsih', [
        [{ who: 'Ningsih', text: 'Kak Banyu! Nanti ajari aku menyelam, ya! Aku mau cari kerang yang bisa bercahaya!' }, bs('Kerang... bercahaya?'), bs('(Jangan-jangan dia melihat waktu aku menemukan keris itu...)')],
        [{ who: 'Ningsih', text: 'Kejar aku kalau bisa, Kak! Hihi!' }],
      ]),
    ),

  // Benda yang bisa diperiksa
  'kalisari.sumur': async (s) =>
    s.say([narasi(s.flags.tahap === 'serangan' ? 'Warga bergantian menimba air untuk memadamkan api.' : 'Sumur desa. Kata Mbok, airnya tidak pernah kering, bahkan di musim kemarau.')]),
  'kalisari.perahu': async (s) => s.say([narasi('Perahu Bapak. Sejak Bapak hilang di laut, perahu ini tidak pernah dipakai lagi.'), bs('(Suatu hari aku akan berlayar dengan perahu ini, Pak. Aku janji.)')]),
  'kalisari.ujung': async (s) => s.say([narasi('Laut utara terbentang luas. Di dasar sana, kemarin pagi, Banyu menemukan sebilah keris patah yang bercahaya biru.')]),
  'kalisari.rumahBanyu': async (s) => {
    if (s.flags.tahap === 'serangan') await s.say([narasi('Mbok Sari buru-buru membalut luka-luka kecil Banyu dengan kain batik.'), mbok('Pelan-pelan, Le. Jangan sampai Mbok kehilangan kamu juga.')]);
    else await s.say([narasi('Rumah Banyu dan Mbok Sari. Kain-kain batik buatan Mbok dijemur di dalam.'), bs('(Istirahat sebentar, ah.)')]);
    await s.rest();
  },
  'kalisari.rumahLurah': async (s) => s.say([narasi('Rumah Pak Lurah. Pintunya terkunci. Katanya beliau sedang ke ibu kota.')]),
  'kalisari.rumahDarmo': async (s) => s.say([narasi('Rumah Kakek Darmo. Ada bau ikan asin yang menggoda.')]),
  'kalisari.rumahSekar': async (s) => s.say([narasi('Rumah keluarga Sekar. Bau ramuan obat tercium dari jendela.')]),
  'kalisari.jaring': async (s) => s.say([narasi('Jaring ikan dijemur di bawah matahari pagi.')]),

  // Masuk desa saat diserang (sekali saja)
  'kalisari.masuk': async (s) => {
    if (s.flags.tahap !== 'serangan' || s.flags.lihatSerangan) return;
    s.flags.lihatSerangan = true;
    s.sfx((a, t) => a.kentongan(t + 0.05, 5, 1));
    s.cam.shake(500, 0.003);
    await s.wait(900);
    await s.say([
      darmo('Banyu! Syukurlah kamu selamat! Pasukan Bayang datang dari laut menagih upeti!'),
      mbok('Le! Kamu dari mana saja... Mereka membakar lumbung Pak Lurah!'),
      sekar('Kapal mereka berlabuh di dermaga. Mereka bilang, Mahapatih Mahesa sendiri yang akan datang.'),
      bs('Mahapatih Mahesa...? Pasti ada salah paham! Beliau itu pahlawan rakyat kecil!'),
      galih('...Pahlawan, katamu.'),
      bm('Aku akan bicara dengan mereka. Mereka nggak bisa seenaknya membakar desa kita!'),
      sekar('Banyu! Jangan nekat!'),
      galih('Anak keras kepala... Baiklah. Kalau kau memaksa, aku ada di belakangmu.'),
    ]);
    s.objective('Pergi ke dermaga');
  },

  // Sampai di dermaga saat diserang: akhir bagian ini
  'kalisari.dermaga': async (s) => {
    await s.say([
      narasi('Di ujung dermaga, sebuah kapal hitam berbendera api berlabuh. Prajurit berpakaian gelap turun satu per satu.'),
      bm('Hei! Hentikan! Kalian nggak berhak membakar rumah kami!'),
      { who: 'Prajurit Bayang', text: 'Bocah? Minggir, atau kau ikut terbakar bersama gubukmu.' },
      galih('Bersiaplah, Banyu. Orang-orang seperti mereka tidak mendengar kata-kata.'),
    ]);
    await s.endChapter('Pertarungan pertama melawan Pasukan Bayang menanti di bagian berikutnya.');
  },

  // Bangun setelah kalah dalam pertarungan
  'umum.bangun': async (s) => {
    s.flags.restAt = s.mapId;
    await s.say([narasi('Banyu membuka mata. Entah berapa lama ia pingsan...'), narasi('Tubuhnya masih pegal, tapi tenaganya sudah kembali.'), bs('(Aku harus lebih hati-hati di luar sana.)')]);
  },

  // ---------------- BENGKEL EMPU GALIH ----------------
  'bengkel.galih': async (s) => {
    if (s.flags.tahap !== 'ikan') return;
    await s.say([
      galih('Siapa itu? ...Oh, anak Sari. Ada perlu apa ke gunung tua ini?'),
      bs('Ini, Empu. Kakap dari Mbok, buat bayar pisau yang Empu perbaiki.'),
      galih('Hm. Ibumu terlalu baik. Pisau itu cuma perlu diasah sebentar.'),
      bs('Anu, Empu... aku juga mau tanya. Kemarin aku menemukan ini di dasar laut.'),
      narasi('Banyu membuka bungkusan kain. Sebilah keris patah berkilau biru samar, seperti air yang terkena cahaya bulan.'),
      galih('...!'),
      galih('Tidak mungkin... Di dasar laut, katamu? Di laut Kalisari?'),
      bs('Empu tahu ini apa?'),
      galih('Bungkus lagi. Cepat. Jangan pernah tunjukkan benda itu pada siapa pun. Terutama pada prajurit kerajaan.'),
      bs('Ke-kenapa?'),
      galih('Karena ada orang yang rela membakar satu pulau untuk mendapatkannya.'),
    ]);
    s.sfx((a, t) => a.kentongan(t + 0.05, 5, 1));
    s.cam.shake(400, 0.002);
    await s.wait(700);
    await s.say([
      narasi('Dari kejauhan, terdengar kentongan dipukul bertalu-talu.'),
      galih('Asap... dari arah pantai. Itu desamu!'),
      bm('Mbok! Sekar!'),
      galih('Tunggu, bocah! ...Ah, keras kepala. Aku ikut denganmu.'),
    ]);
    s.flags.tahap = 'serangan';
    await s.join('Empu Galih', 'empu-galih');
    s.hideNpc('galih');
    s.objective('Kembali ke Desa Kalisari');
  },
  'bengkel.tungku': async (s) => s.say([narasi('Bara di tungku menyala merah. Panasnya terasa sampai ke wajah.')]),
  'bengkel.landasan': async (s) => s.say([narasi('Paron besi tua di atas tunggul kayu. Penuh bekas pukulan palu.')]),
  'bengkel.gubuk': async (s) => {
    await s.say([narasi('Rumah Empu Galih. Sederhana, tapi semuanya tertata rapi. Ada kendi berisi air sejuk dari mata air gunung.')]);
    await s.rest();
  },
};
