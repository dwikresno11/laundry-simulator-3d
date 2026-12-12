# Penyimpan progres Juragan Laundry

Layanan kecil tanpa dependensi luar (Python stdlib) yang menyimpan progres permainan ke SQLite. Kode sumber ada di sini supaya ikut terversioni; salinan yang dijalankan ada di `/opt/laundry-api/progres.py`.

## Jalur

- `GET /sehat` → `{"ok":true,"progres":N}`, jumlah baris progres.
- `GET /progres/<kode>` → `{"data":{"sim":...,"waktuNyata":...},"diperbarui":<ms>,"versi":7}`, atau 404.
- `PUT /progres/<kode>` dengan `{"sim":{...}}` → `{"ok":true,"diperbarui":<ms>}`, atau 400 bila bentuknya salah, 413 bila lebih dari 512 KB.

Kode harus `^[a-z0-9]{6,32}$`. Isi `sim.versi` wajib ada dan berupa angka positif. Tidak ada CORS dan tidak ada autentikasi: siapa pun yang tahu kode bisa membaca dan menimpa progres itu.

## Menjalankan

Unit systemd `laundry-progres.service` memakai:

- `LAUNDRY_DB=/var/lib/laundry-progres/progres.db`
- `LAUNDRY_PORT=4180`, hanya `127.0.0.1`
- `User=ubuntu`, `Restart=always`

Nginx meneruskan `https://gamekusuka.my.id/laundry3d/api/` ke `http://127.0.0.1:4180/`, jadi permintaan tetap satu asal. Port 4180 terdaftar di `KNOWN` pemeriksa anomali VPS.

Perintah pemeriksaan:

```bash
sudo systemctl is-active laundry-progres.service
curl -s https://gamekusuka.my.id/laundry3d/api/sehat
python3 -c "import sqlite3; c=sqlite3.connect('/var/lib/laundry-progres/progres.db'); print(c.execute('select count(*) from progres').fetchone())"
```

Cadangkan berkas `.db` beserta `.db-wal` dan `.db-shm` bila memindahkan data.
