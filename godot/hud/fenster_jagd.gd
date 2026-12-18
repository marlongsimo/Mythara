extends Control
## Jagdaufträge (Etappe 1; Web: client/src/jagd.ts, Server: server/src/jagd.ts). Drei Ansichten im Theme der Bosswahl (SetRahmen, Bw…):
##  - „angebote“: drei Karten (Gegnerbild, Name, Stufe, Menge, Ort, Lohn) – Antippen wählt ({tat:"waehlen", nr})
##  - „dialog“: Tafel bei offenem Auftrag – die Jagdmeisterin spricht (netz/jagd.json Texte): weiter jagen / neuer Auftrag gegen Marken (mit Rückfrage) / kostenlos abgeben
##  - „laden“: Jagdmarken-Laden der Jagdmeisterin (Nutzer 16.12., Server #600): Waren nach `waren`, Kaufen gegen Jagdmarken ({tat:"kaufen", id:tafel, ware})
##  - „stand“: der laufende Auftrag (Fortschritt, Marken, Abbrechen mit Rückfrage) – geöffnet über die Auftragszeile unter der Minikarte
## Öffnen: hud.fenster_oeffnen("jagd", "jagd", {art, …}) (Spielzustand.jagd_zeigen). Besitzer: HUD.
signal schliessen
static func titel() -> String: return "Jagd"
static func frei() -> bool: return true

const P := 3.0
const RAND := 14.0
const X0 := 18.0
var daten: Dictionary = {}
var _wurzel: Control
var _frage := false

func _ready() -> void:
	theme = Riftmere.theme()
	var hud := GhHilfe.hud_von(self)
	position = Vector2.ZERO
	size = hud.size if hud != null else get_viewport().get_visible_rect().size
	RTafel.abdunkeln(self, RTafel.DUNKEL, func(): schliessen.emit())
	_bauen()
	if Spielzustand.has_signal("jagd_geaendert"):
		Spielzustand.jagd_geaendert.connect(func():
			if not is_inside_tree():
				return
			if String(daten.get("art", "")) == "laden":   # nach dem Kauf: neue Marken im Laden
				daten["marken"] = int(Spielzustand.jagd.get("marken", daten.get("marken", 0)))
				_bauen()
			elif String(daten.get("art", "")) == "stand":
				_bauen())

func _unhandled_key_input(e: InputEvent) -> void:
	if e is InputEventKey and e.pressed and e.keycode == KEY_ESCAPE:
		get_viewport().set_input_as_handled()
		schliessen.emit()

func _bauen() -> void:
	match String(daten.get("art", "stand")):
		"angebote": _angebote()
		"dialog": _dialog()
		"laden": _laden()
		_: _stand()

# ── Bausteine ──
func _tafel(b: float, h: float, titel: String) -> Control:
	if _wurzel and is_instance_valid(_wurzel):
		_wurzel.queue_free()
	var inh := RTafel.tafel(self, "SetRahmen", Vector2(b, h), RAND)
	_wurzel = inh.get_parent()
	inh.add_child(RTafel.label("BwTitel", titel, Vector2(X0, 16.6), b - 2.0 * X0, HORIZONTAL_ALIGNMENT_CENTER))
	RTafel.zierlinie(inh, b * 0.5 - 126.5, 44.3, 253.1)
	var z := RTafel.knopf("SetZu", Rect2(b - 31.0, 6.6, 21.3, 21.3), 3.0)
	z.text = "✕"
	z.pressed.connect(func(): schliessen.emit())
	inh.add_child(z)
	return inh

static func gegner_bild(typ: String) -> Texture2D:
	var p := "res://hud/bilder/gegner/%s.webp" % typ
	return load(p) if ResourceLoader.exists(p) else null

func _bild(inh: Control, typ: String, r: Rect2) -> void:
	var t := gegner_bild(typ)
	if t != null:
		var tr := TextureRect.new()
		tr.texture = t
		tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		tr.position = r.position * P
		tr.size = r.size * P
		tr.mouse_filter = Control.MOUSE_FILTER_IGNORE
		inh.add_child(tr)
	else:
		inh.add_child(RTafel.label("BwSym", "🏹", Vector2(r.position.x, r.position.y + r.size.y * 0.3), r.size.x, HORIZONTAL_ALIGNMENT_CENTER))

