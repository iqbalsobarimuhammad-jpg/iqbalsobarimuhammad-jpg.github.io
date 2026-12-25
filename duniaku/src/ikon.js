const G = 'fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"';
const I = {
  main: '<path fill="currentColor" d="M7 4.6c0-1.2 1.3-2 2.3-1.3l10 6.9a1.6 1.6 0 0 1 0 2.6l-10 6.9A1.5 1.5 0 0 1 7 18.4z" transform="translate(-1 .5)"/>',
  kembali: `<path ${G} d="M14.5 5 7.5 12l7 7"/>`, tutup: `<path ${G} d="m6 6 12 12M18 6 6 18"/>`,
  urung: `<path ${G} d="M8 5 4 9l4 4M4.5 9H14a5.5 5.5 0 0 1 0 11h-4"/>`, ulang: `<path ${G} d="m16 5 4 4-4 4M19.500 9H10a5.500 5.500 0 0 0 0 11h4"/>`,
  taruh: `<path ${G} d="m12 3 8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9"/>`,
  hapus: `<path ${G} d="m8 20-4.500-4.500a1.500 1.500 0 0 1 0-2.100l9.400-9.400a1.500 1.500 0 0 1 2.100 0l5 5a1.500 1.500 0 0 1 0 2.100L11.500 20zM20 20H8M9 8l7 7"/>`,
  warna: `<path ${G} d="M14 4.500 19.500 10l-7 7L7 11.500zM7 11.500 4.500 14c-1.500 1.500.5 3-1 6 3 0 5 .5 6.500-1L12.500 17"/>`,
  putar: `<path ${G} d="M20 5v5h-5M19.500 10A8 8 0 1 0 20 14.500"/>`,
  kotak: `<path ${G} d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M9 9h6v6H9z"/>`,
  naik: `<path ${G} d="M12 19V5M6 11l6-6 6 6"/>`, turun: `<path ${G} d="M12 5v14M6 13l6 6 6-6"/>`,
  jeda: '<rect x="6" y="5" width="4.500" height="14" rx="1.500" fill="currentColor"/><rect x="13.500" y="5" width="4.500" height="14" rx="1.500" fill="currentColor"/>',
  atur: `<path ${G} d="M4 7h9M18 7h2M4 17h2M11 17h9"/><circle cx="15.500" cy="7" r="2.500" ${G}/><circle cx="8.500" cy="17" r="2.500" ${G}/>`,
  tambah: `<path ${G} stroke-width="3.200" d="M12 5v14M5 12h14"/>`, suara: `<path ${G} d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9a4.500 4.500 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11"/>`,
  bisu: `<path ${G} d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>`,
  ubah: `<path ${G} d="m4 20 1-4.500L16 4.500a2 2 0 0 1 2.800 0l.700.700a2 2 0 0 1 0 2.800L8.500 19z"/>`,
  lain: '<circle cx="5.500" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="18.500" cy="12" r="2" fill="currentColor"/>',
  kode: `<path ${G} d="M9 4h9a2 2 0 0 1 2 2v9M4 10a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/>`,
  jam: `<circle cx="12" cy="13" r="8" ${G}/><path ${G} d="M12 9v4l3 2M9.500 2.500h5"/>`, pesan: `<path ${G} d="M5 4h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM8 9h8M8 12h5"/>`,
  aturan: `<path ${G} d="M13 3 5 14h6l-1 7 8-11h-6z"/>`, acak: `<path ${G} d="M3 7h3.500c5 0 6 10 11 10H21M3 17h3.500c1.500 0 2.600-.9 3.500-2.200M21 7h-3.500c-1.500 0-2.600.9-3.500 2.200M18.500 4.500 21 7l-2.500 2.500M18.500 14.500 21 17l-2.500 2.500"/>`,
  orang: `<circle cx="12" cy="7.500" r="4" ${G}/><path ${G} d="M4.500 20.500c.500-4.500 3.500-6.500 7.500-6.500s7 2 7.500 6.500"/>`, kurang: `<path ${G} stroke-width="3.200" d="M5 12h14"/>`, cek: `<path ${G} stroke-width="3.200" d="m5 12.500 4.500 4.500L19 7.500"/>`,
  koin: '<circle cx="12" cy="12" r="9" fill="#ffc400"/><circle cx="12" cy="12" r="6.200" fill="#ffe27a"/><rect x="10.800" y="8.500" width="2.400" height="7" rx="1" fill="#d99a00"/>',
  bareng: `<circle cx="8.500" cy="8" r="3.500" ${G}/><path ${G} d="M2.500 19.500c.300-3.800 2.500-5.500 6-5.500s5.700 1.700 6 5.500M15.500 4.800a3.500 3.500 0 0 1 0 6.400M17.500 14.300c2.400.700 3.700 2.400 4 5.200"/>`,
  awan: `<path ${G} d="M7 18.500a4.500 4.500 0 0 1-.6-8.960 6 6 0 0 1 11.500 1.500A3.800 3.800 0 0 1 17.500 18.500z"/>`,
  bagikan: `<circle cx="6" cy="12" r="2.6" ${G}/><circle cx="17.500" cy="5.500" r="2.600" ${G}/><circle cx="17.500" cy="18.500" r="2.600" ${G}/><path ${G} d="m8.400 10.700 6.700-3.900M8.400 13.300l6.700 3.900"/>`,
  lompat: `<path ${G} stroke-width="3.200" d="m5 13 7-7 7 7M5 19l7-7 7 7"/>`,
};
export const ikon = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
export const pasangIkon = (akar = document) => akar.querySelectorAll('[data-ikon]').forEach((e) => { e.insertAdjacentHTML('afterbegin', ikon(e.dataset.ikon)); e.removeAttribute('data-ikon'); });
