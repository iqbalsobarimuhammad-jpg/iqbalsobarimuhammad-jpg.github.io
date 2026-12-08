// PETA DUNIA: Tanah Wilwa dilihat dari atas. Banyu tampil sebagai sprite pixel kecil
// dan berjalan di antara tempat-tempat. Laut, sungai, gunung, dan tembok kota tidak bisa dilewati.
import { hdCamera, HD_BODY } from '../ui.js';
import { Dialog } from '../dialog.js';
import { softTextures, glintsHD, smokeHD, glowHD, LINEAR } from '../fxhd.js';
import { Pad } from '../field/pad.js';
import { DUNIA } from '../field/maps.js';
import { MASK } from '../field/dunia-mask.js';
import { getFlags, loadFieldSprites, loadingText, Objective, placeBanner } from '../field/common.js';

const ZOOM = 1.5;
const SCALE = 2; // 1 piksel sprite = 2 piksel peta = 3 piksel layar
const WALK = 150;
const RUN = 255;
const FR = { down: 0, up: 3, side: 6 };
const STEP = [0, 1, 0, 2];

export class WorldScene extends Phaser.Scene {
  constructor() {
    super('World');
  }

  init(data) {
    this.at = data.at ?? 'kalisari';
  }

  preload() {
    hdCamera(this.cameras.main);
    if (!this.textures.exists(DUNIA.image)) this.load.image(DUNIA.image, DUNIA.file);
    loadFieldSprites(this);
    loadingText(this);
  }

  create() {
    this.flags = getFlags(this);
    this.audio = this.registry.get('audio');
    this.busy = false;
    this.leaving = false;
    softTextures(this);

    const [W, H] = DUNIA.size;
    this.cam = this.cameras.main;
    this.cam.setZoom(ZOOM).setBounds(0, 0, W, H).setBackgroundColor('#0b3a5e');
    this.uiCam = hdCamera(this.cameras.add(0, 0, 1920, 1080));
    this.worldL = this.add.layer();
    this.uiL = this.add.layer();
    this.cam.ignore(this.uiL);
    this.uiCam.ignore(this.worldL);
    this.W = (o) => (this.worldL.add(o), o);
    this.U = (o) => (this.uiL.add(o), o);

    this.textures.get(DUNIA.image).setFilter(LINEAR());
    this.W(this.add.image(0, 0, DUNIA.image).setOrigin(0).setDepth(-10));

    // Peta "bisa dilewati"
    const bin = atob(MASK.bits);
    this.mask = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) this.mask[i] = bin.charCodeAt(i);

    this.makeFx();
    this.makeNodes();

    // Banyu (pixel)
    const node = DUNIA.nodes.find((n) => n.id === this.at) ?? DUNIA.nodes[0];
    [this.px, this.py] = node.keluar ?? node.at;
    this.dir = 'down';
    this.walkT = 0;
    this.pShadow = this.W(this.add.image(this.px, this.py, 'soft-shadow').setDisplaySize(30, 9).setDepth(5));
    this.player = this.W(this.add.sprite(this.px, this.py, 'banyu-px', 0).setOrigin(0.5, 23 / 24).setScale(SCALE).setDepth(10));
    this.cam.startFollow(this.player, true, 0.12, 0.12, 0, 20);

    this.dialog = new Dialog(this, 300);
    this.U(this.dialog.root);
    this.pad = new Pad(this, this.U);
    this.pad.onAction = () => this.action();
    this.goal = new Objective(this, this.U);
    placeBanner(this, this.U, 'Tanah Wilwa');

