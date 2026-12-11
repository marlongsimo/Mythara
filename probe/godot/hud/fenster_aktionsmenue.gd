extends Control
## Aktionsmenü (lange drücken / Rechtsklick auf Gegner, NPC, Gegenstand), Nachbau von .ez-aktionen (index.html) und aktionsmenue.ts:
## Pergamentkasten mit Goldrand direkt am Ziel; je Ziel eine Kopfzeile (Farbpunkt, Name, ggf. Level) und die Aktionen als dunkle Zeilen
## mit Symbol; Gegenstände am Boden als Liste (aufheben + Lupe) mit „Alles aufheben“ darunter. Klick auf eine Aktion führt sie aus und schließt;
## Klick daneben oder Esc schließt.
## Öffnen: hud.fenster_oeffnen("aktionsmenue", "aktionsmenue", daten). `daten` (Dictionary):
##   x, y: float            Bildschirmpunkt des Ziels (Entwurfseinheiten 2000×923); das Menü legt sich leicht darunter (oder darüber) und bleibt im Bild
##   gruppen: Array         je Ziel: {kopf: String, farbe: Color|String (Punkt), lv: {text, farbe}, liste: bool,
##                          aktionen: [{text, sym, tat: Callable, farbe: Color|String, anzahl: int, lupe: Callable, haupt: bool}]}
## sym = Symbol-Zeichen wie im Live-Spiel (Emoji); die Bilder liegen als hud/bilder/am_sym_<Codepunkte>.png.
## Farben je Art (FARBE): figur #ffd86a, spieler #ffffff, objekt #7fd4ff, gegner #ff8a6a, ding #ff9a2e.
## Spielzustand.aktionsmenue (gleiches Format) wird sonst gelesen. Aktionen laufen über die Callables des Aufrufers (der ruft Netz.*).
## Besitzer: HUD (Fenster aktionsmenue).
signal schliessen
static func titel() -> String: return "Aktionsmenü"
static func groesse() -> Vector2: return Vector2(300, 300)
const FARBE := {"figur": Color("ffd86a"), "spieler": Color("ffffff"), "objekt": Color("7fd4ff"), "gegner": Color("ff8a6a"), "ding": Color("ff9a2e")}
const GOLD := Color("c99a3c")
const TEXT := Color("f3e3b5")
static var _merk: Dictionary = {}
var daten: Dictionary = {}
var _rect := Rect2()
var _zu := false

