extends Control
## Bankfenster im Theme-Look (hud/riftmere.tres, Varianten „Bank…“; gebacken aus „#ez-konto .tafel.bank“ des Originals, Logik aus client/src/bank.ts).
## Maße in Bildpunkten (3 × CSS-Punkt, Handy quer 852×393); die Wurzel skaliert mit Riftmere.PX in die HUD-Einheiten. Keine Einzel-Stile – nur Theme.
## Reiter (∞, je Reiter das Bild des ersten Gegenstands, +), Suche hinter der Lupe, Raster 14 Spalten, Mengen 1·5·10·X·Alle, Platzhalter, Alles einzahlen
## (Rucksack/Ausrüstung). Rechts daneben der eigene Rucksack (Theme-Fenster): Tippen = einzahlen, langes Drücken/Rechtsklick = Menü.
## Tippen auf ein Bankfach = abheben, langes Drücken/Rechtsklick = Menü (Abheben 1/5/10/X/Alle, Reiter, Untersuchen).
##
## `daten` (Dictionary, alles optional; ohne `daten` liest das Fenster Spielzustand.inventar["roh"]):
##   ort: String · kiste: bool (ohne Wirkung – die Bankkiste öffnet die normale Bank, Nutzer 15.12.; ohne „bank“ liest das Fenster live vom Server) · bank: [[id, anzahl], …] (0 = Platzhalter) · tabs: {id: 1…9} · platzhalter: bool · plaetze: int (200)
##   rucksack: 24 Einträge, je null oder [id, anzahl] (sonst aus Spielzustand)
## Aktionen (Netz.bank_bitten(m)): {tat:"ein"|"ab", g, menge (0 = alle), tab?} · {tat:"alles", was:"rucksack"|"ausruestung"} · {tat:"platzhalter", platzhalter}
##   · {tat:"tab", g, tab} · {tat:"tauschen", a, b}. Besitzer: HUD.
signal schliessen
static func frei() -> bool: return true   # HUD setzt das Fenster nicht selbst (Position: Mitte des nutzbaren Bereichs, Rucksack rechts)
static func titel() -> String: return "Bank"

const P := 3.0                    ## Bildpunkte je CSS-Punkt
static var BREITE := Werte.zahl("fenster.bank.breite", 539.6)             ## Tafel höchstens so breit (CSS-Punkte); mit angedocktem Rucksack ggf. schmaler (Sicherheitsrand)
const RAND := 14.0                ## Schatten im Rahmenbild (CSS-Punkte)
static var KOPF_UNTEN := Werte.zahl("fenster.bank.kopf_unten", 50.4)          ## Raster beginnt hier (ab Tafel-Oberkante)
static var FUSS := Werte.zahl("fenster.bank.fuss", 37.2)                ## Raster-Ende bis Tafel-Unterkante (5 + 25,5 + 6,7)
const MENGEN := ["1", "5", "10", "x", "alle"]
const FACH_TYP := {"gewoehnlich": "BankFach", "selten": "BankFachSelten", "episch": "BankFachEpisch", "legendaer": "BankFachLegendaer", "mythisch": "BankFachMythisch"}

var daten = null
var _menge := "1"
var _x_wert := 50
var _reiter := 0
var _suche := ""
var _suche_an := false
var _ruck: Control
var _wurzel: Control
var _hoehe := 229.6
var _breite := BREITE
var _R := BREITE - 18.0

func _init() -> void:
	mouse_filter = Control.MOUSE_FILTER_STOP

func _ready() -> void:
	theme = Riftmere.theme()
	if not _eigene_daten():
		Spielzustand.inventar_geaendert.connect(_neu)
	_andocken.call_deferred()
	_neu()

func _exit_tree() -> void:
	if is_instance_valid(_ruck):
		_ruck.queue_free()

# ── Daten ──
## true nur bei Testdaten mit eigener Bank; Optionen wie {"kiste": true} allein lassen die Bank live vom Server lesen
func _eigene_daten() -> bool:
	return daten is Dictionary and daten.has("bank")

func _bank() -> Array:
	if _eigene_daten():
		return daten.get("bank", [])
	return Spielzustand.inventar.get("roh", {}).get("bank", [])

