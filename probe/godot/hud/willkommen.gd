extends Skala
## Willkommen-Bildschirm nach der Anmeldung – 1:1 nach realtime/client/willkommen.html + start.css (Entwurf 2000×923).
## Links Neuigkeiten (hud/daten/neuigkeiten.json), rechts Welt wählen, unten „Ins Spiel“. Besitzer: HUD.
## Ins Spiel: hat das Konto noch keinen Helden (Spielzustand.helden leer) → Figurenerstellung, sonst held_waehlen + beitreten.

const URL_DATENSCHUTZ := "https://riftmere.de/datenschutz.html"
const URL_IMPRESSUM := "https://riftmere.de/impressum.html"
var _inhalt: Control
var _menue: Control
var _geplant := false

func _ready() -> void:
	entwurf_hoehe = 923.0
	super._ready()
	neu_angeordnet.connect(_neu)
	Spielzustand.konto_geaendert.connect(_neu)
	Einstellungen.geaendert.connect(func(n): if n == "sprache": _neu())
	_neu()

func _neu() -> void:
	if _geplant:
		return
	_geplant = true
	_bauen.call_deferred()

func _name_text() -> String:
	var k = Spielzustand.konto
	if k is Dictionary:
		return String(k.get("name", k.get("email", "")).split("@")[0]) if String(k.get("name", k.get("email", ""))) != "" else Tx.t("Wanderer")
	return Tx.t("Wanderer")

