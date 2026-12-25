// Aturan terbang di sabuk asteroid, tanpa gambar supaya bisa dites. Kapal di z = 0, batu datang dari z negatif.
export const LAMA = 34, PERISAI = 5, BATAS = { x: 7, y: 3.6 };
export class Terbang {
  constructor(acak = Math.random) { this.acak = acak; this.t = 0; this.x = 0; this.y = 0; this.vx = 0; this.vy = 0; this.perisai = PERISAI; this.logam = 0; this.kebal = 0; this.batu = Array.from({ length: 48 }, (_, i) => this.lahir({}, -45 - i * 2.9)); this.rongsok = Array.from({ length: 4 }, (_, i) => this.lahir({ r: 0.5, rongsok: true }, -60 - i * 45)); }
  lahir(b, z = -140) { const a = this.acak, incar = !b.rongsok && a() < 0.25; b.x = incar ? this.x + (a() - 0.5) * 1.5 : (a() - 0.5) * (b.rongsok ? 11 : 22); b.y = incar ? this.y + (a() - 0.5) : (a() - 0.5) * (b.rongsok ? 5.5 : 12); b.z = z; if (!b.rongsok) b.r = 0.45 + a() * a() * 1.5; b.p = a() * 6; b.lewat = false; return b; }
  get laju() { return 24 + 18 * Math.min(1, this.t / LAMA); }
  get selesai() { return this.perisai <= 0 || this.t >= LAMA; }
  // Mengembalikan kejadian: 'kena', 'ambil', atau null
  maju(dt, arah) {
    if (this.selesai) return null; let apa = null; this.t += dt; this.kebal = Math.max(0, this.kebal - dt); const e = Math.min(1, dt * 7);
    this.vx += (arah.x * 9 - this.vx) * e; this.vy += (-arah.y * 7 - this.vy) * e; this.x = Math.min(BATAS.x, Math.max(-BATAS.x, this.x + this.vx * dt)); this.y = Math.min(BATAS.y, Math.max(-BATAS.y, this.y + this.vy * dt));
    for (const b of [...this.batu, ...this.rongsok]) {
      const z0 = b.z; b.z += this.laju * dt; const j = Math.hypot(b.x - this.x, b.y - this.y);
      if (!b.lewat && z0 < 0.9 && b.z > -0.9) { if (b.rongsok && j < 1.5) { b.lewat = true; b.z = 99; this.logam += 3; apa = 'ambil'; } else if (!b.rongsok && !this.kebal && j < b.r * 0.85 + 0.45) { b.lewat = true; this.perisai--; this.kebal = 1.6; apa = 'kena'; } }
      if (b.z > 10 && (b.rongsok || this.t < LAMA - 3.5)) this.lahir(b, -140 - this.acak() * 10);
    }
    return apa;
  }
}
