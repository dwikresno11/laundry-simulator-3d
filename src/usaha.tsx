import { useEffect, useRef, useState } from 'react';
import type { HasilAksi, Pesanan, SimulasiState } from './mesin/tipe';
import {
  BIAYA_GABUNG_ONLINE,
  BENSIN,
  DP_KPR,
  GAJI_MANAJER,
  GAJI_MANAJER_INTERNAL,
  HARGA_GANTI_GAYA,
  HARGA_KUCING,
  HARGA_MANAJER,
  HARGA_MOBIL,
  HIJAU,
  KOMISI_ONLINE,
  LEVEL_JUAL_USAHA,
  LEVEL_MANAJER,
  MUATAN_MOBIL,
  NYAMAN_KUCING,
  ONGKIR_OJOL,
  PAJAK_UMKM,
  PREMI_ASURANSI,
  RAWAN_BANJIR,
  TENOR_KPR,
  BUNGA_KPR,
  WARNA_TOKO,
  aksiAngkatManajer,
  aksiAturAsuransi,
  aksiAturOjol,
  aksiBeliGedung,
  aksiBeliKucing,
  aksiBeliMobil,
  aksiBerhentikanManajer,
  aksiGabungOnline,
  aksiJualUsaha,
  aksiPasangHijau,
  aksiUbahGaya,
  bonusWarisan,
  cabangHijau,
  hargaGedung,
  infoLokasi,
  inflasiTahunan,
  level,
  nilaiUsaha,
  poinJualUsaha,
  ratingOnline,
  sewaHarian,
  syaratJualUsaha,
} from './mesin/simulasi';
import type { EfekAksi } from './suara';
import { Judul, rupiah, singkat } from './ui';

type Beri = (efek: EfekAksi, hasil: HasilAksi) => void;

const warnaCss = (n: number) => `#${n.toString(16).padStart(6, '0')}`;

