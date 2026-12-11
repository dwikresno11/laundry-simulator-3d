import { NAIK_REPUTASI, peluangPelanggan, aksiAntar, aksiBatal, aksiBayarPinjaman, aksiBeliDeterjen, aksiBeliMesin, aksiBeliStaf, aksiMulai, aksiPerbaiki, aksiPinjam, aksiPromosi, aksiRekrut, aksiTerima, aksiTutupLaporan, aksiUbahProfil, aksiUpgradeRuangan, buatAwal, hari, kapasitasRuangan, level, menitBerikut, totalTagihan, waktu, TARIF_SIAGA, GAJI_HARIAN, PAKET_PROMOSI } from '../src/mesin/simulasi';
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
for (let i = 0; i < 900; i += 1) {
  if (tagihan.laporanTerakhir) tagihan = aksiTutupLaporan(tagihan).state;
  else tagihan = menitBerikut(tagihan);
}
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

// Jam buka 07.00 sampai 21.00 dan laporan keuangan saat tutup.
console.log('jam buka:', waktu(0), '| jam tutup:', waktu(840));
let tutup = buatAwal(3131);
for (let i = 0; i < 840; i += 1) tutup = menitBerikut(tutup);
const lapor = tutup.laporanTerakhir;
const tutupOk = !!lapor && lapor.hari === 1 && lapor.sewa > 0 && lapor.gaji === 0
  && waktu(tutup.menit) === '07:00' && hari(tutup.menit) === 2;
console.log('popup laporan jam 21.00:', tutupOk ? 'LULUS' : 'GAGAL', '|', lapor ? `laba ${lapor.laba}` : 'tidak ada');
if (!tutupOk) process.exit(1);

const diam = menitBerikut(tutup);
console.log('waktu jeda saat popup:', diam === tutup ? 'LULUS' : 'GAGAL');
if (diam !== tutup) process.exit(1);
const bukaLagi = aksiTutupLaporan(tutup).state;
console.log('buka lagi:', bukaLagi.laporanTerakhir === null && menitBerikut(bukaLagi).menit === bukaLagi.menit + 1 ? 'LULUS' : 'GAGAL');
if (bukaLagi.laporanTerakhir !== null) process.exit(1);

// Gaji staf per hari.
let gaji = buatAwal(4141);
gaji = aksiBeliStaf(gaji).state;
for (let i = 0; i < 840; i += 1) gaji = menitBerikut(gaji);
const gajiOk = gaji.laporanTerakhir?.gaji === GAJI_HARIAN;
console.log('gaji staf per hari:', gajiOk ? 'LULUS' : 'GAGAL', '|', gaji.laporanTerakhir?.gaji);
if (!gajiOk) process.exit(1);

// Promosi menaikkan peluang pelanggan lalu berakhir.
const promoPaket = PAKET_PROMOSI[0];
let promo = buatAwal(5151);
promo = aksiPromosi(promo, promoPaket.id).state;
const promoAwalOk = promo.promosiSisa === promoPaket.durasi && promo.promosiTingkat === promoPaket.tambah && promo.promosiHari === promoPaket.biaya;
console.log('promosi aktif:', promoAwalOk ? 'LULUS' : 'GAGAL');
if (!promoAwalOk) process.exit(1);
for (let i = 0; i < promoPaket.durasi; i += 1) promo = menitBerikut(promo);
const promoSelesaiOk = promo.promosiSisa === 0 && promo.promosiTingkat === 0;
console.log('promosi berakhir:', promoSelesaiOk ? 'LULUS' : 'GAGAL');
if (!promoSelesaiOk) process.exit(1);

function jumlahTawaran(seed: number, denganPromosi: boolean): number {
  let x = buatAwal(seed);
  if (denganPromosi) x = aksiPromosi(x, promoPaket.id).state;
  for (let i = 0; i < 240; i += 1) x = menitBerikut(x);
  return x.pesanan.filter((q) => q.status === 'tawaran').length + x.jumlahPesanan;
}
const tanpa = jumlahTawaran(6161, false);
const dengan = jumlahTawaran(6161, true);
console.log('promosi datangkan pelanggan:', dengan > tanpa ? 'LULUS' : 'GAGAL', '| tanpa', tanpa, 'dengan', dengan);
if (dengan <= tanpa) process.exit(1);

// Dua peran staf, rekrut sekali, gaji dan antar otomatis.
let peran = buatAwal(7171);
peran = aksiRekrut(peran, 'antar').state;
const peranOk = peran.stafAntar === 1 && peran.stafLaundry === 0 && aksiRekrut(peran, 'antar').state === peran;
console.log('rekrut staf antar sekali:', peranOk ? 'LULUS' : 'GAGAL');
if (!peranOk) process.exit(1);

peran = aksiRekrut(peran, 'laundry').state;
for (let i = 0; i < 840; i += 1) peran = menitBerikut(peran);
const gajiDuaOk = peran.laporanTerakhir?.gaji === GAJI_HARIAN * 2;
console.log('gaji dua staf:', gajiDuaOk ? 'LULUS' : 'GAGAL', '|', peran.laporanTerakhir?.gaji);
if (!gajiDuaOk) process.exit(1);

let antar = buatAwal(7272);
antar = aksiRekrut(antar, 'antar').state;
const siap = antar.pesanan[0];
siap.status = 'siap';
siap.fase = 3;
siap.diantar = true;
const uangSebelum = antar.uang;
const selesaiSebelum = antar.selesai;
antar = menitBerikut(antar);
const antarOk = antar.selesai === selesaiSebelum + 1 && antar.uang > uangSebelum;
console.log('staf antar otomatis:', antarOk ? 'LULUS' : 'GAGAL');
if (!antarOk) process.exit(1);

