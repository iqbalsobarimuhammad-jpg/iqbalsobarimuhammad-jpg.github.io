// Menyambungkan permainan, gambar, dan layar.
import { Warung, buatHari, MENU, TOKO, PECAHAN, MATANG, MUAT, MI_MATANG, SATE_SISI, MEJA_ALAT, BONUS_UNTUNG, rp, harga, kenalan, caraTotal, caraKali, caraKembalian } from './warung.js';
import { baca, tulis, beli, keKode, dariKode } from './simpan.js';
import { RUMAH, barang, terbuka, lanjutan, sekarang, tingkatkan } from './omah.js';
import { DATA } from './orang.js';
import { bunyi, bangunkan, aturBisu } from './suara.js';
import { musik } from './musik.js';
import { Pandang } from './pandang.js';
import { Omah } from './omah3d.js';
import { PanelBareng } from './panel-bareng.js';
import { kabarMasak, kabarKasir, pasangAlat } from './bareng.js';

const $ = (id) => document.getElementById(id), data = baca(), simpan = () => tulis(data), besar = (t) => t[0].toUpperCase() + t.slice(1);
const G = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const SUARA = 'M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z', LAGU = 'M9 17.500V5.500l10-2v12M9 17.500a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0M19 15.500a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0', CORET = 'M3.500 3.500l17 17';
await Promise.race([document.fonts.load('800 40px "Baloo 2"'), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});
const v = new Pandang($('kanvas')), GAMBAR = Object.fromEntries(Object.keys(MENU).map((id) => [id, v.foto(id)])); let omah = null;
let w = null, layar = 'rumah', menuang = false, diam = 0, siap = false, ketik = '', meja = 0, siapTadi = 0, urut = 0, sedangGerak = true;
let hb = null; // hari main bareng: { nomor, peran, rekan (null kalau sudah terputus), setor: yang sudah ditabung, lawan: kabar terakhir dari teman }
const gambar = (id) => (GAMBAR[id] ||= v.foto(id)), img = (id) => `<img src="${gambar(id)}" alt="">`, uang = (n, x = '') => `<button class="uang" data-u="${n}" aria-label="${rp(n)}" ${x}>${rp(n).slice(2)}</button>`, kertasUang = (n) => `<span class="uang" data-u="${n}">${rp(n).slice(2)}</span>`;
const nanti = (d, f) => { const n = urut; setTimeout(() => { if (n === urut) f(); }, d); }; // batal kalau anak sudah keluar dari warung

// ---- tombol tak terlihat di atas benda 3D ----
const NAMA = { gelas: 'Ambil gelas', teko: 'Tahan untuk menuang teh', es: 'Masukkan es batu', pisang: 'Goreng pisang', wajan: 'Angkat pisang goreng', bakul: 'Ambil nasi', telur: 'Taruh telur', tempe: 'Taruh tempe', kertas: 'Bungkus nasi', mi: 'Rebus mi', panci: 'Angkat mi', telurMi: 'Taruh telur di mi', sate: 'Bakar sate', bakar: 'Balik atau angkat sate', mangkuk: 'Ambil mangkuk es serut', buah: 'Taruh buah', sirup: 'Tuang sirup' };
const MILIK = { mi: 'mi', panci: 'mi', telurMi: 'mi', sate: 'sate', bakar: 'sate', mangkuk: 'campur', buah: 'campur', sirup: 'campur' };
const tombol = (wadah, set) => { const b = document.createElement('button'); Object.assign(b.dataset, set); $(wadah).append(b); return b; };
const titik = {}; for (const id in NAMA) { const b = tombol('sentuh', { t: id }); b.ariaLabel = NAMA[id]; titik[id] = b; }
const laci = Array.from({ length: 8 }, (_, i) => { const b = tombol('sentuh', { n: i }); b.hidden = true; return b; });
const tunjuk = Object.assign(document.createElement('div'), { id: 'tunjuk', hidden: true }); $('sentuh').append(tunjuk);
const letak = (e, p, min = 48) => { const l = Math.max(min, p.l); Object.assign(e.style, { left: p.x + 'px', top: p.y + 'px', width: l + 'px', height: l + 'px' }); };
function letakkan() { for (const id in titik) letak(titik[id], v.tempat(id)); laci.forEach((b, i) => letak(b, v.tempatSaji(i), 40)); }

