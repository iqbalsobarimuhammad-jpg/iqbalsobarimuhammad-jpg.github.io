// Layar Aturan: menyusun kalimat JIKA ... MAKA ... dengan mengetuk, tanpa mengetik kode.
import { JIKA, MAKA, MAKS_ATURAN, MAKS_TEKS, bagianBaru, aturan } from './aturan.js';
import { ISI_PETI } from './permainan.js';
import { TIPE, WARNA, NAMA_WARNA } from './blok.js';
import { ikon } from './ikon.js';

const el = (tag, kelas, teks) => { const e = document.createElement(tag); if (kelas) e.className = kelas; if (teks !== undefined) e.textContent = teks; return e; };
const PELANGI = 'conic-gradient(#f04438,#ffd02e,#35b24a,#2f74f2,#8a55ee,#f04438)';
const kecil = (w) => NAMA_WARNA[w].toLowerCase();

export class PanelAturan {
  // gambar(id) -> url gambar benda; berubah() dipanggil tiap ada perubahan
  constructor({ gambar, bunyi, berubah }) {
    Object.assign(this, { gambar, bunyi, berubah });
    this.w = document.getElementById('isiAturan'); this.d = document.getElementById('dAturan'); this.p = document.getElementById('dPilih');
    document.getElementById('tambahAturan').addEventListener('click', () => this.tambah());
    document.getElementById('tutupPilih').addEventListener('click', () => this.p.close());
  }
  buka(dunia) { this.dunia = dunia; this.susun(); this.d.showModal(); }
  ubah() { this.berubah(); this.susun(); }
  gambarUntuk(q) {
    if (typeof q.gambar === 'string') { const s = el('span', 'ik'); s.innerHTML = ikon(q.gambar); return s; }
    const i = el('img'); i.src = this.gambar(q.gambar); i.alt = ''; return i;
  }
  // Warna awal: yang sudah ada di map, supaya langsung jalan.
  baru(daftar, t) { const b = bagianBaru(daftar, t), q = daftar[t]; if (q.w) b.w = this.dunia.warnaDipakai(q.w)[0] ?? 0; return b; }
  tambah(r) {
    if (this.dunia.aturan.length >= MAKS_ATURAN) return;
    this.bunyi('taruh'); this.dunia.aturan.push(r || { jika: this.baru(JIKA, 'koin'), maka: this.baru(MAKA, 'buka') }); this.ubah();
    this.w.lastElementChild?.scrollIntoView({ block: 'nearest' });
  }
  masalah(r) {
    const d = this.dunia, h = [];
    for (const [daftar, b] of [[JIKA, r.jika], [MAKA, r.maka]]) {
      const w = daftar[b.t].w; if (w && !d.warnaDipakai(w).includes(b.w)) h.push(`Taruh dulu ${TIPE[w].nama.toLowerCase()} warna ${kecil(b.w)} di map.`);
    }
    if (r.jika.t === 'koin') { const n = d.hitung(43) + ISI_PETI * (d.hitung(54) + d.hitung(56)); if (!n) h.push('Taruh dulu koin di map.'); else if (r.jika.n > n) h.push(`Koin di map baru ada ${n}.`); }
    if (r.jika.t === 'jawab' && ![53, 54, 55, 56].some((t) => d.hitung(t))) h.push('Taruh dulu gerbang atau peti soal di map.');
    if (r.jika.t === 'musuh') { const n = d.hitung(47); if (!n) h.push('Taruh dulu musuh di map.'); else if (r.jika.n > n && !d.aturan.some((a) => a.maka.t === 'kejar')) h.push(`Musuh di map baru ada ${n}.`); }
    if (r.maka.t === 'kejar' && !d.hitung(47)) h.push('Taruh dulu musuh di map.');
    if (r.maka.t === 'pesan' && !r.maka.teks.trim()) h.push('Isi dulu tulisannya.');
    return h;
  }
  susun() {
    const a = this.dunia.aturan; this.w.replaceChildren();
    if (!a.length) {
      const k = el('div', 'ide'); k.append(el('p', '', 'Belum ada aturan. Pilih contoh ini, atau buat sendiri:'));
      const w = (t) => this.dunia.warnaDipakai(t)[0] ?? 0;
      for (const [teks, r] of [['Semua koin terkumpul, pintu terbuka', () => aturan('koin', 0, 'buka', w(46))], ['Tombol diinjak, balok ajaib muncul', () => aturan('tombol', w(48), 'muncul', w(49))], ['60 detik habis, pemain kalah', () => aturan('waktu', 60, 'kalah')]]) {
        const b = el('button', 'pilih', teks); b.type = 'button'; b.addEventListener('click', () => this.tambah(r())); k.append(b);
      }
      this.w.append(k);
    }
    a.forEach((r, i) => {
      const k = el('article', 'aturan');
      k.append(this.ruas('JIKA', 'jika', JIKA, r), this.ruas('MAKA', 'maka', MAKA, r));
      const awas = el('p', 'awas'); awas.textContent = this.masalah(r).join(' '); k.append(awas);
      const x = el('button', 'buang'); x.type = 'button'; x.innerHTML = ikon('tutup'); x.setAttribute('aria-label', `Hapus aturan ${i + 1}`);
      x.addEventListener('click', () => { this.bunyi('hapus'); a.splice(i, 1); this.ubah(); }); k.append(x); this.w.append(k);
    });
    document.getElementById('tambahAturan').disabled = a.length >= MAKS_ATURAN;
  }
  ruas(kata, kunci, daftar, r) {
    const b = r[kunci], q = daftar[b.t], w = el('div', `ruas ${kunci}`), isi = el('div', 'rinci');
    const t = el('button', 'apa'); t.type = 'button'; t.append(this.gambarUntuk(q), el('span', '', q.nama));
    t.addEventListener('click', () => this.pilihJenis(kata, daftar, (j) => { r[kunci] = this.baru(daftar, j); this.ubah(); }));
    isi.append(t);
    if (q.w) {
      const c = el('button', 'warnai', NAMA_WARNA[b.w]); c.type = 'button'; const s = el('i'); s.style.background = WARNA[b.w] || PELANGI; c.prepend(s);
      c.addEventListener('click', () => this.pilihWarna(q.w, (n) => { b.w = n; this.ubah(); })); isi.append(c);
    }
    if (q.n) isi.append(this.angka(q.n, b, r, w));
    if (q.teks) {
      const n = el('input'); n.maxLength = MAKS_TEKS; n.value = b.teks; n.placeholder = 'Tulis di sini...'; n.setAttribute('aria-label', 'Tulisan yang ditampilkan');
      n.addEventListener('input', () => { b.teks = n.value; this.berubah(); w.parentElement.querySelector('.awas').textContent = this.masalah(r).join(' '); });
      n.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); n.blur(); } }); isi.append(n);
    }
    w.append(el('b', '', kata), isi); return w;
  }
  angka(q, b, r, w) {
    const k = el('div', 'angka'), v = el('output'), tulis = () => { v.textContent = q.semua && !b.n ? 'semua' : `${b.n}${q.satuan ? ` ${q.satuan}` : ''}`; };
    const geser = (s) => { const lo = q.semua ? 0 : q.min; b.n = Math.max(lo, Math.min(q.max, b.n + s * q.langkah)); tulis(); this.berubah(); w.parentElement.querySelector('.awas').textContent = this.masalah(r).join(' '); };
    const tb = (ik, s, label) => {
      const x = el('button'); x.type = 'button'; x.innerHTML = ikon(ik); x.setAttribute('aria-label', label); let jam = 0, ditahan = false;
      const stop = () => { clearTimeout(jam); };
      x.addEventListener('pointerdown', () => { ditahan = false; let jeda = 130; const lagi = () => { if (!x.isConnected) return; ditahan = true; geser(s); jeda = Math.max(35, jeda - 8); jam = setTimeout(lagi, jeda); }; jam = setTimeout(lagi, 450); });
      for (const e of ['pointerup', 'pointercancel', 'pointerleave']) x.addEventListener(e, stop);
      x.addEventListener('click', () => { if (!ditahan) { geser(s); this.bunyi('tombol'); } ditahan = false; }); return x;
    };
    tulis(); k.append(tb('kurang', -1, 'Kurangi'), v, tb('tambah', 1, 'Tambah')); return k;
  }
  pilihan(judul, tombol) { document.getElementById('judulPilih').textContent = judul; const g = document.getElementById('isiPilih'); g.replaceChildren(...tombol); this.p.showModal(); this.p.scrollTop = 0; }
  pilihJenis(kata, daftar, f) {
    this.bunyi('tombol');
    this.pilihan(`${kata}...`, Object.entries(daftar).map(([t, q]) => { const b = el('button', 'jenis'); b.type = 'button'; b.append(this.gambarUntuk(q), el('span', '', q.nama)); b.addEventListener('click', () => { this.p.close(); this.bunyi('tombol'); f(t); }); return b; }));
  }
  pilihWarna(tipe, f) {
    this.bunyi('tombol'); const ada = this.dunia.warnaDipakai(tipe), urut = [...ada, ...WARNA.keys()].filter((w, i, a) => a.indexOf(w) === i);
    this.pilihan(`${TIPE[tipe].nama} warna apa?`, urut.map((w) => { const b = el('button', 'jenis'); b.type = 'button'; const s = el('i'); s.style.background = WARNA[w] || PELANGI; b.append(s, el('span', '', NAMA_WARNA[w])); if (ada.includes(w)) b.append(el('small', '', 'ada di map')); b.addEventListener('click', () => { this.p.close(); this.bunyi('warna'); f(w); }); return b; }));
  }
}
