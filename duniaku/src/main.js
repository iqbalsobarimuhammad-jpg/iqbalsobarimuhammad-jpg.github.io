// Alur aplikasi: rumah (daftar map) -> bikin -> main.
import { TIPE, KATEGORI, BANGUNAN, WARNA, NAMA_WARNA } from './blok.js';
import { Dunia, buatSel, bangunan, rapikanNama, LANGIT, LAGU } from './dunia.js';
import { CONTOH, buatContoh } from './contoh.js';
import { Permainan, LANGKAH, ISI_PETI } from './permainan.js';
import { Pandangan } from './gambar.js';
import { Bikin } from './bikin.js';
import { pasangSentuh, Stik, tahan } from './sentuh.js';
import { ikon, pasangIkon } from './ikon.js';
import { PanelAturan } from './panel-aturan.js';
import { PanelTokoh } from './panel-tokoh.js';
import { rapikanDompet, tambahKoin, saldo, Tabungan, BONUS_MENANG, BONUS_SOAL } from './dompet.js';
import { PanelSoal } from './panel-soal.js';
import { SEBUT } from './soal-inggris.js';
import { suara } from './bicara.js';
import { Bareng } from './bareng.js';
import { PanelAkun } from './panel-akun.js';
import { PanelOrtu } from './panel-ortu.js';
import { bisaAkun } from './akun.js';
import { diAplikasi } from './jala.js';
import * as simpan from './simpan.js';
import { warnaBenda } from './model.js';
import { bunyi, bangunkanSuara, gantiBisu } from './suara.js';
import { musik } from './musik.js';

const $ = (id) => document.getElementById(id);
const el = (tag, kelas, teks) => { const e = document.createElement(tag); if (kelas) e.className = kelas; if (teks !== undefined) e.textContent = teks; return e; };
const klik = (id, f) => $(id).addEventListener('click', f);
pasangIkon();

let layar = 'rumah', dunia = null, g = null, asal = 'rumah', t = 0, kotor = false, jamSimpan = 0;
const v = new Pandangan($('kanvas')), stik = new Stik($('stik')), tombol = new Set();
let lompat = false, naik = 0;
const kam = { yaw: 0, pitch: 0.42, jarak: 7, y: 0 };

// ---- pesan singkat ----
let jamPesan = 0;
function pesan(s, lama = 2200) { const e = $('pesan'); e.textContent = s; e.classList.add('ada'); clearTimeout(jamPesan); jamPesan = setTimeout(() => e.classList.remove('ada'), lama); }

// ---- soal ----
const panelSoal = new PanelSoal({ data: simpan.setelan.belajar, bunyi, foto: (k) => v.fotoKata(k), simpan: (d) => { simpan.setelan.belajar = d; simpan.simpanSetelan(); } });
function tanyaSoal(s) {
  const ini = g; if (!bareng.aktif) jeda = true; stik.lepas(); lompat = false; tombol.clear();
  panelSoal.buka((benar) => { if (g !== ini) return; jeda = false; if (g.selesai) return; if (benar) g.jawab(s); else g.batalJawab(); isiHud(); }, s.mapel);
}

// ---- pindah layar ----
function ke(l) {
  if (jamDompet) catatDompet(true);
  panelSoal.tutup();
  layar = l; document.body.dataset.layar = l; stik.lepas(); lompat = false; naik = 0; tombol.clear(); $('papanSapa').hidden = true; $('bSapa').hidden = !(l === 'main' && bareng.aktif); window.DuniaKuAndroid?.layarNyala(l === 'main' || l === 'bareng'); aturMusik();
}
// Halaman depan, karakter, dan ruang tunggu memakai lagu tema. Saat membangun, lagu map diputar lebih pelan.
function aturMusik() { const m = dunia && (layar === 'bikin' || layar === 'main'); musik.redam(1); musik.putar(m ? dunia.lagu : 'tema', layar === 'main' ? 0.5 : m ? 0.28 : 0.55); }

// ---- rumah ----
let duniaRumah = null;
function latarRumah() {
  clearTimeout(jamMenang); g = null; v.lepasPermainan(); v.geserLayar(0, 0); dunia = null; bikin.d = null; bikin.tutup();
  duniaRumah ||= buatContoh('parkour'); v.pasang(duniaRumah, false);
}
function bukaRumah() {
  latarRumah(); ke('rumah'); isiDaftar(); panelAkun.jadwal();
}
const isiKartu = () => JSON.stringify(simpan.daftarMap().map((m) => [m.id, m.nama, m.t, m.terbaik]));
let kartuLama = '';
function isiDaftar() {
  const w = $('daftar'), d = simpan.daftarMap(); w.replaceChildren(); kartuLama = isiKartu();
  $('kosong').hidden = d.length > 0;
  for (const m of d) {
    const k = el('article', 'kartu'), f = simpan.fotoMap(m.id);
    const img = el('div', 'foto'); if (f && f.startsWith('data:image/')) img.style.backgroundImage = `url("${f}")`;
    const isi = el('div', 'isi'), b = el('div', 'aksi');
    isi.append(el('h3', '', m.nama), el('p', '', m.terbaik ? `Rekor ${jam(m.terbaik)}` : 'Belum ada rekor'));
    const tb = (kelas, ik, teks, label, f2) => { const q = el('button', kelas); q.innerHTML = ikon(ik); if (teks) q.append(teks); q.setAttribute('aria-label', label); q.addEventListener('click', () => { bunyi('tombol'); f2(); }); b.append(q); };
    tb('tbl utama', 'main', 'Main', `Main ${m.nama}`, () => buka(m.id, mulaiMain));
    tb('tbl', 'ubah', 'Ubah', `Ubah ${m.nama}`, () => buka(m.id, mulaiBikin));
    tb('tbl bulat', 'lain', '', `Pilihan untuk ${m.nama}`, () => buka(m.id, (d2) => bukaPengaturan(d2)));
    isi.append(b); k.append(img, isi); w.append(k);
  }
}
function buka(id, f) { let d; try { d = simpan.bukaMap(id); } catch (e) { return pesan(e.message || 'Map tidak bisa dibuka'); } f(d); }
const jam = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;

