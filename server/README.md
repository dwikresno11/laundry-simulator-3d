# Penyimpan progres Juragan Laundry

Layanan kecil (Python stdlib, plus PyJWT/cryptography yang sudah ada di sistem) yang menyimpan progres permainan ke SQLite. Kode sumber ada di sini supaya ikut terversioni; salinan yang dijalankan ada di `/opt/laundry-api/progres.py`.

## Jalur

- `GET /sehat` → `{"ok":true,"progres":N,"google":false}`, jumlah baris dan status konfigurasi Google.
- `GET /konfigurasi` → `{"clientId":""}`, Client ID Google untuk frontend. Kosong berarti login nonaktif.
- `GET /progres/sesi` → `{"aktif":true|false}`, apakah cookie sesi perangkat masih berlaku.
- `POST /progres/sesi` dengan `Authorization: Bearer <ID token Google>` → `{"ok":true}` dan `Set-Cookie: laundry_sesi=<token>; HttpOnly; Secure; SameSite=Lax; Max-Age=15552000`. Token disimpan di tabel `sesi`, berlaku 180 hari.
- `DELETE /progres/sesi` → hapus sesi dan cookie.
- `GET /progres/aku` → `{"data":{"sim":...,"waktuNyata":...},"diperbarui":<ms>,"versi":7}` atau 404.
- `PUT /progres/aku` dengan `{"sim":{...},"sejak":<ms>}` → `{"ok":true,"diperbarui":<ms>}`; 400 bila bentuknya salah, 413 bila lebih dari 512 KB, 409 bila ada progres lebih baru.

Isi `sim.versi` wajib ada dan berupa angka positif. Tidak ada CORS. Setiap permintaan progres wajib `Authorization: Bearer` atau cookie `laundry_sesi`; verifikasi ID token lewat sertifikat publik Google (`https://www.googleapis.com/oauth2/v3/certs`), memeriksa `aud`, `iss`, `exp`, dan `sub`; kunci progresnya `g-` ditambah 24 karakter pertama SHA-256 dari `sub`, jadi email dan identitas asli tidak disimpan. Tidak ada client secret di server.

## Menjalankan

Unit systemd `laundry-progres.service` memakai:

- `LAUNDRY_DB=/var/lib/laundry-progres/progres.db`
- `LAUNDRY_PORT=4180`, hanya `127.0.0.1`
- `LAUNDRY_GOOGLE_CLIENT_ID=` kosong, login Google nonaktif
- `User=ubuntu`, `Restart=always`

Nginx meneruskan `https://gamekusuka.my.id/laundry3d/api/` ke `http://127.0.0.1:4180/`, jadi permintaan tetap satu asal. Port 4180 terdaftar di `KNOWN` pemeriksa anomali VPS.

## Mengaktifkan login Google (project terpisah)

1. Di Google Cloud Console buat OAuth client ID bertipe Web application, di project mana pun yang terpisah dari Firebase Katoliku. Authorized JavaScript origins: `https://gamekusuka.my.id`.
2. Isi `server/google.env.example` ke `/etc/systemd/system/laundry-progres.service.d/google.conf` dengan `Environment=LAUNDRY_GOOGLE_CLIENT_ID=<client id>`.
3. `sudo systemctl daemon-reload && sudo systemctl restart laundry-progres.service`.
4. Cek `curl -s https://gamekusuka.my.id/laundry3d/api/konfigurasi` mengembalikan Client ID itu. Frontend sudah siap tanpa build ulang; tombol "Masuk dengan Google" muncul di Pengaturan.

Perilaku di frontend:

- ID token Google hanya di memori. Perangkat cuma mengingat bahwa pemain memilih login Google (`laundry:google`), lalu saat halaman dibuka meminta token baru diam-diam lewat auto select Google Identity Services. Tidak perlu masuk ulang tiap muat halaman.
- Token berlaku sekitar satu jam; lima menit sebelum habis, token diperbarui diam-diam. Bila server membalas 401, klien mencoba memperbarui dulu dan baru meminta pemain masuk lagi bila gagal.
- Saat masuk, bila progres akun dan perangkat berbeda dan akun sudah dimajukan perangkat lain, pemain memilih progres mana yang dipakai. Tidak ada yang ditimpa diam-diam.
- Server memberi toleransi jam 60 detik (`leeway`) saat memeriksa `exp`/`iat`, supaya jam VPS yang sedikit meleset tidak membuat token sah ditolak.

Perintah pemeriksaan:

```bash
sudo systemctl is-active laundry-progres.service
curl -s https://gamekusuka.my.id/laundry3d/api/sehat
curl -s -o /dev/null -w "%{http_code}\n" https://gamekusuka.my.id/laundry3d/api/progres/aku
python3 -c "import sqlite3; c=sqlite3.connect('/var/lib/laundry-progres/progres.db'); print(c.execute('select count(*) from progres').fetchone())"
```

Cadangkan berkas `.db` beserta `.db-wal` dan `.db-shm` bila memindahkan data.


## Papan peringkat

- `GET /papan/<minggu>`: 20 skor tertinggi tantangan minggu itu; `aku` diisi bila membawa token Google yang sah.
- `POST /papan/<minggu>` dengan token atau cookie dan `{"sim":{...},"nama":"…","laundry":"…"}`: server menghitung ulang nilai usaha dari `sim` (port Python dari `nilaiUsaha`) lalu memeriksa kewajarannya: minggu cocok, hari ≥ 3, kesulitan normal, paling banyak 3 cabang, 200 pesanan selesai, uang 300 juta. Gagal → 400 dengan alasan. Ini bukan replay penuh, jadi save yang diubah dengan teliti masih bisa lolos.

## Slot usaha

`GET`/`PUT /progres/aku?slot=2` atau `?slot=3` menyimpan usaha terpisah; tanpa `slot` berarti slot 1.

## Teman

- `GET /teman/aku` → `{"kode":"1A2B3C4D"}`, kode teman 8 karakter dari kunci akun.
- `GET /teman/<KODE>` → ringkasan toko teman beserta `sim` untuk tampilan 3D, jumlah suka, dan apakah sudah disukai atau diberi hadiah hari ini.
- `POST /teman/<KODE>/suka` dan `POST /teman/<KODE>/hadiah`: sekali per hari per teman, tidak bisa ke diri sendiri. Hadiah Rp 100.000 diambil dari uang pengirim di klien.
- `GET /hadiah` dan `POST /hadiah/ambil`: hadiah yang belum diambil; `ambil` menandainya sudah diambil.
- Tabel `suka` dan `hadiah` dibuat otomatis.
- Tabel `papan (minggu, kunci, nama, laundry, skor, waktu)` dibuat otomatis saat layanan berjalan. Salin `server/progres.py` ke `/opt/laundry-api/` lalu restart layanan.
