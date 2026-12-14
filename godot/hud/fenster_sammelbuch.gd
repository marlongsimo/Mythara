extends Control
## Sammelbuch (sammelbuch.ts, #ez-sammelbuch in index.html) im Theme-Look (Varianten „Sb…“): großes Fenster in der Mitte auf abgedunkeltem Bild;
## oben Gesamtfortschritt, Reiter Bosse · Gegner · Quests · Pets, links die Seiten mit „hat / von“, rechts die Plätze als Raster. Gesammeltes in Farbe,
## Fehlendes grau. Antippen eines Platzes zeigt unten Datum und Anzahl. Esc, ✕ oder Tippen daneben schließt.
## Öffnen: hud.fenster_oeffnen("sammelbuch", "sammelbuch", daten). `daten` (Dictionary; sonst Spielzustand.sammelbuch im selben Format):
##   reiter: "bosse"|"gegner"|"quests"|"pets"      seite: id der gewählten Seite
##   gesamt: [hat, von]      zaehler: {bosse: [h, v], gegner: [h, v], quests: [h, v], pets: [h, v]}      hinweis: String
##   seiten: {bosse: [S…], gegner: [S…]}  mit S = {id, name, stufe, doppelt: bool (dann steht „St. n“ dabei), haben, von,
##                                               siege, bestzeit: "1:12", am: "9.12.2026" (nur Bosse),
##                                               plaetze: [{id, name, bild: Texture2D|Pfad, hat: bool, anzahl: int, am: String}]}
##   quests: [{titel, fertig: bool, am: String}]      pets: [{id, name, bild, hat: bool, am: String}]
## Namen/Texte kommen übersetzt von der Fassung des Aufrufers (Tx.t wird zusätzlich angewandt).
## Aktionen: Netz.sammelbuch_laden() beim Öffnen (wenn vorhanden; der Server liefert den frischen Stand in Spielzustand.sammelbuch).
## Besitzer: HUD (Fenster sammelbuch).
signal schliessen
static func titel() -> String: return "Sammelbuch"
static func frei() -> bool: return true

const P := 3.0
const RAND := 14.0
const KASTEN := Vector2(549.3, 378.9)
const X0 := 9.5
const INNEN := 530.3               ## Breite der Reiter/Hinweise/Panels über die ganze Kastenbreite
const TAB_Y := 32.0
const TAB_H := 22.4
const INHALT_Y := 57.3
const INHALT_H := 295.4
const LINKS_B := 112.7
const RECHTS_X := 129.2
const RECHTS_B := 410.6
const ZEILE_H := 19.4
const ZEILE_P := 19.6
const PL_H := 43.6                 ## Platz (eine Namenszeile); bei zwei Zeilen +8,5
const PL_ZEILE := 8.5
const PL_MIN := 45.07
const PL_GAP := 4.2
static var _merk: Dictionary = {}
static var _stand_reiter := "bosse"
static var _stand_seite := {}
var daten: Dictionary = {}
var _reiter := "bosse"
var _seite := ""
var _wahl := ""
var _wurzel: Control

func _ready() -> void:
	theme = Riftmere.theme()
	var hud := GhHilfe.hud_von(self)
	position = Vector2.ZERO
	size = hud.size
	if daten.is_empty():
		daten = _merk
	if daten.is_empty():
		var d = Spielzustand.get("sammelbuch")
		daten = d if d is Dictionary else {}
	_merk = daten
	_reiter = String(daten.get("reiter", _stand_reiter))
	_seite = String(daten.get("seite", _stand_seite.get(_reiter, "")))
	_wahl = String(daten.get("wahl", ""))
	if Netz.has_method("sammelbuch_laden"):
		Netz.call("sammelbuch_laden")
	RTafel.abdunkeln(self, Color(8.0 / 255, 6.0 / 255, 4.0 / 255, 0.5), _zu)
	_bauen()

func _zu() -> void:
	_stand_reiter = _reiter
	schliessen.emit()

func _unhandled_key_input(e: InputEvent) -> void:
	if e is InputEventKey and e.pressed and e.keycode == KEY_ESCAPE:
		get_viewport().set_input_as_handled()
		_zu()

