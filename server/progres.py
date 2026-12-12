"""Penyimpan progres Juragan Laundry di SQLite lewat HTTP.

Tanpa dependensi luar: Python stdlib saja. Dijalankan systemd, hanya mendengar
di 127.0.0.1, dan dijangkau lewat nginx pada /laundry3d/api/.

Progres diidentifikasi kode acak, bukan akun. Siapa pun yang tahu kode bisa
membaca dan menimpa progres itu, jadi perlakukan kode seperti kata sandi.
"""

import json
import os
import re
import sqlite3
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

DB = os.environ.get("LAUNDRY_DB", "/var/lib/laundry-progres/progres.db")
PORT = int(os.environ.get("LAUNDRY_PORT", "4180"))
KODE = re.compile(r"^[a-z0-9]{6,32}$")
BATAS_ISI = 512 * 1024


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

    def do_GET(self):
        if self.path == "/sehat":
            with koneksi() as con:
                n = con.execute("SELECT count(*) FROM progres").fetchone()[0]
            self._kirim(200, {"ok": True, "progres": n})
            return
        m = re.fullmatch(r"/progres/([a-z0-9]{6,32})", self.path)
        if not m:
            self._kirim(404, {"error": "Jalur tidak ada."})
            return
        with koneksi() as con:
            baris = con.execute(
                "SELECT data, diperbarui, versi FROM progres WHERE kode = ?", (m.group(1),)
            ).fetchone()
        if not baris:
            self._kirim(404, {"error": "Progres belum ada."})
            return
        self._kirim(200, {"data": json.loads(baris[0]), "diperbarui": baris[1], "versi": baris[2]})

    def do_PUT(self):
        m = re.fullmatch(r"/progres/([a-z0-9]{6,32})", self.path)
        if not m:
            self._kirim(404, {"error": "Jalur tidak ada."})
            return
        try:
            panjang = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            panjang = 0
        if panjang <= 0 or panjang > BATAS_ISI:
            self._kirim(413, {"error": "Ukuran progres tidak wajar."})
            return
        try:
            muatan = json.loads(self.rfile.read(panjang).decode("utf-8"))
            sim = muatan["sim"]
            versi = int(sim["versi"])
            if not isinstance(sim, dict) or versi < 1:
                raise ValueError("versi")
        except (ValueError, KeyError, TypeError, UnicodeDecodeError):
            self._kirim(400, {"error": "Bentuk progres tidak dikenal."})
            return
        sekarang = int(time.time() * 1000)
        with koneksi() as con:
            con.execute(
                """INSERT INTO progres (kode, data, versi, diperbarui) VALUES (?, ?, ?, ?)
                   ON CONFLICT(kode) DO UPDATE SET data=excluded.data,
                     versi=excluded.versi, diperbarui=excluded.diperbarui""",
                (m.group(1), json.dumps({"sim": sim, "waktuNyata": sekarang}, separators=(",", ":")), versi, sekarang),
            )
        self._kirim(200, {"ok": True, "diperbarui": sekarang})


if __name__ == "__main__":
    os.makedirs(os.path.dirname(DB), exist_ok=True)
    with koneksi():
        pass
    ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
