// Efek suara dihitung langsung oleh kode, tanpa file.
let ac = null, bisu = false; const pendengar = [];
export const konteks = () => ac, saatSuaraSiap = (f) => pendengar.push(f);
const nada = (f0, f1, lama, jenis = 'triangle', keras = 0.16, tunda = 0) => { const t = ac.currentTime + tunda, o = ac.createOscillator(), g = ac.createGain(); o.type = jenis; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + lama); g.gain.setValueAtTime(keras, t); g.gain.exponentialRampToValueAtTime(0.0008, t + lama); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + lama + 0.02); };
let derau = null;
const desis = (lama, keras, frek, tunda = 0) => { if (!derau) { derau = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = derau.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const t = ac.currentTime + tunda, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = derau; s.loop = true; f.type = 'bandpass'; f.frequency.value = frek; g.gain.setValueAtTime(keras, t); g.gain.exponentialRampToValueAtTime(0.0008, t + lama); s.connect(f).connect(g).connect(ac.destination); s.start(t, Math.random() * 0.5); s.stop(t + lama); };
const deret = (l, lama, jeda, jenis, keras) => l.forEach((f, i) => nada(f, f, lama, jenis, keras, i * jeda));
const BUNYI = {
  ketuk: () => nada(520, 640, 0.05, 'sine', 0.12), gelas: () => nada(1700, 1650, 0.16, 'sine', 0.1), es: () => { nada(2100, 1900, 0.07, 'sine', 0.1); nada(2500, 2300, 0.09, 'sine', 0.09, 0.08); }, tuang: () => { desis(0.16, 0.05, 900); nada(300 + Math.random() * 200, 700, 0.09, 'sine', 0.03); },
  goreng: () => { desis(0.7, 0.16, 5200); desis(0.4, 0.1, 3000, 0.05); }, matang: () => deret([1175, 1568], 0.12, 0.09, 'sine', 0.1), nasi: () => nada(260, 190, 0.09), bungkus: () => { desis(0.16, 0.14, 2600); desis(0.12, 0.1, 3400, 0.13); }, jadi: () => deret([659, 880], 0.12, 0.07, 'triangle', 0.15),
  datang: () => deret([784, 659], 0.22, 0.16, 'sine', 0.14), uang: () => { desis(0.09, 0.12, 3800); nada(700, 900, 0.05, 'sine', 0.05); }, benar: () => deret([659, 784, 1047, 1319], 0.18, 0.08, 'triangle', 0.17), belum: () => deret([392, 349], 0.2, 0.15, 'sine', 0.14), bel: () => deret([1568, 2093], 0.35, 0.02, 'sine', 0.1),
  beli: () => { nada(200, 150, 0.1, 'triangle', 0.2); deret([1047, 1319, 1568, 2093], 0.2, 0.07, 'triangle', 0.13); }, pindah: () => desis(0.16, 0.12, 1700), balik: () => { desis(0.4, 0.13, 4600); nada(420, 300, 0.07); }, cair: () => { for (let i = 0; i < 4; i++) nada(500 + i * 90, 760 + i * 90, 0.07, 'sine', 0.07, i * 0.05); },
  laci: () => { nada(200, 150, 0.1, 'triangle', 0.2); nada(1568, 1568, 0.4, 'sine', 0.09, 0.08); }, tutup: () => deret([523, 659, 784, 1047, 784, 1047], 0.24, 0.12, 'triangle', 0.18),
};
let siap = false;
export function bangunkan() { if (document.hidden) return; if (!ac) try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; } if (ac.state !== 'running') ac.resume().then(() => pendengar.forEach((f) => f())).catch(() => {}); else if (!siap) { siap = true; pendengar.forEach((f) => f()); } }
export const aturBisu = (b) => { bisu = b; };
export function bunyi(n) { if (!bisu && ac?.state === 'running') BUNYI[n]?.(); }
document.addEventListener('visibilitychange', () => { if (document.hidden) ac?.suspend().catch(() => {}); else if (ac) bangunkan(); });
