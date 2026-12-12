import { rupiahSingkat } from './angka';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { HasilAksi, JenisAset, SimulasiState } from './mesin/tipe';
import {
  ASET,
  LEMBAR_PER_LOT,
  MIN_DEPOSITO,
  NAMA_JENIS_ASET,
  PAJAK_BUNGA,
  PAKET_DEPOSITO,
  aksiBeliAset,
  aksiBukaDeposito,
  aksiCairkanDeposito,
  aksiJualAset,
  bungaDeposito,
  hari,
  infoAset,
  kalender,
  nilaiAset,
  perkiraanBeli,
  perubahanHarian,
  ringkasanInvestasi,
  waktu,
  BIAYA_GABUNG_ONLINE,
  HARI_TANTANGAN,
  KOMISI_ONLINE,
  POSTING,
  aksiBacaChat,
  aksiGabungOnline,
  aksiJawabChat,
  aksiPosting,
  chatBelumDibaca,
  faktorMedsos,
  faktorOnline,
  mingguIni,
  ratingOnline,
  skorTantangan,
  HADIAH_TEMAN,
  aksiKirimHadiah,
  level,
  normalisasi,
} from './mesin/simulasi';
import type { EfekAksi } from './suara';
import { ambilPapan, aksiTeman, kodeTemanku, lihatTeman, masukGoogle, type PapanPeringkat, type TokoTeman } from './progres';
import { Panggung } from './panggung';
import { karakterDari } from './karakter';

/*
 * Ponsel pemilik: layar beranda dengan jam, aplikasi Investasi, Berita Pasar,
 * serta pintasan ke Keuangan dan Peta kota. Permainan dijeda selama ponsel terbuka.
 */

type Aplikasi = 'rumah' | 'investasi' | 'berita' | 'pesan' | 'medsos' | 'online' | 'peringkat' | 'teman';
type Kategori = 'ringkasan' | JenisAset | 'deposito' | 'dividen';

const KATEGORI: Array<[Kategori, string]> = [
  ['ringkasan', 'Ringkasan'],
  ['pasar-uang', 'Pasar uang'],
  ['obligasi', 'Obligasi'],
  ['saham', 'Saham'],
  ['dividen', 'Dividen'],
  ['properti', 'Properti'],
  ['deposito', 'Deposito'],
  ['kripto', 'Kripto'],
];

function rupiah(n: number): string {
  return `Rp ${Math.round(n).toLocaleString('id-ID')}`;
}

function singkat(n: number): string {
  return rupiahSingkat(n);
}

function persen(n: number): string {
  const p = (n * 100).toFixed(Math.abs(n) < 0.1 ? 2 : 1).replace('.', ',');
  return `${n > 0 ? '+' : ''}${p}%`;
}

function hargaTeks(id: string, h: number): string {
  const a = infoAset(id);
  if (a.jenis === 'pasar-uang') return h.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (a.jenis === 'obligasi') return (h / 10000).toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (a.jenis === 'saham') return h.toLocaleString('id-ID');
  return h >= 1000 ? rupiah(h) : `Rp ${h.toLocaleString('id-ID', { maximumFractionDigits: 2 })}`;
}

function satuanTeks(id: string, unit: number): string {
  const a = infoAset(id);
  if (a.jenis === 'saham') return `${Math.round(unit / LEMBAR_PER_LOT).toLocaleString('id-ID')} lot`;
  if (a.jenis === 'obligasi') return `${unit.toLocaleString('id-ID')} unit`;
  if (a.jenis === 'pasar-uang') return `${unit.toLocaleString('id-ID', { maximumFractionDigits: 2 })} unit`;
  return `${unit.toLocaleString('id-ID', { maximumSignificantDigits: 4 })} ${a.kode}`;
}

