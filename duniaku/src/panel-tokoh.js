// Layar Karakter: pilih gaya dan warna tiap bagian.
import { BAGIAN, daftarWarna, rapikanTokoh, tokohAcak } from './tokoh.js';

const $ = (id) => document.getElementById(id);
const SUDUT = { wajah: { y: 1.2, jarak: 2.5 }, rambut: { y: 1.24, jarak: 2.9 }, topi: { y: 1.3, jarak: 3 }, baju: { y: 0.74, jarak: 2.2 }, bawah: { y: 0.4, jarak: 2.3 }, punggung: { y: 0.8, jarak: 3.2, belakang: true } };
export class PanelTokoh {
  constructor(v, { bunyi, simpan }) {
    Object.assign(this, { v, bunyi, simpan }); this.tab = 'rambut'; this.data = rapikanTokoh(null);
    for (const b of BAGIAN) { const t = document.createElement('button'); t.textContent = b.nama; t.dataset.k = b.id; t.setAttribute('role', 'tab'); t.addEventListener('click', () => { this.tab = b.id; bunyi('tombol'); this.susun(); }); $('tabTokoh').append(t); }
    $('acakTokoh').addEventListener('click', () => { this.data = tokohAcak(); bunyi('ajaib'); this.pakai(); });
  }
  muat(d) { this.data = rapikanTokoh(d); this.v.gantiTokoh(this.data); }
  buka() { this.susun(); }
  pakai() { this.v.gantiTokoh(this.data); this.simpan(this.data); this.susun(); }
  susun() {
    const b = BAGIAN.find((q) => q.id === this.tab), [g, w] = this.data[b.id], gulir = $('gayaTokoh').scrollLeft, sama = this.tabLama === b.id;
    this.tabLama = b.id;
    $('tabTokoh').querySelectorAll('button').forEach((t) => t.setAttribute('aria-selected', t.dataset.k === b.id));
    const foto = this.v.fotoTokoh(b.gaya.map((_, i) => ({ ...this.data, [b.id]: [i, daftarWarna(b, i)[w] ? w : 0] })), SUDUT[b.id]);
    $('gayaTokoh').replaceChildren(...b.gaya.map((nama, i) => {
      const t = document.createElement('button'), m = document.createElement('img'), s = document.createElement('span'); t.className = 'item'; m.src = foto[i]; m.alt = ''; s.textContent = nama; t.append(m, s); t.setAttribute('aria-pressed', i === g);
      t.addEventListener('click', () => { const c = daftarWarna(b, i); this.data[b.id] = [i, c === daftarWarna(b, g) && c[w] ? w : 0]; this.bunyi('taruh'); this.pakai(); }); return t;
    }));
    $('gayaTokoh').scrollLeft = sama ? gulir : 0;
    $('warnaTokoh').replaceChildren(...daftarWarna(b, g).map((c, i) => { const t = document.createElement('button'); t.style.background = c; t.setAttribute('aria-label', `Warna ${i + 1}`); t.setAttribute('aria-pressed', i === w); t.addEventListener('click', () => { this.data[b.id] = [g, i]; this.bunyi('warna'); this.pakai(); }); return t; }));
  }
}
