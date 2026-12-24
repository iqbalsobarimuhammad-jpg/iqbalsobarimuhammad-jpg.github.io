// SINGGAH: tempat yang dikunjungi lewat lukisan + daftar tujuan (pelabuhan, pura, medan perang).
// Dipakai untuk pulau-pulau yang belum punya peta jelajah sendiri. Naskahnya di cerita2.js,
// dengan alat yang sama seperti peta jelajah (say, battle, join, picture, chapterCard, goto, ...).
import { hdCamera, HD_BODY } from '../ui.js';
import { Dialog } from '../dialog.js';
import { LINEAR } from '../fxhd.js';
import { FieldScene, ensureTex } from './FieldScene.js';
import { CERITA2 } from '../field/cerita2.js';
import { getFlags, Objective, placeBanner, loadingText } from '../field/common.js';
import { getParty, rollEncounter } from '../battle/data.js';
import { saveGame } from '../save.js';

export const SINGGAH = {
  rempah: {
    name: 'Bandar Rempah',
    bg: 'intro-malam',
    music: 'laut',
    actions: [
      { id: 'pasar', label: 'Pasar Rempah' },
      { id: 'kedai', label: 'Kedai Pelabuhan' },
      { id: 'gudang', label: 'Gudang Syahbandar', when: (f) => !f.rempahSelesai },
      { id: 'kapal', label: 'Kembali ke Kapal' },
    ],
  },
  pura: {
    name: 'Nusa Pura',
    bg: 'tarung-lereng',
    music: 'hutan',
    actions: [
      { id: 'hutan', label: 'Jelajahi Hutan Suci' },
      { id: 'gerbang', label: 'Gerbang Pura', when: (f) => !f.puraSelesai },
      { id: 'pura', label: 'Pura Tirta', when: (f) => f.puraSelesai },
      { id: 'kapal', label: 'Kembali ke Kapal' },
    ],
  },
  padang: {
    name: 'Padang Ratri',
    bg: 'tarung-sawah',
    music: 'perang',
    actions: [
      { id: 'medan', label: 'Medan Pertempuran', when: (f) => !f.padangSelesai },
      { id: 'desa', label: 'Desa Ratri', when: (f) => f.padangSelesai },
      { id: 'pergi', label: 'Kembali ke Jalan Besar' },
    ],
  },
  kawah: {
    name: 'Kawah Suci',
    bg: 'tarung-kawah',
    music: 'perang',
    actions: [
      { id: 'lereng', label: 'Lereng Berasap' },
      { id: 'puncak', label: 'Puncak Kawah', when: (f) => !f.tamat },
      { id: 'pergi', label: 'Turun Gunung' },
    ],
  },
};

const MENU_BTN = { x: 846, y: 10, w: 104, h: 34 };
const inR = (u, r) => u.x >= r.x && u.x <= r.x + r.w && u.y >= r.y && u.y <= r.y + r.h;

// Alat cerita dipinjam dari peta jelajah supaya naskah bisa dipakai di mana saja
const PINJAM = ['say', 'wait', 'sfx', 'join', 'picture', 'hidePicture', 'chapterCard', 'battle', 'goto', 'choose', 'shop', 'forge', 'openPanel', 'openMenu', 'objective'];

export class SinggahScene extends Phaser.Scene {
  constructor() {
    super('Singgah');
  }

  init(data) {
    this.placeId = data.place ?? 'rempah';
    this.def = SINGGAH[this.placeId];
  }

  preload() {
    hdCamera(this.cameras.main);
    loadingText(this);
    if (!this.textures.exists(this.def.bg)) this.load.image(this.def.bg, `assets/latar/${this.def.bg}.webp`);
  }

