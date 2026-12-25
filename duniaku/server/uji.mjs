// Tes server: node uji.mjs ws://127.0.0.1:8787   (jalankan "npx wrangler dev" dulu, atau pakai alamat aslinya)
// Memakai awan.js dan ruang.js yang sama dengan game, jadi yang dites jalur lengkapnya.
import assert from 'node:assert/strict';
globalThis.location = { hash: '' };
const { JalaAwan, rapikanKode } = await import('../src/awan.js'); const { Ruang } = await import('../src/ruang.js'); const { Permainan, LANGKAH } = await import('../src/permainan.js'); const { buatContoh } = await import('../src/contoh.js');
const server = process.argv[2] || 'ws://127.0.0.1:8787', tidur = (ms) => new Promise((r) => setTimeout(r, ms));
const sampai = async (f, n, ms = 9000) => { for (let t = 0; t < ms; t += 25) { if (f()) return; await tidur(25); } throw new Error(`terlalu lama: ${n}`); };
let gagal = 0; const semua = []; const uji = async (n, f) => { const t = Date.now(); try { await f(); console.log('ok   ', n, `${Date.now() - t} ms`); } catch (e) { gagal++; console.log('GAGAL', n, e.stack.split('\n').slice(0, 3).join(' | ')); } };
function hp(nama, tuan) {
  const h = { nama, log: [], ada: (j) => h.log.filter((e) => e[0] === j).length }, c = (j) => (...a) => h.log.push([j, ...a]);
  h.jala = new JalaAwan({ sambung: (id) => { c('sambung')(id); h.r?.tersambung(id); }, putus: (id) => { c('putus')(id); h.r?.terputus(id); }, pesan: (id, s) => h.r?.pesan(id, s), gagal: c('gagal'), lagi: (id) => { c('lagi')(id); h.r?.lagi(id); }, kode: (k) => { h.kode = k; }, sinyal: c('sinyal'), habis: c('habis') }, server);
  const on = { minta: (k) => h.r.izinkan(k), pemain() {}, masuk: c('masuk'), keluar: c('keluar'), izin: c('izin'), ditolak: c('tolak'), usai: c('usai'), bubar: c('bubar'), sapa: c('sapa'), potret: c('potret'), mulai: (d, o) => new Permainan(d, c('main'), o) };
  h.r = new Ruang({ jala: h.jala, tuan, nama, tokoh: {}, on }); h.mulai = () => { const d = buatContoh('koin'); return h.r.mulai(d, (o) => new Permainan(d, c('main'), o)); };
  h.jam = setInterval(() => { for (let i = 0; i < 2; i++) { h.r.g?.langkah({ x: 0, z: 0, lompat: false }); h.r.detak(LANGKAH); } }, 33); h.tutup = () => { clearInterval(h.jam); h.r.tutup(); }; semua.push(h); return h;
}
const ruang = async (n) => { const t = hp('tuan', true); t.jala.buat(); await sampai(() => t.kode, 'kode'); const l = []; for (let i = 0; i < n; i++) { const h = hp(`tamu${i}`, false); h.jala.sambung(t.kode); await sampai(() => h.ada('izin'), 'izin'); l.push(h); } return [t, ...l]; };
const putuskan = (h) => { const w = h.jala.w; w.onmessage = null; w.close(); };

