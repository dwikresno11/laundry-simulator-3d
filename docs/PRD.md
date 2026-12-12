# PRD Juragan Laundry

Versi 1.0 · 11 Desember 2026 · Status: terbit di https://gamekusuka.my.id/laundry3d/

## Asumsi

Dokumen ini menjelaskan keadaan permainan yang sudah berjalan, bukan rencana masa depan. Satu pemain mengelola satu toko laundry kecil. Progres tersimpan di `localStorage` peramban dan disinkronkan ke SQLite di server hanya lewat akun Google, memakai OAuth Client ID tersendiri yang tidak memakai project Firebase Katoliku; identitas yang disimpan server hanyalah hash dari `sub`. Setelah login, server menerbitkan cookie sesi HttpOnly 180 hari sehingga sinkron berjalan tanpa popup Google lagi. Perangkat baru tanpa progres berarti langsung memakai progres akun dan memuat ulang halaman; perangkat yang sudah punya progres berbeda menampilkan pilihan sebelum salah satunya ditimpa. Bila server tak terjangkau atau pemain belum masuk, permainan tetap berjalan dari salinan lokal. Tidak ada berkas simpanan, kode simpanan, maupun kode perangkat. Waktu berjalan otomatis dengan perbandingan 1 detik nyata sama dengan 1 menit permainan. Angka yang ditulis di sini mengikat ke konstanta di `src/mesin/simulasi.ts`; bila keduanya berbeda, kode yang dipakai sebagai kebenaran sampai dokumen diperbarui.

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

**Tutup toko.** Saat tutup, pesanan antrean, proses, dan siap mendapat tenggat baru = jam buka besok + maks(sisa waktu saat tutup, 120 menit), tanpa denda reputasi. Tawaran yang belum dijawab batal tanpa denda.

**Pesanan.** Berat 2 sampai 9 kg, noda 1 sampai 3, harga `berat × tarif kain + noda × Rp 20.000`, tenggat `menit + maks(90, 120 + berat × 8 - noda × 5)`. Pesanan telat dibatalkan, reputasi turun 2. Pesanan di antrean bisa dibatalkan pemain, reputasi turun 2, tidak dihitung telat.

**Tiga tahap.** Cuci, kering, setrika dan lipat. Lama kerja berbanding lurus dengan berat: cuci 4, kering 2,5, setrika 1,5 menit per kg dibagi level mesin. Noda menambah 5 menit per tingkat saat cuci, atau 2 menit bila deterjen tersedia. Minimal 5 menit. Tanpa staf, semua tahap dimulai manual. Kartu pelanggan hanya menawarkan satu mesin kosong yang cocok, dengan estimasi durasi.

**Mesin.** Tiga jenis, level 1 sampai 3, kapasitas awal 8 kg, naik 2 kg per level. Mesin bisa rusak saat bekerja, perbaikan Rp 150.000 × level. Naik level Rp 800.000 × level. Estimasi kerusakan 0,08 persen per menit mesin bekerja.

**Kuota seimbang.** Level ruangan N membolehkan maksimal N mesin cuci, N pengering, dan N setrika, total 3N mesin. Ruangan 1 = 1/1/1, ruangan 2 = 2/2/2, maksimal ruangan 4 = 12 mesin. Upgrade pertama langsung bisa, berikutnya butuh level pemain minimal sama dengan level ruangan. Biaya Rp 1,5 juta × level ruangan.

**Staf.** Tiga peran: Staf laundry mengotomatiskan tiga tahap mesin, Staf antar mengantar pesanan antar-rumah, Staf kasir menerima tawaran yang muat di mesin cuci dan menyerahkan pesanan ke pelanggan yang menunggu. Energi turun 0,5 sampai 1 per tugas, pulih 0,04 per menit dan penuh tiap pagi. Di bawah 25 staf istirahat dan staf laundry 1,3 kali lebih lambat. Kopi Rp 25 ribu per staf, energi +35. Skill = 1 + xp/15, maksimal 5, tiap level −5 persen durasi. Tiap staf Rp 500 ribu sekali rekrut dan gaji Rp 350 ribu per hari. Batas per cabang: staf laundry = level ruangan, staf antar = ⌈ruangan/2⌉, kasir 1. Satu staf laundry menjalankan paling banyak 3 mesin sekaligus; beban energi dibagi rata ke staf seperan. Staf antar sibuk 20 menit tiap antaran. Kasir menerima tawaran hanya selama pesanan berjalan kurang dari jumlah mesin, dan memesan 5 takaran deterjen bila stok ≤ 1 dan kas ≥ Rp 500 ribu.

