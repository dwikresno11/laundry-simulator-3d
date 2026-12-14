import { useEffect, useState, type PointerEvent as PE } from 'react';
import type { HasilAksi, SimulasiState } from './mesin/tipe';
import {
  MILIK_PRIBADI,
  MODA,
  SYARAT_TAMAT,
  aksiBeliPribadi,
  aksiBerangkat,
  aksiJualPribadi,
  daftarCabang,
  durasiPerjalanan,
  durasiTeks,
  infoKota,
  infoLokasi,
  kotaDari,
  kotaTerbuka,
  modaTersedia,
  ongkosPerjalanan,
  punyaPribadi,
  syaratTamat,
  waktu,
} from './mesin/simulasi';
import { DefsKomik, HalamanBos, HalamanTamat, JUMLAH_HALAMAN_TAMAT, type DataTamat } from './komik';
import type { GayaTokoh } from './karakter';
import { suara, type EfekAksi } from './suara';
import { Judul, singkat } from './ui';

type Beri = (efek: EfekAksi, hasil: HasilAksi) => void;

/** Layar perjalanan antar kota: kendaraan melaju, waktu tiba, dan sisa menit. Permainan tetap berjalan. */
export function LayarPerjalanan({ sim }: { sim: SimulasiState }) {
  const p = sim.perjalanan;
  if (!p) return null;
  const total = Math.max(1, p.sampai - p.mulai);
  const jalan = Math.min(1, Math.max(0, (sim.menit - p.mulai) / total));
  const moda = MODA[p.moda]?.nama ?? 'Kereta';
  const ikon = p.moda === 'pesawat' ? '✈️' : p.moda === 'helikopter' ? '🚁' : p.moda === 'kereta' ? '🚆' : '🚗';
  return (
    <div className="layar-perjalanan" role="status" aria-live="polite">
      <div className="perjalanan-kartu">
        <span className="label">Dalam perjalanan · {moda}</span>
        <h2>{infoKota(kotaDari(p.dari)).nama} → {infoKota(kotaDari(p.tujuan)).nama}</h2>
        <div className="lintasan">
          <span className="titik-kota">{infoKota(kotaDari(p.dari)).pendek}</span>
          <div className="jalur-perjalanan">
            <span className="kendaraan-jalan" style={{ left: `${jalan * 100}%` }}>{ikon}</span>
          </div>
          <span className="titik-kota">{infoKota(kotaDari(p.tujuan)).pendek}</span>
        </div>
        <p className="kecil">Tiba di {infoLokasi(p.tujuan).nama} jam {waktu(p.sampai)} · {Math.max(0, p.sampai - sim.menit)} menit lagi. Cabang lain tetap berjalan.</p>
      </div>
    </div>
  );
}

/** Pilihan kendaraan untuk mengunjungi cabang di kota lain. */
export function PilihModa({ sim, indeks, beri }: { sim: SimulasiState; indeks: number; beri: Beri }) {
  const tujuan = daftarCabang(sim)[indeks]?.lokasi;
  if (!tujuan) return null;
  const dari = kotaDari(sim.lokasi);
  const ke = kotaDari(tujuan);
  return (
    <div className="pilih-moda">
      {modaTersedia(sim, dari, ke).map((m) => {
        const ongkos = ongkosPerjalanan(sim, dari, ke, m);
        return (
          <button key={m} className="tombol kecil" disabled={!!sim.perjalanan || sim.uang < ongkos} onClick={() => beri('tab', aksiBerangkat(sim, indeks, m))}>
            {MODA[m].nama} · {durasiTeks(durasiPerjalanan(dari, ke, m))}{ongkos > 0 ? ` · ${singkat(ongkos)}` : ''}
          </button>
        );
      })}
    </div>
  );
}

/** Rumah dan kendaraan pribadi pemilik, plus tujuan akhir cerita. */
export function SeksiPribadi({ sim, beri }: { sim: SimulasiState; beri: Beri }) {
  const syarat = syaratTamat(sim);
  return (
    <>
      <h3 className="sub-judul">Rumah dan kendaraan</h3>
      {MILIK_PRIBADI.map((b) => {
        const punya = punyaPribadi(sim, b.id);
        const kunci = !kotaTerbuka(sim, b.kota);
        return (
          <div className="baris" key={b.id}>
            <div className="baris-teks">
              <strong>{b.nama}</strong>
              <span className="kecil">{kunci ? `Buka ${infoKota(b.kota).nama} dulu · ` : ''}{b.ket}</span>
            </div>
            {punya ? (
              <button className="tombol kecil" onClick={() => { if (window.confirm(`Jual ${b.nama.toLowerCase()}? Kembali 70%.`)) beri('tolak', aksiJualPribadi(sim, b.id)); }}>Jual</button>
            ) : (
              <button className="tombol-utama kecil" disabled={kunci || sim.uang < b.harga} onClick={() => beri('beli', aksiBeliPribadi(sim, b.id))}>{singkat(b.harga)}</button>
            )}
          </div>
        );
      })}
      <p className="kecil">Milik pribadi tidak dihitung dalam nilai usaha.</p>
      <h3 className="sub-judul">Tujuan akhir</h3>
      {sim.tamat ? (
        <p className="kecil">Cerita sudah tamat. Kamu juragan laundry di tiga kota!</p>
      ) : (
        <ul className="syarat-kota daftar">
          <li className={syarat.kota >= SYARAT_TAMAT.kota ? 'ok' : ''}>Buka {SYARAT_TAMAT.kota} kota ({syarat.kota}/{SYARAT_TAMAT.kota})</li>
          <li className={syarat.cabangKota >= SYARAT_TAMAT.kota ? 'ok' : ''}>Cabang di {SYARAT_TAMAT.kota} kota ({syarat.cabangKota}/{SYARAT_TAMAT.kota})</li>
          <li className={syarat.nilai >= SYARAT_TAMAT.nilai ? 'ok' : ''}>Nilai usaha {singkat(SYARAT_TAMAT.nilai)} (sekarang {singkat(syarat.nilai)})</li>
        </ul>
      )}
    </>
  );
}

