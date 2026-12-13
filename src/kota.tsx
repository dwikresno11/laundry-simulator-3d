import type { HasilAksi, SimulasiState } from './mesin/tipe';
import {
  FAKTOR_BILLBOARD,
  KOTA,
  aksiBukaKota,
  alasanTolakKota,
  infoKota,
  kotaDari,
  kotaTerbuka,
  nilaiUsaha,
  FAKTOR_HALTE,
  FAKTOR_PASAR_MALAM,
  FAKTOR_TOL,
  FASILITAS,
  HALTE,
  HARI_BILLBOARD,
  LEVEL_TOL,
  NAMA_HARI,
  aksiSewaBillboard,
  billboardAktif,
  daftarCabang,
  dekatFasilitas,
  faktorJamSibuk,
  faktorRenovasi,
  fasilitasBerkontrak,
  hargaBillboard,
  hariPekan,
  infoLokasi,
  level,
  pasarMalamAktif,
  tolDibuka,
  waktuHari,
} from './mesin/simulasi';
import type { EfekAksi } from './suara';
import { Judul, singkat } from './ui';

type Beri = (efek: EfekAksi, hasil: HasilAksi) => void;

const NAMA_WAKTU = { pagi: 'pagi', siang: 'siang', sore: 'sore', malam: 'malam' } as const;

function persen(f: number): string {
  const p = Math.round((f - 1) * 100);
  return p === 0 ? 'normal' : `${p > 0 ? '+' : ''}${p}%`;
}

/** Kota hidup: jam sibuk tiap cabang, halte, fasilitas di dekatnya, renovasi, papan iklan, dan tol. */
export function SeksiKota({ sim, beri, bukaPeta }: { sim: SimulasiState; beri: Beri; bukaPeta: () => void }) {
  const harga = hargaBillboard(sim);
  const kontrak = new Set(fasilitasBerkontrak(sim));
  const renov = sim.renovasi;
  return (
    <section className="kartu">
      <Judul info={`Tiap kawasan punya jam sibuk sendiri: kantor ramai pagi dan sore, kampus siang, pasar pagi, taman akhir pekan. Kawasan berhalte mendapat ${persen(FAKTOR_HALTE)} pelanggan. Papan iklan menambah ${persen(FAKTOR_BILLBOARD)} selama ${HARI_BILLBOARD} hari. Pasar malam Sabtu dan Minggu mulai 17.00 menambah ${persen(FAKTOR_PASAR_MALAM)} untuk cabang di dekatnya. Tol bandara dibuka di level ${LEVEL_TOL} dan menambah ${persen(FAKTOR_TOL)} untuk cabang bandara dan perumahan baru. Ketuk bangunan dan warga di peta untuk melihat keterangannya.`}>Kota</Judul>
      <p className="kecil">
        {NAMA_HARI[hariPekan(sim.menit)]} {NAMA_WAKTU[waktuHari(sim.menit)]}
        {pasarMalamAktif(sim.menit) ? ' · pasar malam buka' : ''}
        {tolDibuka(sim) ? ' · tol bandara buka' : ` · tol bandara dibuka level ${LEVEL_TOL}`}
        {renov && sim.menit < renov.baru ? ` · ${infoLokasi(renov.lokasi).nama} ${sim.menit < renov.sampai ? 'sedang ditata ulang' : 'baru selesai ditata, lebih ramai'}` : ''}
      </p>
      {daftarCabang(sim).map((c) => {
        const l = c.lokasi;
        const dekat = FASILITAS.filter((f) => dekatFasilitas(l, f.id) && ['gudang', 'bengkel', 'kos', 'pasar-malam'].includes(f.id)).map((f) => f.nama);
        const iklan = billboardAktif(sim, l);
        const sisa = iklan ? Math.ceil(((sim.billboard ?? []).find((b) => b.lokasi === l)!.sampai - sim.menit) / 60) : 0;
        const rv = faktorRenovasi(sim, l);
        return (
          <div className="baris" key={l}>
            <div className="baris-teks">
              <strong>{infoLokasi(l).nama}</strong>
              <span className="kecil">
                Jam ini {persen(faktorJamSibuk(l, sim.menit))}
                {(HALTE as readonly string[]).includes(l) ? ' · halte' : ''}
                {rv !== 1 ? ` · renovasi ${persen(rv)}` : ''}
                {dekat.length ? ` · dekat ${dekat.join(', ').toLowerCase()}` : ''}
                {iklan ? ` · iklan tayang ${sisa} jam lagi` : ''}
              </span>
            </div>
            <button className="tombol kecil" disabled={iklan || sim.uang < harga} onClick={() => beri('beli', aksiSewaBillboard(sim, l))}>
              {iklan ? 'Iklan tayang' : `Papan iklan ${singkat(harga)}`}
            </button>
          </div>
        );
      })}
      <h3 className="sub-judul">Bangunan kota</h3>
      {FASILITAS.filter((f) => f.id !== 'bank' && f.id !== 'pajak').map((f) => {
        const aktif = daftarCabang(sim).some((c) => dekatFasilitas(c.lokasi, f.id));
        return (
          <div className="baris" key={f.id}>
            <div className="baris-teks">
              <strong>{f.nama}{kontrak.has(f.id) ? ' · kontrak aktif' : ''}</strong>
              <span className="kecil">{f.ket}{['gudang', 'bengkel', 'kos', 'pasar-malam'].includes(f.id) ? (aktif ? ' Efek aktif.' : ' Belum ada cabang di dekatnya.') : ''}</span>
            </div>
          </div>
        );
      })}
      <p className="kecil">Gedung baru tumbuh di kota setiap kamu naik level (sekarang level {level(sim)}).</p>
      <button className="tombol lebar" onClick={bukaPeta}>Lihat peta kota</button>
    </section>
  );
}

