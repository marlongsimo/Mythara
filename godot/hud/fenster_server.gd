extends Control
## Server-Fenster (Auftrag des Nutzers 17.12., Grundsatz „Server statt App-Code“): ein allgemeines Fenster, das der Server aus Bausteinen beschreibt.
## Server → App: {t:"fenster", id, titel, farbe?: "#rrggbb" (Titel), breite?: "schmal"|"mittel"|"breit", schliessbar?: true, teile:[…]}
##   Teile: {art:"text", text, stil?: "titel"|"klein"|"hinweis"} · {art:"bild", url|ding|gegner, hoehe?} · {art:"liste", id, eintraege:[{id, text, bild?, rechts?}], wahl?}
##          {art:"knopf", id, text, stil?: "haupt"|"neben"|"gefahr", zu?} · {art:"eingabe", id, text?, wert?, zahl?, min?, max?} · {art:"trenner"} · {art:"reihe", teile:[…]}
## App → Server: {t:"fenster", id, knopf, werte:{eingabe-id: wert, liste-id: gewählte id}}; schließt der Spieler: {t:"fenster", id, zu:true}.
## Server → App {t:"fenster", id, zu:true} schließt. Texte „Deutsch | English“ wählt Tx.wahl. Neue Fenster brauchen so keinen Build. Besitzer: HUD.
signal schliessen
static func titel() -> String: return "Fenster"
static func frei() -> bool: return true

const P := 3.0
const RAND := 14.0
const BREITE := {"schmal": 300.0, "mittel": 380.0, "breit": 460.0}
var daten: Dictionary = {}
var _wurzel: Control
var _liste: VBoxContainer
var _eingaben := {}     ## Eingabe-id → LineEdit
var _wahl := {}         ## Listen-id → gewählte Eintrags-id
var _senden: Callable   ## Tests: statt Netz (m: Dictionary)

func _ready() -> void:
	theme = Riftmere.theme()
	var hud := GhHilfe.hud_von(self)
	position = Vector2.ZERO
	size = hud.size if hud != null else get_viewport().get_visible_rect().size
	if bool(daten.get("schliessbar", true)):
		RTafel.abdunkeln(self, RTafel.DUNKEL, func(): _zu(true))
	else:
		RTafel.abdunkeln(self, RTafel.DUNKEL, func(): pass)
	_bauen()

func _t(s) -> String:
	return Tx.wahl(Tx.t(String(s))) if s != null else ""

func _b() -> float:
	return float(BREITE.get(String(daten.get("breite", "mittel")), 380.0))

func _bauen() -> void:
	if _wurzel and is_instance_valid(_wurzel):
		_wurzel.queue_free()
	_eingaben.clear()
	_wahl.clear()
	var b := _b()
	var h := clampf(80.0 + _hoehe(daten.get("teile", [])), 120.0, 340.0)
	var inh := RTafel.tafel(self, "SetRahmen", Vector2(b, h), RAND)
	_wurzel = inh.get_parent()
	var tl = RTafel.label("FensterTitel", _t(daten.get("titel", "")).to_upper(), Vector2(10.9, 6.6))
	if String(daten.get("farbe", "")) != "" and tl is Control:   # optional: Titelfarbe (z. B. Seltenheit, Gegenstand-Info #694)
		(tl as Control).add_theme_color_override("font_color", Color.from_string(String(daten["farbe"]), Color("ffd36a")))
	inh.add_child(tl)
	RTafel.zierlinie(inh, 10.9, 31.6, b - 21.8)
	if bool(daten.get("schliessbar", true)):
		var z := RTafel.knopf("SetZu", Rect2(b - 31.0, 9.6 - 3.0, 21.3, 21.3), 3.0)
		z.text = "✕"
		z.pressed.connect(func(): _zu(true))
		inh.add_child(z)
	var sc := ScrollContainer.new()
	sc.position = Vector2(14.0, 40.0) * P
	sc.size = Vector2(b - 28.0, h - 40.0 - 12.0) * P
	sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	inh.add_child(sc)
	_liste = VBoxContainer.new()
	_liste.add_theme_constant_override("separation", int(5.0 * P))
	_liste.custom_minimum_size.x = (b - 36.0) * P
	sc.add_child(_liste)
	for t in daten.get("teile", []):
		if t is Dictionary:
			var k := _teil(t)
			if k != null:
				_liste.add_child(k)

