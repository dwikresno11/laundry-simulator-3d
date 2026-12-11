import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { Mesin, SimulasiState } from './mesin/tipe';

interface Opsi {
  onPilihMesin: (id: number) => void;
}

interface DataMesin {
  grup: THREE.Group;
  drum: THREE.Group;
  lampu: THREE.Mesh;
  sibuk: boolean;
  mesh: THREE.Mesh[];
}

const WARNA = {
  lantai: 0xe6dcc6,
  dinding: 0xf1e6d2,
  kayu: 0x7a5230,
  kayuGelap: 0x5d3d22,
  navy: 0x1e3a5f,
  krim: 0xf3e4c5,
  kaca: 0x8fb7c4,
  besi: 0x3c3a36,
};

function kotak(w: number, h: number, d: number, warna: number): THREE.Mesh {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color: warna, roughness: 0.85, metalness: 0.02 }),
  );
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function papanTeks(teks: string): THREE.Mesh {
  const kanvas = document.createElement('canvas');
  kanvas.width = 512;
  kanvas.height = 128;
  const c = kanvas.getContext('2d');
  if (c) {
    c.fillStyle = '#1e3a5f';
    c.fillRect(0, 0, 512, 128);
    c.fillStyle = '#f3e4c5';
    c.font = 'bold 68px Georgia';
    c.textAlign = 'center';
    c.fillText(teks, 256, 88);
  }
  return new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 1.1),
    new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(kanvas), roughness: 0.9 }),
  );
}

function orang(warna: number): THREE.Group {
  const g = new THREE.Group();
  const badan = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.2, 0.5, 4, 8),
    new THREE.MeshStandardMaterial({ color: warna, roughness: 0.9 }),
  );
  badan.position.y = 0.72;
  badan.castShadow = true;
  const kepala = new THREE.Mesh(
    new THREE.SphereGeometry(0.17, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xd8a879, roughness: 0.9 }),
  );
  kepala.position.y = 1.2;
  kepala.castShadow = true;
  const kaki = kotak(0.1, 0.32, 0.12, 0x2f3640);
  kaki.position.set(-0.09, 0.16, 0);
  const kaki2 = kaki.clone();
  kaki2.position.x = 0.09;
  g.add(badan, kepala, kaki, kaki2);
  return g;
}

export class Panggung {
  private wadah: HTMLElement;
  private opsi: Opsi;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private kamera: THREE.OrthographicCamera;
  private kontrol: OrbitControls;
  private jam = new THREE.Clock();
  private bingkai = 0;
  private mesin = new Map<number, DataMesin>();
  private tokoh = new THREE.Group();
  private meshKlik: THREE.Mesh[] = [];
  private turun: { x: number; y: number } | null = null;
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();

  constructor(wadah: HTMLElement, opsi: Opsi) {
    this.wadah = wadah;
    this.opsi = opsi;
    this.scene.background = new THREE.Color(0xeae4d5);

    const w = Math.max(1, wadah.clientWidth);
    const h = Math.max(1, wadah.clientHeight);
    this.kamera = new THREE.OrthographicCamera(-8, 8, 6, -6, 0.1, 100);
    this.kamera.position.set(11, 9, 13);
    this.kamera.lookAt(0, 1, 0);
    this.sesuaikan(w, h);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    wadah.appendChild(this.renderer.domElement);

    this.kontrol = new OrbitControls(this.kamera, this.renderer.domElement);
    this.kontrol.target.set(0, 1, 0);
    this.kontrol.enablePan = false;
    this.kontrol.enableDamping = true;
    this.kontrol.dampingFactor = 0.08;
    this.kontrol.minPolarAngle = 0.75;
    this.kontrol.maxPolarAngle = 1.35;
    this.kontrol.minAzimuthAngle = -0.6;
    this.kontrol.maxAzimuthAngle = 0.8;
    this.kontrol.minZoom = 0.8;
    this.kontrol.maxZoom = 2.2;

    const hemi = new THREE.HemisphereLight(0xffffff, 0xbfae90, 1.5);
    this.scene.add(hemi);
    const matahari = new THREE.DirectionalLight(0xffffff, 1.5);
    matahari.position.set(8, 14, 9);
    matahari.castShadow = true;
    matahari.shadow.mapSize.set(512, 512);
    matahari.shadow.camera.left = -12;
    matahari.shadow.camera.right = 12;
    matahari.shadow.camera.top = 12;
    matahari.shadow.camera.bottom = -12;
    this.scene.add(matahari);

    this.bangunRuangan();
    this.scene.add(this.tokoh);

    this.renderer.domElement.addEventListener('pointerdown', this.mulaiKlik);
    this.renderer.domElement.addEventListener('pointerup', this.selesaiKlik);
    window.addEventListener('resize', this.ukur);
    this.animasi();
  }

  private sesuaikan(w: number, h: number): void {
    const aspek = w / h;
    const tinggi = 6.2;
    this.kamera.left = (-tinggi * aspek) / 2;
    this.kamera.right = (tinggi * aspek) / 2;
    this.kamera.top = tinggi / 2;
    this.kamera.bottom = -tinggi / 2;
    this.kamera.updateProjectionMatrix();
  }

