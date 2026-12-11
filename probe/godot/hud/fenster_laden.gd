extends Control
## Händler-/Ladenfenster im Leder-Look des Live-Spiels (realtime/client/src/laden.ts, CSS „#ez-konto .tafel.laden“): Name und Spruch des Ladens, Händler und Splitter,
## Warenraster (Name in Seltenheitsfarbe, Preis ◆, „zu teuer“ rot), darunter die Preiszeile für den Verkauf; rechts der Rucksack (antippen = Preis, lange drücken = verkaufen).
## Öffnen: hud.fenster_oeffnen("laden", "laden", daten).
##
## `daten` (Dictionary):
##   id: String        Laden-Id aus hud/daten/laeden.json (aus shared/laeden.ts, 90 Läden) – oder
##   laden: Dictionary {name, spruch, haendler, troedler?, waren: [[gegenstand_id, preis], …]}
##   geld: int         Splitter im Rucksack (sonst aus Spielzustand gezählt)
##   rucksack: Array   24 Einträge, je null oder [gegenstand_id, anzahl] (sonst aus Spielzustand)
##   gewaehlt: int     Rucksackplatz, dessen Ankaufpreis in der Zeile unten steht (-1 keiner)
## Aktionen (nur wenn vorhanden): Netz.laden_kaufen(laden_id: String, gegenstand_id: String) · Netz.laden_verkaufen(laden_id: String, platz: int, menge: int).
## Besitzer: HUD.
signal schliessen
var daten = null
var _gewaehlt := -1
var _x_dialog: Control
const X0 := 28.4
const BW := 625.2
const SPALTEN := 6
const WB := 98.7
const WH := 116.5

static func titel() -> String:
	return "Laden"

static func groesse() -> Vector2:
	return Vector2(696.0, 528.7)

static func position(_hud: Vector2) -> Vector2:
	return Vector2(7.0, 197.1)

func _ready() -> void:
	if not (daten is Dictionary and daten.has("rucksack")):
		Spielzustand.inventar_geaendert.connect(func(): _bauen())
	if daten is Dictionary:
		_gewaehlt = int(daten.get("gewaehlt", -1))
	_bauen.call_deferred()

func _laden() -> Dictionary:
	if daten is Dictionary:
		if daten.has("laden"):
			return daten["laden"]
		return Bhl.daten().get("laeden", {}).get(String(daten.get("id", "")), {})
	return {}

func _id() -> String:
	return String(daten.get("id", "")) if daten is Dictionary else ""

func _rucksack() -> Array:
	if daten is Dictionary and daten.has("rucksack"):
		return daten["rucksack"]
	return Bhl.rucksack_aus_zustand()

func _geld() -> int:
	if daten is Dictionary and daten.has("geld"):
		return int(daten["geld"])
	var n := 0
	for p in _rucksack():
		if p != null and String(p[0]) == "splitter":
			n += int(p[1])
	return n

