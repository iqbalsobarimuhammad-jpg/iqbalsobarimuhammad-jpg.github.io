// Server izin Main Story TKP: Kota Baja (Cloudflare Workers, cukup paket gratis).
//
// Urutannya: game minta kode (/api/mulai) -> browser HP membuka /masuk?kode=... dan pemain masuk dengan Google
// -> permintaannya muncul di /admin -> pembuat menekan Izinkan -> game mengunduh berkas cerita (/cerita/<nama>).
// Yang disimpan: alamat Gmail, sidik nomor akun Google, status izin, dan tanggalnya. Tidak ada nama atau catatan main.
import { DurableObject } from 'cloudflare:workers';
import { periksaGoogle } from './google.js';
import { halaman } from './halaman.js';

const HURUF = 'BCDFGHJKMNPQRSTVWXYZ23456789', UMUR_KODE = 10 * 60_000, HARI = 86400_000, UMUR_SESI = 400 * HARI, UMUR_ADMIN = 12 * 3600_000, MAKS_SESI = 3, MAKS_KODE = 20;
const NAMA = /^[a-z0-9-]+\.(json|zip)$/, POTONG = 1_000_000;
const heks = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const sidik = async (s) => heks(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const rahasia = () => heks(crypto.getRandomValues(new Uint8Array(32)));
const kodeBaru = () => { let s = ''; while (s.length < 6) for (const b of crypto.getRandomValues(new Uint8Array(12))) if (b < 252 && s.length < 6) s += HURUF[b % HURUF.length]; return s; }; // 252 = 9 x 28, supaya rata
const jawab = (status, isi) => Response.json(isi, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });

export default {
  async fetch(req, env) {
    const url = new URL(req.url), p = url.pathname;
    if (!p.startsWith('/api/') && !p.startsWith('/cerita/')) return req.method === 'GET' ? halaman(p, url, env) : jawab(405, { galat: 'metode' });
    const pusat = env.PUSAT.getByName('pusat'), bawa = (req.headers.get('Authorization') || '').replace(/^Bearer /, ''), kunci = /^[0-9a-f]{64}$/.test(bawa) ? await sidik(bawa) : '';
    if (p.startsWith('/cerita/')) {
      if (req.method !== 'GET') return jawab(405, { galat: 'metode' });
      const s = kunci && await pusat.status(kunci); if (!s) return jawab(401, { galat: 'sesi' }); if (s.status !== 'boleh') return jawab(403, { galat: s.status });
      const nama = p.slice(8); if (!NAMA.test(nama)) return jawab(404, { galat: 'takada' });
      return env.GUDANG.getByName('gudang').fetch(`https://gudang/${nama}`);
    }
    if (req.method !== 'POST') return jawab(405, { galat: 'metode' });
    if (p === '/api/unggah') { // hanya terbuka selama rahasia UNGGAH terpasang
      const sandi = req.headers.get('X-Unggah') || ''; if (!env.UNGGAH || env.UNGGAH.length < 32 || await sidik(sandi) !== await sidik(env.UNGGAH)) return jawab(404, { galat: 'aksi' });
      const nama = url.searchParams.get('nama') || '', ke = +url.searchParams.get('ke'), b = await req.arrayBuffer(); if (!NAMA.test(nama) || !Number.isInteger(ke) || ke < 0 || ke > 40 || !b.byteLength || b.byteLength > POTONG) return jawab(400, { galat: 'isi' });
      await env.GUDANG.getByName('gudang').tulis(nama, ke, b); return jawab(200, {});
    }
    const asal = req.headers.get('Origin'); if (asal && asal !== url.origin) return jawab(403, { galat: 'asal' }); // halaman situs lain tidak boleh memakai server ini
    let m; try { const s = await req.text(); if (s.length > 8000) return jawab(413, { galat: 'besar' }); m = s ? JSON.parse(s) : {}; } catch { return jawab(400, { galat: 'isi' }); }
    if (!m || typeof m !== 'object') return jawab(400, { galat: 'isi' });
    const google = () => periksaGoogle(m.idToken, m.nonce, env).catch(() => 'mati'), aksi = p.slice(5);

    if (aksi === 'mulai') {
      const r = rahasia(), ip = await sidik(`ip:${req.headers.get('CF-Connecting-IP') || ''}`);
      for (let i = 0; i < 5; i++) { const k = kodeBaru(), h = await pusat.mulai(k, await sidik(r), ip); if (h === 'penuh') return jawab(429, { galat: 'sering' }); if (h) return jawab(200, { kode: k, rahasia: r, url: `${url.origin}/masuk?kode=${k}` }); }
      return jawab(503, { galat: 'sibuk' });
    }
    if (aksi === 'google') { // dari halaman /masuk. Nonce token = kode, jadi token untuk kode lain tidak laku
      const kode = String(m.kode || ''); if (!/^[A-Z0-9]{6}$/.test(kode)) return jawab(400, { galat: 'kode' });
      m.nonce = kode; const g = await google(); if (g === 'mati') return jawab(503, { galat: 'google' }); if (!g) return jawab(401, { galat: 'google' });
      const s = await pusat.sambung(kode, await sidik(`tkp:${g.sub}`), g.email); return s ? jawab(200, { email: g.email, status: s }) : jawab(410, { galat: 'kode' });
    }
    if (aksi === 'cek') {
      if (!/^[0-9a-f]{64}$/.test(m.rahasia || '')) return jawab(400, { galat: 'isi' });
      const t = rahasia(), h = await pusat.cek(await sidik(m.rahasia), await sidik(t)); if (!h) return jawab(410, { galat: 'kode' });
      return jawab(200, h.tunggu ? { tunggu: true } : { token: t, ...h });
    }
    if (aksi === 'status') {
      const s = kunci && await pusat.status(kunci); if (!s) return jawab(401, { galat: 'sesi' });
      if (s.status === 'boleh') { const r = await env.GUDANG.getByName('gudang').daftar(); if (r) s.cerita = r; } return jawab(200, s);
    }
    if (aksi === 'keluar' || aksi === 'hapus') return kunci && await pusat[aksi](kunci) ? jawab(200, {}) : jawab(401, { galat: 'sesi' });
    if (aksi === 'admin/masuk') {
      const g = await google(); if (g === 'mati') return jawab(503, { galat: 'google' }); if (!g || !env.ADMIN || !env.ADMIN.toLowerCase().split(',').map((x) => x.trim()).includes(g.email)) return jawab(403, { galat: 'admin' });
      const t = rahasia(); await pusat.adminMasuk(await sidik(t)); return jawab(200, { token: t });
    }
    if (aksi.startsWith('admin/')) {
      if (!kunci || !await pusat.admin(kunci)) return jawab(401, { galat: 'sesi' });
      if (aksi === 'admin/daftar') return jawab(200, { orang: await pusat.daftar() });
      if (aksi === 'admin/putus') return typeof m.id === 'string' && ['boleh', 'tolak', 'minta'].includes(m.status) && await pusat.putus(m.id, m.status) ? jawab(200, {}) : jawab(400, { galat: 'isi' });
    }
    return jawab(404, { galat: 'aksi' });
  },
};

