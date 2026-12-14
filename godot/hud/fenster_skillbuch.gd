extends Control
## Skillbuch (skillfuehrer.ts → skillBuch(), .tafel.fuehrer in index.html) im Theme-Look: Tafel mittig auf abgedunkeltem Bild (Varianten „Fz…“).
## Kopf (Skillbild, Name, Level, XP-Balken), Reiter, darunter die Zeilen (Level, Bild, Name, Text) – die Liste scrollt nur nach unten.
## Reiter „Info“ zeigt zwei Absätze („Wofür“, „So steigst du auf“). Beruf und Kampf-Skill sehen gleich aus. Esc, ✕ oder Tippen daneben schließt.
## Öffnen: hud.fenster_oeffnen("skillbuch", "skillbuch", daten). `daten` (Dictionary; sonst Spielzustand.skillbuch im selben Format):
##   name: String            „Geschick“, „Holzfällerei“ …           zeichen: Texture2D|Pfad  Skillbild (z. B. "sk_geschick.webp" unter hud/bilder)
##   level: int              im: int, bis: int  (XP im Level / bis zum nächsten)      anteil: float 0..100 (Balken)
##   reiter: [{name: "Ausrüstung", zeilen: [{level: int, bild: Texture2D|Pfad, name: String, text: String}]}]
##   text: [wofuer, so_steigst_du_auf]  (optional: dann kommt der Reiter „Info“ dazu)      aktiv: int  (gewählter Reiter, 0 = erster)
##   Zeilen mit level > daten.level sind abgedunkelt („noch nicht“).
## Aktionen: keine (nur Anzeige). Besitzer: HUD (Fenster skillbuch).
signal schliessen
static func titel() -> String: return "Skillbuch"
static func frei() -> bool: return true   # Tafel mittig, Welt abgedunkelt (wie im Original)

const P := 3.0
const RAND := 14.0
const TAFEL := Vector2(422.5, 236.0)
const X0 := 17.9                  ## linker Innenrand der Tafel (Punkte)
const BREITE := 386.7             ## Innenbreite
const LISTE_Y := 68.4
const PITCH := 32.8
static var _merk: Dictionary = {}
var daten: Dictionary = {}
var _aktiv := 0
var _wurzel: Control

func _ready() -> void:
	theme = Riftmere.theme()
	var hud := GhHilfe.hud_von(self)
	position = Vector2.ZERO
	size = hud.size
	if daten.is_empty():
		daten = _merk
	if daten.is_empty():
		var d = Spielzustand.get("skillbuch")
		daten = d if d is Dictionary else {}
	if daten.is_empty():
		daten = testdaten("kampf")
	_merk = daten
	_aktiv = int(daten.get("aktiv", 0))
	RTafel.abdunkeln(self, RTafel.DUNKEL, _zu)
	_bauen()

func _zu() -> void:
	_merk = {}
	schliessen.emit()

func _unhandled_key_input(e: InputEvent) -> void:
	if e is InputEventKey and e.pressed and e.keycode == KEY_ESCAPE:
		get_viewport().set_input_as_handled()
		_zu()

func _reiter() -> Array:
	var r: Array = (daten.get("reiter", []) as Array).duplicate()
	if daten.has("text"):
		r.append({"name": Tx.t("Info"), "info": true})
	return r

func _bauen() -> void:
	if _wurzel and is_instance_valid(_wurzel):
		_wurzel.queue_free()
	var reiter := _reiter()
	_aktiv = clampi(_aktiv, 0, maxi(0, reiter.size() - 1))
	var inh := RTafel.tafel(self, "FzRahmen", Vector2(TAFEL.x, _hoehe(reiter)), RAND)
	_wurzel = inh.get_parent()
	_kopf(inh)
	var x := RTafel.knopf("SetZu", Rect2(392.0, 9.4, 21.1, 21.1))
	x.text = "✕"
	x.pressed.connect(_zu)
	inh.add_child(x)
	_tabs(inh, reiter)
	if reiter.size() > 0 and reiter[_aktiv].get("info", false):
		_info(inh)
	else:
		_zeilen(inh, reiter[_aktiv].get("zeilen", []) if reiter.size() > 0 else [])

## Höhe der Tafel: wie im Original wächst sie mit dem Inhalt, höchstens 236 Punkte
func _hoehe(reiter: Array) -> float:
	var h := TAFEL.y
	if reiter.size() > 0 and reiter[_aktiv].get("info", false):
		h = LISTE_Y + 2.0 + _info_hoehe() + 8.4
	elif reiter.size() > 0:
		h = LISTE_Y + maxf(1, (reiter[_aktiv].get("zeilen", []) as Array).size()) * PITCH + 8.4
	return minf(h, TAFEL.y)

