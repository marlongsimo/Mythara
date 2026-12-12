extends Control
## Handwerksfenster einer Werkstatt im Theme-Look (hud/riftmere.tres, Varianten „Hw…“; gebacken aus „#ez-konto .tafel.handwerk“ des Originals, Logik aus welt3d/handwerk3d.ts):
## Leder-Tafel in der Mitte – Kopf (Berufsbild, Werkstatt, „Tun · Beruf Level n“), optional Reiter, Rezeptbilder nach Gruppen (Level oben links; gelb = kann, rot = Zutaten fehlen, grau = noch nicht freigeschaltet),
## unten die Zutaten des gewählten Rezepts (n/n in Grün/Rot) und die Mengenknöpfe. Tippen auf ein Bild wählt, Mengenknopf stellt her und schließt.
## Öffnen (Werkstatt angetippt): hud.fenster_oeffnen("herstellen", "herstellen", daten).
##
## `daten` (Dictionary): station: String, name: String (Werkstattname), stand: Vector2 · nur: String (optional, Gegenstand für „Benutzen“: nur Rezepte mit dieser Zutat)
## Rezepte: Netz.rezepte_fuer(station) → {id, name, ergebnis, gruppe, kat?, beruf, level, xp, ticks, zutaten[{g[], n, name}], hat}; „hat“ = so viele Stück reichen die Zutaten.
## Aktion: Netz.herstellen(rezept_id, menge, stand). Besitzer: HUD.
signal schliessen
static func frei() -> bool: return true
static func titel() -> String: return "Herstellen"

const P := 3.0
const RAND := 14.0
const BREITE := 454.4
const HOEHE := 251.1
const SPALTEN := 8
const DING := 48.2
const TEILER := 52.5
var daten = null
static var _reiter_merk := ""
var _wahl := ""
var _reiter := ""
var _wurzel: Control

func _init() -> void:
	mouse_filter = Control.MOUSE_FILTER_STOP

func _ready() -> void:
	theme = Riftmere.theme()
	_reiter = _reiter_merk
	_neu()
	_platzieren.call_deferred()

func _platzieren() -> void:
	var h := Bhl.hud_von(self)
	if h == null:
		return
	var nb: Rect2 = h.nutzbar()
	var css := 923.0 / 393.0
	position = Vector2(nb.position.x + (nb.size.x - (BREITE + 2.0 * RAND) * css) * 0.5, nb.position.y + (nb.size.y - (HOEHE + 2.0 * RAND) * css) * 0.5)

func _unhandled_key_input(e: InputEvent) -> void:
	if e is InputEventKey and e.pressed and e.keycode == KEY_ESCAPE:
		schliessen.emit()
		get_viewport().set_input_as_handled()

# ── Daten ──
func _station() -> String:
	return String((daten as Dictionary).get("station", "")) if daten is Dictionary else ""

func _rezepte() -> Array:
	var aus: Array = []
	var nur := String((daten as Dictionary).get("nur", "")) if daten is Dictionary else ""
	if daten is Dictionary and (daten as Dictionary).has("rezepte"):
		aus = (daten as Dictionary)["rezepte"]
	elif Netz.has_method("rezepte_fuer"):
		aus = Netz.rezepte_fuer(_station())
	var l: Array = []
	for r in aus:
		if nur != "" and not _hat_zutat(r, nur):
			continue
		l.append(r)
	return l

func _hat_zutat(r: Dictionary, g: String) -> bool:
	for z in r.get("zutaten", []):
		if g in z.get("g", []):
			return true
	return false

func _level(beruf: String) -> int:
	var x: Dictionary = GhBau.berufe_xp()
	return int(GhBau.skill_stand(float(x.get(beruf, 0)), "").L)

func _art(r: Dictionary) -> String:
	if _level(String(r.get("beruf", ""))) < int(r.get("level", 1)):
		return "zu"
	return "kann" if int(r.get("hat", 0)) > 0 else "fehlt"

# ── Aufbau ──
func _label(variante: String, text: String, pos: Vector2, breite := 0.0, ausrichtung := HORIZONTAL_ALIGNMENT_LEFT) -> Label:
	var l := Label.new()
	l.theme_type_variation = variante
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