// Isi Main Story, dipotong 1 MB per baris. Dialirkan langsung dari sini supaya Worker-nya tidak ikut menghitung.
export class Gudang extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.sql = ctx.storage.sql; this.sql.exec('CREATE TABLE IF NOT EXISTS berkas (nama TEXT, ke INTEGER, isi BLOB, PRIMARY KEY (nama, ke))'); }
  potong(nama, ke) { return this.sql.exec('SELECT isi FROM berkas WHERE nama = ? AND ke = ?', nama, ke).toArray()[0]?.isi; }
  daftar() { const d = this.potong('daftar.json', 0); return d ? JSON.parse(new TextDecoder().decode(d)) : null; }
  tulis(nama, ke, isi) {
    if (ke === 0) this.sql.exec('DELETE FROM berkas WHERE nama = ?', nama); this.sql.exec('INSERT OR REPLACE INTO berkas VALUES (?, ?, ?)', nama, ke, isi);
    if (nama === 'daftar.json') { const L = [nama, ...this.daftar().berkas.map((b) => b.nama)]; this.sql.exec(`DELETE FROM berkas WHERE nama NOT IN (${L.map(() => '?').join()})`, ...L); } // cerita lama dibuang sesudah yang baru lengkap
  }
  fetch(req) {
    const nama = new URL(req.url).pathname.slice(1); let ke = 0; if (!this.potong(nama, 0)) return jawab(404, { galat: 'takada' });
    return new Response(new ReadableStream({ type: 'bytes', pull: (c) => { const b = this.potong(nama, ke++); if (b) c.enqueue(new Uint8Array(b)); else { c.close(); c.byobRequest?.respond(0); } } }), { headers: { 'Content-Type': 'application/octet-stream', 'Cache-Control': 'private, no-store' } });
  }
}

