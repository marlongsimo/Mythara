extends Control
## Handelsfenster im Theme-Look (hud/riftmere.tres, Varianten „Hd…“; gebacken aus „.ez-handel“ des Originals, Logik aus client/src/handel.ts).
## Maße in Bildpunkten (3 × CSS-Punkt, Handy quer 852×393); Wurzel skaliert mit Riftmere.PX. Keine Einzel-Stile – nur Theme.
## Stufe 1: goldgerahmter dunkler Kasten links neben dem Rucksack – links „Dein Angebot“, rechts das Angebot des anderen (je mit Wert ◆), dazwischen Info,
## Annehmen/Ablehnen und Stand. Stufe 2 (Zusammenfassung): mittig, „Du gibst“ / „Du bekommst“ als Liste. Der eigene Rucksack steht rechts daneben (antippen bietet an).
## Öffnen: hud.fenster_oeffnen("handel", "handel", daten).
##
## `daten` (Dictionary; ohne `daten` liest das Fenster Spielzustand.get("handel")):
##   mit: String · stufe: int (1 Angebote, 2 Zusammenfassung) · ich, er: {posten: [[id, anzahl], …], splitter: int, ok: bool} · freiIch, freiEr: int · rucksack: Array
## Aktionen (falls vorhanden): Netz.handel_angebot(posten, splitter) · Netz.handel_annehmen() · Netz.handel_ablehnen(). Besitzer: HUD.
signal schliessen
static func frei() -> bool: return true
static func titel() -> String: return "Handel"

const P := 3.0
const RAND := 6.0                 ## Schatten im Rahmenbild (CSS-Punkte)
const BREITE := 559.9
const FACH := 28.4
const LUECKE := 2.84
var daten = null
var _wurzel: Control
var _ruck: Control
var _hoehe := 241.6
var _breite := BREITE

func _init() -> void:
	mouse_filter = Control.MOUSE_FILTER_STOP

func _ready() -> void:
	theme = Riftmere.theme()
	if daten == null:
		Spielzustand.inventar_geaendert.connect(_neu)
	_andocken.call_deferred()
	_neu()

func _exit_tree() -> void:
	if is_instance_valid(_ruck):
		_ruck.queue_free()

func _stand() -> Dictionary:
	if daten is Dictionary:
		return daten
	var s = Spielzustand.get("handel")
	return s if s is Dictionary else {}

func _rucksack() -> Array:
	var s := _stand()
	if s.has("rucksack"):
		return s["rucksack"]
	return Bhl.rucksack_aus_zustand()

func _wert(posten: Array, splitter: int) -> int:
	var d: Dictionary = Bhl.daten().get("grundwert", {})
	var n := splitter
	for p in posten:
		n += int(d.get(String(p[0]), 0)) * int(p[1])
	return n

func _label(variante: String, text: String, pos: Vector2, breite := 0.0, ausrichtung := HORIZONTAL_ALIGNMENT_LEFT, umbruch := false) -> Label:
	var l := Label.new()
	l.theme_type_variation = variante
	if umbruch:
		l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART   # vor dem Text und der Breite setzen, sonst bleibt die Mindestbreite des ungebrochenen Textes
	l.text = text
	l.position = pos * P
	if breite > 0.0:
		l.size.x = breite * P
	l.horizontal_alignment = ausrichtung
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return l

func _knopf(variante: String, r: Rect2, text: String, pad := 3.0) -> Button:
	var b := Button.new()
	b.theme_type_variation = variante
	b.text = text
	b.focus_mode = Control.FOCUS_NONE
	b.position = (r.position - Vector2(pad, pad)) * P
	b.size = (r.size + Vector2(pad, pad) * 2.0) * P
	return b

func _flaeche(variante: String, r: Rect2, pad: float) -> Panel:
	var pn := Panel.new()
	pn.theme_type_variation = variante
	pn.position = (r.position - Vector2(pad, pad)) * P
	pn.size = (r.size + Vector2(pad, pad) * 2.0) * P
	pn.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return pn

