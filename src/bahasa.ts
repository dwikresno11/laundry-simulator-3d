/**
 * Bahasa Inggris sebagian: teks antarmuka yang tetap (judul, tombol, label) diterjemahkan
 * langsung di DOM lewat kamus. Teks cerita, log, dan pesan dari mesin simulasi tetap berbahasa Indonesia.
 */
export type Bahasa = 'id' | 'en';

const KUNCI = 'laundry:bahasa';

export function bahasaAktif(): Bahasa {
  try {
    return localStorage.getItem(KUNCI) === 'en' ? 'en' : 'id';
  } catch {
    return 'id';
  }
}

export function aturBahasa(b: Bahasa): void {
  try {
    localStorage.setItem(KUNCI, b);
  } catch {
    /* diblokir */
  }
  window.location.reload();
}

const KAMUS: Record<string, string> = {
  // Menu dan judul
  'Antrean': 'Queue', 'Mesin': 'Machines', 'Toko': 'Shop', 'Staf': 'Staff', 'Bisnis': 'Business', 'Keuangan': 'Finance',
  'Laporan': 'Reports', 'Profil': 'Profile', 'Pengaturan': 'Settings', 'Cabang': 'Branches', 'Tim': 'Team',
  'Promosi': 'Promotion', 'Ruangan': 'Room', 'Perlengkapan': 'Supplies', 'Mesin baru': 'New machine',
  'Rekrut staf': 'Hire staff', 'Dekorasi ruang tunggu': 'Waiting room decor', 'Gaya toko': 'Shop style',
  'Kucing toko 🐈': 'Shop cat 🐈', 'Gedung': 'Building', 'Armada antar': 'Delivery fleet', 'Manajer cabang': 'Branch manager',
  'Laundry hijau': 'Green laundry', 'Komplain pelanggan': 'Customer complaints', 'Pesanan yang bisa dimulai': 'Orders ready to start',
  'Sedang dikerjakan': 'In progress', 'Siap diantar atau diambil': 'Ready for delivery or pickup', 'Tawaran baru': 'New requests',
  'Siap diproses': 'Ready to process', 'Daftar harga': 'Price list', 'Kontrak B2B': 'B2B contracts', 'Cerita': 'Story',
  'Saingan': 'Rivals', 'Waralaba': 'Franchise', 'Pelanggan tetap': 'Regular customers', 'Ulasan pelanggan': 'Customer reviews',
  'Laporan harian': 'Daily report', 'Laporan keuangan': 'Financial report', 'Kinerja per cabang': 'Performance by branch',
  'Pinjaman bank': 'Bank loan', 'Bagi hasil investor': 'Investor profit sharing', 'Biaya operasional': 'Operating costs',
  'Pajak, inflasi, dan KPR': 'Tax, inflation and mortgage', 'Asuransi': 'Insurance', 'Pemasok deterjen': 'Detergent supplier',
  'Order online CuciKu': 'CuciKu online orders', 'Papan peringkat': 'Leaderboard', 'Akun dan progres': 'Account and progress',
  'Slot usaha': 'Save slots', 'Tampilan': 'Display', 'Suara': 'Sound', 'Musik': 'Music', 'Efek suara': 'Sound effects',
  'Volume': 'Volume', 'Notifikasi': 'Notifications', 'Notifikasi perangkat': 'Device notifications', 'Kamera': 'Camera',
  'Layar penuh': 'Fullscreen', 'Tutorial': 'Tutorial', 'Ulangi tutorial': 'Replay tutorial', 'Reset game': 'Reset game',
  'Reset game?': 'Reset game?', 'Tingkat kesulitan': 'Difficulty', 'Aksesibilitas': 'Accessibility', 'Ukuran teks': 'Text size',
  'Warna ramah buta warna': 'Colour-blind friendly colours', 'Kurangi animasi': 'Reduce motion', 'Bahasa': 'Language',
  'Shift malam': 'Night shift', 'Laundry koin': 'Coin laundry', 'Loker titip': 'Drop-off lockers', 'Jualan di loket': 'Counter sales',
  'Semangat staf': 'Staff morale', 'Staf semua cabang': 'Staff in all branches', 'Portofolio': 'Portfolio', 'Kunjungi laundry teman': 'Visit a friend\'s laundry',
  'Pencapaian': 'Achievements', 'Statistik': 'Statistics', 'Catatan': 'Log', 'Kas': 'Cash', 'Modal': 'Capital', 'Investor': 'Investors',
  'Bank': 'Bank', 'Ulasan': 'Reviews', 'Langganan': 'Subscriptions', 'Member': 'Members', 'Kontrak': 'Contracts',
  // Tombol
  'Beli': 'Buy', 'Batal': 'Cancel', 'Batalkan': 'Cancel', 'Simpan': 'Save', 'Tutup': 'Close', 'Lanjut': 'Continue', 'Lewati': 'Skip',
  'Terima': 'Accept', 'Tolak': 'Decline', 'Setuju': 'Approve', 'Abaikan': 'Ignore', 'Ganti': 'Change', 'Kembalikan': 'Reset',
  'Masuk': 'Sign in', 'Keluar': 'Sign out', 'Cari': 'Search', 'Klaim': 'Claim', 'Isi': 'Refill', 'Angkat': 'Hire',
  'Berhentikan': 'Dismiss', 'Lunasi semua': 'Pay off all', 'Buka toko': 'Open shop', 'Buka deposito': 'Open deposit',
  'Buka deposito baru': 'Open a new deposit', 'Cairkan sekarang': 'Withdraw now', 'Jual usaha': 'Sell business',
  'Jual lisensi': 'Sell licence', 'Ubah nama': 'Rename', 'Ganti karakter': 'Change character', 'Pilih karakter': 'Choose character',
  'Lihat mesin': 'View machines', 'Lihat di peta': 'View on map', 'Lihat peta kota': 'View city map', 'Lihat toko 3D': 'View 3D shop',
  'Lihat antrean': 'View queue', 'Lihat keuangan': 'View finance', 'Lihat bisnis': 'View business', 'Buka ponsel': 'Open phone',
  'Buka profil': 'Open profile', 'Tanggapi': 'Respond', 'Jual cabang': 'Sell branch', 'Tanda tangan': 'Sign',
  'Tawarkan member': 'Offer membership', 'Mulai tantangan minggu ini': 'Start this week\'s challenge',
  'Kembali ke usaha utama': 'Back to main business', 'Ya, jual dan mulai lagi': 'Yes, sell and start over', 'Terpasang': 'Installed',
  'Penuh': 'Full', 'Maks': 'Max', 'Aktif': 'Active', 'Kunjungi': 'Visit', 'Normal': 'Normal', 'Besar': 'Large',
  'Sangat besar': 'Extra large', 'Santai': 'Relaxed', 'Sulit': 'Hard', 'BUKA!': 'OPEN!', 'Ketuk untuk mulai': 'Tap to start',
  'Mulai dari nol.': 'Start from zero.', 'Gosok noda': 'Scrub stains', 'Lipat': 'Fold', 'Lipat rapi': 'Neat fold',
  // Label
  'Uang': 'Money', 'Reputasi': 'Reputation', 'Level': 'Level', 'Hari': 'Day', 'Harga': 'Price', 'Pemasukan': 'Income',
  'Pengeluaran': 'Expenses', 'Pendapatan laundry': 'Laundry revenue', 'Total pengeluaran': 'Total expenses', 'Total masuk': 'Total in',
  'Masuk hari ini': 'In today', 'Keluar hari ini': 'Out today', 'Profit hari ini': 'Profit today', 'Laba 7 hari': '7-day profit',
  'Omzet bulan ini': 'Revenue this month', 'Nilai usaha': 'Business value', 'Nilai sekarang': 'Current value', 'Pokok': 'Principal',
  'Total dibayar': 'Total paid', 'Total investasi': 'Total invested', 'Kas tersedia': 'Available cash', 'Utang tagihan': 'Unpaid bills',
  'Tagihan berjalan': 'Running bills', 'Gaji berjalan': 'Running wages', 'Listrik berjalan': 'Running electricity',
  'Air berjalan': 'Running water', 'Sewa berjalan': 'Running rent', 'Gaji/hari': 'Wages/day', 'Indeks harga': 'Price index',
  'Perkiraan pajak': 'Estimated tax', 'Total pajak dibayar': 'Total tax paid', 'Komisi aplikasi': 'App commission',
  'Royalti waralaba': 'Franchise royalty', 'Warisan sekarang': 'Current legacy', 'Poin bila dijual': 'Points if sold',
  'Untung/rugi bila dijual': 'Profit/loss if sold', 'Perkiraan dividen per hari': 'Estimated dividend per day', 'Dimiliki': 'Owned',
  'Disukai': 'Liked', 'Ditolak': 'Rejected', 'Telat': 'Late', 'Selesai': 'Done', 'Selesai besok': 'Done tomorrow',
  'Diantar': 'Delivered', 'Diantar ke rumah': 'Home delivery', 'Ambil sendiri': 'Self pickup', 'Kilat': 'Express',
  'Pelanggan unik': 'Special customer', 'Keramaian': 'Crowd', 'Tambahan pelanggan': 'Extra customers', 'Level ruangan': 'Room level',
  'Level · cabang': 'Level · branches', 'Pemilik': 'Owner', 'Nama laundry': 'Laundry name', 'Nama pemilik': 'Owner name',
  'Namamu': 'Your name', 'Kode temanmu': 'Your friend code', 'Progres perangkat ini': 'This device\'s progress',
  'Progres akun Google': 'Google account progress', 'Pilih progres yang dipakai': 'Choose which progress to use',
  'Paling bergerak hari ini': 'Top movers today', 'Pesanan online aktif': 'Active online orders', 'Ojek online': 'Ride-hailing courier',
  'Deterjen': 'Detergent', 'Deterjen 5 takaran': 'Detergent, 5 doses', 'Deterjen dibeli': 'Detergent bought', 'Deposito': 'Deposits',
  'Memuat…': 'Loading…', 'Mencari…': 'Searching…', 'Normal 100%': 'Normal 100%', 'Air mati': 'Water outage',
  'Dijemput dan diantar ke rumah': 'Picked up and delivered home', 'Laundry': 'Laundry',
  // Kalimat
  'Belum ada pesanan selesai.': 'No finished orders yet.', 'Tidak ada pesanan di antrean.': 'No orders in the queue.',
  'Belum ada mesin berjalan.': 'No machines running.', 'Belum ada pelanggan tetap.': 'No regular customers yet.',
  'Belum ada hari yang ditutup.': 'No day closed yet.', 'Belum ada yang perlu diperhatikan.': 'Nothing needs attention.',
  'Belum ada laundry saingan di kota.': 'No rival laundries in town yet.',
  'Belum ada pesanan yang cocok untuk mesin ini.': 'No matching orders for this machine.',
  'Grafik muncul setelah toko tutup pertama kali.': 'The chart appears after the shop closes for the first time.',
  'Permainan dijeda selama menu ini terbuka.': 'The game is paused while this menu is open.',
  'Permainan dijeda selama panel ini terbuka.': 'The game is paused while this panel is open.',
  'Belum ada skor minggu ini. Jadilah yang pertama!': 'No scores this week yet. Be the first!',
  'Papan peringkat belum bisa dimuat. Periksa koneksi.': 'The leaderboard could not be loaded. Check your connection.',
  'Gagal mengirim skor. Coba lagi.': 'Failed to send the score. Try again.', 'Server tidak terjangkau.': 'Server unreachable.',
  'Login Google belum dikonfigurasi di server.': 'Google sign-in is not configured on the server.',
  'Selamat datang! Ayo, cucian siapa duluan?': 'Welcome! Whose laundry comes first?',
  'Semua uang, mesin, pesanan, profil, dan pencapaian akan hilang.': 'All money, machines, orders, profile and achievements will be lost.',
  'Ada utang tagihan, pinjaman baru ditolak sampai lunas.': 'You have unpaid bills; new loans are refused until they are paid.',
  'Angka selesai dan telat: hari ini / total.': 'Done and late counts: today / total.',
  'Syarat terpenuhi. Calon mitra datang di pagi hari.': 'Requirements met. A prospective partner arrives in the morning.',
  'Biru dan oranye menggantikan hijau dan merah.': 'Blue and orange replace green and red.',
  'Matikan animasi dan transisi menu.': 'Turn off menu animations and transitions.',
  'Mesin selesai, komplain, pesan pelanggan, banjir, dan toko tutup saat game di latar.': 'Machine done, complaints, customer messages, floods and closing time while the game is in the background.',
  'Masuk dengan Google di Pengaturan untuk mengirim skor.': 'Sign in with Google in Settings to send your score.',
  'Masuk dengan Google di Pengaturan untuk mengirim skor ke papan peringkat.': 'Sign in with Google in Settings to send your score to the leaderboard.',
  'Skor terkirim ke papan peringkat. Lihat peringkatmu di aplikasi Peringkat di ponsel.': 'Score sent to the leaderboard. See your rank in the Ranking app on the phone.',
  'Tiga usaha terpisah di perangkat dan akun ini, misalnya satu untuk main santai dan satu untuk mencoba strategi.': 'Three separate businesses on this device and account, for example one to play casually and one to try strategies.',
  'Tantangan sedang berjalan. Usaha utamamu tersimpan aman dan kembali setelah tantangan selesai.': 'A challenge is running. Your main business is saved and returns once the challenge ends.',
  'Memilih progres perangkat akan menimpanya ke akun Google. Pilihan ini tidak bisa dibatalkan.': 'Choosing this device\'s progress overwrites your Google account. This cannot be undone.',
  'Tanpa staf, masukkan pesanan ke mesin secara manual. Dengan staf, cuci sampai setrika jalan otomatis.': 'Without staff, load orders into machines by hand. With staff, washing to ironing runs automatically.',
  'Pesanan online selalu diantar. Rating di bawah 3,5 membuat toko jarang muncul di aplikasi.': 'Online orders are always delivered. A rating below 3.5 makes the shop rarely appear in the app.',
  'Belum ada berita. Berita pasar terbit tiap pagi.': 'No news yet. Market news is published every morning.',
  'Kode itu tidak ditemukan. Pastikan temanmu sudah masuk dengan Google dan menyimpan progres.': 'That code was not found. Make sure your friend has signed in with Google and saved their progress.',
  'Tantangan mingguan selalu memakai tingkat Normal.': 'The weekly challenge always uses Normal difficulty.',
  'Seimbang.': 'Balanced.',
  'Kota': 'City', 'Bangunan kota': 'City buildings', 'Selamat Natal': 'Merry Christmas', 'Hiasan dan musik Natal': 'Christmas decorations and music',
  'Pasar malam': 'Night market', 'Tamu misterius': 'Mysterious guest', 'Terima tantangan': 'Accept the challenge', 'Terima jadi manajer': 'Hire him as manager', 'Maafkan dan biarkan pergi': 'Forgive and let go', 'Aksi': 'Action', 'Stasiun Orbit Nusantara': 'Nusantara Orbit Station', 'Milik pribadi': 'Personal property', 'Rumah dan kendaraan': 'Home and vehicles', 'Tujuan akhir': 'Final goal', 'Lanjutkan usaha': 'Keep running the business', 'Jual': 'Sell', 'Kota terkunci': 'Locked city', 'Buka kota': 'Unlock city', 'Peta': 'Map', 'Kota Asri': 'Asri City', 'Kota Permata': 'Permata City', 'Kota Mahkota': 'Mahkota City', 'Liburan bersama': 'Team holiday', 'Pulang kampung': 'Hometown trip', 'Besok': 'Tomorrow', 'Sabtu': 'Saturday', 'Buka toko lagi': 'Reopen the shop', 'Rak jemur': 'Drying racks', 'Alat produksi': 'Production tools', 'Replay hari': 'Day replay', 'Dijemur': 'Drying', 'Sempat kehujanan': 'Got rained on', 'Kawasan ditata': 'Area renovation', 'Iklan tayang': 'Ad running',
  'Tagihan lebih murah, pelanggan lebih sabar, kejadian buruk jarang.': 'Cheaper bills, more patient customers, fewer bad events.',
  'Tagihan mahal, pelanggan kurang sabar, kejadian buruk lebih sering.': 'Expensive bills, less patient customers, more bad events.',
};