**Cabang.** Lokasi: Pusat kota (awal), Dekat kampus Rp 12 juta level 4 (ramai ×1,2, diantar 25 persen), Perumahan Rp 20 juta level 7 (×0,9, diantar 75 persen), Kawasan kantor Rp 16 juta level 5 (×1,1, 60 persen), Apartemen Rp 24 juta level 8 (×1,15, 55 persen), Dekat stasiun Rp 28 juta level 9 (×1,3, 30 persen), Dekat pasar Rp 32 juta level 10 (×1,4, diantar 35 persen), Taman kota Rp 40 juta level 12 (×1,5, 20 persen). Tiap lokasi adalah satu petak di peta kota 5 × 5 blok (4 petak per blok); petak lain diisi bangunan acak dari benih permainan. Cabang baru: ruangan 1, tiga mesin dasar, tanpa staf. Data per cabang: mesin, pesanan, ruangan, staf, energi staf, dekorasi, aturan kasir. Semua cabang disimulasikan tiap menit; tawaran yang kedaluwarsa di cabang latar hilang tanpa denda reputasi.

**Tagihan.** Listrik per menit: cuci 18, pengering 35, setrika 12, siaga 2. Air 20 per menit hanya saat mencuci. Sewa 185 per menit. Gaji dihitung saat tutup. Bila kas kurang, selisih jadi utang dan dicicil otomatis.

**Bank, investor, dan promosi.** Pinjaman Rp 2 juta, 5 juta, atau 10 juta, maksimal Rp 20 juta, bunga 0,3 persen per hari. Investor (mulai level 3, peluang 35 persen tiap pagi, maksimal 2 tawaran menunggu): modal Rp 4–12 juta × (1 + 0,4 × (cabang − 1)) × (0,7 + 0,6 × reputasi/100), bagi hasil 5–25 persen laba harian (−5 bila reputasi > 80) selama 10, 15, 20, atau 30 hari. Dibayar saat tutup hanya bila laba positif. Maksimal 3 kontrak, total 50 persen. Promosi Brosur, Iklan online, atau Diskon pembuka menaikkan peluang pelanggan datang per menit selama durasinya.

**Antar atau ambil sendiri.** 45 persen pelanggan memilih diantar: setelah menyerahkan tas langsung pulang, pesanan diantar setelah siap. Sisanya menunggu di ruang tunggu dan mendapat tambahan waktu kesabaran dari kenyamanan ruangan (maksimal 40 menit).

**Ulasan.** Bintang dasar 3. +1 bila sisa waktu ≥ 35 persen jendela tenggat, −0,5 bila < 10 persen. Noda ≥ 2: +0,5 dengan deterjen, −0,5 tanpa. Parfum +0,25 per level. Kilat +0,5. Pelanggan menunggu: + kenyamanan/40 (maksimal +1), −0,5 bila menunggu > 150 menit. Dibulatkan ke 1–5. Perubahan reputasi = 0,75 × (bintang − 2) / 2.

**Pelanggan tetap dan member.** 35 persen tawaran datang dari pelanggan tetap (member diutamakan). Member: 3 kunjungan, rata-rata ≥ 4 bintang, paket 20 kg = Rp 765 ribu di muka.

**Kilat dan khusus.** Kilat 14 persen: harga ×1,7, jendela tenggat ×0,5. Khusus 12 persen: Jas pengantin 2–3 kg Rp 150 ribu/kg butuh mesin level 2, Karpet 6–8 kg dua putaran cuci, Seragam sekolah 9–12 kg.

**Cuaca dan kejadian.** Hujan: peluang pelanggan ×1,35, pengering ×1,2. 30 persen hari punya kejadian pada menit acak 60–660: padam 60 menit, inspeksi (denda Rp 250 ribu dan reputasi −3 atau reputasi +3), saingan tiga hari (peluang pelanggan ×0,65). Hari pertama selalu cerah tanpa kejadian.

**Perawatan dan dekorasi.** Keausan +1 per menit kerja, kondisi 0 persen pada aus 1500. Peluang rusak 0,015 persen + 0,06 persen × min(1,5, aus/1500) per menit. Servis = Rp 150 ribu × level × persen aus (minimal Rp 5 ribu) dan mengembalikan aus ke 0, perbaikan memotong aus separuh. Dekorasi: tanaman Rp 300 ribu +5, kursi Rp 800 ribu +10, TV Rp 1,5 juta +15, AC Rp 2,5 juta +20 dengan listrik +8 per menit.

**Target harian.** Satu target per hari: selesai 4–7 pesanan, tanpa telat dengan minimal 3 selesai, rata-rata ulasan ≥ 4 dari minimal 3 ulasan, atau pemasukan Rp 1,2–2,1 juta. Hadiah Rp 300–500 ribu dan reputasi +2.

**Level dan pencapaian.** Level naik tiap 5 pesanan selesai. 36 pencapaian berikon dengan klaim bonus, bilah XP, profil nama pemilik dan nama laundry, reset dengan konfirmasi.

## Keputusan sulit dan konsekuensi angkanya

