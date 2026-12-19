extends Skala
## Willkommen-Bildschirm nach der Anmeldung – 1:1 nach realtime/client/willkommen.html + start.css im Theme-Look (Varianten „Wk…“, Teile aus dem Original gebacken).
## Maße in CSS-Punkten des Handys (852×393) bei Tafel-Zoom 0,467 (Original: start-passen.js). Links Neuigkeiten (hud/daten/neuigkeiten.json),
## rechts Welt wählen, unten „Ins Spiel“. Keine Fußzeile und kein Mac/Windows-Link (gibt es in der App nicht).
## Ins Spiel: hat das Konto noch keinen Helden (Spielzustand.helden leer) → Figurenerstellung, sonst held_waehlen + beitreten. Besitzer: HUD.
const P := 3.0
const ZB := 0.467
const TAFEL_B := 382.0
const TAFEL_H := 298.1
const PAD := 50.0
var _inhalt: Control
var _menue: Control
var _geplant := false
var _uhr: Timer
static var test_grund: Dictionary = {}   # nur Bildschirmfotos

func _ready() -> void:
	entwurf_hoehe = 923.0
	super._ready()
	theme = Riftmere.theme()
	neu_angeordnet.connect(_neu)
	Spielzustand.konto_geaendert.connect(_neu)
	Spielzustand.meldung_neu.connect(func(_m): _neu())
	if Spielzustand.has_signal("abmelde_grund_geaendert"):   # Netz (#459): Abmeldung wegen Inaktivität/anderem Gerät
		Spielzustand.connect("abmelde_grund_geaendert", _neu)
	Einstellungen.geaendert.connect(func(n): if n == "sprache": _neu())
	Welten.lesen()
	_uhr = Timer.new()
	_uhr.wait_time = 30.0
	_uhr.autostart = true
	_uhr.timeout.connect(_welten_laden)
	add_child(_uhr)
	_neu()
	_welten_laden()

func _neu() -> void:
	if _geplant:
		return
	_geplant = true
	_bauen.call_deferred()

func _name_text() -> String:
	var k = Spielzustand.konto
	if k is Dictionary:
		var n := String(k.get("name", k.get("email", "")))
		return n.split("@")[0] if n != "" else Tx.t("Wanderer")
	return Tx.t("Wanderer")

func _txt(variante: String, text: String, r: Rect2, ausr := HORIZONTAL_ALIGNMENT_LEFT, mitte := false, umbruch := false) -> Label:
	var l := Label.new()
	l.theme_type_variation = variante
	if umbruch:
		l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART    # vor Text und Größe setzen, sonst klemmt die Mindestbreite
	l.text = text
	l.position = r.position * P
	l.size = r.size * P
	l.horizontal_alignment = ausr
	if mitte:
		l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return l

func _tw(variante: String, s: String) -> float:
	var f: Font = theme.get_font("font", variante)
	return f.get_string_size(s, HORIZONTAL_ALIGNMENT_LEFT, -1, theme.get_font_size("font_size", variante)).x / P

## Höhe eines umbrochenen Labels in Punkten (Zeilen × (Schrifthöhe + Zeilenabstand)) – so umbricht Godot wirklich, nicht das Probemaß
func _hoehe_label(l: Label) -> float:
	var n := maxi(1, l.get_line_count())
	var f: Font = theme.get_font("font", l.theme_type_variation)
	var fs := theme.get_font_size("font_size", l.theme_type_variation)
	return n * (f.get_height(fs) + theme.get_constant("line_spacing", l.theme_type_variation)) / P

