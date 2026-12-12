import type { CSSProperties, ReactNode } from 'react';
import type { GayaTokoh } from './karakter';

/*
 * Intro bergaya komik: tiap halaman berisi beberapa panel bergambar SVG,
 * balon kata, kotak narasi, dan tulisan efek. Tokoh utama memakai warna karakter pilihan pemain.
 */

const w = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
const TINTA = '#1d1813';

type Wajah = 'sedih' | 'kaget' | 'senyum' | 'datar' | 'pikir';
type Tangan = 'turun' | 'angkat' | 'bawa' | 'dagu' | 'tunjuk';

/** Tokoh datar gaya komik. Kaki di (x, y), tinggi sekitar 170 × s. */
function Orang({ g, x, y, s = 1, wajah = 'datar', tangan = 'turun', balik = false, dasi }: {
  g: GayaTokoh; x: number; y: number; s?: number; wajah?: Wajah; tangan?: Tangan; balik?: boolean; dasi?: string;
}) {
  const kulit = w(g.kulit);
  const baju = w(g.baju);
  const garis = { stroke: TINTA, strokeWidth: 2.5 / s, strokeLinejoin: 'round' as const };
  const ujung: Record<Tangan, [[number, number], [number, number]]> = {
    turun: [[-30, -62], [30, -62]],
    angkat: [[-40, -165], [40, -165]],
    bawa: [[-16, -76], [16, -76]],
    dagu: [[-30, -62], [10, -120]],
    tunjuk: [[-30, -62], [50, -100]],
  };
  const [ki, ka] = ujung[tangan];
  const hijab = g.hijab !== undefined;
  const mata = (dx: number) => {
    const mx = dx + (wajah === 'pikir' ? 3 : 0);
    const my = wajah === 'pikir' ? -143 : -140;
    if (wajah === 'senyum') return <path key={dx} d={`M${mx - 4} -139 Q${mx} -145 ${mx + 4} -139`} fill="none" stroke={TINTA} strokeWidth={2.4} strokeLinecap="round" />;
    return <circle key={dx} cx={mx} cy={my} r={wajah === 'kaget' ? 3.6 : 2.6} fill={TINTA} />;
  };
  return (
    <g transform={`translate(${x} ${y}) scale(${balik ? -s : s} ${s})`}>
      {g.rambutPanjang && !hijab && <rect x={-27} y={-152} width={54} height={44} rx={12} fill={w(g.rambut)} {...garis} />}
      {hijab && <path d="M-31 -140 A31 31 0 0 1 31 -140 L36 -100 Q0 -88 -36 -100 Z" fill={w(g.hijab!)} {...garis} />}
      {/* kaki */}
      <rect x={-17} y={-56} width={14} height={56} rx={3} fill={w(g.celana)} {...garis} />
      <rect x={3} y={-56} width={14} height={56} rx={3} fill={w(g.celana)} {...garis} />
      <rect x={-20} y={-7} width={18} height={7} rx={3} fill="#2a2420" />
      <rect x={2} y={-7} width={18} height={7} rx={3} fill="#2a2420" />
      {/* badan */}
      <rect x={-25} y={-114} width={50} height={64} rx={14} fill={baju} {...garis} />
      {dasi && <path d="M0 -112 L-5 -104 L0 -76 L5 -104 Z" fill={dasi} {...garis} strokeWidth={1.5 / s} />}
      {/* lengan */}
      {[ki, ka].map(([tx, ty], i) => {
        const bx = i === 0 ? -20 : 20;
        return (
          <g key={i}>
            <line x1={bx} y1={-104} x2={tx} y2={ty} stroke={TINTA} strokeWidth={14} strokeLinecap="round" />
            <line x1={bx} y1={-104} x2={tx} y2={ty} stroke={baju} strokeWidth={9.5} strokeLinecap="round" />
            <circle cx={tx} cy={ty} r={6.5} fill={kulit} {...garis} strokeWidth={2 / s} />
          </g>
        );
      })}
      {/* kepala */}
      {hijab ? (
        <ellipse cx={0} cy={-136} rx={19} ry={22} fill={kulit} {...garis} />
      ) : (
        <>
          <rect x={-6} y={-118} width={12} height={8} fill={kulit} />
          <circle cx={0} cy={-138} r={25} fill={kulit} {...garis} />
          <path d="M-26 -140 Q-28 -169 0 -168 Q28 -169 26 -140 Q14 -153 0 -150 Q-14 -153 -26 -140 Z" fill={w(g.rambut)} {...garis} />
        </>
      )}
      {g.topi !== undefined && (
        <>
          <path d="M-27 -147 Q-26 -174 0 -173 Q26 -174 27 -147 Z" fill={w(g.topi)} {...garis} />
          <rect x={4} y={-151} width={36} height={6} rx={3} fill={w(g.topi)} {...garis} />
        </>
      )}
      {/* wajah */}
      {mata(-9)}
      {mata(9)}
      {wajah === 'sedih' && (
        <>
          <path d="M-14 -147 L-5 -151 M14 -147 L5 -151" stroke={TINTA} strokeWidth={2.2} strokeLinecap="round" />
          <path d="M-8 -123 Q0 -131 8 -123" fill="none" stroke={TINTA} strokeWidth={2.4} strokeLinecap="round" />
          <path d="M-13 -136 q-2 6 0 8 q2 -2 0 -8" fill="#7fc4ec" />
        </>
      )}
      {wajah === 'kaget' && (
        <>
          <path d="M-14 -150 Q-9 -155 -4 -150 M4 -150 Q9 -155 14 -150" fill="none" stroke={TINTA} strokeWidth={2.2} strokeLinecap="round" />
          <ellipse cx={0} cy={-125} rx={5} ry={6.5} fill="#5a2a2a" />
        </>
      )}
      {wajah === 'senyum' && (
        <>
          <path d="M-10 -129 Q0 -117 10 -129 Z" fill="#8a2f2f" stroke={TINTA} strokeWidth={2} strokeLinejoin="round" />
          <circle cx={-15} cy={-130} r={4} fill="#f08a7a" opacity={0.55} />
          <circle cx={15} cy={-130} r={4} fill="#f08a7a" opacity={0.55} />
        </>
      )}
      {(wajah === 'datar' || wajah === 'pikir') && (
        <path d={wajah === 'pikir' ? 'M-2 -126 L8 -127' : 'M-6 -126 L6 -126'} stroke={TINTA} strokeWidth={2.4} strokeLinecap="round" />
      )}
    </g>
  );
}

