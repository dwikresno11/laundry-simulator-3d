import { angkaSingkat } from './angka';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { Cuaca, JenisMesin, Mesin, PeranStaf, Pesanan, SimulasiState } from './mesin/tipe';
import { BATAS_LELAH, hari, kalender, kondisiMesin, stafLengkap } from './mesin/simulasi';
import { suara } from './suara';
import { hiasanEvent, natalAktif } from './musim';
import type { GayaTokoh } from './karakter';

/*
 * Adegan 3D laundry yang hidup.
 * - Pelanggan berjalan masuk lewat pintu, antre di loket, duduk menunggu, lalu pulang.
 * - Pemilik dan staf berjalan ke mesin saat pesanan dimulai, selesai, atau diperbaiki.
 * - Keranjang cucian berpindah dari rak antrean ke mesin, lalu ke loket dalam bentuk lipatan.
 * - Mesin bergetar, drum berputar, air dan gelembung di jendela, uap setrika, asap saat rusak.
 * - Cahaya mengikuti jam permainan: pagi hangat, siang terang, sore jingga, lampu menyala malam.
 * Semua geometri dibuat dari kode Three.js, tanpa berkas model.
 */

interface Opsi {
  onPilihMesin: (id: number) => void;
  onPilihPesanan?: (id: number) => void;
  /** Tampilan pemilik sesuai karakter yang dipilih pemain. */
  gayaPemilik?: GayaTokoh;
  /** Warna pilihan pemain untuk cabang ini. */
  gaya?: { dinding: number | null; lantai: number | null; seragam: number | null };
  kucing?: boolean;
  /** Kemewahan cabang: 0 kota awal, 1 Kota Permata, 2 Kota Mahkota. */
  mewah?: number;
}

type V3 = THREE.Vector3;
const v = (x: number, z: number, y = 0): V3 => new THREE.Vector3(x, y, z);

const WARNA = {
  lantaiA: '#e9dfc9',
  lantaiB: '#ddd0b5',
  dinding: 0xf1e6d2,
  kayu: 0x8a5d36,
  kayuGelap: 0x5d3d22,
  navy: 0x1e3a5f,
  krim: 0xf3e4c5,
  putih: 0xf7f4ee,
  kaca: 0x8fb7c4,
  besi: 0x4a4843,
  bata: 0xb4593c,
  hijau: 0x6b8f4e,
};

// Tata letak lantai. Kamera melihat dari depan-kanan, jadi dinding hanya di belakang dan kiri.
const KORIDOR = 5.7;
const SPINE = 3.75;
const LUAR = v(-9.8, KORIDOR);
const PINTU = v(-7.1, KORIDOR);
const BARIS_Z: Record<JenisMesin, number> = { cuci: -3.75, kering: -1.45, setrika: 0.85 };
const KURSI = [-5.3, -4.2, -3.1, -2.0, -0.9, 0.2].map((x) => v(x, 4.75));
const LOKET = [v(4.75, 4.25), v(5.65, 4.25), v(6.55, 4.25), v(4.75, 5.05), v(5.65, 5.05), v(6.55, 5.05)];
const RAK = Array.from({ length: 8 }, (_, i) => v(5.5, -3.7 + i * 0.66, 0.9));
const RUMAH_PEMILIK = v(5.25, 2.55);
const RUMAH_STAF = v(4.45, -0.6);
const RUMAH_KURIR = v(6.2, 2.45);
/** Warna dinding tiap cabang supaya mudah dibedakan. */
const WARNA_LOKASI: Record<string, number> = { pusat: 0xf1e6d2, kampus: 0xdde7ee, perumahan: 0xe4edd6, pasar: 0xf3dbc6 };
const WARNA_STAF = [0x2f8f8a, 0x4d6fa8, 0x8a4d8f, 0x5f8a3a];
const RUMAH_PEMILIK_DENGAN_KASIR = v(4.5, 1.75);
// Meja paket siap antar di belakang loket, dan titik staf berdiri mengambilnya.
const MEJA_ANTAR = [v(7.05, 1.65, 0.9), v(7.05, 2.05, 0.9), v(7.05, 2.45, 0.9)];
const AMBIL_PAKET = v(6.5, 2.05);
/** Titik jalan-jalan pemilik saat semua staf sudah direkrut: lorong pelanggan dan jalur staf. */
const TITIK_SANTAI = [v(-4.6, KORIDOR), v(-2.4, KORIDOR), v(-0.2, KORIDOR), v(1.9, KORIDOR), v(SPINE, 4.4), v(SPINE, 2.9), v(SPINE, 1.2)];

const PALET_KAIN = [0x3d6f9e, 0xb4593c, 0x6b8f4e, 0xd9a53b, 0x8a4b7a, 0x2f8f8a, 0xc96f8a, 0x5b5f97];
const PALET_BAJU = [0x3d6f9e, 0xc0533a, 0x6b8f4e, 0xd9a53b, 0x8a4b7a, 0x2f8f8a, 0xe08a5a, 0x4f5d75, 0xa63d5f];
const PALET_CELANA = [0x2f3640, 0x3b4a6b, 0x5a4636, 0x23262b, 0x6b6257];
const KULIT = [0xf1c9a5, 0xd8a879, 0xc18e62, 0x9a6a45];
const RAMBUT = [0x2a1d15, 0x3b2a20, 0x161616, 0x5a3b26];
const HIJAB = [0x7aa6c2, 0xd98c8c, 0x7b6aa6, 0xe8d6b5, 0x5f8f7a];

function hash(n: number): number {
  let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  x ^= x >>> 13;
  x = Math.imul(x, 0xc2b2ae35);
  x ^= x >>> 16;
  return x >>> 0;
}

function hashTeks(t: string): number {
  let h = 2166136261;
  for (let i = 0; i < t.length; i += 1) {
    h ^= t.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function warnaKain(p: Pesanan): number {
  return PALET_KAIN[(hashTeks(p.kain) + p.id) % PALET_KAIN.length];
}

function pilih<T>(daftar: T[], benih: number): T {
  return daftar[benih % daftar.length];
}

function bahan(warna: number, opsi: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color: warna, roughness: 0.8, metalness: 0.02, ...opsi });
}

function bayang<T extends THREE.Object3D>(o: T, terima = true): T {
  o.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = true;
      c.receiveShadow = terima;
    }
  });
  return o;
}

function kotak(w: number, h: number, d: number, warna: number | THREE.Material): THREE.Mesh {
  const mat = typeof warna === 'number' ? bahan(warna) : warna;
  return bayang(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat));
}

function silinder(rt: number, rb: number, h: number, warna: number | THREE.Material, seg = 16): THREE.Mesh {
  const mat = typeof warna === 'number' ? bahan(warna) : warna;
  return bayang(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat));
}

function bola(r: number, warna: number | THREE.Material, seg = 12): THREE.Mesh {
  const mat = typeof warna === 'number' ? bahan(warna) : warna;
  return bayang(new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(6, Math.round(seg * 0.75))), mat));
}

function halus(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function sudutLerp(a: number, b: number, t: number): number {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

function singkat(n: number): string {
  return angkaSingkat(n);
}

function kanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function persegiBulat(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function teksturLantai(warna: number | null = null): THREE.CanvasTexture {
  const [c, g] = kanvas(256, 256);
  const a = warna === null ? WARNA.lantaiA : `#${warna.toString(16).padStart(6, '0')}`;
  const b = warna === null ? WARNA.lantaiB : `#${new THREE.Color(warna).multiplyScalar(0.92).getHexString()}`;
  for (let i = 0; i < 4; i += 1) {
    for (let j = 0; j < 4; j += 1) {
      g.fillStyle = (i + j) % 2 === 0 ? a : b;
      g.fillRect(i * 64, j * 64, 64, 64);
    }
  }
  g.strokeStyle = 'rgba(93,61,34,0.18)';
  g.lineWidth = 2;
  for (let i = 0; i <= 4; i += 1) {
    g.beginPath();
    g.moveTo(i * 64, 0);
    g.lineTo(i * 64, 256);
    g.moveTo(0, i * 64);
    g.lineTo(256, i * 64);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3.7, 3);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function spriteTeks(lebar: number, tinggi: number, skala: number): { sprite: THREE.Sprite; c: CanvasRenderingContext2D; tekstur: THREE.CanvasTexture } {
  const [cv, c] = kanvas(lebar, tinggi);
  const tekstur = new THREE.CanvasTexture(cv);
  tekstur.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tekstur, depthTest: false, transparent: true }));
  sprite.scale.set((lebar / tinggi) * skala, skala, 1);
  sprite.renderOrder = 20;
  return { sprite, c, tekstur };
}

/* ------------------------------------------------------------------ */
/* Tokoh berjalan                                                       */
/* ------------------------------------------------------------------ */

class Tokoh {
  readonly grup = new THREE.Group();
  readonly tangan = new THREE.Group();
  private tubuh = new THREE.Group();
  private kaki: Array<{ paha: THREE.Group; lutut: THREE.Group; sisi: number }> = [];
  private lengan: Array<{ bahu: THREE.Group; sisi: number }> = [];
  private jalur: V3[] = [];
  private arahAkhir: number | null = null;
  private selesai: (() => void) | null = null;
  private fase = Math.random() * 6;
  private nilaiDuduk = 0;
  private sudutTuju = 0;
  kecepatan = 1.8;
  duduk = false;
  kerja = 0;
  membawa = false;
  gembira = 0;
  tunda = 0;
  cemas = false;
  /** Sedang santai bermain HP: kedua tangan memegang ponsel di depan dada. */
  mainHp = false;
  readonly payung = new THREE.Group();
  private hp: THREE.Group | null = null;
  private layarHp: THREE.MeshStandardMaterial | null = null;

  constructor(g: GayaTokoh) {
    const bBaju = bahan(g.baju);
    const bCelana = bahan(g.celana);
    const bKulit = bahan(g.kulit, { roughness: 0.7 });
    const bSepatu = bahan(0x2a2420);

    for (const sisi of [-1, 1]) {
      const paha = new THREE.Group();
      paha.position.set(sisi * 0.1, 0.56, 0);
      const pahaM = kotak(0.14, 0.29, 0.16, bCelana);
      pahaM.position.y = -0.135;
      const lutut = new THREE.Group();
      lutut.position.y = -0.27;
      const betis = kotak(0.12, 0.25, 0.13, bCelana);
      betis.position.y = -0.12;
      const sepatu = kotak(0.13, 0.07, 0.22, bSepatu);
      sepatu.position.set(0, -0.255, 0.04);
      lutut.add(betis, sepatu);
      paha.add(pahaM, lutut);
      this.tubuh.add(paha);
      this.kaki.push({ paha, lutut, sisi });
    }

    const badan = bayang(new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.3, 4, 10), bBaju));
    badan.position.y = 0.85;
    badan.scale.z = 0.75;
    this.tubuh.add(badan);
    if (g.celemek !== undefined) {
      const celemek = kotak(0.3, 0.38, 0.03, g.celemek);
      celemek.position.set(0, 0.78, 0.16);
      this.tubuh.add(celemek);
    }

    for (const sisi of [-1, 1]) {
      const bahu = new THREE.Group();
      bahu.position.set(sisi * 0.26, 1.04, 0);
      const lengan = bayang(new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.28, 3, 8), bBaju));
      lengan.position.y = -0.18;
      const telapak = bola(0.065, bKulit, 8);
      telapak.position.y = -0.38;
      bahu.add(lengan, telapak);
      this.tubuh.add(bahu);
      this.lengan.push({ bahu, sisi });
    }

    if (g.hijab !== undefined) {
      const kerudung = bola(0.19, g.hijab, 14);
      kerudung.position.y = 1.3;
      const jubah = silinder(0.13, 0.27, 0.24, g.hijab, 14);
      jubah.position.y = 1.1;
      const wajah = bola(0.14, bKulit, 12);
      wajah.scale.set(0.95, 1.05, 0.55);
      wajah.position.set(0, 1.28, 0.125);
      this.tubuh.add(kerudung, jubah, wajah);
    } else {
      const kepala = bola(0.17, bKulit, 14);
      kepala.position.y = 1.3;
      const rambut = bayang(
        new THREE.Mesh(new THREE.SphereGeometry(0.182, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), bahan(g.rambut)),
      );
      rambut.position.set(0, 1.31, -0.015);
      this.tubuh.add(kepala, rambut);
      if (g.rambutPanjang) {
        const belakang = kotak(0.3, 0.3, 0.1, bahan(g.rambut));
        belakang.position.set(0, 1.2, -0.13);
        this.tubuh.add(belakang);
      }
    }
    if (g.topi !== undefined) {
      const topi = silinder(0.18, 0.19, 0.1, g.topi, 14);
      topi.position.y = 1.45;
      const lidah = kotak(0.22, 0.025, 0.14, g.topi);
      lidah.position.set(0, 1.41, 0.2);
      this.tubuh.add(topi, lidah);
    }
    const bMata = bahan(0x1a1a1a);
    for (const sisi of [-1, 1]) {
      const mata = bola(0.022, bMata, 6);
      mata.castShadow = false;
      mata.position.set(sisi * 0.06, g.hijab !== undefined ? 1.31 : 1.33, g.hijab !== undefined ? 0.2 : 0.158);
      this.tubuh.add(mata);
    }

    this.tangan.position.set(0, 0.74, 0.3);
    this.tubuh.add(this.tangan);
    const kain = new THREE.Mesh(
      new THREE.ConeGeometry(0.62, 0.32, 10, 1, true),
      bahan(pilih(PALET_BAJU, Math.floor(g.baju / 7)), { side: THREE.DoubleSide }),
    );
    kain.position.y = 1.95;
    kain.castShadow = true;
    const tongkat = kotak(0.03, 0.75, 0.03, 0x2a2420);
    tongkat.position.set(0.1, 1.55, 0.05);
    this.payung.add(kain, tongkat);
    this.payung.visible = false;
    this.tubuh.add(this.payung);
    this.grup.add(this.tubuh);
    this.grup.scale.setScalar(1.05);
  }

  taruh(p: V3, arah: number): void {
    this.grup.position.set(p.x, 0, p.z);
    this.grup.rotation.y = arah;
    this.sudutTuju = arah;
    this.jalur = [];
    this.arahAkhir = arah;
  }

  jalan(titik: V3[], arahAkhir: number | null, selesai?: () => void): void {
    this.jalur = titik.map((p) => p.clone());
    this.arahAkhir = arahAkhir;
    this.selesai = selesai ?? null;
    this.duduk = false;
    if (titik.length === 0 && selesai) {
      this.selesai = null;
      selesai();
    }
  }

  get bergerak(): boolean {
    return this.jalur.length > 0;
  }

  update(dt: number, t: number): void {
    let gerak = false;
    if (this.tunda > 0) {
      this.tunda -= dt;
    } else if (this.jalur.length > 0) {
      const tuju = this.jalur[0];
      const dx = tuju.x - this.grup.position.x;
      const dz = tuju.z - this.grup.position.z;
      const d = Math.hypot(dx, dz);
      const s = this.kecepatan * dt;
      if (d <= s) {
        this.grup.position.x = tuju.x;
        this.grup.position.z = tuju.z;
        this.jalur.shift();
        if (this.jalur.length === 0 && this.selesai) {
          const f = this.selesai;
          this.selesai = null;
          f();
        }
      } else {
        this.grup.position.x += (dx / d) * s;
        this.grup.position.z += (dz / d) * s;
        this.sudutTuju = Math.atan2(dx, dz);
        gerak = true;
      }
    }
    if (!gerak && this.jalur.length === 0 && this.arahAkhir !== null) this.sudutTuju = this.arahAkhir;
    this.grup.rotation.y = sudutLerp(this.grup.rotation.y, this.sudutTuju, 1 - Math.exp(-dt * 10));

    this.nilaiDuduk += ((this.duduk && !gerak ? 1 : 0) - this.nilaiDuduk) * Math.min(1, dt * 6);
    const nd = this.nilaiDuduk;
    if (gerak) this.fase += dt * this.kecepatan * 5.4;
    const ayun = gerak ? Math.sin(this.fase) : 0;

    for (const k of this.kaki) {
      const jalanRot = ayun * 0.6 * k.sisi;
      const lututJalan = gerak ? Math.max(0, Math.sin(this.fase + (k.sisi > 0 ? 0 : Math.PI))) * 0.6 : 0;
      k.paha.rotation.x = THREE.MathUtils.lerp(jalanRot, -Math.PI / 2, nd);
      k.lutut.rotation.x = THREE.MathUtils.lerp(lututJalan, Math.PI / 2, nd);
    }

    let loncat = 0;
    if (this.gembira > 0) {
      this.gembira -= dt;
      loncat = Math.abs(Math.sin(t * 9)) * 0.14;
    }
    if (this.kerja > 0) this.kerja -= dt;
    const ketuk = this.cemas && !gerak && nd < 0.5 ? Math.abs(Math.sin(t * 7)) * 0.02 : 0;
    this.tubuh.position.y = (gerak ? Math.abs(Math.sin(this.fase)) * 0.05 : 0) - nd * 0.13 + loncat + ketuk;
    this.tubuh.scale.y = 1 + Math.sin(t * 2 + this.fase) * 0.008;

    const pegangHp = this.mainHp && this.gembira <= 0 && !this.membawa && this.kerja <= 0 && nd < 0.5;
    if (pegangHp && !this.hp) this.buatHp();
    if (this.hp && this.layarHp) {
      this.hp.visible = pegangHp;
      // Layar berkedip pelan seperti sedang menggulir media sosial.
      this.layarHp.emissiveIntensity = 0.7 + Math.sin(t * 3.1 + this.fase) * 0.15 + (Math.sin(t * 17) > 0.96 ? 0.3 : 0);
    }
    for (const l of this.lengan) {
      let r: number;
      if (this.gembira > 0) r = -2.7 + Math.sin(t * 9 + l.sisi) * 0.25;
      else if (this.membawa) r = -1.05;
      else if (this.kerja > 0) r = -1.15 + Math.sin(t * 11 + l.sisi * 1.6) * 0.4;
      else if (pegangHp) r = -1.3 + (l.sisi > 0 ? Math.max(0, Math.sin(t * 13)) * 0.06 : 0);
      else if (gerak) r = -ayun * 0.55 * l.sisi;
      else r = Math.sin(t * 1.4 + this.fase) * 0.04 - nd * 0.5;
      l.bahu.rotation.x = sudutLerp(l.bahu.rotation.x, r, 1 - Math.exp(-dt * 14));
      l.bahu.rotation.z = l.sisi * (this.gembira > 0 ? 0.35 : pegangHp ? -0.32 : 0.06);
    }
  }

  private buatHp(): void {
    this.hp = new THREE.Group();
    const badan = kotak(0.11, 0.18, 0.02, 0x1d1f24);
    this.layarHp = bahan(0x9fd3ff, { emissive: 0x6fb8ff, emissiveIntensity: 0.8, roughness: 0.3 });
    const layar = kotak(0.092, 0.15, 0.006, this.layarHp);
    layar.position.z = 0.012;
    this.hp.add(badan, layar);
    this.hp.position.set(0, 0.98, 0.33);
    this.hp.rotation.x = -0.95;
    this.tubuh.add(this.hp);
  }
}

