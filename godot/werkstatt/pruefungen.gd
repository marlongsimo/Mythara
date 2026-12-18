extends RefCounted
## Schnelle Prüfungen in der Werkstatt (vor dem Veröffentlichen). Die vollen Welt-Tests (realtime/test/welt-*.test.mjs) laufen danach in der CI am PR.
## Geprüft: nichts im Wasser, keine Bäume/Felsen in Häusern, Häuser überlappen nicht, Türen erreichbar, Wege frei, Dreiecke je Chunk (Handy-Last).

const WASSER := ["~", "w", "o", "M"]
const GESPERRT := ["X", "F"]
const WEG := ["e", "k", "p", "d"]
const DREIECKE_CHUNK := 150000   ## Richtwert je Chunk (32 x 32 m) für das Handy; Godot-Lead legt den endgültigen Wert fest

var w

func _init(werkstatt) -> void:
	w = werkstatt

func _bib(e: Dictionary) -> Dictionary:
	return w.bib.get(String(e["objekt"]), {})

## Rechtecke der Kollision in Weltfeldern (gedreht um „dreh“ in 90°-Schritten)
func _koerper(e: Dictionary) -> Array:
	var k = _bib(e).get("kollision", null)
	if not (k is Dictionary):
		return []
	var s := float(e.get("s", 1.0))
	var x := float(e["x"]) + float(w.region["ursprung"][0]) * 32.0
	var y := float(e["y"]) + float(w.region["ursprung"][1]) * 32.0
	var rects: Array = []
	match String(k.get("art", "")):
		"gebaeude":
			for kp in k.get("koerper", []):
				rects.append(Rect2(float(kp["x0"]), float(kp["y0"]), float(kp["x1"]) - float(kp["x0"]), float(kp["y1"]) - float(kp["y0"])))
		"rechteck":
			rects.append(Rect2(float(k.get("x", -0.5)), float(k.get("y", -0.5)), float(k.get("b", 1)), float(k.get("h", 1))))
		"kreis":
			var r := float(k.get("r", 0.4))
			rects.append(Rect2(-r, -r + float(k.get("dy", 0)), r * 2.0, r * 2.0))
	var aus: Array = []
	var d := int(roundf(float(e.get("dreh", 0)) / 90.0)) % 4
	for r in rects:
		var a := _dreh(r.position * s, d)
		var b := _dreh(r.end * s, d)
		aus.append(Rect2(Vector2(minf(a.x, b.x), minf(a.y, b.y)) + Vector2(x, y), (b - a).abs()))
	return aus

static func _dreh(p: Vector2, d: int) -> Vector2:
	for i in d:
		p = Vector2(-p.y, p.x)
	return p

func _tueren(e: Dictionary) -> Array:
	var k = _bib(e).get("kollision", null)
	if not (k is Dictionary):
		return []
	var s := float(e.get("s", 1.0))
	var x := float(e["x"]) + float(w.region["ursprung"][0]) * 32.0
	var y := float(e["y"]) + float(w.region["ursprung"][1]) * 32.0
	var d := int(roundf(float(e.get("dreh", 0)) / 90.0)) % 4
	var aus: Array = []
	for t in k.get("tueren", []):
		# Feld vor der Tür (eine Feldlänge nach außen)
		var m := Vector2((float(t["x0"]) + float(t["x1"])) * 0.5, float(t["y"]) + 0.6) * s
		aus.append(_dreh(m, d) + Vector2(x, y))
	return aus