const AKSI = {
  gelas: () => w.ambilGelas() && 'gelas', es: () => w.beriEs() && 'es', pisang: () => w.goreng() && 'goreng', bakul: () => w.ambilNasi() && 'nasi', telur: () => w.beriLauk('telur') && 'nasi', tempe: () => w.beriLauk('tempe') && 'nasi', kertas: () => w.bungkus() && 'bungkus',
  wajan: () => { const a = w.angkat(); return a && (a === 'buang' ? 'nasi' : 'jadi'); }, mi: () => w.rebus() && 'cair', panci: () => w.angkatMi() && 'nasi', telurMi: () => w.beriTelur() && 'jadi', sate: () => w.bakar() && 'goreng', bakar: () => { const a = w.urusSate(); return a && { buang: 'nasi', balik: 'balik', angkat: 'jadi' }[a]; }, mangkuk: () => w.ambilMangkuk() && 'es', buah: () => w.beriBuah() && 'nasi', sirup: () => w.beriSirup() && 'cair',
};
// Kenapa gerakannya belum bisa, dengan langkah yang harus dilakukan.
const PENUH = 'Nampannya penuh. Ketuk makanan untuk mengembalikan', LAUK = () => (w.nasi ? 'Lauknya sudah ada. Ketuk nasinya untuk dibungkus' : 'Ambil nasi dulu');
const SEBAB = {
  es: () => (w.gelas ? 'Tehnya kurang penuh. Tahan teko dulu' : 'Ambil gelas dulu'), gelas: () => (w.gelas ? 'Selesaikan gelas yang ini dulu' : PENUH), wajan: () => (w.siap(0) ? PENUH : w.wajan.some(Boolean) ? 'Belum matang. Tunggu sebentar' : 'Masukkan pisang dulu'), pisang: () => 'Wajannya penuh', bakul: () => (w.nasi ? 'Selesaikan nasi yang ini dulu' : PENUH), telur: LAUK, tempe: LAUK, kertas: () => 'Taruh lauknya dulu',
  mi: () => 'Pancinya masih terisi', panci: () => (!w.panci ? 'Masukkan mi dulu' : w.panci.t < MI_MATANG ? 'Belum matang. Tunggu sebentar' : w.mangkukMi ? 'Taruh telur di mangkuk yang ini dulu' : PENUH), telurMi: () => 'Angkat minya dari panci dulu', sate: () => 'Panggangannya penuh', bakar: () => (w.bakaran.some((s) => s?.sisi && s.t >= SATE_SISI) ? PENUH : w.bakaran.some(Boolean) ? 'Belum matang. Tunggu sebentar' : 'Taruh sate dulu'),
  mangkuk: () => (w.campur ? 'Selesaikan mangkuk yang ini dulu' : PENUH), buah: () => (w.campur ? 'Buahnya sudah ada. Tuang sirup' : 'Ambil mangkuk es dulu'), sirup: () => (w.campur ? 'Taruh buahnya dulu' : 'Ambil mangkuk es dulu'),
};
function sentuhBenda(id) {
  if (layar !== 'masak' || !siap) return; diam = 0; bangunkan(); if (id === 'teko') { if (w.gelas && w.gelas.isi < 1) menuang = true; else { bunyi('ketuk'); v.goyang('gelas'); beriTahu(w.gelas ? 'Gelasnya sudah penuh. Masukkan es batu' : 'Ambil gelas dulu'); } return; }
  const n = AKSI[id](); if (n) { bunyi(n); pesanSementara = 0; return segarkanMasak(); } bunyi('ketuk'); v.goyang(id); beriTahu(SEBAB[id]());
}
const pencet = (e) => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); if (b.dataset.t) sentuhBenda(b.dataset.t); else kembalikan(+b.dataset.n); };
$('sentuh').addEventListener('pointerdown', pencet); $('sentuh').addEventListener('keydown', (e) => { if (!e.repeat && (e.key === 'Enter' || e.key === ' ')) pencet(e); });
for (const n of ['pointerup', 'pointercancel', 'blur', 'keyup']) addEventListener(n, () => { menuang = false; });
addEventListener('contextmenu', (e) => { if (e.target.id !== 'kode') e.preventDefault(); });
function kembalikan(i) { const b = w?.nampan[i]; if (layar === 'masak' && siap && b && w.buang(b.u)) { diam = 0; bunyi('ketuk'); segarkanMasak(); } }

// ---- dua meja ----
const menuDua = () => ['mi', 'sate', 'campur'].filter((id) => w.punya.includes(id));
function keMejaAlat(n) { meja = n; menuang = false; v.keMejaAlat(n); const l = n ? ['teh', 'pisang', ...(w.hari > 1 ? ['telur'] : [])] : menuDua(); $('bMeja').ariaLabel = n ? 'Ke meja depan' : 'Ke meja kedua'; $('isiMeja').innerHTML = l.map(img).join(''); }
$('bMeja').onclick = () => { if (layar !== 'masak' || !siap) return; bangunkan(); bunyi('pindah'); diam = 0; pesanSementara = 0; keMejaAlat(1 - meja); segarkanMasak(); };

// ---- petunjuk ----
let pesanSementara = 0;
function beriTahu(t) { $('petunjuk').textContent = t; $('petunjuk').hidden = false; pesanSementara = 2.2; }
function segarkanPetunjuk() {
  if (layar !== 'masak' || !siap) { tunjuk.hidden = true; return; }
  const bantu = w.pembeli.baru || diam > 8, s = bantu ? w.saran() : null, tujuan = s?.ke, sebelah = tujuan in MEJA_ALAT && MEJA_ALAT[tujuan] !== meja; // baru: makanan yang belum pernah dibuat, ditunjukkan langkah demi langkah
  if (pesanSementara <= 0) { const t = sebelah ? 'Pindah ke meja sebelah' : s?.teks; $('petunjuk').hidden = !s; if (s && $('petunjuk').textContent !== t) $('petunjuk').textContent = t; }
  $('sajikan').style.animation = tujuan === 'sajikan' ? 'goyang .5s 3' : ''; $('bMeja').classList.toggle('ajak', sebelah); const n = w.siap(1 - meja); $('tandaMeja').hidden = !n; $('tandaMeja').textContent = n;
  const e = sebelah ? null : titik[tujuan] || (tujuan?.[0] === 'n' ? laci[w.nampan.findIndex((b) => b.u === +tujuan.slice(1))] : null); tunjuk.hidden = !e; if (e) for (const k of ['left', 'top', 'width', 'height']) tunjuk.style[k] = e.style[k];
}
function segarkanMasak() {
  for (const id in titik) titik[id].hidden = MEJA_ALAT[id] !== meja || (id === 'kertas' && !w.nasi) || (MILIK[id] && !w.punya.includes(MILIK[id])); $('bMeja').hidden = !menuDua().length;
  laci.forEach((b, i) => { b.hidden = !w.nampan[i]; if (w.nampan[i]) b.ariaLabel = `Kembalikan ${MENU[w.nampan[i].id].nama}`; }); segarkanPetunjuk();
}

