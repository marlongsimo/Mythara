extends SceneTree
## Baut das zentrale HUD-Theme res://hud/riftmere.tres aus den Bildern in hud/theme/ (gebacken aus dem Original, siehe theme/LIESMICH.md).
## Aufruf: godot --headless --path godot -s res://hud/theme/bauen.gd   – danach hud/riftmere.tres einchecken.
## Alle Fenster und das HUD nutzen NUR dieses Theme (theme_type_variation) – keine Einzel-Stile in den Fenstern.

const D := "res://hud/theme/"

func tex(n: String) -> Texture2D:
	return load(D + n + ".png")

## 9-Slice-Rahmen aus einem gebackenen Bild; Ränder in Bildpunkten des Bildes (dreifache Auflösung der CSS-Punkte)
func box(n: String, l: int, o: int, r: int, u: int, kachel := true) -> StyleBoxTexture:
	var b := StyleBoxTexture.new()
	b.texture = tex(n)
	b.texture_margin_left = l
	b.texture_margin_top = o
	b.texture_margin_right = r
	b.texture_margin_bottom = u
	if kachel:
		b.axis_stretch_horizontal = StyleBoxTexture.AXIS_STRETCH_MODE_TILE_FIT
		b.axis_stretch_vertical = StyleBoxTexture.AXIS_STRETCH_MODE_TILE_FIT
	return b

func getoent(b: StyleBoxTexture, f: float) -> StyleBoxTexture:
	var c: StyleBoxTexture = b.duplicate()
	c.modulate_color = Color(f, f, f, 1.0)
	return c

func knopf(t: Theme, name: String, b: StyleBoxTexture, inhalt: Vector4 = Vector4(18, 9, 18, 9)) -> void:
	t.set_type_variation(name, "Button")
	b.content_margin_left = inhalt.x
	b.content_margin_top = inhalt.y
	b.content_margin_right = inhalt.z
	b.content_margin_bottom = inhalt.w
	t.set_stylebox("normal", name, b)
	t.set_stylebox("hover", name, getoent(b, 1.18))
	t.set_stylebox("pressed", name, getoent(b, 0.78))
	t.set_stylebox("disabled", name, getoent(b, 0.55))
	t.set_stylebox("focus", name, StyleBoxEmpty.new())

