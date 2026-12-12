# Penyimpan progres Juragan Laundry

Layanan kecil (Python stdlib, plus PyJWT/cryptography yang sudah ada di sistem) yang menyimpan progres permainan ke SQLite. Kode sumber ada di sini supaya ikut terversioni; salinan yang dijalankan ada di `/opt/laundry-api/progres.py`.

## Jalur

- `GET /sehat` → `{"ok":true,"progres":N,"google":false}`, jumlah baris dan status konfigurasi Google.
- `GET /konfigurasi` → `{"clientId":""}`, Client ID Google untuk frontend. Kosong berarti login nonaktif.
- `GET /progres/<kode>` → `{"data":{"sim":...,"waktuNyata":...},"diperbarui":<ms>,"versi":7}`, atau 404.
- `PUT /progres/<kode>` dengan `{"sim":{...}}` → `{"ok":true,"diperbarui":<ms>}`, atau 400 bila bentuknya salah, 413 bila lebih dari 512 KB.
- `GET|PUT /progres/aku` sama seperti di atas, tapi wajib `Authorization: Bearer <ID token Google>`, 401 bila token tidak valid atau kedaluwarsa. `PUT` bisa membawa `sejak`; bila progres di server lebih baru, balas 409 supaya klien menarik ulang.

Kode harus `^[a-z0-9]{6,32}$`. Isi `sim.versi` wajib ada dan berupa angka positif. Tidak ada CORS. Jalur kode acak tidak berautentikasi: siapa pun yang tahu kode bisa membaca dan menimpa progres itu. Jalur akun memverifikasi ID token lewat sertifikat publik Google (`https://www.googleapis.com/oauth2/v3/certs`), memeriksa `aud`, `iss`, `exp`, dan `sub`; kunci progresnya `g-` ditambah 24 karakter pertama SHA-256 dari `sub`, jadi email dan identitas asli tidak disimpan. Tidak ada client secret di server.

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

Perintah pemeriksaan:

```bash
sudo systemctl is-active laundry-progres.service
curl -s https://gamekusuka.my.id/laundry3d/api/sehat
curl -s -o /dev/null -w "%{http_code}\n" https://gamekusuka.my.id/laundry3d/api/progres/aku
python3 -c "import sqlite3; c=sqlite3.connect('/var/lib/laundry-progres/progres.db'); print(c.execute('select count(*) from progres').fetchone())"
```

Cadangkan berkas `.db` beserta `.db-wal` dan `.db-shm` bila memindahkan data.
