extends Control
## Skillbuch (skillfuehrer.ts → skillBuch(), .tafel.fuehrer in index.html): Leder-Fenster in der Mitte auf abgedunkeltem Bildschirm.
## Kopf in einer Zeile (Skillbild, Name, Level, XP-Balken), Reiter, darunter die Zeilen (Level, Bild, Name, Text) – die Liste scrollt nur nach unten.
## Reiter „Info“ zeigt zwei Absätze („Wofür“, „So steigst du auf“). Beruf und Kampf-Skill sehen gleich aus. Esc, ✕ oder Klick daneben schließt.
## Öffnen: hud.fenster_oeffnen("skillbuch", "skillbuch", daten). `daten` (Dictionary; sonst Spielzustand.skillbuch im selben Format):
##   name: String            „Geschick“, „Holzfällerei“ …           zeichen: Texture2D|Pfad  Skillbild (z. B. "sk_geschick.webp" unter hud/bilder)
##   level: int              im: int, bis: int  (XP im Level / bis zum nächsten)      anteil: float 0..100 (Balken)
##   reiter: [{name: "Ausrüstung", zeilen: [{level: int, bild: Texture2D|Pfad, name: String, text: String}]}]
##   text: [wofuer, so_steigst_du_auf]  (optional: dann kommt der Reiter „Info“ dazu)      aktiv: int  (gewählter Reiter, 0 = erster)
##   Zeilen mit level > daten.level sind abgedunkelt („noch nicht“).
## Aktionen: keine (nur Anzeige). Besitzer: HUD (Fenster skillbuch).
signal schliessen
static func titel() -> String: return "Skillbuch"
static func groesse() -> Vector2: return Vector2(674, 850)

const W := 660.0
const MAXH := 836.0
const GOLD := Color("c99a3c")
static var _merk: Dictionary = {}
var daten: Dictionary = {}
var _aktiv := 0
var _w: Control

func _ready() -> void:
	if daten.is_empty():
		daten = _merk
	if daten.is_empty():
		var d = Spielzustand.get("skillbuch")
		daten = d if d is Dictionary else {}
	if daten.is_empty():
		daten = testdaten("kampf")
	_merk = daten
	_aktiv = int(daten.get("aktiv", 0))
	mouse_filter = Control.MOUSE_FILTER_STOP
	_bauen()

func _zu() -> void:
	_merk = {}
	schliessen.emit()

func _input(e: InputEvent) -> void:
	if e is InputEventKey and e.pressed and (e as InputEventKey).keycode == KEY_ESCAPE and is_visible_in_tree():
		get_viewport().set_input_as_handled()
		_zu()

func _reiter() -> Array:
	var r: Array = (daten.get("reiter", []) as Array).duplicate()
	if daten.has("text"):
		r.append({"name": Tx.t("Info"), "info": true})
	return r

func _bauen() -> void:
	if _w:
		remove_child(_w)
		_w.queue_free()
	var reiter := _reiter()
	_aktiv = clampi(_aktiv, 0, maxi(0, reiter.size() - 1))
	# Höhe: Kopf bis 119, dann Inhalt, unten 15
	var inhalt_h := 702.0
	if reiter.size() > 0 and reiter[_aktiv].get("info", false):
		inhalt_h = 150.0
	elif reiter.size() > 0:
		var n: int = (reiter[_aktiv].get("zeilen", []) as Array).size()
		inhalt_h = minf(702.0, maxf(40.0, n * 50.0))
		if n == 0:
			inhalt_h = 40.0
	var H := minf(MAXH, 119.0 + inhalt_h + 15.0)
	var lf := FZier.lf_leeren(self, FZier.hud_mitte(self, Vector2(W, H)) - Vector2(7, 7), Vector2(W + 14.0, H + 14.0), true)
	if lf:
		var m := (lf.get_child(0) as ColorRect).material as ShaderMaterial
		if m:
			m.set_shader_parameter("naht_abstand", 999.0)     # das Skillbuch hat keine gestrichelte Naht
	if _w == null:
		FZier.abdunkeln(self, Color(5.0 / 255, 4.0 / 255, 9.0 / 255, 0.75), func(): _zu())
	_w = Control.new()
	_w.position = Vector2(7, 7)
	_w.size = Vector2(W, H)
	_w.mouse_filter = Control.MOUSE_FILTER_PASS
	add_child(_w)
	# dünne Innenlinie (outline 1px #5d4517, Abstand 7)
	var li := FZier.rund_tex(int(W) - 9, int(H) - 9, 10.0, Color("5d4517"), func(_u: float, _v: float) -> Color: return Color(0, 0, 0, 0), 1.0, "sk_li_%d" % int(H))
	FZier.bild(_w, li, Vector2(4.5, 4.5))
	var zu := FZier.rund_zu(_w, Vector2(612, 15), 33.0, Color("b08a3c"), Color("1a140d"), Color("f0d48a"))
	zu.pressed.connect(_zu)
	_kopf()
	_tabs(reiter)
	if reiter.size() > 0:
		if reiter[_aktiv].get("info", false):
			_info()
		else:
			_zeilen(reiter[_aktiv].get("zeilen", []), 702.0 if H >= MAXH else inhalt_h)

