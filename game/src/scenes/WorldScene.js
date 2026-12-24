// PETA DUNIA: Tanah Wilwa dilihat dari atas. Banyu tampil sebagai sprite pixel kecil
// dan berjalan di antara tempat-tempat. Laut, sungai, gunung, dan tembok kota tidak bisa dilewati.
import { hdCamera, HD_BODY } from '../ui.js';
import { Dialog } from '../dialog.js';
import { softTextures, glintsHD, smokeHD, glowHD, LINEAR } from '../fxhd.js';
import { Pad } from '../field/pad.js';
import { DUNIA } from '../field/maps.js';
import { MASK } from '../field/dunia-mask.js';
import { getFlags, loadFieldSprites, loadingText, Objective, placeBanner } from '../field/common.js';
import { getParty, statsOf, zoneAt, rollEncounter, ZONES, MONSTERS, HEROES } from '../battle/data.js';
import { PartyMenu } from '../field/panels.js';
import { saveGame } from '../save.js';

const ZOOM = 1.5;
const SCALE = 2; // 1 piksel sprite = 2 piksel peta = 3 piksel layar
const WALK = 150;
const RUN = 255;
const FR = { down: 0, up: 3, side: 6 };
const STEP = [0, 1, 0, 2];
const SAFE = 90; // tidak ada monster sedekat ini dari tempat (desa, bengkel, dll)

export class WorldScene extends Phaser.Scene {
  constructor() {
    super('World');
  }

  init(data) {
    this.at = data.at ?? 'kalisari';
    this.pos = data.pos ?? null; // posisi semula setelah pertarungan
    this.dir0 = data.dir ?? 'down';
    this.muat = !!data.muat;
  }

  preload() {
    hdCamera(this.cameras.main);
    if (!this.textures.exists(DUNIA.image)) this.load.image(DUNIA.image, DUNIA.file);
    loadFieldSprites(this);
    loadingText(this);
  }

  create() {
    this.flags = getFlags(this);
    this.flags.bab ??= 1;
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
    [this.px, this.py] = this.pos ?? node.keluar ?? node.at;
    this.dir = this.dir0;
    this.walkT = 0;
    this.pShadow = this.W(this.add.image(this.px, this.py, 'soft-shadow').setDisplaySize(30, 9).setDepth(5));
    this.player = this.W(this.add.sprite(this.px, this.py, 'banyu-px', 0).setOrigin(0.5, 23 / 24).setScale(SCALE).setDepth(10));
    this.cam.startFollow(this.player, true, 0.12, 0.12, 0, 20);

    this.dialog = new Dialog(this, 300);
    this.U(this.dialog.root);
    this.pad = new Pad(this, this.U);
    this.pad.onAction = () => this.action();
    this.goal = new Objective(this, this.U);
    if (!this.pos || this.muat) placeBanner(this, this.U, 'Tanah Wilwa');

    // Pertemuan monster: hitung mundur jarak tempuh. Pertama kali keluar desa: lebih cepat.
    this.party = getParty(this);
    this.enc = this.registry.get('encLeft') ?? 380 + Math.random() * 250;
    this.makeHud();
    this.setupBag();
    this.tipHp();
    this.prefetchBattle();

    this.audio?.seq.play('dunia');
    this.cam.fadeIn(500, 0, 0, 0);
    this.time.delayedCall(300, () => this.autosave());
  }

  autosave() {
    if (this.leaving || !this.sys.isActive()) return;
    saveGame(this, { scene: 'World', at: this.at, pos: [Math.round(this.px), Math.round(this.py)], dir: this.dir });
  }

