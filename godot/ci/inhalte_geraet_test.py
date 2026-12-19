"""Simuliert die Dateiausgabe von adb und devicectl ohne angeschlossene Geräte."""
import hashlib
import json
from pathlib import Path
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch

from inhalte_geraet import pruefen


class Geraete(unittest.TestCase):
    def probe(self, pl, kaputt=False, falscher_build=False):
        with tempfile.TemporaryDirectory() as tmp:
            basis = Path(tmp) / "basis.json"
            basis.write_text(json.dumps(dict(build=120, version="20261210101010", plattform=pl, pakete=[])))
            o = SimpleNamespace(geraet="Test", app="de.riftmere.app", plattform=pl,
                                timeout=5, basis=basis, rollback=True, version="20261201010101")
            sha = hashlib.sha256(b"PCK").hexdigest()
            p = dict(name="test", datei=f"test.{sha[:8]}.pck", sha256=sha, groesse=3)
            m = dict(godot="4.6.2", version=o.version, plattform=pl, pakete=[p],
                     _rollback_basis="20261210101010", _rollback_build=121 if falscher_build else 120)
            dateien = {"phase.txt": b"ende vorher", "stand-v1.json": json.dumps(m).encode(),
                       p["datei"]: b"BAD" if kaputt else b"PCK"}

            def run(args, **kw):
                if "launch" in args or "start" in args:
                    dateien["phase.txt"] = b"ende nachher"
                elif pl == "ios":
                    quelle = args[args.index("--source") + 1]
                    self.assertTrue(quelle.startswith("Documents/inhalte/"))
                    Path(args[-1]).write_bytes(dateien[Path(quelle).name])
                else:
                    self.assertTrue(args[-1].startswith("files/inhalte/"))
                    kw["stdout"].write(dateien[Path(args[-1]).name])

            with patch("inhalte_geraet.subprocess.run", run), patch("inhalte_geraet.time.sleep"):
                pruefen(o)

    def test_plattformen(self):
        for pl in ["android", "ios"]:
            with self.subTest(pl=pl):
                self.probe(pl)
                with self.assertRaisesRegex(ValueError, "Defekter"):
                    self.probe(pl, kaputt=True)
                with self.assertRaisesRegex(ValueError, "Rückkehr"):
                    self.probe(pl, falscher_build=True)


if __name__ == "__main__":
    unittest.main()
