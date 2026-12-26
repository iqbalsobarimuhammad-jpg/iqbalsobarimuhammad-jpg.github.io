// Server main online DuniaKu (Cloudflare Workers + Durable Objects, cukup paket gratis).
// Satu kode ruang = satu RuangOnline. Server hanya meneruskan pesan antara HP tuan rumah dan HP tamu;
// aturan main, izin masuk, dan map tetap dipegang HP tuan rumah. Isi permainan tidak disimpan.
//
// Bingkai pesan (teks). Pasangannya ada di src/awan.js:
//   tuan -> server  k<id>:<isi> ke satu tamu | s[[id,q],...]\n<isi> ke banyak tamu | x<id> keluarkan tamu | z tutup ruang
//   tamu -> server  p<isi> | z keluar
//   server -> tuan  p<id>:<isi>     server -> tamu  p<isi>     server -> siapa saja  !{kabar}
//   "." dibalas "." otomatis tanpa membangunkan ruang (tanda masih hidup)
import { DurableObject } from 'cloudflare:workers';
import { layaniAkun } from './akun.js';
export { Akun } from './akun.js';

const HURUF = 'BCDFGHJKMNPQRSTVWXYZ23456789'; // tanpa huruf hidup dan tanpa yang mirip (I L O 0 1)
// Yang boleh memakai server: aplikasi Android DuniaKu dan Warung Cilik, versi browser di GitHub Pages, dan komputer sendiri saat tes.
const ASAL = /^(https:\/\/duniaku\.invalid|https:\/\/warungcilik\.invalid|https:\/\/iqbalsobarimuhammad-jpg\.github\.io|http:\/\/(127\.0\.0\.1|localhost)(:\d+)?)$/;
const MAKS_TAMU = 10, MAKS_TUAN = 700_000, MAKS_PESAN_TAMU = 8_000, MAKS_LAJU = 200;
const TUNGGU_TUAN = 5 * 60_000, TUNGGU_TAMU = 2 * 60_000, UMUR = 12 * 3600_000, RONDA = 60_000;

const acak = (n, huruf) => { let s = ''; while (s.length < n) for (const b of crypto.getRandomValues(new Uint8Array(n * 2))) if (b < 256 - (256 % huruf.length) && s.length < n) s += huruf[b % huruf.length]; return s; };
const token = () => crypto.randomUUID();

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/akun/')) {
      const asal = req.headers.get('Origin'), kepala = { 'Cache-Control': 'no-store', Vary: 'Origin' };
      if (asal) { if (!ASAL.test(asal)) return new Response('Asal ditolak\n', { status: 403 }); Object.assign(kepala, { 'Access-Control-Allow-Origin': asal, 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Max-Age': '86400' }); }
      return req.method === 'OPTIONS' ? new Response(null, { status: 204, headers: kepala }) : layaniAkun(req, env, url.pathname.slice(6), kepala);
    }
    if (url.pathname !== '/main') return new Response('Server DuniaKu jalan.\n', { status: url.pathname === '/' ? 200 : 404 });
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Butuh WebSocket\n', { status: 426 });
    const asal = req.headers.get('Origin'); if (asal && !ASAL.test(asal)) return new Response('Asal ditolak\n', { status: 403 });
    const kode = (url.searchParams.get('kode') || '').toUpperCase();
    if (url.searchParams.has('kode')) {
      if (kode.length !== 6 || [...kode].some((h) => !HURUF.includes(h))) return tolak('takada');
      return env.RUANG.getByName(kode).fetch(req);
    }
    for (let i = 0; i < 5; i++) {
      const k = acak(6, HURUF); url.searchParams.set('buat', k);
      const r = await env.RUANG.getByName(k).fetch(new Request(url, req)); if (r.status !== 409) return r;
    }
    return tolak('sibuk');
  },
};
// Alasan ditolak dikirim lewat sambungan, karena browser tidak bisa membaca balasan HTTP dari WebSocket yang gagal.
function tolak(alasan) {
  const [luar, dalam] = Object.values(new WebSocketPair()); dalam.accept(); dalam.send(`!${JSON.stringify({ t: 'gagal', alasan })}`); dalam.close(4000, alasan);
  return new Response(null, { status: 101, webSocket: luar });
}

