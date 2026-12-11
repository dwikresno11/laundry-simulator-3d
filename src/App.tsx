import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { TAHAP } from './mesin/tipe';
import { Panggung } from './panggung';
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

export default function App() {
  const [sim, setSim] = useState<SimulasiState>(muat);
  const [tab, setTab] = useState<Tab>('antrean');
  const [pesan, setPesan] = useState<string | null>(null);
  const [konfirmasiReset, setKonfirmasiReset] = useState(false);
  const [namaProfil, setNamaProfil] = useState(sim.profil.nama);
  const [laundryProfil, setLaundryProfil] = useState(sim.profil.laundry);
  const [pilihMesin, setPilihMesin] = useState<number | null>(null);
  const [pilihPesanan, setPilihPesanan] = useState<number | null>(null);
  const [layarPenuh, setLayarPenuh] = useState(false);
  const [efekNyala, setEfekNyala] = useState(suara.efek);
  const [musikNyala, setMusikNyala] = useState(suara.musik);
  const [volume, setVolume] = useState(suara.volume);
  const simLama = useRef<SimulasiState | null>(null);
  const [jendela, setJendela] = useState<'profil' | 'pengaturan' | null>(null);
  const [ubahProfil, setUbahProfil] = useState(false);
  const [subTabMesin, setSubTabMesin] = useState<JenisMesin>('cuci');
  const wadah = useRef<HTMLDivElement | null>(null);
  const panggung = useRef<Panggung | null>(null);

  useEffect(() => {
    localStorage.setItem(KUNCI, JSON.stringify({ sim, waktuNyata: Date.now() }));
  }, [sim]);

  useEffect(() => {
    if (!wadah.current) return;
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
  }, [sim.cabangAktif]);

  useEffect(() => {
    panggung.current?.perbarui(sim);
  }, [sim, sim.cabangAktif]);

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
    if (level(sim) > level(lama)) suara.naikLevel();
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

  useEffect(() => {
    document.body.classList.toggle('kunci-gulir', layarPenuh);
    if (!layarPenuh) return;
    const tutup = (e: KeyboardEvent) => { if (e.key === 'Escape') setLayarPenuh(false); };
    window.addEventListener('keydown', tutup);
    return () => window.removeEventListener('keydown', tutup);
  }, [layarPenuh]);

  const laporanTerbuka = sim.laporanTerakhir !== null;
  const jeda = laporanTerbuka || jendela !== null;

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

  const mesinUntuk = (fase: number, kg: number) =>
    sim.mesin.filter(
      (m) => m.jenis === TAHAP[fase] && !m.rusak && m.pesananId === null && m.kapasitas >= kg,
    );

  return (
    <div className="bingkai">
      <header className="hud">
        <div className="hud-atas">
          <div>
            <p className="label">Halo, {sim.profil.nama} · Hari {hari(sim.menit)} · {waktu(sim.menit)}</p>
            <strong className="judul">{sim.profil.laundry} · {infoLokasi(sim.lokasi).nama} · Lv {level(sim)}</strong>
            {sim.cabang.length > 1 && (
              <div className="pilih-cabang" role="tablist" aria-label="Pilih cabang">
                {sim.cabang.map((c, i) => {
                  const lok = i === sim.cabangAktif ? sim.lokasi : c.lokasi;
                  return (
                    <button
                      key={lok}
                      role="tab"
                      aria-selected={i === sim.cabangAktif}
                      className={i === sim.cabangAktif ? 'aktif' : ''}
                      onClick={() => { if (i !== sim.cabangAktif) beri('tab', aksiPindahCabang(sim, i)); }}
                    >
                      {infoLokasi(lok).nama}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          <div className="hud-tombol">
            <button className="tombol-avatar" onClick={() => bukaJendela('profil')} aria-label="Profil pemain">
              <span className="avatar">{(sim.profil.nama.trim()[0] ?? 'P').toUpperCase()}</span>
              <span className="avatar-level">{level(sim)}</span>
            </button>
            <button className="tombol-gerigi" onClick={() => bukaJendela('pengaturan')} aria-label="Pengaturan">
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                <path fill="currentColor" d="M19.4 13a7.6 7.6 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.4 7.4 0 0 0-1.7-1L15 3.3h-4l-.4 2.6a7.4 7.4 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.6 7.6 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1a7.4 7.4 0 0 0 1.7 1l.4 2.6h4l.4-2.6a7.4 7.4 0 0 0 1.7-1l2.5 1 2-3.5zM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z" transform="translate(-1 0)" />
              </svg>
            </button>
          </div>
        </div>
        <p className="kecil catatan-waktu">
          Listrik + air {singkat(sim.tagihanListrik + sim.tagihanAir)}
          {sim.promosiSisa > 0 ? ` · Promosi ${sim.promosiSisa} mnt` : ''}{sim.utang > 0 ? ` · Utang ${singkat(sim.utang)}` : ''}
          <Info label="Jam buka">Buka {JAM_BUKA} sampai {JAM_TUTUP}. 1 detik nyata = 1 menit permainan. Laporan keuangan muncul saat tutup.</Info>
        </p>
        <p className="kecil info-hari">
          <span className={`cuaca cuaca-${sim.cuaca}`}>{NAMA_CUACA[sim.cuaca]}</span>
          {sim.acara && <span className="acara">{NAMA_ACARA[sim.acara.id]} · {sim.acara.sisa} mnt</span>}
          {(() => {
            const t = progresTarget(sim);
            if (!sim.target || !t) return null;
            const nilai = sim.target.jenis === 'pemasukan' ? singkat(t.nilai) : t.nilai;
            const tujuan = sim.target.jenis === 'pemasukan' ? singkat(t.target) : t.target;
            const gagal = sim.target.jenis === 'tanpa-telat' && sim.telatHari > 0;
            return (
              <span className={`target${t.selesai ? ' tercapai' : ''}${gagal ? ' gagal' : ''}`}>
                Target: {sim.target.teks} {gagal ? '· gagal, ada yang telat' : `(${nilai}/${tujuan})`}{t.selesai ? ' ✓' : ''}
              </span>
            );
          })()}
          {rataBintang(sim) !== null && <span className="bintang-hud">{bintangTeks(rataBintang(sim)!)} {rataBintang(sim)!.toFixed(1).replace('.', ',')}</span>}
        </p>
        <div className="bar xp"><span style={{ width: `${xp(sim) * 20}%` }} /></div>
        <div className="statistik">
          <div><Ikon nama="koin" kelas="ikon-stat" /><span className="label">Uang</span><strong>{singkat(sim.uang)}</strong></div>
          <div><Ikon nama="pelanggan" kelas="ikon-stat" /><span className="label">Reputasi</span><strong>{Math.round(sim.reputasi)}</strong></div>
          <div><Ikon nama="handuk" kelas="ikon-stat" /><span className="label">Selesai</span><strong>{sim.selesai}</strong></div>
          <div><Ikon nama="jam" kelas="ikon-stat" /><span className="label">Telat</span><strong>{sim.telat}</strong></div>
        </div>
      </header>

      <main className="isi">
        <div className={`bingkai3d${layarPenuh ? ' penuh' : ''}`}>
          <div className="panggung3d" ref={wadah} aria-label="Adegan laundry tiga dimensi" />
          {layarPenuh && (
            <div className="hud3d" aria-live="polite">
              <strong>{sim.profil.laundry}</strong>
              <span>Hari {hari(sim.menit)} · {waktu(sim.menit)}</span>
              <span>{singkat(sim.uang)} · Reputasi {Math.round(sim.reputasi)} · {NAMA_CUACA[sim.cuaca]}</span>
              {sim.acara && <span className="hud3d-acara">{NAMA_ACARA[sim.acara.id]}</span>}
              {tawaran.length > 0 && <span className="hud3d-tawaran">{tawaran.length} tawaran menunggu di loket</span>}
              {pesan && <span className="hud3d-pesan">{pesan}</span>}
            </div>
          )}
          <div className="tombol3d">
            <button className="tombol kecil" onClick={() => bukaJendela('pengaturan')} aria-label="Pengaturan">Pengaturan</button>
            <Info label="Cara mengendalikan kamera">
              Seret untuk memutar, cubit atau gulir untuk memperbesar, dua jari untuk menggeser. Klik mesin, pelanggan, atau keranjang untuk aksinya. Klik ganda untuk mendekat.
            </Info>
            <button className="tombol kecil" onClick={() => panggung.current?.resetKamera()} aria-label="Kembalikan kamera">Kamera</button>
            <button className="tombol kecil" onClick={() => setLayarPenuh((x) => !x)}>
              {layarPenuh ? 'Keluar' : 'Layar penuh'}
            </button>
          </div>
        </div>
        {pesan && <div className="kotak-info" role="status">{pesan}</div>}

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
              {LOKASI.map((l) => {
                const indeks = sim.cabang.findIndex((c, i) => (i === sim.cabangAktif ? sim.lokasi : c.lokasi) === l.id);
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
              <Judul info={`Investor menyetor modal tanpa bunga. Sebagai gantinya mereka mendapat persentase laba harian selama kontrak. Hari rugi, mereka tidak dapat apa-apa. Maksimal ${MAKS_INVESTOR} investor dan total ${MAKS_PERSEN_INVESTOR}% laba. Tawaran datang sesekali tiap pagi mulai level ${LEVEL_INVESTOR}.`}>Investor</Judul>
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
              <Judul info="Bunga 0,3% per hari ditambahkan saat tagihan dibayar. Pinjaman maksimal Rp 20 juta. Tagihan yang tidak terbayar jadi utang dan dicicil otomatis.">Bank</Judul>
              <p className="kecil">Pinjaman {rupiah(sim.pinjaman)}</p>
              <div className="pilih-mesin">
                {PAKET_PINJAMAN.map((n) => (
                  <button className="tombol kecil" key={`pinjam-${n}`} onClick={() => beri('beli', aksiPinjam(sim, n))}>Pinjam {singkat(n)}</button>
                ))}
                {PAKET_BAYAR.map((n) => (
                  <button className="tombol kecil" key={`bayar-${n}`} onClick={() => beri('klik', aksiBayarPinjaman(sim, n))}>Bayar {singkat(n)}</button>
                ))}
                <button className="tombol kecil" onClick={() => beri('klik', aksiBayarPinjaman(sim, 0))}>Lunasi semua</button>
              </div>
              {(sim.bungaDibayar > 0 || sim.utang > 0) && <p className="kecil">Bunga {rupiah(sim.bungaDibayar)} · utang {rupiah(sim.utang)}</p>}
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
                <div className="baris-laporan" key={l.hari}>
                  <strong>Hari {l.hari}</strong>
                  <span className={l.laba >= 0 ? 'uang-masuk' : 'uang-keluar'}>{l.laba >= 0 ? '+' : '-'}{rupiah(Math.abs(l.laba))}</span>
                  <span className="kecil"><span className="uang-masuk">+{rupiah(l.pemasukan)}</span> · <span className="uang-keluar">-{rupiah(l.pengeluaran)}</span>{l.bagiHasil ? ` · investor ${singkat(l.bagiHasil)}` : ''}</span>
                </div>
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
              <div className="ringkasan">
                <div><span className="label">Pemasukan</span><strong className="uang-masuk">+{rupiah(l.pemasukan)}</strong></div>
                <div><span className="label">Pengeluaran</span><strong className="uang-keluar">-{rupiah(l.pengeluaran)}</strong></div>
                <div><span className="label">Listrik</span><strong className="uang-keluar">-{rupiah(l.listrik)}</strong></div>
                <div><span className="label">Air</span><strong className="uang-keluar">-{rupiah(l.air)}</strong></div>
                <div><span className="label">Sewa</span><strong className="uang-keluar">-{rupiah(l.sewa)}</strong></div>
                <div><span className="label">Gaji</span><strong className="uang-keluar">-{rupiah(l.gaji)}</strong></div>
                <div><span className="label">Promosi</span><strong className="uang-keluar">-{rupiah(l.promosi)}</strong></div>
                {l.bagiHasil ? <div><span className="label">Bagi hasil investor</span><strong className="uang-keluar">-{rupiah(l.bagiHasil)}</strong></div> : null}
                <div><span className="label">Saldo</span><strong>{rupiah(l.saldo)}</strong></div>
                <div><span className="label">Selesai</span><strong>{l.selesai}</strong></div>
                <div><span className="label">Telat</span><strong>{l.telat}</strong></div>
                {l.bintang != null && <div><span className="label">Ulasan</span><strong className="bintang">{bintangTeks(l.bintang)} {l.bintang.toFixed(1).replace('.', ',')}</strong></div>}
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
                <span className="label">Hasil akhir profit hari ini</span>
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
                <span className="kecil">Level {level(sim)} · {xp(sim)}/5 pesanan ke level berikutnya</span>
                <div className="bar xp"><span style={{ width: `${xp(sim) * 20}%` }} /></div>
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
            <h3 className="sub-judul">Pencapaian {LENCANA.filter((l) => l.cek(sim)).length}/{LENCANA.length}</h3>
            <div className="lencana">
              {LENCANA.map((l) => (
                <span key={l.id} className={l.cek(sim) ? 'lencana-aktif' : ''}>{l.nama}</span>
              ))}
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
              <button className="tombol kecil" onClick={() => { setLayarPenuh(true); bukaJendela(null); }}>Buka</button>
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

      <nav className="nav-bawah" aria-label="Bagian permainan">
        {([['antrean', 'Antrean'], ['mesin', 'Mesin'], ['toko', 'Toko'], ['keuangan', 'Keuangan'], ['laporan', 'Laporan']] as Array<[Tab, string]>).map(([id, nama]) => (
          <button key={id} className={tab === id ? 'aktif' : ''} onClick={() => { if (tab !== id) suara.aksi('tab'); setTab(id); }}>{nama}</button>
        ))}
      </nav>
    </div>
  );
}
