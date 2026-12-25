// Layar soal: pertanyaan, gambar, suara, jawaban, kamus kecil, petunjuk kalau salah, dan pilihan kelas.
// Salah tidak pernah dihukum: pertama kali diberi petunjuk, kedua kali ditunjukkan jawabannya lalu mencoba soal yang mirip.
import { Pelajaran, KELAS, angka, topik } from './soal.js';
import { suara } from './bicara.js';

const $ = (id) => document.getElementById(id);
const PUJIAN = ['Benar!', 'Hebat!', 'Mantap!', 'Pintar!', 'Keren!'];
const BIRU = '#2f74f2', TUA = '#14284b', KUNING = '#ffc400', PUCAT = '#dbe6f5';

// Ditampilkan dengan lambang yang dipakai di buku: x menjadi ×, 3/4 menjadi pecahan bersusun.
function tulis(e, teks) {
  e.replaceChildren(); const s = String(teks).replace(/ x /g, ' × ').replace(/ - /g, ' − ');
  for (const q of s.split(/(\d+\/\d+|__)/)) {
    if (q === '__') { const k = document.createElement('i'); k.className = 'kosongan'; k.textContent = '?'; e.append(k); } else if (/^\d+\/\d+$/.test(q)) { const [a, b] = q.split('/'), p = document.createElement('span'), x = document.createElement('b'), y = document.createElement('b'); p.className = 'pec'; p.setAttribute('role', 'img'); p.setAttribute('aria-label', `${a} per ${b}`); x.textContent = a; y.textContent = b; p.append(x, y); e.append(p); } else if (q) e.append(q);
  }
}