func _bauen() -> void:
	for k in get_children():
		remove_child(k)
		k.queue_free()
	var L := _laden()
	var waren: Array = L.get("waren", [])
	var zeilen := int(ceil(float(waren.size()) / SPALTEN))
	var rh := zeilen * WH + maxi(zeilen - 1, 0) * 6.6
	var rmax := 700.0
	var r_sicht := minf(rh, rmax)
	var hoehe := 103.4 + r_sicht + 8.8 + 24.7 + 15.1
	var dom := Rect2(14.0, (923.0 - hoehe) * 0.5, 682.0, hoehe)
	Bhl.anpassen(self, dom)
	Bhl.innenlinie(self, dom.size)
	var vorname := String(L.get("haendler", "")).split(" ")[0]
	var geld := _geld()
	var t := Bhl.text(self, Tx.t(String(L.get("name", ""))).to_upper(), Vector2(X0, 15.2), Bhl.titel_f(0.06, 20), 20, Color("f6e2b0"), BW)
	t.add_theme_color_override("font_shadow_color", Color("1c120a"))
	t.add_theme_constant_override("shadow_offset_y", 2)
	Bhl.text(self, Tx.t(String(L.get("spruch", ""))), Vector2(X0, 41.2), Bhl.schraeg(), Bhl.fs(12), Color("c9b384"))
	var x := Bhl.Rund.new()
	x.position = Vector2(633.8, 15.2)
	x.size = Vector2(33, 33)
	x.gedrueckt.connect(func(): schliessen.emit())
	add_child(x)
	# Kopfzeile: Händler links, Splitter rechts, Verlaufslinie
	var kopf := Control.new()
	kopf.mouse_filter = Control.MOUSE_FILTER_IGNORE
	kopf.position = Vector2(X0, 67.0)
	kopf.size = Vector2(BW, 27.6)
	add_child(kopf)
	kopf.draw.connect(func():
		Bhl.linie_verlauf(kopf, 0.0, BW, 26.5, Color("c99a3c"), 1.1)
		Bhl.raute(kopf, Vector2(489.0, 10.4), 9.5, Color("c7a8ff"))
		Bhl.schreibe(kopf, "%s %s" % [Bhl.zahl(geld), Tx.t("Splitter")], Vector2(502.1, 0.5), Bhl.inter6(), Bhl.fs(12.5), Color("c7a8ff")))
	Bhl.text(self, Tx.t(String(L.get("haendler", ""))), Vector2(X0, 67.0), Bhl.inter(), Bhl.fs(12.5), Color("cdb98a"))
	# Warenraster
	var sc := ScrollContainer.new()
	sc.position = Vector2(X0, 103.4)
	sc.size = Vector2(BW, r_sicht)
	sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	add_child(sc)
	var fl := Control.new()
	fl.custom_minimum_size = Vector2(BW, rh)
	fl.mouse_filter = Control.MOUSE_FILTER_PASS
	sc.add_child(fl)
	for i in waren.size():
		var w: Array = waren[i]
		var f := _ware(String(w[0]), int(w[1]), geld)
		f.position = Vector2((i % SPALTEN) * (WB + 6.6), (i / SPALTEN) * (WH + 6.6))
		fl.add_child(f)
	# Preiszeile
	var pz := Control.new()
	pz.position = Vector2(X0, 103.4 + r_sicht + 8.8)
	pz.size = Vector2(BW, 24.7)
	pz.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(pz)
	_preiszeile(pz, L, vorname)
	# Rucksack rechts
	var ruck := _rucksack()
	var mk := {}
	if _gewaehlt >= 0:
		mk[_gewaehlt] = true
	var klick := func(i: int):
		if ruck[i] != null:
			_gewaehlt = i
			_bauen()
	var lang := func(i: int):
		if ruck[i] == null:
			return
		_gewaehlt = i
		var g := String(ruck[i][0])
		var n := int(ruck[i][1])
		var p := Bhl.ankauf_preis(L, g)
		var akt: Array = []
		if p >= 0:
			if n > 1:
				for m in [1, 5, 10]:
					if m < n:
						akt.append([Tx.t("Verkaufen: {1} (◆ {2})", [m, p * m]), func(): _verkaufen(i, m)])
				akt.append([Tx.t("Verkaufen: Alle {1} (◆ {2})", [n, p * n]), func(): _verkaufen(i, n)])
			else:
				akt.append([Tx.t("Verkaufen (◆ {1})", [p]), func(): _verkaufen(i, 1)])
		akt.append([Tx.t("Untersuchen"), func(): pass])
		Bhl.menue(self, _maus(), Bhl.name_von(g), Bhl.name_farbe(Bhl.seltenheit(g)), akt)
	Bhl.rucksack_andocken(self, ruck, klick, lang, mk)

func _maus() -> Vector2:
	var h := Bhl.hud_von(self)
	return get_global_mouse_position() / (h.scale.x if h else 1.0)

func _verkaufen(i: int, n: int) -> void:
	if not Bhl.netz("laden_verkaufen", [_id(), i, n]):
		print("laden_verkaufen ", _id(), " ", i, " ", n)