## Theme-Variante für „h / v“: grau, teilweise gelb, voll grün
func _av(prefix: String, a) -> String:
	var h := int(a[0]) if a is Array and a.size() > 1 else 0
	var v := int(a[1]) if a is Array and a.size() > 1 else 0
	return prefix + ("Voll" if (v > 0 and h >= v) else ("Teil" if h > 0 else ""))

func _at(a) -> String:
	return "%d / %d" % [int(a[0]) if a is Array and a.size() > 1 else 0, int(a[1]) if a is Array and a.size() > 1 else 0]

func _tw(variante: String, s: String) -> float:   # Textbreite in Punkten
	var f: Font = theme.get_font("font", variante)
	return f.get_string_size(s, HORIZONTAL_ALIGNMENT_LEFT, -1, theme.get_font_size("font_size", variante)).x / P

func _bauen() -> void:
	if _wurzel and is_instance_valid(_wurzel):
		_wurzel.queue_free()
	var inh := RTafel.tafel(self, "SbRahmen", KASTEN, RAND)
	_wurzel = inh.get_parent()
	# Kopf
	inh.add_child(RTafel.label("SbTitel", Tx.t("Sammelbuch"), Vector2(X0, 9.3)))
	var ges = daten.get("gesamt", [0, 0])
	var gz := _at(ges)
	var gzb := _tw(_av("SbEm", ges), gz)
	inh.add_child(RTafel.label(_av("SbEm", ges), gz, Vector2(511.9 - gzb, 12.6)))
	var gt := Tx.t("Gesammelt") + " "
	inh.add_child(RTafel.label("SbGes", gt, Vector2(511.9 - gzb - _tw("SbGes", gt), 12.6)))
	var x := RTafel.knopf("SbZu", Rect2(520.1, 7.9, 19.7, 19.7), 2.65)
	x.text = "✕"
	x.pressed.connect(_zu)
	inh.add_child(x)
	# Reiter
	var z: Dictionary = daten.get("zaehler", {})
	var namen := [["bosse", "Bosse"], ["gegner", "Gegner"], ["quests", "Quests"], ["pets", "Pets"]]
	var tb := (INNEN - 3.0 * 3.5) / 4.0
	for i in 4:
		var k: String = namen[i][0]
		var an := _reiter == k
		var b := RTafel.knopf("SbReiterAn" if an else "SbReiter", Rect2(X0 + i * (tb + 3.5), TAB_Y, tb, TAB_H), 2.6)
		var lt := Tx.t(namen[i][1]).to_upper()
		var rv := "SbRTextAn" if an else "SbRText"
		var a = z.get(k, [0, 0])
		var av := _av("SbRAnteil", a)
		var lw := _tw(rv, lt)
		var aw := _tw(av, _at(a))
		var x0 := (tb - (lw + 2.3 + aw)) * 0.5 + 2.6
		b.add_child(RTafel.label(rv, lt, Vector2(x0, 2.6 + 5.6)))
		b.add_child(RTafel.label(av, _at(a), Vector2(x0 + lw + 2.3, 2.6 + 6.8)))
		b.pressed.connect(func():
			_reiter = k
			_wahl = ""
			_seite = String(_stand_seite.get(k, ""))
			_bauen.call_deferred())
		inh.add_child(b)
	# Hinweisband
	var cy := INHALT_Y
	var ch := INHALT_H
	var hin := String(daten.get("hinweis", ""))
	if hin != "":
		var hb := RTafel.panel("SbHinweisBox", Rect2(X0, INHALT_Y, INNEN, 17.1), 0.0)
		inh.add_child(hb)
		inh.add_child(RTafel.label("SbHinweis", Tx.t(hin), Vector2(X0 + 5.6, INHALT_Y + 3.3), INNEN - 11.2))
		cy += 17.1 + 4.2
		ch -= 17.1 + 4.2
	# Seiten links, Inhalt rechts
	var seiten: Array = daten.get("seiten", {}).get(_reiter, [])
	var S: Dictionary = {}
	var rx := X0
	var rb := INNEN
	if _reiter == "bosse" or _reiter == "gegner":
		rx = RECHTS_X
		rb = RECHTS_B
		var ok := false
		for s in seiten:
			if String(s.get("id", "")) == _seite:
				ok = true
		if not ok and seiten.size() > 0:
			_seite = String(seiten[0].get("id", ""))
		_stand_seite[_reiter] = _seite
		_links(inh, seiten, cy, ch)
		for s in seiten:
			if String(s.get("id", "")) == _seite:
				S = s
	inh.add_child(RTafel.panel("SbPanel", Rect2(rx, cy, rb, ch)))
	var sc := ScrollContainer.new()
	sc.position = Vector2(rx + 0.7, cy + 0.7) * P
	sc.size = Vector2(rb - 1.4, ch - 1.4) * P
	sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	sc.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_SHOW_NEVER
	inh.add_child(sc)
	var fl := Control.new()
	fl.mouse_filter = Control.MOUSE_FILTER_PASS
	sc.add_child(fl)
	var ih := 0.0
	var br := rb - 1.4
	if _reiter == "quests":
		ih = _quests(fl, br)
	elif _reiter == "pets":
		ih = _raster(fl, Tx.t("Pets"), daten.get("zaehler", {}).get("pets", [0, 0]), [], daten.get("pets", []), br)
	else:
		var kopf: Array = []
		if _reiter == "bosse":
			kopf = [[Tx.t("Siege"), str(int(S.get("siege", 0)))], [Tx.t("Bestzeit"), String(S.get("bestzeit", "–"))], [Tx.t("Erster Sieg"), String(S.get("am", "–"))]]
		else:
			kopf = [[Tx.t("Stufe"), str(int(S.get("stufe", 0)))]]
		ih = _raster(fl, Tx.t(String(S.get("name", ""))), [int(S.get("haben", 0)), int(S.get("von", 0))], kopf, S.get("plaetze", []), br)
	fl.custom_minimum_size = Vector2(br, ih) * P
	_fuss(inh, S)

