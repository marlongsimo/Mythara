extends Control
## Handelskontor (Großmarkt; Server: server/src/markt.ts, shared/kontor.ts; Konzept doku/konzepte/handelskontor.md, Nutzer 30.11./16.12.).
## Links die eigenen Aufträge (6 Plätze, Kauf und Verkauf; Antippen = zurückziehen), rechts „Neuer Auftrag“ (Kauf/Verkauf, Gegenstand, Menge, Preis je Stück
## mit Richtpreis / −5 % / +5 %, kleiner Preisverlauf, Gesamtsumme), unten die Ablage (Antippen: in den Rucksack – große Mengen als Lagerschein – oder in die Bank).
## Daten: Spielzustand.markt (stand) und Spielzustand.markt_buch[g] (buch); senden über Netz.markt_senden({tat, …}). Nur am Kontor (der Server prüft).
## Öffnen: hud.fenster_oeffnen("kontor", "kontor"). Besitzer: HUD.
signal schliessen
static func titel() -> String: return "Handelskontor"
static func frei() -> bool: return true

const P := 3.0
const RAND := 14.0
const B := 620.0
const H := 332.0
const X0 := 16.0
const GRUEN := Color("8fe07a")
const BLAU := Color("7fb4ff")
const GOLD := Color("ffd36a")
var daten: Dictionary = {}
var _wurzel: Control
## Eingabe des neuen Auftrags
var _art := "verkauf"
var _g := ""
var _menge := 1
var _preis := 0

func _ready() -> void:
	theme = Riftmere.theme()
	var hud := GhHilfe.hud_von(self)
	position = Vector2.ZERO
	size = hud.size if hud != null else get_viewport().get_visible_rect().size
	RTafel.abdunkeln(self, RTafel.DUNKEL, func(): schliessen.emit())
	if Spielzustand.has_signal("markt_geaendert"):
		Spielzustand.markt_geaendert.connect(func(): if is_inside_tree(): _bauen())
	_g = String(daten.get("g", ""))
	_art = String(daten.get("art", "verkauf"))
	_menge = int(daten.get("menge", 1))
	_preis = int(daten.get("preis", 0))
	_bauen()
	if Netz.has_method("markt_senden") and daten.get("ohne_netz") != true:
		Netz.markt_senden({"tat": "stand"})

func _unhandled_key_input(e: InputEvent) -> void:
	if e is InputEventKey and e.pressed and e.keycode == KEY_ESCAPE:
		get_viewport().set_input_as_handled()
		schliessen.emit()

func _stand() -> Dictionary:
	return Spielzustand.markt if Spielzustand.markt is Dictionary else {}

func _buch(g: String) -> Dictionary:
	return (Spielzustand.markt_buch as Dictionary).get(g, {}) if Spielzustand.markt_buch is Dictionary else {}

static func zahl(n: int) -> String:
	var s := str(absi(n))
	var aus := ""
	while s.length() > 3:
		aus = "." + s.substr(s.length() - 3) + aus
		s = s.substr(0, s.length() - 3)
	return ("-" if n < 0 else "") + s + aus

# ── Bausteine ──
func _text(inh: Control, variante: String, text: String, pos: Vector2, breite: float, farbe := Color(), ausr := HORIZONTAL_ALIGNMENT_LEFT) -> Label:
	var l := RTafel.label(variante, text, pos, breite, ausr)
	if farbe != Color():
		l.add_theme_color_override("font_color", farbe)
	l.clip_text = true
	inh.add_child(l)
	return l

func _bild(inh: Control, g: String, r: Rect2) -> void:
	var tr := TextureRect.new()
	tr.texture = Bhl.ding_tex(g)
	tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	tr.position = r.position * P
	tr.size = r.size * P
	tr.mouse_filter = Control.MOUSE_FILTER_IGNORE
	inh.add_child(tr)

