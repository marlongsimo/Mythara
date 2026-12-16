extends Node3D
## Reiter „Haus bauen“ (Haus-Generator, Wort des Nutzers 15.12., Variante A): ein Haus aus den Bauteilen der eigenen Gebäudepipeline
## zusammenstellen – Größe, Geschosse, Dach, Anbau –, sofort im Stil der Region sehen (hausbau.gd, Regel wie die Hüllen fürs Spiel)
## und als neuen Bauplan speichern. Gespeichert wird im vorhandenen Format: welt/bibliothek/bauplaene.json (Bauplan) und
## welt/bibliothek/objekte.json (Gebäude-Eintrag mit Kollision, Tür und Innenraum wie werkzeug/welt/gebaeude.py). Danach wird
## das neue Haus wie jedes Teil aus der Palette gesetzt (drehbar: Tür in alle vier Richtungen).

const Hausbau := preload("res://werkstatt/hausbau.gd")
const BAUPLAENE := "realtime/welt/bibliothek/bauplaene.json"
const OBJEKTE := "realtime/welt/bibliothek/objekte.json"
const DAECHER := [["sattel", "Satteldach"], ["walm", "Walmdach"], ["pult", "Pultdach"], ["zelt", "Zeltdach"], ["flach", "Flachdach"], ["kuppel", "Kuppel"]]
const ANBAUTEN := [["", "kein Anbau"], ["links", "Anbau links"], ["rechts", "Anbau rechts"], ["hinten", "Anbau hinten"], ["beide", "Anbau links und rechts"]]
const VORHALLEN := [["", "keine Vorhalle"], ["3", "Vorhalle mit Bögen, 3 m"], ["4", "Vorhalle mit Bögen, 4 m"]]
const ARTEN := [["wohnhaus", "Wohnhaus"], ["lager", "Lager / Scheune"], ["werkstatt", "Werkstatt"]]
const MOEBEL := {"wohnhaus": [["tisch", 0.3, 0.45], ["bett", -0.3, 0.7], ["regal", 0.3, 0.85]], "lager": [["fass", -0.3, 0.4], ["saecke", 0.3, 0.5], ["heu", -0.2, 0.75]], "werkstatt": [["tisch", 0.0, 0.45], ["fass", -0.35, 0.8], ["regal", 0.3, 0.85]]}

var w
var hb := Hausbau.new()
var p := {"breite": 6, "tiefe": 5, "geschosse": 1, "dach": "sattel", "first": "x", "anbau": "", "anbau_b": 3, "anbau_t": 3, "vorhalle": "", "art": "wohnhaus", "name": "Neues Haus"}
var _vorschau: Node3D
var _an := false
var _ui := {}
var _neu_bauen := false

func _init(werkstatt) -> void:
	w = werkstatt

func sichtbar(an: bool) -> void:
	_an = an
	if an:
		_neu_bauen = true
	elif _vorschau != null:
		_vorschau.queue_free()
		_vorschau = null

func _process(_dt: float) -> void:
	if _an and _neu_bauen:
		_neu_bauen = false
		_zeigen()

## Wand- und Dachart des Regionsstils an der Stelle (welt/bibliothek/stile.json, Julian 15.12.: je Region einheitlich)
func stil_an(wx: float, wy: float) -> Array:
	return stil_an_name(w.modelle.stil_von(wx, wy))

func stil_an_name(st: String) -> Array:
	var s = w.quelle.json("realtime/welt/bibliothek/stile.json")
	if s is Dictionary and st != "" and (s.get("stile", {}) as Dictionary).has(st):
		var e: Dictionary = s["stile"][st]
		return [String(e.get("wand", "holz")), String(e.get("dach", "ziegel"))]
	return ["holz", "ziegel"]