func _links(inh: Control, seiten: Array, cy: float, ch: float) -> void:
	inh.add_child(RTafel.panel("SbPanel", Rect2(X0, cy, LINKS_B, ch)))
	var sc := ScrollContainer.new()
	sc.position = Vector2(X0 + 0.7, cy + 0.7) * P
	sc.size = Vector2(LINKS_B - 1.4, ch - 1.4) * P
	sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	sc.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_SHOW_NEVER
	inh.add_child(sc)
	var fl := Control.new()
	fl.custom_minimum_size = Vector2((LINKS_B - 1.4) * P, (5.6 + seiten.size() * ZEILE_P) * P)
	fl.mouse_filter = Control.MOUSE_FILTER_PASS
	sc.add_child(fl)
	var bw := LINKS_B - 1.4 - 5.6
	for i in seiten.size():
		var s: Dictionary = seiten[i]
		var an := String(s.get("id", "")) == _seite
		var a := [int(s.get("haben", 0)), int(s.get("von", 0))]
		var voll: bool = a[1] > 0 and a[0] >= a[1]
		var y := 2.8 + i * ZEILE_P
		var id := String(s.get("id", ""))
		var b := Button.new()
		b.flat = true
		b.focus_mode = Control.FOCUS_NONE
		b.position = Vector2(2.8, y) * P
		b.size = Vector2(bw, ZEILE_H) * P
		b.pressed.connect(func():
			_seite = id
			_stand_seite[_reiter] = id
			_wahl = ""
			_bauen.call_deferred())
		fl.add_child(b)
		if an:
			fl.add_child(RTafel.panel("SbSeiteAn", Rect2(2.8, y, bw, ZEILE_H)))
			fl.move_child(b, fl.get_child_count() - 1)
		var nv := "SbSeiteAn" if an else ("SbSeiteVoll" if voll else "SbSeite")
		var nm := Tx.t(String(s.get("name", "")))
		var av := _av("SbSAnteil", a)
		var aw := _tw(av, _at(a))
		var maxw := bw - 9.8 - aw - 2.2
		var l := RTafel.label(nv, nm, Vector2(4.9, 4.2), maxw)
		l.clip_text = true
		l.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
		b.add_child(l)
		b.add_child(RTafel.label(av, _at(a), Vector2(bw - 4.9 - aw, 5.2)))
		if s.get("doppelt", false):
			var nw := _tw(nv, nm)
			if nw + 2.0 < maxw:
				b.add_child(RTafel.label("SbAnteil", Tx.t("St. {1}", [int(s.get("stufe", 0))]), Vector2(4.9 + nw + 2.0, 5.4)))

