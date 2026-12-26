// Main bareng dua HP: satu juru masak, satu kasir. Tanpa layar dan tanpa Android, supaya bisa dites lewat node.
// Tiap HP menjalankan Warung-nya sendiri dari benih yang sama, jadi gerakan sendiri tidak pernah menunggu jaringan.
// Yang dikirim adalah keadaan terakhir (bukan perubahannya), jadi pesan yang hilang tertutup oleh pesan berikutnya.
import { MENU, MUAT, SEHARI_RAMAI } from './warung.js';
import { rapikan, rapikanPanggilan } from './simpan.js';

export const VERSI = 'warung1'; // ganti kalau isi pesan berubah; HP beda versi ditolak dengan sopan
// Sapaan siap pakai, pengganti chat bebas. Yang dikirim nomornya, jadi hanya boleh ditambah di belakang.
export const SAPAAN = ['Semangat!', 'Ayo, cepat!', 'Tunggu, ya!', 'Hebat!', 'Terima kasih!', 'Hahaha!'];
const JEDA_SAPA = 0.8, JEDA = 0.12, DENYUT = 1;
const bulat = (v, a, b, x = a) => (Number.isSafeInteger(v) && v >= a && v <= b ? v : x), jam = (v) => (Number.isFinite(v) ? Math.max(0, Math.min(99, v)) : 0);

// Meja juru masak, supaya kasir bisa melihatnya. Waktu masak dihitung sendiri di HP kasir.
export const ambilAlat = (w, meja) => ({ meja, gelas: w.gelas, nasi: w.nasi, panci: w.panci, mi: !!w.mangkukMi, campur: w.campur, wajan: w.wajan, bakaran: w.bakaran, nampan: w.nampan });
const DARI = ['gelas', 'wajan', 'kertas', 'mangkukMi', 'kerjaCampur', 'bakar'], tiga = (l, f) => [0, 1, 2].map((i) => (Array.isArray(l) && l[i] ? f(l[i]) : null));
export function pasangAlat(w, a) { // a dari HP lain: yang tidak dikenal dibuang
  if (!a) { w.bersih(); w.nampan = []; return 0; }
  w.gelas = a.gelas ? { isi: Math.min(1, jam(a.gelas.isi)) } : null; w.nasi = a.nasi ? { lauk: ['telur', 'tempe'].includes(a.nasi.lauk) ? a.nasi.lauk : null } : null; w.panci = a.panci ? { t: jam(a.panci.t) } : null; w.mangkukMi = a.mi ? {} : null; w.campur = a.campur ? { buah: !!a.campur.buah } : null;
  w.wajan = tiga(a.wajan, (p) => ({ t: jam(p.t) })); w.bakaran = tiga(a.bakaran, (s) => ({ t: jam(s.t), sisi: s.sisi ? 1 : 0 }));
  w.nampan = (Array.isArray(a.nampan) ? a.nampan : []).slice(0, MUAT).filter((b) => b && Object.hasOwn(MENU, b.id) && DARI.includes(b.dari) && Number.isSafeInteger(b.u)).map(({ id, dari, u }) => ({ id, dari, u })); return a.meja ? 1 : 0;
}
// Tanda perubahan: waktu masak tidak dihitung, karena bertambah terus.
const sidik = (d) => JSON.stringify(d, (k, v) => (k === 't' ? undefined : k === 'isi' ? Math.round(v * 6) : v));

// Isi kabar, sesuai tugasnya.
export const kabarMasak = (w, meja) => ({ ke: w.ke, saji: w.saji.map(Number), gosong: w.gosong, alat: w.tahap === 'masak' ? ambilAlat(w, meja) : null });
export const kabarKasir = (w) => ({ ke: w.ke, tahap: w.tahap, masuk: w.masuk, tip: w.tip, tepat: w.tepat, modal: w.modal, tambahan: w.tambahan, arah: w.arah });
const TAHAP = ['total', 'antar', 'bayar', 'pamit', 'untung', 'tutup'];
export function rapikanKabar(d, dariKasir) {
  if (!d || typeof d !== 'object') return null; const ke = bulat(d.ke, 0, SEHARI_RAMAI), n = (v) => bulat(v, 0, 1e9);
  return dariKasir ? { ke, tahap: TAHAP.includes(d.tahap) ? d.tahap : 'total', masuk: n(d.masuk), tip: n(d.tip), tepat: bulat(d.tepat, 0, SEHARI_RAMAI), modal: n(d.modal), tambahan: n(d.tambahan), arah: d.arah === 'untung' || d.arah === 'rugi' ? d.arah : null }
    : { ke, saji: (Array.isArray(d.saji) ? d.saji : []).slice(0, SEHARI_RAMAI).map(Boolean), gosong: n(d.gosong), alat: d.alat && typeof d.alat === 'object' ? d.alat : null };
}

