import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { TAHAP } from './mesin/tipe';
import { Panggung, PratinjauTokoh } from './panggung';
import { KARAKTER, karakterDari, type GayaTokoh } from './karakter';
import { DefsKomik, HalamanKomik, HalamanLiburan, JUMLAH_HALAMAN_KOMIK, JUMLAH_HALAMAN_LIBURAN, type DataKomik, type DataLiburan } from './komik';
import { Telepon } from './telepon';
import { Info, Judul, rupiah, singkat } from './ui';
import { SeksiLiburan, SeksiOperasional, SeksiSemangat } from './operasional';
import { PilihKotaPeta, SeksiKota, SeksiKotaBaru } from './kota';
import { AdeganBos, AdeganTamat, Joystick, JudulPribadi, LayarPerjalanan, PilihModa, SeksiPribadi } from './juragan';
import { AksiPesanan, ReplayHari, SeksiJemuran, SeksiProduksi, TagRantai } from './rantai';
import { RiwayatUpdate, VERSI } from './riwayat';
import { MiniGame, SeksiBisnis, SeksiKeuangan, SeksiToko } from './usaha';
import { aturBahasa, bahasaAktif } from './bahasa';
import { aturHiasanNatal, eventMusimHariIni, masaNatal, natalAktif } from './musim';
import { SKALA_TEKS, bacaAksesibilitas, simpanAksesibilitas, type UkuranTeks } from './aksesibilitas';
import { notifikasiDidukung, notifikasiNyala, nyalakanNotifikasi, periksaNotifikasi } from './notifikasi';
import { PetaKota } from './peta';
import { suara, type EfekAksi } from './suara';
import { akhiranSlot, ambilHadiah, slotAktif, akunDariToken, alasanSesi, ambilJarak, buatSesi, cekSesi, hapusSesi, kirimSkor, aturPenerimaToken, ingatGoogle, keadaanSinkron, keluarGoogle, kirimJarak, konfigurasiGoogle, masukGoogle, pakaiToken, pasangTombolGoogle, stempelAkunLokal, stempelJarak, tandaiSinkronAkun, type AkunGoogle, type ProgresJarak } from './progres';
import type { JenisMesin, PeranStaf, Pesanan, SimulasiState } from './mesin/tipe';
import {
  BIAYA_NAIK_LEVEL,
  BIAYA_PERBAIKAN,
  HARGA_MESIN,
  HARGA_PARFUM,
  IKON_MESIN,
  NAMA_MESIN,
  aksiAntar,
  aksiBatal,
  aksiRekrut,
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
  stafPerluKopi,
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
  aksiNaikMaksSemua,
  aksiAturEventMusim,
  aksiSelesaiAdeganTamat,
  aksiSelesaiAdeganBos,
  hargaMesin,
  hargaRekrut,
  kotaDari,
  kotaTerbuka,
  infoKota,
  aksiSelesaiAdeganLiburan,
  TUJUAN_LIBURAN,
  aksiAngkatJemuran,
  MENIT_ANGKAT,
  EVENT_MUSIM,
  infoFasilitas,
  pasarMalamAktif,
  dekatFasilitas,
  menitTutup,
  jamTutup,
  aksiBeliAirTangki,
  aksiJawabTawaranBeli,
  aksiAturKesulitan,
  KESULITAN,
  BIAYA_CCTV,
  HARGA_AIR_TANGKI,
  mesinBisaNaik,
  biayaNaikMaks,
  aksiPerbaiki,
  aksiGosokNoda,
  aksiTerimaHadiah,
  aksiLipatRapi,
  IZIN_CABANG,
  chatBelumDibaca,
  buatTantangan,
  mingguIni,
  skorTantangan,
  tantanganSelesai,
  HARI_TANTANGAN,
  aksiPerbaikiSemua,
  aksiServisSemua,
  mesinRusak,
  mesinPerluServis,
  urutanLencana,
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
  PAKET_PROMOSI,
  peluangPelanggan,
  PAKET_BAYAR,
  PAKET_PINJAMAN,
  level,
  xp,
  kalender,
  infoAcaraKawasan,
  faktorHarga,
  aksiAturHarga,
  HARGA_MIN,
  HARGA_MAKS,
  PEMASOK,
  aksiAturPemasok,
  hargaDeterjen,
  LAYANAN,
  aksiBeliAlat,
  NAMA_SIFAT,
  KET_SIFAT,
  BIAYA_LATIH,
  aksiLatihStaf,
  aksiBerhentikan,
  aksiKomplain,
  biayaKomplain,
  TOKOH,
  aksiTerimaKontrak,
  aksiTolakKontrak,
  maksKontrak,
  bonusKontrak,
  LEVEL_KONTRAK,
  MAKS_PERINGATAN,
  aksiTerimaWaralaba,
  aksiTolakWaralaba,
  syaratWaralaba,
  royaltiHariIni,
  LEVEL_WARALABA,
  MAKS_WARALABA,
  MISI,
  misiAktif,
  aksiKlaimMisi,
  aksiAmbilAlih,
  hargaAmbilAlih,
  faktorSaingan,
} from './mesin/simulasi';
import type { IkonLencana as NamaIkonLencana } from './mesin/simulasi';
import type { Pemasok } from './mesin/tipe';

const KUNCI = `laundry:simpan:v8${akhiranSlot()}`;
const JEDA_DASAR = 1000;
const MAKS_KEJAR = 240;



function bintangTeks(n: number): string {
  const b = Math.max(0, Math.min(5, Math.round(n)));
  return '★'.repeat(b) + '☆'.repeat(5 - b);
}

