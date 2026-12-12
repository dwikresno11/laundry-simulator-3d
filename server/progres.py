"""Penyimpan progres Juragan Laundry di SQLite lewat HTTP.

Tanpa dependensi luar: Python stdlib ditambah PyJWT/cryptography yang sudah ada
di sistem. Dijalankan systemd, hanya mendengar di 127.0.0.1, dan dijangkau lewat
nginx pada /laundry3d/api/.

Satu cara menyimpan: akun Google lewat /progres/aku dengan header
Authorization: Bearer <ID token>. ID token diverifikasi memakai sertifikat
publik Google. Kunci progresnya adalah hash dari `sub`, jadi email dan identitas
asli tidak disimpan. Nonaktif sampai LAUNDRY_GOOGLE_CLIENT_ID diisi.
Tidak ada jalur kode perangkat, berkas simpanan, maupun kode simpanan.
"""

import hashlib
import json
import os
import re
import secrets
import sqlite3
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import jwt
from jwt import PyJWKClient

DB = os.environ.get("LAUNDRY_DB", "/var/lib/laundry-progres/progres.db")
PORT = int(os.environ.get("LAUNDRY_PORT", "4180"))
BATAS_ISI = 512 * 1024
MINGGU = re.compile(r"^\d{4}-W\d{2}$")
NAMA_SESI = "laundry_sesi"
UMUR_SESI = 180 * 86400
MAKS_SKOR = 100_000_000_000
JWKS_URL = "https://www.googleapis.com/oauth2/v3/certs"
_jwks = None


def client_id():
    return os.environ.get("LAUNDRY_GOOGLE_CLIENT_ID", "").strip()


def koneksi():
    con = sqlite3.connect(DB, timeout=10)
    con.execute("PRAGMA journal_mode=WAL")
    con.execute(
        """CREATE TABLE IF NOT EXISTS progres (
             kode TEXT PRIMARY KEY,
             data TEXT NOT NULL,
             versi INTEGER NOT NULL,
             diperbarui INTEGER NOT NULL
           )"""
    )
    # Papan peringkat tantangan mingguan: satu skor terbaik per akun per minggu.
    con.execute(
        """CREATE TABLE IF NOT EXISTS papan (
             minggu TEXT NOT NULL,
             kunci TEXT NOT NULL,
             nama TEXT NOT NULL,
             laundry TEXT NOT NULL,
             skor INTEGER NOT NULL,
             waktu INTEGER NOT NULL,
             PRIMARY KEY (minggu, kunci)
           )"""
    )
    # Sesi perangkat: token acak yang disimpan sebagai cookie HttpOnly, supaya
    # sinkron tetap jalan setelah halaman dimuat ulang tanpa popup Google lagi.
    con.execute(
        """CREATE TABLE IF NOT EXISTS sesi (
             token TEXT PRIMARY KEY,
             kode TEXT NOT NULL,
             dibuat INTEGER NOT NULL,
             kedaluwarsa INTEGER NOT NULL
           )"""
    )
    return con


