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
  /** Menit kerja sejak servis terakhir. Makin tinggi, makin sering rusak. */
  aus: number;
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
  /** Pesanan kilat: harga lebih tinggi, tenggat lebih pendek. */
  kilat: boolean;
  /** Nama pesanan khusus (Jas pengantin, Karpet, Seragam sekolah) atau null. */
  khusus: string | null;
  /** Level mesin minimal yang boleh mengerjakan pesanan ini. */
  minLevel: number;
  /** Sisa putaran cuci. Karpet butuh dua putaran. */
  putaranCuci: number;
  /** Menit pesanan datang, untuk menghitung lama menunggu. */
  datang: number;
  pakaiDeterjen: boolean;
  /** Pelanggan tetap yang datang lagi. */
  langganan: boolean;
  /** Dibayar dari kuota paket member, bukan saat diantar. */
  member: boolean;
  /** Id kontrak B2B bila pesanan ini kiriman rutin klien. */
  kontrak?: number | null;
  /** Permintaan khusus pelanggan, misalnya tanpa pewangi atau lipat model hotel. */
  permintaan?: IdPermintaan | null;
  /** Permintaan khusus sudah dipenuhi. */
  dipenuhi?: boolean;
  /** Menit tambahan di tahap berikutnya karena permintaan khusus. */
  tambahMenit?: number;
  /** Nomor rak jemur yang sedang menjemur pesanan ini. */
  dijemur?: number | null;
  /** Sempat kehujanan di jemuran. */
  basah?: boolean;
  /** Id pelanggan unik (Bu Ningsih, Mas Arif, ...) bila pesanan ini milik mereka. */
  tokoh?: string | null;
  /** Pelanggan sultan di kota mewah: barang sangat mahal, tip besar, ganti rugi besar. */
  sultan?: { nilai: number } | null;
  /** Pelanggan VIP (artis, pejabat): bayaran tiga kali, tidak boleh telat. */
  vip?: string | null;
  /** Tamu misterius tengah malam. */
  hantu?: boolean;
  /** Id layanan khusus yang butuh alat (sepatu, boneka, dry clean). */
  layanan?: string | null;
  /** Masuk lewat aplikasi order online: komisi dipotong dan bintangnya ikut rating aplikasi. */
  online?: boolean;
  /** Noda sudah digosok lewat mini-game (sekali per pesanan). */
  digosok?: boolean;
  /** Dilipat rapi lewat mini-game, menambah bintang. */
  rapi?: boolean;
}

export type SifatStaf = 'biasa' | 'rajin' | 'ceroboh' | 'ramah' | 'cepat';
export type Pemasok = 'hemat' | 'standar' | 'premium';
export type PilihanKomplain = 'maaf' | 'ganti' | 'abaikan' | 'periksa';

/** Laundry saingan yang buka di lahan kosong peta kota. */
export interface Saingan {
  lokasi: string;
  nama: string;
  /** Sisa daya tahan dalam hari. Habis berarti bangkrut. */
  tahan: number;
  /** Pengali pelanggan cabang di dekatnya, misalnya 0,8. */
  kuat: number;
  /** Laundry milik mantan bos yang dulu mem-PHK pemilik. */
  bos?: boolean;
}

export interface AcaraKawasan {
  id: string;
  lokasi: string;
  sisa: number;
}

/** Kontrak cucian rutin dari usaha lain: tiap pagi ada kiriman yang harus selesai sebelum jam tertentu. */
export interface Kontrak {
  id: number;
  nama: string;
  kain: string;
  ikon: string;
  lokasi: string;
  kg: number;
  perKg: number;
  /** Batas selesai tiap hari, dalam menit sejak toko buka. */
  jam: number;
  hari: number;
  sisaHari: number;
  denda: number;
  peringatan: number;
  /** Menit terakhir tawaran berlaku. Untuk kontrak aktif tidak dipakai. */
  berlaku: number;
}

