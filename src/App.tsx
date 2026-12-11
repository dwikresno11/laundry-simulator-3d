import { useEffect, useMemo, useRef, useState } from 'react';
import { TAHAP } from './mesin/tipe';
import { Panggung } from './panggung';
import type { JenisMesin, SimulasiState } from './mesin/tipe';
import {
  BIAYA_NAIK_LEVEL,
  BIAYA_PERBAIKAN,
  HARGA_DETERJEN,
  HARGA_MESIN,
  HARGA_PARFUM,
  HARGA_STAF,
  IKON_MESIN,
  NAMA_MESIN,
  aksiAntar,
  aksiBeliDeterjen,
  aksiBeliMesin,
  aksiBeliParfum,
  aksiBeliStaf,
  aksiMulai,
  aksiNaikLevel,
  aksiPerbaiki,
  aksiTerima,
  aksiTolak,
  buatAwal,
  hari,
  menitBerikut,
  waktu,
  progresMesin,
} from './mesin/simulasi';

const KUNCI = 'laundry:simpan:v3';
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
    if (!d.sim || d.sim.versi !== 2) return kosong;
    let s = d.sim;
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
  const [pilihMesin, setPilihMesin] = useState<number | null>(null);
  const wadah = useRef<HTMLDivElement | null>(null);
  const panggung = useRef<Panggung | null>(null);

  useEffect(() => {
    localStorage.setItem(KUNCI, JSON.stringify({ sim, waktuNyata: Date.now() }));
  }, [sim]);

  useEffect(() => {
    if (!wadah.current) return;
    const p = new Panggung(wadah.current, { onPilihMesin: (id) => setPilihMesin(id) });
    panggung.current = p;
    return () => {
      p.hancur();
      panggung.current = null;
    };
  }, []);

  useEffect(() => {
    panggung.current?.perbarui(sim);
  }, [sim]);

  useEffect(() => {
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
  }, []);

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
            <p className="label">Hari {hari(sim.menit)} · {waktu(sim.menit)}</p>
            <strong className="judul">Laundry Simulator</strong>
          </div>
        </div>
        <p className="kecil catatan-waktu">Waktu berjalan. 1 detik nyata = 1 menit di game.</p>
        <div className="statistik">
          <div><Ikon nama="koin" kelas="ikon-stat" /><span className="label">Uang</span><strong>{singkat(sim.uang)}</strong></div>
          <div><Ikon nama="pelanggan" kelas="ikon-stat" /><span className="label">Reputasi</span><strong>{Math.round(sim.reputasi)}</strong></div>
          <div><Ikon nama="handuk" kelas="ikon-stat" /><span className="label">Selesai</span><strong>{sim.selesai}</strong></div>
          <div><Ikon nama="jam" kelas="ikon-stat" /><span className="label">Telat</span><strong>{sim.telat}</strong></div>
        </div>
      </header>

      <main className="isi">
        <div className="panggung3d" ref={wadah} aria-label="Adegan laundry tiga dimensi" />
        <p className="kecil petunjuk3d">Putar dan perbesar dengan jari. Klik mesin untuk membuka aksinya.</p>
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
                return (
                  <div className="kartu-kecil" key={p.id}>
                    <div className="baris">
                      <Ikon nama={p.ikon} />
                      <div className="baris-teks">
                        <strong>{p.nama} · {p.kain} {p.kg} kg</strong>
                        <span className="kecil">Tahap {NAMA_MESIN[TAHAP[p.fase]]} · noda {p.noda} · tenggat {waktu(p.tenggat)}</span>
                      </div>
                    </div>
                    {cocok.length === 0 ? (
                      <p className="kecil">Belum ada {NAMA_MESIN[TAHAP[p.fase]].toLowerCase()} yang kosong dan muat {p.kg} kg.</p>
                    ) : (
                      <div className="pilih-mesin">
                        {cocok.map((m) => (
                          <button className="tombol kecil" key={m.id} onClick={() => beri(aksiMulai(sim, p.id, m.id))}>
                            Mulai: {NAMA_MESIN[m.jenis]} #{m.id} · L{m.level}
                          </button>
                        ))}
                      </div>
                    )}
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
                        <span className="kecil">{m ? NAMA_MESIN[m.jenis] : 'Mesin'} · sisa {sisa} menit · tenggat {waktu(p.tenggat)}</span>
                      </div>
                    </div>
                    <div className="bar"><span style={{ width: `${(m ? progresMesin(sim, m.id) : 0) * 100}%` }} /></div>
                  </div>
                );
              })}
            </section>

            <section className="kartu">
              <h2>Siap diantar</h2>
              {siap.length === 0 && <p className="ket">Belum ada pesanan selesai.</p>}
              {siap.map((p) => (
                <div className="baris" key={p.id}>
                  <Ikon nama={p.ikon} />
                  <div className="baris-teks">
                    <strong>{p.nama} · {p.kain} {p.kg} kg</strong>
                    <span className="kecil">{rupiah(p.harga)} · tenggat {waktu(p.tenggat)}</span>
                  </div>
                  <button className="tombol-utama kecil" onClick={() => beri(aksiAntar(sim, p.id))}>Antar</button>
                </div>
              ))}
            </section>
          </>
        )}

        {tab === 'mesin' && (
          <>
            <div className="kepala-bagian">
              <h1>Mesin</h1>
              <span className="kecil">{sim.mesin.length} unit</span>
            </div>
            <div className="grid-kartu">
              {sim.mesin.map((m) => {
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
                      {m.rusak ? 'Rusak' : p ? `Mengerjakan ${p.kain} ${p.nama}, sisa ${sisa} jam` : 'Siap dipakai'}
                    </p>
                    {p && <div className="bar"><span style={{ width: `${progresMesin(sim, m.id) * 100}%` }} /></div>}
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
              {(Object.keys(HARGA_MESIN) as JenisMesin[]).map((jenis) => (
                <div className="baris" key={jenis}>
                  <Ikon nama={IKON_MESIN[jenis]} />
                  <div className="baris-teks">
                    <strong>{NAMA_MESIN[jenis]}</strong>
                    <span className="kecil">{rupiah(HARGA_MESIN[jenis])} · level 1, muat 6 kg</span>
                  </div>
                  <button className="tombol-utama kecil" onClick={() => beri(aksiBeliMesin(sim, jenis))}>Beli</button>
                </div>
              ))}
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
              <div className="baris">
                <Ikon nama="pelanggan" />
                <div className="baris-teks"><strong>Staf laundry</strong><span className="kecil">{sim.staf ? 'Sudah ada' : rupiah(HARGA_STAF)} · otomatis cuci, kering, setrika</span></div>
                <button className="tombol-utama kecil" onClick={() => beri(aksiBeliStaf(sim))}>Beli</button>
              </div>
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
                <div><span className="label">Mesin</span><strong>{sim.mesin.length}</strong></div>
                <div><span className="label">Deterjen</span><strong>{sim.deterjen}</strong></div>
              </div>
            </section>
            <section className="kartu">
              <h2>Catatan</h2>
              {sim.catatan.map((c, i) => <p className="catatan" key={i}>{c}</p>)}
            </section>
          </>
        )}
      </main>

      {pilihMesin !== null && (() => {
        const m = sim.mesin.find((x) => x.id === pilihMesin);
        if (!m) return null;
        const p = sim.pesanan.find((x) => x.id === m.pesananId);
        const sisa = m.selesaiMenit ? Math.max(0, m.selesaiMenit - sim.menit) : 0;
        const cocok = sim.pesanan.filter(
          (q) => q.status === 'antrian' && TAHAP[q.fase] === m.jenis && q.kg <= m.kapasitas,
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
                {m.rusak ? 'Rusak' : p ? `Mengerjakan ${p.kain} ${p.nama}, sisa ${sisa} menit` : `Siap dipakai, muat ${m.kapasitas} kg`}
              </p>
              {p && <div className="bar"><span style={{ width: `${progresMesin(sim, m.id) * 100}%` }} /></div>}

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
                        {q.nama} · {q.kain} {q.kg} kg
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
              </div>
            </section>
          </>
        );
      })()}

      <nav className="nav-bawah" aria-label="Bagian permainan">
        {([['antrean', 'Antrean'], ['mesin', 'Mesin'], ['toko', 'Toko'], ['laporan', 'Laporan']] as Array<[Tab, string]>).map(([id, nama]) => (
          <button key={id} className={tab === id ? 'aktif' : ''} onClick={() => setTab(id)}>{nama}</button>
        ))}
      </nav>
    </div>
  );
}