def kunci_google(token):
    """Verifikasi ID token Google, kembalikan kunci progres turunan `sub`."""
    cid = client_id()
    if not cid:
        raise ValueError("Login Google belum dikonfigurasi.")
    global _jwks
    if _jwks is None:
        _jwks = PyJWKClient(JWKS_URL, lifespan=3600)
    try:
        kunci = _jwks.get_signing_key_from_jwt(token).key
    except Exception as e:
        print("token: kunci publik gagal:", type(e).__name__, str(e)[:160], flush=True)
        raise
    try:
        isi = jwt.decode(
            token,
            kunci,
            algorithms=["RS256"],
            audience=cid,
            # Issuer diperiksa manual di bawah: PyJWT 2.7 di sistem hanya menerima
            # satu string, bukan daftar, sehingga daftar selalu ditolak.
            options={"require": ["exp", "aud", "sub"], "verify_iss": False},
            # Jam VPS bisa meleset beberapa detik dari jam Google; tanpa toleransi
            # token baru bisa ditolak "belum berlaku" (iat) atau kedaluwarsa terlalu cepat.
            leeway=60,
        )
        if isi.get("iss") not in ("https://accounts.google.com", "accounts.google.com"):
            raise jwt.InvalidIssuerError("Invalid issuer")
    except Exception as e:
        bagian = {}
        try:
            bagian = jwt.decode(token, options={"verify_signature": False})
        except Exception:
            pass
        print(
            "token ditolak:", type(e).__name__, str(e)[:160],
            "| aud:", str(bagian.get("aud"))[:80],
            "| iss:", bagian.get("iss"),
            "| exp:", bagian.get("exp"),
            "| sekarang:", int(time.time()),
            flush=True,
        )
        raise
    return "g-" + hashlib.sha256(isi["sub"].encode("utf-8")).hexdigest()[:24]


def buat_sesi(kode):
    """Terbitkan token sesi perangkat, kembalikan (token, kedaluwarsa)."""
    token = secrets.token_urlsafe(32)
    sekarang = int(time.time() * 1000)
    kedaluwarsa = sekarang + UMUR_SESI * 1000
    with koneksi() as con:
        con.execute("DELETE FROM sesi WHERE kedaluwarsa < ?", (sekarang,))
        con.execute(
            "INSERT INTO sesi (token, kode, dibuat, kedaluwarsa) VALUES (?, ?, ?, ?)",
            (token, kode, sekarang, kedaluwarsa),
        )
    return token, kedaluwarsa


def kode_sesi(handler):
    """Kunci progres dari cookie sesi, atau None bila tidak ada/kedaluwarsa."""
    for bagian in handler.headers.get("Cookie", "").split(";"):
        nama, _, nilai = bagian.strip().partition("=")
        if nama == NAMA_SESI and nilai:
            with koneksi() as con:
                baris = con.execute(
                    "SELECT kode, kedaluwarsa FROM sesi WHERE token = ?", (nilai,)
                ).fetchone()
            if baris and baris[1] > int(time.time() * 1000):
                return baris[0]
    return None


def baca_akun(handler):
    """Kunci progres dari bearer token Google atau cookie sesi; 401 bila tidak ada."""
    kepala = handler.headers.get("Authorization", "")
    alasan = "tanpa token"
    if kepala.startswith("Bearer "):
        try:
            return kunci_google(kepala[7:].strip())
        except Exception as e:
            alasan = type(e).__name__
    kode = kode_sesi(handler)
    if kode:
        return kode
    handler._kirim(401, {"error": "Perlu login Google.", "alasan": alasan})
    return None


def baca_progres(kode):
    with koneksi() as con:
        return con.execute(
            "SELECT data, diperbarui, versi FROM progres WHERE kode = ?", (kode,)
        ).fetchone()


def tulis_progres(kode, sim, versi, sejak=None):
    """Tulis bila tidak ada versi lebih baru. Kembalikan (diperbarui, konflik)."""
    sekarang = int(time.time() * 1000)
    with koneksi() as con:
        lama = con.execute("SELECT diperbarui FROM progres WHERE kode = ?", (kode,)).fetchone()
        if lama and sejak is not None and lama[0] > sejak:
            return lama[0], True
        if lama and sekarang <= lama[0]:
            sekarang = lama[0] + 1
        con.execute(
            """INSERT INTO progres (kode, data, versi, diperbarui) VALUES (?, ?, ?, ?)
               ON CONFLICT(kode) DO UPDATE SET data=excluded.data,
                 versi=excluded.versi, diperbarui=excluded.diperbarui""",
            (kode, json.dumps({"sim": sim, "waktuNyata": sekarang}, separators=(",", ":")), versi, sekarang),
        )
    return sekarang, False