func _breite_von(variante: String, text: String, gr: int) -> float:
	return theme.get_font("font", variante).get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, gr).x / P

func _neu() -> void:
	if _wurzel and is_instance_valid(_wurzel):
		remove_child(_wurzel)
		_wurzel.queue_free()
	var rz := _rezepte()
	var st := _station()
	var stn: Dictionary = Netz.handwerk().get("stationen", {}).get(st, {}) if Netz.has_method("handwerk") else {}
	var wname := String((daten as Dictionary).get("name", stn.get("name", st))) if daten is Dictionary else st
	var beruf := String(rz[0].get("beruf", "")) if not rz.is_empty() else ""
	size = Vector2(BREITE + 2.0 * RAND, HOEHE + 2.0 * RAND) * P * Riftmere.PX
	_wurzel = Control.new()
	_wurzel.scale = Vector2(Riftmere.PX, Riftmere.PX)
	_wurzel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_wurzel)
	var o := Vector2(RAND, RAND) * P
	var rahmen := Panel.new()
	rahmen.theme_type_variation = "HwRahmen"
	rahmen.size = Vector2(BREITE + 2.0 * RAND, HOEHE + 2.0 * RAND) * P
	rahmen.mouse_filter = Control.MOUSE_FILTER_STOP
	_wurzel.add_child(rahmen)
	var inh := Control.new()
	inh.position = o
	inh.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_wurzel.add_child(inh)
	# Kopf
	if beruf != "" and ResourceLoader.exists("res://hud/bilder/sk_b_%s.webp" % beruf):
		var bi := TextureRect.new()
		bi.texture = load("res://hud/bilder/sk_b_%s.webp" % beruf)
		bi.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		bi.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		bi.position = Vector2(18.0, 13.8) * P
		bi.size = Vector2(19.9, 19.9) * P
		bi.mouse_filter = Control.MOUSE_FILTER_IGNORE
		inh.add_child(bi)
	inh.add_child(_label("FensterTitel", Tx.t(wname).to_upper(), Vector2(45.0, 8.8)))
	var tun := String(stn.get("tun", ""))
	var sub := "%s · %s %s %d" % [Tx.t(tun), Tx.t(String(GhBau.BERUF_NAME.get(beruf, beruf))), Tx.t("Level"), _level(beruf)] if tun != "" else ""
	inh.add_child(_label("HwSub", sub, Vector2(45.0, 25.0)))
	var zu := _knopf("BankZu", Rect2(423.6, 9.6, 21.3, 21.3), "✕")
	zu.pressed.connect(func(): schliessen.emit())
	inh.add_child(zu)
	var zr := TextureRect.new()
	zr.texture = load("res://hud/theme/hw_zier.png")
	zr.position = Vector2(12.0, 34.8) * P
	zr.mouse_filter = Control.MOUSE_FILTER_IGNORE
	inh.add_child(zr)
	# Reiter (nur wenn die Rezepte eine Kategorie tragen, z. B. Werkbank)
	var kats: Array = []
	for r in rz:
		var k := String(r.get("kat", ""))
		if k != "" and not (k in kats):
			kats.append(k)
	if kats.size() > 1 and not (_reiter in kats):
		_reiter = String(kats[0])
	var y0 := 46.1
	if kats.size() > 1:
		var x := 18.0
		for k in kats:
			var kk: String = k
			var an := kk == _reiter
			var v := "HwReiterAn" if an else "HwReiter"
			var w := _breite_von(v, Tx.t(kk), 27) + 14.2 + 2.0
			var b := _knopf(v, Rect2(x, y0, w, 22.5), Tx.t(kk))
			b.pressed.connect(func():
				_reiter = kk
				_reiter_merk = kk
				_wahl = ""
				_neu())
			inh.add_child(b)
			x += w + 2.8
		y0 = 74.2
	# Raster (scrollt)
	var raster_h := 191.0 + 0.0 - y0 + 0.0
	var sc := ScrollContainer.new()
	sc.position = Vector2(18.0 - 5.0, y0 - 5.0) * P
	sc.size = Vector2(418.3 + 10.0, raster_h + 10.0) * P
	sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	sc.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_SHOW_NEVER
	inh.add_child(sc)
	var fl := Control.new()
	fl.mouse_filter = Control.MOUSE_FILTER_PASS
	sc.add_child(fl)
	var gruppen := {}
	var reihenfolge: Array = []
	for r in rz:
		if kats.size() > 1 and String(r.get("kat", "")) != _reiter:
			continue
		var g := String(r.get("gruppe", ""))
		if not gruppen.has(g):
			gruppen[g] = []
			reihenfolge.append(g)
		gruppen[g].append(r)
	var y := 8.5
	for g in reihenfolge:
		fl.add_child(_label("HwH3", Tx.t(String(g)).to_upper(), Vector2(5.0, y)))
		var liste: Array = gruppen[g]
		for i in liste.size():
			var r: Dictionary = liste[i]
			var art := _art(r)
			var id := String(r.id)
			var wahl := id == _wahl
			var v := "HwDingWahl" if wahl else ("HwDingZu" if art == "zu" else ("HwDingFehlt" if art == "fehlt" else "HwDing"))
			var pad := 6.0 if wahl else 4.0
			var rect := Rect2(5.0 + (i % SPALTEN) * TEILER, y + 16.3 + (i / SPALTEN) * TEILER, DING, DING)
			var d := _knopf(v, rect, "", pad)
			d.tooltip_text = "%s – %s %d" % [Tx.t(String(r.name)), Tx.t("Level"), int(r.level)]
			var tex := Bhl.ding_tex(String(r.get("ergebnis", r.id)))
			if tex != null:
				var im := TextureRect.new()
				im.texture = tex
				im.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
				im.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
				im.position = Vector2(pad + 2.8, pad + 2.8) * P
				im.size = Vector2(DING - 5.6, DING - 5.6) * P
				im.mouse_filter = Control.MOUSE_FILTER_IGNORE
				im.modulate = Color(0.45, 0.45, 0.45, 1.0) if art == "zu" else Color.WHITE
				d.add_child(im)
			d.add_child(_label("HwLv", str(int(r.level)), Vector2(pad + 3.2, pad + 0.5)))
			d.pressed.connect(func():
				_wahl = id
				_neu())
			fl.add_child(d)
		var zeilen := ceili(float(liste.size()) / SPALTEN)
		y += 16.3 + zeilen * TEILER - 4.3 + 7.1
	fl.custom_minimum_size = Vector2(418.3 + 10.0, y + 4.0) * P
	if reihenfolge.is_empty():
		fl.add_child(_label("HwInfoKlein", Tx.t("Keine Rezepte."), Vector2(5.0, 12.0)))
	# Info unten
	var ln := ColorRect.new()
	ln.color = Color("5d4a2e")
	ln.position = Vector2(18.0, 196.3) * P
	ln.size = Vector2(418.3 * P, 1.0)
	ln.mouse_filter = Control.MOUSE_FILTER_IGNORE
	inh.add_child(ln)
	var gewaehlt := {}
	for r in rz:
		if String(r.id) == _wahl:
			gewaehlt = r
	if gewaehlt.is_empty():
		inh.add_child(_label("HwInfoKlein", Tx.t("Tippe ein Bild an: Zutaten und wie viele du herstellen willst."), Vector2(18.0, 202.0)))
		return
	var nm := _label("HwInfoName", Tx.t(String(gewaehlt.name)), Vector2(18.0, 200.4))
	inh.add_child(nm)
	var nw := _breite_von("HwInfoName", nm.text, 32)
	inh.add_child(_label("HwInfoKlein", "%s %d · %d XP %s · %d Ticks" % [Tx.t("Level"), int(gewaehlt.level), int(gewaehlt.xp), Tx.t("je Stück"), int(gewaehlt.ticks)], Vector2(18.0 + nw + 5.7, 203.0)))
	# Zutaten
	var x := 18.0
	for z in gewaehlt.get("zutaten", []):
		var da := _vorhanden(z)
		var n := int(z.n)
		var gid := String(z.g[0])
		for g2 in z.g:
			if _anzahl(String(g2)) >= n:
				gid = String(g2)
				break
		var tn := Tx.t(String(z.get("name", gid)))
		var zahl := "%d/%d" % [da, n]
		var w := 1.4 + 15.2 + 2.8 + _breite_von("HwDa", zahl, 25) + 2.0 + _breite_von("HwZutatText", tn, 25) + 5.7
		var pn := Panel.new()
		pn.theme_type_variation = "HwZutat"
		pn.position = Vector2(x, 217.5) * P
		pn.size = Vector2(w, 19.5) * P
		pn.mouse_filter = Control.MOUSE_FILTER_IGNORE
		inh.add_child(pn)
		var zi := Bhl.ding_tex(gid)
		if zi != null:
			var im := TextureRect.new()
			im.texture = zi
			im.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			im.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
			im.position = Vector2(1.4, 1.4) * P
			im.size = Vector2(16.7, 16.7) * P
			im.mouse_filter = Control.MOUSE_FILTER_IGNORE
			pn.add_child(im)
		var zl := Label.new()
		zl.theme_type_variation = "HwDa" if da >= n else "HwNicht"
		zl.text = zahl
		zl.position = Vector2(19.5, 4.0) * P
		zl.mouse_filter = Control.MOUSE_FILTER_IGNORE
		pn.add_child(zl)
		var tl := Label.new()
		tl.theme_type_variation = "HwZutatText"
		tl.text = tn
		tl.position = Vector2(19.5 + _breite_von("HwDa", zahl, 25) + 2.0, 4.0) * P
		tl.mouse_filter = Control.MOUSE_FILTER_IGNORE
		pn.add_child(tl)
		x += w + 4.3
	# Mengenknöpfe oder Hinweis
	var offen := _level(String(gewaehlt.get("beruf", ""))) >= int(gewaehlt.level)
	var kann := int(gewaehlt.get("hat", 0))
	if not offen:
		var hn := _label("HwInfoKlein", "%s %s %d." % [Tx.t("Braucht"), Tx.t(String(GhBau.BERUF_NAME.get(String(gewaehlt.get("beruf", "")), ""))), int(gewaehlt.level)], Vector2(18.0, 202.0), 418.3, HORIZONTAL_ALIGNMENT_RIGHT)
		hn.position.y = 219.5 * P
		inh.add_child(hn)
		return
	if kann <= 0:
		var hn := _label("HwInfoKlein", Tx.t("Zutaten fehlen."), Vector2(18.0, 219.5), 418.3, HORIZONTAL_ALIGNMENT_RIGHT)
		inh.add_child(hn)
		return
	var stufen: Array = []
	for k in [1, 5, 10]:
		if k < kann:
			stufen.append(k)
	var xr := 18.0 + 418.3
	var haupt_t := (Tx.t("Alle ({1})", [kann])) if kann > 1 else Tx.t("Herstellen")
	var hw := maxf(_breite_von("HwMengeHaupt", haupt_t, 27) + 12.0, 27.0)
	xr -= hw
	var hb := _knopf("HwMengeHaupt", Rect2(xr, 215.9, hw, 21.5), haupt_t, 4.0)
	var kk := kann
	hb.pressed.connect(func(): _los(String(gewaehlt.id), kk))
	inh.add_child(hb)
	stufen.reverse()
	for k in stufen:
		var s := str(k)
		var w := maxf(_breite_von("HwMenge", s, 27) + 12.0, 27.0)
		xr -= w + 3.6
		var b := _knopf("HwMenge", Rect2(xr, 215.9, w, 21.5), s)
		var k2: int = k
		b.pressed.connect(func(): _los(String(gewaehlt.id), k2))
		inh.add_child(b)

func _anzahl(g: String) -> int:
	var n := 0
	for p in Spielzustand.inventar.get("plaetze", []):
		if String(p.get("id", "")) == g:
			n += int(p.get("anzahl", 1))
	return n

func _vorhanden(z: Dictionary) -> int:
	var n := 0
	for g in z.get("g", []):
		n += _anzahl(String(g))
	return n

func _los(id: String, n: int) -> void:
	var stand: Vector2 = (daten as Dictionary).get("stand", Vector2.INF) if daten is Dictionary else Vector2.INF
	if not Bhl.netz("herstellen", [id, n, stand]):
		print("herstellen ", id, " ", n)
	schliessen.emit()
