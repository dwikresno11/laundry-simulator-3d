# Juragan Laundry

Simulasi laundry tanpa akhir dengan adegan tiga dimensi. Mesin dan aturannya sama dengan versi 2D.

## Alur

- Pelanggan menawarkan pesanan: jenis kain, berat, tingkat noda, harga, dan tenggat.
- Terima atau tolak tawaran. Tanpa staf, pesanan dimasukkan manual ke mesin.
- Tiap pelanggan memilih **diantar** atau **ambil sendiri**. Yang diantar menyerahkan pakaian kotor lalu langsung pulang; pesanan diantar ke rumahnya setelah selesai. Yang ambil sendiri duduk menunggu di toko dan mengambil di loket.
- Rekrut staf laundry supaya cuci, kering, dan setrika berjalan otomatis. Tanpa staf antar dan staf kasir, mengantar dan menyerahkan dilakukan manual.
- Pesanan di antrean bisa dibatalkan, terutama bila tidak ada mesin yang muat beratnya. Reputasi turun 2, tidak dihitung telat.
- Tiap tahap butuh mesin yang sesuai. Lama kerja berbanding lurus dengan berat: cuci 4, kering 2,5, setrika 1,5 menit per kg dibagi level mesin, ditambah 5 menit per tingkat noda saat mencuci atau 2 menit bila pakai deterjen. Estimasi tampil di tombol mulai, dalam menit atau jam bila lebih dari 60 menit.
- Mengantar masuk uang dan menaikkan reputasi. Telat membatalkan pesanan dan menurunkan reputasi.
- Mesin bisa rusak saat dipakai. Perbaiki, naikkan level, atau beli unit baru.
- Deterjen memangkas waktu mencuci pakaian bernoda, parfum menaikkan pendapatan.
- Ada jam yang berjalan di kepala halaman, format `Hari N · HH:MM`, mulai 08:00.
- Waktu berjalan otomatis begitu halaman dibuka, memakai timer realtime berbasis `Date.now()`.
  **1 detik nyata = 1 menit di game**, tanpa tombol lompat dan tanpa pengatur kecepatan.
- Tenggat, durasi mesin, dan riwayat memakai menit permainan.
- Saat halaman dibuka lagi, menit yang terlewat dikejar dari stempel waktu tersimpan, dibatasi 240 menit.

## Adegan 3D

Adegan di `src/panggung.ts` adalah diorama Three.js yang hidup dan interaktif. Semua geometri dibuat dari kode, tanpa berkas model.

- **Pelanggan berjalan.** Tiap pesanan punya tokoh sendiri: masuk lewat pintu (yang membuka otomatis), antre di loket sambil membawa tas cucian, duduk di bangku setelah diterima, kembali ke loket saat siap, lalu pulang membawa lipatan baju. Tawaran yang ditolak atau telat pulang dengan tasnya.
- **Staf bergerak.** Pemilik berjaga di loket, atau pindah ke dekat rak antrean bila staf kasir sudah direkrut. Staf laundry berjalan ke mesin setiap kali pesanan dimulai atau selesai, pemilik berjalan memperbaiki mesin, staf antar (atau pemilik bila belum ada) mengambil paket di meja Siap antar lalu keluar pintu. Pelanggan antar-rumah datang ke loket, menyerahkan tas, lalu pulang.
- **Keranjang berpindah.** Keranjang cucian melayang melengkung dari tangan pelanggan ke rak antrean, ke samping mesin, lalu ke loket sebagai lipatan berplastik.
- **Mesin beranimasi.** Mesin cuci bergetar dan bergantian fase cuci dan peras, air dan gelembung di jendela; pengering menyala jingga dan mengeluarkan uap; setrika bergerak maju mundur dengan uap; mesin rusak berasap dan lampunya berkedip. Pintu drum terbuka saat kosong. Mesin baru muncul dengan animasi, naik level memercikkan kilau.
- **Label dan gelembung.** Di atas mesin ada label nama, level, bilah progres, dan sisa menit. Di atas pelanggan ada harga tawaran, "Ambil!", atau peringatan tenggat merah. Teks melayang muncul untuk Diterima, Selesai, Rusak, dan uang masuk.
- **Waktu dan cahaya.** Jarum jam dinding mengikuti jam permainan. Pagi hangat, siang terang, sore jingga, lampu dinding menyala menjelang tutup, dan warna langit di jendela ikut berubah.
- **Kontrol.** Seret untuk memutar, gulir atau cubit untuk zoom, klik kanan atau dua jari untuk menggeser. Klik mesin membuka panel mesin; klik pelanggan atau keranjang membuka panel pesanan (Terima, Tolak, Mulai, Batalkan, Serahkan). Klik ganda mendekatkan kamera. Tombol kamera di samping mengembalikan sudut awal.
- **Peta kota.** Tombol peta di ujung kiri dok membuka kota 3D 5 × 5 blok: jalan dengan marka dan zebra cross, mobil dan bus yang lalu-lalang, lampu jalan, serta bangunan acak (rumah, ruko, gedung kantor, apartemen, pasar, kampus, stasiun, taman). Bangunan di sekitar tiap lahan mengikuti suasana kawasannya, dan tata kota diacak dari benih permainan sehingga tetap sama setiap kali dibuka. Jendela gedung menyala saat malam. Ada 8 lahan: Pusat kota (toko pertama), Dekat kampus, Kawasan kantor, Perumahan, Apartemen, Dekat stasiun, Dekat pasar, dan Taman kota, masing-masing dengan harga, syarat level, keramaian, dan kebiasaan antar sendiri. Lahan yang belum dibeli berpagar dengan papan DIJUAL; ketuk untuk melihat detail dan membelinya, lalu gedung laundry berdiri di sana. Ketuk gedung laundry milikmu untuk masuk ke cabang itu. Permainan tetap berjalan selama peta dibuka.
- **Tampilan layar penuh.** Adegan 3D selalu memenuhi layar. HUD melayang di atas: avatar dan level, nama toko, lokasi, hari, jam, uang, reputasi, dan roda gigi pengaturan, lalu chip cuaca, kejadian, bintang, target, dan cabang. Menu ada di dok ikon bawah (Antrean, Mesin, Toko, Keuangan, Laporan) dengan lencana jumlah tawaran, mesin rusak, dan tawaran investor. Menu terbuka sebagai panel di kanan (desktop) atau lembar bawah (ponsel); klik ikon yang sama, tombol ×, atau Esc untuk menutup.
- **Beban.** Bayangan 1024 px, pixel ratio maksimal 1,5, partikel didaur ulang dari kolam maksimal 260.