export interface Komplain {
  id: number;
  /** Klaim palsu: pemeriksaan CCTV membuktikan toko tidak salah. */
  palsu?: boolean;
  /** Sudah diperiksa dan terbukti benar. */
  diperiksa?: boolean;
  nama: string;
  masalah: string;
  harga: number;
  /** Ganti rugi penuh bila pelanggan dibayar ganti. */
  nilai: number;
  berlaku: number;
  lokasi: string;
}

export interface Waralaba {
  id: number;
  nama: string;
  kota: string;
  biaya: number;
  royalti: number;
  hari: number;
  sisaHari: number;
  dibayar: number;
  kecewa: number;
  berlaku: number;
}

export interface StatCabang {
  masukHari: number;
  masukTotal: number;
  selesaiHari: number;
  selesaiTotal: number;
  telatHari: number;
  telatTotal: number;
}

export type Cuaca = 'cerah' | 'mendung' | 'hujan';
export type IdAcara = 'padam' | 'inspeksi' | 'saingan';
export type PeranStaf = 'laundry' | 'antar' | 'kasir';

export interface Ulasan {
  nama: string;
  bintang: number;
  alasan: string;
  hari: number;
}

export interface PelangganTetap {
  nama: string;
  kunjungan: number;
  /** Rata-rata bintang dari kunjungan pelanggan ini. */
  puas: number;
  /** Sisa kuota paket member dalam kg. */
  memberKg: number;
}

export interface InfoStaf {
  energi: number;
  xp: number;
  /** Semangat 0–100: turun karena lembur dan kelelahan, naik karena bonus dan acara tim. */
  semangat?: number;
  /** Energi terendah hari ini, dipakai menilai kelelahan saat pagi. */
  minEnergi?: number;
}

export type JenisTarget = 'selesai' | 'tanpa-telat' | 'bintang' | 'pemasukan';

