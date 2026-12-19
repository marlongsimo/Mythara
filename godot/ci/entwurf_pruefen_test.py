"""CLI-Vertrag für Admin-Entwürfe. GODOT auf das Godot-Programm setzen."""
import json
import os
from pathlib import Path
import subprocess
import tempfile
import unittest

PROJEKT = Path(__file__).resolve().parents[1]
TABELLEN = ("hilfe", "lernwege", "kampfbild", "effekte", "einstellungen")


def tabelle(name):
    return json.loads((PROJEKT / "netz" / (name + ".json")).read_text(encoding="utf-8"))


class Entwurf(unittest.TestCase):
    def pruefe(self, daten, code):
        with tempfile.TemporaryDirectory() as tmp:
            pfad = Path(tmp) / "entwurf.json"
            pfad.write_text(json.dumps(daten), encoding="utf-8")
            lauf = subprocess.run(
                [os.environ.get("GODOT", "godot"), "--headless", "-s",
                 "ci/entwurf_pruefen.gd", "--", str(pfad)],
                cwd=PROJEKT, env={**os.environ, "XDG_DATA_HOME": tmp},
                text=True, capture_output=True, timeout=45,
            )
        ausgabe = lauf.stdout + lauf.stderr
        self.assertNotIn("SCRIPT ERROR", ausgabe)
        self.assertEqual(lauf.returncode, code, ausgabe)
        if code == 0:
            self.assertIn("Entwurf geprüft", ausgabe)

    def test_tabellen(self):
        self.pruefe({f"godot/netz/{k}.json": tabelle(k) for k in TABELLEN}, 0)
        self.pruefe({"godot/netz/hilfe.json": tabelle("hilfe")}, 0)

    def test_fehler(self):
        self.pruefe({"godot/netz/../netz/hilfe.json": tabelle("hilfe")}, 1)
        for k in TABELLEN:
            with self.subTest(tabelle=k):
                d = tabelle(k)
                if k == "hilfe":
                    d["seiten"][0]["ziel"] = "admin"
                elif k == "lernwege":
                    d["start"] = "unbekannt"
                elif k == "kampfbild":
                    d["partikel"]["ranken"][0]["anzahl"] = 1000000
                elif k == "effekte":
                    d["ansage"]["_standard"]["teile"].append({"art": "skript"})
                elif k == "einstellungen":
                    d["kampf"]["gegner_tempo"] = {"wolf": {"angriff": -5}}
                self.pruefe({f"godot/netz/{k}.json": d}, 1)


if __name__ == "__main__":
    unittest.main()
