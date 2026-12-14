import { TAHAP } from './tipe';
import type { Cabang, Cuaca, Deposito, IdPermintaan, JejakJam, RakJemur, Kesulitan, HasilAksi, Investasi, Investor, IdAcara, JenisAset, JenisMesin, Kendaraan, PesanChat, Komplain, Kontrak, LaporanHari, Mesin, PaketPromosi, Pemasok, PeranStaf, Pesanan, PilihanKomplain, SifatStaf, SimulasiState, StatCabang, TargetHarian, Waralaba } from './tipe';

export const HARGA_MESIN: Record<JenisMesin, number> = { cuci: 1800000, kering: 1500000, setrika: 900000 };
export const NAMA_MESIN: Record<JenisMesin, string> = {
  cuci: 'Mesin cuci',
  kering: 'Pengering',
  setrika: 'Setrika dan lipat',
};
export const IKON_MESIN: Record<JenisMesin, string> = {
  cuci: 'mesin-cuci',
  kering: 'pengering',
  setrika: 'setrika',
};
export const HARGA_DETERJEN = 250000;
export const HARGA_PARFUM = 400000;
export const HARGA_REKRUT = 500000;
export const BIAYA_PERBAIKAN = 150000;
export const BIAYA_NAIK_LEVEL = 800000;
export const MENIT_BUKA = 840;
export const JAM_BUKA = '07.00';
export const JAM_TUTUP = '21.00';
export const TARIF_LISTRIK: Record<JenisMesin, number> = { cuci: 18, kering: 35, setrika: 12 };
export const TARIF_AIR = 20;
export const TARIF_SIAGA = 2;
export const MENIT_PER_KG: Record<JenisMesin, number> = { cuci: 4, kering: 2.5, setrika: 1.5 };
export const MENIT_NODA = 5;
export const MENIT_NODA_DETERJEN = 2;

export function durasiTeks(menit: number): string {
  const n = Math.max(0, Math.round(menit));
  if (n < 60) return `${n} menit`;
  const jam = Math.floor(n / 60);
  const sisa = n % 60;
  return sisa > 0 ? `${jam} jam ${sisa} menit` : `${jam} jam`;
}
export const SEWA_PER_MENIT = 185;
export const GAJI_HARIAN = 350000;
export const BUNGA_HARIAN = 0.0005;
export const BATAS_BAGI_HASIL = 2;
export const MAKS_PINJAMAN = 20000000;
export const PAKET_PINJAMAN = [2000000, 5000000, 10000000];
export const PAKET_BAYAR = [500000, 1000000];
export const PELUANG_DASAR = 0.008;
export const PELUANG_REPUTASI = 0.055;
export const NAIK_REPUTASI = 0.75;

export function peluangPelanggan(s: SimulasiState): number {
  const dasar = PELUANG_DASAR + PELUANG_REPUTASI * Math.pow(s.reputasi / 100, 2)
    + (s.promosiSisa > 0 ? s.promosiTingkat : 0);
  const cuaca = s.cuaca === 'hujan' ? FAKTOR_HUJAN : 1;
  const saingan = s.acara?.id === 'saingan' ? FAKTOR_SAINGAN : 1;
  const lokasi = infoLokasi(s.lokasi ?? 'pusat').ramai;
  const besar = kalender(hari(s.menit)).besar?.ramai ?? 1;
  const viral = (s.viral ?? 0) > 0 ? FAKTOR_VIRAL : 1;
  const banjir = s.banjir && s.banjir.lokasi === s.lokasi ? 0 : 1;
  return dasar * cuaca * saingan * lokasi * besar * viral * faktorHarga(s) * faktorSaingan(s) * faktorKawasan(s)
    * faktorMedsos(s) * faktorOnline(s) * banjir * faktorKota(s) * ((s.tenar ?? 0) > 0 ? FAKTOR_TENAR : 1);
}

/* ---------- Fitur lanjutan: cuaca, acara, staf, dekorasi, servis, ulasan, langganan, target ---------- */

export const FAKTOR_HUJAN = 1.35;
export const FAKTOR_SAINGAN = 0.65;
export const FAKTOR_KERING_HUJAN = 1.2;
export const NAMA_CUACA: Record<Cuaca, string> = { cerah: 'Cerah', mendung: 'Mendung', hujan: 'Hujan' };
export const NAMA_ACARA: Record<IdAcara, string> = {
  padam: 'Listrik padam',
  inspeksi: 'Inspeksi dinas kebersihan',
  saingan: 'Laundry saingan buka',
};
export const DURASI_PADAM = 60;
export const DURASI_SAINGAN = MENIT_BUKA * 3;
export const DENDA_INSPEKSI = 250000;

export const HARGA_KOPI = 25000;
export const TAMBAH_KOPI = 35;
export const BATAS_LELAH = 25;
export const NAMA_PERAN: Record<PeranStaf, string> = { laundry: 'Staf laundry', antar: 'Staf antar', kasir: 'Staf kasir' };

export function levelStaf(xp: number): number {
  return Math.min(5, 1 + Math.floor(xp / 15));
}

export const DEKORASI = [
  { id: 'tanaman', nama: 'Tanaman hias', harga: 300000, nyaman: 5, ket: 'Ruang tunggu lebih segar.' },
  { id: 'kursi', nama: 'Kursi empuk', harga: 800000, nyaman: 10, ket: 'Bantal empuk di bangku tunggu.' },
  { id: 'tv', nama: 'TV ruang tunggu', harga: 1500000, nyaman: 15, ket: 'Pelanggan betah menunggu.' },
  { id: 'ac', nama: 'AC', harga: 2500000, nyaman: 20, ket: 'Paling nyaman, tapi listrik +8 per menit.' },
];
export const LISTRIK_AC = 8;

export function kenyamanan(s: SimulasiState): number {
  return DEKORASI.filter((d) => s.dekorasi.includes(d.id)).reduce((a, d) => a + d.nyaman, 0) + (s.kucing ? NYAMAN_KUCING : 0);
}

/** Menit tambahan kesabaran pelanggan yang menunggu di toko. */
export function tambahanSabar(s: SimulasiState): number {
  return Math.min(40, Math.round(kenyamanan(s) * 0.8));
}

/** Biaya servis mesin yang sudah aus total (kondisi 0 persen), dikali level mesin. */
export const BIAYA_SERVIS = 150000;
/** Menit kerja sampai kondisi mesin 0 persen, sekitar dua hari kerja penuh. */
export const AUS_PENUH = 1500;

export function kondisiMesin(m: Mesin): number {
  return Math.max(0, Math.round(100 - ((m.aus ?? 0) / AUS_PENUH) * 100));
}

export function peluangRusak(m: Mesin): number {
  return 0.00015 + 0.0006 * Math.min(1.5, (m.aus ?? 0) / AUS_PENUH);
}

/** Biaya servis sebanding dengan persentase keausan: aus 30 persen berarti 30 persen dari biaya penuh. */
export function biayaServis(m: Mesin): number {
  const aus = (100 - kondisiMesin(m)) / 100;
  return Math.max(5000, Math.round((BIAYA_SERVIS * m.level * aus) / 1000) * 1000);
}

export const KG_MEMBER = 20;
export const HARGA_MEMBER = Math.round((KG_MEMBER * 45000 * 0.85) / 1000) * 1000;

export function bisaMember(p: { kunjungan: number; puas: number; memberKg: number }): boolean {
  return p.kunjungan >= 3 && p.puas >= 4 && p.memberKg <= 0;
}

export function rataBintang(s: SimulasiState): number | null {
  return s.bintangJumlah > 0 ? s.bintangTotal / s.bintangJumlah : null;
}

export function progresTarget(s: SimulasiState): { nilai: number; target: number; selesai: boolean } | null {
  const t = s.target;
  if (!t) return null;
  if (t.jenis === 'selesai') return { nilai: s.selesaiHari, target: t.angka, selesai: s.selesaiHari >= t.angka };
  if (t.jenis === 'tanpa-telat') {
    return { nilai: s.selesaiHari, target: t.angka, selesai: s.telatHari === 0 && s.selesaiHari >= t.angka };
  }
  if (t.jenis === 'bintang') {
    const rata = s.bintangHariJumlah > 0 ? s.bintangHari / s.bintangHariJumlah : 0;
    return { nilai: Math.round(rata * 10) / 10, target: t.angka, selesai: s.bintangHariJumlah >= 3 && rata >= t.angka };
  }
  return { nilai: Math.round(s.masukHari), target: t.angka, selesai: s.masukHari >= t.angka };
}

export const PAKET_PROMOSI: PaketPromosi[] = [
  { id: 'brosur', nama: 'Brosur', biaya: 150000, durasi: 240, tambah: 0.01 },
  { id: 'iklan', nama: 'Iklan online', biaya: 450000, durasi: 480, tambah: 0.025 },
  { id: 'diskon', nama: 'Diskon pembuka', biaya: 800000, durasi: 240, tambah: 0.04 },
];
export const MAKS_RUANGAN = 4;
export const MESIN_PER_RUANGAN = 3;
export const BIAYA_UPGRADE_RUANGAN = 1500000;

export function kapasitasRuangan(s: SimulasiState): number {
  return s.ruangan * MESIN_PER_RUANGAN;
}

export function kapasitasJenis(s: SimulasiState): number {
  return s.ruangan;
}

export function jumlahJenis(s: SimulasiState, jenis: JenisMesin): number {
  return s.mesin.filter((m) => m.jenis === jenis).length;
}

export function biayaUpgradeRuangan(s: SimulasiState): number {
  return Math.round(BIAYA_UPGRADE_RUANGAN * s.ruangan * faktorMewah(s.lokasi));
}

export const BONUS_LEVEL_DASAR = 250000;

/** Jumlah pesanan selesai untuk mencapai level l: 0, 8, 24, 48, 80, 120. */
export function ambangLevel(l: number): number {
  return 4 * (l - 1) * l;
}

/** Bonus kas saat naik level, membesar kuadratik: level 2 dapat 1 juta, level 3 2,25 juta. */
export function bonusLevel(l: number): number {
  return BONUS_LEVEL_DASAR * l * l;
}

export function level(s: SimulasiState): number {
  let l = 1;
  while (s.selesai >= ambangLevel(l + 1)) l += 1;
  return l;
}

/** Progres ke level berikutnya, 0 sampai 1. */
export function xp(s: SimulasiState): number {
  const a = ambangLevel(level(s));
  const b = ambangLevel(level(s) + 1);
  return (s.selesai - a) / (b - a);
}

export function progresLevel(s: SimulasiState): { sudah: number; butuh: number } {
  const a = ambangLevel(level(s));
  const b = ambangLevel(level(s) + 1);
  return { sudah: s.selesai - a, butuh: b - a };
}

/** Bonus kenaikan level dibayar sekali per level, termasuk bila beberapa level naik sekaligus. */
function cekNaikLevel(s: SimulasiState): void {
  const l = level(s);
  while ((s.levelBonus ?? 1) < l) {
    const baru = (s.levelBonus ?? 1) + 1;
    s.levelBonus = baru;
    const hadiah = bonusLevel(baru);
    s.uang += hadiah;
    catatMasuk(s, hadiah);
    catat(s, `Naik level ${baru}. Bonus Rp ${hadiah.toLocaleString('id-ID')} masuk kas.`);
  }
}

/** Ikon garis untuk tiap pencapaian. */
export type IkonLencana =
  | 'keranjang' | 'tumpukan' | 'piala' | 'bintang' | 'hati' | 'orang' | 'tim' | 'motor' | 'kasir'
  | 'mesin' | 'gerigi' | 'kartu' | 'sofa' | 'dompet' | 'koin' | 'toko' | 'gedung' | 'mahkota'
  | 'parfum' | 'ruangan' | 'pedang' | 'kontrak' | 'bendera' | 'buku' | 'tangan' | 'roket';

export const LENCANA: Array<{ id: string; nama: string; ikon: IkonLencana; hadiah: number; cek: (s: SimulasiState) => boolean }> = [
  { id: 'pertama', ikon: 'keranjang', hadiah: 150000, nama: 'Pesanan pertama', cek: (s) => s.selesai >= 1 },
  { id: 'sepuluh', ikon: 'keranjang', hadiah: 500000, nama: '10 pesanan', cek: (s) => s.selesai >= 10 },
  { id: 'lima-puluh', ikon: 'tumpukan', hadiah: 1000000, nama: '50 pesanan', cek: (s) => s.selesai >= 50 },
  { id: 'seratus', ikon: 'tumpukan', hadiah: 2000000, nama: '100 pesanan', cek: (s) => s.selesai >= 100 },
  { id: 'lima-ratus', ikon: 'piala', hadiah: 5000000, nama: '500 pesanan', cek: (s) => s.selesai >= 500 },
  { id: 'seribu', ikon: 'piala', hadiah: 10000000, nama: '1.000 pesanan', cek: (s) => s.selesai >= 1000 },
  { id: 'reputasi', ikon: 'hati', hadiah: 750000, nama: 'Reputasi 80', cek: (s) => s.reputasi >= 80 },
  { id: 'reputasi-95', ikon: 'hati', hadiah: 2500000, nama: 'Reputasi 95', cek: (s) => s.reputasi >= 95 },
  { id: 'bintang', ikon: 'bintang', hadiah: 900000, nama: 'Rata-rata 4,5 bintang', cek: (s) => s.bintangJumlah >= 10 && s.bintangTotal / s.bintangJumlah >= 4.5 },
  { id: 'ulasan-100', ikon: 'bintang', hadiah: 1500000, nama: '100 ulasan', cek: (s) => s.bintangJumlah >= 100 },
  { id: 'level-5', ikon: 'roket', hadiah: 1000000, nama: 'Level 5', cek: (s) => level(s) >= 5 },
  { id: 'level-10', ikon: 'roket', hadiah: 3000000, nama: 'Level 10', cek: (s) => level(s) >= 10 },
  { id: 'level-15', ikon: 'roket', hadiah: 6000000, nama: 'Level 15', cek: (s) => level(s) >= 15 },
  { id: 'staf', ikon: 'orang', hadiah: 300000, nama: 'Punya staf laundry', cek: (s) => s.stafLaundry > 0 },
  { id: 'kurir', ikon: 'motor', hadiah: 300000, nama: 'Punya staf antar', cek: (s) => s.stafAntar > 0 },
  { id: 'kasir', ikon: 'kasir', hadiah: 400000, nama: 'Punya staf kasir', cek: (s) => (s.stafKasir ?? 0) > 0 },
  { id: 'tim-10', ikon: 'tim', hadiah: 2000000, nama: '10 staf', cek: (s) => totalStafSemua(s) >= 10 },
  { id: 'mesin', ikon: 'mesin', hadiah: 600000, nama: '5 mesin', cek: (s) => s.mesin.length >= 5 },
  { id: 'mesin-maks', ikon: 'gerigi', hadiah: 1200000, nama: 'Mesin level 3', cek: (s) => s.mesin.some((m) => m.level >= 3) },
  { id: 'ruangan-maks', ikon: 'ruangan', hadiah: 2000000, nama: 'Ruangan maksimal', cek: (s) => s.ruangan >= MAKS_RUANGAN },
  { id: 'parfum-maks', ikon: 'parfum', hadiah: 800000, nama: 'Parfum maksimal', cek: (s) => s.parfum >= 3 },
  { id: 'member', ikon: 'kartu', hadiah: 800000, nama: 'Punya member', cek: (s) => s.langganan.some((p) => p.memberKg > 0) },
  { id: 'nyaman', ikon: 'sofa', hadiah: 500000, nama: 'Ruang tunggu nyaman', cek: (s) => s.dekorasi.length >= 2 },
  { id: 'dekorasi-semua', ikon: 'sofa', hadiah: 1500000, nama: 'Semua dekorasi', cek: (s) => DEKORASI.every((d) => s.dekorasi.includes(d.id)) },
  { id: 'bebas-utang', ikon: 'dompet', hadiah: 700000, nama: 'Bebas utang', cek: (s) => s.utang === 0 && s.pinjaman === 0 && s.selesai >= 3 },
  { id: 'kas-10', ikon: 'koin', hadiah: 1000000, nama: 'Kas Rp 10 juta', cek: (s) => s.uang >= 10000000 },
  { id: 'kas-50', ikon: 'koin', hadiah: 3000000, nama: 'Kas Rp 50 juta', cek: (s) => s.uang >= 50000000 },
  { id: 'kas-100', ikon: 'koin', hadiah: 6000000, nama: 'Kas Rp 100 juta', cek: (s) => s.uang >= 100000000 },
  { id: 'teman', ikon: 'tangan', hadiah: 1000000, nama: 'Cerita pelanggan tamat', cek: (s) => Object.values(s.tokohKunjungan ?? {}).some((k) => k >= 4) },
  { id: 'kontrak', ikon: 'kontrak', hadiah: 1500000, nama: 'Kontrak B2B tuntas', cek: (s) => (s.kontrakSelesai ?? 0) >= 1 },
  { id: 'saingan', ikon: 'pedang', hadiah: 2000000, nama: 'Kalahkan saingan', cek: (s) => (s.sainganKalah ?? 0) >= 1 },
  { id: 'cabang', ikon: 'toko', hadiah: 1500000, nama: 'Buka cabang', cek: (s) => (s.cabang?.length ?? 1) >= 2 },
  { id: 'jaringan', ikon: 'gedung', hadiah: 3000000, nama: '4 cabang', cek: (s) => (s.cabang?.length ?? 1) >= 4 },
  { id: 'waralaba', ikon: 'bendera', hadiah: 4000000, nama: 'Waralaba pertama', cek: (s) => (s.waralabaTotal ?? 0) >= 1 },
  { id: 'tamat', ikon: 'buku', hadiah: 5000000, nama: 'Cerita tamat', cek: (s) => (s.misi ?? 0) >= MISI.length },
  { id: 'raja', ikon: 'mahkota', hadiah: 5000000, nama: 'Raja laundry kota', cek: (s) => (s.cabang?.length ?? 1) >= LOKASI.length },
];

/** Pencapaian diurutkan: siap diklaim di depan, lalu yang belum tercapai, yang sudah diklaim paling belakang. */
export function urutanLencana(s: SimulasiState): typeof LENCANA {
  const nilai = (l: (typeof LENCANA)[number]) => ((s.lencanaDiambil ?? []).includes(l.id) ? 2 : l.cek(s) ? 0 : 1);
  return LENCANA.map((l, i) => ({ l, i })).sort((a, b) => nilai(a.l) - nilai(b.l) || a.i - b.i).map((x) => x.l);
}

/* ---------- Cabang dan jumlah staf ---------- */

export type Distrik = 'ruko' | 'rumah' | 'kampus' | 'gedung' | 'apartemen' | 'stasiun' | 'pasar' | 'taman';
export interface Lokasi {
  id: string;
  nama: string;
  harga: number;
  minLevel: number;
  ramai: number;
  antar: number;
  distrik: Distrik;
  blok: readonly [number, number];
  petak: number;
  ket: string;
  /** Kota tempat lahan ini berada. */
  kota: string;
}

/** Lokasi bangunan di kota awal. Tiap lokasi punya keramaian dan kebiasaan pelanggan sendiri. */
const LOKASI_ASRI_DASAR = [
  { id: 'pusat', nama: 'Pusat kota', harga: 0, minLevel: 1, ramai: 1, antar: 0.45, distrik: 'ruko', blok: [0, 0], petak: 0, ket: 'Toko pertama.' },
  { id: 'pinggiran', nama: 'Pinggiran kota', harga: 5000000, minLevel: 2, ramai: 0.8, antar: 0.6, distrik: 'rumah', blok: [-2, -2], petak: 0, ket: 'Sepi tapi murah. Cocok untuk cabang pertama.' },
  { id: 'jalan-raya', nama: 'Ruko jalan raya', harga: 8000000, minLevel: 3, ramai: 1, antar: 0.45, distrik: 'ruko', blok: [1, 0], petak: 3, ket: 'Ruko di jalan utama, banyak yang lewat.' },
  { id: 'kampus', nama: 'Dekat kampus', harga: 12000000, minLevel: 4, ramai: 1.2, antar: 0.25, distrik: 'kampus', blok: [-2, -1], petak: 1, ket: 'Ramai mahasiswa, jarang minta diantar.' },
  { id: 'kantor', nama: 'Kawasan kantor', harga: 16000000, minLevel: 5, ramai: 1.1, antar: 0.6, distrik: 'gedung', blok: [1, -1], petak: 2, ket: 'Pekerja kantor sibuk, banyak yang minta diantar.' },
  { id: 'sawah', nama: 'Dekat sawah', harga: 14000000, minLevel: 6, ramai: 0.85, antar: 0.7, distrik: 'rumah', blok: [1, -2], petak: 1, ket: 'Warga desa di tepi sawah. Banyak cucian kerja, kebanyakan minta diantar.' },
  { id: 'gor', nama: 'Dekat GOR', harga: 18000000, minLevel: 7, ramai: 1.15, antar: 0.35, distrik: 'ruko', blok: [-1, -2], petak: 3, ket: 'Seragam olahraga dan handuk dari kompleks olahraga.' },
  { id: 'perumahan', nama: 'Perumahan', harga: 20000000, minLevel: 7, ramai: 0.9, antar: 0.75, distrik: 'rumah', blok: [1, 2], petak: 2, ket: 'Kebanyakan minta diantar.' },
  { id: 'apartemen', nama: 'Apartemen', harga: 24000000, minLevel: 8, ramai: 1.15, antar: 0.55, distrik: 'apartemen', blok: [-1, 2], petak: 1, ket: 'Penghuni padat, separuh minta diantar.' },
  { id: 'sekolah', nama: 'Dekat sekolah', harga: 22000000, minLevel: 9, ramai: 1.1, antar: 0.5, distrik: 'rumah', blok: [-1, 0], petak: 1, ket: 'Orang tua murid mencucikan seragam sekolah.' },
  { id: 'stasiun', nama: 'Dekat stasiun', harga: 28000000, minLevel: 9, ramai: 1.3, antar: 0.3, distrik: 'stasiun', blok: [-2, 1], petak: 3, ket: 'Arus orang tidak pernah putus.' },
  { id: 'pasar', nama: 'Dekat pasar', harga: 32000000, minLevel: 10, ramai: 1.4, antar: 0.35, distrik: 'pasar', blok: [2, -1], petak: 0, ket: 'Paling ramai.' },
  { id: 'danau', nama: 'Tepi danau', harga: 36000000, minLevel: 11, ramai: 1.35, antar: 0.4, distrik: 'taman', blok: [2, 0], petak: 3, ket: 'Wisatawan dan pelari di tepi danau.' },
  { id: 'taman', nama: 'Taman kota', harga: 40000000, minLevel: 12, ramai: 1.5, antar: 0.2, distrik: 'taman', blok: [2, 1], petak: 1, ket: 'Kawasan wisata, ramai pengunjung.' },
  { id: 'bandara', nama: 'Dekat bandara', harga: 45000000, minLevel: 13, ramai: 1.45, antar: 0.25, distrik: 'gedung', blok: [0, 2], petak: 2, ket: 'Pelancong butuh cucian kilat sebelum terbang.' },
  { id: 'perumahan-baru', nama: 'Perumahan baru', harga: 50000000, minLevel: 14, ramai: 1.2, antar: 0.8, distrik: 'rumah', blok: [-2, 2], petak: 2, ket: 'Kompleks elite, hampir semua minta diantar.' },
  { id: 'alun', nama: 'Sisi alun-alun', harga: 60000000, minLevel: 15, ramai: 1.6, antar: 0.3, distrik: 'ruko', blok: [-1, 1], petak: 1, ket: 'Lokasi paling bergengsi di jantung kota.' },
] as const;

/** Kota yang bisa dibuka: syarat level dan nilai usaha. Di kota mewah harga, sewa, gaji, dan pendapatan berlipat. */
export const KOTA = [
  { id: 'asri', nama: 'Kota Asri', pendek: 'Asri', minLevel: 1, minAset: 0, izin: 0, faktor: 1, ket: 'Kota awal yang hijau dan ramah.' },
  { id: 'permata', nama: 'Kota Permata', pendek: 'Permata', minLevel: 15, minAset: 300_000_000, izin: 50_000_000, faktor: 2, ket: 'Kota metropolitan: gedung kaca, marina, dan pelanggan berduit. Harga, sewa, gaji, dan pendapatan dua kali lipat.' },
  { id: 'mahkota', nama: 'Kota Mahkota', pendek: 'Mahkota', minLevel: 22, minAset: 1_500_000_000, izin: 250_000_000, faktor: 3.5, ket: 'Kota termewah: menara emas, kapal pesiar, dan butik kelas dunia. Semuanya 3,5 kali lipat.' },
  { id: 'orbit', nama: 'Stasiun Orbit Nusantara', pendek: 'Orbit', minLevel: 30, minAset: 10_000_000_000, izin: 2_000_000_000, faktor: 6, ket: 'Laundry tanpa gravitasi di orbit Bumi. Pelanggan astronot dan wisatawan antariksa, semuanya 6 kali lipat. Terbuka setelah cerita tamat.' },
] as const;
export type InfoKota = (typeof KOTA)[number];

const NAMA_MEWAH: Record<string, [string, string]> = {
  pusat: ['Boulevard', 'Jalan protokol berderet butik dan kafe.'],
  pinggiran: ['Kompleks villa', 'Villa berhalaman luas di pinggir kota.'],
  'jalan-raya': ['Ruko premium', 'Ruko kaca di jalan utama.'],
  kampus: ['Kampus internasional', 'Mahasiswa asing dengan jas almamater mahal.'],
  kantor: ['Distrik finansial', 'Bankir dan eksekutif, kemeja harus licin.'],
  sawah: ['Lapangan golf', 'Seragam golf dan handuk klub.'],
  gor: ['Arena olahraga', 'Atlet profesional dan klub kebugaran.'],
  perumahan: ['Perumahan elite', 'Rumah besar, hampir semua minta diantar.'],
  apartemen: ['Apartemen mewah', 'Penthouse dengan layanan antar-jemput.'],
  sekolah: ['Sekolah internasional', 'Seragam berlogo dan jas sekolah.'],
  stasiun: ['Stasiun MRT', 'Komuter berdasi lalu-lalang tiap jam.'],
  pasar: ['Pasar gourmet', 'Chef dan pemilik restoran mencucikan celemek.'],
  danau: ['Tepi marina', 'Pemilik kapal pesiar dan kru marina.'],
  taman: ['Taman kota', 'Wisatawan berbelanja dan berfoto.'],
  bandara: ['Bandara internasional', 'Pelancong bisnis butuh layanan kilat.'],
  'perumahan-baru': ['Kawasan resor', 'Resor dan vila sewa dengan linen premium.'],
  alun: ['Plaza utama', 'Alamat paling bergengsi di kota.'],
};

const NAMA_ORBIT: Record<string, [string, string]> = {
  pusat: ['Modul inti', 'Jantung stasiun, semua astronot lewat sini.'],
  pinggiran: ['Kabin kru', 'Seragam kru dinas panjang.'],
  'jalan-raya': ['Koridor utama', 'Lorong ramai antar modul.'],
  kampus: ['Lab riset', 'Jas lab ilmuwan antariksa.'],
  kantor: ['Pusat kendali', 'Operator misi berseragam rapi.'],
  sawah: ['Kebun hidroponik', 'Celemek petani antariksa.'],
  gor: ['Gimnasium nol-G', 'Baju olahraga astronot.'],
  perumahan: ['Habitat keluarga', 'Keluarga pertama di orbit.'],
  apartemen: ['Kabin wisata', 'Wisatawan antariksa berbaju mewah.'],
  sekolah: ['Akademi antariksa', 'Seragam taruna astronot.'],
  stasiun: ['Dok shuttle', 'Penumpang shuttle dari Bumi.'],
  pasar: ['Pasar orbit', 'Pedagang antarplanet.'],
  danau: ['Jendela Bumi', 'Ruang pandang menghadap Bumi.'],
  taman: ['Taman bintang', 'Wisatawan berfoto dengan galaksi.'],
  bandara: ['Gerbang roket', 'Pilot dan kru roket.'],
  'perumahan-baru': ['Hotel antariksa', 'Seprai hotel termahal di jagat.'],
  alun: ['Kubah observatorium', 'Alamat paling tinggi di semesta.'],
};

/** Semua lahan di semua kota. Lahan kota mewah memakai tata letak yang sama dengan harga berlipat. */
export const LOKASI: Lokasi[] = [
  ...LOKASI_ASRI_DASAR.map((l) => ({ ...l, kota: 'asri' })),
  ...KOTA.filter((k) => k.id !== 'asri').flatMap((k) => LOKASI_ASRI_DASAR.map((l) => ({
    ...l,
    id: `${k.id}-${l.id}`,
    nama: k.id === 'orbit' ? NAMA_ORBIT[l.id][0] : `${NAMA_MEWAH[l.id][0]} ${k.pendek}`,
    harga: Math.round((Math.max(l.harga, 10_000_000) * k.faktor * 3) / 1_000_000) * 1_000_000,
    minLevel: k.minLevel + Math.floor((l.minLevel - 1) / 3),
    antar: Math.min(0.9, l.antar + 0.15),
    ket: (k.id === 'orbit' ? NAMA_ORBIT : NAMA_MEWAH)[l.id][1],
    kota: k.id,
  }))),
];

export function infoKota(id: string): InfoKota {
  return KOTA.find((k) => k.id === id) ?? KOTA[0];
}

/** Kota tempat sebuah lahan berada. */
export function kotaDari(lokasi: string): string {
  return infoLokasi(lokasi).kota;
}

/** Id lahan di kota awal yang sepadan, misalnya permata-kampus menjadi kampus. */
export function idDasar(lokasi: string): string {
  const k = KOTA.find((x) => x.id !== 'asri' && lokasi.startsWith(`${x.id}-`));
  return k ? lokasi.slice(k.id.length + 1) : lokasi;
}

/** Pengali harga dan biaya di kota lahan itu. */
export function faktorMewah(lokasi: string): number {
  return infoKota(kotaDari(lokasi)).faktor;
}

export function kotaTerbuka(s: Pick<SimulasiState, 'kotaTerbuka'>, id: string): boolean {
  return id === 'asri' || (s.kotaTerbuka ?? []).includes(id);
}

export function alasanTolakKota(s: SimulasiState, id: string): string | null {
  const k = infoKota(id);
  if (kotaTerbuka(s, id)) return 'Kota ini sudah terbuka.';
  if (s.tantangan) return 'Tidak bisa membuka kota baru saat tantangan mingguan.';
  if (id === 'orbit' && !s.tamat) return 'Tamatkan cerita dulu.';
  if (level(s) < k.minLevel) return `Butuh level ${k.minLevel}.`;
  if (nilaiUsaha(s) < k.minAset) return `Butuh nilai usaha ${rupiahKecil(k.minAset)}.`;
  if (s.uang < k.izin) return `Butuh uang ${rupiahKecil(k.izin)} untuk izin usaha kota.`;
  return null;
}

export function aksiBukaKota(masuk: SimulasiState, id: string): HasilAksi {
  const k = KOTA.find((x) => x.id === id);
  if (!k) return gagal(masuk, 'Kota tidak dikenal.');
  const alasan = alasanTolakKota(masuk, id);
  if (alasan) return gagal(masuk, alasan);
  const s = structuredClone(masuk);
  s.uang -= k.izin;
  s.biayaDibayar += k.izin;
  catatKeluar(s, k.izin);
  s.kotaTerbuka = [...(s.kotaTerbuka ?? []), id];
  catat(s, `Izin usaha di ${k.nama} terbit. Lahan mewah di sana sekarang bisa dibeli.`);
  return { state: s, pesan: `${k.nama} terbuka! Beli lahan pertamamu di peta kota.` };
}

export function hargaMesin(s: Pick<SimulasiState, 'lokasi'>, jenis: JenisMesin): number {
  return Math.round(HARGA_MESIN[jenis] * faktorMewah(s.lokasi));
}

export function hargaRekrut(s: Pick<SimulasiState, 'lokasi'>): number {
  return Math.round(HARGA_REKRUT * faktorMewah(s.lokasi));
}

export function infoLokasi(id: string): Lokasi {
  return LOKASI.find((l) => l.id === id) ?? LOKASI[0];
}

const KUNCI_CABANG = [
  'lokasi', 'mesin', 'pesanan', 'ruangan', 'stafLaundry', 'stafAntar', 'stafKasir', 'stafInfo', 'kasirTolakKilat', 'dekorasi', 'kurirBebas',
  'alat', 'sifat', 'stat', 'manajer', 'milik', 'hijau', 'kendaraan', 'gaya', 'kucing',
  'koin', 'gajiNaik', 'mogok', 'hariBonus', 'hariAcaraTim', 'manajerInternal', 'airMati', 'produksi', 'jemuran',
] as const;

function bawaanCabang(): Pick<Cabang, 'manajer' | 'milik' | 'hijau' | 'kendaraan' | 'gaya' | 'kucing' | 'koin' | 'gajiNaik' | 'mogok' | 'hariBonus' | 'hariAcaraTim' | 'manajerInternal' | 'airMati' | 'produksi' | 'jemuran'> {
  return {
    manajer: false, milik: false, hijau: { surya: false, hemat: false, jemur: false }, kendaraan: 'motor',
    gaya: { dinding: null, lantai: null, seragam: null }, kucing: false,
    koin: { jumlah: 0, aus: 0 }, gajiNaik: { laundry: 0, antar: 0, kasir: 0 }, mogok: null,
    hariBonus: 0, hariAcaraTim: -99, manajerInternal: false, airMati: false, produksi: [], jemuran: [],
  };
}

/** Data cabang yang sedang aktif, diambil dari kolom utama state. */
function ambilCabang(s: SimulasiState): Cabang {
  const c = {} as Record<string, unknown>;
  for (const k of KUNCI_CABANG) c[k] = s[k];
  return c as unknown as Cabang;
}

function simpanAktif(s: SimulasiState): void {
  s.cabang[s.cabangAktif] = ambilCabang(s);
}

function pasangCabang(s: SimulasiState, i: number): void {
  const c = s.cabang[i] as unknown as Record<string, unknown>;
  const t = s as unknown as Record<string, unknown>;
  for (const k of KUNCI_CABANG) t[k] = c[k];
  s.cabangAktif = i;
}

/** Semua cabang dengan data terbaru, termasuk cabang aktif. */
export function daftarCabang(s: SimulasiState): Cabang[] {
  return s.cabang.map((c, i) => (i === s.cabangAktif ? ambilCabang(s) : c));
}

/** Teks awalan catatan saat cabang di latar sedang diproses. */
let awalanCatat = '';

/** Menjalankan fungsi untuk tiap cabang di latar, lalu cabang aktif paling akhir. */
function untukTiapCabang(s: SimulasiState, fn: (latar: boolean) => void): void {
  const aktif = s.cabangAktif;
  if (s.cabang.length > 1) {
    simpanAktif(s);
    for (let i = 0; i < s.cabang.length; i += 1) {
      if (i === aktif) continue;
      pasangCabang(s, i);
      awalanCatat = `[${infoLokasi(s.lokasi).nama}] `;
      try {
        fn(true);
      } finally {
        awalanCatat = '';
      }
      simpanAktif(s);
    }
    pasangCabang(s, aktif);
  }
  fn(false);
}

export const MESIN_PER_STAF = 3;
export const WAKTU_ANTAR = 20;

/** Batas staf per peran di satu cabang: makin besar ruangan, makin banyak staf yang bisa dan perlu direkrut. */
export function maksStaf(s: SimulasiState, peran: PeranStaf): number {
  if (peran === 'laundry') return s.ruangan;
  if (peran === 'antar') return Math.ceil(s.ruangan / 2);
  return 1;
}

/** Jumlah staf yang dibutuhkan supaya semua mesin dan antaran berjalan otomatis. */
export function butuhStaf(s: SimulasiState, peran: PeranStaf): number {
  if (peran === 'laundry') return Math.max(1, Math.ceil(s.mesin.length / MESIN_PER_STAF));
  if (peran === 'antar') return Math.ceil(s.ruangan / 2);
  return 1;
}

export function jumlahStaf(s: Pick<SimulasiState, 'stafLaundry' | 'stafAntar' | 'stafKasir'>, peran: PeranStaf): number {
  return peran === 'laundry' ? s.stafLaundry : peran === 'antar' ? s.stafAntar : (s.stafKasir ?? 0);
}

/** Semua peran sudah terisi sesuai kebutuhan cabang. */
export function stafLengkap(s: SimulasiState): boolean {
  return (['laundry', 'antar', 'kasir'] as PeranStaf[]).every((r) => jumlahStaf(s, r) >= butuhStaf(s, r));
}

export function totalStafSemua(s: SimulasiState): number {
  return daftarCabang(s).reduce((n, c) => n + c.stafLaundry + c.stafAntar + (c.stafKasir ?? 0), 0);
}

function mesinAwal(s: SimulasiState): Mesin[] {
  return TAHAP.map((jenis) => {
    s.jumlahMesin += 1;
    return { id: s.jumlahMesin, jenis, level: 1, kapasitas: 8, selesaiMenit: null, mulaiMenit: null, pesananId: null, rusak: false, aus: 0 };
  });
}

function infoStafBaru(): Record<PeranStaf, { energi: number; xp: number }> {
  return { laundry: { energi: 100, xp: 0 }, antar: { energi: 100, xp: 0 }, kasir: { energi: 100, xp: 0 } };
}

export function totalTagihan(s: SimulasiState): number {
  return s.tagihanListrik + s.tagihanAir + s.tagihanSewa + s.tagihanGaji;
}

const NAMA = [
  'Putri', 'Yoga', 'Sari', 'Bambang', 'Nadia', 'Rizky', 'Dewi', 'Andi', 'Maya', 'Fajar',
  'Ratna', 'Dimas', 'Intan', 'Bagas', 'Laras', 'Reza', 'Ayu', 'Tegar',
];
const KAIN = [
  { nama: 'Kaos', ikon: 'kaos', dasar: 45000 },
  { nama: 'Handuk', ikon: 'handuk', dasar: 50000 },
  { nama: 'Jeans', ikon: 'kaos', dasar: 55000 },
  { nama: 'Selimut', ikon: 'handuk', dasar: 60000 },
  { nama: 'Jas', ikon: 'gantungan', dasar: 70000 },
];

export function waktu(menit: number): string {
  const total = 7 * 60 + menit;
  const jam = Math.floor((total % 1440) / 60);
  const mnt = total % 60;
  return `${String(jam).padStart(2, '0')}:${String(mnt).padStart(2, '0')}`;
}

export function hari(menit: number): number {
  return Math.floor((7 * 60 + menit) / 1440) + 1;
}

function acak(s: SimulasiState): number {
  s.benih = (Math.imul(s.benih, 1664525) + 1013904223) >>> 0;
  return s.benih / 4294967296;
}

function jepit(n: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, n));
}

function catat(s: SimulasiState, teks: string): void {
  s.catatan.unshift(`[${waktu(s.menit)}] ${awalanCatat}${teks}`);
  s.catatan = s.catatan.slice(0, 30);
}

const KHUSUS = [
  { nama: 'Jas pengantin', ikon: 'gantungan', kg: [2, 3], perKg: 150000, minLevel: 2, putaran: 1, tambahWaktu: 30 },
  { nama: 'Karpet', ikon: 'handuk', kg: [6, 8], perKg: 45000, minLevel: 1, putaran: 2, tambahWaktu: 70 },
  { nama: 'Seragam sekolah', ikon: 'kaos', kg: [9, 12], perKg: 38000, minLevel: 1, putaran: 1, tambahWaktu: 40 },
];

function buatPesanan(s: SimulasiState): Pesanan {
  let kain: { nama: string; ikon: string } = KAIN[Math.floor(acak(s) * KAIN.length)];
  let kg = 2 + Math.floor(acak(s) * 8);
  let noda = 1 + Math.floor(acak(s) * 3);
  let harga = Math.round((kg * KAIN.find((k) => k.nama === kain.nama)!.dasar + noda * 20000) / 1000) * 1000;
  let jendela = Math.max(90, 120 + kg * 8 - noda * 5);
  let diantar = acak(s) < infoLokasi(s.lokasi ?? 'pusat').antar;
  let khusus: string | null = null;
  let minLevel = 1;
  let putaranCuci = 1;
  let kilat = false;
  let layanan: string | null = null;
  const spesial = pilihSpesial(s);
  if (spesial) {
    const k = spesial.k;
    layanan = spesial.layanan;
    khusus = k.nama;
    kain = { nama: k.nama, ikon: k.ikon };
    kg = k.kg[0] + Math.floor(acak(s) * (k.kg[1] - k.kg[0] + 1));
    noda = k.nama === 'Jas pengantin' ? 1 : 1 + Math.floor(acak(s) * 3);
    harga = Math.round((kg * k.perKg + noda * 20000) / 1000) * 1000;
    jendela = Math.max(120, 120 + kg * 8 - noda * 5 + k.tambahWaktu);
    minLevel = k.minLevel;
    putaranCuci = k.putaran;
    if (k.nama === 'Seragam sekolah') diantar = true;
    if (spesial.kilat && acak(s) < 0.5) {
      kilat = true;
      harga = Math.round((harga * 1.7) / 1000) * 1000;
      jendela = Math.max(60, Math.round(jendela * 0.6));
    }
  } else if (acak(s) < 0.16) {
    kilat = true;
    harga = Math.round((harga * 1.7) / 1000) * 1000;
    jendela = Math.max(50, Math.round(jendela * 0.5));
  }
  // Harga jual mengikuti daftar harga toko dan inflasi.
  harga = Math.max(5000, Math.round((harga * (s.hargaPersen ?? 100) * (s.indeks ?? 1) * faktorMewah(s.lokasi)) / 100 / 1000) * 1000);
  // Pesanan saat shift malam lebih mahal; tingkat kesulitan mengatur kesabaran pelanggan.
  if (jamMalam(s)) harga = Math.round((harga * HARGA_MALAM) / 1000) * 1000;
  jendela = Math.round(jendela * KESULITAN[s.kesulitan ?? 'normal'].sabar);
  // Sebagian pesanan datang lewat aplikasi order online dan selalu diantar.
  const online = !!s.online?.aktif && acak(s) < PELUANG_ONLINE;
  if (online) diantar = true;

  // Pelanggan tetap yang tidak sedang punya pesanan aktif bisa datang lagi.
  let nama = NAMA[Math.floor(acak(s) * NAMA.length)];
  let langganan = false;
  let member = false;
  const aktif = new Set(s.pesanan.filter((p) => ['tawaran', 'antrian', 'proses', 'siap'].includes(p.status)).map((p) => p.nama));
  const tetap = s.langganan.filter((p) => !aktif.has(p.nama) && p.puas >= 3.5);
  if (tetap.length > 0 && acak(s) < (dekatFasilitas(s.lokasi, 'kos') ? 0.5 : 0.35)) {
    const pilihMember = tetap.filter((p) => p.memberKg > 0);
    const daftar = pilihMember.length > 0 && acak(s) < 0.6 ? pilihMember : tetap;
    const p = daftar[Math.floor(acak(s) * daftar.length)];
    nama = p.nama;
    langganan = true;
    member = p.memberKg >= kg;
  }
  // Sesekali pelanggan unik dengan ceritanya sendiri datang.
  let tokoh: string | null = null;
  if (!langganan && level(s) >= 2 && acak(s) < PELUANG_TOKOH) {
    const bebas = TOKOH.filter((t) => !aktif.has(t.nama) && (s.tokohKunjungan?.[t.id] ?? 0) >= 0);
    if (bebas.length > 0) {
      const t = bebas[Math.floor(acak(s) * bebas.length)];
      tokoh = t.id;
      nama = t.nama;
      if (t.id === 'slamet') {
        diantar = false;
        jendela = Math.round(jendela * 1.6);
      }
    }
  }
  if (!diantar) jendela += tambahanSabar(s);
  const permintaan = acak(s) < PELUANG_PERMINTAAN ? DAFTAR_PERMINTAAN[Math.floor(acak(s) * DAFTAR_PERMINTAAN.length)] : null;
  // Pelanggan sultan hanya di kota mewah; VIP sesekali di semua kota.
  const mewah = faktorMewah(s.lokasi);
  let sultan: { nilai: number } | null = null;
  let vip: string | null = null;
  if (mewah > 1 && !tokoh && !langganan && acak(s) < (mewah >= 3 ? 0.1 : 0.06)) {
    const b = BARANG_SULTAN[Math.floor(acak(s) * BARANG_SULTAN.length)];
    sultan = { nilai: Math.round((b.nilai * mewah * (0.8 + acak(s) * 0.4)) / 1_000_000) * 1_000_000 };
    kain = { nama: b.nama, ikon: b.ikon };
    kg = b.kg;
    noda = 1 + Math.floor(acak(s) * 2);
    harga = Math.round((b.harga * mewah * (s.indeks ?? 1)) / 1000) * 1000;
    khusus = b.nama;
    minLevel = 2;
    nama = NAMA_SULTAN[Math.floor(acak(s) * NAMA_SULTAN.length)];
  } else if (!tokoh && level(s) >= LEVEL_VIP && acak(s) < PELUANG_VIP * (punyaPribadi(s, 'penthouse') ? 2 : 1)) {
    const v = DAFTAR_VIP[Math.floor(acak(s) * DAFTAR_VIP.length)];
    vip = v.peran;
    nama = v.nama;
    harga = Math.round((harga * 3) / 1000) * 1000;
    jendela = Math.max(70, Math.round(jendela * 0.8));
    diantar = true;
  }
  s.jumlahPesanan += 1;
  return {
    id: s.jumlahPesanan,
    nama,
    kain: kain.nama,
    ikon: kain.ikon,
    kg,
    noda,
    harga,
    tenggat: s.menit + jendela,
    fase: 0,
    status: 'tawaran',
    mesinId: null,
    diantar,
    kilat,
    khusus,
    minLevel,
    putaranCuci,
    datang: s.menit,
    pakaiDeterjen: false,
    online,
    langganan,
    member,
    kontrak: null,
    tokoh,
    layanan,
    permintaan,
    sultan,
    vip,
    dipenuhi: false,
    tambahMenit: 0,
    dijemur: null,
    basah: false,
  };
}

export function buatAwal(benih = Date.now() >>> 0): SimulasiState {
  const s: SimulasiState = {
    versi: 7,
    benih,
    menit: 0,
    uang: 5000000,
    reputasi: 50,
    mesin: [],
    pesanan: [],
    deterjen: 0,
    parfum: 0,
    stafLaundry: 0,
    stafAntar: 0,
    stafKasir: 0,
    selesai: 0,
    telat: 0,
    jumlahPesanan: 0,
    jumlahMesin: 0,
    catatan: [],
    promosiSisa: 0,
    promosiTingkat: 0,
    masukHari: 0,
    keluarHari: 0,
    promosiHari: 0,
    selesaiHari: 0,
    telatHari: 0,
    laporanTerakhir: null,
    riwayatLaporan: [],
    tagihanListrik: 0,
    tagihanAir: 0,
    tagihanSewa: 0,
    tagihanGaji: 0,
    biayaDeterjen: 0,
    biayaDibayar: 0,
    utang: 0,
    ruangan: 1,
    pinjaman: 0,
    bungaDibayar: 0,
    profil: { nama: 'Pemilik', laundry: 'Laundry Bersih' },
    cuaca: 'cerah',
    cuacaSisa: 300,
    acara: null,
    acaraJadwal: null,
    ulasan: [],
    bintangTotal: 0,
    bintangJumlah: 0,
    bintangHari: 0,
    bintangHariJumlah: 0,
    langganan: [],
    stafInfo: { laundry: { energi: 100, xp: 0 }, antar: { energi: 100, xp: 0 }, kasir: { energi: 100, xp: 0 } },
    kasirTolakKilat: false,
    dekorasi: [],
    target: null,
    kurirBebas: [],
    lokasi: 'pusat',
    cabang: [],
    cabangAktif: 0,
    investor: [],
    tawaranInvestor: [],
    idInvestor: 0,
    kasirStok: true,
    levelBonus: 1,
    lencanaDiambil: [],
    alat: [],
    sifat: { laundry: [], antar: [], kasir: [] },
    stat: statBaru(),
    ...bawaanCabang(),
    saingan: [],
    sainganKalah: 0,
    acaraKawasan: null,
    kontrak: [],
    tawaranKontrak: [],
    idKontrak: 0,
    kontrakSelesai: 0,
    hargaPersen: 100,
    pemasok: 'standar',
    komplain: [],
    idKomplain: 0,
    viral: 0,
    tokohKunjungan: {},
    piutang: 0,
    misi: 0,
    waralaba: [],
    tawaranWaralaba: [],
    idWaralaba: 0,
    waralabaTotal: 0,
    investasi: investasiAwal(benih),
    kpr: [],
    omzetBulan: 0,
    pajakDibayar: 0,
    ojol: false,
    chat: [],
    idChat: 0,
    pengikut: 0,
    postingHari: {},
    online: { aktif: false, ratingTotal: 0, ratingJumlah: 0 },
    banjir: null,
    asuransi: false,
    indeks: 1,
    warisan: { poin: 0, kali: 0 },
    tantangan: null,
    shiftMalam: false,
    loker: [],
    produk: {},
    produkTerjual: 0,
    permintaanGaji: [],
    idPermintaan: 0,
    tawaranBeli: null,
    billboard: [],
    renovasi: null,
    eventMusim: null,
    jejak: [],
    liburan: null,
    adeganLiburan: null,
    jumlahLiburan: 0,
    kotaTerbuka: ['asri'],
    perjalanan: null,
    milikPribadi: [],
    tamat: false,
    adeganTamat: false,
    bosMuncul: false,
    adeganBos: null,
    realityShow: null,
    tenar: 0,
    kedip: 0,
    hantuDilayani: 0,
    kesulitan: 'normal',
  };
  s.mesin = mesinAwal(s);
  for (let i = 0; i < 3; i += 1) s.pesanan.push(buatPesanan(s));
  // Hari pertama selalu cerah dan tanpa acara, supaya awal permainan ramah.
  s.target = buatTarget(s);
  catat(s, 'Laundry buka 07.00 sampai 21.00. Laporan keuangan muncul saat tutup.');
  s.cabang = [structuredClone(ambilCabang(s))];
  return s;
}

/** Melengkapi simpanan lama dengan data fitur baru tanpa menghapus progres. */
export function normalisasi(s: SimulasiState): SimulasiState {
  normalisasiInvestasi(s);
  const tanpaCabang = !Array.isArray(s.cabang) || s.cabang.length === 0;
  const awal = buatAwal(s.benih);
  for (const k of Object.keys(awal) as Array<keyof SimulasiState>) {
    if (s[k] === undefined) (s as unknown as Record<string, unknown>)[k] = structuredClone(awal[k]);
  }
  for (const peran of ['laundry', 'antar', 'kasir'] as PeranStaf[]) {
    if (!s.stafInfo[peran]) s.stafInfo[peran] = { energi: 100, xp: 0 };
  }
  if (tanpaCabang) {
    s.lokasi = 'pusat';
    s.cabangAktif = 0;
    s.cabang = [structuredClone(ambilCabang(s))];
  }
  for (const c of [s as unknown as Cabang, ...s.cabang]) {
    if (!Array.isArray(c.kurirBebas)) c.kurirBebas = [];
    while (c.kurirBebas.length < c.stafAntar) c.kurirBebas.push(0);
    if (!Array.isArray(c.alat)) c.alat = [];
    if (!c.stat) c.stat = statBaru();
    const bawaan = bawaanCabang() as unknown as Record<string, unknown>;
    for (const k of Object.keys(bawaan)) {
      if ((c as unknown as Record<string, unknown>)[k] === undefined) (c as unknown as Record<string, unknown>)[k] = bawaan[k];
    }
    if (!c.sifat) c.sifat = { laundry: [], antar: [], kasir: [] };
    for (const peran of ['laundry', 'antar', 'kasir'] as PeranStaf[]) {
      if (!Array.isArray(c.sifat[peran])) c.sifat[peran] = [];
      while (c.sifat[peran].length < jumlahStaf(c, peran)) c.sifat[peran].push('biasa');
    }
  }
  // Cabang aktif berbagi objek dengan kolom utama state.
  s.cabang[s.cabangAktif] = ambilCabang(s);
  for (const m of s.mesin) if (typeof m.aus !== 'number') m.aus = 0;
  for (const p of s.pesanan) {
    if (typeof p.diantar !== 'boolean') p.diantar = false;
    if (typeof p.kilat !== 'boolean') p.kilat = false;
    if (p.khusus === undefined) p.khusus = null;
    if (typeof p.minLevel !== 'number') p.minLevel = 1;
    if (typeof p.putaranCuci !== 'number') p.putaranCuci = 1;
    if (typeof p.datang !== 'number') p.datang = s.menit;
    if (typeof p.pakaiDeterjen !== 'boolean') p.pakaiDeterjen = false;
    if (typeof p.langganan !== 'boolean') p.langganan = false;
    if (typeof p.member !== 'boolean') p.member = false;
  }
  if (!s.target) s.target = buatTarget(s);
  if ((s.levelBonus ?? 1) < level(s)) s.levelBonus = level(s);
  if (!Array.isArray(s.lencanaDiambil)) s.lencanaDiambil = [];
  return s;
}

function buatTarget(s: SimulasiState): TargetHarian {
  const r = acak(s);
  // Target dan hadiah naik mengikuti level, supaya tantangan tetap sepadan dengan usaha yang membesar.
  const faktor = 1 + 0.4 * (level(s) - 1);
  const hadiah = Math.round(((300000 + Math.floor(acak(s) * 3) * 100000) * faktor) / 50000) * 50000;
  if (r < 0.3) {
    const n = Math.max(3, Math.round((4 + Math.floor(acak(s) * 4)) * faktor));
    return { jenis: 'selesai', angka: n, teks: `Selesaikan ${n} pesanan hari ini`, hadiah };
  }
  if (r < 0.55) {
    const n = Math.max(3, Math.round(3 * faktor));
    return { jenis: 'tanpa-telat', angka: n, teks: `Tanpa pesanan telat, minimal ${n} selesai`, hadiah };
  }
  if (r < 0.8) return { jenis: 'bintang', angka: 4, teks: 'Rata-rata ulasan minimal 4 bintang (3 ulasan)', hadiah };
  const n = Math.round(((12 + Math.floor(acak(s) * 10)) * 100000 * faktor) / 100000) * 100000;
  return { jenis: 'pemasukan', angka: n, teks: `Pemasukan minimal Rp ${n.toLocaleString('id-ID')}`, hadiah };
}

function gantiCuaca(s: SimulasiState, lama: Cuaca): void {
  // Musim hujan membuat hujan lebih sering, kemarau lebih jarang.
  const musim = kalender(hari(s.menit)).musim;
  const r = Math.min(0.999, acak(s) * (musim === 'hujan' ? 0.65 : 1.3));
  // Cuaca cenderung bertahan atau bergeser bertahap.
  let baru: Cuaca;
  if (lama === 'hujan') baru = r < 0.45 ? 'hujan' : r < 0.85 ? 'mendung' : 'cerah';
  else if (lama === 'mendung') baru = r < 0.35 ? 'hujan' : r < 0.6 ? 'mendung' : 'cerah';
  else baru = r < 0.12 ? 'hujan' : r < 0.35 ? 'mendung' : 'cerah';
  s.cuaca = baru;
  s.cuacaSisa = 180 + Math.floor(acak(s) * 240);
  if (baru !== lama) {
    catat(s, baru === 'hujan'
      ? 'Hujan turun. Pelanggan lebih ramai, pengering bekerja lebih lama.'
      : baru === 'mendung' ? 'Langit mendung.' : 'Cuaca cerah kembali.');
  }
}

/** Dipanggil saat toko buka: cuaca baru, energi staf pulih, target harian, dan mungkin acara acak. */
function mulaiHari(s: SimulasiState): void {
  if (s.liburan && hari(s.menit) >= s.liburan.hari) jalankanLiburan(s);
  cekTamat(s);
  gantiCuaca(s, s.cuaca);
  for (const c of daftarCabang(s)) for (const info of Object.values(c.stafInfo)) info.energi = 100;
  s.target = buatTarget(s);
  s.bintangHari = 0;
  s.bintangHariJumlah = 0;
  s.acaraJadwal = null;
  if (acak(s) < 0.3 * KESULITAN[s.kesulitan ?? 'normal'].buruk) {
    const r = acak(s);
    const id: IdAcara = r < 0.4 ? 'padam' : r < 0.75 ? 'inspeksi' : 'saingan';
    if (!(id === 'saingan' && s.acara?.id === 'saingan')) {
      s.acaraJadwal = { id, menit: s.menit + 60 + Math.floor(acak(s) * 600) };
    }
  }
  catat(s, `Target hari ini: ${s.target.teks}. Hadiah Rp ${s.target.hadiah.toLocaleString('id-ID')}.`);
  pagiPasar(s);
  pagiUsaha(s);
  mulaiHariKota(s);
  s.tawaranInvestor = s.tawaranInvestor.filter((t) => t.berlaku > s.menit);
  if (level(s) >= LEVEL_INVESTOR && s.reputasi >= 60 && s.utang === 0 && s.pinjaman <= plafonBank(s) * 0.5
    && s.tawaranInvestor.length < 2 && s.investor.length < MAKS_INVESTOR && acak(s) < 0.25 * (punyaPribadi(s, 'rumah-asri') ? 1.6 : 1)) {
    const t = buatTawaranInvestor(s);
    s.tawaranInvestor.push(t);
    catat(s, `${t.nama} menawarkan modal Rp ${t.modal.toLocaleString('id-ID')} untuk bagi hasil ${t.persen}% laba selama ${t.hari} hari.`);
  }
}

/* ---------- Investor bagi hasil ---------- */

export const LEVEL_INVESTOR = 3;
export const MAKS_INVESTOR = 3;
export const MAKS_PERSEN_INVESTOR = 50;
const NAMA_INVESTOR = ['Pak Hendra', 'Bu Ratna', 'Koperasi Maju Bersama', 'Om Budi', 'PT Cuci Sejahtera', 'Ibu Sinta', 'Pak Darto'];

function buatTawaranInvestor(s: SimulasiState): Investor {
  const skala = (1 + 0.4 * (s.cabang.length - 1)) * (0.7 + (s.reputasi / 100) * 0.6);
  const maksModal = Math.max(2000000, 3000000 * level(s));
  const modal = Math.min(maksModal, Math.round(((4 + acak(s) * 8) * 1000000 * skala) / 500000) * 500000);
  const porsi = modal / (modal + Math.max(1, s.uang));
  const persen = Math.min(25, Math.max(5, Math.round(porsi * 30)));
  const hari = [10, 15, 20, 30][Math.floor(acak(s) * 4)];
  s.idInvestor += 1;
  return {
    id: s.idInvestor,
    nama: NAMA_INVESTOR[Math.floor(acak(s) * NAMA_INVESTOR.length)],
    modal,
    persen,
    hari,
    sisaHari: hari,
    dibayar: 0,
    rugiBeruntun: 0,
    berlaku: s.menit + 1440 * 2,
  };
}

export function persenInvestor(s: SimulasiState): number {
  return s.investor.reduce((n, i) => n + i.persen, 0);
}

/** Saat tutup, tiap investor menerima bagiannya dari laba hari itu. Hari rugi, investor tidak menerima apa pun. */
function bayarInvestor(s: SimulasiState): number {
  if (s.investor.length === 0) return 0;
  const laba = s.masukHari - s.keluarHari;
  let total = 0;
  for (const inv of s.investor) {
    const sisa = Math.max(0, Math.round(inv.modal * BATAS_BAGI_HASIL) - inv.dibayar);
    const bagian = laba > 0 ? Math.min(sisa, Math.max(0, s.uang), Math.round((laba * inv.persen) / 100)) : 0;
    s.uang -= bagian;
    inv.dibayar += bagian;
    total += bagian;
    inv.sisaHari -= 1;
    inv.rugiBeruntun = laba > 0 ? 0 : (inv.rugiBeruntun ?? 0) + 1;
    if (inv.rugiBeruntun >= 3) {
      inv.sisaHari = 0;
      catat(s, `${inv.nama} menarik diri setelah tiga hari rugi beruntun.`);
    }
  }
  if (total > 0) {
    catatKeluar(s, total);
    catat(s, `Bagi hasil ke investor Rp ${total.toLocaleString('id-ID')}.`);
  }
  for (const inv of s.investor.filter((i) => i.sisaHari <= 0)) {
    catat(s, `Kontrak dengan ${inv.nama} selesai. Total bagi hasil Rp ${inv.dibayar.toLocaleString('id-ID')} dari modal Rp ${inv.modal.toLocaleString('id-ID')}.`);
  }
  s.investor = s.investor.filter((i) => i.sisaHari > 0);
  return total;
}

function jalankanAcara(s: SimulasiState, id: IdAcara): void {
  if (id === 'padam') {
    s.acara = { id, sisa: DURASI_PADAM };
    catat(s, `Listrik padam ${DURASI_PADAM} menit. Mesin berhenti sementara.`);
  } else if (id === 'saingan') {
    s.acara = { id, sisa: DURASI_SAINGAN };
    catat(s, 'Laundry saingan buka di dekat sini. Pelanggan berkurang selama tiga hari.');
  } else {
    const kotor = s.mesin.some((m) => m.rusak || kondisiMesin(m) < 40);
    if (kotor) {
      s.uang -= DENDA_INSPEKSI;
      s.biayaDibayar += DENDA_INSPEKSI;
      catatKeluar(s, DENDA_INSPEKSI);
      s.reputasi = jepit(s.reputasi - 3, 0, 100);
      catat(s, `Inspeksi dinas kebersihan: ada mesin rusak atau kurang terawat. Denda Rp ${DENDA_INSPEKSI.toLocaleString('id-ID')}, reputasi -3.`);
    } else {
      s.reputasi = jepit(s.reputasi + 3, 0, 100);
      catat(s, 'Inspeksi dinas kebersihan: semua mesin terawat. Reputasi +3.');
    }
  }
}

function pakaiEnergi(s: SimulasiState, peran: PeranStaf, n: number): void {
  const info = s.stafInfo[peran];
  // Beban dibagi rata ke semua staf dengan peran yang sama. Staf rajin lebih hemat tenaga; shift malam lebih melelahkan.
  const hemat = 1 - 0.3 * porsiSifat(s, peran, 'rajin');
  const malam = jamMalam(s) ? 1.3 : 1;
  info.energi = Math.max(0, info.energi - (n * hemat * malam) / Math.max(1, jumlahStaf(s, peran)));
  info.minEnergi = Math.min(info.minEnergi ?? 100, info.energi);
  info.xp += 1;
}

/** Staf yang kelelahan kadang beristirahat dulu, jadi kerjanya lebih jarang. */
function stafSiap(s: SimulasiState, peran: PeranStaf): boolean {
  if (s.mogok === peran) return false;
  return s.stafInfo[peran].energi >= BATAS_LELAH || acak(s) < 0.35;
}

/** Pengali durasi mesin bila dikerjakan staf laundry: skill mempercepat, lelah memperlambat. */
export function faktorStaf(s: SimulasiState): number {
  const info = s.stafInfo.laundry;
  const semangat = info.semangat ?? 70;
  const kaliSemangat = semangat >= 80 ? 0.95 : semangat < 40 ? 1.1 : 1;
  return (1 - 0.05 * (levelStaf(info.xp) - 1)) * (info.energi < BATAS_LELAH ? 1.3 : 1) * (1 - 0.12 * porsiSifat(s, 'laundry', 'cepat')) * kaliSemangat;
}

function lepas(m: SimulasiState['mesin'][number]): void {
  m.pesananId = null;
  m.selesaiMenit = null;
  m.mulaiMenit = null;
}

function catatMasuk(s: SimulasiState, n: number): void {
  s.masukHari += n;
}

function catatKeluar(s: SimulasiState, n: number): void {
  s.keluarHari += n;
}

/** Bintang 1 sampai 5 dari ketepatan waktu, noda, parfum, kilat, dan kenyamanan ruang tunggu. */
export function hitungBintang(s: SimulasiState, p: Pesanan, ramah = false): { bintang: number; alasan: string } {
  let b = 3;
  const alasan: Array<[number, string]> = [];
  const jendela = Math.max(1, p.tenggat - p.datang);
  const sisa = p.tenggat - s.menit;
  if (sisa >= jendela * 0.35) {
    b += 1;
    alasan.push([1, 'Selesai lebih cepat dari janji']);
  } else if (sisa < jendela * 0.1) {
    b -= 0.5;
    alasan.push([-0.5, 'Hampir telat']);
  }
  if (p.noda >= 2) {
    const mutu = PEMASOK[s.pemasok ?? 'standar'];
    const nilai = p.pakaiDeterjen ? mutu.bintang : -0.5;
    b += nilai;
    alasan.push(p.pakaiDeterjen ? [nilai, mutu.alasan] : [-0.5, 'Noda masih membekas']);
  }
  if (ramah) {
    b += 0.5;
    alasan.push([0.5, 'Stafnya ramah']);
  }
  if (s.parfum > 0) {
    b += s.parfum * 0.25;
    alasan.push([s.parfum * 0.25, 'Wangi']);
  }
  if (p.kilat) {
    b += 0.5;
    alasan.push([0.5, 'Kilat sesuai janji']);
  }
  if (p.rapi) {
    b += 0.5;
    alasan.push([0.5, 'Dilipat sangat rapi']);
  }
  if (cabangHijau(s)) {
    b += 0.25;
    alasan.push([0.25, 'Laundry ramah lingkungan']);
  }
  if (p.permintaan) {
    if (p.dipenuhi) {
      b += 0.5;
      alasan.push([0.5, `${INFO_PERMINTAAN[p.permintaan].nama} sesuai permintaan`]);
    } else {
      b -= 1;
      alasan.push([-1, `Permintaan "${INFO_PERMINTAAN[p.permintaan].nama.toLowerCase()}" diabaikan`]);
    }
  }
  if (punyaProduksi(s, 'sortir')) {
    b += 0.25;
    alasan.push([0.25, 'Warna tidak luntur']);
  }
  if (punyaProduksi(s, 'packing')) {
    b += 0.25;
    alasan.push([0.25, 'Dikemas vakum rapi']);
  }
  if (p.basah) {
    b -= 0.5;
    alasan.push([-0.5, 'Sempat kehujanan di jemuran']);
  }
  if (!p.diantar) {
    const nyaman = Math.min(1, kenyamanan(s) / 40);
    if (nyaman > 0) {
      b += nyaman;
      alasan.push([nyaman, 'Ruang tunggu nyaman']);
    }
    if (s.menit - p.datang > 150) {
      b -= 0.5;
      alasan.push([-0.5, 'Menunggu terlalu lama']);
    }
  }
  const bintang = jepit(Math.round(b), 1, 5);
  alasan.sort((x, y) => (bintang >= 3 ? y[0] - x[0] : x[0] - y[0]));
  return { bintang, alasan: alasan[0]?.[1] ?? 'Rapi dan bersih' };
}

function bayarAntar(s: SimulasiState, p: Pesanan, oleh: PeranStaf | null = null): void {
  const ramah = oleh !== null && (s.sifat?.[oleh] ?? []).includes('ramah');
  const { bintang, alasan } = hitungBintang(s, p, ramah);
  const tetap = p.tokoh ? undefined : s.langganan.find((x) => x.nama === p.nama);
  let terima = 0;
  let catatTokoh = '';
  if (p.member && tetap && tetap.memberKg >= p.kg) {
    tetap.memberKg -= p.kg;
  } else {
    const wangi = p.permintaan === 'tanpa-pewangi' && p.dipenuhi ? 0 : s.parfum * 0.08;
    const tip = p.permintaan && p.dipenuhi ? TIP_PERMINTAAN : 0;
    const kemas = punyaProduksi(s, 'packing') ? BONUS_PACKING : 0;
    terima = Math.round(p.harga * (1 + wangi + tip + kemas));
    if (p.tokoh === 'arif') {
      if (s.piutang > 0) {
        const lunas = Math.round((s.piutang * 1.1) / 1000) * 1000;
        s.uang += lunas;
        catatMasuk(s, lunas);
        catatStat(s, lunas);
        catatTokoh += ` Mas Arif melunasi cucian sebelumnya plus 10%: Rp ${lunas.toLocaleString('id-ID')}.`;
        s.piutang = 0;
      } else if (acak(s) < 0.5) {
        s.piutang += terima;
        catatTokoh += ' Mas Arif minta bayar belakangan, uang kirimannya belum masuk.';
        terima = 0;
      }
    }
    if (p.tokoh === 'darto' && bintang >= 4) {
      const tip = Math.round((p.harga * 0.3) / 1000) * 1000;
      terima += tip;
      catatTokoh += ` Pak Haji Darto memberi tip Rp ${tip.toLocaleString('id-ID')}.`;
    }
    // Warisan dari usaha yang pernah dijual menambah pendapatan.
    terima = Math.round(terima * (1 + bonusWarisan(s)));
    if (p.online) {
      const komisi = Math.round((terima * KOMISI_ONLINE) / 100) * 100;
      terima -= komisi;
      catatTokoh += ` Komisi aplikasi Rp ${komisi.toLocaleString('id-ID')}.`;
    }
    s.uang += terima;
    catatMasuk(s, terima);
    catatStat(s, terima);
  }
  if (!p.diantar) jualDiLoket(s, oleh);
  if (p.online && s.online) {
    s.online.ratingTotal += bintang;
    s.online.ratingJumlah += 1;
  }
  if (s.stat) {
    s.stat.selesaiHari += 1;
    s.stat.selesaiTotal += 1;
  }
  s.selesai += 1;
  s.selesaiHari += 1;
  cekNaikLevel(s);
  p.status = 'selesai';
  p.mesinId = null;
  // Empat bintang menaikkan reputasi sebesar NAIK_REPUTASI; lima lebih, dua ke bawah menurunkan.
  // Ulasan Mbak Vina dibaca ribuan pengikut: pengaruhnya ke reputasi tiga kali lipat.
  const kali = p.tokoh === 'vina' ? 3 : 1;
  if (s.menit <= p.tenggat) s.reputasi = jepit(s.reputasi + (kali * NAIK_REPUTASI * (bintang - 2)) / 2, 0, 100);
  s.bintangTotal += bintang;
  s.bintangJumlah += 1;
  s.bintangHari += bintang;
  s.bintangHariJumlah += 1;
  s.ulasan = [{ nama: p.nama, bintang, alasan, hari: hari(s.menit) }, ...s.ulasan].slice(0, 20);
  if (tetap) {
    tetap.puas = (tetap.puas * tetap.kunjungan + bintang) / (tetap.kunjungan + 1);
    tetap.kunjungan += 1;
    if (tetap.puas < 3 && tetap.memberKg <= 0) s.langganan = s.langganan.filter((x) => x !== tetap);
  } else if (bintang >= 4) {
    s.langganan.push({ nama: p.nama, kunjungan: 1, puas: bintang, memberKg: 0 });
    s.langganan = s.langganan.slice(-12);
  }
  const bayar = terima > 0 ? `Masuk Rp ${terima.toLocaleString('id-ID')}` : p.member ? `Dipotong kuota member ${p.kg} kg` : 'Belum dibayar';
  catat(s, `${p.nama} menerima ${p.kain} ${p.kg} kg. ${bayar}. Ulasan ${bintang} bintang: ${alasan}.${catatTokoh}`);
  if (p.tokoh) kunjunganTokoh(s, p.tokoh, bintang);
  if (p.vip) {
    s.reputasi = jepit(s.reputasi + 3, 0, 100);
    s.pengikut = Math.min(MAKS_PENGIKUT_VIP, (s.pengikut ?? 0) + 2);
    catat(s, `${p.nama} (${p.vip}) puas dan mengunggah foto cuciannya. Reputasi +3, toko makin dikenal.`);
  }
  if (p.sultan) layaniSultan(s, p, bintang);
  if (s.realityShow) s.realityShow.rating = jepit(s.realityShow.rating + (bintang - 3) * 4, 0, 100);
  if (p.hantu) {
    s.hantuDilayani = (s.hantuDilayani ?? 0) + 1;
    catat(s, `${p.nama} menerima cuciannya, menaruh koin emas kuno di meja, lalu… menghilang begitu saja.`);
  }
  cekKomplain(s, p);
}

function akumulasiTagihan(s: SimulasiState): void {
  const indeks = (s.indeks ?? 1) * KESULITAN[s.kesulitan ?? 'normal'].tagihan * faktorMewah(s.lokasi);
  // Gedung milik sendiri tidak lagi membayar sewa.
  if (!s.milik) s.tagihanSewa += SEWA_PER_MENIT * indeks;
  if (s.acara?.id === 'padam') return;
  const hijau = s.hijau ?? { surya: false, hemat: false, jemur: false };
  const kaliListrik = (hijau.surya ? FAKTOR_SURYA : 1) * indeks;
  const kaliAir = (hijau.hemat ? FAKTOR_HEMAT_AIR : 1) * indeks;
  const jemur = hijau.jemur && s.cuaca === 'cerah';
  if (s.dekorasi.includes('ac')) s.tagihanListrik += LISTRIK_AC * kaliListrik;
  for (const m of s.mesin) {
    if (m.rusak) continue;
    if (m.pesananId !== null) {
      // Saat cerah, jemuran matahari menggantikan listrik pengering.
      if (!(jemur && m.jenis === 'kering')) s.tagihanListrik += TARIF_LISTRIK[m.jenis] * kaliListrik;
      if (m.jenis === 'cuci') s.tagihanAir += TARIF_AIR * kaliAir;
    } else {
      s.tagihanListrik += TARIF_SIAGA * kaliListrik;
    }
  }
}

function bayarTagihan(s: SimulasiState): void {
  const tagihan = totalTagihan(s);
  const bunga = s.pinjaman > 0 ? Math.round(s.pinjaman * BUNGA_HARIAN) : 0;
  const angsuran = s.pinjaman > 0 ? angsuranHarian(s) : 0;
  const beban = tagihan + bunga;
  let dibayar = 0;
  const bayarBeban = Math.min(Math.max(0, s.uang), beban);
  s.uang -= bayarBeban;
  dibayar += bayarBeban;
  if (beban > bayarBeban) s.utang += beban - bayarBeban;
  s.bungaDibayar += bunga;
  // Pokok pinjaman berkurang hanya sebesar angsuran yang benar-benar terbayar.
  const bayarPokok = Math.min(Math.max(0, s.uang), angsuran);
  s.uang -= bayarPokok;
  s.pinjaman = Math.max(0, s.pinjaman - bayarPokok);
  if (s.uang > 0 && s.utang > 0) {
    const cicilan = Math.min(s.uang, s.utang);
    s.uang -= cicilan;
    s.utang -= cicilan;
    dibayar += cicilan;
  }
  s.biayaDibayar += dibayar;
  catatKeluar(s, dibayar);
  const rincian = `listrik Rp ${Math.round(s.tagihanListrik).toLocaleString('id-ID')}, air Rp ${Math.round(s.tagihanAir).toLocaleString('id-ID')}, sewa Rp ${Math.round(s.tagihanSewa).toLocaleString('id-ID')}, gaji Rp ${Math.round(s.tagihanGaji).toLocaleString('id-ID')}`;
  s.tagihanListrik = 0;
  s.tagihanAir = 0;
  s.tagihanSewa = 0;
  s.tagihanGaji = 0;
  catat(s, `Tagihan harian dibayar Rp ${Math.round(dibayar).toLocaleString('id-ID')}: ${rincian}. Bunga Rp ${bunga.toLocaleString('id-ID')}, angsuran pokok Rp ${bayarPokok.toLocaleString('id-ID')}.${s.utang > 0 ? ` Sisa utang Rp ${Math.round(s.utang).toLocaleString('id-ID')}.` : ''}`);
}

function tutupHari(s: SimulasiState): void {
  const progres = progresTarget(s);
  const target = s.target && progres ? { teks: s.target.teks, tercapai: progres.selesai, hadiah: s.target.hadiah } : null;
  if (target?.tercapai) {
    s.uang += target.hadiah;
    catatMasuk(s, target.hadiah);
    s.reputasi = jepit(s.reputasi + 2, 0, 100);
    catat(s, `Target harian tercapai! Hadiah Rp ${target.hadiah.toLocaleString('id-ID')} dan reputasi +2.`);
  }
  const bintangHari = s.bintangHariJumlah > 0 ? Math.round((s.bintangHari / s.bintangHariJumlah) * 10) / 10 : null;
  const gajiManajer = daftarCabang(s).reduce((t, c) => t + (c.manajer ? (c.manajerInternal ? GAJI_MANAJER_INTERNAL : GAJI_MANAJER) : 0), 0);
  const naik = daftarCabang(s).reduce((t, c) => t + (['laundry', 'antar', 'kasir'] as PeranStaf[]).reduce((u, r) => u + (c.gajiNaik?.[r] ?? 0) * KENAIKAN_GAJI * jumlahStaf(c, r), 0), 0);
  const lembur = s.shiftMalam ? GAJI_LEMBUR * totalStafSemua(s) : 0;
  const gajiStaf = daftarCabang(s).reduce((t, c) => t + GAJI_HARIAN * (c.stafLaundry + c.stafAntar + (c.stafKasir ?? 0)) * faktorMewah(c.lokasi), 0);
  s.tagihanGaji = Math.round((gajiStaf + gajiManajer + naik + lembur) * (s.indeks ?? 1));
  const thr = kalender(hari(s.menit)).besar?.id === 'lebaran' ? GAJI_HARIAN * totalStafSemua(s) : 0;
  if (thr > 0) {
    s.tagihanGaji += thr;
    catat(s, `Lebaran: THR untuk ${totalStafSemua(s)} staf Rp ${thr.toLocaleString('id-ID')} ikut dibayar malam ini.`);
  }
  const royalti = bayarRoyalti(s);
  tutupKontrak(s);
  const kpr = bayarKpr(s);
  const premi = bayarAsuransi(s);
  const listrik = s.tagihanListrik;
  const air = s.tagihanAir;
  const sewa = s.tagihanSewa;
  const gaji = s.tagihanGaji;
  bayarTagihan(s);
  const bagiHasil = bayarInvestor(s);
  const laporan: LaporanHari = {
    hari: hari(s.menit),
    pemasukan: Math.round(s.masukHari),
    pengeluaran: Math.round(s.keluarHari),
    laba: Math.round(s.masukHari - s.keluarHari),
    listrik: Math.round(listrik),
    air: Math.round(air),
    sewa: Math.round(sewa),
    gaji: Math.round(gaji),
    promosi: Math.round(s.promosiHari),
    selesai: s.selesaiHari,
    telat: s.telatHari,
    saldo: Math.round(s.uang),
    bintang: bintangHari,
    target,
    bagiHasil,
    lanjutBesok: 0,
    royalti,
    thr,
    kpr,
    asuransi: premi,
    perCabang: rekapCabang(s),
    reality: tutupReality(s),
    jejak: s.jejak ?? [],
    wawasan: wawasanHari(s.jejak ?? []),
  };
  s.jejak = [];
  tutupSaingan(s);
  s.laporanTerakhir = laporan;
  s.riwayatLaporan = [laporan, ...s.riwayatLaporan].slice(0, 7);
  s.masukHari = 0;
  s.keluarHari = 0;
  s.promosiHari = 0;
  s.selesaiHari = 0;
  s.telatHari = 0;
  const menitTutupHari = s.menit;
  s.menit = Math.floor(s.menit / 1440) * 1440 + 1440;
  laporan.lanjutBesok = lanjutkanBesok(s, menitTutupHari);
  catat(s, `Toko tutup jam ${jamTutup(s)}. Laporan keuangan hari ${laporan.hari} siap dibaca.`);
  if (s.acara?.id === 'padam') s.acara = null;
  mulaiHari(s);
}

/** Waktu minimal yang diberikan besok pagi untuk pesanan yang belum selesai saat tutup. */
export const SISA_MINIMAL_BESOK = 120;

/**
 * Saat tutup, pelanggan diberi penjelasan bahwa pesanannya dilanjutkan besok pagi.
 * Jam malam tidak dihitung: sisa waktu dibawa ke pagi, minimal 2 jam, jadi tidak ada denda reputasi.
 * Tawaran yang belum dijawab dianggap pulang karena toko tutup, juga tanpa denda.
 */
function lanjutkanBesok(s: SimulasiState, menitTutup: number): number {
  let lanjut = 0;
  let pulang = 0;
  for (const c of daftarCabang(s)) {
    for (const p of c.pesanan) {
      if (p.status === 'tawaran') {
        p.status = 'batal';
        pulang += 1;
        continue;
      }
      if (!['antrian', 'proses', 'siap'].includes(p.status)) continue;
      const sisa = Math.max(0, p.tenggat - menitTutup);
      p.tenggat = s.menit + Math.max(sisa, SISA_MINIMAL_BESOK);
      lanjut += 1;
    }
  }
  if (lanjut > 0) catat(s, `${lanjut} pelanggan diberi penjelasan bahwa pesanannya diselesaikan besok pagi. Mereka mengerti, reputasi aman.`);
  if (pulang > 0) catat(s, `${pulang} calon pelanggan pulang karena toko sudah tutup.`);
  return lanjut;
}

export function menitBerikut(masuk: SimulasiState): SimulasiState {
  if (masuk.laporanTerakhir) return masuk;
  const s = structuredClone(masuk);
  s.menit += 1;
  if (s.perjalanan && s.menit >= s.perjalanan.sampai) tibaDiKota(s);
  jamPasar(s);

  // Cuaca dan acara harian berlaku untuk semua cabang di kota yang sama.
  s.cuacaSisa -= 1;
  if (s.cuacaSisa <= 0) gantiCuaca(s, s.cuaca);
  if (s.acaraJadwal && s.menit >= s.acaraJadwal.menit) {
    const id = s.acaraJadwal.id;
    s.acaraJadwal = null;
    jalankanAcara(s, id);
  }
  const padam = s.acara?.id === 'padam';
  if (s.acara) {
    s.acara.sisa -= 1;
    if (s.acara.sisa <= 0) {
      catat(s, s.acara.id === 'padam' ? 'Listrik menyala lagi.' : 'Laundry saingan tidak lagi menarik pelanggan.');
      s.acara = null;
    }
  }
  if ((s.tenar ?? 0) > 0) {
    s.tenar -= 1;
    if (s.tenar === 0) catat(s, 'Demam reality show mereda. Pelanggan kembali normal.');
  }
  if ((s.viral ?? 0) > 0) {
    s.viral -= 1;
    if (s.viral === 0) catat(s, 'Kabar buruk di media sosial sudah dilupakan orang.');
  }
  if (s.acaraKawasan) {
    s.acaraKawasan.sisa -= 1;
    if (s.acaraKawasan.sisa <= 0) s.acaraKawasan = null;
  }
  for (const k of (s.komplain ?? []).filter((x) => x.berlaku <= s.menit)) selesaikanKomplain(s, k, 'abaikan', true);
  if (s.promosiSisa > 0) {
    s.promosiSisa -= 1;
    if (s.promosiSisa === 0) {
      s.promosiTingkat = 0;
      catat(s, 'Promosi berakhir.');
    }
  }

  const sebelum = { datang: s.jumlahPesanan, pergi: s.telat, masuk: s.masukHari };
  untukTiapCabang(s, (latar) => langkahCabang(s, padam, latar));
  kasirPesanDeterjen(s);
  catatJejak(s, sebelum);

  if (s.menit > 0 && s.menit % 1440 >= menitTutup(s)) tutupHari(s);
  return s;
}

/** Satu menit di satu cabang: mesin, staf, pelanggan, dan tagihan cabang itu. */
function langkahCabang(s: SimulasiState, padam: boolean, latar: boolean): void {
  akumulasiTagihan(s);
  jalankanKoin(s, padam);
  // Saat padam, mesin berhenti: waktu selesai ikut mundur satu menit.
  for (const m of s.mesin) {
    if (m.pesananId === null || m.rusak) continue;
    if (padam && m.selesaiMenit !== null && m.mulaiMenit !== null) {
      m.selesaiMenit += 1;
      m.mulaiMenit += 1;
    } else {
      m.aus = (m.aus ?? 0) + (dekatFasilitas(s.lokasi, 'bengkel') ? AUS_DEKAT_BENGKEL : 1);
    }
  }
  for (const info of Object.values(s.stafInfo)) info.energi = Math.min(100, info.energi + 0.04);

  for (const m of s.mesin) {
    if (m.pesananId === null || m.selesaiMenit === null || m.rusak || m.selesaiMenit > s.menit) continue;
    const p = s.pesanan.find((x) => x.id === m.pesananId);
    lepas(m);
    if (!p || p.status !== 'proses') continue;
    p.mesinId = null;
    if (p.fase === 0 && p.putaranCuci > 1) {
      p.putaranCuci -= 1;
      p.status = 'antrian';
      catat(s, `${p.kain} ${p.nama} perlu dicuci sekali lagi.`);
      continue;
    }
    p.fase += 1;
    if (p.fase >= TAHAP.length) {
      p.status = 'siap';
      catat(s, p.diantar
        ? `${p.kain} ${p.nama} sudah bersih dan siap diantar ke rumah.`
        : `${p.kain} ${p.nama} sudah bersih. Pelanggan bisa mengambil di loket.`);
    } else {
      p.status = 'antrian';
    }
  }

  langkahJemuran(s);
  penuhiOtomatis(s);

  for (const m of s.mesin) {
    if (m.pesananId === null || m.rusak || padam || acak(s) >= peluangRusak(m)) continue;
    const p = s.pesanan.find((x) => x.id === m.pesananId);
    m.rusak = true;
    lepas(m);
    if (p) {
      p.status = 'antrian';
      p.mesinId = null;
    }
    catat(s, `${NAMA_MESIN[m.jenis]} nomor ${m.id} rusak. Perbaiki sebelum dipakai lagi.`);
  }

  for (const p of s.pesanan) {
    if (!['tawaran', 'antrian', 'proses', 'siap'].includes(p.status)) continue;
    if (p.tenggat >= s.menit) continue;
    const tawaran = p.status === 'tawaran';
    p.status = 'batal';
    // Di cabang yang tidak sedang dibuka, tawaran yang tidak dijawab cukup hilang tanpa denda.
    if (latar && tawaran) continue;
    s.telat += 1;
    s.telatHari += 1;
    if (s.stat) {
      s.stat.telatHari += 1;
      s.stat.telatTotal += 1;
    }
    s.reputasi = jepit(s.reputasi - 2, 0, 100);
    if (p.kontrak) dendaKontrak(s, p.kontrak);
    if (s.realityShow) s.realityShow.rating = jepit(s.realityShow.rating - 8, 0, 100);
    if (p.vip) {
      s.reputasi = jepit(s.reputasi - 8, 0, 100);
      s.viral = Math.max(s.viral ?? 0, 360);
      catat(s, `${p.nama} (${p.vip}) kecewa cucian terlambat dan mengeluh di media sosial. Reputasi -8, toko jadi bahan gunjingan.`);
    }
    if (p.mesinId !== null) {
      const m = s.mesin.find((x) => x.id === p.mesinId);
      if (m) lepas(m);
      p.mesinId = null;
    }
    catat(s, `Pesanan ${p.nama} telat dan dibatalkan. Reputasi turun 2.`);
  }

  isiOtomatis(s);
  // Staf antar mengantar pesanan antar-rumah, tiap perjalanan makan waktu. Staf kasir menyerahkan pesanan di loket.
  // Mobil box membawa beberapa pesanan sekali jalan; ojek online mengantar bila kurir sendiri tidak ada.
  const muatan = s.kendaraan === 'mobil' ? MUATAN_MOBIL : 1;
  let kurirJalan = -1;
  let sisaMuat = 0;
  for (const p of s.pesanan) {
    if (p.status !== 'siap') continue;
    if (p.diantar) {
      let lewat: PeranStaf | null = 'antar';
      if (kurirJalan >= 0 && sisaMuat > 0) {
        sisaMuat -= 1;
      } else {
        const kurir = s.stafAntar > 0 && stafSiap(s, 'antar') ? s.kurirBebas.findIndex((m) => m <= s.menit) : -1;
        if (kurir >= 0) {
          s.kurirBebas[kurir] = s.menit + WAKTU_ANTAR;
          pakaiEnergi(s, 'antar', 4);
          bayarBensin(s);
          kurirJalan = kurir;
          sisaMuat = muatan - 1;
        } else if (s.ojol && s.stafAntar <= 0 && s.uang >= ONGKIR_OJOL) {
          // Ojek online hanya dipakai bila cabang tidak punya kurir sendiri.
          s.uang -= ONGKIR_OJOL;
          s.biayaDibayar += ONGKIR_OJOL;
          catatKeluar(s, ONGKIR_OJOL);
          lewat = null;
        } else {
          continue;
        }
      }
      bayarAntar(s, p, lewat);
    } else {
      const kasir = (s.stafKasir ?? 0) > 0;
      if (!kasir && !s.manajer) continue;
      if (kasir) {
        if (!stafSiap(s, 'kasir')) continue;
        pakaiEnergi(s, 'kasir', 1.5);
      }
      bayarAntar(s, p, kasir ? 'kasir' : null);
    }
  }
  if (s.manajer) {
    manajerRawat(s);
    manajerTugas(s);
  }

  const aktif = s.pesanan.filter((p) => ['tawaran', 'antrian', 'proses', 'siap'].includes(p.status)).length;
  const peluang = peluangPelanggan(s);
  if (aktif < 5 + s.ruangan && acak(s) < peluang) {
    const p = buatPesanan(s);
    s.pesanan.push(p);
    catat(s, `${p.nama} menawarkan ${p.kain} ${p.kg} kg, noda ${p.noda}, Rp ${p.harga.toLocaleString('id-ID')}.`);
  }
  datangHantu(s);
  if (terimaOtomatis(s) > 0) isiOtomatis(s);

  s.pesanan = s.pesanan.filter((p) => p.status !== 'selesai').slice(-40);
}

function gagal(masuk: SimulasiState, pesan: string): HasilAksi {
  return { state: masuk, pesan };
}

function mesinCocok(q: Pesanan, m: Mesin, airMati = false): boolean {
  if (airMati && m.jenis === 'cuci') return false;
  return m.jenis === TAHAP[q.fase] && !m.rusak && m.pesananId === null && m.kapasitas >= q.kg && m.level >= (q.minLevel ?? 1);
}

export function perkiraanDurasi(s: SimulasiState, q: Pesanan, mm: Mesin): number {
  const pakaiDeterjen = mm.jenis === 'cuci' && q.noda > 0 && s.deterjen > 0;
  const dasar = q.kg * MENIT_PER_KG[mm.jenis] / mm.level;
  const menitNoda = (pakaiDeterjen ? PEMASOK[s.pemasok ?? 'standar'].noda : MENIT_NODA) * (punyaProduksi(s, 'rendam') ? FAKTOR_RENDAM : 1);
  const tambah = mm.jenis === 'cuci' ? q.noda * menitNoda : 0;
  const hujan = mm.jenis === 'kering' && s.cuaca === 'hujan' ? FAKTOR_KERING_HUJAN : 1;
  const lipat = mm.jenis === 'setrika' && punyaProduksi(s, 'lipat') ? FAKTOR_LIPAT : 1;
  const permintaan = q.dipenuhi && q.permintaan && TAHAP_PERMINTAAN[q.permintaan] === mm.jenis ? (q.tambahMenit ?? 0) : 0;
  return Math.max(5, Math.ceil((dasar + tambah) * hujan * lipat) + permintaan);
}

function mulaiInternal(s: SimulasiState, q: Pesanan, mm: Mesin, faktor = 1): number {
  const pakaiDeterjen = mm.jenis === 'cuci' && q.noda > 0 && s.deterjen > 0;
  const durasi = Math.max(5, Math.ceil(perkiraanDurasi(s, q, mm) * faktor));
  if (pakaiDeterjen) {
    q.pakaiDeterjen = true;
    s.deterjen -= 1;
    catat(s, `Deterjen dipakai untuk noda ${q.noda}. Sisa ${s.deterjen}.`);
  }
  mm.pesananId = q.id;
  mm.mulaiMenit = s.menit;
  mm.selesaiMenit = s.menit + durasi;
  q.status = 'proses';
  q.mesinId = mm.id;
  return durasi;
}

/** Staf kasir menerima tawaran yang bisa dikerjakan: ada mesin cuci yang muat beratnya. */
function terimaOtomatis(s: SimulasiState): number {
  const kasir = (s.stafKasir ?? 0) > 0;
  // Manajer ikut menjaga loket bila cabang belum punya kasir.
  if (!kasir && !s.manajer) return 0;
  let jumlah = 0;
  // Kasir tidak menerima lebih banyak dari yang sanggup dikerjakan: paling banyak satu pesanan berjalan per mesin.
  let beban = s.pesanan.filter((p) => p.status === 'antrian' || p.status === 'proses').length;
  const kapasitas = s.mesin.filter((m) => !m.rusak).length;
  for (const q of s.pesanan) {
    if (q.status !== 'tawaran') continue;
    if (q.kilat && s.kasirTolakKilat) {
      q.status = 'batal';
      catat(s, `Kasir menolak pesanan kilat ${q.nama} dengan sopan sesuai aturan toko.`);
      continue;
    }
    if (!s.mesin.some((m) => m.jenis === 'cuci' && m.kapasitas >= q.kg && m.level >= (q.minLevel ?? 1))) continue;
    if (beban >= kapasitas) break;
    if (kasir && !stafSiap(s, 'kasir')) continue;
    q.status = 'antrian';
    beban += 1;
    if (kasir) pakaiEnergi(s, 'kasir', 1.5);
    jumlah += 1;
    catat(s, `${kasir ? 'Kasir' : 'Manajer'} menerima pesanan ${q.nama}${q.diantar ? ', nanti diantar ke rumah' : ', pelanggan menunggu'}.`);
  }
  return jumlah;
}

function isiOtomatis(s: SimulasiState): number {
  if (s.stafLaundry <= 0 || s.acara?.id === 'padam') return 0;
  if (!stafSiap(s, 'laundry')) return 0;
  let jumlah = 0;
  // Tiap staf laundry hanya sanggup mengurus beberapa mesin sekaligus.
  let sibuk = s.mesin.filter((m) => m.pesananId !== null).length;
  const batas = s.stafLaundry * MESIN_PER_STAF;
  const menunggu = s.pesanan
    .filter((q) => q.status === 'antrian')
    .sort((a, b) => a.tenggat - b.tenggat);
  for (const q of menunggu) {
    if (sibuk >= batas) break;
    // Saat cerah dan masih siang, staf menjemur di rak supaya hemat listrik bila waktunya cukup.
    if (TAHAP[q.fase] === 'kering') {
      const rak = rakJemurBebas(s);
      if (rak >= 0 && jemurBisa(s) && s.menit + durasiJemur(s, q) <= q.tenggat - 10) {
        mulaiJemur(s, q, rak);
        pakaiEnergi(s, 'laundry', 1.5);
        catat(s, `Staf menjemur ${q.kain} ${q.nama} di rak jemur ${rak + 1}, ${durasiTeks(durasiJemur(s, q))}.`);
        jumlah += 1;
        continue;
      }
    }
    const m = s.mesin.find((x) => mesinCocok(q, x, s.airMati));
    if (!m) continue;
    sibuk += 1;
    const durasi = mulaiInternal(s, q, m, faktorStaf(s));
    pakaiEnergi(s, 'laundry', 2);
    catat(s, `Staf memasukkan ${q.kain} ${q.nama} ke ${NAMA_MESIN[m.jenis]} #${m.id}, ${durasiTeks(durasi)}.`);
    jumlah += 1;
  }
  return jumlah;
}

export function aksiTerima(masuk: SimulasiState, id: number): HasilAksi {
  const p = masuk.pesanan.find((x) => x.id === id);
  if (!p || p.status !== 'tawaran') return gagal(masuk, 'Pesanan tidak tersedia.');
  const s = structuredClone(masuk);
  const q = s.pesanan.find((x) => x.id === id)!;
  q.status = 'antrian';
  catat(s, q.diantar
    ? `Pesanan ${q.nama} diterima. Pelanggan pulang, nanti diantar ke rumah.`
    : `Pesanan ${q.nama} diterima. Pelanggan menunggu di toko.`);
  const otomatis = isiOtomatis(s);
  return {
    state: s,
    pesan: otomatis > 0
      ? `Staf langsung memproses pesanan ${q.nama}.`
      : `Pesanan ${q.nama} masuk antrean. Masukkan manual ke mesin cuci.`,
  };
}

export function aksiTolak(masuk: SimulasiState, id: number): HasilAksi {
  const p = masuk.pesanan.find((x) => x.id === id);
  if (!p || p.status !== 'tawaran') return gagal(masuk, 'Pesanan tidak tersedia.');
  const s = structuredClone(masuk);
  const q = s.pesanan.find((x) => x.id === id)!;
  q.status = 'batal';
  if (q.hantu) {
    tolakHantu(s);
    return { state: s, pesan: 'Tamu itu menghilang… lampu toko mulai berkedip.' };
  }
  s.reputasi = jepit(s.reputasi - 1, 0, 100);
  catat(s, `Tawaran ${q.nama} ditolak.`);
  return { state: s, pesan: 'Tawaran ditolak. Reputasi turun 1.' };
}

export function mesinMuat(s: SimulasiState, q: Pesanan): SimulasiState['mesin'] {
  return s.mesin.filter((m) => m.jenis === TAHAP[q.fase] && m.kapasitas >= q.kg && m.level >= (q.minLevel ?? 1));
}

export function aksiBatal(masuk: SimulasiState, id: number): HasilAksi {
  const p = masuk.pesanan.find((x) => x.id === id);
  if (!p || p.status !== 'antrian') return gagal(masuk, 'Hanya pesanan di antrean yang bisa dibatalkan.');
  const s = structuredClone(masuk);
  const q = s.pesanan.find((x) => x.id === id)!;
  q.status = 'batal';
  s.reputasi = jepit(s.reputasi - 2, 0, 100);
  const alasan = mesinMuat(s, q).length === 0
    ? ` karena tidak ada ${NAMA_MESIN[TAHAP[q.fase]].toLowerCase()} yang muat ${q.kg} kg`
    : '';
  catat(s, `Pesanan ${q.nama}${alasan} dibatalkan. Reputasi turun 2.`);
  return {
    state: s,
    pesan: alasan
      ? `Pesanan dibatalkan. Tidak ada mesin yang muat ${q.kg} kg. Reputasi -2.`
      : `Pesanan ${q.nama} dibatalkan. Reputasi -2.`,
  };
}

export function aksiMulai(masuk: SimulasiState, pesananId: number, mesinId: number): HasilAksi {
  const p = masuk.pesanan.find((x) => x.id === pesananId);
  const m = masuk.mesin.find((x) => x.id === mesinId);
  if (!p || !m) return gagal(masuk, 'Pesanan atau mesin tidak ada.');
  if (masuk.acara?.id === 'padam') return gagal(masuk, 'Listrik padam. Tunggu sampai menyala lagi.');
  if (p.status !== 'antrian') return gagal(masuk, 'Pesanan belum siap diproses.');
  if (m.rusak) return gagal(masuk, 'Mesin rusak, perbaiki dulu.');
  if (m.pesananId !== null) return gagal(masuk, 'Mesin sedang dipakai.');
  if (m.jenis === 'cuci' && masuk.airMati) return gagal(masuk, 'Air PDAM mati. Beli air tangki dulu supaya bisa mencuci.');
  if (m.level < (p.minLevel ?? 1)) return gagal(masuk, `${p.kain} butuh mesin level ${p.minLevel} ke atas.`);
  if (m.jenis !== TAHAP[p.fase]) return gagal(masuk, `Tahap ini butuh ${NAMA_MESIN[TAHAP[p.fase]].toLowerCase()}.`);
  if (p.kg > m.kapasitas) return gagal(masuk, `Mesin ini hanya muat ${m.kapasitas} kg.`);

  const s = structuredClone(masuk);
  const q = s.pesanan.find((x) => x.id === pesananId)!;
  const mm = s.mesin.find((x) => x.id === mesinId)!;
  const durasi = mulaiInternal(s, q, mm);
  return { state: s, pesan: `${NAMA_MESIN[mm.jenis]} jalan ${durasiTeks(durasi)} untuk ${q.kain} ${q.nama}.` };
}

export function aksiAntar(masuk: SimulasiState, id: number): HasilAksi {
  const p = masuk.pesanan.find((x) => x.id === id);
  if (!p || p.status !== 'siap') return gagal(masuk, p?.diantar === false ? 'Pesanan belum siap diambil.' : 'Pesanan belum siap diantar.');
  const s = structuredClone(masuk);
  const q = s.pesanan.find((x) => x.id === id)!;
  bayarAntar(s, q);
  return {
    state: s,
    pesan: q.diantar
      ? `${q.kain} ${q.nama} diantar ke rumah. Uang masuk.`
      : `${q.kain} ${q.nama} diserahkan di loket. Uang masuk.`,
  };
}

export function aksiPerbaiki(masuk: SimulasiState, id: number): HasilAksi {
  const m = masuk.mesin.find((x) => x.id === id);
  if (!m || !m.rusak) return gagal(masuk, 'Mesin tidak perlu diperbaiki.');
  const biaya = BIAYA_PERBAIKAN * m.level;
  if (masuk.uang < biaya) return gagal(masuk, 'Uang tidak cukup untuk perbaikan.');
  const s = structuredClone(masuk);
  const mm = s.mesin.find((x) => x.id === id)!;
  s.uang -= biaya;
  s.biayaDibayar += biaya;
  mm.rusak = false;
  mm.aus = Math.round((mm.aus ?? 0) * 0.5);
  catatKeluar(s, biaya);
  catat(s, `${NAMA_MESIN[mm.jenis]} nomor ${mm.id} diperbaiki seharga Rp ${biaya.toLocaleString('id-ID')}.`);
  return { state: s, pesan: 'Mesin bisa dipakai lagi.' };
}

/** Mesin satu jenis di cabang aktif yang rusak. */
export function mesinRusak(s: SimulasiState, jenis: JenisMesin): Mesin[] {
  return s.mesin.filter((m) => m.jenis === jenis && m.rusak);
}

/** Mesin satu jenis yang bisa diservis sekarang: tidak rusak, tidak dipakai, dan sudah aus. */
export function mesinPerluServis(s: SimulasiState, jenis: JenisMesin): Mesin[] {
  return s.mesin.filter((m) => m.jenis === jenis && !m.rusak && m.pesananId === null && (m.aus ?? 0) > 0);
}

/** Perbaiki semua mesin rusak satu jenis. Bila uang kurang, yang termurah diperbaiki lebih dulu. */
export function aksiPerbaikiSemua(masuk: SimulasiState, jenis: JenisMesin): HasilAksi {
  const daftar = mesinRusak(masuk, jenis).sort((a, b) => a.level - b.level);
  if (daftar.length === 0) return gagal(masuk, `Tidak ada ${NAMA_MESIN[jenis].toLowerCase()} yang rusak.`);
  if (masuk.uang < BIAYA_PERBAIKAN * daftar[0].level) return gagal(masuk, 'Uang tidak cukup untuk perbaikan.');
  const s = structuredClone(masuk);
  let total = 0;
  let jumlah = 0;
  for (const d of daftar) {
    const biaya = BIAYA_PERBAIKAN * d.level;
    if (s.uang < biaya) break;
    const m = s.mesin.find((x) => x.id === d.id)!;
    s.uang -= biaya;
    s.biayaDibayar += biaya;
    catatKeluar(s, biaya);
    m.rusak = false;
    m.aus = Math.round((m.aus ?? 0) * 0.5);
    total += biaya;
    jumlah += 1;
  }
  const nama = NAMA_MESIN[jenis].toLowerCase();
  catat(s, `${jumlah} ${nama} diperbaiki sekaligus seharga Rp ${total.toLocaleString('id-ID')}.`);
  const sisa = daftar.length - jumlah;
  return { state: s, pesan: sisa > 0 ? `${jumlah} dari ${daftar.length} ${nama} diperbaiki. Uang kurang untuk ${sisa} lagi.` : `${jumlah} ${nama} diperbaiki sekaligus.` };
}

/** Servis semua mesin satu jenis yang sedang menganggur dan aus. */
export function aksiServisSemua(masuk: SimulasiState, jenis: JenisMesin): HasilAksi {
  const daftar = mesinPerluServis(masuk, jenis).sort((a, b) => biayaServis(a) - biayaServis(b));
  if (daftar.length === 0) return gagal(masuk, `Tidak ada ${NAMA_MESIN[jenis].toLowerCase()} yang perlu diservis.`);
  if (masuk.uang < biayaServis(daftar[0])) return gagal(masuk, 'Uang tidak cukup untuk servis.');
  const s = structuredClone(masuk);
  let total = 0;
  let jumlah = 0;
  for (const d of daftar) {
    const biaya = biayaServis(d);
    if (s.uang < biaya) break;
    const m = s.mesin.find((x) => x.id === d.id)!;
    s.uang -= biaya;
    s.biayaDibayar += biaya;
    catatKeluar(s, biaya);
    m.aus = 0;
    total += biaya;
    jumlah += 1;
  }
  const nama = NAMA_MESIN[jenis].toLowerCase();
  catat(s, `${jumlah} ${nama} diservis sekaligus seharga Rp ${total.toLocaleString('id-ID')}.`);
  const sisa = daftar.length - jumlah;
  return { state: s, pesan: sisa > 0 ? `${jumlah} dari ${daftar.length} ${nama} diservis. Uang kurang untuk ${sisa} lagi.` : `${jumlah} ${nama} diservis, kondisi kembali 100%.` };
}

export function aksiBeliMesin(masuk: SimulasiState, jenis: JenisMesin): HasilAksi {
  const biaya = hargaMesin(masuk, jenis);
  if (jumlahJenis(masuk, jenis) >= kapasitasJenis(masuk)) return gagal(masuk, `Kuota ${NAMA_MESIN[jenis].toLowerCase()} penuh (${jumlahJenis(masuk, jenis)}/${kapasitasJenis(masuk)}). Upgrade ruangan dulu.`);
  if (masuk.mesin.length >= kapasitasRuangan(masuk)) return gagal(masuk, 'Ruangan penuh. Upgrade ruangan dulu.');
  if (masuk.uang < biaya) return gagal(masuk, 'Uang tidak cukup.');
  const s = structuredClone(masuk);
  s.uang -= biaya;
  s.jumlahMesin += 1;
  catatKeluar(s, biaya);
  s.mesin.push({
    id: s.jumlahMesin,
    jenis,
    level: 1,
    kapasitas: 8,
    selesaiMenit: null,
    mulaiMenit: null,
    pesananId: null,
    rusak: false,
    aus: 0,
  });
  catat(s, `${NAMA_MESIN[jenis]} baru dibeli.`);
  return { state: s, pesan: `${NAMA_MESIN[jenis]} baru siap dipakai.` };
}

export function aksiNaikLevel(masuk: SimulasiState, id: number): HasilAksi {
  const m = masuk.mesin.find((x) => x.id === id);
  if (!m) return gagal(masuk, 'Mesin tidak ada.');
  if (m.level >= 3) return gagal(masuk, 'Mesin sudah level maksimal.');
  if (m.pesananId !== null) return gagal(masuk, 'Mesin sedang dipakai.');
  const biaya = BIAYA_NAIK_LEVEL * m.level;
  if (masuk.uang < biaya) return gagal(masuk, 'Uang tidak cukup.');
  const s = structuredClone(masuk);
  const mm = s.mesin.find((x) => x.id === id)!;
  s.uang -= biaya;
  catatKeluar(s, biaya);
  mm.level += 1;
  mm.kapasitas += 2;
  catat(s, `${NAMA_MESIN[mm.jenis]} nomor ${mm.id} naik ke level ${mm.level}.`);
  return { state: s, pesan: 'Mesin lebih cepat dan muat lebih banyak.' };
}

/** Mesin menganggur yang belum level maksimal; tanpa jenis berarti semua jenis. */
export function mesinBisaNaik(s: SimulasiState, jenis?: JenisMesin): Mesin[] {
  return s.mesin.filter((m) => (!jenis || m.jenis === jenis) && !m.rusak && m.pesananId === null && m.level < 3);
}

/** Biaya menaikkan mesin-mesin itu sampai level maksimal. */
export function biayaNaikMaks(daftar: Mesin[]): number {
  return daftar.reduce((t, m) => {
    let b = 0;
    for (let l = m.level; l < 3; l++) b += BIAYA_NAIK_LEVEL * l;
    return t + b;
  }, 0);
}

/** Naikkan semua mesin (satu jenis atau semua) sampai level maksimal. Bila uang kurang, tahap termurah lebih dulu agar merata. */
export function aksiNaikMaksSemua(masuk: SimulasiState, jenis?: JenisMesin): HasilAksi {
  const daftar = mesinBisaNaik(masuk, jenis);
  if (daftar.length === 0) return gagal(masuk, 'Semua mesin yang menganggur sudah level maksimal.');
  const termurah = Math.min(...daftar.map((m) => BIAYA_NAIK_LEVEL * m.level));
  if (masuk.uang < termurah) return gagal(masuk, 'Uang tidak cukup untuk naik level.');
  const s = structuredClone(masuk);
  let total = 0;
  let tahap = 0;
  for (;;) {
    const calon = mesinBisaNaik(s, jenis).sort((a, b) => a.level - b.level || a.id - b.id)[0];
    if (!calon) break;
    const biaya = BIAYA_NAIK_LEVEL * calon.level;
    if (s.uang < biaya) break;
    s.uang -= biaya;
    catatKeluar(s, biaya);
    calon.level += 1;
    calon.kapasitas += 2;
    total += biaya;
    tahap += 1;
  }
  const sisa = mesinBisaNaik(s, jenis).length;
  const nama = jenis ? NAMA_MESIN[jenis].toLowerCase() : 'mesin';
  catat(s, `${tahap} kali naik level ${nama} sekaligus seharga Rp ${total.toLocaleString('id-ID')}.`);
  return {
    state: s,
    pesan: sisa > 0 ? `${tahap} kali naik level. Uang kurang untuk ${sisa} ${nama} lagi.` : `Semua ${nama} yang menganggur kini level maksimal.`,
  };
}

export const BATAS_STOK_DETERJEN = 1;

/** Kasir mengecek stok deterjen dan memesan lima takaran saat hampir habis, asal uang masih cukup longgar. */
function kasirPesanDeterjen(s: SimulasiState): void {
  if (!s.kasirStok || s.deterjen > BATAS_STOK_DETERJEN) return;
  if (!daftarCabang(s).some((c) => (c.stafKasir ?? 0) > 0)) return;
  const harga = hargaDeterjen(s);
  if (s.uang < harga * 2) return;
  s.uang -= harga;
  catatKeluar(s, harga);
  s.biayaDibayar += harga;
  s.biayaDeterjen += harga;
  s.deterjen += 5;
  catat(s, `Stok deterjen tinggal ${s.deterjen - 5}. Kasir memesan 5 takaran ${PEMASOK[s.pemasok ?? 'standar'].nama.toLowerCase()}, Rp ${harga.toLocaleString('id-ID')}.`);
}

export function aksiAturStokKasir(masuk: SimulasiState, nyala: boolean): HasilAksi {
  const s = structuredClone(masuk);
  s.kasirStok = nyala;
  return { state: s, pesan: nyala ? 'Kasir akan memesan deterjen saat stok hampir habis.' : 'Kasir tidak lagi memesan deterjen sendiri.' };
}

export function aksiBeliDeterjen(masuk: SimulasiState): HasilAksi {
  const harga = hargaDeterjen(masuk);
  if (masuk.uang < harga) return gagal(masuk, 'Uang tidak cukup.');
  const s = structuredClone(masuk);
  s.uang -= harga;
  catatKeluar(s, harga);
  s.biayaDibayar += harga;
  s.biayaDeterjen += harga;
  s.deterjen += 5;
  return { state: s, pesan: 'Lima takaran deterjen masuk stok.' };
}

export function aksiBeliParfum(masuk: SimulasiState): HasilAksi {
  if (masuk.uang < HARGA_PARFUM) return gagal(masuk, 'Uang tidak cukup.');
  if (masuk.parfum >= 3) return gagal(masuk, 'Parfum sudah maksimal.');
  const s = structuredClone(masuk);
  s.uang -= HARGA_PARFUM;
  catatKeluar(s, HARGA_PARFUM);
  s.parfum += 1;
  return { state: s, pesan: 'Pendapatan per pesanan naik 8 persen.' };
}

export function plafonBank(s: SimulasiState): number {
  const dasar = 1000000 + 1500000 * (level(s) - 1) + 20000 * s.reputasi
    + 2000000 * ((s.cabang?.length ?? 1) - 1);
  return Math.min(MAKS_PINJAMAN, Math.round(dasar / 500000) * 500000);
}
export function angsuranHarian(s: SimulasiState): number {
  return Math.min(s.pinjaman, Math.max(100000, Math.round(s.pinjaman / 60 / 1000) * 1000));
}
export function lencanaSiap(s: SimulasiState): number {
  return LENCANA.filter((l) => l.cek(s) && !(s.lencanaDiambil ?? []).includes(l.id)).length;
}
export function aksiKlaimLencana(masuk: SimulasiState, id: string): HasilAksi {
  const l = LENCANA.find((x) => x.id === id);
  if (!l) return gagal(masuk, 'Pencapaian tidak ada.');
  if ((masuk.lencanaDiambil ?? []).includes(id)) return gagal(masuk, 'Bonus sudah diambil.');
  if (!l.cek(masuk)) return gagal(masuk, 'Pencapaian belum tercapai.');
  const s = structuredClone(masuk);
  s.lencanaDiambil.push(id);
  s.uang += l.hadiah;
  catatMasuk(s, l.hadiah);
  catat(s, `Pencapaian ${l.nama} diklaim. Bonus Rp ${l.hadiah.toLocaleString('id-ID')}.`);
  return { state: s, pesan: `Pencapaian ${l.nama} diklaim. Bonus ${rupiahKecil(l.hadiah)} masuk kas.` };
}

export function aksiPinjam(masuk: SimulasiState, jumlah: number): HasilAksi {
  if (!PAKET_PINJAMAN.includes(jumlah)) return gagal(masuk, 'Paket pinjaman tidak tersedia.');
  const plafon = plafonBank(masuk);
  if (masuk.utang > 0) return gagal(masuk, 'Lunasi utang tagihan dulu sebelum pinjam lagi.');
  if (masuk.reputasi < 30) return gagal(masuk, 'Reputasi minimal 30 untuk mengajukan pinjaman.');
  if (masuk.pinjaman + jumlah > plafon) return gagal(masuk, `Plafon kredit ${rupiahKecil(plafon)}. Naikkan level dan reputasi untuk plafon lebih besar.`);
  const s = structuredClone(masuk);
  s.pinjaman += jumlah;
  s.uang += jumlah;
  catat(s, `Pinjam bank Rp ${jumlah.toLocaleString('id-ID')}. Total pinjaman Rp ${s.pinjaman.toLocaleString('id-ID')}. Plafon Rp ${plafon.toLocaleString('id-ID')}.`);
  return { state: s, pesan: `Pinjaman ${singkatPinjaman(jumlah)} cair. Bunga 0,05 persen per hari, angsuran ${rupiahKecil(angsuranHarian(s))} per hari.` };
}

export function aksiBayarPinjaman(masuk: SimulasiState, jumlah: number): HasilAksi {
  if (masuk.pinjaman <= 0) return gagal(masuk, 'Tidak ada pinjaman.');
  if (masuk.uang <= 0) return gagal(masuk, 'Kas kosong.');
  const s = structuredClone(masuk);
  const bayar = Math.min(s.uang, s.pinjaman, jumlah > 0 ? jumlah : s.pinjaman);
  s.uang -= bayar;
  s.pinjaman -= bayar;
  s.biayaDibayar += bayar;
  catat(s, `Cicilan bank Rp ${bayar.toLocaleString('id-ID')}. Sisa pinjaman Rp ${s.pinjaman.toLocaleString('id-ID')}.`);
  return { state: s, pesan: `Bayar ${singkatPinjaman(bayar)}. Sisa pinjaman ${singkatPinjaman(s.pinjaman)}.` };
}

export function aksiUbahProfil(masuk: SimulasiState, nama: string, laundry: string, karakter?: string): HasilAksi {
  const s = structuredClone(masuk);
  s.profil.nama = nama.trim().slice(0, 24) || 'Pemilik';
  s.profil.laundry = laundry.trim().slice(0, 30) || 'Laundry Bersih';
  if (karakter) s.profil.karakter = karakter;
  catat(s, `Profil diperbarui: ${s.profil.nama}, ${s.profil.laundry}.`);
  return { state: s, pesan: 'Profil disimpan.' };
}

function singkatPinjaman(n: number): string {
  return `Rp ${Math.round(n).toLocaleString('id-ID')}`;
}

export function aksiUpgradeRuangan(masuk: SimulasiState): HasilAksi {
  if (masuk.ruangan >= MAKS_RUANGAN) return gagal(masuk, 'Ruangan sudah maksimal.');
  if (level(masuk) < masuk.ruangan) {
    const kurang = masuk.ruangan * 5 - masuk.selesai;
    return gagal(masuk, `Butuh level ${masuk.ruangan}. Selesaikan ${kurang} pesanan lagi.`);
  }
  const biaya = biayaUpgradeRuangan(masuk);
  if (masuk.uang < biaya) return gagal(masuk, 'Uang tidak cukup untuk upgrade ruangan.');
  const s = structuredClone(masuk);
  s.uang -= biaya;
  s.biayaDibayar += biaya;
  s.ruangan += 1;
  catatKeluar(s, biaya);
  catat(s, `Ruangan naik ke level ${s.ruangan}. Muat ${kapasitasRuangan(s)} mesin, sejalan dengan level ${level(s)}.`);
  return { state: s, pesan: `Ruangan level ${s.ruangan}, sekarang muat ${kapasitasRuangan(s)} mesin.` };
}

export function aksiPromosi(masuk: SimulasiState, id: string): HasilAksi {
  const paket = PAKET_PROMOSI.find((x) => x.id === id);
  if (!paket) return gagal(masuk, 'Paket promosi tidak ada.');
  if (masuk.uang < paket.biaya) return gagal(masuk, 'Uang tidak cukup.');
  const s = structuredClone(masuk);
  s.uang -= paket.biaya;
  s.promosiSisa = paket.durasi;
  s.promosiTingkat = paket.tambah;
  s.promosiHari += paket.biaya;
  catatKeluar(s, paket.biaya);
  catat(s, `Promosi ${paket.nama} jalan ${paket.durasi} menit, peluang pelanggan naik ${(paket.tambah * 100).toFixed(1).replace('.', ',')} persen.`);
  return { state: s, pesan: `Promosi ${paket.nama} aktif ${paket.durasi} menit.` };
}

export function aksiTutupLaporan(masuk: SimulasiState): HasilAksi {
  if (!masuk.laporanTerakhir) return gagal(masuk, 'Tidak ada laporan.');
  const s = structuredClone(masuk);
  s.laporanTerakhir = null;
  return { state: s, pesan: 'Toko buka kembali jam 07.00.' };
}

export function aksiRekrut(masuk: SimulasiState, jenis: 'laundry' | 'antar' | 'kasir'): HasilAksi {
  const kunci = jenis === 'laundry' ? 'stafLaundry' : jenis === 'antar' ? 'stafAntar' : 'stafKasir';
  if ((masuk[kunci] ?? 0) >= maksStaf(masuk, jenis)) {
    return gagal(masuk, jenis === 'kasir' ? 'Satu cabang cukup satu kasir.' : 'Batas staf untuk ruangan ini sudah penuh. Upgrade ruangan dulu.');
  }
  if (masuk.uang < hargaRekrut(masuk)) return gagal(masuk, 'Uang tidak cukup.');
  const s = structuredClone(masuk);
  s.uang -= hargaRekrut(masuk);
  catatKeluar(s, hargaRekrut(masuk));
  s[kunci] = (s[kunci] ?? 0) + 1;
  const sifat = sifatAcak(s);
  s.sifat[jenis].push(sifat);
  if (jenis === 'antar') s.kurirBebas.push(s.menit);
  if (jenis === 'kasir') terimaOtomatis(s);
  isiOtomatis(s);
  const nama = jenis === 'laundry' ? 'Staf laundry' : jenis === 'antar' ? 'Staf antar' : 'Staf kasir';
  const tugas = jenis === 'laundry'
    ? 'cuci, kering, sampai setrika otomatis'
    : jenis === 'antar'
      ? 'mengantar pesanan antar-rumah otomatis'
      : 'menerima tawaran dan menyerahkan pesanan di loket otomatis';
  catat(s, `${nama} direkrut (${NAMA_SIFAT[sifat].toLowerCase()}). Gaji Rp ${GAJI_HARIAN.toLocaleString('id-ID')} per hari, ${tugas}.`);
  return { state: s, pesan: `${nama} direkrut, sifatnya ${NAMA_SIFAT[sifat].toLowerCase()}. Gaji ${rupiahKecil(GAJI_HARIAN)} per hari.` };
}

function rupiahKecil(n: number): string {
  return `Rp ${Math.round(n).toLocaleString('id-ID')}`;
}

export function aksiBeliStaf(masuk: SimulasiState): HasilAksi {
  return aksiRekrut(masuk, 'laundry');
}


export function progresMesin(s: SimulasiState, id: number): number {
  const m = s.mesin.find((x) => x.id === id);
  if (!m || m.selesaiMenit === null || m.mulaiMenit === null) return 0;
  const total = Math.max(1, m.selesaiMenit - m.mulaiMenit);
  return jepit((s.menit - m.mulaiMenit) / total, 0, 1);
}

export function aksiServis(masuk: SimulasiState, id: number): HasilAksi {
  const m = masuk.mesin.find((x) => x.id === id);
  if (!m) return gagal(masuk, 'Mesin tidak ada.');
  if (m.rusak) return gagal(masuk, 'Mesin rusak, perbaiki dulu.');
  if (m.pesananId !== null) return gagal(masuk, 'Mesin sedang dipakai.');
  if ((m.aus ?? 0) <= 0) return gagal(masuk, 'Mesin masih prima.');
  const biaya = biayaServis(m);
  if (masuk.uang < biaya) return gagal(masuk, 'Uang tidak cukup untuk servis.');
  const s = structuredClone(masuk);
  const mm = s.mesin.find((x) => x.id === id)!;
  s.uang -= biaya;
  s.biayaDibayar += biaya;
  catatKeluar(s, biaya);
  mm.aus = 0;
  catat(s, `${NAMA_MESIN[mm.jenis]} nomor ${mm.id} diservis. Kondisi kembali 100 persen.`);
  return { state: s, pesan: 'Mesin diservis. Peluang rusak kembali rendah.' };
}

/** Staf yang energinya belum penuh, per peran. Kopi hanya dibelikan untuk mereka. */
export function stafPerluKopi(s: SimulasiState): { jumlah: number; peran: PeranStaf[] } {
  const peran = (['laundry', 'antar', 'kasir'] as PeranStaf[]).filter((r) => jumlahStaf(s, r) > 0 && (s.stafInfo[r]?.energi ?? 100) < 100);
  return { jumlah: peran.reduce((t, r) => t + jumlahStaf(s, r), 0), peran };
}

export function aksiKopi(masuk: SimulasiState): HasilAksi {
  const semua = masuk.stafLaundry + masuk.stafAntar + (masuk.stafKasir ?? 0);
  if (semua === 0) return gagal(masuk, 'Belum ada staf.');
  const { jumlah, peran } = stafPerluKopi(masuk);
  if (jumlah === 0) return gagal(masuk, 'Semua staf masih segar, energinya penuh.');
  const biaya = HARGA_KOPI * jumlah;
  if (masuk.uang < biaya) return gagal(masuk, 'Uang tidak cukup.');
  const s = structuredClone(masuk);
  s.uang -= biaya;
  s.biayaDibayar += biaya;
  catatKeluar(s, biaya);
  for (const r of peran) s.stafInfo[r].energi = Math.min(100, s.stafInfo[r].energi + TAMBAH_KOPI);
  catat(s, `Kopi untuk ${jumlah} staf yang lelah seharga Rp ${biaya.toLocaleString('id-ID')}. Energi naik ${TAMBAH_KOPI}.`);
  return { state: s, pesan: `Kopi untuk ${jumlah} staf, energi +${TAMBAH_KOPI}.` };
}

export function aksiBeliDekorasi(masuk: SimulasiState, id: string): HasilAksi {
  const d = DEKORASI.find((x) => x.id === id);
  if (!d) return gagal(masuk, 'Dekorasi tidak ada.');
  if (masuk.dekorasi.includes(id)) return gagal(masuk, 'Sudah dimiliki.');
  if (masuk.uang < d.harga) return gagal(masuk, 'Uang tidak cukup.');
  const s = structuredClone(masuk);
  s.uang -= d.harga;
  s.biayaDibayar += d.harga;
  catatKeluar(s, d.harga);
  s.dekorasi.push(id);
  catat(s, `${d.nama} dipasang. Kenyamanan ruang tunggu ${kenyamanan(s)}.`);
  return { state: s, pesan: `${d.nama} dipasang. Pelanggan yang menunggu lebih sabar dan puas.` };
}

export function aksiTawarMember(masuk: SimulasiState, nama: string): HasilAksi {
  const p = masuk.langganan.find((x) => x.nama === nama);
  if (!p) return gagal(masuk, 'Pelanggan tidak ditemukan.');
  if (!bisaMember(p)) return gagal(masuk, 'Pelanggan belum siap menjadi member.');
  const s = structuredClone(masuk);
  const q = s.langganan.find((x) => x.nama === nama)!;
  q.memberKg = KG_MEMBER;
  s.uang += HARGA_MEMBER;
  catatMasuk(s, HARGA_MEMBER);
  catat(s, `${nama} membeli paket member ${KG_MEMBER} kg seharga Rp ${HARGA_MEMBER.toLocaleString('id-ID')}.`);
  return { state: s, pesan: `${nama} jadi member. Uang ${rupiahKecil(HARGA_MEMBER)} masuk di muka.` };
}

export function aksiAturKasir(masuk: SimulasiState, tolakKilat: boolean): HasilAksi {
  const s = structuredClone(masuk);
  s.kasirTolakKilat = tolakKilat;
  return { state: s, pesan: tolakKilat ? 'Kasir akan menolak pesanan kilat.' : 'Kasir menerima pesanan kilat juga.' };
}

/** Indeks cabang di lokasi itu, atau -1 bila lahannya belum dibeli. */
export function cabangDi(s: SimulasiState, lokasi: string): number {
  return s.cabang.findIndex((c, i) => (i === s.cabangAktif ? s.lokasi : c.lokasi) === lokasi);
}

/** Membeli bangunan di lokasi baru dan membuka cabang dengan tiga mesin dasar. */
export function aksiBeliCabang(masuk: SimulasiState, lokasi: string): HasilAksi {
  const l = LOKASI.find((x) => x.id === lokasi);
  if (!l) return gagal(masuk, 'Lokasi tidak ada.');
  if (masuk.cabang.some((c, i) => (i === masuk.cabangAktif ? masuk.lokasi : c.lokasi) === lokasi)) return gagal(masuk, 'Cabang di lokasi itu sudah ada.');
  if (!kotaTerbuka(masuk, l.kota)) return gagal(masuk, `Buka ${infoKota(l.kota).nama} dulu.`);
  if (level(masuk) < l.minLevel) return gagal(masuk, `Butuh level ${l.minLevel} untuk membuka cabang ${l.nama}.`);
  const saingan = (masuk.saingan ?? []).find((x) => x.lokasi === lokasi);
  if (saingan) return gagal(masuk, `Lahan ini dipakai ${saingan.nama}. Ambil alih tokonya atau tunggu sampai bangkrut.`);
  const total = l.harga + IZIN_CABANG;
  if (masuk.uang < total) return gagal(masuk, `Uang tidak cukup. Butuh ${rupiahKecil(l.harga)} untuk lahan dan ${rupiahKecil(IZIN_CABANG)} untuk izin usaha.`);
  const s = structuredClone(masuk);
  s.uang -= total;
  s.biayaDibayar += total;
  catatKeluar(s, total);
  catat(s, `Izin usaha cabang ${l.nama} diurus, biaya Rp ${IZIN_CABANG.toLocaleString('id-ID')}.`);
  bukaCabang(s, lokasi);
  catat(s, `Cabang baru dibuka di ${l.nama}. Bangunan Rp ${l.harga.toLocaleString('id-ID')}.`);
  return { state: s, pesan: `Cabang ${l.nama} dibuka. Rekrut staf supaya cabang tetap jalan saat kamu di cabang lain.` };
}

export function aksiPindahCabang(masuk: SimulasiState, i: number): HasilAksi {
  if (i === masuk.cabangAktif) return gagal(masuk, 'Kamu sudah di cabang ini.');
  if (i < 0 || i >= masuk.cabang.length) return gagal(masuk, 'Cabang tidak ada.');
  if (masuk.perjalanan) return gagal(masuk, 'Kamu sedang dalam perjalanan.');
  // Cabang di kota lain perlu perjalanan dengan kendaraan tercepat yang dimiliki.
  if (kotaDari(daftarCabang(masuk)[i].lokasi) !== kotaDari(masuk.lokasi)) return aksiBerangkat(masuk, i, modaTerbaik(masuk, kotaDari(masuk.lokasi), kotaDari(daftarCabang(masuk)[i].lokasi)));
  const s = structuredClone(masuk);
  simpanAktif(s);
  pasangCabang(s, i);
  return { state: s, pesan: `Pindah ke cabang ${infoLokasi(s.lokasi).nama}.` };
}

export function aksiTerimaInvestor(masuk: SimulasiState, id: number): HasilAksi {
  const t = masuk.tawaranInvestor.find((x) => x.id === id);
  if (!t || t.berlaku <= masuk.menit) return gagal(masuk, 'Tawaran sudah tidak berlaku.');
  if (masuk.investor.length >= MAKS_INVESTOR) return gagal(masuk, `Maksimal ${MAKS_INVESTOR} investor sekaligus.`);
  if (persenInvestor(masuk) + t.persen > MAKS_PERSEN_INVESTOR) return gagal(masuk, `Total bagi hasil tidak boleh lebih dari ${MAKS_PERSEN_INVESTOR}% laba.`);
  const s = structuredClone(masuk);
  const q = s.tawaranInvestor.find((x) => x.id === id)!;
  s.tawaranInvestor = s.tawaranInvestor.filter((x) => x.id !== id);
  s.investor.push(q);
  // Modal investor bukan pendapatan usaha, jadi tidak masuk laba harian.
  s.uang += q.modal;
  catat(s, `Kontrak dengan ${q.nama}: modal Rp ${q.modal.toLocaleString('id-ID')} masuk, bagi hasil ${q.persen}% laba selama ${q.hari} hari.`);
  return { state: s, pesan: `Modal ${rupiahKecil(q.modal)} dari ${q.nama} masuk. Bagi hasil ${q.persen}% laba selama ${q.hari} hari.` };
}

export function aksiTolakInvestor(masuk: SimulasiState, id: number): HasilAksi {
  if (!masuk.tawaranInvestor.some((x) => x.id === id)) return gagal(masuk, 'Tawaran tidak ada.');
  const s = structuredClone(masuk);
  const t = s.tawaranInvestor.find((x) => x.id === id)!;
  s.tawaranInvestor = s.tawaranInvestor.filter((x) => x.id !== id);
  catat(s, `Tawaran ${t.nama} ditolak.`);
  return { state: s, pesan: `Tawaran ${t.nama} ditolak.` };
}

/* ================================================================== */
/* Kota yang hidup: kalender, kawasan, saingan, kontrak, waralaba     */
/* ================================================================== */

type SpekKhusus = { nama: string; ikon: string; kg: number[]; perKg: number; minLevel: number; putaran: number; tambahWaktu: number };

/* ---------- Kalender: musim dan hari besar ---------- */

export const PANJANG_BULAN = 30;
export const HARI_BESAR = [
  { id: 'gajian', nama: 'Hari gajian', tanggal: [1, 15], ramai: 1.2, khusus: null, ket: 'Orang baru gajian, lebih banyak yang mencuci.' },
  { id: 'ajaran-baru', nama: 'Tahun ajaran baru', tanggal: [11, 12], ramai: 1.25, khusus: 'Seragam sekolah', ket: 'Banyak seragam sekolah masuk.' },
  { id: 'jelang-lebaran', nama: 'Menjelang Lebaran', tanggal: [24, 25, 26], ramai: 1.6, khusus: 'Gamis dan sarung', ket: 'Cucian menumpuk sebelum hari raya.' },
  { id: 'lebaran', nama: 'Lebaran', tanggal: [27], ramai: 0.35, khusus: null, ket: 'Hari raya. Toko sepi, staf menerima THR saat tutup.' },
  { id: 'mudik', nama: 'Musim mudik', tanggal: [28, 29], ramai: 0.55, khusus: null, ket: 'Banyak orang pulang kampung, toko lebih sepi.' },
  { id: 'agustusan', nama: 'Pekan lomba 17-an', tanggal: [16, 17], ramai: 1.3, khusus: 'Kostum lomba', siklus: 1, ket: 'Warga berlomba. Tanggal 17 ada lomba antar laundry: reputasi 70 ke atas menang hadiah.' },
  { id: 'ramadan', nama: 'Bulan Ramadan', tanggal: [3, 4, 5, 6, 7, 8, 9, 10, 13, 14, 16, 17, 18, 19, 20, 21, 22, 23], ramai: 1.1, khusus: 'Mukena dan sajadah', siklus: 0, ket: 'Banyak mukena dan sajadah dicuci menjelang Lebaran.' },
] as const;

export type HariBesar = (typeof HARI_BESAR)[number];

/** Satu bulan permainan 30 hari: tanggal 1–14 kemarau, 15–30 musim hujan. */
export function kalender(h: number): { tanggal: number; bulan: number; musim: 'kemarau' | 'hujan'; besar: HariBesar | null } {
  const tanggal = ((Math.max(1, h) - 1) % PANJANG_BULAN) + 1;
  const bulan = Math.floor((Math.max(1, h) - 1) / PANJANG_BULAN) + 1;
  // Ramadan dan pekan 17-an berselang tiap tiga bulan supaya tidak setiap bulan.
  const besar = HARI_BESAR.find((b) => (b.tanggal as readonly number[]).includes(tanggal)
    && (!('siklus' in b) || (bulan - 1) % 3 === b.siklus)) ?? null;
  return { tanggal, bulan, musim: tanggal <= 14 ? 'kemarau' : 'hujan', besar };
}

/* ---------- Kejadian per kawasan ---------- */

export const ACARA_KAWASAN = [
  { id: 'festival', lokasi: 'pusat', nama: 'Festival kota', ramai: 1.4, khusus: 'Kostum festival', kilat: false, ket: 'Panggung hiburan di alun-alun.' },
  { id: 'wisuda', lokasi: 'kampus', nama: 'Wisuda kampus', ramai: 1.7, khusus: 'Toga dan kebaya', kilat: true, ket: 'Mahasiswa butuh toga dan kebaya bersih.' },
  { id: 'tutup-buku', lokasi: 'kantor', nama: 'Pekan tutup buku', ramai: 1.4, khusus: 'Kemeja kantor', kilat: true, ket: 'Pekerja lembur, kemeja harus cepat bersih.' },
  { id: 'hajatan', lokasi: 'perumahan', nama: 'Musim hajatan', ramai: 1.5, khusus: 'Taplak dan sarung kursi', kilat: false, ket: 'Warga menggelar pesta, taplak menumpuk.' },
  { id: 'bersih-gedung', lokasi: 'apartemen', nama: 'Bersih-bersih gedung', ramai: 1.4, khusus: 'Gorden', kilat: false, ket: 'Penghuni mencuci gorden bersamaan.' },
  { id: 'arus-penumpang', lokasi: 'stasiun', nama: 'Arus penumpang padat', ramai: 1.6, khusus: 'Jaket perjalanan', kilat: true, ket: 'Penumpang titip cuci sebelum berangkat.' },
  { id: 'hari-pasar', lokasi: 'pasar', nama: 'Hari pasar besar', ramai: 1.8, khusus: 'Celemek dagang', kilat: false, ket: 'Pedagang dan pembeli memenuhi pasar.' },
  { id: 'konser', lokasi: 'taman', nama: 'Konser di taman', ramai: 1.7, khusus: 'Kostum konser', kilat: true, ket: 'Penonton dan pengisi acara butuh kostum bersih.' },
] as const;

const KHUSUS_LAIN: SpekKhusus[] = [
  { nama: 'Kostum festival', ikon: 'gantungan', kg: [2, 4], perKg: 80000, minLevel: 1, putaran: 1, tambahWaktu: 20 },
  { nama: 'Toga dan kebaya', ikon: 'gantungan', kg: [2, 4], perKg: 90000, minLevel: 1, putaran: 1, tambahWaktu: 20 },
  { nama: 'Kemeja kantor', ikon: 'gantungan', kg: [3, 6], perKg: 55000, minLevel: 1, putaran: 1, tambahWaktu: 10 },
  { nama: 'Taplak dan sarung kursi', ikon: 'handuk', kg: [6, 8], perKg: 42000, minLevel: 1, putaran: 1, tambahWaktu: 40 },
  { nama: 'Gorden', ikon: 'handuk', kg: [5, 8], perKg: 50000, minLevel: 1, putaran: 1, tambahWaktu: 40 },
  { nama: 'Jaket perjalanan', ikon: 'kaos', kg: [2, 5], perKg: 60000, minLevel: 1, putaran: 1, tambahWaktu: 10 },
  { nama: 'Celemek dagang', ikon: 'handuk', kg: [3, 6], perKg: 40000, minLevel: 1, putaran: 1, tambahWaktu: 10 },
  { nama: 'Kostum konser', ikon: 'gantungan', kg: [2, 4], perKg: 85000, minLevel: 1, putaran: 1, tambahWaktu: 20 },
  { nama: 'Gamis dan sarung', ikon: 'gantungan', kg: [3, 6], perKg: 60000, minLevel: 1, putaran: 1, tambahWaktu: 20 },
  { nama: 'Mukena dan sajadah', ikon: 'handuk', kg: [2, 5], perKg: 55000, minLevel: 1, putaran: 1, tambahWaktu: 15 },
  { nama: 'Kostum lomba', ikon: 'kaos', kg: [2, 4], perKg: 60000, minLevel: 1, putaran: 1, tambahWaktu: 10 },
];

export function infoAcaraKawasan(id: string) {
  return ACARA_KAWASAN.find((a) => a.id === id) ?? null;
}

export function faktorKawasan(s: SimulasiState): number {
  const a = s.acaraKawasan;
  if (!a || a.lokasi !== s.lokasi) return 1;
  return infoAcaraKawasan(a.id)?.ramai ?? 1;
}

/* ---------- Layanan khusus yang butuh alat ---------- */

export const LAYANAN = [
  {
    id: 'sepatu', nama: 'Cuci sepatu', alat: 'Mesin cuci sepatu', harga: 2000000, minLevel: 3,
    ket: 'Sepatu kotor jadi seperti baru. Laris di kampus.',
    item: { nama: 'Sepatu', ikon: 'kaos', kg: [1, 3], perKg: 85000, minLevel: 1, putaran: 1, tambahWaktu: 20 },
  },
  {
    id: 'boneka', nama: 'Cuci boneka', alat: 'Bak rendam boneka', harga: 1500000, minLevel: 4,
    ket: 'Boneka direndam dua kali supaya bersih sampai dalam.',
    item: { nama: 'Boneka', ikon: 'handuk', kg: [1, 4], perKg: 70000, minLevel: 1, putaran: 2, tambahWaktu: 15 },
  },
  {
    id: 'karpet', nama: 'Cuci karpet tebal', alat: 'Mesin sikat karpet', harga: 3000000, minLevel: 5,
    ket: 'Karpet tebal 8–10 kg, butuh mesin level 2 dan dua putaran cuci.',
    item: { nama: 'Karpet tebal', ikon: 'handuk', kg: [8, 10], perKg: 60000, minLevel: 2, putaran: 2, tambahWaktu: 60 },
  },
  {
    id: 'dryclean', nama: 'Dry clean', alat: 'Mesin dry clean', harga: 4000000, minLevel: 6,
    ket: 'Jas dan gaun mahal tanpa air. Harga paling tinggi, butuh mesin level 2.',
    item: { nama: 'Jas dry clean', ikon: 'gantungan', kg: [1, 3], perKg: 160000, minLevel: 2, putaran: 1, tambahWaktu: 20 },
  },
] as const;

export const PELUANG_LAYANAN = 0.1;

function cariKhusus(nama: string): SpekKhusus | null {
  return KHUSUS_LAIN.find((k) => k.nama === nama) ?? (KHUSUS.find((k) => k.nama === nama) as SpekKhusus | undefined) ?? null;
}

/** Memilih jenis cucian istimewa untuk pelanggan baru: acara kawasan, hari besar, layanan alat, lalu cucian khusus biasa. */
function pilihSpesial(s: SimulasiState): { k: SpekKhusus; layanan: string | null; kilat: boolean } | null {
  const ev = s.eventMusim ? EVENT_MUSIM[s.eventMusim] : null;
  if (ev && acak(s) < PELUANG_EVENT) return { k: ev.item, layanan: null, kilat: ev.kilat };
  const kaw = s.acaraKawasan && s.acaraKawasan.lokasi === s.lokasi ? infoAcaraKawasan(s.acaraKawasan.id) : null;
  if (kaw && acak(s) < 0.4) {
    const k = cariKhusus(kaw.khusus);
    if (k) return { k, layanan: null, kilat: kaw.kilat };
  }
  const besar = kalender(hari(s.menit)).besar;
  if (besar?.khusus && acak(s) < 0.3) {
    const k = cariKhusus(besar.khusus);
    if (k) return { k, layanan: null, kilat: false };
  }
  for (const id of s.alat ?? []) {
    const l = LAYANAN.find((x) => x.id === id);
    if (l && acak(s) < PELUANG_LAYANAN) return { k: l.item as unknown as SpekKhusus, layanan: id, kilat: false };
  }
  if (acak(s) < 0.12) return { k: KHUSUS[Math.floor(acak(s) * KHUSUS.length)], layanan: null, kilat: false };
  return null;
}

export function aksiBeliAlat(masuk: SimulasiState, id: string): HasilAksi {
  const l = LAYANAN.find((x) => x.id === id);
  if (!l) return gagal(masuk, 'Layanan tidak ada.');
  if (masuk.alat.includes(id)) return gagal(masuk, 'Cabang ini sudah punya alatnya.');
  if (level(masuk) < l.minLevel) return gagal(masuk, `Layanan ${l.nama} terbuka di level ${l.minLevel}.`);
  if (masuk.uang < l.harga) return gagal(masuk, 'Uang tidak cukup.');
  const s = structuredClone(masuk);
  s.uang -= l.harga;
  s.biayaDibayar += l.harga;
  catatKeluar(s, l.harga);
  s.alat.push(id);
  catat(s, `${l.alat} dipasang. Cabang ini sekarang menerima ${l.nama.toLowerCase()}.`);
  return { state: s, pesan: `${l.alat} terpasang. Pelanggan ${l.item.nama.toLowerCase()} mulai berdatangan.` };
}

/* ---------- Daftar harga ---------- */

export const HARGA_MIN = 70;
export const HARGA_MAKS = 150;

/** Harga lebih mahal mengurangi pelanggan; reputasi tinggi membuat pelanggan lebih rela membayar. */
export function faktorHarga(s: SimulasiState): number {
  const h = (s.hargaPersen ?? 100) / 100;
  const peka = 1.6 - 0.9 * (s.reputasi / 100);
  return jepit(1 - (h - 1) * peka, 0.25, 1.6);
}

export function aksiAturHarga(masuk: SimulasiState, persen: number): HasilAksi {
  const p = jepit(Math.round(persen / 5) * 5, HARGA_MIN, HARGA_MAKS);
  if (p === masuk.hargaPersen) return gagal(masuk, 'Harga tidak berubah.');
  const s = structuredClone(masuk);
  s.hargaPersen = p;
  catat(s, `Daftar harga diubah menjadi ${p}% dari harga dasar.`);
  return { state: s, pesan: `Harga ${p}% dari harga dasar. Pelanggan ${faktorHarga(s) >= 1 ? 'bertambah' : 'berkurang'} sekitar ${Math.abs(Math.round((faktorHarga(s) - 1) * 100))}%.` };
}

/* ---------- Pemasok deterjen ---------- */

export const PEMASOK: Record<Pemasok, { nama: string; harga: number; bintang: number; noda: number; komplain: number; alasan: string; ket: string }> = {
  hemat: { nama: 'Sabun curah hemat', harga: 150000, bintang: 0, noda: 4, komplain: 0.05, alasan: 'Noda samar masih terlihat', ket: 'Murah, tapi noda kurang bersih dan baju lebih sering luntur.' },
  standar: { nama: 'Deterjen standar', harga: HARGA_DETERJEN, bintang: 0.5, noda: MENIT_NODA_DETERJEN, komplain: 0, alasan: 'Noda hilang bersih', ket: 'Seimbang antara harga dan hasil.' },
  premium: { nama: 'Deterjen premium', harga: 400000, bintang: 1, noda: 1, komplain: -0.01, alasan: 'Noda hilang dan wangi premium', ket: 'Mahal, noda paling cepat hilang, ulasan lebih bagus.' },
};

export function hargaDeterjen(s: SimulasiState): number {
  const gudang = daftarCabang(s).some((c) => dekatFasilitas(c.lokasi, 'gudang')) ? DISKON_GUDANG : 1;
  return Math.round((PEMASOK[s.pemasok ?? 'standar'].harga * (s.indeks ?? 1) * gudang) / 1000) * 1000;
}

export function aksiAturPemasok(masuk: SimulasiState, id: Pemasok): HasilAksi {
  if (!PEMASOK[id]) return gagal(masuk, 'Pemasok tidak ada.');
  if (masuk.pemasok === id) return gagal(masuk, 'Sudah memakai pemasok ini.');
  const s = structuredClone(masuk);
  s.pemasok = id;
  catat(s, `Pemasok deterjen diganti: ${PEMASOK[id].nama}, Rp ${PEMASOK[id].harga.toLocaleString('id-ID')} per 5 takaran.`);
  return { state: s, pesan: `Sekarang memakai ${PEMASOK[id].nama.toLowerCase()}.` };
}

/* ---------- Sifat staf ---------- */

export const NAMA_SIFAT: Record<SifatStaf, string> = { biasa: 'Biasa', rajin: 'Rajin', ceroboh: 'Ceroboh', ramah: 'Ramah', cepat: 'Cepat' };
export const KET_SIFAT: Record<SifatStaf, string> = {
  biasa: 'Bekerja sewajarnya.',
  rajin: 'Tenaga lebih awet, energi terpakai 30% lebih sedikit.',
  ceroboh: 'Kadang membuat pakaian luntur atau tertukar, memicu komplain.',
  ramah: 'Pelanggan yang dilayaninya memberi bintang lebih baik.',
  cepat: 'Mesin yang diurusnya selesai lebih cepat.',
};
export const BIAYA_LATIH = 750000;

function sifatAcak(s: SimulasiState): SifatStaf {
  const r = acak(s);
  return r < 0.22 ? 'rajin' : r < 0.4 ? 'ceroboh' : r < 0.6 ? 'ramah' : r < 0.75 ? 'cepat' : 'biasa';
}

function porsiSifat(s: SimulasiState, peran: PeranStaf, sifat: SifatStaf): number {
  const daftar = s.sifat?.[peran] ?? [];
  if (daftar.length === 0) return 0;
  return daftar.filter((x) => x === sifat).length / daftar.length;
}

export function aksiLatihStaf(masuk: SimulasiState, peran: PeranStaf, i: number): HasilAksi {
  const sifat = masuk.sifat[peran]?.[i];
  if (!sifat) return gagal(masuk, 'Staf tidak ada.');
  if (sifat !== 'ceroboh' && sifat !== 'biasa') return gagal(masuk, `Staf ini sudah ${NAMA_SIFAT[sifat].toLowerCase()}.`);
  if (masuk.uang < BIAYA_LATIH) return gagal(masuk, 'Uang tidak cukup untuk pelatihan.');
  const s = structuredClone(masuk);
  s.uang -= BIAYA_LATIH;
  s.biayaDibayar += BIAYA_LATIH;
  catatKeluar(s, BIAYA_LATIH);
  const baru: SifatStaf = sifat === 'ceroboh' ? 'biasa' : 'rajin';
  s.sifat[peran][i] = baru;
  s.stafInfo[peran].xp += 10;
  catat(s, `${NAMA_PERAN[peran]} ikut pelatihan: dari ${NAMA_SIFAT[sifat].toLowerCase()} jadi ${NAMA_SIFAT[baru].toLowerCase()}.`);
  return { state: s, pesan: `Pelatihan selesai. Staf sekarang ${NAMA_SIFAT[baru].toLowerCase()}.` };
}

export function aksiBerhentikan(masuk: SimulasiState, peran: PeranStaf, i: number): HasilAksi {
  if (!masuk.sifat[peran]?.[i]) return gagal(masuk, 'Staf tidak ada.');
  if (masuk.uang < GAJI_HARIAN) return gagal(masuk, 'Uang tidak cukup untuk pesangon.');
  const s = structuredClone(masuk);
  s.sifat[peran].splice(i, 1);
  if (peran === 'laundry') s.stafLaundry -= 1;
  else if (peran === 'antar') {
    s.stafAntar -= 1;
    // Kurir yang paling cepat kembali yang diberhentikan.
    const k = s.kurirBebas.indexOf(Math.min(...s.kurirBebas));
    s.kurirBebas.splice(k, 1);
  } else s.stafKasir -= 1;
  s.uang -= GAJI_HARIAN;
  s.biayaDibayar += GAJI_HARIAN;
  catatKeluar(s, GAJI_HARIAN);
  catat(s, `${NAMA_PERAN[peran]} diberhentikan dengan pesangon Rp ${GAJI_HARIAN.toLocaleString('id-ID')}.`);
  return { state: s, pesan: `${NAMA_PERAN[peran]} diberhentikan. Pesangon ${rupiahKecil(GAJI_HARIAN)}.` };
}

/* ---------- Komplain dan ganti rugi ---------- */

export const MASALAH_KOMPLAIN = ['Baju luntur', 'Pakaian tertukar', 'Kancing copot', 'Ada noda baru', 'Kaos menyusut'];
export const PELUANG_VIRAL = 0.5;
export const MENIT_VIRAL = 720;
export const FAKTOR_VIRAL = 0.7;

export function peluangKomplain(s: SimulasiState, p: Pesanan): number {
  const ceroboh = (s.sifat?.laundry ?? []).filter((x) => x === 'ceroboh').length
    + (p.diantar ? (s.sifat?.antar ?? []).filter((x) => x === 'ceroboh').length : 0);
  const sabun = p.pakaiDeterjen ? PEMASOK[s.pemasok ?? 'standar'].komplain : 0;
  return Math.max(0, (0.02 + 0.05 * ceroboh + sabun) * (punyaProduksi(s, 'sortir') ? 0.5 : 1));
}

function cekKomplain(s: SimulasiState, p: Pesanan): void {
  if (acak(s) >= peluangKomplain(s, p)) return;
  s.idKomplain += 1;
  const masalah = MASALAH_KOMPLAIN[Math.floor(acak(s) * MASALAH_KOMPLAIN.length)];
  const k: Komplain = {
    id: s.idKomplain,
    palsu: acak(s) < PELUANG_KLAIM_PALSU,
    nama: p.nama,
    masalah,
    harga: p.harga,
    nilai: Math.max(30000, Math.round((p.harga * 0.6) / 1000) * 1000),
    berlaku: s.menit + 180,
    lokasi: s.lokasi,
  };
  s.komplain.push(k);
  catat(s, `${p.nama} komplain: ${masalah.toLowerCase()}. Tanggapi dalam 3 jam.`);
}

export function biayaKomplain(k: Komplain, pilihan: PilihanKomplain): number {
  return pilihan === 'ganti' ? k.nilai : pilihan === 'maaf' ? Math.round((k.nilai * 0.3) / 1000) * 1000 : 0;
}

function selesaikanKomplain(s: SimulasiState, k: Komplain, pilihan: PilihanKomplain, kedaluwarsa = false): string {
  s.komplain = s.komplain.filter((x) => x.id !== k.id);
  const biaya = biayaKomplain(k, pilihan);
  if (biaya > 0) {
    s.uang -= biaya;
    s.biayaDibayar += biaya;
    catatKeluar(s, biaya);
  }
  if (pilihan === 'ganti') {
    s.reputasi = jepit(s.reputasi + 1, 0, 100);
    catat(s, `Ganti rugi Rp ${biaya.toLocaleString('id-ID')} untuk ${k.nama}. Ia terkesan, reputasi +1.`);
    return `${k.nama} menerima ganti rugi dan malah memuji tokomu. Reputasi +1.`;
  }
  if (pilihan === 'maaf') {
    const kecewa = acak(s) < 0.3;
    if (kecewa) s.reputasi = jepit(s.reputasi - 1, 0, 100);
    catat(s, `Minta maaf ke ${k.nama} dan memberi voucher Rp ${biaya.toLocaleString('id-ID')}.${kecewa ? ' Ia masih agak kecewa, reputasi -1.' : ' Ia memaafkan.'}`);
    return kecewa ? `${k.nama} menerima voucher tapi masih kecewa. Reputasi -1.` : `${k.nama} memaafkan dan menerima voucher.`;
  }
  const viral = acak(s) < PELUANG_VIRAL;
  if (viral) {
    s.reputasi = jepit(s.reputasi - 8, 0, 100);
    s.viral = MENIT_VIRAL;
    catat(s, `${k.nama} ${kedaluwarsa ? 'tidak ditanggapi' : 'diabaikan'} dan mengunggah keluhannya. Viral di media sosial! Reputasi -8, pelanggan berkurang 12 jam.`);
    return 'Keluhannya viral di media sosial. Reputasi -8 dan pelanggan berkurang selama 12 jam.';
  }
  s.reputasi = jepit(s.reputasi - 2, 0, 100);
  catat(s, `Komplain ${k.nama} ${kedaluwarsa ? 'tidak ditanggapi' : 'diabaikan'}. Ia bercerita ke teman-temannya, reputasi -2.`);
  return 'Komplain diabaikan. Reputasi -2.';
}

export function aksiKomplain(masuk: SimulasiState, id: number, pilihan: PilihanKomplain): HasilAksi {
  const k = masuk.komplain.find((x) => x.id === id);
  if (!k) return gagal(masuk, 'Komplain sudah tidak ada.');
  if (pilihan === 'periksa') return periksaKomplain(masuk, id);
  if (masuk.uang < biayaKomplain(k, pilihan)) return gagal(masuk, 'Uang tidak cukup.');
  const s = structuredClone(masuk);
  const pesan = selesaikanKomplain(s, s.komplain.find((x) => x.id === id)!, pilihan);
  return { state: s, pesan };
}

/* ---------- Pelanggan unik ---------- */

export const PELUANG_TOKOH = 0.05;
export const TOKOH = [
  {
    id: 'ningsih', nama: 'Bu Ningsih', ket: 'Ibu-ibu ramah yang suka bercerita. Kalau puas, ia mempromosikan tokomu ke tetangga.',
    cerita: [
      'Bu Ningsih mampir pertama kali, katanya disarankan tetangga.',
      'Bu Ningsih membawa cucian cucunya yang baru pulang berkemah.',
      'Bu Ningsih bercerita tentang laundry-mu di arisan RT.',
      'Bu Ningsih sekarang jadi juru bicara tak resmi laundry-mu.',
    ],
  },
  {
    id: 'arif', nama: 'Mas Arif', ket: 'Mahasiswa tingkat akhir. Kadang bayar belakangan, tapi saat melunasi selalu ditambah 10%.',
    cerita: [
      'Mas Arif datang dengan setumpuk kaos, katanya sedang mengejar skripsi.',
      'Mas Arif membawa kemeja untuk bimbingan dengan dosen.',
      'Mas Arif mencucikan kemeja untuk sidang skripsi. Doakan lulus!',
      'Mas Arif lulus! Ia mampir membawa cerita wisudanya.',
    ],
  },
  {
    id: 'darto', nama: 'Pak Haji Darto', ket: 'Juragan batik yang dermawan. Memberi tip 30% kalau puas.',
    cerita: [
      'Pak Haji Darto mencoba laundry-mu untuk kain batik dagangannya.',
      'Pak Haji Darto memuji lipatan batiknya rapi.',
      'Pak Haji Darto bilang akan menitipkan kain untuk pameran batik.',
      'Pak Haji Darto memanggilmu "juragan laundry" di depan teman-temannya.',
    ],
  },
  {
    id: 'vina', nama: 'Mbak Vina', ket: 'Selebgram lokal. Ulasannya dibaca ribuan pengikut, pengaruhnya ke reputasi tiga kali lipat.',
    cerita: [
      'Mbak Vina datang sambil merekam video untuk pengikutnya.',
      'Mbak Vina mengulas laundry-mu di story-nya.',
      'Mbak Vina mengajak teman sesama selebgram mencoba laundry-mu.',
      'Mbak Vina menyebut laundry-mu "langganan wajib" di videonya.',
    ],
  },
  {
    id: 'slamet', nama: 'Kakek Slamet', ket: 'Pensiunan guru yang pelupa. Sering lama mengambil cucian, tapi suka membawakan kue untuk staf.',
    cerita: [
      'Kakek Slamet datang membawa sarung dan kemeja batik.',
      'Kakek Slamet lupa jadwal mengambil, lalu datang membawa kue untuk staf.',
      'Kakek Slamet bercerita masa mudanya jadi guru di kampung.',
      'Kakek Slamet bilang laundry-mu seperti rumah kedua baginya.',
    ],
  },
] as const;

function kunjunganTokoh(s: SimulasiState, id: string, bintang: number): void {
  const t = TOKOH.find((x) => x.id === id);
  if (!t) return;
  const k = s.tokohKunjungan[id] ?? 0;
  if (k < 0) return;
  catat(s, t.cerita[Math.min(k, t.cerita.length - 1)]);
  s.tokohKunjungan[id] = k + 1;
  kirimChat(s, t.nama, id, bintang >= 4 ? PESAN_PUAS[id] ?? 'Makasih ya, cuciannya bersih!' : 'Hmm, kali ini kurang memuaskan.', null);
  if (id === 'ningsih' && bintang >= 4) {
    s.promosiSisa = Math.max(s.promosiSisa, 240);
    s.promosiTingkat = Math.max(s.promosiTingkat, 0.015);
    catat(s, 'Bu Ningsih bercerita ke tetangga: pelanggan bertambah 4 jam seperti promosi gratis.');
  }
  if (id === 'slamet') {
    for (const info of Object.values(s.stafInfo)) info.energi = Math.min(100, info.energi + 15);
    catat(s, 'Kue dari Kakek Slamet membuat staf bersemangat lagi, energi +15.');
  }
  if (bintang <= 2) {
    s.tokohKunjungan[id] = -1;
    catat(s, `${t.nama} kecewa dan tidak akan datang lagi.`);
  }
}

/* ---------- Saingan di peta ---------- */

const NAMA_SAINGAN = ['CleanKu', 'Laundry Kilat 24', 'WashMart', 'Cucian Mama', 'BersihPol', 'Laundry Wangi Jaya'];
export const MAKS_SAINGAN = 2;
export const KALI_AMBIL_ALIH = 1.3;

function jarakBlok(a: string, b: string): number {
  const x = infoLokasi(a);
  const y = infoLokasi(b);
  if (x.kota !== y.kota) return 99;
  return Math.abs(x.blok[0] - y.blok[0]) + Math.abs(x.blok[1] - y.blok[1]);
}

/** Saingan merebut pelanggan cabang dalam jarak 2 blok (penuh) sampai 4 blok (separuh). Promosi yang aktif mengurangi pengaruhnya separuh. */
export function faktorSaingan(s: SimulasiState): number {
  let f = 1;
  for (const r of s.saingan ?? []) {
    const d = jarakBlok(r.lokasi, s.lokasi ?? 'pusat');
    let e = d <= 2 ? r.kuat : d <= 4 ? (1 + r.kuat) / 2 : 1;
    if (s.promosiSisa > 0) e = 1 - (1 - e) * 0.5;
    f *= e;
  }
  return f;
}

export function hargaAmbilAlih(lokasi: string): number {
  return Math.round((infoLokasi(lokasi).harga * KALI_AMBIL_ALIH) / 500000) * 500000;
}

function munculSaingan(s: SimulasiState): void {
  const bebas = LOKASI.filter((l) => l.id !== 'pusat' && kotaTerbuka(s, l.kota) && cabangDi(s, l.id) < 0 && !s.saingan.some((r) => r.lokasi === l.id));
  if (bebas.length === 0) return;
  const l = bebas[Math.floor(acak(s) * bebas.length)];
  const nama = NAMA_SAINGAN[Math.floor(acak(s) * NAMA_SAINGAN.length)];
  const r = { lokasi: l.id, nama, tahan: 12 + Math.floor(acak(s) * 10), kuat: Math.round((0.75 + acak(s) * 0.1) * 100) / 100 };
  s.saingan.push(r);
  catat(s, `${nama} membuka laundry di ${l.nama}. Cabang di dekatnya kehilangan pelanggan.`);
}

/** Saingan melemah tiap hari, lebih cepat bila reputasimu tinggi, ada promosi, atau hargamu murah. */
function tutupSaingan(s: SimulasiState): void {
  const kurang = 1 + (s.reputasi >= 70 ? 1 : 0) + (s.promosiHari > 0 ? 1 : 0) + ((s.hargaPersen ?? 100) <= 90 ? 1 : 0);
  for (const r of s.saingan) r.tahan -= kurang;
  for (const r of s.saingan.filter((x) => x.tahan <= 0)) {
    s.sainganKalah += 1;
    if (r.bos) s.adeganBos = 'kalah';
    catat(s, `${r.nama} di ${infoLokasi(r.lokasi).nama} bangkrut dan tutup. Lahannya dijual lagi.`);
  }
  s.saingan = s.saingan.filter((x) => x.tahan > 0);
}

export function aksiAmbilAlih(masuk: SimulasiState, lokasi: string): HasilAksi {
  const r = masuk.saingan.find((x) => x.lokasi === lokasi);
  if (!r) return gagal(masuk, 'Tidak ada saingan di sana.');
  const l = infoLokasi(lokasi);
  if (level(masuk) < l.minLevel) return gagal(masuk, `Butuh level ${l.minLevel} untuk membuka cabang ${l.nama}.`);
  const biaya = hargaAmbilAlih(lokasi);
  if (masuk.uang < biaya) return gagal(masuk, 'Uang tidak cukup untuk mengambil alih.');
  const s = structuredClone(masuk);
  s.uang -= biaya;
  s.biayaDibayar += biaya;
  catatKeluar(s, biaya);
  s.saingan = s.saingan.filter((x) => x.lokasi !== lokasi);
  s.sainganKalah += 1;
  if (r.bos) s.adeganBos = 'kalah';
  bukaCabang(s, lokasi);
  s.reputasi = jepit(s.reputasi + 2, 0, 100);
  catat(s, `${r.nama} diambil alih seharga Rp ${biaya.toLocaleString('id-ID')} dan jadi cabang ${l.nama}. Pelanggannya ikut pindah, reputasi +2.`);
  return { state: s, pesan: `${r.nama} kini cabangmu di ${l.nama}.` };
}

/* ---------- Cabang: buka, statistik, jalankan di cabang lain ---------- */

function statBaru(): StatCabang {
  return { masukHari: 0, masukTotal: 0, selesaiHari: 0, selesaiTotal: 0, telatHari: 0, telatTotal: 0 };
}

function catatStat(s: SimulasiState, n: number): void {
  if (n > 0) s.omzetBulan = (s.omzetBulan ?? 0) + n;
  if (!s.stat || n <= 0) return;
  s.stat.masukHari += n;
  s.stat.masukTotal += n;
}

function bukaCabang(s: SimulasiState, lokasi: string): void {
  simpanAktif(s);
  s.cabang.push({
    lokasi,
    mesin: mesinAwal(s),
    pesanan: [],
    ruangan: 1,
    stafLaundry: 0,
    stafAntar: 0,
    stafKasir: 0,
    stafInfo: infoStafBaru(),
    kasirTolakKilat: false,
    dekorasi: [],
    kurirBebas: [],
    alat: [],
    sifat: { laundry: [], antar: [], kasir: [] },
    stat: statBaru(),
    ...bawaanCabang(),
  });
  pasangCabang(s, s.cabang.length - 1);
}

function rekapCabang(s: SimulasiState): NonNullable<LaporanHari['perCabang']> {
  const hasil = daftarCabang(s).map((c) => ({
    lokasi: c.lokasi,
    masuk: Math.round(c.stat?.masukHari ?? 0),
    selesai: c.stat?.selesaiHari ?? 0,
    telat: c.stat?.telatHari ?? 0,
    staf: c.stafLaundry + c.stafAntar + (c.stafKasir ?? 0),
  }));
  for (const c of daftarCabang(s)) {
    if (!c.stat) continue;
    c.stat.masukHari = 0;
    c.stat.selesaiHari = 0;
    c.stat.telatHari = 0;
  }
  return hasil;
}

/** Menjalankan fn dengan cabang di lokasi itu sebagai cabang aktif sementara. */
function diCabang(s: SimulasiState, lokasi: string, fn: () => void): boolean {
  const i = cabangDi(s, lokasi);
  if (i < 0) return false;
  if (i === s.cabangAktif) {
    fn();
    return true;
  }
  const aktif = s.cabangAktif;
  simpanAktif(s);
  pasangCabang(s, i);
  awalanCatat = `[${infoLokasi(lokasi).nama}] `;
  try {
    fn();
  } finally {
    awalanCatat = '';
    simpanAktif(s);
    pasangCabang(s, aktif);
  }
  return true;
}

/* ---------- Kontrak B2B ---------- */

const KLIEN = [
  { nama: 'Hotel Melati', kain: 'Sprei dan handuk hotel', ikon: 'handuk' },
  { nama: 'RS Sehat Sentosa', kain: 'Linen rumah sakit', ikon: 'handuk' },
  { nama: 'Restoran Padang Sederhana', kain: 'Taplak dan serbet', ikon: 'handuk' },
  { nama: 'Salon Cantik Ayu', kain: 'Handuk salon', ikon: 'handuk' },
  { nama: 'Kos Putri Mawar', kain: 'Sprei kos', ikon: 'handuk' },
  { nama: 'Bengkel Jaya Motor', kain: 'Wearpack bengkel', ikon: 'kaos' },
  { nama: 'Sanggar Tari Kencana', kain: 'Kostum tari', ikon: 'gantungan' },
];
export const LEVEL_KONTRAK = 4;
export const MAKS_PERINGATAN = 3;

export function maksKontrak(s: SimulasiState): number {
  return Math.min(4, 1 + Math.floor((s.cabang?.length ?? 1) / 2));
}

function awalHari(menit: number): number {
  return Math.floor(menit / 1440) * 1440;
}

function buatTawaranKontrak(s: SimulasiState): Kontrak {
  const klien = KLIEN[Math.floor(acak(s) * KLIEN.length)];
  const cabang = daftarCabang(s);
  const c = cabang[Math.floor(acak(s) * cabang.length)];
  const kg = 5 + Math.floor(acak(s) * 4);
  const perKg = 26000 + Math.floor(acak(s) * 5) * 2000;
  const hariKontrak = [5, 7, 10][Math.floor(acak(s) * 3)];
  s.idKontrak += 1;
  return {
    id: s.idKontrak,
    nama: klien.nama,
    kain: klien.kain,
    ikon: klien.ikon,
    lokasi: c.lokasi,
    kg,
    perKg,
    jam: 360 + Math.floor(acak(s) * 5) * 60,
    hari: hariKontrak,
    sisaHari: hariKontrak,
    denda: Math.round((kg * perKg * 0.6) / 1000) * 1000,
    peringatan: 0,
    berlaku: s.menit + 1440 * 2,
  };
}

export function bonusKontrak(k: Kontrak): number {
  return k.kg * k.perKg * 2;
}

/** Kiriman harian klien masuk antrean cabang yang ditunjuk. */
function kirimKontrak(s: SimulasiState, k: Kontrak): void {
  const tenggat = awalHari(s.menit) + k.jam;
  if (tenggat - s.menit < 120) return;
  diCabang(s, k.lokasi, () => {
    s.jumlahPesanan += 1;
    s.pesanan.push({
      id: s.jumlahPesanan,
      nama: k.nama,
      kain: k.kain,
      ikon: k.ikon,
      kg: k.kg,
      noda: 1,
      harga: k.kg * k.perKg,
      tenggat,
      fase: 0,
      status: 'antrian',
      mesinId: null,
      diantar: true,
      kilat: false,
      khusus: 'Kontrak',
      minLevel: 1,
      putaranCuci: 1,
      datang: s.menit,
      pakaiDeterjen: false,
      langganan: false,
      member: false,
      kontrak: k.id,
      tokoh: null,
      layanan: null,
    });
    catat(s, `Kiriman ${k.nama} masuk: ${k.kain} ${k.kg} kg, selesai sebelum ${waktu(tenggat)}.`);
  });
}

function dendaKontrak(s: SimulasiState, id: number): void {
  const k = s.kontrak.find((x) => x.id === id);
  if (!k) return;
  s.uang -= k.denda;
  s.biayaDibayar += k.denda;
  catatKeluar(s, k.denda);
  k.peringatan += 1;
  if (k.peringatan >= MAKS_PERINGATAN) {
    s.kontrak = s.kontrak.filter((x) => x.id !== id);
    s.reputasi = jepit(s.reputasi - 5, 0, 100);
    catat(s, `${k.nama} memutus kontrak setelah ${MAKS_PERINGATAN} kali telat. Denda Rp ${k.denda.toLocaleString('id-ID')}, reputasi -5.`);
  } else {
    catat(s, `Kiriman ${k.nama} telat. Denda Rp ${k.denda.toLocaleString('id-ID')}, peringatan ${k.peringatan}/${MAKS_PERINGATAN}.`);
  }
}

/** Saat tutup: masa kontrak berkurang sehari. Kontrak yang tuntas tanpa telat memberi bonus. */
function tutupKontrak(s: SimulasiState): void {
  for (const k of s.kontrak) k.sisaHari -= 1;
  for (const k of s.kontrak.filter((x) => x.sisaHari <= 0)) {
    s.kontrakSelesai += 1;
    if (k.peringatan === 0) {
      const bonus = bonusKontrak(k);
      s.uang += bonus;
      catatMasuk(s, bonus);
      catat(s, `Kontrak ${k.nama} tuntas tanpa telat. Bonus kepercayaan Rp ${bonus.toLocaleString('id-ID')}.`);
    } else {
      catat(s, `Kontrak ${k.nama} selesai.`);
    }
  }
  s.kontrak = s.kontrak.filter((x) => x.sisaHari > 0);
}

export function aksiTerimaKontrak(masuk: SimulasiState, id: number): HasilAksi {
  const t = masuk.tawaranKontrak.find((x) => x.id === id);
  if (!t || t.berlaku <= masuk.menit) return gagal(masuk, 'Tawaran sudah tidak berlaku.');
  if (masuk.kontrak.length >= maksKontrak(masuk)) return gagal(masuk, `Maksimal ${maksKontrak(masuk)} kontrak sekaligus. Buka cabang untuk menambah.`);
  if (cabangDi(masuk, t.lokasi) < 0) return gagal(masuk, 'Cabang tujuan tidak ada.');
  const s = structuredClone(masuk);
  const k = s.tawaranKontrak.find((x) => x.id === id)!;
  s.tawaranKontrak = s.tawaranKontrak.filter((x) => x.id !== id);
  s.kontrak.push(k);
  catat(s, `Kontrak dengan ${k.nama} ditandatangani: ${k.kg} kg per hari selama ${k.hari} hari di cabang ${infoLokasi(k.lokasi).nama}.`);
  kirimKontrak(s, k);
  return { state: s, pesan: `Kontrak ${k.nama} mulai. Kiriman ${k.kg} kg tiap pagi, selesai sebelum ${waktu(k.jam)}.` };
}

export function aksiTolakKontrak(masuk: SimulasiState, id: number): HasilAksi {
  if (!masuk.tawaranKontrak.some((x) => x.id === id)) return gagal(masuk, 'Tawaran tidak ada.');
  const s = structuredClone(masuk);
  const t = s.tawaranKontrak.find((x) => x.id === id)!;
  s.tawaranKontrak = s.tawaranKontrak.filter((x) => x.id !== id);
  catat(s, `Tawaran kontrak ${t.nama} ditolak.`);
  return { state: s, pesan: `Tawaran ${t.nama} ditolak.` };
}

/* ---------- Waralaba ---------- */

export const LEVEL_WARALABA = 8;
export const MAKS_WARALABA = 3;
const MITRA = ['Pak Yusuf', 'Bu Lestari', 'Mas Bayu', 'Ibu Wulan', 'Koh Hendra', 'Kak Nita'];
const KOTA_MITRA = ['Bekasi', 'Depok', 'Bogor', 'Malang', 'Solo', 'Semarang', 'Medan', 'Makassar'];

export function syaratWaralaba(s: SimulasiState): boolean {
  return level(s) >= LEVEL_WARALABA && (s.cabang?.length ?? 1) >= 3 && s.reputasi >= 70;
}

function buatTawaranWaralaba(s: SimulasiState): Waralaba {
  s.idWaralaba += 1;
  const hariKontrak = 30;
  return {
    id: s.idWaralaba,
    nama: MITRA[Math.floor(acak(s) * MITRA.length)],
    kota: KOTA_MITRA[Math.floor(acak(s) * KOTA_MITRA.length)],
    biaya: (5 + Math.floor(acak(s) * 11)) * 1000000,
    royalti: (200 + Math.floor(acak(s) * 9) * 50) * 1000,
    hari: hariKontrak,
    sisaHari: hariKontrak,
    dibayar: 0,
    kecewa: 0,
    berlaku: s.menit + 1440 * 2,
  };
}

/** Royalti harian dari mitra waralaba mengikuti reputasi merekmu. */
export function royaltiHariIni(s: SimulasiState, w: Waralaba): number {
  return Math.round((w.royalti * jepit(s.reputasi / 80, 0.3, 1.3)) / 1000) * 1000;
}

function bayarRoyalti(s: SimulasiState): number {
  let total = 0;
  for (const w of s.waralaba) {
    const r = royaltiHariIni(s, w);
    s.uang += r;
    w.dibayar += r;
    total += r;
    w.sisaHari -= 1;
    w.kecewa = s.reputasi < 45 ? w.kecewa + 1 : 0;
    if (w.kecewa >= 3) {
      w.sisaHari = 0;
      catat(s, `${w.nama} di ${w.kota} memutus waralaba karena reputasi merekmu turun.`);
    } else if (w.sisaHari <= 0) {
      catat(s, `Kontrak waralaba ${w.nama} di ${w.kota} selesai. Total royalti Rp ${w.dibayar.toLocaleString('id-ID')}.`);
    }
  }
  if (total > 0) {
    catatMasuk(s, total);
    catat(s, `Royalti waralaba masuk Rp ${total.toLocaleString('id-ID')}.`);
  }
  s.waralaba = s.waralaba.filter((w) => w.sisaHari > 0);
  return total;
}

export function aksiTerimaWaralaba(masuk: SimulasiState, id: number): HasilAksi {
  const t = masuk.tawaranWaralaba.find((x) => x.id === id);
  if (!t || t.berlaku <= masuk.menit) return gagal(masuk, 'Tawaran sudah tidak berlaku.');
  if (masuk.waralaba.length >= MAKS_WARALABA) return gagal(masuk, `Maksimal ${MAKS_WARALABA} mitra waralaba sekaligus.`);
  const s = structuredClone(masuk);
  const w = s.tawaranWaralaba.find((x) => x.id === id)!;
  s.tawaranWaralaba = s.tawaranWaralaba.filter((x) => x.id !== id);
  s.waralaba.push(w);
  s.waralabaTotal += 1;
  s.uang += w.biaya;
  catatMasuk(s, w.biaya);
  catat(s, `Lisensi ${s.profil.laundry} dijual ke ${w.nama} di ${w.kota}. Biaya lisensi Rp ${w.biaya.toLocaleString('id-ID')}, royalti sekitar Rp ${w.royalti.toLocaleString('id-ID')} per hari.`);
  return { state: s, pesan: `${s.profil.laundry} buka di ${w.kota}! Biaya lisensi ${rupiahKecil(w.biaya)} masuk.` };
}

export function aksiTolakWaralaba(masuk: SimulasiState, id: number): HasilAksi {
  if (!masuk.tawaranWaralaba.some((x) => x.id === id)) return gagal(masuk, 'Tawaran tidak ada.');
  const s = structuredClone(masuk);
  s.tawaranWaralaba = s.tawaranWaralaba.filter((x) => x.id !== id);
  return { state: s, pesan: 'Tawaran waralaba ditolak.' };
}

/* ---------- Cerita bab demi bab ---------- */

export const MISI: Array<{ judul: string; teks: string; hadiah: number; cek: (s: SimulasiState) => boolean }> = [
  { judul: 'Bab 1 · Buka pintu', teks: 'Selesaikan 10 pesanan pertamamu.', hadiah: 500000, cek: (s) => s.selesai >= 10 },
  {
    judul: 'Bab 2 · Punya tim', teks: 'Rekrut staf laundry dan staf kasir.', hadiah: 800000,
    cek: (s) => daftarCabang(s).some((c) => c.stafLaundry > 0) && daftarCabang(s).some((c) => (c.stafKasir ?? 0) > 0),
  },
  { judul: 'Bab 3 · Klien besar', teks: 'Tuntaskan satu kontrak B2B sampai masa kontraknya habis.', hadiah: 1500000, cek: (s) => s.kontrakSelesai >= 1 },
  { judul: 'Bab 4 · Ekspansi', teks: 'Buka cabang kedua di peta kota.', hadiah: 2000000, cek: (s) => s.cabang.length >= 2 },
  { judul: 'Bab 5 · Kalahkan saingan', teks: 'Bangkrutkan atau ambil alih satu laundry saingan.', hadiah: 3000000, cek: (s) => s.sainganKalah >= 1 },
  {
    judul: 'Bab 6 · Merek terpercaya', teks: 'Capai reputasi 85 dan rata-rata ulasan 4,3 bintang.', hadiah: 3000000,
    cek: (s) => s.reputasi >= 85 && (rataBintang(s) ?? 0) >= 4.3,
  },
  { judul: 'Bab 7 · Waralaba', teks: 'Jual satu lisensi waralaba ke kota lain.', hadiah: 5000000, cek: (s) => s.waralabaTotal >= 1 },
  { judul: 'Bab 8 · Raja laundry kota', teks: 'Miliki 6 cabang.', hadiah: 10000000, cek: (s) => s.cabang.length >= 6 },
];

export function misiAktif(s: SimulasiState): (typeof MISI)[number] | null {
  return MISI[s.misi ?? 0] ?? null;
}

export function aksiKlaimMisi(masuk: SimulasiState): HasilAksi {
  const m = misiAktif(masuk);
  if (!m) return gagal(masuk, 'Semua bab sudah tamat.');
  if (!m.cek(masuk)) return gagal(masuk, 'Tujuan bab ini belum tercapai.');
  const s = structuredClone(masuk);
  s.misi += 1;
  s.uang += m.hadiah;
  catatMasuk(s, m.hadiah);
  catat(s, `${m.judul} tamat. Hadiah Rp ${m.hadiah.toLocaleString('id-ID')}.`);
  const lanjut = misiAktif(s);
  return { state: s, pesan: lanjut ? `${m.judul} tamat! Lanjut ${lanjut.judul}.` : 'Selamat, seluruh cerita tamat. Kamu raja laundry kota!' };
}

/* ---------- Pagi hari di kota ---------- */

function mulaiHariKota(s: SimulasiState): void {
  const kal = kalender(hari(s.menit));
  if (kal.tanggal === 1 || kal.tanggal === 15) catat(s, kal.musim === 'hujan' ? 'Musim hujan dimulai. Hujan lebih sering, pengering bekerja keras.' : 'Musim kemarau dimulai. Cuaca lebih sering cerah.');
  if (kal.besar) catat(s, `${kal.besar.nama}: ${kal.besar.ket}`);

  s.acaraKawasan = null;
  if (acak(s) < 0.35) {
    const a = ACARA_KAWASAN[Math.floor(acak(s) * ACARA_KAWASAN.length)];
    s.acaraKawasan = { id: a.id, lokasi: a.lokasi, sisa: MENIT_BUKA };
    catat(s, `${a.nama} di ${infoLokasi(a.lokasi).nama}: ${a.ket}`);
  }

  // Bab 5 butuh saingan: bila belum ada, satu laundry saingan pasti muncul.
  const butuhSaingan = (s.misi ?? 0) === 4 && s.saingan.length === 0;
  if (level(s) >= 3 && s.saingan.length < MAKS_SAINGAN && (butuhSaingan || acak(s) < 0.12)) munculSaingan(s);

  for (const k of s.kontrak) kirimKontrak(s, k);
  s.tawaranKontrak = s.tawaranKontrak.filter((t) => t.berlaku > s.menit);
  if (level(s) >= LEVEL_KONTRAK && s.tawaranKontrak.length < 2 && s.kontrak.length < maksKontrak(s) && acak(s) < 0.3) {
    const t = buatTawaranKontrak(s);
    s.tawaranKontrak.push(t);
    catat(s, `${t.nama} menawarkan kontrak ${t.kg} kg per hari selama ${t.hari} hari, Rp ${t.perKg.toLocaleString('id-ID')} per kg.`);
  }

  s.tawaranWaralaba = s.tawaranWaralaba.filter((t) => t.berlaku > s.menit);
  if (syaratWaralaba(s) && s.waralaba.length < MAKS_WARALABA && s.tawaranWaralaba.length === 0 && acak(s) < ((s.misi ?? 0) === 6 ? 0.5 : 0.2)) {
    const t = buatTawaranWaralaba(s);
    s.tawaranWaralaba.push(t);
    catat(s, `${t.nama} dari ${t.kota} ingin membeli lisensi waralaba ${s.profil.laundry}.`);
  }
}

/* ---------- Investasi pemilik (aplikasi di ponsel) ---------- */
/*
 * Waktu pasar dipercepat: 1 hari permainan = 1 bulan pasar, supaya imbal hasil terasa.
 * Harga bergerak tiap jam saat toko buka (14 langkah per hari) dengan model log-normal:
 * drift imbal hasil per tahun, volatilitas per tahun, dan faktor pasar bersama per kelas aset.
 * Acak pasar memakai benih sendiri supaya kejadian di toko tidak ikut berubah.
 */

export interface InfoAset {
  id: string;
  kode: string;
  nama: string;
  jenis: JenisAset;
  harga: number;
  /** Imbal hasil harga per tahun. */
  imbal: number;
  /** Volatilitas per tahun. */
  vol: number;
  /** Kupon per tahun untuk obligasi, dibayar tiap hari ke kas. */
  kupon?: number;
  /** Imbal dividen per tahun dari harga pasar, dibayar tiap pagi ke kas. */
  dividen?: number;
  biayaBeli: number;
  biayaJual: number;
  ket: string;
}

export const NAMA_JENIS_ASET: Record<JenisAset, string> = {
  'pasar-uang': 'Pasar uang',
  obligasi: 'Obligasi',
  saham: 'Saham',
  properti: 'Dana properti',
  kripto: 'Kripto',
};

/** Semua nama emiten dan koin fiktif. */
export const ASET: InfoAset[] = [
  { id: 'rdpu', kode: 'RDPU', nama: 'Reksa Dana Pasar Uang Sejahtera', jenis: 'pasar-uang', harga: 1000, imbal: 0.055, vol: 0.004, biayaBeli: 0, biayaJual: 0, ket: 'Risiko sangat rendah dan bisa dicairkan kapan saja. Nilainya naik pelan setiap hari.' },
  { id: 'rdpu2', kode: 'RDPU-S', nama: 'Reksa Dana Pasar Uang Syariah Amanah', jenis: 'pasar-uang', harga: 1000, imbal: 0.05, vol: 0.003, biayaBeli: 0, biayaJual: 0, ket: 'Pasar uang syariah. Stabil, tanpa biaya beli maupun jual.' },
  { id: 'orn', kode: 'ORN-01', nama: 'Obligasi Ritel Negara', jenis: 'obligasi', harga: 1000000, imbal: 0, vol: 0.04, kupon: 0.065, biayaBeli: 0, biayaJual: 0.005, ket: 'Dijamin negara. Kupon 6,5% per tahun masuk kas tiap hari. Harga jual bisa naik turun sedikit.' },
  { id: 'ocb', kode: 'OBL-CB', nama: 'Obligasi Korporasi Cahaya Bangun', jenis: 'obligasi', harga: 1000000, imbal: 0, vol: 0.08, kupon: 0.095, biayaBeli: 0, biayaJual: 0.005, ket: 'Kupon lebih tinggi, 9,5% per tahun, tapi harga lebih goyah karena risiko perusahaan.' },
  { id: 'bntr', kode: 'BNTR', nama: 'Bank Nusantara Tbk', jenis: 'saham', harga: 4500, imbal: 0.1, vol: 0.28, dividen: 0.05, biayaBeli: 0.0015, biayaJual: 0.0025, ket: 'Bank besar yang stabil. Dibeli per lot, 1 lot = 100 lembar.' },
  { id: 'tlkr', kode: 'TLKR', nama: 'Telko Raya Tbk', jenis: 'saham', harga: 3200, imbal: 0.08, vol: 0.25, dividen: 0.06, biayaBeli: 0.0015, biayaJual: 0.0025, ket: 'Operator telekomunikasi. Pergerakannya tenang.' },
  { id: 'swtj', kode: 'SWTJ', nama: 'Sawit Jaya Tbk', jenis: 'saham', harga: 1800, imbal: 0.12, vol: 0.4, dividen: 0.04, biayaBeli: 0.0015, biayaJual: 0.0025, ket: 'Perkebunan. Ikut naik turun harga komoditas.' },
  { id: 'rmhi', kode: 'RMHI', nama: 'Rumah Indah Properti Tbk', jenis: 'saham', harga: 950, imbal: 0.09, vol: 0.45, dividen: 0.02, biayaBeli: 0.0015, biayaJual: 0.0025, ket: 'Pengembang perumahan. Sensitif terhadap suku bunga.' },
  { id: 'cuci', kode: 'CUCI', nama: 'Cuci Bersih Nusantara Tbk', jenis: 'saham', harga: 620, imbal: 0.18, vol: 0.6, biayaBeli: 0.0015, biayaJual: 0.0025, ket: 'Jaringan laundry yang tumbuh cepat. Berpeluang besar, risikonya juga besar.' },
  { id: 'jtol', kode: 'JTOL', nama: 'Jalan Tol Nusa Tbk', jenis: 'saham', harga: 2600, imbal: 0.06, vol: 0.2, dividen: 0.055, biayaBeli: 0.0015, biayaJual: 0.0025, ket: 'Pengelola jalan tol. Pertumbuhan pelan tapi rajin membagi dividen 5,5% per tahun.' },
  { id: 'dire', kode: 'DIRE', nama: 'Dana Properti Nusantara', jenis: 'properti', harga: 100, imbal: 0.02, vol: 0.1, dividen: 0.07, biayaBeli: 0.001, biayaJual: 0.002, ket: 'Dana investasi real estat dari sewa mal dan gudang. Harga cukup stabil, dividen 7% per tahun. Bisa dibeli pecahan.' },
  { id: 'btk', kode: 'BTK', nama: 'Bitkoin', jenis: 'kripto', harga: 1500000000, imbal: 0.3, vol: 0.75, biayaBeli: 0.001, biayaJual: 0.001, ket: 'Kripto terbesar. Bisa dibeli pecahan, mulai Rp 10 ribu. Sangat bergejolak.' },
  { id: 'etr', kode: 'ETR', nama: 'Eterium', jenis: 'kripto', harga: 55000000, imbal: 0.3, vol: 0.9, biayaBeli: 0.001, biayaJual: 0.001, ket: 'Kripto kedua terbesar. Lebih liar dari Bitkoin.' },
  { id: 'dogi', kode: 'DOGI', nama: 'Dogi', jenis: 'kripto', harga: 2500, imbal: 0.2, vol: 1.4, biayaBeli: 0.001, biayaJual: 0.001, ket: 'Koin meme. Bisa melonjak atau anjlok puluhan persen dalam sehari.' },
];

export const LEMBAR_PER_LOT = 100;
export const MIN_INVESTASI = 10000;
export const NOMINAL_OBLIGASI = 1000000;
/** Paket deposito: tenor dalam bulan (= hari permainan) dan bunga per tahun. */
export const PAKET_DEPOSITO = [
  { tenor: 3, bunga: 0.0425 },
  { tenor: 6, bunga: 0.0475 },
  { tenor: 12, bunga: 0.055 },
];
export const MIN_DEPOSITO = 1000000;
export const PAJAK_BUNGA = 0.2;
export const DENDA_CAIR_AWAL = 0.005;
const JAM_PASAR = 14;
const MAKS_RIWAYAT = 60;

export function infoAset(id: string): InfoAset {
  return ASET.find((a) => a.id === id) ?? ASET[0];
}

function acakPasar(v: Investasi): number {
  v.benih = (Math.imul(v.benih, 1664525) + 1013904223) >>> 0;
  return (v.benih + 0.5) / 4294967296;
}

/** Bilangan normal baku dengan Box-Muller. */
function normalPasar(v: Investasi): number {
  return Math.sqrt(-2 * Math.log(acakPasar(v))) * Math.cos(2 * Math.PI * acakPasar(v));
}

function bulatkanHarga(a: InfoAset, h: number): number {
  if (a.jenis === 'saham') return Math.max(50, Math.round(h));
  if (a.jenis === 'pasar-uang' || a.jenis === 'properti') return Math.round(h * 100) / 100;
  if (a.jenis === 'obligasi') return Math.round(h);
  return h >= 1000 ? Math.round(h) : Math.max(0.01, Math.round(h * 100) / 100);
}

export function investasiAwal(benih: number): Investasi {
  const v: Investasi = {
    benih: (benih ^ 0x9e3779b9) >>> 0,
    harga: {}, hargaPagi: {}, riwayat: {}, porto: {}, deposito: [], idDeposito: 0, realisasi: 0, kuponBerjalan: 0, dividenBerjalan: 0, dividenTotal: 0, berita: [],
  };
  lengkapiAset(v);
  return v;
}

/** Aset baru di versi berikutnya ikut masuk ke simpanan lama. */
function lengkapiAset(v: Investasi): void {
  for (const a of ASET) {
    if (typeof v.harga[a.id] !== 'number' || !(v.harga[a.id] > 0)) v.harga[a.id] = a.harga;
    if (typeof v.hargaPagi[a.id] !== 'number') v.hargaPagi[a.id] = v.harga[a.id];
    if (!Array.isArray(v.riwayat[a.id]) || v.riwayat[a.id].length === 0) v.riwayat[a.id] = [v.harga[a.id]];
  }
}

export function normalisasiInvestasi(s: SimulasiState): void {
  if (!s.investasi || typeof s.investasi !== 'object') s.investasi = investasiAwal(s.benih);
  const v = s.investasi;
  v.harga ??= {}; v.hargaPagi ??= {}; v.riwayat ??= {}; v.porto ??= {};
  v.deposito ??= []; v.berita ??= [];
  v.idDeposito ??= 0; v.realisasi ??= 0; v.kuponBerjalan ??= 0; v.dividenBerjalan ??= 0; v.dividenTotal ??= 0;
  if (typeof v.benih !== 'number') v.benih = (s.benih ^ 0x9e3779b9) >>> 0;
  lengkapiAset(v);
}

/** Satu langkah harga. `langkah` = bagian tahun yang dilewati. */
function gerakHarga(v: Investasi, langkah: number): void {
  const faktor: Record<JenisAset, number> = { saham: normalPasar(v), kripto: normalPasar(v), obligasi: normalPasar(v), properti: normalPasar(v), 'pasar-uang': 0 };
  for (const a of ASET) {
    const lama = v.harga[a.id];
    let baru: number;
    if (a.jenis === 'pasar-uang') {
      baru = lama * Math.exp(a.imbal * langkah + a.vol * Math.sqrt(langkah) * normalPasar(v) * 0.2);
    } else {
      const z = 0.55 * faktor[a.jenis] + Math.sqrt(1 - 0.55 * 0.55) * normalPasar(v);
      // Obligasi ditarik kembali ke nilai nominal, saham dan kripto mengikuti drift.
      const tarik = a.jenis === 'obligasi' ? -3 * Math.log(lama / a.harga) * langkah : (a.imbal - (a.vol * a.vol) / 2) * langkah;
      baru = lama * Math.exp(tarik + a.vol * Math.sqrt(langkah) * z);
    }
    v.harga[a.id] = bulatkanHarga(a, baru);
    const r = v.riwayat[a.id];
    r.push(v.harga[a.id]);
    if (r.length > MAKS_RIWAYAT) r.splice(0, r.length - MAKS_RIWAYAT);
  }
}

/** Dipanggil tiap menit permainan: harga bergerak tiap jam saat toko buka. */
function jamPasar(s: SimulasiState): void {
  if (s.menit % 60 !== 0) return;
  const v = s.investasi;
  // Kupon dihitung per jam kepemilikan supaya beli sesaat sebelum pagi tidak dapat kupon sebulan.
  for (const a of ASET) {
    const p = v.porto[a.id];
    if (a.kupon && p && p.unit > 0) v.kuponBerjalan += (p.unit * NOMINAL_OBLIGASI * a.kupon) / 12 / JAM_PASAR;
    // Dividen dihitung dari harga pasar saat itu, per jam kepemilikan.
    if (a.dividen && p && p.unit > 0) v.dividenBerjalan += (p.unit * v.harga[a.id] * a.dividen) / 12 / JAM_PASAR;
  }
  gerakHarga(v, 1 / 12 / JAM_PASAR);
}

const BERITA_NAIK = [
  (a: InfoAset) => `Laba ${a.nama} melampaui perkiraan analis.`,
  (a: InfoAset) => `${a.nama} diborong investor asing.`,
  (a: InfoAset) => `Kabar ekspansi besar ${a.nama} disambut pasar.`,
];
const BERITA_TURUN = [
  (a: InfoAset) => `${a.nama} dilanda aksi jual besar-besaran.`,
  (a: InfoAset) => `Rumor masalah keuangan menekan ${a.nama}.`,
  (a: InfoAset) => `Regulasi baru membebani ${a.nama}.`,
];
const BERITA_KRIPTO_NAIK = [(a: InfoAset) => `${a.nama} meroket setelah dipakai sebagai alat bayar sebuah toko besar.`, (a: InfoAset) => `Paus kripto memborong ${a.nama}.`];
const BERITA_KRIPTO_TURUN = [(a: InfoAset) => `Bursa kripto diretas, ${a.nama} anjlok.`, (a: InfoAset) => `Pemilik besar melepas ${a.nama} dalam jumlah raksasa.`];

/** Pagi hari: kupon obligasi, deposito jatuh tempo, berita pasar, dan harga pembuka. */
function pagiPasar(s: SimulasiState): void {
  const v = s.investasi;
  const h = hari(s.menit);
  // Kupon obligasi yang terkumpul kemarin.
  const kupon = Math.round(v.kuponBerjalan);
  v.kuponBerjalan = 0;
  if (kupon > 0) {
    s.uang += kupon;
    v.realisasi += kupon;
    catat(s, `Kupon obligasi Rp ${kupon.toLocaleString('id-ID')} masuk kas.`);
  }
  // Dividen saham dan dana properti yang terkumpul kemarin.
  const dividen = Math.round(v.dividenBerjalan ?? 0);
  v.dividenBerjalan = 0;
  if (dividen > 0) {
    s.uang += dividen;
    v.realisasi += dividen;
    v.dividenTotal = (v.dividenTotal ?? 0) + dividen;
    catat(s, `Dividen Rp ${dividen.toLocaleString('id-ID')} masuk kas.`);
  }
  // Deposito jatuh tempo dicairkan otomatis beserta bunga bersih pajak.
  for (const d of v.deposito.filter((x) => h >= x.jatuh)) {
    const bunga = bungaDeposito(d);
    s.uang += d.pokok + bunga;
    v.realisasi += bunga;
    catat(s, `Deposito Rp ${d.pokok.toLocaleString('id-ID')} jatuh tempo. Bunga bersih Rp ${bunga.toLocaleString('id-ID')} ikut masuk kas.`);
  }
  v.deposito = v.deposito.filter((x) => h < x.jatuh);
  // Berita: kadang satu saham atau koin melompat tajam.
  if (acakPasar(v) < 0.35) {
    const pilihan = ASET.filter((a) => a.jenis === 'saham' || a.jenis === 'kripto');
    const a = pilihan[Math.floor(acakPasar(v) * pilihan.length)];
    const naik = acakPasar(v) < 0.5;
    const besar = (a.jenis === 'kripto' ? 0.12 : 0.06) + acakPasar(v) * (a.jenis === 'kripto' ? 0.25 : 0.12);
    v.harga[a.id] = bulatkanHarga(a, v.harga[a.id] * (naik ? 1 + besar : 1 - besar));
    const daftar = a.jenis === 'kripto' ? (naik ? BERITA_KRIPTO_NAIK : BERITA_KRIPTO_TURUN) : naik ? BERITA_NAIK : BERITA_TURUN;
    const teks = `${daftar[Math.floor(acakPasar(v) * daftar.length)](a)} ${a.kode} ${naik ? 'naik' : 'turun'} ${Math.round(besar * 100)}%.`;
    v.berita.unshift({ hari: h, aset: a.id, teks, naik });
  } else {
    // Hari tenang tetap punya kabar ringkas pasar.
    const saham = ASET.filter((a) => a.jenis === 'saham');
    const naikRata = saham.reduce((t, a) => t + v.harga[a.id] / (v.hargaPagi[a.id] || v.harga[a.id]), 0) / saham.length;
    v.berita.unshift({ hari: h, aset: null, teks: naikRata >= 1 ? 'Bursa saham ditutup menguat kemarin. Investor optimis.' : 'Bursa saham ditutup melemah kemarin. Investor berhati-hati.', naik: naikRata >= 1 });
  }
  v.berita = v.berita.slice(0, 40);
  for (const a of ASET) v.hargaPagi[a.id] = v.harga[a.id];
}

export function bungaDeposito(d: Deposito): number {
  return Math.round(d.pokok * d.bunga * (d.tenor / 12) * (1 - PAJAK_BUNGA));
}

/** Nilai pasar satu aset yang dipegang, sebelum biaya jual. */
export function nilaiAset(s: SimulasiState, id: string): number {
  const p = s.investasi.porto[id];
  return p ? p.unit * s.investasi.harga[id] : 0;
}

export function ringkasanInvestasi(s: SimulasiState): { nilai: number; modal: number; untung: number; deposito: number } {
  let nilai = 0;
  let modal = 0;
  for (const a of ASET) {
    const p = s.investasi.porto[a.id];
    if (!p || p.unit <= 0) continue;
    nilai += nilaiAset(s, a.id);
    modal += p.modal;
  }
  const deposito = s.investasi.deposito.reduce((t, d) => t + d.pokok, 0);
  return { nilai: Math.round(nilai + deposito), modal: Math.round(modal + deposito), untung: Math.round(nilai - modal), deposito };
}

export function perubahanHarian(s: SimulasiState, id: string): number {
  const pagi = s.investasi.hargaPagi[id] || s.investasi.harga[id];
  return s.investasi.harga[id] / pagi - 1;
}

/** Perkiraan isi pembelian dengan sejumlah rupiah: unit, biaya total, dan jumlah lot untuk saham. */
export function perkiraanBeli(s: SimulasiState, id: string, rupiah: number): { unit: number; biaya: number; lot: number } {
  const a = infoAset(id);
  const harga = s.investasi.harga[id];
  if (a.jenis === 'saham') {
    const perLot = harga * LEMBAR_PER_LOT * (1 + a.biayaBeli);
    const lot = Math.floor(rupiah / perLot);
    return { unit: lot * LEMBAR_PER_LOT, biaya: Math.round(lot * perLot), lot };
  }
  if (a.jenis === 'obligasi') {
    const unit = Math.floor(rupiah / (harga * (1 + a.biayaBeli)));
    return { unit, biaya: Math.round(unit * harga * (1 + a.biayaBeli)), lot: 0 };
  }
  return { unit: rupiah / (harga * (1 + a.biayaBeli)), biaya: Math.round(rupiah), lot: 0 };
}

export function aksiBeliAset(masuk: SimulasiState, id: string, rupiah: number): HasilAksi {
  const a = ASET.find((x) => x.id === id);
  if (!a) return gagal(masuk, 'Aset tidak dikenal.');
  if (!(rupiah > 0)) return gagal(masuk, 'Masukkan jumlah uang.');
  const harga = masuk.investasi.harga[id];
  const { unit, biaya, lot } = perkiraanBeli(masuk, id, rupiah);
  if (a.jenis === 'saham' && lot < 1) return gagal(masuk, `Minimal 1 lot, sekitar ${rupiahKecil(Math.ceil(harga * LEMBAR_PER_LOT * (1 + a.biayaBeli)))}.`);
  if (a.jenis === 'obligasi' && unit < 1) return gagal(masuk, `Minimal 1 unit obligasi, sekitar ${rupiahKecil(Math.ceil(harga))}.`);
  if (biaya < MIN_INVESTASI) return gagal(masuk, `Minimal pembelian ${rupiahKecil(MIN_INVESTASI)}.`);
  if (masuk.uang < biaya) return gagal(masuk, 'Kas tidak cukup.');
  const s = structuredClone(masuk);
  const p = (s.investasi.porto[id] ??= { unit: 0, modal: 0 });
  p.unit += unit;
  p.modal += biaya;
  s.uang -= biaya;
  const isi = a.jenis === 'saham' ? `${lot} lot ${a.kode}` : a.jenis === 'obligasi' ? `${unit} unit ${a.kode}` : `${a.kode} senilai Rp ${biaya.toLocaleString('id-ID')}`;
  catat(s, `Beli ${isi} seharga Rp ${biaya.toLocaleString('id-ID')}.`);
  return { state: s, pesan: `Beli ${isi}.` };
}

/** Jual sebagian kepemilikan; `bagian` 0 sampai 1. Saham dibulatkan ke lot. */
export function aksiJualAset(masuk: SimulasiState, id: string, bagian: number): HasilAksi {
  const a = ASET.find((x) => x.id === id);
  const p = masuk.investasi.porto[id];
  if (!a || !p || p.unit <= 0) return gagal(masuk, 'Kamu belum punya aset ini.');
  const b = jepit(bagian, 0, 1);
  let unit = p.unit * b;
  if (a.jenis === 'saham') unit = Math.max(1, Math.floor((p.unit / LEMBAR_PER_LOT) * b)) * LEMBAR_PER_LOT;
  if (a.jenis === 'obligasi') unit = Math.max(1, Math.floor(p.unit * b));
  if (b >= 1) unit = p.unit;
  unit = Math.min(unit, p.unit);
  if (!(unit > 0)) return gagal(masuk, 'Tidak ada yang bisa dijual.');
  const s = structuredClone(masuk);
  const q = s.investasi.porto[id];
  const hasil = Math.round(unit * s.investasi.harga[id] * (1 - a.biayaJual));
  const modal = Math.round(q.modal * (unit / q.unit));
  q.unit -= unit;
  q.modal -= modal;
  if (q.unit <= 1e-9) delete s.investasi.porto[id];
  s.uang += hasil;
  s.investasi.realisasi += hasil - modal;
  const untung = hasil - modal;
  catat(s, `Jual ${a.kode} Rp ${hasil.toLocaleString('id-ID')}, ${untung >= 0 ? 'untung' : 'rugi'} Rp ${Math.abs(untung).toLocaleString('id-ID')}.`);
  return { state: s, pesan: `${a.kode} terjual ${rupiahKecil(hasil)}. ${untung >= 0 ? 'Untung' : 'Rugi'} ${rupiahKecil(Math.abs(untung))}.` };
}

export function aksiBukaDeposito(masuk: SimulasiState, pokok: number, tenor: number): HasilAksi {
  const paket = PAKET_DEPOSITO.find((x) => x.tenor === tenor);
  if (!paket) return gagal(masuk, 'Tenor deposito tidak tersedia.');
  if (pokok < MIN_DEPOSITO) return gagal(masuk, `Deposito minimal ${rupiahKecil(MIN_DEPOSITO)}.`);
  if (masuk.uang < pokok) return gagal(masuk, 'Kas tidak cukup.');
  const s = structuredClone(masuk);
  const h = hari(s.menit);
  s.investasi.idDeposito += 1;
  const d: Deposito = { id: s.investasi.idDeposito, pokok: Math.round(pokok), bunga: paket.bunga, tenor, mulai: h, jatuh: h + tenor };
  s.investasi.deposito.push(d);
  s.uang -= d.pokok;
  catat(s, `Deposito Rp ${d.pokok.toLocaleString('id-ID')} tenor ${tenor} bulan, jatuh tempo hari ${d.jatuh}.`);
  return { state: s, pesan: `Deposito dibuka. Jatuh tempo hari ${d.jatuh}, bunga bersih ${rupiahKecil(bungaDeposito(d))}.` };
}

/** Cairkan sebelum jatuh tempo: bunga hangus dan kena denda kecil. */
export function aksiCairkanDeposito(masuk: SimulasiState, id: number): HasilAksi {
  const d = masuk.investasi.deposito.find((x) => x.id === id);
  if (!d) return gagal(masuk, 'Deposito tidak ada.');
  const s = structuredClone(masuk);
  const denda = Math.round(d.pokok * DENDA_CAIR_AWAL);
  s.investasi.deposito = s.investasi.deposito.filter((x) => x.id !== id);
  s.uang += d.pokok - denda;
  s.investasi.realisasi -= denda;
  catat(s, `Deposito dicairkan sebelum jatuh tempo. Bunga hangus, denda Rp ${denda.toLocaleString('id-ID')}.`);
  return { state: s, pesan: `Deposito dicairkan ${rupiahKecil(d.pokok - denda)}. Bunga hangus.` };
}


/* ================================================================== */
/* Usaha lanjutan: manajer, gedung, laundry hijau, armada, pajak      */
/* ================================================================== */

export const LEVEL_MANAJER = 5;
export const HARGA_MANAJER = 1000000;
export const GAJI_MANAJER = 600000;
export const IZIN_CABANG = 750000;
export const PAJAK_UMKM = 0.005;
export const DP_KPR = 0.2;
export const BUNGA_KPR = 0.12;
export const TENOR_KPR = 30;
export const MUATAN_MOBIL = 3;
export const HARGA_MOBIL = 12000000;
export const BENSIN: Record<Kendaraan, number> = { motor: 8000, mobil: 20000 };
export const ONGKIR_OJOL = 15000;
export const FAKTOR_SURYA = 0.6;
export const FAKTOR_HEMAT_AIR = 0.55;
export const HIJAU = [
  { id: 'surya', nama: 'Panel surya', harga: 6000000, ket: 'Tagihan listrik cabang turun 40%.' },
  { id: 'hemat', nama: 'Mesin hemat air', harga: 3000000, ket: 'Tagihan air cabang turun 45%.' },
  { id: 'jemur', nama: 'Jemuran matahari', harga: 800000, ket: 'Saat cerah, pengering tidak memakai listrik.' },
] as const;

/** Harga membeli gedung cabang supaya bebas sewa. */
export function hargaGedung(lokasi: string): number {
  const l = infoLokasi(lokasi);
  return Math.max(8000000, Math.round((l.harga * 0.8) / 500000) * 500000);
}

/** Sewa satu hari kerja di cabang yang belum milik sendiri. */
export function sewaHarian(s: SimulasiState): number {
  return Math.round(SEWA_PER_MENIT * MENIT_BUKA * (s.indeks ?? 1));
}

export function aksiAngkatManajer(masuk: SimulasiState): HasilAksi {
  if (masuk.manajer) return gagal(masuk, 'Cabang ini sudah punya manajer.');
  if (level(masuk) < LEVEL_MANAJER) return gagal(masuk, `Manajer cabang tersedia mulai level ${LEVEL_MANAJER}.`);
  if (masuk.uang < HARGA_MANAJER) return gagal(masuk, 'Uang tidak cukup untuk merekrut manajer.');
  const s = structuredClone(masuk);
  s.uang -= HARGA_MANAJER;
  s.biayaDibayar += HARGA_MANAJER;
  catatKeluar(s, HARGA_MANAJER);
  s.manajer = true;
  catat(s, `Manajer cabang ${infoLokasi(s.lokasi).nama} mulai bekerja. Gaji Rp ${GAJI_MANAJER.toLocaleString('id-ID')} per hari.`);
  return { state: s, pesan: 'Manajer mulai bekerja: menjaga loket, merawat mesin, dan merekrut staf tiap pagi.' };
}

export function aksiBerhentikanManajer(masuk: SimulasiState): HasilAksi {
  if (!masuk.manajer) return gagal(masuk, 'Cabang ini belum punya manajer.');
  const s = structuredClone(masuk);
  s.manajer = false;
  catat(s, `Manajer cabang ${infoLokasi(s.lokasi).nama} diberhentikan.`);
  return { state: s, pesan: 'Manajer diberhentikan.' };
}

/** Manajer memperbaiki mesin rusak dan menservis mesin yang sangat aus. */
function manajerRawat(s: SimulasiState): void {
  for (const m of s.mesin) {
    if (m.rusak) {
      const biaya = BIAYA_PERBAIKAN * m.level;
      if (s.uang < biaya) continue;
      s.uang -= biaya;
      s.biayaDibayar += biaya;
      catatKeluar(s, biaya);
      m.rusak = false;
      m.aus = Math.round((m.aus ?? 0) * 0.5);
      catat(s, `Manajer memanggil teknisi: ${NAMA_MESIN[m.jenis].toLowerCase()} ${m.id} diperbaiki, Rp ${biaya.toLocaleString('id-ID')}.`);
    } else if (m.pesananId === null && kondisiMesin(m) < 35) {
      const biaya = biayaServis(m);
      if (s.uang < biaya * 3) continue;
      s.uang -= biaya;
      s.biayaDibayar += biaya;
      catatKeluar(s, biaya);
      m.aus = 0;
      catat(s, `Manajer menservis ${NAMA_MESIN[m.jenis].toLowerCase()} ${m.id}, Rp ${biaya.toLocaleString('id-ID')}.`);
    }
  }
}

/**
 * Tugas harian manajer di cabangnya, dijalankan tiap menit:
 * kopi untuk staf yang lelah, deterjen, air tangki saat PDAM mati, servis mesin koin,
 * stok produk loket, dan menanggapi komplain yang hampir kedaluwarsa.
 * Manajer hanya belanja bila kas cukup aman (minimal tiga kali biayanya).
 */
function manajerTugas(s: SimulasiState): void {
  const aman = (biaya: number) => s.uang >= biaya * 3;
  const bayar = (biaya: number) => {
    s.uang -= biaya;
    s.biayaDibayar += biaya;
    catatKeluar(s, biaya);
  };
  // Kopi untuk staf yang mulai lelah.
  const { jumlah, peran } = stafPerluKopi(s);
  const lelah = peran.filter((r) => s.stafInfo[r].energi < 40);
  if (jumlah > 0 && lelah.length > 0) {
    const n = lelah.reduce((t, r) => t + jumlahStaf(s, r), 0);
    const biaya = HARGA_KOPI * n;
    if (aman(biaya)) {
      bayar(biaya);
      for (const r of lelah) s.stafInfo[r].energi = Math.min(100, s.stafInfo[r].energi + TAMBAH_KOPI);
      catat(s, `Manajer membelikan kopi untuk ${n} staf yang lelah, Rp ${biaya.toLocaleString('id-ID')}.`);
    }
  }
  // Deterjen hampir habis.
  if (s.deterjen <= BATAS_STOK_DETERJEN && aman(hargaDeterjen(s))) {
    const harga = hargaDeterjen(s);
    bayar(harga);
    s.biayaDeterjen += harga;
    s.deterjen += 5;
    catat(s, `Manajer memesan 5 takaran deterjen, Rp ${harga.toLocaleString('id-ID')}.`);
  }
  // Air PDAM mati: beli air tangki supaya mesin cuci jalan.
  if (s.airMati) {
    const biaya = Math.round(HARGA_AIR_TANGKI * (s.indeks ?? 1));
    if (aman(biaya)) {
      bayar(biaya);
      s.airMati = false;
      catat(s, `Manajer memesan air tangki Rp ${biaya.toLocaleString('id-ID')}. Mesin cuci jalan lagi.`);
    }
  }
  // Mesin koin yang mulai aus diservis.
  if ((s.koin?.jumlah ?? 0) > 0 && kondisiKoin(s) < 40) {
    const biaya = biayaServisKoin(s);
    if (biaya > 0 && aman(biaya)) {
      bayar(biaya);
      s.koin.aus = 0;
      catat(s, `Manajer menservis mesin koin, Rp ${biaya.toLocaleString('id-ID')}.`);
    }
  }
  // Produk loket yang pernah dijual diisi ulang saat hampir habis.
  for (const p of PRODUK_LOKET) {
    const stok = s.produk?.[p.id];
    if (stok === undefined || stok > 2) continue;
    const biaya = Math.round(p.modal * ISI_STOK * (s.indeks ?? 1));
    if (!aman(biaya)) continue;
    bayar(biaya);
    s.produk[p.id] = stok + ISI_STOK;
    catat(s, `Manajer mengisi stok ${p.nama.toLowerCase()}.`);
  }
  // Komplain di cabang ini yang tinggal 30 menit ditanggapi dengan permintaan maaf dan voucher.
  for (const k of (s.komplain ?? []).filter((x) => x.lokasi === s.lokasi && x.berlaku - s.menit <= 30)) {
    if (s.uang < biayaKomplain(k, 'maaf')) continue;
    catat(s, `Manajer menanggapi komplain ${k.nama} sebelum terlambat.`);
    selesaikanKomplain(s, k, 'maaf');
  }
}

/** Pagi hari manajer merekrut staf yang kurang dan memberi bonus bila semangat tim rendah. */
function manajerPagi(s: SimulasiState): void {
  const jumlahTim = s.stafLaundry + s.stafAntar + (s.stafKasir ?? 0);
  const lesu = (['laundry', 'antar', 'kasir'] as PeranStaf[]).some((r) => jumlahStaf(s, r) > 0 && (s.stafInfo[r].semangat ?? 70) < 40);
  if (lesu && jumlahTim > 0 && s.uang >= BONUS_STAF * jumlahTim * 3 && s.hariBonus !== hari(s.menit)) {
    const biaya = BONUS_STAF * jumlahTim;
    s.uang -= biaya;
    s.biayaDibayar += biaya;
    catatKeluar(s, biaya);
    s.hariBonus = hari(s.menit);
    for (const info of Object.values(s.stafInfo)) info.semangat = Math.min(100, (info.semangat ?? 70) + 20);
    s.mogok = null;
    catat(s, `Manajer membagikan bonus Rp ${biaya.toLocaleString('id-ID')} karena semangat tim menurun.`);
  }
  for (const peran of ['laundry', 'antar', 'kasir'] as PeranStaf[]) {
    while (jumlahStaf(s, peran) < Math.min(butuhStaf(s, peran), maksStaf(s, peran)) && s.uang >= hargaRekrut(s) * 3) {
      const kunci = peran === 'laundry' ? 'stafLaundry' : peran === 'antar' ? 'stafAntar' : 'stafKasir';
      s.uang -= hargaRekrut(s);
      s.biayaDibayar += hargaRekrut(s);
      catatKeluar(s, hargaRekrut(s));
      s[kunci] = (s[kunci] ?? 0) + 1;
      s.sifat[peran].push(sifatAcak(s));
      if (peran === 'antar') s.kurirBebas.push(s.menit);
      catat(s, `Manajer merekrut ${NAMA_PERAN[peran].toLowerCase()}.`);
    }
  }
}

export function aksiBeliGedung(masuk: SimulasiState, kredit: boolean): HasilAksi {
  if (masuk.milik) return gagal(masuk, 'Gedung cabang ini sudah milik sendiri.');
  if ((masuk.kpr ?? []).some((k) => k.lokasi === masuk.lokasi)) return gagal(masuk, 'Gedung ini masih dicicil.');
  const harga = hargaGedung(masuk.lokasi);
  const bayar = kredit ? Math.round(harga * DP_KPR) : harga;
  if (masuk.uang < bayar) return gagal(masuk, kredit ? `Uang muka ${rupiahKecil(bayar)} belum cukup.` : 'Uang tidak cukup untuk membeli gedung.');
  const s = structuredClone(masuk);
  s.uang -= bayar;
  s.biayaDibayar += bayar;
  catatKeluar(s, bayar);
  s.milik = true;
  const nama = infoLokasi(s.lokasi).nama;
  if (kredit) {
    const sisa = Math.round((harga - bayar) * (1 + BUNGA_KPR));
    const cicilan = Math.ceil(sisa / TENOR_KPR / 1000) * 1000;
    s.kpr.push({ lokasi: s.lokasi, sisa, cicilan });
    catat(s, `Gedung ${nama} dibeli dengan KPR. Uang muka Rp ${bayar.toLocaleString('id-ID')}, cicilan Rp ${cicilan.toLocaleString('id-ID')} per hari selama ${TENOR_KPR} hari.`);
    return { state: s, pesan: `Gedung dibeli dengan KPR. Sewa berhenti, cicilan ${rupiahKecil(cicilan)} per hari.` };
  }
  catat(s, `Gedung ${nama} dibeli tunai Rp ${harga.toLocaleString('id-ID')}. Tidak ada sewa lagi.`);
  return { state: s, pesan: 'Gedung milik sendiri. Sewa berhenti.' };
}

/** Cicilan KPR semua cabang, dibayar saat tutup. Bila kas kurang, sisanya jadi utang. */
function bayarKpr(s: SimulasiState): number {
  let total = 0;
  for (const k of s.kpr ?? []) {
    const bayar = Math.min(k.cicilan, k.sisa);
    k.sisa -= bayar;
    total += bayar;
  }
  if (total > 0) {
    const tunai = Math.min(Math.max(0, s.uang), total);
    s.uang -= tunai;
    s.utang += total - tunai;
    s.biayaDibayar += tunai;
    catatKeluar(s, tunai);
    catat(s, `Cicilan KPR Rp ${total.toLocaleString('id-ID')} dibayar.`);
  }
  for (const k of (s.kpr ?? []).filter((x) => x.sisa <= 0)) catat(s, `KPR gedung ${infoLokasi(k.lokasi).nama} lunas.`);
  s.kpr = (s.kpr ?? []).filter((x) => x.sisa > 0);
  return total;
}

export function aksiPasangHijau(masuk: SimulasiState, id: 'surya' | 'hemat' | 'jemur'): HasilAksi {
  const h = HIJAU.find((x) => x.id === id);
  if (!h) return gagal(masuk, 'Peralatan tidak dikenal.');
  if (masuk.hijau[id]) return gagal(masuk, `${h.nama} sudah terpasang.`);
  if (masuk.uang < h.harga) return gagal(masuk, 'Uang tidak cukup.');
  const s = structuredClone(masuk);
  s.uang -= h.harga;
  s.biayaDibayar += h.harga;
  catatKeluar(s, h.harga);
  s.hijau[id] = true;
  catat(s, `${h.nama} dipasang di cabang ${infoLokasi(s.lokasi).nama}.`);
  const lengkap = s.hijau.surya && s.hijau.hemat && s.hijau.jemur;
  return { state: s, pesan: lengkap ? `${h.nama} terpasang. Cabang ini sekarang laundry hijau: pelanggan memberi bintang lebih.` : `${h.nama} terpasang. ${h.ket}` };
}

/** Cabang dengan semua peralatan hijau mendapat label ramah lingkungan. */
export function cabangHijau(s: Pick<SimulasiState, 'hijau'>): boolean {
  return !!s.hijau && s.hijau.surya && s.hijau.hemat && s.hijau.jemur;
}

export function aksiBeliMobil(masuk: SimulasiState): HasilAksi {
  if (masuk.kendaraan === 'mobil') return gagal(masuk, 'Cabang ini sudah punya mobil box.');
  if (masuk.uang < HARGA_MOBIL) return gagal(masuk, 'Uang tidak cukup.');
  const s = structuredClone(masuk);
  s.uang -= HARGA_MOBIL;
  s.biayaDibayar += HARGA_MOBIL;
  catatKeluar(s, HARGA_MOBIL);
  s.kendaraan = 'mobil';
  catat(s, `Mobil box untuk cabang ${infoLokasi(s.lokasi).nama}. Sekali jalan bisa membawa ${MUATAN_MOBIL} pesanan.`);
  return { state: s, pesan: `Mobil box siap. Kurir membawa sampai ${MUATAN_MOBIL} pesanan sekali jalan.` };
}

export function aksiAturOjol(masuk: SimulasiState, nyala: boolean): HasilAksi {
  const s = structuredClone(masuk);
  s.ojol = nyala;
  return { state: s, pesan: nyala ? `Ojek online mengantar pesanan di cabang tanpa kurir, ${rupiahKecil(ONGKIR_OJOL)} per pesanan.` : 'Ojek online tidak dipakai lagi.' };
}

function bayarBensin(s: SimulasiState): void {
  const biaya = Math.round(BENSIN[s.kendaraan ?? 'motor'] * (s.indeks ?? 1));
  s.uang -= biaya;
  s.biayaDibayar += biaya;
  catatKeluar(s, biaya);
}

/** Pajak UMKM 0,5% dari omzet bulan lalu, ditarik otomatis tiap tanggal 1. */
function tarikPajak(s: SimulasiState): number {
  const pajak = Math.round(((s.omzetBulan ?? 0) * PAJAK_UMKM) / 100) * 100;
  s.omzetBulan = 0;
  if (pajak <= 0) return 0;
  const tunai = Math.min(Math.max(0, s.uang), pajak);
  s.uang -= tunai;
  s.utang += pajak - tunai;
  s.biayaDibayar += tunai;
  s.pajakDibayar = (s.pajakDibayar ?? 0) + pajak;
  catatKeluar(s, tunai);
  catat(s, `Pajak UMKM 0,5% dari omzet bulan lalu dibayar: Rp ${pajak.toLocaleString('id-ID')}.`);
  return pajak;
}

/** Pekerjaan pagi untuk fitur usaha lanjutan. */
function pagiUsaha(s: SimulasiState): void {
  const h = hari(s.menit);
  const kal = kalender(h);
  if (kal.tanggal === 1 && h > 1) {
    tarikPajak(s);
    naikInflasi(s);
  }
  for (const c of daftarCabang(s)) {
    if (c.manajer) diCabang(s, c.lokasi, () => manajerPagi(s));
  }
  pagiKota(s);
  pagiOperasional(s);
}


/* ================================================================== */
/* Ponsel dan kota: chat, media sosial, order online, banjir, inflasi */
/* ================================================================== */

export const PELUANG_ONLINE = 0.25;
export const KOMISI_ONLINE = 0.15;
export const BIAYA_GABUNG_ONLINE = 500000;
export const PREMI_ASURANSI = 40000;
export const RAWAN_BANJIR = ['pinggiran', 'sawah', 'perumahan', 'danau', 'perumahan-baru'];
export const NYAMAN_KUCING = 8;
export const HARGA_KUCING = 600000;

const PESAN_PUAS: Record<string, string> = {
  ningsih: 'Mbak, cuciannya wangi banget! Nanti saya ceritain ke ibu-ibu arisan ya.',
  arif: 'Makasih kak, kemejanya rapi. Dosen pembimbing sampai muji 😄',
  darto: 'Alhamdulillah batiknya aman. Laundry-mu memang juara.',
  vina: 'Udah aku post di story ya! Followers-ku pada nanya alamatnya.',
  slamet: 'Terima kasih, nak. Sarungnya seperti baru lagi.',
};

const PERMINTAAN_CHAT: Record<string, { kain: string; teks: string }> = {
  ningsih: { kain: 'Seprai dan sarung bantal', teks: 'Mbak, bisa jemput seprai di rumah? Ada tamu dari kampung besok.' },
  arif: { kain: 'Kemeja sidang', teks: 'Kak, besok sidang skripsi. Bisa cuci kilat kemeja saya? Diantar ke kos ya.' },
  darto: { kain: 'Kain batik pameran', teks: 'Assalamualaikum, saya mau titip kain batik untuk pameran. Tolong dijemput.' },
  vina: { kain: 'Gaun pesta', teks: 'Kak, aku ada endorse besok. Gaunnya tolong dicuci dan diantar ya!' },
  slamet: { kain: 'Sarung dan peci', teks: 'Nak, cucian kakek sudah menumpuk. Bisa dijemput ke rumah?' },
};

function kirimChat(s: SimulasiState, dari: string, tokoh: string | null, teks: string, pesanan: PesanChat['pesanan']): void {
  if (!Array.isArray(s.chat)) s.chat = [];
  s.idChat = (s.idChat ?? 0) + 1;
  s.chat.unshift({ id: s.idChat, dari, tokoh, teks, hari: hari(s.menit), dibaca: false, pesanan, status: pesanan ? 'baru' : 'info' });
  s.chat = s.chat.slice(0, 40);
}

export function chatBelumDibaca(s: SimulasiState): number {
  return (s.chat ?? []).filter((c) => !c.dibaca || c.status === 'baru').length;
}

export function aksiBacaChat(masuk: SimulasiState): HasilAksi {
  if (!(masuk.chat ?? []).some((c) => !c.dibaca)) return { state: masuk, pesan: '' };
  const s = structuredClone(masuk);
  for (const c of s.chat) c.dibaca = true;
  return { state: s, pesan: '' };
}

/** Terima permintaan cucian dari chat: pesanan langsung masuk antrean dan diantar. */
export function aksiJawabChat(masuk: SimulasiState, id: number, terima: boolean): HasilAksi {
  const c = (masuk.chat ?? []).find((x) => x.id === id);
  if (!c || !c.pesanan || c.status !== 'baru') return gagal(masuk, 'Pesan ini sudah dijawab.');
  const s = structuredClone(masuk);
  const cc = s.chat.find((x) => x.id === id)!;
  cc.dibaca = true;
  if (!terima) {
    cc.status = 'ditolak';
    kirimChat(s, cc.dari, cc.tokoh, 'Oh, nggak apa-apa. Lain kali ya.', null);
    return { state: s, pesan: `Permintaan ${cc.dari} ditolak dengan sopan.` };
  }
  cc.status = 'diterima';
  const p = buatPesanan(s);
  const q = cc.pesanan!;
  Object.assign(p, {
    nama: cc.dari, tokoh: cc.tokoh, kain: q.kain, ikon: 'gantungan', kg: q.kg, harga: q.harga, diantar: q.diantar,
    noda: 1, kilat: false, khusus: null, minLevel: 1, putaranCuci: 1, online: false, langganan: false, member: false,
    status: 'antrian', tenggat: s.menit + Math.max(300, 160 + q.kg * 20),
  });
  s.pesanan.push(p);
  catat(s, `Pesanan lewat chat dari ${cc.dari}: ${q.kain} ${q.kg} kg, Rp ${q.harga.toLocaleString('id-ID')}.`);
  kirimChat(s, cc.dari, cc.tokoh, 'Siap, terima kasih! 🙏', null);
  return { state: s, pesan: `Pesanan ${cc.dari} masuk antrean.` };
}

/** Media sosial: posting menambah pengikut; pengikut menambah pelanggan. */
export const POSTING = [
  { id: 'foto', nama: 'Foto hasil cucian', biaya: 0, dasar: 20, acak: 40, viral: 0.05 },
  { id: 'promo', nama: 'Iklan promo', biaya: 200000, dasar: 90, acak: 120, viral: 0.08 },
  { id: 'giveaway', nama: 'Giveaway voucher', biaya: 1000000, dasar: 320, acak: 400, viral: 0.12 },
] as const;

export function faktorMedsos(s: SimulasiState): number {
  return 1 + Math.min(0.3, (s.pengikut ?? 0) / 8000);
}

export function aksiPosting(masuk: SimulasiState, id: string): HasilAksi {
  const p = POSTING.find((x) => x.id === id);
  if (!p) return gagal(masuk, 'Jenis posting tidak ada.');
  const h = hari(masuk.menit);
  if ((masuk.postingHari ?? {})[id] === h) return gagal(masuk, 'Jenis posting ini sudah dipakai hari ini. Coba lagi besok.');
  if (masuk.uang < p.biaya) return gagal(masuk, 'Uang tidak cukup.');
  const s = structuredClone(masuk);
  s.uang -= p.biaya;
  if (p.biaya > 0) {
    s.biayaDibayar += p.biaya;
    catatKeluar(s, p.biaya);
  }
  s.postingHari = { ...(s.postingHari ?? {}), [id]: h };
  let tambah = Math.round((p.dasar + acak(s) * p.acak) * (0.5 + s.reputasi / 100));
  const viral = acak(s) < p.viral;
  if (viral) {
    tambah *= 3;
    s.reputasi = jepit(s.reputasi + 2, 0, 100);
  }
  s.pengikut = (s.pengikut ?? 0) + tambah;
  catat(s, `${p.nama} diunggah. Pengikut +${tambah}${viral ? ', viral! Reputasi +2' : ''}.`);
  return { state: s, pesan: viral ? `Postinganmu viral! Pengikut +${tambah}, reputasi +2.` : `Pengikut +${tambah}. Total ${s.pengikut.toLocaleString('id-ID')}.` };
}

/** Rating aplikasi order online, 0 bila belum ada ulasan. */
export function ratingOnline(s: SimulasiState): number {
  const o = s.online;
  return o && o.ratingJumlah > 0 ? o.ratingTotal / o.ratingJumlah : 0;
}

export function faktorOnline(s: SimulasiState): number {
  if (!s.online?.aktif) return 1;
  const r = ratingOnline(s);
  return s.online.ratingJumlah >= 5 && r < 3.5 ? 0.95 : 1.15;
}

export function aksiGabungOnline(masuk: SimulasiState, gabung: boolean): HasilAksi {
  if (gabung) {
    if (masuk.online?.aktif) return gagal(masuk, 'Sudah terdaftar di aplikasi.');
    if (masuk.uang < BIAYA_GABUNG_ONLINE) return gagal(masuk, 'Uang tidak cukup untuk biaya pendaftaran.');
  }
  const s = structuredClone(masuk);
  if (gabung) {
    s.uang -= BIAYA_GABUNG_ONLINE;
    s.biayaDibayar += BIAYA_GABUNG_ONLINE;
    catatKeluar(s, BIAYA_GABUNG_ONLINE);
  }
  s.online = { ...(s.online ?? { ratingTotal: 0, ratingJumlah: 0 }), aktif: gabung };
  catat(s, gabung ? 'Laundry-mu terdaftar di aplikasi CuciKu. Pesanan online mulai masuk.' : 'Laundry-mu keluar dari aplikasi CuciKu.');
  return { state: s, pesan: gabung ? 'Terdaftar di CuciKu. Pesanan online kena komisi 15%.' : 'Keluar dari aplikasi order online.' };
}

export function aksiAturAsuransi(masuk: SimulasiState, nyala: boolean): HasilAksi {
  const s = structuredClone(masuk);
  s.asuransi = nyala;
  return { state: s, pesan: nyala ? `Asuransi aktif, premi ${rupiahKecil(PREMI_ASURANSI)} per cabang per hari.` : 'Asuransi dihentikan.' };
}

function bayarAsuransi(s: SimulasiState): number {
  if (!s.asuransi) return 0;
  const premi = Math.round(PREMI_ASURANSI * s.cabang.length * (s.indeks ?? 1));
  s.uang -= premi;
  s.biayaDibayar += premi;
  catatKeluar(s, premi);
  return premi;
}

/** Banjir di musim hujan: satu kawasan rendah tutup sehari, mesin bisa rusak terendam. */
export function mulaiBanjir(s: SimulasiState): void {
  // Separuh kejadian mengenai cabang milik pemain di kawasan rawan, supaya asuransi terasa gunanya.
  const milik = RAWAN_BANJIR.filter((l) => cabangDi(s, l) >= 0);
  const daftar = milik.length > 0 && acak(s) < 0.5 ? milik : RAWAN_BANJIR;
  const lokasi = daftar[Math.floor(acak(s) * daftar.length)];
  s.banjir = { lokasi, sisa: MENIT_BUKA };
  const nama = infoLokasi(lokasi).nama;
  const ada = diCabang(s, lokasi, () => {
    let rusak = 0;
    let nilai = 0;
    for (const m of s.mesin) {
      if (acak(s) >= 0.4) continue;
      if (m.pesananId !== null) {
        const p = s.pesanan.find((x) => x.id === m.pesananId);
        if (p) { p.status = 'antrian'; p.mesinId = null; }
        lepas(m);
      }
      m.rusak = true;
      rusak += 1;
      nilai += BIAYA_PERBAIKAN * m.level;
    }
    if (rusak > 0 && s.asuransi) {
      for (const m of s.mesin) m.rusak = false;
      catat(s, `Banjir merendam ${rusak} mesin. Asuransi menanggung perbaikan Rp ${nilai.toLocaleString('id-ID')}.`);
    } else if (rusak > 0) {
      catat(s, `Banjir merendam ${rusak} mesin dan merusaknya. Tanpa asuransi, perbaikan Rp ${nilai.toLocaleString('id-ID')} harus dibayar sendiri.`);
    }
  });
  catat(s, `Banjir melanda ${nama}. ${ada ? 'Cabangmu di sana tutup hari ini.' : 'Untung belum ada cabangmu di sana.'}`);
}

function naikInflasi(s: SimulasiState): void {
  const naik = 0.002 + acak(s) * 0.004;
  s.indeks = Math.round((s.indeks ?? 1) * (1 + naik) * 10000) / 10000;
  catat(s, `Harga-harga naik ${(naik * 100).toFixed(1).replace('.', ',')}% bulan ini. Tarif cucian, deterjen, gaji, dan tagihan ikut menyesuaikan.`);
}

/** Inflasi tahunan perkiraan dari indeks: 12 bulan permainan. */
export function inflasiTahunan(s: SimulasiState): number {
  const bulan = Math.max(1, Math.floor((hari(s.menit) - 1) / PANJANG_BULAN));
  return Math.pow(s.indeks ?? 1, 12 / bulan) - 1;
}

/** Pagi hari di kota: chat pelanggan, pengikut, banjir, dan lomba 17-an. */
function pagiKota(s: SimulasiState): void {
  const h = hari(s.menit);
  const kal = kalender(h);
  for (const c of s.chat ?? []) if (c.status === 'baru' && c.hari < h - 1) c.status = 'kedaluwarsa';
  s.pengikut = Math.floor((s.pengikut ?? 0) * 0.99);
  // Pelanggan unik yang pernah datang sesekali memesan lewat chat.
  for (const t of TOKOH) {
    const k = s.tokohKunjungan?.[t.id] ?? 0;
    if (k <= 0 || acak(s) >= 0.18) continue;
    const minta = PERMINTAAN_CHAT[t.id];
    const kg = 2 + Math.floor(acak(s) * 5);
    const harga = Math.round((kg * 60000 * (s.indeks ?? 1)) / 1000) * 1000;
    kirimChat(s, t.nama, t.id, minta.teks, { kg, harga, kain: minta.kain, diantar: true });
  }
  s.banjir = null;
  if (kal.musim === 'hujan' && acak(s) < 0.08 * KESULITAN[s.kesulitan ?? 'normal'].buruk) mulaiBanjir(s);
  if (kal.besar?.id === 'agustusan' && kal.tanggal === 17) {
    if (s.reputasi >= 70) {
      const hadiah = Math.round(2000000 * (s.indeks ?? 1));
      s.uang += hadiah;
      catatMasuk(s, hadiah);
      s.reputasi = jepit(s.reputasi + 3, 0, 100);
      catat(s, `Juara lomba kebersihan 17-an antar laundry! Hadiah Rp ${hadiah.toLocaleString('id-ID')} dan reputasi +3.`);
    } else {
      s.reputasi = jepit(s.reputasi + 1, 0, 100);
      catat(s, 'Ikut lomba 17-an antar laundry. Belum juara, tapi warga senang, reputasi +1.');
    }
  }
}

/* ================================================================== */
/* Mini-game, kustomisasi, kucing toko, dan warisan (prestise)        */
/* ================================================================== */

/** Gosok noda: skor 0–1 dari mini-game. Skor tinggi mengurangi noda sebelum dicuci. */
export function aksiGosokNoda(masuk: SimulasiState, id: number, skor: number): HasilAksi {
  const p = masuk.pesanan.find((x) => x.id === id);
  if (!p || p.status !== 'antrian' || p.fase !== 0) return gagal(masuk, 'Hanya pesanan yang belum dicuci yang bisa digosok.');
  if (p.digosok) return gagal(masuk, 'Noda pesanan ini sudah digosok.');
  if (p.noda <= 0) return gagal(masuk, 'Tidak ada noda.');
  const s = structuredClone(masuk);
  const q = s.pesanan.find((x) => x.id === id)!;
  q.digosok = true;
  const kurang = skor >= 0.9 ? 2 : skor >= 0.5 ? 1 : 0;
  q.noda = Math.max(0, q.noda - kurang);
  catat(s, kurang > 0 ? `Noda ${q.nama} digosok manual, tinggal ${q.noda}.` : `Noda ${q.nama} terlalu membandel.`);
  return { state: s, pesan: kurang > 0 ? `Noda berkurang ${kurang}. Sisa noda ${q.noda}.` : 'Gosokan kurang kuat, noda masih sama.' };
}

/** Lipat rapi: skor 0–1 dari mini-game. Lipatan rapi menambah bintang. */
export function aksiLipatRapi(masuk: SimulasiState, id: number, skor: number): HasilAksi {
  const p = masuk.pesanan.find((x) => x.id === id);
  if (!p || p.status !== 'siap') return gagal(masuk, 'Hanya pesanan yang sudah siap yang bisa dilipat ulang.');
  if (p.rapi) return gagal(masuk, 'Pesanan ini sudah dilipat rapi.');
  const s = structuredClone(masuk);
  const q = s.pesanan.find((x) => x.id === id)!;
  if (skor >= 0.6) {
    q.rapi = true;
    return { state: s, pesan: 'Lipatannya rapi sekali. Pelanggan akan memberi bintang lebih.' };
  }
  return { state: s, pesan: 'Lipatannya biasa saja. Coba lagi.' };
}

/** Pilihan warna toko. */
export const WARNA_TOKO = {
  dinding: [0xf1e6d2, 0xdde7ee, 0xe4edd6, 0xf3dbc6, 0xf6d6e0, 0xe0dcf2, 0xfff2c2],
  lantai: [0xe9dfcd, 0xd8d2c8, 0xc9b49a, 0xbfd3d8, 0xd9c4c4, 0xa9b8a0],
  seragam: [0x2f8f8a, 0x4d6fa8, 0x8a4d8f, 0x5f8a3a, 0xd65a4a, 0xe0a83c, 0x3a3c44],
} as const;
export const HARGA_GANTI_GAYA = 250000;

export function aksiUbahGaya(masuk: SimulasiState, bagian: 'dinding' | 'lantai' | 'seragam', warna: number): HasilAksi {
  if (!(WARNA_TOKO[bagian] as readonly number[]).includes(warna)) return gagal(masuk, 'Warna tidak tersedia.');
  if (masuk.gaya?.[bagian] === warna) return gagal(masuk, 'Warna itu sudah dipakai.');
  if (masuk.uang < HARGA_GANTI_GAYA) return gagal(masuk, 'Uang tidak cukup.');
  const s = structuredClone(masuk);
  s.uang -= HARGA_GANTI_GAYA;
  s.biayaDibayar += HARGA_GANTI_GAYA;
  catatKeluar(s, HARGA_GANTI_GAYA);
  s.gaya = { ...(s.gaya ?? { dinding: null, lantai: null, seragam: null }), [bagian]: warna };
  const nama = bagian === 'dinding' ? 'Dinding dicat ulang' : bagian === 'lantai' ? 'Lantai diganti' : 'Seragam staf baru';
  catat(s, `${nama} di cabang ${infoLokasi(s.lokasi).nama}.`);
  return { state: s, pesan: `${nama}.` };
}

export function aksiBeliKucing(masuk: SimulasiState): HasilAksi {
  if (masuk.kucing) return gagal(masuk, 'Cabang ini sudah punya kucing.');
  if (masuk.uang < HARGA_KUCING) return gagal(masuk, 'Uang tidak cukup.');
  const s = structuredClone(masuk);
  s.uang -= HARGA_KUCING;
  s.biayaDibayar += HARGA_KUCING;
  catatKeluar(s, HARGA_KUCING);
  s.kucing = true;
  catat(s, `Seekor kucing oranye diadopsi di cabang ${infoLokasi(s.lokasi).nama}. Pelanggan betah menunggu.`);
  return { state: s, pesan: `Kucing toko datang! Kenyamanan +${NYAMAN_KUCING}.` };
}

/* ---------- Warisan: jual usaha lalu mulai lagi ---------- */

export const LEVEL_JUAL_USAHA = 10;
export const NILAI_PER_POIN = 10000000;
export const BONUS_PER_POIN = 0.02;
export const MAKS_BONUS_WARISAN = 0.6;

/** Tambahan pendapatan dari poin warisan. */
export function bonusWarisan(s: Pick<SimulasiState, 'warisan'>): number {
  return Math.min(MAKS_BONUS_WARISAN, (s.warisan?.poin ?? 0) * BONUS_PER_POIN);
}

/** Nilai seluruh usaha bila dijual: kas, lahan, gedung, investasi, dikurangi utang. */
export function nilaiUsaha(s: SimulasiState): number {
  const cabang = daftarCabang(s);
  const lahan = cabang.reduce((t, c) => t + infoLokasi(c.lokasi).harga * 0.7 + (c.milik ? hargaGedung(c.lokasi) * 0.7 : 0), 0);
  const mesin = cabang.reduce((t, c) => t + c.mesin.reduce((u, m) => u + HARGA_MESIN[m.jenis] * 0.4 * m.level, 0), 0);
  const investasi = ringkasanInvestasi(s).nilai;
  const kpr = (s.kpr ?? []).reduce((t, k) => t + k.sisa, 0);
  return Math.max(0, Math.round(s.uang + lahan + mesin + investasi - s.pinjaman - s.utang - kpr));
}

export function poinJualUsaha(s: SimulasiState): number {
  return Math.floor(nilaiUsaha(s) / NILAI_PER_POIN);
}

export function syaratJualUsaha(s: SimulasiState): string | null {
  if (level(s) < LEVEL_JUAL_USAHA) return `Butuh level ${LEVEL_JUAL_USAHA}.`;
  if (s.cabang.length < 3) return 'Butuh minimal 3 cabang.';
  if (poinJualUsaha(s) < 1) return `Nilai usaha minimal ${rupiahKecil(NILAI_PER_POIN)}.`;
  return null;
}

/** Jual seluruh usaha: mulai dari nol dengan poin warisan yang menambah pendapatan dan modal awal. */
export function aksiJualUsaha(masuk: SimulasiState): HasilAksi {
  const alasan = syaratJualUsaha(masuk);
  if (alasan) return gagal(masuk, alasan);
  const poin = poinJualUsaha(masuk);
  const nilai = nilaiUsaha(masuk);
  const s = buatAwal((masuk.benih ^ 0x5bd1e995) >>> 0);
  s.profil = structuredClone(masuk.profil);
  s.warisan = { poin: (masuk.warisan?.poin ?? 0) + poin, kali: (masuk.warisan?.kali ?? 0) + 1 };
  const modal = Math.min(30000000, s.warisan.poin * 1000000);
  s.uang += modal;
  catat(s, `Usaha lama terjual senilai Rp ${nilai.toLocaleString('id-ID')}. Poin warisan +${poin} (total ${s.warisan.poin}): pendapatan +${Math.round(bonusWarisan(s) * 100)}% dan modal tambahan Rp ${modal.toLocaleString('id-ID')}.`);
  return { state: s, pesan: `Usaha terjual! Mulai lagi dengan ${s.warisan.poin} poin warisan.` };
}


/* ---------- Tantangan mingguan ---------- */

export const HARI_TANTANGAN = 3;

/** Minggu ISO 8601 untuk waktu itu, misalnya 2026-W50. Sama untuk semua pemain di minggu yang sama. */
export function mingguIni(waktu = Date.now()): string {
  const d = new Date(waktu);
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const hariIso = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - hariIso);
  const awalTahun = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  const minggu = Math.ceil(((t.getTime() - awalTahun.getTime()) / 86400000 + 1) / 7);
  return `${t.getUTCFullYear()}-W${String(minggu).padStart(2, '0')}`;
}

function benihMinggu(minggu: string): number {
  let h = 2166136261;
  for (let i = 0; i < minggu.length; i += 1) {
    h ^= minggu.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Permainan tantangan: semua pemain mulai dari keadaan dan kejadian acak yang sama. */
export function buatTantangan(minggu: string, profil: SimulasiState['profil']): SimulasiState {
  const s = buatAwal(benihMinggu(minggu));
  s.profil = structuredClone(profil);
  s.tantangan = { minggu };
  catat(s, `Tantangan ${minggu}: kembangkan laundry selama ${HARI_TANTANGAN} hari. Skor = nilai usaha saat toko tutup hari ke-${HARI_TANTANGAN}.`);
  return s;
}

export function skorTantangan(s: SimulasiState): number {
  return nilaiUsaha(s);
}

/** Tantangan selesai saat laporan hari terakhir muncul. */
export function tantanganSelesai(s: SimulasiState): boolean {
  return !!s.tantangan && (s.laporanTerakhir?.hari ?? 0) >= HARI_TANTANGAN;
}


/* ================================================================== */
/* Operasional: shift malam, laundry koin, loker titip, jualan loket  */
/* ================================================================== */

export const MENIT_MALAM = 180;
export const HARGA_MALAM = 1.25;
export const GAJI_LEMBUR = 100000;

/** Menit tutup dari jam 07.00: 21.00 biasa, 24.00 dengan shift malam. */
export function menitTutup(s: Pick<SimulasiState, 'shiftMalam'>): number {
  return MENIT_BUKA + (s.shiftMalam ? MENIT_MALAM : 0);
}

export function jamTutup(s: Pick<SimulasiState, 'shiftMalam'>): string {
  return s.shiftMalam ? '24.00' : JAM_TUTUP;
}

/** Sedang shift malam: lewat jam 21.00. */
export function jamMalam(s: Pick<SimulasiState, 'menit'>): boolean {
  return s.menit % 1440 >= MENIT_BUKA;
}

export function aksiAturShiftMalam(masuk: SimulasiState, nyala: boolean): HasilAksi {
  if (!nyala && jamMalam(masuk)) return gagal(masuk, 'Shift malam sedang berjalan. Matikan besok pagi.');
  const s = structuredClone(masuk);
  s.shiftMalam = nyala;
  catat(s, nyala ? 'Toko buka sampai jam 24.00 dengan shift malam.' : 'Shift malam dihentikan. Toko tutup jam 21.00.');
  return { state: s, pesan: nyala ? `Buka sampai 24.00. Pesanan malam ${Math.round((HARGA_MALAM - 1) * 100)}% lebih mahal, lembur ${rupiahKecil(GAJI_LEMBUR)} per staf per hari.` : 'Toko kembali tutup jam 21.00.' };
}

export const MAKS_KOIN = 4;
export const HARGA_KOIN = 4000000;
export const TARIF_KOIN = 15000;
export const PELUANG_KOIN = 0.012;
export const AUS_KOIN_PENUH = 600;

export function kondisiKoin(s: Pick<SimulasiState, 'koin'>): number {
  return Math.max(0, Math.round(100 - ((s.koin?.aus ?? 0) / AUS_KOIN_PENUH) * 100));
}

/** Pelanggan swalayan memakai mesin koin; pendapatan pasif, mesin pelan-pelan aus. */
function jalankanKoin(s: SimulasiState, padam: boolean): void {
  const k = s.koin;
  if (!k || k.jumlah <= 0 || padam || s.airMati) return;
  if (s.banjir && s.banjir.lokasi === s.lokasi) return;
  if (acak(s) >= k.jumlah * PELUANG_KOIN) return;
  const kondisi = kondisiKoin(s);
  const bayar = Math.round((TARIF_KOIN * (s.indeks ?? 1) * (kondisi < 30 ? 0.5 : 1)) / 1000) * 1000;
  k.aus += 1;
  s.uang += bayar;
  catatMasuk(s, bayar);
  catatStat(s, bayar);
}

export function aksiBeliKoin(masuk: SimulasiState): HasilAksi {
  if ((masuk.koin?.jumlah ?? 0) >= MAKS_KOIN) return gagal(masuk, `Maksimal ${MAKS_KOIN} mesin koin per cabang.`);
  if (masuk.uang < HARGA_KOIN) return gagal(masuk, 'Uang tidak cukup.');
  const s = structuredClone(masuk);
  s.uang -= HARGA_KOIN;
  s.biayaDibayar += HARGA_KOIN;
  catatKeluar(s, HARGA_KOIN);
  s.koin.jumlah += 1;
  catat(s, `Mesin cuci koin ke-${s.koin.jumlah} dipasang. Pelanggan bisa mencuci sendiri.`);
  return { state: s, pesan: `Mesin koin terpasang (${s.koin.jumlah}/${MAKS_KOIN}).` };
}

export function biayaServisKoin(s: Pick<SimulasiState, 'koin'>): number {
  return Math.round((60000 * (s.koin?.jumlah ?? 0) * (100 - kondisiKoin(s))) / 100 / 1000) * 1000;
}

export function aksiServisKoin(masuk: SimulasiState): HasilAksi {
  const biaya = biayaServisKoin(masuk);
  if (biaya <= 0) return gagal(masuk, 'Mesin koin masih prima.');
  if (masuk.uang < biaya) return gagal(masuk, 'Uang tidak cukup.');
  const s = structuredClone(masuk);
  s.uang -= biaya;
  s.biayaDibayar += biaya;
  catatKeluar(s, biaya);
  s.koin.aus = 0;
  return { state: s, pesan: 'Mesin koin diservis, kondisi kembali 100%.' };
}

export const TEMPAT_LOKER = [
  { id: 'stasiun', nama: 'Loker stasiun' },
  { id: 'kampus', nama: 'Loker kampus' },
  { id: 'bandara', nama: 'Loker bandara' },
] as const;
export const HARGA_LOKER = 3000000;

export function aksiPasangLoker(masuk: SimulasiState, tempat: string): HasilAksi {
  const t = TEMPAT_LOKER.find((x) => x.id === tempat);
  if (!t) return gagal(masuk, 'Tempat loker tidak ada.');
  if ((masuk.loker ?? []).some((x) => x.tempat === tempat)) return gagal(masuk, 'Loker di sana sudah terpasang.');
  if (masuk.uang < HARGA_LOKER) return gagal(masuk, 'Uang tidak cukup.');
  const s = structuredClone(masuk);
  s.uang -= HARGA_LOKER;
  s.biayaDibayar += HARGA_LOKER;
  catatKeluar(s, HARGA_LOKER);
  s.loker.push({ tempat, cabang: s.lokasi });
  catat(s, `${t.nama} dipasang. Titipan dikirim ke cabang ${infoLokasi(s.lokasi).nama} tiap pagi.`);
  return { state: s, pesan: `${t.nama} terpasang. Titipan masuk tiap pagi ke cabang ini.` };
}

export const PRODUK_LOKET = [
  { id: 'parfum', nama: 'Parfum laundry botol', modal: 15000, harga: 35000 },
  { id: 'plastik', nama: 'Plastik vakum', modal: 8000, harga: 20000 },
  { id: 'hanger', nama: 'Hanger isi 10', modal: 12000, harga: 25000 },
] as const;
export const ISI_STOK = 10;

export function aksiStokProduk(masuk: SimulasiState, id: string): HasilAksi {
  const p = PRODUK_LOKET.find((x) => x.id === id);
  if (!p) return gagal(masuk, 'Produk tidak ada.');
  const biaya = Math.round(p.modal * ISI_STOK * (masuk.indeks ?? 1));
  if (masuk.uang < biaya) return gagal(masuk, 'Uang tidak cukup.');
  const s = structuredClone(masuk);
  s.uang -= biaya;
  s.biayaDibayar += biaya;
  catatKeluar(s, biaya);
  s.produk = { ...(s.produk ?? {}), [id]: (s.produk?.[id] ?? 0) + ISI_STOK };
  return { state: s, pesan: `Stok ${p.nama.toLowerCase()} +${ISI_STOK}.` };
}

/** Pelanggan yang mengambil di loket kadang membeli produk; kasir ramah lebih sering berhasil. */
function jualDiLoket(s: SimulasiState, oleh: PeranStaf | null): void {
  const ada = PRODUK_LOKET.filter((p) => (s.produk?.[p.id] ?? 0) > 0);
  if (ada.length === 0) return;
  const ramah = oleh === 'kasir' && (s.sifat?.kasir ?? []).includes('ramah');
  if (acak(s) >= 0.3 + (ramah ? 0.15 : 0)) return;
  const p = ada[Math.floor(acak(s) * ada.length)];
  const harga = Math.round((p.harga * (s.indeks ?? 1)) / 500) * 500;
  s.produk[p.id] -= 1;
  s.produkTerjual = (s.produkTerjual ?? 0) + 1;
  s.uang += harga;
  catatMasuk(s, harga);
  catatStat(s, harga);
  catat(s, `Pelanggan membeli ${p.nama.toLowerCase()} di loket, Rp ${harga.toLocaleString('id-ID')}.`);
}

/* ================================================================== */
/* Staf: semangat, mogok, naik gaji, karier                           */
/* ================================================================== */

export const KENAIKAN_GAJI = 50000;
export const GAJI_MANAJER_INTERNAL = 450000;
export const BONUS_STAF = 200000;
export const BIAYA_ACARA_TIM = 1000000;

function semangat(info: { semangat?: number }): number {
  return info.semangat ?? 70;
}

/** Semangat berubah tiap pagi: lembur dan kelelahan menurunkan, istirahat menaikkan. */
function semangatPagi(s: SimulasiState): void {
  s.mogok = null;
  for (const peran of ['laundry', 'antar', 'kasir'] as PeranStaf[]) {
    const info = s.stafInfo[peran];
    if (jumlahStaf(s, peran) <= 0) {
      info.minEnergi = 100;
      continue;
    }
    let ubah = 2;
    if (s.shiftMalam) ubah -= 5;
    if ((info.minEnergi ?? 100) < 30) ubah -= 4;
    info.semangat = jepit(semangat(info) + ubah, 0, 100);
    info.minEnergi = 100;
    const nama = NAMA_PERAN[peran].toLowerCase();
    if (info.semangat < 15 && acak(s) < 0.5) {
      // Satu staf mengundurkan diri dan pindah ke saingan.
      const kunci = peran === 'laundry' ? 'stafLaundry' : peran === 'antar' ? 'stafAntar' : 'stafKasir';
      s[kunci] = Math.max(0, (s[kunci] ?? 0) - 1);
      s.sifat[peran].pop();
      if (peran === 'antar') s.kurirBebas.pop();
      info.semangat = 35;
      catat(s, `Satu ${nama} mengundurkan diri karena semangatnya habis dan pindah ke laundry saingan.`);
    } else if (info.semangat < 30 && acak(s) < 0.3) {
      s.mogok = peran;
      catat(s, `Para ${nama} mogok hari ini karena semangat rendah. Beri bonus atau acara tim.`);
    } else if (info.semangat < 45 && acak(s) < 0.2 && !s.permintaanGaji.some((p) => p.lokasi === s.lokasi && p.peran === peran)) {
      s.idPermintaan = (s.idPermintaan ?? 0) + 1;
      s.permintaanGaji.push({ id: s.idPermintaan, lokasi: s.lokasi, peran, hari: hari(s.menit) });
      catat(s, `Para ${nama} minta naik gaji Rp ${KENAIKAN_GAJI.toLocaleString('id-ID')} per orang per hari.`);
    }
  }
}

export function aksiBonusStaf(masuk: SimulasiState): HasilAksi {
  const jumlah = masuk.stafLaundry + masuk.stafAntar + (masuk.stafKasir ?? 0);
  if (jumlah === 0) return gagal(masuk, 'Belum ada staf.');
  const h = hari(masuk.menit);
  if (masuk.hariBonus === h) return gagal(masuk, 'Bonus sudah diberikan hari ini.');
  const biaya = BONUS_STAF * jumlah;
  if (masuk.uang < biaya) return gagal(masuk, 'Uang tidak cukup.');
  const s = structuredClone(masuk);
  s.uang -= biaya;
  s.biayaDibayar += biaya;
  catatKeluar(s, biaya);
  s.hariBonus = h;
  for (const info of Object.values(s.stafInfo)) info.semangat = Math.min(100, semangat(info) + 20);
  if (s.mogok) catat(s, 'Mogok berakhir setelah bonus dibagikan.');
  s.mogok = null;
  catat(s, `Bonus untuk ${jumlah} staf, Rp ${biaya.toLocaleString('id-ID')}. Semangat +20.`);
  return { state: s, pesan: `Bonus dibagikan. Semangat staf +20.` };
}

export function aksiAcaraTim(masuk: SimulasiState): HasilAksi {
  const jumlah = masuk.stafLaundry + masuk.stafAntar + (masuk.stafKasir ?? 0);
  if (jumlah === 0) return gagal(masuk, 'Belum ada staf.');
  const h = hari(masuk.menit);
  if (h - (masuk.hariAcaraTim ?? -99) < 7) return gagal(masuk, `Acara tim bisa lagi hari ${masuk.hariAcaraTim + 7}.`);
  if (masuk.uang < BIAYA_ACARA_TIM) return gagal(masuk, 'Uang tidak cukup.');
  const s = structuredClone(masuk);
  s.uang -= BIAYA_ACARA_TIM;
  s.biayaDibayar += BIAYA_ACARA_TIM;
  catatKeluar(s, BIAYA_ACARA_TIM);
  s.hariAcaraTim = h;
  for (const info of Object.values(s.stafInfo)) info.semangat = Math.min(100, semangat(info) + 35);
  s.mogok = null;
  catat(s, 'Makan bersama tim. Semangat staf +35.');
  return { state: s, pesan: 'Acara tim seru! Semangat staf +35.' };
}

export function aksiJawabGaji(masuk: SimulasiState, id: number, setuju: boolean): HasilAksi {
  const p = (masuk.permintaanGaji ?? []).find((x) => x.id === id);
  if (!p) return gagal(masuk, 'Permintaan sudah tidak ada.');
  const s = structuredClone(masuk);
  s.permintaanGaji = s.permintaanGaji.filter((x) => x.id !== id);
  const nama = NAMA_PERAN[p.peran].toLowerCase();
  diCabang(s, p.lokasi, () => {
    const info = s.stafInfo[p.peran];
    if (setuju) {
      s.gajiNaik[p.peran] = (s.gajiNaik[p.peran] ?? 0) + 1;
      info.semangat = Math.min(100, semangat(info) + 25);
      catat(s, `Gaji ${nama} naik Rp ${KENAIKAN_GAJI.toLocaleString('id-ID')} per orang per hari. Semangat +25.`);
    } else {
      info.semangat = Math.max(0, semangat(info) - 10);
      catat(s, `Permintaan naik gaji ${nama} ditolak. Semangat -10.`);
    }
  });
  return { state: s, pesan: setuju ? `Gaji ${nama} naik. Semangat +25.` : `Permintaan ditolak. Semangat ${nama} -10.` };
}

/** Staf berpengalaman dipromosikan jadi manajer cabang dengan gaji lebih murah. */
export function aksiPromosiManajer(masuk: SimulasiState, peran: PeranStaf): HasilAksi {
  if (masuk.manajer) return gagal(masuk, 'Cabang ini sudah punya manajer.');
  if (jumlahStaf(masuk, peran) <= 0) return gagal(masuk, 'Tidak ada staf di peran itu.');
  if (levelStaf(masuk.stafInfo[peran].xp) < 4) return gagal(masuk, 'Butuh skill staf minimal 4.');
  const biaya = 300000;
  if (masuk.uang < biaya) return gagal(masuk, 'Uang tidak cukup untuk pelatihan manajer.');
  const s = structuredClone(masuk);
  s.uang -= biaya;
  s.biayaDibayar += biaya;
  catatKeluar(s, biaya);
  const kunci = peran === 'laundry' ? 'stafLaundry' : peran === 'antar' ? 'stafAntar' : 'stafKasir';
  s[kunci] = (s[kunci] ?? 0) - 1;
  s.sifat[peran].pop();
  if (peran === 'antar') s.kurirBebas.pop();
  s.manajer = true;
  s.manajerInternal = true;
  catat(s, `${NAMA_PERAN[peran]} berpengalaman dipromosikan jadi manajer cabang. Gaji Rp ${GAJI_MANAJER_INTERNAL.toLocaleString('id-ID')} per hari.`);
  return { state: s, pesan: 'Staf dipromosikan jadi manajer cabang.' };
}

/* ================================================================== */
/* Krisis, saingan pintar, dan tingkat kesulitan                      */
/* ================================================================== */

export const KESULITAN: Record<Kesulitan, { nama: string; tagihan: number; buruk: number; sabar: number; ket: string }> = {
  santai: { nama: 'Santai', tagihan: 0.8, buruk: 0.5, sabar: 1.2, ket: 'Tagihan lebih murah, pelanggan lebih sabar, kejadian buruk jarang.' },
  normal: { nama: 'Normal', tagihan: 1, buruk: 1, sabar: 1, ket: 'Seimbang.' },
  sulit: { nama: 'Sulit', tagihan: 1.25, buruk: 1.5, sabar: 0.85, ket: 'Tagihan mahal, pelanggan kurang sabar, kejadian buruk lebih sering.' },
};

export function aksiAturKesulitan(masuk: SimulasiState, k: Kesulitan): HasilAksi {
  if (!KESULITAN[k]) return gagal(masuk, 'Tingkat kesulitan tidak dikenal.');
  if (masuk.tantangan) return gagal(masuk, 'Tantangan mingguan selalu memakai tingkat Normal.');
  const s = structuredClone(masuk);
  s.kesulitan = k;
  return { state: s, pesan: `Tingkat kesulitan: ${KESULITAN[k].nama}.` };
}

export const PELUANG_KLAIM_PALSU = 0.25;
export const BIAYA_CCTV = 100000;
export const HARGA_AIR_TANGKI = 300000;

/** Periksa CCTV: klaim palsu ditolak dan reputasi naik; klaim asli tetap harus ditanggapi. */
function periksaKomplain(masuk: SimulasiState, id: number): HasilAksi {
  const k = masuk.komplain.find((x) => x.id === id)!;
  if (k.diperiksa) return gagal(masuk, 'Komplain ini sudah diperiksa.');
  if (masuk.uang < BIAYA_CCTV) return gagal(masuk, 'Uang tidak cukup.');
  const s = structuredClone(masuk);
  s.uang -= BIAYA_CCTV;
  s.biayaDibayar += BIAYA_CCTV;
  catatKeluar(s, BIAYA_CCTV);
  if (k.palsu) {
    s.komplain = s.komplain.filter((x) => x.id !== id);
    s.reputasi = jepit(s.reputasi + 1, 0, 100);
    catat(s, `Rekaman CCTV membuktikan klaim ${k.nama} tidak benar. Warga memuji kejujuran toko, reputasi +1.`);
    return { state: s, pesan: 'Klaim palsu! Rekaman CCTV membuktikan toko tidak salah. Reputasi +1.' };
  }
  s.komplain.find((x) => x.id === id)!.diperiksa = true;
  catat(s, `Rekaman CCTV menunjukkan kesalahan memang dari toko. Tanggapi komplain ${k.nama}.`);
  return { state: s, pesan: 'CCTV menunjukkan kesalahan memang dari toko. Segera tanggapi.' };
}

export function aksiBeliAirTangki(masuk: SimulasiState): HasilAksi {
  if (!masuk.airMati) return gagal(masuk, 'Air PDAM sedang lancar.');
  const biaya = Math.round(HARGA_AIR_TANGKI * (masuk.indeks ?? 1));
  if (masuk.uang < biaya) return gagal(masuk, 'Uang tidak cukup.');
  const s = structuredClone(masuk);
  s.uang -= biaya;
  s.biayaDibayar += biaya;
  catatKeluar(s, biaya);
  s.airMati = false;
  catat(s, `Air tangki dibeli Rp ${biaya.toLocaleString('id-ID')}. Mesin cuci bisa dipakai lagi.`);
  return { state: s, pesan: 'Air tangki datang. Mesin cuci jalan lagi.' };
}

/** Jual satu cabang ke pihak lain. Dipakai saat menerima tawaran saingan. */
function jualCabang(s: SimulasiState, lokasi: string, harga: number): void {
  if (s.lokasi === lokasi) {
    simpanAktif(s);
    pasangCabang(s, 0);
  }
  simpanAktif(s);
  const i = cabangDi(s, lokasi);
  if (i <= 0) return;
  const aktif = s.cabangAktif;
  s.cabang.splice(i, 1);
  s.cabangAktif = aktif > i ? aktif - 1 : aktif;
  pasangCabang(s, s.cabangAktif);
  s.kpr = (s.kpr ?? []).filter((k) => k.lokasi !== lokasi);
  for (const l of s.loker ?? []) if (l.cabang === lokasi) l.cabang = s.cabang[0].lokasi;
  s.uang += harga;
  catatMasuk(s, harga);
}

export function aksiJawabTawaranBeli(masuk: SimulasiState, terima: boolean): HasilAksi {
  const t = masuk.tawaranBeli;
  if (!t) return gagal(masuk, 'Tawaran sudah tidak ada.');
  const s = structuredClone(masuk);
  s.tawaranBeli = null;
  if (!terima) {
    catat(s, `Tawaran ${t.nama} untuk membeli cabang ${infoLokasi(t.lokasi).nama} ditolak.`);
    return { state: s, pesan: 'Tawaran ditolak. Cabang tetap milikmu.' };
  }
  if (cabangDi(s, t.lokasi) <= 0) return gagal(masuk, 'Cabang itu sudah tidak ada.');
  jualCabang(s, t.lokasi, t.harga);
  catat(s, `Cabang ${infoLokasi(t.lokasi).nama} dijual ke ${t.nama} seharga Rp ${t.harga.toLocaleString('id-ID')}.`);
  return { state: s, pesan: `Cabang ${infoLokasi(t.lokasi).nama} terjual ${rupiahKecil(t.harga)}.` };
}

/** Pagi hari: semangat staf, krisis acak, loker titip, dan gerak saingan. */
function pagiOperasional(s: SimulasiState): void {
  const buruk = KESULITAN[s.kesulitan ?? 'normal'].buruk;
  const h = hari(s.menit);
  for (const c of daftarCabang(s)) {
    diCabang(s, c.lokasi, () => {
      s.airMati = false;
      semangatPagi(s);
      // Mesin yang sangat aus bisa korsleting.
      for (const m of s.mesin) {
        if (m.rusak || kondisiMesin(m) >= 25 || acak(s) >= 0.15 * buruk) continue;
        m.rusak = true;
        s.reputasi = jepit(s.reputasi - 1, 0, 100);
        catat(s, `Korsleting di ${NAMA_MESIN[m.jenis].toLowerCase()} ${m.id} yang sudah tua. Pelanggan sempat panik, reputasi -1.`);
      }
    });
  }
  // PDAM mati di satu cabang.
  if (acak(s) < 0.06 * buruk) {
    const c = daftarCabang(s)[Math.floor(acak(s) * s.cabang.length)];
    diCabang(s, c.lokasi, () => {
      s.airMati = true;
      catat(s, 'Air PDAM mati hari ini. Beli air tangki supaya mesin cuci bisa jalan.');
    });
  }
  // Titipan dari loker.
  for (const l of s.loker ?? []) {
    const n = 1 + Math.floor(acak(s) * 3);
    diCabang(s, l.cabang, () => {
      for (let i = 0; i < n; i += 1) {
        const p = buatPesanan(s);
        p.status = 'antrian';
        p.diantar = true;
        p.khusus = 'Titipan loker';
        p.harga = Math.round((p.harga * 1.1) / 1000) * 1000;
        p.tenggat = s.menit + Math.max(360, p.tenggat - s.menit);
        s.pesanan.push(p);
      }
      catat(s, `${n} titipan dari ${TEMPAT_LOKER.find((x) => x.id === l.tempat)?.nama.toLowerCase() ?? 'loker'} masuk antrean.`);
    });
  }
  // Saingan pintar: banting harga, buka gerai baru, atau menawar cabangmu.
  for (const r of s.saingan ?? []) {
    const dekat = daftarCabang(s).some((c) => jarakBlok(c.lokasi, r.lokasi) <= 2);
    if (dekat && (s.hargaPersen ?? 100) >= 100 && acak(s) < 0.15) {
      r.kuat = Math.max(0.6, Math.round((r.kuat - 0.05) * 100) / 100);
      catat(s, `${r.nama} membanting harga. Pelanggan di sekitar cabangmu tergoda.`);
    }
  }
  if ((s.saingan ?? []).some((r) => r.tahan >= 15) && s.saingan.length < MAKS_SAINGAN + 1 && acak(s) < 0.08) munculSaingan(s);
  if (s.tawaranBeli && s.tawaranBeli.berlaku < h) s.tawaranBeli = null;
  pagiKotaHidup(s);
  pagiKejutan(s);
  if (!s.tawaranBeli && s.cabang.length >= 4 && acak(s) < 0.04) {
    const pilihan = daftarCabang(s).filter((c) => c.lokasi !== 'pusat');
    const c = pilihan[Math.floor(acak(s) * pilihan.length)];
    const harga = Math.round(((infoLokasi(c.lokasi).harga * 1.4) + (c.milik ? hargaGedung(c.lokasi) : 0)) / 500000) * 500000;
    const nama = NAMA_SAINGAN[Math.floor(acak(s) * NAMA_SAINGAN.length)];
    s.tawaranBeli = { lokasi: c.lokasi, harga, nama, berlaku: h + 2 };
    catat(s, `${nama} menawar cabang ${infoLokasi(c.lokasi).nama} seharga Rp ${harga.toLocaleString('id-ID')}.`);
  }
}


/* ---------- Teman: hadiah ---------- */

export const HADIAH_TEMAN = 100000;

/** Mengirim hadiah ke teman memotong kas sendiri. Dipanggil setelah server menerima hadiahnya. */
export function aksiKirimHadiah(masuk: SimulasiState, untuk: string): HasilAksi {
  if (masuk.uang < HADIAH_TEMAN) return gagal(masuk, 'Uang tidak cukup untuk hadiah.');
  const s = structuredClone(masuk);
  s.uang -= HADIAH_TEMAN;
  catat(s, `Hadiah Rp ${HADIAH_TEMAN.toLocaleString('id-ID')} dikirim ke ${untuk}.`);
  return { state: s, pesan: `Hadiah terkirim ke ${untuk}.` };
}

/** Hadiah dari teman masuk kas dan dikabarkan lewat aplikasi Pesan. */
export function aksiTerimaHadiah(masuk: SimulasiState, daftar: Array<{ dari: string; jumlah: number }>): HasilAksi {
  if (daftar.length === 0) return { state: masuk, pesan: '' };
  const s = structuredClone(masuk);
  let total = 0;
  for (const h of daftar) {
    const jumlah = Math.max(0, Math.min(HADIAH_TEMAN, Math.round(h.jumlah)));
    total += jumlah;
    kirimChat(s, h.dari, null, `Kirim hadiah Rp ${jumlah.toLocaleString('id-ID')} untuk laundry-mu. Semangat ya! 🎁`, null);
  }
  s.uang += total;
  catat(s, `Hadiah teman Rp ${total.toLocaleString('id-ID')} masuk kas.`);
  return { state: s, pesan: `Hadiah dari teman: ${rupiahKecil(total)}.` };
}


/* ================================================================== */
/* Kota hidup: fasilitas, jam sibuk, halte, pasar malam, renovasi,    */
/* papan iklan, dan tol bandara                                       */
/* ================================================================== */

export type IdFasilitas = 'bank' | 'pajak' | 'pasar-malam' | 'rumah-sakit' | 'kos' | 'hotel' | 'gudang' | 'bengkel';

/** Bangunan kota di blok yang tidak berlahan. Efeknya berlaku untuk cabang dalam jarak satu blok. */
export const FASILITAS: Array<{ id: IdFasilitas; nama: string; blok: readonly [number, number]; petak: number; ket: string; klien?: string }> = [
  { id: 'bank', nama: 'Bank Kota', blok: [0, -1], petak: 0, ket: 'Ketuk untuk membuka menu keuangan: pinjaman, deposito, dan investor.' },
  { id: 'pajak', nama: 'Kantor pajak', blok: [0, -1], petak: 1, ket: 'Ketuk untuk melihat pajak dan tagihan.' },
  { id: 'pasar-malam', nama: 'Lapangan pasar malam', blok: [0, -1], petak: 2, ket: 'Sabtu dan Minggu mulai 17.00 ada pasar malam: cabang di dekatnya lebih ramai 25%.' },
  { id: 'rumah-sakit', nama: 'RS Sehat Sentosa', blok: [-2, 0], petak: 0, ket: 'Sumber kontrak linen rumah sakit.', klien: 'RS Sehat Sentosa' },
  { id: 'kos', nama: 'Kos Putri Mawar', blok: [-2, 0], petak: 1, ket: 'Anak kos rajin langganan: cabang di dekatnya lebih sering didatangi pelanggan tetap.', klien: 'Kos Putri Mawar' },
  { id: 'hotel', nama: 'Hotel Melati', blok: [2, 2], petak: 0, ket: 'Sumber kontrak sprei dan handuk hotel.', klien: 'Hotel Melati' },
  { id: 'gudang', nama: 'Gudang deterjen', blok: [2, -2], petak: 0, ket: 'Punya cabang di dekat gudang membuat harga deterjen 15% lebih murah.' },
  { id: 'bengkel', nama: 'Bengkel mesin', blok: [2, -2], petak: 1, ket: 'Teknisi bengkel merawat mesin cabang di dekatnya: mesin aus 20% lebih lambat.', klien: 'Bengkel Jaya Motor' },
];

/** Petak kosong yang dibangun bertahap seiring level pemain. */
export const PROYEK_KOTA: Array<{ blok: readonly [number, number]; petak: number; minLevel: number; nama: string }> = [
  { blok: [2, 2], petak: 1, minLevel: 5, nama: 'Ruko baru' },
  { blok: [-2, 0], petak: 2, minLevel: 6, nama: 'Perpustakaan kota' },
  { blok: [2, -2], petak: 2, minLevel: 7, nama: 'Pusat jajan' },
  { blok: [2, 2], petak: 2, minLevel: 8, nama: 'Gedung serbaguna' },
  { blok: [2, -2], petak: 3, minLevel: 10, nama: 'Menara kantor' },
  { blok: [2, 2], petak: 3, minLevel: 11, nama: 'Mal kecil' },
  { blok: [-2, 0], petak: 3, minLevel: 13, nama: 'Apartemen hijau' },
];

/** Kawasan yang dilewati angkot dan bus kota. */
export const HALTE = ['pusat', 'jalan-raya', 'kampus', 'stasiun', 'pasar', 'sekolah', 'alun', 'bandara'] as const;
export const FAKTOR_HALTE = 1.05;
export const FAKTOR_PASAR_MALAM = 1.25;
export const FAKTOR_BILLBOARD = 1.2;
export const HARGA_BILLBOARD = 1500000;
export const HARI_BILLBOARD = 3;
export const DISKON_GUDANG = 0.85;
export const AUS_DEKAT_BENGKEL = 0.8;
export const LEVEL_TOL = 12;
export const FAKTOR_TOL = 1.1;
const LOKASI_TOL = ['bandara', 'perumahan-baru'];

export function infoFasilitas(id: IdFasilitas) {
  return FASILITAS.find((f) => f.id === id)!;
}

export function dekatFasilitas(lokasi: string, id: IdFasilitas): boolean {
  const f = infoFasilitas(id);
  const l = infoLokasi(lokasi);
  return Math.abs(l.blok[0] - f.blok[0]) + Math.abs(l.blok[1] - f.blok[1]) <= 1;
}

export const NAMA_HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

export function hariPekan(menit: number): number {
  return (hari(menit) - 1) % 7;
}

export function akhirPekan(menit: number): boolean {
  return hariPekan(menit) >= 5;
}

/** Jam permainan sebagai angka 7..31 (lewat tengah malam tetap bertambah). */
function jamDari(menit: number): number {
  return 7 + (menit % 1440) / 60;
}

type Waktu = 'pagi' | 'siang' | 'sore' | 'malam';
export function waktuHari(menit: number): Waktu {
  const j = jamDari(menit);
  return j < 11 ? 'pagi' : j < 15 ? 'siang' : j < 19 ? 'sore' : 'malam';
}

/** Ramai tiap kawasan mengikuti jam: kantor sibuk pagi dan sore, kampus siang, pasar pagi, taman akhir pekan. */
const JAM_SIBUK: Record<Lokasi['distrik'], Record<Waktu, number> & { pekan: number }> = {
  ruko: { pagi: 0.9, siang: 1.1, sore: 1.15, malam: 0.85, pekan: 1 },
  rumah: { pagi: 1.2, siang: 0.85, sore: 1.1, malam: 0.9, pekan: 1.15 },
  kampus: { pagi: 0.8, siang: 1.25, sore: 1.1, malam: 1.05, pekan: 0.8 },
  gedung: { pagi: 1.25, siang: 0.95, sore: 1.2, malam: 0.7, pekan: 0.65 },
  apartemen: { pagi: 1.1, siang: 0.85, sore: 1.1, malam: 1.15, pekan: 1.05 },
  stasiun: { pagi: 1.3, siang: 0.85, sore: 1.3, malam: 0.9, pekan: 0.95 },
  pasar: { pagi: 1.35, siang: 1.0, sore: 0.85, malam: 0.7, pekan: 1.15 },
  taman: { pagi: 1.0, siang: 0.9, sore: 1.2, malam: 0.9, pekan: 1.3 },
};

export function faktorJamSibuk(lokasi: string, menit: number): number {
  const j = JAM_SIBUK[infoLokasi(lokasi).distrik];
  return j[waktuHari(menit)] * (akhirPekan(menit) ? j.pekan : 1);
}

export function pasarMalamAktif(menit: number): boolean {
  return akhirPekan(menit) && jamDari(menit) >= 17;
}

export function tolDibuka(s: SimulasiState): boolean {
  return level(s) >= LEVEL_TOL;
}

export function faktorRenovasi(s: SimulasiState, lokasi: string): number {
  const r = s.renovasi;
  if (!r || r.lokasi !== lokasi) return 1;
  if (s.menit < r.sampai) return 0.7;
  if (s.menit < r.baru) return 1.15;
  return 1;
}

export function billboardAktif(s: SimulasiState, lokasi: string): boolean {
  return (s.billboard ?? []).some((b) => b.lokasi === lokasi && b.sampai > s.menit);
}

/** Semua pengaruh kota untuk cabang aktif. */
export function faktorKota(s: SimulasiState): number {
  const l = s.lokasi ?? 'pusat';
  let f = faktorJamSibuk(l, s.menit);
  if ((HALTE as readonly string[]).includes(idDasar(l))) f *= FAKTOR_HALTE;
  if (pasarMalamAktif(s.menit) && dekatFasilitas(l, 'pasar-malam')) f *= FAKTOR_PASAR_MALAM;
  f *= faktorRenovasi(s, l);
  if (billboardAktif(s, l)) f *= FAKTOR_BILLBOARD;
  if (tolDibuka(s) && LOKASI_TOL.includes(idDasar(l))) f *= FAKTOR_TOL;
  return f;
}

export function hargaBillboard(s: SimulasiState): number {
  return Math.round((HARGA_BILLBOARD * (s.indeks ?? 1)) / 1000) * 1000;
}

export function aksiSewaBillboard(masuk: SimulasiState, lokasi: string): HasilAksi {
  if (cabangDi(masuk, lokasi) < 0) return gagal(masuk, 'Papan iklan hanya bisa disewa di kawasan cabangmu.');
  if (billboardAktif(masuk, lokasi)) return gagal(masuk, 'Papan iklan di kawasan ini masih tayang.');
  const biaya = hargaBillboard(masuk);
  if (masuk.uang < biaya) return gagal(masuk, 'Uang tidak cukup.');
  const s = structuredClone(masuk);
  s.uang -= biaya;
  s.biayaDibayar += biaya;
  catatKeluar(s, biaya);
  s.billboard = [...(s.billboard ?? []).filter((b) => b.sampai > s.menit), { lokasi, sampai: s.menit + HARI_BILLBOARD * 1440 }];
  catat(s, `Papan iklan disewa di ${infoLokasi(lokasi).nama} selama ${HARI_BILLBOARD} hari.`);
  return { state: s, pesan: `Papan iklan tayang di ${infoLokasi(lokasi).nama}. Pelanggan +${Math.round((FAKTOR_BILLBOARD - 1) * 100)}% selama ${HARI_BILLBOARD} hari.` };
}

/** Pagi hari: papan iklan kedaluwarsa dan sesekali satu kawasan direnovasi. */
function pagiKotaHidup(s: SimulasiState): void {
  s.billboard = (s.billboard ?? []).filter((b) => b.sampai > s.menit);
  if (s.renovasi && s.menit >= s.renovasi.baru) s.renovasi = null;
  if (!s.renovasi && acak(s) < 0.03) {
    const pilihan = LOKASI.filter((x) => kotaTerbuka(s, x.kota));
    const l = pilihan[Math.floor(acak(s) * pilihan.length)];
    const awal = Math.floor(s.menit / 1440) * 1440;
    s.renovasi = { lokasi: l.id, sampai: awal + 2 * 1440, baru: awal + 7 * 1440 };
    catat(s, `Kawasan ${l.nama} ditata ulang dua hari: jalan dan trotoar diperbaiki, pelanggan sepi sementara lalu lebih ramai sesudahnya.`);
  }
}

/** Fasilitas yang sedang punya kontrak aktif denganmu. */
export function fasilitasBerkontrak(s: SimulasiState): IdFasilitas[] {
  return FASILITAS.filter((f) => f.klien && (s.kontrak ?? []).some((k) => k.nama === f.klien)).map((f) => f.id);
}

/* ================================================================== */
/* Rantai kerja: permintaan khusus, alat produksi, rak jemur,         */
/* event musiman, dan replay hari                                     */
/* ================================================================== */

export const PELUANG_PERMINTAAN = 0.18;
export const TIP_PERMINTAAN = 0.1;
export const BONUS_PACKING = 0.03;
export const FAKTOR_RENDAM = 0.6;
export const FAKTOR_LIPAT = 0.75;

export const INFO_PERMINTAAN: Record<IdPermintaan, { nama: string; ket: string; tambah: number; biaya: number; alat: string | null }> = {
  'tanpa-pewangi': { nama: 'Tanpa pewangi', ket: 'Pelanggan alergi parfum. Kasir atau staf laundry mencatatnya otomatis.', tambah: 0, biaya: 0, alat: null },
  'pisah-putih': { nama: 'Pisahkan baju putih', ket: 'Cuci terpisah: tambah 10 menit di mesin cuci, kecuali ada meja sortir.', tambah: 10, biaya: 0, alat: 'sortir' },
  'lipat-hotel': { nama: 'Lipat model hotel', ket: 'Lipatan rapi seperti hotel: tambah 15 menit di setrika, kecuali ada mesin lipat.', tambah: 15, biaya: 0, alat: 'lipat' },
  gantungan: { nama: 'Pakai gantungan', ket: 'Baju dikembalikan bergantung: Rp 5.000 per pesanan, gratis bila ada stok hanger di loket.', tambah: 0, biaya: 5000, alat: null },
};
const DAFTAR_PERMINTAAN = Object.keys(INFO_PERMINTAAN) as IdPermintaan[];
/** Tahap terakhir permintaan bisa dipenuhi. */
export const TAHAP_PERMINTAAN: Record<IdPermintaan, JenisMesin> = {
  'tanpa-pewangi': 'setrika', 'pisah-putih': 'cuci', 'lipat-hotel': 'setrika', gantungan: 'setrika',
};

/** Permintaan masih bisa dipenuhi: tahapnya belum lewat dan pesanan belum siap. */
export function bisaPenuhi(p: Pesanan): boolean {
  if (!p.permintaan || p.dipenuhi) return false;
  if (!['tawaran', 'antrian', 'proses'].includes(p.status)) return false;
  const tahap = TAHAP.indexOf(TAHAP_PERMINTAAN[p.permintaan]);
  return p.fase < tahap || (p.fase === tahap && p.status !== 'proses');
}

function penuhiInternal(s: SimulasiState, q: Pesanan, staf: boolean): boolean {
  const info = INFO_PERMINTAAN[q.permintaan!];
  const alat = info.alat !== null && punyaProduksi(s, info.alat);
  let biaya = info.biaya;
  if (q.permintaan === 'gantungan' && (s.produk?.hanger ?? 0) > 0) {
    s.produk.hanger -= 1;
    biaya = 0;
  }
  if (biaya > 0) {
    if (s.uang < biaya) return false;
    s.uang -= biaya;
    s.biayaDibayar += biaya;
    catatKeluar(s, biaya);
  }
  q.dipenuhi = true;
  q.tambahMenit = alat ? 0 : info.tambah;
  catat(s, `${staf ? 'Staf memenuhi' : 'Permintaan dipenuhi:'} ${info.nama.toLowerCase()} untuk ${q.nama}${alat ? ' dengan bantuan alat' : q.tambahMenit ? `, tambah ${q.tambahMenit} menit` : ''}.`);
  return true;
}

export function aksiPenuhiPermintaan(masuk: SimulasiState, id: number): HasilAksi {
  const p = masuk.pesanan.find((x) => x.id === id);
  if (!p || !p.permintaan) return gagal(masuk, 'Pesanan ini tidak punya permintaan khusus.');
  if (!bisaPenuhi(p)) return gagal(masuk, p.dipenuhi ? 'Permintaan sudah dipenuhi.' : 'Tahapnya sudah lewat.');
  const s = structuredClone(masuk);
  const q = s.pesanan.find((x) => x.id === id)!;
  if (!penuhiInternal(s, q, false)) return gagal(masuk, 'Uang tidak cukup.');
  return { state: s, pesan: `${INFO_PERMINTAAN[q.permintaan!].nama} untuk ${q.nama} akan dipenuhi. Tip ${Math.round(TIP_PERMINTAAN * 100)}% menanti.` };
}

/** Staf memenuhi permintaan khusus sendiri: kasir untuk pewangi dan gantungan, staf laundry terampil atau alat untuk sisanya. */
function penuhiOtomatis(s: SimulasiState): void {
  const kasir = (s.stafKasir ?? 0) > 0 || s.manajer;
  const laundry = s.stafLaundry > 0;
  const terampil = laundry && levelStaf(s.stafInfo.laundry.xp) >= 3;
  for (const q of s.pesanan) {
    if (!bisaPenuhi(q) || q.status === 'tawaran') continue;
    const info = INFO_PERMINTAAN[q.permintaan!];
    const alat = info.alat !== null && punyaProduksi(s, info.alat);
    const mampu = q.permintaan === 'tanpa-pewangi' ? kasir || laundry
      : q.permintaan === 'gantungan' ? kasir
        : alat ? laundry || kasir : terampil;
    if (mampu) penuhiInternal(s, q, true);
  }
}

export const PRODUKSI = [
  { id: 'sortir', nama: 'Meja sortir warna', harga: 1200000, minLevel: 3, ket: 'Komplain separuh, +¼ bintang "warna tidak luntur", dan permintaan pisah baju putih tanpa tambahan waktu.' },
  { id: 'rendam', nama: 'Bak rendam noda', harga: 1500000, minLevel: 4, ket: 'Waktu menghilangkan noda di mesin cuci 40% lebih cepat.' },
  { id: 'lipat', nama: 'Mesin lipat', harga: 2500000, minLevel: 5, ket: 'Tahap setrika 25% lebih cepat dan lipat model hotel tanpa tambahan waktu.' },
  { id: 'packing', nama: 'Packing vakum', harga: 1000000, minLevel: 6, ket: 'Cucian dikemas vakum: +¼ bintang dan pembayaran +3%.' },
] as const;

export function punyaProduksi(s: Pick<SimulasiState, 'produksi'>, id: string): boolean {
  return (s.produksi ?? []).includes(id);
}

export function aksiBeliProduksi(masuk: SimulasiState, id: string): HasilAksi {
  const a = PRODUKSI.find((x) => x.id === id);
  if (!a) return gagal(masuk, 'Alat tidak ada.');
  if (punyaProduksi(masuk, id)) return gagal(masuk, 'Cabang ini sudah punya alatnya.');
  if (level(masuk) < a.minLevel) return gagal(masuk, `Butuh level ${a.minLevel}.`);
  if (masuk.uang < a.harga) return gagal(masuk, 'Uang tidak cukup.');
  const s = structuredClone(masuk);
  s.uang -= a.harga;
  s.biayaDibayar += a.harga;
  catatKeluar(s, a.harga);
  s.produksi = [...(s.produksi ?? []), id];
  catat(s, `${a.nama} dipasang di cabang ${infoLokasi(s.lokasi).nama}.`);
  return { state: s, pesan: `${a.nama} terpasang.` };
}

/* ---------- Rak jemur ---------- */

export const MAKS_RAK_JEMUR = 3;
export const HARGA_RAK_JEMUR = 600000;
/** Jemur hanya sampai jam 16.00 supaya kering sebelum gelap. */
export const MENIT_BATAS_JEMUR = 9 * 60;
export const MENIT_ANGKAT = 10;

export function jemurBisa(s: Pick<SimulasiState, 'cuaca' | 'menit'>): boolean {
  return s.cuaca !== 'hujan' && s.menit % 1440 < MENIT_BATAS_JEMUR;
}

export function durasiJemur(s: Pick<SimulasiState, 'cuaca'>, q: Pick<Pesanan, 'kg'>): number {
  return Math.max(30, Math.ceil(q.kg * MENIT_PER_KG.kering * 2 * (s.cuaca === 'mendung' ? 1.5 : 1)));
}

export function rakJemurBebas(s: SimulasiState): number {
  return (s.jemuran ?? []).findIndex((r) => r.pesananId === null);
}

function mulaiJemur(s: SimulasiState, q: Pesanan, i: number): void {
  const r = s.jemuran[i];
  r.pesananId = q.id;
  r.mulai = s.menit;
  r.selesai = s.menit + durasiJemur(s, q);
  r.hujanSejak = null;
  q.status = 'proses';
  q.mesinId = null;
  q.dijemur = i;
}

function kosongkanRak(r: RakJemur): void {
  r.pesananId = null;
  r.hujanSejak = null;
}

export function aksiBeliRakJemur(masuk: SimulasiState): HasilAksi {
  if ((masuk.jemuran ?? []).length >= MAKS_RAK_JEMUR) return gagal(masuk, `Maksimal ${MAKS_RAK_JEMUR} rak jemur per cabang.`);
  if (masuk.uang < HARGA_RAK_JEMUR) return gagal(masuk, 'Uang tidak cukup.');
  const s = structuredClone(masuk);
  s.uang -= HARGA_RAK_JEMUR;
  s.biayaDibayar += HARGA_RAK_JEMUR;
  catatKeluar(s, HARGA_RAK_JEMUR);
  s.jemuran = [...(s.jemuran ?? []), { pesananId: null, mulai: 0, selesai: 0, hujanSejak: null }];
  catat(s, `Rak jemur ke-${s.jemuran.length} dipasang di halaman.`);
  return { state: s, pesan: `Rak jemur terpasang (${s.jemuran.length}/${MAKS_RAK_JEMUR}). Pengering gratis selama cerah.` };
}

export function aksiJemur(masuk: SimulasiState, pesananId: number, rak?: number): HasilAksi {
  const p = masuk.pesanan.find((x) => x.id === pesananId);
  if (!p || p.status !== 'antrian' || TAHAP[p.fase] !== 'kering') return gagal(masuk, 'Hanya cucian yang siap dikeringkan yang bisa dijemur.');
  if (!jemurBisa(masuk)) return gagal(masuk, masuk.cuaca === 'hujan' ? 'Sedang hujan, cucian tidak bisa dijemur.' : 'Sudah sore, cucian tidak akan kering sebelum gelap.');
  const i = rak ?? rakJemurBebas(masuk);
  if (i < 0 || !masuk.jemuran?.[i] || masuk.jemuran[i].pesananId !== null) return gagal(masuk, 'Tidak ada rak jemur kosong.');
  const s = structuredClone(masuk);
  const q = s.pesanan.find((x) => x.id === pesananId)!;
  mulaiJemur(s, q, i);
  const d = durasiJemur(s, q);
  return { state: s, pesan: `${q.kain} ${q.nama} dijemur ${durasiTeks(d)}. Angkat kalau hujan turun.` };
}

export function aksiAngkatJemuran(masuk: SimulasiState, i: number): HasilAksi {
  const r = masuk.jemuran?.[i];
  if (!r || r.pesananId === null) return gagal(masuk, 'Rak ini kosong.');
  const s = structuredClone(masuk);
  const rr = s.jemuran[i];
  const q = s.pesanan.find((x) => x.id === rr.pesananId);
  kosongkanRak(rr);
  if (q && q.status === 'proses') {
    q.status = 'antrian';
    q.dijemur = null;
  }
  return { state: s, pesan: q ? `${q.kain} ${q.nama} diangkat dari jemuran dan kembali ke antrean pengering.` : 'Rak dikosongkan.' };
}

/** Tiap menit: jemuran yang kering lanjut ke setrika; hujan memaksa cucian diangkat. */
function langkahJemuran(s: SimulasiState): void {
  const lincah = s.stafLaundry > 0 && stafSiap(s, 'laundry');
  (s.jemuran ?? []).forEach((r, i) => {
    if (r.pesananId === null) return;
    const q = s.pesanan.find((x) => x.id === r.pesananId);
    if (!q || q.status !== 'proses' || q.dijemur !== i) {
      kosongkanRak(r);
      return;
    }
    if (s.cuaca === 'hujan') {
      if (r.hujanSejak === null) {
        r.hujanSejak = s.menit;
        if (!lincah) catat(s, `Hujan turun! ${q.kain} ${q.nama} masih di rak jemur ${i + 1}. Angkat dalam ${MENIT_ANGKAT} menit.`);
      }
      if (lincah || s.menit - r.hujanSejak >= MENIT_ANGKAT) {
        if (!lincah) q.basah = true;
        q.status = 'antrian';
        q.dijemur = null;
        kosongkanRak(r);
        catat(s, lincah ? `Staf sigap mengangkat ${q.kain} ${q.nama} dari jemuran sebelum basah.` : `${q.kain} ${q.nama} kehujanan di jemuran. Harus dikeringkan ulang dan pelanggan kurang puas.`);
      }
      return;
    }
    r.hujanSejak = null;
    if (r.selesai > s.menit) return;
    kosongkanRak(r);
    q.dijemur = null;
    q.fase += 1;
    q.status = q.fase >= TAHAP.length ? 'siap' : 'antrian';
    catat(s, `${q.kain} ${q.nama} kering dijemur matahari, wangi alami.`);
  });
}

/* ---------- Event musiman ---------- */

export const EVENT_MUSIM: Record<string, { nama: string; ket: string; kilat: boolean; item: SpekKhusus }> = {
  natal: { nama: 'Natal', ket: 'Gaun dan kemeja untuk ibadah dan pesta Natal.', kilat: true, item: { nama: 'Busana Natal', ikon: 'gantungan', kg: [2, 4], perKg: 85000, minLevel: 1, putaran: 1, tambahWaktu: 15 } },
  'tahun-baru': { nama: 'Tahun Baru', ket: 'Baju pesta dan taplak acara malam pergantian tahun.', kilat: true, item: { nama: 'Baju pesta Tahun Baru', ikon: 'gantungan', kg: [2, 5], perKg: 80000, minLevel: 1, putaran: 1, tambahWaktu: 15 } },
  imlek: { nama: 'Imlek', ket: 'Cheongsam, baju merah, dan taplak sembahyang.', kilat: false, item: { nama: 'Cheongsam dan baju merah', ikon: 'gantungan', kg: [2, 4], perKg: 90000, minLevel: 2, putaran: 1, tambahWaktu: 20 } },
  halloween: { nama: 'Halloween', ket: 'Kostum pesta yang penuh cat dan riasan.', kilat: true, item: { nama: 'Kostum Halloween', ikon: 'kaos', kg: [1, 3], perKg: 95000, minLevel: 1, putaran: 2, tambahWaktu: 15 } },
};
export const PELUANG_EVENT = 0.22;

/** Dipanggil aplikasi saat tanggal perangkat masuk atau keluar musim event. */
export function aksiAturEventMusim(masuk: SimulasiState, id: string | null): HasilAksi {
  const baru = id && EVENT_MUSIM[id] ? id : null;
  if ((masuk.eventMusim ?? null) === baru) return gagal(masuk, '');
  const s = structuredClone(masuk);
  s.eventMusim = baru;
  if (baru) catat(s, `Musim ${EVENT_MUSIM[baru].nama}: ${EVENT_MUSIM[baru].ket} Pesanan istimewa lebih sering datang.`);
  return { state: s, pesan: baru ? `Event ${EVENT_MUSIM[baru].nama} dimulai!` : '' };
}

/* ---------- Replay hari ---------- */

function catatJejak(s: SimulasiState, sebelum: { datang: number; pergi: number; masuk: number }): void {
  const menitHari = s.menit % 1440;
  if (menitHari === 0 && s.menit > 0) return;
  const jam = 7 + Math.floor(menitHari / 60);
  if (!Array.isArray(s.jejak)) s.jejak = [];
  let j = s.jejak.find((x) => x.jam === jam);
  if (!j) {
    j = { jam, datang: 0, pergi: 0, antre: 0, masuk: 0 };
    s.jejak.push(j);
  }
  j.datang += Math.max(0, s.jumlahPesanan - sebelum.datang);
  j.pergi += Math.max(0, s.telat - sebelum.pergi);
  j.masuk += Math.max(0, Math.round(s.masukHari - sebelum.masuk));
  const antre = daftarCabang(s).reduce((t, c) => t + c.pesanan.filter((p) => p.status === 'tawaran' || p.status === 'antrian').length, 0);
  j.antre = Math.max(j.antre, antre);
}

function jamTeks(j: number): string {
  return `${String(j % 24).padStart(2, '0')}.00`;
}

/** Kesimpulan singkat dari jejak satu hari. */
export function wawasanHari(jejak: JejakJam[]): string[] {
  if (jejak.length === 0) return [];
  const hasil: string[] = [];
  const ramai = jejak.reduce((a, b) => (b.datang > a.datang ? b : a));
  if (ramai.datang > 0) hasil.push(`Paling ramai jam ${jamTeks(ramai.jam)}–${jamTeks(ramai.jam + 1)}: ${ramai.datang} pelanggan datang.`);
  const antre = jejak.reduce((a, b) => (b.antre > a.antre ? b : a));
  if (antre.antre >= 4) hasil.push(`Antrean terpanjang ${antre.antre} pesanan sekitar jam ${jamTeks(antre.jam)}.`);
  const pergi = jejak.filter((x) => x.pergi > 0);
  const totalPergi = pergi.reduce((t, x) => t + x.pergi, 0);
  if (totalPergi > 0) {
    const parah = pergi.reduce((a, b) => (b.pergi > a.pergi ? b : a));
    hasil.push(`${totalPergi} pesanan batal karena telat, terbanyak jam ${jamTeks(parah.jam)}. Tambah staf atau mesin untuk jam itu.`);
  } else {
    hasil.push('Tidak ada pesanan yang batal karena telat. Bagus!');
  }
  const uang = jejak.reduce((a, b) => (b.masuk > a.masuk ? b : a));
  if (uang.masuk > 0) hasil.push(`Uang paling banyak masuk jam ${jamTeks(uang.jam)}: Rp ${uang.masuk.toLocaleString('id-ID')}.`);
  const sepi = jejak.filter((x) => x.jam < 21 && x.datang === 0).length;
  if (sepi >= 3) hasil.push(`${sepi} jam tanpa pelanggan baru. Promosi bisa mengisi jam sepi.`);
  return hasil;
}


/* ================================================================== */
/* Liburan bersama: semua cabang tutup satu hari                       */
/* ================================================================== */

export const TUJUAN_LIBURAN: Record<string, { nama: string; dasar: number; perStaf: number; semangat: number; reputasi: number; kendaraan: 'motor' | 'bus' | 'mobil' | 'pesawat'; ket: string }> = {
  kampung: { nama: 'Pulang kampung', dasar: 500000, perStaf: 100000, semangat: 15, reputasi: 0, kendaraan: 'motor', ket: 'Murah dan hangat: makan bersama keluarga di desa.' },
  puncak: { nama: 'Puncak', dasar: 1500000, perStaf: 200000, semangat: 25, reputasi: 0, kendaraan: 'bus', ket: 'Udara sejuk dan kebun teh, naik bus bersama tim.' },
  pantai: { nama: 'Pantai', dasar: 2500000, perStaf: 300000, semangat: 30, reputasi: 1, kendaraan: 'mobil', ket: 'Main air dan bakar ikan. Foto tim mampir di media sosial.' },
  bali: { nama: 'Bali', dasar: 8000000, perStaf: 800000, semangat: 45, reputasi: 3, kendaraan: 'pesawat', ket: 'Liburan impian. Semangat penuh dan cerita yang dibicarakan pelanggan.' },
};
export const MAKS_HARI_JADWAL = 30;

export function biayaLiburan(s: SimulasiState, tujuan: string): number {
  const t = TUJUAN_LIBURAN[tujuan];
  if (!t) return 0;
  return Math.round(((t.dasar + t.perStaf * totalStafSemua(s)) * (s.indeks ?? 1)) / 1000) * 1000;
}

/** Hari pertama yang bisa dipilih: besok. Tanggal 1 tidak bisa karena jatuh tempo pajak dan inflasi. */
export function alasanTolakLiburan(s: SimulasiState, h: number): string | null {
  const sekarang = hari(s.menit);
  if (s.tantangan) return 'Tidak bisa liburan saat tantangan mingguan.';
  if (h <= sekarang) return 'Pilih hari mulai besok.';
  if (h > sekarang + MAKS_HARI_JADWAL) return `Paling jauh ${MAKS_HARI_JADWAL} hari lagi.`;
  if (kalender(h).tanggal === 1) return 'Tanggal 1 jatuh tempo pajak dan inflasi. Pilih hari lain.';
  return null;
}

export function aksiJadwalLiburan(masuk: SimulasiState, h: number, tujuan: string): HasilAksi {
  const t = TUJUAN_LIBURAN[tujuan];
  if (!t) return gagal(masuk, 'Tujuan tidak dikenal.');
  const alasan = alasanTolakLiburan(masuk, h);
  if (alasan) return gagal(masuk, alasan);
  const biaya = biayaLiburan(masuk, tujuan);
  const kembali = masuk.liburan?.biaya ?? 0;
  if (masuk.uang + kembali < biaya) return gagal(masuk, 'Uang tidak cukup untuk biaya liburan.');
  const s = structuredClone(masuk);
  s.uang += kembali - biaya;
  s.biayaDibayar += biaya - kembali;
  catatKeluar(s, biaya - kembali);
  s.liburan = { hari: h, tujuan, biaya };
  catat(s, `Liburan ke ${t.nama} dijadwalkan hari ${h}. Semua cabang tutup sehari, pelanggan sudah diberi tahu.`);
  return { state: s, pesan: `Liburan ke ${t.nama} hari ${h} terjadwal. Biaya ${rupiahKecil(biaya)} sudah dibayar.` };
}

export function aksiBatalLiburan(masuk: SimulasiState): HasilAksi {
  const l = masuk.liburan;
  if (!l) return gagal(masuk, 'Belum ada liburan terjadwal.');
  const s = structuredClone(masuk);
  const kembali = Math.round((l.biaya * 0.8) / 1000) * 1000;
  s.uang += kembali;
  catatMasuk(s, kembali);
  s.liburan = null;
  catat(s, `Liburan ke ${TUJUAN_LIBURAN[l.tujuan]?.nama ?? 'tujuan'} dibatalkan. Uang kembali Rp ${kembali.toLocaleString('id-ID')} (80%).`);
  return { state: s, pesan: `Liburan dibatalkan. ${rupiahKecil(kembali)} kembali.` };
}

export function aksiSelesaiAdeganLiburan(masuk: SimulasiState): HasilAksi {
  if (!masuk.adeganLiburan) return gagal(masuk, '');
  const s = structuredClone(masuk);
  s.adeganLiburan = null;
  return { state: s, pesan: 'Selamat datang kembali! Toko buka dengan semangat baru.' };
}

/** Hari H: semua cabang tutup sehari. Pesanan, mesin, dan jemuran ditunda sehari tanpa denda; staf pulang segar. */
function jalankanLiburan(s: SimulasiState): void {
  const l = s.liburan!;
  s.liburan = null;
  const t = TUJUAN_LIBURAN[l.tujuan] ?? TUJUAN_LIBURAN.kampung;
  const staf = totalStafSemua(s);
  let tunda = 0;
  untukTiapCabang(s, () => {
    for (const p of s.pesanan) {
      if (p.status === 'tawaran') {
        p.status = 'batal';
        continue;
      }
      if (!['antrian', 'proses', 'siap'].includes(p.status)) continue;
      p.tenggat += 1440;
      tunda += 1;
    }
    for (const m of s.mesin) {
      if (m.selesaiMenit !== null) m.selesaiMenit += 1440;
      if (m.mulaiMenit !== null) m.mulaiMenit += 1440;
    }
    for (const r of s.jemuran ?? []) {
      if (r.pesananId !== null) {
        r.selesai += 1440;
        r.mulai += 1440;
      }
    }
    for (const info of Object.values(s.stafInfo)) {
      info.semangat = Math.min(100, (info.semangat ?? 70) + t.semangat);
      info.energi = 100;
    }
    s.mogok = null;
    s.airMati = false;
  });
  s.reputasi = jepit(s.reputasi + t.reputasi, 0, 100);
  s.jumlahLiburan = (s.jumlahLiburan ?? 0) + 1;
  s.adeganLiburan = { hari: l.hari, tujuan: l.tujuan, staf, semangat: t.semangat };
  catat(s, `Hari ${l.hari}: semua cabang tutup, tim liburan ke ${t.nama}. ${tunda > 0 ? `${tunda} pesanan ditunda sehari tanpa denda. ` : ''}Semangat staf +${t.semangat}${t.reputasi ? `, reputasi +${t.reputasi}` : ''}.`);
  s.menit += 1440;
}


/* ================================================================== */
/* Pelanggan sultan dan VIP                                           */
/* ================================================================== */

export const BARANG_SULTAN = [
  { nama: 'Gaun desainer', ikon: 'gantungan', kg: 2, harga: 450000, nilai: 40_000_000 },
  { nama: 'Jas tuksedo Italia', ikon: 'gantungan', kg: 2, harga: 380000, nilai: 30_000_000 },
  { nama: 'Seprai sutra', ikon: 'handuk', kg: 4, harga: 520000, nilai: 25_000_000 },
  { nama: 'Karpet Persia', ikon: 'handuk', kg: 8, harga: 900000, nilai: 80_000_000 },
  { nama: 'Kebaya bordir emas', ikon: 'gantungan', kg: 2, harga: 480000, nilai: 35_000_000 },
] as const;
const NAMA_SULTAN = ['Tuan Hartono', 'Nyonya Wijaya', 'Sultan Rahmat', 'Bu Dewi Kusuma', 'Pak Haji Salim', 'Madam Lily'];
export const LEVEL_VIP = 6;
export const PELUANG_VIP = 0.015;
const MAKS_PENGIKUT_VIP = 30;
const DAFTAR_VIP = [
  { nama: 'Raka Pratama', peran: 'aktor film' },
  { nama: 'Sinta Ayu', peran: 'penyanyi' },
  { nama: 'Bapak Wali Kota', peran: 'pejabat' },
  { nama: 'Coach Bima', peran: 'pelatih tim nasional' },
  { nama: 'Mbak Kirana', peran: 'selebgram' },
];

/** Sultan memberi tip besar bila puas, tapi menuntut ganti rugi bila cuciannya mengecewakan. */
function layaniSultan(s: SimulasiState, p: Pesanan, bintang: number): void {
  const nilai = p.sultan!.nilai;
  if (bintang >= 5) {
    const tip = Math.round((p.harga * 0.5) / 1000) * 1000;
    s.uang += tip;
    catatMasuk(s, tip);
    s.reputasi = jepit(s.reputasi + 2, 0, 100);
    catat(s, `${p.nama} sangat puas dengan ${p.kain.toLowerCase()} seharga Rp ${nilai.toLocaleString('id-ID')} dan memberi tip Rp ${tip.toLocaleString('id-ID')}. Reputasi +2.`);
  } else if (bintang <= 2) {
    const ganti = Math.round((nilai * 0.2) / 1000) * 1000;
    s.uang -= ganti;
    s.biayaDibayar += ganti;
    catatKeluar(s, ganti);
    s.reputasi = jepit(s.reputasi - 3, 0, 100);
    catat(s, `${p.nama} kecewa: ${p.kain.toLowerCase()}-nya kurang sempurna. Ganti rugi Rp ${ganti.toLocaleString('id-ID')} dan reputasi -3.`);
  }
}

/* ================================================================== */
/* Perjalanan antar kota                                              */
/* ================================================================== */

export const MODA: Record<string, { nama: string; kali: number; ongkos: number; butuh: string | null }> = {
  kereta: { nama: 'Kereta', kali: 1, ongkos: 150000, butuh: null },
  pesawat: { nama: 'Pesawat', kali: 0.4, ongkos: 1200000, butuh: null },
  'mobil-keluarga': { nama: 'Mobil keluarga', kali: 0.8, ongkos: 0, butuh: 'mobil-keluarga' },
  'mobil-sport': { nama: 'Mobil sport', kali: 0.55, ongkos: 0, butuh: 'mobil-sport' },
  helikopter: { nama: 'Helikopter pribadi', kali: 0.2, ongkos: 0, butuh: 'helikopter' },
  roket: { nama: 'Roket', kali: 0.25, ongkos: 8000000, butuh: null },
};
const URUT_KOTA = ['asri', 'permata', 'mahkota', 'orbit'];
export const MENIT_PER_JARAK = 50;

export function jarakKota(a: string, b: string): number {
  return Math.abs(URUT_KOTA.indexOf(a) - URUT_KOTA.indexOf(b));
}

/** Ke dan dari orbit hanya bisa naik roket; di Bumi semua kendaraan kecuali roket. */
export function modaTersedia(s: SimulasiState, dari?: string, ke?: string): string[] {
  if (dari === 'orbit' || ke === 'orbit') return ['roket'];
  return Object.keys(MODA).filter((m) => m !== 'roket' && (MODA[m].butuh === null || (s.milikPribadi ?? []).includes(MODA[m].butuh!)));
}

/** Kendaraan pribadi tercepat, atau kereta bila belum punya. */
export function modaTerbaik(s: SimulasiState, dari?: string, ke?: string): string {
  if (dari === 'orbit' || ke === 'orbit') return 'roket';
  const milik = modaTersedia(s).filter((m) => MODA[m].ongkos === 0);
  return milik.sort((a, b) => MODA[a].kali - MODA[b].kali)[0] ?? 'kereta';
}

export function durasiPerjalanan(dari: string, ke: string, moda: string): number {
  // Roket ke orbit dihitung satu lompatan, dari kota mana pun.
  const jarak = dari === 'orbit' || ke === 'orbit' ? 2 : jarakKota(dari, ke);
  return Math.max(10, Math.round(jarak * MENIT_PER_JARAK * (MODA[moda]?.kali ?? 1)));
}

export function ongkosPerjalanan(s: SimulasiState, dari: string, ke: string, moda: string): number {
  const jarak = dari === 'orbit' || ke === 'orbit' ? 1 : jarakKota(dari, ke);
  return Math.round(((MODA[moda]?.ongkos ?? 0) * jarak * (s.indeks ?? 1)) / 1000) * 1000;
}

export function aksiBerangkat(masuk: SimulasiState, i: number, moda: string): HasilAksi {
  if (masuk.perjalanan) return gagal(masuk, 'Kamu sedang dalam perjalanan.');
  if (i < 0 || i >= masuk.cabang.length || i === masuk.cabangAktif) return gagal(masuk, 'Cabang tujuan tidak ada.');
  const tujuan = daftarCabang(masuk)[i].lokasi;
  const dari = kotaDari(masuk.lokasi);
  const ke = kotaDari(tujuan);
  if (dari !== ke && !modaTersedia(masuk, dari, ke).includes(moda)) return gagal(masuk, 'Kendaraan itu tidak bisa dipakai untuk perjalanan ini.');
  if (dari === ke) {
    const s = structuredClone(masuk);
    simpanAktif(s);
    pasangCabang(s, i);
    return { state: s, pesan: `Pindah ke cabang ${infoLokasi(s.lokasi).nama}.` };
  }
  const ongkos = ongkosPerjalanan(masuk, dari, ke, moda);
  if (masuk.uang < ongkos) return gagal(masuk, 'Uang tidak cukup untuk ongkos perjalanan.');
  const s = structuredClone(masuk);
  s.uang -= ongkos;
  s.biayaDibayar += ongkos;
  catatKeluar(s, ongkos);
  const lama = durasiPerjalanan(dari, ke, moda);
  s.perjalanan = { ke: i, dari: masuk.lokasi, tujuan, moda, mulai: s.menit, sampai: s.menit + lama };
  catat(s, `Berangkat ke ${infoKota(ke).nama} naik ${MODA[moda].nama.toLowerCase()}, sekitar ${durasiTeks(lama)}.`);
  return { state: s, pesan: `Berangkat ke ${infoLokasi(tujuan).nama} naik ${MODA[moda].nama.toLowerCase()}, tiba ${waktu(s.menit + lama)}.` };
}

function tibaDiKota(s: SimulasiState): void {
  const p = s.perjalanan!;
  s.perjalanan = null;
  const i = daftarCabang(s).findIndex((c) => c.lokasi === p.tujuan);
  if (i < 0 || i === s.cabangAktif) return;
  simpanAktif(s);
  pasangCabang(s, i);
  catat(s, `Tiba di ${infoLokasi(p.tujuan).nama}, ${infoKota(kotaDari(p.tujuan)).nama}.`);
}

/* ================================================================== */
/* Rumah dan kendaraan pemilik                                        */
/* ================================================================== */

export const MILIK_PRIBADI = [
  { id: 'rumah-asri', jenis: 'rumah', nama: 'Rumah taman di Kota Asri', harga: 150_000_000, kota: 'asri', ket: 'Rumah sendiri setelah bertahun-tahun mengontrak. Investor lebih percaya: tawaran modal lebih sering.' },
  { id: 'penthouse', jenis: 'rumah', nama: 'Penthouse Kota Permata', harga: 900_000_000, kota: 'permata', ket: 'Penthouse menghadap marina. Pelanggan VIP lebih sering datang.' },
  { id: 'istana', jenis: 'rumah', nama: 'Istana Kota Mahkota', harga: 6_000_000_000, kota: 'mahkota', ket: 'Istana berkolam dengan taman luas. Puncak gengsi seorang juragan laundry.' },
  { id: 'mobil-keluarga', jenis: 'kendaraan', nama: 'Mobil keluarga', harga: 250_000_000, kota: 'asri', ket: 'Perjalanan antar kota gratis dan 20% lebih cepat dari kereta.' },
  { id: 'mobil-sport', jenis: 'kendaraan', nama: 'Mobil sport', harga: 1_500_000_000, kota: 'permata', ket: 'Perjalanan antar kota gratis, hampir dua kali lebih cepat.' },
  { id: 'helikopter', jenis: 'kendaraan', nama: 'Helikopter pribadi', harga: 9_000_000_000, kota: 'mahkota', ket: 'Antar kota dalam hitungan menit.' },
] as const;

export function punyaPribadi(s: Pick<SimulasiState, 'milikPribadi'>, id: string): boolean {
  return (s.milikPribadi ?? []).includes(id);
}

export function aksiBeliPribadi(masuk: SimulasiState, id: string): HasilAksi {
  const b = MILIK_PRIBADI.find((x) => x.id === id);
  if (!b) return gagal(masuk, 'Barang tidak dikenal.');
  if (punyaPribadi(masuk, id)) return gagal(masuk, 'Sudah kamu miliki.');
  if (!kotaTerbuka(masuk, b.kota)) return gagal(masuk, `Buka ${infoKota(b.kota).nama} dulu.`);
  if (masuk.tantangan) return gagal(masuk, 'Tidak bisa saat tantangan mingguan.');
  if (masuk.uang < b.harga) return gagal(masuk, 'Uang tidak cukup.');
  const s = structuredClone(masuk);
  s.uang -= b.harga;
  s.biayaDibayar += b.harga;
  catatKeluar(s, b.harga);
  s.milikPribadi = [...(s.milikPribadi ?? []), id];
  catat(s, `Pemilik membeli ${b.nama.toLowerCase()} seharga Rp ${b.harga.toLocaleString('id-ID')}.`);
  return { state: s, pesan: `${b.nama} jadi milikmu!` };
}

export function aksiJualPribadi(masuk: SimulasiState, id: string): HasilAksi {
  const b = MILIK_PRIBADI.find((x) => x.id === id);
  if (!b || !punyaPribadi(masuk, id)) return gagal(masuk, 'Belum kamu miliki.');
  const s = structuredClone(masuk);
  const hasil = Math.round(b.harga * 0.7);
  s.uang += hasil;
  catatMasuk(s, hasil);
  s.milikPribadi = s.milikPribadi.filter((x) => x !== id);
  return { state: s, pesan: `${b.nama} terjual Rp ${hasil.toLocaleString('id-ID')} (70%).` };
}

/* ================================================================== */
/* Akhir cerita                                                       */
/* ================================================================== */

export const SYARAT_TAMAT = { nilai: 3_000_000_000, kota: 3 };

export function syaratTamat(s: SimulasiState): { kota: number; nilai: number; cabangKota: number; terpenuhi: boolean } {
  const kota = KOTA.filter((k) => k.id !== 'orbit' && kotaTerbuka(s, k.id)).length;
  const cabangKota = new Set(daftarCabang(s).map((c) => kotaDari(c.lokasi))).size;
  const nilai = nilaiUsaha(s);
  return { kota, nilai, cabangKota, terpenuhi: kota >= SYARAT_TAMAT.kota && cabangKota >= SYARAT_TAMAT.kota && nilai >= SYARAT_TAMAT.nilai };
}

/** Diperiksa tiap pagi: begitu punya cabang di tiga kota dan nilai usaha 3 miliar, cerita tamat. */
function cekTamat(s: SimulasiState): void {
  if (s.tamat || s.tantangan) return;
  if (!syaratTamat(s).terpenuhi) return;
  s.tamat = true;
  s.adeganTamat = true;
  catat(s, 'Dari surat PHK sampai kerajaan laundry di tiga kota. Ceritamu tamat, tapi usahamu terus berjalan!');
}

export function aksiSelesaiAdeganTamat(masuk: SimulasiState): HasilAksi {
  if (!masuk.adeganTamat) return gagal(masuk, '');
  const s = structuredClone(masuk);
  s.adeganTamat = false;
  return { state: s, pesan: 'Selamat, juragan! Permainan berlanjut bebas.' };
}


/* ================================================================== */
/* Kejutan: mantan bos, tamu misterius, reality show                  */
/* ================================================================== */

export const LEVEL_BOS = 8;
export const NAMA_BOS = 'Laundry Pak Gunawan';
export const LEVEL_REALITY = 10;
export const FAKTOR_TENAR = 1.4;
export const MENIT_HANTU = 16 * 60;
export const PELUANG_HANTU = 0.006;

/** Pagi hari: mantan bos membuka laundry saingan, dan sesekali kru TV datang syuting. */
function pagiKejutan(s: SimulasiState): void {
  if (s.tantangan) return;
  if (!s.bosMuncul && level(s) >= LEVEL_BOS) {
    const bebas = LOKASI.filter((l) => l.kota === 'asri' && l.id !== 'pusat' && cabangDi(s, l.id) < 0 && !s.saingan.some((r) => r.lokasi === l.id))
      .sort((a, b) => jarakBlok(a.id, s.cabang[0]?.lokasi ?? 'pusat') - jarakBlok(b.id, s.cabang[0]?.lokasi ?? 'pusat'));
    if (bebas.length > 0) {
      const l = bebas[0];
      s.saingan.push({ lokasi: l.id, nama: NAMA_BOS, tahan: 30, kuat: 0.65, bos: true });
      s.bosMuncul = true;
      s.adeganBos = 'muncul';
      catat(s, `Mantan bosmu, Pak Gunawan, membuka ${NAMA_BOS} di ${l.nama}. Dia ingin membuktikan kamu tidak ada apa-apanya.`);
    }
  }
  if (!s.realityShow && level(s) >= LEVEL_REALITY && acak(s) < 0.04) {
    s.realityShow = { hari: hari(s.menit), rating: 50 };
    catat(s, 'Kru reality show "Juragan Laundry" datang syuting hari ini! Setiap ulasan dan keterlambatan disiarkan.');
  }
}

export function aksiSelesaiAdeganBos(masuk: SimulasiState, rekrut = false): HasilAksi {
  if (!masuk.adeganBos) return gagal(masuk, '');
  const s = structuredClone(masuk);
  const kalah = s.adeganBos === 'kalah';
  s.adeganBos = null;
  if (!kalah) return { state: s, pesan: `Saatnya membuktikan diri. Kalahkan ${NAMA_BOS}!` };
  if (rekrut) {
    const c = daftarCabang(s).find((x) => !x.manajer);
    if (c) {
      diCabang(s, c.lokasi, () => {
        s.manajer = true;
        s.manajerInternal = true;
      });
      catat(s, `Pak Gunawan kini manajer cabang ${infoLokasi(c.lokasi).nama} dengan gaji staf sendiri. Dulu bos, sekarang anak buah.`);
      return { state: s, pesan: `Pak Gunawan jadi manajer cabang ${infoLokasi(c.lokasi).nama}.` };
    }
    s.reputasi = jepit(s.reputasi + 3, 0, 100);
    catat(s, 'Pak Gunawan jadi konsultan usaha. Ceritanya menyebar, reputasi +3.');
    return { state: s, pesan: 'Semua cabang sudah punya manajer, Pak Gunawan jadi konsultan. Reputasi +3.' };
  }
  s.reputasi = jepit(s.reputasi + 1, 0, 100);
  catat(s, 'Kamu memaafkan Pak Gunawan dan membiarkannya pergi. Reputasi +1.');
  return { state: s, pesan: 'Kamu memaafkannya. Reputasi +1.' };
}

/** Tengah malam saat shift malam, tamu misterius kadang datang membawa kebaya kuno. */
function datangHantu(s: SimulasiState): void {
  if (!s.shiftMalam || s.menit % 1440 < MENIT_HANTU) return;
  if (s.pesanan.some((p) => p.hantu && ['tawaran', 'antrian', 'proses', 'siap'].includes(p.status))) return;
  if (acak(s) >= PELUANG_HANTU) return;
  const p = buatPesanan(s);
  p.nama = 'Tamu bersuara lirih';
  p.kain = 'Kebaya kuno';
  p.ikon = 'gantungan';
  p.khusus = 'Kebaya kuno';
  p.hantu = true;
  p.diantar = false;
  p.kilat = false;
  p.harga = Math.round((p.harga * 2.5) / 1000) * 1000;
  p.tenggat = s.menit + 150;
  p.permintaan = null;
  s.pesanan.push(p);
  catat(s, 'Lonceng pintu berbunyi pelan. Seorang tamu bersuara lirih menyodorkan kebaya kuno… padahal di luar tidak ada siapa-siapa.');
}

function tolakHantu(s: SimulasiState): void {
  s.kedip = s.menit + 30;
  for (const info of Object.values(s.stafInfo)) info.semangat = Math.max(0, (info.semangat ?? 70) - 5);
  catat(s, 'Tamu itu menghilang. Lampu toko berkedip dan staf merinding. Semangat staf -5.');
}

/** Hasil reality show saat toko tutup. */
function tutupReality(s: SimulasiState): { rating: number; hasil: string } | undefined {
  const r = s.realityShow;
  if (!r) return undefined;
  s.realityShow = null;
  const rating = Math.round(r.rating);
  if (rating >= 70) {
    s.tenar = 2 * 1440;
    s.reputasi = jepit(s.reputasi + 5, 0, 100);
    catat(s, `Reality show tayang dengan rating ${rating}! Tokomu jadi perbincangan: pelanggan lebih ramai dua hari, reputasi +5.`);
    return { rating, hasil: 'Rating tinggi: pelanggan +40% dua hari dan reputasi +5.' };
  }
  if (rating < 40) {
    s.viral = Math.max(s.viral ?? 0, 360);
    s.reputasi = jepit(s.reputasi - 5, 0, 100);
    catat(s, `Reality show tayang dengan rating ${rating}. Penonton menertawakan kekacauan tokomu. Reputasi -5.`);
    return { rating, hasil: 'Rating jeblok: jadi bahan tertawaan dan reputasi -5.' };
  }
  s.reputasi = jepit(s.reputasi + 1, 0, 100);
  catat(s, `Reality show tayang dengan rating ${rating}. Lumayan, reputasi +1.`);
  return { rating, hasil: 'Rating biasa saja: reputasi +1.' };
}
