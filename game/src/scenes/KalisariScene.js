// BAB 1: ABU KALISARI, adegan pembuka. Gaya ilustrasi HD (latar lukisan + tokoh badan penuh).
import { text, hdCamera, HD_BODY, HD_TITLE } from '../ui.js';
import { Dialog } from '../dialog.js';

const LINEAR = () => Phaser.Textures.FilterMode.LINEAR;

// Tekstur kecil halus dari kanvas 2D (titik cahaya, asap, bayangan, burung)
function softTextures(scene) {
  const make = (key, w, h, draw) => {
    if (scene.textures.exists(key)) return;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d'), w, h);
    scene.textures.addCanvas(key, c).setFilter(LINEAR());
  };
  make('soft-dot', 64, 64, (g, w) => {
    const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    r.addColorStop(0, 'rgba(255,255,255,1)');
    r.addColorStop(0.35, 'rgba(255,255,255,0.5)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, w, w);
  });
  make('soft-shadow', 128, 32, (g, w, h) => {
    g.translate(w / 2, h / 2);
    g.scale(1, h / w);
    const r = g.createRadialGradient(0, 0, 0, 0, 0, w / 2);
    r.addColorStop(0, 'rgba(40,24,10,0.55)');
    r.addColorStop(1, 'rgba(40,24,10,0)');
    g.fillStyle = r;
    g.fillRect(-w / 2, -w / 2, w, w);
  });
  make('gull', 48, 20, (g) => {
    g.strokeStyle = 'rgba(70,60,70,0.85)';
    g.lineWidth = 3;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(3, 6);
    g.quadraticCurveTo(14, 2, 24, 13);
    g.quadraticCurveTo(34, 2, 45, 6);
    g.stroke();
  });
}

export class KalisariScene extends Phaser.Scene {
  constructor() {
    super('Kalisari');
  }

  preload() {
    if (!this.textures.exists('latar-kalisari')) this.load.image('latar-kalisari', 'assets/latar/kalisari-pagi.webp');
    if (!this.textures.exists('tokoh-banyu')) this.load.image('tokoh-banyu', 'assets/tokoh/banyu.webp');
  }

  create() {
    this.audio = this.registry.get('audio');
    this.cam = hdCamera(this.cameras.main);
    for (const k of ['latar-kalisari', 'tokoh-banyu']) this.textures.get(k).setFilter(LINEAR());
    softTextures(this);

    // Latar desa Kalisari (lukisan)
    this.add.image(480, 270, 'latar-kalisari').setDisplaySize(960, 540);

    // Cahaya pagi dari kiri
    const sun = this.add.image(90, 110, 'soft-dot').setTint(0xffe2a8).setBlendMode('ADD').setAlpha(0.35).setScale(9);
    this.tweens.add({ targets: sun, alpha: 0.22, duration: 3200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    // Kilau di permukaan laut
    this.add.particles(0, 0, 'soft-dot', {
      x: { min: 20, max: 430 },
      y: { min: 288, max: 372 },
      lifespan: { min: 700, max: 1500 },
      // Kilau membesar lalu mengecil lagi
      scaleX: { onEmit: () => 0, onUpdate: (p, k, t) => Math.sin(t * Math.PI) * 0.16 },
      scaleY: { onEmit: () => 0, onUpdate: (p, k, t) => Math.sin(t * Math.PI) * 0.045 },
      alpha: 0.85,
      tint: 0xfff4d6,
      blendMode: 'ADD',
      frequency: 30,
    }).setDepth(2);

    // Burung camar
    this.gulls = [
      [120, 70, 9, 0.5],
      [170, 88, 9.6, 0.42],
      [600, 55, -7, 0.36],
    ].map(([x, y, vx, s]) => {
      const b = this.add.image(x, y, 'gull').setScale(s).setDepth(3);
      b.vx = vx;
      b.y0 = y;
      this.tweens.add({ targets: b, scaleY: s * 0.35, duration: 260 + Math.random() * 120, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      return b;
    });
    this.events.on('update', (time, dt) => {
      for (const b of this.gulls) {
        b.x += (b.vx * dt) / 1000;
        b.y = b.y0 + Math.sin(time / 900 + b.vx) * 3;
        if (b.x > 1000) b.x = -40;
        if (b.x < -40) b.x = 1000;
      }
    });

    // Banyu berdiri di pasir
    const H = 240;
    this.banyuShadow = this.add.image(640, 512, 'soft-shadow').setDisplaySize(110, 22).setDepth(5);
    this.banyu = this.add.image(640, 514, 'tokoh-banyu').setOrigin(0.5, 1).setDepth(6);
    this.banyu.setScale(H / this.banyu.height).setTint(0xfff4e4);
    const s0 = this.banyu.scaleY;
    this.breath = this.tweens.add({ targets: this.banyu, scaleY: s0 * 1.008, duration: 1700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    // Warna suasana saat bahaya datang
    this.tint = this.add.rectangle(480, 270, 960, 540, 0xff6a3a, 0).setDepth(20).setBlendMode('MULTIPLY');
    this.dialog = new Dialog(this, 80).place('atas');

    this.run();
  }

  wait(ms) {
    return new Promise((r) => this.time.delayedCall(ms, r));
  }

  async chapterCard() {
    const shade = this.add.rectangle(480, 270, 960, 540, 0x000000, 1).setDepth(100);
    const t1 = text(this, 480, 222, 'BAB 1', { font: HD_BODY, bold: true, size: 24, color: '#d8c49a', spacing: 8 }).setDepth(101).setAlpha(0);
    const t2 = text(this, 480, 282, 'Abu Kalisari', { font: HD_TITLE, bold: true, size: 76, color: '#f3e2c0', spacing: 4 }).setDepth(101).setAlpha(0);
    const grd = t2.context.createLinearGradient(0, 0, 0, t2.height);
    grd.addColorStop(0.2, '#fff3cc');
    grd.addColorStop(0.9, '#d9a24e');
    t2.setFill(grd);
    const line = this.add.rectangle(480, 336, 360, 2, 0xd9b26a, 0.8).setDepth(101).setScale(0, 1);
    if (this.audio?.ctx.state === 'running') this.audio.gong(this.audio.now + 0.05, 46, 0.9);
    this.audio?.seq.play('sunyi');
    this.tweens.add({ targets: [t1, t2], alpha: 1, duration: 1200 });
    this.tweens.add({ targets: line, scaleX: 1, duration: 1400, ease: 'Cubic.easeOut', delay: 300 });
    await this.wait(3000);
    this.tweens.add({ targets: [t1, t2, line], alpha: 0, duration: 800 });
    await this.wait(700);
    this.audio?.seq.play('desa');
    this.tweens.add({ targets: shade, alpha: 0, duration: 1400 });
    await this.wait(1500);
    for (const o of [shade, t1, t2, line]) o.destroy();
  }

  async alarm() {
    const a = this.audio;
    if (a?.ctx.state === 'running') a.kentongan(a.now + 0.05, 5, 1);
    a?.seq.play('sunyi');
    this.cam.shake(500, 0.003);
    this.tweens.add({ targets: this.tint, fillAlpha: 0.32, duration: 2500 });
    // Asap hitam naik dari balik rumah-rumah panggung, dengan cahaya api di bawahnya
    for (const [x, y] of [[730, 236], [850, 226]]) {
      const glow = this.add.image(x, y + 10, 'soft-dot').setTint(0xff7a2a).setBlendMode('ADD').setScale(2.2).setAlpha(0).setDepth(1);
      this.tweens.add({ targets: glow, alpha: { from: 0.35, to: 0.6 }, duration: 380, yoyo: true, repeat: -1, delay: 600 });
      this.add
        .particles(x, y, 'soft-dot', {
          lifespan: 6000,
          speedY: { min: -30, max: -18 },
          speedX: { min: -16, max: -6 },
          scale: { start: 0.5, end: 3.2 },
          alpha: { start: 0.42, end: 0 },
          tint: [0x2c2428, 0x4a4044, 0x6a5e5e],
          x: { min: -14, max: 14 },
          frequency: 55,
        })
        .setDepth(1);
    }
    await this.wait(900);
    // Banyu kaget
    this.tweens.add({ targets: this.banyu, y: this.banyu.y - 6, duration: 110, yoyo: true, ease: 'Quad.easeOut' });
  }

  async run() {
    const d = this.dialog;
    const B = 'Banyu';
    await this.chapterCard();
    await d.play([
      { text: 'Desa Kalisari, pesisir utara Tanah Wilwa. Pagi hari.' },
      { who: B, face: 'banyu-senang', text: 'Mbok! Mbok Sari! Lihat, hari ini aku dapat kakap sebesar lenganku!' },
      { who: 'Mbok Sari', face: 'mboksari', text: 'Hush, jangan teriak-teriak, Le. Nanti ikannya malu, terus kabur lagi ke laut.' },
      { who: B, face: 'banyu-senang', text: 'Ikannya kan sudah mati, Mbok... Eh, nanti sore aku ke dermaga lagi, ya! Katanya armada Wilwapura mau lewat!' },
      { who: 'Sekar', text: 'Mau lihat kapal, atau mau lihat Mahapatih Mahesa lagi?' },
      { who: B, face: 'banyu-senang', text: 'Dua-duanya! Suatu hari aku juga mau jadi prajurit sehebat beliau, Sekar. Lihat saja nanti!' },
      { who: 'Sekar', text: 'Prajurit? Dicapit kepiting saja kamu nangis tiga hari.' },
      { who: B, face: 'banyu-senang', text: 'I-itu kan waktu aku masih kecil!' },
      () => this.alarm(),
      { text: 'Tiba-tiba, kentongan desa dipukul bertalu-talu.' },
      { who: 'Warga', text: 'Pasukan Bayang! Pasukan Bayang datang menagih upeti!' },
      { who: 'Mbok Sari', face: 'mboksari', text: 'Upeti lagi? Padahal hasil panen bulan lalu sudah habis mereka ambil...' },
      () => this.audio?.seq.play('sumpah'),
      { who: B, face: 'banyu-marah', text: 'Mereka nggak bisa seenaknya begitu! Ini desa kita!' },
      { who: B, face: 'banyu-marah', text: 'Mbok, Sekar, tunggu di sini. Aku mau lihat ke gerbang desa!' },
      { who: 'Sekar', text: 'Banyu! Tunggu! Jangan nekat!' },
    ]);
    d.hide();
    // Banyu berlari ke arah asap
    this.breath.stop();
    this.tweens.add({ targets: [this.banyu, this.banyuShadow], x: 1080, duration: 1500, ease: 'Quad.easeIn' });
    this.tweens.add({ targets: this.banyu, y: this.banyu.y - 7, duration: 140, yoyo: true, repeat: 5 });
    await this.wait(1400);
    this.cam.fadeOut(1200, 0, 0, 0);
    await this.wait(1300);
    const t = text(this, 480, 270, 'Bersambung...', { font: HD_TITLE, bold: true, size: 34, color: '#e9d8b8', spacing: 3 }).setDepth(101);
    this.cam.resetFX();
    this.add.rectangle(480, 270, 960, 540, 0x000000).setDepth(100);
    t.setAlpha(0);
    this.tweens.add({ targets: t, alpha: 1, duration: 900 });
    this.audio?.seq.play('sunyi');
    await this.wait(2800);
    this.cam.fadeOut(800, 0, 0, 0);
    await this.wait(850);
    this.scene.start('Title');
  }
}
