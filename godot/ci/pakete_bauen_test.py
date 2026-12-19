"""Prüft die Paket-CLI ohne Godot, Netz oder Änderungen an export_presets.cfg."""
import json, hashlib, os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest


class Paketbau(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        ci = self.root / "ci"
        ci.mkdir()
        for name in ("pakete_bauen.py", "pakete.json", "pckwerk.py"):
            shutil.copy(Path(__file__).with_name(name), ci)
        # Leeres Testprojekt ohne PCK. Nur die externe Codeprüfung wird ersetzt.
        (ci / "pck_pruefen.py").write_text("raise SystemExit(0)\n")

    def bauen(self, *args):
        return subprocess.run(
            [sys.executable, "ci/pakete_bauen.py", "--plattform", "linux", "--version", "T1",
             "--lokal", "--ohne-vergleich", "--ohne-nachimport", "--aus", "build", *args],
            cwd=self.root, capture_output=True, text=True)

    def test_export_nur_bei_bedarf(self):
        (self.root / "netz").mkdir()
        quelle = self.root / "netz/probe.json"
        quelle.write_bytes(b"{}")
        daten = b"Testpaket"
        h = hashlib.sha256(daten).hexdigest()
        datei = f"client_daten.{h[:8]}.pck"
        cache = self.root / "build/cache/linux"
        (cache / "T0").mkdir(parents=True)
        (cache / "aktuell.json").write_text('{"version":"T0"}')
        q = hashlib.sha256(b"client_daten|linux|4.6.2\nnetz/probe.json\0" + hashlib.sha256(b"{}").digest()).hexdigest()
        paket = dict(name="client_daten", quelle=q, datei=datei, sha256=h, groesse=len(daten))
        (cache / "T0/manifest.linux.T0.json").write_text(json.dumps(dict(version="T0", plattform="linux", pakete=[paket])))
        def lauf():
            # Python als Platzhalter scheitert sicher beim Aufruf von --export-pack.
            return subprocess.run([sys.executable, "ci/pakete_bauen.py", "--plattform", "linux",
                "--version", "T1", "--lokal", "--ohne-nachimport", "--aus", "build/aus", "--godot", sys.executable],
                env=dict(os.environ, PAKET_CACHE=str(cache.parent)), cwd=self.root, capture_output=True, text=True)
        self.assertIn("Export fehlgeschlagen", lauf().stderr)
        (cache / "T0" / datei).write_bytes(b"x" * len(daten))
        self.assertIn("Export fehlgeschlagen", lauf().stderr)
        (cache / "T0" / datei).write_bytes(daten)
        r = lauf()
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertEqual((self.root / "build/aus/linux/T1" / datei).read_bytes(), daten)
        quelle.write_bytes(b"[]")
        self.assertIn("Export fehlgeschlagen", lauf().stderr)

    def test_kompatibilitaet(self):
        for unten, oben in [(0, 0), (120, 0), (0, 125), (120, 125), (120, 120)]:
            with self.subTest(unten=unten, oben=oben):
                args = ["--format", "1", "--min-build", str(unten), "--max-build", str(oben)] if unten or oben else []
                lauf = self.bauen(*args)
                self.assertEqual(lauf.returncode, 0, lauf.stderr)
                ziel = self.root / "build/linux"
                zeiger = json.loads((ziel / "aktuell.json").read_text())
                feld = "manifest_v2" if unten or oben else "manifest"
                self.assertEqual(zeiger, {"version": "T1", feld: "T1/manifest.linux.T1.json"})
                man = json.loads((ziel / zeiger[feld]).read_text())
                self.assertEqual((man["format"], man["min_build"], man["max_build"]), (1, unten, oben))

    def test_teilfreigabe(self):
        for anteil in (0, 10, 99):
            self.assertEqual(self.bauen("--rollout", str(anteil)).returncode, 0)
            zeiger = json.loads((self.root / "build/linux/aktuell.json").read_text())
            self.assertEqual(zeiger, dict(version="T1", manifest_v3="T1/manifest.linux.T1.json", rollout=anteil))
        for falsch in ("-1", "101", "3.5"):
            self.assertEqual(self.bauen("--rollout", falsch).returncode, 2)

    def test_fehler_vor_export(self):
        for args in [("--format", "2"), ("--min-build", "-1"), ("--max-build", "3.5"),
                     ("--min-build", "2", "--max-build", "1"), ("--max-build", "2147483648")]:
            with self.subTest(args=args):
                self.assertEqual(self.bauen(*args).returncode, 2)
                self.assertFalse((self.root / "export_presets.cfg").exists())
                self.assertFalse((self.root / "build").exists())


if __name__ == "__main__":
    unittest.main()
