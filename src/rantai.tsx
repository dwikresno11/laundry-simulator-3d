import type { HasilAksi, JejakJam, Pesanan, SimulasiState } from './mesin/tipe';
import { TAHAP } from './mesin/tipe';
import {
  HARGA_RAK_JEMUR,
  INFO_PERMINTAAN,
  MAKS_RAK_JEMUR,
  MENIT_ANGKAT,
  PRODUKSI,
  TIP_PERMINTAAN,
  aksiAngkatJemuran,
  aksiBeliProduksi,
  aksiBeliRakJemur,
  aksiJemur,
  aksiPenuhiPermintaan,
  bisaPenuhi,
  durasiJemur,
  durasiTeks,
  jemurBisa,
  level,
  punyaProduksi,
  rakJemurBebas,
  waktu,
} from './mesin/simulasi';
import type { EfekAksi } from './suara';
import { Judul, rupiah, singkat } from './ui';

type Beri = (efek: EfekAksi, hasil: HasilAksi) => void;

/** Tombol tambahan di kartu pesanan: penuhi permintaan khusus dan jemur di rak. */
export function AksiPesanan({ sim, p, beri }: { sim: SimulasiState; p: Pesanan; beri: Beri }) {
  const penuhi = bisaPenuhi(p) && p.status !== 'tawaran';
  const info = p.permintaan ? INFO_PERMINTAAN[p.permintaan] : null;
  const jemur = p.status === 'antrian' && TAHAP[p.fase] === 'kering' && (sim.jemuran ?? []).length > 0;
  if (!penuhi && !jemur) return null;
  const bebas = rakJemurBebas(sim) >= 0;
  const bisa = jemurBisa(sim);
  return (
    <div className="dua-tombol">
      {penuhi && info && (
        <button className="tombol kecil" title={info.ket} disabled={sim.uang < info.biaya} onClick={() => beri('klik', aksiPenuhiPermintaan(sim, p.id))}>
          Penuhi: {info.nama.toLowerCase()}{info.biaya > 0 && !((sim.produk?.hanger ?? 0) > 0) ? ` · ${singkat(info.biaya)}` : ''}
        </button>
      )}
      {jemur && (
        <button className="tombol kecil" disabled={!bebas || !bisa} title={!bisa ? (sim.cuaca === 'hujan' ? 'Sedang hujan.' : 'Sudah lewat jam 16.00.') : !bebas ? 'Semua rak penuh.' : 'Gratis listrik, tapi waspadai hujan.'} onClick={() => beri('klik', aksiJemur(sim, p.id))}>
          Jemur · {durasiTeks(durasiJemur(sim, p))}
        </button>
      )}
    </div>
  );
}

/** Label permintaan dan status jemur untuk TagPesanan. */
export function TagRantai({ p }: { p: Pesanan }) {
  return (
    <>
      {p.permintaan && (
        <span className={`tag-antar permintaan${p.dipenuhi ? ' dipenuhi' : ''}`} title={INFO_PERMINTAAN[p.permintaan].ket}>
          {p.dipenuhi ? '✓ ' : ''}{INFO_PERMINTAAN[p.permintaan].nama}
        </span>
      )}
      {p.dijemur !== null && p.dijemur !== undefined && p.status === 'proses' && <span className="tag-antar jemur">Dijemur</span>}
      {p.basah && <span className="tag-antar besok">Sempat kehujanan</span>}
    </>
  );
}