## Jam buka dan laporan harian

- Toko buka 07.00 sampai 21.00, jadi 840 menit permainan per hari. 1 detik nyata = 1 menit.
- Jam 21.00 waktu dijeda dan muncul popup laporan keuangan hari itu: pemasukan hijau, pengeluaran dan rincian biaya merah, lalu hasil akhir profit hari itu dengan tanda warna.
- Setelah popup ditutup, jam tutup sampai buka besoknya dilewati otomatis ke 07.00. Riwayat tujuh hari terakhir ada di tab Keuangan.
- Pesanan yang belum selesai saat tutup dilanjutkan besok pagi. Pelanggan diberi penjelasan, jadi tidak ada denda reputasi: jam malam tidak dihitung, sisa waktunya dibawa ke pagi (minimal 2 jam). Pesanan yang tenggatnya lewat jam tutup diberi tanda Selesai besok. Tawaran yang belum dijawab saat tutup pulang tanpa denda.
- Ada tiga peran staf: Staf laundry (cuci, kering, setrika otomatis), Staf antar (mengantar pesanan antar-rumah), dan Staf kasir (menerima tawaran selama mesin masih sanggup, menyerahkan pesanan ke pelanggan yang menunggu, dan memesan deterjen saat stok tinggal 1). Tiap staf direkrut Rp 500 ribu dan digaji Rp 350 ribu per hari, ditagih saat tutup.
- Makin besar ruangan, makin banyak staf yang dibutuhkan. Satu staf laundry mengurus 3 mesin sekaligus, maksimal sebanyak level ruangan. Staf antar butuh 20 menit tiap perjalanan, maksimal setengah level ruangan (dibulatkan ke atas). Kasir cukup satu per cabang. Tokoh staf baru muncul di adegan 3D.

## Promosi

Brosur, iklan online, atau diskon pembuka menaikkan peluang pelanggan datang per menit selama durasinya.

Peluang dasar = 0,8 persen + 5,5 persen × (reputasi/100) kuadrat per menit, plus bonus promosi. Reputasi 50 menghasilkan 2,2 persen per menit, reputasi 100 menghasilkan 6,3 persen per menit tanpa iklan, lebih tinggi daripada reputasi 50 dengan promosi terbesar. Reputasi naik pelan, 0,75 per pesanan tepat waktu; telat, tolak, dan batal tetap menurunkannya lebih cepat.
Biaya promosi masuk laporan keuangan hari itu.

## Ruangan dan level

- Kapasitas mesin = 3 kali level ruangan, dengan kuota maksimal satu per jenis per level. Ruangan 2 berarti 2 cuci, 2 pengering, 2 setrika, total 6 mesin. Adegan 3D menata tiap jenis dalam satu baris.
- Upgrade pertama bisa langsung dilakukan. Upgrade berikutnya butuh level pemain minimal sama dengan level ruangan, biaya Rp 1,5 juta kali level ruangan, maksimal ruangan 4 atau 12 mesin.
- Adegan 3D menata mesin sampai empat baris mengikuti kapasitas itu.

## Pelanggan, ulasan, dan suasana toko

