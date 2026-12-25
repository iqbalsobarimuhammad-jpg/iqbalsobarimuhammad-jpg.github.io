// Penanda tujuan di peta jelajah (desa, benteng, pulau).
// Menurut tahap cerita, tentukan ke mana Banyu harus pergi di peta ini:
//   { spot: id }   tempat yang bisa diperiksa
//   { npc: id }    tokoh yang harus diajak bicara
//   { zona: id }   daerah pemicu adegan
//   { keluar: 1 }  jalan keluar peta (ke peta dunia / berlayar)
// Setiap sasaran membawa nama pendek untuk panah di tepi layar.

function diTujuan(mapId, f) {
  const t = f.tahap;
  switch (mapId) {
    case 'bengkel':
      return t === 'ikan' && !f.galih ? { npc: 'galih', nama: 'Empu Galih' } : null;
    case 'kalisari':
      if (t === 'serangan') return { zona: 'dermaga', nama: 'Dermaga' };
      if (t === 'abu') return { spot: 'perahu', nama: 'Perahu Bapak' };
      return null;
    case 'markas':
      if (t === 'tempa') return { spot: 'tungku', nama: 'Tungku Empu Galih' };
      if (t !== 'sela') return null;
      if (!f.selaAman) return { spot: 'prasasti', nama: 'Prasasti' };
      if (!f.istirahatSela) return { spot: 'barak', nama: 'Barak' };
      if (!f.kapal) return { zona: 'kapalDatang', nama: 'Dermaga' };
      return null;
    case 'rempah':
      return f.rempahSelesai ? null : { spot: 'gudang', nama: 'Gudang Syahbandar' };
    case 'pura':
      return f.puraSelesai ? null : { spot: 'gerbang', nama: 'Pura Tirta' };
    case 'padang':
      return f.padangSelesai ? null : { zona: 'medan', nama: 'Rombongan Saunggalih' };
    case 'kawah':
      return f.tamat ? null : { spot: 'puncak', nama: 'Puncak kawah' };
  }
  return null;
}

export function sasaranPeta(mapId, f) {
  if (!f.tahap || f.tahap === 'tamat') return null;
  const s = diTujuan(mapId, f);
  if (s) return s;
  // Bukan tempat tujuan (atau urusan di sini sudah beres): tunjukkan jalan keluar.
  // Di Kalisari yang sudah punya kapal, lebih cepat langsung berlayar dari dermaga.
  if (mapId === 'kalisari' && f.kapal) return { spot: 'kapal', nama: 'Kapal di dermaga' };
  return { keluar: 1, nama: f.kapal && ['markas', 'rempah', 'pura'].includes(mapId) ? 'Berlayar' : 'Keluar' };
}
