// PETA DUNIA NUSANTARA: seluruh kepulauan dalam satu peta pixel raksasa (360 x 200 petak).
// Banyu berjalan kaki di daratan. Setelah punya kapal Si Camar, ia bisa berlayar bebas ke pulau mana pun
// dan turun di pantai mana saja. Tempat (desa, kota, pelabuhan, benteng, gua, candi) dimasuki dengan
// berjalan ke ikonnya. Monster muncul di alam liar sesuai daerah (dan makin kuat di pulau yang jauh).
import { hdCamera, HD_BODY, HD_TITLE } from '../ui.js';
import { Dialog } from '../dialog.js';
import { softTextures } from '../fxhd.js';
import { Pad } from '../field/pad.js';
import { getFlags, loadFieldSprites, loadingText, Objective, placeBanner } from '../field/common.js';
import { getParty, statsOf, rollEncounter, restParty, partyLevel, ZONES, MONSTERS, HEROES, ITEMS } from '../battle/data.js';
import { saveGame } from '../save.js';
import { FieldScene } from './FieldScene.js';
import { CERITA2 } from '../field/cerita2.js';
import { KOTA, kabar } from '../field/kota.js';
import { T, W, H, AIR, DARAT_BISA, GUNUNG_API, generate, buatJalan, labuh } from '../field/nusantara.js';
import { TEMPAT, TEMPAT_ID, JALAN, locked, visible } from '../field/tempat.js';
import { Pelukis, makeIcons, makeRombongan, petaKecil, SEL, POT } from '../field/dunia-gambar.js';
import * as D from '../field/dalang.js';

const TS = SEL; // piksel per petak
const CH = SEL * POT; // piksel per potongan peta
const NX = Math.ceil(W / POT);
const NY = Math.ceil(H / POT);
const ZOOM = 3;
const LAJU = { jalan: 58, lari: 100, kapal: 105, kapalCepat: 150 };
const FR = { down: 0, up: 3, side: 6 };
const STEP = [0, 1, 0, 2];
const AMAN = 3.2; // petak: tidak ada monster sedekat ini dari tempat
const NEAREST = () => Phaser.Textures.FilterMode.NEAREST;
const inR = (u, r) => u.x >= r.x && u.x <= r.x + r.w && u.y >= r.y && u.y <= r.y + r.h;

// Tujuan cerita saat ini -> tempat yang ditandai di peta
const TUJU = { ikan: 'bengkel', serangan: 'kalisari', abu: 'kalisari', sela: 'markas', rempah: 'rempah', pura: 'pura', tempa: 'markas', padang: 'padang', armada: 'armada', kawah: 'kawah' };

// Nama tempat yang ditulis di bawah titiknya di peta penuh (supaya tidak bertumpuk)
const PETA_BAWAH = new Set(['bengkel', 'kawah', 'padang', 'pandan', 'blambang', 'lontar', 'pura', 'lada']);

const BESAR = new Set(['kota', 'istana', 'pelabuhan', 'desa']);
const SUMBANG = 50;
const ST_LABEL = { dikuasai: ['diduduki Bayang', '#ff9a7a'], terbakar: ['dijarah', '#b8b0a8'], pesta: ['berpesta', '#ffe08a'], wabah: ['wabah monster', '#d8a8ff'] };
const namaK = (t) => t.name.split(',')[0];

const NAMA_PULAU = { wilwa: 'Tanah Wilwa', garam: 'Tanah Wilwa', swarna: 'Pulau Swarna', raya: 'Tanjung Raya', ugi: 'Tanah Ugi', sela: 'Pulau Sela', pura: 'Nusa Pura', lontar: 'Nusa Lontar', rempah: 'Kepulauan Rempah', kecil: 'Pulau Karang' };

// Geografi dibuat sekali saja (dipakai ulang tiap kali peta dunia dibuka)
let DUNIA = null;
export function dunia() {
  if (DUNIA) return DUNIA;
  const G = generate(TEMPAT);
  buatJalan(G, JALAN.map(([a, b]) => [TEMPAT_ID[a].at, TEMPAT_ID[b].at]));
  DUNIA = { G, pel: new Pelukis(G) };
  return DUNIA;
}
// Potongan peta yang sudah dilukis (tekstur) disimpan lintas adegan; yang lama dibuang
const LUKISAN = new Map();

const tile = (v) => Math.floor(v / TS);
const kaki = ([tx, ty]) => [tx * TS + 8, ty * TS + 12];
const pusat = ([tx, ty]) => [tx * TS + 8, ty * TS + 8];

export class WorldScene extends Phaser.Scene {
  constructor() {
    super('World');
  }

  init(data) {
    this.at = TEMPAT_ID[data.at] ? data.at : 'kalisari';
    this.pos0 = data.peta === 'nusantara' ? data.pos ?? null : null;
    this.dir0 = data.dir ?? 'down';
    this.muat = !!data.muat;
    this.naik0 = !!data.naik;
    this.bangun = !!data.bangun;
  }

  preload() {
    hdCamera(this.cameras.main);
    loadFieldSprites(this);
    loadingText(this);
  }

  create() {
    this.flags = getFlags(this);
    this.flags.bab ??= 1;
    this.audio = this.registry.get('audio');
    this.party = getParty(this);
    this.busy = false;
    this.leaving = false;
    this.diKota = false;
    this.mapId = this.at;
    softTextures(this);
    const { G, pel } = dunia();
    this.G = G;
    this.pel = pel;

    this.cam = this.cameras.main;
    this.cam.setZoom(ZOOM).setBounds(0, 0, W * TS, H * TS).setBackgroundColor('#1f4f8f').setRoundPixels(true);
    this.uiCam = hdCamera(this.cameras.add(0, 0, 1920, 1080));
    this.worldL = this.add.layer();
    this.uiL = this.add.layer();
    this.cam.ignore(this.uiL);
    this.uiCam.ignore(this.worldL);
    this.W = (o) => (this.worldL.add(o), o);
    this.U = (o) => (this.uiL.add(o), o);

    makeIcons(this);
    makeRombongan(this);
    this.dn = D.siapkan(this.flags);
    this.rbSpr = new Map();
    this.antre = [];
    this.dmAkum = 0;
    this.textures.get('banyu-px').setFilter(NEAREST());
    this.makeSmallTex();
    this.chunks = new Map();

    this.placeStart();
    this.makePlaces();
    this.makeActors();
    this.makeFx();
    this.cam.startFollow(this.naik ? this.ship : this.player, true, 0.2, 0.2, 0, this.naik ? 0 : 8);
    this.updateChunks(true);

    // UI
    this.dialog = new Dialog(this, 300);
    this.U(this.dialog.root);
    this.pad = new Pad(this, this.U);
    this.pad.onAction = () => this.action();
    this.goal = new Objective(this, this.U);
    this.makeHud();
    this.makeButtons();
    this.makeMarker();
    this.makeLangit();
    this.segarkanKota();
    this.pengaruh = D.pengaruhMonster(this.dn, this.px / TS, this.py / TS, this.naik);
    if (!this.pos0 || this.muat) placeBanner(this, this.U, this.naik ? 'Laut Nusantara' : this.pulauDi(this.px, this.py));

    this.enc = this.registry.get('encLeft') ?? 380 + Math.random() * 250;
    this.prefetchBattle();

    const onWake = () => {
      this.cam.resetFX();
      this.uiCam.resetFX();
      this.cam.fadeIn(400, 0, 0, 0);
      this.uiCam.fadeIn(400, 0, 0, 0);
      this.party = getParty(this);
      this.makeHud();
      this.musik();
    };
    this.events.on('wake', onWake);
    this.events.once('shutdown', () => this.events.off('wake', onWake));

    this.musik();
    this.cam.fadeIn(500, 0, 0, 0);
    this.time.delayedCall(300, () => this.autosave());
    this.time.delayedCall(600, () => this.pembuka());
  }

  musik() {
    this.audio?.seq.play(this.diKota ? 'desa' : this.naik ? 'laut' : 'dunia');
  }

  // ---------------- posisi awal ----------------
  placeStart() {
    const f = this.flags;
    const t = TEMPAT_ID[this.at];
    this.naik = false;
    this.dir = this.dir0;
    let kp = f.kapalPos ?? null;
    if (this.pos0) {
      [this.px, this.py] = this.pos0;
      this.naik = this.naik0 && !!f.kapal;
      if (this.naik) kp = [tile(this.px), tile(this.py)];
      if (!this.bisa(this.px, this.py)) this.pos0 = null; // peta berubah sejak disimpan
    }
    if (!this.pos0) {
      if (this.naik0 && f.kapal) {
        kp = labuh(this.G, t.at);
        this.naik = true;
        [this.px, this.py] = pusat(kp);
      } else {
        this.naik = false;
        [this.px, this.py] = kaki(t.keluar ?? this.keluarDari(t.at, BESAR.has(t.ikon)));
        this.dir = 'down';
      }
    }
    if (f.kapal && !kp) kp = labuh(this.G, TEMPAT_ID.markas.at);
    f.kapalPos = kp;
  }