- **Ulasan bintang.** Tiap pesanan yang selesai diberi 1 sampai 5 bintang. Bintang naik bila pesanan selesai jauh sebelum tenggat, noda dibersihkan dengan deterjen, ada parfum, pesanan kilat tepat janji, atau ruang tunggu nyaman. Bintang turun bila pesanan hampir telat, noda tanpa deterjen, atau pelanggan menunggu lebih dari 150 menit. Perubahan reputasi mengikuti bintang: 1–2 bintang menurunkan reputasi, 4–5 bintang menaikkannya. Ulasan terbaru dan rata-rata bintang ada di tab Laporan dan di kepala halaman.
- **Pelanggan tetap dan member.** Pelanggan yang puas datang lagi dan dikenali dari wajah serta namanya. Setelah 3 kunjungan dengan rata-rata minimal 4 bintang, pelanggan bisa ditawari paket member 20 kg seharga Rp 765 ribu yang dibayar di muka. Pesanan member memotong kuota kg, bukan membayar lagi.
- **Pesanan kilat.** Sekitar 14 persen tawaran adalah pesanan kilat: harga 1,7 kali lipat tetapi tenggatnya separuh. Staf kasir bisa diatur supaya tidak menerima pesanan kilat secara otomatis.
- **Pesanan khusus.** Sekitar 12 persen tawaran adalah barang khusus. Jas pengantin (2–3 kg, Rp 150 ribu per kg) butuh mesin cuci minimal level 2. Karpet (6–8 kg) dicuci dua putaran. Seragam sekolah (9–12 kg) butuh mesin yang muat beratnya.
- **Cuaca.** Cerah, mendung, atau hujan, berganti tiap pagi dan sesekali di tengah hari. Saat hujan pelanggan datang 35 persen lebih sering (jemuran rumah tidak kering) tetapi pengering 20 persen lebih lama. Adegan 3D menampilkan hujan, langit gelap, dan pelanggan berpayung.
- **Kejadian acak.** Sekitar 30 persen hari punya satu kejadian. Listrik padam 60 menit (mesin berhenti, tidak bisa memulai, tagihan listrik berhenti). Inspeksi dinas kebersihan: denda Rp 250 ribu dan reputasi −3 bila ada mesin rusak atau kondisi di bawah 40 persen, reputasi +3 bila semua terawat. Laundry saingan buka: pelanggan berkurang 35 persen selama tiga hari.
- **Energi dan skill staf.** Energi tiap staf turun saat bekerja dan pulih tiap pagi. Di bawah 25, staf duduk istirahat dan staf laundry 30 persen lebih lambat. Kopi untuk tim (Rp 25 ribu per staf) menambah energi 35. Skill naik dari pengalaman sampai level 5, tiap level mempercepat kerja 5 persen.
- **Dekorasi ruang tunggu.** Tanaman hias (+5), kursi empuk (+10), TV (+15), dan AC (+20, listrik +8 per menit). Kenyamanan membuat pelanggan yang menunggu lebih sabar sampai 40 menit dan memberi bintang lebih baik. Dekorasi tampil di adegan 3D.
- **Perawatan mesin.** Mesin aus pelan saat bekerja (kondisi 0 persen setelah sekitar 1500 menit kerja). Makin aus, makin sering rusak. Biaya servis sebanding dengan keausan: Rp 150 ribu × level × persen aus, minimal Rp 5 ribu. Perbaikan hanya memulihkan separuh keausan.
- **Target harian.** Tiap pagi muncul satu target: jumlah pesanan selesai, tanpa telat, rata-rata ulasan, atau pemasukan minimal. Semua angka target dan hadiah naik 40 persen per level, jadi target pendapatan makin besar seiring level. Target tercapai memberi hadiah dan reputasi +2, tercatat di laporan harian.
- **Musik dan efek suara.** Musik latar santai bergaya bossa yang disusun langsung oleh Web Audio: lebih riang di siang hari, pelan saat malam, teredam saat hujan, dan berhenti saat listrik padam. Efek suara: bel pintu, mesin mulai (air, angin pengering, uap setrika), ting selesai, koin, kasir "kring", rusak, perbaikan, kopi, ulasan, naik level, target tercapai, pesanan telat, ketukan inspektur, guntur, listrik padam dan menyala. Semua tanpa berkas audio.
- **Pemilik santai.** Bila staf laundry, antar, dan kasir sudah lengkap, pemilik berkeliling toko sambil main HP, dan tetap datang bila ada mesin yang perlu diperbaiki.
- **Notifikasi.** Ikon lonceng di HUD berlencana merah berisi jumlah hal yang perlu diperhatikan: mesin rusak, mesin perlu servis, pesanan hampir telat, listrik padam atau inspeksi, deterjen habis tanpa kasir, pesanan siap diantar, pelanggan menunggu, utang, tawaran investor, dan pencapaian siap diklaim. Klik membuka panel berisi rincian dan tombol ke menu terkait. Permainan dijeda saat panel terbuka.
- **Progres lewat akun Google.** Satu-satunya cara menyimpan ke database: login Google, lalu progres tersinkron ke SQLite lewat `/laundry3d/api/` (rincian di `server/README.md`). Proyek Google Cloud-nya terpisah dari Firebase Katoliku. Setelah login, server menerbitkan cookie sesi HttpOnly 180 hari, jadi sinkron tetap jalan setelah halaman dimuat ulang tanpa popup Google. Perangkat baru tanpa progres berarti langsung memuat progres akun, sedangkan perangkat yang sudah punya progres berbeda menampilkan pilihan "Progres akun Google" atau "Progres perangkat ini" sebelum ada yang ditimpa. Selama pilihan terbuka, kiriman berkala ditahan. Kirim tiap 10 detik dan saat halaman disembunyikan; bila server mati, permainan tetap jalan dari salinan peramban. Tidak ada berkas simpanan, kode simpanan, maupun kode perangkat.
- **Menu dua sisi.** Di layar selebar 1100 px ke atas, Antrean dan Mesin terbuka di panel kiri, sedangkan Toko, Bisnis, Keuangan, dan Laporan di panel kanan, jadi dua menu bisa dibuka bersamaan dengan adegan 3D tetap terlihat di tengah. Di layar sempit tetap satu menu sekaligus; menu kiri otomatis pindah ke panel tunggal saat layar menyempit. Esc menutup keduanya.
- **Profil dan Pengaturan.** Tombol avatar di kiri atas membuka profil (level, statistik, pencapaian, ubah nama). Tombol roda gigi membuka pengaturan (musik, efek suara, volume, kamera, layar penuh, reset). Permainan dijeda selama menu terbuka. Penjelasan aturan disembunyikan di ikon i agar layar tidak penuh tulisan.

