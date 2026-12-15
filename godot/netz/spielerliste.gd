class_name NetzSpielerliste
extends RefCounted
## Spielerliste der Welt-Verbindung als Änderung (shared/spielerdelta.ts, Verbindung mit ?sd=1): { t: "spielerd", o: online, v?: 1, l?: neue Einträge, c?: Änderungen, w?: weg }.
## v = Grundstand (alles Bisherige vergessen); l = neu in Sicht (ganzer Eintrag); c = je Spieler { i, geänderte Felder, _x: weggefallene Felder }; w = nicht mehr in Sicht.

var _m := {}
var _da := false

## Zurück: die ganze Liste (Array von Dictionaries mit i, n, h, a, s, x, y, wx, wy, b, l, w, p, g …) oder null, solange der Grundstand fehlt
func lesen(d: Dictionary):
	if d.has("v"):
		_m.clear(); _da = true
	if not _da:
		return null
	for id in d.get("w", []):
		_m.erase(int(id))
	for e in d.get("l", []):
		if e is Dictionary:
			_m[int(e.get("i", -1))] = e.duplicate(true)
	for ch in d.get("c", []):
		if not (ch is Dictionary): continue
		var id := int(ch.get("i", -1))
		if not _m.has(id): continue
		var n: Dictionary = _m[id].duplicate(true)
		for k in ch:
			if k != "i" and k != "_x":
				n[k] = ch[k]
		for k in ch.get("_x", []):
			n.erase(k)
		_m[id] = n
	return _m.values()
