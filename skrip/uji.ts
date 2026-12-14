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
const bank0 = { ...buatAwal(555), selesai: 24, reputasi: 80 };
const bank1 = aksiPinjam(bank0, 5000000).state;
const bank2 = aksiBayarPinjaman(bank1, 1000000).state;
const bankOk = bank1.pinjaman === 5000000 && bank1.uang === bank0.uang + 5000000
  && bank2.pinjaman === 4000000 && bank2.uang === bank1.uang - 1000000;
console.log('pinjam dan cicil bank:', bankOk ? 'LULUS' : 'GAGAL');
if (!bankOk) process.exit(1);

const profil = aksiUbahProfil(bank2, 'Dwi', 'Laundry Cecil').state;
const profilOk = profil.profil.nama === 'Dwi' && profil.profil.laundry === 'Laundry Cecil' && level(profil) === 3;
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
r1.selesai = 8;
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

// ---------- Fitur lanjutan ----------
import * as F from '../src/mesin/simulasi';
function cek(nama: string, ok: boolean, info: unknown = ''): void {
  console.log(`${nama}:`, ok ? 'LULUS' : 'GAGAL', info === '' ? '' : '|', info === '' ? '' : JSON.stringify(info));
  if (!ok) process.exit(1);
}

// Ulasan bintang: deterjen dan cepat lebih tinggi daripada noda membekas dan mepet tenggat.
{
  const s = F.buatAwal(1111);
  const p = { ...s.pesanan[0], noda: 3, kilat: false, diantar: true, datang: 0, tenggat: 200 };
  s.menit = 50;
  const bagus = F.hitungBintang(s, { ...p, pakaiDeterjen: true }).bintang;
  s.menit = 195;
  const jelek = F.hitungBintang(s, { ...p, pakaiDeterjen: false }).bintang;
  cek('ulasan bintang', bagus >= 4 && jelek <= 2 && bagus > jelek, { bagus, jelek });
}

// Pelanggan tetap dan paket member: bayar di muka, pesanan berikutnya memotong kuota.
{
  let s = F.buatAwal(2222);
  s.langganan.push({ nama: 'Sari', kunjungan: 3, puas: 4.5, memberKg: 0 });
  const uang = s.uang;
  s = F.aksiTawarMember(s, 'Sari').state;
  const beli = s.uang === uang + F.HARGA_MEMBER && s.langganan[0].memberKg === F.KG_MEMBER;
  const p = s.pesanan[0];
  Object.assign(p, { nama: 'Sari', member: true, langganan: true, kg: 5, status: 'siap', fase: 3, tenggat: s.menit + 100 });
  const sebelum = s.uang;
  s = F.aksiAntar(s, p.id).state;
  const potong = s.uang === sebelum && s.langganan[0].memberKg === F.KG_MEMBER - 5 && s.langganan[0].kunjungan === 4;
  const tolak = F.aksiTawarMember(s, 'Sari').state === s;
  cek('paket member', beli && potong && tolak, { beli, potong, tolak });
}

// Pesanan kilat dan khusus muncul, kasir bisa diatur menolak kilat.
{
  let s = F.buatAwal(3333);
  s.reputasi = 100;
  const semua: typeof s.pesanan = [];
  for (let i = 0; i < 2500; i += 1) {
    s = F.menitBerikut(s);
    if (s.laporanTerakhir) s = F.aksiTutupLaporan(s).state;
    for (const p of s.pesanan) if (!semua.some((x) => x.id === p.id)) semua.push(p);
  }
  const kilat = semua.filter((p) => p.kilat);
  const khusus = new Set(semua.filter((p) => p.khusus).map((p) => p.khusus));
  let k = F.aksiRekrut(F.buatAwal(3434), 'kasir').state;
  k = F.aksiAturKasir(k, true).state;
  const q = k.pesanan[0];
  Object.assign(q, { status: 'tawaran', kilat: true, kg: 3, tenggat: k.menit + 100 });
  k = F.menitBerikut(k);
  const ditolak = k.pesanan.find((x) => x.id === q.id)?.status === 'batal';
  cek('pesanan kilat dan khusus', kilat.length > 0 && khusus.size >= 2 && ditolak, { kilat: kilat.length, khusus: [...khusus], ditolak });
}

// Jas pengantin butuh mesin level 2, karpet dicuci dua putaran.
{
  let s = F.buatAwal(4444);
  const jas = s.pesanan[0];
  Object.assign(jas, { status: 'antrian', khusus: 'Jas pengantin', kain: 'Jas pengantin', minLevel: 2, kg: 2, tenggat: s.menit + 500 });
  const cuci = s.mesin.find((m) => m.jenis === 'cuci')!;
  const gagalL1 = F.aksiMulai(s, jas.id, cuci.id).state === s;
  s.uang = 9_000_000;
  s = F.aksiNaikLevel(s, cuci.id).state;
  const bisaL2 = F.aksiMulai(s, jas.id, cuci.id).state !== s;
  let r = F.buatAwal(4545);
  const karpet = r.pesanan[0];
  Object.assign(karpet, { status: 'antrian', putaranCuci: 2, kg: 6, noda: 1, tenggat: r.menit + 900 });
  const mc = r.mesin.find((m) => m.jenis === 'cuci')!;
  r = F.aksiMulai(r, karpet.id, mc.id).state;
  for (let i = 0; i < 40; i += 1) r = F.menitBerikut(r);
  const k2 = r.pesanan.find((x) => x.id === karpet.id)!;
  const ulang = k2.fase === 0 && k2.putaranCuci === 1 && k2.status === 'antrian';
  cek('pesanan khusus', gagalL1 && bisaL2 && ulang, { gagalL1, bisaL2, ulang });
}

// Listrik padam menghentikan mesin dan tagihan listrik; inspeksi mendenda mesin rusak.
{
  let s = F.buatAwal(5555);
  const p = s.pesanan[0];
  p.status = 'antrian';
  p.tenggat = s.menit + 900;
  const mc = s.mesin.find((m) => m.jenis === 'cuci')!;
  s = F.aksiMulai(s, p.id, mc.id).state;
  s.acara = { id: 'padam', sisa: 30 };
  const selesaiAwal = s.mesin.find((m) => m.id === mc.id)!.selesaiMenit!;
  const listrikAwal = s.tagihanListrik;
  for (let i = 0; i < 10; i += 1) s = F.menitBerikut(s);
  const beku = s.mesin.find((m) => m.id === mc.id)!.selesaiMenit === selesaiAwal + 10;
  const tanpaListrik = s.tagihanListrik === listrikAwal;
  const tolakMulai = F.aksiMulai(s, s.pesanan[1].id, s.mesin[1].id).pesan.includes('padam');
  let t = F.buatAwal(5656);
  t.mesin[0].rusak = true;
  t.acaraJadwal = { id: 'inspeksi', menit: t.menit + 1 };
  const uang = t.uang;
  t = F.menitBerikut(t);
  const denda = t.uang <= uang - F.DENDA_INSPEKSI;
  cek('listrik padam dan inspeksi', beku && tanpaListrik && tolakMulai && denda, { beku, tanpaListrik, tolakMulai, denda });
}

// Hujan menambah pelanggan dan memperlama pengering; saingan mengurangi pelanggan.
{
  const s = F.buatAwal(6666);
  const dasar = F.peluangPelanggan(s);
  s.cuaca = 'hujan';
  const hujan = F.peluangPelanggan(s);
  const p = { ...s.pesanan[0], kg: 6 };
  const kering = s.mesin.find((m) => m.jenis === 'kering')!;
  const lamaHujan = F.perkiraanDurasi(s, p, kering);
  s.cuaca = 'cerah';
  const lamaCerah = F.perkiraanDurasi(s, p, kering);
  s.acara = { id: 'saingan', sisa: 100 };
  const saingan = F.peluangPelanggan(s);
  cek('cuaca dan saingan', hujan > dasar * 1.3 && lamaHujan > lamaCerah && saingan < dasar, { dasar, hujan, lamaHujan, lamaCerah, saingan });
}

// Energi staf turun saat bekerja, kopi memulihkan, lelah memperlambat, skill mempercepat.
{
  let s = F.aksiRekrut(F.buatAwal(7777), 'laundry').state;
  s.reputasi = 100;
  for (let i = 0; i < 300; i += 1) {
    s = F.menitBerikut(s);
    for (const p of s.pesanan) if (p.status === 'tawaran') s = F.aksiTerima(s, p.id).state;
  }
  const turun = s.stafInfo.laundry.energi < 100 && s.stafInfo.laundry.xp > 0;
  s.stafInfo.laundry.energi = 10;
  const lambat = F.faktorStaf(s) > 1;
  s.uang = 1_000_000;
  s = F.aksiKopi(s).state;
  const kopi = s.stafInfo.laundry.energi === 10 + F.TAMBAH_KOPI;
  s.stafInfo.laundry.energi = 100;
  s.stafInfo.laundry.xp = 60;
  const cepat = F.faktorStaf(s) < 1;
  cek('energi dan skill staf', turun && lambat && kopi && cepat, { turun, lambat, kopi, cepat });
}

// Kopi hanya dibayar untuk staf yang energinya belum penuh.
{
  let s = F.buatAwal(7878);
  s.uang = 5_000_000;
  s.ruangan = 2;
  s = F.aksiRekrut(s, 'laundry').state;
  s = F.aksiRekrut(s, 'laundry').state;
  s = F.aksiRekrut(s, 'antar').state;
  s = F.aksiRekrut(s, 'kasir').state;
  for (const info of Object.values(s.stafInfo)) info.energi = 100;
  const segar = F.aksiKopi(s).state === s && F.stafPerluKopi(s).jumlah === 0;
  s.stafInfo.laundry.energi = 40;
  s.stafInfo.kasir.energi = 90;
  const perlu = F.stafPerluKopi(s);
  const sesudah = F.aksiKopi(s).state;
  const bayarTiga = perlu.jumlah === 3 && sesudah.uang === s.uang - 3 * F.HARGA_KOPI;
  const energiOk = sesudah.stafInfo.laundry.energi === 40 + F.TAMBAH_KOPI && sesudah.stafInfo.kasir.energi === 100 && sesudah.stafInfo.antar.energi === 100;
  cek('kopi sesuai staf lelah', segar && bayarTiga && energiOk, { segar, perlu, bayarTiga, energiOk });
}

// Dekorasi menambah kesabaran pelanggan yang menunggu; AC menambah listrik.
{
  let s = F.buatAwal(8888);
  s.uang = 10_000_000;
  for (const d of F.DEKORASI) s = F.aksiBeliDekorasi(s, d.id).state;
  const nyaman = F.kenyamanan(s) === 50 && F.tambahanSabar(s) === 40;
  const listrikAwal = s.tagihanListrik;
  s = F.menitBerikut(s);
  const ac = s.tagihanListrik - listrikAwal >= F.LISTRIK_AC;
  cek('dekorasi ruang tunggu', nyaman && ac, { nyaman, ac });
}

// Mesin aus saat bekerja dan lebih mudah rusak; servis memulihkan.
{
  let s = F.buatAwal(9999);
  const m = s.mesin[0];
  m.aus = F.AUS_PENUH * 0.3;
  const biaya30 = F.biayaServis(m);
  m.aus = F.AUS_PENUH * 0.85;
  const biaya85 = F.biayaServis(m);
  const sebanding = biaya30 === 45000 && biaya85 === 128000;
  const kondisi = F.kondisiMesin(m);
  const rawan = F.peluangRusak(m) > F.peluangRusak({ ...m, aus: 0 }) * 2;
  s = F.aksiServis(s, m.id).state;
  const pulih = s.mesin[0].aus === 0 && F.kondisiMesin(s.mesin[0]) === 100;
  cek('servis mesin', kondisi < 20 && rawan && pulih && sebanding, { kondisi, rawan, pulih, biaya30, biaya85 });
}

// Target harian memberi hadiah saat tutup bila tercapai.
{
  let s = F.buatAwal(1212);
  s.target = { jenis: 'selesai', angka: 1, teks: 'Selesaikan 1 pesanan', hadiah: 300000 };
  const p = s.pesanan[0];
  Object.assign(p, { status: 'siap', fase: 3, tenggat: s.menit + 900 });
  s = F.aksiAntar(s, p.id).state;
  for (let i = 0; i < 900 && !s.laporanTerakhir; i += 1) s = F.menitBerikut(s);
  const l = s.laporanTerakhir;
  const ok = l?.target?.tercapai === true && l.target.hadiah === 300000 && s.target !== null;
  cek('target harian', ok, l?.target);
}