/** Bagian Toko khusus cabang aktif: manajer, gedung, peralatan hijau, armada, gaya toko, dan kucing. */
export function SeksiToko({ sim, beri }: { sim: SimulasiState; beri: Beri }) {
  const nama = infoLokasi(sim.lokasi).nama;
  const kpr = sim.kpr.find((k) => k.lokasi === sim.lokasi);
  const harga = hargaGedung(sim.lokasi);
  return (
    <>
      <section className="kartu">
        <Judul info={`Manajer menjaga loket bila tidak ada kasir, memanggil teknisi untuk mesin rusak, menservis mesin yang sangat aus, membelikan kopi untuk staf yang lelah, memesan deterjen dan stok produk loket, membeli air tangki saat PDAM mati, menyervis mesin koin, meminta maaf pada komplain yang hampir lewat, memberi bonus saat semangat staf rendah, dan tiap pagi merekrut staf yang kurang selama kas cukup. Cocok untuk cabang yang jarang kamu buka. Gaji ${rupiah(GAJI_MANAJER)} per hari. Tersedia mulai level ${LEVEL_MANAJER}.`}>Manajer cabang</Judul>
        <div className="baris">
          <div className="baris-teks">
            <strong>{sim.manajer ? `Manajer ${nama} bekerja` : 'Belum ada manajer'}</strong>
            <span className="kecil">{sim.manajer ? `Gaji ${singkat(sim.manajerInternal ? GAJI_MANAJER_INTERNAL : GAJI_MANAJER)}/hari${sim.manajerInternal ? ' · dari staf sendiri' : ''}` : level(sim) < LEVEL_MANAJER ? `Terbuka di level ${LEVEL_MANAJER}` : `Rekrut ${singkat(HARGA_MANAJER)}, gaji ${singkat(GAJI_MANAJER)}/hari`}</span>
          </div>
          {sim.manajer ? (
            <button className="tombol kecil" onClick={() => beri('tolak', aksiBerhentikanManajer(sim))}>Berhentikan</button>
          ) : (
            <button className="tombol-utama kecil" disabled={level(sim) < LEVEL_MANAJER || sim.uang < HARGA_MANAJER} onClick={() => beri('beli', aksiAngkatManajer(sim))}>Angkat</button>
          )}
        </div>
      </section>

      <section className="kartu">
        <Judul info={`Sewa cabang ini sekitar ${rupiah(sewaHarian(sim))} per hari. Beli gedung supaya sewa berhenti. KPR: uang muka ${DP_KPR * 100}%, sisanya plus bunga ${BUNGA_KPR * 100}% dicicil ${TENOR_KPR} hari saat tutup.`}>Gedung</Judul>
        {sim.milik ? (
          <p className="kecil">Gedung {nama} milik sendiri, tanpa sewa.{kpr ? ` Sisa KPR ${rupiah(kpr.sisa)}, cicilan ${singkat(kpr.cicilan)}/hari.` : ''}</p>
        ) : (
          <>
            <p className="kecil">Sewa {singkat(sewaHarian(sim))}/hari. Harga gedung {rupiah(harga)}.</p>
            <div className="dua-tombol">
              <button className="tombol-utama kecil" disabled={sim.uang < harga} onClick={() => beri('beli', aksiBeliGedung(sim, false))}>Beli tunai {singkat(harga)}</button>
              <button className="tombol kecil" disabled={sim.uang < harga * DP_KPR} onClick={() => beri('beli', aksiBeliGedung(sim, true))}>KPR, DP {singkat(harga * DP_KPR)}</button>
            </div>
          </>
        )}
      </section>

      <section className="kartu">
        <Judul info="Peralatan hijau menghemat tagihan cabang ini. Bila ketiganya terpasang, cabang berlabel laundry hijau dan pelanggan memberi bintang lebih.">Laundry hijau{cabangHijau(sim) ? ' 🌿' : ''}</Judul>
        {HIJAU.map((h) => (
          <div className="baris" key={h.id}>
            <div className="baris-teks"><strong>{h.nama}</strong><span className="kecil">{h.ket}</span></div>
            <button className="tombol-utama kecil" disabled={sim.hijau[h.id] || sim.uang < h.harga} onClick={() => beri('beli', aksiPasangHijau(sim, h.id))}>
              {sim.hijau[h.id] ? 'Terpasang' : singkat(h.harga)}
            </button>
          </div>
        ))}
      </section>

      <section className="kartu">
        <Judul info={`Motor membawa satu pesanan sekali jalan, bensin ${rupiah(BENSIN.motor)}. Mobil box membawa ${MUATAN_MOBIL} pesanan sekali jalan, bensin ${rupiah(BENSIN.mobil)}. Ojek online mengantar di cabang yang tidak punya kurir, ${rupiah(ONGKIR_OJOL)} per pesanan.`}>Armada antar</Judul>
        <div className="baris">
          <div className="baris-teks">
            <strong>{sim.kendaraan === 'mobil' ? `Mobil box · ${MUATAN_MOBIL} pesanan sekali jalan` : 'Motor · 1 pesanan sekali jalan'}</strong>
            <span className="kecil">Bensin {singkat(BENSIN[sim.kendaraan])} per perjalanan</span>
          </div>
          <button className="tombol-utama kecil" disabled={sim.kendaraan === 'mobil' || sim.uang < HARGA_MOBIL} onClick={() => beri('beli', aksiBeliMobil(sim))}>
            {sim.kendaraan === 'mobil' ? 'Sudah' : `Mobil ${singkat(HARGA_MOBIL)}`}
          </button>
        </div>
        <div className="baris">
          <div className="baris-teks"><strong>Ojek online</strong><span className="kecil">Untuk cabang tanpa staf antar · {singkat(ONGKIR_OJOL)}/pesanan</span></div>
          <button className={`sakelar${sim.ojol ? ' nyala' : ''}`} role="switch" aria-checked={sim.ojol} aria-label="Ojek online" onClick={() => beri('klik', aksiAturOjol(sim, !sim.ojol))}><span /></button>
        </div>
      </section>

      <section className="kartu">
        <Judul info={`Ganti warna dinding, lantai, dan seragam staf cabang ini, ${rupiah(HARGA_GANTI_GAYA)} per perubahan. Kucing toko berkeliaran di ruang tunggu dan menambah kenyamanan ${NYAMAN_KUCING}.`}>Gaya toko</Judul>
        {(['dinding', 'lantai', 'seragam'] as const).map((bagian) => (
          <div className="baris-warna" key={bagian}>
            <span className="kecil">{bagian === 'dinding' ? 'Dinding' : bagian === 'lantai' ? 'Lantai' : 'Seragam'}</span>
            <div className="deret-warna">
              {WARNA_TOKO[bagian].map((w) => (
                <button
                  key={w}
                  className={`warna-bulat${sim.gaya[bagian] === w ? ' aktif' : ''}`}
                  style={{ background: warnaCss(w) }}
                  aria-label={`Warna ${bagian} ${warnaCss(w)}`}
                  aria-pressed={sim.gaya[bagian] === w}
                  onClick={() => beri('beli', aksiUbahGaya(sim, bagian, w))}
                />
              ))}
            </div>
          </div>
        ))}
        <div className="baris">
          <div className="baris-teks"><strong>Kucing toko 🐈</strong><span className="kecil">{sim.kucing ? 'Sudah tinggal di cabang ini' : `Kenyamanan +${NYAMAN_KUCING}`}</span></div>
          <button className="tombol-utama kecil" disabled={sim.kucing || sim.uang < HARGA_KUCING} onClick={() => beri('beli', aksiBeliKucing(sim))}>
            {sim.kucing ? 'Ada' : `Adopsi ${singkat(HARGA_KUCING)}`}
          </button>
        </div>
      </section>
    </>
  );
}