  // Petak darat terdekat di sekitar tempat (untuk muncul saat keluar)
  keluarDari([x, y], besar = false) {
    for (const [dx, dy] of [...(besar ? [[0, 2]] : []), [0, 1], [1, 0], [-1, 0], [0, -1], [0, 2], [1, 1], [-1, 1], [2, 0], [-2, 0]]) {
      const tx = x + dx;
      const ty = y + dy;
      if (DARAT_BISA(this.G.ter[ty * W + tx]) && !TEMPAT.some((p) => p.at[0] === tx && p.at[1] === ty)) return [tx, ty];
    }
    return [x, y + 1];
  }

  // ---------------- peta (potongan) ----------------
  fokus() {
    return this.naik ? [this.ship.x, this.ship.y] : [this.px, this.py];
  }

  updateChunks(all) {
    const [fx, fy] = this.fokus();
    const c0 = Math.max(0, Math.floor((fx - 400) / CH));
    const c1 = Math.min(NX - 1, Math.floor((fx + 400) / CH));
    const r0 = Math.max(0, Math.floor((fy - 250) / CH));
    const r1 = Math.min(NY - 1, Math.floor((fy + 250) / CH));
    let painted = 0;
    for (let cy = r0; cy <= r1; cy++) {
      for (let cx = c0; cx <= c1; cx++) {
        const k = cy * NX + cx;
        if (this.chunks.has(k)) continue;
        const key = `dn-${cx}-${cy}`;
        if (!this.textures.exists(key)) {
          if (!all && painted >= 1) continue;
          this.textures.addCanvas(key, this.pel.paint(cx, cy)).setFilter(NEAREST());
          painted++;
        }
        LUKISAN.set(key, this.time.now);
        const img = this.W(this.add.image(cx * CH, cy * CH, key).setOrigin(0).setDepth(-1000));
        this.chunks.set(k, { cx, cy, key, img });
      }
    }
    // buang potongan yang jauh dari layar
    const pcx = Math.floor(fx / CH);
    const pcy = Math.floor(fy / CH);
    for (const [k, c] of this.chunks) {
      if (Math.abs(c.cx - pcx) > 3 || Math.abs(c.cy - pcy) > 2) {
        c.img.destroy();
        this.chunks.delete(k);
      }
    }
    if (LUKISAN.size > 44) {
      const dipakai = new Set([...this.chunks.values()].map((c) => c.key));
      const lama = [...LUKISAN.entries()].filter(([key]) => !dipakai.has(key)).sort((a, b) => a[1] - b[1]);
      for (const [key] of lama.slice(0, LUKISAN.size - 34)) {
        this.textures.remove(key);
        LUKISAN.delete(key);
      }
    }
  }

  terAt(x, y) {
    const tx = tile(x);
    const ty = tile(y);
    if (tx < 0 || ty < 0 || tx >= W || ty >= H) return T.GUNUNG;
    return this.G.ter[ty * W + tx];
  }

  bisa(x, y, naik = this.naik) {
    if (naik) {
      const r = 5;
      return AIR(this.terAt(x - r, y - r)) && AIR(this.terAt(x + r, y - r)) && AIR(this.terAt(x - r, y + r)) && AIR(this.terAt(x + r, y + r));
    }
    return DARAT_BISA(this.terAt(x - 4, y)) && DARAT_BISA(this.terAt(x + 4, y)) && DARAT_BISA(this.terAt(x - 4, y - 4)) && DARAT_BISA(this.terAt(x + 4, y - 4));
  }

  zonaDi(x, y) {
    const i = tile(y) * W + tile(x);
    const z = this.G.zona[i];
    const t = this.G.ter[i];
    if (z !== 'wilwa') return ZONES[z] ? z : 'laut';
    if (tile(x) >= 190) return 'kota';
    if (t === T.PASIR) return 'pesisir';
    if (t === T.HUTAN || t === T.BUKIT || t === T.ABU || t === T.RIMBA) return 'lereng';
    return 'sawah';
  }

  pulauDi(x, y) {
    return NAMA_PULAU[this.G.isl[tile(y) * W + tile(x)]] ?? 'Laut Nusantara';
  }

  // ---------------- objek di peta ----------------
  makeSmallTex() {
    const mk = (key, w, h, draw) => {
      if (this.textures.exists(key)) return;
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      draw(c.getContext('2d'));
      this.textures.addCanvas(key, c).setFilter(NEAREST());
    };
    mk('px-kilau', 3, 1, (g) => {
      g.fillStyle = '#e8f6ff';
      g.fillRect(0, 0, 3, 1);
    });
    mk('px-asap', 6, 6, (g) => {
      g.fillStyle = '#8a8484';
      g.fillRect(1, 0, 4, 6);
      g.fillRect(0, 1, 6, 4);
      g.fillStyle = '#a8a2a0';
      g.fillRect(1, 1, 2, 2);
    });
    mk('px-bayang', 12, 4, (g) => {
      g.fillStyle = 'rgba(0,0,0,0.35)';
      g.fillRect(2, 0, 8, 4);
      g.fillRect(0, 1, 12, 2);
    });
    mk('px-api', 4, 4, (g) => {
      g.fillStyle = '#ffb040';
      g.fillRect(1, 0, 2, 4);
      g.fillRect(0, 1, 4, 2);
      g.fillStyle = '#fff0a0';
      g.fillRect(1, 1, 2, 2);
    });
  }