func _text(inh: Control, variante: String, text: String, pos: Vector2, breite: float, farbe := Color(), hoehe := 14.0) -> Label:
	var l := RTafel.label(variante, text, pos, breite, HORIZONTAL_ALIGNMENT_CENTER)
	if farbe != Color():
		l.add_theme_color_override("font_color", farbe)
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.size.y = hoehe * P
	inh.add_child(l)
	return l

func _balken(inh: Control, r: Rect2, ist: int, soll: int) -> void:
	var c := Control.new()
	c.position = r.position * P
	c.size = r.size * P
	c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var teil := clampf(float(ist) / maxf(1.0, float(soll)), 0.0, 1.0)
	c.draw.connect(func():
		var sb := StyleBoxFlat.new()
		sb.bg_color = Color("1a140d")
		sb.border_color = Color("5a4528")
		sb.set_border_width_all(3)
		sb.set_corner_radius_all(int(c.size.y * 0.5))
		c.draw_style_box(sb, Rect2(Vector2.ZERO, c.size))
		if teil > 0.0:
			var f := StyleBoxFlat.new()
			f.bg_color = Color("ffb84a")
			f.set_corner_radius_all(int(c.size.y * 0.5))
			c.draw_style_box(f, Rect2(Vector2(3, 3), Vector2((c.size.x - 6.0) * teil, c.size.y - 6.0))))
	inh.add_child(c)
	_text(inh, "BwText", "%d / %d" % [ist, soll], Vector2(r.position.x, r.position.y + 1.0), r.size.x, Color("fff3d2"), r.size.y)

func _knopf(inh: Control, r: Rect2, text: String, rot: bool, tat: Callable) -> void:
	var k := RTafel.knopf("BwJa" if rot else "BwNein", r, 3.0)   # BwJa = rot (wie „Ich weiß, was ich tue“), BwNein = dunkel
	k.text = text
	k.clip_text = true
	if text.length() > 26:
		k.add_theme_font_size_override("font_size", int(theme.get_font_size("font_size", "BwJa" if rot else "BwNein") * 0.8))
	k.pressed.connect(tat)
	inh.add_child(k)

static func _ort(regionen) -> String:
	var aus: Array = []
	var Z: Dictionary = {}
	var f := FileAccess.open("res://netz/zonen.json", FileAccess.READ)
	if f:
		var d = JSON.parse_string(f.get_as_text())
		if d is Dictionary and d.get("regionen") is Dictionary:
			Z = d.regionen
	for r in (regionen if regionen is Array else []):
		var n := String(Z.get(String(r), {}).get("name", ""))
		if n != "" and not aus.has(n):
			aus.append(n)
	return " · ".join(aus.slice(0, 2))

func _meisterin(tafel: String) -> Dictionary:
	var f := FileAccess.open("res://netz/jagd.json", FileAccess.READ)
	if f:
		var d = JSON.parse_string(f.get_as_text())
		if d is Dictionary:
			for m in d.get("meisterinnen", []):
				if String(m.get("tafel", "")) == tafel:
					return m
	return {}

# ── Angebote ──
func _angebote() -> void:
	var liste: Array = daten.get("angebote", [])
	var kb := 150.0
	var b := 2.0 * X0 + 3.0 * kb + 2.0 * 7.0
	var kh := 160.0
	var inh := _tafel(b, 55.3 + 16.0 + kh + 15.0, Tx.t("Jagdaufträge"))
	_text(inh, "BwText", Tx.t("Wähle einen Auftrag. Treffer am Auftragsgegner geben ×1,5 Kampf-XP."), Vector2(X0, 49.0), b - 2.0 * X0, Color("b9a57c"))
	for i in mini(3, liste.size()):
		var a: Dictionary = liste[i]
		var x := X0 + i * (kb + 7.0)
		var y := 69.0
		inh.add_child(RTafel.panel("BwKarte", Rect2(x, y, kb, kh), 0.0))
		_bild(inh, String(a.get("typ", "")), Rect2(x + kb * 0.5 - 30.0, y + 6.0, 60.0, 60.0))
		_text(inh, "BwName", String(a.get("name", "")), Vector2(x + 4.0, y + 68.0), kb - 8.0)
		_text(inh, "BwText", Tx.t("Stufe %d") % int(a.get("stufe", 1)), Vector2(x, y + 84.0), kb, Color("b9a57c"))
		_text(inh, "BwName", "%d ×" % int(a.get("n", 0)), Vector2(x, y + 97.0), kb, Color("ffd36a"))
		_text(inh, "BwText", _ort(a.get("regionen", [])), Vector2(x + 4.0, y + 113.0), kb - 8.0, Color("cdb98a"))
		var l: Dictionary = a.get("lohn", {}) if a.get("lohn") is Dictionary else {}
		_text(inh, "BwText", Tx.t("◆ %d Splitter") % int(l.get("splitter", 0)), Vector2(x, y + 128.0), kb, Color("7fb4ff"))
		_text(inh, "BwText", Tx.t("✦ %d Jagdmarken") % int(l.get("marken", 0)), Vector2(x, y + 141.0), kb, Color("ffcf6a"))
		var k := Button.new()
		k.flat = true
		k.focus_mode = Control.FOCUS_NONE
		k.position = Vector2(x, y) * P
		k.size = Vector2(kb, kh) * P
		k.set_meta("jagd_nr", int(a.get("nr", i)))
		var nr := int(a.get("nr", i))
		k.pressed.connect(func():
			Netz.jagd_senden({"tat": "waehlen", "nr": nr})
			schliessen.emit())
		inh.add_child(k)

