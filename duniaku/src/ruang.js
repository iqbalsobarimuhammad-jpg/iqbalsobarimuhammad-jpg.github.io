// Ruang main bareng: siapa saja yang ikut, izin masuk, membagikan map, dan lalu lintas data permainan.
// Tanpa layar dan tanpa Android, supaya bisa dites di komputer.
import { Dunia, rapikanNama } from './dunia.js';

export const VERSI_JALA = 1; // naikkan kalau isi pesan berubah; HP beda versi ditolak dengan sopan
export const MAKS_PEMAIN = 8;
export const rapikanPanggilan = (n) => rapikanNama(n).slice(0, 12).trim();
const DENYUT = 1 / 12;

// on: { minta(id, nama), pemain(), masuk(nama), keluar(nama), izin(), ditolak(kode), mulai(dunia, opsi), usai(), bubar(kode), potret(p) }
export class Ruang {
  constructor({ jala, tuan, nama, tokoh, rapikanTokoh = (t) => t, on }) {
    Object.assign(this, { jala, tuan, rapikanTokoh, on });
    this.aku = tuan ? 0 : null; this.g = null; this.mainKe = 0; this.jam = 0; this.denyut = 0; this.diam = 0;
    this.pemain = new Map(); this.kabel = new Map(); this.berikut = 1; // kabel: sambungan -> { no, izin, ack, seq, siap }
    this.diri = { nama: rapikanPanggilan(nama), tokoh };
    if (tuan) this.pemain.set(0, this.diri);
  }
  kirim(kabel, isi) { this.jala.kirim(kabel, JSON.stringify(isi)); }
  siar(isi) { for (const [k, s] of this.kabel) if (s.izin) this.kirim(k, isi); }
  kabelDari(no) { for (const [k, s] of this.kabel) if (s.no === no) return k; return null; }
  daftar() { return [...this.pemain].map(([no, p]) => ({ no, nama: p.nama, tokoh: p.tokoh })); }

  // ---- dari jala ----
  tersambung(k) {
    this.kabel.set(k, { no: null, izin: !this.tuan, ack: 0, seq: 0, siap: false });
    if (!this.tuan) { this.host = k; this.kirim(k, { t: 'halo', v: VERSI_JALA, ...this.diri }); }
  }
  terputus(k) {
    const s = this.kabel.get(k); if (!s) return; this.kabel.delete(k);
    if (!this.tuan) return this.on.bubar('putus');
    if (s.no === null) return this.on.batalMinta?.(k);
    const p = this.pemain.get(s.no); this.pemain.delete(s.no); this.g?.lain.delete(s.no);
    this.siar({ t: 'pergi', no: s.no }); this.on.keluar(p.nama); this.on.pemain();
  }
  pesan(k, teks) {
    const s = this.kabel.get(k); if (!s) return;
    let m; try { m = JSON.parse(teks); } catch { return; }
    if (!m || typeof m !== 'object') return;
    // Isi dari HP lain tidak pernah dipercaya mentah-mentah: yang rusak dibuang, permainan jalan terus.
    try { if (this.tuan) this.sebagaiTuan(k, s, m); else this.sebagaiTamu(m); } catch (e) { console.warn('pesan dibuang', e.message); }
  }

  // ---- tuan rumah ----
  sebagaiTuan(k, s, m) {
    if (m.t === 'halo') {
      if (s.no !== null || s.halo) return;
      if (m.v !== VERSI_JALA) return this.tolak(k, 'versi');
      if (this.pemain.size >= MAKS_PEMAIN) return this.tolak(k, 'penuh');
      s.halo = { nama: rapikanPanggilan(m.nama), tokoh: this.rapikanTokoh(m.tokoh) }; this.on.minta(k, s.halo.nama);
      return;
    }
    if (s.no === null) return; // belum diizinkan: tidak boleh apa-apa
    if (m.t === 'siap') { if (m.ke === this.mainKe && this.g) { s.siap = true; s.ack = s.seq = 0; } return; }
    if (!s.siap || !this.g || m.ke !== this.mainKe) return; // sisa dari permainan sebelumnya
    if (m.t === 'p') { if (Number.isInteger(m.a)) s.ack = m.a; this.g.pasangLain(s.no, m.d); }
    else if (m.t === 'e' && Array.isArray(m.e)) this.g.tangani(String(m.e[0]), m.e[1], s.no);
  }
  tolak(k, kode) { this.kirim(k, { t: 'tolak', kode }); const s = this.kabel.get(k); this.kabel.delete(k); if (s) setTimeout(() => this.jala.putus(k), 600); }
  izinkan(k) {
    const s = this.kabel.get(k); if (!s?.halo || s.no !== null) return false;
    if (this.pemain.size >= MAKS_PEMAIN) { this.tolak(k, 'penuh'); return false; }
    s.no = this.berikut++; s.izin = true;
    let nama = s.halo.nama, n = 2; const ada = new Set([...this.pemain.values()].map((p) => p.nama)); while (ada.has(nama)) nama = `${s.halo.nama.slice(0, 10)} ${n++}`;
    this.pemain.set(s.no, { ...s.halo, nama });
    this.kirim(k, { t: 'masuk', no: s.no }); this.umumkan(); this.on.masuk(nama); this.on.pemain();
    if (this.g) this.bagikan(k, s); // boleh masuk di tengah permainan
    return true;
  }
  umumkan() { this.siar({ t: 'pemain', l: this.daftar(), map: this.namaMap || '' }); }
  pilihMap(nama) { this.namaMap = nama; this.umumkan(); }
  // Tuan rumah memulai: g dibuat lewat buat(opsi) supaya aturan main langsung tahu jalur kirimnya.
  mulai(dunia, buat) {
    this.mainKe++; this.kode = dunia.keData(); this.denyut = 0;
    for (const s of this.kabel.values()) s.siap = false;
    this.g = null;
    const g = buat({ peran: 'tuan', nomor: 0, kirim: (no, e) => { const k = this.kabelDari(no); if (k && this.kabel.get(k).siap) this.kirim(k, { t: 'e', e }); } });
    this.g = g; for (const [k, s] of this.kabel) if (s.no !== null) this.bagikan(k, s);
    return g;
  }
  bagikan(k, s) {
    // Dianggap siap sejak map dikirim: kejadian sesudah ini menyusul berurutan di belakang map.
    const awal = this.g.waktu > 0 ? this.g.aturan.filter((a) => a.jika.t === 'mulai' && a.maka.t === 'pesan').map((a) => a.maka) : [];
    s.siap = false; this.kirim(k, { t: 'main', ke: this.mainKe, map: this.kode, potret: this.g.potret(), awal, urut: [...this.pemain.keys()].indexOf(s.no) }); s.siap = true; s.ack = s.seq = 0;
    if (!this.g.lain.has(s.no)) { // langsung dihitung sebagai pemain
      const m = this.g.muncul; this.g.pasangLain(s.no, [m.x * 100, m.y * 100, m.z * 100, 0, 0, 0, 0, 9].map(Math.round));
    }
  }
  keRuang() { this.g = null; for (const s of this.kabel.values()) s.siap = false; this.siar({ t: 'ruang' }); }

