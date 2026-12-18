extends RFenster
## Skills im Theme-Look (Original rahmen.ts tabZeichnen „skills“, index.html .sraster/.skachel/.sfuss): Titel „Skills“, 3 Spalten Kacheln
## (Symbol links, Level rechts, XP-Schiene unten; zuerst die Kampf-Skills, dann die Berufe), unten „Gesamtlevel“ bzw. – nach Antippen eines Skills –
## Name + Level, XP-Balken und „x / y XP bis Level n“. Nur Theme (hud/riftmere.tres). Liest Spielzustand (held.skills / held.berufe = XP), keine Aktion.
## Besitzer: HUD.
static func themed() -> bool: return true
static func titel() -> String: return "Skills"
const C := 3.0
static var KW := Werte.zahl("fenster.skills.kw", 48.6)        ## Kachel in CSS-Punkten
static var KH := Werte.zahl("fenster.skills.kh", 28.6)
static var GAP := Vector2(Werte.zahl("fenster.skills.gap_x", 3.5), Werte.zahl("fenster.skills.gap_y", 3.6))
var _wahl := ""
var _wurzel: Control

func _init() -> void:
	elem = Vector2(Werte.zahl("fenster.skills.elem_b", 177.0), Werte.zahl("fenster.skills.elem_h", 232.5))

func _inhalt_bauen() -> void:
	var t := Label.new()
	t.theme_type_variation = "FensterTitel"
	t.text = Tx.t("Skills")
	t.position = Vector2(12.4, 10.9) * C
	t.mouse_filter = Control.MOUSE_FILTER_IGNORE
	inhalt.add_child(t)
	var zl := Panel.new()
	zl.theme_type_variation = "Zierlinie"
	zl.position = Vector2(12.4 * C, 28.9 * C)
	zl.size = Vector2(152.8 * C, 4.0)
	zl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	inhalt.add_child(zl)
	var ra := Control.new()
	ra.position = Vector2(88.8 * C - 12.0, 28.9 * C - 10.0)
	ra.size = Vector2(24, 24)
	ra.mouse_filter = Control.MOUSE_FILTER_IGNORE
	ra.draw.connect(func():
		ra.draw_colored_polygon(PackedVector2Array([Vector2(12, 0), Vector2(24, 12), Vector2(12, 24), Vector2(0, 12)]), Color("1c120a"))
		ra.draw_colored_polygon(PackedVector2Array([Vector2(12, 4), Vector2(20, 12), Vector2(12, 20), Vector2(4, 12)]), Riftmere.farbe("messing")))
	inhalt.add_child(ra)
	if Spielzustand.has_signal("held_geaendert"):
		Spielzustand.held_geaendert.connect(_zeichnen)
	_zeichnen()

static func _name(k: String) -> String:
	return GhBau.SKILL_NAME[k] if GhBau.SKILLS.has(k) else GhBau.BERUF_NAME[k]

func _zeichnen() -> void:
	if _wurzel and is_instance_valid(_wurzel):
		_wurzel.queue_free()
	_wurzel = Control.new()
	_wurzel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	inhalt.add_child(_wurzel)
	# Kachelraster scrollt (Original: .sraster, der Fuß bleibt stehen): Ausschnitt bis 181 CSS-Punkte, Rand für die Schatten der Felder
	var sc := ScrollContainer.new()
	sc.position = Vector2(12.4 * C - RAND, 35.9 * C - RAND)
	sc.size = Vector2(152.8 * C + 2.0 * RAND, (181.0 - 35.9) * C + 2.0 * RAND)
	sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	sc.vertical_scroll_mode = ScrollContainer.SCROLL_MODE_SHOW_NEVER
	sc.mouse_filter = Control.MOUSE_FILTER_PASS
	_wurzel.add_child(sc)
	var raster := Control.new()
	raster.custom_minimum_size = Vector2(sc.size.x, 5.0 * (KH + GAP.y) * C + 2.0 * RAND)
	raster.mouse_filter = Control.MOUSE_FILTER_PASS
	sc.add_child(raster)
	var x := GhBau.skill_xp()
	var be := GhBau.berufe_xp()
	var alle: Array = []
	for k in GhBau.SKILLS:
		alle.append(k)
	for k in GhBau.BERUFE:
		alle.append(k)
	var summe := 0
	var kacheln: Array = []       # [Rect2, Skill, Level, Stand] für die Treffer-Suche
	for i in alle.size():
		var k: String = alle[i]
		var kampf: bool = GhBau.SKILLS.has(k)
		var st := GhBau.skill_stand(float(x.get(k, 0)) if kampf else float(be.get(k, 0)), k if kampf else "")
		summe += int(st.L)
		var pos := Vector2((i % 3) * (KW + GAP.x), (i / 3) * (KH + GAP.y))
		var f := Button.new()
		f.theme_type_variation = "Ifeld"
		f.focus_mode = Control.FOCUS_NONE
		var r := mit_rand(Rect2(pos * C, Vector2(KW, KH) * C))
		r.position += Vector2(RAND, RAND)
		f.position = r.position
		f.size = r.size
		f.tooltip_text = "%s: %s" % [Tx.t(_name(k)), Tx.t("Level {1}", [st.L])]
		raster.add_child(f)
		kacheln.append([Rect2(f.position, f.size), k, int(st.L), st])
		var b := TextureRect.new()
		b.texture = GhBau.zeichen(k)
		b.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		b.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		b.size = Vector2(23.0, 23.0) * C
		b.position = Vector2(RAND, RAND) + Vector2(4.4, 2.8) * C
		b.mouse_filter = Control.MOUSE_FILTER_IGNORE
		f.add_child(b)
		var z := Label.new()
		z.theme_type_variation = "SkillZahl"
		z.text = str(int(st.L))
		z.position = Vector2(RAND, RAND) + Vector2(27.5, 0.0) * C
		z.size = Vector2(19.0 * C, 26.0 * C)
		z.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		z.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		z.mouse_filter = Control.MOUSE_FILTER_IGNORE
		f.add_child(z)
		var sch := Panel.new()
		sch.theme_type_variation = "XpSchiene"
		sch.position = Vector2(RAND, RAND) + Vector2(4.2, 24.6) * C
		sch.size = Vector2(40.1 * C, 6.3)
		sch.mouse_filter = Control.MOUSE_FILTER_IGNORE
		f.add_child(sch)
		var fu := Panel.new()
		fu.theme_type_variation = "XpFuell"
		fu.size = Vector2(maxf(0.0, sch.size.x * float(st.anteil) / 100.0), sch.size.y)
		fu.mouse_filter = Control.MOUSE_FILTER_IGNORE
		sch.add_child(fu)
	RTafel.ohne_faenger(raster)
	RTafel.tippen(raster, func(pos: Vector2):      # Tippen = XP anzeigen, Halten/Rechtsklick = Menü (Skillbuch); Wischen scrollt das Raster
		for t in kacheln:
			if (t[0] as Rect2).has_point(pos):
				return t
		return null,
		func(t): _wahl = "" if _wahl == String(t[1]) else String(t[1]); _zeichnen(),
		func(t): _menue(String(t[1]), int(t[2]), t[3]))
	_fuss_bauen(summe)