## Bauplan aus den Reglern (Format welt/bibliothek/bauplaene.json; Fuß = Mitte der Südwand des Hauptkörpers)
func plan_aus(werte: Dictionary, id := "vorschau") -> Dictionary:
	var B: int = werte["breite"]
	var T: int = werte["tiefe"]
	var gs: int = werte["geschosse"]
	var vh: int = int(String(werte.get("vorhalle", ""))) if String(werte.get("vorhalle", "")) != "" else 0
	var haupt := {"id": "haupt", "x": -B / 2.0, "d": vh, "b": B, "t": T, "h": snappedf(gs * Hausbau.WH, 0.01), "wand": "bretter", "betretbar": true,
		"dach": {"form": werte["dach"], "hoehe": 1.7, "first": werte["first"], "ueber": 0.4, "deckung": "ziegel"}}
	var koerper := [haupt]
	var ab: String = werte["anbau"]
	if ab != "":
		var b2: int = werte["anbau_b"]
		var t2: int = mini(werte["anbau_t"], T)
		var flach: bool = werte["dach"] in ["flach", "kuppel"]
		var k2 := {"id": "anbau", "b": b2, "t": t2, "h": Hausbau.WH, "wand": "bretter", "betretbar": false, "dach": {"form": "flach" if flach else "pult", "hoehe": 0.8, "first": "x", "ueber": 0.25, "deckung": "ziegel"}}
		match ab:
			"links": k2["x"] = -B / 2.0 - b2; k2["d"] = vh
			"rechts": k2["x"] = B / 2.0; k2["d"] = vh
			"beide":
				k2["x"] = -B / 2.0 - b2; k2["d"] = vh; k2["id"] = "anbau_w"
				var k3: Dictionary = k2.duplicate(true)
				k3["x"] = B / 2.0; k3["id"] = "anbau_o"
				koerper.append(k3)
			_: k2["x"] = -b2 / 2.0; k2["d"] = vh + T; k2["b"] = mini(b2, B)
		koerper.append(k2)
	if vh > 0:
		koerper.append({"id": "vorhalle", "art": "arkade", "x": -B / 2.0, "d": 0, "b": B, "t": vh, "h": Hausbau.ARK_H, "betretbar": false, "offen": ["nord"]})
	var tuer_ab := maxi(0, (B - 2) / 2)
	var plan := {"id": id, "name": String(werte["name"]), "koerper": koerper, "tueren": [{"x": -B / 2.0 + tuer_ab + 1, "b": 1, "h": 1.95, "art": "einfach"}], "fenster": []}
	var moebel := []
	for m in MOEBEL.get(werte["art"], []):
		moebel.append({"art": m[0], "x": snappedf(float(m[1]) * (B - 1.2), 0.1), "d": snappedf(float(m[2]) * T, 0.1)})
	plan["innen"] = {"boden": "bretter", "moebel": moebel}
	return plan

func _zeigen() -> void:
	if _vorschau != null:
		_vorschau.queue_free()
	var m: Vector3 = w.kamera.mitte
	var st := stil_an(m.x + 6400.0, m.z + 6400.0)
	hb.wand = st[0]
	hb.deckung = st[1]
	_vorschau = hb.bauen(plan_aus(p))
	_vorschau.position = Vector3(m.x, w.haupt._h(m.x, m.z), m.z)
	add_child(_vorschau)
	if not hb.fehlend.is_empty():
		w.ui.meldung("Bauteile fehlen: " + ", ".join(PackedStringArray(hb.fehlend.slice(0, 4))), true)
	if _ui.has("info"):
		(_ui["info"] as Label).text = "Stil hier: %s-Wände, %s-Dach" % [st[0].capitalize(), st[1].replace("_", " ").capitalize()]