func _info_hoehe() -> float:
	var t: Array = daten.get("text", ["", ""])
	var f: Font = theme.get_font("font", "FzP")
	var y := 0.0
	for i in 2:
		y += 12.0 + f.get_multiline_string_size(Tx.t(String(t[i])), HORIZONTAL_ALIGNMENT_LEFT, BREITE * P, 29).y / P + 6.0
	return y

func _kopf(inh: Control) -> void:
	inh.add_child(RTafel.panel("FzSbild", Rect2(X0, 7.3, 25.3, 25.3)))
	var z := FZier.tex_aus(daten.get("zeichen", null))
	if z:
		var r := TextureRect.new()
		r.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		r.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		r.texture = z
		r.position = Vector2(X0 + 4.2, 7.3 + 4.2) * P
		r.size = Vector2(16.9, 16.9) * P
		r.mouse_filter = Control.MOUSE_FILTER_IGNORE
		inh.add_child(r)
	inh.add_child(RTafel.label("FzName", Tx.t(String(daten.get("name", ""))).to_upper(), Vector2(X0 + 32.4, 5.6)))
	var lv := int(daten.get("level", 1))
	inh.add_child(RTafel.label("FzLevel", "%s %d" % [Tx.t("Level"), lv], Vector2(X0 + 32.4, 20.4)))
	# XP-Balken (Rinne + Füllung) und Zeile darunter
	inh.add_child(RTafel.panel("FzBalken", Rect2(162.2, 10.6, 217.2, 4.9), 0.0))
	var anteil := clampf(float(daten.get("anteil", 0.0)), 0.0, 100.0)
	if anteil > 0.0:
		inh.add_child(RTafel.panel("FzFuell", Rect2(162.9, 11.3, maxf(3.5, 215.8 * anteil / 100.0), 3.5), 0.0))
	var xp := Tx.t("höchstes Level") if lv >= 100 else Tx.t("{1} / {2} XP bis Level {3}", [int(daten.get("im", 0)), int(daten.get("bis", 0)), lv + 1])
	inh.add_child(RTafel.label("FzXp", xp, Vector2(162.2, 17.2), 217.2, HORIZONTAL_ALIGNMENT_RIGHT))
	RTafel.zierlinie(inh, X0, 37.5, BREITE)

func _tabs(inh: Control, reiter: Array) -> void:
	if reiter.size() < 2:
		return
	var f: Font = theme.get_font("font", "FzReiterText")
	var basis: Array = []
	var summe := 0.0
	for r in reiter:
		var b := f.get_string_size(Tx.t(String(r.get("name", ""))), HORIZONTAL_ALIGNMENT_LEFT, -1, 26).x / P + 14.1
		basis.append(b)
		summe += b
	inh.add_child(RTafel.panel("FzReiterStreifen", Rect2(X0, 43.1, BREITE, 20.4), 0.0))
	var luecke := 4.8
	var rest := BREITE - luecke * (reiter.size() - 1) - summe
	var x := X0
	for i in reiter.size():
		var w: float = basis[i] + rest / reiter.size()
		var an := i == _aktiv
		var b := RTafel.knopf("FzReiterAn" if an else "FzReiter", Rect2(x, 43.1, w, 21.0))
		var l := RTafel.label("FzReiterTextAn" if an else "FzReiterText", Tx.t(String(reiter[i].get("name", ""))), Vector2(3.0, 3.0 + 3.7), w)
		l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		b.add_child(l)
		var idx := i
		b.pressed.connect(func():
			_aktiv = idx
			_bauen.call_deferred())
		inh.add_child(b)
		x += w + luecke

