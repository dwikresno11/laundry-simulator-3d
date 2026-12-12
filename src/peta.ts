import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { SimulasiState } from './mesin/tipe';
import { LOKASI, WAKTU_ANTAR, cabangDi, daftarCabang, hargaAmbilAlih, infoAcaraKawasan, level, type Lokasi } from './mesin/simulasi';

/*
 * Peta kota 3D.
 * - Kota 5 × 5 blok dengan jalan, trotoar, dan marka.
 * - Tiap blok punya 4 petak. Petak yang tidak dijual diisi bangunan acak:
 *   rumah, ruko, gedung kantor, apartemen, pasar, kampus, stasiun, taman.
 *   Bangunan di sekitar lahan mengikuti suasana kawasannya.
 * - Lahan yang dijual berpagar dengan papan "DIJUAL"; setelah dibeli berdiri gedung laundry.
 * - Mobil berjalan di jalan, jendela gedung menyala di malam hari.
 * Tata kota diacak dari benih permainan, jadi tetap sama setiap kali dibuka.
 */

interface Opsi {
  onPilihLahan: (id: string) => void;
}

const PITCH = 12;
const BLOK = 10;
const PETAK = 4.4;
const N = 2; // blok -N..N

type Distrik = Lokasi['distrik'];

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

  constructor(wadah: HTMLElement, sim: SimulasiState, opsi: Opsi) {
    this.wadah = wadah;
    this.opsi = opsi;
    this.acak = acakBenih((sim.benih ?? 1) * 7919 + 17);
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

    const awal = posisiLahan(infoAman(this.aktif));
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

    this.bangunJalan();
    this.bangunBlok();
    this.bangunMobil();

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
    const rumput = new THREE.Mesh(new THREE.PlaneGeometry(luas + 80, luas + 80), bahan(0x9bb57a));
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
    const matTiang = bahan(0x3f4246);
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
    for (const l of LOKASI) {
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
        const tetangga = LOKASI.find((l) => Math.abs(l.blok[0] - bx) + Math.abs(l.blok[1] - bz) === 1);
        const jauh = Math.max(Math.abs(bx), Math.abs(bz));
        // Taman kota mengambil satu blok penuh sebagai lapangan hijau di luar lahannya.
        for (let p = 0; p < 4; p += 1) {
          const pusat = pusatPetak(bx, bz, p);
          const l = lahan.find((x) => x.petak === p);
          if (l) {
            this.bangunLahan(l, pusat);
            continue;
          }
          let d: Distrik | 'pohon';
          if (lahan.length) d = lahan[0].distrik;
          else if (tetangga && this.acak() < 0.5) d = tetangga.distrik;
          else d = this.distrikAcak(jauh);
          this.bangunPetak(d, pusat);
        }
      }
    }
  }

  private distrikAcak(jauh: number): Distrik | 'pohon' {
    const r = this.acak();
    if (jauh === 0) return r < 0.45 ? 'gedung' : r < 0.85 ? 'ruko' : 'taman';
    if (jauh === 1) return r < 0.25 ? 'gedung' : r < 0.55 ? 'ruko' : r < 0.7 ? 'apartemen' : r < 0.9 ? 'rumah' : 'pohon';
    return r < 0.6 ? 'rumah' : r < 0.75 ? 'ruko' : r < 0.85 ? 'apartemen' : 'pohon';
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

  private bangunPetak(d: Distrik | 'pohon', p: THREE.Vector3): void {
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
        const lantai = 2 + Math.floor(r() * 2);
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
        const lantai = 4 + Math.floor(r() * 6);
        const b = this.gedung(3 + r() * 0.8, lantai * 0.85, 3 + r() * 0.8, this.pilih([0xb8c4cf, 0xd6d0c4, 0x8e9aa6, 0xc9b79c]), lantai);
        const puncak = kotak(1.2, 0.5, 1.2, bahan(0x6f747b));
        puncak.position.y = lantai * 0.85;
        g.add(b, puncak);
        break;
      }
      case 'apartemen': {
        this.rumah.push(p.clone());
        this.alas(p, 0xb7b0a2);
        const lantai = 7 + Math.floor(r() * 5);
        const b = this.gedung(3.9, lantai * 0.75, 2.6, this.pilih([0xe6d9c3, 0xd8c6b3, 0xcfd6dc]), lantai);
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
      default: {
        this.alas(p, 0x93b672);
        sisaPohon(5);
      }
    }
    this.scene.add(g);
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
    const badan = kotak(3.8, 2.2, 3, bahan(0xf3e4c5));
    badan.position.z = -0.4;
    const pita = kotak(3.9, 0.35, 3.1, bahan(0x1e3a5f), 2.2);
    pita.position.z = -0.4;
    const atap = kotak(3.6, 0.25, 2.8, bahan(0xd9cbb0), 2.55);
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
    const jumlah = 22;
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
      const terkunci = !punya && lv < d.l.minLevel;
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
      : rival ? `${rival} · alih Rp ${(hargaAmbilAlih(d.l.id) / 1e6).toLocaleString('id-ID')} jt`
        : terkunci ? `Terkunci · butuh level ${d.l.minLevel}` : `Dijual · Rp ${(d.l.harga / 1e6).toLocaleString('id-ID')} jt`;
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
    c.fillText(`Rp ${(d.l.harga / 1e6).toLocaleString('id-ID')} jt`, 128, 118);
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
    if (id) this.opsi.onPilihLahan(id);
  };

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
    (this.scene.background as THREE.Color).copy(langit);
    for (const m of this.jendela) m.emissiveIntensity = malam * 1.1;
    this.lampuJalan.emissiveIntensity = malam * 2;
  }

  private animasi = (): void => {
    this.bingkai = requestAnimationFrame(this.animasi);
    const dt = Math.min(0.05, this.jam.getDelta());
    const t = this.jam.elapsedTime;
    this.aturCahaya();

    const batas = PITCH * (N + 0.5) + 1;
    for (const m of this.mobil) {
      m.pos += m.arah * m.laju * dt;
      if (m.pos > batas) m.pos = -batas;
      if (m.pos < -batas) m.pos = batas;
      if (m.sumbu === 'x') m.grup.position.set(m.pos, 0, m.garis);
      else m.grup.position.set(m.garis, 0, m.pos);
    }

    this.gerakKurir(t);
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
    const b = PITCH * (N + 0.5);
    const cx = THREE.MathUtils.clamp(tgt.x, -b, b) - tgt.x;
    const cz = THREE.MathUtils.clamp(tgt.z, -b, b) - tgt.z;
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
