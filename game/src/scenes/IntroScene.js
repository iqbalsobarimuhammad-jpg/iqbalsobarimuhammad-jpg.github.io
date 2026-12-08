// INTRO: "Sumpah Bara", pembukaan cerita bergaya sinematik.
// Gaya ilustrasi HD: tiap adegan adalah lukisan, dihidupkan dengan gerak kamera, cahaya, dan partikel.
import { text, tapArea, hdCamera, HD, HD_BODY, HD_TITLE } from '../ui.js';
import { softTextures, painting, embersHD, smokeHD, glintsHD, glowHD, LINEAR } from '../fxhd.js';

const BAR = 60; // tinggi pita hitam sinematik (atas & bawah)

const LUKISAN = ['nusantara', 'malam', 'balairung', 'sumpah', 'armada', 'desa-terbakar', 'cahaya'];

export class IntroScene extends Phaser.Scene {
  constructor() {
    super('Intro');
  }

  preload() {
    hdCamera(this.cameras.main);
    const t = text(this, 480, 270, 'Memuat...', { font: HD_BODY, size: 22, color: '#bfb6a0' });
    this.load.on('progress', (p) => t.setText(`Memuat... ${Math.round(p * 100)}%`));
    this.load.once('complete', () => t.destroy());
    for (const k of LUKISAN) if (!this.textures.exists(`intro-${k}`)) this.load.image(`intro-${k}`, `assets/latar/intro-${k}.webp`);
    if (!this.textures.exists('latar-kalisari')) this.load.image('latar-kalisari', 'assets/latar/kalisari-pagi.webp');
    if (!this.textures.exists('tokoh-banyu')) this.load.image('tokoh-banyu', 'assets/tokoh/banyu.webp');
    if (!this.textures.exists('mahesa-badan')) this.load.image('mahesa-badan', 'assets/tokoh/mahesa-badan.webp');
    if (!this.textures.exists('banyu-marah-badan')) this.load.image('banyu-marah-badan', 'assets/potret/banyu-marah-badan.webp');
  }

  create() {
    this.audio = this.registry.get('audio');
    softTextures(this);
    for (const k of ['tokoh-banyu', 'mahesa-badan', 'banyu-marah-badan']) this.textures.get(k).setFilter(LINEAR());
    this.objs = [];
    this.finished = false;

    // Kamera dunia (bisa di-zoom/fade) + kamera UI (pita hitam & teks)
    this.cam = hdCamera(this.cameras.main);
    this.cam.setBackgroundColor('#000000');
    this.uiCam = hdCamera(this.cameras.add(0, 0, 1920, 1080));

    const ui = [];
    ui.push(this.add.rectangle(0, 0, 960, BAR, 0x000000).setOrigin(0).setDepth(90));
    ui.push(this.add.rectangle(0, 540 - BAR, 960, BAR, 0x000000).setOrigin(0).setDepth(90));
    this.sub = text(this, 480, 540 - BAR / 2, '', { font: HD_BODY, size: 22, wrap: 900, lineSpacing: 0, color: '#f3ead6' }).setDepth(95);
    ui.push(this.sub);
    this.skip = text(this, 944, BAR / 2, 'LEWATI  ›', { font: HD_BODY, bold: true, size: 16, color: '#bfb6a0', ox: 1, spacing: 2 }).setDepth(99).setAlpha(0);
    tapArea(this.skip, 24, 16).on('pointerup', () => this.finish());
    this.tweens.add({ targets: this.skip, alpha: 0.8, duration: 800, delay: 1200 });
    ui.push(this.skip);
    this.cam.ignore(ui);

    this.input.keyboard?.on('keydown', (e) => {
      if (['Escape', 'Enter', ' '].includes(e.key)) this.finish();
    });

    this.run();
  }

  // ---------------- alat bantu ----------------
  wait(ms) {
    return new Promise((r) => this.time.delayedCall(ms, r));
  }

  fadeOut(ms = 800) {
    return new Promise((r) => {
      this.cam.once('camerafadeoutcomplete', r);
      this.cam.fadeOut(ms, 0, 0, 0);
    });
  }

  fadeIn(ms = 800) {
    this.cam.fadeIn(ms, 0, 0, 0);
    return this.wait(ms);
  }

  // Objek dunia (ikut kamera utama, tidak tampil di kamera UI)
  keep(o) {
    this.uiCam.ignore(o);
    this.objs.push(o);
    return o;
  }

  // Objek teks/UI (tidak ikut zoom kamera dunia)
  keepUI(o) {
    this.cam.ignore(o);
    this.objs.push(o);
    return o;
  }

