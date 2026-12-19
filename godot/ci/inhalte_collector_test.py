"""Integration über den lokalen HTTP-Port und ein isoliertes Messverzeichnis."""
import contextlib
import http.client
import io
import json
from pathlib import Path
import tempfile
import threading
import unittest
from unittest.mock import patch

from inhalte_messung import Messung, PFAD, stufen
from inhalte_rollout import bewerten

V = "20261218000000-aabbccd"
DATEN = dict(plattform="ios", version=V, rollout=10, ergebnis="ok")


class TestMessung(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.ordner = Path(tmp.name)
        self.datei = self.ordner / "ios.json"
        self.server = Messung(self.ordner, [f"ios:{V}:10", f"android:{V}:25"], 0)
        self.addCleanup(self.server.server_close)
        thread = threading.Thread(target=self.server.serve_forever, args=(0.01,), daemon=True)
        thread.start()
        self.addCleanup(thread.join)
        self.addCleanup(self.server.shutdown)

    def post(self, roh=None, pfad=PFAD, typ="application/json", **werte):
        c = http.client.HTTPConnection(*self.server.server_address, timeout=3)
        try:
            if roh is None:
                roh = json.dumps({**DATEN, **werte}).encode()
            c.request("POST", pfad, roh, {"Content-Type": typ, "X-Forwarded-For": "192.0.2.1"})
            r = c.getresponse()
            self.assertEqual(r.read(), b"")
            return r.status
        finally:
            c.close()

    def test_anonym(self):
        log = io.StringIO()
        with contextlib.redirect_stderr(log), contextlib.redirect_stdout(log):
            self.assertEqual(self.post(), 204)
            self.assertEqual(self.post(ergebnis="fehler"), 204)
            self.assertEqual(self.post(plattform="android", rollout=25), 204)
            self.assertEqual(self.post(pfad=PFAD + "?id=test"), 404)
        self.assertEqual(log.getvalue(), "")
        d = json.loads(self.datei.read_bytes())
        self.assertEqual(d, dict(quelle="client", plattform="ios", version=V, rollout=10,
                                 zeit=d["zeit"], starts=2, fehler=1, abstuerze=None))
        self.assertEqual(json.loads((self.ordner / "android.json").read_bytes())["starts"], 1)
        self.assertEqual(bewerten(d, "ios", V, 10, 0), "abwarten")
        self.assertEqual(bewerten({**d, "starts": 100}, "ios", V, 10, 0), "abwarten")
        self.assertEqual(bewerten({**d, "starts": 100, "fehler": 5}, "ios", V, 10, 0), "warnung")

    def test_strikt(self):
        for falsch in [[], ["ios:abc:10"], [f"linux:{V}:10"], [f"ios:{V}:0"],
                       [f"ios:{V}:100"], [f"ios:{V}:10", f"ios:{V}:20"]]:
            with self.assertRaises(ValueError):
                stufen(falsch)
        for falsch in [dict(id="xyz"), dict(rollout=True), dict(rollout=10.0), dict(rollout=9),
                       dict(version=V+"a"), dict(plattform="windows"), dict(plattform="../a"),
                       dict(ergebnis="absturz"), dict(zeit=1)]:
            self.assertEqual(self.post(**falsch), 400)
        for roh in (b"[]", b"\xff", b"{}", b'{"rollout":10,' + json.dumps(DATEN).encode()[1:]):
            self.assertEqual(self.post(roh), 400)
        self.assertEqual(self.post(b"x"*513), 413)
        self.assertEqual(self.post(typ="text/plain"), 415)
        self.assertFalse(list(self.ordner.iterdir()))

    def test_fenster_und_limit(self):
        with patch("inhalte_messung.MAX_PRO_SEKUNDE", 1), patch("inhalte_messung.time.monotonic", return_value=2):
            self.assertEqual(self.post(), 204)
            self.assertEqual(self.post(), 429)
        zeit = json.loads(self.datei.read_bytes())["zeit"]
        with patch("inhalte_messung.time.time", return_value=zeit+900):
            self.assertEqual(self.post(ergebnis="fehler"), 204)
        d = json.loads(self.datei.read_bytes())
        self.assertEqual((d["starts"], d["fehler"], d["zeit"]), (1, 1, zeit+900))

    def test_schreibfehler(self):
        self.assertEqual(self.post(), 204)
        vorher = self.datei.read_bytes()
        with patch("inhalte_messung.os.replace", side_effect=OSError):
            self.assertEqual(self.post(ergebnis="fehler"), 503)
        self.assertEqual(list(self.ordner.iterdir()), [self.datei])
        self.assertEqual(self.datei.read_bytes(), vorher)
        self.assertEqual(self.post(), 204)
        self.assertEqual(json.loads(self.datei.read_bytes())["fehler"], 0)


if __name__ == "__main__":
    unittest.main()