// ---- gambar (semua isinya angka dari soal.js) ----
const BENTUK = {
  apel: (w) => `<path d="M0-7C4-13 14-11 13-1 12 8 6 13 0 10-6 13-12 8-13-1-14-11-4-13 0-7z" fill="${w || '#f04438'}"/><path d="M0-7C0-11 2-14 4-15" stroke="#7a4526" stroke-width="2.500" fill="none" stroke-linecap="round"/><path d="M3-11c3-4 7-4 9-3-1 4-5 5-9 3z" fill="#35b24a"/>`,
  bola: (w) => `<circle r="12" fill="${w || '#ff8a1f'}"/><path d="M-12 0H12M0-12V12M-8.500-8.500C-3-4-3 4-8.500 8.500M8.500-8.500C3-4 3 4 8.500 8.500" stroke="#0003" stroke-width="2" fill="none"/>`,
  bintang: (w) => `<path d="M0-13 3.800-4.500 13-3.600 6 2.700 8.100 11.800 0 7-8.100 11.800-6 2.700-13-3.600-3.800-4.500z" fill="${w || KUNING}"/>`,
  balon: (w) => `<path d="M0 6c3 3-3 5 0 9" stroke="#51648a" stroke-width="1.500" fill="none"/><path d="M0-14c7 0 10 5 10 10C10 2 4 6 0 6S-10 2-10-4C-10-9-7-14 0-14zM-3 9 0 5 3 9z" fill="${w || '#ff5f9e'}"/><path d="M-5-7c0-2 1-3 3-4" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>`,
};
const svg = (w, h, isi) => `<svg viewBox="0 0 ${w} ${h}" style="aspect-ratio:${w}/${h};max-width:${w * 1.6}px" aria-hidden="true">${isi}</svg>`;
const teks = (x, y, s, u = 14, w = TUA, o = '') => `<text x="${x}" y="${y}" font-size="${u}" fill="${w}" text-anchor="middle" font-weight="700" ${o}>${s}</text>`;
const batang = (x, y, l, t, [a, b], w = BIRU) => Array.from({ length: b }, (_, i) => `<rect x="${x + (i * l) / b}" y="${y}" width="${l / b}" height="${t}" fill="${i < a ? w : '#fff'}" stroke="${TUA}" stroke-width="1.500"/>`).join('');
const susun = (x, y, [a, b]) => `${teks(x, y - 4, a, 15)}<path d="M${x - 9} ${y}h18" stroke="${TUA}" stroke-width="2"/>${teks(x, y + 14, b, 15)}`;
let fotoKata = () => ''; // gambar 3D dari src/gambar.js
const LUKIS = {
  foto: ({ k }) => `<img src="${fotoKata(k)}" alt="" draggable="false">`,
  warna: ({ w }) => svg(100, 100, `<path d="M50 7c18-5 23 12 36 17 14 6 7 20 6 30-1 13 4 25-12 30-12 4-19 11-33 9-15-2-28 0-35-13C5 67 13 58 11 47 9 33 12 27 26 23 38 19 37 11 50 7z" fill="${w}" stroke="${TUA}" stroke-width="3"/><path d="M30 38c5-8 12-10 19-11" stroke="${w === '#ffffff' ? '#dfe6ee' : '#ffffffaa'}" stroke-width="6" stroke-linecap="round" fill="none"/>`),
  // nomor: diberi angka 1, 2, 3...; beda: mulai urutan itu dibedakan; coret: sekian yang terakhir dicoret
  benda({ n, b, nomor, beda, coret }) {
    const per = n > 10 ? 10 : 5, T = nomor ? 46 : 32, baris = Math.ceil(n / per), lb = Math.min(n, per) * 32 + (per === 10 ? 10 : 0); let s = '';
    for (let i = 0; i < n; i++) {
      const k = i % per, x = 16 + k * 32 + (k >= 5 ? 10 : 0), y = 16 + Math.floor(i / per) * T, hilang = coret && i >= n - coret;
      s += `<g transform="translate(${x} ${y})"${hilang ? ' opacity=".45"' : ''}>${beda !== undefined && i >= beda ? `<circle r="15.500" fill="#ffe9a8"/>` : ''}<g transform="scale(${beda !== undefined && i >= beda ? 0.85 : 1})">${BENTUK[b]()}</g></g>`;
      if (hilang) s += `<path d="M${x - 12} ${y + 12}l24-24" stroke="#d8342a" stroke-width="4" stroke-linecap="round"/>`; if (nomor) s += teks(x, y + 27, i + 1, 13);
    }
    return svg(lb, baris * T, s);
  },
  garis({ l }) { const m = l[l.length - 1]; return svg(300, 52, `<path d="M8 18H292m-7-6 7 6-7 6" stroke="${TUA}" stroke-width="2.500" fill="none"/>` + l.map((n, i) => { const x = 20 + (n / m) * 245, geser = i && (n - l[i - 1]) / m < 0.09 ? 0 : 0; return `<circle cx="${x + geser}" cy="18" r="6" fill="${BIRU}"/>`; }).join('') + l.map((n, i) => { let x = 20 + (n / m) * 245; if (i < l.length - 1 && ((l[i + 1] - n) / m) * 245 < 24) x -= 8; if (i && ((n - l[i - 1]) / m) * 245 < 24) x += 8; return teks(x, 44, n, 17); }).join('')); },
  puluhan({ n }) { const p = Math.floor(n / 10), s = n % 10, L = p * 17 + 14 + Math.ceil(s / 5) * 14; let h = ''; for (let i = 0; i < p; i++) for (let j = 0; j < 10; j++) h += `<rect x="${2 + i * 17}" y="${2 + j * 11}" width="12" height="11" fill="${BIRU}" stroke="#fff" stroke-width="1.500"/>`; for (let i = 0; i < s; i++) h += `<rect x="${p * 17 + 12 + Math.floor(i / 5) * 14}" y="${101 - (i % 5) * 13}" width="12" height="11" fill="${KUNING}" stroke="#fff" stroke-width="1.500"/>`; return svg(L, 114, h); },
  kelompok({ a, b }) {
    const kol = b > 6 ? 5 : Math.min(b, 3), brs = Math.ceil(b / kol), W = kol * 17 + 10, H = brs * 17 + 10, per = a > 3 ? 3 : a; let s = '';
    for (let i = 0; i < a; i++) { const x = (i % per) * (W + 8), y = Math.floor(i / per) * (H + 8); s += `<rect x="${x + 1}" y="${y + 1}" width="${W - 2}" height="${H - 2}" rx="8" fill="#fff3c4" stroke="#d99a00" stroke-width="2"/>`; for (let j = 0; j < b; j++) s += `<circle cx="${x + 13.500 + (j % kol) * 17}" cy="${y + 13.500 + Math.floor(j / kol) * 17}" r="6.500" fill="#ff8a1f"/>`; }
    return svg(per * (W + 8) - 8, Math.ceil(a / per) * (H + 8) - 8, s);
  },
  jam({ jam, menit }) {
    let s = `<circle cx="70" cy="70" r="66" fill="#fff" stroke="${BIRU}" stroke-width="7"/>`;
    for (let i = 0; i < 60; i++) { const a = (i * Math.PI) / 30, r = i % 5 ? 59 : 56; s += `<path d="M${70 + Math.sin(a) * 61} ${70 - Math.cos(a) * 61}L${70 + Math.sin(a) * r} ${70 - Math.cos(a) * r}" stroke="${TUA}" stroke-width="${i % 5 ? 1 : 2.5}"/>`; }
    for (let i = 1; i <= 12; i++) { const a = (i * Math.PI) / 6; s += teks(70 + Math.sin(a) * 46, 70 - Math.cos(a) * 46 + 5.5, i, 15); }
    const j = (a, r, w, t) => `<path d="M70 70L${70 + Math.sin(a) * r} ${70 - Math.cos(a) * r}" stroke="${w}" stroke-width="${t}" stroke-linecap="round"/>`;
    return svg(140, 140, s + j(((jam % 12) + menit / 60) * (Math.PI / 6), 27, TUA, 7) + j((menit * Math.PI) / 30, 41, '#d8342a', 4.500) + `<circle cx="70" cy="70" r="5" fill="${TUA}"/>`);
  },
  uang({ l }) {
    const W = { 500: '#dfe6ee', 1000: '#d5e8c4', 2000: '#d3d9e4', 5000: '#ecd2a9' }; let x = 0, s = '';
    for (const n of l) if (n === 500) { s += `<circle cx="${x + 27}" cy="27" r="25" fill="${W[n]}" stroke="#8fa1bf" stroke-width="3"/>${teks(x + 27, 33, n, 17)}`; x += 60; } else { s += `<rect x="${x + 1.5}" y="4" width="92" height="46" rx="6" fill="${W[n]}" stroke="#51648a" stroke-width="2.500"/><rect x="${x + 7}" y="9.500" width="81" height="35" rx="3" fill="none" stroke="#51648a55" stroke-width="1.500"/>${teks(x + 47.5, 33.5, angka(n), 19)}`; x += 100; }
    return l.length > 2 ? dua(l, s) : svg(x - 5, 54, s);
  },
  pecahan({ a, b }) { let s = ''; for (let i = 0; i < b; i++) { const p = (k) => [70 + Math.sin((k * 2 * Math.PI) / b) * 62, 66 - Math.cos((k * 2 * Math.PI) / b) * 62]; const [x, y] = p(i), [q, z] = p(i + 1); s += `<path d="M70 66L${x} ${y}A62 62 0 ${b === 1 ? 1 : 0} 1 ${q} ${z}z" fill="${i < a ? '#ff8a1f' : '#fff'}" stroke="${TUA}" stroke-width="2.500" stroke-linejoin="round"/>`; } return svg(140, 132, s); },
  batang({ l }) { return svg(260, l.length * 42, l.map((p, i) => batang(36, 8 + i * 42, 220, 26, p) + susun(16, 20 + i * 42, p)).join('')); },
  petak({ p, l, isi }) {
    const u = Math.min(170 / p, 95 / l), W = p * u, H = l * u; let s = `<rect x="40" y="4" width="${W}" height="${H}" fill="#cfe3ff"/>`;
    if (isi) { for (let i = 1; i < p; i++) s += `<path d="M${40 + i * u} 4v${H}" stroke="#7fa8ea" stroke-width="1.500"/>`; for (let i = 1; i < l; i++) s += `<path d="M40 ${4 + i * u}h${W}" stroke="#7fa8ea" stroke-width="1.500"/>`; }
    return svg(W + 46, H + 28, `${s}<rect x="40" y="4" width="${W}" height="${H}" fill="none" stroke="${BIRU}" stroke-width="4"/>${teks(40 + W / 2, H + 23, `${p} cm`, 15)}${teks(18, 9 + H / 2, `${l} cm`, 15)}`);
  },
};
function dua(l) { const t = Math.ceil(l.length / 2), a = LUKIS.uang({ l: l.slice(0, t) }), b = LUKIS.uang({ l: l.slice(t) }); return `<span class="susunan">${a}${b}</span>`; }

