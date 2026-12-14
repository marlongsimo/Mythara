#!/usr/bin/env python3
"""Codeprüfung für nachladbare Pakete (Apple-Bedingung: nachgeladene Inhalte dürfen KEINEN ausführbaren Code enthalten).
Aufruf: python3 ci/pck_pruefen.py <Ordner mit *.pck>   – Exit-Code 1, wenn irgendein Paket Skripte, Bibliotheken oder Szenen/Ressourcen mit Skriptmöglichkeit enthält.
Gelesen wird das Verzeichnis des .pck (Format 3, ci/pckwerk.py)."""
import glob, json, os, sys

HIER = os.path.dirname(os.path.abspath(__file__))
VERBOTEN = tuple(json.load(open(os.path.join(HIER, "pakete.json"), encoding="utf8"))["verboten"])
ordner = sys.argv[1] if len(sys.argv) > 1 else "."
pcks = sorted(glob.glob(os.path.join(ordner, "**", "*.pck"), recursive=True))
if not pcks:
    sys.exit("Keine .pck unter %s gefunden" % ordner)
sys.path.insert(0, HIER)
import pckwerk
schlecht = 0
for p in pcks:
    paket = pckwerk.lesen(p)
    fund = sorted(e["pfad"] for e in paket["eintraege"] if pckwerk.verboten(e["pfad"], VERBOTEN))
    gross = sum(len(e["daten"]) for e in paket["eintraege"])
    print("%-40s %6.1f MB  Einträge %5d  Code-/Projekt-Funde %d" % (os.path.basename(p), gross / 1048576, len(paket["eintraege"]), len(fund)))
    if fund:
        schlecht += 1
        for x in fund[:10]:
            print("   VERBOTEN:", x)
sys.exit(1 if schlecht else 0)
