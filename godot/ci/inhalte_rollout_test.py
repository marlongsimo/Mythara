"""Lokale Freigaben mit synthetischen PCK-Dateien und Messwerten."""
import hashlib
import json
from pathlib import Path
import tempfile
import time
import unittest
import warnings

from inhalte_rollout import ausfuehren, pfad, schreiben, zeiger
import pckwerk

ALT = "20261217000000"
NEU = "20261218000000-aabbccd"


def paket(root, v, ab=0):
    ziel = root / "ios" / v
    ziel.mkdir(parents=True)
    datei = ziel / "test.pck"
    pckwerk.schreiben(datei, dict(format=3, version=(4, 6, 2), flags=0),
                      [dict(pfad="netz/test.json", daten=v.encode(), md5=b"", flags=0)])
    sha = hashlib.sha256(datei.read_bytes()).hexdigest()
    datei = datei.rename(ziel / f"test.{sha[:8]}.pck")
    p = dict(name="test", datei=datei.name, sha256=sha, groesse=datei.stat().st_size)
    m = dict(godot="4.6.2", version=v, plattform="ios", min_build=ab, pakete=[p])
    schreiben(root / "ios" / pfad("ios", v), m)
    return m


class Freigabe(unittest.TestCase):
    def setUp(self):
        self.enterContext(warnings.catch_warnings())
        warnings.filterwarnings("ignore", category=ResourceWarning, module="pckwerk")
        self.root = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.quelle = self.root / "quelle"
        self.live = self.root / "live/ios"
        self.z = self.live / "aktuell.json"
        self.m = self.root / "messung.json"
        schreiben(self.z, zeiger(paket(self.root / "live", ALT)))
        paket(self.quelle, NEU)
        self.aktion("stage", quelle=self.quelle)

    def aktion(self, name, **optionen):
        return ausfuehren(self.root, "ios", NEU, name, **optionen)

    def messen(self, ziel=None, **werte):
        d = dict(plattform="ios", version=NEU, starts=100, fehler=4, abstuerze=1,
                 rollout=10, zeit=int(time.time()))
        schreiben(self.m, {**d, **werte})
        return self.aktion("check", messung=self.m, rollout=ziel)

    def test_promotion(self):
        self.assertEqual(json.loads(self.z.read_bytes())["version"], ALT)
        self.aktion("promote", rollout=10)
        z = json.loads(self.z.read_bytes())
        self.assertEqual(set(z), {"version", "manifest_v3", "pflicht", "rollout"})
        for f in (self.quelle / "ios" / NEU).iterdir():
            self.assertEqual(f.read_bytes(), (self.live / NEU / f.name).read_bytes())
        self.assertEqual(self.messen(100, starts=99), "abwarten")
        self.assertEqual(json.loads(self.z.read_bytes()), z)
        self.messen(100)
        self.assertIn("manifest", json.loads(self.z.read_bytes()))
        self.messen(rollout=100, abstuerze=2)
        rueck = json.loads(self.z.read_bytes())
        self.assertTrue(rueck["rollback"])
        self.assertEqual(rueck["manifest_v2"], pfad("ios", ALT))
        self.assertNotIn("manifest", rueck)

    def test_null_und_fehler(self):
        self.aktion("promote", rollout=0)
        self.messen(10, rollout=0, starts=0, fehler=0, abstuerze=0)
        self.messen(100, fehler=5)
        self.assertEqual(json.loads(self.z.read_bytes())["version"], ALT)

    def test_messung(self):
        self.aktion("promote", rollout=10)
        vorher = self.z.read_bytes()
        for d in [dict(zeit=0), dict(plattform="android"), dict(rollout=20), dict(starts=False),
                  dict(version=ALT), dict(fehler=101), dict(abstuerze=-1)]:
            with self.subTest(d=d), self.assertRaises(ValueError):
                self.messen(100, **d)
        self.assertEqual(vorher, self.z.read_bytes())

    def test_staging_veraendert(self):
        ordner = self.root / "staging/ios" / NEU
        vorher = self.z.read_bytes()
        for f in ordner.iterdir():
            roh = f.read_bytes()
            f.write_bytes(roh + b" ")
            with self.assertRaises(ValueError):
                self.aktion("promote", rollout=10)
            f.write_bytes(roh)
        self.assertEqual(vorher, self.z.read_bytes())

    def test_vorgaenger_beschaedigt(self):
        self.aktion("promote", rollout=10)
        vorher = self.z.read_bytes()
        next((self.live / ALT).glob("*.pck")).write_bytes(b"defekt")
        with self.assertRaises(ValueError):
            self.messen(fehler=7)
        self.assertEqual(vorher, self.z.read_bytes())

    def test_grenzen(self):
        for wert in [-1, 101, 0.1, True]:
            with self.assertRaises(ValueError):
                self.aktion("promote", rollout=wert)
        self.aktion("promote", rollout=10)
        with self.assertRaises(ValueError):
            self.aktion("promote", rollout=100)
        with self.assertRaises(ValueError):
            self.messen(5)
        self.assertIn("manifest_v2", zeiger(dict(version=NEU, plattform="ios", min_build=1)))


if __name__ == "__main__":
    unittest.main()