## Cabang

- 16 lahan bisa dibeli untuk membuka cabang, masing-masing dikunci level dan harga: Pinggiran kota (level 2, Rp 5 juta), Ruko jalan raya (3, Rp 8 juta), Dekat kampus (4, Rp 12 juta), Kawasan kantor (5, Rp 16 juta), Dekat sawah (6, Rp 14 juta), Dekat GOR (7, Rp 18 juta), Perumahan (7, Rp 20 juta), Apartemen (8, Rp 24 juta), Dekat sekolah (9, Rp 22 juta), Dekat stasiun (9, Rp 28 juta), Dekat pasar (10, Rp 32 juta), Tepi danau (11, Rp 36 juta), Taman kota (12, Rp 40 juta), Dekat bandara (13, Rp 45 juta), Perumahan baru (14, Rp 50 juta), Sisi alun-alun (15, Rp 60 juta). Tiap lahan punya keramaian dan kebiasaan antar sendiri. Lahan yang belum terbuka berlabel "Terkunci · butuh level N" di peta. Pencapaian Raja laundry kota butuh cabang di semua lahan.
- Tiap cabang punya mesin, ruangan, staf, dekorasi, dan pesanan sendiri. Uang, reputasi, level, deterjen, dan profil dipakai bersama. Sewa dan listrik dihitung per cabang, gaji untuk semua staf di semua cabang.
- Cabang yang tidak sedang dibuka tetap berjalan tiap menit. Tanpa staf, pesanannya tertunda; tawaran yang tidak dijawab di cabang itu hilang tanpa denda. Pindah cabang lewat tombol di bawah nama laundry atau di tab Toko. Tiap cabang punya warna dinding sendiri.

## Intro dan karakter

- Layar pembuka logo Juragan Laundry tiap kali halaman dibuka: logo muncul, bilah muat, lalu "Ketuk untuk mulai" (sekaligus menyalakan suara). Pemain lama melihat nama laundry dan harinya. Permainan dijeda selama layar ini tampil. Logo juga dipakai sebagai ikon tab dan ikon layar utama ponsel.
- Saat pertama kali bermain, pemain memilih satu dari enam karakter (Budi, Sari, Rina, Agus, Dewi, Pak Joko) dengan pratinjau 3D, lalu mengisi nama dan nama laundry.
- Cerita pembuka berupa komik tiga halaman di tengah layar, dibintangi karakter pilihan: surat PHK di ruang HRD, pulang membawa kardus di bawah hujan, menghitung pesangon Rp 5 juta, lamaran ditolak, cucian menumpuk, obrolan tetangga, lalu ide membuka laundry. Halaman penutup menampilkan ruko dengan nama laundry pemain. Panel, balon kata, dan tulisan efek muncul bergantian; semua gambar komik dari SVG kode. Bisa dilewati.
- Musik latar khusus intro, disintesis Web Audio: piano A minor pelan dengan pad lembut saat pilih karakter dan cerita PHK (ditambah suara hujan di halaman pertama), lalu berganti ke lagu C mayor yang cerah dengan ketukan ringan dan melodi lonceng sejak muncul ide. Efek suara DEG!, TING!, dan BUKA! muncul bersamaan dengan tulisannya. Setelah toko dibuka, musik kembali ke lagu toko. Tetap mengikuti sakelar musik dan volume di Pengaturan.
- Karakter yang dipilih menjadi tokoh pemilik di toko 3D. Bisa diganti kapan saja dari Profil → Ganti karakter. Karakter hanya mengubah tampilan dan cerita, tidak memengaruhi angka permainan.
- Reset game memutar intro lagi.

## Ponsel pemilik dan investasi

- Tombol ponsel di kanan bawah membuka ponsel pemilik: layar beranda dengan jam permainan, widget portofolio, dan aplikasi Investasi, Berita Pasar, Keuangan, serta Peta Kota. Permainan dijeda selama ponsel terbuka. Lencana merah menandai berita pasar baru.
- **Waktu pasar dipercepat: 1 hari permainan = 1 bulan pasar.** Harga bergerak tiap jam saat toko buka dengan model log-normal (imbal hasil dan volatilitas per tahun, ditambah faktor pasar bersama per kelas aset). Pasar memakai benih acak sendiri sehingga kejadian di toko tidak berubah.
- **Pasar uang**: dua reksa dana (5–5,5% per tahun), stabil, tanpa biaya.
- **Obligasi**: Obligasi Ritel Negara (kupon 6,5%) dan obligasi korporasi (kupon 9,5%, harga lebih goyah). Kupon dihitung per jam kepemilikan dan masuk kas tiap pagi. Biaya jual 0,5%.
- **Saham**: lima emiten fiktif dibeli per lot (100 lembar), harga minimum 50, biaya beli 0,15% dan jual 0,25%.
- **Kripto**: tiga koin fiktif, bisa dibeli pecahan mulai Rp 10 ribu, sangat bergejolak.
- **Deposito**: tenor 3, 6, atau 12 bulan (4,25–5,5% per tahun), bunga dipotong pajak 20%, cair otomatis saat jatuh tempo. Cair lebih awal: bunga hangus dan denda 0,5%.
- **Berita pasar** tiap pagi; sesekali satu saham atau koin melompat tajam karena kabar baik atau buruk.
- Aplikasi menampilkan total investasi, untung/rugi belum dan sudah dicairkan, grafik harga, dan perkiraan isi pembelian (lot, unit, atau pecahan koin). Uang investasi tidak dihitung sebagai pemasukan atau pengeluaran toko.