func _tabs() -> Dictionary:
	if _eigene_daten():
		return daten.get("tabs", {})
	return Spielzustand.inventar.get("roh", {}).get("bankTabs", {})

func _platzhalter() -> bool:
	if _eigene_daten():
		return bool(daten.get("platzhalter", false))
	return bool(Spielzustand.inventar.get("roh", {}).get("bankPlatzhalter", false))

func _stueck() -> int:
	match _menge:
		"alle": return 0
		"x": return _x_wert
	return int(_menge)

## Etappe 1: „als Lagerschein abheben“ – Schalter, gemerkt wie im Web (localStorage ez_bank_schein); nur wenn Lagerscheine an sind
static var schein_modus := false
static var test_schein := false   # nur Bildschirmfotos/Tests: Lagerscheine an ohne Server
func _schein_an() -> bool:
	return test_schein or (Netz.has_method("lagerschein_an") and Netz.lagerschein_an())

## Nachricht an den Server: beim Abheben mit Lagerschein-Schalter {schein: true}; {} = nicht senden (Hinweis im Chat)
func nachricht(m: Dictionary) -> Dictionary:
	if String(m.get("tat", "")) == "ab" and schein_modus and _schein_an():
		var g: Dictionary = Netz.gegenstand(String(m.get("g", "")))
		if int(g.get("stapel", 0)) > 0:   # stapelt ohnehin: kein Schein (shared/lagerschein.ts scheinMoeglich)
			Spielzustand.chat_hinzufuegen({"von": "", "text": Tx.t("%s kann kein Lagerschein werden.") % Bhl.name_von(String(m.get("g", ""))), "zeit": Time.get_unix_time_from_system() * 1000.0, "kanal": "system", "id": -1})
			return {}
		var n := m.duplicate()
		n["schein"] = true
		return n
	return m

func _senden(m0: Dictionary) -> void:
	var m := nachricht(m0)
	if m.is_empty():
		return
	if not Bhl.netz("bank_bitten", [m]):
		print("bank_bitten: ", m)

func _plaetze() -> int:
	return int(daten.get("plaetze", 200)) if _eigene_daten() else 200

