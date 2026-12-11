# PRD Laundry Simulator 3D

Versi 1.0 · 11 Desember 2026 · Status: terbit di https://gamekusuka.my.id/laundry3d/

## Asumsi

Dokumen ini menjelaskan keadaan permainan yang sudah berjalan, bukan rencana masa depan. Satu pemain mengelola satu toko laundry kecil, tanpa akun, tanpa server, dan tanpa data yang dikirim keluar. Seluruh progres tersimpan di `localStorage` peramban. Waktu berjalan otomatis dengan perbandingan 1 detik nyata sama dengan 1 menit permainan. Angka yang ditulis di sini mengikat ke konstanta di `src/mesin/simulasi.ts`; bila keduanya berbeda, kode yang dipakai sebagai kebenaran sampai dokumen diperbarui.

## Model bisnis

- Yang dijual: jasa cuci, kering, dan setrika/lipat per pesanan satuan.
- Pelanggan datang sendiri sebagai tawaran, dengan nama, jenis kain, berat, tingkat noda, harga, dan tenggat.
- Pemain menerima atau menolak tawaran, lalu menjalankan tiga tahap mesin.
- Uang masuk hanya saat pesanan diantar, bukan saat diterima.
- Biaya keluar terus: listrik dan air mengikuti pemakaian mesin, sewa per menit, gaji staf per hari, promosi, perbaikan, dan pembelian alat.
- Pemain bisa meminjam bank untuk menambah modal, dengan bunga harian.
- Toko buka 07.00 sampai 21.00. Tutup hari memunculkan laporan keuangan.

## Alur harian

| Jam | Kejadian |
|---|---|
| 07.00 | Hari baru dimulai, waktu berjalan otomatis. Mesin kosong menyala siaga. |
| Sepanjang hari | Tawaran pelanggan muncul bertahap. Terima, mulai mesin, pindah tahap, antar. |
| Tiap menit | Tagihan listrik, air, sewa menumpuk. Staf laundry mengisi mesin kosong, staf antar mengantar pesanan siap. |
| Tiap 840 menit buka | Jam 21.00, waktu dijeda, gaji ditagih, tagihan dibayar, popup laporan keuangan muncul. |
| Setelah popup | Jam tutup sampai buka besok dilewati otomatis, kembali ke 07.00 hari berikutnya. |

Satu hari buka = 840 menit permainan = 14 menit nyata. Uang, reputasi, level, dan riwayat laporan berlanjut antar hari.

## Aturan inti

**Pesanan.** Berat 2 sampai 9 kg, noda 1 sampai 3, harga `berat × tarif kain + noda × Rp 20.000`, tenggat `menit + maks(90, 120 + berat × 8 - noda × 5)`. Pesanan telat dibatalkan, reputasi turun 2. Pesanan di antrean bisa dibatalkan pemain, reputasi turun 2, tidak dihitung telat.

**Tiga tahap.** Cuci, kering, setrika dan lipat. Lama kerja berbanding lurus dengan berat: cuci 4, kering 2,5, setrika 1,5 menit per kg dibagi level mesin. Noda menambah 5 menit per tingkat saat cuci, atau 2 menit bila deterjen tersedia. Minimal 5 menit. Tanpa staf, semua tahap dimulai manual. Kartu pelanggan hanya menawarkan satu mesin kosong yang cocok, dengan estimasi durasi.

**Mesin.** Tiga jenis, level 1 sampai 3, kapasitas awal 8 kg, naik 2 kg per level. Mesin bisa rusak saat bekerja, perbaikan Rp 150.000 × level. Naik level Rp 800.000 × level. Estimasi kerusakan 0,08 persen per menit mesin bekerja.

**Kuota seimbang.** Level ruangan N membolehkan maksimal N mesin cuci, N pengering, dan N setrika, total 3N mesin. Ruangan 1 = 1/1/1, ruangan 2 = 2/2/2, maksimal ruangan 4 = 12 mesin. Upgrade pertama langsung bisa, berikutnya butuh level pemain minimal sama dengan level ruangan. Biaya Rp 1,5 juta × level ruangan.

**Staf.** Dua peran: Staf laundry mengotomatiskan tiga tahap mesin, Staf antar mengantar pesanan siap. Tiap peran Rp 500 ribu sekali rekrut dan gaji Rp 350 ribu per hari. Baris rekrut menghilang setelah peran terisi.

**Tagihan.** Listrik per menit: cuci 18, pengering 35, setrika 12, siaga 2. Air 20 per menit hanya saat mencuci. Sewa 185 per menit. Gaji dihitung saat tutup. Bila kas kurang, selisih jadi utang dan dicicil otomatis.