## Zufälliger, aber stimmiger Vorschlag
func wuerfeln() -> void:
	p["breite"] = randi_range(4, 9)
	p["tiefe"] = randi_range(4, mini(8, p["breite"] + 1))
	p["geschosse"] = 1 if randf() < 0.6 else 2
	p["dach"] = ["sattel", "sattel", "walm", "pult"][randi() % 4]
	if p["dach"] == "zelt" and p["breite"] != p["tiefe"]:
		p["dach"] = "sattel"
	p["first"] = "x" if p["breite"] >= p["tiefe"] else "z"
	p["anbau"] = ["", "", "links", "rechts", "hinten"][randi() % 5]
	p["anbau_b"] = randi_range(2, 3)
	p["anbau_t"] = randi_range(2, 3)
	_regler_setzen()
	_neu_bauen = true

## Vorhandenen Bauplan als Startpunkt (nur der Hauptkörper und ein Anbau werden übernommen)
func vorlage(id: String) -> void:
	var d = w.quelle.json(BAUPLAENE)
	if not (d is Dictionary):
		return
	for pl in d["bauplaene"]:
		if String(pl["id"]) != id:
			continue
		var k: Dictionary = pl["koerper"][0]
		p["breite"] = clampi(int(round(float(k["b"]))), 3, 16)
		p["tiefe"] = clampi(int(round(float(k["t"]))), 3, 14)
		p["geschosse"] = clampi(int(round(float(k.get("h", 2.6)) / Hausbau.WH)), 1, 3)
		var dach: Dictionary = k.get("dach", {}) if k.get("dach") is Dictionary else {}
		p["dach"] = String(dach.get("form", "sattel"))
		p["first"] = "z" if String(dach.get("first", "x")) in ["z", "d", "y"] else "x"
		p["anbau"] = ""
		if (pl["koerper"] as Array).size() > 1:
			var k2: Dictionary = pl["koerper"][1]
			p["anbau"] = "hinten" if float(k2.get("d", 0)) >= float(k["t"]) - 0.1 else ("links" if float(k2.get("x", 0)) < float(k.get("x", 0)) else "rechts")
			p["anbau_b"] = clampi(int(round(float(k2["b"]))), 1, 8)
			p["anbau_t"] = clampi(int(round(float(k2["t"]))), 1, 8)
		p["name"] = String(pl.get("name", "Haus")) + " (neu)"
		break
	_regler_setzen()
	_neu_bauen = true

## Speichern: neuer Bauplan + Gebäude-Eintrag; danach in der Welt setzen
func speichern_und_setzen() -> void:
	var bp = w.quelle.json(BAUPLAENE)
	var ob = w.quelle.json(OBJEKTE)
	if not (bp is Dictionary) or not (ob is Dictionary):
		w.ui.meldung("Bibliothek nicht lesbar.", true)
		return
	var vorhanden := {}
	for pl in bp["bauplaene"]:
		vorhanden[String(pl["id"])] = true
	for o in ob["objekte"]:
		vorhanden[String(o["id"])] = true
	var basis := "ws_haus_" + String(p["name"]).to_lower().replace(" ", "_").replace("ä", "ae").replace("ö", "oe").replace("ü", "ue").replace("ß", "ss").validate_filename().left(24)
	var id := basis
	var n := 2
	while vorhanden.has(id):
		id = "%s_%d" % [basis, n]
		n += 1
	var plan := plan_aus(p, id)
	(bp["bauplaene"] as Array).append(plan)
	(ob["objekte"] as Array).append(eintrag(plan))
	w.quelle.json_schreiben(BAUPLAENE, bp, "Haus-Generator: " + String(p["name"]))
	w.quelle.json_schreiben(OBJEKTE, ob, "Haus-Generator: " + String(p["name"]))
	w.bib[id] = eintrag(plan)
	w.modelle.bib[id] = w.bib[id]
	w.modelle.plaene[id] = plan
	w.geaendert_markieren()
	w.ui.modus_setzen("objekte")
	w.platzieren_beginnen(id)
	w.ui.meldung("„%s“ gespeichert. Jetzt in die Welt klicken (R dreht die Tür in alle vier Richtungen)." % String(p["name"]))

