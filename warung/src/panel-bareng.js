// Layar main bareng: buka ruang, cari teman, izin masuk, bagi tugas, dan sapaan. Aturan ruangnya ada di bareng.js.
// Ruang dibuka lewat semua jalur yang ada sekaligus (dekat dan internet), jadi anak tidak perlu memilih jalur.
import { buatJala, bisaDekat, diAplikasi } from './jala.js';
import { JalaAwan, bisaJauh, rapikanKode, tampilKode } from './awan.js';
import { Bareng, SAPAAN } from './bareng.js';
import { rapikanPanggilan } from './simpan.js';

const $ = (id) => document.getElementById(id);
export const bisaBareng = bisaDekat || bisaJauh;
const SITUS = 'https://iqbalsobarimuhammad-jpg.github.io/warung/';
const KABAR = {
  izin: 'Izin belum diberikan. Teman tetap bisa ditemukan kalau kedua HP memakai WiFi atau hotspot yang sama.', lokasi: 'Nyalakan Lokasi di HP ini supaya teman lewat Bluetooth bisa ditemukan.',
  tanpaLayanan: 'HP ini tidak punya layanan Google Play, jadi pakai WiFi atau hotspot yang sama.', radio: 'Bluetooth sedang bermasalah. Matikan lalu nyalakan lagi, atau pakai WiFi atau hotspot yang sama.',
};
const GAGAL = { internet: 'Belum tersambung ke internet. Periksa WiFi atau kuota, lalu coba lagi.', takada: 'Kode itu tidak ditemukan. Periksa lagi hurufnya.', tunggu: 'HP temanmu sedang tidak tersambung. Coba lagi sebentar.', penuh: 'Ruangnya sudah penuh.', habis: 'Ruangnya sudah ditutup.', sibuk: 'Server sedang ramai. Coba lagi sebentar.' };
const TOLAK = { versi: 'Kode itu bukan ruang Warung Cilik, atau versi game di kedua HP berbeda. Pakai versi terbaru di dua-duanya.', penuh: 'Ruangnya sudah penuh. Satu warung untuk dua orang.', tolak: 'Temanmu belum mengizinkan kamu masuk.' };

