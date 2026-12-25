// PETA JELAJAH: Banyu berjalan bebas di desa/tempat, bicara dengan warga, memeriksa benda.
// Dunia memakai koordinat piksel gambar peta (2048x1152). Kamera dunia di-zoom & mengikuti Banyu,
// kamera UI terpisah (960x540) untuk joystick, dialog, dan tulisan.
import { hdCamera, HD_BODY, HD_TITLE } from '../ui.js';
import { Dialog } from '../dialog.js';
import { softTextures, glintsHD, embersHD, glowHD, smokeHD, LINEAR } from '../fxhd.js';
import { Pad } from '../field/pad.js';
import { MAPS, SKALA_TOKOH } from '../field/maps.js';
import { CERITA } from '../field/cerita.js';
import { CERITA2 } from '../field/cerita2.js';
import { getFlags, loadFieldSprites, loadingText, Objective, placeBanner, teksturTanda } from '../field/common.js';
import { sasaranPeta } from '../field/arah.js';
import { getParty, restParty, joinParty, rollEncounter, HEROES } from '../battle/data.js';
import { PartyMenu, Shop, Forge, Choice } from '../field/panels.js';
import { saveGame } from '../save.js';

const MENU_BTN = { x: 846, y: 10, w: 104, h: 34 };

// Muat gambar (lukisan cerita) saat dibutuhkan saja
const TEX_PATH = (key) => (key === 'mahesa-badan' ? 'assets/tokoh/mahesa-badan.webp' : key.startsWith('intro-') || key.startsWith('tarung-') || key === 'kalisari-pagi' ? `assets/latar/${key}.webp` : null);
export function ensureTex(scene, key) {
  if (scene.textures.exists(key) || !TEX_PATH(key)) return Promise.resolve();
  return new Promise((res) => {
    scene.load.image(key, TEX_PATH(key));
    scene.load.once('complete', res);
    scene.load.start();
  });
}
const inR = (u, r) => u.x >= r.x && u.x <= r.x + r.w && u.y >= r.y && u.y <= r.y + r.h;

const ZOOM = 1.4;
const WALK = 165;
const RUN = 290;
const CH = 228; // tinggi sel sprite Banyu
const FRAME = { down: 0, up: 2, side: 4 };
const VEC = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] };
const FOLLOW_DY = 55;

export class FieldScene extends Phaser.Scene {
  constructor() {
    super('Field');
  }

  init(data) {
    this.mapId = data.map ?? 'kalisari';
    this.spawnId = data.spawn ?? 'awal';
    this.pos0 = data.pos ?? null; // posisi tersimpan (muat simpanan)
    this.dir0 = data.dir ?? null;
    this.bangun = !!data.bangun; // baru bangun setelah kalah
    this.def = MAPS[this.mapId];
  }

  preload() {
    hdCamera(this.cameras.main);
    if (!this.textures.exists(this.def.image)) this.load.image(this.def.image, this.def.file);
    loadFieldSprites(this);
    loadingText(this);
  }

  create() {
    this.flags = getFlags(this);
    this.flags.bab ??= 1;
    this.audio = this.registry.get('audio');
    this.busy = false;
    this.leaving = false;
    this.fired = new Set();
    this.party = getParty(this);
    softTextures(this);

    const [W, H] = this.def.size;
    this.cam = this.cameras.main;
    this.cam.setZoom(ZOOM).setBounds(0, 0, W, H).setBackgroundColor('#000000');
    this.uiCam = hdCamera(this.cameras.add(0, 0, 1920, 1080));
    this.worldL = this.add.layer();
    this.uiL = this.add.layer();
    this.cam.ignore(this.uiL);
    this.uiCam.ignore(this.worldL);
    this.W = (o) => (this.worldL.add(o), o);
    this.U = (o) => (this.uiL.add(o), o);

    // Peta
    this.textures.get(this.def.image).setFilter(LINEAR());
    this.W(this.add.image(0, 0, this.def.image).setOrigin(0).setDepth(-10));
    const poly = (p) => new Phaser.Geom.Polygon(p.flat());
    this.walkPolys = this.def.walk.map(poly);
    this.blockPolys = this.def.blocks.map(poly);

    this.makeFx();
    this.makeNpcs();
    this.makePlayer();

    // UI
    this.dialog = new Dialog(this, 300);
    this.U(this.dialog.root);
    this.pad = new Pad(this, this.U);
    this.pad.onAction = () => this.action();
    this.goal = new Objective(this, this.U);
    placeBanner(this, this.U, this.def.name);
    this.tutorial();
    this.makeMenuButton();
    this.makeArah();
    this.enc = 500 + Math.random() * 500;

    // Setelah pertarungan cerita / pertemuan monster: kamera & musik kembali
    const onWake = () => {
      this.cam.resetFX();
      this.uiCam.resetFX();
      this.cam.fadeIn(400, 0, 0, 0);
      this.uiCam.fadeIn(400, 0, 0, 0);
      this.audio?.seq.play(this.def.music(this.flags));
    };
    this.events.on('wake', onWake);
    this.events.once('shutdown', () => this.events.off('wake', onWake));

    this.audio?.seq.play(this.def.music(this.flags));
    this.cam.fadeIn(500, 0, 0, 0);
    this.time.delayedCall(300, () => this.autosave());
    this.time.delayedCall(550, () => this.runScript(this.bangun ? 'umum.bangun' : `${this.mapId}.masuk`));
  }

