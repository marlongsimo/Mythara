extends RefCounted
## Setzt aus den Änderungen des Servers ({t:"zd", z}) wieder den vollen Zustand zusammen – 1:1 wie DeltaLeser in realtime/shared/zdelta.ts (Stufe 1, ?zd=1).
## Wesen-Zeile: [id, held, typ, team, x, y, blick, lp, max, bits, tot, schutz, modus]; kurze Zeile: [id, x, y, blick, lp, bits, tot, schutz, modus].

const KURZ := [0, 4, 5, 6, 7, 9, 10, 11, 12]
const IMMER := ["tick", "ev", "g"]

var _w := {}          # id -> Zeile (Array, 13 Felder), Reihenfolge wie eingefügt
var _b: Array = []
var _k := {}
var _da := false

## Gibt den vollen Zustand zurück (Dictionary mit w: Array der Zeilen) oder null, solange kein Grundstand da ist.
func lesen(d: Dictionary):
	if d.get("v", 0):
		_w.clear(); _b = []; _k = {}; _da = true
	if not _da:
		return null
	for id in d.get("wx", []):
		_w.erase(int(id))
	for e in d.get("w", []):
		var id := int(e[0])
		if e.size() >= 13:
			_w[id] = e
			continue
		if not _w.has(id):
			continue
		var n: Array = _w[id].duplicate()
		for k in KURZ.size():
			n[KURZ[k]] = e[k]
		_w[id] = n
	if d.has("b"):
		_b = d["b"]
	for key in d.get("kx", []):
		_k.erase(key)
	var z := {}
	for key in d:
		if key in ["v", "wx", "kx", "w", "b"]:
			continue
		if not (key in IMMER):
			_k[key] = d[key]
	for key in _k:
		z[key] = _k[key]
	for key in IMMER:
		if d.has(key):
			z[key] = d[key]
	z["w"] = _w.values()
	z["b"] = _b
	return z
