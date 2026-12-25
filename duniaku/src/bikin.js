// Mode Bikin: menaruh, menghapus, mewarnai, memutar, plus urungkan/ulangi.
import { TIPE, BANGUNAN, WARNA } from './blok.js';
import { UK, TG, buatSel, tipeSel, warnaSel, rotSel, idx, posisi, diDalam, sinar, bangunan } from './dunia.js';
import { warnaBenda } from './model.js';

const MAKS_RIWAYAT = 80;
export class Bikin {
  constructor(pandangan, { pesan, bunyi, berubah }) {
    Object.assign(this, { v: pandangan, pesan, bunyi, berubah });
    this.alat = 'taruh'; this.benda = 1; this.warna = 0; this.modeKotak = false;
    this.kam = { x: 32, y: 4, z: 32, yaw: 0.6, pitch: 0.65, jarak: 24 };
  }
  buka(dunia) {
    this.d = dunia; this.maju = []; this.mundur = []; this.sudut = null;
    const m = dunia.mulai(); Object.assign(this.kam, { x: m.x, y: m.y + 1, z: m.z, yaw: 0.6, pitch: 0.65, jarak: innerWidth < innerHeight ? 26 : 20 });
    this.v.pasang(dunia, false); this.tampil();
  }
  tampil() { this.v.kisi.visible = true; this.v.tandai(null); }
  tutup() { this.v.kisi.visible = false; this.v.tandai(null); this.sudut = null; }
  batalSudut() { this.sudut = null; this.v.tandai(null); }

  // ---- kamera ----
  geser(dx, dy) { const k = this.kam; k.yaw -= dx * 0.006; k.pitch = Math.max(-0.2, Math.min(1.5, k.pitch + dy * 0.006)); }
  cubit(f) { this.kam.jarak = Math.max(5, Math.min(90, this.kam.jarak * f)); }
  geser2(dx, dy) { const s = this.kam.jarak * 0.0022; this.jalan(-dx * s, dy * s, 0); }
  jalan(kanan, maju, naik) {
    const k = this.kam, s = Math.sin(k.yaw), c = Math.cos(k.yaw), j = (v, a, b) => Math.max(a, Math.min(b, v));
    k.x = j(k.x + kanan * c - maju * s, -2, UK + 2); k.z = j(k.z - kanan * s - maju * c, -2, UK + 2); k.y = j(k.y + naik, 0, TG + 2);
  }
  gambar(dt, stik, naik) {
    const k = this.kam, s = (4 + k.jarak * 0.6) * dt;
    if (stik.x || stik.y || naik) this.jalan(stik.x * s, stik.y * s, naik * s * 0.7);
    this.v.arahkan(k.x, k.y, k.z, k.yaw, k.pitch, k.jarak);
  }

  // ---- mencari sel ----
  incar(px, py) {
    const { o, d } = this.v.dariLayar(px, py);
    return { o, d, h: sinar(this.d, o, d, 260) };
  }
  selTaruh({ o, d, h }) {
    if (h) {
      const n = h.n.map(Math.round);
      if (n[1] > 0) { const y = Math.floor(o[1] + d[1] * h.jarak + 0.01); return [h.x, y > h.y ? y : h.y + 1, h.z]; }
      return [h.x + n[0], h.y + n[1], h.z + n[2]];
    }
    if (d[1] >= 0) return null; // tidak kena apa-apa: pakai lantai paling bawah
    const t = -o[1] / d[1]; return [Math.floor(o[0] + d[0] * t), 0, Math.floor(o[2] + d[2] * t)];
  }
  sasaran(px, py) {
    const a = this.incar(px, py);
    return this.alat === 'taruh' ? this.selTaruh(a) : a.h && [a.h.x, a.h.y, a.h.z];
  }
  arah(px, py) { // penanda mengikuti mouse
    if (!this.d) return;
    const s = this.sasaran(px, py), w = { taruh: '#ffd02e', hapus: '#ff4a3d', warna: WARNA[this.warna] || '#ffffff', putar: '#62c8ff' }[this.alat];
    if (this.sudut) this.v.tandai(this.sudut, s && diDalam(...s) ? s : this.sudut, w); else this.v.tandai(s && diDalam(...s) ? s : null, null, w);
  }
  ketuk(px, py, jenis) {
    const s = this.sasaran(px, py);
    if (!s) return this.pesan(this.alat === 'taruh' ? 'Arahkan ke tanah atau balok' : 'Ketuk benda yang mau diubah');
    if (!diDalam(...s)) return this.pesan(s[1] >= TG ? 'Sudah paling tinggi' : 'Itu di luar batas map');
    const t = TIPE[this.benda], satuan = this.alat === 'putar' || (this.alat === 'taruh' && (!t || t.tunggal));
    if (this.modeKotak && !satuan) {
      if (!this.sudut) { this.sudut = s; this.v.tandai(s); this.bunyi('tombol'); return this.pesan('Sekarang ketuk sudut satunya'); }
      const a = this.sudut; this.sudut = null; this.v.tandai(null); return this.kerjakan(a, s);
    }
    this.kerjakan(s, s);
    if (jenis !== 'mouse') this.v.tandai(null);
  }

