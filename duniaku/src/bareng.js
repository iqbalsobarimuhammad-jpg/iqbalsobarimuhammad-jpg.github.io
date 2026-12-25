// Layar "Main bareng": buat ruang, cari ruang, izin masuk, pilih map, dan hasil permainan bersama.
import { buatJala, bisaDekat, diAplikasi } from './jala.js';
import { JalaAwan, SERVER, diWeb, rapikanKode, tampilKode } from './awan.js';
import { Ruang, SAPAAN, rapikanPanggilan } from './ruang.js';
import { rapikanTokoh } from './tokoh.js';
import { rapikanNama } from './dunia.js';
import { CONTOH, buatContoh } from './contoh.js';
import { ikon } from './ikon.js';

const $ = (id) => document.getElementById(id);
const el = (tag, kelas, teks) => { const e = document.createElement(tag); if (kelas) e.className = kelas; if (teks !== undefined) e.textContent = teks; return e; };
const SUDUT = { y: 1.2, jarak: 2.9 };
const TOLAK = { versi: 'Versi DuniaKu di kedua HP berbeda. Pasang versi terbaru di semua HP.', penuh: 'Ruangnya sudah penuh (8 pemain).', tolak: 'Tuan rumah belum mengizinkan kamu masuk.' };
const KABAR = {
  izin: 'Izin belum diberikan, jadi HP teman hanya bisa ditemukan kalau semua HP memakai WiFi atau hotspot yang sama.',
  lokasi: 'Nyalakan Lokasi di HP ini supaya HP teman lewat Bluetooth bisa ditemukan.',
  tanpaLayanan: 'HP ini tidak punya layanan Google Play, jadi pakai WiFi atau hotspot yang sama.',
  radio: 'Bluetooth sedang bermasalah. Matikan lalu nyalakan lagi, atau pakai WiFi atau hotspot yang sama.',
};

const GAGAL_ONLINE = {
  internet: 'Belum tersambung ke internet. Periksa WiFi atau kuota, lalu coba lagi.', takada: 'Kode ruang itu tidak ditemukan. Periksa lagi hurufnya.', tunggu: 'HP tuan rumah sedang tidak tersambung. Coba lagi sebentar.',
  penuh: 'Ruangnya sudah penuh.', habis: 'Ruangnya sudah ditutup.', sibuk: 'Server sedang ramai. Coba lagi sebentar.',
};
const bisaJauh = !!SERVER && (diAplikasi || diWeb || location.hash.startsWith('#uji-online'));
const bisaBareng = bisaDekat || bisaJauh;

