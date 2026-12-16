extends RefCounted
## Haus-Generator (Wort des Nutzers 15.12.): setzt ein Haus aus den Außenmodulen der eigenen Gebäudepipeline des Nutzers zusammen –
## dieselbe Regel wie realtime/werkzeug/welt/stil_huellen/huelle.html (Hüllen fürs Spiel), Zeile für Zeile übertragen.
## Module: res://werkstatt/modelle/stil/module/<wand_…|dach_…|gemeinsam>/<Name>.glb (entpackt von werkstatt/modelle_roh.py
## aus img/objekte3d/stil/module/). Bauplan-Format wie welt/bibliothek/bauplaene.json (koerper, tueren, fenster).
## Koordinaten wie three.js/Godot: x nach Osten, y hoch, z nach Süden; Hauskörper von z = 0 (Südwand) bis z = −Tiefe.
## Das Türblatt der Tür-Module (Knoten „…tuer“) bleibt drin – in der Werkstatt-Vorschau steht die Tür zu.

const ORDNER := "res://werkstatt/modelle/stil/module/"
const SO := 0.30   ## Sockel
const WH := 2.6    ## Wandhöhe je Geschoss

var wand := "holz"
var deckung := "ziegel"
var _cache := {}
var fehlend: Array = []   ## Module, die nicht geladen werden konnten (für die Meldung)

func _wn() -> String:
	return wand.substr(0, 1).to_upper() + wand.substr(1)

func _dn() -> String:
	return "Dach" + deckung.substr(0, 1).to_upper() + deckung.substr(1)

func _laden(ordner: String, name: String) -> PackedScene:
	var p := ORDNER + ordner + "/" + name + ".glb"
	if not _cache.has(p):
		_cache[p] = load(p) if ResourceLoader.exists(p) else null
		if _cache[p] == null and not (name in fehlend):
			fehlend.append(name)
	return _cache[p]

func _w(n: String) -> PackedScene: return _laden("wand_" + wand, _wn() + "_" + n)
func _d(n: String) -> PackedScene: return _laden("dach_" + deckung, _dn() + "_" + n)
func _g(n: String) -> PackedScene: return _laden("gemeinsam", n)

func _setz(eltern: Node3D, ps: PackedScene, x: float, y: float, z: float, ry: float, sk := Vector3.ONE) -> void:
	if ps == null:
		return
	var c: Node3D = ps.instantiate()
	c.position = Vector3(x, y, z)
	c.rotation.y = ry
	c.scale = sk
	eltern.add_child(c)

static func _nr_k(plan: Dictionary, r) -> int:
	if r is String:
		var i := 0
		for k in plan["koerper"]:
			if String(k.get("id", "")) == r:
				return i
			i += 1
		return 0
	return int(r) if r != null else 0

## Seite in Stücke 2 m / 1 m zerlegen; Tür (2 m) an fester Stelle (wie stuecke() in huelle.html)
static func stuecke(l: float, tuer_ab = null) -> Array:
	var segs: Array = []
	var teil := func(a: int, laenge: int) -> void:
		var n2 := laenge / 2
		var e := laenge - 2 * n2
		var s: Array = []
		for i in n2:
			s.append(2)
		if e >= 1:
			s.insert(n2 / 2, 1)
		var t := a
		for w in s:
			segs.append({"a": t, "l": w})
			t += w
	var lr := int(round(l))
	if tuer_ab == null:
		teil.call(0, lr)
	else:
		teil.call(0, int(tuer_ab))
		segs.append({"a": int(tuer_ab), "l": 2, "tuer": true})
		teil.call(int(tuer_ab) + 2, lr - int(tuer_ab) - 2)
	return segs