/** Sinar latar dramatis dari satu titik. */
function Sinar({ cx, cy, warna, jumlah = 16 }: { cx: number; cy: number; warna: string; jumlah?: number }) {
  const r = 600;
  const potong = Array.from({ length: jumlah }, (_, i) => {
    const a1 = (i * 2 * Math.PI) / jumlah;
    const a2 = a1 + Math.PI / jumlah;
    return `M${cx} ${cy} L${cx + Math.cos(a1) * r} ${cy + Math.sin(a1) * r} L${cx + Math.cos(a2) * r} ${cy + Math.sin(a2) * r} Z`;
  });
  return <path d={potong.join(' ')} fill={warna} />;
}

function Hujan() {
  const garis = Array.from({ length: 70 }, (_, i) => {
    const x = (i * 53) % 430 - 10;
    const y = (i * 97) % 300 - 20;
    return <line key={i} x1={x} y1={y} x2={x - 8} y2={y + 22} stroke="#dfe7ee" strokeWidth={1.6} opacity={0.65} />;
  });
  return <g>{garis}</g>;
}

/** Pola titik halftone, dipasang sekali per halaman. */
export function DefsKomik() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <defs>
        <pattern id="komik-titik" width="8" height="8" patternUnits="userSpaceOnUse">
          <circle cx="4" cy="4" r="1.4" fill="#1d1813" opacity="0.16" />
        </pattern>
        <pattern id="komik-titik-terang" width="9" height="9" patternUnits="userSpaceOnUse">
          <circle cx="4.5" cy="4.5" r="1.8" fill="#ffffff" opacity="0.35" />
        </pattern>
      </defs>
    </svg>
  );
}

type Posisi = { kiri?: string; kanan?: string; atas?: string; bawah?: string; lebar?: string };

function gayaPosisi(p: Posisi, urut: number): CSSProperties {
  return { left: p.kiri, right: p.kanan, top: p.atas, bottom: p.bawah, maxWidth: p.lebar, animationDelay: `${urut * 0.35 + 0.3}s` };
}

