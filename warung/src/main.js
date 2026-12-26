// Menyambungkan permainan, gambar, dan layar.
import { Warung, MENU, PECAHAN, SEHARI, TIP, MATANG, MUAT, rp, caraTotal, caraKembalian } from './warung.js';
import { baca, tulis } from './simpan.js';
import { DATA } from './orang.js';
import { bunyi, bangunkan, aturBisu } from './suara.js';
import { Pandang } from './pandang.js';

const $ = (id) => document.getElementById(id), data = baca(), simpan = () => tulis(data);
const SUARA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z', NYALA = 'M16 9a4.500 4.500 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11"/></svg>', MATI = 'M16 9.500l5 5M21 9.500l-5 5"/></svg>';
await Promise.race([document.fonts.load('800 40px "Baloo 2"'), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});
const v = new Pandang($('kanvas')), GAMBAR = Object.fromEntries(Object.keys(MENU).map((id) => [id, v.foto(id)]));
let w = null, layar = 'rumah', menuang = false, diam = 0, siap = false, ketik = '', matangTadi = 0, urut = 0, sedangGerak = true;
const img = (id) => `<img src="${GAMBAR[id]}" alt="">`, uang = (n, x = '') => `<button class="uang" data-u="${n}" aria-label="${rp(n)}" ${x}>${rp(n).slice(2)}</button>`, kertasUang = (n) => `<span class="uang" data-u="${n}">${rp(n).slice(2)}</span>`;
const nanti = (d, f) => { const n = urut; setTimeout(() => { if (n === urut) f(); }, d); }; // batal kalau anak sudah pulang

// ---- tombol tak terlihat di atas benda 3D ----
const NAMA = { gelas: 'Ambil gelas', teko: 'Tahan untuk menuang teh', es: 'Masukkan es batu', pisang: 'Goreng pisang', wajan: 'Angkat pisang goreng', bakul: 'Ambil nasi', telur: 'Taruh telur', tempe: 'Taruh tempe', kertas: 'Bungkus nasi' };
const titik = {}; for (const id in NAMA) { const b = document.createElement('button'); b.ariaLabel = NAMA[id]; b.dataset.t = id; $('sentuh').append(b); titik[id] = b; }
const laci = Array.from({ length: 8 }, (_, i) => { const b = document.createElement('button'); b.dataset.n = i; b.hidden = true; $('sentuh').append(b); return b; });
const tunjuk = Object.assign(document.createElement('div'), { id: 'tunjuk', hidden: true }); $('sentuh').append(tunjuk);
const letak = (e, p, min = 48) => { const l = Math.max(min, p.l); Object.assign(e.style, { left: p.x + 'px', top: p.y + 'px', width: l + 'px', height: l + 'px' }); };
function letakkan() { for (const id in titik) letak(titik[id], v.tempat(id)); laci.forEach((b, i) => letak(b, v.tempatSaji(i), 40)); }