// ---- map baru ----
let pilihan = CONTOH[0].id;
const namaOtomatis = () => { const ada = new Set(simpan.daftarMap().map((m) => m.nama)); let n = 1; while (ada.has(`Map ${n}`)) n++; return `Map ${n}`; };
klik('bBaru', () => {
  bunyi('tombol'); $('nama').value = namaOtomatis(); const w = $('dasar'); w.replaceChildren(); w.scrollTop = 0;
  for (const c of CONTOH) {
    const b = el('button', 'pilih'); b.type = 'button'; const i = el('img'); i.src = `gambar/${c.id}.jpg`; i.alt = ''; b.append(i, el('b', '', c.nama), el('span', '', c.ket)); b.setAttribute('aria-pressed', c.id === pilihan);
    b.addEventListener('click', () => { pilihan = c.id; bunyi('tombol'); w.querySelectorAll('button').forEach((q) => q.setAttribute('aria-pressed', q === b)); }); w.append(b);
  }
  $('dBaru').showModal(); $('bBuat').focus({ preventScroll: true }); $('dBaru').scrollTop = 0;
});
$('fBaru').addEventListener('submit', (e) => {
  e.preventDefault(); $('dBaru').close(); bunyi('cek');
  const d = buatContoh(pilihan); if (pilihan === 'padang') { const l = ['padang', 'pulau', 'inggris', 'angka', 'koin'], n = simpan.setelan.urutLagu || 0; d.lagu = l[n % l.length]; simpan.setelan.urutLagu = n + 1; simpan.simpanSetelan(); } // map kosong bergantian lagunya
  d.nama = rapikanNama($('nama').value || namaOtomatis()); mulaiBikin(d); kotor = true; simpanSekarang(true);
});

// ---- kode map ----
klik('bKode', () => { bunyi('tombol'); $('kode').value = ''; $('salahKode').textContent = ''; $('dKode').showModal(); });
$('fKode').addEventListener('submit', (e) => {
  e.preventDefault();
  let d; try { d = Dunia.dariKode($('kode').value); } catch (q) { $('salahKode').textContent = q.message; return; }
  $('dKode').close(); mulaiBikin(d); kotor = true; simpanSekarang(true); pesan(`"${d.nama}" sudah masuk`);
});

// ---- bikin ----
const bikin = new Bikin(v, { pesan, bunyi, berubah: () => { kotor = true; jamSimpan = 1.5; duniaBerubah = true; segarkanAlat(); } });
let duniaBerubah = false;
function mulaiBikin(d) {
  dunia = d; duniaBerubah = false; kotor = false; bikin.buka(d); ke('bikin'); $('namaMap').textContent = d.nama; segarkanAlat(); hitungAturan();
  if (!simpan.tetap) pesan('Penyimpanan diblokir: map hilang kalau halaman ditutup', 5000);
  else if (!simpan.setelan.petunjuk) { $('dPetunjuk').showModal(); simpan.setelan.petunjuk = 1; simpan.simpanSetelan(); }
}
function foto() {
  const k = bikin.kam, m = dunia.mulai(), tanda = v.tanda.visible, kisi = v.kisi.visible; v.tanda.visible = v.kisi.visible = false;
  v.arahkan(m.x, m.y + 1.5, m.z, m.rot * Math.PI / 2 + Math.PI + 0.6, 0.5, 24); const f = v.foto();
  v.tanda.visible = tanda; v.kisi.visible = kisi; v.arahkan(k.x, k.y, k.z, k.yaw, k.pitch, k.jarak); return f;
}
function simpanSekarang(denganFoto) {
  if (!dunia || !kotor) return true;
  const ok = simpan.simpanMap(dunia, denganFoto && layar === 'bikin' ? foto() : null, duniaBerubah ? { terbaik: null } : {});
  if (ok) { kotor = false; duniaBerubah = false; } else pesan('Gagal menyimpan: memori penuh. Hapus map yang tidak dipakai.', 5000);
  return ok;
}
klik('bKeluar', () => { bunyi('tombol'); kotor = true; const u = duniaBerubah; if (simpanSekarang(true) || !u) bukaRumah(); });
klik('bCoba', () => { kotor = true; simpanSekarang(true); mulaiMain(dunia, 'bikin'); });
klik('bUrung', () => bikin.urungkan()); klik('bUlang', () => bikin.ulangi());
klik('bAtur', () => { bunyi('tombol'); bukaPengaturan(dunia); });

