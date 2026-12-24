// Panel menu di peta (dunia & jelajah): Menu kelompok (Barang / Formasi / Status), Toko,
// Tempa senjata, dan pilihan cerita. Semua digambar di lapisan UI (koordinat 960x540) dan
// membaca sentuhan mentah (p.x/2, p.y/2), sama seperti panel Barang sebelumnya.
import { HD_BODY, HD_TITLE } from '../ui.js';
import { HEROES, ITEMS, JURUS, UNITES, TEMPA, TEMPA_ATK, TEMPA_MAX, XP_LEVEL, statsOf, learnedJurus, useItemOn, fixForm } from '../battle/data.js';

const GOLD = 0xf0d08a;
const inR = (u, r) => u.x >= r.x && u.x <= r.x + r.w && u.y >= r.y && u.y <= r.y + r.h;
const RANGE = { dekat: 'Jarak dekat', sedang: 'Jarak sedang', jauh: 'Jarak jauh' };
const short = (name) => name.replace('Empu ', '').replace('Daeng ', '').replace('Dyah ', '');

class Panel {
  constructor(scene, add) {
    this.scene = scene;
    this.add = add;
    this.c = null;
  }

  open() {
    return new Promise((res) => {
      this.res = res;
      const sc = this.scene;
      this.lock = sc.time.now + 180;
      this.onDown = (p) => {
        if (sc.time.now < this.lock || !this.c) return;
        this.tap({ x: p.x / 2, y: p.y / 2 });
      };
      this.onKey = (e) => {
        if (this.closable !== false && ['Escape', 'x', 'X'].includes(e.key)) this.close();
      };
      sc.input.on('pointerdown', this.onDown);
      sc.input.keyboard?.on('keydown', this.onKey);
      this.sfx((a, t) => a.peking(t, 620, 0.15));
      this.draw();
    });
  }

  close(value) {
    const sc = this.scene;
    sc.input.off('pointerdown', this.onDown);
    sc.input.keyboard?.off('keydown', this.onKey);
    this.c?.destroy();
    this.c = null;
    const r = this.res;
    this.res = null;
    // Ditunda sedikit supaya ketukan penutup tidak ikut menggerakkan joystick / dialog
    sc.time.delayedCall(60, () => r?.(value));
  }

  sfx(fn) {
    const a = this.scene.registry.get('audio');
    if (a && a.ctx.state === 'running') fn(a, a.now);
  }

  // Mulai menggambar ulang: latar gelap + kotak panel + judul + tombol Tutup
  begin(x, y, w, h, title, closable = true) {
    const sc = this.scene;
    this.c?.destroy();
    this.c = this.add(sc.add.container(0, 0).setDepth(260));
    this.g = sc.add.graphics();
    this.c.add(this.g);
    this.hits = [];
    this.closable = closable;
    this.g.fillStyle(0x000000, 0.55).fillRect(0, 0, 960, 540);
    this.g.fillStyle(0x0a0e1e, 0.97).fillRoundedRect(x, y, w, h, 14).lineStyle(2, GOLD, 0.9).strokeRoundedRect(x, y, w, h, 14);
    if (title) this.txt(x + 22, y + 14, title, 21, '#f0d08a', 0, 0, HD_TITLE);
    if (closable) this.btn({ x: x + w - 112, y: y + 10, w: 98, h: 34 }, 'Tutup', () => this.close());
  }

  txt(x, y, str, size, color, ox = 0, oy = 0, font = HD_BODY, wrap = 0) {
    const t = this.scene.add
      .text(x, y, str, { fontFamily: font, fontSize: `${size}px`, fontStyle: font === HD_BODY ? '800' : '700', color, wordWrap: wrap ? { width: wrap, useAdvancedWrap: true } : undefined, lineSpacing: 3 })
      .setOrigin(ox, oy)
      .setResolution(2);
    this.c.add(t);
    return t;
  }

  img(x, y, key, size) {
    if (!this.scene.textures.exists(key)) return null;
    const i = this.scene.add.image(x, y, key);
    i.setScale(size / Math.max(i.width, i.height));
    this.c.add(i);
    return i;
  }

