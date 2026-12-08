// Efek halus untuk adegan bergaya ilustrasi HD (bukan piksel):
// titik cahaya, bara api, asap, kilau air, cahaya berdenyut.

export const LINEAR = () => Phaser.Textures.FilterMode.LINEAR;

// Tekstur kecil dari kanvas 2D (dibuat sekali per game)
export function softTextures(scene) {
  const make = (key, w, h, draw) => {
    if (scene.textures.exists(key)) return;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d'), w, h);
    scene.textures.addCanvas(key, c).setFilter(LINEAR());
  };
  make('soft-dot', 64, 64, (g, w) => {
    const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    r.addColorStop(0, 'rgba(255,255,255,1)');
    r.addColorStop(0.35, 'rgba(255,255,255,0.5)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, w, w);
  });
  make('soft-shadow', 128, 32, (g, w, h) => {
    g.translate(w / 2, h / 2);
    g.scale(1, h / w);
    const r = g.createRadialGradient(0, 0, 0, 0, 0, w / 2);
    r.addColorStop(0, 'rgba(40,24,10,0.55)');
    r.addColorStop(1, 'rgba(40,24,10,0)');
    g.fillStyle = r;
    g.fillRect(-w / 2, -w / 2, w, w);
  });
  make('gull', 48, 20, (g) => {
    g.strokeStyle = 'rgba(70,60,70,0.85)';
    g.lineWidth = 3;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(3, 6);
    g.quadraticCurveTo(14, 2, 24, 13);
    g.quadraticCurveTo(34, 2, 45, 6);
    g.stroke();
  });
  // Gradasi gelap di tepi layar (vignette)
  make('vignette', 256, 144, (g, w, h) => {
    const r = g.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, w * 0.62);
    r.addColorStop(0, 'rgba(0,0,0,0)');
    r.addColorStop(1, 'rgba(0,0,0,0.75)');
    g.fillStyle = r;
    g.fillRect(0, 0, w, h);
  });
}

// Lukisan latar memenuhi layar (dunia 960x540), filter halus
export function painting(scene, key, depth = 0) {
  scene.textures.get(key).setFilter(LINEAR());
  return scene.add.image(480, 270, key).setDisplaySize(960, 540).setDepth(depth);
}

// Bara api beterbangan naik
export function embersHD(scene, o = {}) {
  return scene.add
    .particles(0, 0, 'soft-dot', {
      x: { min: o.x0 ?? 0, max: o.x1 ?? 960 },
      y: { min: o.y0 ?? 520, max: o.y1 ?? 560 },
      lifespan: { min: 2500, max: 5500 },
      speedY: { min: -(o.speed ?? 1) * 70, max: -(o.speed ?? 1) * 25 },
      speedX: { min: -18, max: 18 },
      scale: { start: o.size ?? 0.09, end: 0 },
      tint: o.tint ?? [0xffd27a, 0xff8a3a, 0xffb050],
      alpha: { start: 1, end: 0.2 },
      blendMode: 'ADD',
      frequency: o.freq ?? 60,
      advance: 3000,
    })
    .setDepth(o.depth ?? 5);
}

// Asap tebal naik dari satu titik
export function smokeHD(scene, x, y, o = {}) {
  return scene.add
    .particles(x, y, 'soft-dot', {
      lifespan: o.life ?? 6000,
      speedY: { min: -30, max: -16 },
      speedX: { min: -14, max: -4 },
      scale: { start: o.s0 ?? 0.5, end: o.s1 ?? 3.2 },
      alpha: { start: o.alpha ?? 0.42, end: 0 },
      tint: o.tint ?? [0x2c2428, 0x4a4044, 0x6a5e5e],
      x: { min: -14, max: 14 },
      frequency: o.freq ?? 55,
      advance: o.advance ?? 0,
    })
    .setDepth(o.depth ?? 1);
}

// Kilau kecil di permukaan air dalam satu kotak
export function glintsHD(scene, x0, y0, x1, y1, o = {}) {
  return scene.add
    .particles(0, 0, 'soft-dot', {
      x: { min: x0, max: x1 },
      y: { min: y0, max: y1 },
      lifespan: { min: 700, max: 1500 },
      scaleX: { onEmit: () => 0, onUpdate: (p, k, t) => Math.sin(t * Math.PI) * (o.w ?? 0.16) },
      scaleY: { onEmit: () => 0, onUpdate: (p, k, t) => Math.sin(t * Math.PI) * (o.h ?? 0.045) },
      alpha: o.alpha ?? 0.85,
      tint: o.tint ?? 0xfff4d6,
      blendMode: 'ADD',
      frequency: o.freq ?? 30,
    })
    .setDepth(o.depth ?? 2);
}

// Cahaya lembut yang berdenyut (api obor, cahaya pusaka)
export function glowHD(scene, x, y, o = {}) {
  const g = scene.add
    .image(x, y, 'soft-dot')
    .setTint(o.tint ?? 0xff8a3a)
    .setBlendMode('ADD')
    .setScale(o.scale ?? 2)
    .setAlpha(o.alpha ?? 0.5)
    .setDepth(o.depth ?? 3);
  scene.tweens.add({
    targets: g,
    alpha: (o.alpha ?? 0.5) * (o.flicker ?? 0.6),
    scale: (o.scale ?? 2) * (o.pulse ?? 1.06),
    duration: o.speed ?? 260,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.easeInOut',
    delay: Math.random() * 200,
  });
  return g;
}