# ── Aufbau ──
func _neu() -> void:
	if not is_inside_tree():
		return
	for k in get_children():
		remove_child(k)
		k.queue_free()
	var bank := _bank()
	var tabs := _tabs()
	var q := _suche.strip_edges().to_lower()
	var anzahl_reiter := 0
	for v in tabs.values():
		anzahl_reiter = maxi(anzahl_reiter, int(v))
	if _reiter > anzahl_reiter:
		_reiter = 0
	_breite = _breite_ermitteln()
	var R := _breite - 18.0                  # rechter Inhaltsrand der Tafel
	_R = R
	var raster_b := _breite - 36.1
	var spalten := maxi(1, int((raster_b - 1.4 + 2.8) / 35.2))
	var teiler := (raster_b - 1.4 + 2.8) / float(spalten)   # Spaltenbreite + Lücke (Raster: auto-fill, Felder wachsen)
	var fach := teiler - 2.8
	# Sicht: nach Reiter-Ordnung sortiert (kein Reiter = 99), Platz in der Bank merken
	var sicht: Array = []
	for i in bank.size():
		var g := String(bank[i][0])
		if q != "" and not Bhl.name_von(g).to_lower().contains(q):
			continue
		var tg := int(tabs.get(g, 0))
		if _reiter != 0 and tg != _reiter:
			continue
		sicht.append({"g": g, "n": int(bank[i][1]), "i": i, "o": (tg if tg != 0 else 99)})
	if _reiter == 0:
		sicht.sort_custom(func(a, b): return a.o < b.o or (a.o == b.o and a.i < b.i))
	# Raster vermessen (CSS-Punkte; Trenner zwischen den Reiter-Gruppen)
	var plan: Array = []
	var y := 0.0
	var spalte := 0
	var vorher := -1
	for s in sicht:
		if _reiter == 0 and vorher != -1 and s.o != vorher:
			y += teiler
			plan.append({"trenn": y - 1.5})
			spalte = 0
		elif spalte >= spalten:
			y += teiler
			spalte = 0
		vorher = s.o
		plan.append({"g": s.g, "n": s.n, "i": s.i, "x": spalte * teiler, "y": y, "f": fach})
		spalte += 1
	var inhalt_h := (y + fach) if sicht.size() > 0 else 0.0
	var raster_h := clampf(inhalt_h + 11.0, 46.0, 196.0) if sicht.size() > 0 else 56.0
	_hoehe = KOPF_UNTEN + raster_h + FUSS
	var tafel := Vector2(_breite, _hoehe)
	size = (tafel + Vector2(RAND, RAND) * 2.0) * P * Riftmere.PX
	_wurzel = Control.new()
	_wurzel.scale = Vector2(Riftmere.PX, Riftmere.PX)
	_wurzel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_wurzel)
	var o := Vector2(RAND, RAND) * P          # Ursprung der Tafel in Bildpunkten
	var rahmen := Panel.new()
	rahmen.theme_type_variation = "BankRahmen"
	rahmen.position = Vector2.ZERO
	rahmen.size = (tafel + Vector2(RAND, RAND) * 2.0) * P
	_wurzel.add_child(rahmen)
	# Titel
	var ort := String(daten.get("ort", "Bank der Splitterlande")) if daten is Dictionary else "Bank der Splitterlande"
	var tl := Label.new()
	tl.theme_type_variation = "BankTitel"
	tl.text = Tx.t(ort).to_upper()
	tl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	tl.position = o + Vector2(0, 5.0 * P)
	tl.size = Vector2(tafel.x * P, 16.0 * P)
	tl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_wurzel.add_child(tl)
	var x := _knopf("BankZu", Rect2(_breite - 30.8, 9.5, 21.3, 21.3), "✕", o)
	x.pressed.connect(func(): schliessen.emit())
	# Kopfzeile: Reiter oder Suchfeld, Zähler, Lupe
	if _suche_an:
		_suchfeld(o)
	else:
		_reiter_bauen(bank, tabs, anzahl_reiter, o)
	var pl := Label.new()
	pl.theme_type_variation = "BankZahl"
	pl.text = "%d / %d" % [bank.size(), _plaetze()]
	pl.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	pl.position = o + Vector2(R - 28.4 - 113.1, 26.6) * P
	pl.size = Vector2(113.1, 14.0) * P
	pl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	if not _suche_an:
		_wurzel.add_child(pl)
	var sk := _knopf("BankSuche", Rect2(R - 24.1, 22.1, 24.1, 24.1), "", o)
	sk.toggle_mode = false
	if _suche_an:
		sk.modulate = Color(1.6, 1.4, 0.8)
	sk.pressed.connect(func():
		_suche_an = not _suche_an
		if not _suche_an:
			_suche = ""
		_neu())
	_lupe(sk)
	# Raster
	var rt := Panel.new()
	rt.theme_type_variation = "BankRaster"
	var r_raster := Rect2(18.0 - 2.0, KOPF_UNTEN - 2.0, raster_b + 4.0, raster_h + 4.0)
	rt.position = o + r_raster.position * P
	rt.size = r_raster.size * P
	rt.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_wurzel.add_child(rt)
	var sc := ScrollContainer.new()
	sc.position = o + Vector2(18.0, KOPF_UNTEN + 0.5) * P
	sc.size = Vector2(raster_b, raster_h - 1.0) * P
	sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	sc.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_AUTO
	_wurzel.add_child(sc)
	var flaeche := Control.new()
	flaeche.custom_minimum_size = Vector2(raster_b, inhalt_h + 11.0) * P
	flaeche.mouse_filter = Control.MOUSE_FILTER_PASS
	sc.add_child(flaeche)
	if sicht.is_empty():
		var le := Label.new()
		le.theme_type_variation = "BankLeer"
		le.text = Tx.t("Nichts gefunden.") if bank.size() > 0 else Tx.t("Deine Bank ist leer. Tippe rechts im Rucksack etwas an, um es einzuzahlen.")
		le.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		le.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		le.position = Vector2(0, 14.0 * P)
		le.size = Vector2(raster_b * P, 30.0 * P)
		flaeche.add_child(le)
	var fachfelder: Array = []      # [Rect2, Fach] für die Treffer-Suche
	for e in plan:
		if e.has("trenn"):
			var tr := ColorRect.new()
			tr.color = Color("6d5632")
			tr.position = Vector2(2.8, 5.3 + e.trenn) * P
			tr.size = Vector2((raster_b - 5.0) * P, 1.0)
			tr.mouse_filter = Control.MOUSE_FILTER_IGNORE
			flaeche.add_child(tr)
			continue
		var fb := _fach(e)
		flaeche.add_child(fb)
		fachfelder.append([Rect2(fb.position, fb.size), e])
	RTafel.ohne_faenger(flaeche)
	RTafel.tippen(flaeche, func(pos: Vector2):     # Tippen = abheben, Halten/Rechtsklick = Menü; Wischen scrollt
		for t in fachfelder:
			if (t[0] as Rect2).has_point(pos):
				return t[1]
		return null,
		func(e): if int(e.n) > 0: _senden({"tat": "ab", "g": String(e.g), "menge": _stueck()}),
		func(e): _fach_menue(e))
	_ziehen_anschliessen(flaeche, fachfelder)
	# Leiste unten: Mengen links, Platzhalter und „Alles einzahlen“ rechts
	_leiste_bauen(o)

