// Lagu latar. Filenya di musik/, dibuat oleh alat/lagu.py. Tanpa lagu, game tetap jalan.
import { konteks, saatSuaraSiap } from './suara.js';
const PINGGIR = 0.25; // sama dengan PINGGIR di alat lagu: awal dan akhir file mengulang lagu, jadi sambungannya tidak terdengar
export const PANJANG = { depan: 51.4286, pagi: 57.6, sore: 54.3396 }; // satu putaran dalam detik, dicetak oleh alat/lagu.py
const berkas = new Map(); let mau = null, kini = null, keras = 0, redam = 1, urut = 0, mati = false;
function ambil(id) {
  if (!berkas.has(id)) { const j = fetch(`musik/${id}.mp3`).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }); berkas.set(id, j); j.catch(() => berkas.delete(id)); } return berkas.get(id);
}
function setel(lama = 0.25) { if (kini) kini.g.gain.setTargetAtTime(keras * redam, konteks().currentTime, lama); }
function henti() { if (!kini) return; const { s, g } = kini, t = konteks().currentTime; kini = null; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.12); s.stop(t + 0.7); }
async function segarkan() {
  const ac = konteks(), n = ++urut; if (!mau || mati) return henti(); if (!ac || ac.state !== 'running') return; if (kini?.id === mau) return setel();
  henti(); const id = mau; let b; try { b = await ac.decodeAudioData((await ambil(id)).slice(0)); } catch { return; } if (n !== urut || !mau || mati) return; // sudah pindah lagu selagi menunggu
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; s.loopStart = PINGGIR; s.loopEnd = PINGGIR + PANJANG[id]; g.gain.value = 0; s.connect(g).connect(ac.destination); s.start(0, PINGGIR); kini = { id, s, g }; setel(0.15);
}
saatSuaraSiap(segarkan);
export const musik = {
  putar(id, k) { mau = id; keras = k; segarkan(); }, redam(f) { if (f !== redam) { redam = f; setel(); } }, matikan(b) { mati = b; segarkan(); },
  get keadaan() { return { mau, kini: kini?.id ?? null, keras: kini ? keras * redam : 0 }; },
};