// Simpanan lama tanpa data fitur baru tetap bisa dimuat.
{
  const lama = F.buatAwal(1313) as unknown as Record<string, unknown>;
  for (const k of ['cuaca', 'ulasan', 'langganan', 'stafInfo', 'dekorasi', 'target', 'kasirTolakKilat', 'cabang', 'cabangAktif', 'lokasi', 'kurirBebas']) delete lama[k];
  const s = F.normalisasi(lama as unknown as ReturnType<typeof F.buatAwal>);
  let jalan = s;
  for (let i = 0; i < 1000; i += 1) {
    jalan = F.menitBerikut(jalan);
    if (jalan.laporanTerakhir) jalan = F.aksiTutupLaporan(jalan).state;
  }
  cek('simpanan lama', s.cuaca === 'cerah' && Array.isArray(s.ulasan) && s.stafInfo.kasir.energi === 100 && !Number.isNaN(jalan.uang)
    && s.cabang.length === 1 && s.lokasi === 'pusat' && s.cabang[0].mesin.length === s.mesin.length);
}

// Ruangan besar butuh lebih banyak staf: satu staf laundry hanya mengurus 3 mesin sekaligus.
{
  let s = F.buatAwal(1414);
  s.uang = 50_000_000;
  s.selesai = 30;
  s = F.aksiUpgradeRuangan(s).state;
  for (const j of ['cuci', 'kering'] as const) s = F.aksiBeliMesin(s, j).state;
  s = F.aksiRekrut(s, 'laundry').state;
  const tolakKasirKedua = F.aksiRekrut(F.aksiRekrut(s, 'kasir').state, 'kasir').state.stafKasir === 1;
  const s2 = F.aksiRekrut(s, 'laundry').state;
  const tolakKetiga = F.aksiRekrut(s2, 'laundry').state.stafLaundry === 2;
  // Enam pesanan siap cuci, tiga mesin cuci kosong, dua mesin lain kosong.
  s.pesanan = [];
  for (let i = 0; i < 6; i += 1) {
    s.jumlahPesanan += 1;
    s.pesanan.push({ ...F.buatAwal(1).pesanan[0], id: 900 + i, status: 'antrian', fase: i < 3 ? 0 : 1, kg: 3, tenggat: 2000, minLevel: 1 });
  }
  const satu = F.menitBerikut(s).mesin.filter((m) => m.pesananId !== null).length;
  const dua = F.menitBerikut({ ...s, stafLaundry: 2 }).mesin.filter((m) => m.pesananId !== null).length;
  const butuh = F.butuhStaf(s, 'laundry');
  cek('staf mengikuti ruangan', satu === 3 && dua > 3 && tolakKetiga && tolakKasirKedua && butuh === 2, { satu, dua, tolakKetiga, tolakKasirKedua, butuh });
}

// Staf antar butuh waktu di jalan, jadi satu kurir tidak bisa mengantar semua sekaligus.
{
  let s = F.buatAwal(1515);
  s = F.aksiRekrut(s, 'antar').state;
  for (const p of s.pesanan) Object.assign(p, { status: 'siap', fase: 3, diantar: true, tenggat: 2000 });
  const sebelum = s.selesai;
  s = F.menitBerikut(s);
  const langsung = s.selesai - sebelum;
  for (let i = 0; i < F.WAKTU_ANTAR; i += 1) s = F.menitBerikut(s);
  const kemudian = s.selesai - sebelum;
  cek('kurir perlu waktu', langsung === 1 && kemudian === 2, { langsung, kemudian });
}

// Cabang: beli bangunan, pindah, dan cabang di latar tetap berjalan.
{
  let s = F.buatAwal(1616);
  s.uang = 60_000_000;
  const terkunci = !F.aksiBeliCabang(s, 'kampus').state.cabang[1];
  s.selesai = 48;
  const idPusat = s.mesin.map((m) => m.id);
  s = F.aksiRekrut(s, 'laundry').state;
  s = F.aksiRekrut(s, 'kasir').state;
  s = F.aksiRekrut(s, 'antar').state;
  s = F.aksiBeliCabang(s, 'kampus').state;
  const pindah = s.cabangAktif === 1 && s.lokasi === 'kampus' && s.mesin.every((m) => !idPusat.includes(m.id)) && s.stafLaundry === 0;
  const tolakDobel = F.aksiBeliCabang(s, 'kampus').state.cabang.length === 2;
  const uangAwal = s.uang;
  const selesaiAwal = s.selesai;
  for (let i = 0; i < 600; i += 1) s = F.menitBerikut(s);
  const latarJalan = s.selesai > selesaiAwal;
  s = F.aksiPindahCabang(s, 0).state;
  const kembali = s.lokasi === 'pusat' && s.stafLaundry === 1 && s.mesin.map((m) => m.id).join() === idPusat.join();
  const gaji = F.totalStafSemua(s) === 3;
  cek('cabang', terkunci && pindah && tolakDobel && latarJalan && kembali && gaji && s.uang !== uangAwal,
    { terkunci, pindah, tolakDobel, latarJalan, kembali, gaji, selesai: s.selesai - selesaiAwal });
}

// Peta kota: tiap lahan punya petak sendiri, dan lahan baru bisa dibeli sebagai cabang.
{
  const ASRI = F.LOKASI.filter((l) => l.kota === 'asri');
  const petak = new Set(ASRI.map((l) => `${l.blok[0]},${l.blok[1]},${l.petak}`));
  const unik = petak.size === ASRI.length;
  const dalamKota = F.LOKASI.every((l) => Math.abs(l.blok[0]) <= 2 && Math.abs(l.blok[1]) <= 2 && l.petak >= 0 && l.petak <= 3);
  let s = F.buatAwal(1919);
  s.uang = 600_000_000;
  s.selesai = 1000;
  const kosong = F.cabangDi(s, 'kantor') === -1 && F.cabangDi(s, 'pusat') === 0;
  for (const l of ASRI) if (l.id !== 'pusat') s = F.aksiBeliCabang(s, l.id).state;
  const terakhir = ASRI[ASRI.length - 1].id;
  const semua = s.cabang.length === ASRI.length && F.cabangDi(s, terakhir) === s.cabangAktif;
  cek('peta kota dan lahan', unik && dalamKota && kosong && semua, { unik, dalamKota, kosong, semua, cabang: s.cabang.length });
  // Tiap lahan baru dikunci level, bukan hanya uang.
  const kaya = F.buatAwal(1920); kaya.uang = 600_000_000;
  const terkunciLevel = F.LOKASI.filter((l) => l.minLevel > 1).every((l) => F.aksiBeliCabang(kaya, l.id).state === kaya);
  const urut = F.LOKASI.every((l, i) => i === 0 || l.minLevel >= F.LOKASI[i - 1].minLevel);
  const bukanTetap = !F.LOKASI.some((l) => ['0,1', '-1,-1', '1,1', '0,-2'].includes(`${l.blok[0]},${l.blok[1]}`));
  cek('lahan dikunci level', F.LOKASI.length >= 16 && terkunciLevel && urut && bukanTetap, { jumlah: F.LOKASI.length, terkunciLevel, urut, bukanTetap });
}

// Kasir memesan deterjen sendiri saat stok hampir habis, dan investor menerima bagi hasil dari laba.
{
  let s = F.buatAwal(1717);
  s.deterjen = 1;
  const tanpaKasir = F.menitBerikut(s).deterjen === 1;
  s = F.aksiRekrut(s, 'kasir').state;
  const pesan = F.menitBerikut(s).deterjen === 6;
  const mati = F.menitBerikut(F.aksiAturStokKasir(s, false).state).deterjen === 1;
  cek('kasir pesan deterjen', tanpaKasir && pesan && mati, { tanpaKasir, pesan, mati });
}
{
  let s = F.buatAwal(1818);
  s.tawaranInvestor = [{ id: 1, nama: 'Pak Uji', modal: 5_000_000, persen: 20, hari: 2, sisaHari: 2, dibayar: 0, berlaku: 5000 }];
  const uang0 = s.uang;
  s = F.aksiTerimaInvestor(s, 1).state;
  const modal = s.uang === uang0 + 5_000_000 && s.masukHari === 0;
  // Hari untung: laba 1 juta, investor dapat 200 ribu.
  s.masukHari = 1_000_000 + s.keluarHari + s.tagihanListrik + s.tagihanAir + s.tagihanSewa;
  for (let i = 0; i < 1000 && !s.laporanTerakhir; i += 1) { s.masukHari = Math.max(s.masukHari, 0); s = F.menitBerikut(s); }
  const l1 = s.laporanTerakhir!;
  const dapat = (l1.bagiHasil ?? 0) > 0 && s.investor[0]?.sisaHari === 1;
  s = F.aksiTutupLaporan(s).state;
  for (let i = 0; i < 1500 && !s.laporanTerakhir; i += 1) s = F.menitBerikut(s);
  const l2 = s.laporanTerakhir!;
  const rugiNol = l2.laba < 0 ? (l2.bagiHasil ?? 0) === 0 : true;
  const selesai = s.investor.length === 0;
  const batas = F.aksiTerimaInvestor({ ...s, tawaranInvestor: [{ id: 9, nama: 'X', modal: 1, persen: 60, hari: 5, sisaHari: 5, dibayar: 0, berlaku: s.menit + 100 }] }, 9).state.investor.length === 0;
  cek('investor bagi hasil', modal && dapat && rugiNol && selesai && batas, { modal, dapat, bagi1: l1.bagiHasil, laba2: l2.laba, rugiNol, selesai, batas });
}

// Pesanan yang belum selesai saat tutup dilanjutkan besok tanpa denda reputasi.
{
  let s = F.buatAwal(1919);
  for (let i = 0; i < F.MENIT_BUKA - 30; i += 1) s = F.menitBerikut(s);
  s.pesanan = s.pesanan.filter((p) => p.status === 'batal');
  const dasar = F.buatAwal(2).pesanan[0];
  // Satu pesanan diterima 30 menit sebelum tutup dengan tenggat 2 jam, satu tawaran belum dijawab.
  s.pesanan.push({ ...dasar, id: 801, status: 'antrian', tenggat: s.menit + 120, diantar: false });
  s.pesanan.push({ ...dasar, id: 802, status: 'tawaran', tenggat: s.menit + 120 });
  const rep = s.reputasi;
  const telat = s.telat;
  for (let i = 0; i < 40 && !s.laporanTerakhir; i += 1) s = F.menitBerikut(s);
  const l = s.laporanTerakhir!;
  s = F.aksiTutupLaporan(s).state;
  const p = s.pesanan.find((x) => x.id === 801)!;
  const besok = p.status === 'antrian' && p.tenggat - s.menit >= F.SISA_MINIMAL_BESOK;
  for (let i = 0; i < 60; i += 1) s = F.menitBerikut(s);
  const aman = s.telat === telat && s.reputasi >= rep - 0.001 && s.pesanan.find((x) => x.id === 801)!.status === 'antrian';
  cek('lanjut besok tanpa denda', besok && aman && l.lanjutBesok === 1, { besok, aman, lanjut: l.lanjutBesok, sisa: p.tenggat - s.menit });
}