  // ---- tamu ----
  sebagaiTamu(m) {
    if (m.t === 'masuk') { this.aku = m.no; this.on.izin(); }
    else if (m.t === 'tolak') { this.usai = true; this.on.ditolak(m.kode); }
    else if (m.t === 'pemain') {
      this.pemain = new Map(m.l.slice(0, MAKS_PEMAIN).map((p) => [p.no, { nama: rapikanPanggilan(p.nama), tokoh: this.rapikanTokoh(p.tokoh) }])); this.namaMap = m.map ? rapikanNama(m.map) : ''; this.on.pemain();
    } else if (m.t === 'pergi') { const p = this.pemain.get(m.no); this.pemain.delete(m.no); this.g?.lain.delete(m.no); if (p) this.on.keluar(p.nama); this.on.pemain(); }
    else if (m.t === 'ruang') { this.g = null; this.on.usai(); }
    else if (m.t === 'main') {
      const dunia = Dunia.dariData(m.map); this.mainKe = m.ke; this.seq = 0; this.diam = 0;
      this.g = this.on.mulai(dunia, { peran: 'tamu', nomor: m.urut, kirim: (_, e) => this.kirim(this.host, { t: 'e', ke: this.mainKe, e }) });
      this.g.pasangPotret(m.potret); this.kirim(this.host, { t: 'siap', ke: m.ke }); this.on.potret?.(m.awal || []);
    } else if (!this.g) return;
    else if (m.t === 'e') this.g.terima(m.e);
    else if (m.t === 's') {
      this.seq = m.q; this.diam = 0; if (!this.g.selesai && Number.isFinite(m.w)) this.g.waktu += Math.abs(m.w - this.g.waktu) > 0.25 ? m.w - this.g.waktu : 0;
      const ada = new Set(); for (const [no, a] of m.p) if (no !== this.aku) { ada.add(no); this.g.pasangLain(no, a); }
      for (const no of this.g.lain.keys()) if (!ada.has(no)) this.g.lain.delete(no);
      if (m.m) this.g.pasangMusuh(m.m);
    }
  }

  // Dipanggil tiap bingkai saat permainan jalan.
  detak(dt) {
    if (!this.g) return;
    this.diam += dt; this.jam += dt; if (this.jam < DENYUT) return; this.jam = Math.min(this.jam - DENYUT, DENYUT); this.denyut++;
    if (!this.tuan) { this.kirim(this.host, { t: 'p', ke: this.mainKe, a: this.seq, d: this.g.paketAku() }); return; }
    const g = this.g, semua = [[0, g.paketAku()], ...[...g.lain].filter(([, o]) => o.paket).map(([no, o]) => [no, o.paket])];
    const isi = { t: 's', w: Math.round(g.waktu * 100) / 100, p: semua }; if (g.musuh.length && (g.kejar || this.denyut % 2)) isi.m = g.paketMusuh();
    for (const [k, s] of this.kabel) {
      if (!s.siap || s.seq - s.ack > 10) { if (s.siap && this.denyut % 12 === 0) this.kirim(k, { ...isi, q: s.seq }); continue; } // sambungan sedang macet: jangan ditumpuk
      this.kirim(k, { ...isi, q: ++s.seq });
    }
  }
  tutup() { this.g = null; this.jala.tutup(); this.kabel.clear(); }
}
