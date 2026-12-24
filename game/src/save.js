// Simpanan permainan di penyimpanan lokal browser (satu slot, tersimpan otomatis).
// Isinya: bendera cerita, data kelompok, sisa jarak pertemuan monster, dan lokasi terakhir.
const KEY = 'sumpahbara.simpan.1';

export const BAB_NAMA = {
  1: 'Bab 1 · Abu Kalisari',
  2: 'Bab 2 · Benteng di Ujung Karang',
  3: 'Bab 3 · Panji Sedulur',
  4: 'Bab 4 · Tragedi Padang Ratri',
  5: 'Bab 5 · Bara dan Tirta',
};

// loc: { scene: 'Field', map, pos, dir } | { scene: 'World', peta: 'nusantara', at, pos, dir, naik }
// (simpanan lama { scene: 'Laut', at } dibuka di peta dunia, di atas kapal)
// (simpanan lama { scene: 'Singgah', place } dibuka di peta jelajah pulau yang sama)
export function saveGame(scene, loc) {
  const r = scene.registry;
  const flags = r.get('flags');
  const party = r.get('party');
  if (!flags || !party) return false;
  try {
    const data = { v: 1, t: Date.now(), flags, party, encLeft: r.get('encLeft') ?? null, loc };
    localStorage.setItem(KEY, JSON.stringify(data));
    return true;
  } catch (e) {
    return false;
  }
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const d = JSON.parse(raw);
    return d && d.v === 1 && d.flags && d.party && d.loc ? d : null;
  } catch (e) {
    return null;
  }
}

export function clearSave() {
  try {
    localStorage.removeItem(KEY);
  } catch (e) {
    /* tidak apa-apa */
  }
}

// Ringkasan untuk layar judul: "Bab 2 · ... — Lv 8 — 12 Des, 20.15"
export function saveLabel(d) {
  const lv = Math.max(...d.party.members.map((m) => m.lv));
  const t = new Date(d.t);
  const jam = `${t.getDate()}/${t.getMonth() + 1} ${String(t.getHours()).padStart(2, '0')}.${String(t.getMinutes()).padStart(2, '0')}`;
  return `${BAB_NAMA[d.flags.bab ?? 1] ?? ''}  ·  Lv ${lv}  ·  ${jam}`;
}

// Pasang simpanan ke registry lalu pindah ke lokasi tersimpan
export function applySave(scene, d) {
  const r = scene.registry;
  r.set('flags', JSON.parse(JSON.stringify(d.flags)));
  r.set('party', JSON.parse(JSON.stringify(d.party)));
  r.set('encLeft', d.encLeft);
  const L = d.loc;
  if (L.scene === 'Field') scene.scene.start('Field', { map: L.map, pos: L.pos, dir: L.dir });
  else if (L.scene === 'Laut') scene.scene.start('World', { at: L.at, naik: true, muat: true });
  else if (L.scene === 'Singgah') scene.scene.start('Field', { map: L.place });
  else scene.scene.start('World', { at: L.at ?? 'kalisari', pos: L.pos, dir: L.dir, peta: L.peta, naik: L.naik, muat: true });
}
