// Alat bantu bersama untuk peta jelajah dan peta dunia.
import { HD_BODY, HD_TITLE } from '../ui.js';

// Status cerita (bendera). Disimpan di registry game.
export function getFlags(scene) {
  let f = scene.registry.get('flags');
  if (!f) {
    f = { tahap: 'ikan', tujuan: 'Antar kakap ke bengkel Empu Galih' };
    scene.registry.set('flags', f);
  }
  return f;
}

export const NPC_SPRITES = ['npc-mboksari', 'npc-sekar', 'npc-nelayan-tua', 'npc-nelayan-muda', 'npc-bocah', 'npc-empu-galih', 'npc-lamba', 'npc-lintang', 'npc-kencana', 'npc-prajurit', 'npc-pendeta'];

// Muat sprite jelajah yang belum ada (dipanggil di preload)
export function loadFieldSprites(scene) {
  if (!scene.textures.exists('banyu-jalan')) scene.load.spritesheet('banyu-jalan', 'assets/sprite/banyu-jalan.webp', { frameWidth: 158, frameHeight: 228 });
  if (!scene.textures.exists('banyu-px')) scene.load.spritesheet('banyu-px', 'assets/sprite/banyu-px.png', { frameWidth: 16, frameHeight: 24 });
  for (const k of NPC_SPRITES) if (!scene.textures.exists(k)) scene.load.image(k, `assets/sprite/${k}.webp`);
}

// Tulisan "Memuat..." selama preload (hanya jika ada yang dimuat)
export function loadingText(scene) {
  if (scene.load.list.size === 0) return;
  const t = scene.add
    .text(480, 270, 'Memuat...', { fontFamily: HD_BODY, fontSize: '22px', color: '#bfb6a0' })
    .setOrigin(0.5)
    .setResolution(2);
  const onProgress = (p) => t.setText(`Memuat... ${Math.round(p * 100)}%`);
  scene.load.on('progress', onProgress);
  scene.load.once('complete', () => {
    scene.load.off('progress', onProgress);
    t.destroy();
  });
}

// Kotak tujuan di pojok kiri atas
export class Objective {
  constructor(scene, add) {
    this.scene = scene;
    this.bg = add(scene.add.rectangle(10, 10, 10, 34, 0x0a0e1e, 0.62).setOrigin(0).setStrokeStyle(1, 0xf0d08a, 0.5).setDepth(150));
    this.icon = add(scene.add.text(22, 27, '◆', { fontFamily: HD_BODY, fontSize: '13px', color: '#f0d08a' }).setOrigin(0, 0.5).setResolution(2).setDepth(151));
    this.t = add(scene.add.text(40, 27, '', { fontFamily: HD_BODY, fontSize: '16px', fontStyle: '700', color: '#f6f0e2' }).setOrigin(0, 0.5).setResolution(2).setDepth(151));
    this.set(getFlags(scene).tujuan);
  }

  set(str) {
    const on = !!str;
    for (const o of [this.bg, this.icon, this.t]) o.setVisible(on);
    if (!on) return;
    this.t.setText(str);
    this.bg.width = this.t.width + 44;
    this.bg.setSize(this.t.width + 44, 34);
  }

  pulse() {
    this.scene.tweens.add({ targets: [this.bg, this.t, this.icon], alpha: { from: 0.2, to: 1 }, duration: 260, repeat: 2 });
  }
}

// Segitiga emas penanda tujuan (dipakai peta dunia & peta jelajah)
export function teksturTanda(scene) {
  if (scene.textures.exists('tanda')) return 'tanda';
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
  scene.textures.addCanvas('tanda', c).setFilter(Phaser.Textures.FilterMode.LINEAR);
  return 'tanda';
}

// Nama tempat muncul sebentar di atas layar
export function placeBanner(scene, add, name) {
  const t = add(
    scene.add
      .text(480, 86, name, { fontFamily: HD_TITLE, fontSize: '34px', fontStyle: '700', color: '#fff1c8' })
      .setOrigin(0.5)
      .setResolution(2)
      .setLetterSpacing(3)
      .setShadow(0, 3, 'rgba(0,0,0,0.85)', 6, false, true)
      .setDepth(160)
      .setAlpha(0),
  );
  const line = add(scene.add.rectangle(480, 112, 280, 2, 0xd9b26a, 0.9).setDepth(160).setScale(0, 1));
  scene.tweens.add({ targets: t, alpha: 1, duration: 600, delay: 300 });
  scene.tweens.add({ targets: line, scaleX: 1, duration: 800, delay: 400, ease: 'Cubic.easeOut' });
  scene.tweens.add({ targets: [t, line], alpha: 0, duration: 700, delay: 2600, onComplete: () => (t.destroy(), line.destroy()) });
}