// on: { minta(nama), lobi(), ditolak(kode), mulai(atur, peran), kabar(d), sapa(i), putus(nama) }
export class Bareng {
  constructor({ tuan, nama, kelas, kenal, ramai = false, on }) {
    Object.assign(this, { tuan, on, aku: { nama: rapikanPanggilan(nama), kelas, kenal }, rekan: null, kabel: null, calon: [], masak: 0, ramai, no: 0, atur: null, d: null, akhir: null, jam: 0, umur: 0, diam: 0, sapaku: -9, sapanya: -9 }); // masak: 0 = tuan rumah yang memasak
  }
  get penuh() { return !!this.rekan; }
  get akuMasak() { return this.tuan === (this.masak === 0); }
  kirim(isi, k = this.kabel) { k?.jala.kirim(k.id, JSON.stringify(isi)); }

  // ---- dari sambungan ----
  tersambung(jala, id) {
    const k = { jala, id }; if (this.tuan) { this.calon.push({ ...k, nama: null }); return; }
    this.kabel = k; this.kirim({ t: 'halo', v: VERSI, nama: this.aku.nama, kelas: this.aku.kelas, kenal: this.aku.kenal });
  }
  terputus(jala, id) {
    const sama = (k) => k && k.jala === jala && k.id === id;
    if (sama(this.kabel)) { const n = this.rekan?.nama || ''; this.kabel = this.rekan = null; return this.on.putus(n); }
    const awal = sama(this.calon.find((c) => c.nama)); this.calon = this.calon.filter((c) => !sama(c)); if (awal) this.tanya();
  }
  lagi(jala, id) { // sinyal salah satu HP sempat hilang: ulangi yang mungkin belum sampai
    if (!this.kabel || this.kabel.jala !== jala || this.kabel.id !== id) return; this.jam = DENYUT;
    if (!this.tuan) { if (!this.rekan) this.tersambung(jala, id); } else { this.umumkan(); if (this.atur) this.kirim({ t: 'mulai', atur: this.atur }); }
    if (this.akhir) this.kirim(this.akhir);
  }
  pesan(jala, id, teks) {
    let m; try { m = JSON.parse(teks); } catch { return; } if (!m || typeof m !== 'object') return;
    const milik = this.kabel && this.kabel.jala === jala && this.kabel.id === id;
    if (!milik) { const c = this.tuan && this.calon.find((q) => q.jala === jala && q.id === id); if (c && !c.nama && m.t === 'halo') this.halo(c, m); return; }
    if (m.t === 'x') { if (SAPAAN[m.i] && this.umur - this.sapanya >= JEDA_SAPA / 2) { this.sapanya = this.umur; this.on.sapa(m.i); } return; }
    if (m.t === 'p' || m.t === 'akhir') { this.diam = 0; if (this.atur && m.no === this.no) { const d = rapikanKabar(m.d, this.akuMasak); if (d) this.on.kabar(d); } return; }
    if (this.tuan) { if (m.t === 'tukar' && !this.atur) this.tukar(); return; }
    if (m.t === 'tolak') { this.kabel = null; this.on.ditolak(String(m.kode)); }
    else if (m.t === 'lobi') { this.rekan = { nama: rapikanPanggilan(m.nama) || 'Teman', kelas: bulat(m.kelas, 1, 4) }; this.masak = m.masak ? 1 : 0; this.ramai = !!m.ramai; if (m.ruang) this.atur = null; this.on.lobi(); }
    else if (m.t === 'mulai') this.terimaMulai(m.atur);
  }