export class Bareng {
  // alat: { v, pesan, bunyi, ke, bukaRumah, mulaiMain, simpan, tokoh(), jam }
  constructor(alat) {
    Object.assign(this, alat); this.ruang = null; this.antre = []; this.foto = new Map();
    $('bBareng').hidden = !bisaBareng; if (!bisaBareng) return;
    const k = (id, f) => $(id).addEventListener('click', () => { this.bunyi('tombol'); f(); });
    k('bBareng', () => this.buka()); k('keluarBareng', () => this.mundur());
    k('buatRuang', () => this.buatRuang()); k('cariRuang', () => this.cariRuang()); k('mulaiBareng', () => this.mulai());
    k('lanjutB', () => $('dJedaB').close()); k('ulangB', () => { $('dJedaB').close(); this.mulai(true); }); k('ruangB', () => this.keRuang()); k('keluarB', () => this.keluar());
    k('lagiHasil', () => { $('dHasil').close(); this.mulai(true); }); k('ruangHasil', () => this.keRuang()); k('keluarHasil', () => this.keluar());
    for (const id of ['simpanB', 'simpanHasil']) k(id, () => this.simpanMap(id));
    k('bolehIzin', () => this.jawabIzin(true)); k('tolakIzin', () => this.jawabIzin(false));
    for (const id of ['dIzin', 'dHasil']) $(id).addEventListener('cancel', (e) => e.preventDefault());
    $('panggilan').addEventListener('input', () => this.catat('')); // saat mengetik, bukan saat selesai, supaya tombol tidak bergeser waktu ditekan
    k('jalurDekat', () => this.gantiJalur(false)); k('jalurJauh', () => this.gantiJalur(true)); k('bagikanKode', () => this.bagikan());
    $('bagKode').addEventListener('submit', (e) => { e.preventDefault(); this.bunyi('tombol'); this.masukKode(); });
    $('kodeRuang').addEventListener('input', () => this.catat('')); $('kodeRuang').addEventListener('blur', () => { $('kodeRuang').value = tampilKode(rapikanKode($('kodeRuang').value)); });
    $('bSapa').addEventListener('click', () => this.bukaSapa($('papanSapa').hidden));
    SAPAAN.forEach((s, i) => { const b = el('button', '', s); b.addEventListener('click', () => { this.bukaSapa(false); this.ruang?.sapa(i); }); $('papanSapa').append(b); });
    // Dua jalur dengan bentuk yang sama; kejadian dari jalur yang sedang tidak dipakai diabaikan.
    const dengar = (milik, f) => Object.fromEntries(Object.entries(f).map(([n, g]) => [n, (...a) => { if (this.jala === milik()) g(...a); }]));
    const umum = {
      ketemu: (id, i) => this.ketemu(id, i), hilang: (id) => this.hilang(id),
      sambung: (id) => { clearTimeout(this.jamSambung); if (this.ruang) this.ruang.tersambung(id); else this.jala.putus(id); },
      gagal: (id) => this.gagalSambung(id), putus: (id) => this.ruang?.terputus(id), pesan: (id, s) => this.ruang?.pesan(id, s),
      kabar: (kode) => { if (KABAR[kode]) this.catat(KABAR[kode]); },
    };
    this.dekat = bisaDekat ? buatJala(dengar(() => this.dekat, umum)) : null;
    this.awan = bisaJauh ? new JalaAwan(dengar(() => this.awan, { ...umum,
      gagal: (_, alasan) => this.gagalOnline(alasan), lagi: (id) => this.ruang?.lagi(id),
      kode: (kode) => { this.kodeRuang = kode; this.catat(''); this.isiPemain(); },
      sinyal: (ya) => { this.tanpaSinyal = !ya; if (this.bagian === 'bagRuang' && this.layarBareng()) this.catat(ya ? '' : 'Internet terputus. Menyambung lagi...'); },
      habis: () => { this.keluar(); this.pesan('Internet terputus terlalu lama, jadi ruang ditutup', 5000); },
    })) : null;
    this.jauh = this.awan && (!this.dekat || !!this.simpan.setelan.jauh); this.jala = this.jauh ? this.awan : this.dekat;
    this.v.nomorku = () => this.ruang?.aku ?? 0;
    this.v.infoLain = (no) => this.ruang?.pemain.get(no);
  }
  get aktif() { return !!this.ruang; }
  get tuan() { return !!this.ruang?.tuan; }
  namaTuan() { return this.ruang?.pemain.get(0)?.nama || this.tujuan?.nama || 'tuan rumah'; }

  // ---- layar ----
  tampil(bagian, judul) {
    this.bagian = bagian; $('judulBareng').textContent = judul;
    for (const b of ['bagAwal', 'bagKode', 'bagCari', 'bagRuang']) $(b).hidden = b !== bagian;
    this.ke('bareng'); $('bareng').scrollTop = 0;
  }
  catat(s) { $('catatanBareng').textContent = s; $('catatanBareng').hidden = !s; }
  layarBareng() { return document.body.dataset.layar === 'bareng'; }
  gantiJalur(jauh) {
    this.jauh = jauh; this.jala = jauh ? this.awan : this.dekat; if (!!this.simpan.setelan.jauh !== jauh) { this.simpan.setelan.jauh = jauh; this.simpan.simpanSetelan(); }
    this.isiJalur();
  }
  isiJalur() {
    $('pilihJalur').hidden = !this.dekat || !this.awan; $('jalurDekat').setAttribute('aria-pressed', !this.jauh); $('jalurJauh').setAttribute('aria-pressed', !!this.jauh);
    $('cariRuang').lastChild.textContent = this.jauh ? 'Masuk pakai kode' : 'Ikut ruang teman';
    $('ketJalur').textContent = this.jauh ? 'Pakai nama panggilan saja, jangan nama lengkap. Main hanya dengan orang yang kamu kenal.'
      : 'Cukup berdekatan. HP akan meminta izin "Perangkat di sekitar" (di HP lama: Lokasi). Izin itu hanya dipakai untuk menemukan HP temanmu.';
  }
  buka() { this.catat(''); this.isiJalur(); $('panggilan').value = this.simpan.setelan.panggilan || ''; this.tampil('bagAwal', 'Main bareng'); }
  panggilan() {
    const i = $('panggilan'), n = i.value.trim() ? rapikanPanggilan(i.value) : ''; i.value = n;
    if (n && n !== this.simpan.setelan.panggilan) { this.simpan.setelan.panggilan = n; this.simpan.simpanSetelan(); }
    if (!n) { this.catat('Isi nama panggilan dulu, supaya temanmu tahu siapa kamu.'); i.focus(); } else this.catat('');
    return n;
  }
  mundur() { if (this.bagian === 'bagAwal') this.bukaRumah(); else if (this.bagian === 'bagCari' || this.bagian === 'bagKode') { this.batalCari(); this.buka(); } else this.keluar(); }
  keluar() {
    for (const d of ['dJedaB', 'dHasil', 'dIzin']) if ($(d).open) $(d).close();
    this.batalCari(); this.ruang?.tutup(); this.jala.tutup(); this.ruang = null; this.antre = []; this.tanpaSinyal = false; this.bukaRumah();
  }