/** Balon kata. ekor menunjuk ke pembicara. */
function Balon({ children, p, ekor = 'kiri', pikir = false, urut }: { children: ReactNode; p: Posisi; ekor?: 'kiri' | 'kanan' | 'atas-kiri' | 'atas-kanan'; pikir?: boolean; urut: number }) {
  return <div className={`balon ${pikir ? 'pikir' : ''} ekor-${ekor}`} style={gayaPosisi(p, urut)}>{children}</div>;
}

function Narasi({ children, p, urut }: { children: ReactNode; p: Posisi; urut: number }) {
  return <div className="narasi" style={{ ...gayaPosisi(p, urut), animationDelay: `${urut * 0.35 + 0.1}s` }}>{children}</div>;
}

function Efek({ children, p, warna = '#ffd23f', urut, putar = -8 }: { children: ReactNode; p: Posisi; warna?: string; urut: number; putar?: number }) {
  return <div className="efek-komik" style={{ ...gayaPosisi(p, urut), color: warna, ['--putar' as string]: `${putar}deg` }}>{children}</div>;
}

function Panel({ area, urut, viewBox, children, isi }: { area: string; urut: number; viewBox: string; children: ReactNode; isi?: ReactNode }) {
  return (
    <div className="panel-komik" style={{ gridArea: area, animationDelay: `${urut * 0.35}s` }}>
      <svg viewBox={viewBox} preserveAspectRatio="xMidYMid slice" aria-hidden="true">{children}</svg>
      {isi}
    </div>
  );
}

const BOS: GayaTokoh = { baju: 0x3a3f4a, celana: 0x2a2d33, kulit: 0xe0b48a, rambut: 0xb8b2a8 };
const IBU: GayaTokoh = { baju: 0x7b6aa6, celana: 0x3b3f52, kulit: 0xd8a879, rambut: 0x222222, hijab: 0xd98c8c };
const MAS: GayaTokoh = { baju: 0xe0a040, celana: 0x2f3e5a, kulit: 0xc18e62, rambut: 0x161616 };

export interface DataKomik {
  gaya: GayaTokoh;
  nama: string;
  asal: string;
  lama: string;
  laundry: string;
}

export const JUMLAH_HALAMAN_KOMIK = 3;