export interface TargetHarian {
  jenis: JenisTarget;
  angka: number;
  teks: string;
  hadiah: number;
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
  profil: { nama: string; laundry: string; karakter?: string };
  cuaca: Cuaca;
  cuacaSisa: number;
  acara: { id: IdAcara; sisa: number } | null;
  acaraJadwal: { id: IdAcara; menit: number } | null;
  ulasan: Ulasan[];
  bintangTotal: number;
  bintangJumlah: number;
  bintangHari: number;
  bintangHariJumlah: number;
  langganan: PelangganTetap[];
  stafInfo: Record<PeranStaf, InfoStaf>;
  kasirTolakKilat: boolean;
  dekorasi: string[];
  target: TargetHarian | null;
  /** Menit ketika tiap staf antar di cabang aktif kembali dari mengantar. */
  kurirBebas: number[];
  /** Lokasi cabang yang sedang dibuka di layar. */
  lokasi: string;
  /** Semua cabang. Data cabang aktif yang terbaru ada di kolom utama state, bukan di sini. */
  cabang: Cabang[];
  cabangAktif: number;
  /** Kontrak bagi hasil yang sedang berjalan. */
  investor: Investor[];
  /** Tawaran investor yang menunggu jawaban. */
  tawaranInvestor: Investor[];
  idInvestor: number;
  /** Level terakhir yang sudah menerima bonus kenaikan level. */
  levelBonus: number;
  /** Pencapaian yang bonusnya sudah diklaim. */
  lencanaDiambil: string[];
  /** Kasir memesan deterjen sendiri saat stok hampir habis. */
  kasirStok: boolean;
  /** Alat layanan khusus di cabang aktif. */
  alat: string[];
  /** Sifat tiap staf di cabang aktif, urut sesuai jumlah staf per peran. */
  sifat: Record<PeranStaf, SifatStaf[]>;
  /** Statistik cabang aktif. */
  stat: StatCabang;
  /** Manajer menjalankan cabang saat tidak sedang dibuka pemain. */
  manajer: boolean;
  /** Gedung milik sendiri: sewa tidak lagi ditagih. */
  milik: boolean;
  hijau: Hijau;
  kendaraan: Kendaraan;
  gaya: GayaToko;
  kucing: boolean;
  /** Mesin cuci koin swalayan di cabang ini. */
  koin: { jumlah: number; aus: number };
  /** Alat produksi tambahan: meja sortir, bak rendam, mesin lipat, packing vakum. */
  produksi: string[];
  /** Rak jemur di halaman: pengganti pengering yang gratis tapi takut hujan. */
  jemuran: RakJemur[];
  /** Kenaikan gaji yang disetujui per peran (kelipatan). */
  gajiNaik: Record<PeranStaf, number>;
  /** Peran yang sedang mogok hari ini. */
  mogok: PeranStaf | null;
  hariBonus: number;
  hariAcaraTim: number;
  /** Manajer hasil promosi staf sendiri: gaji lebih murah. */
  manajerInternal: boolean;
  /** PDAM mati hari ini: mesin cuci butuh air tangki. */
  airMati: boolean;
  saingan: Saingan[];
  sainganKalah: number;
  acaraKawasan: AcaraKawasan | null;
  kontrak: Kontrak[];
  tawaranKontrak: Kontrak[];
  idKontrak: number;
  kontrakSelesai: number;
  /** Harga jual dalam persen dari harga dasar. */
  hargaPersen: number;
  pemasok: Pemasok;
  komplain: Komplain[];
  idKomplain: number;
  /** Sisa menit kabar buruk viral di media sosial. */
  viral: number;
  tokohKunjungan: Record<string, number>;
  /** Cucian yang belum dibayar Mas Arif. */
  piutang: number;
  /** Indeks bab cerita yang sedang berjalan. */
  misi: number;
  waralaba: Waralaba[];
  tawaranWaralaba: Waralaba[];
  idWaralaba: number;
  waralabaTotal: number;
  /** Investasi pribadi pemilik lewat aplikasi di ponsel. */
  investasi: Investasi;
  /** Cicilan KPR gedung cabang. */
  kpr: Kpr[];
  /** Omzet pesanan sejak pajak terakhir, dasar pajak UMKM 0,5%. */
  omzetBulan: number;
  pajakDibayar: number;
  /** Ojek online mengantar pesanan bila kurir sendiri tidak ada. */
  ojol: boolean;
  chat: PesanChat[];
  idChat: number;
  pengikut: number;
  /** Hari terakhir tiap jenis posting media sosial. */
  postingHari: Record<string, number>;
  online: { aktif: boolean; ratingTotal: number; ratingJumlah: number };
  banjir: { lokasi: string; sisa: number } | null;
  asuransi: boolean;
  /** Indeks harga karena inflasi, mulai 1. */
  indeks: number;
  warisan: { poin: number; kali: number };
  /** Toko buka sampai tengah malam dengan shift malam. */
  shiftMalam: boolean;
  /** Loker titip laundry di tempat ramai; isinya dikirim ke cabang tertentu tiap pagi. */
  loker: Array<{ tempat: string; cabang: string }>;
  /** Stok produk yang dijual kasir di loket. */
  produk: Record<string, number>;
  produkTerjual: number;
  /** Permintaan naik gaji dari staf, menunggu jawaban. */
  permintaanGaji: Array<{ id: number; lokasi: string; peran: PeranStaf; hari: number }>;
  idPermintaan: number;
  /** Tawaran saingan membeli salah satu cabang. */
  tawaranBeli: { lokasi: string; harga: number; nama: string; berlaku: number } | null;
  /** Papan iklan yang disewa di kawasan cabang, berlaku sampai menit tertentu. */
  billboard: Array<{ lokasi: string; sampai: number }>;
  /** Event musiman sesuai tanggal perangkat (Tahun Baru, Imlek, Halloween, Natal). */
  eventMusim: string | null;
  /** Liburan bersama yang dijadwalkan: semua cabang tutup satu hari penuh. */
  liburan: { hari: number; tujuan: string; biaya: number } | null;
  /** Adegan liburan yang belum ditonton pemain. */
  adeganLiburan: { hari: number; tujuan: string; staf: number; semangat: number } | null;
  jumlahLiburan: number;
  /** Kota yang izin usahanya sudah terbit. */
  kotaTerbuka: string[];
  /** Perjalanan pemilik ke cabang di kota lain. */
  perjalanan: { ke: number; dari: string; tujuan: string; moda: string; mulai: number; sampai: number } | null;
  /** Rumah dan kendaraan pribadi pemilik. */
  milikPribadi: string[];
  /** Cerita utama sudah tamat; adeganTamat menunggu ditonton. */
  tamat: boolean;
  adeganTamat: boolean;
  /** Mantan bos membuka laundry saingan; adegan muncul dan kalah. */
  bosMuncul: boolean;
  adeganBos: 'muncul' | 'kalah' | null;
  /** Syuting reality show hari ini. */
  realityShow: { hari: number; rating: number } | null;
  /** Menit sisa ketenaran setelah reality show sukses: pelanggan lebih ramai. */
  tenar: number;
  /** Lampu toko berkedip sampai menit ini (tamu misterius ditolak). */
  kedip: number;
  hantuDilayani: number;
  /** Jejak tiap jam hari ini untuk replay hari. */
  jejak: JejakJam[];
  /** Penataan ulang kawasan: sepi sampai `sampai`, lalu lebih ramai sampai `baru`. */
  renovasi: { lokasi: string; sampai: number; baru: number } | null;
  kesulitan: Kesulitan;
  /** Terisi bila state ini permainan tantangan mingguan, bukan usaha utama. */
  tantangan: { minggu: string } | null;
}