  // ---- tuan rumah ----
  info() { const n = this.ruang.namaMap || ''; return { ruang: this.kodeRuang, nama: this.ruang.diri.nama, map: n }; }
  buatRuang() {
    const nama = this.panggilan(); if (!nama) return;
    this.kodeRuang = this.jauh ? '' : Math.random().toString(36).slice(2, 8);
    this.ruang = new Ruang({ jala: this.jala, tuan: true, nama, tokoh: this.tokoh(), rapikanTokoh, on: {
      minta: (k, n) => { this.antre.push({ k, nama: n }); this.tanyaIzin(); }, batalMinta: (k) => this.lepasIzin(k),
      sapa: (no, i) => this.tampilSapa(no, i),
      masuk: (n) => { this.bunyi('cek'); this.pesan(`${n} masuk`); }, keluar: (n) => this.pesan(`${n} keluar`), pemain: () => this.isiPemain(),
    } });
    const milik = this.simpan.daftarMap(); this.pilih = milik.length ? `m${milik[0].id}` : 'ckoin'; this.isiMap();
    this.jala.buat(this.info()); this.tampil('bagRuang', `Ruang ${nama}`); this.isiPemain();
  }
  gagalOnline(alasan) {
    const s = GAGAL_ONLINE[alasan] || GAGAL_ONLINE.internet;
    if (this.tuan) { this.keluar(); this.buka(); this.catat(s); } else if (this.tujuan) this.lepasTujuan(s);
  }
  async bagikan() {
    if (!this.kodeRuang) return; const kode = tampilKode(this.kodeRuang), s = `Ayo main DuniaKu bareng aku! Buka DuniaKu, tekan Main bareng, pilih Jauh, lalu Masuk pakai kode: ${kode}`, b = $('bagikanKode').lastChild;
    try { if (window.DuniaKuAndroid?.bagikan) return window.DuniaKuAndroid.bagikan(s); await navigator.clipboard.writeText(kode); b.textContent = 'Tersalin'; } catch { b.textContent = 'Catat kodenya'; }
    setTimeout(() => { b.textContent = 'Bagikan'; }, 2000);
  }
  tanyaIzin() {
    if (!this.antre.length || $('dIzin').open) return;
    const q = this.antre[0]; $('tanyaIzin').textContent = `${q.nama} mau ikut main`; $('dIzin').showModal(); this.bunyi('teman');
  }
  jawabIzin(ya) { const q = this.antre.shift(); $('dIzin').close(); if (q && this.ruang) { if (ya) this.ruang.izinkan(q.k); else this.ruang.tolak(q.k, 'tolak'); } this.tanyaIzin(); }
  lepasIzin(k) { const awal = this.antre[0]?.k === k; this.antre = this.antre.filter((q) => q.k !== k); if (awal) { $('dIzin').close(); this.tanyaIzin(); } }
  isiMap() {
    const w = $('mapRuang'); w.replaceChildren();
    const tombol = (kunci, nama, ket, foto) => {
      const b = el('button', 'pilih'), i = el('img'); if (foto) i.src = foto; i.alt = ''; b.append(i, el('b', '', nama), el('span', '', ket)); b.setAttribute('aria-pressed', kunci === this.pilih);
      if (kunci === this.pilih) this.ruang.pilihMap(nama);
      b.addEventListener('click', () => { this.pilih = kunci; this.bunyi('tombol'); w.querySelectorAll('button').forEach((q) => q.setAttribute('aria-pressed', q === b)); this.ruang.pilihMap(nama); this.jala.ubah(this.info()); }); w.append(b);
    };
    for (const m of this.simpan.daftarMap()) { const f = this.simpan.fotoMap(m.id); tombol(`m${m.id}`, m.nama, 'Buatanmu', f?.startsWith('data:image/') ? f : ''); }
    for (const c of CONTOH) if (c.id !== 'padang') tombol(`c${c.id}`, c.nama, c.ket, `gambar/${c.id}.jpg`);
  }
  mulai(lagi = false) {
    if (!lagi || !this.duniaBareng) {
      try { this.duniaBareng = this.pilih[0] === 'm' ? this.simpan.bukaMap(this.pilih.slice(1)) : buatContoh(this.pilih.slice(1)); } catch (e) { return this.pesan(e.message || 'Map tidak bisa dibuka'); }
      if (this.pilih[0] === 'c') this.duniaBareng.nama = CONTOH.find((c) => c.id === this.pilih.slice(1)).nama;
    }
    this.ruang.mulai(this.duniaBareng, (opsi) => this.mulaiMain(this.duniaBareng, 'bareng', opsi));
  }
  keRuang() { for (const d of ['dJedaB', 'dHasil']) if ($(d).open) $(d).close(); this.ruang.keRuang(); this.tampilRuang(); }
  tampilRuang() { this.duniaBareng = null; this.latar(); if (this.tuan) this.isiMap(); this.tampil('bagRuang', `Ruang ${this.namaTuan()}`); this.isiPemain(); }

