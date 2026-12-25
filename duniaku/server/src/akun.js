// Akun opsional: map dan karakter disimpan di server supaya ikut saat ganti HP.
// Satu akun Google = satu Akun (Durable Object). Yang disimpan hanya map, karakter, nama panggilan, dan sidik (hash)
// nomor akun Google. Email dan nama asli ada di token Google, tetapi tidak pernah ditulis ke penyimpanan.
//
// Tiap map punya "rev" yang naik setiap disimpan. HP menyebut rev terakhir yang ia tahu ("dasar");
// kalau sudah berubah di HP lain, server menolak (409) dan HP yang menyelesaikan bentroknya. Lihat src/akun.js.
import { DurableObject } from 'cloudflare:workers';

const MAKS_MAP = 100, MAKS_DATA = 540_000, MAKS_FOTO = 80_000, MAKS_TOTAL = 25_000_000, MAKS_SESI = 10, MAKS_BADAN = 700_000;
const ID = /^[a-z0-9]{6,24}$/, HARI = 86400_000, UMUR_SESI = 400 * HARI;
const heks = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const sidik = async (s) => heks(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
const b64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

// ---- token Google ----
let kunciGoogle = null, kunciSampai = 0;
async function ambilKunci(env) {
  if (env.KUNCI_UJI) return JSON.parse(env.KUNCI_UJI); // hanya saat tes di komputer sendiri
  if (kunciGoogle && Date.now() < kunciSampai) return kunciGoogle;
  const r = await fetch('https://www.googleapis.com/oauth2/v3/certs'); if (!r.ok) throw new Error('kunci google');
  kunciGoogle = (await r.json()).keys; kunciSampai = Date.now() + 3600_000; return kunciGoogle;
}
// Mengembalikan nomor akun Google, atau null kalau tokennya palsu, basi, atau bukan untuk DuniaKu.
export async function periksaGoogle(token, nonce, env) {
  try {
    const [a, b, c] = token.split('.'), kepala = JSON.parse(new TextDecoder().decode(b64(a))), isi = JSON.parse(new TextDecoder().decode(b64(b)));
    if (kepala.alg !== 'RS256') return null;
    const jwk = (await ambilKunci(env)).find((k) => k.kid === kepala.kid); if (!jwk) return null;
    const kunci = await crypto.subtle.importKey('jwk', { kty: jwk.kty, n: jwk.n, e: jwk.e }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    if (!await crypto.subtle.verify('RSASSA-PKCS1-v1_5', kunci, b64(c), new TextEncoder().encode(`${a}.${b}`))) return null;
    const kini = Date.now() / 1000;
    if (!env.GOOGLE_KLIEN || isi.aud !== env.GOOGLE_KLIEN || !['accounts.google.com', 'https://accounts.google.com'].includes(isi.iss)) return null;
    if (!(isi.exp > kini - 30) || !(isi.iat > kini - 3600) || !nonce || isi.nonce !== nonce || typeof isi.sub !== 'string') return null;
    return isi.sub;
  } catch (e) { if (e.message === 'kunci google') throw e; return null; }
}

// ---- pintu masuk HTTP: POST /akun/<aksi> ----
export async function layaniAkun(req, env, aksi, kepala) {
  const jawab = (status, isi) => Response.json(isi, { status, headers: kepala });
  if (req.method !== 'POST') return jawab(405, { galat: 'metode' });
  if (+(req.headers.get('Content-Length') || 0) > MAKS_BADAN) return jawab(413, { galat: 'besar' });
  let m; try { const s = await req.text(); if (s.length > MAKS_BADAN) return jawab(413, { galat: 'besar' }); m = s ? JSON.parse(s) : {}; } catch { return jawab(400, { galat: 'isi' }); }
  if (!m || typeof m !== 'object') return jawab(400, { galat: 'isi' });
  if (aksi === 'masuk') {
    let sub; try { sub = await periksaGoogle(String(m.idToken || ''), m.nonce, env); } catch { return jawab(503, { galat: 'google' }); }
    if (!sub) return jawab(401, { galat: 'google' });
    const akun = await sidik(`duniaku:${sub}`), rahasia = crypto.randomUUID() + crypto.randomUUID();
    await env.AKUN.getByName(akun).masuk(await sidik(rahasia)); return jawab(200, { akun: akun.slice(0, 16), token: `${akun}.${rahasia}` });
  }
  const [akun, rahasia] = (req.headers.get('Authorization') || '').replace(/^Bearer /, '').split('.');
  if (!/^[0-9a-f]{64}$/.test(akun) || !rahasia) return jawab(401, { galat: 'sesi' });
  const [status, isi] = await env.AKUN.getByName(akun).jalan(await sidik(rahasia), aksi, m); return jawab(status, isi);
}

export class Akun extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.sql = ctx.storage.sql; }
  // Tabel baru dibuat saat pertama masuk, supaya tebakan nomor akun yang asal tidak meninggalkan apa-apa.
  get ada() { return this.sql.exec("SELECT 1 FROM sqlite_master WHERE name = 'sesi'").toArray().length > 0; }
  masuk(kunci) {
    this.sql.exec(`CREATE TABLE IF NOT EXISTS sesi (kunci TEXT PRIMARY KEY, dipakai INTEGER);
      CREATE TABLE IF NOT EXISTS map (id TEXT PRIMARY KEY, rev INTEGER, nama TEXT, t INTEGER, terbaik REAL, hapus INTEGER, data TEXT, foto TEXT);
      CREATE TABLE IF NOT EXISTS profil (satu INTEGER PRIMARY KEY CHECK (satu = 1), rev INTEGER, isi TEXT);`);
    this.sql.exec('INSERT INTO sesi VALUES (?, ?)', kunci, Date.now());
    this.sql.exec('DELETE FROM sesi WHERE kunci NOT IN (SELECT kunci FROM sesi ORDER BY dipakai DESC, rowid DESC LIMIT ?)', MAKS_SESI);
  }
  async jalan(kunci, aksi, m) {
    const s = this.ada && this.sql.exec('SELECT dipakai FROM sesi WHERE kunci = ?', kunci).toArray()[0], kini = Date.now();
    if (!s || kini - s.dipakai > UMUR_SESI) return [401, { galat: 'sesi' }];
    if (kini - s.dipakai > HARI) this.sql.exec('UPDATE sesi SET dipakai = ? WHERE kunci = ?', kini, kunci);
    if (aksi === 'lihat') {
      const p = this.sql.exec('SELECT rev, isi FROM profil').toArray()[0];
      return [200, { map: this.sql.exec('SELECT id, rev, nama, t, terbaik, hapus FROM map').toArray(), profil: p ? { rev: p.rev, isi: JSON.parse(p.isi) } : null }];
    }
    if (aksi === 'keluar') { this.sql.exec('DELETE FROM sesi WHERE kunci = ?', kunci); return [200, {}]; }
    if (aksi === 'musnah') { await this.ctx.storage.deleteAll(); return [200, {}]; }
    if (aksi === 'profil') {
      const isi = JSON.stringify(m.isi ?? null), p = this.sql.exec('SELECT rev FROM profil').toArray()[0], rev = p?.rev || 0; if (isi.length > 2000) return [413, { galat: 'besar' }];
      if (rev !== m.dasar) return [409, { rev }];
      this.sql.exec('INSERT OR REPLACE INTO profil VALUES (1, ?, ?)', rev + 1, isi); return [200, { rev: rev + 1 }];
    }
    if (typeof m.id !== 'string' || !ID.test(m.id)) return [400, { galat: 'id' }];
    const ada = this.sql.exec('SELECT rev, hapus FROM map WHERE id = ?', m.id).toArray()[0], rev = ada?.rev || 0;
    if (aksi === 'ambil') { const d = this.sql.exec('SELECT id, rev, nama, t, terbaik, data, foto FROM map WHERE id = ? AND hapus = 0', m.id).toArray()[0]; return d ? [200, d] : [404, { galat: 'takada' }]; }
    if (aksi === 'hapus') {
      if (!ada || ada.hapus) return [200, { rev }]; if (rev !== m.dasar) return [409, { rev }];
      this.sql.exec("UPDATE map SET rev = ?, hapus = 1, data = '', foto = '', t = ? WHERE id = ?", rev + 1, kini, m.id); return [200, { rev: rev + 1 }];
    }
    if (aksi === 'simpan') {
      if (typeof m.data !== 'string' || typeof m.nama !== 'string' || !Number.isFinite(m.t) || m.nama.length > 60) return [400, { galat: 'isi' }];
      const foto = typeof m.foto === 'string' && m.foto.startsWith('data:image/') && m.foto.length <= MAKS_FOTO ? m.foto : ''; if (m.data.length > MAKS_DATA) return [413, { galat: 'besar' }];
      if (rev !== m.dasar) return [409, { rev, hapus: ada?.hapus || 0 }];
      if ((!ada || ada.hapus) && this.sql.exec('SELECT COUNT(*) AS n FROM map WHERE hapus = 0').one().n >= MAKS_MAP || this.sql.databaseSize > MAKS_TOTAL) return [507, { galat: 'penuh' }];
      this.sql.exec('INSERT OR REPLACE INTO map VALUES (?, ?, ?, ?, ?, 0, ?, ?)', m.id, rev + 1, m.nama, Math.round(m.t), Number.isFinite(m.terbaik) ? m.terbaik : null, m.data, foto); return [200, { rev: rev + 1 }];
    }
    return [404, { galat: 'aksi' }];
  }
}
