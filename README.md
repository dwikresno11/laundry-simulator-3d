# Laundry Simulator 3D

Simulasi laundry tanpa akhir dengan adegan tiga dimensi. Mesin dan aturannya sama dengan versi 2D.

## Alur

- Pelanggan menawarkan pesanan: jenis kain, berat, tingkat noda, harga, dan tenggat.
- Terima atau tolak tawaran. Tanpa staf, pesanan dimasukkan manual ke mesin.
- Rekrut staf laundry supaya cuci, kering, dan setrika berjalan otomatis. Mengantar tetap manual.
- Pesanan di antrean bisa dibatalkan, terutama bila tidak ada mesin yang muat beratnya. Reputasi turun 2, tidak dihitung telat.
- Tiap tahap butuh mesin yang sesuai. Lama kerja berbanding lurus dengan berat: cuci 4, kering 2,5, setrika 1,5 menit per kg dibagi level mesin, ditambah 5 menit per tingkat noda saat mencuci atau 2 menit bila pakai deterjen. Estimasi tampil di tombol mulai, dalam menit atau jam bila lebih dari 60 menit.
- Mengantar masuk uang dan menaikkan reputasi. Telat membatalkan pesanan dan menurunkan reputasi.
- Mesin bisa rusak saat dipakai. Perbaiki, naikkan level, atau beli unit baru.
- Deterjen memangkas waktu mencuci pakaian bernoda, parfum menaikkan pendapatan, staf mengantar otomatis.
- Ada jam yang berjalan di kepala halaman, format `Hari N · HH:MM`, mulai 08:00.
- Waktu berjalan otomatis begitu halaman dibuka, memakai timer realtime berbasis `Date.now()`.
  **1 detik nyata = 1 menit di game**, tanpa tombol lompat dan tanpa pengatur kecepatan.
- Tenggat, durasi mesin, dan riwayat memakai menit permainan.
- Saat halaman dibuka lagi, menit yang terlewat dikejar dari stempel waktu tersimpan, dibatasi 240 menit.

## Adegan 3D

Metode `bangunRuangan()` di `src/panggung.ts` dihasilkan model Gemini-4-Argon lewat OpenCode Go, lalu divalidasi dengan `tsc`, build, dan uji kanvas di peramban.

- Semua geometri dibuat dari kode Three.js, tanpa berkas model.
- Kamera ortografis isometrik; putar dan perbesar terbatas. Klik mesin membuka panel aksi.
- Drum berputar saat mesin bekerja, lampu status hijau, kuning, atau merah saat rusak.
- Tokoh pelanggan muncul di konter mengikuti status pesanan.
- Bayangan 512 px dan pixel ratio maksimal 1,5 untuk menjaga beban ponsel.

## Jam buka dan laporan harian

- Toko buka 07.00 sampai 21.00, jadi 840 menit permainan per hari. 1 detik nyata = 1 menit.
- Jam 21.00 waktu dijeda dan muncul popup laporan keuangan hari itu: pemasukan hijau, pengeluaran dan rincian biaya merah, lalu hasil akhir profit hari itu dengan tanda warna.
- Setelah popup ditutup, jam tutup sampai buka besoknya dilewati otomatis ke 07.00. Riwayat tujuh hari terakhir ada di tab Laporan.
- Ada dua peran staf: Staf laundry (cuci, kering, setrika otomatis) dan Staf antar (mengantar pesanan siap otomatis). Tiap peran direkrut sekali dengan Rp 500 ribu dan gaji Rp 350 ribu per hari, ditagih saat tutup. Baris rekrut hilang setelah peran itu terisi.

## Promosi

Brosur, iklan online, atau diskon pembuka menaikkan peluang pelanggan datang per menit selama durasinya.
Biaya promosi masuk laporan keuangan hari itu.

## Ruangan dan level

- Kapasitas mesin = 3 kali level ruangan, dengan kuota maksimal satu per jenis per level. Ruangan 2 berarti 2 cuci, 2 pengering, 2 setrika, total 6 mesin. Adegan 3D menata tiap jenis dalam satu baris.
- Upgrade pertama bisa langsung dilakukan. Upgrade berikutnya butuh level pemain minimal sama dengan level ruangan, biaya Rp 1,5 juta kali level ruangan, maksimal ruangan 4 atau 12 mesin.
- Adegan 3D menata mesin sampai empat baris mengikuti kapasitas itu.

## Fitur umum game

- Pinjam bank Rp 2 juta, 5 juta, atau 10 juta, maksimal Rp 20 juta. Bunga 0,3 persen per hari ditambahkan ke pinjaman saat tagihan harian dibayar. Bisa cicil Rp 500 ribu, Rp 1 juta, atau lunasi semua.
- Profil bisa diedit: nama pemilik dan nama laundry, tampil di kepala halaman.
- Level naik tiap 5 pesanan selesai, ada bilah XP dan enam pencapaian di tab Laporan.
- Reset game dengan konfirmasi, mengembalikan uang, mesin, profil, dan pencapaian ke awal.

## Biaya operasional

- Listrik dan air mengikuti pemakaian alat. Mesin bekerja kena tarif penuh, mesin menganggur cuma Rp 2 per menit, dan air hanya jalan saat mencuci. Sewa 185 per menit berjalan walau tidak ada pesanan, gaji staf ditagih per hari.
- Tiap 1440 menit permainan tagihan dibayar dari kas. Bila kas kurang, selisihnya jadi utang dan dicicil otomatis saat ada uang.
- Pembelian deterjen dan perbaikan mesin juga masuk total biaya. Semua rincian ada di tab Laporan.

## Aset

Ikon di `public/aset/*.svg` dihasilkan model **Gemini-4-Argon** lewat OpenCode Go.
Model menulis kode SVG langsung, lalu skrip memvalidasi XML, menolak teks dan gradien,
dan menyimpannya. Jalankan ulang dengan `python3 skrip/buat-ikon-gemini.py` saat `OPENCODE_GO_API_KEY` aktif.
Model percakapan harian tetap Hy4.

Versi sebelumnya memakai FLUX lewat Pollinations dan menghasilkan ikon abstrak yang kurang terbaca.
Tool `image_generate` bawaan Hermes juga belum aktif karena `FAL_KEY` tidak ada dan gateway FAL
langganan Nous belum login.

## Perintah

```
npm install
npm run build
npx vite preview --port 4179 --strictPort
npx tsx skrip/uji.ts
```

Uji 100 kampanye acak selama 600 menit: rata-rata Rp 5,9 juta, reputasi 64, 5 pesanan selesai,
3 telat, tanpa NaN dan tanpa pesanan proses yang kehilangan mesin.
