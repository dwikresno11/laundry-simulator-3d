export type JenisMesin = 'cuci' | 'kering' | 'setrika';

export const TAHAP: JenisMesin[] = ['cuci', 'kering', 'setrika'];

export interface Mesin {
  id: number;
  jenis: JenisMesin;
  level: number;
  kapasitas: number;
  selesaiMenit: number | null;
  mulaiMenit: number | null;
  pesananId: number | null;
  rusak: boolean;
}

export type StatusPesanan = 'tawaran' | 'antrian' | 'proses' | 'siap' | 'selesai' | 'batal';

export interface Pesanan {
  id: number;
  nama: string;
  kain: string;
  ikon: string;
  kg: number;
  noda: number;
  harga: number;
  tenggat: number;
  fase: number;
  status: StatusPesanan;
  mesinId: number | null;
  /** true: pelanggan pulang dan pesanan diantar ke rumah; false: pelanggan menunggu dan mengambil di loket. */
  diantar: boolean;
}

export interface SimulasiState {
  versi: 7;
  benih: number;
  menit: number;
  uang: number;
  reputasi: number;
  mesin: Mesin[];
  pesanan: Pesanan[];
  deterjen: number;
  parfum: number;
  stafLaundry: number;
  stafAntar: number;
  /** Staf kasir menerima tawaran otomatis bila ada mesin cuci yang muat. */
  stafKasir: number;
  selesai: number;
  telat: number;
  jumlahPesanan: number;
  jumlahMesin: number;
  catatan: string[];
  promosiSisa: number;
  promosiTingkat: number;
  masukHari: number;
  keluarHari: number;
  promosiHari: number;
  selesaiHari: number;
  telatHari: number;
  laporanTerakhir: LaporanHari | null;
  riwayatLaporan: LaporanHari[];
  tagihanListrik: number;
  tagihanAir: number;
  tagihanSewa: number;
  tagihanGaji: number;
  biayaDeterjen: number;
  biayaDibayar: number;
  utang: number;
  ruangan: number;
  pinjaman: number;
  bungaDibayar: number;
  profil: { nama: string; laundry: string };
}

export interface HasilAksi {
  state: SimulasiState;
  pesan: string;
}

export interface LaporanHari {
  hari: number;
  pemasukan: number;
  pengeluaran: number;
  laba: number;
  listrik: number;
  air: number;
  sewa: number;
  gaji: number;
  promosi: number;
  selesai: number;
  telat: number;
  saldo: number;
}

export interface PaketPromosi {
  id: string;
  nama: string;
  biaya: number;
  durasi: number;
  tambah: number;
}
