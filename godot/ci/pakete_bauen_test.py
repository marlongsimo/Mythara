"""Prüft die Paket-CLI ohne Godot, Netz oder Änderungen an export_presets.cfg."""
import json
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

    def test_fehler_vor_export(self):
        for args in [("--format", "2"), ("--min-build", "-1"), ("--max-build", "3.5"),
                     ("--min-build", "2", "--max-build", "1"), ("--max-build", "2147483648")]:
            with self.subTest(args=args):
                self.assertEqual(self.bauen(*args).returncode, 2)
                self.assertFalse((self.root / "export_presets.cfg").exists())
                self.assertFalse((self.root / "build").exists())


if __name__ == "__main__":
    unittest.main()