func _kopf() -> void:
	var cin := FZier.mit_abstand(FZier.cinzel(), 20, 0.08)
	var inter := FZier.inter()
	# Bildkasten 46×46
	var bt := FZier.fase_tex(46, 46, 7.7, GOLD, func(u: float, v: float) -> Color:
		return Color("241b10").lerp(Color("120d08"), clampf(Vector2(u - 0.5, v - 0.5).length() / 0.7071, 0.0, 1.0)), 1.65, "sk_bild")
	FZier.bild(_w, bt, Vector2(28, 15))
	var z := FZier.tex_aus(daten.get("zeichen", null))
	if z:
		var r := TextureRect.new()
		r.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		r.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		r.texture = z
		r.position = Vector2(36, 23)
		r.size = Vector2(31, 31)
		r.mouse_filter = Control.MOUSE_FILTER_IGNORE
		_w.add_child(r)
	var l := FZier.text_f(_w, Tx.t(String(daten.get("name", ""))).to_upper(), Vector2(86, 13.0), cin, 19.8, Color("f6e2b0"))
	l.add_theme_color_override("font_shadow_color", Color("1c120a"))
	l.add_theme_constant_override("shadow_offset_y", 2)
	var lv := int(daten.get("level", 1))
	FZier.text_f(_w, "%s %d" % [Tx.t("Level"), lv], Vector2(86, 40), inter, 13.2, Color("cdb98a"))
	# XP-Balken 376×8 bei (216,24)
	var bar := FZier.rund_tex(376, 8, 4.4, Color("5a4528"), func(_u: float, _v: float) -> Color: return Color("1a140d"), 1.0, "sk_bar")
	FZier.bild(_w, bar, Vector2(216, 24))
	var anteil := clampf(float(daten.get("anteil", 0.0)), 0.0, 100.0)
	if anteil > 0.0:
		var bw := maxi(4, int(round(374.0 * anteil / 100.0)))
		var fl := FZier.rund_tex(bw, 6, 3.0, Color(0, 0, 0, 0), FZier.gradient_waagerecht(Color("c9962e"), Color("ffe08a")), 0.0, "sk_fuell_%d" % bw)
		FZier.bild(_w, fl, Vector2(217, 25))
	var xp := ""
	if lv < 100:
		xp = Tx.t("{1} / {2} XP bis Level {3}", [int(daten.get("im", 0)), int(daten.get("bis", 0)), lv + 1])
	else:
		xp = Tx.t("höchstes Level")
	FZier.text_f(_w, xp, Vector2(216, 36), inter, 12.65, Color("cdb98a"), 376.0, HORIZONTAL_ALIGNMENT_RIGHT)
	# Zierlinie unter dem Kopf (Verlauf, Raute in der Mitte)
	var c := Control.new()
	c.position = Vector2(28, 70)
	c.size = Vector2(603, 8)
	c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	c.draw.connect(func():
		for i in 603:
			var u := float(i) / 603.0
			var a := 1.0
			if u < 0.15:
				a = u / 0.15
			elif u > 0.85:
				a = (1.0 - u) / 0.15
			c.draw_line(Vector2(i, 0.5), Vector2(i + 1, 0.5), Color(GOLD.r, GOLD.g, GOLD.b, a), 1.0)
		var m := Vector2(301.5, 0.5)
		c.draw_colored_polygon(PackedVector2Array([m + Vector2(0, -4), m + Vector2(4, 0), m + Vector2(0, 4), m + Vector2(-4, 0)]), Color("1c150d"))
		c.draw_polyline(PackedVector2Array([m + Vector2(0, -4), m + Vector2(4, 0), m + Vector2(0, 4), m + Vector2(-4, 0), m + Vector2(0, -4)]), Color("e0b860"), 1.0, true))
	_w.add_child(c)

