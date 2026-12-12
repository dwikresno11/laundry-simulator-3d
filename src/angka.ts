/** Format angka ringkas Bahasa Indonesia: rb, jt, M (miliar), T (triliun). */

const NBSP = '\u00A0';

function satu(nilai: number, satuan: string): string {
  return `${nilai.toFixed(1).replace('.', ',')}${NBSP}${satuan}`;
}

/**
 * 1.000.000 -> "1,0 jt", 1.000.000.000 -> "1,0 M".
 * Pembulatan yang menyentuh satuan berikutnya ikut dinaikkan,
 * jadi 999.999 tidak tampil "1000 rb" melainkan "1,0 jt".
 */
export function angkaSingkat(n: number): string {
  const a = Math.abs(n);
  const t = n < 0 ? '-' : '';
  if (a >= 999_950_000_000) return `${t}${satu(a / 1_000_000_000_000, 'T')}`;
  if (a >= 999_950_000) return `${t}${satu(a / 1_000_000_000, 'M')}`;
  if (a >= 999_950) return `${t}${satu(a / 1_000_000, 'jt')}`;
  if (a >= 999_500) return `${t}${Math.round(a / 1_000)}${NBSP}rb`;
  return `${t}${Math.round(a)}`;
}

/** Sama seperti angkaSingkat, dengan awalan Rp di depan. */
export function rupiahSingkat(n: number): string {
  return `${n < 0 ? '-' : ''}Rp ${angkaSingkat(Math.abs(n))}`;
}
