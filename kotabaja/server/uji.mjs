// Tes server izin: WRANGLER=/lokasi/wrangler node uji.mjs   (server menyala sendiri, memakai kunci Google tiruan dan berkas cerita tiruan)
// node uji.mjs jaga <folder berkas> : server tiruan untuk uji/uji_izin.gd, dengan pintu belakang di :8796 (/masuk?kode=&siapa=, /putus?siapa=&status=, /bos)
import assert from 'node:assert/strict'; import { spawn, execFileSync } from 'node:child_process'; import { mkdtempSync, mkdirSync, writeFileSync, cpSync, rmSync, readFileSync } from 'node:fs'; import { createHash } from 'node:crypto'; import { createServer } from 'node:http'; import { tmpdir } from 'node:os'; import { join, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
const sini = dirname(fileURLToPath(import.meta.url)), T = mkdtempSync(join(tmpdir(), 'tkp-')), PORT = 8795, S = `http://127.0.0.1:${PORT}`, KLIEN = 'klien-uji.apps.googleusercontent.com', tidur = (ms) => new Promise((r) => setTimeout(r, ms));
const buat = () => crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']), asli = await buat(), palsu = await buat(), u = (x) => Buffer.from(x).toString('base64url');
cpSync(join(sini, 'src'), join(T, 'src'), { recursive: true }); mkdirSync(join(T, 'berkas')); writeFileSync(join(T, 'wrangler.jsonc'), readFileSync(join(sini, 'wrangler.jsonc')));
const SANDI = 'u'.repeat(40), ISI = 'rahasia-cerita'.repeat(180000); writeFileSync(join(T, 'berkas/cerita-1.zip'), ISI); writeFileSync(join(T, 'berkas/daftar.json'), JSON.stringify({ versi: 1, berkas: [{ nama: 'cerita-1.zip', sha: createHash('sha256').update(ISI).digest('hex') }] }));
const JAGA = process.argv[2] === 'jaga'; if (JAGA) cpSync(process.argv[3], join(T, 'berkas'), { recursive: true });
writeFileSync(join(T, '.dev.vars'), `GOOGLE_KLIEN=${KLIEN}\nUNGGAH=${SANDI}\nADMIN=Bos@contoh.test\nKUNCI_UJI='${JSON.stringify([{ ...await crypto.subtle.exportKey('jwk', asli.publicKey), kid: 'k1' }])}'\n`);
const token = async (sub, nonce, l = {}, k = asli) => { const t = Math.floor(Date.now() / 1000), d = `${u(JSON.stringify({ alg: 'RS256', kid: 'k1' }))}.${u(JSON.stringify({ iss: 'https://accounts.google.com', aud: KLIEN, sub, nonce, iat: t, exp: t + 3600, email: `${sub}@contoh.test`, email_verified: true, ...l }))}`; return `${d}.${u(Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', k.privateKey, Buffer.from(d))))}`; };
const api = async (a, m, t, h = {}) => { const r = await fetch(`${S}/api/${a}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(t ? { Authorization: `Bearer ${t}` } : {}), ...h }, body: typeof m === 'string' ? m : JSON.stringify(m || {}) }); return [r.status, await r.json().catch(() => ({}))]; };
const ambil = (p, t) => fetch(S + p, { headers: t ? { Authorization: `Bearer ${t}` } : {} });
const masuk = async (sub, l) => { const [s, m] = await api('mulai'); assert.equal(s, 200); const [s2, g] = await api('google', { kode: m.kode, idToken: await token(sub, m.kode, l) }); assert.equal(s2, 200); const [s3, c] = await api('cek', { rahasia: m.rahasia }); assert.equal(s3, 200); return { ...m, ...c, g }; };
const W = process.env.WRANGLER || 'wrangler', LINGK = { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' };
const w = spawn(W, ['dev', '--port', PORT, '--ip', '127.0.0.1'], { cwd: T, env: LINGK, detached: true }); for (const k of ['SIGTERM', 'SIGINT']) process.on(k, () => { try { process.kill(-w.pid, 'SIGTERM'); } catch { } rmSync(T, { recursive: true, force: true }); process.exit(1); }); let log = ''; w.stdout.on('data', (d) => log += d); w.stderr.on('data', (d) => log += d);
let gagal = 0; const uji = async (n, f) => { try { await f(); console.log('ok   ', n); } catch (e) { gagal++; console.log('GAGAL', n, e.stack.split('\n').slice(0, 4).join(' | ')); } };
try {
  for (let i = 0; ; i++) { if (await fetch(S).then((r) => r.ok).catch(() => false)) break; if (i > 120) throw new Error('server tidak menyala\n' + log.slice(-1500)); await tidur(250); }
  execFileSync(process.execPath, [join(sini, 'unggah.mjs'), S, join(T, 'berkas')], { env: { ...process.env, UNGGAH: SANDI } });
  const bos = async () => { const n = crypto.randomUUID(); return (await api('admin/masuk', { nonce: n, idToken: await token('bos', n) }))[1].token; };
  if (JAGA) {
    const pintu = createServer(async (q, r) => {
      const x = new URL(q.url, S), p = (k) => x.searchParams.get(k); let h;
      if (x.pathname === '/masuk') h = await api('google', { kode: p('kode'), idToken: await token(p('siapa'), p('kode')) });
      else if (x.pathname === '/bos') h = [200, { token: await bos() }];
      else { const t = await bos(), o = (await api('admin/daftar', {}, t))[1].orang.find((y) => y.email === `${p('siapa')}@contoh.test`); h = await api('admin/putus', { id: o?.id, status: p('status') }, t); }
      r.writeHead(h[0]); r.end(JSON.stringify(h[1]));
    }).listen(8796, '127.0.0.1'); console.log('siap'); await tidur((+process.argv[4] || 50) * 1000); pintu.close(); process.exitCode = 0;
  } else {
  await uji('berkas cerita tidak bisa diambil tanpa izin lewat jalan mana pun', async () => {
    for (const p of ['/cerita-1.zip', '/daftar.json', '/berkas/cerita-1.zip', '/cerita/cerita-1.zip', '/cerita/daftar.json', '/cerita/../cerita-1.zip', '/cerita//cerita-1.zip', '/%63erita-1.zip', '/cerita/%2e%2e/cerita-1.zip']) { const r = await ambil(p), t = await r.text(); assert.ok(r.status >= 400, `${p} ${r.status}`); assert.ok(!t.includes('rahasia-cerita') && !t.includes('"berkas"'), p); }
    for (const t of ['x', '0'.repeat(64), 'null']) assert.equal((await ambil('/cerita/cerita-1.zip', t)).status, 401);
  });
  await uji('pintu unggah terkunci', async () => {
    const f = (q, sandi, body = 'x') => fetch(`${S}/api/unggah?${q}`, { method: 'POST', headers: sandi ? { 'X-Unggah': sandi } : {}, body }).then((r) => r.status);
    for (const x of [null, 'salah', SANDI.slice(1)]) assert.equal(await f('nama=cerita-1.zip&ke=0', x), 404); for (const q of ['nama=../x&ke=0', 'nama=a.exe&ke=0', 'nama=a.zip&ke=-1', 'nama=a.zip&ke=x', 'nama=a.zip&ke=99']) assert.equal(await f(q, SANDI), 400, q); assert.equal(await f('nama=a.zip&ke=0', SANDI, 'x'.repeat(1_000_001)), 400);
  });
  await uji('minta, tunggu, diizinkan, unduh, dicabut', async () => {
    const [, m] = await api('mulai'); assert.match(m.kode, /^[A-Z2-9]{6}$/); assert.deepEqual(await api('cek', { rahasia: m.rahasia }), [200, { tunggu: true }]);
    const a = await masuk('andi'); assert.equal(a.status, 'minta'); assert.equal(a.email, 'andi@contoh.test'); assert.equal((await ambil('/cerita/cerita-1.zip', a.token)).status, 403); assert.equal((await api('status', {}, a.token))[1].cerita, undefined);
    const t = await bos(), o = (await api('admin/daftar', {}, t))[1].orang.find((x) => x.email === a.email); assert.equal((await api('admin/putus', { id: o.id, status: 'boleh' }, t))[0], 200);
    const s = (await api('status', {}, a.token))[1]; assert.equal(s.status, 'boleh'); assert.equal(s.cerita.versi, 1); const r = await ambil('/cerita/cerita-1.zip', a.token); assert.equal(r.status, 200); assert.equal(await r.text(), ISI); assert.match(r.headers.get('cache-control'), /no-store/);
    for (const p of ['/cerita/..%2fsrc', '/cerita/takada.zip', '/cerita/']) assert.equal((await ambil(p, a.token)).status, 404, p);
    assert.equal((await masuk('andi')).status, 'boleh'); await api('admin/putus', { id: o.id, status: 'tolak' }, t); assert.equal((await ambil('/cerita/cerita-1.zip', a.token)).status, 403); assert.equal((await api('status', {}, a.token))[1].status, 'tolak');
  });
  await uji('token Google palsu, basi, untuk aplikasi lain, atau untuk kode lain ditolak', async () => {
    const [, m] = await api('mulai'), k = m.kode, t = Math.floor(Date.now() / 1000), coba = async (i) => (await api('google', { kode: k, idToken: i }))[0];
    assert.equal(await coba(await token('x', k, {}, palsu)), 401); assert.equal(await coba(await token('x', k, { aud: 'lain' })), 401); assert.equal(await coba(await token('x', k, { iss: 'https://jahat.test' })), 401); assert.equal(await coba(await token('x', k, { exp: t - 100 })), 401);
    assert.equal(await coba(await token('x', 'BBBBBB')), 401); assert.equal(await coba(await token('x', k, { email_verified: false })), 401); for (const s of ['', 'a.b.c', null, 5, {}]) assert.equal(await coba(s), 401);
    assert.equal(await coba(await token('x', k)), 200); assert.equal(await coba(await token('y', k)), 410);
  });
  await uji('kode sekali pakai, kode asal ditolak', async () => { const a = await masuk('sari'); assert.equal((await api('cek', { rahasia: a.rahasia }))[0], 410); assert.equal((await api('cek', { rahasia: 'f'.repeat(64) }))[0], 410); assert.equal((await api('cek', { rahasia: 'x' }))[0], 400); assert.equal((await api('google', { kode: 'ZZZZZZ', idToken: await token('x', 'ZZZZZZ') }))[0], 410); });
  await uji('halaman izin hanya untuk pembuat', async () => {
    const a = await masuk('joko'), n = 'nn'; assert.equal((await api('admin/masuk', { nonce: n, idToken: await token('joko', n) }))[0], 403); assert.equal((await api('admin/masuk', { nonce: n, idToken: await token('z', n, { email: 'bos@contoh.test', email_verified: false }) }))[0], 403); assert.equal((await api('admin/masuk', { nonce: n, idToken: await token('z', n, { email: 'bos@contoh.test' }, palsu) }))[0], 403);
    for (const t of [null, a.token, 'x']) for (const k of ['admin/daftar', 'admin/putus']) assert.equal((await api(k, { id: 'x', status: 'boleh' }, t))[0], 401);
    const t = await bos(); assert.equal((await api('status', {}, t))[0], 401); for (const m of [{ id: 'x', status: 'boleh' }, { id: 5, status: 'boleh' }, {}]) assert.equal((await api('admin/putus', m, t))[0], 400);
    const o = (await api('admin/daftar', {}, t))[1].orang.find((x) => x.email === a.email); assert.equal((await api('admin/putus', { id: o.id, status: 'raja' }, t))[0], 400);
  });
  await uji('hapus data dan keluar', async () => { const a = await masuk('dewi'); assert.equal((await api('hapus', {}, a.token))[0], 200); assert.equal((await api('status', {}, a.token))[0], 401); assert.ok(!(await api('admin/daftar', {}, await bos()))[1].orang.some((x) => x.email === a.email)); const b = await masuk('dewi'); assert.equal(b.status, 'minta'); await api('keluar', {}, b.token); assert.equal((await api('status', {}, b.token))[0], 401); });
  await uji('paling banyak tiga HP per akun', async () => { const L = []; for (let i = 0; i < 4; i++) L.push(await masuk('rudi')); assert.equal((await api('status', {}, L[0].token))[0], 401); for (const x of L.slice(1)) assert.equal((await api('status', {}, x.token))[0], 200); });
  await uji('situs lain, isi rusak, dan isi kebesaran ditolak', async () => { assert.equal((await api('mulai', {}, null, { Origin: 'https://lain.test' }))[0], 403); for (const s of ['{', '5', '"x"']) assert.equal((await api('cek', s))[0], 400); assert.equal((await api('cek', { a: 'x'.repeat(9000) }))[0], 413); assert.equal((await fetch(`${S}/api/status`)).status, 405); assert.equal((await api('ngawur'))[0], 404); });
  await uji('halaman: kode dibersihkan dan ada kebijakan isi', async () => {
    assert.equal((await ambil('/masuk?kode=%3Cscript%3E')).status, 400); const r = await ambil('/masuk?kode=bcdfgh'), t = await r.text(); assert.equal(r.status, 200); assert.ok(t.includes('BCD FGH') && t.includes(KLIEN)); assert.match(r.headers.get('content-security-policy'), /frame-ancestors 'none'/); assert.match(r.headers.get('content-security-policy'), /script-src 'nonce-[^']+' https:\/\/accounts\.google\.com\/gsi\/client;/);
    for (const p of ['/', '/privasi', '/admin']) assert.equal((await ambil(p)).status, 200); assert.equal((await ambil('/lain')).status, 404); for (const p of ['/masuk?kode=BCDFGH', '/admin']) assert.ok(!(await (await ambil(p)).text()).includes('contoh.test'));
  });
  await uji('minta kode terus-terusan direm', async () => { let s; for (let i = 0; i < 25; i++) s = (await api('mulai'))[0]; assert.equal(s, 429); });
  }
} finally { try { process.kill(-w.pid, 'SIGTERM'); } catch { } await tidur(500); rmSync(T, { recursive: true, force: true }); }
if (!JAGA) console.log(gagal ? `${gagal} tes gagal.` : 'Semua lolos.'); process.exit(gagal ? 1 : 0);