  bg(key) {
    return this.keep(painting(this, key));
  }

  vignette(alpha = 1) {
    return this.keep(this.add.image(480, 270, 'vignette').setDisplaySize(960, 540).setAlpha(alpha).setDepth(30));
  }

  clear() {
    this.tweens.killTweensOf(this.objs);
    this.cam.zoomEffect.reset();
    for (const o of this.objs) o.destroy();
    this.objs = [];
    this.tweens.killTweensOf(this.sub);
    this.sub.setText('').setAlpha(1);
    this.cam.setZoom(HD);
    this.cam.centerOn(480, 270);
  }

  music(name) {
    this.audio?.seq.play(name);
  }

  sfx(fn) {
    const a = this.audio;
    if (a && a.ctx.state === 'running') fn(a, a.now);
  }

  // Geser kamera pelan (efek "Ken Burns")
  drift(dx, dy, zoom, ms) {
    this.cam.zoomTo(HD * zoom, ms, 'Sine.easeInOut');
    this.cam.pan(480 + dx, 270 + dy, ms, 'Sine.easeInOut');
  }

  // Ketik teks huruf demi huruf
  type(obj, str, speed = 32, from = 0) {
    return new Promise((res) => {
      const chars = [...str];
      let i = from;
      obj.setText(chars.slice(0, i).join(''));
      if (i >= chars.length) return res();
      this.time.addEvent({
        delay: speed,
        repeat: chars.length - i - 1,
        callback: () => {
          i++;
          obj.setText(chars.slice(0, i).join(''));
          if (i >= chars.length) res();
        },
      });
    });
  }

  // Narasi di pita bawah: muncul pelan (fade), lama tampil menyesuaikan panjang kalimat
  async say(str, hold = 2300) {
    const s = this.sub;
    this.tweens.killTweensOf(s);
    s.setText(str).setAlpha(0);
    s.y = 540 - BAR / 2 + 6;
    this.tweens.add({ targets: s, alpha: 1, y: 540 - BAR / 2, duration: 450, ease: 'Cubic.easeOut' });
    await this.wait(450 + [...str].length * 30 + hold);
    await new Promise((r) => this.tweens.add({ targets: s, alpha: 0, duration: 350, onComplete: r }));
    s.setText('');
  }

  finish() {
    if (this.finished) return;
    this.finished = true;
    this.music('judul');
    this.cam.fadeOut(400, 0, 0, 0);
    this.time.delayedCall(420, () => this.scene.start('Title', { fromIntro: true }));
  }

  async run() {
    const shots = [this.shotNusantara, this.shotNightSea, this.shotOath, this.shotWar, this.shotVillage, this.shotLight, this.shotSplit];
    // Untuk pengembangan: ?adegan=3 langsung loncat ke adegan ke-3
    const start = Math.max(1, parseInt(new URLSearchParams(location.search).get('adegan') || '1', 10)) - 1;
    this.cam.fadeOut(1, 0, 0, 0);
    for (const shot of shots.slice(start)) {
      if (this.finished) return;
      await shot.call(this);
    }
    this.finish();
  }

  // ---------------- ADEGAN ----------------

  // 1. Nusantara dari langit, fajar
  async shotNusantara() {
    this.music('sunyi');
    this.bg('intro-nusantara');
    this.keep(this.add.rectangle(480, 270, 960, 540, 0x0a0612, 0.38).setDepth(20));
    this.vignette();
    this.keep(glintsHD(this, 300, 250, 640, 420, { freq: 70, alpha: 0.7 }));
    this.cam.setZoom(HD * 1.0);
    this.drift(0, -10, 1.07, 9000);
    this.sfx((a, t) => a.gong(t + 0.05, 46, 1));
    await this.fadeIn(1800);
    const t1 = this.keepUI(text(this, 480, 235, 'Nusantara', { font: HD_TITLE, bold: true, size: 92, color: '#f3e2c0', spacing: 8 }).setAlpha(0).setDepth(20));
    const g = t1.context.createLinearGradient(0, 0, 0, t1.height);
    g.addColorStop(0.2, '#fff6dc');
    g.addColorStop(0.9, '#d9a24e');
    t1.setFill(g);
    this.tweens.add({ targets: t1, alpha: 1, duration: 2000 });
    await this.wait(2000);
    const t2 = this.keepUI(text(this, 480, 315, 'Ribuan pulau. Ribuan bahasa. Satu lautan.', { font: HD_BODY, size: 24, color: '#efe4cc' }).setAlpha(0).setDepth(20));
    this.tweens.add({ targets: t2, alpha: 1, duration: 1400 });
    await this.wait(3400);
    this.tweens.add({ targets: [t1, t2], alpha: 0, duration: 1000 });
    await this.fadeOut(1200);
    this.clear();
  }