/** Rak jemur di menu Mesin › Pengering. */
export function SeksiJemuran({ sim, beri }: { sim: SimulasiState; beri: Beri }) {
  const rak = sim.jemuran ?? [];
  return (
    <section className="kartu">
      <Judul info={`Rak jemur mengeringkan tanpa listrik, tapi dua kali lebih lama dan hanya sampai jam 16.00. Saat hujan, angkat dalam ${MENIT_ANGKAT} menit atau cucian basah dan pelanggan kecewa. Staf laundry mengangkat sendiri dan memakai rak saat cerah. Maksimal ${MAKS_RAK_JEMUR} rak.`}>Rak jemur</Judul>
      <p className="kecil">{sim.cuaca === 'hujan' ? 'Sedang hujan, rak tidak bisa dipakai.' : jemurBisa(sim) ? `Cuaca ${sim.cuaca}, rak bisa dipakai.` : 'Sudah sore, menjemur dibuka lagi besok pagi.'}</p>
      {rak.map((r, i) => {
        const p = r.pesananId !== null ? sim.pesanan.find((x) => x.id === r.pesananId) : null;
        const total = Math.max(1, r.selesai - r.mulai);
        const jalan = Math.min(1, Math.max(0, (sim.menit - r.mulai) / total));
        return (
          <div className="baris" key={i}>
            <div className="baris-teks">
              <strong>Rak {i + 1}{p ? ` · ${p.kain} ${p.nama}` : ' · kosong'}</strong>
              {p && (
                <span className={`kecil${r.hujanSejak !== null ? ' kurang' : ''}`}>
                  {r.hujanSejak !== null ? `Hujan! Angkat sebelum ${waktu(r.hujanSejak + MENIT_ANGKAT)}` : `Kering ${waktu(r.selesai)}`}
                </span>
              )}
              {p && <div className="bar"><span style={{ width: `${jalan * 100}%` }} /></div>}
            </div>
            {p && <button className={r.hujanSejak !== null ? 'tombol-utama kecil' : 'tombol kecil'} onClick={() => beri('klik', aksiAngkatJemuran(sim, i))}>Angkat</button>}
          </div>
        );
      })}
      <button className="tombol lebar" disabled={rak.length >= MAKS_RAK_JEMUR || sim.uang < HARGA_RAK_JEMUR} onClick={() => beri('beli', aksiBeliRakJemur(sim))}>
        {rak.length >= MAKS_RAK_JEMUR ? 'Rak jemur penuh' : `Pasang rak jemur ${singkat(HARGA_RAK_JEMUR)} (${rak.length}/${MAKS_RAK_JEMUR})`}
      </button>
    </section>
  );
}

/** Alat produksi di menu Toko. */
export function SeksiProduksi({ sim, beri }: { sim: SimulasiState; beri: Beri }) {
  const lv = level(sim);
  return (
    <section className="kartu">
      <Judul info={`Alat tambahan di rantai kerja cabang ini: sortir sebelum cuci, rendam noda, lipat, dan kemas. Permintaan khusus yang dipenuhi memberi tip ${Math.round(TIP_PERMINTAAN * 100)}% dan bintang lebih; yang diabaikan menurunkan bintang.`}>Alat produksi</Judul>
      {PRODUKSI.map((a) => {
        const punya = punyaProduksi(sim, a.id);
        const kunci = lv < a.minLevel;
        return (
          <div className="baris" key={a.id}>
            <div className="baris-teks">
              <strong>{a.nama}</strong>
              <span className="kecil">{a.ket}</span>
            </div>
            <button className="tombol-utama kecil" disabled={punya || kunci || sim.uang < a.harga} onClick={() => beri('beli', aksiBeliProduksi(sim, a.id))}>
              {punya ? 'Terpasang' : kunci ? `Level ${a.minLevel}` : `Beli ${singkat(a.harga)}`}
            </button>
          </div>
        );
      })}
    </section>
  );
}

/** Replay hari: grafik per jam pelanggan datang, batal, panjang antrean, dan kesimpulannya. */
export function ReplayHari({ jejak, wawasan }: { jejak?: JejakJam[]; wawasan?: string[] }) {
  if (!jejak || jejak.length === 0) return null;
  const maks = Math.max(1, ...jejak.map((j) => Math.max(j.datang, j.antre)));
  const maksUang = Math.max(1, ...jejak.map((j) => j.masuk));
  return (
    <div className="replay">
      <div className="replay-grafik" role="img" aria-label="Grafik pelanggan per jam">
        {jejak.map((j) => (
          <div className="replay-kolom" key={j.jam} title={`Jam ${j.jam}.00: ${j.datang} datang, ${j.pergi} batal, antrean ${j.antre}, masuk ${rupiah(j.masuk)}`}>
            <div className="replay-batang">
              <span className="uang" style={{ height: `${(j.masuk / maksUang) * 100}%` }} />
              <span className="datang" style={{ height: `${(j.datang / maks) * 100}%` }} />
              <span className="antre" style={{ bottom: `${(j.antre / maks) * 100}%` }} />
              {j.pergi > 0 && <span className="pergi">{j.pergi}</span>}
            </div>
            <span className="replay-jam">{j.jam % 24}</span>
          </div>
        ))}
      </div>
      <div className="replay-legenda kecil">
        <span><i className="datang" /> datang</span>
        <span><i className="antre" /> antrean</span>
        <span><i className="uang" /> uang masuk</span>
        <span><i className="pergi" /> batal</span>
      </div>
      {(wawasan ?? []).length > 0 && (
        <ul className="replay-wawasan">
          {wawasan!.map((w) => <li key={w}>{w}</li>)}
        </ul>
      )}
    </div>
  );
}