## unten: feine Linie, dann „Gesamtlevel n“ + Hinweis – oder nach Antippen Name + Level, XP-Balken, „x / y XP bis Level n“
func _fuss_bauen(summe: int) -> void:
	var ln := Control.new()
	ln.position = Vector2(12.4, 185.0) * C
	ln.size = Vector2(152.8 * C, 3.0)
	ln.mouse_filter = Control.MOUSE_FILTER_IGNORE
	ln.draw.connect(func():
		var n := 40
		for i in n:
			var a := 1.0 - absf((i + 0.5) / n * 2.0 - 1.0)
			ln.draw_rect(Rect2(Vector2(i * ln.size.x / n, 0), Vector2(ln.size.x / n + 1.0, 3)), Color(0.541, 0.416, 0.227, clampf(a * 1.6, 0.0, 1.0))))
	_wurzel.add_child(ln)
	var x0 := 15.2 * C
	if _wahl == "":
		_text("FussText", Tx.t("Gesamtlevel {1}", [summe]), Vector2(x0, 189.5 * C))
		_text("FussHinweis", Tx.t("Antippen zeigt die XP eines Skills"), Vector2(x0, 204.5 * C))
		return
	var kampf: bool = GhBau.SKILLS.has(_wahl)
	var xp := float(GhBau.skill_xp().get(_wahl, 0)) if kampf else float(GhBau.berufe_xp().get(_wahl, 0))
	var st := GhBau.skill_stand(xp, _wahl if kampf else "")
	var kopf := _text("FussText", "%s %d" % [Tx.t(_name(_wahl)), st.L], Vector2(x0, 189.5 * C))
	var bx := x0 + kopf.get_minimum_size().x + 30.0
	var bar := Panel.new()
	bar.theme_type_variation = "FussBalken"
	bar.position = Vector2(bx, 191.5 * C)
	bar.size = Vector2(165.2 * C - bx, 8.0 * C)
	bar.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_wurzel.add_child(bar)
	var fu := Panel.new()
	fu.theme_type_variation = "FussFuell"
	fu.position = Vector2(3, 3)
	fu.size = Vector2(maxf(0.0, (bar.size.x - 6.0) * float(st.anteil) / 100.0), bar.size.y - 6.0)
	fu.mouse_filter = Control.MOUSE_FILTER_IGNORE
	bar.add_child(fu)
	var txt := Tx.t("{1} / {2} XP bis Level {3}", [st.im, st.bis, int(st.L) + 1]) if int(st.L) < GhBau.SKILL_MAX else Tx.t("höchstes Level")
	var h := _text("FussHinweis", txt, Vector2(x0, 204.5 * C))
	h.size = Vector2(165.2 * C - x0, h.get_minimum_size().y)
	h.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT

func _text(v: String, text: String, pos: Vector2) -> Label:
	var l := Label.new()
	l.theme_type_variation = v
	l.text = text
	l.position = pos
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_wurzel.add_child(l)
	return l

## Menü am Skill: „Skillbuch öffnen“ (Original: aktionsMenue(px, py, [{kopf: Skillname, lv: Level, aktionen: [Skillbuch öffnen 📖]}]))
func _menue(k: String, level: int, st: Dictionary) -> void:
	var h := Bhl.hud_von(self)
	if h == null or not h.has_method("fenster_oeffnen"):
		return
	var p: Vector2 = h.get_local_mouse_position()
	var daten := {
		"name": Tx.t(_name(k)), "zeichen": GhBau.zeichen(k), "level": level, "im": int(st.im), "bis": int(st.bis), "anteil": float(st.anteil),
		"reiter": SkillbuchDaten.reiter(k), "text": SkillbuchDaten.info(k)}
	h.fenster_oeffnen("aktionsmenue", "aktionsmenue", {"x": p.x, "y": p.y, "gruppen": [{"kopf": Tx.t(_name(k)), "farbe": "#ffd86a", "lv": {"text": Tx.t("Level {1}", [level]), "farbe": "#ffe7b0"},
		"aktionen": [{"text": Tx.t("Skillbuch öffnen"), "sym": "📖", "tat": func(): h.fenster_oeffnen("skillbuch", "skillbuch", daten), "haupt": false}]}]})