/* ------------------------------------------------------------------ */
/* Entitas                                                              */
/* ------------------------------------------------------------------ */

type Peran = 'loket' | 'kursi';

interface Pelanggan {
  id: number;
  tokoh: Tokoh;
  tas: THREE.Group;
  lipat: THREE.Group;
  gelembung: THREE.Sprite;
  kunciGelembung: string;
  peran: Peran | null;
  slot: number;
  pergi: boolean;
  hapus: boolean;
  /** Sedang mampir ke loket menyerahkan cucian (pesanan sudah diterima kasir saat ia datang). */
  mampir: boolean;
  titikLoket: V3;
  tibaLoket: number;
  nama: string;
}

interface DataMesin {
  id: number;
  jenis: JenisMesin;
  grup: THREE.Group;
  tubuh: THREE.Group;
  drum: THREE.Group;
  pintu: THREE.Group | null;
  air: THREE.Mesh | null;
  dalam: THREE.MeshStandardMaterial | null;
  kainDrum: THREE.MeshStandardMaterial;
  kainDrumMesh: THREE.Object3D[];
  setrika: THREE.Group | null;
  lampu: THREE.MeshStandardMaterial;
  layar: THREE.MeshStandardMaterial;
  bahanBadan: Array<{ m: THREE.MeshStandardMaterial; e: number }>;
  label: ReturnType<typeof spriteTeks>;
  kunciLabel: string;
  sibuk: boolean;
  rusak: boolean;
  pesananId: number | null;
  level: number;
  muncul: number;
  pantul: number;
  timerPartikel: number;
  sorot: number;
  posisi: V3;
}

interface Keranjang {
  id: number;
  grup: THREE.Group;
  wadah: THREE.Group;
  lipat: THREE.Group;
  dari: V3;
  ke: V3;
  t: number;
  slotRak: number;
  tunda: number;
}

interface Pekerja {
  tokoh: Tokoh;
  rumah: V3;
  arahRumah: number;
  tugas: Array<{ titik: V3; arah: number; durasi: number; bawa?: number }>;
  paket: THREE.Mesh;
  bahanPaket: THREE.MeshStandardMaterial;
  peran: PeranStaf | null;
  lelah: boolean;
  bangku: THREE.Group;
  diRumah: boolean;
}

interface Partikel {
  m: THREE.Mesh;
  bahan: THREE.MeshBasicMaterial;
  v: V3;
  umur: number;
  maks: number;
  ukuran: number;
  tumbuh: number;
  gravitasi: number;
  opasitas: number;
}

interface TeksMelayang {
  sprite: THREE.Sprite;
  umur: number;
}

type JenisPartikel = 'gelembung' | 'uap' | 'asap' | 'kilau' | 'koin';

const GAYA_PARTIKEL: Record<JenisPartikel, { warna: number; opasitas: number; ukuran: [number, number]; umur: number; tumbuh: number; gravitasi: number }> = {
  gelembung: { warna: 0xe6f6ff, opasitas: 0.75, ukuran: [0.03, 0.06], umur: 1.0, tumbuh: 0.3, gravitasi: -0.2 },
  uap: { warna: 0xffffff, opasitas: 0.45, ukuran: [0.06, 0.1], umur: 1.6, tumbuh: 1.8, gravitasi: -0.15 },
  asap: { warna: 0x4d4a47, opasitas: 0.55, ukuran: [0.1, 0.16], umur: 2.2, tumbuh: 1.6, gravitasi: -0.1 },
  kilau: { warna: 0xffd34d, opasitas: 1, ukuran: [0.04, 0.07], umur: 0.9, tumbuh: -0.6, gravitasi: 4 },
  koin: { warna: 0xf0b429, opasitas: 1, ukuran: [0.06, 0.08], umur: 1.1, tumbuh: 0, gravitasi: 6 },
};

/* ------------------------------------------------------------------ */
/* Panggung                                                             */
/* ------------------------------------------------------------------ */

export class Panggung {
  private wadah: HTMLElement;
  private opsi: Opsi;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private kamera: THREE.OrthographicCamera;
  private kontrol: OrbitControls;
  private jam = new THREE.Clock();
  private bingkai = 0;
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private turun: { x: number; y: number } | null = null;
  private perluHover = false;
  private hover: { jenis: 'mesin' | 'pesanan'; id: number } | null = null;
  private cincin: THREE.Mesh;

  private mesin = new Map<number, DataMesin>();
  private pelanggan = new Map<number, Pelanggan>();
  private keranjang = new Map<number, Keranjang>();
  private pemilik: Pekerja;
  /** Semua staf sudah ada: pemilik berkeliling sambil main HP. */
  private santai = false;
  private titikSantai = -1;
  private stafList: Pekerja[] = [];
  private bahanDinding = bahan(WARNA.dinding);
  private kucing: { grup: THREE.Group; ekor: THREE.Mesh; tuju: V3; tunggu: number } | null = null;
  private lokasi = '';
  private kurirList: Pekerja[] = [];
  private kasir: Pekerja | null = null;
  private antarLama = new Map<number, { warna: number; harga: number; nama: string }>();
  private ulasanBaru = new Map<string, number>();
  private jumlahUlasan = -1;
  private suara = suara;
  private cuaca: Cuaca = 'cerah';
  private padam = false;
  private nilaiHujan = 0;
  private hujan!: THREE.LineSegments;
  private posHujan!: Float32Array;
  private dekorasi = new Map<string, THREE.Group>();
  /** Hiasan musiman: lebaran (Ramadan sampai mudik) dan agustusan. */
  private musiman = new Map<string, THREE.Group>();
  private natal: THREE.Group | null = null;
  /** Lampu berkedip sampai menit simulasi ini. */
  private kedipSampai = 0;
  /** Kru TV reality show. */
  private kruTv: THREE.Group | null = null;
  /** Kendali langsung pemilik dengan joystick atau keyboard. */
  private kendali = false;
  private masukan = { x: 0, z: 0 };
  /** Cucian melayang di stasiun orbit. */
  private melayang: THREE.Object3D[] = [];
  /** Rak jemur di teras depan, kain tampil saat ada cucian. */
  private rakJemur: Array<{ grup: THREE.Group; kain: THREE.Group }> = [];
  private layarTv: THREE.MeshStandardMaterial | null = null;
  private timerAc = 0;
  private pintuTerbuka = false;
  private partikel: Partikel[] = [];
  private teks: TeksMelayang[] = [];
  private geoPartikel = new THREE.SphereGeometry(1, 8, 6);
  private pertama = true;
  private statusLama = new Map<number, string>();
  private pernahDatang = new Set<number>();

  private hemi: THREE.HemisphereLight;
  private matahari: THREE.DirectionalLight;
  private lampu: THREE.PointLight[] = [];
  private kapLampu: THREE.MeshStandardMaterial;
  private kacaJendela: THREE.MeshStandardMaterial[] = [];
  private jarumJam: THREE.Group;
  private jarumMenit: THREE.Group;
  private daunPintu: THREE.Group;
  private kipas: THREE.Group;
  private jemuran: THREE.Object3D[] = [];
  private tanaman: THREE.Object3D[] = [];
  private papanMesh: THREE.Mesh;
  private papanKanvas: [HTMLCanvasElement, CanvasRenderingContext2D];
  private papanTekstur: THREE.CanvasTexture;
  private namaLaundry = '';
  private menitSim = 0;
  private waktuUpdate = performance.now();
  private fokus: { target: V3; zoom: number } | null = null;
  private tinggiPandang = 9;