    this.audio?.seq.play('dunia');
    this.cam.fadeIn(500, 0, 0, 0);
  }

  makeFx() {
    const K = 1.024;
    // Kilau laut
    this.W(glintsHD(this, 0, 0, 2048, 150, { freq: 40, w: 0.22, h: 0.05 }));
    this.W(glintsHD(this, 1250, 150, 2048, 480, { freq: 70, w: 0.22, h: 0.05 }));
    this.W(glintsHD(this, 0, 260, 130, 1150, { freq: 90, w: 0.18, h: 0.05 }));
    // Bayangan awan yang berarak pelan
    this.clouds = [
      [300, 400, 16],
      [1200, 250, 20],
      [800, 900, 18],
    ].map(([x, y, s]) => this.W(this.add.image(x, y, 'soft-dot').setTint(0x10202c).setScale(s, s * 0.6).setAlpha(0.13).setDepth(20)));
    // Desa Kalisari terbakar (setelah serangan dimulai)
    if (this.flags.tahap === 'serangan') {
      this.W(glowHD(this, 300 * K, 250 * K, { scale: 3, alpha: 0.6, speed: 180, depth: 21 }));
      this.W(smokeHD(this, 300 * K, 235 * K, { freq: 45, s0: 0.35, s1: 2.4, alpha: 0.3, tint: [0x3a3236, 0x544a4c, 0x6e6466], advance: 5000, depth: 22 }));
    }
  }

  makeNodes() {
    this.nodes = DUNIA.nodes.map((n) => {
      const label = this.W(
        this.add
          .text(n.at[0], n.at[1] - n.r - 14, n.name, { fontFamily: HD_BODY, fontSize: '22px', fontStyle: '800', color: '#fff4d6' })
          .setOrigin(0.5, 1)
          .setResolution(2)
          .setShadow(0, 2, 'rgba(0,0,0,0.9)', 4, false, true)
          .setDepth(30)
          .setAlpha(0),
      );
      return { ...n, label };
    });
    // Penanda tujuan (segitiga emas memantul)
    if (!this.textures.exists('tanda')) {
      const c = document.createElement('canvas');
      c.width = 40;
      c.height = 36;
      const g = c.getContext('2d');
      g.beginPath();
      g.moveTo(4, 4);
      g.lineTo(36, 4);
      g.lineTo(20, 32);
      g.closePath();
      g.fillStyle = '#ffd36a';
      g.fill();
      g.lineWidth = 3;
      g.strokeStyle = '#5a3a10';
      g.stroke();
      this.textures.addCanvas('tanda', c).setFilter(LINEAR());
    }
    const target = this.flags.tahap === 'ikan' ? 'bengkel' : 'kalisari';
    const tn = this.nodes.find((n) => n.id === target);
    if (tn) {
      const m = this.W(this.add.image(tn.at[0], tn.at[1] - tn.r - 50, 'tanda').setScale(0.7).setDepth(31));
      this.tweens.add({ targets: m, y: m.y - 12, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
  }

  walkable(x, y) {
    const cx = Math.floor(x / MASK.cell);
    const cy = Math.floor(y / MASK.cell);
    if (cx < 0 || cy < 0 || cx >= MASK.w || cy >= MASK.h) return false;
    const i = cy * MASK.w + cx;
    return ((this.mask[i >> 3] >> (7 - (i & 7))) & 1) === 1;
  }

  free(x, y) {
    return this.walkable(x - 6, y) && this.walkable(x + 6, y) && this.walkable(x, y - 3);
  }

  update(time, dt) {
    dt = Math.min(dt, 50);
    for (const c of this.clouds) {
      c.x += (6 * dt) / 1000;
      if (c.x > 2300) c.x = -250;
    }
    if (this.busy || this.leaving) return this.animate(false);
    const m = this.pad.read();
    const moving = m.x !== 0 || m.y !== 0;
    if (moving) {
      const sp = ((m.run ? RUN : WALK) * dt) / 1000;
      const nx = this.px + m.x * sp;
      const ny = this.py + m.y * sp;
      if (this.free(nx, ny)) [this.px, this.py] = [nx, ny];
      else if (m.x && this.free(nx, this.py)) this.px = nx;
      else if (m.y && this.free(this.px, ny)) this.py = ny;
      if (Math.abs(m.x) > Math.abs(m.y) * 0.85) this.dir = m.x < 0 ? 'left' : 'right';
      else this.dir = m.y < 0 ? 'up' : 'down';
      this.walkT += dt * (m.run ? 1.6 : 1);
    } else this.walkT = 0;
    this.animate(moving);
    this.near = null;
    for (const n of this.nodes) {
      const d = Phaser.Math.Distance.Between(this.px, this.py, n.at[0], n.at[1]);
      const show = d < n.r + 170;
      if (show !== n.shown) {
        n.shown = show;
        this.tweens.add({ targets: n.label, alpha: show ? 1 : 0, duration: 250 });
      }
      if (d < n.r + 45) this.near = n;
      if (moving && d < n.r) return this.enter(n);
    }
    this.pad.setLabel(this.near ? (this.near.kunci ? 'Periksa' : 'Masuk') : '');
  }

  animate(moving) {
    const side = this.dir === 'left' || this.dir === 'right';
    const base = side ? FR.side : FR[this.dir];
    const step = moving ? STEP[Math.floor(this.walkT / 140) % 4] : 0;
    this.player.setFrame(base + step).setFlipX(this.dir === 'left');
    this.player.setPosition(Math.round(this.px), Math.round(this.py) - (step ? 1 : 0));
    this.pShadow.setPosition(this.px, this.py);
  }

  action() {
    if (this.busy || this.leaving || !this.near) return;
    this.enter(this.near);
  }

  async enter(n) {
    if (n.kunci) {
      this.busy = true;
      this.pad.setEnabled(false);
      await this.dialog.play([{ who: n.name, text: n.kunci }]);
      this.dialog.hide();
      // Mundur sedikit keluar dari lingkaran tempat
      const a = Math.atan2(this.py - n.at[1], this.px - n.at[0]);
      this.px = n.at[0] + Math.cos(a) * (n.r + 14);
      this.py = n.at[1] + Math.sin(a) * (n.r + 14);
      this.busy = false;
      this.pad.setEnabled(true);
      return;
    }
    if (this.leaving) return;
    this.leaving = true;
    this.pad.setEnabled(false);
    this.sfx((au, t) => au.bonang(t, 520, 0.3));
    this.cam.fadeOut(450, 0, 0, 0);
    this.cam.once('camerafadeoutcomplete', () => this.scene.start('Field', { map: n.map, spawn: 'dariDunia' }));
  }

  sfx(fn) {
    const a = this.audio;
    if (a && a.ctx.state === 'running') fn(a, a.now);
  }
}
