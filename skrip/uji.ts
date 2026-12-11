import { aksiAntar, aksiBatal, aksiBayarPinjaman, aksiBeliDeterjen, aksiBeliMesin, aksiBeliStaf, aksiMulai, aksiPerbaiki, aksiPinjam, aksiTerima, aksiUbahProfil, aksiUpgradeRuangan, buatAwal, kapasitasRuangan, level, menitBerikut, totalTagihan, TARIF_SIAGA } from '../src/mesin/simulasi';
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

// Tanpa staf, pesanan tetap menunggu untuk dimasukkan manual.
const awal = buatAwal(77);
const tawaran = awal.pesanan.find((p) => p.status === 'tawaran' && p.kg <= 8)!;
const diterima = aksiTerima(awal, tawaran.id).state;
const pesananManual = diterima.pesanan.find((p) => p.id === tawaran.id)!;
const cuci = diterima.mesin.find((m) => m.jenis === 'cuci')!;
const manualOk = pesananManual.status === 'antrian' && cuci.pesananId === null;
console.log('tanpa staf (manual):', manualOk ? 'LULUS' : 'GAGAL');
if (!manualOk) process.exit(1);

// Dengan staf, tiga tahap berjalan otomatis.
let berstaf = aksiBeliStaf(diterima).state;
const pesananStaf = berstaf.pesanan.find((p) => p.id === tawaran.id)!;
const cuciStaf = berstaf.mesin.find((m) => m.jenis === 'cuci')!;
const mulaiOk = cuciStaf.pesananId === tawaran.id && pesananStaf.status === 'proses';
console.log('staf isi cuci:', mulaiOk ? 'LULUS' : 'GAGAL');
if (!mulaiOk) process.exit(1);

let keringOtomatis = false;
for (let i = 0; i < 200; i += 1) {
  berstaf = menitBerikut(berstaf);
  const p = berstaf.pesanan.find((q) => q.id === tawaran.id);
  const kering = berstaf.mesin.find((m) => m.jenis === 'kering');
  if (kering?.pesananId === tawaran.id || (p && p.fase >= 2)) { keringOtomatis = true; break; }
}
console.log('staf lanjut ke kering:', keringOtomatis ? 'LULUS' : 'GAGAL');
if (!keringOtomatis) process.exit(1);

let setrikaOtomatis = false;
for (let i = 0; i < 300; i += 1) {
  berstaf = menitBerikut(berstaf);
  const p = berstaf.pesanan.find((q) => q.id === tawaran.id);
  const setrika = berstaf.mesin.find((m) => m.jenis === 'setrika');
  if (setrika?.pesananId === tawaran.id || (p && (p.fase >= 3 || p.status === 'siap'))) { setrikaOtomatis = true; break; }
}
console.log('staf lanjut ke setrika:', setrikaOtomatis ? 'LULUS' : 'GAGAL');
if (!setrikaOtomatis) process.exit(1);

// Tagihan listrik, air, sewa, dan gaji harus menumpuk lalu dibayar.
let tagihan = buatAwal(999);
for (let i = 0; i < 1440; i += 1) tagihan = menitBerikut(tagihan);
const tagihanOk = tagihan.biayaDibayar > 0 && tagihan.catatan.some((c) => c.includes('Tagihan harian dibayar'));
console.log('tagihan harian:', tagihanOk ? 'LULUS' : 'GAGAL', '| dibayar', Math.round(tagihan.biayaDibayar).toLocaleString('id-ID'));
if (!tagihanOk) process.exit(1);

// Pesanan yang tidak muat mesin bisa dibatalkan.
const awalBatal = buatAwal(313);
const berat = awalBatal.pesanan.find((p) => p.status === 'tawaran');
if (berat) {
  berat.kg = 9;
  const diterimaBatal = aksiTerima(awalBatal, berat.id).state;
  const dibatalkan = aksiBatal(diterimaBatal, berat.id).state;
  const q = dibatalkan.pesanan.find((x) => x.id === berat.id)!;
  const batalOk = q.status === 'batal' && dibatalkan.telat === 0 && dibatalkan.reputasi === 48;
  console.log('batal pesanan berat:', batalOk ? 'LULUS' : 'GAGAL', '| reputasi', dibatalkan.reputasi);
  if (!batalOk) process.exit(1);
}

// Tagihan berjalan tidak boleh negatif atau NaN.
console.log('tagihan berjalan akhir:', Number.isFinite(totalTagihan(tagihan)) ? 'LULUS' : 'GAGAL');

// Bank, profil, level, dan reset.
const bank0 = buatAwal(555);
const bank1 = aksiPinjam(bank0, 5000000).state;
const bank2 = aksiBayarPinjaman(bank1, 1000000).state;
const bankOk = bank1.pinjaman === 5000000 && bank1.uang === bank0.uang + 5000000
  && bank2.pinjaman === 4000000 && bank2.uang === bank1.uang - 1000000;