func _knopf(inh: Control, r: Rect2, text: String, variante: String, tat: Callable, meta := "") -> Button:
	var k := RTafel.knopf(variante, r, 3.0)
	k.text = text
	k.clip_text = true
	if text.length() > 14:
		k.add_theme_font_size_override("font_size", int(theme.get_font_size("font_size", variante) * 0.8))
	k.pressed.connect(tat)
	if meta != "":
		k.set_meta(meta, true)
	inh.add_child(k)
	return k

# ── Aufbau ──
func _bauen() -> void:
	if _wurzel and is_instance_valid(_wurzel):
		_wurzel.queue_free()
	var inh := RTafel.tafel(self, "SetRahmen", Vector2(B, H), RAND)
	_wurzel = inh.get_parent()
	var st := _stand()
	var kontor: Dictionary = st.get("kontor", {}) if st.get("kontor") is Dictionary else {}
	inh.add_child(RTafel.label("BwTitel", Tx.t("Handelskontor") + ((" · " + String(kontor.get("name", ""))) if kontor.has("name") else ""), Vector2(X0, 12.0), B - 2.0 * X0, HORIZONTAL_ALIGNMENT_CENTER))
	RTafel.zierlinie(inh, B * 0.5 - 126.5, 38.0, 253.1)
	var z := RTafel.knopf("SetZu", Rect2(B - 31.0, 6.6, 21.3, 21.3), 3.0)
	z.text = "✕"
	z.pressed.connect(func(): schliessen.emit())
	inh.add_child(z)
	_auftraege(inh, st)
	_neu(inh)
	_ablage(inh, st)

## Links: die eigenen Aufträge (2 × 3 Karten)
func _auftraege(inh: Control, st: Dictionary) -> void:
	var liste: Array = st.get("auftraege", []) if st.get("auftraege") is Array else []
	var plaetze := int(st.get("plaetze", 6))
	_text(inh, "BwName", Tx.t("Deine Aufträge") + "  %d / %d" % [liste.size(), plaetze], Vector2(X0, 46.0), 280.0)
	var kb := 136.0
	var kh := 56.0
	for i in plaetze:
		var x := X0 + (i % 2) * (kb + 6.0)
		var y := 64.0 + (i / 2) * (kh + 6.0)
		inh.add_child(RTafel.panel("BwKarte", Rect2(x, y, kb, kh), 0.0))
		if i >= liste.size():
			_text(inh, "BwText", Tx.t("+ freier Platz"), Vector2(x, y + kh * 0.5 - 7.0), kb, Color("8a7a5a"), HORIZONTAL_ALIGNMENT_CENTER)
			continue
		var a: Dictionary = liste[i]
		var g := String(a.get("g", ""))
		var verkauf := String(a.get("art", "")) == "verkauf"
		_bild(inh, g, Rect2(x + 6.0, y + 8.0, 40.0, 40.0))
		_text(inh, "BwText", Tx.t("Verkauf") if verkauf else Tx.t("Kauf"), Vector2(x + 50.0, y + 5.0), kb - 54.0, GRUEN if verkauf else BLAU)
		_text(inh, "BwText", Bhl.name_von(g), Vector2(x + 50.0, y + 18.0), kb - 54.0, Color("f3e3b5"))
		_text(inh, "BwText", "%s / %s · %s ◆" % [zahl(int(a.get("rest", 0))), zahl(int(a.get("menge", 0))), zahl(int(a.get("preis", 0)))], Vector2(x + 50.0, y + 32.0), kb - 54.0, GOLD)
		var id = a.get("id")
		var k := Button.new()
		k.flat = true
		k.focus_mode = Control.FOCUS_NONE
		k.position = Vector2(x, y) * P
		k.size = Vector2(kb, kh) * P
		k.set_meta("auftrag", true)
		k.pressed.connect(func(): _menue(Bhl.name_von(g), [{"text": Tx.t("Zurückziehen (Rest in die Ablage)"), "sym": "↩", "haupt": true, "tat": func(): Netz.markt_senden({"tat": "zurueck", "id": id})}], g))
		inh.add_child(k)