// ---- alur ----
function tampil(n) {
  layar = n; document.body.dataset.layar = n; const dalam = n !== 'rumah' && n !== 'omah';
  $('rumah').hidden = n !== 'rumah'; $('bawah').hidden = n !== 'masak' || !siap; $('balon').hidden = n !== 'masak' || !siap; $('kasir').hidden = n !== 'kasir'; $('sentuh').hidden = n !== 'masak'; $('omah').hidden = $('slot').hidden = n !== 'omah'; $('bPulang').hidden = n === 'rumah'; $('hari').hidden = !dalam; $('bMusik').hidden = $('bSimpan').hidden = n !== 'rumah';
  if (w && dalam) { $('namaHari').textContent = hb ? `Bareng ${hb.nomor}` : `Hari ${w.hari}`; $('titik').innerHTML = w.antre.map((_, i) => `<i class="${i < w.ke + (w.tahap === 'pamit') ? 'sudah' : i === w.ke ? 'kini' : ''}"></i>`).join(''); }
  $('duit').textContent = rp(w && dalam ? w.masuk + w.tip : data.uang); $('duit').ariaLabel = (w && dalam ? 'Uang masuk hari ini ' : 'Tabungan ') + $('duit').textContent; musik.redam(n === 'kasir' ? 0.45 : 1); /* lebih pelan selagi menghitung */ kataTeman();
}
function pilihan() { // tombol kelas dan mode di halaman depan
  document.querySelectorAll('.kelas [data-kelas]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.kelas === data.kelas)); document.querySelectorAll('[data-ramai]').forEach((b) => b.setAttribute('aria-pressed', !!+b.dataset.ramai === data.ramai));
  $('ketMode').textContent = data.ramai ? '8 pembeli mengantre, ada bonus cepat' : '5 pembeli, tidak buru-buru'; $('bBuka').textContent = data.jalan ? `Lanjut hari ${data.hari}` : `Buka warung hari ${data.hari}`;
}
function keRumah() {
  urut++; if (hb) { hb = null; pb.tutup(); v.hiasi(data.punya); } w = null; siap = menuang = false; v.bubar(); v.waktu(0.15); v.keMejaAlat(0); v.keLuar(); tampil('rumah'); pilihan(); musik.putar('depan', 0.5); if (!data.kelas && !$('dKelas').open) $('dKelas').showModal();
}
function buka() { urut++; w = new Warung({ ...data, lanjut: data.jalan }); siap = false; v.keMeja(); keMejaAlat(0); tampil('masak'); musik.putar(w.hari % 2 ? 'pagi' : 'sore', 0.32); nanti(v.kam.luar > 0.5 ? 900 : 200, panggil); }
function panggil() { // pembeli berikutnya masuk
  siap = false; v.waktu(w.ke / (w.antre.length - 1)); v.keMeja(); tampil('masak'); v.datang(w.pembeli.orang); if (w.ramai) v.antrekan(w.antre.slice(w.ke + 1, w.ke + 3).map((p) => p.orang));
  nanti(1500, () => {
    siap = true; diam = 0; siapTadi = 0; pesanSementara = 0; const p = w.pembeli, n = p.pesanan.length; $('sapa').textContent = DATA[p.orang].sapa; $('isiPesan').innerHTML = p.pesanan.map((b) => `<li data-id="${b.id}" aria-label="${b.n} ${MENU[b.id].nama}">${img(b.id)}<span>${b.n}</span></li>`).join(''); $('balon').className = n > 3 ? 'kecil mini' : n > 2 ? 'kecil' : ''; $('sabar').hidden = !w.ramai || p.baru;
    keMejaAlat(p.pesanan.some((b) => !MENU[b.id].meja) ? 0 : 1); bunyi('datang'); tampil('masak'); letakkan(); segarkanMasak();
  });
}
$('sajikan').onclick = () => {
  if (!siap || layar !== 'masak') return; bangunkan(); diam = 0; const s = w.sajikan(); if (!s) return;
  if (s.kurang.length || s.lebih.length) { const a = s.lebih[0] || s.kurang[0]; bunyi('belum'); v.bingung(); $('sapa').textContent = s.lebih.length ? `Aku nggak pesan ${MENU[a.id].nama} sebanyak itu. Lebih ${a.n}.` : `${besar(MENU[a.id].nama)}nya kurang ${a.n}.`; const l = $('isiPesan').querySelector(`[data-id=${a.id}]`); if (l) { l.classList.remove('kurang'); void l.offsetWidth; l.classList.add('kurang'); } return; }
  bunyi('bel'); ketik = ''; siap = false; if (w.peran !== 'masak') return kasirTotal();
  data.kenal = [...new Set([...data.kenal, ...w.pembeli.pesanan.map((b) => kenalan(b.id))])]; simpan(); v.senang(); $('sapa').textContent = `Terima kasih! Aku bayar ke ${hb.rekan.nama}, ya.`; $('isiPesan').innerHTML = ''; $('sabar').hidden = $('bawah').hidden = true; segarkanPetunjuk();
  nanti(1300, () => { tampil('jeda'); w.berikutnya(); v.pulang(); if (w.tahap === 'masak') nanti(500, panggil); else nanti(500, tungguKasir); });
};
// Panel kasir naik dari bawah; kamera menyisakan tempat untuk pembeli di atasnya.
function panel(html, dekat = true) { $('kasir').innerHTML = html; if (layar !== 'kasir') tampil('kasir'); segarkanPetunjuk(); if (dekat) v.keKasir(Math.min(0.75, $('kasir').offsetHeight / innerHeight)); else v.keMeja(); }
const isiKasir = () => { v.tutup = Math.min(0.75, $('kasir').offsetHeight / innerHeight); v.arahkan(); };
const baris = (l) => `<ul class="lapor">${l.map(([a, b, x]) => `<li${x ? ' class="hasil"' : ''}>${a} <b>${b}</b></li>`).join('')}</ul>`;

// ---- menghitung total ----
// Kelas 1 sampai 3 mengetik ribuannya saja; kelas 4 mengetik angka penuh karena harganya sampai ratusan.
const PAPAN = (n) => `<div id="jawab"><span>${n}</span><span id="angka" aria-live="polite"></span></div><div id="papan">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => `<button class="tbl" data-a="${n}">${n}</button>`).join('')}</div><div class="dua"><button class="tbl" data-a="h">Hapus</button><button class="tbl utama" data-a="ok">Cocokkan</button></div>`;
const isian = () => +ketik * (w.kelas === 4 ? 1 : 1000);
function kasirTotal() {
  const p = w.pembeli, kali = w.kelas > 2; panel(`<h2>Berapa semuanya?</h2><ul class="nota">${p.pesanan.map((b) => { const h = rp(harga(b.id, w.kelas)); return `<li>${img(b.id)}${kali ? '' : `<b>${b.n}</b>`}<span>${MENU[b.id].nama}</span><span>${kali ? `${b.n} × ${h}` : h + (b.n > 1 ? ' <small>satunya</small>' : '')}</span></li>`; }).join('')}</ul>${PAPAN('Total')}`); tulisAngka();
}
function tulisAngka() { $('angka').innerHTML = w.kelas === 4 ? `Rp<i>${ketik ? rp(+ketik).slice(2) : '&nbsp;'}</i>` : `Rp<i>${ketik || '&nbsp;'}</i>.000`; $('kasir').querySelector('[data-a=ok]').disabled = !ketik; }
function tekan(a) {
  if (a === 'ok') {
    if (!ketik) return; const n = isian(), u = w.tahap === 'untung'; ketik = '';
    if (u ? w.jawabUntung(n) : w.jawabTotal(n)) { bunyi('benar'); v.senang(); return u ? selesaiUntung() : w.tahap === 'antar' ? kasirAntar() : kasirBayar(); } bunyi('belum'); v.bingung(); return u ? bantuUntung() : bantuTotal();
  }
  bunyi('ketuk'); if (a === 'h') ketik = ketik.slice(0, -1); else if (ketik.length < (w.kelas === 4 ? 6 : 2) && (ketik || a !== '0')) ketik += a; tulisAngka();
}
// Bantuan: kali pertama hasil akhirnya dikosongkan, kali kedua ditunjukkan sampai selesai.
function bantuTotal() {
  const p = w.pembeli.pesanan, buka2 = w.salah > 1, tanya = '<b class="tanya">berapa?</b>', lagi = '<button class="tbl utama" data-a="lagi">Coba lagi</button>';
  if (w.kelas > 2) return panel(`<h2>Belum pas. Kalikan satu-satu, lalu jumlahkan.</h2><ul class="cara">${caraKali(p, w.kelas).map((x) => `<li>${img(x.id)}<span class="plus">${x.n} × ${rp(x.harga)}</span>${buka2 ? `<b>${rp(x.jadi)}</b>` : tanya}</li>`).join('')}<li class="jml"><span>Semuanya</span>${buka2 ? `<b>${rp(w.pembeli.total)}</b>` : tanya}</li></ul>${lagi}`);
  const l = caraTotal(p, w.kelas); panel(`<h2>Belum pas. Yuk, tambah satu-satu.</h2><ul class="cara">${l.map((x, i) => `<li>${img(x.id)}<span class="plus">+ ${rp(x.tambah)}</span>${i < l.length - 1 || buka2 ? `<b>${rp(x.jadi)}</b>` : '<b class="tanya">jadi berapa?</b>'}</li>`).join('')}</ul>${lagi}`);
}

// ---- uang pas dan kembalian ----
function kasirBayar() {
  const p = w.pembeli, satu = w.kelas === 1, nama = DATA[p.orang].nama;
  panel(`<h2>${satu ? `Ambil uang ${nama} yang pas` : 'Berapa kembaliannya?'}</h2><div class="info"><div>Total belanja <b>${rp(p.total)}</b></div>${satu ? '' : `<div>Uang ${nama} <span>${p.uang.map(kertasUang).join('')}</span></div>`}</div><div id="tangan"></div>
  <div class="jdl"><span>${satu ? 'Yang kamu ambil' : 'Yang kamu berikan'}</span><b id="jumlah"></b></div><div id="sumber">${satu ? p.uang.map((u, i) => uang(u, `data-i="${i}"`)).join('') : PECAHAN[w.kelas].map((u) => uang(u, 'data-i="-1"')).join('')}</div><button class="tbl utama" data-a="serah">${satu ? 'Sudah pas' : 'Beri kembalian'}</button>`); tulisTangan();
}
function tulisTangan() {
  $('tangan').innerHTML = w.tangan.length ? w.tangan.map((t, k) => uang(t.nilai, `data-k="${k}"`)).join('') : 'Ketuk uang di bawah untuk mengambilnya'; $('jumlah').textContent = rp(w.dipegang); $('kasir').querySelector('[data-a=serah]').disabled = !w.tangan.length;
  if (w.kelas === 1) $('sumber').querySelectorAll('.uang').forEach((b) => { b.disabled = w.tangan.some((t) => t.i === +b.dataset.i); }); isiKasir();
}
function bantuBayar() {
  const p = w.pembeli, d = w.dipegang, h = w.harusnya, buka2 = w.salah > 1, lagi = '<button class="tbl utama" data-a="lagiBayar">Coba lagi</button>';
  if (w.kelas === 1) return panel(`<h2>Belum pas.</h2>${baris([['Total belanja', rp(h)], ['Yang kamu ambil', rp(d)], [d < h ? 'Kurang' : 'Kelebihan', buka2 ? rp(Math.abs(h - d)) : 'berapa?', 1]])}${lagi}`);
  panel(`<h2>Belum pas. Hitung maju, yuk.</h2><p>Mulai dari total belanja, tambah terus sampai uang ${DATA[p.orang].nama}.</p><ul class="cara maju">${caraKembalian(p.total, w.dibayar).map((x) => `<li><b>${rp(x.dari)}</b><span class="plus">${buka2 ? `+ ${rp(x.tambah)}` : '+ berapa?'}</span><b>${rp(x.jadi)}</b></li>`).join('')}</ul>${buka2 ? '<p>Jumlahkan semua tambahannya. Itu kembaliannya.</p>' : ''}${lagi}`);
}
function serah() {
  if (!w.tangan.length) return; if (!w.serahkan()) { bunyi('belum'); v.bingung(); return bantuBayar(); }
  const akhir = w.ke === w.antre.length - 1; bunyi('laci'); nanti(250, () => bunyi('benar')); v.senang(); if (w.peran !== 'kasir') data.kenal = [...new Set([...data.kenal, ...w.pembeli.pesanan.map((b) => kenalan(b.id))])];
  if (hb) setor(); else if (akhir) { data.uang = Math.max(0, data.uang + w.tabungan); data.hari++; data.jalan = null; navigator.storage?.persist?.().catch(() => {}); } else data.jalan = { ...w.catatan, ke: w.ke + 1 }; if (!hb) simpan(); // disimpan tiap pembeli, jadi aman kalau game tertutup
  const b = []; if (!w.pernahSalah) b.push(`Bonus teliti ${rp(w.bonus)}.`); if (w.cepat) b.push('Bonus cepat Rp1.000.');
  panel(`<h2>Pas! Terima kasih.</h2><p>${w.pernahSalah ? '' : 'Kamu langsung tepat. '}${b.join(' ') || `${rp(w.pembeli.total)} masuk ke laci.`}</p>`); tampil('kasir');
  nanti(1700, () => { v.keMeja(); tampil('jeda'); w.berikutnya(); v.pulang(); if (w.tahap === 'tutup') nanti(1300, tutup); else if (w.tahap === 'untung') nanti(1300, kasirUntung); else nanti(700, w.peran === 'kasir' ? panggilKasir : panggil); });
}

// ---- main bareng: satu juru masak, satu kasir ----
const setor = () => { const n = w.setoran; data.uang = Math.max(0, data.uang + n - hb.setor); hb.setor = n; simpan(); }; // tiap pembeli yang selesai langsung ditabung di dua HP
function mulaiBareng(a, peran, rekan) {
  urut++; if ($('dTutup').open) $('dTutup').close(); hb = { nomor: a.nomor, peran, rekan, setor: 0, lawan: null }; w = new Warung({ ...a, peran }); siap = false; v.bubar(); v.hiasi(w.punya); v.keMeja(); keMejaAlat(0); tampil('jeda'); musik.putar(a.nomor % 2 ? 'pagi' : 'sore', 0.32); nanti(v.kam.luar > 0.5 ? 1300 : 300, peran === 'kasir' ? panggilKasir : panggil);
}
function panggilKasir() { siap = false; v.waktu(w.ke / (w.antre.length - 1)); v.datang(w.pembeli.orang); lihatMeja(); tampil('jeda'); nanti(1200, () => { ketik = ''; bunyi('datang'); kasirTotal(); }); }
function kasirAntar() { panel(`<h2>Benar, ${rp(w.pembeli.total)}!</h2><p id="kataAntar"></p>`, false); lihatMeja(); kataTeman(); }
function tungguKasir() { if (hb.lawan?.tahap === 'tutup') return tutupMasak(); v.keMejaAlat(0); panel(`<h2>Semua pesanan sudah kamu sajikan!</h2><p id="kataAntar"></p>`, false); kataTeman(); }
function tutupMasak() { w.tahap = 'tutup'; tampil('jeda'); tutup(); }
const lihatMeja = () => { const l = hb?.lawan; v.keMejaAlat(pasangAlat(w, l && l.ke === w.ke ? l.alat : null)); }; // kasir melihat makanan yang sedang dibuat untuk pembelinya
function kabarTeman(d) {
  if (!hb?.rekan || !w) return; hb.lawan = d;
  if (hb.peran === 'masak') { Object.assign(w, { masuk: d.masuk, tip: d.tip, tepat: d.tepat, modal: d.modal, tambahan: d.tambahan }); if (w.setoran !== hb.setor && w.tahap !== 'tutup') setor(); if (d.tahap === 'tutup' && w.tahap === 'tunggu' && layar === 'kasir') return tutupMasak(); if (layar !== 'rumah') $('duit').textContent = rp(w.masuk + w.tip); }
  else if (w.tahap !== 'tutup') { w.gosong = d.gosong; const tiba = w.terimaSaji(d.saji); lihatMeja(); if (tiba) { bunyi('bel'); kasirBayar(); } }
  kataTeman();
}
function kataTeman() {
  if (!hb?.rekan || !w || layar === 'rumah' || layar === 'omah') return pb.teman(null); const l = hb.lawan, n = hb.rekan.nama, p = w.antre.length; let t = `${n} sedang bersiap`;
  if (l) t = hb.peran === 'masak' ? { total: `${n} menghitung belanja pembeli ${l.ke + 1}`, antar: `${n} menunggu makananmu`, bayar: `${n} mengurus uang pembeli ${l.ke + 1}`, pamit: `${n} selesai dengan pembeli ${l.ke + 1}`, untung: `${n} menghitung untung hari ini`, tutup: `${n} sudah selesai` }[l.tahap] : l.saji.length >= p ? `${n} sudah selesai memasak` : `${n} memasak untuk pembeli ${Math.min(p, l.saji.length + 1)}`;
  pb.teman(t); const e = $('kataAntar'); if (e) { const s = hb.peran === 'masak' ? `${t}. Beri semangat, yuk!` : `Makanannya masih dibuat ${n}. Tunggu sebentar, ya.`; if (e.textContent !== s) e.textContent = s; }
}
// Lewat internet, tempat teman yang sinyalnya hilang dijaga dua menit. Anak yang menunggu boleh memilih lebih cepat.
let tawar = 15;
function cekHilang() {
  const r = pb.r, n = hb?.rekan?.nama; if (!r?.atur || r.akhir || w.tahap === 'tutup') return; if (r.diam < 5) { tawar = 15; if (pb.menunggu) pb.batalTanya(); return; }
  if (r.diam < tawar || $('dTanya').open) return; pb.menunggu = true; const usai = () => { pb.menunggu = false; }, tunggu = () => { usai(); tawar = r.diam + 25; };
  pb.tanya(`${n} belum tersambung`, 'Mungkin sinyalnya hilang, atau game di HP-nya tertutup.', 'Tunggu', 'Lanjut sendiri', tunggu, () => { usai(); pb.tutup(); putusBareng(''); }, tunggu);
}
function putusBareng(nama) {
  if (!hb) return; hb.rekan = null; kataTeman(); if (w.tahap === 'tutup') return tombolTutup(); const n = hb.peran === 'masak' ? hb.lawan?.tahap === 'pamit' ? hb.lawan.ke + 1 : hb.lawan?.ke || 0 : w.ke + (w.tahap === 'pamit'); urut++; siap = menuang = false; if (!nama) return lanjutSendiri(n); pb.menunggu = false;
  pb.tanya(`${nama} terputus`, 'Uang dari pembeli yang sudah selesai sudah masuk ke tabunganmu.', 'Lanjut sendiri', 'Pulang', () => lanjutSendiri(n), keRumah);
}
function lanjutSendiri(ke) { // sisa hari ini dikerjakan sendiri, dengan hitungan kelas sendiri
  const kelas = data.kelas, { hari, benih, punya, ramai } = w, kenal = data.kenal, antre = [...w.antre.slice(0, ke), ...buatHari(kelas, hari, benih, { punya, kenal, mulai: ke, banyak: w.antre.length }).slice(ke)], beda = kelas === 4 && w.kelas !== 4;
  w = new Warung({ kelas, hari, benih, punya, kenal, ramai, antre, lanjut: { ke, masuk: w.masuk, tip: w.tip, tepat: w.tepat, modal: beda ? 0 : w.bahan } }); hb.peran = ''; hb.setor = w.setoran; v.bubar(); v.keMeja(); if (w.tahap === 'untung') return nanti(400, kasirUntung); if (w.tahap === 'tutup') return tutup(); panggil();
}
function tutupBareng() { setor(); data.bareng++; simpan(); if (hb.peran === 'kasir') pb.r?.selesai(kabarKasir(w)); }
const kataTutupBareng = () => { const n = w.antre.length, k = hb.peran === 'kasir'; return `${k ? hb.rekan.nama : 'Kamu'} menyajikan ${n} pesanan, dan ${k ? 'kamu' : hb.rekan.nama} langsung tepat ${w.tepat} dari ${n}. Kerja sama yang hebat!`; };
function tombolTutup() { // tuan rumah yang membuka hari berikutnya, dengan tugas ditukar
  const b = $('bBesok'); b.hidden = !!hb && !hb.rekan; b.disabled = !!hb?.rekan && !pb.r?.tuan; if (hb?.rekan) b.textContent = pb.r?.tuan ? 'Main lagi, tukar tugas' : `Menunggu ${hb.rekan.nama}...`;
}
const pb = new PanelBareng({ data, simpan, bunyi: (n) => { bangunkan(); bunyi(n); }, gambar, mulai: mulaiBareng, kabar: kabarTeman, putus: putusBareng, buatKabar: () => (hb.peran === 'masak' ? kabarMasak(w, meja) : kabarKasir(w)) });

// ---- kelas 4: untung atau rugi ----
const rincian = () => [['Uang dari pembeli', rp(w.masuk)], ['Belanja bahan', rp(w.bahan)], ...(w.sewa ? [['Bayar sewa warung', rp(w.sewa)]] : [])];
function kasirUntung() {
  ketik = ''; if (w.arah) { panel(`<h2>${w.arah === 'untung' ? 'Untungnya' : 'Ruginya'} berapa?</h2>${baris(rincian())}${PAPAN(besar(w.arah))}`, false); return tulisAngka(); }
  panel(`<h2>${w.salah ? 'Coba bandingkan dulu.' : 'Hari ini untung atau rugi?'}</h2>${w.salah ? '<p>Untung kalau uang dari pembeli lebih besar dari semua pengeluaran.</p>' : ''}${baris([...rincian(), ...(w.salah && w.sewa ? [['Semua pengeluaran', rp(w.keluar)]] : [])])}<div class="dua sama"><button class="tbl" data-a="untung">Untung</button><button class="tbl" data-a="rugi">Rugi</button></div>`, false);
}
function bantuUntung() {
  const a = Math.max(w.masuk, w.keluar), b = Math.min(w.masuk, w.keluar), u = w.arah === 'untung'; panel(`<h2>Belum pas. Kurangkan, yuk.</h2>${baris([[u ? 'Uang dari pembeli' : 'Semua pengeluaran', rp(a)], [u ? 'Semua pengeluaran' : 'Uang dari pembeli', '− ' + rp(b)], [besar(w.arah), w.salah > 1 ? rp(a - b) : 'berapa?', 1]])}<button class="tbl utama" data-a="lagiUntung">Coba lagi</button>`, false);
}
function selesaiUntung() { if (hb) setor(); else { data.uang += w.tambahan; simpan(); } panel(`<h2>Tepat!</h2><p>${w.tambahan ? `Bonus pintar hitung ${rp(BONUS_UNTUNG)}. ` : ''}${w.arah === 'untung' ? 'Untungnya masuk ke tabungan.' : 'Hari sewa memang berat. Besok untung lagi!'}</p>`, false); nanti(1900, () => { tampil('jeda'); tutup(); }); }
function tutup() {
  const n = w.antre.length; bunyi('tutup'); if (hb) tutupBareng(); $('judulTutup').textContent = hb ? `Hari bareng ${hb.nomor} selesai!` : `Hari ${w.hari} selesai!`; $('pujian').textContent = hb?.rekan ? kataTutupBareng() : w.tepat === n ? 'Semua hitunganmu langsung tepat. Hebat!' : `${w.tepat} dari ${n} pembeli langsung tepat. Besok lebih banyak lagi, ya.`;
  $('lapor').innerHTML = baris([['Uang dari pembeli', rp(w.masuk)], ...(w.kelas === 4 ? [['Pengeluaran', '− ' + rp(w.keluar)]] : []), ['Bonus', rp(w.tip + w.tambahan)], [hb ? 'Tabunganmu' : 'Tabungan', rp(data.uang), 1]]); $('bBesok').textContent = `Buka warung hari ${data.hari}`; tombolTutup(); $('dTutup').showModal();
}
$('kasir').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; bangunkan(); const { a, k, i, u } = b.dataset;
  if (a === 'lagi') { bunyi('ketuk'); kasirTotal(); } else if (a === 'lagiBayar') { bunyi('ketuk'); w.tangan = []; kasirBayar(); } else if (a === 'lagiUntung') { bunyi('ketuk'); kasirUntung(); } else if (a === 'untung' || a === 'rugi') { bunyi(w.jawabArah(a === 'untung') ? 'benar' : 'belum'); kasirUntung(); } else if (a === 'serah') serah(); else if (a) tekan(a);
  else if (k !== undefined) { w.lepas(+k); bunyi('uang'); tulisTangan(); } else if (u && w.pegang(+u, +i)) { bunyi('uang'); tulisTangan(); }
});
addEventListener('keydown', (e) => { if (layar !== 'kasir' || !$('papan')) return; if (/^\d$/.test(e.key)) tekan(e.key); else if (e.key === 'Backspace') tekan('h'); else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') tekan('ok'); });

// ---- toko warung ----
const JENIS = [['menu', 'Menu baru'], ['alat', 'Alat'], ['hiasan', 'Hiasan']], tombolBeli = (h) => (data.uang >= h ? `<button class="tbl utama">${rp(h)}</button>` : `<span class="kurangUang"><b>${rp(h)}</b>kurang ${rp(h - data.uang)}</span>`);
function isiToko(pesan) {
  $('uangToko').textContent = rp(data.uang); $('kataToko').textContent = pesan || 'Belanja untuk warungmu pakai uang tabungan.';
  $('rakToko').innerHTML = JENIS.map(([j, n]) => `<h3>${n}</h3>${j === 'hiasan' ? '<p>Tiap hiasan menambah bonus teliti Rp500.</p>' : ''}<ul>${TOKO.filter((t) => t.jenis === j).map((t) => `<li data-id="${t.id}">${img(t.id)}<div><b>${t.nama}</b>${t.ket ? `<small>${t.ket}</small>` : ''}</div>${data.punya.includes(t.id) ? '<span class="punya">Sudah punya</span>' : tombolBeli(t.harga)}</li>`).join('')}</ul>`).join('');
}
$('bToko').onclick = () => { bangunkan(); bunyi('ketuk'); isiToko(); $('dToko').showModal(); $('dToko').scrollTop = 0; };
$('rakToko').addEventListener('click', (e) => { const id = e.target.closest('button') && e.target.closest('li').dataset.id; if (!id || !beli(data, id)) return; simpan(); v.hiasi(data.punya); bunyi('beli'); const t = TOKO.find((x) => x.id === id); isiToko(t.jenis === 'menu' ? `${t.nama} sekarang ada di menumu!` : `${t.nama} sudah dipasang di warung!`); $('duit').textContent = rp(data.uang); });
$('bTutupToko').onclick = () => { bunyi('ketuk'); $('dToko').close(); };

// ---- pulang ke rumah ----
const slot = {}; for (const b of RUMAH) if (b.id !== 'rumah') slot[b.id] = tombol('slot', { r: b.id });
function letakSlot() { if (layar !== 'omah') return; for (const id in slot) if (!slot[id].hidden) letak(slot[id], omah.tempat(id), 46); }
function segarkanOmah() {
  const r = data.rumah; omah.isikan(r); for (const id in slot) { const l = terbuka(r, id) ? lanjutan(r, id) : null, k = sekarang(r, id); slot[id].hidden = !l; if (l) { slot[id].className = r[id] || barang(id).awal ? 'naik' : 'kosong'; slot[id].ariaLabel = k ? `Ganti ${k}` : `Beli ${l.nama}`; slot[id].classList.toggle('cukup', data.uang >= l.harga); } }
  const l = lanjutan(r, 'rumah'); $('namaRumah').textContent = sekarang(r, 'rumah'); $('bNaik').hidden = !l; if (l) $('bNaik').textContent = `Jadikan ${l.nama.toLowerCase()}`; $('kataRumah').textContent = RUMAH.every((b) => !lanjutan(r, b.id)) ? 'Rumahmu sudah lengkap. Hebat!' : 'Ketuk tanda plus untuk membeli barang'; $('duit').textContent = rp(data.uang); letakSlot();
}
function keOmah() { urut++; if (hb) { hb = null; pb.tutup(); v.hiasi(data.punya); } w = null; siap = menuang = false; v.bubar(); omah ||= new Omah(v); v.waktu(0.92); tampil('omah'); omah.r = data.rumah; omah.ukuran(innerWidth, innerHeight); segarkanOmah(); musik.putar('depan', 0.4); }
let dilihat = null;
function lihatBarang(id) {
  const l = lanjutan(data.rumah, id), k = sekarang(data.rumah, id); if (!l) return; dilihat = id; bangunkan(); bunyi('ketuk'); $('fotoBarang').src = omah.foto(id, data.rumah[id] + 1); $('namaBarang').textContent = l.nama; $('ketBarang').textContent = l.ket || (k ? `Menggantikan ${k.toLowerCase()}` : barang(id).nama === l.nama ? 'Barang baru untuk rumahmu' : barang(id).nama);
  const sisa = data.uang - l.harga; $('hitungBarang').innerHTML = baris([['Tabungan', rp(data.uang)], ['Harga', rp(l.harga)], sisa >= 0 ? ['Sisa', rp(sisa), 1] : ['Masih kurang', rp(-sisa), 1]]); $('bBeli').hidden = sisa < 0; $('bBeli').textContent = 'Beli'; $('dBarang').showModal();
}
$('slot').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) lihatBarang(b.dataset.r); }); $('bNaik').onclick = () => lihatBarang('rumah');
$('bBeli').onclick = () => { if (!tingkatkan(data, dilihat)) return; simpan(); $('dBarang').close(); bunyi('beli'); segarkanOmah(); omah.rayakan(dilihat); $('kataRumah').textContent = `${sekarang(data.rumah, dilihat)} sudah jadi milikmu!`; };
$('bBatal').onclick = () => { bunyi('ketuk'); $('dBarang').close(); }; $('bOmah').onclick = () => { bangunkan(); bunyi('ketuk'); keOmah(); };