  // ---- mengubah ----
  kerjakan(a, b) {
    const lo = a.map((v, i) => Math.min(v, b[i])), hi = a.map((v, i) => Math.max(v, b[i])), d = this.d, ubah = [];
    const rot = ((Math.round(this.kam.yaw / (Math.PI / 2)) % 4) + 4) % 4, rotBenda = TIPE[this.benda]?.balik ? (rot + 2) & 3 : rot;
    if (this.alat === 'taruh' && BANGUNAN[this.benda]) ubah.push(...bangunan(this.benda, ...a, rot, this.warna));
    else for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) for (let x = lo[0]; x <= hi[0]; x++) {
      const v = d.get(x, y, z);
      if (this.alat === 'taruh') { if (!v) ubah.push([x, y, z, buatSel(this.benda, this.warna, rotBenda)]); }
      else if (!v) continue;
      else if (this.alat === 'hapus') ubah.push([x, y, z, 0]);
      else if (this.alat === 'warna') ubah.push([x, y, z, buatSel(tipeSel(v), this.warna, rotSel(v))]);
      else ubah.push([x, y, z, buatSel(tipeSel(v), warnaSel(v), (rotSel(v) + 1) & 3)]);
    }
    this.terapkan(ubah);
  }
  terapkan(ubah) {
    const d = this.d, sisa = {}, langkah = []; let penuh = null;
    for (const [x, y, z, v] of ubah) {
      const i = idx(x, y, z), lama = d.sel[i], t = TIPE[tipeSel(v)];
      if (lama === v) continue;
      if (t && tipeSel(lama) !== t.id) {
        if (t.tunggal) { const p = d.cari(t.id); if (p >= 0) { langkah.push([p, d.sel[p], 0]); d.sel[p] = 0; } }
        else if (t.maks) { sisa[t.id] ??= t.maks - d.hitung(t.id); if (sisa[t.id] <= 0) { penuh = t; continue; } sisa[t.id]--; }
      }
      langkah.push([i, lama, v]); d.sel[i] = v;
    }
    if (penuh) this.pesan(`${penuh.nama} paling banyak ${penuh.maks}`);
    if (!langkah.length) return;
    this.mundur.push(langkah); if (this.mundur.length > MAKS_RIWAYAT) this.mundur.shift(); this.maju = [];
    const [i, lama, baru] = langkah[langkah.length - 1], [x, y, z] = posisi(i), c = baru || lama;
    this.v.percik(x + 0.5, y + 0.5, z + 0.5, warnaBenda(tipeSel(c), warnaSel(c)), Math.min(24, 5 + langkah.length), 2.2);
    this.bunyi({ taruh: 'taruh', hapus: 'hapus', warna: 'warna', putar: 'tombol' }[this.alat]);
    this.segarkan(langkah);
  }
  segarkan(langkah) { for (const [i] of langkah) { const [x, , z] = posisi(i); this.v.kotori(x, z); } this.v.perbarui(); this.berubah(); }
  urungkan() { const l = this.mundur.pop(); if (!l) return; for (let n = l.length - 1; n >= 0; n--) this.d.sel[l[n][0]] = l[n][1]; this.maju.push(l); this.batalSudut(); this.bunyi('tombol'); this.segarkan(l); }
  ulangi() { const l = this.maju.pop(); if (!l) return; for (const [i, , v] of l) this.d.sel[i] = v; this.mundur.push(l); this.batalSudut(); this.bunyi('tombol'); this.segarkan(l); }
}
