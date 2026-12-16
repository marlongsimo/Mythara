extends RFenster
## Rucksack (Original: rahmen.ts tab-rucksack, index.html .tab-rucksack): 4 × 6 feste Fächer, Gegenstandsbilder, Menge oben links,
## „Tippen zum Fallenlassen“-Umschalter + Zähler im Kopf. Nur Theme (hud/riftmere.tres), Maße aus dem Original gemessen (Handy 852×393, 3-fach).
## Tippen = benutzen/anlegen (bei „Fallenlassen“ an: nach Rückfrage fallen lassen) · langes Drücken oder Rechtsklick = Aktionsmenü ·
## Ziehen auf ein anderes Fach = tauschen · Schließen-Knopf oben rechts. Liest Spielzustand.inventar. Besitzer: HUD.
signal zaehler(text: String)
static func themed() -> bool: return true
static func titel() -> String: return "Rucksack"
const PLAETZE := 24
const FELD := Vector2(104.0, 85.5)       ## iPhone-Maß: 34,6 × 28,5 CSS-Punkte (Playwright 35,5 × 29,9; Zeilenabstand 31,9)
const ABSTAND := Vector2(12.4, 10.3)
const RASTER := Vector2(37.2, 96.6)      ## 12,4 / 32,2 CSS-Punkte vom Körper
var _raster: Control
var _zaehler: Label
var _fallen := false
var bank_modus := Callable()            ## gesetzt von der Bank: (platz, id, lang) statt benutzen/Menü (Tippen = einzahlen)
var _ziehen := {}                        ## laufender Zug {von, fach, start, geist, ueber, zeit, gezogen}
var _lang: Timer

func _init() -> void:
	elem = Vector2(177.0, 232.5)

func _inhalt_bauen() -> void:
	# Kopf: Umschalter „Tippen zum Fallenlassen“ (links), Zähler „20 / 24“
	var tf := Button.new()
	tf.theme_type_variation = "Umschalter"
	tf.toggle_mode = true
	var r_tf := Rect2(15.3, 20.1, 63.4, 63.4)   # Umschalter hat keinen gebackenen Rand (Theme: Flächenstil)
	tf.position = r_tf.position
	tf.size = r_tf.size
	tf.focus_mode = Control.FOCUS_NONE
	tf.tooltip_text = Tx.t("Tippen zum Fallenlassen")
	tf.toggled.connect(func(an): _fallen = an; _tf_icon.queue_redraw())
	inhalt.add_child(tf)
	_tf_icon = Control.new()
	_tf_icon.position = (r_tf.size - Vector2(30, 30)) * 0.5
	_tf_icon.size = Vector2(30, 30)
	_tf_icon.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_tf_icon.draw.connect(func():
		var f := 30.0 / 24.0
		var c := Color("fff0d0") if _fallen else Color("b9a57c")
		_tf_icon.draw_polyline(PackedVector2Array([Vector2(12, 3) * f, Vector2(12, 15) * f]), c, 2.4, true)
		_tf_icon.draw_polyline(PackedVector2Array([Vector2(7, 10) * f, Vector2(12, 15) * f, Vector2(17, 10) * f]), c, 2.4, true)
		_tf_icon.draw_polyline(PackedVector2Array([Vector2(5, 20) * f, Vector2(19, 20) * f]), c, 2.4, true))
	tf.add_child(_tf_icon)
	var zp := Panel.new()
	zp.theme_type_variation = "Zaehler"
	var r_zp := mit_rand(Rect2(94.5, 20.1, 132.0, 64.0))
	zp.position = r_zp.position
	zp.size = r_zp.size
	zp.mouse_filter = Control.MOUSE_FILTER_IGNORE
	inhalt.add_child(zp)
	_zaehler = Label.new()
	_zaehler.theme_type_variation = "KopfZahl"
	_zaehler.position = Vector2(0, 0)
	_zaehler.size = zp.size
	_zaehler.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_zaehler.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	zp.add_child(_zaehler)
	_raster = Control.new()
	_raster.position = RASTER
	_raster.mouse_filter = Control.MOUSE_FILTER_IGNORE
	inhalt.add_child(_raster)
	_lang = Timer.new()
	_lang.one_shot = true
	_lang.wait_time = 0.5
	_lang.timeout.connect(_lang_vorbei)
	add_child(_lang)
	Spielzustand.inventar_geaendert.connect(_zeichnen)
	_zeichnen()

var _tf_icon: Control

