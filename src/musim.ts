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

/** Event musiman dari tanggal perangkat. Tahun Baru menggantikan Natal mulai 26 Desember. */
export function eventMusimHariIni(t = new Date()): 'natal' | 'tahun-baru' | 'imlek' | 'halloween' | null {
  const b = t.getMonth();
  const h = t.getDate();
  if ((b === 11 && h >= 26) || (b === 0 && h <= 3)) return 'tahun-baru';
  if (b === 11) return 'natal';
  if ((b === 0 && h >= 25) || (b === 1 && h <= 15)) return 'imlek';
  if ((b === 9 && h >= 24) || (b === 10 && h <= 1)) return 'halloween';
  return null;
}

/** Hiasan event selain Natal (Tahun Baru, Imlek, Halloween), mengikuti sakelar hiasan musiman. */
export function hiasanEvent(): 'tahun-baru' | 'imlek' | 'halloween' | null {
  if (!hiasanNatalNyala()) return null;
  const e = eventMusimHariIni();
  return e === 'natal' ? null : e;
}