func _raster(fl: Control, titel_s: String, anteil, kopf: Array, plaetze: Array, br: float) -> float:
	fl.add_child(RTafel.label("SbH3", titel_s, Vector2(7.0, 5.0)))
	fl.add_child(RTafel.label(_av("SbH3Anteil", anteil), _at(anteil), Vector2(7.0 + _tw("SbH3", titel_s) + 4.2, 6.9)))
	var y := 24.0
	if kopf.size() > 0:
		var x := 7.0
		for k in kopf:
			var lt := String(k[0]) + " "
			fl.add_child(RTafel.label("SbWerte", lt, Vector2(x, y)))
			var lw := _tw("SbWerte", lt)
			fl.add_child(RTafel.label("SbWerteB", String(k[1]), Vector2(x + lw, y)))
			x += lw + _tw("SbWerteB", String(k[1])) + 9.9
		y += 15.8
	var w := br - 14.0
	var cols := maxi(1, int(floor((w + PL_GAP) / (PL_MIN + PL_GAP))))
	var cw := (w - (cols - 1) * PL_GAP) / cols
	var f: Font = theme.get_font("font", "SbPName")
	var fs := theme.get_font_size("font_size", "SbPName")
	var i := 0
	while i < plaetze.size():
		# Zeilenhöhe: zwei Namenszeilen machen die ganze Reihe höher
		var zwei := false
		for j in range(i, mini(i + cols, plaetze.size())):
			var nm := Tx.t(String(plaetze[j].get("name", ""))).replace("-", "-​")
			if f.get_multiline_string_size(nm, HORIZONTAL_ALIGNMENT_CENTER, (cw - 6.3) * P, fs).y > fs * 1.5:
				zwei = true
		var rh := PL_H + (PL_ZEILE if zwei else 0.0)
		for j in range(i, mini(i + cols, plaetze.size())):
			_platz(fl, plaetze[j], Rect2(7.0 + (j - i) * (cw + PL_GAP), y, cw, rh))
		y += rh + PL_GAP
		i += cols
	return y + 1.4

func _platz(fl: Control, p: Dictionary, r: Rect2) -> void:
	var hat: bool = p.get("hat", false)
	var id := String(p.get("id", ""))
	var an := _wahl == id
	var pad := 4.5 if an else 2.7
	var b := RTafel.knopf("SbPlatzAn" if an else ("SbPlatzHat" if hat else "SbPlatz"), r, pad)
	fl.add_child(b)
	var off := Vector2(pad, pad) * P            # Ursprung des Platzes innerhalb des Knopfs
	var t := FZier.tex_aus(p.get("bild", null))
	if t:
		var im := TextureRect.new()
		im.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		im.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		im.texture = t
		im.position = off + Vector2((r.size.x - 25.4) * 0.5, 4.6) * P
		im.size = Vector2(25.4, 25.4) * P
		im.mouse_filter = Control.MOUSE_FILTER_IGNORE
		if not hat:
			im.material = FZier.grau_material()
		b.add_child(im)
	if hat and int(p.get("anzahl", 0)) > 1:
		var n := RTafel.label("SbMenge", "%d" % int(p["anzahl"]), Vector2(pad + 3.5, pad + 2.0))
		b.add_child(n)
	var nm := Tx.t(String(p.get("name", ""))).replace("-", "-​")   # Umbruch auch nach Bindestrich (wie im Browser)
	var l := RTafel.label("SbPNameHat" if hat else "SbPName", nm, Vector2(pad + 3.2, pad + 31.4), r.size.x - 6.4, HORIZONTAL_ALIGNMENT_CENTER)
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.max_lines_visible = 2
	b.add_child(l)
	b.pressed.connect(func():
		_wahl = "" if _wahl == id else id
		_bauen.call_deferred())