## Ziehen in der Bank (Befund des Nutzers, wie im Rucksack): Fach auf ein anderes Fach = tauschen ({tat:"tauschen", a, b}), auf einen Reiter oben =
## in diesen Reiter legen ({tat:"tab", g, tab}). Weil die Bank scrollt, startet das Ziehen erst, wenn der Finger ZIEH_MS auf dem Fach lag und sich dann
## bewegt; schnelles Wischen scrollt weiter. Langes Drücken ohne Bewegung öffnet weiter das Menü, Tippen hebt ab (RTafel.tippen).
static var ZIEH_MS := Werte.ganz("fenster.bank.zieh_ms", 160)
static var ZIEH_WEG := Werte.zahl("fenster.bank.zieh_weg", 18.0)
var _reiter_ziele: Array = []      ## [Knopf, Reiternummer]
var _zg := {}                      ## laufendes Ziehen: {e, start, t, an, geist}
func _ziehen_anschliessen(fl: Control, felder: Array) -> void:
	var finde := func(pos: Vector2):
		for t in felder:
			if (t[0] as Rect2).has_point(pos):
				return t[1]
		return null
	fl.gui_input.connect(func(ev: InputEvent):
		if ev is InputEventMouseButton and ev.button_index == MOUSE_BUTTON_LEFT:
			if ev.pressed:
				var e = finde.call(ev.position)
				_zg = {"e": e, "start": ev.position, "t": Time.get_ticks_msec(), "an": false, "geist": null} if e != null else {}
			elif not _zg.is_empty():
				var z := _zg
				_zg = {}
				if z["an"]:
					if z["geist"] != null and is_instance_valid(z["geist"]):
						(z["geist"] as Node).queue_free()
					_ablegen(z["e"], finde.call(ev.position), fl.get_global_transform() * ev.position)
					fl.accept_event()
		elif ev is InputEventMouseMotion and not _zg.is_empty():
			if not _zg["an"]:
				var weg: float = (ev.position - (_zg["start"] as Vector2)).length()
				if weg > ZIEH_WEG:
					if Time.get_ticks_msec() - int(_zg["t"]) >= ZIEH_MS and int(_zg["e"].n) >= 0:
						_zg["an"] = true
						var g := TextureRect.new()
						g.texture = Bhl.ding_tex(String(_zg["e"].g), int(_zg["e"].n) == 0)
						g.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
						g.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
						g.size = Vector2(28.0, 28.0) * P
						g.modulate = Color(1, 1, 1, 0.85)
						g.mouse_filter = Control.MOUSE_FILTER_IGNORE
						g.z_index = 50
						_wurzel.add_child(g)
						_zg["geist"] = g
					else:
						_zg = {}   # schnelles Wischen: scrollen wie bisher
						return
			if _zg.get("an", false):
				var g2: Control = _zg["geist"]
				g2.position = _wurzel.get_global_transform().affine_inverse() * (fl.get_global_transform() * ev.position) - g2.size * 0.5
				fl.accept_event())   # nicht scrollen, solange gezogen wird

