// Halaman orang tua: pilih kelas, lihat topik yang lancar dan yang masih susah, kunci kelas, mulai catatan dari awal.
import { KELAS, hariIni, topik } from './soal.js';
import { daftarTopik, seminggu } from './kemajuan.js';

const $ = (id) => document.getElementById(id);
const el = (tag, kelas, teks) => { const e = document.createElement(tag); if (kelas) e.className = kelas; if (teks !== undefined) e.textContent = teks; return e; };
const NAMA_HARI = ['Kam', 'Jum', 'Sab', 'Min', 'Sen', 'Sel', 'Rab']; // hari nomor 0 adalah Kamis, 1 Januari 1970
const G = 'fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"';
const STATUS = {
  latihan: ['Perlu latihan', `<path ${G} d="M12 5v8M12 18.500v.010"/>`], belajar: ['Sedang belajar', `<path ${G} d="M5 17l5-5 3 3 6-7M14 8h5v5"/>`],
  lancar: ['Lancar', `<path ${G} d="m5 12.500 5 5 9-11"/>`], belum: ['Belum dicoba', `<path ${G} d="M6 12h12"/>`],
};
const kapan = (h) => { const n = hariIni() - h; return n <= 0 ? 'hari ini' : n === 1 ? 'kemarin' : n < 30 ? `${n} hari lalu` : 'lebih dari sebulan lalu'; };

export class PanelOrtu {
  // alat: { pel() Pelajaran yang sedang dipakai, simpan(), bunyi, akun() -> { bisa, masuk }, bukaAkun(), tutup() }
  constructor(alat) {
    Object.assign(this, alat); this.mapel = 'mat';
    const klik = (id, f) => $(id).addEventListener('click', () => { this.bunyi('tombol'); f(); });
    klik('bOrtu', () => this.buka()); klik('tutupOrtu', () => $('dOrtu').close()); klik('batalOrtu', () => $('dOrtu').close());
    $('fOrtu').addEventListener('submit', (e) => { e.preventDefault(); if (+$('jawabOrtu').value === this.kunci) { this.bunyi('cek'); this.masuk(); } else if ($('jawabOrtu').value) { this.tanya(); $('salahOrtu').textContent = 'Belum tepat. Coba yang ini.'; } });
    for (const b of $('mapelOrtu').children) b.addEventListener('click', () => { this.mapel = b.dataset.m; this.bunyi('tombol'); this.susun(); });
    for (const n of KELAS) { const b = el('button', '', `Kelas ${n}`); b.type = 'button'; b.addEventListener('click', () => { this.pel().aturKelas(n, this.mapel); this.simpan(); this.bunyi('cek'); this.susun(); }); $('kelasOrtu').append(b); }
    $('kunciKelas').addEventListener('change', () => { const d = this.pel().data; if ($('kunciKelas').checked) d.kunci = 1; else delete d.kunci; this.simpan(); this.bunyi('tombol'); });
    klik('akunOrtu', () => { $('dOrtu').close(); this.bukaAkun(); });
    klik('ulangOrtu', () => $('dUlangOrtu').showModal()); klik('tidakUlangOrtu', () => $('dUlangOrtu').close());
    klik('yaUlangOrtu', () => { $('dUlangOrtu').close(); this.pel().mulaiLagi(); this.simpan(); this.susun(); });
    $('dOrtu').addEventListener('close', () => this.tutup());
  }
  // Pagar supaya anak kecil tidak masuk tanpa sengaja, bukan pengaman: isinya tidak ada yang berbahaya.
  tanya() { const a = 13 + Math.floor(Math.random() * 7), b = 6 + Math.floor(Math.random() * 4); this.kunci = a * b; $('tanyaOrtu').textContent = `${a} × ${b} = ?`; $('jawabOrtu').value = ''; $('salahOrtu').textContent = ''; }
  buka() { this.tanya(); $('fOrtu').hidden = false; $('isiOrtu').hidden = true; $('dOrtu').showModal(); $('jawabOrtu').focus(); }
  masuk() { $('fOrtu').hidden = true; $('isiOrtu').hidden = false; document.activeElement?.blur(); this.susun(); $('dOrtu').scrollTop = 0; }
  susun() {
    const p = this.pel(), d = p.data, kelas = p.kelas(this.mapel), a = this.akun(), adaCatatan = Object.keys(d.t).length > 0;
    this.minggu(d);
    for (const b of $('mapelOrtu').children) b.setAttribute('aria-selected', b.dataset.m === this.mapel);
    [...$('kelasOrtu').children].forEach((b, i) => b.setAttribute('aria-pressed', KELAS[i] === kelas));
    $('kunciKelas').checked = !!d.kunci; $('kunciKelas').disabled = !d.kelas;
    const kini = kelas ? daftarTopik(d, this.mapel, (t) => t.kelas === kelas) : [], lain = daftarTopik(d, this.mapel, (t) => t.kelas !== kelas && d.t[t.id]?.[3] > 0);
    $('topikOrtu').replaceChildren(...kini.map((t) => this.baris(t))); $('tanpaKelas').hidden = !!kelas;
    $('ulangiOrtu').hidden = !kini.some((t) => t.status === 'latihan');
    $('lainOrtu').hidden = !lain.length; $('isiLain').replaceChildren(...lain.map((t) => this.baris(t, true)));
    $('simpanOrtu').textContent = a.masuk ? 'Catatan ini ikut tersimpan di akun Google, jadi sama di semua HP yang masuk akun itu.' : 'Catatan ini hanya ada di HP ini.'; $('akunOrtu').hidden = a.masuk || !a.bisa; $('ulangOrtu').hidden = !adaCatatan;
  }
  minggu(d) {
    const l = seminggu(d), n = l.reduce((s, q) => s + q.total, 0), benar = l.reduce((s, q) => s + q.benar, 0), maks = Math.max(...l.map((q) => q.total), 1);
    $('ringkasOrtu').replaceChildren(...(n ? [el('b', '', String(n)), ` soal dikerjakan, ${benar} langsung benar`] : [Object.keys(d.t).length ? 'Belum ada soal yang dikerjakan minggu ini. Hasil sebelumnya ada di bawah.' : 'Belum ada soal yang dikerjakan. Soal ada di gerbang dan peti, misalnya di map Petualangan Angka dan English Island.']));
    $('grafikOrtu').hidden = !n;
    $('grafikOrtu').replaceChildren(...l.map((q, i) => { const k = el('li', i === l.length - 1 ? 'kini' : ''), b = el('i'), nama = i === l.length - 1 ? 'Hari ini' : NAMA_HARI[q.hari % 7]; b.style.height = `${(q.total / maks) * 72}px`; k.setAttribute('aria-label', `${nama}: ${q.total} soal, ${q.benar} langsung benar`); k.append(el('b', '', q.total || ''), b, el('span', '', nama)); return k; }));
  }
  baris(t, denganKelas) {
    const k = el('li', t.status), kiri = el('div'), [nama, ik] = STATUS[t.status], cap = el('span', 'cap');
    kiri.append(el('b', '', topik(t.id).nama), el('small', '', `${denganKelas ? `Kelas ${t.kelas}. ` : ''}${t.total ? `${t.benar} dari ${t.n} soal terakhir langsung benar${t.hari ? `, ${kapan(t.hari)}` : ''}` : 'Belum pernah keluar'}`));
    cap.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ik}</svg>`; cap.append(nama); k.append(kiri, cap); return k;
  }
}