## Ein Fach (Bild + Menge) auf dem Fach-Knopf
func _fach(g: String, n: int, r: Rect2) -> Button:
	var b := _knopf("HdFach", r, "")
	var im := TextureRect.new()
	im.texture = Bhl.ding_tex(g)
	im.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	im.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	var s := r.size.x * 0.8
	im.size = Vector2(s, s) * P
	im.position = (Vector2(3.0, 3.0) + (r.size - Vector2(s, s)) * 0.5) * P
	im.mouse_filter = Control.MOUSE_FILTER_IGNORE
	b.add_child(im)
	if n > 1:
		var m := _label("HdMenge", Bhl.zahl(n), Vector2(3.0 + 1.5, 3.0 + 0.0))
		b.add_child(m)
	return b

# ── Aufbau ──
func _neu() -> void:
	if not is_inside_tree():
		return
	for k in get_children():
		remove_child(k)
		k.queue_free()
	var S := _stand()
	if S.is_empty():
		return
	var zwei := int(S.get("stufe", 1)) == 2
	var mit := String(S.get("mit", ""))
	var ich: Dictionary = S.get("ich", {})
	var er: Dictionary = S.get("er", {})
	_breite = _breite_ermitteln(zwei)
	var spalte := (_breite - 14.2 - 8.6 - 68.2) * 0.5          # Breite einer Angebotsseite
	var innen := _breite - 14.2
	var wi := Vector2(7.1, 26.5)                                  # Rumpf-Ursprung
	# Listen / Fächer vermessen
	var li: Array = []
	if int(ich.get("splitter", 0)) > 0:
		li.append(["splitter", int(ich.get("splitter", 0))])
	for p in ich.get("posten", []):
		li.append([String(p[0]), int(p[1])])
	var re: Array = []
	if int(er.get("splitter", 0)) > 0:
		re.append(["splitter", int(er.get("splitter", 0))])
	for p in er.get("posten", []):
		re.append([String(p[0]), int(p[1])])
	if zwei:
		var rows := maxi(maxi(li.size(), re.size()), 1)
		var seite_h := 4.5 + 20.7 + 2.8 + rows * 21.3 + 4.5
		_hoehe = 26.5 + maxf(seite_h, 143.0) + 7.1
	else:
		_hoehe = 232.5
	var rumpf_h := _hoehe - 26.5 - 7.1
	var tafel := Vector2(_breite, _hoehe)
	size = (tafel + Vector2(RAND, RAND) * 2.0) * P * Riftmere.PX
	_wurzel = Control.new()
	_wurzel.scale = Vector2(Riftmere.PX, Riftmere.PX)
	_wurzel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_wurzel)
	var o := Vector2(RAND, RAND) * P
	var rahmen := Panel.new()
	rahmen.theme_type_variation = "HdRahmen"
	rahmen.size = (tafel + Vector2(RAND, RAND) * 2.0) * P
	rahmen.mouse_filter = Control.MOUSE_FILTER_STOP
	_wurzel.add_child(rahmen)
	var inh := Control.new()
	inh.position = o
	inh.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_wurzel.add_child(inh)
	# Kopf: Titel mittig, ✕ rechts, Linie darunter
	var tl := _label("HdTitel", (Tx.t("Handel mit {1} – Zusammenfassung", [mit]) if zwei else Tx.t("Handel mit {1}", [mit])).to_upper(), Vector2(0, 5.8), _breite, HORIZONTAL_ALIGNMENT_CENTER)
	inh.add_child(tl)
	var zu := _knopf("HdZu", Rect2(_breite - 7.1 - 15.6, 4.3, 15.6, 15.6), "✕")
	zu.pressed.connect(func(): _ablehnen())
	inh.add_child(zu)
	var ln := ColorRect.new()
	ln.color = Color("5a4528")
	ln.position = Vector2(7.1, 22.2) * P
	ln.size = Vector2(innen * P, 1.0)
	ln.mouse_filter = Control.MOUSE_FILTER_IGNORE
	inh.add_child(ln)
	_seite(inh, Rect2(wi, Vector2(spalte, rumpf_h)), Tx.t("Du gibst") if zwei else Tx.t("Dein Angebot"), li, int(ich.get("splitter", 0)), ich.get("posten", []), bool(ich.get("ok", false)), true, zwei)
	_seite(inh, Rect2(Vector2(wi.x + spalte + 4.3 + 68.2 + 4.3, wi.y), Vector2(spalte, rumpf_h)), Tx.t("Du bekommst") if zwei else Tx.t("{1} bietet", [mit]), re, int(er.get("splitter", 0)), er.get("posten", []), bool(er.get("ok", false)), false, zwei)
	# Mitte: Info, Annehmen, Ablehnen, Stand (senkrecht zentriert)
	var mx := wi.x + spalte + 4.3
	var info_t := Tx.t("Prüfe genau, was du bekommst.") if zwei else Tx.t("{1} hat {2} freie Plätze", [mit, int(S.get("freiEr", 0))])
	var stand_t := ""
	if bool(ich.get("ok", false)) and bool(er.get("ok", false)):
		stand_t = ""
	elif bool(ich.get("ok", false)):
		stand_t = Tx.t("Warte auf {1} …", [mit])
	elif bool(er.get("ok", false)):
		stand_t = Tx.t("{1} hat angenommen.", [mit])
	var zi := _zeilen(info_t, "HdInfoText", 58.2 * P)
	var info_h := zi * 7.5 * 1.25 + 4.0
	var zs := _zeilen(stand_t, "HdStand", 68.2 * P) if stand_t != "" else 1
	var stand_h := zs * 9.4
	var mitte_h := info_h + 4.3 + 20.1 + 4.3 + 20.1 + 4.3 + stand_h
	var y0 := wi.y + (rumpf_h - mitte_h) * 0.5
	inh.add_child(_flaeche("HdInfo", Rect2(mx, y0, 68.2, info_h), 3.0))
	var it := _label("HdInfoText", info_t, Vector2(mx + 5.0, y0 + 2.0), 58.2, HORIZONTAL_ALIGNMENT_CENTER, true)
	it.size = Vector2(58.2 * P, info_h * P)
	inh.add_child(it)
	var ja := _knopf("HdJa", Rect2(mx, y0 + info_h + 4.3, 68.2, 20.1), Tx.t("Annehmen").to_upper())
	ja.disabled = bool(ich.get("ok", false))
	ja.modulate = Color(1, 1, 1, 0.5 if ja.disabled else 1.0)
	ja.pressed.connect(func(): _annehmen())
	inh.add_child(ja)
	var nein := _knopf("HdNein", Rect2(mx, y0 + info_h + 4.3 + 24.4, 68.2, 20.1), Tx.t("Ablehnen").to_upper())
	nein.pressed.connect(func(): _ablehnen())
	inh.add_child(nein)
	if stand_t != "":
		var st := _label("HdStand", stand_t, Vector2(mx, y0 + info_h + 4.3 + 48.8 + 4.3), 68.2, HORIZONTAL_ALIGNMENT_CENTER, true)
		st.size = Vector2(68.2 * P, stand_h * P)
		inh.add_child(st)