## Rechts: neuer Auftrag
func _neu(inh: Control) -> void:
	var x := 310.0
	var w := B - X0 - x
	inh.add_child(RTafel.panel("BwKarte", Rect2(x, 46.0, w, 196.0), 0.0))
	_text(inh, "BwName", Tx.t("Neuer Auftrag"), Vector2(x + 8.0, 50.0), w - 16.0)
	# Kauf / Verkauf
	var hb := (w - 24.0) * 0.5
	_knopf(inh, Rect2(x + 8.0, 68.0, hb, 20.0), Tx.t("Verkaufen"), "BwJa" if _art == "verkauf" else "BwNein", func(): _art = "verkauf"; _bauen(), "art_verkauf")
	_knopf(inh, Rect2(x + 16.0 + hb, 68.0, hb, 20.0), Tx.t("Kaufen"), "BwJa" if _art == "kauf" else "BwNein", func(): _art = "kauf"; _bauen(), "art_kauf")
	# Gegenstand
	var buch := _buch(_g)
	if _g != "":
		_bild(inh, _g, Rect2(x + 8.0, 94.0, 30.0, 30.0))
		_text(inh, "BwName", Bhl.name_von(_g), Vector2(x + 42.0, 95.0), w - 50.0, Color("f3e3b5"))
		var bv: Array = buch.get("verkauf", []) if buch.get("verkauf") is Array else []
		var bk: Array = buch.get("kauf", []) if buch.get("kauf") is Array else []
		var info := Tx.t("Angebot ab %s ◆") % zahl(int(bv[0].preis)) if not bv.is_empty() else Tx.t("kein Angebot")
		info += "  ·  " + (Tx.t("Gesuch bis %s ◆") % zahl(int(bk[0].preis)) if not bk.is_empty() else Tx.t("kein Gesuch"))
		_text(inh, "BwText", info, Vector2(x + 42.0, 110.0), w - 50.0, Color("b9a57c"))
	_knopf(inh, Rect2(x + w - 74.0, 94.0, 66.0, 16.0), Tx.t("Wählen"), "BwNein", _waehlen, "waehlen")
	# Menge
	_text(inh, "BwText", Tx.t("Menge"), Vector2(x + 8.0, 132.0), 60.0, Color("cdb98a"))
	_knopf(inh, Rect2(x + 64.0, 129.0, 20.0, 18.0), "−", "BwNein", func(): _menge = maxi(1, _menge - _schritt()); _bauen())
	_text(inh, "BwName", zahl(_menge), Vector2(x + 86.0, 131.0), 70.0, GOLD, HORIZONTAL_ALIGNMENT_CENTER)
	_knopf(inh, Rect2(x + 158.0, 129.0, 20.0, 18.0), "+", "BwNein", func(): _menge = mini(100000, _menge + _schritt()); _bauen())
	# Preis je Stück
	var richt = buch.get("richtpreis")
	_text(inh, "BwText", Tx.t("Preis je Stück"), Vector2(x + 8.0, 156.0), 80.0, Color("cdb98a"))
	_text(inh, "BwName", zahl(_preis) + " ◆", Vector2(x + 86.0, 155.0), 70.0, GOLD, HORIZONTAL_ALIGNMENT_CENTER)
	_knopf(inh, Rect2(x + 8.0, 174.0, 82.0, 18.0), Tx.t("Richtpreis"), "BwNein", func(): if richt != null: _preis = int(richt); _bauen(), "richtpreis")
	_knopf(inh, Rect2(x + 94.0, 174.0, 40.0, 18.0), "−5 %", "BwNein", func(): _preis = maxi(1, int(floor(_preis * 0.95))); _bauen(), "minus5")
	_knopf(inh, Rect2(x + 138.0, 174.0, 40.0, 18.0), "+5 %", "BwNein", func(): _preis = maxi(1, int(ceil(_preis * 1.05))); _bauen(), "plus5")
	# kleiner Preisverlauf
	_verlauf(inh, Rect2(x + 186.0, 128.0, w - 194.0, 64.0), buch.get("verlauf", []) if buch.get("verlauf") is Array else [], richt)
	# Summe und Einstellen
	var summe := _menge * _preis
	_text(inh, "BwText", (Tx.t("Gesamt: %s ◆ (wird zurückgehalten)") if _art == "kauf" else Tx.t("Gesamt: %s ◆")) % zahl(summe), Vector2(x + 8.0, 198.0), w - 16.0, Color("f3e3b5"))
	var ok := _g != "" and _menge >= 1 and _preis >= 1
	var e := _knopf(inh, Rect2(x + 8.0, 215.0, w - 16.0, 22.0), Tx.t("Auftrag einstellen"), "BwJa", func():
		Netz.markt_senden({"tat": "einstellen", "art": _art, "g": _g, "menge": _menge, "preis": _preis}), "einstellen")
	e.disabled = not ok

