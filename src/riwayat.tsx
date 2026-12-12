import teks from '../CHANGELOG.md?raw';

interface Versi {
  judul: string;
  isi: string[];
}

/** Riwayat update dibaca dari CHANGELOG.md supaya isinya satu sumber. */
function urai(md: string): Versi[] {
  const hasil: Versi[] = [];
  for (const baris of md.split('\n')) {
    if (baris.startsWith('## ')) hasil.push({ judul: baris.slice(3).trim(), isi: [] });
    else if (baris.startsWith('- ') && hasil.length) hasil[hasil.length - 1].isi.push(baris.slice(2).trim());
  }
  return hasil;
}

const DAFTAR = urai(teks);
export const VERSI = DAFTAR[0]?.judul.split(' · ')[0] ?? '';

export function RiwayatUpdate() {
  return (
    <div className="riwayat">
      {DAFTAR.map((v, i) => (
        <details key={v.judul} open={i === 0}>
          <summary>{v.judul}</summary>
          <ul>
            {v.isi.map((x) => <li key={x}>{x}</li>)}
          </ul>
        </details>
      ))}
    </div>
  );
}