for (const b of document.querySelectorAll('[data-alat]')) b.addEventListener('click', () => { bikin.alat = b.dataset.alat; bikin.batalSudut(); bunyi('tombol'); if (b.dataset.alat === 'warna') bukaWarna(true); segarkanAlat(); });
klik('bKotak', () => { bikin.modeKotak = !bikin.modeKotak; bikin.batalSudut(); bunyi('tombol'); segarkanAlat(); pesan(bikin.modeKotak ? 'Mode kotak: ketuk dua sudut untuk mengisi sekaligus' : 'Mode kotak mati'); });
function segarkanAlat() {
  document.querySelectorAll('[data-alat]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.alat === bikin.alat));
  $('bKotak').setAttribute('aria-pressed', bikin.modeKotak);
  $('bUrung').disabled = !bikin.mundur?.length; $('bUlang').disabled = !bikin.maju?.length;
  $('benda').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === String(bikin.benda)));
  $('bWarna').style.setProperty('--w', WARNA[bikin.warna] || 'conic-gradient(#f04438,#ffd02e,#35b24a,#2f74f2,#8a55ee,#f04438)');
}

// palet benda
const semua = [...TIPE.filter(Boolean).map((q) => ({ kunci: String(q.id), nama: q.nama, kat: q.kat, sel: [[0, 0, 0, buatSel(q.id, 0, q.id === 27 ? 1 : 0)]] })),
  ...Object.entries(BANGUNAN).map(([k, b]) => ({ kunci: k, nama: b.nama, kat: b.kat, sel: bangunan(k, 32, 0, 32, 0, 0) }))];
const gambarBenda = v.ikonBenda(semua);
let kategori = 'balok';
function isiPalet() {
  $('kategori').querySelectorAll('button').forEach((b) => b.setAttribute('aria-selected', b.dataset.k === kategori));
  const w = $('benda'); w.replaceChildren();
  for (const q of semua.filter((s) => s.kat === kategori)) {
    const b = el('button', 'item'); b.dataset.k = q.kunci; const i = el('img'); i.src = gambarBenda[q.kunci]; i.alt = ''; i.draggable = false; b.append(i, el('span', '', q.nama));
    b.addEventListener('click', () => { bikin.benda = BANGUNAN[q.kunci] ? q.kunci : +q.kunci; bikin.alat = 'taruh'; if (q.kat === 'alam' || q.kat === 'ajaib' || q.kat === 'istana') bikin.warna = 0; bikin.batalSudut(); bunyi('tombol'); segarkanAlat(); }); w.append(b);
  }
  w.scrollLeft = 0; if (bikin) segarkanAlat();
}
for (const k of KATEGORI) { const b = el('button', '', k.nama); b.dataset.k = k.id; b.setAttribute('role', 'tab'); b.addEventListener('click', () => { kategori = k.id; bunyi('tombol'); isiPalet(); }); $('kategori').append(b); }
isiPalet();

// warna
function bukaWarna(y) { $('warna').hidden = !y; $('bWarna').setAttribute('aria-expanded', y); }
WARNA.forEach((w, i) => {
  const b = el('button', i ? '' : 'asli', i ? undefined : 'Asli'); if (w) b.style.background = w; b.setAttribute('aria-label', `Warna ${NAMA_WARNA[i]}`);
  b.addEventListener('click', () => { bikin.warna = i; bunyi('warna'); bukaWarna(false); segarkanAlat(); }); $('warna').append(b);
});
klik('bWarna', () => { bunyi('tombol'); bukaWarna($('warna').hidden); });

// ---- aturan ----
const panelAturan = new PanelAturan({ gambar: (id) => gambarBenda[id], bunyi, berubah: () => { bikin.berubah(); hitungAturan(); } });
function hitungAturan() { const n = dunia?.aturan.length || 0; $('nAturan').textContent = n; $('nAturan').hidden = !n; }
klik('bAturan', () => { bunyi('tombol'); bikin.batalSudut(); bukaWarna(false); panelAturan.buka(dunia); });
klik('tutupAturan', () => $('dAturan').close());