## Usaha lanjutan

- **Manajer cabang** (level 5, rekrut Rp 1 juta, gaji Rp 600 ribu/hari): menjaga loket bila tidak ada kasir, memanggil teknisi untuk mesin rusak, menservis mesin yang sangat aus, dan tiap pagi merekrut staf yang kurang. Cabang yang jarang dibuka tetap jalan.
- **Gedung milik sendiri**: beli tunai atau KPR (uang muka 20%, sisa plus bunga 12% dicicil 30 hari saat tutup). Gedung milik sendiri bebas sewa.
- **Laundry hijau**: panel surya (listrik −40%), mesin hemat air (air −45%), jemuran matahari (pengering tanpa listrik saat cerah). Ketiganya membuat pelanggan memberi bintang lebih.
- **Armada antar**: mobil box membawa 3 pesanan sekali jalan, bensin per perjalanan. Ojek online mengantar di cabang tanpa kurir, Rp 15 ribu per pesanan.
- **Pajak UMKM 0,5%** dari omzet pesanan ditarik tiap tanggal 1, dan izin usaha Rp 750 ribu tiap membuka cabang.
- **Banjir dan asuransi**: di musim hujan kawasan rendah (pinggiran, sawah, perumahan, danau, perumahan baru) bisa banjir. Cabang yang terendam tutup sehari dan mesinnya bisa rusak; asuransi (Rp 40 ribu per cabang per hari) menanggung perbaikan.
- **Inflasi**: tiap tanggal 1 harga naik 0,2–0,6%. Tarif cucian, deterjen, gaji, sewa, dan tagihan ikut menyesuaikan.
- **Hari khusus**: Bulan Ramadan (pesanan mukena dan sajadah) dan Pekan lomba 17-an (lomba kebersihan antar laundry, reputasi 70 ke atas menang hadiah) bergiliran tiap tiga bulan.
- **Mini-game**: gosok noda membandel dengan mengetuk cepat selama 5 detik (noda berkurang 1–2) dan lipat rapi dengan menekan tepat di zona hijau (bintang lebih).
- **Gaya toko**: warna dinding, lantai, dan seragam staf per cabang, terlihat di adegan 3D. **Kucing toko** oranye berkeliaran di ruang tunggu dan menambah kenyamanan.
- **Jual usaha (warisan)**: mulai level 10 dengan 3 cabang, jual seluruh jaringan untuk poin warisan (1 poin per Rp 10 juta nilai usaha). Tiap poin menambah pendapatan 2% (maksimal 60%) dan modal awal Rp 1 juta (maksimal Rp 30 juta) di permainan berikutnya.

## Aplikasi ponsel baru

- **Pesan**: pelanggan unik mengirim terima kasih dan sesekali minta cuciannya dijemput; terima untuk langsung memasukkan pesanan ke antrean.
- **Instaklik**: posting foto (gratis), iklan promo, atau giveaway sekali sehari per jenis untuk menambah pengikut. Pengikut menambah pelanggan sampai 30% dan berkurang 1% per hari; sesekali postingan viral.
- **CuciKu Mitra**: daftar aplikasi order online. Pelanggan +15%, pesanan online selalu diantar, komisi 15%, dan rating aplikasi dari bintang pelanggan online.
- **Peringkat**: tantangan mingguan 3 hari yang dimulai dari nol dengan keadaan dan kejadian acak yang sama untuk semua pemain (benih dari minggu ISO). Skor = nilai usaha saat tutup hari ke-3. Usaha utama disimpan terpisah, tidak disinkronkan selama tantangan, dan kembali setelah selesai. Skor dikirim ke papan peringkat lewat login Google; server menyimpan skor terbaik tiap akun per minggu.

## Peta kota

- Kota kecil yang hijau: alun-alun dengan air mancur dan beringin, SD dan SMP berpagar dengan tiang bendera, kompleks olahraga dengan lapangan sepak bola, lintasan lari, dan tribun, serta banyak ruang terbuka hijau, taman bermain, gazebo, dan lapangan basket atau bulu tangkis. Gedung lebih rendah dan mobil lebih sedikit.
- Di luar kota: danau dengan pulau, dermaga, perahu bebek, dan jalur lari di timur; rel ganda dengan peron dan kereta yang berhenti sebentar di barat; sawah berpetak di utara; bandara kecil dengan menara, terminal, dan pesawat lepas landas di selatan, plus pesawat yang melintas tinggi.
- Lebih dari seratus pejalan kaki di trotoar, alun-alun, dan halaman sekolah, serta pelari di lintasan dan tepi danau. Peta bisa digeser sampai ke tepi kota.

## Kota hidup dan bisnis

