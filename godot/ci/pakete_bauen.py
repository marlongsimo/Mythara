#!/usr/bin/env python3
"""Baut die nachladbaren Ressourcenpakete (.pck, OHNE Code) für EINE Plattform und das Manifest dazu.
Aufruf (aus godot/):  python3 ci/pakete_bauen.py --plattform ios|android|windows|macos|linux --godot <Pfad> --aus build/pakete [--version V] [--format 1] [--min-build N] [--max-build N] [--trocken]
- Teilt alle Dateien nach ci/pakete.json auf (erste passende Zeile gewinnt), schreibt für jedes Paket ein Export-Preset (Plattform-Texturformat!)
  in export_presets.cfg (nur in der CI erlaubt, die Datei wird überschrieben; lokal mit --lokal) und ruft Godot mit --export-pack auf.
- Benennt jedes Paket nach dem Inhalt (<name>.<sha8>.pck, nie wieder überschrieben) und schreibt manifest.<plattform>.<version>.json mit Version, Datei,
  Größe, SHA-256 und der Godot-Version (die App nimmt nur Pakete der eigenen Godot-Version).
- Ruft danach ci/pck_pruefen.py: ein Paket mit Code (.gd, Bibliotheken, Szenen mit Skripten) bricht den Lauf ab (Apple-Bedingung)."""
import argparse, datetime, fnmatch, hashlib, json, os, re, shutil, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pckwerk
from pathlib import Path

# R2-Lesezugang (nur CI): sofort aus der Umgebung nehmen und nur dem aws-Aufruf in vergleich_laden() mitgeben – Godot und alle Skripte, die dieses
# Programm startet, erben die Zugangsdaten so nicht.
_R2_ZUGANG = {k: os.environ.pop(k) for k in ("AWS_ACCESS_KEY_ID", "AWS_SECRET_ACCESS_KEY", "AWS_SESSION_TOKEN") if k in os.environ}

HIER = os.path.dirname(os.path.abspath(__file__))
GODOT_ORDNER = os.path.dirname(HIER)
AUSSCHLUSS_ORDNER = (".godot/", ".git/", "build/", "ci/", "export/", "webansicht/", "hud/test/", "netz/test/", "netz/werkzeug/", "haus/vorschau", "__pycache__/", "android/", "werkstatt/")
# Alle Pakete werden mit dem LINUX-Exporter gebaut (kein Android-SDK, kein Xcode, keine Signierung nötig): was sich je Zielplattform unterscheidet, ist nur das
# Texturformat – ios/android: ETC2/ASTC, windows/linux: S3TC/BPTC, macos: beides. (Der Exporter wählt die Variante nach diesen Schaltern.)
PLATTFORMEN = {
    "ios": ("Linux", "texture_format/s3tc_bptc=false\ntexture_format/etc2_astc=true\nbinary_format/architecture=\"x86_64\"\n"),
    "android": ("Linux", "texture_format/s3tc_bptc=false\ntexture_format/etc2_astc=true\nbinary_format/architecture=\"x86_64\"\n"),
    "windows": ("Linux", "texture_format/s3tc_bptc=true\ntexture_format/etc2_astc=false\nbinary_format/architecture=\"x86_64\"\n"),
    "macos": ("Linux", "texture_format/s3tc_bptc=true\ntexture_format/etc2_astc=true\nbinary_format/architecture=\"x86_64\"\n"),
    "linux": ("Linux", "texture_format/s3tc_bptc=true\ntexture_format/etc2_astc=false\nbinary_format/architecture=\"x86_64\"\n"),
}


def glob_regex(muster):
    r = ""
    i = 0
    while i < len(muster):
        c = muster[i]
        if muster[i:i + 3] == "**/":
            r += "(?:.*/)?"; i += 3; continue
        if muster[i:i + 2] == "**":
            r += ".*"; i += 2; continue
        if c == "[" and "]" in muster[i:]:
            j = muster.index("]", i)
            r += muster[i:j + 1]; i = j + 1; continue   # Zeichenklasse wie [a-e]
        r += "[^/]*" if c == "*" else ("[^/]" if c == "?" else re.escape(c))
        i += 1
    return re.compile("^" + r + "$")


