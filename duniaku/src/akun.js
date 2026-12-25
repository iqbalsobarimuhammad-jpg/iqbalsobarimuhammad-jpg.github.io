// Akun Google opsional: menyamakan map dan karakter di HP ini dengan yang di server (server/src/akun.js).
// Aturannya: HP selalu jadi tempat simpan utama dan tidak pernah menunggu internet. Tiap map mengingat keadaan
// terakhir yang sudah sama dengan server di "awan" { a: akun, rev, t, b }. Kalau sebuah map berubah di HP ini dan
// di HP lain sekaligus, keduanya disimpan: versi HP ini menjadi salinan. Tidak ada map yang ditimpa diam-diam.
import { SERVER } from './awan.js';
import { gabungProfil } from './kemajuan.js';

// ID klien "Web application" dari Google Cloud, sama dengan GOOGLE_KLIEN di server/wrangler.jsonc. Bukan rahasia.
export const KLIEN_GOOGLE = '447089080947-9ot90a863va5fspolufpm783f2k0dg76.apps.googleusercontent.com';
const asli = globalThis.window?.DuniaKuAndroid;
export const bisaAkun = !!SERVER && (!!globalThis.window?.__googleUji || !!(asli?.masukGoogle && KLIEN_GOOGLE));

class Galat extends Error { constructor(kode, status) { super(kode); this.kode = kode; this.status = status; } }