  // 2. Laut malam di Tanah Wilwa
  async shotNightSea() {
    this.bg('intro-malam');
    this.vignette(0.8);
    // Kilau bulan di air dan bintang berkelip
    this.keep(glintsHD(this, 410, 330, 520, 470, { freq: 22, tint: 0xeef2ff }));
    this.keep(glintsHD(this, 60, 75, 900, 190, { freq: 160, w: 0.05, h: 0.05, tint: 0xffffff, alpha: 1 }));
    this.music('laut');
    this.cam.setZoom(HD * 1.08);
    this.cam.centerOn(500, 270);
    this.drift(-20, 0, 1.0, 20000);
    await this.fadeIn(1800);
    await this.say('Di zaman ketika laut menjadi jalan dan pulau menjadi rumah, berdirilah sebuah kerajaan besar di Tanah Wilwa...');
    await this.say('Wilwapura.', 1500);
    await this.say('Dan di sana, seorang anak rakyat jelata naik menjadi orang terkuat di kerajaan: sang Mahapatih.', 2500);
    await this.fadeOut(1000);
    this.clear();
  }

  // 3. Sumpah Bara di balairung istana
  async shotOath() {
    this.bg('intro-balairung');
    for (const [x, y, s] of [[368, 300, 1.6], [326, 366, 1.8], [622, 300, 1.6], [648, 362, 1.8]]) this.keep(glowHD(this, x, y, { scale: s, alpha: 0.45 }));
    const tip = this.keep(glowHD(this, 372, 128, { scale: 1.4, alpha: 0.6, tint: 0xff5a2a, speed: 500 }));
    this.keep(embersHD(this, { freq: 140, y0: 360, y1: 420, depth: 6 }));
    this.vignette(0.9);
    this.music('sumpah');
    this.cam.setZoom(HD * 1.0);
    this.drift(-20, -20, 1.12, 16000);
    await this.fadeIn(1300);
    await this.say('Di hadapan raja muda dan para bangsawan, sang Mahapatih mengangkat tombaknya...');
    this.tweens.add({ targets: tip, scale: 2.6, alpha: 0.95, duration: 900 });
    await this.say('...lalu mengucapkan sumpah yang kelak membakar seluruh Nusantara.', 1600);

    // Potong ke wajah sang Mahapatih
    this.clear();
    this.cam.flash(300, 255, 190, 120);
    this.sfx((a, t) => a.impact(t, 0.7));
    this.bg('intro-sumpah');
    this.keep(embersHD(this, { freq: 35, speed: 1.4, size: 0.11, depth: 6 }));
    this.keep(glowHD(this, 300, 130, { scale: 3, alpha: 0.35, tint: 0xff4a1a, speed: 420 }));
    this.vignette(0.7);
    this.cam.setZoom(HD * 1.0);
    this.drift(-30, 0, 1.08, 15000);
    await this.wait(900);

    const q = this.keepUI(text(this, 720, 230, '', { font: HD_TITLE, bold: true, size: 28, color: '#ffe2b0', wrap: 380, lineSpacing: 12 }).setDepth(20));
    const l1 = '"Tidak akan kucicipi manisnya istirahat...';
    const l2 = `${l1}\n\n...sebelum seluruh Nusantara berlutut di bawah satu panji!"`;
    await this.type(q, l1, 48);
    await this.wait(900);
    await this.type(q, l2, 44, [...l1].length);
    this.sfx((a, t) => {
      a.impact(t, 1);
      a.thunder(t + 0.05, 0.7);
    });
    this.cam.shake(600, 0.006);
    this.cam.flash(350, 255, 110, 50);
    const cr = this.keepUI(text(this, 720, 405, '— Sumpah Bara, Mahapatih Mahesa —', { font: HD_BODY, size: 18, color: '#d99a70' }).setAlpha(0).setDepth(20));
    this.tweens.add({ targets: cr, alpha: 1, duration: 1000 });
    await this.wait(3600);
    this.tweens.add({ targets: [q, cr], alpha: 0, duration: 800 });
    await this.fadeOut(900);
    this.clear();
  }