## Gebäude-Eintrag der Bibliothek wie werkzeug/welt/gebaeude.py (ohne 2D-Bilder: das Spiel ist 3D; Bild eines ähnlichen Hauses)
static func eintrag(plan: Dictionary) -> Dictionary:
	var kk := []
	var raum := []
	var i := 0
	for k in plan["koerper"]:
		if String(k.get("art", "")) == "arkade":   ## Vorhalle: offen, nur Pfeiler – kein Wandkörper und kein Innenraum
			i += 1
			continue
		kk.append({"x0": k["x"], "x1": float(k["x"]) + float(k["b"]), "y0": -(float(k["d"]) + float(k["t"])), "y1": -float(k["d"]), "voll": not k.get("betretbar", false)})
		if k.get("betretbar", false):
			raum.append({"x0": snappedf(float(k["x"]) + 0.2, 0.01), "x1": snappedf(float(k["x"]) + float(k["b"]) - 0.2, 0.01), "y0": snappedf(-(float(k["d"]) + float(k["t"])) + 0.2, 0.01), "y1": snappedf(-float(k["d"]) - 0.05, 0.01), "koerper": i})
		i += 1
	var tt := []
	var tp := []
	var vd := float((plan["koerper"][0] as Dictionary).get("d", 0))   ## Vorhalle: Tür sitzt um ihre Tiefe weiter hinten
	for t in plan.get("tueren", []):
		tt.append({"x0": float(t["x"]) - float(t["b"]) / 2, "x1": float(t["x"]) + float(t["b"]) / 2, "y": -vd})
		tp.append({"x": t["x"], "y": snappedf(0.6 - vd, 0.01)})
	var mass := {"tisch": [1.2, 0.8], "bett": [1.0, 2.0], "regal": [1.2, 0.4], "fass": [0.6, 0.6], "heu": [1.2, 1.0], "saecke": [0.9, 0.6]}
	var mm := []
	for m in plan.get("innen", {}).get("moebel", []):
		var g: Array = mass.get(m["art"], [0.8, 0.8])
		mm.append({"x0": snappedf(float(m["x"]) - g[0] / 2, 0.001), "x1": snappedf(float(m["x"]) + g[0] / 2, 0.001), "y0": snappedf(-float(m["d"]) - g[1] / 2, 0.001), "y1": snappedf(-float(m["d"]) + g[1] / 2, 0.001)})
	var kol := {"art": "gebaeude", "koerper": kk, "tueren": tt}
	if not mm.is_empty():
		kol["moebel"] = mm
	return {"id": plan["id"], "name": plan["name"], "kategorie": "gebaeude", "bild": "img/welt/gebaeude/raeumlich/dorf_haus_holz_01/gesamt.webp",
		"groesse": [487, 583], "anker": [0.3876, 0.8336], "massstab": 1, "kollision": kol, "tiefe": "fuss", "raum": raum, "tueren": tp,
		"interaktion": {"art": "tuer", "dx": tp[0]["x"], "dy": 0.6, "radius": 1.4} if not tp.is_empty() else null,
		"herkunft": "Haus-Generator der Werkstatt (Bauteile der eigenen Gebäudepipeline des Nutzers); Bild vorläufig"}