func _zeichnen() -> void:
	for k in _raster.get_children():
		k.queue_free()
	var belegt := {}
	for p in Spielzustand.inventar.get("plaetze", []):
		belegt[int(p.get("platz", 0))] = p
	var aus: Dictionary = Spielzustand.inventar.get("ausgeruestet", {})
	_zaehler.text = "%d / %d" % [belegt.size(), PLAETZE]
	zaehler.emit(_zaehler.text)
	for i in PLAETZE:
		var fe := Button.new()   # Item-Feld (Theme „Ifeld“): Zustände normal/hover/pressed/disabled aus dem Theme
		fe.theme_type_variation = "Ifeld"
		var rf := mit_rand(Rect2(Vector2((i % 4) * (FELD.x + ABSTAND.x), (i / 4) * (FELD.y + ABSTAND.y)), FELD))
		fe.position = rf.position
		fe.size = rf.size
		fe.focus_mode = Control.FOCUS_NONE
		fe.set_meta("fach", i)
		_raster.add_child(fe)
		fe.button_down.connect(_runter.bind(i, fe))
		fe.button_up.connect(_hoch.bind(i))
		fe.gui_input.connect(_eingabe.bind(i, fe))
		if not belegt.has(i):
			continue
		var id := String(belegt[i].get("id", ""))
		var im := TextureRect.new()
		im.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		im.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		im.texture = Bhl.ding_tex(id)
		var s := FELD.y * 0.86
		im.size = Vector2(s, s)
		im.position = (fe.size - im.size) * 0.5
		im.mouse_filter = Control.MOUSE_FILTER_IGNORE
		if aus.values().has(id):
			im.modulate = Color(1, 1, 1, 0.35)
		fe.add_child(im)
		var n := int(belegt[i].get("anzahl", 1))
		if n > 1:
			var m := Label.new()
			m.theme_type_variation = "Menge"
			var mt := Bhl.menge_text(n)   # 125k / 12,5M wie in der Bank, damit die Zahl das Bild nicht verdeckt
			m.text = String(mt[0])
			m.add_theme_color_override("font_color", mt[1])
			m.position = Vector2(RAND + 15.0, RAND + 3.0)
			m.mouse_filter = Control.MOUSE_FILTER_IGNORE
			fe.add_child(m)
		fe.tooltip_text = Bhl.name_von(id)
	_ziehen = {}

func _belegt(i: int) -> String:
	for p in Spielzustand.inventar.get("plaetze", []):
		if int(p.get("platz", 0)) == i:
			return String(p.get("id", ""))
	return ""

func _runter(i: int, fe: Button) -> void:
	if _belegt(i) == "":
		return
	_ziehen = {"von": i, "start": get_global_mouse_position(), "geist": null, "ueber": -1, "gezogen": false, "lang": false}
	_lang.start()

func _hoch(i: int) -> void:
	_lang.stop()
	if _ziehen.is_empty() or int(_ziehen["von"]) != i:
		return
	var z := _ziehen
	_ziehen = {}
	if z["geist"] != null:
		(z["geist"] as Node).queue_free()
	if z["gezogen"]:
		var nach := _fach_unter(get_global_mouse_position())
		if nach >= 0 and nach != i:
			_tauschen(i, nach)
		return
	if z["lang"]:
		return
	var id := _belegt(i)
	if bank_modus.is_valid():
		bank_modus.call(i, id, false)
	elif _fallen:
		_menue(i, id, true)
	elif id == "wegstein" or id == "reisekarte":
		_menue(i, id, false)
	else:
		Netz.inventar_nutzen(i)

func _lang_vorbei() -> void:
	if _ziehen.is_empty() or _ziehen["gezogen"]:
		return
	_ziehen["lang"] = true
	if bank_modus.is_valid():
		bank_modus.call(int(_ziehen["von"]), _belegt(int(_ziehen["von"])), true)
		return
	_menue(int(_ziehen["von"]), _belegt(int(_ziehen["von"])), false)

