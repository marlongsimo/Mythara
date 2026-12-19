"""Simuliert den R2-Speicher lokal mit echten PCK-Dateien und bedingtem Schreiben."""
import hashlib
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from inhalte_rollback import R2, rollback
import pckwerk

ALT = "20261217055229-abc1234"
LIVE = "20261218063219"
BASIS = "godot/ios/"
ZEIGER = BASIS + "aktuell.json"
MANIFEST = BASIS + ALT + "/manifest.ios." + ALT + ".json"


class Speicher(dict):
    wettlauf = False

    def lesen(self, key, pfad):
        pfad.write_bytes(self[key])
        return hashlib.sha256(self[key]).hexdigest()

    def ersetzen(self, key, pfad, etag):
        if self.wettlauf:
            self[key] = b'{"version":"20261220121212"}'
        if etag != hashlib.sha256(self[key]).hexdigest():
            raise RuntimeError("PreconditionFailed")
        self[key] = pfad.read_bytes()


class Probe(unittest.TestCase):
    def setUp(self):
        # PCK-Hilfsmodul verwendet open(...).read()/write() ohne Kontextmanager.
        import warnings
        self.enterContext(warnings.catch_warnings())
        warnings.filterwarnings("ignore", category=ResourceWarning, module="pckwerk")
        self.enterContext(patch("builtins.print"))
        self.r2 = Speicher({ZEIGER: json.dumps(dict(version=LIVE)).encode()})
        self.paket("netz/test.json")

    def paket(self, datei):
        with tempfile.TemporaryDirectory() as tmp:
            pfad = Path(tmp) / "probe.pck"
            pckwerk.schreiben(pfad, dict(format=3, version=(4, 6, 2), flags=0),
                              [dict(pfad=datei, daten=b"{}", md5=b"", flags=0)])
            daten = pfad.read_bytes()
        sha = hashlib.sha256(daten).hexdigest()
        p = dict(name="test", datei=f"test.{sha[:8]}.pck", groesse=len(daten), sha256=sha)
        self.key = BASIS + ALT + "/" + p["datei"]
        self.r2[self.key] = daten
        self.man = dict(godot="4.6.2", version=ALT, plattform="ios", format=1, schema=1,
                        min_build=120, max_build=125, pflicht=True, pakete=[p])
        self.r2[MANIFEST] = json.dumps(self.man).encode()

    def test_trocken_und_live(self):
        vorher = self.r2.copy()
        token = rollback(self.r2, "ios", ALT)
        self.assertEqual(self.r2, vorher)
        rollback(self.r2, "ios", ALT, token)
        self.assertEqual(json.loads(self.r2[ZEIGER]),
                         dict(version=ALT, manifest_v2=MANIFEST[len(BASIS):], rollback=True, pflicht=True))
        self.assertEqual({k for k in self.r2 if self.r2[k] != vorher[k]}, {ZEIGER})

    def test_erhoehen(self):
        rel = MANIFEST[len(BASIS):]
        self.r2[ZEIGER] = json.dumps(dict(version=ALT, manifest_v3=rel, rollout=0)).encode()
        vorher = self.r2.copy()
        token = rollback(self.r2, "ios", ALT, erhoehen=15)
        self.assertEqual(self.r2, vorher)
        for wert in (0, 100, 101):
            with self.assertRaises(ValueError):
                rollback(self.r2, "ios", ALT, token, wert)
        rollback(self.r2, "ios", ALT, token, 15)
        self.assertEqual(json.loads(self.r2[ZEIGER]), dict(version=ALT, manifest_v3=rel, rollout=15, pflicht=True))
        rollback(self.r2, "ios", ALT, rollback(self.r2, "ios", ALT, erhoehen=100), 100)
        self.assertEqual(json.loads(self.r2[ZEIGER]), dict(version=ALT, manifest_v2=rel, rollout=100, pflicht=True))
        self.assertEqual({k for k in self.r2 if self.r2[k] != vorher[k]}, {ZEIGER})

    def test_monitor_teilfreigabe(self):
        rel = MANIFEST[len(BASIS):]
        z = dict(version=ALT, manifest_v3=rel, rollout=20)
        self.r2[ZEIGER] = json.dumps(z).encode()
        rollback(self.r2, "ios", "aktuell")
        for a in [dict(rollout=False), dict(rollout=101), dict(rollout=1.5), dict(manifest=rel), dict(rollback=True)]:
            self.r2[ZEIGER] = json.dumps({**z, **a}).encode()
            with self.assertRaises(ValueError):
                rollback(self.r2, "ios", "aktuell")

    def test_monitor(self):
        rollback(self.r2, "ios", ALT, rollback(self.r2, "ios", ALT))
        vorher = self.r2.copy()
        self.assertIsNone(rollback(self.r2, "ios", "aktuell"))
        with self.assertRaises(ValueError):
            rollback(self.r2, "ios", "aktuell", "verboten")
        self.assertEqual(self.r2, vorher)
        self.r2[self.key] += b"!"
        with self.assertRaises(ValueError):
            rollback(self.r2, "ios", "aktuell")

    def test_manifest(self):
        for fehler in [dict(plattform="android"), dict(godot="4.6.1"), dict(schema=2),
                       dict(format=2), dict(version=LIVE), dict(min_build=126), dict(pakete=[]),
                       dict(pakete=self.man["pakete"] * 2), dict(pakete=[dict(name="../a")])]:
            with self.subTest(fehler=fehler), self.assertRaises(ValueError):
                self.r2[MANIFEST] = json.dumps({**self.man, **fehler}).encode()
                rollback(self.r2, "ios", ALT)

    def test_keine_fremden_schluessel(self):
        for ziel in ("../", LIVE, "20261231121212"):
            with self.assertRaises(ValueError):
                rollback(self.r2, "ios", ziel)

    def test_pakete(self):
        vorher = self.r2[ZEIGER]
        token = rollback(self.r2, "ios", ALT)
        daten = self.r2[self.key]
        for falsch in (daten[:-1], b"!" + daten[1:]):
            self.r2[self.key] = falsch
            with self.assertRaises(ValueError):
                rollback(self.r2, "ios", ALT, token)
        del self.r2[self.key]
        with self.assertRaises(KeyError):
            rollback(self.r2, "ios", ALT, token)
        self.paket("skript.gd")
        with self.assertRaises(ValueError):
            rollback(self.r2, "ios", ALT)
        self.assertEqual(vorher, self.r2[ZEIGER])

    def test_wettlauf(self):
        token = rollback(self.r2, "ios", ALT)
        self.r2.wettlauf = True
        with self.assertRaisesRegex(RuntimeError, "PreconditionFailed"):
            rollback(self.r2, "ios", ALT, token)
        self.assertEqual(json.loads(self.r2[ZEIGER])["version"], "20261220121212")
        with self.assertRaises(ValueError):
            rollback(self.r2, "ios", ALT, token)

    def test_freigabe_gebunden(self):
        token = rollback(self.r2, "ios", ALT)
        self.r2[MANIFEST] = json.dumps({**self.man, "pflicht": False}).encode()
        with self.assertRaises(ValueError):
            rollback(self.r2, "ios", ALT, token)

    def test_testflight_ist_eigener_kanal(self):
        normal = rollback(self.r2, "ios", ALT)
        privat = Speicher({k.replace("godot/", "godot/admin-test/"): v for k, v in self.r2.items()})
        with patch.dict("os.environ", RIFTMERE_KANAL="admin-test"):
            with self.assertRaises(ValueError):
                rollback(privat, "ios", ALT, normal)
            token = rollback(privat, "ios", ALT)
            rollback(privat, "ios", ALT, token)
            self.assertEqual(json.loads(privat["godot/admin-test/ios/aktuell.json"])["version"], ALT)
            self.assertEqual(json.loads(self.r2[ZEIGER])["version"], LIVE)

    def test_aws_bedingung(self):
        with patch.object(R2, "aufruf") as aufruf:
            R2.__new__(R2).ersetzen(ZEIGER, "lokal", '"etag"')
            aufruf.assert_called_once_with("put-object", ZEIGER, "--body", "lokal",
                                            "--if-match", '"etag"', "--cache-control", "no-store",
                                            "--content-type", "application/json")


if __name__ == "__main__":
    unittest.main()