func _bauen() -> void:
	_geplant = false
	for k in get_children():
		if k == _uhr:
			continue
		remove_child(k)
		k.queue_free()
	_menue = null
	var k := entwurf_hoehe / 393.0
	var wpt := size.x / k
	var o := sicher.position / k
	var u := sicher.size / k
	var frei := 393.0 - 32.0 - RTafel.LOGO_H - 46.0 - o.y - u.y
	var zv := minf(1.25, minf(frei / (TAFEL_H / ZB), 0.96 * (wpt - o.x - u.x) / (TAFEL_B / ZB)))
	var zf := zv / ZB
	RTafel.start_grund(self, k, wpt, o)
	var c := Control.new()
	c.scale = Vector2(Riftmere.PX * zf, Riftmere.PX * zf)
	c.position = Vector2(o.x + (wpt - o.x - u.x - TAFEL_B * zf) * 0.5, o.y + 16.0 + RTafel.LOGO_H + 40.0 * zv) * k
	c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(c)
	_inhalt = c
	var rahmen := Panel.new()
	rahmen.theme_type_variation = "WkRahmen"
	rahmen.position = Vector2(-PAD, -PAD) * P
	rahmen.size = Vector2(TAFEL_B + 2.0 * PAD, TAFEL_H + 2.0 * PAD) * P
	rahmen.mouse_filter = Control.MOUSE_FILTER_IGNORE
	c.add_child(rahmen)
	# Kopf: Gruß und drei runde Knöpfe
	c.add_child(RTafel.panel("WkKopf", Rect2(28.8, 27.1, 324.4, 32.8), 6.0))
	SStil.icon(c, "person", Vector2(36.3, 36.5) * P, 42)
	var gruss := Tx.t("Willkommen, ")
	c.add_child(_txt("WkGruss", gruss, Rect2(55.9, 27.1, 200.0, 32.8), HORIZONTAL_ALIGNMENT_LEFT, true))
	var gw := _tw("WkGruss", gruss)
	var nm := _name_text()
	c.add_child(_txt("WkGrussName", nm, Rect2(55.9 + gw, 27.1, 200.0, 32.8), HORIZONTAL_ALIGNMENT_LEFT, true))
	c.add_child(_txt("WkGruss", "!", Rect2(55.9 + gw + _tw("WkGrussName", nm), 27.1, 20.0, 32.8), HORIZONTAL_ALIGNMENT_LEFT, true))
	var sym := [["post", Tx.t("Nachrichten"), _post], ["zahnrad", Tx.t("Einstellungen"), _einstellungen], ["abmelden", Tx.t("Abmelden"), func(): Konto.abmelden()]]
	for i in 3:
		var b := RTafel.knopf("WkRund", Rect2(271.9 + i * 26.15, 32.8, 21.5, 21.5), 6.0)
		b.tooltip_text = sym[i][1]
		b.pressed.connect(sym[i][2])
		c.add_child(b)
		SStil.icon(b, sym[i][0], Vector2(6.0 + 5.6, 6.0 + 5.6) * P, 31)
	# Spalten
	_kasten(c, Rect2(12.9, 68.3, 221.3, 153.2), "neuigkeiten", Tx.t("Neuigkeiten"), 206.2)
	_kasten(c, Rect2(242.6, 68.3, 126.5, 153.2), "welt", Tx.t("Welt wählen"), 111.4)
	_neuigkeiten(c)
	_welten(c)
	# Ins Spiel
	var ins := RTafel.knopf("WkHaupt", Rect2(88.3, 231.7, 205.5, 32.7), 16.0)
	ins.pressed.connect(_ins_spiel)
	c.add_child(ins)
	SStil.icon(c, "insspiel", Vector2(151.3, 242.0) * P, 36, Color("f3d895"))
	c.add_child(_txt("WkHauptText", Tx.t("Ins Spiel"), Rect2(169.0, 231.7, 100.0, 32.7), HORIZONTAL_ALIGNMENT_LEFT, true))
	var mt := _meldung_text()
	if mt != "":
		c.add_child(_txt("WkMeldung", mt, Rect2(40.0, 266.5, 302.0, 28.0), HORIZONTAL_ALIGNMENT_CENTER, true, true))
	_sprachwahl(wpt, o, u)