func _zeilen(text: String, variante: String, w: float) -> int:
	var l := Label.new()
	l.theme_type_variation = variante
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.text = text
	l.size = Vector2(w, 10.0)
	l.visible = false
	add_child(l)
	var n := l.get_line_count()
	remove_child(l)
	l.free()
	return maxi(1, n)

func _seite(inh: Control, r: Rect2, kopf: String, liste: Array, splitter: int, posten: Array, ok: bool, eigen: bool, zwei: bool) -> void:
	inh.add_child(_flaeche("HdSeiteOk" if ok else "HdSeite", r, 3.0 if not ok else 4.0))
	var wert := _wert(posten, splitter)
	var k := _label("HdKopf", kopf.to_upper(), Vector2(r.position.x + 4.5, r.position.y + 4.5), r.size.x - 9.0, HORIZONTAL_ALIGNMENT_CENTER)
	inh.add_child(k)
	var wl := _label("HdWert", Bhl.zahl(wert), Vector2(r.position.x, r.position.y + 13.6), r.size.x, HORIZONTAL_ALIGNMENT_CENTER)
	inh.add_child(wl)
	var ww := wl.get_theme_font("font").get_string_size(wl.text, HORIZONTAL_ALIGNMENT_LEFT, -1, 22).x / P
	var rx := r.position.x + (r.size.x - ww) * 0.5 - 6.0
	var ra := Control.new()
	ra.position = Vector2(rx, r.position.y + 18.5) * P - Vector2(0, 0)
	ra.size = Vector2(14, 14)
	ra.mouse_filter = Control.MOUSE_FILTER_IGNORE
	ra.draw.connect(func(): ra.draw_colored_polygon(PackedVector2Array([Vector2(7, 0), Vector2(14, 7), Vector2(7, 14), Vector2(0, 7)]), Color("c9a24f")))
	inh.add_child(ra)
	var fx := r.position.x + 4.5
	var fy := r.position.y + 31.4
	if zwei:
		if liste.is_empty():
			inh.add_child(_label("HdLeer", Tx.t("nichts"), Vector2(fx + 3.0, fy + 3.0)))
		for i in liste.size():
			var g: String = liste[i][0]
			var n: int = liste[i][1]
			var rect := Rect2(fx, fy + i * 21.3, 18.4, 18.4)
			var b := _fach(g, 1, rect)
			b.mouse_filter = Control.MOUSE_FILTER_IGNORE
			inh.add_child(b)
			var t := (Bhl.zahl(n) + " " + Tx.t("Splitter")) if g == "splitter" else ((Bhl.zahl(n) + " × " if n > 1 else "") + Bhl.name_von(g))
			inh.add_child(_label("HdListe", t, Vector2(fx + 22.0, fy + i * 21.3 + 4.0)))
		return
	if liste.is_empty():
		inh.add_child(_label("HdLeer", Tx.t("Tippe im Rucksack auf etwas.") if eigen else Tx.t("Noch nichts."), Vector2(r.position.x, fy + 3.0), r.size.x, HORIZONTAL_ALIGNMENT_CENTER))
	var spalten := maxi(1, int((r.size.x - 9.0 + LUECKE) / (FACH + LUECKE)))
	for i in liste.size():
		var g: String = liste[i][0]
		var n: int = liste[i][1]
		var rect := Rect2(fx + (i % spalten) * (FACH + LUECKE), fy + (i / spalten) * (FACH + LUECKE), FACH, FACH)
		var b := _fach(g, n, rect)
		b.tooltip_text = Bhl.name_von(g)
		if eigen:
			b.pressed.connect(func(): _zuruecknehmen(i, 1))
		else:
			b.mouse_filter = Control.MOUSE_FILTER_IGNORE
		inh.add_child(b)

