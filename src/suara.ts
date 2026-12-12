/*
 * Musik latar dan efek suara yang disintesis dengan Web Audio, tanpa berkas audio.
 * Peramban baru mengizinkan suara setelah ada interaksi, jadi `aktifkan()` dipanggil saat pemain menyentuh layar.
 *
 * Musik: lagu santai bergaya bossa yang dirangkai tiap langkah 1/16 dengan penjadwal lookahead.
 * Siang lebih riang, malam lebih pelan dan lembut, hujan meredam nada tinggi, listrik padam mematikan radio.
 */

const KUNCI_EFEK = 'laundry:bisu';
const KUNCI_MUSIK = 'laundry:musik';
const KUNCI_VOLUME = 'laundry:volume';

export type EfekAksi =
  | 'klik'
  | 'terima'
  | 'tolak'
  | 'beli'
  | 'gagal'
  | 'perbaiki'
  | 'kopi'
  | 'pagi'
  | 'tab'
  | 'hadiah';

type Nada = [number, number, number, number];

// Akor sebagai nomor MIDI. Siang: Cmaj7 Am7 Dm7 G7. Malam: Fmaj7 Em7 Dm7 Cmaj7.
const AKOR_SIANG: Nada[] = [[60, 64, 67, 71], [57, 60, 64, 67], [62, 65, 69, 72], [55, 59, 62, 65]];
const AKOR_MALAM: Nada[] = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]];
// Natal: C C F C | F C D7 G, dengan melodi lagu rakyat "Jingle Bells" (1857, domain publik).
const AKOR_NATAL: Nada[] = [[60, 64, 67, 72], [60, 64, 67, 72], [53, 57, 60, 65], [60, 64, 67, 72], [53, 57, 60, 65], [60, 64, 67, 72], [50, 54, 57, 60], [55, 59, 62, 65]];
const MELODI_NATAL: Array<Array<[number, number, number]>> = [
  [[0, 76, 3], [4, 76, 3], [8, 76, 7]],
  [[0, 76, 3], [4, 76, 3], [8, 76, 7]],
  [[0, 76, 3], [4, 79, 3], [8, 72, 5], [14, 74, 2]],
  [[0, 76, 14]],
  [[0, 77, 3], [4, 77, 3], [8, 77, 5], [14, 77, 2]],
  [[0, 77, 3], [4, 76, 3], [8, 76, 3], [12, 76, 2], [14, 76, 2]],
  [[0, 76, 3], [4, 74, 3], [8, 74, 3], [12, 76, 3]],
  [[0, 74, 6], [8, 79, 6]],
];
// Pentatonik C mayor untuk melodi.
const SKALA = [72, 74, 76, 79, 81, 84, 86, 88];

/* Musik intro komik: bagian sedih (A minor, pelan) dan bagian penuh harapan (C mayor). */
export type SuasanaIntro = 'sedih' | 'harap';
const INTRO_AKOR: Record<SuasanaIntro, Nada[]> = {
  sedih: [[57, 60, 64, 69], [53, 57, 60, 65], [48, 55, 60, 64], [55, 59, 62, 67]],
  harap: [[60, 64, 67, 72], [59, 62, 67, 71], [57, 60, 64, 69], [53, 57, 60, 65]],
};
const INTRO_TEMPO: Record<SuasanaIntro, number> = { sedih: 66, harap: 104 };
/** Melodi 4 birama: [langkah, midi, panjang dalam langkah]. */
const INTRO_MELODI: Record<SuasanaIntro, Array<Array<[number, number, number]>>> = {
  sedih: [
    [[0, 76, 6], [8, 74, 4], [12, 72, 4]],
    [[0, 72, 10], [12, 69, 4]],
    [[0, 67, 6], [8, 72, 4], [12, 71, 4]],
    [[0, 71, 14]],
  ],
  harap: [
    [[0, 79, 2], [2, 76, 2], [4, 79, 2], [6, 84, 4], [12, 83, 2], [14, 81, 2]],
    [[0, 79, 6], [8, 74, 2], [10, 76, 2], [12, 79, 4]],
    [[0, 81, 2], [2, 79, 2], [4, 76, 2], [6, 72, 4], [12, 74, 2], [14, 76, 2]],
    [[0, 77, 6], [8, 76, 2], [10, 74, 2], [12, 72, 4]],
  ],
};

