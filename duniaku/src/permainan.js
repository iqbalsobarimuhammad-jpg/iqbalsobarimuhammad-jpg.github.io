// Aturan main: gerak pemain, koin, checkpoint, musuh, menang. Tanpa gambar dan suara,
// supaya bisa dites otomatis dan nanti dijalankan oleh HP tuan rumah saat main bareng.
import { tabrak, posisi, rotSel, tipeSel } from './dunia.js';

export const LANGKAH = 1 / 60;
const GRAVITASI = 28, LARI = 6, LOMPAT = 9.8, PANTUL = 17, NAIK = 0.56;
const DEPAN = [[0, 1], [1, 0], [0, -1], [-1, 0]];

export class Permainan {
  constructor(dunia, kabar = () => {}) {
    this.d = dunia;
    this.kabar = kabar;
    this.koin = []; this.musuh = []; this.pintu = []; this.cek = [];
    dunia.sel.forEach((v, i) => {
      const t = tipeSel(v);
      if (t < 40) return;
      const [x, y, z] = posisi(i), r = rotSel(v);
      if (t === 43) this.koin.push({ i, x: x + 0.5, y: y + 0.5, z: z + 0.5, ada: true });
      if (t === 47) this.musuh.push({ i, v, x: x + 0.5, y, z: z + 0.5, r, vy: 0, hidup: true, awal: [x + 0.5, y, z + 0.5, r] });
      if (t === 46) this.pintu.push({ i, v, x: x + 0.5, y, z: z + 0.5, r, buka: false, a: 0 });
      if (t === 42) this.cek.push({ i, v, x: x + 0.5, y, z: z + 0.5, r, aktif: false });
    });
    this.koinIdx = new Map(this.koin.map((k) => [k.i, k]));
    this.cekIdx = new Map(this.cek.map((k) => [k.i, k]));
    this.adaFinish = dunia.cari(41) >= 0;
    this.terbuka = new Set();
    this.waktu = 0; this.dapat = 0; this.jatuh = 0; this.selesai = false;
    const m = dunia.mulai();
    this.muncul = { x: m.x, y: m.y, z: m.z };
    this.p = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, hw: 0.3, t: 1.5, arah: m.rot * Math.PI / 2, diTanah: false, diAir: false, lantai: 0, mati: 0, kojot: 0, antre: 0, tekan: false };
    this.hidupkan();
  }
  hidupkan() {
    const p = this.p;
    Object.assign(p, this.muncul, { vx: 0, vy: 0, vz: 0, mati: 0, diTanah: false });
    for (let n = 0; n < 40 && tabrak(this.d, p.x, p.y, p.z, p.hw, p.t, { lewati: this.terbuka }).length; n++) p.y += 1;
  }
  tabrakan(x, y, z) { return tabrak(this.d, x, y, z, this.p.hw, this.p.t, { lewati: this.terbuka }); }

  geserDatar(s, jarak) {
    const p = this.p, awal = p[s];
    p[s] += jarak;
    const kena = this.tabrakan(p.x, p.y, p.z);
    if (!kena.length) return;
    if (p.diTanah || p.diAir) { // naik sendiri kalau cuma setinggi anak tangga
      const atas = Math.max(...kena.map((k) => k.y1)) + 0.001;
      if (atas - p.y <= NAIK && !this.tabrakan(p.x, atas, p.z).length) { p.y = atas; return; }
    }
    // Yang sudah menempel sebelum bergerak tidak boleh melempar pemain jauh-jauh.
    p[s] = jarak > 0
      ? Math.max(awal, Math.min(...kena.map((k) => k[s + '0'])) - p.hw - 0.001)
      : Math.min(awal, Math.max(...kena.map((k) => k[s + '1'])) + p.hw + 0.001);
    p['v' + s] = 0;
  }
  geserTegak(jarak, bolehTempel) {
    const p = this.p, tadi = p.diTanah;
    p.y += jarak; p.diTanah = false;
    let kena = this.tabrakan(p.x, p.y, p.z);
    if (!kena.length) {
      if (!(tadi && bolehTempel)) return;
      kena = this.tabrakan(p.x, p.y - 0.3, p.z); // menempel saat menuruni bidang miring
      if (!kena.length) return;
    }
    if (jarak > 0) { p.y = Math.min(...kena.map((k) => k.y0)) - p.t - 0.001; p.vy = 0; return; }
    const top = kena.reduce((a, b) => (b.y1 > a.y1 ? b : a));
    p.y = top.y1 + 0.001; p.diTanah = true; p.lantai = top.tipe;
  }

  // inp: { x, z } arah lari di dunia (panjang 0..1), lompat: tombol sedang ditekan
  langkah(inp) {
    const dt = LANGKAH, p = this.p;
    this.gerakPintu(dt);
    this.gerakMusuh(dt);
    if (p.mati > 0) { p.mati -= dt; if (p.mati <= 0) { this.hidupkan(); this.kabar('muncul'); } return; }
    if (!this.selesai) this.waktu += dt;

    const air = tipeSel(this.d.get(Math.floor(p.x), Math.floor(p.y + 0.6), Math.floor(p.z))) === 9;
    if (air && !p.diAir) this.kabar('cebur');
    p.diAir = air;
    const laju = air ? 3.6 : LARI, tarik = Math.min(1, (p.diTanah ? 14 : 8) * dt);
    p.vx += (inp.x * laju - p.vx) * tarik;
    p.vz += (inp.z * laju - p.vz) * tarik;
    if (Math.hypot(inp.x, inp.z) > 0.1) {
      const mau = Math.atan2(inp.x, inp.z);
      let b = mau - p.arah; b = Math.atan2(Math.sin(b), Math.cos(b));
      p.arah += b * Math.min(1, 14 * dt);
    }
    // lompat: ada toleransi sedikit telat dan sedikit terlalu cepat
    p.kojot = p.diTanah ? 0.1 : p.kojot - dt;
    p.antre = inp.lompat ? 0.12 : p.antre - dt;
    let melompat = false;
    if (air) {
      p.vy += ((inp.lompat ? 4.2 : -1.6) - p.vy) * Math.min(1, 6 * dt);
      const kepala = tipeSel(this.d.get(Math.floor(p.x), Math.floor(p.y + 1.1), Math.floor(p.z)));
      if (inp.lompat && kepala !== 9) { p.vy = 8; melompat = true; }
    } else {
      p.vy = Math.max(-30, p.vy - GRAVITASI * dt);
      if (p.antre > 0 && p.kojot > 0) { p.vy = LOMPAT; p.antre = p.kojot = 0; melompat = true; this.kabar('lompat'); }
    }
    this.geserDatar('x', p.vx * dt);
    this.geserDatar('z', p.vz * dt);
    const jatuhVy = p.vy;
    this.geserTegak(p.vy * dt, p.vy <= 0 && !melompat && !air);
    if (p.diTanah) {
      if (p.lantai === 45 && jatuhVy <= 0) { p.vy = PANTUL; p.diTanah = false; p.kojot = 0; this.kabar('pantul'); }
      else { if (jatuhVy < -8) this.kabar('mendarat'); p.vy = 0; }
    }
    this.sentuhan();
    if (p.y < -2) this.kalah('jatuh');
  }

  sentuhan() {
    const p = this.p;
    for (const k of tabrak(this.d, p.x, p.y - 0.06, p.z, p.hw + 0.05, p.t + 0.06, { semua: true })) {
      if (k.tipe === 43) {
        const c = this.koinIdx.get(k.i);
        if (c.ada) { c.ada = false; this.dapat++; this.kabar('koin', c); }
      } else if (k.tipe === 44) {
        // Dari samping: langsung kena. Dari atas: aman selama masih ada pijakan lain di bawah badan.
        if (k.y1 > p.y + 0.2 || !tabrak(this.d, p.x, p.y - 0.06, p.z, 0.2, 0.1).some((q) => q.tipe !== 44)) return this.kalah('lava');
      } else if (k.tipe === 42) {
        const c = this.cekIdx.get(k.i);
        if (!c.aktif) {
          for (const o of this.cek) o.aktif = false;
          c.aktif = true; this.muncul = { x: c.x, y: c.y + 0.12, z: c.z }; this.kabar('cek', c);
        }
      } else if (k.tipe === 41 && !this.selesai) { this.selesai = true; this.kabar('menang'); }
    }
  }
  kalah(sebab) {
    if (this.p.mati > 0 || this.selesai) { if (this.selesai && sebab === 'jatuh') this.hidupkan(); return; }
    this.p.mati = 0.8; this.jatuh++;
    this.kabar('kalah', sebab);
  }
  gerakPintu(dt) {
    const p = this.p;
    for (const k of this.pintu) {
      const j = Math.hypot(k.x - p.x, k.z - p.z), dekat = Math.abs(k.y - p.y) < 2.2 && j < (k.buka ? 2.1 : 1.6);
      if (dekat !== k.buka) {
        k.buka = dekat;
        if (dekat) this.terbuka.add(k.i); else this.terbuka.delete(k.i);
        this.kabar('pintu', k);
      }
      k.a += ((k.buka ? 1 : 0) - k.a) * Math.min(1, 10 * dt);
    }
  }
  gerakMusuh(dt) {
    const p = this.p, HW = 0.36, T = 0.8;
    for (const m of this.musuh) {
      if (!m.hidup) continue;
      m.vy = Math.max(-20, m.vy - GRAVITASI * dt);
      let y = m.y + m.vy * dt;
      const bawah = tabrak(this.d, m.x, y, m.z, HW, T);
      if (bawah.length) { y = m.vy <= 0 ? Math.max(...bawah.map((k) => k.y1)) + 0.001 : m.y; m.vy = 0; }
      m.y = y;
      if (y < -3) { m.hidup = false; continue; }
      if (m.vy === 0) {
        const [ax, az] = DEPAN[m.r], nx = m.x + ax * 1.7 * dt, nz = m.z + az * 1.7 * dt;
        const mentok = tabrak(this.d, nx, m.y + 0.15, nz, HW, T - 0.2).length;
        const lantai = tabrak(this.d, nx + ax * HW, m.y - 0.3, nz + az * HW, 0.05, 0.3);
        const boleh = lantai.length && !lantai.some((k) => k.tipe === 44);
        if (mentok || !boleh || nx < 0.4 || nz < 0.4 || nx > 63.6 || nz > 63.6) m.r = (m.r + 2) & 3;
        else { m.x = nx; m.z = nz; }
      }
      if (p.mati > 0 || this.selesai) continue;
      if (Math.abs(m.x - p.x) < HW + p.hw && Math.abs(m.z - p.z) < HW + p.hw && p.y < m.y + T && p.y + p.t > m.y) {
        if (p.vy < 0 && p.y > m.y + 0.35) { m.hidup = false; p.vy = 9; p.diTanah = false; this.kabar('injak', m); }
        else this.kalah('musuh');
      }
    }
  }
  // Tinggi permukaan di bawah pemain, untuk bayangan.
  dasar() {
    const p = this.p, k = tabrak(this.d, p.x, p.y - 12, p.z, 0.05, 12.3, { lewati: this.terbuka });
    return k.length ? Math.max(...k.map((q) => q.y1)) : null;
  }
}