func _ablegen(von: Dictionary, auf, global: Vector2) -> void:
	for rz in _reiter_ziele:
		var b: Control = rz[0]
		if is_instance_valid(b) and b.get_global_rect().has_point(global):
			if int(von.n) > 0:
				_senden({"tat": "tab", "g": String(von.g), "tab": int(rz[1])})
			return
	if auf != null and int(auf.i) != int(von.i):
		_senden({"tat": "tauschen", "a": int(von.i), "b": int(auf.i)})

## Knopf aus dem Theme; r in CSS-Punkten relativ zur Tafel (Element ohne Schatten), das Bild hat 3 CSS-Punkte Rand
func _knopf(variante: String, r: Rect2, text: String, o: Vector2) -> Button:
	var b := Button.new()
	b.theme_type_variation = variante
	b.text = text
	b.focus_mode = Control.FOCUS_NONE
	b.position = o + (r.position - Vector2(3, 3)) * P
	b.size = (r.size + Vector2(6, 6)) * P
	_wurzel.add_child(b)
	return b

func _lupe(b: Control) -> void:
	var c := Control.new()
	c.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	c.draw.connect(func():
		var m := c.size * 0.5 + Vector2(-2.5, -2.5) * P * 0.5
		var k := Color("e9cf8e")
		var w := 2.2 * 0.75 * P * 0.55
		c.draw_arc(m, 6.0 * 0.75 * P * 0.5 * 1.45, 0.0, TAU, 28, k, w * 1.4, true)
		c.draw_line(m + Vector2(4.4, 4.4) * P * 0.72, m + Vector2(8.6, 8.6) * P * 0.72, k, w * 1.4, true))
	b.add_child(c)

func _fach(e: Dictionary) -> Button:
	var g: String = e.g
	var n: int = e.n
	var b := Button.new()
	var selt := Bhl.seltenheit(g)
	b.theme_type_variation = "BankFachPlatz" if n == 0 else String(FACH_TYP.get(selt, "BankFach"))
	b.focus_mode = Control.FOCUS_NONE
	var FACH := float(e.f)
	b.position = Vector2(1.4 + e.x - 3.0, 5.3 + e.y - 3.0) * P
	b.size = Vector2(FACH + 6.0, FACH + 6.0) * P
	b.tooltip_text = "%s %s" % [Bhl.name_von(g), ("×" + Bhl.zahl(n)) if n > 0 else "(" + Tx.t("Platzhalter") + ")"]
	var im := TextureRect.new()
	im.texture = Bhl.ding_tex(g, n == 0)
	im.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	im.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	im.position = Vector2(3.0 + 2.9, 3.0 + 2.9) * P * 0.5 + Vector2(1.5, 1.5) * P * 0.5
	im.size = Vector2(FACH, FACH) * 0.82 * P
	im.position = Vector2(3.0 + FACH * 0.09, 3.0 + FACH * 0.09) * P
	im.mouse_filter = Control.MOUSE_FILTER_IGNORE
	im.modulate = Color(1, 1, 1, 0.32 if n == 0 else 1.0)
	b.add_child(im)
	var mt := Bhl.menge_text(n)
	var lb := Label.new()
	lb.theme_type_variation = "Menge"
	lb.text = String(mt[0]) if n > 0 else "0"
	lb.add_theme_color_override("font_color", mt[1] if n > 0 else Color("9c8a66"))
	lb.position = Vector2(3.0 + 3.5, 3.0 + 1.5) * P
	lb.mouse_filter = Control.MOUSE_FILTER_IGNORE
	b.add_child(lb)

	return b

