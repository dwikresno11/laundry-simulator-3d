import type { SimulasiState } from './mesin/tipe';

const KUNCI_KODE = 'laundry:kode-progres';
const DASAR = `${import.meta.env.BASE_URL}api/progres/`;
const POLA = /^[a-z0-9]{6,32}$/;

/** Kode acak untuk satu progres, disimpan di perangkat. Bukan akun dan bukan kata sandi. */
export function kodeProgres(): string {
  let k = localStorage.getItem(KUNCI_KODE);
  if (!k || !POLA.test(k)) {
    k = crypto.randomUUID().replace(/-/g, '').slice(0, 12);
    localStorage.setItem(KUNCI_KODE, k);
  }
  return k;
}

export function sahKode(k: string): boolean {
  return POLA.test(k.trim());
}

export function gantiKode(k: string): boolean {
  const bersih = k.trim();
  if (!sahKode(bersih)) return false;
  localStorage.setItem(KUNCI_KODE, bersih);
  return true;
}

export interface ProgresJarak {
  sim: SimulasiState;
  diperbarui: number;
}

async function minta(jalur: string, opsi?: RequestInit): Promise<Response> {
  const pengendali = new AbortController();
  const waktu = window.setTimeout(() => pengendali.abort(), 6000);
  try {
    return await fetch(DASAR + jalur, { ...opsi, signal: pengendali.signal, cache: 'no-store' });
  } finally {
    window.clearTimeout(waktu);
  }
}

/** Ambil progres dari database. Gagal jaringan dianggap tidak ada, bukan error. */
export async function ambilJarak(): Promise<ProgresJarak | null> {
  try {
    const r = await minta(kodeProgres());
    if (!r.ok) return null;
    const d = (await r.json()) as { data?: { sim?: SimulasiState }; diperbarui?: number };
    if (!d.data?.sim || typeof d.diperbarui !== 'number') return null;
    return { sim: d.data.sim, diperbarui: d.diperbarui };
  } catch {
    return null;
  }
}

/** Kirim progres ke database. Hasilnya dipakai untuk status sinkron, bukan untuk menghalangi permainan. */
export async function kirimJarak(sim: SimulasiState): Promise<boolean> {
  try {
    const r = await minta(kodeProgres(), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sim }),
    });
    return r.ok;
  } catch {
    return false;
  }
}