// ---- karakter ----
// Dompet: koin dari semua permainan, ditukar aksesoris di layar Karakter. Tiap HP punya nama acak sendiri supaya koinnya bisa digabung di akun.
let dompet = rapikanDompet(simpan.setelan.dompet), tabungan = new Tabungan(), jamDompet = 0;
if (!/^[a-z0-9]{1,6}$/.test(simpan.setelan.hp || '')) { simpan.setelan.hp = Math.random().toString(36).slice(2, 6) || 'hp1'; simpan.simpanSetelan(); }
function tampilSaldo() { $('saldoRumah').textContent = saldo(dompet); $('bToko').setAttribute('aria-label', `Toko aksesoris. Koinmu ${saldo(dompet)}`); }
function catatDompet(segera) { clearTimeout(jamDompet); const f = () => { jamDompet = 0; simpan.setelan.dompet = dompet; simpan.simpanSetelan(); }; if (segera) f(); else jamDompet = setTimeout(f, 800); }
function pasangDompet(d) { dompet = rapikanDompet(d); catatDompet(true); tampilSaldo(); }
function dapatKoin(n) { const m = tabungan.isi(n); if (!m) return; dompet = tambahKoin(dompet, simpan.setelan.hp, m); catatDompet(false); tampilSaldo(); }
tampilSaldo();
const panelTokoh = new PanelTokoh(v, { bunyi, simpan: (d) => { simpan.setelan.tokoh = d; simpan.simpanSetelan(); }, dompet: () => dompet, pasangDompet });
panelTokoh.muat(simpan.setelan.tokoh);
let putarTokoh = 0.35;
const bukaTokoh = (tab) => { bunyi('tombol'); putarTokoh = 0.35; ke('tokoh'); panelTokoh.buka(tab); aturGeser(); };
klik('bTokoh', () => bukaTokoh('rambut')); klik('bToko', () => bukaTokoh('topeng'));
klik('selesaiTokoh', () => { bunyi('cek'); panelTokoh.lepasCoba(); bukaRumah(); });
function aturGeser() {
  if (layar !== 'tokoh') return; const k = $('panelTokoh').getBoundingClientRect();
  if (innerWidth > innerHeight) v.geserLayar(k.width / 2, 0); else v.geserLayar(0, k.height / 2);
}

// ---- pengaturan map ----
let diatur = null;
function bukaPengaturan(d) {
  diatur = d; $('namaUbah').value = d.nama; $('salin').textContent = 'Salin kode map'; $('kodeKeluar').hidden = true;
  for (const k of ['langit', 'lagu']) $(k).querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === d[k])); $('dMap').showModal();
}
for (const l of LANGIT) { const b = el('button', 'pilih', l[0].toUpperCase() + l.slice(1)); b.type = 'button'; b.dataset.k = l; b.addEventListener('click', () => { diatur.langit = l; bunyi('tombol'); $('langit').querySelectorAll('button').forEach((q) => q.setAttribute('aria-pressed', q === b)); if (diatur === dunia) v.aturLangit(l); }); $('langit').append(b); }
for (const [k, nama] of Object.entries(LAGU)) { const b = el('button', 'pilih', nama); b.type = 'button'; b.dataset.k = k; b.addEventListener('click', () => { diatur.lagu = k; bunyi('tombol'); $('lagu').querySelectorAll('button').forEach((q) => q.setAttribute('aria-pressed', q === b)); musik.putar(k, 0.5); }); $('lagu').append(b); }
$('fMap').addEventListener('submit', (e) => { e.preventDefault(); $('dMap').close(); });
$('dMap').addEventListener('close', () => {
  aturMusik();
  if (!diatur) return; const d = diatur; diatur = null; d.nama = rapikanNama($('namaUbah').value || d.nama);
  if (!simpan.simpanMap(d)) pesan('Gagal menyimpan: memori penuh'); if (d === dunia) $('namaMap').textContent = d.nama; else isiDaftar(); panelAkun.jadwal();
});
klik('salin', async () => {
  const k = diatur.keKode(), w = $('kodeKeluar');
  try { if (window.DuniaKuAndroid) window.DuniaKuAndroid.salin(k); else await navigator.clipboard.writeText(k); $('salin').textContent = 'Kode tersalin'; } catch { w.hidden = false; w.value = k; w.focus(); w.select(); $('salin').textContent = 'Salin teks di bawah ini'; }
});
klik('gandakan', () => { const d = Dunia.dariData(diatur.keData()); d.nama = rapikanNama(`${d.nama.slice(0, 16)} salinan`); const f = simpan.fotoMap(diatur.id); if (simpan.simpanMap(d, f)) pesan(`"${d.nama}" dibuat`); else pesan('Gagal: memori penuh'); $('dMap').close(); });
klik('hapusMap', () => { $('tanyaHapus').textContent = `Hapus "${diatur.nama}"? Map ini tidak bisa dikembalikan.`; $('dHapus').showModal(); });
klik('tidakHapus', () => $('dHapus').close());
klik('yaHapus', () => { const id = diatur.id; diatur = null; $('dHapus').close(); $('dMap').close(); if (id) simpan.hapusMap(id); kotor = false; bunyi('hapus'); if (layar === 'rumah') { isiDaftar(); panelAkun.jadwal(); } else bukaRumah(); });
klik('lihatPetunjuk', () => { $('dMap').close(); $('dPetunjuk').showModal(); });
klik('tutupPetunjuk', () => $('dPetunjuk').close());

