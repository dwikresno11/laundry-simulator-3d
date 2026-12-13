import { useState } from 'react';
import type { HasilAksi, PeranStaf, SimulasiState } from './mesin/tipe';
import {
  BIAYA_ACARA_TIM,
  BONUS_STAF,
  GAJI_LEMBUR,
  GAJI_MANAJER_INTERNAL,
  HARGA_KOIN,
  HARGA_LOKER,
  HARGA_MALAM,
  ISI_STOK,
  KENAIKAN_GAJI,
  MAKS_KOIN,
  NAMA_PERAN,
  PRODUK_LOKET,
  TARIF_KOIN,
  TEMPAT_LOKER,
  aksiAcaraTim,
  aksiBatalLiburan,
  aksiJadwalLiburan,
  alasanTolakLiburan,
  biayaLiburan,
  kalender,
  MAKS_HARI_JADWAL,
  NAMA_HARI,
  TUJUAN_LIBURAN,
  aksiAturShiftMalam,
  aksiBeliKoin,
  aksiBonusStaf,
  aksiJawabGaji,
  aksiPasangLoker,
  aksiPromosiManajer,
  aksiServisKoin,
  aksiStokProduk,
  biayaServisKoin,
  hari,
  infoLokasi,
  jamMalam,
  jumlahStaf,
  kondisiKoin,
  levelStaf,
} from './mesin/simulasi';
import type { EfekAksi } from './suara';
import { Judul, rupiah, singkat } from './ui';

type Beri = (efek: EfekAksi, hasil: HasilAksi) => void;

const PERAN: PeranStaf[] = ['laundry', 'antar', 'kasir'];

/** Shift malam, mesin koin swalayan, loker titip, dan produk di loket. */
export function SeksiOperasional({ sim, beri }: { sim: SimulasiState; beri: Beri }) {
  const koin = sim.koin ?? { jumlah: 0, aus: 0 };
  const kondisi = kondisiKoin(sim);
  const servis = biayaServisKoin(sim);
  const lokerSini = (sim.loker ?? []).filter((l) => l.cabang === sim.lokasi).length;
  return (
    <>
      <section className="kartu">
        <Judul info={`Toko buka sampai jam 24.00. Pesanan malam ${Math.round((HARGA_MALAM - 1) * 100)}% lebih mahal, tapi tiap staf dibayar lembur ${rupiah(GAJI_LEMBUR)} per hari, lebih cepat lelah, dan semangatnya turun tiap pagi.`}>Shift malam</Judul>
        <div className="baris-setelan">
          <span>
            {sim.shiftMalam ? 'Buka 07.00–24.00' : 'Buka 07.00–21.00'}
            <span className="kecil blok">{sim.shiftMalam && jamMalam(sim) ? 'Shift malam sedang berjalan' : `Lembur ${singkat(GAJI_LEMBUR)} per staf per hari`}</span>
          </span>
          <button
            className={`sakelar${sim.shiftMalam ? ' nyala' : ''}`}
            role="switch"
            aria-checked={sim.shiftMalam}
            aria-label="Shift malam"
            disabled={sim.shiftMalam && jamMalam(sim)}
            onClick={() => beri('klik', aksiAturShiftMalam(sim, !sim.shiftMalam))}
          >
            <span />
          </button>
        </div>
      </section>

      <section className="kartu">
        <Judul info={`Pelanggan mencuci sendiri di mesin koin tanpa staf, sekitar ${rupiah(TARIF_KOIN)} per pakai. Mesin koin pelan-pelan aus; di bawah 30% pendapatannya separuh. Maksimal ${MAKS_KOIN} per cabang.`}>Laundry koin</Judul>
        <div className="baris">
          <div className="baris-teks">
            <strong>{koin.jumlah}/{MAKS_KOIN} mesin koin</strong>
            <span className={`kecil${koin.jumlah > 0 && kondisi < 40 ? ' kurang' : ''}`}>{koin.jumlah > 0 ? `Kondisi ${kondisi}%` : 'Pendapatan pasif tanpa staf'}</span>
          </div>
          <div className="dua-tombol">
            {servis > 0 && (
              <button className="tombol kecil" disabled={sim.uang < servis} onClick={() => beri('perbaiki', aksiServisKoin(sim))}>Servis {singkat(servis)}</button>
            )}
            <button className="tombol-utama kecil" disabled={koin.jumlah >= MAKS_KOIN || sim.uang < HARGA_KOIN} onClick={() => beri('beli', aksiBeliKoin(sim))}>
              {koin.jumlah >= MAKS_KOIN ? 'Penuh' : `Beli ${singkat(HARGA_KOIN)}`}
            </button>
          </div>
        </div>
      </section>

      <section className="kartu">
        <Judul info="Loker titip di tempat ramai. Tiap pagi titipan cucian dari loker masuk ke cabang yang memasangnya dan diantar balik ke loker.">Loker titip</Judul>
        {lokerSini > 0 && <p className="kecil">{lokerSini} loker mengirim titipan ke {infoLokasi(sim.lokasi).nama}.</p>}
        {TEMPAT_LOKER.map((t) => {
          const ada = (sim.loker ?? []).find((l) => l.tempat === t.id);
          return (
            <div className="baris" key={t.id}>
              <div className="baris-teks">
                <strong>{t.nama}</strong>
                <span className="kecil">{ada ? `Terpasang · cabang ${infoLokasi(ada.cabang).nama}` : 'Titipan tiap pagi'}</span>
              </div>
              <button className="tombol-utama kecil" disabled={!!ada || sim.uang < HARGA_LOKER} onClick={() => beri('beli', aksiPasangLoker(sim, t.id))}>
                {ada ? 'Terpasang' : `Pasang ${singkat(HARGA_LOKER)}`}
              </button>
            </div>
          );
        })}
      </section>

      <section className="kartu">
        <Judul info={`Pelanggan yang mengambil cucian di loket kadang membeli produk. Kasir ramah lebih sering berhasil menjual. Stok dibeli ${ISI_STOK} sekaligus.`}>Jualan di loket</Judul>
        {(sim.produkTerjual ?? 0) > 0 && <p className="kecil">{sim.produkTerjual} produk terjual.</p>}
        {PRODUK_LOKET.map((p) => {
          const stok = sim.produk?.[p.id] ?? 0;
          const modal = Math.round(p.modal * ISI_STOK * (sim.indeks ?? 1));
          return (
            <div className="baris" key={p.id}>
              <div className="baris-teks">
                <strong>{p.nama}</strong>
                <span className={`kecil${stok === 0 ? ' kurang' : ''}`}>Stok {stok} · jual {singkat(p.harga)}</span>
              </div>
              <button className="tombol-utama kecil" disabled={sim.uang < modal} onClick={() => beri('beli', aksiStokProduk(sim, p.id))}>
                +{ISI_STOK} · {singkat(modal)}
              </button>
            </div>
          );
        })}
      </section>
    </>
  );
}