## Breite der Tafel: neben dem angedockten Rucksack (Original: min(760 px, (Breite − Rucksack − 22) / Zoom)), höchstens BREITE
func _breite_ermitteln() -> float:
	var h := Bhl.hud_von(self)
	if h == null or not h.has_method("nutzbar"):
		return BREITE
	var nb: Rect2 = h.nutzbar()
	var css := 923.0 / 393.0
	var rs_links := nb.end.x - (852.0 - 763.4) * css - Werte.leistenabstand() * css - 177.0 * css      # linke Kante des Rucksack-Körpers
	var links := nb.position.x + 14.0 * css
	return clampf((rs_links - clampf(Werte.zahl("fenster.bank.rucksack_abstand", 8.0), 2.0, 18.0) * css - links) / css, 300.0, BREITE)

func _reiter_bauen(bank: Array, tabs: Dictionary, anzahl: int, o: Vector2) -> void:
	_reiter_ziele = []
	var erster := func(t: int) -> String:
		for b in bank:
			if int(tabs.get(String(b[0]), 0)) == t:
				return String(b[0])
		return ""
	var knoepfe: Array = []
	for r in anzahl + 1:
		knoepfe.append(r)
	if anzahl < 9:
		knoepfe.append(-1)
	for i in knoepfe.size():
		var r: int = knoepfe[i]
		var an := (r == _reiter)
		var v := "BankBreitAn" if an else ("BankBreitNeu" if r == -1 else "BankBreit")
		var g: String = erster.call(r) if r > 0 else ""
		var b := _knopf(v, Rect2(18.0 + i * 29.8, 22.1, 27.0, 24.1), "∞" if r == 0 else ("+" if r == -1 else ("" if g != "" else str(r))), o)
		b.tooltip_text = Tx.t("Alle Gegenstände") if r == 0 else Tx.t("Reiter {1}", [r])
		if g != "":
			var im := TextureRect.new()
			im.texture = Bhl.ding_tex(g)
			im.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			im.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
			im.position = Vector2(3.0, 3.0) * P + Vector2(1.0, 0.5) * P
			im.size = Vector2(25.0, 23.1) * P
			im.mouse_filter = Control.MOUSE_FILTER_IGNORE
			b.add_child(im)
		if r >= 0:
			b.pressed.connect(func():
				_reiter = r
				_neu())
		_reiter_ziele.append([b, (anzahl + 1) if r == -1 else r])   # Ziehen auf einen Reiter legt den Gegenstand hinein (∞ = aus dem Reiter nehmen)

func _suchfeld(o: Vector2) -> void:
	var le := LineEdit.new()
	le.theme_type_variation = "Eingabe"
	le.position = o + Vector2(18.0, 22.1) * P
	le.size = Vector2(_R - 18.0 - 28.0, 24.1) * P
	le.placeholder_text = Tx.t("Suchen …")
	le.text = _suche
	le.text_changed.connect(func(s):
		_suche = s
		_neu())
	_wurzel.add_child(le)
	le.grab_focus.call_deferred()
	le.caret_column = le.text.length()