- **Kalender dan hari besar.** Satu bulan 30 hari: tanggal 1–14 kemarau (lebih jarang hujan), 15–30 musim hujan. Gajian tanggal 1 dan 15 (ramai ×1,2), tahun ajaran baru 11–12 (seragam sekolah), jelang Lebaran 24–26 (ramai ×1,6, gamis dan sarung), Lebaran tanggal 27 (sepi, THR satu hari gaji untuk semua staf), mudik 28–29.
- **Kejadian kawasan.** Tiap pagi 35% peluang satu kawasan mengadakan acara (wisuda, festival kantor, hari pasar, konser, dan lainnya) yang membuat cabang di sana lebih ramai dan memunculkan order khusus. Terlihat sebagai bendera dan spanduk di peta dan chip di HUD.
- **Saingan.** Mulai level 3 laundry pesaing bisa muncul di lahan kosong dan menarik pelanggan cabang dalam radius 2 blok (setengah efek sampai 4 blok). Mereka melemah tiap hari, lebih cepat bila reputasimu ≥70, sedang promosi, atau harga ≤90%. Bisa diambil alih seharga 1,3× harga lahan.
- **Kurir di peta.** Staf antar terlihat mengendarai motor di jalan menuju rumah pelanggan lalu kembali.
- **Daftar harga sendiri** 70–150%. Lebih murah menarik lebih banyak pelanggan, lebih mahal mengurangi.
- **Pemasok deterjen**: hemat (Rp 150 rb, noda kurang bersih, lebih sering komplain), standar, premium (Rp 400 rb, bintang lebih baik).
- **Layanan baru** per cabang dengan alat: cuci sepatu (level 3), boneka (level 4), karpet (level 5, mesin L2), dry clean (level 6, mesin L2).
- **Kontrak B2B** mulai level 4: hotel, kos, klinik, dan lainnya mengirim cucian tiap pagi dengan tarif per kg dan batas jam. Telat kena denda, tiga kali telat kontrak putus. Tuntas tanpa telat dapat bonus.
- **Sifat staf**: rajin, cepat, ramah, ceroboh, atau biasa. Pelatihan Rp 750 rb memperbaiki sifat. Staf bisa diberhentikan dengan pesangon satu hari gaji.
- **Komplain**: ganti rugi penuh (reputasi +1), minta maaf dengan voucher, atau abaikan (bisa viral: reputasi −8 dan pelanggan berkurang 12 jam). Tidak ditanggapi 3 jam dianggap diabaikan.
- **Pelanggan unik**: Bu Ningsih, Mas Arif, Pak Haji Darto, Mbak Vina, Kakek Slamet, masing-masing dengan cerita dan efek sendiri. Bintang 1–2 membuat mereka tidak kembali.
- **Cerita 8 bab** dengan hadiah Rp 500 rb sampai Rp 10 juta, dari 10 pesanan pertama sampai 6 cabang.
- **Waralaba** mulai level 8, 3 cabang, reputasi 70: jual lisensi merek ke kota lain dan terima royalti harian selama 30 hari. Reputasi di bawah 45 tiga hari berturut-turut membuat mitra memutus kontrak.
- **Statistik per cabang** di Keuangan dan struk laporan harian.
- **Pindah cabang** lewat pengalih di bawah bilah atas: panah kiri dan kanan berputar ke cabang sebelumnya atau berikutnya, dengan nama cabang dan urutannya.
- **Tutorial** 6 langkah untuk pemain baru, bisa dilewati dan diulang dari Pengaturan.
- **Pindah perangkat** cukup masuk dengan akun Google yang sama; saat progres akun dan perangkat berbeda, pemain memilih mana yang dipakai. Tidak ada mekanisme pemindahan lain.

## Keuangan

- Tab Keuangan berisi kas, laba hari ini, grafik laba 7 hari, investor, bank, biaya operasional, dan laporan harian.
- **Investor bagi hasil.** Mulai level 3, reputasi minimal 60, tanpa utang, dan pinjaman tidak lebih separuh plafon bank, investor sesekali datang tiap pagi. Modal dibatasi 3 juta kali level dan persentase laba mengikuti porsi modal terhadap kas, maksimal 25 persen. Bagian investor dibatasi dua kali modal, hari rugi tidak mendapat apa pun, dan tiga hari rugi beruntun membuat mereka menarik diri. Maksimal 3 investor dan total 50 persen laba. Tawaran berlaku dua hari. Modal investor tidak dihitung sebagai pendapatan.

## Fitur umum game

- Pinjam bank Rp 2 juta, 5 juta, atau 10 juta, maksimal Rp 20 juta. Plafon kredit naik mengikuti level, reputasi, dan jumlah cabang (mulai Rp 2 juta). Reputasi minimal 30 dan utang tagihan harus lunas. Bunga sederhana 0,05 persen per hari dari sisa pokok, sekitar 18,3 persen per tahun, ditagih saat tutup hari dan tidak menambah pokok. Cicilan pokok otomatis sekitar 60 hari, minimal Rp 100 ribu per hari; bila kas kurang, pokok tidak berkurang dan bunga tetap berjalan. Bisa cicil Rp 500 ribu, Rp 1 juta, atau lunasi semua.
- Profil bisa diedit: nama pemilik dan nama laundry, tampil di kepala halaman.
- Level naik progresif: 8 pesanan untuk level 2, 24 untuk level 3, 48 untuk level 4, 80 untuk level 5, dan seterusnya. Tiap kenaikan memberi bonus kas 250 ribu kali kuadrat level (level 2 dapat Rp 1 juta, level 3 Rp 2,25 juta), dibayar sekali. Bilah XP ada di profil. Tiga puluh enam pencapaian di menu Profil, tampil sebagai ubin ikon: yang tercapai tapi belum diklaim paling depan dan berdenyut, yang belum tercapai abu-abu, yang sudah diklaim di belakang dengan tanda centang. Klaim memberi bonus uang dari Rp 150 ribu sampai Rp 10 juta.
- Reset game dengan konfirmasi, mengembalikan uang, mesin, profil, dan pencapaian ke awal.