**Bank dan promosi.** Pinjaman Rp 2 juta, 5 juta, atau 10 juta, maksimal Rp 20 juta, bunga 0,3 persen per hari. Promosi Brosur, Iklan online, atau Diskon pembuka menaikkan peluang pelanggan datang per menit selama durasinya.

**Level dan pencapaian.** Level naik tiap 5 pesanan selesai. Enam lencana, bilah XP, profil nama pemilik dan nama laundry, reset dengan konfirmasi.

## Keputusan sulit dan konsekuensi angkanya

| Keputusan | Konsekuensi |
|---|---|
| Uang masuk saat antar, bukan saat terima | Pemain menanggung biaya operasional lebih dulu. Satu hari tanpa pesanan saja sudah rugi sekitar Rp 160 ribu (ilustrasi hasil uji 840 menit idle). |
| Deterjen mengurangi waktu, bukan menambah kualitas | Noda 3 tanpa deterjen butuh tambahan 15 menit, dengan deterjen 6 menit. Deterjen belum memengaruhi kepuasan pelanggan. |
| Kapasitas ruangan seimbang per jenis | Tidak bisa menumpuk mesin cuci saja. Ruangan 2 memaksa 2/2/2, sehingga antrean tidak bisa diselesaikan hanya dengan mesin cuci tambahan. |
| Upgrade pertama bebas syarat level | Menghindari jalan buntu: ruangan penuh 3/3 dan upgrade terkunci level 2. |
| Gaji staf per hari, bukan per menit | Mempekerjakan dua staf menambah Rp 700 ribu per hari tetap, jadi keputusan rekrut terasa di laporan harian. |
| Laporan keuangan menjeda waktu | Pemain sempat membaca angka sebelum hari berikutnya, tanpa kehilangan pesanan karena waktu lewat. |

## Layar kunci

- **Antrean**: tawaran, antrean dengan satu pilihan mesin, sedang dikerjakan, siap diantar. Target: menerima dan memulai pesanan di bawah 10 detik, tiga ketukan.
- **Mesin**: tiga sub tab per jenis dengan jumlah/kuota, status, progres, perbaiki, naik level.
- **Toko**: mesin baru, promosi, ruangan, perlengkapan, bank, staf.
- **Laporan**: ringkasan, laporan harian, biaya operasional, profil, pencapaian, reset, catatan.
- **Popup tutup hari**: pemasukan hijau, pengeluaran merah, hasil akhir profit hari itu.
- **Adegan 3D**: diorama isometrik yang hidup: pelanggan berjalan masuk, antre, duduk, dan pulang; staf berjalan ke mesin; keranjang berpindah antar tahap; mesin bergetar dengan air, uap, dan asap; cahaya dan jam dinding mengikuti jam permainan. Klik mesin membuka panel mesin, klik pelanggan atau keranjang membuka panel pesanan, mode layar penuh tersedia.

## Teknologi dan aset

- Vite, React, TypeScript, Three.js. Semua geometri 3D dari kode, tanpa berkas model.
- 12 ikon SVG dihasilkan model Gemini-4-Argon lewat OpenCode Go. Adegan 3D ditulis ulang sebagai diorama beranimasi.
- Bayangan 1024 px, pixel ratio maksimal 1,5, partikel dari kolam terbatas, kamera putar dan zoom terbatas untuk menjaga beban ponsel.
- Simpanan `localStorage` kunci `laundry:simpan:v8`, versi state 7.

## Pengujian

- 100 kampanye acak 600 menit: rata-rata Rp 7,9 juta, reputasi 91, 11,5 pesanan selesai, 1,3 telat.
- 20 pemeriksaan khusus: tanpa staf tetap manual, staf tiga tahap otomatis, tagihan harian, pemakaian listrik/air, batal pesanan berat, bank, profil, level, reset, jam buka/tutup, popup laporan, gaji dua staf, antar otomatis, promosi, kuota per jenis, jalan buntu ruangan.
- Uji peramban pada 390 px: kanvas WebGL aktif, ikon termuat, klik mesin membuka panel, jam berjalan, popup jam 21.00 muncul dan menjeda waktu.

## Yang belum diputuskan

- Kualitas hasil cucian dan komplain pelanggan, termasuk apakah deterjen berpengaruh langsung ke reputasi dan tips.
- Kontrak langganan hotel, kos, atau klinik dengan volume dan denda tetap.
- Cuaca, hari raya, gangguan listrik, dan genset.
- Kurir antar-jemput dengan radius dan ongkos bensin.
- Beberapa slot simpanan atau sinkronisasi antar perangkat.
- Apakah laporan harian perlu diekspor ke berkas.
