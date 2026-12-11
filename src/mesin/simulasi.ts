import { TAHAP } from './tipe';
import type { HasilAksi, JenisMesin, LaporanHari, Mesin, PaketPromosi, Pesanan, SimulasiState } from './tipe';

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
export const BUNGA_HARIAN = 0.003;
export const MAKS_PINJAMAN = 20000000;
export const PAKET_PINJAMAN = [2000000, 5000000, 10000000];
export const PAKET_BAYAR = [500000, 1000000];
export const PELUANG_DASAR = 0.008;
export const PELUANG_REPUTASI = 0.055;
export const NAIK_REPUTASI = 0.75;

export function peluangPelanggan(s: SimulasiState): number {
  return PELUANG_DASAR + PELUANG_REPUTASI * Math.pow(s.reputasi / 100, 2)
    + (s.promosiSisa > 0 ? s.promosiTingkat : 0);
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
  return BIAYA_UPGRADE_RUANGAN * s.ruangan;
}

export function level(s: SimulasiState): number {
  return 1 + Math.floor(s.selesai / 5);
}

export function xp(s: SimulasiState): number {
  return s.selesai % 5;
}

export const LENCANA: Array<{ id: string; nama: string; cek: (s: SimulasiState) => boolean }> = [
  { id: 'pertama', nama: 'Pesanan pertama', cek: (s) => s.selesai >= 1 },
  { id: 'sepuluh', nama: '10 pesanan', cek: (s) => s.selesai >= 10 },
  { id: 'reputasi', nama: 'Reputasi 80', cek: (s) => s.reputasi >= 80 },
  { id: 'staf', nama: 'Punya staf laundry', cek: (s) => s.stafLaundry > 0 },
  { id: 'kurir', nama: 'Punya staf antar', cek: (s) => s.stafAntar > 0 },
  { id: 'kasir', nama: 'Punya staf kasir', cek: (s) => (s.stafKasir ?? 0) > 0 },
  { id: 'mesin', nama: '5 mesin', cek: (s) => s.mesin.length >= 5 },
  { id: 'bebas-utang', nama: 'Bebas utang', cek: (s) => s.utang === 0 && s.pinjaman === 0 && s.selesai >= 3 },
];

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
  s.catatan.unshift(`[${waktu(s.menit)}] ${teks}`);
  s.catatan = s.catatan.slice(0, 30);
}