# ── Auftragsstand ──
func _auftrag() -> Dictionary:
	var A = Spielzustand.jagd.get("auftrag")
	return A if A is Dictionary else {}

func _stand() -> void:
	var A := _auftrag()
	var b := 300.0
	var marken := int(Spielzustand.jagd.get("marken", 0))
	if A.is_empty():
		var inh0 := _tafel(b, 140.0, Tx.t("Jagdauftrag"))
		_text(inh0, "BwText", Tx.t("Du hast gerade keinen Auftrag. An den Jagdtafeln in Weidenhain, Grauwacht und Glutbrunn gibt die Jagdmeisterin welche aus."), Vector2(X0, 55.0), b - 2.0 * X0, Color("cdb98a"), 40.0)
		_text(inh0, "BwName", Tx.t("✦ %d Jagdmarken") % marken, Vector2(X0, 100.0), b - 2.0 * X0, Color("ffcf6a"))
		return
	var inh := _tafel(b, 250.0, Tx.t("Jagdauftrag"))
	_bild(inh, String(A.get("typ", "")), Rect2(b * 0.5 - 36.0, 52.0, 72.0, 72.0))
	_text(inh, "BwName", String(A.get("name", "")), Vector2(X0, 127.0), b - 2.0 * X0)
	_balken(inh, Rect2(X0 + 20.0, 146.0, b - 2.0 * X0 - 40.0, 16.0), int(A.get("ist", 0)), int(A.get("soll", 1)))
	_text(inh, "BwText", Tx.t("Bonus: ×1,5 Kampf-XP je Treffer"), Vector2(X0, 167.0), b - 2.0 * X0, Color("b9a57c"))
	_text(inh, "BwName", Tx.t("✦ %d Jagdmarken") % marken, Vector2(X0, 182.0), b - 2.0 * X0, Color("ffcf6a"))
	var frei := bool(Spielzustand.jagd.get("abbruchFrei", false))
	var kosten := 0 if frei else _abbruch_marken()
	var text := (Tx.t("Abbrechen (%d Jagdmarken)") % kosten) if kosten > 0 else Tx.t("Abbrechen (kostenlos)")
	if _frage:
		_text(inh, "BwText", Tx.t("Auftrag „%s“ wirklich abbrechen?") % String(A.get("name", "")), Vector2(X0, 199.0), b - 2.0 * X0, Color("ffd0c0"))
		_knopf(inh, Rect2(X0, 214.0, (b - 2.0 * X0 - 8.0) * 0.5, 24.0), Tx.t("Weiter jagen"), false, func(): _frage = false; _bauen())
		_knopf(inh, Rect2(X0 + (b - 2.0 * X0 + 8.0) * 0.5, 214.0, (b - 2.0 * X0 - 8.0) * 0.5, 24.0), Tx.t("Ja, abbrechen"), true, func():
			Netz.jagd_senden({"tat": "abbrechen"})
			schliessen.emit())
	else:
		_knopf(inh, Rect2(b * 0.5 - 85.0, 210.0, 170.0, 26.0), text, true, func():
			if kosten > 0 and marken < kosten:
				Spielzustand.chat_hinzufuegen({"von": "", "text": "Zum Abbrechen brauchst du %d Jagdmarken – oder du wartest, dann geht es kostenlos. | You need %d hunt marks to cancel – or wait, then it is free." % [kosten, kosten], "zeit": Time.get_unix_time_from_system() * 1000.0, "kanal": "system", "id": -1})
				return
			_frage = true
			_bauen())

