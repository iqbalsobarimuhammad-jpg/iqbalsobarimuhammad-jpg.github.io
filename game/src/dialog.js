// Kotak dialog ala JRPG: potret HD di kiri, nama, teks diketik.
// Panel digambar di kanvas biasa (halus, bukan piksel) supaya serasi dengan ilustrasi HD.
// Ketuk sekali = tampilkan semua teks, ketuk lagi = lanjut.
import { HD_BODY, HD_TITLE } from './ui.js';

const PANEL = { x: 24, y: 400, w: 912, h: 124 };
const FRAME = { x: 30, y: 344, s: 176 };
const R = 2; // resolusi tekstur (dunia 960x540 tampil di kanvas 1920x1080)

// Buat tekstur dari kanvas 2D (sekali saja per game), filter halus
function canvasTex(scene, key, w, h, draw) {
  if (!scene.textures.exists(key)) {
    const c = document.createElement('canvas');
    c.width = w * R;
    c.height = h * R;
    const g = c.getContext('2d');
    g.scale(R, R);
    draw(g, w, h);
    scene.textures.addCanvas(key, c).setFilter(Phaser.Textures.FilterMode.LINEAR);
  }
  return key;
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function goldStroke(g, w, h) {
  const s = g.createLinearGradient(0, 0, w, h);
  s.addColorStop(0, '#f3dca0');
  s.addColorStop(0.5, '#c89a52');
  s.addColorStop(1, '#f0d08a');
  return s;
}

function diamond(g, x, y, r) {
  g.beginPath();
  g.moveTo(x, y - r);
  g.lineTo(x + r, y);
  g.lineTo(x, y + r);
  g.lineTo(x - r, y);
  g.closePath();
  g.fillStyle = '#f0d08a';
  g.fill();
  g.lineWidth = 1;
  g.strokeStyle = '#6b4a20';
  g.stroke();
}

function makeTextures(scene) {
  const pw = PANEL.w + 16;
  const ph = PANEL.h + 16;
  canvasTex(scene, 'dlg-panel', pw, ph, (g) => {
    const x = 8, y = 8, w = PANEL.w, h = PANEL.h;
    // Bayangan lembut
    g.save();
    g.shadowColor = 'rgba(0,0,0,0.55)';
    g.shadowBlur = 8;
    g.shadowOffsetY = 2;
    roundRect(g, x, y, w, h, 12);
    const f = g.createLinearGradient(0, y, 0, y + h);
    f.addColorStop(0, 'rgba(26,36,66,0.94)');
    f.addColorStop(1, 'rgba(10,14,30,0.96)');
    g.fillStyle = f;
    g.fill();
    g.restore();
    // Garis emas ganda
    roundRect(g, x + 1, y + 1, w - 2, h - 2, 11);
    g.lineWidth = 2;
    g.strokeStyle = goldStroke(g, pw, ph);
    g.stroke();
    roundRect(g, x + 6, y + 6, w - 12, h - 12, 7);
    g.lineWidth = 1;
    g.strokeStyle = 'rgba(240,208,138,0.28)';
    g.stroke();
    // Ornamen kecil di tengah atas dan bawah
    diamond(g, x + w / 2, y + 1, 5);
    diamond(g, x + w / 2, y + h - 1, 5);
  });
  canvasTex(scene, 'dlg-frame-bg', FRAME.s, FRAME.s, (g, w, h) => {
    const f = g.createRadialGradient(w * 0.5, h * 0.35, 10, w * 0.5, h * 0.5, w * 0.75);
    f.addColorStop(0, '#4a6496');
    f.addColorStop(1, '#141c34');
    g.fillStyle = f;
    g.fillRect(0, 0, w, h);
  });
  canvasTex(scene, 'dlg-frame', FRAME.s + 12, FRAME.s + 12, (g) => {
    const s = FRAME.s;
    g.save();
    g.shadowColor = 'rgba(0,0,0,0.5)';
    g.shadowBlur = 6;
    g.lineWidth = 3;
    g.strokeStyle = goldStroke(g, s, s);
    g.strokeRect(6, 6, s, s);
    g.restore();
    g.lineWidth = 1;
    g.strokeStyle = 'rgba(10,14,30,0.9)';
    g.strokeRect(9.5, 9.5, s - 7, s - 7);
    for (const [cx, cy] of [[6, 6], [6 + s, 6], [6, 6 + s], [6 + s, 6 + s]]) diamond(g, cx, cy, 5);
  });
  canvasTex(scene, 'dlg-next', 16, 12, (g) => {
    g.beginPath();
    g.moveTo(1, 1);
    g.lineTo(15, 1);
    g.lineTo(8, 11);
    g.closePath();
    g.fillStyle = '#f0d08a';
    g.fill();
  });
}

export class Dialog {
  constructor(scene, depth = 80) {
    this.scene = scene;
    this.depth = depth;
    makeTextures(scene);
    this.root = scene.add.container(0, 0).setDepth(depth).setVisible(false);

    const panel = scene.add.image(PANEL.x - 8, PANEL.y - 8, 'dlg-panel').setOrigin(0).setDisplaySize(PANEL.w + 16, PANEL.h + 16);
    this.root.add(panel);

    // Bingkai potret
    this.frame = scene.add.container(0, 0);
    const fbg = scene.add.image(FRAME.x, FRAME.y, 'dlg-frame-bg').setOrigin(0).setDisplaySize(FRAME.s, FRAME.s);
    this.face = scene.add.image(FRAME.x + FRAME.s / 2, FRAME.y + FRAME.s, '__DEFAULT').setOrigin(0.5, 1);
    const maskG = scene.make.graphics({ add: false });
    maskG.fillStyle(0xffffff).fillRect(FRAME.x, FRAME.y, FRAME.s, FRAME.s);
    this.face.setMask(maskG.createGeometryMask());
    this.maskG = maskG;
    const fb = scene.add.image(FRAME.x - 6, FRAME.y - 6, 'dlg-frame').setOrigin(0).setDisplaySize(FRAME.s + 12, FRAME.s + 12);
    this.frame.add([fbg, this.face, fb]);
    this.root.add(this.frame);

    this.name = scene.add
      .text(0, PANEL.y + 16, '', { fontFamily: HD_TITLE, fontSize: '22px', color: '#f0d08a', fontStyle: '700' })
      .setResolution(2)
      .setLetterSpacing(2)
      .setShadow(0, 2, 'rgba(0,0,0,0.7)', 3, false, true);
    this.body = scene.add
      .text(0, PANEL.y + 50, '', { fontFamily: HD_BODY, fontSize: '25px', color: '#f6f0e2', lineSpacing: 6 })
      .setResolution(2)
      .setShadow(0, 2, 'rgba(0,0,0,0.6)', 3, false, true);
    this.root.add([this.name, this.body]);

    this.next = scene.add.image(PANEL.x + PANEL.w - 30, PANEL.y + PANEL.h - 24, 'dlg-next').setDisplaySize(16, 12).setVisible(false);
    this.root.add(this.next);
    scene.tweens.add({ targets: this.next, y: '+=4', duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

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
    const x = hasFace ? FRAME.x + FRAME.s + 28 : PANEL.x + 30;
    const wrap = PANEL.x + PANEL.w - 40 - x;
    this.name.setPosition(x, PANEL.y + 16).setText(who ? who.toUpperCase() : '');
    this.body.setPosition(x, who ? PANEL.y + 50 : PANEL.y + 34);
    this.body.setStyle({
      color: who ? '#f6f0e2' : '#d9cdb4',
      fontStyle: who ? 'normal' : 'italic',
      wordWrap: { width: wrap, useAdvancedWrap: true },
    });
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
        delay: 24,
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