func _schritt() -> int:
	return 10 if _menge >= 10 else 1

func _verlauf(inh: Control, r: Rect2, verlauf: Array, richt) -> void:
	var c := Control.new()
	c.position = r.position * P
	c.size = r.size * P
	c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var preise: Array = verlauf.map(func(v): return float(v.get("preis", 0)))
	c.draw.connect(func():
		var sb := StyleBoxFlat.new()
		sb.bg_color = Color(0.06, 0.04, 0.02, 0.6)
		sb.border_color = Color("5a4528")
		sb.set_border_width_all(2)
		sb.set_corner_radius_all(8)
		c.draw_style_box(sb, Rect2(Vector2.ZERO, c.size))
		if preise.size() < 2:
			return
		var lo: float = preise.min()
		var hi: float = preise.max()
		if hi - lo < 1.0:
			hi = lo + 1.0
		var pts := PackedVector2Array()
		for i in preise.size():
			pts.append(Vector2(8.0 + (c.size.x - 16.0) * float(i) / float(preise.size() - 1), c.size.y - 10.0 - (c.size.y - 20.0) * (float(preise[i]) - lo) / (hi - lo)))
		if richt != null:
			var ry: float = c.size.y - 10.0 - (c.size.y - 20.0) * clampf((float(richt) - lo) / (hi - lo), 0.0, 1.0)
			c.draw_dashed_line(Vector2(6, ry), Vector2(c.size.x - 6.0, ry), Color(1, 0.83, 0.42, 0.5), 2.0, 8.0)
		c.draw_polyline(pts, Color("8fe07a"), 3.0, true))
	inh.add_child(c)
	_text(inh, "BwText", Tx.t("Preisverlauf"), Vector2(r.position.x + 4.0, r.position.y + 1.0), r.size.x - 8.0, Color("8a7a5a"))

## Unten: die Ablage (gekaufte Ware, Erlöse, zurückgezogene Reste)
func _ablage(inh: Control, st: Dictionary) -> void:
	var ab: Array = st.get("ablage", []) if st.get("ablage") is Array else []
	var y := 250.0
	_text(inh, "BwName", Tx.t("Ablage"), Vector2(X0, y), 100.0)
	if ab.is_empty():
		_text(inh, "BwText", Tx.t("leer – hier landen gekaufte Ware, Erlöse und zurückgezogene Reste"), Vector2(X0 + 70.0, y + 2.0), B - 2.0 * X0 - 70.0, Color("8a7a5a"))
		return
	for i in mini(ab.size(), 11):
		var e: Dictionary = ab[i]
		var g := String(e.get("g", ""))
		var n := int(e.get("n", 0))
		var x := X0 + i * 53.0
		inh.add_child(RTafel.panel("BwKarte", Rect2(x, y + 18.0, 48.0, 48.0), 0.0))
		_bild(inh, g, Rect2(x + 6.0, y + 24.0, 36.0, 36.0))
		var mt := Bhl.menge_text(n)
		_text(inh, "BwText", String(mt[0]), Vector2(x + 3.0, y + 19.0), 42.0, GOLD)
		var k := Button.new()
		k.flat = true
		k.focus_mode = Control.FOCUS_NONE
		k.position = Vector2(x, y + 18.0) * P
		k.size = Vector2(48.0, 48.0) * P
		k.set_meta("ablage", true)
		k.pressed.connect(func(): _menue("%s × %s" % [zahl(n), Bhl.name_von(g)], [
			{"text": Tx.t("In den Rucksack"), "sym": "🎒", "haupt": true, "tat": func(): Netz.markt_senden({"tat": "abholen", "g": g, "ziel": "rucksack"})},
			{"text": Tx.t("In die Bank"), "sym": "🏦", "tat": func(): Netz.markt_senden({"tat": "abholen", "g": g, "ziel": "bank"})}], g))
		inh.add_child(k)