/** Grafik garis kecil dari riwayat harga. */
function Grafik({ data, besar = false }: { data: number[]; besar?: boolean }) {
  const w = besar ? 300 : 64;
  const h = besar ? 120 : 24;
  if (data.length < 2) return <svg className="grafik-aset" viewBox={`0 0 ${w} ${h}`} />;
  const min = Math.min(...data);
  const maks = Math.max(...data);
  const rentang = maks - min || 1;
  const titik = data.map((v, i) => `${((i / (data.length - 1)) * w).toFixed(1)},${(h - 3 - ((v - min) / rentang) * (h - 6)).toFixed(1)}`);
  const naik = data[data.length - 1] >= data[0];
  const warna = naik ? '#1f8a4c' : '#c2412d';
  return (
    <svg className={`grafik-aset${besar ? ' besar' : ''}`} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true">
      {besar && <polygon points={`0,${h} ${titik.join(' ')} ${w},${h}`} fill={warna} opacity="0.12" />}
      <polyline points={titik.join(' ')} fill="none" stroke={warna} strokeWidth={besar ? 2.2 : 1.6} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function IkonApp({ nama }: { nama: 'investasi' | 'berita' | 'keuangan' | 'peta' | 'kembali' | 'pesan' | 'medsos' | 'online' | 'peringkat' | 'teman' }) {
  const isi: Record<string, ReactNode> = {
    investasi: (<><path d="M4 18l5-6 4 3 7-8" /><path d="M15 7h5v5" /></>),
    berita: (<><rect x="4" y="5" width="16" height="14" rx="2" /><path d="M8 9h8M8 12h8M8 15h5" /></>),
    keuangan: (<><path d="M4 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7Z" /><path d="M4 7l11-3v3M16 13h4" /></>),
    peta: (<><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z" /><path d="M9 4v14M15 6v14" /></>),
    kembali: (<path d="M15 5l-7 7 7 7" />),
    pesan: (<path d="M4 5h16v11H9l-5 4V5Z" />),
    medsos: (<><rect x="4" y="4" width="16" height="16" rx="5" /><circle cx="12" cy="12" r="3.5" /><circle cx="16.8" cy="7.2" r="0.8" fill="currentColor" /></>),
    online: (<><path d="M5 8h14l-1.5 11h-11L5 8Z" /><path d="M9 8a3 3 0 0 1 6 0" /></>),
    teman: (<><circle cx="9" cy="8" r="3" /><circle cx="16.5" cy="9" r="2.5" /><path d="M3.5 19c.5-3.4 2.7-5 5.5-5s5 1.6 5.5 5M14.5 14.2c2.6-.4 5.2.9 5.9 4.8" /></>),
    peringkat: (<><path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" /><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7" /></>),
  };
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{isi[nama]}</svg>
  );
}

const PRESET_BELI = [100_000, 500_000, 1_000_000, 5_000_000, 10_000_000];
const PRESET_DEPOSITO = [1_000_000, 5_000_000, 10_000_000, 25_000_000];

/** Toko teman dalam 3D, hanya untuk dilihat. */
function TokoTeman3D({ sim, onTutup }: { sim: SimulasiState; onTutup: () => void }) {
  const wadah = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!wadah.current) return;
    const x = normalisasi(structuredClone(sim));
    const p = new Panggung(wadah.current, {
      onPilihMesin: () => undefined,
      gayaPemilik: karakterDari(x.profil.karakter).gaya,
      gaya: x.gaya,
      kucing: x.kucing,
    });
    p.perbarui(x);
    return () => p.hancur();
  }, [sim]);
  return (
    <div className="toko-teman" role="dialog" aria-modal="true" aria-label={`Toko ${sim.profil.laundry}`}>
      <div className="toko-teman-kepala">
        <strong>{sim.profil.laundry}</strong>
        <span className="kecil">milik {sim.profil.nama} · level {level(sim)}</span>
        <button className="tombol kecil" onClick={onTutup}>Tutup</button>
      </div>
      <div className="toko-teman-3d" ref={wadah} />
    </div>
  );
}