const AKSI = {
  gelas: () => w.ambilGelas() && 'gelas', es: () => w.beriEs() && 'es', pisang: () => w.goreng() && 'goreng', bakul: () => w.ambilNasi() && 'nasi', telur: () => w.beriLauk('telur') && 'nasi', tempe: () => w.beriLauk('tempe') && 'nasi', kertas: () => w.bungkus() && 'bungkus',
  wajan: () => { const a = w.angkat(); return a && (a === 'buang' ? 'nasi' : 'jadi'); },
};
function sentuhBenda(id) {
  if (layar !== 'masak' || !siap) return; diam = 0; bangunkan(); if (id === 'teko') { if (w.gelas && w.gelas.isi < 1) menuang = true; else { bunyi('ketuk'); v.goyang('gelas'); beriTahu(w.gelas ? 'Gelasnya sudah penuh. Masukkan es batu' : 'Ambil gelas dulu'); } return; }
  const n = AKSI[id](); if (n) { bunyi(n); pesanSementara = 0; return segarkanMasak(); }
  bunyi('ketuk'); v.goyang(id); if (w.nampan.length >= MUAT && ((id === 'gelas' && !w.gelas) || (id === 'bakul' && !w.nasi) || (id === 'wajan' && w.wajan.some((p) => p?.t >= MATANG)))) return beriTahu('Nampannya penuh. Ketuk makanan untuk mengembalikan');
  beriTahu({ es: w.gelas ? 'Tehnya kurang penuh. Tahan teko dulu' : 'Ambil gelas dulu', gelas: 'Selesaikan gelas yang ini dulu', wajan: w.wajan.some(Boolean) ? 'Belum matang. Tunggu sebentar' : 'Masukkan pisang dulu', pisang: 'Wajannya penuh', bakul: 'Selesaikan nasi yang ini dulu', telur: w.nasi ? 'Lauknya sudah ada. Ketuk nasinya untuk dibungkus' : 'Ambil nasi dulu', tempe: w.nasi ? 'Lauknya sudah ada. Ketuk nasinya untuk dibungkus' : 'Ambil nasi dulu', kertas: 'Taruh lauknya dulu' }[id]);
}
$('sentuh').addEventListener('pointerdown', (e) => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); if (b.dataset.t) sentuhBenda(b.dataset.t); else kembalikan(+b.dataset.n); });
$('sentuh').addEventListener('keydown', (e) => { const b = e.target.closest('button'); if (!b || e.repeat || (e.key !== 'Enter' && e.key !== ' ')) return; e.preventDefault(); if (b.dataset.t) sentuhBenda(b.dataset.t); else kembalikan(+b.dataset.n); });
for (const n of ['pointerup', 'pointercancel', 'blur', 'keyup']) addEventListener(n, () => { menuang = false; });
addEventListener('contextmenu', (e) => e.preventDefault());
function kembalikan(i) { const b = w?.nampan[i]; if (layar === 'masak' && siap && b && w.buang(b.u)) { diam = 0; bunyi('ketuk'); segarkanMasak(); } }

// ---- petunjuk ----
let pesanSementara = 0;
function beriTahu(t) { $('petunjuk').textContent = t; $('petunjuk').hidden = false; pesanSementara = 2.2; }
const belajar = () => w.hari === 1 && w.ke < 2 || w.hari === 2 && w.ke === 0; // makanan baru: ditunjukkan langkah demi langkah
function segarkanPetunjuk() {
  if (layar !== 'masak' || !siap) { tunjuk.hidden = true; return; }
  const bantu = belajar() || diam > 8, s = bantu ? w.saran() : null, tujuan = s?.ke;
  if (pesanSementara <= 0) { $('petunjuk').hidden = !s; if (s && $('petunjuk').textContent !== s.teks) $('petunjuk').textContent = s.teks; }
  $('sajikan').style.animation = tujuan === 'sajikan' ? 'goyang .5s 3' : ''; const e = titik[tujuan] || (tujuan?.[0] === 'n' ? laci[w.nampan.findIndex((b) => b.u === +tujuan.slice(1))] : null);
  tunjuk.hidden = !e; if (e) for (const k of ['left', 'top', 'width', 'height']) tunjuk.style[k] = e.style[k];
}
function segarkanMasak() { titik.kertas.hidden = !w.nasi; laci.forEach((b, i) => { b.hidden = !w.nampan[i]; if (w.nampan[i]) b.ariaLabel = `Kembalikan ${MENU[w.nampan[i].id].nama}`; }); segarkanPetunjuk(); }