// ---- simpanan: kode untuk pindah HP ----
const ringkas = (d) => `kelas ${d.kelas}, hari ${d.hari}, tabungan ${rp(d.uang)}`; let calon = null;
$('bSimpan').onclick = () => { bunyi('ketuk'); calon = null; $('kode').value = keKode(data); $('kodeMasuk').value = ''; $('kataSimpan').textContent = `Isi sekarang: ${ringkas(data)}.`; $('kataPulih').textContent = ''; $('bPulih').textContent = 'Periksa kode'; $('dSimpan').showModal(); };
$('bSalin').onclick = async () => { let ok = false; try { await navigator.clipboard.writeText($('kode').value); ok = true; } catch { $('kode').select(); try { ok = document.execCommand('copy'); } catch { /* disalin sendiri */ } } bunyi(ok ? 'jadi' : 'ketuk'); $('kataSimpan').textContent = ok ? 'Kode sudah disalin. Simpan di catatan atau kirim ke HP lain.' : 'Tekan lama kodenya, lalu pilih salin.'; };
$('kodeMasuk').addEventListener('input', () => { calon = null; $('kataPulih').textContent = ''; $('bPulih').textContent = 'Periksa kode'; });
$('bPulih').onclick = () => {
  if (!calon) { calon = dariKode($('kodeMasuk').value); bunyi(calon ? 'jadi' : 'belum'); $('kataPulih').textContent = calon ? `Kode berisi ${ringkas(calon)}. Simpanan di HP ini akan diganti.` : $('kodeMasuk').value.trim() ? 'Kodenya belum cocok. Salin lagi seluruhnya dari awal sampai akhir.' : 'Tempel kodenya dulu.'; if (calon) $('bPulih').textContent = 'Ganti dengan simpanan ini'; return; }
  Object.assign(data, calon, { bisu: data.bisu, tanpaMusik: data.tanpaMusik }); calon = null; simpan(); $('dSimpan').close(); if ($('dKelas').open) $('dKelas').close(); v.hiasi(data.punya); bunyi('benar'); keRumah();
};
$('bTutupSimpan').onclick = () => { bunyi('ketuk'); $('dSimpan').close(); }; $('bPunyaKode').onclick = () => $('bSimpan').onclick();