// Level progresif, bonus naik level, pencapaian bisa diklaim, target mengikuti level.
{
  let s = F.buatAwal(3131);
  const pelan = F.level(s) === 1;
  s.selesai = 7;
  const belum = F.level(s) === 1;
  s.selesai = 8;
  const naik = F.level(s) === 2;
  const bonusMembesar = F.bonusLevel(3) > F.bonusLevel(2) && F.bonusLevel(4) > F.bonusLevel(3);
  cek('level pelan dan bonus membesar', pelan && belum && naik && bonusMembesar,
    { pelan, belum, naik, bonus2: F.bonusLevel(2), bonus3: F.bonusLevel(3) });

  let t = F.buatAwal(3132);
  t.selesai = 7;
  t.levelBonus = 1;
  const q = t.pesanan[0];
  q.status = 'siap'; q.fase = 3; q.tenggat = t.menit + 60;
  const uang0 = t.uang;
  const t2 = F.aksiAntar(t, q.id).state;
  const bonusOk = t2.levelBonus === 2 && t2.masukHari >= F.bonusLevel(2) && t2.uang > uang0;
  cek('bonus level dibayar sekali', bonusOk, { levelBonus: t2.levelBonus, masukHari: t2.masukHari });

  const klaim = F.aksiKlaimLencana(t2, 'pertama');
  const klaimOk = klaim.state.uang === t2.uang + 150000 && klaim.state.lencanaDiambil.includes('pertama');
  const dobel = F.aksiKlaimLencana(klaim.state, 'pertama');
  const dobelOk = dobel.state === klaim.state;
  cek('pencapaian diklaim sekali', klaimOk && dobelOk, { klaimOk, dobelOk, siap: F.lencanaSiap(klaim.state) });

  // Urutan pencapaian: siap diklaim di depan, sudah diklaim paling belakang.
  const u = structuredClone(klaim.state);
  u.selesai = 60; u.uang = 12000000;
  const urut = F.urutanLencana(u).map((l) => l.id);
  const siapIds = F.LENCANA.filter((l) => l.cek(u) && !u.lencanaDiambil.includes(l.id)).map((l) => l.id);
  const depanSiap = urut.slice(0, siapIds.length).every((id) => siapIds.includes(id));
  const belakangDiambil = urut[urut.length - 1] === 'pertama';
  const idUnik = new Set(F.LENCANA.map((l) => l.id)).size === F.LENCANA.length;
  cek('pencapaian siap klaim di depan', depanSiap && belakangDiambil && idUnik && F.LENCANA.length >= 30, { siap: siapIds.length, depan: urut.slice(0, 4), akhir: urut[urut.length - 1], jumlah: F.LENCANA.length });

  // Perbaiki dan servis semua mesin satu jenis sekaligus.
  const r = F.buatAwal(4242);
  r.uang = 50000000; r.ruangan = 3;
  for (let i = 0; i < 2; i += 1) r.mesin.push({ ...structuredClone(r.mesin.find((m) => m.jenis === 'cuci')!), id: 100 + i });
  for (const m of r.mesin.filter((x) => x.jenis === 'cuci')) { m.rusak = true; m.pesananId = null; }
  const jmlRusak = F.mesinRusak(r, 'cuci').length;
  const biayaRusak = F.mesinRusak(r, 'cuci').reduce((t, m) => t + F.BIAYA_PERBAIKAN * m.level, 0);
  const rp = F.aksiPerbaikiSemua(r, 'cuci').state;
  const perbaikiOk = jmlRusak === 3 && F.mesinRusak(rp, 'cuci').length === 0 && rp.uang === r.uang - biayaRusak
    && rp.mesin.filter((m) => m.jenis !== 'cuci').every((m, i) => m.rusak === r.mesin.filter((x) => x.jenis !== 'cuci')[i].rusak);
  const miskin = structuredClone(r); miskin.uang = F.BIAYA_PERBAIKAN; // cukup untuk satu mesin level 1
  const sebagian = F.aksiPerbaikiSemua(miskin, 'cuci');
  const sebagianOk = F.mesinRusak(sebagian.state, 'cuci').length === 2 && /1 dari 3/.test(sebagian.pesan);
  for (const m of rp.mesin.filter((x) => x.jenis === 'cuci')) m.aus = 60;
  const sv = F.aksiServisSemua(rp, 'cuci').state;
  const servisOk = sv.mesin.filter((m) => m.jenis === 'cuci').every((m) => (m.aus ?? 0) === 0) && sv.uang < rp.uang;
  cek('perbaiki dan servis semua per jenis', perbaikiOk && sebagianOk && servisOk, { jmlRusak, perbaikiOk, sebagianOk, pesan: sebagian.pesan, servisOk });

  const pf = F.buatAwal(77); pf.uang = 10000000; pf.parfum = 3;
  cek('parfum maksimal tidak bisa dibeli', F.aksiBeliParfum(pf).state === pf, {});

  let naikTarget = 0; let sama = 0;
  for (let i = 0; i < 200; i += 1) {
    const a = F.buatAwal(5000 + i); a.target = null;
    const b = F.buatAwal(5000 + i); b.target = null; b.selesai = 528;
    const x = F.normalisasi(a).target!; const y = F.normalisasi(b).target!;
    if (x.jenis === 'pemasukan' && y.jenis === 'pemasukan') { if (y.angka > x.angka) naikTarget += 1; else if (y.angka === x.angka) sama += 1; }
  }
  cek('target pendapatan naik mengikuti level', naikTarget > 0 && sama === 0, { naikTarget, sama });
}

// Bank: plafon, bunga sederhana, angsuran pokok, dan larangan pinjam saat berutang.
{
  const a = F.buatAwal(4141);
  const b = { ...F.buatAwal(4141), selesai: 528, reputasi: 90 };
  const plafonOk = F.plafonBank(b) > F.plafonBank(a) && F.aksiPinjam(a, 5000000).state === a;
  const ditolakUtang = F.aksiPinjam({ ...b, utang: 100000 }, 2000000).state.uang === b.uang;
  let s = F.aksiPinjam(a, 2000000).state;
  const bungaSebelum = s.bungaDibayar;
  const pokok0 = s.pinjaman;
  for (let i = 0; i < 900 && !s.laporanTerakhir; i += 1) s = F.menitBerikut(s);
  const angsuran = F.angsuranHarian({ ...s, pinjaman: pokok0 });
  const bankOk = s.pinjaman < pokok0 && s.bungaDibayar > bungaSebelum && s.pinjaman <= pokok0;
  cek('bank realistis', plafonOk && ditolakUtang && bankOk,
    { plafonA: F.plafonBank(a), plafonB: F.plafonBank(b), sisa: s.pinjaman, bunga: s.bungaDibayar, angsuran });
}

// Investor: bagian dibatasi dua kali modal dan keluar setelah tiga hari rugi.
{
  let s = F.buatAwal(4242);
  s.investor = [{ id: 1, nama: 'Pak Uji', modal: 1000000, persen: 50, hari: 10, sisaHari: 10, dibayar: 2000000, rugiBeruntun: 0, berlaku: 99999 }];
  s.masukHari = 5000000;
  for (let i = 0; i < 900 && !s.laporanTerakhir; i += 1) { s.masukHari = 5000000; s = F.menitBerikut(s); }
  const cap = (s.laporanTerakhir?.bagiHasil ?? 0) === 0;
  let u = F.buatAwal(4343);
  u.investor = [{ id: 2, nama: 'Bu Uji', modal: 1000000, persen: 20, hari: 10, sisaHari: 10, dibayar: 0, rugiBeruntun: 0, berlaku: 99999 }];
  for (let i = 0; i < 3; i += 1) {
    for (let j = 0; j < 900 && !u.laporanTerakhir; j += 1) u = F.menitBerikut(u);
    u = F.aksiTutupLaporan(u).state;
  }
  const keluar = u.investor.length === 0;
  cek('investor realistis', cap && keluar, { cap, keluar, bagi: s.laporanTerakhir?.bagiHasil });
}

// ---------- Kota yang hidup ----------
/** Menjalankan simulasi sampai laporan tutup muncul, lalu menutupnya. */
function sampaiBesok(s: SimulasiState): SimulasiState {
  for (let i = 0; i < 1500 && !s.laporanTerakhir; i += 1) s = F.menitBerikut(s);
  return F.aksiTutupLaporan(s).state;
}
/** Pesanan siap serah dengan data tertentu, untuk menguji pembayaran. */
function siapSerah(s: SimulasiState, isi: Partial<SimulasiState['pesanan'][number]>): number {
  s.jumlahPesanan += 1;
  const p = { ...s.pesanan[0], id: s.jumlahPesanan, status: 'siap' as const, fase: 3, mesinId: null, tenggat: s.menit + 300, datang: s.menit, kontrak: null, tokoh: null, layanan: null, member: false, langganan: false, ...isi };
  s.pesanan.push(p);
  return p.id;
}

// Kalender: musim dan hari besar mengikuti tanggal, Lebaran sepi dan THR dibayar.
{
  const k1 = F.kalender(1);
  const k20 = F.kalender(20);
  const k27 = F.kalender(27);
  const k57 = F.kalender(57);
  const musim = k1.musim === 'kemarau' && k20.musim === 'hujan' && k1.besar?.id === 'gajian';
  const lebaran = k27.besar?.id === 'lebaran' && k57.besar?.id === 'lebaran';
  let s = F.buatAwal(2020);
  s = F.aksiRekrut(s, 'laundry').state;
  const ramai = F.peluangPelanggan(s);
  s.menit = 26 * 1440;
  const sepi = F.peluangPelanggan(s) < ramai * 0.5;
  for (let i = 0; i < 900 && !s.laporanTerakhir; i += 1) s = F.menitBerikut(s);
  const thr = (s.laporanTerakhir?.thr ?? 0) === F.GAJI_HARIAN && s.laporanTerakhir?.gaji === 2 * F.GAJI_HARIAN;
  cek('kalender dan hari besar', musim && lebaran && sepi && thr, { musim, lebaran, sepi, thr: s.laporanTerakhir?.thr });
}

// Harga: lebih mahal, pelanggan lebih sedikit tapi tiap pesanan lebih mahal; reputasi tinggi lebih tahan.
{
  const s = F.buatAwal(2121);
  const dasar = F.peluangPelanggan(s);
  const mahal = F.aksiAturHarga(s, 130).state;
  const murah = F.aksiAturHarga(s, 80).state;
  const arah = F.peluangPelanggan(mahal) < dasar && F.peluangPelanggan(murah) > dasar;
  const tenar = { ...mahal, reputasi: 95 };
  const tahan = F.faktorHarga(tenar) > F.faktorHarga(mahal);
  const batas = F.aksiAturHarga(s, 400).state.hargaPersen === F.HARGA_MAKS;
  const p1 = F.buatAwal(77);
  const p2 = F.aksiAturHarga(F.buatAwal(77), 150).state;
  // Pesanan awal dibuat sebelum harga diubah, jadi bandingkan pesanan baru yang dibuat dengan benih sama.
  let x = { ...p1, pesanan: [] as SimulasiState['pesanan'] };
  let y = { ...p2, pesanan: [] as SimulasiState['pesanan'] };
  for (let i = 0; i < 400 && x.pesanan.length === 0; i += 1) x = F.menitBerikut(x);
  for (let i = 0; i < 400 && y.pesanan.length === 0; i += 1) y = F.menitBerikut(y);
  const lebihMahal = x.pesanan[0] && y.pesanan[0] ? y.pesanan[0].harga / y.pesanan[0].kg > x.pesanan[0].harga / x.pesanan[0].kg * 1.2 : false;
  cek('daftar harga', arah && tahan && batas && lebihMahal, { arah, tahan, batas, lebihMahal });
}

// Pemasok: premium mempercepat noda dan menaikkan bintang, hemat lebih murah.
{
  const s = F.buatAwal(2222);
  s.deterjen = 5;
  const q = { ...s.pesanan[0], noda: 3, kg: 4 };
  const cuci = s.mesin.find((m) => m.jenis === 'cuci')!;
  const premium = F.aksiAturPemasok(s, 'premium').state;
  const hemat = F.aksiAturPemasok(s, 'hemat').state;
  const cepat = F.perkiraanDurasi(premium, q, cuci) < F.perkiraanDurasi(s, q, cuci) && F.perkiraanDurasi(hemat, q, cuci) > F.perkiraanDurasi(s, q, cuci);
  premium.menit = hemat.menit = 100;
  const pq = { ...q, pakaiDeterjen: true, datang: 0, tenggat: 400, kilat: false, diantar: true };
  const bintang = F.hitungBintang(premium, pq).bintang > F.hitungBintang(hemat, pq).bintang;
  const murah = F.aksiBeliDeterjen(hemat).state.uang === hemat.uang - F.PEMASOK.hemat.harga;
  cek('pemasok deterjen', cepat && bintang && murah, { cepat, bintang, murah });
}

// Sifat staf: rekrut memberi sifat, pelatihan memperbaiki ceroboh, berhentikan mengurangi staf.
{
  let s = F.buatAwal(2323);
  s.uang = 20_000_000;
  s = F.aksiRekrut(s, 'laundry').state;
  s = F.aksiRekrut(s, 'antar').state;
  const ada = s.sifat.laundry.length === 1 && s.sifat.antar.length === 1;
  s.sifat.laundry[0] = 'ceroboh';
  const peluangCeroboh = F.peluangKomplain(s, s.pesanan[0]);
  s = F.aksiLatihStaf(s, 'laundry', 0).state;
  const latih = s.sifat.laundry[0] === 'biasa' && F.peluangKomplain(s, s.pesanan[0]) < peluangCeroboh;
  const tolakLatih = F.aksiLatihStaf({ ...s, sifat: { ...s.sifat, laundry: ['ramah'] } }, 'laundry', 0).pesan.includes('sudah');
  s = F.aksiBerhentikan(s, 'antar', 0).state;
  const henti = s.stafAntar === 0 && s.sifat.antar.length === 0 && s.kurirBebas.length === 0;
  const cepat = F.faktorStaf({ ...s, sifat: { ...s.sifat, laundry: ['cepat'] } }) < F.faktorStaf(s);
  cek('sifat staf', ada && latih && tolakLatih && henti && cepat, { ada, latih, tolakLatih, henti, cepat });
}

