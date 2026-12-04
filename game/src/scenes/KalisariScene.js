// BAB 1: ABU KALISARI, adegan pembuka (uji coba kotak dialog + potret HD)
import { S } from '../art/pixel.js';
import { Waves, Birds, smoke } from '../fx.js';
import { text, hdCamera } from '../ui.js';
import { Dialog } from '../dialog.js';

export class KalisariScene extends Phaser.Scene {
  constructor() {
    super('Kalisari');
  }

  create() {
    this.audio = this.registry.get('audio');
    const art = this.registry.get('art');
    this.cam = hdCamera(this.cameras.main);
    this.anim = [];
    this.events.on('update', (time) => {
      for (const a of this.anim) a.update(time / 1000);
    });

    // Latar desa Kalisari
    const m = art.village;
    this.add.image(0, 0, m.key).setOrigin(0).setScale(S);
    this.anim.push(
      new Waves(this, {
        y0: m.horizon + 1,
        y1: 150,
        seed: 21,
        count: 120,
        colors: ['#ffe0c0', '#f7c6b0', '#c3a6c6'],
        refl: { x: m.sun.x, w: 36, color: '#fff2d0', count: 70 },
        depth: 2,
      }),
    );
    this.anim.push(new Birds(this, [{ x: 40, y: 38, vx: 4 }, { x: 52, y: 44, vx: 4.4 }, { x: 230, y: 26, vx: -3 }]));

    // Banyu berdiri di pantai
    this.banyu = this.add.image(240 * S, 158 * S, 'banyu_chibi').setOrigin(0.5, 1).setScale(S).setDepth(6);
    this.tweens.add({ targets: this.banyu, y: this.banyu.y - S, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    this.tint = this.add.rectangle(480, 270, 960, 540, 0xff3a10, 0).setDepth(20).setBlendMode('MULTIPLY');
    this.dialog = new Dialog(this, 80).place('atas');

    this.run();
  }

  wait(ms) {
    return new Promise((r) => this.time.delayedCall(ms, r));
  }

  async chapterCard() {
    const shade = this.add.rectangle(480, 270, 960, 540, 0x000000, 1).setDepth(100);
    const t1 = text(this, 480, 230, 'BAB 1', { size: 26, color: '#c9b48c', spacing: 6 }).setDepth(101).setAlpha(0);
    const t2 = text(this, 480, 290, 'ABU KALISARI', { display: true, size: 92, color: '#f3e2c0', spacing: 6 }).setDepth(101).setAlpha(0);
    if (this.audio?.ctx.state === 'running') this.audio.gong(this.audio.now + 0.05, 46, 0.9);
    this.audio?.seq.play('sunyi');
    this.tweens.add({ targets: [t1, t2], alpha: 1, duration: 1200 });
    await this.wait(3000);
    this.tweens.add({ targets: [t1, t2], alpha: 0, duration: 800 });
    await this.wait(700);
    this.audio?.seq.play('desa');
    this.tweens.add({ targets: shade, alpha: 0, duration: 1400 });
    await this.wait(1500);
    for (const o of [shade, t1, t2]) o.destroy();
  }

  async alarm() {
    const a = this.audio;
    if (a?.ctx.state === 'running') a.kentongan(a.now + 0.05, 5, 1);
    a?.seq.play('sunyi');
    this.cam.shake(500, 0.004);
    this.tweens.add({ targets: this.tint, fillAlpha: 0.35, duration: 2500 });
    // Asap hitam mulai naik di kejauhan
    smoke(this, 20, 104, { w: 4, alpha: 0.7, scale: 1.2, freq: 160, tint: 0x241418, depth: 1 });
    await this.wait(900);
    this.tweens.add({ targets: this.banyu, x: this.banyu.x - 6, duration: 90, yoyo: true, repeat: 3 });
  }

  async run() {
    const d = this.dialog;
    const B = 'Banyu';
    await this.chapterCard();
    await d.play([
      { text: 'Desa Kalisari, pesisir utara Tanah Wilwa. Pagi hari.' },
      { who: B, face: 'banyu-senang', text: 'Mbok! Mbok Sari! Lihat, hari ini aku dapat kakap sebesar lenganku!' },
      { who: 'Mbok Sari', text: 'Hush, jangan teriak-teriak, Le. Nanti ikannya malu, terus kabur lagi ke laut.' },
      { who: B, face: 'banyu-senang', text: 'Ikannya kan sudah mati, Mbok... Eh, nanti sore aku ke dermaga lagi, ya! Katanya armada Wilwapura mau lewat!' },
      { who: 'Sekar', text: 'Mau lihat kapal, atau mau lihat Mahapatih Mahesa lagi?' },
      { who: B, face: 'banyu-senang', text: 'Dua-duanya! Suatu hari aku juga mau jadi prajurit sehebat beliau, Sekar. Lihat saja nanti!' },
      { who: 'Sekar', text: 'Prajurit? Dicapit kepiting saja kamu nangis tiga hari.' },
      { who: B, face: 'banyu-senang', text: 'I-itu kan waktu aku masih kecil!' },
      () => this.alarm(),
      { text: 'Tiba-tiba, kentongan desa dipukul bertalu-talu.' },
      { who: 'Warga', text: 'Pasukan Bayang! Pasukan Bayang datang menagih upeti!' },
      { who: 'Mbok Sari', text: 'Upeti lagi? Padahal hasil panen bulan lalu sudah habis mereka ambil...' },
      () => this.audio?.seq.play('sumpah'),
      { who: B, face: 'banyu-marah', text: 'Mereka nggak bisa seenaknya begitu! Ini desa kita!' },
      { who: B, face: 'banyu-marah', text: 'Mbok, Sekar, tunggu di sini. Aku mau lihat ke gerbang desa!' },
      { who: 'Sekar', text: 'Banyu! Tunggu! Jangan nekat!' },
    ]);
    d.hide();
    // Banyu berlari keluar layar
    this.tweens.killTweensOf(this.banyu);
    this.tweens.add({ targets: this.banyu, x: -60, duration: 1600, ease: 'Quad.easeIn' });
    await this.wait(1400);
    this.cam.fadeOut(1200, 0, 0, 0);
    await this.wait(1300);
    const t = text(this, 480, 270, 'Bersambung...', { size: 32, color: '#e9d8b8', spacing: 3 }).setDepth(101);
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