  // ---- tamu ----
  bukaKode() { this.tujuan = null; $('masukKode').disabled = $('kodeRuang').disabled = false; $('masukKode').textContent = 'Masuk'; this.tampil('bagKode', 'Masuk pakai kode'); }
  masukKode() {
    if (this.tujuan) return; const kode = rapikanKode($('kodeRuang').value); $('kodeRuang').value = tampilKode(kode);
    if (kode.length < 6) { this.catat('Kodenya 6 huruf atau angka. Minta temanmu membacakan kodenya.'); return $('kodeRuang').focus(); }
    $('kodeRuang').blur(); $('masukKode').disabled = $('kodeRuang').disabled = true; this.ikut({ ruang: kode, nama: '', jalur: [kode] });
  }
  cariRuang() {
    if (!this.panggilan()) return;
    if (this.jauh) { $('kodeRuang').value = ''; this.bukaKode(); return $('kodeRuang').focus(); }
    this.ketemuan = new Map(); this.tujuan = null; this.tampil('bagCari', 'Cari ruang'); this.isiCari(); this.jala.cari();
    clearTimeout(this.jamTips); $('tipsCari').hidden = true; this.jamTips = setTimeout(() => { $('tipsCari').hidden = false; }, 9000);
  }
  batalCari() { clearTimeout(this.jamTips); clearTimeout(this.jamSambung); this.jala.berhentiCari(); if (this.tujuan && !this.ruang?.aku) { this.ruang?.tutup(); this.jala.tutup(); this.ruang = null; } this.tujuan = null; }
  // Satu ruang bisa terlihat lewat WiFi dan lewat Bluetooth sekaligus.
  ketemu(id, i) {
    if (!this.ketemuan || !i || typeof i.ruang !== 'string') return;
    const r = this.ketemuan.get(i.ruang) || { ruang: i.ruang, jalur: [] }; r.nama = rapikanPanggilan(i.nama); r.map = i.map ? rapikanNama(i.map) : '';
    if (!r.jalur.includes(id)) r.jalur.push(id); r.jalur.sort((a, b) => b.startsWith('w:') - a.startsWith('w:')); this.ketemuan.set(i.ruang, r); this.isiCari();
  }
  hilang(id) { for (const [k, r] of this.ketemuan || []) { r.jalur = r.jalur.filter((q) => q !== id); if (!r.jalur.length && this.tujuan !== r) this.ketemuan.delete(k); } this.isiCari(); }
  isiCari() {
    if (this.bagian === 'bagKode' && this.tujuan) $('masukKode').textContent = this.tahap;
    if (this.bagian !== 'bagCari') return;
    const isi = JSON.stringify([[...this.ketemuan.values()].map((r) => [r.ruang, r.nama, r.map]), this.tujuan?.ruang, this.tujuan && this.tahap]);
    if (isi === this.isiLama && $('daftarRuang').childElementCount === this.ketemuan.size) return; this.isiLama = isi; // jangan ganti tombol yang sedang ditekan
    const w = $('daftarRuang'); w.replaceChildren();
    for (const r of this.ketemuan.values()) {
      const b = el('button', 'ruangan'), t = el('span'); t.append(el('b', '', `Ruang ${r.nama}`), el('small', '', this.tujuan === r ? this.tahap : r.map)); b.innerHTML = ikon('orang'); b.append(t, el('em', '', this.tujuan === r ? '' : 'Ikut'));
      b.disabled = !!this.tujuan; b.addEventListener('click', () => { this.bunyi('tombol'); this.ikut(r); }); w.append(b);
    }
    $('mencari').textContent = this.ketemuan.size ? 'Ketuk ruang temanmu untuk ikut.' : 'Mencari ruang di dekat sini...';
  }
  ikut(r) {
    this.tujuan = r; this.sisaJalur = [...r.jalur]; this.tahap = 'Menyambung...'; this.catat('');
    this.ruang = new Ruang({ jala: this.jala, tuan: false, nama: this.simpan.setelan.panggilan, tokoh: this.tokoh(), rapikanTokoh, on: {
      izin: () => { clearTimeout(this.jamTips); this.jala.berhentiCari(); this.bunyi('cek'); this.tampilRuang(); },
      sapa: (no, i) => this.tampilSapa(no, i),
      ditolak: (kode) => { this.lepasTujuan(TOLAK[kode] || TOLAK.tolak); },
      pemain: () => this.isiPemain(), keluar: (n) => this.pesan(`${n} keluar`),
      mulai: (d, opsi) => { for (const q of ['dHasil', 'dJedaB']) if ($(q).open) $(q).close(); this.duniaBareng = d; return this.mulaiMain(d, 'bareng', opsi); },
      potret: (awal) => { this.segarkanHud(); for (const m of awal) this.ruang.g.terapkan(m); },
      usai: () => { for (const q of ['dHasil', 'dJedaB']) if ($(q).open) $(q).close(); this.tampilRuang(); },
      bubar: () => { if (this.ruang.usai) return; if (this.ruang.aku === null) return this.lepasTujuan('Sambungan terputus. Coba ikut lagi.'); this.keluar(); this.pesan('Ruang ditutup atau sambungan terputus', 4000); },
    } });
    this.cobaJalur(); this.isiCari();
  }
  cobaJalur() {
    const id = this.sisaJalur.shift(); if (!id) return this.lepasTujuan(this.jauh ? GAGAL_ONLINE.internet : 'Belum berhasil menyambung. Dekatkan kedua HP, lalu coba lagi.');
    this.jalurKini = id; clearTimeout(this.jamSambung); this.jamSambung = setTimeout(() => { this.jala.putus(id); this.cobaJalur(); }, this.jauh ? 15000 : id.startsWith('n:') ? 25000 : 7000);
    this.jala.sambung(id, this.simpan.setelan.panggilan);
  }
  gagalSambung(id) { if (id === this.jalurKini && this.tujuan && this.ruang?.aku === null && !this.ruang.kabel.size) this.cobaJalur(); }
  menungguIzin() { if (this.tujuan && this.ruang?.kabel.size && this.ruang.aku === null && this.tahap !== 'Menunggu izin...') { this.tahap = 'Menunggu izin...'; this.isiCari(); } }
  lepasTujuan(alasan) { clearTimeout(this.jamSambung); this.jala.tutup(); this.ruang = null; if (this.jauh) this.bukaKode(); else this.cariRuang(); this.catat(alasan); }