// Komplain: ganti rugi menaikkan reputasi, diabaikan bisa viral dan mengurangi pelanggan, kedaluwarsa dianggap diabaikan.
{
  const dasar = F.buatAwal(2424);
  dasar.komplain = [{ id: 1, nama: 'Uji', masalah: 'Baju luntur', harga: 200000, nilai: 120000, berlaku: dasar.menit + 180, lokasi: 'pusat' }];
  const ganti = F.aksiKomplain(dasar, 1, 'ganti').state;
  const gantiOk = ganti.uang === dasar.uang - 120000 && ganti.reputasi === dasar.reputasi + 1 && ganti.komplain.length === 0;
  const maaf = F.aksiKomplain(dasar, 1, 'maaf').state;
  const maafOk = maaf.uang === dasar.uang - 36000;
  let viral = false;
  let ringan = false;
  for (let b = 1; b < 40 && !(viral && ringan); b += 1) {
    const t = F.aksiKomplain({ ...structuredClone(dasar), benih: Math.imul(b, 2654435761) >>> 0 }, 1, 'abaikan').state;
    if (t.viral > 0 && t.reputasi === dasar.reputasi - 8) viral = F.peluangPelanggan(t) < F.peluangPelanggan(dasar);
    if (t.viral === 0 && t.reputasi === dasar.reputasi - 2) ringan = true;
  }
  let lewat = structuredClone(dasar);
  for (let i = 0; i < 181; i += 1) lewat = F.menitBerikut(lewat);
  const kedaluwarsa = lewat.komplain.length === 0 && lewat.reputasi < dasar.reputasi;
  // Komplain bisa muncul saat pesanan diserahkan.
  let muncul = false;
  for (let b = 1; b < 300 && !muncul; b += 1) {
    const t = structuredClone(dasar);
    t.komplain = [];
    t.benih = Math.imul(b, 2654435761) >>> 0;
    t.sifat.laundry = ['ceroboh', 'ceroboh'];
    t.stafLaundry = 2;
    const id = siapSerah(t, {});
    muncul = F.aksiAntar(t, id).state.komplain.length === 1;
  }
  cek('komplain', gantiOk && maafOk && viral && ringan && kedaluwarsa && muncul, { gantiOk, maafOk, viral, ringan, kedaluwarsa, muncul });
}

// Pelanggan unik: Pak Haji Darto memberi tip, Mbak Vina menggandakan reputasi, Mas Arif berutang lalu melunasi +10%.
{
  const dasar = F.buatAwal(2525);
  const harga = 200000;
  const d = structuredClone(dasar);
  const idD = siapSerah(d, { tokoh: 'darto', nama: 'Pak Haji Darto', harga, noda: 1 });
  const biasa = structuredClone(dasar);
  const idB = siapSerah(biasa, { harga, noda: 1 });
  const tipD = F.aksiAntar(d, idD).state.uang - F.aksiAntar(biasa, idB).state.uang;
  const tip = tipD === 60000;
  const v = structuredClone(dasar);
  const idV = siapSerah(v, { tokoh: 'vina', nama: 'Mbak Vina', harga, noda: 1 });
  const naikVina = F.aksiAntar(v, idV).state.reputasi - dasar.reputasi;
  const naikBiasa = F.aksiAntar(biasa, idB).state.reputasi - dasar.reputasi;
  const vina = Math.abs(naikVina - naikBiasa * 3) < 1e-9 && naikVina > 0;
  let arif = false;
  for (let b = 1; b < 40 && !arif; b += 1) {
    const a = structuredClone(dasar);
    a.benih = Math.imul(b, 2654435761) >>> 0;
    const id1 = siapSerah(a, { tokoh: 'arif', nama: 'Mas Arif', harga, noda: 1 });
    const a2 = F.aksiAntar(a, id1).state;
    if (a2.piutang !== harga) continue;
    const id2 = siapSerah(a2, { tokoh: 'arif', nama: 'Mas Arif', harga, noda: 1 });
    const a3 = F.aksiAntar(a2, id2).state;
    arif = a3.piutang === 0 && a3.uang - a2.uang >= Math.round(harga * 1.1);
  }
  const cerita = F.aksiAntar(d, idD).state.tokohKunjungan.darto === 1;
  cek('pelanggan unik', tip && vina && arif && cerita, { tipD, naikVina, naikBiasa, arif, cerita });
}

// Kontrak B2B: kiriman pagi masuk antrean, telat didenda, tiga kali telat putus, tuntas tanpa telat dapat bonus.
{
  let s = F.buatAwal(2626);
  s.selesai = 30;
  s.uang = 50_000_000;
  const k = { id: 1, nama: 'Hotel Uji', kain: 'Sprei hotel', ikon: 'handuk', lokasi: 'pusat', kg: 6, perKg: 30000, jam: 600, hari: 2, sisaHari: 2, denda: 108000, peringatan: 0, berlaku: s.menit + 2000 };
  s.tawaranKontrak = [k];
  s = F.aksiTerimaKontrak(s, 1).state;
  const masuk = s.kontrak.length === 1 && s.pesanan.some((p) => p.kontrak === 1 && p.status === 'antrian' && p.tenggat === 600);
  // Dengan staf, kiriman dikerjakan otomatis dan tuntas tanpa telat.
  s = F.aksiRekrut(s, 'laundry').state;
  s = F.aksiRekrut(s, 'antar').state;
  const uang0 = s.uang;
  s = sampaiBesok(s);
  const hari1 = s.kontrak[0]?.sisaHari === 1 && s.kontrak[0]?.peringatan === 0 && s.pesanan.some((p) => p.kontrak === 1 && p.status === 'antrian');
  for (let i = 0; i < 900 && !s.laporanTerakhir; i += 1) s = F.menitBerikut(s);
  const tuntas = s.kontrak.length === 0 && s.kontrakSelesai === 1 && s.uang > uang0;
  // Tanpa staf, kiriman telat: denda dan akhirnya putus.
  let t = F.buatAwal(2727);
  t.tawaranKontrak = [{ ...k, hari: 10, sisaHari: 10 }];
  t = F.aksiTerimaKontrak(t, 1).state;
  t.pesanan = t.pesanan.filter((p) => p.kontrak);
  const uangT = t.uang;
  for (let i = 0; i < 3; i += 1) t = sampaiBesok(t);
  const putus = t.kontrak.length === 0 && t.reputasi < 50 && uangT - t.uang >= 3 * k.denda;
  const batas = F.aksiTerimaKontrak({ ...F.buatAwal(2828), tawaranKontrak: [k, { ...k, id: 2 }], kontrak: [{ ...k, id: 3 }] }, 2).pesan.includes('Maksimal');
  cek('kontrak B2B', masuk && hari1 && tuntas && putus && batas, { masuk, hari1, tuntas, putus, batas, sisa: s.kontrak, selesai: s.kontrakSelesai });
}

// Saingan: muncul di lahan kosong, mengurangi pelanggan cabang dekat, bisa diambil alih atau bangkrut.
{
  let s = F.buatAwal(2929);
  s.selesai = 30;
  s.misi = 4;
  s = sampaiBesok(s);
  const muncul = s.saingan.length >= 1 && F.cabangDi(s, s.saingan[0].lokasi) < 0;
  const dekat = { ...structuredClone(s), saingan: [{ lokasi: 'kantor', nama: 'Uji', tahan: 5, kuat: 0.8 }] };
  const jauh = { ...structuredClone(s), saingan: [{ lokasi: 'taman', nama: 'Uji', tahan: 5, kuat: 0.8 }] };
  const efek = F.faktorSaingan(dekat) === 0.8 && F.faktorSaingan(jauh) > 0.8 && F.faktorSaingan({ ...dekat, promosiSisa: 10 }) > 0.8;
  const tolakBeli = F.aksiBeliCabang({ ...dekat, uang: 99_000_000, selesai: 400 }, 'kantor').pesan.includes('Ambil alih');
  const ambil = F.aksiAmbilAlih({ ...dekat, uang: 99_000_000, selesai: 400 }, 'kantor').state;
  const alih = ambil.saingan.length === 0 && ambil.lokasi === 'kantor' && ambil.sainganKalah === 1 && ambil.uang === 99_000_000 - F.hargaAmbilAlih('kantor');
  let b = { ...structuredClone(dekat), saingan: [{ lokasi: 'kantor', nama: 'Uji', tahan: 1, kuat: 0.8 }] };
  b = sampaiBesok(b);
  const bangkrut = !b.saingan.some((r) => r.nama === 'Uji') && b.sainganKalah >= 1;
  cek('saingan di peta', muncul && efek && tolakBeli && alih && bangkrut, { muncul, efek, tolakBeli, alih, bangkrut });
}

// Kejadian kawasan: menambah pelanggan di cabang kawasan itu dan memunculkan cucian khasnya.
{
  const s = F.buatAwal(3030);
  const dasar = F.peluangPelanggan(s);
  const festival = { ...s, acaraKawasan: { id: 'festival', lokasi: 'pusat', sisa: 100 } };
  const lain = { ...s, acaraKawasan: { id: 'wisuda', lokasi: 'kampus', sisa: 100 } };
  const ramai = F.peluangPelanggan(festival) > dasar && F.peluangPelanggan(lain) === dasar;
  let t = structuredClone(festival);
  t.pesanan = [];
  t.reputasi = 100;
  for (let i = 0; i < 300; i += 1) {
    t = F.menitBerikut(t);
    t.acaraKawasan = { id: 'festival', lokasi: 'pusat', sisa: 100 };
    t.pesanan = t.pesanan.filter((p) => p.status === 'tawaran').slice(-3);
    if (t.pesanan.some((p) => p.kain === 'Kostum festival')) break;
  }
  const khas = t.pesanan.some((p) => p.kain === 'Kostum festival');
  cek('kejadian kawasan', ramai && khas, { ramai, khas });
}

// Layanan alat: terbuka sesuai level, memunculkan pesanan layanan di cabang yang punya alat.
{
  let s = F.buatAwal(3131);
  s.uang = 20_000_000;
  const terkunci = F.aksiBeliAlat(s, 'sepatu').pesan.includes('level');
  s.selesai = 30;
  s = F.aksiBeliAlat(s, 'sepatu').state;
  const punya = s.alat.includes('sepatu') && F.aksiBeliAlat(s, 'sepatu').pesan.includes('sudah');
  s.reputasi = 100;
  let ada = false;
  for (let i = 0; i < 600 && !ada; i += 1) {
    s = F.menitBerikut(s);
    s.pesanan = s.pesanan.filter((p) => p.status === 'tawaran').slice(-3);
    ada = s.pesanan.some((p) => p.layanan === 'sepatu' && p.kain === 'Sepatu');
  }
  const cabangLain = F.aksiBeliCabang({ ...s, uang: 99_000_000, selesai: 400 }, 'kampus').state.alat.length === 0;
  cek('layanan dengan alat', terkunci && punya && ada && cabangLain, { terkunci, punya, ada, cabangLain });
}

// Waralaba: syarat level, cabang, reputasi; biaya lisensi dan royalti harian mengikuti reputasi.
{
  let s = F.buatAwal(3232);
  const syaratAwal = !F.syaratWaralaba(s);
  s.tawaranWaralaba = [{ id: 1, nama: 'Mitra Uji', kota: 'Depok', biaya: 8_000_000, royalti: 400_000, hari: 2, sisaHari: 2, dibayar: 0, kecewa: 0, berlaku: s.menit + 2000 }];
  const uang0 = s.uang;
  s = F.aksiTerimaWaralaba(s, 1).state;
  const lisensi = s.uang === uang0 + 8_000_000 && s.waralabaTotal === 1;
  const royaltiTinggi = F.royaltiHariIni({ ...s, reputasi: 100 }, s.waralaba[0]) > F.royaltiHariIni({ ...s, reputasi: 40 }, s.waralaba[0]);
  for (let i = 0; i < 900 && !s.laporanTerakhir; i += 1) s = F.menitBerikut(s);
  const bayar = (s.laporanTerakhir?.royalti ?? 0) > 0;
  s = sampaiBesok(F.aksiTutupLaporan(s).state);
  const habis = s.waralaba.length === 0;
  cek('waralaba', syaratAwal && lisensi && royaltiTinggi && bayar && habis, { syaratAwal, lisensi, royaltiTinggi, bayar, habis });
}

// Cerita: bab diklaim berurutan dan hanya bila tujuannya tercapai.
{
  let s = F.buatAwal(3333);
  const belum = F.aksiKlaimMisi(s).state === s;
  s.selesai = 10;
  const uang0 = s.uang;
  s = F.aksiKlaimMisi(s).state;
  const bab1 = s.misi === 1 && s.uang === uang0 + F.MISI[0].hadiah;
  const bab2Belum = F.aksiKlaimMisi(s).state === s;
  cek('cerita bab', belum && bab1 && bab2Belum, { belum, bab1, bab2Belum });
}

