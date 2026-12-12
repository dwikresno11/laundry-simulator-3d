import type { SimulasiState } from './mesin/tipe';

const KUNCI_KODE = 'laundry:kode-progres';
const DASAR = `${import.meta.env.BASE_URL}api/progres/`;
const KONFIGURASI = `${import.meta.env.BASE_URL}api/konfigurasi`;
const POLA = /^[a-z0-9]{6,32}$/;

let tokenGoogle: string | null = null;
let keadaan: 'siap' | 'konflik' | 'sesi' | 'gagal' = 'siap';
let stempel = 0;
let janjiGis: Promise<void> | null = null;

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

export function pakaiToken(t: string | null): void {
  tokenGoogle = t;
  keadaan = 'siap';
}

export function masukGoogle(): boolean {
  return tokenGoogle !== null;
}

export function keadaanSinkron(): 'siap' | 'konflik' | 'sesi' | 'gagal' {
  return keadaan;
}

export function stempelJarak(): number {
  return stempel;
}

/** Client ID Google diambil dari server, jadi mengaktifkan login tidak perlu build ulang. */
export async function konfigurasiGoogle(): Promise<string> {
  try {
    const r = await fetch(KONFIGURASI, { cache: 'no-store' });
    if (!r.ok) return '';
    const d = (await r.json()) as { clientId?: string };
    return d.clientId ?? '';
  } catch {
    return '';
  }
}

function muatGis(): Promise<void> {
  if (janjiGis) return janjiGis;
  janjiGis = new Promise((selesai, tolak) => {
    const ada = document.querySelector('script[data-laundry-gis]');
    if (ada) { selesai(); return; }
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.defer = true;
    s.dataset.laundryGis = '1';
    s.onload = () => selesai();
    s.onerror = () => tolak(new Error('Gagal memuat Google Identity Services.'));
    document.head.appendChild(s);
  });
  return janjiGis;
}

/** Pasang tombol resmi Google. ID token hanya disimpan di memori, tidak di localStorage. */
export async function pasangTombolGoogle(wadah: HTMLElement, cid: string, padaToken: (t: string) => void): Promise<void> {
  await muatGis();
  const g = (window as unknown as { google?: { accounts?: { id?: {
    initialize: (o: unknown) => void; renderButton: (el: HTMLElement, o: unknown) => void;
  } } } }).google?.accounts?.id;
  if (!g) throw new Error('Google Identity Services tidak tersedia.');
  wadah.replaceChildren();
  g.initialize({
    client_id: cid,
    callback: (r: { credential?: string }) => { if (r.credential) padaToken(r.credential); },
    auto_select: false,
    cancel_on_tap_outside: true,
  });
  g.renderButton(wadah, { theme: 'outline', size: 'large', type: 'standard', shape: 'rectangular', text: 'signin_with', width: 240 });
}

export interface ProgresJarak {
  sim: SimulasiState;
  diperbarui: number;
}

async function minta(opsi?: RequestInit, jalur?: string): Promise<Response> {
  const pengendali = new AbortController();
  const waktu = window.setTimeout(() => pengendali.abort(), 6000);
  const header: Record<string, string> = {};
  if (tokenGoogle) header.Authorization = `Bearer ${tokenGoogle}`;
  try {
    return await fetch(DASAR + (jalur ?? (tokenGoogle ? 'aku' : kodeProgres())), {
      ...opsi,
      headers: { ...header, ...((opsi?.headers as Record<string, string>) ?? {}) },
      signal: pengendali.signal,
      cache: 'no-store',
    });
  } finally {
    window.clearTimeout(waktu);
  }
}

/** Ambil progres dari database. Gagal jaringan dianggap tidak ada, bukan error. */
export async function ambilJarak(): Promise<ProgresJarak | null> {
  try {
    const r = await minta();
    if (r.status === 401) { pakaiToken(null); keadaan = 'sesi'; return null; }
    if (!r.ok) return null;
    const d = (await r.json()) as { data?: { sim?: SimulasiState }; diperbarui?: number };
    if (!d.data?.sim || typeof d.diperbarui !== 'number') return null;
    stempel = d.diperbarui;
    return { sim: d.data.sim, diperbarui: d.diperbarui };
  } catch {
    return null;
  }
}

/** Kirim progres. `sejak` dipakai jalur akun untuk menolak tulisan basi. */
export async function kirimJarak(sim: SimulasiState, sejak?: number): Promise<boolean> {
  try {
    const isi: Record<string, unknown> = { sim };
    if (tokenGoogle && typeof sejak === 'number') isi.sejak = sejak;
    const r = await minta({
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(isi),
    });
    if (r.status === 401) { pakaiToken(null); keadaan = 'sesi'; return false; }
    if (r.status === 409) { keadaan = 'konflik'; return false; }
    if (r.ok) {
      const d = (await r.json()) as { diperbarui?: number };
      if (typeof d.diperbarui === 'number') stempel = d.diperbarui;
    }
    keadaan = r.ok ? 'siap' : 'gagal';
    return r.ok;
  } catch {
    keadaan = 'gagal';
    return false;
  }
}
