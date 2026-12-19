"""Windows, macOS und Linux: echte Godot-Starts mit lokalem Paketserver, eigenem Projekt und leerem Cache."""
from contextlib import ExitStack
import hashlib
import uuid
import json
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import shutil
import subprocess
import tempfile
import sys
from threading import Thread

CI = Path(__file__).resolve().parent
GODOT = os.environ.get("GODOT", "godot")


def schreiben(pfad, daten):
    pfad.write_text(json.dumps(daten))


def test(root, cleanup):
    plattform = {"linux": "linux", "win32": "windows", "darwin": "macos"}[sys.platform]
    name_probe = "Paketprobe-" + uuid.uuid4().hex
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
    (projekt / "project.godot").write_text(f'''config_version=5
[application]
config/name="{name_probe}"
[autoload]
Einstellungen="*res://sprache.gd"
Inhalte="*res://Inhalte.gd"
''')
    (projekt / "sprache.gd").write_text('extends Node\nvar sprache := "de"\n')
    (projekt / "pack.gd").write_text('''extends SceneTree
func _initialize():
    print("PROBE_USER=", OS.get_user_data_dir())
    print("PROBE_OS=", OS.get_name().to_lower())
    # Nur eine Positionsspur, ohne Skript, Methodenaufruf oder gepackte Szene.
    var clip := Animation.new()
    clip.length = 1.0
    var spur := clip.add_track(Animation.TYPE_POSITION_3D)
    clip.track_set_path(spur, NodePath("."))
    clip.position_track_insert_key(spur, 0.0, Vector3.ZERO)
    clip.position_track_insert_key(spur, 1.0, Vector3(4, 0, 0))
    if ResourceSaver.save(clip, "res://quelle.res") != OK:
        quit(1)
        return
    var pack := PCKPacker.new()
    pack.pck_start("probe.pck")
    pack.add_file("res://netz/test_inhalt.json", "marker.json")
    pack.add_file("res://netz/einstellungen.json", "update.json")
    pack.add_file("res://effekte/probe_clip.res", "quelle.res")
    pack.flush()
    quit()
''')

    def lauf(*args):
        p = subprocess.run([GODOT, "--headless", *args], cwd=projekt,
                           env=dict(os.environ, XDG_DATA_HOME=str(root / "user")),
                           stdout=subprocess.PIPE, stderr=subprocess.STDOUT, encoding="utf-8", errors="replace", timeout=90)
        if p.returncode or "SCRIPT ERROR" in p.stdout:
            raise RuntimeError(p.stdout)
        return p.stdout

    (projekt / "marker.json").write_text('{"probe":42}')
    lauf("--import")
    pack_log = lauf("-s", "pack.gd")
    assert "PROBE_OS=" + plattform in pack_log, pack_log
    user = Path(next(z.removeprefix("PROBE_USER=") for z in pack_log.splitlines() if z.startswith("PROBE_USER=")))
    # Windows und macOS ignorieren XDG_DATA_HOME. Ausschließlich das einmalige Testprofil entfernen.
    if not user.is_absolute() or user.name != name_probe or user.is_symlink() or not user.is_dir():
        raise RuntimeError(f"Unerwartetes Godot-Profil {user}")
    cleanup.callback(shutil.rmtree, user)
    (projekt / "quelle.res").unlink()  # Nur der Download darf den Clip bereitstellen.
    subprocess.run([sys.executable, str(CI / "pck_pruefen.py"), str(projekt)], check=True)
    daten = (projekt / "probe.pck").read_bytes()
    (projekt / "probe.pck").unlink()
    sha = hashlib.sha256(daten).hexdigest()
    datei = "probe." + sha[:8] + ".pck"
    web = root / "web"
    ziel = web / plattform
    (ziel / "T1").mkdir(parents=True)
    (ziel / "T1" / datei).write_bytes(daten)
    man = dict(schema=1, format=1, godot="4.6.2", plattform=plattform, version="T1",
               min_build=120, max_build=125,
               pakete=[dict(name="probe", datei=datei, sha256=sha, groesse=len(daten))])
    schreiben(ziel / "T1/manifest.json", man)
    schreiben(ziel / "aktuell.json", dict(version="T1", manifest_v2="T1/manifest.json"))
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=web)) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            schreiben(projekt / "daten/inhalte_basis.json", {"basis": "http://127.0.0.1:%d" % server.server_port})

            def pruefen(build, vorher, nachher, basis=""):
                schreiben(projekt / "daten/inhalte_manifest_basis.json", {"build": build, "godot": "4.6.2", "version": basis})
                log = lauf("res://ci/inhalte_test.tscn", "--", "inhalte")
                for phase, stand in (("vorher", vorher), ("nachher", nachher)):
                    abstand = {"T0": 9, "T1": 13, "": 6}[stand]
                    clip = "abgespielt" if stand else "fehlt"
                    assert f"CLIP {phase}: {clip}" in log, log
                    assert f"HUD {phase}: {abstand}" in log, log
                    assert f"INHALTE {phase}: Version '{stand}'" in log, log
                assert ('INHALTE Marker-Inhalt: {"probe":42}' in log) == bool(nachher), log
                return log

            for sperre in ({"format": 2}, {"godot": "4.7.0"}, {"plattform": "ios"}):
                schreiben(ziel / "T1/manifest.json", {**man, **sperre})
                pruefen(120, "", "")
                assert not list(user.rglob("*.pck"))
            schreiben(ziel / "T1/manifest.json", man)
            pruefen(119, "", "")
            assert not list(user.rglob("*.pck"))
            # Feste Installationsgruppe über Prozessneustarts. Defekte Zeiger fail closed.
            teil = dict(version="T1", manifest_v3="T1/manifest.json", rollout=0)
            schreiben(ziel / "aktuell.json", teil)
            pruefen(120, "", "")
            gruppe, = user.rglob("gruppe.json")
            nr = json.loads(gruppe.read_text())
            assert 0 <= nr < 100
            for ungueltig in (-1, 101, 2.5, True, "100", None):
                schreiben(ziel / "aktuell.json", {**teil, "rollout": ungueltig})
                pruefen(120, "", "")
            schreiben(ziel / "aktuell.json", {**teil, "rollout": nr})
            pruefen(120, "", "")
            assert not list(user.rglob("*.pck"))
            schreiben(ziel / "aktuell.json", {**teil, "rollout": nr + 1})
            # Gleich große, beschädigte Lieferung darf weder aktiv werden noch im Cache bleiben.
            (ziel / "T1" / datei).write_bytes(daten[:-1] + bytes([daten[-1] ^ 1]))
            pruefen(120, "", "")
            assert not list(user.rglob("*.pck"))
            (ziel / "T1" / datei).write_bytes(daten)
            pruefen(120, "", "T1")
            assert json.loads(gruppe.read_text()) == nr
            pruefen(125, "T1", "T1")
            pruefen(126, "", "")
            schreiben(ziel / "aktuell.json", dict(version="T2", manifest_v2="fehlt.json"))
            pruefen(120, "T1", "T1")
            # T1 liegt vor dem mitgelieferten Stand T2. Ein alter Zeiger allein genügt nicht.
            schreiben(ziel / "aktuell.json", dict(version="T1", manifest_v2="T1/manifest.json"))
            pruefen(120, "", "", "T2")
            schreiben(ziel / "aktuell.json", dict(version="T1", manifest_v2="T1/manifest.json", rollback=True))
            pruefen(120, "", "T1", "T2")
            pruefen(120, "T1", "T1", "T2")
            schreiben(ziel / "aktuell.json", dict(version="T3", manifest_v2="fehlt.json"))
            pruefen(121, "", "", "T2")
            # Eigene T0-Datei und eigener HUD-Wert, um wirklich einen Inhaltswechsel zu messen.
            schreiben(projekt / "update.json", {"fenster": {"leistenabstand": 9}})
            lauf("-s", "pack.gd")
            (projekt / "quelle.res").unlink()
            (ziel / "T0").mkdir()
            alt = (projekt / "probe.pck").read_bytes()
            (projekt / "probe.pck").unlink()
            alt_sha = hashlib.sha256(alt).hexdigest()
            alt_datei = "probe." + alt_sha[:8] + ".pck"
            (ziel / "T0" / alt_datei).write_bytes(alt)
            alt_paket = dict(name="probe", datei=alt_datei, sha256=alt_sha, groesse=len(alt))
            schreiben(ziel / "T0/manifest.json", {**man, "version": "T0", "pakete": [alt_paket]})
            schreiben(ziel / "aktuell.json", dict(version="T0", manifest_v2="T0/manifest.json", rollback=True))
            pruefen(120, "T1", "T1", "T2")
            pruefen(120, "T0", "T0", "T2")
        finally:
            server.shutdown()
    # Neuer Prozess nach Schließen des Servers. Die App muss vollständig aus dem Cache starten.
    offline = pruefen(120, "T0", "T0", "T2")
    assert "Zeiger nicht erreichbar" in offline, offline
    print(plattform, "Offline-Start mit zurückgerolltem HUD und Animation geprüft")


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as temp, ExitStack() as cleanup:
        test(Path(temp), cleanup)
    print("Inhaltsupdate, Animationsclip, Wiederstart, Build-Grenzen und Rückfall erfolgreich")
