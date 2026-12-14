import { angkaSingkat } from './angka';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { SimulasiState } from './mesin/tipe';
import {
  FASILITAS, HALTE, LEVEL_TOL, LOKASI, PROYEK_KOTA, WAKTU_ANTAR, billboardAktif, cabangDi, daftarCabang, fasilitasBerkontrak,
  hargaAmbilAlih, hari, infoAcaraKawasan, infoKota, kalender, kotaTerbuka, level, pasarMalamAktif, waktuHari, type IdFasilitas, type Lokasi,
} from './mesin/simulasi';
import { hiasanEvent, natalAktif } from './musim';

/*
 * Peta kota 3D, kota kecil yang sehat dan hijau.
 * - Kota 5 × 5 blok dengan jalan, trotoar, dan marka. Tiap blok punya 4 petak.
 * - Blok tetap: alun-alun berair mancur, dua sekolah, dan kompleks olahraga.
 *   Petak lain diacak: rumah, ruko, gedung rendah, ruang terbuka hijau, lapangan, taman.
 * - Di luar kota: danau dengan jalur lari dan perahu bebek di timur, rel dan kereta
 *   di barat, sawah di utara, dan bandara kecil di selatan dengan pesawat lepas landas.
 * - Ratusan pejalan kaki dan pelari menyusuri trotoar, alun-alun, dan tepi danau.
 * - Lahan yang dijual berpagar dengan papan "DIJUAL"; setelah dibeli berdiri gedung laundry.
 * Tata kota diacak dari benih permainan, jadi tetap sama setiap kali dibuka.
 */

interface Opsi {
  onPilihLahan: (id: string) => void;
  /** Bangunan kota diketuk (bank, kantor pajak, hotel, dan lainnya). */
  onFasilitas?: (id: IdFasilitas) => void;
  /** Keterangan singkat, misalnya saat warga diketuk. */
  onInfo?: (teks: string) => void;
  /** Kota yang ditampilkan. Bawaan: kota cabang aktif. */
  kota?: string;
}

const NAMA_WARGA = ['Pak Darto', 'Bu Sri', 'Mbak Lina', 'Mas Yoga', 'Dek Rara', 'Om Hendra', 'Tante Wati', 'Kak Nisa', 'Pak RT Joko', 'Bu Endang', 'Bang Ucok', 'Neng Euis', 'Koh Ahong', 'Mas Bayu', 'Mbak Tari', 'Pak Made'];

function silinderP(r: number, h: number, warna: number): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 10), bahan(warna));
  m.castShadow = true;
  return m;
}

const PITCH = 12;
const BLOK = 10;
const PETAK = 4.4;
const N = 2; // blok -N..N

type Distrik = Lokasi['distrik'];
/** Isi petak selain distrik lahan: ruang terbuka hijau, lapangan olahraga kecil, atau kebun pohon. */
type IsiPetak = Distrik | 'pohon' | 'rth' | 'lapangan';

/** Blok tanpa lahan yang isinya ditetapkan supaya kota punya pusat hijau dan fasilitas umum. */
const BLOK_TETAP: Record<string, 'alun' | 'sekolah' | 'olahraga'> = {
  '0,1': 'alun',
  '-1,-1': 'sekolah',
  '1,1': 'sekolah',
  '0,-2': 'olahraga',
};

/** Batas kota (tepi aspal). */
const TEPI = PITCH * (N + 0.5) + 1;
/** Rel kereta di barat kota, danau di timur, sawah di utara, bandara di selatan. */
const X_REL = -TEPI - 6;
const DANAU = { x: TEPI + 20, z: -4, rx: 13, rz: 19 };
const Z_BANDARA = TEPI + 22;

/** Jalur pejalan kaki: keliling blok (persegi) atau elips (taman, danau, lintasan lari). */
type Jalur =
  | { jenis: 'kotak'; cx: number; cz: number; h: number }
  | { jenis: 'elips'; cx: number; cz: number; rx: number; rz: number };

interface Pejalan {
  jalur: Jalur;
  u: number;
  laju: number;
  arah: number;
  geser: number;
  skala: number;
  lari: boolean;
  fase: number;
}

function titikJalurPejalan(j: Jalur, u: number, geser: number): { x: number; z: number; sudut: number } {
  const t = ((u % 1) + 1) % 1;
  if (j.jenis === 'elips') {
    const a = t * Math.PI * 2;
    const rx = j.rx + geser;
    const rz = j.rz + geser;
    return { x: j.cx + Math.cos(a) * rx, z: j.cz + Math.sin(a) * rz, sudut: Math.atan2(-Math.sin(a) * rx, Math.cos(a) * rz) };
  }
  const h = j.h + geser;
  const sisi = 2 * h;
  const s = t * sisi * 4;
  const k = Math.floor(s / sisi);
  const d = s - k * sisi;
  if (k === 0) return { x: j.cx - h + d, z: j.cz - h, sudut: Math.PI / 2 };
  if (k === 1) return { x: j.cx + h, z: j.cz - h + d, sudut: 0 };
  if (k === 2) return { x: j.cx + h - d, z: j.cz + h, sudut: -Math.PI / 2 };
  return { x: j.cx - h, z: j.cz + h - d, sudut: Math.PI };
}

function acakBenih(benih: number): () => number {
  let a = benih >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function bahan(warna: number, opsi: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color: warna, roughness: 0.85, metalness: 0, ...opsi });
}

function kotak(w: number, h: number, d: number, mat: THREE.Material, y = 0): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.y = y + h / 2;
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function kanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  return [cv, cv.getContext('2d') as CanvasRenderingContext2D];
}

