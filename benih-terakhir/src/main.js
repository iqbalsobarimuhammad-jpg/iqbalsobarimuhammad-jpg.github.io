// Alur permainan: judul, main, layar-layar, dan pergantian hari.
import { TANAMAN, ALAT, URUT_ALAT, TENAGA_PENUH, TARGET_PANGAN, MISI, BENIH_AWAL, RAMUAN, KENYANG_PENUH, LAPAR, RUANGAN, MASAKAN, AIR_MASAK, LAMA_MASAK, ALAT_TEMPA, TINGKAT_MAKS, TEMPA, PETAK_TINGKAT, AIR_TINGKAT, RUTE, RAWAT, TIPIS, SESAK, ORANG, PANGAN_BANGUN, UDARA_BANGUN, MAKAN_ORANG, BARANG, HEWANI, HEWAN, IKAN, IKAN_PENUH, PAKAN, PAKAN_PENUH, SAYANG, JARAK, MEMUTAR, BAKAR_PENUH, LAJU, HIJAU_PENUH, BIJIH, ROBOT } from './data.js';
import * as P from './permainan.js';
import * as S from './simpan.js';
import { Pandangan } from './gambar.js';
import { geoAlat, geoHasil, geoMasakan, geoLogam, geoDrone, geoPerintis, geoRobot, buatHewan, buatAstronot } from './model.js';
import * as W from './penumpang.js';
import * as T from './ternak.js';
import { KISAH, SUARA } from './kisah.js';
import { Sabuk } from './sabuk.js';
import { Tamat } from './tamat.js';
import { BENDA, BANGUN, petakDi, pusatPetak, geser, lega, bendaAktif, aturDenah, aturBijih, diLuar, tinggi, BENGKEL, tanahKosong, TANAH, TERAS, BUKIT } from './ruang.js';
import * as L from './luar.js';
import * as R from './robot.js';
import { Pembuka } from './pembuka.js';
import { arah, pasangStik, pasangKetik, tahan, lepasSemua } from './kendali.js';
import { bunyi, bangunkanSuara, terapkan, ganti, keadaanLagu } from './suara.js';

const $ = (id) => document.getElementById(id), aman = (t) => String(t).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`), angka = (n) => Math.round(n).toLocaleString('id-ID');
const X = '<svg viewBox="0 0 24 24" stroke="#2b2440" stroke-width="2.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>', KOIN = '<i class="koin"></i>';
const MENIT_PER_DETIK = 60 / 38, LARI = 3.7;

const pandang = new Pandangan($('kanvas'));
const IKON = { alat: {}, hasil: {}, masakan: {}, tingkat: {}, sudut: {}, rupa: [], orang: {}, hewan: {} };
for (const a of URUT_ALAT) IKON.alat[a] = pandang.ikon(geoAlat(a), IKON.sudut[a] = { putar: ['tangan', 'penyiram', 'benih'].includes(a) ? 0 : -0.7, miring: [0.25, a === 'penyiram' ? -1.1 : a === 'cangkul' || a === 'palu' ? 0.9 : a === 'sabit' ? 1.2 : -0.35] });
for (const id in TANAMAN) IKON.hasil[id] = pandang.ikon(geoHasil(id), { kaku: id === 'bayam' });
for (const id in HEWANI) IKON.hasil[id] = pandang.ikon(geoHasil(id), { miring: id === 'telur' || id === 'susu' ? [0.35, -0.6] : [0.2, 0.35] });
for (const id in MASAKAN) IKON.masakan[id] = pandang.ikon(geoMasakan(id), { miring: [0.5, -0.3] }); IKON.drone = pandang.ikon(geoDrone(), { miring: [0.35, -0.5] }); IKON.logam = pandang.ikon(geoLogam(), { miring: [0.6, -0.4] });

let k = P.baru({ benih: 12 }), slot = 0, mode = 'judul', sibuk = false, tekan = false, jedaAksi = 0, info = {}, langkah = 0, memanen = false;
const orang = { x: -1, z: 3.2, arah: 0, laju: 0 };

// ---- kabar singkat ----
let kabarAkhir = '', kabarWaktu = 0;
function kabar(t, bagus) { if (t === kabarAkhir && performance.now() - kabarWaktu < 1500) return; kabarAkhir = t; kabarWaktu = performance.now(); const d = document.createElement('div'); d.textContent = t; if (bagus) d.className = 'bagus'; const w = $('kabar'); w.append(d); while (w.children.length > 2) w.firstChild.remove(); setTimeout(() => d.remove(), bagus ? 3200 : 2300); }
function apung(x, y, z, html) { const v = pandang.fokus.clone().set(x, y, z).project(pandang.kam), d = document.createElement('div'); d.className = 'apung'; d.innerHTML = html; d.style.transform = `translate(${(v.x + 1) / 2 * innerWidth}px,${(1 - v.y) / 2 * innerHeight}px) translate(-50%,-50%)`; document.body.append(d); setTimeout(() => d.remove(), 1050); }
function misiSelesai(m) { if (!m) return; bunyi('misi'); kabar(`Misi selesai: ${m.judul}. +10 kredit`, true); $('misi').classList.remove('baru'); void $('misi').offsetWidth; $('misi').classList.add('baru'); }

// ---- tampilan atas ----
let hudAkhir = '';
function hud() {
  const m = P.misiKini(k), kunci = [k.hari, P.jam(k.menit), k.tenaga, Math.ceil(k.kenyang), k.kredit, k.air, k.alat, k.benihPilih, JSON.stringify(k.benih), m?.judul, m?.ada].join('|'); if (kunci === hudAkhir) return; hudAkhir = kunci;
  $('hari').textContent = `Hari ${P.tanggal(k.hari)}, tahun ${P.tahun(k.hari)}`; $('musim').textContent = P.namaMusim(k).nama + (P.hujan(k) ? ', hujan' : ''); $('jam').textContent = P.jam(k.menit);
  $('tenaga').firstChild.style.width = k.tenaga / TENAGA_PENUH * 100 + '%'; $('tenaga').className = 'bar' + (k.tenaga < 15 ? ' kritis' : k.tenaga < 40 ? ' tipis' : ''); $('tenagaN').textContent = Math.round(k.tenaga);
  $('kenyang').firstChild.style.width = k.kenyang / KENYANG_PENUH * 100 + '%'; $('kenyang').className = 'bar' + (k.kenyang < LAPAR ? ' kritis' : ''); $('kenyangN').textContent = Math.ceil(k.kenyang);
  $('udara').firstChild.style.width = k.udara + '%'; $('udara').className = 'bar' + ['', ' tipis', ' kritis'][P.tingkatUdara(k.udara)]; $('udaraN').textContent = Math.round(k.udara); document.body.dataset.udara = P.tingkatUdara(k.udara);
  $('kredit').lastElementChild.textContent = angka(k.kredit); $('misi').hidden = !m; if (m) $('misi').innerHTML = `<b>${aman(m.judul)}<em>${angka(m.ada)}/${angka(m.target)}</em></b><span>${m.ket}</span>`;
  const total = P.jumlah(k.benih);
  $('bilah').innerHTML = URUT_ALAT.map((a) => `<button class="slot${a === k.alat ? ' pilih' : ''}" data-alat="${a}" aria-label="${ALAT[a].nama}" aria-pressed="${a === k.alat}"><img src="${IKON.alat[a]}" alt="">${k.tingkat[a] > 1 ? `<i>${'<b></b>'.repeat(k.tingkat[a])}</i>` : ''}${a === 'penyiram' ? `<small class="${k.air ? '' : 'habis'}">${k.air}</small>` : a === 'benih' ? `<small class="${total ? '' : 'habis'}">${total}</small>` : ''}</button>`).join('');
  const b = Object.keys(k.benih); $('benihku').hidden = k.alat !== 'benih' || !b.length; $('benihku').innerHTML = b.map((id) => `<button class="slot${id === k.benihPilih ? ' pilih' : ''}" data-benih="${id}" aria-label="Benih ${TANAMAN[id].nama}"><img src="${IKON.hasil[id]}" alt=""><small>${k.benih[id]}</small></button>`).join('');
}
// Mengetuk alat yang sedang dipegang menyimpannya lagi ke ransel.
function pilihAlat(a) { if (k.alat === a) { if (a === 'tangan') return; a = 'tangan'; } k.alat = a; bunyi('tombol'); kabar(a === 'tangan' ? 'Alat disimpan. Tanganmu kosong.' : ALAT[a].nama); }
$('bilah').addEventListener('pointerdown', (e) => { const a = e.target.closest('[data-alat]')?.dataset.alat; if (a) { e.preventDefault(); pilihAlat(a); } });
$('benihku').addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-benih]')?.dataset.benih; if (b) { e.preventDefault(); k.benihPilih = b; bunyi('tombol'); kabar(`Benih ${TANAMAN[b].nama}, ${TANAMAN[b].hari} hari, ${TANAMAN[b].buah} buah${!P.cocok(b, k.hari) ? '. Tidak tahan di wilayah ini' : P.sempat(b, k.hari) ? '' : '. Tidak sempat panen di musim ini'}`); } });
const alatBerikut = (n = 1) => pilihAlat(URUT_ALAT[(URUT_ALAT.indexOf(k.alat) + n + URUT_ALAT.length) % URUT_ALAT.length]);
$('ganti').addEventListener('pointerdown', (e) => { e.preventDefault(); alatBerikut(); });

// Ketukan hanya sah kalau jarinya juga turun di layar itu. Tanpa ini, jari yang masih menempel di tombol aksi ikut menekan layar yang baru muncul.
const jariSah = (el) => { let turun = false; el.addEventListener('pointerdown', () => { turun = true; }, true); el.addEventListener('click', (e) => { if (e.detail && !turun) { e.stopImmediatePropagation(); e.preventDefault(); } }, true); return () => { turun = false; }; };

// ---- layar bertumpuk: hanya yang teratas menerima sentuhan ----
const tumpuk = [];
function buka(html, on = {}, { kelas = '', wajib = false } = {}) {
  lepasSemua(); tekan = false; const l = document.createElement('div'); l.className = 'lapis'; l.innerHTML = `<div class="panel ${kelas}" role="dialog" aria-modal="true">${html}</div>`; const asal = document.activeElement;
  for (const s of tumpuk) s.l.inert = true; const o = { l, wajib, asal, tutup: on.tutup }; tumpuk.push(o); $('lapisan').append(l); bunyi('buka'); jariSah(l);
  l.addEventListener('click', (e) => { if (e.target === l && !wajib) return tutup(); const t = e.target.closest('[data-k]'); if (!t || t.disabled) return; if (t.dataset.k === 'tutup') return tutup(); on[t.dataset.k]?.(t.dataset.v, t); });
  l.querySelector('[autofocus],.utama,button')?.focus({ preventScroll: true }); return o;
}
function tutup(diam) { const o = tumpuk.pop(); if (!o) return; o.l.remove(); const a = tumpuk.at(-1); if (a) a.l.inert = false; if (o.asal?.isConnected) o.asal.focus({ preventScroll: true }); else document.activeElement?.blur?.(); if (!diam) bunyi('tutup'); o.tutup?.(); }
const kepala = (j, kr) => `<header><h2>${j}</h2>${kr ? `<span class="kr">${KOIN}${angka(k.kredit)}</span>` : ''}<button class="tutup" data-k="tutup" aria-label="Tutup">${X}</button></header>`;
// Layar yang isinya berubah setelah ditekan: gambar ulang di tempat, posisi gulir dan fokus dijaga
function hidup(isi, on, op) { const o = buka(isi(), {}, op), p = o.l.firstElementChild, ulang = () => { const g = p.querySelector('.isi')?.scrollTop, f = document.activeElement?.dataset, kf = f?.k ? `[data-k="${f.k}"][data-v="${f.v}"]` : null; p.innerHTML = isi(); p.style.animation = 'none'; const q = p.querySelector('.isi'); if (q) q.scrollTop = g; (kf && p.querySelector(kf + ':not(:disabled)') || p.querySelector('.tutup'))?.focus({ preventScroll: true }); }; p.addEventListener('click', (e) => { const t = e.target.closest('[data-k]'); if (t && !t.disabled && on[t.dataset.k]) { on[t.dataset.k](t.dataset.v, t); ulang(); } }); }

let tabLab = 'gabung', pilihA = null, pilihB = null;
function layarLab() {
  pilihA = pilihB = null; const G = (id) => `<img src="${IKON.hasil[id]}" alt="">`, nama = (id) => TANAMAN[id].nama, wadah = (id, n) => `<button class="wadah" data-k="kosongkan" data-v="${n}" aria-label="${id ? `Batalkan ${nama(id)}` : 'Wadah kosong'}">${id ? `${G(id)}<span>${nama(id)}</span>` : '<b>?</b><span>pilih benih</span>'}</button>`;
  const gabung = () => {
    if (k.sintesa) return `<div class="sel">${wadah(k.sintesa.a, 'x')}<i>+</i>${wadah(k.sintesa.b, 'x')}<i>=</i><div class="wadah hasil"><b class="proses">...</b><span>besok pagi</span></div></div><p>Sel ${nama(k.sintesa.a).toLowerCase()} dan ${nama(k.sintesa.b).toLowerCase()} sedang dilebur. Tidurlah, hasilnya keluar besok pagi.</p>${catatanGen()}`;
    const dua = pilihA && pilihB, i = dua ? P.kabarPasangan(k, pilihA, pilihB) : null, daya = dua ? P.dayaSintesa(pilihA, pilihB) : 0, b = Object.entries(k.benih);
    return `<div class="sel">${wadah(pilihA, 'a')}<i>+</i>${wadah(pilihB, 'b')}<i>=</i><div class="wadah hasil">${i?.jadi ? `${G(i.jadi)}<span>${Math.round(i.peluang * 100)}%</span>` : `<b>?</b><span>${!i ? 'hasil' : i.baru ? 'belum dicoba' : i.buntu ? 'tidak cocok' : Math.round(i.peluang * 100) + '%'}</span>`}</div></div>