## Grund, warum man auf der Willkommensseite landet (wie willkommen.html: ruhe | anderes | bereits)
func _meldung_text() -> String:
	var g: Dictionary = test_grund
	if g.is_empty():
		var v: Variant = Spielzustand.get("abmelde_grund")
		if v is Dictionary:
			g = v
	match String(g.get("grund", "")):
		"ruhe":
			return Tx.t("Du warst 5 Minuten untätig und wurdest aus dem Spiel abgemeldet. Mit „Ins Spiel“ geht es weiter.")
		"anderes":
			return Tx.t("Du hast dich auf einem anderen Gerät angemeldet – dort geht es weiter.")
		"bereits":
			var rest := int(g.get("rest", -1))
			if Netz.has_method("belegt_text"):
				return String(Netz.call("belegt_text", rest))
			var t := Tx.t("Es ist aktuell schon ein Gerät in Riftmere. ")
			if rest > 0:
				var zeit: String = (Tx.t("%d Minuten") % int(ceil(rest / 60.0))) if rest >= 90 else (Tx.t("%d Sekunden") % rest)
				return t + Tx.t("Die Verbindung dort ist abgebrochen – in etwa %s ist dein Konto wieder frei.") % zeit
			return t + Tx.t("Melde dich dort ab (Einstellungen → Abmelden) oder warte, bis es wegen Inaktivität abgemeldet wird – dann geht es hier weiter.")
	if Spielzustand.meldung.get("art") == "fehler":
		return Tx.wahl(str(Spielzustand.meldung.get("text", "")))
	return AppSteuerung.hinweis   # Hinweis vom Server (app.json), sonst ""

func _kasten(c: Control, r: Rect2, icon: String, titel: String, breite: float) -> void:
	c.add_child(RTafel.panel("WkKasten", r, 6.0))
	SStil.icon(c, icon, (r.position + Vector2(7.6, 8.0)) * P, 34)
	c.add_child(_txt("WkH2", titel, Rect2(r.position + Vector2(23.4, 7.5), Vector2(breite - 16.0, 13.0)), HORIZONTAL_ALIGNMENT_LEFT, true))
	var l := ColorRect.new()
	l.color = Color(217.0 / 255.0, 178.0 / 255.0, 95.0 / 255.0, 0.3)
	l.position = (r.position + Vector2(7.6, 25.2)) * P
	l.size = Vector2(breite, 0.47) * P
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	c.add_child(l)