export class RuangOnline extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.laju = new Map();
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('.', '.'));
    // r: { kode, token, dibuat, berikut, tuanHabis, lepas: { id: { token, habis } } }
    ctx.blockConcurrencyWhile(async () => { this.r = (await ctx.storage.get('r')) || null; });
  }
  simpan() { return this.ctx.storage.put('r', this.r); }
  // Saat sebuah sambungan ditutup oleh kita sendiri, "usai" ditandai supaya tidak dianggap sinyal hilang.
  soket(label) { return this.ctx.getWebSockets(label).find((w) => w.readyState === 1 && !w.deserializeAttachment()?.usai); }
  tamu() { return this.ctx.getWebSockets('tamu').filter((w) => w.readyState === 1 && !w.deserializeAttachment()?.usai); }
  kirim(w, s) { try { w?.send(s); } catch { /* baru saja putus */ } }
  kabari(w, isi) { this.kirim(w, `!${JSON.stringify(isi)}`); }
  akhiri(w, alasan) { try { w.serializeAttachment({ ...w.deserializeAttachment(), usai: true }); w.close(4001, alasan); } catch { /* sudah tertutup */ } }
  terima(label, isi) {
    const [luar, dalam] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(dalam, label); dalam.serializeAttachment({ ...isi, sejak: Date.now() });
    return [dalam, new Response(null, { status: 101, webSocket: luar })];
  }

  async fetch(req) {
    const q = new URL(req.url).searchParams, lagi = q.get('lagi');
    if (q.has('buat')) {
      if (this.r) return new Response(null, { status: 409 });
      this.r = { kode: q.get('buat'), token: token(), dibuat: Date.now(), berikut: 1, tuanHabis: 0, lepas: {} }; await this.simpan(); await this.ctx.storage.setAlarm(Date.now() + RONDA);
      const [w, balas] = this.terima(['tuan'], { tuan: true }); this.kabari(w, { t: 'ruang', kode: this.r.kode, token: this.r.token }); return balas;
    }
    const r = this.r;
    if (!r) return tolak('takada');
    if (lagi && lagi === r.token) { // HP tuan rumah menyambung lagi
      for (const w of this.ctx.getWebSockets('tuan')) this.akhiri(w, 'diganti');
      const [w, balas] = this.terima(['tuan'], { tuan: true }); r.tuanHabis = 0; await this.simpan();
      this.kabari(w, { t: 'lagi', ids: [...this.tamu().map((s) => s.deserializeAttachment().id), ...Object.keys(r.lepas)] }); return balas;
    }
    if (lagi) {
      const lama = this.tamu().find((w) => w.deserializeAttachment().token === lagi), id = lama ? lama.deserializeAttachment().id : Object.keys(r.lepas).find((k) => r.lepas[k].token === lagi);
      if (!id) return tolak('habis');
      if (lama) this.akhiri(lama, 'diganti');
      delete r.lepas[id]; await this.simpan();
      const [w, balas] = this.terima(['tamu', id], { id, token: lagi }); this.kabari(w, { t: 'lagi' }); this.kabari(this.soket('tuan'), { t: 'lagi', ids: [id], satu: true }); return balas;
    }
    const tuan = this.soket('tuan'); if (!tuan) return tolak('tunggu');
    if (this.tamu().length + Object.keys(r.lepas).length >= MAKS_TAMU) return tolak('penuh');
    const id = `o${r.berikut++}`, t = token(); await this.simpan();
    const [w, balas] = this.terima(['tamu', id], { id, token: t }); this.kabari(w, { t: 'masuk', token: t }); this.kabari(tuan, { t: 'datang', id }); return balas;
  }

  async webSocketMessage(w, m) {
    const a = w.deserializeAttachment(); if (!a || a.usai || !this.r) return;
    if (typeof m !== 'string' || m.length > (a.tuan ? MAKS_TUAN : MAKS_PESAN_TAMU) || this.terlaluCepat(w)) { this.akhiri(w, 'kebanyakan'); return this.pergi(a); }
    const j = m[0];
    if (!a.tuan) { if (j === 'p') this.kirim(this.soket('tuan'), `p${a.id}:${m.slice(1)}`); else if (j === 'z') { this.akhiri(w, 'keluar'); await this.pergi(a); } return; }
    if (j === 's') {
      const n = m.indexOf('\n'); let l; try { l = JSON.parse(m.slice(1, n)); } catch { return; }
      const isi = `p${m.slice(n + 1, -1)},"q":`; if (n > 0 && Array.isArray(l)) for (const [id, q] of l.slice(0, MAKS_TAMU)) if (Number.isInteger(q)) this.kirim(this.soket(String(id)), `${isi}${q}}`);
    } else if (j === 'k') { const n = m.indexOf(':'); if (n > 1) this.kirim(this.soket(m.slice(1, n)), `p${m.slice(n + 1)}`); }
    else if (j === 'x') {
      const id = m.slice(1), s = this.soket(id); if (s && !s.deserializeAttachment().tuan) { this.kabari(s, { t: 'putus' }); this.akhiri(s, 'dikeluarkan'); }
      if (this.r.lepas[id]) { delete this.r.lepas[id]; await this.simpan(); }
    } else if (j === 'z') await this.bubar();
  }
  terlaluCepat(w) { const d = Math.floor(Date.now() / 1000), l = this.laju.get(w); if (!l || l.d !== d) { this.laju.set(w, { d, n: 1 }); return false; } return ++l.n > MAKS_LAJU; }

  async webSocketClose(w) { await this.hilang(w); }
  async webSocketError(w) { await this.hilang(w); }
  // Sinyal hilang: tempatnya dijaga dulu, siapa tahu HP-nya menyambung lagi.
  async hilang(w) {
    this.laju.delete(w); const a = w.deserializeAttachment(); try { w.close(); } catch { /* sudah */ }
    if (!a || a.usai || !this.r) return; try { w.serializeAttachment({ ...a, usai: true }); } catch { /* sudah tertutup */ }
    if (a.tuan) this.r.tuanHabis = Date.now() + TUNGGU_TUAN; else this.r.lepas[a.id] = { token: a.token, habis: Date.now() + TUNGGU_TAMU };
    await this.simpan();
  }
  async pergi(a) { if (a.tuan) return this.bubar(); if (this.r?.lepas[a.id]) { delete this.r.lepas[a.id]; await this.simpan(); } this.kabari(this.soket('tuan'), { t: 'pergi', id: a.id }); }
  async bubar() {
    for (const w of this.ctx.getWebSockets()) if (!w.deserializeAttachment()?.usai) { if (!w.deserializeAttachment()?.tuan) this.kabari(w, { t: 'bubar' }); this.akhiri(w, 'bubar'); }
    this.r = null; this.laju.clear(); await this.ctx.storage.deleteAlarm(); await this.ctx.storage.deleteAll();
  }
  // Ronda tiap menit: buang yang sudah terlalu lama hilang, dan yang sambungannya diam-diam mati.
  async alarm() {
    const r = this.r, kini = Date.now(); if (!r) return;
    const dengar = (w) => Math.max(this.ctx.getWebSocketAutoResponseTimestamp(w)?.getTime() || 0, w.deserializeAttachment().sejak);
    const tuan = this.soket('tuan');
    if (kini - r.dibuat > UMUR || (tuan ? kini - dengar(tuan) > TUNGGU_TUAN : r.tuanHabis && kini > r.tuanHabis)) return this.bubar();
    for (const [id, l] of Object.entries(r.lepas)) if (kini > l.habis) await this.pergi({ id });
    for (const w of this.tamu()) if (kini - dengar(w) > TUNGGU_TAMU) { const a = w.deserializeAttachment(); this.akhiri(w, 'diam'); await this.pergi(a); }
    await this.ctx.storage.setAlarm(kini + RONDA);
  }
}