<div class="pilih">${b.map(([id, n]) => { const sisa = n - (pilihA === id) - (pilihB === id); return `<button class="keping" data-k="isi" data-v="${id}" ${sisa < 1 || dua || pilihA === id || pilihB === id ? 'disabled' : ''}>${G(id)}${nama(id)} ${sisa}</button>`; }).join('') || '<p>Kamu tidak punya benih. Ambil dulu dari hasil panen.</p>'}</div>
<button class="tbl utama" data-k="mulai" ${dua ? '' : 'disabled'}>${dua ? `Lebur dua benih ini, ${daya} kredit` : 'Pilih dua benih berbeda'}</button><p>${i?.buntu ? 'Pasangan ini pernah gagal total. Selnya menolak bersatu.' : 'Kedua benih habis dipakai, berhasil ataupun gagal. Tiap percobaan menambah data dan menaikkan peluang berikutnya.'}</p>${catatanGen()}`;
  };
  const catatanGen = () => `<h3>Data gen dari Bumi</h3>${Object.keys(TANAMAN).filter((id) => !BENIH_AWAL[id]).map((id) => { const kenal = k.gen.kenal.includes(id), r = RAMUAN.find((q) => q.jadi === id), tahu = k.gen.jadi[P.pasangan(r.a, r.b)]; return `<div class="baris gen${kenal ? '' : ' gelap'}">${G(id)}<div><b>${kenal ? nama(id) : 'Belum dikenal'}</b><span>${tahu ? `${nama(r.a)} + ${nama(r.b)}. ` : r.petunjuk + ' '}${kenal ? `${TANAMAN[id].hari} hari. ${TANAMAN[id].ket}` : ''}</span></div></div>`; }).join('')}`;
  const ambil = () => { const h = Object.entries(k.hasil).filter(([id]) => TANAMAN[id]); return `<p>Satu buah dikorbankan untuk bijinya. Tidak ada toko benih di sini, jadi sisihkan sebagian sebelum menyetor.</p>${h.map(([id, n]) => `<div class="baris">${G(id)}<div><b>${nama(id)} x${n}</b><span>1 buah jadi ${TANAMAN[id].biji} benih. Punya ${k.benih[id] || 0} benih.</span></div><button class="tbl utama" data-k="ambil" data-v="${id}">Ambil benih</button></div>`).join('') || '<p><b>Belum ada hasil panen di tasmu.</b></p>'}`; };
  hidup(() => kepala('Lab Benih', true) + `<div class="tab"><button data-k="tab" data-v="gabung" aria-pressed="${tabLab === 'gabung'}">Gabungkan</button><button data-k="tab" data-v="ambil" aria-pressed="${tabLab === 'ambil'}">Ambil benih</button></div><div class="isi">${tabLab === 'gabung' ? gabung() : ambil()}</div>`, {
    tab: (v) => { tabLab = v; bunyi('tombol'); }, isi: (id) => { if (!pilihA) pilihA = id; else if (!pilihB) pilihB = id; bunyi('tombol'); }, kosongkan: (n) => { if (n === 'a') { pilihA = pilihB; pilihB = null; } if (n === 'b') pilihB = null; },
    mulai: () => { const r = P.mulaiSintesa(k, pilihA, pilihB); if (r.gagal) { bunyi('gagal'); return kabar(r.gagal); } bunyi('lebur'); pilihA = pilihB = null; simpan(false); misiSelesai(r.misi); }, ambil: (id) => { const r = P.ambilBenih(k, id); if (r.gagal) return; bunyi('ambil'); kabar(`+${r.n} benih ${nama(id)}`, true); misiSelesai(r.misi); },
  });
}
function layarBank() {
  const kirim = (n) => (id) => { const r = P.setor(k, id, n); if (r.gagal) return; bunyi('setor'); misiSelesai(r.misi); };
  hidup(() => { const h = Object.entries(k.hasil), s = Object.entries(k.setoran), nilai = s.reduce((a, [id, n]) => a + BARANG[id].jual * n, 0); return kepala('Bank Pangan') + `<div class="isi"><p>Makanan yang disetor disimpan untuk membangunkan penumpang. Kreditnya masuk besok pagi. Sisakan untuk kamu makan dan untuk benih.</p>${h.map(([id, n]) => `<div class="baris"><img src="${IKON.hasil[id]}" alt=""><div><b>${BARANG[id].nama} x${n}</b><span>${BARANG[id].jual} kredit per buah</span></div><div class="beli"><button class="tbl" data-k="satu" data-v="${id}">Setor 1</button><button class="tbl utama" data-k="semua" data-v="${id}">Semua</button></div></div>`).join('') || '<p><b>Tasmu belum berisi hasil panen.</b></p>'}${s.length ? `<div class="rinci total"><span>Disetor hari ini: ${s.map(([id, n]) => `${n} ${BARANG[id].nama.toLowerCase()}`).join(', ')}</span><b>+${angka(nilai)}</b></div>` : ''}</div>`; }, { satu: kirim(1), semua: kirim(1e6) });
}
const CERITA = {
  teras: 'Tempatnya sudah dipatok, papannya sudah ditumpuk. Tinggal dibangun. Tempat duduk pertama di planet ini.',
  dapur: 'Hantaman batu merobek pipa dan kabel di balik pintu ini. Strukturnya masih utuh, jadi masih bisa diselamatkan.',
  bengkel: 'Meja tempanya terbalik dan landasan drone penyok. Kalau hidup lagi, alatmu bisa ditingkatkan.',
  beku: 'Pendinginnya masih menyala dari baterai cadangan, jadi mereka selamat. Tapi lampu, pintu, dan alat pembangunnya mati.',
  kandang: 'Pagar dan lampunya hancur. Tapi peti pendingin di dalamnya masih berdengung. Isinya embrio ternak dari Bumi.',
  kolam: 'Baknya retak dan airnya hampir habis. Di dasarnya masih ada yang bergerak.',
  anjungan: 'Ruang kemudi di hidung kapal. Semua layarnya gelap sejak hantaman. Dari sinilah kapal ini diarahkan.',
  oksigen: 'Mesin udaranya terlepas dari dudukan. Sejak itu udara kapal cuma diisi oleh tanamanmu.',
};
function layarPerbaiki(id) {
  const R = RUANGAN[id], b = (img, a, ada, butuh) => `<div class="rinci"><span>${img}${a}</span><b class="${ada >= butuh ? 'cukup' : 'kurang'}">${angka(ada)} / ${butuh}</b></div>`, syarat = R.syarat && !k.ruang[R.syarat], bisa = !syarat && k.logam >= R.logam && k.kredit >= R.kredit;
  buka(kepala(id === 'teras' ? 'Bangun teras' : `${R.nama} yang rusak`) + `<div class="isi"><p>${CERITA[id]}</p>${b(`<img src="${IKON.logam}" alt="">`, 'Logam', k.logam, R.logam)}${b(KOIN + '&nbsp; ', 'Kredit', k.kredit, R.kredit)}<p>${syarat ? `Mesin sebesar ini butuh alat dari ${RUANGAN[R.syarat].nama.toLowerCase()}. Perbaiki itu dulu.` : k.logam < R.logam ? id === 'teras' ? 'Logam didapat dari batu bijih di sekitar sini. Pukul pakai Palu.' : (k.ruang.bengkel ? 'Logam didapat dari puing di kebun, atau kirim drone di bengkel.' : 'Logam didapat dari puing di kebun. Hancurkan pakai Palu.') : k.kredit < R.kredit ? 'Kredit didapat dari menyetor hasil panen ke Bank Pangan.' : 'Bahannya sudah lengkap.'}</p><button class="tbl utama" data-k="ya" ${bisa ? '' : 'disabled'}>${id === 'teras' ? 'Bangun' : 'Perbaiki'} ${R.nama.toLowerCase()}</button></div>`, { ya: () => { tutup(true); perbaiki(id); } }, { kelas: 'kecil' });
}
async function perbaiki(id) {
  const r = P.perbaiki(k, id); if (r.gagal) return kabar(r.gagal); sibuk = true; lepasSemua(); tekan = false; $('gelap').classList.add('ya'); await tunggu(600);
  for (let i = 0; i < 3; i++) { bunyi('palu'); await tunggu(330); } bunyi('sabit'); await tunggu(500); bunyi('temuan'); tataDenah(); pandang.aturRuang(k.ruang); Object.assign(orang, id === 'teras' ? { x: TERAS.x, z: TERAS.z + 2.4, arah: Math.PI, laju: 0 } : id === 'dapur' ? { x: 9.6, z: -4.1, arah: Math.PI / 2, laju: 0 } : id === 'bengkel' ? { x: -9.7, z: 4.3, arah: -Math.PI / 2, laju: 0 } : id === 'oksigen' ? { x: 9.7, z: 4.3, arah: Math.PI / 2, laju: 0 } : id === 'beku' ? { x: 18.9, z: -4.1, arah: Math.PI / 2, laju: 0 } : id === 'anjungan' ? { x: 27.8, z: -4.1, arah: Math.PI / 2, laju: 0 } : { x: id === 'kandang' ? -4.2 : 4.2, z: 8.2, arah: 0, laju: 0 }); loncatKamera(); simpan(false); cekPesan(); await tunggu(400); $('gelap').classList.remove('ya'); await tunggu(500); sibuk = false; misiSelesai(r.misi);
  if (id === 'bengkel') return bicara(['Lampunya hidup. Meja tempanya juga masih kuat.', 'Di sini cangkul, sabit, dan penyirammu bisa ditingkatkan. Sekali ayun kena tiga petak, nanti sembilan.', `Puing di kebun akan habis, ${k.nama}. Untung drone pemulung ini masih bisa terbang.`, 'Kirim sekarang, besok pagi dia pulang membawa logam. Makin jauh rutenya, makin besar risikonya pulang kosong.']).then(kabarRobot);
  if (id === 'teras') return bicara(L.KATA_TERAS);
  if (id === 'anjungan') return bicara(['Layarnya hidup. Aku bisa melihat keluar lagi, {n}.', 'Kursi merah itu milik kapten. Pohon jeruk di pojok juga. Entah siapa yang menyiramnya selama ini.', 'Radionya berkedip. Ada pesan yang menunggu. Dengarkan dulu sebelum menyentuh kemudi.']);
  if (id === 'kandang') return bicara(['Rumputnya masih mau tumbuh. Selamat datang di kandang terakhir umat manusia.', 'Di inkubator ada embrio ayam dan kambing dari Bumi. Hangatkan beberapa hari, dan mereka menetas.', 'Ternak makan tiap malam. Isi tempat pakannya dengan hasil kebun. Bayam sisa pun mereka mau.', 'Mereka juga ikut bernapas, {n}. Dan elus mereka tiap hari. Ternak yang disayang memberi hasil dua kali lipat.']);
  if (id === 'kolam') return bicara(['Airnya penuh lagi. Dan lihat, lima ekor nila. Mereka bertahan di dasar selama ini.', 'Kalau diberi makan, mereka berkembang biak sendiri. Pakannya diambil dari tempat yang sama dengan kandang.', 'Mau menangkap? Berdiri di tepi kolam dan tekan Pancing. Tunggu, lalu Tarik tepat saat pelampungnya tenggelam.', 'Air kotor dari kolam ini menjadi pupuk. Makin banyak ikannya, makin cepat kebunmu tumbuh. Tapi sisakan induknya.']);
  if (id === 'beku') return bicara(['Lampunya menyala. Lihat, {n}. Mereka semua masih di sini.', 'Tiga kapsul di belakang itu awak yang paling kita butuhkan. Sari mengurus tanaman, Bima mengurus mesin, Laras dokter kita.', 'Kita cuma sanggup membangunkan satu per satu. Setiap orang yang bangun butuh makan dan udara.', 'Siapa yang pertama, itu keputusanmu.']);
  if (id === 'oksigen') return bicara(['Dengar itu? Kipasnya berputar lagi.', 'Mesin ini menyerap napasmu dan mengembalikannya ke kebun. Setiap tanaman sekarang menghasilkan udara lebih banyak.', 'Sisa reaksinya jadi air bersih. Tiap pagi masuk ke tangki kapal.', `Tapi saringannya kotor sekali, ${k.nama}. Rawat dulu di mesinnya. Makin bersih, makin kuat kerjanya.`]);
  await bicara(['Listriknya masuk. Kompornya masih mau menyala.', `Bahan mentah cuma mengganjal perut, ${k.nama}. Kalau dimasak, tubuhmu menyerap jauh lebih banyak.`, 'Tiap masak butuh sedikit air kapal. Coba kompornya.', 'Pintu di ujung dapur ini menuju ruang tidur beku. Yang itu masih terkunci.']);
}
const desimal = (n) => String(Math.round(n * 10) / 10).replace('.', ',');
function layarUdara() {
  hidup(() => { const u = P.hitungUdara(k), b = (a, n, c = '') => `<div class="rinci"><span>${a}</span><b class="${c}">${n}</b></div>`; return kepala('Mesin udara') + `<div class="isi">${b('Saringan bersih', k.saring + '%', k.saring < 40 ? 'kurang' : '')}<div class="bar terang"><i style="width:${k.saring}%"></i></div>${Object.entries(RAWAT).map(([id, c]) => { const h = P.halanganRawat(k, id); return `<div class="baris dua-kolom"><div><b>${c.nama}</b><span>${c.air ? `${c.air} air kapal, punya ${k.tandon}. Bersih +${c.tambah}%` : `${c.logam} logam, punya ${k.logam}. Bersih penuh`}</span></div><button class="tbl utama" data-k="rawat" data-v="${id}" ${h ? 'disabled' : ''}>${h || c.nama.split(' ')[0]}</button></div>`; }).join('')}${b('Udara kapal sekarang', Math.round(k.udara) + '%')}${b(`${u.tanaman} tanaman hidup`, '+' + desimal(u.dariTanaman), 'cukup')}${b('Mesin', '+' + desimal(u.mesin), 'cukup')}${b(u.orang > 1 ? `Napas ${u.orang} orang` : 'Napasmu semalam', '-' + desimal(u.napas - u.ternak), 'kurang')}${u.luar ? b('Udara dari luar', '+' + u.luar, 'cukup') : ''}${u.ternak ? b('Napas ternak', '-' + desimal(u.ternak), 'kurang') : ''}<div class="rinci total"><span>Besok pagi</span><b>${Math.round(u.besok)}%</b></div>${b('Air tambahan besok pagi', '+' + u.air)}</div>`; }, {
    rawat: (id) => { const r = P.rawat(k, id); if (r.gagal) { bunyi('gagal'); return kabar(r.gagal); } bunyi('saring'); pandang.hambur(13.45, 0.7, 3.8, ['#ffffff', '#bfeaff', '#d9d3c8'], 16); simpan(false); kabar(`Saringan ${k.saring}% bersih`, true); misiSelesai(r.misi); },
  });
}
const HATI_SVG = (isi) => `<svg viewBox="0 0 24 24"><path d="M12 21C5 15 2 11.5 2 7.8 2 4.8 4.3 3 6.7 3 9 3 11 4.3 12 6.2 13 4.3 15 3 17.3 3 19.7 3 22 4.8 22 7.8 22 11.5 19 15 12 21z" fill="#d8c7a6"/><path d="M12 21C5 15 2 11.5 2 7.8 2 4.8 4.3 3 6.7 3 9 3 11 4.3 12 6.2 13 4.3 15 3 17.3 3 19.7 3 22 4.8 22 7.8 22 11.5 19 15 12 21z" fill="#e8473f" style="clip-path:inset(0 ${100 - isi}% 0 0)"/></svg>`;
const bantuan = (id, t) => { const o = ORANG[id]; return id === 'sari' ? `Menyiram ${o.siram[t]} tanaman tiap pagi, memakai air kapal.` : id === 'bima' ? `Merawat saringan supaya lebih awet, dan drone pulang membawa +${o.logam[t]} logam.` : `Memasak bubur nutrisi tiap pagi, kenyang +${o.sarapan[t]}.`; };
function layarKapsul(id) {
  const o = ORANG[id]; if (k.penumpang[id]) return bicara([`Kapsul ${o.nama} sudah kosong. Orangnya sedang berjalan-jalan di kapal.`]);
  const butuh = PANGAN_BANGUN[P.jumlahOrang(k)], h = P.halanganBangun(k, id), u = P.hitungUdara(k), b = (a, ada, perlu) => `<div class="rinci"><span>${a}</span><b class="${ada >= perlu ? 'cukup' : 'kurang'}">${angka(Math.floor(ada))} / ${angka(perlu)}</b></div>`;
  buka(kepala(o.nama) + `<div class="isi"><div class="orang"><img src="${wajah(id)}" alt=""><div><b>${o.kerja}</b><p>${W.KATA[id].kapsul} <b>${bantuan(id, 0)}</b></p></div></div>${b('Pangan di Bank', k.pangan, butuh)}${b('Udara kapal', k.udara, UDARA_BANGUN)}<p>${o.nama} akan makan ${MAKAN_ORANG} pangan sehari. Napas kapal jadi ${desimal(u.napas + (u.napas - u.ternak) / u.orang)} semalam, kebunmu menghasilkan ${desimal(u.dariTanaman + u.mesin)}.</p><button class="tbl utama" data-k="ya" ${h ? 'disabled' : ''}>${h || `Bangunkan ${o.nama}`}</button></div>`, { ya: () => { tutup(true); bangunkan(id); } });
}
async function bangunkan(id) {
  const r = P.bangunkan(k, id), o = ORANG[id]; if (r.gagal) return kabar(r.gagal); sibuk = true; lepasSemua(); tekan = false; bunyi('kapsul'); for (let i = 0; i < 4; i++) { pandang.hambur(o.x, 0.6 + i * 0.4, -5, ['#ffffff', '#dff4ff', '#bfeaff'], 14, 0.7); await tunggu(260); } $('gelap').classList.add('ya'); await tunggu(600);
  aturWarga(); const w = warga.find((x) => x.id === id); Object.assign(w, { x: o.x, z: -4.6, arah: 0, di: 'tidur_' + id, jalur: [], laju: 0 }); Object.assign(orang, { x: o.x + 0.1, z: -3.1, arah: Math.PI, laju: 0 }); loncatKamera(); simpan(false); bunyi('temuan'); await tunggu(500); $('gelap').classList.remove('ya'); await tunggu(500); sibuk = false;
  for (const [siapa, t] of W.KATA[id].bangun) await bicara([t], siapa); simpan(false); misiSelesai(r.misi);
}
function layarOrang(id) {
  const o = ORANG[id], w = warga.find((x) => x.id === id); W.langkah(w, k.menit, 0, orang, true); orang.arah = Math.atan2(w.x - orang.x, w.z - orang.z);
  hidup(() => { const q = k.penumpang[id], t = P.akrab(k, id), sudah = q.hadiah === k.hari, barang = [...Object.keys(k.masakan).map((b) => [b, MASAKAN[b].nama, IKON.masakan[b], k.masakan[b]]), ...Object.keys(k.hasil).map((b) => [b, BARANG[b].nama, IKON.hasil[b], k.hasil[b]])];
    return kepala(o.nama) + `<div class="isi"><div class="orang"><img src="${wajah(id)}" alt=""><div><b>${o.kerja}, ${['baru kenal', 'teman', 'akrab'][t]}</b><div class="hati" role="img" aria-label="Keakraban ${Math.round(q.hati)} dari 100">${[0, 1, 2, 3, 4].map((i) => HATI_SVG(Math.min(100, Math.max(0, (q.hati - i * 20) * 5)))).join('')}</div><p>${bantuan(id, t)}</p></div></div><button class="tbl utama" data-k="ngobrol">Ngobrol</button><p>${sudah ? `Hari ini ${o.nama} sudah kamu beri sesuatu.` : barang.length ? 'Beri sesuatu dari tas, sekali sehari:' : 'Tasmu kosong. Hasil kebun atau masakan bisa jadi hadiah.'}</p>${sudah ? '' : `<div class="pilih">${barang.map(([b, n, g, jml]) => `<button class="keping" data-k="beri" data-v="${b}"><img src="${g}" alt="">${n} x${jml}</button>`).join('')}</div>`}</div>`; }, {
    ngobrol: () => { const r = P.ngobrol(k, id), K = W.KATA[id], t = K[['baru', 'teman', 'akrab'][r.akrab]]; setTimeout(async () => { tutup(true); if (r.baru) hati(w); await bicara(r.cerita !== null ? K.cerita[r.cerita] : !r.baru ? [K.lagi] : k.pangan <= 0 ? [K.lapar] : k.mendarat && k.hari % 2 ? [K.planet[(k.hari >> 1) % K.planet.length]] : [t[(k.hari + id.length) % t.length]], id); if (r.cerita !== null) { kabar(`Kamu dan ${o.nama} makin dekat`, true); simpan(false); } }); },
    beri: (b) => { const r = P.beri(k, id, b); if (r.gagal) { bunyi('gagal'); return kabar(r.gagal); } setTimeout(async () => { tutup(true); bunyi('hati'); hati(w, r.suka ? 3 : 1); await bicara([W.KATA[id][r.suka ? 'suka' : 'biasa']], id); }); },
  });
}
const hati = (w, n = 1) => { for (let i = 0; i < n; i++) setTimeout(() => apung(w.x + (i - (n - 1) / 2) * 0.35, tinggi(w.x, w.z) + 1.7, w.z, HATI_SVG(100)), i * 140); };
// ---- robot teman ----
let teman = null; const legaRobot = (x, z) => lega(x, z), aturTeman = () => { teman = k.robot ? R.taruhRobot(orang, legaRobot) : null; };
const bicaraUrut = async (isi) => { for (const [siapa, t] of isi) await bicara([t], siapa); };
function majuTeman(dt) {
  R.langkahRobot(teman, dt, orang, (sini, x, z) => P.kerjaRobot(k, sini === 'luar', (i) => { const q = pusatPetak(i); return Math.hypot(q.x - x, q.z - z); }), (i) => {
    const r = P.robotKerjakan(k, i), q = pusatPetak(i); if (!r) return false; teman.aksi = r.aksi; bunyi(r.aksi === 'siram' ? 'tetes' : r.aksi === 'panen' ? 'panen' : r.aksi === 'cangkul' ? 'cangkul' : 'sabit'); pandang.ladang(k); if (r.aksi !== 'siram') pandang.hambur(q.x, q.y + 0.25, q.z, WARNA[r.aksi === 'bersih' ? 'sabit' : r.aksi], 8);
    if (r.dapat) apung(q.x, q.y + 0.9, q.z, `<img src="${IKON.hasil[r.dapat]}" alt="">+${r.n}`); if (r.logam) apung(q.x, q.y + 0.9, q.z, `<img src="${IKON.logam}" alt="">+${r.logam}`); misiSelesai(r.misi); if (!k.robot.baterai) kabar(`Baterai ${k.robot.nama} habis. Besok pagi penuh lagi.`); return true;
  });
}
const kabarRobot = async () => { k.hitung.robotKabar = 1; await bicara(['Satu lagi, {n}. Di bengkel ada yang berkedip pelan di balik kain, dekat landasan drone.', 'Bukan punyaku. Coba kamu periksa.']); };
async function periksaRobot() {
  if (!k.hitung.robotTemu) { k.hitung.robotTemu = 1; await bicara(R.KATA_TEMU); } const B = ROBOT[1], h = P.halanganRobot(k);
  const o = buka(kepala('Robot kecil yang rusak') + `<div class="isi"><div class="orang"><img src="${IKON.robot ||= pandang.ikon(geoRobot(1), { miring: [0.12, 0.35] })}" alt=""><div><p>Kalau hidup lagi, dia mengikutimu dan menyiram ${B.baterai} tanaman kering sehari.</p></div></div>${butuhRobot(B)}<input id="namaRobot" maxlength="12" placeholder="Embun" aria-label="Nama robot" autocomplete="off" spellcheck="false"><button class="tbl utama" data-k="ya" ${h ? 'disabled' : ''}>${h || 'Perbaiki'}</button></div>`, { ya: () => { const nama = o.l.querySelector('input').value; tutup(true); hidupkanRobot(nama); } }, { kelas: 'kecil' });
}
const butuhRobot = (B) => `<div class="rinci"><span>Logam</span><b>${k.logam} / ${B.logam}</b></div><div class="rinci"><span>Kredit</span><b>${angka(k.kredit)} / ${angka(B.kredit)}</b></div>`;
async function hidupkanRobot(nama) {
  const r = P.rakitRobot(k, nama); if (r.gagal) return kabar(r.gagal); sibuk = true; lepasSemua(); tekan = false; $('gelap').classList.add('ya'); await tunggu(560); for (let i = 0; i < 2; i++) { bunyi('palu'); await tunggu(320); }
  tataDenah(); Object.assign(orang, { x: -14.9, z: 5.25, arah: -Math.PI / 2, laju: 0 }); teman = { ...R.taruhRobot(orang), x: R.DOK.x + 0.45, z: R.DOK.z, arah: Math.PI / 2 }; loncatKamera(); $('gelap').classList.remove('ya'); bunyi('bip'); pandang.hambur(teman.x, 0.9, teman.z, ['#8ff0e0', '#ffd34d', '#ffffff'], 20); await tunggu(700); sibuk = false; simpan(false); await bicaraUrut(R.KATA_BANGUN);
}
function layarRobot() {
  orang.arah = Math.atan2(teman.x - orang.x, teman.z - orang.z); teman.arah = orang.arah + Math.PI; bunyi('bip'); const diBengkel = orang.x < BENGKEL.x1 && orang.z > BENGKEL.z0 && orang.z < BENGKEL.z1;
  hidup(() => { const r = k.robot, B = ROBOT[r.tingkat], N = ROBOT[r.tingkat + 1], h = P.halanganRobot(k); return kepala(aman(r.nama)) + `<div class="isi"><div class="orang"><img src="${wajah('robot')}" alt=""><div><b>Tingkat ${r.tingkat}</b><p>${B.ket}. Baterai ${r.baterai} dari ${B.baterai} petak.</p><div class="bar" style="background:var(--kertas2)"><i style="width:${r.baterai / B.baterai * 100}%"></i></div></div></div><button class="tbl utama" data-k="ngobrol">Ngobrol</button><button class="tbl" data-k="tugas" aria-pressed="${r.kerja}">${r.kerja ? 'Tugas: bantu di kebun' : 'Tugas: ikut saja'}</button>${N ? `<p><b>Tingkat ${r.tingkat + 1}:</b> ${N.ket.toLowerCase()}, ${N.baterai} petak sehari. Butuh ${N.logam} logam dan ${N.kredit} kredit.</p><button class="tbl" data-k="naik" ${h || !diBengkel ? 'disabled' : ''}>${diBengkel ? h || 'Tingkatkan' : 'Ajak ke bengkel untuk ditingkatkan'}</button>` : ''}</div>`; }, {
    ngobrol: () => { const q = P.ngobrolRobot(k, R.KATA_ROBOT); setTimeout(async () => { tutup(true); if (q.baru) { bunyi('hati'); hati(teman, 1); } if (q.ke !== null) { await bicaraUrut(R.KATA_ROBOT[q.ke].isi); simpan(false); } else await bicara([q.baru ? R.KATA_BIASA[k.hari % R.KATA_BIASA.length] : R.KATA_LAGI[k.hari % 2]], 'robot'); }); },
    tugas: () => { k.robot.kerja = !k.robot.kerja; teman.ke = null; bunyi('bip'); }, naik: () => { const r = P.rakitRobot(k); if (r.gagal) { bunyi('gagal'); return kabar(r.gagal); } bunyi('tempa'); pandang.hambur(teman.x, 0.9, teman.z, ['#ffd34d', '#ff8a3a', '#ffffff'], 24, 1.3); simpan(false); kabar(`${k.robot.nama} naik ke tingkat ${r.tingkat}`, true); },
  });
}
// ---- di luar kapal ----
let perintis = null, bijih = [], bunyiHujan = 0; const orangLuar = () => !!k.mendarat && diLuar(orang.x, orang.z);
function tataDenah() { aturDenah({ ...k.ruang, robot: !!k.robot }, !!k.mendarat); tataBijih(); W.aturJadwal(!!k.mendarat && !P.hujan(k), !!k.ruang.teras); perintis = k.mendarat ? perintis || L.taruhPerintis() : null; }
function tataBijih() { bijih = BIJIH.map((_, i) => !!k.mendarat && P.bijihAda(k, i)); aturBijih(bijih); }
async function keluarPertama() { const m = P.keluar(k); bunyi('angin'); simpan(false); for (const [siapa, t] of L.KATA_KELUAR) await bicara([t], siapa); misiSelesai(m); }
async function sapaPerintis() {
  orang.arah = Math.atan2(perintis.x - orang.x, perintis.z - orang.z); const r = P.sapaPerintis(k); if (!r.baru) return bicara([['Aku masih di sini. Itu kabar baik, kurasa.', 'Sampai besok. Aku akan menghitung daun dulu.'][k.hari % 2]], 'perintis');
  const n = r.ke - L.KATA_PERINTIS.length, kata = k.hijau >= HIJAU_PENUH && !k.hitung.perintisPenuh ? L.KATA_PENUH : L.KATA_PERINTIS[r.ke] || [L.KATA_BIASA[n % L.KATA_BIASA.length]]; if (kata === L.KATA_PENUH) k.hitung.perintisPenuh = 1; simpan(false); await bicara(kata, 'perintis');
  if (r.logam || r.benih) { bunyi('ambil'); apung(perintis.x, TANAH + 1.6, perintis.z, `<img src="${r.benih ? IKON.hasil[r.benih] : IKON.logam}" alt="">+${r.logam || 1}`); kabar(r.benih ? `Perintis memberimu 1 benih ${TANAMAN[r.benih].nama.toLowerCase()}` : `Perintis memberimu ${r.logam} logam`, true); } misiSelesai(r.misi);
}
function pukulBijih(i) {
  const [x, z] = BIJIH[i], r = P.pukulBijih(k, i); if (r.gagal) { bunyi('gagal'); jedaAksi = 0.3; return kabar(r.gagal); } pandang.ayun('ayun'); bunyi('ayun'); jedaAksi = 0.5;
  setTimeout(() => { bunyi('palu'); pandang.goyang = 1; navigator.vibrate?.(18); pandang.hambur(x, TANAH + 0.5, z, WARNA.palu, 20, 1.5); apung(x, TANAH + 1.1, z, `<img src="${IKON.logam}" alt="">+${r.n}`); tataBijih(); }, 130);
}
function tebarLuar(x, z) {
  const id = k.benihPilih, r = P.tebarDi(k, id, x, z); if (r.gagal) { bunyi('gagal'); tekan = false; jedaAksi = 0.3; return kabar(r.gagal); } pandang.ayun('ambil'); bunyi('tanam'); jedaAksi = 0.42; pandang.hambur(x, TANAH + 0.2, z, ['#8ad152', '#c9f59a', '#a5764c'], 10); pandang.aturPlanet(k); if (r.penuh) sudahHijau();
}
async function pohonJeruk() {
  if (!k.luar.jeruk) { const r = P.tanamJeruk(k); if (r.gagal) return kabar(r.gagal); pandang.ayun('ambil'); bunyi('tanam'); pandang.hambur(BUKIT.x, TANAH + 0.4, BUKIT.z, ['#8ad152', '#ff9a2c', '#a5764c'], 16); simpan(false); await tunggu(500); await bicara(L.KATA_JERUK); return misiSelesai(r.misi); }
  const r = P.petikJeruk(k); if (r.gagal) { jedaAksi = 0.4; return kabar(r.gagal); } pandang.ayun('ambil'); bunyi('panen'); jedaAksi = 0.5; apung(BUKIT.x, TANAH + 1.8, BUKIT.z, `<img src="${IKON.hasil.jeruk}" alt="">+${r.n}`);
}
async function periksaWahana() { const r = P.bukaWahana(k); if (r.gagal) { jedaAksi = 0.4; return kabar('Sudah kosong. Yang tertinggal cuma tulisan di pintunya.'); } simpan(false); await bicara(L.KATA_WAHANA); bunyi('temuan'); apung(-8, TANAH + 2, 25, `<img src="${IKON.logam}" alt="">+${r.logam}`); kabar(`Dapat ${r.logam} logam`, true); }
function dudukTeras() { const r = P.duduk(k); jedaAksi = 0.5; if (r.gagal) return kabar(r.gagal); bunyi('hati'); simpan(false); gantiLayar(() => { Object.assign(orang, { x: TERAS.x, z: TERAS.z + 1.2, arah: Math.PI, laju: 0 }); }).then(() => kabar(`Tenaga +${r.n}. Setengah jam berlalu.`, true)); }
function sudahHijau() { tekan = false; setTimeout(async () => { tutup(true); bunyi('temuan'); await bicara(['{n}. Lihat keluar.', 'Enam puluh satu tahun aku menghitung jarak, bahan bakar, dan kemungkinan gagal.', 'Tidak satu pun hitunganku berakhir seindah ini.']); }); }
// ---- anjungan ----
const cekPesan = () => { pandang.pesanBaru = k.jalan.dengar < P.pesanAda(k); };
async function putarPesan(i) { tutup(true); for (const [siapa, t] of KISAH[i].isi) await bicara([t], siapa); }
function layarRadio() {
  const baru = k.jalan.dengar < P.pesanAda(k), berikut = KISAH[k.jalan.dengar]; buka(kepala('Radio') + `<div class="isi">${baru ? `<div class="baris dua-kolom"><div><b>${berikut.judul}</b><span>Pesan baru</span></div><button class="tbl utama" data-k="baru">Dengarkan</button></div>` : `<p>${berikut && berikut.sisa >= 0 ? 'Hanya desis bintang. Mungkin nanti, kalau kita lebih dekat.' : berikut ? 'Hanya desis bintang.' : 'Tidak ada pesan baru.'}</p>`}${KISAH.slice(0, k.jalan.dengar).map((q, i) => `<div class="baris dua-kolom"><div><b>${q.judul}</b><span>Sudah didengar</span></div><button class="tbl" data-k="ulang" data-v="${i}">Putar lagi</button></div>`).reverse().join('')}</div>`, {
    baru: async () => { const r = P.dengar(k); if (r.gagal) return; await putarPesan(r.i); cekPesan(); simpan(false); misiSelesai(r.misi); }, ulang: (i) => putarPesan(+i),
  });
}
function layarReaktor() {
  const isi = (n) => (id) => { const r = P.isiBakar(k, id, n); if (r.gagal) { bunyi('gagal'); return kabar(r.gagal); } bunyi('lebur'); pandang.hambur(33.5, 0.9, -1.8, ['#ffb04a', '#ffd98a'], 10, 0.6); };
  hidup(() => { const h = Object.entries(k.hasil).filter(([id]) => PAKAN[id]), penuh = k.bakar >= BAKAR_PENUH, L = LAJU[k.jalan.laju]; return kepala('Reaktor') + `<div class="isi"><div class="rinci"><span>Bahan bakar</span><b>${k.bakar} / ${BAKAR_PENUH}</b></div><div class="bar terang"><i style="width:${k.bakar / BAKAR_PENUH * 100}%"></i></div><p>${k.mendarat ? 'Kapal sudah mendarat. Reaktornya cuma menyalakan lampu.' : L.bakar ? `Laju ${L.nama.toLowerCase()} membakar ${L.bakar} tiap malam. Cukup untuk ${Math.floor(k.bakar / L.bakar)} malam.` : 'Mesinnya belum menyala. Pilih kecepatan di kemudi.'}</p>${k.mendarat ? '' : h.map(([id, n]) => `<div class="baris"><img src="${IKON.hasil[id]}" alt=""><div><b>${TANAMAN[id].nama} x${n}</b><span>Bahan bakar +${PAKAN[id]} per buah</span></div><div class="beli"><button class="tbl" data-k="satu" data-v="${id}" ${penuh ? 'disabled' : ''}>Isi 1</button><button class="tbl utama" data-k="semua" data-v="${id}" ${penuh ? 'disabled' : ''}>Semua</button></div></div>`).join('') || '<p><b>Tasmu tidak berisi hasil kebun.</b></p>'}</div>`; }, { satu: isi(1), semua: isi(1e6) });
}
function layarKemudi() {
  const b = (a, n, c = '') => `<div class="rinci"><span>${a}</span><b class="${c}">${n}</b></div>`;
  hidup(() => {
    if (k.mendarat) return kepala(aman(k.planet)) + `<div class="isi">${b('Hari di planet ini', k.hari - k.mendarat + 1)}${b('Benih yang sudah ditebar', `${k.hijau} / ${HIJAU_PENUH}`)}<div class="bar terang"><i style="width:${k.hijau / HIJAU_PENUH * 100}%"></i></div><p>${k.hijau >= HIJAU_PENUH ? 'Hijau sejauh mata memandang. Kamu yang memulainya.' : 'Benih yang kamu tebar tumbuh di sekeliling kapal. Kamu juga bisa keluar dan menebarnya sendiri. Sisakan untuk kebunmu.'}</p>${k.hijau >= HIJAU_PENUH ? '' : Object.entries(k.benih).map(([id, n]) => `<div class="baris"><img src="${IKON.hasil[id]}" alt=""><div><b>Benih ${TANAMAN[id].nama.toLowerCase()} x${n}</b></div><div class="beli"><button class="tbl" data-k="tebar1" data-v="${id}">Tebar 1</button><button class="tbl utama" data-k="tebar10" data-v="${id}" ${n < 10 ? 'disabled' : ''}>Tebar 10</button></div></div>`).join('') || '<p><b>Kamu tidak punya benih.</b></p>'}<button class="tbl" data-k="film">Tonton pendaratan lagi</button></div>`;
    const maju = `${b('Jarak ke planet', `${k.jalan.sisa} juta km`)}<div class="bar terang"><i style="width:${Math.max(0, 100 - k.jalan.sisa / JARAK * 100)}%"></i></div>`;
    if (P.diSabuk(k)) return kepala('Tepi sabuk asteroid') + `<div class="isi">${maju}<p>Geser jempol kiri untuk menghindari batu. Kapal tahan empat hantaman. Bongkahan yang bersinar bisa diambil jadi logam.</p><button class="tbl utama" data-k="terbang">Pegang kemudi</button><button class="tbl" data-k="memutar">Memutar saja, tambah ${MEMUTAR} juta km</button></div>`;
    if (k.jalan.sisa <= 0) { const sy = P.syaratDarat(k), siap = sy.every(([, ada, perlu]) => ada >= perlu); return kepala('Di atas planet') + `<div class="isi">${sy.map(([a, ada, perlu]) => b(a, `${angka(ada)} / ${perlu}`, ada >= perlu ? 'cukup' : 'kurang')).join('')}<p>${siap ? 'Semuanya siap. Setelah mendarat, kapal ini tidak akan terbang lagi. Kebunmu tetap bersamamu.' : 'Lengkapi dulu. Kita aman di orbit, tidak perlu buru-buru.'}</p><button class="tbl utama" data-k="darat" ${siap ? '' : 'disabled'}>Siapkan pendaratan</button></div>`; }
    const j = P.hitungJalan(k), batas = P.batasJalan(k); return kepala('Kemudi') + `<div class="isi">${maju}${b('Bahan bakar', `${k.bakar} / ${BAKAR_PENUH}`)}<p>${j.jarak ? `Malam ini maju ${j.jarak} juta km. ${batas ? 'Sabuk asteroid' : 'Planetnya'} kira-kira ${Math.ceil((k.jalan.sisa - batas) / j.jarak)} malam lagi.` : k.bakar ? 'Pilih kecepatan. Kapal maju tiap malam selama kamu tidur.' : 'Reaktornya kosong. Isi dengan hasil kebun di sebelah kanan.'}</p>${LAJU.map((L, i) => `<div class="baris dua-kolom"><div><b>${L.nama}</b><span>${i ? `Bakar ${L.bakar}, maju ${L.jarak + (k.penumpang.bima ? 1 : 0)} juta km semalam` : 'Tidak membakar apa-apa, tidak maju'}</span></div><button class="tbl ${i === k.jalan.laju ? '' : 'utama'}" data-k="laju" data-v="${i}" ${i === k.jalan.laju || (i && k.bakar < L.bakar) ? 'disabled' : ''}>${i === k.jalan.laju ? 'Dipakai' : 'Pilih'}</button></div>`).join('')}${k.penumpang.bima ? '<p>Bima merawat mesinnya, jadi tiap malam maju 1 juta km lebih jauh.</p>' : ''}</div>`;
  }, {
    laju: (i) => { const r = P.aturLaju(k, +i); if (r.gagal) { bunyi('gagal'); return kabar(r.gagal); } bunyi(+i ? 'gemuruh' : 'tombol'); if (+i) pandang.goyang = 1.5; simpan(false); misiSelesai(r.misi); },
    terbang: () => { setTimeout(() => { tutup(true); terbangSabuk(); }); }, memutar: () => { const r = P.lewatiSabuk(k, null); if (r.gagal) return; simpan(false); setTimeout(async () => { tutup(true); await bicara(['Baik. Kita ambil jalan memutar. Lebih lama, tapi semua yang tidur di belakang sana akan berterima kasih.']); misiSelesai(r.misi); }); },
    darat: () => setTimeout(() => { tutup(true); layarNamai(); }), film: () => setTimeout(async () => { tutup(true); await filmTamat(); }),
    tebar1: (id) => tebar(id, 1), tebar10: (id) => tebar(id, 10),
  });
}
function tebar(id, n) { const r = P.tebar(k, id, n); if (r.gagal) { bunyi('gagal'); return kabar(r.gagal); } bunyi('tanam'); pandang.aturPlanet(k); simpan(false); if (r.penuh) sudahHijau(); }
let sabuk = null;
async function terbangSabuk() {
  if (sibuk) return; sibuk = true; lepasSemua(); await gelapkan(); sabuk = new Sabuk(pandang, $('terbang')); document.body.dataset.mode = 'sabuk'; const habis = sabuk.putar(); sabuk.diam = true; $('gelap').classList.remove('ya'); await tunggu(900); sabuk.diam = false;
  const hasil = await habis; await tunggu(hasil.selamat ? 700 : 300); await gelapkan(); const s = sabuk; sabuk = null; s.buang(); document.body.dataset.mode = 'main'; lepasSemua(); const r = P.lewatiSabuk(k, hasil); simpan(false); $('gelap').classList.remove('ya'); await tunggu(400); sibuk = false;
  if (r.mundur) return bicara(['Cukup! Aku menarik kapal mundur. Lambungnya penyok, tapi masih rapat.', 'Coba lagi kapan pun kamu siap. Atau kita memutar saja. Tidak ada yang akan menyalahkanmu.']);
  bunyi('misi'); await bicara(['Kita lewat. {n}, kita lewat!', ...(r.logam ? [`Dan kamu masih sempat memungut ${r.logam} logam. Aku tidak tahu harus kagum atau marah.`] : []), 'Setelah ini jalannya kosong. Tidak ada apa-apa lagi antara kita dan planet itu.']); misiSelesai(r.misi);
}
const gelapkan = async () => { $('gelap').classList.add('ya'); await tunggu(560); };
function layarNamai() {
  const o = buka(kepala('Beri nama planetnya') + `<div class="isi"><p>Di peta cuma ada nomornya. Kapten Wira sengaja membiarkannya kosong untukmu.</p><input id="planet" maxlength="12" placeholder="Tunas" autocomplete="off" spellcheck="false"><button class="tbl utama" data-k="ya">Daratkan kapal</button></div>`, { ya: async () => { const nama = o.l.querySelector('#planet').value; const r = P.daratkan(k, nama); if (r.gagal) return kabar(r.gagal); tutup(true); tataDenah(); simpan(false); await filmTamat(); pandang.ladang(k, false); pandang.aturPlanet(k); pandang.aturMusim(P.musimKe(k.hari)); cekPesan(); hudAkhir = ''; layarSelesai(r.misi); } }, { kelas: 'kecil' });
}
async function filmTamat() { await putarFilm(() => new Tamat(pandang, k, { teks: $('narasi'), tirai: $('tirai') }), 'tema'); pandang.aturPlanet(k); document.body.dataset.mode = 'main'; ganti(k.menit > 1130 ? 'malam' : 'kebun'); $('gelap').classList.remove('ya'); sibuk = false; }
function layarSelesai(misi) {
  const b = (a, n) => `<div class="rinci"><span>${a}</span><b>${n}</b></div>`; buka(`<header><h2>Selamat datang di ${aman(k.planet)}</h2></header><div class="isi">${b('Hari di perjalanan', k.hari)}${b('Tanaman yang kamu selamatkan', `${k.gen.kenal.length} dari ${Object.keys(TANAMAN).length} jenis`)}${b('Penumpang yang bangun', `${P.jumlahOrang(k)} dari 3`)}${k.hewan.length ? b('Ternak', k.hewan.length) : ''}${b('Hasil dipanen', angka(k.hitung.panen || 0))}<button class="tbl utama" data-k="tutup">Mulai hidup di sini</button></div>`, { tutup: () => { misiSelesai(misi); bicara(['Pintunya kubuka. Udaranya bisa kamu hirup langsung, jadi kita tidak perlu khawatir soal oksigen lagi.', 'Kebunmu masih kebun yang sama. Tapi sekarang di luar jendela ada tanah kosong yang luas sekali.', 'Turunlah lewat ruang oksigen, di sebelah kanan kebun. Tanjakannya sudah kuturunkan.']); } }, { kelas: 'kecil' });
}
// ---- kandang dan kolam ----
let ternak = [], mancing = null;
function aturTernak(hewan = k.hewan) { ternak = T.taruh(hewan); pandang.aturTernak(hewan); pandang.daftarTernak = ternak; }
const kataPakan = () => { const { ternak: t, ikan: i } = P.butuhPakan(k), b = t + i; return `<div class="rinci"><span>Tempat pakan</span><b class="${k.pakan >= b ? 'cukup' : 'kurang'}">${k.pakan} / ${PAKAN_PENUH}</b></div><div class="bar terang"><i style="width:${k.pakan / PAKAN_PENUH * 100}%"></i></div><p>${b ? `Tiap malam habis ${b}: ternak ${t}, ikan ${i}. ${k.pakan >= b ? `Cukup untuk ${Math.floor(k.pakan / b)} malam.` : 'Malam ini kurang.'}` : 'Belum ada yang makan.'}</p>`; };
function layarPakan() {
  const isi = (n) => (id) => { const r = P.isiPakan(k, id, n); if (r.gagal) { bunyi('gagal'); return kabar(r.gagal); } bunyi('tanam'); };
  hidup(() => { const h = Object.entries(k.hasil).filter(([id]) => PAKAN[id]), penuh = k.pakan >= PAKAN_PENUH; return kepala('Pakan') + `<div class="isi">${kataPakan()}${h.map(([id, n]) => `<div class="baris"><img src="${IKON.hasil[id]}" alt=""><div><b>${TANAMAN[id].nama} x${n}</b><span>Pakan +${PAKAN[id]} per buah</span></div><div class="beli"><button class="tbl" data-k="satu" data-v="${id}" ${penuh ? 'disabled' : ''}>Isi 1</button><button class="tbl utama" data-k="semua" data-v="${id}" ${penuh ? 'disabled' : ''}>Semua</button></div></div>`).join('') || '<p><b>Tasmu tidak berisi hasil kebun.</b></p>'}</div>`; }, { satu: isi(1), semua: isi(1e6) });
}
function layarEram() {
  hidup(() => kepala('Inkubator', true) + `<div class="isi">${k.eram ? `<p><b>Embrio ${HEWAN[k.eram.jenis].nama.toLowerCase()} sedang dihangatkan.</b> Menetas ${k.eram.sisa > 1 ? `${k.eram.sisa} hari lagi` : 'besok pagi'}.</p>` : ''}${Object.entries(HEWAN).map(([id, H]) => { const h = P.halanganTetas(k, id), n = k.hewan.filter((x) => x.jenis === id).length; return `<div class="baris"><img src="${fotoHewan(id)}" alt=""><div><b>${H.nama} <small>punya ${n} dari ${H.maks}</small></b><span>${H.eram} hari menetas, ${H.dewasa} hari sampai memberi ${HEWANI[H.hasil].nama.toLowerCase()}. Makan ${H.makan} pakan dan ${desimal(H.napas)} udara semalam.</span></div><button class="tbl utama" data-k="tetas" data-v="${id}" ${h ? 'disabled' : ''}>${h || `Tetaskan, ${H.kredit}`}</button></div>`; }).join('')}${k.hewan.length ? '<h3>Ternakmu</h3>' : ''}${k.hewan.map((h) => `<div class="baris dua-kolom"><div><b>${h.nama}</b><span>${HEWAN[h.jenis].nama}${P.dewasa(h) ? '' : ', masih kecil'}</span></div><div class="hati" role="img" aria-label="Rasa sayang ${Math.round(h.hati)} dari 100">${[0, 1, 2, 3, 4].map((i) => HATI_SVG(Math.min(100, Math.max(0, (h.hati - i * 20) * 5)))).join('')}</div></div>`).join('')}${k.hewan.length ? '<p>Tiga hati atau lebih: hasilnya dua kali lipat. Elus tiap hari, dan jangan sampai lapar.</p>' : ''}</div>`, {
    tetas: (id) => { const r = P.tetaskan(k, id); if (r.gagal) { bunyi('gagal'); return kabar(r.gagal); } bunyi('lebur'); simpan(false); misiSelesai(r.misi); },
  });
}
const fotoHewan = (j) => (IKON.hewan[j] ||= (() => { const A = buatHewan(j, pandang.mat), g = new pandang.Grup(); A.g.rotation.y = 0.75; A.g.scale.setScalar(j === 'ayam' ? 1.5 : 1); A.g.position.y = j === 'ayam' ? 0.5 : 0.5; g.add(A.g); return pandang.fotoGrup(g); })());
function layarBibit() {
  hidup(() => { const n = P.jumlahIkan(k); return kepala('Kolam ikan', true) + `<div class="isi"><div class="rinci"><span>Ikan di kolam</span><b>${n} / ${IKAN_PENUH}</b></div><p>Yang sejenis berkembang biak kalau ada dua ekor atau lebih dan cukup makan. ${n >= 4 ? `Air kolam mempercepat ${Math.min(3, Math.floor(n / 4))} tanaman tiap malam.` : 'Dengan empat ekor ikan, air kolam mulai menyuburkan kebun.'}</p>${kataPakan()}${Object.entries(IKAN).map(([id, I]) => { const h = n + I.isi > IKAN_PENUH ? 'Tidak muat' : k.kredit < I.kredit ? `Butuh ${I.kredit} kredit` : ''; return `<div class="baris"><img src="${IKON.hasil[id]}" alt=""><div><b>${HEWANI[id].nama} <small>ada ${k.kolam[id] || 0}</small></b><span>${I.isi} bibit. Laku ${HEWANI[id].jual} kredit per ekor.</span></div><button class="tbl utama" data-k="beli" data-v="${id}" ${h ? 'disabled' : ''}>${h || `Lepas, ${I.kredit}`}</button></div>`; }).join('')}</div>`; }, {
    beli: (id) => { const r = P.beliIkan(k, id); if (r.gagal) { bunyi('gagal'); return kabar(r.gagal); } bunyi('isi'); pandang.hambur(4.7, 0.5, 10.2, ['#ffffff', '#bfeaff'], 16); simpan(false); kabar(`${r.n} ${HEWANI[id].nama.toLowerCase()} dilepas ke kolam`, true); },
  });
}
function sayangi(i) {
  const h = k.hewan[i], o = ternak[i], A = HEWAN[h.jenis], tinggi = h.jenis === 'ayam' ? 0.9 : 1.3; orang.arah = Math.atan2(o.x - orang.x, o.z - orang.z); pandang.ayun('ambil'); jedaAksi = 0.5; bunyi(h.jenis);
  if (h.susu) { const r = P.perah(k, i); return apung(o.x, tinggi, o.z, `<img src="${IKON.hasil.susu}" alt="">+${r.n}`); }
  const r = P.elus(k, i); if (r.baru) { bunyi('hati'); hati({ x: o.x, z: o.z }, 1); } kabar(r.baru ? (h.hati >= SAYANG ? `${h.nama} sayang sekali padamu` : `${h.nama} senang dielus`) : `${h.nama} sudah dielus hari ini${P.dewasa(h) ? '' : `. ${A.nama} ini masih kecil`}`, r.baru);
}
function lemparPancing() {
  const h = P.halanganPancing(k); if (h) { bunyi('gagal'); return kabar(h); } const jepit = (v, a, b) => Math.min(b, Math.max(a, v)), x = jepit(orang.x + (4.7 - orang.x) * 0.5, 3.2, 6.2), z = jepit(orang.z + (10.2 - orang.z) * 0.75, 9.6, 10.8);
  orang.arah = Math.atan2(x - orang.x, z - orang.z); mancing = { x, z, fase: 'tunggu', umur: 0, sisa: 1.6 + Math.random() * 2.8, goda: 0 }; bunyi('lempar'); jedaAksi = 0.4;
}
function majuPancing(dt) {
  const m = mancing; m.umur += dt; m.sisa -= dt; m.goda -= dt; if (m.fase === 'tunggu' && m.goda < -1 && m.sisa > 0.6 && Math.random() < dt * 0.5) m.goda = 0.16; // cuma digoda, belum disambar
  if (m.sisa > 0) return; if (m.fase === 'tunggu') { m.fase = 'sambar'; m.sisa = 0.95; bunyi('sambar'); navigator.vibrate?.(60); apung(m.x, 1.1, m.z, '<b class="seru">!</b>'); } else tarikPancing(true);
}
function tarikPancing(telat = false) {
  const m = mancing, kena = m.fase === 'sambar' && !telat; mancing = null; jedaAksi = 0.5; const r = P.pancing(k, kena); if (r.gagal) return kabar(r.gagal); pandang.hambur(m.x, 0.45, m.z, ['#ffffff', '#bfeaff', '#7fd4ff'], kena ? 16 : 6);
  if (!r.dapat) { bunyi('gagal'); return kabar(telat ? 'Terlambat. Umpannya habis dimakan.' : 'Terlalu cepat. Ikannya kabur.'); } bunyi('temuan'); pandang.ayun('ambil'); apung(m.x, 1, m.z, `<img src="${IKON.hasil[r.dapat]}" alt="">+1`); kabar(`Dapat ${HEWANI[r.dapat].nama.toLowerCase()}!`, true); misiSelesai(r.misi);
}
function layarTempa() {
  const isi = (a, t) => `${PETAK_TINGKAT[t]} petak sekali ${a === 'penyiram' ? `siram, muat ${AIR_TINGKAT[t]} air` : 'ayun'}`;
  hidup(() => kepala('Meja tempa') + `<div class="isi"><p>Logam ${k.logam}, kredit ${angka(k.kredit)}. Sekali tempa butuh satu jam. Tenaga sekali pakai tidak bertambah.</p>${ALAT_TEMPA.map((a) => { const t = k.tingkat[a], n = Math.min(TINGKAT_MAKS, t + 1), h = P.halanganTempa(k, a), b = TEMPA[n]; return `<div class="baris"><img src="${ikonTingkat(a, n)}" alt=""><div><b>${ALAT[a].nama} <small>tingkat ${t}</small></b><span>${t < TINGKAT_MAKS ? 'Jadi ' : ''}${isi(a, n)}</span>${t < TINGKAT_MAKS ? `<span>${b.logam} logam, ${b.kredit} kredit</span>` : ''}</div><button class="tbl utama" data-k="tempa" data-v="${a}" ${h ? 'disabled' : ''}>${h || 'Tingkatkan'}</button></div>`; }).join('')}</div>`, {
    tempa: (a) => { const r = P.tempa(k, a); if (r.gagal) { bunyi('gagal'); return kabar(r.gagal); } bunyi('tempa'); pandang.hambur(-12.9, 1.3, 3.3, ['#ffd34d', '#ff8a3a', '#ffffff'], 24, 1.3); ikonAlat(); simpan(false); kabar(`${ALAT[a].nama} naik ke tingkat ${r.tingkat}`, true); misiSelesai(r.misi); },
  });
}
function layarDrone() {
  hidup(() => kepala('Drone pemulung') + `<div class="isi">${k.drone ? `<p>Drone sedang menuju ${RUTE[k.drone].nama.toLowerCase()}. Pulang besok pagi.</p>` : `<p>Logam ${k.logam}, kredit ${angka(k.kredit)}. Kreditnya untuk mengisi baterai. Drone pulang besok pagi.</p>${Object.entries(RUTE).map(([id, r]) => `<div class="baris"><img src="${id === 'dekat' ? IKON.logam : IKON.drone}" alt=""><div><b>${r.nama}</b><span>${r.logam[0]} sampai ${r.logam[1]} logam</span><span>${r.hilang ? `Risiko pulang kosong ${r.hilang * 100}%` : 'Selalu dapat'}</span></div><button class="tbl utama" data-k="kirim" data-v="${id}" ${k.kredit < r.kredit ? 'disabled' : ''}>${r.kredit} kredit</button></div>`).join('')}`}</div>`, {
    kirim: (id) => { const r = P.kirimDrone(k, id); if (r.gagal) { bunyi('gagal'); return kabar(r.gagal); } bunyi('drone'); simpan(false); setTimeout(() => tutup(true)); kabar('Drone berangkat. Pulang besok pagi.', true); misiSelesai(r.misi); },
  });
}
function layarDapur() {
  hidup(() => kepala('Dapur') + `<div class="isi"><p>Air kapal ${k.tandon}. Sekali masak memakai ${AIR_MASAK} air dan ${LAMA_MASAK} menit.</p>${Object.entries(MASAKAN).map(([id, m]) => { const asing = Object.keys(m.bahan).find((b) => !P.dikenal(k, b)), h = P.halangan(k, id); return asing ? `<div class="baris gelap"><img src="${IKON.masakan[id]}" alt=""><div><b>Resep belum terbuka</b><span>${TANAMAN[asing] ? 'Ada bahan yang belum kamu temukan di Lab Benih.' : 'Butuh bahan dari kandang atau kolam ikan.'}</span></div></div>` : `<div class="baris"><img src="${IKON.masakan[id]}" alt=""><div><b>${m.nama}${k.masakan[id] ? ` <small>punya ${k.masakan[id]}</small>` : ''}</b><span>${[...Object.entries(m.bahan).map(([b, n]) => `${n} ${BARANG[b].nama.toLowerCase()}`), ...(m.alga ? [`${m.alga} alga`] : [])].join(' + ')}</span><span>Kenyang +${m.kenyang}, tenaga +${m.tenaga}</span></div><button class="tbl utama" data-k="masak" data-v="${id}" ${h ? 'disabled' : ''}>${h || 'Masak'}</button></div>`; }).join('')}<button class="tbl" data-k="tas">Buka tas untuk makan</button></div>`, {
    masak: (id) => { const r = P.masak(k, id); if (r.gagal) { bunyi('gagal'); return kabar(r.gagal); } bunyi('masak'); kabar(`${MASAKAN[id].nama} jadi. Ada di tas.`, true); misiSelesai(r.misi); }, tas: () => { setTimeout(() => { tutup(true); layarTas(); }); },
  });
}
function layarTas() {
  hidup(() => { const h = Object.entries(k.hasil), b = Object.entries(k.benih); const mk = Object.entries(k.masakan), kenyang = k.tenaga >= TENAGA_PENUH && k.kenyang >= KENYANG_PENUH; return kepala('Tas') + `<div class="isi">${mk.map(([id, n]) => `<div class="baris"><img src="${IKON.masakan[id]}" alt=""><div><b>${MASAKAN[id].nama} x${n}</b><span>Dimakan: kenyang +${MASAKAN[id].kenyang}, tenaga +${MASAKAN[id].tenaga}</span></div><button class="tbl utama" data-k="santap" data-v="${id}" ${kenyang ? 'disabled' : ''}>Makan</button></div>`).join('')}${h.map(([id, n]) => `<div class="baris"><img src="${IKON.hasil[id]}" alt=""><div><b>${BARANG[id].nama} x${n}</b><span>Dimakan: kenyang +${BARANG[id].kenyang}, tenaga +${BARANG[id].tenaga}</span></div><button class="tbl utama" data-k="makan" data-v="${id}" ${k.tenaga >= TENAGA_PENUH && k.kenyang >= KENYANG_PENUH ? 'disabled' : ''}>Makan</button></div>`).join('') || (mk.length ? '' : '<p>Belum ada hasil panen.</p>')}<div class="rinci total"><span>Logam</span><b>${k.logam}</b></div><div class="rinci"><span>Benih</span><b>${b.map(([id, n]) => `${TANAMAN[id].nama} ${n}`).join(', ') || 'habis'}</b></div></div>`; }, { santap: (id) => { const r = P.makanMasakan(k, id); if (!r.gagal) { bunyi('makan'); kabar(`${MASAKAN[id].nama}: kenyang +${r.kenyang}, tenaga +${r.tenaga}`, true); misiSelesai(r.misi); } }, makan: (id) => { const r = P.makan(k, id); if (!r.gagal) { bunyi('makan'); kabar(`Kenyang +${r.kenyang}, tenaga +${r.tenaga}`, true); misiSelesai(r.misi); } } });
}
function layarMenu() {
  hidup(() => kepala('Menu') + `<div class="isi"><button class="tbl utama" data-k="simpan">Simpan sekarang</button><div class="dua"><button class="tbl" data-k="suara">Suara: ${S.setelan.suara ? 'nyala' : 'mati'}</button><button class="tbl" data-k="musik">Musik: ${S.setelan.musik ? 'nyala' : 'mati'}</button></div><button class="tbl" data-k="judul">Simpan dan ke layar judul</button><p>Permainan juga tersimpan sendiri saat tidur dan saat game ditutup.</p></div>`, {
    simpan: () => simpan(true), suara: () => { S.setelan.suara = !S.setelan.suara; S.simpanSetelan(); terapkan(); }, musik: () => { S.setelan.musik = !S.setelan.musik; S.simpanSetelan(); terapkan(); }, judul: () => { if (simpan(false)) setTimeout(keJudul); },
  }, { kelas: 'kecil' });
}
function layarCatatan() { const h = k.hitung, b = (a, n) => `<div class="rinci"><span>${a}</span><b>${n}</b></div>`; buka(kepala('Catatan Perjalanan') + `<div class="isi">${b('Hari di pesawat', k.hari)}${b('Wilayah', P.namaMusim(k).nama)}<p>${P.namaMusim(k).ket}</p>${b('Pangan tersimpan', `${angka(k.pangan)} / ${angka(TARGET_PANGAN)}`)}${b('Jenis tanaman hidup', `${k.gen.kenal.length} / ${Object.keys(TANAMAN).length}`)}${b('Air kapal', k.tandon)}${b('Logam', k.logam)}${b('Udara kapal', Math.round(k.udara) + '%')}${k.mendarat ? b('Hari di ' + aman(k.planet), k.hari - k.mendarat + 1) : k.ruang.anjungan ? b('Jarak ke planet', k.jalan.sisa + ' juta km') : ''}${k.ruang.kandang ? b('Ternak', k.hewan.length) : ''}${k.ruang.kolam ? b('Ikan di kolam', P.jumlahIkan(k)) : ''}${b('Hasil dipanen', h.panen || 0)}${b('Petak dicangkul', h.olah || 0)}<div class="bar" style="background:var(--kertas2)"><i style="width:${Math.min(100, k.pangan / TARGET_PANGAN * 100)}%"></i></div></div>`, {}, { kelas: 'kecil' }); }

// ---- obrolan ----
let obrolan = null; const obrolBaru = jariSah($('obrol'));
const sapa = (t) => t.replaceAll('{n}', k.nama);
function bicara(baris, siapa = 'nara') { return new Promise((beres) => { const o = ORANG[siapa] || SUARA[siapa] || (siapa === 'robot' && k.robot), e = $('obrol'); e.querySelector('b').textContent = siapa === 'robot' ? k.robot.nama : o ? SUARA[siapa] || `${o.nama}, ${o.kerja.toLowerCase()}` : 'Nara, komputer pesawat'; e.querySelector('.nara').hidden = !!o; e.querySelector('img').hidden = !o; if (o) e.querySelector('img').src = wajah(siapa); lepasSemua(); tekan = false; obrolan = { siapa, baris: baris.map(sapa), teks: '', huruf: 0, beres }; $('obrol').hidden = false; obrolBaru(); barisBaru(); }); }
function barisBaru() { const o = obrolan; o.teks = o.baris.shift(); o.huruf = 0; $('obrol').querySelector('p').textContent = ''; $('obrol').firstElementChild.focus({ preventScroll: true }); }
function lanjutObrol() { const o = obrolan; if (!o) return; if (o.huruf < o.teks.length) { o.huruf = o.teks.length; $('obrol').querySelector('p').textContent = o.teks; return; } if (o.baris.length) return barisBaru(); obrolan = null; $('obrol').hidden = true; document.activeElement?.blur?.(); o.beres(); }
$('obrol').addEventListener('click', lanjutObrol);

// ---- simpan ----
function simpan(beritahu) { if (mode !== 'main' || !slot) return false; k.tempat = { x: orang.x, z: orang.z, arah: orang.arah }; const ok = S.simpan(slot, k); if (!ok) kabar('Gagal menyimpan. Memori HP mungkin penuh.'); else if (beritahu) kabar(S.tetap ? 'Tersimpan.' : 'Penyimpanan diblokir. Progres hilang kalau game ditutup.', S.tetap); return ok; }
window.__simpan = () => { if (!sibuk) simpan(false); };
document.addEventListener('visibilitychange', () => { if (document.hidden) { window.__simpan(); lepasSemua(); tekan = false; } });
addEventListener('pagehide', () => window.__simpan());

// ---- hari ----
const tunggu = (ms) => new Promise((r) => setTimeout(r, ms));
async function tidur() {
  if (sibuk) return; sibuk = true; mancing = null; lepasSemua(); tekan = false; bunyi('tidur'); $('gelap').classList.add('ya'); await tunggu(650);
  const r = P.tidur(k); Object.assign(orang, { x: BANGUN.x, z: BANGUN.z, arah: BANGUN.arah, laju: 0 }); tataDenah(); aturTeman(); aturWarga(); aturTernak(); pandang.ladang(k, false); if (k.mendarat) pandang.aturPlanet(k); pandang.aturMusim(P.musimKe(k.hari)); loncatKamera(); cekPesan(); simpan(false); await tunggu(500);
  const b = (a, n) => `<div class="rinci"><span>${a}</span><b>${n}</b></div>`;
  await new Promise((beres) => buka(`<header><h2>${r.pingsan ? 'Kamu ketiduran di lantai' : `Selamat pagi, ${aman(k.nama)}`}</h2></header><div class="isi">${b('Hari', `${P.tanggal(k.hari)}, ${P.namaMusim(k).nama}`)}${r.setoran.map((s) => b(`${BARANG[s.id].nama} x${s.n}`, '+' + angka(s.nilai))).join('')}${r.kredit ? `<div class="rinci total"><span>Kredit masuk</span><b>+${angka(r.kredit)}</b></div>` : ''}${r.siap ? b('Siap dipanen', r.siap + ' petak') : ''}${r.sintesa ? b(`Sintesa ${TANAMAN[r.sintesa.a].nama.toLowerCase()} + ${TANAMAN[r.sintesa.b].nama.toLowerCase()}`, r.sintesa.jadi ? `1 benih ${TANAMAN[r.sintesa.jadi].nama.toLowerCase()}` : 'gagal') : ''}${r.drone ? b(`Drone dari ${RUTE[r.drone.rute].nama.toLowerCase()}`, r.drone.logam ? `+${r.drone.logam} logam` : 'pulang kosong') : ''}${b('Udara kapal', `${Math.round(r.udara.jadi)}% (${r.udara.jadi >= r.udara.dari ? '+' : '-'}${desimal(Math.abs(r.udara.jadi - r.udara.dari))})`)}${r.jatah ? b('Dimakan penumpang', `-${Math.round(r.jatah)} pangan`) : ''}${r.orangLapar ? b('Penumpang kelaparan', 'tidak membantu') : ''}${r.hujan ? b('Hujan', 'kebun luar tersiram') : ''}${r.robot ? b(`Disiram ${aman(k.robot.nama)} semalam`, r.robot + ' petak') : ''}${r.disiram ? b('Disiram Sari', r.disiram + ' petak') : ''}${r.sarapan ? b('Sarapan dari Laras', 'kenyang +' + Math.round(r.sarapan)) : ''}${r.jalan?.jarak ? b('Kapal maju', `${r.jalan.jarak} juta km, sisa ${r.jalan.sisa}`) : ''}${r.jalan?.kurang ? b('Reaktor kurang bahan bakar', r.jalan.jarak ? 'mesin melambat' : 'mesin mati') : ''}${r.lahir ? b('Menetas', `${HEWAN[r.lahir.jenis].nama}, namanya ${r.lahir.nama}`) : ''}${r.telur ? b('Telur di sarang', '+' + r.telur) : ''}${r.susu ? b('Susu siap diperah', r.susu) : ''}${r.ternakLapar ? b('Ternak kelaparan', r.ternakLapar + ' ekor') : ''}${r.ikanBaru ? b('Ikan baru di kolam', '+' + r.ikanBaru) : ''}${r.ikanLapar ? b('Ikan kelaparan', 'tidak berkembang') : ''}${r.subur ? b('Dipercepat air kolam', r.subur + ' tanaman') : ''}${r.udara.air ? b('Air dari mesin udara', '+' + r.udara.air) : ''}${r.kering ? b('Kering, mati besok kalau tidak disiram', r.kering + ' petak') : ''}${r.mati ? b('Mati kekeringan', r.mati + ' petak') : ''}${r.layu ? b('Layu karena ganti musim', r.layu + ' petak') : ''}${r.tenaga < TENAGA_PENUH ? `<p>${[r.larut || r.pingsan ? 'Kurang tidur' : '', r.lapar ? (r.lapar > 1 ? 'Perutmu kosong sama sekali' : 'Kamu tidur dalam keadaan lapar') : '', P.tingkatUdara(k.udara) ? 'Udaranya tipis' : ''].filter(Boolean).join('. ')}. Tenagamu cuma ${r.tenaga}.</p>` : ''}<button class="tbl utama" data-k="tutup">Mulai hari</button></div>`, { tutup: beres }, { kelas: 'kecil', wajib: true }));
  $('gelap').classList.remove('ya'); bunyi('pagi'); await tunggu(400); sibuk = false; misiSelesai(r.misi);
  if (r.musimBaru !== null) await bicara([`${k.mendarat ? 'Musim berganti:' : 'Kita masuk wilayah'} ${P.namaMusim(k, r.musimBaru).nama}. ${P.namaMusim(k, r.musimBaru).ket}`, 'Tidak semua tanaman tahan di sini. Cek benihmu sebelum menanam.']);
  else if (P.tanggal(k.hari) === 26) await bicara([`Lima hari lagi ${k.mendarat ? 'musim berganti jadi' : 'kita pindah ke'} ${P.namaMusim(k, (P.musimKe(k.hari) + 1) % 4).nama}. Tanaman yang tidak tahan akan layu. Ambil benihnya selagi sempat.`]);
  if (r.lapar > 1) await bicara([`${k.nama}, tubuhmu mulai menghabiskan ototnya sendiri. Makan sekarang.`, k.alga ? 'Masih ada alga di bioreaktor sebelah kasurmu.' : 'Alganya habis. Makan sesuatu dari kebun.']);
  const turun = (batas) => r.udara.dari >= batas && r.udara.jadi < batas, saranUdara = k.ruang.oksigen ? 'Rawat saringan mesin udara, dan tanam lebih banyak.' : 'Tanam lebih banyak. Kalau bisa, hidupkan lagi ruang oksigen di kanan depan kebun.';
  if (turun(SESAK)) await bicara([`${k.nama}, bicaramu mulai melantur. Oksigennya hampir habis.`, 'Aku mengalihkan cadangan darurat ke kamarmu. Kamu tidak akan mati, tapi tubuhmu nyaris tidak pulih.', saranUdara]);
  else if (turun(TIPIS)) await bicara(['Udaranya mulai tipis. Kamu akan lebih cepat lelah.', saranUdara]);
  else if (!k.ruang.oksigen && turun(75)) await bicara([`Ada yang harus kamu tahu, ${k.nama}. Mesin udara kita ikut rusak.`, 'Sekarang yang mengisi oksigen cuma tanamanmu. Kebun yang sepi berarti udara yang menipis.', 'Perhatikan angka Udara di kiri atas. Sekitar enam belas tanaman hidup cukup untuk napasmu sendiri.']);
  if (r.orangLapar) await bicara(['{n}, Bank Pangan kosong. Penumpang yang bangun tidak kebagian makan.', `Setiap orang butuh ${MAKAN_ORANG} pangan sehari. Kira-kira tiga ikat bayam. Setor hasil panen secepatnya.`]);
  if (r.ternakLapar && !k.hitung.pakanHabis) { k.hitung.pakanHabis = 1; await bicara(['Tempat pakan kosong. Ternakmu tidur dalam keadaan lapar.', 'Mereka tidak akan mati, tapi berhenti memberi hasil dan mulai kehilangan rasa percaya padamu. Isi pakannya hari ini.']); }
  if (r.pesan) await bicara([r.jalan.sampai === 'planet' ? '{n}, bangun. Kita sampai. Datanglah ke anjungan.' : r.jalan.sampai === 'sabuk' ? 'Aku menghentikan kapal semalam. Ada sesuatu di depan. Temui aku di radio anjungan.' : 'Radio di anjungan menangkap sesuatu semalam. Sebaiknya kamu dengar sendiri.']);
  if (k.ruang.bengkel && !k.robot && !k.hitung.robotKabar) await kabarRobot();
  if (r.sintesa) await bicara(kataSintesa(r.sintesa));
  if (r.darurat) await bicara(['Semua tanaman mati, dan benihmu habis.', 'Aku menyisir penyaring udara semalaman. Ketemu dua biji bayam. Hanya itu.', 'Tolong jaga yang ini.']);
  if (r.target) await bicara([`${k.nama}, lihat angkanya! Bank Pangan sudah cukup untuk satu orang lagi.`, 'Artinya kita bisa membangunkan penumpang pertama.', ...(k.ruang.beku ? ['Kapsulnya menunggu di ruang tidur beku. Pilih siapa yang pertama.'] : ['Tapi ruang tidur beku di ujung dapur masih rusak. Itu tugas kita berikutnya.'])]);
}
function kataSintesa(q) {
  const A = TANAMAN[q.a].nama.toLowerCase(), B = TANAMAN[q.b].nama.toLowerCase();
  if (q.jadi && q.baru) { bunyi('temuan'); return [`Lihat ini, ${k.nama}. Sel ${A} dan ${B} menyatu.`, `Benih ${TANAMAN[q.jadi].nama.toLowerCase()}. Yang pertama sejak Bumi ditinggalkan.`, 'Cuma ada satu. Tanam hati-hati, lalu ambil benihnya dari hasil panennya.']; }
  if (q.jadi) return [`Sintesanya berhasil lagi. Satu benih ${TANAMAN[q.jadi].nama.toLowerCase()} sudah ada di tasmu.`];
  return q.cocok ? [`Sel ${A} dan ${B} hampir menyatu, lalu pecah menjelang pagi.`, `Tapi datanya berguna. Peluang percobaan berikutnya ${Math.round(q.peluang * 100)} persen.`] : [`Sel ${A} dan ${B} saling menolak sejak awal. Pasangan ini jalan buntu.`, 'Benihnya tidak bisa diselamatkan. Coba baca lagi data gen di Lab.'];
}
const loncatKamera = () => { pandang.fokus.set(orang.x, 0, orang.z); };

// ---- aksi ----
function cari() {
  if (mancing) return { benda: { id: 'tarik' }, petak: -1, teks: mancing.fase === 'sambar' ? 'Tarik!' : 'Tunggu', bisa: mancing.fase === 'sambar' };
  const dx = Math.sin(orang.arah), dz = Math.cos(orang.arah); let b = null, jb = 1.35;
  for (const o of bendaAktif()) { const ax = o.x - orang.x, az = o.z - orang.z, j = Math.hypot(ax, az) - (o.jauh ? o.jauh - 1.35 : 0); if (j < jb && (j < 0.7 && !o.jauh || (ax * dx + az * dz) / Math.hypot(ax, az) > 0.1)) { b = o; jb = j; } }
  for (const o of warga) { const ax = o.x - orang.x, az = o.z - orang.z, j = Math.hypot(ax, az); if (j < Math.min(1.25, jb) && (j < 0.6 || (ax * dx + az * dz) / j > 0.3)) { b = { id: 'orang', siapa: o.id, teks: 'Bicara' }; jb = j; } }
  for (const o of ternak) { const ax = o.x - orang.x, az = o.z - orang.z, j = Math.hypot(ax, az); if (j < Math.min(1.15, jb) && (j < 0.6 || (ax * dx + az * dz) / j > 0.3)) { b = { id: 'ternak', ekor: o.i, teks: k.hewan[o.i].susu ? 'Perah' : 'Elus' }; jb = j; } }
  let bj = -1; if (orangLuar()) { // batu bijih, Perintis, dan tanah kosong untuk ditebari
    BIJIH.forEach(([x, z], i) => { if (!bijih[i]) return; const ax = x - orang.x, az = z - orang.z, j = Math.hypot(ax, az); if (j < (b ? jb : 1.7) && (ax * dx + az * dz) / j > 0.2) { b = { id: 'bijih', teks: 'Pukul batu' }; jb = j; bj = i; } });
    const ax = perintis.x - orang.x, az = perintis.z - orang.z, j = Math.hypot(ax, az); if (j < (b ? jb : 1.7) && (j < 0.6 || (ax * dx + az * dz) / j > 0.2)) { b = { id: 'perintis', teks: 'Bicara' }; jb = j; }
    if (b?.id === 'bijih') b.ke = bj; if (b?.id === 'jeruk') b = { ...b, teks: !k.luar.jeruk ? 'Tanam jeruk' : P.jerukSiap(k) ? 'Petik jeruk' : 'Pohon jeruk' };
    const x = orang.x + dx * 0.75, z = orang.z + dz * 0.75; if (!b && k.alat === 'benih' && k.benih[k.benihPilih] > 0 && k.hijau < HIJAU_PENUH && tanahKosong(x, z)) return { benda: { id: 'tebar', x, z }, petak: -1, teks: 'Tebar benih', bisa: P.bisaTebar(k, x, z) };
  }
  const depan = petakDi(orang.x + dx * 0.8, orang.z + dz * 0.8), sini = petakDi(orang.x, orang.z), tegak = Math.abs(dx) > Math.abs(dz), td = P.tawaran(k, depan, tegak), ts = P.tawaran(k, sini, tegak);
  const petak = td?.aksi ? depan : ts?.aksi ? sini : depan >= 0 ? depan : sini, t = td?.aksi ? td : ts?.aksi ? ts : td || ts;
  if (!b && teman && !t?.aksi && (depan < 0 || k.alat === 'tangan')) { const ax = teman.x - orang.x, az = teman.z - orang.z, j = Math.hypot(ax, az); if (j < 1.6 && (j < 0.4 || (ax * dx + az * dz) / j > 0.5)) return { benda: { id: 'teman' }, petak: -1, teks: 'Bicara', bisa: true }; }
  return b && !(t?.aksi && jb > 1) ? { benda: b, petak: -1, teks: b.teks, bisa: true } : { petak, teks: t?.teks || ALAT[k.alat].nama, bisa: !!t?.aksi, aksi: t?.aksi, kena: t?.kena, tegak };
}
const WARNA = { palu: ['#9aa3ad', '#e8e2d2', '#f08a3c'], sabit: ['#5fae3c', '#8ad152', '#3f7d5e'], cangkul: ['#8a5d3c', '#6f492d', '#a9734a'], tanam: ['#8a5d3c', '#9ade5c'], panen: ['#ffd34d', '#9ade5c', '#ffffff'] };
function aksi(baru) {
  if (sibuk || jedaAksi > 0 || tumpuk.length || obrolan) return; const c = cari();
  if (c.benda?.id === 'teman') { if (!baru) return; tekan = false; return layarRobot(); } // tombol yang ditahan saat berkebun tidak membuka obrolan robot
  if (c.benda?.id === 'tebar') return tebarLuar(c.benda.x, c.benda.z);
  if (c.benda) { tekan = false; if (mancing) return tarikPancing(); if (c.benda.id === 'bijih') return pukulBijih(c.benda.ke); if (c.benda.id === 'perintis') return sapaPerintis(); if (c.benda.id === 'ternak') return sayangi(c.benda.ekor); return c.benda.siapa ? layarOrang(c.benda.siapa) : pakaiBenda(c.benda.id); }
  if (c.petak < 0) { if (k.alat === 'tangan') { tekan = false; return; } pandang.ayun('ayun'); bunyi('ayun'); jedaAksi = 0.4; return; }
  const kini = k, r = P.kerjakan(k, c.petak, c.tegak), semua = (r.kena || [c.petak]).map(pusatPetak), q = semua[0];
  if (r.gagal) { tekan = false; bunyi('gagal'); kabar(r.gagal); jedaAksi = 0.25; return; }
  const jenis = r.aksi === 'siram' ? 'tuang' : r.aksi === 'panen' || r.aksi === 'tanam' ? 'ambil' : 'ayun'; pandang.ayun(jenis); memanen = r.aksi === 'panen'; jedaAksi = jenis === 'tuang' ? 0.5 : 0.42; info.tuang = semua; if (jenis === 'ayun') bunyi('ayun'); if (jenis === 'tuang') bunyi('siram');
  setTimeout(() => {
    if (k !== kini || mode !== 'main') return; pandang.ladang(k); if (r.aksi !== 'siram') { bunyi(r.aksi); for (const s of semua) pandang.hambur(s.x, s.y + 0.25, s.z, WARNA[r.aksi], r.aksi === 'palu' ? 18 : semua.length > 1 ? 7 : 11, r.aksi === 'palu' ? 1.5 : 1); } if (r.aksi === 'palu') { pandang.goyang = 1; navigator.vibrate?.(18); }
    if (r.dapat) apung(q.x, q.y + 0.9, q.z, `<img src="${IKON.hasil[r.dapat]}" alt="">+${r.n}`); if (r.logam) apung(q.x, q.y + 0.9, q.z, `<img src="${IKON.logam}" alt="">+${r.logam}`); misiSelesai(r.misi); if (k.tenaga < 10 && k.tenaga + ALAT[k.alat].tenaga >= 10) kabar('Kamu mulai kelelahan. Makan atau tidur dulu.');
  }, jenis === 'ayun' ? 130 : 90);
}
function pakaiBenda(id) {
  if (id === 'air') { const n = P.isiAir(k); if (n) { bunyi('isi'); kabar(`Penyiram +${n}. Sisa air kapal ${k.tandon}.`, true); pandang.hambur(-5.5, 0.8, -4.9, ['#7fd4ff', '#bfeaff'], 14); jedaAksi = 0.5; } else kabar(k.air >= P.kapasitas(k) ? 'Penyiram masih penuh.' : 'Air kapal habis. Baru terkumpul lagi besok pagi.'); }
  else if (id === 'alga') { const r = P.makanAlga(k); if (r.gagal) { bunyi('gagal'); return kabar(r.gagal); } bunyi('makan'); pandang.ayun('ambil'); jedaAksi = 0.5; pandang.hambur(-14.05, 0.9, -5.3, ['#8ad152', '#c9f59a'], 10); kabar(`Kenyang +${r.kenyang}. Sisa alga ${k.alga} porsi.`, true); misiSelesai(r.misi); }
  else if (id === 'robot') periksaRobot();
  else if (id === 'sumber') { const n = P.isiSumber(k); if (n) { bunyi('isi'); kabar(`Penyiram +${n}. Mata air tidak pernah habis.`, true); pandang.hambur(-7.6, TANAH + 0.4, 17, ['#7fd4ff', '#bfeaff'], 14); jedaAksi = 0.5; } else kabar('Penyiram masih penuh.'); } else if (id === 'jeruk') pohonJeruk(); else if (id === 'wahana') periksaWahana(); else if (id === 'teras') { if (k.ruang.teras) dudukTeras(); else layarPerbaiki('teras'); }
  else if (id === 'dapur' || id === 'bengkel' || id === 'oksigen' || id === 'beku' || id === 'kandang' || id === 'kolam' || id === 'anjungan') layarPerbaiki(id); else if (id === 'kemudi') layarKemudi(); else if (id === 'radio') layarRadio(); else if (id === 'reaktor') layarReaktor(); else if (id === 'eram') layarEram(); else if (id === 'pakan') layarPakan(); else if (id === 'bibit') layarBibit(); else if (id === 'pancing') lemparPancing(); else if (id === 'sarang') { const r = P.ambilTelur(k); if (r.gagal) return kabar(r.gagal); bunyi('ambil'); pandang.ayun('ambil'); jedaAksi = 0.5; apung(-1.45, 1, 7.8, `<img src="${IKON.hasil.telur}" alt="">+${r.n}`); } else if (id.startsWith('kapsul_')) layarKapsul(id.slice(7)); else if (id === 'mesin') layarUdara(); else if (id === 'tempa') layarTempa(); else if (id === 'drone') layarDrone(); else if (id === 'kompor') layarDapur(); else if (id === 'makan') layarTas();
  else if (id === 'lab') layarLab(); else if (id === 'bank') layarBank(); else if (id === 'meja') layarCatatan();
  else if (id === 'kasur') buka(`<header><h2>${k.menit < 18 * 60 ? 'Tidur sekarang?' : 'Waktunya istirahat'}</h2></header><div class="isi"><p>${k.menit < 18 * 60 ? `Baru jam ${P.jam(k.menit)}. Kamu akan bangun besok pagi.` : k.menit > 24 * 60 ? 'Sudah lewat tengah malam, tenagamu besok tidak pulih penuh.' : 'Kamu bangun besok pagi dengan tenaga penuh.'}${P.kenyangBesok(k) < LAPAR ? ' <b>Perutmu akan kosong. Makan dulu supaya tenagamu pulih.</b>' : ''}</p><div class="dua"><button class="tbl" data-k="tutup">Belum</button><button class="tbl utama" data-k="ya">Tidur</button></div></div>`, { ya: () => { tutup(true); tidur(); } }, { kelas: 'kecil' });
}
function petunjuk() { // panah penunjuk selama misi pembuka
  if (tumpuk.length || obrolan) return null; const c = MISI[k.misi]?.hitung, di = (id, y) => { const b = BENDA.find((o) => o.id === id); return { x: b.x, y, z: b.z - 0.7 }; };
  if (k.alat === 'penyiram' && k.air === 0 && k.tandon > 0) return di('air', 2.75); if (c === 'makan' && k.alga && orang.x < -8.8) return di('alga', 2.5); if (c === 'tidur' || (c === 'makan' && k.alga)) return orang.x > -8.6 ? { x: -8.6, y: 3.2, z: -4.1 } : { x: -15.9, y: 1.9, z: -4.4 };
  if (k.ruang.bengkel && !k.robot && k.hitung.robotKabar && !P.halanganRobot(k) && orang.x < -8.8 && orang.z > 2.2) return { x: R.DOK.x, y: 1.7, z: R.DOK.z };
  const mampu = (r) => k.logam >= RUANGAN[r].logam && k.kredit >= RUANGAN[r].kredit, pintuB = { x: -8.6, y: 3.2, z: 4.3 }; if (c === 'perbaiki' && mampu('dapur')) return { x: 8.2, y: 3.2, z: -4.1 };
  const keBeku = () => (orang.x < 8.8 ? { x: 8.6, y: 3.2, z: -4.1 } : orang.x < 17.4 ? { x: 17.4, y: 3.2, z: -4.1 } : null); if (c === 'beku' && k.ruang.oksigen && mampu('beku')) return keBeku(); if (!c && k.ruang.beku && k.pangan >= PANGAN_BANGUN[P.jumlahOrang(k)]) return keBeku();
  if (['anjungan', 'radio', 'mesin', 'sabuk', 'mendarat'].includes(c)) { // jalannya jauh: tunjukkan pintu demi pintu
    if (!P.jumlahOrang(k) || (c === 'anjungan' && !(k.ruang.beku && mampu(c)))) return null; const perlu = c === 'anjungan' || pandang.pesanBaru || (c === 'mesin' ? k.bakar || Object.keys(k.hasil).some((id) => PAKAN[id]) : c === 'sabuk' ? P.diSabuk(k) : c === 'mendarat' && k.jalan.sisa <= 0 && P.syaratDarat(k).every(([, ada, n]) => ada >= n)); if (!perlu) return null;
    const pintu = [8.6, 17.4, 26.2].find((x) => orang.x < x + 0.2); if (pintu) return { x: pintu, y: 3.2, z: -4.1 }; return c === 'anjungan' ? null : pandang.pesanBaru ? { x: 27.7, y: 2.2, z: -5.6 } : c === 'mesin' && k.bakar < LAJU[1].bakar ? { x: 34, y: 2.6, z: -1.8 } : { x: 30.6, y: 2.2, z: -5.7 };
  }
  if (['luar', 'sapa', 'tanamluar', 'jeruk', 'teras'].includes(c)) {
    if (!k.mendarat || (c === 'teras' && !mampu('teras'))) return null; if (!orangLuar()) return orang.x < 8.8 || orang.z < 2.2 ? (orang.x > 26.2 ? { x: 26.2, y: 3.2, z: -4.1 } : orang.x > 17.4 ? { x: 17.4, y: 3.2, z: -4.1 } : orang.x > 8.8 ? { x: 8.6, y: 3.2, z: -4.1 } : { x: 8.6, y: 3.2, z: 4.3 }) : { x: 13.1, y: 1.7, z: 8.4 };
    return c === 'sapa' ? { x: perintis.x, y: TANAH + 2.5, z: perintis.z } : c === 'tanamluar' ? { x: 2, y: TANAH + 1.9, z: 17 } : c === 'jeruk' ? { x: BUKIT.x, y: TANAH + 1.9, z: BUKIT.z } : c === 'teras' ? { x: TERAS.x, y: TANAH + 2, z: TERAS.z } : null;
  }
  const g1 = { x: -4.2, y: 1.9, z: 6.9 }, g2 = { x: 4.2, y: 1.9, z: 6.9 }, depanX = orang.z > 7.1; if (c === 'kandang' || c === 'tetas' || c === 'kolam' || c === 'pancing') { if (!P.jumlahOrang(k)) return null; if (c === 'kandang') return k.ruang.bengkel && mampu(c) ? g1 : null; if (c === 'kolam') return k.ruang.bengkel && mampu(c) ? g2 : null; if (c === 'tetas') return k.eram || k.kredit < HEWAN.ayam.kredit || !k.ruang.kandang ? null : depanX && orang.x < 0 ? { x: -7.4, y: 2.1, z: 7.9 } : g1; return !k.ruang.kolam || mancing ? null : depanX && orang.x > 0 ? { x: 4.7, y: 1.5, z: 10.2 } : g2; }
  const pintuO = { x: 8.6, y: 3.2, z: 4.3 }; if (c === 'oksigen' && k.ruang.bengkel && mampu('oksigen')) return pintuO; if (c === 'saring' && k.ruang.oksigen) return orang.x > 8.8 && orang.z > 2.2 ? { x: 13.45, y: 1.9, z: 3.4 } : pintuO;
  if (c === 'bengkel' && mampu('bengkel')) return pintuB; if (k.ruang.bengkel && ((c === 'drone' && !k.drone && k.kredit >= RUTE.dekat.kredit) || (c === 'tempa' && ALAT_TEMPA.some((a) => !P.halanganTempa(k, a))))) return orang.x < -8.8 && orang.z > 2.2 ? (c === 'drone' ? { x: -16, y: 2.1, z: 3.5 } : { x: -13, y: 2.1, z: 3.2 }) : pintuB; if (c === 'masak' && P.jumlah(k.hasil)) return orang.x < 8.8 ? { x: 8.6, y: 3.2, z: -4.1 } : { x: 12.5, y: 2.1, z: -5.5 };
  if (c === 'kirim' && P.jumlah(k.hasil)) return di('bank', 2.3); if ((c === 'ambil' && P.jumlah(k.hasil)) || c === 'sintesa') return di('lab', 2.75); return null;
}

// ---- judul ----
function keJudul() { while (tumpuk.length) tutup(true); mode = 'judul'; document.body.dataset.mode = 'judul'; ganti('tema'); pandang.judul = true; slot = 0; teman = null; k = contohKebun(); pandang.gantiOrang(0); pandang.pegang('penyiram'); pandang.ladang(k, false); pandang.aturMusim(0); pandang.aturRuang({ dapur: true, bengkel: true, oksigen: true, beku: true }); mancing = null; aturWarga(); aturTernak([]); pandang.aturPlanet(null); pandang.aturMusim(0); ikonAlat(); Object.assign(orang, { x: 1.4, z: -0.4, arah: -0.5, laju: 0 }); gambarSlot(); }
function contohKebun() { const c = P.baru({ benih: 3 }), t = Object.keys(TANAMAN); c.menit = 17 * 60 + 25; c.petak.forEach((p, i) => { p.isi = null; const x = i % 10, y = Math.floor(i / 10); if (y > 5) return; p.olah = true; p.basah = (x + y) % 3 > 0; p.tanam = t[[3, 2, 1, 0, 4, 0][y]]; p.umur = 3 + (i * 7) % 6; p.siap = (i * 5) % 7 > 2; }); return c; }
$('tonton').addEventListener('click', async () => { if (sibuk || tumpuk.length) return; bunyi('tombol'); await putarPembuka(0); keJudul(); sibuk = false; });
function gambarSlot() {
  $('tonton').hidden = !S.setelan.pembuka && S.SLOT.every((n) => S.muat(n).kosong);
  $('slot').innerHTML = S.SLOT.map((n) => { const m = S.muat(n); if (m.kosong) return `<div class="brs"><button class="tbl${n === 1 ? ' utama' : ''}" data-baru="${n}"><span>Mulai baru<small>Slot ${n}</small></span></button></div>`; const s = m.k; return `<div class="brs"><button class="tbl utama" data-buka="${n}" ${m.rusak ? 'disabled' : ''}><span>${m.rusak ? 'Tidak bisa dibuka' : `Lanjut, ${aman(s.nama)}`}<small>${m.rusak ? m.pesan : `Hari ${P.tanggal(s.hari)} ${P.namaMusim(s).nama}, tahun ${P.tahun(s.hari)}`}</small></span></button><button class="tbl buang" data-buang="${n}" aria-label="Hapus slot ${n}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/></svg></button></div>`; }).join('');
}
// Di browser HP: layar penuh dan mendatar begitu mulai main. Di APK sudah begitu dari awal.
const layarPenuh = () => { if (location.hostname.endsWith('.invalid') || location.hash === '#uji' || !matchMedia('(pointer:coarse)').matches || document.fullscreenElement) return; document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.then(() => screen.orientation?.lock?.('landscape')).catch(() => {}); };
$('slot').addEventListener('click', (e) => { const d = e.target.closest('button')?.dataset; if (!d || sibuk) return; bunyi('tombol'); if (d.baru || d.buka) layarPenuh(); if (d.baru) layarBaru(+d.baru); if (d.buka) lanjutkan(+d.buka); if (d.buang) buka(`<header><h2>Hapus slot ${d.buang}?</h2></header><div class="isi"><p>Kebun di slot ini hilang selamanya.</p><div class="dua"><button class="tbl utama" data-k="tutup">Jangan</button><button class="tbl" data-k="ya">Hapus</button></div></div>`, { ya: () => { S.hapus(+d.buang); tutup(); gambarSlot(); } }, { kelas: 'kecil' }); });
function layarBaru(n) {
  let rupa = 0; if (!IKON.rupa.length) for (const r of [0, 1]) IKON.rupa[r] = fotoRupa(r);
  const o = buka(kepala('Siapa namamu?') + `<div class="isi"><input id="nama" maxlength="12" placeholder="Nama astronot" autocomplete="off" spellcheck="false"><div class="dua">${[0, 1].map((r) => `<button class="rupa" data-k="rupa" data-v="${r}" aria-pressed="${r === 0}" aria-label="Tampilan ${r + 1}"><img src="${IKON.rupa[r]}" alt=""></button>`).join('')}</div><button class="tbl utama" data-k="mulai">Mulai perjalanan</button></div>`, { rupa: (v) => { rupa = +v; bunyi('tombol'); o.l.querySelectorAll('.rupa').forEach((b, i) => b.setAttribute('aria-pressed', i === rupa)); }, mulai: () => { const nama = o.l.querySelector('input').value.trim() || 'Astronot'; tutup(true); mulaiBaru(n, nama, rupa); } }, { kelas: 'kecil' });
}
// Ikon alat mengikuti tingkatnya
const ikonTingkat = (a, t) => (t > 1 ? IKON.tingkat[a + t] ||= pandang.ikon(geoAlat(a, t), IKON.sudut[a]) : IKON.tingkat[a]);
function ikonAlat() { for (const a of ALAT_TEMPA) { IKON.tingkat[a] ||= IKON.alat[a]; IKON.alat[a] = ikonTingkat(a, k.tingkat[a]); } hudAkhir = aksiAkhir = ''; }
// Penumpang yang bangun ditaruh di tempatnya menurut jam. Berjalan sendiri lewat W.langkah.
let warga = [];
function aturWarga() { warga = Object.keys(k.penumpang).map((id) => W.taruh(id, k.menit)); pandang.aturWarga(k.penumpang); pandang.daftarWarga = warga; }
const wajah = (id) => id === 'robot' ? IKON.orang['robot' + k.robot.tingkat] ||= pandang.ikon(geoRobot(k.robot.tingkat, true), { miring: [0.12, 0.35] }) : (IKON.orang[id] ||= id === 'perintis' ? pandang.ikon(geoPerintis(), { miring: [0.3, 0.5] }) : pandang.fotoGrup(buatAstronot(id, pandang.mat).g));
function fotoRupa(r) { const a = buatAstronot(r, pandang.mat); return pandang.fotoGrup(a.g); }
function masuk(n, keadaan) { slot = n; k = keadaan; hudAkhir = ''; mode = 'main'; document.body.dataset.mode = 'main'; pandang.judul = false; pandang.gantiOrang(k.rupa); pandang.ladang(k, false); pandang.aturPlanet(k); pandang.aturMusim(P.musimKe(k.hari)); cekPesan(); tataDenah(); pandang.aturRuang(k.ruang); aturWarga(); aturTernak(); mancing = null; pandang.terbang = k.drone ? 1 : 0; ikonAlat(); const t = k.tempat; Object.assign(orang, t && lega(t.x, t.z, k.petak) ? { x: t.x, z: t.z, arah: +t.arah || 0 } : { x: BANGUN.x, z: BANGUN.z, arah: BANGUN.arah }); orang.laju = 0; aturTeman(); loncatKamera(); }
async function gantiLayar(f) { sibuk = true; $('gelap').classList.add('ya'); await tunggu(560); f(); await tunggu(150); $('gelap').classList.remove('ya'); await tunggu(350); sibuk = false; }
async function lanjutkan(n) { const m = S.muat(n); if (!m.k) return; await gantiLayar(() => { const { waktu, ...isi } = m.k; masuk(n, isi); }); if (m.cadangan) kabar('Simpanan terakhir rusak, jadi dipakai cadangan sebelumnya.'); }
// Pembuka diputar utuh pada kali pertama. Setelah itu ada tombol Lewati.
let pembuka = null;
const putarPembuka = (rupa) => putarFilm(() => new Pembuka(pandang, rupa, { teks: $('narasi'), tirai: $('tirai') }), null);
async function putarFilm(buat, lagu) {
  sibuk = true; ganti(lagu); $('gelap').classList.add('ya'); await tunggu(560); document.body.dataset.mode = 'pembuka'; $('tirai').style.opacity = 1; $('lewati').hidden = !S.setelan.pembuka; pembuka = buat(); const habis = pembuka.putar(); $('gelap').classList.remove('ya');
  await habis; pembuka = null; ganti(null); S.setelan.pembuka = true; S.simpanSetelan();
}
const lewati = () => { if (pembuka && S.setelan.pembuka) pembuka.tamat(); };
$('lewati').addEventListener('click', lewati);
async function mulaiBaru(n, nama, rupa) {
  await putarPembuka(rupa); const b = P.baru({ nama, rupa }); masuk(n, b); simpan(false); $('kelopak').classList.add('ya'); await tunggu(2700); $('kelopak').classList.remove('ya'); sibuk = false;
  await bicara([`${nama}? Syukurlah, kamu sadar. Aku Nara, komputer pesawat ini.`, 'Hantaman batu itu merusak dapur, bengkel, mesin udara, dan gudang makanan. Tabungmu ikut terbuka.', 'Penumpang lain masih tidur beku. Cuma kamu yang bangun, dan perjalanan kita masih tiga tahun.', 'Yang tersisa untuk dimakan cuma alga dari bioreaktor di sebelah kasurmu. Satu porsi sehari. Rasanya seperti kolam, tapi bikin kamu tetap hidup.', 'Satu porsi tidak cukup untuk sehari penuh. Sisanya harus kamu tanam sendiri.', 'Dari sekantong benih Bumi, yang masih hidup cuma bayam dan cabai. Delapan butir. Tidak ada gantinya.', 'Di kebun ada Lab Benih. Kalau yang delapan ini bertahan, kita bisa mencoba menghidupkan tanaman lain.', 'Sarapan dulu. Setelah itu keluar lewat pintu di sebelah kanan, kita bersihkan kebunnya.']);
}

