"""Lokal, ohne PCK-Bau oder Projektimport: GODOT=/pfad/godot python3 ci/inhalte_messung_test.py"""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
from threading import Event, Thread

QUELLE = Path(__file__).resolve().parents[1]
VERSION = "20261222093000-abcdef0"


def test(root):
    empfangen = []
    antwort = Event()
    fall = {}

    class Probe(BaseHTTPRequestHandler):
        def log_message(self, *_):
            pass

        def do_GET(self):
            if self.path == "/android/aktuell.json":
                anteil = fall.get("rollout", 25)
                d = {"version": VERSION, "rollout": anteil, "manifest_v3": "manifest.json"}
            elif self.path == "/android/manifest.json":
                d = dict(version=VERSION, godot="4.6.2", plattform="android",
                         min_build=fall.get("min_build", 100), pakete=[
                             dict(name="probe", datei="probe.11111111.pck",
                                  sha256=("2" if fall.get("fehler") else "1") * 64,
                                  groesse=fall.get("groesse", 10))])
            else:
                self.send_error(404)
                return
            self.send_response(200)
            self.send_header("Content-Length", str(len(json.dumps(d).encode())))
            self.end_headers()
            self.wfile.write(json.dumps(d).encode())

        def do_POST(self):
            empfangen.append((self.path, self.headers["Content-Type"],
                              json.loads(self.rfile.read(int(self.headers["Content-Length"])))))
            # Erst antworten, wenn Godot das Update abgeschlossen hat.
            antwort.wait(5)
            self.send_response(204)
            self.end_headers()

    (root / "daten").mkdir()
    shutil.copy(QUELLE / "autoload/Inhalte.gd", root)
    (root / "project.godot").write_text('''config_version=5
[application]
config/name="Messprobe"
[autoload]
Einstellungen="*res://sprache.gd"
Inhalte="*res://Inhalte.gd"
''')
    (root / "sprache.gd").write_text('extends Node\nvar sprache := "de"\n')
    (root / "test.gd").write_text('''extends SceneTree
func _initialize():
    call_deferred("_test")
func _test():
    var i = root.get_node("Inhalte")
    var cfg = JSON.parse_string(FileAccess.get_file_as_string("res://fall.json"))
    i.plattform = "android"
    i.basis_build = 120
    i.basis_pakete = {"probe":"1".repeat(64)}
    assert(not i._messziel_gueltig("http://beispiel.de/inhalte/messung"))
    assert(not i._messziel_gueltig("https://name@beispiel.de/inhalte/messung"))
    assert(i._messziel_gueltig("https://beispiel.de/inhalte/messung"))
    assert(i.messung_an() == cfg.get("erwartet", false))
    if cfg.get("ein", false): assert(i.messung_setzen(true))
    if cfg.get("aus", false): assert(i.messung_setzen(false))
    FileAccess.open(i.GRUPPE, FileAccess.WRITE).store_string(str(int(cfg.get("gruppe", 0))))
    await i.aktualisieren(func(_info): return false)
    print("UPDATE_ENDE ", i.letzter_fehler, " / ", i.version)
    await create_timer(0.35).timeout
    quit()
''')
    with ThreadingHTTPServer(("127.0.0.1", 0), Probe) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        basis = "http://127.0.0.1:%s" % server.server_port
        url = basis + "/inhalte/messung"

        def lauf(soll=None, ziel=url, testmodus=True, **optionen):
            fall.clear()
            fall.update(optionen)
            (root / "fall.json").write_text(json.dumps(fall))
            (root / "daten/inhalte_basis.json").write_text(json.dumps(dict(basis=basis, mess_url=ziel)))
            empfangen.clear()
            antwort.clear()
            cmd = [os.getenv("GODOT", "godot"), "--headless", "-s", "test.gd", "--", "inhalte"]
            if testmodus:
                cmd.append("messung-test")
            p = subprocess.Popen(cmd, cwd=root, env=dict(os.environ, XDG_DATA_HOME=str(root / "user")),
                                 stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
            try:
                out = p.communicate(timeout=6)[0]
            finally:
                antwort.set()
                if p.poll() is None:
                    p.kill()
            assert p.returncode == 0 and "SCRIPT ERROR" not in out and "UPDATE_ENDE" in out, out
            erwartet = [] if soll is None else [("/inhalte/messung", "application/json",
                       dict(plattform="android", version=VERSION, rollout=25, ergebnis=soll))]
            assert empfangen == erwartet, (optionen, out, empfangen)

        try:
            lauf(fehler=True)  # standardmäßig aus
            lauf("fehler", ein=True, fehler=True)
            lauf(erwartet=True, gruppe=25)
            lauf(erwartet=True, min_build=121)
            lauf(erwartet=True, fehler=True, groesse=6000000)  # Später
            lauf(erwartet=True, rollout=100, fehler=True)
            lauf(testmodus=False, fehler=True)  # localhost nur im Test
            lauf(ziel=url + "?id=42", fehler=True)
            lauf("ok", erwartet=True)
            lauf(erwartet=True, aus=True, fehler=True)
            lauf(fehler=True)
        finally:
            server.shutdown()


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as tmp:
        test(Path(tmp))
    print("INHALTE_MESSUNG: ok")