await Promise.all([
  uji('versi browser dan aplikasi diterima, situs lain ditolak', async () => {
    const minta = (asal) => fetch(`${server.replace(/^ws/, 'http')}/akun/lihat`, { method: 'OPTIONS', headers: { Origin: asal } });
    for (const a of ['https://iqbalsobarimuhammad-jpg.github.io', 'https://duniaku.invalid', 'http://127.0.0.1:8123']) { const r = await minta(a); assert.equal(r.status, 204, a); assert.equal(r.headers.get('access-control-allow-origin'), a); }
    for (const a of ['https://iqbalsobarimuhammad-jpg.github.io.jahat.com', 'https://iqbalsobarimuhammad-jpgXgithub.io', 'http://iqbalsobarimuhammad-jpg.github.io', 'https://lain.github.io', 'null']) assert.equal((await minta(a)).status, 403, a);
  }),
  uji('kode ruang, masuk, main, koin, dan sapaan sampai ke semua HP', async () => {
    const [t, a, b] = await ruang(2); assert.match(t.kode, /^[B-DF-HJ-NP-TV-Z2-9]{6}$/); assert.equal(rapikanKode(` ${t.kode.slice(0, 3)}-${t.kode.slice(3).toLowerCase()} `), t.kode);
    t.mulai(); await sampai(() => a.r.g && b.r.g && a.r.g.lain.size === 2, 'main'); const c = a.r.g.koin[0]; Object.assign(a.r.g.p, { x: c.x, y: c.y - 0.45, z: c.z, vy: 0 });
    await sampai(() => t.r.g.dapat >= 1 && b.r.g.dapat === t.r.g.dapat, 'koin'); a.r.sapa(2); await sampai(() => b.ada('sapa') && t.ada('sapa'), 'sapa'); assert.deepEqual(b.log.find((e) => e[0] === 'sapa'), ['sapa', 1, 2]);
    const q = a.r.seq; await tidur(1000); console.log(`      paket per detik ${a.r.seq - q}, belum dibalas ${[...t.r.kabel.values()].map((s) => s.seq - s.ack)}`); assert.ok(a.r.seq - q >= 9);
  }),
  uji('sinyal tamu hilang: menyambung lagi tanpa izin ulang, koin disamakan', async () => {
    const [t, a, b] = await ruang(2); t.mulai(); await sampai(() => a.r.g && b.r.g, 'main'); putuskan(a); await sampai(() => a.ada('sinyal'), 'tahu putus');
    const k = t.r.g.koin.slice(0, 3); for (const c of k) t.r.g.tangani('k', c.i, 0); const palsu = a.r.g.koin[5]; palsu.ada = false; // dikira terambil, laporannya hilang
    await sampai(() => a.ada('lagi'), 'kembali'); await sampai(() => a.r.g.dapat === 3 && palsu.ada, 'sama lagi'); assert.equal(t.ada('keluar'), 0); assert.equal(t.r.pemain.size, 3); assert.ok(k.every((c) => !a.r.g.koinIdx.get(c.i).ada));
    putuskan(a); t.mulai(); await sampai(() => a.ada('lagi') === 2 && a.r.mainKe === t.r.mainKe && a.r.g.dapat === 0, 'ikut permainan baru');
  }),
  uji('sinyal tuan rumah hilang: ruang tetap ada, permainan lanjut', async () => {
    const [t, a] = await ruang(1); t.mulai(); await sampai(() => a.r.g, 'main'); putuskan(t); const x = hp('telat', false); await sampai(() => t.ada('sinyal'), 'putus'); x.jala.sambung(t.kode); await sampai(() => x.ada('gagal') || x.ada('izin'), 'jawaban');
    await sampai(() => t.ada('lagi'), 'kembali'); const q = a.r.seq; await sampai(() => a.r.seq > q + 5, 'data jalan lagi'); assert.equal(a.ada('bubar'), 0); t.tutup(); await sampai(() => a.ada('bubar'), 'bubar');
    const y = hp('y', false); y.jala.sambung(t.kode); await sampai(() => y.ada('gagal'), 'ditolak'); assert.equal(y.log.find((e) => e[0] === 'gagal')[2], 'takada');
  }),
  uji('kode salah, tamu keluar, dan tamu dikeluarkan', async () => {
    for (const k of ['BBBBBB', 'xx', 'AAAAAA']) { const x = hp('x', false); x.jala.sambung(k); await sampai(() => x.ada('gagal'), 'gagal'); assert.equal(x.log[0][2], 'takada'); }
    const [t, a, b] = await ruang(2); a.tutup(); await sampai(() => t.ada('keluar'), 'keluar'); const id = [...t.r.kabel.keys()][0]; t.jala.putus(id); await sampai(() => b.ada('bubar'), 'dikeluarkan');
  }),
  uji('pesan liar tidak merusak ruang, yang kelewatan diputus', async () => {
    const [t, a, b] = await ruang(2); for (const s of ['', 'k', 's', 'sxx\n{}', 'p', 'pxx', 'kabc:halo', 'zz'.slice(2)]) a.jala.w.send(s); for (const s of ['s', 's[', 's[[1,2]]\n', 'k:', 'kzz:1', 'xzz', 'ktuan:{}']) t.jala.w.send(s);
    b.jala.w.send('p' + 'x'.repeat(9000)); await sampai(() => t.ada('putus'), 'kebanyakan'); t.mulai(); await sampai(() => a.r.g, 'tetap jalan');
  }),
  uji('8 HP sekaligus', async () => { const l = await ruang(7), t = l[0]; t.mulai(); await sampai(() => l.every((h) => h.r.g && h.r.g.lain.size === 7), 'semua main'); const q = l[7].r.seq; await tidur(1500); assert.ok(l[7].r.seq - q >= 12, `cuma ${l[7].r.seq - q}`); }),
]);
for (const h of semua) h.tutup(); console.log(gagal ? `${gagal} tes gagal.` : 'Semua lolos.'); setTimeout(() => process.exit(gagal ? 1 : 0), 300);