// Kuota seimbang per jenis mesin.
let kuota = aksiUpgradeRuangan(buatAwal(9090)).state;
kuota = aksiBeliMesin(kuota, 'cuci').state;
const tolak = aksiBeliMesin(kuota, 'cuci');
const boleh = aksiBeliMesin(kuota, 'kering').state;
const kuotaOk = tolak.state === kuota && tolak.pesan.includes('Kuota') && boleh !== kuota && boleh.mesin.filter((m) => m.jenis === 'kering').length === 2;
console.log('kuota per jenis:', kuotaOk ? 'LULUS' : 'GAGAL', '|', tolak.pesan);
if (!kuotaOk) process.exit(1);

// Reputasi naik pelan, tapi reputasi 100 mendatangkan banyak pelanggan tanpa iklan.
let rep = buatAwal(8181);
const p50 = peluangPelanggan(rep);
rep.reputasi = 100;
const p100 = peluangPelanggan(rep);
const promoMaks = PAKET_PROMOSI[PAKET_PROMOSI.length - 1].tambah;
const repOk = p100 >= p50 * 2.5 && p100 > p50 + promoMaks;
console.log('reputasi 100 tanpa iklan:', repOk ? 'LULUS' : 'GAGAL', '| rep50', p50.toFixed(4), 'rep100', p100.toFixed(4), 'promo maks', promoMaks);
if (!repOk) process.exit(1);

let pelan = buatAwal(8282);
const orderSiap = pelan.pesanan[0];
orderSiap.status = 'siap';
orderSiap.fase = 3;
orderSiap.tenggat = pelan.menit + 60;
const repSebelum = pelan.reputasi;
pelan = aksiAntar(pelan, orderSiap.id).state;
const pelanOk = Math.abs(pelan.reputasi - repSebelum - NAIK_REPUTASI) < 0.001;
console.log('naik reputasi pelan:', pelanOk ? 'LULUS' : 'GAGAL', '| +', (pelan.reputasi - repSebelum).toFixed(2));
if (!pelanOk) process.exit(1);

// Pelanggan memilih diantar atau menunggu. Staf antar hanya mengantar pesanan antar-rumah.
let pilihan = buatAwal(4545);
for (let i = 0; i < 3000; i += 1) {
  pilihan = menitBerikut(pilihan);
  if (pilihan.laporanTerakhir) pilihan = aksiTutupLaporan(pilihan).state;
}
const semuaPunyaPilihan = pilihan.pesanan.every((p) => typeof p.diantar === 'boolean');
const adaDua = pilihan.pesanan.some((p) => p.diantar) && pilihan.pesanan.some((p) => !p.diantar);
let tunggu = aksiRekrut(buatAwal(4646), 'antar').state;
const ambil = tunggu.pesanan[0];
ambil.status = 'siap';
ambil.fase = 3;
ambil.diantar = false;
ambil.tenggat = tunggu.menit + 200;
tunggu = menitBerikut(tunggu);
const masihMenunggu = tunggu.pesanan.find((p) => p.id === ambil.id)?.status === 'siap';
const serah = aksiAntar(tunggu, ambil.id);
const serahOk = serah.state.selesai === tunggu.selesai + 1 && serah.pesan.includes('loket');
const pilihanOk = semuaPunyaPilihan && adaDua && masihMenunggu && serahOk;
console.log('antar atau ambil sendiri:', pilihanOk ? 'LULUS' : 'GAGAL', '|', { semuaPunyaPilihan, adaDua, masihMenunggu, serahOk });
if (!pilihanOk) process.exit(1);

// Staf kasir menerima tawaran otomatis bila ada mesin cuci yang muat, dan digaji per hari.
let kasir = buatAwal(5151);
const tawaranAwal = kasir.pesanan.filter((p) => p.status === 'tawaran').length;
const tanpaKasir = menitBerikut(kasir).pesanan.some((p) => p.status === 'tawaran');
kasir = aksiRekrut(kasir, 'kasir').state;
const kasirTerima = kasir.pesanan.every((p) => p.status !== 'tawaran' || p.kg > Math.max(...kasir.mesin.filter((m) => m.jenis === 'cuci').map((m) => m.kapasitas)));
const kasirSekali = aksiRekrut(kasir, 'kasir').state === kasir;
for (let i = 0; i < 840; i += 1) kasir = menitBerikut(kasir);
const gajiKasir = kasir.laporanTerakhir?.gaji === GAJI_HARIAN;
let serahKasir = aksiRekrut(buatAwal(5252), 'kasir').state;
const tunggu2 = serahKasir.pesanan[0];
tunggu2.status = 'siap';
tunggu2.fase = 3;
tunggu2.diantar = false;
tunggu2.tenggat = serahKasir.menit + 200;
const selesaiKasir = serahKasir.selesai;
serahKasir = menitBerikut(serahKasir);
const kasirSerah = serahKasir.selesai === selesaiKasir + 1;
const kasirOk = kasirSerah && tawaranAwal > 0 && tanpaKasir && kasirTerima && kasirSekali && gajiKasir && kasir.stafKasir === 1;
console.log('staf kasir terima otomatis:', kasirOk ? 'LULUS' : 'GAGAL', '|', { tawaranAwal, tanpaKasir, kasirTerima, kasirSekali, gajiKasir, kasirSerah });
if (!kasirOk) process.exit(1);
