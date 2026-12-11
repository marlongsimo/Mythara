extends Control
## Bankfenster im Leder-Look des Live-Spiels (realtime/client/src/bank.ts, CSS „#ez-konto .tafel.bank“): Titel mittig, Reiter (∞, je Reiter das Bild des ersten
## Gegenstands, +), Suche (Lupe), Raster mit Mengen in Gelb/Weiß/Grün und Trennstrichen zwischen den Reiter-Gruppen, Mengenwahl 1·5·10·X·Alle, Platzhalter-Schalter,
## „Rucksack/Ausrüstung einzahlen“. Rechts daneben der eigene Rucksack (antippen = einzahlen). Öffnen: hud.fenster_oeffnen("bank", "bank", daten).
##
## `daten` (Dictionary, alles optional; ohne `daten` liest das Fenster Spielzustand.inventar["roh"] = invFuerBrowser):
##   ort: String               Name der Bank („Bank der Splitterlande“)
##   kiste: bool               Bankkiste der Zunft: keine Reiter
##   bank: Array               [[gegenstand_id, anzahl], …] in Bankreihenfolge (Anzahl 0 = Platzhalter)
##   tabs: Dictionary          {gegenstand_id: reiter_nummer (1…9)}
##   platzhalter: bool         Platzhalter-Schalter an
##   plaetze: int              Fassungsvermögen (200)
##   rucksack: Array           24 Einträge, je null oder [gegenstand_id, anzahl] (sonst aus Spielzustand)
## Aktionen (nur wenn Netz.bank_bitten(m: Dictionary) existiert): {tat:"ein"|"ab", g, menge (0 = alle), tab?} · {tat:"alles", was:"rucksack"|"ausruestung"}
##   · {tat:"platzhalter", platzhalter:bool} · {tat:"tab", g, tab} · {tat:"tauschen", a, b}.
## Besitzer: HUD.
signal schliessen
var daten = null
var _menge := "1"
var _x_wert := 50
var _reiter := 0
var _suche := ""
var _suche_an := false
var _suchfeld: LineEdit
var _ruck: LederFenster
var _scroll_y := 0.0
const X0 := 28.4
const BW := 779.2
const SPALTEN := 14
const FELD := 51.3
const TEILER := 55.7
const MENGEN := ["1", "5", "10", "x", "alle"]
const GOLD := Color("e9cf8e")

static func titel() -> String:
	return "Bank"

static func groesse() -> Vector2:
	return Vector2(850.0, 437.4)

static func position(_hud: Vector2) -> Vector2:
	return Vector2(7.0, 242.8)

func _ready() -> void:
	if daten == null:
		Spielzustand.inventar_geaendert.connect(_neu)
	_bauen.call_deferred()

func _neu() -> void:
	_bauen()

# ── Daten ──
func _bank() -> Array:
	if daten is Dictionary:
		return daten.get("bank", [])
	return Spielzustand.inventar.get("roh", {}).get("bank", [])

func _tabs() -> Dictionary:
	if daten is Dictionary:
		return daten.get("tabs", {})
	return Spielzustand.inventar.get("roh", {}).get("bankTabs", {})

func _platzhalter() -> bool:
	if daten is Dictionary:
		return bool(daten.get("platzhalter", false))
	return bool(Spielzustand.inventar.get("roh", {}).get("bankPlatzhalter", false))

func _rucksack() -> Array:
	if daten is Dictionary and daten.has("rucksack"):
		return daten["rucksack"]
	return Bhl.rucksack_aus_zustand()

func _stueck() -> int:
	match _menge:
		"alle": return 0
		"x": return _x_wert
	return int(_menge)

func _senden(m: Dictionary) -> void:
	if not Bhl.netz("bank_bitten", [m]):
		print("bank_bitten: ", m)