func _ready() -> void:
	if daten.is_empty():
		daten = _merk
	if daten.is_empty():
		var d = Spielzustand.get("aktionsmenue")
		daten = d if d is Dictionary else {}
	_merk = daten
	var gruppen: Array = []
	for g in daten.get("gruppen", []):
		if (g.get("aktionen", []) as Array).size() > 0:
			gruppen.append(g)
	var f := FZier.cinzel()
	# ── Maße (CSS .ez-aktionen: Rand 2, Innenabstand 5; Zeile: 30 hoch, Abstand 3; Kopf 27, folgender Kopf +6 Abstand) ──
	var inn := 0.0
	for g in gruppen:
		for a in g.get("aktionen", []):
			var w := 7.0 + 18.0 + 8.0 + f.get_string_size(Tx.t(String(a.get("text", ""))), HORIZONTAL_ALIGNMENT_LEFT, -1, 13).x + 7.0
			if int(a.get("anzahl", 0)) > 1:
				w += 6.0 + 20.0
			if a.has("lupe") and a["lupe"] != null:
				w += 3.0 + 30.0
			inn = maxf(inn, w)
		var kw := 6.0 + 9.0 + 6.0 + f.get_string_size(Tx.t(String(g.get("kopf", ""))), HORIZONTAL_ALIGNMENT_LEFT, -1, 13).x + 6.0
		if g.has("lv"):
			kw += 8.0 + f.get_string_size(Tx.t(String(g["lv"].get("text", ""))), HORIZONTAL_ALIGNMENT_LEFT, -1, 11).x + 12.0
		inn = maxf(inn, kw)
	var breite := clampf(inn, 176.0, 280.0 - 14.0) + 14.0
	var y := 5.0 + 2.0
	var zeilen: Array = []   # [Typ, Daten, y]
	var ersterkopf := true
	for g in gruppen:
		if String(g.get("kopf", "")) != "":
			if not ersterkopf:
				y += 6.0
			zeilen.append(["kopf", g, y])
			y += 27.0
			ersterkopf = false
		else:
			zeilen.append(["trenn", g, y + 6.0])
			y += 9.0
		var akt: Array = g.get("aktionen", [])
		if g.get("liste", false):
			for a in akt:
				if not a.get("haupt", false):
					y += 3.0
					zeilen.append(["ding", a, y])
					y += 30.0
			for a in akt:
				if a.get("haupt", false):
					y += 3.0
					zeilen.append(["haupt", a, y])
					y += 30.0
		else:
			for a in akt:
				y += 3.0
				zeilen.append(["knopf", a, y])
				y += 30.0
	var hoehe := y + 5.0 + 2.0
	# ── Platz: am Punkt, leicht darunter, im Bild halten ──
	var hud := Vector2(2000, 923)
	var inh := get_parent() as Control
	if inh and inh.get_parent() and inh.get_parent().get_parent():
		hud = (inh.get_parent().get_parent() as Control).size
	var px := float(daten.get("x", hud.x * 0.5))
	var py := float(daten.get("y", hud.y * 0.5))
	var mx := clampf(px - breite * 0.5, 6.0, hud.x - breite - 6.0)
	var my := (maxf(6.0, py - hoehe - 10.0)) if (py + 10.0 + hoehe > hud.y - 6.0) else (py + 10.0)
	FZier.lf_leeren(self, Vector2(mx, my), Vector2(breite, hoehe))
	_rect = Rect2(Vector2(mx, my), Vector2(breite, hoehe))
	mouse_filter = Control.MOUSE_FILTER_STOP
	# Schatten und Kasten
	for i in 4:
		var s := ColorRect.new()
		s.color = Color(0, 0, 0, 0.11)
		s.position = Vector2(-1.0 - i * 2.0, 2.0 + 8.0 - i * 2.0 - 2.0 + 2.0)
		s.size = Vector2(breite + 2.0 + i * 4.0, hoehe + i * 4.0)
		s.mouse_filter = Control.MOUSE_FILTER_IGNORE
		add_child(s)
	var ring := FZier.rund_tex(int(breite) + 2, int(hoehe) + 2, 10.0, Color("3a2a14"), func(_u: float, _v: float) -> Color: return Color(0, 0, 0, 0), 1.0, "am_ring_%d_%d" % [int(breite), int(hoehe)])
	var r_ring := FZier.bild(self, ring, Vector2(-1, -1))
	var kasten := FZier.rund_tex(int(breite), int(hoehe), 9.0, GOLD, FZier.gradient([Color("d8c39a"), Color("b89a6a")]), 2.0, "am_kasten_%d_%d" % [int(breite), int(hoehe)])
	FZier.bild(self, kasten, Vector2.ZERO)
	for z in zeilen:
		match String(z[0]):
			"kopf": _kopf(z[1], z[2], breite)
			"trenn": _trenn(z[2], breite)
			"knopf": _knopf(z[1], Rect2(7.0, z[2], breite - 14.0, 30.0), false)
			"haupt": _knopf(z[1], Rect2(7.0, z[2], breite - 14.0, 30.0), true)
			"ding":
				var a: Dictionary = z[1]
				if a.has("lupe") and a["lupe"] != null:
					_knopf(a, Rect2(7.0, z[2], breite - 14.0 - 33.0, 30.0), false)
					var l := {"text": "", "sym": "🔍", "tat": a["lupe"]}
					_knopf(l, Rect2(breite - 7.0 - 30.0, z[2], 30.0, 30.0), false)
				else:
					_knopf(a, Rect2(7.0, z[2], breite - 14.0, 30.0), false)

func _farbe(v, vorgabe: Color) -> Color:
	if v is Color:
		return v
	if v is String and v != "":
		return Color(v)
	return vorgabe

func _kopf(g: Dictionary, y: float, breite: float) -> void:
	var f := FZier.cinzel()
	var x := 7.0 + 6.0
	var fc := _farbe(g.get("farbe", null), FARBE["objekt"])
	var dot := FZier.rund_tex(11, 11, 5.5, Color(0, 0, 0, 0.4), func(_u: float, _v: float) -> Color: return fc, 1.0, "am_dot_%s" % fc.to_html())
	FZier.bild(self, dot, Vector2(x - 1.0, y + 3.0 + (19.0 - 9.0) * 0.5 - 2.0))
	x += 9.0 + 6.0
	var name := Tx.t(String(g.get("kopf", "")))
	FZier.text(self, name, Vector2(x, y + 3.0), f, 13, Color("3a2410"))
	x += f.get_string_size(name, HORIZONTAL_ALIGNMENT_LEFT, -1, 11 + 2).x + 6.0 + 2.0
	if g.has("lv"):
		var lt := Tx.t(String(g["lv"].get("text", "")))
		var lw := f.get_string_size(lt, HORIZONTAL_ALIGNMENT_LEFT, -1, 11).x + 12.0
		var bg := FZier.rund_tex(int(ceilf(lw)), 17, 5.0, Color("2a1c10"), func(_u: float, _v: float) -> Color: return Color("2a1c10"), 0.0, "am_lv_%d" % int(ceilf(lw)))
		FZier.bild(self, bg, Vector2(x, y + 3.0 + 1.0))
		FZier.text(self, lt, Vector2(x + 6.0, y + 3.0 + 1.0), f, 11, _farbe(g["lv"].get("farbe", null), Color("ffe7b0")))
	var l := ColorRect.new()
	l.color = Color(90.0 / 255, 60.0 / 255, 20.0 / 255, 0.4)
	l.position = Vector2(7.0, y + 26.0)
	l.size = Vector2(breite - 14.0, 1)
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(l)