func _bauen() -> void:
	_geplant = false
	for k in get_children():
		remove_child(k)
		k.queue_free()
	SStil.hintergrund(self, "res://hud/bilder/start_hintergrund.webp")
	var cx := size.x * 0.5
	var x0 := cx - 1000.0   # Entwurfsmitte
	_inhalt = Control.new()
	_inhalt.position = Vector2(x0, 0)
	_inhalt.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_inhalt)
	var c := _inhalt
	# Tafel, Ranken, Emblem
	SStil.panel(c, Rect2(512, 272, 976, 599), SStil.tafel())
	for r in [[504, 266, false, false], [1410, 266, true, false], [504, 799, false, true], [1410, 799, true, true]]:
		var t := TextureRect.new()
		t.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		t.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT
		t.texture = load("res://hud/bilder/start_ranken.webp")
		t.flip_h = r[2]
		t.flip_v = r[3]
		t.mouse_filter = Control.MOUSE_FILTER_IGNORE
		c.add_child(t)
		t.size = Vector2(86, 78)
		t.position = Vector2(r[0], r[1])
	# Kopf
	SStil.panel(c, Rect2(582, 327, 836, 58), SStil.kopfleiste())
	SStil.icon(c, "person", Vector2(598, 341), 30)
	var gruss := RichTextLabel.new()
	gruss.bbcode_enabled = true
	gruss.fit_content = true
	gruss.scroll_active = false
	gruss.position = Vector2(631, 341)
	gruss.size = Vector2(600, 36)
	gruss.add_theme_font_override("normal_font", SStil.titel())
	gruss.add_theme_font_override("bold_font", SStil.titel())
	gruss.add_theme_font_size_override("normal_font_size", 23)
	gruss.add_theme_font_size_override("bold_font_size", 23)
	gruss.add_theme_color_override("default_color", SStil.PERGAMENT)
	gruss.text = "%s [color=#f3d895][b]%s[/b][/color]!" % [Tx.t("Willkommen,"), _name_text().replace("[", "[lb]")]
	gruss.mouse_filter = Control.MOUSE_FILTER_IGNORE
	c.add_child(gruss)
	var sym := [["post", Tx.t("Nachrichten"), _post], ["zahnrad", Tx.t("Einstellungen"), _einstellungen], ["abmelden", Tx.t("Abmelden"), func(): Konto.abmelden()]]
	var bx := 1270.0
	for s in sym:
		var b := Button.new()
		b.position = Vector2(bx, 336)
		b.size = Vector2(40, 40)
		b.focus_mode = Control.FOCUS_NONE
		b.tooltip_text = s[1]
		for k in ["normal", "hover", "pressed", "focus"]:
			b.add_theme_stylebox_override(k, SStil.rund_box())
		b.pressed.connect(s[2])
		c.add_child(b)
		var ic := SStil.icon(b, s[0], Vector2(10, 10), 20)
		ic.set_meta("b", true)
		bx += 49.0
	# Spalten
	_kasten(c, Rect2(551, 401, 560, 323), "neuigkeiten", Tx.t("Neuigkeiten"))
	_kasten(c, Rect2(1128, 401, 320, 323), "welt", Tx.t("Welt wählen"))
	_neuigkeiten(c)
	_welten(c)
	# Ins Spiel
	var ins := SStil.knopf(c, Rect2(808, 740, 384, 66), "", 26)
	ins.text = Tx.t("Ins Spiel")
	var tb := SStil.titel().get_string_size(ins.text, HORIZONTAL_ALIGNMENT_LEFT, -1, 26).x
	SStil.icon(c, "insspiel", Vector2(1000.0 - tb * 0.5 - 38.0, 757), 26, SStil.GOLD_HELL)
	ins.add_theme_constant_override("outline_size", 0)
	ins.text = "      " + ins.text if false else ins.text
	ins.pressed.connect(_ins_spiel)
	# Fußzeile
	var fz := HBoxContainer.new()
	fz.position = Vector2(850, 868)
	fz.add_theme_constant_override("separation", 6)
	for l in [[Tx.t("Impressum"), URL_IMPRESSUM], [Tx.t("Datenschutz"), URL_DATENSCHUTZ]]:
		var lb := LinkButton.new()
		lb.text = l[0]
		lb.add_theme_font_override("font", SStil.schrift())
		lb.add_theme_font_size_override("font_size", 16)
		lb.add_theme_color_override("font_color", Color(0.72, 0.67, 0.56))
		lb.pressed.connect(func(): OS.shell_open(l[1]))
		fz.add_child(lb)
	c.add_child(fz)
	fz.position.x = 1000.0 - 90.0
	# Sprache oben rechts (DE | EN)
	var sp := HBoxContainer.new()
	sp.position = Vector2(size.x - 190 - x0, 20)
	sp.add_theme_constant_override("separation", 8)
	for s in [["de", "DE"], ["en", "EN"]]:
		var b := Button.new()
		b.text = s[1]
		b.custom_minimum_size = Vector2(80, 50)
		b.focus_mode = Control.FOCUS_NONE
		b.toggle_mode = true
		b.button_pressed = Einstellungen.sprache == s[0]
		b.add_theme_font_override("font", SStil.titel())
		b.add_theme_font_size_override("font_size", 20)
		for k in ["normal", "hover", "pressed", "focus"]:
			b.add_theme_stylebox_override(k, SStil.knopf_dunkel())
		b.add_theme_color_override("font_color", SStil.PERGAMENT)
		b.add_theme_color_override("font_pressed_color", SStil.GOLD_HELL)
		b.pressed.connect(func(): Einstellungen.sprache = s[0])
		sp.add_child(b)
	add_child(sp)
	# Emblem zuletzt (liegt über der Tafel)
	var em := TextureRect.new()
	em.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	em.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT
	em.texture = load("res://hud/bilder/start_emblem.webp")
	em.mouse_filter = Control.MOUSE_FILTER_IGNORE
	c.add_child(em)
	em.size = Vector2(92, 96)
	em.position = Vector2(954, 232)

func _kasten(c: Control, r: Rect2, icon: String, titel: String) -> void:
	SStil.panel(c, r, SStil.kasten())
	SStil.icon(c, icon, r.position + Vector2(14, 14), 24)
	SStil.text(c, titel, r.position + Vector2(48, 14), SStil.titel(), 17, SStil.PERGAMENT)
	var l := ColorRect.new()
	l.color = Color(0.85, 0.7, 0.37, 0.3)
	l.position = r.position + Vector2(14, 44)
	l.size = Vector2(r.size.x - 28, 1)
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	c.add_child(l)

