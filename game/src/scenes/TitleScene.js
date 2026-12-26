// LAYAR JUDUL: "SUMPAH BARA"
import { text, tapArea, hdCamera, HD_BODY, HD_TITLE } from '../ui.js';
import { softTextures, painting, embersHD, glintsHD } from '../fxhd.js';
import { loadSave, applySave, saveLabel, clearSave } from '../save.js';

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  preload() {
    if (!this.textures.exists('intro-malam')) this.load.image('intro-malam', 'assets/latar/intro-malam.webp');
  }

  create() {
    hdCamera(this.cameras.main);
    softTextures(this);
    this.audio = this.registry.get('audio');
    this.modal = null;

    // Latar: lukisan laut malam Tanah Wilwa
    painting(this, 'intro-malam');
    glintsHD(this, 410, 330, 520, 470, { freq: 22, tint: 0xeef2ff });
    glintsHD(this, 60, 30, 900, 190, { freq: 160, w: 0.05, h: 0.05, tint: 0xffffff, alpha: 1 });
    embersHD(this, { freq: 240, speed: 0.6, size: 0.07, depth: 4 });
    // Gelap di tengah biar judul dan menu terbaca
    this.add.rectangle(480, 270, 960, 540, 0x05030c, 0.45).setDepth(3);
    this.add.image(480, 270, 'vignette').setDisplaySize(960, 540).setDepth(3);

    // Judul dengan gradasi api
    const title = text(this, 480, 170, 'Sumpah Bara', { font: HD_TITLE, bold: true, size: 104, color: '#ffb050', spacing: 6, stroke: '#2a0606', strokeThickness: 6 }).setDepth(10);
    const grd = title.context.createLinearGradient(0, 0, 0, title.height);
    grd.addColorStop(0.15, '#fff1b0');
    grd.addColorStop(0.5, '#ff9a3a');
    grd.addColorStop(0.9, '#c2261a');
    title.setFill(grd);
    const sub = text(this, 480, 252, 'KISAH DARI TANAH WILWAPURA', { font: HD_BODY, bold: true, size: 18, color: '#e9d8b8', spacing: 6 }).setDepth(10);

    title.setAlpha(0).setScale(1.08);
    sub.setAlpha(0);
    this.tweens.add({ targets: title, alpha: 1, scale: 1, duration: 1600, ease: 'Cubic.easeOut' });
    this.tweens.add({ targets: sub, alpha: 1, duration: 1200, delay: 900 });

    // Menu
    const save = loadSave();
    const baru = () => {
      clearSave();
      this.registry.set('flags', null);
      this.registry.set('party', null);
      this.registry.set('encLeft', null);
      this.go('Kalisari');
    };
    const items = [
      ...(save
        ? [
            [
              'LANJUTKAN',
              () => {
                this.cameras.main.fadeOut(500, 0, 0, 0);
                this.cameras.main.once('camerafadeoutcomplete', () => applySave(this, save));
              },
            ],
          ]
        : []),
      ['MULAI PETUALANGAN', () => (save ? this.confirm('Mulai dari awal?', 'Simpanan lama akan terhapus:\n' + saveLabel(save), baru) : baru())],
      ['PUTAR ULANG INTRO', () => this.replay()],
      [
        'TENTANG GAME',
        () =>
          this.showModal(
            'SUMPAH BARA  ·  versi 0.6 (Bab 1-5)',
            'Kisah fiksi yang terinspirasi sejarah Majapahit.\nSemua nama dan tokoh adalah rekaan.\n\nIlustrasi: dibuat dengan bantuan AI (Gemini, FLUX)\nMusik: gamelan sintesis buatan sendiri\nMesin: Phaser  ·  Huruf: Cinzel & Nunito',
          ),
      ],
    ];
    this.sel = 0;
    const y0 = items.length > 3 ? 330 : 350;
    this.menu = items.map(([label, fn], i) => {
      const t = text(this, 480, y0 + i * 46, label, { font: HD_BODY, bold: true, size: 22, color: '#d8ccb4', spacing: 3 }).setDepth(10).setAlpha(0);
      tapArea(t, 60, 10)
        .on('pointerover', () => this.select(i))
        .on('pointerup', () => {
          if (this.modal) return;
          this.select(i);
          this.click();
          fn();
        });
      this.tweens.add({ targets: t, alpha: 1, duration: 600, delay: 1600 + i * 150 });
      t.fn = fn;
      return t;
    });
    this.cursor = text(this, 0, 0, '›', { font: HD_BODY, bold: true, size: 30, color: '#ffb050' }).setDepth(10).setAlpha(0);
    this.tweens.add({ targets: this.cursor, alpha: 1, duration: 600, delay: 1600 });
    this.tweens.add({ targets: this.cursor, x: '+=6', duration: 450, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.select(0);

    text(this, 16, 522, 'v0.8.2  Bab 1-5', { font: HD_BODY, size: 14, color: '#9d9484', ox: 0 }).setDepth(10);
    if (save) text(this, 480, 330 + items.length * 46 + 4, saveLabel(save), { font: HD_BODY, size: 14, color: '#9d9484' }).setDepth(10);

    this.input.keyboard?.on('keydown', (e) => {
      if (this.modal) {
        if (['Enter', ' ', 'Escape'].includes(e.key)) this.closeModal();
        return;
      }
      if (e.key === 'ArrowDown') this.select((this.sel + 1) % this.menu.length);
      if (e.key === 'ArrowUp') this.select((this.sel + this.menu.length - 1) % this.menu.length);
      if (e.key === 'Enter' || e.key === ' ') {
        this.click();
        this.menu[this.sel].fn();
      }
    });

    this.cameras.main.fadeIn(900, 0, 0, 0);
    this.audio?.seq.play('judul');
    if (this.audio && this.audio.ctx.state === 'running') this.audio.gong(this.audio.now + 0.05, 46, 1);
  }

  select(i) {
    if (i !== this.sel && this.audio && this.audio.ctx.state === 'running') this.audio.peking(this.audio.now, 540, 0.2);
    this.sel = i;
    this.menu.forEach((t, j) => t.setColor(j === i ? '#fff1c8' : '#a89c86'));
    const t = this.menu[i];
    this.tweens.killTweensOf(this.cursor, ['y']);
    this.cursor.setPosition(t.x - t.width / 2 - 28, t.y);
  }

  click() {
    if (this.audio && this.audio.ctx.state === 'running') this.audio.bonang(this.audio.now, 410, 0.6);
  }

  replay() {
    this.go('Intro');
  }

  go(key) {
    this.cameras.main.fadeOut(500, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(key));
  }

  showModal(head, body) {
    if (this.modal) return;
    const c = this.add.container(0, 0).setDepth(50);
    const shade = this.add.rectangle(480, 270, 960, 540, 0x000000, 0.6).setInteractive();
    const box = this.add.rectangle(480, 270, 640, 280, 0x140c18, 0.96).setStrokeStyle(4, 0xc8883a);
    const inner = this.add.rectangle(480, 270, 620, 260).setStrokeStyle(2, 0x5a3a2a);
    const h = text(this, 480, 170, head, { font: HD_TITLE, bold: true, size: 22, color: '#ffcf80' });
    const b = text(this, 480, 268, body, { font: HD_BODY, size: 18, color: '#e8dcc4', lineSpacing: 6 });
    const ok = text(this, 480, 372, 'OK', { font: HD_BODY, bold: true, size: 20, color: '#fff1c8', spacing: 3 });
    c.add([shade, box, inner, h, b, ok]);
    c.setAlpha(0);
    this.tweens.add({ targets: c, alpha: 1, duration: 200 });
    shade.on('pointerup', () => this.closeModal());
    this.modal = c;
  }

  // Kotak konfirmasi Ya / Batal
  confirm(head, body, onYes) {
    if (this.modal) return;
    const c = this.add.container(0, 0).setDepth(50);
    const shade = this.add.rectangle(480, 270, 960, 540, 0x000000, 0.6).setInteractive();
    const box = this.add.rectangle(480, 270, 640, 260, 0x140c18, 0.96).setStrokeStyle(4, 0xc8883a);
    const h = text(this, 480, 182, head, { font: HD_TITLE, bold: true, size: 24, color: '#ffcf80' });
    const b = text(this, 480, 258, body, { font: HD_BODY, size: 17, color: '#e8dcc4', lineSpacing: 6 });
    const yes = text(this, 390, 345, 'YA, MULAI BARU', { font: HD_BODY, bold: true, size: 19, color: '#ffb39a', spacing: 2 });
    const no = text(this, 600, 345, 'BATAL', { font: HD_BODY, bold: true, size: 19, color: '#fff1c8', spacing: 2 });
    tapArea(yes, 20, 14).on('pointerup', () => {
      this.closeModal();
      this.click();
      onYes();
    });
    tapArea(no, 30, 14).on('pointerup', () => this.closeModal());
    c.add([shade, box, h, b, yes, no]);
    c.setAlpha(0);
    this.tweens.add({ targets: c, alpha: 1, duration: 200 });
    this.modal = c;
  }

  closeModal() {
    if (!this.modal) return;
    const c = this.modal;
    this.tweens.add({ targets: c, alpha: 0, duration: 150, onComplete: () => c.destroy() });
    this.time.delayedCall(160, () => (this.modal = null));
  }
}
