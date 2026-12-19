"""Prüft eine frühere R2-Version. Nur mit --freigabe <Prüfwert> aus dem Trockenlauf schreiben.
Der Prüfwert bindet die Freigabe an Plattform, bisherigen Zeiger und exakte Manifestbytes.
Nur unveränderliche Versionsordner aus der bestehenden Veröffentlichung verwenden.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile

import pckwerk

PLATTFORMEN = ("ios", "android", "windows", "macos")
REGELN = json.loads(Path(__file__).with_name("pakete.json").read_text())


def fordere(ok, grund):
    if not ok:
        raise ValueError(grund)


def paketbasis(pl):
    kanal = os.environ.get("RIFTMERE_KANAL", "standard")
    fordere(kanal in ("admin-test", "standard"), "Unbekannter Paketkanal")
    fordere(pl in PLATTFORMEN, "Unbekannte Plattform")
    if kanal == "admin-test":
        fordere(pl == "ios", "TestFlight-Kanal nur für iOS")
        return "godot/admin-test/ios/"
    return f"godot/{pl}/"


class R2:
    def __init__(self):
        konto = os.environ["R2_ACCOUNT_ID"]
        fordere(re.fullmatch("[a-f0-9]{32}", konto), "R2-Konto ungültig")
        self.optionen = ["--endpoint-url", f"https://{konto}.r2.cloudflarestorage.com",
                         "--bucket", os.environ["R2_BUCKET"], "--output", "json", "--no-cli-pager"]

    def aufruf(self, aktion, key, *args):
        return json.loads(subprocess.check_output(
            ["aws", "s3api", aktion, *self.optionen, "--key", key, *args]))

    def lesen(self, key, pfad):
        return self.aufruf("get-object", key, str(pfad))["ETag"]

    def ersetzen(self, key, pfad, etag):
        # Bei konkurrierendem Upload oder fehlendem If-Match-Support hart abbrechen.
        self.aufruf("put-object", key, "--body", str(pfad), "--if-match", etag,
                    "--cache-control", "no-store", "--content-type", "application/json")


def version(v):
    fordere(isinstance(v, str) and re.fullmatch(r"[0-9]{14}(?:-[a-f0-9]{7,40})?", v),
            "Ungültige Versionskennung")
    return v


def manifest_pruefen(m, pl, ziel):
    fordere(isinstance(m, dict) and m.get("version") == ziel and m.get("plattform") == pl,
            "Zielversion oder Plattform falsch")
    fordere(m.get("godot") == REGELN["godot"], "Unpassende Godot-Version")
    for feld, standard in (("schema", 1), ("format", 1), ("min_build", 0), ("max_build", 0)):
        wert = m.get(feld, standard)
        fordere(type(wert) is int and 0 <= wert <= 2147483647, "Ungültig: " + feld)
        if standard == 1:
            fordere(wert == 1, "Unbekannt: " + feld)
    oben = m.get("max_build", 0)
    fordere(not oben or oben >= m.get("min_build", 0), "Vertauschte Build-Grenzen")
    fordere(type(m.get("pflicht", False)) is bool, "Ungültiges Pflichtfeld")
    fordere(isinstance(m.get("pakete"), list) and m["pakete"], "Leere Paketliste")
    namen = set()
    for p in m["pakete"]:
        fordere(isinstance(p, dict), "Paket ungültig")
        name, sha = p.get("name"), p.get("sha256")
        fordere(isinstance(name, str) and re.fullmatch("[a-zA-Z0-9_-]+", name)
                and name not in namen, "Paketname ungültig oder doppelt")
        namen.add(name)
        fordere(isinstance(sha, str) and re.fullmatch("[a-f0-9]{64}", sha)
                and p.get("datei") == f"{name}.{sha[:8]}.pck", "Dateiname oder SHA-256 falsch")
        fordere(type(p.get("groesse")) is int and p["groesse"] > 0, "Ungültige Paketgröße")


def paket_pruefen(p, pfad):
    fordere(pfad.stat().st_size == p["groesse"], "Falsche Größe " + p["name"])
    with pfad.open("rb") as f:
        fordere(hashlib.file_digest(f, "sha256").hexdigest() == p["sha256"], "SHA-256 falsch " + p["name"])
    pack = pckwerk.lesen(pfad)
    fordere(pack["eintraege"] and ".".join(map(str, pack["version"])) == REGELN["godot"],
            "Leeres oder inkompatibles PCK")
    for e in pack["eintraege"]:
        name = e["pfad"].removeprefix("res://")
        fordere(not pckwerk.verboten(name, REGELN["verboten"]) and not name.startswith("/")
                and ":" not in name and "\\" not in name and ".." not in name.split("/"),
                "Verbotener Eintrag in " + p["name"])


def rollback(r2, pl, ziel, freigabe=None, erhoehen=None):
    fordere(pl in PLATTFORMEN, "Unbekannte Plattform")
    monitor = ziel == "aktuell"
    if erhoehen is not None:
        fordere(not monitor and type(erhoehen) is int and 1 <= erhoehen <= 100, "Exakte Version und Prozentwert 1..100 angeben")
    if monitor:
        fordere(freigabe is None, "Die Prüfung des aktuellen Standes ist nur lesend")
    else:
        version(ziel)
    basis = paketbasis(pl)
    key = basis + "aktuell.json"
    with tempfile.TemporaryDirectory() as tmp:
        datei = Path(tmp) / "daten"
        etag = r2.lesen(key, datei)
        fordere(isinstance(etag, str) and etag and etag != "*", "Zeiger ohne gültiges ETag")
        zeiger = json.loads(datei.read_bytes())
        alt = version(zeiger["version"])
        if erhoehen is not None:
            anteil = zeiger.get("rollout")
            fordere(alt == ziel and type(anteil) is int and 0 <= anteil < erhoehen
                    and zeiger.get("manifest_v3") == f"{ziel}/manifest.{pl}.{ziel}.json"
                    and not any(k in zeiger for k in ("manifest", "manifest_v2", "rollback")),
                    "Erhöhung nur aus einer passenden laufenden Teilfreigabe möglich")
            print(f"Teilfreigabe {anteil} % → {erhoehen} %")
        elif monitor:
            ziel = alt
        else:
            fordere(ziel[:14] < alt[:14], "Ziel muss älter sein als der aktuelle Stand")
        rel = f"{ziel}/manifest.{pl}.{ziel}.json"
        if monitor:
            anteil = zeiger.get("rollout", 100)
            fordere(type(anteil) is int and 0 <= anteil <= 100, "Ungültiger Anteil")
            felder = [f for f in ("manifest", "manifest_v2", "manifest_v3") if f in zeiger]
            fordere(len(felder) == 1 and zeiger[felder[0]] == rel, "Falscher Manifestpfad")
            fordere((anteil < 100) == (felder[0] == "manifest_v3"), "Falsches Format für Teilfreigabe")
            if "rollback" in zeiger:
                fordere(zeiger["rollback"] is True and felder[0] == "manifest_v2", "Ungültiger Rückfall")
        r2.lesen(basis + rel, datei)
        roh = datei.read_bytes()
        m = json.loads(roh)
        manifest_pruefen(m, pl, ziel)
        token = hashlib.sha256((key + "|" + etag + "|").encode() + roh).hexdigest()
        if erhoehen is not None:
            token = hashlib.sha256(f"erhoehen|{erhoehen}|{token}".encode()).hexdigest()
        if freigabe is not None:
            fordere(freigabe == token, "Freigabe passt nicht mehr, Trockenlauf wiederholen")
        for p in m["pakete"]:
            r2.lesen(basis + ziel + "/" + p["datei"], datei)
            paket_pruefen(p, datei)
        print(f"{pl}: {alt} → {ziel}, {len(m['pakete'])} Pakete geprüft, "
              f"Build-Grenzen {m.get('min_build', 0)} / {m.get('max_build', 0)} (0 offen), "
              f"Pflicht {m.get('pflicht', False)}")
        if monitor:
            fordere(r2.lesen(key, datei) == etag, "Zeiger während Prüfung geändert")
            print("Vorhandene Pakete des aktuellen Standes vollständig geprüft")
            return
        if freigabe is None:
            print("Trockenlauf. Prüfwert zur Freigabe:", token)
            return token
        # Bei einem geänderten Manifest die Freigabe verwerfen, bevor der Zeiger wechselt.
        r2.lesen(basis + rel, datei)
        fordere(datei.read_bytes() == roh, "Zielmanifest wurde während der Prüfung verändert")
        # Alte Apps ignorieren manifest_v2. Bestehende Pakete und Manifeste nie verändern.
        neu = dict(version=ziel, manifest_v2=rel, rollback=True, pflicht=m.get("pflicht", False))
        if erhoehen is not None:
            feld = "manifest_v3" if erhoehen < 100 else ("manifest_v2" if m.get("min_build") or m.get("max_build") else "manifest")
            neu = {"version": ziel, feld: rel, "rollout": erhoehen, "pflicht": m.get("pflicht", False)}
        datei.write_text(json.dumps(neu))
        r2.ersetzen(key, datei, etag)
        print("Zeiger ersetzt:", key)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--plattform", choices=PLATTFORMEN, required=True)
    parser.add_argument("--ziel", required=True)
    parser.add_argument("--freigabe", help="Prüfwert aus Trockenlauf, aktiviert Schreiben")
    parser.add_argument("--erhoehen", type=int, help="Bestehende Teilfreigabe auf diesen Prozentwert erhöhen")
    args = parser.parse_args()
    rollback(R2(), args.plattform, args.ziel, args.freigabe, args.erhoehen)
