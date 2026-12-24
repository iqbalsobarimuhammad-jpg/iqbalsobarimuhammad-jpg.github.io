import { StartScene } from './scenes/StartScene.js';
import { IntroScene } from './scenes/IntroScene.js';
import { TitleScene } from './scenes/TitleScene.js';
import { KalisariScene } from './scenes/KalisariScene.js';
import { FieldScene } from './scenes/FieldScene.js';
import { WorldScene } from './scenes/WorldScene.js';
import { BattleScene } from './scenes/BattleScene.js';
import { LautScene } from './scenes/LautScene.js';
import { SinggahScene } from './scenes/SinggahScene.js';

async function loadFonts() {
  const list = [
    ['Pixelify Sans', 'assets/fonts/pixelify-sans-latin-400-normal.woff2', '400'],
    ['Pixelify Sans', 'assets/fonts/pixelify-sans-latin-700-normal.woff2', '700'],
    ['Jersey 10', 'assets/fonts/jersey-10-latin-400-normal.woff2', '400'],
    ['Cinzel', 'assets/fonts/cinzel-latin-700-normal.woff2', '700'],
    ['Nunito', 'assets/fonts/nunito-latin-400-normal.woff2', '400'],
    ['Nunito', 'assets/fonts/nunito-latin-700-normal.woff2', '700'],
    ['Nunito', 'assets/fonts/nunito-latin-800-normal.woff2', '800'],
  ];
  await Promise.all(
    list.map(async ([family, url, weight]) => {
      try {
        const f = new FontFace(family, `url(${url})`, { weight });
        await f.load();
        document.fonts.add(f);
      } catch (e) {
        console.warn('Font gagal dimuat:', family, e);
      }
    }),
  );
}

await loadFonts();

window.game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  // Kanvas 1920x1080 (HD). Dunia game tetap memakai koordinat 960x540,
  // kamera tiap scene di-zoom 2x supaya potret HD dan teks tetap tajam.
  width: 1920,
  height: 1080,
  backgroundColor: '#000000',
  pixelArt: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  audio: { noAudio: true },
  input: { activePointers: 3 },
  scene: [StartScene, IntroScene, TitleScene, KalisariScene, FieldScene, WorldScene, BattleScene, LautScene, SinggahScene],
});