/** Investor menyetor modal dan menerima persentase laba harian selama beberapa hari. */
export interface Investor {
  id: number;
  nama: string;
  modal: number;
  persen: number;
  hari: number;
  sisaHari: number;
  dibayar: number;
  /** Menit terakhir tawaran masih berlaku. */
  berlaku: number;
  /** Hari rugi beruntun. Tiga kali berturut-turut, investor menarik diri. */
  rugiBeruntun?: number;
}

/** Data yang dimiliki tiap cabang. Uang, reputasi, level, dan profil dipakai bersama. */
export interface Cabang {
  lokasi: string;
  mesin: Mesin[];
  pesanan: Pesanan[];
  ruangan: number;
  stafLaundry: number;
  stafAntar: number;
  stafKasir: number;
  stafInfo: Record<PeranStaf, InfoStaf>;
  kasirTolakKilat: boolean;
  dekorasi: string[];
  kurirBebas: number[];
  alat: string[];
  sifat: Record<PeranStaf, SifatStaf[]>;
  stat: StatCabang;
  /** Manajer menjalankan cabang saat tidak sedang dibuka pemain. */
  manajer: boolean;
  /** Gedung milik sendiri: sewa tidak lagi ditagih. */
  milik: boolean;
  hijau: Hijau;
  kendaraan: Kendaraan;
  gaya: GayaToko;
  kucing: boolean;
  /** Mesin cuci koin swalayan di cabang ini. */
  koin: { jumlah: number; aus: number };
  /** Alat produksi tambahan: meja sortir, bak rendam, mesin lipat, packing vakum. */
  produksi: string[];
  /** Rak jemur di halaman: pengganti pengering yang gratis tapi takut hujan. */
  jemuran: RakJemur[];
  /** Kenaikan gaji yang disetujui per peran (kelipatan). */
  gajiNaik: Record<PeranStaf, number>;
  /** Peran yang sedang mogok hari ini. */
  mogok: PeranStaf | null;
  hariBonus: number;
  hariAcaraTim: number;
  /** Manajer hasil promosi staf sendiri: gaji lebih murah. */
  manajerInternal: boolean;
  /** PDAM mati hari ini: mesin cuci butuh air tangki. */
  airMati: boolean;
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
  bintang?: number | null;
  target?: { teks: string; tercapai: boolean; hadiah: number } | null;
  bagiHasil?: number;
  /** Pesanan yang belum selesai saat tutup dan dilanjutkan besok pagi tanpa denda. */
  lanjutBesok?: number;
  royalti?: number;
  thr?: number;
  kpr?: number;
  asuransi?: number;
  pajak?: number;
  perCabang?: Array<{ lokasi: string; masuk: number; selesai: number; telat: number; staf: number }>;
  /** Replay hari: pelanggan datang, pergi, panjang antrean, dan uang masuk tiap jam. */
  jejak?: JejakJam[];
  /** Kesimpulan otomatis dari replay hari. */
  wawasan?: string[];
  /** Hasil reality show yang tayang hari ini. */
  reality?: { rating: number; hasil: string };
}

