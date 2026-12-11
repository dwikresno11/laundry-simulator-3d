# Laundry Simulator 3D

Simulasi laundry tanpa akhir dengan adegan tiga dimensi. Mesin dan aturannya sama dengan versi 2D.

## Alur

- Pelanggan menawarkan pesanan: jenis kain, berat, tingkat noda, harga, dan tenggat.
- Terima atau tolak tawaran. Saat ada mesin cuci kosong yang muat, pesanan otomatis masuk ke mesin itu.
- Lanjutkan dua tahap berikutnya secara manual: kering, setrika dan lipat.
- Tiap tahap butuh mesin yang sesuai, mesin bekerja beberapa jam, dan pesanan siap diantar setelah tahap ketiga.
- Mengantar masuk uang dan menaikkan reputasi. Telat membatalkan pesanan dan menurunkan reputasi.
- Mesin bisa rusak saat dipakai. Perbaiki, naikkan level, atau beli unit baru.
- Deterjen memangkas waktu mencuci pakaian bernoda, parfum menaikkan pendapatan, staf mengantar otomatis.
- Ada jam yang berjalan di kepala halaman, format `Hari N · HH:MM`, mulai 08:00.
- Waktu berjalan otomatis begitu halaman dibuka, memakai timer realtime berbasis `Date.now()`.
  **1 detik nyata = 1 menit di game**, tanpa tombol lompat dan tanpa pengatur kecepatan.
- Tenggat, durasi mesin, dan riwayat memakai menit permainan.
- Saat halaman dibuka lagi, menit yang terlewat dikejar dari stempel waktu tersimpan, dibatasi 240 menit.

## Adegan 3D

- Semua geometri dibuat dari kode Three.js, tanpa berkas model.
- Kamera ortografis isometrik; putar dan perbesar terbatas. Klik mesin membuka panel aksi.
- Drum berputar saat mesin bekerja, lampu status hijau, kuning, atau merah saat rusak.
- Tokoh pelanggan muncul di konter mengikuti status pesanan.
- Bayangan 512 px dan pixel ratio maksimal 1,5 untuk menjaga beban ponsel.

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