  // 4. Armada berlayar, desa-desa terbakar
  async shotWar() {
    this.bg('intro-armada');
    this.keep(embersHD(this, { freq: 160, speed: 0.6 }));
    this.keep(glintsHD(this, 380, 380, 620, 470, { freq: 40, tint: 0xffb070 }));
    this.vignette(0.8);
    this.music('perang');
    this.cam.setZoom(HD * 1.12);
    this.drift(0, 10, 1.0, 9000);
    await this.fadeIn(900);
    await this.say('Armada Wilwapura berlayar. Satu demi satu pulau ditaklukkan.', 2000);

    await this.fadeOut(450);
    this.clear();
    this.bg('intro-desa-terbakar');
    for (const [x, y, s] of [[288, 292, 2.4], [565, 232, 2.8], [640, 178, 2.2]]) this.keep(glowHD(this, x, y, { scale: s, alpha: 0.5, speed: 180, flicker: 0.5 }));
    this.keep(smokeHD(this, 565, 200, { freq: 80, alpha: 0.35, advance: 4000 }));
    this.keep(embersHD(this, { freq: 30, speed: 1.2 }));
    const heat = this.keep(this.add.rectangle(480, 270, 960, 540, 0xff5a1a, 0.06).setBlendMode('ADD').setDepth(25));
    this.tweens.add({ targets: heat, fillAlpha: 0.12, duration: 220, yoyo: true, repeat: -1 });
    this.vignette();
    this.sfx((a, t) => a.crackle(t, 10, 0.8));
    this.cam.setZoom(HD * 1.0);
    this.drift(20, 0, 1.08, 12000);
    await this.fadeIn(500);
    this.cam.shake(300, 0.003);
    await this.say('Yang menolak, dibakar.', 1300);
    await this.say('Yang tunduk, diperas sampai kering.', 1500);
    await this.say('Rakyat kecil yang menanggung bara dari sumpah itu.', 2200);
    this.music('sunyi');
    await this.fadeOut(1600);
    this.clear();
  }

  // 5. Desa nelayan Kalisari di pagi hari
  async shotVillage() {
    this.bg('latar-kalisari');
    this.keep(glintsHD(this, 20, 288, 430, 372));
    const H = 240;
    const shadow = this.keep(this.add.image(430, 512, 'soft-shadow').setDisplaySize(110, 22).setDepth(5));
    const boy = this.keep(this.add.image(430, 514, 'tokoh-banyu').setOrigin(0.5, 1).setDepth(6));
    boy.setScale(H / boy.height);
    // Banyu berjalan menyusuri pantai
    this.tweens.add({ targets: [boy, shadow], x: 640, duration: 9000, ease: 'Sine.easeOut' });
    this.tweens.add({ targets: boy, y: 509, duration: 260, yoyo: true, repeat: 15, ease: 'Sine.easeInOut' });
    this.music('desa');
    this.cam.setZoom(HD * 1.06);
    this.drift(20, 10, 1.0, 14000);
    await this.fadeIn(2000);
    await this.say('Namun jauh dari istana, di sebuah desa nelayan kecil bernama Kalisari...');
    await this.say('...hiduplah seorang bocah bernama Banyu.', 1800);
    await this.say('Ia belum tahu apa-apa tentang perang. Yang ia tahu hanya laut, ibunya, dan dongeng tentang Mahapatih yang gagah berani.', 2600);
    await this.fadeOut(1200);
    this.clear();
  }

