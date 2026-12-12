import type { HasilAksi, SimulasiState } from './mesin/tipe';
import {
  FAKTOR_BILLBOARD,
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
