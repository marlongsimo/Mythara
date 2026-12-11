extends Control
## Handelsfenster zwischen Spielern im Stil des Live-Spiels (realtime/client/src/handel.ts, .ez-handel): goldgerahmter dunkler Kasten, links „Dein Angebot“,
## rechts das Angebot des anderen (je mit Wert ◆), dazwischen Info, Annehmen/Ablehnen und Stand; in der Zusammenfassung (stufe 2) „Du gibst“ / „Du bekommst“.
## Der eigene Rucksack steht rechts daneben (antippen bietet an). Öffnen: hud.fenster_oeffnen("handel", "handel", daten).
## Das Fenster hat im Live-Spiel keinen Lederrahmen: es blendet den des LederFensters aus (siehe Bhl.anpassen, alles_aus).
##
## `daten` (Dictionary; ohne `daten` liest das Fenster Spielzustand.get("handel")):
##   mit: String              Name des Handelspartners
##   stufe: int               1 = Angebote, 2 = Zusammenfassung
##   ich, er: Dictionary      {posten: [[gegenstand_id, anzahl], …], splitter: int, ok: bool}
##   freiIch, freiEr: int     freie Rucksackplätze
##   rucksack: Array          24 Einträge, je null oder [gegenstand_id, anzahl] (sonst aus Spielzustand)
## Aktionen (nur wenn vorhanden): Netz.handel_angebot(posten: Array, splitter: int) · Netz.handel_annehmen() · Netz.handel_ablehnen().
## Besitzer: HUD.
signal schliessen
var daten = null
const GOLD := Color("c99a3c")

static func titel() -> String:
	return "Handel"

static func groesse() -> Vector2:
	return Vector2(574.0, 685.3)

static func position(hud: Vector2) -> Vector2:
	return Vector2(hud.x - (2000.0 - 1525.8) - 10.0 - 560.0 - 7.0, 233.8)

func _ready() -> void:
	if daten == null:
		Spielzustand.inventar_geaendert.connect(func(): _bauen())
	_bauen.call_deferred()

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