// ---- main ----
let sisa = 0, lalu = { x: 0, y: 0, z: 0 }, jeda = false, jamMenang = 0;
function mulaiMain(d, dari = 'rumah', opsi = undefined) {
  bikin.tutup(); dunia = d; asal = dari; jeda = false; clearTimeout(jamMenang); v.lepasPermainan(); v.pasang(d, true);
  g = new Permainan(d, kabar, opsi); v.pasangPermainan(g); sisa = 0; lalu = { x: g.p.x, y: g.p.y, z: g.p.z }; tabungan = new Tabungan(); $('bPukul').hidden = !v.tokoh.userData.bersenjata;
  Object.assign(kam, { yaw: g.p.arah + Math.PI, pitch: 0.42, y: g.p.y }); $('tulisan').classList.remove('ada'); ke('main'); isiHud(); bunyi('cek');
  if (g.hewan.length || g.soal.some((s) => s.mapel === 'ing')) suara.siapkan();
  if (!g.adaTujuan) pesan('Jelajah bebas: map ini belum punya Finish', 3000);
  return g;
}
function kabar(j, x) {
  const p = g.p; bunyi(j);
  if (j === 'koin') dapatKoin(1); else if (j === 'peti') dapatKoin(ISI_PETI); else if (j === 'gerbang') dapatKoin(BONUS_SOAL);
  if (j === 'koin') { v.percik(x.x, x.y, x.z, ['#ffc400', '#fff3b0'], 8, 2.4); isiHud(); }
  if (j === 'koinLain') { v.percik(x.x, x.y, x.z, ['#ffc400', '#fff3b0'], 5, 1.6); isiHud(); }
  if (j === 'hud') isiHud();
  if (j === 'soal') tanyaSoal(x);
  if (j === 'hewan') { const [k, a] = SEBUT[x.t]; tulisan(`${k} = ${a}`); suara.ucap(k); }
  if (j === 'gerbang') for (const k of x.isi) v.percik(k.x, k.y + 1, k.z, ['#ffd02e', '#ffffff', warnaBenda(x.mapel === 'ing' ? 55 : 53, x.w)], 10, 3);
  if (j === 'peti' || j === 'petiLain') { v.percik(x.isi[0].x, x.isi[0].y + 0.6, x.isi[0].z, ['#ffc400', '#fff3b0', warnaBenda(x.mapel === 'ing' ? 56 : 54, x.w)], 22, 3.6); isiHud(); if (j === 'peti') pesan(`Dapat ${ISI_PETI} koin!`); }
  if (j === 'cek') { v.percik(x.x, x.y + 1, x.z, ['#35b24a', '#ffffff', '#ffd02e'], 18, 3); pesan('Checkpoint!'); }
  if (j === 'injak' || j === 'injakLain') v.percik(x.x, x.y + 0.4, x.z, ['#8a55ee', '#ffffff'], 14, 3);
  if (j === 'pantul') v.percik(p.x, p.y, p.z, '#ff7ac0', 8, 2);
  if (j === 'cebur') v.percik(p.x, p.y + 0.8, p.z, ['#bfe8ff', '#62c8ff'], 12, 2.6);
  if (j === 'kalah') { v.percik(p.x, Math.max(0, p.y) + 0.7, p.z, x === 'lava' ? ['#ff6a1a', '#ffd02e'] : x === 'jatuh' ? ['#bfe8ff', '#ffffff'] : ['#ff5a4f', '#f2b98a', '#2b4d9e'], 22, 3.4); navigator.vibrate?.(60); }
  if (j === 'muncul') { lalu = { x: p.x, y: p.y, z: p.z }; kam.y = p.y; }
  if (j === 'menang') {
    if (g.waktu > 15) dapatKoin(BONUS_MENANG); // map yang langsung finish tidak dapat hadiah
    for (let i = 0; i < 4; i++) v.percik(p.x, p.y + 1.6, p.z, ['#ffd02e', '#f04438', '#2f74f2', '#35b24a', '#ff7ac0'], 22, 4.5);
    if (bareng.aktif) return akhiri(null);
    const rekor = dunia.id && g.waktu < g.batas && simpan.catatRekor(dunia.id, g.waktu);
    $('hWaktu').textContent = jam(g.waktu); $('hKoin').textContent = `${g.dapat}/${g.total}`; $('hSoal').textContent = g.bintang; $('kotakSoal').hidden = !g.soal.length; $('kotakSoal').parentElement.classList.toggle('empat', g.soal.length > 0); $('hJatuh').textContent = g.jatuh; $('hRekor').hidden = !rekor;
    akhiri('dMenang');
  }
  if (j === 'tamat' && bareng.aktif) return akhiri(null);
  if (j === 'tamat') { $('kKoin').textContent = g.total ? `Koin terkumpul ${g.dapat} dari ${g.total}.` : 'Ayo coba sekali lagi.'; if (tabungan.masuk) $('kKoin').textContent += ` ${tabungan.masuk} koin sudah masuk dompetmu.`; akhiri('dKalah'); }
  if (j === 'pesan') tulisan(x);
  if (j === 'kunci') pesan('Pintu ini masih terkunci');
  if (j === 'buka') for (const k of g.pintu) if (k.w === x) v.percik(k.x, k.y + 1.2, k.z, ['#ffd02e', '#ffffff'], 14, 3);
  if (j === 'ajaib') g.ajaib.filter((k) => k.w === x).slice(0, 14).forEach((k) => v.percik(k.x, k.y + 0.8, k.z, ['#ffffff', warnaBenda(49, x)], 5, 2.4));
  if (j === 'tombol' || j === 'tombolLain') v.percik(x.x, x.y + 0.3, x.z, warnaBenda(48, x.w), 6, 1.8);
  if (j === 'runtuh') v.percik(x.x, x.y + 0.5, x.z, warnaBenda(50, x.w), 8, 1.8);
  if (j === 'pindah') { lalu = { x: p.x, y: p.y, z: p.z }; kam.y = p.y; v.percik(p.x, p.y + 0.8, p.z, ['#ffffff', '#62c8ff'], 18, 3); }
  if (j === 'kuat') { v.percik(p.x, p.y + 0.8, p.z, x === 'cepat' ? ['#1fc4b0', '#ffffff'] : ['#ff7ac0', '#ffffff'], 18, 3); pesan(x === 'cepat' ? 'Lari super cepat!' : 'Lompat super tinggi!'); }
}
function akhiri(dialog) {
  for (const id of ['hDompet', 'hDompetB']) { $(id).textContent = `+${tabungan.masuk} koin masuk dompet. Sekarang ${saldo(dompet)}.`; $(id).hidden = !tabungan.masuk; }
  const ini = g; clearTimeout(jamMenang); panelSoal.tutup(); jeda = false;
  jamMenang = setTimeout(() => { if (g === ini && layar === 'main') { jeda = true; if ($('dJeda').open) $('dJeda').close(); if (dialog) $(dialog).showModal(); else bareng.hasil(g); } }, 1400);
}
let jamTulisan = 0;
function tulisan(s) { const e = $('tulisan'); e.textContent = s; e.classList.add('ada'); clearTimeout(jamTulisan); jamTulisan = setTimeout(() => e.classList.remove('ada'), 2600 + s.length * 45); }
function isiHud() { $('nKoin').textContent = `${g.dapat}/${g.total}`; $('hudKoin').hidden = !g.total; $('nSoal').textContent = g.bintang; $('hudSoal').hidden = !g.soal.length; }
function jedakan() { if (layar !== 'main' || jeda || g.selesai) return; if (bareng.aktif) { stik.lepas(); lompat = false; return bareng.jeda(); } jeda = true; stik.lepas(); lompat = false; $('dJeda').showModal(); }
klik('bJeda', () => { bunyi('tombol'); jedakan(); });
klik('lanjut', () => $('dJeda').close()); $('dJeda').addEventListener('close', () => { jeda = false; });
const ulangiMain = () => mulaiMain(dunia, asal);
const keluarMain = () => { clearTimeout(jamMenang); if (asal === 'bikin') { g = null; v.lepasPermainan(); v.pasang(dunia, false); bikin.tampil(); ke('bikin'); } else bukaRumah(); };
const ubahMain = () => { g = null; v.lepasPermainan(); if (asal === 'bikin') keluarMain(); else mulaiBikin(dunia); };
for (const [a, d] of [['ulangJeda', 'dJeda'], ['ulangMenang', 'dMenang'], ['ulangKalah', 'dKalah']]) klik(a, () => { $(d).close(); ulangiMain(); });
for (const [a, d] of [['keluarJeda', 'dJeda'], ['keluarMenang', 'dMenang'], ['keluarKalah', 'dKalah']]) klik(a, () => { $(d).close(); bunyi('tombol'); if (asal === 'bikin') { bukaRumah(); } else keluarMain(); });
for (const [a, d] of [['ubahJeda', 'dJeda'], ['ubahMenang', 'dMenang'], ['ubahKalah', 'dKalah']]) klik(a, () => { $(d).close(); bunyi('tombol'); ubahMain(); });
for (const d of ['dMenang', 'dKalah']) $(d).addEventListener('cancel', (e) => e.preventDefault());