func _trenn(y: float, breite: float) -> void:
	var l := ColorRect.new()
	l.color = Color(90.0 / 255, 60.0 / 255, 20.0 / 255, 0.4)
	l.position = Vector2(7.0 + 4.0, y)
	l.size = Vector2(breite - 14.0 - 8.0, 1)
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(l)

static func symbol_bild(sym: String) -> Texture2D:
	var teile: Array = []
	for c in sym:
		var cp := c.unicode_at(0)
		if cp != 0xFE0F:
			teile.append("%x" % cp)
	var pfad := "res://hud/bilder/am_sym_%s.png" % "-".join(teile)
	return load(pfad) if ResourceLoader.exists(pfad) else null

func _knopf(a: Dictionary, r: Rect2, haupt: bool) -> void:
	var f := FZier.cinzel()
	var host := Control.new()
	host.position = r.position
	host.size = r.size
	host.mouse_filter = Control.MOUSE_FILTER_STOP
	add_child(host)
	var w := int(r.size.x)
	var rand_n := Color("f0c860") if haupt else Color("4a3820")
	var fuell := FZier.gradient([Color("6a5022"), Color("3a2a10")]) if haupt else FZier.gradient([Color("3a3022"), Color("241c12")])
	var n_t := FZier.rund_tex(w, 30, 6.0, rand_n, fuell, 1.5 if haupt else 1.0, "am_k_%d_%s" % [w, haupt])
	var h_t := FZier.rund_tex(w, 30, 6.0, Color("f0d48a"), fuell, 1.0, "am_kh_%d_%s" % [w, haupt])
	var bild := FZier.bild(host, n_t, Vector2.ZERO)
	var farbe := _farbe(a.get("farbe", null), Color("ffe7b0") if haupt else TEXT)
	var tx := Tx.t(String(a.get("text", "")))
	var sym := symbol_bild(String(a.get("sym", "")))
	var sx := 7.0
	var tb := f.get_string_size(tx, HORIZONTAL_ALIGNMENT_LEFT, -1, 13).x
	if haupt:
		sx = (r.size.x - (18.0 + 8.0 + tb)) * 0.5
	elif tx == "":
		sx = (r.size.x - 18.0) * 0.5
	if sym:
		var t := TextureRect.new()
		t.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		t.stretch_mode = TextureRect.STRETCH_SCALE
		t.texture = sym
		t.position = Vector2(sx + 0.5, 6.5)
		t.size = Vector2(17, 17)
		t.mouse_filter = Control.MOUSE_FILTER_IGNORE
		host.add_child(t)
	if tx != "":
		FZier.text(host, tx, Vector2(sx + 18.0 + 8.0, 5.0 + 1.0), f, 13, farbe)
	if int(a.get("anzahl", 0)) > 1:
		var n := FZier.text(host, "×%d" % int(a["anzahl"]), Vector2(r.size.x - 7.0 - 30.0, 5.0 + 2.0), FZier.cormorant(), 12, Color("e9dcb8"), 30.0, HORIZONTAL_ALIGNMENT_RIGHT)
		n.size.x = 30.0
	host.mouse_entered.connect(func(): bild.texture = h_t)
	host.mouse_exited.connect(func(): bild.texture = n_t)
	var tat = a.get("tat", null)
	FZier.klickbar(host, func():
		_schliessen()
		if tat is Callable:
			(tat as Callable).call())

func _schliessen() -> void:
	if _zu:
		return
	_zu = true
	_merk = {}
	schliessen.emit()

func _input(e: InputEvent) -> void:
	if _zu:
		return
	if e is InputEventKey and e.pressed and (e as InputEventKey).keycode == KEY_ESCAPE:
		get_viewport().set_input_as_handled()
		_schliessen()
	elif e is InputEventMouseButton and e.pressed:
		var inh := get_parent() as Control
		var lf := inh.get_parent() as Control if inh else null
		if lf and not Rect2(lf.global_position, lf.size * lf.get_global_transform().get_scale()).has_point((e as InputEventMouseButton).global_position):
			_schliessen()

static func testdaten(art: String) -> Dictionary:
	var leer := Callable()
	return {"x": 1027.0, "y": 290.0, "gruppen": [
		{"kopf": "Jori", "farbe": FARBE["figur"], "aktionen": [{"text": "Sprechen", "sym": "💬", "tat": leer}, {"text": "Untersuchen", "sym": "🔍", "tat": leer}]},
		{"kopf": "Wolf", "farbe": FARBE["gegner"], "lv": {"text": "Level 4", "farbe": "#ff9a8a"}, "aktionen": [{"text": "Angreifen", "sym": "⚔️", "tat": leer, "farbe": "#ff9a8a"}, {"text": "Untersuchen", "sym": "🔍", "tat": leer}]},
		{"kopf": "Am Boden", "farbe": FARBE["ding"], "liste": true, "aktionen": [
			{"text": "Eisenschwert aufheben", "sym": "✋", "tat": leer, "lupe": leer},
			{"text": "Heiltrank aufheben", "sym": "✋", "tat": leer, "lupe": leer},
			{"text": "Alles aufheben", "sym": "✋", "tat": leer, "haupt": true}]}]}