// Statistik per cabang: pemasukan dan pesanan dicatat per cabang dan direkap di laporan.
{
  let s = F.buatAwal(3434);
  s.uang = 99_000_000;
  s.selesai = 400;
  const id = siapSerah(s, { harga: 100000, noda: 1 });
  s = F.aksiAntar(s, id).state;
  const pusatOk = s.stat.selesaiHari === 1 && s.stat.masukHari > 0;
  s = F.aksiBeliCabang(s, 'kampus').state;
  const id2 = siapSerah(s, { harga: 50000, noda: 1 });
  s = F.aksiAntar(s, id2).state;
  for (let i = 0; i < 900 && !s.laporanTerakhir; i += 1) s = F.menitBerikut(s);
  const rekap = s.laporanTerakhir?.perCabang ?? [];
  const pusat = rekap.find((r) => r.lokasi === 'pusat');
  const kampus = rekap.find((r) => r.lokasi === 'kampus');
  const pisah = rekap.length === 2 && (pusat?.selesai ?? 0) >= 1 && (kampus?.selesai ?? 0) >= 1 && (pusat?.masuk ?? 0) > (kampus?.masuk ?? 0) * 0;
  const reset = F.daftarCabang(s).every((c) => c.stat.masukHari === 0) && F.daftarCabang(s).every((c) => c.stat.selesaiTotal >= 1);
  cek('statistik per cabang', pusatOk && pisah && reset, { pusatOk, rekap, reset });
}

// Simpanan lama tanpa data fitur baru tetap bisa dimuat.
{
  const lama = F.buatAwal(3535) as unknown as Record<string, unknown>;
  lama.stafLaundry = 2;
  for (const k of ['alat', 'sifat', 'stat', 'saingan', 'kontrak', 'tawaranKontrak', 'komplain', 'hargaPersen', 'pemasok', 'tokohKunjungan', 'misi', 'waralaba', 'viral', 'piutang']) delete lama[k];
  for (const c of lama.cabang as Array<Record<string, unknown>>) { delete c.alat; delete c.sifat; delete c.stat; }
  let s = F.normalisasi(lama as unknown as SimulasiState);
  const lengkap = s.sifat.laundry.length === 2 && s.hargaPersen === 100 && s.pemasok === 'standar' && Array.isArray(s.kontrak) && s.stat.masukTotal === 0;
  for (let i = 0; i < 50; i += 1) s = F.menitBerikut(s);
  cek('simpanan lama kota', lengkap && s.menit === 50, { lengkap });
}

// Investasi: pasar memakai benih sendiri, harga wajar, beli/jual, deposito, kupon.
{
  const a = F.buatAwal(6060);
  const b = structuredClone(a);
  b.investasi.benih = 12345;
  let x = a; let y = b;
  for (let i = 0; i < 2000; i += 1) { x = F.menitBerikut(x); y = F.menitBerikut(y); if (x.laporanTerakhir) { x = F.aksiTutupLaporan(x).state; y = F.aksiTutupLaporan(y).state; } }
  const terpisah = x.benih === y.benih && x.uang === y.uang && x.investasi.harga.bntr !== y.investasi.harga.bntr;
  cek('pasar memakai benih sendiri', terpisah, { benih: [x.benih, y.benih], bntr: [x.investasi.harga.bntr, y.investasi.harga.bntr] });

  let s = F.buatAwal(6161);
  for (let d = 0; d < 12; d += 1) s = sampaiBesok(s);
  const rdpu = s.investasi.harga.rdpu / 1000 - 1;
  const wajar = F.ASET.every((q) => Number.isFinite(s.investasi.harga[q.id]) && s.investasi.harga[q.id] > 0)
    && F.ASET.filter((q) => q.jenis === 'saham').every((q) => s.investasi.harga[q.id] >= 50);
  const riwayat = s.investasi.riwayat.bntr.length > 20 && s.investasi.berita.length >= 10;
  cek('harga pasar wajar', wajar && rdpu > 0.04 && rdpu < 0.07 && riwayat, { rdpu, wajar, riwayat: s.investasi.riwayat.bntr.length, berita: s.investasi.berita.length });

  // Saham dibeli per lot dengan biaya, jual semua mencatat untung/rugi.
  let t = F.buatAwal(6262);
  t.uang = 20_000_000;
  const h = t.investasi.harga.bntr;
  const beli = F.aksiBeliAset(t, 'bntr', 2_000_000);
  const lot = Math.floor(2_000_000 / (h * 100 * 1.0015));
  const biaya = Math.round(lot * h * 100 * 1.0015);
  const beliOk = beli.state.investasi.porto.bntr.unit === lot * 100 && beli.state.uang === t.uang - biaya;
  const kecil = F.aksiBeliAset(t, 'bntr', 100_000).state === t;
  t = beli.state;
  t.investasi.harga.bntr = Math.round(h * 1.2);
  const jual = F.aksiJualAset(t, 'bntr', 1).state;
  const hasil = Math.round(lot * 100 * Math.round(h * 1.2) * (1 - 0.0025));
  const jualOk = jual.uang === t.uang + hasil && !jual.investasi.porto.bntr && jual.investasi.realisasi === hasil - biaya;
  const setengah = F.aksiJualAset(beli.state, 'bntr', 0.5).state.investasi.porto.bntr.unit === (lot - Math.max(1, Math.floor(lot * 0.5))) * 100;
  cek('saham per lot dan biaya', beliOk && kecil && jualOk && setengah, { lot, beliOk, kecil, jualOk, setengah });

  // Kripto bisa pecahan, minimal Rp 10 ribu.
  const k = F.buatAwal(6363); k.uang = 1_000_000;
  const kb = F.aksiBeliAset(k, 'btk', 50_000).state;
  const kriptoOk = kb.uang === 950_000 && kb.investasi.porto.btk.unit > 0 && kb.investasi.porto.btk.unit < 0.001 && F.aksiBeliAset(k, 'btk', 5000).state === k;
  cek('kripto pecahan', kriptoOk, { unit: kb.investasi.porto.btk?.unit });

  // Deposito jatuh tempo membayar pokok dan bunga bersih pajak; cair awal kena denda.
  let dp = F.buatAwal(6464); dp.uang = 30_000_000;
  dp = F.aksiBukaDeposito(dp, 10_000_000, 3).state;
  const sesudahBuka = dp.uang;
  const bunga = Math.round(10_000_000 * 0.0425 * (3 / 12) * 0.8);
  let tempo = dp;
  for (let d = 0; d < 3; d += 1) tempo = sampaiBesok(tempo);
  const masukDepo = tempo.catatan.some((c) => c.includes('jatuh tempo'));
  const depoOk = tempo.investasi.deposito.length === 0 && masukDepo && tempo.investasi.realisasi === bunga;
  const cair = F.aksiCairkanDeposito(dp, dp.investasi.deposito[0].id).state;
  const cairOk = cair.uang === sesudahBuka + 10_000_000 - 50_000 && cair.investasi.deposito.length === 0;
  cek('deposito tempo dan cair awal', depoOk && cairOk && F.aksiBukaDeposito(dp, 500_000, 3).state === dp, { depoOk, cairOk, bunga, realisasi: tempo.investasi.realisasi });

  // Kupon obligasi dihitung per jam kepemilikan.
  let ob = F.buatAwal(6565); ob.uang = 20_000_000;
  ob = F.aksiBeliAset(ob, 'orn', 10_000_000).state;
  ob = sampaiBesok(ob);
  const kupon = ob.investasi.realisasi;
  const penuh = 10 * 1_000_000 * 0.065 / 12;
  let malam = F.buatAwal(6565); malam.uang = 20_000_000;
  for (let i = 0; i < 1500 && !malam.laporanTerakhir; i += 1) malam = F.menitBerikut(malam);
  malam = F.aksiBeliAset(malam, 'orn', 10_000_000).state;
  malam = F.aksiTutupLaporan(malam).state;
  cek('kupon per jam kepemilikan', Math.abs(kupon - penuh) < penuh * 0.1 && malam.investasi.realisasi === 0, { kupon, penuh, malam: malam.investasi.realisasi });

  // Simpanan lama tanpa investasi dilengkapi.
  const lama = F.buatAwal(6666) as unknown as Record<string, unknown>;
  delete lama.investasi;
  const n = F.normalisasi(lama as unknown as SimulasiState);
  cek('simpanan lama investasi', n.investasi.harga.btk > 0 && Array.isArray(n.investasi.deposito), {});
}