func _bauen() -> void:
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
	# Mittelspalte vermessen
	var oben_t := Tx.t("Prüfe genau, was du bekommst.") if zwei else Tx.t("{1} hat {2} freie Plätze", [mit, int(S.get("freiEr", 0))])
	var f_kl := Bhl.fs(10.5)
	var zl_oben := Bhl.umbrechen(oben_t, Bhl.inter(), f_kl, 95.0)
	var stand_t := ""
	if bool(ich.get("ok", false)) and bool(er.get("ok", false)):
		stand_t = ""
	elif bool(ich.get("ok", false)):
		stand_t = Tx.t("Warte auf {1} …", [mit])
	elif bool(er.get("ok", false)):
		stand_t = Tx.t("{1} hat angenommen.", [mit])
	var zl_stand := Bhl.umbrechen(stand_t, Bhl.inter(), f_kl, 105.6) if stand_t != "" else PackedStringArray([""])
	var info_h := zl_oben.size() * 15.0 + 10.7
	var stand_h := maxf(zl_stand.size() * 15.0, 15.0)
	var mitte_h := info_h + 6.6 + 30.0 + 6.6 + 30.0 + 6.6 + stand_h
	# Fenstergröße
	var hoehe := 671.3
	var dom: Rect2
	if zwei:
		var li: Array = ich.get("posten", [])
		var side_h := 6.5 + 32.0 + 4.4 + maxf(li.size() + (1 if int(ich.get("splitter", 0)) > 0 else 0), 1) * 31.9 + 6.5
		var side_h2 := 6.5 + 32.0 + 4.4 + maxf(er.get("posten", []).size() + (1 if int(er.get("splitter", 0)) > 0 else 0), 1) * 31.9 + 6.5
		var rumpf := maxf(mitte_h, maxf(side_h, side_h2))
		hoehe = 40.8 + rumpf + 11.0
		var hud := Bhl.hud_von(self)
		var bx := ((hud.size.x if hud else 2000.0) - 560.0) * 0.5 - 1.0
		dom = Rect2(bx, (923.0 - hoehe) * 0.5, 560.0, hoehe)
	else:
		dom = Rect2(Bhl.rechts(self, 1525.8) - 10.0 - 560.0, 240.8, 560.0, hoehe)
	Bhl.anpassen(self, dom, false, true)
	var rumpf_h := hoehe - 40.8 - 11.0
	# Kasten
	var kasten := Control.new()
	kasten.size = dom.size
	kasten.mouse_filter = Control.MOUSE_FILTER_STOP
	add_child(kasten)
	kasten.draw.connect(func():
		var form := Bhl.achteck(Rect2(Vector2.ZERO, dom.size), 8.8)
		kasten.draw_colored_polygon(form, GOLD)
		var innen := Bhl.achteck(Rect2(1.65, 1.65, dom.size.x - 3.3, dom.size.y - 3.3), 8.8)
		Bhl.verlauf_fuellen(kasten, innen, Color("2a2014"), Color("15100a"), 1.65, dom.size.y - 1.65)
		kasten.draw_rect(Rect2(11.0, 33.2, 538.0, 1.0), Color("5a4528")))
	var tt := Bhl.text(self, Tx.t("Handel mit {1} – Zusammenfassung", [mit]) if zwei else Tx.t("Handel mit {1}", [mit]), Vector2(11.0, 8.7), Bhl.titel_f(0.05, Bhl.fs(13)), Bhl.fs(13), Color("ffe7b0"), 538.0, HORIZONTAL_ALIGNMENT_CENTER)
	var x := Bhl.Rund.new()
	x.position = Vector2(524.8, 6.6)
	x.size = Vector2(24.2, 24.2)
	x.rand = GOLD
	x.fuelle = Color("1a120a")
	x.farbe = Color("ffe7b0")
	x.gr = 12
	x.gedrueckt.connect(func(): _ablehnen())
	add_child(x)
	# Seiten
	var links: Array = ich.get("posten", [])
	var rechts: Array = er.get("posten", [])
	_seite(Vector2(11.0, 40.8), rumpf_h, Tx.t("Du gibst") if zwei else Tx.t("Dein Angebot"), links, int(ich.get("splitter", 0)), bool(ich.get("ok", false)), true, zwei)
	_seite(Vector2(339.4, 40.8), rumpf_h, Tx.t("Du bekommst") if zwei else Tx.t("{1} bietet", [mit]), rechts, int(er.get("splitter", 0)), bool(er.get("ok", false)), false, zwei)
	# Mitte
	var y0 := 40.8 + (rumpf_h - mitte_h) * 0.5
	var mx := 227.2
	var info := Control.new()
	info.position = Vector2(mx, y0)
	info.size = Vector2(105.6, info_h)
	info.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(info)
	info.draw.connect(func():
		Bhl.rund_mit_rand(info, Rect2(Vector2.ZERO, info.size), 4.4, Color("4a3a22"), 1.0, func(c, r, rad): c.draw_colored_polygon(Bhl.rundrechteck(r, rad, 4), Color("120d08"))))
	for i in zl_oben.size():
		var w := Bhl.breite_von(zl_oben[i], Bhl.inter(), f_kl)
		Bhl.text(info, zl_oben[i], Vector2((105.6 - w) * 0.5, 5.4 + i * 15.0), Bhl.inter(), f_kl, Color("e9cf8e"))
	var ok_ich := bool(ich.get("ok", false))
	_knopf(Vector2(mx, y0 + info_h + 6.6), Tx.t("Annehmen"), true, ok_ich, func(): _annehmen())
	_knopf(Vector2(mx, y0 + info_h + 6.6 + 36.6), Tx.t("Ablehnen"), false, false, func(): _ablehnen())
	var sy := y0 + info_h + 6.6 + 73.2 + 6.6
	for i in zl_stand.size():
		var w := Bhl.breite_von(zl_stand[i], Bhl.inter(), f_kl)
		Bhl.text(self, zl_stand[i], Vector2(mx + (105.6 - w) * 0.5, sy + i * 15.0), Bhl.inter(), f_kl, Color("8fe39a"))
	# Rucksack rechts (nur in der Angebotsstufe)
	if not zwei:
		var ruck := _rucksack()
		Bhl.rucksack_andocken(self, ruck, func(i):
			if ruck[i] != null:
				_anbieten(String(ruck[i][0]), 1))

func _knopf(pos: Vector2, t: String, ja: bool, aus: bool, tat: Callable) -> void:
	var k := Control.new()
	k.position = pos
	k.size = Vector2(105.6, 30.0)
	k.mouse_filter = Control.MOUSE_FILTER_STOP
	if aus:
		k.modulate = Color(1, 1, 1, 0.5)
	add_child(k)
	var rand := Color("5fd06a") if ja else Color("d05a48")
	var o := Color("2f6a32") if ja else Color("7a2a20")
	var u := Color("1b3f1d") if ja else Color("4a1510")
	k.draw.connect(func():
		Bhl.rund_mit_rand(k, Rect2(Vector2.ZERO, k.size), 3.3, rand, 1.0, func(c, r, rad): Bhl.verlauf_fuellen(c, Bhl.rundrechteck(r, rad, 3), o, u, r.position.y, r.end.y))
		var f := Bhl.titel_f(0.04, Bhl.fs(11))
		var w := Bhl.breite_von(t, f, Bhl.fs(11))
		Bhl.schreibe(k, t, Vector2((k.size.x - w) * 0.5, 6.0), f, Bhl.fs(11), Color("d8ffd8") if ja else Color("ffd8d0")))
	k.gui_input.connect(func(e):
		if not aus and e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
			tat.call())

