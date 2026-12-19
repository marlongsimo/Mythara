"""Echter Loopback-Dienst, temporärer Entwurf, Git-Prüfung ohne Anwenden."""
import json
from pathlib import Path
import secrets
import subprocess
import tempfile
import threading
import unittest
from urllib.request import Request, urlopen
from urllib.error import HTTPError

from inhalte_admin import dienst, ROOT, Werkstatt


class Admin(unittest.TestCase):
    def setUp(self):
        self.ordner = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.token = secrets.token_hex(32)
        self.server = self.enterContext(dienst(0, self.ordner, self.token))
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        self.addCleanup(self.server.shutdown)

    def api(self, pfad="stand", methode="GET", body=None, code=200, token=True):
        headers = {"Content-Type": "application/json"}
        if token:
            headers["Authorization"] = "Bearer " + self.token
        req = Request(f"http://127.0.0.1:{self.server.server_port}/api/{pfad}",
                      None if body is None else json.dumps(body).encode(), headers, method=methode)
        try:
            r = urlopen(req, timeout=90)
        except HTTPError as err:
            r = err
        with r:
            roh = r.read()
            self.assertEqual(r.status, code, roh[:500])
            return json.loads(roh) if r.headers.get_content_type() == "application/json" else roh

    def test_sperren(self):
        self.api(token=False, code=401)
        rev = self.api()["revision"]
        self.api("entwurf", "PUT", dict(revision=rev, dateien={"../x": {}}), 400)
        self.api("entwurf", "PUT", dict(revision="alt", dateien={}), 409)
        self.api("entwurf", "PUT", dict(revision=rev, dateien={"realtime/shared/gegenstaende_neu.json":
                                                                {"test": {"vorlage": "fehlt"}}}))
        rev = self.api()["revision"]
        self.api("pruefen", "POST", dict(revision=rev), 400)
        self.api("patch?revision=" + rev, code=409)
        self.assertFalse(self.api("entwurf", "DELETE", dict(revision=rev))["entwurf"])

    def test_beide_pruefer(self):
        stand = self.api()
        pfad = "godot/netz/hilfe.json"
        hilfe = stand["dateien"][pfad]
        hilfe["seiten"][0]["titel"] += " Probe"
        daten = {pfad: hilfe, "realtime/shared/gegenstaende_neu.json": {
            **stand["dateien"]["realtime/shared/gegenstaende_neu.json"],
            "probe_admin": dict(archetyp="klinge", name="Probe", text="Probe", waffe=dict(staerke=12))}}
        neu = self.api("entwurf", "PUT", dict(revision=stand["revision"], dateien=daten))
        rev = neu["revision"]
        self.assertEqual(Werkstatt(self.ordner).stand(), neu)
        self.api("patch?revision=" + rev, code=409)
        self.api("pruefen", "POST", dict(revision=rev))
        patch = self.api("patch?revision=" + rev)
        self.assertIn(b"probe_admin", patch)
        self.assertIn(pfad.encode(), patch)
        subprocess.run(["git", "apply", "--check", "-"], cwd=ROOT, input=patch, check=True)
        self.assertEqual(self.api("status")["messungen"], [])


if __name__ == "__main__":
    unittest.main()
