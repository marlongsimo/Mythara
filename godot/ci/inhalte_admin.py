"""Inhaltswerkstatt. Ein Prozess, ausschließlich Loopback, vor externem Zugriff TLS und Zugangsschutz."""
import argparse
import difflib
import hashlib
import json
import os
from pathlib import Path
import re
import secrets
import subprocess
import tempfile
from threading import RLock
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit, parse_qs

ROOT = Path(__file__).resolve().parents[2]
MAX = 4 * 1024 * 1024
PFADE = {"realtime/server/spielschalter.beispiel.json"}
for ordner, namen in (
    ("realtime/shared", "angriffsclips bossangriffe faehigkeiten gegenstaende_angebote gegenstaende_archetypen gegenstaende_neu gegnerki handwerk_balance kampfbalance produktion_balance quest_ablaeufe quest_inhalte quest_waldland quest_stand quest_zusatz sammel_balance spezialangriffe welt_zusatz"),
    ("godot/netz", "lernwege hilfe effekte kampfbild einstellungen"),
):
    PFADE.update(f"{ordner}/{name}.json" for name in namen.split())


def kodieren(obj):
    return json.dumps(obj, ensure_ascii=False, allow_nan=False, separators=(",", ":")).encode()


def eindeutig(paare):
    d = dict(paare)
    if len(d) != len(paare):
        raise ValueError("Doppelter Schlüssel im JSON")
    return d


def lesen(text):
    return json.loads(text, object_pairs_hook=eindeutig)


def pruefen(delta):
    umgebung = {k: os.environ[k] for k in ("PATH", "LANG", "SYSTEMROOT", "LD_LIBRARY_PATH") if k in os.environ}
    with tempfile.TemporaryDirectory() as tmp:
        pfad = Path(tmp) / "entwurf.json"
        umgebung.update(HOME=tmp, XDG_DATA_HOME=tmp, XDG_CONFIG_HOME=tmp, XDG_CACHE_HOME=tmp)
        for ordner, aufruf in (
            ("realtime", ["node", "werkzeug/inhalte_pruefen.mjs"]),
            ("godot", [os.environ.get("GODOT", "godot"), "--headless", "-s", "ci/entwurf_pruefen.gd", "--"]),
        ):
            teil = {k: v for k, v in delta.items() if k.startswith(ordner + "/")}
            if not teil:
                continue
            pfad.write_bytes(kodieren(teil))
            lauf = subprocess.run([*aufruf, str(pfad)], cwd=ROOT / ordner, env=umgebung, stdout=subprocess.PIPE,
                                  stderr=subprocess.STDOUT, text=True, errors="replace", timeout=60)
            if lauf.returncode or "SCRIPT ERROR" in lauf.stdout:
                raise ValueError(f"{ordner} · Prüfung fehlgeschlagen\n" + lauf.stdout[-1400:].replace(tmp, "Entwurf"))


class Konflikt(ValueError):
    pass