function TagPesanan({ p, menit, malam = false }: { p: Pesanan; menit?: number; malam?: boolean }) {
  // Tenggat lewat jam tutup hari ini: pesanan diselesaikan besok pagi.
  const tutup = menit !== undefined ? Math.floor(menit / 1440) * 1440 + menitTutup({ shiftMalam: malam }) : Infinity;
  const besok = p.status !== 'tawaran' && p.tenggat > tutup;
  return (
    <span className="deret-tag">
      {besok && <span className="tag-antar besok">Selesai besok</span>}
      <span className={`tag-antar${p.diantar ? ' diantar' : ''}`}>{p.diantar ? 'Diantar ke rumah' : 'Ambil sendiri'}</span>
      {p.kilat && <span className="tag-antar kilat">Kilat</span>}
      {p.khusus && <span className="tag-antar khusus">{p.khusus}{p.minLevel > 1 ? ` · mesin L${p.minLevel}+` : ''}{p.putaranCuci > 1 ? ` · cuci ${p.putaranCuci}x` : ''}</span>}
      {p.member ? <span className="tag-antar member">Member</span> : p.langganan && <span className="tag-antar member">Langganan</span>}
      {p.tokoh && <span className="tag-antar tokoh">Pelanggan unik</span>}
      {p.hantu && <span className="tag-antar hantu" title="Tamu misterius tengah malam. Menolaknya membuat lampu berkedip.">Tamu misterius</span>}
      {p.vip && <span className="tag-antar vip" title="Pelanggan VIP: bayaran tiga kali, jangan sampai telat.">VIP · {p.vip}</span>}
      {p.sultan && <span className="tag-antar sultan" title={`Barang senilai Rp ${p.sultan.nilai.toLocaleString('id-ID')}. Bintang 5 dapat tip besar, bintang 2 ke bawah ganti rugi 20%.`}>Sultan · Rp {(p.sultan.nilai / 1_000_000).toLocaleString('id-ID')} jt</span>}
      <TagRantai p={p} />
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

/** Simpanan tantangan mingguan terpisah supaya usaha utama tidak tertimpa. */
const KUNCI_TANTANGAN = 'laundry:simpan:tantangan';
const KUNCI_AKUN = 'laundry:akun';

/** Akun Google terakhir yang dipakai di perangkat ini, untuk ditampilkan setelah muat ulang. */
function akunTersimpan(): AkunGoogle | null {
  try {
    const t = localStorage.getItem(KUNCI_AKUN);
    if (!t) return null;
    const d = JSON.parse(t) as AkunGoogle;
    return d.email ? d : null;
  } catch {
    return null;
  }
}

function muat(kunci?: string): SimulasiState {
  const kosong = buatAwal(Date.now() >>> 0);
  try {
    const pakai = kunci ?? (localStorage.getItem(KUNCI_TANTANGAN) ? KUNCI_TANTANGAN : KUNCI);
    const t = localStorage.getItem(pakai);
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

type Tab = 'antrean' | 'mesin' | 'toko' | 'bisnis' | 'keuangan' | 'laporan';

/** Menu yang tampil di sisi kiri pada layar lebar. */
const MENU_KIRI: Tab[] = ['antrean', 'mesin'];

const NAMA_MENU: Record<Tab, string> = { antrean: 'Antrean', mesin: 'Mesin', toko: 'Toko', bisnis: 'Bisnis', keuangan: 'Keuangan', laporan: 'Laporan' };

const KUNCI_TUTORIAL = 'laundry:tutorial';
/** Langkah tutorial untuk pemain baru. Langkah terakhir selesai saat peta kota dibuka. */
const TUTORIAL: Array<{ judul: string; teks: string; selesai: (s: SimulasiState) => boolean }> = [
  {
    judul: 'Terima pelanggan',
    teks: 'Pelanggan menunggu di loket. Buka menu Antrean (ikon papan di dok bawah) lalu ketuk Terima, atau ketuk pelanggannya langsung di adegan.',
    selesai: (s) => s.selesai > 0 || s.pesanan.some((p) => ['antrian', 'proses', 'siap'].includes(p.status)),
  },
  {
    judul: 'Masukkan ke mesin cuci',
    teks: 'Di Antrean, pilih mesin cuci kosong untuk pesanan itu. Bisa juga ketuk mesinnya di adegan 3D.',
    selesai: (s) => s.selesai > 0 || s.pesanan.some((p) => p.status === 'proses' || p.fase > 0),
  },
  {
    judul: 'Kering lalu setrika',
    teks: 'Selesai dicuci, pesanan kembali ke antrean. Masukkan ke pengering, lalu ke setrika.',
    selesai: (s) => s.selesai > 0 || s.pesanan.some((p) => p.fase >= 2),
  },
  {
    judul: 'Serahkan dan terima uang',
    teks: 'Pesanan yang sudah disetrika siap. Ketuk Serahkan atau Antar di Antrean. Uang masuk saat itu.',
    selesai: (s) => s.selesai > 0,
  },
  {
    judul: 'Rekrut staf',
    teks: 'Buka menu Toko dan rekrut staf laundry supaya mesin berjalan sendiri. Staf kasir menerima pelanggan untukmu.',
    selesai: (s) => totalStafSemua(s) > 0,
  },
  {
    judul: 'Jelajahi kota',
    teks: 'Ketuk tombol peta emas di ujung kiri dok untuk melihat kota, lahan dijual, dan saingan. Menu Bisnis berisi cerita, kontrak, harga, dan waralaba.',
    selesai: () => false,
  },
];


const KUNCI_INTRO = 'laundry:intro';
/** Tokoh 3D yang berputar pelan di layar pilih karakter. */
function Pratinjau({ gaya }: { gaya: GayaTokoh }) {
  const wadah = useRef<HTMLDivElement | null>(null);
  const pratinjau = useRef<PratinjauTokoh | null>(null);
  useEffect(() => {
    if (!wadah.current) return;
    const p = new PratinjauTokoh(wadah.current, gaya);
    pratinjau.current = p;
    return () => { p.hancur(); pratinjau.current = null; };
    // Dibuat sekali; pergantian gaya lewat efek di bawah.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { pratinjau.current?.ganti(gaya); }, [gaya]);
  return <div className="pratinjau-tokoh" ref={wadah} />;
}

function warnaCss(n: number): string {
  return `#${n.toString(16).padStart(6, '0')}`;
}

function Intro({ ganti, karakterAwal, namaAwal, laundryAwal, onSelesai, onBatal }: {
  ganti: boolean;
  karakterAwal?: string;
  namaAwal?: string;
  laundryAwal?: string;
  onSelesai: (karakter: string, nama: string, laundry: string) => void;
  onBatal?: () => void;
}) {
  // Langkah 0 pilih karakter, 1–3 halaman komik, 4 hari pertama.
  const [langkah, setLangkah] = useState(0);
  const [pilih, setPilih] = useState(karakterDari(karakterAwal).id);
  const [nama, setNama] = useState(namaAwal ?? karakterDari(karakterAwal).nama);
  const [namaDiubah, setNamaDiubah] = useState(ganti);
  const [laundry, setLaundry] = useState(laundryAwal ?? 'Laundry Bersih');
  const k = karakterDari(pilih);
  const maju = () => { suara.aktifkan(); suara.aksi('klik'); setLangkah((x) => x + 1); };
  const data: DataKomik = { gaya: k.gaya, nama: nama.trim() || k.nama, asal: k.asal, lama: k.lama, laundry };
  const akhir = JUMLAH_HALAMAN_KOMIK + 1;

  // Musik intro: sedih sampai halaman 2, penuh harapan sejak muncul ide. Mode ganti karakter tetap memakai musik toko.
  useEffect(() => {
    if (ganti) return;
    suara.aturLagu('intro', langkah <= 2 ? 'sedih' : 'harap');
    suara.aturHujan(langkah === 1);
    // Efek suara mengikuti munculnya tulisan efek di panel.
    const efek = langkah === 1 ? () => suara.deg() : langkah === 3 ? () => suara.ide() : langkah === akhir ? () => suara.buka() : null;
    const jeda = langkah === 1 ? 650 : langkah === 3 ? 1350 : 1000;
    const id = efek ? window.setTimeout(efek, jeda) : 0;
    return () => window.clearTimeout(id);
  }, [langkah, ganti, akhir]);

  useEffect(() => () => {
    suara.aturLagu('toko');
    suara.aturHujan(false);
  }, []);

  return (
    <div className={`intro${langkah === 0 ? ' mode-pilih' : ''}`} role="dialog" aria-modal="true" aria-label="Cerita pembuka">
      {langkah === 0 && (
        <section className="intro-pilih" key="pilih">
          <span className="intro-label">{ganti ? 'Ganti karakter' : 'Siapa kamu?'}</span>
          <h1>Pilih karakter</h1>
          <div className="pilih-isi">
            <div className="pilih-pratinjau">
              <Pratinjau gaya={k.gaya} />
              <p className="kutipan">“{k.kutipan}”</p>
              <span className="kecil">Mantan {k.asal}, {k.lama}</span>
            </div>
            <div className="pilih-kanan">
              <div className="grid-karakter">
                {KARAKTER.map((c) => (
                  <button
                    key={c.id}
                    className={`kartu-karakter${c.id === pilih ? ' aktif' : ''}`}
                    aria-pressed={c.id === pilih}
                    onClick={() => { suara.aksi('klik'); setPilih(c.id); if (!namaDiubah) setNama(c.nama); }}
                  >
                    <span className="wajah-mini" style={{ background: warnaCss(c.gaya.baju) }}>
                      <span style={{ background: warnaCss(c.gaya.kulit), boxShadow: `inset 0 ${c.gaya.hijab !== undefined ? 0 : 7}px 0 ${warnaCss(c.gaya.hijab ?? c.gaya.rambut)}`, border: c.gaya.hijab !== undefined ? `4px solid ${warnaCss(c.gaya.hijab)}` : undefined }} />
                    </span>
                    <strong>{c.nama}</strong>
                    <span className="kecil">{c.asal}</span>
                  </button>
                ))}
              </div>
              <label className="isian-intro">
                <span>Namamu</span>
                <input value={nama} maxLength={24} onChange={(e) => { setNama(e.target.value); setNamaDiubah(true); }} />
              </label>
              <label className="isian-intro">
                <span>Nama laundry</span>
                <input value={laundry} maxLength={30} onChange={(e) => setLaundry(e.target.value)} />
              </label>
              <div className="intro-bawah">
                {ganti && onBatal && <button className="tombol-intro sekunder" onClick={onBatal}>Batal</button>}
                <button className="tombol-intro" onClick={() => { if (ganti) onSelesai(pilih, nama, laundry); else maju(); }}>
                  {ganti ? 'Simpan' : 'Mulai cerita'}
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {langkah > 0 && (
        <section className="komik" key={`komik-${langkah}`}>
          <DefsKomik />
          <HalamanKomik halaman={langkah - 1} d={data} />
          <div className="intro-bawah komik-bawah">
            {langkah < akhir ? (
              <>
                <div className="intro-titik">{Array.from({ length: JUMLAH_HALAMAN_KOMIK }, (_, i) => <span key={i} className={i < langkah ? 'terisi' : ''} />)}</div>
                <button className="tombol-intro sekunder" onClick={() => setLangkah(akhir)}>Lewati</button>
                <button className="tombol-intro" onClick={maju}>Lanjut</button>
              </>
            ) : (
              <>
                <button className="tombol-intro sekunder" onClick={() => setLangkah(0)}>Ganti karakter</button>
                <button className="tombol-intro" onClick={() => { suara.aktifkan(); onSelesai(pilih, nama, laundry); }}>Buka toko</button>
              </>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

/** Cutscene komik saat hari liburan tiba. */
function AdeganLiburan({ d, onSelesai }: { d: DataLiburan; onSelesai: () => void }) {
  const [halaman, setHalaman] = useState(0);
  useEffect(() => {
    suara.aturLagu('intro', 'harap');
    const id = window.setTimeout(() => suara.ide(), 900);
    return () => { window.clearTimeout(id); suara.aturLagu('toko'); };
  }, []);
  const akhir = halaman >= JUMLAH_HALAMAN_LIBURAN - 1;
  return (
    <div className="intro" role="dialog" aria-modal="true" aria-label="Liburan bersama">
      <section className="komik" key={`liburan-${halaman}`}>
        <DefsKomik />
        <HalamanLiburan halaman={halaman} d={d} />
        <div className="intro-bawah komik-bawah">
          <div className="intro-titik">{Array.from({ length: JUMLAH_HALAMAN_LIBURAN }, (_, i) => <span key={i} className={i <= halaman ? 'terisi' : ''} />)}</div>
          {!akhir && <button className="tombol-intro sekunder" onClick={onSelesai}>Lewati</button>}
          <button className="tombol-intro" onClick={() => { suara.aksi('klik'); if (akhir) onSelesai(); else setHalaman((x) => x + 1); }}>
            {akhir ? 'Buka toko lagi' : 'Lanjut'}
          </button>
        </div>
      </section>
    </div>
  );
}

/** Ikon garis untuk tiap pencapaian. */
function IkonLencana({ nama }: { nama: NamaIkonLencana }) {
  const isi: Record<NamaIkonLencana, ReactNode> = {
    keranjang: (<><path d="M4 9h16l-1.6 10.2a2 2 0 0 1-2 1.8H7.6a2 2 0 0 1-2-1.8L4 9Z" /><path d="M8 9l4-5 4 5M9 13v4M12 13v4M15 13v4" /></>),
    tumpukan: (<><rect x="4" y="14" width="16" height="5" rx="1.5" /><rect x="5.5" y="9" width="13" height="5" rx="1.5" /><rect x="7" y="4" width="10" height="5" rx="1.5" /></>),
    piala: (<><path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" /><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7M10 17h4" /></>),
    bintang: (<path d="m12 3.5 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8L12 3.5Z" />),
    hati: (<path d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.6 4.3 4.3 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10Z" />),
    orang: (<><circle cx="12" cy="7.5" r="3.5" /><path d="M5 20c.6-4 3.3-6 7-6s6.4 2 7 6" /></>),
    tim: (<><circle cx="9" cy="8" r="3" /><circle cx="16.5" cy="9" r="2.5" /><path d="M3.5 19c.5-3.4 2.7-5 5.5-5s5 1.6 5.5 5M14.5 14.2c2.6-.4 5.2.9 5.9 4.8" /></>),
    motor: (<><circle cx="6" cy="17" r="3" /><circle cx="18" cy="17" r="3" /><path d="M6 17h5l3-6h3l1 6M14 11l-2-4H9" /></>),
    kasir: (<><rect x="4" y="11" width="16" height="9" rx="1.5" /><path d="M7 11V6h7v5M8 15h2M12 15h2M16 15h1" /></>),
    mesin: (<><rect x="5" y="3" width="14" height="18" rx="2.5" /><circle cx="12" cy="13" r="4.5" /><path d="M8 6.5h3" /></>),
    gerigi: (<><circle cx="12" cy="12" r="3" /><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1" /></>),
    kartu: (<><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M3 10h18M7 15h4" /></>),
    sofa: (<><path d="M5 11V8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3" /><path d="M3 12a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5H3v-5ZM5 17v2M19 17v2" /></>),
    dompet: (<><path d="M4 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7Z" /><path d="M4 7l11-3v3M16 13h4" /></>),
    koin: (<><ellipse cx="12" cy="6.5" rx="7" ry="3" /><path d="M5 6.5v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5M5 11.5v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5" /></>),
    toko: (<><path d="M4 10l1.5-5h13L20 10" /><path d="M4 10c0 1.4 1.1 2.5 2.7 2.5S9.3 11.4 9.3 10c0 1.4 1.2 2.5 2.7 2.5s2.7-1.1 2.7-2.5c0 1.4 1.1 2.5 2.6 2.5S20 11.4 20 10M5.5 12.5V20h13v-7.5M10 20v-4h4v4" /></>),
    gedung: (<><rect x="4" y="8" width="7" height="12" /><rect x="11" y="3" width="9" height="17" /><path d="M7 11h1M7 14h1M14 7h3M14 10h3M14 13h3M14 16h3" /></>),
    mahkota: (<><path d="M4 8l4 4 4-7 4 7 4-4-1.5 10h-13L4 8Z" /><path d="M6 20h12" /></>),
    parfum: (<><rect x="6" y="9" width="12" height="11" rx="3" /><path d="M10 9V6h4v3M12 3v3M16 4l2-1" /></>),
    ruangan: (<><path d="M3 11l9-7 9 7" /><path d="M5 10v10h14V10M10 20v-6h4v6" /></>),
    pedang: (<><path d="M14.5 4H20v5.5L10 19.5 4.5 14 14.5 4Z" /><path d="M7 21l-4-4M8.5 15.5l2 2" /></>),
    kontrak: (<><path d="M6 3h9l4 4v14H6V3Z" /><path d="M15 3v4h4M9 11h7M9 14h7M9 17h4" /></>),
    bendera: (<><path d="M5 21V4" /><path d="M5 4h12l-2.5 4L17 12H5" /></>),
    buku: (<><path d="M4 5a2 2 0 0 1 2-2h6v17H6a2 2 0 0 0-2 2V5Z" /><path d="M20 5a2 2 0 0 0-2-2h-6v17h6a2 2 0 0 1 2 2V5Z" /></>),
    tangan: (<><path d="M3 12l4-4 4 2 3-2 7 5-4 4-3-2-2 2-4-3-2 1-3-3Z" /><path d="M11 10l3 3" /></>),
    roket: (<><path d="M12 3c3.5 2 5 5.5 5 9l-2.5 3h-5L7 12c0-3.5 1.5-7 5-9Z" /><circle cx="12" cy="9.5" r="1.8" /><path d="M9.5 15L8 20l4-2 4 2-1.5-5" /></>),
  };
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {isi[nama]}
    </svg>
  );
}

/** Ikon garis sederhana untuk menu dan tombol di atas adegan 3D. */
function IkonUI({ nama }: { nama: Tab | 'gerigi' | 'kamera' | 'tutup' | 'peta' | 'masuk' | 'lonceng' }) {
  const isi: Record<string, ReactNode> = {
    antrean: (<><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4.5V3h6v1.5M8.5 10h7M8.5 13.5h7M8.5 17h4" /></>),
    mesin: (<><rect x="4" y="3" width="16" height="18" rx="2.5" /><circle cx="12" cy="13" r="4.5" /><path d="M7 6.5h3M15.5 6.5h1" /><path d="M9.5 14c1.2.9 3.8.9 5 0" /></>),
    toko: (<><path d="M4 9.5 5.5 4h13L20 9.5" /><path d="M4 9.5c0 1.4 1.2 2.5 2.7 2.5S9.3 10.9 9.3 9.5c0 1.4 1.2 2.5 2.7 2.5s2.7-1.1 2.7-2.5c0 1.4 1.2 2.5 2.6 2.5 1.5 0 2.7-1.1 2.7-2.5" /><path d="M5.5 12v8.5h13V12M10 20.5V15h4v5.5" /></>),
    bisnis: (<><rect x="3" y="7" width="18" height="13" rx="2.5" /><path d="M9 7V5.2A1.2 1.2 0 0 1 10.2 4h3.6A1.2 1.2 0 0 1 15 5.2V7M3 12.5h18M10.5 11.5v2.5h3v-2.5" /></>),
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
  // Di layar lebar menu kerja (Antrean, Mesin) dibuka di kiri, menu manajemen di kanan, dan keduanya bisa terbuka bersamaan.
  const [tabKiri, setTabKiri] = useState<Tab | null>(null);
  const [layarLebar, setLayarLebar] = useState(() => window.matchMedia('(min-width: 1100px)').matches);
  const [pesan, setPesan] = useState<string | null>(null);
  const [konfirmasiReset, setKonfirmasiReset] = useState(false);
  const [namaProfil, setNamaProfil] = useState(sim.profil.nama);
  const [laundryProfil, setLaundryProfil] = useState(sim.profil.laundry);
  const [pilihMesin, setPilihMesin] = useState<number | null>(null);
  const [pilihPesanan, setPilihPesanan] = useState<number | null>(null);
  const [efekNyala, setEfekNyala] = useState(suara.efek);
  const [musikNyala, setMusikNyala] = useState(suara.musik);
  const [natal, setNatal] = useState(natalAktif);
  useEffect(() => { suara.setNatal(natal); }, [natal]);
  const [volume, setVolume] = useState(suara.volume);
  const simLama = useRef<SimulasiState | null>(null);
  const [jendela, setJendela] = useState<'profil' | 'pengaturan' | null>(null);
  const [notifTerbuka, setNotifTerbuka] = useState(false);
  const [teleponTerbuka, setTeleponTerbuka] = useState(false);
  const [notifPerangkat, setNotifPerangkat] = useState(() => notifikasiNyala());
  const [akses, setAkses] = useState(bacaAksesibilitas);
  const ubahAkses = (ubah: Partial<typeof akses>) => { const b = { ...akses, ...ubah }; setAkses(b); simpanAksesibilitas(b); };
  const simNotif = useRef<SimulasiState | null>(null);
  // Notifikasi perangkat untuk kejadian penting saat game di latar.
  useEffect(() => {
    periksaNotifikasi(simNotif.current, sim);
    simNotif.current = sim;
  }, [sim]);
  const [miniGame, setMiniGame] = useState<{ jenis: 'gosok' | 'lipat'; id: number } | null>(null);
  // Hari berita pasar terakhir yang sudah dibaca, untuk lencana berita baru di tombol ponsel.
  const [beritaDibaca, setBeritaDibaca] = useState(() => Number(localStorage.getItem('laundry:berita-dibaca') ?? 0) || 0);
  const [statusSinkron, setStatusSinkron] = useState<'menunggu' | 'tersinkron' | 'gagal'>('menunggu');
  const [cidGoogle, setCidGoogle] = useState('');
  const [akunGoogle, setAkunGoogle] = useState(false);
  const [akunInfo, setAkunInfo] = useState<AkunGoogle | null>(null);
  const wadahGoogle = useRef<HTMLDivElement | null>(null);
  const [ubahProfil, setUbahProfil] = useState(false);
  const [subTabMesin, setSubTabMesin] = useState<JenisMesin>('cuci');
  const wadah = useRef<HTMLDivElement | null>(null);
  const panggung = useRef<Panggung | null>(null);
  const peta = useRef<PetaKota | null>(null);
  const [modeKota, setModeKota] = useState(false);
  const [pilihLahan, setPilihLahan] = useState<string | null>(null);
  const [kotaPeta, setKotaPeta] = useState('asri');
  const [kendali, setKendali] = useState(false);
  const kendaliRef = useRef(false);
  const simTerkini = useRef(sim);
  simTerkini.current = sim;

  const cidRef = useRef('');
  // Satu keputusan sinkron per sesi halaman; token penyegaran berikutnya tidak bertanya lagi.
  const akunTersinkron = useRef(false);
  // Pesan sesi habis hanya sekali, bukan tiap kiriman 10 detik.
  const sesiHabis = useRef(false);
  const [pilihSinkron, setPilihSinkron] = useState<ProgresJarak | null>(null);
  // Selama pemain memilih progres, kiriman berkala ditahan agar tidak menimpa akun.
  const tahanKirim = useRef(false);
  const stateSesiGagal = useRef('');
  // Kiriman cepat dipakai efek perubahan state; interval jadi denyut cadangan.
  const kirimSekarang = useRef<() => void>(() => undefined);
  const terakhirKirim = useRef(0);
  const akunBaruRef = useRef<string>('');

  const kabar = (teks: string, lama = 6000) => {
    setPesan(teks);
    window.setTimeout(() => setPesan(null), lama);
  };

  /** Pakai progres akun, tulis ke simpanan perangkat, lalu muat ulang halaman. */
  const muatAkunDanUlang = (j: { sim: SimulasiState; diperbarui: number }) => {
    let x = normalisasi(j.sim);
    const lewat = Date.now() - j.diperbarui;
    const langkah = Math.min(MAKS_KEJAR, Math.max(0, Math.floor(lewat / JEDA_DASAR)));
    for (let i = 0; i < langkah; i += 1) x = menitBerikut(x);
    tandaiSinkronAkun();
    localStorage.setItem(x.tantangan ? KUNCI_TANTANGAN : KUNCI, JSON.stringify({ sim: x, waktuNyata: Date.now() }));
    window.location.reload();
  };

  /**
   * Setelah masuk: progres akun jadi acuan.
   * Perangkat yang belum kenal akun ini (stempel 0) atau akun yang dimajukan
   * perangkat lain langsung memakai progres akun dan memuat ulang halaman.
   * Perangkat yang progresnya lebih baru justru mengunggah progresnya.
   */
  const sinkronAkun = async (akunLama = '') => {
    if (simTerkini.current.tantangan) return;
    const j = await ambilJarak();
    if (j === undefined) {
      setStatusSinkron('gagal');
      if (keadaanSinkron() === 'sesi') {
        kabar(`Login Google ditolak server (${alasanSesi() || 'token tidak valid'}). Coba masuk sekali lagi.`, 9000);
      } else {
        kabar('Server progres tidak terjangkau. Progres tetap di perangkat ini.');
      }
      return;
    }
    const lokal = simTerkini.current;
    if (j === null || j.sim.versi !== 7) {
      if (await kirimJarak(lokal)) {
        setStatusSinkron('tersinkron');
        kabar('Progres perangkat ini disimpan ke akun Google.');
      } else {
        setStatusSinkron('gagal');
        kabar('Gagal menyimpan ke akun Google. Coba lagi sebentar lagi.');
      }
      return;
    }
    const sama = j.sim.menit === lokal.menit && j.sim.uang === lokal.uang && j.sim.selesai === lokal.selesai;
    if (sama) {
      tandaiSinkronAkun();
      setStatusSinkron('tersinkron');
      return;
    }
    const gantiAkun = Boolean(akunLama) && akunLama !== akunBaruRef.current;
    const stempel = stempelAkunLokal();
    // Akun baru dimajukan perangkat lain (atau ini akun berbeda): ada konflik.
    const akunMaju = gantiAkun || stempel === 0 || j.diperbarui > stempel;
    // Perangkat yang belum sinkron dengan akun ini tapi progresnya sudah berarti:
    // jangan menimpa, tanya dulu. Perangkat yang sudah sinkron dan lebih baru
    // cukup mengunggah progresnya tanpa dialog.
    if (!akunMaju) {
      if (await kirimJarak(lokal)) setStatusSinkron('tersinkron');
      return;
    }
    const perangkatBaru = lokal.selesai === 0 && lokal.menit < 120;
    if (perangkatBaru) {
      kabar('Memuat progres akun Google...', 4000);
      muatAkunDanUlang(j);
      return;
    }
    // Progres perangkat sudah berarti: pemain yang memilih, bukan kode.
    tahanKirim.current = true;
    setJendela(null);
    setPilihSinkron(j);
    return;
  };

  const pakaiProgresAkun = (j: ProgresJarak) => {
    tahanKirim.current = false;
    muatAkunDanUlang(j);
  };

  const pakaiProgresPerangkat = async () => {
    tahanKirim.current = false;
    setPilihSinkron(null);
    if (await kirimJarak(simTerkini.current)) {
      setStatusSinkron('tersinkron');
      kabar('Progres perangkat ini disimpan ke akun Google.');
    } else {
      kabar('Gagal menyimpan ke akun, coba lagi nanti.');
    }
  };

  const terimaToken = useRef<(t: string) => void>(() => undefined);
  terimaToken.current = (t: string) => {
    sesiHabis.current = false;
    akunTersinkron.current = false;
    pakaiToken(t);
    setAkunGoogle(true);
    const info = akunDariToken(t);
    const akunLama = akunTersimpan()?.email ?? '';
    akunBaruRef.current = info?.email ?? '';
    setAkunInfo(info);
    if (info) localStorage.setItem(KUNCI_AKUN, JSON.stringify(info));
    if (akunTersinkron.current) return;
    akunTersinkron.current = true;
    // Tukar token dengan sesi perangkat dulu supaya sinkron tetap jalan setelah muat ulang.
    void buatSesi().then((alasan) => {
      stateSesiGagal.current = alasan;
      if (alasan) kabar(`Sesi perangkat gagal dibuat (${alasan}).`, 8000);
      void sinkronAkun(akunLama);
    });
  };

  useEffect(() => {
    aturPenerimaToken((t) => terimaToken.current(t));
    void konfigurasiGoogle().then(async (cid) => {
      cidRef.current = cid;
      setCidGoogle(cid);
      // Sesi perangkat (cookie) dipakai lagi tanpa popup Google.
      if (!(await cekSesi())) return;
      setAkunGoogle(true);
      const info = akunTersimpan();
      if (info) { setAkunInfo(info); akunBaruRef.current = info.email; }
      if (!akunTersinkron.current) {
        akunTersinkron.current = true;
        void sinkronAkun();
      }
    });
  }, []);

  useEffect(() => {
    if (jendela !== 'pengaturan' || !cidGoogle || akunGoogle || !wadahGoogle.current) return;
    void pasangTombolGoogle(wadahGoogle.current, cidGoogle).catch(() => {
      kabar('Tombol Google gagal dimuat. Periksa koneksi atau pemblokir iklan.');
    });
  }, [jendela, cidGoogle, akunGoogle]);

  // Kirim progres berkala dan saat halaman disembunyikan. Gagal jaringan tidak menghentikan permainan.
  useEffect(() => {
    const kirim = () => {
      // Permainan tantangan tidak pernah dikirim sebagai progres akun.
      if (tahanKirim.current) return;
      if (keadaanSinkron() === 'sesi') return;
      if ((!ingatGoogle() && !masukGoogle()) || simTerkini.current.tantangan) return;
      void kirimJarak(simTerkini.current, stempelJarak()).then((ok) => {
        setStatusSinkron((lama) => ok ? 'tersinkron' : keadaanSinkron() === 'gagal' ? 'gagal' : lama);
        const keadaan = keadaanSinkron();
        if (keadaan === 'sesi') {
          // Sesi habis: jangan panggil Google sendiri. Minta pemain menekan tombol lagi.
          if (sesiHabis.current) return;
          sesiHabis.current = true;
          setAkunGoogle(false);
          setStatusSinkron('gagal');
          setPesan('Sesi Google berakhir. Masuk lagi di Pengaturan untuk lanjut menyinkron.');
          window.setTimeout(() => setPesan(null), 6000);
        } else if (keadaan === 'konflik') {
          void ambilJarak().then((j) => { if (j && j.sim.versi === 7) muatAkunDanUlang(j); });
        }
      });
    };
    kirimSekarang.current = kirim;
    const id = window.setInterval(kirim, 3000);
    const sembunyi = () => { if (document.visibilityState === 'hidden') kirim(); };
    document.addEventListener('visibilitychange', sembunyi);
    return () => { window.clearInterval(id); document.removeEventListener('visibilitychange', sembunyi); };
  }, []);

  // Tiap perubahan state (aksi pemain maupun waktu berjalan), kirim paling cepat
  // sekali per 2 detik supaya progres di server nyaris realtime tanpa membanjiri.
  useEffect(() => {
    const t = window.setTimeout(() => {
      if (Date.now() - terakhirKirim.current < 2000) return;
      terakhirKirim.current = Date.now();
      kirimSekarang.current();
    }, 700);
    return () => window.clearTimeout(t);
  }, [sim]);

  const [kunciAdegan, setKunciAdegan] = useState(0);
  const [tutorial, setTutorial] = useState<number>(() => {
    const t = localStorage.getItem(KUNCI_TUTORIAL);
    if (t !== null) return Number(t);
    return sim.selesai === 0 ? 0 : -1;
  });
  // Intro cerita: angka langkah awal, null bila tertutup. Mode ganti hanya membuka pilihan karakter.
  // Layar pembuka dengan logo, tampil tiap kali halaman dibuka.
  const [splash, setSplash] = useState<'muat' | 'siap' | 'keluar' | null>('muat');
  useEffect(() => {
    const t = window.setTimeout(() => setSplash((x) => (x === 'muat' ? 'siap' : x)), 1700);
    return () => window.clearTimeout(t);
  }, []);
  const tutupSplash = () => {
    if (splash !== 'siap') return;
    suara.aktifkan();
    suara.aksi('pagi');
    setSplash('keluar');
    window.setTimeout(() => setSplash(null), 450);
  };
  const [intro, setIntro] = useState<{ awal: number; ganti: boolean } | null>(() =>
    localStorage.getItem(KUNCI_INTRO) === null && sim.selesai === 0 ? { awal: 0, ganti: false } : null);

  useEffect(() => {
    localStorage.setItem(KUNCI_TUTORIAL, String(tutorial));
  }, [tutorial]);

  // Tutorial maju sendiri saat langkahnya sudah dikerjakan.
  useEffect(() => {
    if (tutorial < 0 || tutorial >= TUTORIAL.length) return;
    const akhir = tutorial === TUTORIAL.length - 1;
    if (akhir ? modeKota : TUTORIAL[tutorial].selesai(sim)) {
      suara.aksi('klik');
      setTutorial(akhir ? -1 : tutorial + 1);
    }
  }, [sim, tutorial, modeKota]);

  useEffect(() => {
    localStorage.setItem(sim.tantangan ? KUNCI_TANTANGAN : KUNCI, JSON.stringify({ sim, waktuNyata: Date.now() }));
  }, [sim]);

  const mulaiTantangan = () => {
    if (sim.tantangan) return;
    localStorage.setItem(KUNCI, JSON.stringify({ sim, waktuNyata: Date.now() }));
    const baru = buatTantangan(mingguIni(), sim.profil);
    localStorage.setItem(KUNCI_TANTANGAN, JSON.stringify({ sim: baru, waktuNyata: Date.now() }));
    setSim(baru);
    setTeleponTerbuka(false);
    setKunciAdegan((k) => k + 1);
    kabar(`Tantangan ${baru.tantangan!.minggu} dimulai. ${HARI_TANTANGAN} hari, skor = nilai usaha. Usaha utamamu aman tersimpan.`, 8000);
  };

  const keluarTantangan = () => {
    localStorage.removeItem(KUNCI_TANTANGAN);
    const utama = muat(KUNCI);
    setSim(utama);
    setKunciAdegan((k) => k + 1);
    kabar('Kembali ke usaha utama.');
  };

  const [kirimanSkor, setKirimanSkor] = useState<'belum' | 'mengirim' | 'terkirim' | 'gagal' | 'login' | 'ditolak'>('belum');
  const [alasanTolak, setAlasanTolak] = useState('');
  const kirimSkorTantangan = async () => {
    if (!sim.tantangan) return;
    setKirimanSkor('mengirim');
    const h = await kirimSkor(sim.tantangan.minggu, sim);
    if (typeof h === 'string' && h.startsWith('ditolak')) {
      setAlasanTolak(h.replace(/^ditolak:\s*/, ''));
      setKirimanSkor('ditolak');
      return;
    }
    setKirimanSkor(h === 'sesi' ? 'login' : h ? 'terkirim' : 'gagal');
  };

  // Hadiah dari teman diambil berkala selama pemain masuk dengan Google, tidak saat tantangan.
  useEffect(() => {
    const ambil = () => {
      if (!ingatGoogle() || simTerkini.current.tantangan) return;
      void ambilHadiah().then((daftar) => {
        if (daftar.length === 0 || simTerkini.current.tantangan) return;
        setSim((x) => aksiTerimaHadiah(x, daftar).state);
        kabar(`Hadiah dari teman: ${daftar.map((h) => h.dari).join(', ')}.`);
      });
    };
    const awal = window.setTimeout(ambil, 5000);
    const id = window.setInterval(ambil, 60000);
    return () => { window.clearTimeout(awal); window.clearInterval(id); };
  }, []);

  // Event musiman mengikuti tanggal perangkat; tantangan mingguan tidak ikut supaya adil.
  useEffect(() => {
    const cek = () => {
      const x = simTerkini.current;
      if (x.tantangan) return;
      const id = eventMusimHariIni();
      if ((x.eventMusim ?? null) === id) return;
      const h = aksiAturEventMusim(x, id);
      if (h.state === x) return;
      setSim((y) => aksiAturEventMusim(y, id).state);
      if (h.pesan) kabar(h.pesan);
    };
    const awal = window.setTimeout(cek, 3000);
    const ulang = window.setInterval(cek, 60000);
    return () => { window.clearTimeout(awal); window.clearInterval(ulang); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Main langsung: pemilik digerakkan dengan WASD/panah, aksi dengan spasi atau E.
  useEffect(() => {
    kendaliRef.current = kendali;
    panggung.current?.setKendali(kendali);
    if (!kendali) return;
    const tekan = new Set<string>();
    const perbarui = () => {
      const x = (tekan.has('d') || tekan.has('arrowright') ? 1 : 0) - (tekan.has('a') || tekan.has('arrowleft') ? 1 : 0);
      const y = (tekan.has('w') || tekan.has('arrowup') ? 1 : 0) - (tekan.has('s') || tekan.has('arrowdown') ? 1 : 0);
      panggung.current?.setMasukan(x, y);
    };
    const turun = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      const k = e.key.toLowerCase();
      if (k === ' ' || k === 'e') {
        e.preventDefault();
        if (!panggung.current?.aksiTerdekat()) kabar('Tidak ada mesin atau pelanggan di dekat pemilik.', 2000);
        return;
      }
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        e.preventDefault();
        tekan.add(k);
        perbarui();
      }
    };
    const naik = (e: KeyboardEvent) => { tekan.delete(e.key.toLowerCase()); perbarui(); };
    window.addEventListener('keydown', turun);
    window.addEventListener('keyup', naik);
    return () => { window.removeEventListener('keydown', turun); window.removeEventListener('keyup', naik); panggung.current?.setMasukan(0, 0); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kendali]);

  /** Ringkasan simpanan tiap slot di perangkat ini. */
  const ringkasSlot = (n: number) => {
    try {
      const t = localStorage.getItem(`laundry:simpan:v8${akhiranSlot(n)}`);
      if (!t) return 'Kosong';
      const d = (JSON.parse(t) as { sim?: SimulasiState }).sim;
      return d ? `${d.profil.laundry} · hari ${hari(d.menit)}` : 'Kosong';
    } catch {
      return 'Kosong';
    }
  };

  const simpanSekarang = () => {
    try { localStorage.setItem(sim.tantangan ? KUNCI_TANTANGAN : KUNCI, JSON.stringify({ sim, waktuNyata: Date.now() })); } catch { /* penuh */ }
  };

  const gantiSlot = (n: number) => {
    if (n === slotAktif() || sim.tantangan) return;
    if (!window.confirm(`Pindah ke slot usaha ${n}? Usaha sekarang tersimpan di slot ${slotAktif()}.`)) return;
    localStorage.setItem(KUNCI, JSON.stringify({ sim, waktuNyata: Date.now() }));
    localStorage.setItem('laundry:slot', String(n));
    window.location.reload();
  };

  useEffect(() => {
    if (!wadah.current) return;
    if (modeKota) {
      const k = new PetaKota(wadah.current, simTerkini.current, {
        onPilihLahan: (id) => { suara.aksi('klik'); setPilihLahan(id); },
        onFasilitas: (id) => {
          suara.aksi('klik');
          const f = infoFasilitas(id);
          if (id === 'bank' || id === 'pajak') {
            bukaKota(false);
            keMenuSisi('keuangan');
            return;
          }
          kabar(`${f.nama}. ${f.ket}`, 7000);
        },
        onInfo: (teks) => { suara.aksi('klik'); kabar(teks, 5000); },
        kota: kotaPeta,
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
      gayaPemilik: karakterDari(simTerkini.current.profil.karakter).gaya,
      gaya: simTerkini.current.gaya,
      kucing: simTerkini.current.kucing,
      mewah: Math.max(0, ['asri', 'permata', 'mahkota', 'orbit'].indexOf(kotaDari(simTerkini.current.lokasi))),
    });
    panggung.current = p;
    if (kendaliRef.current) p.setKendali(true);
    // Peramban baru mengizinkan suara setelah ada sentuhan pertama di halaman.
    const nyalakan = () => suara.aktifkan();
    window.addEventListener('pointerdown', nyalakan);
    return () => {
      window.removeEventListener('pointerdown', nyalakan);
      p.hancur();
      panggung.current = null;
    };
    // Adegan dibangun ulang saat pindah cabang supaya tokoh dan mesin cabang lama tidak ikut terbawa.
  }, [sim.cabangAktif, modeKota, kotaPeta, kunciAdegan, sim.profil.karakter, JSON.stringify(sim.gaya), sim.kucing]);

  useEffect(() => {
    panggung.current?.perbarui(sim);
    peta.current?.perbarui(sim);
  }, [sim, sim.cabangAktif, modeKota]);

  useEffect(() => {
    peta.current?.sorotLahan(pilihLahan);
  }, [pilihLahan, modeKota]);

  // Esc menutup kartu lahan di peta.
  useEffect(() => {
    if (!pilihLahan || tab !== null || tabKiri !== null) return;
    const tutup = (e: KeyboardEvent) => { if (e.key === 'Escape') setPilihLahan(null); };
    window.addEventListener('keydown', tutup);
    return () => window.removeEventListener('keydown', tutup);
  }, [pilihLahan, tab, tabKiri]);

  const bukaKota = (buka: boolean, lahan: string | null = null) => {
    suara.aksi('tab');
    setPilihMesin(null);
    setPilihPesanan(null);
    setTab(null);
    setTabKiri(null);
    setPilihLahan(buka ? lahan : null);
    if (buka) setKotaPeta(kotaDari(lahan ?? sim.lokasi));
    setModeKota(buka);
  };

  const lihatKota = (k: string) => {
    if (!modeKota) bukaKota(true);
    setPilihLahan(null);
    setKotaPeta(k);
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
    if (tab === null && tabKiri === null) return;
    const tutup = (e: KeyboardEvent) => { if (e.key === 'Escape') { setTab(null); setTabKiri(null); } };
    window.addEventListener('keydown', tutup);
    return () => window.removeEventListener('keydown', tutup);
  }, [tab, tabKiri]);

  const diKiri = (id: Tab) => layarLebar && MENU_KIRI.includes(id);

  const bukaMenu = (id: Tab) => {
    suara.aksi('tab');
    if (diKiri(id)) setTabKiri((lama) => (lama === id ? null : id));
    else setTab((lama) => (lama === id ? null : id));
  };

  /** Buka menu tanpa menutupnya bila sudah terbuka, di sisi yang sesuai. */
  const keMenuSisi = (id: Tab) => {
    if (diKiri(id)) setTabKiri(id);
    else setTab(id);
  };

  const tutupSemuaMenu = () => {
    setTab(null);
    setTabKiri(null);
  };

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1100px)');
    const ubah = () => setLayarLebar(mq.matches);
    mq.addEventListener('change', ubah);
    return () => mq.removeEventListener('change', ubah);
  }, []);

  // Saat layar menyempit, menu kiri dipindah ke panel tunggal supaya tidak hilang.
  useEffect(() => {
    if (layarLebar || tabKiri === null) return;
    setTab(tabKiri);
    setTabKiri(null);
  }, [layarLebar, tabKiri]);

  const layarPenuhBrowser = () => {
    const el = document.documentElement;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.().catch(() => undefined);
  };

  const laporanTerbuka = sim.laporanTerakhir !== null;
  const adeganTerbuka = (!!sim.adeganLiburan || !!sim.adeganTamat || !!sim.adeganBos) && !laporanTerbuka;
  const jeda = adeganTerbuka || laporanTerbuka || jendela !== null || notifTerbuka || intro !== null || splash !== null || pilihSinkron !== null || teleponTerbuka || miniGame !== null || (sim.tantangan !== null && tantanganSelesai(sim));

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

  type Notifikasi = { id: string; judul: string; ket: string; penting: boolean; label?: string; aksi?: () => void; label2?: string; aksi2?: () => void };
  const notifikasi: Notifikasi[] = [];
  const keMenu = (id: Tab) => () => { keMenuSisi(id); suara.aksi('tab'); };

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
      ket: `Sisa ${sim.deterjen} takaran. Beli 5 takaran ${rupiah(hargaDeterjen(sim))}.`,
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
  if (chatBelumDibaca(sim) > 0) {
    notifikasi.push({
      id: 'chat', penting: false,
      judul: `${chatBelumDibaca(sim)} pesan pelanggan`,
      ket: 'Pelanggan langganan mengirim pesan atau minta cuciannya dijemput. Buka aplikasi Pesan di ponsel.',
      label: 'Buka ponsel', aksi: () => { setNotifTerbuka(false); setTeleponTerbuka(true); },
    });
  }
  for (const p of sim.pesanan.filter((x) => x.status === 'tawaran' && (x.vip || x.sultan))) {
    notifikasi.push({
      id: `istimewa-${p.id}`, penting: true,
      judul: p.vip ? `${p.nama} (${p.vip}) ingin mencuci di tokomu` : `${p.nama} membawa ${p.kain.toLowerCase()}`,
      ket: p.vip ? `Bayaran ${rupiah(p.harga)}, tapi telat sedikit saja reputasi jatuh.` : `Barang senilai ${rupiah(p.sultan!.nilai)}. Pastikan bintang 5 untuk tip besar.`,
      label: 'Lihat antrean', aksi: keMenu('antrean'),
    });
  }
  if (sim.liburan && sim.liburan.hari - hari(sim.menit) === 1) {
    notifikasi.push({
      id: 'liburan-besok', penting: false,
      judul: `Besok liburan ke ${TUJUAN_LIBURAN[sim.liburan.tujuan]?.nama ?? 'tujuan'}`,
      ket: 'Semua cabang tutup sehari. Pesanan yang belum selesai ditunda tanpa denda.',
      label: 'Atur', aksi: keMenu('toko'),
    });
  }
  (sim.jemuran ?? []).forEach((r, i) => {
    if (r.hujanSejak === null || r.pesananId === null) return;
    const p = sim.pesanan.find((x) => x.id === r.pesananId);
    notifikasi.push({
      id: `jemur-${i}`, penting: true,
      judul: `Hujan! Angkat jemuran rak ${i + 1}`,
      ket: `${p ? `${p.kain} ${p.nama}` : 'Cucian'} akan basah setelah ${waktu(r.hujanSejak + MENIT_ANGKAT)} dan pelanggan kecewa.`,
      label: 'Angkat sekarang', aksi: () => beri('klik', aksiAngkatJemuran(sim, i)),
    });
  });
  if (sim.airMati) {
    const biayaAir = Math.round(HARGA_AIR_TANGKI * (sim.indeks ?? 1));
    notifikasi.push({
      id: 'air-mati', penting: true,
      judul: `Air PDAM mati di ${infoLokasi(sim.lokasi).nama}`,
      ket: 'Mesin cuci tidak bisa dipakai sampai air kembali besok pagi. Beli air tangki agar bisa mencuci lagi.',
      label: `Air tangki ${singkat(biayaAir)}`, aksi: () => beri('beli', aksiBeliAirTangki(sim)),
    });
  }
  if (sim.tawaranBeli) {
    const tb = sim.tawaranBeli;
    notifikasi.push({
      id: 'tawaran-beli', penting: false,
      judul: `${tb.nama} ingin membeli cabang ${infoLokasi(tb.lokasi).nama}`,
      ket: `Tawaran ${rupiah(tb.harga)}. Cabang beserta mesin dan stafnya pindah tangan. Tolak untuk tetap memilikinya.`,
      label: 'Jual cabang', aksi: () => { if (window.confirm(`Jual cabang ${infoLokasi(tb.lokasi).nama} seharga ${rupiah(tb.harga)}?`)) beri('beli', aksiJawabTawaranBeli(sim, true)); },
      label2: 'Tolak', aksi2: () => beri('tolak', aksiJawabTawaranBeli(sim, false)),
    });
  }
  if (sim.banjir && cabangDi(sim, sim.banjir.lokasi) >= 0) {
    notifikasi.push({
      id: 'banjir', penting: true,
      judul: `Banjir di ${infoLokasi(sim.banjir.lokasi).nama}`,
      ket: sim.asuransi ? 'Cabangmu di sana tutup hari ini. Kerusakan mesin ditanggung asuransi.' : 'Cabangmu di sana tutup hari ini. Mesin yang terendam perlu diperbaiki.',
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
  for (const k of sim.komplain) {
    notifikasi.push({
      id: `komplain-${k.id}`, penting: true,
      judul: `${k.nama} komplain: ${k.masalah.toLowerCase()}`,
      ket: `Tanggapi dalam ${Math.max(0, k.berlaku - sim.menit)} menit, atau dianggap diabaikan.`,
      label: 'Tanggapi', aksi: keMenu('antrean'),
    });
  }
  if (sim.viral > 0) {
    notifikasi.push({
      id: 'viral', penting: true,
      judul: 'Keluhan viral di media sosial',
      ket: `Pelanggan berkurang ${Math.ceil(sim.viral / 60)} jam lagi. Promosi membantu menutupinya.`,
      label: 'Buka toko', aksi: keMenu('toko'),
    });
  }
  if (sim.tawaranKontrak.length > 0) {
    notifikasi.push({
      id: 'kontrak', penting: false,
      judul: `${sim.tawaranKontrak.length} tawaran kontrak B2B`,
      ket: 'Cucian rutin dari usaha lain. Jawab sebelum berlakunya habis.',
      label: 'Lihat bisnis', aksi: keMenu('bisnis'),
    });
  }
  if (sim.tawaranWaralaba.length > 0) {
    notifikasi.push({
      id: 'waralaba', penting: false,
      judul: 'Ada yang ingin membeli waralaba',
      ket: `${sim.tawaranWaralaba[0].nama} dari ${sim.tawaranWaralaba[0].kota}.`,
      label: 'Lihat bisnis', aksi: keMenu('bisnis'),
    });
  }
  if (misiAktif(sim)?.cek(sim)) {
    notifikasi.push({
      id: 'misi', penting: false,
      judul: `${misiAktif(sim)!.judul} tamat`,
      ket: `Klaim hadiah ${rupiah(misiAktif(sim)!.hadiah)} di menu Bisnis.`,
      label: 'Klaim', aksi: keMenu('bisnis'),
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

  /** Isi satu menu. Dipakai panel kanan dan, di layar lebar, panel kiri. */
  const isiMenu = (tab: Tab) => (
      <>
        {tab === 'antrean' && (
          <>
            <div className="kepala-bagian">
              <h1>Antrean</h1>
              <span className="kecil">{tawaran.length + antrian.length + proses.length + siap.length} pesanan aktif</span>
            </div>

            {sim.komplain.length > 0 && (
              <section className="kartu kartu-komplain">
                <Judul info="Ganti rugi penuh menaikkan reputasi. Minta maaf dengan voucher lebih murah, tapi pelanggan bisa tetap kecewa. Mengabaikan atau membiarkan lewat 3 jam bisa membuat keluhan viral: reputasi turun tajam dan pelanggan berkurang 12 jam.">Komplain pelanggan</Judul>
                {sim.komplain.map((k) => (
                  <div className="baris" key={k.id}>
                    <div className="baris-teks">
                      <strong>{k.nama} · {k.masalah}</strong>
                      <span className="kecil kurang">Tanggapi sebelum {waktu(k.berlaku)} · nilai cucian {rupiah(k.harga)}{k.lokasi !== sim.lokasi ? ` · cabang ${infoLokasi(k.lokasi).nama}` : ''}</span>
                    </div>
                    <div className="tiga-tombol">
                      <button className="tombol-utama kecil" disabled={sim.uang < biayaKomplain(k, 'ganti')} onClick={() => beri('beli', aksiKomplain(sim, k.id, 'ganti'))}>Ganti {singkat(biayaKomplain(k, 'ganti'))}</button>
                      <button className="tombol kecil" disabled={sim.uang < biayaKomplain(k, 'maaf')} onClick={() => beri('klik', aksiKomplain(sim, k.id, 'maaf'))}>Maaf + voucher {singkat(biayaKomplain(k, 'maaf'))}</button>
                      {!k.diperiksa && <button className="tombol kecil" title="Periksa rekaman CCTV. Sekitar seperempat klaim ternyata palsu." disabled={sim.uang < BIAYA_CCTV} onClick={() => beri('klik', aksiKomplain(sim, k.id, 'periksa'))}>CCTV {singkat(BIAYA_CCTV)}</button>}
                      <button className="tombol kecil" onClick={() => beri('tolak', aksiKomplain(sim, k.id, 'abaikan'))}>Abaikan</button>
                    </div>
                  </div>
                ))}
              </section>
            )}

            {tawaran.length > 0 && (
              <section className="kartu">
                <h2>Tawaran baru</h2>
                {tawaran.map((p) => (
                  <div className="baris" key={p.id}>
                    <Ikon nama={p.ikon} />
                    <div className="baris-teks">
                      <strong>{p.nama} · {p.kain} {p.kg} kg</strong>
                      <span className="kecil">Noda {p.noda} · tenggat {waktu(p.tenggat)} · {rupiah(p.harga)}</span>
                      <TagPesanan p={p} menit={sim.menit} malam={sim.shiftMalam} />
              <AksiPesanan sim={sim} p={p} beri={beri} />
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
                        <TagPesanan p={p} menit={sim.menit} malam={sim.shiftMalam} />
                      </div>
                    </div>
                    <AksiPesanan sim={sim} p={p} beri={beri} />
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
                      {p.fase === 0 && p.noda > 0 && !p.digosok && (
                        <button className="tombol kecil" onClick={() => setMiniGame({ jenis: 'gosok', id: p.id })}>Gosok noda</button>
                      )}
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
                  <div className="dua-tombol">
                    {!p.rapi && <button className="tombol kecil" onClick={() => setMiniGame({ jenis: 'lipat', id: p.id })}>Lipat rapi</button>}
                    <button className="tombol-utama kecil" onClick={() => beri('klik', aksiAntar(sim, p.id))}>{p.diantar ? 'Antar' : 'Serahkan'}</button>
                  </div>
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
            {(() => {
              const rusak = mesinRusak(sim, subTabMesin);
              const servis = mesinPerluServis(sim, subTabMesin);
              const naik = mesinBisaNaik(sim, subTabMesin);
              const semuaNaik = mesinBisaNaik(sim);
              if (rusak.length < 2 && servis.length < 2 && naik.length === 0 && semuaNaik.length === 0) return null;
              const biayaRusak = rusak.reduce((t, m) => t + BIAYA_PERBAIKAN * m.level, 0);
              const biayaServisSemua = servis.reduce((t, m) => t + biayaServis(m), 0);
              return (
                <div className="aksi-semua">
                  {rusak.length >= 2 && (
                    <button className="tombol-utama kecil" onClick={() => beri('perbaiki', aksiPerbaikiSemua(sim, subTabMesin))}>
                      Perbaiki semua {rusak.length} {NAMA_MESIN[subTabMesin].toLowerCase()} · {singkat(biayaRusak)}
                    </button>
                  )}
                  {servis.length >= 2 && (
                    <button className="tombol kecil" onClick={() => beri('perbaiki', aksiServisSemua(sim, subTabMesin))}>
                      Servis semua {servis.length} {NAMA_MESIN[subTabMesin].toLowerCase()} · {singkat(biayaServisSemua)}
                    </button>
                  )}
                  {naik.length > 0 && (
                    <button className="tombol kecil" disabled={sim.uang < BIAYA_NAIK_LEVEL} onClick={() => beri('beli', aksiNaikMaksSemua(sim, subTabMesin))}>
                      Maks semua {NAMA_MESIN[subTabMesin].toLowerCase()} · {singkat(biayaNaikMaks(naik))}
                    </button>
                  )}
                  {semuaNaik.length > naik.length && (
                    <button className="tombol kecil" disabled={sim.uang < BIAYA_NAIK_LEVEL} onClick={() => beri('beli', aksiNaikMaksSemua(sim))}>
                      Maks semua mesin · {singkat(biayaNaikMaks(semuaNaik))}
                    </button>
                  )}
                </div>
              );
            })()}
            {subTabMesin === 'kering' && <SeksiJemuran sim={sim} beri={beri} />}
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
                    <span className="kecil">{rupiah(hargaMesin(sim, jenis))}</span>
                  </div>
                  <button
                    className="tombol-utama kecil"
                    onClick={() => beri('beli', aksiBeliMesin(sim, jenis))}
                    disabled={jumlahJenis(sim, jenis) >= kapasitasJenis(sim) || sim.mesin.length >= kapasitasRuangan(sim) || sim.uang < hargaMesin(sim, jenis)}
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
                <div className="baris-teks"><strong>Deterjen 5 takaran</strong><span className={`kecil${sim.deterjen <= BATAS_STOK_DETERJEN ? ' kurang' : ''}`}>Stok {sim.deterjen} · {PEMASOK[sim.pemasok].nama} {rupiah(hargaDeterjen(sim))}{sim.stafKasir > 0 && sim.kasirStok ? ' · kasir pesan otomatis' : ''}</span></div>
                <button className="tombol-utama kecil" onClick={() => beri('beli', aksiBeliDeterjen(sim))}>Beli</button>
              </div>
              <div className="baris">
                <Ikon nama="koin" />
                <div className="baris-teks"><strong>Parfum level {sim.parfum}{sim.parfum >= 3 ? ' (maks)' : ''}</strong><span className="kecil">{sim.parfum >= 3 ? 'Sudah level tertinggi, +24% per pesanan' : `+8% per level · ${rupiah(HARGA_PARFUM)}`}</span></div>
                <button className="tombol-utama kecil" disabled={sim.parfum >= 3} onClick={() => beri('beli', aksiBeliParfum(sim))}>{sim.parfum >= 3 ? 'Maks' : 'Beli'}</button>
              </div>

            </section>
            {(sim.stafLaundry > 0 || sim.stafAntar > 0 || sim.stafKasir > 0) && (
              <section className="kartu">
                <Judul info={`Energi turun saat bekerja dan penuh lagi tiap pagi. Di bawah ${BATAS_LELAH}, staf istirahat dan staf laundry lebih lambat. Kopi menambah energi dan hanya dibayar untuk staf yang energinya belum penuh. Skill naik dari pengalaman dan mempercepat kerja. Tiap staf punya sifat: rajin hemat tenaga, cepat mempercepat mesin, ramah menaikkan bintang, ceroboh memicu komplain. Pelatihan ${rupiah(BIAYA_LATIH)} mengubah ceroboh jadi biasa, biasa jadi rajin.`}>Tim</Judul>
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
                          <div className="daftar-staf">
                            {(sim.sifat[r] ?? []).map((sf, i) => (
                              <div className="staf-satu" key={i}>
                                <span className={`tag-sifat ${sf}`} title={KET_SIFAT[sf]}>{NAMA_PERAN[r]} {i + 1} · {NAMA_SIFAT[sf]}</span>
                                {(sf === 'ceroboh' || sf === 'biasa') && (
                                  <button className="tombol mini" disabled={sim.uang < BIAYA_LATIH} onClick={() => beri('beli', aksiLatihStaf(sim, r, i))}>Latih {singkat(BIAYA_LATIH)}</button>
                                )}
                                <button className="tombol mini" onClick={() => { if (window.confirm(`Berhentikan ${NAMA_PERAN[r].toLowerCase()} ${i + 1}? Pesangon ${rupiah(GAJI_HARIAN)}.`)) beri('tolak', aksiBerhentikan(sim, r, i)); }}>Berhentikan</button>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                <div className="dua-tombol">
                  <button className="tombol-utama kecil" disabled={stafPerluKopi(sim).jumlah === 0} onClick={() => beri('kopi', aksiKopi(sim))}>
                    {stafPerluKopi(sim).jumlah === 0 ? 'Semua staf segar' : `Kopi untuk ${stafPerluKopi(sim).jumlah} staf ${singkat(HARGA_KOPI * stafPerluKopi(sim).jumlah)}`}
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
              <Judul info={`Rekrut ${rupiah(hargaRekrut(sim))} per orang, gaji ${rupiah(Math.round(GAJI_HARIAN * infoKota(kotaDari(sim.lokasi)).faktor))} per hari dibayar saat tutup. Satu staf laundry mengurus ${MESIN_PER_STAF} mesin sekaligus. Batas staf naik seiring level ruangan. Bila staf cukup, pemilik bisa santai.`}>Rekrut staf</Judul>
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
                    <button className="tombol-utama kecil" disabled={ada >= maks || sim.uang < hargaRekrut(sim)} onClick={() => beri('beli', aksiRekrut(sim, peran))}>
                      {ada >= maks ? 'Penuh' : `Rekrut ${singkat(hargaRekrut(sim))}`}
                    </button>
                  </div>
                );
              })}
            </section>
            <SeksiProduksi sim={sim} beri={beri} />
            <SeksiSemangat sim={sim} beri={beri} />
            <SeksiLiburan sim={sim} beri={beri} />
            <SeksiOperasional sim={sim} beri={beri} />
            <SeksiToko sim={sim} beri={beri} />
            <section className="kartu">
              <Judul info="Beli bangunan baru untuk membuka cabang. Tiap cabang punya mesin, ruangan, staf, dan dekorasi sendiri, sedangkan uang, reputasi, dan level dipakai bersama. Cabang yang tidak sedang dibuka tetap berjalan bila stafnya cukup.">Cabang</Judul>
              <button className="tombol lebar" onClick={() => bukaKota(true)}><IkonUI nama="peta" /> Lihat peta kota</button>
              {LOKASI.filter((l) => kotaTerbuka(sim, l.kota)).map((l, i, semua) => {
                const indeks = cabangDi(sim, l.id);
                const punya = indeks >= 0;
                const c = punya ? daftarCabang(sim)[indeks] : null;
                const aktif = indeks === sim.cabangAktif;
                const terkunci = level(sim) < l.minLevel;
                return (
                  <Fragment key={l.id}>
                  {(i === 0 || semua[i - 1].kota !== l.kota) && <h3 className="sub-judul">{infoKota(l.kota).nama}</h3>}
                  <div className="baris">
                    <div className="baris-teks">
                      <strong>{l.nama}{aktif ? ' · di sini' : ''}</strong>
                      <span className="kecil">
                        {c
                          ? `${c.mesin.length} mesin · ${c.stafLaundry + c.stafAntar + c.stafKasir} staf · ${c.pesanan.filter((p) => ['antrian', 'proses', 'siap'].includes(p.status)).length} pesanan`
                          : terkunci ? `Butuh level ${l.minLevel} · ${l.ket}` : l.ket}
                      </span>
                    </div>
                    {punya && !aktif && kotaDari(l.id) !== kotaDari(sim.lokasi) ? (
                      <PilihModa sim={sim} indeks={indeks} beri={beri} />
                    ) : punya ? (
                      <button className="tombol kecil" disabled={aktif} onClick={() => beri('tab', aksiPindahCabang(sim, indeks))}>{aktif ? 'Aktif' : 'Kunjungi'}</button>
                    ) : (
                      <button className="tombol-utama kecil" disabled={terkunci || sim.uang < l.harga + IZIN_CABANG} onClick={() => beri('beli', aksiBeliCabang(sim, l.id))}>
                        Beli {singkat(l.harga + IZIN_CABANG)}
                      </button>
                    )}
                  </div>
                  </Fragment>
                );
              })}
            </section>
            <SeksiKotaBaru sim={sim} beri={beri} lihat={lihatKota} />
          </>
        )}

        {tab === 'bisnis' && (() => {
          const m = misiAktif(sim);
          const efekHarga = Math.round((faktorHarga(sim) - 1) * 100);
          return (
          <>
            <div className="kepala-bagian">
              <h1>Bisnis</h1>
              <span className="kecil">Level {level(sim)} · {sim.cabang.length} cabang</span>
            </div>

            <section className="kartu kartu-cerita">
              <Judul info="Cerita usaha laundry-mu, bab demi bab. Tiap bab punya tujuan dan hadiah. Klaim hadiah untuk membuka bab berikutnya.">Cerita</Judul>
              {m ? (
                <>
                  <span className="label">Bab {sim.misi + 1} dari {MISI.length}</span>
                  <strong className="judul-bab">{m.judul}</strong>
                  <p className="ket">{m.teks}</p>
                  <div className="bar xp"><span style={{ width: `${(sim.misi / MISI.length) * 100}%` }} /></div>
                  <button className="tombol-utama lebar" disabled={!m.cek(sim)} onClick={() => beri('beli', aksiKlaimMisi(sim))}>
                    {m.cek(sim) ? `Tamatkan bab · ambil ${singkat(m.hadiah)}` : `Hadiah ${singkat(m.hadiah)} setelah tujuan tercapai`}
                  </button>
                </>
              ) : (
                <p className="ket">Semua {MISI.length} bab tamat. Kamu raja laundry kota!</p>
              )}
            </section>

            <section className="kartu">
              <Judul info={`Usaha lain mengirim cucian tiap pagi dengan harga per kg tetap dan batas jam selesai. Telat kena denda; ${MAKS_PERINGATAN} kali telat kontrak diputus dan reputasi -5. Tuntas tanpa telat dapat bonus dua kali nilai kiriman harian. Tawaran datang mulai level ${LEVEL_KONTRAK}. Maksimal ${maksKontrak(sim)} kontrak, bertambah dengan jumlah cabang.`}>Kontrak B2B</Judul>
              {sim.kontrak.length === 0 && sim.tawaranKontrak.length === 0 && (
                <p className="ket">{level(sim) < LEVEL_KONTRAK ? `Tawaran kontrak datang mulai level ${LEVEL_KONTRAK}.` : 'Belum ada tawaran. Tawaran datang di pagi hari.'}</p>
              )}
              {sim.tawaranKontrak.map((k) => (
                <div className="kartu-kecil" key={k.id}>
                  <div className="baris">
                    <Ikon nama={k.ikon} />
                    <div className="baris-teks">
                      <strong>{k.nama}</strong>
                      <span className="kecil">{k.kain} {k.kg} kg/hari · {rupiah(k.perKg)}/kg · {k.hari} hari · cabang {infoLokasi(k.lokasi).nama}</span>
                      <span className="kecil">Selesai sebelum {waktu(k.jam)} · denda telat {singkat(k.denda)} · bonus tuntas {singkat(bonusKontrak(k))}</span>
                    </div>
                  </div>
                  <div className="dua-tombol">
                    <button className="tombol-utama kecil" disabled={sim.kontrak.length >= maksKontrak(sim)} onClick={() => beri('terima', aksiTerimaKontrak(sim, k.id))}>Tanda tangan</button>
                    <button className="tombol kecil" onClick={() => beri('tolak', aksiTolakKontrak(sim, k.id))}>Tolak</button>
                  </div>
                </div>
              ))}
              {sim.kontrak.map((k) => (
                <div className="baris" key={k.id}>
                  <Ikon nama={k.ikon} />
                  <div className="baris-teks">
                    <strong>{k.nama} · sisa {k.sisaHari} hari</strong>
                    <span className="kecil">{k.kg} kg/hari ke {infoLokasi(k.lokasi).nama} · selesai sebelum {waktu(k.jam)} · {rupiah(k.kg * k.perKg)}/hari</span>
                    <span className={`kecil${k.peringatan > 0 ? ' kurang' : ''}`}>{k.peringatan > 0 ? `Peringatan ${k.peringatan}/${MAKS_PERINGATAN}` : `Tanpa telat, bonus ${singkat(bonusKontrak(k))}`}</span>
                  </div>
                </div>
              ))}
            </section>

            <section className="kartu">
              <Judul info="Harga lebih mahal: tiap pesanan lebih menguntungkan, tapi pelanggan lebih sedikit. Makin tinggi reputasi, pelanggan makin rela membayar mahal. Harga 90% ke bawah juga membuat laundry saingan lebih cepat bangkrut.">Daftar harga</Judul>
              <div className="harga-atur">
                <strong className="angka-harga">{sim.hargaPersen}%</strong>
                <span className={`kecil ${efekHarga >= 0 ? 'uang-masuk' : 'uang-keluar'}`}>Pelanggan {efekHarga >= 0 ? '+' : ''}{efekHarga}%</span>
              </div>
              <input
                className="geser-harga" type="range" min={HARGA_MIN} max={HARGA_MAKS} step={5} value={sim.hargaPersen}
                aria-label="Harga dalam persen dari harga dasar"
                onChange={(e) => { const v = Number(e.target.value); setSim((s) => aksiAturHarga(s, v).state); }}
              />
              <div className="skala-harga kecil"><span>Murah {HARGA_MIN}%</span><span>Normal 100%</span><span>Mahal {HARGA_MAKS}%</span></div>
              <p className="kecil">Berlaku untuk pelanggan baru. Contoh kaos 4 kg: {rupiah(Math.round((4 * 45000 * sim.hargaPersen) / 100 / 1000) * 1000)}.</p>
            </section>

            <section className="kartu">
              <Judul info="Deterjen dibeli 5 takaran sekaligus. Mutunya menentukan lama cuci noda, bintang ulasan, dan peluang komplain.">Pemasok deterjen</Judul>
              {(Object.keys(PEMASOK) as Pemasok[]).map((id) => {
                const ps = PEMASOK[id];
                const aktif = sim.pemasok === id;
                return (
                  <div className={`baris pilihan${aktif ? ' aktif' : ''}`} key={id}>
                    <Ikon nama="deterjen" />
                    <div className="baris-teks">
                      <strong>{ps.nama} · {singkat(ps.harga)}</strong>
                      <span className="kecil">{ps.ket}</span>
                    </div>
                    <button className={aktif ? 'tombol kecil' : 'tombol-utama kecil'} disabled={aktif} onClick={() => beri('klik', aksiAturPemasok(sim, id))}>{aktif ? 'Dipakai' : 'Pakai'}</button>
                  </div>
                );
              })}
            </section>

            <section className="kartu">
              <Judul info={`Alat khusus membuka layanan baru di cabang ini: tiap alat mendatangkan pelanggan dengan cucian berharga tinggi (sekitar ${Math.round(0.1 * 100)}% pelanggan). Alat dibeli per cabang.`}>Layanan · {infoLokasi(sim.lokasi).nama}</Judul>
              {LAYANAN.map((l) => {
                const punya = sim.alat.includes(l.id);
                const terkunci = level(sim) < l.minLevel;
                return (
                  <div className="baris" key={l.id}>
                    <Ikon nama={l.item.ikon} />
                    <div className="baris-teks">
                      <strong>{l.nama}{punya ? ' · aktif' : ''}</strong>
                      <span className="kecil">{terkunci ? `Terbuka di level ${l.minLevel} · ` : ''}{l.ket} {rupiah(l.item.perKg)}/kg.</span>
                    </div>
                    <button className="tombol-utama kecil" disabled={punya || terkunci || sim.uang < l.harga} onClick={() => beri('beli', aksiBeliAlat(sim, l.id))}>
                      {punya ? 'Terpasang' : terkunci ? `Level ${l.minLevel}` : `${l.alat} ${singkat(l.harga)}`}
                    </button>
                  </div>
                );
              })}
            </section>

            <section className="kartu">
              <Judul info="Laundry saingan buka di lahan kosong dan merebut pelanggan cabang dalam 2 blok (separuh pengaruh sampai 4 blok). Promosi mengurangi pengaruhnya separuh. Saingan melemah tiap hari, lebih cepat bila reputasimu 70 ke atas, ada promosi hari itu, atau hargamu 90% ke bawah. Atau ambil alih tokonya.">Saingan</Judul>
              {sim.saingan.length === 0 ? (
                <p className="ket">Belum ada laundry saingan di kota.</p>
              ) : sim.saingan.map((r) => (
                <div className="baris" key={r.lokasi}>
                  <div className="baris-teks">
                    <strong>{r.nama} · {infoLokasi(r.lokasi).nama}</strong>
                    <span className="kecil">Bertahan ±{r.tahan} hari · rebut {Math.round((1 - r.kuat) * 100)}% pelanggan cabang dekat</span>
                  </div>
                  <button className="tombol kecil" onClick={() => bukaKota(true, r.lokasi)}>Lihat di peta</button>
                </div>
              ))}
              {faktorSaingan(sim) < 1 && <p className="kecil kurang">Cabang ini kehilangan {Math.round((1 - faktorSaingan(sim)) * 100)}% pelanggan karena saingan.</p>}
            </section>

            <section className="kartu">
              <Judul info={`Mitra di kota lain membeli lisensi merekmu: biaya lisensi dibayar di muka, lalu royalti tiap hari selama 30 hari. Royalti mengikuti reputasi; reputasi di bawah 45 tiga hari berturut-turut membuat mitra mundur. Syarat: level ${LEVEL_WARALABA}, 3 cabang, reputasi 70. Maksimal ${MAKS_WARALABA} mitra.`}>Waralaba</Judul>
              {!syaratWaralaba(sim) && sim.waralaba.length === 0 && (
                <p className="ket">Terbuka di level {LEVEL_WARALABA} dengan 3 cabang dan reputasi 70. Sekarang level {level(sim)}, {sim.cabang.length} cabang, reputasi {Math.round(sim.reputasi)}.</p>
              )}
              {syaratWaralaba(sim) && sim.waralaba.length === 0 && sim.tawaranWaralaba.length === 0 && <p className="ket">Syarat terpenuhi. Calon mitra datang di pagi hari.</p>}
              {sim.tawaranWaralaba.map((w) => (
                <div className="kartu-kecil" key={w.id}>
                  <div className="baris-teks">
                    <strong>{w.nama} dari {w.kota}</strong>
                    <span className="kecil">Lisensi {rupiah(w.biaya)} · royalti {singkat(w.royalti)}/hari (sekarang {singkat(royaltiHariIni(sim, w))}) · {w.hari} hari</span>
                  </div>
                  <div className="dua-tombol">
                    <button className="tombol-utama kecil" onClick={() => beri('beli', aksiTerimaWaralaba(sim, w.id))}>Jual lisensi</button>
                    <button className="tombol kecil" onClick={() => beri('tolak', aksiTolakWaralaba(sim, w.id))}>Tolak</button>
                  </div>
                </div>
              ))}
              {sim.waralaba.map((w) => (
                <div className="baris" key={w.id}>
                  <div className="baris-teks">
                    <strong>{sim.profil.laundry} {w.kota}</strong>
                    <span className="kecil">{w.nama} · sisa {w.sisaHari} hari · royalti {singkat(royaltiHariIni(sim, w))}/hari · total {singkat(w.dibayar)}</span>
                    {w.kecewa > 0 && <span className="kecil kurang">Mitra kecewa dengan reputasi ({w.kecewa}/3)</span>}
                  </div>
                </div>
              ))}
            </section>
            <SeksiBisnis sim={sim} beri={beri} />
            <SeksiKota sim={sim} beri={beri} bukaPeta={() => bukaKota(true)} />
          </>
          );
        })()}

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
              <Judul info="Pemasukan, pesanan selesai, dan keterlambatan tiap cabang. Angka hari ini direset saat tutup. Gaji dihitung dari jumlah staf cabang itu.">Kinerja per cabang</Judul>
              <table className="tabel-cabang">
                <thead><tr><th>Cabang</th><th>Masuk hari ini</th><th>Total masuk</th><th>Selesai</th><th>Telat</th><th>Gaji/hari</th></tr></thead>
                <tbody>
                  {daftarCabang(sim).map((c, i) => {
                    const st = c.stat;
                    const staf = c.stafLaundry + c.stafAntar + (c.stafKasir ?? 0);
                    return (
                      <tr key={c.lokasi} className={i === sim.cabangAktif ? 'aktif' : ''}>
                        <td>{infoLokasi(c.lokasi).nama}</td>
                        <td className="uang-masuk">{singkat(st?.masukHari ?? 0)}</td>
                        <td>{singkat(st?.masukTotal ?? 0)}</td>
                        <td>{st?.selesaiHari ?? 0} / {st?.selesaiTotal ?? 0}</td>
                        <td className={(st?.telatHari ?? 0) > 0 ? 'uang-keluar' : ''}>{st?.telatHari ?? 0} / {st?.telatTotal ?? 0}</td>
                        <td>{singkat(staf * GAJI_HARIAN)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <p className="kecil">Angka selesai dan telat: hari ini / total.</p>
              {sim.waralaba.length > 0 && (
                <p className="kecil">Royalti waralaba hari ini sekitar {rupiah(sim.waralaba.reduce((t, w) => t + royaltiHariIni(sim, w), 0))}, masuk saat tutup.</p>
              )}
            </section>
            <SeksiKeuangan sim={sim} />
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
              <Judul info={`Muncul otomatis saat toko tutup jam ${jamTutup(sim)}.`}>Laporan harian</Judul>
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
                      ['Gaji staf', l.gaji - (l.thr ?? 0)],
                    ...(l.thr ? [['THR Lebaran', l.thr]] : []),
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
                    <ReplayHari jejak={l.jejak} wawasan={l.wawasan} />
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
              <Judul info="Pelanggan langganan dengan cerita masing-masing. Mereka muncul sesekali mulai level 2. Layani dengan baik agar ceritanya berlanjut; bintang 1–2 membuat mereka tidak kembali.">Pelanggan unik</Judul>
              {TOKOH.map((t) => {
                const k = sim.tokohKunjungan[t.id] ?? 0;
                const pergi = k < 0;
                const bab = Math.min(Math.max(k, 0), t.cerita.length);
                return (
                  <div className={`baris tokoh${pergi ? ' pergi' : ''}`} key={t.id}>
                    <div className="baris-teks">
                      <strong>{t.nama} {k === 0 ? '· belum pernah datang' : pergi ? '· kecewa, tidak kembali' : `· ${bab}/${t.cerita.length} cerita`}</strong>
                      <span className="kecil">{t.ket}</span>
                      {bab > 0 && !pergi && <span className="kecil cerita-tokoh">“{t.cerita[bab - 1]}”</span>}
                      {t.id === 'arif' && sim.piutang > 0 && <span className="kecil kurang">Masih berutang {rupiah(sim.piutang)}</span>}
                    </div>
                  </div>
                );
              })}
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
      </>
  );

  return (
    <div className={`layar-game${sim.cabang.length > 1 ? ' ada-cabang' : ''}`}>
      <div className="panggung3d" ref={wadah} aria-label={modeKota ? 'Peta kota tiga dimensi' : 'Adegan laundry tiga dimensi'} />

      <header className="hud-game">
        <div className="hud-baris">
          <button className="tombol-avatar" onClick={() => bukaJendela('profil')} aria-label="Profil pemain">
            <span className="avatar" style={{ background: warnaCss(karakterDari(sim.profil.karakter).gaya.baju) }}>{(sim.profil.nama.trim()[0] ?? 'P').toUpperCase()}</span>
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
          {(() => {
            const kal = kalender(hari(sim.menit));
            return (
              <>
                <span className="chip" title={`Tanggal ${kal.tanggal} dari 30. Tanggal 1–14 kemarau, 15–30 musim hujan.`}>{kal.musim === 'hujan' ? 'Musim hujan' : 'Kemarau'} · tgl {kal.tanggal}</span>
                {kal.besar && <span className={`chip hari-besar${kal.besar.ramai < 1 ? ' sepi' : ''}`} title={kal.besar.ket}>{kal.besar.nama}</span>}
              </>
            );
          })()}
          {sim.acaraKawasan && (() => {
            const a = infoAcaraKawasan(sim.acaraKawasan.id);
            if (!a) return null;
            return (
              <button className={`chip chip-kawasan${a.lokasi === sim.lokasi ? ' di-sini' : ''}`} title={`${a.ket} Pelanggan di ${infoLokasi(a.lokasi).nama} ×${a.ramai.toLocaleString('id-ID')}.`} onClick={() => bukaKota(true, a.lokasi)}>
                {a.nama}
              </button>
            );
          })()}
          {sim.banjir && <span className="chip acara" title={`Banjir di ${infoLokasi(sim.banjir.lokasi).nama} hari ini.`}>Banjir · {infoLokasi(sim.banjir.lokasi).nama}</span>}
          {pasarMalamAktif(sim.menit) && dekatFasilitas(sim.lokasi, 'pasar-malam') && <span className="chip acara" title="Pasar malam di dekat cabang ini: pelanggan lebih ramai.">Pasar malam</span>}
          {sim.renovasi && sim.renovasi.lokasi === sim.lokasi && sim.menit < sim.renovasi.sampai && <span className="chip acara" title="Kawasan ini sedang ditata ulang: pelanggan sepi sementara.">Kawasan ditata</span>}
          {sim.eventMusim && sim.eventMusim !== 'natal' && EVENT_MUSIM[sim.eventMusim] && <span className="chip natal" title={EVENT_MUSIM[sim.eventMusim].ket}>{EVENT_MUSIM[sim.eventMusim].nama}</span>}
          {sim.realityShow && <span className="chip natal" title="Kru TV sedang syuting. Ulasan bagus menaikkan rating, telat menurunkannya.">● Syuting reality show · rating {Math.round(sim.realityShow.rating)}</span>}
          {(sim.tenar ?? 0) > 0 && <span className="chip viral" title="Tokomu tenar setelah reality show: pelanggan lebih ramai.">Tenar · {Math.ceil(sim.tenar / 60)} jam</span>}
          {sim.liburan && <span className="chip acara" title={`Semua cabang tutup hari ${sim.liburan.hari} untuk liburan ke ${TUJUAN_LIBURAN[sim.liburan.tujuan]?.nama}.`}>Liburan H-{sim.liburan.hari - hari(sim.menit)}</span>}
          {natal && <span className="chip natal" title="Hiasan Natal bisa dimatikan di Pengaturan.">Selamat Natal</span>}
          {sim.airMati && <span className="chip acara" title="Air PDAM mati. Beli air tangki di notifikasi.">Air mati</span>}
          {sim.mogok && <span className="chip acara">Mogok · {NAMA_PERAN[sim.mogok].toLowerCase()}</span>}
          {sim.shiftMalam && <span className="chip acara">Buka s.d. 24.00</span>}
          {sim.viral > 0 && <span className="chip viral">Viral · {Math.ceil(sim.viral / 60)} jam</span>}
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
        </div>
      </header>

      <div className="tombol-samping">
        {!modeKota && (
          <button className={`tombol-bulat${kendali ? ' aktif' : ''}`} onClick={() => { suara.aksi('tab'); setKendali((x) => !x); }} aria-pressed={kendali} aria-label="Main langsung sebagai pemilik" title="Main langsung: gerakkan pemilik (WASD/joystick, spasi untuk aksi)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2.5" y="7" width="19" height="11" rx="5.5" /><path d="M7.5 10.5v4M5.5 12.5h4M15.5 11.5h.01M18 13.5h.01" /></svg>
          </button>
        )}
        <button className="tombol-bulat" onClick={() => (modeKota ? peta.current?.resetKamera() : panggung.current?.resetKamera())} aria-label="Kembalikan kamera" title="Kembalikan kamera">
          <IkonUI nama="kamera" />
        </button>
        {modeKota ? (
          <Info label="Cara memakai peta">
            Seret untuk menggeser kota, klik kanan atau dua jari untuk memutar, gulir atau cubit untuk zoom. Ketuk lahan berpapan DIJUAL untuk membeli dan membuka cabang, atau ketuk gedung laundry milikmu untuk masuk. Permainan tetap berjalan selama peta dibuka.
          </Info>
        ) : (
          <Info label="Cara bermain">
            Seret untuk memutar, cubit atau gulir untuk memperbesar, dua jari untuk menggeser. Klik mesin, pelanggan, atau keranjang untuk aksinya. Buka {JAM_BUKA} sampai {jamTutup(sim)}, 1 detik = 1 menit.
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
              {n.aksi2 && <button className="tombol kecil" onClick={() => { n.aksi2!(); setNotifTerbuka(false); }}>{n.label2}</button>}
            </div>
          ))}
        </section>
      )}

      {pesan && <div className="toast" role="status">{pesan}</div>}

      {tabKiri !== null && (
        <main className="panel-menu sisi-kiri" aria-label={`Menu ${NAMA_MENU[tabKiri]}`}>
          <button className="tutup-menu" onClick={() => setTabKiri(null)} aria-label="Tutup menu"><IkonUI nama="tutup" /></button>
          {isiMenu(tabKiri)}
        </main>
      )}
      {tab !== null && (
        <main className="panel-menu" aria-label={`Menu ${NAMA_MENU[tab]}`}>
          <button className="tutup-menu" onClick={() => setTab(null)} aria-label="Tutup menu"><IkonUI nama="tutup" /></button>
          {isiMenu(tab)}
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
              <TagPesanan p={p} menit={sim.menit} malam={sim.shiftMalam} />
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

      {sim.laporanTerakhir && !(sim.tantangan && tantanganSelesai(sim)) && (() => {
        const l = sim.laporanTerakhir!;
        return (
          <>
            <div className="tirai" />
            <section className="panel-mesin laporan-popup" aria-label="Laporan keuangan harian">
              <p className="label">Tutup jam {jamTutup(sim)} · hari {l.hari}</p>
              <h2>Laporan keuangan</h2>
              <div className="laporan-struk">
                <div className="struk-bagian">
                  <div className="struk-judul">Pemasukan</div>
                  <div className="struk-baris utama">
                    <span>Pendapatan laundry</span>
                    <strong className="uang-masuk">+{rupiah(l.pemasukan - (l.royalti ?? 0))}</strong>
                  </div>
                  {(l.royalti ?? 0) > 0 && (
                    <div className="struk-baris">
                      <span>Royalti waralaba</span>
                      <strong className="uang-masuk">+{rupiah(l.royalti!)}</strong>
                    </div>
                  )}
                  <p className="struk-catatan">{l.selesai} pesanan selesai · {l.telat} telat{l.bintang != null ? ` · ulasan ${bintangTeks(l.bintang)} ${l.bintang.toFixed(1).replace('.', ',')}` : ''}</p>
                </div>
                <div className="struk-bagian">
                  <div className="struk-judul">Pengeluaran</div>
                  {([
                    ['Listrik', l.listrik],
                    ['Air', l.air],
                    ['Sewa', l.sewa],
                    ['Gaji staf', l.gaji - (l.thr ?? 0)],
                    ...(l.thr ? [['THR Lebaran', l.thr]] : []),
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
              {(l.perCabang?.length ?? 0) > 1 && (
                <table className="tabel-cabang">
                  <thead><tr><th>Cabang</th><th>Masuk</th><th>Selesai</th><th>Telat</th><th>Staf</th></tr></thead>
                  <tbody>
                    {l.perCabang!.map((c) => (
                      <tr key={c.lokasi}><td>{infoLokasi(c.lokasi).nama}</td><td>{singkat(c.masuk)}</td><td>{c.selesai}</td><td>{c.telat}</td><td>{c.staf}</td></tr>
                    ))}
                  </tbody>
                </table>
              )}
              {l.reality && (
                <p className={`target-laporan${l.reality.rating >= 70 ? ' tercapai' : ''}`}>Reality show tayang dengan rating {l.reality.rating}. {l.reality.hasil}</p>
              )}
              {(l.jejak?.length ?? 0) > 0 && (
                <details className="replay-buka" open>
                  <summary>Replay hari</summary>
                  <ReplayHari jejak={l.jejak} wawasan={l.wawasan} />
                </details>
              )}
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

      {adeganTerbuka && splash === null && !sim.adeganLiburan && sim.adeganTamat && (
        <AdeganTamat
          d={{ gaya: karakterDari(sim.profil.karakter).gaya, nama: sim.profil.nama || 'Pemilik', laundry: sim.profil.laundry || 'Laundry', cabang: sim.cabang.length, hari: hari(sim.menit) }}
          onSelesai={() => beri('pagi', aksiSelesaiAdeganTamat(sim))}
        />
      )}

      {sim.perjalanan && !adeganTerbuka && splash === null && <LayarPerjalanan sim={sim} />}

      {kendali && !modeKota && !jeda && tab === null && tabKiri === null && (
        <Joystick
          onGerak={(x, y) => panggung.current?.setMasukan(x, y)}
          onAksi={() => { if (!panggung.current?.aksiTerdekat()) kabar('Dekati mesin, keranjang, atau pelanggan dulu.', 2000); }}
        />
      )}

      {adeganTerbuka && splash === null && !sim.adeganLiburan && !sim.adeganTamat && sim.adeganBos && (
        <AdeganBos
          kalah={sim.adeganBos === 'kalah'}
          gaya={karakterDari(sim.profil.karakter).gaya}
          nama={sim.profil.nama || 'kamu'}
          onSelesai={(rekrut) => beri(rekrut ? 'beli' : 'klik', aksiSelesaiAdeganBos(sim, rekrut))}
        />
      )}

      {adeganTerbuka && splash === null && sim.adeganLiburan && (() => {
        const a = sim.adeganLiburan!;
        const tj = TUJUAN_LIBURAN[a.tujuan] ?? TUJUAN_LIBURAN.kampung;
        return (
          <AdeganLiburan
            d={{ gaya: karakterDari(sim.profil.karakter).gaya, laundry: sim.profil.laundry || 'Laundry', hari: a.hari, tujuan: a.tujuan, namaTujuan: tj.nama, kendaraan: tj.kendaraan, staf: a.staf, semangat: a.semangat }}
            onSelesai={() => beri('pagi', aksiSelesaiAdeganLiburan(sim))}
          />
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
              <span className="avatar besar" style={{ background: warnaCss(karakterDari(sim.profil.karakter).gaya.baju) }}>{(sim.profil.nama.trim()[0] ?? 'P').toUpperCase()}</span>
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
              <div className="dua-tombol">
                <button className="tombol kecil" onClick={() => setUbahProfil(true)}>Ubah nama</button>
                <button className="tombol kecil" onClick={() => { setJendela(null); setIntro({ awal: 0, ganti: true }); }}>Ganti karakter</button>
              </div>
            )}
            <div className="ringkasan profil-statistik">
              <div><span className="label">Hari</span><strong>{hari(sim.menit)}</strong></div>
              <div><span className="label">Selesai</span><strong>{sim.selesai}</strong></div>
              <div><span className="label">Telat</span><strong>{sim.telat}</strong></div>
              <div><span className="label">Reputasi</span><strong>{Math.round(sim.reputasi)}</strong></div>
              <div><span className="label">Ulasan</span><strong>{rataBintang(sim) === null ? '-' : rataBintang(sim)!.toFixed(1).replace('.', ',')}</strong></div>
              <div><span className="label">Pelanggan tetap</span><strong>{sim.langganan.length}</strong></div>
            </div>
            <JudulPribadi />
            <SeksiPribadi sim={sim} beri={beri} />
            <h3 className="sub-judul">Pencapaian {sim.lencanaDiambil.length}/{LENCANA.length}</h3>
            <div className="grid-lencana">
              {urutanLencana(sim).map((l) => {
                const tercapai = l.cek(sim);
                const diambil = sim.lencanaDiambil.includes(l.id);
                const siap = tercapai && !diambil;
                return (
                  <div className={`ubin-lencana${siap ? ' siap' : ''}${diambil ? ' diambil' : ''}${!tercapai ? ' terkunci' : ''}`} key={l.id} title={l.nama}>
                    <span className="ikon-lencana"><IkonLencana nama={l.ikon} />{diambil && <span className="centang" aria-label="Sudah diklaim">✓</span>}</span>
                    <span className="nama-lencana">{l.nama}</span>
                    {siap && <button className="tombol-utama kecil" onClick={() => beri('hadiah', aksiKlaimLencana(sim, l.id))}>Klaim</button>}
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
            <h3 className="sub-judul">Notifikasi</h3>
            <div className="baris-setelan">
              <span>Notifikasi perangkat<span className="kecil blok">Mesin selesai, komplain, pesan pelanggan, banjir, dan toko tutup saat game di latar.</span></span>
              <button className={`sakelar${notifPerangkat ? ' nyala' : ''}`} role="switch" aria-checked={notifPerangkat} aria-label="Notifikasi perangkat" disabled={!notifikasiDidukung()} onClick={() => { void nyalakanNotifikasi(!notifPerangkat).then((ok) => { setNotifPerangkat(ok); if (!ok && !notifPerangkat) kabar('Izin notifikasi ditolak browser.'); }); }}><span /></button>
            </div>
            {(masaNatal() || eventMusimHariIni()) && (
              <div className="baris-setelan">
                <span>Hiasan dan musik musiman<span className="kecil blok">Natal, Tahun Baru, Imlek, dan Halloween mengikuti tanggal perangkat.</span></span>
                <button className={`sakelar${natal ? ' nyala' : ''}`} role="switch" aria-checked={natal} aria-label="Hiasan dan musik Natal" onClick={() => { const b = !natal; aturHiasanNatal(b); setNatal(b); }}><span /></button>
              </div>
            )}
            <h3 className="sub-judul">Tingkat kesulitan</h3>
            <div className="pilih-mesin">
              {(Object.keys(KESULITAN) as Array<keyof typeof KESULITAN>).map((k) => (
                <button key={k} className={`tombol kecil${(sim.kesulitan ?? 'normal') === k ? ' aktif' : ''}`} aria-pressed={(sim.kesulitan ?? 'normal') === k} disabled={!!sim.tantangan} title={KESULITAN[k].ket} onClick={() => beri('klik', aksiAturKesulitan(sim, k))}>{KESULITAN[k].nama}</button>
              ))}
            </div>
            <p className="kecil">{sim.tantangan ? 'Tantangan mingguan selalu memakai tingkat Normal.' : KESULITAN[sim.kesulitan ?? 'normal'].ket}</p>
            <h3 className="sub-judul">Tampilan</h3>
            <div className="baris-setelan">
              <span>Kamera</span>
              <button className="tombol kecil" onClick={() => { panggung.current?.resetKamera(); bukaJendela(null); }}>Kembalikan</button>
            </div>
            <div className="baris-setelan">
              <span>Layar penuh</span>
              <button className="tombol kecil" onClick={() => { layarPenuhBrowser(); bukaJendela(null); }}>Ganti</button>
            </div>
            <h3 className="sub-judul">Bahasa</h3>
            <div className="pilih-mesin">
              <button className={`tombol kecil${bahasaAktif() === 'id' ? ' aktif' : ''}`} aria-pressed={bahasaAktif() === 'id'} onClick={() => { if (bahasaAktif() !== 'id') { simpanSekarang(); aturBahasa('id'); } }}>Bahasa Indonesia</button>
              <button className={`tombol kecil${bahasaAktif() === 'en' ? ' aktif' : ''}`} aria-pressed={bahasaAktif() === 'en'} onClick={() => { if (bahasaAktif() !== 'en') { simpanSekarang(); aturBahasa('en'); } }}>English</button>
            </div>
            <p className="kecil">{bahasaAktif() === 'en' ? 'Menus and buttons are in English. Story, log and customer messages stay in Indonesian.' : 'Bahasa Inggris menerjemahkan menu dan tombol. Cerita, catatan, dan pesan pelanggan tetap berbahasa Indonesia.'}</p>
            <h3 className="sub-judul">Aksesibilitas</h3>
            <div className="baris-setelan">
              <span>Ukuran teks</span>
              <div className="pilih-mesin">
                {(Object.keys(SKALA_TEKS) as UkuranTeks[]).map((u) => (
                  <button key={u} className={`tombol kecil${akses.teks === u ? ' aktif' : ''}`} aria-pressed={akses.teks === u} onClick={() => ubahAkses({ teks: u })}>{SKALA_TEKS[u].nama}</button>
                ))}
              </div>
            </div>
            <div className="baris-setelan">
              <span>Warna ramah buta warna<span className="kecil blok">Biru dan oranye menggantikan hijau dan merah.</span></span>
              <button className={`sakelar${akses.butaWarna ? ' nyala' : ''}`} role="switch" aria-checked={akses.butaWarna} aria-label="Warna ramah buta warna" onClick={() => ubahAkses({ butaWarna: !akses.butaWarna })}><span /></button>
            </div>
            <div className="baris-setelan">
              <span>Kurangi animasi<span className="kecil blok">Matikan animasi dan transisi menu.</span></span>
              <button className={`sakelar${akses.kurangiGerak ? ' nyala' : ''}`} role="switch" aria-checked={akses.kurangiGerak} aria-label="Kurangi animasi" onClick={() => ubahAkses({ kurangiGerak: !akses.kurangiGerak })}><span /></button>
            </div>
            <h3 className="sub-judul">Riwayat update · versi {VERSI}</h3>
            <RiwayatUpdate />
            <h3 className="sub-judul">Slot usaha</h3>
            <p className="kecil">Tiga usaha terpisah di perangkat dan akun ini, misalnya satu untuk main santai dan satu untuk mencoba strategi.</p>
            <div className="deret-slot">
              {[1, 2, 3].map((n) => (
                <button key={n} className={`kartu-slot${slotAktif() === n ? ' aktif' : ''}`} disabled={!!sim.tantangan} onClick={() => gantiSlot(n)} aria-pressed={slotAktif() === n}>
                  <strong>Slot {n}</strong>
                  <span className="kecil">{slotAktif() === n ? `${sim.profil.laundry} · hari ${hari(sim.menit)}` : ringkasSlot(n)}</span>
                </button>
              ))}
            </div>
            <h3 className="sub-judul">Akun dan progres</h3>
            <p className="kecil">Progres tersimpan otomatis lewat akun Google dan disinkronkan ke database server. Tidak ada berkas simpanan, kode simpanan, maupun kode perangkat.</p>
            <p className="kecil">Status: {akunGoogle ? (statusSinkron === 'gagal' ? 'gagal tersambung, progres tetap di perangkat' : 'tersinkron lewat akun Google') : ingatGoogle() ? 'Sesi Google berakhir. Masuk lagi untuk lanjut menyinkron.' : 'Belum masuk. Progres sementara hanya di perangkat ini.'}</p>
            {cidGoogle ? (
              <div className="baris-setelan">
                {akunGoogle ? (
                  <div className="akun-terhubung">
                    {akunInfo?.gambar ? <img className="foto-akun" src={akunInfo.gambar} alt="" referrerPolicy="no-referrer" /> : <span className="foto-akun kosong" aria-hidden="true" />}
                    <span className="kecil"><strong>{akunInfo?.nama ?? 'Akun Google'}</strong><br />{akunInfo?.email ?? ''}</span>
                  </div>
                ) : <span className="kecil">{ingatGoogle() ? 'Masuk lagi dengan Google' : 'Masuk dengan Google'}</span>}
                {akunGoogle ? (
                  <button className="tombol kecil" onClick={() => { keluarGoogle(); void hapusSesi(); akunTersinkron.current = false; setAkunGoogle(false); setAkunInfo(null); localStorage.removeItem(KUNCI_AKUN); setStatusSinkron('menunggu'); kabar('Keluar dari akun Google. Progres tetap di perangkat ini sampai masuk lagi.'); }}>Keluar</button>
                ) : <div className="tombol-google" ref={wadahGoogle} />}
              </div>
            ) : <p className="kecil">Login Google belum dikonfigurasi di server.</p>}
            <div className="baris-setelan">
              <span>Tutorial</span>
              <button className="tombol kecil" onClick={() => { setTutorial(0); setJendela(null); }}>Ulangi tutorial</button>
            </div>
            <div className="baris-setelan">
              <span className="kecil">Mulai dari nol.</span>
              <button className="tombol kecil bahaya" onClick={() => { setJendela(null); setKonfirmasiReset(true); }}>Reset game</button>
            </div>
          </section>
        </>
      )}

      {sim.tantangan && (
        <div className="pita-tantangan" role="status">
          <span>Tantangan {sim.tantangan.minggu} · hari {Math.min(HARI_TANTANGAN, hari(sim.menit))}/{HARI_TANTANGAN} · skor {singkat(skorTantangan(sim))}</span>
          {!tantanganSelesai(sim) && <button className="tombol mini" onClick={() => { if (window.confirm('Keluar dari tantangan? Progres tantangan ini hilang.')) keluarTantangan(); }}>Keluar</button>}
        </div>
      )}

      {sim.tantangan && tantanganSelesai(sim) && (
        <>
          <div className="tirai" />
          <section className="panel-mesin hasil-tantangan" aria-label="Hasil tantangan">
            <p className="label">Tantangan {sim.tantangan.minggu} selesai</p>
            <h2>Skor {rupiah(skorTantangan(sim))}</h2>
            <p className="ket">Nilai usaha setelah {HARI_TANTANGAN} hari: kas, lahan, mesin, dan investasi dikurangi utang. Semua pemain minggu ini memulai dari keadaan yang sama.</p>
            {kirimanSkor === 'terkirim' ? <p className="kecil">Skor terkirim ke papan peringkat. Lihat peringkatmu di aplikasi Peringkat di ponsel.</p>
              : kirimanSkor === 'login' ? <p className="kecil kurang">Masuk dengan Google di Pengaturan untuk mengirim skor.</p>
                : kirimanSkor === 'gagal' ? <p className="kecil kurang">Gagal mengirim skor. Coba lagi.</p>
                  : kirimanSkor === 'ditolak' ? <p className="kecil kurang">Server menolak skor ({alasanTolak}).</p> : null}
            <div className="dua-tombol">
              <button className="tombol-utama" disabled={kirimanSkor === 'mengirim' || kirimanSkor === 'terkirim'} onClick={() => void kirimSkorTantangan()}>
                {kirimanSkor === 'mengirim' ? 'Mengirim…' : kirimanSkor === 'terkirim' ? 'Terkirim' : 'Kirim ke papan peringkat'}
              </button>
              <button className="tombol" onClick={() => { setKirimanSkor('belum'); keluarTantangan(); }}>Kembali ke usaha utama</button>
            </div>
          </section>
        </>
      )}

      {miniGame && (() => {
        const p = sim.pesanan.find((x) => x.id === miniGame.id);
        if (!p) return null;
        return (
          <MiniGame
            jenis={miniGame.jenis}
            pesanan={p}
            onBatal={() => setMiniGame(null)}
            onSelesai={(skor) => {
              setMiniGame(null);
              beri(skor >= 0.5 ? 'hadiah' : 'klik', miniGame.jenis === 'gosok' ? aksiGosokNoda(sim, p.id, skor) : aksiLipatRapi(sim, p.id, skor));
            }}
          />
        );
      })()}

      {teleponTerbuka && (
        <Telepon
          sim={sim}
          beri={beri}
          terapkan={(x) => setSim(x)}
          onMulaiTantangan={mulaiTantangan}
          onTutup={() => { suara.aksi('tab'); setTeleponTerbuka(false); }}
          onKeuangan={() => { setTeleponTerbuka(false); if (modeKota) bukaKota(false); keMenuSisi('keuangan'); suara.aksi('tab'); }}
          onPeta={() => { setTeleponTerbuka(false); bukaKota(true); }}
          beritaBaru={sim.investasi.berita.filter((b) => b.hari > beritaDibaca).length}
          onBacaBerita={() => {
            const h = sim.investasi.berita[0]?.hari ?? 0;
            setBeritaDibaca(h);
            localStorage.setItem('laundry:berita-dibaca', String(h));
          }}
        />
      )}

      {pilihSinkron && (() => {
        const ringkas = (x: SimulasiState) => `${x.profil.laundry} · hari ${hari(x.menit)} · level ${level(x)} · ${rupiah(x.uang)} · ${x.cabang.length} cabang`;
        return (
          <>
            <div className="tirai" />
            <section className="panel-mesin" aria-label="Pilih progres">
              <div className="panel-kepala"><h2>Pilih progres yang dipakai</h2></div>
              <p className="ket">Akun {akunInfo?.email ?? 'Google'} sudah punya progres, dan progres di perangkat ini berbeda. Yang tidak dipilih akan ditimpa.</p>
              <div className="pilihan-sinkron">
                <button className="tombol lebar" onClick={() => pakaiProgresAkun(pilihSinkron)}>
                  <strong>Progres akun Google</strong>
                  <span className="kecil">{ringkas(normalisasi(structuredClone(pilihSinkron.sim)))}</span>
                </button>
                <button className="tombol lebar" onClick={() => void pakaiProgresPerangkat()}>
                  <strong>Progres perangkat ini</strong>
                  <span className="kecil">{ringkas(sim)}</span>
                </button>
              </div>
              <p className="kecil">Memilih progres perangkat akan menimpanya ke akun Google. Pilihan ini tidak bisa dibatalkan.</p>
            </section>
          </>
        );
      })()}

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
                setKunciAdegan((k) => k + 1);
                setTutorial(0);
                setIntro({ awal: 0, ganti: false });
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

      {modeKota && tab === null && tabKiri === null && !jeda && (
        <PilihKotaPeta sim={sim} kota={kotaPeta} pilih={(k) => { suara.aksi('tab'); setPilihLahan(null); setKotaPeta(k); }} beri={beri} />
      )}

      {modeKota && pilihLahan && tab === null && tabKiri === null && (() => {
        const l = infoLokasi(pilihLahan);
        const indeks = cabangDi(sim, l.id);
        const c = indeks >= 0 ? daftarCabang(sim)[indeks] : null;
        const aktif = indeks === sim.cabangAktif;
        const terkunci = level(sim) < l.minLevel || !kotaTerbuka(sim, l.kota);
        const kurang = sim.uang < l.harga + IZIN_CABANG;
        return (
          <section className="kartu-lahan" aria-label={`Lahan ${l.nama}`}>
            <button className="tutup-menu" onClick={() => setPilihLahan(null)} aria-label="Tutup"><IkonUI nama="tutup" /></button>
            <span className="label">{c ? (aktif ? 'Cabang aktif' : 'Cabangmu') : sim.saingan.some((x) => x.lokasi === l.id) ? 'Dikuasai saingan' : 'Lahan dijual'}</span>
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
            {(() => {
              const acara = sim.acaraKawasan && sim.acaraKawasan.lokasi === l.id ? sim.acaraKawasan : null;
              const info = acara ? infoAcaraKawasan(acara.id) : null;
              return info ? <p className="kecil info-acara"><strong>{info.nama}.</strong> {info.ket} Pelanggan ×{info.ramai.toLocaleString('id-ID')}, banyak order {info.khusus.toLowerCase()}.</p> : null;
            })()}
            {!c && (() => {
              const sg = sim.saingan.find((x) => x.lokasi === l.id);
              if (!sg) return null;
              const harga = hargaAmbilAlih(l.id);
              return (
                <div className="kotak-saingan">
                  <p className="kecil"><strong>{sg.nama}</strong> menempati lahan ini dan menarik pelanggan di sekitarnya. Bertahan {sg.tahan} hari lagi kalau kamu terus lebih unggul.</p>
                  <button className="tombol-utama merah" disabled={sim.uang < harga || level(sim) < l.minLevel} onClick={() => beri('beli', aksiAmbilAlih(sim, l.id))}>
                    Ambil alih · {singkat(harga)}
                  </button>
                </div>
              );
            })()}
            {c ? (
              <button className="tombol-utama" onClick={() => { if (!aktif) beri('tab', aksiPindahCabang(sim, indeks)); bukaKota(false); }}>
                {aktif ? 'Masuk ke laundry' : 'Kunjungi cabang ini'}
              </button>
            ) : sim.saingan.some((x) => x.lokasi === l.id) ? null : (
              <>
                <button className="tombol-utama" disabled={terkunci || kurang} onClick={() => beri('beli', aksiBeliCabang(sim, l.id))}>
                  Beli lahan dan buka cabang · {singkat(l.harga + IZIN_CABANG)}
                </button>
                <p className="kecil">Termasuk izin usaha {singkat(IZIN_CABANG)}.</p>
                {(terkunci || kurang) && (
                  <p className="kecil kurang">{terkunci ? `Butuh level ${l.minLevel} (sekarang level ${level(sim)}).` : `Uang kurang ${singkat(l.harga + IZIN_CABANG - sim.uang)}.`}</p>
                )}
              </>
            )}
          </section>
        );
      })()}

      {splash && (
        <div
          className={`splash${splash === 'keluar' ? ' keluar' : ''}`}
          role="button"
          tabIndex={0}
          aria-label="Ketuk untuk mulai"
          onClick={tutupSplash}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') tutupSplash(); }}
        >
          {natal && (
            <div className="salju" aria-hidden="true">
              {Array.from({ length: 36 }, (_, i) => <span key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i * 0.53) % 6}s`, animationDuration: `${6 + (i % 5)}s` }} />)}
            </div>
          )}
          <img className="splash-logo" src={`${import.meta.env.BASE_URL}aset/logo.webp`} alt="Juragan Laundry" />
          <div className="splash-bawah">
            {splash === 'muat' ? (
              <div className="splash-muat" aria-label="Memuat"><span /></div>
            ) : (
              <>
                <span className="splash-ketuk">Ketuk untuk mulai</span>
                {sim.selesai > 0 && <span className="splash-lanjut">Lanjutkan {sim.profil.laundry} · hari {hari(sim.menit)}</span>}
              </>
            )}
          </div>
        </div>
      )}

      {intro && !splash && (
        <Intro
          ganti={intro.ganti}
          karakterAwal={sim.profil.karakter}
          namaAwal={intro.ganti ? sim.profil.nama : undefined}
          laundryAwal={intro.ganti ? sim.profil.laundry : undefined}
          onBatal={() => setIntro(null)}
          onSelesai={(karakter, nama, laundry) => {
            const h = aksiUbahProfil(sim, nama, laundry, karakter);
            setSim(h.state);
            setNamaProfil(h.state.profil.nama);
            setLaundryProfil(h.state.profil.laundry);
            localStorage.setItem(KUNCI_INTRO, '1');
            setIntro(null);
            suara.aksi(intro.ganti ? 'klik' : 'pagi');
            if (!intro.ganti) {
              setPesan(`Selamat datang di ${h.state.profil.laundry}, ${h.state.profil.nama}!`);
              window.setTimeout(() => setPesan(null), 5000);
            }
          }}
        />
      )}

      {tutorial >= 0 && tutorial < TUTORIAL.length && !sim.laporanTerakhir && jendela === null && intro === null && splash === null && (
        <aside className="kartu-tutorial" aria-label="Tutorial">
          <span className="label">Tutorial {tutorial + 1}/{TUTORIAL.length}</span>
          <strong>{TUTORIAL[tutorial].judul}</strong>
          <p>{TUTORIAL[tutorial].teks}</p>
          <div className="titik-tutorial">
            {TUTORIAL.map((_, i) => <span key={i} className={i <= tutorial ? 'terisi' : ''} />)}
          </div>
          <button className="tombol mini" onClick={() => setTutorial(-1)}>Lewati</button>
        </aside>
      )}

      {sim.cabang.length > 1 && !jeda && pilihLahan === null && !(tutorial >= 0 && tutorial < TUTORIAL.length) && (() => {
          const n = sim.cabang.length;
          const i = sim.cabangAktif;
          const pindah = (arah: number) => beri('tab', aksiPindahCabang(sim, (i + arah + n) % n));
          return (
            <div className="pindah-cabang" role="group" aria-label="Pindah cabang">
              <button onClick={() => pindah(-1)} aria-label="Cabang sebelumnya"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>
              <span className="nama-cabang"><strong>{infoLokasi(sim.lokasi).nama}</strong><span>Cabang {i + 1} dari {n}</span></span>
              <button onClick={() => pindah(1)} aria-label="Cabang berikutnya"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg></button>
            </div>
          );
        })()}
      {(() => {
        const lencanaMenu = (id: Tab) => id === 'antrean' ? tawaran.length + siap.filter((p) => !p.diantar || sim.stafAntar === 0).length + sim.komplain.length
          : id === 'mesin' ? sim.mesin.filter((m) => m.rusak).length
            : id === 'keuangan' ? sim.tawaranInvestor.length
              : id === 'bisnis' ? sim.tawaranKontrak.length + sim.tawaranWaralaba.length + (misiAktif(sim)?.cek(sim) ? 1 : 0) : 0;
        const tombolMenu = (id: Tab) => {
          const lencana = lencanaMenu(id);
          const aktif = tab === id || tabKiri === id;
          return (
            <button key={id} className={`tombol-rel warna-${id}${aktif ? ' aktif' : ''}`} onClick={() => bukaMenu(id)} aria-label={NAMA_MENU[id]} aria-pressed={aktif} title={NAMA_MENU[id]}>
              <span className="ikon-rel"><IkonUI nama={id} /></span>
              <span className="label-rel">{NAMA_MENU[id]}</span>
              {lencana > 0 && <span className={`lencana-ikon${id === 'mesin' || (id === 'antrean' && sim.komplain.length > 0) ? ' bahaya' : ''}`}>{lencana}</span>}
            </button>
          );
        };
        const baru = sim.investasi.berita.filter((b) => b.hari > beritaDibaca).length + chatBelumDibaca(sim);
        return (
          <>
            <nav className="rel rel-kanan" aria-label="Menu usaha">
              {(['bisnis', 'keuangan', 'laporan'] as Tab[]).map(tombolMenu)}
              <button className="tombol-rel warna-ponsel tombol-telepon" onClick={() => { suara.aksi('tab'); setNotifTerbuka(false); tutupSemuaMenu(); setTeleponTerbuka(true); }} aria-label={baru > 0 ? `Ponsel, ${baru} berita baru` : 'Ponsel'} title="Ponsel">
                <span className="ikon-rel"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="6.5" y="2.5" width="11" height="19" rx="2.5" /><path d="M10.5 5.5h3M11 18.5h2" /></svg></span>
                <span className="label-rel">Ponsel</span>
                {baru > 0 && <span className="lencana-ikon">{baru > 9 ? '9+' : baru}</span>}
              </button>
            </nav>
            <nav className="dok-ikon dok-inti" aria-label="Menu inti">
              <button className={`tombol-rel warna-peta${modeKota ? ' aktif' : ''}`} onClick={() => bukaKota(!modeKota)} aria-label={modeKota ? 'Kembali ke laundry' : 'Peta kota'} aria-pressed={modeKota} title={modeKota ? 'Kembali ke laundry' : 'Peta kota'}>
                <span className="ikon-rel"><IkonUI nama={modeKota ? 'masuk' : 'peta'} /></span>
                <span className="label-rel">{modeKota ? 'Toko' : 'Peta'}</span>
              </button>
              {(['antrean', 'mesin', 'toko'] as Tab[]).map(tombolMenu)}
            </nav>
          </>
        );
      })()}
    </div>
  );
}
