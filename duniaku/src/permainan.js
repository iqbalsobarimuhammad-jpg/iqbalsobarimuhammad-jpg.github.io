// Aturan main: gerak pemain, koin, checkpoint, musuh, menang. Tanpa gambar dan suara,
// supaya bisa dites otomatis dan nanti dijalankan oleh HP tuan rumah saat main bareng.
import { tabrak, posisi, rotSel, tipeSel, warnaSel } from './dunia.js';

export const LANGKAH = 1 / 60;
const GRAVITASI = 28, LARI = 6, LOMPAT = 9.8, LOMPAT_TINGGI = 14, PANTUL = 17, NAIK = 0.56;
const DEPAN = [[0, 1], [1, 0], [0, -1], [-1, 0]];

export class Permainan {
  constructor(dunia, kabar = () => {}) {
    this.d = dunia;
    this.kabar = kabar;
    this.koin = []; this.musuh = []; this.pintu = []; this.cek = []; this.tombol = []; this.ajaib = []; this.rapuh = []; this.teman = [];
    dunia.sel.forEach((v, i) => {
      const t = tipeSel(v);
      if (t < 40) return;
      const [x, y, z] = posisi(i), r = rotSel(v), w = warnaSel(v);
      const dasar = { i, v, w, r, x: x + 0.5, y, z: z + 0.5 };
      if (t === 43) this.koin.push({ i, w, x: x + 0.5, y: y + 0.5, z: z + 0.5, ada: true });
      if (t === 47) this.musuh.push({ ...dasar, vy: 0, arah: r * Math.PI / 2, hidup: true, lahir: 0, awal: { x: x + 0.5, y, z: z + 0.5 } });
      if (t === 46) this.pintu.push({ ...dasar, buka: false, dekat: false, a: 0 });
      if (t === 42) this.cek.push({ ...dasar, aktif: false });
      if (t === 48) this.tombol.push({ ...dasar, tekan: 0 });
      if (t === 49) this.ajaib.push({ ...dasar, ada: true });
      if (t === 50) this.rapuh.push({ ...dasar, ada: true, jam: 0 });
      if (t === 52) this.teman.push({ ...dasar, dekat: false });
    });
    this.koinIdx = new Map(this.koin.map((k) => [k.i, k]));
    this.cekIdx = new Map(this.cek.map((k) => [k.i, k]));
    this.tombolIdx = new Map(this.tombol.map((k) => [k.i, k]));
    this.rapuhIdx = new Map(this.rapuh.map((k) => [k.i, k]));
    this.temanIdx = new Map(this.teman.map((k) => [k.i, k]));
    this.terbuka = new Set(); // sel yang sedang tidak menghalangi (pintu terbuka, balok hilang)
    // Aturan pemain. Pintu yang disebut di "Pintu terbuka" mulai dalam keadaan terkunci,
    // balok ajaib yang disebut di "muncul" mulai dalam keadaan hilang.
    this.aturan = dunia.aturan.map((a) => ({ ...a, sudah: false }));
    const warnaAksi = (t) => new Set(this.aturan.filter((a) => a.maka.t === t).map((a) => a.maka.w));
    this.kunci = warnaAksi('buka');
    const sembunyi = warnaAksi('muncul');
    for (const b of this.ajaib) if (sembunyi.has(b.w)) { b.ada = false; this.terbuka.add(b.i); }
    this.adaTujuan = dunia.cari(41) >= 0 || this.aturan.some((a) => a.maka.t === 'menang');
    // Batas waktu yang ditampilkan mundur di layar
    this.batas = Math.min(...this.aturan.filter((a) => a.jika.t === 'waktu' && (a.maka.t === 'menang' || a.maka.t === 'kalah')).map((a) => a.jika.n), Infinity);
    this.kejar = false; this.injak = 0; this.menang = false;
    this.waktu = 0; this.dapat = 0; this.jatuh = 0; this.selesai = false;
    const m = dunia.mulai();
    this.muncul = { x: m.x, y: m.y, z: m.z };
    this.p = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, hw: 0.3, t: 1.5, arah: m.rot * Math.PI / 2, diTanah: false, diAir: false, lantai: 0, mati: 0, kojot: 0, antre: 0, lantaiI: -1, kebal: 0, cepat: 0, tinggi: 0, dorong: 0, dx: 0, dz: 0 };
    this.hidupkan();
  }
  hidupkan() {
    const p = this.p;
    Object.assign(p, this.muncul, { vx: 0, vy: 0, vz: 0, mati: 0, dorong: 0, diTanah: false });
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
    p.y = top.y1 + 0.001; p.diTanah = true; p.lantai = top.tipe; p.lantaiI = top.i;
  }

  // inp: { x, z } arah lari di dunia (panjang 0..1), lompat: tombol sedang ditekan
  langkah(inp) {
    const dt = LANGKAH, p = this.p;
    this.gerakPintu(dt);
    this.gerakMusuh(dt);
    if (!this.selesai) this.waktu += dt;
    this.periksaAturan();
    if (p.mati > 0) {
      p.mati -= dt;
      if (p.mati <= 0) {
        this.hidupkan(); p.kebal = 2; // sebentar tidak bisa kena musuh
        if (this.kejar) for (const m of this.musuh) Object.assign(m, m.awal, { vy: 0 }); // musuh mulai lagi dari tempatnya
        this.kabar('muncul');
      }
      return;
    }
    p.kebal = Math.max(0, p.kebal - dt);
    this.gerakRapuh(dt);
    p.cepat = Math.max(0, p.cepat - dt); p.tinggi = Math.max(0, p.tinggi - dt); p.dorong = Math.max(0, p.dorong - dt);

    const air = tipeSel(this.d.get(Math.floor(p.x), Math.floor(p.y + 0.6), Math.floor(p.z))) === 9;
    if (air && !p.diAir) this.kabar('cebur');
    p.diAir = air;
    const laju = (air ? 3.6 : LARI) * (p.cepat > 0 ? 1.65 : 1), ds = p.dorong > 0 ? 9 : 0, tarik = Math.min(1, (p.diTanah ? 14 : 8) * dt);
    p.vx += (inp.x * laju + p.dx * ds - p.vx) * tarik;
    p.vz += (inp.z * laju + p.dz * ds - p.vz) * tarik;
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
      if (p.antre > 0 && p.kojot > 0) { p.vy = p.tinggi > 0 ? LOMPAT_TINGGI : LOMPAT; p.antre = p.kojot = 0; melompat = true; this.kabar('lompat'); }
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
        if (k.y1 > p.y + 0.2 || !tabrak(this.d, p.x, p.y - 0.06, p.z, 0.2, 0.1, { lewati: this.terbuka }).some((q) => q.tipe !== 44)) return this.kalah('lava');
      } else if (k.tipe === 42) {
        const c = this.cekIdx.get(k.i);
        if (!c.aktif) {
          for (const o of this.cek) o.aktif = false;
          c.aktif = true; this.muncul = { x: c.x, y: c.y + 0.12, z: c.z }; this.kabar('cek', c);
          this.picu('cek', c.w);
        }
      } else if (k.tipe === 41) this.akhiri(true);
      else if (k.tipe === 48) {
        const b = this.tombolIdx.get(k.i), baru = b.tekan <= 0; b.tekan = 0.25;
        if (baru) { this.kabar('tombol', b); this.picu('tombol', b.w); }
      } else if (k.tipe === 51) {
        const [ax, az] = DEPAN[rotSel(this.d.sel[k.i])];
        if (p.dorong < 0.3) this.kabar('dorong');
        p.dorong = 0.55; p.dx = ax; p.dz = az;
      } else if (k.tipe === 52) {
        const b = this.temanIdx.get(k.i);
        if (!b.dekat) { b.dekat = true; this.kabar('teman', b); this.picu('teman', b.w); }
      }
    }
    for (const b of this.tombol) if (b.tekan > 0) b.tekan -= LANGKAH;
    for (const b of this.teman) if (b.dekat && Math.hypot(b.x - p.x, b.z - p.z) > 2.2) b.dekat = false;
    if (p.diTanah && p.lantai === 50) { const b = this.rapuhIdx.get(p.lantaiI); if (b && b.ada && !b.jam) { b.jam = 0.55; this.kabar('retak', b); } }
  }

  // ---- aturan JIKA -> MAKA ----
  picu(t, w) { for (const a of this.aturan) if (a.jika.t === t && a.jika.w === w) this.lakukan(a.maka); }
  periksaAturan() { // syarat berupa angka: jalan sekali saja per permainan
    if (this.selesai) return;
    for (const a of this.aturan) {
      if (a.sudah) continue;
      const { t, n } = a.jika;
      const kena = t === 'mulai' ? true
        : t === 'koin' ? this.koin.length > 0 && this.dapat >= (n || this.koin.length)
          : t === 'musuh' ? this.musuh.length > 0 && this.injak >= (n || this.musuh.length)
            : t === 'waktu' ? this.waktu >= n : t === 'gagal' ? this.jatuh >= n : false;
      if (kena) { a.sudah = true; this.lakukan(a.maka); }
    }
  }
  lakukan({ t, w, n, teks }) {
    if (this.selesai) return;
    const p = this.p;
    if (t === 'buka') {
      if (!this.kunci.delete(w)) return;
      for (const k of this.pintu) if (k.w === w) { k.buka = k.tetap = true; this.terbuka.add(k.i); }
      this.kabar('buka', w);
    } else if (t === 'muncul' || t === 'hilang') {
      let ubah = false;
      for (const b of this.ajaib) if (b.w === w && b.ada !== (t === 'muncul')) { b.ada = !b.ada; ubah = true; if (b.ada) this.terbuka.delete(b.i); else this.terbuka.add(b.i); }
      if (ubah) this.kabar('ajaib', w);
    } else if (t === 'pesan') { if (teks) this.kabar('pesan', teks); }
    else if (t === 'pindah') {
      const c = this.cek.find((k) => k.w === w); if (!c || p.mati > 0 || this.waktu < (this.jedaPindah || 0)) return;
      this.jedaPindah = this.waktu + 0.6; // dua aturan yang saling memindahkan tidak bikin pusing
      Object.assign(p, { x: c.x, y: c.y + 0.12, z: c.z, vx: 0, vy: 0, vz: 0, dorong: 0 }); this.kabar('pindah');
    } else if (t === 'cepat') { p.cepat = n; this.kabar('kuat', 'cepat'); }
    else if (t === 'tinggi') { p.tinggi = n; this.kabar('kuat', 'tinggi'); }
    else if (t === 'kejar') this.kejar = true;
    else if (t === 'menang') this.akhiri(true);
    else if (t === 'kalah') this.akhiri(false);
  }
  akhiri(menang) {
    if (this.selesai) return;
    this.selesai = true; this.menang = menang; this.kabar(menang ? 'menang' : 'tamat');
  }
  gerakRapuh(dt) {
    const p = this.p;
    for (const b of this.rapuh) {
      if (!b.jam) continue;
      b.jam -= dt;
      if (b.ada && b.jam <= 0) { b.ada = false; b.jam = 3; this.terbuka.add(b.i); this.kabar('runtuh', b); }
      else if (!b.ada && b.jam <= 0) { // kembali, asal tidak menjepit pemain
        if (Math.abs(b.x - p.x) < 0.85 && Math.abs(b.z - p.z) < 0.85 && p.y < b.y + 1 && p.y + p.t > b.y) { b.jam = 0.3; continue; }
        b.ada = true; b.jam = 0; this.terbuka.delete(b.i);
      }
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
      if (k.tetap) { /* sudah dibuka oleh aturan */ }
      else if (this.kunci.has(k.w)) { if (dekat && !k.dekat) this.kabar('kunci', k); k.dekat = dekat; }
      else if (dekat !== k.buka) {
        k.buka = dekat;
        if (dekat) this.terbuka.add(k.i); else this.terbuka.delete(k.i);
        this.kabar('pintu', k);
      }
      k.a += ((k.buka ? 1 : 0) - k.a) * Math.min(1, 10 * dt);
    }
  }
  gerakMusuh(dt) {
    const p = this.p, HW = 0.36, T = 0.8, o = { lewati: this.terbuka };
    for (const m of this.musuh) {
      if (!m.hidup) { // saat mengejar, musuh yang diinjak kembali lagi
        if (this.kejar && !this.selesai && (m.lahir -= dt) <= 0) Object.assign(m, m.awal, { hidup: true, vy: 0 });
        continue;
      }
      m.vy = Math.max(-20, m.vy - GRAVITASI * dt);
      let y = m.y + m.vy * dt, napak = false;
      const kena = tabrak(this.d, m.x, y, m.z, HW, T, o);
      if (kena.length) { napak = m.vy <= 0; y = napak ? Math.max(...kena.map((k) => k.y1)) + 0.001 : m.y; m.vy = 0; }
      m.y = y;
      if (y < -3) { m.hidup = false; m.lahir = 2; continue; }
      const bebas = (nx, nz, ax, az, dalam) => {
        if (nx < 0.4 || nz < 0.4 || nx > 63.6 || nz > 63.6) return false;
        const l = tabrak(this.d, nx + ax * HW, m.y - dalam, nz + az * HW, 0.05, dalam, o);
        return l.length > 0 && l.reduce((q, k) => (k.y1 > q.y1 ? k : q)).tipe !== 44;
      };
      const mentok = (nx, nz) => tabrak(this.d, nx, m.y + 0.15, nz, HW, T - 0.2, o).length > 0;
      if (this.kejar && p.mati <= 0 && !this.selesai) {
        const jx = p.x - m.x, jz = p.z - m.z, j = Math.hypot(jx, jz) || 1, s = (2.6 + (m.i % 3) * 0.4) * dt; // kecepatan beda-beda supaya tidak menumpuk
        if (j > 0.3) m.arah = Math.atan2(jx, jz);
        let halang = false;
        for (const [ax, az] of [[jx / j, 0], [0, jz / j]]) {
          const nx = m.x + ax * s, nz = m.z + az * s;
          if (mentok(nx, nz)) { if (Math.abs(ax + az) > 0.3) halang = true; }
          else if (!napak || bebas(nx, nz, Math.sign(ax), Math.sign(az), 4)) { m.x = nx; m.z = nz; }
        }
        if (halang && napak) m.vy = 8.6; // melompati satu balok
      } else if (napak) {
        const [ax, az] = DEPAN[m.r], nx = m.x + ax * 1.7 * dt, nz = m.z + az * 1.7 * dt;
        if (mentok(nx, nz) || !bebas(nx, nz, ax, az, 0.3)) m.r = (m.r + 2) & 3; else { m.x = nx; m.z = nz; }
        m.arah = m.r * Math.PI / 2;
      }
      if (p.mati > 0 || this.selesai) continue;
      if (Math.abs(m.x - p.x) < HW + p.hw && Math.abs(m.z - p.z) < HW + p.hw && p.y < m.y + T && p.y + p.t > m.y) {
        if (p.vy < 0 && p.y > m.y + 0.35) { m.hidup = false; m.lahir = 5; this.injak++; p.vy = 9; p.diTanah = false; this.kabar('injak', m); }
        else if (p.kebal <= 0) this.kalah('musuh');
      }
    }
  }
  // Tinggi permukaan di bawah pemain, untuk bayangan.
  dasar() {
    const p = this.p, k = tabrak(this.d, p.x, p.y - 12, p.z, 0.05, 12.3, { lewati: this.terbuka });
    return k.length ? Math.max(...k.map((q) => q.y1)) : null;
  }
}
