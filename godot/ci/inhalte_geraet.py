"""Startet eine installierte Test-App neu und kontrolliert Update-Cache und Prüfsummen."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess
import tempfile
import time

from inhalte_rollback import fordere, manifest_pruefen, version


def pruefen(o):
    fordere(re.fullmatch(r"[a-zA-Z0-9_]+(?:[.][a-zA-Z0-9_]+)+", o.app), "Ungültige App-ID")
    basis = json.loads(o.basis.read_bytes())
    fordere(basis.get("plattform") == o.plattform, "Basis für falsche Plattform")
    build = basis.get("build")
    fordere(type(build) is int and build > 0, "Basismanifest aus genau diesem App-Build benötigt")
    erwartet = version(o.version)
    basis_sha = {p["name"]: p["sha256"] for p in basis["pakete"]}
    android = o.plattform == "android"
    adb = ["adb", "-s", o.geraet]
    ios = ["xcrun", "devicectl", "device"]
    with tempfile.TemporaryDirectory() as tmp:
        def holen(name):
            ziel = Path(tmp) / name
            ziel.unlink(missing_ok=True)
            if android:
                with ziel.open("wb") as f:
                    subprocess.run([*adb, "exec-out", "run-as", o.app, "cat", "files/inhalte/" + name],
                                   stdout=f, timeout=120, check=True)
            else:
                subprocess.run([*ios, "copy", "from", "--device", o.geraet, "--domain-type",
                                "appDataContainer", "--domain-identifier", o.app, "--source",
                                "Documents/inhalte/" + name, "--destination", str(ziel)],
                               stdout=subprocess.DEVNULL, timeout=120, check=True)
            return ziel

        def phase():
            try:
                return holen("phase.txt").read_bytes()
            except (subprocess.CalledProcessError, FileNotFoundError):
                return b""

        vorher = phase()
        if android:
            subprocess.run([*adb, "shell", "am", "start", "-S", "-W", "-a", "android.intent.action.MAIN",
                            "-c", "android.intent.category.LAUNCHER", "-p", o.app], check=True, timeout=60)
        else:
            subprocess.run([*ios, "process", "launch", "--device", o.geraet,
                            "--terminate-existing", o.app], check=True, timeout=60)
        ende = time.monotonic() + o.timeout
        while time.monotonic() < ende:
            time.sleep(2)
            aktuell = phase()
            if aktuell != vorher and aktuell.startswith(b"ende "):
                break
        else:
            raise RuntimeError("Kein neuer abgeschlossener Update-Lauf. Zugriff und Ladeabfrage prüfen.")
        stand = json.loads(holen("stand-v1.json").read_bytes())
        manifest_pruefen(stand, o.plattform, erwartet)
        fordere(stand.get("min_build", 0) <= build <= (stand.get("max_build") or 2147483647),
                "Stand passt nicht zum Build")
        if o.rollback or "_rollback_basis" in stand:
            fordere(stand.get("_rollback_basis") == basis["version"] and stand.get("_rollback_build") == build,
                    "Rückkehr nicht für diese App gespeichert")
        else:
            fordere(erwartet[:14] >= version(basis["version"])[:14], "Cache älter als Basis")
        neu = 0
        for p in stand["pakete"]:
            if basis_sha.get(p["name"]) == p["sha256"]:
                continue
            datei = holen(p["datei"])
            with datei.open("rb") as f:
                fordere(datei.stat().st_size == p["groesse"] and hashlib.file_digest(f, "sha256").hexdigest()
                        == p["sha256"], "Defekter Gerätespeicher für " + p["name"])
            datei.unlink()
            neu += 1
        print(o.plattform, "Build", build, "Cache", erwartet, "geprüfte Zusatzpakete", neu)


if __name__ == "__main__":
    a = argparse.ArgumentParser(description=__doc__)
    a.add_argument("plattform", choices=["android", "ios"])
    a.add_argument("--geraet", required=True, help="Seriennummer oder Geräte-ID")
    a.add_argument("--app", default="de.riftmere.app")
    a.add_argument("--basis", type=Path, required=True, help="inhalte_manifest_basis.json des installierten Builds")
    a.add_argument("--version", required=True, help="Erwarteter gespeicherter Stand")
    a.add_argument("--rollback", action="store_true", help="Zusätzlich Rückkehrmarker verlangen")
    a.add_argument("--timeout", type=int, default=300)
    pruefen(a.parse_args())
