/*
 * Efek suara yang disintesis dengan Web Audio, tanpa berkas audio.
 * Peramban baru mengizinkan suara setelah ada interaksi, jadi `aktifkan()` dipanggil saat pemain menyentuh layar.
 */

const KUNCI_BISU = 'laundry:bisu';

export class Suara {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private dengung: GainNode | null = null;
  private hujan: GainNode | null = null;
  private targetDengung = 0;
  private targetHujan = 0;
  bisu: boolean;

  constructor() {
    let bisu = false;
    try {
      bisu = localStorage.getItem(KUNCI_BISU) === '1';
    } catch {
      bisu = false;
    }
    this.bisu = bisu;
  }

  /** Membuat atau melanjutkan AudioContext. Aman dipanggil berulang. */
  aktifkan(): void {
    if (this.bisu) return;
    if (!this.ctx) {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.7;
      this.master.connect(this.ctx.destination);
      this.buatDengung();
      this.buatHujan();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    this.terapkanLatar();
  }

  setBisu(bisu: boolean): void {
    this.bisu = bisu;
    try {
      localStorage.setItem(KUNCI_BISU, bisu ? '1' : '0');
    } catch {
      /* penyimpanan tidak tersedia */
    }
    if (bisu) {
      if (this.ctx) void this.ctx.suspend();
    } else {
      this.aktifkan();
    }
  }

  private siap(): AudioContext | null {
    if (this.bisu || !this.ctx || !this.master || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  private nada(frek: number, mulai: number, lama: number, jenis: OscillatorType, volume: number, frekAkhir?: number): void {
    const ctx = this.siap();
    if (!ctx || !this.master) return;
    const t = ctx.currentTime + mulai;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = jenis;
    osc.frequency.setValueAtTime(frek, t);
    if (frekAkhir) osc.frequency.exponentialRampToValueAtTime(frekAkhir, t + lama);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volume, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + lama);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + lama + 0.05);
  }

  /** Mesin selesai. */
  ting(): void {
    this.nada(1318.5, 0, 0.5, 'sine', 0.18);
    this.nada(1760, 0.12, 0.7, 'sine', 0.14);
  }

  /** Lonceng pintu saat ada yang masuk. */
  lonceng(): void {
    this.nada(1046.5, 0, 0.9, 'triangle', 0.12);
    this.nada(1396.9, 0.03, 0.8, 'triangle', 0.08);
  }

  /** Uang masuk. */
  koin(): void {
    this.nada(987.8, 0, 0.12, 'square', 0.05);
    this.nada(1318.5, 0.08, 0.35, 'square', 0.05);
  }

  /** Mesin rusak. */
  rusak(): void {
    this.nada(140, 0, 0.45, 'sawtooth', 0.09, 70);
    this.nada(95, 0.18, 0.4, 'sawtooth', 0.07, 50);
  }

  /** Bunyi ringan untuk aksi seperti menerima pesanan. */
  klik(): void {
    this.nada(660, 0, 0.08, 'triangle', 0.06);
  }

  /** Dengung mesin mengikuti jumlah mesin yang bekerja. */
  aturDengung(jumlahSibuk: number): void {
    this.targetDengung = Math.min(0.07, jumlahSibuk * 0.014);
    this.terapkanLatar();
  }

  aturHujan(hujan: boolean): void {
    this.targetHujan = hujan ? 0.06 : 0;
    this.terapkanLatar();
  }

  private terapkanLatar(): void {
    if (!this.ctx || !this.dengung || !this.hujan) return;
    const t = this.ctx.currentTime;
    this.dengung.gain.setTargetAtTime(this.targetDengung, t, 0.6);
    this.hujan.gain.setTargetAtTime(this.targetHujan, t, 1.2);
  }

  private buatDengung(): void {
    if (!this.ctx || !this.master) return;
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
    filter.connect(this.dengung).connect(this.master);
    osc.start();
    osc2.start();
    lfo.start();
  }

  private buatHujan(): void {
    if (!this.ctx || !this.master) return;
    const ctx = this.ctx;
    const panjang = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, panjang, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < panjang; i += 1) data[i] = Math.random() * 2 - 1;
    const sumber = ctx.createBufferSource();
    sumber.buffer = buffer;
    sumber.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1400;
    filter.Q.value = 0.6;
    this.hujan = ctx.createGain();
    this.hujan.gain.value = 0;
    sumber.connect(filter).connect(this.hujan).connect(this.master);
    sumber.start();
  }

  tutup(): void {
    if (this.ctx) void this.ctx.close();
    this.ctx = null;
  }
}