func _ware(g: String, preis: int, geld: int) -> Control:
	var selt := Bhl.seltenheit(g)
	var f := Bhl.Feld.new()
	f.size = Vector2(WB, WH)
	f.f = 6.6
	f.rand = Bhl.feld_rand(selt)
	f.hover_rand = Color("e0b860")
	f.clip_contents = true
	var tex := Bhl.ding_tex(g)
	var nm := Bhl.name_von(g)
	var nf := Bhl.name_farbe(selt)
	var teuer := geld < preis
	var zl := Bhl.umbrechen(nm, Bhl.inter6(), Bhl.fs(11), WB - 8.8)
	var spur := WB - 8.8   # Spaltenbreite des Rasters im Browser: ein zu langes Einzelwort weitet sie und schiebt die Mitte nach rechts
	for z in zl:
		spur = maxf(spur, Bhl.breite_von(z, Bhl.inter6(), Bhl.fs(11)))
	var cx := 4.4 + spur * 0.5
	f.zeichner = func(c):
		c.draw_texture_rect(tex, Rect2(cx - 28.6, 5.5, 57.2, 57.2), false)
		var lh := 14.5
		var y0 := 63.8 + (29.0 - zl.size() * lh) * 0.5
		for k in zl.size():
			var tw := Bhl.breite_von(zl[k], Bhl.inter6(), Bhl.fs(11))
			Bhl.schreibe(c, zl[k], Vector2(cx - tw * 0.5, y0 + k * lh), Bhl.inter6(), Bhl.fs(11), nf)
		var pf := Color("c36a5a") if teuer else Color("e8d6ff")
		var ps := str(preis)
		var pw := Bhl.breite_von(ps, Bhl.inter6(), Bhl.fs(12.5))
		var px := cx - (12.6 + 4.0 + pw) * 0.5
		Bhl.raute(c, Vector2(px + 6.3, 102.0), 13.0, pf)
		Bhl.schreibe(c, ps, Vector2(px + 16.6, 93.9), Bhl.inter6(), Bhl.fs(12.5), pf)
	f.tooltip_text = "%s – %d %s" % [nm, preis, Tx.t("Splitter")]
	f.gedrueckt.connect(func(): pass)   # antippen = untersuchen (Untersuchen-Fenster: eigene Aufgabe)
	f.lang.connect(func():
		Bhl.menue(self, _maus(), nm, nf, [[Tx.t("Kaufen (◆ {1})", [preis]), func(): _kaufen(g)], [Tx.t("Untersuchen"), func(): pass]]))
	return f

func _kaufen(g: String) -> void:
	if not Bhl.netz("laden_kaufen", [_id(), g]):
		print("laden_kaufen ", _id(), " ", g)

func _preiszeile(pz: Control, L: Dictionary, vorname: String) -> void:
	var ruck := _rucksack()
	var gf := Bhl.inter()
	var gg := Bhl.fs(12.5)
	var grau := Color("cdb98a")
	if _gewaehlt >= 0 and _gewaehlt < ruck.size() and ruck[_gewaehlt] != null:
		var g := String(ruck[_gewaehlt][0])
		var n := int(ruck[_gewaehlt][1])
		var p := Bhl.ankauf_preis(L, g)
		var nm := Bhl.name_von(g)
		var x := 0.0
		var b := Bhl.text(pz, nm, Vector2(0, 0), Bhl.inter6(), gg, Color("f3e3b5"))
		x += Bhl.breite_von(nm, Bhl.inter6(), gg)
		if p < 0:
			var s := " – " + (Tx.t("Splitter sind Geld.") if g == "splitter" else Tx.t("Kauft er nicht."))
			Bhl.text(pz, s, Vector2(x, 0), gf, gg, Color("e07a6a"))
		else:
			var s1 := " – " + Tx.t("{1} zahlt", [vorname]) + " "
			Bhl.text(pz, s1, Vector2(x, 0), gf, gg, grau)
			x += Bhl.breite_von(s1, gf, gg)
			var pr := Control.new()
			pr.position = Vector2(x, 0)
			pz.add_child(pr)
			pr.draw.connect(func():
				Bhl.raute(pr, Vector2(4.4, 9.0), 9.5, Color("8fe39a"))
				Bhl.schreibe(pr, str(p), Vector2(11.0, 0), Bhl.inter6(), gg, Color("8fe39a")))
			x += 11.0 + Bhl.breite_von(str(p), Bhl.inter6(), gg) + 3.0
			var rest := ""
			if n > 1:
				rest = " " + Tx.t("je Stück (alle {1}: ◆ {2})", [n, p * n])
			rest += " · " + Tx.t("lange drücken: verkaufen")
			Bhl.text(pz, rest, Vector2(x, 0), gf, gg, grau)
	else:
		Bhl.text(pz, Tx.t("Tippe rechts im Rucksack auf einen Gegenstand: {1} sagt dir, was er zahlt.", [vorname]), Vector2(0, 0), gf, gg, grau)