// ---- masukan ----
pasangStik($('daerah'), $('stik')); tahan($('aksi'), (t) => { tekan = t; if (t) aksi(true); });
const buatTas = () => { if (!sibuk && !tumpuk.length && !obrolan) layarTas(); }, buatMenu = () => { if (!sibuk && !tumpuk.length && !obrolan) layarMenu(); };
$('tTas').addEventListener('click', buatTas); $('tMenu').addEventListener('click', buatMenu);
window.__kembali = () => { if (sabuk) return true; if (pembuka) { lewati(); return true; } if (obrolan) { lanjutObrol(); return true; } if (tumpuk.length) { if (!tumpuk.at(-1).wajib) tutup(); return true; } if (mode === 'main') { buatMenu(); return true; } return false; };
pasangKetik({
  tekan: (c, e) => { if (c === 'Escape') { e.preventDefault(); return window.__kembali(); } if (c === 'Enter' && e.target.id === 'nama') return e.target.closest('.panel').querySelector('.utama').click(); if (mode !== 'main' || tumpuk.length || obrolan) return; if (c === 'Space' || c === 'KeyE' || c === 'Enter') { e.preventDefault(); tekan = true; aksi(!e.repeat); } else if (c === 'KeyQ') alatBerikut(); else if (c === 'KeyB') buatTas(); else if (/^Digit[1-6]$/.test(c)) pilihAlat(URUT_ALAT[c.at(-1) - 1]); },
  lepas: (c) => { if (c === 'Space' || c === 'KeyE' || c === 'Enter') tekan = false; },
});
for (const n of ['pointerdown', 'keydown']) addEventListener(n, bangunkanSuara, { capture: true });
addEventListener('contextmenu', (e) => e.preventDefault()); addEventListener('resize', () => pandang.ukuran());

