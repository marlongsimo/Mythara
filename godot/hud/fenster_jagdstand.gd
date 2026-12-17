extends RFenster
## Jagdauftrag als Seitenfenster wie Rucksack/Ausrüstung (Nutzer 17.12.): öffnet und schließt per Tipp auf das Jagdsymbol der Leiste,
## sitzt an derselben Stelle im selben Rahmen. Inhalt wie die Ansicht „stand“ von fenster_jagd.gd: laufender Auftrag (Gegnerbild, Name,
## Fortschritt, Bonus), Jagdmarken, Abbrechen mit Rückfrage. Die Jagdtafel (Angebote, Gespräch, Laden) bleibt in fenster_jagd.gd. Besitzer: HUD.
static func themed() -> bool: return true
static func titel() -> String: return "Jagdauftrag"
const P := 3.0
var _frage := false

func _init() -> void:
	elem = Vector2(177.0, 232.5)   # wie der Rucksack

func _ready() -> void:
	super()
	if Spielzustand.has_signal("jagd_geaendert"):
		Spielzustand.jagd_geaendert.connect(func(): if is_inside_tree(): _neu())

func _neu() -> void:
	for c in inhalt.get_children():
		if c.has_meta("jagd"):
			c.queue_free()
	_inhalt_bauen()

func _inhalt_bauen() -> void:
	var b := elem.x
	var A = Spielzustand.jagd.get("auftrag")
	var marken := int(Spielzustand.jagd.get("marken", 0))
	_text("BwName", Tx.t("Jagdauftrag"), Vector2(10.0, 9.0), b - 50.0, Color("f3d895"), 16.0, HORIZONTAL_ALIGNMENT_LEFT)
	if not (A is Dictionary) or (A as Dictionary).is_empty():
		_text("BwText", Tx.t("Du hast gerade keinen Auftrag. An den Jagdtafeln in Weidenhain, Grauwacht und Glutbrunn gibt die Jagdmeisterin welche aus."), Vector2(12.0, 46.0), b - 24.0, Color("cdb98a"), 70.0)
		_text("BwName", Tx.t("✦ %d Jagdmarken") % marken, Vector2(12.0, 130.0), b - 24.0, Color("ffcf6a"))
		return
	var t := load("res://hud/fenster_jagd.gd").gegner_bild(String(A.get("typ", ""))) as Texture2D
	if t != null:
		var tr := TextureRect.new()
		tr.texture = t
		tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		tr.position = Vector2(b * 0.5 - 30.0, 34.0) * P
		tr.size = Vector2(60.0, 60.0) * P
		tr.mouse_filter = Control.MOUSE_FILTER_IGNORE
		_dazu(tr)
	_text("BwName", String(A.get("name", "")), Vector2(10.0, 98.0), b - 20.0)
	_balken(Rect2(22.0, 117.0, b - 44.0, 15.0), int(A.get("ist", 0)), int(A.get("soll", 1)))
	_text("BwText", Tx.t("Bonus: ×1,5 Kampf-XP je Treffer"), Vector2(10.0, 137.0), b - 20.0, Color("b9a57c"))
	_text("BwName", Tx.t("✦ %d Jagdmarken") % marken, Vector2(10.0, 153.0), b - 20.0, Color("ffcf6a"))
	var frei := bool(Spielzustand.jagd.get("abbruchFrei", false))
	var kosten := 0 if frei else _abbruch_marken()
	if _frage:
		_text("BwText", Tx.t("Auftrag „%s“ wirklich abbrechen?") % String(A.get("name", "")), Vector2(10.0, 172.0), b - 20.0, Color("ffd0c0"), 22.0)
		_knopf(Rect2(10.0, 198.0, (b - 28.0) * 0.5, 24.0), Tx.t("Weiter jagen"), false, func(): _frage = false; _neu())
		_knopf(Rect2(18.0 + (b - 28.0) * 0.5, 198.0, (b - 28.0) * 0.5, 24.0), Tx.t("Ja, abbrechen"), true, func():
			Netz.jagd_senden({"tat": "abbrechen"})
			_frage = false)
	else:
		var text := (Tx.t("Abbrechen (%d Jagdmarken)") % kosten) if kosten > 0 else Tx.t("Abbrechen (kostenlos)")
		_knopf(Rect2(14.0, 192.0, b - 28.0, 26.0), text, true, func():
			if kosten > 0 and marken < kosten:
				Spielzustand.chat_hinzufuegen({"von": "", "text": "Zum Abbrechen brauchst du %d Jagdmarken – oder du wartest, dann geht es kostenlos. | You need %d hunt marks to cancel – or wait, then it is free." % [kosten, kosten], "zeit": Time.get_unix_time_from_system() * 1000.0, "kanal": "system", "id": -1})
				return
			_frage = true
			_neu())

func _dazu(c: Control) -> void:
	c.set_meta("jagd", true)
	inhalt.add_child(c)

func _text(variante: String, text: String, pos: Vector2, breite: float, farbe := Color(), hoehe := 14.0, ausr := HORIZONTAL_ALIGNMENT_CENTER) -> Label:
	var l := RTafel.label(variante, text, pos, breite, ausr)
	if farbe != Color():
		l.add_theme_color_override("font_color", farbe)
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.size.y = hoehe * P
	_dazu(l)
	return l

func _balken(r: Rect2, ist: int, soll: int) -> void:
	var c := Control.new()
	c.position = r.position * P
	c.size = r.size * P
	c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var teil := clampf(float(ist) / maxf(1.0, float(soll)), 0.0, 1.0)
	c.draw.connect(func():
		var sb := StyleBoxFlat.new()
		sb.bg_color = Color("1a140d")
		sb.border_color = Color("5a4528")
		sb.set_border_width_all(3)
		sb.set_corner_radius_all(int(c.size.y * 0.5))
		c.draw_style_box(sb, Rect2(Vector2.ZERO, c.size))
		if teil > 0.0:
			var f := StyleBoxFlat.new()
			f.bg_color = Color("ffb84a")
			f.set_corner_radius_all(int(c.size.y * 0.5))
			c.draw_style_box(f, Rect2(Vector2(3, 3), Vector2((c.size.x - 6.0) * teil, c.size.y - 6.0))))
	_dazu(c)
	_text("BwText", "%d / %d" % [ist, soll], Vector2(r.position.x, r.position.y + 1.0), r.size.x, Color("fff3d2"), r.size.y)

func _knopf(r: Rect2, text: String, rot: bool, tat: Callable) -> void:
	var k := RTafel.knopf("BwJa" if rot else "BwNein", r, 3.0)
	k.text = text
	k.clip_text = true
	if text.length() > 22:
		k.add_theme_font_size_override("font_size", int(theme.get_font_size("font_size", "BwJa" if rot else "BwNein") * 0.8))
	k.pressed.connect(tat)
	_dazu(k)

func _abbruch_marken() -> int:
	var f := FileAccess.open("res://netz/jagd.json", FileAccess.READ)
	if f:
		var d = JSON.parse_string(f.get_as_text())
		if d is Dictionary:
			return int(d.get("abbruch_marken", 5))
	return 5