  constructor(wadah: HTMLElement, opsi: Opsi) {
    this.wadah = wadah;
    this.opsi = opsi;
    this.scene.background = new THREE.Color(0xeae4d5);
    this.scene.fog = null;

    const w = Math.max(1, wadah.clientWidth);
    const h = Math.max(1, wadah.clientHeight);
    this.kamera = new THREE.OrthographicCamera(-8, 8, 6, -6, 0.1, 200);
    this.kamera.position.set(13, 12.5, 16);
    this.sesuaikan(w, h);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    wadah.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.touchAction = 'none';

    this.kontrol = new OrbitControls(this.kamera, this.renderer.domElement);
    this.kontrol.target.set(0.2, 0.6, 0.4);
    this.kontrol.enableDamping = true;
    this.kontrol.dampingFactor = 0.08;
    this.kontrol.enablePan = true;
    this.kontrol.screenSpacePanning = false;
    this.kontrol.minPolarAngle = 0.45;
    this.kontrol.maxPolarAngle = 1.3;
    this.kontrol.minAzimuthAngle = -0.35;
    this.kontrol.maxAzimuthAngle = 1.45;
    this.kontrol.minZoom = 0.75;
    this.kontrol.maxZoom = 3.2;
    this.kontrol.addEventListener('start', () => {
      this.fokus = null;
    });
    this.kontrol.update();

    this.hemi = new THREE.HemisphereLight(0xffffff, 0xbfae90, 1.4);
    this.scene.add(this.hemi);
    this.matahari = new THREE.DirectionalLight(0xffffff, 1.7);
    this.matahari.position.set(9, 15, 8);
    this.matahari.castShadow = true;
    this.matahari.shadow.mapSize.set(1024, 1024);
    const sc = this.matahari.shadow.camera;
    sc.left = -12;
    sc.right = 12;
    sc.top = 12;
    sc.bottom = -12;
    sc.near = 1;
    sc.far = 50;
    this.matahari.shadow.bias = -0.0008;
    this.matahari.shadow.normalBias = 0.02;
    this.scene.add(this.matahari, this.matahari.target);

    this.kapLampu = bahan(0xf6d38a, { emissive: 0xffc46b, emissiveIntensity: 0 });
    this.jarumJam = new THREE.Group();
    this.jarumMenit = new THREE.Group();
    this.daunPintu = new THREE.Group();
    this.kipas = new THREE.Group();
    this.papanKanvas = kanvas(512, 128);
    this.papanTekstur = new THREE.CanvasTexture(this.papanKanvas[0]);
    this.papanTekstur.colorSpace = THREE.SRGBColorSpace;
    this.papanMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 1.05),
      new THREE.MeshStandardMaterial({ map: this.papanTekstur, roughness: 0.9 }),
    );
    this.bangunRuangan();
    this.bangunHujan();
    this.bangunDekorasi();
    this.bangunMusiman();

    this.cincin = new THREE.Mesh(
      new THREE.RingGeometry(0.8, 0.95, 40),
      new THREE.MeshBasicMaterial({ color: 0xffc94d, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }),
    );
    this.cincin.rotation.x = -Math.PI / 2;
    this.cincin.position.y = 0.025;
    this.cincin.visible = false;
    this.scene.add(this.cincin);

    this.pemilik = this.buatPekerja(
      this.opsi.gayaPemilik ?? { baju: 0xf3e4c5, celana: 0x3b4a6b, kulit: KULIT[1], rambut: RAMBUT[0], celemek: WARNA.navy },
      RUMAH_PEMILIK,
      0,
    );
    this.pemilik.tokoh.taruh(RUMAH_PEMILIK, 0);
    if (this.opsi.kucing) this.buatKucing();

    const el = this.renderer.domElement;
    el.addEventListener('pointerdown', this.mulaiKlik);
    el.addEventListener('pointerup', this.selesaiKlik);
    el.addEventListener('pointermove', this.gerakPointer);
    el.addEventListener('pointerleave', this.keluarPointer);
    el.addEventListener('dblclick', this.klikGanda);
    window.addEventListener('resize', this.ukur);
    this.pengamat = new ResizeObserver(() => this.ukur());
    this.pengamat.observe(wadah);
    this.animasi();
  }

  private pengamat: ResizeObserver;

  /* ---------------- kamera ---------------- */

  private sesuaikan(w: number, h: number): void {
    const aspek = w / h;
    this.tinggiPandang = Math.max(10, (aspek < 1 ? 12.5 : 17.5) / aspek);
    const t = this.tinggiPandang;
    this.kamera.left = (-t * aspek) / 2;
    this.kamera.right = (t * aspek) / 2;
    this.kamera.top = t / 2;
    this.kamera.bottom = -t / 2;
    this.kamera.updateProjectionMatrix();
  }

  private ukur = (): void => {
    const w = Math.max(1, this.wadah.clientWidth);
    const h = Math.max(1, this.wadah.clientHeight);
    this.sesuaikan(w, h);
    this.renderer.setSize(w, h);
  };

  resetKamera(): void {
    this.fokus = { target: v(0.2, 0.4, 0.6), zoom: 1 };
    const arah = new THREE.Vector3(13, 12.5, 16).sub(new THREE.Vector3(0.2, 0.6, 0.4)).normalize();
    const jarak = this.kamera.position.distanceTo(this.kontrol.target);
    this.kamera.position.copy(this.kontrol.target).addScaledVector(arah, jarak);
  }

  sorotMesin(id: number): void {
    const d = this.mesin.get(id);
    if (!d) return;
    this.fokus = { target: d.grup.position.clone().setY(0.9), zoom: 2.1 };
  }

  /* ---------------- ruangan ---------------- */

  private tambah<T extends THREE.Object3D>(m: T, x: number, y: number, z: number): T {
    m.position.set(x, y, z);
    this.scene.add(m);
    return m;
  }

  private bangunRuangan(): void {
    const t = this.tambah.bind(this);

    // Lantai berpetak dan alas luar.
    const lantai = new THREE.Mesh(
      new THREE.BoxGeometry(14.8, 0.2, 12.2),
      new THREE.MeshStandardMaterial({
        map: teksturLantai(this.opsi.gaya?.lantai ?? (this.opsi.mewah ? (this.opsi.mewah === 3 ? 0x9aa3ad : this.opsi.mewah === 2 ? 0xf2e6c9 : 0xeeece6) : null)),
        roughness: this.opsi.mewah ? 0.25 : 0.75,
        metalness: this.opsi.mewah ? 0.1 : 0,
      }),
    );
    lantai.receiveShadow = true;
    t(lantai, 0.3, -0.1, 0.95);
    const trotoar = kotak(5, 0.16, 1.6, 0xb9b2a5);
    trotoar.castShadow = false;
    t(trotoar, -9.6, -0.1, KORIDOR);

    // Dinding belakang dan kiri, dengan pintu masuk di dinding kiri. Satu bahan supaya warnanya bisa ganti per cabang.
    t(kotak(14.8, 3.3, 0.2, this.bahanDinding), 0.3, 1.65, -5.2);
    const lis = this.opsi.mewah ? bahan(0xc9a227, { metalness: 0.7, roughness: 0.3 }) : WARNA.navy;
    t(kotak(14.8, 0.32, 0.24, lis), 0.3, 0.16, -5.2);
    t(kotak(14.8, 0.1, 0.26, WARNA.kayuGelap), 0.3, 3.3, -5.2);
    const ujungPintu = KORIDOR - 0.65;
    const panjangA = ujungPintu - -5.3;
    t(kotak(0.2, 3.3, panjangA, this.bahanDinding), -7.1, 1.65, -5.3 + panjangA / 2);
    t(kotak(0.24, 0.32, panjangA, lis), -7.1, 0.16, -5.3 + panjangA / 2);
    if (this.opsi.mewah === 3) this.bangunOrbit();
    else if (this.opsi.mewah) this.bangunMewah();
    const awalB = KORIDOR + 0.65;
    const panjangB = 7.05 - awalB;
    t(kotak(0.2, 3.3, panjangB, this.bahanDinding), -7.1, 1.65, awalB + panjangB / 2);
    t(kotak(0.2, 1.0, 1.3, this.bahanDinding), -7.1, 2.8, KORIDOR);
    t(kotak(0.28, 0.12, 1.5, WARNA.kayuGelap), -7.1, 2.28, KORIDOR);
    t(kotak(0.28, 2.3, 0.1, WARNA.kayuGelap), -7.1, 1.15, ujungPintu);
    t(kotak(0.28, 2.3, 0.1, WARNA.kayuGelap), -7.1, 1.15, awalB);
    this.daunPintu.position.set(-7.1, 0, awalB - 0.05);
    const daun = kotak(0.08, 2.2, 1.2, WARNA.kayu);
    daun.position.set(0, 1.1, -0.6);
    const kacaPintu = kotak(0.1, 0.9, 0.7, bahan(WARNA.kaca, { roughness: 0.2, transparent: true, opacity: 0.7 }));
    kacaPintu.position.set(0, 1.45, -0.6);
    const gagang = bola(0.05, 0xd8b45a, 8);
    gagang.position.set(0.08, 1.05, -1.05);
    this.daunPintu.add(daun, kacaPintu, gagang);
    this.scene.add(this.daunPintu);
    const keset = kotak(1.0, 0.03, 1.2, 0x8a4b3c);
    keset.castShadow = false;
    t(keset, -6.45, 0.015, KORIDOR);

    // Papan nama laundry.
    t(kotak(4.5, 1.25, 0.08, WARNA.kayuGelap), -3.3, 2.55, -5.07);
    t(this.papanMesh, -3.3, 2.55, -5.02);
    this.gambarPapan('Laundry Kita');

    // Jendela belakang yang warna langitnya mengikuti jam.
    for (const jx of [1.5, 4.9]) {
      t(kotak(2.3, 1.5, 0.1, WARNA.kayuGelap), jx, 2.1, -5.08);
      const kaca = bahan(0x9fd3ec, { roughness: 0.15, emissive: 0x9fd3ec, emissiveIntensity: 0.35 });
      this.kacaJendela.push(kaca);
      t(kotak(2.05, 1.27, 0.06, kaca), jx, 2.1, -5.03);
      t(kotak(0.06, 1.27, 0.1, WARNA.kayuGelap), jx, 2.1, -5.0);
      t(kotak(2.05, 0.06, 0.1, WARNA.kayuGelap), jx, 2.1, -5.0);
      t(kotak(2.5, 0.08, 0.3, WARNA.kayuGelap), jx, 1.32, -4.96);
      const pot = silinder(0.13, 0.1, 0.2, WARNA.bata, 10);
      t(pot, jx + 0.7, 1.46, -4.96);
      const daunPot = bola(0.17, WARNA.hijau, 10);
      daunPot.scale.set(1, 1.3, 1);
      t(daunPot, jx + 0.7, 1.7, -4.96);
      this.tanaman.push(daunPot);
    }

    // Jam dinding dengan jarum yang mengikuti jam permainan.
    const jamDinding = new THREE.Group();
    const muka = silinder(0.42, 0.42, 0.06, WARNA.putih, 28);
    muka.rotation.x = Math.PI / 2;
    const bingkaiJam = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.045, 8, 32), bahan(WARNA.navy));
    jamDinding.add(muka, bingkaiJam);
    for (let i = 0; i < 12; i += 1) {
      const tanda = kotak(0.03, i % 3 === 0 ? 0.1 : 0.06, 0.02, 0x222222);
      const a = (i / 12) * Math.PI * 2;
      tanda.position.set(Math.sin(a) * 0.34, Math.cos(a) * 0.34, 0.04);
      tanda.rotation.z = -a;
      jamDinding.add(tanda);
    }
    const jJam = kotak(0.05, 0.22, 0.02, 0x222222);
    jJam.position.y = 0.1;
    this.jarumJam.add(jJam);
    this.jarumJam.position.z = 0.05;
    const jMenit = kotak(0.035, 0.32, 0.02, WARNA.bata);
    jMenit.position.y = 0.15;
    this.jarumMenit.add(jMenit);
    this.jarumMenit.position.z = 0.065;
    jamDinding.add(this.jarumJam, this.jarumMenit);
    t(jamDinding, 6.75, 2.3, -5.05);

    // Rak deterjen dan kipas di dinding kiri.
    t(kotak(0.4, 0.06, 1.8, WARNA.kayu), -6.85, 1.9, -3.6);
    t(kotak(0.4, 0.06, 1.8, WARNA.kayu), -6.85, 2.5, -3.6);
    const warnaBotol = [WARNA.bata, WARNA.navy, 0x2f8f8a, WARNA.krim, 0xd9a53b, 0x8a4b7a];
    for (let i = 0; i < 6; i += 1) {
      const botol = kotak(0.2, 0.32, 0.2, warnaBotol[i]);
      t(botol, -6.82, 2.09 + (i >= 3 ? 0.6 : 0), -4.2 + (i % 3) * 0.55);
      t(kotak(0.08, 0.08, 0.08, WARNA.kayuGelap), -6.82, 2.29 + (i >= 3 ? 0.6 : 0), -4.2 + (i % 3) * 0.55);
    }
    const kipasBadan = new THREE.Group();
    const cincinKipas = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 8, 28), bahan(WARNA.krim));
    cincinKipas.rotation.y = Math.PI / 2;
    kipasBadan.add(cincinKipas);
    const poros = kotak(0.22, 0.12, 0.12, WARNA.besi);
    poros.position.x = -0.1;
    kipasBadan.add(poros);
    for (let i = 0; i < 3; i += 1) {
      const bilah = kotak(0.03, 0.36, 0.14, WARNA.navy);
      bilah.position.y = 0.18;
      const p = new THREE.Group();
      p.rotation.x = (i / 3) * Math.PI * 2;
      p.add(bilah);
      this.kipas.add(p);
    }
    kipasBadan.add(this.kipas);
    t(kipasBadan, -6.82, 2.65, 1.2);

    // Jemuran baju yang bergoyang tertiup kipas.
    t(kotak(0.06, 2.0, 0.06, WARNA.besi), -6.7, 1.0, 1.95);
    t(kotak(0.06, 2.0, 0.06, WARNA.besi), -6.7, 1.0, 3.95);
    t(kotak(0.06, 0.06, 2.06, WARNA.besi), -6.7, 1.98, 2.95);
    const warnaGantung = [WARNA.navy, WARNA.krim, WARNA.bata, 0x2f8f8a, 0xd9a53b];
    for (let i = 0; i < 5; i += 1) {
      const g = new THREE.Group();
      const baju = kotak(0.05, 0.7 + (i % 2) * 0.15, 0.32, warnaGantung[i]);
      baju.position.y = -0.4 - (i % 2) * 0.07;
      g.add(baju);
      t(g, -6.7, 1.95, 2.2 + i * 0.4);
      this.jemuran.push(g);
    }

    // Bangku tunggu pelanggan di depan.
    t(kotak(6.6, 0.1, 0.55, WARNA.kayu), -2.55, 0.38, 4.72);
    t(kotak(6.6, 0.5, 0.08, WARNA.kayu), -2.55, 0.72, 4.42);
    for (const bx of [-5.6, -2.55, 0.5]) {
      t(kotak(0.1, 0.36, 0.5, WARNA.kayuGelap), bx, 0.18, 4.72);
    }
    const potBesar = silinder(0.3, 0.22, 0.5, WARNA.bata, 12);
    t(potBesar, -6.4, 0.25, 4.6);
    const semak = bola(0.42, WARNA.hijau, 12);
    semak.scale.set(1, 1.4, 1);
    t(semak, -6.4, 0.95, 4.6);
    this.tanaman.push(semak);
    const mejaKecil = kotak(0.6, 0.06, 0.6, WARNA.kayuGelap);
    t(mejaKecil, 1.25, 0.5, 4.75);
    t(kotak(0.08, 0.48, 0.08, WARNA.besi), 1.25, 0.25, 4.75);
    t(kotak(0.36, 0.04, 0.28, 0xd9a53b), 1.25, 0.55, 4.75);

    // Rak antrean keranjang di kanan belakang.
    t(kotak(0.85, 0.08, 5.4, WARNA.kayu), 5.5, 0.84, -1.4);
    t(kotak(0.85, 0.06, 5.4, WARNA.kayuGelap), 5.5, 0.3, -1.4);
    for (const rz of [-4.0, -1.4, 1.2]) {
      for (const rx of [5.13, 5.87]) t(kotak(0.07, 0.84, 0.07, WARNA.besi), rx, 0.42, rz);
    }
    const papanRak = spriteTeks(256, 64, 0.32);
    this.gambarLabelSederhana(papanRak.c, 'Antrean', '#1e3a5f');
    papanRak.tekstur.needsUpdate = true;
    t(papanRak.sprite, 5.5, 1.85, -4.15);

    // Loket kasir.
    t(kotak(2.7, 1.05, 0.7, WARNA.kayu), 5.6, 0.525, 3.3);
    t(kotak(2.9, 0.08, 0.85, WARNA.kayuGelap), 5.6, 1.09, 3.3);
    t(kotak(2.7, 0.18, 0.05, WARNA.navy), 5.6, 0.85, 3.67);
    const kasir = new THREE.Group();
    const kasirBadan = kotak(0.5, 0.25, 0.4, WARNA.besi);
    kasirBadan.position.y = 0.125;
    const kasirLayar = kotak(0.36, 0.22, 0.04, bahan(0x2f8f8a, { emissive: 0x2f8f8a, emissiveIntensity: 0.6 }));
    kasirLayar.position.set(0, 0.38, -0.05);
    kasirLayar.rotation.x = -0.35;
    kasir.add(kasirBadan, kasirLayar);
    t(kasir, 6.6, 1.13, 3.2);
    const lonceng = bayang(new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), bahan(0xd8b45a, { metalness: 0.6, roughness: 0.3 })));
    t(lonceng, 4.5, 1.13, 3.4);
    const papanLoket = spriteTeks(256, 64, 0.32);
    this.gambarLabelSederhana(papanLoket.c, 'Loket', '#b4593c');
    papanLoket.tekstur.needsUpdate = true;
    t(papanLoket.sprite, 5.6, 2.25, 3.3);

    // Lampu dinding yang menyala sore hari, ditambah cahaya ruangan tanpa kap supaya tidak menutupi mesin.
    for (const [lx, lz, kiri] of [[-5.2, -5.05, false], [-1.4, -5.05, false], [3.2, -5.05, false], [-7.0, -1.5, true], [-7.0, 3.0, true]] as const) {
      const sconce = new THREE.Group();
      const dudukan = kotak(0.22, 0.3, 0.06, WARNA.kayuGelap);
      const kap = silinder(0.12, 0.2, 0.26, WARNA.bata, 14);
      kap.position.set(0, 0.12, 0.16);
      const bohlam = bola(0.08, this.kapLampu, 10);
      bohlam.castShadow = false;
      bohlam.position.set(0, 0.02, 0.16);
      sconce.add(dudukan, kap, bohlam);
      if (kiri) sconce.rotation.y = Math.PI / 2;
      t(sconce, lx, 2.85, lz);
    }
    for (const [lx, lz] of [[-3.6, -1.6], [0.6, -1.6], [-2.4, 3.6], [5.4, 1.4]] as const) {
      const cahaya = new THREE.PointLight(0xffc98a, 0, 10, 1.3);
      t(cahaya, lx, 3.2, lz);
      this.lampu.push(cahaya);
    }

    // Meja paket siap antar di belakang loket.
    t(kotak(0.6, 0.08, 1.3, WARNA.kayu), 7.05, 0.84, 2.05);
    for (const mz of [1.5, 2.6]) t(kotak(0.5, 0.8, 0.06, WARNA.kayuGelap), 7.05, 0.4, mz);
    const papanAntar = spriteTeks(256, 64, 0.32);
    this.gambarLabelSederhana(papanAntar.c, 'Siap antar', '#8a3f26');
    papanAntar.tekstur.needsUpdate = true;
    t(papanAntar.sprite, 7.05, 1.75, 2.05);

    // Troli cucian dan tempat sampah sebagai pelengkap.
    const troli = new THREE.Group();
    const keranjangTroli = kotak(0.8, 0.5, 0.55, bahan(0xb9c4cc, { metalness: 0.4, roughness: 0.4 }));
    keranjangTroli.position.y = 0.45;
    const isiTroli = kotak(0.7, 0.1, 0.45, 0x8fb7c4);
    isiTroli.position.y = 0.72;
    troli.add(keranjangTroli, isiTroli);
    for (const [ox, oz] of [[-0.32, -0.2], [0.32, -0.2], [-0.32, 0.2], [0.32, 0.2]]) {
      const roda = silinder(0.06, 0.06, 0.04, 0x222222, 10);
      roda.rotation.z = Math.PI / 2;
      roda.position.set(ox, 0.07, oz);
      troli.add(roda);
    }
    troli.rotation.y = 0.3;
    t(troli, 6.6, 0, 0.0);
  }

  private bangunHujan(): void {
    const jumlah = 520;
    this.posHujan = new Float32Array(jumlah * 6);
    let i = 0;
    while (i < jumlah) {
      const x = -14 + Math.random() * 26;
      const z = -9 + Math.random() * 21;
      // Ruangan beratap, jadi hujan hanya di luar.
      if (x > -7.4 && x < 7.9 && z > -5.5 && z < 7.2) continue;
      const y = Math.random() * 9;
      this.posHujan.set([x, y + 0.35, z, x - 0.04, y, z + 0.03], i * 6);
      i += 1;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.posHujan, 3));
    this.hujan = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xc6dcef, transparent: true, opacity: 0 }));
    this.hujan.visible = false;
    this.hujan.frustumCulled = false;
    this.scene.add(this.hujan);
  }

  private bangunMusiman(): void {
    const lebaran = new THREE.Group();
    const agustus = new THREE.Group();
    // Tali hiasan di sepanjang dinding belakang dan kiri.
    const titik: Array<[number, number, number]> = [];
    for (let x = -6.8; x <= 7.4; x += 0.55) titik.push([x, 3.05 - Math.abs(Math.sin((x + 6.8) * 1.1)) * 0.18, -5.0]);
    for (let z = -4.7; z <= 6.6; z += 0.55) if (Math.abs(z - KORIDOR) > 0.9) titik.push([-6.9, 3.05 - Math.abs(Math.sin(z * 1.1)) * 0.18, z]);
    const tali = kotak(14.2, 0.015, 0.015, 0x3a3a3a);
    tali.position.set(0.3, 3.08, -5.0);
    const tali2 = kotak(0.015, 0.015, 11.6, 0x3a3a3a);
    tali2.position.set(-6.9, 3.08, 0.95);
    agustus.add(tali.clone(), tali2.clone());
    lebaran.add(tali, tali2);
    const bentukBendera = new THREE.Shape();
    bentukBendera.moveTo(-0.17, 0);
    bentukBendera.lineTo(0.17, 0);
    bentukBendera.lineTo(0, -0.34);
    const geoBendera = new THREE.ShapeGeometry(bentukBendera);
    const merah = bahan(0xd0202a, { side: THREE.DoubleSide });
    const putih = bahan(0xf6f6f2, { side: THREE.DoubleSide });
    const hijau = bahan(0x2f8a3a, { roughness: 0.8 });
    const kuning = bahan(0xe8c25a, { roughness: 0.8 });
    titik.forEach(([x, y, z], i) => {
      const b = new THREE.Mesh(geoBendera, i % 2 === 0 ? merah : putih);
      b.position.set(x, y, z + (z === -5.0 ? 0.04 : 0));
      if (x === -6.9) {
        b.rotation.y = Math.PI / 2;
        b.position.x += 0.04;
      }
      agustus.add(b);
      if (i % 2 === 0) {
        // Ketupat anyaman hijau-kuning menggantung.
        const k = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), i % 4 === 0 ? hijau : kuning);
        k.scale.set(1, 1.25, 0.7);
        k.rotation.y = Math.PI / 4;
        k.position.set(x, y - 0.24, z + (z === -5.0 ? 0.1 : 0));
        if (x === -6.9) k.position.x += 0.1;
        lebaran.add(k);
      } else {
        // Lampion kecil yang menyala.
        const l = bola(0.08, bahan(0xffd27a, { emissive: 0xffb347, emissiveIntensity: 0.9 }), 10);
        l.castShadow = false;
        l.position.set(x, y - 0.12, z + (z === -5.0 ? 0.1 : 0));
        if (x === -6.9) l.position.x += 0.1;
        lebaran.add(l);
      }
    });
    // Tiang bendera merah putih di depan pintu.
    const tiang = silinder(0.035, 0.035, 3.4, 0xdedede, 8);
    tiang.position.set(-8.6, 1.7, KORIDOR - 1.4);
    const atas = kotak(0.02, 0.35, 0.8, merah);
    atas.position.set(-8.6, 3.12, KORIDOR - 0.98);
    const bawah = kotak(0.02, 0.35, 0.8, putih);
    bawah.position.set(-8.6, 2.77, KORIDOR - 0.98);
    agustus.add(tiang, atas, bawah);
    // Tulisan ucapan di atas pintu.
    for (const [g, teks, warna] of [[lebaran, 'Mohon maaf lahir batin', '#2f6b3a'], [agustus, 'Dirgahayu RI', '#b0141c']] as const) {
      const papan = spriteTeks(512, 96, 0.5);
      this.gambarLabelSederhana(papan.c, teks, warna);
      papan.tekstur.needsUpdate = true;
      papan.sprite.position.set(5.4, 2.95, -4.85);
      g.add(papan.sprite);
    }
    // Natal: pohon cemara berhias, kado, lampu warna-warni, dan ucapan.
    const natal = new THREE.Group();
    const warnaLampu = [0xff4d4d, 0x4dd2ff, 0xffd24d, 0x6dff7a, 0xff7ad9];
    titik.forEach(([x, y, z], i) => {
      const w = warnaLampu[i % warnaLampu.length];
      const l = bola(0.06, bahan(w, { emissive: w, emissiveIntensity: 1.2 }), 8);
      l.castShadow = false;
      l.position.set(x + (x === -6.9 ? 0.08 : 0), y - 0.06, z + (z === -5.0 ? 0.08 : 0));
      l.userData.kedip = i;
      natal.add(l);
    });
    natal.add(tali.clone(), tali2.clone());
    const pohon = new THREE.Group();
    const daun = bahan(0x2f6b3a, { roughness: 0.85 });
    for (const [r, h, y] of [[0.75, 0.9, 0.75], [0.6, 0.8, 1.25], [0.42, 0.7, 1.7]] as const) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 12), daun);
      c.position.y = y;
      c.castShadow = true;
      pohon.add(c);
    }
    const batang = silinder(0.08, 0.1, 0.35, 0x6b4a2e, 8);
    batang.position.y = 0.18;
    const pot = silinder(0.28, 0.22, 0.3, 0xb0302a, 12);
    pot.position.y = 0.15;
    const bintang = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), bahan(0xffd24d, { emissive: 0xffb300, emissiveIntensity: 1 }));
    bintang.position.y = 2.12;
    bintang.userData.putar = true;
    pohon.add(batang, pot, bintang);
    for (let i = 0; i < 16; i += 1) {
      const a = i * 2.4;
      const yy = 0.45 + (i / 16) * 1.3;
      const r = 0.72 - (i / 16) * 0.55;
      const w = warnaLampu[i % warnaLampu.length];
      const hiasan = bola(0.06, bahan(w, { emissive: w, emissiveIntensity: 0.8, roughness: 0.3 }), 8);
      hiasan.castShadow = false;
      hiasan.position.set(Math.cos(a) * r, yy, Math.sin(a) * r);
      hiasan.userData.kedip = i;
      pohon.add(hiasan);
    }
    for (const [x, z, w, s] of [[0.55, 0.3, 0xd23b3b, 0.28], [-0.45, 0.45, 0x3b6fd2, 0.22], [0.15, 0.6, 0xe8c25a, 0.2]] as const) {
      const kado = kotak(s, s, s, w);
      kado.position.set(x, s / 2, z);
      const pita = kotak(s + 0.01, s + 0.01, 0.04, 0xfdf6e3);
      pita.position.copy(kado.position);
      pohon.add(kado, pita);
    }
    pohon.position.set(3.2, 0, -4.25);
    natal.add(pohon);
    const ucapan = spriteTeks(512, 96, 0.5);
    this.gambarLabelSederhana(ucapan.c, 'Selamat Natal', '#a3242b');
    ucapan.tekstur.needsUpdate = true;
    ucapan.sprite.position.set(3.2, 2.95, -4.85);
    natal.add(ucapan.sprite);
    this.natal = natal;

    // Imlek: lampion merah bergantung dan ucapan.
    const imlek = new THREE.Group();
    titik.forEach(([x, y, z], i) => {
      if (i % 2) return;
      const lampion = new THREE.Group();
      const badan = bola(0.13, bahan(0xd4222a, { emissive: 0x8a0f14, emissiveIntensity: 0.6 }), 12);
      badan.scale.set(1, 0.85, 1);
      const tutup = silinder(0.07, 0.07, 0.04, 0xe8c25a, 10);
      tutup.position.y = 0.12;
      const bawah = silinder(0.07, 0.07, 0.04, 0xe8c25a, 10);
      bawah.position.y = -0.12;
      const rumbai = kotak(0.02, 0.14, 0.02, 0xe8c25a);
      rumbai.position.y = -0.21;
      lampion.add(badan, tutup, bawah, rumbai);
      lampion.position.set(x + (x === -6.9 ? 0.12 : 0), y - 0.28, z + (z === -5.0 ? 0.14 : 0));
      imlek.add(lampion);
    });
    imlek.add(tali.clone(), tali2.clone());
    // Halloween: labu bercahaya di sudut dan ambang jendela.
    const halloween = new THREE.Group();
    for (const [x, y, z, s] of [[-6.4, 0, 6.4, 1.3], [6.8, 0, -4.4, 1], [1.5, 1.45, -4.9, 0.6], [4.9, 1.45, -4.9, 0.6], [-6.4, 0, -4.4, 1]] as const) {
      const labu = new THREE.Group();
      const isi = bola(0.28 * s, bahan(0xe8771a, { emissive: 0xa04000, emissiveIntensity: 0.35 }), 14);
      isi.scale.set(1.2, 0.85, 1.2);
      isi.position.y = 0.24 * s;
      const tangkai = kotak(0.05 * s, 0.12 * s, 0.05 * s, 0x4f7a3c);
      tangkai.position.y = 0.46 * s;
      labu.add(isi, tangkai);
      labu.position.set(x, y, z);
      halloween.add(labu);
    }
    titik.forEach(([x, y, z], i) => {
      if (i % 3) return;
      const kelelawar = kotak(0.3, 0.02, 0.1, 0x221d19);
      kelelawar.position.set(x, y - 0.35, z + (z === -5.0 ? 0.15 : 0));
      kelelawar.userData.kepak = i;
      halloween.add(kelelawar);
    });
    // Tahun Baru: balon emas dan perak.
    const tahunBaru = new THREE.Group();
    for (const [x, z] of [[-6.5, 6.2], [6.8, -4.5], [-6.5, -4.5]] as const) {
      for (let i = 0; i < 5; i += 1) {
        const w = [0xe8c25a, 0xc9ced6, 0xd4222a, 0x3d6aa8, 0xe8c25a][i];
        const balon = bola(0.18, bahan(w, { metalness: 0.5, roughness: 0.25 }), 12);
        balon.scale.set(1, 1.2, 1);
        balon.position.set(x + Math.cos(i * 1.3) * 0.25, 1.9 + (i % 3) * 0.25, z + Math.sin(i * 1.3) * 0.25);
        balon.userData.ayun = i;
        const benang = kotak(0.01, 1.6, 0.01, 0xdddddd);
        benang.position.set(balon.position.x, 0.9 + (i % 3) * 0.12, balon.position.z);
        tahunBaru.add(balon, benang);
      }
    }
    for (const [g, teks, warna] of [[imlek, 'Gong Xi Fa Cai', '#c2141c'], [halloween, 'Selamat Halloween', '#d0601a'], [tahunBaru, 'Selamat Tahun Baru', '#1e3a5f']] as const) {
      const papan = spriteTeks(512, 96, 0.5);
      this.gambarLabelSederhana(papan.c, teks, warna);
      papan.tekstur.needsUpdate = true;
      // Tahun Baru bisa bersamaan dengan Natal, jadi ucapannya sedikit di bawah ucapan Natal.
      papan.sprite.position.set(3.2, g === tahunBaru ? 2.45 : 2.95, -4.85);
      g.add(papan.sprite);
    }
    for (const [id, g] of [['lebaran', lebaran], ['agustus', agustus], ['natal', natal], ['imlek', imlek], ['halloween', halloween], ['tahun-baru', tahunBaru]] as const) {
      g.visible = false;
      this.musiman.set(id, g);
      this.scene.add(g);
    }
  }

  /** Kru TV: kamerawan, lampu sorot, dan papan "REC" saat reality show. */
  private sinkronKruTv(aktif: boolean): void {
    if (aktif && !this.kruTv) {
      const g = new THREE.Group();
      const kru = new Tokoh({ baju: 0x222222, celana: 0x2a2d33, kulit: KULIT[2], rambut: RAMBUT[0] });
      kru.taruh(v(-2.2, 3.6), -Math.PI * 0.75);
      const kamera = kotak(0.5, 0.32, 0.3, 0x2a2a2a);
      kamera.position.set(0.1, 1.55, 0.25);
      const lensa = silinder(0.08, 0.1, 0.2, 0x111111, 10);
      lensa.rotation.x = Math.PI / 2;
      lensa.position.set(0.1, 1.55, 0.48);
      kru.grup.add(kamera, lensa);
      const lampu = new THREE.Group();
      const tiang = silinder(0.03, 0.03, 2, 0x444444, 6);
      tiang.position.y = 1;
      const kotakLampu = kotak(0.45, 0.35, 0.25, bahan(0xfff6d8, { emissive: 0xfff0c0, emissiveIntensity: 1 }));
      kotakLampu.position.y = 2.05;
      lampu.add(tiang, kotakLampu);
      lampu.position.set(-3.2, 0, 2.6);
      lampu.rotation.y = -0.6;
      const rec = spriteTeks(512, 96, 0.45);
      this.gambarLabelSederhana(rec.c, '● REC  Juragan Laundry', '#c0392b');
      rec.tekstur.needsUpdate = true;
      rec.sprite.position.set(-2.2, 2.6, 3.6);
      g.add(kru.grup, lampu, rec.sprite);
      this.scene.add(g);
      this.kruTv = g;
    }
    if (this.kruTv) this.kruTv.visible = aktif;
  }

  /** Stasiun orbit: dinding logam gelap, jendela Bumi, bintang, dan cucian melayang. */
  private bangunOrbit(): void {
    const jendela = new THREE.Group();
    const bingkai = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.12, 12, 40), bahan(0xb9c4cc, { metalness: 0.8, roughness: 0.3 }));
    const kaca = new THREE.Mesh(new THREE.CircleGeometry(1.12, 40), new THREE.MeshBasicMaterial({ color: 0x050a1a }));
    kaca.position.z = -0.02;
    const bumi = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 18), new THREE.MeshStandardMaterial({ color: 0x2f6fcf, emissive: 0x123a7a, emissiveIntensity: 0.6, roughness: 0.6 }));
    bumi.position.set(0.3, -0.25, -0.35);
    const daratan = new THREE.Mesh(new THREE.SphereGeometry(0.56, 12, 8, 0, 1.6, 0.6, 1), new THREE.MeshStandardMaterial({ color: 0x4f9a4a, emissive: 0x1f4a1a, emissiveIntensity: 0.5 }));
    daratan.position.copy(bumi.position);
    jendela.add(kaca, bumi, daratan, bingkai);
    for (let i = 0; i < 30; i += 1) {
      const a = (i * 2.39) % (Math.PI * 2);
      const r = 0.2 + ((i * 0.37) % 0.85);
      const bintang = new THREE.Mesh(new THREE.SphereGeometry(0.015, 4, 4), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      bintang.position.set(Math.cos(a) * r, Math.sin(a) * r, -0.01);
      jendela.add(bintang);
    }
    jendela.position.set(-0.6, 2.0, -5.08);
    this.scene.add(jendela);
    // Lampu strip biru di sepanjang lantai, khas stasiun antariksa.
    const strip = bahan(0x6fd3ff, { emissive: 0x3fb3ff, emissiveIntensity: 1.2 });
    this.tambah(kotak(14.6, 0.04, 0.05, strip), 0.3, 0.35, -5.05);
    this.tambah(kotak(0.05, 0.04, 11.8, strip), -6.95, 0.35, 0.95);
    // Cucian melayang tanpa gravitasi.
    [0xd65a4a, 0x3d6aa8, 0xf3efe3, 0xe0a83c, 0x2f8f8a, 0x8a4b7a].forEach((w, i) => {
      const baju = kotak(0.45, 0.5, 0.04, w);
      baju.position.set(-4 + i * 1.6, 0, -2 + (i % 3) * 1.6);
      baju.userData.dasarY = 2.1 + (i % 2) * 0.4;
      baju.userData.fase = i * 1.3;
      baju.castShadow = false;
      this.scene.add(baju);
      this.melayang.push(baju);
    });
  }

  /** Mode main langsung: pemilik digerakkan pemain, staf lain tetap otomatis. */
  setKendali(nyala: boolean): void {
    this.kendali = nyala;
    const t = this.pemilik.tokoh;
    this.pemilik.tugas = [];
    t.mainHp = false;
    t.duduk = false;
    t.tunda = 0;
    t.jalan([], null);
    if (!nyala) this.pemilik.diRumah = false;
  }

  /** Arah gerak dari joystick atau keyboard, -1..1 di layar (x ke kanan, y ke atas). */
  setMasukan(x: number, y: number): void {
    // Kamera menghadap diagonal: putar masukan layar ke bidang lantai.
    const a = Math.atan2(this.kamera.position.x - this.kontrol.target.x, this.kamera.position.z - this.kontrol.target.z);
    const maju = -y;
    this.masukan.x = x * Math.cos(a) + maju * Math.sin(a);
    this.masukan.z = -x * Math.sin(a) + maju * Math.cos(a);
  }

  private gerakKendali(dt: number): void {
    const t = this.pemilik.tokoh;
    const { x, z } = this.masukan;
    const p = t.grup.position;
    if (Math.hypot(x, z) < 0.15) {
      if (t.bergerak) t.jalan([], null);
      return;
    }
    const tuju = v(
      THREE.MathUtils.clamp(p.x + x * 0.6, -6.6, 7.2),
      THREE.MathUtils.clamp(p.z + z * 0.6, -4.6, 6.8),
    );
    t.kecepatan = 3;
    t.jalan([tuju], null);
    // Kamera mengikuti pemilik dengan lembut.
    const geser = p.clone().setY(this.kontrol.target.y).sub(this.kontrol.target).multiplyScalar(Math.min(1, dt * 2));
    this.kontrol.target.add(geser);
    this.kamera.position.add(geser);
    void dt;
  }

  /** Aksi di dekat pemilik: mesin, keranjang, atau pelanggan terdekat dalam jangkauan. */
  aksiTerdekat(): boolean {
    const p = this.pemilik.tokoh.grup.position;
    let terbaik: { jenis: 'mesin' | 'pesanan'; id: number; jarak: number } | null = null;
    const pos = new THREE.Vector3();
    for (const [id, d] of this.mesin) {
      d.tubuh.getWorldPosition(pos);
      const j = Math.hypot(pos.x - p.x, pos.z - p.z);
      if (j < 1.8 && (!terbaik || j < terbaik.jarak)) terbaik = { jenis: 'mesin', id, jarak: j };
    }
    for (const [id, c] of this.pelanggan) {
      if (c.pergi) continue;
      const q = c.tokoh.grup.position;
      const j = Math.hypot(q.x - p.x, q.z - p.z);
      if (j < 1.6 && (!terbaik || j < terbaik.jarak)) terbaik = { jenis: 'pesanan', id, jarak: j };
    }
    for (const [id, k] of this.keranjang) {
      const q = k.grup.position;
      const j = Math.hypot(q.x - p.x, q.z - p.z);
      if (j < 1.4 && (!terbaik || j < terbaik.jarak)) terbaik = { jenis: 'pesanan', id, jarak: j };
    }
    if (!terbaik) return false;
    if (terbaik.jenis === 'mesin') {
      const d = this.mesin.get(terbaik.id);
      if (d) d.pantul = Math.max(d.pantul, 0.5);
      this.opsi.onPilihMesin(terbaik.id);
    } else {
      this.opsi.onPilihPesanan?.(terbaik.id);
    }
    return true;
  }

  /** Cabang di kota mewah: lampu gantung emas, karpet merah, dan pot emas. */
  private bangunMewah(): void {
    const emas = bahan(0xd4af37, { metalness: 0.8, roughness: 0.25 });
    const kristal = bahan(0xfff6d8, { emissive: 0xffe4a0, emissiveIntensity: 0.8, transparent: true, opacity: 0.9 });
    for (const [x, z] of [[-2.5, 0.5], [3, 0.5]] as const) {
      const g = new THREE.Group();
      const tali = silinder(0.02, 0.02, 0.6, emas, 6);
      tali.position.y = 0.3;
      const cincin = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.04, 8, 24), emas);
      cincin.rotation.x = Math.PI / 2;
      g.add(tali, cincin);
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        const lampu = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.22, 6), kristal);
        lampu.rotation.x = Math.PI;
        lampu.position.set(Math.cos(a) * 0.45, -0.12, Math.sin(a) * 0.45);
        g.add(lampu);
      }
      const inti = bola(0.12, kristal, 10);
      inti.position.y = -0.15;
      g.add(inti);
      g.position.set(x, 3.0, z);
      this.scene.add(g);
    }
    const karpet = kotak(5.2, 0.02, 1.3, bahan(this.opsi.mewah === 2 ? 0x8a1622 : 0xa3242b, { roughness: 0.9 }));
    karpet.castShadow = false;
    karpet.position.set(-4.4, 0.02, KORIDOR);
    const tepiKarpet = kotak(5.2, 0.021, 1.42, emas);
    tepiKarpet.castShadow = false;
    tepiKarpet.position.set(-4.4, 0.015, KORIDOR);
    this.scene.add(tepiKarpet, karpet);
    for (const [x, z] of [[-6.5, 4.6], [-6.5, 6.8], [6.8, -4.6]] as const) {
      const pot = silinder(0.24, 0.18, 0.45, emas, 12);
      pot.position.set(x, 0.22, z);
      const daun = bola(0.36, bahan(0x3f8a3a), 10);
      daun.scale.set(1, 1.4, 1);
      daun.position.set(x, 0.85, z);
      this.scene.add(pot, daun);
    }
  }

  private sinkronJemuran(sim: SimulasiState): void {
    const rak = sim.jemuran ?? [];
    while (this.rakJemur.length < rak.length) {
      const i = this.rakJemur.length;
      const g = new THREE.Group();
      const besi = bahan(0xb9c4cc, { metalness: 0.5, roughness: 0.4 });
      for (const x of [-0.6, 0.6]) {
        const kaki = silinder(0.03, 0.03, 1.4, besi, 6);
        kaki.position.set(x, 0.7, 0);
        g.add(kaki);
      }
      const palang = silinder(0.025, 0.025, 1.3, besi, 6);
      palang.rotation.z = Math.PI / 2;
      palang.position.y = 1.38;
      g.add(palang);
      const kain = new THREE.Group();
      [0xd65a4a, 0x3d6aa8, 0xf3efe3, 0xe0a83c].forEach((w, k) => {
        const baju = kotak(0.26, 0.55, 0.02, w);
        baju.position.set(-0.45 + k * 0.3, 1.08, 0);
        kain.add(baju);
      });
      g.add(kain);
      g.position.set(-5.4 + i * 1.6, 0, 6.5);
      this.scene.add(g);
      this.rakJemur.push({ grup: g, kain });
    }
    this.rakJemur.forEach((r, i) => {
      r.grup.visible = i < rak.length;
      r.kain.visible = i < rak.length && rak[i].pesananId !== null;
    });
  }

  private bangunDekorasi(): void {
    const daftar = (id: string, g: THREE.Group) => {
      g.visible = false;
      this.dekorasi.set(id, g);
      this.scene.add(g);
    };
    // Tanaman hias tambahan.
    const tanaman = new THREE.Group();
    for (const [x, z, s] of [[2.25, 4.7, 1], [7.25, 6.45, 1.2], [-1.0, -4.75, 0.9]] as const) {
      const pot = silinder(0.2 * s, 0.15 * s, 0.36 * s, 0xc96f4a, 12);
      pot.position.set(x, 0.18 * s, z);
      const daun = bola(0.32 * s, 0x4f8a4a, 10);
      daun.scale.set(1, 1.35, 1);
      daun.position.set(x, 0.62 * s, z);
      const bunga = bola(0.08 * s, 0xe46b8a, 8);
      bunga.position.set(x + 0.12, 0.9 * s, z + 0.12);
      tanaman.add(pot, daun, bunga);
      this.tanaman.push(daun);
    }
    daftar('tanaman', tanaman);
    // Bantal empuk di bangku tunggu.
    const kursi = new THREE.Group();
    const warnaBantal = [0xc0533a, 0x3d6f9e, 0xd9a53b, 0x6b8f4e, 0x8a4b7a, 0x2f8f8a];
    KURSI.forEach((k, i) => {
      const alas = kotak(0.9, 0.08, 0.48, warnaBantal[i]);
      alas.position.set(k.x, 0.47, 4.74);
      const sandaran = kotak(0.85, 0.36, 0.08, warnaBantal[i]);
      sandaran.position.set(k.x, 0.72, 4.5);
      kursi.add(alas, sandaran);
    });
    daftar('kursi', kursi);
    // TV di dinding kiri.
    const tv = new THREE.Group();
    const bingkai = kotak(0.08, 0.8, 1.35, 0x1d1d1f);
    this.layarTv = bahan(0x111111, { emissive: 0x4f8fd6, emissiveIntensity: 0.55, roughness: 0.3 });
    const layar = kotak(0.02, 0.66, 1.2, this.layarTv);
    layar.position.x = 0.05;
    tv.add(bingkai, layar);
    tv.position.set(-6.94, 2.25, -1.0);
    daftar('tv', tv);
    // AC di dinding belakang.
    const ac = new THREE.Group();
    const badanAc = kotak(1.15, 0.36, 0.28, 0xf4f4f0);
    const kisi = kotak(0.95, 0.05, 0.02, 0xb9c4cc);
    kisi.position.set(0, -0.1, 0.15);
    const lampuAc = bola(0.025, bahan(0x3fae6a, { emissive: 0x3fae6a, emissiveIntensity: 1 }), 6);
    lampuAc.position.set(0.45, 0.08, 0.15);
    ac.add(badanAc, kisi, lampuAc);
    ac.position.set(-0.3, 2.85, -4.95);
    daftar('ac', ac);
  }

  private gambarLabelSederhana(c: CanvasRenderingContext2D, teks: string, warna: string): void {
    const w = c.canvas.width;
    const h = c.canvas.height;
    c.clearRect(0, 0, w, h);
    c.fillStyle = warna;
    persegiBulat(c, 4, 4, w - 8, h - 8, 18);
    c.fill();
    c.fillStyle = '#fffdf8';
    c.font = 'bold 34px system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(teks, w / 2, h / 2 + 2);
  }

  private gambarPapan(nama: string): void {
    if (nama === this.namaLaundry) return;
    this.namaLaundry = nama;
    const [cv, c] = this.papanKanvas;
    c.fillStyle = '#1e3a5f';
    c.fillRect(0, 0, cv.width, cv.height);
    c.strokeStyle = '#d8b45a';
    c.lineWidth = 6;
    c.strokeRect(10, 10, cv.width - 20, cv.height - 20);
    c.fillStyle = '#f3e4c5';
    let ukuran = 60;
    c.font = `bold ${ukuran}px Georgia, serif`;
    while (c.measureText(nama).width > cv.width - 60 && ukuran > 24) {
      ukuran -= 4;
      c.font = `bold ${ukuran}px Georgia, serif`;
    }
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(nama, cv.width / 2, cv.height / 2 + 4);
    this.papanTekstur.needsUpdate = true;
  }

  /* ---------------- mesin ---------------- */

  private posisiMesin(jenis: JenisMesin, urutan: number): V3 {
    return v(-5.4 + urutan * 2.4, BARIS_Z[jenis]);
  }

  private titikBerdiri(d: DataMesin): V3 {
    const p = d.grup.position;
    return v(p.x + (d.jenis === 'setrika' ? -0.2 : -0.15), p.z + (d.jenis === 'setrika' ? 0.85 : 1.1));
  }

  private buatMesin(m: Mesin, posisi: V3): DataMesin {
    const grup = new THREE.Group();
    grup.position.copy(posisi);
    const tubuh = new THREE.Group();
    grup.add(tubuh);
    const bahanBadan: DataMesin['bahanBadan'] = [];
    const daftar = (mat: THREE.MeshStandardMaterial) => {
      bahanBadan.push({ m: mat, e: mat.emissive.getHex() });
      return mat;
    };
    const lampu = bahan(0x3fae6a, { emissive: 0x3fae6a, emissiveIntensity: 0.8 });
    const layar = bahan(0x10202c, { emissive: 0x3fae6a, emissiveIntensity: 0.4 });
    const kainDrum = bahan(0x3d6f9e, { roughness: 0.9 });
    const kainDrumMesh: THREE.Object3D[] = [];
    let drum = new THREE.Group();
    let pintu: THREE.Group | null = null;
    let air: THREE.Mesh | null = null;
    let dalam: THREE.MeshStandardMaterial | null = null;
    let setrika: THREE.Group | null = null;

    if (m.jenis === 'setrika') {
      const bMeja = daftar(bahan(WARNA.krim));
      const meja = kotak(1.75, 0.07, 0.6, bMeja);
      meja.position.y = 0.92;
      const ujung = silinder(0.3, 0.3, 0.07, bMeja, 20);
      ujung.position.set(0.88, 0.92, 0);
      const bBesi = daftar(bahan(WARNA.besi, { metalness: 0.5, roughness: 0.5 }));
      for (const s of [-1, 1]) {
        const kaki = kotak(0.05, 1.15, 0.05, bBesi);
        kaki.position.set(s * 0.25, 0.46, 0);
        kaki.rotation.z = s * 0.55;
        tubuh.add(kaki);
      }
      const kain = kotak(0.85, 0.02, 0.48, kainDrum);
      kain.position.set(-0.15, 0.965, 0);
      kainDrumMesh.push(kain);
      setrika = new THREE.Group();
      const bSetrika = daftar(bahan(WARNA.navy, { roughness: 0.4, metalness: 0.2 }));
      const alas = kotak(0.34, 0.06, 0.2, bahan(0xc9ccd1, { metalness: 0.8, roughness: 0.25 }));
      alas.position.y = 0.03;
      const atas = kotak(0.3, 0.1, 0.17, bSetrika);
      atas.position.y = 0.11;
      const pegangan = kotak(0.22, 0.05, 0.06, WARNA.kayuGelap);
      pegangan.position.y = 0.23;
      const tiang = kotak(0.04, 0.08, 0.05, WARNA.kayuGelap);
      tiang.position.set(0.08, 0.18, 0);
      setrika.add(alas, atas, pegangan, tiang);
      setrika.position.set(0.25, 0.955, 0);
      // Tangki uap di samping meja, tempat lampu status.
      const tangki = silinder(0.2, 0.22, 0.6, daftar(bahan(WARNA.putih)), 16);
      tangki.position.set(-1.05, 0.3, -0.05);
      const tutup = silinder(0.21, 0.21, 0.08, daftar(bahan(WARNA.navy)), 16);
      tutup.position.set(-1.05, 0.63, -0.05);
      const bLampu = bola(0.06, lampu, 10);
      bLampu.castShadow = false;
      bLampu.position.set(-1.05, 0.72, -0.05);
      const layarM = kotak(0.16, 0.08, 0.02, layar);
      layarM.position.set(-1.05, 0.42, 0.18);
      tubuh.add(meja, ujung, kain, setrika, tangki, tutup, bLampu, layarM);
    } else {
      const kering = m.jenis === 'kering';
      const bBadan = daftar(bahan(kering ? 0xf7f4ee : WARNA.krim, { roughness: 0.55 }));
      const badan = kotak(1.6, 1.62, 1.25, bBadan);
      badan.position.y = 0.86;
      const alas = kotak(1.5, 0.08, 1.15, daftar(bahan(0x3a3835)));
      alas.position.y = 0.04;
      const panel = kotak(1.62, 0.24, 1.27, daftar(bahan(kering ? WARNA.bata : WARNA.navy, { roughness: 0.5 })));
      panel.position.y = 1.72;
      const layarM = kotak(0.4, 0.12, 0.02, layar);
      layarM.position.set(-0.25, 1.72, 0.64);
      const kenop = silinder(0.08, 0.08, 0.06, daftar(bahan(0xd8b45a, { metalness: 0.6, roughness: 0.3 })), 14);
      kenop.rotation.x = Math.PI / 2;
      kenop.position.set(0.4, 1.72, 0.65);
      const bLampu = bola(0.055, lampu, 10);
      bLampu.castShadow = false;
      bLampu.position.set(0.65, 1.72, 0.64);
      // Lubang drum yang gelap dan bisa menyala untuk pengering.
      dalam = bahan(0x1d2329, { emissive: 0xff7a2f, emissiveIntensity: 0, roughness: 0.6 });
      const lubang = new THREE.Mesh(new THREE.CircleGeometry(0.44, 28), dalam);
      lubang.position.set(-0.1, 0.82, 0.627);
      drum.position.set(-0.1, 0.82, 0.645);
      for (let k = 0; k < 3; k += 1) {
        const a = (k / 3) * Math.PI * 2;
        const gumpal = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), kainDrum);
        gumpal.scale.set(1.2, 0.85, 0.25);
        gumpal.position.set(Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0);
        drum.add(gumpal);
        kainDrumMesh.push(gumpal);
      }
      for (let k = 0; k < 3; k += 1) {
        const sirip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.02), bahan(0x9aa3a8));
        const a = (k / 3) * Math.PI * 2 + Math.PI / 3;
        sirip.position.set(Math.cos(a) * 0.38, Math.sin(a) * 0.38, 0);
        sirip.rotation.z = a + Math.PI / 2;
        drum.add(sirip);
      }
      if (!kering) {
        air = new THREE.Mesh(
          new THREE.CircleGeometry(0.43, 28, Math.PI * 1.08, Math.PI * 0.84),
          new THREE.MeshStandardMaterial({ color: 0x6fb8e0, transparent: true, opacity: 0.55, roughness: 0.1 }),
        );
        air.position.set(-0.1, 0.82, 0.66);
        air.visible = false;
      }
      // Pintu bundar berengsel di kiri.
      pintu = new THREE.Group();
      pintu.position.set(-0.6, 0.82, 0.66);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.065, 10, 32), daftar(bahan(0xc9ccd1, { metalness: 0.7, roughness: 0.3 })));
      ring.position.x = 0.5;
      ring.castShadow = true;
      const kaca = new THREE.Mesh(
        new THREE.CircleGeometry(0.44, 28),
        new THREE.MeshStandardMaterial({ color: 0xbfe0ee, transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.1 }),
      );
      kaca.position.set(0.5, 0, 0.02);
      const pegang = kotak(0.06, 0.18, 0.06, WARNA.besi);
      pegang.position.set(0.95, 0, 0.04);
      pintu.add(ring, kaca, pegang);
      tubuh.add(badan, alas, panel, layarM, kenop, bLampu, lubang, drum, pintu);
      if (air) tubuh.add(air);
      if (kering) {
        const ventilasi = kotak(0.5, 0.05, 0.3, 0x2a2826);
        ventilasi.position.set(0.3, 1.86, -0.3);
        tubuh.add(ventilasi);
      }
    }

    tubuh.traverse((o) => {
      o.userData.mesinId = m.id;
    });
    const label = spriteTeks(256, 84, 0.66);
    label.sprite.position.set(posisi.x, m.jenis === 'setrika' ? 1.85 : 2.35, posisi.z);
    this.scene.add(label.sprite);
    this.scene.add(grup);

    const d: DataMesin = {
      id: m.id,
      jenis: m.jenis,
      grup,
      tubuh,
      drum,
      pintu,
      air,
      dalam,
      kainDrum,
      kainDrumMesh,
      setrika,
      lampu,
      layar,
      bahanBadan,
      label,
      kunciLabel: '',
      sibuk: false,
      rusak: m.rusak,
      pesananId: m.pesananId,
      level: m.level,
      muncul: this.pertama ? 1 : 0,
      pantul: 0,
      timerPartikel: Math.random(),
      sorot: 0,
      posisi: posisi.clone(),
    };
    return d;
  }

  private gambarLabelMesin(d: DataMesin, m: Mesin, sim: SimulasiState): void {
    const sisa = m.selesaiMenit !== null ? Math.max(0, m.selesaiMenit - sim.menit) : 0;
    const total = m.selesaiMenit !== null && m.mulaiMenit !== null ? Math.max(1, m.selesaiMenit - m.mulaiMenit) : 1;
    const progres = m.mulaiMenit !== null ? Math.min(1, Math.max(0, (sim.menit - m.mulaiMenit) / total)) : 0;
    const nama = m.jenis === 'cuci' ? 'Cuci' : m.jenis === 'kering' ? 'Kering' : 'Setrika';
    const kondisi = kondisiMesin(m);
    const padam = this.padam;
    const kunci = `${nama}|${m.id}|${m.level}|${m.rusak}|${m.pesananId}|${sisa}|${kondisi < 40}|${padam}`;
    if (kunci === d.kunciLabel) return;
    d.kunciLabel = kunci;
    const c = d.label.c;
    const w = c.canvas.width;
    const h = c.canvas.height;
    c.clearRect(0, 0, w, h);
    const warna = m.rusak ? '#96262c' : padam ? '#5a5a66' : m.pesananId !== null ? '#1e3a5f' : kondisi < 40 ? '#a35a12' : '#1f6b3a';
    c.fillStyle = 'rgba(255,253,248,0.94)';
    persegiBulat(c, 3, 3, w - 6, h - 6, 16);
    c.fill();
    c.lineWidth = 4;
    c.strokeStyle = warna;
    c.stroke();
    c.fillStyle = warna;
    c.font = 'bold 30px system-ui, sans-serif';
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillText(`${nama} #${m.id}`, 16, 28);
    c.textAlign = 'right';
    c.font = 'bold 26px system-ui, sans-serif';
    c.fillText(`L${m.level}`, w - 16, 28);
    c.textAlign = 'left';
    c.font = 'bold 24px system-ui, sans-serif';
    if (m.rusak) {
      c.fillText('Rusak! Perbaiki', 16, 60);
    } else if (padam) {
      c.fillText('Listrik padam', 16, 60);
    } else if (m.pesananId !== null) {
      c.fillStyle = '#d9d0c1';
      persegiBulat(c, 16, 49, 130, 22, 11);
      c.fill();
      c.fillStyle = '#d9a53b';
      persegiBulat(c, 16, 49, Math.max(22, 130 * progres), 22, 11);
      c.fill();
      c.fillStyle = warna;
      c.textAlign = 'right';
      c.fillText(`${sisa} mnt`, w - 16, 60);
    } else {
      c.fillText(kondisi < 40 ? `Perlu servis · ${kondisi}%` : `Siap · ${m.kapasitas} kg`, 16, 60);
    }
    d.label.tekstur.needsUpdate = true;
  }

  private sinkronMesin(sim: SimulasiState): void {
    const ada = new Set(sim.mesin.map((m) => m.id));
    for (const [id, d] of this.mesin) {
      if (ada.has(id)) continue;
      this.scene.remove(d.grup, d.label.sprite);
      this.mesin.delete(id);
    }
    const tugasSelesai: DataMesin[] = [];
    const tugasMulai: DataMesin[] = [];
    const tugasPerbaiki: DataMesin[] = [];
    const hitung: Record<JenisMesin, number> = { cuci: 0, kering: 0, setrika: 0 };
    let bunyiMulai = false;
    for (const m of sim.mesin) {
      const urutan = hitung[m.jenis]++;
      const posisi = this.posisiMesin(m.jenis, urutan);
      let d = this.mesin.get(m.id);
      if (!d) {
        d = this.buatMesin(m, posisi);
        this.mesin.set(m.id, d);
        if (!this.pertama) {
          this.teksMelayang('Mesin baru!', posisi.clone().setY(2.4), '#1f6b3a');
          this.semburkan('kilau', posisi.clone().setY(1.2), 24);
        }
      }
      if (d.posisi.distanceTo(posisi) > 0.01) {
        d.posisi.copy(posisi);
        d.grup.position.copy(posisi);
        d.label.sprite.position.set(posisi.x, d.label.sprite.position.y, posisi.z);
      }
      const sibuk = m.pesananId !== null && !m.rusak;
      if (!this.pertama) {
        if (d.pesananId !== null && m.pesananId === null && !m.rusak) {
          d.pantul = 1;
          this.semburkan('kilau', posisi.clone().setY(1.6), 16);
          this.teksMelayang('Selesai', posisi.clone().setY(2.6), '#1f6b3a');
          this.suara.ting();
          tugasSelesai.push(d);
        }
        if (m.pesananId !== null && d.pesananId !== m.pesananId) {
          tugasMulai.push(d);
          if (!m.rusak && !bunyiMulai) {
            bunyiMulai = true;
            this.suara.mulaiMesin(m.jenis);
          }
        }
        if (!d.rusak && m.rusak) {
          d.pantul = 1;
          this.teksMelayang('Rusak!', posisi.clone().setY(2.6), '#96262c');
          this.suara.rusak();
          this.semburkan('asap', posisi.clone().setY(1.8), 10);
        }
        if (d.rusak && !m.rusak) {
          this.teksMelayang('Diperbaiki', posisi.clone().setY(2.6), '#1f6b3a');
          this.semburkan('kilau', posisi.clone().setY(1.4), 20);
          tugasPerbaiki.push(d);
        }
        if (m.level > d.level) {
          d.pantul = 1;
          this.teksMelayang(`Level ${m.level}`, posisi.clone().setY(2.6), '#b8862b');
          this.semburkan('kilau', posisi.clone().setY(1.4), 28);
        }
      }
      d.sibuk = sibuk;
      d.rusak = m.rusak;
      d.pesananId = m.pesananId;
      d.level = m.level;
      const p = m.pesananId !== null ? sim.pesanan.find((x) => x.id === m.pesananId) : undefined;
      if (p) d.kainDrum.color.setHex(warnaKain(p));
      for (const o of d.kainDrumMesh) o.visible = sibuk;
      const warna = m.rusak ? 0xc0392b : sibuk ? 0xd9a53b : 0x3fae6a;
      d.lampu.color.setHex(warna);
      d.lampu.emissive.setHex(warna);
      d.layar.emissive.setHex(warna);
      for (const b of d.bahanBadan) {
        b.e = m.rusak ? 0x3a0a0a : 0x000000;
      }
      this.gambarLabelMesin(d, m, sim);
    }

    if (this.pertama) return;
    for (const d of tugasSelesai) this.beriTugas(this.pilihPekerja(this.stafList), this.titikBerdiri(d), Math.PI, 1.0);
    for (const d of tugasMulai) this.beriTugas(this.pilihPekerja(this.stafList), this.titikBerdiri(d), Math.PI, 1.6);
    for (const d of tugasPerbaiki) this.beriTugas(this.pemilik, this.titikBerdiri(d), Math.PI, 2.2);
  }

  /* ---------------- pekerja ---------------- */

  private buatPekerja(gaya: GayaTokoh, rumah: V3, arah: number, peran: PeranStaf | null = null): Pekerja {
    const tokoh = new Tokoh(gaya);
    tokoh.kecepatan = 2.3;
    const bahanPaket = bahan(0xffffff, { roughness: 0.9 });
    const paket = kotak(0.42, 0.26, 0.3, bahanPaket);
    paket.visible = false;
    tokoh.tangan.add(paket);
    this.scene.add(tokoh.grup);
    const bangku = new THREE.Group();
    const dudukan = silinder(0.22, 0.22, 0.06, WARNA.kayu, 14);
    dudukan.position.y = 0.38;
    bangku.add(dudukan);
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * Math.PI * 2;
      const kaki = kotak(0.04, 0.38, 0.04, WARNA.kayuGelap);
      kaki.position.set(Math.cos(a) * 0.14, 0.19, Math.sin(a) * 0.14);
      bangku.add(kaki);
    }
    bangku.visible = false;
    this.scene.add(bangku);
    return { tokoh, rumah: rumah.clone(), arahRumah: arah, tugas: [], diRumah: true, paket, bahanPaket, peran, lelah: false, bangku };
  }

  private ruteStaf(dari: V3, ke: V3): V3[] {
    const titik: V3[] = [];
    if (Math.abs(dari.x - SPINE) > 0.05) titik.push(v(SPINE, dari.z));
    if (Math.abs(dari.z - ke.z) > 0.05) titik.push(v(SPINE, ke.z));
    titik.push(ke.clone());
    return titik;
  }

  private beriTugas(p: Pekerja, titik: V3, arah: number, durasi: number, bawa?: number): void {
    if (p.tugas.length > 8) p.tugas.shift();
    p.tugas.push({ titik, arah, durasi, bawa });
  }

  /** Pekerja mengambil paket di meja antar, lalu keluar pintu mengantarnya ke rumah pelanggan. */
  private kirimPaket(warna: number): void {
    const p = this.pilihPekerja(this.kurirList);
    this.beriTugas(p, AMBIL_PAKET.clone(), Math.PI / 2, 0.6);
    this.beriTugas(p, LUAR.clone(), -Math.PI / 2, 1.2, warna);
  }

  private updatePekerja(p: Pekerja): void {
    const t = p.tokoh;
    if (this.kendali && p === this.pemilik) return;
    // Ada tugas (misalnya memperbaiki mesin): berhenti main HP dan segera bergerak.
    if (p.tugas.length > 0 && t.mainHp && t.tunda > 0) t.tunda = 0;
    if (t.bergerak || t.kerja > 0 || t.tunda > 0) return;
    const tugas = p.tugas.shift();
    if (tugas) {
      p.diRumah = false;
      t.mainHp = false;
      const bawa = tugas.bawa !== undefined;
      if (bawa) p.bahanPaket.color.setHex(tugas.bawa!);
      p.paket.visible = bawa;
      t.membawa = bawa;
      t.jalan(this.ruteStaf(t.grup.position, tugas.titik), tugas.arah, () => {
        t.kerja = tugas.durasi;
        if (tugas.titik.distanceTo(LUAR) < 0.1) {
          // Paket sudah diserahkan di rumah pelanggan.
          p.paket.visible = false;
          t.membawa = false;
        }
      });
      return;
    }
    if (p === this.pemilik && this.santai) {
      this.jalanSantai(p);
      return;
    }
    if (!p.diRumah) {
      p.diRumah = true;
      t.mainHp = false;
      t.jalan(this.ruteStaf(t.grup.position, p.rumah), p.arahRumah);
      return;
    }
    // Staf yang lelah duduk di bangku kecil di tempat jaganya.
    const duduk = p.lelah && t.grup.position.distanceTo(p.rumah) < 0.05;
    if (duduk && !t.duduk) this.teksMelayang('Istirahat', p.rumah.clone().setY(2.1), '#a35a12');
    t.duduk = duduk;
    p.bangku.visible = duduk;
    p.bangku.position.set(p.rumah.x, 0, p.rumah.z - (Math.abs(p.arahRumah) < 0.1 ? 0.12 : 0));
  }

  /** Pemilik berjalan ke titik acak, lalu berdiri beberapa detik menatap HP sebelum pindah lagi. */
  private jalanSantai(p: Pekerja): void {
    const t = p.tokoh;
    p.diRumah = false;
    t.duduk = false;
    p.bangku.visible = false;
    if (!t.mainHp) {
      t.mainHp = true;
      this.teksMelayang('Santai main HP', t.grup.position.clone().setY(2.2), '#1e3a5f');
    }
    let i = Math.floor(Math.random() * TITIK_SANTAI.length);
    if (i === this.titikSantai) i = (i + 1) % TITIK_SANTAI.length;
    this.titikSantai = i;
    const tuju = TITIK_SANTAI[i].clone();
    tuju.x += (Math.random() - 0.5) * 0.6;
    const arah = Math.random() < 0.5 ? 0 : (Math.random() - 0.5) * 2.4;
    t.kecepatan = 1.3;
    const diLorong = Math.abs(t.grup.position.z - KORIDOR) < 0.1 && Math.abs(tuju.z - KORIDOR) < 0.1;
    t.jalan(diLorong ? [tuju] : this.ruteStaf(t.grup.position, tuju), arah, () => {
      t.kecepatan = 2.3;
      t.tunda = 3 + Math.random() * 5;
    });
  }

  private sinkronStaf(sim: SimulasiState): void {
    this.sinkronDaftar(this.stafList, sim.stafLaundry, 'laundry', (i) => ({
      gaya: { baju: this.opsi.gaya?.seragam ?? WARNA_STAF[i % WARNA_STAF.length], celana: 0x23262b, kulit: KULIT[(2 + i) % KULIT.length], rambut: RAMBUT[(2 + i) % RAMBUT.length], topi: this.opsi.gaya?.seragam ?? WARNA_STAF[i % WARNA_STAF.length], celemek: WARNA.krim },
      rumah: v(RUMAH_STAF.x, RUMAH_STAF.z - i * 1.05),
      arah: Math.PI / 2,
    }));
    this.sinkronDaftar(this.kurirList, sim.stafAntar, 'antar', (i) => ({
      gaya: { baju: i % 2 ? 0xc77d2e : 0xd9a53b, celana: 0x3b4a6b, kulit: KULIT[i % KULIT.length], rambut: RAMBUT[(1 + i) % RAMBUT.length], topi: WARNA.bata },
      rumah: v(RUMAH_KURIR.x + i * 0.7, RUMAH_KURIR.z),
      arah: 0,
    }));
    for (const p of [...this.stafList, ...this.kurirList, this.kasir]) {
      if (p?.peran) p.lelah = (sim.stafInfo?.[p.peran]?.energi ?? 100) < BATAS_LELAH;
    }
    const adaKasir = (sim.stafKasir ?? 0) > 0;
    this.santai = stafLengkap(sim);
    if (adaKasir && !this.kasir) {
      this.kasir = this.buatPekerja(
        { baju: 0x8a4b7a, celana: 0x2f3640, kulit: KULIT[1], rambut: RAMBUT[3], hijab: HIJAB[3], celemek: WARNA.krim },
        RUMAH_PEMILIK,
        0,
        'kasir',
      );
      if (this.pertama) this.kasir.tokoh.taruh(RUMAH_PEMILIK, 0);
      else this.masukLewatPintu(this.kasir);
    } else if (!adaKasir && this.kasir) {
      this.scene.remove(this.kasir.tokoh.grup);
      this.kasir = null;
    }
    // Bila kasir menjaga loket, pemilik pindah berjaga dekat rak antrean.
    const rumahPemilik = adaKasir ? RUMAH_PEMILIK_DENGAN_KASIR : RUMAH_PEMILIK;
    const arahPemilik = adaKasir ? -Math.PI / 2 : 0;
    if (this.pemilik.rumah.distanceTo(rumahPemilik) > 0.01) {
      this.pemilik.rumah.copy(rumahPemilik);
      this.pemilik.arahRumah = arahPemilik;
      if (this.pertama) this.pemilik.tokoh.taruh(rumahPemilik, arahPemilik);
      else this.pemilik.diRumah = false;
    }
  }

  /** Menyamakan jumlah tokoh staf dengan jumlah staf di simulasi. */
  private sinkronDaftar(
    daftar: Pekerja[],
    jumlah: number,
    peran: PeranStaf,
    bentuk: (i: number) => { gaya: GayaTokoh; rumah: V3; arah: number },
  ): void {
    while (daftar.length < jumlah) {
      const { gaya, rumah, arah } = bentuk(daftar.length);
      const p = this.buatPekerja(gaya, rumah, arah, peran);
      if (this.pertama) p.tokoh.taruh(rumah, arah);
      else this.masukLewatPintu(p);
      daftar.push(p);
    }
    while (daftar.length > jumlah) {
      const p = daftar.pop()!;
      this.scene.remove(p.tokoh.grup);
      this.scene.remove(p.bangku);
    }
  }

  /** Staf yang tugasnya paling sedikit, atau pemilik bila belum ada staf. */
  private pilihPekerja(daftar: Pekerja[]): Pekerja {
    if (daftar.length === 0) return this.pemilik;
    return daftar.reduce((a, b) => (b.tugas.length < a.tugas.length ? b : a));
  }

  private masukLewatPintu(p: Pekerja): void {
    p.tokoh.taruh(LUAR, Math.PI / 2);
    p.diRumah = true;
    p.tokoh.jalan([v(SPINE, KORIDOR), v(SPINE, p.rumah.z), p.rumah], p.arahRumah);
    this.teksMelayang('Staf baru!', v(-6, KORIDOR, 2.2), '#1f6b3a');
  }

  /* ---------------- pelanggan ---------------- */

  private gayaPelanggan(p: Pesanan): GayaTokoh {
    // Pelanggan tetap selalu tampil sama karena wujudnya diturunkan dari namanya.
    const h = p.langganan ? hash(hashTeks(p.nama)) : hash(p.id + 17);
    const berhijab = h % 3 === 0;
    return {
      baju: pilih(PALET_BAJU, h >>> 3),
      celana: pilih(PALET_CELANA, h >>> 7),
      kulit: pilih(KULIT, h >>> 11),
      rambut: pilih(RAMBUT, h >>> 13),
      hijab: berhijab ? pilih(HIJAB, h >>> 17) : undefined,
      topi: !berhijab && h % 5 === 1 ? pilih(PALET_BAJU, h >>> 19) : undefined,
    };
  }

  private buatPelanggan(p: Pesanan): Pelanggan {
    const tokoh = new Tokoh(this.gayaPelanggan(p));
    if (!this.pertama && p.langganan) {
      this.teksMelayang(p.member ? `${p.nama} (member)` : `${p.nama} langganan`, PINTU.clone().setY(2.5), '#7a5a12');
    }
    tokoh.kecepatan = 1.5 + (hash(p.id) % 5) * 0.08;
    const tas = new THREE.Group();
    const badanTas = kotak(0.42, 0.34, 0.26, bahan(warnaKain(p), { roughness: 0.95 }));
    badanTas.position.y = -0.02;
    const ikat = kotak(0.12, 0.08, 0.12, bahan(warnaKain(p), { roughness: 0.95 }));
    ikat.position.y = 0.18;
    tas.add(badanTas, ikat);
    tokoh.tangan.add(tas);
    const lipat = this.buatLipatan(warnaKain(p));
    lipat.position.y = -0.1;
    lipat.visible = false;
    tokoh.tangan.add(lipat);
    tokoh.grup.traverse((o) => {
      o.userData.pesananId = p.id;
      // Tamu misterius tampak pucat dan tembus pandang.
      const m = o as THREE.Mesh;
      if (p.hantu && m.isMesh && m.material) {
        const asli = m.material as THREE.MeshStandardMaterial;
        m.material = new THREE.MeshStandardMaterial({ color: 0xe8f0ff, emissive: 0x9fb8ff, emissiveIntensity: 0.35, transparent: true, opacity: 0.45, roughness: asli.roughness ?? 0.8 });
        m.castShadow = false;
      }
    });
    const g = spriteTeks(160, 96, 0.5);
    g.sprite.position.y = 1.95;
    tokoh.grup.add(g.sprite);
    this.scene.add(tokoh.grup);
    return { id: p.id, tokoh, tas, lipat, gelembung: g.sprite, kunciGelembung: '', peran: null, slot: -1, pergi: false, hapus: false, mampir: false, titikLoket: LOKET[0].clone(), tibaLoket: 0, nama: p.nama };
  }

  private gambarGelembung(c: Pelanggan, teks: string, warna: string): void {
    const kunci = `${teks}|${warna}`;
    if (kunci === c.kunciGelembung) return;
    c.kunciGelembung = kunci;
    const mat = c.gelembung.material as THREE.SpriteMaterial;
    const tekstur = mat.map as THREE.CanvasTexture;
    const cv = tekstur.image as HTMLCanvasElement;
    const g = cv.getContext('2d')!;
    g.clearRect(0, 0, cv.width, cv.height);
    if (!teks) {
      tekstur.needsUpdate = true;
      return;
    }
    g.fillStyle = 'rgba(255,253,248,0.96)';
    g.strokeStyle = warna;
    g.lineWidth = 5;
    persegiBulat(g, 6, 6, cv.width - 12, 62, 20);
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(cv.width / 2 - 12, 66);
    g.lineTo(cv.width / 2, 88);
    g.lineTo(cv.width / 2 + 12, 66);
    g.closePath();
    g.fill();
    g.fillStyle = warna;
    let ukuran = 30;
    g.font = `bold ${ukuran}px system-ui, sans-serif`;
    while (g.measureText(teks).width > cv.width - 26 && ukuran > 16) {
      ukuran -= 2;
      g.font = `bold ${ukuran}px system-ui, sans-serif`;
    }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(teks, cv.width / 2, 38);
    tekstur.needsUpdate = true;
  }

  private posisiSlot(peran: Peran, slot: number): V3 {
    return (peran === 'loket' ? LOKET : KURSI)[slot].clone();
  }

  private slotBebas(peran: Peran): number {
    const terpakai = new Set<number>();
    for (const c of this.pelanggan.values()) {
      if (!c.pergi && c.peran === peran) terpakai.add(c.slot);
    }
    const jumlah = peran === 'loket' ? LOKET.length : KURSI.length;
    for (let i = 0; i < jumlah; i += 1) if (!terpakai.has(i)) return i;
    return jumlah - 1;
  }

  private rutePelanggan(dari: V3, ke: V3): V3[] {
    const titik: V3[] = [];
    if (Math.abs(dari.z - KORIDOR) > 0.05) titik.push(v(dari.x, KORIDOR));
    if (Math.abs(dari.x - ke.x) > 0.05) titik.push(v(ke.x, KORIDOR));
    titik.push(ke.clone());
    return titik;
  }

  private panjangRute(dari: V3, titik: V3[]): number {
    let total = 0;
    let a = dari;
    for (const b of titik) {
      total += Math.hypot(b.x - a.x, b.z - a.z);
      a = b;
    }
    return total;
  }

  /** Pelanggan baru berjalan dari luar ke loket membawa tas, menyerahkannya, lalu menjalankan `lanjut`. */
  private mampirLoket(c: Pelanggan, lanjut: () => void): void {
    const lok = LOKET[this.slotBebas('loket') % 3].clone();
    c.tokoh.taruh(LUAR, Math.PI / 2);
    c.mampir = true;
    c.tas.visible = true;
    c.tokoh.membawa = true;
    c.titikLoket = lok;
    const rute = this.rutePelanggan(LUAR, lok);
    c.tibaLoket = this.jam.elapsedTime + this.panjangRute(LUAR, rute) / c.tokoh.kecepatan + 0.3;
    c.tokoh.jalan(rute, Math.PI, () => {
      c.mampir = false;
      c.tas.visible = false;
      c.tokoh.membawa = false;
      c.tokoh.tunda = 0.6;
      lanjut();
    });
  }

  private sinkronPelanggan(sim: SimulasiState): void {
    // Semua pelanggan datang ke loket membawa cucian. Yang memilih diantar langsung pulang setelah diterima,
    // yang memilih ambil sendiri menunggu di bangku sampai pesanan siap.
    const aktif = sim.pesanan.filter(
      (p) => p.status === 'tawaran' || (!p.diantar && (p.status === 'antrian' || p.status === 'proses' || p.status === 'siap')),
    );
    const idAktif = new Set(aktif.map((p) => p.id));

    for (const p of aktif) {
      let c = this.pelanggan.get(p.id);
      const baru = !c;
      if (!c) {
        c = this.buatPelanggan(p);
        this.pelanggan.set(p.id, c);
      }
      const peran: Peran = p.status === 'tawaran' || p.status === 'siap' ? 'loket' : 'kursi';
      if (c.peran !== peran) {
        c.peran = peran;
        c.slot = this.slotBebas(peran);
        const tujuan = this.posisiSlot(peran, c.slot);
        const arah = peran === 'loket' ? Math.PI : 0;
        const cc = c;
        if (baru && this.pertama) {
          c.tokoh.taruh(tujuan, arah);
          c.tokoh.duduk = peran === 'kursi';
        } else if (baru && p.status !== 'tawaran') {
          // Sudah diterima kasir: serahkan cucian di loket dulu, baru duduk menunggu.
          this.mampirLoket(c, () => {
            if (cc.peran !== null) {
              const ke = this.posisiSlot(cc.peran, cc.slot);
              cc.tokoh.jalan(this.rutePelanggan(cc.tokoh.grup.position, ke), cc.peran === 'loket' ? Math.PI : 0, () => {
                if (cc.peran === 'kursi') cc.tokoh.duduk = true;
              });
            }
          });
        } else {
          if (baru) {
            c.tokoh.taruh(LUAR, Math.PI / 2);
            c.tokoh.tunda = 0.2;
          }
          c.tokoh.jalan(this.rutePelanggan(c.tokoh.grup.position, tujuan), arah, () => {
            if (cc.peran === 'kursi') cc.tokoh.duduk = true;
          });
        }
      }
      c.tas.visible = p.status === 'tawaran' || c.mampir;
      c.lipat.visible = false;
      c.tokoh.membawa = p.status === 'tawaran' || c.mampir;
      const sisa = p.tenggat - sim.menit;
      c.tokoh.cemas = sisa < 30;
      if (p.status === 'tawaran') {
        const label = p.member ? 'Member' : `Rp ${singkat(p.harga)}`;
        this.gambarGelembung(c, p.kilat ? `Kilat ${label}` : p.khusus ? `${p.khusus}` : label, p.kilat ? '#96262c' : p.khusus ? '#5b3f86' : '#1e3a5f');
      }
      else if (p.status === 'siap') this.gambarGelembung(c, 'Ambil!', '#1f6b3a');
      else if (sisa < 30) this.gambarGelembung(c, `${Math.max(0, sisa)} mnt!`, '#96262c');
      else this.gambarGelembung(c, '', '#000');

      const lama = this.statusLama.get(p.id);
      if (!this.pertama && lama === 'tawaran' && p.status !== 'tawaran') {
        this.teksMelayang('Diterima', c.tokoh.grup.position.clone().setY(2.4), '#1e3a5f');
      }
      this.statusLama.set(p.id, p.status);
    }

    for (const c of this.pelanggan.values()) {
      if (c.pergi || idAktif.has(c.id)) continue;
      c.pergi = true;
      c.peran = null;
      const p = sim.pesanan.find((x) => x.id === c.id);
      const lama = this.statusLama.get(c.id);
      this.statusLama.delete(c.id);
      const pos = c.tokoh.grup.position.clone().setY(2.4);
      c.tokoh.duduk = false;
      if (p && p.diantar && (p.status === 'antrian' || p.status === 'proses' || p.status === 'siap')) {
        c.tas.visible = false;
        c.tokoh.membawa = false;
        c.tokoh.tunda = 0.6;
        this.gambarGelembung(c, 'Nanti diantar', '#8a3f26');
        this.teksMelayang('Diterima, pulang', pos, '#1e3a5f');
      } else if (p && p.status === 'batal') {
        c.tas.visible = true;
        c.tokoh.membawa = true;
        this.gambarGelembung(c, lama === 'tawaran' ? 'Ditolak' : 'Batal', '#96262c');
        this.teksMelayang(lama === 'tawaran' ? 'Ditolak' : 'Batal', pos, '#96262c');
      } else {
        c.tas.visible = false;
        c.lipat.visible = true;
        c.tokoh.membawa = true;
        c.tokoh.gembira = 1.0;
        c.tokoh.tunda = 1.0;
        this.gambarGelembung(c, 'Terima kasih!', '#1f6b3a');
        const harga = p ? p.harga : 0;
        this.teksMelayang(harga > 0 ? `+Rp ${singkat(harga)}` : 'Lunas', pos, '#1f6b3a');
        const b = this.ulasanBaru.get(c.nama);
        if (b) this.teksMelayang('★'.repeat(b) + '☆'.repeat(5 - b), pos.clone().setY(3.0), '#b8862b');
        this.suara.koin();
        this.semburkan('koin', pos.clone().setY(1.6), 14);
      }
      const cc = c;
      c.tokoh.kecepatan = 1.9;
      const pulang = () => cc.tokoh.jalan(this.rutePelanggan(cc.tokoh.grup.position, LUAR), -Math.PI / 2, () => {
        cc.hapus = true;
      });
      if (c.mampir) {
        // Masih menuju loket: selesaikan penyerahan dulu, baru pulang.
        c.tokoh.jalan(this.rutePelanggan(c.tokoh.grup.position, c.titikLoket), Math.PI, () => {
          cc.mampir = false;
          cc.tas.visible = false;
          cc.tokoh.membawa = false;
          cc.tokoh.tunda = 0.6;
          pulang();
        });
      } else {
        pulang();
      }
    }

    // Pesanan antar-rumah yang langsung diterima kasir: pelanggan tetap datang, menyerahkan cucian, lalu pulang.
    if (!this.pertama) {
      for (const p of sim.pesanan) {
        if (this.pernahDatang.has(p.id) || this.pelanggan.has(p.id)) continue;
        if (!p.diantar || !(p.status === 'antrian' || p.status === 'proses' || p.status === 'siap')) continue;
        const c = this.buatPelanggan(p);
        this.pelanggan.set(p.id, c);
        c.pergi = true;
        this.mampirLoket(c, () => {
          this.gambarGelembung(c, 'Nanti diantar', '#8a3f26');
          c.tokoh.jalan(this.rutePelanggan(c.tokoh.grup.position, LUAR), -Math.PI / 2, () => {
            c.hapus = true;
          });
        });
      }
    }
    for (const p of sim.pesanan) this.pernahDatang.add(p.id);
  }

  /* ---------------- keranjang ---------------- */

  private buatLipatan(warna: number): THREE.Group {
    const g = new THREE.Group();
    const b = bahan(warna, { roughness: 0.95 });
    for (let i = 0; i < 3; i += 1) {
      const lap = kotak(0.42 - i * 0.03, 0.08, 0.3 - i * 0.02, b);
      lap.position.y = 0.04 + i * 0.085;
      lap.rotation.y = (i - 1) * 0.06;
      g.add(lap);
    }
    const plastik = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.28, 0.34),
      new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.22, roughness: 0.1 }),
    );
    plastik.position.y = 0.14;
    g.add(plastik);
    return g;
  }

  private buatKeranjang(p: Pesanan): Keranjang {
    const grup = new THREE.Group();
    const wadah = new THREE.Group();
    const anyaman = bahan(0xc99a5b, { roughness: 1 });
    const dasar = kotak(0.5, 0.04, 0.36, anyaman);
    dasar.position.y = 0.02;
    wadah.add(dasar);
    for (const [w, d, x, z] of [[0.5, 0.04, 0, 0.16], [0.5, 0.04, 0, -0.16], [0.04, 0.36, 0.23, 0], [0.04, 0.36, -0.23, 0]] as const) {
      const sisi = kotak(w, 0.3, d, anyaman);
      sisi.position.set(x, 0.15, z);
      wadah.add(sisi);
    }
    const warnaIsi = p.khusus === 'Jas pengantin' ? 0xf7f4ee : warnaKain(p);
    if (p.khusus === 'Karpet') {
      const gulung = silinder(0.13, 0.13, 0.62, bahan(warnaIsi, { roughness: 1 }), 14);
      gulung.rotation.z = Math.PI / 2;
      gulung.position.y = 0.32;
      wadah.add(gulung);
    } else {
      const isi = bola(0.22, bahan(warnaIsi, { roughness: 0.95 }), 10);
      isi.scale.set(1, 0.55, 0.75);
      isi.position.y = 0.27;
      wadah.add(isi);
    }
    if (p.khusus === 'Seragam sekolah') wadah.scale.setScalar(1.3);
    if (p.kilat) {
      const tiang = kotak(0.02, 0.45, 0.02, WARNA.besi);
      tiang.position.set(0.2, 0.45, 0.12);
      const bendera = kotak(0.16, 0.1, 0.01, bahan(0xd83a2e, { emissive: 0xd83a2e, emissiveIntensity: 0.3 }));
      bendera.position.set(0.29, 0.62, 0.12);
      wadah.add(tiang, bendera);
    }
    const lipat = this.buatLipatan(warnaKain(p));
    lipat.visible = false;
    grup.add(wadah, lipat);
    grup.traverse((o) => {
      o.userData.pesananId = p.id;
    });
    this.scene.add(grup);
    return { id: p.id, grup, wadah, lipat, dari: v(0, 0), ke: v(0, 0), t: 1, slotRak: -1, tunda: 0 };
  }

  private sinkronKeranjang(sim: SimulasiState): void {
    const relevan = sim.pesanan.filter((p) => p.status === 'antrian' || p.status === 'proses' || p.status === 'siap');
    const id = new Set(relevan.map((p) => p.id));
    for (const [kid, k] of this.keranjang) {
      if (id.has(kid)) continue;
      this.scene.remove(k.grup);
      this.keranjang.delete(kid);
    }
    for (const p of relevan) {
      let k = this.keranjang.get(p.id);
      const baru = !k;
      if (!k) {
        k = this.buatKeranjang(p);
        this.keranjang.set(p.id, k);
      }
      let tujuan: V3;
      if (p.status === 'proses' && p.mesinId !== null && this.mesin.has(p.mesinId)) {
        const d = this.mesin.get(p.mesinId)!;
        tujuan = d.grup.position.clone().add(v(1.2, d.jenis === 'setrika' ? -0.1 : 0.3));
        k.slotRak = -1;
      } else if (p.status === 'siap' && p.diantar) {
        const dipakai = new Set<number>();
        for (const x of this.keranjang.values()) if (x !== k && x.slotRak <= -10) dipakai.add(-10 - x.slotRak);
        if (k.slotRak > -10) {
          let i = 0;
          while (dipakai.has(i)) i += 1;
          k.slotRak = -10 - i;
        }
        const i = -10 - k.slotRak;
        tujuan = MEJA_ANTAR[i % 3].clone().setY(0.9 + Math.floor(i / 3) * 0.3);
      } else if (p.status === 'siap') {
        const c = this.pelanggan.get(p.id);
        const slot = c && c.peran === 'loket' ? c.slot % 3 : 0;
        tujuan = v(LOKET[slot].x, 3.25, 1.13);
        k.slotRak = -1;
      } else {
        if (k.slotRak < 0) {
          const terpakai = new Set([...this.keranjang.values()].map((x) => x.slotRak));
          k.slotRak = RAK.findIndex((_, i) => !terpakai.has(i));
          if (k.slotRak < 0) k.slotRak = RAK.length - 1;
        }
        tujuan = RAK[k.slotRak].clone();
      }
      k.wadah.visible = p.status !== 'siap';
      k.lipat.visible = p.status === 'siap';
      if (baru) {
        const c = this.pelanggan.get(p.id);
        let awal = c && !this.pertama ? c.tokoh.tangan.getWorldPosition(new THREE.Vector3()) : tujuan;
        if (c && c.mampir) {
          // Keranjang muncul setelah pelanggan tiba di loket.
          awal = c.titikLoket.clone().setZ(3.3).setY(1.13);
          k.tunda = Math.max(0, c.tibaLoket - this.jam.elapsedTime);
          k.grup.visible = false;
        }
        k.grup.position.copy(awal);
        k.dari.copy(awal);
        k.ke.copy(tujuan);
        k.t = this.pertama ? 1 : 0;
      } else if (k.ke.distanceTo(tujuan) > 0.01) {
        k.dari.copy(k.grup.position);
        k.ke.copy(tujuan);
        k.t = 0;
      }
    }
  }

  /* ---------------- efek ---------------- */

  private semburkan(jenis: JenisPartikel, pos: V3, n = 1): void {
    const gaya = GAYA_PARTIKEL[jenis];
    for (let i = 0; i < n; i += 1) {
      let p = this.partikel.find((x) => !x.m.visible);
      if (!p) {
        if (this.partikel.length > 260) return;
        const b = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false });
        const m = new THREE.Mesh(this.geoPartikel, b);
        m.renderOrder = 5;
        this.scene.add(m);
        p = { m, bahan: b, v: v(0, 0), umur: 0, maks: 1, ukuran: 0.05, tumbuh: 0, gravitasi: 0, opasitas: 1 };
        this.partikel.push(p);
      }
      p.m.visible = true;
      p.m.position.copy(pos);
      p.bahan.color.setHex(gaya.warna);
      p.opasitas = gaya.opasitas;
      p.ukuran = gaya.ukuran[0] + Math.random() * (gaya.ukuran[1] - gaya.ukuran[0]);
      p.tumbuh = gaya.tumbuh;
      p.gravitasi = gaya.gravitasi;
      p.umur = 0;
      p.maks = gaya.umur * (0.75 + Math.random() * 0.5);
      if (jenis === 'kilau' || jenis === 'koin') {
        const a = Math.random() * Math.PI * 2;
        const s = 0.8 + Math.random() * 1.4;
        p.v.set(Math.cos(a) * s, 2 + Math.random() * 2, Math.sin(a) * s);
      } else if (jenis === 'gelembung') {
        p.v.set((Math.random() - 0.5) * 0.25, 0.25 + Math.random() * 0.3, 0.05);
      } else {
        p.v.set((Math.random() - 0.5) * 0.3, 0.45 + Math.random() * 0.35, (Math.random() - 0.5) * 0.3);
      }
    }
  }

  private teksMelayang(teks: string, pos: V3, warna: string): void {
    const s = spriteTeks(320, 80, 0.62);
    const c = s.c;
    let ukuran = 44;
    c.font = `bold ${ukuran}px system-ui, sans-serif`;
    while (c.measureText(teks).width > 296 && ukuran > 20) {
      ukuran -= 2;
      c.font = `bold ${ukuran}px system-ui, sans-serif`;
    }
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineWidth = 8;
    c.strokeStyle = 'rgba(255,253,248,0.95)';
    c.strokeText(teks, 160, 42);
    c.fillStyle = warna;
    c.fillText(teks, 160, 42);
    s.tekstur.needsUpdate = true;
    s.sprite.position.copy(pos);
    s.sprite.renderOrder = 30;
    this.scene.add(s.sprite);
    this.teks.push({ sprite: s.sprite, umur: 0 });
  }

  /* ---------------- kucing toko ---------------- */

  private static TITIK_KUCING = [v(-5.4, 6.4), v(-3.4, 6.6), v(-1.3, 6.3), v(0.6, 6.6), v(-2.2, 3.4), v(-4.4, 3.5)];

  private buatKucing(): void {
    const g = new THREE.Group();
    const oranye = bahan(0xe0882c, { roughness: 0.8 });
    const putih = bahan(0xf7efe2);
    const badan = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.32, 4, 8), oranye);
    badan.rotation.z = Math.PI / 2;
    badan.position.y = 0.2;
    badan.castShadow = true;
    const dada = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), putih);
    dada.position.set(0.2, 0.17, 0);
    const kepala = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), oranye);
    kepala.position.set(0.3, 0.33, 0);
    for (const z of [-0.06, 0.06]) {
      const telinga = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.09, 4), oranye);
      telinga.position.set(0.3, 0.46, z);
      const mata = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 4), bahan(0x1a1a1a));
      mata.position.set(0.41, 0.35, z * 0.75);
      g.add(telinga, mata);
    }
    for (const [x, z] of [[0.15, -0.07], [0.15, 0.07], [-0.15, -0.07], [-0.15, 0.07]]) {
      const kaki = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.14, 6), putih);
      kaki.position.set(x, 0.07, z);
      g.add(kaki);
    }
    const ekor = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.32, 6), oranye);
    ekor.geometry.translate(0, 0.16, 0);
    ekor.position.set(-0.25, 0.25, 0);
    ekor.rotation.z = 0.6;
    g.add(badan, dada, kepala, ekor);
    const awal = Panggung.TITIK_KUCING[0];
    g.position.set(awal.x, 0, awal.z);
    g.scale.setScalar(1.4);
    this.scene.add(g);
    this.kucing = { grup: g, ekor, tuju: Panggung.TITIK_KUCING[1].clone(), tunggu: 2 };
  }

  /** Kucing berjalan pelan ke titik acak di ruang tunggu, lalu duduk sebentar mengibaskan ekor. */
  private gerakKucing(dt: number, t: number): void {
    const k = this.kucing;
    if (!k) return;
    k.ekor.rotation.x = Math.sin(t * 3) * 0.5;
    if (k.tunggu > 0) {
      k.tunggu -= dt;
      if (k.tunggu <= 0) {
        const daftar = Panggung.TITIK_KUCING;
        k.tuju = daftar[Math.floor(Math.random() * daftar.length)].clone();
      }
      return;
    }
    const p = k.grup.position;
    const dx = k.tuju.x - p.x;
    const dz = k.tuju.z - p.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.05) {
      k.tunggu = 3 + Math.random() * 6;
      return;
    }
    const langkah = Math.min(d, 0.55 * dt);
    p.x += (dx / d) * langkah;
    p.z += (dz / d) * langkah;
    p.y = Math.abs(Math.sin(t * 9)) * 0.02;
    k.grup.rotation.y = Math.atan2(-dz, dx);
  }

  /* ---------------- sinkron utama ---------------- */

  perbarui(sim: SimulasiState): void {
    if ((sim.lokasi ?? 'pusat') !== this.lokasi) {
      this.lokasi = sim.lokasi ?? 'pusat';
      this.bahanDinding.color.setHex(this.opsi.gaya?.dinding ?? WARNA_LOKASI[this.lokasi] ?? (this.opsi.mewah === 3 ? 0x3a4560 : this.opsi.mewah === 2 ? 0xf3e7cf : this.opsi.mewah ? 0xf1eee8 : WARNA.dinding));
    }
    this.cuaca = sim.cuaca ?? 'cerah';
    this.padam = sim.acara?.id === 'padam';
    // Ulasan yang baru masuk sejak pembaruan terakhir, untuk bintang melayang.
    this.ulasanBaru.clear();
    const jumlah = sim.bintangJumlah ?? 0;
    if (this.jumlahUlasan >= 0 && jumlah > this.jumlahUlasan) {
      for (const u of (sim.ulasan ?? []).slice(0, jumlah - this.jumlahUlasan)) this.ulasanBaru.set(u.nama, u.bintang);
    }
    this.jumlahUlasan = jumlah;
    for (const [id, g] of this.dekorasi) g.visible = (sim.dekorasi ?? []).includes(id);
    const besar = kalender(hari(sim.menit)).besar?.id;
    const musim = besar === 'ramadan' || besar === 'jelang-lebaran' || besar === 'lebaran' || besar === 'mudik' ? 'lebaran' : besar === 'agustusan' ? 'agustus' : null;
    const ev = hiasanEvent();
    for (const [id, g] of this.musiman) g.visible = id === musim || (id === 'natal' && natalAktif()) || id === ev;
    this.suara.aturHujan(this.cuaca === 'hujan');
    this.suara.aturDengung(this.padam ? 0 : sim.mesin.filter((m) => m.pesananId !== null && !m.rusak).length);
    this.menitSim = sim.menit;
    this.waktuUpdate = performance.now();
    this.gambarPapan(sim.profil.laundry || 'Laundry');
    this.sinkronStaf(sim);
    this.sinkronMesin(sim);
    this.sinkronPelanggan(sim);
    this.sinkronKeranjang(sim);
    this.sinkronAntar(sim);
    this.sinkronJemuran(sim);
    this.kedipSampai = sim.kedip ?? 0;
    this.sinkronKruTv(!!sim.realityShow);
    this.pertama = false;
  }

  /** Pesanan antar-rumah yang hilang dari daftar berarti sudah dibayar: pekerja mengantar paketnya keluar. */
  private sinkronAntar(sim: SimulasiState): void {
    const sekarang = new Map<number, { warna: number; harga: number; nama: string }>();
    for (const p of sim.pesanan) {
      if (p.diantar && (p.status === 'antrian' || p.status === 'proses' || p.status === 'siap')) {
        sekarang.set(p.id, { warna: warnaKain(p), harga: p.member ? 0 : p.harga, nama: p.nama });
      }
    }
    if (!this.pertama) {
      for (const [id, info] of this.antarLama) {
        if (sekarang.has(id)) continue;
        const p = sim.pesanan.find((x) => x.id === id);
        if (p && p.status === 'batal') continue;
        this.kirimPaket(info.warna);
        this.teksMelayang(info.harga > 0 ? `Diantar +Rp ${singkat(info.harga)}` : 'Diantar (member)', MEJA_ANTAR[1].clone().setY(2.2), '#1f6b3a');
        const b = this.ulasanBaru.get(info.nama);
        if (b) this.teksMelayang('★'.repeat(b) + '☆'.repeat(5 - b), MEJA_ANTAR[1].clone().setY(2.8), '#b8862b');
        this.suara.koin();
        this.semburkan('koin', MEJA_ANTAR[1].clone().setY(1.4), 12);
      }
    }
    this.antarLama = sekarang;
  }

  /* ---------------- cahaya ---------------- */

  private aturCahaya(menit: number): void {
    const jam = (((420 + menit) % 1440) + 1440) % 1440 / 60;
    const sore = halus(16, 20.5, jam);
    const pagi = 1 - halus(7, 9, jam);
    const hangat = Math.max(sore, pagi * 0.8);
    const terang = 1 - sore * 0.7 - pagi * 0.2;
    this.hemi.intensity = 0.55 + terang * 0.95;
    this.matahari.intensity = 0.3 + terang * 1.5;
    this.matahari.color.setRGB(1, 1 - hangat * 0.3, 1 - hangat * 0.55);
    const sudut = ((jam - 6) / 15) * Math.PI;
    this.matahari.position.set(Math.cos(sudut) * 12, 8 + Math.sin(sudut) * 8, 9);
    const redup = this.cuaca === 'hujan' ? 0.6 : this.cuaca === 'mendung' ? 0.8 : 1;
    this.hemi.intensity *= 0.35 + redup * 0.65;
    this.matahari.intensity *= redup;
    const malam = Math.max(halus(17.5, 20.5, jam), (1 - redup) * 0.6);
    for (const l of this.lampu) l.intensity = this.padam ? 0 : 0.4 + malam * 9;
    this.kapLampu.emissiveIntensity = this.padam ? 0 : 0.15 + malam * 1.6;
    const langit = new THREE.Color(0x9fd3ec)
      .lerp(new THREE.Color(0xffc98f), Math.max(pagi * 0.6, halus(16, 18.5, jam)))
      .lerp(new THREE.Color(0x1b2a5a), halus(18.3, 20.3, jam))
      .lerp(new THREE.Color(0x7d8a96), (1 - redup) * 1.6);
    for (const k of this.kacaJendela) {
      k.color.copy(langit);
      k.emissive.copy(langit);
    }
    const latar = new THREE.Color(0xeae4d5)
      .lerp(new THREE.Color(0x9aa3ad), (1 - redup) * 1.4)
      .lerp(new THREE.Color(0x3a3c52), halus(17.5, 20.5, jam) * 0.85);
    (this.scene.background as THREE.Color).copy(this.opsi.mewah === 3 ? new THREE.Color(0x070b18) : latar);
    if (this.opsi.mewah === 3) for (const k of this.kacaJendela) { k.color.setHex(0x0a1430); k.emissive.setHex(0x0a1430); }
    const menitJam = jam * 60;
    this.jarumJam.rotation.z = -((menitJam / 720) % 1) * Math.PI * 2;
    this.jarumMenit.rotation.z = -((menitJam % 60) / 60) * Math.PI * 2;
  }

  /* ---------------- input ---------------- */

  private kenaRay(clientX: number, clientY: number): { jenis: 'mesin' | 'pesanan'; id: number; obj: THREE.Object3D } | null {
    const k = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(((clientX - k.left) / k.width) * 2 - 1, -((clientY - k.top) / k.height) * 2 + 1);
    this.raycaster.setFromCamera(this.pointer, this.kamera);
    const target: THREE.Object3D[] = [];
    for (const d of this.mesin.values()) target.push(d.tubuh);
    for (const c of this.pelanggan.values()) if (!c.pergi) target.push(c.tokoh.grup);
    for (const k2 of this.keranjang.values()) target.push(k2.grup);
    const hasil = this.raycaster.intersectObjects(target, true);
    for (const h of hasil) {
      if ((h.object as THREE.Sprite).isSprite) continue;
      let o: THREE.Object3D | null = h.object;
      while (o) {
        if (typeof o.userData.mesinId === 'number') return { jenis: 'mesin', id: o.userData.mesinId, obj: o };
        if (typeof o.userData.pesananId === 'number') return { jenis: 'pesanan', id: o.userData.pesananId, obj: o };
        o = o.parent;
      }
    }
    return null;
  }

  private posisiKlik = { x: 0, y: 0 };

  private gerakPointer = (e: PointerEvent): void => {
    if (e.pointerType !== 'mouse') return;
    this.posisiKlik = { x: e.clientX, y: e.clientY };
    this.perluHover = true;
  };

  private keluarPointer = (): void => {
    this.hover = null;
    this.renderer.domElement.style.cursor = '';
  };

  private mulaiKlik = (e: PointerEvent): void => {
    this.suara.aktifkan();
    this.turun = { x: e.clientX, y: e.clientY };
  };

  private selesaiKlik = (e: PointerEvent): void => {
    if (!this.turun) return;
    const jarak = Math.hypot(e.clientX - this.turun.x, e.clientY - this.turun.y);
    this.turun = null;
    if (jarak > 6) return;
    const kena = this.kenaRay(e.clientX, e.clientY);
    if (!kena) return;
    if (kena.jenis === 'mesin') {
      const d = this.mesin.get(kena.id);
      if (d) d.pantul = Math.max(d.pantul, 0.5);
      this.opsi.onPilihMesin(kena.id);
    } else {
      this.opsi.onPilihPesanan?.(kena.id);
    }
  };

  private klikGanda = (e: MouseEvent): void => {
    const kena = this.kenaRay(e.clientX, e.clientY);
    if (kena?.jenis === 'mesin') this.sorotMesin(kena.id);
    else if (kena) {
      const c = this.pelanggan.get(kena.id);
      if (c) this.fokus = { target: c.tokoh.grup.position.clone().setY(1), zoom: 2.2 };
    } else {
      this.resetKamera();
    }
  };

  /* ---------------- loop ---------------- */

  private animasi = (): void => {
    this.bingkai = requestAnimationFrame(this.animasi);
    const dt = Math.min(0.05, this.jam.getDelta());
    const t = this.jam.elapsedTime;
    const menitHalus = this.menitSim + Math.min(1, (performance.now() - this.waktuUpdate) / 1000);
    this.aturCahaya(menitHalus);
    this.gerakKucing(dt, t);
    for (const r of this.rakJemur) {
      if (r.kain.visible) r.kain.children.forEach((o, k) => { o.rotation.x = Math.sin(t * 2.2 + k) * 0.12; });
    }
    if (this.kedipSampai > this.menitSim) {
      // Tamu misterius ditolak: lampu toko berkedip tak beraturan.
      const kedip = Math.sin(t * 23) + Math.sin(t * 37) > 1.2;
      this.hemi.intensity *= kedip ? 0.25 : 1;
    }
    if (this.kendali) this.gerakKendali(dt);
    for (const o of this.melayang) {
      o.position.y = (o.userData.dasarY as number) + Math.sin(t * 0.8 + (o.userData.fase as number)) * 0.25;
      o.rotation.z = Math.sin(t * 0.5 + (o.userData.fase as number)) * 0.6;
      o.rotation.y += dt * 0.3;
    }
    if (this.natal?.visible) {
      // Lampu Natal berkedip bergantian dan bintang di puncak pohon berputar.
      const fase = Math.floor(t * 2);
      this.natal.traverse((o) => {
        if (typeof o.userData.kedip === 'number') {
          const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial;
          m.emissiveIntensity = (o.userData.kedip + fase) % 3 === 0 ? 0.2 : 1.3;
        } else if (o.userData.putar) o.rotation.y = t * 1.5;
      });
    }

    if (this.perluHover) {
      this.perluHover = false;
      const kena = this.kenaRay(this.posisiKlik.x, this.posisiKlik.y);
      this.hover = kena ? { jenis: kena.jenis, id: kena.id } : null;
      this.renderer.domElement.style.cursor = kena ? 'pointer' : '';
    }

    // Mesin.
    for (const d of this.mesin.values()) {
      const disorot = this.hover?.jenis === 'mesin' && this.hover.id === d.id;
      d.sorot += ((disorot ? 1 : 0) - d.sorot) * Math.min(1, dt * 12);
      for (const b of d.bahanBadan) {
        b.m.emissive.setHex(b.e);
        if (d.sorot > 0.01) b.m.emissive.lerp(new THREE.Color(0x4a3a10), d.sorot * 0.6);
      }
      if (d.muncul < 1) d.muncul = Math.min(1, d.muncul + dt * 2.2);
      const pop = d.muncul < 1 ? 1 - Math.pow(1 - d.muncul, 3) * Math.cos(d.muncul * 9) : 1;
      if (d.pantul > 0) d.pantul = Math.max(0, d.pantul - dt * 2.5);
      const pantul = Math.sin(d.pantul * Math.PI * 3) * d.pantul * 0.08;
      d.grup.scale.set(pop * (1 - pantul * 0.5), pop * (1 + pantul), pop * (1 - pantul * 0.5));

      const putaran = d.jenis === 'cuci' ? (Math.sin(t * 0.5 + d.id) > 0.55 ? 'peras' : 'cuci') : 'biasa';
      if (d.sibuk && !this.padam) {
        if (d.jenis === 'cuci') {
          const kec = putaran === 'peras' ? 14 : Math.sin(t * 1.6 + d.id) * 4;
          d.drum.rotation.z += dt * kec;
          const getar = putaran === 'peras' ? 0.018 : 0.006;
          d.tubuh.position.x = Math.sin(t * 47 + d.id) * getar;
          d.tubuh.position.z = Math.cos(t * 39 + d.id) * getar * 0.6;
          d.tubuh.rotation.z = Math.sin(t * 31) * getar * 0.4;
          if (d.air) {
            d.air.visible = true;
            d.air.rotation.z = Math.sin(t * 3 + d.id) * 0.12;
          }
        } else if (d.jenis === 'kering') {
          d.drum.rotation.z += dt * 5;
          d.tubuh.position.x = Math.sin(t * 33 + d.id) * 0.004;
          if (d.dalam) d.dalam.emissiveIntensity = 0.35 + Math.sin(t * 3 + d.id) * 0.15;
        } else if (d.setrika) {
          d.setrika.position.x = -0.15 + Math.sin(t * 2.4 + d.id) * 0.32;
          d.setrika.position.z = Math.sin(t * 4.8 + d.id) * 0.06;
          d.setrika.position.y = 0.975;
        }
        d.timerPartikel -= dt;
        if (d.timerPartikel <= 0) {
          const p = d.grup.position;
          if (d.jenis === 'cuci') {
            d.timerPartikel = 0.12;
            this.semburkan('gelembung', v(p.x - 0.1 + (Math.random() - 0.5) * 0.5, p.z + 0.72, 0.65 + Math.random() * 0.35));
          } else if (d.jenis === 'kering') {
            d.timerPartikel = 0.45;
            this.semburkan('uap', v(p.x + 0.3, p.z - 0.3, 1.95));
          } else if (d.setrika) {
            d.timerPartikel = 0.22;
            this.semburkan('uap', v(p.x + d.setrika.position.x, p.z + d.setrika.position.z, 1.15));
          }
        }
      } else {
        d.tubuh.position.set(0, 0, 0);
        d.tubuh.rotation.z = 0;
        if (d.air) d.air.visible = false;
        if (d.dalam) d.dalam.emissiveIntensity = Math.max(0, d.dalam.emissiveIntensity - dt);
        if (d.setrika) {
          d.setrika.position.x += (0.45 - d.setrika.position.x) * Math.min(1, dt * 4);
          d.setrika.position.z *= 0.9;
        }
      }
      if (d.pintu) {
        const bukaTuju = d.sibuk ? 0 : d.rusak ? 0.25 : 0.9;
        d.pintu.rotation.y += (-bukaTuju - d.pintu.rotation.y) * Math.min(1, dt * 4);
      }
      if (d.rusak) {
        const kedip = Math.sin(t * 10) > 0;
        d.lampu.emissiveIntensity = kedip ? 1.4 : 0.1;
        d.timerPartikel -= dt;
        if (d.timerPartikel <= 0) {
          d.timerPartikel = 0.28;
          const p = d.grup.position;
          this.semburkan('asap', v(p.x + (Math.random() - 0.5) * 0.4, p.z, d.jenis === 'setrika' ? 1.0 : 1.9));
          if (Math.random() < 0.25) this.semburkan('kilau', v(p.x, p.z + 0.6, 1.2), 2);
        }
      } else {
        d.lampu.emissiveIntensity = this.padam ? 0 : d.sibuk ? 0.7 + Math.sin(t * 4) * 0.3 : 0.8;
        d.layar.emissiveIntensity = this.padam ? 0 : 0.4;
      }
    }

    // Pelanggan.
    for (const [id, c] of this.pelanggan) {
      c.tokoh.update(dt, t);
      const disorot = this.hover?.jenis === 'pesanan' && this.hover.id === id;
      const s = 1.05 * (disorot ? 1.06 : 1);
      c.tokoh.grup.scale.setScalar(c.tokoh.grup.scale.x + (s - c.tokoh.grup.scale.x) * Math.min(1, dt * 12));
      c.gelembung.position.y = 1.95 + Math.sin(t * 2.5 + id) * 0.04;
      if (c.hapus) {
        this.scene.remove(c.tokoh.grup);
        this.pelanggan.delete(id);
      }
    }

    // Keranjang terbang melengkung antar tempat.
    for (const k of this.keranjang.values()) {
      if (k.tunda > 0) {
        k.tunda -= dt;
        continue;
      }
      k.grup.visible = true;
      if (k.t < 1) {
        k.t = Math.min(1, k.t + dt / 0.9);
        const e = k.t < 0.5 ? 2 * k.t * k.t : 1 - Math.pow(-2 * k.t + 2, 2) / 2;
        k.grup.position.lerpVectors(k.dari, k.ke, e);
        k.grup.position.y += Math.sin(k.t * Math.PI) * 1.1;
        k.grup.rotation.y = Math.sin(k.t * Math.PI) * 0.6;
      } else {
        k.grup.rotation.y = 0;
      }
      const disorot = this.hover?.jenis === 'pesanan' && this.hover.id === k.id;
      k.grup.scale.setScalar(disorot ? 1.12 : 1);
    }

    // Pekerja.
    for (const p of [this.pemilik, ...this.stafList, ...this.kurirList, this.kasir]) {
      if (!p) continue;
      p.bangku.visible = p.tokoh.duduk;
      this.updatePekerja(p);
      p.tokoh.update(dt, t);
    }

    // Pintu masuk membuka saat ada yang lewat.
    let dekat = false;
    const semua: Tokoh[] = [...[...this.pelanggan.values()].map((c) => c.tokoh)];
    for (const p of [this.pemilik, ...this.stafList, ...this.kurirList, this.kasir]) if (p) semua.push(p.tokoh);
    for (const tk of semua) {
      if (tk.grup.position.distanceTo(PINTU) < 1.8) dekat = true;
    }
    this.daunPintu.rotation.y += ((dekat ? -1.45 : 0) - this.daunPintu.rotation.y) * Math.min(1, dt * 6);
    if (dekat && !this.pintuTerbuka) this.suara.lonceng();
    this.pintuTerbuka = dekat;

    // Hujan di luar ruangan dan payung pelanggan yang berada di luar.
    this.nilaiHujan += ((this.cuaca === 'hujan' ? 1 : 0) - this.nilaiHujan) * Math.min(1, dt * 0.8);
    this.hujan.visible = this.nilaiHujan > 0.02;
    if (this.hujan.visible) {
      (this.hujan.material as THREE.LineBasicMaterial).opacity = 0.55 * this.nilaiHujan;
      const pos = this.posHujan;
      for (let i = 0; i < pos.length; i += 6) {
        pos[i + 1] -= dt * 11;
        pos[i + 4] -= dt * 11;
        if (pos[i + 4] < 0) {
          pos[i + 1] += 9;
          pos[i + 4] += 9;
        }
      }
      this.hujan.geometry.attributes.position.needsUpdate = true;
    }
    for (const c of this.pelanggan.values()) {
      const p = c.tokoh.grup.position;
      c.tokoh.payung.visible = this.cuaca === 'hujan' && (p.x < -6.9 || p.z > 7.1);
    }

    // Dekorasi bergerak: layar TV berkedip, AC meniupkan udara.
    if (this.layarTv) {
      const warna = [0x4f8fd6, 0x6fbf73, 0xe0a050, 0xc96f8a][Math.floor(t / 2.5) % 4];
      this.layarTv.emissive.setHex(this.padam ? 0x000000 : warna);
      this.layarTv.emissiveIntensity = 0.55 + Math.sin(t * 9) * 0.05;
    }
    if (this.dekorasi.get('ac')?.visible && !this.padam) {
      this.timerAc -= dt;
      if (this.timerAc <= 0) {
        this.timerAc = 0.35;
        this.semburkan('gelembung', v(-0.3 + (Math.random() - 0.5) * 0.8, -4.8, 2.65));
      }
    }

    // Kipas, jemuran, dan tanaman.
    this.kipas.rotation.x += dt * 14;
    this.jemuran.forEach((j, i) => {
      j.rotation.x = Math.sin(t * 2.2 + i * 0.7) * 0.12;
    });
    this.tanaman.forEach((tn, i) => {
      tn.rotation.z = Math.sin(t * 1.3 + i) * 0.04;
    });

    // Partikel.
    for (const p of this.partikel) {
      if (!p.m.visible) continue;
      p.umur += dt;
      if (p.umur >= p.maks) {
        p.m.visible = false;
        continue;
      }
      p.v.y -= p.gravitasi * dt;
      p.m.position.addScaledVector(p.v, dt);
      const f = p.umur / p.maks;
      p.m.scale.setScalar(Math.max(0.005, p.ukuran * (1 + p.tumbuh * f)));
      p.bahan.opacity = p.opasitas * (1 - f * f);
    }

    // Teks melayang.
    this.teks = this.teks.filter((tx) => {
      tx.umur += dt;
      tx.sprite.position.y += dt * 0.7;
      (tx.sprite.material as THREE.SpriteMaterial).opacity = 1 - halus(1.2, 2.0, tx.umur);
      if (tx.umur > 2) {
        this.scene.remove(tx.sprite);
        (tx.sprite.material as THREE.SpriteMaterial).map?.dispose();
        tx.sprite.material.dispose();
        return false;
      }
      return true;
    });

    // Cincin sorot di lantai.
    if (this.hover) {
      let pos: V3 | null = null;
      let skala = 1;
      if (this.hover.jenis === 'mesin') {
        const d = this.mesin.get(this.hover.id);
        if (d) {
          pos = d.grup.position;
          skala = 1.1;
        }
      } else {
        const c = this.pelanggan.get(this.hover.id);
        const k = this.keranjang.get(this.hover.id);
        if (c && !c.pergi) {
          pos = c.tokoh.grup.position;
          skala = 0.45;
        } else if (k) {
          pos = k.grup.position;
          skala = 0.4;
        }
      }
      this.cincin.visible = pos !== null;
      if (pos) {
        this.cincin.position.set(pos.x, 0.025, pos.z);
        this.cincin.scale.setScalar(skala * (1 + Math.sin(t * 6) * 0.05));
      }
    } else {
      this.cincin.visible = false;
    }

    // Fokus kamera yang halus.
    if (this.fokus) {
      const a = 1 - Math.exp(-dt * 5);
      const geser = this.fokus.target.clone().sub(this.kontrol.target).multiplyScalar(a);
      this.kontrol.target.add(geser);
      this.kamera.position.add(geser);
      this.kamera.zoom += (this.fokus.zoom - this.kamera.zoom) * a;
      this.kamera.updateProjectionMatrix();
      if (geser.length() < 0.001 && Math.abs(this.fokus.zoom - this.kamera.zoom) < 0.01) this.fokus = null;
    }
    const tg = this.kontrol.target;
    const batas = v(THREE.MathUtils.clamp(tg.x, -6, 6.5), THREE.MathUtils.clamp(tg.z, -4.5, 6), THREE.MathUtils.clamp(tg.y, 0.2, 2));
    if (!batas.equals(tg)) {
      const koreksi = batas.clone().sub(tg);
      tg.add(koreksi);
      this.kamera.position.add(koreksi);
    }

    this.kontrol.update();
    this.renderer.render(this.scene, this.kamera);
  };

  hancur(): void {
    cancelAnimationFrame(this.bingkai);
    window.removeEventListener('resize', this.ukur);
    this.pengamat.disconnect();
    const el = this.renderer.domElement;
    el.removeEventListener('pointerdown', this.mulaiKlik);
    el.removeEventListener('pointerup', this.selesaiKlik);
    el.removeEventListener('pointermove', this.gerakPointer);
    el.removeEventListener('pointerleave', this.keluarPointer);
    el.removeEventListener('dblclick', this.klikGanda);
    this.kontrol.dispose();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
      else mat?.dispose();
    });
    this.renderer.dispose();
    this.suara.diam();
    el.remove();
  }
}