function buatPesanan(s: SimulasiState): Pesanan {
  const kain = KAIN[Math.floor(acak(s) * KAIN.length)];
  const kg = 2 + Math.floor(acak(s) * 8);
  const noda = 1 + Math.floor(acak(s) * 3);
  const harga = Math.round((kg * kain.dasar + noda * 20000) / 1000) * 1000;
  const tenggat = s.menit + Math.max(90, 120 + kg * 8 - noda * 5);
  const diantar = acak(s) < 0.45;
  s.jumlahPesanan += 1;
  return {
    id: s.jumlahPesanan,
    nama: NAMA[Math.floor(acak(s) * NAMA.length)],
    kain: kain.nama,
    ikon: kain.ikon,
    kg,
    noda,
    harga,
    tenggat,
    fase: 0,
    status: 'tawaran',
    mesinId: null,
    diantar,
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
  };
  for (const jenis of TAHAP) {
    s.jumlahMesin += 1;
    s.mesin.push({
      id: s.jumlahMesin,
      jenis,
      level: 1,
      kapasitas: 8,
      selesaiMenit: null,
      mulaiMenit: null,
      pesananId: null,
      rusak: false,
    });
  }
  for (let i = 0; i < 3; i += 1) s.pesanan.push(buatPesanan(s));
  catat(s, 'Laundry buka 07.00 sampai 21.00. Laporan keuangan muncul saat tutup.');
  return s;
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

function bayarAntar(s: SimulasiState, p: Pesanan): void {
  const bonus = 1 + s.parfum * 0.08;
  const terima = Math.round(p.harga * bonus);
  s.uang += terima;
  s.selesai += 1;
  s.selesaiHari += 1;
  catatMasuk(s, terima);
  p.status = 'selesai';
  p.mesinId = null;
  if (s.menit <= p.tenggat) s.reputasi = jepit(s.reputasi + NAIK_REPUTASI, 0, 100);
  catat(s, `${p.nama} menerima ${p.kain} ${p.kg} kg. Masuk Rp ${terima.toLocaleString('id-ID')}.`);
}

function akumulasiTagihan(s: SimulasiState): void {
  for (const m of s.mesin) {
    if (m.rusak) continue;
    if (m.pesananId !== null) {
      s.tagihanListrik += TARIF_LISTRIK[m.jenis];
      if (m.jenis === 'cuci') s.tagihanAir += TARIF_AIR;
    } else {
      s.tagihanListrik += TARIF_SIAGA;
    }
  }
  s.tagihanSewa += SEWA_PER_MENIT;
}

function bayarTagihan(s: SimulasiState): void {
  if (s.pinjaman > 0) {
    const bunga = Math.round(s.pinjaman * BUNGA_HARIAN);
    s.pinjaman += bunga;
    s.bungaDibayar += bunga;
    catat(s, `Bunga bank Rp ${bunga.toLocaleString('id-ID')} ditambahkan ke pinjaman.`);
  }
  const total = totalTagihan(s);
  const rincian = `listrik Rp ${Math.round(s.tagihanListrik).toLocaleString('id-ID')}, air Rp ${Math.round(s.tagihanAir).toLocaleString('id-ID')}, sewa Rp ${Math.round(s.tagihanSewa).toLocaleString('id-ID')}, gaji Rp ${Math.round(s.tagihanGaji).toLocaleString('id-ID')}`;
  let dibayar = total;
  if (s.uang >= total) {
    s.uang -= total;
  } else {
    dibayar = Math.max(0, s.uang);
    s.utang += total - dibayar;
    s.uang = 0;
  }
  s.biayaDibayar += dibayar;
  catatKeluar(s, dibayar);
  if (s.uang > 0 && s.utang > 0) {
    const cicilan = Math.min(s.uang, s.utang);
    s.uang -= cicilan;
    s.utang -= cicilan;
    s.biayaDibayar += cicilan;
    catatKeluar(s, cicilan);
    dibayar += cicilan;
  }
  s.tagihanListrik = 0;
  s.tagihanAir = 0;
  s.tagihanSewa = 0;
  s.tagihanGaji = 0;
  catat(s, `Tagihan harian dibayar Rp ${Math.round(dibayar).toLocaleString('id-ID')}: ${rincian}.${s.utang > 0 ? ` Sisa utang Rp ${Math.round(s.utang).toLocaleString('id-ID')}.` : ''}`);
}

function tutupHari(s: SimulasiState): void {
  s.tagihanGaji = GAJI_HARIAN * (s.stafLaundry + s.stafAntar + (s.stafKasir ?? 0));
  const listrik = s.tagihanListrik;
  const air = s.tagihanAir;
  const sewa = s.tagihanSewa;
  const gaji = s.tagihanGaji;
  bayarTagihan(s);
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
  };
  s.laporanTerakhir = laporan;
  s.riwayatLaporan = [laporan, ...s.riwayatLaporan].slice(0, 7);
  s.masukHari = 0;
  s.keluarHari = 0;
  s.promosiHari = 0;
  s.selesaiHari = 0;
  s.telatHari = 0;
  s.menit += 1440 - MENIT_BUKA;
  catat(s, `Toko tutup jam ${JAM_TUTUP}. Laporan keuangan hari ${laporan.hari} siap dibaca.`);
}

