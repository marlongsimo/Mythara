#!/usr/bin/env bash
# Stationen aus den Weltdaten neu erzeugen (Werkstatt setzt/löscht Stationen, realtime/welt/stationen_orte.json; die shared/*.ts-Module gleichen das beim Laden ab):
# Werkstätten und Rezepte (netz/handwerk.json), Bankorte (netz/bank_orte.json), Salons (netz/salon.json), Bank und Bankkisten für die Welt (welt/bank_quelle.json -> daten/welt/bank.json).
# Danach (Welt-Bau): python3 bauen_welt.py <gebackene Weltdaten> – blendet Weltmodelle gelöschter Stationen aus.
# Aufruf aus godot/:  bash ci/stationen_neu.sh      (braucht node und realtime/node_modules; ohne Server, ohne Browser)
set -euo pipefail
node netz/werkzeug/handwerk.mjs
node netz/werkzeug/bank.mjs
node netz/werkzeug/jagd.mjs
node netz/werkzeug/splitternetz.mjs
node netz/werkzeug/schmuck.mjs
node netz/werkzeug/salon.mjs
node netz/werkzeug/kontore.mjs
(cd export && node bank_dump.mjs ../welt/bank_quelle.json)
# Welt-Verweise der Stationen (Objekte gelöschter Stationen blendet bauen_welt.py aus) und Kartensymbole (godot/hud/daten/karte.json: symbole, symbolNamen)
(cd ../realtime && node werkzeug/welt/stationen_verweise.mjs && node werkzeug/karte_godot.mjs)
python3 - <<'PY'
# daten/welt/bank.json aus welt/bank_quelle.json (wie bauen_skilling.py, nur dieser Teil)
import json
b = json.load(open("welt/bank_quelle.json"))
r = lambda v: round(v - 6400, 2)
json.dump({"bankiers": [{"id": x["id"], "name": x["name"], "modell": x["modell"].replace(".", "_"), "x": r(x["x"]), "z": r(x["y"]), "blick": x.get("blick", [0, 1]), "schalter": x.get("schalter", "")} for x in b["bankiers"]],
           "schalter": [{"id": x["id"], "x": r(x["x"]), "z": r(x["y"]), "name": x.get("bank", "Bank")} for x in b["schalter"]],
           "kisten": [{"id": x["id"], "x": r(x["x"]), "z": r(x["y"])} for x in b.get("kisten", [])]}, open("daten/welt/bank.json", "w"), ensure_ascii=False)
print("daten/welt/bank.json:", len(b["schalter"]), "Schalter,", len(b.get("kisten", [])), "Kisten")
PY
