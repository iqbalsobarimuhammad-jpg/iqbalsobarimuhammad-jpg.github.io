// Layar pertama: "Sentuh layar untuk memulai".
// Wajib ada karena browser HP baru mengizinkan suara setelah layar disentuh.
import { Gamelan } from '../audio/gamelan.js';
import { text, isPortrait, hdCamera, HD_BODY } from '../ui.js';

const POTRET = ['banyu-senang', 'banyu-marah', 'mboksari', 'sekar', 'warga', 'mahesa', 'empu-galih', 'daeng-lamba', 'lintang', 'paksi-anom', 'dyah-kencana'];

// Gambar besar untuk intro & bab 1, dimuat di belakang layar sambil menunggu sentuhan
const LATAR = {
  'intro-nusantara': 'assets/latar/intro-nusantara.webp',
  'intro-malam': 'assets/latar/intro-malam.webp',
  'intro-balairung': 'assets/latar/intro-balairung.webp',
  'intro-sumpah': 'assets/latar/intro-sumpah.webp',
  'intro-armada': 'assets/latar/intro-armada.webp',
  'intro-desa-terbakar': 'assets/latar/intro-desa-terbakar.webp',
  'intro-cahaya': 'assets/latar/intro-cahaya.webp',
  'latar-kalisari': 'assets/latar/kalisari-pagi.webp',
  'tokoh-banyu': 'assets/tokoh/banyu.webp',
  'mahesa-badan': 'assets/tokoh/mahesa-badan.webp',
  'banyu-marah-badan': 'assets/potret/banyu-marah-badan.webp',
};

export class StartScene extends Phaser.Scene {
  constructor() {
    super('Start');
  }

  preload() {
    // Potret HD para tokoh
    for (const k of POTRET) this.load.image(k, `assets/potret/${k}.webp`);
  }

  create() {
    hdCamera(this.cameras.main);
    for (const k of POTRET) if (this.textures.exists(k)) this.textures.get(k).setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.ready = false;

    const tap = text(this, 480, 270, 'Memuat gambar... 0%', { font: HD_BODY, bold: true, size: 26, color: '#f3e2c0', spacing: 3 });
    text(this, 480, 322, 'Nyalakan suara untuk mendengar gamelan', { font: HD_BODY, size: 18, color: '#8f8676' });
    this.hint = text(this, 480, 470, 'Putar HP ke posisi mendatar (landscape) biar layarnya penuh', { font: HD_BODY, size: 18, color: '#d9a066' });
    this.hint.setVisible(isPortrait());
    this.scale.on('resize', () => this.hint.setVisible(isPortrait()));

    // Muat lukisan intro sambil menunggu sentuhan pertama
    const siap = () => {
      this.ready = true;
      tap.setText('SENTUH LAYAR UNTUK MEMULAI');
      this.tweens.add({ targets: tap, alpha: 0.25, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    };
    let n = 0;
    for (const [k, url] of Object.entries(LATAR)) {
      if (!this.textures.exists(k)) {
        this.load.image(k, url);
        n++;
      }
    }
    if (n === 0) siap();
    else {
      this.load.on('progress', (p) => !this.ready && tap.setText(`Memuat gambar... ${Math.round(p * 100)}%`));
      this.load.once('complete', siap);
      this.load.start();
    }

    const go = () => {
      if (!this.ready || this.started) return;
      this.started = true;
      let audio = this.registry.get('audio');
      if (!audio) {
        try {
          audio = new Gamelan();
          this.registry.set('audio', audio);
        } catch (e) {
          console.warn('Audio tidak tersedia', e);
        }
      }
      audio?.resume();
      // Layar penuh + kunci landscape (hanya di HP)
      if (this.sys.game.device.input.touch && !this.scale.isFullscreen) {
        try {
          this.scale.startFullscreen();
          screen.orientation?.lock?.('landscape').catch(() => {});
        } catch (e) {
          /* tidak apa-apa */
        }
      }
      // Untuk pengujian: ?peta=kalisari|bengkel|dunia&tahap=ikan|serangan langsung ke peta jelajah
      const q = new URLSearchParams(location.search);
      const peta = q.get('peta');
      const tarung = q.get('tarung'); // ?tarung=pesisir&lv=3&galih=1&musuh=ketam:2,camar:3
      if (peta || tarung) this.registry.set('flags', { tahap: q.get('tahap') ?? 'ikan', galih: q.has('galih'), tutor: q.has('tutor') ? false : undefined, tujuan: 'Uji coba' });
      if (q.has('lv')) this.registry.set('party', { kepeng: 0, items: { jamu: 3, kelapa: 1 }, members: [{ id: 'banyu', lv: +q.get('lv'), xp: 0, hp: 9999, tp: 999 }] });
      this.cameras.main.fadeOut(500, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        if (tarung) {
          const musuh = (q.get('musuh') ?? 'ketam:1').split(',').map((x) => ({ id: x.split(':')[0], lv: +(x.split(':')[1] ?? 1) }));
          this.scene.start('Battle', { zone: tarung, enemies: musuh, back: { at: 'kalisari' } });
        } else if (peta === 'dunia') this.scene.start('World', { at: q.get('di') ?? 'kalisari' });
        else if (peta) this.scene.start('Field', { map: peta, spawn: q.get('di') ?? 'dariDunia' });
        else this.scene.start('Intro');
      });
    };
    this.input.on('pointerup', go);
    this.input.keyboard?.on('keydown', go);
  }
}
