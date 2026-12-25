// Lagu latar: tema di halaman depan, lagu tiap map saat dibangun dan dimainkan. Filenya di musik/, dibuat oleh alat/lagu.py.
import { setelan, simpanSetelan } from './simpan.js';
import { konteks, saatSuaraSiap } from './suara.js';

const PINGGIR = 0.25; // sama dengan PINGGIR di alat/lagu.py: awal dan akhir file mengulang lagu, jadi sambungannya tidak terdengar
const berkas = new Map(); // isi mp3 yang sudah diambil; yang sudah diurai hanya lagu yang sedang bunyi, karena besar di memori
let mau = null, kini = null, keras = 0, redam = 1, bicara = 0, urut = 0;

function ambil(id) {
  if (!berkas.has(id)) {
    const j = fetch(`musik/${id}.mp3`).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
    berkas.set(id, j); j.catch(() => berkas.delete(id)); // gagal (misalnya sedang tanpa internet): dicoba lagi lain kali
  }
  return berkas.get(id);
}
const boleh = () => mau && !setelan.bisu && !setelan.tanpaMusik;
function setelKeras(lama = 0.25) { if (kini) kini.g.gain.setTargetAtTime(keras * redam * (bicara ? 0.3 : 1), konteks().currentTime, lama); }
function hentikan() {
  if (!kini) return; const { s, g } = kini, t = konteks().currentTime; kini = null;
  g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.12); s.stop(t + 0.7);
}
async function segarkan() {
  const ac = konteks(), n = ++urut;
  if (!boleh()) return hentikan();
  if (!ac || ac.state !== 'running') return;
  if (kini?.id === mau) return setelKeras();
  hentikan(); const id = mau;
  let b; try { b = await ac.decodeAudioData((await ambil(id)).slice(0)); } catch { return; } // tanpa lagu, game tetap jalan
  if (n !== urut || !boleh()) return; // sudah pindah lagu selagi menunggu
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; s.loopStart = PINGGIR; s.loopEnd = PINGGIR + PANJANG[id];
  g.gain.value = 0; s.connect(g).connect(ac.destination); s.start(0, PINGGIR); kini = { id, s, g }; setelKeras(0.15);
}
saatSuaraSiap(segarkan);

// Panjang satu putaran dalam detik, dicetak oleh alat/lagu.py. Tidak bisa dibaca dari mp3 karena ujungnya ditambah kekosongan.
export const PANJANG = { tema: 60, padang: 55.3846, pulau: 52.3636, angka: 64, inggris: 65.0847, parkour: 54.0845, koin: 54.3396, balap: 49.2308, kejar: 55.6522, menara: 61.9355, istana: 60 };

export const musik = {
  putar(id, k) { mau = PANJANG[id] ? id : null; keras = k; if (boleh()) ambil(id).catch(() => {}); segarkan(); },
  redam(f) { if (f !== redam) { redam = f; setelKeras(); } },
  // Lagu mengecil selagi kata bahasa Inggris diucapkan.
  selaBicara() { clearTimeout(bicara); bicara = setTimeout(() => { bicara = 0; setelKeras(); }, 2200); setelKeras(0.06); },
  segarkan,
  ganti() { setelan.tanpaMusik = !setelan.tanpaMusik; simpanSetelan(); segarkan(); },
  get keadaan() { return { mau, kini: kini?.id ?? null, keras: kini ? keras * redam * (bicara ? 0.3 : 1) : 0 }; },
};