// ---------- Usaha lanjutan ----------
{
  // Manajer: dikunci level, menerima tawaran dan memperbaiki mesin di cabang latar, merekrut tiap pagi.
  let s = F.buatAwal(8080);
  s.uang = 200_000_000;
  const terkunci = F.aksiAngkatManajer(s).state === s;
  s.selesai = 120;
  s = F.aksiBeliCabang(s, 'pinggiran').state;
  s = F.aksiAngkatManajer(s).state;
  const punya = s.manajer === true;
  s.mesin[0].rusak = true;
  s = F.aksiPindahCabang(s, 0).state;
  for (let i = 0; i < 200; i += 1) s = F.menitBerikut(s);
  const latar = s.cabang[1];
  const rawat = !latar.mesin.some((m) => m.rusak);
  const layan = latar.pesanan.some((p) => p.status !== 'tawaran') || latar.stat.selesaiTotal > 0;
  s = sampaiBesok(s);
  const rekrut = s.cabang[1].stafLaundry >= 1 && s.cabang[1].stafAntar >= 1;
  cek('manajer cabang', terkunci && punya && rawat && layan && rekrut, { terkunci, punya, rawat, layan, rekrut });
}
{
  // Gedung: beli tunai menghentikan sewa, KPR dicicil saat tutup.
  let s = F.buatAwal(8181);
  s.uang = 50_000_000;
  const tunai = F.aksiBeliGedung(s, false).state;
  let a = tunai; let b = s;
  for (let i = 0; i < 100; i += 1) { a = F.menitBerikut(a); b = F.menitBerikut(b); }
  const bebasSewa = a.tagihanSewa === 0 && b.tagihanSewa > 0 && tunai.uang === s.uang - F.hargaGedung('pusat');
  let k = F.aksiBeliGedung(s, true).state;
  const dp = k.uang === s.uang - Math.round(F.hargaGedung('pusat') * F.DP_KPR) && k.kpr.length === 1;
  const sisa0 = k.kpr[0].sisa;
  k = sampaiBesok(k);
  const cicil = k.kpr[0].sisa === sisa0 - k.kpr[0].cicilan && k.laporanTerakhir === null;
  cek('gedung dan KPR', bebasSewa && dp && cicil, { bebasSewa, dp, cicil });
}
{
  // Laundry hijau: listrik dan air lebih hemat, bintang bonus bila lengkap.
  let s = F.buatAwal(8282);
  s.uang = 50_000_000;
  for (const m of s.mesin) { m.pesananId = 999; m.selesaiMenit = 99999; m.mulaiMenit = 0; }
  let hijau = F.aksiPasangHijau(F.aksiPasangHijau(F.aksiPasangHijau(s, 'surya').state, 'hemat').state, 'jemur').state;
  hijau.cuaca = 'cerah'; s.cuaca = 'cerah'; hijau.cuacaSisa = 9999; s.cuacaSisa = 9999;
  let x = s;
  for (let i = 0; i < 60; i += 1) { x = F.menitBerikut(x); hijau = F.menitBerikut(hijau); }
  const hemat = hijau.tagihanListrik < x.tagihanListrik * 0.6 && hijau.tagihanAir < x.tagihanAir * 0.6;
  const label = F.cabangHijau(hijau) && !F.cabangHijau(x);
  cek('laundry hijau', hemat && label, { listrik: [hijau.tagihanListrik, x.tagihanListrik], air: [hijau.tagihanAir, x.tagihanAir], label });
}
{
  // Armada: mobil membawa tiga pesanan sekali jalan; ojek online mengantar bila tidak ada kurir.
  let s = F.buatAwal(8383);
  s.uang = 50_000_000;
  s.pesanan = [];
  s = F.aksiRekrut(s, 'antar').state;
  s = F.aksiBeliMobil(s).state;
  for (let i = 0; i < 3; i += 1) siapSerah(s, { harga: 50000, diantar: true, noda: 0 });
  s.stafInfo.antar.energi = 100;
  const sesudah = F.menitBerikut(s);
  const mobil = sesudah.pesanan.filter((p) => p.status === 'siap').length === 0 && sesudah.kurirBebas.filter((m) => m > s.menit).length === 1;
  let o = F.buatAwal(8384);
  o.pesanan = [];
  siapSerah(o, { harga: 50000, diantar: true, noda: 0 });
  const tanpa = F.menitBerikut(o).pesanan.some((p) => p.status === 'siap');
  o = F.aksiAturOjol(o, true).state;
  const pakai = F.menitBerikut(o);
  const ojol = tanpa && !pakai.pesanan.some((p) => p.status === 'siap') && pakai.selesai === o.selesai + 1;
  cek('mobil box dan ojek online', mobil && ojol, { mobil, ojol });
}
{
  // Pajak 0,5% omzet bulan lalu ditarik tanggal 1; izin cabang menambah biaya lahan.
  let s = F.buatAwal(8484);
  s.uang = 10_000_000;
  s.menit = 29 * 1440;
  s.omzetBulan = 20_000_000;
  for (let i = 0; i < 900 && !s.laporanTerakhir; i += 1) s = F.menitBerikut(s);
  const pajak = s.pajakDibayar === 100000 && s.omzetBulan === 0;
  const c = F.buatAwal(8485); c.uang = 5_000_000 + F.IZIN_CABANG - 1; c.selesai = 30;
  const kurang = F.aksiBeliCabang(c, 'pinggiran').state === c;
  c.uang += 1;
  const cukup = F.aksiBeliCabang(c, 'pinggiran').state.uang === 0;
  cek('pajak dan izin', pajak && kurang && cukup, { pajak, dibayar: s.pajakDibayar, kurang, cukup });
}
{
  // Chat: permintaan cucian dari pelanggan unik masuk antrean bila diterima.
  let s = F.buatAwal(8585);
  s.tokohKunjungan = { ningsih: 2 };
  let ada = s;
  for (let d = 0; d < 15 && !ada.chat.some((c) => c.status === 'baru'); d += 1) ada = sampaiBesok(ada);
  const pesan = ada.chat.find((c) => c.status === 'baru');
  const terima = pesan ? F.aksiJawabChat(ada, pesan.id, true).state : ada;
  const masuk = !!pesan && terima.pesanan.some((p) => p.nama === 'Bu Ningsih' && p.status === 'antrian' && p.tokoh === 'ningsih');
  const dobel = pesan ? F.aksiJawabChat(terima, pesan.id, true).state === terima : false;
  cek('chat pelanggan', masuk && dobel && F.chatBelumDibaca(ada) > 0, { masuk, dobel });
}
{
  // Media sosial dan order online.
  let s = F.buatAwal(8686);
  s.uang = 10_000_000;
  const dasar = F.peluangPelanggan(s);
  s = F.aksiPosting(s, 'giveaway').state;
  const naik = s.pengikut > 0 && F.peluangPelanggan(s) > dasar;
  const sekali = F.aksiPosting(s, 'giveaway').state === s;
  s = F.aksiGabungOnline(s, true).state;
  let online = 0;
  for (let i = 0; i < 1500; i += 1) {
    s = F.menitBerikut(s);
    if (s.laporanTerakhir) s = F.aksiTutupLaporan(s).state;
    online += s.pesanan.filter((p) => p.online && p.status === 'tawaran').length > 0 ? 1 : 0;
  }
  const t = F.buatAwal(8687);
  t.pesanan = [];
  const id = siapSerah(t, { harga: 100000, diantar: false, noda: 0, online: true });
  const bayar = F.aksiAntar(t, id).state;
  const komisi = bayar.uang - t.uang === 85000 && bayar.online.ratingJumlah === 1;
  cek('media sosial dan order online', naik && sekali && online > 0 && komisi, { naik, sekali, online, komisi });
}
{
  // Banjir: mesin cabang di kawasan rawan rusak; asuransi menanggung.
  const coba = (asuransi: boolean) => {
    let s = F.buatAwal(8788);
    s.uang = 200_000_000; s.selesai = 300;
    s = F.aksiBeliCabang(s, 'sawah').state;
    s.asuransi = asuransi;
    for (let i = 0; i < 40; i += 1) {
      const x = structuredClone(s);
      F.mulaiBanjir(x);
      if (x.banjir?.lokasi === 'sawah' && x.catatan.some((c) => c.includes('merendam'))) return x;
      s.benih = Math.imul(i + 3, 2654435761) >>> 0;
    }
    return null;
  };
  const tanpa = coba(false);
  const dengan = coba(true);
  const rusak = !!tanpa && F.daftarCabang(tanpa)[1].mesin.some((m) => m.rusak);
  const ditanggung = !!dengan && !F.daftarCabang(dengan)[1].mesin.some((m) => m.rusak);
  const sepi = !!tanpa && F.peluangPelanggan(tanpa) === 0;
  cek('banjir dan asuransi', rusak && ditanggung && sepi, { rusak, ditanggung, sepi });
}
{
  // Ramadan dan 17-an berselang tiga bulan; inflasi menaikkan harga tiap tanggal 1.
  const ramadan = F.kalender(5).besar?.id === 'ramadan' && F.kalender(35).besar?.id !== 'ramadan' && F.kalender(95).besar?.id === 'ramadan';
  const tujuhbelas = F.kalender(47).besar?.id === 'agustusan' && F.kalender(17).besar?.id !== 'agustusan';
  const lebaran = F.kalender(27).besar?.id === 'lebaran';
  let s = F.buatAwal(8889);
  s.uang = 50_000_000;
  const deterjen = F.hargaDeterjen(s);
  s.menit = 29 * 1440;
  for (let i = 0; i < 900 && !s.laporanTerakhir; i += 1) s = F.menitBerikut(s);
  const inflasi = s.indeks > 1 && s.indeks < 1.01 && F.hargaDeterjen({ ...s, indeks: 1.2 }) > deterjen;
  cek('hari khusus dan inflasi', ramadan && tujuhbelas && lebaran && inflasi, { ramadan, tujuhbelas, lebaran, indeks: s.indeks });
}
{
  // Mini-game, kustomisasi, kucing, dan jual usaha.
  let s = F.buatAwal(8990);
  s.uang = 10_000_000;
  const q = s.pesanan[0];
  q.status = 'antrian'; q.fase = 0; q.noda = 3;
  const gosok = F.aksiGosokNoda(s, q.id, 0.95).state;
  const gosokOk = gosok.pesanan.find((p) => p.id === q.id)!.noda === 1 && F.aksiGosokNoda(gosok, q.id, 1).state === gosok;
  const id = siapSerah(s, { harga: 60000, noda: 0, diantar: false });
  const lipat = F.aksiLipatRapi(s, id, 0.8).state;
  const bintangRapi = F.hitungBintang(lipat, lipat.pesanan.find((p) => p.id === id)!).bintang >= F.hitungBintang(s, s.pesanan.find((p) => p.id === id)!).bintang;
  const gaya = F.aksiUbahGaya(s, 'dinding', F.WARNA_TOKO.dinding[2]).state;
  const gayaOk = gaya.gaya.dinding === F.WARNA_TOKO.dinding[2] && F.aksiUbahGaya(s, 'dinding', 0x123456).state === s;
  const kucing = F.aksiBeliKucing(s).state;
  const kucingOk = F.kenyamanan(kucing) === F.kenyamanan(s) + F.NYAMAN_KUCING;
  let u = F.buatAwal(8991);
  u.uang = 300_000_000; u.selesai = 600;
  const belum = F.aksiJualUsaha(u).state === u;
  u = F.aksiBeliCabang(u, 'pinggiran').state;
  u = F.aksiBeliCabang(u, 'jalan-raya').state;
  const jual = F.aksiJualUsaha(u).state;
  const warisan = jual.warisan.poin >= 20 && jual.warisan.kali === 1 && jual.cabang.length === 1 && jual.selesai === 0 && F.bonusWarisan(jual) > 0.3;
  cek('mini-game, gaya, kucing, warisan', gosokOk && bintangRapi && gayaOk && kucingOk && belum && warisan, { gosokOk, bintangRapi, gayaOk, kucingOk, belum, warisan, poin: jual.warisan.poin });
}
{
  // Tantangan mingguan: minggu ISO, semua pemain mulai dari keadaan yang sama, selesai di hari ke-3.
  const w = F.mingguIni(Date.UTC(2026, 11, 12));
  const iso = w === '2026-W50' && F.mingguIni(Date.UTC(2021, 0, 3)) === '2020-W53';
  const a = F.buatTantangan(w, { nama: 'A', laundry: 'A' });
  const b = F.buatTantangan(w, { nama: 'B', laundry: 'B' });
  const sama = a.benih === b.benih && JSON.stringify(a.pesanan) === JSON.stringify(b.pesanan) && a.tantangan?.minggu === w;
  const beda = F.buatTantangan('2026-W51', a.profil).benih !== a.benih;
  let s = a;
  for (let d = 0; d < F.HARI_TANTANGAN && !F.tantanganSelesai(s); d += 1) {
    for (let i = 0; i < 1500 && !s.laporanTerakhir; i += 1) s = F.menitBerikut(s);
    if (!F.tantanganSelesai(s)) s = F.aksiTutupLaporan(s).state;
  }
  const selesai = F.tantanganSelesai(s) && s.laporanTerakhir?.hari === F.HARI_TANTANGAN && F.skorTantangan(s) === F.nilaiUsaha(s);
  cek('tantangan mingguan', iso && sama && beda && selesai, { w, iso, sama, beda, selesai, skor: F.skorTantangan(s) });
}