  // Status kelompok di pojok kanan atas + tombol Menu di bawahnya
  makeHud() {
    this.hud?.destroy();
    this.hud = this.U(this.add.container(0, 0).setDepth(150));
    const n = this.party.members.length;
    const x0 = 742;
    const rh = n > 3 ? 24 : 30;
    const h = 12 + n * rh;
    const g = this.add.graphics();
    g.fillStyle(0x0a0e1e, 0.62).fillRect(x0, 10, 208, h).lineStyle(1, 0xf0d08a, 0.5).strokeRect(x0, 10, 208, h);
    this.hud.add(g);
    const txt = (x, y, str, size, color, ox = 0) => this.hud.add(this.add.text(x, y, str, { fontFamily: HD_BODY, fontSize: `${size}px`, fontStyle: '800', color }).setOrigin(ox, 0).setResolution(2));
    this.party.members.forEach((m, i) => {
      const st = statsOf(m);
      const y = 16 + i * rh;
      txt(x0 + 10, y, HEROES[m.id].name.split(' ').pop(), n > 3 ? 12 : 14, '#f0d08a');
      txt(x0 + 74, y + 1, `Lv${m.lv}`, 11, '#c9bea4');
      txt(x0 + 198, y, `${m.hp}/${st.hp}`, n > 3 ? 12 : 13, m.hp / st.hp <= 0.25 ? '#ff9a7a' : '#f6f0e2', 1);
      const r = Math.max(0, m.hp / st.hp);
      const by = y + (n > 3 ? 16 : 19);
      g.fillStyle(0x000000, 0.6).fillRoundedRect(x0 + 10, by, 188, 4, 2);
      g.fillStyle(r > 0.5 ? 0x7ad36a : r > 0.25 ? 0xe8c24a : 0xe0563a, 1).fillRoundedRect(x0 + 10, by, Math.max(2, 188 * r), 4, 2);
    });
    this.bagBtn = { x: x0 + 208 - 112, y: 10 + h + 6, w: 112, h: 34 };
    const b = this.bagBtn;
    g.fillStyle(0x1c2a4c, 0.88).fillRoundedRect(b.x, b.y, b.w, b.h, 8).lineStyle(1.5, 0xf0d08a, 0.75).strokeRoundedRect(b.x, b.y, b.w, b.h, 8);
    txt(b.x + b.w / 2, b.y + 8, 'Menu', 15, '#f6f0e2', 0.5);
  }

  // Menu kelompok: Barang / Formasi / Status
  setupBag() {
    const inR = (u, r) => u.x >= r.x && u.x <= r.x + r.w && u.y >= r.y && u.y <= r.y + r.h;
    this.input.on('pointerdown', (p) => {
      const u = { x: p.x / 2, y: p.y / 2 };
      if (!this.busy && !this.leaving && !this.panel && inR(u, this.bagBtn)) this.openBag();
    });
    this.input.keyboard?.on('keydown', (e) => {
      if (!this.busy && !this.leaving && !this.panel && ['b', 'B', 'm', 'M'].includes(e.key)) this.openBag();
    });
  }

  async openBag() {
    this.busy = true;
    this.pad.setEnabled(false);
    this.tipT?.destroy();
    this.panel = new PartyMenu(this, this.U, this.party, this.flags, () => this.makeHud());
    await this.panel.open();
    this.panel = null;
    this.makeHud();
    this.autosave();
    this.busy = false;
    this.pad.setEnabled(true);
  }

  // Petunjuk sekali saja setelah pertarungan pertama
  tipHp() {
    if (!this.pos || this.muat || this.flags.tipHp) return;
    this.flags.tipHp = true;
    const t = (this.tipT = this.U(
      this.add
        .text(480, 330, 'HP tidak pulih dengan sendirinya.\nPakai Jamu lewat tombol Menu, atau istirahat di rumah Banyu / gubuk Empu Galih.', {
          fontFamily: HD_BODY, fontSize: '18px', fontStyle: '700', color: '#fff4d6', align: 'center', lineSpacing: 6, backgroundColor: 'rgba(10,14,30,0.78)', padding: { x: 18, y: 12 },
        })
        .setOrigin(0.5)
        .setResolution(2)
        .setDepth(170)
        .setAlpha(0),
    ));
    this.tweens.add({ targets: t, alpha: 1, duration: 500, delay: 700 });
    this.tweens.add({ targets: t, alpha: 0, duration: 600, delay: 8000, onComplete: () => t.destroy() });
  }

  // Muat gambar pertarungan diam-diam supaya pertarungan pertama tidak menunggu
  prefetchBattle() {
    const need = (k, url) => !this.textures.exists(k) && this.load.image(k, url);
    for (const z of Object.values(ZONES)) need(z.bg, `assets/latar/${z.bg}.webp`);
    for (const m of Object.values(MONSTERS)) need(m.img, `assets/tarung/${m.img}.webp`);
    for (const h of Object.values(HEROES)) {
      need(h.idle, `assets/tarung/${h.idle}.webp`);
      need(h.hit, `assets/tarung/${h.hit}.webp`);
    }
    if (this.load.list.size) this.load.start();
  }