var _neu_liste: Control = null
var _neu_geladen := false
## Neuigkeiten: zuletzt geladene bzw. eingebaute sofort, dann im Hintergrund von riftmere.de neu (hud/neuigkeiten.gd) und bei neuer Fassung neu zeichnen
func _neuigkeiten(c: Control, d: Dictionary = {}) -> void:
	var N = load("res://hud/neuigkeiten.gd")
	if d.is_empty():
		d = N.daten()
	if not _neu_geladen and is_inside_tree():
		_neu_geladen = true
		N.laden(self, func(neu: Dictionary):
			if is_instance_valid(c):
				if _neu_liste != null and is_instance_valid(_neu_liste):
					_neu_liste.queue_free()
				_neuigkeiten(c, neu))
	if d.is_empty():
		return
	var sc := ScrollContainer.new()
	_neu_liste = sc          # Liste scrollt per Ziehen (Original: .liste mit overflow-y:auto)
	sc.position = Vector2(12.9 + 7.6, 68.3 + 29.8) * P
	sc.size = Vector2(206.2, 116.8) * P
	sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	sc.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_SHOW_NEVER
	c.add_child(sc)
	var klip := Control.new()
	klip.mouse_filter = Control.MOUSE_FILTER_PASS
	sc.add_child(klip)
	var y := 0.0
	var erster := true
	var eintraege: Array = []     # [von_y, bis_y, Eintrag] in Bildpunkten der Liste
	for n in d.get("neuigkeiten", []):
		var item := Control.new()
		item.position = Vector2(0, y) * P
		item.mouse_filter = Control.MOUSE_FILTER_IGNORE
		klip.add_child(item)
		var bx := 5.6 if erster else 0.0
		var by := 5.7 if erster else 4.6
		var tx := bx + 64.5 if erster else 64.4
		var tbr := 103.4 if erster else 110.8
		var tt := String(n.get("titel", ""))
		var th := 0.0
		if erster:
			item.add_child(RTafel.panel("WkNeu", Rect2(0, 0, 203.4, 107.8), 12.0))
			tt = "     " + tt
		var auf_t := String(n.get("aufhaenger", ""))
		var tyy := by + 0.9 if not erster else 6.6
		var bild := TextureRect.new()
		bild.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		bild.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
		bild.position = Vector2(bx, by) * P
		bild.size = Vector2(57.9, 38.3) * P
		bild.clip_contents = true
		item.add_child(bild)
		N.bild_setzen(bild, String(n.get("bild", "kristall")))   # eingebauter Name oder Adresse unter riftmere.de
		item.add_child(RTafel.panel("WkBild", Rect2(bx, by, 57.9, 38.3), 0.0))
		var tl := _txt("WkH3", tt, Rect2(tx, tyy, tbr, 60.0), HORIZONTAL_ALIGNMENT_LEFT, false, true)
		item.add_child(tl)
		th = _hoehe_label(tl)
		tl.size.y = th * P
		if erster:
			var bt := "NEU"
			var bw := _tw("WkBadgeText", bt) + 3.0 + 6.5
			item.add_child(RTafel.panel("WkBadge", Rect2(tx, tyy + 1.8, bw, 6.0), 0.0))
			item.add_child(_txt("WkBadgeText", bt, Rect2(tx + 3.8, tyy + 1.8, bw, 6.0), HORIZONTAL_ALIGNMENT_LEFT, true))
		var py := tyy + th + 1.9
		var pl := _txt("WkP", auf_t, Rect2(tx, py, tbr, 60.0), HORIZONTAL_ALIGNMENT_LEFT, false, true)
		item.add_child(pl)
		var ah := _hoehe_label(pl)
		pl.size.y = ah * P
		item.add_child(_txt("WkMehr", Tx.t("Weiterlesen ›"), Rect2(tx, py + ah + 1.9, 60.0, 7.0)))
		var hoehe_pt := 107.8 if erster else (py + ah + 1.9 + 7.0 + 6.6)      # Eintrag antippbar: Tippen wird unten an der Liste erkannt (kein Knopf im Scrollbereich)
		eintraege.append([y * P, (y + hoehe_pt) * P, n])
		var zw := _tw("WkZeit", _datum(String(n.get("datum", ""))))
		item.add_child(_txt("WkZeit", _datum(String(n.get("datum", ""))), Rect2((197.7 if erster else 203.4 - 5.0) - zw, by if erster else by - 0.0, zw + 2.0, 9.9)))
		var hoch := 107.8 if erster else (py + ah + 1.9 + 7.0 + 6.6 - 0.0)
		y += hoch + (2.8 if erster else 0.0)
		if not erster:
			var l := ColorRect.new()
			l.color = Color(217.0 / 255.0, 178.0 / 255.0, 95.0 / 255.0, 0.18)
			l.position = Vector2(0, y - 0.5) * P
			l.size = Vector2(203.4, 0.47) * P
			l.mouse_filter = Control.MOUSE_FILTER_IGNORE
			klip.add_child(l)
		erster = false
	klip.custom_minimum_size = Vector2(203.4 * P, maxf(116.8, y + 4.0) * P)
	# Tippen öffnet den Artikel, Wischen scrollt: die Liste (PASS) sieht Drücken/Loslassen, die Einträge selbst fangen keine Eingabe ab
	var druck := [Vector2.ZERO]
	klip.gui_input.connect(func(e: InputEvent):
		if e is InputEventMouseButton and e.button_index == MOUSE_BUTTON_LEFT:
			if e.pressed:
				druck[0] = e.position
			elif (e.position - (druck[0] as Vector2)).length() < 24.0:
				for t in eintraege:
					if e.position.y >= t[0] and e.position.y <= t[1]:
						_artikel(t[2])
						return)

func _artikel(n: Dictionary) -> void:
	var a := Artikel.neu(n)
	add_child(a)

