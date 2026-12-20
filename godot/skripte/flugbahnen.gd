extends RefCounted
## Lokale, rein visuelle Bahnen. Distanzen in Feldern, Zeit in Sekunden.
## Die Ausrichtung bezeichnet die Vorwärtsachse des Modells. Bei Servergeschossen
## bestimmt der Server die Bahn, daher nur Szene, Ausrichtung, Größe und Höhe.
const DATEI := "res://netz/flugbahnen.json"
const ACHSEN := ["+x", "-x", "+z", "-z"]
const GRENZEN := {
	"vorne": [0.0, 4.0], "seite": [-2.0, 2.0],
	"hoehe": [0.0, 6.0], "zielhoehe": [0.0, 6.0], "groesse": [0.05, 5.0],
	"tempo": [1.0, 80.0], "bei": [0.0, 2.0], "bogen": [-1.0, 8.0],
	"drift": [-5.0, 5.0], "lebenszeit": [0.05, 4.0],
}

static func gueltig(r: Dictionary, server := false) -> bool:
	for k in r:
		var v = r[k]
		if server and k not in ["szene", "ausrichtung", "groesse", "hoehe"]:
			return false
		if k == "szene":
			if not v is String or not v.begins_with("res://effekte/") or v.get_extension() not in ["tscn", "glb"] or ".." in v or "\\" in v:
				return false
		elif k == "ausrichtung":
			if not v is String or v not in ACHSEN:
				return false
		elif k == "ersatz":
			if not v is String or v not in ["feuer", "blitz", "pfeil", "bolzen"]:
				return false
		elif not GRENZEN.has(k) or not (v is float or v is int) or not is_finite(v) or v < GRENZEN[k][0] or v > GRENZEN[k][1]:
			return false
	return not r.is_empty()

static func laden() -> Dictionary:
	var regeln := {"gegner": {}, "server": {}}
	var f := FileAccess.open(DATEI, FileAccess.READ)
	if not f or f.get_length() > 262144:
		return regeln
	var daten = JSON.parse_string(f.get_as_text())
	if not daten is Dictionary:
		return regeln
	for gruppe in regeln:
		var liste = daten.get(gruppe)
		if liste is Dictionary and liste.size() <= 512:
			for id in liste:
				if liste[id] is Dictionary and gueltig(liste[id], gruppe == "server"):
					regeln[gruppe][id] = liste[id]
	return regeln

## Parabel durch Start und Ziel. Bogen und seitliche Abweichung sind am Scheitel maximal.
static func punkt(start: Vector3, ende: Vector3, versatz: Vector3, t: float) -> Vector3:
	return start.lerp(ende, t) + versatz * (4.0 * t * (1.0 - t))

static func ausrichten(w: Node3D, richtung: Vector3, achse: String) -> void:
	if richtung.length_squared() < 0.000001:
		return
	var oben := Vector3.RIGHT if absf(richtung.normalized().y) > 0.999 else Vector3.UP
	var winkel := float({"+z": 0.0, "-z": PI, "+x": -PI / 2.0, "-x": PI / 2.0}.get(achse, 0.0))
	w.basis = Basis.looking_at(richtung, oben, true) * Basis(Vector3.UP, winkel) * w.scale.x
