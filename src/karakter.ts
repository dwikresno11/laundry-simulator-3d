/** Tokoh pemain yang bisa dipilih di awal permainan. Hanya tampilan dan cerita, tanpa pengaruh ke angka. */

export interface GayaTokoh {
  baju: number;
  celana: number;
  kulit: number;
  rambut: number;
  hijab?: number;
  topi?: number;
  celemek?: number;
  /** Rambut sebahu di belakang kepala. */
  rambutPanjang?: boolean;
}

export interface Karakter {
  id: string;
  nama: string;
  /** Pekerjaan sebelum kena PHK. */
  asal: string;
  /** Lama bekerja di tempat lama. */
  lama: string;
  kutipan: string;
  gaya: GayaTokoh;
}

const NAVY = 0x1e3a5f;

export const KARAKTER: Karakter[] = [
  {
    id: 'budi',
    nama: 'Budi',
    asal: 'staf gudang pabrik tekstil',
    lama: 'delapan tahun',
    kutipan: 'Delapan tahun melipat kain orang lain. Sekarang giliran kain sendiri.',
    gaya: { baju: 0xf3e4c5, celana: 0x3b4a6b, kulit: 0xd8a879, rambut: 0x2a1d15, celemek: NAVY },
  },
  {
    id: 'sari',
    nama: 'Sari',
    asal: 'admin kantor ekspedisi',
    lama: 'lima tahun',
    kutipan: 'Biasa mengatur ribuan paket. Mengatur cucian pasti bisa.',
    gaya: { baju: 0xd9826b, celana: 0x2f3640, kulit: 0xf1c9a5, rambut: 0x3b2a20, rambutPanjang: true, celemek: NAVY },
  },
  {
    id: 'rina',
    nama: 'Rina',
    asal: 'teller bank cabang',
    lama: 'enam tahun',
    kutipan: 'Hitung uang orang sudah biasa. Waktunya menghitung uang sendiri.',
    gaya: { baju: 0x5f8f7a, celana: 0x2f3640, kulit: 0xd8a879, rambut: 0x161616, hijab: 0xe8d6b5, celemek: NAVY },
  },
  {
    id: 'agus',
    nama: 'Agus',
    asal: 'kurir perusahaan rintisan',
    lama: 'tiga tahun',
    kutipan: 'Startup-nya tutup, motornya masih ada. Antar-jemput cucian, siap!',
    gaya: { baju: 0x3f7d4e, celana: 0x23262b, kulit: 0xc18e62, rambut: 0x161616, topi: 0xd9a53b, celemek: NAVY },
  },
  {
    id: 'dewi',
    nama: 'Dewi',
    asal: 'pramuniaga pusat perbelanjaan',
    lama: 'tujuh tahun',
    kutipan: 'Senyum ke pelanggan itu keahlianku. Tinggal cari tokonya.',
    gaya: { baju: 0x8a4b7a, celana: 0x3b4a6b, kulit: 0x9a6a45, rambut: 0x2a1d15, rambutPanjang: true, celemek: NAVY },
  },
  {
    id: 'joko',
    nama: 'Pak Joko',
    asal: 'satpam kompleks pabrik',
    lama: 'lima belas tahun',
    kutipan: 'Lima belas tahun jaga gerbang. Sekarang jaga usaha sendiri.',
    gaya: { baju: 0x4d6fa8, celana: 0x2f3640, kulit: 0xc18e62, rambut: 0x9a958c, celemek: NAVY },
  },
];

export function karakterDari(id: string | undefined): Karakter {
  return KARAKTER.find((k) => k.id === id) ?? KARAKTER[0];
}