## Biaya operasional

- Listrik dan air mengikuti pemakaian alat. Mesin bekerja kena tarif penuh, mesin menganggur cuma Rp 2 per menit, dan air hanya jalan saat mencuci. Sewa 185 per menit berjalan walau tidak ada pesanan, gaji staf ditagih per hari.
- Tiap 1440 menit permainan tagihan dibayar dari kas. Bila kas kurang, selisihnya jadi utang dan dicicil otomatis saat ada uang.
- Di tab Mesin, bila dua mesin atau lebih dari satu jenis rusak atau perlu servis, muncul tombol Perbaiki semua dan Servis semua untuk jenis itu. Bila uang kurang, mesin termurah didahulukan. Parfum yang sudah level 3 tidak bisa dibeli lagi.
- Pembelian deterjen dan perbaikan mesin juga masuk total biaya. Semua rincian ada di tab Laporan.

## Aset

Ikon di `public/aset/*.svg` dihasilkan model **Gemini-4-Argon** lewat OpenCode Go.
Model menulis kode SVG langsung, lalu skrip memvalidasi XML, menolak teks dan gradien,
dan menyimpannya. Jalankan ulang dengan `python3 skrip/buat-ikon-gemini.py` saat `OPENCODE_GO_API_KEY` aktif.
Model percakapan harian tetap Hy4.

Versi sebelumnya memakai FLUX lewat Pollinations dan menghasilkan ikon abstrak yang kurang terbaca.
Tool `image_generate` bawaan Hermes juga belum aktif karena `FAL_KEY` tidak ada dan gateway FAL
langganan Nous belum login.

## Operasional, staf, dan krisis

- **Shift malam**: toko buka sampai 24.00 (menu Toko). Pesanan malam 25% lebih mahal, lembur Rp 100.000 per staf per hari, staf lebih cepat lelah, dan semangat turun tiap pagi.
- **Laundry koin**: sampai 4 mesin koin per cabang, pendapatan pasif tanpa staf. Mesin koin aus dan perlu diservis.
- **Loker titip** di stasiun, kampus, dan bandara: titipan cucian masuk tiap pagi ke cabang yang memasangnya.
- **Jualan di loket**: parfum botol, plastik vakum, dan hanger dijual ke pelanggan yang mengambil cucian; kasir ramah lebih sering berhasil.
- **Semangat staf**: bonus harian dan acara tim mingguan menaikkan semangat. Semangat rendah memicu permintaan naik gaji, mogok, atau staf mengundurkan diri. Staf dengan skill 4 bisa dipromosikan jadi manajer bergaji lebih murah.
- **Krisis**: air PDAM mati (beli air tangki), klaim palsu (periksa CCTV di kartu komplain), dan korsleting pada mesin yang sangat aus.
- **Saingan pintar**: perang harga, saingan baru, dan tawaran membeli cabang (muncul di notifikasi).
- **Tingkat kesulitan** Santai, Normal, Sulit di Pengaturan. Tantangan mingguan selalu Normal.
- **Tugas manajer**: membelikan kopi untuk staf lelah, memesan deterjen dan stok produk, membeli air tangki, menyervis mesin koin, menanggapi komplain yang hampir lewat, dan memberi bonus saat semangat rendah, asal kas cukup.
- **Mesin**: tombol "Maks semua" menaikkan semua mesin satu jenis, atau semua jenis, sampai level 3 sekaligus.
- **Investasi berdividen**: beberapa saham dan dana properti membagikan dividen tiap pagi.

## Sosial

- **Slot usaha**: tiga usaha terpisah di perangkat dan akun (Pengaturan).
- **Teman**: aplikasi Teman di ponsel; cari kode teman, lihat tokonya dalam 3D, beri suka atau hadiah Rp 100.000 sekali sehari.
- **Papan peringkat**: skor dihitung ulang di server dari isi permainan.

## Aplikasi dan tampilan

- **PWA**: bisa dipasang ke layar utama dan dibuka tanpa internet (`public/manifest.webmanifest`, `public/sw.js`). Notifikasi perangkat (Pengaturan) muncul saat game terbuka di latar; tidak ada push saat game benar-benar ditutup.
- **Bahasa Inggris** sebagian: menu dan tombol diterjemahkan lewat kamus di `src/bahasa.ts`; cerita, catatan, dan pesan pelanggan tetap berbahasa Indonesia.
- **Aksesibilitas**: ukuran teks, warna ramah buta warna (biru/oranye), dan kurangi animasi.
- **Dekorasi musiman**: ketupat dan lampion saat Ramadan sampai mudik, bendera merah putih saat pekan 17-an.

## Kota hidup

