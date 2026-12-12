/** Setelan aksesibilitas: ukuran teks, warna ramah buta warna, dan kurangi animasi. Disimpan di perangkat. */
export type UkuranTeks = 'normal' | 'besar' | 'sangat';
export interface Aksesibilitas {
  teks: UkuranTeks;
  butaWarna: boolean;
  kurangiGerak: boolean;
}

const KUNCI = 'laundry:aksesibilitas';

export const SKALA_TEKS: Record<UkuranTeks, { nama: string; skala: number }> = {
  normal: { nama: 'Normal', skala: 1 },
  besar: { nama: 'Besar', skala: 1.15 },
  sangat: { nama: 'Sangat besar', skala: 1.3 },
};

export function bacaAksesibilitas(): Aksesibilitas {
  const bawaan: Aksesibilitas = {
    teks: 'normal',
    butaWarna: false,
    kurangiGerak: typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  };
  try {
    const t = JSON.parse(localStorage.getItem(KUNCI) ?? 'null') as Partial<Aksesibilitas> | null;
    if (!t) return bawaan;
    return {
      teks: t.teks && SKALA_TEKS[t.teks] ? t.teks : bawaan.teks,
      butaWarna: typeof t.butaWarna === 'boolean' ? t.butaWarna : bawaan.butaWarna,
      kurangiGerak: typeof t.kurangiGerak === 'boolean' ? t.kurangiGerak : bawaan.kurangiGerak,
    };
  } catch {
    return bawaan;
  }
}

export function terapkanAksesibilitas(a: Aksesibilitas): void {
  const akar = document.documentElement;
  akar.style.setProperty('--skala-teks', String(SKALA_TEKS[a.teks].skala));
  akar.classList.toggle('buta-warna', a.butaWarna);
  akar.classList.toggle('kurangi-gerak', a.kurangiGerak);
}

export function simpanAksesibilitas(a: Aksesibilitas): void {
  try {
    localStorage.setItem(KUNCI, JSON.stringify(a));
  } catch {
    /* penyimpanan penuh atau diblokir */
  }
  terapkanAksesibilitas(a);
}