// ---- tombol lain ----
const gambarSuara = () => { $('bBisu').innerHTML = G(SUARA + (data.bisu ? 'M16 9.500l5 5M21 9.500l-5 5' : 'M16 9a4.500 4.500 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11')); $('bBisu').ariaLabel = data.bisu ? 'Nyalakan suara' : 'Matikan suara'; $('bMusik').innerHTML = G(LAGU + (data.tanpaMusik ? CORET : '')); $('bMusik').ariaLabel = data.tanpaMusik ? 'Nyalakan musik' : 'Matikan musik'; aturBisu(data.bisu); musik.matikan(data.bisu || data.tanpaMusik); }; gambarSuara();
$('bBisu').onclick = () => { data.bisu = !data.bisu; simpan(); bangunkan(); gambarSuara(); bunyi('ketuk'); }; $('bMusik').onclick = () => { data.tanpaMusik = !data.tanpaMusik; simpan(); bangunkan(); gambarSuara(); bunyi('ketuk'); };
const pulang = () => { if (hb?.rekan && w && w.tahap !== 'tutup') pb.tanya('Keluar dari warung?', `${hb.rekan.nama} harus melanjutkan sendiri.`, 'Tetap di warung', 'Keluar', () => {}, keRumah, () => {}); else keRumah(); };
$('bPulang').onclick = () => { bunyi('ketuk'); pulang(); }; $('bBuka').onclick = () => { bangunkan(); bunyi('ketuk'); buka(); };
$('bBesok').onclick = () => { if (hb) { bunyi('ketuk'); return pb.mulaiHari(true); } $('dTutup').close(); buka(); }; $('bSelesai').onclick = () => { $('dTutup').close(); bunyi('ketuk'); keOmah(); };
$('dKelas').addEventListener('cancel', (e) => e.preventDefault()); $('dTutup').addEventListener('cancel', (e) => e.preventDefault());
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-kelas],[data-ramai]'); if (!b) return; bangunkan(); bunyi('ketuk'); const k = b.dataset.kelas ? { kelas: +b.dataset.kelas } : { ramai: !!+b.dataset.ramai }, n = Object.keys(k)[0];
  if (data[n] !== k[n]) { Object.assign(data, k); data.jalan = null; simpan(); } if ($('dKelas').open) { $('dKelas').close(); pb.dariTautan(); } pilihan(); // ganti kelas atau mode: harinya mulai dari pembeli pertama lagi
});
// Tombol kembali di aplikasi Android. Benar berarti sudah diurus di sini.
globalThis.__kembali = () => { for (const id of ['dToko', 'dBarang', 'dSimpan']) if ($(id).open) { $(id).close(); return true; } if ($('dTanya').open) { pb.batalTanya(); return true; } if ($('dBareng').open) { $('bMundur').click(); return true; } if ($('dTutup').open) { $('bSelesai').click(); return true; } if (layar === 'rumah') return false; pulang(); return true; };

