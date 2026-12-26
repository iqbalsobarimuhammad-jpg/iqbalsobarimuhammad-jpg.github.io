// Merekam adegan promosi jadi potongan video bersih: node rekam.cjs <alamat> <keluaran> <lebar>x<tinggi> <adegan,...|semua> [foto]
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const [alamat, keluar, ukuran, daftar, mode] = process.argv.slice(2), [W, H] = ukuran.split('x').map(Number), FPS = 30; fs.mkdirSync(keluar, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 }); p.on('pageerror', (e) => console.log('ERR', e.stack.slice(0, 500)));
  await p.addInitScript((v) => { localStorage.setItem('benih.setelan', '{"pembuka":true,"suara":false,"musik":false}'); localStorage.setItem('benih.slot1', v); }, fs.readFileSync(path.join(__dirname, '../../uji/simpan-v11.json'), 'utf8'));
  await p.goto(alamat + '#uji', { waitUntil: 'commit', timeout: 90000 }); await p.waitForFunction(() => window.__uji, null, { timeout: 90000 }); await p.evaluate(() => { const r = __uji.pandang.r; window.__asli = r.render; r.render = () => {}; }); await p.click('[data-buka="1"]'); await p.waitForFunction(() => document.body.dataset.mode === 'main' && !__uji.sibuk, null, { timeout: 90000 });
  await p.evaluate(async () => { window.requestAnimationFrame = () => 0; await new Promise((r) => setTimeout(r, 200)); __uji.pandang.r.render = window.__asli; }); await p.setViewportSize({ width: W, height: H }); // putaran game berhenti, sekarang sutradaranya yang memegang waktu
  await p.evaluate((a) => import(a), new URL('alat/promo/adegan.js', alamat).href);
  const nama = daftar === 'semua' ? await p.evaluate(() => __promo.URUT) : daftar.split(',');
  for (const n of nama) {
    const mulai = Date.now(), lama = await p.evaluate((n) => { __promo.mulai(n); return __promo.lama(n); }, n), jumlah = Math.round(lama * FPS) + 3; // tiga bingkai cadangan untuk memotong tepat
    if (mode === 'foto') { const di = [0.12, 0.88].map((f) => Math.floor(f * jumlah)); for (let i = 0, j = 0; i <= di[1]; i++) { const f = await p.evaluate(([dt, a]) => { const v = __uji.pandang.r, s = v.render; if (!a) v.render = () => {}; __promo.langkah(dt); v.render = s; return a ? __promo.ambil(0.85) : ''; }, [1 / FPS, i === di[j]]); if (f) fs.writeFileSync(path.join(keluar, `${n}-${j++}.jpg`), Buffer.from(f.split(',')[1], 'base64')); } }
    else {
      const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '14', '-pix_fmt', 'yuv420p', '-threads', '1', path.join(keluar, n + '.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] });
      for (let i = 0; i < jumlah; i++) { const f = await p.evaluate((dt) => { __promo.langkah(dt); return __promo.ambil(); }, 1 / FPS); if (!ff.stdin.write(Buffer.from(f.split(',')[1], 'base64'))) await new Promise((r) => ff.stdin.once('drain', r)); } ff.stdin.end(); await new Promise((r) => ff.on('close', r));
    }
    console.log(n, lama.toFixed(2) + ' dtk,', ((Date.now() - mulai) / 1000).toFixed(0) + ' dtk merekam');
  }
  await b.close();
})().catch((e) => { console.log('GAGAL', e.stack.slice(0, 700)); process.exit(1); });
