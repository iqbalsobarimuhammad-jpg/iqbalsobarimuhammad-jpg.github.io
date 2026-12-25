// Main sungguhan lewat sentuhan di browser: node uji/main-sentuh.cjs [alamat]. Butuh Playwright dan server berkas di folder game.
const { chromium } = require('playwright'), assert = require('node:assert/strict');
const alamat = (process.argv[2] || 'http://127.0.0.1:8123/') + '#uji';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), c = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), p = await c.newPage(), salah = [];
  p.on('pageerror', (e) => salah.push(e.stack)); p.on('console', (m) => m.type() === 'error' && salah.push(m.text()));
  const cdp = await c.newCDPSession(p), jari = new Map(), kirim = (type) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...jari].map(([id, [x, y]]) => ({ id, x, y })) });
  const turun = async (id, x, y) => { jari.set(id, [x, y]); await kirim('touchStart'); }, geser = async (id, x, y) => { jari.set(id, [x, y]); await kirim('touchMove'); }, naik = async (id) => { jari.delete(id); await kirim('touchEnd'); };
  const siapkan = async () => { await p.goto('about:blank'); await p.goto(alamat); await p.waitForFunction(() => window.__uji); await p.evaluate(() => { const v = __uji.pandang; v.r.render = () => {}; }); }; // gambar dimatikan supaya cepat
  const u = (f, a) => p.evaluate(f, a), k = () => u(() => JSON.parse(JSON.stringify(__uji.k))), ori = () => u(() => ({ ...__uji.orang }));
  const obrolBeres = async () => { for (let i = 0; i < 40 && await p.isVisible('#obrol'); i++) await p.tap('#obrol .kotak'); };
  // jalan ke titik memakai analog
  const ke = async (x, z, d = 0.18) => { await turun(1, 110, 290); for (let i = 0; i < 400; i++) { const o = await ori(), dx = x - o.x, dz = z - o.z, j = Math.hypot(dx, dz); if (j < d) break; const s = j < 0.6 ? 24 : 52; await geser(1, 110 + dx / j * s, 290 + dz / j * s); await p.waitForTimeout(16); if (i === 399) throw new Error(`tidak sampai ke ${x},${z}: ${JSON.stringify(o)}`); } await naik(1); };
  const hadap = async (dx, dz) => { await turun(1, 110, 290); await geser(1, 110 + dx * 16, 290 + dz * 16); await p.waitForTimeout(50); await naik(1); };
  const tekan = async () => { await turun(2, 772, 320); await p.waitForTimeout(60); await naik(2); await p.waitForTimeout(480); };
  const ketukAlat = (a) => p.tap(`[data-alat=${a}]`), alat = async (a) => { if ((await k()).alat !== a) await ketukAlat(a); }, pusat = (i) => ({ x: -6 + (i % 10 + 0.5) * 1.2, z: -3.1 + (Math.floor(i / 10) + 0.5) * 1.2 });

  await siapkan(); await p.tap('[data-baru="1"]'); await p.fill('#nama', '<b>Bo'); await p.tap('[data-k=mulai]');
  await p.waitForFunction(() => __uji.pembuka); assert.equal(await p.isVisible('#lewati'), false); assert.equal(await u(() => window.__kembali()), true); assert.ok(await u(() => !!__uji.pembuka), 'kali pertama tidak bisa dilewati'); await p.waitForFunction(() => document.getElementById('narasi').textContent.startsWith('Bumi tidak'));
  await u(() => { const j = setInterval(() => { const f = __uji.pembuka; if (f) f.t += 0.5; else clearInterval(j); }, 40); }); await p.waitForSelector('#obrol:not([hidden])', { timeout: 25000 }); console.log('ok  pembuka diputar utuh lalu bangun di kamar'); await obrolBeres();
  assert.equal((await k()).nama, '<b>Bo'); await u(() => { __uji.k.petak.forEach((q, i) => { if (i >= 40) q.isi = i > 42 && i < 46 ? 'semak' : null; }); __uji.pandang.ladang(__uji.k); }); // jalur uji dibuat tetap
  await ke(-11, -4.1); await ke(-6.5, -4.1); await ke(-6.5, 3.2); console.log('ok  keluar kamar lewat pintu dengan analog');
  const petak = [43, 44, 45, 53, 54, 55];
  await ke(-6.5, 5.9); for (const i of petak) { const q = pusat(i); await ke(q.x, i < 50 ? q.z + 0.7 : q.z); if ((await k()).petak[i].isi) { await alat('sabit'); await hadap(0, -1); await tekan(); } }
  let s = await k(); assert.ok(s.hitung.bersih >= 3, 'bersih'); assert.equal(s.misi, 1);
  for (const a of ['cangkul', 'benih', 'penyiram']) { await alat(a); for (const i of petak) { const q = pusat(i); await ke(q.x, q.z + 0.7, 0.12); await hadap(0, -1); await tekan(); } }
  s = await k(); for (const i of petak) assert.deepEqual([s.petak[i].olah, s.petak[i].tanam, s.petak[i].basah], [true, 'bayam', true], 'petak ' + i); assert.equal(s.misi, 4); assert.equal(s.air, 18); console.log('ok  bersihkan, cangkul, tanam, siram 6 petak; misi berjalan');
  await turun(1, 110, 290); await geser(1, 160, 290); await turun(2, 772, 320); await p.waitForTimeout(400); const gerak = await ori(); await naik(2); await naik(1); assert.ok(gerak.laju > 0.9, 'dua jari'); console.log('ok  jalan dan aksi bersamaan dengan dua jari');
  await ke(-6.5, 5.9); await ke(-6.5, -4.1); await ke(-11, -4.1); await ke(-14.3, -4.1); await hadap(-1, 0); await tekan(); await p.tap('[data-k=ya]'); await p.waitForSelector('text=Mulai hari'); await p.tap('.panel .utama'); await p.waitForFunction(() => !__uji.sibuk);
  s = await k(); assert.equal(s.hari, 2); assert.equal(s.petak[43].umur, 1); assert.equal(s.misi, 5); console.log('ok  tidur, hari berganti, tanaman tumbuh');
  await ke(-12.5, -3); const o1 = await ori(); await u(() => window.__simpan()); await siapkan(); assert.ok((await p.textContent('#slot')).includes('Lanjut, <b>Bo')); await p.tap('[data-buka="1"]'); await p.waitForFunction(() => document.body.dataset.mode === 'main' && !__uji.sibuk);
  const o2 = await ori(), s2 = await k(); assert.ok(Math.hypot(o1.x - o2.x, o1.z - o2.z) < 0.05); assert.deepEqual(s2.petak, s.petak); console.log('ok  tutup game lalu lanjut di tempat yang sama');
  await u(() => { const g = __uji.k; g.petak.forEach((q) => { if (q.tanam) q.siap = true; }); }); await alat('penyiram'); assert.equal((await k()).alat, 'penyiram'); await ketukAlat('penyiram'); assert.equal((await k()).alat, 'tangan'); await p.waitForTimeout(100); assert.equal(await u(() => __uji.orang && __uji.pandang.alatKini), null); console.log('ok  ketuk alat yang dipegang: alat tersimpan, tangan kosong'); await ke(-11, -4.1); await ke(-6.5, -4.1); await ke(-6.5, 5.9); for (const i of petak) { const q = pusat(i); await ke(q.x, q.z + 0.7, 0.12); await hadap(0, -1); await tekan(); }
  s = await k(); assert.equal(s.hasil.bayam, 6); await ke(6.5, 5); await ke(6.5, -4.4); await ke(5.2, -4.6); await hadap(0, -1); await tekan(); await p.tap('[data-k=semua]'); s = await k(); assert.equal(s.setoran.bayam, 6); assert.equal(s.misi, 7); await p.tap('.tutup');
  await ke(0, -4.7); await hadap(0, -1); await tekan(); await p.tap('[data-k=satu][data-v=cabai]'); s = await k(); assert.equal(s.benih.cabai, 1); assert.equal(s.misi, 8); console.log('ok  panen, setor, cetak benih; semua misi pembuka selesai');
  assert.equal(await u(() => window.__kembali()), true); assert.equal(await p.locator('.panel').count(), 0); await u(() => window.__kembali()); await p.waitForSelector('text=Simpan sekarang'); const m1 = (await k()).menit; await p.waitForTimeout(500); assert.equal((await k()).menit, m1); console.log('ok  tombol kembali Android; waktu berhenti saat menu terbuka'); await u(() => window.__kembali());
  await u(() => { __uji.k.menit = 1559.5; }); await p.waitForSelector('text=Kamu ketiduran', { timeout: 8000 }); assert.equal((await k()).tenaga, 50); console.log('ok  begadang sampai jam 2: ambruk, tenaga setengah');
  await siapkan(); await p.tap('[data-baru="2"]'); await p.tap('[data-k=mulai]'); await p.waitForSelector('#lewati:not([hidden])'); await p.waitForTimeout(700); await p.tap('#lewati'); await p.waitForSelector('#obrol:not([hidden])', { timeout: 8000 }); assert.equal(await u(() => document.body.dataset.mode), 'main'); console.log('ok  kali kedua pembuka bisa dilewati');
  assert.deepEqual(salah, []); await b.close(); console.log('\nsemua lolos');
})().catch((e) => { console.error('GAGAL', e.message.slice(0, 1500)); process.exit(1); });