/** Semangat staf: bonus, acara tim, permintaan naik gaji, dan promosi jadi manajer. */
export function SeksiSemangat({ sim, beri }: { sim: SimulasiState; beri: Beri }) {
  const peran = PERAN.filter((r) => jumlahStaf(sim, r) > 0);
  if (peran.length === 0 && (sim.permintaanGaji ?? []).length === 0) return null;
  const total = PERAN.reduce((t, r) => t + jumlahStaf(sim, r), 0);
  const h = hari(sim.menit);
  const acaraLagi = (sim.hariAcaraTim ?? -99) + 7;
  return (
    <section className="kartu">
      <Judul info={`Semangat naik sedikit tiap pagi, turun karena shift malam dan staf yang kelelahan. Di bawah 45 staf minta naik gaji ${rupiah(KENAIKAN_GAJI)} per orang per hari, di bawah 30 bisa mogok sehari, di bawah 15 bisa mengundurkan diri. Semangat tinggi membuat kerja lebih cepat. Staf dengan skill 4 bisa dipromosikan jadi manajer cabang bergaji ${rupiah(GAJI_MANAJER_INTERNAL)}.`}>Semangat staf</Judul>
      {sim.mogok && <p className="kecil kurang">{NAMA_PERAN[sim.mogok]} mogok hari ini. Bonus atau acara tim mengakhiri mogok.</p>}
      {peran.map((r) => {
        const info = sim.stafInfo[r];
        const nilai = Math.round(info.semangat ?? 70);
        const bisaPromosi = !sim.manajer && levelStaf(info.xp) >= 4;
        return (
          <div className="baris" key={r}>
            <div className="baris-teks">
              <strong>{NAMA_PERAN[r]} · semangat {nilai}</strong>
              <div className={`bar energi${nilai < 45 ? ' lelah' : ''}`}><span style={{ width: `${nilai}%` }} /></div>
            </div>
            {bisaPromosi && (
              <button className="tombol kecil" disabled={sim.uang < 300000} onClick={() => beri('beli', aksiPromosiManajer(sim, r))}>Jadikan manajer {singkat(300000)}</button>
            )}
          </div>
        );
      })}
      {(sim.permintaanGaji ?? []).map((p) => (
        <div className="baris" key={p.id}>
          <div className="baris-teks">
            <strong>{NAMA_PERAN[p.peran]} minta naik gaji</strong>
            <span className="kecil">+{singkat(KENAIKAN_GAJI)} per orang per hari · cabang {infoLokasi(p.lokasi).nama}</span>
          </div>
          <div className="dua-tombol">
            <button className="tombol-utama kecil" onClick={() => beri('beli', aksiJawabGaji(sim, p.id, true))}>Setuju</button>
            <button className="tombol kecil" onClick={() => beri('tolak', aksiJawabGaji(sim, p.id, false))}>Tolak</button>
          </div>
        </div>
      ))}
      {total > 0 && (
        <div className="dua-tombol">
          <button className="tombol-utama kecil" disabled={sim.hariBonus === h || sim.uang < BONUS_STAF * total} onClick={() => beri('beli', aksiBonusStaf(sim))}>
            {sim.hariBonus === h ? 'Bonus sudah dibagi' : `Bonus ${singkat(BONUS_STAF * total)} · +20`}
          </button>
          <button className="tombol kecil" disabled={h < acaraLagi || sim.uang < BIAYA_ACARA_TIM} onClick={() => beri('beli', aksiAcaraTim(sim))}>
            {h < acaraLagi ? `Acara tim lagi hari ${acaraLagi}` : `Acara tim ${singkat(BIAYA_ACARA_TIM)} · +35`}
          </button>
        </div>
      )}
    </section>
  );
}

