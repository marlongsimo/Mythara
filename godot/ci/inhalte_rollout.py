"""Lokale Freigabe geprüfter PCK-Bestände. Keine Cloud-Zugriffe, kein Paketbau."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import tempfile
import time

from inhalte_rollback import PLATTFORMEN, fordere, manifest_pruefen, paket_pruefen, version


def pfad(pl, v):
    return f"{v}/manifest.{pl}.{v}.json"


def lesen(ordner, pl, v, erwartet=None):
    datei = ordner / pfad(pl, version(v))
    fordere(not datei.is_symlink() and not datei.parent.is_symlink(), "Verknüpftes Manifest")
    roh = datei.read_bytes()
    sha = hashlib.sha256(roh).hexdigest()
    fordere(erwartet is None or sha == erwartet, "Manifest seit Staging verändert")
    m = json.loads(roh)
    manifest_pruefen(m, pl, v)
    for p in m["pakete"]:
        quelle = datei.parent / p["datei"]
        fordere(quelle.is_file() and not quelle.is_symlink(), "Paket fehlt oder ist verknüpft")
        paket_pruefen(p, quelle)
    return m, sha


def kopieren(von, nach, pl, v, sha=None):
    m, sha = lesen(von, pl, v, sha)
    nach.mkdir(parents=True, exist_ok=True)
    if not (nach / v).exists():
        with tempfile.TemporaryDirectory(dir=nach) as tmp:
            ziel = Path(tmp) / v
            ziel.mkdir()
            quelle = von / pfad(pl, v)
            shutil.copyfile(quelle, ziel / quelle.name)
            for p in m["pakete"]:
                shutil.copyfile(quelle.parent / p["datei"], ziel / p["datei"])
            lesen(Path(tmp), pl, v, sha)
            ziel.rename(nach / v)
    return lesen(nach, pl, v, sha)


def schreiben(datei, daten):
    with tempfile.TemporaryDirectory(dir=datei.parent) as tmp:
        neu = Path(tmp) / datei.name
        neu.write_text(json.dumps(daten, sort_keys=True))
        os.replace(neu, datei)


def zeiger(m, anteil=100, rollback=False):
    v = m["version"]
    feld = "manifest_v3" if anteil < 100 else (
        "manifest_v2" if rollback or m.get("min_build") or m.get("max_build") else "manifest")
    z = {"version": v, feld: pfad(m["plattform"], v), "pflicht": m.get("pflicht", False)}
    if rollback:
        z["rollback"] = True
    else:
        z["rollout"] = anteil
    return z


def zahl(n, maximum):
    return type(n) is int and 0 <= n <= maximum


def bewerten(d, pl, v, anteil, seit):
    jetzt = int(time.time())
    fordere(d.get("plattform") == pl and d.get("version") == v and
            zahl(d.get("rollout"), 100) and d["rollout"] == anteil, "Messung für falsche Stufe")
    fordere(zahl(d.get("zeit"), jetzt) and d["zeit"] >= max(seit, jetzt - 900),
            "Messung vor Stufenbeginn, veraltet oder aus der Zukunft")
    n = d.get("starts")
    if d.get("quelle") == "client":
        fordere(zahl(n, 2**63 - 1) and zahl(d.get("fehler"), n) and d.get("abstuerze") is None,
                "Ungültige Clientmessung")
        # Freiwillige, unbestätigte Meldungen sind nur ein Warnsignal.
        return "warnung" if n >= 100 and 100*d["fehler"] >= 5*n else "abwarten"
    fordere(zahl(n, 2**63 - 1) and all(zahl(d.get(k), n) for k in ("fehler", "abstuerze")),
            "Ungültige Zählwerte")
    if n < 100:
        return "abwarten"
    return "rollback" if 100*d["fehler"] >= 5*n or 100*d["abstuerze"] >= 2*n else "gesund"


def ausfuehren(root, pl, v, aktion, quelle=None, rollout=None, messung=None):
    fordere(pl in PLATTFORMEN, "Unbekannte Plattform")
    version(v)
    live = root / "live" / pl
    stage = root / "staging" / pl
    aktuell = live / "aktuell.json"
    plan = root / f"plan.{pl}.json"
    lock = root / f".sperre.{pl}"
    lock.mkdir()
    try:
        bisher = json.loads(aktuell.read_bytes())
        if aktion == "stage":
            fordere(quelle is not None and rollout is None and messung is None, "Nur --quelle angeben")
            alt = version(bisher["version"])
            fordere(v[:14] > alt[:14] and bisher.get("rollout", 100) == 100 and
                    bisher.get("manifest_v2", bisher.get("manifest")) == pfad(pl, alt),
                    "Vollständig freigegebener Vorgänger und neuere Version benötigt")
            basis, basis_sha = lesen(live, pl, alt)
            m, sha = kopieren(quelle / pl, stage, pl, v)
            # Der Rückfall muss für jeden Build der neuen Stufe zulässig sein.
            fordere(basis.get("min_build", 0) <= m.get("min_build", 0) and
                    (not basis.get("max_build") or 0 < m.get("max_build", 0) <= basis["max_build"]),
                    "Vorgänger deckt die neuen Build-Grenzen nicht ab")
            schreiben(stage / "aktuell.json", zeiger(m))
            schreiben(plan, dict(version=v, sha=sha, vorher=bisher, basis_sha=basis_sha))
            return "Staging geprüft"

        stand = json.loads(plan.read_bytes())
        fordere(stand["version"] == v, "Falsche Staging-Version")
        alt = version(stand["vorher"]["version"])
        if aktion == "promote":
            fordere(zahl(rollout, 100) and quelle is None and messung is None, "Nur --rollout 0..100 angeben")
            fordere(bisher == stand["vorher"], "Live-Stand geändert oder bereits freigegeben")
            lesen(live, pl, alt, stand["basis_sha"])
            m, _ = kopieren(stage, live, pl, v, stand["sha"])
            fordere(json.loads((stage / "aktuell.json").read_bytes()) == zeiger(m), "Staging-Zeiger geändert")
        else:
            fordere(aktion == "check" and quelle is None and messung is not None, "--messung fehlt")
            anteil = bisher.get("rollout")
            fordere(bisher["version"] == v and zahl(anteil, 100), "Falscher Live-Stand")
            daten = json.loads(messung.read_bytes())
            status = bewerten(daten, pl, v, anteil, int(aktuell.stat().st_mtime))
            if daten.get("quelle") == "client":
                return status
            if status == "rollback":
                basis, _ = lesen(live, pl, alt, stand["basis_sha"])
                schreiben(aktuell, zeiger(basis, rollback=True))
                plan.unlink()  # Weitere Freigabe erfordert erneutes Staging.
                return "Rollback auf " + alt
            # Bei 0 % gibt es noch keine Teilnehmer und damit keine Mindeststichprobe.
            if (status == "abwarten" and anteil > 0) or rollout is None:
                return status
            fordere(zahl(rollout, 100) and rollout > anteil, "Nur größere Stufen bis 100 möglich")
            m, _ = lesen(live, pl, v, stand["sha"])
            fordere(bisher == zeiger(m, anteil), "Live-Zeiger unerwartet verändert")
            lesen(live, pl, alt, stand["basis_sha"])
        schreiben(aktuell, zeiger(m, rollout))
        return f"{v} für {rollout} % freigegeben"
    finally:
        lock.rmdir()


if __name__ == "__main__":
    a = argparse.ArgumentParser(description=__doc__)
    a.add_argument("aktion", choices=["stage", "promote", "check"])
    a.add_argument("--root", type=Path, required=True)
    a.add_argument("--plattform", choices=PLATTFORMEN, required=True)
    a.add_argument("--version", required=True)
    a.add_argument("--quelle", type=Path)
    a.add_argument("--rollout", type=int)
    a.add_argument("--messung", type=Path)
    o = a.parse_args()
    print(ausfuehren(o.root, o.plattform, o.version, o.aktion, o.quelle, o.rollout, o.messung))