export class PanelSoal {
  // simpan(data) dipanggil tiap kemajuan berubah
  constructor({ data, simpan, bunyi, foto }) {
    fotoKata = foto; this.mapel = 'mat'; this.kenal = new Set();
    this.muat(data); this.simpan = simpan; this.bunyi = bunyi; this.selesai = null;
    this.d = $('dSoal'); this.k = $('dKelas');
    for (const n of KELAS) { const b = document.createElement('button'); b.type = 'button'; b.className = 'kelas'; b.innerHTML = `<small>Kelas</small><b>${n}</b>`; b.addEventListener('click', () => { this.pel.aturKelas(n, this.mapel); this.simpan(this.pel.data); this.bunyi('cek'); this.k.close(); }); $('isiKelas').append(b); }
    this.k.addEventListener('close', () => { if (!this.selesai) return; if (!this.pel.kelas(this.mapel)) this.akhir(false); else if (this.soal?.kelas !== this.pel.kelas(this.mapel)) this.baru(); });
    this.d.addEventListener('close', () => this.akhir(false));
    $('gantiKelas').addEventListener('click', () => { this.bunyi('tombol'); this.pilihKelas(); }); $('nantiSoal').addEventListener('click', () => { this.bunyi('tombol'); this.d.close(); });
    $('miripSoal').addEventListener('click', () => { this.bunyi('tombol'); this.pasang(this.pel.serupa(this.soal), true); });
    $('dengarSoal').addEventListener('click', () => suara.ucap(this.soal.suara, true));
    $('bukaKamus').addEventListener('click', () => { this.bunyi('tombol'); this.kamus(true); }); $('siapSoal').addEventListener('click', () => { this.bunyi('tombol'); this.kamus(false); this.bacakan(); });
    $('pasangSuara').addEventListener('click', () => suara.pasang());
    suara.saatBerubah(() => { if (this.soal && this.d.open) this.cekSuara(); });
  }
  muat(data) { this.pel = new Pelajaran(data); }
  // Tanpa suara Inggris, soal dengar menjadi soal baca.
  cekSuara() {
    const s = this.soal, ing = this.mapel === 'ing', bisu = !!s.dengar && suara.bisa;
    $('dengarSoal').hidden = !s.suara || suara.status === 'tidak'; $('dengarSoal').classList.toggle('besar', bisu); $('besarSoal').hidden = !s.besar || bisu;
    if (ing) tulis($('tanyaSoal'), suara.bisa ? s.tanya : s.tanya.replace(/^Dengar, lalu/, 'Baca, lalu').replace('Baca dan dengar', 'Baca'));
    $('tanpaSuara').hidden = !ing || suara.bisa || !this.diKamus; $('pasangSuara').hidden = !suara.bisaPasang;
  }
  bacakan() { if (this.soal?.suara) suara.ucap(this.soal.suara); }
  kamus(ya) {
    const t = topik(this.soal.id); this.diKamus = ya; $('kamus').hidden = !ya; $('badanSoal').hidden = ya; $('nantiSoal').hidden = this.beres || ya; $('bukaKamus').hidden = ya || !t.kamus || this.beres;
    if (this.salah) $('petunjukSoal').hidden = ya; suara.diam(); this.cekSuara(); if (!ya) return;
    $('isiKamus').replaceChildren(...t.kamus.map(({ k, a, g }) => { const b = document.createElement('button'), h = document.createElement('b'), i = document.createElement('span'); b.type = 'button'; if (g) b.innerHTML = LUKIS[g.j](g); else b.className = 'polos'; if (/^\S{10,}$/.test(k)) b.classList.add('rapat'); h.textContent = k; i.textContent = a; b.append(h, i); b.addEventListener('click', () => { suara.ucap(k, true); for (const q of $('isiKamus').children) q.classList.toggle('dipilih', q === b); }); return b; }));
    $('isiKamus').classList.toggle('melebar', t.kamus.some((q) => q.k.length > 16)); $('isiKamus').scrollTop = 0; this.d.scrollTop = 0;
  }
  pilihKelas() { for (const [i, b] of [...$('isiKelas').children].entries()) b.setAttribute('aria-pressed', this.pel.kelas(this.mapel) === i + 1); this.k.showModal(); }
  buka(selesai, mapel = 'mat') { this.selesai = selesai; this.mapel = mapel; this.soal = null; this.salah = 0; if (mapel === 'ing') suara.siapkan(); if (this.pel.kelas(mapel)) this.baru(); else this.pilihKelas(); }
  get terbuka() { return this.d.open || this.k.open; }
  tutup() { this.selesai = null; suara.diam(); clearTimeout(this.jeda); if (this.k.open) this.k.close(); if (this.d.open) this.d.close(); }
  catatSekali() { if (!this.soal || this.mirip || this.beres) return; this.beres = true; this.pel.catat(this.soal, this.salah); this.simpan(this.pel.data); }
  akhir(ok) {
    const f = this.selesai; this.selesai = null; if (f && !ok && this.salah) this.catatSekali(); // salah lalu pergi: soalnya tetap muncul lagi nanti
    clearTimeout(this.jeda); if (this.d.open) this.d.close(); if (f && !ok) suara.diam(); f?.(ok); }
  baru() {
    const s = this.pel.soal(Math.random, this.mapel), baruKenal = topik(s.id).kamus && !this.pel.keadaan(s.id)[3] && !this.kenal.has(s.id);
    this.pasang(s, false); if (!this.d.open) this.d.showModal();
    if (baruKenal) { this.kenal.add(s.id); this.kamus(true); } else this.bacakan(); // topik yang belum pernah dicoba: kenalan dulu dengan kata-katanya
  }
  lukis(e, g) { e.innerHTML = g ? LUKIS[g.j](g) : ''; e.hidden = !g; }
  pasang(s, mirip) {
    this.soal = { ...s, kelas: this.pel.kelas(this.mapel) }; this.salah = 0; this.mirip = mirip; this.beres = false;
    $('gantiKelas').firstChild.textContent = `Kelas ${this.pel.kelas(this.mapel)}`; $('gantiKelas').disabled = !!this.pel.data.kunci; $('topikSoal').textContent = topik(s.id).nama;
    tulis($('tanyaSoal'), s.tanya); tulis($('besarSoal'), s.besar || ''); $('besarSoal').className = (s.besar || '').length > 14 ? 'kalimat' : s.besar?.length > 10 && /[a-z]{6}/.test(s.besar) ? 'sedang' : ''; this.lukis($('gambarSoal'), s.gambar);
    $('petunjukSoal').hidden = $('miripSoal').hidden = true; $('petunjukSoal').className = ''; $('nantiSoal').hidden = false;
    $('jawabSoal').replaceChildren(...s.pilihan.map((q) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.q = q; const g = s.lihat?.[q]; if (g) { b.innerHTML = LUKIS[g.j](g); b.setAttribute('aria-label', `Gambar ${s.pilihan.indexOf(q) + 1}`); } else tulis(b, q); b.addEventListener('click', () => this.jawab(b, q)); return b; }));
    $('jawabSoal').className = s.lihat ? `bergambar${s.pilihan.length === 3 ? ' bertiga' : ''}` : s.panjang ? 'panjang' : s.pilihan.some((q) => q.length > 8) ? 'rapat' : ''; this.cekSuara(); this.kamus(false); if (mirip) this.bacakan();
    this.d.scrollTop = 0;
  }
  petunjuk(judul, isi, g, kelas = '') { $('judulPetunjuk').textContent = judul; tulis($('isiPetunjuk'), isi); this.lukis($('gambarPetunjuk'), g); $('petunjukSoal').className = kelas; $('petunjukSoal').hidden = false; }
  jawab(b, q) {
    if (this.beres) return; const s = this.soal, semua = [...$('jawabSoal').children];
    if (q === s.benar) {
      this.catatSekali(); this.beres = true; b.classList.add('benar'); semua.forEach((x) => { x.disabled = true; }); this.bunyi('benar');
      this.petunjuk(PUJIAN[Math.floor(Math.random() * PUJIAN.length)], s.jelas || '', null, 'hore'); $('nantiSoal').hidden = $('bukaKamus').hidden = true; $('petunjukSoal').scrollIntoView({ block: 'nearest' }); if (s.ucap) setTimeout(() => suara.ucap(s.ucap), 450); this.jeda = setTimeout(() => this.akhir(true), s.ucap ? 2300 : 1000); return;
    }
    this.salah++; b.classList.add('salah'); b.disabled = true; this.bunyi('salah');
    if (this.salah < 2) this.petunjuk('Belum tepat. Coba lihat ini:', s.petunjuk, s.gambarPetunjuk), s.bunyiPetunjuk && setTimeout(() => suara.ucap(s.bunyiPetunjuk), 350);
    else {
      this.catatSekali(); this.beres = true;
      semua.forEach((x) => { x.disabled = true; if (x.dataset.q === s.benar) x.classList.add('benar'); }); this.petunjuk('Ini jawabannya. Yuk coba yang mirip!', s.jelas || s.petunjuk, s.jelas ? null : s.gambarPetunjuk); if (s.ucap) setTimeout(() => suara.ucap(s.ucap), 350); $('miripSoal').hidden = false; $('nantiSoal').hidden = $('bukaKamus').hidden = true;
    }
    $('petunjukSoal').scrollIntoView({ block: 'nearest' }); if (!$('miripSoal').hidden) $('miripSoal').scrollIntoView({ block: 'nearest' });
  }
}
