"""Lokaler Empfänger für aggregierte Update-Ergebnisse hinter einem TLS-Proxy."""
import argparse
from http.server import BaseHTTPRequestHandler, HTTPServer
import json
import os
from pathlib import Path
import re
import tempfile
import time

PFAD = "/inhalte/messung"
MAX_BYTES = 512
MAX_PRO_SEKUNDE = 60
FENSTER = 900


def stufen(angaben):
    aktiv = {}
    for angabe in angaben:
        m = re.fullmatch(r"(ios|android|macos|windows):([0-9]{14}(?:-[a-f0-9]{7,40})?):([1-9][0-9]?)", angabe)
        if not m or m[1] in aktiv:
            raise ValueError("Je Plattform genau eine Stufe PLATTFORM:VERSION:PROZENT (1–99)")
        aktiv[m[1]] = (m[2], int(m[3]))
    if not aktiv:
        raise ValueError("Keine aktive Stufe")
    return aktiv


def eindeutig(paare):
    daten = dict(paare)
    if len(daten) != len(paare):
        raise ValueError("Mehrdeutige Daten")
    return daten


def schreiben(ziel, daten):
    tmp = tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=ziel.parent, delete=False)
    try:
        with tmp as f:
            json.dump(daten, f, allow_nan=False)
            f.flush()
            os.fsync(f.fileno())
        os.replace(tmp.name, ziel)
    finally:
        Path(tmp.name).unlink(missing_ok=True)


class Messung(HTTPServer):
    """Serieller Betrieb. Ein Prozess pro Ausgabeverzeichnis."""
    def __init__(self, ordner, angaben, port=8976):
        self.aktiv = stufen(angaben)
        self.ordner = Path(ordner)
        self.ordner.mkdir(mode=0o700, parents=True, exist_ok=True)
        self.zaehler = {}
        self.sekunde = None
        self.anfragen = 0
        super().__init__(("127.0.0.1", port), Anfrage)

    def erlaubt(self):
        jetzt = int(time.monotonic())
        if self.sekunde != jetzt:
            self.anfragen = 0
            self.sekunde = jetzt
        self.anfragen += 1
        return self.anfragen <= MAX_PRO_SEKUNDE

    def messen(self, roh):
        d = json.loads(roh.decode("utf-8"), object_pairs_hook=eindeutig)
        if not isinstance(d, dict) or set(d) != {"plattform", "version", "rollout", "ergebnis"}:
            raise ValueError
        pl = d["plattform"]
        if (not isinstance(pl, str) or type(d["rollout"]) is not int
                or self.aktiv.get(pl) != (d["version"], d["rollout"])
                or d["ergebnis"] not in ("ok", "fehler")):
            raise ValueError
        jetzt = int(time.time())
        beginn, starts, fehler = self.zaehler.get(pl, (jetzt, 0, 0))
        if not 0 <= jetzt - beginn < FENSTER:
            beginn, starts, fehler = jetzt, 0, 0
        starts += 1
        fehler += int(d["ergebnis"] == "fehler")
        v, anteil = self.aktiv[pl]
        schreiben(self.ordner / (pl + ".json"), dict(
            quelle="client", plattform=pl, version=v, rollout=anteil, zeit=jetzt,
            starts=starts, fehler=fehler, abstuerze=None))
        self.zaehler[pl] = beginn, starts, fehler

    def handle_error(self, request, client_address):
        # Auch Verbindungsabbrüche dürfen keine Clientadresse auf stderr ausgeben.
        pass


class Anfrage(BaseHTTPRequestHandler):
    timeout = 2

    def log_message(self, format, *args):
        pass

    def antwort(self, status):
        self.close_connection = True
        self.send_response_only(status)
        self.send_header("Cache-Control", "no-store")
        self.send_header("Connection", "close")
        self.end_headers()

    def send_error(self, code, message=None, explain=None):
        self.antwort(code)

    def do_POST(self):
        if not self.server.erlaubt():
            return self.antwort(429)
        if self.path != PFAD:
            return self.antwort(404)
        if ("Transfer-Encoding" in self.headers or "Content-Encoding" in self.headers
                or len(self.headers.get_all("Content-Type", [])) != 1
                or self.headers.get_content_type() != "application/json"):
            return self.antwort(415)
        laengen = self.headers.get_all("Content-Length", [])
        if len(laengen) != 1 or not re.fullmatch(r"[1-9][0-9]{0,8}", laengen[0]):
            return self.antwort(400)
        n = int(laengen[0])
        if n > MAX_BYTES:
            return self.antwort(413)
        roh = self.rfile.read(n)
        if len(roh) != n:
            return self.antwort(400)
        try:
            self.server.messen(roh)
        except ValueError:
            return self.antwort(400)
        except OSError:
            return self.antwort(503)
        self.antwort(204)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ordner", required=True, type=Path)
    parser.add_argument("--stufe", required=True, action="append", metavar="PLATTFORM:VERSION:PROZENT")
    parser.add_argument("--port", type=int, default=8976)
    args = parser.parse_args()
    try:
        with Messung(args.ordner, args.stufe, args.port) as server:
            server.serve_forever()
    except (ValueError, OverflowError, OSError) as exc:
        parser.error(str(exc))
