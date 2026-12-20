"""Ein Zusatzpaket für den verifizierten TestFlight-Basisstand. Keine App und kein Live-Zeiger."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
import hashlib
import json
import os
import re
from pathlib import Path
import sys

import pckwerk
from inhalte_rollback import R2, fordere, manifest_pruefen, paket_pruefen, paketbasis, version

ALT = "20261219234945-d4556ceb"
BASIS = "godot/admin-test/ios/"
ORDNER = Path(__file__).resolve().parents[1]
OBJEKTE = ("morvath", "schutzmagie", "schutzfernkampf", "schutznahkampf")
ARTEN = sorted({p.stem.removeprefix("boss126_") for p in
                (ORDNER.parent / "img/figuren-echt3d").glob("boss126_*.glb")}
               - set(OBJEKTE) - {"knochenschleuderer"})
fordere(len(ARTEN) == 16, "15 Bosse und Kuh erwartet")
META = "daten/welt/gegner.json"
FX = "netz/effekte.json"


def lesen(r2, ziel):
    fordere(paketbasis("ios") == BASIS, "Nur TestFlight")
    etag = r2.lesen(BASIS + "aktuell.json", ziel)
    z = json.loads(ziel.read_bytes())
    rel = f"{ALT}/manifest.ios.{ALT}.json"
    fordere(z["version"] == ALT and rel in (z.get("manifest"), z.get("manifest_v2")), "Stand geändert")
    r2.lesen(BASIS + rel, ziel)
    m = json.loads(ziel.read_bytes())
    manifest_pruefen(m, "ios", ALT)
    fordere(len(m["pakete"]) == 51 and m["pakete"][-1]["name"] == "gegnerprobe"
            and m["min_build"] == m["max_build"] == 126, "Unerwartete Basis")
    return etag, m


def vorbereiten():
    r2 = R2()
    etag, m = lesen(r2, Path("basis.json"))
    p = m["pakete"][-1]
    fordere(p["sha256"] == "4a3a417a00372543a0c5b67a5f75d1905145844e6a6663340f6979d1eede8c09", "Basis-Paket")
    ziel = Path("client.pck")
    r2.lesen(BASIS + ALT + "/" + p["datei"], ziel)
    paket_pruefen(p, ziel)
    daten = {e["pfad"].removeprefix("res://"): e["daten"] for e in pckwerk.lesen(ziel)["eintraege"]}
    paket = pckwerk.lesen("modelle.pck")
    for e in paket["eintraege"]:
        name = e["pfad"].removeprefix("res://")
        if name in {f"effekte/boss126_{art}.tscn.remap" for art in OBJEKTE} or re.fullmatch(
                r"\.godot/exported/-?\d+/export-[a-f0-9]+-boss126_(morvath|schutzmagie|schutznahkampf|schutzfernkampf)\.scn", name):
            continue
        fordere(name.startswith((".godot/imported/boss126_", "modelle/figuren/boss126_"))
                and name.endswith((".ctex", ".scn", ".import")), "Unerwartete Ressource " + name)
    # Nur die Darstellungen und ihre Rezepte in den echten Basisdaten ersetzen.
    for pfad in (META, FX):
        alt = json.loads(daten[pfad])
        neu = json.loads((ORDNER / pfad).read_bytes())
        if pfad == META:
            for art in ARTEN:
                typ = alt["typen"][art]
                for k in ("sicht", "variante", "teile", "lauf", "ruhe", "v2", "aus"):
                    typ.pop(k, None)
                for k in ("pfad", "basis", "angriff", "angriff_dauer", "kontakt"):
                    typ[k] = neu["typen"][art][k]
                for k in ("ruhe", "lauf"):
                    if k in neu["typen"][art]:
                        typ[k] = neu["typen"][art][k]
                fordere(typ["pfad"] == f"res://modelle/figuren/boss126_{art}.glb", "Modellpfad")
        else:
            for name in ("morvath_probe", "schutzmagie", "schutzfernkampf", "schutznahkampf",
                         "wechsel_stab", "wechsel_bogen", "wechsel_speer"):
                fordere(name not in alt["ereignis"], "Effekt bereits vorhanden")
                alt["ereignis"][name] = neu["ereignis"][name]
        paket["eintraege"].append({"pfad": pfad, "daten": json.dumps(alt, ensure_ascii=False,
            separators=(",", ":")).encode(), "md5": b"", "flags": 0})
    pckwerk.schreiben("probe.pck", paket, paket["eintraege"])
    Path("etag").write_text(etag)
    paket_pruefen(eintrag(), Path("probe.pck"))
    print("Probe vorbereitet", eintrag())


def eintrag():
    datei = Path("probe.pck")
    sha = hashlib.sha256(datei.read_bytes()).hexdigest()
    return dict(name="bossprobe", text="15 Bosse, Kuh und Morvath-Vorschau",
                datei=f"bossprobe.{sha[:8]}.pck", sha256=sha, groesse=datei.stat().st_size)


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
        if p["name"] == "bossprobe":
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
    print("52 Pakete geprüft, nur ein neues Zusatzpaket für 126", neu, flush=True)
    f.write_text(json.dumps(z))
    r2.ersetzen(BASIS + "aktuell.json", f, etag)
    r2.lesen(BASIS + "aktuell.json", f)
    fordere(json.loads(f.read_bytes()) == z, "Zeiger nicht bestätigt")


if __name__ == "__main__":
    fordere(os.environ["GITHUB_REF"] == "refs/heads/codex/riftmere-stufen-1-6", "Testzweig erforderlich")
    {"vorbereiten": vorbereiten, "aktivieren": aktivieren}[sys.argv[1]]()