## grobe Höhe (Punkte) für die Tafel – der Rest scrollt
func _hoehe(teile: Array) -> float:
	var s := 0.0
	for t in teile:
		if not (t is Dictionary): continue
		match String(t.get("art", "")):
			"text": s += 12.0 + float(String(t.get("text", "")).length() / 60) * 10.0
			"bild": s += float(t.get("hoehe", 60.0)) + 5.0
			"liste": s += 24.0 * float((t.get("eintraege", []) as Array).size()) + 5.0
			"trenner": s += 9.0
			"knopf", "eingabe", "reihe": s += 26.0
			_: s += 14.0
	return s

func _teil(t: Dictionary) -> Control:
	match String(t.get("art", "")):
		"text":
			var l := Label.new()
			l.theme_type_variation = {"titel": "AdKopf", "klein": "SkHinweis", "hinweis": "SkHinweis"}.get(String(t.get("stil", "")), "SkZeile")
			l.text = _t(t.get("text", ""))
			l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
			l.custom_minimum_size.x = (_b() - 46.0) * P
			if String(t.get("stil", "")) == "hinweis":
				l.add_theme_color_override("font_color", Color("ffd98a"))
			# Ältere Clients lesen denselben Stand als Text.
			if t.get("fortschritt") is float or t.get("fortschritt") is int:
				var gruppe := VBoxContainer.new()
				var balken := ProgressBar.new()
				balken.show_percentage = false
				balken.max_value = 1.0
				balken.step = 0.001
				balken.value = clampf(t.fortschritt, 0.0, 1.0)
				balken.custom_minimum_size.y = 5.0 * P
				gruppe.add_child(l)
				gruppe.add_child(balken)
				return gruppe
			return l
		"trenner":
			var c := Control.new()
			c.custom_minimum_size = Vector2((_b() - 46.0) * P, 9.0 * P)
			c.draw.connect(func(): c.draw_line(Vector2(0, c.size.y * 0.5), Vector2(c.size.x, c.size.y * 0.5), Color(0.79, 0.64, 0.35, 0.6), 2.0))
			return c
		"knopf":
			var k := Button.new()
			k.theme_type_variation = {"haupt": "AdBtnHaupt", "gefahr": "AdBtnHaupt"}.get(String(t.get("stil", "")), "AdBtn")
			k.text = _t(t.get("text", "")).to_upper()
			k.focus_mode = Control.FOCUS_NONE
			k.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
			if String(t.get("stil", "")) == "gefahr":
				k.add_theme_color_override("font_color", Color("ff9a8a"))
			var kid := String(t.get("id", ""))
			var zu := bool(t.get("zu", false))
			k.pressed.connect(func(): knopf(kid, zu))
			return k
		"eingabe":
			var h := HBoxContainer.new()
			h.add_theme_constant_override("separation", int(6.0 * P))
			if String(t.get("text", "")) != "":
				var l2 := Label.new()
				l2.theme_type_variation = "SkZeile"
				l2.text = _t(t["text"])
				h.add_child(l2)
			var le := LineEdit.new()
			le.theme_type_variation = "Eingabe"
			var w0 = t.get("wert", "")
			le.text = str(int(w0)) if (w0 is float and w0 == floorf(w0)) else str(w0)
			le.custom_minimum_size = Vector2(110.0, 26.0) * P
			_eingaben[String(t.get("id", ""))] = {"feld": le, "zahl": bool(t.get("zahl", false)), "min": t.get("min"), "max": t.get("max")}
			h.add_child(le)
			return h
		"liste":
			var v := VBoxContainer.new()
			v.add_theme_constant_override("separation", int(3.0 * P))
			var lid := String(t.get("id", ""))
			# Werte-Tabelle (Gegenstand-Info #694): Einträge mit „rechts“ und ohne ausdrückliche Wahl sind nicht anklickbar
			var tabelle: bool = not t.has("wahl") and (t.get("eintraege", []) as Array).any(func(x): return x is Dictionary and x.has("rechts"))
			var waehlbar := bool(t.get("wahl", not tabelle))
			var gruppe := ButtonGroup.new()
			for e in t.get("eintraege", []):
				if not (e is Dictionary): continue
				var eid := String(e.get("id", ""))
				var zeile := Button.new()
				zeile.theme_type_variation = "AdBtn"
				zeile.focus_mode = Control.FOCUS_NONE
				zeile.alignment = HORIZONTAL_ALIGNMENT_LEFT
				zeile.text = _t(e.get("text", ""))
				if e.has("rechts"):   # Wert rechtsbündig, golden
					var r := Label.new()
					r.theme_type_variation = "SkZeile"
					r.text = _t(e["rechts"])
					r.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
					r.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
					r.add_theme_color_override("font_color", Color("ffd36a"))
					r.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
					r.offset_right = -11.0 * P
					r.mouse_filter = Control.MOUSE_FILTER_IGNORE
					zeile.add_child(r)
				if tabelle:
					zeile.mouse_filter = Control.MOUSE_FILTER_IGNORE
				if waehlbar:
					zeile.button_group = gruppe
					if t.get("gewaehlt") == eid:
						_wahl[lid] = eid
				zeile.toggle_mode = waehlbar
				zeile.button_pressed = waehlbar and _wahl.get(lid, "") == eid
				zeile.custom_minimum_size.x = (_b() - 46.0) * P
				if waehlbar:
					zeile.pressed.connect(func(): _wahl[lid] = eid)
				v.add_child(zeile)
			return v
		"bild":
			var tr := TextureRect.new()
			tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
			tr.custom_minimum_size = Vector2((_b() - 46.0) * P, float(t.get("hoehe", 60.0)) * P)
			var pfad := ""
			if t.has("ding"):
				pfad = "res://hud/bilder/ding/ding_%s.webp" % String(t["ding"])
			elif t.has("gegner"):
				pfad = "res://hud/bilder/gegner/%s.webp" % String(t["gegner"])
			elif String(t.get("url", "")).begins_with("godot/hud/bilder/") and not ".." in String(t["url"]):
				pfad = "res://" + String(t["url"]).trim_prefix("godot/")   # Server #679: url aus godot/hud/bilder/…; img/… (Web) hat die App nicht → leer
			if pfad != "" and ResourceLoader.exists(pfad):
				tr.texture = load(pfad)
			return tr
		"reihe":
			var r := HBoxContainer.new()
			r.add_theme_constant_override("separation", int(6.0 * P))
			for u in t.get("teile", []):
				if u is Dictionary:
					var k2 := _teil(u)
					if k2 != null:
						r.add_child(k2)
			return r
	return null   # unbekannter Baustein (neuerer Server): auslassen