const segarkanBisu = () => document.querySelectorAll('.bBisu').forEach((b) => { b.innerHTML = ikon(simpan.setelan.bisu ? 'bisu' : 'suara'); b.setAttribute('aria-label', simpan.setelan.bisu ? 'Nyalakan suara' : 'Matikan suara'); });
document.querySelectorAll('.bBisu').forEach((b) => b.addEventListener('click', () => { gantiBisu(); segarkanBisu(); musik.segarkan(); bunyi('tombol'); })); segarkanBisu();
const segarkanMusik = () => document.querySelectorAll('.bMusik').forEach((b) => { const m = simpan.setelan.tanpaMusik; b.innerHTML = ikon(m ? 'tanpaMusik' : 'musik'); if (b.dataset.teks) b.append(m ? 'Nyalakan musik' : 'Matikan musik'); b.setAttribute('aria-label', m ? 'Nyalakan musik' : 'Matikan musik'); });
document.querySelectorAll('.bMusik').forEach((b) => b.addEventListener('click', () => { musik.ganti(); segarkanMusik(); bunyi('tombol'); })); segarkanMusik();

// ---- kendali ----
pasangSentuh($('kanvas'), {
  geser(dx, dy) { if (layar === 'bikin') bikin.geser(dx, dy); else if (layar === 'tokoh') putarTokoh += dx * 0.012; else if (layar === 'main') { kam.yaw -= dx * 0.007; kam.pitch = Math.max(-0.25, Math.min(1.35, kam.pitch + dy * 0.005)); } },
  cubit(f) { if (layar === 'bikin') bikin.cubit(f); else if (layar === 'main') kam.jarak = Math.max(3, Math.min(14, kam.jarak * f)); },
  geser2(dx, dy) { if (layar === 'bikin') bikin.geser2(dx, dy); },
  ketuk(x, y, j) { if (layar === 'bikin') { if (!$('warna').hidden) return bukaWarna(false); bikin.ketuk(x, y, j); } },
  arah(x, y) { if (layar === 'bikin') bikin.arah(x, y); },
});
tahan($('bLompat'), (y) => { lompat = y; }); $('bPukul').addEventListener('pointerdown', (e) => { e.preventDefault(); pukul(); });
tahan($('bNaik'), (y) => { naik = y ? 1 : 0; }); tahan($('bTurun'), (y) => { naik = y ? -1 : 0; });
// Browser baru mengizinkan suara setelah layar disentuh; aplikasi Android boleh langsung.
for (const e of ['pointerdown', 'pointerup', 'click', 'keydown']) addEventListener(e, bangunkanSuara, true); bangunkanSuara();
addEventListener('keydown', (e) => {
  if (e.target.closest?.('input,textarea') || document.querySelector('dialog[open]')) return;
  if ((e.ctrlKey || e.metaKey) && layar === 'bikin') { const k = e.key.toLowerCase(); if (k === 'z' || k === 'y') { e.preventDefault(); if (k === 'y' || e.shiftKey) bikin.ulangi(); else bikin.urungkan(); } return; }
  if (e.key === 'Escape' && layar === 'main') return jedakan();
  if ((layar === 'bikin' || layar === 'main') && (e.code.startsWith('Arrow') || e.code === 'Space')) e.preventDefault();
  if (e.code === 'KeyF' && !e.repeat) pukul();
  tombol.add(e.code);
});
addEventListener('keyup', (e) => tombol.delete(e.code)); addEventListener('blur', () => tombol.clear());
function pukul() { if (layar === 'main' && !(jeda && !bareng.aktif) && v.tokoh.userData.bersenjata && !document.querySelector('dialog[open]')) g.pukul(); }
function arahInput() {
  const a = (...k) => (k.some((q) => tombol.has(q)) ? 1 : 0);
  let x = stik.x + a('KeyD', 'ArrowRight') - a('KeyA', 'ArrowLeft'), y = stik.y + a('KeyW', 'ArrowUp') - a('KeyS', 'ArrowDown');
  const j = Math.hypot(x, y); if (j > 1) { x /= j; y /= j; } return { x, y, naik: naik + a('KeyE', 'Space') - a('KeyQ', 'ShiftLeft') };
}
addEventListener('resize', () => { v.ukuran(); aturGeser(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (jamDompet) catatDompet(true); if (layar === 'bikin') simpanSekarang(); if (!bareng.aktif) jedakan(); } });
addEventListener('pagehide', () => { if (jamDompet) catatDompet(true); if (layar === 'bikin') simpanSekarang(); });

