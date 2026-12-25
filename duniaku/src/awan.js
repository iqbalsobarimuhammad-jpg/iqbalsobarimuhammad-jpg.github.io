// Jala lewat internet: semua HP menyambung ke server DuniaKu (folder server/) dengan kode ruang yang sama.
// Bentuknya sama dengan jala.js supaya ruang.js tidak perlu tahu bedanya, ditambah:
//   on.kode(kode)  kode ruang sudah jadi      on.lagi(id)  HP itu baru menyambung lagi sesudah sinyalnya hilang
//   on.sinyal(ya)  sambungan HP ini ke server hilang/kembali
const uji = /^#uji-online=(ws:\/\/127\.0\.0\.1:\d+|asli)$/.exec(location.hash)?.[1];
export const SERVER = uji && uji !== 'asli' ? uji : 'wss://duniaku.asterix13.workers.dev';
export const diWeb = location.origin === 'https://iqbalsobarimuhammad-jpg.github.io'; // versi browser; harus ada juga di ASAL dalam server/src/index.js
export const HURUF_KODE = 'BCDFGHJKMNPQRSTVWXYZ23456789';
export const rapikanKode = (s) => [...String(s).toUpperCase()].filter((h) => HURUF_KODE.includes(h)).join('').slice(0, 6);
export const tampilKode = (k) => (k.length > 3 ? `${k.slice(0, 3)}-${k.slice(3)}` : k);
const TUAN = 'tuan', TUNGGU = { tuan: 5 * 60_000, tamu: 2 * 60_000 };
const lewat = (s) => s.startsWith('{"t":"p"'); // posisi: basi dalam sekejap, tidak perlu diulang

export class JalaAwan {
  constructor(on, server = SERVER) { this.on = on; this.server = server; this.bersih(); }
  bersih() { this.kode = null; this.token = null; this.tuan = false; this.teman = new Set(); this.antre = []; this.usai = true; this.putusSejak = 0; }
  buat() { this.tutup(); this.usai = false; this.tuan = true; this.buka(''); }
  sambung(kode) { this.tutup(); this.usai = false; this.kode = kode; this.buka(`?kode=${kode}`); }
  ubah() {} cari() {} berhentiCari() {}

  buka(q) {
    const w = this.w = new WebSocket(`${this.server}/main${q}`); this.dengar = this.detik = Date.now(); clearInterval(this.jam);
    const mati = () => { if (this.w === w) { this.w = null; w.onmessage = w.onclose = w.onerror = null; try { w.close(); } catch { /* sudah */ } this.lepas(); } };
    w.onmessage = ({ data }) => { this.dengar = Date.now(); if (data !== '.') this.masuk(data); };
    w.onclose = w.onerror = mati;
    this.jam = setInterval(() => {
      const t = Date.now(); if (t - this.detik > 9000) this.dengar = t - 5000; // HP baru bangun dari tidur: beri kesempatan dulu
      this.detik = t; if (t - this.dengar > 11000) return mati(); if (w.readyState === 1) w.send('.');
    }, 4000);
  }
  // Sambungan ke server hilang.
  lepas() {
    clearInterval(this.jam); if (this.usai) return;
    if (!this.token) { const k = this.kode || TUAN; this.bersih(); return this.on.gagal(k, 'internet'); }
    if (!this.putusSejak) { this.putusSejak = Date.now(); this.on.sinyal?.(false); }
    if (Date.now() - this.putusSejak > TUNGGU[this.tuan ? 'tuan' : 'tamu']) return this.menyerah();
    clearTimeout(this.ulang); this.ulang = setTimeout(() => this.buka(`?kode=${this.kode}&lagi=${this.token}`), 1200);
  }
  menyerah() { const l = this.tuan ? [...this.teman] : [TUAN], tuan = this.tuan; this.tutup(true); if (tuan) this.on.habis?.(); else for (const id of l) this.on.putus(id); }
  masuk(s) {
    if (s[0] === 'p') { if (!this.tuan) return this.on.pesan(TUAN, s.slice(1)); const n = s.indexOf(':'); return this.on.pesan(s.slice(1, n), s.slice(n + 1)); }
    if (s[0] !== '!') return; const m = JSON.parse(s.slice(1));
    if (m.t === 'ruang') { this.kode = m.kode; this.token = m.token; this.on.kode(m.kode); }
    else if (m.t === 'masuk') { this.token = m.token; this.teman.add(TUAN); this.on.sambung(TUAN); }
    else if (m.t === 'datang') { this.teman.add(m.id); this.on.sambung(m.id); }
    else if (m.t === 'pergi') { if (this.teman.delete(m.id)) this.on.putus(m.id); }
    else if (m.t === 'lagi') this.kembali(m);
    else if (m.t === 'gagal') { if (this.token) return this.menyerah(); const k = this.kode || TUAN; this.tutup(true); this.on.gagal(k, m.alasan); }
    else if (m.t === 'bubar' || m.t === 'putus') this.menyerah();
  }
  kembali(m) {
    if (!m.satu) { // HP ini sendiri yang kembali
      this.putusSejak = 0; const q = this.antre; this.antre = []; for (const s of q) this.pos(s); this.on.sinyal?.(true);
      if (!this.tuan) return this.on.lagi(TUAN);
      for (const id of [...this.teman]) if (!m.ids.includes(id)) { this.teman.delete(id); this.on.putus(id); }
    }
    for (const id of m.ids) if (this.teman.has(id)) this.on.lagi(id); else { this.teman.add(id); this.on.sambung(id); }
  }
  pos(s) { if (this.w?.readyState === 1 && !this.putusSejak) this.w.send(s); else if (this.token && this.antre.length < 300) this.antre.push(s); }
  // Jalur sedang penuh atau putus: keadaan lama dibuang, yang berikutnya lebih baru.
  get longgar() { return this.w?.readyState === 1 && !this.putusSejak && this.w.bufferedAmount < 48_000; }
  kirim(id, teks) { if (lewat(teks) && !this.longgar) return; this.pos(this.tuan ? `k${id}:${teks}` : `p${teks}`); }
  // Satu kiriman untuk banyak tamu; server menempelkan nomor urut masing-masing.
  siar(daftar, isi) { if (daftar.length && this.longgar) this.w.send(`s${JSON.stringify(daftar)}\n${JSON.stringify(isi)}`); }
  putus(id) { if (this.tuan) { if (this.teman.delete(id)) this.pos(`x${id}`); } else this.tutup(); }
  tutup(diam) {
    clearTimeout(this.ulang); clearInterval(this.jam); const w = this.w; this.w = null; if (w) { w.onmessage = w.onclose = w.onerror = null; try { if (w.readyState === 1 && !diam) w.send('z'); w.close(); } catch { /* sudah */ } }
    this.bersih();
  }
}