func _datum(iso: String) -> String:
	var t := iso.split("-")
	if t.size() < 3:
		return iso
	var mon_de := ["", "Jan.", "Feb.", "März", "Apr.", "Mai", "Juni", "Juli", "Aug.", "Sept.", "Okt.", "Nov.", "Dez."]
	var mon_en := ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
	var m := int(t[1])
	return ("%d %s" % [int(t[2]), mon_en[m]]) if Einstellungen.sprache == "en" else ("%d. %s" % [int(t[2]), mon_de[m]])

func _welten_laden() -> void:
	if await Welten.laden() and is_inside_tree():
		_neu()

func _welten(c: Control) -> void:
	var o := Vector2(242.6, 68.3)
	var y := 29.8
	for w in Welten.liste:
		var id := String(w.get("id", ""))
		var an := id == Welten.wahl
		c.add_child(RTafel.panel("WkWelt" if an else "WkWeltAus", Rect2(o + Vector2(7.5, y), Vector2(111.4, 25.2)), 12.0 if an else 0.0))
		c.add_child(RTafel.panel("WkPunkt" if an else "WkPunktHohl", Rect2(o + Vector2(7.5 + 7.6, y + 9.8), Vector2(5.6, 5.6)), 0.0))
		var onl := ""
		if w.get("online") is float or w.get("online") is int:
			onl = Tx.t("{1} online", [int(w["online"])])
		var nb := 111.4 - 17.8 - 5.0 - (_tw("WkOnline", onl) + 2.0 if onl != "" else 0.0)
		var nl := _txt("WkWeltName", String(w.get("name", id)), Rect2(o + Vector2(7.5 + 17.8, y + 6.6), Vector2(nb, 12.0)))
		nl.clip_text = true
		nl.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
		c.add_child(nl)
		if onl != "":
			c.add_child(_txt("WkOnline", onl, Rect2(o + Vector2(7.5, y + 6.4), Vector2(111.4 - 7.6, 12.0)), HORIZONTAL_ALIGNMENT_RIGHT))
		var b := Button.new()
		b.flat = true
		b.focus_mode = Control.FOCUS_NONE
		b.position = (o + Vector2(7.5, y)) * P
		b.size = Vector2(111.4, 25.2) * P
		b.pressed.connect(func():
			if Netz.ist_verbunden_oder_verbindet(): return
			Welten.waehlen(id)
			_neu())
		c.add_child(b)
		y += 25.2 + 3.7
	var info := _txt("WkWeltInfo", Tx.wahl("Getrennte Spielstände. Kontoänderungen nur in Riftmere 1. | Separate saves. Account changes only in Riftmere 1."), Rect2(o + Vector2(8.4, y + 1.0), Vector2(109.5, 26.4)), HORIZONTAL_ALIGNMENT_LEFT, false, true)
	c.add_child(info)

## Sprachwahl DE | EN oben rechts (feste CSS-Punkte, nicht gezoomt)
func _sprachwahl(wpt: float, o: Vector2, u: Vector2) -> void:
	var k := entwurf_hoehe / 393.0
	var w := Control.new()
	w.scale = Vector2(Riftmere.PX, Riftmere.PX)
	w.position = Vector2(wpt - u.x - 12.0 - 84.4, o.y + 10.0) * k
	w.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(w)
	var r := Panel.new()
	r.theme_type_variation = "LgSpracheRahmen"
	r.size = Vector2(84.4, 36.0) * P
	r.mouse_filter = Control.MOUSE_FILTER_IGNORE
	w.add_child(r)
	var trenn := ColorRect.new()
	trenn.color = Color("4d3f2c")
	trenn.position = Vector2(41.0, 1.0) * P
	trenn.size = Vector2(1.0, 34.0) * P
	trenn.mouse_filter = Control.MOUSE_FILTER_IGNORE
	w.add_child(trenn)
	for i in 2:
		var code: String = ["de", "en"][i]
		var an: bool = Einstellungen.sprache == code
		var b := Button.new()
		b.theme_type_variation = "LgSprache" + ("L" if i == 0 else "R") + ("An" if an else "")
		b.text = code.to_upper()
		b.focus_mode = Control.FOCUS_NONE
		b.position = Vector2(1.0 if i == 0 else 42.0, 1.0) * P
		b.size = Vector2(40.0 if i == 0 else 41.4, 34.0) * P
		b.pressed.connect(func(): Einstellungen.sprache = code)
		w.add_child(b)