/** Halaman 0–2: cerita PHK sampai muncul ide. Halaman 3: hari pertama toko. */
export function HalamanKomik({ halaman, d }: { halaman: number; d: DataKomik }) {
  const g = d.gaya;
  if (halaman === 0) {
    return (
      <div className="komik-halaman h1" key="h1">
        <Panel area="a" urut={0} viewBox="0 0 400 300" isi={<>
          <Narasi p={{ kiri: '0', atas: '0', lebar: '52%' }} urut={0}>Senin pagi. Sudah {d.lama} {d.nama} jadi {d.asal}.</Narasi>
          <Balon p={{ kanan: '3%', atas: '3%', lebar: '38%' }} ekor="kanan" urut={1}>Maaf, perusahaan sedang efisiensi. Ini surat untukmu.</Balon>
        </>}>
          <rect width="400" height="300" fill="#dfe8ee" />
          <rect width="400" height="300" fill="url(#komik-titik)" />
          <rect x="250" y="34" width="112" height="112" fill="#bcd9ea" stroke={TINTA} strokeWidth="4" />
          {[0, 1, 2, 3, 4, 5].map((i) => <line key={i} x1="252" x2="360" y1={50 + i * 17} y2={50 + i * 17} stroke="#8fb4c9" strokeWidth="5" />)}
          <rect y="236" width="400" height="64" fill="#b9a88f" />
          <Orang g={BOS} x={318} y={248} s={1} wajah="datar" tangan="tunjuk" balik dasi="#a5432f" />
          <rect x="168" y="186" width="215" height="20" fill="#7a4f2e" stroke={TINTA} strokeWidth="3" />
          <rect x="180" y="206" width="190" height="80" fill="#6a4226" stroke={TINTA} strokeWidth="3" />
          <g transform="rotate(-8 262 150)">
            <rect x="244" y="138" width="40" height="26" fill="#fffdf6" stroke={TINTA} strokeWidth="2.5" />
            <path d="M244 138 L264 154 L284 138" fill="none" stroke={TINTA} strokeWidth="2" />
          </g>
          <Orang g={g} x={100} y={300} s={1.3} wajah="kaget" tangan="turun" />
        </Panel>

        <Panel area="b" urut={1} viewBox="0 0 300 300" isi={
          <Efek p={{ kanan: '6%', atas: '4%' }} warna="#e8433a" urut={1} putar={10}>DEG!</Efek>
        }>
          <rect width="300" height="300" fill="#f3c04b" />
          <Sinar cx={150} cy={160} warna="#f7d679" />
          <rect width="300" height="300" fill="url(#komik-titik)" />
          <g transform="rotate(-6 150 160)">
            <rect x="62" y="66" width="176" height="206" fill="#fffdf6" stroke={TINTA} strokeWidth="3.5" />
            <text x="150" y="102" textAnchor="middle" fontWeight="800" fontSize="17" fill={TINTA} fontFamily="system-ui, sans-serif">SURAT</text>
            <text x="150" y="124" textAnchor="middle" fontWeight="800" fontSize="15" fill="#a5432f" fontFamily="system-ui, sans-serif">PEMUTUSAN</text>
            <text x="150" y="144" textAnchor="middle" fontWeight="800" fontSize="13" fill="#a5432f" fontFamily="system-ui, sans-serif">HUBUNGAN KERJA</text>
            {[0, 1, 2, 3, 4].map((i) => <rect key={i} x="82" y={164 + i * 15} width={i === 4 ? 80 : 136} height="5" rx="2" fill="#c9c1b4" />)}
            <path d="M160 250 q10 -16 18 0 t18 0 t14 -6" fill="none" stroke="#2a4a8a" strokeWidth="2.5" />
          </g>
          <rect x="18" y="200" width="44" height="30" rx="8" fill={w(g.baju)} stroke={TINTA} strokeWidth="3" transform="rotate(-20 40 215)" />
          <circle cx="66" cy="206" r="15" fill={w(g.kulit)} stroke={TINTA} strokeWidth="3" />
          <rect x="238" y="186" width="44" height="30" rx="8" fill={w(g.baju)} stroke={TINTA} strokeWidth="3" transform="rotate(20 260 200)" />
          <circle cx="236" cy="190" r="15" fill={w(g.kulit)} stroke={TINTA} strokeWidth="3" />
        </Panel>

        <Panel area="c" urut={2} viewBox="0 0 600 240" isi={
          <Narasi p={{ kanan: '0', bawah: '0', lebar: '52%' }} urut={2}>Bertahun-tahun bekerja, pulang hanya membawa satu kardus.</Narasi>
        }>
          <rect width="600" height="240" fill="#8e9aa6" />
          {[[20, 40, 90, 200], [120, 70, 70, 170], [420, 30, 100, 210], [530, 80, 80, 160]].map(([x, y, lw, h], i) => (
            <g key={i}>
              <rect x={x} y={y} width={lw} height={h} fill="#6f7b87" />
              {Array.from({ length: 6 }, (_, j) => <rect key={j} x={x + 10 + (j % 2) * (lw / 2)} y={y + 14 + Math.floor(j / 2) * 34} width={lw / 2 - 20} height={18} fill="#9aa8b5" />)}
            </g>
          ))}
          <rect y="200" width="600" height="40" fill="#55606b" />
          <ellipse cx="380" cy="222" rx="60" ry="8" fill="#7f8c98" />
          <Hujan />
          <g transform="translate(140 0)"><Hujan /></g>
          <g transform="translate(280 0)"><Hujan /></g>
          <Orang g={g} x={300} y={228} s={1.05} wajah="sedih" tangan="bawa" />
          <rect x="262" y="134" width="76" height="46" fill="#c9a06a" stroke={TINTA} strokeWidth="3" />
          <path d="M262 134 L276 122 L324 122 L338 134" fill="#b38a55" stroke={TINTA} strokeWidth="3" strokeLinejoin="round" />
          <rect x="282" y="112" width="18" height="22" fill="#fffdf6" stroke={TINTA} strokeWidth="2" />
          <path d="M318 126 q-4 -22 6 -26 q2 14 -2 26" fill="#5f8f4a" stroke={TINTA} strokeWidth="2" />
        </Panel>
      </div>
    );
  }

  if (halaman === 1) {
    return (
      <div className="komik-halaman h2" key="h2">
        <Panel area="a" urut={0} viewBox="0 0 600 260" isi={<>
          <Narasi p={{ kiri: '0', atas: '0', lebar: '40%' }} urut={0}>Seminggu kemudian, di kontrakan.</Narasi>
          <Balon p={{ kanan: '5%', atas: '10%', lebar: '38%' }} pikir ekor="kiri" urut={1}>Pesangon Rp 5 juta… cukup untuk berapa bulan?</Balon>
        </>}>
          <rect width="600" height="260" fill="#efe3cf" />
          {Array.from({ length: 16 }, (_, i) => <rect key={i} x={i * 40} width="18" height="260" fill="#e6d6bd" />)}
          <line x1="300" y1="0" x2="300" y2="40" stroke={TINTA} strokeWidth="3" />
          <path d="M276 40 L324 40 L314 62 L286 62 Z" fill="#d9a53b" stroke={TINTA} strokeWidth="3" />
          <circle cx="300" cy="70" r="60" fill="#ffe9a8" opacity="0.4" />
          <Orang g={g} x={300} y={330} s={1.3} wajah="pikir" tangan="dagu" />
          <rect x="80" y="196" width="440" height="80" fill="#9b6b43" stroke={TINTA} strokeWidth="3.5" />
          {[0, 1, 2, 3].map((i) => <rect key={i} x={150 + i * 6} y={176 - i * 6} width="70" height="26" rx="3" fill="#7fb07a" stroke={TINTA} strokeWidth="2.5" />)}
          {[0, 1, 2].map((i) => <ellipse key={i} cx={410 + i * 22} cy={190} rx="11" ry="6" fill="#e7b73a" stroke={TINTA} strokeWidth="2" />)}
          <rect x="380" y="150" width="40" height="44" rx="4" fill="#4b5563" stroke={TINTA} strokeWidth="2.5" />
          <rect x="386" y="156" width="28" height="10" fill="#c8e6c9" />
        </Panel>

        <Panel area="b" urut={1} viewBox="0 0 300 300" isi={
          <Narasi p={{ kiri: '0', bawah: '0', lebar: '80%' }} urut={1}>Puluhan lamaran. Tak satu pun berbalas.</Narasi>
        }>
          <rect width="300" height="300" fill="#c9dcea" />
          <rect width="300" height="300" fill="url(#komik-titik)" />
          <rect x="92" y="28" width="116" height="232" rx="16" fill="#222" stroke={TINTA} strokeWidth="3" />
          <rect x="100" y="46" width="100" height="192" rx="4" fill="#f7f7f7" />
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <rect x="106" y={56 + i * 58} width="88" height="50" rx="5" fill="#fff" stroke="#ddd" strokeWidth="1.5" />
              <circle cx="122" cy={74 + i * 58} r="9" fill="#e8433a" />
              <path d={`M118 ${70 + i * 58} l8 8 M126 ${70 + i * 58} l-8 8`} stroke="#fff" strokeWidth="2.4" />
              <rect x="136" y={68 + i * 58} width="50" height="5" rx="2" fill="#bbb" />
              <text x="136" y={92 + i * 58} fontSize="10" fontWeight="700" fill="#e8433a" fontFamily="system-ui, sans-serif">Ditolak</text>
            </g>
          ))}
          <circle cx="212" cy="214" r="18" fill={w(g.kulit)} stroke={TINTA} strokeWidth="3" />
        </Panel>

        <Panel area="c" urut={2} viewBox="0 0 300 300" isi={<>
          <Efek p={{ kiri: '6%', atas: '6%' }} warna="#8fb4c9" urut={2} putar={-6}>HUFT…</Efek>
          <Narasi p={{ kanan: '0', bawah: '0', lebar: '86%' }} urut={2}>Cucian menumpuk. Laundry terdekat jauh dan mahal.</Narasi>
        </>}>
          <rect width="300" height="300" fill="#e9dfd0" />
          <rect y="236" width="300" height="64" fill="#cbb79a" />
          {[[110, 230, 60, 26, 0xd9826b], [160, 222, 54, 30, 0x4d6fa8], [130, 200, 50, 24, 0xf3e4c5], [90, 210, 40, 20, 0x5f8f7a], [175, 195, 44, 22, 0xd9a53b], [140, 176, 46, 22, 0x8a4b7a], [115, 160, 36, 18, 0x7aa6c2], [150, 150, 30, 16, 0xe8d6b5]].map(([cx, cy, rx, ry, c], i) => (
            <ellipse key={i} cx={cx} cy={cy} rx={rx} ry={ry} fill={w(c)} stroke={TINTA} strokeWidth="2.5" />
          ))}
          <path d="M120 130 q-6 -12 0 -24 M150 124 q6 -12 0 -24 M180 132 q-6 -12 0 -24" fill="none" stroke="#8a9a5b" strokeWidth="3" strokeLinecap="round" />
          <Orang g={g} x={258} y={300} s={0.95} wajah="sedih" tangan="turun" balik />
        </Panel>
      </div>
    );
  }

  if (halaman === 2) {
    return (
      <div className="komik-halaman h3" key="h3">
        <Panel area="a" urut={0} viewBox="0 0 400 320" isi={<>
          <Narasi p={{ kiri: '0', atas: '0', lebar: '60%' }} urut={0}>Sore hari, di gang kontrakan.</Narasi>
          <Balon p={{ kiri: '3%', atas: '17%', lebar: '44%' }} ekor="kiri" urut={1}>Laundry di ujung gang tutup, lho!</Balon>
          <Balon p={{ kanan: '3%', atas: '31%', lebar: '44%' }} ekor="kanan" urut={2}>Yang lain jauh, mahal, telat terus!</Balon>
        </>}>
          <rect width="400" height="320" fill="#f6d9a8" />
          <circle cx="330" cy="60" r="26" fill="#f7b267" />
          <path d="M0 120 L60 80 L120 120 Z" fill="#a5432f" stroke={TINTA} strokeWidth="3" />
          <rect x="6" y="120" width="108" height="140" fill="#f1e4cc" stroke={TINTA} strokeWidth="3" />
          <rect x="30" y="150" width="30" height="30" fill="#9cc3d5" stroke={TINTA} strokeWidth="2.5" />
          <path d="M280 110 L340 70 L400 110 Z" fill="#7a4f2e" stroke={TINTA} strokeWidth="3" />
          <rect x="286" y="110" width="114" height="150" fill="#e8dcc6" stroke={TINTA} strokeWidth="3" />
          <path d="M110 100 Q200 125 290 100" fill="none" stroke={TINTA} strokeWidth="1.5" />
          {[[140, 0xd9826b], [175, 0x4d6fa8], [215, 0xf3e4c5], [250, 0x5f8f7a]].map(([x, c]) => (
            <path key={x} d={`M${x} 110 l-10 6 l4 6 l4 -2 v20 h18 v-20 l4 2 l4 -6 l-10 -6 Z`} fill={w(c)} stroke={TINTA} strokeWidth="2" />
          ))}
          <rect y="260" width="400" height="60" fill="#cbb79a" />
          <Orang g={IBU} x={130} y={310} s={1.05} wajah="datar" tangan="tunjuk" />
          <Orang g={MAS} x={280} y={310} s={1.05} wajah="kaget" tangan="turun" balik />
        </Panel>

        <Panel area="b" urut={1} viewBox="0 0 300 340" isi={<>
          <Efek p={{ kiri: '5%', atas: '4%' }} warna="#ffffff" urut={3} putar={-12}>TING!</Efek>
          <Balon p={{ kiri: '6%', bawah: '4%', lebar: '88%' }} ekor="atas-kanan" urut={4}>Kenapa tidak… aku buka laundry sendiri?!</Balon>
        </>}>
          <rect width="300" height="340" fill="#ffc83d" />
          <Sinar cx={150} cy={130} warna="#ffe27a" jumlah={18} />
          <rect width="300" height="340" fill="url(#komik-titik)" />
          <Orang g={g} x={150} y={360} s={1.55} wajah="senyum" tangan="angkat" />
          <g transform="translate(232 56)">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
              const a = (i * Math.PI) / 4;
              return <line key={i} x1={Math.cos(a) * 30} y1={Math.sin(a) * 30} x2={Math.cos(a) * 42} y2={Math.sin(a) * 42} stroke={TINTA} strokeWidth="3.5" strokeLinecap="round" />;
            })}
            <circle r="22" fill="#fff6b0" stroke={TINTA} strokeWidth="3" />
            <rect x="-9" y="18" width="18" height="12" fill="#9aa4ad" stroke={TINTA} strokeWidth="2.5" />
          </g>
        </Panel>
      </div>
    );
  }

  // Halaman penutup: hari pertama toko.
  const nama = (d.laundry.trim() || 'Laundry Bersih').toUpperCase();
  const panjang = nama.length > 16;
  return (
    <div className="komik-halaman h4" key="h4">
      <Panel area="a" urut={0} viewBox="0 0 600 320" isi={<>
        <Narasi p={{ kiri: '0', atas: '0', lebar: '50%' }} urut={0}>Hari pertama. Ruko kecil, tiga mesin bekas, mimpi yang besar.</Narasi>
        <Balon p={{ kanan: '3%', atas: '34%', lebar: '30%' }} ekor="kiri" urut={1}>Selamat datang! Ayo, cucian siapa duluan?</Balon>
        <Efek p={{ kiri: '4%', bawah: '6%' }} warna="#2aa3d6" urut={2} putar={-6}>BUKA!</Efek>
      </>}>
        <rect width="600" height="320" fill="#cfe9f5" />
        <rect width="600" height="320" fill="url(#komik-titik-terang)" />
        <circle cx="520" cy="54" r="30" fill="#ffd23f" stroke={TINTA} strokeWidth="3" />
        <rect y="272" width="600" height="48" fill="#d8cdb8" />
        <rect x="160" y="64" width="280" height="210" fill="#eef5f8" stroke={TINTA} strokeWidth="4" />
        <rect x="186" y="76" width="228" height="42" rx="6" fill="#1e3a5f" stroke={TINTA} strokeWidth="3" />
        <text x="300" y="104" textAnchor="middle" fontWeight="800" fontSize="19" fill="#fffdf6" fontFamily="system-ui, sans-serif" {...(panjang ? { textLength: 210, lengthAdjust: 'spacingAndGlyphs' } : {})}>{nama}</text>
        {Array.from({ length: 8 }, (_, i) => (
          <g key={i}>
            <rect x={160 + i * 35} y="128" width="35" height="26" fill={i % 2 ? '#fffdf6' : '#2aa3d6'} />
            <path d={`M${160 + i * 35} 154 a17.5 12 0 0 0 35 0 Z`} fill={i % 2 ? '#fffdf6' : '#2aa3d6'} stroke={TINTA} strokeWidth="2" />
          </g>
        ))}
        <rect x="160" y="128" width="280" height="26" fill="none" stroke={TINTA} strokeWidth="3" />
        <rect x="178" y="182" width="78" height="78" fill="#fde9b8" stroke={TINTA} strokeWidth="3" />
        <rect x="344" y="182" width="78" height="78" fill="#fde9b8" stroke={TINTA} strokeWidth="3" />
        {[196, 236, 362, 402].map((x) => <circle key={x} cx={x} cy="228" r="13" fill="#bcd9ea" stroke={TINTA} strokeWidth="2.5" />)}
        <rect x="272" y="180" width="56" height="94" fill="#2aa3d6" stroke={TINTA} strokeWidth="3" />
        <rect x="120" y="236" width="30" height="36" fill="#a5432f" stroke={TINTA} strokeWidth="3" />
        <circle cx="135" cy="226" r="20" fill="#5f8f4a" stroke={TINTA} strokeWidth="3" />
        <rect x="452" y="236" width="30" height="36" fill="#a5432f" stroke={TINTA} strokeWidth="3" />
        <circle cx="467" cy="226" r="20" fill="#5f8f4a" stroke={TINTA} strokeWidth="3" />
        {Array.from({ length: 26 }, (_, i) => (
          <rect key={i} x={(i * 89) % 600} y={(i * 53) % 150 + 6} width="8" height="4" fill={['#e8433a', '#ffd23f', '#2aa3d6', '#5f8f4a', '#8a4b7a'][i % 5]} transform={`rotate(${(i * 37) % 90} ${(i * 89) % 600} ${(i * 53) % 150 + 6})`} />
        ))}
        <Orang g={g} x={300} y={300} s={1.05} wajah="senyum" tangan="angkat" />
      </Panel>
    </div>
  );
}