/** Cutscene penutup cerita. */
export function AdeganTamat({ d, onSelesai }: { d: DataTamat; onSelesai: () => void }) {
  const [halaman, setHalaman] = useState(0);
  useEffect(() => {
    suara.aturLagu('intro', 'harap');
    const id = window.setTimeout(() => suara.naikLevel(), 1200);
    return () => { window.clearTimeout(id); suara.aturLagu('toko'); };
  }, []);
  const akhir = halaman >= JUMLAH_HALAMAN_TAMAT - 1;
  return (
    <div className="intro" role="dialog" aria-modal="true" aria-label="Akhir cerita">
      <section className="komik" key={`tamat-${halaman}`}>
        <DefsKomik />
        <HalamanTamat halaman={halaman} d={d} />
        <div className="intro-bawah komik-bawah">
          <div className="intro-titik">{Array.from({ length: JUMLAH_HALAMAN_TAMAT }, (_, i) => <span key={i} className={i <= halaman ? 'terisi' : ''} />)}</div>
          <button className="tombol-intro" onClick={() => { suara.aksi('klik'); if (akhir) onSelesai(); else setHalaman((x) => x + 1); }}>
            {akhir ? 'Lanjutkan usaha' : 'Lanjut'}
          </button>
        </div>
      </section>
    </div>
  );
}

/** Panel kecil di menu Toko › Cabang: tujuan akhir dan kendaraan. */
export function JudulPribadi() {
  return <Judul info="Beli rumah dan kendaraan dengan uang usaha. Rumah menambah peluang investor dan VIP; kendaraan mempercepat perjalanan antar kota dan membuatnya gratis.">Milik pribadi</Judul>;
}

/** Cutscene mantan bos: muncul sebagai saingan, atau kalah dan meminta pekerjaan. */
export function AdeganBos({ kalah, gaya, nama, onSelesai }: { kalah: boolean; gaya: GayaTokoh; nama: string; onSelesai: (rekrut: boolean) => void }) {
  useEffect(() => {
    suara.aturLagu('intro', kalah ? 'harap' : 'sedih');
    const id = window.setTimeout(() => (kalah ? suara.ide() : suara.deg()), 900);
    return () => { window.clearTimeout(id); suara.aturLagu('toko'); };
  }, [kalah]);
  return (
    <div className="intro" role="dialog" aria-modal="true" aria-label="Mantan bos">
      <section className="komik">
        <DefsKomik />
        <HalamanBos kalah={kalah} gaya={gaya} nama={nama} />
        <div className="intro-bawah komik-bawah">
          {kalah ? (
            <>
              <button className="tombol-intro sekunder" onClick={() => onSelesai(false)}>Maafkan dan biarkan pergi</button>
              <button className="tombol-intro" onClick={() => onSelesai(true)}>Terima jadi manajer</button>
            </>
          ) : (
            <button className="tombol-intro" onClick={() => onSelesai(false)}>Terima tantangan</button>
          )}
        </div>
      </section>
    </div>
  );
}

/** Joystick layar sentuh dan tombol aksi untuk mode main langsung. */
export function Joystick({ onGerak, onAksi }: { onGerak: (x: number, y: number) => void; onAksi: () => void }) {
  const [tuas, setTuas] = useState({ x: 0, y: 0 });
  const gerak = (e: PE<HTMLDivElement>) => {
    if (e.buttons === 0 && e.pointerType === 'mouse') return;
    const k = e.currentTarget.getBoundingClientRect();
    const r = k.width / 2;
    let x = (e.clientX - (k.left + r)) / r;
    let y = -(e.clientY - (k.top + r)) / r;
    const p = Math.hypot(x, y);
    if (p > 1) { x /= p; y /= p; }
    setTuas({ x, y });
    onGerak(x, y);
  };
  const lepas = () => { setTuas({ x: 0, y: 0 }); onGerak(0, 0); };
  return (
    <div className="kendali-layar">
      <div
        className="joystick"
        role="application"
        aria-label="Joystick: geser untuk menggerakkan pemilik"
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); gerak(e); }}
        onPointerMove={gerak}
        onPointerUp={lepas}
        onPointerCancel={lepas}
      >
        <span className="tuas" style={{ transform: `translate(${tuas.x * 34}px, ${-tuas.y * 34}px)` }} />
      </div>
      <button className="tombol-aksi" onClick={onAksi} aria-label="Aksi di dekat pemilik">Aksi</button>
    </div>
  );
}