export class Akun {
  // alat: { simpan, boleh() boleh mengganti isi HP sekarang?, profil(), pasangProfil(isi), ganti?(akun) sebelum masuk ke akun itu, berubah(keadaan), pesan(teks), periksa(data) melempar kalau map rusak }
  constructor(alat, server = SERVER) {
    Object.assign(this, alat); this.server = server.replace(/^ws/, 'http'); this.data = this.simpan.bacaAkun(); this.keadaan = this.data ? 'belum' : 'keluar'; this.jalan = null; this.lagi = false;
  }
  get masukkah() { return !!this.data; }
  set(k) { this.keadaan = k; this.berubah(k); }
  catat() { this.simpan.tulisAkun(this.data); }
  async panggil(aksi, isi = {}) {
    const p = new AbortController(), jam = setTimeout(() => p.abort(), 20000); let r;
    try { r = await fetch(`${this.server}/akun/${aksi}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(this.data ? { Authorization: `Bearer ${this.data.token}` } : {}) }, body: JSON.stringify(isi), signal: p.signal }); const j = await r.json(); if (r.ok) return j; const g = new Galat(j.galat || 'bentrok', r.status); g.isi = j; throw g; }
    catch (e) { if (e instanceof Galat) throw e; throw new Galat(navigator.onLine === false ? 'internet' : 'server', 0); } finally { clearTimeout(jam); }
  }

  async masuk(ambilToken) {
    const nonce = [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, '0')).join('');
    const { token, email } = await ambilToken(nonce), j = await this.panggil('masuk', { idToken: token, nonce });
    this.data = { token: j.token, akun: j.akun, email: String(email || ''), profil: null }; this.catat(); this.ganti?.(j.akun); this.set('belum'); return this.selaras();
  }
  keluar() { const s = this.data ? this.panggil('keluar').catch(() => {}) : null; this.lupakan(); return s; }
  lupakan() { this.data = null; this.catat(); this.set('keluar'); }
  async musnah() { await this.panggil('musnah'); this.simpan.lepasAwan(this.data.akun); this.lupakan(); }

  // Boleh dipanggil kapan saja; yang bersamaan digabung jadi satu.
  selaras() {
    if (!this.data) return Promise.resolve(false);
    if (this.jalan) { this.lagi = true; return this.jalan; }
    this.set('jalan');
    this.jalan = (async () => {
      try { do { this.lagi = false; await this.sekali(); } while (this.lagi && this.data); if (this.data) this.set(this.tertunda ? 'belum' : 'sama'); return true; }
      catch (e) {
        if (!(e instanceof Galat)) { console.warn('akun', e.message); this.set('belum'); return false; }
        if (e.status === 401) { this.lupakan(); this.pesan('Akun perlu masuk lagi'); } else if (e.kode === 'penuh') this.set('penuh'); else if (e.kode === 'memori') this.set('memori'); else this.set('belum');
        return false;
      } finally { this.jalan = null; }
    })();
    return this.jalan;
  }
  async sekali() {
    const akun = this.data.akun, s = this.simpan, jawab = await this.panggil('lihat'), jauh = new Map(jawab.map.map((m) => [m.id, m])); this.tertunda = false;
    const masih = () => { if (this.data?.akun !== akun) throw new Error('akun berganti'); };
    for (const h of s.hapusanAwan(akun)) { // dihapus di HP ini
      const j = jauh.get(h.id); if (j && !j.hapus && j.rev === h.rev) { try { const { rev } = await this.panggil('hapus', { id: h.id, dasar: h.rev }); Object.assign(j, { rev, hapus: 1 }); } catch (e) { if (e.status !== 409) throw e; } masih(); }
      s.hapusanBeres(h.id); // kalau ternyata berubah di HP lain, map itu diunduh lagi di bawah
    }
    const ada = new Set();
    for (const m of s.daftarMap()) {
      if (m.awan && m.awan.a !== akun) continue; // milik akun lain yang pernah masuk di HP ini
      ada.add(m.id); const j = jauh.get(m.id), beda = !m.awan || m.t !== m.awan.t || (m.terbaik ?? null) !== m.awan.b;
      if (!j) await this.unggah(m, 0);
      else if (m.awan && j.rev === m.awan.rev) { if (beda) await this.unggah(m, j.rev); }
      else if (!beda) { if (j.hapus) this.ubahHp(() => s.hapusMap(m.id, true)); else await this.unduh(j, m); }
      else if (j.hapus) await this.unggah(m, j.rev); // dihapus di HP lain tetapi diubah di sini: yang diubah menang
      else await this.bentrok(m, j);
      masih();
    }
    for (const j of jauh.values()) if (!j.hapus && !ada.has(j.id)) { await this.unduh(j, null); masih(); }
    await this.samakanProfil(jawab.profil);
  }
  // Isi HP hanya diganti saat pemain di layar rumah, supaya map yang sedang dibuka tidak berubah di bawah tangannya.
  ubahHp(f) { if (!this.boleh()) { this.tertunda = true; return false; } f(); return true; }
  async unggah(m, dasar) {
    const data = this.simpan.dataMap(m.id); if (!data) return;
    try { const { rev } = await this.panggil('simpan', { id: m.id, dasar, nama: m.nama, t: m.t, terbaik: m.terbaik ?? null, data, foto: this.simpan.fotoMap(m.id) || '' }); this.simpan.tandaiAwan(m.id, { a: this.data.akun, rev, t: m.t, b: m.terbaik ?? null }); }
    catch (e) { if (e.status === 409) this.lagi = true; else if (e.kode === 'besar' || e.kode === 'isi' || e.kode === 'id') this.tertunda = true; else throw e; }
  }
  async ambil(j) { try { const d = await this.panggil('ambil', { id: j.id }); this.periksa(JSON.parse(d.data)); return d; } catch (e) { if (e instanceof Galat && e.status !== 404) throw e; this.tertunda = true; return null; } }
  pasang(d) {
    const ok = this.simpan.pasangMap({ id: d.id, nama: d.nama, t: d.t, terbaik: d.terbaik, data: d.data, foto: d.foto, awan: { a: this.data.akun, rev: d.rev, t: d.t, b: d.terbaik ?? null } });
    if (!ok) throw new Galat('memori', 0);
  }
  async unduh(j, lokal) {
    const d = await this.ambil(j); if (!d || !this.data) return;
    const kini = this.simpan.daftarMap().find((m) => m.id === j.id); if (lokal ? !kini || kini.t !== lokal.t : kini) { this.lagi = true; return; } // sempat berubah waktu menunggu
    this.ubahHp(() => this.pasang(d));
  }
  async bentrok(m, j) {
    const d = await this.ambil(j); if (!d || !this.data) return; const data = this.simpan.dataMap(m.id);
    if (data === d.data) return this.simpan.tandaiAwan(m.id, { a: this.data.akun, rev: d.rev, t: m.t, b: d.terbaik ?? null }); // ternyata sama
    if ((this.simpan.daftarMap().find((q) => q.id === m.id) || {}).t !== m.t) { this.lagi = true; return; }
    this.ubahHp(() => { if (!this.simpan.salinMap(m.id, `${m.nama.slice(0, 13)} (HP ini)`)) throw new Galat('memori', 0); this.pasang(d); this.lagi = true; this.pesan(`"${m.nama}" berubah di dua HP, jadi keduanya disimpan`); });
  }
  async samakanProfil(j) {
    if (!this.data) return; let p = this.data.profil;
    if (j && p?.rev !== j.rev) { // baru masuk, atau berubah di HP lain: digabung dengan yang ada di HP ini
      const ok = this.ubahHp(() => { const sini = this.profil(), hasil = gabungProfil(p && JSON.parse(p.isi), sini, j.isi || {}); if (JSON.stringify(hasil) !== JSON.stringify(sini)) this.pasangProfil(hasil); this.data.profil = p = { rev: j.rev, isi: JSON.stringify(j.isi || {}) }; this.catat(); });
      if (!ok) return;
    }
    const kini = JSON.stringify(this.profil()); if (p && p.isi === kini && j) return;
    try { const { rev } = await this.panggil('profil', { dasar: j?.rev || 0, isi: JSON.parse(kini) }); if (this.data) { this.data.profil = { rev, isi: kini }; this.catat(); } } catch (e) { if (e.status !== 409) throw e; this.lagi = true; }
  }
}

// Jendela pilih akun milik Android. Hasilnya { token, email }, atau galat dengan kode dari MasukGoogle.java.
export const tokenGoogle = (nonce) => (globalThis.window.__googleUji ? window.__googleUji(nonce) : new Promise((oke, gagal) => {
  window.__google = (r) => { window.__google = null; if (r.token) oke(r); else { const g = new Galat(r.gagal || 'lain', 0); g.rinci = r.rinci || ''; gagal(g); } };
  asli.masukGoogle(KLIEN_GOOGLE, nonce);
}));
