"""Laufende Überwachung. Nur explizit freigegebene Rückkehr bei bestätigten Betriebsdaten."""
import argparse
import json
from pathlib import Path
import tempfile
import time
from inhalte_rollout import bewerten, pfad, zahl
from inhalte_rollback import paketbasis, R2, PLATTFORMEN, fordere, rollback, version, manifest_pruefen


def status(ordner):
    liste = []
    for pl in PLATTFORMEN:
        if not ordner or not (ordner / (pl + ".json")).is_file():
            continue
        try:
            d = json.loads((ordner / (pl + ".json")).read_bytes())
            fordere(isinstance(d, dict), "Messobjekt erwartet")
            wert = bewerten(d, pl, version(d["version"]), d["rollout"], 0)
            eintrag = {k: d[k] for k in ("plattform", "version", "rollout", "starts", "fehler", "zeit")}
            eintrag["status"] = wert
        except (ValueError, KeyError, TypeError, OSError):
            eintrag = dict(plattform=pl, version="–", rollout="–", starts="–", fehler="–", zeit="–",
                           status="veraltet oder ungültig")
        liste.append(eintrag)
    return liste


def pruefe(plan, messung, r2=None):
    pl, v, anteil = plan["plattform"], version(plan["version"]), plan["rollout"]
    fordere(pl in PLATTFORMEN and zahl(anteil, 100) and anteil > 0, "Ungültige Stufe")
    seit = plan["seit"]
    fordere(zahl(seit, int(time.time())) and seit > 0, "Stufenbeginn fehlt")
    entscheidung = bewerten(messung, pl, v, anteil, seit)
    if entscheidung != "rollback":
        return entscheidung
    if not plan.get("freigabe"):
        return "warnung"
    # Der öffentliche Collector kann keine bestätigten Absturzzahlen liefern.
    fordere(messung.get("quelle") == "betrieb", "Bestätigte Betriebsdaten erforderlich")
    ziel = version(plan["ziel"])
    basis = paketbasis(pl)
    with tempfile.TemporaryDirectory() as tmp:
        datei = Path(tmp) / "stand"
        def hole(key):
            r2.lesen(basis + key, datei)
            return json.loads(datei.read_bytes())
        zeiger = hole("aktuell.json")
        feld = "manifest_v3" if anteil < 100 else ("manifest_v2" if "manifest_v2" in zeiger else "manifest")
        fordere(zeiger.get(feld) == pfad(pl, v) and sum(k in zeiger for k in ("manifest", "manifest_v2", "manifest_v3")) == 1,
                "Falscher Manifestverweis")
        fordere(zeiger["version"] == v and zeiger.get("rollout", 100) == anteil
                and not zeiger.get("rollback"), "Unerwarteter Live-Stand")
        jetzt, vorher = hole(pfad(pl, v)), hole(pfad(pl, ziel))
        manifest_pruefen(jetzt, pl, v)
        manifest_pruefen(vorher, pl, ziel)
        fordere(vorher.get("min_build", 0) <= jetzt.get("min_build", 0) and
                (not vorher.get("max_build") or 0 < jetzt.get("max_build", 0) <= vorher["max_build"]),
                "Früherer Stand deckt nicht alle Builds ab")
        # Die vorab erteilte Freigabe bindet Zeiger-ETag und Zielmanifest. Der
        # vorhandene Rücksetzpfad prüft alle Pakete und schreibt mit If-Match.
        rollback(r2, pl, ziel, plan["freigabe"])
    return "zurückgesetzt"


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--plan", type=Path, required=True)
    parser.add_argument("--messung", type=Path, required=True)
    parser.add_argument("--intervall", type=int, default=0, help="Sekunden, 0 für einmalige Prüfung")
    args = parser.parse_args()
    if args.intervall and args.intervall < 30:
        parser.error("Mindestens 30 Sekunden")
    plan = json.loads(args.plan.read_bytes())
    r2 = R2() if plan.get("freigabe") else None
    while True:
        daten = json.loads(args.messung.read_bytes())
        ergebnis = pruefe(plan, daten, r2)
        print(plan["plattform"], plan["version"], ergebnis, flush=True)
        if ergebnis == "zurückgesetzt" or not args.intervall:
            break
        time.sleep(args.intervall)