function namaHari(h: number): string {
  const k = kalender(h);
  return `${NAMA_HARI[(h - 1) % 7]}, tgl ${k.tanggal}`;
}

/** Jadwalkan liburan bersama: semua cabang tutup sehari, staf kembali bersemangat. */
export function SeksiLiburan({ sim, beri }: { sim: SimulasiState; beri: Beri }) {
  const sekarang = hari(sim.menit);
  const [tujuan, setTujuan] = useState<string>('puncak');
  const [h, setH] = useState(sekarang + 1);
  const pilih = Math.min(sekarang + MAKS_HARI_JADWAL, Math.max(sekarang + 1, h));
  const alasan = alasanTolakLiburan(sim, pilih);
  const biaya = biayaLiburan(sim, tujuan);
  const l = sim.liburan;
  const sabtu = sekarang + ((5 - ((sekarang - 1) % 7) + 7) % 7 || 7);
  return (
    <section className="kartu">
      <Judul info={`Semua cabang tutup sehari penuh. Pesanan yang belum selesai ditunda sehari tanpa denda, tawaran hari itu tidak datang, dan tidak ada tagihan harian. Staf kembali dengan energi penuh dan semangat naik. Bisa dijadwalkan sampai ${MAKS_HARI_JADWAL} hari ke depan, tapi tidak di tanggal 1. Batal mengembalikan 80% biaya.`}>Liburan bersama</Judul>
      {l ? (
        <div className="baris">
          <div className="baris-teks">
            <strong>{TUJUAN_LIBURAN[l.tujuan]?.nama} · hari {l.hari}</strong>
            <span className="kecil">{namaHari(l.hari)} · {l.hari - sekarang === 1 ? 'besok' : `${l.hari - sekarang} hari lagi`} · dibayar {singkat(l.biaya)}</span>
          </div>
          <button className="tombol kecil" onClick={() => beri('tolak', aksiBatalLiburan(sim))}>Batalkan</button>
        </div>
      ) : (
        <p className="kecil">Belum ada liburan terjadwal{(sim.jumlahLiburan ?? 0) > 0 ? ` · sudah ${sim.jumlahLiburan} kali liburan` : ''}.</p>
      )}
      <div className="pilih-tujuan">
        {Object.entries(TUJUAN_LIBURAN).map(([id, tj]) => (
          <button key={id} className={`kartu-tujuan${tujuan === id ? ' aktif' : ''}`} aria-pressed={tujuan === id} onClick={() => setTujuan(id)}>
            <strong>{tj.nama}</strong>
            <span className="kecil">{singkat(biayaLiburan(sim, id))} · semangat +{tj.semangat}{tj.reputasi ? ` · reputasi +${tj.reputasi}` : ''}</span>
          </button>
        ))}
      </div>
      <p className="kecil">{TUJUAN_LIBURAN[tujuan].ket}</p>
      <div className="baris-setelan">
        <span>Hari {pilih}<span className="kecil blok">{namaHari(pilih)}</span></span>
        <div className="dua-tombol">
          <button className="tombol kecil" aria-label="Hari sebelumnya" disabled={pilih <= sekarang + 1} onClick={() => setH(pilih - 1)}>−</button>
          <button className="tombol kecil" onClick={() => setH(sekarang + 1)}>Besok</button>
          <button className="tombol kecil" onClick={() => setH(sabtu)}>Sabtu</button>
          <button className="tombol kecil" aria-label="Hari berikutnya" disabled={pilih >= sekarang + MAKS_HARI_JADWAL} onClick={() => setH(pilih + 1)}>+</button>
        </div>
      </div>
      {alasan && <p className="kecil kurang">{alasan}</p>}
      <button className="tombol-utama lebar" disabled={!!alasan || sim.uang + (l?.biaya ?? 0) < biaya} onClick={() => beri('beli', aksiJadwalLiburan(sim, pilih, tujuan))}>
        {l ? 'Ganti jadwal' : 'Jadwalkan'} liburan ke {TUJUAN_LIBURAN[tujuan].nama} · {singkat(biaya)}
      </button>
    </section>
  );
}
