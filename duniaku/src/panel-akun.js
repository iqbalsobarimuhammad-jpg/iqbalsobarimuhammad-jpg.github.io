// Tombol Akun di halaman depan dan jendelanya. Tombolnya hanya muncul kalau login Google bisa dipakai.
import { Akun, bisaAkun, tokenGoogle } from './akun.js';
import { Dunia } from './dunia.js';
import { ringkas } from './kemajuan.js';
import { rapikanDompet, kosong } from './dompet.js';

const $ = (id) => document.getElementById(id);
const KABAR = {
  jalan: 'Sedang menyamakan map...', sama: 'Semua sudah tersimpan di akun.', belum: 'Map aman di HP ini. Disimpan ke akun begitu tersambung internet.',
  penuh: 'Akun penuh (paling banyak 100 map). Hapus map yang tidak dipakai.', memori: 'Memori HP penuh, jadi sebagian map belum diunduh.',
};
const GAGAL = {
  server: 'Server DuniaKu belum bisa dihubungi. Coba lagi sebentar.', internet: 'Belum tersambung ke internet. Periksa WiFi atau kuota, lalu coba lagi.', takada: 'Belum ada akun Google di HP ini. Tambahkan dulu lewat Setelan HP.',
  layanan: 'Google Play Services di HP ini tidak ada atau perlu diperbarui.', google: 'Google belum bisa memastikan akun ini. Coba lagi sebentar.',
};
export class PanelAkun {
  // alat: { simpan, pesan, bunyi, diRumah(), segarkan(), pakaiProfil(isi), pakaiBelajar(data), pakaiDompet(data) }
  constructor(alat) {
    Object.assign(this, alat); this.jam = 0; this.jeda = this.jedaAwal = 20_000; this.sibuk = false; const { simpan } = alat;
    this.akun = new Akun({
      simpan, pesan: (t) => alat.pesan(t, 5000), periksa: (d) => Dunia.dariData(d), berubah: (k) => { this.susun(); if (k !== 'jalan') this.segarkan(); this.cobaLagi(k); },
      boleh: () => alat.diRumah() && !document.querySelector('dialog[open]:not(#dAkun)'),
      profil: () => ({ tokoh: simpan.setelan.tokoh ?? null, panggilan: simpan.setelan.panggilan ?? '', belajar: ringkas(simpan.setelan.belajar), dompet: ((d) => (kosong(d) ? null : d))(rapikanDompet(simpan.setelan.dompet)) }), pasangProfil: alat.pakaiProfil, ganti: (a) => this.gantiAnak(a),
    });
    if (this.akun.masukkah) simpan.setelan.belajarAkun ||= this.akun.data.akun;
    $('bAkun').hidden = !bisaAkun; this.susun(); if (!bisaAkun) return;
    const klik = (id, f) => $(id).addEventListener('click', () => { alat.bunyi('tombol'); f(); });
    klik('bAkun', () => { $('gagalAkun').textContent = ''; $('dAkun').showModal(); this.jadwal(0); });
    klik('tutupAkun', () => $('dAkun').close()); klik('masukAkun', () => this.masuk()); klik('samakanAkun', () => this.jadwal(0));
    klik('keluarAkun', () => { this.akun.keluar(); $('dAkun').close(); alat.pesan('Sudah keluar. Map tetap ada di HP ini.', 4000); });
    klik('musnahAkun', () => $('dMusnah').showModal()); klik('tidakMusnah', () => $('dMusnah').close());
    klik('yaMusnah', async () => { $('dMusnah').close(); try { await this.akun.musnah(); $('dAkun').close(); alat.pesan('Data di akun sudah dihapus. Map tetap ada di HP ini.', 4000); } catch (e) { $('gagalAkun').textContent = GAGAL[e.kode] || 'Belum berhasil dihapus. Coba lagi.'; } });
    addEventListener('online', () => this.jadwal(500)); document.addEventListener('visibilitychange', () => { if (!document.hidden) this.jadwal(1500); });
  }
  // Satu HP dipakai bergantian (kakak lalu adik): catatan belajar dan dompet milik akun lama disisihkan, tidak tercampur ke akun baru.
  gantiAnak(a) {
    const s = this.simpan.setelan, lama = s.belajarAkun; if (lama === a) return;
    if (lama) { const { [a]: punya, ...sisa } = s.belajarLain || {}; s.belajarLain = Object.fromEntries([...Object.entries(sisa), [lama, s.belajar]].slice(-5)); this.pakaiBelajar(punya ?? null);
      const { [a]: isi, ...lain } = s.dompetLain || {}; s.dompetLain = Object.fromEntries([...Object.entries(lain), [lama, s.dompet]].slice(-5)); this.pakaiDompet(isi ?? null); }
    s.belajarAkun = a; this.simpan.simpanSetelan();
  }
  // Dipanggil tiap ada kemungkinan berubah; beberapa panggilan berdekatan jadi satu.
  jadwal(ms = 1500) { if (!bisaAkun || !this.akun.masukkah) return; clearTimeout(this.jam); this.jam = setTimeout(() => this.akun.selaras(), ms); }
  // Gagal sekali (sinyal jelek, atau sedang tidak di halaman depan): coba lagi sendiri, makin lama makin jarang.
  cobaLagi(k) { if (k === 'sama') this.jeda = this.jedaAwal; else if (k === 'belum' && this.akun?.masukkah) { this.jadwal(this.jeda); this.jeda = Math.min(this.jeda * 2, 600_000); } }
  async masuk() {
    if (this.sibuk) return; this.sibuk = true; $('gagalAkun').textContent = ''; this.susun();
    try { await this.akun.masuk(tokenGoogle); this.bunyi('cek'); }
    catch (e) { console.warn('akun', e.kode || e.message, e.rinci || ''); if (e.kode !== 'batal') $('gagalAkun').textContent = GAGAL[e.kode] || `Belum berhasil masuk. Coba lagi. ${e.rinci ? `(${e.rinci})` : ''}`; }
    this.sibuk = false; this.susun();
  }
  susun() {
    const a = this.akun, ya = !!a?.masukkah, k = a?.keadaan; $('akunKeluar').hidden = ya; $('akunMasuk').hidden = !ya; $('masukAkun').disabled = this.sibuk;
    $('bAkun').dataset.keadaan = k || ''; $('namaAkun').textContent = ya ? a.data.email : ''; $('kabarAkun').textContent = KABAR[k] || ''; $('samakanAkun').disabled = k === 'jalan';
    $('bAkun').setAttribute('aria-label', ya ? `Akun. ${KABAR[k] || ''}` : 'Akun: masuk pakai Google');
  }
}
