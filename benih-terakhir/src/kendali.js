// Analog yang muncul di tempat jempol mendarat, tombol yang bisa ditahan, dan papan ketik.
export const arah = { x: 0, y: 0 };
const kunci = new Set(); let stik = { x: 0, y: 0 };
const GERAK = { KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0], KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1] };
function hitung() { let x = stik.x, y = stik.y; for (const q of kunci) if (GERAK[q]) { x += GERAK[q][0]; y += GERAK[q][1]; } const j = Math.hypot(x, y); if (j > 1) { x /= j; y /= j; } arah.x = x; arah.y = y; }
let lepasStik = () => {};
export function lepasSemua() { kunci.clear(); lepasStik(); hitung(); }

export function pasangStik(daerah, alas) {
  let id = null, px = 0, py = 0; const tuas = alas.firstElementChild, R = 52;
  lepasStik = () => { id = null; stik = { x: 0, y: 0 }; tuas.style.transform = ''; alas.style.transform = ''; alas.classList.remove('pakai'); hitung(); };
  daerah.addEventListener('pointerdown', (e) => {
    if (id !== null) return; id = e.pointerId; try { daerah.setPointerCapture(id); } catch { /* jari sudah lepas */ }
    alas.style.transform = ''; const k = alas.getBoundingClientRect(), d = daerah.getBoundingClientRect(), r = k.width / 2; px = Math.min(d.right - r, Math.max(d.left + r * 0.8, e.clientX)); py = Math.min(d.bottom - r * 0.8, Math.max(d.top + r * 0.5, e.clientY));
    alas.style.transform = `translate(${px - k.left - r}px,${py - k.top - r}px)`; alas.classList.add('pakai'); gerak(e);
  });
  const gerak = (e) => { if (e.pointerId !== id) return; let x = (e.clientX - px) / R, y = (e.clientY - py) / R; const j = Math.hypot(x, y); if (j > 1) { x /= j; y /= j; } tuas.style.transform = `translate(${x * 34}px,${y * 34}px)`; const mati = j < 0.18; stik = mati ? { x: 0, y: 0 } : { x, y }; hitung(); };
  daerah.addEventListener('pointermove', gerak); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) daerah.addEventListener(n, (e) => { if (e.pointerId === id) lepasStik(); });
}
export function tahan(el, on) {
  const ids = new Set(), kabar = () => { el.classList.toggle('tekan', ids.size > 0); on(ids.size > 0); };
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); ids.add(e.pointerId); try { el.setPointerCapture(e.pointerId); } catch { /* abaikan */ } kabar(); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, (e) => { if (ids.delete(e.pointerId)) kabar(); });
}
export function pasangKetik(on) {
  addEventListener('keydown', (e) => { if (e.target.matches?.('input')) { if (e.code === 'Enter') on.tekan('Enter', e); return; } if (!e.repeat && GERAK[e.code]) { kunci.add(e.code); hitung(); } if (!e.repeat) on.tekan(e.code, e); });
  addEventListener('keyup', (e) => { kunci.delete(e.code); hitung(); on.lepas(e.code); }); addEventListener('blur', () => { lepasSemua(); on.lepas('Space'); });
}
