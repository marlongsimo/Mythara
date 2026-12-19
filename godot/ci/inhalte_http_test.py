"""Linux-CI: echte Godot-Starts mit lokalem Paketserver, eigenem Projekt und leerem Cache."""
import hashlib
import json
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import shutil
import subprocess
import tempfile
from threading import Thread

CI = Path(__file__).resolve().parent
GODOT = os.environ.get("GODOT", "godot")


def schreiben(pfad, daten):
    pfad.write_text(json.dumps(daten))


def test(root):
    projekt = root / "projekt"
    for ordner in ("ci", "daten"):
        (projekt / ordner).mkdir(parents=True)
    for name in ("inhalte_test.tscn", "inhalte_test.gd"):
        shutil.copy(CI / name, projekt / "ci")
    shutil.copy(CI.parent / "autoload/Inhalte.gd", projekt)
    shutil.copy(CI.parent / "hud/werte.gd", projekt)
    (projekt / "netz").mkdir()
    schreiben(projekt / "netz/einstellungen.json", {"fenster": {"leistenabstand": 6}})
    schreiben(projekt / "update.json", {"fenster": {"leistenabstand": 13}})
    (projekt / "project.godot").write_text('''config_version=5
[application]
config/name="Paketprobe"
[autoload]
Einstellungen="*res://sprache.gd"
Inhalte="*res://Inhalte.gd"
''')
    (projekt / "sprache.gd").write_text('extends Node\nvar sprache := "de"\n')
    (projekt / "pack.gd").write_text('''extends SceneTree
func _initialize():
    var pack := PCKPacker.new()
    pack.pck_start("probe.pck")
    pack.add_file("res://netz/test_inhalt.json", "marker.json")
    pack.add_file("res://netz/einstellungen.json", "update.json")
    pack.flush()
    quit()
''')

    def lauf(*args):
        p = subprocess.run([GODOT, "--headless", *args], cwd=projekt,
                           env=dict(os.environ, XDG_DATA_HOME=str(root / "user")),
                           stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, timeout=30)
        if p.returncode or "SCRIPT ERROR" in p.stdout:
            raise RuntimeError(p.stdout)
        return p.stdout

    (projekt / "marker.json").write_text('{"probe":42}')
    lauf("--import")
    lauf("-s", "pack.gd")
    daten = (projekt / "probe.pck").read_bytes()
    sha = hashlib.sha256(daten).hexdigest()
    datei = "probe." + sha[:8] + ".pck"
    web = root / "web"
    ziel = web / "linux"
    (ziel / "T1").mkdir(parents=True)
    (ziel / "T1" / datei).write_bytes(daten)
    man = dict(schema=1, format=1, godot="4.6.2", plattform="linux", version="T1",
               min_build=120, max_build=125,
               pakete=[dict(name="probe", datei=datei, sha256=sha, groesse=len(daten))])
    schreiben(ziel / "T1/manifest.json", man)
    schreiben(ziel / "aktuell.json", dict(version="T1", manifest_v2="T1/manifest.json"))
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=web)) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            schreiben(projekt / "daten/inhalte_basis.json", {"basis": "http://127.0.0.1:%d" % server.server_port})

            def pruefen(build, vorher, nachher):
                schreiben(projekt / "daten/inhalte_manifest_basis.json", {"build": build})
                log = lauf("res://ci/inhalte_test.tscn", "--", "inhalte")
                for phase, stand in (("vorher", vorher), ("nachher", nachher)):
                    abstand = 13 if stand else 6
                    assert f"HUD {phase}: {abstand}" in log, log
                    assert f"INHALTE {phase}: Version '{stand}'" in log, log
                assert ('INHALTE Marker-Inhalt: {"probe":42}' in log) == bool(nachher), log

            pruefen(119, "", "")
            assert not list((root / "user").rglob("*.pck"))
            pruefen(120, "", "T1")
            pruefen(125, "T1", "T1")
            pruefen(126, "", "")
            schreiben(ziel / "aktuell.json", dict(version="T2", manifest_v2="fehlt.json"))
            pruefen(120, "T1", "T1")
        finally:
            server.shutdown()


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as temp:
        test(Path(temp))
    print("Inhaltsupdate, Wiederstart, Build-Grenzen und Rückfall erfolgreich")