func _abbruch_marken() -> int:
	var f := FileAccess.open("res://netz/jagd.json", FileAccess.READ)
	if f:
		var d = JSON.parse_string(f.get_as_text())
		if d is Dictionary:
			return int(d.get("abbruch_marken", 5))
	return 5

# ── Tafel bei offenem Auftrag: die Jagdmeisterin ──
func _fuellen(t: String, A: Dictionary, kosten: int) -> String:
	return t.replace("{gegner}", String(A.get("name", ""))).replace("{n}", str(int(A.get("ist", 0)))).replace("{m}", str(int(A.get("soll", 0)))).replace("{kosten}", Tx.t("%d Jagdmarken") % kosten)

func _eine(l, ersatz: String) -> String:
	return String(l[randi() % (l as Array).size()]) if l is Array and not (l as Array).is_empty() else ersatz

var _rede := ""
func _dialog() -> void:
	var A := _auftrag()
	var tafel := String(daten.get("tafel", ""))
	var kosten := int(daten.get("kosten", 5))
	var genug := bool(daten.get("genug", false))
	var frei := bool(Spielzustand.jagd.get("abbruchFrei", false))
	var M := _meisterin(tafel)
	var T: Dictionary = M.get("texte", {}) if M.get("texte") is Dictionary else {}
	var ant: Dictionary = T.get("antworten", {}) if T.get("antworten") is Dictionary else {}
	if _rede == "":
		if frei or genug:
			_rede = _eine(T.get("schonAuftrag"), "Du jagst doch schon {n} von {m} {gegner}.")
		else:
			_rede = _eine(T.get("zuWenigMarken"), "Dafür fehlen dir die Marken. Jag den alten zu Ende – oder komm später wieder.")
	var b := 397.6
	var inh := _tafel(b, 190.0, String(M.get("name", Tx.t("Jagdmeisterin"))))
	_text(inh, "BwText", "„%s“" % _fuellen(_rede, A, kosten), Vector2(X0, 52.0), b - 2.0 * X0, Color("e8d6a8"), 30.0)
	_bild(inh, String(A.get("typ", "")), Rect2(X0, 82.0, 44.0, 44.0))
	_text(inh, "BwName", String(A.get("name", "")), Vector2(X0 + 52.0, 84.0), b - 2.0 * X0 - 52.0)
	_balken(inh, Rect2(X0 + 56.0, 104.0, b - 2.0 * X0 - 66.0, 16.0), int(A.get("ist", 0)), int(A.get("soll", 1)))
	_text(inh, "BwName", Tx.t("✦ %d Jagdmarken") % int(Spielzustand.jagd.get("marken", 0)), Vector2(X0, 128.0), b - 2.0 * X0, Color("ffcf6a"))
	var w := (b - 2.0 * X0 - 8.0) * 0.5
	var y := 150.0
	var weiter := _fuellen(String(ant.get("weiter", "Ich jage weiter.")), A, kosten)
	_knopf(inh, Rect2(X0, y, w if (frei or genug) else b - 2.0 * X0, 26.0), weiter, false, func(): schliessen.emit())
	var tauschen := func(liste, ersatz: String):
		Spielzustand.chat_hinzufuegen({"von": "", "text": "%s: %s" % [String(M.get("name", "Jagdmeisterin")), _fuellen(_eine(liste, ersatz), A, kosten)], "zeit": Time.get_unix_time_from_system() * 1000.0, "kanal": "system", "id": -1})
		Netz.jagd_senden({"tat": "tauschen", "id": tafel})
		schliessen.emit()
	if frei:
		_knopf(inh, Rect2(X0 + w + 8.0, y, w, 26.0), _fuellen(String(ant.get("kostenlos", "Ich geb den Auftrag ab – kostenlos.")), A, kosten), true, func(): tauschen.call(T.get("kostenlosAbgegeben"), "Schon gut, ich nehm ihn dir ab, kostet nichts."))
	elif genug:
		if _frage:
			_knopf(inh, Rect2(X0 + w + 8.0, y, w, 26.0), Tx.t("Ja, %d Jagdmarken zahlen") % kosten, true, func(): tauschen.call(T.get("getauscht"), "Abgemacht. Hier, such dir einen von den dreien aus."))
		else:
			_knopf(inh, Rect2(X0 + w + 8.0, y, w, 26.0), _fuellen(String(ant.get("neu", "Ich will einen neuen Auftrag ({kosten}).")), A, kosten), true, func():
				_frage = true
				_rede = _eine(T.get("bestaetigen"), "Ein neuer Auftrag kostet {kosten}. Der alte verfällt dann. Sicher?")
				_bauen())