func _post() -> void:
	_popup(Tx.t("Nachrichten"), Tx.t("Keine neuen Nachrichten."), false)

func _einstellungen() -> void:
	_popup(Tx.t("Einstellungen"), "", true)

## Menü rechts unter dem Kopf (willkommen.html .menue: Nachrichten bzw. Einstellungen mit „Konto löschen …“)
func _popup(titel: String, text: String, konto: bool) -> void:
	if _menue and is_instance_valid(_menue):
		_menue.queue_free()
		_menue = null
		return
	var m := Control.new()
	_menue = m
	_inhalt.add_child(m)
	var w := 140.1
	var r := Rect2(TAFEL_B - 11.2 - w, 55.1, w, 100.0 if konto else 50.0)
	var pn := RTafel.panel("WkMenue", r, 0.0)
	m.add_child(pn)
	m.add_child(RTafel.label("WkMenueTitel", titel, r.position + Vector2(7.5, 6.0)))
	if not konto:
		var tl := _txt("WkMenueText", text, Rect2(r.position + Vector2(7.5, 20.0), Vector2(w - 15.0, 25.0)), HORIZONTAL_ALIGNMENT_LEFT, false, true)
		m.add_child(tl)
		return
	var del := Button.new()
	del.theme_type_variation = "WkLoeschen"
	del.disabled = Welten.wahl != "beta"
	del.text = Tx.t("Konto löschen …")
	del.position = (r.position + Vector2(7.5, 22.0)) * P
	del.size = Vector2(75.0, 16.0) * P
	del.focus_mode = Control.FOCUS_NONE
	m.add_child(del)
	var form := Control.new()
	form.visible = false
	m.add_child(form)
	var info := _txt("WkMenueFehler", Tx.t("Konto endgültig löschen? Held, Inventar, Bank, Fortschritt, Freunde – alles wird sofort gelöscht. Das lässt sich nicht rückgängig machen."), Rect2(r.position + Vector2(7.5, 22.0), Vector2(w - 15.0, 44.0)), HORIZONTAL_ALIGNMENT_LEFT, false, true)
	form.add_child(info)
	var pw := LineEdit.new()
	pw.theme_type_variation = "WkEingabe"
	pw.secret = true
	pw.placeholder_text = Tx.t("Passwort zur Bestätigung")
	pw.position = (r.position + Vector2(7.5, 68.0)) * P
	pw.size = Vector2(w - 15.0, 15.0) * P
	form.add_child(pw)
	var jetzt := Button.new()
	jetzt.theme_type_variation = "WkLoeschenJetzt"
	jetzt.text = Tx.t("Endgültig löschen")
	jetzt.position = (r.position + Vector2(7.5, 86.0)) * P
	jetzt.size = Vector2(w - 15.0, 16.0) * P
	jetzt.focus_mode = Control.FOCUS_NONE
	jetzt.pressed.connect(func(): Netz.konto_loeschen(pw.text))
	form.add_child(jetzt)
	del.pressed.connect(func():
		form.visible = true
		del.visible = false
		pn.size.y = 112.0 * P)

func _ins_spiel() -> void:
	if Netz.ist_verbunden_oder_verbindet():
		return
	if not Welten.liste.any(func(w): return w.get("id") == Welten.wahl):
		Spielzustand.melden("Welt nicht verfügbar. Bitte wähle eine Welt. | World unavailable. Please choose a world.", "fehler")
		return
	var h = Spielzustand.get("helden")
	if h is Array and not h.is_empty():
		Netz.held_waehlen((h[0] as Dictionary).get("id"))
		Netz.beitreten()
	elif Welten.wahl == "admin":
		Spielzustand.melden("Erstelle deinen Helden zuerst in Riftmere 1. | Create your hero in Riftmere 1 first.", "fehler")
	else:
		var s: Node = load("res://hud/figurenwahl.tscn").instantiate()
		get_parent().add_child(s)
		queue_free()
