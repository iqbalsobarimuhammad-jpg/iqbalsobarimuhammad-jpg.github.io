// Kait untuk aplikasi Android (android/) dan tab browser yang ditinggal.
const JELAJAH = ['Field', 'World'];

function sceneJelajah() {
  const g = window.game;
  if (!g) return null;
  for (const k of JELAJAH) {
    const s = g.scene.getScene(k);
    if (s && s.sys.isActive()) return s;
  }
  return null;
}

// Simpan posisi saat game ditinggal, hanya kalau sedang bebas berjalan (tanpa adegan, menu, atau pertarungan).
window.__simpan = () => {
  const s = sceneJelajah();
  if (!s || s.busy || s.leaving || s.panel) return false;
  return s.autosave();
};

// Tombol kembali Android: tutup menu yang terbuka. false = biarkan aplikasi pindah ke latar belakang.
window.__kembali = () => {
  const p = sceneJelajah()?.panel;
  if (!p || p.closable === false) return false;
  p.close();
  return true;
};

document.addEventListener('visibilitychange', () => {
  if (document.hidden) window.__simpan();
});