/* ---------- Kota baru ---------- */

/** Daftar kota: syarat level, nilai usaha, dan izin; tombol buka kota dan lihat peta. */
export function SeksiKotaBaru({ sim, beri, lihat }: { sim: SimulasiState; beri: Beri; lihat: (kota: string) => void }) {
  const nilai = nilaiUsaha(sim);
  return (
    <section className="kartu">
      <Judul info="Kota baru terbuka setelah level dan nilai usaha cukup, lalu bayar izin usaha kota. Di kota mewah harga lahan, mesin, staf, sewa, gaji, listrik, dan air berlipat, begitu juga bayaran pelanggan. Cabang di semua kota tetap satu usaha: uang, reputasi, dan level dipakai bersama.">Kota</Judul>
      {KOTA.map((k) => {
        const buka = kotaTerbuka(sim, k.id);
        const alasan = buka ? null : alasanTolakKota(sim, k.id);
        const jumlah = daftarCabang(sim).filter((c) => kotaDari(c.lokasi) === k.id).length;
        return (
          <div className={`kartu-kota${buka ? ' terbuka' : ''}`} key={k.id}>
            <div className="baris-teks">
              <strong>{k.nama}{k.faktor > 1 ? ` · harga ×${k.faktor.toLocaleString('id-ID')}` : ''}</strong>
              <span className="kecil">{k.ket}</span>
              {buka ? (
                <span className="kecil">{jumlah} cabang di kota ini</span>
              ) : (
                <span className="kecil syarat-kota">
                  <span className={level(sim) >= k.minLevel ? 'ok' : ''}>Level {level(sim)}/{k.minLevel}</span>
                  <span className={nilai >= k.minAset ? 'ok' : ''}>Nilai usaha {singkat(nilai)}/{singkat(k.minAset)}</span>
                  <span className={sim.uang >= k.izin ? 'ok' : ''}>Izin {singkat(k.izin)}</span>
                </span>
              )}
            </div>
            <div className="dua-tombol">
              <button className="tombol kecil" onClick={() => lihat(k.id)}>Peta</button>
              {!buka && (
                <button className="tombol-utama kecil" disabled={!!alasan} title={alasan ?? ''} onClick={() => beri('beli', aksiBukaKota(sim, k.id))}>Buka kota</button>
              )}
            </div>
          </div>
        );
      })}
    </section>
  );
}

/** Pilihan kota di atas peta, dan kartu syarat bila kota yang dilihat belum terbuka. */
export function PilihKotaPeta({ sim, kota, pilih, beri }: { sim: SimulasiState; kota: string; pilih: (k: string) => void; beri: Beri }) {
  const k = infoKota(kota);
  const buka = kotaTerbuka(sim, kota);
  const alasan = buka ? null : alasanTolakKota(sim, kota);
  return (
    <>
      <div className="pilih-kota" role="tablist" aria-label="Pilih kota">
        {KOTA.map((x) => (
          <button key={x.id} role="tab" aria-selected={x.id === kota} className={`chip${x.id === kota ? ' aktif' : ''}`} onClick={() => pilih(x.id)}>
            {kotaTerbuka(sim, x.id) ? '' : '🔒 '}{x.nama}
          </button>
        ))}
      </div>
      {!buka && (
        <section className="kartu-kota-peta" aria-label={`Syarat ${k.nama}`}>
          <span className="label">Kota terkunci</span>
          <h2>{k.nama}</h2>
          <p className="ket">{k.ket}</p>
          <ul className="syarat-kota daftar">
            <li className={level(sim) >= k.minLevel ? 'ok' : ''}>Level {k.minLevel} (sekarang {level(sim)})</li>
            <li className={nilaiUsaha(sim) >= k.minAset ? 'ok' : ''}>Nilai usaha {singkat(k.minAset)} (sekarang {singkat(nilaiUsaha(sim))})</li>
            <li className={sim.uang >= k.izin ? 'ok' : ''}>Izin usaha kota {singkat(k.izin)}</li>
          </ul>
          <button className="tombol-utama lebar" disabled={!!alasan} onClick={() => beri('beli', aksiBukaKota(sim, kota))}>
            {alasan ?? `Buka ${k.nama} · ${singkat(k.izin)}`}
          </button>
        </section>
      )}
    </>
  );
}
