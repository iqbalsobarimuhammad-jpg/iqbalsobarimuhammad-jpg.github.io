// PERTARUNGAN: giliran ala JRPG klasik. Musuh di kiri, kelompok Banyu di kanan (6 petak:
// barisan depan & belakang). Tiap ronde: pilih perintah untuk setiap anggota (atau Otomatis),
// lalu semua bergerak berurutan menurut kecepatan. Koordinat dunia 960x540 (kamera HD zoom 2).
// Dua cara masuk: pertemuan acak dari peta dunia (scene.start), atau pertarungan cerita /
// pertemuan di peta jelajah (data.story = scene yang ditidurkan, dibangunkan lagi setelah selesai).
import { hdCamera, HD_BODY, HD_TITLE } from '../ui.js';
import { softTextures, LINEAR } from '../fxhd.js';
import { loadingText } from '../field/common.js';
import { TEMPAT_ID } from '../field/tempat.js';
import {
  HEROES, MONSTERS, JURUS, ITEMS, ZONES, UNITES, XP_LEVEL, MAX_LV,
  getParty, battleMembers, statsOf, learnedJurus, monsterStats, restParty, xpGain, physDamage, magicDamage, healAmount, uniteDamage,
} from '../battle/data.js';

// Petak formasi (kaki tokoh): 0-2 barisan depan, 3-5 barisan belakang
const SLOT_POS = [[700, 262], [678, 320], [656, 378], [846, 250], [824, 308], [802, 366]];
const ENEMY_POS = [[336, 380], [246, 300], [156, 384], [100, 296], [384, 274], [62, 384]];
const REST_NAME = { kalisari: 'Rumah Banyu', bengkel: 'Gubuk Empu Galih', markas: 'Barak Pulau Sela' };
const GRID = [[727, 441], [877, 441], [727, 497], [877, 497]];
const BW = 142;
const BH = 48;
const GOLD = 0xf0d08a;
const HOVER = 30; // monster terbang melayang setinggi ini

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const alive = (u) => u.hp > 0;

// Tombol sentuh sederhana (kotak bulat + tulisan + keterangan kecil)
class Btn {
  constructor(scene, x, y, w, h, o = {}) {
    this.w = w;
    this.h = h;
    this.c = scene.add.container(x, y).setDepth(o.depth ?? 130);
    this.g = scene.add.graphics();
    this.size = o.size ?? 20;
    this.t = scene.add.text(0, 0, '', { fontFamily: HD_BODY, fontSize: `${this.size}px`, fontStyle: '800', color: '#f6f0e2' }).setOrigin(0.5).setResolution(2);
    this.s = scene.add.text(0, 12, '', { fontFamily: HD_BODY, fontSize: '13px', fontStyle: '700', color: '#c9bea4' }).setOrigin(0.5).setResolution(2);
    this.z = scene.add.zone(0, 0, w, h).setInteractive({ useHandCursor: true });
    this.c.add([this.g, this.t, this.s, this.z]);
    this.z.on('pointerdown', () => this.press());
    this.focus = false;
    this.disabled = false;
    this.on = false;
    this.set('');
  }

  press() {
    if (this.c.visible && !this.disabled && this.fn) this.fn();
  }

  set(label, sub = null, fn = null, disabled = false) {
    this.t.setFontSize(this.size).setText(label).setY(sub ? -8 : 0);
    // Nama jurus yang panjang dikecilkan supaya muat di tombol
    for (let fs = this.size - 1; this.t.width > this.w - 14 && fs >= 12; fs--) this.t.setFontSize(fs);
    this.s.setText(sub ?? '');
    this.fn = fn;
    this.disabled = disabled;
    this.c.setVisible(!!label);
    this.draw();
    return this;
  }

  setFocus(f) {
    this.focus = f;
    this.draw();
  }

  draw() {
    const { g, w, h } = this;
    const hi = this.focus || this.on;
    g.clear();
    g.fillStyle(this.disabled ? 0x181c28 : hi ? 0x3a5590 : 0x1c2a4c, this.disabled ? 0.8 : 0.93);
    g.fillRoundedRect(-w / 2, -h / 2, w, h, 9);
    g.lineStyle(hi ? 2.5 : 1.5, GOLD, this.disabled ? 0.25 : hi ? 1 : 0.6);
    g.strokeRoundedRect(-w / 2, -h / 2, w, h, 9);
    this.t.setColor(this.disabled ? '#6f6a60' : hi ? '#fff4d6' : '#f6f0e2');
  }
}

export class BattleScene extends Phaser.Scene {
  constructor() {
    super('Battle');
  }

  init(data) {
    this.data0 = data;
    this.zoneId = data.zone ?? 'pesisir';
    this.zone = ZONES[this.zoneId];
    this.bgKey = data.bg ?? this.zone.bg;
    this.foes = data.enemies ?? [{ id: 'ketam', lv: 1 }];
    this.back = data.back ?? { at: 'kalisari' };
    this.story = data.story ?? null; // scene yang menunggu hasil pertarungan
    this.noFlee = !!data.noFlee;
    this.endAfter = data.endAfter ?? 0; // pertarungan cerita yang berhenti sendiri setelah N ronde
    this.loseOk = !!data.loseOk; // kalah pun cerita tetap lanjut
  }

  preload() {
    hdCamera(this.cameras.main);
    const need = (k, url) => !this.textures.exists(k) && this.load.image(k, url);
    need(this.bgKey, `assets/latar/${this.bgKey}.webp`);
    for (const f of this.foes) need(MONSTERS[f.id].img, `assets/tarung/${MONSTERS[f.id].img}.webp`);
    for (const { m } of battleMembers(getParty(this))) {
      const h = HEROES[m.id];
      need(h.idle, `assets/tarung/${h.idle}.webp`);
      need(h.hit, `assets/tarung/${h.hit}.webp`);
      need(h.face, `assets/potret/${h.face}.webp`);
    }
    loadingText(this);
  }

  create() {
    this.audio = this.registry.get('audio');
    softTextures(this);
    this.makeTextures();
    this.party = getParty(this);
    this.snapshot = JSON.parse(JSON.stringify(this.party));
    this.auto = false;
    this.over = false;
    this.finished = false; // adegan dipakai ulang: wajib di-reset tiap pertarungan
    this.mode = null;
    this.reserved = {};

    this.flags = this.registry.get('flags') ?? {};
    this.round = 0;
    this.textures.get(this.bgKey).setFilter(LINEAR());
    this.add.image(480, 270, this.bgKey).setDisplaySize(960, 540).setDepth(-10);
    this.add.image(480, 270, 'vignette').setDisplaySize(960, 540).setDepth(-9).setAlpha(0.45);

    this.heroes = battleMembers(this.party).map(({ m, slot }) => this.makeHero(m, slot));
    this.enemies = this.foes.map((f, i) => this.makeEnemy(f, i));
    const count = {};
    for (const e of this.enemies) count[e.name] = (count[e.name] ?? 0) + 1;
    const seen = {};
    for (const e of this.enemies) {
      if (count[e.name] > 1) {
        seen[e.name] = (seen[e.name] ?? 0) + 1;
        e.label = `${e.name} ${'ABCD'[seen[e.name] - 1]}`;
      } else e.label = e.name;
    }
    this.makePanel();
    this.input.keyboard?.on('keydown', (e) => this.onKey(e.key));

    this.audio?.seq.play(this.data0.music ?? 'perang');
    this.cameras.main.fadeIn(450, 255, 255, 255);
    this.intro().then(() => this.loop());
  }

  // ---------------- tekstur kecil ----------------
  makeTextures() {
    const make = (key, w, h, draw) => {
      if (this.textures.exists(key)) return;
      const c = document.createElement('canvas');
      c.width = w * 2;
      c.height = h * 2;
      const g = c.getContext('2d');
      g.scale(2, 2);
      draw(g, w, h);
      this.textures.addCanvas(key, c).setFilter(LINEAR());
    };
    make('bt-panel', 960, 140, (g, w, h) => {
      const f = g.createLinearGradient(0, 0, 0, h);
      f.addColorStop(0, 'rgba(20,28,56,0.93)');
      f.addColorStop(1, 'rgba(6,8,20,0.97)');
      g.fillStyle = f;
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#d9b26a';
      g.fillRect(0, 0, w, 2);
      g.fillStyle = 'rgba(240,208,138,0.25)';
      g.fillRect(0, 5, w, 1);
    });
    make('bt-cursor', 28, 24, (g) => {
      g.beginPath();
      g.moveTo(3, 3);
      g.lineTo(25, 3);
      g.lineTo(14, 21);
      g.closePath();
      g.fillStyle = '#ffd36a';
      g.fill();
      g.lineWidth = 2;
      g.strokeStyle = '#5a3a10';
      g.stroke();
    });
    make('bt-arrow', 64, 8, (g) => {
      g.fillStyle = '#6b4a2a';
      g.fillRect(4, 3, 50, 2);
      g.fillStyle = '#e8e8f0';
      g.beginPath();
      g.moveTo(64, 4);
      g.lineTo(52, 0);
      g.lineTo(52, 8);
      g.closePath();
      g.fill();
      g.fillStyle = '#f0f0f0';
      g.fillRect(0, 1, 7, 6);
    });
    make('bt-bolt', 40, 300, (g) => {
      g.strokeStyle = 'rgba(255,255,255,1)';
      g.lineWidth = 4;
      g.shadowColor = '#bfe8ff';
      g.shadowBlur = 10;
      g.beginPath();
      let x = 20;
      g.moveTo(x, 0);
      for (let y = 20; y <= 300; y += 20) {
        x = 20 + (Math.random() - 0.5) * 26;
        g.lineTo(x, y);
      }
      g.stroke();
    });
    // Sabetan: bulan sabit putih
    make('bt-slash', 128, 128, (g) => {
      g.translate(64, 64);
      const grd = g.createLinearGradient(-50, -50, 50, 50);
      grd.addColorStop(0, 'rgba(255,255,255,0)');
      grd.addColorStop(0.5, 'rgba(255,255,255,1)');
      grd.addColorStop(1, 'rgba(255,255,255,0)');
      g.beginPath();
      g.arc(0, 0, 54, -2.4, 0.9);
      g.arc(-10, 8, 46, 0.9, -2.4, true);
      g.closePath();
      g.fillStyle = grd;
      g.fill();
    });
  }