def simpan_skor(minggu, kunci, nama, laundry, skor):
    """Simpan skor bila lebih baik dari skor akun itu minggu ini. Kembalikan skor terbaik."""
    sekarang = int(time.time() * 1000)
    with koneksi() as con:
        lama = con.execute("SELECT skor FROM papan WHERE minggu = ? AND kunci = ?", (minggu, kunci)).fetchone()
        if lama and lama[0] >= skor:
            con.execute("UPDATE papan SET nama = ?, laundry = ? WHERE minggu = ? AND kunci = ?", (nama, laundry, minggu, kunci))
            return lama[0]
        con.execute(
            """INSERT INTO papan (minggu, kunci, nama, laundry, skor, waktu) VALUES (?, ?, ?, ?, ?, ?)
               ON CONFLICT(minggu, kunci) DO UPDATE SET nama=excluded.nama, laundry=excluded.laundry,
                 skor=excluded.skor, waktu=excluded.waktu""",
            (minggu, kunci, nama, laundry, skor, sekarang),
        )
    return skor


def baca_papan(minggu, kunci=None):
    with koneksi() as con:
        teratas = con.execute(
            "SELECT nama, laundry, skor, kunci FROM papan WHERE minggu = ? ORDER BY skor DESC, waktu ASC LIMIT 20",
            (minggu,),
        ).fetchall()
        punyaku = None
        if kunci:
            baris = con.execute("SELECT skor FROM papan WHERE minggu = ? AND kunci = ?", (minggu, kunci)).fetchone()
            if baris:
                peringkat = con.execute(
                    "SELECT count(*) FROM papan WHERE minggu = ? AND skor > ?", (minggu, baris[0])
                ).fetchone()[0] + 1
                punyaku = {"skor": baris[0], "peringkat": peringkat}
    return {
        "minggu": minggu,
        "teratas": [{"nama": n, "laundry": l, "skor": sk, "aku": bool(kunci) and k == kunci} for n, l, sk, k in teratas],
        "aku": punyaku,
    }


def teks_aman(nilai, batas, cadangan):
    teks = str(nilai or "").strip()[:batas]
    return "".join(ch for ch in teks if ch.isprintable()) or cadangan