  // ---- ruang ----
  wajah(t) { const k = JSON.stringify(t); if (!this.foto.has(k)) this.foto.set(k, this.v.fotoTokoh([t], SUDUT)[0]); return this.foto.get(k); }
  isiPemain() {
    if (!this.ruang || this.bagian !== 'bagRuang') return;
    $('kotakKode').hidden = !this.jauh || !this.tuan; $('tampilKode').textContent = this.kodeRuang ? tampilKode(this.kodeRuang) : '...'; $('bagikanKode').disabled = !this.kodeRuang;
    $('ajakRuang').textContent = this.jauh ? 'Kirim kode ini ke temanmu. Kamu yang menentukan siapa boleh masuk.' : 'Minta temanmu membuka DuniaKu, lalu menekan "Main bareng", "Dekat", dan "Ikut ruang teman".';
    const p = this.ruang.daftar(); $('pemainRuang').replaceChildren(...p.map((q) => { const d = el('div', 'orang'), i = el('img'); i.src = this.wajah(q.tokoh); i.alt = ''; d.append(i, el('b', '', q.nama), el('small', '', q.no === this.ruang.aku ? 'Kamu' : q.no === 0 ? 'Tuan rumah' : '')); return d; }));
    $('untukTuan').hidden = $('mulaiBareng').hidden = !this.tuan; $('untukTamu').hidden = this.tuan;
    $('ajakRuang').hidden = !this.tuan || p.length > 1; $('mulaiBareng').lastChild.textContent = p.length > 1 ? 'Mulai bareng' : 'Mulai dulu sendiri';
    if (!this.tuan) $('untukTamu').textContent = `Menunggu ${this.namaTuan()} memulai${this.ruang.namaMap ? ` "${this.ruang.namaMap}"` : ''}...`;
  }

