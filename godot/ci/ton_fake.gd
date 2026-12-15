extends RefCounted
## Attrappe für den Tontest: Gelände 20×10 Felder – links Steinweg (k), Mitte Waldboden (f), rechts Wasser (~); ein Steg bei x 8–10, z 0–2
var gelaende_obj := self
var x0 := 0.0
var z0 := 0.0
var b := 20
var h := 10
var stege := [[8.0, 0.0, 10.0, 2.0, 0.5]]
func art_zeichen(fx: int, _fz: int) -> String:
	return "k" if fx < 7 else ("f" if fx < 14 else "~")