// ---- putaran utama ----
let akhir = performance.now();
function bingkai(kini) {
  requestAnimationFrame(bingkai);
  const dt = Math.min(0.1, (kini - akhir) / 1000); akhir = kini; t += dt;
  const inp = arahInput();
  bareng.detak(dt);
  if (layar === 'rumah' || layar === 'bareng') v.arahkan(29, 5, 30, t * 0.06 + 0.5, 0.42, innerWidth < innerHeight ? 58 : 44);
  else if (layar === 'tokoh') { v.arahkan(13.5, 3.95, 54.5, 0, 0.12, innerWidth > innerHeight ? 3.7 : 4.3); v.pose(t, 13.5, 3.1, 54.5, putarTokoh); }
  else if (layar === 'bikin') { bikin.gambar(dt, inp, inp.naik); if (kotor && (jamSimpan -= dt) <= 0) simpanSekarang(); }
  else if (layar === 'main') {
    const p = g.p, s = Math.sin(kam.yaw), c = Math.cos(kam.yaw);
    if (!jeda || bareng.aktif) { // main bareng tidak pernah berhenti, cuma pemain di HP ini yang diam
      if (bareng.aktif && document.querySelector('dialog[open]')) inp.x = inp.y = 0;
      const masuk = { x: inp.x * c - inp.y * s, z: -inp.x * s - inp.y * c, lompat: lompat || tombol.has('Space') };
      for (sisa = Math.min(0.1, sisa + dt); sisa >= LANGKAH; sisa -= LANGKAH) { lalu = { x: p.x, y: p.y, z: p.z }; g.langkah(masuk); }
      if (p.mati <= 0) kam.yaw -= inp.x * dt * 1.1; // kamera ikut menoleh saat berbelok
    }
    const a = sisa / LANGKAH, pos = { x: lalu.x + (p.x - lalu.x) * a, y: lalu.y + (p.y - lalu.y) * a, z: lalu.z + (p.z - lalu.z) * a };
    const b = pos.y - kam.y; kam.y = p.diTanah && Math.abs(b) < 1 ? kam.y + b * Math.min(1, 16 * dt) : pos.y; pos.y = kam.y;
    v.gambarPermainan(t, jeda && !bareng.aktif ? 0 : dt, pos);
    const jr = v.arahkan(pos.x, pos.y + 1.7, pos.z, kam.yaw, kam.pitch, kam.jarak, true); v.tokoh.visible = jr > 1.1 && !v.kedip;
    const sisaWaktu = g.batas - g.waktu, w = $('nWaktu'); w.textContent = Number.isFinite(sisaWaktu) ? `Sisa ${Math.max(0, Math.ceil(sisaWaktu))}` : jam(g.waktu); w.classList.toggle('mepet', sisaWaktu < 10);
    const k = p.cepat > 0 ? `Cepat ${Math.ceil(p.cepat)}` : p.tinggi > 0 ? `Tinggi ${Math.ceil(p.tinggi)}` : ''; $('hudKuat').hidden = !k; if (k) $('hudKuat').textContent = k;
    if (!jeda && (p.cepat > 0 || p.dorong > 0) && Math.random() < dt * 40) v.percik(pos.x, pos.y + 0.3, pos.z, ['#1fc4b0', '#ffffff'], 1, 0.6);
  }
  if (layar === 'main') musik.redam(panelSoal.terbuka ? 0.35 : g.selesai || document.querySelector('dialog[open]') ? 0.5 : 1);
  v.gambar(t, dt);
}
const bareng = new Bareng({ v, pesan, bunyi, ke, bukaRumah, mulaiMain, simpan, jam, latar: latarRumah, segarkanHud: isiHud, tokoh: () => panelTokoh.data });
// Tombol kembali di Android. Mengembalikan false kalau sudah di halaman depan (aplikasi boleh ditutup).
window.__kembali = () => {
  const d = [...document.querySelectorAll('dialog[open]')].at(-1);
  if (d) { if (!['dMenang', 'dKalah', 'dHasil', 'dIzin'].includes(d.id)) d.close(); return true; }
  if (layar === 'main') jedakan(); else if (layar === 'bikin') $('bKeluar').click(); else if (layar === 'tokoh') $('selesaiTokoh').click(); else if (layar === 'bareng') bareng.mundur(); else return false;
  return true;
};
function pakaiBelajar(d) { panelSoal.muat(d); simpan.setelan.belajar = panelSoal.pel.data; simpan.simpanSetelan(); }
const panelAkun = new PanelAkun({ pakaiBelajar, pakaiDompet: (d) => { pasangDompet(d); panelTokoh.muat(panelTokoh.data); simpan.setelan.tokoh = panelTokoh.data; simpan.simpanSetelan(); }, simpan, pesan, bunyi, diRumah: () => layar === 'rumah', segarkan: () => { if (layar === 'rumah' && kartuLama !== isiKartu()) isiDaftar(); },
  pakaiProfil: (p) => { if (p?.dompet) pasangDompet(p.dompet); if (p?.tokoh) { panelTokoh.muat(p.tokoh); simpan.setelan.tokoh = panelTokoh.data; } if (typeof p?.panggilan === 'string') simpan.setelan.panggilan = p.panggilan.slice(0, 12); if (p?.belajar) pakaiBelajar({ ...p.belajar, u: panelSoal.pel.data.u }); else simpan.simpanSetelan(); } });
// Aplikasi Android tidak membuka situs lain, jadi di sana alamatnya ditulis saja.
if (diAplikasi) for (const e of document.querySelectorAll('.privasi')) e.textContent = 'Kebijakan privasi: iqbalsobarimuhammad-jpg.github.io/duniaku/privasi.html';
new PanelOrtu({ bunyi, pel: () => panelSoal.pel, simpan: () => panelSoal.simpan(panelSoal.pel.data), akun: () => ({ bisa: bisaAkun, masuk: panelAkun.akun.masukkah }), bukaAkun: () => $('bAkun').click(), tutup: () => panelAkun.jadwal() });
setInterval(() => { if (layar === 'bikin') panelAkun.jadwal(0); }, 90_000); // map yang lama dibangun ikut tersimpan sebelum selesai
bukaRumah(); $('muat').remove(); requestAnimationFrame(bingkai);
// Untuk penguji otomatis
window.__uji = { get dompet() { return dompet; }, pasangDompet, v, musik, panelSoal, bareng, panelAkun, buatContoh, panelTokoh, bikin, kam, simpan, get g() { return g; }, get dunia() { return dunia; }, get layar() { return layar; } };
