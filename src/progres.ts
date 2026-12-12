import type { SimulasiState } from './mesin/tipe';

const DASAR = `${import.meta.env.BASE_URL}api/progres/`;
const KONFIGURASI = `${import.meta.env.BASE_URL}api/konfigurasi`;

let tokenGoogle: string | null = null;
let keadaan: 'siap' | 'konflik' | 'sesi' | 'gagal' = 'siap';
let stempel = 0;
let sesiPersisten = false;
let alasanTerakhir = '';

export function alasanSesi(): string {
  return alasanTerakhir;
}
let janjiGis: Promise<void> | null = null;
/** Stempel terakhir progres akun yang dikenal perangkat ini, untuk tahu apakah perangkat lain memajukannya. */
/** Slot usaha 1–3 di perangkat dan akun ini. Slot 1 memakai kunci lama supaya simpanan lama tetap terbaca. */
export function slotAktif(): number {
  const n = Number(localStorage.getItem('laundry:slot') ?? 1);
  return n === 2 || n === 3 ? n : 1;
}
export function akhiranSlot(slot = slotAktif()): string {
  return slot > 1 ? `:${slot}` : '';
}
const KUNCI_STEMPEL_AKUN = `laundry:google-stempel${akhiranSlot()}`;

export function stempelAkunLokal(): number {
  return Number(localStorage.getItem(KUNCI_STEMPEL_AKUN) ?? 0) || 0;
}

function catatStempelAkun(): void {
  if (stempel > 0 && (tokenBerlaku() || sesiPersisten)) {
    localStorage.setItem(KUNCI_STEMPEL_AKUN, String(stempel));
  }
}

export function masukGoogle(): boolean {
  return tokenBerlaku() || sesiPersisten;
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
    if (ada && apiGoogle()) { selesai(); return; }
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.defer = true;
    s.dataset.laundryGis = '1';
    s.onload = () => selesai();
    s.onerror = () => { janjiGis = null; tolak(new Error('Gagal memuat Google Identity Services.')); };
    document.head.appendChild(s);
  });
  return janjiGis;
}

interface ApiGoogle {
  initialize: (o: unknown) => void;
  renderButton: (el: HTMLElement, o: unknown) => void;
  prompt: (cb?: (n: unknown) => void) => void;
  disableAutoSelect: () => void;
  cancel: () => void;
}

function apiGoogle(): ApiGoogle | undefined {
  return (window as unknown as { google?: { accounts?: { id?: ApiGoogle } } }).google?.accounts?.id;
}

/*
 * Sesi Google.
 * ID token Google hanya berlaku sekitar satu jam dan sengaja tidak disimpan di localStorage.
 * Supaya pemain tidak perlu masuk ulang tiap muat halaman atau tiap jam, perangkat hanya
 * mengingat bahwa pemain memilih login Google, lalu meminta token baru secara diam-diam
 * lewat auto select Google Identity Services.
 */
const KUNCI_GOOGLE = 'laundry:google';
let penerima: ((t: string) => void) | null = null;
let terpasang = '';

/** Isi token JWT tanpa verifikasi, hanya untuk membaca waktu kedaluwarsa. */
function kedaluwarsa(t: string): number {
  try {
    const isi = JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))) as { exp?: number };
    return (isi.exp ?? 0) * 1000;
  } catch {
    return 0;
  }
}

/** Penerima token dari Google. Dipasang sekali oleh aplikasi. */
export function aturPenerimaToken(fn: (t: string) => void): void {
  penerima = fn;
}

export function ingatGoogle(): boolean {
  return localStorage.getItem(KUNCI_GOOGLE) === '1';
}

async function siapkan(cid: string): Promise<ApiGoogle> {
  await muatGis();
  const g = apiGoogle();
  if (!g) throw new Error('Google Identity Services tidak tersedia.');
  if (terpasang !== cid) {
    g.initialize({
      client_id: cid,
      callback: (r: { credential?: string }) => { if (r.credential) penerima?.(r.credential); },
      auto_select: false,
      cancel_on_tap_outside: true,
      itp_support: true,
      use_fedcm_for_prompt: true,
    });
    terpasang = cid;
  }
  return g;
}

/** Simpan token di memori dan ingat pilihan login. Tidak ada penyegaran otomatis. */
export function pakaiToken(t: string | null): void {
  tokenGoogle = t;
  keadaan = 'siap';
  if (!t) return;
  localStorage.setItem(KUNCI_GOOGLE, '1');
}

/** Token habis atau hampir habis: anggap belum login supaya permintaan tidak ditolak server. */
function tokenBerlaku(): boolean {
  if (!tokenGoogle) return false;
  const exp = kedaluwarsa(tokenGoogle);
  return exp === 0 || exp - Date.now() > 30000;
}

/** Pasang tombol resmi Google. ID token hanya disimpan di memori, tidak di localStorage. */
export async function pasangTombolGoogle(wadah: HTMLElement, cid: string): Promise<void> {
  const g = await siapkan(cid);
  wadah.replaceChildren();
  g.renderButton(wadah, { theme: 'outline', size: 'large', type: 'standard', shape: 'rectangular', text: 'signin_with', width: 240 });
}