  private ukur = (): void => {
    const w = Math.max(1, this.wadah.clientWidth);
    const h = Math.max(1, this.wadah.clientHeight);
    this.sesuaikan(w, h);
    this.renderer.setSize(w, h);
  };

  private bangunRuangan(): void {
    const lantai = kotak(12, 0.2, 10, WARNA.lantai);
    lantai.position.y = -0.1;
    this.scene.add(lantai);

    for (let i = -5; i <= 5; i += 1) {
      const garis = kotak(0.03, 0.01, 10, 0xd0c2a6);
      garis.position.set(i, 0.01, 0);
      garis.castShadow = false;
      this.scene.add(garis);
    }
    for (let j = -4; j <= 4; j += 1) {
      const garis = kotak(12, 0.01, 0.03, 0xd0c2a6);
      garis.position.set(0, 0.01, j);
      garis.castShadow = false;
      this.scene.add(garis);
    }

    const dinding = kotak(12, 4.2, 0.2, WARNA.dinding);
    dinding.position.set(0, 2.1, -4.3);
    this.scene.add(dinding);
    const samping = kotak(0.2, 4.2, 9, 0xe8dcc4);
    samping.position.set(-6, 2.1, 0);
    this.scene.add(samping);

    const tanda = papanTeks('LAUNDRY');
    tanda.position.set(0, 3.3, -4.18);
    this.scene.add(tanda);

    const jendela = kotak(2.2, 1.5, 0.06, WARNA.kaca);
    jendela.position.set(4, 2.4, -4.16);
    this.scene.add(jendela);

    const meja = kotak(3.4, 0.9, 0.9, WARNA.kayu);
    meja.position.set(0, 0.45, 3.2);
    this.scene.add(meja);
    const atasMeja = kotak(3.6, 0.1, 1.05, WARNA.kayuGelap);
    atasMeja.position.set(0, 0.95, 3.2);
    this.scene.add(atasMeja);

    const tali = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 8, 6),
      new THREE.MeshStandardMaterial({ color: WARNA.besi }),
    );
    tali.rotation.z = Math.PI / 2;
    tali.position.set(0, 2.8, -3.8);
    this.scene.add(tali);
    const warnaKain = [0x9b2c2c, 0x1e3a5f, 0xd8b45a, 0x4d7a5a, 0xc98a4b];
    for (let i = 0; i < 7; i += 1) {
      const kain = kotak(0.62, 0.72, 0.04, warnaKain[i % warnaKain.length]);
      kain.position.set(-3.4 + i * 1.1, 2.35, -3.8);
      kain.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.06;
      this.scene.add(kain);
    }

    const keranjang = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.38, 0.6, 10),
      new THREE.MeshStandardMaterial({ color: WARNA.kayu, roughness: 1 }),
    );
    keranjang.position.set(4.6, 0.3, 2.4);
    keranjang.castShadow = true;
    this.scene.add(keranjang);
  }

  private slot(i: number): { x: number; z: number } {
    const kolom = i % 3;
    const baris = Math.floor(i / 3);
    return { x: -3.2 + kolom * 3.2, z: -2.4 + baris * 2.0 };
  }

  private buatMesin(m: Mesin, i: number): DataMesin {
    const grup = new THREE.Group();
    const { x, z } = this.slot(i);
    grup.position.set(x, 0, z);
    const mesh: THREE.Mesh[] = [];
    const tambah = (b: THREE.Mesh) => {
      b.userData.mesinId = m.id;
      grup.add(b);
      mesh.push(b);
    };

    if (m.jenis === 'setrika') {
      const meja = kotak(1.7, 0.12, 1.1, WARNA.krim);
      meja.position.y = 0.82;
      tambah(meja);
      for (const dx of [-0.7, 0.7]) {
        const kaki = kotak(0.1, 0.8, 0.1, WARNA.besi);
        kaki.position.set(dx, 0.4, 0);
        tambah(kaki);
      }
      const setrika = new THREE.Mesh(
        new THREE.ConeGeometry(0.28, 0.4, 4),
        new THREE.MeshStandardMaterial({ color: WARNA.navy, roughness: 0.6 }),
      );
      setrika.rotation.y = Math.PI / 4;
      setrika.position.set(-0.3, 1.05, 0);
      tambah(setrika);
      const gagang = kotak(0.5, 0.08, 0.12, WARNA.kayu);
      gagang.position.set(-0.3, 1.25, 0);
      tambah(gagang);
    } else {
      const badan = kotak(1.6, 1.7, 1.25, WARNA.krim);
      badan.position.y = 0.85;
      tambah(badan);
      const panel = kotak(1.6, 0.32, 1.28, WARNA.navy);
      panel.position.y = 1.56;
      tambah(panel);
      const kenop = new THREE.Mesh(
        new THREE.CylinderGeometry(0.1, 0.1, 0.08, 12),
        new THREE.MeshStandardMaterial({ color: 0xd8b45a }),
      );
      kenop.rotation.x = Math.PI / 2;
      kenop.position.set(0.5, 1.56, 0.66);
      tambah(kenop);
      const pintu = new THREE.Mesh(
        new THREE.CylinderGeometry(0.52, 0.52, 0.08, 24),
        new THREE.MeshStandardMaterial({ color: WARNA.navy, roughness: 0.7 }),
      );
      pintu.rotation.x = Math.PI / 2;
      pintu.position.set(-0.15, 0.83, 0.66);
      tambah(pintu);
      const kaca = new THREE.Mesh(
        new THREE.CylinderGeometry(0.4, 0.4, 0.03, 24),
        new THREE.MeshStandardMaterial({ color: WARNA.kaca, roughness: 0.25, transparent: true, opacity: 0.85 }),
      );
      kaca.rotation.x = Math.PI / 2;
      kaca.position.set(-0.15, 0.83, 0.72);
      tambah(kaca);
      const drum = new THREE.Group();
      drum.position.set(-0.15, 0.83, 0.74);
      for (let k = 0; k < 3; k += 1) {
        const bilah = kotak(0.5, 0.06, 0.03, 0xe8e4da);
        bilah.rotation.z = (k * Math.PI * 2) / 3;
        bilah.castShadow = false;
        drum.add(bilah);
      }
      grup.add(drum);
    }

    const lampu = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0x3fae6a, emissive: 0x000000, emissiveIntensity: 0.5 }),
    );
    lampu.position.set(0.6, 1.72, 0.4);
    tambah(lampu);

    this.scene.add(grup);
    return { grup, drum: (grup.children.find((c) => c.type === 'Group') as THREE.Group) ?? new THREE.Group(), lampu, sibuk: false, mesh };
  }

  perbarui(sim: SimulasiState): void {
    const ada = new Set(sim.mesin.map((m) => m.id));
    for (const [id, data] of this.mesin) {
      if (ada.has(id)) continue;
      this.scene.remove(data.grup);
      this.mesin.delete(id);
    }
    this.meshKlik = [];
    sim.mesin.forEach((m, i) => {
      let data = this.mesin.get(m.id);
      if (!data) {
        data = this.buatMesin(m, i);
        this.mesin.set(m.id, data);
      }
      const { x, z } = this.slot(i);
      data.grup.position.set(x, 0, z);
      const sibuk = m.pesananId !== null && !m.rusak;
      data.sibuk = sibuk;
      const warna = m.rusak ? 0xc0392b : sibuk ? 0xd9a53b : 0x3fae6a;
      const mat = data.lampu.material as THREE.MeshStandardMaterial;
      mat.color.setHex(warna);
      mat.emissive.setHex(warna);
      this.meshKlik.push(...data.mesh);
    });

    this.tokoh.clear();
    const aktif = sim.pesanan.filter((p) => ['tawaran', 'antrian', 'proses', 'siap'].includes(p.status));
    const warnaStatus: Record<string, number> = {
      tawaran: 0x3d6f9e,
      antrian: 0xb8862b,
      proses: 0x8a4b7a,
      siap: 0x1f6b3a,
    };
    aktif.slice(0, 4).forEach((p, i) => {
      const o = orang(warnaStatus[p.status] ?? 0x3d6f9e);
      o.position.set(-2.4 + i * 1.5, 0, 4.2);
      o.rotation.y = Math.PI;
      this.tokoh.add(o);
    });
  }

  private mulaiKlik = (e: PointerEvent): void => {
    this.turun = { x: e.clientX, y: e.clientY };
  };

  private selesaiKlik = (e: PointerEvent): void => {
    if (!this.turun) return;
    const jarak = Math.hypot(e.clientX - this.turun.x, e.clientY - this.turun.y);
    this.turun = null;
    if (jarak > 6) return;
    const kotak = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(
      ((e.clientX - kotak.left) / kotak.width) * 2 - 1,
      -((e.clientY - kotak.top) / kotak.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(this.pointer, this.kamera);
    const kena = this.raycaster.intersectObjects(this.meshKlik, false);
    const id = kena[0]?.object.userData.mesinId;
    if (typeof id === 'number') this.opsi.onPilihMesin(id);
  };

  private animasi = (): void => {
    this.bingkai = requestAnimationFrame(this.animasi);
    const dt = this.jam.getDelta();
    for (const data of this.mesin.values()) {
      if (data.sibuk) data.drum.rotation.z += dt * 3.2;
    }
    const t = this.jam.elapsedTime;
    this.tokoh.children.forEach((o, i) => {
      o.position.y = Math.sin(t * 1.4 + i) * 0.03;
    });
    this.kontrol.update();
    this.renderer.render(this.scene, this.kamera);
  };

  hancur(): void {
    cancelAnimationFrame(this.bingkai);
    window.removeEventListener('resize', this.ukur);
    this.renderer.domElement.removeEventListener('pointerdown', this.mulaiKlik);
    this.renderer.domElement.removeEventListener('pointerup', this.selesaiKlik);
    this.kontrol.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
