import { useEffect, useMemo, useRef, useState } from 'react';
import { TAHAP } from './mesin/tipe';
import { Panggung } from './panggung';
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
  normalisasi,
  aksiServis,
  aksiKopi,
  aksiBeliDekorasi,
  aksiTawarMember,
  aksiAturKasir,
  kondisiMesin,
  BIAYA_SERVIS,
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

function bintangTeks(n: number): string {
  const b = Math.max(0, Math.min(5, Math.round(n)));
  return '★'.repeat(b) + '☆'.repeat(5 - b);
}

function TagPesanan({ p }: { p: Pesanan }) {
  return (
    <span className="deret-tag">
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

type Tab = 'antrean' | 'mesin' | 'toko' | 'laporan';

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
  const [bisu, setBisu] = useState(() => {
    try {
      return localStorage.getItem('laundry:bisu') === '1';
    } catch {
      return false;
    }
  });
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
    const nyalakan = () => p.aktifkanSuara();
    window.addEventListener('pointerdown', nyalakan);
    return () => {
      window.removeEventListener('pointerdown', nyalakan);
      p.hancur();
      panggung.current = null;
    };
  }, []);

  useEffect(() => {
    panggung.current?.perbarui(sim);
  }, [sim]);

  useEffect(() => {
    document.body.classList.toggle('kunci-gulir', layarPenuh);
    if (!layarPenuh) return;
    const tutup = (e: KeyboardEvent) => { if (e.key === 'Escape') setLayarPenuh(false); };
    window.addEventListener('keydown', tutup);
    return () => window.removeEventListener('keydown', tutup);
  }, [layarPenuh]);

  const laporanTerbuka = sim.laporanTerakhir !== null;

  useEffect(() => {
    if (laporanTerbuka) return;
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
  }, [laporanTerbuka]);

  const beri = (hasil: { state: SimulasiState; pesan: string }) => {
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
            <strong className="judul">{sim.profil.laundry} · Lv {level(sim)} · Ruang {sim.ruangan}</strong>
          </div>
        </div>
        <p className="kecil catatan-waktu">
          Buka {JAM_BUKA} sampai {JAM_TUTUP} · 1 detik = 1 menit · Listrik + air {singkat(sim.tagihanListrik + sim.tagihanAir)}
          {sim.promosiSisa > 0 ? ` · Promosi ${sim.promosiSisa} menit` : ''}{sim.utang > 0 ? ` · Utang ${singkat(sim.utang)}` : ''}.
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
            <button
              className="tombol kecil"
              onClick={() => { const b = !bisu; setBisu(b); panggung.current?.setBisu(b); }}
              aria-pressed={!bisu}
            >
              {bisu ? 'Suara mati' : 'Suara'}
            </button>
            <button className="tombol kecil" onClick={() => panggung.current?.resetKamera()} aria-label="Kembalikan kamera">Kamera</button>
            <button className="tombol kecil" onClick={() => setLayarPenuh((x) => !x)}>
              {layarPenuh ? 'Keluar' : 'Layar penuh'}
            </button>
          </div>
        </div>
        <p className="kecil petunjuk3d">
          Seret untuk memutar, cubit atau gulir untuk memperbesar, dua jari untuk menggeser. Klik mesin, pelanggan, atau keranjang
          untuk aksinya. Klik ganda untuk mendekat.
        </p>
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
                      <TagPesanan p={p} />
                    </div>
                    <div className="dua-tombol">
                      <button className="tombol-utama kecil" onClick={() => beri(aksiTerima(sim, p.id))}>Terima</button>
                      <button className="tombol kecil" onClick={() => beri(aksiTolak(sim, p.id))}>Tolak</button>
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
                        <TagPesanan p={p} />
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
                          <button className="tombol kecil" key={m.id} onClick={() => beri(aksiMulai(sim, p.id, m.id))}>
                            Mulai: {NAMA_MESIN[m.jenis]} #{m.id} · L{m.level} · {durasiTeks(perkiraanDurasi(sim, p, m))}
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="dua-tombol">
                      <button className="tombol kecil" onClick={() => beri(aksiBatal(sim, p.id))}>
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
                  <button className="tombol-utama kecil" onClick={() => beri(aksiAntar(sim, p.id))}>{p.diantar ? 'Antar' : 'Serahkan'}</button>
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
                        <button className="tombol kecil" onClick={() => beri(aksiServis(sim, m.id))} disabled={m.pesananId !== null}>
                          Servis {singkat(BIAYA_SERVIS * m.level)}
                        </button>
                      )}
                      {m.rusak && (
                        <button className="tombol-utama kecil" onClick={() => beri(aksiPerbaiki(sim, m.id))}>
                          Perbaiki {singkat(BIAYA_PERBAIKAN * m.level)}
                        </button>
                      )}
                      {!m.rusak && m.level < 3 && (
                        <button className="tombol kecil" onClick={() => beri(aksiNaikLevel(sim, m.id))} disabled={m.pesananId !== null}>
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
              <h2>Mesin baru</h2>
              <p className="kecil">
                Kuota per jenis {kapasitasJenis(sim)} mesin · cuci {jumlahJenis(sim, 'cuci')}, kering {jumlahJenis(sim, 'kering')}, setrika {jumlahJenis(sim, 'setrika')}.
                {sim.mesin.length >= kapasitasRuangan(sim) ? ' Ruangan penuh, upgrade ruangan dulu.' : ''}
              </p>
              {(Object.keys(HARGA_MESIN) as JenisMesin[]).map((jenis) => (
                <div className="baris" key={jenis}>
                  <Ikon nama={IKON_MESIN[jenis]} />
                  <div className="baris-teks">
                    <strong>{NAMA_MESIN[jenis]}</strong>
                    <span className="kecil">{rupiah(HARGA_MESIN[jenis])} · level 1, muat 6 kg</span>
                  </div>
                  <button
                    className="tombol-utama kecil"
                    onClick={() => beri(aksiBeliMesin(sim, jenis))}
                    disabled={jumlahJenis(sim, jenis) >= kapasitasJenis(sim) || sim.mesin.length >= kapasitasRuangan(sim) || sim.uang < HARGA_MESIN[jenis]}
                  >
                    Beli
                  </button>
                </div>
              ))}
            </section>
            <section className="kartu">
              <h2>Promosi</h2>
              <p className="kecil">
                {sim.promosiSisa > 0
                  ? `${sim.promosiSisa} menit lagi · promosi +${(sim.promosiTingkat * 100).toFixed(1).replace('.', ',')} persen per menit.`
                  : `Reputasi ${Math.round(sim.reputasi)}. Tanpa iklan, peluang pelanggan ${(peluangPelanggan(sim) * 100).toFixed(1).replace('.', ',')} persen per menit.`}
              </p>
              <p className="kecil">
                Saat reputasi 100, kedatangan pelanggan tinggi tanpa promosi. Naik reputasi pelan, 0,75 per pesanan tepat waktu.
                {sim.promosiSisa === 0 ? '' : ' Promosi tetap menambah peluang sementara.'}
              </p>
              <div className="pilih-mesin">
                {PAKET_PROMOSI.map((paket) => (
                  <button className="tombol kecil" key={paket.id} onClick={() => beri(aksiPromosi(sim, paket.id))} disabled={sim.uang < paket.biaya}>
                    {paket.nama} · {singkat(paket.biaya)} · {paket.durasi} menit
                  </button>
                ))}
              </div>
            </section>
            <section className="kartu">
              <h2>Ruangan</h2>
              <p className="kecil">
                Level ruangan {sim.ruangan} dari {MAKS_RUANGAN} · muat {kapasitasRuangan(sim)} mesin, maksimal {kapasitasJenis(sim)} per jenis · terpasang {sim.mesin.length}.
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
              <p className="ket">Jumlah mesin mengikuti ruangan, dan ruangan mengikuti level pemain.</p>
              <button
                className="tombol-utama"
                onClick={() => beri(aksiUpgradeRuangan(sim))}
                disabled={sim.ruangan >= MAKS_RUANGAN || level(sim) < sim.ruangan || sim.uang < biayaUpgradeRuangan(sim)}
              >
                Upgrade ruangan · {rupiah(biayaUpgradeRuangan(sim))}
              </button>
            </section>
            <section className="kartu">
              <h2>Perlengkapan</h2>
              <div className="baris">
                <Ikon nama="deterjen" />
                <div className="baris-teks"><strong>Deterjen 5 takaran</strong><span className="kecil">Stok {sim.deterjen} · {rupiah(HARGA_DETERJEN)}</span></div>
                <button className="tombol-utama kecil" onClick={() => beri(aksiBeliDeterjen(sim))}>Beli</button>
              </div>
              <div className="baris">
                <Ikon nama="koin" />
                <div className="baris-teks"><strong>Parfum level {sim.parfum}</strong><span className="kecil">Pendapatan +8% per level · {rupiah(HARGA_PARFUM)}</span></div>
                <button className="tombol-utama kecil" onClick={() => beri(aksiBeliParfum(sim))}>Beli</button>
              </div>

            </section>
            {(sim.stafLaundry > 0 || sim.stafAntar > 0 || sim.stafKasir > 0) && (
              <section className="kartu">
                <h2>Tim</h2>
                <p className="kecil">Energi turun saat bekerja dan pulih tiap pagi. Di bawah {BATAS_LELAH}, staf sering istirahat dan staf laundry lebih lambat. Skill naik dari pengalaman dan mempercepat kerja.</p>
                {(['laundry', 'antar', 'kasir'] as PeranStaf[])
                  .filter((r) => (r === 'laundry' ? sim.stafLaundry : r === 'antar' ? sim.stafAntar : sim.stafKasir) > 0)
                  .map((r) => {
                    const info = sim.stafInfo[r];
                    return (
                      <div className="baris" key={r}>
                        <div className="baris-teks">
                          <strong>{NAMA_PERAN[r]} · skill {levelStaf(info.xp)}</strong>
                          <span className="kecil">Energi {Math.round(info.energi)}{info.energi < BATAS_LELAH ? ' · lelah, sering istirahat' : ''}</span>
                          <div className={`bar energi${info.energi < BATAS_LELAH ? ' lelah' : ''}`}><span style={{ width: `${info.energi}%` }} /></div>
                        </div>
                      </div>
                    );
                  })}
                <div className="dua-tombol">
                  <button className="tombol-utama kecil" onClick={() => beri(aksiKopi(sim))}>
                    Kopi untuk tim {singkat(HARGA_KOPI * (sim.stafLaundry + sim.stafAntar + sim.stafKasir))}
                  </button>
                  {sim.stafKasir > 0 && (
                    <button className="tombol kecil" onClick={() => beri(aksiAturKasir(sim, !sim.kasirTolakKilat))} aria-pressed={sim.kasirTolakKilat}>
                      Kasir {sim.kasirTolakKilat ? 'menolak' : 'menerima'} pesanan kilat
                    </button>
                  )}
                </div>
              </section>
            )}
            <section className="kartu">
              <h2>Dekorasi ruang tunggu</h2>
              <p className="kecil">
                Kenyamanan {kenyamanan(sim)}. Pelanggan yang menunggu lebih sabar {tambahanSabar(sim)} menit dan memberi ulasan lebih baik.
              </p>
              {DEKORASI.map((d) => {
                const punya = sim.dekorasi.includes(d.id);
                return (
                  <div className="baris" key={d.id}>
                    <div className="baris-teks">
                      <strong>{d.nama} · +{d.nyaman} nyaman</strong>
                      <span className="kecil">{d.ket}</span>
                    </div>
                    <button className="tombol-utama kecil" disabled={punya} onClick={() => beri(aksiBeliDekorasi(sim, d.id))}>
                      {punya ? 'Terpasang' : `Beli ${singkat(d.harga)}`}
                    </button>
                  </div>
                );
              })}
            </section>
            {(sim.stafLaundry === 0 || sim.stafAntar === 0 || sim.stafKasir === 0) && (
              <section className="kartu">
                <h2>Rekrut staf</h2>
                {sim.stafLaundry === 0 && (
                  <div className="baris">
                    <Ikon nama="setrika" />
                    <div className="baris-teks">
                      <strong>Staf laundry</strong>
                      <span className="kecil">Rekrut {rupiah(HARGA_REKRUT)} · gaji {rupiah(GAJI_HARIAN)} per hari · otomatis cuci, kering, setrika</span>
                    </div>
                    <button className="tombol-utama kecil" onClick={() => beri(aksiRekrut(sim, 'laundry'))}>Rekrut</button>
                  </div>
                )}
                {sim.stafAntar === 0 && (
                  <div className="baris">
                    <Ikon nama="pelanggan" />
                    <div className="baris-teks">
                      <strong>Staf antar</strong>
                      <span className="kecil">Rekrut {rupiah(HARGA_REKRUT)} · gaji {rupiah(GAJI_HARIAN)} per hari · mengantar pesanan antar-rumah otomatis</span>
                    </div>
                    <button className="tombol-utama kecil" onClick={() => beri(aksiRekrut(sim, 'antar'))}>Rekrut</button>
                  </div>
                )}
                {sim.stafKasir === 0 && (
                  <div className="baris">
                    <Ikon nama="koin" />
                    <div className="baris-teks">
                      <strong>Staf kasir</strong>
                      <span className="kecil">Rekrut {rupiah(HARGA_REKRUT)} · gaji {rupiah(GAJI_HARIAN)} per hari · menerima tawaran bila ada mesin cuci yang muat, dan menyerahkan pesanan ke pelanggan yang menunggu</span>
                    </div>
                    <button className="tombol-utama kecil" onClick={() => beri(aksiRekrut(sim, 'kasir'))}>Rekrut</button>
                  </div>
                )}
              </section>
            )}
            <section className="kartu">
              <h2>Bank</h2>
              <p className="kecil">Pinjaman {rupiah(sim.pinjaman)} · bunga 0,3 persen per hari · maksimal Rp 20 juta.</p>
              <div className="pilih-mesin">
                {PAKET_PINJAMAN.map((n) => (
                  <button className="tombol kecil" key={`pinjam-${n}`} onClick={() => beri(aksiPinjam(sim, n))}>Pinjam {singkat(n)}</button>
                ))}
                {PAKET_BAYAR.map((n) => (
                  <button className="tombol kecil" key={`bayar-${n}`} onClick={() => beri(aksiBayarPinjaman(sim, n))}>Bayar {singkat(n)}</button>
                ))}
                <button className="tombol kecil" onClick={() => beri(aksiBayarPinjaman(sim, 0))}>Lunasi semua</button>
              </div>
              <p className="kecil">Bunga berjalan {rupiah(sim.bungaDibayar)} · utang tagihan {rupiah(sim.utang)}.</p>
            </section>
          </>
        )}

        {tab === 'laporan' && (
          <>
            <div className="kepala-bagian">
              <h1>Laporan</h1>
              <span className="kecil">Hari {hari(sim.menit)} · {waktu(sim.menit)}</span>
            </div>
            <section className="kartu">
              <div className="ringkasan">
                <div><span className="label">Uang</span><strong>{rupiah(sim.uang)}</strong></div>
                <div><span className="label">Reputasi</span><strong>{Math.round(sim.reputasi)}</strong></div>
                <div><span className="label">Selesai</span><strong>{sim.selesai}</strong></div>
                <div><span className="label">Telat</span><strong>{sim.telat}</strong></div>
                <div><span className="label">Mesin</span><strong>{sim.mesin.length} / {kapasitasRuangan(sim)}</strong></div>
                <div><span className="label">Level ruangan</span><strong>{sim.ruangan}</strong></div>
                <div><span className="label">Staf</span><strong>{sim.stafLaundry + sim.stafAntar + sim.stafKasir} / 3</strong></div>
                <div><span className="label">Deterjen</span><strong>{sim.deterjen}</strong></div>
              </div>
            </section>
            <section className="kartu">
              <h2>Laporan harian</h2>
              <p className="kecil">Muncul otomatis saat toko tutup jam {JAM_TUTUP}.</p>
              {sim.riwayatLaporan.length === 0 && <p className="ket">Belum ada hari yang ditutup.</p>}
              {sim.riwayatLaporan.map((l) => (
                <div className="baris-laporan" key={l.hari}>
                  <strong>Hari {l.hari}</strong>
                  <span className={l.laba >= 0 ? 'uang-masuk' : 'uang-keluar'}>{l.laba >= 0 ? '+' : '-'}{rupiah(Math.abs(l.laba))}</span>
                  <span className="kecil"><span className="uang-masuk">+{rupiah(l.pemasukan)}</span> · <span className="uang-keluar">-{rupiah(l.pengeluaran)}</span></span>
                </div>
              ))}
            </section>
            <section className="kartu">
              <h2>Ulasan pelanggan</h2>
              <p className="kecil">
                {rataBintang(sim) === null
                  ? 'Belum ada ulasan. Bintang dihitung dari ketepatan waktu, noda, parfum, kilat, dan kenyamanan ruang tunggu.'
                  : `Rata-rata ${rataBintang(sim)!.toFixed(1).replace('.', ',')} dari ${sim.bintangJumlah} ulasan. Empat bintang ke atas menaikkan reputasi, dua ke bawah menurunkan.`}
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
              <h2>Pelanggan tetap</h2>
              <p className="kecil">
                Pelanggan yang puas (4 bintang ke atas) datang lagi. Setelah 3 kunjungan dengan rata-rata 4 bintang, tawarkan paket member {KG_MEMBER} kg seharga {rupiah(HARGA_MEMBER)}, dibayar di muka.
              </p>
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
                    <button className="tombol-utama kecil" onClick={() => beri(aksiTawarMember(sim, p.nama))}>Tawarkan member</button>
                  )}
                </div>
              ))}
            </section>
            <section className="kartu">
              <h2>Biaya operasional</h2>
              <div className="ringkasan">
                <div><span className="label">Listrik berjalan</span><strong>{rupiah(sim.tagihanListrik)}</strong></div>
                <div><span className="label">Air berjalan</span><strong>{rupiah(sim.tagihanAir)}</strong></div>
                <div><span className="label">Sewa berjalan</span><strong>{rupiah(sim.tagihanSewa)}</strong></div>
                <div><span className="label">Gaji berjalan</span><strong>{rupiah(sim.tagihanGaji)}</strong></div>
                <div><span className="label">Deterjen dibeli</span><strong>{rupiah(sim.biayaDeterjen)}</strong></div>
                <div><span className="label">Total dibayar</span><strong>{rupiah(sim.biayaDibayar)}</strong></div>
                <div><span className="label">Utang tagihan</span><strong>{rupiah(sim.utang)}</strong></div>
                <div><span className="label">Pinjaman bank</span><strong>{rupiah(sim.pinjaman)}</strong></div>
                <div><span className="label">Tagihan berjalan</span><strong>{rupiah(totalTagihan(sim))}</strong></div>
              </div>
              <p className="kecil">
                Listrik hanya besar saat mesin bekerja: cuci 18, pengering 35, setrika 12 per menit, mesin menganggur 2 per menit.
                Air 20 per menit hanya saat mencuci. Sewa 185 dan gaji 81 per menit tetap berjalan.
                Semua dibayar tiap 1440 menit permainan.
              </p>
            </section>
            <section className="kartu">
              <h2>Profil</h2>
              <div className="form-profil">
                <label className="label" htmlFor="namaProfil">Nama pemilik</label>
                <input id="namaProfil" className="input" value={namaProfil} maxLength={24} onChange={(e) => setNamaProfil(e.target.value)} />
                <label className="label" htmlFor="laundryProfil">Nama laundry</label>
                <input id="laundryProfil" className="input" value={laundryProfil} maxLength={30} onChange={(e) => setLaundryProfil(e.target.value)} />
                <button className="tombol-utama" onClick={() => beri(aksiUbahProfil(sim, namaProfil, laundryProfil))}>Simpan profil</button>
              </div>
            </section>
            <section className="kartu">
              <h2>Pencapaian</h2>
              <p className="kecil">Level {level(sim)} · {xp(sim)} dari 5 pesanan menuju level berikutnya.</p>
              <div className="lencana">
                {LENCANA.map((l) => (
                  <span key={l.id} className={l.cek(sim) ? 'lencana-aktif' : ''}>{l.nama}</span>
                ))}
              </div>
            </section>
            <section className="kartu">
              <h2>Reset</h2>
              <p className="ket">Menghapus semua kemajuan dan memulai dari awal.</p>
              <button className="tombol" onClick={() => setKonfirmasiReset(true)}>Reset game</button>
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
              <TagPesanan p={p} />
              {p.status === 'proses' && m && (
                <div className="bar"><span style={{ width: `${progresMesin(sim, m.id) * 100}%` }} /></div>
              )}
              <div className="dua-tombol">
                {p.status === 'tawaran' && (
                  <>
                    <button className="tombol-utama kecil" onClick={() => { beri(aksiTerima(sim, p.id)); tutup(); }}>Terima</button>
                    <button className="tombol kecil" onClick={() => { beri(aksiTolak(sim, p.id)); tutup(); }}>Tolak</button>
                  </>
                )}
                {p.status === 'antrian' && cocok.slice(0, 1).map((mm) => (
                  <button className="tombol-utama kecil" key={mm.id} onClick={() => { beri(aksiMulai(sim, p.id, mm.id)); tutup(); }}>
                    Mulai: {NAMA_MESIN[mm.jenis]} #{mm.id} · {durasiTeks(perkiraanDurasi(sim, p, mm))}
                  </button>
                ))}
                {p.status === 'antrian' && cocok.length === 0 && (
                  <p className="kecil">Belum ada {NAMA_MESIN[TAHAP[p.fase]].toLowerCase()} kosong yang muat {p.kg} kg.</p>
                )}
                {p.status === 'antrian' && (
                  <button className="tombol kecil" onClick={() => { beri(aksiBatal(sim, p.id)); tutup(); }}>Batalkan</button>
                )}
                {p.status === 'siap' && (
                  <button className="tombol-utama kecil" onClick={() => { beri(aksiAntar(sim, p.id)); tutup(); }}>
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
                        onClick={() => { beri(aksiMulai(sim, q.id, m.id)); setPilihMesin(null); }}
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
                  <button className="tombol-utama kecil" onClick={() => beri(aksiPerbaiki(sim, m.id))}>
                    Perbaiki {singkat(BIAYA_PERBAIKAN * m.level)}
                  </button>
                )}
                {!m.rusak && m.level < 3 && (
                  <button className="tombol kecil" onClick={() => beri(aksiNaikLevel(sim, m.id))} disabled={m.pesananId !== null}>
                    Naik level {singkat(BIAYA_NAIK_LEVEL * m.level)}
                  </button>
                )}
                {!m.rusak && kondisiMesin(m) < 100 && (
                  <button className="tombol kecil" onClick={() => beri(aksiServis(sim, m.id))} disabled={m.pesananId !== null}>
                    Servis {singkat(BIAYA_SERVIS * m.level)}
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
                <div><span className="label">Saldo</span><strong>{rupiah(l.saldo)}</strong></div>
                <div><span className="label">Selesai</span><strong>{l.selesai}</strong></div>
                <div><span className="label">Telat</span><strong>{l.telat}</strong></div>
                {l.bintang != null && <div><span className="label">Ulasan</span><strong className="bintang">{bintangTeks(l.bintang)} {l.bintang.toFixed(1).replace('.', ',')}</strong></div>}
              </div>
              {l.target && (
                <p className={`target-laporan${l.target.tercapai ? ' tercapai' : ''}`}>
                  {l.target.tercapai ? `Target tercapai: ${l.target.teks}. Hadiah ${rupiah(l.target.hadiah)} sudah masuk pemasukan.` : `Target belum tercapai: ${l.target.teks}.`}
                </p>
              )}
              <div className={`profit-akhir ${l.laba >= 0 ? 'uang-masuk' : 'uang-keluar'}`}>
                <span className="label">Hasil akhir profit hari ini</span>
                <strong>{l.laba >= 0 ? '+' : '-'}{rupiah(Math.abs(l.laba))}</strong>
              </div>
              <button className="tombol-utama lebar" onClick={() => beri(aksiTutupLaporan(sim))}>Buka toko lagi jam {JAM_BUKA}</button>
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
        {([['antrean', 'Antrean'], ['mesin', 'Mesin'], ['toko', 'Toko'], ['laporan', 'Laporan']] as Array<[Tab, string]>).map(([id, nama]) => (
          <button key={id} className={tab === id ? 'aktif' : ''} onClick={() => setTab(id)}>{nama}</button>
        ))}
      </nav>
    </div>
  );
}