/** Keluar: lupakan token dan pilihan login, dan matikan auto select supaya tidak masuk lagi sendiri. */
export function keluarGoogle(): void {
  sesiPersisten = false;
  pakaiToken(null);
  localStorage.removeItem(KUNCI_GOOGLE);
  localStorage.removeItem(KUNCI_STEMPEL_AKUN);
  apiGoogle()?.disableAutoSelect();
}

export interface AkunGoogle { email: string; nama: string; gambar: string }

/** Baca email dan nama dari isi ID token, hanya untuk ditampilkan. Server tetap yang memverifikasi. */
export function akunDariToken(t: string): AkunGoogle | null {
  try {
    const isi = t.split('.')[1];
    if (!isi) return null;
    const dasar = isi.replace(/-/g, '+').replace(/_/g, '/');
    const j = JSON.parse(decodeURIComponent(escape(atob(dasar)))) as { email?: string; name?: string; picture?: string };
    if (!j.email) return null;
    return { email: j.email, nama: j.name ?? j.email, gambar: j.picture ?? '' };
  } catch {
    return null;
  }
}

export interface ProgresJarak {
  sim: SimulasiState;
  diperbarui: number;
}

async function minta(opsi?: RequestInit): Promise<Response> {
  const pengendali = new AbortController();
  const waktu = window.setTimeout(() => pengendali.abort(), 6000);
  const header: Record<string, string> = {};
  if (tokenBerlaku()) header.Authorization = `Bearer ${tokenGoogle}`;
  try {
    return await fetch(DASAR + 'aku' + (slotAktif() > 1 ? `?slot=${slotAktif()}` : ''), {
      ...opsi,
      headers: { ...header, ...((opsi?.headers as Record<string, string>) ?? {}) },
      signal: pengendali.signal,
      credentials: 'include',
      cache: 'no-store',
    });
  } finally {
    window.clearTimeout(waktu);
  }
}

/** Tandai progres akun yang baru dimuat sebagai titik sinkron perangkat ini. */
export function tandaiSinkronAkun(): void {
  catatStempelAkun();
}

/**
 * Ambil progres dari database.
 * null = belum ada progres, undefined = gagal menghubungi server.
 */
export async function ambilJarak(): Promise<ProgresJarak | null | undefined> {
  try {
    const r = await minta();
    if (r.status === 401) {
      tokenGoogle = null;
      sesiPersisten = false;
      keadaan = 'sesi';
      try { alasanTerakhir = ((await r.json()) as { alasan?: string }).alasan ?? ''; } catch { alasanTerakhir = ''; }
      return undefined;
    }
    if (r.status === 404) return null;
    if (!r.ok) { keadaan = 'gagal'; return undefined; }
    const d = (await r.json()) as { data?: { sim?: SimulasiState }; diperbarui?: number };
    if (!d.data?.sim || typeof d.diperbarui !== 'number') return null;
    stempel = d.diperbarui;
    sesiPersisten = true;
    return { sim: d.data.sim, diperbarui: d.diperbarui };
  } catch {
    keadaan = 'gagal';
    return undefined;
  }
}

/**
 * Tukar ID token Google dengan sesi perangkat (cookie HttpOnly).
 * Setelah ini sinkron tetap jalan walau halaman dimuat ulang, tanpa popup Google.
 */