static func testdaten(v: String) -> Dictionary:
	Spielzustand.jagd = {"auftrag": {"typ": "wolf", "name": "Wolf", "soll": 12, "ist": 5, "seit": 0}, "marken": 14, "abbruchFrei": false}
	if v == "angebote":
		return {"art": "angebote", "angebote": [
			{"nr": 0, "typ": "wolf", "name": "Wolf", "stufe": 6, "n": 12, "lohn": {"splitter": 180, "marken": 3}, "regionen": ["waldweg"]},
			{"nr": 1, "typ": "bandit_armbrust", "name": "Armbrust-Bandit", "stufe": 9, "n": 8, "lohn": {"splitter": 240, "marken": 4}, "regionen": []},
			{"nr": 2, "typ": "mooshocker", "name": "Mooshocker", "stufe": 11, "n": 5, "lohn": {"splitter": 300, "marken": 5}, "regionen": []}]}
	if v == "dialog":
		return {"art": "dialog", "tafel": "jagdtafel_weidenhain", "kosten": 5, "genug": true}
	return {"art": "stand"}

# ── Jagdmarken-Laden ──
func _laden() -> void:
	var waren: Array = daten.get("waren", []) if daten.get("waren") is Array else []
	var tafel := String(daten.get("tafel", ""))
	var marken := int(daten.get("marken", Spielzustand.jagd.get("marken", 0)))
	var b := 320.0
	var m := _meisterin(tafel)
	var inh := _tafel(b, 104.0 + maxf(1.0, waren.size()) * 30.0, Tx.t("Jagdmarken-Laden"))
	_text(inh, "BwText", String(m.get("name", Tx.t("Jagdmeisterin"))), Vector2(X0, 49.0), b - 2.0 * X0, Color("b9a57c"))
	_text(inh, "BwName", Tx.t("✦ %d Jagdmarken") % marken, Vector2(X0, 63.0), b - 2.0 * X0, Color("ffcf6a"))
	if waren.is_empty():
		_text(inh, "BwText", Tx.t("Gerade hat die Jagdmeisterin nichts zu verkaufen."), Vector2(X0, 86.0), b - 2.0 * X0, Color("cdb98a"))
		return
	var y := 84.0
	for w in waren:
		var id := String(w.get("id", ""))
		var preis := int(w.get("preis", 0))
		inh.add_child(RTafel.panel("BwKarte", Rect2(X0, y, b - 2.0 * X0, 26.0), 0.0))
		var tr := TextureRect.new()
		tr.texture = Bhl.ding_tex(id)
		tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		tr.position = Vector2(X0 + 3.0, y + 2.0) * P
		tr.size = Vector2(22.0, 22.0) * P
		tr.mouse_filter = Control.MOUSE_FILTER_IGNORE
		inh.add_child(tr)
		var nm := RTafel.label("BwText", Bhl.name_von(id) if Bhl.name_von(id) != id else String(w.get("name", id)), Vector2(X0 + 30.0, y + 5.0), b - 2.0 * X0 - 150.0)
		nm.clip_text = true
		inh.add_child(nm)
		var pr := RTafel.label("BwText", "✦ %d" % preis, Vector2(b - X0 - 124.0, y + 5.0), 50.0, HORIZONTAL_ALIGNMENT_RIGHT)
		pr.add_theme_color_override("font_color", Color("ffcf6a") if marken >= preis else Color("c36a5a"))
		inh.add_child(pr)
		var k := RTafel.knopf("BwNein", Rect2(b - X0 - 68.0, y + 3.5, 64.0, 19.0), 3.0)
		k.text = Tx.t("Kaufen")
		k.disabled = marken < preis
		if k.disabled:
			k.modulate = Color(1, 1, 1, 0.45)
		k.set_meta("jagd_ware", id)
		k.pressed.connect(func(): Netz.jagd_senden({"tat": "kaufen", "id": tafel, "ware": id}))
		inh.add_child(k)
		y += 30.0

static func testdaten_laden() -> Dictionary:
	return {"art": "laden", "tafel": "jagdtafel_weidenhain", "marken": 24, "waren": [{"id": "haende_staerke", "name": "Handschuhe der Stärke", "preis": 20}, {"id": "haende_waldlaeufer", "name": "Handschuhe des Waldläufers", "preis": 20}, {"id": "haende_magie", "name": "Handschuhe der Magie", "preis": 30}]}