func alle() -> Array:
	var aus: Array = []
	var im_wasser: Array = []
	var im_haus: Array = []
	var haeuser_ueber: Array = []
	var tuer_zu: Array = []
	var weg_zu: Array = []
	var haeuser: Array = []
	var hindernisse: Array = []
	for e in w.objekte:
		var kat := String(_bib(e).get("kategorie", ""))
		var kr := _koerper(e)
		if kat == "gebaeude":
			haeuser.append([e, kr])
		elif not kr.is_empty():
			hindernisse.append([e, kr])
		if kat != "wasserbau":
			var c: String = w.boden.zeichen_bei(int(floor(float(e["x"]) + float(w.region["ursprung"][0]) * 32.0)), int(floor(float(e["y"]) + float(w.region["ursprung"][1]) * 32.0)))
			if c in WASSER:
				im_wasser.append(e)
	for i in haeuser.size():
		for j in range(i + 1, haeuser.size()):
			if _ueberlappt(haeuser[i][1], haeuser[j][1], 0.05):
				haeuser_ueber.append("%s ↔ %s" % [haeuser[i][0]["id"], haeuser[j][0]["id"]])
		for h in hindernisse:
			if _baum_oder_fels(h[0]) and _ueberlappt(haeuser[i][1], h[1], 0.1):
				im_haus.append(h[0])
		for t in _tueren(haeuser[i][0]):
			var f := Vector2i(int(floor(t.x)), int(floor(t.y)))
			var c: String = w.boden.zeichen_bei(f.x, f.y)
			var frei := not (c in WASSER or c in GESPERRT)
			for h in hindernisse + haeuser:
				if h[0] == haeuser[i][0]:
					continue
				for r in h[1]:
					if (r as Rect2).grow(-0.05).has_point(t):
						frei = false
			if not frei:
				tuer_zu.append(haeuser[i][0])
	for h in hindernisse:
		if not _baum_oder_fels(h[0]):
			continue
		var c: String = w.boden.zeichen_bei(int(floor(float(h[0]["x"]) + float(w.region["ursprung"][0]) * 32.0)), int(floor(float(h[0]["y"]) + float(w.region["ursprung"][1]) * 32.0)))
		if c in WEG:
			weg_zu.append(h[0])
	aus.append(_e(im_wasser.is_empty(), "Nichts steht im Wasser" if im_wasser.is_empty() else "%d Objekte im Wasser: %s" % [im_wasser.size(), _ids(im_wasser)]))
	aus.append(_e(im_haus.is_empty(), "Keine Bäume/Felsen in Häusern" if im_haus.is_empty() else "%d Bäume/Felsen in Häusern: %s" % [im_haus.size(), _ids(im_haus)]))
	aus.append(_e(haeuser_ueber.is_empty(), "Häuser überlappen nicht" if haeuser_ueber.is_empty() else "Häuser überlappen: " + ", ".join(PackedStringArray(haeuser_ueber.slice(0, 5)))))
	aus.append(_e(tuer_zu.is_empty(), "Alle Türen erreichbar" if tuer_zu.is_empty() else "%d Türen versperrt: %s" % [tuer_zu.size(), _ids(tuer_zu)]))
	aus.append(_e(weg_zu.is_empty(), "Wege frei" if weg_zu.is_empty() else "%d Bäume/Felsen auf Wegen: %s" % [weg_zu.size(), _ids(weg_zu)], true))
	# Gegnerlager in der Nähe der Region: Abstand zu Orten und Wällen, Größe (wie test/welt-lager.test.mjs)
	var lager_fehler: Array = []
	for l in w.lager.daten.get("lager", []):
		if w.lager._nah(float(l["x"]), float(l["y"])):
			for f in w.lager.regeln(l):
				lager_fehler.append("%s: %s" % [l.get("name", "Lager"), f])
	aus.append(_e(lager_fehler.is_empty(), "Gegnerlager passen" if lager_fehler.is_empty() else "Lager: " + "; ".join(PackedStringArray(lager_fehler.slice(0, 3)))))
	# Dreiecke je Chunk (nur die bearbeitbaren Objekte der Region; Gelände und Gras kommen dazu)
	var je_chunk := {}
	var zaehler := {}
	for id in w.knoten:
		var n: Node3D = w.knoten[id]
		var typ := String(n.name)
		if not zaehler.has(typ):
			zaehler[typ] = w.modelle.dreiecke(n)
		var k := Vector2i(int(floor(n.position.x / 32.0)), int(floor(n.position.z / 32.0)))
		je_chunk[k] = int(je_chunk.get(k, 0)) + int(zaehler[typ])
	var max_k := 0
	var summe := 0
	for k in je_chunk:
		max_k = maxi(max_k, je_chunk[k])
		summe += je_chunk[k]
	aus.append(_e(max_k <= DREIECKE_CHUNK, "Dreiecke: %s gesamt, höchstens %s je Chunk (Richtwert %s)" % [_tsd(summe), _tsd(max_k), _tsd(DREIECKE_CHUNK)], true))
	return aus

## Bäume und Felsen (nicht Hecken, Büsche, Blumen – die stehen oft bewusst an Häusern und Wegen)
func _baum_oder_fels(e: Dictionary) -> bool:
	var typ := String(e["objekt"])
	if String(_bib(e).get("kategorie", "")) == "fels":
		return true
	return (typ.begins_with("stil_") or typ.begins_with("wald_baum") or typ.begins_with("holz_")) and not (typ.contains("busch") or typ.contains("hecke") or typ.contains("schilf") or typ.contains("stamm"))

func _ueberlappt(a: Array, b: Array, rand: float) -> bool:
	for r in a:
		for q in b:
			if (r as Rect2).grow(-rand).intersects((q as Rect2).grow(-rand)):
				return true
	return false

func _e(ok: bool, text: String, nur_warnung := false) -> Dictionary:
	return {"ok": ok, "text": text, "warnung": nur_warnung}

func _ids(l: Array) -> String:
	var t: PackedStringArray = []
	for e in l.slice(0, 4):
		t.append(String(e["id"]))
	return ", ".join(t) + (" …" if l.size() > 4 else "")

static func _tsd(n: int) -> String:
	var s := str(n)
	var aus := ""
	while s.length() > 3:
		aus = "." + s.substr(s.length() - 3) + aus
		s = s.substr(0, s.length() - 3)
	return s + aus