## Breite: Stufe 1 neben dem angedockten Rucksack (höchstens 560), Stufe 2 mittig
func _breite_ermitteln(zwei: bool) -> float:
	var h := Bhl.hud_von(self)
	if h == null or not h.has_method("nutzbar"):
		return BREITE
	var nb: Rect2 = h.nutzbar()
	var css := 923.0 / 393.0
	if zwei:
		return BREITE
	var rs_links := nb.end.x - (852.0 - 763.4) * css - Werte.leistenabstand() * css - 177.0 * css
	var links := nb.position.x + 10.0 * css
	return clampf((rs_links - clampf(Werte.zahl("fenster.handel.rucksack_abstand", 10.0), 2.0, 18.0) * css - links) / css, 320.0, BREITE)

func _andocken() -> void:
	var h := Bhl.hud_von(self)
	if h == null:
		return
	var S := _stand()
	var zwei := int(S.get("stufe", 1)) == 2
	var nb: Rect2 = h.nutzbar()
	var css := 923.0 / 393.0
	if zwei:
		position = Vector2(nb.position.x + (nb.size.x - (_breite + RAND * 2.0) * css) * 0.5, nb.position.y + (nb.size.y - (_hoehe + RAND * 2.0) * css) * 0.5)
		return
	var rs: Control = load("res://hud/fenster_inventar.gd").new()
	rs.bank_modus = _rucksack_tipp
	h.rucksack_beigabe_oeffnen(rs)
	_ruck = rs
	var rs_links := nb.end.x - (852.0 - 763.4) * css - Werte.leistenabstand() * css - 177.0 * css
	position = Vector2(rs_links - clampf(Werte.zahl("fenster.handel.rucksack_abstand", 10.0), 2.0, 18.0) * css - _breite * css - RAND * css, nb.end.y - _hoehe * css - RAND * css - 7.1 * css + 0.0)