console.log('pinjam dan cicil bank:', bankOk ? 'LULUS' : 'GAGAL');
if (!bankOk) process.exit(1);

const profil = aksiUbahProfil(bank2, 'Dwi', 'Laundry Cecil').state;
const profilOk = profil.profil.nama === 'Dwi' && profil.profil.laundry === 'Laundry Cecil' && level(profil) === 1;
console.log('edit profil dan level:', profilOk ? 'LULUS' : 'GAGAL');
if (!profilOk) process.exit(1);

const reset = buatAwal(777);
const resetOk = reset.uang === 5000000 && reset.pinjaman === 0 && reset.profil.nama === 'Pemilik' && reset.pesanan.filter((p) => p.status === 'tawaran').length === 3;
console.log('reset ke awal:', resetOk ? 'LULUS' : 'GAGAL');
if (!resetOk) process.exit(1);

// Ruangan berbanding lurus dengan level dan membatasi jumlah mesin.
const r0 = buatAwal(4242);
console.log('kapasitas awal:', kapasitasRuangan(r0), '| level', level(r0));
const penuh = aksiBeliMesin(r0, 'cuci');
const penuhOk = penuh.state === r0 && kapasitasRuangan(r0) === 3;
console.log('ruangan penuh menolak mesin:', penuhOk ? 'LULUS' : 'GAGAL');
if (!penuhOk) process.exit(1);

let r1 = structuredClone(r0);
r1.selesai = 5;
r1.uang = 20000000;
const r2 = aksiUpgradeRuangan(r1).state;
const naikOk = r2.ruangan === 2 && kapasitasRuangan(r2) === 6 && level(r2) === 2;
console.log('upgrade ruangan ikut level:', naikOk ? 'LULUS' : 'GAGAL', '| kapasitas', kapasitasRuangan(r2));
if (!naikOk) process.exit(1);

const r3 = aksiBeliMesin(r2, 'cuci').state;
const beliOk = r3.mesin.length === 4;
console.log('beli mesin setelah upgrade:', beliOk ? 'LULUS' : 'GAGAL');
if (!beliOk) process.exit(1);

// Listrik dan air mengikuti pemakaian alat.
let menganggur = buatAwal(8080);
for (let i = 0; i < 60; i += 1) menganggur = menitBerikut(menganggur);
const siagaOk = menganggur.tagihanAir === 0 && Math.abs(menganggur.tagihanListrik - 3 * TARIF_SIAGA * 60) < 1;
console.log('60 menit tanpa alat jalan:', siagaOk ? 'LULUS' : 'GAGAL', '| listrik', menganggur.tagihanListrik, '| air', menganggur.tagihanAir);
if (!siagaOk) process.exit(1);

let bekerja = buatAwal(8081);
const t = bekerja.pesanan.find((p) => p.status === 'tawaran')!;
t.kg = 8;
bekerja = aksiTerima(bekerja, t.id).state;
const mesinCuci = bekerja.mesin.find((m) => m.jenis === 'cuci')!;
bekerja = aksiMulai(bekerja, t.id, mesinCuci.id).state;
for (let i = 0; i < 60; i += 1) bekerja = menitBerikut(bekerja);
const pakaiOk = bekerja.tagihanListrik > menganggur.tagihanListrik && bekerja.tagihanAir > 0;
console.log('60 menit mesin cuci jalan:', pakaiOk ? 'LULUS' : 'GAGAL', '| listrik', bekerja.tagihanListrik, '| air', bekerja.tagihanAir);
if (!pakaiOk) process.exit(1);

// Tidak boleh ada jalan buntu: beli mesin butuh ruangan, upgrade ruangan butuh level.
const jalan0 = buatAwal(6060);
const jalan1 = aksiUpgradeRuangan(jalan0).state;
const bukaOk = jalan1.ruangan === 2 && kapasitasRuangan(jalan1) === 6 && level(jalan1) === 1;
console.log('upgrade pertama tanpa level:', bukaOk ? 'LULUS' : 'GAGAL');
if (!bukaOk) process.exit(1);

const jalan2 = aksiBeliMesin(jalan1, 'cuci').state;
const beliLagiOk = jalan2.mesin.length === 4;
console.log('beli mesin setelah upgrade pertama:', beliLagiOk ? 'LULUS' : 'GAGAL');
if (!beliLagiOk) process.exit(1);

const jalan3 = aksiUpgradeRuangan(jalan2);
const gerbangOk = jalan3.state === jalan2 && jalan3.pesan.includes('Butuh level 2');
console.log('upgrade kedua tetap dijaga level:', gerbangOk ? 'LULUS' : 'GAGAL', '|', jalan3.pesan);
if (!gerbangOk) process.exit(1);