// ---- alur ----
function tampil(n) {
  layar = n; document.body.dataset.layar = n; $('rumah').hidden = n !== 'rumah'; $('bawah').hidden = n !== 'masak' || !siap; $('balon').hidden = n !== 'masak' || !siap; $('kasir').hidden = n !== 'kasir'; $('sentuh').hidden = n !== 'masak'; for (const id of ['bPulang', 'hari', 'duit']) $(id).hidden = n === 'rumah'; $('bBisu').style.marginLeft = n === 'rumah' ? 'auto' : '';
  if (w && n !== 'rumah') { $('namaHari').textContent = `Hari ${w.hari}`; $('titik').innerHTML = w.antre.map((_, i) => `<i class="${i < w.ke + (w.tahap === 'pamit') ? 'sudah' : i === w.ke ? 'kini' : ''}"></i>`).join(''); $('duit').textContent = rp(w.masuk + w.tip); }
}
function keRumah() {
  urut++; w = null; siap = menuang = false; v.bubar(); v.waktu(0.15); v.keLuar(); tampil('rumah');
  $('bBuka').textContent = data.jalan ? `Lanjut hari ${data.hari}` : `Buka warung hari ${data.hari}`; document.querySelectorAll('.kelas [data-kelas]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.kelas === data.kelas));
  if (!data.kelas && !$('dKelas').open) $('dKelas').showModal();
}
function buka() { urut++; w = new Warung({ kelas: data.kelas, hari: data.hari, benih: data.benih, lanjut: data.jalan }); siap = false; v.keMeja(); tampil('masak'); nanti(v.kam.luar > 0.5 ? 900 : 200, panggil); }
function panggil() { // pembeli berikutnya masuk
  siap = false; v.waktu(w.ke / (SEHARI - 1)); v.keMeja(); tampil('masak'); v.datang(w.pembeli.orang); nanti(1500, () => {
    siap = true; diam = 0; matangTadi = 0; pesanSementara = 0; const p = w.pembeli; $('sapa').textContent = DATA[p.orang].sapa; $('isiPesan').innerHTML = p.pesanan.map((b) => `<li data-id="${b.id}" aria-label="${b.n} ${MENU[b.id].nama}">${img(b.id)}<span>${b.n}</span></li>`).join(''); $('balon').classList.toggle('kecil', p.pesanan.length > 2); bunyi('datang'); tampil('masak'); letakkan(); segarkanMasak();
  });
}
$('sajikan').onclick = () => {
  if (!siap || layar !== 'masak') return; bangunkan(); diam = 0; const s = w.sajikan(); if (!s) return;
  if (s.kurang.length || s.lebih.length) { const a = s.lebih[0] || s.kurang[0]; bunyi('belum'); v.bingung(); $('sapa').textContent = s.lebih.length ? `Aku nggak pesan ${MENU[a.id].nama} sebanyak itu. Lebih ${a.n}.` : `${MENU[a.id].nama[0].toUpperCase() + MENU[a.id].nama.slice(1)}nya kurang ${a.n}.`; const l = $('isiPesan').querySelector(`[data-id=${a.id}]`); if (l) { l.classList.remove('kurang'); void l.offsetWidth; l.classList.add('kurang'); } return; }
  bunyi('bel'); ketik = ''; siap = false; kasirTotal(); };
// Panel kasir naik dari bawah; kamera menyisakan tempat untuk pembeli di atasnya.
function panel(html) { $('kasir').innerHTML = html; if (layar !== 'kasir') tampil('kasir'); segarkanPetunjuk(); v.keKasir(Math.min(0.75, $('kasir').offsetHeight / innerHeight)); }
const isiKasir = () => { v.tutup = Math.min(0.75, $('kasir').offsetHeight / innerHeight); v.arahkan(); };

function kasirTotal() {
  const p = w.pembeli; panel(`<h2>Berapa semuanya?</h2><ul class="nota">${p.pesanan.map((b) => `<li>${img(b.id)}<b>${b.n}</b><span>${MENU[b.id].nama}</span><span>${rp(MENU[b.id].harga)}${b.n > 1 ? ' <small>satunya</small>' : ''}</span></li>`).join('')}</ul>
  <div id="jawab"><span>Total</span><span id="angka" aria-live="polite"></span></div><div id="papan">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => `<button class="tbl" data-a="${n}">${n}</button>`).join('')}</div><div class="dua"><button class="tbl" data-a="h">Hapus</button><button class="tbl utama" data-a="ok">Cocokkan</button></div>`); tulisAngka();
}
function tulisAngka() { $('angka').innerHTML = `Rp<i>${ketik || '&nbsp;'}</i>.000`; $('kasir').querySelector('[data-a=ok]').disabled = !ketik; }
function tekan(a) {
  if (a === 'ok') { if (!ketik) return; if (w.jawabTotal(+ketik * 1000)) { bunyi('benar'); v.senang(); return kasirBayar(); } ketik = ''; bunyi('belum'); v.bingung(); return bantuTotal(); }
  bunyi('ketuk'); if (a === 'h') ketik = ketik.slice(0, -1); else if (ketik.length < 2 && (ketik || a !== '0')) ketik += a; tulisAngka();
}
// Bantuan: kali pertama hasil akhirnya dikosongkan, kali kedua ditunjukkan sampai selesai.
function bantuTotal() {
  const l = caraTotal(w.pembeli.pesanan), buka2 = w.salah > 1; panel(`<h2>Belum pas. Yuk, tambah satu-satu.</h2><ul class="cara">${l.map((x, i) => `<li>${img(x.id)}<span class="plus">+ ${rp(x.tambah)}</span>${i < l.length - 1 || buka2 ? `<b>${rp(x.jadi)}</b>` : '<b class="tanya">jadi berapa?</b>'}</li>`).join('')}</ul><button class="tbl utama" data-a="lagi">Coba lagi</button>`);
}
function kasirBayar() {
  const p = w.pembeli, satu = w.kelas === 1, nama = DATA[p.orang].nama;
  panel(`<h2>${satu ? `Ambil uang ${nama} yang pas` : 'Berapa kembaliannya?'}</h2><div class="info"><div>Total belanja <b>${rp(p.total)}</b></div>${satu ? '' : `<div>Uang ${nama} <span>${p.uang.map(kertasUang).join('')}</span></div>`}</div><div id="tangan"></div>
  <div class="jdl"><span>${satu ? 'Yang kamu ambil' : 'Yang kamu berikan'}</span><b id="jumlah"></b></div><div id="sumber">${satu ? p.uang.map((u, i) => uang(u, `data-i="${i}"`)).join('') : PECAHAN.map((u) => uang(u, 'data-i="-1"')).join('')}</div><button class="tbl utama" data-a="serah">${satu ? 'Sudah pas' : 'Beri kembalian'}</button>`); tulisTangan();
}
function tulisTangan() {
  $('tangan').innerHTML = w.tangan.length ? w.tangan.map((t, k) => uang(t.nilai, `data-k="${k}"`)).join('') : 'Ketuk uang di bawah untuk mengambilnya'; $('jumlah').textContent = rp(w.dipegang); $('kasir').querySelector('[data-a=serah]').disabled = !w.tangan.length;
  if (w.kelas === 1) $('sumber').querySelectorAll('.uang').forEach((b) => { b.disabled = w.tangan.some((t) => t.i === +b.dataset.i); }); isiKasir();
}
function bantuBayar() {
  const p = w.pembeli, d = w.dipegang, h = w.harusnya, buka2 = w.salah > 1;
  if (w.kelas === 1) return panel(`<h2>Belum pas.</h2><ul class="lapor"><li>Total belanja <b>${rp(h)}</b></li><li style="font:inherit;border-bottom:2px dashed var(--garis)">Yang kamu ambil <b>${rp(d)}</b></li><li>${d < h ? 'Kurang' : 'Kelebihan'} <b>${buka2 ? rp(Math.abs(h - d)) : 'berapa?'}</b></li></ul><button class="tbl utama" data-a="lagiBayar">Coba lagi</button>`);
  panel(`<h2>Belum pas. Hitung maju, yuk.</h2><p>Mulai dari total belanja, tambah terus sampai uang ${DATA[p.orang].nama}.</p><ul class="cara maju">${caraKembalian(p.total, w.dibayar).map((x) => `<li><b>${rp(x.dari)}</b><span class="plus">${buka2 ? `+ ${rp(x.tambah)}` : '+ berapa?'}</span><b>${rp(x.jadi)}</b></li>`).join('')}</ul>${buka2 ? '<p>Jumlahkan semua tambahannya. Itu kembaliannya.</p>' : ''}<button class="tbl utama" data-a="lagiBayar">Coba lagi</button>`);
}
function serah() {
  if (!w.tangan.length) return; if (!w.serahkan()) { bunyi('belum'); v.bingung(); return bantuBayar(); }
  const akhir = w.ke === SEHARI - 1; bunyi('laci'); nanti(250, () => bunyi('benar')); v.senang();
  if (akhir) { data.uang += w.masuk + w.tip; data.hari++; data.jalan = null; } else data.jalan = { ...w.catatan, ke: w.ke + 1 }; simpan(); // disimpan tiap pembeli, jadi aman kalau game tertutup
  panel(`<h2>Pas! Terima kasih.</h2><p>${w.pernahSalah ? `${rp(w.pembeli.total)} masuk ke laci.` : `Kamu langsung tepat. Dapat bonus teliti ${rp(TIP)}.`}</p>`); tampil('kasir');
  nanti(1700, () => { v.keMeja(); tampil('jeda'); w.berikutnya(); v.pulang(); if (w.tahap === 'tutup') nanti(1300, tutup); else nanti(700, panggil); });
}
function tutup() {
  bunyi('tutup'); $('judulTutup').textContent = `Hari ${w.hari} selesai!`; $('pujian').textContent = w.tepat === SEHARI ? 'Semua hitunganmu langsung tepat. Hebat!' : `${w.tepat} dari ${SEHARI} pembeli langsung tepat. Besok lebih banyak lagi, ya.`;
  $('lapor').innerHTML = `<li>Uang dari pembeli <b>${rp(w.masuk)}</b></li><li style="font:inherit;border-bottom:2px dashed var(--garis)">Bonus teliti <b>${rp(w.tip)}</b></li><li>Tabungan warung <span>${rp(data.uang)}</span></li>`; $('bBesok').textContent = `Buka warung hari ${data.hari}`; $('dTutup').showModal();
}
$('kasir').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; bangunkan(); const { a, k, i, u } = b.dataset;
  if (a === 'lagi') { bunyi('ketuk'); kasirTotal(); } else if (a === 'lagiBayar') { bunyi('ketuk'); w.tangan = []; kasirBayar(); } else if (a === 'serah') serah(); else if (a) tekan(a);
  else if (k !== undefined) { w.lepas(+k); bunyi('uang'); tulisTangan(); } else if (u && w.pegang(+u, +i)) { bunyi('uang'); tulisTangan(); }
});
addEventListener('keydown', (e) => { if (layar !== 'kasir' || w?.tahap !== 'total' || !$('papan')) return; if (/^\d$/.test(e.key)) tekan(e.key); else if (e.key === 'Backspace') tekan('h'); else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') tekan('ok'); });

// ---- tombol lain ----
const gambarBisu = () => { $('bBisu').innerHTML = SUARA + (data.bisu ? MATI : NYALA); $('bBisu').ariaLabel = data.bisu ? 'Nyalakan suara' : 'Matikan suara'; aturBisu(data.bisu); }; gambarBisu();
$('bBisu').onclick = () => { data.bisu = !data.bisu; simpan(); gambarBisu(); bangunkan(); bunyi('ketuk'); };
$('bPulang').onclick = () => { bunyi('ketuk'); keRumah(); }; $('bBuka').onclick = () => { bangunkan(); bunyi('ketuk'); buka(); };
$('bBesok').onclick = () => { $('dTutup').close(); buka(); }; $('bSelesai').onclick = () => { $('dTutup').close(); keRumah(); };
$('dKelas').addEventListener('cancel', (e) => e.preventDefault()); $('dTutup').addEventListener('cancel', (e) => e.preventDefault());
document.addEventListener('click', (e) => { const b = e.target.closest('[data-kelas]'); if (!b) return; const k = +b.dataset.kelas; bangunkan(); bunyi('ketuk'); if (k !== data.kelas) { data.kelas = k; data.jalan = null; simpan(); } $('dKelas').close(); keRumah(); });

// ---- putaran ----
const ukur = () => { v.ukuran(innerWidth, innerHeight); if (layar === 'kasir') isiKasir(); letakkan(); segarkanPetunjuk(); }; addEventListener('resize', ukur);
let lalu = 0, bunyiTuang = 0, cekPetunjuk = 0;
function putar(t) {
  requestAnimationFrame(putar); const dt = Math.min(0.05, (t - lalu) / 1000 || 0); lalu = t;
  if (layar === 'masak' && siap) {
    w.langkah(dt); diam += dt; if (pesanSementara > 0) pesanSementara -= dt;
    if (menuang) { if (!w.tuang(dt)) menuang = false; diam = 0; if ((bunyiTuang -= dt) <= 0) { bunyi('tuang'); bunyiTuang = 0.12; } }
    const m = w.wajan.filter((p) => p?.t >= MATANG).length; if (m > matangTadi) bunyi('matang'); matangTadi = m; if ((cekPetunjuk -= dt) <= 0) { cekPetunjuk = 0.15; segarkanPetunjuk(); }
  }
  const g = v.langkah(dt, w, menuang); if (sedangGerak && !g) { letakkan(); segarkanPetunjuk(); } sedangGerak = g;
}
keRumah(); v.kam = { luar: 1, kasir: 0 }; ukur(); requestAnimationFrame(putar);
globalThis.__uji = { v, data, get w() { return w; }, get layar() { return layar; }, get siap() { return siap; }, titik };
