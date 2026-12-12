import { rupiahSingkat } from './angka';
import { useEffect, useRef, useState, type ReactNode } from 'react';

/* Komponen dan format kecil yang dipakai bersama oleh menu-menu permainan. */

export function rupiah(n: number): string {
  return `Rp ${Math.round(n).toLocaleString('id-ID')}`;
}

export function singkat(n: number): string {
  return rupiahSingkat(n);
}

/** Ikon i kecil: penjelasan panjang disembunyikan sampai diketuk. */
export function Info({ children, label = 'Penjelasan' }: { children: ReactNode; label?: string }) {
  const [buka, setBuka] = useState(false);
  const ref = useRef<HTMLSpanElement | null>(null);
  useEffect(() => {
    if (!buka) return;
    const tutup = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setBuka(false);
    };
    window.addEventListener('pointerdown', tutup);
    return () => window.removeEventListener('pointerdown', tutup);
  }, [buka]);
  return (
    <span className="info" ref={ref}>
      <button type="button" className="tombol-info" aria-label={label} aria-expanded={buka} onClick={() => setBuka((x) => !x)}>i</button>
      {buka && <span className="popup-info" role="note">{children}</span>}
    </span>
  );
}

export function Judul({ children, info }: { children: ReactNode; info: ReactNode }) {
  return (
    <h2 className="judul-info">
      {children}
      <Info label={`Penjelasan ${typeof children === 'string' ? children : ''}`}>{info}</Info>
    </h2>
  );
}