  create() {
    this.flags = getFlags(this);
    this.audio = this.registry.get('audio');
    this.party = getParty(this);
    this.mapId = this.placeId;
    this.busy = false;
    this.leaving = false;
    this.cam = this.cameras.main;
    this.uiCam = this.cam;
    this.U = (o) => o;
    this.W = (o) => o;
    this.pad = { setEnabled() {} };

    this.textures.get(this.def.bg).setFilter(LINEAR());
    const bg = this.add.image(480, 270, this.def.bg).setDisplaySize(1008, 567);
    this.tweens.add({ targets: bg, x: 470, y: 262, duration: 14000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.add.rectangle(480, 270, 960, 540, 0x000000, 0.18);

    this.dialog = new Dialog(this, 300);
    this.goal = new Objective(this, (o) => o);
    placeBanner(this, (o) => o, this.def.name);
    this.makeMenuButton();
    this.drawActions();

    const onWake = () => {
      this.cam.resetFX();
      this.cam.fadeIn(400, 0, 0, 0);
      this.audio?.seq.play(this.def.music);
      this.drawActions();
    };
    this.events.on('wake', onWake);
    this.events.once('shutdown', () => this.events.off('wake', onWake));

    this.audio?.seq.play(this.def.music);
    this.cam.fadeIn(500, 0, 0, 0);
    this.time.delayedCall(300, () => this.autosave());
    this.time.delayedCall(600, () => this.runScript(`${this.placeId}.masuk`));
  }

  autosave() {
    if (this.leaving || !this.sys.isActive()) return;
    saveGame(this, { scene: 'Singgah', place: this.placeId });
  }

  makeMenuButton() {
    const b = MENU_BTN;
    this.add.graphics().setDepth(150).fillStyle(0x1c2a4c, 0.85).fillRoundedRect(b.x, b.y, b.w, b.h, 8).lineStyle(1.5, 0xf0d08a, 0.75).strokeRoundedRect(b.x, b.y, b.w, b.h, 8);
    this.add.text(b.x + b.w / 2, b.y + b.h / 2, 'Menu', { fontFamily: HD_BODY, fontSize: '15px', fontStyle: '800', color: '#f6f0e2' }).setOrigin(0.5).setResolution(2).setDepth(151);
    this.input.on('pointerdown', (p) => {
      const u = { x: p.x / 2, y: p.y / 2 };
      if (this.busy || this.leaving || this.panel) return;
      if (inR(u, b)) return this.openMenu();
      for (const h of this.hits ?? []) if (inR(u, h.r)) return this.pick(h.a);
    });
    this.input.keyboard?.on('keydown', (e) => {
      if (this.busy || this.leaving || this.panel) return;
      if (['m', 'M', 'b', 'B'].includes(e.key)) return this.openMenu();
      const n = Number(e.key);
      if (n >= 1 && n <= (this.hits?.length ?? 0)) this.pick(this.hits[n - 1].a);
    });
  }

  // Daftar tujuan di sisi kanan layar
  drawActions() {
    this.actC?.destroy();
    const list = this.def.actions.filter((a) => !a.when || a.when(this.flags));
    const c = (this.actC = this.add.container(0, 0).setDepth(120));
    const g = this.add.graphics();
    c.add(g);
    const x = 640;
    const y0 = 150;
    const h = 52;
    g.fillStyle(0x0a0e1e, 0.72).fillRoundedRect(x - 14, y0 - 46, 314, list.length * (h + 8) + 60, 14).lineStyle(1.5, 0xf0d08a, 0.6).strokeRoundedRect(x - 14, y0 - 46, 314, list.length * (h + 8) + 60, 14);
    c.add(this.add.text(x + 143, y0 - 24, 'Mau ke mana?', { fontFamily: HD_BODY, fontSize: '16px', fontStyle: '800', color: '#f0d08a' }).setOrigin(0.5).setResolution(2));
    this.hits = list.map((a, i) => {
      const r = { x, y: y0 + i * (h + 8), w: 286, h };
      g.fillStyle(0x1c2a4c, 0.95).fillRoundedRect(r.x, r.y, r.w, r.h, 9).lineStyle(1.2, 0xf0d08a, 0.6).strokeRoundedRect(r.x, r.y, r.w, r.h, 9);
      c.add(this.add.text(r.x + 18, r.y + r.h / 2, a.label, { fontFamily: HD_BODY, fontSize: '18px', fontStyle: '800', color: '#f6f0e2' }).setOrigin(0, 0.5).setResolution(2));
      c.add(this.add.text(r.x + r.w - 16, r.y + r.h / 2, '▸', { fontFamily: HD_BODY, fontSize: '18px', color: '#f0d08a' }).setOrigin(1, 0.5).setResolution(2));
      return { r, a };
    });
  }

  pick(a) {
    this.sfx((au, t) => au.peking(t, 700, 0.15));
    this.runScript(`${this.placeId}.${a.id}`);
  }

  async runScript(key) {
    const fn = CERITA2[key];
    if (!fn || this.busy) return;
    this.busy = true;
    this.actC?.setVisible(false);
    try {
      await fn(this);
    } finally {
      if (!this.leaving && this.sys.isActive()) {
        this.busy = false;
        this.drawActions();
        this.autosave();
      }
    }
  }

  // Pertemuan monster acak (mis. jalan hutan / lereng kawah)
  async explore(zone, n = 1) {
    for (let i = 0; i < n; i++) {
      const r = await this.battle({ zone, enemies: rollEncounter(zone, this.party, this.flags.bab ?? 1), random: true });
      if (r !== 'menang') return r;
    }
    return 'menang';
  }

  hideNpc() {}
}

for (const k of PINJAM) SinggahScene.prototype[k] = FieldScene.prototype[k];
export { ensureTex };
