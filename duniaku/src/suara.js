// Efek suara dibuat langsung oleh kode, tanpa file.
import { setelan, simpanSetelan } from './simpan.js';
let ac = null, siap = () => {};
const nada = (f0, f1, lama, jenis = 'square', keras = 0.12, tunda = 0) => {
  const t = ac.currentTime + tunda, o = ac.createOscillator(), g = ac.createGain();
  o.type = jenis; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + lama);
  g.gain.setValueAtTime(keras, t); g.gain.exponentialRampToValueAtTime(0.0008, t + lama);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + lama + 0.02);
};
const BUNYI = {
  taruh: () => nada(320, 520, 0.08, 'triangle', 0.25), hapus: () => nada(300, 120, 0.1, 'triangle', 0.25),
  warna: () => nada(600, 900, 0.09, 'sine', 0.18), tombol: () => nada(520, 640, 0.05, 'sine', 0.12),
  lompat: () => nada(260, 520, 0.14, 'triangle', 0.18), pantul: () => nada(200, 900, 0.28, 'sine', 0.25), mendarat: () => nada(150, 70, 0.08, 'triangle', 0.2),
  koin: () => { nada(988, 988, 0.07, 'square', 0.06); nada(1319, 1319, 0.22, 'square', 0.06, 0.07); },
  cek: () => [523, 659, 784].forEach((f, i) => nada(f, f, 0.16, 'triangle', 0.18, i * 0.08)),
  kalah: () => nada(420, 80, 0.4, 'sawtooth', 0.09), injak: () => nada(180, 520, 0.12, 'square', 0.09),
  ayun: () => nada(620, 210, 0.13, 'sine', 0.13),
  pintu: () => nada(170, 230, 0.12, 'triangle', 0.14), cebur: () => nada(700, 180, 0.2, 'sine', 0.16),
  kunci: () => { nada(220, 200, 0.07, 'square', 0.07); nada(180, 160, 0.09, 'square', 0.07, 0.09); }, buka: () => [392, 523, 784].forEach((f, i) => nada(f, f, 0.18, 'triangle', 0.18, i * 0.09)),
  ajaib: () => [660, 880, 1175, 1568].forEach((f, i) => nada(f, f, 0.12, 'sine', 0.12, i * 0.05)), dorong: () => nada(240, 1100, 0.22, 'sawtooth', 0.06), kuat: () => nada(330, 1320, 0.35, 'triangle', 0.18),
  retak: () => nada(240, 160, 0.07, 'square', 0.06), runtuh: () => nada(200, 60, 0.22, 'triangle', 0.2), pindah: () => nada(1200, 300, 0.25, 'sine', 0.16), teman: () => { nada(500, 640, 0.08, 'triangle', 0.16); nada(640, 540, 0.1, 'triangle', 0.16, 0.09); },
  soal: () => [523, 784].forEach((f, i) => nada(f, f, 0.14, 'sine', 0.16, i * 0.09)), benar: () => [659, 784, 1047, 1319].forEach((f, i) => nada(f, f, 0.18, 'triangle', 0.18, i * 0.08)), salah: () => nada(330, 262, 0.2, 'sine', 0.14),
  gerbang: () => nada(120, 60, 0.5, 'triangle', 0.24), peti: () => [784, 988, 1175, 1568].forEach((f, i) => nada(f, f, 0.12, 'square', 0.05, i * 0.07)), petiLain: () => nada(988, 1319, 0.15, 'square', 0.04),
  tamat: () => [440, 392, 349, 262].forEach((f, i) => nada(f, f * 0.97, 0.26, 'triangle', 0.18, i * 0.17)),
  menang: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => nada(f, f, 0.24, 'triangle', 0.2, i * 0.12)),
};
export function bangunkanSuara() {
  if (document.hidden) return;
  if (!ac) try { ac = new (window.AudioContext || window.webkitAudioContext)(); ac.addEventListener('statechange', () => { if (ac.state === 'running') siap(); }); if (ac.state === 'running') siap(); } catch { return; }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
export const konteks = () => ac;
export const saatSuaraSiap = (f) => { siap = f; };
// Aplikasi di belakang layar tidak boleh terus berbunyi.
globalThis.document?.addEventListener('visibilitychange', () => { if (document.hidden) ac?.suspend().catch(() => {}); else if (ac) bangunkanSuara(); });
export function bunyi(n) { if (setelan.bisu || !ac || ac.state !== 'running' || !BUNYI[n]) return; BUNYI[n](); }
export function gantiBisu() { setelan.bisu = !setelan.bisu; simpanSetelan(); return setelan.bisu; }