## Arkade (Vorhalle, 16.12.): Rundbögen gemeinsam/Arkade_Bogen (4 m) an den freien Seiten, Eckpfeiler, Flachdach mit Brüstung – wie arkade() in huelle.html
const ARK_H := 4.9
func _arkade(g: Node3D, k: Dictionary) -> void:
	var B := float(k["b"])
	var T := float(k["t"])
	var kg := Node3D.new()
	kg.position = Vector3(float(k.get("x", 0.0)), 0, -float(k.get("d", 0.0)))
	g.add_child(kg)
	var offen: Array = k.get("offen", ["nord"])
	var S := [{"id": "sued", "p": Vector2(0, 0), "d": Vector2(1, 0), "ry": 0.0, "L": B},
		{"id": "ost", "p": Vector2(B, 0), "d": Vector2(0, -1), "ry": PI / 2, "L": T},
		{"id": "nord", "p": Vector2(B, -T), "d": Vector2(-1, 0), "ry": PI, "L": B},
		{"id": "west", "p": Vector2(0, -T), "d": Vector2(0, 1), "ry": -PI / 2, "L": T}]
	for s in S:
		if s["id"] in offen:
			continue
		var n := maxi(1, int(round(s["L"] / 4.5)))
		var w: float = s["L"] / n
		for i in n:
			var c := (i + 0.5) * w
			_setz(kg, _g("Arkade_Bogen"), s["p"].x + s["d"].x * c, 0, s["p"].y + s["d"].y * c, s["ry"], Vector3(w / 4.0, 1, 1))
	for e in [Vector2(0, 0), Vector2(B, 0), Vector2(B, -T), Vector2(0, -T)]:
		_setz(kg, _g("Arkade_Pfeiler"), e.x, 0, e.y, 0)
	var dg := Node3D.new()
	dg.name = "dach"
	kg.add_child(dg)
	var bq := maxi(1, int(round(B)))
	var tq := maxi(1, int(round(T)))
	var fg := Node3D.new()
	fg.scale = Vector3(B / bq, 1, T / tq)
	dg.add_child(fg)
	for x in range(0, bq, 2):
		for z in range(0, tq, 2):
			var lx := mini(2, bq - x)
			var lz := mini(2, tq - z)
			_setz(fg, _g("Flach_%dx%d" % [lx, lz]), x + lx / 2.0, ARK_H, -(z + lz / 2.0), 0)
	for s in S:
		if s["id"] in offen:
			continue
		var L := int(round(s["L"]))
		var q: float = s["L"] / L
		var t := 0.0
		for sg in stuecke(L):
			var c: float = (t + sg["l"] / 2.0) * q
			_setz(dg, _g("Bruestung_%dm" % sg["l"]), s["p"].x + s["d"].x * c, ARK_H, s["p"].y + s["d"].y * c, s["ry"], Vector3(q, 1, 1))
			t += sg["l"]

## Kuppel (16.12.): Durchmesser aus dach.durchmesser, sonst 72 % der kürzeren Seite, 3–12 m (wie kuppelD in huelle.html)
static func kuppel_d(k: Dictionary) -> float:
	var dach: Dictionary = k.get("dach", {}) if k.get("dach") is Dictionary else {}
	return clampf(float(dach.get("durchmesser", minf(float(k["b"]), float(k["t"])) * 0.72)), 3.0, 12.0)

