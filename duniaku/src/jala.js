// Jala = sambungan antar HP. Di APK lewat kode Android (Nearby Connections dan WiFi),
// di browser lewat BroadcastChannel antar tab (hanya untuk penguji, alamat ...#uji-bareng).
//
// on: { ketemu(id, {ruang, nama, map}), hilang(id), sambung(id), gagal(id, alasan), putus(id), pesan(id, teks), kabar(kode) }
const asli = window.DuniaKuAndroid;
export const diAplikasi = !!asli;
export const bisaBareng = diAplikasi || location.hash === '#uji-bareng';

class JalaAndroid {
  constructor(on) {
    window.__jala = (antrean) => { for (const [j, a, b] of antrean) { if (j === 'ketemu') { try { on.ketemu(a, JSON.parse(b)); } catch { /* bukan ruang kita */ } } else on[j]?.(a, b); } };
  }
  buat(info) { asli.buatRuang(JSON.stringify(info)); }
  ubah(info) { asli.ubahRuang(JSON.stringify(info)); }
  cari() { asli.cariRuang(); }
  berhentiCari() { asli.berhentiCari(); }
  sambung(id, nama) { asli.sambung(id, nama); }
  kirim(id, teks) { asli.kirim(id, teks); }
  putus(id) { asli.putus(id); }
  tutup() { asli.tutup(); }
}

class JalaTab {
  constructor(on) {
    this.on = on; this.aku = Math.random().toString(36).slice(2, 8); this.k = new BroadcastChannel('duniaku-jala'); this.teman = new Set(); this.info = null;
    this.k.onmessage = ({ data: [dari, ke, j, isi] }) => {
      if (ke && ke !== this.aku) return;
      if (j === 'cari' && this.info) this.pos(dari, 'ada', this.info);
      else if (j === 'ada' && this.mencari) on.ketemu(dari, isi);
      else if (j === 'tutup' && !this.teman.has(dari)) on.hilang(dari);
      else if (j === 'sambung' && this.info) { this.teman.add(dari); this.pos(dari, 'oke'); on.sambung(dari); }
      else if (j === 'oke') { this.teman.add(dari); on.sambung(dari); }
      else if ((j === 'putus' || j === 'tutup') && this.teman.delete(dari)) on.putus(dari);
      else if (j === 'pesan' && this.teman.has(dari)) on.pesan(dari, isi);
    };
    addEventListener('pagehide', () => this.tutup());
  }
  pos(ke, j, isi) { this.k.postMessage([this.aku, ke, j, isi]); }
  buat(info) { this.info = info; } ubah(info) { this.info = info; }
  cari() { this.mencari = true; const f = () => this.pos(null, 'cari'); f(); clearInterval(this.jam); this.jam = setInterval(f, 500); }
  berhentiCari() { this.mencari = false; clearInterval(this.jam); }
  sambung(id) { this.pos(id, 'sambung'); }
  kirim(id, teks) { this.pos(id, 'pesan', teks); }
  putus(id) { if (this.teman.delete(id)) { this.pos(id, 'putus'); } }
  tutup() { this.berhentiCari(); this.pos(null, 'tutup'); this.info = null; this.teman.clear(); }
}
export const buatJala = (on) => (diAplikasi ? new JalaAndroid(on) : new JalaTab(on));