/** Bagian Bisnis: aplikasi order online, asuransi, dan jual usaha. */
export function SeksiBisnis({ sim, beri }: { sim: SimulasiState; beri: Beri }) {
  const [yakin, setYakin] = useState(false);
  const rating = ratingOnline(sim);
  const alasan = syaratJualUsaha(sim);
  const rawan = RAWAN_BANJIR.filter((l) => sim.cabang.some((c, i) => (i === sim.cabangAktif ? sim.lokasi : c.lokasi) === l));
  return (
    <>
      <section className="kartu">
        <Judul info={`Daftar di aplikasi CuciKu (${rupiah(BIAYA_GABUNG_ONLINE)}) membuat sebagian pesanan datang lewat aplikasi dan pelanggan bertambah 15%. Pesanan online selalu diantar dan kena komisi ${KOMISI_ONLINE * 100}%. Rating di bawah 3,5 membuat aplikasi jarang menampilkan tokomu.`}>Order online CuciKu</Judul>
        <div className="baris">
          <div className="baris-teks">
            <strong>{sim.online.aktif ? 'Terdaftar' : 'Belum terdaftar'}</strong>
            <span className="kecil">{sim.online.ratingJumlah > 0 ? `Rating ${rating.toFixed(1).replace('.', ',')} dari ${sim.online.ratingJumlah} ulasan` : 'Belum ada ulasan aplikasi'}</span>
          </div>
          <button className={sim.online.aktif ? 'tombol kecil' : 'tombol-utama kecil'} disabled={!sim.online.aktif && sim.uang < BIAYA_GABUNG_ONLINE} onClick={() => beri(sim.online.aktif ? 'tolak' : 'beli', aksiGabungOnline(sim, !sim.online.aktif))}>
            {sim.online.aktif ? 'Keluar' : `Daftar ${singkat(BIAYA_GABUNG_ONLINE)}`}
          </button>
        </div>
      </section>

      <section className="kartu">
        <Judul info={`Banjir bisa terjadi di musim hujan, terutama di ${RAWAN_BANJIR.map((l) => infoLokasi(l).nama).join(', ')}. Cabang yang terendam tutup sehari dan mesinnya bisa rusak. Asuransi menanggung perbaikan mesin, premi ${rupiah(PREMI_ASURANSI)} per cabang per hari.`}>Asuransi</Judul>
        <div className="baris">
          <div className="baris-teks">
            <strong>{sim.asuransi ? 'Asuransi aktif' : 'Tanpa asuransi'}</strong>
            <span className="kecil">Premi {singkat(PREMI_ASURANSI * sim.cabang.length)}/hari · {rawan.length > 0 ? `${rawan.length} cabang di kawasan rawan banjir` : 'belum ada cabang di kawasan rawan'}</span>
          </div>
          <button className={`sakelar${sim.asuransi ? ' nyala' : ''}`} role="switch" aria-checked={sim.asuransi} aria-label="Asuransi" onClick={() => beri('klik', aksiAturAsuransi(sim, !sim.asuransi))}><span /></button>
        </div>
      </section>

      <section className="kartu">
        <Judul info={`Jual seluruh jaringan laundry lalu mulai lagi dari nol. Tiap ${rupiah(10000000)} nilai usaha menjadi 1 poin warisan. Tiap poin menambah pendapatan 2% (maksimal 60%) dan modal awal Rp 1 juta (maksimal Rp 30 juta). Butuh level ${LEVEL_JUAL_USAHA} dan 3 cabang.`}>Jual usaha</Judul>
        <div className="ringkasan">
          <div><span className="label">Nilai usaha</span><strong>{singkat(nilaiUsaha(sim))}</strong></div>
          <div><span className="label">Poin bila dijual</span><strong>+{poinJualUsaha(sim)}</strong></div>
          <div><span className="label">Warisan sekarang</span><strong>{sim.warisan.poin} poin · +{Math.round(bonusWarisan(sim) * 100)}%</strong></div>
        </div>
        {alasan ? <p className="kecil">{alasan}</p> : yakin ? (
          <div className="dua-tombol">
            <button className="tombol-utama kecil merah" onClick={() => { setYakin(false); beri('hadiah', aksiJualUsaha(sim)); }}>Ya, jual dan mulai lagi</button>
            <button className="tombol kecil" onClick={() => setYakin(false)}>Batal</button>
          </div>
        ) : (
          <button className="tombol kecil bahaya" onClick={() => setYakin(true)}>Jual usaha</button>
        )}
      </section>
    </>
  );
}