// Satu tempat untuk semua permintaan. Kode dan token hanya disimpan sebagai sidik (hash).
export class Pusat extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS kode (kode TEXT PRIMARY KEY, rahasia TEXT UNIQUE, ip TEXT, t INTEGER, orang TEXT);
      CREATE TABLE IF NOT EXISTS orang (id TEXT PRIMARY KEY, email TEXT, status TEXT, minta INTEGER, putus INTEGER);
      CREATE TABLE IF NOT EXISTS sesi (kunci TEXT PRIMARY KEY, orang TEXT, t INTEGER);
      CREATE TABLE IF NOT EXISTS admin (kunci TEXT PRIMARY KEY, t INTEGER);`);
  }
  satu(q, ...a) { return this.sql.exec(q, ...a).toArray()[0]; }
  mulai(kode, r, ip) {
    const kini = Date.now(); this.sql.exec('DELETE FROM kode WHERE t < ?', kini - UMUR_KODE);
    if (this.satu('SELECT COUNT(*) AS n FROM kode WHERE ip = ?', ip).n >= MAKS_KODE) return 'penuh';
    if (this.satu('SELECT 1 FROM kode WHERE kode = ?', kode)) return false;
    this.sql.exec('INSERT INTO kode VALUES (?, ?, ?, ?, NULL)', kode, r, ip, kini); return true;
  }
  sambung(kode, id, email) {
    const k = this.satu('SELECT t, orang FROM kode WHERE kode = ?', kode), kini = Date.now(); if (!k || k.orang || k.t < kini - UMUR_KODE) return null;
    const o = this.satu('SELECT status FROM orang WHERE id = ?', id);
    if (o) this.sql.exec('UPDATE orang SET email = ? WHERE id = ?', email, id); else this.sql.exec("INSERT INTO orang VALUES (?, ?, 'minta', ?, 0)", id, email, kini);
    this.sql.exec('UPDATE kode SET orang = ? WHERE kode = ?', id, kode); return o?.status || 'minta';
  }
  cek(r, kunci) {
    const k = this.satu('SELECT kode, t, orang FROM kode WHERE rahasia = ?', r); if (!k || k.t < Date.now() - UMUR_KODE) return null; if (!k.orang) return { tunggu: true };
    this.sql.exec('DELETE FROM kode WHERE kode = ?', k.kode); const o = this.satu('SELECT email, status FROM orang WHERE id = ?', k.orang); if (!o) return null;
    this.sql.exec('INSERT INTO sesi VALUES (?, ?, ?)', kunci, k.orang, Date.now());
    this.sql.exec('DELETE FROM sesi WHERE orang = ? AND kunci NOT IN (SELECT kunci FROM sesi WHERE orang = ? ORDER BY t DESC, rowid DESC LIMIT ?)', k.orang, k.orang, MAKS_SESI); return { email: o.email, status: o.status };
  }
  sesi(kunci) { const s = this.satu('SELECT orang, t FROM sesi WHERE kunci = ?', kunci); return s && s.t > Date.now() - UMUR_SESI ? s : null; }
  status(kunci) {
    const s = this.sesi(kunci); if (!s) return null; if (Date.now() - s.t > HARI) this.sql.exec('UPDATE sesi SET t = ? WHERE kunci = ?', Date.now(), kunci);
    return this.satu('SELECT email, status FROM orang WHERE id = ?', s.orang) || null;
  }
  keluar(kunci) { const ada = !!this.sesi(kunci); this.sql.exec('DELETE FROM sesi WHERE kunci = ?', kunci); return ada; }
  hapus(kunci) { const s = this.sesi(kunci); if (!s) return false; for (const t of ['sesi', 'kode']) this.sql.exec(`DELETE FROM ${t} WHERE orang = ?`, s.orang); this.sql.exec('DELETE FROM orang WHERE id = ?', s.orang); return true; }
  adminMasuk(kunci) { this.sql.exec('DELETE FROM admin WHERE t < ?', Date.now() - UMUR_ADMIN); this.sql.exec('INSERT INTO admin VALUES (?, ?)', kunci, Date.now()); }
  admin(kunci) { const a = this.satu('SELECT t FROM admin WHERE kunci = ?', kunci); return !!a && a.t > Date.now() - UMUR_ADMIN; }
  daftar() { return this.sql.exec("SELECT id, email, status, minta, putus FROM orang ORDER BY status = 'minta' DESC, minta DESC LIMIT 2000").toArray(); }
  putus(id, status) { if (!this.satu('SELECT 1 FROM orang WHERE id = ?', id)) return false; this.sql.exec('UPDATE orang SET status = ?, putus = ? WHERE id = ?', status, Date.now(), id); return true; }
}