class Werkstatt:
    def __init__(self, verzeichnis):
        self.ordner = verzeichnis
        self.datei = verzeichnis / "entwurf.json"
        self.geprueft = None
        self.texte = {p: (ROOT / p).read_bytes().decode() for p in sorted(PFADE)}
        self.basis = {p: lesen(t) for p, t in self.texte.items()}
        self.id = hashlib.sha256(kodieren(self.texte)).hexdigest()
        self.delta = {}
        if self.datei.exists():
            stand = lesen(self.datei.read_bytes())
            if stand["basis"] != self.id or set(stand["delta"]) - PFADE:
                raise Konflikt("Andere Basis. Entwurf vor dem Versionswechsel exportieren oder sichern.")
            self.delta = stand["delta"]

    def revision(self):
        return hashlib.sha256(kodieren([self.id, self.delta])).hexdigest()

    def stand(self):
        return dict(revision=self.revision(), dateien=self.basis | self.delta, entwurf=bool(self.delta))

    def kontrollieren(self, revision):
        if revision != self.revision():
            raise Konflikt("Stand geändert. Bitte neu laden.")

    def speichern(self, daten, loeschen=False):
        self.kontrollieren(daten.get("revision"))
        aenderung = daten.get("dateien")
        if loeschen:
            neu = {}
        else:
            if not isinstance(aenderung, dict) or not aenderung or set(aenderung) - PFADE:
                raise ValueError("Keine zulässige Tabelle ausgewählt")
            neu = self.delta | aenderung
            for k, wert in aenderung.items():
                if type(wert) is not type(self.basis[k]):
                    raise ValueError(f"Tabellentyp falsch in {k}")
                if kodieren(wert) == kodieren(self.basis[k]):
                    neu.pop(k, None)
        roh = kodieren(dict(basis=self.id, delta=neu))
        if len(roh) > MAX:
            raise ValueError("Entwurf größer als 4 MiB")
        with tempfile.TemporaryDirectory(dir=self.ordner) as tmp:
            ziel = Path(tmp) / "neu"
            ziel.write_bytes(roh)
            os.replace(ziel, self.datei)
        self.delta, self.geprueft = neu, None
        return self.stand()

    def pruefung(self, revision):
        self.kontrollieren(revision)
        self.geprueft = None
        if not self.delta:
            raise ValueError("Keine Änderung im Entwurf")
        pruefen(self.delta)
        self.geprueft = revision
        ergebnis = "Eine geänderte Tabelle" if len(self.delta) == 1 else f"{len(self.delta)} geänderte Tabellen"
        return {"bericht": ergebnis + " geprüft. Vor der Freigabe den Patch im Testzweig prüfen."}

    def patch(self, revision):
        self.kontrollieren(revision)
        if self.geprueft != revision:
            raise Konflikt("Zuerst den aktuellen Entwurf prüfen")
        zeilen = []
        for p in sorted(self.delta):
            alt = self.texte[p]
            stil = re.search(r'\n([ \t]+)"', alt)
            neu = json.dumps(self.delta[p], indent=stil[1] if stil else None, ensure_ascii=False, allow_nan=False) + "\n"
            for z in difflib.unified_diff(alt.splitlines(True), neu.splitlines(True), "a/" + p, "b/" + p):
                zeilen.append(z if z.endswith("\n") else z + "\n\\ No newline at end of file\n")
        return "".join(zeilen).encode()


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def antwort(self, code, daten, typ="application/json"):
        roh = daten if isinstance(daten, bytes) else kodieren(daten)
        self.send_response(code)
        self.send_header("Content-Type", typ + "; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Security-Policy", "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
        self.send_header("Content-Length", str(len(roh)))
        self.end_headers()
        self.wfile.write(roh)

    def bearbeiten(self):
        url = urlsplit(self.path)
        route = (self.command, url.path)
        if route == ("GET", "/"):
            return self.antwort(200, (ROOT / "godot/werkstatt/admin.html").read_bytes(), "text/html")
        if not secrets.compare_digest(self.headers.get("Authorization", "").encode(), self.server.bearer):
            return self.antwort(401, {"fehler": "Zugangsschlüssel prüfen"})
        w = self.server.werkstatt
        try:
            if self.command != "GET":
                n = int(self.headers.get("Content-Length", "0"))
                if not 0 < n <= MAX or self.headers.get_content_type() != "application/json":
                    return self.antwort(400, {"fehler": "JSON bis 4 MiB erforderlich"})
                body = lesen(self.rfile.read(n))
                if not isinstance(body, dict):
                    raise ValueError("JSON-Objekt erwartet")
            if route == ("GET", "/api/stand"):
                return self.antwort(200, w.stand())
            if route == ("GET", "/api/status"):
                from inhalte_wache import status
                return self.antwort(200, {"messungen": status(self.server.messungen)})
            if route in (("PUT", "/api/entwurf"), ("DELETE", "/api/entwurf")):
                return self.antwort(200, w.speichern(body, self.command == "DELETE"))
            if route == ("POST", "/api/pruefen"):
                return self.antwort(200, w.pruefung(body.get("revision")))
            if route == ("GET", "/api/patch"):
                rev = parse_qs(url.query).get("revision", [None])[0]
                return self.antwort(200, w.patch(rev), "text/plain")
            return self.antwort(404, {"fehler": "Unbekannter Aufruf"})
        except Konflikt as e:
            self.antwort(409, {"fehler": str(e)})
        except (ValueError, RecursionError) as e:
            self.antwort(400, {"fehler": str(e)[:1600]})
        except (OSError, subprocess.SubprocessError):
            self.antwort(503, {"fehler": "Speicher oder Prüfprogramm nicht verfügbar"})

    def aufruf(self):
        self.connection.settimeout(15)
        with self.server.sperre:
            self.bearbeiten()

    do_GET = do_PUT = do_POST = do_DELETE = aufruf


def dienst(port, ordner, schluessel, messungen=None):
    if len(schluessel) < 32 or not schluessel.isascii() or not schluessel.isprintable():
        raise ValueError("Mindestens 32 zufällige ASCII-Zeichen als INHALTE_ADMIN_TOKEN erforderlich")
    ordner.mkdir(parents=True, mode=0o700, exist_ok=True)
    werkstatt = Werkstatt(ordner)
    http = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    http.sperre = RLock()
    http.werkstatt = werkstatt
    http.messungen = messungen
    http.bearer = ("Bearer " + schluessel).encode()
    return http


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ordner", required=True, type=Path)
    parser.add_argument("--messungen", type=Path)
    parser.add_argument("--port", type=int, default=8975)
    opts = parser.parse_args()
    with dienst(opts.port, opts.ordner, os.environ.get("INHALTE_ADMIN_TOKEN", ""), opts.messungen) as server:
        server.serve_forever()