export async function buatSesi(): Promise<string> {
  if (!tokenBerlaku()) { alasanTerakhir = 'token kosong'; return alasanTerakhir; }
  try {
    const r = await fetch(DASAR + 'sesi', {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenGoogle}` },
      credentials: 'include',
      cache: 'no-store',
    });
    if (!r.ok) {
      try { alasanTerakhir = ((await r.json()) as { alasan?: string }).alasan ?? `HTTP ${r.status}`; } catch { alasanTerakhir = `HTTP ${r.status}`; }
      return alasanTerakhir;
    }
    sesiPersisten = true;
    alasanTerakhir = '';
    return '';
  } catch (e) {
    alasanTerakhir = 'jaringan';
    return alasanTerakhir;
  }
}

/** Apakah perangkat ini punya sesi tersimpan (cookie) yang masih berlaku. */
export async function cekSesi(): Promise<boolean> {
  try {
    const r = await fetch(DASAR + 'sesi', { credentials: 'include', cache: 'no-store' });
    if (!r.ok) return false;
    const d = (await r.json()) as { aktif?: boolean };
    sesiPersisten = d.aktif === true;
    return sesiPersisten;
  } catch {
    return false;
  }
}

/** Hapus sesi perangkat di server dan lupakan cookie-nya. */
export async function hapusSesi(): Promise<void> {
  sesiPersisten = false;
  try {
    await fetch(DASAR + 'sesi', { method: 'DELETE', credentials: 'include', cache: 'no-store' });
  } catch {
    /* abaikan, cookie tetap dihapus lewat keluarGoogle */
  }
}

/** Kirim progres. `sejak` dipakai jalur akun untuk menolak tulisan basi. */
export async function kirimJarak(sim: SimulasiState, sejak?: number): Promise<boolean> {
  try {
    const isi: Record<string, unknown> = { sim };
    if (tokenBerlaku() && typeof sejak === 'number') isi.sejak = sejak;
    const r = await minta({
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(isi),
    });
    if (r.status === 401) { tokenGoogle = null; keadaan = 'sesi'; return false; }
    if (r.status === 409) { keadaan = 'konflik'; return false; }
    if (r.ok) {
      const d = (await r.json()) as { diperbarui?: number };
      if (typeof d.diperbarui === 'number') stempel = d.diperbarui;
      catatStempelAkun();
    }
    keadaan = r.ok ? 'siap' : 'gagal';
    return r.ok;
  } catch {
    keadaan = 'gagal';
    return false;
  }
}


/* ---------- Papan peringkat tantangan mingguan ---------- */

export interface PapanPeringkat {
  minggu: string;
  teratas: Array<{ nama: string; laundry: string; skor: number; aku: boolean }>;
  aku: { skor: number; peringkat: number } | null;
}

const PAPAN = `${import.meta.env.BASE_URL}api/papan/`;

/** Papan peringkat minggu itu. Bila sudah login, peringkat sendiri ikut dikirim. */
export async function ambilPapan(minggu: string): Promise<PapanPeringkat | null> {
  try {
    const header: Record<string, string> = {};
    if (tokenBerlaku()) header.Authorization = `Bearer ${tokenGoogle}`;
    const r = await fetch(PAPAN + minggu, { headers: header, credentials: 'include', cache: 'no-store' });
    if (!r.ok) return null;
    return (await r.json()) as PapanPeringkat;
  } catch {
    return null;
  }
}

/** Kirim state tantangan yang sudah selesai; server menghitung ulang skornya. Butuh login Google. */
export async function kirimSkor(minggu: string, sim: SimulasiState): Promise<PapanPeringkat | 'sesi' | string | null> {
  try {
    const header: Record<string, string> = { 'Content-Type': 'application/json' };
    if (tokenBerlaku()) header.Authorization = `Bearer ${tokenGoogle}`;
    const r = await fetch(PAPAN + minggu, {
      method: 'POST',
      headers: header,
      body: JSON.stringify({ sim, nama: sim.profil.nama, laundry: sim.profil.laundry }),
      credentials: 'include',
      cache: 'no-store',
    });
    if (r.status === 401) return 'sesi';
    if (r.status === 400) {
      try { return `ditolak: ${((await r.json()) as { alasan?: string }).alasan ?? 'skor tidak wajar'}`; } catch { return 'ditolak'; }
    }
    if (!r.ok) return null;
    return (await r.json()) as PapanPeringkat;
  } catch {
    return null;
  }
}

/* ---------- Teman ---------- */

const API = `${import.meta.env.BASE_URL}api/`;

export interface TokoTeman {
  kode: string;
  nama: string;
  laundry: string;
  suka: number;
  sudahSuka: boolean;
  sudahHadiah: boolean;
  sim: SimulasiState | null;
}

async function api(jalur: string, opsi: RequestInit = {}): Promise<Response> {
  const header: Record<string, string> = { ...((opsi.headers as Record<string, string>) ?? {}) };
  if (tokenBerlaku()) header.Authorization = `Bearer ${tokenGoogle}`;
  return fetch(API + jalur, { ...opsi, headers: header, credentials: 'include', cache: 'no-store' });
}

/** Kode teman milik akun ini, atau '' bila belum login. */
export async function kodeTemanku(): Promise<string> {
  try {
    const r = await api('teman/aku');
    if (!r.ok) return '';
    return ((await r.json()) as { kode?: string }).kode ?? '';
  } catch {
    return '';
  }
}

export async function lihatTeman(kode: string): Promise<TokoTeman | 'tidak-ada' | null> {
  try {
    const r = await api(`teman/${encodeURIComponent(kode.trim().toUpperCase())}`);
    if (r.status === 404 || r.status === 400) return 'tidak-ada';
    if (!r.ok) return null;
    return (await r.json()) as TokoTeman;
  } catch {
    return null;
  }
}

/** Suka atau kirim hadiah ke teman. Hadiah sekali sehari per teman. */
export async function aksiTeman(kode: string, jenis: 'suka' | 'hadiah', nama: string): Promise<TokoTeman | string> {
  try {
    const r = await api(`teman/${kode}/${jenis}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nama }) });
    if (r.status === 401) return 'Masuk dengan Google dulu.';
    if (!r.ok) {
      try { return ((await r.json()) as { error?: string }).error ?? 'Gagal.'; } catch { return 'Gagal.'; }
    }
    return (await r.json()) as TokoTeman;
  } catch {
    return 'Server tidak terjangkau.';
  }
}

/** Ambil hadiah dari teman yang belum diterima. Kosong bila belum login atau tidak ada. */
export async function ambilHadiah(): Promise<Array<{ id: number; dari: string; jumlah: number }>> {
  try {
    const r = await api('hadiah/ambil', { method: 'POST' });
    if (!r.ok) return [];
    return ((await r.json()) as { hadiah?: Array<{ id: number; dari: string; jumlah: number }> }).hadiah ?? [];
  } catch {
    return [];
  }
}