export class PanelBareng {
  // alat: { data, simpan, bunyi, gambar(id), mulai(atur, peran, rekan), kabar(d), putus(nama), buatKabar(), tutupHari() }
  constructor(alat) {
    Object.assign(this, alat); this.r = null; this.tujuan = null; $('bBareng').hidden = !bisaBareng; if (!bisaBareng) return;
    const k = (id, f) => { $(id).onclick = () => { this.bunyi('ketuk'); f(); }; };
    k('bBareng', () => this.buka()); k('bMundur', () => this.mundur()); k('bBuatRuang', () => this.buatRuang()); k('bIkut', () => this.cari()); k('bTukar', () => this.r?.tukar()); k('bMulaiB', () => this.mulaiHari()); k('bBagi', () => this.bagikan());
    $('dBareng').addEventListener('cancel', (e) => { e.preventDefault(); this.mundur(); }); $('bagKode').addEventListener('submit', (e) => { e.preventDefault(); this.bunyi('ketuk'); this.pakaiKode(); });
    $('isiKode').addEventListener('blur', () => { $('isiKode').value = tampilKode(rapikanKode($('isiKode').value)); }); for (const id of ['isiKode', 'panggilan']) $(id).addEventListener('input', () => this.catat('')); $('panggilan').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('panggilan').blur(); });
    $('papanSapa').innerHTML = SAPAAN.map((s, i) => `<button data-s="${i}">${s}</button>`).join(''); $('papanSapa').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; this.bukaSapa(false); if (this.r?.sapa(+b.dataset.s)) { this.bunyi('ketuk'); this.sapaan(`Kamu: ${SAPAAN[+b.dataset.s]}`, 1200); } };
    $('bSapa').onclick = () => { this.bunyi('ketuk'); this.bukaSapa($('papanSapa').hidden); };
    const umum = (j) => ({ sambung: (id) => { if (!this.r) return this[j].putus(id); if (!this.r.tuan) { clearTimeout(this.jamSambung); this.tahap = `Menunggu ${this.tujuan?.nama || 'temanmu'} mengizinkan...`; this.isiCari(); } this.r.tersambung(this[j], id); },
      putus: (id) => this.r?.terputus(this[j], id), pesan: (id, s) => this.r?.pesan(this[j], id, s), gagal: (id) => { if (this.tujuan?.kini === id && !this.r?.kabel) this.cobaJalur(); }, ketemu: (id, i) => this.ketemu(id, i), hilang: (id) => this.hilang(id), kabar: (c) => { if (KABAR[c] && !this.r?.penuh) this.catat(KABAR[c]); } });
    this.dekat = bisaDekat ? buatJala(umum('dekat')) : null;
    this.awan = bisaJauh ? new JalaAwan({ ...umum('awan'), gagal: (_, a) => this.gagalOnline(a), lagi: (id) => this.r?.lagi(this.awan, id), kode: (c) => { this.kode = c; this.isiRuang(); }, sinyal: (ya) => { this.tanpaSinyal = !ya; }, habis: () => { if (this.r?.kabel?.jala === this.awan) this.r.terputus(this.awan, this.r.kabel.id); else { this.kode = null; this.isiRuang(); } } }) : null;
    const m = /[#&]kode=([\w-]+)/.exec(location.hash); if (m && this.awan) { history.replaceState(null, '', location.pathname); this.titipan = tampilKode(rapikanKode(m[1])); } // datang dari tautan teman
  }

  // ---- layar ----
  tampil(bag, judul) { this.bag = bag; $('judulB').textContent = judul; for (const b of ['bagAwal', 'bagCari', 'bagRuang']) $(b).hidden = b !== bag; $('bMundur').textContent = bag === 'bagRuang' ? 'Tutup ruang' : 'Kembali'; if (bag === 'bagRuang' && !this.r?.tuan) $('bMundur').textContent = 'Keluar ruang'; if (!$('dBareng').open) $('dBareng').showModal(); $('dBareng').scrollTop = 0; }
  catat(s) { $('catatanB').textContent = s; $('catatanB').hidden = !s; }
  buka() {
    this.catat(''); $('panggilan').value = this.data.nama; this.tampil('bagAwal', 'Main bareng');
    $('ketB').textContent = 'Pakai nama panggilan saja, dan main hanya dengan orang yang kamu kenal.' + (diAplikasi ? ' HP akan meminta izin "Perangkat di sekitar" (di HP lama: Lokasi) untuk menemukan HP temanmu.' : '');
  }
  dariTautan() { if (!this.titipan) return; this.buka(); if (this.data.nama) this.cari(); else this.catat('Temanmu mengajak main bareng! Isi nama panggilanmu, lalu tekan "Ikut teman".'); }
  panggilan() { const n = rapikanPanggilan($('panggilan').value); $('panggilan').value = n; if (!n) { this.catat('Isi nama panggilan dulu, supaya temanmu tahu siapa kamu.'); $('panggilan').focus(); return ''; } if (n !== this.data.nama) { this.data.nama = n; this.simpan(); } this.catat(''); return n; }
  mundur() { if (this.bag === 'bagAwal') return $('dBareng').close(); this.tutup(); this.buka(); }
  tutup() { // lepas dari ruang dan semua sambungan
    clearTimeout(this.jamSambung); this.r?.tutup(); this.r = null; this.tujuan = null; this.kode = null; this.tanpaSinyal = false; this.dekat?.berhentiCari(); this.dekat?.tutup(); this.awan?.tutup(); if ($('dTanya').open && this.tanyaIzin) $('dTanya').close(); this.tanyaIzin = false; this.teman(null);
  }
  ruangBaru(tuan) {
    const { data } = this; return new Bareng({ tuan, nama: data.nama, kelas: data.kelas, kenal: data.kenal, ramai: data.ramai, on: {
      minta: (n) => this.minta(n), lobi: () => { if (this.r.tuan || !this.r.atur) { this.tujuan = null; this.dekat?.berhentiCari(); this.catat(''); if (this.bag !== 'bagRuang') this.bunyi('datang'); this.tampil('bagRuang', this.r.tuan ? 'Ruangmu' : `Ruang ${this.r.rekan.nama}`); } this.isiRuang(); },
      ditolak: (c) => this.lepasTujuan(TOLAK[c] || TOLAK.tolak), mulai: (a, peran) => { $('dBareng').close(); this.mulai(a, peran, this.r.rekan); }, kabar: (d) => this.kabar(d), sapa: (i) => { this.bunyi('datang'); this.sapaan(`${this.r.rekan.nama}: ${SAPAAN[i]}`); }, putus: (n) => this.terputus(n),
    } });
  }
  terputus(nama) {
    if (this.r.atur) { this.tutup(); return this.putus(nama); }
    if (this.r.tuan) { this.catat(nama ? `${nama} keluar dari ruang.` : ''); return this.isiRuang(); } const izin = !nama; this.tutup(); if (izin) { this.cari(); this.catat('Sambungan terputus. Coba ikut lagi.'); } else { this.buka(); this.catat('Ruangnya sudah ditutup.'); }
  }

  // ---- tuan rumah ----
  buatRuang() {
    const nama = this.panggilan(); if (!nama) return; this.tutup(); this.r = this.ruangBaru(true); this.r.masak = 0; this.dekat?.buat({ ruang: Math.random().toString(36).slice(2, 8), nama }); this.awan?.buat(); this.tampil('bagRuang', 'Ruangmu'); this.isiRuang();
  }
  minta(nama) {
    if (!nama) { if (this.tanyaIzin) $('dTanya').close(); this.tanyaIzin = false; return; } this.tanyaIzin = true; this.bunyi('datang');
    this.tanya(`${nama} mau ikut`, 'Izinkan kalau kamu mengenalnya.', 'Izinkan', 'Jangan', () => { this.tanyaIzin = false; this.r?.jawab(true); }, () => { this.tanyaIzin = false; this.r?.jawab(false); });
  }
  tanya(judul, kata, ya, tidak, f, g, batal = g) { // batal: tombol kembali atau Esc
    this.batalTanya = () => { $('dTanya').close(); batal(); }; $('judulTanya').textContent = judul; $('kataTanya').textContent = kata; $('bYa').textContent = ya; $('bTidak').textContent = tidak; $('bYa').onclick = () => { this.bunyi('ketuk'); $('dTanya').close(); f(); }; $('bTidak').onclick = () => { this.bunyi('ketuk'); $('dTanya').close(); g(); }; $('dTanya').oncancel = (e) => { e.preventDefault(); this.batalTanya(); }; if (!$('dTanya').open) $('dTanya').showModal(); }
  mulaiHari(tukar) { const { r, data } = this; if (!r?.tuan || !r.rekan) return; if (tukar) r.masak = 1 - r.masak; r.aku.kenal = data.kenal; r.mulai({ hari: data.hari + data.bareng, nomor: data.bareng + 1, punya: data.punya, benih: 1 + Math.floor(Math.random() * 0xfffffffe) }); }
  gagalOnline(a) {
    if (this.r?.tuan) { this.kode = null; if (this.dekat) { this.tanpaKode = true; return this.isiRuang(); } this.tutup(); this.buka(); return this.catat(GAGAL[a] || GAGAL.internet); }
    if (this.tujuan) this.lepasTujuan(GAGAL[a] || GAGAL.internet);
  }
  async bagikan() {
    if (!this.kode) return; const c = tampilKode(this.kode), t = `Ayo jaga warung bareng aku di Warung Cilik! Kodenya ${c}. Buka ${SITUS}#kode=${c}`, b = $('bBagi');
    try { if (globalThis.WarungAndroid?.bagikan) return globalThis.WarungAndroid.bagikan(t); if (navigator.share) return await navigator.share({ text: t }); await navigator.clipboard.writeText(t); b.textContent = 'Tersalin. Tempel di chat temanmu'; } catch (e) { if (e?.name === 'AbortError') return; b.textContent = 'Bacakan kodenya ke temanmu'; } setTimeout(() => { b.textContent = 'Kirim kode'; }, 2500);
  }

  // ---- ikut teman ----
  cari() {
    if (!this.panggilan()) return; this.tutup(); this.ketemuan = new Map(); this.tampil('bagCari', 'Ikut teman'); $('dekatB').hidden = !this.dekat; $('bagKode').hidden = !this.awan; if (this.titipan) { $('isiKode').value = this.titipan; this.titipan = null; } this.isiCari(); this.dekat?.cari();
  }
  ketemu(id, i) { if (!this.ketemuan || !i || typeof i.ruang !== 'string') return; const r = this.ketemuan.get(i.ruang) || { ruang: i.ruang, jala: this.dekat, jalur: [] }; r.nama = rapikanPanggilan(i.nama) || 'Teman'; if (!r.jalur.includes(id)) r.jalur.push(id); r.jalur.sort((a, b) => b.startsWith('w:') - a.startsWith('w:')); this.ketemuan.set(i.ruang, r); this.isiCari(); } // satu ruang bisa terlihat lewat WiFi dan Bluetooth sekaligus
  hilang(id) { for (const [k, r] of this.ketemuan || []) { r.jalur = r.jalur.filter((q) => q !== id); if (!r.jalur.length && this.tujuan?.r !== r) this.ketemuan.delete(k); } this.isiCari(); }
  isiCari() {
    if (this.bag !== 'bagCari') return; const l = [...this.ketemuan.values()], t = this.tujuan, isi = JSON.stringify([l.map((r) => [r.ruang, r.nama]), t?.nama, t && this.tahap]); $('bMasuk').disabled = $('isiKode').disabled = !!t; $('bMasuk').textContent = t?.jala === this.awan && t ? this.tahap : 'Masuk';
    $('kataCari').textContent = t && t.jala === this.dekat ? this.tahap : l.length ? 'Ketuk nama temanmu.' : 'Mencari... Minta temanmu menekan "Buka ruang".'; if (isi === this.isiLama && $('daftarB').childElementCount === l.length) return; this.isiLama = isi; // jangan ganti tombol yang sedang ditekan
    $('daftarB').replaceChildren(...l.map((r) => { const b = document.createElement('button'); b.className = 'tbl'; b.textContent = `Ikut ${r.nama}`; b.disabled = !!t; b.onclick = () => { this.bunyi('ketuk'); this.ikut({ nama: r.nama, r, jala: this.dekat, sisa: [...r.jalur] }); }; return b; }));
  }
  pakaiKode() { if (this.tujuan) return; const c = rapikanKode($('isiKode').value); $('isiKode').value = tampilKode(c); if (c.length < 6) { this.catat('Kodenya 6 huruf atau angka. Minta temanmu membacakannya.'); return $('isiKode').focus(); } $('isiKode').blur(); this.ikut({ nama: '', jala: this.awan, sisa: [c] }); }
  ikut(t) { this.tujuan = t; this.tahap = 'Menyambung...'; this.catat(''); this.r = this.ruangBaru(false); this.cobaJalur(); this.isiCari(); }
  cobaJalur() {
    const t = this.tujuan, id = t.kini = t.sisa.shift(); if (!id) return this.lepasTujuan(t.jala === this.awan ? GAGAL.internet : 'Belum berhasil menyambung. Dekatkan kedua HP, lalu coba lagi.');
    clearTimeout(this.jamSambung); this.jamSambung = setTimeout(() => { t.jala.putus(id); if (this.tujuan === t) this.cobaJalur(); }, t.jala === this.awan ? 15000 : id.startsWith('n:') ? 25000 : 7000); t.jala.sambung(id, this.data.nama);
  }
  lepasTujuan(alasan) { const c = $('isiKode').value; this.tutup(); this.cari(); $('isiKode').value = c; this.catat(alasan); }

  // ---- ruang ----
  isiRuang() {
    const { r } = this; if (!r || this.bag !== 'bagRuang') return; const n = r.rekan, tuan = r.tuan;
    $('kodeB').hidden = $('bBagi').hidden = !tuan || !!n || !this.awan || !this.kode; $('tulisKode').textContent = this.kode ? tampilKode(this.kode) : ''; $('ajakB').hidden = !!n;
    $('ajakB').textContent = (this.dekat ? 'Minta temanmu membuka Warung Cilik, lalu tekan "Main bareng teman" dan "Ikut teman".' : 'Kirim kode ini ke temanmu.') + (this.awan && this.kode && this.dekat ? ' Kalau temanmu jauh, kirim kodenya.' : this.awan && !this.kode && !this.dekat ? ' Menyiapkan kode...' : '');
    const kartu = (masak, aku, nama, kelas) => `<div class="${aku ? 'aku' : ''}">${masak ? `<img src="${this.gambar('wajan')}" alt="">` : '<span class="duitan"><i class="uang" data-u="5000">5.000</i><i class="uang" data-u="10000">10.000</i></span>'}<b>${nama}</b><small>${masak ? 'Juru masak' : 'Kasir'}, kelas ${kelas}</small></div>`; // nama sudah disaring: huruf, angka, spasi
    $('tugasB').hidden = $('bTukar').hidden = $('ketTugas').hidden = !n; $('bMulaiB').hidden = !tuan || !n; $('tungguB').hidden = !n || tuan; if (!n) return;
    const a = kartu(r.akuMasak, true, `${r.aku.nama}`, r.aku.kelas), b = kartu(!r.akuMasak, false, n.nama, n.kelas); $('tugasB').innerHTML = r.akuMasak ? a + b : b + a; const k = r.akuMasak ? n : r.aku;
    $('ketTugas').textContent = `Hitungannya untuk kelas ${k.kelas}, mengikuti kasir. Uang yang didapat masuk ke tabungan kalian berdua.`; $('tungguB').textContent = `Menunggu ${n.nama} membuka warung...`;
  }

  // ---- selama bermain ----
  bukaSapa(ya) { $('papanSapa').hidden = !ya; $('bSapa').setAttribute('aria-expanded', ya); }
  sapaan(t, d = 2600) { this.bukaSapa(false); this.kilat = t; $('teman').classList.remove('sapaan'); void $('teman').offsetWidth; this.teman(this.kata || t); clearTimeout(this.jamG); this.jamG = setTimeout(() => { this.kilat = null; if (this.kata) this.teman(this.kata); }, d); }
  teman(t) { // tulisan di pita teman; null menyembunyikannya
    this.kata = t; const n = this.r?.rekan?.nama, macet = t && (this.tanpaSinyal ? 'Internet terputus. Menyambung lagi...' : this.r?.atur && !this.r.akhir && this.r.diam > 5 ? `Menunggu sinyal ${n}...` : ''), s = this.kilat || macet || t || ''; $('teman').hidden = !t; if (t) document.body.dataset.teman = ''; else { delete document.body.dataset.teman; $('papanSapa').hidden = true; this.kilat = null; } $('teman').classList.toggle('sepi', !!macet && !this.kilat); $('teman').classList.toggle('sapaan', !!t && !!this.kilat); if ($('kataTeman').textContent !== s) $('kataTeman').textContent = s;
  }
  detak(dt) { this.r?.detak(dt, this.buatKabar); }
}