class Handler(BaseHTTPRequestHandler):
    server_version = "LaundryProgres/1.0"

    def _kirim(self, status, isi, kepala=None):
        badan = json.dumps(isi, separators=(",", ":")).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(badan)))
        self.send_header("Cache-Control", "no-store")
        for nama, nilai in (kepala or {}).items():
            self.send_header(nama, nilai)
        self.end_headers()
        self.wfile.write(badan)

    def _muatan(self):
        """Baca JSON dari badan permintaan, dengan batas ukuran."""
        try:
            panjang = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            panjang = 0
        if panjang <= 0 or panjang > BATAS_ISI:
            self._kirim(413, {"error": "Ukuran progres tidak wajar."})
            return None
        try:
            return json.loads(self.rfile.read(panjang).decode("utf-8"))
        except (ValueError, UnicodeDecodeError):
            self._kirim(400, {"error": "Bentuk progres tidak dikenal."})
            return None

    def do_GET(self):
        if self.path == "/sehat":
            with koneksi() as con:
                n = con.execute("SELECT count(*) FROM progres").fetchone()[0]
            self._kirim(200, {"ok": True, "progres": n, "google": bool(client_id())})
            return
        if self.path == "/konfigurasi":
            self._kirim(200, {"clientId": client_id()})
            return
        if self.path.startswith("/papan/"):
            minggu = self.path[len("/papan/"):]
            if not MINGGU.match(minggu):
                self._kirim(400, {"error": "Minggu tidak dikenal."})
                return
            kunci = kode_sesi(self)
            kepala = self.headers.get("Authorization", "")
            if kepala.startswith("Bearer "):
                try:
                    kunci = kunci_google(kepala[7:].strip())
                except Exception:
                    pass
            self._kirim(200, baca_papan(minggu, kunci))
            return
        if self.path == "/progres/sesi":
            self._kirim(200, {"aktif": kode_sesi(self) is not None})
            return
        if self.path == "/progres/aku":
            kode = baca_akun(self)
            if kode is None:
                return
            baris = baca_progres(kode)
            if not baris:
                self._kirim(404, {"error": "Progres belum ada."})
                return
            self._kirim(200, {"data": json.loads(baris[0]), "diperbarui": baris[1], "versi": baris[2]})
            return
        self._kirim(404, {"error": "Jalur tidak ada."})

    def do_POST(self):
        if self.path == "/progres/sesi":
            kepala = self.headers.get("Authorization", "")
            if not kepala.startswith("Bearer "):
                self._kirim(401, {"error": "Perlu token Google untuk membuat sesi."})
                return
            try:
                kode = kunci_google(kepala[7:].strip())
            except Exception as e:
                self._kirim(401, {"error": "Token Google tidak valid atau kedaluwarsa.", "alasan": type(e).__name__})
                return
            token, kedaluwarsa = buat_sesi(kode)
            cookie = (
                f"{NAMA_SESI}={token}; Path=/; HttpOnly; Secure; SameSite=Lax; "
                f"Max-Age={UMUR_SESI}"
            )
            self._kirim(200, {"ok": True, "kedaluwarsa": kedaluwarsa}, {"Set-Cookie": cookie})
            return
        if not self.path.startswith("/papan/"):
            self._kirim(404, {"error": "Jalur tidak ada."})
            return
        minggu = self.path[len("/papan/"):]
        if not MINGGU.match(minggu):
            self._kirim(400, {"error": "Minggu tidak dikenal."})
            return
        kunci = baca_akun(self)
        if kunci is None:
            return
        muatan = self._muatan()
        if muatan is None:
            return
        try:
            skor = int(muatan["skor"])
            if skor < 0 or skor > MAKS_SKOR:
                raise ValueError("skor")
        except (ValueError, KeyError, TypeError):
            self._kirim(400, {"error": "Skor tidak wajar."})
            return
        nama = teks_aman(muatan.get("nama"), 24, "Pemilik")
        laundry = teks_aman(muatan.get("laundry"), 30, "Laundry")
        terbaik = simpan_skor(minggu, kunci, nama, laundry, skor)
        self._kirim(200, {"ok": True, "terbaik": terbaik, **baca_papan(minggu, kunci)})

    def do_DELETE(self):
        if self.path != "/progres/sesi":
            self._kirim(404, {"error": "Jalur tidak ada."})
            return
        for bagian in self.headers.get("Cookie", "").split(";"):
            nama, _, nilai = bagian.strip().partition("=")
            if nama == NAMA_SESI and nilai:
                with koneksi() as con:
                    con.execute("DELETE FROM sesi WHERE token = ?", (nilai,))
        cookie = f"{NAMA_SESI}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0"
        self._kirim(200, {"ok": True}, {"Set-Cookie": cookie})

    def do_PUT(self):
        if self.path != "/progres/aku":
            self._kirim(404, {"error": "Jalur tidak ada."})
            return
        kode = baca_akun(self)
        if kode is None:
            return
        muatan = self._muatan()
        if muatan is None:
            return
        try:
            sim = muatan["sim"]
            versi = int(sim["versi"])
            if not isinstance(sim, dict) or versi < 1:
                raise ValueError("versi")
        except (ValueError, KeyError, TypeError):
            self._kirim(400, {"error": "Bentuk progres tidak dikenal."})
            return
        sejak = muatan.get("sejak")
        diperbarui, konflik = tulis_progres(kode, sim, versi, sejak)
        if konflik:
            self._kirim(409, {"error": "Ada progres lebih baru.", "diperbarui": diperbarui})
            return
        self._kirim(200, {"ok": True, "diperbarui": diperbarui})


if __name__ == "__main__":
    os.makedirs(os.path.dirname(DB), exist_ok=True)
    with koneksi():
        pass
    ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