  // ---------------- tokoh & musuh ----------------
  makeHero(m, slot) {
    const d = HEROES[m.id];
    const st = statsOf(m);
    const [x, y] = SLOT_POS[slot];
    for (const k of [d.idle, d.hit, d.face]) this.textures.get(k).setFilter(LINEAR());
    const sh = this.add.image(x, y, 'soft-shadow').setDisplaySize(96, 22).setDepth(y - 1);
    const spr = this.add.image(x, y, d.idle).setOrigin(0.5, 1).setScale(0.5).setDepth(y);
    const u = { side: 'kawan', m, d, slot, row: slot >= 3 ? 'belakang' : 'depan', name: d.name, label: d.name, lv: m.lv, st, hp: Math.min(m.hp, st.hp), hpMax: st.hp, tp: Math.min(m.tp, st.tp), tpMax: st.tp, x, y, spr, sh };
    spr.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.tapUnit(u));
    if (u.hp <= 0) this.koPose(u, true);
    else this.idleTween(u);
    return u;
  }

  makeEnemy(f, i) {
    const d = MONSTERS[f.id];
    const st = monsterStats(f.id, f.lv);
    if (f.hp) st.hp = f.hp; // pertarungan cerita bisa menentukan HP sendiri
    const [x, y] = f.pos ?? ENEMY_POS[i % ENEMY_POS.length];
    this.textures.get(d.img).setFilter(LINEAR());
    const hover = d.float ? HOVER : 0;
    const sh = this.add.image(x, y, 'soft-shadow').setDisplaySize(d.boss ? 150 : 104, d.boss ? 30 : 24).setDepth(y - 1);
    const spr = this.add.image(x, y - hover, d.img).setOrigin(0.5, 1).setScale(d.scale * (f.big ?? 1)).setDepth(y).setFlipX(!!d.flip);
    if (f.tint) spr.setTint(f.tint);
    const bar = this.add.graphics().setDepth(900);
    // Level monster ditampilkan (menyesuaikan level kelompok & zona)
    const lvT = this.add
      .text(x + 42, y + 13, `Lv ${f.lv}`, { fontFamily: HD_BODY, fontSize: '13px', fontStyle: '800', color: '#fff4d6', stroke: '#10141e', strokeThickness: 4 })
      .setOrigin(0, 0.5)
      .setResolution(2)
      .setDepth(901);
    const u = { side: 'musuh', id: f.id, d, name: f.name ?? d.name, lv: f.lv, st, hp: st.hp, hpMax: st.hp, x, y: y - hover, baseY: y, hover, spr, sh, bar, lvT, scale: d.scale * (f.big ?? 1), tint: f.tint };
    spr.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.tapUnit(u));
    this.idleTween(u);
    this.drawEnemyBar(u);
    return u;
  }

  idleTween(u) {
    u.idle?.stop();
    if (u.side === 'musuh' && u.hover) {
      u.idle = this.tweens.add({ targets: u.spr, y: u.y - u.d.float, duration: 900 + Math.random() * 300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    } else {
      const s = u.spr.scaleY;
      u.idle = this.tweens.add({ targets: u.spr, scaleY: s * 1.018, duration: 1200 + Math.random() * 400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
  }

  stopIdle(u) {
    if (!u.idle) return;
    u.idle.stop();
    u.idle = null;
    const s = u.side === 'kawan' ? 0.5 : u.scale;
    u.spr.setScale(s);
    u.spr.y = u.y;
  }

  drawEnemyBar(u) {
    const g = u.bar;
    g.clear();
    if (u.hp <= 0) return;
    const w = u.d.boss ? 130 : 76;
    const x = u.x - w / 2 - 6;
    const y = u.baseY + 10;
    g.fillStyle(0x000000, 0.55).fillRoundedRect(x - 2, y - 2, w + 4, 9, 3);
    const r = u.hp / u.hpMax;
    g.fillStyle(r > 0.5 ? 0x7ad36a : r > 0.25 ? 0xe8c24a : 0xe0563a, 1).fillRoundedRect(x, y, Math.max(2, w * r), 5, 2);
  }

  update() {
    // Bayangan ikut tokoh yang sedang bergerak
    for (const u of [...(this.heroes ?? []), ...(this.enemies ?? [])]) {
      if (u.side === 'kawan') u.sh.setPosition(u.spr.x, u.spr.y);
      else if (u.moving) u.sh.setPosition(u.spr.x, u.spr.y + u.hover);
      else u.sh.setPosition(u.x, u.baseY);
    }
  }

  // ---------------- panel bawah ----------------
  makePanel() {
    this.add.image(480, 404, 'bt-panel').setOrigin(0.5, 0).setDisplaySize(960, 140).setDepth(100);
    // Petak kosong digambar samar supaya bentuk formasi terlihat
    const eg = this.add.graphics().setDepth(105);
    for (let k = 0; k < 6; k++) {
      if (this.heroes.some((h) => h.slot === k)) continue;
      const [x0, y0] = this.cardXY(k);
      eg.lineStyle(1, GOLD, 0.15).strokeRoundedRect(x0, y0, 206, 60, 9);
    }
    this.cards = this.heroes.map((u) => this.makeCard(u));
    this.grid = GRID.map(([x, y]) => new Btn(this, x, y, BW, BH));
    this.backBtn = new Btn(this, 588, 28, 120, 38, { size: 17 });
    this.autoBtn = new Btn(this, 728, 28, 136, 38, { size: 17 });
    this.fleeBtn = new Btn(this, 874, 28, 132, 38, { size: 17 });
    this.cursor = this.add.image(0, 0, 'bt-cursor').setDepth(1500).setVisible(false).setScale(0.9);
    this.tweens.add({ targets: this.cursor, scaleY: 0.75, duration: 300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.activeMark = this.add.image(0, 0, 'bt-cursor').setDepth(1500).setVisible(false).setScale(0.8).setTint(0x9fe0ff);
    this.tweens.add({ targets: this.activeMark, alpha: 0.5, duration: 400, yoyo: true, repeat: -1 });

    // Spanduk keterangan di atas
    this.bannerC = this.add.container(290, 28).setDepth(1600).setVisible(false);
    this.bannerG = this.add.graphics();
    this.bannerT = this.add.text(0, 0, '', { fontFamily: HD_BODY, fontSize: '19px', fontStyle: '800', color: '#fff4d6' }).setOrigin(0.5).setResolution(2);
    this.bannerC.add([this.bannerG, this.bannerT]);
  }

  cardXY(slot) {
    return [8 + (slot % 3) * 212, 410 + Math.floor(slot / 3) * 65];
  }

  makeCard(u) {
    const [x0, y0] = this.cardXY(u.slot);
    const c = { u, x0, y0 };
    c.g = this.add.graphics().setDepth(110);
    c.face = this.add.image(x0 + 30, y0 + 30, u.d.face).setDisplaySize(48, 48).setDepth(111);
    c.name = this.add.text(x0 + 60, y0 + 3, u.name.replace('Empu ', '').replace('Daeng ', '').replace('Dyah ', ''), { fontFamily: HD_BODY, fontSize: '15px', fontStyle: '800', color: '#f0d08a' }).setResolution(2).setDepth(112);
    c.lv = this.add.text(x0 + 200, y0 + 5, '', { fontFamily: HD_BODY, fontSize: '12px', fontStyle: '700', color: '#c9bea4' }).setOrigin(1, 0).setResolution(2).setDepth(112);
    c.hp = this.add.text(x0 + 60, y0 + 21, '', { fontFamily: HD_BODY, fontSize: '13px', fontStyle: '800', color: '#f6f0e2' }).setResolution(2).setDepth(112);
    c.tp = this.add.text(x0 + 200, y0 + 22, '', { fontFamily: HD_BODY, fontSize: '12px', fontStyle: '800', color: '#9fd0ff' }).setOrigin(1, 0).setResolution(2).setDepth(112);
    c.status = this.add.text(x0 + 30, y0 + 44, '', { fontFamily: HD_BODY, fontSize: '10px', fontStyle: '800', color: '#ffd36a', stroke: '#0a0e1e', strokeThickness: 3 }).setOrigin(0.5, 0).setResolution(2).setDepth(112);
    this.add.zone(x0 + 103, y0 + 30, 206, 60).setInteractive().setDepth(113).on('pointerdown', () => this.tapUnit(u));
    u.card = c;
    this.drawCard(u);
    return c;
  }

  drawCard(u) {
    const c = u.card;
    if (!c) return;
    const { g, x0, y0 } = c;
    const ko = u.hp <= 0;
    g.clear();
    g.fillStyle(ko ? 0x2a1418 : 0x0c1428, 0.92).fillRoundedRect(x0, y0, 206, 60, 9);
    g.lineStyle(u.active ? 3 : 1.5, u.active ? 0x9fe0ff : GOLD, u.active ? 1 : 0.5).strokeRoundedRect(x0, y0, 206, 60, 9);
    g.lineStyle(1.5, GOLD, 0.7).strokeRect(x0 + 6, y0 + 6, 48, 48);
    const bar = (y, h, r, col) => {
      g.fillStyle(0x000000, 0.6).fillRoundedRect(x0 + 60, y, 140, h, 2);
      if (r > 0) g.fillStyle(col, 1).fillRoundedRect(x0 + 60, y, Math.max(3, 140 * r), h, 2);
    };
    const r = u.hp / u.hpMax;
    bar(y0 + 40, 7, r, r > 0.5 ? 0x7ad36a : r > 0.25 ? 0xe8c24a : 0xe0563a);
    bar(y0 + 50, 4, u.tpMax ? u.tp / u.tpMax : 0, 0x5aa8ff);
    c.lv.setText(`Lv ${u.m.lv}`);
    c.hp.setText(`HP ${u.hp}/${u.hpMax}`).setColor(r <= 0.25 ? '#ff9a7a' : '#f6f0e2');
    c.tp.setText(`TG ${u.tp}`);
    c.face.setTint(ko ? 0x6a5a5a : 0xffffff);
    c.status.setText(ko ? 'TUMBANG' : u.defend ? 'BERTAHAN' : '').setColor(ko ? '#ff8a7a' : '#ffd36a');
  }

  setActive(u) {
    for (const h of this.heroes) {
      h.active = h === u;
      this.drawCard(h);
    }
    if (!u) return this.activeMark.setVisible(false);
    this.activeMark.setPosition(u.spr.x, u.spr.y - u.spr.displayHeight - 14).setVisible(true);
  }

  banner(str, ms = 0) {
    this.bannerTimer?.remove();
    if (!str) return this.bannerC.setVisible(false);
    this.bannerT.setText(str);
    const w = Math.max(220, this.bannerT.width + 44);
    this.bannerG.clear().fillStyle(0x0a0e1e, 0.86).fillRoundedRect(-w / 2, -19, w, 38, 10).lineStyle(1.5, GOLD, 0.7).strokeRoundedRect(-w / 2, -19, w, 38, 10);
    this.bannerC.setVisible(true).setAlpha(1);
    if (ms) this.bannerTimer = this.time.delayedCall(ms, () => this.bannerC.setVisible(false));
  }

  // ---------------- alat bantu ----------------
  wait(ms) {
    return new Promise((r) => this.time.delayedCall(ms, r));
  }

  tw(targets, props) {
    return new Promise((r) => this.tweens.add({ targets, ...props, onComplete: () => r() }));
  }

  sfx(fn) {
    const a = this.audio;
    if (a && a.ctx.state === 'running') fn(a, a.now);
  }

  // ---------------- alur pertarungan ----------------
  async intro() {
    for (const e of this.enemies) {
      e.spr.x -= 280;
      e.spr.setAlpha(0);
      this.tweens.add({ targets: e.spr, x: e.x, alpha: 1, duration: 520, ease: 'Cubic.easeOut', delay: Math.random() * 150 });
    }
    for (const h of this.heroes) {
      h.spr.x += 240;
      this.tweens.add({ targets: h.spr, x: h.x, duration: 520, ease: 'Cubic.easeOut' });
    }
    const n = {};
    for (const e of this.enemies) n[e.name] = (n[e.name] ?? 0) + 1;
    const desc = Object.entries(n).map(([k, v]) => (v > 1 ? `${k} ×${v}` : k)).join(' & ');
    this.banner(this.data0.title ?? `${desc} menghadang!`, 1500);
    await this.wait(1100);
  }

  async loop() {
    while (!this.over) {
      for (const h of this.heroes) {
        h.defend = false;
        this.drawCard(h);
      }
      const acts = await this.inputRound();
      this.hideMenu();
      if (acts.flee) {
        if (await this.tryFlee()) return this.leave('kabur');
        await this.runRound([]);
      } else await this.runRound(acts);
      this.round++;
      if (this.enemies.every((e) => !alive(e))) return this.victory();
      if (this.heroes.every((h) => !alive(h))) return this.defeat();
      if (this.endAfter && this.round >= this.endAfter) {
        this.over = true;
        this.hideMenu();
        this.autoBtn.set('');
        await this.wait(500);
        this.writeBack(1);
        return this.finish('cerita');
      }
    }
  }

  // Pilih perintah untuk semua anggota yang masih berdiri.
  // Serangan gabungan memakai giliran anggota lain (mereka dilewati).
  async inputRound() {
    const actors = this.heroes.filter(alive);
    if (this.auto) {
      this.showRunButtons();
      this.banner('Otomatis', 700);
      await this.wait(350);
      if (this.auto) return this.autoActs(actors);
    }
    this.reserved = {};
    const acts = [];
    const covered = new Set();
    let i = 0;
    while (i < actors.length) {
      const u = actors[i];
      if (covered.has(u)) {
        i++;
        continue;
      }
      this.setActive(u);
      const free = actors.filter((x, k) => k > i && !covered.has(x));
      const r = await this.chooseFor(u, acts.length > 0, free);
      if (r === 'back') {
        const p = acts.pop();
        if (!p) continue;
        if (p.type === 'barang') this.reserved[p.item]--;
        if (p.type === 'gabung') for (const x of p.partners) covered.delete(x);
        i = actors.indexOf(p.actor);
        continue;
      }
      if (r === 'flee') {
        this.setActive(null);
        return { flee: true };
      }
      if (r === 'auto') {
        this.auto = true;
        this.setActive(null);
        this.showRunButtons();
        return this.autoActs(actors);
      }
      acts.push(r);
      if (r.type === 'gabung') for (const x of r.partners) covered.add(x);
      i++;
    }
    this.setActive(null);
    return acts;
  }

  autoActs(actors) {
    return actors.map((u) => (this.canStrike(u) ? { type: 'serang', actor: u, target: null } : { type: 'tahan', actor: u }));
  }

  // Petarung jarak dekat di barisan belakang tidak sampai ke musuh
  canStrike(u) {
    return !(u.row === 'belakang' && u.d.range === 'dekat');
  }

  async chooseFor(u, canBack, free = []) {
    for (;;) {
      this.banner(`${u.name}: pilih perintah`);
      const learned = learnedJurus(u.m, this.flags);
      // Serangan gabungan: semua rekan harus masih berdiri dan belum memilih perintah ronde ini
      const unites = UNITES.filter((un) => un.members.includes(u.m.id) && un.members.every((id) => id === u.m.id || free.some((f) => f.m.id === id)));
      const items = Object.keys(ITEMS).filter((k) => this.itemLeft(k) > 0);
      const reach = this.canStrike(u);
      const r = await this.menu(
        [
          { label: 'Serang', fn: 'serang', disabled: !reach, sub: reach ? null : 'dari belakang' },
          { label: unites.length ? 'Jurus ★' : 'Jurus', fn: 'jurus', disabled: !learned.length && !unites.length },
          { label: 'Barang', fn: 'barang', disabled: !items.length },
          { label: 'Bertahan', fn: 'tahan' },
        ],
        { back: canBack },
      );
      if (r === 'back' || r === 'flee' || r === 'auto') return r;
      if (r === 'serang') {
        const t = await this.pickTarget('musuh', 'Serang siapa?');
        if (t) return { type: 'serang', actor: u, target: t };
      }
      if (r === 'tahan') return { type: 'tahan', actor: u };
      if (r === 'jurus') {
        this.banner(`${u.name}: pilih jurus`);
        const opts = learned.map((id) => {
          const J = JURUS[id];
          const melee = J.kind === 'fisik' && J.target === 'musuh' && !reach;
          return { label: J.name, sub: melee ? 'dari belakang' : `${J.tp} Tenaga`, fn: id, disabled: u.tp < J.tp || melee };
        });
        for (const un of unites) {
          const who = un.members.filter((id) => id !== u.m.id).map((id) => HEROES[id].name.split(' ').pop());
          opts.push({ label: `★ ${un.name}`, sub: `gabungan + ${who.join(' & ')}`, fn: `u:${un.id}` });
        }
        const jr = await this.menu(opts, { sub: true });
        if (jr === 'flee' || jr === 'auto') return jr;
        if (jr === 'back') continue;
        if (jr.startsWith('u:')) {
          const un = UNITES.find((x) => x.id === jr.slice(2));
          let target = null;
          if (un.target === 'musuh') {
            target = await this.pickTarget('musuh', `${un.name}: ke siapa?`);
            if (!target) continue;
          }
          const partners = un.members.filter((id) => id !== u.m.id).map((id) => free.find((f) => f.m.id === id));
          return { type: 'gabung', actor: u, unite: un, partners, target };
        }
        const J = JURUS[jr];
        let target = null;
        if (J.target === 'musuh' || J.target === 'kawan') {
          target = await this.pickTarget(J.target, J.target === 'kawan' ? 'Pulihkan siapa?' : `${J.name}: ke siapa?`);
          if (!target) continue;
        }
        return { type: 'jurus', actor: u, jurus: jr, target };
      }
      if (r === 'barang') {
        this.banner(`${u.name}: pakai barang`);
        const ir = await this.menu(
          items.map((k) => ({ label: ITEMS[k].name, sub: `×${this.itemLeft(k)}`, fn: k })),
          { sub: true },
        );
        if (ir === 'flee' || ir === 'auto') return ir;
        if (ir === 'back') continue;
        let target = null;
        if (!ITEMS[ir].all) {
          target = await this.pickTarget('kawan', `${ITEMS[ir].name}: untuk siapa?`);
          if (!target) continue;
        }
        this.reserved[ir] = (this.reserved[ir] ?? 0) + 1;
        return { type: 'barang', actor: u, item: ir, target };
      }
    }
  }

  itemLeft(k) {
    return (this.party.items[k] ?? 0) - (this.reserved[k] ?? 0);
  }

  // Tampilkan pilihan di kotak 2x2. sub = submenu: tombol "◀ Kembali" di atas,
  // dan kalau pilihan lebih dari 4, kotak ke-4 jadi "Lainnya ▸" (ganti halaman)
  menu(items, { back = false, sub = false, page = 0 } = {}) {
    return new Promise((res) => {
      this.mode = 'menu';
      this.lockTap = this.time.now + 140;
      this.resolveAsk = res;
      this.fillMenu(items, back, sub, page);
    });
  }

  fillMenu(items, back, sub, page) {
    const paged = items.length > 4;
    const per = paged ? 3 : 4;
    const pages = Math.max(1, Math.ceil(items.length / per));
    page %= pages;
    const view = items.slice(page * per, page * per + per);
    for (let k = 0; k < 4; k++) {
      const it = view[k];
      if (paged && k === 3) this.grid[k].set('Lainnya ▸', `${page + 1}/${pages}`, () => this.fillMenu(items, back, sub, page + 1));
      else if (it) this.grid[k].set(it.label, it.sub ?? null, () => this.answer(it.fn), it.disabled);
      else this.grid[k].set('');
    }
    this.backBtn.set(back || sub ? '◀ Kembali' : '', null, () => this.answer('back'));
    this.autoBtn.on = false;
    this.autoBtn.set('Otomatis', null, () => this.answer('auto'));
    this.fleeBtn.set(this.noFlee ? '' : 'Kabur', null, () => this.answer('flee'));
    this.menuBack = back || sub;
    this.focusIdx = this.grid.findIndex((b) => b.c.visible && !b.disabled);
    this.grid.forEach((b, k) => b.setFocus(k === this.focusIdx && !this.touchMode()));
  }

  touchMode() {
    return this.sys.game.device.input.touch;
  }

  answer(v) {
    if (this.time.now < this.lockTap || !this.resolveAsk) return;
    const r = this.resolveAsk;
    this.resolveAsk = null;
    this.mode = null;
    this.cursor.setVisible(false);
    r(v);
  }

  hideMenu() {
    for (const b of this.grid) b.set('');
    this.backBtn.set('');
    this.fleeBtn.set('');
    this.cursor.setVisible(false);
    this.banner(null);
  }

  // Selama ronde berjalan: hanya tombol Otomatis (untuk mematikan)
  showRunButtons() {
    this.backBtn.set('');
    this.fleeBtn.set('');
    for (const b of this.grid) b.set('');
    this.autoBtn.on = this.auto;
    this.autoBtn.set(this.auto ? 'Otomatis: NYALA' : 'Otomatis', null, () => {
      this.auto = !this.auto;
      this.showRunButtons();
    });
  }

  // Pilih sasaran: ketuk musuh/kawan langsung
  pickTarget(kind, hint) {
    const list = (kind === 'musuh' ? this.enemies : this.heroes).filter(alive);
    if (list.length === 1) return Promise.resolve(list[0]);
    return new Promise((res) => {
      this.mode = 'target';
      this.lockTap = this.time.now + 140;
      this.targets = list;
      this.tIdx = kind === 'kawan' ? list.indexOf(list.reduce((a, b) => (b.hp / b.hpMax < a.hp / a.hpMax ? b : a))) : 0;
      this.resolveAsk = res;
      for (let k = 0; k < 4; k++) this.grid[k].set('');
      this.backBtn.set('◀ Kembali', null, () => this.answer(null));
      this.menuBack = true;
      this.targetHint = hint;
      this.banner(this.touchMode() ? `${hint} Ketuk sasarannya.` : `${hint} (panah + Z)`);
      this.pointAt(list[this.tIdx], false);
    });
  }

  pointAt(u, say = true) {
    this.cursor.setPosition(u.spr.x, u.spr.y - u.spr.displayHeight - 12).setVisible(true);
    if (say) this.banner(`${this.targetHint} → ${u.label}`);
  }

  tapUnit(u) {
    if (this.mode !== 'target' || !this.targets.includes(u)) return;
    this.answer(u);
  }

  onKey(k) {
    const ok = ['z', 'Z', 'Enter', ' '].includes(k);
    const no = ['x', 'X', 'Escape', 'Backspace'].includes(k);
    if (this.mode === 'tap' && (ok || no)) return this.tapResolve?.();
    if (this.mode === 'menu') {
      const vis = this.grid.map((b, i) => (b.c.visible && !b.disabled ? i : -1)).filter((i) => i >= 0);
      if (!vis.length) return;
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -2, ArrowDown: 2 }[k];
      if (step) {
        let j = this.focusIdx;
        for (let n = 0; n < 4; n++) {
          j = (j + step + 4) % 4;
          if (vis.includes(j)) break;
        }
        this.focusIdx = j;
        this.grid.forEach((b, i) => b.setFocus(i === j));
      } else if (ok) this.grid[this.focusIdx]?.press();
      else if (no && this.menuBack) this.answer('back');
    } else if (this.mode === 'target') {
      const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[k];
      if (step) {
        this.tIdx = (this.tIdx + step + this.targets.length) % this.targets.length;
        this.pointAt(this.targets[this.tIdx]);
      } else if (ok) this.answer(this.targets[this.tIdx]);
      else if (no) this.answer(null);
    }
  }

  // ---------------- menjalankan ronde ----------------
  async runRound(acts) {
    this.showRunButtons();
    const all = [...acts];
    for (const a of acts) {
      if (a.type === 'tahan') {
        a.actor.defend = true;
        this.drawCard(a.actor);
        this.popText(a.actor, 'Bertahan', '#ffd36a');
      }
    }
    for (const e of this.enemies) if (alive(e)) all.push({ type: 'musuh', actor: e });
    for (const a of all) {
      const spd = a.type === 'gabung' ? [a.actor, ...a.partners].reduce((s, x) => s + x.st.spd, 0) / (a.partners.length + 1) : a.actor.st.spd;
      a.ini = spd * rnd(0.8, 1.25);
    }
    all.sort((p, q) => q.ini - p.ini);
    await this.wait(250);
    for (const a of all) {
      if (!alive(a.actor) || a.type === 'tahan') continue;
      if (this.enemies.every((e) => !alive(e)) || this.heroes.every((h) => !alive(h))) break;
      await this.perform(a);
      await this.wait(140);
    }
  }

  retarget(t, side) {
    if (t && alive(t)) return t;
    const list = (side === 'musuh' ? this.enemies : this.heroes).filter(alive);
    if (!list.length) return null;
    return side === 'kawan' ? list.reduce((a, b) => (b.hp / b.hpMax < a.hp / a.hpMax ? b : a)) : pick(list);
  }

  async perform(a) {
    const u = a.actor;
    if (a.type === 'musuh') return this.enemyTurn(u);
    if (a.type === 'serang') {
      const t = this.retarget(a.target, 'musuh');
      if (t) await this.heroAttack(u, t, 1, null);
      return;
    }
    if (a.type === 'jurus') return this.castJurus(u, a.jurus, a.target);
    if (a.type === 'barang') return this.useItem(u, a.item, a.target);
    if (a.type === 'gabung') return this.uniteAttack(a);
  }

  roll(atk, def, mult, defend, forceCrit = false) {
    if (!forceCrit && Math.random() < 0.04) return { miss: true };
    const crit = forceCrit || Math.random() < 0.07;
    let dmg = physDamage(atk, def, mult * (crit ? 1.5 : 1));
    if (defend) dmg = Math.max(1, Math.round(dmg / 2));
    return { dmg, crit };
  }

  async heroAttack(u, t, mult, fx, forceCrit = false) {
    if (u.d.shoot && !fx) return this.shootAttack(u, t, mult);
    const sx = u.spr.x;
    const sy = u.spr.y;
    u.spr.setDepth(1000);
    this.sfx((a, tt) => a.whoosh(tt, 0.25, 0.4));
    await this.tw(u.spr, { x: t.spr.x + t.spr.displayWidth * 0.35 + 58, y: t.baseY + 4, duration: 240, ease: 'Quad.easeIn' });
    u.spr.setTexture(u.d.hit);
    this.sfx((a, tt) => a.swing(tt, 1));
    await this.wait(60);
    const r = this.roll(u.st.atk, t.st.def, mult, false, forceCrit);
    if (r.miss) {
      this.popText(t, 'Luput', '#cfd8e8');
      this.tweens.add({ targets: t.spr, x: t.spr.x - 18, duration: 90, yoyo: true });
    } else {
      this.slash(t, fx);
      if (fx === 'bayang') for (let k = 1; k < 3; k++) this.time.delayedCall(k * 90, () => this.slash(t, 'bayang'));
      this.sfx((a, tt) => a.hit(tt, r.crit ? 1.3 : 1));
      if (fx === 'api') this.sfx((a, tt) => a.crackle(tt, 0.6, 1.4));
      this.damage(t, r.dmg, r.crit);
    }
    await this.wait(300);
    u.spr.setTexture(u.d.idle);
    await this.tw(u.spr, { x: sx, y: sy, duration: 260, ease: 'Quad.easeOut' });
    u.spr.setDepth(u.y);
  }

  // Sekar memanah dari tempatnya berdiri
  async shootAttack(u, t, mult) {
    u.spr.setTexture(u.d.hit);
    this.sfx((a, tt) => a.whoosh(tt, 0.2, 0.5));
    await this.wait(160);
    const y0 = u.spr.y - u.spr.displayHeight * 0.55;
    const ty = t.spr.y - t.spr.displayHeight * 0.5;
    const ar = this.add.image(u.spr.x - 30, y0, 'bt-arrow').setDepth(1200).setFlipX(true).setScale(0.9);
    ar.setRotation(Math.atan2(ty - y0, t.spr.x - (u.spr.x - 30)) + Math.PI);
    await this.tw(ar, { x: t.spr.x + 10, y: ty, duration: 220, ease: 'Linear' });
    ar.destroy();
    const r = this.roll(u.st.atk, t.st.def, mult, false);
    if (r.miss) this.popText(t, 'Luput', '#cfd8e8');
    else {
      this.burst(t.spr.x, ty, [0xffffff, 0xffe8b0], 10);
      this.sfx((a, tt) => a.hit(tt, r.crit ? 1.2 : 0.8));
      this.damage(t, r.dmg, r.crit);
    }
    await this.wait(320);
    u.spr.setTexture(u.d.idle);
  }

  // Sasaran serangan fisik musuh: barisan depan lebih sering kena (3 : 1)
  pickHeroTarget() {
    const list = this.heroes.filter(alive);
    const front = list.filter((h) => h.row === 'depan');
    if (!front.length) return pick(list);
    const pool = list.flatMap((h) => (h.row === 'depan' ? [h, h, h] : [h]));
    return pick(pool);
  }

  async enemyTurn(e) {
    const targets = this.heroes.filter(alive);
    if (!targets.length) return;
    const list = e.d.skills ?? (e.d.skill ? [e.d.skill] : []);
    const sk = list.find((x) => Math.random() < x.chance);
    if (sk) {
      this.banner(`${e.label}: ${sk.name}`, 1300);
      await this.flashUnit(e, 0xffffff);
    }
    if (sk && sk.kind === 'sakti') return this.enemyMagic(e, sk.all ? targets : [pick(targets)], sk);
    if (sk && sk.all) return this.enemySweep(e, targets, sk);
    const h = this.pickHeroTarget();
    await this.enemyAttack(e, h, sk ? sk.mult : 1, sk && sk.drain);
  }

  async enemyAttack(e, h, mult, drain) {
    this.stopIdle(e);
    e.moving = true;
    e.spr.setDepth(1000);
    await this.tw(e.spr, { x: h.spr.x - h.spr.displayWidth * 0.35 - 58, y: h.y + 4 - e.hover, duration: 260, ease: 'Quad.easeIn' });
    this.sfx((a, t) => a.swing(t, 0.8));
    const r = this.roll(e.st.atk, h.st.def, mult, h.defend);
    if (r.miss) {
      this.popText(h, 'Luput', '#cfd8e8');
      this.tweens.add({ targets: h.spr, x: h.spr.x + 18, duration: 90, yoyo: true });
    } else {
      this.burst(h.spr.x, h.spr.y - h.spr.displayHeight * 0.5, [0xffffff, 0xffe0a0], 12);
      this.sfx((a, t) => a.hit(t, 0.9));
      this.damage(h, r.dmg, r.crit);
      if (drain && alive(e)) {
        const n = Math.round(r.dmg / 2);
        e.hp = Math.min(e.hpMax, e.hp + n);
        this.drawEnemyBar(e);
        this.time.delayedCall(250, () => this.popText(e, `+${n}`, '#8af0a0', true));
      }
    }
    await this.wait(280);
    await this.tw(e.spr, { x: e.x, y: e.y, duration: 280, ease: 'Quad.easeOut' });
    e.moving = false;
    e.spr.setDepth(e.baseY);
    this.idleTween(e);
  }

  // Serangan fisik ke semua kawan (jurus pemimpin musuh)
  async enemySweep(e, list, sk) {
    this.stopIdle(e);
    e.moving = true;
    e.spr.setDepth(1000);
    await this.tw(e.spr, { x: 540, y: 330 - e.hover, duration: 280, ease: 'Quad.easeIn' });
    this.sfx((a, t) => {
      a.swing(t, 1);
      a.impact(t + 0.1, 0.7);
    });
    this.cameras.main.shake(260, 0.006);
    for (const h of list) {
      const r = this.roll(e.st.atk, h.st.def, sk.mult, h.defend);
      this.slash(h, 'api');
      if (r.miss) this.popText(h, 'Luput', '#cfd8e8');
      else this.damage(h, r.dmg, r.crit);
      await this.wait(60);
    }
    await this.wait(320);
    await this.tw(e.spr, { x: e.x, y: e.y, duration: 300, ease: 'Quad.easeOut' });
    e.moving = false;
    e.spr.setDepth(e.baseY);
    this.idleTween(e);
  }

  async enemyMagic(e, list, sk) {
    const col = sk.col ?? (e.id === 'lelembut' ? 0xbfe8ff : e.id === 'ulo' ? 0x9a7a3a : 0xb07cff);
    this.sfx((a, t) => a.whoosh(t, 0.5, 0.6));
    const from = [e.spr.x + 30, e.spr.y - e.spr.displayHeight * 0.6];
    await Promise.all(
      list.map((h, i) => {
        const orb = this.add.image(from[0], from[1], 'soft-dot').setTint(col).setBlendMode('ADD').setScale(1.1).setDepth(1200);
        return this.tw(orb, { x: h.spr.x, y: h.spr.y - h.spr.displayHeight * 0.5, scale: 1.6, duration: 420, delay: i * 90, ease: 'Quad.easeIn' }).then(() => {
          orb.destroy();
          this.burst(h.spr.x, h.spr.y - h.spr.displayHeight * 0.5, [col, 0xffffff], 14);
          let dmg = magicDamage(e.st.mag, sk.power, h.st.def, 0.5);
          if (h.defend) dmg = Math.max(1, Math.round(dmg / 2));
          this.sfx((a, t) => a.hit(t, 0.7));
          this.damage(h, dmg, false);
        });
      }),
    );
    await this.wait(350);
  }

  async castJurus(u, id, target) {
    const J = JURUS[id];
    if (u.tp < J.tp) {
      this.popText(u, 'Tenaga kurang', '#9fb0cc');
      return this.wait(500);
    }
    u.tp -= J.tp;
    this.drawCard(u);
    this.banner(`${u.name}: ${J.name}`, 1500);
    const warm = ['api', 'gempa', 'sapu'].includes(J.fx);
    await this.flashUnit(u, warm ? 0xffb060 : J.fx === 'daun' ? 0xa8f0a0 : 0x9fe0ff);

    if (J.kind === 'pulih') {
      const list = J.target === 'semuaKawan' ? this.heroes.filter(alive) : [this.retarget(target, 'kawan')].filter(Boolean);
      this.sfx((a, tt) => a.shimmer(tt, 0.9));
      for (const t of list) this.waterFx(t, J.fx === 'daun' ? 0x8af0a0 : J.fx === 'angin' ? 0xc8ffd8 : null);
      await this.wait(450);
      for (const t of list) this.heal(t, healAmount(u.st.mag, J.power));
      return this.wait(400);
    }
    if (J.fx === 'ombak') return this.waveAttack(u, J);
    if (J.fx === 'gempa') return this.quakeAttack(u, J);
    if (J.target === 'semuaMusuh') return this.areaAttack(u, J);
    const t = this.retarget(target, 'musuh');
    if (t) await this.heroAttack(u, t, J.mult, J.fx, !!J.crit);
  }

  // Jurus ke semua musuh: efek muncul di tiap musuh satu per satu
  async areaAttack(u, J) {
    const foes = this.enemies.filter(alive);
    const phys = J.kind === 'fisik';
    if (J.fx === 'sapu' || J.fx === 'pisau' || J.fx === 'panah') u.spr.setTexture(u.d.hit);
    if (J.fx === 'sapu') {
      this.sfx((a, t) => a.whoosh(t, 0.4, 0.7));
      await this.tw(u.spr, { x: 470, duration: 220, ease: 'Quad.easeIn' });
    }
    this.sfx((a, t) => {
      if (J.fx === 'petir') a.impact(t, 1);
      else a.whoosh(t, 0.6, 0.8);
    });
    if (J.fx === 'petir') this.cameras.main.flash(160, 220, 240, 255);
    for (const e of foes) {
      this.fxOn(e, J.fx, u);
      await this.wait(J.fx === 'panah' || J.fx === 'pisau' ? 150 : 110);
      const dmg = phys ? physDamage(u.st.atk, e.st.def, J.mult) : magicDamage(u.st.mag, J.power, e.st.def);
      this.sfx((a, t) => a.hit(t, 0.8));
      this.damage(e, dmg, false);
    }
    await this.wait(450);
    if (J.fx === 'sapu') await this.tw(u.spr, { x: u.x, duration: 260, ease: 'Quad.easeOut' });
    u.spr.setTexture(u.d.idle);
  }

  // Efek kecil di satu sasaran
  fxOn(e, fx, u) {
    const x = e.spr.x;
    const y = e.spr.y - e.spr.displayHeight * 0.5;
    if (fx === 'panah') {
      for (let k = 0; k < 3; k++) {
        const ar = this.add.image(x + rnd(-30, 30) + 60, y - 220, 'bt-arrow').setDepth(1200).setRotation(Math.PI * 0.62).setScale(0.8);
        this.tweens.add({ targets: ar, x: ar.x - 60, y: y + rnd(-10, 20), duration: 200, delay: k * 50, onComplete: () => ar.destroy() });
      }
      this.burst(x, y, [0xffffff, 0xffe8b0], 10);
    } else if (fx === 'pisau') {
      const k = this.add.image(u.spr.x - 20, u.spr.y - u.spr.displayHeight * 0.5, 'bt-slash').setDepth(1200).setScale(0.18).setTint(0xd8d8ff);
      this.tweens.add({ targets: k, x, y, angle: 720, duration: 160, onComplete: () => k.destroy() });
      this.time.delayedCall(160, () => this.slash(e, null));
    } else if (fx === 'racun') {
      for (let k = 0; k < 4; k++) {
        const c = this.add.image(x + rnd(-30, 30), y + rnd(-20, 20), 'soft-dot').setTint(0x9a4ad8).setAlpha(0.7).setScale(0.6).setDepth(1150);
        this.tweens.add({ targets: c, scale: 2.2, alpha: 0, duration: 700, delay: k * 60, onComplete: () => c.destroy() });
      }
    } else if (fx === 'angin') {
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const c = this.add.image(x + Math.cos(a) * 40, y + Math.sin(a) * 20, 'soft-dot').setTint(0xb8ffd0).setBlendMode('ADD').setScale(0.5).setDepth(1150);
        this.tweens.add({ targets: c, x: x + Math.cos(a + 2) * 10, y: y + Math.sin(a + 2) * 6 - 30, alpha: 0, duration: 520, onComplete: () => c.destroy() });
      }
      this.slash(e, null);
    } else if (fx === 'petir') {
      const b = this.add.image(x, y + 20, 'bt-bolt').setOrigin(0.5, 1).setDepth(1200).setBlendMode('ADD').setScale(1, 1.3);
      this.tweens.add({ targets: b, alpha: 0, duration: 380, onComplete: () => b.destroy() });
      this.burst(x, y, [0xffffff, 0xbfe8ff], 18, 1.4);
    } else if (fx === 'sapu') {
      this.slash(e, 'api');
    } else this.slash(e, fx);
  }

  // Serangan gabungan
  async uniteAttack(a) {
    const un = a.unite;
    const team = [a.actor, ...a.partners];
    if (team.some((h) => !alive(h))) {
      this.banner('Serangan gabungan gagal!', 1200);
      return this.wait(700);
    }
    this.banner(`★ ${un.name}`, 1700);
    this.sfx((au, t) => {
      au.gong(t, 50, 0.8);
      au.bonang(t + 0.15, 660, 0.4);
      au.bonang(t + 0.3, 880, 0.4);
    });
    await Promise.all(team.map((h) => this.flashUnit(h, 0xfff0c0)));
    const shade = this.add.rectangle(480, 270, 960, 540, 0x000010, 0).setDepth(990);
    this.tweens.add({ targets: shade, fillAlpha: 0.35, duration: 250 });
    // Semua anggota maju bersama
    const homes = team.map((h) => [h.spr.x, h.spr.y]);
    await Promise.all(team.map((h, k) => {
      h.spr.setDepth(1000 + k).setTexture(h.d.hit);
      return this.tw(h.spr, { x: 560 - k * 40, y: 290 + k * 38, duration: 260, ease: 'Quad.easeIn' });
    }));
    const foes = un.target === 'musuh' ? [this.retarget(a.target, 'musuh')].filter(Boolean) : this.enemies.filter(alive);
    if (un.fx === 'ombak') {
      await this.waveFx();
    } else if (un.fx === 'uap') {
      this.cameras.main.shake(420, 0.012);
      this.sfx((au, t) => {
        au.impact(t, 1);
        au.whoosh(t + 0.05, 0.9, 1);
      });
      for (let k = 0; k < 16; k++) {
        const c = this.add.image(rnd(80, 420), rnd(200, 390), 'soft-dot').setTint(k % 3 ? 0xffffff : 0xffa050).setAlpha(0.8).setScale(0.6).setDepth(1150);
        this.tweens.add({ targets: c, scale: rnd(3, 5), alpha: 0, y: c.y - 60, duration: 900, delay: k * 25, onComplete: () => c.destroy() });
      }
      await this.wait(250);
    }
    for (const e of foes) {
      this.fxOn(e, un.fx === 'uap' || un.fx === 'ombak' ? 'api' : un.fx, a.actor);
      if (un.fx === 'air') this.waterFx(e);
      this.sfx((au, t) => au.hit(t, 1.2));
      this.damage(e, uniteDamage(team.map((h) => h.st), e.st.def, un.mult), false);
      await this.wait(110);
    }
    if (un.heal) {
      await this.wait(250);
      for (const h of this.heroes.filter(alive)) {
        this.waterFx(h);
        this.heal(h, healAmount(a.actor.st.mag, 10));
      }
    }
    await this.wait(500);
    this.tweens.add({ targets: shade, fillAlpha: 0, duration: 250, onComplete: () => shade.destroy() });
    await Promise.all(team.map((h, k) => {
      h.spr.setTexture(h.d.idle);
      return this.tw(h.spr, { x: homes[k][0], y: homes[k][1], duration: 280, ease: 'Quad.easeOut' }).then(() => h.spr.setDepth(h.y));
    }));
  }

  // Gelombang air menyapu semua musuh
  async waveFx(big = false) {
    this.sfx((a, t) => {
      a.whoosh(t, 0.9, 1);
      a.shimmer(t + 0.3, 0.6);
    });
    const n = big ? 11 : 7;
    for (let i = 0; i < n; i++) {
      const y = 200 + i * (big ? 20 : 28);
      const img = this.add.image(620 + (i % 2) * 40, y, 'soft-dot').setTint(i % 2 ? 0x5ac8ff : 0x9fe8ff).setBlendMode('ADD').setScale(big ? 4.4 : 3.4, 2).setAlpha(0.8).setDepth(1150);
      this.tweens.add({ targets: img, x: -120, duration: 750, delay: i * 25, ease: 'Sine.easeIn', onComplete: () => img.destroy() });
    }
    await this.wait(300);
  }

  async waveAttack(u, J) {
    if (J.healAll) this.cameras.main.flash(300, 200, 240, 255);
    await this.waveFx(!!J.healAll);
    const foes = this.enemies.filter(alive);
    for (const e of foes) {
      this.burst(e.spr.x, e.spr.y - e.spr.displayHeight * 0.4, [0x9fe8ff, 0xffffff, 0x5ac8ff], 16);
      this.damage(e, magicDamage(u.st.mag, J.power, e.st.def), false);
      await this.wait(90);
    }
    if (J.healAll) {
      await this.wait(300);
      for (const h of this.heroes.filter(alive)) {
        this.waterFx(h);
        this.heal(h, healAmount(u.st.mag, 0) * J.healAll);
      }
    }
    await this.wait(500);
  }

  // Empu Galih melompat dan menghantam tanah
  async quakeAttack(u, J) {
    const y0 = u.spr.y;
    u.spr.setTexture(u.d.hit);
    this.sfx((a, t) => a.swing(t, 1));
    await this.tw(u.spr, { y: y0 - 70, duration: 230, ease: 'Quad.easeOut' });
    await this.tw(u.spr, { y: y0, duration: 160, ease: 'Quad.easeIn' });
    this.cameras.main.shake(380, 0.01);
    this.sfx((a, t) => a.impact(t, 0.9));
    const foes = this.enemies.filter(alive);
    for (const e of foes) {
      this.burst(e.x, e.baseY - 6, [0x9a7a52, 0xc8a878, 0xffe0a0], 16);
      this.damage(e, physDamage(u.st.atk, e.st.def, J.mult), false);
      await this.wait(70);
    }
    await this.wait(400);
    u.spr.setTexture(u.d.idle);
  }

  async useItem(u, k, target) {
    const it = ITEMS[k];
    this.reserved[k] = Math.max(0, (this.reserved[k] ?? 1) - 1);
    if ((this.party.items[k] ?? 0) <= 0) return;
    if (it.all) {
      this.party.items[k]--;
      this.banner(`${u.name}: ${it.name}`, 1300);
      await this.tw(u.spr, { x: u.spr.x - 24, duration: 140, yoyo: true });
      this.sfx((a, tt) => a.shimmer(tt, 0.8));
      const list = this.heroes.filter(alive);
      for (const h of list) this.waterFx(h, 0x8af0a0);
      await this.wait(400);
      for (const h of list) this.heal(h, it.hp);
      return this.wait(400);
    }
    const t = this.retarget(target, 'kawan');
    if (!t) return;
    this.party.items[k]--;
    this.banner(`${u.name}: ${it.name}`, 1300);
    await this.tw(u.spr, { x: u.spr.x - 24, duration: 140, yoyo: true });
    this.sfx((a, tt) => a.shimmer(tt, 0.7));
    this.waterFx(t, it.tp ? 0x5aa8ff : 0x8af0a0);
    await this.wait(400);
    if (it.hp) this.heal(t, it.hp);
    if (it.tp) {
      const n = Math.min(it.tp, t.tpMax - t.tp);
      t.tp += n;
      this.drawCard(t);
      this.popText(t, `+${n} Tenaga`, '#9fd0ff', true);
    }
    await this.wait(400);
  }

  async tryFlee() {
    const avg = (l) => l.reduce((s, x) => s + x.st.spd, 0) / Math.max(1, l.length);
    const ch = Phaser.Math.Clamp(0.55 + (avg(this.heroes.filter(alive)) - avg(this.enemies.filter(alive))) * 0.04, 0.25, 0.95);
    this.banner('Mencoba kabur...');
    await this.wait(600);
    if (Math.random() < ch) {
      this.banner('Berhasil kabur!');
      this.sfx((a, t) => a.whoosh(t, 0.6, 0.8));
      for (const h of this.heroes.filter(alive)) {
        h.spr.setFlipX(true);
        this.tweens.add({ targets: h.spr, x: h.spr.x + 380, duration: 600, ease: 'Quad.easeIn' });
      }
      await this.wait(650);
      return true;
    }
    this.banner('Gagal kabur!', 1200);
    await this.wait(800);
    return false;
  }

  // ---------------- akibat serangan ----------------
  damage(t, n, crit) {
    t.hp = Math.max(0, t.hp - n);
    this.popNumber(t, n, crit ? '#ffd36a' : '#ffffff', crit);
    if (crit) this.popText(t, 'Kritis!', '#ffd36a', false, -30);
    this.flashUnit(t, 0xffffff);
    const kick = t.side === 'musuh' ? -14 : 14;
    if (!t.moving) this.tweens.add({ targets: t.spr, x: t.spr.x + kick, duration: 70, yoyo: true, repeat: 1 });
    if (t.side === 'musuh') this.drawEnemyBar(t);
    else this.drawCard(t);
    if (t.hp <= 0) this.time.delayedCall(260, () => this.ko(t));
  }

  heal(t, n) {
    const v = Math.min(n, t.hpMax - t.hp);
    t.hp += v;
    this.popNumber(t, v, '#8af0a0', false, true);
    if (t.side === 'kawan') this.drawCard(t);
    else this.drawEnemyBar(t);
  }

  ko(t) {
    if (t.side === 'musuh') {
      t.idle?.stop();
      t.spr.disableInteractive();
      this.sfx((a, tt) => a.whoosh(tt, 0.45, 0.5));
      this.burst(t.spr.x, t.spr.y - t.spr.displayHeight * 0.5, [0xffffff, 0xd8c8ff, 0x9a8ab8], 22);
      this.tweens.add({ targets: t.spr, alpha: 0, scaleY: t.spr.scaleY * 0.2, scaleX: t.spr.scaleX * 1.3, duration: 420, ease: 'Quad.easeIn' });
      this.tweens.add({ targets: [t.sh, t.lvT], alpha: 0, duration: 420 });
    } else this.koPose(t);
  }

  koPose(u, instant = false) {
    u.idle?.stop();
    u.idle = null;
    u.spr.setTexture(u.d.idle).setTint(0x8a8a9a).setScale(0.5);
    if (instant) u.spr.setAngle(78).setAlpha(0.85);
    else this.tweens.add({ targets: u.spr, angle: 78, alpha: 0.85, duration: 380, ease: 'Bounce.easeOut' });
    this.drawCard(u);
  }

  flashUnit(u, col) {
    u.spr.setTintFill(col);
    return this.wait(90).then(() => {
      if (u.side === 'kawan' && u.hp <= 0) u.spr.setTint(0x8a8a9a);
      else if (u.tint) u.spr.setTint(u.tint);
      else u.spr.clearTint();
    });
  }

  popNumber(u, n, color, big, heal = false) {
    const t = this.add
      .text(u.spr.x, u.spr.y - u.spr.displayHeight * 0.55, heal ? `+${n}` : `${n}`, { fontFamily: HD_BODY, fontSize: big ? '38px' : '32px', fontStyle: '800', color, stroke: '#1a1020', strokeThickness: 6 })
      .setOrigin(0.5)
      .setResolution(2)
      .setDepth(1700)
      .setScale(0.4);
    this.tweens.add({ targets: t, scale: 1, y: t.y - 28, duration: 260, ease: 'Back.easeOut' });
    this.tweens.add({ targets: t, alpha: 0, y: t.y - 46, duration: 400, delay: 750, onComplete: () => t.destroy() });
  }

  popText(u, str, color, small = false, dy = 0) {
    const t = this.add
      .text(u.spr.x, u.spr.y - u.spr.displayHeight - 4 + dy, str, { fontFamily: HD_BODY, fontSize: small ? '18px' : '20px', fontStyle: '800', color, stroke: '#1a1020', strokeThickness: 5 })
      .setOrigin(0.5)
      .setResolution(2)
      .setDepth(1700);
    this.tweens.add({ targets: t, y: t.y - 22, alpha: 0, duration: 900, delay: 450, onComplete: () => t.destroy() });
  }

  slash(t, fx) {
    const x = t.spr.x;
    const y = t.spr.y - t.spr.displayHeight * 0.5;
    const tint = fx === 'api' ? 0xff9a40 : fx === 'bayang' ? 0xb090ff : 0xffffff;
    const s = this.add.image(x, y, 'bt-slash').setBlendMode('ADD').setDepth(1100).setScale(0.35).setAngle(rnd(-50, 10)).setTint(tint);
    this.tweens.add({ targets: s, scale: 0.85, alpha: 0, duration: 300, ease: 'Quad.easeOut', onComplete: () => s.destroy() });
    this.burst(x, y, fx === 'api' ? [0xffc050, 0xff7a20, 0xe04a10] : [0xffffff, 0xffe8b0], fx === 'api' ? 26 : 12, fx === 'api' ? 1.5 : 1);
    if (fx === 'api') {
      const g = this.add.image(x, y, 'soft-dot').setTint(0xff6a20).setBlendMode('ADD').setScale(1).setAlpha(0.9).setDepth(1090);
      this.tweens.add({ targets: g, scale: 4, alpha: 0, duration: 500, onComplete: () => g.destroy() });
    }
  }

  burst(x, y, tint, n, speed = 1) {
    const p = this.add
      .particles(x, y, 'soft-dot', {
        speed: { min: 70 * speed, max: 240 * speed },
        lifespan: { min: 280, max: 520 },
        scale: { start: 0.24, end: 0 },
        tint,
        blendMode: 'ADD',
        emitting: false,
      })
      .setDepth(1101);
    p.explode(n);
    this.time.delayedCall(800, () => p.destroy());
  }

  // Butiran air (atau kilau penyembuh) jatuh di sekitar sasaran
  waterFx(t, tint = null) {
    const top = t.spr.y - t.spr.displayHeight - 20;
    const p = this.add
      .particles(t.spr.x, top, 'soft-dot', {
        x: { min: -40, max: 40 },
        y: { min: -10, max: 10 },
        speedY: { min: 80, max: 170 },
        lifespan: 700,
        scale: { start: 0.2, end: 0.05 },
        alpha: { start: 1, end: 0 },
        tint: tint ? [tint, 0xffffff] : [0x9fe8ff, 0x5ac8ff, 0xffffff],
        blendMode: 'ADD',
        frequency: 18,
      })
      .setDepth(1101);
    const g = this.add.image(t.spr.x, t.spr.y - t.spr.displayHeight * 0.45, 'soft-dot').setTint(tint ?? 0x7fe0ff).setBlendMode('ADD').setScale(0.5).setAlpha(0.8).setDepth(1090);
    this.tweens.add({ targets: g, scale: 3.2, alpha: 0, duration: 800, onComplete: () => g.destroy() });
    this.time.delayedCall(520, () => p.stop());
    this.time.delayedCall(1400, () => p.destroy());
  }

  // ---------------- akhir pertarungan ----------------
  writeBack(minHp) {
    for (const h of this.heroes) {
      h.m.hp = Math.max(h.hp, minHp);
      h.m.tp = h.tp;
    }
  }

  async victory() {
    this.over = true;
    this.hideMenu();
    this.autoBtn.set('');
    this.setActive(null);
    this.audio?.seq.play('sunyi');
    this.sfx((a, t) => a.menang(t + 0.1));
    for (const h of this.heroes.filter(alive)) {
      this.tweens.add({ targets: h.spr, y: h.y - 16, duration: 160, yoyo: true, repeat: 2, ease: 'Quad.easeOut' });
    }

    const lines = [];
    // Kepeng & barang
    let kep = 0;
    const drops = {};
    for (const e of this.enemies) {
      kep += Math.round(e.d.kepeng * (1 + 0.15 * (e.lv - 1)));
      for (const [k, ch] of e.d.drops ?? []) if (Math.random() < ch) drops[k] = (drops[k] ?? 0) + 1;
    }
    this.party.kepeng += kep;
    for (const [k, n] of Object.entries(drops)) this.party.items[k] = (this.party.items[k] ?? 0) + n;

    // EXP tiap anggota (dihitung dari level masing-masing)
    this.writeBack(1);
    for (const h of this.heroes) {
      const m = h.m;
      if (!alive(h)) {
        lines.push({ t: `${h.name} pingsan, tidak dapat EXP`, c: '#ff9a7a' });
        continue;
      }
      const gain = this.enemies.reduce((s, e) => s + xpGain(e.d.xp, e.lv, m.lv), 0);
      m.xp += gain;
      const lv0 = m.lv;
      // Naik level hanya menaikkan HP maksimal; HP sekarang tidak ikut terisi (harus istirahat)
      while (m.xp >= XP_LEVEL && m.lv < MAX_LV) {
        m.xp -= XP_LEVEL;
        m.lv++;
      }
      lines.push({ t: `${h.name}  +${gain} EXP   (Lv ${m.lv} · ${m.xp}/${XP_LEVEL})`, c: '#f6f0e2' });
      h.hpMax = statsOf(m).hp;
      h.tpMax = statsOf(m).tp;
      this.drawCard(h);
      if (m.lv > lv0) {
        const a = statsOf({ id: m.id, lv: lv0 });
        const b = statsOf(m);
        lines.push({ t: `★ ${h.name} naik ke Lv ${m.lv}!  HP maks +${b.hp - a.hp}  Serang +${b.atk - a.atk}  Tahan +${b.def - a.def}`, c: '#ffd36a' });
        for (const j of h.d.jurus) if (j.lv > lv0 && j.lv <= m.lv) lines.push({ t: `✦ ${h.name} menguasai jurus ${JURUS[j.id].name}!`, c: '#9fe0ff' });
        this.sfx((au, t) => au.bonang(t + 1.6, 880, 0.4));
      }
    }
    lines.push({ t: `Kepeng +${kep}   (punya ${this.party.kepeng})`, c: '#e8d6a8' });
    for (const [k, n] of Object.entries(drops)) lines.push({ t: `Dapat ${ITEMS[k].name} ×${n}`, c: '#8af0a0' });

    await this.wait(700);
    await this.showBox('MENANG!', lines, '#f0d08a');
    this.leave('menang');
  }

  // Kembali ke scene cerita yang ditidurkan (pertarungan cerita / pertemuan di peta jelajah)
  finish(result) {
    if (this.finished) return;
    this.finished = true;
    this.cameras.main.fadeOut(450, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      const key = this.story;
      this.scene.wake(key);
      this.game.events.emit('battle-end', result);
      this.scene.stop();
    });
  }

  async defeat() {
    this.over = true;
    this.hideMenu();
    this.autoBtn.set('');
    this.setActive(null);
    if (this.loseOk) {
      // Kalah yang memang bagian dari cerita
      await this.wait(900);
      this.writeBack(1);
      return this.finish('kalah');
    }
    this.audio?.seq.play('sunyi');
    this.sfx((a, t) => a.gong(t, 40, 1));
    const shade = this.add.rectangle(480, 270, 960, 540, 0x000000, 0).setDepth(1900);
    this.tweens.add({ targets: shade, fillAlpha: 0.55, duration: 900 });
    await this.wait(700);
    const t1 = this.add.text(480, 190, 'Kalah...', { fontFamily: HD_TITLE, fontSize: '44px', fontStyle: '700', color: '#e9c8b8' }).setOrigin(0.5).setResolution(2).setDepth(2000).setAlpha(0);
    const t2 = this.add
      .text(480, 240, 'Banyu dan kawan-kawan tidak sanggup lagi bertarung.', { fontFamily: HD_BODY, fontSize: '19px', fontStyle: '700', color: '#d8cfbf' })
      .setOrigin(0.5)
      .setResolution(2)
      .setDepth(2000)
      .setAlpha(0);
    this.tweens.add({ targets: [t1, t2], alpha: 1, duration: 600 });
    await this.wait(600);
    const again = new Btn(this, 355, 310, 230, 52, { depth: 2001, size: 17 });
    const back = new Btn(this, 605, 310, 250, 52, { depth: 2001, size: 17 });
    again.set('Ulangi Pertarungan', null, () => {
      this.registry.set('party', JSON.parse(JSON.stringify(this.snapshot)));
      this.scene.restart(this.data0);
    });
    // Seperti JRPG klasik: kalah = bangun lagi di tempat istirahat terakhir.
    // Pertarungan cerita (bos): ulangi, atau kembali ke layar judul untuk memuat simpanan.
    const restAt = this.registry.get('flags')?.restAt ?? 'kalisari';
    const kota = restAt.startsWith('kota:') ? restAt.slice(5) : null; // penginapan di peta dunia
    const boss = this.story && !this.data0.random;
    const stopStory = () => this.story && this.scene.stop(this.story);
    if (boss) {
      back.set('Ke Layar Judul', 'muat simpanan terakhir', () => {
        this.registry.set('party', JSON.parse(JSON.stringify(this.snapshot)));
        stopStory();
        this.scene.start('Title');
      });
    } else
      back.set('Bangun di Tempat Istirahat', kota ? `Penginapan ${TEMPAT_ID[kota]?.name.split(',')[0] ?? ''}` : REST_NAME[restAt] ?? 'Tempat istirahat', () => {
        const p = JSON.parse(JSON.stringify(this.snapshot));
        restParty(p);
        this.registry.set('party', p);
        this.registry.set('encLeft', null);
        this.cameras.main.fadeOut(400, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', () => {
          stopStory();
          if (kota) this.scene.start('World', { at: kota, bangun: true });
          else this.scene.start('Field', { map: restAt, spawn: 'istirahat', bangun: true });
        });
      });
    this.mode = 'menu';
    this.grid = [again, back, new Btn(this, -999, -999, 1, 1), new Btn(this, -999, -999, 1, 1)];
    this.focusIdx = 0;
    again.setFocus(!this.touchMode());
    this.menuBack = false;
  }

  // Kotak hasil di tengah layar, tunggu ketukan
  async showBox(title, lines, col) {
    const h = 104 + lines.length * 30;
    const c = this.add.container(480, Math.min(236, 404 - h / 2 - 6)).setDepth(2000).setAlpha(0).setScale(0.92);
    const g = this.add.graphics();
    g.fillStyle(0x0a0e1e, 0.94).fillRoundedRect(-320, -h / 2, 640, h, 14);
    g.lineStyle(2, GOLD, 0.95).strokeRoundedRect(-320, -h / 2, 640, h, 14);
    c.add(g);
    c.add(this.add.text(0, -h / 2 + 34, title, { fontFamily: HD_TITLE, fontSize: '36px', fontStyle: '700', color: col }).setOrigin(0.5).setResolution(2).setLetterSpacing(3));
    lines.forEach((l, i) => {
      c.add(this.add.text(-292, -h / 2 + 70 + i * 30, l.t, { fontFamily: HD_BODY, fontSize: '18px', fontStyle: '800', color: l.c }).setResolution(2));
    });
    const hint = this.add.text(0, h / 2 - 20, 'Ketuk untuk lanjut', { fontFamily: HD_BODY, fontSize: '14px', fontStyle: '700', color: '#9fb0cc' }).setOrigin(0.5).setResolution(2).setAlpha(0);
    c.add(hint);
    this.tweens.add({ targets: c, alpha: 1, scale: 1, duration: 320, ease: 'Back.easeOut' });
    await this.wait(900);
    this.tweens.add({ targets: hint, alpha: 1, duration: 300, yoyo: true, hold: 500, repeat: -1 });
    await this.tapToContinue();
  }

  tapToContinue() {
    return new Promise((res) => {
      const z = this.add.zone(480, 270, 960, 540).setInteractive().setDepth(3000);
      this.mode = 'tap';
      this.tapResolve = () => {
        this.tapResolve = null;
        this.mode = null;
        z.destroy();
        res();
      };
      z.on('pointerdown', () => this.tapResolve?.());
    });
  }

  leave(kind) {
    if (kind === 'kabur') this.writeBack(1);
    this.registry.set('encLeft', kind === 'kabur' ? 500 + Math.random() * 400 : 900 + Math.random() * 800);
    if (this.story) return this.finish(kind);
    this.cameras.main.fadeOut(450, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('World', { at: this.back.at, pos: this.back.pos, dir: this.back.dir }));
  }
}