  nearNode() {
    return this.nodes.some((n) => Phaser.Math.Distance.Between(this.px, this.py, n.at[0], n.at[1]) < n.r + SAFE);
  }

  // Monster muncul! Efek layar berputar lalu masuk ke pertarungan
  encounter() {
    this.leaving = true;
    this.pad.setEnabled(false);
    this.animate(false);
    const zone = zoneAt(this.px, this.py);
    const enemies = rollEncounter(zone, this.party, this.flags.bab ?? 1);
    const open = this.nodes.filter((n) => !this.locked(n));
    const home = open.reduce((a, b) => (Phaser.Math.Distance.Between(this.px, this.py, b.at[0], b.at[1]) < Phaser.Math.Distance.Between(this.px, this.py, a.at[0], a.at[1]) ? b : a));
    this.registry.set('encLeft', null);
    this.audio?.seq.play('sunyi');
    this.sfx((a, t) => {
      a.kendang(t, 'D', 1);
      a.gong(t + 0.02, 52, 0.7);
      a.whoosh(t + 0.05, 0.7, 0.9);
    });
    this.cam.flash(220, 255, 255, 255);
    this.cam.shake(300, 0.004);
    this.time.delayedCall(240, () => {
      this.cam.zoomTo(ZOOM * 2.6, 650, 'Cubic.easeIn');
      this.cam.rotateTo(0.9, false, 650, 'Cubic.easeIn');
      this.cam.fadeOut(600, 255, 255, 255);
      this.uiCam.fadeOut(600, 255, 255, 255);
    });
    this.cam.once('camerafadeoutcomplete', () =>
      this.scene.start('Battle', { zone, enemies, back: { at: home.id, pos: [this.px, this.py], dir: this.dir } }),
    );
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
    if ((this.flags.bab ?? 1) >= 2) {
      this.W(smokeHD(this, 300 * K, 235 * K, { freq: 110, s0: 0.3, s1: 1.8, alpha: 0.16, tint: [0x5a5254, 0x6e6466], advance: 5000, depth: 22 }));
    } else if (this.flags.tahap === 'serangan' || this.flags.tahap === 'abu') {
      this.W(glowHD(this, 300 * K, 250 * K, { scale: 3, alpha: 0.6, speed: 180, depth: 21 }));
      this.W(smokeHD(this, 300 * K, 235 * K, { freq: 45, s0: 0.35, s1: 2.4, alpha: 0.3, tint: [0x3a3236, 0x544a4c, 0x6e6466], advance: 5000, depth: 22 }));
    }
  }

  // Tempat terkunci? kunci bisa berupa teks tetap atau fungsi bendera -> teks/null
  locked(n) {
    return typeof n.kunci === 'function' ? n.kunci(this.flags) : n.kunci;
  }

  makeNodes() {
    this.nodes = DUNIA.nodes.filter((n) => !n.when || n.when(this.flags)).map((n) => {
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
    const target = this.flags.tandai ?? (this.flags.tahap === 'ikan' ? 'bengkel' : 'kalisari');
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
      const [ox, oy] = [this.px, this.py];
      if (this.free(nx, ny)) [this.px, this.py] = [nx, ny];
      else if (m.x && this.free(nx, this.py)) this.px = nx;
      else if (m.y && this.free(this.px, ny)) this.py = ny;
      // Hitung mundur pertemuan monster (hanya di alam liar)
      const moved = Math.hypot(this.px - ox, this.py - oy);
      if (moved > 0 && !this.nearNode()) {
        this.enc -= moved;
        this.registry.set('encLeft', this.enc);
        if (this.enc <= 0) return this.encounter();
      }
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
    this.pad.setLabel(this.near ? (this.locked(this.near) ? 'Periksa' : 'Masuk') : '');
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
    const lock = this.locked(n);
    if (lock) {
      this.busy = true;
      this.pad.setEnabled(false);
      await this.dialog.play([{ who: n.name, text: lock }]);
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
    this.cam.once('camerafadeoutcomplete', () => (n.singgah ? this.scene.start('Singgah', { place: n.singgah }) : this.scene.start('Field', { map: n.map, spawn: n.spawn ?? 'dariDunia' })));
  }

  sfx(fn) {
    const a = this.audio;
    if (a && a.ctx.state === 'running') fn(a, a.now);
  }
}