  autosave() {
    if (this.leaving || !this.sys.isActive()) return false;
    return saveGame(this, { scene: 'Field', map: this.mapId, pos: [Math.round(this.px), Math.round(this.py)], dir: this.dir });
  }

  // Tombol Menu (Barang / Formasi / Status) di pojok kanan atas
  makeMenuButton() {
    const b = MENU_BTN;
    const g = this.U(this.add.graphics().setDepth(150));
    g.fillStyle(0x1c2a4c, 0.85).fillRoundedRect(b.x, b.y, b.w, b.h, 8).lineStyle(1.5, 0xf0d08a, 0.75).strokeRoundedRect(b.x, b.y, b.w, b.h, 8);
    this.U(this.add.text(b.x + b.w / 2, b.y + b.h / 2, 'Menu', { fontFamily: HD_BODY, fontSize: '15px', fontStyle: '800', color: '#f6f0e2' }).setOrigin(0.5).setResolution(2).setDepth(151));
    this.menuParts = [g];
    this.input.on('pointerdown', (p) => {
      if (this.busy || this.leaving || this.panel) return;
      if (inR({ x: p.x / 2, y: p.y / 2 }, b)) this.openMenu();
    });
    this.input.keyboard?.on('keydown', (e) => {
      if (['m', 'M', 'b', 'B'].includes(e.key) && !this.busy && !this.leaving && !this.panel) this.openMenu();
    });
  }

  async openPanel(panel) {
    const wasBusy = this.busy;
    this.busy = true;
    this.pad.setEnabled(false);
    this.panel = panel;
    const v = await panel.open();
    this.panel = null;
    if (!wasBusy && !this.leaving) {
      this.busy = false;
      this.pad.setEnabled(true);
    }
    return v;
  }

  openMenu() {
    return this.openPanel(new PartyMenu(this, this.U, this.party, this.flags, () => this.autosave()));
  }

  shop(title, stock, kali = 1) {
    return this.openPanel(new Shop(this, this.U, this.party, { title, stock, kali }));
  }

  forge() {
    return this.openPanel(new Forge(this, this.U, this.party, this.flags.bab ?? 1, null, this.flags.besiEmas ? 1 : 0));
  }

  // Pilihan cerita. Mengembalikan nomor pilihan (0, 1, ...)
  choose(question, options) {
    return this.openPanel(new Choice(this, this.U, question, options));
  }