func _tabs(reiter: Array) -> void:
	if reiter.size() < 2:
		return
	# Außenrahmen des Reiterstreifens (#4b4460, Rundung 11)
	var rs := FZier.rund_tex(603, 31, 11.0, Color("4b4460"), func(_u: float, _v: float) -> Color: return Color(0, 0, 0, 0), 1.0, "sk_rs")
	FZier.bild(_w, rs, Vector2(28, 79))
	var f := FZier.cinzel()
	# Breiten: flex 1 1 auto – Inhaltsbreite plus gleicher Anteil am Rest
	var basis: Array = []
	var summe := 0.0
	for r in reiter:
		var b := f.get_string_size(Tx.t(String(r.get("name", ""))), HORIZONTAL_ALIGNMENT_LEFT, -1, 14).x * 13.75 / 14.0 + 22.0
		basis.append(b)
		summe += b
	var rest := 601.0 - 7.3 * (reiter.size() - 1) - summe
	var x := 29.0
	for i in reiter.size():
		var w: float = basis[i] + rest / reiter.size()
		var an := i == _aktiv
		var host := Control.new()
		host.position = Vector2(x, 80)
		host.size = Vector2(w, 29)
		_w.add_child(host)
		var tex := FZier.fase_tex(int(round(w)), 29, 6.6, Color("ffd36a") if an else Color("6d5632"), (func(_u: float, _v: float) -> Color: return Color("2e2314")) if an else (func(_u: float, _v: float) -> Color: return Color("17120c")), 1.65, "sk_t_%d_%s" % [int(round(w)), an])
		FZier.bild(host, tex, Vector2.ZERO)
		var l := FZier.text_f(host, Tx.t(String(reiter[i].get("name", ""))), Vector2(0, (29.0 - f.get_height(14) * 13.75 / 14.0) * 0.5), f, 13.75, Color("ffe7b0") if an else Color("b9a57c"), w, HORIZONTAL_ALIGNMENT_CENTER)
		l.size.x = w
		host.mouse_filter = Control.MOUSE_FILTER_STOP
		var idx := i
		FZier.klickbar(host, func():
			_aktiv = idx
			_bauen())
		x += w + 7.3

func _zeilen(zeilen: Array, hoehe: float) -> void:
	var sc := ScrollContainer.new()
	sc.position = Vector2(28, 119)
	sc.size = Vector2(603, hoehe)
	sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	_w.add_child(sc)
	FZier.scroll_stil(sc)
	var inh := Control.new()
	inh.custom_minimum_size = Vector2(599, zeilen.size() * 50.0)
	sc.add_child(inh)
	if zeilen.is_empty():
		FZier.text_f(inh, Tx.t("Hier wird noch nichts freigeschaltet – das kommt mit neuer Ausrüstung."), Vector2(0, 8), FZier.inter(), 14.85, Color("d9c9a2"), 599.0)
		return
	var lv := int(daten.get("level", 1))
	var cin := FZier.cinzel()
	var inter := FZier.inter()
	var inter_f := FZier.inter_fett()
	for i in zeilen.size():
		var z: Dictionary = zeilen[i]
		var y := i * 50.0
		var offen := lv >= int(z.get("level", 0))
		var tex := FZier.fase_tex(35, 29, 5.5, GOLD if offen else Color("6d5632"), func(_u: float, _v: float) -> Color: return Color("241b10"), 1.65, "sk_lv_%s" % offen)
		FZier.bild(inh, tex, Vector2(5, y + 8))
		var lt := str(int(z.get("level", 0)))
		var l := FZier.text_f(inh, lt, Vector2(5, y + 8.0 + (29.0 - inter_f.get_height(14) * 14.3 / 14.0) * 0.5), inter_f, 14.3, Color("ffe7b0") if offen else Color("a8946a"), 35.0, HORIZONTAL_ALIGNMENT_CENTER)
		l.size.x = 35.0
		var bt := FZier.tex_aus(z.get("bild", null))
		var a := 1.0 if offen else 0.45
		if bt:
			var r := TextureRect.new()
			r.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
			r.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
			r.texture = bt
			r.position = Vector2(53, y + 3)
			r.size = Vector2(37, 37)
			r.modulate.a = a
			r.mouse_filter = Control.MOUSE_FILTER_IGNORE
			inh.add_child(r)
		var n := FZier.text_f(inh, Tx.t(String(z.get("name", ""))), Vector2(102, y + 3), cin, 14.85, Color("efe2c4"))
		n.modulate.a = a
		var s := FZier.text_f(inh, Tx.t(String(z.get("text", ""))), Vector2(102, y + 23), inter, 12.65, Color("a8966a"), 489.0)
		s.modulate.a = a
		s.autowrap_mode = TextServer.AUTOWRAP_OFF
		s.clip_text = true
		s.text_overrun_behavior = TextServer.OVERRUN_TRIM_ELLIPSIS
		s.size.x = 489.0
		var ln := ColorRect.new()
		ln.color = Color("3e3220")
		ln.position = Vector2(0, y + 45)
		ln.size = Vector2(599, 1)
		ln.mouse_filter = Control.MOUSE_FILTER_IGNORE
		inh.add_child(ln)

