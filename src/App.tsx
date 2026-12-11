import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { TAHAP } from './mesin/tipe';
import { Panggung } from './panggung';
import { PetaKota } from './peta';
import { suara, type EfekAksi } from './suara';
import type { JenisMesin, PeranStaf, Pesanan, SimulasiState } from './mesin/tipe';
import {
  BIAYA_NAIK_LEVEL,
  BIAYA_PERBAIKAN,
  HARGA_DETERJEN,
  HARGA_MESIN,
  HARGA_PARFUM,
  HARGA_REKRUT,
  IKON_MESIN,
  NAMA_MESIN,
  aksiAntar,
  aksiBatal,
  aksiRekrut,
  MENIT_BUKA,
  aksiTerimaInvestor,
  aksiTolakInvestor,
  aksiAturStokKasir,
  persenInvestor,
  MAKS_INVESTOR,
  MAKS_PERSEN_INVESTOR,
  LEVEL_INVESTOR,
  BATAS_STOK_DETERJEN,
  aksiBeliCabang,
  aksiPindahCabang,
  daftarCabang,
  cabangDi,
  infoLokasi,
  LOKASI,
  maksStaf,
  butuhStaf,
  jumlahStaf,
  totalStafSemua,
  MESIN_PER_STAF,
  WAKTU_ANTAR,
  normalisasi,
  aksiServis,
  aksiKopi,
  aksiBeliDekorasi,
  aksiTawarMember,
  aksiAturKasir,
  kondisiMesin,
  biayaServis,
  HARGA_KOPI,
  DEKORASI,
  kenyamanan,
  tambahanSabar,
  NAMA_CUACA,
  NAMA_ACARA,
  NAMA_PERAN,
  BATAS_LELAH,
  levelStaf,
  rataBintang,
  progresTarget,
  bisaMember,
  HARGA_MEMBER,
  KG_MEMBER,
  aksiPromosi,
  aksiTutupLaporan,
  aksiUpgradeRuangan,
  aksiBayarPinjaman,
  aksiPinjam,
  aksiUbahProfil,
  aksiBeliDeterjen,
  aksiBeliMesin,
  aksiBeliParfum,
  aksiMulai,
  aksiNaikLevel,
  aksiPerbaiki,
  aksiTerima,
  aksiTolak,
  buatAwal,
  hari,
  menitBerikut,
  mesinMuat,
  waktu,
  progresMesin,
  perkiraanDurasi,
  totalTagihan,
  biayaUpgradeRuangan,
  kapasitasJenis,
  kapasitasRuangan,
  jumlahJenis,
  durasiTeks,
  MAKS_RUANGAN,
  LENCANA,
  aksiKlaimLencana,
  bonusLevel,
  progresLevel,
  plafonBank,
  angsuranHarian,
  lencanaSiap,
  BUNGA_HARIAN,
  GAJI_HARIAN,
  JAM_BUKA,
  JAM_TUTUP,
  PAKET_PROMOSI,
  peluangPelanggan,
  PAKET_BAYAR,
  PAKET_PINJAMAN,
  level,
  xp,
} from './mesin/simulasi';

const KUNCI = 'laundry:simpan:v8';
const JEDA_DASAR = 1000;
const MAKS_KEJAR = 240;

function rupiah(n: number): string {
  return `Rp ${Math.round(n).toLocaleString('id-ID')}`;
}

function singkat(n: number): string {
  const a = Math.abs(n);
  const t = n < 0 ? '-' : '';
  if (a >= 1_000_000) return `${t}Rp ${(a / 1_000_000).toFixed(1).replace('.', ',')}\u00A0jt`;
  if (a >= 1_000) return `${t}Rp ${Math.round(a / 1_000)}\u00A0rb`;
  return `${t}Rp ${a}`;
}

/** Ikon i kecil: penjelasan panjang disembunyikan sampai diketuk. */
function Info({ children, label = 'Penjelasan' }: { children: ReactNode; label?: string }) {
  const [buka, setBuka] = useState(false);
  const ref = useRef<HTMLSpanElement | null>(null);
  useEffect(() => {
    if (!buka) return;
    const tutup = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setBuka(false);
    };
    window.addEventListener('pointerdown', tutup);
    return () => window.removeEventListener('pointerdown', tutup);
  }, [buka]);
  return (
    <span className="info" ref={ref}>
      <button type="button" className="tombol-info" aria-label={label} aria-expanded={buka} onClick={() => setBuka((x) => !x)}>i</button>
      {buka && <span className="popup-info" role="note">{children}</span>}
    </span>
  );
}

function Judul({ children, info }: { children: ReactNode; info: ReactNode }) {
  return (
    <h2 className="judul-info">
      {children}
      <Info label={`Penjelasan ${typeof children === 'string' ? children : ''}`}>{info}</Info>
    </h2>
  );
}

function bintangTeks(n: number): string {
  const b = Math.max(0, Math.min(5, Math.round(n)));
  return '★'.repeat(b) + '☆'.repeat(5 - b);
}

function TagPesanan({ p, menit }: { p: Pesanan; menit?: number }) {
  // Tenggat lewat jam tutup hari ini: pesanan diselesaikan besok pagi.
  const tutup = menit !== undefined ? Math.floor(menit / 1440) * 1440 + MENIT_BUKA : Infinity;
  const besok = p.status !== 'tawaran' && p.tenggat > tutup;
  return (
    <span className="deret-tag">
      {besok && <span className="tag-antar besok">Selesai besok</span>}
      <span className={`tag-antar${p.diantar ? ' diantar' : ''}`}>{p.diantar ? 'Diantar ke rumah' : 'Ambil sendiri'}</span>
      {p.kilat && <span className="tag-antar kilat">Kilat</span>}
      {p.khusus && <span className="tag-antar khusus">{p.khusus}{p.minLevel > 1 ? ` · mesin L${p.minLevel}+` : ''}{p.putaranCuci > 1 ? ` · cuci ${p.putaranCuci}x` : ''}</span>}
      {p.member ? <span className="tag-antar member">Member</span> : p.langganan && <span className="tag-antar member">Langganan</span>}
    </span>
  );
}

function Ikon({ nama, kelas = '' }: { nama: string; kelas?: string }) {
  return <img className={`ikon ${kelas}`} src={`${import.meta.env.BASE_URL}aset/${nama}.svg`} alt="" loading="lazy" />;
}

interface Simpan {
  sim: SimulasiState;
  waktuNyata: number;
}

function muat(): SimulasiState {
  const kosong = buatAwal(Date.now() >>> 0);
  try {
    const t = localStorage.getItem(KUNCI);
    if (!t) return kosong;
    const d = JSON.parse(t) as Simpan;
    if (!d.sim || d.sim.versi !== 7) return kosong;
    let s = d.sim;
    // Simpanan lama dilengkapi data fitur baru (antar, kasir, cuaca, ulasan, dan lainnya).
    if (typeof s.stafKasir !== 'number') s.stafKasir = 0;
    s = normalisasi(s);
    // Waktu nyata yang terlewat saat halaman tertutup dikejar, dibatasi 240 menit permainan.
    const lewat = Date.now() - (d.waktuNyata || Date.now());
    const langkah = Math.min(MAKS_KEJAR, Math.max(0, Math.floor(lewat / JEDA_DASAR)));
    for (let i = 0; i < langkah; i += 1) s = menitBerikut(s);
    return s;
  } catch {
    return kosong;
  }
}

type Tab = 'antrean' | 'mesin' | 'toko' | 'keuangan' | 'laporan';

const NAMA_MENU: Record<Tab, string> = { antrean: 'Antrean', mesin: 'Mesin', toko: 'Toko', keuangan: 'Keuangan', laporan: 'Laporan' };

/** Ikon garis sederhana untuk menu dan tombol di atas adegan 3D. */
function IkonUI({ nama }: { nama: Tab | 'gerigi' | 'kamera' | 'tutup' | 'peta' | 'masuk' | 'lonceng' }) {
  const isi: Record<string, ReactNode> = {
    antrean: (<><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4.5V3h6v1.5M8.5 10h7M8.5 13.5h7M8.5 17h4" /></>),
    mesin: (<><rect x="4" y="3" width="16" height="18" rx="2.5" /><circle cx="12" cy="13" r="4.5" /><path d="M7 6.5h3M15.5 6.5h1" /><path d="M9.5 14c1.2.9 3.8.9 5 0" /></>),
    toko: (<><path d="M4 9.5 5.5 4h13L20 9.5" /><path d="M4 9.5c0 1.4 1.2 2.5 2.7 2.5S9.3 10.9 9.3 9.5c0 1.4 1.2 2.5 2.7 2.5s2.7-1.1 2.7-2.5c0 1.4 1.2 2.5 2.6 2.5 1.5 0 2.7-1.1 2.7-2.5" /><path d="M5.5 12v8.5h13V12M10 20.5V15h4v5.5" /></>),
    keuangan: (<><rect x="3" y="6" width="18" height="14" rx="2.5" /><path d="M3 10h18M16.5 15h1.5" /><path d="M6 6l9-3 1.5 3" /></>),
    laporan: (<><path d="M4 20.5h16" /><rect x="5.5" y="12" width="3" height="6.5" rx="0.8" /><rect x="10.5" y="7.5" width="3" height="11" rx="0.8" /><rect x="15.5" y="4" width="3" height="14.5" rx="0.8" /></>),
    gerigi: (<><circle cx="12" cy="12" r="3.2" /><path d="M12 2.8v2.6M12 18.6v2.6M21.2 12h-2.6M5.4 12H2.8M18.5 5.5l-1.8 1.8M7.3 16.7l-1.8 1.8M18.5 18.5l-1.8-1.8M7.3 7.3 5.5 5.5" /><circle cx="12" cy="12" r="6.6" /></>),
    kamera: (<><circle cx="12" cy="12" r="7.5" /><circle cx="12" cy="12" r="2.2" /><path d="M12 2v3.5M12 18.5V22M2 12h3.5M18.5 12H22" /></>),
    tutup: (<path d="M6 6l12 12M18 6 6 18" />),
    peta: (<><path d="M3.5 6.5 9 4l6 2.5 5.5-2.5v13.5L15 20l-6-2.5-5.5 2.5z" /><path d="M9 4v13.5M15 6.5V20" /></>),
    masuk: (<><path d="M4 10.5 12 4l8 6.5" /><path d="M6 9v11h12V9" /><path d="M10 20v-5.5h4V20" /></>),
    lonceng: (<><path d="M6 16.5h12l-1.4-2.2V10a4.6 4.6 0 0 0-9.2 0v4.3z" /><path d="M10 19a2 2 0 0 0 4 0" /><path d="M12 5.2V3.6" /></>),
  };
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {isi[nama]}
    </svg>
  );
}

