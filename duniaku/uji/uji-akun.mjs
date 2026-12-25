// Tes akun: beberapa HP, satu server. node uji/uji-akun.mjs (menyalakan server sendiri lewat WRANGLER=/lokasi/wrangler)
import assert from 'node:assert/strict'; import { spawn } from 'node:child_process'; import { generateKeyPairSync, createSign } from 'node:crypto';
const PORT = 8791, server = `http://127.0.0.1:${PORT}`, KLIEN = 'uji.apps.googleusercontent.com', tidur = (ms) => new Promise((r) => setTimeout(r, ms));
const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 }), lain = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey, jwk = { ...publicKey.export({ format: 'jwk' }), kid: 'k1' };
const b = (x) => Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64url');
const jwt = (isi, { kunci = privateKey, kepala = { alg: 'RS256', kid: 'k1' } } = {}) => { const s = `${b(kepala)}.${b({ iss: 'https://accounts.google.com', aud: KLIEN, iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 3000, ...isi })}`; return `${s}.${createSign('RSA-SHA256').update(s).sign(kunci).toString('base64url')}`; };
const proses = spawn(process.env.WRANGLER || 'wrangler', ['dev', '--port', PORT, '--ip', '127.0.0.1', '--persist-to', process.env.TMPDIR_UJI || '/tmp/duniaku-uji-akun', '--var', `GOOGLE_KLIEN:${KLIEN}`, '--var', `KUNCI_UJI:${JSON.stringify([jwk])}`], { cwd: new URL('../server', import.meta.url).pathname, env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' }, stdio: 'ignore', detached: true });
process.on('exit', () => { try { process.kill(-proses.pid); } catch { /* sudah mati */ } });
for (let i = 0; i < 80; i++) { try { if ((await fetch(server)).ok) break; } catch { /* belum */ } await tidur(250); }

globalThis.location = { hash: '' }; let gagal = 0; const uji = async (n, f) => { try { await f(); console.log('ok   ', n); } catch (e) { gagal++; console.log('GAGAL', n, e.stack.split('\n').slice(0, 4).join(' | ')); } };
const { Akun } = await import('../src/akun.js'); const { Dunia, buatSel } = await import('../src/dunia.js'); const { buatContoh } = await import('../src/contoh.js');
let nomor = 0; const lari = Math.random().toString(36).slice(2);
// Tiap HP punya localStorage dan salinan simpan.js sendiri.
async function hp(batas = Infinity) {
  const isi = new Map(); const ls = { getItem: (k) => isi.get(k) ?? null, setItem: (k, v) => { let n = String(v).length; for (const [q, w] of isi) if (q !== k) n += w.length; if (n > batas) throw new Error('penuh'); isi.set(k, String(v)); }, removeItem: (k) => isi.delete(k), key: (i) => [...isi.keys()][i], get length() { return isi.size; } };
  globalThis.localStorage = ls; const simpan = await import(`../src/simpan.js?hp=${++nomor}`), h = { isi, simpan, pesan: [], boleh: true, profil: { tokoh: null, panggilan: '' }, ls };
  const jaga = (f) => (...a) => { globalThis.localStorage = ls; return f(...a); }, s = Object.fromEntries(Object.entries(simpan).map(([k, f]) => [k, typeof f === 'function' ? jaga(f) : f])); h.simpan = s;
  h.baru = () => new Akun({ simpan: s, boleh: () => h.boleh, profil: () => h.profil, pasangProfil: (p) => { h.profil = p; }, berubah() {}, pesan: (t) => h.pesan.push(t), periksa: (d) => Dunia.dariData(d) }, server); h.akun = h.baru();
  h.masuk = (sub) => h.akun.masuk(async (nonce) => ({ token: jwt({ sub: `${lari}-${sub}`, nonce, email: 'x@y.z' }), email: 'x@y.z' })); h.nama = () => s.daftarMap().map((m) => m.nama).sort();
  h.map = (nama, contoh = 'padang') => { const d = buatContoh(contoh); d.nama = nama; assert.ok(s.simpanMap(d, 'data:image/jpeg;base64,AAAA')); return d.id; };
  h.ubah = async (id, y) => { await tidur(3); const d = s.bukaMap(id); d.set(5, y, 5, buatSel(3)); assert.ok(s.simpanMap(d)); }; h.ada = (id, y) => s.bukaMap(id).get(5, y, 5) !== 0; return h;
}
const api = (aksi, isi, token) => fetch(`${server}/akun/${aksi}`, { method: 'POST', headers: { Origin: 'https://duniaku.invalid', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(isi || {}) });

await uji('token Google palsu, basi, salah tujuan, dan nonce beda ditolak', async () => {
  const kini = Math.floor(Date.now() / 1000), n = 'n1', t = async (tok, nonce = n) => (await api('masuk', { idToken: tok, nonce })).status;
  assert.equal(await t(jwt({ sub: 'x', nonce: n })), 200); assert.equal(await t(jwt({ sub: 'x', nonce: n }, { kunci: lain })), 401); assert.equal(await t(jwt({ sub: 'x', nonce: n, aud: 'lain' })), 401); assert.equal(await t(jwt({ sub: 'x', nonce: n, exp: kini - 99 })), 401);
  assert.equal(await t(jwt({ sub: 'x', nonce: n, iss: 'https://jahat.com' })), 401); assert.equal(await t(jwt({ sub: 'x', nonce: n }), 'beda'), 401); assert.equal(await t(jwt({ sub: 'x' }), undefined), 401); assert.equal(await t(jwt({ sub: 'x', nonce: n }, { kepala: { alg: 'none', kid: 'k1' } })), 401); assert.equal(await t('a.b.c'), 401); assert.equal(await t(''), 401);
});
await uji('tanpa sesi yang benar tidak bisa membaca apa pun; asal lain ditolak', async () => {
  const j = await (await api('masuk', { idToken: jwt({ sub: 'rahasia', nonce: 'n' }), nonce: 'n' })).json(), [a] = j.token.split('.');
  for (const t of [null, 'x', `${a}.salah`, `${a}.`, `${'0'.repeat(64)}.abc`]) assert.equal((await api('lihat', {}, t)).status, 401, String(t)); assert.equal((await api('lihat', {}, j.token)).status, 200);
  assert.equal((await fetch(`${server}/akun/lihat`, { method: 'POST', headers: { Origin: 'https://jahat.com' } })).status, 403); const o = await fetch(`${server}/akun/lihat`, { method: 'OPTIONS', headers: { Origin: 'https://duniaku.invalid' } }); assert.equal(o.status, 204); assert.ok(o.headers.get('access-control-allow-headers').includes('Authorization'));
  for (const [x, i] of [['simpan', {}], ['simpan', { id: '../x', data: '', nama: '', t: 1, dasar: 0 }], ['ambil', { id: 5 }], ['aneh', { id: 'abcdefg' }]]) assert.ok((await api(x, i, j.token)).status >= 400);
});
await uji('map dan karakter pindah ke HP baru, lengkap dengan foto dan rekor', async () => {
  const a = await hp(); a.profil = { tokoh: { topi: [2, 1] }, panggilan: 'Budi' }; const id = a.map('Istana', 'koin'); a.map('Taman'); a.simpan.catatRekor(id, 12.5); assert.ok(await a.masuk('pindah')); assert.equal(a.akun.keadaan, 'sama');
  const c = await hp(); assert.ok(await c.masuk('pindah')); assert.deepEqual(c.nama(), ['Istana', 'Taman']); assert.deepEqual(c.profil, a.profil); assert.equal(c.simpan.dataMap(id), a.simpan.dataMap(id)); assert.equal(c.simpan.fotoMap(id), 'data:image/jpeg;base64,AAAA'); assert.equal(c.simpan.daftarMap().find((m) => m.id === id).terbaik, 12.5);
  c.simpan.catatRekor(id, 9); await c.ubah(id, 9); await c.akun.selaras(); await a.akun.selaras(); assert.ok(a.ada(id, 9)); c.profil = { tokoh: null, panggilan: 'Budi 2' }; await c.akun.selaras(); await a.akun.selaras(); assert.equal(a.profil.panggilan, 'Budi 2');
  const isi = [...c.isi].sort().toString(); await c.akun.selaras(); assert.equal([...c.isi].sort().toString(), isi, 'tidak berubah kalau sudah sama');
});
await uji('kemajuan belajar dari dua HP digabung di akun', async () => {
  const { Pelajaran } = await import('../src/soal.js'), { ringkas } = await import('../src/kemajuan.js'), a = await hp(), c = await hp(), kosong = { tokoh: null, panggilan: '' }, isi = (h) => h.profil.belajar?.t.uang?.[3];
  const kerja = (h, n, salah = 0) => { const p = new Pelajaran(h.profil.belajar || { kelas: 3 }); for (let i = 0; i < n; i++) p.catat({ id: 'uang', lv: 1, benih: 1 }, salah); h.profil = { ...h.profil, belajar: ringkas(p.data) }; };
  a.profil = c.profil = { ...kosong, belajar: null }; kerja(a, 3); await a.masuk('belajar'); await c.masuk('belajar'); assert.equal(isi(c), 3);
  kerja(a, 2); kerja(c, 4, 1); await a.akun.selaras(); await c.akun.selaras(); await a.akun.selaras(); assert.deepEqual([isi(a), isi(c)], [9, 9]); assert.deepEqual(a.profil, c.profil); assert.equal(a.akun.keadaan, 'sama');
  c.profil = { ...c.profil, belajar: { ...c.profil.belajar, kelas: 4 } }; kerja(a, 1); await c.akun.selaras(); await a.akun.selaras(); await c.akun.selaras(); assert.deepEqual([a.profil.belajar.kelas, isi(a), isi(c)], [4, 10, 10]);
  const lama = await hp(); lama.profil = kosong; await lama.masuk('belajar'); lama.profil = { ...kosong, panggilan: 'Versi lama' }; await lama.akun.selaras(); await a.akun.selaras(); assert.deepEqual([a.profil.panggilan, isi(a)], ['Versi lama', 10]);
  const rev = a.akun.data.profil.rev; await a.akun.selaras(); await c.akun.selaras(); await a.akun.selaras(); assert.ok(a.akun.data.profil.rev <= rev + 1, 'tidak saling mengirim terus'); kerja(c, 1); c.boleh = false; await c.akun.selaras(); await a.akun.selaras(); c.boleh = true; await c.akun.selaras(); await a.akun.selaras(); assert.deepEqual([isi(a), isi(c)], [11, 11]);
});
await uji('dompet dua HP digabung di akun, barang yang dibeli muncul di HP lain', async () => {
  const { tambahKoin, beli, saldo, rapikanDompet } = await import('../src/dompet.js'), a = await hp(), c = await hp(), d = (n, k) => tambahKoin(rapikanDompet(null), k, n);
  a.profil = { tokoh: null, panggilan: '', dompet: d(60, 'aa') }; c.profil = { tokoh: null, panggilan: '', dompet: d(50, 'bb') }; await a.masuk('dompet'); await c.masuk('dompet'); await a.akun.selaras(); assert.deepEqual([saldo(a.profil.dompet), saldo(c.profil.dompet)], [110, 110]);
  a.profil = { ...a.profil, dompet: beli(a.profil.dompet, 'topeng', 5) }; c.profil = { ...c.profil, dompet: tambahKoin(c.profil.dompet, 'bb', 7) }; await a.akun.selaras(); await c.akun.selaras(); await a.akun.selaras(); assert.deepEqual(a.profil, c.profil); assert.deepEqual([saldo(a.profil.dompet), a.profil.dompet.b], [17, 'e']);
  const rev = a.akun.data.profil.rev; await a.akun.selaras(); await c.akun.selaras(); assert.equal(a.akun.data.profil.rev, rev, 'tidak saling mengirim terus');
});
await uji('diubah di dua HP: keduanya disimpan; dihapus di satu HP: hilang di yang lain', async () => {
  const a = await hp(), c = await hp(), id = a.map('Kota'); await a.masuk('dua'); await c.masuk('dua'); await a.ubah(id, 7); await c.ubah(id, 8); await a.akun.selaras(); await c.akun.selaras(); assert.deepEqual(c.nama(), ['Kota', 'Kota (HP ini)']); assert.ok(c.ada(id, 7) && !c.ada(id, 8)); assert.equal(c.pesan.length, 1);
  await a.akun.selaras(); assert.deepEqual(a.nama(), c.nama()); const s = a.simpan.daftarMap().find((m) => m.nama !== 'Kota').id; assert.ok(a.ada(s, 8));
  a.simpan.hapusMap(s); await a.akun.selaras(); await c.akun.selaras(); assert.deepEqual(c.nama(), ['Kota']); assert.deepEqual(a.simpan.hapusanAwan(a.akun.data.akun), []);
  a.simpan.hapusMap(id); await c.ubah(id, 10); await a.akun.selaras(); await c.akun.selaras(); await a.akun.selaras(); assert.ok(a.ada(id, 10), 'yang diubah menang atas yang dihapus');
  c.simpan.hapusMap(id); await a.ubah(id, 11); await a.akun.selaras(); await c.akun.selaras(); assert.ok(c.ada(id, 11), 'hapusan basi tidak membuang perubahan baru');
});
await uji('kakak dan adik di satu HP: map tidak tercampur', async () => {
  const h = await hp(); h.map('Punya kakak'); await h.masuk('kakak'); await h.akun.keluar(); h.map('Punya adik'); await h.masuk('adik'); assert.deepEqual(h.nama(), ['Punya adik', 'Punya kakak']);
  const k = await hp(), d = await hp(); await k.masuk('kakak'); await d.masuk('adik'); assert.deepEqual(k.nama(), ['Punya kakak']); assert.deepEqual(d.nama(), ['Punya adik']);
});
await uji('sedang tidak di layar rumah: isi HP tidak diganti, menyusul kemudian', async () => {
  const a = await hp(), c = await hp(), id = a.map('Gua'); await a.masuk('tunda'); await c.masuk('tunda'); await a.ubah(id, 7); await a.akun.selaras(); c.boleh = false; await c.akun.selaras(); assert.ok(!c.ada(id, 7)); assert.equal(c.akun.keadaan, 'belum'); c.boleh = true; await c.akun.selaras(); assert.ok(c.ada(id, 7)); assert.equal(c.akun.keadaan, 'sama');
});
await uji('tanpa internet: map aman di HP, terkirim saat tersambung; sesi mati minta masuk lagi', async () => {
  const a = await hp(); await a.masuk('putus'); const asli = a.akun.server; a.akun.server = 'http://127.0.0.1:1'; a.map('Offline'); assert.equal(await a.akun.selaras(), false); assert.equal(a.akun.keadaan, 'belum'); assert.ok(a.akun.masukkah); a.akun.server = asli; await a.akun.selaras(); assert.equal(a.akun.keadaan, 'sama');
  const n = a.baru(); assert.ok(n.masukkah); n.server = asli; assert.ok(await n.selaras()); a.akun.data.token = `${a.akun.data.token.split('.')[0]}.mati`; await a.akun.selaras(); assert.equal(a.akun.keadaan, 'keluar'); assert.deepEqual(a.nama(), ['Offline']);
});
await uji('memori HP penuh: map lama utuh, tidak ada map setengah jadi', async () => {
  const a = await hp(); a.map('Besar', 'pulau'); a.map('Besar 2', 'pulau'); await a.masuk('penuh'); const c = await hp(9000); const id = c.map('Kecil'); await c.masuk('penuh'); assert.equal(c.akun.keadaan, 'memori'); assert.ok(c.simpan.bukaMap(id)); for (const m of c.simpan.daftarMap()) c.simpan.bukaMap(m.id);
});
await uji('banyak map, batas 100, dan hapus akun', async () => {
  const a = await hp(); for (let i = 0; i < 102; i++) a.map(`M${i}`); await a.masuk('banyak'); assert.equal(a.akun.keadaan, 'penuh'); const j = await (await api('lihat', {}, a.akun.data.token)).json(); assert.equal(j.map.length, 100); const t = a.akun.data.token; await a.akun.musnah(); assert.equal((await api('lihat', {}, t)).status, 401); assert.equal(a.nama().length, 102); assert.ok(a.simpan.daftarMap().every((m) => !m.awan));
  const c = await hp(); await c.masuk('banyak'); assert.equal(c.nama().length, 0);
});
await uji('dua sinkron bersamaan dan HP mati di tengah tidak menggandakan map', async () => {
  const a = await hp(); for (let i = 0; i < 6; i++) a.map(`S${i}`); const p = a.masuk('tengah'); await tidur(40); const n = a.akun.data && a.baru(); await Promise.all([p, n?.selaras()]); await a.akun.selaras(); assert.equal(a.nama().length, 6, a.nama().join()); const c = await hp(); await c.masuk('tengah'); assert.equal(c.nama().length, 6);
});
console.log(gagal ? `${gagal} tes gagal.` : 'Semua lolos.'); process.exit(gagal ? 1 : 0);