// ---- putaran ----
const ukur = () => { v.ukuran(innerWidth, innerHeight); if (layar === 'kasir') isiKasir(); letakkan(); segarkanPetunjuk(); omah?.ukuran(innerWidth, innerHeight); letakSlot(); }; addEventListener('resize', ukur);
let lalu = 0, bunyiTuang = 0, cekPetunjuk = 0, cekTeman = 0;
function putar(t) {
  requestAnimationFrame(putar); const asli = Math.min(1, (t - lalu) / 1000 || 0), dt = Math.min(0.05, asli); lalu = t; pb.detak(asli); if (hb?.rekan && (cekTeman -= dt) <= 0) { cekTeman = 0.5; kataTeman(); cekHilang(); } if (layar === 'omah') return omah.langkah(dt);
  if (layar === 'masak' && siap) {
    w.langkah(dt); diam += dt; if (pesanSementara > 0) pesanSementara -= dt;
    if (menuang) { if (!w.tuang(dt)) menuang = false; diam = 0; if ((bunyiTuang -= dt) <= 0) { bunyi('tuang'); bunyiTuang = 0.12; } }
    const m = w.siap(0) + w.siap(1); if (m > siapTadi) bunyi('matang'); siapTadi = m; if ((cekPetunjuk -= dt) <= 0) { cekPetunjuk = 0.15; segarkanPetunjuk(); if (w.ramai) { const q = w.sabar / w.sabarAwal; $('sabar').firstElementChild.style.width = q * 100 + '%'; $('sabar').className = q > 0.5 ? '' : q > 0 ? 'cepat' : 'habis'; } }
  }
  if (w?.tahap === 'antar') w.langkah(dt); const g = v.langkah(dt, w, menuang); if (sedangGerak && !g) { letakkan(); segarkanPetunjuk(); } sedangGerak = g;
}
const APLIKASI = location.hostname.endsWith('.invalid'); $('bUnduh').hidden = APLIKASI; // sudah di dalam aplikasi Android
v.hiasi(data.punya); keRumah(); v.kam = { luar: 1, kasir: 0 }; ukur(); requestAnimationFrame(putar); $('muat').remove(); if (APLIKASI) bangunkan(); // di aplikasi Android, lagu boleh mulai tanpa sentuhan
globalThis.__uji = { v, data, musik, get omah() { return omah; }, get w() { return w; }, get layar() { return layar; }, get siap() { return siap; }, get meja() { return meja; }, get hb() { return hb; }, pb, titik, slot };
if (data.kelas) pb.dariTautan();
