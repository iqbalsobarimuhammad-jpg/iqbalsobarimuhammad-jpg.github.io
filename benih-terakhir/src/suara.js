// Efek suara dan musik dibuat langsung oleh kode, tanpa berkas.
import { setelan } from './simpan.js';
let ac = null, induk, gMusik, derau, malam = 0;
const nada = (f0, f1, lama, jenis = 'triangle', keras = 0.15, tunda = 0, ke = induk) => {
  const t = ac.currentTime + tunda, o = ac.createOscillator(), g = ac.createGain(); o.type = jenis; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + lama);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(keras, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0005, t + lama); o.connect(g).connect(ke); o.start(t); o.stop(t + lama + 0.03);
};
const desis = (lama, f, keras = 0.2, tunda = 0, q = 0.8, f2 = f) => { const t = ac.currentTime + tunda, s = ac.createBufferSource(), p = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = derau; s.loop = true; p.type = 'bandpass'; p.Q.value = q; p.frequency.setValueAtTime(f, t); p.frequency.exponentialRampToValueAtTime(f2, t + lama); g.gain.setValueAtTime(keras, t); g.gain.exponentialRampToValueAtTime(0.0005, t + lama); s.connect(p).connect(g).connect(induk); s.start(t, Math.random()); s.stop(t + lama + 0.02); };
const BUNYI = {
  tombol: () => nada(560, 700, 0.06, 'sine', 0.1), buka: () => { nada(420, 640, 0.1, 'sine', 0.1); }, tutup: () => nada(520, 340, 0.09, 'sine', 0.09),
  ayun: () => desis(0.13, 900, 0.09, 0, 0.7, 2200), cangkul: () => { desis(0.14, 420, 0.5, 0, 0.6, 180); nada(120, 60, 0.12, 'triangle', 0.25); }, sabit: () => { desis(0.16, 3200, 0.22, 0, 0.8, 1500); desis(0.1, 2400, 0.14, 0.06); },
  palu: () => { nada(190, 60, 0.18, 'square', 0.12); desis(0.2, 700, 0.5, 0, 0.5, 200); nada(1250, 900, 0.12, 'triangle', 0.08); }, siram: () => { desis(0.42, 2600, 0.12, 0, 1.2, 1700); for (let i = 0; i < 4; i++) nada(900 + Math.random() * 700, 1500, 0.05, 'sine', 0.04, 0.05 + i * 0.08); },
  tanam: () => { nada(300, 420, 0.07, 'sine', 0.16); nada(420, 560, 0.08, 'sine', 0.12, 0.07); }, panen: () => [659, 880, 1175].forEach((f, i) => nada(f, f, 0.16, 'triangle', 0.15, i * 0.055)),
  isi: () => { desis(0.7, 500, 0.16, 0, 1.5, 1500); for (let i = 0; i < 6; i++) nada(300 + i * 90, 420 + i * 100, 0.09, 'sine', 0.07, i * 0.1); }, gagal: () => { nada(260, 210, 0.1, 'triangle', 0.13); nada(210, 170, 0.12, 'triangle', 0.12, 0.09); },
  beli: () => { nada(988, 988, 0.08, 'square', 0.035); nada(1319, 1319, 0.2, 'square', 0.035, 0.07); }, setor: () => { desis(0.2, 300, 0.25, 0, 0.7, 900); nada(330, 495, 0.16, 'triangle', 0.13, 0.05); }, makan: () => [0, 0.11, 0.22].forEach((t) => desis(0.06, 1500, 0.2, t, 1, 700)),
  misi: () => [523, 659, 784, 1047].forEach((f, i) => nada(f, f, 0.26, 'triangle', 0.14, i * 0.09)), tidur: () => [659, 523, 440, 330].forEach((f, i) => nada(f, f, 0.6, 'sine', 0.12, i * 0.24)), pagi: () => [392, 523, 587, 784].forEach((f, i) => nada(f, f, 0.5, 'triangle', 0.11, i * 0.13)),
  // pembuka
  angin: () => { desis(5.5, 260, 0.32, 0, 0.7, 520); desis(5, 900, 0.05, 0.4, 2.5, 500); }, gemuruh: () => { desis(5, 70, 1.3, 0, 0.5, 130); desis(4.2, 320, 0.3, 0.2, 0.6, 180); nada(46, 62, 4.5, 'sawtooth', 0.13); }, harap: () => [262, 330, 392, 523].forEach((f, i) => nada(f, f, 2.4, 'sine', 0.08, i * 0.5)),
  sepi: () => [[98, 0], [147, 0.3], [220, 1.2], [294, 2.6], [262, 4.2]].forEach(([f, t]) => nada(f, f, 5, 'sine', 0.075, t)), hantam: () => { nada(95, 28, 1.6, 'sawtooth', 0.42); desis(1.7, 200, 1.3, 0, 0.5, 60); desis(0.4, 2400, 0.35, 0.05, 0.7, 700); }, alarm: () => [0, 0.55, 1.1].forEach((t) => { nada(620, 620, 0.22, 'square', 0.045, t); nada(470, 470, 0.24, 'square', 0.045, t + 0.24); }), buang: () => desis(2.3, 3600, 0.32, 0, 0.6, 900), sadar: () => { desis(0.8, 900, 0.16, 0, 0.9, 2200); nada(330, 392, 1.6, 'sine', 0.08, 0.3); },
  langkah: () => desis(0.05, 500 + Math.random() * 200, 0.05, 0, 0.8), nara: () => nada(620 + Math.random() * 260, 700, 0.045, 'sine', 0.045), pintu: () => desis(0.3, 500, 0.12, 0, 1, 1800),
};
// Musik: petikan seperti kalimba di atas nada panjang yang lembut. Disusun acak tiap birama, jadi tidak berulang persis.
const AKOR = [[130.8, 196, 329.6], [110, 164.8, 261.6], [87.3, 174.6, 261.6], [98, 146.8, 293.7]], TANGGA = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784];
let hening = false; export const heningkan = (v) => { hening = v; }; // musik kebun berhenti selama pembuka
let birama = 0, berikut = 0, posisi = 4;
function putar() {
  if (!ac || ac.state !== 'running' || !setelan.musik || hening) return; if (berikut < ac.currentTime) berikut = ac.currentTime + 0.1; if (berikut > ac.currentTime + 1) return;
  const t0 = berikut - ac.currentTime, k = malam > 0.5 ? 0.42 : 0.33, akor = AKOR[Math.floor(birama / 2) % 4];
  if (birama % 2 === 0) for (const f of akor) { const o = ac.createOscillator(), g = ac.createGain(), t = berikut, l = k * 16; o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + l * 0.3); g.gain.linearRampToValueAtTime(0.0001, t + l * 1.12); o.connect(g).connect(gMusik); o.start(t); o.stop(t + l * 1.15); }
  for (let i = 0; i < 8; i++) if (Math.random() < (i % 4 === 0 ? 0.85 : i % 2 ? 0.28 : 0.55) * (malam > 0.5 ? 0.6 : 1)) { posisi = Math.max(0, Math.min(8, posisi + Math.floor(Math.random() * 5) - 2)); const f = TANGGA[posisi]; nada(f, f, 1.1, 'triangle', 0.1, t0 + i * k, gMusik); nada(f * 3, f * 3, 0.12, 'sine', 0.018, t0 + i * k, gMusik); }
  berikut += k * 8; birama++;
}
export const aturMalam = (v) => { malam = v; };
export function bangunkanSuara() {
  if (document.hidden) return;
  if (!ac) try { ac = new (window.AudioContext || window.webkitAudioContext)(); induk = ac.createGain(); const p = ac.createDynamicsCompressor(); induk.connect(p).connect(ac.destination); gMusik = ac.createGain(); const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 2600; const d = ac.createDelay(1), u = ac.createGain(); d.delayTime.value = 0.36; u.gain.value = 0.28; gMusik.connect(l).connect(p); l.connect(d).connect(u).connect(d); u.connect(p); derau = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const b = derau.getChannelData(0); for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1; terapkan(); setInterval(putar, 300); } catch { ac = null; return; }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
export function terapkan() { if (!ac) return; induk.gain.value = setelan.suara ? 0.9 : 0; gMusik.gain.value = setelan.musik ? 0.55 : 0; }
globalThis.document?.addEventListener('visibilitychange', () => { if (document.hidden) ac?.suspend().catch(() => {}); else if (ac) bangunkanSuara(); });
export function bunyi(n) { if (ac && ac.state === 'running' && setelan.suara) BUNYI[n]?.(); }