export function menitBerikut(masuk: SimulasiState): SimulasiState {
  if (masuk.laporanTerakhir) return masuk;
  const s = structuredClone(masuk);
  s.menit += 1;
  akumulasiTagihan(s);
  if (s.promosiSisa > 0) {
    s.promosiSisa -= 1;
    if (s.promosiSisa === 0) {
      s.promosiTingkat = 0;
      catat(s, 'Promosi berakhir.');
    }
  }

  for (const m of s.mesin) {
    if (m.pesananId === null || m.selesaiMenit === null || m.rusak || m.selesaiMenit > s.menit) continue;
    const p = s.pesanan.find((x) => x.id === m.pesananId);
    lepas(m);
    if (!p || p.status !== 'proses') continue;
    p.mesinId = null;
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

  for (const m of s.mesin) {
    if (m.pesananId === null || m.rusak || acak(s) >= 0.0008) continue;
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
    p.status = 'batal';
    s.telat += 1;
    s.telatHari += 1;
    s.reputasi = jepit(s.reputasi - 2, 0, 100);
    if (p.mesinId !== null) {
      const m = s.mesin.find((x) => x.id === p.mesinId);
      if (m) lepas(m);
      p.mesinId = null;
    }
    catat(s, `Pesanan ${p.nama} telat dan dibatalkan. Reputasi turun 2.`);
  }

  isiOtomatis(s);
  // Staf antar hanya mengantar pesanan antar-rumah. Pelanggan yang menunggu mengambil sendiri di loket.
  // Staf kasir menyerahkan pesanan ke pelanggan yang menunggu di toko.
  for (const p of s.pesanan) {
    if (p.status !== 'siap') continue;
    if (p.diantar ? s.stafAntar > 0 : (s.stafKasir ?? 0) > 0) bayarAntar(s, p);
  }

  const aktif = s.pesanan.filter((p) => ['tawaran', 'antrian', 'proses', 'siap'].includes(p.status)).length;
  const peluang = peluangPelanggan(s);
  if (aktif < 6 && acak(s) < peluang) {
    const p = buatPesanan(s);
    s.pesanan.push(p);
    catat(s, `${p.nama} menawarkan ${p.kain} ${p.kg} kg, noda ${p.noda}, Rp ${p.harga.toLocaleString('id-ID')}.`);
  }
  if (terimaOtomatis(s) > 0) isiOtomatis(s);

  s.pesanan = s.pesanan.filter((p) => p.status !== 'selesai').slice(-40);
  if (s.menit > 0 && s.menit % 1440 === MENIT_BUKA) tutupHari(s);
  return s;
}

function gagal(masuk: SimulasiState, pesan: string): HasilAksi {
  return { state: masuk, pesan };
}

function mesinCocok(q: Pesanan, m: Mesin): boolean {
  return m.jenis === TAHAP[q.fase] && !m.rusak && m.pesananId === null && m.kapasitas >= q.kg;
}

export function perkiraanDurasi(s: SimulasiState, q: Pesanan, mm: Mesin): number {
  const pakaiDeterjen = mm.jenis === 'cuci' && q.noda > 0 && s.deterjen > 0;
  const dasar = q.kg * MENIT_PER_KG[mm.jenis] / mm.level;
  const tambah = mm.jenis === 'cuci' ? q.noda * (pakaiDeterjen ? MENIT_NODA_DETERJEN : MENIT_NODA) : 0;
  return Math.max(5, Math.ceil(dasar + tambah));
}

function mulaiInternal(s: SimulasiState, q: Pesanan, mm: Mesin): number {
  const pakaiDeterjen = mm.jenis === 'cuci' && q.noda > 0 && s.deterjen > 0;
  const durasi = perkiraanDurasi(s, q, mm);
  if (pakaiDeterjen) {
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
  if ((s.stafKasir ?? 0) <= 0) return 0;
  let jumlah = 0;
  for (const q of s.pesanan) {
    if (q.status !== 'tawaran') continue;
    if (!s.mesin.some((m) => m.jenis === 'cuci' && m.kapasitas >= q.kg)) continue;
    q.status = 'antrian';
    jumlah += 1;
    catat(s, `Kasir menerima pesanan ${q.nama}${q.diantar ? ', nanti diantar ke rumah' : ', pelanggan menunggu'}.`);
  }
  return jumlah;
}

function isiOtomatis(s: SimulasiState): number {
  if (s.stafLaundry <= 0) return 0;
  let jumlah = 0;
  const menunggu = s.pesanan
    .filter((q) => q.status === 'antrian')
    .sort((a, b) => a.tenggat - b.tenggat);
  for (const q of menunggu) {
    const m = s.mesin.find((x) => mesinCocok(q, x));
    if (!m) continue;
    const durasi = mulaiInternal(s, q, m);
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
  s.reputasi = jepit(s.reputasi - 1, 0, 100);
  catat(s, `Tawaran ${q.nama} ditolak.`);
  return { state: s, pesan: 'Tawaran ditolak. Reputasi turun 1.' };
}

export function mesinMuat(s: SimulasiState, q: Pesanan): SimulasiState['mesin'] {
  return s.mesin.filter((m) => m.jenis === TAHAP[q.fase] && m.kapasitas >= q.kg);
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
  if (p.status !== 'antrian') return gagal(masuk, 'Pesanan belum siap diproses.');
  if (m.rusak) return gagal(masuk, 'Mesin rusak, perbaiki dulu.');
  if (m.pesananId !== null) return gagal(masuk, 'Mesin sedang dipakai.');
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
  catatKeluar(s, biaya);
  catat(s, `${NAMA_MESIN[mm.jenis]} nomor ${mm.id} diperbaiki seharga Rp ${biaya.toLocaleString('id-ID')}.`);
  return { state: s, pesan: 'Mesin bisa dipakai lagi.' };
}

export function aksiBeliMesin(masuk: SimulasiState, jenis: JenisMesin): HasilAksi {
  const biaya = HARGA_MESIN[jenis];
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

export function aksiBeliDeterjen(masuk: SimulasiState): HasilAksi {
  if (masuk.uang < HARGA_DETERJEN) return gagal(masuk, 'Uang tidak cukup.');
  const s = structuredClone(masuk);
  s.uang -= HARGA_DETERJEN;
  catatKeluar(s, HARGA_DETERJEN);
  s.biayaDibayar += HARGA_DETERJEN;
  s.biayaDeterjen += HARGA_DETERJEN;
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

export function aksiPinjam(masuk: SimulasiState, jumlah: number): HasilAksi {
  if (!PAKET_PINJAMAN.includes(jumlah)) return gagal(masuk, 'Paket pinjaman tidak tersedia.');
  if (masuk.pinjaman + jumlah > MAKS_PINJAMAN) return gagal(masuk, 'Pinjaman maksimal Rp 20 juta.');
  const s = structuredClone(masuk);
  s.pinjaman += jumlah;
  s.uang += jumlah;
  catat(s, `Pinjam bank Rp ${jumlah.toLocaleString('id-ID')}. Total pinjaman Rp ${s.pinjaman.toLocaleString('id-ID')}.`);
  return { state: s, pesan: `Pinjaman ${singkatPinjaman(jumlah)} cair. Bunga 0,3 persen per hari.` };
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

export function aksiUbahProfil(masuk: SimulasiState, nama: string, laundry: string): HasilAksi {
  const s = structuredClone(masuk);
  s.profil.nama = nama.trim().slice(0, 24) || 'Pemilik';
  s.profil.laundry = laundry.trim().slice(0, 30) || 'Laundry Bersih';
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
  if ((masuk[kunci] ?? 0) > 0) return gagal(masuk, 'Staf itu sudah direkrut.');
  if (masuk.uang < HARGA_REKRUT) return gagal(masuk, 'Uang tidak cukup.');
  const s = structuredClone(masuk);
  s.uang -= HARGA_REKRUT;
  catatKeluar(s, HARGA_REKRUT);
  s[kunci] = 1;
  if (jenis === 'kasir') terimaOtomatis(s);
  isiOtomatis(s);
  const nama = jenis === 'laundry' ? 'Staf laundry' : jenis === 'antar' ? 'Staf antar' : 'Staf kasir';
  const tugas = jenis === 'laundry'
    ? 'cuci, kering, sampai setrika otomatis'
    : jenis === 'antar'
      ? 'mengantar pesanan antar-rumah otomatis'
      : 'menerima tawaran dan menyerahkan pesanan di loket otomatis';
  catat(s, `${nama} direkrut. Gaji Rp ${GAJI_HARIAN.toLocaleString('id-ID')} per hari, ${tugas}.`);
  return { state: s, pesan: `${nama} direkrut. Gaji ${rupiahKecil(GAJI_HARIAN)} per hari, ${tugas}.` };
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
