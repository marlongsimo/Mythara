#!/usr/bin/env python3
"""Größenprüfung des iOS-Exports (nach „Xcode-Projekt exportieren“): druckt Paket-Größe und die 20 größten Quelldateien nach dem Import
und bricht ab, wenn das Spielpaket (.pck) über GROESSE_MAX_MB liegt (Standard 250). Aufruf: python3 groesse_pruefen.py [build/ios]"""
import glob, os, re, sys
wurzel = sys.argv[1] if len(sys.argv) > 1 else "build/ios"
grenze = float(os.environ.get("GROESSE_MAX_MB", "250")) * 1048576
pcks = glob.glob(os.path.join(wurzel, "**", "*.pck"), recursive=True)
gesamt = sum(os.path.getsize(p) for p in pcks)
print("Pakete:", [(os.path.basename(p), round(os.path.getsize(p) / 1048576, 1)) for p in pcks])
print("Spielpaket gesamt: %.1f MB (Grenze %.0f MB)" % (gesamt / 1048576, grenze / 1048576))
zeilen = []
for f in glob.glob("**/*.import", recursive=True):
    if f.startswith(".godot"):
        continue
    t = open(f, encoding="utf8").read()
    s = sum(os.path.getsize(p) for p in re.findall(r'path(?:\.etc2)?="res://(\.godot/imported/[^"]+)"', t) if os.path.exists(p))
    zeilen.append((s, f[:-7]))
for z in ("webansicht/app.zip", "webansicht/web.zip"):
    if os.path.exists(z):
        zeilen.append((os.path.getsize(z), z))
zeilen.sort(reverse=True)
print("20 größte Dateien (importiert):")
for s, f in zeilen[:20]:
    print("  %6.2f MB  %s" % (s / 1048576, f))
ordner = {}
for s, f in zeilen:
    k = "/".join(f.split("/")[:2])
    ordner[k] = ordner.get(k, 0) + s
print("nach Ordner:")
for k, v in sorted(ordner.items(), key=lambda x: -x[1])[:10]:
    print("  %6.1f MB  %s" % (v / 1048576, k))
if gesamt > grenze:
    print("::error::Spielpaket %.0f MB über der Grenze %.0f MB" % (gesamt / 1048576, grenze / 1048576))
    sys.exit(1)