/** Pola untuk teks yang memuat angka atau nama. */
const POLA: Array<[RegExp, string]> = [
  [/^Beli (.+)$/, 'Buy $1'],
  [/^Rekrut (.+)$/, 'Hire $1'],
  [/^Servis (.+)$/, 'Service $1'],
  [/^Perbaiki (.+)$/, 'Repair $1'],
  [/^Naik level (.+)$/, 'Level up $1'],
  [/^Pasang (.+)$/, 'Install $1'],
  [/^Papan iklan (.+)$/, 'Billboard $1'],
  [/^Jemur · (.+)$/, 'Dry outside · $1'],
  [/^Penuhi: (.+)$/, 'Fulfil: $1'],
  [/^Level (\d+)$/, 'Level $1'],
  [/^Hari (\d+)$/, 'Day $1'],
  [/^Uang (.+)$/, 'Money $1'],
  [/^Kondisi (\d+)%$/, 'Condition $1%'],
  [/^Stok (\d+)(.*)$/, 'Stock $1$2'],
  [/^Siap dipakai$/, 'Ready'],
  [/^Rusak$/, 'Broken'],
  [/^(\d+) pesanan aktif$/, '$1 active orders'],
];

function terjemah(teks: string): string | null {
  const inti = teks.trim();
  if (!inti) return null;
  const k = KAMUS[inti];
  if (k) return teks.replace(inti, k);
  for (const [re, ganti] of POLA) {
    if (re.test(inti)) return teks.replace(inti, inti.replace(re, ganti));
  }
  return null;
}