function hz(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

function baca(kunci: string, awal: string): string {
  try {
    return localStorage.getItem(kunci) ?? awal;
  } catch {
    return awal;
  }
}

function tulis(kunci: string, nilai: string): void {
  try {
    localStorage.setItem(kunci, nilai);
  } catch {
    /* penyimpanan tidak tersedia */
  }
}

/** Pembangkit acak kecil supaya motif melodi sama tiap kali dibuka. */
function pembangkit(benih: number): () => number {
  let a = benih >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Motif 32 langkah (2 birama): indeks skala dan panjang dalam langkah, atau null untuk diam. */
function buatMotif(acak: () => number, rapat: number): Array<{ i: number; panjang: number } | null> {
  const motif: Array<{ i: number; panjang: number } | null> = new Array(32).fill(null);
  let posisi = 2 + Math.floor(acak() * 4) * 2;
  let i = 2 + Math.floor(acak() * 3);
  while (posisi < 30) {
    const panjang = [2, 2, 3, 4, 6][Math.floor(acak() * 5)];
    if (acak() < rapat) motif[posisi] = { i, panjang };
    posisi += panjang;
    i = Math.max(0, Math.min(SKALA.length - 1, i + [-2, -1, -1, 1, 1, 2, 0][Math.floor(acak() * 7)]));
  }
  return motif;
}

export class Suara {
  private ctx: AudioContext | null = null;
  private keluaran: GainNode | null = null;
  private busEfek: GainNode | null = null;
  private busMusik: GainNode | null = null;
  private saringMusik: BiquadFilterNode | null = null;
  private gema: GainNode | null = null;
  private dengung: GainNode | null = null;
  private hujan: GainNode | null = null;
  private derau: AudioBuffer | null = null;
  private targetDengung = 0;
  private targetHujan = 0;
  private langkah = 0;
  private waktuLangkah = 0;
  private malamBirama = false;
  private terakhirGuntur = 0;
  private motif = (() => {
    const acak = pembangkit(20240611);
    return [buatMotif(acak, 0.85), buatMotif(acak, 0.8), buatMotif(acak, 0.7)];
  })();

  efek: boolean;
  musik: boolean;
  volume: number;
  suasana = { malam: false, hujan: false, padam: false, tutup: false };
  /** Lagu yang sedang diputar: musik toko atau musik intro komik. */
  private lagu: 'toko' | 'intro' = 'toko';
  /** Nuansa Natal: lonceng kereta salju dan melodi Natal di lagu toko siang hari. */
  private natal = false;

  setNatal(nyala: boolean): void {
    this.natal = nyala;
  }
  private suasanaIntro: SuasanaIntro = 'sedih';
  /** Suasana intro yang sedang dimainkan; berganti di ketukan berikutnya. */
  private introMain: SuasanaIntro = 'sedih';

  constructor() {
    this.efek = baca(KUNCI_EFEK, '0') !== '1';
    this.musik = baca(KUNCI_MUSIK, '1') !== '0';
    const v = Number(baca(KUNCI_VOLUME, '0.8'));
    this.volume = Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0.8;
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (!this.ctx) return;
        if (document.hidden) void this.ctx.suspend();
        else if (this.efek || this.musik) this.aktifkan();
      });
    }
  }

  /** Membuat atau melanjutkan AudioContext. Aman dipanggil berulang. */
  aktifkan(): void {
    if (!this.efek && !this.musik) return;
    if (!this.ctx) {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      this.ctx = ctx;
      this.keluaran = ctx.createGain();
      this.keluaran.gain.value = this.volume;
      const kompres = ctx.createDynamicsCompressor();
      kompres.threshold.value = -14;
      kompres.ratio.value = 4;
      this.keluaran.connect(kompres).connect(ctx.destination);
      this.busEfek = ctx.createGain();
      this.busEfek.connect(this.keluaran);
      this.busMusik = ctx.createGain();
      this.busMusik.gain.value = 0;
      this.saringMusik = ctx.createBiquadFilter();
      this.saringMusik.type = 'lowpass';
      this.saringMusik.frequency.value = 5200;
      this.busMusik.connect(this.saringMusik).connect(this.keluaran);
      // Gema pendek untuk melodi.
      const tunda = ctx.createDelay(1);
      tunda.delayTime.value = 0.42;
      const umpan = ctx.createGain();
      umpan.gain.value = 0.32;
      this.gema = ctx.createGain();
      this.gema.gain.value = 0.28;
      this.gema.connect(tunda);
      tunda.connect(umpan).connect(tunda);
      tunda.connect(this.busMusik);
      this.derau = this.buatDerau();
      this.buatDengung();
      this.buatHujan();
      window.setInterval(this.jadwal, 50);
    }
    if (this.ctx.state === 'suspended' && !document.hidden) {
      void this.ctx.resume().then(() => {
        if (this.ctx) this.waktuLangkah = this.ctx.currentTime + 0.1;
      });
    }
    this.terapkanLatar();
  }

  setEfek(nyala: boolean): void {
    this.efek = nyala;
    tulis(KUNCI_EFEK, nyala ? '0' : '1');
    this.perbaruiStatus();
  }

  setMusik(nyala: boolean): void {
    this.musik = nyala;
    tulis(KUNCI_MUSIK, nyala ? '1' : '0');
    this.perbaruiStatus();
  }

  setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v));
    tulis(KUNCI_VOLUME, String(this.volume));
    if (this.ctx && this.keluaran) this.keluaran.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
  }

  /** Suasana menentukan gaya musik: malam, hujan, listrik padam, atau toko tutup. */
  aturSuasana(s: Partial<Suara['suasana']>): void {
    Object.assign(this.suasana, s);
    this.terapkanLatar();
  }

  /** Mengganti lagu latar. Lagu baru dimulai dari awal frasa. */
  aturLagu(lagu: 'toko' | 'intro', suasana?: SuasanaIntro): void {
    if (suasana) this.suasanaIntro = suasana;
    if (lagu === this.lagu) return;
    this.lagu = lagu;
    this.introMain = this.suasanaIntro;
    this.langkah = 0;
    if (this.ctx) this.waktuLangkah = this.ctx.currentTime + 0.15;
    this.terapkanLatar();
  }

  private perbaruiStatus(): void {
    if (!this.efek && !this.musik) {
      if (this.ctx) void this.ctx.suspend();
      return;
    }
    this.aktifkan();
  }

  private siap(): AudioContext | null {
    if (!this.efek || !this.ctx || !this.busEfek || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  private buatDerau(): AudioBuffer | null {
    if (!this.ctx) return null;
    const panjang = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, panjang, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < panjang; i += 1) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  // ---------- bahan dasar ----------

  private nadaPada(
    tujuan: AudioNode,
    t: number,
    frek: number,
    lama: number,
    jenis: OscillatorType,
    volume: number,
    frekAkhir?: number,
    serang = 0.008,
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = jenis;
    osc.frequency.setValueAtTime(frek, t);
    if (frekAkhir) osc.frequency.exponentialRampToValueAtTime(frekAkhir, t + lama);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volume, t + serang);
    g.gain.exponentialRampToValueAtTime(0.0001, t + lama);
    osc.connect(g).connect(tujuan);
    osc.start(t);
    osc.stop(t + lama + 0.05);
  }

  private derauPada(
    tujuan: AudioNode,
    t: number,
    lama: number,
    volume: number,
    jenis: BiquadFilterType,
    frek: number,
    q = 1,
    frekAkhir?: number,
    serang = 0.005,
  ): void {
    const ctx = this.ctx;
    if (!ctx || !this.derau) return;
    const src = ctx.createBufferSource();
    src.buffer = this.derau;
    const f = ctx.createBiquadFilter();
    f.type = jenis;
    f.frequency.setValueAtTime(frek, t);
    if (frekAkhir) f.frequency.exponentialRampToValueAtTime(frekAkhir, t + lama);
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volume, t + serang);
    g.gain.exponentialRampToValueAtTime(0.0001, t + lama);
    src.connect(f).connect(g).connect(tujuan);
    src.start(t, Math.random() * 1.5);
    src.stop(t + lama + 0.05);
  }

  /** Efek suara: `mulai` dalam detik dari sekarang. */
  private nada(frek: number, mulai: number, lama: number, jenis: OscillatorType, volume: number, frekAkhir?: number): void {
    const ctx = this.siap();
    if (!ctx || !this.busEfek) return;
    this.nadaPada(this.busEfek, ctx.currentTime + mulai, frek, lama, jenis, volume, frekAkhir);
  }

  private desis(mulai: number, lama: number, volume: number, jenis: BiquadFilterType, frek: number, q = 1, frekAkhir?: number, serang = 0.005): void {
    const ctx = this.siap();
    if (!ctx || !this.busEfek) return;
    this.derauPada(this.busEfek, ctx.currentTime + mulai, lama, volume, jenis, frek, q, frekAkhir, serang);
  }

  /** Bunyi lonceng: sinus dengan nada atas yang tidak harmonis. */
  private bel(frek: number, mulai: number, lama: number, volume: number): void {
    this.nada(frek, mulai, lama, 'sine', volume);
    this.nada(frek * 2.76, mulai, lama * 0.5, 'sine', volume * 0.35);
  }

  // ---------- efek suara ----------

  /** Mesin selesai. */
  ting(): void {
    this.bel(1318.5, 0, 0.5, 0.16);
    this.bel(1760, 0.12, 0.7, 0.12);
  }

  /** Lonceng pintu saat ada yang masuk. */
  lonceng(): void {
    this.bel(1046.5, 0, 0.9, 0.1);
    this.bel(1396.9, 0.05, 0.8, 0.07);
    this.bel(1174.7, 0.16, 0.7, 0.05);
  }

  /** Uang masuk. */
  koin(): void {
    this.nada(987.8, 0, 0.12, 'square', 0.045);
    this.nada(1318.5, 0.08, 0.35, 'square', 0.045);
  }

  /** Mesin rusak. */
  rusak(): void {
    this.nada(140, 0, 0.45, 'sawtooth', 0.09, 70);
    this.nada(95, 0.18, 0.4, 'sawtooth', 0.07, 50);
    this.desis(0.05, 0.5, 0.06, 'lowpass', 900, 1, 200);
  }

  /** Mesin mulai bekerja, bunyinya menurut jenis. */
  mulaiMesin(jenis: 'cuci' | 'kering' | 'setrika'): void {
    this.nada(1567.98, 0, 0.07, 'square', 0.03);
    this.nada(2093, 0.08, 0.09, 'square', 0.03);
    if (jenis === 'cuci') {
      // Air mengalir masuk tabung.
      this.desis(0.15, 1.2, 0.07, 'bandpass', 500, 1.5, 1300, 0.2);
      this.desis(0.5, 0.9, 0.04, 'bandpass', 900, 2, 450, 0.15);
    } else if (jenis === 'kering') {
      this.desis(0.15, 1.1, 0.06, 'bandpass', 300, 0.8, 900, 0.3);
      this.nada(80, 0.15, 1, 'triangle', 0.05, 120);
    } else {
      // Desis uap setrika.
      this.desis(0.15, 0.7, 0.07, 'highpass', 3500, 0.7, 5500, 0.02);
    }
  }

  /** Bunyi untuk hasil aksi di panel. */
  aksi(jenis: EfekAksi): void {
    switch (jenis) {
      case 'klik':
        this.nada(660, 0, 0.08, 'triangle', 0.06);
        break;
      case 'tab':
        this.nada(1500, 0, 0.04, 'sine', 0.035);
        break;
      case 'terima':
        this.nada(784, 0, 0.12, 'triangle', 0.08);
        this.nada(1046.5, 0.08, 0.22, 'triangle', 0.08);
        break;
      case 'tolak':
        this.nada(523.3, 0, 0.14, 'triangle', 0.06);
        this.nada(392, 0.1, 0.22, 'triangle', 0.06);
        break;
      case 'gagal':
        this.nada(220, 0, 0.13, 'square', 0.05);
        this.nada(196, 0.14, 0.2, 'square', 0.05);
        break;
      case 'beli':
        // Laci kasir lalu "kring".
        this.desis(0, 0.08, 0.08, 'bandpass', 1800, 2);
        this.nada(180, 0, 0.12, 'square', 0.04, 90);
        this.bel(2093, 0.12, 0.6, 0.09);
        this.bel(2637, 0.16, 0.55, 0.07);
        break;
      case 'perbaiki':
        for (let i = 0; i < 6; i += 1) this.desis(i * 0.06, 0.03, 0.09, 'bandpass', 2600, 4);
        this.nada(320, 0.4, 0.25, 'square', 0.04, 300);
        this.bel(1200, 0.42, 0.3, 0.05);
        break;
      case 'kopi':
        this.desis(0, 0.9, 0.06, 'bandpass', 700, 3, 1700, 0.1);
        this.nada(1046.5, 0.95, 0.2, 'sine', 0.05);
        this.nada(1318.5, 1.05, 0.3, 'sine', 0.05);
        break;
      case 'hadiah':
        this.koin();
        this.ting();
        break;
      case 'pagi':
        this.nada(523.3, 0, 0.5, 'sine', 0.07);
        this.nada(659.3, 0.15, 0.5, 'sine', 0.07);
        this.nada(784, 0.3, 0.7, 'sine', 0.07);
        // Kicau burung.
        for (const m of [0.7, 0.85, 1.3]) this.nada(2600, m, 0.09, 'sine', 0.04, 3900);
        break;
    }
  }

  /** Naik level: arpeggio naik. */
  naikLevel(): void {
    [523.3, 659.3, 784, 1046.5].forEach((f, i) => this.nada(f, i * 0.09, 0.35, 'triangle', 0.08));
    [1046.5, 1318.5, 1568].forEach((f) => this.nada(f, 0.4, 0.9, 'sine', 0.05));
    for (let i = 0; i < 5; i += 1) this.nada(2000 + i * 400, 0.45 + i * 0.05, 0.2, 'sine', 0.025);
  }

  /** Target harian tercapai: fanfar kecil. */
  target(): void {
    [392, 523.3, 659.3].forEach((f, i) => this.nada(f, i * 0.12, 0.16, 'square', 0.04));
    this.nada(784, 0.36, 0.25, 'square', 0.045);
    [523.3, 659.3, 784, 1046.5].forEach((f) => this.nada(f, 0.6, 1.1, 'triangle', 0.05));
  }

  /** Toko tutup jam 21.00: lonceng turun. */
  tutupHari(): void {
    this.bel(784, 0, 1.0, 0.09);
    this.bel(659.3, 0.3, 1.0, 0.09);
    this.bel(523.3, 0.6, 1.6, 0.1);
  }

  /** Pesanan telat. */
  telat(): void {
    [392, 370, 349.2, 311.1].forEach((f, i) => this.nada(f, i * 0.2, i === 3 ? 0.7 : 0.22, 'triangle', 0.07, i === 3 ? 290 : undefined));
  }

  /** Ulasan masuk: kilau untuk bintang bagus, gumam untuk bintang jelek. */
  ulasan(bintang: number): void {
    if (bintang >= 5) {
      [1568, 2093, 2349, 2637, 3136].forEach((f, i) => this.nada(f, 0.2 + i * 0.06, 0.25, 'sine', 0.035));
    } else if (bintang === 4) {
      this.nada(1568, 0.2, 0.25, 'sine', 0.035);
      this.nada(2093, 0.28, 0.3, 'sine', 0.035);
    } else if (bintang <= 2) {
      this.nada(233, 0.2, 0.35, 'triangle', 0.06, 196);
    }
  }

  /** Listrik padam. */
  padam(): void {
    this.nada(440, 0, 0.9, 'sawtooth', 0.06, 40);
    this.desis(0, 0.12, 0.08, 'highpass', 2000);
  }

  /** Listrik menyala lagi. */
  nyala(): void {
    this.desis(0, 0.06, 0.08, 'highpass', 2000);
    this.nada(80, 0.05, 0.6, 'sine', 0.07, 600);
    this.bel(1046.5, 0.6, 0.4, 0.06);
  }

  /** Inspektur mengetuk pintu. */
  ketuk(): void {
    for (const m of [0, 0.18, 0.36]) {
      this.nada(140, m, 0.1, 'sine', 0.12, 90);
      this.desis(m, 0.05, 0.07, 'lowpass', 600);
    }
  }

  /** Guntur jauh saat hujan. */
  guntur(): void {
    this.desis(0, 3.2, 0.16, 'lowpass', 240, 0.7, 70, 0.15);
    this.desis(0.25, 1.6, 0.1, 'lowpass', 500, 0.7, 120, 0.05);
  }

  // ---------- suara latar ----------

  /** Dengung mesin mengikuti jumlah mesin yang bekerja. */
  aturDengung(jumlahSibuk: number): void {
    this.targetDengung = Math.min(0.06, jumlahSibuk * 0.012);
    this.terapkanLatar();
  }

  aturHujan(hujan: boolean): void {
    this.targetHujan = hujan ? 0.055 : 0;
    this.suasana.hujan = hujan;
    this.terapkanLatar();
  }

  private terapkanLatar(): void {
    if (!this.ctx || !this.dengung || !this.hujan || !this.busEfek || !this.busMusik || !this.saringMusik) return;
    const t = this.ctx.currentTime;
    this.busEfek.gain.setTargetAtTime(this.efek ? 1 : 0, t, 0.05);
    this.dengung.gain.setTargetAtTime(this.targetDengung, t, 0.6);
    this.hujan.gain.setTargetAtTime(this.targetHujan, t, 1.2);
    const { padam, tutup, hujan } = this.suasana;
    const musik = !this.musik ? 0 : this.lagu === 'intro' ? 0.3 : padam ? 0 : tutup ? 0.13 : 0.22;
    this.busMusik.gain.setTargetAtTime(musik, t, padam ? 0.25 : 0.8);
    this.saringMusik.frequency.setTargetAtTime(hujan ? 1300 : 5200, t, 1.5);
  }

  private buatDengung(): void {
    if (!this.ctx || !this.busEfek) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = 55;
    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = 110.7;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 220;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.7;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 40;
    lfo.connect(lfoGain).connect(filter.frequency);
    this.dengung = ctx.createGain();
    this.dengung.gain.value = 0;
    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(this.dengung).connect(this.busEfek);
    osc.start();
    osc2.start();
    lfo.start();
  }

  private buatHujan(): void {
    if (!this.ctx || !this.busEfek || !this.derau) return;
    const ctx = this.ctx;
    const sumber = ctx.createBufferSource();
    sumber.buffer = this.derau;
    sumber.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1400;
    filter.Q.value = 0.6;
    this.hujan = ctx.createGain();
    this.hujan.gain.value = 0;
    sumber.connect(filter).connect(this.hujan).connect(this.busEfek);
    sumber.start();
  }

  // ---------- musik ----------

  private durasiLangkah(): number {
    if (this.lagu === 'intro') return 60 / INTRO_TEMPO[this.introMain] / 4;
    return 60 / (this.malamBirama ? 74 : 92) / 4;
  }

  /** Penjadwal lookahead: menjadwalkan langkah musik sedikit di depan waktu audio. */
  private jadwal = (): void => {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const sekarang = ctx.currentTime;
    if (this.suasana.hujan && this.efek && sekarang - this.terakhirGuntur > 25 && Math.random() < 0.004) {
      this.terakhirGuntur = sekarang;
      this.guntur();
    }
    if (!this.musik || (this.suasana.padam && this.lagu === 'toko')) {
      this.waktuLangkah = sekarang + 0.1;
      return;
    }
    if (this.waktuLangkah < sekarang - 0.2) this.waktuLangkah = sekarang + 0.05;
    while (this.waktuLangkah < sekarang + 0.3) {
      if (this.lagu === 'intro') {
        // Suasana intro berganti di ketukan berikutnya, lalu mulai dari awal frasa.
        if (this.langkah % 4 === 0 && this.introMain !== this.suasanaIntro) {
          this.introMain = this.suasanaIntro;
          this.langkah = 0;
        }
        this.mainkanIntro(this.langkah, this.waktuLangkah);
        this.waktuLangkah += this.durasiLangkah();
        this.langkah += 1;
        continue;
      }
      if (this.langkah % 16 === 0) this.malamBirama = this.suasana.malam || this.suasana.tutup;
      this.mainkanLangkah(this.langkah, this.waktuLangkah);
      this.waktuLangkah += this.durasiLangkah();
      this.langkah += 1;
    }
  };

  private mainkanLangkah(n: number, t: number): void {
    if (!this.busMusik || !this.gema) return;
    const bus = this.busMusik;
    const malam = this.malamBirama;
    const birama = Math.floor(n / 16);
    const st = n % 16;
    const natal = this.natal && !malam;
    const akor = natal ? AKOR_NATAL[birama % 8] : (malam ? AKOR_MALAM : AKOR_SIANG)[birama % 4];
    const d = this.durasiLangkah();
    const tt = t + (st % 2 === 1 && !natal ? d * 0.12 : 0);
    // Lonceng kereta salju tiap 1/8, lebih keras di ketukan.
    if (this.natal && st % 2 === 0) this.derauPada(bus, tt, 0.06, st % 4 === 0 ? 0.05 : 0.03, 'highpass', 8500, 2);

    // Bas: akar dan kuin ala bossa.
    let akar = akor[0];
    while (akar > 47) akar -= 12;
    if (malam) {
      if (st === 0) this.nadaPada(bus, tt, hz(akar), d * 14, 'sine', 0.22, undefined, 0.02);
      if (st === 8) this.nadaPada(bus, tt, hz(akar + 7), d * 7, 'sine', 0.14, undefined, 0.02);
    } else {
      if (st === 0 || st === 8) this.nadaPada(bus, tt, hz(akar), d * 5, 'triangle', 0.24);
      if (st === 6 || st === 14) this.nadaPada(bus, tt, hz(akar + 7), d * 2, 'triangle', 0.16);
    }

    // Perkusi lembut.
    if (st === 0 || (!malam && st === 8)) this.nadaPada(bus, tt, 120, 0.22, 'sine', malam ? 0.18 : 0.3, 45, 0.003);
    if (!malam && (st === 3 || st === 10)) this.derauPada(bus, tt, 0.05, 0.07, 'bandpass', 1800, 3);
    if (!malam && st % 2 === 0) this.derauPada(bus, tt, 0.045, st % 4 === 2 ? 0.05 : 0.025, 'highpass', 7000);
    if (malam && (st === 4 || st === 12)) this.derauPada(bus, tt, 0.12, 0.02, 'highpass', 6000, 1, undefined, 0.03);

    // Piano elektrik.
    const pukul = malam ? (st === 0 ? d * 15 : 0) : [0, 6, 10, 14].includes(st) ? (st === 0 ? d * 5 : d * 2.2) : 0;
    if (pukul > 0) {
      for (const m of akor) {
        const f = hz(m);
        this.nadaPada(bus, tt, f, pukul, 'sine', malam ? 0.045 : 0.05, undefined, malam ? 0.08 : 0.006);
        this.nadaPada(bus, tt, f * 2, pukul * 0.5, 'sine', 0.012, undefined, 0.004);
      }
    }

    // Natal: melodi lonceng bergantian dengan motif biasa.
    if (natal && Math.floor(birama / 8) % 2 === 0) {
      for (const [langkah, midi, panjang] of MELODI_NATAL[birama % 8]) {
        if (langkah !== st) continue;
        const f = hz(midi);
        this.nadaPada(bus, tt, f, d * panjang, 'sine', 0.08, undefined, 0.004);
        this.nadaPada(bus, tt, f * 3, d * 1.5, 'sine', 0.015, undefined, 0.002);
        this.nadaPada(this.gema, tt, f, d * panjang, 'sine', 0.04, undefined, 0.004);
      }
      return;
    }
    // Melodi: frasa 8 birama bergantian diam, motif A, motif B, motif A varian.
    const frasa = Math.floor(birama / 8) % 4;
    if (frasa === 0 || (malam && frasa === 2)) return;
    const motif = this.motif[frasa === 1 ? 0 : frasa === 2 ? 1 : 2];
    const not = motif[(birama % 2) * 16 + st];
    if (!not) return;
    const turun = malam ? 12 : 0;
    let midi = SKALA[not.i] - turun;
    // Langkah kuat mendarat di nada akor terdekat supaya selaras.
    if (st % 4 === 0) {
      const pilihan = akor.flatMap((m) => [m + 12, m + 24]).map((m) => m - turun);
      midi = pilihan.reduce((a, b) => (Math.abs(b - midi) < Math.abs(a - midi) ? b : a));
    }
    const lama = d * not.panjang * (malam ? 1.4 : 1);
    const vol = malam ? 0.06 : 0.07;
    this.nadaPada(bus, tt, hz(midi), lama, 'triangle', vol, undefined, 0.01);
    this.nadaPada(this.gema, tt, hz(midi), lama, 'triangle', vol, undefined, 0.01);
  }

  /** Satu langkah 1/16 musik intro komik. */
  private mainkanIntro(n: number, t: number): void {
    if (!this.busMusik || !this.gema) return;
    const bus = this.busMusik;
    const m = this.introMain;
    const birama = Math.floor(n / 16);
    const st = n % 16;
    const akor = INTRO_AKOR[m][birama % 4];
    const d = this.durasiLangkah();
    let akar = akor[0];
    while (akar > 47) akar -= 12;

    if (m === 'sedih') {
      // Pad lembut dan bas panjang di awal birama.
      if (st === 0) {
        for (const x of akor) this.nadaPada(bus, t, hz(x), d * 16, 'sine', 0.05, undefined, 0.6);
        this.nadaPada(bus, t, hz(akar), d * 15, 'triangle', 0.26, undefined, 0.05);
      }
      // Arpeggio piano naik-turun tiap 1/8.
      if (st % 2 === 0) {
        const pola = [0, 1, 2, 3, 2, 1, 2, 1];
        const midi = akor[pola[st / 2]] + 12;
        this.nadaPada(bus, t, hz(midi), d * 6, 'sine', 0.11, undefined, 0.004);
        this.nadaPada(bus, t, hz(midi) * 2, d * 2, 'sine', 0.022, undefined, 0.003);
        this.nadaPada(this.gema, t, hz(midi), d * 6, 'sine', 0.05, undefined, 0.004);
      }
      // Melodi muncul di frasa kedua tiap 8 birama.
      if (Math.floor(birama / 4) % 2 === 1) {
        for (const [langkah, midi, panjang] of INTRO_MELODI.sedih[birama % 4]) {
          if (langkah !== st) continue;
          this.nadaPada(bus, t, hz(midi), d * panjang, 'triangle', 0.1, undefined, 0.03);
          this.nadaPada(this.gema, t, hz(midi), d * panjang, 'triangle', 0.08, undefined, 0.03);
        }
      }
      return;
    }

    // Harapan: bas bergerak, ketukan ringan, akor piano, dan melodi lonceng.
    if (st === 0 || st === 8) this.nadaPada(bus, t, hz(akar), d * 5, 'triangle', 0.24);
    if (st === 6 || st === 14) this.nadaPada(bus, t, hz(akar + 7), d * 2, 'triangle', 0.16);
    if (birama >= 1) {
      if (st === 0 || st === 8) this.nadaPada(bus, t, 120, 0.22, 'sine', 0.3, 45, 0.003);
      if (st === 4 || st === 12) this.derauPada(bus, t, 0.09, 0.08, 'bandpass', 1600, 1.5);
      if (st % 2 === 0) this.derauPada(bus, t, 0.04, st % 4 === 2 ? 0.05 : 0.025, 'highpass', 7500);
    }
    const pukul = st === 0 ? d * 5 : st === 6 ? d * 2.5 : st === 10 ? d * 3 : 0;
    if (pukul > 0) {
      for (const x of akor) this.nadaPada(bus, t, hz(x), pukul, 'sine', 0.045, undefined, 0.005);
    }
    if (birama >= 2) {
      for (const [langkah, midi, panjang] of INTRO_MELODI.harap[birama % 4]) {
        if (langkah !== st) continue;
        const f = hz(midi);
        this.nadaPada(bus, t, f, d * panjang * 1.3, 'sine', 0.07, undefined, 0.004);
        this.nadaPada(bus, t, f * 3, d * 1.2, 'sine', 0.012, undefined, 0.002);
        this.nadaPada(this.gema, t, f, d * panjang, 'sine', 0.04, undefined, 0.004);
      }
    }
  }

  // ---------- efek komik ----------

  /** "DEG!": dentuman rendah dan nada sumbang saat surat PHK terlihat. */
  deg(): void {
    const ctx = this.siap();
    if (!ctx || !this.busEfek) return;
    const t = ctx.currentTime;
    this.nadaPada(this.busEfek, t, 90, 0.7, 'sine', 0.34, 38, 0.003);
    this.derauPada(this.busEfek, t, 0.25, 0.12, 'lowpass', 400, 1, 120);
    this.nadaPada(this.busEfek, t + 0.02, hz(46), 1.4, 'sawtooth', 0.035, undefined, 0.01);
    this.nadaPada(this.busEfek, t + 0.02, hz(47), 1.4, 'sawtooth', 0.03, undefined, 0.01);
  }

  /** "TING!": lonceng ide berkilau naik. */
  ide(): void {
    [1046.5, 1318.5, 1568, 2093].forEach((f, i) => this.bel(f, i * 0.07, 0.9, 0.11));
    for (let i = 0; i < 6; i += 1) this.nada(2400 + i * 350, 0.3 + i * 0.04, 0.18, 'sine', 0.02);
  }

  /** "BUKA!": sorak kecil saat toko dibuka. */
  buka(): void {
    this.naikLevel();
    this.desis(0.05, 0.5, 0.05, 'bandpass', 2500, 0.6);
  }

  /** Mendiamkan suara latar mesin dan hujan, misalnya saat adegan dibongkar. */
  diam(): void {
    this.aturDengung(0);
    this.aturHujan(false);
  }
}

/** Satu mesin suara untuk seluruh game. */
export const suara = new Suara();