func _neuigkeiten(c: Control) -> void:
	var f := FileAccess.open("res://hud/daten/neuigkeiten.json", FileAccess.READ)
	if f == null:
		return
	var d = JSON.parse_string(f.get_as_text())
	if not (d is Dictionary):
		return
	var klip := Control.new()
	klip.position = Vector2(565, 453)
	klip.size = Vector2(530, 262)
	klip.clip_contents = true
	klip.mouse_filter = Control.MOUSE_FILTER_PASS
	c.add_child(klip)
	var y := 2.0
	var erster := true
	var en := Einstellungen.sprache == "en"
	for n in d.get("neuigkeiten", []):
		var h := 100.0 if erster else 82.0
		var tx := 124.0 if not erster else 130.0
		var item := Control.new()
		item.position = Vector2(0, y)
		item.size = Vector2(530, h)
		klip.add_child(item)
		if erster:
			SStil.panel(item, Rect2(0, 0, 530, 122), SStil.box([
				{"inset": 0, "radius": 9, "fill": SStil.GOLD},
				{"inset": 1, "radius": 8, "fill": [Color(0.17, 0.14, 0.09), Color(0.09, 0.075, 0.05)]}], 40, 12, "neuester"))
			h = 122.0
		var bx := 11.0 if erster else 0.0
		var by := 10.0 if erster else 6.0
		var bild := TextureRect.new()
		bild.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		bild.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
		bild.texture = load("res://hud/bilder/start_%s.webp" % String(n.get("bild", "kristall")))
		item.add_child(bild)
		bild.size = Vector2(106, 70)
		bild.position = Vector2(bx, by)
		var tt := String(n.get("titel", ""))
		var tbr := 345.0
		var tp := ("\u2003\u2003 " if erster else "") + tt
		var th: float = SStil.titel().get_multiline_string_size(tp, HORIZONTAL_ALIGNMENT_LEFT, tbr, 16).y
		SStil.text(item, tp, Vector2(bx + 118, by - 3), SStil.titel(), 16, SStil.GOLD_HELL, tbr)
		if erster:
			SStil.panel(item, Rect2(bx + 118, by + 1, 30, 13), SStil.box([{"inset": 0, "radius": 3, "fill": [Color("ffe7a8"), Color("d9ad55")]}], 16, 3, "neu"))
			SStil.text(item, "NEU", Vector2(bx + 122, by - 1), SStil.klein(), 9, Color("1a1208"))
		var auf_t := String(n.get("aufhaenger", ""))
		var ah: float = SStil.schrift().get_multiline_string_size(auf_t, HORIZONTAL_ALIGNMENT_LEFT, tbr, 15).y
		SStil.text(item, auf_t, Vector2(bx + 118, by + th), SStil.schrift(), 15, SStil.TEXT, tbr)
		SStil.text(item, Tx.t("Weiterlesen ›"), Vector2(bx + 118, by + th + ah + 1), SStil.klein(), 11, SStil.GOLD)
		SStil.text(item, _datum(String(n.get("datum", ""))), Vector2(446, by), SStil.schrift(), 13, SStil.LEISE, 70, HORIZONTAL_ALIGNMENT_RIGHT)
		var hoch := maxf(h, by + th + ah + 22.0)
		if erster:
			hoch = 122.0
		y += hoch + 8.0
		if not erster:
			var l := ColorRect.new()
			l.color = Color(0.85, 0.7, 0.37, 0.18)
			l.position = Vector2(0, y - 5)
			l.size = Vector2(520, 1)
			klip.add_child(l)
		erster = false

func _datum(iso: String) -> String:
	var t := iso.split("-")
	if t.size() < 3:
		return iso
	var mon_de := ["", "Jan.", "Feb.", "März", "Apr.", "Mai", "Juni", "Juli", "Aug.", "Sept.", "Okt.", "Nov.", "Dez."]
	var mon_en := ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
	var m := int(t[1])
	return ("%d %s" % [int(t[2]), mon_en[m]]) if Einstellungen.sprache == "en" else ("%d. %s" % [int(t[2]), mon_de[m]])

func _welten(c: Control) -> void:
	var r := Rect2(1141, 454, 294, 43)
	SStil.panel(c, r, SStil.box([
		{"inset": 0, "radius": 10, "fill": SStil.GOLD},
		{"inset": 1, "radius": 9, "fill": [Color(0.27, 0.18, 0.47), Color(0.12, 0.08, 0.2)]}], 40, 12, "welt_an"))
	var p := Panel.new()
	p.position = Vector2(1155, 470)
	p.size = Vector2(12, 12)
	var sb := StyleBoxFlat.new()
	sb.bg_color = SStil.GOLD
	sb.border_color = SStil.GOLD
	sb.set_border_width_all(2)
	sb.set_corner_radius_all(6)
	p.add_theme_stylebox_override("panel", sb)
	p.mouse_filter = Control.MOUSE_FILTER_IGNORE
	c.add_child(p)
	SStil.text(c, "Riftmere 1", Vector2(1173, 465), SStil.titel(), 17, SStil.GOLD)
	SStil.text(c, Tx.t("Alle Welten teilen dein Konto: Held, Inventar, Bank und Quests nimmst du überallhin mit."), Vector2(1143, 507), SStil.schrift(), 12, SStil.LEISE, 292)