func _rucksack_tipp(i: int, id: String, lang: bool) -> void:
	if id == "":
		return
	var ruck := _rucksack()
	var n := int(ruck[i][1]) if i < ruck.size() and ruck[i] != null else 1
	if lang or n > 1:
		var akt: Array = []
		for m in [1, 5, 10]:
			if m < n:
				var mm: int = m
				akt.append({"text": "%d" % mm, "sym": "＋", "tat": func(): _anbieten(id, mm)})
		akt.append({"text": Tx.t("Alle ({1})", [Bhl.zahl(n)]), "sym": "＋", "tat": func(): _anbieten(id, n), "haupt": true})
		var hd := Bhl.hud_von(self)
		if hd != null and hd.has_method("fenster_oeffnen"):
			var p: Vector2 = hd.get_local_mouse_position()
			FigurenMenue.ding_anhaengen("rucksack", str(i), akt, func(a: Array):   # Gegenstand-Info u. a. vom Server
				hd.fenster_oeffnen("aktionsmenue", "aktionsmenue", {"x": p.x, "y": p.y, "gruppen": [{"kopf": Tx.t("{1} anbieten", [Bhl.name_von(id)]), "farbe": Bhl.name_farbe(Bhl.seltenheit(id)), "aktionen": a}]}))
	else:
		_anbieten(id, 1)

# ── Aktionen ──
func _anbieten(g: String, n: int) -> void:
	var S := _stand()
	var posten: Array = []
	var gefunden := false
	var splitter := int(S.get("ich", {}).get("splitter", 0))
	if g == "splitter":
		splitter += n
	else:
		for p in S.get("ich", {}).get("posten", []):
			var q: Array = [String(p[0]), int(p[1])]
			if q[0] == g:
				q[1] += n
				gefunden = true
			posten.append(q)
		if not gefunden:
			posten.append([g, n])
	_angebot(posten, splitter)

func _zuruecknehmen(i: int, n: int) -> void:
	var S := _stand()
	var splitter := int(S.get("ich", {}).get("splitter", 0))
	var liste: Array = []
	if splitter > 0:
		liste.append(["splitter", splitter])
	for p in S.get("ich", {}).get("posten", []):
		liste.append([String(p[0]), int(p[1])])
	if i >= liste.size():
		return
	var posten: Array = []
	for k in liste.size():
		if k == i:
			if liste[k][0] == "splitter":
				splitter = maxi(0, splitter - n)
			else:
				var r: int = int(liste[k][1]) - n
				if r > 0:
					posten.append([liste[k][0], r])
		elif liste[k][0] != "splitter":
			posten.append(liste[k])
	_angebot(posten, splitter)

func _angebot(posten: Array, splitter: int) -> void:
	if not Bhl.netz("handel_angebot", [posten, splitter]):
		print("handel_angebot ", posten, " ", splitter)

func _annehmen() -> void:
	if not Bhl.netz("handel_annehmen"):
		print("handel_annehmen")

func _ablehnen() -> void:
	if not Bhl.netz("handel_ablehnen"):
		print("handel_ablehnen")
	schliessen.emit()