  box(r, { on = false, dim = false, line = GOLD, fill = 0x1c2a4c } = {}) {
    this.g.fillStyle(on ? 0x3a5590 : fill, dim ? 0.45 : 0.95).fillRoundedRect(r.x, r.y, r.w, r.h, 9);
    this.g.lineStyle(on ? 2.5 : 1.2, line, on ? 1 : dim ? 0.2 : 0.6).strokeRoundedRect(r.x, r.y, r.w, r.h, 9);
  }

  btn(r, label, fn, o = {}) {
    this.box(r, o);
    this.txt(r.x + r.w / 2, r.y + r.h / 2, label, o.size ?? 16, o.dim ? '#6f6a60' : '#f6f0e2', 0.5, 0.5);
    if (fn) this.hits.push({ r, fn });
  }

  hit(r, fn) {
    this.hits.push({ r, fn });
  }

  tap(u) {
    for (let i = this.hits.length - 1; i >= 0; i--) {
      if (inR(u, this.hits[i].r)) {
        this.hits[i].fn();
        return;
      }
    }
  }
}

// ---------------- Menu kelompok ----------------
export class PartyMenu extends Panel {
  constructor(scene, add, party, flags, onChange) {
    super(scene, add);
    this.party = party;
    this.flags = flags;
    this.onChange = onChange;
    this.tab = 'barang';
    this.sel = null;
    this.slot = null;
    this.who = party.members[0]?.id;
    this.msg = '';
  }

  draw() {
    this.begin(130, 56, 700, 428, null);
    const tabs = [['barang', 'Barang'], ['formasi', 'Formasi'], ['status', 'Status']];
    tabs.forEach(([k, label], i) =>
      this.btn({ x: 150 + i * 118, y: 66, w: 110, h: 34 }, label, () => {
        this.tab = k;
        this.saved = null;
        this.msg = '';
        this.sel = null;
        this.slot = null;
        this.sfx((a, t) => a.peking(t, 700, 0.12));
        this.draw();
      }, { on: this.tab === k }),
    );
    // Simpan manual (permainan juga tersimpan otomatis setiap kejadian penting)
    const label = this.saved === true ? 'Tersimpan ✓' : this.saved === false ? 'Gagal!' : 'Simpan';
    this.btn({ x: 506, y: 66, w: 96, h: 34 }, label, () => {
      this.saved = !!this.scene.autosave?.();
      this.sfx((a, t) => (this.saved ? a.bonang(t, 660, 0.25) : a.peking(t, 300, 0.2)));
      this.draw();
    }, { on: this.saved === true, size: this.saved === true ? 13 : 16 });
    this.txt(708, 83, `Kepeng ${this.party.kepeng}`, 14, '#e8d6a8', 1, 0.5);
    if (this.tab === 'barang') this.drawItems();
    if (this.tab === 'formasi') this.drawForm();
    if (this.tab === 'status') this.drawStatus();
  }

  drawItems() {
    const P = this.party;
    if (!this.msg) this.msg = 'Pilih barang, lalu ketuk anggota kelompok.';
    Object.keys(ITEMS).forEach((k, i) => {
      const r = { x: 150, y: 116 + i * 56, w: 300, h: 50 };
      const n = P.items[k] ?? 0;
      this.box(r, { on: this.sel === k, dim: !n });
      this.txt(r.x + 12, r.y + 6, ITEMS[k].name, 16, n ? '#f6f0e2' : '#6f6a60');
      this.txt(r.x + r.w - 12, r.y + 6, `×${n}`, 16, n ? '#f0d08a' : '#6f6a60', 1);
      this.txt(r.x + 12, r.y + 28, ITEMS[k].info, 12, n ? '#9fb0cc' : '#5a5850');
      this.hit(r, () => {
        if (!n) return;
        if (ITEMS[k].all) return this.use(k, P.members[0]);
        this.sel = k;
        this.msg = `${ITEMS[k].name}: untuk siapa?`;
        this.sfx((a, t) => a.peking(t, 700, 0.12));
        this.draw();
      });
    });
    P.members.forEach((m, i) => {
      const st = statsOf(m);
      const r = { x: 466, y: 116 + i * 50, w: 344, h: 44 };
      this.box(r, { fill: 0x121a30, line: this.sel ? 0x9fe0ff : GOLD });
      this.txt(r.x + 12, r.y + 5, `${short(HEROES[m.id].name)}  Lv ${m.lv}`, 14, '#f0d08a');
      this.txt(r.x + 12, r.y + 24, `HP ${m.hp}/${st.hp}`, 13, m.hp / st.hp <= 0.25 ? '#ff9a7a' : '#f6f0e2');
      this.txt(r.x + r.w - 12, r.y + 24, `Tenaga ${m.tp}/${st.tp}`, 13, '#cfe6ff', 1);
      const hr = Math.max(0, m.hp / st.hp);
      this.g.fillStyle(0x000000, 0.6).fillRoundedRect(r.x + 170, r.y + 11, 160, 5, 2);
      this.g.fillStyle(hr > 0.5 ? 0x7ad36a : hr > 0.25 ? 0xe8c24a : 0xe0563a, 1).fillRoundedRect(r.x + 170, r.y + 11, Math.max(2, 160 * hr), 5, 2);
      this.hit(r, () => this.sel && this.use(this.sel, m));
    });
    this.txt(480, 462, this.msg, 14, '#d8cfbf', 0.5, 0.5);
  }

