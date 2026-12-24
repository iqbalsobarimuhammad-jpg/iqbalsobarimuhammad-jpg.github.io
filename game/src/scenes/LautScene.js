// PELAYARAN: peta laut Nusantara. Kapal Si Camar berlayar dari pulau ke pulau.
// Di tengah laut bisa bertemu monster laut / kapal Bayang (zona 'laut').
import { hdCamera, HD_BODY, HD_TITLE } from '../ui.js';
import { Dialog } from '../dialog.js';
import { LINEAR, softTextures } from '../fxhd.js';
import { FieldScene } from './FieldScene.js';
import { CERITA2 } from '../field/cerita2.js';
import { getFlags, Objective, placeBanner, loadingText } from '../field/common.js';
import { getParty, rollEncounter } from '../battle/data.js';
import { saveGame } from '../save.js';

// Tujuan pelayaran (koordinat di lukisan 960x540)
export const TUJUAN = {
  kalisari: { name: 'Tanah Wilwa', sub: 'Dermaga Kalisari', at: [196, 446], go: { field: 'kalisari', spawn: 'dermaga' } },
  markas: { name: 'Pulau Sela', sub: 'Benteng markas', at: [328, 356], go: { field: 'markas', spawn: 'dermaga' } },
  rempah: { name: 'Kepulauan Rempah', sub: 'Bandar Rempah', at: [636, 318], when: (f) => (f.bab ?? 1) >= 3, go: { field: 'rempah', spawn: 'dermaga' } },
  pura: { name: 'Nusa Pura', sub: 'Pulau pura suci', at: [770, 214], when: (f) => f.rempahSelesai, go: { field: 'pura', spawn: 'dermaga' } },
  armada: { name: 'Armada Utara', sub: 'Kapal-kapal asing', at: [500, 196], when: (f) => f.tahap === 'armada', go: { script: 'laut.armada' }, bahaya: true },
};

const MENU_BTN = { x: 846, y: 10, w: 104, h: 34 };
const inR = (u, r) => u.x >= r.x && u.x <= r.x + r.w && u.y >= r.y && u.y <= r.y + r.h;
const PINJAM = ['say', 'wait', 'sfx', 'join', 'picture', 'hidePicture', 'chapterCard', 'battle', 'goto', 'choose', 'openPanel', 'openMenu', 'objective'];

function boatTex(scene) {
  if (scene.textures.exists('kapal-ikon')) return;
  const c = document.createElement('canvas');
  c.width = 120;
  c.height = 110;
  const g = c.getContext('2d');
  g.scale(2, 2);
  // lambung
  g.fillStyle = '#6b3f1f';
  g.beginPath();
  g.moveTo(4, 38);
  g.lineTo(56, 38);
  g.lineTo(48, 48);
  g.lineTo(12, 48);
  g.closePath();
  g.fill();
  g.strokeStyle = '#2b1608';
  g.lineWidth = 1.5;
  g.stroke();
  // tiang & layar
  g.fillStyle = '#4a2a12';
  g.fillRect(22, 6, 2, 32);
  g.fillRect(36, 10, 2, 28);
  g.fillStyle = '#f6eedb';
  g.beginPath();
  g.moveTo(24, 6);
  g.lineTo(34, 34);
  g.lineTo(24, 34);
  g.closePath();
  g.fill();
  g.beginPath();
  g.moveTo(38, 10);
  g.lineTo(50, 34);
  g.lineTo(38, 34);
  g.closePath();
  g.fill();
  g.beginPath();
  g.moveTo(22, 10);
  g.lineTo(10, 34);
  g.lineTo(22, 34);
  g.closePath();
  g.fill();
  g.fillStyle = '#c0392b';
  g.fillRect(24, 3, 7, 4);
  scene.textures.addCanvas('kapal-ikon', c).setFilter(Phaser.Textures.FilterMode.LINEAR);
}

export class LautScene extends Phaser.Scene {
  constructor() {
    super('Laut');
  }

  init(data) {
    this.at = TUJUAN[data.at] ? data.at : 'markas';
  }