/** Bagian Keuangan: pajak, inflasi, dan KPR. */
export function SeksiKeuangan({ sim }: { sim: SimulasiState }) {
  return (
    <section className="kartu">
      <Judul info={`Pajak UMKM ${PAJAK_UMKM * 100}% dari omzet pesanan ditarik otomatis tiap tanggal 1. Inflasi bulanan menaikkan tarif cucian, deterjen, gaji, sewa, dan tagihan bersama-sama.`}>Pajak, inflasi, dan KPR</Judul>
      <div className="ringkasan">
        <div><span className="label">Omzet bulan ini</span><strong>{singkat(sim.omzetBulan)}</strong></div>
        <div><span className="label">Perkiraan pajak</span><strong>{singkat(sim.omzetBulan * PAJAK_UMKM)}</strong></div>
        <div><span className="label">Total pajak dibayar</span><strong>{singkat(sim.pajakDibayar)}</strong></div>
        <div><span className="label">Indeks harga</span><strong>{sim.indeks.toFixed(3).replace('.', ',')} · {(inflasiTahunan(sim) * 100).toFixed(1).replace('.', ',')}%/thn</strong></div>
      </div>
      {sim.kpr.map((k) => (
        <p className="kecil" key={k.lokasi}>KPR {infoLokasi(k.lokasi).nama}: sisa {rupiah(k.sisa)}, cicilan {singkat(k.cicilan)}/hari.</p>
      ))}
    </section>
  );
}