func _post() -> void:
	_popup(Tx.t("Nachrichten"), Tx.t("Keine neuen Nachrichten."), false)

func _einstellungen() -> void:
	_popup(Tx.t("Einstellungen"), "", true)

func _popup(titel: String, text: String, konto: bool) -> void:
	if _menue and is_instance_valid(_menue):
		_menue.queue_free()
		_menue = null
		return
	var m := Control.new()
	_menue = m
	m.position = Vector2(1000 + (size.x * 0.5 - 1000.0), 0)
	_inhalt.add_child(m)
	m.position = Vector2.ZERO
	var r := Rect2(1146, 392, 300, 230 if konto else 110)
	SStil.panel(m, r, SStil.box([
		{"inset": 0, "radius": 10, "fill": SStil.GOLD},
		{"inset": 1, "radius": 9, "fill": Color("15120f")}], 40, 12, "menue"))
	SStil.text(m, titel, r.position + Vector2(16, 12), SStil.titel(), 16, SStil.GOLD)
	if not konto:
		SStil.text(m, text, r.position + Vector2(16, 44), SStil.schrift(), 15, SStil.LEISE, 268)
		return
	var del := Button.new()
	del.text = Tx.t("Konto löschen …")
	del.position = r.position + Vector2(16, 48)
	del.size = Vector2(160, 36)
	del.focus_mode = Control.FOCUS_NONE
	del.add_theme_font_override("font", SStil.schrift())
	del.add_theme_font_size_override("font_size", 15)
	del.add_theme_color_override("font_color", Color("e58a7e"))
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0, 0, 0, 0)
	sb.border_color = Color("a0463c")
	sb.set_border_width_all(1)
	sb.set_corner_radius_all(6)
	for k in ["normal", "hover", "pressed", "focus"]:
		del.add_theme_stylebox_override(k, sb)
	m.add_child(del)
	var form := Control.new()
	form.visible = false
	m.add_child(form)
	var info := SStil.text(form, Tx.t("Konto endgültig löschen? Held, Inventar, Bank, Fortschritt, Freunde – alles wird sofort gelöscht. Das lässt sich nicht rückgängig machen."), r.position + Vector2(16, 92), SStil.schrift(), 14, SStil.LEISE, 268)
	var pw := LineEdit.new()
	pw.secret = true
	pw.placeholder_text = Tx.t("Passwort zur Bestätigung")
	pw.position = r.position + Vector2(16, 170)
	pw.size = Vector2(268, 32)
	pw.add_theme_font_override("font", SStil.schrift())
	pw.add_theme_font_size_override("font_size", 16)
	form.add_child(pw)
	var jetzt := Button.new()
	jetzt.text = Tx.t("Endgültig löschen")
	jetzt.position = r.position + Vector2(16, 208)
	jetzt.size = Vector2(268, 34)
	jetzt.focus_mode = Control.FOCUS_NONE
	var sb2 := sb.duplicate()
	sb2.bg_color = Color("8a2c22")
	sb2.border_color = Color("c25a4c")
	for k in ["normal", "hover", "pressed", "focus"]:
		jetzt.add_theme_stylebox_override(k, sb2)
	jetzt.add_theme_font_override("font", SStil.schrift())
	jetzt.add_theme_font_size_override("font_size", 15)
	jetzt.pressed.connect(func(): Netz.konto_loeschen(pw.text))
	form.add_child(jetzt)
	del.pressed.connect(func(): form.visible = true; del.visible = false)
	# Panel höher, wenn das Formular offen ist
	del.pressed.connect(func(): (m.get_child(0) as Panel).size.y = 258)

func _ins_spiel() -> void:
	var h = Spielzustand.get("helden")
	if h is Array and not h.is_empty():
		Netz.held_waehlen((h[0] as Dictionary).get("id"))
		Netz.beitreten()
	else:
		var s: Node = load("res://hud/figurenwahl.tscn").instantiate()
		get_parent().add_child(s)
		queue_free()