  use(k, m) {
    const res = useItemOn(this.party, k, m);
    if (res) {
      this.sfx((a, t) => a.shimmer(t, 0.6));
      this.msg = ITEMS[k].all ? `${ITEMS[k].name} ${res}` : `${short(HEROES[m.id].name)} ${res}`;
      if (!(this.party.items[k] > 0)) this.sel = null;
      this.onChange?.();
    } else this.msg = ITEMS[k].all ? 'Semua masih sehat.' : `${short(HEROES[m.id].name)} tidak membutuhkannya sekarang.`;
    this.draw();
  }

  drawForm() {
    const P = this.party;
    fixForm(P);
    const rowY = [134, 268];
    this.txt(150, 112, 'BARISAN DEPAN', 13, '#9fb0cc');
    this.txt(150, 246, 'BARISAN BELAKANG', 13, '#9fb0cc');
    for (let k = 0; k < 6; k++) {
      const r = { x: 150 + (k % 3) * 222, y: rowY[Math.floor(k / 3)], w: 212, h: 100 };
      const id = P.form[k];
      this.box(r, { on: this.slot === k, fill: id ? 0x1c2a4c : 0x10141e });
      if (id) {
        const h = HEROES[id];
        const m = P.members.find((x) => x.id === id);
        this.img(r.x + 44, r.y + 50, h.face, 76);
        this.g.lineStyle(1.5, GOLD, 0.7).strokeRect(r.x + 6, r.y + 12, 76, 76);
        this.txt(r.x + 92, r.y + 12, short(h.name), 16, '#f0d08a');
        this.txt(r.x + 92, r.y + 34, `Lv ${m.lv}`, 13, '#c9bea4');
        this.txt(r.x + 92, r.y + 52, RANGE[h.range], 12, '#cfe6ff');
        if (k >= 3 && h.range === 'dekat') this.txt(r.x + 92, r.y + 70, 'tak sampai!', 12, '#ff9a7a');
      } else this.txt(r.x + r.w / 2, r.y + r.h / 2, 'kosong', 14, '#5a5850', 0.5, 0.5);
      this.hit(r, () => this.pickSlot(k));
    }
    const tip = this.slot === null ? 'Ketuk satu petak, lalu petak lain untuk menukar.' : `${P.form[this.slot] ? short(HEROES[P.form[this.slot]].name) : 'Petak kosong'} dipilih. Ketuk petak tujuan.`;
    this.txt(480, 392, tip, 14, '#f6f0e2', 0.5, 0.5);
    this.txt(480, 428, 'Jarak dekat hanya bisa menyerang dari barisan depan.\nBarisan depan lebih sering diserang musuh.', 12, '#9fb0cc', 0.5, 0.5);
  }

  pickSlot(k) {
    const P = this.party;
    if (this.slot === null) {
      if (!P.form[k]) return;
      this.slot = k;
    } else {
      [P.form[this.slot], P.form[k]] = [P.form[k], P.form[this.slot]];
      this.slot = null;
      this.onChange?.();
    }
    this.sfx((a, t) => a.peking(t, 760, 0.12));
    this.draw();
  }

