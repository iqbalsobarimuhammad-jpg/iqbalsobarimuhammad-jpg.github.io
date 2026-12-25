// Suara bahasa Inggris. Di aplikasi memakai mesin suara Android (jalan tanpa internet), di browser memakai suara browser.
import { setelan } from './simpan.js';
import { musik } from './musik.js';
const A = window.DuniaKuAndroid?.bicara ? window.DuniaKuAndroid : null, S = A ? null : window.speechSynthesis;
let status = 'belum', tunggu = 0, dengar = () => {}; // belum | siap | kurang (suara Inggris belum terpasang) | tidak (tidak ada mesin suara)
const jadi = (s) => { clearTimeout(tunggu); if (s === status) return; status = s; dengar(s); };
window.__bicara = (s) => jadi(s === 'gagal' ? 'kurang' : s);

const suaraInggris = () => { const l = S.getVoices().filter((v) => /^en/i.test(v.lang)); return l.find((v) => v.localService && /US/i.test(v.lang)) || l.find((v) => /US/i.test(v.lang)) || l[0]; };
export const suara = {
  get status() { return status; },
  get bisa() { return status === 'siap' || status === 'belum'; },
  saatBerubah(f) { dengar = f; },
  siapkan() {
    if (status !== 'belum' || tunggu) return;
    if (!A && !S) return jadi('tidak');
    tunggu = setTimeout(() => jadi('tidak'), 5000);
    if (A) return A.siapkanSuara(); const cek = () => { if (suaraInggris()) jadi('siap'); }; cek(); S.addEventListener?.('voiceschanged', cek);
  },
  // paksa: anak menekan tombol dengar, jadi tetap berbunyi walau suara game dimatikan
  ucap(teks, paksa) {
    if (!teks || (setelan.bisu && !paksa)) return; this.siapkan(); if (status === 'tidak') return; musik.selaBicara();
    if (A) return A.bicara(teks); S.cancel(); const u = new SpeechSynthesisUtterance(teks); u.lang = 'en-US'; u.rate = 0.8; const v = suaraInggris(); if (v) u.voice = v; S.speak(u);
  },
  diam() { if (A) A.diamSuara(); else S?.cancel(); },
  bisaPasang: !!A,
  pasang() { A?.pasangSuara(); },
};