  // ---- saat bermain ----
  bukaSapa(ya) { $('papanSapa').hidden = !ya; $('bSapa').setAttribute('aria-expanded', ya); }
  tampilSapa(no, i) { this.v.sapa(no, SAPAAN[i]); this.bunyi('teman'); }
  detak(dt) {
    if (!this.ruang) return; this.menungguIzin(); this.ruang.detak(dt);
    const macet = this.ruang.g && !this.ruang.g.selesai && (this.tanpaSinyal ? 'Internet terputus. Menyambung lagi...' : !this.tuan && this.ruang.diam > 2.5 ? `Menunggu ${this.namaTuan()}...` : '');
    if (macet !== this.macet) { this.macet = macet; $('macet').hidden = !macet; $('macet').textContent = macet || ''; }
  }
  jeda() { if (!$('dJedaB').open && !$('dHasil').open && !$('dIzin').open) { this.tombolTuan('B'); $('simpanB').hidden = this.tuan; $('dJedaB').showModal(); } }
  tombolTuan(a) { for (const id of a === 'B' ? ['ulangB', 'ruangB'] : ['lagiHasil', 'ruangHasil']) $(id).hidden = !this.tuan; }
  hasil(g) {
    const siapa = g.pemenang === null ? null : this.ruang.pemain.get(g.pemenang)?.nama, aku = g.pemenang === this.ruang.aku;
    $('judulHasil').textContent = !g.menang ? 'Yah, belum berhasil' : siapa === null ? 'Hore, kalian menang!' : aku ? 'Hore, kamu sampai duluan!' : `${siapa || 'Temanmu'} sampai duluan!`;
    $('bWaktu').textContent = this.jam(g.waktu); $('bKoin').textContent = `${g.dapat}/${g.total}`; $('bJatuh').textContent = g.jatuh;
    this.tombolTuan(''); $('tungguHasil').hidden = this.tuan; $('tungguHasil').textContent = `Menunggu ${this.namaTuan()} memilih permainan berikutnya...`; $('simpanHasil').hidden = this.tuan;
    for (const id of ['simpanB', 'simpanHasil']) $(id).textContent = 'Simpan map ini';
    if ($('dJedaB').open) $('dJedaB').close(); $('dHasil').showModal();
  }
  simpanMap(id) {
    const d = this.duniaBareng; if (!d) return; const nama = d.nama, s = d.constructor.dariData(d.keData()); s.nama = rapikanNama(nama);
    $(id).textContent = this.simpan.simpanMap(s, this.v.foto()) ? 'Tersimpan di map kamu' : 'Gagal: memori penuh';
  }
}