- **Jam sibuk per kawasan**: kantor ramai pagi dan sore, kampus siang, pasar pagi, taman dan perumahan ramai akhir pekan. Hari dalam pekan tampil di menu Bisnis › Kota.
- **Halte dan angkot**: kawasan berhalte mendapat pelanggan 5% lebih banyak; angkot biru berhenti di halte.
- **Pasar malam** Sabtu dan Minggu mulai 17.00 di lapangan dekat pusat kota (bianglala, tenda, lampu), cabang di dekatnya +25%.
- **Bangunan kota**: Bank Kota dan kantor pajak (ketuk untuk membuka Keuangan), RS, kos, hotel (sumber kontrak, berlabel "Kontrak aktif" saat berlangganan), gudang deterjen (deterjen 15% lebih murah bila punya cabang di dekatnya), bengkel mesin (mesin cabang di dekatnya aus 20% lebih lambat), kos (pelanggan tetap lebih sering datang).
- **Kota tumbuh**: tujuh proyek konstruksi berubah menjadi gedung baru saat level naik; **tol bandara** dibuka di level 12 dan menambah 10% untuk cabang bandara dan perumahan baru.
- **Renovasi kawasan** acak: dua hari sepi (−30%), lalu lima hari lebih ramai (+15%).
- **Papan iklan** disewa per cabang (Rp 1,5 juta, 3 hari, +20%) dan tampil di peta dengan nama laundry-mu.
- **Peta**: lingkar hijau untuk cabangmu dan merah untuk saingan, kurir saingan berkeliling, pedagang gerobak, kucing liar, merpati di alun-alun, bebek di danau, hujan dan layangan sesuai cuaca, warung tenda malam, serta hiasan Lebaran, 17-an, dan Natal. Ketuk warga untuk melihat siapa dia.

## Natal

Dari 1 Desember sampai 6 Januari (tanggal perangkat): pohon Natal berhias, kado, dan lampu warna-warni di toko dan alun-alun, salju di layar pembuka, lonceng dan melodi "Jingle Bells" (lagu domain publik) di musik toko siang hari. Bisa dimatikan di Pengaturan.

## Rantai kerja dan musim

- **Permintaan khusus** di kartu pesanan (tombol "Penuhi"), dipenuhi otomatis oleh kasir, staf laundry skill 3, atau alat produksi.
- **Alat produksi** di menu Toko: meja sortir, bak rendam, mesin lipat, packing vakum.
- **Rak jemur** di menu Mesin › Pengering (tombol "Jemur" di kartu pesanan tahap pengering); hujan memunculkan notifikasi "Angkat jemuran".
- **Event musiman** Natal, Tahun Baru, Imlek, Halloween mengikuti tanggal perangkat (tidak berlaku di tantangan mingguan).
- **Replay hari** di laporan harian dan menu Keuangan › Laporan harian.

## Liburan bersama

Menu Toko › Liburan bersama: pilih tujuan dan hari (mulai besok, paling jauh 30 hari, bukan tanggal 1). Di hari H semua cabang tutup sehari, pesanan ditunda tanpa denda, staf kembali segar, dan muncul cutscene komik liburan. Tidak tersedia saat tantangan mingguan.

## Kota baru

Kota Permata (level 15, nilai usaha ≥ Rp 300 juta, izin Rp 50 juta) dan Kota Mahkota (level 22, nilai usaha ≥ Rp 1,5 miliar, izin Rp 250 juta). Di kota mewah harga lahan, mesin, staf, upgrade, sewa, gaji, listrik, air, dan bayaran pelanggan dikali ×2 dan ×3,5. Lahan kota mewah memakai tata letak yang sama dengan id berawalan `permata-` atau `mahkota-`; harga lahannya juga ada di `server/progres.py` untuk menghitung ulang nilai usaha.

## Juragan tiga kota

- **Perjalanan antar kota**: berjarak 50 menit per kota dengan kereta (pesawat 40%, mobil keluarga 80%, mobil sport 55%, helikopter 20% dari waktu itu). Pengalih cabang memakai kendaraan pribadi tercepat; daftar cabang di menu Toko menampilkan semua pilihan.
- **Pelanggan sultan** (kota mewah) dan **VIP** (level 6+) dengan label di kartu pesanan dan notifikasi.
- **Milik pribadi** di menu Profil; tidak dihitung dalam nilai usaha.
- **Akhir cerita** saat punya cabang di tiga kota dan nilai usaha Rp 3 miliar.

## Ide gila

- **Mantan bos** (`NAMA_BOS`) muncul sebagai saingan di level 8, sekali per permainan.
- **Tamu misterius** saat shift malam lewat jam 23.00.
- **Reality show** acak mulai level 10; hasilnya tampil di laporan harian.
- **Main langsung**: tombol gamepad di sisi kanan; WASD/panah/joystick untuk bergerak, spasi/E/Aksi untuk berinteraksi.
- **Stasiun Orbit Nusantara** (`orbit-`): kota keempat ×6, perlu cerita tamat; perjalanan hanya dengan roket. Harga lahannya juga ada di `server/progres.py`.

## Riwayat update

Lihat [CHANGELOG.md](CHANGELOG.md); isinya juga tampil di Pengaturan › Riwayat update.

## Perintah

```
npm install
npm run build
npx vite preview --port 4179 --strictPort
npx tsx skrip/uji.ts
```

Uji 100 kampanye acak selama 600 menit: rata-rata Rp 5,9 juta, reputasi 64, 5 pesanan selesai,
3 telat, tanpa NaN dan tanpa pesanan proses yang kehilangan mesin.
