"""Ein Zusatzpaket für den verifizierten TestFlight-Basisstand. Keine App und kein Live-Zeiger."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import sys

import pckwerk
from inhalte_rollback import R2, fordere, manifest_pruefen, paket_pruefen, paketbasis, version

ALT = "20261220071251-e989b93e"
BASIS = "godot/admin-test/ios/"
ORDNER = Path(__file__).resolve().parents[1]
ARTEN = ("federmutter_bogen", "federmutter_speer")
META = "daten/welt/gegner.json"
INFO = "netz/gegner_info.json"
STUFEN = "daten/welt/gegnerstufen.json"


def lesen(r2, ziel):
    fordere(paketbasis("ios") == BASIS, "Nur TestFlight")
    etag = r2.lesen(BASIS + "aktuell.json", ziel)
    z = json.loads(ziel.read_bytes())
    rel = f"{ALT}/manifest.ios.{ALT}.json"
    fordere(z["version"] == ALT and rel in (z.get("manifest"), z.get("manifest_v2")), "Stand geändert")
    r2.lesen(BASIS + rel, ziel)
    m = json.loads(ziel.read_bytes())
    manifest_pruefen(m, "ios", ALT)
    fordere(len(m["pakete"]) == 52 and [p["name"] for p in m["pakete"][-2:]] == ["gegnerprobe", "bossprobe"]
            and m["min_build"] == m["max_build"] == 126, "Unerwartete Basis")
    return etag, m


def vorbereiten():
    r2 = R2()
    etag, m = lesen(r2, Path("basis.json"))
    paket = pckwerk.lesen("modelle.pck")
    for e in paket["eintraege"]:
        name = e["pfad"].removeprefix("res://")
        fordere(name.startswith((".godot/imported/ravena126_", "modelle/figuren/ravena126_"))
                and name.endswith((".ctex", ".scn", ".import")), "Unerwartete Ressource " + name)
    daten = {}
    for name in ("client_daten", "gegnerprobe", "bossprobe"):
        p = next(p for p in m["pakete"] if p["name"] == name)
        ziel = Path(name + ".pck")
        r2.lesen(BASIS + ALT + "/" + p["datei"], ziel)
        paket_pruefen(p, ziel)
        for e in pckwerk.lesen(ziel)["eintraege"]:
            pfad = e["pfad"].removeprefix("res://")
            if pfad in (META, INFO, STUFEN):
                daten[pfad] = json.loads(e["daten"])
    neu = json.loads((ORDNER / META).read_bytes())["typen"]
    for pfad in (META, INFO, STUFEN):
        alt = daten[pfad]
        typen = alt["typen"] if pfad == META else alt
        for art in ARTEN:
            fordere(art not in typen, "Variante bereits vorhanden")
            if pfad == META:
                typ = typen[art] = typen["federmutter"].copy()
                for k in ("pfad", "angriff", "angriff_dauer", "kontakt"):
                    typ[k] = neu[art][k]
                fordere(typ["pfad"] == f"res://modelle/figuren/ravena126_{art}.glb", "Modellpfad")
            elif pfad == INFO:
                typen[art] = dict(typen["federmutter"], takt=2 if art.endswith("_bogen") else 2.5)
            else:
                typen[art] = typen["federmutter"]
        for art in ("federmutter", *ARTEN):
            typen[art + "_wechsel"] = typen[art]
        paket["eintraege"].append({"pfad": pfad, "daten": json.dumps(alt, ensure_ascii=False,
            separators=(",", ":")).encode(), "md5": b"", "flags": 0})
    pckwerk.schreiben("probe.pck", paket, paket["eintraege"])
    Path("etag").write_text(etag)
    paket_pruefen(eintrag(), Path("probe.pck"))
    print("Probe vorbereitet", eintrag())


def eintrag():
    datei = Path("probe.pck")
    sha = hashlib.sha256(datei.read_bytes()).hexdigest()
    return dict(name="ravena", text="Ravenas Waffenhaltungen",
                datei=f"ravena.{sha[:8]}.pck", sha256=sha, groesse=datei.stat().st_size)


def aktivieren():
    r2 = R2()
    etag, m = lesen(r2, Path("kontrolle.json"))
    fordere(etag == Path("etag").read_text() and m == json.loads(Path("basis.json").read_bytes()),
            "Basis während Prüfung geändert")
    jetzt = datetime.now(timezone.utc)
    neu = version(jetzt.strftime("%Y%m%d%H%M%S") + "-" + os.environ["GITHUB_SHA"][:8])
    fordere(neu > ALT, "Versionsfolge")
    rel = f"{neu}/manifest.ios.{neu}.json"
    def put(key, datei, typ):
        r2.aufruf("put-object", BASIS + key, "--body", str(datei), "--if-none-match", "*",
                  "--cache-control", "public, max-age=31536000, immutable", "--content-type", typ)
    def paket(p):
        key = neu + "/" + p["datei"]
        if p["name"] == "ravena":
            put(key, "probe.pck", "application/octet-stream")
        else:
            src = os.environ["R2_BUCKET"] + "/" + BASIS + ALT + "/" + p["datei"]
            r2.aufruf("copy-object", BASIS + key, "--copy-source", src)
        datei = Path(p["datei"])
        r2.lesen(BASIS + key, datei)
        paket_pruefen(p, datei)
    m.update(version=neu, min_build=126, max_build=126, erzeugt=jetzt.isoformat(), pflicht=False)
    m["pakete"].append(eintrag())
    manifest_pruefen(m, "ios", neu)
    with ThreadPoolExecutor(max_workers=5) as pool:
        list(pool.map(paket, m["pakete"]))
    f = Path("manifest.json")
    f.write_text(json.dumps(m))
    put(rel, f, "application/json")
    r2.lesen(BASIS + rel, f)
    fordere(json.loads(f.read_bytes()) == m, "Manifest nicht bestätigt")
    z = dict(version=neu, manifest_v2=rel)
    print("53 Pakete geprüft, nur ein neues Zusatzpaket für 126", neu, flush=True)
    f.write_text(json.dumps(z))
    r2.ersetzen(BASIS + "aktuell.json", f, etag)
    r2.lesen(BASIS + "aktuell.json", f)
    fordere(json.loads(f.read_bytes()) == z, "Zeiger nicht bestätigt")


if __name__ == "__main__":
    fordere(os.environ["GITHUB_REF"] == "refs/heads/codex/riftmere-stufen-1-6", "Testzweig erforderlich")
    {"vorbereiten": vorbereiten, "aktivieren": aktivieren}[sys.argv[1]]()
