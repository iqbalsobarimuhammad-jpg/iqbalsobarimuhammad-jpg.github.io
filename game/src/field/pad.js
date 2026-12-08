// Kontrol jelajah: joystick virtual (jempol kiri) + tombol aksi A (jempol kanan).
// Di komputer: panah/WASD untuk jalan, Shift untuk lari, Z/Spasi/Enter untuk aksi.
// Semua posisi memakai koordinat UI 960x540 (kanvas 1920x1080 dibagi 2).
import { HD_BODY } from '../ui.js';

const BASE_R = 58;
const KNOB_R = 26;
const BTN = { x: 858, y: 432, r: 46 };

function circleTex(scene, key, r, draw) {
  if (scene.textures.exists(key)) return key;
  const c = document.createElement('canvas');
  c.width = c.height = r * 4 + 8;
  const g = c.getContext('2d');
  g.scale(2, 2);
  draw(g, r + 2);
  scene.textures.addCanvas(key, c).setFilter(Phaser.Textures.FilterMode.LINEAR);
  return key;
}

export class Pad {
  // add(obj) = fungsi untuk memasukkan objek ke lapisan UI
  constructor(scene, add) {
    this.scene = scene;
    this.dx = 0;
    this.dy = 0;
    this.mag = 0;
    this.enabled = true;
    this.lockUntil = 0;
    this.onAction = null;
    this.stickId = null;
    this.btnId = null;

    circleTex(scene, 'pad-base', BASE_R, (g, c) => {
      g.beginPath();
      g.arc(c, c, BASE_R - 1, 0, Math.PI * 2);
      g.fillStyle = 'rgba(10,14,30,0.35)';
      g.fill();
      g.lineWidth = 2;
      g.strokeStyle = 'rgba(240,208,138,0.55)';
      g.stroke();
    });
    circleTex(scene, 'pad-knob', KNOB_R, (g, c) => {
      const f = g.createRadialGradient(c - 6, c - 6, 2, c, c, KNOB_R);
      f.addColorStop(0, 'rgba(255,244,214,0.95)');
      f.addColorStop(1, 'rgba(200,154,82,0.9)');
      g.beginPath();
      g.arc(c, c, KNOB_R - 1, 0, Math.PI * 2);
      g.fillStyle = f;
      g.fill();
    });
    circleTex(scene, 'pad-btn', BTN.r, (g, c) => {
      const f = g.createRadialGradient(c, c - 10, 4, c, c, BTN.r);
      f.addColorStop(0, 'rgba(70,96,150,0.85)');
      f.addColorStop(1, 'rgba(16,22,44,0.85)');
      g.beginPath();
      g.arc(c, c, BTN.r - 1, 0, Math.PI * 2);
      g.fillStyle = f;
      g.fill();
      g.lineWidth = 2.5;
      g.strokeStyle = 'rgba(240,208,138,0.9)';
      g.stroke();
    });

    // Joystick: muncul di tempat jempol menyentuh
    this.base = add(scene.add.image(112, 428, 'pad-base').setDisplaySize(BASE_R * 2, BASE_R * 2).setAlpha(0.45).setDepth(200));
    this.knob = add(scene.add.image(112, 428, 'pad-knob').setDisplaySize(KNOB_R * 2, KNOB_R * 2).setAlpha(0.5).setDepth(201));
    // Tombol aksi
    this.btn = add(scene.add.image(BTN.x, BTN.y, 'pad-btn').setDisplaySize(BTN.r * 2, BTN.r * 2).setDepth(200).setAlpha(0.75));
    this.btnText = add(
      scene.add.text(BTN.x, BTN.y, 'A', { fontFamily: HD_BODY, fontSize: '28px', fontStyle: '800', color: '#f0d08a' }).setOrigin(0.5).setResolution(2).setDepth(201),
    );
    this.btnLabel = add(
      scene.add
        .text(BTN.x, BTN.y + BTN.r + 14, '', { fontFamily: HD_BODY, fontSize: '16px', fontStyle: '700', color: '#fff4d6' })
        .setOrigin(0.5)
        .setResolution(2)
        .setShadow(0, 2, 'rgba(0,0,0,0.8)', 3, false, true)
        .setDepth(201),
    );

    const ui = (p) => ({ x: p.x / 2, y: p.y / 2 });
    scene.input.on('pointerdown', (p) => {
      if (!this.enabled) return;
      const u = ui(p);
      if (Phaser.Math.Distance.Between(u.x, u.y, BTN.x, BTN.y) < BTN.r + 26) {
        this.btnId = p.id;
        this.btn.setScale(this.btn.scaleX * 0.92);
        this.fire();
        return;
      }
      if (u.x < 560 && this.stickId === null) {
        this.stickId = p.id;
        this.ox = u.x;
        this.oy = u.y;
        this.base.setPosition(u.x, u.y).setAlpha(0.9);
        this.knob.setPosition(u.x, u.y).setAlpha(1);
      }
    });
    scene.input.on('pointermove', (p) => {
      if (p.id !== this.stickId) return;
      const u = ui(p);
      let vx = u.x - this.ox;
      let vy = u.y - this.oy;
      const d = Math.hypot(vx, vy);
      if (d > BASE_R) {
        vx = (vx / d) * BASE_R;
        vy = (vy / d) * BASE_R;
      }
      this.knob.setPosition(this.ox + vx, this.oy + vy);
      const m = Math.min(1, d / BASE_R);
      this.mag = m < 0.18 ? 0 : m;
      this.dx = d > 0 ? vx / BASE_R : 0;
      this.dy = d > 0 ? vy / BASE_R : 0;
    });
    const up = (p) => {
      if (p.id === this.btnId) {
        this.btnId = null;
        this.btn.setDisplaySize(BTN.r * 2, BTN.r * 2);
      }
      if (p.id === this.stickId) this.release();
    };
    scene.input.on('pointerup', up);
    scene.input.on('pointerupoutside', up);

    const kb = scene.input.keyboard;
    if (kb) {
      this.keys = kb.addKeys('UP,DOWN,LEFT,RIGHT,W,A,S,D,SHIFT');
      kb.on('keydown', (e) => {
        if (['z', 'Z', ' ', 'Enter'].includes(e.key)) this.fire();
      });
    }
  }

