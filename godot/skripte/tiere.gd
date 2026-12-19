extends Node3D
## Weidetiere (Ziegen, Schafe, Murmeltiere): feste Plätze aus daten/welt/tiere.json (shared/tierplaetze.json),
## Bewegung wie im Web (shared/tiere.ts tierStelle): rein nach der Uhr, ein Abschnitt = 14 s gehen, dann Pause. Kein Spielzustand nötig.

const TAKT := 14.0
const ARTEN := {
	"ziege": {"datei": "ziege3d", "tempo": 0.7, "pause": "fressen", "hoehe": 1.8},
	"murmeltier": {"datei": "murmeltier3d", "tempo": 1.3, "pause": "maennchen", "hoehe": 1.8},
	"schaf": {"datei": "schaf3d", "tempo": 0.55, "pause": "fressen", "hoehe": 1.8},
}
var _radius := clampf(Werte.zahl("weltbild.tiere_radius", 90.0), 20, 120)
var _halten := maxf(_radius + 1.0, clampf(Werte.zahl("weltbild.tiere_halten", 110.0), 25, 150))

var haupt: Node
var gel
var plaetze: Array = []
var da := {}      # Platz-Index -> Array von {"fg", "alt"}
var _zeit := 0.0

func starten(h: Node) -> void:
	haupt = h
	gel = h.gelaende_obj
	name = "Tiere"
	var pfad := "res://daten/welt/tiere.json"
	if not FileAccess.file_exists(pfad):
		return
	var j: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(pfad))
	for p in j["plaetze"]:
		if ARTEN.has(p["art"]) and ResourceLoader.exists("res://modelle/figuren/%s.glb" % ARTEN[p["art"]]["datei"]):
			p["x"] = float(p["x"]) - 6400.0
			p["y"] = float(p["y"]) - 6400.0
			plaetze.append(p)
	for a in ARTEN.values():
		if not haupt.FIG.has(a["datei"]):
			haupt.FIG[a["datei"]] = {"pfad": "res://modelle/figuren/%s.glb" % a["datei"], "h": a["hoehe"], "tempo": 2.0, "ruhe": a["pause"], "lauf": "gehen"}

# ── Zufall und Hilfen wie in shared/tiere.ts (32-Bit-Rechnung) ──
static func _zufall(n: Array) -> float:
	var h := 2166136261
	for v in n:
		h = (h ^ (int(floor(float(v) * 1000.0)) & 0xFFFFFFFF)) & 0xFFFFFFFF
		h = (h * 16777619) & 0xFFFFFFFF
		h = (h ^ (h >> 13)) & 0xFFFFFFFF
		h = (h * 2246822519) & 0xFFFFFFFF
	return float(h) / 4294967296.0

static func _kennzahl(s: String) -> int:
	var h := 0
	for i in s.length():
		h = (h * 31 + s.unicode_at(i)) & 0xFFFFFFFF
	return h

func _frei(x: float, z: float) -> bool:
	return not gel.gesperrt(int(floor(x - gel.x0)), int(floor(z - gel.z0)))

func _linie_frei(a: Vector2, b: Vector2) -> bool:
	var n := int(ceil(a.distance_to(b) * 4.0))
	for j in n + 1:
		var f := float(j) / float(n) if n > 0 else 0.0
		var p := a.lerp(b, f)
		if not _frei(p.x, p.y):
			return false
	return true

func _punkt(p: Dictionary, s: int, k: int) -> Vector2:
	var m := Vector2(p["x"], p["y"])
	for c in 6:
		var a: float = _zufall([s, k, c]) * PI * 2.0
		var d: float = float(p["radius"]) * sqrt(_zufall([s, k, c + 17]))
		var q := m + Vector2(cos(a), sin(a)) * d
		if _linie_frei(m, q):
			return q
	return m

## {pos, richtung, geht} des Tiers i zur Zeit t (Sekunden)
func stelle(p: Dictionary, i: int, t: float) -> Dictionary:
	var s: int = _kennzahl(String(p["id"])) + i * 7919
	var tt: float = t + _zufall([s, 99]) * TAKT
	var k := int(floor(tt / TAKT))
	var u: float = tt - float(k) * TAKT
	var m := Vector2(p["x"], p["y"])
	var a := _punkt(p, s, k)
	var b := _punkt(p, s, k + 1)
	var dauer: float = minf(TAKT * 0.6, a.distance_to(b) / float(ARTEN[p["art"]]["tempo"]))
	if u < dauer:
		var f: float = u / dauer
		if _linie_frei(a, b):
			return {"pos": a.lerp(b, f), "dir": b - a, "geht": true}
		var l1 := a.distance_to(m)
		var l2 := b.distance_to(m)
		var w := f * (l1 + l2)
		if w < l1:
			return {"pos": a.lerp(m, w / l1 if l1 > 0.0 else 1.0), "dir": m - a, "geht": true}
		return {"pos": m.lerp(b, (w - l1) / l2 if l2 > 0.0 else 1.0), "dir": b - m, "geht": true}
	return {"pos": b, "dir": b - a, "geht": false}

func aktualisieren(pos: Vector3, dt: float) -> void:
	var jetzt := Time.get_unix_time_from_system()
	for i in plaetze.size():
		var p: Dictionary = plaetze[i]
		var d := Vector2(p["x"] - pos.x, p["y"] - pos.z).length() - float(p["radius"])
		if d < _radius and not da.has(i):
			var liste: Array = []
			for n in int(p["anzahl"]):
				var fg: Dictionary = haupt._figur_bauen(ARTEN[p["art"]]["datei"])
				add_child(fg["wurzel"])
				liste.append({"fg": fg, "neu": true})
			da[i] = liste
		elif d > _halten and da.has(i):
			for e in da[i]:
				(e["fg"]["wurzel"] as Node).queue_free()
			da.erase(i)
		if da.has(i):
			for n in (da[i] as Array).size():
				var e: Dictionary = da[i][n]
				var st := stelle(p, n, jetzt)
				var w: Node3D = e["fg"]["wurzel"]
				var q: Vector2 = st["pos"]
				w.position = Vector3(q.x, gel.steh_hoehe(q.x, q.y), q.y)
				var r: Vector2 = st["dir"]
				if r.length() > 0.01:
					w.rotation.y = lerp_angle(w.rotation.y, atan2(r.x, r.y), 0.15)
				haupt._anim(e["fg"], "gehen" if st["geht"] else ARTEN[p["art"]]["pause"])