func _initialize() -> void:
	var t := Theme.new()
	# ── Schriften und Farben (Original: Inter für Text, Cinzel für Titel/Reiter; Farben aus index.html body.leder) ──
	var inter: Font = load("res://hud/schrift/inter-latin-400-normal.woff2")
	var inter_fett: Font = load("res://hud/schrift/inter-latin-600-normal.woff2")
	var cinzel: Font = load("res://hud/schrift/cinzel-latin-600-normal.woff2")
	t.default_font = inter
	t.default_font_size = 30   # Einheit = Bildpunkt (3 × CSS-Punkt): 14 CSS vor Zoom × 0,704 × 3 ≈ 30
	t.set_font("font", "Label", inter)
	t.set_font("font", "Button", inter)
	t.set_font("font", "LineEdit", inter)
	t.set_font("normal_font", "RichTextLabel", inter)
	t.set_font("bold_font", "RichTextLabel", inter_fett)
	t.set_color("font_color", "Label", Color("fbf1d8"))
	t.set_color("font_color", "Button", Color("f3e1b8"))
	t.set_color("font_hover_color", "Button", Color("fff3c8"))
	t.set_color("font_pressed_color", "Button", Color("fff3c8"))
	t.set_color("font_disabled_color", "Button", Color(0.953, 0.882, 0.722, 0.5))
	t.set_color("font_color", "LineEdit", Color("f3e1b8"))
	t.set_color("font_placeholder_color", "LineEdit", Color(0.953, 0.882, 0.722, 0.55))
	t.set_color("caret_color", "LineEdit", Color("f3e1b8"))
	t.set_color("default_color", "RichTextLabel", Color("fbf1d8"))
	# Schrift-Varianten als Label-Typen
	t.set_type_variation("Titel", "Label")        # Cinzel, Fenstertitel
	t.set_font("font", "Titel", cinzel)
	t.set_font_size("font_size", "Titel", 38)
	t.set_color("font_color", "Titel", Color("f6e2b0"))
	t.set_type_variation("Zaehlertext", "Label")  # Cinzel klein, Zähler im Fensterkopf
	t.set_font("font", "Zaehlertext", cinzel)
	t.set_font_size("font_size", "Zaehlertext", 27)
	t.set_color("font_color", "Zaehlertext", Color(0.88, 0.80, 0.62, 0.75))
	t.set_type_variation("Gedaempft", "Label")
	t.set_color("font_color", "Gedaempft", Color("b9a57c"))
	# Farben (Seltenheit, Werte) zentral als Theme-Farben des Typs „Hud“
	var farben := {"gold": "f0d48a", "gold_dunkel": "b08a3c", "rand": "1c120a", "messing": "c9a24a", "leben": "e8503c", "ausdauer": "f4c850",
		"text": "fbf1d8", "gedaempft": "b9a57c", "fehler": "ff8f7a", "gruen": "7fe08a", "gewoehnlich": "b8a98a", "ungewoehnlich": "5fcf6a",
		"selten": "5f95e8", "episch": "a070e8", "legendaer": "f0a030"}
	for k in farben:
		t.set_color(k, "Hud", Color(farben[k]))
	# Konstanten (Einheit überall: Bildpunkt = 1/3 CSS-Punkt auf dem Handy; Fenster liegen in einem Container mit Maßstab Riftmere.PX)
	t.set_constant("uz_promille", "Hud", 704)
	t.set_constant("fenster_schatten_css", "Hud", 14)
	t.set_constant("ifeld_breite", "Hud", 106)    # Bildpunkte (3 × CSS: 35,5 × 29,9, Abstand 3,5)
	t.set_constant("ifeld_hoehe", "Hud", 90)
	t.set_constant("ifeld_abstand", "Hud", 11)
	# ── Rahmen und Fenster (9-Slice; Bildpunkte = 3 × CSS-Punkte) ──
	t.set_type_variation("Fenster", "Panel")
	t.set_stylebox("panel", "Fenster", box("fenster_rahmen", 90, 90, 90, 90))
	t.set_type_variation("ChatRahmen", "Panel")
	t.set_stylebox("panel", "ChatRahmen", box("chat_rahmen", 70, 70, 70, 70))
	t.set_type_variation("ChatListe", "Panel")
	t.set_stylebox("panel", "ChatListe", box("liste", 24, 24, 24, 24, false))
	t.set_type_variation("Saeule", "Panel")
	t.set_stylebox("panel", "Saeule", box("saeule", 60, 60, 60, 60))
	t.set_type_variation("Kampfart", "Panel")
	t.set_stylebox("panel", "Kampfart", box("kampfart", 36, 36, 36, 36, false))
	t.set_type_variation("Zaehler", "Panel")
	t.set_stylebox("panel", "Zaehler", box("kopfzaehler", 30, 30, 30, 30, false))
	# ── Knöpfe in allen Zuständen (normal/hover/pressed/disabled) ──
	knopf(t, "Ifeld", box("ifeld", 33, 33, 33, 33, false), Vector4(6, 6, 6, 6))
	knopf(t, "Schliessen", box("tzu", 30, 30, 30, 30, false), Vector4(6, 6, 6, 6))
	t.set_font("font", "Schliessen", load("res://hud/schrift/inter-latin-600-normal.woff2"))
	t.set_color("font_color", "Schliessen", Color("ffeedd"))
	knopf(t, "Reiter", box("reiter", 30, 30, 30, 12, false), Vector4(6, 6, 6, 6))
	t.set_font("font", "Reiter", cinzel)
	t.set_font_size("font_size", "Reiter", 28)
	knopf(t, "ReiterAn", box("reiter_an", 30, 30, 30, 12, false), Vector4(6, 6, 6, 6))
	t.set_font("font", "ReiterAn", cinzel)
	t.set_font_size("font_size", "ReiterAn", 28)
	t.set_color("font_color", "ReiterAn", Color("fff3c8"))
	knopf(t, "EingabeKnopf", box("eingabe_knopf", 24, 24, 24, 24, false), Vector4(12, 6, 12, 6))
	# Umschalter (Original .tfallen / .info im Fensterkopf: 30 px, Radius 7, Rand 2 px #e0b252, Grund #1a140d; „an“ = rotes Leuchten)
	t.set_type_variation("Umschalter", "Button")
	var us := StyleBoxFlat.new()
	us.bg_color = Color("1a140d")
	us.border_color = Color("e0b252")
	us.set_border_width_all(6)
	us.set_corner_radius_all(21)
	t.set_stylebox("normal", "Umschalter", us)
	var uh: StyleBoxFlat = us.duplicate()
	uh.bg_color = Color("2a2016")
	t.set_stylebox("hover", "Umschalter", uh)
	var ua: StyleBoxFlat = us.duplicate()
	ua.bg_color = Color("8a2a1a")
	ua.border_color = Color("ff7a5a")
	ua.shadow_color = Color(1.0, 0.43, 0.27, 0.8)
	ua.shadow_size = 18
	t.set_stylebox("pressed", "Umschalter", ua)
	t.set_stylebox("hover_pressed", "Umschalter", ua)
	t.set_stylebox("focus", "Umschalter", StyleBoxEmpty.new())
	# Zahl im Kopf des Rucksacks (.seitentab.tab-rucksack .kopf small: Cinzel 700, #ffe7b0)
	t.set_type_variation("KopfZahl", "Label")
	t.set_font("font", "KopfZahl", cinzel)
	t.set_font_size("font_size", "KopfZahl", 28)
	t.set_color("font_color", "KopfZahl", Color("ffe7b0"))
	# Menge (Stückzahl im Item-Feld): Inter fett, helles Gold, schwarzer Rand
	t.set_type_variation("Menge", "Label")
	t.set_font("font", "Menge", inter_fett)
	t.set_font_size("font_size", "Menge", 24)
	t.set_color("font_color", "Menge", Color("fff3c8"))
	t.set_color("font_outline_color", "Menge", Color(0, 0, 0, 0.9))
	t.set_constant("outline_size", "Menge", 6)
	# ── Aktionsmenü (Original .ez-aktionen: Pergamentkasten, dunkle Zeilen mit Cinzel; „alles“ = goldene Hauptzeile) ──
	t.set_type_variation("MenueRahmen", "Panel")
	t.set_stylebox("panel", "MenueRahmen", box("menue_rahmen", 75, 75, 75, 75, false))
	knopf(t, "MenueKnopf", box("menue_knopf", 30, 30, 30, 30, false), Vector4(99, 6, 12, 6))   # Text beginnt nach dem Symbol (33 CSS-Punkte)
	t.set_font("font", "MenueKnopf", cinzel)
	t.set_font_size("font_size", "MenueKnopf", 39)   # Menü ist nicht gezoomt: 13 CSS-Punkte × 3
	t.set_color("font_color", "MenueKnopf", Color("f3e3b5"))
	t.set_constant("h_separation", "MenueKnopf", 24)
	t.set_type_variation("MenueHaupt", "Button")
	var mh := StyleBoxFlat.new()
	mh.bg_color = Color("4e3b18")
	mh.border_color = Color("f0c860")
	mh.set_border_width_all(5)
	mh.set_corner_radius_all(18)
	mh.shadow_color = Color(0.94, 0.78, 0.38, 0.45)
	mh.shadow_size = 12
	t.set_stylebox("normal", "MenueHaupt", mh)
	var mhh: StyleBoxFlat = mh.duplicate()
	mhh.bg_color = Color("6a5022")
	t.set_stylebox("hover", "MenueHaupt", mhh)
	t.set_stylebox("pressed", "MenueHaupt", mhh)
	t.set_stylebox("focus", "MenueHaupt", StyleBoxEmpty.new())
	t.set_font("font", "MenueHaupt", cinzel)
	t.set_font_size("font_size", "MenueHaupt", 39)
	t.set_color("font_color", "MenueHaupt", Color("ffe7b0"))
	t.set_type_variation("MenueKopf", "Label")
	t.set_font("font", "MenueKopf", cinzel)
	t.set_font_size("font_size", "MenueKopf", 39)
	t.set_color("font_color", "MenueKopf", Color("3a2410"))
	t.set_type_variation("MenueLv", "Label")
	t.set_font("font", "MenueLv", cinzel)
	t.set_font_size("font_size", "MenueLv", 34)
	t.set_type_variation("MenueLvGrund", "Panel")
	var lg := StyleBoxFlat.new()
	lg.bg_color = Color("2a1c10")
	lg.set_corner_radius_all(15)
	t.set_stylebox("panel", "MenueLvGrund", lg)
	t.set_type_variation("MenueTrenn", "Panel")
	var tr := StyleBoxFlat.new()
	tr.bg_color = Color(90.0 / 255.0, 60.0 / 255.0, 20.0 / 255.0, 0.4)
	t.set_stylebox("panel", "MenueTrenn", tr)
	t.set_type_variation("MenueMenge", "Label")
	t.set_font("font", "MenueMenge", load("res://hud/schrift/inter-latin-400-normal.woff2"))
	t.set_font_size("font_size", "MenueMenge", 36)
	t.set_color("font_color", "MenueMenge", Color("e9dcb8"))
	# ── Tätigkeitsanzeige (Original #ez-tat: Pille, Cinzel 600 15 px, #ffe08a, Grund rgba(20,14,8,.72), Rand rgba(255,216,106,.45)) ──
	t.set_type_variation("TatPille", "Panel")
	var tp := StyleBoxFlat.new()
	tp.bg_color = Color(20.0 / 255.0, 14.0 / 255.0, 8.0 / 255.0, 0.72)
	tp.border_color = Color(1.0, 216.0 / 255.0, 106.0 / 255.0, 0.45)
	tp.set_border_width_all(3)
	tp.set_corner_radius_all(42)
	t.set_stylebox("panel", "TatPille", tp)
	t.set_type_variation("TatText", "Label")
	t.set_font("font", "TatText", cinzel)
	t.set_font_size("font_size", "TatText", 45)
	t.set_color("font_color", "TatText", Color("ffe08a"))
	t.set_color("font_shadow_color", "TatText", Color.BLACK)
	t.set_constant("shadow_offset_y", "TatText", 3)
	# ── Kampfstil und Ausrüstung (aus .tab-stil gebacken: abgeschrägte Stilfelder, Spezialangriff, Schalter „Autoangriff“) ──
	knopf(t, "StilFeld", box("stil_feld", 36, 36, 36, 36, false), Vector4(6, 6, 6, 6))
	knopf(t, "StilFeldAn", box("stil_feld_an", 36, 36, 36, 36, false), Vector4(6, 6, 6, 6))
	t.set_type_variation("Spezial", "Panel")
	t.set_stylebox("panel", "Spezial", box("spezial", 36, 36, 36, 36, false))
	t.set_type_variation("Sbalken", "Panel")
	t.set_stylebox("panel", "Sbalken", box("sbalken", 21, 21, 21, 21, false))
	t.set_type_variation("SwaffeRahmen", "Panel")
	t.set_stylebox("panel", "SwaffeRahmen", box("swaffe", 30, 30, 30, 30, false))
	t.set_type_variation("Kipp", "Button")   # Umschalter „Autoangriff“: aus = Bild kipp_aus, an (gedrückt) = kipp
	var kb := box("kipp_aus", 36, 36, 36, 36, false)
	t.set_stylebox("normal", "Kipp", kb)
	t.set_stylebox("hover", "Kipp", getoent(kb, 1.12))
	var ka := box("kipp", 36, 36, 36, 36, false)
	t.set_stylebox("pressed", "Kipp", ka)
	t.set_stylebox("hover_pressed", "Kipp", getoent(ka, 1.12))
	t.set_stylebox("focus", "Kipp", StyleBoxEmpty.new())
	var serif: Font = load("res://hud/schrift/cormorant-garamond-latin-600-normal.woff2")
	for v in [["KampfLevelText", cinzel, 30, "cdb98a"], ["KampfLevelZahl", cinzel, 72, "ffd896"], ["WaffenName", cinzel, 38, "f6e2b0"], ["WaffenArt", serif, 30, "cdb98a"],
			["StilName", cinzel, 27.5, "e9d6a8"], ["StilNameAn", cinzel, 27.5, "ffe9a8"], ["SpezialText", cinzel, 26, "8a7a5f"], ["KippText", cinzel, 33, "ffe7b0"], ["SpezialZahl", inter, 25, "8a7a5f"]]:
		t.set_type_variation(v[0], "Label")
		t.set_font("font", v[0], v[1])
		t.set_font_size("font_size", v[0], v[2])
		t.set_color("font_color", v[0], Color(v[3]))
	# Zierlinie unter dem Kopf (Original .zier: feine Linie mit Raute in der Mitte)
	t.set_type_variation("Zierlinie", "Panel")
	var zl := StyleBoxFlat.new()
	zl.bg_color = Color(0.69, 0.54, 0.24, 0.9)
	t.set_stylebox("panel", "Zierlinie", zl)
	# ── Skills (aus .tab-skills: Kacheln = Item-Feld „Ifeld“, XP-Schiene, Fuß mit Gesamtlevel) ──
	for v in [["FensterTitel", cinzel, 38, "f6e2b0"], ["FussText", cinzel, 30, "ffe7b0"], ["FussHinweis", serif, 30, "cdb98a"]]:
		t.set_type_variation(v[0], "Label")
		t.set_font("font", v[0], v[1])
		t.set_font_size("font_size", v[0], v[2])
		t.set_color("font_color", v[0], Color(v[3]))
	t.set_type_variation("SkillZahl", "Label")
	t.set_font("font", "SkillZahl", inter_fett)
	t.set_font_size("font_size", "SkillZahl", 48)
	t.set_color("font_color", "SkillZahl", Color("fff3cf"))
	t.set_color("font_outline_color", "SkillZahl", Color(0, 0, 0, 0.9))
	t.set_constant("outline_size", "SkillZahl", 6)
	for v in [["XpSchiene", "3a2e1c", 6, 0], ["XpFuell", "e9b949", 6, 0], ["FussBalken", "1a140d", 12, 3], ["FussFuell", "e0b870", 9, 0]]:
		t.set_type_variation(v[0], "Panel")
		var fb := StyleBoxFlat.new()
		fb.bg_color = Color(v[1])
		fb.set_corner_radius_all(v[2])
		if v[3] > 0:
			fb.border_color = Color("5a4528")
			fb.set_border_width_all(v[3])
		t.set_stylebox("panel", v[0], fb)
	# ── Chat (Original .ez-chat, body.leder): eingeklappt = nur die Reiterzeile; Klappknopf, Kanalwahl, Nachrichtentext ──
	t.set_type_variation("ChatRahmenZu", "Panel")
	t.set_stylebox("panel", "ChatRahmenZu", box("chat_rahmen_zu", 60, 60, 60, 60))
	knopf(t, "ReiterKlapp", box("reiter_klapp", 30, 30, 30, 12, false), Vector4(2, 2, 2, 2))
	t.set_font("font", "ReiterKlapp", cinzel)
	t.set_font_size("font_size", "ReiterKlapp", 28)
	knopf(t, "EingabeSelect", box("eingabe_select", 24, 24, 24, 24, false), Vector4(18, 6, 12, 6))
	t.set_font("font", "EingabeSelect", inter)
	t.set_font_size("font_size", "EingabeSelect", 26)
	t.set_color("font_color", "EingabeSelect", Color("f3e1b8"))
	t.set_icon("arrow", "EingabeSelect", ImageTexture.create_from_image(Image.create(1, 1, false, Image.FORMAT_RGBA8)))   # Pfeil zeichnet der Chat selbst (⌃⌄)
	t.set_constant("arrow_margin", "EingabeSelect", 0)
	t.set_type_variation("ChatText", "RichTextLabel")
	t.set_font("normal_font", "ChatText", inter)
	t.set_font("bold_font", "ChatText", inter_fett)
	t.set_font_size("normal_font_size", "ChatText", 30)
	t.set_font_size("bold_font_size", "ChatText", 30)
	t.set_color("default_color", "ChatText", Color("fbf1d8"))
	t.set_color("font_shadow_color", "ChatText", Color(0, 0, 0, 0.9))
	t.set_constant("shadow_offset_x", "ChatText", 0)
	t.set_constant("shadow_offset_y", "ChatText", 3)
	t.set_constant("shadow_outline_size", "ChatText", 3)
	# Ausklappliste der Kanalwahl (PopupMenu): dunkles Feld mit Goldrand wie die Eingabefelder
	var pm := StyleBoxFlat.new()
	pm.bg_color = Color("1c1008")
	pm.border_color = Color("6a5232")
	pm.set_border_width_all(4)
	pm.set_corner_radius_all(18)
	t.set_stylebox("panel", "PopupMenu", pm)
	var ph := StyleBoxFlat.new()
	ph.bg_color = Color("4a2f18")
	ph.set_corner_radius_all(12)
	t.set_stylebox("hover", "PopupMenu", ph)
	t.set_font("font", "PopupMenu", inter)
	t.set_font_size("font_size", "PopupMenu", 30)
	t.set_color("font_color", "PopupMenu", Color("f3e1b8"))
	t.set_color("font_hover_color", "PopupMenu", Color("fff3c8"))
	# ── Gespräch (#ez-gespraech): Kasten, Schließen, Bildrahmen, Antwortzeilen ──
	t.set_type_variation("DlgKasten", "Panel")
	t.set_stylebox("panel", "DlgKasten", box("dlg_kasten", 90, 90, 90, 90, false))
	knopf(t, "DlgZu", box("dlg_zu", 30, 30, 30, 30, false), Vector4(2, 2, 2, 2))
	t.set_font("font", "DlgZu", inter_fett)
	t.set_font_size("font_size", "DlgZu", 30)
	t.set_color("font_color", "DlgZu", Color("e9cf8e"))
	t.set_type_variation("DlgBild", "Panel")
	t.set_stylebox("panel", "DlgBild", box("dlg_bildrahmen", 60, 60, 60, 60, false))
	knopf(t, "DlgAntwort", box("dlg_antwort", 36, 36, 36, 36, false), Vector4(2, 2, 2, 2))
	t.set_type_variation("DlgAntwortHover", "Button")      # hell: Original :hover = goldener Grund
	var dah := getoent(box("dlg_antwort", 36, 36, 36, 36, false), 1.0)
	dah.modulate_color = Color(1.9, 1.55, 0.8, 1.0)
	for st in ["normal", "hover", "pressed", "disabled"]:
		t.set_stylebox(st, "DlgAntwortHover", dah)
	t.set_stylebox("focus", "DlgAntwortHover", StyleBoxEmpty.new())
	# ── Bank (aus „#ez-konto .tafel.bank“: Tafel, Raster, Felder mit Seltenheitsrand, Reiter, Mengen, Platzhalter; Bildpunkte = 3 × CSS-Punkt) ──
	t.set_type_variation("BankRahmen", "Panel")
	t.set_stylebox("panel", "BankRahmen", box("bank_rahmen", 110, 110, 110, 110))
	t.set_type_variation("BankRaster", "Panel")
	t.set_stylebox("panel", "BankRaster", box("bank_raster", 24, 24, 24, 24, false))
	for v in [["BankFach", "bank_fach"], ["BankFachSelten", "bank_fach_selten"], ["BankFachEpisch", "bank_fach_episch"], ["BankFachLegendaer", "bank_fach_legendaer"],
			["BankFachMythisch", "bank_fach_mythisch"], ["BankFachLeer", "bank_fach_leer"], ["BankFachPlatz", "bank_fach_platz"]]:
		knopf(t, v[0], box(v[1], 33, 33, 33, 33, false), Vector4(0, 0, 0, 0))
	for v in [["BankBreit", "bank_breit", "e9cf8e"], ["BankBreitAn", "bank_breit_an", "fff3cf"], ["BankBreitNeu", "bank_breit_neu", "9a8458"],
			["BankMenge", "bank_menge", "e9cf8e"], ["BankMengeAn", "bank_menge_an", "fff3cf"]]:
		knopf(t, v[0], box(v[1], 30, 30, 30, 30, false), Vector4(6, 0, 6, 0))
		t.set_font("font", v[0], inter_fett)
		t.set_font_size("font_size", v[0], 27 if v[0].begins_with("BankMenge") else 36)
		t.set_color("font_color", v[0], Color(v[2]))
		t.set_color("font_hover_color", v[0], Color(v[2]))
		t.set_color("font_pressed_color", v[0], Color(v[2]))
	for v in [["BankSuche", "bank_suche"], ["BankPlatzh", "bank_platzh"], ["BankPlatzhAn", "bank_platzh_an"], ["BankSchein", "bank_schein"], ["BankAlles", "bank_alles"]]:
		knopf(t, v[0], box(v[1], 27, 27, 27, 27, false), Vector4(0, 0, 0, 0))
	knopf(t, "BankZu", box("bank_schliessen", 30, 30, 30, 30, false), Vector4(2, 2, 2, 2))
	t.set_font("font", "BankZu", inter_fett)
	t.set_font_size("font_size", "BankZu", 30)
	t.set_color("font_color", "BankZu", Color("ffeedd"))
	for v in [["BankTitel", cinzel, 33, "f6e2b0"], ["BankZahl", inter_fett, 26, "d8c59a"], ["BankLeer", inter_fett, 27, "cdb98a"]]:
		t.set_type_variation(v[0], "Label")
		t.set_font("font", v[0], v[1])
		t.set_font_size("font_size", v[0], v[2])
		t.set_color("font_color", v[0], Color(v[3]))
	t.set_color("font_shadow_color", "BankTitel", Color("1c120a"))
	t.set_constant("shadow_offset_y", "BankTitel", 6)
	# ── Laden (aus „#ez-konto .tafel.laden“: Tafel, Warenfelder mit Seltenheitsrand, Kopflinie, Preiszeile) ──
	t.set_type_variation("LadenRahmen", "Panel")
	t.set_stylebox("panel", "LadenRahmen", box("laden_rahmen", 110, 110, 110, 110))
	for v in [["LadenWare", "laden_ware"], ["LadenWareSelten", "laden_ware_selten"], ["LadenWareEpisch", "laden_ware_episch"], ["LadenWareLegendaer", "laden_ware_legendaer"]]:
		knopf(t, v[0], box(v[1], 36, 36, 36, 36, false), Vector4(0, 0, 0, 0))
	knopf(t, "LadenZu", box("laden_schliessen", 30, 30, 30, 30, false), Vector4(2, 2, 2, 2))
	t.set_font("font", "LadenZu", inter_fett)
	t.set_font_size("font_size", "LadenZu", 30)
	t.set_color("font_color", "LadenZu", Color("ffeedd"))
	for v in [["LadenTitel", cinzel, 34, "f6e2b0"], ["LadenHaendler", inter_fett, 26, "cdb98a"], ["LadenGeld", inter_fett, 26, "c7a8ff"], ["LadenName", inter_fett, 23, "e9d9b0"], ["LadenPreis", inter_fett, 26, "e8d6ff"]]:
		t.set_type_variation(v[0], "Label")
		t.set_font("font", v[0], v[1])
		t.set_font_size("font_size", v[0], v[2])
		t.set_color("font_color", v[0], Color(v[3]))
	t.set_color("font_shadow_color", "LadenTitel", Color("1c120a"))
	t.set_constant("shadow_offset_y", "LadenTitel", 6)
	t.set_type_variation("LadenZeile", "RichTextLabel")
	t.set_font("normal_font", "LadenZeile", load("res://hud/schrift/inter-latin-400-normal.woff2") if ResourceLoader.exists("res://hud/schrift/inter-latin-400-normal.woff2") else inter_fett)
	t.set_font("bold_font", "LadenZeile", inter_fett)
	t.set_font_size("normal_font_size", "LadenZeile", 25)
	t.set_font_size("bold_font_size", "LadenZeile", 25)
	t.set_color("default_color", "LadenZeile", Color("cdb98a"))
	# ── Quests (aus .tab-quests: Filter-Reiter, Sortierung, Zeilen je Stand mit Punkt) ──
	for v in [["QZeile", "q_zeile"], ["QZeileAktiv", "q_zeile_aktiv"], ["QZeileVerfolgt", "q_zeile_verfolgt"], ["QZeileFertig", "q_zeile_fertig"]]:
		knopf(t, v[0], box(v[1], 33, 33, 33, 33, false), Vector4(0, 0, 0, 0))
	knopf(t, "QReiter", box("q_reiter", 33, 33, 33, 33, false), Vector4(0, 0, 0, 0))
	knopf(t, "QReiterAn", box("q_reiter_an", 33, 33, 33, 33, false), Vector4(0, 0, 0, 0))
	t.set_type_variation("QSort", "OptionButton")
	var qs := box("q_sort", 33, 33, 33, 33, false)
	qs.content_margin_left = 24
	qs.content_margin_right = 60
	qs.content_margin_top = 0
	qs.content_margin_bottom = 0
	t.set_stylebox("normal", "QSort", qs)
	t.set_stylebox("hover", "QSort", getoent(qs, 1.18))
	t.set_stylebox("pressed", "QSort", getoent(qs, 0.8))
	t.set_stylebox("focus", "QSort", StyleBoxEmpty.new())
	t.set_icon("arrow", "QSort", ImageTexture.create_from_image(Image.create(1, 1, false, Image.FORMAT_RGBA8)))
	t.set_constant("arrow_margin", "QSort", 0)
	t.set_font("font", "QSort", inter_fett)
	t.set_font_size("font_size", "QSort", 25)
	for c in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color"]:
		t.set_color(c, "QSort", Color("ffe7b0"))
	for v in [["QPunkte", cinzel, 25, "e9cf8e"], ["QReiterText", cinzel, 23, "b9a58a"], ["QReiterZahl", inter_fett, 23, "cdb98a"], ["QSortText", cinzel, 24, "a8946a"], ["QZeileText", cinzel, 26, "b9a58a"], ["QLeer", cinzel, 30, "ffe7b0"]]:
		t.set_type_variation(v[0], "Label")
		t.set_font("font", v[0], v[1])
		t.set_font_size("font_size", v[0], v[2])
		t.set_color("font_color", v[0], Color(v[3]))
	# ── Quest-Details („#ez-konto .tafel.questinfo“) ──
	var inter_n: Font = load("res://hud/schrift/inter-latin-400-normal.woff2")
	var zeile_k := int(round(36.4 - inter_n.get_height(26)))   # Zeilenabstand 1,4 × Schrift (26 Bildpunkte)
	t.set_type_variation("QiRahmen", "Panel")
	t.set_stylebox("panel", "QiRahmen", box("qi_rahmen", 110, 110, 110, 110))
	t.set_type_variation("QiJetzt", "Panel")
	t.set_stylebox("panel", "QiJetzt", box("qi_jetzt", 36, 36, 36, 36, false))
	for v in [["QiVerfolgen", "qi_verfolgen", "e9cf8e"], ["QiVerfolgenAn", "qi_verfolgen_an", "ffe9a8"]]:
		knopf(t, v[0], box(v[1], 33, 33, 33, 33, false), Vector4(0, 0, 0, 0))
		t.set_font("font", v[0], cinzel)
		t.set_font_size("font_size", v[0], 25)
		for c in ["font_color", "font_hover_color", "font_pressed_color"]:
			t.set_color(c, v[0], Color(v[2]))
	knopf(t, "QiZu", box("qi_schliessen", 30, 30, 30, 30, false), Vector4(2, 2, 2, 2))
	t.set_font("font", "QiZu", inter_fett)
	t.set_font_size("font_size", "QiZu", 30)
	t.set_color("font_color", "QiZu", Color("f0d48a"))
	for v in [["QiTitel", cinzel, 34, "f6e2b0"], ["QiOrt", inter_n, 25, "cdb98a"], ["QiH3", cinzel, 25, "e9cf8e"], ["QiKlein", inter_fett, 23, "a8946a"],
			["QiText", inter_n, 26, "e9dcb8"], ["QiJetzt", inter_fett, 26, "ffe7b0"], ["QiKeine", inter_n, 26, "a8946a"], ["QiBelohnung", inter_n, 26, "ffe7b0"]]:
		t.set_type_variation(v[0], "Label")
		t.set_font("font", v[0], v[1])
		t.set_font_size("font_size", v[0], v[2])
		t.set_color("font_color", v[0], Color(v[3]))
		if v[2] == 26:
			t.set_constant("line_spacing", v[0], zeile_k)
	t.set_type_variation("QiSchritt", "RichTextLabel")
	t.set_font("normal_font", "QiSchritt", inter_n)
	t.set_font_size("normal_font_size", "QiSchritt", 26)
	t.set_color("default_color", "QiSchritt", Color("a8946a"))
	t.set_constant("line_separation", "QiSchritt", zeile_k)
	# ── Einstellungen („#ez-konto .tafel.menue“: dunkle Tafel mit Goldrand, Zeilen, Regler) ──
	t.set_type_variation("SetRahmen", "Panel")
	t.set_stylebox("panel", "SetRahmen", box("es_rahmen", 110, 110, 110, 110, false))
	t.set_type_variation("SetSprache", "Panel")
	t.set_stylebox("panel", "SetSprache", box("es_sprache", 36, 36, 36, 36, false))
	knopf(t, "SetZeile", box("es_zeile", 36, 36, 36, 36, false), Vector4(0, 0, 0, 0))
	knopf(t, "SetAbmelden", box("es_abmelden", 36, 36, 36, 36, false), Vector4(0, 0, 0, 0))
	knopf(t, "SetZu", box("es_schliessen", 30, 30, 30, 30, false), Vector4(2, 2, 2, 2))
	t.set_font("font", "SetZu", inter_fett)
	t.set_font_size("font_size", "SetZu", 30)
	t.set_color("font_color", "SetZu", Color("f0d48a"))
	var inter_s: Font = load("res://hud/schrift/inter-latin-400-normal.woff2")
	for v in [["SetText", inter_s, 28, "e9dcb8"], ["SetGrafik", inter_fett, 25, "ffe08a"], ["SetWert", cinzel, 27, "f0d48a"], ["SetAbmText", cinzel, 28, "ffe7b0"],
			["SetName", inter_s, 25, "cdb98a"], ["SetSpr", inter_fett, 31, "eadcb6"], ["SetSprK", inter_s, 26, "b9a58a"], ["SetFuss", inter_s, 24, "a8966a"], ["SetFussLink", inter_s, 24, "d9cdf5"]]:
		t.set_type_variation(v[0], "Label")
		t.set_font("font", v[0], v[1])
		t.set_font_size("font_size", v[0], v[2])
		t.set_color("font_color", v[0], Color(v[3]))
	t.set_color("font_shadow_color", "SetAbmText", Color(0, 0, 0, 0))
	# ── Weltkarte (aus „#ez-uebersicht“: Legende, Suchfeld, „Du bist hier“, Titelpille, runde Knöpfe) ──
	for v in [["WkLegende", "wk_legende", 60], ["WkSuche", "wk_such", 30], ["WkHier", "wk_hierknopf", 30], ["WkKopf", "wk_kopf", 72], ["WkRund", "wk_rund", 80]]:
		t.set_type_variation(v[0], "Panel")
		t.set_stylebox("panel", v[0], box(v[1], v[2], v[2], v[2], v[2], false))
	# ── Handel („.ez-handel“: dunkler Kasten mit Goldrand, zwei Angebotsseiten, Mitte mit Annehmen/Ablehnen) ──
	t.set_type_variation("HdRahmen", "Panel")
	t.set_stylebox("panel", "HdRahmen", box("hd_rahmen", 60, 60, 60, 60, false))
	for v in [["HdSeite", "hd_seite"], ["HdSeiteOk", "hd_seite_ok"], ["HdInfo", "hd_info"]]:
		t.set_type_variation(v[0], "Panel")
		t.set_stylebox("panel", v[0], box(v[1], 27, 27, 27, 27, false))
	knopf(t, "HdFach", box("hd_fach", 27, 27, 27, 27, false), Vector4(0, 0, 0, 0))
	knopf(t, "HdZu", box("hd_zu", 21, 21, 21, 21, false), Vector4(0, 0, 0, 0))
	t.set_font("font", "HdZu", inter_fett)
	t.set_font_size("font_size", "HdZu", 23)
	t.set_color("font_color", "HdZu", Color("ffe7b0"))
	for v in [["HdJa", "hd_ja", "d8ffd8"], ["HdNein", "hd_nein", "ffd8d0"]]:
		knopf(t, v[0], box(v[1], 30, 30, 30, 30, false), Vector4(0, 0, 0, 0))
		t.set_font("font", v[0], cinzel)
		t.set_font_size("font_size", v[0], 23)
		for c in ["font_color", "font_hover_color", "font_pressed_color", "font_disabled_color"]:
			t.set_color(c, v[0], Color(v[2]))
	for v in [["HdTitel", cinzel, 28, "ffe7b0"], ["HdKopf", cinzel, 23, "ffe7b0"], ["HdWert", inter_fett, 22, "c9a24f"], ["HdInfoText", inter_fett, 22, "e9cf8e"],
			["HdStand", inter_fett, 22, "8fe39a"], ["HdLeer", inter_fett, 22, "9c8a66"], ["HdMenge", inter_fett, 20, "ffe066"], ["HdListe", inter_fett, 23, "f3e6c4"]]:
		t.set_type_variation(v[0], "Label")
		t.set_font("font", v[0], v[1])
		t.set_font_size("font_size", v[0], v[2])
		t.set_color("font_color", v[0], Color(v[3]))
	t.set_color("font_outline_color", "HdMenge", Color(0, 0, 0, 0.9))
	t.set_constant("outline_size", "HdMenge", 3)
	# ── Mengenfenster („#ez-herstellen“: Herstell-Auswahl über dem Chat) ──
	t.set_type_variation("MfRahmen", "Panel")
	t.set_stylebox("panel", "MfRahmen", box("mf_rahmen", 60, 60, 60, 60, false))
	for v in [["MfDing", "mf_ding"], ["MfDingZu", "mf_ding_zu"]]:
		knopf(t, v[0], box(v[1], 30, 30, 30, 30, false), Vector4(0, 0, 0, 0))
	for v in [["MfMenge", "mf_menge", "f3e6c4"], ["MfMengeAn", "mf_menge_an", "ffe7a8"]]:
		knopf(t, v[0], box(v[1], 30, 30, 30, 30, false), Vector4(0, 0, 0, 0))
		t.set_font("font", v[0], inter_fett)
		t.set_font_size("font_size", v[0], 28)
		for c in ["font_color", "font_hover_color", "font_pressed_color"]:
			t.set_color(c, v[0], Color(v[2]))
	knopf(t, "MfZu", box("mf_zu", 24, 24, 24, 24, false), Vector4(0, 0, 0, 0))
	t.set_font("font", "MfZu", inter_fett)
	t.set_font_size("font_size", "MfZu", 24)
	t.set_color("font_color", "MfZu", Color("f0d48a"))
	for v in [["MfTitel", cinzel, 30, "ffe7b0"], ["MfName", cinzel, 26, "ffe7b0"], ["MfZeile", inter_fett, 22, "b9a57c"], ["MfHinweis", inter_fett, 24, "a8966a"]]:
		t.set_type_variation(v[0], "Label")
		t.set_font("font", v[0], v[1])
		t.set_font_size("font_size", v[0], v[2])
		t.set_color("font_color", v[0], Color(v[3]))
	# ── Handwerk („#ez-konto .tafel.handwerk“: Rezepte einer Werkstatt) ──
	t.set_type_variation("HwRahmen", "Panel")
	t.set_stylebox("panel", "HwRahmen", box("hw_rahmen", 110, 110, 110, 110))
	for v in [["HwDing", "hw_ding_kann"], ["HwDingFehlt", "hw_ding_fehlt"], ["HwDingZu", "hw_ding_zu"], ["HwDingWahl", "hw_ding_wahl"]]:
		knopf(t, v[0], box(v[1], 45, 45, 45, 45, false), Vector4(0, 0, 0, 0))
	for v in [["HwReiter", "hw_reiter", "cdb98a"], ["HwReiterAn", "hw_reiter_an", "ffe7a8"]]:
		knopf(t, v[0], box(v[1], 30, 30, 30, 30, false), Vector4(24, 0, 24, 0))
		t.set_font("font", v[0], cinzel)
		t.set_font_size("font_size", v[0], 27)
		for c in ["font_color", "font_hover_color", "font_pressed_color"]:
			t.set_color(c, v[0], Color(v[2]))
	for v in [["HwMenge", "hw_menge", "efe8d8"], ["HwMengeHaupt", "hw_menge_haupt", "ffe9a8"]]:
		knopf(t, v[0], box(v[1], 30, 30, 30, 30, false), Vector4(18, 0, 18, 0))
		t.set_font("font", v[0], inter_fett)
		t.set_font_size("font_size", v[0], 27)
		for c in ["font_color", "font_hover_color", "font_pressed_color"]:
			t.set_color(c, v[0], Color(v[2]))
	t.set_type_variation("HwZutat", "Panel")
	var zb := StyleBoxFlat.new()
	zb.bg_color = Color(0, 0, 0, 0.3)
	zb.set_corner_radius_all(13)
	t.set_stylebox("panel", "HwZutat", zb)
	for v in [["HwSub", inter_fett, 25, "efe2c4"], ["HwH3", cinzel, 28, "f0d48a"], ["HwLv", inter_fett, 23, "f0d48a"], ["HwInfoName", cinzel, 32, "efe2c4"], ["HwInfoKlein", inter_fett, 25, "a8966a"],
			["HwZutatText", inter_fett, 25, "efe2c4"], ["HwDa", inter_fett, 25, "9fd08a"], ["HwNicht", inter_fett, 25, "e07a6a"]]:
		t.set_type_variation(v[0], "Label")
		t.set_font("font", v[0], v[1])
		t.set_font_size("font_size", v[0], v[2])
		t.set_color("font_color", v[0], Color(v[3]))
	t.set_color("font_outline_color", "HwLv", Color(0, 0, 0, 0.9))
	t.set_constant("outline_size", "HwLv", 3)
	# ── Freunde („#ez-konto .tafel.freunde“) und Gruppe („.tafel.menue.gruppe“) ──
	for v in [["FrLi", "fr_li_aus"], ["FrLiOn", "fr_li_on"], ["FrLiKampf", "fr_li_kampf"], ["FrAnfrage", "fr_anfrage"]]:
		t.set_type_variation(v[0], "Panel")
		t.set_stylebox("panel", v[0], box(v[1], 36, 36, 36, 36, false))
	for v in [["FrFk", "fr_fk", "ffe7b0"], ["FrJa", "fr_ja", "ffffff"], ["FrNein", "fr_nein", "f3e3b5"], ["FrAdd", "fr_add", "ffe7b0"]]:
		knopf(t, v[0], box(v[1], 30, 30, 30, 30, false), Vector4(0, 0, 0, 0))
		t.set_font("font", v[0], cinzel)
		t.set_font_size("font_size", v[0], 25)
		for c in ["font_color", "font_hover_color", "font_pressed_color", "font_disabled_color"]:
			t.set_color(c, v[0], Color(v[2]))
	t.set_type_variation("FrInput", "LineEdit")
	var fi := box("fr_input", 24, 24, 24, 24, false)
	fi.content_margin_left = 33
	fi.content_margin_right = 12
	t.set_stylebox("normal", "FrInput", fi)
	t.set_stylebox("focus", "FrInput", getoent(fi, 1.18))
	t.set_stylebox("read_only", "FrInput", fi)
	t.set_font("font", "FrInput", inter_fett)
	t.set_font_size("font_size", "FrInput", 28)
	t.set_color("font_color", "FrInput", Color("f3e3b5"))
	t.set_color("font_placeholder_color", "FrInput", Color(0.66, 0.58, 0.42, 0.8))
	var inter_g: Font = load("res://hud/schrift/inter-latin-400-normal.woff2")
	for v in [["FrName", cinzel, 28, "f3e3b5"], ["FrNameAus", cinzel, 28, "b8a57e"], ["FrKlein", inter_g, 24, "a8946a"], ["FrAnfName", cinzel, 32, "ffe7b0"], ["FrAnfKlein", inter_g, 25, "e9d6a6"],
			["FrKopfKlein", cinzel, 25, "e9cf8e"], ["FrTitel", cinzel, 38, "f6e2b0"], ["FrLeerTitel", cinzel, 30, "ffe7b0"],
			["GrH3", cinzel, 28, "c9a85a"], ["GrName", inter_fett, 28, "efe2c4"], ["GrKlein", inter_g, 24, "a8966a"], ["GrText", inter_g, 26, "efe2c4"], ["GrDa", inter_g, 25, "9fdcff"],
			["GrFehler", inter_g, 25, "ffb0a0"], ["GrCode", cinzel, 90, "9fdcff"]]:
		t.set_type_variation(v[0], "Label")
		t.set_font("font", v[0], v[1])
		t.set_font_size("font_size", v[0], v[2])
		t.set_color("font_color", v[0], Color(v[3]))
	t.set_type_variation("GrReihe", "Panel")
	var gr := StyleBoxFlat.new()
	gr.bg_color = Color(0, 0, 0, 0.35)
	gr.border_color = Color("5d4517")
	gr.set_border_width_all(3)
	gr.set_corner_radius_all(9)
	t.set_stylebox("panel", "GrReihe", gr)
	t.set_type_variation("GrKnopf", "Button")
	var gk := StyleBoxFlat.new()
	gk.bg_color = Color("241b11")
	gk.border_color = Color("b08a3c")
	gk.set_border_width_all(3)
	gk.set_corner_radius_all(9)
	t.set_stylebox("normal", "GrKnopf", gk)
	var gkh: StyleBoxFlat = gk.duplicate()
	gkh.bg_color = Color("3a2c18")
	t.set_stylebox("hover", "GrKnopf", gkh)
	var gkp: StyleBoxFlat = gk.duplicate()
	gkp.bg_color = Color("151008")
	t.set_stylebox("pressed", "GrKnopf", gkp)
	t.set_stylebox("disabled", "GrKnopf", gk)
	t.set_stylebox("focus", "GrKnopf", StyleBoxEmpty.new())
	t.set_font("font", "GrKnopf", cinzel)
	t.set_font_size("font_size", "GrKnopf", 25)
	for c in ["font_color", "font_hover_color", "font_pressed_color", "font_disabled_color"]:
		t.set_color(c, "GrKnopf", Color("e6d3a3"))
	t.set_type_variation("GrEingabe", "LineEdit")
	var ge := StyleBoxFlat.new()
	ge.bg_color = Color(0, 0, 0, 0.45)
	ge.border_color = Color("b08a3c")
	ge.set_border_width_all(3)
	ge.set_corner_radius_all(9)
	ge.content_margin_left = 30
	ge.content_margin_right = 12
	t.set_stylebox("normal", "GrEingabe", ge)
	t.set_stylebox("focus", "GrEingabe", ge)
	t.set_font("font", "GrEingabe", inter_fett)
	t.set_font_size("font_size", "GrEingabe", 32)
	t.set_color("font_color", "GrEingabe", Color("fff3d2"))
	t.set_color("font_placeholder_color", "GrEingabe", Color(0.66, 0.6, 0.5, 0.8))
	# ── Skillbuch („#ez-konto .tafel.fuehrer“, Zoom 0,7042: Schriften = CSS-px × 0,7042 × 3) ──
	t.set_type_variation("FzRahmen", "Panel")
	t.set_stylebox("panel", "FzRahmen", box("fz_rahmen", 110, 110, 110, 110, false))
	t.set_type_variation("FzSbild", "Panel")
	t.set_stylebox("panel", "FzSbild", box("fz_sbild", 30, 30, 30, 30, false))
	t.set_type_variation("FzLv", "Panel")
	t.set_stylebox("panel", "FzLv", box("fz_lv", 24, 24, 24, 24, false))
	t.set_type_variation("FzLvZu", "Panel")
	t.set_stylebox("panel", "FzLvZu", box("fz_lv_zu", 24, 24, 24, 24, false))
	knopf(t, "FzReiter", box("fz_reiter", 30, 30, 30, 30, false), Vector4(0, 0, 0, 0))
	knopf(t, "FzReiterAn", box("fz_reiter_an", 30, 30, 30, 30, false), Vector4(0, 0, 0, 0))
	var bal := StyleBoxFlat.new()          # XP-Balken: Rinne
	bal.bg_color = Color("1a140d")
	bal.set_border_width_all(3)
	bal.border_color = Color("5a4528")
	bal.set_corner_radius_all(12)
	t.set_type_variation("FzBalken", "Panel")
	t.set_stylebox("panel", "FzBalken", bal)
	var gv := Gradient.new()
	gv.set_color(0, Color("c9962e"))
	gv.set_color(1, Color("ffe08a"))
	var gt := GradientTexture2D.new()
	gt.gradient = gv
	gt.fill_from = Vector2(0, 0)
	gt.fill_to = Vector2(1, 0)
	gt.width = 256
	gt.height = 4
	var fz_fb := StyleBoxTexture.new()
	fz_fb.texture = gt
	t.set_type_variation("FzFuell", "Panel")
	t.set_stylebox("panel", "FzFuell", fz_fb)
	var inter_f2: Font = load("res://hud/schrift/inter-latin-600-normal.woff2")
	var inter_b: Font = inter_f2
	var cinzel_weit := FontVariation.new()          # Skillname: Cinzel mit etwas Buchstabenabstand (letter-spacing im Original)
	cinzel_weit.base_font = cinzel
	cinzel_weit.spacing_glyph = 2
	var streifen := StyleBoxFlat.new()              # Außenrahmen des Reiterstreifens (#4b4460)
	streifen.bg_color = Color(0, 0, 0, 0)
	streifen.set_border_width_all(3)
	streifen.border_color = Color("4b4460")
	streifen.set_corner_radius_all(23)
	t.set_type_variation("FzReiterStreifen", "Panel")
	t.set_stylebox("panel", "FzReiterStreifen", streifen)
	for v in [["FzName", cinzel_weit, 34, "f6e2b0"], ["FzLevel", inter_n, 25, "cdb98a"], ["FzXp", inter_n, 24, "cdb98a"], ["FzReiterText", cinzel, 26, "b9a57c"], ["FzReiterTextAn", cinzel, 26, "ffe7b0"],
			["FzLvText", inter_b, 27, "ffe7b0"], ["FzLvTextZu", inter_b, 27, "a8946a"], ["FzZName", cinzel, 29, "efe2c4"], ["FzZText", inter_n, 24, "a8966a"],
			["FzH3", cinzel, 27, "e9cf8e"], ["FzP", inter_n, 29, "d9c9a2"], ["FzLeer", inter_n, 29, "d9c9a2"]]:
		t.set_type_variation(v[0], "Label")
		t.set_font("font", v[0], v[1])
		t.set_font_size("font_size", v[0], v[2])
		t.set_color("font_color", v[0], Color(v[3]))
	# ── Fehler melden („.tafel.melden.fehlermelden“, Zoom 0,7042) ──
	t.set_type_variation("FmRahmen", "Panel")
	t.set_stylebox("panel", "FmRahmen", box("fm_rahmen", 110, 110, 110, 110, false))
	t.set_type_variation("FmText", "Panel")
	t.set_stylebox("panel", "FmText", box("fm_text", 24, 24, 24, 24, false))
	knopf(t, "FmHaupt", box("fm_haupt", 30, 30, 30, 30, false), Vector4(0, 0, 0, 0))
	knopf(t, "FmAbbr", box("fm_abbr", 30, 30, 30, 30, false), Vector4(0, 0, 0, 0))
	t.set_type_variation("FmZier", "Panel")
	t.set_stylebox("panel", "FmZier", box("fm_zier", 0, 0, 0, 0, false))
	var cinzel_f := FontVariation.new()             # Titel/Knöpfe: Cinzel mit Buchstabenabstand (letter-spacing im Original)
	cinzel_f.base_font = cinzel
	cinzel_f.spacing_glyph = 3
	var cinzel_k := FontVariation.new()
	cinzel_k.base_font = cinzel
	cinzel_k.spacing_glyph = 2
	t.set_type_variation("FmTitel", "Label")
	t.set_font("font", "FmTitel", cinzel_f)
	t.set_font_size("font_size", "FmTitel", 48)
	t.set_color("font_color", "FmTitel", Color("f6e2b0"))
	t.set_color("font_shadow_color", "FmTitel", Color("1c120a"))
	t.set_constant("shadow_offset_y", "FmTitel", 4)
	for v in [["FmKlein", inter_n, 25, "a8966a"], ["FmLabel", inter_n, 30, "d9c9a3"], ["FmZaehler", inter_n, 25, "9c8a66"], ["FmStatus", inter_n, 30, "ffb4a0"],
			["FmKnopfText", cinzel_k, 30, "f6e6c0"], ["FmAbbrText", cinzel_k, 30, "e9dcb8"]]:
		t.set_type_variation(v[0], "Label")
		t.set_font("font", v[0], v[1])
		t.set_font_size("font_size", v[0], v[2])
		t.set_color("font_color", v[0], Color(v[3]))
	t.set_type_variation("FmEingabe", "TextEdit")
	var leer := StyleBoxEmpty.new()
	for z in ["normal", "focus", "read_only"]:
		t.set_stylebox(z, "FmEingabe", leer)
	t.set_font("font", "FmEingabe", inter_n)
	t.set_font_size("font_size", "FmEingabe", 30)
	t.set_color("font_color", "FmEingabe", Color("f3e3b5"))
	t.set_color("caret_color", "FmEingabe", Color("ffe7b0"))
	t.set_color("font_placeholder_color", "FmEingabe", Color("7d7462"))
	# ── Sammelbuch („#ez-sammelbuch“, Zoom 0,7042) ──
	t.set_type_variation("SbRahmen", "Panel")
	t.set_stylebox("panel", "SbRahmen", box("sb_rahmen", 80, 80, 80, 80, false))
	t.set_type_variation("SbPanel", "Panel")
	t.set_stylebox("panel", "SbPanel", box("sb_panel", 36, 36, 36, 36, false))
	knopf(t, "SbReiter", box("sb_reiter", 30, 30, 30, 30, false), Vector4(0, 0, 0, 0))
	knopf(t, "SbReiterAn", box("sb_reiter_an", 30, 30, 30, 30, false), Vector4(0, 0, 0, 0))
	t.set_type_variation("SbSeiteAn", "Panel")
	t.set_stylebox("panel", "SbSeiteAn", box("sb_seite_an", 18, 18, 18, 18, false))
	knopf(t, "SbPlatz", box("sb_platz", 24, 24, 24, 24, false), Vector4(0, 0, 0, 0))
	knopf(t, "SbPlatzHat", box("sb_platz_hat", 24, 24, 24, 24, false), Vector4(0, 0, 0, 0))
	knopf(t, "SbPlatzAn", box("sb_platz_an", 30, 30, 30, 30, false), Vector4(0, 0, 0, 0))
	knopf(t, "SbZu", box("sb_zu", 30, 30, 30, 30, false), Vector4(0, 0, 0, 0))
	t.set_font("font", "SbZu", inter_f2)
	t.set_font_size("font_size", "SbZu", 30)
	t.set_color("font_color", "SbZu", Color("f0d48a"))
	var hin := StyleBoxFlat.new()          # Hinweisband (rgba(201,154,60,.12), Rundung 6)
	hin.bg_color = Color(201.0 / 255.0, 154.0 / 255.0, 60.0 / 255.0, 0.12)
	hin.set_corner_radius_all(18)
	t.set_type_variation("SbHinweisBox", "Panel")
	t.set_stylebox("panel", "SbHinweisBox", hin)
	var qh := StyleBoxFlat.new()           # erledigte Quest-Zeile (rgba(143,224,122,.06))
	qh.bg_color = Color(143.0 / 255.0, 224.0 / 255.0, 122.0 / 255.0, 0.06)
	qh.set_corner_radius_all(15)
	t.set_type_variation("SbQuestHat", "Panel")
	t.set_stylebox("panel", "SbQuestHat", qh)
	for v in [["SbTitel", cinzel_k, 38, "ffe7b0"], ["SbGes", inter_n, 26, "b9a57c"],
			["SbRText", cinzel, 26, "a8946a"], ["SbRTextAn", cinzel, 26, "ffe7b0"],
			["SbSeite", inter_f2, 26, "d8c69a"], ["SbSeiteAn", inter_f2, 26, "fff3cf"], ["SbSeiteVoll", inter_f2, 26, "a8e090"], ["SbAnteil", inter_n, 23, "8a7a5a"],
			["SbH3", cinzel, 32, "ffe7b0"], ["SbInfoFett", inter_f2, 26, "e8d6a8"], ["SbWerte", inter_n, 25, "b9a57c"], ["SbWerteB", inter_f2, 25, "fff3cf"],
			["SbPName", inter_n, 22, "7d7462"], ["SbPNameHat", inter_n, 22, "f3e3b5"], ["SbMenge", inter_b, 23, "ffe26a"],
			["SbQ", inter_n, 27, "7d7462"], ["SbQHat", inter_n, 27, "f3e3b5"], ["SbQDatum", inter_n, 23, "b9a57c"], ["SbQHaken", inter_n, 27, "8fe07a"],
			["SbInfo", inter_n, 26, "e8d6a8"], ["SbInfoLeise", inter_n, 26, "8a7a5a"], ["SbHinweis", inter_n, 25, "e8d6a8"]]:
		t.set_type_variation(v[0], "Label")
		t.set_font("font", v[0], v[1])
		t.set_font_size("font_size", v[0], v[2])
		t.set_color("font_color", v[0], Color(v[3]))
	for pre in [["SbEm", 26], ["SbRAnteil", 23], ["SbH3Anteil", 25], ["SbSAnteil", 23]]:   # Anteil „h / v“: grau, teilweise gelb, voll grün
		for suf in [["", "cdb98a"], ["Teil", "ffcf6a"], ["Voll", "8fe07a"]]:
			var nm: String = pre[0] + suf[0]
			t.set_type_variation(nm, "Label")
			t.set_font("font", nm, inter_b)
			t.set_font_size("font_size", nm, pre[1])
			t.set_color("font_color", nm, Color(suf[1]))
	t.set_color("font_shadow_color", "SbMenge", Color(0, 0, 0, 0.8))
	t.set_constant("shadow_offset_y", "SbMenge", 3)
	# ── Anmelden/Registrieren („anmelden.html“ + start.css, Tafel bei Zoom 0,59: Schriften = CSS-px × 0,59 × 3) ──
	var corm: Font = load("res://hud/schrift/cormorant-garamond-latin-400-normal.woff2")
	var corm_f: Font = load("res://hud/schrift/cormorant-garamond-latin-600-normal.woff2")
	var cinzel_h := FontVariation.new()             # Überschrift: Cinzel mit Buchstabenabstand .08em
	cinzel_h.base_font = cinzel
	cinzel_h.spacing_glyph = 3
	var cinzel_b := FontVariation.new()             # Knöpfe: .03em
	cinzel_b.base_font = cinzel
	cinzel_b.spacing_glyph = 1
	t.set_type_variation("LgRahmen", "Panel")
	t.set_stylebox("panel", "LgRahmen", box("lg_rahmen", 0, 345, 0, 345, false))
	t.set_type_variation("LgFeld", "Panel")
	t.set_stylebox("panel", "LgFeld", box("lg_feld", 40, 40, 40, 40, false))
	knopf(t, "LgHaupt", box("lg_haupt", 90, 70, 90, 70, false), Vector4(0, 0, 0, 0))
	knopf(t, "LgDunkel", box("lg_dunkel", 70, 50, 70, 50, false), Vector4(0, 0, 0, 0))
	t.set_type_variation("LgHaken", "Button")
	for z in ["normal", "hover", "focus", "disabled"]:
		t.set_stylebox(z, "LgHaken", box("lg_haken", 0, 0, 0, 0, false))
	for z in ["pressed", "hover_pressed"]:
		t.set_stylebox(z, "LgHaken", box("lg_haken_an", 0, 0, 0, 0, false))
	t.set_stylebox("focus", "LgHaken", StyleBoxEmpty.new())
	t.set_type_variation("LgEingabe", "LineEdit")
	var leer_e := StyleBoxEmpty.new()
	for z in ["normal", "focus", "read_only"]:
		t.set_stylebox(z, "LgEingabe", leer_e)
	t.set_font("font", "LgEingabe", corm)
	t.set_font_size("font_size", "LgEingabe", 37)
	t.set_color("font_color", "LgEingabe", Color("efe5cf"))
	t.set_color("font_placeholder_color", "LgEingabe", Color("8e8270"))
	t.set_color("caret_color", "LgEingabe", Color("f3d895"))
	t.set_color("selection_color", "LgEingabe", Color(0.85, 0.7, 0.37, 0.35))
	var sh := Color(0, 0, 0, 0.6)
	for v in [["LgH1", cinzel_h, 35, "d9b25f"], ["LgHauptText", cinzel_b, 39, "efe5cf"], ["LgDunkelText", cinzel, 27, "efe5cf"], ["LgHakenText", corm, 34, "e6dcc6"],
			["LgLink", corm, 32, "d9b25f"], ["LgMeldung", corm, 30, "b7aa8e"], ["LgMeldungFehler", corm, 30, "ff9a8a"], ["LgMeldungOk", corm, 30, "a9e08a"],
			["LgHinweis", corm, 28, "b7aa8e"], ["LgNameInfo", corm, 27, "b7aa8e"], ["LgNameInfoFehler", corm, 27, "ff9a8a"], ["LgNameInfoOk", corm, 27, "a9e08a"]]:
		t.set_type_variation(v[0], "Label")
		t.set_font("font", v[0], v[1])
		t.set_font_size("font_size", v[0], v[2])
		t.set_color("font_color", v[0], Color(v[3]))
	t.set_color("font_shadow_color", "LgHauptText", sh)
	t.set_constant("shadow_offset_y", "LgHauptText", 4)
	# Sprachwahl DE | EN (seitensprache.ts: in CSS-Punkten, nicht gezoomt)
	var sp_r := StyleBoxFlat.new()
	sp_r.bg_color = Color(10.0 / 255.0, 9.0 / 255.0, 8.0 / 255.0, 0.8)
	sp_r.set_border_width_all(3)
	sp_r.border_color = Color("4d3f2c")
	sp_r.set_corner_radius_all(24)
	t.set_type_variation("LgSpracheRahmen", "Panel")
	t.set_stylebox("panel", "LgSpracheRahmen", sp_r)
	for seite in ["L", "R"]:
		for an in [false, true]:
			var sb := StyleBoxFlat.new()
			sb.bg_color = Color("6b4f1c") if an else Color(0, 0, 0, 0)
			if seite == "L":
				sb.corner_radius_top_left = 21
				sb.corner_radius_bottom_left = 21
			else:
				sb.corner_radius_top_right = 21
				sb.corner_radius_bottom_right = 21
			var nm: String = "LgSprache" + seite + ("An" if an else "")
			t.set_type_variation(nm, "Button")
			for z in ["normal", "hover", "pressed", "disabled", "focus"]:
				t.set_stylebox(z, nm, sb if z != "focus" else StyleBoxEmpty.new())
			t.set_font("font", nm, cinzel)
			t.set_font_size("font_size", nm, 39)
			for z in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color"]:
				t.set_color(z, nm, Color("f0d48a") if an else Color("eadcb6"))
	# ── Willkommen („willkommen.html“, Tafel bei Zoom 0,467: Schriften = CSS-px × 0,467 × 3) ──
	t.set_type_variation("WkRahmen", "Panel")
	t.set_stylebox("panel", "WkRahmen", box("wk_rahmen", 0, 324, 0, 324, false))
	t.set_type_variation("WkKopf", "Panel")
	t.set_stylebox("panel", "WkKopf", box("wk_kopf", 30, 30, 30, 30, false))
	knopf(t, "WkRund", box("wk_rund", 36, 36, 36, 36, false), Vector4(0, 0, 0, 0))
	t.set_type_variation("WkKasten", "Panel")
	t.set_stylebox("panel", "WkKasten", box("wk_kasten", 30, 30, 30, 30, false))
	t.set_type_variation("WkNeu", "Panel")
	t.set_stylebox("panel", "WkNeu", box("wk_neu", 60, 60, 60, 60, false))
	t.set_type_variation("WkWelt", "Panel")
	t.set_stylebox("panel", "WkWelt", box("wk_welt", 60, 60, 60, 60, false))
	knopf(t, "WkHaupt", box("wk_haupt", 90, 70, 90, 70, false), Vector4(0, 0, 0, 0))
	var bg := Gradient.new()
	bg.set_color(0, Color("ffe7a8"))
	bg.set_color(1, Color("d9ad55"))
	var bgt := GradientTexture2D.new()
	bgt.gradient = bg
	bgt.fill_from = Vector2(0, 0)
	bgt.fill_to = Vector2(0, 1)
	bgt.width = 4
	bgt.height = 64
	var bb := StyleBoxTexture.new()
	bb.texture = bgt
	t.set_type_variation("WkBadge", "Panel")
	t.set_stylebox("panel", "WkBadge", bb)
	var cinzel_k2 := FontVariation.new()
	cinzel_k2.base_font = cinzel
	cinzel_k2.spacing_glyph = 1
	for v in [["WkGruss", cinzel, 29, "efe5cf"], ["WkGrussName", cinzel, 29, "f3d895"], ["WkH2", cinzel, 28, "efe5cf"], ["WkH3", cinzel, 27, "f3d895"],
			["WkP", corm, 24, "e6dcc6"], ["WkZeit", corm, 21, "b7aa8e"], ["WkMehr", inter_f2, 18, "d9b25f"], ["WkWeltName", cinzel, 27, "d9b25f"],
			["WkWeltInfo", corm, 20, "b7aa8e"], ["WkMeldung", corm, 24, "b7aa8e"], ["WkOnline", corm, 21, "9fd08a"], ["WkHauptText", cinzel_k2, 39, "efe5cf"], ["WkBadgeText", inter_f2, 15, "1a1208"]]:
		t.set_type_variation(v[0], "Label")
		t.set_font("font", v[0], v[1])
		t.set_font_size("font_size", v[0], v[2])
		t.set_color("font_color", v[0], Color(v[3]))
	# Zeilenabstand wie im Original (line-height in CSS-px × 0,467 × 3 minus die Schrifthöhe)
	t.set_constant("line_spacing", "WkH3", int(round(32.0 - cinzel.get_height(27))))
	t.set_constant("line_spacing", "WkP", int(round(31.0 - corm.get_height(24))))
	t.set_constant("line_spacing", "WkWeltInfo", int(round(26.5 - corm.get_height(20))))
	t.set_constant("line_spacing", "WkMenueText", int(round(27.0 - corm.get_height(21))))
	t.set_constant("line_spacing", "LgHinweis", int(round(38.2 - corm.get_height(28))))
	t.set_color("font_shadow_color", "WkHauptText", sh)
	t.set_constant("shadow_offset_y", "WkHauptText", 3)
	# Willkommen: Menü (Nachrichten/Einstellungen), Bildrahmen, Punkt, Passwortfeld
	var mn := StyleBoxFlat.new()
	mn.bg_color = Color("15120f")
	mn.set_border_width_all(2)
	mn.border_color = Color("d9b25f")
	mn.set_corner_radius_all(14)
	mn.shadow_size = 18
	mn.shadow_color = Color(0, 0, 0, 0.6)
	t.set_type_variation("WkMenue", "Panel")
	t.set_stylebox("panel", "WkMenue", mn)
	var pk := StyleBoxFlat.new()
	pk.bg_color = Color("d9b25f")
	pk.set_corner_radius_all(100)
	var wa := StyleBoxFlat.new()            # Welt nicht gewählt (.welt: Rand gold-dunkel, Grund rgba(20,15,10,.7))
	wa.bg_color = Color(20.0 / 255.0, 15.0 / 255.0, 10.0 / 255.0, 0.7)
	wa.set_border_width_all(2)
	wa.border_color = Color("8a6a2a")
	wa.set_corner_radius_all(12)
	t.set_type_variation("WkWeltAus", "Panel")
	t.set_stylebox("panel", "WkWeltAus", wa)
	var wph := StyleBoxFlat.new()           # Punkt der nicht gewählten Welt: nur Ring
	wph.bg_color = Color(0, 0, 0, 0)
	wph.set_border_width_all(3)
	wph.border_color = Color("d9b25f")
	wph.set_corner_radius_all(100)
	t.set_type_variation("WkPunktHohl", "Panel")
	t.set_stylebox("panel", "WkPunktHohl", wph)
	t.set_type_variation("WkPunkt", "Panel")
	t.set_stylebox("panel", "WkPunkt", pk)
	var bf := StyleBoxFlat.new()
	bf.bg_color = Color(0, 0, 0, 0)
	bf.set_border_width_all(2)
	bf.border_color = Color("8a6a2a")
	bf.set_corner_radius_all(8)
	t.set_type_variation("WkBild", "Panel")
	t.set_stylebox("panel", "WkBild", bf)
	for v in [["WkMenueTitel", cinzel, 22, "d9b25f"], ["WkMenueText", corm, 21, "b7aa8e"], ["WkMenueFehler", corm, 21, "e58a7e"]]:
		t.set_type_variation(v[0], "Label")
		t.set_font("font", v[0], v[1])
		t.set_font_size("font_size", v[0], v[2])
		t.set_color("font_color", v[0], Color(v[3]))
	for v in [["WkLoeschen", "a0463c", Color(0, 0, 0, 0), "e58a7e"], ["WkLoeschenJetzt", "c25a4c", Color("8a2c22"), "ffffff"]]:
		var lb := StyleBoxFlat.new()
		lb.bg_color = v[2]
		lb.set_border_width_all(2)
		lb.border_color = Color(v[1])
		lb.set_corner_radius_all(8)
		t.set_type_variation(v[0], "Button")
		for z in ["normal", "hover", "pressed", "disabled"]:
			t.set_stylebox(z, v[0], lb)
		t.set_stylebox("focus", v[0], StyleBoxEmpty.new())
		t.set_font("font", v[0], corm)
		t.set_font_size("font_size", v[0], 21)
		for z in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color"]:
			t.set_color(z, v[0], Color(v[3]))
	var pf := StyleBoxFlat.new()
	pf.bg_color = Color("0d0b09")
	pf.set_border_width_all(2)
	pf.border_color = Color("d9b25f")
	pf.set_corner_radius_all(8)
	pf.content_margin_left = 12
	pf.content_margin_right = 12
	t.set_type_variation("WkEingabe", "LineEdit")
	for z in ["normal", "focus", "read_only"]:
		t.set_stylebox(z, "WkEingabe", pf)
	t.set_font("font", "WkEingabe", corm)
	t.set_font_size("font_size", "WkEingabe", 22)
	t.set_color("font_color", "WkEingabe", Color("f3e6c8"))
	t.set_color("font_placeholder_color", "WkEingabe", Color("8e8270"))
	# ── Leisten (Rundknopf-Säulen, Kampfart-Band, Minikarte): bisher im Code gebaut, jetzt zentral ──
	var ls_sp := StyleBoxFlat.new()            # Säule: index.html linear-gradient(rgba(48,38,26,.92), rgba(26,20,13,.92)), 2 px #8a6a32
	ls_sp.bg_color = Color(0.145, 0.114, 0.078, 0.92)
	ls_sp.border_color = Color("8a6a32")
	ls_sp.set_border_width_all(2)
	ls_sp.set_corner_radius_all(17)
	ls_sp.shadow_color = Color(0, 0, 0, 0.35)
	ls_sp.shadow_size = 8
	ls_sp.shadow_offset = Vector2(0, 6)
	t.set_type_variation("LeisteSaeule", "Panel")
	t.set_stylebox("panel", "LeisteSaeule", ls_sp)
	var ls_sr := StyleBoxFlat.new()            # Goldring um den Sprint-Knopf, solange der Held rennt
	ls_sr.bg_color = Color(0, 0, 0, 0)
	ls_sr.border_color = Color("ffd36a")
	ls_sr.set_border_width_all(2)
	ls_sr.set_corner_radius_all(30)
	ls_sr.shadow_color = Color(1, 0.82, 0.4, 0.55)
	ls_sr.shadow_size = 5
	t.set_type_variation("SprintRing", "Panel")
	t.set_stylebox("panel", "SprintRing", ls_sr)
	for kaz in [["KampfartEinzel", "b08a3c", "f0d48a"], ["KampfartMehr", "d0603a", "ffb08a"], ["KampfartSicher", "5d8a4a", "bfe6b0"]]:   # #ez-kampfart: Rand/Text je Zone
		var ls_kb := StyleBoxFlat.new()
		ls_kb.bg_color = Color(0.075, 0.055, 0.035, 0.78)
		ls_kb.border_color = Color(kaz[1])
		ls_kb.set_border_width_all(2)
		ls_kb.set_corner_radius_all(10)
		t.set_type_variation(kaz[0], "Panel")
		t.set_stylebox("panel", kaz[0], ls_kb)
		t.set_color("font_color", kaz[0], Color(kaz[2]))
	var ls_kk := StyleBoxFlat.new()            # kleine runde Knöpfe an der Minikarte
	ls_kk.bg_color = Color("2a2016")
	ls_kk.border_color = Color("b08a3c")
	ls_kk.set_border_width_all(2)
	ls_kk.set_corner_radius_all(12)
	t.set_type_variation("KarteKnopf", "Button")
	for z in ["normal", "hover", "pressed"]:
		t.set_stylebox(z, "KarteKnopf", ls_kk)
	t.set_font_size("font_size", "KarteKnopf", 16)
	for z in ["font_color", "font_hover_color", "font_pressed_color"]:
		t.set_color(z, "KarteKnopf", Color("f0d48a"))
	# ── Einstellungen: Welt wechseln, Blockierte Spieler (hud.ts weltenFenster/blockiertFenster, Zoom 0,7042) ──
	knopf(t, "SvWeltAn", box("wl_an", 36, 36, 36, 36, false), Vector4(0, 0, 0, 0))
	knopf(t, "SvWeltAus", box("wl_aus", 36, 36, 36, 36, false), Vector4(0, 0, 0, 0))
	for sv in [["SvPilleAn", "wl_pille", 30], ["SvPilleAus", "wl_pille_aus", 30], ["SvPunktAn", "wl_punkt", 0], ["SvPunktAus", "wl_punkt_aus", 0], ["SvBlockZeile", "bl_zeile", 36]]:
		t.set_type_variation(sv[0], "Panel")
		t.set_stylebox("panel", sv[0], box(sv[1], sv[2], int(sv[2] * 0.8), sv[2], int(sv[2] * 0.8), false))
	knopf(t, "SvAufheben", box("bl_aufheben", 36, 36, 36, 36, false), Vector4(0, 0, 0, 0))
	for v in [["SvWeltName", cinzel, 38, "f0d48a"], ["SvPilleText", inter_f2, 25, "e9cf8e"], ["SvBlockName", inter_f2, 30, "efe2c4"], ["SvAufhebenText", inter_f2, 30, "efe8dd"]]:
		t.set_type_variation(v[0], "Label")
		t.set_font("font", v[0], v[1])
		t.set_font_size("font_size", v[0], v[2])
		t.set_color("font_color", v[0], Color(v[3]))
	# ── Artikel im Vollbild (willkommen.html #artikel, ungezoomt: Schriften = CSS-px × 3) ──
	for v in [["ArTitel", cinzel, 87, "f3d895", 104.0], ["ArDatum", corm, 45, "b7aa8e", 0.0], ["ArText", corm, 51, "e6dcc6", 79.0]]:
		t.set_type_variation(v[0], "Label")
		t.set_font("font", v[0], v[1])
		t.set_font_size("font_size", v[0], v[2])
		t.set_color("font_color", v[0], Color(v[3]))
		if v[4] > 0.0:
			t.set_constant("line_spacing", v[0], int(round(v[4] - (v[1] as Font).get_height(v[2]))))
	var ar_zu := StyleBoxFlat.new()          # #ar-zu: rund, Rand Gold, Grund rgba(20,15,10,.85)
	ar_zu.bg_color = Color(20.0 / 255.0, 15.0 / 255.0, 10.0 / 255.0, 0.85)
	ar_zu.set_border_width_all(3)
	ar_zu.border_color = Color("d9b25f")
	ar_zu.set_corner_radius_all(100)
	ar_zu.shadow_size = 18
	ar_zu.shadow_color = Color(0, 0, 0, 0.6)
	t.set_type_variation("ArZu", "Button")
	for z in ["normal", "hover", "pressed", "disabled"]:
		t.set_stylebox(z, "ArZu", ar_zu)
	t.set_stylebox("focus", "ArZu", StyleBoxEmpty.new())
	t.set_font_size("font_size", "ArZu", 54)
	for z in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color"]:
		t.set_color(z, "ArZu", Color("f3d895"))
	var ar_b := StyleBoxFlat.new()           # #ar-bild: Rand gold-dunkel, Rundung 8
	ar_b.bg_color = Color(0, 0, 0, 0)
	ar_b.set_border_width_all(3)
	ar_b.border_color = Color("8a6a2a")
	ar_b.set_corner_radius_all(24)
	t.set_type_variation("ArBild", "Panel")
	t.set_stylebox("panel", "ArBild", ar_b)
	# ── Quest-Abschlussfenster (#77, abschluss.ts; Bilder gebacken aus .ez-abschluss: Kasten, Lohnfeld, Questpunkte, Wahlfeld aus/an, Okay; Ecken abgeschrägt) ──
	t.set_type_variation("AbKasten", "Panel")
	t.set_stylebox("panel", "AbKasten", box("ab_kasten", 45, 45, 45, 45, false))
	t.set_type_variation("AbLohn", "Panel")
	t.set_stylebox("panel", "AbLohn", box("ab_lohn", 24, 24, 24, 24, false))
	t.set_type_variation("AbPunkte", "Panel")
	t.set_stylebox("panel", "AbPunkte", box("ab_punkte", 27, 27, 27, 27, false))
	t.set_type_variation("AbWopt", "Panel")
	t.set_stylebox("panel", "AbWopt", box("ab_wopt", 27, 27, 27, 27, false))
	t.set_type_variation("AbWoptAn", "Panel")
	t.set_stylebox("panel", "AbWoptAn", box("ab_wopt_an", 27, 27, 27, 27, false))
	knopf(t, "AbOkay", box("ab_okay", 27, 27, 27, 27, false), Vector4(0, 0, 0, 0))
	for av in [["AbH2", cinzel, 51, "ffd36a"], ["AbTitel", cinzel, 42, "f3e3b5"], ["AbGlueck", load("res://hud/schrift/cormorant-garamond-latin-400-italic.woff2"), 38, "e9dcb8"],
			["AbLohnB", inter_f2, 40, "ffe7b0"], ["AbLohnS", inter, 34, "a8946a"], ["AbPunkteB", cinzel, 84, "ffd36a"], ["AbPunkteS", cinzel, 34, "e9cf8e"], ["AbPunkteEm", inter, 34, "cdb98a"],
			["AbWahlH3", cinzel, 38, "ffd36a"], ["AbWahlK", inter, 33, "a8946a"], ["AbWoptB", inter_f2, 36, "ffe7b0"], ["AbWoptS", inter, 33, "a8946a"], ["AbDanach", inter, 38, "cdb98a"],
			["AbBoden", inter, 38, "ffb48a"], ["AbOkayText", cinzel, 45, "ffe9a8"], ["AbStern", inter, 66, "ffd36a"]]:
		t.set_type_variation(av[0], "Label")
		t.set_font("font", av[0], av[1])
		t.set_font_size("font_size", av[0], av[2])
		t.set_color("font_color", av[0], Color(av[3]))
	# ── Wirkungsschilder (Original wirkanzeige.ts: Georgia 600 11 px #f3e6c4, Grund rgba(30,55,30,.85), Rand 1 px #8fbf6a, Radius 10, Zeit #cfe8b8) ──
	t.set_type_variation("WirkSchild", "Panel")
	var ws := StyleBoxFlat.new()
	ws.bg_color = Color(30.0 / 255.0, 55.0 / 255.0, 30.0 / 255.0, 0.85)
	ws.border_color = Color("8fbf6a")
	ws.set_border_width_all(3)
	ws.set_corner_radius_all(30)
	ws.shadow_color = Color(0, 0, 0, 0.5)
	ws.shadow_size = 6
	ws.shadow_offset = Vector2(0, 3)
	ws.content_margin_left = 6
	ws.content_margin_right = 24
	ws.content_margin_top = 3
	ws.content_margin_bottom = 3
	t.set_stylebox("panel", "WirkSchild", ws)
	var wirk_font: Font = load("res://hud/schrift/cormorant-garamond-latin-600-normal.woff2")
	for wv in [["WirkText", "f3e6c4"], ["WirkZeit", "cfe8b8"]]:
		t.set_type_variation(wv[0], "Label")
		t.set_font("font", wv[0], wirk_font)
		t.set_font_size("font_size", wv[0], 36)
		t.set_color("font_color", wv[0], Color(wv[1]))
	# ── Update-Band (updateband.ts: Grund #2a2012, Rand 1,5 px #c99a3c, Cinzel 700 13 px #ffe7b0, Zeit Inter 700 15 px #ffd36a; rot in der letzten Minute) ──
	for ub in [["UbBand", Color("c99a3c")], ["UbBandRot", Color("d0483a")]]:
		t.set_type_variation(ub[0], "Panel")
		var ubs := StyleBoxFlat.new()
		ubs.bg_color = Color(42.0 / 255.0, 32.0 / 255.0, 18.0 / 255.0, 0.97)
		ubs.border_color = ub[1]
		ubs.set_border_width_all(5)
		ubs.set_corner_radius_all(18)
		ubs.content_margin_left = 36
		ubs.content_margin_right = 36
		ubs.content_margin_top = 18
		ubs.content_margin_bottom = 21
		t.set_stylebox("panel", ub[0], ubs)
	for uv in [["UbTitel", cinzel, 39, "ffe7b0"], ["UbZeit", inter_f2, 45, "ffd36a"], ["UbZeitRot", inter_f2, 45, "ff8a76"], ["UbNeu", inter_f2, 36, "d8c69c"], ["UbSperre", inter_f2, 34, "ffb48a"]]:
		t.set_type_variation(uv[0], "Label")
		t.set_font("font", uv[0], uv[1])
		t.set_font_size("font_size", uv[0], uv[2])
		t.set_color("font_color", uv[0], Color(uv[3]))
	# ── Folgen-Balken (spielwelt.ts folgen: rgba(30,20,8,.82), Radius 8, Georgia 600 13 px #f3e3b5) ──
	t.set_type_variation("FolgBand", "Panel")
	var fb := StyleBoxFlat.new()
	fb.bg_color = Color(30.0 / 255.0, 20.0 / 255.0, 8.0 / 255.0, 0.82)
	fb.set_corner_radius_all(24)
	fb.content_margin_left = 30
	fb.content_margin_right = 30
	fb.content_margin_top = 12
	fb.content_margin_bottom = 12
	t.set_stylebox("panel", "FolgBand", fb)
	t.set_type_variation("FolgText", "Label")
	t.set_font("font", "FolgText", load("res://hud/schrift/cormorant-garamond-latin-600-normal.woff2"))
	t.set_font_size("font_size", "FolgText", 39)
	t.set_color("font_color", "FolgText", Color("f3e3b5"))
	t.set_type_variation("FolgZu", "Button")
	for fz in ["normal", "hover", "pressed", "focus", "disabled"]:
		t.set_stylebox(fz, "FolgZu", StyleBoxEmpty.new())
	t.set_font("font", "FolgZu", load("res://hud/schrift/inter-latin-600-normal.woff2"))
	t.set_font_size("font_size", "FolgZu", 39)
	t.set_color("font_color", "FolgZu", Color("f3e3b5"))
	t.set_color("font_hover_color", "FolgZu", Color("ffd36a"))
	# ── Boss-Wahl (bosswahl.ts; Karten und Knöpfe aus .tafel.bosswahl gebacken, Warnbänder als Flachboxen) ──
	t.set_type_variation("BwKarte", "Panel")
	t.set_stylebox("panel", "BwKarte", box("bw_karte", 27, 27, 27, 27, false))
	t.set_type_variation("BwKarteZuletzt", "Panel")
	t.set_stylebox("panel", "BwKarteZuletzt", box("bw_karte_zuletzt", 27, 27, 27, 27, false))
	knopf(t, "BwJa", box("bw_ja", 18, 18, 18, 18, false), Vector4(0, 0, 0, 0))
	knopf(t, "BwNein", box("bw_nein", 18, 18, 18, 18, false), Vector4(0, 0, 0, 0))
	for bt in [["BwSicher", Color(40.0 / 255.0, 80.0 / 255.0, 40.0 / 255.0, 0.35), Color("5e9a4e")], ["BwGefaehrlich", Color(110.0 / 255.0, 24.0 / 255.0, 18.0 / 255.0, 0.45), Color("c0483a")]]:
		t.set_type_variation(bt[0], "Panel")
		var bs := StyleBoxFlat.new()
		bs.bg_color = bt[1]
		bs.border_color = bt[2]
		bs.set_border_width_all(3)
		bs.set_corner_radius_all(9)
		t.set_stylebox("panel", bt[0], bs)
	for bv in [["BwTitel", cinzel, 49, "f6e2b0"], ["BwName", cinzel, 34, "ffe7b0"], ["BwText", inter, 26, "cdb98a"], ["BwEintritt", inter_f2, 26, "ffd36a"], ["BwEintrittFehlt", inter_f2, 26, "ff8a6a"],
			["BwSym", inter, 55, "e9dcb8"], ["BwTodKlSicher", inter_f2, 24, "a8e890"], ["BwTodKlGef", inter_f2, 24, "ff8a76"],
			["BwBandSicher", cinzel, 30, "a8e890"], ["BwBandGef", cinzel, 30, "ff8a76"], ["BwBandSichT", inter, 27, "cdeec0"], ["BwBandGefT", inter, 27, "f6d0c8"], ["BwBandGefGross", cinzel, 36, "ff8a76"],
			["BwJaText", cinzel, 30, "ffe0d8"], ["BwNeinText", cinzel, 30, "ffe7b0"], ["BwMerk", inter, 26, "cdb98a"]]:
		t.set_type_variation(bv[0], "Label")
		t.set_font("font", bv[0], bv[1])
		t.set_font_size("font_size", bv[0], bv[2])
		t.set_color("font_color", bv[0], Color(bv[3]))
	# ── Spielerkarte (welt.ts spielerKarte; Knöpfe der Tafel „.reihe button“ gebacken: haupt rot, normal dunkel, leise, warn) ──
	knopf(t, "SkHaupt", box("sk_haupt", 18, 18, 18, 18, false), Vector4(0, 0, 0, 0))
	knopf(t, "SkKnopf", box("sk_knopf", 18, 18, 18, 18, false), Vector4(0, 0, 0, 0))
	knopf(t, "SkLeise", box("sk_leise", 18, 18, 18, 18, false), Vector4(0, 0, 0, 0))
	knopf(t, "SkWarn", box("sk_warn", 18, 18, 18, 18, false), Vector4(0, 0, 0, 0))
	for sv in [["SkName", cinzel, 49, "f6e2b0"], ["SkKlein", inter, 25, "b9a57c"], ["SkHinweis", inter, 25, "a8966a"], ["SkBtn", cinzel, 30, "e6d3a3"], ["SkBtnHaupt", cinzel, 30, "fff3d2"], ["SkBtnLeise", cinzel, 27, "e6d3a3"], ["SkBtnWarn", cinzel, 27, "ffb4a0"], ["SkZeile", inter, 27, "d9c9a3"], ["SkWert", inter_f2, 27, "fff3cf"]]:
		t.set_type_variation(sv[0], "Label")
		t.set_font("font", sv[0], sv[1])
		t.set_font_size("font_size", sv[0], sv[2])
		t.set_color("font_color", sv[0], Color(sv[3]))
	# ── Admin-Menü (Entwicklerwerkzeug, Knöpfe mit Text aus den gebackenen Spielerkarten-Knöpfen) ──
	for ab in [["AdBtn", "sk_knopf", "e6d3a3"], ["AdBtnHaupt", "sk_haupt", "fff3d2"], ["AdBtnWarn", "sk_warn", "ffb4a0"]]:
		knopf(t, ab[0], box(ab[1], 18, 18, 18, 18, false), Vector4(33, 12, 33, 12))
		t.set_font("font", ab[0], cinzel)
		t.set_font_size("font_size", ab[0], 27)
		for fc in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color"]:
			t.set_color(fc, ab[0], Color(ab[2]))
		t.set_color("font_disabled_color", ab[0], Color(ab[2], 0.55))
	t.set_type_variation("AdKopf", "Label")
	t.set_font("font", "AdKopf", cinzel)
	t.set_font_size("font_size", "AdKopf", 30)
	t.set_color("font_color", "AdKopf", Color("c9a45a"))
	# ── Eingabefeld ──
	t.set_type_variation("Eingabe", "LineEdit")
	var ef := box("eingabe_feld", 24, 24, 24, 24, false)
	ef.content_margin_left = 21
	ef.content_margin_right = 15
	t.set_stylebox("normal", "Eingabe", ef)
	t.set_stylebox("focus", "Eingabe", getoent(ef, 1.18))
	t.set_stylebox("read_only", "Eingabe", getoent(ef, 0.8))
	var fehler := ResourceSaver.save(t, "res://hud/riftmere.tres")
	print("gespeichert riftmere.tres ", fehler)
	quit()