# ── Aufbau ──
func _bauen() -> void:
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
	var kiste: bool = daten is Dictionary and bool(daten.get("kiste", false))
	if kiste:
		_reiter = 0
	# Sicht: nach Reiter-Ordnung sortiert (kein Reiter = 99), Platz in der Bank merken
	var sicht: Array = []
	for i in bank.size():
		var g := String(bank[i][0])
		if q != "" and not Bhl.name_von(g).to_lower().contains(q):
			continue
		if _reiter != 0 and int(tabs.get(g, 0)) != _reiter:
			continue
		sicht.append({"g": g, "n": int(bank[i][1]), "i": i, "o": (int(tabs.get(g, 0)) if int(tabs.get(g, 0)) != 0 else 99)})
	if _reiter == 0:
		sicht.sort_custom(func(a, b): return a.o < b.o or (a.o == b.o and a.i < b.i))
	# Raster vermessen
	var plan: Array = []   # {g,n,i,x,y} und {trenn:y}
	var y := 0.0
	var spalte := 0
	var vorher := -1
	for s in sicht:
		if _reiter == 0 and vorher != -1 and s.o != vorher:
			y += FELD + 6.6
			plan.append({"trenn": y})
			y += 1.1 + 6.6
			spalte = 0
		elif spalte >= SPALTEN:
			y += FELD + 4.4
			spalte = 0
		vorher = s.o
		plan.append({"g": s.g, "n": s.n, "i": s.i, "x": spalte * TEILER, "y": y})
		spalte += 1
	var inhalt_h := (y + FELD) if sicht.size() > 0 else 0.0
	var raster_h := clampf(inhalt_h + 15.4, 127.6, 462.0)
	if sicht.is_empty():
		raster_h = 127.6
	var hoehe := 160.7 + raster_h
	var dom := Rect2(14.0, (923.0 - hoehe) * 0.5, 836.0, hoehe)
	var lf := Bhl.anpassen(self, dom)
	# Zierde und Kopf
	var kopf := Control.new()
	kopf.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(kopf)
	kopf.draw.connect(func():
		Bhl.zier(kopf, 145.3, 690.8, 45.6))
	Bhl.innenlinie(self, dom.size)
	var t := Bhl.text(self, Tx.t(String(daten.get("ort", "Bank der Splitterlande")) if daten is Dictionary else "Bank der Splitterlande").to_upper(), Vector2(X0, 15.2), Bhl.titel_f(0.06, 20), 20, Color("f6e2b0"), BW, HORIZONTAL_ALIGNMENT_CENTER)
	t.add_theme_color_override("font_shadow_color", Color("1c120a"))
	t.add_theme_constant_override("shadow_offset_y", 2)
	var x := Bhl.Rund.new()
	x.position = Vector2(787.8, 15.2)
	x.size = Vector2(33, 33)
	x.gedrueckt.connect(func(): schliessen.emit())
	add_child(x)
	# Reiterleiste
	if not _suche_an and not kiste:
		_reiter_bauen(bank, tabs, anzahl_reiter)
	elif _suche_an:
		_suchfeld_bauen()
	var pl := Bhl.text(self, "%d / %d" % [bank.size(), int(daten.get("plaetze", 200)) if daten is Dictionary else 200], Vector2(707.0, 67.1), Bhl.inter6(), Bhl.fs(12.5), Color("d8c59a"))
	var sk := Bhl.Feld.new()
	sk.position = Vector2(770.2, 56.4)
	sk.size = Vector2(37.4, 37.4)
	sk.rand = Color("ffd36a") if _suche_an else Color("6d5632")
	sk.lang_druck = false
	sk.zeichner = func(c): Bhl.lupe(c, Vector2(8.8, 8.8), 19.8, GOLD)
	sk.gedrueckt.connect(func():
		_suche_an = not _suche_an
		if not _suche_an:
			_suche = ""
		_bauen())
	add_child(sk)
	# Raster
	var rt := Control.new()
	rt.position = Vector2(X0, 100.4)
	rt.size = Vector2(BW, raster_h)
	rt.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(rt)
	rt.draw.connect(func():
		rt.draw_rect(Rect2(0, 0, BW, raster_h), Color(0, 0, 0, 0.25))
		rt.draw_rect(Rect2(0, 0, BW, 1.1), Color("6d5632"))
		rt.draw_rect(Rect2(0, raster_h - 1.1, BW, 1.1), Color("6d5632")))
	var sc := ScrollContainer.new()
	sc.position = Vector2(0, 1.1)
	sc.size = Vector2(BW, raster_h - 2.2)
	sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	rt.add_child(sc)
	var flaeche := Control.new()
	flaeche.custom_minimum_size = Vector2(BW - 4.4, inhalt_h + 13.2)
	flaeche.mouse_filter = Control.MOUSE_FILTER_PASS
	sc.add_child(flaeche)
	if sicht.is_empty():
		var s := Tx.t("Nichts gefunden.") if bank.size() > 0 else Tx.t("Deine Bank ist leer. Tippe rechts im Rucksack etwas an, um es einzuzahlen.")
		Bhl.text(flaeche, s, Vector2(0, 40), Bhl.inter(), Bhl.fs(13), Color("cdb98a"), BW - 4.4, HORIZONTAL_ALIGNMENT_CENTER)
	for e in plan:
		if e.has("trenn"):
			var tl := ColorRect.new()
			tl.color = Color("6d5632")
			tl.position = Vector2(4.4, 6.6 + e.trenn)
			tl.size = Vector2(BW - 13.2, 1.1)
			tl.mouse_filter = Control.MOUSE_FILTER_IGNORE
			flaeche.add_child(tl)
			continue
		var f := _fach(e)
		f.position = Vector2(2.2 + e.x, 6.6 + e.y)
		flaeche.add_child(f)
	# Leiste unten
	_leiste_bauen(100.4 + raster_h + 7.7)
	# Rucksack rechts
	if is_instance_valid(_ruck):
		_ruck.queue_free()
	_ruck = Bhl.rucksack_andocken(self, _rucksack(), func(i):
		var p = _rucksack()[i]
		if p != null:
			_senden({"tat": "ein", "g": p[0], "menge": _stueck()} if _reiter == 0 else {"tat": "ein", "g": p[0], "menge": _stueck(), "tab": _reiter}))

