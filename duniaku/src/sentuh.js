// Sentuhan di layar 3D: ketuk, geser satu jari, cubit dan geser dua jari. Mouse dan roda juga jalan.
export function pasangSentuh(el, on) {
  const jari = new Map(); let mulai = null, pusat = null, jarak = 0;
  const dua = () => { const [a, b] = [...jari.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, j: Math.hypot(a.x - b.x, a.y - b.y) }; };
  el.addEventListener('pointerdown', (e) => {
    try { el.setPointerCapture(e.pointerId); } catch { /* jari sudah terangkat */ }
    jari.set(e.pointerId, { x: e.clientX, y: e.clientY });
    mulai = jari.size === 1 ? { x: e.clientX, y: e.clientY, t: performance.now(), geser: e.button === 2 } : null;
    if (jari.size === 2) { const d = dua(); pusat = d; jarak = d.j; }
  });
  el.addEventListener('pointermove', (e) => {
    const p = jari.get(e.pointerId);
    if (!p) { if (e.pointerType === 'mouse') on.arah?.(e.clientX, e.clientY); return; }
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (jari.size === 2) { const d = dua(); if (jarak > 0 && d.j > 0) on.cubit?.(jarak / d.j); on.geser2?.(d.x - pusat.x, d.y - pusat.y); pusat = d; jarak = d.j; return; }
    if (jari.size > 2) return;
    if (mulai && !mulai.geser && Math.hypot(e.clientX - mulai.x, e.clientY - mulai.y) > 10) mulai.geser = true;
    if (!mulai || mulai.geser) on.geser?.(dx, dy);
  });
  const lepas = (e) => {
    if (!jari.delete(e.pointerId)) return;
    if (e.type === 'pointerup' && mulai && !mulai.geser && performance.now() - mulai.t < 700) on.ketuk?.(e.clientX, e.clientY, e.pointerType);
    mulai = null;
  };
  el.addEventListener('pointerup', lepas); el.addEventListener('pointercancel', lepas); el.addEventListener('lostpointercapture', lepas);
  el.addEventListener('wheel', (e) => { e.preventDefault(); on.cubit?.(Math.exp(Math.sign(e.deltaY) * 0.12)); }, { passive: false });
  el.addEventListener('contextmenu', (e) => e.preventDefault());
}

// Joystick: hasilnya di .x dan .y (-1..1, y positif = maju)
export class Stik {
  constructor(el) {
    this.x = this.y = 0; this.id = null; const tuas = el.firstElementChild;
    const atur = (e) => {
      const k = el.getBoundingClientRect(), R = k.width / 2; let x = (e.clientX - k.left - R) / (R * 0.7), y = (e.clientY - k.top - R) / (R * 0.7);
      const j = Math.hypot(x, y); if (j > 1) { x /= j; y /= j; }
      tuas.style.transform = `translate(${x * R * 0.5}px,${y * R * 0.5}px)`;
      const mati = j < 0.15; this.x = mati ? 0 : x; this.y = mati ? 0 : -y;
    };
    this.lepas = () => { this.id = null; this.x = this.y = 0; tuas.style.transform = ''; };
    el.addEventListener('pointerdown', (e) => { if (this.id !== null) return; this.id = e.pointerId; try { el.setPointerCapture(e.pointerId); } catch { /* abaikan */ } atur(e); });
    el.addEventListener('pointermove', (e) => { if (e.pointerId === this.id) atur(e); });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, (e) => { if (e.pointerId === this.id) this.lepas(); });
  }
}
// Tombol yang bisa ditahan
export function tahan(el, on) {
  const ids = new Set(), kabar = () => { el.classList.toggle('tekan', ids.size > 0); on(ids.size > 0); };
  el.addEventListener('pointerdown', (e) => { ids.add(e.pointerId); try { el.setPointerCapture(e.pointerId); } catch { /* abaikan */ } kabar(); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, (e) => { if (ids.delete(e.pointerId)) kabar(); });
  el.addEventListener('contextmenu', (e) => e.preventDefault());
}