func _zeilen(inh: Control, zeilen: Array) -> void:
	var hoehe := TAFEL.y - 8.4 - LISTE_Y
	var sc := ScrollContainer.new()
	sc.position = Vector2(X0, LISTE_Y) * P
	sc.size = Vector2(BREITE, hoehe) * P
	sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	sc.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_SHOW_NEVER
	inh.add_child(sc)
	var fl := Control.new()
	fl.custom_minimum_size = Vector2(BREITE * P, maxf(zeilen.size() * PITCH * P, 10.0))
	fl.mouse_filter = Control.MOUSE_FILTER_PASS
	sc.add_child(fl)
	if zeilen.is_empty():
		var l := RTafel.label("FzLeer", Tx.t("Hier wird noch nichts freigeschaltet – das kommt mit neuer Ausrüstung."), Vector2(0, 3.0), BREITE - 3.0)
		l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		fl.add_child(l)
		return
	var lv := int(daten.get("level", 1))
	for i in zeilen.size():
		var z: Dictionary = zeilen[i]
		var y := i * PITCH
		var offen := lv >= int(z.get("level", 0))
		var a := 1.0 if offen else 0.45
		var badge := RTafel.panel("FzLv" if offen else "FzLvZu", Rect2(3.5, y + 4.9, 22.5, 18.3))
		fl.add_child(badge)
		var lt := RTafel.label("FzLvText" if offen else "FzLvTextZu", str(int(z.get("level", 0))), Vector2(3.5, y + 4.9 + 3.0), 22.5, HORIZONTAL_ALIGNMENT_CENTER)
		fl.add_child(lt)
		var bt := FZier.tex_aus(z.get("bild", null))
		if bt:
			var r := TextureRect.new()
			r.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			r.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
			r.texture = bt
			r.position = Vector2(33.7, y + 2.1) * P
			r.size = Vector2(23.9, 23.9) * P
			r.modulate.a = a
			r.mouse_filter = Control.MOUSE_FILTER_IGNORE
			fl.add_child(r)
		var n := RTafel.label("FzZName", Tx.t(String(z.get("name", ""))), Vector2(64.6, y + 2.0), BREITE - 64.6 - 6.0)
		n.modulate.a = a
		n.clip_text = true
		fl.add_child(n)
		var t := RTafel.label("FzZText", Tx.t(String(z.get("text", ""))), Vector2(64.6, y + 15.2), BREITE - 64.6 - 6.0)
		t.modulate.a = a
		t.clip_text = true
		t.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
		fl.add_child(t)
		var ln := ColorRect.new()
		ln.color = Color("3e3220")
		ln.position = Vector2(0, y + 29.3) * P
		ln.size = Vector2(BREITE * P, 2.0)
		ln.mouse_filter = Control.MOUSE_FILTER_IGNORE
		fl.add_child(ln)

func _info(inh: Control) -> void:
	var t: Array = daten.get("text", ["", ""])
	var y := LISTE_Y + 2.0
	var tit := [Tx.t("Wofür"), Tx.t("So steigst du auf")]
	for i in 2:
		inh.add_child(RTafel.label("FzH3", String(tit[i]), Vector2(X0, y)))
		y += 12.0
		var p := RTafel.label("FzP", Tx.t(String(t[i])), Vector2(X0, y), BREITE)
		p.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		inh.add_child(p)
		y += theme.get_font("font", "FzP").get_multiline_string_size(p.text, HORIZONTAL_ALIGNMENT_LEFT, BREITE * P, 29).y / P + 6.0

static func testdaten(art: String) -> Dictionary:
	var z := []
	var namen := [["Gesegneter Waldsäbel", "Einhandschwert · anlegen ab Level 5", 5], ["Eisenbeil", "Holzbeil · anlegen ab Level 10", 10], ["Eisenspitzhacke", "Spitzhacke · anlegen ab Level 10", 10], ["Eisenschwert", "Einhandschwert · anlegen ab Level 10", 10], ["Eisendolch", "Dolch · anlegen ab Level 10", 10], ["Eisenspeer", "Speer · anlegen ab Level 10", 10], ["Schwarzeisenschwert", "Einhandschwert · anlegen ab Level 20", 20], ["Schwarzeisendolch", "Dolch · anlegen ab Level 20", 20], ["Schwarzeisenspeer", "Speer · anlegen ab Level 20", 20], ["Schwarzeisenbeil", "Holzbeil · anlegen ab Level 20", 20], ["Schwarzeisenhacke", "Spitzhacke · anlegen ab Level 20", 20], ["Sternenstahlbeil", "Holzbeil · anlegen ab Level 35", 35], ["Sternenstahlhacke", "Spitzhacke · anlegen ab Level 35", 35], ["Sternenstahlschwert", "Einhandschwert · anlegen ab Level 35", 35]]
	for n in namen:
		z.append({"level": n[2], "bild": "sb_item_2.webp", "name": n[0], "text": n[1]})
	return {"name": "Geschick", "zeichen": "sk_geschick.webp", "level": 1, "im": 0, "bis": 71, "anteil": 0.0,
		"reiter": [{"name": "Ausrüstung", "zeilen": z}],
		"text": ["Wie oft du im Nahkampf triffst: Geschick erhöht die Trefferquote.", "Nahkampf im Präzisionsstil, mit jedem Treffer gibt es Erfahrung."],
		"aktiv": 1 if art == "info" else 0}