func _fach(e: Dictionary) -> Control:
	var g: String = e.g
	var n: int = e.n
	var selt := Bhl.seltenheit(g)
	var f := Bhl.Feld.new()
	f.size = Vector2(FELD, FELD)
	f.f = 6.6
	f.rand = Color("5a4a30") if n == 0 else Bhl.feld_rand(selt)
	f.hover_rand = Color("e0b860")
	var tex := Bhl.ding_tex(g, n == 0)
	var mt := Bhl.menge_text(n)
	f.zeichner = func(c):
		c.draw_texture_rect(tex, Rect2(4.6, 4.6, 42.0, 42.0), false, Color(1, 1, 1, 0.32 if n == 0 else 1.0))
		Bhl.schreibe(c, mt[0] if n > 0 else "0", Vector2(5.5, 3.2), Bhl.inter6(), Bhl.fs(11.5), mt[1] if n > 0 else Color("9c8a66"), true)
	f.tooltip_text = "%s %s" % [Bhl.name_von(g), ("×" + Bhl.zahl(n)) if n > 0 else "(" + Tx.t("Platzhalter") + ")"]
	f.gedrueckt.connect(func():
		if n > 0:
			_senden({"tat": "ab", "g": g, "menge": _stueck()}))
	return f

func _reiter_bauen(bank: Array, tabs: Dictionary, anzahl: int) -> void:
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
		var b := Bhl.Feld.new()
		b.position = Vector2(X0 + i * 46.2, 56.4)
		b.size = Vector2(41.8, 37.4)
		b.lang_druck = false
		var an := (r == _reiter)
		b.rand = Color("ffd36a") if an else (Color("4a3a24") if r == -1 else Color("6d5632"))
		if an:
			b.a = Color("4a3a1e")
			b.b = Color("241a0c")
		var g: String = erster.call(r) if r > 0 else ""
		b.zeichner = func(c):
			if r == 0:
				Bhl.unendlich(c, Vector2(20.9, 18.7), 8.2, GOLD)
			elif r == -1:
				c.draw_line(Vector2(15.4, 18.7), Vector2(26.4, 18.7), Color("9a8458"), 2.0)
				c.draw_line(Vector2(20.9, 13.2), Vector2(20.9, 24.2), Color("9a8458"), 2.0)
			elif g != "":
				c.draw_texture_rect(Bhl.ding_tex(g), Rect2(3.3, 2.2, 35.2, 35.2), false)
			else:
				Bhl.schreibe(c, str(r), Vector2(16.0, 8.0), Bhl.inter6(), Bhl.fs(17), GOLD)
		b.tooltip_text = Tx.t("Alle Gegenstände") if r == 0 else Tx.t("Reiter {1}", [r])
		if r >= 0:
			b.gedrueckt.connect(func():
				_reiter = r
				_bauen())
		add_child(b)

func _suchfeld_bauen() -> void:
	var le := LineEdit.new()
	le.position = Vector2(X0, 56.4)
	le.size = Vector2(735.0, 37.4)
	le.placeholder_text = Tx.t("Suchen …")
	le.text = _suche
	le.add_theme_font_override("font", Bhl.inter6())
	le.add_theme_font_size_override("font_size", Bhl.fs(13))
	le.add_theme_color_override("font_color", Color("f1e3c2"))
	le.add_theme_color_override("font_placeholder_color", Color("9c8a66"))
	var sb := SStil.feld_box(true)
	le.add_theme_stylebox_override("normal", sb)
	le.add_theme_stylebox_override("focus", sb)
	le.text_changed.connect(func(s):
		_suche = s
		_bauen())
	add_child(le)
	le.grab_focus.call_deferred()
	le.caret_column = le.text.length()