// ---------- Operasional, staf, krisis, kesulitan ----------
{
  // Shift malam: toko tutup jam 24.00, pesanan malam lebih mahal, lembur dibayar.
  let s = F.buatAwal(9090);
  s = F.aksiRekrut(s, 'laundry').state;
  s = F.aksiAturShiftMalam(s, true).state;
  for (let i = 0; i < 1100 && !s.laporanTerakhir; i += 1) s = F.menitBerikut(s);
  const tutupMalam = s.laporanTerakhir !== null && F.jamTutup(s) === '24.00' && (s.laporanTerakhir?.gaji ?? 0) === F.GAJI_HARIAN + F.GAJI_LEMBUR;
  const besokPagi = s.menit % 1440 === 0;
  const malam = { ...F.buatAwal(9091), menit: F.MENIT_BUKA + 30, shiftMalam: true } as SimulasiState;
  const tolakMati = F.aksiAturShiftMalam(malam, false).state === malam;
  cek('shift malam', tutupMalam && besokPagi && tolakMati && F.jamMalam(malam), { tutupMalam, besokPagi, tolakMati, gaji: s.laporanTerakhir?.gaji });
}
{
  // Laundry koin memberi pendapatan pasif dan aus; loker mengirim titipan tiap pagi; produk terjual di loket.
  let s = F.buatAwal(9191);
  s.uang = 50_000_000;
  for (let i = 0; i < 4; i += 1) s = F.aksiBeliKoin(s).state;
  const maks = F.aksiBeliKoin(s).state === s;
  const awal = s.uang;
  for (let i = 0; i < 600; i += 1) s = F.menitBerikut(s);
  const koin = s.koin.aus > 0 && F.kondisiKoin(s) < 100 && s.stat.masukTotal > 0;
  s = F.aksiServisKoin(s).state;
  const servis = s.koin.aus === 0;
  let l = F.buatAwal(9192);
  l.uang = 10_000_000;
  l = F.aksiPasangLoker(l, 'stasiun').state;
  l = sampaiBesok(l);
  const loker = l.pesanan.some((p) => p.khusus === 'Titipan loker' && p.status === 'antrian' && p.diantar);
  let j = F.buatAwal(9193);
  j.uang = 10_000_000;
  j = F.aksiStokProduk(j, 'parfum').state;
  j.pesanan = [];
  let terjual = 0;
  for (let i = 0; i < 30; i += 1) {
    const id = siapSerah(j, { harga: 50000, noda: 0, diantar: false });
    j = F.aksiAntar(j, id).state;
    terjual = j.produkTerjual;
  }
  const jual = terjual > 3 && j.produk.parfum === 10 - terjual;
  cek('koin, loker, jualan loket', maks && koin && servis && loker && jual, { maks, koin, servis, loker, terjual, uang: s.uang - awal });
}
{
  // Semangat: lembur dan lelah menurunkan, bonus menaikkan; semangat rendah bisa mogok; permintaan gaji.
  let s = F.buatAwal(9292);
  s.uang = 50_000_000;
  s = F.aksiRekrut(s, 'laundry').state;
  s.stafInfo.laundry.semangat = 20;
  let mogok = false;
  let minta = false;
  for (let d = 0; d < 40 && !(mogok && minta); d += 1) {
    s = sampaiBesok(s);
    if (s.mogok === 'laundry') mogok = true;
    if (s.permintaanGaji.length > 0) minta = true;
    s.stafInfo.laundry.semangat = d % 2 ? 20 : 40;
    s.permintaanGaji = minta ? s.permintaanGaji : [];
  }
  const bonus = F.aksiBonusStaf(s).state;
  const naik = (bonus.stafInfo.laundry.semangat ?? 0) >= (s.stafInfo.laundry.semangat ?? 0) + 20 && bonus.mogok === null;
  const req = s.permintaanGaji[0];
  const setuju = req ? F.aksiJawabGaji(s, req.id, true).state : s;
  const gajiNaik = !req || setuju.gajiNaik.laundry === 1;
  cek('semangat, mogok, naik gaji', mogok && minta && naik && gajiNaik, { mogok, minta, naik, gajiNaik });
}
{
  // Karier: staf berpengalaman jadi manajer bergaji lebih murah.
  let s = F.buatAwal(9393);
  s.uang = 10_000_000;
  s = F.aksiRekrut(s, 'laundry').state;
  const belum = F.aksiPromosiManajer(s, 'laundry').state === s;
  s.stafInfo.laundry.xp = 60;
  const p = F.aksiPromosiManajer(s, 'laundry').state;
  const ok = p.manajer && p.manajerInternal && p.stafLaundry === 0;
  let t = sampaiBesok(p);
  const gaji = t.riwayatLaporan[0]?.gaji === F.GAJI_MANAJER_INTERNAL;
  cek('karier staf jadi manajer', belum && ok && gaji, { belum, ok, gaji: t.riwayatLaporan[0]?.gaji });
}
{
  // Krisis: klaim palsu terbongkar CCTV; air mati menghentikan mesin cuci sampai beli air tangki.
  const s = F.buatAwal(9494);
  s.uang = 5_000_000;
  s.komplain = [
    { id: 1, nama: 'A', masalah: 'x', harga: 50000, nilai: 30000, berlaku: s.menit + 100, lokasi: 'pusat', palsu: true },
    { id: 2, nama: 'B', masalah: 'y', harga: 50000, nilai: 30000, berlaku: s.menit + 100, lokasi: 'pusat', palsu: false },
  ];
  const a = F.aksiKomplain(s, 1, 'periksa').state;
  const palsu = !a.komplain.some((k) => k.id === 1) && a.reputasi === s.reputasi + 1;
  const b = F.aksiKomplain(s, 2, 'periksa').state;
  const asli = b.komplain.find((k) => k.id === 2)?.diperiksa === true;
  const w = F.buatAwal(9495);
  w.airMati = true;
  const q = w.pesanan[0]; q.status = 'antrian'; q.fase = 0; q.kg = 4; q.minLevel = 1;
  const cuci = w.mesin.find((m) => m.jenis === 'cuci')!;
  const mati = F.aksiMulai(w, q.id, cuci.id).state === w;
  w.uang = 5_000_000;
  const tangki = F.aksiBeliAirTangki(w).state;
  const jalan = F.aksiMulai(tangki, q.id, cuci.id).state !== tangki;
  cek('krisis: CCTV dan air tangki', palsu && asli && mati && jalan, { palsu, asli, mati, jalan });
}
{
  // Saingan menawar cabang; menerima tawaran menjual cabang itu.
  let s = F.buatAwal(9595);
  s.uang = 300_000_000; s.selesai = 600;
  for (const id of ['pinggiran', 'jalan-raya', 'kampus']) s = F.aksiBeliCabang(s, id).state;
  s = F.aksiPindahCabang(s, 2).state;
  s.tawaranBeli = { lokasi: 'jalan-raya', harga: 12_000_000, nama: 'WashMart', berlaku: 99 };
  const uang = s.uang;
  const jual = F.aksiJawabTawaranBeli(s, true).state;
  const ok = jual.cabang.length === 3 && F.cabangDi(jual, 'jalan-raya') < 0 && jual.uang === uang + 12_000_000 && jual.lokasi === 'pusat';
  const t = { ...s, tawaranBeli: { lokasi: 'pinggiran', harga: 1, nama: 'X', berlaku: 99 } } as SimulasiState;
  const tolak = F.aksiJawabTawaranBeli(t, false).state.cabang.length === 4;
  // Kesulitan: tagihan dan kesabaran berubah, tantangan menolak diubah.
  let santai = F.aksiAturKesulitan(F.buatAwal(9596), 'santai').state;
  let sulit = F.aksiAturKesulitan(F.buatAwal(9596), 'sulit').state;
  for (let i = 0; i < 60; i += 1) { santai = F.menitBerikut(santai); sulit = F.menitBerikut(sulit); }
  const tagihan = santai.tagihanSewa < sulit.tagihanSewa;
  const tantangan = F.buatTantangan('2026-W50', s.profil);
  const kunci = F.aksiAturKesulitan(tantangan, 'santai').state === tantangan;
  cek('saingan menawar dan kesulitan', ok && tolak && tagihan && kunci, { ok, tolak, tagihan, kunci, lokasi: jual.lokasi });
}
{
  // Dividen: saham dan dana properti membagi dividen per jam kepemilikan, masuk kas tiap pagi.
  let s = F.buatAwal(9696);
  s.uang = 50_000_000;
  s = F.aksiBeliAset(s, 'dire', 10_000_000).state;
  const nilai = F.nilaiAset(s, 'dire');
  s = sampaiBesok(s);
  const perkiraan = nilai * 0.07 / 12;
  const dividen = s.investasi.dividenTotal;
  const wajar = dividen > perkiraan * 0.8 && dividen < perkiraan * 1.2;
  const tanpa = F.ASET.find((a) => a.id === 'cuci')?.dividen === undefined && F.ASET.filter((a) => (a.dividen ?? 0) > 0).length >= 6;
  cek('investasi berdividen', wajar && tanpa && s.catatan.some((c) => c.includes('Dividen')), { dividen, perkiraan: Math.round(perkiraan), tanpa });
}
{
  // Manajer: kopi untuk staf lelah, deterjen, air tangki, dan komplain yang hampir lewat.
  let s = F.buatAwal(9797);
  s.uang = 50_000_000;
  s.selesai = 120;
  s = F.aksiRekrut(s, 'laundry').state;
  s = F.aksiAngkatManajer(s).state;
  s.stafInfo.laundry.energi = 20;
  s.deterjen = 0;
  s.airMati = true;
  s.komplain = [{ id: 7, nama: 'Z', masalah: 'x', harga: 50000, nilai: 30000, berlaku: s.menit + 10, lokasi: 'pusat' }];
  const t = F.menitBerikut(s);
  const kopi = t.stafInfo.laundry.energi > 40;
  const deterjen = t.catatan.some((c) => c.includes('Manajer memesan 5 takaran deterjen'));
  const air = !t.airMati;
  const komplain = t.komplain.length === 0;
  cek('tugas manajer', kopi && deterjen && air && komplain, { kopi, deterjen, air, komplain });
}
{
  // Naik level semua mesin ke maksimal sekaligus; uang terbatas dibagi merata dari tahap termurah.
  let s = F.buatAwal(9898);
  s.uang = 100_000_000;
  const biaya = F.biayaNaikMaks(F.mesinBisaNaik(s));
  const awal = s.uang;
  s = F.aksiNaikMaksSemua(s).state;
  const semuaMaks = s.mesin.every((m) => m.level === 3) && awal - s.uang === biaya;
  let t = F.buatAwal(9898);
  t.uang = F.BIAYA_NAIK_LEVEL * t.mesin.length;
  t = F.aksiNaikMaksSemua(t, 'cuci').state;
  const perJenis = t.mesin.filter((m) => m.jenis !== 'cuci').every((m) => m.level === 1) && t.mesin.filter((m) => m.jenis === 'cuci').every((m) => m.level > 1);
  cek('naik level semua ke maks', semuaMaks && perJenis, { semuaMaks, perJenis, biaya });
}
{
  // Kota hidup: jam sibuk, halte, pasar malam, papan iklan, gudang, bengkel, renovasi, tol.
  let s = F.buatAwal(10101);
  s.uang = 100_000_000;
  const pagiKantor = F.faktorJamSibuk('kantor', 60);
  const malamKantor = F.faktorJamSibuk('kantor', 13 * 60);
  const sabtuSore = 5 * 1440 + 11 * 60; // hari 6 = Sabtu, jam 18
  const pasar = F.pasarMalamAktif(sabtuSore) && !F.pasarMalamAktif(sabtuSore - 1440);
  const dasar = F.faktorKota(s);
  const iklan = F.aksiSewaBillboard(s, 'pusat');
  s = iklan.state;
  const naikIklan = Math.abs(F.faktorKota(s) / dasar - F.FAKTOR_BILLBOARD) < 1e-9;
  const tolakLuar = F.aksiSewaBillboard(s, 'kampus').state === s;
  const hargaAwal = F.hargaDeterjen(s);
  const gudang = F.dekatFasilitas('sawah', 'gudang') && F.dekatFasilitas('pasar', 'gudang') && !F.dekatFasilitas('pusat', 'gudang');
  s.cabang.push({ ...structuredClone(s.cabang[0]), lokasi: 'pasar' });
  const murah = F.hargaDeterjen(s) < hargaAwal;
  s.renovasi = { lokasi: 'pusat', sampai: s.menit + 100, baru: s.menit + 200 };
  const renov = F.faktorRenovasi(s, 'pusat') === 0.7;
  const t = F.buatAwal(10101);
  const iklanHabis = (() => { let x = F.aksiSewaBillboard({ ...t, uang: 1e8 }, 'pusat').state; for (let d = 0; d < 4; d += 1) x = sampaiBesok(x); return x.billboard.length === 0; })();
  cek('kota hidup', pagiKantor > malamKantor && pasar && naikIklan && tolakLuar && gudang && murah && renov && iklanHabis,
    { pagiKantor, malamKantor, pasar, naikIklan, tolakLuar, gudang, murah, renov, iklanHabis });
}
{
  // Permintaan khusus: dipenuhi memberi bintang dan tip, diabaikan menurunkan bintang; alat menghapus tambahan waktu.
  let s = F.buatAwal(20202);
  s.uang = 50_000_000;
  const p = { ...F.buatAwal(20202).pesanan[0] ?? {}, id: 999, nama: 'Uji', kain: 'Kaos', ikon: 'kaos', kg: 4, noda: 1, harga: 100000, tenggat: s.menit + 300, fase: 0, status: 'antrian', mesinId: null, diantar: false, kilat: false, khusus: null, minLevel: 1, putaranCuci: 1, datang: s.menit, pakaiDeterjen: false, langganan: false, member: false, permintaan: 'pisah-putih', dipenuhi: false, tambahMenit: 0 } as any;
  s.pesanan.push(p);
  const abai = F.hitungBintang(s, p).bintang;
  s = F.aksiPenuhiPermintaan(s, 999).state;
  const q = s.pesanan.find((x) => x.id === 999)!;
  const penuh = F.hitungBintang(s, q).bintang;
  const cuci = s.mesin.find((m) => m.jenis === 'cuci')!;
  const lama = F.perkiraanDurasi(s, q, cuci);
  s.produksi = ['sortir'];
  const t = F.buatAwal(20202);
  t.uang = 50_000_000;
  t.pesanan.push({ ...p });
  t.produksi = ['sortir'];
  const t2 = F.aksiPenuhiPermintaan(t, 999).state;
  const cepat = F.perkiraanDurasi(t2, t2.pesanan.find((x) => x.id === 999)!, cuci);
  const lewat = !F.bisaPenuhi({ ...p, fase: 1 });
  cek('permintaan khusus', penuh > abai && lama === cepat + 10 && lewat, { abai, penuh, lama, cepat, lewat });
}
{
  // Alat produksi: bak rendam mempercepat noda, mesin lipat mempercepat setrika, butuh level.
  let s = F.buatAwal(30303);
  s.uang = 50_000_000;
  const tolak = F.aksiBeliProduksi(s, 'lipat').state === s;
  s.selesai = 2000;
  const p = { kg: 6, noda: 3, permintaan: null } as any;
  const cuci = s.mesin.find((m) => m.jenis === 'cuci')!;
  const setrika = s.mesin.find((m) => m.jenis === 'setrika')!;
  const a = F.perkiraanDurasi(s, p, cuci);
  const b = F.perkiraanDurasi(s, p, setrika);
  s = F.aksiBeliProduksi(s, 'rendam').state;
  s = F.aksiBeliProduksi(s, 'lipat').state;
  const c = F.perkiraanDurasi(s, p, cuci);
  const d = F.perkiraanDurasi(s, p, setrika);
  cek('alat produksi', tolak && c < a && d < b && s.produksi.length === 2, { tolak, a, c, b, d });
}
{
  // Rak jemur: kering gratis saat cerah, hujan memaksa angkat; tanpa staf cucian basah setelah 10 menit.
  let s = F.buatAwal(40404);
  s.uang = 50_000_000;
  s.cuaca = 'cerah';
  s.cuacaSisa = 999;
  s = F.aksiBeliRakJemur(s).state;
  const p = { id: 777, nama: 'Jemur', kain: 'Kaos', ikon: 'kaos', kg: 3, noda: 0, harga: 50000, tenggat: s.menit + 600, fase: 1, status: 'antrian', mesinId: null, diantar: false, kilat: false, khusus: null, minLevel: 1, putaranCuci: 1, datang: s.menit, pakaiDeterjen: false, langganan: false, member: false } as any;
  s.pesanan.push(p);
  s = F.aksiJemur(s, 777).state;
  const dijemur = s.pesanan.find((x) => x.id === 777)!.status === 'proses' && s.jemuran[0].pesananId === 777;
  let kering = s;
  for (let i = 0; i < F.durasiJemur(s, p) + 1; i += 1) kering = F.menitBerikut(kering);
  const lanjut = kering.pesanan.find((x) => x.id === 777)?.fase === 2;
  let h = F.aksiJemur({ ...F.buatAwal(40404), uang: 1e8, jemuran: [{ pesananId: null, mulai: 0, selesai: 0, hujanSejak: null }], pesanan: [{ ...p }], cuaca: 'cerah', cuacaSisa: 999 } as any, 777).state;
  h.cuaca = 'hujan';
  for (let i = 0; i < 12; i += 1) h = F.menitBerikut(h);
  const basah = h.pesanan.find((x) => x.id === 777);
  const kehujanan = !!basah?.basah && basah.status === 'antrian' && h.jemuran[0].pesananId === null;
  const sore = F.aksiJemur({ ...s, menit: 9 * 60 + 5 } as any, 777);
  cek('rak jemur', dijemur && lanjut && kehujanan && sore.state.menit === 9 * 60 + 5, { dijemur, lanjut, kehujanan });
}
{
  // Event musiman dan replay hari.
  let s = F.buatAwal(50505);
  s = F.aksiAturEventMusim(s, 'imlek').state;
  let ada = false;
  s.uang = 1e8;
  for (let i = 0; i < 600 && !ada; i += 1) {
    s = F.menitBerikut(s);
    if (s.pesanan.some((p) => p.khusus === 'Cheongsam dan baju merah')) ada = true;
  }
  let r = F.buatAwal(50505);
  while (!r.laporanTerakhir) r = F.menitBerikut(r);
  const lap = r.laporanTerakhir;
  const jejak = (lap.jejak ?? []).length >= 13 && (lap.jejak ?? []).reduce((t, j) => t + j.datang, 0) > 0;
  const wawasan = (lap.wawasan ?? []).length >= 2 && r.jejak.length === 0;
  cek('event musiman dan replay hari', ada && jejak && wawasan, { ada, jejak, wawasan, contoh: lap.wawasan?.[0] });
}
{
  // Liburan: dijadwalkan, hari H semua cabang tutup, pesanan ditunda tanpa denda, staf segar, adegan muncul.
  let s = F.buatAwal(60606);
  s.uang = 50_000_000;
  s = F.aksiRekrut(s, 'laundry').state;
  s.stafInfo.laundry.semangat = 40;
  const hariIni = F.hari(s.menit);
  const tolakHariIni = F.aksiJadwalLiburan(s, hariIni, 'pantai').state === s;
  const tolakTgl1 = !!F.alasanTolakLiburan(s, 31);
  const uangAwal = s.uang;
  s = F.aksiJadwalLiburan(s, hariIni + 1, 'pantai').state;
  const bayar = uangAwal - s.uang === F.biayaLiburan(s, 'pantai');
  const p = { id: 4242, nama: 'Libur', kain: 'Kaos', ikon: 'kaos', kg: 3, noda: 0, harga: 50000, tenggat: s.menit + 900, fase: 0, status: 'antrian', mesinId: null, diantar: true, kilat: false, khusus: null, minLevel: 1, putaranCuci: 1, datang: s.menit, pakaiDeterjen: false, langganan: false, member: false } as any;
  s.pesanan.push(p);
  s.stafLaundry = 0;
  const telatAwal = s.telat;
  while (!s.laporanTerakhir) s = F.menitBerikut(s);
  const lompat = F.hari(s.menit) === hariIni + 2 && !!s.adeganLiburan && s.liburan === null;
  const semangat = (s.stafInfo.laundry.semangat ?? 0) >= 70;
  const q = s.pesanan.find((x) => x.id === 4242);
  const aman = !!q && q.status === 'antrian' && q.tenggat >= s.menit + 120;
  s = F.aksiTutupLaporan(s).state;
  s = F.aksiSelesaiAdeganLiburan(s).state;
  const batal = F.aksiBatalLiburan(F.aksiJadwalLiburan({ ...s, uang: 1e8 }, F.hari(s.menit) + 3, 'bali').state);
  cek('liburan bersama', tolakHariIni && tolakTgl1 && bayar && lompat && semangat && aman && s.adeganLiburan === null && batal.state.liburan === null,
    { tolakHariIni, tolakTgl1, bayar, lompat, semangat, aman, q: q && [q.status, q.tenggat], menit: s.menit, telat: [telatAwal, s.telat] });
}
{
  // Kota baru: syarat level, nilai usaha, dan izin; harga dan pendapatan berlipat di kota mewah.
  let s = F.buatAwal(70707);
  const total = F.LOKASI.length === 68 && F.infoLokasi('permata-pusat').harga === 60_000_000 && F.infoLokasi('mahkota-alun').harga === 630_000_000;
  const tolakLevel = F.aksiBukaKota(s, 'permata').state === s;
  s.selesai = 99999;
  s.uang = 100_000_000;
  const tolakAset = !!F.alasanTolakKota(s, 'permata') && F.nilaiUsaha(s) < 300_000_000;
  s.uang = 400_000_000;
  const tolakBeli = F.aksiBeliCabang(s, 'permata-pusat').state === s;
  s = F.aksiBukaKota(s, 'permata').state;
  const terbuka = F.kotaTerbuka(s, 'permata') && s.uang === 350_000_000;
  const mesinAsri = F.hargaMesin(s, 'cuci');
  s = F.aksiBeliCabang(s, 'permata-pusat').state;
  const pindah = s.lokasi === 'permata-pusat' && F.hargaMesin(s, 'cuci') === mesinAsri * 2 && F.hargaRekrut(s) === F.HARGA_REKRUT * 2;
  const jauh = !F.dekatFasilitas('permata-pusat', 'gudang') && F.kotaDari('mahkota-kampus') === 'mahkota' && F.idDasar('mahkota-kampus') === 'kampus';
  let mahal = false;
  for (let i = 0; i < 400 && !mahal; i += 1) {
    s = F.menitBerikut(s);
    const p = s.pesanan.find((x) => x.status === 'tawaran');
    if (p && p.harga >= 2 * 2 * 10000) mahal = true;
  }
  cek('kota baru', total && tolakLevel && tolakAset && tolakBeli && terbuka && pindah && jauh && mahal, { total, tolakLevel, tolakAset, tolakBeli, terbuka, pindah, jauh, mahal });
}
{
  // Perjalanan antar kota, pelanggan sultan dan VIP, milik pribadi, dan akhir cerita.
  let s = F.buatAwal(80808);
  s.selesai = 99999;
  s.uang = 20_000_000_000;
  s = F.aksiBukaKota(s, 'permata').state;
  s = F.aksiBukaKota(s, 'mahkota').state;
  s = F.aksiBeliCabang(s, 'permata-pusat').state;
  s = F.aksiPindahCabang(s, 0).state;
  const jalan = !!s.perjalanan && s.lokasi === 'permata-pusat' && s.perjalanan.moda === 'kereta';
  for (let i = 0; i < F.durasiPerjalanan('permata', 'asri', 'kereta') + 1; i += 1) s = F.menitBerikut(s);
  const tiba = s.lokasi === 'pusat' && s.perjalanan === null;
  s = F.aksiBeliPribadi(s, 'helikopter').state;
  const heli = F.modaTerbaik(s) === 'helikopter' && F.durasiPerjalanan('asri', 'mahkota', 'helikopter') < F.durasiPerjalanan('asri', 'mahkota', 'kereta') / 3;
  s = F.aksiBeliCabang(s, 'mahkota-pusat').state;
  let sultan = false;
  let t = s;
  for (let i = 0; i < 4000 && !sultan; i += 1) {
    t = F.menitBerikut(t);
    if (t.laporanTerakhir) t = F.aksiTutupLaporan(t).state;
    if (t.pesanan.some((p) => p.sultan)) sultan = true;
  }
  let vip = false;
  let v = F.buatAwal(80809);
  v.selesai = 99999;
  for (let i = 0; i < 12000 && !vip; i += 1) {
    v = F.menitBerikut(v);
    if (v.laporanTerakhir) v = F.aksiTutupLaporan(v).state;
    if (v.pesanan.some((p) => p.vip)) vip = true;
  }
  const syarat = F.syaratTamat(s);
  while (!s.laporanTerakhir) s = F.menitBerikut(s);
  const tamat = s.tamat && s.adeganTamat;
  s = F.aksiSelesaiAdeganTamat(F.aksiTutupLaporan(s).state).state;
  cek('kota, sultan, VIP, milik pribadi, tamat', jalan && tiba && heli && sultan && vip && syarat.terpenuhi && tamat && !s.adeganTamat,
    { jalan, tiba, heli, sultan, vip, syarat, tamat });
}
{
  // Mantan bos, tamu misterius, reality show, dan stasiun orbit.
  let s = F.buatAwal(11111);
  s.uang = 1e9;
  s.selesai = 2000;
  while (!s.laporanTerakhir) s = F.menitBerikut(s);
  s = F.aksiTutupLaporan(s).state;
  const bos = s.saingan.find((r) => r.bos);
  const muncul = !!bos && s.adeganBos === 'muncul' && s.bosMuncul;
  s = F.aksiSelesaiAdeganBos(s).state;
  s.saingan = s.saingan.map((r) => (r.bos ? { ...r, tahan: 1 } : r));
  while (!s.laporanTerakhir) s = F.menitBerikut(s);
  const kalah = s.adeganBos === 'kalah' && !s.saingan.some((r) => r.bos);
  s = F.aksiSelesaiAdeganBos(F.aksiTutupLaporan(s).state, true).state;
  const manajer = F.daftarCabang(s).some((c) => c.manajer);
  // Tamu misterius saat shift malam.
  let h = F.buatAwal(22222);
  h = F.aksiAturShiftMalam(h, true).state;
  let hantu = false;
  for (let i = 0; i < 40 && !hantu; i += 1) {
    while (h.menit % 1440 < F.MENIT_HANTU && !h.laporanTerakhir) h = F.menitBerikut(h);
    for (let j = 0; j < 170 && !h.laporanTerakhir; j += 1) {
      h = F.menitBerikut(h);
      if (h.pesanan.some((p) => p.hantu)) { hantu = true; break; }
    }
    if (h.laporanTerakhir) h = F.aksiTutupLaporan(h).state;
  }
  const tamu = h.pesanan.find((p) => p.hantu && p.status === 'tawaran');
  const kedip = tamu ? F.aksiTolak(h, tamu.id).state.kedip > h.menit : false;
  // Reality show: rating tinggi membuat tenar.
  let r = F.buatAwal(33333);
  r.menit = F.menitTutup(r) - 1;
  r.pesanan = [];
  r.realityShow = { hari: F.hari(r.menit), rating: 90 };
  while (!r.laporanTerakhir) r = F.menitBerikut(r);
  const tenar = r.tenar > 0 && r.laporanTerakhir.reality?.rating === 90;
  // Orbit: butuh tamat, hanya roket.
  let o = F.buatAwal(44444);
  o.selesai = 999999;
  o.uang = 50_000_000_000;
  const tolakOrbit = F.aksiBukaKota(o, 'orbit').state === o;
  o.tamat = true;
  o = F.aksiBukaKota(o, 'orbit').state;
  o = F.aksiBeliCabang(o, 'orbit-pusat').state;
  const roket = F.modaTersedia(o, 'orbit', 'asri').join() === 'roket' && F.modaTerbaik(o, 'asri', 'orbit') === 'roket';
  o = F.aksiPindahCabang(o, 0).state;
  const terbang = o.perjalanan?.moda === 'roket' && F.infoLokasi('orbit-pusat').nama === 'Modul inti';
  cek('bos, hantu, reality show, orbit', muncul && kalah && manajer && hantu && kedip && tenar && tolakOrbit && roket && terbang,
    { muncul, kalah, manajer, hantu, kedip, tenar, tolakOrbit, roket, terbang });
}