/** Mini-game: gosok noda dengan mengetuk, atau lipat rapi dengan menekan tepat waktu. */
export function MiniGame({ jenis, pesanan, onSelesai, onBatal }: {
  jenis: 'gosok' | 'lipat';
  pesanan: Pesanan;
  onSelesai: (skor: number) => void;
  onBatal: () => void;
}) {
  const [mulai, setMulai] = useState(() => performance.now());
  // Waktu gosok baru berjalan sejak ketukan pertama.
  const [jalan, setJalan] = useState(jenis !== 'gosok');
  const [ketuk, setKetuk] = useState(0);
  const [sisa, setSisa] = useState(jenis === 'gosok' ? 5 : 0);
  const [posisi, setPosisi] = useState(0);
  const [ronde, setRonde] = useState(0);
  const [kena, setKena] = useState(0);
  const [kabar, setKabar] = useState('');
  const selesai = useRef(false);
  const TARGET = 24;
  const RONDE = 3;

  // Gosok: hitung mundur 5 detik.
  useEffect(() => {
    if (jenis !== 'gosok' || !jalan) return;
    const id = window.setInterval(() => {
      const lewat = (performance.now() - mulai) / 1000;
      const s = Math.max(0, 5 - lewat);
      setSisa(s);
      if (s <= 0 && !selesai.current) {
        selesai.current = true;
        window.clearInterval(id);
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [jenis, mulai, jalan]);

  // Lipat: penanda bergerak bolak-balik, makin cepat tiap ronde.
  useEffect(() => {
    if (jenis !== 'lipat') return;
    let bingkai = 0;
    const jalan = () => {
      const t = (performance.now() - mulai) / 1000;
      setPosisi((Math.sin(t * (2.2 + ronde * 0.7)) + 1) / 2);
      bingkai = requestAnimationFrame(jalan);
    };
    bingkai = requestAnimationFrame(jalan);
    return () => cancelAnimationFrame(bingkai);
  }, [jenis, mulai, ronde]);

  if (jenis === 'gosok') {
    const habis = sisa <= 0;
    const skor = Math.min(1, ketuk / TARGET);
    return (
      <div className="tirai-mini" role="dialog" aria-modal="true" aria-label="Gosok noda">
        <section className="kartu-mini">
          <h2>Gosok noda · {pesanan.kain} {pesanan.nama}</h2>
          <p className="kecil">{habis ? `Selesai! ${ketuk} gosokan.` : jalan ? `Terus ketuk! Sisa ${sisa.toFixed(1).replace('.', ',')} detik.` : 'Ketuk nodanya secepat mungkin selama 5 detik. Waktu mulai saat ketukan pertama.'}</p>
          <button
            className="kain-gosok"
            disabled={habis}
            onClick={() => {
              if (!jalan) { setMulai(performance.now()); setJalan(true); }
              setKetuk((k) => k + 1);
            }}
            aria-label="Gosok"
          >
            {Array.from({ length: Math.max(1, pesanan.noda) }, (_, i) => (
              <span key={i} className="noda-gosok" style={{ opacity: Math.max(0.05, 1 - skor), left: `${30 + i * 18}%`, top: `${35 + (i % 2) * 22}%`, transform: `scale(${1 - skor * 0.6})` }} />
            ))}
            {!habis && ketuk > 0 && <span className="busa" key={ketuk} />}
          </button>
          <div className="bar"><span style={{ width: `${skor * 100}%` }} /></div>
          <div className="dua-tombol">
            {habis ? <button className="tombol-utama" onClick={() => onSelesai(skor)}>Selesai</button> : <button className="tombol" onClick={onBatal}>Batal</button>}
          </div>
        </section>
      </div>
    );
  }

  const zona = [0.4, 0.6];
  const tekan = () => {
    if (ronde >= RONDE) return;
    const pas = posisi >= zona[0] && posisi <= zona[1];
    setKena((k) => k + (pas ? 1 : 0));
    setKabar(pas ? 'Pas! Lipatan rapi.' : 'Meleset, lipatannya miring.');
    setRonde((r) => r + 1);
  };
  const tamat = ronde >= RONDE;
  return (
    <div className="tirai-mini" role="dialog" aria-modal="true" aria-label="Lipat rapi">
      <section className="kartu-mini">
        <h2>Lipat rapi · {pesanan.kain} {pesanan.nama}</h2>
        <p className="kecil">{tamat ? `${kena} dari ${RONDE} lipatan pas.` : `Tekan Lipat saat penanda di zona hijau. Lipatan ${ronde + 1} dari ${RONDE}.`}</p>
        <div className="jalur-lipat">
          <span className="zona-lipat" style={{ left: `${zona[0] * 100}%`, width: `${(zona[1] - zona[0]) * 100}%` }} />
          <span className="penanda-lipat" style={{ left: `${posisi * 100}%` }} />
        </div>
        <p className="kecil">{kabar}</p>
        <div className="dua-tombol">
          {tamat ? <button className="tombol-utama" onClick={() => onSelesai(kena / RONDE)}>Selesai</button> : (
            <>
              <button className="tombol-utama" onClick={tekan}>Lipat</button>
              <button className="tombol" onClick={onBatal}>Batal</button>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