func _quests(fl: Control, br: float) -> float:
	var a = daten.get("zaehler", {}).get("quests", [0, 0])
	var tt := Tx.t("Quests")
	fl.add_child(RTafel.label("SbH3", tt, Vector2(7.0, 5.0)))
	fl.add_child(RTafel.label(_av("SbH3Anteil", a), _at(a), Vector2(7.0 + _tw("SbH3", tt) + 4.2, 6.9)))
	var y := 24.0
	var w := br - 14.0
	for q in daten.get("quests", []):
		var fertig: bool = q.get("fertig", false)
		if fertig:
			fl.add_child(RTafel.panel("SbQuestHat", Rect2(7.0, y, w, 18.3), 0.0))
			fl.add_child(RTafel.label("SbQHaken", "✔", Vector2(7.0 + 4.2, y + 3.3)))
		fl.add_child(RTafel.label("SbQHat" if fertig else "SbQ", Tx.t(String(q.get("titel", ""))), Vector2(7.0 + 4.2 + 11.3 + 5.6, y + 3.3)))
		if String(q.get("am", "")) != "" or fertig:
			var ds := String(q.get("am", "")) if String(q.get("am", "")) != "" else Tx.t("erledigt")
			fl.add_child(RTafel.label("SbQDatum", ds, Vector2(7.0, y + 4.6), w - 4.2, HORIZONTAL_ALIGNMENT_RIGHT))
		y += 20.4
	return y + 4.0

func _fuss(inh: Control, S: Dictionary) -> void:
	var x := X0
	var y := 356.9
	if _wahl == "":
		inh.add_child(RTafel.label("SbInfoLeise", Tx.t("Platz antippen für Einzelheiten."), Vector2(x, y)))
		return
	var p: Dictionary = {}
	var liste: Array = daten.get("pets", []) if _reiter == "pets" else S.get("plaetze", [])
	for q in liste:
		if String(q.get("id", "")) == _wahl:
			p = q
	if p.is_empty():
		return
	var nm := Tx.t(String(p.get("name", "")))
	inh.add_child(RTafel.label("SbInfoFett", nm, Vector2(x, y)))
	var rest := ""
	if not p.get("hat", false):
		rest = " · " + Tx.t("noch nicht gefunden")
	else:
		rest = " · " + (Tx.t("zuerst gefunden am {1}", [p.get("am", "")]) if String(p.get("am", "")) != "" else Tx.t("schon vorher besessen"))
		if int(p.get("anzahl", 0)) > 0:
			rest += " · " + Tx.t("{1}× gefallen", [int(p["anzahl"])])
	inh.add_child(RTafel.label("SbInfo", rest, Vector2(x + _tw("SbInfoFett", nm), y)))

static func testdaten(art: String) -> Dictionary:
	var plaetze := [
		{"id": "a", "name": "Moorleichen-Schwert", "bild": "sb_item_2.webp", "hat": true, "anzahl": 2, "am": "9.12.2026"},
		{"id": "b", "name": "Sumpfkrone", "bild": "sb_item_1.webp", "hat": false},
		{"id": "c", "name": "Moorlicht", "bild": "sb_item_4.webp", "hat": false},
		{"id": "d", "name": "Verrottete Rüstung", "bild": "sb_item_3.webp", "hat": true, "anzahl": 1, "am": "9.12.2026"}]
	var d := {"reiter": "bosse", "seite": "moorleiche", "gesamt": [3, 41],
		"zaehler": {"bosse": [1, 12], "gegner": [2, 20], "quests": [0, 18], "pets": [0, 4]},
		"seiten": {"bosse": [
			{"id": "moorleiche", "name": "Moorleiche", "stufe": 12, "haben": 1, "von": 3, "siege": 4, "bestzeit": "1:12", "am": "9.12.2026", "plaetze": plaetze},
			{"id": "wolfskoenig", "name": "Wolfskönig", "stufe": 8, "haben": 0, "von": 4, "plaetze": []},
			{"id": "irrlicht", "name": "Irrlicht", "stufe": 6, "haben": 2, "von": 2, "plaetze": []},
			{"id": "kroetenfuerst", "name": "Krötenfürst", "stufe": 5, "haben": 0, "von": 3, "plaetze": []}], "gegner": []},
		"quests": [{"titel": "Der Weg nach Weidenhain", "fertig": true, "am": "8.12.2026"}, {"titel": "Die stille Mühle", "fertig": false}],
		"pets": []}
	d["wahl"] = "a"
	if art == "quests":
		d["reiter"] = "quests"
	return d