def alle_dateien():
    aus = []
    for w, ordner, dateien in os.walk(GODOT_ORDNER):
        rel = os.path.relpath(w, GODOT_ORDNER).replace(os.sep, "/")
        rel = "" if rel == "." else rel + "/"
        ordner[:] = [o for o in ordner if not any((rel + o + "/").startswith(a) for a in AUSSCHLUSS_ORDNER)]
        for d in dateien:
            p = rel + d
            if d.endswith((".import", ".uid", ".md", ".py", ".sh", ".mjs", ".cfg", ".gd", ".tscn", ".gdshader", ".godot", ".pyc")) and not d.endswith(".bin") or d in ("project.godot", "export_presets.cfg", ".gitignore"):
                continue
            aus.append(p)
    return sorted(aus)


def effekte_pruefen(ordner=None):
    """Effekt-Szenen (Baustein „szene“, Nutzer 18.12.) dürfen keine Skripte haben (Apple-Regel 2.5.2). Der Export macht aus .tscn/.tres binäre
    .scn/.res, die pck_pruefen.py nicht lesen kann – darum hier die Quelle prüfen. Gibt die Funde zurück ([] = sauber)."""
    ordner = ordner or os.path.join(GODOT_ORDNER, "effekte")
    funde = []
    for wurzel, _, dateien in os.walk(ordner):
        for d in dateien:
            pfad = os.path.join(wurzel, d)
            rel = os.path.relpath(pfad, GODOT_ORDNER)
            if d.endswith((".gd", ".gdc", ".cs", ".gdextension")):
                funde.append(rel + " (Skript)")
            elif d.endswith((".tscn", ".tres")):
                t = open(pfad, encoding="utf8", errors="replace").read()
                if re.search(r'type="(GD)?Script"|^script\s*=|\.gd"', t, re.M):
                    funde.append(rel + " (Skript in der Szene)")
    return funde


def aufteilen(cfg):
    regeln = [(p, [glob_regex(m) for m in p["muster"]]) for p in cfg["pakete"]]
    zu = {p["name"]: [] for p in cfg["pakete"]}
    rest = []
    for f in alle_dateien():
        for p, rx in regeln:
            if any(r.match(f) for r in rx):
                zu[p["name"]].append(f)
                break
        else:
            rest.append(f)
    return zu, rest


def preset_text(nr, name, plattform, dateien, roh):
    pl, opt = PLATTFORMEN[plattform]
    ress = ["res://" + f for f in dateien if f.rsplit(".", 1)[-1].lower() not in roh]
    rohe = [f for f in dateien if f.rsplit(".", 1)[-1].lower() in roh]
    return ("[preset.%d]\n\nname=\"%s\"\nplatform=\"%s\"\nrunnable=false\nadvanced_options=false\ndedicated_server=false\ncustom_features=\"\"\nexport_filter=\"resources\"\n"
            "export_files=PackedStringArray(%s)\ninclude_filter=\"%s\"\nexclude_filter=\"\"\nexport_path=\"\"\npatches=PackedStringArray()\nencryption_include_filters=\"\"\nencryption_exclude_filters=\"\"\n"
            "seed=0\nencrypt_pck=false\nencrypt_directory=false\nscript_export_mode=0\n\n[preset.%d.options]\n\n%s\n") % (
        nr, name, pl, ", ".join('"%s"' % r for r in ress), ",".join(rohe), nr, opt)