  makePlaces() {
    this.places = [];
    for (const t of TEMPAT) {
      if (!visible(t, this.flags)) continue;
      const [tx, ty] = t.at;
      const x = tx * TS + 8;
      const y = ty * TS + (t.laut ? 12 : 15);
      const img = this.W(this.add.image(x, y, `ikon-${t.ikon}`).setOrigin(0.5, 1).setDepth(y));
      if (t.laut) this.tweens.add({ targets: img, y: y + 2, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      const label = this.U(
        this.add
          .text(0, 0, t.name, { fontFamily: HD_BODY, fontSize: '15px', fontStyle: '800', color: locked(t, this.flags) ? '#d8cbb0' : '#fff4d6' })
          .setOrigin(0.5, 1)
          .setResolution(2)
          .setShadow(0, 2, 'rgba(0,0,0,0.95)', 4, false, true)
          .setDepth(40)
          .setAlpha(0),
      );
      const glow = this.U(this.add.image(0, 0, 'soft-dot').setTint(0xff9a40).setScale(t.laut ? 0 : 1.1).setAlpha(0).setDepth(2).setBlendMode(Phaser.BlendModes.ADD));
      this.places.push({ t, x, y: ty * TS + 8, img, label, glow, shown: false });
    }
  }

  makeActors() {
    // Kapal Si Camar
    const kp = this.flags.kapalPos;
    const [sx, sy] = this.naik ? [this.px, this.py] : kp ? pusat(kp) : [-99, -99];
    this.ship = this.W(this.add.sprite(sx, sy, 'kapal-px', 0).setOrigin(0.5, 0.7).setDepth(sy).setVisible(!!this.flags.kapal));
    this.tweens.add({ targets: this.ship, angle: { from: -3, to: 3 }, duration: 1200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    // Banyu (pixel)
    this.walkT = 0;
    this.pShadow = this.W(this.add.image(this.px, this.py, 'px-bayang').setDepth(1));
    this.player = this.W(this.add.sprite(this.px, this.py, 'banyu-px', 0).setOrigin(0.5, 23 / 24));
    this.player.setVisible(!this.naik);
    this.pShadow.setVisible(!this.naik);
    this.animate(false);
  }

  makeFx() {
    // Kilau air di sekitar kamera
    this.kilau = [];
    for (let i = 0; i < 26; i++) this.kilau.push(this.W(this.add.image(0, 0, 'px-kilau').setDepth(-900).setAlpha(0).setVisible(false)));
    this.kilauT = 0;
    // Gunung api + asap (Kawah Suci paling besar)
    GUNUNG_API.forEach(([gx, gy], i) => {
      const besar = i === 0;
      const key = besar ? 'gunung-api-besar' : 'gunung-api';
      const yb = gy * TS + (besar ? 50 : 30);
      this.W(this.add.image(gx * TS + 8, yb, key).setOrigin(0.5, 1).setDepth(yb));
      const yTop = yb - this.textures.get(key).getSourceImage().height;
      this.W(
        this.add
          .particles(gx * TS + 8, yTop + 2, 'px-asap', {
            lifespan: besar ? 4200 : 3000,
            speedY: { min: -9, max: -5 },
            speedX: { min: 1, max: 4 },
            scale: { start: besar ? 1 : 0.7, end: besar ? 2.6 : 1.6 },
            alpha: { start: besar && (this.flags.bab ?? 1) >= 4 ? 0.85 : 0.6, end: 0 },
            frequency: besar ? 260 : 700,
            x: { min: -3, max: 3 },
            advance: 4000,
          })
          .setDepth(5000),
      );
      if (besar && (this.flags.bab ?? 1) >= 5 && !this.flags.tamat) {
        this.W(this.add.particles(gx * TS + 8, yTop + 3, 'px-api', { lifespan: 900, speedY: { min: -18, max: -8 }, speedX: { min: -6, max: 6 }, alpha: { start: 1, end: 0 }, frequency: 160 }).setDepth(5001));
      }
    });
    // Desa Kalisari terbakar / berasap
    const ks = TEMPAT_ID.kalisari.at;
    const tahap = this.flags.tahap;
    const terbakar = tahap === 'serangan' || tahap === 'abu';
    if (terbakar || (this.flags.bab ?? 1) === 2) {
      this.W(
        this.add
          .particles(ks[0] * TS + 8, ks[1] * TS + 4, 'px-asap', { lifespan: 3500, speedY: { min: -10, max: -6 }, speedX: { min: 1, max: 4 }, scale: { start: 0.8, end: 2.2 }, alpha: { start: terbakar ? 0.8 : 0.4, end: 0 }, frequency: terbakar ? 180 : 500, advance: 3000 })
          .setDepth(5000),
      );
      if (terbakar) this.W(this.add.particles(ks[0] * TS + 8, ks[1] * TS + 8, 'px-api', { lifespan: 700, speedY: { min: -14, max: -6 }, speedX: { min: -5, max: 5 }, alpha: { start: 1, end: 0 }, frequency: 120, x: { min: -8, max: 8 } }).setDepth(5001));
    }
    // Bayangan awan yang berarak
    this.clouds = [0, 1, 2].map((i) => this.W(this.add.image(this.px - 300 + i * 260, this.py - 120 + i * 90, 'soft-dot').setTint(0x0c1a26).setScale(9, 5).setAlpha(0.12).setDepth(4000)));
  }

  // ---------------- HUD ----------------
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
    this.menuBtn = { x: x0 + 208 - 104, y: 10 + h + 6, w: 104, h: 34 };
    this.petaBtn = { x: this.menuBtn.x - 96, y: this.menuBtn.y, w: 90, h: 34 };
    for (const [b, s] of [[this.menuBtn, 'Menu'], [this.petaBtn, 'Peta']]) {
      g.fillStyle(0x1c2a4c, 0.88).fillRoundedRect(b.x, b.y, b.w, b.h, 8).lineStyle(1.5, 0xf0d08a, 0.75).strokeRoundedRect(b.x, b.y, b.w, b.h, 8);
      txt(b.x + b.w / 2, b.y + 8, s, 15, '#f6f0e2', 0.5);
    }
    // nama daerah di bawah tombol
    this.daerahT = this.add.text(950, this.menuBtn.y + 44, this.daerahLama ?? '', { fontFamily: HD_BODY, fontSize: '13px', fontStyle: '800', color: '#e8dcc0' }).setOrigin(1, 0).setResolution(2).setShadow(0, 2, 'rgba(0,0,0,0.9)', 3, false, true);
    this.hud.add(this.daerahT);
    this.jamT = this.add.text(950, this.menuBtn.y + 62, '', { fontFamily: HD_BODY, fontSize: '12px', fontStyle: '800', color: '#ffe7a8' }).setOrigin(1, 0).setResolution(2).setShadow(0, 2, 'rgba(0,0,0,0.9)', 3, false, true);
    this.hud.add(this.jamT);
    this.jamLama = '';
    this.perbaruiJam();
  }

  makeButtons() {
    this.input.on('pointerdown', (p) => {
      if (this.busy || this.leaving || this.panel) return;
      const u = { x: p.x / 2, y: p.y / 2 };
      if (inR(u, this.menuBtn)) this.bukaMenu();
      else if (inR(u, this.petaBtn)) this.bukaPeta();
    });
    this.input.keyboard?.on('keydown', (e) => {
      if (this.busy || this.leaving || this.panel) return;
      if (['m', 'M', 'b', 'B'].includes(e.key)) this.bukaMenu();
      else if (['p', 'P'].includes(e.key)) this.bukaPeta();
    });
  }

  async bukaMenu() {
    await this.openMenu();
    this.makeHud();
    this.autosave();
  }

  autosave() {
    if (this.leaving || !this.sys.isActive()) return false;
    return saveGame(this, { scene: 'World', peta: 'nusantara', at: this.at, pos: [Math.round(this.px), Math.round(this.py)], dir: this.dir, naik: this.naik });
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

  // Penanda tujuan: segitiga emas di atas tempat, atau panah di tepi layar kalau tempatnya jauh
  makeMarker() {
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
      this.textures.addCanvas('tanda', c).setFilter(Phaser.Textures.FilterMode.LINEAR);
    }
    this.tanda = this.U(this.add.image(0, 0, 'tanda').setScale(0.55).setDepth(45).setVisible(false));
    this.panah = this.U(this.add.image(0, 0, 'tanda').setScale(0.6).setDepth(45).setVisible(false).setAlpha(0.9));
    this.panahT = this.U(
      this.add
        .text(0, 0, '', { fontFamily: HD_BODY, fontSize: '12px', fontStyle: '800', color: '#ffe7a8', align: 'center' })
        .setOrigin(0.5)
        .setResolution(2)
        .setShadow(0, 2, 'rgba(0,0,0,0.9)', 3, false, true)
        .setDepth(45)
        .setVisible(false),
    );
  }

  tujuan() {
    const id = TUJU[this.flags.tahap] ?? (this.flags.tahap ? null : 'bengkel');
    return this.places.find((p) => p.t.id === id) ?? null;
  }

  // Tulisan & penanda di lapisan UI mengikuti posisi di peta
  updateOverlay(time) {
    const v = this.cam.worldView;
    const sx = (x) => ((x - v.x) * ZOOM) / 2;
    const sy = (y) => ((y - v.y) * ZOOM) / 2;
    const [fx, fy] = this.fokus();
    for (const p of this.places) {
      const d = Math.hypot(p.x - fx, p.y - fy) / TS;
      const show = d < 9;
      if (show && !(this.flags.kenal ?? []).includes(p.t.id)) this.flags.kenal = [...(this.flags.kenal ?? []), p.t.id];
      if (show !== p.shown) {
        p.shown = show;
        this.tweens.add({ targets: p.label, alpha: show ? 1 : 0, duration: 250 });
      }
      if (p.shown || p.label.alpha > 0) p.label.setPosition(sx(p.x), sy(p.img.y - p.img.height - 2));
      if (this.gelap > 0.05 && d < 22 && !p.t.laut && !(p.t.kota && this.dn.kota[p.t.id]?.st === 'terbakar')) p.glow.setVisible(true).setPosition(sx(p.x), sy(p.img.y - p.img.height / 2)).setAlpha(this.gelap * (0.55 + Math.sin(time / 300 + p.x) * 0.08));
      else p.glow.setVisible(false);
    }
    const tj = this.tujuan();
    if (!tj || this.busy) {
      this.tanda.setVisible(false);
      this.panah.setVisible(false);
      this.panahT.setVisible(false);
      return;
    }
    const ux = sx(tj.x);
    const uy = sy(tj.img.y - tj.img.height) - 30 - Math.abs(Math.sin(time / 260)) * 7;
    const onScreen = ux > 20 && ux < 940 && uy > 20 && uy < 520;
    this.tanda.setVisible(onScreen).setPosition(ux, uy);
    this.panah.setVisible(!onScreen);
    this.panahT.setVisible(!onScreen);
    if (!onScreen) {
      const cx = 450;
      const cy = 300;
      const a = Math.atan2(sy(tj.y) - cy, ux - cx);
      const px = cx + Math.cos(a) * 360;
      const py = cy + Math.sin(a) * 185;
      this.panah.setPosition(px, py).setRotation(a - Math.PI / 2);
      const jarak = Math.round(Math.hypot(tj.x - fx, tj.y - fy) / TS);
      this.panahT.setPosition(px - Math.cos(a) * 34, py - Math.sin(a) * 30).setText(`${tj.t.name.split(',')[0]}\n${jarak} langkah`);
    }
  }

  // ---------------- gerak ----------------
  update(time, dt) {
    dt = Math.min(dt, 50);
    this.updateChunks(false);
    this.updateKilau(dt);
    const [fx, fy] = this.fokus();
    for (const c of this.clouds) {
      c.x += (5 * dt) / 1000;
      if (c.x > fx + 420 || Math.abs(c.y - fy) > 400) {
        c.x = fx - 420;
        c.y = fy - 200 + Math.random() * 400;
      }
    }
    this.updateOverlay(time);
    this.syncRombongan(time);
    this.tampilBerita();
    if (this.busy || this.leaving) return this.animate(false);

    const m = this.pad.read();
    const moving = m.x !== 0 || m.y !== 0;
    if (moving) {
      const sp = ((this.naik ? (m.run ? LAJU.kapalCepat : LAJU.kapal) : m.run ? LAJU.lari : LAJU.jalan) * dt * (this.lajuX ?? 1)) / 1000;
      const nx = this.px + m.x * sp;
      const ny = this.py + m.y * sp;
      const [ox, oy] = [this.px, this.py];
      if (this.bisa(nx, ny)) [this.px, this.py] = [nx, ny];
      else if (m.x && this.bisa(nx, this.py)) this.px = nx;
      else if (m.y && this.bisa(this.px, ny)) this.py = ny;
      if (Math.abs(m.x) > Math.abs(m.y) * 0.85) this.dir = m.x < 0 ? 'left' : 'right';
      else this.dir = m.y < 0 ? 'up' : 'down';
      if (this.px === ox && this.py === oy && (this.naik ? this.cobaTurun(m) : this.cobaNaik(m))) return;
      this.walkT += dt * (m.run ? 1.6 : 1);
      const moved = Math.hypot(this.px - ox, this.py - oy);
      this.waktuJalan(dt, moved);
      if (this.cekTemu()) return;
      if (moved > 0) {
        // Masuk tempat dengan berjalan ke ikonnya
        const p = this.naik ? null : this.tempatDi(this.px, this.py);
        if (p) return this.masuk(p);
        if (this.cekLaut()) return;
        // Hitung mundur pertemuan monster (hanya di alam liar)
        if (!this.dekatTempat()) {
          const tt = this.terAt(this.px, this.py);
          const k = this.naik ? 0.85 : tt === T.JALAN ? 0.35 : tt === T.HUTAN || tt === T.RIMBA ? 1.3 : 1;
          this.enc -= moved * 1.6 * k * (this.pengaruh?.kali ?? 1);
          this.registry.set('encLeft', this.enc);
          if (this.enc <= 0) return this.encounter();
        }
      }
    } else {
      this.walkT = 0;
      this.waktuJalan(dt, 0);
      if (this.cekTemu()) return;
    }
    this.animate(moving);

    const daerah = this.naik ? (this.G.zona[tile(this.py) * W + tile(this.px)] === 'samudra' ? 'Laut Lepas' : 'Perairan Nusantara') : this.pulauDi(this.px, this.py);
    if (daerah !== this.daerahLama) {
      this.daerahLama = daerah;
      this.daerahT?.setText(daerah);
    }
    this.near = this.dekat();
    this.pad.setLabel(this.near ? this.near.label : '');
  }

  animate(moving) {
    if (this.naik) {
      const fr = this.dir === 'left' || this.dir === 'right' ? 0 : this.dir === 'down' ? 1 : 2;
      this.ship.setFrame(fr).setFlipX(this.dir === 'left');
      this.ship.setPosition(Math.round(this.px), Math.round(this.py)).setDepth(this.py);
      return;
    }
    const side = this.dir === 'left' || this.dir === 'right';
    const base = side ? FR.side : FR[this.dir];
    const step = moving ? STEP[Math.floor(this.walkT / 150) % 4] : 0;
    this.player.setFrame(base + step).setFlipX(this.dir === 'left');
    this.player.setPosition(Math.round(this.px), Math.round(this.py) - (step ? 1 : 0)).setDepth(this.py + 1);
    this.pShadow.setPosition(Math.round(this.px), Math.round(this.py));
  }

  updateKilau(dt) {
    this.kilauT -= dt;
    if (this.kilauT > 0) return;
    this.kilauT = 90;
    const k = this.kilau.find((o) => !o.visible);
    if (!k) return;
    const v = this.cam.worldView;
    const x = v.x + Math.random() * v.width;
    const y = v.y + Math.random() * v.height;
    if (!AIR(this.terAt(x, y))) return;
    k.setPosition(Math.round(x), Math.round(y)).setVisible(true).setAlpha(0);
    this.tweens.add({ targets: k, alpha: 0.9, duration: 500, yoyo: true, onComplete: () => k.setVisible(false) });
  }

  // Banyu menginjak ikon tempat (seluas gambarnya, bagian bawah)
  tempatDi(x, y) {
    for (const p of this.places) {
      if (p.t.laut) continue;
      const by = p.img.y;
      if (Math.abs(x - p.x) < Math.max(6, p.img.width / 2 - 4) && y > by - Math.min(14, p.img.height * 0.6) && y < by + 2) return p;
    }
    return null;
  }

  dekatTempat() {
    const tx = this.px / TS;
    const ty = this.py / TS;
    return this.places.some((p) => !p.t.laut && Math.hypot(p.t.at[0] + 0.5 - tx, p.t.at[1] + 0.5 - ty) < AMAN);
  }

  // Tombol A: masuk tempat terdekat / naik kapal
  dekat() {
    if (this.naik) return null;
    for (const p of this.places) {
      if (p.t.laut) continue;
      if (Math.abs(p.x - this.px) < p.img.width / 2 + 10 && Math.abs(p.img.y - 4 - this.py) < 22) return { label: locked(p.t, this.flags) ? 'Periksa' : 'Masuk', go: () => this.masuk(p) };
    }
    if (this.flags.kapal && Math.hypot(this.ship.x - this.px, this.ship.y - this.py) < TS * 1.6) return { label: 'Naik kapal', go: () => this.naikKapal() };
    return null;
  }

  action() {
    if (this.busy || this.leaving || !this.near) return;
    this.near.go();
  }

  // Berjalan ke arah kapal yang berlabuh = naik kapal
  cobaNaik(m) {
    if (!this.flags.kapal) return false;
    const ax = Math.abs(m.x) >= Math.abs(m.y);
    const x = this.px + (ax ? Math.sign(m.x) * 12 : 0);
    const y = this.py + (ax ? 0 : Math.sign(m.y) * 12) - 2;
    if (tile(x) === tile(this.ship.x) && tile(y) === tile(this.ship.y)) return this.naikKapal();
    return false;
  }

  naikKapal() {
    this.naik = true;
    [this.px, this.py] = [this.ship.x, this.ship.y];
    this.player.setVisible(false);
    this.pShadow.setVisible(false);
    this.cam.startFollow(this.ship, true, 0.2, 0.2, 0, 0);
    this.sfx((a, t) => a.whoosh(t, 0.3, 0.8));
    this.musik();
    return true;
  }

  // Kapal menabrak pantai = turun ke darat (kapal ditinggal berlabuh)
  cobaTurun(m) {
    const ax = Math.abs(m.x) >= Math.abs(m.y);
    const tries = ax ? [[Math.sign(m.x), 0], [0, Math.sign(m.y)]] : [[0, Math.sign(m.y)], [Math.sign(m.x), 0]];
    for (const [dx, dy] of tries) {
      if (!dx && !dy) continue;
      const tx = tile(this.px + dx * 14);
      const ty = tile(this.py + dy * 14);
      if (!DARAT_BISA(this.G.ter[ty * W + tx])) continue;
      const kp = [tile(this.px), tile(this.py)];
      this.flags.kapalPos = kp;
      this.naik = false;
      this.ship.setPosition(...pusat(kp)).setDepth(kp[1] * TS + 8);
      [this.px, this.py] = kaki([tx, ty]);
      this.dir = dx < 0 ? 'left' : dx > 0 ? 'right' : dy < 0 ? 'up' : 'down';
      this.player.setVisible(true);
      this.pShadow.setVisible(true);
      this.cam.startFollow(this.player, true, 0.2, 0.2, 0, 8);
      this.sfx((a, t) => a.bonang(t, 440, 0.25));
      this.musik();
      this.animate(false);
      this.autosave();
      return true;
    }
    return false;
  }

  // Tempat di tengah laut (Armada Utara) didekati dengan kapal
  cekLaut() {
    if (!this.naik) return false;
    for (const p of this.places) {
      if (!p.t.laut) continue;
      if (Math.hypot(p.x - this.px, p.y - this.py) < TS * 2.2) {
        this.jalankan(p.t.script);
        return true;
      }
    }
    return false;
  }

  async jalankan(key) {
    const fn = CERITA2[key] ?? KOTA[key];
    if (!fn || this.busy) return;
    this.busy = true;
    this.pad.setEnabled(false);
    this.animate(false);
    try {
      await fn(this);
    } finally {
      if (!this.leaving && this.sys.isActive()) {
        this.busy = false;
        this.pad.setEnabled(true);
        this.makeHud();
        this.autosave();
      }
    }
  }

  // ---------------- masuk tempat ----------------
  async masuk(p) {
    const t = p.t;
    const lock = locked(t, this.flags);
    this.animate(false);
    if (lock) {
      this.busy = true;
      this.pad.setEnabled(false);
      await this.say([{ who: t.name, text: lock }]);
      [this.px, this.py] = kaki(t.keluar ?? this.keluarDari(t.at, BESAR.has(t.ikon)));
      this.dir = 'down';
      this.animate(false);
      this.busy = false;
      this.pad.setEnabled(true);
      return;
    }
    this.at = t.id;
    if (t.map) {
      if (this.leaving) return;
      this.leaving = true;
      this.pad.setEnabled(false);
      this.sfx((au, tm) => au.bonang(tm, 520, 0.3));
      this.cam.fadeOut(450, 0, 0, 0);
      this.uiCam.fadeOut(450, 0, 0, 0);
      this.cam.once('camerafadeoutcomplete', () => this.scene.start('Field', { map: t.map, spawn: t.spawn ?? 'dariDunia' }));
      return;
    }
    if (t.kota) return this.jalankanTempat(() => this.kota(t));
    if (t.gua) return this.jalankanTempat(() => this.gua(t));
  }

  async jalankanTempat(fn) {
    this.busy = true;
    this.pad.setEnabled(false);
    try {
      await fn();
    } finally {
      if (!this.leaving && this.sys.isActive()) {
        this.diKota = false;
        this.musik();
        const t = TEMPAT_ID[this.at];
        [this.px, this.py] = kaki(t.keluar ?? this.keluarDari(t.at, BESAR.has(t.ikon)));
        this.dir = 'down';
        this.animate(false);
        this.busy = false;
        this.pad.setEnabled(true);
        this.makeHud();
        this.autosave();
      }
    }
  }

  // Kota / desa singgah: penginapan, toko, kabar, dan kejadian. Isinya berubah sesuai keadaan kota (Sang Dalang).
  async kota(t) {
    const k = t.kota;
    const dn = this.dn;
    const ks = () => dn.kota[t.id] ?? { st: 'aman' };
    const nm = namaK(t);
    this.diKota = true;
    this.sfx((a, tm) => a.bonang(tm, 520, 0.3));
    this.musik();
    await this.picture(k.lukisan, 500);
    const warna = { dikuasai: [0x5a0a0a, 0.38], terbakar: [0x101010, 0.55], pesta: [0xffb040, 0.12], wabah: [0x3a1a5a, 0.3] }[ks().st];
    const tirai = warna ? this.U(this.add.rectangle(480, 270, 960, 540, warna[0], warna[1]).setDepth(91)) : null;
    const judul = this.U(
      this.add
        .text(480, 40, t.name, { fontFamily: HD_TITLE, fontSize: '30px', fontStyle: '700', color: '#fff1c8' })
        .setOrigin(0.5)
        .setResolution(2)
        .setShadow(0, 3, 'rgba(0,0,0,0.9)', 6, false, true)
        .setDepth(95),
    );
    const stl = ST_LABEL[ks().st];
    const sub = this.U(this.add.text(480, 72, stl ? `${t.pulau} · ${stl[0]}` : t.pulau, { fontFamily: HD_BODY, fontSize: '14px', fontStyle: '800', color: stl ? stl[1] : '#e8dcc0' }).setOrigin(0.5).setResolution(2).setShadow(0, 2, 'rgba(0,0,0,0.9)', 3, false, true).setDepth(95));
    const ev = KOTA[t.id];
    const st0 = ks().st;
    if (st0 === 'dikuasai') await this.say([{ text: `Prajurit Bayang berjaga di gerbang ${nm}. Warga menunduk ketakutan di balik pintu.` }]);
    else if (st0 === 'terbakar') await this.say([{ text: `Rumah-rumah ${nm} tinggal arang. Warga mendirikan gubuk darurat di antara puing.` }]);
    else if (st0 === 'pesta') await this.say([{ text: `${nm} sedang berpesta! Lampion bergantungan dan gamelan bertalu-talu.` }]);
    else if (st0 === 'wabah') await this.say([{ text: `Warga ${nm} mengunci pintu rapat-rapat. Monster dari hutan makin sering datang.` }]);
    else if (ev?.masuk) await ev.masuk(this, t);
    D.singgah(dn, t.id);
    while (!this.leaving) {
      const st = ks().st;
      const kali = D.hargaKali(dn, t.id);
      const opts = [];
      if (st === 'dikuasai') opts.push(['Usir Pasukan Bayang', 'usir'], ['Toko gelap (mahal)', 'toko'], ['Dengar bisik warga', 'kabar']);
      else if (st === 'terbakar') {
        if (!ks().dibantu) opts.push([`Sumbang untuk membangun (${SUMBANG} kepeng)`, 'sumbang']);
        opts.push(['Toko darurat', 'tokoD'], ['Dengar kabar', 'kabar']);
        const ac = ev?.acara?.(this.flags, this);
        if (ac) opts.push([ac.label, 'acara', ac]);
      } else {
        opts.push([st === 'pesta' ? 'Penginapan (gratis selama pesta)' : `Penginapan (${k.inap} kepeng)`, 'inap'], [kali < 0.97 ? 'Toko (lebih murah)' : kali > 1.03 ? 'Toko (lebih mahal)' : 'Toko', 'toko'], ['Dengar kabar', 'kabar']);
        if (st === 'pesta' && !ks().ikutPesta) opts.push(['Ikut pesta rakyat', 'pesta']);
        const ac = ev?.acara?.(this.flags, this);
        if (ac) opts.push([ac.label, 'acara', ac]);
      }
      opts.push(['Keluar', 'keluar']);
      const v = await this.choose(`Kepeng: ${this.party.kepeng}`, opts.map((o) => o[0]));
      const id = opts[v]?.[1];
      if (!id || id === 'keluar') break;
      if (id === 'inap') await this.inap(t);
      else if (id === 'toko') await this.shop(`Toko ${nm}`, typeof k.toko === 'function' ? k.toko(this.flags) : k.toko, kali);
      else if (id === 'tokoD') await this.shop(`Toko darurat ${nm}`, ['jamu', 'kelapa'], kali);
      else if (id === 'kabar') await this.say([...(st === 'aman' || st === 'pesta' ? kabar(t.id, this.flags) : []), ...D.kabarDunia(dn, t.id, this.ctxD())]);
      else if (id === 'acara') await opts[v][2].run(this);
      else if (id === 'usir') await this.usir(t);
      else if (id === 'sumbang') await this.sumbang(t);
      else if (id === 'pesta') await this.ikutPesta(t);
      if (ks().st !== st) {
        // keadaan kota berubah (dibebaskan / dibangun): perbarui tirai dan tulisan
        tirai?.setVisible(false);
        const s2 = ST_LABEL[ks().st];
        sub.setText(s2 ? `${t.pulau} · ${s2[0]}` : t.pulau).setColor(s2 ? s2[1] : '#e8dcc0');
      }
    }
    tirai?.destroy();
    judul.destroy();
    sub.destroy();
    this.segarkanKota();
    await this.hidePicture(400);
  }

  // Mengusir Pasukan Bayang yang menduduki kota
  async usir(t) {
    const nm = namaK(t);
    const lv = partyLevel(this.party) + 1;
    const bab = this.flags.bab ?? 1;
    const v = await this.choose(`Belasan prajurit Bayang (sekitar Lv ${lv}) menjaga ${nm}. Serbu sekarang?`, ['Serbu!', 'Nanti dulu']);
    if (v !== 0) return;
    const zone = this.zonaDi(t.at[0] * TS + 8, t.at[1] * TS + 8);
    const bg = ZONES[zone]?.bg ?? 'tarung-sawah';
    let r = await this.battle({ zone, bg, enemies: [{ id: 'bayang', lv }, { id: 'bayang2', lv }, { id: 'bayang', lv: lv - 1 }], random: true });
    if (r !== 'menang') return this.say([{ text: 'Kalian mundur ke balik pepohonan untuk menyusun kekuatan.' }]);
    await this.say([{ who: 'Kepala Jaga Bayang', text: `Berani-beraninya kalian mengacau di ${nm}! Hadapi aku!` }]);
    r = await this.battle({ zone, bg, enemies: [{ id: 'senapati', lv: lv + 1, name: 'Kepala Jaga Bayang', tint: 0xb0a0d0, pos: [300, 360] }, { id: bab >= 4 ? 'utara' : 'bayang2', lv }], random: true, noFlee: true });
    if (r !== 'menang') return;
    D.bebaskan(this.dn, t.id);
    const hadiah = 80 + lv * 10;
    this.party.kepeng += hadiah;
    this.party.items.ramuan = (this.party.items.ramuan ?? 0) + 1;
    this.segarkanKota();
    this.sfx((a, tm) => a.gong(tm + 0.02, 48, 0.9));
    await this.say([
      { text: `${nm} bebas! Warga keluar dari rumah-rumah mereka dan bersorak menyambut kalian.` },
      { who: 'Tetua desa', text: `Terimalah ${hadiah} kepeng dan Ramuan Tabib ini. ${nm} tidak akan melupakan budi kalian.` },
    ]);
  }

  async sumbang(t) {
    if (this.party.kepeng < SUMBANG) return this.say([{ who: 'Tetua desa', text: 'Niat baikmu sudah cukup, Nak. Simpan kepengmu dulu.' }]);
    this.party.kepeng -= SUMBANG;
    D.sumbang(this.dn, t.id, SUMBANG);
    this.sfx((a, tm) => a.shimmer(tm, 0.6));
    await this.say([{ who: 'Tetua desa', text: `Terima kasih, Nak. Dengan ini ${namaK(t)} bisa bangkit lebih cepat.` }]);
  }

  async ikutPesta(t) {
    const k = this.dn.kota[t.id];
    k.ikutPesta = true;
    this.dn.prof.pesta++;
    for (const m of this.party.members) m.hp = Math.min(statsOf(m).hp, m.hp + Math.round(statsOf(m).hp * 0.5));
    const hadiah = ['madu', 'minyak', 'ramuan', 'kelapa'][Math.floor(Math.random() * 4)];
    this.party.items[hadiah] = (this.party.items[hadiah] ?? 0) + 1;
    this.sfx((a, tm) => a.gong(tm, 52, 0.5));
    this.makeHud();
    await this.say([
      { text: 'Kalian ikut menari, makan nasi tumpeng, dan tertawa bersama warga. Lelah perjalanan terasa berkurang.' },
      { who: 'Warga', text: `Ini untukmu, Nak! (Dapat 1 ${ITEMS[hadiah].name}.)` },
    ]);
  }

  async inap(t) {
    const c = this.dn.kota[t.id]?.st === 'pesta' ? 0 : t.kota.inap;
    if (this.party.kepeng < c) return this.say([{ who: 'Pemilik penginapan', text: `Semalam ${c} kepeng, Nak. Kepengmu belum cukup.` }]);
    const v = await this.choose(`Menginap semalam di ${t.name.split(',')[0]}? (${c} kepeng)`, ['Ya, istirahat', 'Tidak jadi']);
    if (v !== 0) return;
    this.party.kepeng -= c;
    restParty(this.party);
    this.flags.restAt = `kota:${t.id}`;
    this.sfx((a, tm) => a.shimmer(tm, 0.8));
    const shade = this.U(this.add.rectangle(480, 270, 960, 540, 0x000000, 0).setDepth(380));
    this.tweens.add({ targets: shade, fillAlpha: 1, duration: 500, yoyo: true, hold: 700, onComplete: () => shade.destroy() });
    await this.wait(1800);
    // tidur sampai pagi: dunia tetap berjalan selama kalian tidur
    const w = D.waktu(this.dn);
    let dm = (((30 - w.jam) % 24) * 60 - w.mnt + 1440) % 1440;
    if (dm < 180) dm += 1440;
    const out = D.majukan(this.dn, dm, { ...this.ctxD(), aman: true });
    D.singgah(this.dn, t.id);
    this.segarkanKota();
    this.perbaruiJam();
    this.makeHud();
    this.autosave();
    const lines = [{ text: `Pagi hari ke-${D.waktu(this.dn).hari}. HP dan Tenaga semua anggota pulih sepenuhnya. Perjalanan tersimpan.` }];
    const penting = out.filter((b) => b.penting).slice(-3);
    if (penting.length) lines.push({ who: 'Pemilik penginapan', text: `Selama kalian tidur, ada kabar: ${penting.map((b) => b.teks).join(' ')}` });
    await this.say(lines);
  }

  // Gua / candi / hutan berbahaya: beberapa gelombang musuh, lalu penjaga, lalu harta
  async gua(t) {
    const g = t.gua;
    const f = this.flags;
    f.gua ??= {};
    await this.picture(g.lukisan, 500);
    if (f.gua[t.id]) {
      await this.say([{ who: t.name, text: 'Tempat ini sudah sunyi. Tidak ada lagi yang menghadang.' }]);
      return this.hidePicture(400);
    }
    const lv = g.gelombang[0][0].lv;
    const v = await this.choose(`${t.name}. Hawa di sini berbahaya (musuh sekitar Lv ${lv}). Masuk?`, ['Masuk', 'Kembali']);
    if (v !== 0) return this.hidePicture(400);
    const total = g.gelombang.length + 1;
    for (let i = 0; i < g.gelombang.length; i++) {
      await this.say([{ text: `Musuh menghadang! (${i + 1}/${total})` }]);
      const r = await this.battle({ zone: g.zona, bg: g.bg, enemies: g.gelombang[i], random: true });
      if (r !== 'menang') {
        await this.say([{ text: 'Kalian mundur keluar untuk menyusun kekuatan.' }]);
        return this.hidePicture(400);
      }
      this.makeHud();
    }
    const intro = KOTA[g.acara]?.bos;
    if (intro) await intro(this);
    else await this.say([{ text: `Penjaga ${t.name} bangkit dari kegelapan! (${total}/${total})` }]);
    const r = await this.battle({ zone: g.zona, bg: g.bg, enemies: g.bos, random: true, noFlee: true });
    if (r !== 'menang') return this.hidePicture(400);
    f.gua[t.id] = true;
    const h = g.hadiah;
    this.party.kepeng += h.kepeng ?? 0;
    for (const [id, n] of Object.entries(h.items ?? {})) this.party.items[id] = (this.party.items[id] ?? 0) + n;
    if (h.bendera) f[h.bendera] = true;
    this.sfx((a, tm) => a.gong(tm + 0.02, 48, 0.9));
    const isi = [`${h.kepeng ?? 0} kepeng`, ...Object.entries(h.items ?? {}).map(([id, n]) => `${ITEMS[id]?.name ?? id} x${n}`)].join(', ');
    await this.say([{ text: `Harta ditemukan: ${isi}.` }, ...(h.teks ? [{ text: h.teks }] : [])]);
    const akhir = KOTA[g.acara]?.selesai;
    if (akhir) await akhir(this);
    await this.hidePicture(400);
  }

  // ---------------- Sang Dalang: waktu, rombongan, kabar ----------------
  makeLangit() {
    this.malamR = this.U(this.add.rectangle(480, 270, 960, 540, 0x0a1438, 0).setDepth(1));
    this.senjaR = this.U(this.add.rectangle(480, 270, 960, 540, 0xff7a30, 0).setDepth(1));
    this.perbaruiJam();
  }

  perbaruiJam() {
    if (!this.dn) return;
    const w = D.waktu(this.dn);
    this.gelap = w.gelap;
    this.malamR?.setFillStyle(0x0a1438, w.gelap);
    this.senjaR?.setFillStyle(0xff7a30, w.senja * 0.13);
    const s = `Hari ${w.hari} · ${w.bagian} ${String(w.jam).padStart(2, '0')}:${String(Math.floor(w.mnt / 10) * 10).padStart(2, '0')}`;
    if (s !== this.jamLama) {
      this.jamLama = s;
      this.jamT?.setText(s);
    }
  }

  ctxD() {
    const ms = this.party.members;
    const hp = ms.reduce((a, m) => a + Math.max(0, m.hp), 0) / Math.max(1, ms.reduce((a, m) => a + statsOf(m).hp, 0));
    return { G: this.G, flags: this.flags, plv: partyLevel(this.party), x: this.px / TS, y: this.py / TS, naik: this.naik, aman: this.dekatTempat(), hp, kepeng: this.party.kepeng, n: ms.length };
  }

  // Waktu dunia berjalan saat Banyu bergerak (dan pelan saat diam)
  waktuJalan(dt, moved) {
    this.dmAkum += (moved / TS) * (this.naik ? D.MENIT_PETAK.laut : D.MENIT_PETAK.darat) + (dt / 1000) * 0.8;
    if (this.dmAkum < 2) return;
    const dm = this.dmAkum;
    this.dmAkum = 0;
    const out = D.majukan(this.dn, dm, this.ctxD());
    if (out.length) this.beritaMasuk(out);
    this.pengaruh = D.pengaruhMonster(this.dn, this.px / TS, this.py / TS, this.naik);
    this.perbaruiJam();
  }

  beritaMasuk(out) {
    for (const b of out) if (b.penting) this.antre.push(b);
    if (this.antre.length > 4) this.antre.splice(0, this.antre.length - 4);
    this.segarkanKota();
  }

  // Kabar penting muncul sebentar di kiri atas
  tampilBerita() {
    if (this.toast || !this.antre.length || this.leaving) return;
    const b = this.antre.shift();
    const c = this.U(this.add.container(12, 54).setDepth(160).setAlpha(0));
    const t = this.add.text(38, 9, b.teks, { fontFamily: HD_BODY, fontSize: '14px', fontStyle: '800', color: '#fff1c8', wordWrap: { width: 470 }, lineSpacing: 2 }).setResolution(2);
    const h = Math.max(36, t.height + 18);
    const g = this.add.graphics();
    g.fillStyle(0x140c18, 0.9).fillRoundedRect(0, 0, 524, h, 8).lineStyle(1.5, 0xd9a050, 0.9).strokeRoundedRect(0, 0, 524, h, 8);
    const ic = this.add.text(19, h / 2, '!', { fontFamily: HD_TITLE, fontSize: '22px', fontStyle: '700', color: '#ffd36a' }).setOrigin(0.5).setResolution(2);
    c.add([g, ic, t]);
    this.toast = c;
    this.sfx((a, tm) => a.bonang(tm, 760, 0.18));
    this.tweens.add({
      targets: c,
      alpha: 1,
      duration: 250,
      hold: 4600,
      yoyo: true,
      onComplete: () => {
        c.destroy();
        this.toast = null;
      },
    });
  }

  // Tanda keadaan kota di peta: bendera Bayang, asap jarahan, lampion pesta, tanda wabah
  segarkanKota() {
    if (!this.dn) return;
    for (const p of this.places) {
      if (!p.t.kota) continue;
      const k = this.dn.kota[p.t.id];
      if (!k) continue;
      const key = { dikuasai: 'st-bendera', pesta: 'st-lampion', wabah: 'st-wabah' }[k.st] ?? null;
      if (p.stKey !== key) {
        p.stImg?.destroy();
        p.stImg = key ? this.W(this.add.image(p.x + p.img.width / 2 - 2, p.img.y - p.img.height + 10, key).setOrigin(0.5, 1).setScale(2).setDepth(p.img.y + 2)) : null;
        if (p.stImg && key !== 'st-bendera') this.tweens.add({ targets: p.stImg, y: p.stImg.y - 2, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        p.stKey = key;
      }
      const asap = k.st === 'terbakar' || k.st === 'dikuasai';
      if (!!p.asap !== asap) {
        p.asap?.destroy();
        p.asap = asap
          ? this.W(
              this.add
                .particles(p.x, p.img.y - p.img.height / 2, 'px-asap', { lifespan: 3200, speedY: { min: -10, max: -6 }, speedX: { min: 1, max: 4 }, scale: { start: 0.8, end: 2 }, alpha: { start: k.st === 'terbakar' ? 0.75 : 0.45, end: 0 }, frequency: k.st === 'terbakar' ? 220 : 600, x: { min: -8, max: 8 }, advance: 2500 })
                .setDepth(5000),
            )
          : null;
      }
      p.img.setTint(k.st === 'terbakar' ? 0x7a6e66 : 0xffffff);
      const lb = ST_LABEL[k.st];
      p.label.setText(lb ? `${p.t.name}\n(${lb[0]})` : p.t.name).setColor(lb ? lb[1] : locked(p.t, this.flags) ? '#d8cbb0' : '#fff4d6').setAlign('center');
    }
  }

  // Sprite rombongan di sekitar layar
  syncRombongan(time) {
    const v = this.cam.worldView;
    const ada = new Set();
    for (const r of this.dn.rb) {
      const J = D.JENIS[r.j];
      const x = r.x * TS;
      const y = r.y * TS;
      if (x < v.x - 80 || x > v.right + 80 || y < v.y - 80 || y > v.bottom + 80) continue;
      ada.add(r.id);
      let s = this.rbSpr.get(r.id);
      if (!s) {
        s = this.W(this.add.image(x, y, J.ikon).setOrigin(0.5, J.laut ? 0.7 : 0.92).setScale(J.laut ? 1 : 2));
        s.bay = J.laut ? null : this.W(this.add.image(x, y, 'px-bayang').setDepth(1).setAlpha(0.8).setScale(s.width / 8, 1.4));
        s.seru = this.W(this.add.image(x, y, 'st-seru').setOrigin(0.5, 1).setVisible(false));
        s.lx = x;
        this.rbSpr.set(r.id, s);
      }
      const gerak = Math.abs(x - s.lx) + Math.abs(y - (s.ly ?? y)) > 0.01;
      if (Math.abs(x - s.lx) > 0.05) s.setFlipX(x < s.lx);
      s.lx = x;
      s.ly = y;
      const bob = J.laut ? Math.sin(time / 320 + r.id) * 0.8 : gerak ? -Math.abs(Math.sin(time / 120 + r.id)) * 1.5 : 0;
      s.setPosition(Math.round(x), Math.round(y + bob)).setDepth(y);
      s.bay?.setPosition(Math.round(x), Math.round(y));
      s.seru.setVisible(r.mode === 'kejar').setPosition(Math.round(x), Math.round(y - s.displayHeight * s.originY - 1 - Math.abs(Math.sin(time / 150)) * 2)).setDepth(y + 1);
    }
    for (const [id, s] of this.rbSpr) {
      if (ada.has(id)) continue;
      s.bay?.destroy();
      s.seru?.destroy();
      s.destroy();
      this.rbSpr.delete(id);
    }
  }

  cekTemu() {
    const r = D.sentuhan(this.dn, this.px / TS, (this.py - 4) / TS, this.naik);
    if (!r) return false;
    this.temu(r);
    return true;
  }

  async temu(r) {
    if (this.busy || this.leaving) return;
    this.busy = true;
    this.pad.setEnabled(false);
    this.animate(false);
    try {
      await this.temuIsi(r);
    } finally {
      if (!this.leaving && this.sys.isActive()) {
        this.busy = false;
        this.pad.setEnabled(true);
        this.makeHud();
        this.segarkanKota();
        this.autosave();
      }
    }
  }

  async temuIsi(r) {
    const J = D.JENIS[r.j];
    const dn = this.dn;
    r.jeda = dn.menit + 25;
    if (J.pihak === 'musuh') {
      const buka = {
        pasukan: `Pasukan Bayang yang berbaris ke ${D.KOTA_D.includes(r.tuju) ? namaK(TEMPAT_ID[r.tuju]) : 'desa'} menghadang jalan kalian!`,
        kapalBayang: 'Kapal hitam Bayang memepet Si Camar! Prajuritnya melompat ke geladak!',
        bajak: 'Bajak laut menyerbu Si Camar! "Serahkan muatanmu!"',
        pemburu: 'Pemburu Bayang: "Ketemu juga kau, bocah Kalisari! Kepalamu dihargai mahal oleh Mahapatih!"',
        perampok: 'Perampok: "Serahkan kepengmu, atau nyawamu!"',
        biang: `Biang ${MONSTERS[r.mon]?.name ?? 'monster'} mengaum dan menerjang!`,
      }[r.j];
      this.cam.shake(200, 0.003);
      await this.say([{ text: buka }]);
      const zone = J.laut ? 'laut' : r.j === 'biang' && ZONES[r.zona] ? r.zona : this.zonaDi(this.px, this.py);
      const res = await this.battle({ zone, bg: ZONES[zone]?.bg ?? 'tarung-sawah', enemies: D.musuhUntuk(dn, r, this.ctxD()), random: true });
      if (res === 'menang') await this.beriHadiah(D.menang(dn, r, this.ctxD()));
      else if (res === 'kabur') r.jeda = dn.menit + 45;
      return;
    }
    if (r.j === 'kafilah' || r.j === 'kapalDagang') {
      const v = await this.choose(`${J.nama}: "Mampir, Tuan Muda! Barang dari seluruh Nusantara!"`, ['Lihat dagangan', 'Lanjut jalan']);
      if (v === 0) await this.shop(J.nama, ['jamu', 'kelapa', 'madu', 'minyak', 'ramuan'], Math.round(D.hargaKali(dn, null) * 90) / 100);
      r.jeda = dn.menit + 120;
      return;
    }
    if (r.j === 'pendekar') {
      const v = await this.choose('Pendekar Kelana: "Hei, pengembara! Jurusmu kelihatan menarik. Mau beradu ilmu denganku?"', ['Terima tantangan', 'Tolak dengan sopan']);
      if (v !== 0) {
        r.jeda = dn.menit + 300;
        return this.say([{ who: 'Pendekar Kelana', text: 'Hmph. Lain kali saja, kalau nyalimu sudah cukup.' }]);
      }
      const zone = this.zonaDi(this.px, this.py);
      const res = await this.battle({ zone, bg: ZONES[zone]?.bg ?? 'tarung-sawah', enemies: D.musuhUntuk(dn, r, this.ctxD()), random: true, noFlee: true });
      if (res === 'menang') await this.beriHadiah(D.menang(dn, r, this.ctxD()));
      return;
    }
    // laskar sekutu
    const lines =
      r.j === 'kujang'
        ? [{ who: 'Laskar Kujang', text: 'Salam, sahabat Saunggalih! Atas titah Prabu Jayasena, kami menjaga jalan-jalan dari Pasukan Bayang.' }]
        : [{ who: 'Pelaut Ugi', text: 'Hoi, Si Camar! Selama pinisi Ugi berpatroli, bajak laut tidak akan berani macam-macam!' }];
    if (!r.hadiah) {
      r.hadiah = true;
      this.party.items.jamu = (this.party.items.jamu ?? 0) + 2;
      lines.push({ text: 'Mereka membekali kalian 2 Jamu.' });
    }
    r.jeda = dn.menit + 300;
    await this.say(lines);
  }

  async beriHadiah(h) {
    this.party.kepeng += h.kepeng ?? 0;
    for (const [id, n] of Object.entries(h.items ?? {})) this.party.items[id] = (this.party.items[id] ?? 0) + n;
    this.sfx((a, tm) => a.gong(tm + 0.02, 50, 0.6));
    const isi = [`${h.kepeng} kepeng`, ...Object.entries(h.items ?? {}).map(([id, n]) => `${ITEMS[id]?.name ?? id} x${n}`)].join(', ');
    await this.say([...h.teks.map((t) => (t.includes(':') && t.startsWith('Pendekar') ? { who: 'Pendekar Kelana', text: t.split(': ').slice(1).join(': ').replace(/^"|"$/g, '') } : { text: t })), { text: `Dapat ${isi}.` }]);
  }

  // ---------------- pertemuan monster ----------------
  async encounter() {
    const zone = this.zonaDi(this.px, this.py);
    const z = ZONES[zone];
    const pg = this.pengaruh ?? { lv: 0, tambah: 0 };
    let enemies = rollEncounter(zone, this.party, this.flags.bab ?? 1);
    if (pg.lv) enemies = enemies.map((e) => ({ ...e, lv: e.lv + pg.lv }));
    if (pg.tambah && enemies.length < 5) enemies.push({ ...enemies[0] });
    this.registry.set('encLeft', null);
    this.busy = true;
    this.pad.setEnabled(false);
    this.animate(false);
    await this.battle({ zone, bg: z.bg, enemies, random: true });
    this.enc = this.registry.get('encLeft') ?? 900 + Math.random() * 800;
    if (this.leaving) return;
    this.busy = false;
    this.pad.setEnabled(true);
    this.makeHud();
    this.autosave();
  }

  // ---------------- peta penuh ----------------
  async bukaPeta() {
    if (this.busy) return;
    this.busy = true;
    this.pad.setEnabled(false);
    this.sfx((a, t) => a.bonang(t, 620, 0.25));
    if (!this.textures.exists('peta-kecil')) this.textures.addCanvas('peta-kecil', petaKecil(this.G)).setFilter(NEAREST());
    const S = 2.35;
    const ox = Math.round(480 - (W * S) / 2);
    const oy = Math.round(290 - (H * S) / 2);
    const c = this.U(this.add.container(0, 0).setDepth(300));
    c.add(this.add.rectangle(480, 270, 960, 540, 0x060a14, 0.92));
    c.add(this.add.image(ox, oy, 'peta-kecil').setOrigin(0).setScale(S));
    c.add(this.add.rectangle(480, oy + (H * S) / 2, W * S + 4, H * S + 4).setStrokeStyle(2, 0xd9b26a, 0.9));
    c.add(this.add.text(480, 26, 'PETA NUSANTARA', { fontFamily: HD_TITLE, fontSize: '22px', fontStyle: '700', color: '#fff1c8' }).setOrigin(0.5).setResolution(2).setLetterSpacing(3));
    const kenal = this.flags.kenal ?? [];
    const g = this.add.graphics();
    c.add(g);
    const tj = this.tujuan();
    for (const p of this.places) {
      if (!kenal.includes(p.t.id) && p !== tj) continue;
      const x = ox + (p.t.at[0] + 0.5) * S;
      const y = oy + (p.t.at[1] + 0.5) * S;
      const kunci = locked(p.t, this.flags);
      g.fillStyle(0x000000, 1).fillRect(x - 3.5, y - 3.5, 7, 7);
      g.fillStyle(p.t.gua ? 0xff7a5a : kunci ? 0xb0a48a : 0xfff1c8, 1).fillRect(x - 2.5, y - 2.5, 5, 5);
      const ks = p.t.kota && this.dn.kota[p.t.id]?.st;
      const ik = { dikuasai: 'st-bendera', pesta: 'st-lampion', wabah: 'st-wabah', terbakar: 'px-asap' }[ks];
      if (ik) {
        g.lineStyle(4, 0x000000, 0.7).strokeCircle(x, y, 8).lineStyle(2, Phaser.Display.Color.HexStringToColor(ST_LABEL[ks][1]).color, 1).strokeCircle(x, y, 8);
        c.add(this.add.image(x + 9, y - 2, ik).setOrigin(0.5, 1).setScale(ks === 'terbakar' ? 1.6 : 1.3).setTint(ks === 'terbakar' ? 0x8a8078 : 0xffffff));
      }
      const bawah = PETA_BAWAH.has(p.t.id);
      c.add(
        this.add
          .text(x, bawah ? y + 5 : y - 5, p.t.name.split(',')[0], { fontFamily: HD_BODY, fontSize: '11px', fontStyle: '800', color: p === tj ? '#ffd36a' : '#f6f0e2' })
          .setOrigin(0.5, bawah ? 0 : 1)
          .setResolution(2)
          .setShadow(0, 1, 'rgba(0,0,0,1)', 3, false, true),
      );
    }
    if (tj) {
      const tm = this.add.image(ox + (tj.t.at[0] + 0.5) * S, oy + tj.t.at[1] * S - 20, 'tanda').setScale(0.4);
      c.add(tm);
      this.tweens.add({ targets: tm, y: tm.y - 6, duration: 400, yoyo: true, repeat: -1 });
    }
    if (this.flags.kapal && !this.naik && this.flags.kapalPos) {
      const [kx, ky] = this.flags.kapalPos;
      c.add(this.add.image(ox + (kx + 0.5) * S, oy + (ky + 0.5) * S, 'kapal-px', 0).setScale(1.2));
    }
    // rombongan yang sudah terlihat atau terdengar kabarnya
    for (const r of this.dn.rb) {
      if (!r.kenal) continue;
      const J = D.JENIS[r.j];
      const x = ox + r.x * S;
      const y = oy + r.y * S;
      if (r.p && !r.tiba) {
        // garis tujuan pasukan yang sedang menyerbu
        const n = r.p.length / 2;
        g.lineStyle(1.5, J.pihak === 'musuh' ? 0xff6a5a : 0xd8d0b8, 0.55).beginPath().moveTo(x, y);
        for (let k = Math.ceil(r.i ?? 0); k < n; k += 3) g.lineTo(ox + (r.p[k * 2] + 0.5) * S, oy + (r.p[k * 2 + 1] + 0.5) * S);
        g.strokePath();
      }
      c.add(this.add.image(x, y, J.ikon).setScale(J.laut ? 0.85 : 1));
    }
    // dua kabar terakhir, di jalur laut paling bawah peta supaya tidak menutupi pulau
    const log = this.dn.log.slice(0, 2);
    if (log.length) {
      const w = D.waktu(this.dn);
      const bw = W * S - 12;
      const bh = 14 + log.length * 15;
      const bx = ox + 6;
      const by = oy + H * S - bh - 5;
      const pendek = (t) => (t.length > 118 ? `${t.slice(0, 116)}…` : t);
      c.add(this.add.graphics().fillStyle(0x0a0e18, 0.78).fillRoundedRect(bx, by, bw, bh, 6).lineStyle(1, 0xd9b26a, 0.6).strokeRoundedRect(bx, by, bw, bh, 6));
      c.add(this.add.text(bx + 10, by + 7, `HARI ${w.hari}`, { fontFamily: HD_BODY, fontSize: '11px', fontStyle: '800', color: '#ffd36a' }).setResolution(2));
      c.add(this.add.text(bx + 62, by + 7, log.map((l) => pendek(`Hari ${l.h}: ${l.t}`)).join('\n'), { fontFamily: HD_BODY, fontSize: '11px', fontStyle: '700', color: '#efe6d0', lineSpacing: 2 }).setResolution(2));
    }
    const me = this.add.circle(ox + (this.px / TS) * S, oy + (this.py / TS) * S, 5, 0xff4a3a).setStrokeStyle(2, 0xffffff);
    c.add(me);
    this.tweens.add({ targets: me, scale: 1.5, duration: 400, yoyo: true, repeat: -1 });
    c.add(this.add.text(480, 526, 'Ketuk di mana saja untuk menutup', { fontFamily: HD_BODY, fontSize: '13px', fontStyle: '700', color: '#c9bea4' }).setOrigin(0.5).setResolution(2));
    await new Promise((res) => {
      this.time.delayedCall(250, () => {
        const done = () => {
          this.input.off('pointerdown', done);
          this.input.keyboard?.off('keydown', done);
          res();
        };
        this.input.on('pointerdown', done);
        this.input.keyboard?.on('keydown', done);
      });
    });
    c.destroy();
    this.busy = false;
    this.pad.setEnabled(true);
  }

  // Sapaan saat peta dibuka
  async pembuka() {
    if (this.leaving || this.busy) return;
    const bicara = async (lines) => {
      this.busy = true;
      this.pad.setEnabled(false);
      await this.say(lines);
      this.busy = false;
      this.pad.setEnabled(true);
    };
    if (this.bangun) {
      const t = TEMPAT_ID[this.at];
      return bicara([{ text: `Banyu dan kawan-kawan terbangun di penginapan ${t.name.split(',')[0]}. Tubuh terasa segar kembali.` }]);
    }
    if (!this.flags.tipDunia) {
      this.flags.tipDunia = true;
      return bicara([
        { text: 'Ini peta Nusantara. Berjalanlah ke ikon desa, kota, atau tempat lain untuk masuk.' },
        { text: 'Tombol Peta menampilkan seluruh kepulauan. Segitiga emas menunjukkan tujuan cerita berikutnya.' },
        { text: 'Di luar desa, monster bisa menghadang. HP tidak pulih sendiri: istirahatlah di penginapan atau pakai Jamu.' },
      ]);
    }
    if (this.flags.kapal && this.naik && !this.flags.tipKapal) {
      this.flags.tipKapal = true;
      return bicara([
        { who: 'Daeng Lamba', text: 'Si Camar siap berlayar ke pulau mana pun! Laut Nusantara luas, banyak pulau yang belum kalian kenal.' },
        { who: 'Daeng Lamba', text: 'Arahkan kapal ke pantai untuk turun. Kalau mau naik lagi, jalan saja ke kapal.' },
      ]);
    }
  }
}

// Pinjam fungsi cerita dari peta jelajah (dialog, pilihan, pertarungan, gambar, toko, dll.)
const PINJAM = ['say', 'wait', 'sfx', 'join', 'picture', 'hidePicture', 'chapterCard', 'battle', 'goto', 'choose', 'openPanel', 'openMenu', 'objective', 'shop', 'forge'];
for (const k of PINJAM) WorldScene.prototype[k] = FieldScene.prototype[k];
// Setiap pertarungan di peta dunia dicatat Sang Dalang (gaya bertarung pemain) dan memakan waktu
WorldScene.prototype.battle = async function (o) {
  const r = await FieldScene.prototype.battle.call(this, o);
  if (this.dn && !this.leaving) {
    D.catatTarung(this.dn, r, o.random ? o.zone : null);
    const out = D.majukan(this.dn, 15, this.ctxD());
    if (out.length) this.beritaMasuk(out);
    this.perbaruiJam();
  }
  return r;
};
WorldScene.prototype.shop = function (title, stock, kali = 1) {
  return FieldScene.prototype.shop.call(this, title, stock, kali);
};
// Anggota baru di peta dunia: panel kelompok ikut diperbarui
WorldScene.prototype.join = async function (id, minLv) {
  await FieldScene.prototype.join.call(this, id, minLv);
  this.makeHud();
};