export function Telepon({ sim, beri, terapkan, onTutup, onKeuangan, onPeta, beritaBaru, onBacaBerita, onMulaiTantangan }: {
  sim: SimulasiState;
  beri: (efek: EfekAksi, hasil: HasilAksi) => void;
  /** Menerapkan perubahan kecil tanpa suara dan pesan, misalnya menandai chat dibaca. */
  terapkan: (s: SimulasiState) => void;
  onMulaiTantangan: () => void;
  onTutup: () => void;
  onKeuangan: () => void;
  onPeta: () => void;
  beritaBaru: number;
  onBacaBerita: () => void;
}) {
  const [app, setApp] = useState<Aplikasi>('rumah');
  const [kategori, setKategori] = useState<Kategori>('ringkasan');
  const [aset, setAset] = useState<string | null>(null);
  const [nominal, setNominal] = useState('1000000');
  const [pokok, setPokok] = useState('5000000');
  const [tenor, setTenor] = useState(PAKET_DEPOSITO[0].tenor);
  const v = sim.investasi;
  const r = ringkasanInvestasi(sim);
  const kal = kalender(hari(sim.menit));
  const angka = (t: string) => Math.max(0, Math.floor(Number(t.replace(/\D/g, '')) || 0));

  const [papan, setPapan] = useState<PapanPeringkat | null | 'memuat'>(null);
  const [kodeKu, setKodeKu] = useState('');
  const [kodeCari, setKodeCari] = useState('');
  const [teman, setTeman] = useState<TokoTeman | 'tidak-ada' | 'memuat' | 'gagal' | null>(null);
  const [lihat3D, setLihat3D] = useState(false);
  const [kabarTeman, setKabarTeman] = useState('');

  useEffect(() => {
    if (app !== 'teman') return;
    void kodeTemanku().then(setKodeKu);
  }, [app]);

  const cariTeman = async () => {
    setTeman('memuat');
    setKabarTeman('');
    const t = await lihatTeman(kodeCari);
    setTeman(t === null ? 'gagal' : t);
  };

  const sukaAtauHadiah = async (jenis: 'suka' | 'hadiah') => {
    if (!teman || typeof teman === 'string') return;
    if (jenis === 'hadiah' && sim.uang < HADIAH_TEMAN) { setKabarTeman('Kas tidak cukup untuk hadiah.'); return; }
    const h = await aksiTeman(teman.kode, jenis, sim.profil.laundry);
    if (typeof h === 'string') { setKabarTeman(h); return; }
    setTeman({ ...teman, suka: h.suka, sudahSuka: h.sudahSuka, sudahHadiah: h.sudahHadiah });
    if (jenis === 'hadiah') beri('hadiah', aksiKirimHadiah(sim, teman.laundry));
    else setKabarTeman(`Kamu menyukai ${teman.laundry}.`);
  };
  const minggu = sim.tantangan?.minggu ?? mingguIni();

  const bukaApp = (a: Aplikasi) => {
    setApp(a);
    setAset(null);
    if (a === 'berita') onBacaBerita();
    if (a === 'pesan') terapkan(aksiBacaChat(sim).state);
  };

  useEffect(() => {
    if (app !== 'peringkat') return;
    setPapan('memuat');
    let batal = false;
    void ambilPapan(minggu).then((p) => { if (!batal) setPapan(p); });
    return () => { batal = true; };
  }, [app, minggu]);

  const kembali = () => {
    if (aset) setAset(null);
    else setApp('rumah');
  };

  const barisAset = (id: string) => {
    const a = infoAset(id);
    const ubah = perubahanHarian(sim, id);
    const punya = v.porto[id];
    return (
      <button className="baris-aset" key={id} onClick={() => setAset(id)}>
        <span className={`kode-aset jenis-${a.jenis}`}>{a.kode}</span>
        <span className="nama-aset">
          <strong>{a.nama}</strong>
          <span>{punya ? `${satuanTeks(id, punya.unit)} · ${singkat(nilaiAset(sim, id))}` : `${NAMA_JENIS_ASET[a.jenis]}${a.dividen ? ` · dividen ${(a.dividen * 100).toLocaleString('id-ID')}%` : ''}`}</span>
        </span>
        <Grafik data={v.riwayat[id].slice(-24)} />
        <span className="harga-aset">
          <strong>{hargaTeks(id, v.harga[id])}</strong>
          <span className={ubah >= 0 ? 'naik' : 'turun'}>{persen(ubah)}</span>
        </span>
      </button>
    );
  };

  const layarDetail = (id: string) => {
    const a = infoAset(id);
    const ubah = perubahanHarian(sim, id);
    const punya = v.porto[id];
    const nilai = nilaiAset(sim, id);
    const untung = punya ? nilai * (1 - a.biayaJual) - punya.modal : 0;
    const n = angka(nominal);
    const kira = perkiraanBeli(sim, id, n);
    const perkiraan = a.jenis === 'saham'
      ? `${kira.lot} lot · ${rupiah(kira.biaya)}`
      : a.jenis === 'obligasi'
        ? `${kira.unit} unit · ${rupiah(kira.biaya)}`
        : `${satuanTeks(id, kira.unit)} · ${rupiah(kira.biaya)}`;
    return (
      <div className="isi-app">
        <div className="detail-kepala">
          <span className={`kode-aset jenis-${a.jenis}`}>{a.kode}</span>
          <div>
            <strong>{a.nama}</strong>
            <span className="kecil">{NAMA_JENIS_ASET[a.jenis]}{a.kupon ? ` · kupon ${(a.kupon * 100).toLocaleString('id-ID')}%/thn` : ''}{a.dividen ? ` · dividen ${(a.dividen * 100).toLocaleString('id-ID')}%/thn` : ''}</span>
          </div>
        </div>
        <div className="harga-besar">
          <strong>{hargaTeks(id, v.harga[id])}</strong>
          <span className={ubah >= 0 ? 'naik' : 'turun'}>{persen(ubah)} hari ini</span>
        </div>
        <Grafik data={v.riwayat[id]} besar />
        <p className="ket-aset">{a.ket}</p>
        {punya && (
          <div className="kartu-hp">
            <div className="baris-hp"><span>Dimiliki</span><strong>{satuanTeks(id, punya.unit)}</strong></div>
            <div className="baris-hp"><span>Nilai sekarang</span><strong>{rupiah(nilai)}</strong></div>
            <div className="baris-hp"><span>Modal</span><strong>{rupiah(punya.modal)}</strong></div>
            {a.dividen ? <div className="baris-hp"><span>Perkiraan dividen per hari</span><strong className="naik">+{rupiah((nilai * a.dividen) / 12)}</strong></div> : null}
            <div className="baris-hp"><span>Untung/rugi bila dijual</span><strong className={untung >= 0 ? 'naik' : 'turun'}>{untung >= 0 ? '+' : '-'}{rupiah(Math.abs(untung))}</strong></div>
            <div className="tombol-hp-deret">
              {[0.25, 0.5, 1].map((b) => (
                <button key={b} className="tombol-hp jual" onClick={() => beri('hadiah', aksiJualAset(sim, id, b))}>Jual {b === 1 ? 'semua' : `${b * 100}%`}</button>
              ))}
            </div>
          </div>
        )}
        <div className="kartu-hp">
          <div className="baris-hp"><span>Kas tersedia</span><strong>{rupiah(sim.uang)}</strong></div>
          <label className="input-hp">
            <span>Beli senilai</span>
            <input inputMode="numeric" value={n ? n.toLocaleString('id-ID') : ''} onChange={(e) => setNominal(e.target.value)} placeholder="0" />
          </label>
          <div className="preset-hp">
            {PRESET_BELI.map((p) => <button key={p} className={n === p ? 'aktif' : ''} onClick={() => setNominal(String(p))}>{singkat(p).replace('Rp ', '')}</button>)}
          </div>
          <p className="kecil">Perkiraan: {perkiraan}. Biaya beli {(a.biayaBeli * 100).toLocaleString('id-ID')}%, jual {(a.biayaJual * 100).toLocaleString('id-ID')}%.</p>
          <button className="tombol-hp beli" disabled={kira.biaya <= 0 || kira.biaya > sim.uang} onClick={() => beri('beli', aksiBeliAset(sim, id, n))}>Beli {a.kode}</button>
        </div>
      </div>
    );
  };

  const layarDeposito = () => {
    const p = angka(pokok);
    const paket = PAKET_DEPOSITO.find((x) => x.tenor === tenor)!;
    const bunga = bungaDeposito({ id: 0, pokok: p, bunga: paket.bunga, tenor, mulai: 0, jatuh: 0 });
    const h = hari(sim.menit);
    return (
      <div className="isi-app">
        <p className="ket-aset">Uang dikunci sampai jatuh tempo dengan bunga pasti. 1 hari permainan = 1 bulan. Bunga dipotong pajak {PAJAK_BUNGA * 100}%. Cair sebelum jatuh tempo: bunga hangus dan denda 0,5%.</p>
        {v.deposito.map((d) => (
          <div className="kartu-hp" key={d.id}>
            <div className="baris-hp"><span>Deposito {d.tenor} bulan · {(d.bunga * 100).toLocaleString('id-ID')}%</span><strong>{rupiah(d.pokok)}</strong></div>
            <div className="bar-hp"><span style={{ width: `${Math.min(100, ((h - d.mulai) / d.tenor) * 100)}%` }} /></div>
            <div className="baris-hp"><span>Jatuh tempo hari {d.jatuh}</span><strong className="naik">+{rupiah(bungaDeposito(d))}</strong></div>
            <button className="tombol-hp jual" onClick={() => { if (window.confirm('Cairkan sekarang? Bunga hangus dan kena denda 0,5%.')) beri('hadiah', aksiCairkanDeposito(sim, d.id)); }}>Cairkan sekarang</button>
          </div>
        ))}
        <div className="kartu-hp">
          <strong>Buka deposito baru</strong>
          <label className="input-hp">
            <span>Pokok</span>
            <input inputMode="numeric" value={p ? p.toLocaleString('id-ID') : ''} onChange={(e) => setPokok(e.target.value)} placeholder="0" />
          </label>
          <div className="preset-hp">
            {PRESET_DEPOSITO.map((x) => <button key={x} className={p === x ? 'aktif' : ''} onClick={() => setPokok(String(x))}>{singkat(x).replace('Rp ', '')}</button>)}
          </div>
          <div className="preset-hp tenor">
            {PAKET_DEPOSITO.map((x) => (
              <button key={x.tenor} className={tenor === x.tenor ? 'aktif' : ''} onClick={() => setTenor(x.tenor)}>
                {x.tenor} bln · {(x.bunga * 100).toLocaleString('id-ID')}%
              </button>
            ))}
          </div>
          <p className="kecil">Cair hari {h + tenor}. Bunga bersih {rupiah(bunga)}. Minimal {singkat(MIN_DEPOSITO)}.</p>
          <button className="tombol-hp beli" disabled={p < MIN_DEPOSITO || p > sim.uang} onClick={() => beri('beli', aksiBukaDeposito(sim, p, tenor))}>Buka deposito</button>
        </div>
      </div>
    );
  };

  const layarInvestasi = () => {
    if (aset) return layarDetail(aset);
    const dimiliki = ASET.filter((a) => (v.porto[a.id]?.unit ?? 0) > 0);
    return (
      <>
        <div className="ringkas-porto">
          <span>Total investasi</span>
          <strong>{rupiah(r.nilai)}</strong>
          <span className={r.untung >= 0 ? 'naik' : 'turun'}>
            {r.untung >= 0 ? '+' : '-'}{rupiah(Math.abs(r.untung))} belum dicairkan · {v.realisasi >= 0 ? '+' : '-'}{singkat(Math.abs(v.realisasi))} sudah
          </span>
          <span className="kas-hp">Kas toko {rupiah(sim.uang)}</span>
        </div>
        <div className="kategori-hp">
          {KATEGORI.map(([k, nama]) => (
            <button key={k} className={kategori === k ? 'aktif' : ''} onClick={() => setKategori(k)}>{nama}</button>
          ))}
        </div>
        <div className="isi-app">
          {kategori === 'deposito' ? layarDeposito() : kategori === 'ringkasan' ? (
            <>
              {dimiliki.length === 0 && v.deposito.length === 0 && (
                <p className="ket-aset">Belum ada investasi. Mulai dari pasar uang yang aman, atau coba saham dan kripto untuk peluang lebih besar. 1 hari permainan = 1 bulan pasar.</p>
              )}
              {dimiliki.map((a) => barisAset(a.id))}
              {v.deposito.length > 0 && (
                <button className="baris-aset" onClick={() => setKategori('deposito')}>
                  <span className="kode-aset jenis-deposito">DEP</span>
                  <span className="nama-aset"><strong>Deposito</strong><span>{v.deposito.length} aktif</span></span>
                  <span />
                  <span className="harga-aset"><strong>{singkat(r.deposito)}</strong></span>
                </button>
              )}
              <h4 className="sub-hp">Paling bergerak hari ini</h4>
              {[...ASET].sort((x, y) => Math.abs(perubahanHarian(sim, y.id)) - Math.abs(perubahanHarian(sim, x.id))).slice(0, 4).map((a) => barisAset(a.id))}
            </>
          ) : (
            <>
              {kategori === 'dividen' && (
                <p className="ket-aset">Saham dan dana properti yang membagi dividen. Dividen dihitung dari harga pasar per jam kepemilikan dan masuk kas tiap pagi. Total dividen diterima: {rupiah(v.dividenTotal ?? 0)}.</p>
              )}
              {ASET.filter((a) => (kategori === 'dividen' ? (a.dividen ?? 0) > 0 : a.jenis === kategori)).map((a) => barisAset(a.id))}
            </>
          )}
        </div>
      </>
    );
  };

  const layarBerita = () => (
    <div className="isi-app">
      {v.berita.length === 0 && <p className="ket-aset">Belum ada berita. Berita pasar terbit tiap pagi.</p>}
      {v.berita.map((b, i) => (
        <button className="berita-hp" key={i} onClick={() => { if (b.aset) { setApp('investasi'); setAset(b.aset); } }} disabled={!b.aset}>
          <span className={`tanda-berita ${b.naik ? 'naik' : 'turun'}`}>{b.naik ? '▲' : '▼'}</span>
          <span>
            <span className="kecil">Hari {b.hari}{b.aset ? ` · ${infoAset(b.aset).kode}` : ''}</span>
            <strong>{b.teks}</strong>
          </span>
        </button>
      ))}
    </div>
  );

  const layarPesan = () => (
    <div className="isi-app">
      {sim.chat.length === 0 && <p className="ket-aset">Belum ada pesan. Pelanggan langganan seperti Bu Ningsih atau Mas Arif akan menghubungi setelah pernah datang ke tokomu.</p>}
      {sim.chat.map((c) => (
        <div className={`chat-hp${c.status === 'info' ? '' : ' minta'}`} key={c.id}>
          <span className="avatar-chat">{c.dari.replace(/^(Bu|Mas|Pak Haji|Mbak|Kakek) /, '')[0]}</span>
          <div className="isi-chat">
            <span className="kecil">{c.dari} · hari {c.hari}</span>
            <p>{c.teks}</p>
            {c.pesanan && (
              <div className="kartu-minta">
                <strong>{c.pesanan.kain} {c.pesanan.kg} kg · {rupiah(c.pesanan.harga)}</strong>
                <span className="kecil">Dijemput dan diantar ke rumah</span>
                {c.status === 'baru' ? (
                  <div className="tombol-hp-deret">
                    <button className="tombol-hp beli" onClick={() => beri('terima', aksiJawabChat(sim, c.id, true))}>Terima</button>
                    <button className="tombol-hp jual" onClick={() => beri('tolak', aksiJawabChat(sim, c.id, false))}>Tolak</button>
                  </div>
                ) : <span className={`status-minta ${c.status}`}>{c.status === 'diterima' ? 'Diterima' : c.status === 'ditolak' ? 'Ditolak' : 'Kedaluwarsa'}</span>}
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );

  const layarMedsos = () => {
    const h = hari(sim.menit);
    return (
      <div className="isi-app">
        <div className="profil-medsos">
          <span className="avatar-medsos">{sim.profil.laundry[0]}</span>
          <div>
            <strong>@{sim.profil.laundry.toLowerCase().replace(/[^a-z0-9]+/g, '')}</strong>
            <span className="kecil">{sim.pengikut.toLocaleString('id-ID')} pengikut · pelanggan +{Math.round((faktorMedsos(sim) - 1) * 100)}%</span>
          </div>
        </div>
        <p className="ket-aset">Tiap jenis posting bisa sekali sehari. Pengikut menambah pelanggan sampai 30%, tapi berkurang 1% tiap hari kalau tidak diurus. Sesekali postingan viral dan menaikkan reputasi.</p>
        {POSTING.map((p) => {
          const sudah = sim.postingHari[p.id] === h;
          return (
            <div className="kartu-hp" key={p.id}>
              <div className="baris-hp"><span>{p.nama}</span><strong>{p.biaya ? singkat(p.biaya) : 'Gratis'}</strong></div>
              <span className="kecil">Sekitar +{p.dasar}–{p.dasar + p.acak} pengikut · peluang viral {Math.round(p.viral * 100)}%</span>
              <button className="tombol-hp beli" disabled={sudah || sim.uang < p.biaya} onClick={() => beri('beli', aksiPosting(sim, p.id))}>{sudah ? 'Sudah diunggah hari ini' : 'Unggah'}</button>
            </div>
          );
        })}
      </div>
    );
  };

  const layarOnline = () => {
    const aktif = sim.pesanan.filter((p) => p.online && ['tawaran', 'antrian', 'proses', 'siap'].includes(p.status)).length;
    return (
      <div className="isi-app">
        <div className="ringkas-porto online">
          <span>CuciKu Mitra</span>
          <strong>{sim.online.aktif ? 'Toko aktif' : 'Belum terdaftar'}</strong>
          <span>{sim.online.ratingJumlah > 0 ? `★ ${ratingOnline(sim).toFixed(1).replace('.', ',')} dari ${sim.online.ratingJumlah} ulasan` : 'Belum ada ulasan'}</span>
        </div>
        <div className="kartu-hp">
          <div className="baris-hp"><span>Pesanan online aktif</span><strong>{aktif}</strong></div>
          <div className="baris-hp"><span>Komisi aplikasi</span><strong>{KOMISI_ONLINE * 100}%</strong></div>
          <div className="baris-hp"><span>Tambahan pelanggan</span><strong>{sim.online.aktif ? `+${Math.round((faktorOnline(sim) - 1) * 100)}%` : '-'}</strong></div>
          <p className="kecil">Pesanan online selalu diantar. Rating di bawah 3,5 membuat toko jarang muncul di aplikasi.</p>
          <button className={`tombol-hp ${sim.online.aktif ? 'jual' : 'beli'}`} disabled={!sim.online.aktif && sim.uang < BIAYA_GABUNG_ONLINE} onClick={() => beri(sim.online.aktif ? 'tolak' : 'beli', aksiGabungOnline(sim, !sim.online.aktif))}>
            {sim.online.aktif ? 'Berhenti jadi mitra' : `Daftar mitra ${singkat(BIAYA_GABUNG_ONLINE)}`}
          </button>
        </div>
      </div>
    );
  };

  const layarPeringkat = () => (
    <div className="isi-app">
      <div className="ringkas-porto peringkat">
        <span>Tantangan minggu {minggu}</span>
        <strong>{sim.tantangan ? `Hari ${Math.min(HARI_TANTANGAN, hari(sim.menit))}/${HARI_TANTANGAN} · ${singkat(skorTantangan(sim))}` : `${HARI_TANTANGAN} hari, mulai dari nol`}</strong>
        <span>Semua pemain mulai dari toko dan kejadian yang sama. Skor = nilai usaha saat tutup hari ke-{HARI_TANTANGAN}.</span>
      </div>
      {sim.tantangan ? (
        <p className="ket-aset">Tantangan sedang berjalan. Usaha utamamu tersimpan aman dan kembali setelah tantangan selesai.</p>
      ) : (
        <button className="tombol-hp beli" onClick={onMulaiTantangan}>Mulai tantangan minggu ini</button>
      )}
      {!masukGoogle() && <p className="ket-aset">Masuk dengan Google di Pengaturan untuk mengirim skor ke papan peringkat.</p>}
      <h4 className="sub-hp">Papan peringkat</h4>
      {papan === 'memuat' ? <p className="ket-aset">Memuat…</p>
        : !papan ? <p className="ket-aset">Papan peringkat belum bisa dimuat. Periksa koneksi.</p>
          : papan.teratas.length === 0 ? <p className="ket-aset">Belum ada skor minggu ini. Jadilah yang pertama!</p>
            : papan.teratas.map((b, i) => (
              <div className={`baris-papan${b.aku ? ' aku' : ''}`} key={i}>
                <span className="nomor-papan">{i + 1}</span>
                <span className="nama-aset"><strong>{b.nama}</strong><span>{b.laundry}</span></span>
                <strong>{singkat(b.skor)}</strong>
              </div>
            ))}
      {papan && papan !== 'memuat' && papan.aku && <p className="kecil">Skor terbaikmu {singkat(papan.aku.skor)}, peringkat {papan.aku.peringkat}.</p>}
    </div>
  );

  const layarTeman = () => (
    <div className="isi-app">
      <div className="ringkas-porto teman">
        <span>Kode temanmu</span>
        <strong>{kodeKu || (masukGoogle() ? 'Memuat…' : '—')}</strong>
        <span>{kodeKu ? 'Bagikan kode ini supaya teman bisa mengunjungi laundry-mu.' : 'Masuk dengan Google di Pengaturan untuk mendapat kode teman.'}</span>
      </div>
      <div className="kartu-hp">
        <label className="input-hp">
          <span>Kunjungi laundry teman</span>
          <input value={kodeCari} maxLength={8} placeholder="Kode 8 karakter" onChange={(e) => setKodeCari(e.target.value.toUpperCase().replace(/[^A-F0-9]/g, ''))} />
        </label>
        <button className="tombol-hp beli" disabled={kodeCari.length !== 8 || teman === 'memuat'} onClick={() => void cariTeman()}>Cari</button>
      </div>
      {teman === 'memuat' && <p className="ket-aset">Mencari…</p>}
      {teman === 'tidak-ada' && <p className="ket-aset">Kode itu tidak ditemukan. Pastikan temanmu sudah masuk dengan Google dan menyimpan progres.</p>}
      {teman === 'gagal' && <p className="ket-aset">Server tidak terjangkau.</p>}
      {teman && typeof teman !== 'string' && (
        <div className="kartu-hp">
          <div className="baris-hp"><span>Laundry</span><strong>{teman.laundry}</strong></div>
          <div className="baris-hp"><span>Pemilik</span><strong>{teman.nama}</strong></div>
          {teman.sim && (
            <>
              <div className="baris-hp"><span>Level · cabang</span><strong>{level(teman.sim)} · {teman.sim.cabang?.length ?? 1}</strong></div>
              <div className="baris-hp"><span>Reputasi</span><strong>{Math.round(teman.sim.reputasi)}</strong></div>
            </>
          )}
          <div className="baris-hp"><span>Disukai</span><strong>♥ {teman.suka}</strong></div>
          {teman.sim && <button className="tombol-hp beli" onClick={() => setLihat3D(true)}>Lihat toko 3D</button>}
          <div className="tombol-hp-deret">
            <button className="tombol-hp jual" disabled={teman.sudahSuka} onClick={() => void sukaAtauHadiah('suka')}>{teman.sudahSuka ? 'Sudah disukai' : '♥ Suka'}</button>
            <button className="tombol-hp beli" disabled={teman.sudahHadiah} onClick={() => void sukaAtauHadiah('hadiah')}>{teman.sudahHadiah ? 'Hadiah terkirim' : `Hadiah ${singkat(HADIAH_TEMAN)}`}</button>
          </div>
          {kabarTeman && <p className="kecil">{kabarTeman}</p>}
        </div>
      )}
      <p className="ket-aset">Suka dan hadiah sekali sehari per teman. Hadiah memotong kasmu {singkat(HADIAH_TEMAN)} dan masuk ke kas temanmu.</p>
    </div>
  );

  const JUDUL: Record<Aplikasi, string> = { rumah: '', investasi: 'Investasi', berita: 'Berita Pasar', pesan: 'Pesan', medsos: 'Instaklik', online: 'CuciKu Mitra', peringkat: 'Peringkat', teman: 'Teman' };
  const judul = app === 'investasi' && aset ? infoAset(aset).kode : JUDUL[app];

  return (
    <>
      <div className="tirai" onClick={onTutup} />
      <div className="telepon" role="dialog" aria-modal="true" aria-label="Ponsel pemilik">
        <button className="tombol-daya" onClick={onTutup} aria-label="Tutup ponsel" title="Tutup ponsel" />
        <div className="layar-hp">
          <div className="status-hp">
            <span>{waktu(sim.menit)}</span>
            <span className="pulau" />
            <span className="ikon-status" aria-hidden="true">
              <svg viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1" /><rect x="5" y="5" width="3" height="7" rx="1" /><rect x="10" y="2" width="3" height="10" rx="1" /><rect x="15" y="0" width="3" height="12" rx="1" opacity="0.4" /></svg>
              <svg viewBox="0 0 26 12"><rect x="0.5" y="0.5" width="22" height="11" rx="3" fill="none" stroke="currentColor" /><rect x="2.5" y="2.5" width="15" height="7" rx="1.5" /><rect x="23.5" y="4" width="2" height="4" rx="1" /></svg>
            </span>
          </div>

          {app === 'rumah' ? (
            <div className="beranda-hp">
              <div className="jam-hp">
                <strong>{waktu(sim.menit)}</strong>
                <span>Hari {hari(sim.menit)} · tanggal {kal.tanggal} · {kal.musim === 'hujan' ? 'musim hujan' : 'kemarau'}</span>
              </div>
              <div className="widget-hp" onClick={() => bukaApp('investasi')}>
                <span>Portofolio</span>
                <strong>{rupiah(r.nilai)}</strong>
                <span className={r.untung >= 0 ? 'naik' : 'turun'}>{r.untung >= 0 ? '+' : '-'}{singkat(Math.abs(r.untung))}</span>
              </div>
              <div className="grid-app">
                <button className="app-hp" onClick={() => bukaApp('investasi')}>
                  <span className="ikon-app hijau"><IkonApp nama="investasi" /></span>Investasi
                </button>
                <button className="app-hp" onClick={() => bukaApp('berita')}>
                  <span className="ikon-app merah"><IkonApp nama="berita" />{beritaBaru > 0 && <span className="badge-app">{beritaBaru > 9 ? '9+' : beritaBaru}</span>}</span>Berita Pasar
                </button>
                <button className="app-hp" onClick={() => bukaApp('pesan')}>
                  <span className="ikon-app hijau-tua"><IkonApp nama="pesan" />{chatBelumDibaca(sim) > 0 && <span className="badge-app">{chatBelumDibaca(sim)}</span>}</span>Pesan
                </button>
                <button className="app-hp" onClick={() => bukaApp('medsos')}>
                  <span className="ikon-app ungu"><IkonApp nama="medsos" /></span>Instaklik
                </button>
                <button className="app-hp" onClick={() => bukaApp('online')}>
                  <span className="ikon-app oranye"><IkonApp nama="online" /></span>CuciKu
                </button>
                <button className="app-hp" onClick={() => bukaApp('peringkat')}>
                  <span className="ikon-app emas"><IkonApp nama="peringkat" /></span>Peringkat
                </button>
                <button className="app-hp" onClick={() => bukaApp('teman')}>
                  <span className="ikon-app merah-muda"><IkonApp nama="teman" /></span>Teman
                </button>
                <button className="app-hp" onClick={onKeuangan}>
                  <span className="ikon-app biru"><IkonApp nama="keuangan" /></span>Keuangan
                </button>
                <button className="app-hp" onClick={onPeta}>
                  <span className="ikon-app biru-muda"><IkonApp nama="peta" /></span>Peta Kota
                </button>
              </div>
            </div>
          ) : (
            <div className="app-terbuka">
              <div className="kepala-app">
                <button onClick={kembali} aria-label="Kembali"><IkonApp nama="kembali" /></button>
                <strong>{judul}</strong>
                <span />
              </div>
              {app === 'investasi' ? layarInvestasi() : app === 'berita' ? layarBerita() : app === 'pesan' ? layarPesan() : app === 'medsos' ? layarMedsos() : app === 'online' ? layarOnline() : app === 'teman' ? layarTeman() : layarPeringkat()}
            </div>
          )}

          <button className="garis-rumah" onClick={() => { setApp('rumah'); setAset(null); }} aria-label="Ke layar beranda" />
        </div>
      </div>
      {lihat3D && teman && typeof teman !== 'string' && teman.sim && <TokoTeman3D sim={teman.sim} onTutup={() => setLihat3D(false)} />}
    </>
  );
}