# ───────────────────────── Werkzeug-Leiste ─────────────────────────
func ui_bauen(c: VBoxContainer) -> void:
	_ui.clear()
	var t := Label.new()
	t.text = "Haus bauen"
	t.add_theme_font_size_override("font_size", 16)
	c.add_child(t)
	var info := Label.new()
	info.autowrap_mode = TextServer.AUTOWRAP_WORD
	info.custom_minimum_size.x = 220
	c.add_child(info)
	_ui["info"] = info
	var vl := OptionButton.new()
	vl.focus_mode = Control.FOCUS_NONE
	vl.add_item("Vorlage wählen …")
	vl.set_item_metadata(0, "")
	var d = w.quelle.json(BAUPLAENE)
	if d is Dictionary:
		for pl in d["bauplaene"]:
			vl.add_item(String(pl.get("name", pl["id"])))
			vl.set_item_metadata(vl.item_count - 1, String(pl["id"]))
	vl.item_selected.connect(func(i): if String(vl.get_item_metadata(i)) != "": vorlage(String(vl.get_item_metadata(i))))
	c.add_child(vl)
	c.add_child(_knopf("🎲 Würfeln", wuerfeln))
	var g := GridContainer.new()
	g.columns = 2
	c.add_child(g)
	_zahl(g, "Breite (m)", "breite", 3, 16)
	_zahl(g, "Tiefe (m)", "tiefe", 3, 14)
	_zahl(g, "Geschosse", "geschosse", 1, 3)
	_wahl(g, "Dach", "dach", DAECHER)
	_wahl(g, "First", "first", [["x", "längs"], ["z", "quer"]])
	_wahl(g, "Anbau", "anbau", ANBAUTEN)
	_zahl(g, "Anbau Breite", "anbau_b", 1, 8)
	_zahl(g, "Anbau Tiefe", "anbau_t", 1, 8)
	_wahl(g, "Vorhalle", "vorhalle", VORHALLEN)
	_wahl(g, "Art", "art", ARTEN)
	var nl := Label.new()
	nl.text = "Name"
	g.add_child(nl)
	var ne := LineEdit.new()
	ne.text = p["name"]
	ne.text_changed.connect(func(s): p["name"] = s)
	g.add_child(ne)
	_ui["name"] = ne
	var sp := _knopf("💾 Speichern und setzen", speichern_und_setzen)
	sp.add_theme_color_override("font_color", Color(0.7, 1.0, 0.7))
	c.add_child(sp)
	var h := Label.new()
	h.text = "Das Haus steht in der Mitte des Bildes und hat Wand und Dach der Region. Nach dem Speichern klickst du es in die Welt; R dreht es (Tür in alle vier Richtungen)."
	h.autowrap_mode = TextServer.AUTOWRAP_WORD
	h.custom_minimum_size.x = 220
	c.add_child(h)
	_neu_bauen = true

func _knopf(text: String, f: Callable) -> Button:
	var b := Button.new()
	b.text = text
	b.focus_mode = Control.FOCUS_NONE
	b.pressed.connect(f)
	return b

func _zahl(g: GridContainer, text: String, k: String, von: int, bis: int) -> void:
	var l := Label.new()
	l.text = text
	g.add_child(l)
	var s := SpinBox.new()
	s.min_value = von
	s.max_value = bis
	s.step = 1
	s.value = p[k]
	s.value_changed.connect(func(v): p[k] = int(v); _neu_bauen = true)
	g.add_child(s)
	_ui[k] = s

func _wahl(g: GridContainer, text: String, k: String, liste: Array) -> void:
	var l := Label.new()
	l.text = text
	g.add_child(l)
	var o := OptionButton.new()
	o.focus_mode = Control.FOCUS_NONE
	for e in liste:
		o.add_item(e[1])
		o.set_item_metadata(o.item_count - 1, e[0])
		if e[0] == p[k]:
			o.select(o.item_count - 1)
	o.item_selected.connect(func(i): p[k] = String(o.get_item_metadata(i)); _neu_bauen = true)
	g.add_child(o)
	_ui[k] = o

func _regler_setzen() -> void:
	for k in _ui:
		var c = _ui[k]
		if not is_instance_valid(c):
			continue
		if c is SpinBox:
			(c as SpinBox).set_value_no_signal(p[k])
		elif c is OptionButton:
			for i in (c as OptionButton).item_count:
				if String((c as OptionButton).get_item_metadata(i)) == String(p[k]):
					(c as OptionButton).select(i)
		elif c is LineEdit and k == "name":
			(c as LineEdit).text = p["name"]
