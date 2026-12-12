/** Nuansa Natal mengikuti tanggal asli perangkat: 1 Desember sampai 6 Januari. Bisa dimatikan di Pengaturan. */
const KUNCI = 'laundry:natal';

export function masaNatal(t = new Date()): boolean {
  const b = t.getMonth();
  const h = t.getDate();
  return b === 11 || (b === 0 && h <= 6);
}

export function hiasanNatalNyala(): boolean {
  try {
    return localStorage.getItem(KUNCI) !== '0';
  } catch {
    return true;
  }
}

export function aturHiasanNatal(nyala: boolean): void {
  try {
    localStorage.setItem(KUNCI, nyala ? '1' : '0');
  } catch {
    /* diblokir */
  }
}

/** Natal tampil bila sedang musimnya dan pemain tidak mematikannya. */
export function natalAktif(): boolean {
  return masaNatal() && hiasanNatalNyala();
}