// ---- putaran utama ----
let lalu = performance.now(), aksiAkhir = '';
function maju(dt) {
  if (mode !== 'main') return; const jeda = sibuk || tumpuk.length || obrolan;
  if (obrolan && obrolan.huruf < obrolan.teks.length) { const a = Math.floor(obrolan.huruf); obrolan.huruf = Math.min(obrolan.teks.length, obrolan.huruf + dt * 48); if (Math.floor(obrolan.huruf / 4) > Math.floor(a / 4)) bunyi(obrolan.siapa === 'nara' || obrolan.siapa === 'robot' ? obrolan.siapa : 'orang'); $('obrol').querySelector('p').textContent = obrolan.teks.slice(0, Math.floor(obrolan.huruf)); }
  if (jeda) { orang.laju = 0; if (teman) teman.laju = 0; for (const w of [...warga, ...ternak]) w.laju = 0; info = { petak: -1, pancing: mancing, perintis, bijih, robot: teman }; return; }
  for (const w of warga) W.langkah(w, k.menit, dt, orang);
  for (const o of ternak) { const dx = orang.x - o.x, dz = orang.z - o.z; if (Math.hypot(dx, dz) < 0.95) { o.laju = 0; o.arah = Math.atan2(dx, dz); } else T.langkah(o, k.hewan[o.i], dt); }
  if (perintis) L.langkahPerintis(perintis, dt, orang); if (teman) majuTeman(dt);
  jedaAksi = Math.max(0, jedaAksi - dt); let j = Math.hypot(arah.x, arah.y); if (mancing) { if (j > 0.3 && mancing.umur > 0.6) mancing = null; else { j = 0; majuPancing(dt); } } orang.laju = j;
  if (j > 0) { orang.arah = Math.atan2(arah.x, arah.y); const v = LARI * dt * (pandang.gaya.ayun > 0.35 ? 0.3 : 1); geser(orang, arah.x * v, arah.y * v, k.petak); langkah += v; if (langkah > 0.85) { langkah = 0; bunyi('langkah'); } }
  if (orangLuar() && orang.z > 9.5) { if (!k.hitung.luar) { tekan = false; keluarPertama(); return; } if (P.hujan(k) && (bunyiHujan -= dt) <= 0) { bunyiHujan = 2.6; bunyi('hujan'); } }
  if (tekan) aksi();
  const c = cari(); info = { petak: c.petak, kena: c.kena, bisa: c.bisa, tuang: info.tuang, panah: petunjuk(), pancing: mancing, perintis, bijih, robot: teman };
  const teks = c.teks + '|' + (c.benda ? '' : c.aksi === 'panen' ? 'panen' : k.alat) + '|' + c.bisa; if (teks !== aksiAkhir) { aksiAkhir = teks; const e = $('aksi'); e.lastElementChild.textContent = c.teks; e.firstElementChild.hidden = !!c.benda; e.firstElementChild.src = c.aksi === 'panen' ? IKON.hasil[k.petak[c.petak].tanam] : IKON.alat[k.alat]; e.classList.toggle('redup', !c.bisa); }
  const malamLama = k.menit, kenyangLama = k.kenyang; if (P.maju(k, dt * MENIT_PER_DETIK)) { kabar('Kamu terlalu lelah...'); tidur(); } else if (malamLama < 1380 && k.menit >= 1380) kabar('Sudah jam 11 malam. Sebaiknya tidur.'); if (kenyangLama >= LAPAR && k.kenyang < LAPAR) kabar('Kamu mulai lapar. Makan alga atau hasil kebun.'); ganti(k.menit > 1130 ? 'malam' : 'kebun');
}
function bingkai(t) {
  requestAnimationFrame(bingkai); const dt = Math.min(0.1, Math.max(0, (t - lalu) / 1000)); lalu = t; maju(dt); if (pembuka) return pembuka.gambar(dt); if (sabuk) return sabuk.gambar(dt, arah, sabuk.diam || document.hidden); if (mode === 'main') { hud(); if (memanen && pandang.gaya.ayun <= 0) memanen = false; pandang.pegang(mancing || memanen || k.alat === 'tangan' ? null : k.alat, k.tingkat[k.alat]); } pandang.gambar(dt, k, orang, info);
}
keJudul(); bangunkanSuara(); requestAnimationFrame(bingkai); // di APK lagu langsung bunyi; di browser menunggu sentuhan pertama
if (location.hash === '#uji') window.__uji = { get k() { return k; }, set k(v) { k = v; pandang.ladang(k); }, orang, pandang, P, bicara, tidur, aturWarga, get pembuka() { return pembuka; }, keadaanLagu, get warga() { return warga; }, get ternak() { return ternak; }, get mancing() { return mancing; }, get sabuk() { return sabuk; }, get perintis() { return perintis; }, tataDenah, aturTeman, get teman() { return teman; }, aturTernak, get sibuk() { return sibuk; }, IKON };
