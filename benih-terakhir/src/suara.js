// Efek suara dibuat langsung oleh kode. Lagu diputar dari berkas di musik/.
import { setelan } from './simpan.js';
let ac = null, induk, gMusik, gLagu, derau;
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
  lebur: () => { desis(1.6, 300, 0.2, 0, 2, 2400); for (let i = 0; i < 9; i++) nada(220 * 1.12 ** i, 240 * 1.12 ** i, 0.3, 'sine', 0.06, i * 0.14); }, ambil: () => [0, 0.06, 0.13].forEach((t, i) => nada(700 + i * 160, 1100 + i * 160, 0.07, 'triangle', 0.12, t)), temuan: () => [392, 523, 659, 784, 1047].forEach((f, i) => { nada(f, f, 1.5, 'sine', 0.1, i * 0.16); nada(f * 2, f * 2, 0.9, 'triangle', 0.03, i * 0.16); }),
  masak: () => { desis(1.3, 5200, 0.13, 0, 0.6, 3800); desis(0.9, 900, 0.1, 0.15, 1.5, 1500); [523, 659, 880].forEach((f, i) => nada(f, f, 0.4, 'sine', 0.09, 0.9 + i * 0.1)); },
  tempa: () => { for (let i = 0; i < 3; i++) { const t = i * 0.26; nada(1500 + i * 180, 1350 + i * 180, 0.35, 'triangle', 0.14, t); nada(2900, 2700, 0.2, 'sine', 0.05, t); desis(0.07, 3200, 0.3, t, 0.7, 1500); } [784, 1047, 1319].forEach((f, i) => nada(f, f, 0.4, 'sine', 0.08, 0.85 + i * 0.09)); },
  drone: () => { nada(120, 330, 1.4, 'sawtooth', 0.05); nada(124, 338, 1.4, 'sawtooth', 0.04); desis(1.5, 700, 0.12, 0, 0.9, 2600); [880, 1175].forEach((f, i) => nada(f, f, 0.12, 'square', 0.05, i * 0.13)); },
  saring: () => { desis(0.9, 4200, 0.16, 0, 0.6, 900); desis(0.6, 1500, 0.14, 0.35, 0.9, 5200); nada(90, 170, 1.1, 'sine', 0.12, 0.2); [659, 988].forEach((f, i) => nada(f, f, 0.35, 'sine', 0.08, 0.8 + i * 0.1)); },
  kapsul: () => { desis(2.2, 5200, 0.2, 0, 0.5, 900); desis(1.2, 400, 0.2, 0.1, 1, 160); [294, 370, 440, 587].forEach((f, i) => nada(f, f, 0.9, 'sine', 0.07, 0.5 + i * 0.28)); },
  hati: () => [784, 988, 1319].forEach((f, i) => nada(f, f, 0.35, 'sine', 0.1, i * 0.09)),
  orang: () => { const f = 210 + Math.random() * 60; nada(f, f * 1.08, 0.06, 'triangle', 0.09); },
  robot: () => { const f = 900 + Math.random() * 500; nada(f, f * (Math.random() < 0.5 ? 1.25 : 0.8), 0.05, 'square', 0.028); }, bip: () => [1047, 1397, 1760].forEach((f, i) => nada(f, f * 1.02, 0.09, 'square', 0.04, i * 0.1)), tetes: () => { for (let i = 0; i < 4; i++) nada(900 + Math.random() * 500, 1500, 0.05, 'sine', 0.035, i * 0.07); },
  lempar: () => { desis(0.3, 900, 0.14, 0, 1.2, 3200); nada(620, 260, 0.1, 'sine', 0.12, 0.34); desis(0.16, 1400, 0.1, 0.34, 1, 600); },
  sambar: () => { nada(420, 160, 0.16, 'sine', 0.2); desis(0.25, 1800, 0.16, 0.02, 0.8, 700); nada(880, 1180, 0.09, 'triangle', 0.12, 0.05); },
  ayam: () => { for (let i = 0; i < 3; i++) nada(620 + i * 60, 900 + i * 130, 0.07, 'triangle', 0.1, i * 0.11); }, kambing: () => { for (let i = 0; i < 6; i++) nada(330 - i * 8, 300 - i * 8, 0.06, 'sawtooth', 0.05, i * 0.065); },
  beli: () => { nada(988, 988, 0.08, 'square', 0.035); nada(1319, 1319, 0.2, 'square', 0.035, 0.07); }, setor: () => { desis(0.2, 300, 0.25, 0, 0.7, 900); nada(330, 495, 0.16, 'triangle', 0.13, 0.05); }, makan: () => [0, 0.11, 0.22].forEach((t) => desis(0.06, 1500, 0.2, t, 1, 700)),
  misi: () => [523, 659, 784, 1047].forEach((f, i) => nada(f, f, 0.26, 'triangle', 0.14, i * 0.09)), tidur: () => [659, 523, 440, 330].forEach((f, i) => nada(f, f, 0.6, 'sine', 0.12, i * 0.24)), pagi: () => [392, 523, 587, 784].forEach((f, i) => nada(f, f, 0.5, 'triangle', 0.11, i * 0.13)),
  // pembuka
  hujan: () => { desis(3.4, 1500, 0.12, 0, 0.9, 1300); desis(3.4, 420, 0.1, 0, 0.9, 380); }, angin: () => { desis(5.5, 260, 0.32, 0, 0.7, 520); desis(5, 900, 0.05, 0.4, 2.5, 500); }, gemuruh: () => { desis(5, 70, 1.3, 0, 0.5, 130); desis(4.2, 320, 0.3, 0.2, 0.6, 180); nada(46, 62, 4.5, 'sawtooth', 0.13); }, hantam: () => { nada(95, 28, 1.6, 'sawtooth', 0.42); desis(1.7, 200, 1.3, 0, 0.5, 60); desis(0.4, 2400, 0.35, 0.05, 0.7, 700); }, alarm: () => [0, 0.55, 1.1].forEach((t) => { nada(620, 620, 0.22, 'square', 0.045, t); nada(470, 470, 0.24, 'square', 0.045, t + 0.24); }), buang: () => desis(2.3, 3600, 0.32, 0, 0.6, 900), sadar: () => desis(0.8, 900, 0.16, 0, 0.9, 2200),
  langkah: () => desis(0.05, 500 + Math.random() * 200, 0.05, 0, 0.8), nara: () => nada(620 + Math.random() * 260, 700, 0.045, 'sine', 0.045), pintu: () => desis(0.3, 500, 0.12, 0, 1, 1800),
};
// Lagu: berkas di musik/ dibuat oleh alat/lagu.py. PINGGIR dan PANJANG (detik) harus sama dengan hasil cetakannya.
const PINGGIR = 0.25, PANJANG = { tema: 116.7568, pembuka: 50.5, kebun: 114.2857, malam: 99.3103 };
let mau = null, kini = null, urut = 0, sela = 0, memuat = null, cobaLagi = 0, isi = { id: null, b: null };
const TANGGA = [293.7, 329.6, 370, 440, 493.9, 587.3, 659.3, 740, 880]; let berikut = 0, posisi = 4; // selingan kebun: petikan acak di tangga nada yang sama
function lepas(lama) { if (!kini) return; const { s, g } = kini, t = ac.currentTime; kini = null; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, lama / 3); s.stop(t + lama * 1.5); }
async function muatLagu(id) { if (isi.id !== id) { const r = await fetch(`musik/${id}.mp3`); if (!r.ok) throw new Error(r.status); isi = { id, b: await ac.decodeAudioData(await r.arrayBuffer()) }; } return isi.b; } // hanya satu lagu yang disimpan, karena besar di memori
// dari: posisi awal (detik) atau fungsi yang memberikannya setelah lagunya siap
export async function mainkanLagu(id, dari = 0, pudar = 1.6) {
  mau = id; if (!ac || ac.state !== 'running') return; const n = ++urut; memuat = id; if (!id) return lepas(pudar);
  let b; try { b = await muatLagu(id); } catch { if (n === urut) { memuat = null; cobaLagi = ac.currentTime + 8; } return; } if (n !== urut) return; memuat = null; // tanpa lagu, game tetap jalan
  lepas(pudar); const s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime, awal = typeof dari === 'function' ? dari() : dari, utuh = id === 'pembuka' || id === 'kebun', p = id === 'pembuka' ? 0 : PINGGIR; if (awal >= PANJANG[id]) return;
  s.buffer = b; if (!utuh) { s.loop = true; s.loopStart = p; s.loopEnd = p + PANJANG[id]; } s.connect(g).connect(gLagu); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(1, t + (awal ? 0.15 : 0.05)); s.start(t, p + awal); kini = { id, s, g, mulai: t - awal }; if (utuh) s.stop(t + PANJANG[id] - awal);
}
export const ganti = (id) => { if (mau !== id) { sela = 0; mainkanLagu(id); } };
export const posisiLagu = () => (kini ? ac.currentTime - kini.mulai : null);
export const keadaanLagu = () => ({ mau, kini: kini?.id ?? null, nyala: ac?.state ?? null });
function putar() {
  if (!ac || ac.state !== 'running' || !mau) return; if (!kini && !sela && mau !== 'pembuka' && memuat !== mau && ac.currentTime > cobaLagi) return void mainkanLagu(mau);
  if (mau !== 'kebun') return; const t = ac.currentTime; if (kini && t - kini.mulai > PANJANG.kebun) { kini = null; sela = t + 32; berikut = t + 1.5; } if (!sela) return; if (t > sela) { sela = 0; return void mainkanLagu('kebun'); } // lagu kebun beristirahat setengah menit supaya tidak bosan
  if (berikut > t + 1 || berikut > sela - 2) return; if (berikut < t) berikut = t + 0.1; const t0 = berikut - t, k = 0.357;
  for (let i = 0; i < 8; i++) if (Math.random() < (i % 4 === 0 ? 0.7 : i % 2 ? 0.15 : 0.4)) { posisi = Math.max(0, Math.min(8, posisi + Math.floor(Math.random() * 5) - 2)); const f = TANGGA[posisi]; nada(f, f, 1.3, 'triangle', 0.09, t0 + i * k, gMusik); nada(f * 3, f * 3, 0.12, 'sine', 0.015, t0 + i * k, gMusik); }
  berikut += k * 8;
}
export function bangunkanSuara() {
  if (document.hidden) return;
  if (!ac) try { ac = new (window.AudioContext || window.webkitAudioContext)(); induk = ac.createGain(); gLagu = ac.createGain(); gLagu.connect(ac.destination); const p = ac.createDynamicsCompressor(); induk.connect(p).connect(ac.destination); gMusik = ac.createGain(); const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 2600; const d = ac.createDelay(1), u = ac.createGain(); d.delayTime.value = 0.36; u.gain.value = 0.28; gMusik.connect(l).connect(p); l.connect(d).connect(u).connect(d); u.connect(p); derau = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const b = derau.getChannelData(0); for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1; terapkan(); setInterval(putar, 300); } catch { ac = null; return; }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
export function terapkan() { if (!ac) return; induk.gain.value = setelan.suara ? 0.9 : 0; gMusik.gain.value = setelan.musik ? 0.55 : 0; gLagu.gain.value = setelan.musik ? 0.8 : 0; }
globalThis.document?.addEventListener('visibilitychange', () => { if (document.hidden) ac?.suspend().catch(() => {}); else if (ac) bangunkanSuara(); });
export function bunyi(n) { if (ac && ac.state === 'running' && setelan.suara) BUNYI[n]?.(); }