func _info() -> void:
	var t: Array = daten.get("text", ["", ""])
	var cin := FZier.mit_abstand(FZier.cinzel(), 14, 0.14)
	var inter := FZier.inter()
	var y := 119.0 + 4.0
	var tit := [Tx.t("Wofür"), Tx.t("So steigst du auf")]
	for i in 2:
		FZier.text_f(_w, String(tit[i]).to_upper(), Vector2(28, y), cin, 14.3, Color("e9cf8e"))
		y += 22.0
		var tx := Tx.t(String(t[i]))
		var lh := 14.85 * 1.4
		FZier.text_f(_w, tx, Vector2(28, y), inter, 14.85, Color("d9c9a2"), 599.0, HORIZONTAL_ALIGNMENT_LEFT, lh)
		y += FZier.zeilen_f(tx, inter, 14.85, 599.0) * lh + 10.0

static func testdaten(art: String) -> Dictionary:
	var z := []
	var namen := [["Gesegneter Waldsäbel", "Einhandschwert · anlegen ab Level 5", 5], ["Eisenbeil", "Holzbeil · anlegen ab Level 10", 10], ["Eisenspitzhacke", "Spitzhacke · anlegen ab Level 10", 10], ["Eisenschwert", "Einhandschwert · anlegen ab Level 10", 10], ["Eisendolch", "Dolch · anlegen ab Level 10", 10], ["Eisenspeer", "Speer · anlegen ab Level 10", 10], ["Schwarzeisenschwert", "Einhandschwert · anlegen ab Level 20", 20], ["Schwarzeisendolch", "Dolch · anlegen ab Level 20", 20], ["Schwarzeisenspeer", "Speer · anlegen ab Level 20", 20], ["Schwarzeisenbeil", "Holzbeil · anlegen ab Level 20", 20], ["Schwarzeisenhacke", "Spitzhacke · anlegen ab Level 20", 20], ["Sternenstahlbeil", "Holzbeil · anlegen ab Level 35", 35], ["Sternenstahlhacke", "Spitzhacke · anlegen ab Level 35", 35], ["Sternenstahlschwert", "Einhandschwert · anlegen ab Level 35", 35]]
	for n in namen:
		z.append({"level": n[2], "bild": "sb_item_2.webp", "name": n[0], "text": n[1]})
	return {"name": "Geschick", "zeichen": "sk_geschick.webp", "level": 1, "im": 0, "bis": 71, "anteil": 0.0,
		"reiter": [{"name": "Ausrüstung", "zeilen": z}],
		"text": ["Wie oft du im Nahkampf triffst: Geschick erhöht die Trefferquote.", "Nahkampf im Präzisionsstil, mit jedem Treffer gibt es Erfahrung."],
		"aktiv": 1 if art == "info" else 0}