## Werte aller Eingaben und Listen (Zahlen begrenzt)
func werte() -> Dictionary:
	var w := {}
	for id in _eingaben:
		var E: Dictionary = _eingaben[id]
		var s := String((E["feld"] as LineEdit).text)
		if bool(E["zahl"]):
			var n := s.to_float()
			if E["min"] != null: n = maxf(n, float(E["min"]))
			if E["max"] != null: n = minf(n, float(E["max"]))
			w[id] = n
		else:
			w[id] = s
	for id in _wahl:
		w[id] = _wahl[id]
	return w

func knopf(kid: String, zu: bool) -> void:
	_schicken({"t": "fenster", "id": String(daten.get("id", "")), "knopf": kid, "werte": werte()})
	if zu:
		schliessen.emit()

func _zu(melden: bool) -> void:
	if melden:
		_schicken({"t": "fenster", "id": String(daten.get("id", "")), "zu": true})
	schliessen.emit()

func _schicken(m: Dictionary) -> void:
	if _senden.is_valid():
		_senden.call(m)
	elif Netz.has_method("_senden"):
		Netz._senden(m)

func _unhandled_key_input(e: InputEvent) -> void:
	if e is InputEventKey and e.pressed and e.keycode == KEY_ESCAPE and bool(daten.get("schliessbar", true)):
		get_viewport().set_input_as_handled()
		_zu(true)

static func testdaten(_v: String) -> Dictionary:
	return {"id": "probe", "titel": "Der alte Fährmann | The old ferryman", "breite": "mittel", "teile": [
		{"art": "text", "text": "Wohin soll die Reise gehen? | Where to?", "stil": "titel"},
		{"art": "text", "text": "Die Überfahrt kostet Splitter. Bei Sturm fährt er nicht. | The crossing costs shards."},
		{"art": "liste", "id": "ziel", "eintraege": [{"id": "kielmund", "text": "Kielmund", "rechts": "◈ 40"}, {"id": "ankerholm", "text": "Ankerholm", "rechts": "◈ 25"}]},
		{"art": "eingabe", "id": "anzahl", "text": "Mitreisende | Companions", "wert": 1, "zahl": true, "min": 0, "max": 4},
		{"art": "trenner"},
		{"art": "text", "text": "Achtung: Auf der Insel gibt es keine Bank. | No bank on the island.", "stil": "hinweis"},
		{"art": "reihe", "teile": [{"art": "knopf", "id": "los", "text": "Ablegen | Cast off", "stil": "haupt", "zu": true}, {"art": "knopf", "id": "nein", "text": "Lieber nicht | Rather not", "zu": true}]}]}