  // ---------------- pembuatan objek ----------------
  makeFx() {
    const f = this.flags;
    const K = 1.024;
    if (this.mapId === 'kalisari') {
      this.W(glintsHD(this, 0, 10, 2048, 220, { freq: 20, w: 0.3, h: 0.07 }));
      if ((f.bab ?? 1) >= 2) {
        // Desa yang sudah ditinggalkan: abu kelabu dan asap tipis sisa kebakaran
        this.W(this.add.rectangle(1024, 576, 2048, 1152, 0x9a9aa4, 0.3).setBlendMode('MULTIPLY').setDepth(1999));
        for (const [x, y] of [[455, 285], [1510, 290], [560, 600]]) {
          this.W(this.add.particles(x * K, y * K - 30, 'soft-dot', { x: { min: -20, max: 20 }, lifespan: 6000, speedY: { min: -30, max: -18 }, speedX: { min: -14, max: -4 }, scale: { start: 0.4, end: 2.6 }, alpha: { start: 0.18, end: 0 }, tint: [0x5a5254, 0x6e6466], frequency: 160, advance: 5000 }).setDepth(2005));
        }
      } else if (f.tahap === 'serangan' || f.tahap === 'abu') {
        // Malam setelah serangan: gelap kebiruan, sisa api masih menyala
        if (f.tahap === 'abu') this.W(this.add.rectangle(1024, 576, 2048, 1152, 0x0a1030, 0.45).setDepth(1998));
        // Desa terbakar: asap hitam, cahaya api, bara, warna merah
        for (const [x, y] of [[455, 285], [1510, 290], [560, 600]]) {
          this.fire(x * K, y * K);
        }
        this.W(embersHD(this, { x0: 0, x1: 2048, y0: 1100, y1: 1160, freq: 40, speed: 2.2, size: 0.1, depth: 2002 }));
        const tint = this.W(this.add.rectangle(1024, 576, 2048, 1152, 0xff5a2a, 0.22).setBlendMode('MULTIPLY').setDepth(1999));
        this.tweens.add({ targets: tint, fillAlpha: 0.3, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      }
    }
    if (this.mapId === 'rempah') this.W(glintsHD(this, 0, 990, 2048, 1150, { freq: 24, w: 0.3, h: 0.07 }));
    if (this.mapId === 'pura') {
      this.W(glintsHD(this, 0, 1010, 2048, 1150, { freq: 24, w: 0.3, h: 0.07 }));
      this.W(glintsHD(this, 1400, 650, 1720, 800, { freq: 60, w: 0.12, h: 0.04 })); // kolam suci
      // Kabut tipis yang melayang pelan
      this.W(this.add.particles(0, 0, 'soft-dot', { x: { min: -100, max: 2100 }, y: { min: 120, max: 900 }, lifespan: 9000, speedX: { min: 6, max: 18 }, scale: { start: 3, end: 6 }, alpha: { start: 0, end: 0.1, ease: 'Sine.easeInOut' }, tint: 0xf2f4ee, frequency: 260, advance: 9000 }).setDepth(2004));
    }
    if (this.mapId === 'kawah' && !f.tamat) {
      // Lahar kawah menyala, bara beterbangan, asap dari celah belerang
      this.W(glowHD(this, 1027, 120, { scale: 9, alpha: 0.4, tint: 0xff6a20, speed: 900, flicker: 0.7, depth: 2000 }));
      this.W(embersHD(this, { x0: 780, x1: 1280, y0: 60, y1: 200, freq: 45, speed: 2, size: 0.1, depth: 2002 }));
      for (const [x, y] of [[1540, 290], [1667, 470]]) this.W(smokeHD(this, x, y, { tint: [0x9a9090, 0xb8b0aa, 0xd0c8c0], alpha: 0.22, freq: 120, advance: 5000, depth: 2003 }));
      const tint = this.W(this.add.rectangle(1024, 576, 2048, 1152, 0xff7a3a, 0.1).setBlendMode('MULTIPLY').setDepth(1999));
      this.tweens.add({ targets: tint, fillAlpha: 0.16, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
    if (this.mapId === 'bengkel') {
      this.W(glowHD(this, 1000 * K, 600 * K, { scale: 3.2, alpha: 0.55, speed: 160, flicker: 0.6, depth: 2000 }));
      this.W(embersHD(this, { x0: 960 * K, x1: 1040 * K, y0: 580 * K, y1: 610 * K, freq: 120, speed: 0.9, size: 0.06, depth: 2001 }));
      // Cahaya matahari menembus pepohonan
      for (const [x, y, s] of [[1100, 250, 6], [620, 640, 7], [1500, 900, 5]]) {
        const g = this.W(this.add.image(x * K, y * K, 'soft-dot').setTint(0xfff0c0).setBlendMode('ADD').setScale(s).setAlpha(0.12).setDepth(1998));
        this.tweens.add({ targets: g, alpha: 0.05, duration: 2600 + Math.random() * 1500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      }
      if (f.tahap === 'serangan') {
        const tint = this.W(this.add.rectangle(1024, 576, 2048, 1152, 0xff7a3a, 0.12).setBlendMode('MULTIPLY').setDepth(1999));
        this.tweens.add({ targets: tint, fillAlpha: 0.18, duration: 1200, yoyo: true, repeat: -1 });
      }
    }
  }

  // Api kecil di atap rumah: cahaya, lidah api, bara, asap
  fire(x, y) {
    this.W(glowHD(this, x, y, { scale: 4, alpha: 0.4, tint: 0xff6a20, speed: 140, flicker: 0.5, depth: 2003 }));
    this.W(
      this.add
        .particles(x, y, 'soft-dot', {
          x: { min: -34, max: 34 },
          y: { min: -6, max: 6 },
          lifespan: { min: 380, max: 700 },
          speedY: { min: -150, max: -70 },
          speedX: { min: -12, max: 12 },
          scale: { start: 0.42, end: 0.04 },
          alpha: { start: 0.7, end: 0 },
          tint: [0xffc050, 0xff7a20, 0xe04a10],
          blendMode: 'ADD',
          frequency: 34,
        })
        .setDepth(2004),
    );
    this.W(
      this.add
        .particles(x, y - 40, 'soft-dot', {
          x: { min: -26, max: 26 },
          lifespan: 6500,
          speedY: { min: -46, max: -28 },
          speedX: { min: -22, max: -6 },
          scale: { start: 0.5, end: 3.4 },
          alpha: { start: 0.3, end: 0 },
          tint: [0x3a3236, 0x544a4c, 0x6e6466],
          frequency: 70,
          advance: 6000,
        })
        .setDepth(2005),
    );
    this.W(embersHD(this, { x0: x - 40, x1: x + 40, y0: y - 10, y1: y + 10, freq: 90, speed: 1.6, size: 0.07, depth: 2006 }));
  }

  makeNpcs() {
    for (const n of this.npcs ?? []) {
      n.breath?.stop();
      n.img.destroy();
      n.sh.destroy();
    }
    this.npcs = [];
    for (const n of this.def.npcs) {
      if (n.when && !n.when(this.flags)) continue;
      if (!this.textures.exists(n.sprite)) continue;
      this.textures.get(n.sprite).setFilter(LINEAR());
      const [x, y] = n.at;
      const sh = this.W(this.add.image(x, y, 'soft-shadow').setDisplaySize(70, 18).setDepth(1));
      const img = this.W(this.add.image(x, y, n.sprite).setOrigin(0.5, 1).setScale(SKALA_TOKOH).setDepth(y).setFlipX(!!n.flip));
      const breath = this.tweens.add({ targets: img, scaleY: SKALA_TOKOH * 1.012, duration: 1500 + Math.random() * 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.npcs.push({ ...n, x, y, img, sh, breath, pi: 1, t: 0 });
    }
  }

  makePlayer() {
    this.textures.get('banyu-jalan').setFilter(LINEAR());
    const sp = this.def.spawns[this.spawnId] ?? Object.values(this.def.spawns)[0];
    [this.px, this.py] = this.pos0 ?? sp.at;
    this.dir = this.dir0 ?? sp.dir;
    this.walkT = 0;
    this.pShadow = this.W(this.add.image(this.px, this.py, 'soft-shadow').setDisplaySize(70, 18).setDepth(1));
    this.player = this.W(this.add.sprite(this.px, this.py, 'banyu-jalan', FRAME[sp.dir] ?? 0).setOrigin(0.5, (CH - 4) / CH).setScale(SKALA_TOKOH));
    this.dust = this.W(
      this.add
        .particles(0, 0, 'soft-dot', {
          lifespan: 450,
          speedY: { min: -20, max: -6 },
          speedX: { min: -16, max: 16 },
          scale: { start: 0.35, end: 0.8 },
          alpha: { start: 0.35, end: 0 },
          tint: 0xe9dcb8,
          emitting: false,
        })
        .setDepth(2),
    );
    this.cam.startFollow(this.player, true, 0.12, 0.12, 0, FOLLOW_DY);
  }

  tutorial() {
    if (this.flags.tutor) return;
    this.flags.tutor = true;
    const touch = this.sys.game.device.input.touch;
    const msg = touch
      ? 'Geser jempol di sisi kiri layar untuk berjalan (dorong penuh = lari).\nTekan tombol A untuk bicara atau memeriksa.'
      : 'Panah / WASD: berjalan   ·   Shift: lari   ·   Z / Spasi: bicara & periksa';
    const t = this.U(
      this.add
        .text(480, 330, msg, { fontFamily: HD_BODY, fontSize: '19px', fontStyle: '700', color: '#fff4d6', align: 'center', lineSpacing: 6, backgroundColor: 'rgba(10,14,30,0.7)', padding: { x: 18, y: 12 } })
        .setOrigin(0.5)
        .setResolution(2)
        .setDepth(170)
        .setAlpha(0),
    );
    this.tweens.add({ targets: t, alpha: 1, duration: 500, delay: 1200 });
    this.tweens.add({ targets: t, alpha: 0, duration: 600, delay: 8000, onComplete: () => t.destroy() });
  }

  // Penanda tujuan cerita: segitiga emas di atas sasaran, atau panah di tepi layar
  makeArah() {
    teksturTanda(this);
    this.tanda = this.U(this.add.image(0, 0, 'tanda').setScale(0.55).setDepth(140).setVisible(false));
    this.panah = this.U(this.add.image(0, 0, 'tanda').setScale(0.6).setDepth(140).setVisible(false).setAlpha(0.92));
    this.panahT = this.U(
      this.add
        .text(0, 0, '', { fontFamily: HD_BODY, fontSize: '13px', fontStyle: '800', color: '#ffe7a8', align: 'center' })
        .setOrigin(0.5)
        .setResolution(2)
        .setShadow(0, 2, 'rgba(0,0,0,0.9)', 3, false, true)
        .setDepth(140)
        .setVisible(false),
    );
  }

  // Titik sasaran di peta (koordinat dunia) + namanya, atau null
  arah() {
    const sg = sasaranPeta(this.mapId, this.flags);
    if (!sg) return null;
    const ok = (o) => !o.when || o.when(this.flags);
    let at = null;
    if (sg.spot) {
      const s = this.def.spots.find((x) => x.id === sg.spot && ok(x));
      if (s) at = [s.at[0], Math.max(40, s.at[1] - 60)];
    } else if (sg.npc) {
      const n = this.npcs.find((x) => x.id === sg.npc && x.img.visible && x.img.alpha > 0.5);
      if (n) at = [n.x, n.img.y - n.img.displayHeight - 10];
    } else if (sg.zona) {
      const t = this.def.triggers.find((x) => x.id === sg.zona);
      if (t && !this.fired.has(t.id) && ok(t)) at = [t.rect[0] + t.rect[2] / 2, t.rect[1] + t.rect[3] / 2];
    } else if (sg.keluar) {
      const e = this.def.exits.find(ok);
      if (e) at = [e.rect[0] + e.rect[2] / 2, e.rect[1] - 20];
    }
    return at ? { at, nama: sg.nama } : null;
  }

  updateArah(time) {
    const tj = this.busy || this.leaving || this.panel ? null : this.arah();
    if (!tj) {
      this.tanda.setVisible(false);
      this.panah.setVisible(false);
      this.panahT.setVisible(false);
      return;
    }
    const v = this.cam.worldView;
    const ux = ((tj.at[0] - v.x) * ZOOM) / 2;
    const uy = ((tj.at[1] - v.y) * ZOOM) / 2 - 14 - Math.abs(Math.sin(time / 260)) * 7;
    const onScreen = ux > 24 && ux < 936 && uy > 24 && uy < 516;
    this.tanda.setVisible(onScreen).setPosition(ux, uy);
    this.panah.setVisible(!onScreen);
    this.panahT.setVisible(!onScreen);
    if (onScreen) return;
    const cx = 480;
    const cy = 280;
    const a = Math.atan2(uy - cy, ux - cx);
    const px = cx + Math.cos(a) * 400;
    const py = cy + Math.sin(a) * 205;
    this.panah.setPosition(px, py).setRotation(a - Math.PI / 2);
    this.panahT.setPosition(px - Math.cos(a) * 46, py - Math.sin(a) * 30).setText(tj.nama);
  }

  // ---------------- tabrakan ----------------
  inside(polys, x, y) {
    for (const p of polys) if (Phaser.Geom.Polygon.Contains(p, x, y)) return true;
    return false;
  }

  free(x, y, self = null) {
    for (const [ox, oy] of [[-16, 0], [16, 0], [0, -7], [0, 6]]) {
      if (!this.inside(this.walkPolys, x + ox, y + oy)) return false;
      if (this.inside(this.blockPolys, x + ox, y + oy)) return false;
    }
    for (const n of this.npcs) {
      if (n === self || !n.img.visible) continue;
      if (((x - n.x) / 40) ** 2 + ((y - n.y) / 20) ** 2 < 1) return false;
    }
    if (self && ((x - this.px) / 40) ** 2 + ((y - this.py) / 20) ** 2 < 1) return false;
    return true;
  }

  // ---------------- tiap frame ----------------
  update(time, dt) {
    dt = Math.min(dt, 50);
    this.updateNpcs(dt);
    this.updateArah(time);
    if (this.busy || this.leaving) {
      this.animate(false, false);
      return;
    }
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
      this.walkT += dt * (m.run ? 1.55 : 1);
      if (m.run && Math.floor(time / 110) !== this.lastDust) {
        this.lastDust = Math.floor(time / 110);
        this.dust.emitParticleAt(this.px, this.py - 4, 1);
      }
    } else this.walkT = 0;
    this.animate(moving, m.run);
    this.findTarget();
    if (moving) {
      // Pertemuan monster di peta jelajah tertentu (hutan, benteng, padang)
      const E = this.def.encounter;
      if (E && (!E.when || E.when(this.flags))) {
        this.enc -= ((m.run ? RUN : WALK) * dt) / 1000;
        if (this.enc <= 0) return this.randomBattle();
      }
      this.checkZones();
    }
  }

  async randomBattle() {
    this.enc = 600 + Math.random() * 700;
    const zone = this.def.encounter.zone;
    const enemies = rollEncounter(zone, this.party, this.flags.bab ?? 1);
    this.busy = true;
    this.pad.setEnabled(false);
    await this.battle({ zone, enemies, random: true });
    this.busy = false;
    this.pad.setEnabled(true);
    this.autosave();
  }

  // Masuk pertarungan tanpa meninggalkan peta: peta ditidurkan, lalu dibangunkan lagi.
  // Mengembalikan 'menang' | 'kalah' | 'kabur' | 'cerita'
  battle(o) {
    return new Promise((res) => {
      this.audio?.seq.play('sunyi');
      this.sfx((a, t) => {
        a.kendang(t, 'D', 1);
        a.gong(t + 0.02, 52, 0.7);
        a.whoosh(t + 0.05, 0.7, 0.9);
      });
      this.cam.flash(200, 255, 255, 255);
      this.cam.shake(260, 0.004);
      this.time.delayedCall(220, () => {
        this.cam.fadeOut(450, 255, 255, 255);
        this.uiCam.fadeOut(450, 255, 255, 255);
      });
      this.cam.once('camerafadeoutcomplete', () => {
        this.game.events.once('battle-end', (r) => res(r));
        this.scene.sleep();
        this.scene.launch('Battle', { ...o, story: this.scene.key });
      });
    });
  }

  animate(moving) {
    const side = this.dir === 'left' || this.dir === 'right';
    const base = side ? FRAME.side : FRAME[this.dir];
    const step = moving ? Math.floor(this.walkT / 150) % 4 : 0;
    const stride = step % 2 === 1;
    this.player.setFrame(base + (stride ? 1 : 0));
    this.player.setFlipX(side ? this.dir === 'left' : step === 3);
    this.player.setPosition(this.px, this.py - (stride ? 3 : 0)).setDepth(this.py);
    this.pShadow.setPosition(this.px, this.py);
  }

  updateNpcs(dt) {
    for (const n of this.npcs) {
      if (!n.path || !n.img.visible) continue;
      const near = Phaser.Math.Distance.Between(n.x, n.y, this.px, this.py) < 110;
      if (this.busy || near) {
        n.img.y = n.y;
        continue;
      }
      const [tx, ty] = n.path[n.pi];
      const d = Phaser.Math.Distance.Between(n.x, n.y, tx, ty);
      if (d < 4) {
        n.pi = (n.pi + 1) % n.path.length;
        continue;
      }
      const s = Math.min(d, (70 * dt) / 1000);
      const nx = n.x + ((tx - n.x) / d) * s;
      const ny = n.y + ((ty - n.y) / d) * s;
      if (!this.free(nx, ny, n)) continue;
      n.x = nx;
      n.y = ny;
      n.t += dt;
      n.img.setFlipX(tx < n.x);
      n.img.setPosition(n.x, n.y - Math.abs(Math.sin(n.t / 110)) * 4).setDepth(n.y);
      n.sh.setPosition(n.x, n.y);
    }
  }

  // Siapa/apa yang ada di depan Banyu
  findTarget() {
    const [vx, vy] = VEC[this.dir];
    const fx = this.px + vx * 55;
    const fy = this.py + vy * 45;
    let best = null;
    let bd = 1e9;
    for (const n of this.npcs) {
      if (!n.img.visible) continue;
      const d = Math.min(Phaser.Math.Distance.Between(fx, fy, n.x, n.y), Phaser.Math.Distance.Between(this.px, this.py, n.x, n.y) + 25);
      if (d < 95 && d < bd) [best, bd] = [n, d];
    }
    if (!best) {
      for (const s of this.def.spots) {
        if (s.when && !s.when(this.flags)) continue;
        const d = Phaser.Math.Distance.Between(fx, fy, s.at[0], s.at[1]);
        if (d < s.r && d < bd) [best, bd] = [s, d];
      }
    }
    this.target = best;
    this.pad.setLabel(best ? (best.img ? 'Bicara' : (typeof best.label === 'function' ? best.label(this.flags) : best.label) ?? 'Periksa') : '');
  }

  checkZones() {
    const hit = (r) => this.px > r[0] && this.px < r[0] + r[2] && this.py > r[1] && this.py < r[1] + r[3];
    for (const e of this.def.exits) {
      if (!hit(e.rect)) continue;
      if (e.when && !e.when(this.flags)) {
        if (e.script) {
          // Belum boleh lewat: mundur sedikit lalu jalankan naskah penjelasan
          this.py -= 30;
          return this.runScript(e.script);
        }
        continue;
      }
      return this.leave(e.to, e);
    }
    for (const t of this.def.triggers) {
      if (this.fired.has(t.id) || (t.when && !t.when(this.flags)) || !hit(t.rect)) continue;
      this.fired.add(t.id);
      this.runScript(`${this.mapId}.${t.id}`);
    }
  }

  // ---------------- aksi & cerita ----------------
  action() {
    if (this.busy || this.leaving || !this.target) return;
    const t = this.target;
    if (t.img) {
      // Banyu menoleh ke lawan bicara, lawan bicara sedikit melompat
      const dx = t.x - this.px;
      const dy = t.y - this.py;
      this.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
      this.animate(false);
      this.tweens.add({ targets: t.img, y: t.img.y - 8, duration: 110, yoyo: true, ease: 'Quad.easeOut' });
    }
    this.runScript(`${this.mapId}.${t.id}`);
  }

  async runScript(key) {
    const fn = CERITA2[key] ?? CERITA[key];
    if (!fn || this.busy) return;
    this.busy = true;
    this.pad.setEnabled(false);
    try {
      await fn(this);
    } finally {
      if (!this.leaving && this.sys.isActive()) {
        this.busy = false;
        this.pad.setEnabled(true);
        this.autosave();
      }
    }
  }

  wait(ms) {
    return new Promise((r) => this.time.delayedCall(ms, r));
  }

  sfx(fn) {
    const a = this.audio;
    if (a && a.ctx.state === 'running') fn(a, a.now);
  }

  async say(lines) {
    await this.dialog.play(lines);
    this.dialog.hide();
  }

  // Istirahat: HP & Tenaga semua anggota pulih
  async rest() {
    restParty(getParty(this));
    this.flags.restAt = this.mapId; // kalau kalah, bangun di sini
    this.sfx((a, t) => a.shimmer(t, 0.8));
    this.cam.flash(500, 255, 244, 214);
    await this.wait(500);
    this.autosave();
    await this.say([{ text: 'HP dan Tenaga semua anggota kelompok pulih sepenuhnya. Perjalanan tersimpan.' }]);
  }

  objective(str) {
    this.flags.tujuan = str;
    this.goal.set(str);
    this.goal.pulse();
  }

  hideNpc(id) {
    for (const n of this.npcs) {
      if (n.id !== id) continue;
      this.tweens.add({ targets: [n.img, n.sh], alpha: 0, duration: 500, onComplete: () => (n.img.setVisible(false), n.sh.setVisible(false)) });
    }
  }

  // Anggota baru bergabung + pemberitahuan "X bergabung!"
  async join(id, minLv = 1) {
    const h = HEROES[id];
    if (id === 'galih') this.flags.galih = true;
    joinParty(this.party, id, minLv);
    this.flags.party = [...new Set([...(this.flags.party ?? ['Banyu']), h.name])];
    this.sfx((a, t) => {
      a.gong(t + 0.02, 48, 0.9);
      a.bonang(t + 0.1, 660, 0.4);
      a.bonang(t + 0.3, 880, 0.4);
    });
    const c = this.U(this.add.container(480, 200).setDepth(250).setAlpha(0));
    const bg = this.add.rectangle(0, 0, 470, 132, 0x0a0e1e, 0.9).setStrokeStyle(2, 0xf0d08a, 0.9);
    const fbg = this.add.rectangle(-170, 0, 104, 104, 0x2a3a62);
    const pic = this.add.image(-170, 0, h.face);
    pic.setScale(104 / pic.width).setCrop(0, 0, pic.width, pic.height);
    const fr = this.add.rectangle(-170, 0, 104, 104).setStrokeStyle(2, 0xf0d08a);
    const t1 = this.add.text(-100, -22, h.name.toUpperCase(), { fontFamily: HD_TITLE, fontSize: h.name.length > 11 ? '23px' : '28px', fontStyle: '700', color: '#f0d08a' }).setOrigin(0, 0.5).setResolution(2);
    const t2 = this.add.text(-100, 20, 'bergabung dengan kelompok!', { fontFamily: HD_BODY, fontSize: '20px', fontStyle: '700', color: '#f6f0e2' }).setOrigin(0, 0.5).setResolution(2);
    c.add([bg, fbg, pic, fr, t1, t2]);
    c.setScale(0.9);
    this.tweens.add({ targets: c, alpha: 1, scale: 1, duration: 350, ease: 'Back.easeOut' });
    await this.wait(2600);
    this.tweens.add({ targets: c, alpha: 0, duration: 400, onComplete: () => c.destroy() });
    await this.wait(400);
  }

  // Lukisan layar penuh di belakang kotak dialog (adegan cerita)
  async picture(key, ms = 700) {
    this.hidePicture(0);
    await ensureTex(this, key);
    if (!this.textures.exists(key)) return;
    this.textures.get(key).setFilter(LINEAR());
    const img = this.U(this.add.image(480, 270, key).setDisplaySize(960, 540).setDepth(90).setAlpha(0));
    this.pic = img;
    this.tweens.add({ targets: img, alpha: 1, duration: ms });
    await this.wait(ms);
  }

  async hidePicture(ms = 600) {
    const img = this.pic;
    this.pic = null;
    if (!img) return;
    if (!ms) return img.destroy();
    this.tweens.add({ targets: img, alpha: 0, duration: ms, onComplete: () => img.destroy() });
    await this.wait(ms);
  }

  // Layar judul bab baru
  async chapterCard(n, title) {
    this.flags.bab = n;
    const shade = this.U(this.add.rectangle(480, 270, 960, 540, 0x000000, 0).setDepth(380));
    this.tweens.add({ targets: shade, fillAlpha: 1, duration: 700 });
    await this.wait(800);
    this.sfx((a, t) => a.gong(t, 44, 1));
    const t1 = this.U(this.add.text(480, 226, `BAB ${n}`, { fontFamily: HD_TITLE, fontSize: '30px', fontStyle: '700', color: '#d9b26a' }).setOrigin(0.5).setResolution(2).setLetterSpacing(8).setDepth(381).setAlpha(0));
    const t2 = this.U(this.add.text(480, 284, title, { fontFamily: HD_TITLE, fontSize: '44px', fontStyle: '700', color: '#fff1c8' }).setOrigin(0.5).setResolution(2).setDepth(381).setAlpha(0));
    const line = this.U(this.add.rectangle(480, 322, 360, 2, 0xd9b26a, 0.9).setDepth(381).setScale(0, 1));
    this.tweens.add({ targets: [t1, t2], alpha: 1, duration: 900 });
    this.tweens.add({ targets: line, scaleX: 1, duration: 1100, ease: 'Cubic.easeOut' });
    await this.wait(3200);
    this.tweens.add({ targets: [t1, t2, line, shade], alpha: 0, duration: 800, onComplete: () => [t1, t2, line, shade].forEach((o) => o.destroy()) });
    await this.wait(800);
  }

  // Pindah peta dari dalam naskah cerita
  goto(map, spawn, extra = {}) {
    this.leaving = true;
    this.pad.setEnabled(false);
    this.cam.fadeOut(600, 0, 0, 0);
    this.uiCam.fadeOut(600, 0, 0, 0);
    this.cam.once('camerafadeoutcomplete', () => {
      if (map === 'dunia') this.scene.start('World', { at: spawn });
      else if (map === 'laut') this.scene.start('World', { at: spawn ?? this.mapId, naik: true });
      else if (map === 'judul') this.scene.start('Title');
      else this.scene.start('Field', { map, spawn, ...extra });
    });
    return new Promise(() => {}); // naskah berhenti di sini
  }

  // Tokoh NPC berjalan ke titik tertentu (adegan)
  async npcWalk(id, x, y, ms = 900) {
    const n = this.npcs.find((v) => v.id === id && v.img.visible);
    if (!n) return;
    n.img.setFlipX(x < n.x);
    this.tweens.add({ targets: [n.img], x, y, duration: ms });
    this.tweens.add({ targets: [n.sh], x, y, duration: ms });
    await this.wait(ms);
    n.x = x;
    n.y = y;
    n.img.setDepth(y);
  }

  leave(to, e = {}) {
    if (this.leaving) return;
    this.leaving = true;
    this.pad.setEnabled(false);
    this.cam.fadeOut(400, 0, 0, 0);
    this.cam.once('camerafadeoutcomplete', () => {
      if (to === 'laut') this.scene.start('World', { at: this.mapId, naik: true });
      else if (e.map) this.scene.start('Field', { map: e.map, spawn: e.spawn });
      else this.scene.start('World', { at: to });
    });
  }

  // Akhir bagian cerita yang sudah dibuat
  async endChapter(msg) {
    this.leaving = true;
    this.pad.setEnabled(false);
    this.cam.fadeOut(1200, 0, 0, 0);
    this.audio?.seq.play('sunyi');
    await this.wait(1300);
    const shade = this.U(this.add.rectangle(480, 270, 960, 540, 0x000000).setDepth(400));
    const t = this.U(this.add.text(480, 250, 'Bersambung...', { fontFamily: HD_TITLE, fontSize: '40px', fontStyle: '700', color: '#e9d8b8' }).setOrigin(0.5).setResolution(2).setDepth(401).setAlpha(0));
    const t2 = this.U(this.add.text(480, 305, msg, { fontFamily: HD_BODY, fontSize: '18px', color: '#bfb6a0', align: 'center', wordWrap: { width: 760 } }).setOrigin(0.5).setResolution(2).setDepth(401).setAlpha(0));
    shade.setVisible(true);
    this.tweens.add({ targets: [t, t2], alpha: 1, duration: 1000 });
    await this.wait(4200);
    this.tweens.add({ targets: [t, t2], alpha: 0, duration: 800 });
    await this.wait(900);
    this.scene.start('Title');
  }
}
