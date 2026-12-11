"""Hasilkan aset ikon SVG memakai model Gemini-4-Argon lewat OpenCode Go.

Model percakapan harian tetap Hy4. Skrip ini hanya dipakai saat membuat aset.
"""
import json
import os
import re
import time
import subprocess
import xml.etree.ElementTree as ET
from pathlib import Path

KELUAR = Path('/home/ubuntu/dev/laundry/public/aset')
KELUAR.mkdir(parents=True, exist_ok=True)

GAYA = (
    "Satu ikon datar untuk game simulasi laundry. viewBox 0 0 256 256, latar transparan, "
    "outline tebal 8 px warna navy #1E3A5F, isi utama krem #F3E4C5, aksen kecil terracotta #B4593C, "
    "bentuk geometris sederhana dan mudah dikenali saat diperkecil ke 48 px, tanpa teks, tanpa angka, "
    "tanpa gradien, tanpa bayangan, tanpa efek 3D, tanpa bingkai. Balas HANYA kode SVG valid, "
    "tanpa markdown, tanpa backtick, tanpa penjelasan. Objek ikon: "
)

IKON = [
    ('mesin-cuci', 'mesin cuci bukaan depan, bodi kotak, pintu bundar besar, panel kontrol dan laci deterjen di atas'),
    ('pengering', 'mesin pengering pakaian, bodi kotak mirip mesin cuci tapi ada tiga garis gelombang hangat di pintu bundar'),
    ('keranjang', 'keranjang cucian anyaman berisi tumpukan pakaian, bentuk trapesium dengan pegangan'),
    ('deterjen', 'botol deterjen dengan tutup dan label persegi sederhana'),
    ('kaos', 'kaos lengan pendek dilihat dari depan, tidak dilipat'),
    ('handuk', 'tiga handuk lipat bertumpuk'),
    ('setrika', 'setrika dengan gagang dan ujung lancip'),
    ('gantungan', 'gantungan baju dengan kait'),
    ('koin', 'tiga koin emas bertumpuk'),
    ('pelanggan', 'kepala dan bahu orang tersenyum, bentuk sangat sederhana'),
    ('noda', 'sepotong kain persegi dengan satu noda gelap di tengah'),
    ('jam', 'jam dinding bundar dengan dua jarum'),
]

URL = 'https://opencode.ai/inference/go/openai/v1/chat/completions'


def minta(deskripsi, percobaan=0, nama='ikon'):
    badan = {
        'model': 'gemini-4-argon',
        'messages': [
            {'role': 'system', 'content': 'Kamu menghasilkan satu berkas SVG. Balas hanya kode SVG.'},
            {'role': 'user', 'content': GAYA + deskripsi},
        ],
        'max_tokens': 2000,
        'temperature': 0.35,
    }
    hasil = subprocess.run(
        [
            'curl', '-s', '--max-time', '120',
            '-H', 'Authorization: Bearer ' + os.environ['OPENCODE_GO_API_KEY'],
            '-H', 'Content-Type: application/json',
            '-H', 'x-opencode-session: ' + f'laundry-icons-{nama}-{percobaan}-{time.time_ns()}',
            '-d', json.dumps(badan), URL,
        ],
        capture_output=True, text=True,
    )
    data = json.loads(hasil.stdout)
    if 'choices' not in data:
        raise ValueError(str(data)[:200])
    return data['choices'][0]['message']['content']


def bersihkan(teks):
    t = teks.strip()
    t = re.sub(r'^```(?:svg|xml|html)?\s*', '', t, flags=re.I)
    t = re.sub(r'\s*```$', '', t)
    awal = t.find('<svg')
    akhir = t.rfind('</svg>')
    if awal < 0 or akhir < 0:
        return None
    return t[awal:akhir + 6].strip()


for nama, deskripsi in IKON:
    tujuan = KELUAR / f'{nama}.svg'
    if tujuan.exists() and tujuan.stat().st_size > 300:
        print('lewat', nama, flush=True)
        continue
    for coba in range(3):
        try:
            svg = bersihkan(minta(deskripsi, coba, nama))
            if not svg:
                raise ValueError('tidak ada tag svg')
            ET.fromstring(svg)
            if '<text' in svg.lower() or 'gradient' in svg.lower():
                raise ValueError('ada teks atau gradien')
            tujuan.write_text(svg, encoding='utf-8')
            print('ok', nama, len(svg), 'karakter', flush=True)
            break
        except Exception as e:
            print('ulang', nama, coba + 1, str(e)[:120], flush=True)
            time.sleep(3)
    time.sleep(3)

print('SELESAI')