## g: Gegenstand – dann hängt die App die Server-Einträge an (ding, platz „markt“, Gegenstand-Info #694)
func _menue(kopf: String, akt: Array, g := "") -> void:
	var h := GhHilfe.hud_von(self)
	if h == null or not h.has_method("fenster_oeffnen"):
		return
	var p: Vector2 = h.get_local_mouse_position()
	var zeig := func(a: Array): h.fenster_oeffnen("aktionsmenue", "aktionsmenue", {"x": p.x, "y": p.y, "gruppen": [{"kopf": kopf, "farbe": GOLD, "aktionen": a}]})
	if g == "":
		zeig.call(akt)
	else:
		FigurenMenue.ding_anhaengen("markt", g, akt, zeig)

## Gegenstand wählen: Verkauf = was im Rucksack liegt (handelbar), Kauf = alles Handelbare aus Rucksack und Bank (Suche folgt)
func _waehlen() -> void:
	var ids: Array = []
	for p in Spielzustand.inventar.get("plaetze", []):
		var id := String(p.get("id", ""))
		if id != "" and id != "splitter" and id != "lichtmarke" and not ids.has(id):
			ids.append(id)
	if _art == "kauf":
		for b in (Spielzustand.inventar.get("roh", {}) as Dictionary).get("bank", []) if Spielzustand.inventar.get("roh") is Dictionary else []:
			var bid := String(b[0]) if b is Array and not b.is_empty() else ""
			if bid != "" and bid != "splitter" and not ids.has(bid):
				ids.append(bid)
	var akt: Array = []
	for id in ids.slice(0, 12):
		var gid: String = id
		akt.append({"text": Bhl.name_von(gid), "sym": "📦", "tat": func():
			_g = gid
			Netz.markt_senden({"tat": "buch", "g": gid})
			_bauen()})
	if akt.is_empty():
		akt.append({"text": Tx.t("Nichts zum Handeln im Rucksack"), "sym": "✖", "tat": func(): pass})
	_menue(Tx.t("Gegenstand wählen"), akt)

static func testdaten(_v: String) -> Dictionary:
	Spielzustand.markt = {"tat": "stand", "kontor": {"id": "sandwaage", "name": "Sandwaage"}, "plaetze": 6,
		"auftraege": [{"id": 1, "art": "verkauf", "g": "stamm_eibe", "menge": 200, "rest": 140, "preis": 38},
			{"id": 2, "art": "kauf", "g": "erz_eisen", "menge": 500, "rest": 500, "preis": 21},
			{"id": 3, "art": "verkauf", "g": "eisenwachthelm_episch", "menge": 1, "rest": 1, "preis": 48000}],
		"ablage": [{"g": "splitter", "n": 2280}, {"g": "erz_kupfer", "n": 120}]}
	Spielzustand.markt_buch = {"stamm_eibe": {"tat": "buch", "g": "stamm_eibe", "verkauf": [{"preis": 36, "menge": 80}], "kauf": [{"preis": 33, "menge": 300}], "richtpreis": 35,
		"verlauf": [{"preis": 31}, {"preis": 33}, {"preis": 32}, {"preis": 35}, {"preis": 37}, {"preis": 34}, {"preis": 36}, {"preis": 35}]}}
	return {"g": "stamm_eibe", "art": "verkauf", "menge": 60, "preis": 35, "ohne_netz": true}
