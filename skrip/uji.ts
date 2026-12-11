import { aksiAntar, aksiBeliDeterjen, aksiMulai, aksiPerbaiki, aksiTerima, buatAwal, menitBerikut } from '../src/mesin/simulasi';
import { TAHAP } from '../src/mesin/tipe';
import type { SimulasiState } from '../src/mesin/tipe';

function putar(s: SimulasiState): SimulasiState {
  let x = s;
  for (const p of x.pesanan.filter((q) => q.status === 'tawaran')) x = aksiTerima(x, p.id).state;
  for (const p of x.pesanan.filter((q) => q.status === 'siap')) x = aksiAntar(x, p.id).state;
  for (const m of x.mesin.filter((q) => q.rusak)) x = aksiPerbaiki(x, m.id).state;
  for (const p of x.pesanan.filter((q) => q.status === 'antrian')) {
    const m = x.mesin.find((q) => q.jenis === TAHAP[p.fase] && !q.rusak && q.pesananId === null && q.kapasitas >= p.kg);
    if (m) x = aksiMulai(x, p.id, m.id).state;
  }
  if (x.deterjen === 0 && x.uang > 5000000) x = aksiBeliDeterjen(x).state;
  return menitBerikut(x);
}

const hasil = Array.from({ length: 100 }, (_, i) => {
  let s = buatAwal(1000 + i * 13);
  for (let j = 0; j < 600; j += 1) s = putar(s);
  return s;
});

const rata = (f: (s: SimulasiState) => number) => hasil.reduce((t, s) => t + f(s), 0) / hasil.length;
console.log('kampanye     :', hasil.length, 'x 600 menit');
console.log('rata uang    :', (rata((s) => s.uang) / 1e6).toFixed(1), 'jt');
console.log('rata reputasi:', rata((s) => s.reputasi).toFixed(1));
console.log('rata selesai :', rata((s) => s.selesai).toFixed(1));
console.log('rata telat   :', rata((s) => s.telat).toFixed(1));
console.log('rata mesin   :', rata((s) => s.mesin.length).toFixed(1));
const nan = hasil.some((s) => !Number.isFinite(s.uang) || !Number.isFinite(s.reputasi));
const rusak = hasil.some((s) => s.pesanan.some((p) => p.status === 'proses' && p.mesinId === null));
console.log(rusak ? 'HASIL: GAGAL (pesanan tanpa mesin)' : nan ? 'HASIL: GAGAL (NaN)' : 'HASIL: LULUS');
if (nan || rusak) process.exit(1);

// Menerima pelanggan harus otomatis mengisi mesin cuci yang kosong.
const awal = buatAwal(77);
const tawaran = awal.pesanan.find((p) => p.status === 'tawaran' && p.kg <= 8)!;
const diterima = aksiTerima(awal, tawaran.id).state;
const mesinCuci = diterima.mesin.find((m) => m.jenis === 'cuci')!;
const pesanan = diterima.pesanan.find((p) => p.id === tawaran.id)!;
console.log(
  'auto isi:',
  mesinCuci.pesananId === tawaran.id && pesanan.status === 'proses' ? 'LULUS' : 'GAGAL',
);
if (mesinCuci.pesananId !== tawaran.id || pesanan.status !== 'proses') process.exit(1);