| Keputusan | Konsekuensi |
|---|---|
| Uang masuk saat antar, bukan saat terima | Pemain menanggung biaya operasional lebih dulu. Satu hari tanpa pesanan saja sudah rugi sekitar Rp 160 ribu (ilustrasi hasil uji 840 menit idle). |
| Deterjen mengurangi waktu dan menambah bintang | Noda 3 tanpa deterjen butuh tambahan 15 menit, dengan deterjen 6 menit, dan noda ≥ 2 tanpa deterjen mengurangi setengah bintang. |
| Hujan menambah pelanggan tapi memperlambat pengering | Hari hujan ramai, tapi tanpa pengering cukup antrean menumpuk di tahap kering. |
| Servis sebanding keausan, perbaikan hanya separuh | Servis rutin saat aus 20 persen cuma Rp 30 ribu × level. Menunggu sampai rusak membayar Rp 150 ribu × level dan mesin tetap rawan. |
| Kapasitas ruangan seimbang per jenis | Tidak bisa menumpuk mesin cuci saja. Ruangan 2 memaksa 2/2/2, sehingga antrean tidak bisa diselesaikan hanya dengan mesin cuci tambahan. |
| Upgrade pertama bebas syarat level | Menghindari jalan buntu: ruangan penuh 3/3 dan upgrade terkunci level 2. |
| Gaji staf per hari, bukan per menit | Mempekerjakan dua staf menambah Rp 700 ribu per hari tetap, jadi keputusan rekrut terasa di laporan harian. |
| Laporan keuangan menjeda waktu | Pemain sempat membaca angka sebelum hari berikutnya, tanpa kehilangan pesanan karena waktu lewat. |

## Layar kunci

- **Antrean**: tawaran, antrean dengan satu pilihan mesin, sedang dikerjakan, siap diantar. Target: menerima dan memulai pesanan di bawah 10 detik, tiga ketukan.
- **Mesin**: tiga sub tab per jenis dengan jumlah/kuota, status, progres, perbaiki, naik level.
- **Toko**: mesin baru, promosi, ruangan, perlengkapan, staf dengan sifat, latih, dan berhentikan.
- **Bisnis**: cerita per bab, kontrak B2B, daftar harga, pemasok deterjen, layanan per cabang, saingan, waralaba.
- **Keuangan**: kas, laba 7 hari, kinerja per cabang, investor, bank.
- **Laporan**: ringkasan, laporan harian, biaya operasional, profil, pencapaian, reset, catatan.
- **Popup tutup hari**: pemasukan hijau, pengeluaran merah, hasil akhir profit hari itu.
- **Adegan 3D**: diorama isometrik yang hidup: pelanggan berjalan masuk, antre, duduk, dan pulang; staf berjalan ke mesin; keranjang berpindah antar tahap; mesin bergetar dengan air, uap, dan asap; cahaya dan jam dinding mengikuti jam permainan. Klik mesin membuka panel mesin, klik pelanggan atau keranjang membuka panel pesanan, mode layar penuh tersedia.

## Teknologi dan aset

- Vite, React, TypeScript, Three.js. Semua geometri 3D dari kode, tanpa berkas model.
- 12 ikon SVG dihasilkan model Gemini-4-Argon lewat OpenCode Go. Adegan 3D ditulis ulang sebagai diorama beranimasi.
- Bayangan 1024 px, pixel ratio maksimal 1,5, partikel dari kolam terbatas, kamera putar dan zoom terbatas untuk menjaga beban ponsel.
- Simpanan `localStorage` kunci `laundry:simpan:v8`, versi state 7.

## Pengujian

- 100 kampanye acak 600 menit: rata-rata Rp 8,0 juta, reputasi 54, 11,1 pesanan selesai, 3,0 telat. Sebelum ulasan bintang dan pesanan kilat: reputasi 91 dan 1,3 telat. Bot uji menerima semua tawaran termasuk kilat dan tidak memakai deterjen, jadi rata-rata bintangnya sekitar 3 dan reputasi naik lebih pelan.
- Pemeriksaan tambahan: ulasan bintang, paket member, pesanan kilat dan khusus, listrik padam dan inspeksi, cuaca dan saingan, energi dan skill staf, dekorasi, servis mesin, target harian, simpanan lama.
- 20 pemeriksaan khusus: tanpa staf tetap manual, staf tiga tahap otomatis, tagihan harian, pemakaian listrik/air, batal pesanan berat, bank, profil, level, reset, jam buka/tutup, popup laporan, gaji dua staf, antar otomatis, promosi, kuota per jenis, jalan buntu ruangan.
- Uji peramban pada 390 px: kanvas WebGL aktif, ikon termuat, klik mesin membuka panel, jam berjalan, popup jam 21.00 muncul dan menjeda waktu.

## Yang belum diputuskan

- Akun login dan simpanan di server (ditunda).
- Genset untuk listrik padam.
- Kurir antar-jemput dengan radius dan ongkos bensin.
- Beberapa slot simpanan selain satu progres per akun Google.
- Apakah laporan harian perlu diekspor ke berkas.
