#!/usr/bin/env python3
"""Typ-Bibliothek: wählt eine kleine Menge Chunks, in denen jede Objektart (Bäume, Felsen, Bauteile, Kleinteile, Sonderorte …) mindestens einmal vorkommt,
und baut einen Server-Ordner für den Szenen-Export (Waldlande wie gehabt + diese Chunks). Aus dem Export entsteht in zusammenfassen.py die Bibliothek
(Geometrie und Materialien je Typ); die Plätze selbst kommen aus daten/welt/objekte.json (bauen_welt.py).
Aufruf: python3 bauen_bib.py <gebackene Weltdaten> <Waldlande-Export-Ordner (welt3d_30)> <Ausgabe-Ordner>"""
import json, os, sys, shutil
QUELLE, WALD, AUS = sys.argv[1:4]
HIER = os.path.dirname(os.path.abspath(__file__))
idx = json.load(open(os.path.join(QUELLE, "index.json"))); T = idx["typen"]
wald = set(json.load(open(os.path.join(WALD, "index.json")))["chunks"]) & {f"{a}_{b}" for a, b in json.load(open(os.path.join(HIER, "daten", "chunks.json")))}
inhalt = {}                      # Chunk -> Typen
for c in idx["chunks"]:
    d = json.load(open(os.path.join(QUELLE, c + ".json")))
    if d["ebene"] != "oberwelt": continue
    inhalt[c] = {T[t[0]]["id"] for t in d["dinge"] if not (T[t[0]]["id"] in idx["bauplaene"])}
gesucht = set().union(*inhalt.values()) - set().union(*(inhalt[c] for c in wald if c in inhalt))
auswahl = []
while gesucht:
    c = max(inhalt, key=lambda k: len(inhalt[k] & gesucht))
    if not inhalt[c] & gesucht: break
    auswahl.append(c); gesucht -= inhalt[c]
print(len(auswahl), "Chunks für die Bibliothek; Typen ohne Fundort:", gesucht)
shutil.rmtree(AUS, ignore_errors=True); os.makedirs(AUS)
alle = sorted(set(auswahl) | wald)
for fn in os.listdir(QUELLE):
    if fn == "index.json": continue
    os.symlink(os.path.join(QUELLE if fn[:-5] not in wald else WALD, fn), os.path.join(AUS, fn))
i2 = dict(idx); i2["chunks"] = alle
json.dump(i2, open(os.path.join(AUS, "index.json"), "w"))
json.dump({"wald": sorted(wald), "bib": sorted(auswahl)}, open(os.path.join(HIER, "daten", "chunks_dump.json"), "w"))