  drawStatus() {
    const P = this.party;
    P.members.forEach((m, i) => {
      const r = { x: 150, y: 112 + i * 52, w: 200, h: 46 };
      this.box(r, { on: this.who === m.id });
      this.txt(r.x + 12, r.y + 13, short(HEROES[m.id].name), 15, '#f6f0e2');
      this.txt(r.x + r.w - 12, r.y + 14, `Lv ${m.lv}`, 13, '#c9bea4', 1);
      this.hit(r, () => {
        this.who = m.id;
        this.draw();
      });
    });
    const m = P.members.find((x) => x.id === this.who) ?? P.members[0];
    const h = HEROES[m.id];
    const st = statsOf(m);
    const X = 370;
    this.img(X + 46, 158, h.face, 92);
    this.g.lineStyle(2, GOLD, 0.8).strokeRect(X, 112, 92, 92);
    this.txt(X + 106, 112, h.name, 20, '#f0d08a', 0, 0, HD_TITLE);
    this.txt(X + 106, 142, `Lv ${m.lv}   EXP ${m.xp}/${XP_LEVEL}`, 14, '#f6f0e2');
    this.txt(X + 106, 164, `${h.weapon} Lv ${m.wl ?? 1}   ·   ${RANGE[h.range]}`, 13, '#cfe6ff');
    this.txt(X + 106, 184, `Barisan ${P.form.indexOf(m.id) >= 3 ? 'belakang' : 'depan'}`, 13, '#9fb0cc');
    const rows = [['HP', `${m.hp}/${st.hp}`], ['Tenaga', `${m.tp}/${st.tp}`], ['Serang', st.atk], ['Tahan', st.def], ['Sakti', st.mag], ['Cepat', st.spd]];
    rows.forEach(([k, v], i) => {
      const x = X + (i % 2) * 220;
      const y = 216 + Math.floor(i / 2) * 26;
      this.txt(x, y, k, 14, '#9fb0cc');
      this.txt(x + 190, y, `${v}`, 14, '#f6f0e2', 1);
    });
    const jr = learnedJurus(m, this.flags).map((id) => `${JURUS[id].name} (${JURUS[id].tp})`);
    this.txt(X, 300, 'Jurus', 14, '#f0d08a');
    this.txt(X, 320, jr.join('  ·  ') || '-', 13, '#f6f0e2', 0, 0, HD_BODY, 420);
    const ids = P.members.map((x) => x.id);
    const un = UNITES.filter((u) => u.members.includes(m.id) && u.members.every((x) => ids.includes(x)));
    this.txt(X, 372, 'Serangan gabungan', 14, '#f0d08a');
    this.txt(X, 392, un.map((u) => `${u.name} (${u.members.map((x) => short(HEROES[x].name)).join('+')})`).join('\n') || '-', 13, '#f6f0e2', 0, 0, HD_BODY, 420);
  }
}

// ---------------- Toko ----------------
export class Shop extends Panel {
  constructor(scene, add, party, { title, stock, onChange, kali = 1 }) {
    super(scene, add);
    this.party = party;
    this.kali = kali; // pengali harga (kota diduduki, pesta, nama baik, bajak laut ...)
    this.title = title;
    this.stock = stock;
    this.onChange = onChange;
    this.msg = 'Ketuk barang untuk membeli satu.';
  }

