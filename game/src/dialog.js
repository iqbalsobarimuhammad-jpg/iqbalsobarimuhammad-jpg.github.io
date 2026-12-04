// Kotak dialog ala JRPG klasik: potret HD di kiri, nama, teks diketik.
// Ketuk sekali = tampilkan semua teks, ketuk lagi = lanjut.
import { FONT } from './ui.js';

const PANEL = { x: 24, y: 384, w: 912, h: 144 };
const FRAME = { x: 30, y: 318, s: 190 };

export class Dialog {
  constructor(scene, depth = 80) {
    this.scene = scene;
    this.depth = depth;
    this.root = scene.add.container(0, 0).setDepth(depth).setVisible(false);

    const g = scene.add.graphics();
    // Panel
    g.fillStyle(0x0e0a17, 0.93).fillRoundedRect(PANEL.x, PANEL.y, PANEL.w, PANEL.h, 6);
    g.lineStyle(3, 0xc9a15a, 1).strokeRoundedRect(PANEL.x, PANEL.y, PANEL.w, PANEL.h, 6);
    g.lineStyle(1, 0x5a4030, 1).strokeRoundedRect(PANEL.x + 6, PANEL.y + 6, PANEL.w - 12, PANEL.h - 12, 4);
    for (const [cx, cy] of [[PANEL.x, PANEL.y], [PANEL.x + PANEL.w, PANEL.y], [PANEL.x, PANEL.y + PANEL.h], [PANEL.x + PANEL.w, PANEL.y + PANEL.h]]) {
      g.fillStyle(0xe8c27a, 1).fillPoints([{ x: cx, y: cy - 7 }, { x: cx + 7, y: cy }, { x: cx, y: cy + 7 }, { x: cx - 7, y: cy }], true);
    }
    this.root.add(g);

    // Bingkai potret
    this.frame = scene.add.container(0, 0);
    const fg = scene.add.graphics();
    fg.fillGradientStyle(0x34466e, 0x34466e, 0x141a2e, 0x141a2e, 1).fillRect(FRAME.x, FRAME.y, FRAME.s, FRAME.s);
    this.frameBg = fg;
    this.face = scene.add.image(FRAME.x + FRAME.s / 2, FRAME.y + FRAME.s, '__DEFAULT').setOrigin(0.5, 1);
    const maskG = scene.make.graphics({ add: false });
    maskG.fillStyle(0xffffff).fillRect(FRAME.x, FRAME.y, FRAME.s, FRAME.s);
    this.face.setMask(maskG.createGeometryMask());
    this.maskG = maskG;
    const fb = scene.add.graphics();
    fb.lineStyle(3, 0xc9a15a, 1).strokeRect(FRAME.x, FRAME.y, FRAME.s, FRAME.s);
    fb.lineStyle(1, 0x0e0a17, 1).strokeRect(FRAME.x + 3, FRAME.y + 3, FRAME.s - 6, FRAME.s - 6);
    this.frame.add([fg, this.face, fb]);
    this.root.add(this.frame);

    this.name = scene.add.text(0, PANEL.y + 16, '', { fontFamily: FONT, fontSize: '22px', color: '#f2c879', fontStyle: 'bold' }).setResolution(2);
    this.body = scene.add.text(0, PANEL.y + 46, '', { fontFamily: FONT, fontSize: '24px', color: '#f3ead6', lineSpacing: 8 }).setResolution(2);
    this.root.add([this.name, this.body]);

    this.next = scene.add.triangle(PANEL.x + PANEL.w - 26, PANEL.y + PANEL.h - 22, 0, 0, 14, 0, 7, 9, 0xe8c27a).setVisible(false);
    this.root.add(this.next);
    scene.tweens.add({ targets: this.next, y: '+=4', duration: 380, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    this.waiting = null;
    this.typing = null;
    this.lastFace = null;
    const advance = () => this.advance();
    scene.input.on('pointerdown', advance);
    scene.input.keyboard?.on('keydown', (e) => {
      if (['Enter', ' ', 'z', 'Z'].includes(e.key)) advance();
    });
  }

  // Letak kotak dialog: 'bawah' (bawaan) atau 'atas' (kalau tokoh ada di bawah layar)
  place(pos) {
    const top = pos === 'atas';
    const dy = top ? 12 - PANEL.y : 0;
    const fdy = top ? PANEL.y - FRAME.y : 0;
    this.root.y = dy;
    this.frame.y = fdy;
    this.maskG.y = dy + fdy;
    return this;
  }

  advance() {
    if (this.typing) {
      this.typing.finish();
      return;
    }
    if (this.waiting) {
      const w = this.waiting;
      this.waiting = null;
      this.next.setVisible(false);
      this.scene.audio?.ctx?.state === 'running' && this.scene.audio.peking(this.scene.audio.now, 620, 0.12);
      w();
    }
  }

  setFace(key) {
    const s = this.scene;
    if (!key) {
      this.frame.setVisible(false);
      this.lastFace = null;
      return false;
    }
    this.frame.setVisible(true);
    const speaker = key.split('-')[0];
    const prevSpeaker = this.lastFace ? this.lastFace.split('-')[0] : null;
    this.face.setTexture(key);
    const sc = FRAME.s / this.face.width;
    this.face.setScale(sc * 1.02);
    if (speaker !== prevSpeaker) {
      // Tokoh baru: potret masuk dari kiri
      this.face.x = FRAME.x + FRAME.s / 2 - 24;
      this.face.alpha = 0;
      s.tweens.add({ targets: this.face, x: FRAME.x + FRAME.s / 2, alpha: 1, duration: 220, ease: 'Cubic.easeOut' });
    } else if (key !== this.lastFace) {
      // Ganti ekspresi: sedikit hentakan
      this.face.x = FRAME.x + FRAME.s / 2;
      this.face.alpha = 1;
      s.tweens.add({ targets: this.face, x: { from: FRAME.x + FRAME.s / 2 - 5, to: FRAME.x + FRAME.s / 2 }, duration: 160, ease: 'Back.easeOut' });
    }
    this.lastFace = key;
    return true;
  }

  // Satu baris dialog: { who, face, text }
  line({ who = null, face = null, text = '' }) {
    const s = this.scene;
    this.root.setVisible(true);
    const hasFace = this.setFace(face);
    const x = hasFace ? FRAME.x + FRAME.s + 26 : PANEL.x + 28;
    const wrap = PANEL.x + PANEL.w - 34 - x;
    this.name.setPosition(x, PANEL.y + 16).setText(who ? who.toUpperCase() : '');
    this.body.setPosition(x, who ? PANEL.y + 46 : PANEL.y + 30);
    this.body.setStyle({ color: who ? '#f3ead6' : '#cdbfa4', wordWrap: { width: wrap, useAdvancedWrap: true } });
    const full = this.body.getWrappedText(text).join('\n');
    const chars = [...full];
    let i = 0;
    this.body.setText('');
    return new Promise((resolve) => {
      const done = () => {
        ev.remove();
        this.body.setText(full);
        this.typing = null;
        this.next.setVisible(true);
        this.waiting = resolve;
      };
      const ev = s.time.addEvent({
        delay: 26,
        loop: true,
        callback: () => {
          i++;
          this.body.setText(chars.slice(0, i).join(''));
          if (i >= chars.length) done();
        },
      });
      this.typing = { finish: done };
    });
  }

  async play(lines) {
    for (const l of lines) {
      if (typeof l === 'function') await l();
      else await this.line(l);
    }
  }

  hide() {
    this.root.setVisible(false);
    this.lastFace = null;
  }
}