  release() {
    this.stickId = null;
    this.dx = this.dy = this.mag = 0;
    this.base.setPosition(112, 428).setAlpha(0.45);
    this.knob.setPosition(112, 428).setAlpha(0.5);
  }

  fire() {
    if (!this.enabled || this.scene.time.now < this.lockUntil) return;
    // Ditunda 1 tik supaya sentuhan yang sama tidak langsung melewati baris dialog pertama
    this.scene.time.delayedCall(1, () => this.onAction?.());
  }

  setEnabled(on) {
    this.enabled = on;
    if (!on) this.release();
    else this.lockUntil = this.scene.time.now + 250;
    for (const o of [this.base, this.knob, this.btn, this.btnText, this.btnLabel]) o.setVisible(on);
  }

  setLabel(str) {
    if (this.btnLabel.text !== str) this.btnLabel.setText(str);
    this.btn.setAlpha(str ? 1 : 0.6);
  }

  // Arah gerak gabungan (joystick atau keyboard). Mengembalikan {x, y, run}
  read() {
    if (!this.enabled) return { x: 0, y: 0, run: false };
    const k = this.keys;
    if (k) {
      const kx = (k.RIGHT.isDown || k.D.isDown ? 1 : 0) - (k.LEFT.isDown || k.A.isDown ? 1 : 0);
      const ky = (k.DOWN.isDown || k.S.isDown ? 1 : 0) - (k.UP.isDown || k.W.isDown ? 1 : 0);
      if (kx || ky) {
        const l = Math.hypot(kx, ky);
        return { x: kx / l, y: ky / l, run: k.SHIFT.isDown };
      }
    }
    if (this.mag === 0) return { x: 0, y: 0, run: false };
    const l = Math.hypot(this.dx, this.dy) || 1;
    return { x: this.dx / l, y: this.dy / l, run: this.mag > 0.82 };
  }
}