func _leiste_bauen(y: float) -> void:
	# Mengen 1 · 5 · 10 · X · Alle
	var x := X0
	for m in MENGEN:
		var s: String = "X" if m == "x" else (Tx.t("Alle") if m == "alle" else m)
		if m == "x" and _menge == "x":
			s = "X (%d)" % _x_wert
		var w := maxf(41.8, Bhl.breite_von(s, Bhl.inter6(), Bhl.fs(13)) + 17.6)
		var b := Bhl.Feld.new()
		b.position = Vector2(x, y + 2.2)
		b.size = Vector2(w, 35.2)
		b.lang_druck = false
		var an: bool = (m == _menge)
		b.rand = Color("ffd36a") if an else Color("6d5632")
		if an:
			b.a = Color("5a4220")
			b.b = Color("2a1e0e")
		b.zeichner = func(c):
			var tw := Bhl.breite_von(s, Bhl.inter6(), Bhl.fs(13))
			Bhl.schreibe(c, s, Vector2((w - tw) * 0.5, 9.1), Bhl.inter6(), Bhl.fs(13), Color("fff3cf") if an else GOLD)
		b.gedrueckt.connect(func():
			_menge = m
			_bauen())
		add_child(b)
		x += w + 4.4
	# Platzhalter
	var pz := Bhl.Feld.new()
	pz.position = Vector2(619.1, y)
	pz.size = Vector2(113.7, 39.6)
	pz.lang_druck = false
	pz.rand = Color("6d5632")
	var pa := _platzhalter()
	pz.zeichner = func(c):
		var r := Rect2(11.0, 12.1, 15.4, 15.4)
		if pa:
			c.draw_rect(Rect2(r.position - Vector2(2, 2), r.size + Vector2(4, 4)), Color(1, 0.83, 0.42, 0.18))
			c.draw_rect(r, Color("c99a3c"))
		else:
			var k := Color("c9a24f")
			var d := 3.3
			var xx := r.position.x
			while xx < r.end.x:
				c.draw_line(Vector2(xx, r.position.y + 0.8), Vector2(minf(xx + d, r.end.x), r.position.y + 0.8), k, 1.65)
				c.draw_line(Vector2(xx, r.end.y - 0.8), Vector2(minf(xx + d, r.end.x), r.end.y - 0.8), k, 1.65)
				xx += d * 2.0
			var yy := r.position.y
			while yy < r.end.y:
				c.draw_line(Vector2(r.position.x + 0.8, yy), Vector2(r.position.x + 0.8, minf(yy + d, r.end.y)), k, 1.65)
				c.draw_line(Vector2(r.end.x - 0.8, yy), Vector2(r.end.x - 0.8, minf(yy + d, r.end.y)), k, 1.65)
				yy += d * 2.0
		Bhl.schreibe(c, Tx.t("Platzhalter"), Vector2(33.0, 11.8), Bhl.inter6(), Bhl.fs(12), Color("ffe08a") if pa else Color("f1e3c2"))
	pz.tooltip_text = Tx.t("Platzhalter an/aus: Hebst du alles ab, bleibt das Feld stehen")
	pz.gedrueckt.connect(func(): _senden({"tat": "platzhalter", "platzhalter": not pa}))
	add_child(pz)
	# Alles einzahlen (Rucksack, Ausrüstung)
	for i in 2:
		var was: String = ["rucksack", "ausruestung"][i]
		var b := Bhl.Feld.new()
		b.position = Vector2(741.6 + i * 37.4, y)
		b.size = Vector2(28.6, 39.6)
		b.lang_druck = false
		var tex: Texture2D = load("res://hud/bilder/bank_%s.webp" % was)
		b.zeichner = func(c):
			c.draw_texture_rect(tex, Rect2(0, 5.5, 28.6, 28.6), false)
			Bhl.pfeil_hoch(c, Rect2(11.5, 27.0, 8.0, 10.5), Color("8fe07a"))
		b.tooltip_text = Tx.t("Den ganzen Rucksack einzahlen") if i == 0 else Tx.t("Alles Angelegte einzahlen")
		b.gedrueckt.connect(func(): _senden({"tat": "alles", "was": was}))
		add_child(b)