  preload() {
    hdCamera(this.cameras.main);
    loadingText(this);
    if (!this.textures.exists('intro-nusantara')) this.load.image('intro-nusantara', 'assets/latar/intro-nusantara.webp');
  }

  create() {
    this.flags = getFlags(this);
    this.audio = this.registry.get('audio');
    this.party = getParty(this);
    this.mapId = this.at;
    this.busy = false;
    this.leaving = false;
    this.cam = this.cameras.main;
    this.uiCam = this.cam;
    this.U = (o) => o;
    this.pad = { setEnabled() {} };
    softTextures(this);
    boatTex(this);

    this.textures.get('intro-nusantara').setFilter(LINEAR());
    this.add.image(480, 270, 'intro-nusantara').setDisplaySize(960, 540);
    this.add.rectangle(480, 270, 960, 540, 0x0a1830, 0.12);

    this.dialog = new Dialog(this, 300);
    this.goal = new Objective(this, (o) => o);
    placeBanner(this, (o) => o, 'Laut Nusantara');
    this.makeMarkers();
    const [bx, by] = TUJUAN[this.at].at;
    this.boat = this.add.image(bx + 60, by + 2, 'kapal-ikon').setDisplaySize(60, 55).setDepth(60);
    this.tweens.add({ targets: this.boat, angle: { from: -3, to: 3 }, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.hint = this.add
      .text(480, 520, 'Ketuk pulau tujuan untuk berlayar', { fontFamily: HD_BODY, fontSize: '15px', fontStyle: '800', color: '#fff4d6' })
      .setOrigin(0.5)
      .setResolution(2)
      .setShadow(0, 2, 'rgba(0,0,0,0.8)', 4, false, true)
      .setDepth(100);

    const b = MENU_BTN;
    this.add.graphics().setDepth(150).fillStyle(0x1c2a4c, 0.85).fillRoundedRect(b.x, b.y, b.w, b.h, 8).lineStyle(1.5, 0xf0d08a, 0.75).strokeRoundedRect(b.x, b.y, b.w, b.h, 8);
    this.add.text(b.x + b.w / 2, b.y + b.h / 2, 'Menu', { fontFamily: HD_BODY, fontSize: '15px', fontStyle: '800', color: '#f6f0e2' }).setOrigin(0.5).setResolution(2).setDepth(151);
    this.input.on('pointerdown', (p) => {
      const u = { x: p.x / 2, y: p.y / 2 };
      if (this.busy || this.leaving || this.panel) return;
      if (inR(u, b)) return this.openMenu();
      for (const m of this.marks) if (Phaser.Math.Distance.Between(u.x, u.y, m.x, m.y) < 46) return this.ask(m.id);
    });
    this.input.keyboard?.on('keydown', (e) => {
      if (this.busy || this.leaving || this.panel) return;
      if (['m', 'M', 'b', 'B'].includes(e.key)) return this.openMenu();
      const n = Number(e.key);
      if (n >= 1 && n <= this.marks.length) this.ask(this.marks[n - 1].id);
    });

    const onWake = () => {
      this.cam.resetFX();
      this.cam.fadeIn(400, 0, 0, 0);
      this.audio?.seq.play('laut');
    };
    this.events.on('wake', onWake);
    this.events.once('shutdown', () => this.events.off('wake', onWake));

    this.audio?.seq.play('laut');
    this.cam.fadeIn(500, 0, 0, 0);
    this.time.delayedCall(300, () => this.autosave());
  }

  makeMarkers() {
    this.marks = [];
    for (const [id, t] of Object.entries(TUJUAN)) {
      if (t.when && !t.when(this.flags)) continue;
      const [x, y] = t.at;
      const col = t.bahaya ? 0xff6a4a : 0xf0d08a;
      const ring = this.add.circle(x, y, 13, col, 0.25).setStrokeStyle(2, col, 0.95).setDepth(50);
      this.tweens.add({ targets: ring, scale: { from: 0.85, to: 1.35 }, alpha: { from: 1, to: 0.45 }, duration: 900, yoyo: true, repeat: -1 });
      this.add.circle(x, y, 5, col, 1).setDepth(51);
      const here = id === this.at;
      this.add
        .text(x, y - 24, t.name, { fontFamily: HD_TITLE, fontSize: '17px', fontStyle: '700', color: here ? '#9fe0ff' : t.bahaya ? '#ffb39a' : '#fff1c8' })
        .setOrigin(0.5, 1)
        .setResolution(2)
        .setShadow(0, 2, 'rgba(0,0,0,0.9)', 4, false, true)
        .setDepth(52);
      this.add
        .text(x, y + 16, here ? 'kapal di sini' : t.sub, { fontFamily: HD_BODY, fontSize: '12px', fontStyle: '800', color: '#e8dcc0' })
        .setOrigin(0.5, 0)
        .setResolution(2)
        .setShadow(0, 2, 'rgba(0,0,0,0.9)', 4, false, true)
        .setDepth(52);
      this.marks.push({ id, x, y });
    }
  }

  async ask(id) {
    const t = TUJUAN[id];
    this.busy = true;
    if (id === this.at) {
      const v = await this.choose(`Kapal sedang berlabuh di ${t.name}.`, ['Turun ke darat', 'Batal']);
      if (v === 0) return this.arrive(id);
      this.busy = false;
      return;
    }
    const v = await this.choose(`Berlayar ke ${t.name}?`, ['Angkat sauh!', 'Batal']);
    if (v !== 0) {
      this.busy = false;
      return;
    }
    await this.sail(id);
  }

  async sail(id) {
    const t = TUJUAN[id];
    this.hint.setVisible(false);
    const [x, y] = t.at;
    const dist = Phaser.Math.Distance.Between(this.boat.x, this.boat.y, x + 60, y + 2);
    const ms = Math.max(1400, dist * 7);
    this.boat.setFlipX(x + 60 < this.boat.x);
    this.sfx((a, t0) => a.whoosh(t0, 0.5, 1.2));
    const wake = this.add.particles(0, 0, 'soft-dot', { follow: this.boat, followOffset: { x: 0, y: 16 }, lifespan: 900, scale: { start: 0.25, end: 0.05 }, alpha: { start: 0.5, end: 0 }, tint: 0xffffff, frequency: 60 }).setDepth(55);
    // Separuh jalan: mungkin bertemu musuh
    const half = (fx, fy) =>
      new Promise((res) => this.tweens.add({ targets: this.boat, x: fx, y: fy, duration: ms / 2, ease: 'Sine.easeInOut', onComplete: res }));
    const mx = (this.boat.x + x + 60) / 2;
    const my = (this.boat.y + y + 2) / 2;
    await half(mx, my);
    if (!t.bahaya && Math.random() < 0.45) {
      wake.stop();
      const r = await this.battle({ zone: 'laut', bg: 'tarung-laut', enemies: rollEncounter('laut', this.party, this.flags.bab ?? 1), random: true });
      if (r === 'kabur') {
        // kembali ke pelabuhan asal
        const [ox, oy] = TUJUAN[this.at].at;
        await half(ox + 60, oy + 2);
        wake.destroy();
        this.busy = false;
        this.hint.setVisible(true);
        return;
      }
      wake.start();
    }
    await half(x + 60, y + 2);
    wake.destroy();
    this.at = id;
    this.arrive(id);
  }

  autosave() {
    if (this.leaving || !this.sys.isActive()) return false;
    return saveGame(this, { scene: 'Laut', at: this.at });
  }

  async arrive(id) {
    const g = TUJUAN[id].go;
    if (g.script) {
      const fn = CERITA2[g.script];
      this.busy = true;
      await fn?.(this);
      if (!this.leaving && this.sys.isActive()) {
        this.busy = false;
        this.hint.setVisible(true);
      }
      return;
    }
    this.leaving = true;
    this.cam.fadeOut(600, 0, 0, 0);
    this.cam.once('camerafadeoutcomplete', () => {
      this.scene.start('Field', { map: g.field, spawn: g.spawn });
    });
  }
}

for (const k of PINJAM) LautScene.prototype[k] = FieldScene.prototype[k];
