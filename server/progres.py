"""Penyimpan progres Juragan Laundry di SQLite lewat HTTP.

Tanpa dependensi luar: Python stdlib ditambah PyJWT/cryptography yang sudah ada
di sistem. Dijalankan systemd, hanya mendengar di 127.0.0.1, dan dijangkau lewat
nginx pada /laundry3d/api/.

Dua cara menyimpan:
1. Kode acak per perangkat (tamu), /progres/<kode>.
2. Akun Google, /progres/aku dengan header Authorization: Bearer <ID token>.
   ID token diverifikasi memakai sertifikat publik Google. Kunci progresnya
   adalah hash dari `sub`, jadi email dan identitas asli tidak disimpan.
   Jalur ini nonaktif sampai LAUNDRY_GOOGLE_CLIENT_ID diisi.
"""

import hashlib
import json
import os
import re
import sqlite3
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import jwt
from jwt import PyJWKClient

DB = os.environ.get("LAUNDRY_DB", "/var/lib/laundry-progres/progres.db")
PORT = int(os.environ.get("LAUNDRY_PORT", "4180"))
KODE = re.compile(r"^[a-z0-9]{6,32}$")
BATAS_ISI = 512 * 1024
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
    return con


def kunci_google(token):
    """Verifikasi ID token Google, kembalikan kunci progres turunan `sub`."""
    cid = client_id()
    if not cid:
        raise ValueError("Login Google belum dikonfigurasi.")
    global _jwks
    if _jwks is None:
        _jwks = PyJWKClient(JWKS_URL, lifespan=3600)
    kunci = _jwks.get_signing_key_from_jwt(token).key
    isi = jwt.decode(
        token,
        kunci,
        algorithms=["RS256"],
        audience=cid,
        issuer=["https://accounts.google.com", "accounts.google.com"],
        options={"require": ["exp", "aud", "iss", "sub"]},
        # Jam VPS bisa meleset beberapa detik dari jam Google; tanpa toleransi
        # token baru bisa ditolak "belum berlaku" (iat) atau kedaluwarsa terlalu cepat.
        leeway=60,
    )
    return "g-" + hashlib.sha256(isi["sub"].encode("utf-8")).hexdigest()[:24]


def baca_akun(handler):
    """Ambil kunci progres dari bearer token, atau kirim 401 dan kembalikan None."""
    kepala = handler.headers.get("Authorization", "")
    if not kepala.startswith("Bearer "):
        handler._kirim(401, {"error": "Perlu login Google."})
        return None
    try:
        return kunci_google(kepala[7:].strip())
    except Exception:
        handler._kirim(401, {"error": "Token Google tidak valid atau kedaluwarsa."})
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


class Handler(BaseHTTPRequestHandler):
    server_version = "LaundryProgres/1.0"

    def _kirim(self, status, isi):
        badan = json.dumps(isi, separators=(",", ":")).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(badan)))
        self.send_header("Cache-Control", "no-store")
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
        m = re.fullmatch(r"/progres/([a-z0-9]{6,32})", self.path)
        if not m:
            self._kirim(404, {"error": "Jalur tidak ada."})
            return
        baris = baca_progres(m.group(1))
        if not baris:
            self._kirim(404, {"error": "Progres belum ada."})
            return
        self._kirim(200, {"data": json.loads(baris[0]), "diperbarui": baris[1], "versi": baris[2]})

    def do_PUT(self):
        akun = self.path == "/progres/aku"
        if akun:
            kode = baca_akun(self)
            if kode is None:
                return
        else:
            m = re.fullmatch(r"/progres/([a-z0-9]{6,32})", self.path)
            if not m:
                self._kirim(404, {"error": "Jalur tidak ada."})
                return
            kode = m.group(1)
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
        sejak = muatan.get("sejak") if akun else None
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