func _koerper(g: Node3D, plan: Dictionary, ki: int) -> void:
	if String(plan["koerper"][ki].get("art", "")) == "arkade":
		_arkade(g, plan["koerper"][ki])
		return
	var k: Dictionary = plan["koerper"][ki]
	var B: int = maxi(1, int(round(float(k["b"]))))
	var T: int = maxi(1, int(round(float(k["t"]))))
	var sx: float = float(k["b"]) / B
	var sz: float = float(k["t"]) / T
	var geschosse: int = clampi(int(round(float(k.get("h", WH)) / WH)), 1, 3)
	var kg := Node3D.new()
	kg.position = Vector3(float(k.get("x", 0.0)), 0, -float(k.get("d", 0.0)))
	kg.scale = Vector3(sx, 1, sz)
	g.add_child(kg)
	var tueren: Array = []
	if k.get("betretbar", true) != false:
		for q in plan.get("tueren", []):
			if _nr_k(plan, q.get("koerper")) == ki:
				tueren.append(q)
	var fenster: Array = []
	for f in plan.get("fenster", []):
		if _nr_k(plan, f.get("koerper")) == ki:
			fenster.append(f)
	var S := [{"id": "sued", "p": Vector2(0, 0), "d": Vector2(1, 0), "ry": 0.0, "L": B},
		{"id": "ost", "p": Vector2(B, 0), "d": Vector2(0, -1), "ry": PI / 2, "L": T},
		{"id": "nord", "p": Vector2(B, -T), "d": Vector2(-1, 0), "ry": PI, "L": B},
		{"id": "west", "p": Vector2(0, -T), "d": Vector2(0, 1), "ry": -PI / 2, "L": T}]
	var kx := float(k.get("x", 0.0))
	for s in S:
		var ab = null
		if s["id"] == "sued" and not tueren.is_empty() and B >= 2:
			ab = clampi(int(round((float(tueren[0]["x"]) - kx) / sx - 1)), 0, B - 2)
		var segs := stuecke(s["L"], ab)
		var fpos: Array = []
		for f in fenster:
			if String(f.get("wand", "")) != s["id"]:
				continue
			match s["id"]:
				"sued": fpos.append((float(f.get("x", 0)) - kx) / sx)
				"nord": fpos.append(B - (float(f.get("x", 0)) - kx) / sx)
				"ost": fpos.append(float(f.get("d", T / 2.0)))
				_: fpos.append(T - float(f.get("d", T / 2.0)))
		for fp in fpos:
			var bi := -1
			var bd := 1e9
			for i in segs.size():
				var q: Dictionary = segs[i]
				if q.get("tuer", false) or q.get("fen", false):
					continue
				if q["l"] == 1 and (i == 0 or i == segs.size() - 1):
					continue
				var dd := absf(q["a"] + q["l"] / 2.0 - fp)
				if dd < bd:
					bd = dd
					bi = i
			if bi >= 0:
				segs[bi]["fen"] = true
		if fpos.is_empty() and s["L"] >= 3:
			for j in segs.size():
				if not segs[j].get("tuer", false) and segs[j]["l"] == 2 and j == segs.size() / 2:
					segs[j]["fen"] = true
					break
		for gs in geschosse:
			for q in segs:
				var c: float = q["a"] + q["l"] / 2.0
				var x: float = s["p"].x + s["d"].x * c
				var z: float = s["p"].y + s["d"].y * c
				var tuer: bool = q.get("tuer", false)
				var art := "Wand_Tuer_2m" if tuer and gs == 0 else ("Wand_Fenster_%dm" % q["l"] if q.get("fen", false) or (tuer and gs > 0) else "Wand_%dm" % q["l"])
				_setz(kg, _w(art), x, SO + gs * WH, z, s["ry"])
				if gs == 0:
					_setz(kg, _w("Sockel_Tuer_2m" if tuer else "Sockel_%dm" % q["l"]), x, 0, z, s["ry"])
	for gs in geschosse:
		for e in [[0, 0, 0.0], [B, 0, PI / 2], [B, -T, PI], [0, -T, -PI / 2]]:
			_setz(kg, _w("Ecke_OG" if gs > 0 else "Ecke"), e[0], SO + gs * WH if gs > 0 else 0.0, e[1], e[2])
	# Dach
	var zr := SO + geschosse * WH
	var dach: Dictionary = k.get("dach", {}) if k.get("dach") is Dictionary else {}
	var form := String(dach.get("form", "sattel"))
	var dg := Node3D.new()
	dg.name = "dach"
	kg.add_child(dg)
	if form == "kuppel":
		var kd := kuppel_d(k) / 10.0
		var kk := Node3D.new()
		kk.scale = Vector3(1.0 / sx, 1, 1.0 / sz)
		kk.position = Vector3(B / 2.0, zr, -T / 2.0)
		dg.add_child(kk)
		_setz(kk, _g("Kuppel"), 0, 0, 0, 0, Vector3(kd, kd, kd))
	if form == "flach" or form == "kuppel":
		for x in range(0, B, 2):
			for z in range(0, T, 2):
				var lx := mini(2, B - x)
				var lz := mini(2, T - z)
				_setz(dg, _g("Flach_%dx%d" % [lx, lz]), x + lx / 2.0, zr, -(z + lz / 2.0), 0)
		for s in S:
			for q in stuecke(s["L"]):
				var c: float = q["a"] + q["l"] / 2.0
				_setz(dg, _g("Bruestung_%dm" % q["l"]), s["p"].x + s["d"].x * c, zr, s["p"].y + s["d"].y * c, s["ry"])
		for e in [[0, 0, 0.0], [B, 0, PI / 2], [B, -T, PI], [0, -T, -PI / 2]]:
			_setz(dg, _g("Bruestung_Ecke"), e[0], zr, e[1], e[2])
		return
	var bq := int(round(float(k["b"])))
	var tq := int(round(float(k["t"])))
	if form == "zelt" and bq == tq and bq >= 2 and bq <= 6:
		_setz(dg, _d("Dach_Zelt_D%d" % bq), B / 2.0, zr, -T / 2.0, 0)
		return
	if form == "pult":
		var hoch := "nord"
		if ki > 0:
			var h: Dictionary = plan["koerper"][0]
			var mx := float(h.get("x", 0)) + float(h["b"]) / 2 - (kx + float(k["b"]) / 2)
			var my := float(h.get("d", 0)) + float(h["t"]) / 2 - (float(k.get("d", 0)) + float(k["t"]) / 2)
			hoch = ("ost" if mx > 0 else "west") if absf(mx) > absf(my) else ("nord" if my > 0 else "sued")
		var L: Array = {"nord": [B / 2.0, 0.0, 0.0, B, T], "sued": [B / 2.0, -T, PI, B, T], "ost": [0.0, -T / 2.0, -PI / 2, T, B], "west": [float(B), -T / 2.0, PI / 2, T, B]}[hoch]
		var W: int = L[3]
		var tp: int = L[4]
		var tm := clampi(tp, 2, 4)
		var qq := float(tp) / tm
		var pg := Node3D.new()
		pg.position = Vector3(L[0], zr, L[1])
		pg.rotation.y = L[2]
		dg.add_child(pg)
		var pi_ := Node3D.new()
		pi_.scale = Vector3(1, 1, qq)
		pg.add_child(pi_)
		var t := -W / 2.0
		for sg in stuecke(W):
			_setz(pi_, _d("Dach_Pult_T%d_%dm" % [tm, sg["l"]]), t + sg["l"] / 2.0, 0, 0, 0)
			t += sg["l"]
		_setz(pi_, _d("Dach_Pult_T%d_Ortgang_R" % tm), W / 2.0, 0, 0, 0)
		_setz(pi_, _d("Dach_Pult_T%d_Ortgang_L" % tm), -W / 2.0, 0, 0, 0)
		for sg in [1, -1]:
			var hh := Node3D.new()
			hh.position = Vector3(sg * W / 2.0, 0, -tp / 2.0)
			hh.rotation.y = PI / 2 if sg > 0 else -PI / 2
			hh.scale = Vector3(qq, 1, 1)
			pg.add_child(hh)
			_setz(hh, _w("Giebel_Pult_T%d_%s" % [tm, "A" if sg > 0 else "B"]), 0, 0, 0, 0)
		return
	var first := String(dach.get("first", "x" if B >= T else "z"))
	if first == "y" or first == "d":
		first = "z"
	var lg: int = B if first == "x" else T
	var dt: int = T if first == "x" else B
	var dm := clampi(dt, 3, 9)
	var q := float(dt) / dm
	var r0 := 0.0 if first == "x" else PI / 2
	var art := "walm" if (form == "walm" or form == "zelt") and lg >= dt else "sattel"
	var a0: float = 0.0 if art == "sattel" else dt / 2.0
	var a1: float = float(lg) if art == "sattel" else lg - dt / 2.0
	var P := func(a: float, b: float) -> Vector2:
		return Vector2(a, -(T / 2.0) - b) if first == "x" else Vector2(B / 2.0 + b, -a)
	var rg := func(x: float, z: float, r: float) -> Node3D:
		var h := Node3D.new()
		h.position = Vector3(x, zr, z)
		h.rotation.y = r
		dg.add_child(h)
		var i := Node3D.new()
		i.scale = Vector3(1, 1, q)
		h.add_child(i)
		return i
	var t := a0
	for sg in stuecke(a1 - a0):
		var p: Vector2 = P.call(t + sg["l"] / 2.0, 0.0)
		_setz(rg.call(p.x, p.y, r0), _d("Dach_Sattel_D%d_%dm" % [dm, sg["l"]]), 0, 0, 0, 0)
		t += sg["l"]
	for ar in [[float(lg), 0.0], [0.0, PI]]:
		var p: Vector2 = P.call(ar[0], 0.0)
		if art == "sattel":
			_setz(rg.call(p.x, p.y, r0 + ar[1]), _d("Dach_Sattel_D%d_Ortgang" % dm), 0, 0, 0, 0)
			var gg: Node3D = rg.call(p.x, p.y, r0 + ar[1] + PI / 2)
			gg.scale = Vector3(q, 1, 1)
			_setz(gg, _w("Giebel_D%d" % dm), 0, 0, 0, 0)
		else:
			_setz(rg.call(p.x, p.y, r0 + ar[1]), _d("Dach_Walm_D%d_Ende" % dm), 0, 0, 0, 0)

## Ganzes Haus aus einem Bauplan (Ursprung = Fuß des Bauplans)
func bauen(plan: Dictionary) -> Node3D:
	fehlend.clear()
	var g := Node3D.new()
	g.name = "haus_" + String(plan.get("id", "neu"))
	for ki in (plan.get("koerper", []) as Array).size():
		_koerper(g, plan, ki)
	return g
