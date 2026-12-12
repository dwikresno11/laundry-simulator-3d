import type { SimulasiState } from './mesin/tipe';

/*
 * Notifikasi perangkat saat game terbuka tapi sedang di latar (tab lain atau aplikasi diminimalkan).
 * Tanpa server push, notifikasi tidak bisa muncul saat game benar-benar ditutup.
 */

const KUNCI = 'laundry:notifikasi';

export function notifikasiDidukung(): boolean {
  return typeof Notification !== 'undefined' && 'serviceWorker' in navigator;
}

export function notifikasiNyala(): boolean {
  return notifikasiDidukung() && Notification.permission === 'granted' && localStorage.getItem(KUNCI) !== '0';
}

/** Minta izin dan nyalakan notifikasi. Kembalikan status akhirnya. */
export async function nyalakanNotifikasi(nyala: boolean): Promise<boolean> {
  if (!nyala) {
    localStorage.setItem(KUNCI, '0');
    return false;
  }
  if (!notifikasiDidukung()) return false;
  const izin = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
  localStorage.setItem(KUNCI, izin === 'granted' ? '1' : '0');
  return izin === 'granted';
}

async function tampilkan(judul: string, isi: string, tag: string): Promise<void> {
  const ikon = `${import.meta.env.BASE_URL}aset/ikon-192.png`;
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    if (reg) {
      await reg.showNotification(judul, { body: isi, icon: ikon, badge: ikon, tag });
      return;
    }
  } catch {
    /* jatuh ke Notification biasa */
  }
  new Notification(judul, { body: isi, icon: ikon, tag });
}

/** Bandingkan keadaan lama dan baru, kirim notifikasi untuk kejadian penting bila halaman tersembunyi. */
export function periksaNotifikasi(lama: SimulasiState | null, baru: SimulasiState): void {
  if (!lama || !notifikasiNyala() || document.visibilityState !== 'hidden') return;
  const jumlahSiap = (s: SimulasiState) => s.pesanan.filter((p) => p.status === 'siap').length;
  const selesaiMesin = baru.mesin.filter((m) => m.pesananId === null && lama.mesin.find((x) => x.id === m.id)?.pesananId !== null).length;
  if (selesaiMesin > 0) void tampilkan('Mesin selesai', `${selesaiMesin} mesin selesai dan siap diisi lagi di ${baru.profil.laundry}.`, 'mesin');
  else if (jumlahSiap(baru) > jumlahSiap(lama)) void tampilkan('Pesanan siap', 'Ada cucian yang siap diantar atau diambil.', 'siap');
  const komplainBaru = baru.komplain.filter((k) => !lama.komplain.some((x) => x.id === k.id));
  if (komplainBaru.length > 0) void tampilkan('Komplain baru', `${komplainBaru[0].nama}: ${komplainBaru[0].masalah}. Tanggapi dalam 3 jam.`, 'komplain');
  const chatBaru = baru.chat.filter((c) => c.status === 'baru' && !lama.chat.some((x) => x.id === c.id));
  if (chatBaru.length > 0) void tampilkan(`Pesan dari ${chatBaru[0].dari}`, chatBaru[0].teks, 'chat');
  if (baru.banjir && !lama.banjir) void tampilkan('Banjir', 'Banjir melanda kota hari ini. Cek cabangmu.', 'banjir');
  if (baru.laporanTerakhir && !lama.laporanTerakhir) void tampilkan('Toko tutup', `Laporan hari ${baru.laporanTerakhir.hari} siap dibaca.`, 'tutup');
}