export interface PaketPromosi {
  id: string;
  nama: string;
  biaya: number;
  durasi: number;
  tambah: number;
}

/* ---------- Investasi di ponsel pemilik ---------- */

export type JenisAset = 'pasar-uang' | 'obligasi' | 'saham' | 'properti' | 'kripto';

export interface Kepemilikan {
  unit: number;
  /** Total uang yang dikeluarkan untuk unit yang masih dipegang, termasuk biaya. */
  modal: number;
}

export interface Deposito {
  id: number;
  pokok: number;
  /** Bunga per tahun, misalnya 0.05. */
  bunga: number;
  /** Lama dalam bulan; 1 hari permainan = 1 bulan pasar. */
  tenor: number;
  mulai: number;
  /** Hari permainan saat jatuh tempo. */
  jatuh: number;
}

export interface BeritaPasar {
  hari: number;
  aset: string | null;
  teks: string;
  naik: boolean;
}

export interface Investasi {
  /** Benih acak pasar, terpisah dari benih permainan supaya alur toko tidak berubah. */
  benih: number;
  harga: Record<string, number>;
  /** Harga saat pasar dibuka pagi ini, untuk persentase perubahan harian. */
  hargaPagi: Record<string, number>;
  riwayat: Record<string, number[]>;
  porto: Record<string, Kepemilikan>;
  deposito: Deposito[];
  idDeposito: number;
  /** Untung atau rugi yang sudah dicairkan, termasuk kupon dan bunga deposito. */
  realisasi: number;
  /** Kupon obligasi yang terkumpul per jam kepemilikan, dibayar tiap pagi. */
  kuponBerjalan: number;
  /** Dividen saham dan dana properti yang terkumpul per jam kepemilikan, dibayar tiap pagi. */
  dividenBerjalan: number;
  dividenTotal: number;
  berita: BeritaPasar[];
}

/* ---------- Usaha lanjutan ---------- */

export type Kendaraan = 'motor' | 'mobil';

export interface Hijau {
  surya: boolean;
  hemat: boolean;
  jemur: boolean;
}

export interface GayaToko {
  dinding: number | null;
  lantai: number | null;
  seragam: number | null;
}

export interface Kpr {
  lokasi: string;
  sisa: number;
  cicilan: number;
}

export interface PesanChat {
  id: number;
  dari: string;
  tokoh: string | null;
  teks: string;
  hari: number;
  dibaca: boolean;
  /** Permintaan cucian yang bisa diterima atau ditolak. */
  pesanan: { kg: number; harga: number; kain: string; diantar: boolean } | null;
  status: 'baru' | 'diterima' | 'ditolak' | 'kedaluwarsa' | 'info';
}

export type Kesulitan = 'santai' | 'normal' | 'sulit';

export type IdPermintaan = 'tanpa-pewangi' | 'pisah-putih' | 'lipat-hotel' | 'gantungan';

export interface RakJemur {
  pesananId: number | null;
  mulai: number;
  selesai: number;
  /** Menit hujan mulai turun saat ada cucian di rak; null bila belum kehujanan. */
  hujanSejak: number | null;
}

export interface JejakJam {
  /** Jam mulai, 7 sampai 23. */
  jam: number;
  datang: number;
  pergi: number;
  antre: number;
  masuk: number;
}
