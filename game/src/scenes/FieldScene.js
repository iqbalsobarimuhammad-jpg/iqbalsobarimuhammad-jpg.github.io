// PETA JELAJAH: Banyu berjalan bebas di desa/tempat, bicara dengan warga, memeriksa benda.
// Dunia memakai koordinat piksel gambar peta (2048x1152). Kamera dunia di-zoom & mengikuti Banyu,
// kamera UI terpisah (960x540) untuk joystick, dialog, dan tulisan.
import { hdCamera, HD_BODY, HD_TITLE } from '../ui.js';
import { Dialog } from '../dialog.js';
import { softTextures, glintsHD, embersHD, glowHD, LINEAR } from '../fxhd.js';
import { Pad } from '../field/pad.js';
import { MAPS, SKALA_TOKOH } from '../field/maps.js';
import { CERITA } from '../field/cerita.js';
import { getFlags, loadFieldSprites, loadingText, Objective, placeBanner } from '../field/common.js';
import { getParty, restParty } from '../battle/data.js';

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
    this.audio = this.registry.get('audio');
    this.busy = false;
    this.leaving = false;
    this.fired = new Set();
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

    this.audio?.seq.play(this.def.music(this.flags));
    this.cam.fadeIn(500, 0, 0, 0);
    this.time.delayedCall(550, () => this.runScript(this.bangun ? 'umum.bangun' : `${this.mapId}.masuk`));
  }

  // ---------------- pembuatan objek ----------------
  makeFx() {
    const f = this.flags;
    const K = 1.024;
    if (this.mapId === 'kalisari') {
      this.W(glintsHD(this, 0, 10, 2048, 220, { freq: 20, w: 0.3, h: 0.07 }));
      if (f.tahap === 'serangan') {
        // Desa terbakar: asap hitam, cahaya api, bara, warna merah
        for (const [x, y] of [[455, 285], [1510, 290], [560, 600]]) {
          this.fire(x * K, y * K);
        }
        this.W(embersHD(this, { x0: 0, x1: 2048, y0: 1100, y1: 1160, freq: 40, speed: 2.2, size: 0.1, depth: 2002 }));
        const tint = this.W(this.add.rectangle(1024, 576, 2048, 1152, 0xff5a2a, 0.22).setBlendMode('MULTIPLY').setDepth(1999));
        this.tweens.add({ targets: tint, fillAlpha: 0.3, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      }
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
    this.npcs = [];
    for (const n of this.def.npcs) {
      if (n.when && !n.when(this.flags)) continue;
      this.textures.get(n.sprite).setFilter(LINEAR());
      const [x, y] = n.at;
      const sh = this.W(this.add.image(x, y, 'soft-shadow').setDisplaySize(70, 18).setDepth(1));
      const img = this.W(this.add.image(x, y, n.sprite).setOrigin(0.5, 1).setScale(SKALA_TOKOH).setDepth(y));
      const breath = this.tweens.add({ targets: img, scaleY: SKALA_TOKOH * 1.012, duration: 1500 + Math.random() * 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.npcs.push({ ...n, x, y, img, sh, breath, pi: 1, t: 0 });
    }
  }

  makePlayer() {
    this.textures.get('banyu-jalan').setFilter(LINEAR());
    const sp = this.def.spawns[this.spawnId] ?? Object.values(this.def.spawns)[0];
    [this.px, this.py] = sp.at;
    this.dir = sp.dir;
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
    if (moving) this.checkZones();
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
        const d = Phaser.Math.Distance.Between(fx, fy, s.at[0], s.at[1]);
        if (d < s.r && d < bd) [best, bd] = [s, d];
      }
    }
    this.target = best;
    this.pad.setLabel(best ? (best.img ? 'Bicara' : best.label ?? 'Periksa') : '');
  }

  checkZones() {
    const hit = (r) => this.px > r[0] && this.px < r[0] + r[2] && this.py > r[1] && this.py < r[1] + r[3];
    for (const e of this.def.exits) if (hit(e.rect)) return this.leave(e.to);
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
    const fn = CERITA[key];
    if (!fn || this.busy) return;
    this.busy = true;
    this.pad.setEnabled(false);
    try {
      await fn(this);
    } finally {
      if (!this.leaving && this.sys.isActive()) {
        this.busy = false;
        this.pad.setEnabled(true);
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
    await this.say([{ text: 'HP dan Tenaga semua anggota kelompok pulih sepenuhnya.' }]);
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

  // Pemberitahuan "X bergabung!"
  async join(name, face) {
    this.flags.galih = true;
    this.flags.party = [...new Set([...(this.flags.party ?? ['Banyu']), name])];
    this.sfx((a, t) => {
      a.gong(t + 0.02, 48, 0.9);
      a.bonang(t + 0.1, 660, 0.4);
      a.bonang(t + 0.3, 880, 0.4);
    });
    const c = this.U(this.add.container(480, 200).setDepth(250).setAlpha(0));
    const bg = this.add.rectangle(0, 0, 470, 132, 0x0a0e1e, 0.9).setStrokeStyle(2, 0xf0d08a, 0.9);
    const fbg = this.add.rectangle(-170, 0, 104, 104, 0x2a3a62);
    const pic = this.add.image(-170, 0, face);
    pic.setScale(104 / pic.width).setCrop(0, 0, pic.width, pic.height);
    const fr = this.add.rectangle(-170, 0, 104, 104).setStrokeStyle(2, 0xf0d08a);
    const t1 = this.add.text(-100, -22, name.toUpperCase(), { fontFamily: HD_TITLE, fontSize: '28px', fontStyle: '700', color: '#f0d08a' }).setOrigin(0, 0.5).setResolution(2);
    const t2 = this.add.text(-100, 20, 'bergabung dengan kelompok!', { fontFamily: HD_BODY, fontSize: '20px', fontStyle: '700', color: '#f6f0e2' }).setOrigin(0, 0.5).setResolution(2);
    c.add([bg, fbg, pic, fr, t1, t2]);
    c.setScale(0.9);
    this.tweens.add({ targets: c, alpha: 1, scale: 1, duration: 350, ease: 'Back.easeOut' });
    await this.wait(2600);
    this.tweens.add({ targets: c, alpha: 0, duration: 400, onComplete: () => c.destroy() });
    await this.wait(400);
  }

  leave(to) {
    if (this.leaving) return;
    this.leaving = true;
    this.pad.setEnabled(false);
    this.cam.fadeOut(400, 0, 0, 0);
    this.cam.once('camerafadeoutcomplete', () => this.scene.start('World', { at: to }));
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