  // ---- tuan rumah ----
  halo(c, m) {
    if (m.v !== VERSI) return this.tolak(c, 'versi'); if (this.rekan) return this.tolak(c, 'penuh');
    c.nama = rapikanPanggilan(m.nama) || 'Teman'; const r = rapikan({ kelas: m.kelas, kenal: Array.isArray(m.kenal) ? m.kenal : [] }); c.kelas = r.kelas || 1; c.kenal = r.kenal; if (this.calon.filter((q) => q.nama).length === 1) this.tanya();
  }
  tolak(c, kode) { this.kirim({ t: 'tolak', kode }, c); this.calon = this.calon.filter((q) => q !== c); setTimeout(() => c.jala.putus(c.id), 600); }
  tanya() { this.on.minta(this.calon.find((c) => c.nama)?.nama || null); } // null: tidak ada yang menunggu lagi
  jawab(ya) {
    const c = this.calon.find((q) => q.nama); if (!c) return; if (!ya) { this.tolak(c, 'tolak'); return this.tanya(); }
    this.calon = this.calon.filter((q) => q !== c); this.kabel = { jala: c.jala, id: c.id }; this.rekan = { nama: c.nama === this.aku.nama ? c.nama.slice(0, 8) + ' 2' : c.nama, kelas: c.kelas, kenal: c.kenal };
    for (const q of [...this.calon]) this.tolak(q, 'penuh'); this.umumkan(); this.on.lobi();
  }
  umumkan() { this.kirim({ t: 'lobi', nama: this.aku.nama, kelas: this.aku.kelas, masak: this.masak, ramai: this.ramai, ruang: !this.atur }); }
  tukar() { if (!this.tuan) return this.kirim({ t: 'tukar' }); this.masak = 1 - this.masak; this.umumkan(); this.on.lobi(); }
  aturRamai(r) { this.ramai = r; this.umumkan(); }
  // Hitungan memakai kelas kasir; petunjuk memasak memakai pengalaman juru masak.
  mulai({ hari, nomor, punya, benih }) {
    if (!this.tuan || !this.rekan) return; const kasir = this.masak ? this.aku : this.rekan, masak = this.masak ? this.rekan : this.aku;
    this.atur = { no: ++this.no, nomor, kelas: kasir.kelas, hari, benih, punya: [...punya], kenal: [...masak.kenal], ramai: this.ramai, masak: this.masak }; this.kirim({ t: 'mulai', atur: this.atur }); this.jalan();
  }
  // ---- tamu ----
  terimaMulai(a) {
    if (!a || typeof a !== 'object' || (this.atur && a.no === this.no)) return; const r = rapikan({ kelas: a.kelas, hari: a.hari, benih: a.benih, punya: a.punya, kenal: Array.isArray(a.kenal) ? a.kenal : [], ramai: a.ramai }); if (!r.kelas) return;
    this.no = bulat(a.no, 1, 1e6, 1); this.masak = a.masak ? 1 : 0; this.ramai = r.ramai; this.atur = { no: this.no, nomor: bulat(a.nomor, 1, 99999, 1), kelas: r.kelas, hari: r.hari, benih: r.benih, punya: r.punya, kenal: r.kenal, ramai: r.ramai, masak: this.masak }; this.jalan();
  }
  jalan() { this.akhir = this.d = null; this.jam = this.diam = 0; this.on.mulai(this.atur, this.akuMasak ? 'masak' : 'kasir'); }

  // ---- selama bermain, dipanggil tiap bingkai ----
  detak(dt, buatKabar) {
    this.umur += dt; if (!this.kabel || !this.atur) return; this.diam += dt; this.jam += dt; if (this.jam < JEDA || this.akhir) return;
    const d = buatKabar(), s = sidik(d); if (s === this.d && this.jam < DENYUT) return; this.d = s; this.jam = 0; this.kirim({ t: 'p', no: this.no, d });
  }
  selesai(d) { if (this.akhir || !this.atur) return; this.akhir = { t: 'akhir', no: this.no, d }; this.kirim(this.akhir); } // hasil akhir hari itu: tidak boleh hilang
  sapa(i) { if (!this.kabel || !SAPAAN[i] || this.umur - this.sapaku < JEDA_SAPA) return false; this.sapaku = this.umur; this.kirim({ t: 'x', i }); return true; }
  tutup() { this.kabel = this.rekan = this.atur = null; this.calon = []; }
}