def sha256(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()


# ── Abgleich mit dem veröffentlichten Stand (17.12.) ──
# Godot liest Modelle nicht bitgleich ein (zufällige Kennungen in .import und Szenen, Animationsdaten): ein neu gebautes Paket hat darum IMMER eine neue
# Prüfsumme, auch wenn sich nichts geändert hat – Build 116 sollte so 203 MB nachladen. Darum bekommt jedes Paket eine Quell-Prüfsumme („quelle“:
# Godot-Version, Plattform, je Datei Pfad + Inhalt + Import-Einstellungen). Hat ein veröffentlichtes Paket (aktueller Zeiger und die Build-Stände aus
# ci/pakete_vergleich.json) dieselbe Quell-Prüfsumme, wird seine Datei unverändert übernommen (gleicher Name, gleiche SHA-256): die App lädt es nicht neu.
# Ohne Netz oder Adresse (daten/inhalte_basis.json) wird einfach nichts übernommen.
def quelle(n, dateien, plattform, godot_v):
    h = hashlib.sha256(("%s|%s|%s\n" % (n, plattform, godot_v)).encode())
    for f in sorted(dateien):
        voll = os.path.join(GODOT_ORDNER, f)
        h.update(f.encode() + b"\0" + bytes.fromhex(sha256(voll)) if os.path.isfile(voll) else f.encode() + b"\0-")
        imp = voll + ".import"
        if os.path.isfile(imp):   # nur die Einstellungen (ohne uid/Pfade, die Godot zufällig bzw. selbst vergibt)
            t = open(imp, encoding="utf8", errors="replace").read()
            h.update(t[t.find("[params]"):].encode() if "[params]" in t else b"")
    return h.hexdigest()


def passt(m, plattform, v):
    return (isinstance(m, dict) and m.get("version") == v and m.get("plattform") == plattform
            and isinstance(m.get("pakete"), list) and all(isinstance(p, dict) for p in m["pakete"]))


def vergleich_laden(plattform):
    # Nur geprüfte Artefakte des eigenen CI-Zweigs. Kein R2-Schlüssel im Baujob.
    if os.environ.get("PAKET_CACHE"):
        ordner = Path(os.environ["PAKET_CACHE"]) / plattform
        try:
            v = json.loads((ordner / "aktuell.json").read_text())["version"]
            if not isinstance(v, str) or not re.fullmatch(r"[A-Za-z0-9_-]+", v):
                raise ValueError("Versionsname")
            m = json.loads((ordner / v / f"manifest.{plattform}.{v}.json").read_text())
            if not passt(m, plattform, v):
                raise ValueError("Manifest")
            return ("", lambda pfad: (ordner / pfad).read_bytes()), [m]
        except (OSError, KeyError, TypeError, ValueError):
            print("Kein passender lokaler Vergleichsstand")

    try:
        basis = json.load(open(os.path.join(GODOT_ORDNER, "daten", "inhalte_basis.json")))["basis"].rstrip("/")
    except Exception:
        return None, []
    import urllib.request
    def hole(url):
        with urllib.request.urlopen(url, timeout=30) as r:
            return r.read()
    # Die öffentliche Adresse des Buckets antwortet GitHub-Läufern mit 403 (Schutz davor). In der CI wird der veröffentlichte Stand darum über den
    # R2-S3-Zugang gelesen (nur lesend, aws s3 cp nach stdout; Zugangsdaten stehen nur in der Umgebung dieses Schritts, nie in Dateien oder Ausgabe).
    if os.environ.get("R2_BUCKET") and os.environ.get("R2_ACCOUNT_ID") and _R2_ZUGANG.get("AWS_ACCESS_KEY_ID"):
        ep = "https://%s.r2.cloudflarestorage.com" % os.environ["R2_ACCOUNT_ID"]
        zugang = _R2_ZUGANG
        def hole(url, _ep=ep, _b=os.environ["R2_BUCKET"], _w=basis.split("/godot")[0] + "/", _z=zugang):
            if not url.startswith(_w):
                raise ValueError("Adresse nicht unter der Inhalte-Basis")
            import time
            for versuch in range(7):   # einzelne Lesefehler (Code 1) kommen vor, dann kurz warten und noch einmal; ein fehlendes Objekt bleibt nach 7 Versuchen ein Fehler
                r = subprocess.run(["aws", "s3", "cp", "s3://%s/%s" % (_b, url[len(_w):]), "-", "--endpoint-url", _ep, "--only-show-errors"],
                                   capture_output=True, timeout=120, env=dict(os.environ, **_z))
                if r.returncode == 0:
                    return r.stdout
                time.sleep(5 * (versuch + 1))
            raise OSError("R2 lesen fehlgeschlagen (Code %d)" % r.returncode)   # keine Fehlertexte ausgeben
    wurzel = "%s/%s/" % (basis, plattform)
    versionen = []
    try:
        versionen += json.load(open(os.path.join(HIER, "pakete_vergleich.json"), encoding="utf8")).get(plattform, [])
    except Exception:
        pass
    try:
        versionen.append(json.loads(hole(wurzel + "aktuell.json"))["version"])
    except Exception as e:
        print("Vergleich: Zeiger nicht erreichbar (%s)" % e)
    refs = []
    for v in dict.fromkeys(x for x in versionen if isinstance(x, str) and re.fullmatch(r"[A-Za-z0-9_-]+", x)):
        try:
            m = json.loads(hole("%s%s/manifest.%s.%s.json" % (wurzel, v, plattform, v)))
            if not passt(m, plattform, v):
                continue
            refs.append(m)
            print("Vergleich mit Stand %s (%d Pakete)" % (v, len(m.get("pakete", []))))
        except Exception as e:
            print("Vergleich: Manifest %s nicht erreichbar (%s)" % (v, e))
    return (wurzel, hole), refs


def uebernehmen(n, q, aus, vergleich, refs):
    """Sucht ein veröffentlichtes Paket mit derselben Quell-Prüfsumme; legt dessen Datei nach aus/ und gibt (datei, sha256, groesse) zurück, sonst None."""
    if vergleich is None:
        return None
    wurzel, hole = vergleich
    for m in refs:
        for p in m.get("pakete", []):
            if p.get("name") != n or p.get("quelle") != q:
                continue
            if (not re.fullmatch(r"[a-f0-9]{64}", str(p.get("sha256", "")))
                    or p.get("datei") != "%s.%s.pck" % (n, p["sha256"][:8])
                    or not re.fullmatch(r"[A-Za-z0-9_-]+", str(m.get("version", "")))):
                continue
            ziel = os.path.join(aus, p["datei"])
            try:
                with open(ziel, "wb") as f:
                    f.write(hole("%s%s/%s" % (wurzel, m["version"], p["datei"])))
                if os.path.getsize(ziel) == p.get("groesse") and sha256(ziel) == p["sha256"]:
                    return p["datei"], p["sha256"], os.path.getsize(ziel)
            except Exception as e:
                print("  Vergleich %s: %s" % (p["datei"], e))
            if os.path.exists(ziel):
                os.remove(ziel)
    return None


def zeiger(man, rollout=100):
    # Alte Apps werten keine Build-Grenzen aus. Ohne "manifest" bleiben sie auf dem letzten guten Stand.
    feld = "manifest_v2" if man["min_build"] or man["max_build"] or man["format"] != 1 else "manifest"
    v = man["version"]
    if rollout < 100:
        return {"version": v, "manifest_v3": f"{v}/manifest.{man['plattform']}.{v}.json", "rollout": rollout}
    return {"version": v, feld: "%s/manifest.%s.%s.json" % (v, man["plattform"], v)}


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--plattform", required=True, choices=sorted(PLATTFORMEN))
    a.add_argument("--godot", default=os.environ.get("GODOT", "godot"))
    a.add_argument("--aus", default=os.path.join(GODOT_ORDNER, "build", "pakete"))
    a.add_argument("--version", default=datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None).strftime("%Y%m%d%H%M%S"))
    a.add_argument("--trocken", action="store_true", help="nur aufteilen und Presets schreiben, Godot nicht aufrufen")
    a.add_argument("--lokal", action="store_true", help="export_presets.cfg auch außerhalb der CI überschreiben (Sicherung als .vorher)")
    a.add_argument("--nur", default="", help="nur diese Paketnamen (Komma)")
    a.add_argument("--ohne-nachimport", action="store_true", help="den zweiten Import vor dem Export auslassen (nur für schnelle lokale Proben)")
    a.add_argument("--ohne-vergleich", action="store_true", help="nicht mit dem veröffentlichten Stand abgleichen")
    a.add_argument("--rollout", type=int, choices=range(101), metavar="0..100", default=100)
    a.add_argument("--format", type=int, choices=[1], default=1, help="Inhaltsformat der Pakete")
    a.add_argument("--min-build", type=int, default=0, help="kleinster erlaubter App-Build (0 = offen)")
    a.add_argument("--max-build", type=int, default=0, help="größter erlaubter App-Build (0 = offen)")
    o = a.parse_args()
    if not (0 <= o.min_build <= 2147483647 and 0 <= o.max_build <= 2147483647):
        a.error("Build-Grenzen müssen zwischen 0 und 2147483647 liegen")
    if o.max_build and o.min_build > o.max_build:
        a.error("--max-build darf nicht kleiner als --min-build sein")
    cfg = json.load(open(os.path.join(HIER, "pakete.json"), encoding="utf8"))
    fx = effekte_pruefen()
    if fx:
        sys.exit("Effekt-Szenen mit Skript (Apple 2.5.2, nachgeladener Code verboten): " + ", ".join(fx))
    roh = set(cfg["roh"])
    zu, rest = aufteilen(cfg)
    print("Aufteilung:", {k: len(v) for k, v in zu.items()}, "| nicht in Paketen (bleiben im Basisstand):", len(rest))
    wahl = [p["name"] for p in cfg["pakete"] if zu[p["name"]] and (not o.nur or p["name"] in o.nur.split(","))]
    presets = "".join(preset_text(i, "pak_" + n, o.plattform, zu[n], roh) for i, n in enumerate(wahl))
    ziel = os.path.join(GODOT_ORDNER, "export_presets.cfg")
    if o.trocken:
        open(os.path.join(os.path.dirname(o.aus) if os.path.dirname(o.aus) else ".", "presets_%s.cfg" % o.plattform), "w").write(presets) if os.path.isdir(os.path.dirname(o.aus) or ".") else None
        print("trocken: Pakete", wahl)
        return
    if not os.environ.get("GITHUB_ACTIONS") and not o.lokal:
        sys.exit("export_presets.cfg wird überschrieben – nur in der CI oder mit --lokal (Sicherung als export_presets.cfg.vorher)")
    if o.lokal and os.path.exists(ziel):
        shutil.copy(ziel, ziel + ".vorher")
    open(ziel, "w", encoding="utf8").write(presets)
    aus = os.path.join(o.aus, o.plattform, o.version)   # Ablage wie in R2: <plattform>/<version>/…, Zeiger <plattform>/aktuell.json
    os.makedirs(aus, exist_ok=True)
    # Zweiter Import: Godot liest Texturen in Modellen im ersten Durchgang je nach Zeitablauf mit oder ohne Mipmaps ein (Wettlauf). Der zweite
    # Durchgang bringt alle auf die Einstellung des Modells – sonst wären die Pakete nicht bitgleich (und Texturen in der Ferne flimmerten).
    if not o.ohne_nachimport:
        subprocess.run([o.godot, "--headless", "--path", GODOT_ORDNER, "--import"], capture_output=True, text=True)
    vergleich, refs = (None, []) if o.ohne_vergleich else vergleich_laden(o.plattform)
    pakete = []
    uebernommen = 0
    for n in wahl:
        q = quelle(n, zu[n], o.plattform, cfg["godot"])
        alt = uebernehmen(n, q, aus, vergleich, refs)
        if alt:
            datei, h, groesse = alt
            uebernommen += groesse
            print("  Identische Quellen, Export entfällt: %s" % datei)
        else:
            roh_pck = os.path.join(aus, n + ".pck")
            r = subprocess.run([o.godot, "--headless", "--path", GODOT_ORDNER, "--export-pack", "pak_" + n, roh_pck], capture_output=True, text=True)
            if r.returncode or not os.path.exists(roh_pck) or os.path.getsize(roh_pck) < 64:
                print(r.stdout[-1500:], r.stderr[-1500:])
                sys.exit("Paket %s: Export fehlgeschlagen" % n)
            # Godot packt Projekteinstellungen und die Autoload-Skripte zwangsläufig mit ein: sofort entfernen (nachgeladener Code ist verboten)
            behalten, entfernt = pckwerk.saeubern(roh_pck, cfg["verboten"])
            print("  gesäubert: %d Einträge behalten, entfernt: %s" % (behalten, ", ".join(entfernt[:8]) + (" …" if len(entfernt) > 8 else "")))
            h = sha256(roh_pck)
            datei = "%s.%s.pck" % (n, h[:8])
            os.replace(roh_pck, os.path.join(aus, datei))
        text = next(p["text"] for p in cfg["pakete"] if p["name"] == n)
        pakete.append({"name": n, "datei": datei, "groesse": os.path.getsize(os.path.join(aus, datei)), "sha256": h, "text": text, "dateien": len(zu[n]), "quelle": q})
        print("  %-14s %7.1f MB  %s" % (n, pakete[-1]["groesse"] / 1048576, datei))
    man = {"schema": 1, "godot": cfg["godot"], "plattform": o.plattform, "version": o.version, "erzeugt": datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None).isoformat() + "Z", "pakete": pakete}
    man.update(format=o.format, min_build=o.min_build, max_build=o.max_build)
    mp = os.path.join(aus, "manifest.%s.%s.json" % (o.plattform, o.version))
    json.dump(man, open(mp, "w", encoding="utf8"), ensure_ascii=False, indent=1)
    print("Manifest:", mp, "– gesamt %.1f MB" % (sum(p["groesse"] for p in pakete) / 1048576))
    neu = [p for p in pakete if not any(p["sha256"] == q.get("sha256") for m in refs for q in m.get("pakete", []))]
    print("Gegenüber dem Vergleichsstand neu: %d Pakete, %.1f MB (übernommen: %.1f MB)" % (len(neu), sum(p["groesse"] for p in neu) / 1048576, uebernommen / 1048576))
    for p in neu:
        print("  neu: %-26s %6.1f MB" % (p["name"], p["groesse"] / 1048576))
    r = subprocess.run([sys.executable, os.path.join(HIER, "pck_pruefen.py"), aus])
    if r.returncode != 0:
        sys.exit("Codeprüfung der Pakete fehlgeschlagen – Lauf abgebrochen")
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf8") as bericht:
            print(f"### {o.plattform} · {len(pakete)} geprüfte Pakete", file=bericht)
            print(f"{uebernommen / 1048576:.1f} MiB ohne Export übernommen. {len(neu)} Pakete gegenüber der Referenz neu.", file=bericht)
            for p in neu:
                print(f"- {p['name']} · {p['groesse'] / 1048576:.1f} MiB", file=bericht)
    # Zeiger auf die neue Version (klein, wird als Einziges überschrieben): erst NACH bestandener Prüfung
    json.dump(zeiger(man, o.rollout), open(os.path.join(o.aus, o.plattform, "aktuell.json"), "w"))


if __name__ == "__main__":
    main()