  // 6. Cahaya biru dari dasar laut
  async shotLight() {
    this.bg('intro-cahaya');
    this.keep(glintsHD(this, 30, 290, 300, 400, { freq: 50 }));
    const gx = 485;
    const gy = 455;
    const glow = this.keep(this.add.image(gx, gy, 'soft-dot').setTint(0x5ad8ff).setBlendMode('ADD').setScale(3, 1.4).setAlpha(0).setDepth(10));
    const core = this.keep(this.add.image(gx, gy, 'soft-dot').setTint(0xe8ffff).setBlendMode('ADD').setScale(1.2, 0.6).setAlpha(0).setDepth(11));
    this.vignette(0.6);
    this.music('cahaya');
    this.cam.setZoom(HD * 1.0);
    this.drift(5, 40, 1.18, 14000);
    await this.fadeIn(1400);
    await this.say('Sampai suatu pagi, laut memberinya sesuatu.', 1200);

    this.sfx((a, t) => a.shimmer(t, 1));
    this.tweens.add({ targets: glow, alpha: 0.9, duration: 1600 });
    this.tweens.add({ targets: core, alpha: 1, duration: 1200 });
    this.tweens.add({ targets: glow, scaleX: 3.8, scaleY: 1.8, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.keep(
      this.add
        .particles(gx, gy, 'soft-dot', {
          x: { min: -40, max: 40 },
          y: { min: -6, max: 6 },
          lifespan: { min: 1200, max: 2200 },
          speedY: { min: -40, max: -15 },
          scale: { start: 0.08, end: 0 },
          tint: [0xa8f0ff, 0x5ad0ff, 0xffffff],
          blendMode: 'ADD',
          frequency: 45,
        })
        .setDepth(12),
    );
    await this.say('Sebuah cahaya biru, berdenyut dari dasar laut... seolah memanggil namanya.', 1800);

    this.sfx((a, t) => a.whoosh(t, 1.6, 1));
    this.tweens.killTweensOf(glow);
    this.tweens.add({ targets: glow, scale: 30, alpha: 1, duration: 1700, ease: 'Quad.easeIn' });
    await this.wait(1500);
    this.cam.flash(900, 255, 255, 255);
    this.sfx((a, t) => a.impact(t, 0.8));
    await this.wait(120);
    this.clear();
  }

  // 7. Bara vs Tirta
  async shotSplit() {
    // Dua sisi: merah membara dan biru air
    const g = this.keep(this.add.graphics().setDepth(0));
    g.fillGradientStyle(0x6a1208, 0x1a0404, 0x2a0806, 0x050101, 1).fillRect(0, 0, 480, 540);
    g.fillGradientStyle(0x04121e, 0x0a3a5a, 0x010508, 0x06243a, 1).fillRect(480, 0, 480, 540);
    this.keep(glowHD(this, 230, 300, { scale: 7, alpha: 0.35, tint: 0xff5a1a, speed: 600, flicker: 0.8 }));
    this.keep(glowHD(this, 730, 300, { scale: 7, alpha: 0.3, tint: 0x3ad0ff, speed: 900, flicker: 0.8 }));
    this.keep(embersHD(this, { x0: 0, x1: 470, freq: 40, speed: 1.3, size: 0.1, depth: 3 }));
    this.keep(embersHD(this, { x0: 490, x1: 960, freq: 55, speed: 0.8, size: 0.09, tint: [0xa8f0ff, 0x5ad0ff, 0xffffff], depth: 3 }));

    // Sang Mahapatih (kiri) dan Banyu (kanan), saling berhadapan
    const mh = this.keep(this.add.image(250, 560, 'mahesa-badan').setOrigin(0.5, 1).setDepth(4));
    mh.setScale(430 / mh.height).setTint(0xffd0b0);
    const by = this.keep(this.add.image(715, 560, 'banyu-marah-badan').setOrigin(0.5, 1).setDepth(4));
    by.setScale(430 / by.height).setTint(0xd8ecff).setFlipX(true);
    mh.x -= 60;
    by.x += 60;
    mh.alpha = 0;
    by.alpha = 0;
    // Garis cahaya di tengah
    const seam = this.keep(this.add.rectangle(480, 270, 3, 540, 0xffffff, 0.8).setBlendMode('ADD').setDepth(6));

    const bara = this.keepUI(text(this, 240, 110, 'BARA', { font: HD_TITLE, bold: true, size: 70, color: '#ffb060', spacing: 8 }).setAlpha(0).setDepth(20));
    const tirta = this.keepUI(text(this, 720, 110, 'TIRTA', { font: HD_TITLE, bold: true, size: 70, color: '#a8f4ff', spacing: 8 }).setAlpha(0).setDepth(20));
    this.music('perang');
    this.cam.fadeIn(10);
    this.cam.flash(700, 255, 255, 255);
    this.tweens.add({ targets: mh, x: '+=60', alpha: 1, duration: 1200, ease: 'Cubic.easeOut', delay: 200 });
    this.tweens.add({ targets: by, x: '-=60', alpha: 1, duration: 1200, ease: 'Cubic.easeOut', delay: 900 });
    this.tweens.add({ targets: bara, alpha: 1, duration: 900, delay: 400 });
    this.tweens.add({ targets: tirta, alpha: 1, duration: 900, delay: 1300 });
    this.tweens.add({ targets: seam, alpha: 0.35, duration: 500, yoyo: true, repeat: -1 });
    this.cam.setZoom(HD * 1.0);
    this.drift(0, 0, 1.05, 9000);
    await this.wait(600);
    await this.say('Yang satu ingin menyatukan Nusantara dengan api dan ketakutan.', 1500);
    await this.say('Yang satu lagi... dengan kepercayaan.', 2000);
    this.sfx((a, t) => a.impact(t, 1));
    this.cam.shake(400, 0.006);
    await this.fadeOut(1200);
    this.clear();
  }
}