func _seite(pos: Vector2, h: float, kopf: String, posten: Array, splitter: int, ok: bool, eigen: bool, zwei: bool) -> void:
	var sd := Control.new()
	sd.position = pos
	sd.size = Vector2(209.6, h)
	sd.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(sd)
	var wert := _wert(posten, splitter)
	var liste: Array = []
	if splitter > 0:
		liste.append(["splitter", splitter])
	for p in posten:
		liste.append([String(p[0]), int(p[1])])
	sd.draw.connect(func():
		var r := Rect2(Vector2.ZERO, sd.size)
		if ok:
			for i in 3:
				sd.draw_colored_polygon(Bhl.rundrechteck(r.grow(float(3 - i) * 2.2), 6.0 + i, 4), Color(0.37, 0.82, 0.42, 0.08))
		var rc := Color("5fd06a") if ok else Color("5a4528")
		Bhl.rund_mit_rand(sd, r, 4.4, rc, 1.0, func(c, ri, rad): c.draw_colored_polygon(Bhl.rundrechteck(ri, rad, 4), Color(0.1, 0.07, 0.05, 1.0) if false else Color(0.09, 0.07, 0.04, 1.0).lerp(Color(0.16, 0.125, 0.08), 0.0)))
		Bhl.raute(sd, Vector2(0, 0), 0.0, Color(0, 0, 0, 0)))
	# Kopf: Titel mittig, darunter Wert
	var bf := Bhl.titel_f(0.03, Bhl.fs(11))
	Bhl.text(sd, kopf, Vector2(6.5, 6.5), bf, Bhl.fs(11), Color("ffe7b0"), 196.6, HORIZONTAL_ALIGNMENT_CENTER)
	var wl := Control.new()
	wl.position = Vector2(6.5, 23.5)
	wl.size = Vector2(196.6, 15.0)
	wl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	sd.add_child(wl)
	wl.draw.connect(func():
		var s := Bhl.zahl(wert)
		var w := Bhl.breite_von(s, Bhl.inter(), Bhl.fs(10.5))
		var gesamt := 10.0 + 3.0 + w
		var x0 := (wl.size.x - gesamt) * 0.5
		Bhl.raute(wl, Vector2(x0 + 4.5, 7.8), 10.0, Color("c9a24f"))
		Bhl.schreibe(wl, s, Vector2(x0 + 13.0, 0.0), Bhl.inter(), Bhl.fs(10.5), Color("c9a24f")))
	if zwei:
		for i in liste.size():
			var li := Control.new()
			li.position = Vector2(6.5, 42.9 + i * 31.9)
			li.size = Vector2(196.6, 28.6)
			li.mouse_filter = Control.MOUSE_FILTER_IGNORE
			sd.add_child(li)
			var g: String = liste[i][0]
			var n: int = liste[i][1]
			li.draw.connect(func():
				Bhl.hfach(li, Vector2.ZERO, 28.6, g, 1, 21.3, 10)
				var t := (Bhl.zahl(n) + " " + Tx.t("Splitter")) if g == "splitter" else ((Bhl.zahl(n) + " × " if n > 1 else "") + Bhl.name_von(g))
				Bhl.schreibe(li, t, Vector2(35.2, 6.4), Bhl.inter(), Bhl.fs(11), Color("f3e6c4")))
		if liste.is_empty():
			Bhl.text(sd, Tx.t("nichts"), Vector2(6.5 + 3.0, 42.9 + 6.0), Bhl.inter(), Bhl.fs(10.5), Color("9c8a66"))
		return
	var fl := Control.new()
	fl.position = Vector2(6.5, 42.9)
	fl.size = Vector2(196.6, h - 49.0)
	fl.mouse_filter = Control.MOUSE_FILTER_PASS
	sd.add_child(fl)
	if liste.is_empty():
		Bhl.text(fl, Tx.t("Tippe im Rucksack auf etwas.") if eigen else Tx.t("Noch nichts."), Vector2(0, 6.0), Bhl.inter(), Bhl.fs(10.5), Color("9c8a66"), 196.6, HORIZONTAL_ALIGNMENT_CENTER)
	for i in liste.size():
		var f := Control.new()
		f.position = Vector2((i % 4) * 48.4, (i / 4) * 48.4)
		f.size = Vector2(44, 44)
		f.mouse_filter = Control.MOUSE_FILTER_STOP if eigen else Control.MOUSE_FILTER_IGNORE
		fl.add_child(f)
		var g: String = liste[i][0]
		var n: int = liste[i][1]
		f.draw.connect(func(): Bhl.hfach(f, Vector2.ZERO, 44.0, g, n, 33.6, Bhl.fs(9.5)))
		if eigen:
			f.tooltip_text = Bhl.name_von(g)
			f.gui_input.connect(func(e):
				if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
					_zuruecknehmen(i, 1))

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