export default function App() {
  const [sim, setSim] = useState<SimulasiState>(muat);
  const [tab, setTab] = useState<Tab | null>(null);
  const [pesan, setPesan] = useState<string | null>(null);
  const [konfirmasiReset, setKonfirmasiReset] = useState(false);
  const [namaProfil, setNamaProfil] = useState(sim.profil.nama);
  const [laundryProfil, setLaundryProfil] = useState(sim.profil.laundry);
  const [pilihMesin, setPilihMesin] = useState<number | null>(null);
  const [pilihPesanan, setPilihPesanan] = useState<number | null>(null);
  const [efekNyala, setEfekNyala] = useState(suara.efek);
  const [musikNyala, setMusikNyala] = useState(suara.musik);
  const [volume, setVolume] = useState(suara.volume);
  const simLama = useRef<SimulasiState | null>(null);
  const [jendela, setJendela] = useState<'profil' | 'pengaturan' | null>(null);
  const [notifTerbuka, setNotifTerbuka] = useState(false);
  const [ubahProfil, setUbahProfil] = useState(false);
  const [subTabMesin, setSubTabMesin] = useState<JenisMesin>('cuci');
  const wadah = useRef<HTMLDivElement | null>(null);
  const panggung = useRef<Panggung | null>(null);
  const peta = useRef<PetaKota | null>(null);
  const [modeKota, setModeKota] = useState(false);
  const [pilihLahan, setPilihLahan] = useState<string | null>(null);
  const simTerkini = useRef(sim);
  simTerkini.current = sim;

  useEffect(() => {
    localStorage.setItem(KUNCI, JSON.stringify({ sim, waktuNyata: Date.now() }));
  }, [sim]);

  useEffect(() => {
    if (!wadah.current) return;
    if (modeKota) {
      const k = new PetaKota(wadah.current, simTerkini.current, {
        onPilihLahan: (id) => { suara.aksi('klik'); setPilihLahan(id); },
      });
      peta.current = k;
      return () => {
        k.hancur();
        peta.current = null;
      };
    }
    const p = new Panggung(wadah.current, {
      onPilihMesin: (id) => { setPilihPesanan(null); setPilihMesin(id); },
      onPilihPesanan: (id) => { setPilihMesin(null); setPilihPesanan(id); },
    });
    panggung.current = p;
    // Peramban baru mengizinkan suara setelah ada sentuhan pertama di halaman.
    const nyalakan = () => suara.aktifkan();
    window.addEventListener('pointerdown', nyalakan);
    return () => {
      window.removeEventListener('pointerdown', nyalakan);
      p.hancur();
      panggung.current = null;
    };
    // Adegan dibangun ulang saat pindah cabang supaya tokoh dan mesin cabang lama tidak ikut terbawa.
  }, [sim.cabangAktif, modeKota]);

  useEffect(() => {
    panggung.current?.perbarui(sim);
    peta.current?.perbarui(sim);
  }, [sim, sim.cabangAktif, modeKota]);

  useEffect(() => {
    peta.current?.sorotLahan(pilihLahan);
  }, [pilihLahan, modeKota]);

  // Esc menutup kartu lahan di peta.
  useEffect(() => {
    if (!pilihLahan || tab !== null) return;
    const tutup = (e: KeyboardEvent) => { if (e.key === 'Escape') setPilihLahan(null); };
    window.addEventListener('keydown', tutup);
    return () => window.removeEventListener('keydown', tutup);
  }, [pilihLahan, tab]);

  const bukaKota = (buka: boolean, lahan: string | null = null) => {
    suara.aksi('tab');
    setPilihMesin(null);
    setPilihPesanan(null);
    setTab(null);
    setPilihLahan(buka ? lahan : null);
    setModeKota(buka);
  };

  // Suara dari perubahan keadaan: naik level, telat, ulasan, kejadian, dan tutup hari.
  useEffect(() => {
    const lama = simLama.current;
    simLama.current = sim;
    suara.aturSuasana({
      malam: sim.menit % 1440 >= 660,
      tutup: sim.laporanTerakhir !== null,
      padam: sim.acara?.id === 'padam',
    });
    if (!lama || sim.menit < lama.menit) return;
    if (level(sim) > level(lama)) {
      suara.naikLevel();
      setPesan(`Naik level ${level(sim)}. Bonus ${rupiah(bonusLevel(level(sim)))} masuk kas.`);
      window.setTimeout(() => setPesan(null), 6000);
    }
    if (sim.telat > lama.telat) suara.telat();
    if (sim.bintangJumlah > lama.bintangJumlah && sim.ulasan[0]) suara.ulasan(sim.ulasan[0].bintang);
    const padamLama = lama.acara?.id === 'padam';
    const padamKini = sim.acara?.id === 'padam';
    if (padamKini && !padamLama) suara.padam();
    if (padamLama && !padamKini) suara.nyala();
    const baru = sim.catatan.slice(0, Math.max(0, sim.catatan.indexOf(lama.catatan[0])));
    if (baru.some((c) => c.includes('Inspeksi'))) suara.ketuk();
    if (sim.laporanTerakhir && !lama.laporanTerakhir) {
      suara.tutupHari();
      if (sim.laporanTerakhir.target?.tercapai) window.setTimeout(() => suara.target(), 1800);
    }
  }, [sim]);

  // Esc menutup menu yang terbuka.
  useEffect(() => {
    if (tab === null) return;
    const tutup = (e: KeyboardEvent) => { if (e.key === 'Escape') setTab(null); };
    window.addEventListener('keydown', tutup);
    return () => window.removeEventListener('keydown', tutup);
  }, [tab]);

  const bukaMenu = (id: Tab) => {
    suara.aksi('tab');
    setTab((lama) => (lama === id ? null : id));
  };

  const layarPenuhBrowser = () => {
    const el = document.documentElement;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.().catch(() => undefined);
  };

  const laporanTerbuka = sim.laporanTerakhir !== null;
  const jeda = laporanTerbuka || jendela !== null || notifTerbuka;

  useEffect(() => {
    if (jeda) return;
    let terakhir = Date.now();
    const id = window.setInterval(() => {
      const sekarang = Date.now();
      const langkah = Math.min(20, Math.floor((sekarang - terakhir) / JEDA_DASAR));
      if (langkah <= 0) return;
      terakhir += langkah * JEDA_DASAR;
      setSim((lama) => {
        let s = lama;
        for (let i = 0; i < langkah; i += 1) s = menitBerikut(s);
        return s;
      });
    }, 200);
    return () => window.clearInterval(id);
  }, [jeda]);

  const bukaJendela = (j: 'profil' | 'pengaturan' | null) => {
    suara.aksi('tab');
    setUbahProfil(false);
    setNamaProfil(sim.profil.nama);
    setLaundryProfil(sim.profil.laundry);
    setJendela(j);
  };

  const beri = (efek: EfekAksi, hasil: { state: SimulasiState; pesan: string }) => {
    suara.aksi(hasil.state === sim ? 'gagal' : efek);
    setSim(hasil.state);
    setPesan(hasil.pesan);
    window.setTimeout(() => setPesan(null), 6000);
  };

  const tawaran = useMemo(() => sim.pesanan.filter((p) => p.status === 'tawaran'), [sim]);
  const antrian = useMemo(() => sim.pesanan.filter((p) => p.status === 'antrian'), [sim]);
  const proses = useMemo(() => sim.pesanan.filter((p) => p.status === 'proses'), [sim]);
  const siap = useMemo(() => sim.pesanan.filter((p) => p.status === 'siap'), [sim]);

  type Notifikasi = { id: string; judul: string; ket: string; penting: boolean; label?: string; aksi?: () => void };
  const notifikasi: Notifikasi[] = [];
  const keMenu = (id: Tab) => () => { setTab(id); suara.aksi('tab'); };

  for (const m of sim.mesin.filter((x) => x.rusak)) {
    notifikasi.push({
      id: `rusak-${m.id}`, penting: true,
      judul: `${NAMA_MESIN[m.jenis]} #${m.id} rusak`,
      ket: `Perbaiki ${rupiah(BIAYA_PERBAIKAN * m.level)} lewat menu Mesin.`,
      label: 'Lihat mesin', aksi: keMenu('mesin'),
    });
  }
  for (const m of sim.mesin.filter((x) => !x.rusak && kondisiMesin(x) < 35)) {
    notifikasi.push({
      id: `servis-${m.id}`, penting: false,
      judul: `${NAMA_MESIN[m.jenis]} #${m.id} perlu servis`,
      ket: `Kondisi ${kondisiMesin(m)} persen. Servis ${rupiah(biayaServis(m))}.`,
      label: 'Lihat mesin', aksi: keMenu('mesin'),
    });
  }
  const hampirTelat = sim.pesanan.filter((q) => (q.status === 'proses' || q.status === 'antrian') && q.tenggat - sim.menit <= 15 && q.tenggat >= sim.menit);
  if (hampirTelat.length > 0) {
    notifikasi.push({
      id: 'hampir-telat', penting: true,
      judul: `${hampirTelat.length} pesanan hampir telat`,
      ket: 'Tenggat kurang dari 15 menit lagi.',
      label: 'Lihat antrean', aksi: keMenu('antrean'),
    });
  }
  if (sim.acara && (sim.acara.id === 'padam' || sim.acara.id === 'inspeksi')) {
    notifikasi.push({
      id: `acara-${sim.acara.id}`, penting: true,
      judul: NAMA_ACARA[sim.acara.id],
      ket: `Berlangsung ${sim.acara.sisa} menit lagi.`,
      label: 'Lihat keuangan', aksi: keMenu('keuangan'),
    });
  }
  if (sim.deterjen <= BATAS_STOK_DETERJEN && (!sim.kasirStok || !daftarCabang(sim).some((c) => (c.stafKasir ?? 0) > 0))) {
    notifikasi.push({
      id: 'deterjen', penting: false,
      judul: 'Deterjen hampir habis',
      ket: `Sisa ${sim.deterjen} takaran. Beli 5 takaran ${rupiah(HARGA_DETERJEN)}.`,
      label: 'Buka toko', aksi: keMenu('toko'),
    });
  }
  if (siap.length > 0) {
    notifikasi.push({
      id: 'siap-antar', penting: false,
      judul: `${siap.length} pesanan siap diantar`,
      ket: 'Uang masuk saat pesanan diantar.',
      label: 'Lihat antrean', aksi: keMenu('antrean'),
    });
  }
  if (tawaran.length > 0) {
    notifikasi.push({
      id: 'tawaran', penting: false,
      judul: `${tawaran.length} pelanggan menunggu`,
      ket: 'Terima sebelum mereka pergi.',
      label: 'Lihat antrean', aksi: keMenu('antrean'),
    });
  }
  if (sim.utang > 0) {
    notifikasi.push({
      id: 'utang', penting: false,
      judul: `Utang tagihan ${rupiah(sim.utang)}`,
      ket: 'Dicicil otomatis dari kas.',
      label: 'Lihat keuangan', aksi: keMenu('keuangan'),
    });
  }
  if (sim.tawaranInvestor.length > 0) {
    notifikasi.push({
      id: 'investor', penting: false,
      judul: `${sim.tawaranInvestor.length} tawaran investor menunggu`,
      ket: 'Jawab sebelum masa berlakunya habis.',
      label: 'Lihat keuangan', aksi: keMenu('keuangan'),
    });
  }
  if (lencanaSiap(sim) > 0) {
    notifikasi.push({
      id: 'pencapaian', penting: false,
      judul: `${lencanaSiap(sim)} pencapaian siap diklaim`,
      ket: 'Klik pencapaian di menu Profil untuk mengambil bonus uang.',
      label: 'Buka profil', aksi: () => bukaJendela('profil'),
    });
  }
  const jumlahNotif = notifikasi.length;
  const jumlahPenting = notifikasi.filter((n) => n.penting).length;
  const pentingLama = useRef(jumlahPenting);
  useEffect(() => {
    if (jumlahPenting > pentingLama.current) suara.ting();
    pentingLama.current = jumlahPenting;
  }, [jumlahPenting]);

  const mesinUntuk = (fase: number, kg: number) =>
    sim.mesin.filter(
      (m) => m.jenis === TAHAP[fase] && !m.rusak && m.pesananId === null && m.kapasitas >= kg,
    );

  return (
    <div className="layar-game">
      <div className="panggung3d" ref={wadah} aria-label={modeKota ? 'Peta kota tiga dimensi' : 'Adegan laundry tiga dimensi'} />

      <header className="hud-game">
        <div className="hud-baris">
          <button className="tombol-avatar" onClick={() => bukaJendela('profil')} aria-label="Profil pemain">
            <span className="avatar">{(sim.profil.nama.trim()[0] ?? 'P').toUpperCase()}</span>
            <span className="avatar-level">{level(sim)}</span>
          </button>
          <div className="hud-nama">
            <strong>{sim.profil.laundry}</strong>
            <span>{infoLokasi(sim.lokasi).nama} · Hari {hari(sim.menit)} · {waktu(sim.menit)}</span>
            <div className="bar xp"><span style={{ width: `${xp(sim) * 100}%` }} /></div>
          </div>
          <div className="hud-angka">
            <span className="chip" title="Uang"><Ikon nama="koin" kelas="ikon-chip" />{singkat(sim.uang)}</span>
            <span className="chip" title="Reputasi"><Ikon nama="pelanggan" kelas="ikon-chip" />{Math.round(sim.reputasi)}</span>
          </div>
          <button
            className={`tombol-bulat tombol-notif${jumlahNotif > 0 ? ' ada' : ''}`}
            onClick={() => { suara.aksi('tab'); setNotifTerbuka((v) => !v); }}
            aria-label={jumlahNotif > 0 ? `Notifikasi, ${jumlahNotif} perlu diperhatikan` : 'Notifikasi'}
            aria-pressed={notifTerbuka} title="Notifikasi"
          >
            <IkonUI nama="lonceng" />
            {jumlahNotif > 0 && <span className="lencana-notif">{jumlahNotif > 9 ? '9+' : jumlahNotif}</span>}
          </button>
          <button className="tombol-bulat" onClick={() => bukaJendela('pengaturan')} aria-label="Pengaturan" title="Pengaturan">
            <IkonUI nama="gerigi" />
          </button>
        </div>
        <div className="hud-chip">
          <span className={`chip cuaca cuaca-${sim.cuaca}`}>{NAMA_CUACA[sim.cuaca]}</span>
          {sim.acara && <span className="chip acara">{NAMA_ACARA[sim.acara.id]} · {sim.acara.sisa} mnt</span>}
          {rataBintang(sim) !== null && <span className="chip bintang-hud">★ {rataBintang(sim)!.toFixed(1).replace('.', ',')}</span>}
          {(() => {
            const t = progresTarget(sim);
            if (!sim.target || !t) return null;
            const nilai = sim.target.jenis === 'pemasukan' ? singkat(t.nilai) : t.nilai;
            const tujuan = sim.target.jenis === 'pemasukan' ? singkat(t.target) : t.target;
            const gagal = sim.target.jenis === 'tanpa-telat' && sim.telatHari > 0;
            return (
              <span className={`chip target${t.selesai ? ' tercapai' : ''}${gagal ? ' gagal' : ''}`} title={sim.target.teks}>
                Target {gagal ? 'gagal' : `${nilai}/${tujuan}`}{t.selesai ? ' ✓' : ''}
              </span>
            );
          })()}
          {sim.cabang.length > 1 && sim.cabang.map((c, i) => {
            const lok = i === sim.cabangAktif ? sim.lokasi : c.lokasi;
            return (
              <button
                key={lok}
                className={`chip chip-cabang${i === sim.cabangAktif ? ' aktif' : ''}`}
                aria-pressed={i === sim.cabangAktif}
                onClick={() => { if (i !== sim.cabangAktif) beri('tab', aksiPindahCabang(sim, i)); }}
              >
                {infoLokasi(lok).nama}
              </button>
            );
          })}
        </div>
      </header>

      <div className="tombol-samping">
        <button className="tombol-bulat" onClick={() => (modeKota ? peta.current?.resetKamera() : panggung.current?.resetKamera())} aria-label="Kembalikan kamera" title="Kembalikan kamera">
          <IkonUI nama="kamera" />
        </button>
        {modeKota ? (
          <Info label="Cara memakai peta">
            Seret untuk menggeser kota, klik kanan atau dua jari untuk memutar, gulir atau cubit untuk zoom. Ketuk lahan berpapan DIJUAL untuk membeli dan membuka cabang, atau ketuk gedung laundry milikmu untuk masuk. Permainan tetap berjalan selama peta dibuka.
          </Info>
        ) : (
          <Info label="Cara bermain">
            Seret untuk memutar, cubit atau gulir untuk memperbesar, dua jari untuk menggeser. Klik mesin, pelanggan, atau keranjang untuk aksinya. Buka {JAM_BUKA} sampai {JAM_TUTUP}, 1 detik = 1 menit.
          </Info>
        )}
      </div>

      {notifTerbuka && (
        <section className="panel-mesin panel-notif" aria-label="Notifikasi">
          <div className="panel-kepala">
            <h2>Notifikasi {jumlahNotif > 0 && <span className="jumlah-notif">{jumlahNotif}</span>}</h2>
            <button className="tombol kecil" onClick={() => setNotifTerbuka(false)}>Tutup</button>
          </div>
          <p className="ket">Permainan dijeda selama panel ini terbuka.</p>
          {jumlahNotif === 0 && <p className="ket">Belum ada yang perlu diperhatikan.</p>}
          {notifikasi.map((n) => (
            <div className={`baris-notif${n.penting ? ' penting' : ''}`} key={n.id}>
              <span className="titik-notif" aria-hidden="true" />
              <div className="baris-teks">
                <strong>{n.judul}</strong>
                <span className="kecil">{n.ket}</span>
              </div>
              {n.aksi && <button className="tombol kecil" onClick={() => { n.aksi!(); setNotifTerbuka(false); }}>{n.label}</button>}
            </div>
          ))}
        </section>
      )}

      {pesan && <div className="toast" role="status">{pesan}</div>}

      {tab !== null && (
      <main className="panel-menu" aria-label={`Menu ${NAMA_MENU[tab]}`}>
        <button className="tutup-menu" onClick={() => setTab(null)} aria-label="Tutup menu"><IkonUI nama="tutup" /></button>
        {tab === 'antrean' && (
          <>
            <div className="kepala-bagian">
              <h1>Antrean</h1>
              <span className="kecil">{tawaran.length + antrian.length + proses.length + siap.length} pesanan aktif</span>
            </div>

            {tawaran.length > 0 && (
              <section className="kartu">
                <h2>Tawaran baru</h2>
                {tawaran.map((p) => (
                  <div className="baris" key={p.id}>
                    <Ikon nama={p.ikon} />
                    <div className="baris-teks">
                      <strong>{p.nama} · {p.kain} {p.kg} kg</strong>
                      <span className="kecil">Noda {p.noda} · tenggat {waktu(p.tenggat)} · {rupiah(p.harga)}</span>
                      <TagPesanan p={p} menit={sim.menit} />
                    </div>
                    <div className="dua-tombol">
                      <button className="tombol-utama kecil" onClick={() => beri('terima', aksiTerima(sim, p.id))}>Terima</button>
                      <button className="tombol kecil" onClick={() => beri('tolak', aksiTolak(sim, p.id))}>Tolak</button>
                    </div>
                  </div>
                ))}
              </section>
            )}

            <section className="kartu">
              <h2>Siap diproses</h2>
              <p className="ket kecil">Tanpa staf, masukkan pesanan ke mesin secara manual. Dengan staf, cuci sampai setrika jalan otomatis.</p>
              {antrian.length === 0 && <p className="ket">Tidak ada pesanan di antrean.</p>}
              {antrian.map((p) => {
                const cocok = mesinUntuk(p.fase, p.kg);
                const muat = mesinMuat(sim, p);
                return (
                  <div className="kartu-kecil" key={p.id}>
                    <div className="baris">
                      <Ikon nama={p.ikon} />
                      <div className="baris-teks">
                        <strong>{p.nama} · {p.kain} {p.kg} kg</strong>
                        <span className="kecil">Tahap {NAMA_MESIN[TAHAP[p.fase]]} · noda {p.noda} · tenggat {waktu(p.tenggat)}</span>
                        <TagPesanan p={p} menit={sim.menit} />
                      </div>
                    </div>
                    {cocok.length === 0 ? (
                      <p className="kecil">
                        {muat.length === 0
                          ? `Tidak ada ${NAMA_MESIN[TAHAP[p.fase]].toLowerCase()} yang muat ${p.kg} kg${p.minLevel > 1 ? ` dengan level ${p.minLevel} ke atas` : ''}. Naikkan level atau batalkan.`
                          : `Semua ${NAMA_MESIN[TAHAP[p.fase]].toLowerCase()} yang muat sedang dipakai.`}
                      </p>
                    ) : (
                      <div className="pilih-mesin">
                        {cocok.slice(0, 1).map((m) => (
                          <button className="tombol kecil" key={m.id} onClick={() => beri('klik', aksiMulai(sim, p.id, m.id))}>
                            Mulai: {NAMA_MESIN[m.jenis]} #{m.id} · L{m.level} · {durasiTeks(perkiraanDurasi(sim, p, m))}
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="dua-tombol">
                      <button className="tombol kecil" onClick={() => beri('tolak', aksiBatal(sim, p.id))}>
                        Batalkan pesanan
                      </button>
                    </div>
                  </div>
                );
              })}
            </section>

            <section className="kartu">
              <h2>Sedang dikerjakan</h2>
              {proses.length === 0 && <p className="ket">Belum ada mesin berjalan.</p>}
              {proses.map((p) => {
                const m = sim.mesin.find((x) => x.id === p.mesinId);
                const sisa = m?.selesaiMenit ? Math.max(0, m.selesaiMenit - sim.menit) : 0;
                return (
                  <div className="kartu-kecil" key={p.id}>
                    <div className="baris">
                      <Ikon nama={p.ikon} />
                      <div className="baris-teks">
                        <strong>{p.nama} · {p.kain} {p.kg} kg</strong>
                        <span className="kecil">{m ? NAMA_MESIN[m.jenis] : 'Mesin'} · sisa {durasiTeks(sisa)} · tenggat {waktu(p.tenggat)}</span>
                      </div>
                    </div>
                    <div className="bar"><span style={{ width: `${(m ? progresMesin(sim, m.id) : 0) * 100}%` }} /></div>
                  </div>
                );
              })}
            </section>

            <section className="kartu">
              <h2>Siap diantar atau diambil</h2>
              <p className="ket kecil">
                Pesanan antar-rumah diantar staf antar otomatis{sim.stafAntar > 0 ? '' : ' (belum ada, antar manual)'}. Pelanggan yang menunggu mengambil di loket, diserahkan staf kasir otomatis{sim.stafKasir > 0 ? '' : ' (belum ada, serahkan manual)'}.
              </p>
              {siap.length === 0 && <p className="ket">Belum ada pesanan selesai.</p>}
              {siap.map((p) => (
                <div className="baris" key={p.id}>
                  <Ikon nama={p.ikon} />
                  <div className="baris-teks">
                    <strong>{p.nama} · {p.kain} {p.kg} kg</strong>
                    <span className="kecil">{rupiah(p.harga)} · tenggat {waktu(p.tenggat)} · {p.diantar ? 'diantar ke rumah' : 'menunggu di loket'}</span>
                  </div>
                  <button className="tombol-utama kecil" onClick={() => beri('klik', aksiAntar(sim, p.id))}>{p.diantar ? 'Antar' : 'Serahkan'}</button>
                </div>
              ))}
            </section>
          </>
        )}

        {tab === 'mesin' && (
          <>
            <div className="kepala-bagian">
              <h1>Mesin</h1>
              <span className="kecil">{sim.mesin.length} dari {kapasitasRuangan(sim)} unit</span>
            </div>
            <div className="sub-tab">
              {TAHAP.map((jenis) => (
                <button
                  key={jenis}
                  className={subTabMesin === jenis ? 'aktif' : ''}
                  onClick={() => setSubTabMesin(jenis)}
                  aria-pressed={subTabMesin === jenis}
                >
                  {NAMA_MESIN[jenis]} · {jumlahJenis(sim, jenis)}/{kapasitasJenis(sim)}
                </button>
              ))}
            </div>
            <div className="grid-kartu">
              {sim.mesin.filter((m) => m.jenis === subTabMesin).map((m) => {
                const p = sim.pesanan.find((x) => x.id === m.pesananId);
                const sisa = m.selesaiMenit ? Math.max(0, m.selesaiMenit - sim.menit) : 0;
                return (
                  <article className="kartu mesin" key={m.id}>
                    <div className="baris">
                      <Ikon nama={IKON_MESIN[m.jenis]} />
                      <div className="baris-teks">
                        <strong>{NAMA_MESIN[m.jenis]} #{m.id}</strong>
                        <span className="kecil">Level {m.level} · muat {m.kapasitas} kg</span>
                      </div>
                    </div>
                    <p className={`status-mesin ${m.rusak ? 'rusak' : p ? 'sibuk' : 'bebas'}`}>
                      {m.rusak ? 'Rusak' : p ? `Mengerjakan ${p.kain} ${p.nama}, sisa ${durasiTeks(sisa)}` : 'Siap dipakai'}
                    </p>
                    {p && <div className="bar"><span style={{ width: `${progresMesin(sim, m.id) * 100}%` }} /></div>}
                    <p className={`kecil kondisi${kondisiMesin(m) < 40 ? ' buruk' : ''}`}>
                      Kondisi {kondisiMesin(m)}%{kondisiMesin(m) < 40 ? ' · perlu servis, mudah rusak' : ''}
                    </p>
                    <div className="dua-tombol">
                      {!m.rusak && kondisiMesin(m) < 100 && (
                        <button className="tombol kecil" onClick={() => beri('perbaiki', aksiServis(sim, m.id))} disabled={m.pesananId !== null}>
                          Servis {singkat(biayaServis(m))}
                        </button>
                      )}
                      {m.rusak && (
                        <button className="tombol-utama kecil" onClick={() => beri('perbaiki', aksiPerbaiki(sim, m.id))}>
                          Perbaiki {singkat(BIAYA_PERBAIKAN * m.level)}
                        </button>
                      )}
                      {!m.rusak && m.level < 3 && (
                        <button className="tombol kecil" onClick={() => beri('beli', aksiNaikLevel(sim, m.id))} disabled={m.pesananId !== null}>
                          Naik level {singkat(BIAYA_NAIK_LEVEL * m.level)}
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}

        {tab === 'toko' && (
          <>
            <div className="kepala-bagian">
              <h1>Toko</h1>
              <span className="kecil">Uang {rupiah(sim.uang)}</span>
            </div>
            <section className="kartu">
              <Judul info={`Tiap jenis maksimal ${kapasitasJenis(sim)} mesin, sama dengan level ruangan. Mesin baru level 1, muat 6 kg.`}>Mesin baru</Judul>
              <p className="kecil">
                Cuci {jumlahJenis(sim, 'cuci')}/{kapasitasJenis(sim)} · kering {jumlahJenis(sim, 'kering')}/{kapasitasJenis(sim)} · setrika {jumlahJenis(sim, 'setrika')}/{kapasitasJenis(sim)}
                {sim.mesin.length >= kapasitasRuangan(sim) ? ' · ruangan penuh' : ''}
              </p>
              {(Object.keys(HARGA_MESIN) as JenisMesin[]).map((jenis) => (
                <div className="baris" key={jenis}>
                  <Ikon nama={IKON_MESIN[jenis]} />
                  <div className="baris-teks">
                    <strong>{NAMA_MESIN[jenis]}</strong>
                    <span className="kecil">{rupiah(HARGA_MESIN[jenis])}</span>
                  </div>
                  <button
                    className="tombol-utama kecil"
                    onClick={() => beri('beli', aksiBeliMesin(sim, jenis))}
                    disabled={jumlahJenis(sim, jenis) >= kapasitasJenis(sim) || sim.mesin.length >= kapasitasRuangan(sim) || sim.uang < HARGA_MESIN[jenis]}
                  >
                    Beli
                  </button>
                </div>
              ))}
            </section>
            <section className="kartu">
              <Judul info="Promosi menambah peluang pelanggan datang selama durasinya. Reputasi tinggi juga mendatangkan banyak pelanggan; reputasi naik dari ulasan 4–5 bintang.">Promosi</Judul>
              <p className="kecil">
                {sim.promosiSisa > 0
                  ? `Aktif ${sim.promosiSisa} menit lagi · +${(sim.promosiTingkat * 100).toFixed(1).replace('.', ',')}%`
                  : `Peluang pelanggan ${(peluangPelanggan(sim) * 100).toFixed(1).replace('.', ',')}% per menit`}
              </p>
              <div className="pilih-mesin">
                {PAKET_PROMOSI.map((paket) => (
                  <button className="tombol kecil" key={paket.id} onClick={() => beri('beli', aksiPromosi(sim, paket.id))} disabled={sim.uang < paket.biaya}>
                    {paket.nama} · {singkat(paket.biaya)} · {paket.durasi} menit
                  </button>
                ))}
              </div>
            </section>
            <section className="kartu">
              <Judul info={`Ruangan level N muat N mesin per jenis (maksimal level ${MAKS_RUANGAN}). Upgrade berikutnya butuh level pemain minimal sama dengan level ruangan.`}>Ruangan</Judul>
              <p className="kecil">
                Level {sim.ruangan}/{MAKS_RUANGAN} · {sim.mesin.length}/{kapasitasRuangan(sim)} mesin
              </p>
              <p className="ket">
                {sim.ruangan >= MAKS_RUANGAN
                  ? 'Ruangan sudah maksimal.'
                  : level(sim) < sim.ruangan
                    ? `Butuh level ${sim.ruangan}. Selesaikan ${sim.ruangan * 5 - sim.selesai} pesanan lagi untuk upgrade.`
                    : sim.uang < biayaUpgradeRuangan(sim)
                      ? `Uang kurang ${rupiah(biayaUpgradeRuangan(sim) - sim.uang)} untuk upgrade.`
                      : 'Upgrade ruangan bisa dilakukan sekarang.'}
              </p>
              <button
                className="tombol-utama"
                onClick={() => beri('beli', aksiUpgradeRuangan(sim))}
                disabled={sim.ruangan >= MAKS_RUANGAN || level(sim) < sim.ruangan || sim.uang < biayaUpgradeRuangan(sim)}
              >
                Upgrade ruangan · {rupiah(biayaUpgradeRuangan(sim))}
              </button>
            </section>
            <section className="kartu">
              <Judul info="Deterjen mempercepat cuci noda dan menambah bintang. Parfum menaikkan pendapatan 8% per level dan menambah bintang.">Perlengkapan</Judul>
              <div className="baris">
                <Ikon nama="deterjen" />
                <div className="baris-teks"><strong>Deterjen 5 takaran</strong><span className={`kecil${sim.deterjen <= BATAS_STOK_DETERJEN ? ' kurang' : ''}`}>Stok {sim.deterjen} · {rupiah(HARGA_DETERJEN)}{sim.stafKasir > 0 && sim.kasirStok ? ' · kasir pesan otomatis' : ''}</span></div>
                <button className="tombol-utama kecil" onClick={() => beri('beli', aksiBeliDeterjen(sim))}>Beli</button>
              </div>
              <div className="baris">
                <Ikon nama="koin" />
                <div className="baris-teks"><strong>Parfum level {sim.parfum}</strong><span className="kecil">+8% per level · {rupiah(HARGA_PARFUM)}</span></div>
                <button className="tombol-utama kecil" onClick={() => beri('beli', aksiBeliParfum(sim))}>Beli</button>
              </div>

            </section>
            {(sim.stafLaundry > 0 || sim.stafAntar > 0 || sim.stafKasir > 0) && (
              <section className="kartu">
                <Judul info={`Energi turun saat bekerja dan penuh lagi tiap pagi. Di bawah ${BATAS_LELAH}, staf istirahat dan staf laundry lebih lambat. Kopi menambah energi. Skill naik dari pengalaman dan mempercepat kerja.`}>Tim</Judul>
                {(['laundry', 'antar', 'kasir'] as PeranStaf[])
                  .filter((r) => (r === 'laundry' ? sim.stafLaundry : r === 'antar' ? sim.stafAntar : sim.stafKasir) > 0)
                  .map((r) => {
                    const info = sim.stafInfo[r];
                    return (
                      <div className="baris" key={r}>
                        <div className="baris-teks">
                          <strong>{NAMA_PERAN[r]} × {jumlahStaf(sim, r)} · skill {levelStaf(info.xp)}</strong>
                          <span className="kecil">Energi {Math.round(info.energi)}{info.energi < BATAS_LELAH ? ' · lelah' : ''}</span>
                          <div className={`bar energi${info.energi < BATAS_LELAH ? ' lelah' : ''}`}><span style={{ width: `${info.energi}%` }} /></div>
                        </div>
                      </div>
                    );
                  })}
                <div className="dua-tombol">
                  <button className="tombol-utama kecil" onClick={() => beri('kopi', aksiKopi(sim))}>
                    Kopi untuk tim {singkat(HARGA_KOPI * (sim.stafLaundry + sim.stafAntar + sim.stafKasir))}
                  </button>
                  {sim.stafKasir > 0 && (
                    <button className="tombol kecil" onClick={() => beri('klik', aksiAturKasir(sim, !sim.kasirTolakKilat))} aria-pressed={sim.kasirTolakKilat}>
                      Kasir {sim.kasirTolakKilat ? 'menolak' : 'menerima'} pesanan kilat
                    </button>
                  )}
                  {sim.stafKasir > 0 && (
                    <button className="tombol kecil" onClick={() => beri('klik', aksiAturStokKasir(sim, !sim.kasirStok))} aria-pressed={sim.kasirStok}>
                      Kasir {sim.kasirStok ? 'memesan' : 'tidak memesan'} deterjen
                    </button>
                  )}
                </div>
              </section>
            )}
            <section className="kartu">
              <Judul info="Kenyamanan membuat pelanggan yang menunggu lebih sabar dan memberi bintang lebih baik. AC menambah listrik 8 per menit.">Dekorasi ruang tunggu</Judul>
              <p className="kecil">Kenyamanan {kenyamanan(sim)} · sabar +{tambahanSabar(sim)} menit</p>
              {DEKORASI.map((d) => {
                const punya = sim.dekorasi.includes(d.id);
                return (
                  <div className="baris" key={d.id}>
                    <div className="baris-teks">
                      <strong>{d.nama}</strong>
                      <span className="kecil">+{d.nyaman} nyaman</span>
                    </div>
                    <button className="tombol-utama kecil" disabled={punya} onClick={() => beri('beli', aksiBeliDekorasi(sim, d.id))}>
                      {punya ? 'Terpasang' : `Beli ${singkat(d.harga)}`}
                    </button>
                  </div>
                );
              })}
            </section>
            <section className="kartu">
              <Judul info={`Rekrut ${rupiah(HARGA_REKRUT)} per orang, gaji ${rupiah(GAJI_HARIAN)} per hari dibayar saat tutup. Satu staf laundry mengurus ${MESIN_PER_STAF} mesin sekaligus. Batas staf naik seiring level ruangan. Bila staf cukup, pemilik bisa santai.`}>Rekrut staf</Judul>
              {([
                ['laundry', 'setrika', 'Staf laundry', 'Cuci, kering, setrika otomatis'],
                ['antar', 'pelanggan', 'Staf antar', `Antar pesanan, ${WAKTU_ANTAR} menit per perjalanan`],
                ['kasir', 'koin', 'Staf kasir', 'Terima dan serahkan pesanan'],
              ] as Array<[PeranStaf, string, string, string]>).map(([peran, ikon, nama, ket]) => {
                const ada = jumlahStaf(sim, peran);
                const maks = maksStaf(sim, peran);
                const butuh = butuhStaf(sim, peran);
                return (
                  <div className="baris" key={peran}>
                    <Ikon nama={ikon} />
                    <div className="baris-teks">
                      <strong>{nama} · {ada}/{maks}</strong>
                      <span className={`kecil${ada < butuh ? ' kurang' : ''}`}>{ada < butuh ? `Butuh ${butuh} · ` : ''}{ket}</span>
                    </div>
                    <button className="tombol-utama kecil" disabled={ada >= maks || sim.uang < HARGA_REKRUT} onClick={() => beri('beli', aksiRekrut(sim, peran))}>
                      {ada >= maks ? 'Penuh' : `Rekrut ${singkat(HARGA_REKRUT)}`}
                    </button>
                  </div>
                );
              })}
            </section>
            <section className="kartu">
              <Judul info="Beli bangunan baru untuk membuka cabang. Tiap cabang punya mesin, ruangan, staf, dan dekorasi sendiri, sedangkan uang, reputasi, dan level dipakai bersama. Cabang yang tidak sedang dibuka tetap berjalan bila stafnya cukup.">Cabang</Judul>
              <button className="tombol lebar" onClick={() => bukaKota(true)}><IkonUI nama="peta" /> Lihat peta kota</button>
              {LOKASI.map((l) => {
                const indeks = cabangDi(sim, l.id);
                const punya = indeks >= 0;
                const c = punya ? daftarCabang(sim)[indeks] : null;
                const aktif = indeks === sim.cabangAktif;
                const terkunci = level(sim) < l.minLevel;
                return (
                  <div className="baris" key={l.id}>
                    <div className="baris-teks">
                      <strong>{l.nama}{aktif ? ' · di sini' : ''}</strong>
                      <span className="kecil">
                        {c
                          ? `${c.mesin.length} mesin · ${c.stafLaundry + c.stafAntar + c.stafKasir} staf · ${c.pesanan.filter((p) => ['antrian', 'proses', 'siap'].includes(p.status)).length} pesanan`
                          : terkunci ? `Butuh level ${l.minLevel} · ${l.ket}` : l.ket}
                      </span>
                    </div>
                    {punya ? (
                      <button className="tombol kecil" disabled={aktif} onClick={() => beri('tab', aksiPindahCabang(sim, indeks))}>{aktif ? 'Aktif' : 'Kunjungi'}</button>
                    ) : (
                      <button className="tombol-utama kecil" disabled={terkunci || sim.uang < l.harga} onClick={() => beri('beli', aksiBeliCabang(sim, l.id))}>
                        Beli {singkat(l.harga)}
                      </button>
                    )}
                  </div>
                );
              })}
            </section>
          </>
        )}

        {tab === 'keuangan' && (() => {
          const labaHari = sim.masukHari - sim.keluarHari;
          const riwayat = [...sim.riwayatLaporan].reverse();
          const puncak = Math.max(1, ...riwayat.map((l) => Math.abs(l.laba)));
          return (
          <>
            <div className="kepala-bagian">
              <h1>Keuangan</h1>
              <span className="kecil">Hari {hari(sim.menit)} · {waktu(sim.menit)}</span>
            </div>
            <section className="kartu">
              <div className="saldo-besar">
                <span className="label">Kas</span>
                <strong>{rupiah(sim.uang)}</strong>
                <span className={`kecil ${labaHari >= 0 ? 'uang-masuk' : 'uang-keluar'}`}>
                  Hari ini {labaHari >= 0 ? '+' : '-'}{rupiah(Math.abs(labaHari))}
                </span>
              </div>
              <div className="ringkasan">
                <div><span className="label">Masuk hari ini</span><strong className="uang-masuk">{rupiah(sim.masukHari)}</strong></div>
                <div><span className="label">Keluar hari ini</span><strong className="uang-keluar">{rupiah(sim.keluarHari)}</strong></div>
                <div><span className="label">Tagihan berjalan</span><strong>{rupiah(totalTagihan(sim))}</strong></div>
                <div><span className="label">Pinjaman bank</span><strong>{rupiah(sim.pinjaman)}</strong></div>
                <div><span className="label">Utang tagihan</span><strong>{rupiah(sim.utang)}</strong></div>
                <div><span className="label">Bagi hasil investor</span><strong>{persenInvestor(sim)}% laba</strong></div>
              </div>
            </section>
            <section className="kartu">
              <Judul info="Laba bersih tiap hari setelah tagihan dan bagi hasil, sampai 7 hari terakhir.">Laba 7 hari</Judul>
              {riwayat.length === 0 ? (
                <p className="ket">Grafik muncul setelah toko tutup pertama kali.</p>
              ) : (
                <div className="grafik-laba" role="img" aria-label="Grafik laba harian">
                  {riwayat.map((l) => (
                    <div className="kolom-laba" key={l.hari} title={`Hari ${l.hari}: ${rupiah(l.laba)}`}>
                      <span className="nilai-laba">{singkat(l.laba).replace('Rp ', '').replace(' ', '')}</span>
                      <div className="wadah-batang">
                        <div className={`batang ${l.laba >= 0 ? 'naik' : 'turun'}`} style={{ height: `${Math.max(3, (Math.abs(l.laba) / puncak) * 100)}%` }} />
                      </div>
                      <span className="kecil">H{l.hari}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
            <section className="kartu">
              <Judul info={`Investor menyetor modal tanpa bunga, lalu mendapat bagian laba harian selama kontrak. Hari rugi mereka tidak dapat apa-apa, tiga hari rugi beruntun mereka menarik diri. Bagian dibatasi dua kali modal. Tawaran hanya datang mulai level ${LEVEL_INVESTOR}, reputasi 60, tanpa utang, dan pinjaman tidak lebih dari separuh plafon. Maksimal ${MAKS_INVESTOR} investor dan total ${MAKS_PERSEN_INVESTOR}% laba.`}>Investor</Judul>
              {sim.tawaranInvestor.length === 0 && sim.investor.length === 0 && (
                <p className="ket">{level(sim) < LEVEL_INVESTOR ? `Investor mulai tertarik di level ${LEVEL_INVESTOR}.` : 'Belum ada tawaran. Tawaran datang sesekali tiap pagi.'}</p>
              )}
              {sim.tawaranInvestor.map((t) => (
                <div className="baris tawaran-investor" key={t.id}>
                  <div className="baris-teks">
                    <strong>{t.nama} · modal {singkat(t.modal)}</strong>
                    <span className="kecil">Minta {t.persen}% laba selama {t.hari} hari · berlaku sampai hari {hari(t.berlaku)}</span>
                  </div>
                  <div className="dua-tombol">
                    <button className="tombol-utama kecil" onClick={() => beri('beli', aksiTerimaInvestor(sim, t.id))}>Terima</button>
                    <button className="tombol kecil" onClick={() => beri('tolak', aksiTolakInvestor(sim, t.id))}>Tolak</button>
                  </div>
                </div>
              ))}
              {sim.investor.map((i) => (
                <div className="baris" key={i.id}>
                  <div className="baris-teks">
                    <strong>{i.nama} · {i.persen}%</strong>
                    <span className="kecil">Modal {singkat(i.modal)} · sudah dibagi {singkat(i.dibayar)} · sisa {i.sisaHari} hari</span>
                    <div className="bar"><span style={{ width: `${((i.hari - i.sisaHari) / i.hari) * 100}%` }} /></div>
                  </div>
                </div>
              ))}
            </section>
            <section className="kartu">
              <Judul info={`Bunga ${(BUNGA_HARIAN * 100).toFixed(2).replace('.', ',')}% per hari dari sisa pokok, sekitar ${(BUNGA_HARIAN * 365 * 100).toFixed(1).replace('.', ',')}% per tahun. Cicilan pokok dan bunga ditagih saat tutup hari. Plafon naik mengikuti level, reputasi, dan jumlah cabang. Tidak bisa pinjam saat ada utang tagihan.`}>Bank</Judul>
              <p className="kecil">Pinjaman {rupiah(sim.pinjaman)} · plafon {rupiah(plafonBank(sim))} · angsuran {rupiah(angsuranHarian(sim))} per hari · bunga berjalan {rupiah(Math.round(sim.pinjaman * BUNGA_HARIAN))} per hari</p>
              <div className="pilih-mesin">
                {PAKET_PINJAMAN.map((n) => (
                  <button className="tombol kecil" key={`pinjam-${n}`} disabled={sim.pinjaman + n > plafonBank(sim) || sim.utang > 0 || sim.reputasi < 30} onClick={() => beri('beli', aksiPinjam(sim, n))}>Pinjam {singkat(n)}</button>
                ))}
                {PAKET_BAYAR.map((n) => (
                  <button className="tombol kecil" key={`bayar-${n}`} onClick={() => beri('klik', aksiBayarPinjaman(sim, n))}>Bayar {singkat(n)}</button>
                ))}
                <button className="tombol kecil" onClick={() => beri('klik', aksiBayarPinjaman(sim, 0))}>Lunasi semua</button>
              </div>
              {(sim.bungaDibayar > 0 || sim.utang > 0) && <p className="kecil">Bunga dibayar {rupiah(sim.bungaDibayar)} · utang {rupiah(sim.utang)}</p>}
              {sim.utang > 0 && <p className="kecil">Ada utang tagihan, pinjaman baru ditolak sampai lunas.</p>}
            </section>
            <section className="kartu">
              <Judul info="Listrik per menit: cuci 18, pengering 35, setrika 12, menganggur 2. Air 20 per menit saat mencuci. Sewa 185 dan gaji tetap berjalan. Semua dibayar tiap 1440 menit permainan.">Biaya operasional</Judul>
              <div className="ringkasan">
                <div><span className="label">Listrik berjalan</span><strong>{rupiah(sim.tagihanListrik)}</strong></div>
                <div><span className="label">Air berjalan</span><strong>{rupiah(sim.tagihanAir)}</strong></div>
                <div><span className="label">Sewa berjalan</span><strong>{rupiah(sim.tagihanSewa)}</strong></div>
                <div><span className="label">Gaji berjalan</span><strong>{rupiah(sim.tagihanGaji)}</strong></div>
                <div><span className="label">Deterjen dibeli</span><strong>{rupiah(sim.biayaDeterjen)}</strong></div>
                <div><span className="label">Total dibayar</span><strong>{rupiah(sim.biayaDibayar)}</strong></div>
              </div>
            </section>
            <section className="kartu">
              <Judul info={`Muncul otomatis saat toko tutup jam ${JAM_TUTUP}.`}>Laporan harian</Judul>
              {sim.riwayatLaporan.length === 0 && <p className="ket">Belum ada hari yang ditutup.</p>}
              {sim.riwayatLaporan.map((l) => (
                <details className="rekapan-hari" key={l.hari}>
                  <summary>
                    <span className="rekapan-hari-nama">Hari {l.hari} <span className="kecil">· {l.selesai} selesai</span></span>
                    <span className={`rekapan-profit ${l.laba >= 0 ? 'uang-masuk' : 'uang-keluar'}`}>{l.laba >= 0 ? '+' : '-'}{rupiah(Math.abs(l.laba))}</span>
                  </summary>
                  <div className="rekapan-isi">
                    <div className="struk-baris utama"><span>Pemasukan</span><strong className="uang-masuk">+{rupiah(l.pemasukan)}</strong></div>
                    {([
                      ['Listrik', l.listrik],
                      ['Air', l.air],
                      ['Sewa', l.sewa],
                      ['Gaji staf', l.gaji],
                      ['Promosi', l.promosi],
                      ...(l.bagiHasil ? [['Bagi hasil investor', l.bagiHasil]] : []),
                    ] as [string, number][]).map(([nama, nilai]) => (
                      <div className="struk-baris" key={nama}><span>{nama}</span><strong className="uang-keluar">-{rupiah(nilai)}</strong></div>
                    ))}
                    <div className="struk-baris total"><span>Pengeluaran</span><strong className="uang-keluar">-{rupiah(l.pengeluaran)}</strong></div>
                    <div className={`profit-rekapan ${l.laba >= 0 ? 'uang-masuk' : 'uang-keluar'}`}>
                      <span className="label">Profit hari ini</span>
                      <strong>{l.laba >= 0 ? '+' : '-'}{rupiah(Math.abs(l.laba))}</strong>
                    </div>
                    <p className="struk-catatan">{l.telat} telat · saldo {rupiah(l.saldo)}{l.bintang != null ? ` · ulasan ${l.bintang.toFixed(1).replace('.', ',')}` : ''}</p>
                  </div>
                </details>
              ))}
            </section>
          </>
          );
        })()}

        {tab === 'laporan' && (
          <>
            <div className="kepala-bagian">
              <h1>Laporan</h1>
              <span className="kecil">Hari {hari(sim.menit)} · {waktu(sim.menit)}</span>
            </div>
            <section className="kartu">
              <div className="ringkasan">
                <div><span className="label">Reputasi</span><strong>{Math.round(sim.reputasi)}</strong></div>
                <div><span className="label">Selesai</span><strong>{sim.selesai}</strong></div>
                <div><span className="label">Telat</span><strong>{sim.telat}</strong></div>
                <div><span className="label">Mesin</span><strong>{sim.mesin.length} / {kapasitasRuangan(sim)}</strong></div>
                <div><span className="label">Level ruangan</span><strong>{sim.ruangan}</strong></div>
                <div><span className="label">Staf semua cabang</span><strong>{totalStafSemua(sim)}</strong></div>
                <div><span className="label">Deterjen</span><strong>{sim.deterjen}</strong></div>
              </div>
            </section>
            <section className="kartu">
              <Judul info="Bintang dari ketepatan waktu, noda dan deterjen, parfum, pesanan kilat, dan kenyamanan ruang tunggu. 4–5 bintang menaikkan reputasi, 1–2 menurunkan.">Ulasan pelanggan</Judul>
              <p className="kecil">
                {rataBintang(sim) === null ? 'Belum ada ulasan.' : `Rata-rata ${rataBintang(sim)!.toFixed(1).replace('.', ',')} dari ${sim.bintangJumlah} ulasan`}
              </p>
              {sim.ulasan.slice(0, 6).map((u, i) => (
                <div className="baris-laporan" key={`${u.nama}-${i}`}>
                  <strong className="bintang">{bintangTeks(u.bintang)}</strong>
                  <span>{u.nama}</span>
                  <span className="kecil">“{u.alasan}” · hari {u.hari}</span>
                </div>
              ))}
            </section>
            <section className="kartu">
              <Judul info={`Pelanggan puas datang lagi. Setelah 3 kunjungan dengan rata-rata 4 bintang, tawarkan paket member ${KG_MEMBER} kg seharga ${rupiah(HARGA_MEMBER)}, dibayar di muka.`}>Pelanggan tetap</Judul>
              {sim.langganan.length === 0 && <p className="ket">Belum ada pelanggan tetap.</p>}
              {sim.langganan.map((p) => (
                <div className="baris" key={p.nama}>
                  <div className="baris-teks">
                    <strong>{p.nama} · {p.kunjungan} kunjungan</strong>
                    <span className="kecil">
                      {bintangTeks(p.puas)} {p.puas.toFixed(1).replace('.', ',')}{p.memberKg > 0 ? ` · member, sisa ${p.memberKg} kg` : ''}
                    </span>
                  </div>
                  {bisaMember(p) && (
                    <button className="tombol-utama kecil" onClick={() => beri('beli', aksiTawarMember(sim, p.nama))}>Tawarkan member</button>
                  )}
                </div>
              ))}
            </section>
            <section className="kartu">
              <h2>Catatan</h2>
              {sim.catatan.map((c, i) => <p className="catatan" key={i}>{c}</p>)}
            </section>
          </>
        )}
      </main>
      )}

      {pilihPesanan !== null && (() => {
        const p = sim.pesanan.find((x) => x.id === pilihPesanan);
        if (!p || !['tawaran', 'antrian', 'proses', 'siap'].includes(p.status)) return null;
        const tutup = () => setPilihPesanan(null);
        const cocok = p.status === 'antrian' ? mesinUntuk(p.fase, p.kg) : [];
        const m = p.mesinId !== null ? sim.mesin.find((x) => x.id === p.mesinId) : undefined;
        const sisaTenggat = p.tenggat - sim.menit;
        const judulStatus: Record<string, string> = {
          tawaran: 'Tawaran di loket',
          antrian: `Menunggu tahap ${NAMA_MESIN[TAHAP[p.fase]].toLowerCase()}`,
          proses: m ? `Di ${NAMA_MESIN[m.jenis].toLowerCase()} #${m.id}` : 'Sedang diproses',
          siap: p.diantar ? 'Siap diantar ke rumah' : 'Siap diambil di loket',
        };
        return (
          <>
            <div className="tirai" onClick={tutup} />
            <section className="panel-mesin" aria-label={`Pesanan ${p.nama}`}>
              <div className="panel-kepala">
                <div>
                  <p className="label">{judulStatus[p.status]}</p>
                  <h2>{p.nama} · {p.kain} {p.kg} kg</h2>
                </div>
                <button className="tombol kecil" onClick={tutup}>Tutup</button>
              </div>
              <p className="ket">
                Noda {p.noda} · {p.member ? 'dibayar kuota member' : rupiah(p.harga)} · tenggat {waktu(p.tenggat)}
                {sisaTenggat < 30 ? ` · sisa ${Math.max(0, sisaTenggat)} menit!` : ''}
              </p>
              <TagPesanan p={p} menit={sim.menit} />
              {p.status === 'proses' && m && (
                <div className="bar"><span style={{ width: `${progresMesin(sim, m.id) * 100}%` }} /></div>
              )}
              <div className="dua-tombol">
                {p.status === 'tawaran' && (
                  <>
                    <button className="tombol-utama kecil" onClick={() => { beri('terima', aksiTerima(sim, p.id)); tutup(); }}>Terima</button>
                    <button className="tombol kecil" onClick={() => { beri('tolak', aksiTolak(sim, p.id)); tutup(); }}>Tolak</button>
                  </>
                )}
                {p.status === 'antrian' && cocok.slice(0, 1).map((mm) => (
                  <button className="tombol-utama kecil" key={mm.id} onClick={() => { beri('klik', aksiMulai(sim, p.id, mm.id)); tutup(); }}>
                    Mulai: {NAMA_MESIN[mm.jenis]} #{mm.id} · {durasiTeks(perkiraanDurasi(sim, p, mm))}
                  </button>
                ))}
                {p.status === 'antrian' && cocok.length === 0 && (
                  <p className="kecil">Belum ada {NAMA_MESIN[TAHAP[p.fase]].toLowerCase()} kosong yang muat {p.kg} kg.</p>
                )}
                {p.status === 'antrian' && (
                  <button className="tombol kecil" onClick={() => { beri('tolak', aksiBatal(sim, p.id)); tutup(); }}>Batalkan</button>
                )}
                {p.status === 'siap' && (
                  <button className="tombol-utama kecil" onClick={() => { beri('klik', aksiAntar(sim, p.id)); tutup(); }}>
                    {p.diantar ? 'Antar ke rumah' : 'Serahkan ke pelanggan'}
                  </button>
                )}
                {m && (
                  <button className="tombol kecil" onClick={() => { panggung.current?.sorotMesin(m.id); tutup(); }}>Lihat mesin</button>
                )}
              </div>
            </section>
          </>
        );
      })()}

      {pilihMesin !== null && (() => {
        const m = sim.mesin.find((x) => x.id === pilihMesin);
        if (!m) return null;
        const p = sim.pesanan.find((x) => x.id === m.pesananId);
        const sisa = m.selesaiMenit ? Math.max(0, m.selesaiMenit - sim.menit) : 0;
        const cocok = sim.pesanan.filter(
          (q) => q.status === 'antrian' && TAHAP[q.fase] === m.jenis && q.kg <= m.kapasitas && m.level >= q.minLevel,
        );
        return (
          <>
            <div className="tirai" onClick={() => setPilihMesin(null)} />
            <section className="panel-mesin" aria-label={`Mesin ${m.id}`}>
              <div className="panel-kepala">
                <div>
                  <p className="label">Aksi mesin · level {m.level}</p>
                  <h2>{NAMA_MESIN[m.jenis]} #{m.id}</h2>
                </div>
                <button className="tombol kecil" onClick={() => setPilihMesin(null)}>Tutup</button>
              </div>
              <p className={`status-mesin ${m.rusak ? 'rusak' : p ? 'sibuk' : 'bebas'}`}>
                {m.rusak ? 'Rusak' : p ? `Mengerjakan ${p.kain} ${p.nama}, sisa ${durasiTeks(sisa)}` : `Siap dipakai, muat ${m.kapasitas} kg`}
              </p>
              {p && <div className="bar"><span style={{ width: `${progresMesin(sim, m.id) * 100}%` }} /></div>}
              <p className={`kecil kondisi${kondisiMesin(m) < 40 ? ' buruk' : ''}`}>
                Kondisi {kondisiMesin(m)}%{kondisiMesin(m) < 40 ? ' · perlu servis, mudah rusak' : ''}
                {sim.acara?.id === 'padam' ? ' · listrik padam' : ''}
              </p>

              {!m.rusak && cocok.length > 0 && (
                <>
                  <p className="label">Pesanan yang bisa dimulai</p>
                  <div className="pilih-mesin">
                    {cocok.map((q) => (
                      <button
                        className="tombol kecil"
                        key={q.id}
                        onClick={() => { beri('klik', aksiMulai(sim, q.id, m.id)); setPilihMesin(null); }}
                      >
                        {q.nama} · {q.kain} {q.kg} kg · {durasiTeks(perkiraanDurasi(sim, q, m))}
                      </button>
                    ))}
                  </div>
                </>
              )}
              {!m.rusak && cocok.length === 0 && !p && (
                <p className="ket">Belum ada pesanan yang cocok untuk mesin ini.</p>
              )}
              <div className="dua-tombol">
                {m.rusak && (
                  <button className="tombol-utama kecil" onClick={() => beri('perbaiki', aksiPerbaiki(sim, m.id))}>
                    Perbaiki {singkat(BIAYA_PERBAIKAN * m.level)}
                  </button>
                )}
                {!m.rusak && m.level < 3 && (
                  <button className="tombol kecil" onClick={() => beri('beli', aksiNaikLevel(sim, m.id))} disabled={m.pesananId !== null}>
                    Naik level {singkat(BIAYA_NAIK_LEVEL * m.level)}
                  </button>
                )}
                {!m.rusak && kondisiMesin(m) < 100 && (
                  <button className="tombol kecil" onClick={() => beri('perbaiki', aksiServis(sim, m.id))} disabled={m.pesananId !== null}>
                    Servis {singkat(biayaServis(m))}
                  </button>
                )}
              </div>
            </section>
          </>
        );
      })()}

      {sim.laporanTerakhir && (() => {
        const l = sim.laporanTerakhir!;
        return (
          <>
            <div className="tirai" />
            <section className="panel-mesin laporan-popup" aria-label="Laporan keuangan harian">
              <p className="label">Tutup jam {JAM_TUTUP} · hari {l.hari}</p>
              <h2>Laporan keuangan</h2>
              <div className="laporan-struk">
                <div className="struk-bagian">
                  <div className="struk-judul">Pemasukan</div>
                  <div className="struk-baris utama">
                    <span>Pendapatan laundry</span>
                    <strong className="uang-masuk">+{rupiah(l.pemasukan)}</strong>
                  </div>
                  <p className="struk-catatan">{l.selesai} pesanan selesai · {l.telat} telat{l.bintang != null ? ` · ulasan ${bintangTeks(l.bintang)} ${l.bintang.toFixed(1).replace('.', ',')}` : ''}</p>
                </div>
                <div className="struk-bagian">
                  <div className="struk-judul">Pengeluaran</div>
                  {([
                    ['Listrik', l.listrik],
                    ['Air', l.air],
                    ['Sewa', l.sewa],
                    ['Gaji staf', l.gaji],
                    ['Promosi', l.promosi],
                    ...(l.bagiHasil ? [['Bagi hasil investor', l.bagiHasil]] : []),
                  ] as [string, number][]).map(([nama, nilai]) => (
                    <div className="struk-baris" key={nama}>
                      <span>{nama}</span>
                      <strong className="uang-keluar">-{rupiah(nilai)}</strong>
                    </div>
                  ))}
                  <div className="struk-baris total">
                    <span>Total pengeluaran</span>
                    <strong className="uang-keluar">-{rupiah(l.pengeluaran)}</strong>
                  </div>
                  <p className="struk-catatan">Saldo akhir {rupiah(l.saldo)}</p>
                </div>
              </div>
              {(l.lanjutBesok ?? 0) > 0 && (
                <p className="kecil">{l.lanjutBesok} pesanan dilanjutkan besok pagi. Pelanggan sudah diberi penjelasan, reputasi aman.</p>
              )}
              {l.target && (
                <p className={`target-laporan${l.target.tercapai ? ' tercapai' : ''}`}>
                  {l.target.tercapai ? `Target tercapai: ${l.target.teks}. Hadiah ${rupiah(l.target.hadiah)} sudah masuk pemasukan.` : `Target belum tercapai: ${l.target.teks}.`}
                </p>
              )}
              <div className={`profit-akhir ${l.laba >= 0 ? 'uang-masuk' : 'uang-keluar'}`}>
                <span className="label">Profit hari ini</span>
                <strong>{l.laba >= 0 ? '+' : '-'}{rupiah(Math.abs(l.laba))}</strong>
              </div>
              <button className="tombol-utama lebar" onClick={() => beri('pagi', aksiTutupLaporan(sim))}>Buka toko lagi jam {JAM_BUKA}</button>
            </section>
          </>
        );
      })()}

      {jendela === 'profil' && (
        <>
          <div className="tirai" onClick={() => bukaJendela(null)} />
          <section className="panel-mesin jendela-game" aria-label="Profil pemain">
            <div className="panel-kepala">
              <h2>Profil</h2>
              <button className="tombol kecil" onClick={() => bukaJendela(null)}>Tutup</button>
            </div>
            <div className="profil-kepala">
              <span className="avatar besar">{(sim.profil.nama.trim()[0] ?? 'P').toUpperCase()}</span>
              <div>
                <strong className="judul">{sim.profil.nama}</strong>
                <span className="kecil">{sim.profil.laundry}</span>
                <span className="kecil">Level {level(sim)} · {progresLevel(sim).sudah}/{progresLevel(sim).butuh} pesanan ke level berikutnya</span>
                <span className="kecil">Bonus level {level(sim) + 1}: {rupiah(bonusLevel(level(sim) + 1))}</span>
                <div className="bar xp"><span style={{ width: `${xp(sim) * 100}%` }} /></div>
              </div>
            </div>
            {ubahProfil ? (
              <div className="form-profil">
                <label className="label" htmlFor="namaProfil">Nama pemilik</label>
                <input id="namaProfil" className="input" value={namaProfil} maxLength={24} onChange={(e) => setNamaProfil(e.target.value)} />
                <label className="label" htmlFor="laundryProfil">Nama laundry</label>
                <input id="laundryProfil" className="input" value={laundryProfil} maxLength={30} onChange={(e) => setLaundryProfil(e.target.value)} />
                <div className="dua-tombol">
                  <button className="tombol-utama kecil" onClick={() => { beri('klik', aksiUbahProfil(sim, namaProfil, laundryProfil)); setUbahProfil(false); }}>Simpan</button>
                  <button className="tombol kecil" onClick={() => setUbahProfil(false)}>Batal</button>
                </div>
              </div>
            ) : (
              <button className="tombol kecil" onClick={() => setUbahProfil(true)}>Ubah nama</button>
            )}
            <div className="ringkasan profil-statistik">
              <div><span className="label">Hari</span><strong>{hari(sim.menit)}</strong></div>
              <div><span className="label">Selesai</span><strong>{sim.selesai}</strong></div>
              <div><span className="label">Telat</span><strong>{sim.telat}</strong></div>
              <div><span className="label">Reputasi</span><strong>{Math.round(sim.reputasi)}</strong></div>
              <div><span className="label">Ulasan</span><strong>{rataBintang(sim) === null ? '-' : rataBintang(sim)!.toFixed(1).replace('.', ',')}</strong></div>
              <div><span className="label">Pelanggan tetap</span><strong>{sim.langganan.length}</strong></div>
            </div>
            <h3 className="sub-judul">Pencapaian {sim.lencanaDiambil.length}/{LENCANA.length} diklaim</h3>
            <p className="kecil">Tercapai lalu diklik untuk mengambil bonus uang. Siap diklaim: {lencanaSiap(sim)}.</p>
            <div className="lencana">
              {LENCANA.map((l) => {
                const tercapai = l.cek(sim);
                const diambil = sim.lencanaDiambil.includes(l.id);
                return (
                  <div className={`lencana-item${tercapai ? ' tercapai' : ''}${diambil ? ' diambil' : ''}`} key={l.id}>
                    <span>{l.nama}</span>
                    <span className="kecil">{rupiah(l.hadiah)}</span>
                    {diambil ? (
                      <span className="kecil">Sudah diklaim</span>
                    ) : tercapai ? (
                      <button className="tombol-utama kecil" onClick={() => beri('hadiah', aksiKlaimLencana(sim, l.id))}>Klaim bonus</button>
                    ) : (
                      <span className="kecil">Belum tercapai</span>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}

      {jendela === 'pengaturan' && (
        <>
          <div className="tirai" onClick={() => bukaJendela(null)} />
          <section className="panel-mesin jendela-game" aria-label="Pengaturan">
            <div className="panel-kepala">
              <h2>Pengaturan</h2>
              <button className="tombol kecil" onClick={() => bukaJendela(null)}>Tutup</button>
            </div>
            <p className="kecil">Permainan dijeda selama menu ini terbuka.</p>
            <h3 className="sub-judul">Suara</h3>
            <div className="baris-setelan">
              <span>Musik</span>
              <button className={`sakelar${musikNyala ? ' nyala' : ''}`} role="switch" aria-checked={musikNyala} aria-label="Musik" onClick={() => { const b = !musikNyala; setMusikNyala(b); suara.setMusik(b); }}><span /></button>
            </div>
            <div className="baris-setelan">
              <span>Efek suara</span>
              <button className={`sakelar${efekNyala ? ' nyala' : ''}`} role="switch" aria-checked={efekNyala} aria-label="Efek suara" onClick={() => { const b = !efekNyala; setEfekNyala(b); suara.setEfek(b); suara.aksi('klik'); }}><span /></button>
            </div>
            <label className="baris-setelan">
              <span>Volume</span>
              <input type="range" min={0} max={1} step={0.05} value={volume} onChange={(e) => { const v = Number(e.target.value); setVolume(v); suara.setVolume(v); }} />
            </label>
            <h3 className="sub-judul">Tampilan</h3>
            <div className="baris-setelan">
              <span>Kamera</span>
              <button className="tombol kecil" onClick={() => { panggung.current?.resetKamera(); bukaJendela(null); }}>Kembalikan</button>
            </div>
            <div className="baris-setelan">
              <span>Layar penuh</span>
              <button className="tombol kecil" onClick={() => { layarPenuhBrowser(); bukaJendela(null); }}>Ganti</button>
            </div>
            <h3 className="sub-judul">Data</h3>
            <div className="baris-setelan">
              <span className="kecil">Progres tersimpan otomatis di perangkat ini.</span>
              <button className="tombol kecil bahaya" onClick={() => { setJendela(null); setKonfirmasiReset(true); }}>Reset game</button>
            </div>
          </section>
        </>
      )}

      {konfirmasiReset && (
        <>
          <div className="tirai" onClick={() => setKonfirmasiReset(false)} />
          <section className="panel-mesin" aria-label="Konfirmasi reset">
            <div className="panel-kepala">
              <h2>Reset game?</h2>
              <button className="tombol kecil" onClick={() => setKonfirmasiReset(false)}>Batal</button>
            </div>
            <p className="ket">Semua uang, mesin, pesanan, profil, dan pencapaian akan hilang.</p>
            <button
              className="tombol-utama lebar"
              onClick={() => {
                setSim(buatAwal(Date.now() >>> 0));
                setNamaProfil('Pemilik');
                setLaundryProfil('Laundry Bersih');
                setKonfirmasiReset(false);
                setPesan('Game direset dari awal.');
                window.setTimeout(() => setPesan(null), 6000);
              }}
            >
              Ya, reset sekarang
            </button>
          </section>
        </>
      )}

      {modeKota && pilihLahan && tab === null && (() => {
        const l = infoLokasi(pilihLahan);
        const indeks = cabangDi(sim, l.id);
        const c = indeks >= 0 ? daftarCabang(sim)[indeks] : null;
        const aktif = indeks === sim.cabangAktif;
        const terkunci = level(sim) < l.minLevel;
        const kurang = sim.uang < l.harga;
        return (
          <section className="kartu-lahan" aria-label={`Lahan ${l.nama}`}>
            <button className="tutup-menu" onClick={() => setPilihLahan(null)} aria-label="Tutup"><IkonUI nama="tutup" /></button>
            <span className="label">{c ? (aktif ? 'Cabang aktif' : 'Cabangmu') : 'Lahan dijual'}</span>
            <h2>{l.nama}</h2>
            <p className="ket">{l.ket}</p>
            <div className="ringkasan lahan-angka">
              <div><span className="label">Keramaian</span><strong>×{l.ramai.toLocaleString('id-ID')}</strong></div>
              <div><span className="label">Diantar</span><strong>{Math.round(l.antar * 100)}%</strong></div>
              {c ? (
                <div><span className="label">Isi</span><strong>{c.mesin.length} mesin · {c.stafLaundry + c.stafAntar + c.stafKasir} staf</strong></div>
              ) : (
                <div><span className="label">Harga</span><strong>{singkat(l.harga)}</strong></div>
              )}
            </div>
            {c ? (
              <button className="tombol-utama" onClick={() => { if (!aktif) beri('tab', aksiPindahCabang(sim, indeks)); bukaKota(false); }}>
                {aktif ? 'Masuk ke laundry' : 'Kunjungi cabang ini'}
              </button>
            ) : (
              <>
                <button className="tombol-utama" disabled={terkunci || kurang} onClick={() => beri('beli', aksiBeliCabang(sim, l.id))}>
                  Beli lahan dan buka cabang · {singkat(l.harga)}
                </button>
                {(terkunci || kurang) && (
                  <p className="kecil kurang">{terkunci ? `Butuh level ${l.minLevel} (sekarang level ${level(sim)}).` : `Uang kurang ${singkat(l.harga - sim.uang)}.`}</p>
                )}
              </>
            )}
          </section>
        );
      })()}

      <nav className="dok-ikon" aria-label="Menu permainan">
        <button
          className={`tombol-kota${modeKota ? ' aktif' : ''}`}
          onClick={() => bukaKota(!modeKota)}
          aria-label={modeKota ? 'Kembali ke laundry' : 'Peta kota'}
          aria-pressed={modeKota}
          title={modeKota ? 'Kembali ke laundry' : 'Peta kota'}
        >
          <IkonUI nama={modeKota ? 'masuk' : 'peta'} />
        </button>
        <span className="pemisah-dok" aria-hidden="true" />
        {(['antrean', 'mesin', 'toko', 'keuangan', 'laporan'] as Tab[]).map((id) => {
          const lencana = id === 'antrean' ? tawaran.length + siap.filter((p) => !p.diantar || sim.stafAntar === 0).length
            : id === 'mesin' ? sim.mesin.filter((m) => m.rusak).length
              : id === 'keuangan' ? sim.tawaranInvestor.length : 0;
          return (
            <button key={id} className={tab === id ? 'aktif' : ''} onClick={() => bukaMenu(id)} aria-label={NAMA_MENU[id]} aria-pressed={tab === id} title={NAMA_MENU[id]}>
              <IkonUI nama={id} />
              {lencana > 0 && <span className={`lencana-ikon${id === 'mesin' ? ' bahaya' : ''}`}>{lencana}</span>}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
