// Aturan main: gerak pemain, koin, checkpoint, musuh, menang. Tanpa gambar dan suara,
// supaya bisa dites otomatis dan dijalankan oleh HP tuan rumah saat main bareng.
//
// Main bareng: tiap HP menggerakkan pemainnya sendiri (jadi tetap responsif), sedangkan koin, musuh,
// aturan, dan menang/kalah dipegang HP tuan rumah. Tamu melapor lewat lapor(), tuan rumah memutuskan
// di tangani(), lalu hasilnya disiarkan dan dipasang tamu di terima().
import { SEBUT } from './soal-inggris.js';
import { GERBANG_SOAL, PETI_SOAL } from './blok.js';
import { tabrak, posisi, rotSel, tipeSel, warnaSel } from './dunia.js';

export const LANGKAH = 1 / 60;
const GRAVITASI = 28, LARI = 6, LOMPAT = 9.8, LOMPAT_TINGGI = 14, PANTUL = 17, NAIK = 0.56;
export const ISI_PETI = 5; // koin di dalam satu peti soal
const DEPAN = [[0, 1], [1, 0], [0, -1], [-1, 0]];

export class Permainan {
  // opsi (hanya saat main bareng): peran 'tuan'/'tamu', nomor (tempat berdiri), kirim(untuk, kejadian).
  // untuk: null = semua tamu, angka = satu pemain; dari tamu selalu ke tuan rumah.
  constructor(dunia, kabar = () => {}, opsi = {}) {
    this.d = dunia;
    this.kabar = kabar;
    this.tamu = opsi.peran === 'tamu'; this.bareng = !!opsi.peran; this.nomor = opsi.nomor || 0; this.kirim = opsi.kirim || (() => {});
    this.lain = new Map(); // pemain di HP lain
    this.jatuhTim = 0; this.pemenang = null;
    this.koin = []; this.musuh = []; this.pintu = []; this.cek = []; this.tombol = []; this.ajaib = []; this.rapuh = []; this.teman = [];
    this.hewan = []; // { t, dekat }
    this.soal = []; // { i, w, mapel, peti, isi: [sel], buka, dekat, a }: gerbang sewarna yang menempel dihitung satu gerbang
    const gerbang = new Map();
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
      if (SEBUT[t]) this.hewan.push({ ...dasar, t, dekat: false });
      if (t === 52) this.teman.push({ ...dasar, dekat: false });
      if (GERBANG_SOAL.includes(t)) gerbang.set([x, y, z].join(), { ...dasar, k: [x, y, z], mapel: t === 55 ? 'ing' : 'mat' });
      if (PETI_SOAL.includes(t)) this.soal.push({ i, w, mapel: t === 56 ? 'ing' : 'mat', peti: true, isi: [dasar], buka: false, dekat: false, a: 0 });
    });
    for (const awal of gerbang.values()) {
      if (awal.sudah) continue;
      const isi = [awal]; awal.sudah = true;
      for (const { k: [x, y, z] } of isi) for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 2, 0], [0, -2, 0], [0, 0, 1], [0, 0, -1]]) {
        const q = gerbang.get([x + a, y + b, z + c].join()); if (q && !q.sudah && q.w === awal.w && q.mapel === awal.mapel) { q.sudah = true; isi.push(q); }
      }
      this.soal.push({ i: awal.i, w: awal.w, mapel: awal.mapel, peti: false, isi, buka: false, dekat: false, a: 0 });
    }
    this.soalIdx = new Map(this.soal.map((k) => [k.i, k]));
    this.terjawab = new Set(); this.bintang = 0; this.menjawab = null; // terjawab: oleh siapa saja (di tuan rumah), bintang: oleh pemain ini
    this.total = this.koin.length + ISI_PETI * this.soal.filter((k) => k.peti).length;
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
    this.muncul = this.tempatMulai(m);
    this.p = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, hw: 0.3, t: 1.5, arah: m.rot * Math.PI / 2, diTanah: false, diAir: false, lantai: 0, mati: 0, kojot: 0, antre: 0, lantaiI: -1, kebal: 0, cepat: 0, tinggi: 0, dorong: 0, dx: 0, dz: 0, ayun: 0 };
    this.hidupkan();
  }
  // Pemain main bareng berdiri berjajar di sekitar Mulai, asal di situ ada lantai yang aman.
  tempatMulai(m) {
    const geser = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1]][this.nomor % 8], x = m.x + geser[0], z = m.z + geser[1], o = { lewati: this.terbuka };
    const lantai = tabrak(this.d, x, m.y - 0.4, z, 0.3, 0.3, o);
    const aman = lantai.length && lantai.every((k) => k.tipe !== 44) && !tabrak(this.d, x, m.y + 0.02, z, 0.3, 1.5, { ...o, semua: true }).length;
    return aman ? { x, y: m.y, z } : { x: m.x, y: m.y, z: m.z };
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
    this.gerakLain(dt);
    this.gerakPintu(dt);
    this.gerakMusuh(dt);
    if (!this.selesai) this.waktu += dt;
    if (!this.tamu) this.periksaAturan();
    if (p.mati > 0) {
      p.mati -= dt;
      if (p.mati <= 0) {
        this.hidupkan(); p.kebal = 2; // sebentar tidak bisa kena musuh
        if (this.kejar && !this.lain.size && !this.tamu) for (const m of this.musuh) Object.assign(m, m.awal, { vy: 0 }); // musuh mulai lagi dari tempatnya
        this.kabar('muncul');
      }
      return;
    }
    p.kebal = this.menjawab ? 1.5 : Math.max(0, p.kebal - dt); // sedang menjawab soal: musuh tidak bisa mengganggu
    this.gerakRapuh(dt);
    p.cepat = Math.max(0, p.cepat - dt); p.tinggi = Math.max(0, p.tinggi - dt); p.dorong = Math.max(0, p.dorong - dt); p.ayun = Math.max(0, p.ayun - dt);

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
    this.gerakSoal(dt); this.gerakHewan();
    if (p.y < -2) this.kalah('jatuh');
  }

  sentuhan() {
    const p = this.p;
    for (const k of tabrak(this.d, p.x, p.y - 0.06, p.z, p.hw + 0.05, p.t + 0.06, { semua: true })) {
      if (k.tipe === 43) {
        const c = this.koinIdx.get(k.i);
        if (c.ada) { if (this.tamu) { c.ada = false; this.kabar('koin', c); } this.lapor('k', k.i); }
      } else if (k.tipe === 44) {
        // Dari samping: langsung kena. Dari atas: aman selama masih ada pijakan lain di bawah badan.
        if (k.y1 > p.y + 0.2 || !tabrak(this.d, p.x, p.y - 0.06, p.z, 0.2, 0.1, { lewati: this.terbuka }).some((q) => q.tipe !== 44)) return this.kalah('lava');
      } else if (k.tipe === 42) {
        const c = this.cekIdx.get(k.i);
        if (!c.aktif) {
          for (const o of this.cek) o.aktif = false;
          c.aktif = true; this.muncul = { x: c.x, y: c.y + 0.12, z: c.z }; this.kabar('cek', c);
          this.lapor('c', k.i);
        }
      } else if (k.tipe === 41) { if (!this.sampai && !this.selesai) { this.sampai = true; this.lapor('f', 0); } }
      else if (k.tipe === 48) {
        const b = this.tombolIdx.get(k.i), baru = b.tekan <= 0; b.tekan = 0.25;
        if (baru) { this.kabar('tombol', b); this.lapor('b', k.i); }
      } else if (k.tipe === 51) {
        const [ax, az] = DEPAN[rotSel(this.d.sel[k.i])];
        if (p.dorong < 0.3) this.kabar('dorong');
        p.dorong = 0.55; p.dx = ax; p.dz = az;
      } else if (k.tipe === 52) {
        const b = this.temanIdx.get(k.i);
        if (!b.dekat) { b.dekat = true; this.kabar('teman', b); this.lapor('t', k.i); }
      }
    }
    for (const b of this.tombol) if (b.tekan > 0) b.tekan -= LANGKAH;
    for (const b of this.teman) if (b.dekat && Math.hypot(b.x - p.x, b.z - p.z) > 2.2) b.dekat = false;
    if (p.diTanah && p.lantai === 50) { const b = this.rapuhIdx.get(p.lantaiI); if (b && b.ada && !b.jam) { b.jam = 0.55; this.kabar('retak', b); this.lapor('r', b.i); } }
  }

  // ---- main bareng ----
  lapor(j, i) { if (this.tamu) this.kirim(0, [j, i]); else this.tangani(j, i, 0); }
  siar(kejadian, kecuali) { if (!this.bareng) return; for (const id of this.lain.keys()) if (id !== kecuali) this.kirim(id, kejadian); }
  // Hanya di tuan rumah. siapa: 0 = tuan rumah sendiri, selain itu nomor pemain tamu.
  tangani(j, i, siapa) {
    if (siapa && this.selesai) return;
    if (j === 'k') {
      const c = this.koinIdx.get(i); if (!c || !c.ada) return;
      c.ada = false; this.dapat++; this.kabar(siapa ? 'koinLain' : 'koin', c); this.siar(['k', i, this.dapat]);
    } else if (j === 'b') {
      const b = this.tombolIdx.get(i); if (!b) return;
      if (siapa) { b.tekan = 0.25; this.kabar('tombolLain', b); }
      this.siar(['b', i], siapa); this.picu('tombol', b.w, siapa);
    } else if (j === 't') { const b = this.temanIdx.get(i); if (b) this.picu('teman', b.w, siapa); }
    else if (j === 'c') { const c = this.cekIdx.get(i); if (c) this.picu('cek', c.w, siapa); }
    else if (j === 'r') { if (siapa) this.retakkan(i); this.siar(['r', i], siapa); }
    else if (j === 's') {
      const m = this.musuh[i]; if (!m || (siapa && !m.hidup)) return;
      m.hidup = false; m.lahir = 5; this.injak++; if (siapa) this.kabar('injakLain', m); this.siar(['s', i], siapa);
    } else if (j === 'j') {
      const s = this.soalIdx.get(i); if (!s) return;
      this.terjawab.add(i); if (!s.peti || s.buka) return;
      this.bukaSoal(s); this.dapat += ISI_PETI; this.kabar(siapa ? 'petiLain' : 'peti', s); this.siar(['j', i, this.dapat]); this.picu('peti', s.w, siapa);
    } else if (j === 'm') this.jatuhTim++;
    else if (j === 'f') this.akhiri(true, siapa);
  }
  // Hanya di tamu: keputusan tuan rumah.
  terima([j, a, b, c]) {
    if (j === 'k') { const k = this.koinIdx.get(a); if (!k) return; const baru = k.ada; k.ada = false; this.dapat = b; this.kabar(baru ? 'koinLain' : 'hud', k); }
    else if (j === 'b') { const k = this.tombolIdx.get(a); if (k) { k.tekan = 0.25; this.kabar('tombolLain', k); } }
    else if (j === 'r') this.retakkan(a);
    else if (j === 'j') { const s = this.soalIdx.get(a); if (!s?.peti) return; const baru = !s.buka; this.bukaSoal(s); this.dapat = b; this.kabar(baru ? 'petiLain' : 'hud', s); }
    else if (j === 's') { const m = this.musuh[a]; if (m && m.hidup) { m.hidup = false; m.tahan = 0.7; this.kabar('injakLain', m); } }
    else if (j === 'L') this.terapkan(a);
    else if (j === 'z') { this.waktu = c; this.pemenang = b; this.akhiri(!!a, b); }
  }
  retakkan(i) { const b = this.rapuhIdx.get(i); if (b && b.ada && !b.jam) { b.jam = 0.55; this.kabar('retak', b); } }
  // Keadaan sekarang, untuk tamu yang baru masuk.
  potret() {
    return { waktu: this.waktu, dapat: this.dapat, kejar: this.kejar, koin: this.koin.filter((k) => !k.ada).map((k) => k.i),
      tamat: this.selesai ? [this.menang ? 1 : 0, this.pemenang] : null,
      peti: this.soal.filter((k) => k.peti && k.buka).map((k) => k.i),
      buka: [...new Set(this.pintu.filter((k) => k.tetap).map((k) => k.w))], ajaib: [...new Map(this.ajaib.map((k) => [k.w, k.ada]))] };
  }
  pasangPotret(s) {
    if (!s) return;
    this.waktu = s.waktu; this.dapat = s.dapat; this.kejar = !!s.kejar;
    // Laporan yang hilang di jalan diulang: koin yang tidak sampai ke tuan rumah muncul lagi, Finish boleh dilaporkan lagi.
    const sudah = new Set(s.koin); for (const [i, k] of this.koinIdx) k.ada = !sudah.has(i);
    this.sampai = false; if (s.tamat && !this.selesai) this.terima(['z', s.tamat[0], s.tamat[1], s.waktu]);
    const petiBuka = new Set(s.peti); for (const k of this.soal) if (k.peti && k.buka !== petiBuka.has(k.i)) { if (k.buka) { k.buka = false; this.terbuka.delete(k.i); } else this.bukaSoal(k); }
    for (const w of s.buka) this.bukaPintu(w);
    for (const [w, ada] of s.ajaib) this.aturAjaib(w, ada);
  }
  // Paket kecil yang dikirim belasan kali per detik. Angka dibulatkan supaya pendek.
  paketAku() {
    const p = this.p, b = (v, k) => Math.round(v * k);
    return [b(p.x, 100), b(p.y, 100), b(p.z, 100), b(p.vx, 10), b(p.vy, 10), b(p.vz, 10), b(Math.atan2(Math.sin(p.arah), Math.cos(p.arah)), 100), (p.diTanah ? 1 : 0) | (p.diAir ? 2 : 0) | (p.mati > 0 ? 4 : 0) | (p.kebal > 0 ? 8 : 0) | (p.cepat > 0 ? 16 : 0) | (p.ayun > 0.15 ? 32 : 0)];
  }
  pasangLain(id, a, info) {
    if (!Array.isArray(a) || a.length !== 8 || !a.every(Number.isFinite)) return;
    let o = this.lain.get(id); const f = a[7], x = a[0] / 100, y = a[1] / 100, z = a[2] / 100;
    if (!o) { o = { id, x, y, z, arah: a[6] / 100, mati: 0 }; this.lain.set(id, o); }
    if (info) Object.assign(o, info);
    if (Math.hypot(x - o.x, y - o.y, z - o.z) > 4) Object.assign(o, { x, y, z }); // pindah tempat, jangan meluncur
    Object.assign(o, { tx: x, ty: y, tz: z, vx: a[3] / 10, vy: a[4] / 10, vz: a[5] / 10, mauArah: a[6] / 100, umur: 0, paket: a, diTanah: !!(f & 1), diAir: !!(f & 2), mati: f & 4 ? 1 : 0, kebal: f & 8 ? 1 : 0, cepat: f & 16 ? 1 : 0, ayun: f & 32 ? 1 : 0 });
  }
  gerakLain(dt) {
    for (const o of this.lain.values()) {
      if (o.tx === undefined) continue;
      o.umur += dt; const maju = Math.min(o.umur, 0.2), h = Math.min(1, 14 * dt); // tebak sedikit ke depan supaya mulus
      o.x += (o.tx + o.vx * maju - o.x) * h; o.z += (o.tz + o.vz * maju - o.z) * h; o.y += (o.ty + (o.diTanah ? 0 : o.vy * maju * 0.6) - o.y) * h;
      const a = o.mauArah - o.arah; o.arah += Math.atan2(Math.sin(a), Math.cos(a)) * h;
    }
  }
  paketMusuh() { return this.musuh.map((m) => (m.hidup ? [Math.round(m.x * 100), Math.round(m.y * 100), Math.round(m.z * 100), Math.round(Math.atan2(Math.sin(m.arah), Math.cos(m.arah)) * 100)] : 0)); }
  pasangMusuh(l) {
    l.forEach((a, n) => {
      const m = this.musuh[n]; if (!m || m.tahan > 0) return;
      if (!a) { m.hidup = false; return; }
      const [x, y, z] = [a[0] / 100, a[1] / 100, a[2] / 100];
      if (!m.hidup || Math.hypot(x - m.x, z - m.z) > 4) Object.assign(m, { x, y, z });
      Object.assign(m, { hidup: true, tx: x, ty: y, tz: z, arah: a[3] / 100 });
    });
  }

  // ---- gerbang dan peti soal ----
  // Soalnya sendiri tidak ada di sini: kabar('soal', s) meminta layar menampilkan soal, lalu layar memanggil jawab() atau batalJawab().
  // Gerbang terbuka hanya untuk yang menjawab (tiap anak dapat soalnya sendiri), peti terbuka untuk semua.
  gerakSoal(dt) {
    const p = this.p;
    for (const s of this.soal) {
      s.a += ((s.buka ? 1 : 0) - s.a) * Math.min(1, 5 * dt);
      if (s.buka) continue;
      const jauh = Math.min(...s.isi.map((k) => (k.y - p.y < 1.5 && p.y - k.y < 2 ? Math.hypot(k.x - p.x, k.z - p.z) : 9)));
      if (jauh > 1.7) s.dekat = false;
      else if (jauh < 1.3 && !s.dekat && p.diTanah && !this.menjawab && !this.selesai) { s.dekat = true; this.menjawab = s; this.kabar('soal', s); }
    }
  }
  // Hewan menyebut namanya kepada anak yang mendekat, tidak perlu diketahui HP lain.
  gerakHewan() {
    const p = this.p;
    for (const h of this.hewan) {
      const jauh = Math.abs(h.y - p.y) < 2 ? Math.hypot(h.x - p.x, h.z - p.z) : 9;
      if (jauh > 3.2) h.dekat = false; else if (jauh < 2.3 && !h.dekat && !this.menjawab && !this.selesai) { h.dekat = true; this.kabar('hewan', h); }
    }
  }
  bukaSoal(s) { s.buka = true; for (const k of s.isi) this.terbuka.add(k.i); }
  jawab(s) {
    this.menjawab = null; this.bintang++;
    if (!s.peti) { this.bukaSoal(s); this.kabar('gerbang', s); } else if (this.tamu && !s.buka) { this.bukaSoal(s); this.kabar('peti', s); }
    this.lapor('j', s.i);
  }
  batalJawab() { this.menjawab = null; }

  // ---- aturan JIKA -> MAKA ----
  picu(t, w, siapa = 0) { for (const a of this.aturan) if (a.jika.t === t && a.jika.w === w) this.lakukan(a.maka, siapa); }
  periksaAturan() { // syarat berupa angka: jalan sekali saja per permainan
    if (this.selesai) return;
    for (const a of this.aturan) {
      if (a.sudah) continue;
      const { t, n } = a.jika;
      const kena = t === 'mulai' ? true
        : t === 'koin' ? this.total > 0 && this.dapat >= (n || this.total)
          : t === 'jawab' ? this.soal.length > 0 && this.terjawab.size >= (n || this.soal.length)
          : t === 'musuh' ? this.musuh.length > 0 && this.injak >= (n || this.musuh.length)
            : t === 'waktu' ? this.waktu >= n : t === 'gagal' ? this.jatuhTim >= n * (1 + this.lain.size) : false;
      if (kena) { a.sudah = true; this.lakukan(a.maka); }
    }
  }
  // siapa: pemain yang memicu. Tanpa siapa (koin, waktu, mulai) berarti berlaku untuk semua pemain.
  lakukan(maka, siapa) {
    if (this.selesai) return;
    if (maka.t === 'menang' || maka.t === 'kalah') return this.akhiri(maka.t === 'menang', siapa);
    const pribadi = ['pesan', 'pindah', 'cepat', 'tinggi'].includes(maka.t);
    if (!pribadi || siapa === undefined) { this.terapkan(maka); this.siar(['L', maka]); }
    else if (siapa === 0) this.terapkan(maka);
    else this.kirim(siapa, ['L', maka]);
  }
  bukaPintu(w) {
    if (!this.kunci.delete(w)) return false;
    for (const k of this.pintu) if (k.w === w) { k.buka = k.tetap = true; this.terbuka.add(k.i); }
    return true;
  }
  aturAjaib(w, ada) {
    let ubah = false;
    for (const b of this.ajaib) if (b.w === w && b.ada !== ada) { b.ada = ada; ubah = true; if (ada) this.terbuka.delete(b.i); else this.terbuka.add(b.i); }
    return ubah;
  }
  terapkan({ t, w, n, teks }) {
    const p = this.p;
    if (t === 'buka') { if (this.bukaPintu(w)) this.kabar('buka', w); }
    else if (t === 'muncul' || t === 'hilang') { if (this.aturAjaib(w, t === 'muncul')) this.kabar('ajaib', w); }
    else if (t === 'pesan') { if (teks) this.kabar('pesan', teks); }
    else if (t === 'pindah') {
      const c = this.cek.find((k) => k.w === w); if (!c || p.mati > 0 || this.waktu < (this.jedaPindah || 0)) return;
      this.jedaPindah = this.waktu + 0.6; // dua aturan yang saling memindahkan tidak bikin pusing
      Object.assign(p, { x: c.x, y: c.y + 0.12, z: c.z, vx: 0, vy: 0, vz: 0, dorong: 0 }); this.kabar('pindah');
    } else if (t === 'cepat') { p.cepat = n; this.kabar('kuat', 'cepat'); }
    else if (t === 'tinggi') { p.tinggi = n; this.kabar('kuat', 'tinggi'); }
    else if (t === 'kejar') this.kejar = true;
  }
  akhiri(menang, siapa) {
    if (this.selesai) return;
    this.pemenang = siapa ?? null; if (!this.tamu) this.siar(['z', menang ? 1 : 0, siapa ?? null, this.waktu]);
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
    this.p.mati = 0.8; this.jatuh++; this.lapor('m', 0);
    this.kabar('kalah', sebab);
  }
  gerakPintu(dt) {
    const p = this.p;
    for (const k of this.pintu) {
      const di = (q) => Math.abs(k.y - q.y) < 2.2 && Math.hypot(k.x - q.x, k.z - q.z) < (k.buka ? 2.1 : 1.6); let dekat = di(p);
      if (!dekat && !this.kunci.has(k.w)) for (const q of this.lain.values()) if (di(q)) { dekat = true; break; }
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
    if (this.tamu) { // posisi musuh dari tuan rumah, sentuhan diperiksa di sini
      for (const m of this.musuh) {
        m.tahan = Math.max(0, (m.tahan || 0) - dt); if (!m.hidup) continue;
        if (m.tx !== undefined) { const h = Math.min(1, 9 * dt); m.x += (m.tx - m.x) * h; m.y += (m.ty - m.y) * h; m.z += (m.tz - m.z) * h; }
        this.sentuhMusuh(m, HW, T);
      }
      return;
    }
    // yang dikejar: pemain terdekat, di HP mana pun
    const incaran = (m) => { let q = p.mati <= 0 ? p : null, j = q ? Math.hypot(p.x - m.x, p.z - m.z) : Infinity; for (const l of this.lain.values()) { const b = Math.hypot(l.x - m.x, l.z - m.z); if (!l.mati && b < j) { q = l; j = b; } } return q; };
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
      const q = this.kejar && !this.selesai ? incaran(m) : null;
      if (q) {
        const jx = q.x - m.x, jz = q.z - m.z, j = Math.hypot(jx, jz) || 1, s = (2.6 + (m.i % 3) * 0.4) * dt; // kecepatan beda-beda supaya tidak menumpuk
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
      this.sentuhMusuh(m, HW, T);
    }
  }
  sentuhMusuh(m, HW, T) {
    const p = this.p; if (p.mati > 0 || this.selesai) return;
    if (Math.abs(m.x - p.x) < HW + p.hw && Math.abs(m.z - p.z) < HW + p.hw && p.y < m.y + T && p.y + p.t > m.y) {
      if (p.vy < 0 && p.y > m.y + 0.35) { p.vy = 9; p.diTanah = false; if (this.tamu) { m.hidup = false; m.tahan = 0.7; } this.lapor('s', this.musuh.indexOf(m)); this.kabar('injak', m); }
      else if (p.kebal <= 0) this.kalah('musuh');
    }
  }
  // Mengayun mainan di tangan: monster di depan yang terjangkau langsung kalah, sama seperti diinjak. Mengembalikan false kalau masih mengayun.
  pukul() {
    const p = this.p; if (p.ayun > 0 || p.mati > 0 || this.selesai || this.menjawab) return false;
    p.ayun = 0.45; this.kabar('ayun');
    for (const m of this.musuh) {
      const x = m.x - p.x, z = m.z - p.z, j = Math.hypot(x, z); if (!m.hidup || j > 2.1 || Math.abs(m.y - p.y) > 1.2) continue;
      if (j > 0.8 && (x * Math.sin(p.arah) + z * Math.cos(p.arah)) / j < 0.35) continue;
      if (this.tamu) { m.hidup = false; m.tahan = 0.7; } this.lapor('s', this.musuh.indexOf(m)); this.kabar('injak', m);
    }
    return true;
  }
  // Tinggi permukaan di bawah pemain, untuk bayangan.
  dasar(p = this.p) {
    const k = tabrak(this.d, p.x, p.y - 12, p.z, 0.05, 12.3, { lewati: this.terbuka });
    return k.length ? Math.max(...k.map((q) => q.y1)) : null;
  }
}