  draw() {
    this.begin(190, 70, 580, 400, this.title);
    this.txt(570, 92, `Kepeng ${this.party.kepeng}`, 16, '#e8d6a8', 1, 0.5);
    this.stock.forEach((k, i) => {
      const it = { ...ITEMS[k], harga: Math.max(1, Math.round(ITEMS[k].harga * this.kali)) };
      const r = { x: 212, y: 124 + i * 54, w: 536, h: 48 };
      const can = this.party.kepeng >= it.harga;
      this.box(r, { dim: !can });
      this.txt(r.x + 14, r.y + 6, it.name, 16, can ? '#f6f0e2' : '#8a8478');
      this.txt(r.x + 14, r.y + 27, it.info, 12, '#9fb0cc');
      this.txt(r.x + 360, r.y + 15, `punya ${this.party.items[k] ?? 0}`, 13, '#c9bea4', 1);
      this.txt(r.x + r.w - 14, r.y + 14, `${it.harga} kepeng`, 16, can ? '#f0d08a' : '#8a8478', 1);
      this.hit(r, () => {
        if (this.party.kepeng < it.harga) {
          this.msg = 'Kepengnya kurang.';
        } else {
          this.party.kepeng -= it.harga;
          this.party.items[k] = (this.party.items[k] ?? 0) + 1;
          this.msg = `Membeli ${it.name}.`;
          this.sfx((a, t) => a.bonang(t, 880, 0.25));
          this.onChange?.();
        }
        this.draw();
      });
    });
    this.txt(480, 448, this.msg, 14, '#d8cfbf', 0.5, 0.5);
  }
}

// ---------------- Tempa senjata ----------------
export class Forge extends Panel {
  constructor(scene, add, party, bab, onChange, bonus = 0) {
    super(scene, add);
    this.party = party;
    this.max = Math.min(8, (TEMPA_MAX[bab] ?? 1) + bonus);
    this.onChange = onChange;
    this.msg = `Senjata bisa ditempa sampai Lv ${this.max} saat ini.${bonus ? ' (Besi Emas +1)' : ''}`;
  }

  draw() {
    this.begin(170, 62, 620, 420, 'Tempa Senjata');
    this.txt(590, 84, `Kepeng ${this.party.kepeng}`, 16, '#e8d6a8', 1, 0.5);
    this.party.members.forEach((m, i) => {
      const h = HEROES[m.id];
      const wl = m.wl ?? 1;
      const cost = TEMPA[wl + 1];
      const top = wl >= this.max || cost === undefined;
      const can = !top && this.party.kepeng >= cost;
      const r = { x: 192, y: 114 + i * 50, w: 576, h: 44 };
      this.box(r, { dim: !can });
      this.txt(r.x + 12, r.y + 5, short(h.name), 15, '#f0d08a');
      this.txt(r.x + 12, r.y + 24, `${h.weapon} Lv ${wl}`, 13, '#f6f0e2');
      this.txt(r.x + 330, r.y + 14, top ? (wl >= 8 ? 'sudah sempurna' : 'tunggu bahan lebih baik') : `→ Lv ${wl + 1}  (Serang +${TEMPA_ATK})`, 13, '#cfe6ff', 1);
      if (!top) this.txt(r.x + r.w - 12, r.y + 13, `${cost} kepeng`, 15, can ? '#f0d08a' : '#8a8478', 1);
      this.hit(r, () => {
        if (top) return;
        if (!can) {
          this.msg = 'Kepengnya kurang.';
        } else {
          this.party.kepeng -= cost;
          m.wl = wl + 1;
          this.msg = `${h.weapon} milik ${short(h.name)} kini Lv ${m.wl}!`;
          this.sfx((a, t) => {
            a.hit(t, 1);
            a.hit(t + 0.25, 1);
            a.bonang(t + 0.5, 880, 0.35);
          });
          this.scene.cameras.main.shake(120, 0.002);
          this.onChange?.();
        }
        this.draw();
      });
    });
    this.txt(480, 458, this.msg, 14, '#d8cfbf', 0.5, 0.5);
  }
}

// ---------------- Pilihan cerita ----------------
export class Choice extends Panel {
  constructor(scene, add, question, options) {
    super(scene, add);
    this.question = question;
    this.options = options;
  }

  draw() {
    const h = 110 + this.options.length * 58;
    const y = 270 - h / 2;
    this.begin(170, y, 620, h, null, false);
    this.txt(480, y + 36, this.question, 19, '#f0d08a', 0.5, 0.5, HD_BODY, 560);
    this.options.forEach((o, i) => {
      const r = { x: 200, y: y + 72 + i * 58, w: 560, h: 48 };
      this.btn(r, o, () => {
        this.sfx((a, t) => a.bonang(t, 520, 0.4));
        this.close(i);
      }, { size: 16 });
    });
  }
}
