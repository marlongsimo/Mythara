#!/usr/bin/env python3
"""Codeprüfung für nachladbare Pakete (Apple-Bedingung: nachgeladene Inhalte dürfen KEINEN ausführbaren Code enthalten).
Aufruf: python3 ci/pck_pruefen.py <Ordner mit *.pck>   – Exit-Code 1, wenn irgendein Paket Skripte, Bibliotheken oder Szenen/Ressourcen mit Skriptmöglichkeit enthält.
Gelesen wird die Dateiliste des .pck (alle Pfade „res://…“ stehen als Text im Verzeichnis) – nicht der Inhalt."""
import glob, json, os, re, sys

HIER = os.path.dirname(os.path.abspath(__file__))
VERBOTEN = tuple(json.load(open(os.path.join(HIER, "pakete.json"), encoding="utf8"))["verboten"])
ordner = sys.argv[1] if len(sys.argv) > 1 else "."
pcks = sorted(glob.glob(os.path.join(ordner, "**", "*.pck"), recursive=True))
if not pcks:
    sys.exit("Keine .pck unter %s gefunden" % ordner)
schlecht = 0
for p in pcks:
    daten = open(p, "rb").read()
    pfade = {m.decode("utf8", "replace") for m in re.findall(rb"res://[\x20-\x7e\xc2-\xf4\x80-\xbf]{1,400}", daten)}
    pfade |= {m.decode("utf8", "replace") for m in re.findall(rb"(?:\.godot/imported|[a-z_0-9]+/)[\x20-\x7e]{1,300}\.(?:gd|gdc|gde|gdextension|so|dll|dylib|cs)\b", daten)}
    fund = sorted(x for x in pfade if x.lower().rstrip("\x00 ").endswith(VERBOTEN))
    print("%-40s %6.1f MB  Pfade %5d  Code-Funde %d" % (os.path.basename(p), len(daten) / 1048576, len(pfade), len(fund)))
    if fund:
        schlecht += 1
        for x in fund[:10]:
            print("   VERBOTEN:", x)
sys.exit(1 if schlecht else 0)
