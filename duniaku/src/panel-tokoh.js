// Layar Karakter: pilih gaya dan warna tiap bagian, dan beli aksesoris pakai koin.
import { BAGIAN, daftarWarna, rapikanTokoh, tokohAcak } from './tokoh.js';
import { barang, beli, punya, saldo, lepasBelumPunya } from './dompet.js';
import { ikon } from './ikon.js';

const $ = (id) => document.getElementById(id);
const SUDUT = { wajah: { y: 1.2, jarak: 2.5 }, rambut: { y: 1.24, jarak: 2.9 }, topi: { y: 1.36, jarak: 3.2 }, baju: { y: 0.74, jarak: 2.2 }, bawah: { y: 0.4, jarak: 2.3 }, punggung: { y: 0.95, jarak: 4, belakang: true }, topeng: { y: 1.27, jarak: 2.6 }, tangan: { y: 0.88, x: -0.22, jarak: 3.5, putar: -0.5 }, peliharaan: { y: 1.38, x: 0.7, jarak: 2, putar: 0 } };
export class PanelTokoh {
  // dompet(): isi dompet sekarang; pasangDompet(data): menyimpannya sesudah membeli
  constructor(v, { bunyi, simpan, dompet, pasangDompet }) {
    Object.assign(this, { v, bunyi, simpan, dompet, pasangDompet }); this.tab = 'rambut'; this.data = rapikanTokoh(null); this.coba = null; // coba: [bagian, gaya] yang dipakai sebentar sebelum dibeli
    for (const b of BAGIAN) { const t = document.createElement('button'); t.textContent = b.nama; t.dataset.k = b.id; t.setAttribute('role', 'tab'); t.addEventListener('click', () => { this.tab = b.id; bunyi('tombol'); this.lepasCoba(); this.susun(); }); $('tabTokoh').append(t); }
    $('acakTokoh').addEventListener('click', () => { this.coba = null; this.data = tokohAcak((bagian, gaya) => punya(this.dompet(), bagian, gaya)); bunyi('ajaib'); this.pakai(); });
    $('beliBarang').addEventListener('click', () => this.beli());
  }
  muat(d) { this.coba = null; this.data = lepasBelumPunya(rapikanTokoh(d), this.dompet()); this.v.gantiTokoh(this.data); }
  buka(tab) { if (tab) this.tab = tab; this.lepasCoba(); this.tabLama = null; this.susun(); }
  pakai() { this.v.gantiTokoh(this.data); this.simpan(this.data); this.susun(); }
  lepasCoba() { if (!this.coba) return; this.coba = null; this.v.gantiTokoh(this.data); }
  beli() {
    if (!this.coba) return; const [bagian, gaya] = this.coba, d = beli(this.dompet(), bagian, gaya); if (!d) return this.bunyi('kunci');
    this.data[bagian] = [gaya, this.warnaUntuk(bagian, gaya)]; this.coba = null; this.pasangDompet(d); this.bunyi('peti'); this.pakai();
  }
  warnaUntuk(bagian, gaya) { const b = BAGIAN.find((q) => q.id === bagian), [g, w] = this.data[bagian], c = daftarWarna(b, gaya); return c === daftarWarna(b, g) && c[w] ? w : 0; }
  susun() {
    const b = BAGIAN.find((q) => q.id === this.tab), [g, w] = this.data[b.id], coba = this.coba?.[1], gulir = $('gayaTokoh').scrollLeft, sama = this.tabLama === b.id, d = this.dompet(), uang = saldo(d);
    this.tabLama = b.id; $('saldoToko').textContent = uang;
    $('tabTokoh').querySelectorAll('button').forEach((t) => t.setAttribute('aria-selected', t.dataset.k === b.id));
    if (!sama) { const t = $('tabTokoh'), q = t.querySelector('[aria-selected=true]'); t.scrollLeft = q.offsetLeft - t.offsetLeft - (t.clientWidth - q.offsetWidth) / 2; }
    const foto = this.v.fotoTokoh(b.gaya.map((_, i) => ({ ...this.data, [b.id]: [i, daftarWarna(b, i)[w] ? w : 0] })), SUDUT[b.id]);
    $('gayaTokoh').replaceChildren(...b.gaya.map((nama, i) => {
      const t = document.createElement('button'), m = document.createElement('img'), s = document.createElement('span'), jual = punya(d, b.id, i) ? null : barang(b.id, i); t.className = 'item'; m.src = foto[i]; m.alt = ''; s.textContent = nama; t.append(m, s);
      if (jual) { const h = document.createElement('em'); h.innerHTML = ikon('koin'); h.append(jual.harga); h.setAttribute('aria-label', `Harga ${jual.harga} koin`); h.classList.toggle('kurang', uang < jual.harga); t.append(h); }
      t.setAttribute('aria-pressed', i === (coba ?? g));
      t.addEventListener('click', () => {
        const c = this.warnaUntuk(b.id, i);
        if (jual) { this.coba = [b.id, i]; this.bunyi('taruh'); this.v.gantiTokoh({ ...this.data, [b.id]: [i, c] }); return this.susun(); }
        this.coba = null; this.data[b.id] = [i, c]; this.bunyi('taruh'); this.pakai();
      }); return t;
    }));
    $('gayaTokoh').scrollLeft = sama ? gulir : 0;
    const q = coba === undefined ? null : barang(b.id, coba); $('beliTokoh').hidden = !q; $('warnaTokoh').hidden = !!q;
    if (q) { const kurang = q.harga - uang; $('namaBarang').textContent = b.gaya[coba]; $('ketBarang').textContent = kurang > 0 ? `Kurang ${kurang} koin. Kumpulkan lagi saat main!` : `Sisa koinmu nanti ${uang - q.harga}`; $('beliBarang').disabled = kurang > 0; $('hargaBarang').textContent = `Tukar ${q.harga}`; }
    $('warnaTokoh').replaceChildren(...daftarWarna(b, g).map((c, i) => { const t = document.createElement('button'); t.style.background = c; t.setAttribute('aria-label', `Warna ${i + 1}`); t.setAttribute('aria-pressed', i === w); t.addEventListener('click', () => { this.data[b.id] = [g, i]; this.bunyi('warna'); this.pakai(); }); return t; }));
  }
}