function tekstur(cv: HTMLCanvasElement): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function kotakBulat(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

/** Pusat petak di dunia. Petak 0 kiri-belakang, 1 kanan-belakang, 2 kiri-depan, 3 kanan-depan. */
function pusatPetak(bx: number, bz: number, petak: number): THREE.Vector3 {
  const o = (PETAK + 0.6) / 2;
  return new THREE.Vector3(bx * PITCH + (petak % 2 ? o : -o), 0, bz * PITCH + (petak >= 2 ? o : -o));
}

export function posisiLahan(l: Lokasi): THREE.Vector3 {
  return pusatPetak(l.blok[0], l.blok[1], l.petak);
}

/** Harga di peta memakai satuan yang sama dengan seluruh permainan. */
function hargaPeta(n: number): string {
  return `Rp ${angkaSingkat(n)}`;
}

const WARNA_DINDING = [0xf1e6d2, 0xe8d2b0, 0xd9c7a6, 0xc9d6d0, 0xe5c7b8, 0xf2ddc0, 0xcfd8e3, 0xe0d5c0];
const WARNA_ATAP = [0xb4593c, 0x8a3f2c, 0x6e4b3a, 0x46576b, 0x9b6a3c];
const WARNA_TENDA = [0xd65a4a, 0x2f7a6b, 0xe0a83c, 0x3d6aa8, 0x8b5aa0];

interface Mobil {
  grup: THREE.Group;
  sumbu: 'x' | 'z';
  garis: number;
  arah: number;
  laju: number;
  pos: number;
  /** Angkot berhenti sebentar di halte. */
  angkot?: boolean;
  tunggu?: number;
}

interface Lahan {
  l: Lokasi;
  grup: THREE.Group;
  dijual: THREE.Group;
  laundry: THREE.Group;
  label: { sprite: THREE.Sprite; c: CanvasRenderingContext2D; tekstur: THREE.CanvasTexture; kunci: string };
  papan: { c: CanvasRenderingContext2D; tekstur: THREE.CanvasTexture; kunci: string };
  saingan: THREE.Group;
  papanSaingan: { c: CanvasRenderingContext2D; tekstur: THREE.CanvasTexture; kunci: string };
  acara: { grup: THREE.Group; sprite: THREE.Sprite; c: CanvasRenderingContext2D; tekstur: THREE.CanvasTexture; kunci: string };
}

/** Kurir yang sedang mengantar dari cabang ke rumah pelanggan. */
interface Kurir {
  grup: THREE.Group;
  pin: THREE.Group;
  jalur: THREE.Vector3[];
  panjang: number[];
  bebas: number;
  dipakai: boolean;
}

/** Koordinat jalan terdekat (jalan ada di tengah antar blok). */
function jalanTerdekat(x: number): number {
  return (Math.round(x / PITCH - 0.5) + 0.5) * PITCH;
}

function hashKurir(teks: string): number {
  let h = 2166136261;
  for (let i = 0; i < teks.length; i += 1) {
    h ^= teks.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export class PetaKota {
  private wadah: HTMLElement;
  private opsi: Opsi;
  private scene = new THREE.Scene();
  private kamera: THREE.OrthographicCamera;
  private renderer: THREE.WebGLRenderer;
  private kontrol: OrbitControls;
  private hemi: THREE.HemisphereLight;
  private matahari: THREE.DirectionalLight;
  private jam = new THREE.Clock();
  private bingkai = 0;
  private acak: () => number;
  /** Kota yang digambar dan tingkat kemewahannya: 0 kota awal, 1 Permata, 2 Mahkota. */
  private kota = 'asri';
  private mewah = 0;
  private lahanKota: Lokasi[] = [];
  private lahan = new Map<string, Lahan>();
  private mobil: Mobil[] = [];
  private jendela: THREE.MeshStandardMaterial[] = [];
  private lampuJalan: THREE.MeshStandardMaterial;
  private penanda: THREE.Group;
  private cincin: THREE.Mesh;
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private turun: { x: number; y: number } | null = null;
  private hover: string | null = null;
  private dipilih: string | null = null;
  private menit = 0;
  private aktif = 'pusat';
  private fokus: THREE.Vector3 | null = null;
  private pengamat: ResizeObserver;
  /** Pusat petak rumah dan apartemen, tujuan kurir. */
  private rumah: THREE.Vector3[] = [];
  private kurir = new Map<string, Kurir>();
  private waktuUpdate = performance.now();
  private sim: SimulasiState | null = null;
  private jalurPejalan: Array<{ jalur: Jalur; jumlah: number; lari?: boolean; skala?: number }> = [];
  private pejalan: Pejalan[] = [];
  private badanPejalan!: THREE.InstancedMesh;
  private kepalaPejalan!: THREE.InstancedMesh;
  private kereta!: THREE.Group;
  private keretaPos = -120;
  private keretaTunggu = 0;
  private pesawat: Array<{ grup: THREE.Group; lampu: THREE.MeshStandardMaterial; mode: 'lepas' | 'lintas'; t: number; durasi: number; jeda: number; dari: THREE.Vector3; ke: THREE.Vector3 }> = [];
  private perahu: Array<{ grup: THREE.Group; u: number; laju: number; rx: number; rz: number }> = [];
  private airMancur: THREE.Mesh[] = [];
  private matriks = new THREE.Matrix4();
  private kuat = new THREE.Quaternion();
  private skalaV = new THREE.Vector3();
  private posV = new THREE.Vector3();
  private fasilitas = new Map<IdFasilitas, { grup: THREE.Group; lencana: THREE.Sprite }>();
  private proyek: Array<{ minLevel: number; bangun: THREE.Group; jadi: THREE.Group }> = [];
  private pasarMalam: THREE.Group | null = null;
  private bianglala: THREE.Group | null = null;
  private tol: THREE.Group | null = null;
  private mobilTol: Array<{ m: THREE.Mesh; arah: number }> = [];
  private ekstra = new Map<string, { kuasa: THREE.Mesh; iklan: THREE.Group; iklanC: CanvasRenderingContext2D; iklanT: THREE.CanvasTexture; iklanKunci: string; renov: THREE.Group }>();
  private halte: THREE.Vector3[] = [];
  private gerobak: Array<{ grup: THREE.Group; jalur: Jalur; u: number; laju: number; arah: number }> = [];
  private kucingLiar: Array<{ grup: THREE.Group; jalur: Jalur; u: number; laju: number }> = [];
  private merpati: Array<{ m: THREE.Mesh; x: number; z: number; fase: number }> = [];
  private bebek: Array<{ grup: THREE.Group; u: number; laju: number }> = [];
  private hujanPeta!: THREE.LineSegments;
  private layangan: THREE.Group[] = [];
  private warungMalam: THREE.Group | null = null;
  private hiasan: { natal?: THREE.Group; lebaran?: THREE.Group; agustus?: THREE.Group; imlek?: THREE.Group; halloween?: THREE.Group; 'tahun-baru'?: THREE.Group } = {};
  private kembangApi: Array<{ titik: THREE.Points; pusat: THREE.Vector3; fase: number; arah: Float32Array }> = [];
  private lampuNatal: THREE.MeshStandardMaterial[] = [];
  private kurirSaingan = new Map<string, Kurir>();
  /** Rumah dan kendaraan pemilik di kota ini. */
  private rumahPemilik: { rumah: THREE.Group; mobil: THREE.Group; sport: THREE.Group; heli: THREE.Group; baling: THREE.Object3D; idRumah: string } | null = null;

  constructor(wadah: HTMLElement, sim: SimulasiState, opsi: Opsi) {
    this.wadah = wadah;
    this.opsi = opsi;
    this.kota = opsi.kota ?? infoAman(sim.lokasi).kota;
    this.mewah = Math.max(0, KOTA_URUT.indexOf(this.kota));
    this.lahanKota = LOKASI.filter((l) => l.kota === this.kota);
    this.acak = acakBenih((sim.benih ?? 1) * 7919 + 17 + this.mewah * 104729);
    this.aktif = sim.lokasi;
    this.scene.background = new THREE.Color(0xbfdcea);

    const w = Math.max(1, wadah.clientWidth);
    const h = Math.max(1, wadah.clientHeight);
    this.kamera = new THREE.OrthographicCamera(-20, 20, 15, -15, 0.1, 400);
    this.sesuaikan(w, h);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    wadah.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.touchAction = 'none';

    const awal = posisiLahan(infoAman(this.aktif).kota === this.kota ? infoAman(this.aktif) : this.lahanKota[0]);
    this.kamera.position.set(awal.x + 34, 40, awal.z + 34);
    this.kontrol = new OrbitControls(this.kamera, this.renderer.domElement);
    this.kontrol.target.copy(awal);
    this.kontrol.enableDamping = true;
    this.kontrol.dampingFactor = 0.08;
    this.kontrol.screenSpacePanning = false;
    this.kontrol.minPolarAngle = 0.35;
    this.kontrol.maxPolarAngle = 1.15;
    this.kontrol.minZoom = 0.45;
    this.kontrol.maxZoom = 3.5;
    // Di ponsel satu jari menggeser peta, dua jari memutar dan zoom.
    this.kontrol.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE };
    this.kontrol.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };
    this.kontrol.addEventListener('start', () => { this.fokus = null; });
    this.kontrol.update();

    this.hemi = new THREE.HemisphereLight(0xffffff, 0x9fae88, 1.5);
    this.scene.add(this.hemi);
    this.matahari = new THREE.DirectionalLight(0xffffff, 1.8);
    this.matahari.castShadow = true;
    this.matahari.shadow.mapSize.set(2048, 2048);
    const sc = this.matahari.shadow.camera;
    sc.left = -40;
    sc.right = 40;
    sc.top = 40;
    sc.bottom = -40;
    sc.near = 1;
    sc.far = 140;
    this.matahari.shadow.bias = -0.0006;
    this.matahari.shadow.normalBias = 0.04;
    this.scene.add(this.matahari, this.matahari.target);

    this.lampuJalan = bahan(0xfff1c2, { emissive: 0xffd27a, emissiveIntensity: 0 });
    if (this.mewah > 0) this.scene.background = new THREE.Color(this.mewah === 2 ? 0xd9e6f2 : 0xc6e0f0);

    this.bangunJalan();
    this.bangunBlok();
    this.bangunTepiKota();
    this.bangunMobil();
    this.bangunPejalan();
    this.bangunTambahanLahan();
    this.bangunLaluLintasKota();
    this.bangunHewan();
    this.bangunCuacaPeta();
    this.bangunWarungMalam();
    this.bangunTol();
    this.bangunHiasanKota();
    this.bangunRumahPemilik();

    this.penanda = this.buatPenanda();
    this.scene.add(this.penanda);
    this.cincin = new THREE.Mesh(
      new THREE.RingGeometry(2.9, 3.25, 48),
      new THREE.MeshBasicMaterial({ color: 0xffc94d, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }),
    );
    this.cincin.rotation.x = -Math.PI / 2;
    this.cincin.position.y = 0.3;
    this.cincin.visible = false;
    this.scene.add(this.cincin);

    const el = this.renderer.domElement;
    el.addEventListener('pointerdown', this.mulaiKlik);
    el.addEventListener('pointerup', this.selesaiKlik);
    el.addEventListener('pointermove', this.gerakPointer);
    this.pengamat = new ResizeObserver(() => this.ukur());
    this.pengamat.observe(wadah);
    this.perbarui(sim);
    this.animasi();
  }

  /* ---------------- kamera ---------------- */

  private sesuaikan(w: number, h: number): void {
    const aspek = w / h;
    const t = aspek < 1 ? 24 / aspek : 34;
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
    this.fokus = posisiLahan(infoAman(this.aktif));
    this.kamera.zoom = 1;
    this.kamera.updateProjectionMatrix();
  }

  /** Menggeser kamera ke lahan tertentu dan menandainya. */
  sorotLahan(id: string | null): void {
    this.dipilih = id;
    if (!id) return;
    const p = posisiLahan(infoAman(id));
    this.fokus = p;
    if (this.kamera.zoom < 1.2) {
      this.kamera.zoom = 1.4;
      this.kamera.updateProjectionMatrix();
    }
  }

  /* ---------------- kota ---------------- */

  private bangunJalan(): void {
    const luas = PITCH * (2 * N + 1) + 40;
    const rumput = this.mewah === 3
      ? new THREE.Mesh(new THREE.PlaneGeometry(luas + 6, luas + 6), bahan(0x3a4252, { metalness: 0.6, roughness: 0.5 }))
      : new THREE.Mesh(new THREE.PlaneGeometry(luas + 80, luas + 80), bahan(0x9bb57a));
    rumput.rotation.x = -Math.PI / 2;
    rumput.position.y = -0.02;
    rumput.receiveShadow = true;
    this.scene.add(rumput);

    const ukuranKota = PITCH * (2 * N + 1) + 2;
    const aspal = new THREE.Mesh(new THREE.PlaneGeometry(ukuranKota, ukuranKota), bahan(0x5b5f66, { roughness: 0.95 }));
    aspal.rotation.x = -Math.PI / 2;
    aspal.receiveShadow = true;
    this.scene.add(aspal);

    // Marka putus-putus di tengah tiap jalan.
    const garis: number[] = [];
    for (let i = -N - 1; i <= N; i += 1) garis.push((i + 0.5) * PITCH);
    const batas = ukuranKota / 2;
    const dash = new THREE.BoxGeometry(0.9, 0.02, 0.12);
    const matDash = bahan(0xf3efe3);
    const posisi: THREE.Matrix4[] = [];
    for (const g of garis) {
      for (let t = -batas + 1; t < batas - 0.5; t += 2) {
        if (garis.some((g2) => Math.abs(t - g2) < 1.4)) continue;
        posisi.push(new THREE.Matrix4().makeTranslation(t, 0.02, g));
        posisi.push(new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(g, 0.02, t));
      }
    }
    const im = new THREE.InstancedMesh(dash, matDash, posisi.length);
    posisi.forEach((m, i) => im.setMatrixAt(i, m));
    this.scene.add(im);

    // Zebra cross di beberapa perempatan.
    const zebra = new THREE.BoxGeometry(0.28, 0.02, 1.4);
    const posZ: THREE.Matrix4[] = [];
    for (const gx of garis) {
      for (const gz of garis) {
        if (this.acak() < 0.55) continue;
        for (let k = -3; k <= 3; k += 1) posZ.push(new THREE.Matrix4().makeTranslation(gx + k * 0.42, 0.025, gz + 1.9));
      }
    }
    const imZ = new THREE.InstancedMesh(zebra, matDash, posZ.length);
    posZ.forEach((m, i) => imZ.setMatrixAt(i, m));
    this.scene.add(imZ);

    // Lampu jalan di sudut blok.
    const tiang = new THREE.CylinderGeometry(0.05, 0.06, 1.8, 6);
    const matTiang = this.mewah > 0 ? bahan(0xc9a227, { metalness: 0.7, roughness: 0.35 }) : bahan(0x3f4246);
    const kepala = new THREE.SphereGeometry(0.16, 10, 8);
    for (let bx = -N; bx <= N; bx += 1) {
      for (let bz = -N; bz <= N; bz += 1) {
        for (const [sx, sz] of [[-1, -1], [1, 1]]) {
          const g = new THREE.Group();
          const t = new THREE.Mesh(tiang, matTiang);
          t.position.y = 0.9;
          const k = new THREE.Mesh(kepala, this.lampuJalan);
          k.position.y = 1.85;
          g.add(t, k);
          g.position.set(bx * PITCH + sx * (BLOK / 2 - 0.25), 0.15, bz * PITCH + sz * (BLOK / 2 - 0.25));
          this.scene.add(g);
        }
      }
    }
  }

  private bangunBlok(): void {
    const lahanDiBlok = new Map<string, Lokasi[]>();
    for (const l of this.lahanKota) {
      const k = `${l.blok[0]},${l.blok[1]}`;
      lahanDiBlok.set(k, [...(lahanDiBlok.get(k) ?? []), l]);
    }
    const trotoar = bahan(0xcfc8ba);
    for (let bx = -N; bx <= N; bx += 1) {
      for (let bz = -N; bz <= N; bz += 1) {
        const dasar = kotak(BLOK, 0.15, BLOK, trotoar);
        dasar.position.set(bx * PITCH, 0, bz * PITCH);
        dasar.castShadow = false;
        this.scene.add(dasar);

        const lahan = lahanDiBlok.get(`${bx},${bz}`) ?? [];
        // Pejalan kaki menyusuri trotoar tiap blok.
        this.jalurPejalan.push({ jalur: { jenis: 'kotak', cx: bx * PITCH, cz: bz * PITCH, h: BLOK / 2 - 0.16 }, jumlah: 3 + Math.floor(this.acak() * 2) });
        const tetap = lahan.length === 0 ? BLOK_TETAP[`${bx},${bz}`] : undefined;
        if (tetap) {
          if (tetap === 'alun') this.bangunAlun(bx * PITCH, bz * PITCH);
          else if (tetap === 'olahraga') this.bangunOlahraga(bx * PITCH, bz * PITCH);
          else this.bangunSekolah(bx * PITCH, bz * PITCH, bx > 0 ? 'SMP' : 'SD');
          continue;
        }
        const tetangga = this.lahanKota.find((l) => Math.abs(l.blok[0] - bx) + Math.abs(l.blok[1] - bz) === 1);
        const jauh = Math.max(Math.abs(bx), Math.abs(bz));
        // Taman kota mengambil satu blok penuh sebagai lapangan hijau di luar lahannya.
        for (let p = 0; p < 4; p += 1) {
          const pusat = pusatPetak(bx, bz, p);
          const l = lahan.find((x) => x.petak === p);
          if (l) {
            this.bangunLahan(l, pusat);
            continue;
          }
          const fas = FASILITAS.find((f) => f.blok[0] === bx && f.blok[1] === bz && f.petak === p);
          if (fas) {
            this.bangunFasilitas(fas, pusat);
            continue;
          }
          const pr = PROYEK_KOTA.find((x) => x.blok[0] === bx && x.blok[1] === bz && x.petak === p);
          if (pr) {
            this.bangunProyek(pr, pusat);
            continue;
          }
          let d: IsiPetak;
          // Separuh petak di blok berlahan ikut suasana lahannya, sisanya diacak supaya tetap hijau.
          if (lahan.length) d = this.acak() < 0.5 ? lahan[0].distrik : this.distrikAcak(jauh);
          else if (tetangga && this.acak() < 0.35) d = tetangga.distrik;
          else d = this.distrikAcak(jauh);
          this.bangunPetak(d, pusat);
        }
      }
    }
  }

  /** Kota sehat: bangunan tinggi sedikit, banyak ruang hijau dan lapangan. */
  private distrikAcak(jauh: number): IsiPetak {
    const r = this.acak();
    // Kota mewah lebih padat gedung kaca dan apartemen, tetap dengan taman.
    if (this.mewah > 0) {
      if (jauh === 0) return r < 0.55 ? 'gedung' : r < 0.75 ? 'ruko' : 'taman';
      return r < 0.35 ? 'gedung' : r < 0.6 ? 'apartemen' : r < 0.72 ? 'ruko' : r < 0.85 ? 'rth' : r < 0.93 ? 'taman' : 'rumah';
    }
    if (jauh === 0) return r < 0.22 ? 'gedung' : r < 0.55 ? 'ruko' : r < 0.75 ? 'rth' : 'taman';
    if (jauh === 1) return r < 0.08 ? 'gedung' : r < 0.26 ? 'ruko' : r < 0.32 ? 'apartemen' : r < 0.6 ? 'rumah' : r < 0.78 ? 'rth' : r < 0.9 ? 'lapangan' : 'taman';
    return r < 0.48 ? 'rumah' : r < 0.56 ? 'ruko' : r < 0.74 ? 'rth' : r < 0.84 ? 'lapangan' : 'pohon';
  }

  private alas(pusat: THREE.Vector3, warna: number): void {
    const a = kotak(PETAK, 0.06, PETAK, bahan(warna));
    a.castShadow = false;
    a.position.set(pusat.x, 0.15, pusat.z);
    this.scene.add(a);
  }

  /** Bahan jendela dengan sebagian kamar menyala saat malam. */
  private bahanJendela(kolom: number, baris: number, dasar: number): THREE.MeshStandardMaterial {
    const [cv, c] = kanvas(128, 128);
    const [cvN, cN] = kanvas(128, 128);
    c.fillStyle = `#${dasar.toString(16).padStart(6, '0')}`;
    c.fillRect(0, 0, 128, 128);
    cN.fillStyle = '#000';
    cN.fillRect(0, 0, 128, 128);
    const lw = 128 / kolom;
    const lh = 128 / baris;
    for (let i = 0; i < kolom; i += 1) {
      for (let j = 0; j < baris; j += 1) {
        const x = i * lw + lw * 0.18;
        const y = j * lh + lh * 0.2;
        c.fillStyle = '#5d7d92';
        c.fillRect(x, y, lw * 0.64, lh * 0.55);
        c.fillStyle = 'rgba(255,255,255,0.25)';
        c.fillRect(x, y, lw * 0.2, lh * 0.55);
        if (this.acak() < 0.55) {
          cN.fillStyle = this.acak() < 0.8 ? '#ffd88a' : '#cfe6ff';
          cN.fillRect(x, y, lw * 0.64, lh * 0.55);
        }
      }
    }
    const m = bahan(0xffffff, { map: tekstur(cv), emissiveMap: tekstur(cvN), emissive: 0xffffff, emissiveIntensity: 0 });
    this.jendela.push(m);
    return m;
  }

  private gedung(lebar: number, tinggi: number, dalam: number, dasar: number, lantai: number): THREE.Group {
    const g = new THREE.Group();
    const sisi = this.bahanJendela(Math.max(2, Math.round(lebar * 1.2)), lantai, dasar);
    const sisiD = this.bahanJendela(Math.max(2, Math.round(dalam * 1.2)), lantai, dasar);
    const atas = bahan(dasar);
    const m = new THREE.Mesh(new THREE.BoxGeometry(lebar, tinggi, dalam), [sisiD, sisiD, atas, atas, sisi, sisi]);
    m.position.y = tinggi / 2;
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
    return g;
  }

  private pohon(x: number, z: number, skala = 1): THREE.Group {
    const g = new THREE.Group();
    if (this.mewah > 0) {
      // Pohon palem di kota mewah.
      const batang = new THREE.Mesh(new THREE.CylinderGeometry(0.06 * skala, 0.1 * skala, 1.6 * skala, 6), bahan(0x8a6a44));
      batang.position.y = 0.8 * skala;
      batang.castShadow = true;
      g.add(batang);
      const daun = bahan(0x3f8a3a);
      for (let i = 0; i < 6; i += 1) {
        const pelepah = kotak(0.9 * skala, 0.04, 0.22 * skala, daun);
        pelepah.position.set(Math.cos((i / 6) * Math.PI * 2) * 0.38 * skala, 1.6 * skala, Math.sin((i / 6) * Math.PI * 2) * 0.38 * skala);
        pelepah.rotation.y = -(i / 6) * Math.PI * 2;
        pelepah.rotation.z = -0.35;
        g.add(pelepah);
      }
      g.position.set(x, 0.2, z);
      return g;
    }
    const batang = kotak(0.14 * skala, 0.6 * skala, 0.14 * skala, bahan(0x6b4a2e));
    const daun = new THREE.Mesh(
      this.acak() < 0.5 ? new THREE.SphereGeometry(0.55 * skala, 10, 8) : new THREE.ConeGeometry(0.5 * skala, 1.3 * skala, 8),
      bahan([0x5d8a45, 0x6f9b4f, 0x4f7a3c][Math.floor(this.acak() * 3)]),
    );
    daun.position.y = 0.6 * skala + 0.45 * skala;
    daun.castShadow = true;
    g.add(batang, daun);
    g.position.set(x, 0.2, z);
    return g;
  }

  private pilih<T>(xs: readonly T[]): T {
    return xs[Math.floor(this.acak() * xs.length)];
  }

  private bangunPetak(d: IsiPetak, p: THREE.Vector3): void {
    const r = () => this.acak();
    const g = new THREE.Group();
    g.position.set(p.x, 0.2, p.z);
    g.rotation.y = Math.floor(r() * 4) * (Math.PI / 2);
    const sisaPohon = (n: number) => {
      for (let i = 0; i < n; i += 1) {
        const t = this.pohon((r() - 0.5) * 3.6, (r() - 0.5) * 3.6, 0.7 + r() * 0.5);
        t.position.y = 0;
        g.add(t);
      }
    };
    switch (d) {
      case 'rumah': {
        this.rumah.push(p.clone());
        this.alas(p, 0x9fbf7f);
        const lebar = 2.2 + r() * 0.9;
        const tinggi = 1.3 + r() * 0.6;
        const dinding = kotak(lebar, tinggi, lebar * 0.85, bahan(this.pilih(WARNA_DINDING)));
        const atap = new THREE.Mesh(new THREE.ConeGeometry(lebar * 0.82, 1.1, 4), bahan(this.pilih(WARNA_ATAP)));
        atap.rotation.y = Math.PI / 4;
        atap.scale.z = 0.85;
        atap.position.y = tinggi + 0.55;
        atap.castShadow = true;
        const pintu = kotak(0.42, 0.8, 0.05, bahan(0x6b4a2e));
        pintu.position.z = (lebar * 0.85) / 2;
        const jendela = kotak(0.5, 0.4, 0.05, bahan(0x8fb7c4, { emissive: 0xffd88a, emissiveIntensity: 0 }));
        this.jendela.push(jendela.material as THREE.MeshStandardMaterial);
        jendela.position.set(lebar * 0.26, 0.6, (lebar * 0.85) / 2);
        g.add(dinding, atap, pintu, jendela);
        if (r() < 0.6) {
          const pagar = kotak(PETAK - 0.4, 0.35, 0.06, bahan(0xf4efe4));
          pagar.position.z = PETAK / 2 - 0.3;
          g.add(pagar);
        }
        sisaPohon(1 + Math.floor(r() * 2));
        break;
      }
      case 'ruko': {
        this.alas(p, 0xbdb5a7);
        const lantai = 2 + Math.floor(r() * 2) + this.mewah;
        const tinggi = lantai * 1.15;
        const b = this.gedung(3.8, tinggi, 3, this.pilih(WARNA_DINDING), lantai);
        b.position.z = -0.3;
        const tenda = kotak(3.9, 0.12, 0.9, bahan(this.pilih(WARNA_TENDA)));
        tenda.position.set(0, 1.0, 1.55);
        tenda.rotation.x = 0.2;
        g.add(b, tenda);
        break;
      }
      case 'gedung': {
        this.alas(p, 0xa9a59c);
        const lantai = 3 + Math.floor(r() * 3) + this.mewah * 4;
        const warnaKaca = this.mewah === 2 ? [0xd8c27a, 0xe6d6a8, 0x9fb7c9, 0xcfc2a0] : this.mewah === 1 ? [0x8fb3cc, 0xa9c3d6, 0x7f9fb8, 0xc3d3de] : [0xb8c4cf, 0xd6d0c4, 0x8e9aa6, 0xc9b79c];
        const b = this.gedung(3 + r() * 0.8, lantai * 0.85, 3 + r() * 0.8, this.pilih(warnaKaca), lantai);
        const puncak = this.mewah === 2
          ? new THREE.Mesh(new THREE.ConeGeometry(0.8, 1.6, 8), bahan(0xd4af37, { metalness: 0.7, roughness: 0.3 }))
          : kotak(1.2, 0.5, 1.2, bahan(0x6f747b));
        puncak.position.y = lantai * 0.85 + (this.mewah === 2 ? 0.8 : 0);
        g.add(b, puncak);
        break;
      }
      case 'apartemen': {
        this.rumah.push(p.clone());
        this.alas(p, 0xb7b0a2);
        const lantai = 5 + Math.floor(r() * 3) + this.mewah * 3;
        const b = this.gedung(3.9, lantai * 0.75, 2.6, this.pilih(this.mewah ? [0xf4efe4, 0xe9e2d2, 0xd9e2e8] : [0xe6d9c3, 0xd8c6b3, 0xcfd6dc]), lantai);
        g.add(b);
        for (let i = 1; i < lantai; i += 2) {
          const balkon = kotak(3.95, 0.06, 0.4, bahan(0xf7f4ee));
          balkon.position.set(0, i * 0.75, 1.45);
          g.add(balkon);
        }
        break;
      }
      case 'pasar': {
        this.alas(p, 0xc9b99a);
        for (let i = 0; i < 4; i += 1) {
          const x = (i % 2 ? 0.95 : -0.95);
          const z = (i >= 2 ? 0.95 : -0.95);
          const meja = kotak(1.5, 0.55, 1.1, bahan(0x8a5d36));
          meja.position.set(x, 0, z);
          const tenda = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.7, 4), bahan(this.pilih(WARNA_TENDA)));
          tenda.rotation.y = Math.PI / 4;
          tenda.position.set(x, 1.55, z);
          tenda.castShadow = true;
          const tiang = kotak(0.06, 1.2, 0.06, bahan(0x6b4a2e));
          tiang.position.set(x, 0, z);
          const isi = kotak(1.2, 0.18, 0.8, bahan(this.pilih([0xe0a83c, 0xd65a4a, 0x6f9b4f])), 0.55);
          isi.position.set(x, 0, z);
          g.add(meja, tenda, tiang, isi);
        }
        break;
      }
      case 'kampus': {
        this.alas(p, 0x8fb06e);
        const b = this.gedung(3.9, 2.6, 2.2, 0xe9e1d0, 3);
        b.position.z = -0.9;
        const atap = kotak(4.1, 0.2, 2.4, bahan(0x8a3f2c));
        atap.position.set(0, 2.6, -0.9);
        g.add(b, atap);
        for (let i = -1.5; i <= 1.5; i += 1) {
          const kolom = kotak(0.16, 1.3, 0.16, bahan(0xf7f4ee));
          kolom.position.set(i, 0, 0.35);
          g.add(kolom);
        }
        const tiang = kotak(0.05, 2.2, 0.05, bahan(0xdddddd));
        tiang.position.set(1.6, 0, 1.5);
        const bendera = kotak(0.6, 0.4, 0.02, bahan(0xd63a3a));
        bendera.position.set(1.9, 1.8, 1.5);
        g.add(tiang, bendera);
        break;
      }
      case 'stasiun': {
        this.alas(p, 0xb2aa9c);
        const b = kotak(4, 1.5, 2, bahan(0xe6d2b0));
        b.position.z = -0.6;
        const atap = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 4.2, 16, 1, false, 0, Math.PI), bahan(0x46576b, { side: THREE.DoubleSide }));
        atap.rotation.z = Math.PI / 2;
        atap.rotation.y = Math.PI / 2;
        atap.position.set(0, 1.5, -0.6);
        atap.castShadow = true;
        for (const x of [-0.55, 0.55]) {
          const rel = kotak(4.3, 0.05, 0.08, bahan(0x777777));
          rel.position.set(0, 0, 1.2 + x * 0.6);
          g.add(rel);
        }
        const kereta = kotak(3, 0.8, 0.75, bahan(0xd65a4a));
        kereta.position.set(-0.3, 0.05, 1.2);
        const jam = new THREE.Mesh(new THREE.CircleGeometry(0.3, 20), bahan(0xf7f4ee));
        jam.position.set(0, 1.15, 0.41);
        g.add(b, atap, kereta, jam);
        break;
      }
      case 'taman': {
        this.alas(p, 0x8dbb68);
        const kolam = new THREE.Mesh(new THREE.CircleGeometry(0.9, 24), bahan(0x6fa8c7, { roughness: 0.3 }));
        kolam.rotation.x = -Math.PI / 2;
        kolam.position.y = 0.02;
        const jalan = kotak(0.6, 0.02, PETAK - 0.2, bahan(0xd8cbb0));
        jalan.position.x = 1.3;
        const bangku = kotak(0.8, 0.3, 0.25, bahan(0x8a5d36));
        bangku.position.set(1.3, 0, -1.4);
        g.add(kolam, jalan, bangku);
        sisaPohon(4);
        break;
      }
      case 'rth': {
        // Ruang terbuka hijau: rumput, jalur setapak melingkar, bangku, dan taman bermain.
        this.alas(p, 0x8fc06a);
        const jalur = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.55, 32), bahan(0xdccfb2));
        jalur.rotation.x = -Math.PI / 2;
        jalur.position.y = 0.02;
        g.add(jalur);
        if (r() < 0.5) {
          // Ayunan dan perosotan.
          const merah = bahan(0xd65a4a);
          for (const x of [-0.45, 0.45]) {
            const kaki = kotak(0.06, 0.9, 0.06, bahan(0x3d6aa8));
            kaki.position.set(x, 0, 0);
            g.add(kaki);
          }
          const palang = kotak(1, 0.06, 0.06, bahan(0x3d6aa8), 0.9);
          const dudukan = kotak(0.3, 0.04, 0.18, merah, 0.35);
          const perosotan = kotak(0.3, 0.06, 1.1, bahan(0xe0a83c), 0.35);
          perosotan.rotation.x = 0.55;
          perosotan.position.set(0, 0, 0.9);
          g.add(palang, dudukan, perosotan);
        } else {
          const gazebo = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.5, 6), bahan(0x8a3f2c));
          gazebo.position.y = 1.15;
          gazebo.castShadow = true;
          const lantaiG = kotak(1.1, 0.1, 1.1, bahan(0xc9a77a));
          g.add(gazebo, lantaiG);
          for (const [x, z] of [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]]) {
            const tiang = kotak(0.06, 0.9, 0.06, bahan(0xf4efe4));
            tiang.position.set(x, 0, z);
            g.add(tiang);
          }
        }
        for (const [x, z] of [[1.7, 0], [-1.7, 0]]) {
          const bangku = kotak(0.25, 0.25, 0.8, bahan(0x8a5d36));
          bangku.position.set(x, 0, z);
          g.add(bangku);
        }
        for (let i = 0; i < 6; i += 1) {
          const a = (i / 6) * Math.PI * 2 + r();
          const t = this.pohon(Math.cos(a) * 1.95, Math.sin(a) * 1.95, 0.7 + r() * 0.4);
          t.position.y = 0;
          g.add(t);
        }
        this.jalurPejalan.push({ jalur: { jenis: 'elips', cx: p.x, cz: p.z, rx: 1.38, rz: 1.38 }, jumlah: 2 });
        break;
      }
      case 'lapangan': {
        // Lapangan basket atau bulu tangkis terbuka.
        this.alas(p, 0x8fc06a);
        const basket = r() < 0.5;
        const lantaiL = kotak(3.6, 0.04, 2.4, bahan(basket ? 0xc26b3c : 0x3f8f6a));
        const garis = bahan(0xf7f4ee);
        const tepiL = new THREE.Mesh(new THREE.EdgesGeometry(new THREE.BoxGeometry(3.3, 0.01, 2.1)), new THREE.LineBasicMaterial({ color: 0xf7f4ee }));
        tepiL.position.y = 0.06;
        const tengah = kotak(0.04, 0.01, 2.1, garis, 0.05);
        g.add(lantaiL, tepiL, tengah);
        if (basket) {
          for (const x of [-1.6, 1.6]) {
            const tiang = kotak(0.06, 1.3, 0.06, bahan(0x3f4246));
            tiang.position.x = x;
            const papan = kotak(0.04, 0.35, 0.55, bahan(0xf7f4ee), 1.15);
            papan.position.x = x * 0.97;
            g.add(tiang, papan);
          }
        } else {
          const jaring = kotak(0.03, 0.5, 2.2, bahan(0xf7f4ee, { transparent: true, opacity: 0.7 }), 0.3);
          g.add(jaring);
        }
        for (const x of [-1.9, 1.9]) {
          const t = this.pohon(x, 1.7, 0.75);
          t.position.y = 0;
          g.add(t);
        }
        break;
      }
      default: {
        this.alas(p, 0x93b672);
        sisaPohon(5);
      }
    }
    this.scene.add(g);
  }

  /** Alun-alun: rumput satu blok, jalur silang, air mancur, beringin, dan bangku. */
  private bangunAlun(cx: number, cz: number): void {
    const g = new THREE.Group();
    g.position.set(cx, 0.15, cz);
    const rumput = kotak(BLOK - 0.6, 0.06, BLOK - 0.6, bahan(0x86bd5e));
    rumput.castShadow = false;
    g.add(rumput);
    const matJalan = bahan(0xe2d6bb);
    for (const rot of [0, Math.PI / 2]) {
      const j = kotak(BLOK - 0.6, 0.02, 0.9, matJalan, 0.06);
      j.rotation.y = rot;
      g.add(j);
    }
    const cincin = new THREE.Mesh(new THREE.RingGeometry(2.7, 3.3, 48), matJalan);
    cincin.rotation.x = -Math.PI / 2;
    cincin.position.y = 0.09;
    g.add(cincin);
    // Air mancur bertingkat.
    const kolam = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.5, 0.35, 32), bahan(0xe9e2d2));
    kolam.position.y = 0.22;
    const air = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.05, 32), bahan(0x6fb7d6, { roughness: 0.15, metalness: 0.1 }));
    air.position.y = 0.38;
    const tiang = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, 0.9, 12), bahan(0xe9e2d2));
    tiang.position.y = 0.75;
    const mangkok = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.35, 0.18, 20), bahan(0xe9e2d2));
    mangkok.position.y = 1.2;
    g.add(kolam, air, tiang, mangkok);
    const matSemprot = bahan(0xcfeeff, { transparent: true, opacity: 0.75, roughness: 0.1 });
    for (let i = 0; i < 6; i += 1) {
      const sem = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.9, 6), matSemprot);
      const a = (i / 6) * Math.PI * 2;
      sem.position.set(Math.cos(a) * 0.35, 1.6, Math.sin(a) * 0.35);
      sem.rotation.z = Math.cos(a) * 0.5;
      sem.rotation.x = -Math.sin(a) * 0.5;
      sem.userData.dasarY = 1.6;
      g.add(sem);
      this.airMancur.push(sem);
    }
    // Beringin besar di empat sudut dan bangku di sepanjang jalur.
    for (const [x, z] of [[-3.2, -3.2], [3.2, -3.2], [-3.2, 3.2], [3.2, 3.2]]) {
      const t = this.pohon(x, z, 1.9);
      t.position.y = 0;
      g.add(t);
    }
    for (const [x, z, ry] of [[0, -2.1, 0], [0, 2.1, 0], [-2.1, 0, Math.PI / 2], [2.1, 0, Math.PI / 2]] as const) {
      for (const o of [-1.1, 1.1]) {
        const bangku = kotak(0.7, 0.25, 0.22, bahan(0x8a5d36));
        bangku.rotation.y = ry;
        bangku.position.set(x + (ry ? 0 : o), 0.06, z + (ry ? o : 0));
        g.add(bangku);
      }
    }
    this.scene.add(g);
    this.jalurPejalan.push({ jalur: { jenis: 'elips', cx, cz, rx: 3, rz: 3 }, jumlah: 10 });
    this.jalurPejalan.push({ jalur: { jenis: 'elips', cx, cz, rx: 1.75, rz: 1.75 }, jumlah: 3 });
  }

  /** Sekolah: gedung dua lantai berbentuk L, lapangan upacara dengan tiang bendera, dan pagar. */
  private bangunSekolah(cx: number, cz: number, jenjang: 'SD' | 'SMP'): void {
    const g = new THREE.Group();
    g.position.set(cx, 0.15, cz);
    const halaman = kotak(BLOK - 0.6, 0.06, BLOK - 0.6, bahan(0x93b672));
    halaman.castShadow = false;
    g.add(halaman);
    const warna = jenjang === 'SD' ? 0xf1e6d2 : 0xe6eef2;
    const atap = jenjang === 'SD' ? 0xb4593c : 0x46576b;
    const sayap = this.gedung(8.4, 2.4, 2.2, warna, 2);
    sayap.position.set(0, 0.06, -3.1);
    const sayap2 = this.gedung(2.2, 2.4, 4.6, warna, 2);
    sayap2.position.set(-3.1, 0.06, 0.3);
    const atap1 = kotak(8.8, 0.2, 2.6, bahan(atap), 2.46);
    atap1.position.z = -3.1;
    const atap2 = kotak(2.6, 0.2, 4.8, bahan(atap), 2.46);
    atap2.position.set(-3.1, 0, 0.3);
    g.add(sayap, sayap2, atap1, atap2);
    // Papan nama sekolah.
    const [cv, c] = kanvas(256, 64);
    c.fillStyle = jenjang === 'SD' ? '#b4593c' : '#1e3a5f';
    c.fillRect(0, 0, 256, 64);
    c.fillStyle = '#fff';
    c.font = 'bold 30px system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(`${jenjang} NEGERI ${jenjang === 'SD' ? '1' : '3'}`, 128, 34);
    const papan = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.75), new THREE.MeshBasicMaterial({ map: tekstur(cv) }));
    papan.position.set(0.6, 1.9, -1.99);
    g.add(papan);
    // Lapangan upacara dengan tiang bendera merah putih.
    const lapangan = kotak(5, 0.02, 4.2, bahan(0xcfc8ba), 0.06);
    lapangan.position.set(1.4, 0, 1.2);
    const tiang = kotak(0.07, 3, 0.07, bahan(0xdddddd), 0.08);
    tiang.position.set(1.4, 0, 1.2);
    const merah = kotak(0.8, 0.25, 0.02, bahan(0xd63a3a), 2.75);
    merah.position.set(1.82, 0, 1.2);
    const putih = kotak(0.8, 0.25, 0.02, bahan(0xf7f4ee), 2.5);
    putih.position.set(1.82, 0, 1.2);
    g.add(lapangan, tiang, merah, putih);
    // Pagar keliling dengan gerbang di depan.
    const matPagar = bahan(0x2f7a6b);
    for (const [x, z, w, d] of [[0, -4.55, 9, 0.08], [-4.55, 0, 0.08, 9], [4.55, 0, 0.08, 9], [-2.6, 4.55, 3.8, 0.08], [2.6, 4.55, 3.8, 0.08]] as const) {
      const p = kotak(w, 0.5, d, matPagar, 0.06);
      p.position.set(x, 0, z);
      g.add(p);
    }
    for (const [x, z] of [[3.6, -1.8], [3.6, 3.6], [-1.2, 3.7]]) {
      const t = this.pohon(x, z, 1.1);
      t.position.y = 0;
      g.add(t);
    }
    this.scene.add(g);
    // Murid berjalan di halaman.
    this.jalurPejalan.push({ jalur: { jenis: 'kotak', cx: cx + 1.4, cz: cz + 1.2, h: 1.8 }, jumlah: 6, skala: 0.75 });
  }

  /** Kompleks olahraga: lapangan sepak bola, lintasan lari, dan tribun. */
  private bangunOlahraga(cx: number, cz: number): void {
    const g = new THREE.Group();
    g.position.set(cx, 0.15, cz);
    const dasar = kotak(BLOK - 0.6, 0.06, BLOK - 0.6, bahan(0x93b672));
    dasar.castShadow = false;
    g.add(dasar);
    const lintasan = new THREE.Mesh(new THREE.CircleGeometry(1, 48), bahan(0xb8553f));
    lintasan.rotation.x = -Math.PI / 2;
    lintasan.scale.set(4.3, 3.4, 1);
    lintasan.position.y = 0.07;
    const rumput = new THREE.Mesh(new THREE.CircleGeometry(1, 48), bahan(0x5fa04a));
    rumput.rotation.x = -Math.PI / 2;
    rumput.scale.set(3.5, 2.6, 1);
    rumput.position.y = 0.08;
    g.add(lintasan, rumput);
    // Garis lapangan sepak bola.
    const garis = new THREE.LineBasicMaterial({ color: 0xffffff });
    const kotakLapangan = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(4.6, 0.001, 3), 1), garis);
    kotakLapangan.position.y = 0.1;
    const tengah = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.56, 32), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    tengah.rotation.x = -Math.PI / 2;
    tengah.position.y = 0.1;
    const garisTengah = kotak(0.04, 0.001, 3, new THREE.MeshBasicMaterial({ color: 0xffffff }), 0.1);
    g.add(kotakLapangan, tengah, garisTengah);
    for (const x of [-2.3, 2.3]) {
      const gawang = new THREE.Group();
      const matG = bahan(0xffffff);
      const atas = kotak(0.05, 0.05, 0.9, matG, 0.5);
      const k1 = kotak(0.05, 0.5, 0.05, matG);
      k1.position.z = -0.45;
      const k2 = kotak(0.05, 0.5, 0.05, matG);
      k2.position.z = 0.45;
      gawang.add(atas, k1, k2);
      gawang.position.set(x, 0.08, 0);
      g.add(gawang);
    }
    // Tribun di sisi utara.
    for (let i = 0; i < 3; i += 1) {
      const anak = kotak(6, 0.25, 0.4, bahan([0x3d6aa8, 0xf7f4ee, 0xd65a4a][i]), 0.06 + i * 0.25);
      anak.position.z = -3.9 - i * 0.35;
      g.add(anak);
    }
    this.scene.add(g);
    // Pelari di lintasan dan pemain di lapangan.
    this.jalurPejalan.push({ jalur: { jenis: 'elips', cx, cz, rx: 3.9, rz: 3 }, jumlah: 7, lari: true });
    this.jalurPejalan.push({ jalur: { jenis: 'elips', cx, cz, rx: 1.4, rz: 0.9 }, jumlah: 6, lari: true });
  }

  private bangunLahan(l: Lokasi, p: THREE.Vector3): void {
    const grup = new THREE.Group();
    grup.position.set(p.x, 0.15, p.z);
    grup.userData.lahanId = l.id;

    // Lahan kosong yang dijual.
    const dijual = new THREE.Group();
    const tanah = kotak(PETAK, 0.08, PETAK, bahan(0xb59a6e));
    tanah.castShadow = false;
    dijual.add(tanah);
    const matPagar = bahan(0xe9e2d2);
    for (let i = 0; i < 4; i += 1) {
      const sisi = kotak(PETAK - 0.1, 0.06, 0.06, matPagar, 0.45);
      sisi.rotation.y = (i * Math.PI) / 2;
      const o = PETAK / 2 - 0.05;
      sisi.position.x = i === 1 ? o : i === 3 ? -o : 0;
      sisi.position.z = i === 0 ? o : i === 2 ? -o : 0;
      if (i === 0) sisi.scale.x = 0.4;
      dijual.add(sisi);
    }
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const tiang = kotak(0.1, 0.65, 0.1, matPagar);
      tiang.position.set((x * (PETAK - 0.1)) / 2, 0, (z * (PETAK - 0.1)) / 2);
      dijual.add(tiang);
    }
    for (let i = 0; i < 3; i += 1) {
      const rumput = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.35, 5), bahan(0x7e9b55));
      rumput.position.set((this.acak() - 0.5) * 3, 0.25, (this.acak() - 0.5) * 3);
      dijual.add(rumput);
    }
    const [cvP, cP] = kanvas(256, 160);
    const papanT = tekstur(cvP);
    const papan = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1), new THREE.MeshStandardMaterial({ map: papanT, roughness: 0.8 }));
    papan.position.set(0, 1.5, 0.3);
    const papanBelakang = kotak(1.66, 1.06, 0.05, bahan(0x6b4a2e), 0.97);
    papanBelakang.position.z = 0.27;
    for (const x of [-0.6, 0.6]) {
      const kaki = kotak(0.08, 1.3, 0.08, bahan(0x6b4a2e));
      kaki.position.set(x, 0, 0.25);
      dijual.add(kaki);
    }
    dijual.add(papan, papanBelakang);
    grup.add(dijual);

    // Gedung laundry setelah dibeli.
    const laundry = new THREE.Group();
    const halaman = kotak(PETAK, 0.06, PETAK, bahan(0xd8cfbd));
    halaman.castShadow = false;
    const badan = kotak(3.8, 2.2 + this.mewah * 0.6, 3, bahan(this.mewah ? 0xf7f4ee : 0xf3e4c5));
    badan.position.z = -0.4;
    const pita = kotak(3.9, 0.35, 3.1, bahan(this.mewah ? 0xc9a227 : 0x1e3a5f, this.mewah ? { metalness: 0.6, roughness: 0.35 } : {}), 2.2 + this.mewah * 0.6);
    pita.position.z = -0.4;
    const atap = kotak(3.6, 0.25, 2.8, bahan(this.mewah ? 0xe9e2d2 : 0xd9cbb0), 2.55 + this.mewah * 0.6);
    atap.position.z = -0.4;
    const kaca = kotak(2.6, 1.2, 0.06, bahan(0x8fb7c4, { emissive: 0xffe0a0, emissiveIntensity: 0, roughness: 0.25 }), 0.35);
    this.jendela.push(kaca.material as THREE.MeshStandardMaterial);
    kaca.position.z = 1.11;
    const [cvL, cL] = kanvas(512, 96);
    cL.fillStyle = '#1e3a5f';
    cL.fillRect(0, 0, 512, 96);
    cL.fillStyle = '#f3e4c5';
    cL.font = 'bold 54px Georgia, serif';
    cL.textAlign = 'center';
    cL.textBaseline = 'middle';
    cL.fillText('LAUNDRY', 256, 50);
    const papanL = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.64), new THREE.MeshStandardMaterial({ map: tekstur(cvL), emissive: 0xffffff, emissiveMap: tekstur(cvL), emissiveIntensity: 0.15 }));
    papanL.position.set(0, 1.85, 1.12);
    const tenda = kotak(3.4, 0.1, 0.8, bahan(0x2f6a9a));
    tenda.position.set(0, 1.4, 1.4);
    tenda.rotation.x = 0.25;
    const mesin = kotak(0.5, 0.6, 0.4, bahan(0xf7f4ee), 0.1);
    mesin.position.set(-0.8, 0, 0.75);
    const mesin2 = mesin.clone();
    mesin2.position.x = -0.2;
    const pot = this.pohon(1.7, 1.7, 0.6);
    pot.position.y = 0;
    laundry.add(halaman, badan, pita, atap, kaca, papanL, tenda, mesin, mesin2, pot);
    laundry.visible = false;
    grup.add(laundry);

    // Gedung laundry saingan, warna mencolok supaya mudah dikenali.
    const saingan = new THREE.Group();
    const halS = kotak(PETAK, 0.06, PETAK, bahan(0xcfc1b0));
    halS.castShadow = false;
    const badanS = kotak(3.6, 2, 2.8, bahan(0xe9d6d0));
    badanS.position.z = -0.4;
    const pitaS = kotak(3.7, 0.4, 2.9, bahan(0xc0392b), 2);
    pitaS.position.z = -0.4;
    const kacaS = kotak(2.4, 1.1, 0.06, bahan(0x8fb7c4, { emissive: 0xffe0a0, emissiveIntensity: 0, roughness: 0.25 }), 0.35);
    this.jendela.push(kacaS.material as THREE.MeshStandardMaterial);
    kacaS.position.z = 1.01;
    const [cvS, cS] = kanvas(512, 96);
    const teksS = tekstur(cvS);
    const papanS = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.6), new THREE.MeshStandardMaterial({ map: teksS, emissive: 0xffffff, emissiveMap: teksS, emissiveIntensity: 0.15 }));
    papanS.position.set(0, 1.75, 1.02);
    const tendaS = kotak(3.3, 0.1, 0.8, bahan(0xe67e22));
    tendaS.position.set(0, 1.3, 1.3);
    tendaS.rotation.x = 0.25;
    saingan.add(halS, badanS, pitaS, kacaS, papanS, tendaS);
    saingan.visible = false;
    grup.add(saingan);

    // Umbul-umbul dan spanduk saat ada acara di kawasan ini.
    const acaraG = new THREE.Group();
    const warnaBendera = [0xd65a4a, 0xe0a83c, 0x3d6aa8, 0x2f7a6b, 0x8b5aa0];
    for (let i = 0; i < 4; i += 1) {
      const sudut = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const x = Math.cos(sudut) * (PETAK / 2 + 0.35);
      const z = Math.sin(sudut) * (PETAK / 2 + 0.35);
      const tiang = kotak(0.06, 2.6, 0.06, bahan(0xdddddd));
      tiang.position.set(x, 0, z);
      const kain = kotak(0.04, 1.2, 0.35, bahan(warnaBendera[i % warnaBendera.length]), 1.3);
      kain.position.set(x, 0, z + 0.2);
      kain.userData.kibar = i;
      acaraG.add(tiang, kain);
    }
    const [cvA, cA] = kanvas(512, 96);
    const teksA = tekstur(cvA);
    const spriteA = new THREE.Sprite(new THREE.SpriteMaterial({ map: teksA, depthTest: false, transparent: true }));
    spriteA.scale.set(6.4, 1.2, 1);
    spriteA.position.set(0, 7.2, 0);
    spriteA.renderOrder = 21;
    acaraG.add(spriteA);
    acaraG.visible = false;
    grup.add(acaraG);

    const [cv, c] = kanvas(512, 176);
    const t = tekstur(cv);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
    sprite.scale.set(7.4, 2.55, 1);
    sprite.position.set(0, 4.4, 0);
    sprite.renderOrder = 20;
    grup.add(sprite);

    this.scene.add(grup);
    this.lahan.set(l.id, {
      l,
      grup,
      dijual,
      laundry,
      label: { sprite, c, tekstur: t, kunci: '' },
      papan: { c: cP, tekstur: papanT, kunci: '' },
      saingan,
      papanSaingan: { c: cS, tekstur: teksS, kunci: '' },
      acara: { grup: acaraG, sprite: spriteA, c: cA, tekstur: teksA, kunci: '' },
    });
  }

  private bangunMobil(): void {
    const garis: number[] = [];
    for (let i = -N - 1; i <= N; i += 1) garis.push((i + 0.5) * PITCH);
    const warna = [0xd65a4a, 0x3d6aa8, 0xf3efe3, 0xe0a83c, 0x2f7a6b, 0x3a3c44, 0x8b5aa0];
    // Lebih sedikit mobil: kota ini ramah pejalan kaki.
    const jumlah = 13;
    for (let i = 0; i < jumlah; i += 1) {
      const g = new THREE.Group();
      const bus = this.acak() < 0.12;
      const panjang = bus ? 2.4 : 1.1;
      const badan = kotak(panjang, bus ? 0.75 : 0.38, 0.62, bahan(bus ? 0xe0a83c : this.pilih(warna), { roughness: 0.5 }), 0.12);
      g.add(badan);
      if (!bus) {
        const kabin = kotak(0.62, 0.3, 0.56, bahan(0x8fb7c4, { roughness: 0.2 }), 0.5);
        kabin.position.x = -0.05;
        g.add(kabin);
      }
      for (const x of [-panjang * 0.32, panjang * 0.32]) {
        for (const z of [-0.3, 0.3]) {
          const roda = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 10), bahan(0x222222));
          roda.rotation.x = Math.PI / 2;
          roda.position.set(x, 0.13, z);
          g.add(roda);
        }
      }
      const sumbu = this.acak() < 0.5 ? 'x' : 'z';
      const arah = this.acak() < 0.5 ? 1 : -1;
      const m: Mobil = {
        grup: g,
        sumbu,
        garis: this.pilih(garis) + arah * 0.55,
        arah,
        laju: (bus ? 2.4 : 3) + this.acak() * 2.5,
        pos: (this.acak() - 0.5) * PITCH * 5,
      };
      if (sumbu === 'z') g.rotation.y = arah > 0 ? -Math.PI / 2 : Math.PI / 2;
      else g.rotation.y = arah > 0 ? 0 : Math.PI;
      this.mobil.push(m);
      this.scene.add(g);
    }
  }

  /* ---------------- tepi kota ---------------- */

  private bangunTepiKota(): void {
    if (this.mewah === 3) {
      this.bangunAngkasa();
      return;
    }
    this.bangunSawah();
    this.bangunDanau();
    this.bangunRel();
    this.bangunBandara();
    // Hutan kota tipis di sekeliling supaya batas kota terasa hijau.
    for (let i = 0; i < 70; i += 1) {
      const a = this.acak() * Math.PI * 2;
      const r = TEPI + 4 + this.acak() * 30;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (Math.abs(x - X_REL) < 3.5) continue;
      if (((x - DANAU.x) / (DANAU.rx + 4)) ** 2 + ((z - DANAU.z) / (DANAU.rz + 4)) ** 2 < 1) continue;
      if (z > Z_BANDARA - 6 && z < Z_BANDARA + 10 && x > -TEPI && x < TEPI + 12) continue;
      if (z < -TEPI - 2 && z > -TEPI - 26 && x > -TEPI + 2 && x < TEPI) continue;
      this.scene.add(this.pohon(x, z, 1.1 + this.acak() * 0.9));
    }
  }

  /** Sawah berpetak di utara kota dengan pematang dan rumah petani. */
  private bangunSawah(): void {
    if (this.mewah > 0) {
      this.bangunGolf();
      return;
    }
    const warna = [0x7fb24a, 0x93c45a, 0x6aa33e, 0xb9c45a];
    for (let i = -3; i < 3; i += 1) {
      for (let j = 0; j < 3; j += 1) {
        const petak = kotak(9.2, 0.05, 6.6, bahan(this.pilih(warna)));
        petak.castShadow = false;
        petak.position.set(i * 10 + 5, 0, -TEPI - 6 - j * 7.4);
        this.scene.add(petak);
        // Barisan padi.
        for (let k = -3; k < 4; k += 1) {
          const baris = kotak(8.6, 0.12, 0.12, bahan(0x5a8f35), 0.05);
          baris.castShadow = false;
          baris.position.set(i * 10 + 5, 0, -TEPI - 6 - j * 7.4 + k * 0.85);
          this.scene.add(baris);
        }
      }
    }
    for (const [x, z] of [[-24, -TEPI - 25], [18, -TEPI - 25]]) {
      const rumah = kotak(2.4, 1.3, 2, bahan(0xd9c7a6));
      rumah.position.set(x, 0, z);
      const atap = new THREE.Mesh(new THREE.ConeGeometry(2, 1, 4), bahan(0x6e4b3a));
      atap.rotation.y = Math.PI / 4;
      atap.position.set(x, 1.8, z);
      atap.castShadow = true;
      this.scene.add(rumah, atap);
    }
  }

  /** Stasiun orbit: bintang, Bumi raksasa, cincin stasiun, panel surya, dan roket di landasan. */
  private bangunAngkasa(): void {
    const n = 900;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const r = 90 + Math.random() * 120;
      pos.set([Math.cos(a) * r, -30 + Math.random() * 160, Math.sin(a) * r], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.6, sizeAttenuation: false })));
    const bumi = new THREE.Mesh(new THREE.SphereGeometry(60, 48, 32), new THREE.MeshStandardMaterial({ color: 0x2f6fcf, emissive: 0x0f2f6a, emissiveIntensity: 0.6, roughness: 0.7 }));
    bumi.position.set(-40, -75, -120);
    const daratan = new THREE.Mesh(new THREE.SphereGeometry(60.4, 24, 16, 0, 1.8, 0.4, 1.2), new THREE.MeshStandardMaterial({ color: 0x4f9a4a, emissive: 0x1a3a18, emissiveIntensity: 0.5 }));
    daratan.position.copy(bumi.position);
    this.scene.add(bumi, daratan);
    // Cincin stasiun mengelilingi kota.
    const cincin = new THREE.Mesh(new THREE.TorusGeometry(TEPI + 12, 1.2, 12, 96), bahan(0xb9c4cc, { metalness: 0.8, roughness: 0.3 }));
    cincin.rotation.x = Math.PI / 2;
    cincin.position.y = 0.6;
    this.scene.add(cincin);
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const lengan = kotak(10, 0.6, 1, bahan(0x9aa3ad, { metalness: 0.7, roughness: 0.4 }));
      lengan.position.set(Math.cos(a) * (TEPI + 6), 0.5, Math.sin(a) * (TEPI + 6));
      lengan.rotation.y = -a;
      this.scene.add(lengan);
    }
    // Panel surya besar.
    for (const [x, z] of [[TEPI + 22, -10], [TEPI + 22, 10], [-TEPI - 22, -10], [-TEPI - 22, 10]] as const) {
      const panel = kotak(14, 0.2, 7, bahan(0x1e3a7a, { metalness: 0.6, roughness: 0.3, emissive: 0x0a1a40, emissiveIntensity: 0.4 }));
      panel.position.set(x, 2, z);
      const tiang = kotak(0.4, 2, 0.4, bahan(0x9aa3ad));
      tiang.position.set(x, 0, z);
      this.scene.add(panel, tiang);
    }
    // Roket di landasan.
    const roket = new THREE.Group();
    const badan = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 7, 16), bahan(0xf3efe3));
    badan.position.y = 3.5;
    const kepala = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2, 16), bahan(0xd0202a));
    kepala.position.y = 8;
    roket.add(badan, kepala);
    for (let i = 0; i < 3; i += 1) {
      const sirip = kotak(0.1, 1.6, 1.2, bahan(0xd0202a));
      const a = (i / 3) * Math.PI * 2;
      sirip.position.set(Math.cos(a) * 1, 0.8, Math.sin(a) * 1);
      sirip.rotation.y = -a;
      roket.add(sirip);
    }
    const landas = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 0.3, 24), bahan(0x55606b));
    roket.add(landas);
    roket.position.set(0, 0, Z_BANDARA - 6);
    this.scene.add(roket);
  }

  /** Lapangan golf menggantikan sawah di kota mewah. */
  private bangunGolf(): void {
    const rumput = kotak(60, 0.05, 22, bahan(0x7cc35a));
    rumput.castShadow = false;
    rumput.position.set(0, 0, -TEPI - 13);
    this.scene.add(rumput);
    for (const [x, z, rx, rz] of [[-18, -TEPI - 9, 4, 2.4], [6, -TEPI - 17, 3.4, 2], [20, -TEPI - 8, 3, 1.8]] as const) {
      const pasir = new THREE.Mesh(new THREE.CircleGeometry(1, 24), bahan(0xeed9a6));
      pasir.rotation.x = -Math.PI / 2;
      pasir.scale.set(rx, rz, 1);
      pasir.position.set(x, 0.04, z);
      this.scene.add(pasir);
    }
    for (const [x, z] of [[-8, -TEPI - 12], [14, -TEPI - 15], [-24, -TEPI - 17]] as const) {
      const hijau = new THREE.Mesh(new THREE.CircleGeometry(2.2, 24), bahan(0x5fae46));
      hijau.rotation.x = -Math.PI / 2;
      hijau.position.set(x, 0.045, z);
      const tiang = kotak(0.05, 1.6, 0.05, bahan(0xf3efe3));
      tiang.position.set(x, 0, z);
      const bendera = kotak(0.6, 0.35, 0.02, bahan(0xd0202a));
      bendera.position.set(x + 0.3, 1.45, z);
      this.scene.add(hijau, tiang, bendera);
    }
    const klub = this.gedung(6, 2.4, 3.5, 0xf4efe4, 2);
    klub.position.set(-26, 0, -TEPI - 26);
    this.scene.add(klub);
  }

  /** Danau di timur: air, pasir, jalur lari melingkar, dermaga, dan perahu bebek. */
  private bangunDanau(): void {
    const { x, z, rx, rz } = DANAU;
    const tepi = new THREE.Mesh(new THREE.CircleGeometry(1, 64), bahan(0xd9c99f));
    tepi.rotation.x = -Math.PI / 2;
    tepi.scale.set(rx + 1.2, rz + 1.2, 1);
    tepi.position.set(x, 0.01, z);
    const jalur = new THREE.Mesh(new THREE.RingGeometry(1, 1.07, 96), bahan(0xc7b48c));
    jalur.rotation.x = -Math.PI / 2;
    jalur.scale.set(rx + 2.8, rz + 2.8, 1);
    jalur.position.set(x, 0.02, z);
    const air = new THREE.Mesh(new THREE.CircleGeometry(1, 64), bahan(0x4f9cc4, { roughness: 0.12, metalness: 0.15 }));
    air.rotation.x = -Math.PI / 2;
    air.scale.set(rx, rz, 1);
    air.position.set(x, 0.04, z);
    air.receiveShadow = true;
    this.scene.add(tepi, jalur, air);
    // Pulau kecil berpohon di tengah danau.
    const pulau = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.1, 0.3, 24), bahan(0x8fb86a));
    pulau.position.set(x + 2, 0.12, z - 4);
    this.scene.add(pulau, this.pohon(x + 2, z - 4, 1.4), this.pohon(x + 2.8, z - 3.2, 1));
    // Dermaga kayu di sisi barat.
    const dermaga = kotak(4, 0.12, 1.1, bahan(0x9b6a3c), 0.1);
    dermaga.position.set(x - rx + 1.4, 0, z + 3);
    this.scene.add(dermaga);
    for (let i = 0; i < 3; i += 1) this.scene.add(this.buatPerahu(i));
    // Pohon dan bangku di tepi.
    for (let i = 0; i < 26; i += 1) {
      const a = (i / 26) * Math.PI * 2 + this.acak() * 0.15;
      const k = 1 + 0.2 + this.acak() * 0.15;
      this.scene.add(this.pohon(x + Math.cos(a) * (rx + 4.2) * k / 1.2, z + Math.sin(a) * (rz + 4.2) * k / 1.2, 1 + this.acak() * 0.6));
    }
    this.jalurPejalan.push({ jalur: { jenis: 'elips', cx: x, cz: z, rx: rx + 2.85, rz: rz + 2.85 }, jumlah: 14, lari: true });
    this.jalurPejalan.push({ jalur: { jenis: 'elips', cx: x, cz: z, rx: rx + 2.75, rz: rz + 2.75 }, jumlah: 8 });
  }

  private buatPerahu(i: number): THREE.Group {
    const g = new THREE.Group();
    if (this.mewah > 0) {
      // Kapal pesiar putih di marina.
      const lambung = kotak(2.4, 0.45, 0.9, bahan(0xf7f4ee), 0.05);
      const kabin = kotak(1.2, 0.4, 0.7, bahan(0x2f4a66), 0.5);
      kabin.position.x = -0.1;
      const atas = kotak(0.7, 0.3, 0.6, bahan(0xf7f4ee), 0.9);
      const garis = kotak(2.42, 0.08, 0.92, bahan(this.mewah === 2 ? 0xd4af37 : 0x3d6aa8), 0.3);
      g.add(lambung, kabin, atas, garis);
      this.perahu.push({ grup: g, u: i / 3 + this.acak() * 0.1, laju: 0.008 + this.acak() * 0.006, rx: DANAU.rx * (0.45 + i * 0.13), rz: DANAU.rz * (0.45 + i * 0.13) });
      return g;
    }
    const warna = [0xf7f4ee, 0xf3c35b, 0xf26b5b][i % 3];
    const badan = kotak(1.1, 0.35, 0.7, bahan(warna), 0.05);
    const leher = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.07, 8, 12, Math.PI), bahan(warna));
    leher.rotation.y = Math.PI / 2;
    leher.position.set(0.45, 0.55, 0);
    const kepala = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), bahan(warna));
    kepala.position.set(0.5, 0.78, 0);
    const paruh = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.15, 6), bahan(0xe0882c));
    paruh.rotation.z = -Math.PI / 2;
    paruh.position.set(0.66, 0.76, 0);
    g.add(badan, leher, kepala, paruh);
    this.perahu.push({ grup: g, u: i / 3 + this.acak() * 0.1, laju: 0.012 + this.acak() * 0.01, rx: DANAU.rx * (0.45 + i * 0.13), rz: DANAU.rz * (0.45 + i * 0.13) });
    return g;
  }

  /** Rel ganda di barat kota dengan peron stasiun dan kereta yang berhenti sebentar. */
  private bangunRel(): void {
    const panjang = 240;
    const kerikil = kotak(3.2, 0.1, panjang, bahan(0x8d8780));
    kerikil.castShadow = false;
    kerikil.position.x = X_REL;
    this.scene.add(kerikil);
    const matRel = bahan(0x6d6f73, { metalness: 0.6, roughness: 0.4 });
    for (const dx of [-0.55, 0.55]) {
      const rel = kotak(0.08, 0.08, panjang, matRel, 0.14);
      rel.position.x = X_REL + dx;
      this.scene.add(rel);
    }
    const bantalan = new THREE.BoxGeometry(1.6, 0.06, 0.22);
    const jumlah = Math.floor(panjang / 0.8);
    const im = new THREE.InstancedMesh(bantalan, bahan(0x5a4632), jumlah);
    for (let i = 0; i < jumlah; i += 1) im.setMatrixAt(i, new THREE.Matrix4().makeTranslation(X_REL, 0.11, -panjang / 2 + i * 0.8));
    this.scene.add(im);
    // Peron dan atap stasiun sejajar blok stasiun.
    const zPeron = PITCH;
    const peron = kotak(2, 0.45, 12, bahan(0xcfc8ba));
    peron.position.set(X_REL + 2, 0, zPeron);
    const atap = kotak(2.4, 0.12, 10, bahan(0x46576b), 2.4);
    atap.position.set(X_REL + 2.2, 0, zPeron);
    this.scene.add(peron, atap);
    for (const dz of [-4, 0, 4]) {
      const tiang = kotak(0.1, 2, 0.1, bahan(0x3f4246), 0.45);
      tiang.position.set(X_REL + 2.8, 0, zPeron + dz);
      this.scene.add(tiang);
    }
    // Rangkaian kereta: lokomotif dan tiga gerbong.
    this.kereta = new THREE.Group();
    const matGerbong = bahan(0xf2f2f2);
    const matLis = bahan(0xd63a3a);
    const matKaca = bahan(0x2f4f66, { roughness: 0.2, emissive: 0xffd88a, emissiveIntensity: 0 });
    this.jendela.push(matKaca);
    for (let i = 0; i < 4; i += 1) {
      const gerbong = new THREE.Group();
      const badan = kotak(1.3, 1.1, 4.2, matGerbong, 0.25);
      const lis = kotak(1.32, 0.18, 4.22, matLis, 0.55);
      const kaca = kotak(1.34, 0.3, 3.6, matKaca, 0.85);
      gerbong.add(badan, lis, kaca);
      if (i === 0) {
        const moncong = kotak(1.3, 0.7, 0.6, matLis, 0.25);
        moncong.position.z = 2.3;
        gerbong.add(moncong);
      }
      gerbong.position.z = -i * 4.5;
      this.kereta.add(gerbong);
    }
    this.kereta.position.set(X_REL, 0.05, this.keretaPos);
    this.scene.add(this.kereta);
  }

  /** Bandara kecil di selatan: landasan, menara, terminal, dan pesawat. */
  private bangunBandara(): void {
    const z = Z_BANDARA;
    const landasan = kotak(64, 0.06, 4.5, bahan(0x45484e));
    landasan.castShadow = false;
    landasan.position.set(4, 0, z);
    this.scene.add(landasan);
    const garis = new THREE.BoxGeometry(2, 0.02, 0.2);
    const im = new THREE.InstancedMesh(garis, bahan(0xf3efe3), 14);
    for (let i = 0; i < 14; i += 1) im.setMatrixAt(i, new THREE.Matrix4().makeTranslation(-24 + i * 4.3, 0.08, z));
    this.scene.add(im);
    const terminal = kotak(12, 2, 3.5, bahan(0xe6eef2));
    terminal.position.set(8, 0, z + 6.5);
    const kacaTerminal = kotak(11.6, 0.9, 0.05, bahan(0x6f98b5, { roughness: 0.2 }), 0.7);
    kacaTerminal.position.set(8, 0, z + 4.74);
    const menara = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, 5, 10), bahan(0xf2f2f2));
    menara.position.set(-2, 2.5, z + 6.5);
    const kabin = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.8, 0.9, 10), bahan(0x3f6f8f, { roughness: 0.2 }));
    kabin.position.set(-2, 5.4, z + 6.5);
    this.scene.add(terminal, kacaTerminal, menara, kabin);
    // Satu pesawat parkir, satu lepas landas berulang, satu melintas tinggi di atas kota.
    const parkir = this.buatPesawat(0xf2f2f2);
    parkir.grup.position.set(16, 0.1, z + 3.2);
    parkir.grup.rotation.y = Math.PI;
    this.scene.add(parkir.grup);
    const lepas = this.buatPesawat(0xf2f2f2);
    this.pesawat.push({ grup: lepas.grup, lampu: lepas.lampu, mode: 'lepas', t: 0, durasi: 26, jeda: 8, dari: new THREE.Vector3(-26, 0.1, z), ke: new THREE.Vector3(60, 24, z - 20) });
    const lintas = this.buatPesawat(0x3d6aa8);
    lintas.grup.scale.setScalar(0.8);
    this.pesawat.push({ grup: lintas.grup, lampu: lintas.lampu, mode: 'lintas', t: 10, durasi: 22, jeda: 14, dari: new THREE.Vector3(-90, 26, 40), ke: new THREE.Vector3(90, 26, -50) });
    this.scene.add(lepas.grup, lintas.grup);
  }

  private buatPesawat(warnaEkor: number): { grup: THREE.Group; lampu: THREE.MeshStandardMaterial } {
    const g = new THREE.Group();
    const putih = bahan(0xf7f7f7, { roughness: 0.4 });
    const badan = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 4.2, 6, 12), putih);
    badan.rotation.x = Math.PI / 2;
    badan.position.y = 0.6;
    badan.castShadow = true;
    const sayap = kotak(6.2, 0.1, 1.1, putih, 0.5);
    const ekor = kotak(2.2, 0.08, 0.6, putih, 0.75);
    ekor.position.z = -2.1;
    const sirip = kotak(0.08, 1.1, 0.8, bahan(warnaEkor), 0.75);
    sirip.position.z = -2.2;
    const kaca = kotak(0.5, 0.18, 0.3, bahan(0x2f4f66), 0.82);
    kaca.position.z = 2.25;
    const lampu = bahan(0xff4d4d, { emissive: 0xff2020, emissiveIntensity: 1 });
    const kedip = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), lampu);
    kedip.position.set(0, 1.4, -2.3);
    g.add(badan, sayap, ekor, sirip, kaca, kedip);
    return { grup: g, lampu };
  }

  /* ---------------- pejalan kaki ---------------- */

  private bangunPejalan(): void {
    for (const j of this.jalurPejalan) {
      for (let i = 0; i < j.jumlah; i += 1) {
        this.pejalan.push({
          jalur: j.jalur,
          u: this.acak(),
          laju: (j.lari ? 1.6 + this.acak() * 0.8 : 0.45 + this.acak() * 0.45),
          arah: this.acak() < 0.5 ? 1 : -1,
          geser: (this.acak() - 0.5) * (j.jalur.jenis === 'kotak' ? 0.12 : 0.3),
          skala: (j.skala ?? 1) * (0.9 + this.acak() * 0.2),
          lari: !!j.lari,
          fase: this.acak() * 6,
        });
      }
    }
    const n = this.pejalan.length;
    const badan = new THREE.CapsuleGeometry(0.11, 0.3, 3, 8);
    badan.translate(0, 0.38, 0);
    const kepala = new THREE.SphereGeometry(0.1, 8, 6);
    kepala.translate(0, 0.76, 0);
    this.badanPejalan = new THREE.InstancedMesh(badan, bahan(0xffffff), n);
    this.kepalaPejalan = new THREE.InstancedMesh(kepala, bahan(0xffffff), n);
    const baju = [0xd65a4a, 0x3d6aa8, 0xf3c35b, 0x2f7a6b, 0x8b5aa0, 0xf7f4ee, 0xe0882c, 0x4f9cc4, 0x5a8f35];
    const kulit = [0xf1c9a5, 0xd8a879, 0xc18e62, 0x9a6a45];
    const w = new THREE.Color();
    for (let i = 0; i < n; i += 1) {
      this.badanPejalan.setColorAt(i, w.setHex(this.pilih(baju)));
      this.kepalaPejalan.setColorAt(i, w.setHex(this.pilih(kulit)));
    }
    this.badanPejalan.castShadow = true;
    this.badanPejalan.frustumCulled = false;
    this.kepalaPejalan.frustumCulled = false;
    this.scene.add(this.badanPejalan, this.kepalaPejalan);
  }

  private gerakPejalan(dt: number, t: number): void {
    for (let i = 0; i < this.pejalan.length; i += 1) {
      const p = this.pejalan[i];
      const keliling = p.jalur.jenis === 'kotak' ? p.jalur.h * 8 : Math.PI * (p.jalur.rx + p.jalur.rz);
      p.u += (p.arah * p.laju * dt) / keliling;
      const q = titikJalurPejalan(p.jalur, p.u, p.geser);
      const ayun = Math.abs(Math.sin(t * (p.lari ? 11 : 7) + p.fase)) * (p.lari ? 0.09 : 0.04);
      this.posV.set(q.x, 0.2 + ayun, q.z);
      this.kuat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), q.sudut + (p.arah < 0 ? Math.PI : 0));
      // Pelari sedikit condong ke depan.
      if (p.lari) this.kuat.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.18));
      this.skalaV.setScalar(p.skala);
      this.matriks.compose(this.posV, this.kuat, this.skalaV);
      this.badanPejalan.setMatrixAt(i, this.matriks);
      this.kepalaPejalan.setMatrixAt(i, this.matriks);
    }
    this.badanPejalan.instanceMatrix.needsUpdate = true;
    this.kepalaPejalan.instanceMatrix.needsUpdate = true;
  }

  private gerakKereta(dt: number): void {
    if (!this.kereta) return;
    const zPeron = PITCH + 4;
    if (this.keretaTunggu > 0) {
      this.keretaTunggu -= dt;
    } else {
      const sebelum = this.keretaPos;
      // Melambat mendekati peron.
      const jarak = Math.abs(this.keretaPos - zPeron);
      const laju = jarak < 14 ? 2 + jarak * 0.6 : 10;
      this.keretaPos += laju * dt;
      if (sebelum < zPeron && this.keretaPos >= zPeron) {
        this.keretaPos = zPeron;
        this.keretaTunggu = 5;
      }
      if (this.keretaPos > 130) this.keretaPos = -130;
    }
    this.kereta.position.z = this.keretaPos;
  }

  private gerakPesawat(dt: number, t: number): void {
    for (const p of this.pesawat) {
      p.t += dt;
      const total = p.durasi + p.jeda;
      if (p.t > total) p.t -= total;
      const u = p.t / p.durasi;
      p.grup.visible = u <= 1;
      if (u > 1) continue;
      let pos: THREE.Vector3;
      if (p.mode === 'lepas') {
        // Meluncur di landasan sepertiga awal, lalu menanjak dan menghilang.
        if (u < 0.3) {
          const k = (u / 0.3) ** 2;
          pos = new THREE.Vector3(p.dari.x + k * 40, p.dari.y, p.dari.z);
        } else {
          const k = (u - 0.3) / 0.7;
          pos = new THREE.Vector3(p.dari.x + 40 + k * (p.ke.x - p.dari.x - 40), p.dari.y + k * k * p.ke.y, p.dari.z + k * (p.ke.z - p.dari.z));
        }
      } else {
        pos = p.dari.clone().lerp(p.ke, u);
      }
      const arah = pos.clone().sub(p.grup.position);
      p.grup.position.copy(pos);
      if (arah.lengthSq() > 1e-6) {
        p.grup.rotation.y = Math.atan2(arah.x, arah.z);
        p.grup.rotation.x = -Math.atan2(arah.y, Math.hypot(arah.x, arah.z)) * 0.8;
      }
      p.lampu.emissiveIntensity = Math.sin(t * 6) > 0.6 ? 2 : 0.1;
    }
  }

  private buatPenanda(): THREE.Group {
    const g = new THREE.Group();
    const emas = bahan(0xf2b632, { emissive: 0xb07a10, emissiveIntensity: 0.3, roughness: 0.4 });
    const bola = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), emas);
    bola.position.y = 0.95;
    const ujung = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.8, 16), emas);
    ujung.rotation.x = Math.PI;
    ujung.position.y = 0.4;
    const titik = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), bahan(0xffffff));
    titik.position.set(0, 0.95, 0.3);
    g.add(bola, ujung, titik);
    return g;
  }

  /* ---------------- data ---------------- */

  perbarui(sim: SimulasiState): void {
    this.menit = sim.menit;
    this.waktuUpdate = performance.now();
    this.sim = sim;
    this.aktif = sim.lokasi;
    const lv = level(sim);
    for (const d of this.lahan.values()) {
      const indeks = cabangDi(sim, d.l.id);
      const punya = indeks >= 0;
      const aktif = indeks === sim.cabangAktif;
      const rival = (sim.saingan ?? []).find((x) => x.lokasi === d.l.id) ?? null;
      d.dijual.visible = !punya && !rival;
      d.laundry.visible = punya;
      d.saingan.visible = !!rival;
      if (rival && rival.nama !== d.papanSaingan.kunci) {
        d.papanSaingan.kunci = rival.nama;
        this.gambarSpanduk(d.papanSaingan.c, rival.nama.toUpperCase(), '#c0392b', '#fff4e8', 512, 96);
        d.papanSaingan.tekstur.needsUpdate = true;
      }
      const kaw = sim.acaraKawasan && sim.acaraKawasan.lokasi === d.l.id ? infoAcaraKawasan(sim.acaraKawasan.id) : null;
      d.acara.grup.visible = !!kaw;
      if (kaw && kaw.id !== d.acara.kunci) {
        d.acara.kunci = kaw.id;
        this.gambarSpanduk(d.acara.c, `${kaw.nama} · ramai ×${kaw.ramai.toLocaleString('id-ID')}`, '#e0a83c', '#221d19', 512, 96);
        d.acara.tekstur.needsUpdate = true;
      }
      const terkunci = !punya && (lv < d.l.minLevel || !kotaTerbuka(sim, d.l.kota));
      const harga = rival ? hargaAmbilAlih(d.l.id) : d.l.harga;
      const bisaBeli = !punya && !terkunci && sim.uang >= harga;
      const kunci = `${punya}|${aktif}|${terkunci}|${bisaBeli}|${this.hover === d.l.id}|${this.dipilih === d.l.id}|${rival?.nama ?? ''}`;
      if (kunci !== d.label.kunci) {
        d.label.kunci = kunci;
        this.gambarLabel(d, punya, aktif, terkunci, bisaBeli, rival?.nama ?? null);
      }
      const kunciP = `${terkunci}`;
      if (kunciP !== d.papan.kunci) {
        d.papan.kunci = kunciP;
        this.gambarPapan(d, terkunci);
      }
    }
    this.perbaruiKota(sim, lv);
  }

  private gambarSpanduk(c: CanvasRenderingContext2D, teks: string, latar: string, warna: string, w: number, h: number): void {
    c.clearRect(0, 0, w, h);
    kotakBulat(c, 4, 4, w - 8, h - 8, 18);
    c.fillStyle = latar;
    c.fill();
    c.fillStyle = warna;
    let ukuran = 44;
    c.font = `bold ${ukuran}px system-ui, sans-serif`;
    while (c.measureText(teks).width > w - 40 && ukuran > 20) {
      ukuran -= 2;
      c.font = `bold ${ukuran}px system-ui, sans-serif`;
    }
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(teks, w / 2, h / 2 + 2);
  }

  private gambarLabel(d: Lahan, punya: boolean, aktif: boolean, terkunci: boolean, bisaBeli: boolean, rival: string | null): void {
    const c = d.label.c;
    c.clearRect(0, 0, 512, 176);
    const sorot = this.hover === d.l.id || this.dipilih === d.l.id;
    const latar = aktif ? '#1e3a5f' : punya ? '#2f6a4a' : rival ? '#a5432f' : terkunci ? '#6b6560' : '#fffdf8';
    const teks = punya || terkunci || rival ? '#ffffff' : '#221d19';
    c.font = '600 40px system-ui, sans-serif';
    const baris2 = punya ? (aktif ? 'Cabang aktif' : 'Cabangmu · ketuk untuk masuk')
      : rival ? `${rival} · alih ${hargaPeta(hargaAmbilAlih(d.l.id))}`
        : terkunci ? (this.sim && !kotaTerbuka(this.sim, d.l.kota) ? `Buka ${infoKota(d.l.kota).nama} dulu` : `Terkunci · butuh level ${d.l.minLevel}`) : `Dijual · ${hargaPeta(d.l.harga)}`;
    c.font = '500 30px system-ui, sans-serif';
    const lebar = Math.min(500, Math.max(c.measureText(baris2).width, (() => { c.font = '600 40px system-ui, sans-serif'; return c.measureText(d.l.nama).width; })()) + 52);
    const x = (512 - lebar) / 2;
    kotakBulat(c, x, 8, lebar, 128, 26);
    c.fillStyle = latar;
    c.fill();
    c.lineWidth = sorot ? 7 : 3;
    c.strokeStyle = sorot ? '#f2b632' : 'rgba(34,29,25,0.25)';
    c.stroke();
    c.beginPath();
    c.moveTo(236, 134);
    c.lineTo(276, 134);
    c.lineTo(256, 166);
    c.closePath();
    c.fillStyle = sorot ? '#f2b632' : latar;
    c.fill();
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = teks;
    c.font = '600 40px system-ui, sans-serif';
    c.fillText(d.l.nama, 256, 52);
    c.font = '500 30px system-ui, sans-serif';
    // Baris kedua dikecilkan bila terlalu panjang untuk kanvas.
    for (let u = 30; u > 18 && c.measureText(baris2).width > 470; u -= 2) c.font = `500 ${u}px system-ui, sans-serif`;
    c.fillStyle = punya || terkunci || rival ? 'rgba(255,255,255,0.88)' : bisaBeli ? '#2f7a4a' : '#a5432f';
    c.fillText(baris2, 256, 100);
    d.label.tekstur.needsUpdate = true;
  }

  private gambarPapan(d: Lahan, terkunci: boolean): void {
    const c = d.papan.c;
    c.fillStyle = terkunci ? '#8b8580' : '#f7f1e3';
    c.fillRect(0, 0, 256, 160);
    c.fillStyle = terkunci ? '#ece6dc' : '#c0392b';
    c.font = 'bold 60px system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('DIJUAL', 128, 62);
    c.font = '600 28px system-ui, sans-serif';
    c.fillStyle = terkunci ? '#ece6dc' : '#221d19';
    c.fillText(hargaPeta(d.l.harga), 128, 118);
    d.papan.tekstur.needsUpdate = true;
  }

  /* ---------------- input ---------------- */

  private kena(clientX: number, clientY: number): string | null {
    const k = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(((clientX - k.left) / k.width) * 2 - 1, -((clientY - k.top) / k.height) * 2 + 1);
    this.raycaster.setFromCamera(this.pointer, this.kamera);
    const target = [...this.lahan.values()].map((d) => d.grup);
    for (const h of this.raycaster.intersectObjects(target, true)) {
      let o: THREE.Object3D | null = h.object;
      while (o) {
        if (typeof o.userData.lahanId === 'string') return o.userData.lahanId;
        o = o.parent;
      }
    }
    return null;
  }

  private gerakPointer = (e: PointerEvent): void => {
    if (e.pointerType !== 'mouse' || e.buttons) return;
    const id = this.kena(e.clientX, e.clientY);
    if (id !== this.hover) {
      this.hover = id;
      this.renderer.domElement.style.cursor = id ? 'pointer' : '';
      for (const d of this.lahan.values()) d.label.kunci = '';
    }
  };

  private mulaiKlik = (e: PointerEvent): void => {
    this.turun = { x: e.clientX, y: e.clientY };
  };

  private selesaiKlik = (e: PointerEvent): void => {
    if (!this.turun) return;
    const jarak = Math.hypot(e.clientX - this.turun.x, e.clientY - this.turun.y);
    this.turun = null;
    if (jarak > 6) return;
    const id = this.kena(e.clientX, e.clientY);
    if (id) {
      this.opsi.onPilihLahan(id);
      return;
    }
    this.kenaLain();
  };

  /** Ketukan selain lahan: fasilitas kota atau warga yang lewat. */
  private kenaLain(): void {
    const target: THREE.Object3D[] = [...[...this.fasilitas.values()].map((f) => f.grup), this.badanPejalan];
    for (const h of this.raycaster.intersectObjects(target, true)) {
      if (h.object === this.badanPejalan && h.instanceId !== undefined) {
        this.opsi.onInfo?.(this.infoWarga(h.instanceId));
        return;
      }
      let o: THREE.Object3D | null = h.object;
      while (o) {
        if (typeof o.userData.fasilitasId === 'string') {
          this.opsi.onFasilitas?.(o.userData.fasilitasId as IdFasilitas);
          return;
        }
        o = o.parent;
      }
    }
  }

  /* ---------------- loop ---------------- */

  private aturCahaya(): void {
    const jam = (this.menit % 1440) / 60 + 7;
    const siang = Math.max(0, Math.sin(((jam - 6) / 14) * Math.PI));
    const malam = Math.min(1, Math.max(0, (jam - 18) / 2.5));
    this.hemi.intensity = 0.45 + siang * 1.1;
    this.matahari.intensity = 0.25 + siang * 1.6;
    const sudut = ((jam - 6) / 14) * Math.PI;
    const t = this.kontrol.target;
    this.matahari.position.set(t.x + Math.cos(sudut) * 30, 20 + Math.sin(sudut) * 30, t.z + 18);
    this.matahari.target.position.copy(t);
    const langit = new THREE.Color(0xbfdcea)
      .lerp(new THREE.Color(0xffc98f), Math.max(0, 1 - Math.abs(jam - 17.8) / 1.4) * 0.7)
      .lerp(new THREE.Color(0x1d2748), malam);
    (this.scene.background as THREE.Color).copy(this.mewah === 3 ? new THREE.Color(0x05070f) : langit);
    for (const m of this.jendela) m.emissiveIntensity = this.mewah === 3 ? 1 : malam * 1.1;
    this.lampuJalan.emissiveIntensity = malam * 2;
  }

  private animasi = (): void => {
    this.bingkai = requestAnimationFrame(this.animasi);
    const dt = Math.min(0.05, this.jam.getDelta());
    const t = this.jam.elapsedTime;
    this.aturCahaya();

    const batas = PITCH * (N + 0.5) + 1;
    for (const m of this.mobil) {
      if (m.angkot) {
        // Berhenti 2 detik di halte yang dilewati, lalu jalan lagi tanpa langsung berhenti di halte yang sama.
        const tg = m.tunggu ?? 0;
        if (tg > 0) {
          m.tunggu = tg - dt <= 0 ? -3 : tg - dt;
          continue;
        }
        if (tg < 0) m.tunggu = Math.min(0, tg + dt);
        else if (this.halte.some((h) => Math.abs(h.x - m.grup.position.x) < 0.9 && Math.abs(h.z - m.grup.position.z) < 0.9)) {
          m.tunggu = 2;
          continue;
        }
      }
      m.pos += m.arah * m.laju * dt;
      if (m.pos > batas) m.pos = -batas;
      if (m.pos < -batas) m.pos = batas;
      if (m.sumbu === 'x') m.grup.position.set(m.pos, 0, m.garis);
      else m.grup.position.set(m.garis, 0, m.pos);
    }

    this.gerakKurir(t);
    this.gerakPejalan(dt, t);
    this.gerakKota(dt, t);
    this.gerakKereta(dt);
    this.gerakPesawat(dt, t);
    for (const b of this.perahu) {
      b.u += b.laju * dt;
      const a = b.u * Math.PI * 2;
      b.grup.position.set(DANAU.x + Math.cos(a) * b.rx, 0.05 + Math.sin(t * 2 + b.rx) * 0.03, DANAU.z + Math.sin(a) * b.rz);
      b.grup.rotation.y = Math.atan2(-Math.sin(a) * b.rx, Math.cos(a) * b.rz) - Math.PI / 2;
    }
    for (const m of this.airMancur) {
      const s = 1 + Math.sin(t * 5 + m.position.x * 7) * 0.12;
      m.scale.set(1, s, 1);
    }
    for (const d of this.lahan.values()) {
      if (!d.acara.grup.visible) continue;
      for (const o of d.acara.grup.children) {
        if (typeof o.userData.kibar === 'number') o.rotation.y = Math.sin(t * 3 + o.userData.kibar) * 0.35;
      }
      d.acara.sprite.position.y = 7.2 + Math.sin(t * 2) * 0.15;
    }

    const aktif = this.lahan.get(this.aktif);
    if (aktif) {
      this.penanda.position.set(aktif.grup.position.x, 3.2 + Math.sin(t * 2.4) * 0.25, aktif.grup.position.z);
      this.penanda.rotation.y = t * 1.2;
      this.penanda.visible = aktif.laundry.visible;
      // Label digeser ke atas supaya tidak tertutup penanda.
      aktif.label.sprite.position.y = 6;
    }
    for (const d of this.lahan.values()) if (d.l.id !== this.aktif) d.label.sprite.position.y = 4.8;

    const pilih = this.dipilih ? this.lahan.get(this.dipilih) : null;
    this.cincin.visible = !!pilih;
    if (pilih) {
      this.cincin.position.x = pilih.grup.position.x;
      this.cincin.position.z = pilih.grup.position.z;
      const s = 1 + Math.sin(t * 4) * 0.04;
      this.cincin.scale.set(s, s, s);
    }

    if (this.fokus) {
      const tgt = this.kontrol.target;
      const geser = this.fokus.clone().sub(tgt).multiplyScalar(Math.min(1, dt * 5));
      tgt.add(geser);
      this.kamera.position.add(geser);
      if (geser.lengthSq() < 0.0001) this.fokus = null;
    }
    // Batasi geser supaya kota tidak hilang dari layar.
    const tgt = this.kontrol.target;
    // Batas geser mencakup rel di barat, danau di timur, sawah di utara, dan bandara di selatan.
    const cx = THREE.MathUtils.clamp(tgt.x, X_REL - 4, DANAU.x + DANAU.rx) - tgt.x;
    const cz = THREE.MathUtils.clamp(tgt.z, -TEPI - 20, Z_BANDARA + 4) - tgt.z;
    if (cx || cz) {
      tgt.x += cx;
      tgt.z += cz;
      this.kamera.position.x += cx;
      this.kamera.position.z += cz;
    }
    this.kontrol.update();
    this.renderer.render(this.scene, this.kamera);
  };

  /* ---------------- kurir ---------------- */

  private buatKurir(warna: number): Kurir {
    const g = new THREE.Group();
    const badan = kotak(0.7, 0.28, 0.3, bahan(warna, { roughness: 0.5 }), 0.18);
    const kotakPaket = kotak(0.34, 0.3, 0.34, bahan(0xd9a53b), 0.46);
    kotakPaket.position.x = -0.22;
    const tubuh = kotak(0.2, 0.36, 0.24, bahan(0x1e3a5f), 0.46);
    tubuh.position.x = 0.1;
    const kepala = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), bahan(0xf2f2f2));
    kepala.position.set(0.1, 0.96, 0);
    for (const x of [-0.24, 0.26]) {
      const roda = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 10), bahan(0x222222));
      roda.rotation.x = Math.PI / 2;
      roda.position.set(x, 0.12, 0);
      g.add(roda);
    }
    g.add(badan, kotakPaket, tubuh, kepala);
    g.scale.setScalar(1.3);
    this.scene.add(g);
    const pin = new THREE.Group();
    const bola = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), bahan(0x3d6aa8, { emissive: 0x1e3a5f, emissiveIntensity: 0.4 }));
    bola.position.y = 0.75;
    const ujung = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.55, 12), bahan(0x3d6aa8));
    ujung.rotation.x = Math.PI;
    ujung.position.y = 0.3;
    pin.add(bola, ujung);
    this.scene.add(pin);
    return { grup: g, pin, jalur: [], panjang: [], bebas: -1, dipakai: false };
  }

  /** Jalur kurir menyusuri jalan: keluar ke jalan terdekat, menyusuri jalan, lalu masuk ke rumah tujuan. */
  private aturJalur(k: Kurir, dari: THREE.Vector3, ke: THREE.Vector3): void {
    const zJalan = jalanTerdekat(dari.z);
    const xJalan = jalanTerdekat(ke.x);
    k.jalur = [
      new THREE.Vector3(dari.x, 0.2, dari.z),
      new THREE.Vector3(dari.x, 0.2, zJalan),
      new THREE.Vector3(xJalan, 0.2, zJalan),
      new THREE.Vector3(xJalan, 0.2, ke.z),
      new THREE.Vector3(ke.x, 0.2, ke.z),
    ];
    k.panjang = [0];
    for (let i = 1; i < k.jalur.length; i += 1) k.panjang.push(k.panjang[i - 1] + k.jalur[i].distanceTo(k.jalur[i - 1]));
  }

  private titikJalur(k: Kurir, u: number): { p: THREE.Vector3; arah: THREE.Vector3 } {
    const total = k.panjang[k.panjang.length - 1] || 1;
    const jarak = THREE.MathUtils.clamp(u, 0, 1) * total;
    for (let i = 1; i < k.jalur.length; i += 1) {
      if (jarak <= k.panjang[i] || i === k.jalur.length - 1) {
        const seg = Math.max(1e-6, k.panjang[i] - k.panjang[i - 1]);
        const f = THREE.MathUtils.clamp((jarak - k.panjang[i - 1]) / seg, 0, 1);
        return { p: k.jalur[i - 1].clone().lerp(k.jalur[i], f), arah: k.jalur[i].clone().sub(k.jalur[i - 1]) };
      }
    }
    return { p: k.jalur[0].clone(), arah: new THREE.Vector3(1, 0, 0) };
  }

  private gerakKurir(t: number): void {
    for (const k of this.kurir.values()) k.dipakai = false;
    const sim = this.sim;
    if (sim && this.rumah.length > 0) {
      const menitHalus = this.menit + Math.min(1, (performance.now() - this.waktuUpdate) / 1000);
      for (const c of daftarCabang(sim)) {
        const asal = this.lahan.get(c.lokasi);
        if (!asal) continue;
        (c.kurirBebas ?? []).forEach((bebas, i) => {
          const sisa = bebas - menitHalus;
          if (sisa <= 0 || sisa > WAKTU_ANTAR) return;
          const kunci = `${c.lokasi}-${i}`;
          let k = this.kurir.get(kunci);
          if (!k) {
            k = this.buatKurir([0x3d6aa8, 0xd65a4a, 0x2f7a6b, 0x8b5aa0][i % 4]);
            this.kurir.set(kunci, k);
          }
          if (k.bebas !== bebas) {
            k.bebas = bebas;
            const tujuan = this.rumah[hashKurir(`${kunci}:${bebas}`) % this.rumah.length];
            this.aturJalur(k, asal.grup.position, tujuan);
          }
          k.dipakai = true;
          // Separuh waktu berangkat, separuh pulang.
          const f = 1 - sisa / WAKTU_ANTAR;
          const pergi = f < 0.5;
          const u = pergi ? f * 2 : (1 - f) * 2;
          const { p, arah } = this.titikJalur(k, u);
          if (!pergi) arah.multiplyScalar(-1);
          k.grup.position.set(p.x, 0.15 + Math.abs(Math.sin(t * 18)) * 0.03, p.z);
          if (arah.lengthSq() > 1e-6) k.grup.rotation.y = Math.atan2(-arah.z, arah.x);
          const akhir = k.jalur[k.jalur.length - 1];
          k.pin.position.set(akhir.x, 2.2 + Math.sin(t * 3) * 0.2, akhir.z);
          k.pin.visible = pergi;
        });
      }
    }
    for (const k of this.kurir.values()) {
      k.grup.visible = k.dipakai;
      if (!k.dipakai) k.pin.visible = false;
    }
  }

  /* ---------------- kota hidup ---------------- */

  /** Label melayang kecil dari kanvas. */
  private label(teks: string, latar: string, warna: string, skala = 0.9): { sprite: THREE.Sprite; c: CanvasRenderingContext2D; t: THREE.CanvasTexture } {
    const [cv, c] = kanvas(512, 96);
    const t = tekstur(cv);
    this.gambarSpanduk(c, teks, latar, warna, 512, 96);
    t.needsUpdate = true;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true }));
    sprite.scale.set(5.33 * skala, skala, 1);
    return { sprite, c, t };
  }

  private bangunFasilitas(f: (typeof FASILITAS)[number], p: THREE.Vector3): void {
    const g = new THREE.Group();
    g.position.set(p.x, 0.2, p.z);
    g.userData.fasilitasId = f.id;
    const alas = kotak(PETAK, 0.05, PETAK, bahan(0xd8cfbd));
    alas.castShadow = false;
    g.add(alas);
    const tambahGedung = (w: number, h: number, d: number, warna: number, lantai: number, z = -0.3) => {
      const b = this.gedung(w, h, d, warna, lantai);
      b.position.z = z;
      g.add(b);
      return b;
    };
    switch (f.id) {
      case 'bank': {
        tambahGedung(3.4, 2.6, 2.6, 0xe7e1d3, 2);
        for (const x of [-1.2, -0.4, 0.4, 1.2]) {
          const pilar = silinderP(0.14, 2.2, 0xf6f2e8);
          pilar.position.set(x, 1.1, 1.15);
          g.add(pilar);
        }
        const atap = new THREE.Mesh(new THREE.ConeGeometry(2.3, 0.7, 4), bahan(0x46576b));
        atap.rotation.y = Math.PI / 4;
        atap.scale.set(1, 1, 0.75);
        atap.position.set(0, 2.95, -0.1);
        g.add(atap);
        break;
      }
      case 'pajak': {
        tambahGedung(3.2, 3.2, 2.6, 0xd9d2c0, 3);
        const tiang = silinderP(0.04, 2.6, 0xdedede);
        tiang.position.set(1.6, 1.3, 1.6);
        const bendera = kotak(0.6, 0.4, 0.02, bahan(0xd0202a));
        bendera.position.set(1.9, 2.4, 1.6);
        const putih = kotak(0.6, 0.2, 0.021, bahan(0xf6f6f2));
        putih.position.set(1.9, 2.2, 1.6);
        g.add(tiang, bendera, putih);
        break;
      }
      case 'pasar-malam': {
        const rumput = kotak(PETAK - 0.2, 0.04, PETAK - 0.2, bahan(0xa8c07a), 0.03);
        rumput.castShadow = false;
        g.add(rumput);
        this.pasarMalam = this.buatPasarMalam();
        g.add(this.pasarMalam);
        break;
      }
      case 'rumah-sakit': {
        tambahGedung(3.6, 3.6, 2.8, 0xf4f6f6, 4);
        const [cv, c] = kanvas(64, 64);
        c.fillStyle = '#fff';
        c.fillRect(0, 0, 64, 64);
        c.fillStyle = '#d0202a';
        c.fillRect(24, 8, 16, 48);
        c.fillRect(8, 24, 48, 16);
        const palang = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ map: tekstur(cv) }));
        palang.position.set(0, 2.9, 1.12);
        g.add(palang);
        const ambulans = kotak(1, 0.55, 0.55, bahan(0xffffff), 0.1);
        ambulans.position.set(1.4, 0, 1.6);
        const strip = kotak(1.01, 0.1, 0.56, bahan(0xd0202a), 0.4);
        strip.position.set(1.4, 0, 1.6);
        g.add(ambulans, strip);
        break;
      }
      case 'kos': {
        tambahGedung(3.4, 2.2, 2.4, 0xf2d7c9, 2);
        for (let i = 0; i < 4; i += 1) {
          const jemur = kotak(0.3, 0.35, 0.02, bahan([0xd65a4a, 0x3d6aa8, 0xf3c35b, 0x8b5aa0][i]));
          jemur.position.set(-1.2 + i * 0.8, 1.6, 1.0);
          g.add(jemur);
        }
        const tali = kotak(3.2, 0.015, 0.015, bahan(0x444444));
        tali.position.set(0, 1.8, 1.0);
        g.add(tali);
        break;
      }
      case 'hotel': {
        tambahGedung(3, 5.2, 2.6, 0xe9d8b8, 6);
        const kanopi = kotak(1.8, 0.1, 0.9, bahan(0x7d1a20), 0.9);
        kanopi.position.set(0, 0, 1.3);
        g.add(kanopi);
        break;
      }
      case 'gudang': {
        const badan = kotak(3.8, 1.8, 3, bahan(0xb9c4cc));
        badan.position.z = -0.3;
        const atap = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 3.8, 16, 1, false, 0, Math.PI), bahan(0x8a9aa6, { side: THREE.DoubleSide }));
        atap.rotation.z = Math.PI / 2;
        atap.position.set(0, 1.8, -0.3);
        atap.scale.set(1, 1, 0.4);
        const pintu = kotak(1.4, 1.3, 0.05, bahan(0x46576b));
        pintu.position.set(0, 0, 1.22);
        g.add(badan, atap, pintu);
        for (const [x, z] of [[1.4, 1.6], [1.0, 1.7], [1.2, 1.4]] as const) {
          const peti = kotak(0.4, 0.4, 0.4, bahan(0xd9a53b));
          peti.position.set(x, 0, z);
          g.add(peti);
        }
        break;
      }
      case 'bengkel': {
        const badan = kotak(3.6, 1.7, 2.6, bahan(0xe3d6b5));
        badan.position.z = -0.4;
        const pintu = kotak(2.6, 1.3, 0.05, bahan(0x5f6a72));
        pintu.position.set(0, 0, 0.92);
        const ban = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.09, 8, 16), bahan(0x222222));
        ban.position.set(1.5, 0.3, 1.5);
        g.add(badan, pintu, ban);
        break;
      }
    }
    const papan = this.label(f.nama, '#fffdf8', '#1e3a5f', 1.0);
    papan.sprite.position.set(0, f.id === 'hotel' ? 6 : 4.2, 0);
    g.add(papan.sprite);
    const lencana = this.label('Kontrak aktif', '#2f7a6b', '#fffdf8', 0.8);
    lencana.sprite.position.set(0, f.id === 'hotel' ? 7.1 : 5.3, 0);
    lencana.sprite.visible = false;
    g.add(lencana.sprite);
    this.scene.add(g);
    this.fasilitas.set(f.id, { grup: g, lencana: lencana.sprite });
  }

  private buatPasarMalam(): THREE.Group {
    const g = new THREE.Group();
    for (let i = 0; i < 4; i += 1) {
      const t = new THREE.Group();
      const atap = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.5, 4), bahan(WARNA_TENDA[i % WARNA_TENDA.length]));
      atap.rotation.y = Math.PI / 4;
      atap.position.y = 1.25;
      const meja = kotak(1, 0.5, 0.6, bahan(0x8a5d36));
      t.add(atap, meja);
      for (const [x, z] of [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]]) {
        const tiang = kotak(0.05, 1.1, 0.05, bahan(0x444444));
        tiang.position.set(x, 0, z);
        t.add(tiang);
      }
      t.position.set(i < 2 ? -1.3 : 1.3, 0, i % 2 ? 1.2 : -1.2);
      if (i === 3) t.position.set(-1.3, 0, 0);
      g.add(t);
    }
    // Bianglala kecil yang berputar.
    const roda = new THREE.Group();
    const lingkar = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.05, 8, 24), bahan(0xf3c35b, { emissive: 0xffb347, emissiveIntensity: 0.6 }));
    roda.add(lingkar);
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      const jari = kotak(0.03, 1.1, 0.03, bahan(0xdedede));
      jari.position.set(Math.cos(a) * 0.55, Math.sin(a) * 0.55 - 0.55, 0);
      jari.rotation.z = a - Math.PI / 2;
      const kabin = kotak(0.22, 0.22, 0.22, bahan([0xd65a4a, 0x3d6aa8, 0x2f7a6b, 0xe0a83c][i % 4]));
      kabin.position.set(Math.cos(a) * 1.1, Math.sin(a) * 1.1 - 0.11, 0);
      roda.add(jari, kabin);
    }
    roda.position.set(1.2, 1.5, 0);
    roda.userData.bianglala = true;
    for (const x of [0.9, 1.5]) {
      const kaki = kotak(0.06, 1.6, 0.06, bahan(0x777777));
      kaki.position.set(x, 0, -0.1);
      g.add(kaki);
    }
    g.add(roda);
    this.bianglala = roda;
    // Untaian lampu di atas lapangan.
    for (const z of [-1.9, 1.9]) {
      for (let i = 0; i < 10; i += 1) {
        const w = [0xff6b6b, 0xffd24d, 0x6dd3ff, 0x8cff7a][i % 4];
        const l = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), bahan(w, { emissive: w, emissiveIntensity: 1.2 }));
        l.position.set(-1.9 + (i / 9) * 3.8, 1.9 - Math.sin((i / 9) * Math.PI) * 0.35, z);
        g.add(l);
      }
    }
    g.visible = false;
    return g;
  }

  private bangunProyek(pr: (typeof PROYEK_KOTA)[number], p: THREE.Vector3): void {
    const bangun = new THREE.Group();
    bangun.position.set(p.x, 0.2, p.z);
    const tanah = kotak(PETAK, 0.05, PETAK, bahan(0xb59a6e));
    tanah.castShadow = false;
    bangun.add(tanah);
    const seng = bahan(0x9fa8ad);
    for (let i = 0; i < 4; i += 1) {
      const pagar = kotak(PETAK - 0.1, 0.7, 0.04, seng);
      pagar.rotation.y = (i * Math.PI) / 2;
      const o = PETAK / 2 - 0.05;
      pagar.position.set(i === 1 ? o : i === 3 ? -o : 0, 0, i === 0 ? o : i === 2 ? -o : 0);
      bangun.add(pagar);
    }
    const besi = bahan(0xc8792e);
    for (const x of [-1, 0, 1]) {
      for (const z of [-1, 0, 1]) {
        const k = kotak(0.08, 2.4, 0.08, besi);
        k.position.set(x * 1.1, 0, z * 1.1);
        bangun.add(k);
      }
    }
    for (const y of [1.2, 2.4]) {
      const lt = kotak(2.4, 0.08, 2.4, bahan(0xb0b0a8));
      lt.position.y = y;
      bangun.add(lt);
    }
    const derek = new THREE.Group();
    const menara = kotak(0.2, 4.6, 0.2, bahan(0xf3c35b));
    const lengan = kotak(3.4, 0.14, 0.14, bahan(0xf3c35b), 4.6);
    lengan.position.x = 1;
    const tali = kotak(0.02, 1.6, 0.02, bahan(0x333333), 3.0);
    tali.position.x = 2.4;
    derek.add(menara, lengan, tali);
    derek.position.set(-1.7, 0, -1.7);
    derek.userData.derek = true;
    bangun.add(derek);
    const papan = this.label(`Segera: ${pr.nama} · level ${pr.minLevel}`, '#f3c35b', '#221d19', 0.9);
    papan.sprite.position.y = 5.4;
    bangun.add(papan.sprite);
    this.scene.add(bangun);

    const jadi = new THREE.Group();
    jadi.position.set(p.x, 0.2, p.z);
    const tinggi = pr.nama === 'Menara kantor' ? 7.5 : pr.nama === 'Apartemen hijau' ? 6.2 : pr.nama === 'Mal kecil' ? 2.6 : pr.nama === 'Ruko baru' ? 2.2 : 3;
    const warna = [0xe7d3b3, 0xcfd8e3, 0xd9c7a6, 0xc9d6d0][pr.minLevel % 4];
    const b = this.gedung(pr.nama === 'Mal kecil' ? 3.8 : 3, tinggi, 3, warna, Math.max(1, Math.round(tinggi / 1.1)));
    jadi.add(b);
    if (pr.nama === 'Apartemen hijau') {
      for (let i = 0; i < 5; i += 1) {
        const pot = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), bahan(0x5d8a45));
        pot.position.set(-1.2 + i * 0.6, 1 + i * 1.05, 1.5);
        jadi.add(pot);
      }
    }
    const nama = this.label(pr.nama, '#fffdf8', '#1e3a5f', 0.85);
    nama.sprite.position.y = tinggi + 0.8;
    jadi.add(nama.sprite);
    jadi.visible = false;
    this.scene.add(jadi);
    this.proyek.push({ minLevel: pr.minLevel, bangun, jadi });
  }

  /** Tambahan di tiap lahan: lingkar kekuasaan, papan iklan, rambu renovasi, dan halte. */
  private bangunTambahanLahan(): void {
    for (const d of this.lahan.values()) {
      const p = d.grup.position;
      const kuasa = new THREE.Mesh(new THREE.RingGeometry(2.7, 3.5, 40), new THREE.MeshBasicMaterial({ color: 0x2f9a4a, transparent: true, opacity: 0.55, depthWrite: false }));
      kuasa.rotation.x = -Math.PI / 2;
      kuasa.position.set(p.x, 0.17, p.z);
      kuasa.visible = false;
      this.scene.add(kuasa);

      const iklan = new THREE.Group();
      const [cv, c] = kanvas(512, 256);
      const t = tekstur(cv);
      const muka = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.3), new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.25 }));
      muka.position.y = 3.2;
      const belakang = kotak(2.7, 1.4, 0.08, bahan(0x3a3c44), 2.5);
      belakang.position.z = -0.06;
      iklan.add(muka, belakang);
      for (const x of [-0.9, 0.9]) {
        const kaki = kotak(0.1, 2.6, 0.1, bahan(0x3a3c44));
        kaki.position.set(x, 0, -0.1);
        iklan.add(kaki);
      }
      iklan.position.set(p.x + 1.6, 0.15, p.z + 1.9);
      iklan.rotation.y = Math.PI / 4;
      iklan.visible = false;
      this.scene.add(iklan);

      const renov = new THREE.Group();
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        const kerucut = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.45, 8), bahan(0xff7a1a));
        kerucut.position.set(Math.cos(a) * 2.6, 0.38, Math.sin(a) * 2.6);
        const strip = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.07, 8), bahan(0xffffff));
        strip.position.set(Math.cos(a) * 2.6, 0.42, Math.sin(a) * 2.6);
        renov.add(kerucut, strip);
      }
      const rambu = this.label('Kawasan ditata ulang', '#ff7a1a', '#221d19', 0.8);
      rambu.sprite.position.y = 1.4;
      renov.add(rambu.sprite);
      renov.position.set(p.x, 0.15, p.z);
      renov.visible = false;
      this.scene.add(renov);

      this.ekstra.set(d.l.id, { kuasa, iklan, iklanC: c, iklanT: t, iklanKunci: '', renov });

      if ((HALTE as readonly string[]).includes(d.l.id)) {
        const bx = d.l.blok[0] * PITCH;
        const arah = Math.sign(p.x - bx) || 1;
        const h = new THREE.Group();
        const atap = kotak(1.4, 0.06, 0.6, bahan(0x2f7a6b), 1.2);
        const kaca = kotak(1.3, 0.9, 0.03, bahan(0x8fb7c4, { transparent: true, opacity: 0.6 }), 0.25);
        kaca.position.z = -0.25;
        const bangku = kotak(1, 0.08, 0.25, bahan(0x8a5d36), 0.4);
        const tanda = kotak(0.06, 1.6, 0.06, bahan(0x3a3c44));
        tanda.position.x = 0.8;
        const plang = kotak(0.35, 0.35, 0.04, bahan(0x3d6aa8), 1.5);
        plang.position.x = 0.8;
        h.add(atap, kaca, bangku, tanda, plang);
        for (const x of [-0.65, 0.65]) {
          const kaki = kotak(0.05, 1.2, 0.05, bahan(0x3a3c44));
          kaki.position.set(x, 0, 0.25);
          h.add(kaki);
        }
        h.position.set(bx + arah * (BLOK / 2 - 0.45), 0.15, p.z);
        h.rotation.y = arah > 0 ? -Math.PI / 2 : Math.PI / 2;
        this.scene.add(h);
        this.halte.push(new THREE.Vector3(h.position.x + arah * 1.2, 0, h.position.z));
      }
    }
  }

  /** Angkot biru yang berhenti di halte, gerobak pedagang, dan kurir saingan. */
  private bangunLaluLintasKota(): void {
    const garis: number[] = [];
    for (let i = -N - 1; i <= N; i += 1) garis.push((i + 0.5) * PITCH);
    for (let i = 0; i < 4; i += 1) {
      const g = new THREE.Group();
      const badan = kotak(1.3, 0.55, 0.62, bahan(0x3d8bd6, { roughness: 0.5 }), 0.12);
      const atap = kotak(1.2, 0.08, 0.58, bahan(0xf3efe3), 0.67);
      const strip = kotak(1.31, 0.08, 0.63, bahan(0xf3c35b), 0.42);
      g.add(badan, atap, strip);
      for (const x of [-0.42, 0.42]) {
        for (const z of [-0.3, 0.3]) {
          const roda = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 10), bahan(0x222222));
          roda.rotation.x = Math.PI / 2;
          roda.position.set(x, 0.13, z);
          g.add(roda);
        }
      }
      const sumbu: 'x' | 'z' = i % 2 ? 'x' : 'z';
      const arah = i < 2 ? 1 : -1;
      const m: Mobil = { grup: g, sumbu, garis: garis[1 + (i % 4)] + arah * 0.55, arah, laju: 3.2, pos: (i - 2) * 12, angkot: true, tunggu: 0 };
      if (sumbu === 'z') g.rotation.y = arah > 0 ? -Math.PI / 2 : Math.PI / 2;
      else g.rotation.y = arah > 0 ? 0 : Math.PI;
      this.mobil.push(m);
      this.scene.add(g);
    }
    const kotakJalur = this.jalurPejalan.filter((j) => j.jalur.jenis === 'kotak');
    const warnaGerobak = [0xd65a4a, 0x2f7a6b, 0xe0a83c, 0x3d6aa8, 0xf3efe3];
    for (let i = 0; i < 6; i += 1) {
      const g = new THREE.Group();
      const kotakG = kotak(0.6, 0.4, 0.4, bahan(warnaGerobak[i % warnaGerobak.length]), 0.2);
      const payung = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.25, 8), bahan(i % 2 ? 0xd65a4a : 0x3d6aa8));
      payung.position.y = 1.1;
      const tiang = kotak(0.03, 0.6, 0.03, bahan(0x444444), 0.55);
      const roda = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 10), bahan(0x222222));
      roda.rotation.x = Math.PI / 2;
      roda.position.set(0.15, 0.14, 0.22);
      const orang = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.3, 3, 8), bahan(0x6f5a46));
      orang.position.set(-0.45, 0.4, 0);
      g.add(kotakG, payung, tiang, roda, orang);
      this.scene.add(g);
      this.gerobak.push({ grup: g, jalur: kotakJalur[(i * 5 + 2) % kotakJalur.length].jalur, u: i / 6, laju: 0.25 + (i % 3) * 0.05, arah: i % 2 ? 1 : -1 });
    }
  }

  /** Hewan: merpati di alun-alun, bebek di danau, dan kucing liar di trotoar. */
  private bangunHewan(): void {
    const alun = Object.entries(BLOK_TETAP).find(([, v]) => v === 'alun')![0].split(',').map(Number);
    const ax = alun[0] * PITCH;
    const az = alun[1] * PITCH;
    for (let i = 0; i < 14; i += 1) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 5), bahan(i % 3 ? 0x9aa0a8 : 0xf2f2f2));
      m.scale.set(1.4, 0.9, 0.9);
      const a = (i / 14) * Math.PI * 2;
      const r = 1.9 + (i % 3) * 0.25;
      m.position.set(ax + Math.cos(a) * r, 0.3, az + Math.sin(a) * r);
      this.scene.add(m);
      this.merpati.push({ m, x: m.position.x, z: m.position.z, fase: i * 1.7 });
    }
    for (let i = 0; i < (this.mewah === 3 ? 0 : 5); i += 1) {
      const g = new THREE.Group();
      const badan = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), bahan(i === 0 ? 0xf3efe3 : 0x8a6a3c));
      badan.scale.set(1.4, 0.8, 1);
      const kepala = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), bahan(i === 0 ? 0xf3efe3 : 0x2f6b3a));
      kepala.position.set(0.2, 0.15, 0);
      const paruh = kotak(0.08, 0.03, 0.05, bahan(0xf3a33b), 0.13);
      paruh.position.x = 0.3;
      g.add(badan, kepala, paruh);
      this.scene.add(g);
      this.bebek.push({ grup: g, u: i * 0.035, laju: 0.012 });
    }
    const kotakJalur = this.jalurPejalan.filter((j) => j.jalur.jenis === 'kotak');
    for (let i = 0; i < 4; i += 1) {
      const g = new THREE.Group();
      const warna = [0xe08a3c, 0x3a3a3a, 0xf3efe3, 0x8a6a3c][i];
      const badan = kotak(0.32, 0.14, 0.12, bahan(warna), 0.1);
      const kepala = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), bahan(warna));
      kepala.position.set(0.2, 0.3, 0);
      const ekor = kotak(0.03, 0.2, 0.03, bahan(warna), 0.2);
      ekor.position.x = -0.18;
      g.add(badan, kepala, ekor);
      this.scene.add(g);
      this.kucingLiar.push({ grup: g, jalur: kotakJalur[(i * 7 + 3) % kotakJalur.length].jalur, u: i * 0.27, laju: 0.08 + i * 0.02 });
    }
  }

  /** Cuaca di peta: hujan rintik, payung, dan layangan saat kemarau cerah. */
  private bangunCuacaPeta(): void {
    const jumlah = 700;
    const pos = new Float32Array(jumlah * 6);
    for (let i = 0; i < jumlah; i += 1) {
      const x = (Math.random() - 0.5) * 110;
      const z = (Math.random() - 0.5) * 110;
      const y = Math.random() * 30;
      pos.set([x, y + 0.7, z, x - 0.08, y, z + 0.05], i * 6);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.hujanPeta = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xc6dcef, transparent: true, opacity: 0.55 }));
    this.hujanPeta.frustumCulled = false;
    this.hujanPeta.visible = false;
    this.scene.add(this.hujanPeta);
    for (let i = 0; i < 5; i += 1) {
      const g = new THREE.Group();
      const w = [0xd65a4a, 0xf3c35b, 0x3d6aa8, 0x2f7a6b, 0x8b5aa0][i];
      const muka = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), bahan(w, { side: THREE.DoubleSide }));
      muka.scale.set(1, 1.3, 0.05);
      const ekor = kotak(0.05, 1.2, 0.02, bahan(0xf3efe3));
      ekor.position.y = -1.3;
      g.add(muka, ekor);
      g.position.set(-20 + i * 9, 13 + (i % 2) * 2, -TEPI - 8 - (i % 3) * 3);
      g.visible = false;
      this.scene.add(g);
      this.layangan.push(g);
    }
  }

  /** Warung tenda yang buka malam di sekitar alun-alun. */
  private bangunWarungMalam(): void {
    const alun = Object.entries(BLOK_TETAP).find(([, v]) => v === 'alun')![0].split(',').map(Number);
    const g = new THREE.Group();
    for (let i = 0; i < 3; i += 1) {
      const t = new THREE.Group();
      const terpal = kotak(1.6, 0.05, 1, bahan([0x2f7a6b, 0xd65a4a, 0x3d6aa8][i]), 1.2);
      const spanduk = kotak(1.6, 0.35, 0.03, bahan(0xf3efe3), 0.85);
      spanduk.position.z = 0.5;
      const meja = kotak(1.3, 0.45, 0.5, bahan(0x8a5d36));
      const lampu = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), bahan(0xfff1c2, { emissive: 0xffd27a, emissiveIntensity: 1.5 }));
      lampu.position.y = 1.1;
      t.add(terpal, spanduk, meja, lampu);
      for (const [x, z] of [[-0.75, -0.45], [0.75, -0.45], [-0.75, 0.45], [0.75, 0.45]]) {
        const tiang = kotak(0.04, 1.2, 0.04, bahan(0x444444));
        tiang.position.set(x, 0, z);
        t.add(tiang);
      }
      t.position.set(alun[0] * PITCH - 3 + i * 3, 0.15, alun[1] * PITCH + BLOK / 2 + 0.2);
      g.add(t);
    }
    g.visible = false;
    this.scene.add(g);
    this.warungMalam = g;
  }

  /** Tol bandara: jalan layang di selatan kota yang dibuka di level tertentu. */
  private bangunTol(): void {
    const g = new THREE.Group();
    const z = TEPI + 9;
    const panjang = 2 * TEPI + 24;
    const dek = kotak(panjang, 0.3, 2.2, bahan(0x6b6f76), 2.2);
    dek.position.x = 6;
    g.add(dek);
    for (const s of [-1, 1]) {
      const pembatas = kotak(panjang, 0.3, 0.1, bahan(0xd9d4c8), 2.5);
      pembatas.position.set(6, 0, s * 1.05);
      g.add(pembatas);
    }
    for (let x = -TEPI; x <= TEPI + 12; x += 7) {
      const pilar = kotak(0.6, 2.2, 0.8, bahan(0xb9b2a5));
      pilar.position.x = x;
      g.add(pilar);
    }
    const papan = this.label(`Tol Bandara · dibuka level ${LEVEL_TOL}`, '#2f7a6b', '#fffdf8', 0.8);
    papan.sprite.position.set(-TEPI + 4, 4.2, 0);
    g.add(papan.sprite);
    g.position.z = z;
    g.visible = false;
    this.scene.add(g);
    this.tol = g;
    for (let i = 0; i < 5; i += 1) {
      const m = kotak(1.1, 0.38, 0.6, bahan([0xd65a4a, 0xf3efe3, 0x3d6aa8, 0xe0a83c, 0x3a3c44][i]), 0);
      m.position.set(-TEPI + i * 10, 2.55, z + (i % 2 ? 0.5 : -0.5));
      m.visible = false;
      this.scene.add(m);
      this.mobilTol.push({ m, arah: i % 2 ? 1 : -1 });
    }
  }

  /** Hiasan hari besar di peta: Natal, Lebaran, dan 17-an. */
  private bangunHiasanKota(): void {
    const alun = Object.entries(BLOK_TETAP).find(([, v]) => v === 'alun')![0].split(',').map(Number);
    const ax = alun[0] * PITCH;
    const az = alun[1] * PITCH;
    // Natal: pohon besar di alun-alun dan lampu warna di tiang jalan.
    const natal = new THREE.Group();
    const daun = bahan(0x2f6b3a, { roughness: 0.85 });
    for (const [r, h, y] of [[1.5, 1.8, 1.1], [1.15, 1.5, 2.1], [0.8, 1.3, 2.95]] as const) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 14), daun);
      c.position.y = y;
      c.castShadow = true;
      natal.add(c);
    }
    const bintang = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), bahan(0xffd24d, { emissive: 0xffb300, emissiveIntensity: 1.2 }));
    bintang.position.y = 3.85;
    bintang.userData.putar = true;
    natal.add(bintang);
    const warna = [0xff4d4d, 0x4dd2ff, 0xffd24d, 0x6dff7a, 0xff7ad9];
    for (let i = 0; i < 30; i += 1) {
      const a = i * 2.3;
      const y = 0.5 + (i / 30) * 2.9;
      const r = 1.45 - (i / 30) * 1.05;
      const w = warna[i % warna.length];
      const mat = bahan(w, { emissive: w, emissiveIntensity: 1 });
      this.lampuNatal.push(mat);
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), mat);
      l.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      natal.add(l);
    }
    for (const [x, z, w] of [[1.2, 0.6, 0xd23b3b], [-1, 0.9, 0x3b6fd2], [0.3, 1.3, 0xe8c25a]] as const) {
      const kado = kotak(0.45, 0.45, 0.45, bahan(w));
      kado.position.set(x, 0, z);
      natal.add(kado);
    }
    natal.position.set(ax + 3.2, 0.2, az);
    const ucapan = this.label('Selamat Natal', '#a3242b', '#fff8ec', 0.9);
    ucapan.sprite.position.set(0, 5, 0);
    natal.add(ucapan.sprite);
    natal.visible = false;
    this.scene.add(natal);
    this.hiasan.natal = natal;

    // Lebaran: ketupat raksasa dan bedug di alun-alun.
    const lebaran = new THREE.Group();
    for (let i = 0; i < 6; i += 1) {
      const k = new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), bahan(i % 2 ? 0x2f8a3a : 0xe8c25a));
      k.scale.set(1, 1.3, 0.6);
      const a = (i / 6) * Math.PI * 2;
      k.position.set(Math.cos(a) * 4.3, 2.4, Math.sin(a) * 4.3);
      const tali = kotak(0.02, 1.2, 0.02, bahan(0x444444), 2.9);
      tali.position.set(k.position.x, 0, k.position.z);
      lebaran.add(k, tali);
    }
    const bedug = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 1, 16), bahan(0x8a5d36));
    bedug.rotation.z = Math.PI / 2;
    bedug.position.set(-3.2, 0.9, 0);
    lebaran.add(bedug);
    const salam = this.label('Selamat Idulfitri', '#2f6b3a', '#fffdf8', 0.9);
    salam.sprite.position.set(0, 4.5, 0);
    lebaran.add(salam.sprite);
    lebaran.position.set(ax, 0.2, az);
    lebaran.visible = false;
    this.scene.add(lebaran);
    this.hiasan.lebaran = lebaran;

    // 17-an: gapura merah putih di empat pintu kota dan bendera di alun-alun.
    const agustus = new THREE.Group();
    const merah = bahan(0xd0202a);
    const putih = bahan(0xf6f6f2);
    for (const [x, z, ry] of [[0, -TEPI - 0.5, 0], [0, TEPI + 0.5, 0], [-TEPI - 0.5, 0, Math.PI / 2], [TEPI + 0.5, 0, Math.PI / 2]] as const) {
      const gapura = new THREE.Group();
      for (const s of [-1, 1]) {
        for (let k = 0; k < 4; k += 1) {
          const blok = kotak(0.4, 0.5, 0.4, k % 2 ? putih : merah, k * 0.5);
          blok.position.x = s * 2.2;
          gapura.add(blok);
        }
      }
      const atas = kotak(4.8, 0.4, 0.4, merah, 2);
      const atas2 = kotak(4.8, 0.3, 0.41, putih, 2.4);
      gapura.add(atas, atas2);
      gapura.position.set(x, 0, z);
      gapura.rotation.y = ry;
      agustus.add(gapura);
    }
    const tiang = kotak(0.08, 5, 0.08, bahan(0xdedede));
    tiang.position.set(ax - 3.2, 0.2, az);
    const bm = kotak(1.2, 0.4, 0.03, merah, 4.4);
    bm.position.set(ax - 2.6, 0.2, az);
    const bp = kotak(1.2, 0.4, 0.031, putih, 4.0);
    bp.position.set(ax - 2.6, 0.2, az);
    agustus.add(tiang, bm, bp);
    agustus.visible = false;
    this.scene.add(agustus);
    this.hiasan.agustus = agustus;

    // Imlek: lampion merah melingkari alun-alun.
    const imlek = new THREE.Group();
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), bahan(0xd4222a, { emissive: 0x8a0f14, emissiveIntensity: 0.8 }));
      l.scale.set(1, 0.85, 1);
      l.position.set(Math.cos(a) * 4.3, 2.3, Math.sin(a) * 4.3);
      const tali = kotak(0.02, 1, 0.02, bahan(0xe8c25a), 2.6);
      tali.position.set(l.position.x, 0, l.position.z);
      imlek.add(l, tali);
    }
    const gongxi = this.label('Gong Xi Fa Cai', '#c2141c', '#ffe08a', 0.9);
    gongxi.sprite.position.set(0, 4.5, 0);
    imlek.add(gongxi.sprite);
    imlek.position.set(ax, 0.2, az);
    imlek.visible = false;
    this.scene.add(imlek);
    this.hiasan.imlek = imlek;

    // Halloween: labu raksasa di alun-alun.
    const halloween = new THREE.Group();
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      const labu = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 10), bahan(0xe8771a, { emissive: 0xa04000, emissiveIntensity: 0.5 }));
      labu.scale.set(1.25, 0.85, 1.25);
      labu.position.set(Math.cos(a) * 3.6, 0.4, Math.sin(a) * 3.6);
      halloween.add(labu);
    }
    const seram = this.label('Selamat Halloween', '#d0601a', '#221d19', 0.9);
    seram.sprite.position.set(0, 4.5, 0);
    halloween.add(seram.sprite);
    halloween.position.set(ax, 0.2, az);
    halloween.visible = false;
    this.scene.add(halloween);
    this.hiasan.halloween = halloween;

    // Tahun Baru: kembang api di atas kota saat malam.
    const tahunBaru = new THREE.Group();
    const warnaApi = [0xffd24d, 0xff5a5a, 0x6dd3ff, 0x8cff7a, 0xff7ad9];
    for (let k = 0; k < 6; k += 1) {
      const n = 60;
      const posisi = new Float32Array(n * 3);
      const arah = new Float32Array(n * 3);
      for (let i = 0; i < n; i += 1) {
        const u = Math.random() * 2 - 1;
        const a = Math.random() * Math.PI * 2;
        const r = Math.sqrt(1 - u * u);
        arah.set([Math.cos(a) * r, u, Math.sin(a) * r], i * 3);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(posisi, 3));
      const titik = new THREE.Points(geo, new THREE.PointsMaterial({ color: warnaApi[k % warnaApi.length], size: 0.75, transparent: true, opacity: 1, depthWrite: false }));
      titik.frustumCulled = false;
      tahunBaru.add(titik);
      this.kembangApi.push({ titik, pusat: new THREE.Vector3((k % 3 - 1) * 16, 16 + (k % 2) * 4, (Math.floor(k / 3) - 0.5) * 18), fase: k * 0.37, arah });
    }
    const ucapan2026 = this.label('Selamat Tahun Baru', '#1e3a5f', '#ffe08a', 0.9);
    ucapan2026.sprite.position.set(ax, 4.7, az);
    tahunBaru.add(ucapan2026.sprite);
    tahunBaru.visible = false;
    this.scene.add(tahunBaru);
    this.hiasan['tahun-baru'] = tahunBaru;
  }

  /** Rumah pemilik di tepi danau atau marina: rumah taman, penthouse, atau istana sesuai kota. */
  private bangunRumahPemilik(): void {
    const pusat = new THREE.Vector3(TEPI + 9, 0, -TEPI - 7);
    const idRumah = this.kota === 'mahkota' ? 'istana' : this.kota === 'permata' ? 'penthouse' : 'rumah-asri';
    const rumah = new THREE.Group();
    rumah.position.copy(pusat);
    const halaman = kotak(9, 0.05, 7, bahan(0x8fc06a));
    halaman.castShadow = false;
    rumah.add(halaman);
    if (idRumah === 'istana') {
      const emas = bahan(0xd4af37, { metalness: 0.7, roughness: 0.3 });
      const badan = kotak(6, 2.6, 3.6, bahan(0xf6efe0));
      rumah.add(badan);
      for (const x of [-3, 3]) {
        const menara = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 4, 12), bahan(0xf6efe0));
        menara.position.set(x, 2, 0);
        const kubah = new THREE.Mesh(new THREE.SphereGeometry(0.75, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), emas);
        kubah.position.set(x, 4, 0);
        rumah.add(menara, kubah);
      }
      const kubahTengah = new THREE.Mesh(new THREE.SphereGeometry(1.3, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), emas);
      kubahTengah.position.y = 2.6;
      const kolam = kotak(3.4, 0.08, 1.4, bahan(0x4fb3e0, { roughness: 0.1 }));
      kolam.position.set(0, 0.04, 3);
      rumah.add(kubahTengah, kolam);
    } else if (idRumah === 'penthouse') {
      const menara = this.gedung(3.4, 9, 3.4, 0xcfdde8, 10);
      const atap = kotak(3.8, 0.3, 3.8, bahan(0xc9a227, { metalness: 0.6, roughness: 0.3 }), 9);
      const taman = kotak(3, 0.3, 3, bahan(0x5d8a45), 9.3);
      rumah.add(menara, atap, taman);
    } else {
      const dinding = kotak(4, 1.8, 3, bahan(0xf2ddc0));
      const atap = new THREE.Mesh(new THREE.ConeGeometry(3.1, 1.4, 4), bahan(0xb4593c));
      atap.rotation.y = Math.PI / 4;
      atap.scale.z = 0.75;
      atap.position.y = 2.5;
      const pagar = kotak(8.6, 0.4, 0.08, bahan(0xf4efe4));
      pagar.position.z = 3.4;
      rumah.add(dinding, atap, pagar);
    }
    const papan = this.label('Rumah pemilik', '#1e3a5f', '#ffe08a', 0.8);
    papan.sprite.position.y = idRumah === 'penthouse' ? 11 : 5.4;
    rumah.add(papan.sprite);
    rumah.visible = false;
    this.scene.add(rumah);
    const mobil = new THREE.Group();
    const badanMobil = kotak(1.2, 0.42, 0.66, bahan(0x3d6aa8), 0.12);
    const kabin = kotak(0.66, 0.32, 0.6, bahan(0x8fb7c4), 0.54);
    mobil.add(badanMobil, kabin);
    mobil.position.set(pusat.x - 3, 0, pusat.z + 2.4);
    const sport = new THREE.Group();
    const badanSport = kotak(1.4, 0.3, 0.7, bahan(0xd0202a, { metalness: 0.5, roughness: 0.3 }), 0.12);
    const kabinSport = kotak(0.6, 0.22, 0.6, bahan(0x222222), 0.42);
    sport.add(badanSport, kabinSport);
    sport.position.set(pusat.x - 1.2, 0, pusat.z + 2.4);
    const heli = new THREE.Group();
    const landas = new THREE.Mesh(new THREE.CircleGeometry(1.4, 24), bahan(0x55606b));
    landas.rotation.x = -Math.PI / 2;
    landas.position.y = 0.05;
    const tubuh = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), bahan(0x1e3a5f));
    tubuh.scale.set(1.4, 0.9, 0.9);
    tubuh.position.y = 0.6;
    const ekor = kotak(1.2, 0.12, 0.12, bahan(0x1e3a5f), 0.65);
    ekor.position.x = -1.1;
    const baling = kotak(2.6, 0.03, 0.12, bahan(0x222222), 1.15);
    heli.add(landas, tubuh, ekor, baling);
    heli.position.set(pusat.x + 3.2, 0, pusat.z + 1.6);
    mobil.visible = sport.visible = heli.visible = false;
    this.scene.add(mobil, sport, heli);
    this.rumahPemilik = { rumah, mobil, sport, heli, baling, idRumah };
  }

  /** Klik warga: nama, kegiatan, dan apakah ia pelanggan tetapmu. */
  private infoWarga(i: number): string {
    const sim = this.sim;
    const tetap = sim?.langganan ?? [];
    if (tetap.length > 0 && i % 4 === 0) {
      const p = tetap[i % tetap.length];
      return `${p.nama}, pelanggan tetapmu. Sudah ${p.kunjungan} kali datang${p.memberKg > 0 ? ', member aktif' : ''}.`;
    }
    const nama = NAMA_WARGA[i % NAMA_WARGA.length];
    const waktu = sim ? waktuHari(sim.menit) : 'siang';
    const kegiatan: Record<string, string[]> = {
      pagi: ['berangkat kerja', 'mengantar anak sekolah', 'belanja ke pasar', 'olahraga pagi'],
      siang: ['makan siang', 'pulang kuliah', 'mencari tempat laundry', 'jalan-jalan'],
      sore: ['pulang kerja', 'jalan sore di taman', 'mampir ke warung', 'menunggu angkot'],
      malam: ['cari makan malam', 'jalan-jalan malam', 'pulang lembur', 'nongkrong di alun-alun'],
    };
    const k = kegiatan[waktu];
    return `${nama} sedang ${k[(i >> 2) % k.length]}. Belum pernah mencuci di tokomu.`;
  }

  /** Sinkron kota hidup dengan keadaan permainan. */
  private perbaruiKota(sim: SimulasiState, lv: number): void {
    for (const pr of this.proyek) {
      pr.jadi.visible = lv >= pr.minLevel;
      pr.bangun.visible = lv < pr.minLevel;
    }
    if (this.tol) this.tol.visible = lv >= LEVEL_TOL && this.mewah !== 3;
    for (const m of this.mobilTol) m.m.visible = lv >= LEVEL_TOL && this.mewah !== 3;
    if (this.pasarMalam) this.pasarMalam.visible = pasarMalamAktif(sim.menit);
    const kontrak = new Set(fasilitasBerkontrak(sim));
    for (const [id, f] of this.fasilitas) f.lencana.visible = kontrak.has(id);
    for (const [id, e] of this.ekstra) {
      const punya = cabangDi(sim, id) >= 0;
      const rival = (sim.saingan ?? []).some((r) => r.lokasi === id);
      e.kuasa.visible = punya || rival;
      (e.kuasa.material as THREE.MeshBasicMaterial).color.setHex(punya ? 0x2f9a4a : 0xd0402a);
      const iklan = punya && billboardAktif(sim, id);
      e.iklan.visible = iklan;
      const nama = sim.profil?.laundry || 'Laundry';
      if (iklan && e.iklanKunci !== nama) {
        e.iklanKunci = nama;
        const c = e.iklanC;
        c.fillStyle = '#1e3a5f';
        c.fillRect(0, 0, 512, 256);
        c.fillStyle = '#f3c35b';
        c.fillRect(0, 200, 512, 56);
        c.fillStyle = '#fffdf8';
        c.textAlign = 'center';
        let ukuran = 64;
        c.font = `bold ${ukuran}px Georgia, serif`;
        while (c.measureText(nama).width > 480 && ukuran > 28) {
          ukuran -= 4;
          c.font = `bold ${ukuran}px Georgia, serif`;
        }
        c.fillText(nama, 256, 110);
        c.font = '32px system-ui, sans-serif';
        c.fillText('Cuci · Kering · Setrika', 256, 165);
        c.fillStyle = '#221d19';
        c.font = 'bold 30px system-ui, sans-serif';
        c.fillText('Bersih, wangi, diantar!', 256, 238);
        e.iklanT.needsUpdate = true;
      }
      const r = sim.renovasi;
      e.renov.visible = !!r && r.lokasi === id && sim.menit < r.sampai;
    }
    const besar = kalender(hari(sim.menit)).besar?.id;
    if (this.hiasan.natal) this.hiasan.natal.visible = natalAktif();
    if (this.hiasan.lebaran) this.hiasan.lebaran.visible = besar === 'jelang-lebaran' || besar === 'lebaran' || besar === 'mudik';
    if (this.hiasan.agustus) this.hiasan.agustus.visible = besar === 'agustusan';
    const ev = hiasanEvent();
    for (const id of ['imlek', 'halloween', 'tahun-baru'] as const) {
      const g = this.hiasan[id];
      if (g) g.visible = ev === id;
    }
    this.hujanPeta.visible = sim.cuaca === 'hujan' && this.mewah !== 3;
    if (this.rumahPemilik) {
      const milik = sim.milikPribadi ?? [];
      const r = this.rumahPemilik;
      r.rumah.visible = milik.includes(r.idRumah);
      r.mobil.visible = r.rumah.visible && milik.includes('mobil-keluarga');
      r.sport.visible = r.rumah.visible && milik.includes('mobil-sport');
      r.heli.visible = r.rumah.visible && milik.includes('helikopter');
    }
    const kemarau = kalender(hari(sim.menit)).musim === 'kemarau' && sim.cuaca === 'cerah' && this.mewah !== 3;
    for (const l of this.layangan) l.visible = kemarau;
    // Kurir saingan bolak-balik dari gerainya.
    for (const r of sim.saingan ?? []) {
      if (this.kurirSaingan.has(r.lokasi)) continue;
      const asal = this.lahan.get(r.lokasi);
      if (!asal || this.rumah.length === 0) continue;
      const k = this.buatKurir(0xc0392b);
      k.pin.visible = false;
      this.aturJalur(k, asal.grup.position, this.rumah[hashKurir(r.lokasi) % this.rumah.length]);
      this.kurirSaingan.set(r.lokasi, k);
    }
    for (const [lok, k] of this.kurirSaingan) {
      if (!(sim.saingan ?? []).some((r) => r.lokasi === lok)) {
        k.grup.visible = false;
        k.pin.visible = false;
      }
    }
  }

  private gerakKota(dt: number, t: number): void {
    const malam = (() => {
      const jam = (this.menit % 1440) / 60 + 7;
      return jam >= 18.5;
    })();
    if (this.warungMalam) this.warungMalam.visible = malam;
    if (this.bianglala && this.pasarMalam?.visible) this.bianglala.rotation.z = t * 0.5;
    for (const g of this.gerobak) {
      g.u += (g.arah * g.laju * dt) / (g.jalur.jenis === 'kotak' ? g.jalur.h * 8 : 30);
      const q = titikJalurPejalan(g.jalur, g.u, -0.2);
      g.grup.position.set(q.x, 0.2, q.z);
      g.grup.rotation.y = q.sudut + (g.arah < 0 ? Math.PI : 0) - Math.PI / 2;
    }
    for (const k of this.kucingLiar) {
      k.u += (k.laju * dt) / (k.jalur.jenis === 'kotak' ? k.jalur.h * 8 : 30);
      const q = titikJalurPejalan(k.jalur, k.u, 0.25);
      k.grup.position.set(q.x, 0.2 + Math.abs(Math.sin(t * 9 + k.u * 50)) * 0.03, q.z);
      k.grup.rotation.y = q.sudut - Math.PI / 2;
    }
    for (const p of this.merpati) {
      const lompat = Math.max(0, Math.sin(t * 1.3 + p.fase));
      p.m.position.set(p.x + Math.sin(t * 0.4 + p.fase) * 0.2, 0.28 + (lompat > 0.97 ? (lompat - 0.97) * 20 : 0), p.z + Math.cos(t * 0.3 + p.fase) * 0.2);
    }
    for (const b of this.bebek) {
      b.u += b.laju * dt;
      const a = b.u * Math.PI * 2;
      const rx = DANAU.rx * 0.55;
      const rz = DANAU.rz * 0.55;
      b.grup.position.set(DANAU.x + Math.cos(a) * rx, 0.08 + Math.sin(t * 3 + b.u * 40) * 0.02, DANAU.z + Math.sin(a) * rz);
      b.grup.rotation.y = Math.atan2(-Math.cos(a) * rz, -Math.sin(a) * rx) + Math.PI / 2;
    }
    if (this.hujanPeta.visible) {
      const pos = this.hujanPeta.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = pos.array as Float32Array;
      for (let i = 0; i < arr.length; i += 6) {
        arr[i + 1] -= dt * 22;
        arr[i + 4] -= dt * 22;
        if (arr[i + 4] < 0) {
          arr[i + 1] += 30;
          arr[i + 4] += 30;
        }
      }
      pos.needsUpdate = true;
    }
    for (const l of this.layangan) {
      if (!l.visible) continue;
      l.rotation.z = Math.sin(t * 1.4 + l.position.x) * 0.25;
      l.position.y += Math.sin(t * 0.9 + l.position.x) * 0.004;
    }
    for (const p of this.proyek) {
      if (!p.bangun.visible) continue;
      for (const o of p.bangun.children) if (o.userData.derek) o.rotation.y = Math.sin(t * 0.3 + p.minLevel) * 0.8;
    }
    if (this.tol?.visible) {
      for (const m of this.mobilTol) {
        m.m.position.x += m.arah * 6 * dt;
        if (m.m.position.x > TEPI + 16) m.m.position.x = -TEPI - 4;
        if (m.m.position.x < -TEPI - 4) m.m.position.x = TEPI + 16;
        m.m.rotation.y = m.arah > 0 ? 0 : Math.PI;
      }
    }
    if (this.rumahPemilik?.heli.visible) this.rumahPemilik.baling.rotation.y = t * 9;
    if (this.hiasan['tahun-baru']?.visible) {
      // Kembang api meletup bergiliran, lebih terang saat malam.
      for (const k of this.kembangApi) {
        const siklus = (t * 0.35 + k.fase) % 1;
        const r = siklus * 7;
        const arr = (k.titik.geometry.getAttribute('position') as THREE.BufferAttribute).array as Float32Array;
        for (let i = 0; i < arr.length; i += 3) {
          arr[i] = k.pusat.x + k.arah[i] * r;
          arr[i + 1] = k.pusat.y + k.arah[i + 1] * r - siklus * siklus * 3;
          arr[i + 2] = k.pusat.z + k.arah[i + 2] * r;
        }
        k.titik.geometry.getAttribute('position').needsUpdate = true;
        (k.titik.material as THREE.PointsMaterial).opacity = (malam ? 1 : 0.35) * (1 - siklus);
      }
    }
    if (this.hiasan.natal?.visible) {
      const fase = Math.floor(t * 2);
      this.lampuNatal.forEach((m, i) => { m.emissiveIntensity = (i + fase) % 3 === 0 ? 0.2 : 1.3; });
      this.hiasan.natal.children.forEach((o) => { if (o.userData.putar) o.rotation.y = t * 1.2; });
    }
    // Kurir saingan: pergi ke rumah pelanggan lalu pulang, terus-menerus.
    for (const [lok, k] of this.kurirSaingan) {
      if (!(this.sim?.saingan ?? []).some((r) => r.lokasi === lok)) continue;
      const f = ((t / 18 + (hashKurir(lok) % 100) / 100) % 1);
      const pergi = f < 0.5;
      const u = pergi ? f * 2 : (1 - f) * 2;
      const { p, arah } = this.titikJalur(k, u);
      if (!pergi) arah.multiplyScalar(-1);
      k.grup.visible = true;
      k.grup.position.set(p.x, 0.15, p.z);
      if (arah.lengthSq() > 1e-6) k.grup.rotation.y = Math.atan2(-arah.z, arah.x);
    }
  }

  hancur(): void {
    cancelAnimationFrame(this.bingkai);
    this.pengamat.disconnect();
    const el = this.renderer.domElement;
    el.removeEventListener('pointerdown', this.mulaiKlik);
    el.removeEventListener('pointerup', this.selesaiKlik);
    el.removeEventListener('pointermove', this.gerakPointer);
    this.kontrol.dispose();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      const buang = (x: THREE.Material) => {
        const s = x as THREE.MeshStandardMaterial;
        s.map?.dispose();
        s.emissiveMap?.dispose();
        x.dispose();
      };
      if (Array.isArray(mat)) mat.forEach(buang);
      else if (mat) buang(mat);
    });
    this.renderer.dispose();
    el.remove();
  }
}

function infoAman(id: string): Lokasi {
  return LOKASI.find((l) => l.id === id) ?? LOKASI[0];
}

const KOTA_URUT = ['asri', 'permata', 'mahkota', 'orbit'];