func _eingabe(e: InputEvent, i: int, fe: Button) -> void:
	if e is InputEventMouseButton and e.button_index == MOUSE_BUTTON_RIGHT and e.pressed and _belegt(i) != "":
		if bank_modus.is_valid():
			bank_modus.call(i, _belegt(i), true)
		else:
			_menue(i, _belegt(i), false)
	elif e is InputEventMouseMotion and not _ziehen.is_empty() and int(_ziehen["von"]) == i:
		if not _ziehen["gezogen"] and (get_global_mouse_position() - _ziehen["start"]).length() > 10.0:
			_ziehen["gezogen"] = true
			_lang.stop()
			var g := TextureRect.new()
			g.texture = Bhl.ding_tex(_belegt(i))
			g.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			g.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
			g.size = Vector2(FELD.y, FELD.y) * 1.1
			g.modulate = Color(1, 1, 1, 0.85)
			g.mouse_filter = Control.MOUSE_FILTER_IGNORE
			g.z_index = 50
			inhalt.add_child(g)
			_ziehen["geist"] = g
			fe.modulate = Color(1, 1, 1, 0.35)
		if _ziehen["geist"] != null:
			var g2: Control = _ziehen["geist"]
			g2.position = inhalt.get_local_mouse_position() - g2.size * 0.5

func _fach_unter(p: Vector2) -> int:
	for k in _raster.get_children():
		if k is Button and k.get_global_rect().has_point(p):
			return int(k.get_meta("fach"))
	return -1

func _tauschen(a: int, b: int) -> void:
	# Server tauscht die Fächer und schickt das Inventar zurück (Original: tauschenFach → {t:"inv", tat:"tauschen", a, b})
	if Netz.has_method("inventar_tauschen"):
		Netz.call("inventar_tauschen", a, b)
	else:
		Netz.call("_senden", {"t": "inv", "tat": "tauschen", "a": a, "b": b})

## Aktionsmenü zum Gegenstand (Original: dingAktionen in rahmen.ts): Ausrüsten/Essen/Trinken/Benutzen, Fallen lassen (nur Rückfrage bei „Tippen zum Fallenlassen“)
func _menue(i: int, id: String, nur_fallen: bool) -> void:
	var h := Bhl.hud_von(self)
	if h == null or not h.has_method("fenster_oeffnen"):
		return
	var g: Dictionary = Netz.gegenstand(id)
	var akt: Array = []
	if nur_fallen:
		akt.append({"text": Tx.t("Ja, fallen lassen"), "sym": "⬇️", "tat": func(): Netz.inventar_ablegen(i), "haupt": true})
		akt.append({"text": Tx.t("Abbrechen"), "sym": "✕", "tat": func(): pass})
	else:
		# Original rahmen.ts: Wegstein → „Reiben“, Reisekarte → „Reisen“ (öffnet das Wegstein-Menü; erst nach dem Schließen des Aktionsmenüs)
		if id == "wegstein" or id == "reisekarte":
			var reise := id == "reisekarte"
			akt.append({"text": Tx.t("Reisen") if reise else Tx.t("Reiben"), "sym": "🗺" if reise else "✨", "tat": func(): h.fenster_oeffnen.call_deferred("teleport", "teleport"), "haupt": true})
		elif g.get("platz") != null and String(g.get("platz")) != "":
			akt.append({"text": Tx.t("Ausrüsten"), "sym": "🛡️", "tat": func(): Netz.inventar_nutzen(i), "haupt": true})
			for z in Netz.reise_schmuck().get(id, {}).get("ziele", []):   # Etappe 1: Reise-Schmuck auch aus dem Rucksack reiben
				var zid := String(z["id"])
				akt.append({"text": Tx.t("Reiben: %s") % String(z["name"]), "sym": "✨", "tat": func(): Netz.schmuck_reiben(zid, {"fach": i})})
		elif g.get("trank"):
			var essen := String(g.get("art", "")) == "Essen"
			akt.append({"text": Tx.t("Essen") if essen else Tx.t("Trinken"), "sym": "🍞" if essen else "🧪", "tat": func(): Netz.inventar_nutzen(i), "haupt": true})
		elif g.has("reise"):   # Wachtsiegel: einmalige Reise
			akt.append({"text": Tx.t("Siegel brechen (Reise)"), "sym": "✨", "tat": func(): Netz.inventar_nutzen(i), "haupt": true})
		else:
			akt.append({"text": Tx.t("Benutzen"), "sym": "✋", "tat": func(): Netz.inventar_nutzen(i), "haupt": true})
		akt.append({"text": Tx.t("Fallen lassen"), "sym": "⬇️", "tat": func(): Netz.inventar_ablegen(i)})
	var p: Vector2 = h.get_local_mouse_position()
	var selt := Bhl.seltenheit(id)
	h.fenster_oeffnen("aktionsmenue", "aktionsmenue", {"x": p.x, "y": p.y, "gruppen": [{"kopf": Bhl.name_von(id), "farbe": Bhl.name_farbe(selt), "aktionen": akt}]})