func _leiste_bauen(o: Vector2) -> void:
	var y := _hoehe - FUSS + 5.0 + 0.0 + KOPF_UNTEN - KOPF_UNTEN   # = Raster-Ende + 5
	y = KOPF_UNTEN + (_hoehe - KOPF_UNTEN - FUSS) + 5.0
	var x := 18.0
	for m in MENGEN:
		var s: String = "X" if m == "x" else (Tx.t("Alle") if m == "alle" else m)
		if m == "x" and _menge == "x":
			s = "X (%d)" % _x_wert
		var w := 27.0 if s.length() < 4 else 27.0 + (s.length() - 3) * 5.0
		var an: bool = (m == _menge)
		var b := _knopf("BankMengeAn" if an else "BankMenge", Rect2(x, y + 1.4, w, 22.7), s, o)
		b.pressed.connect(func():
			_menge = m
			_neu())
		x += w + 2.8
	# rechts: Platzhalter, „Alles einzahlen“ (Rucksack, Ausrüstung)
	var pa := _platzhalter()
	var rechts := _breite - 18.0
	var alles := ["ausruestung", "rucksack"]
	for was in alles:
		var b := _knopf("BankAlles", Rect2(rechts - 18.5, y, 18.5, 25.5), "", o)
		var w2 = was
		var tex: Texture2D = load("res://hud/bilder/bank_%s.webp" % w2)
		var im := TextureRect.new()
		im.texture = tex
		im.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		im.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		im.position = Vector2(3.0 + 0.2, 3.0 + 0.6) * P
		im.size = Vector2(18.1, 18.1) * P
		im.mouse_filter = Control.MOUSE_FILTER_IGNORE
		b.add_child(im)
		var pf := Control.new()
		pf.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
		pf.mouse_filter = Control.MOUSE_FILTER_IGNORE
		pf.draw.connect(func():
			Bhl.pfeil_hoch(pf, Rect2(pf.size.x * 0.5 - 2.2 * P, pf.size.y - 12.5 * P, 4.4 * P, 6.2 * P), Color("8fe07a")))
		b.add_child(pf)
		b.tooltip_text = Tx.t("Den ganzen Rucksack einzahlen") if was == "rucksack" else Tx.t("Alles Angelegte einzahlen")
		b.pressed.connect(func(): _senden({"tat": "alles", "was": w2}))
		rechts -= 18.5 + 5.6
	if _schein_an():   # Etappe 1: Lagerschein-Schalter links vom Platzhalter (gleiche Knopfform)
		var sm := schein_modus
		var sk := _knopf("BankPlatzhAn" if sm else "BankPlatzh", Rect2(rechts - 24.1, y, 24.1, 25.5), "", o)
		sk.tooltip_text = Tx.t("Als Lagerschein abheben: alles in EIN Rucksackfach")
		sk.set_meta("schein_schalter", true)
		sk.add_child(load("res://hud/fenster_inventar.gd").schein_blatt(Rect2(Vector2(10.0, 9.0) * P, Vector2(10.0, 13.0) * P)))
		sk.pressed.connect(func():
			schein_modus = not schein_modus
			_neu())
		rechts -= 24.1 + 5.6
	var pz := _knopf("BankPlatzhAn" if pa else "BankPlatzh", Rect2(rechts - 24.1, y, 24.1, 25.5), "", o)
	pz.tooltip_text = Tx.t("Platzhalter an/aus: Hebst du alles ab, bleibt das Feld stehen")
	var sy := Control.new()
	sy.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	sy.mouse_filter = Control.MOUSE_FILTER_IGNORE
	sy.draw.connect(func():
		var r := Rect2(sy.size * 0.5 - Vector2(5.0, 5.0) * P * 0.7, Vector2(10.0, 10.0) * P * 0.7)
		if pa:
			sy.draw_rect(r, Color("c99a3c"))
		else:
			var k := Color("c9a24f")
			var d := 2.4 * P * 0.7
			var xx := r.position.x
			while xx < r.end.x:
				sy.draw_line(Vector2(xx, r.position.y + 1.0), Vector2(minf(xx + d, r.end.x), r.position.y + 1.0), k, 3.0)
				sy.draw_line(Vector2(xx, r.end.y - 1.0), Vector2(minf(xx + d, r.end.x), r.end.y - 1.0), k, 3.0)
				xx += d * 2.0
			var yy := r.position.y
			while yy < r.end.y:
				sy.draw_line(Vector2(r.position.x + 1.0, yy), Vector2(r.position.x + 1.0, minf(yy + d, r.end.y)), k, 3.0)
				sy.draw_line(Vector2(r.end.x - 1.0, yy), Vector2(r.end.x - 1.0, minf(yy + d, r.end.y)), k, 3.0)
				yy += d * 2.0)
	pz.add_child(sy)
	pz.pressed.connect(func(): _senden({"tat": "platzhalter", "platzhalter": not pa}))

# ── Menüs (Aktionsmenü des HUD) ──
## ding = {platz, id}: Server-Einträge zum Gegenstand anhängen (Gegenstand-Info, #694)
func _menue_zeigen(kopf: String, farbe: Color, akt: Array, ding := {}) -> void:
	var h := Bhl.hud_von(self)
	if h == null or not h.has_method("fenster_oeffnen"):
		return
	var p: Vector2 = h.get_local_mouse_position()
	var zeig := func(liste: Array): h.fenster_oeffnen("aktionsmenue", "aktionsmenue", {"x": p.x, "y": p.y, "gruppen": [{"kopf": kopf, "farbe": farbe, "aktionen": liste}]})
	if ding.is_empty():
		zeig.call(akt)
	else:
		FigurenMenue.ding_anhaengen(String(ding["platz"]), String(ding["id"]), akt, zeig)