const asli = new WeakMap<Text, string>();

/** Teks yang bersambung dengan teks lain (mis. "Cabang " + "1" + " dari 3") jangan diterjemahkan sepotong-sepotong. */
function bersambung(n: Text): boolean {
  const teks = (x: Node | null) => !!x && x.nodeType === Node.TEXT_NODE && (x.nodeValue ?? '').trim() !== '';
  return teks(n.previousSibling) || teks(n.nextSibling);
}

function prosesTeks(n: Text): void {
  const isi = n.nodeValue ?? '';
  if (bersambung(n)) return;
  // Lewati teks yang barusan kita tulis sendiri.
  if (asli.has(n) && isi === asli.get(n)) return;
  const hasil = terjemah(isi);
  if (hasil !== null && hasil !== isi) {
    asli.set(n, hasil);
    n.nodeValue = hasil;
  }
}

function prosesAtribut(el: Element): void {
  for (const a of ['title', 'aria-label', 'placeholder']) {
    const v = el.getAttribute(a);
    if (!v) continue;
    const h = terjemah(v);
    if (h !== null && h !== v) el.setAttribute(a, h);
  }
}

function telusuri(akar: Node): void {
  if (akar.nodeType === Node.TEXT_NODE) {
    prosesTeks(akar as Text);
    return;
  }
  if (akar.nodeType !== Node.ELEMENT_NODE) return;
  const el = akar as Element;
  if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE' || el.tagName === 'CANVAS') return;
  prosesAtribut(el);
  const jalan = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let n = jalan.nextNode();
  while (n) {
    if (n.nodeType === Node.TEXT_NODE) prosesTeks(n as Text);
    else prosesAtribut(n as Element);
    n = jalan.nextNode();
  }
}

/** Mulai menerjemahkan antarmuka bila bahasa Inggris dipilih. */
export function mulaiTerjemah(): void {
  if (bahasaAktif() !== 'en') return;
  document.documentElement.lang = 'en';
  const akar = document.getElementById('root') ?? document.body;
  telusuri(akar);
  new MutationObserver((daftar) => {
    for (const m of daftar) {
      if (m.type === 'characterData') prosesTeks(m.target as Text);
      else if (m.type === 'attributes') prosesAtribut(m.target as Element);
      else m.addedNodes.forEach(telusuri);
    }
  }).observe(akar, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['title', 'aria-label', 'placeholder'] });
}

export const jumlahKamus = Object.keys(KAMUS).length;