/** Pratinjau satu tokoh berputar pelan, dipakai di layar pilih karakter. */
export class PratinjauTokoh {
  private scene = new THREE.Scene();
  private kamera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  private renderer: THREE.WebGLRenderer;
  private tokoh: Tokoh | null = null;
  private bingkai = 0;
  private waktu = 0;
  private lalu = performance.now();
  private pengamat: ResizeObserver;

  constructor(private wadah: HTMLElement, gaya: GayaTokoh) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.shadowMap.enabled = true;
    wadah.appendChild(this.renderer.domElement);
    this.kamera.position.set(0, 1.2, 3.6);
    this.kamera.lookAt(0, 0.72, 0);
    this.scene.add(new THREE.HemisphereLight(0xfff6e6, 0x8a7a66, 1.6));
    const mat = new THREE.DirectionalLight(0xffffff, 1.6);
    mat.position.set(2, 4, 3);
    mat.castShadow = true;
    this.scene.add(mat);
    const lantai = new THREE.Mesh(new THREE.CircleGeometry(0.9, 40), new THREE.MeshStandardMaterial({ color: 0xe9dcc2, roughness: 0.9 }));
    lantai.rotation.x = -Math.PI / 2;
    lantai.receiveShadow = true;
    this.scene.add(lantai);
    this.ganti(gaya);
    this.pengamat = new ResizeObserver(() => this.ukur());
    this.pengamat.observe(wadah);
    this.ukur();
    this.putar();
  }

  private ukur(): void {
    const w = Math.max(1, this.wadah.clientWidth);
    const h = Math.max(1, this.wadah.clientHeight);
    this.renderer.setSize(w, h, false);
    this.kamera.aspect = w / h;
    this.kamera.updateProjectionMatrix();
  }

  ganti(gaya: GayaTokoh): void {
    if (this.tokoh) {
      this.scene.remove(this.tokoh.grup);
      this.tokoh.grup.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
      });
    }
    this.tokoh = new Tokoh(gaya);
    this.tokoh.taruh(new THREE.Vector3(0, 0, 0), 0.35);
    this.tokoh.gembira = 0.6;
    this.scene.add(this.tokoh.grup);
  }

  private putar = (): void => {
    this.bingkai = requestAnimationFrame(this.putar);
    const kini = performance.now();
    const dt = Math.min(0.05, (kini - this.lalu) / 1000);
    this.lalu = kini;
    this.waktu += dt;
    if (this.tokoh) {
      this.tokoh.update(dt, this.waktu);
      this.tokoh.grup.rotation.y = Math.sin(this.waktu * 0.6) * 0.7;
    }
    this.renderer.render(this.scene, this.kamera);
  };

  hancur(): void {
    cancelAnimationFrame(this.bingkai);
    this.pengamat.disconnect();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
    });
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