func _menge_name(m: String) -> String:
	return "X" if m == "x" else (Tx.t("Alle") if m == "alle" else m)

func _mit_menge(tat: String, g: String, m: String, tab := 0) -> void:
	if m == "x":
		_senden({"tat": tat, "g": g, "menge": _x_wert, "tab": tab} if tab > 0 else {"tat": tat, "g": g, "menge": _x_wert})
		return
	var n := 0 if m == "alle" else int(m)
	_senden({"tat": tat, "g": g, "menge": n, "tab": tab} if tab > 0 else {"tat": tat, "g": g, "menge": n})

func _fach_menue(e: Dictionary) -> void:
	var g: String = e.g
	var n: int = e.n
	var akt: Array = []
	var farbe: Color = Bhl.name_farbe(Bhl.seltenheit(g))
	if n == 0:
		akt.append({"text": Tx.t("Platzhalter entfernen"), "sym": "✖", "tat": func(): _senden({"tat": "platzhalter_entfernen", "fach": int(e.i)})})
		akt.append({"text": Tx.t("Alle Platzhalter entfernen"), "sym": "🧹", "tat": func(): _senden({"tat": "platzhalter_entfernen", "alle": true})})
		_menue_zeigen(Bhl.name_von(g) + " · " + Tx.t("Platzhalter"), Color("9c8a66"), akt)
		return
	for m in MENGEN:
		var mm: String = m
		akt.append({"text": "%s: %s" % [Tx.t("Abheben"), _menge_name(mm)], "sym": "⬇", "tat": func(): _mit_menge("ab", g, mm), "haupt": mm == "1"})
	var tabs := _tabs()
	var nr := 0
	for v in tabs.values():
		nr = maxi(nr, int(v))
	var jetzt := int(tabs.get(g, 0))
	for t in range(1, nr + 1):
		if t != jetzt:
			var tt: int = t
			akt.append({"text": Tx.t("In Reiter {1}", [t]), "sym": "🗂", "tat": func(): _senden({"tat": "tab", "g": g, "tab": tt})})
	if nr < 9:
		akt.append({"text": Tx.t("In neuen Reiter"), "sym": "➕", "tat": func(): _senden({"tat": "tab", "g": g, "tab": nr + 1})})
	if jetzt != 0:
		akt.append({"text": Tx.t("Aus dem Reiter nehmen"), "sym": "↩", "tat": func(): _senden({"tat": "tab", "g": g, "tab": 0})})
	_menue_zeigen(Bhl.name_von(g), farbe, akt, {"platz": "bank", "id": str(int(e.get("i", -1)))})

# ── Rucksack rechts daneben ──
func _andocken() -> void:
	var h := Bhl.hud_von(self)
	if h == null:
		return
	# Platz der Tafel: Mitte des nutzbaren Bereichs, linker Rand 14 CSS-Punkte
	var nb: Rect2 = h.nutzbar()
	var css := 923.0 / 393.0
	position = Vector2(nb.position.x + (14.0 - RAND) * css, nb.position.y + (nb.size.y - _hoehe * css) * 0.5 - RAND * css)
	var rs: Control = load("res://hud/fenster_inventar.gd").new()
	rs.bank_modus = _rucksack_tipp
	h.rucksack_beigabe_oeffnen(rs)
	_ruck = rs

func _rucksack_tipp(i: int, id: String, lang: bool) -> void:
	if id == "":
		return
	if not lang:
		_mit_menge("ein", id, _menge, _reiter)
		return
	var akt: Array = []
	for m in MENGEN:
		var mm: String = m
		akt.append({"text": "%s: %s" % [Tx.t("Einzahlen"), _menge_name(mm)], "sym": "⬆", "tat": func(): _mit_menge("ein", id, mm, _reiter), "haupt": mm == "1"})
	_menue_zeigen(Bhl.name_von(id), Bhl.name_farbe(Bhl.seltenheit(id)), akt, {"platz": "rucksack", "id": str(i)})
