extends Control
## Einstellungen wie im Live-Spiel (hud.ts menueTafel, index.html „#ez-konto .tafel.menue“): dunkle Tafel mit Goldrand mitten im Bild,
## Spiel dahinter abgedunkelt. Links sechs Schalter (XP-Drops, Dächer, Musik, Kampfeffekte, Kamerawackeln, Grafik), rechts die Sprachzeile,
## Welt, Bilder prüfen, Blockierte Spieler, Fehler melden und „Abmelden“ mit dem Kontonamen; unten Riftmere · Datenschutz · Impressum.
## Dächer/Lautstärke laufen über Einstellungen.*, die übrigen Schalter über user://hud_einstellungen.cfg (Einstellungen kennt sie noch nicht).
## Zusätzlich (nicht im Live-Spiel): Fußzeilen-Link „Konto löschen“ → Passwort → Netz.konto_loeschen(pw). Besitzer: HUD.

signal schliessen

static func titel() -> String: return "Einstellungen"
static func groesse() -> Vector2: return Vector2(682, 461)   # 40 mehr als live: eigene Zeile „Konto löschen“ (Apple-Pflicht)

const URL_DATENSCHUTZ := "https://riftmere.de/datenschutz.html"
const URL_IMPRESSUM := "https://riftmere.de/impressum.html"
const DATEI := "user://hud_einstellungen.cfg"
const LX := 17.0         # linke Spalte (Fenster-Koordinaten)
const RX := 348.5        # rechte Spalte
const SB := 317.0        # Spaltenbreite
const ZH := 43.3         # Zeilenhöhe
const ZP := 50.7         # Zeilenabstand
const ROT := Color("e9dcb8")
var _wurzel: Control
var _overlay: ColorRect
var _loeschen := false
var _lf: Control

# ── Einstellungen (zusätzlich zu Einstellungen.*) ──
static func cfg_lesen(key: String, vorgabe):
	var cf := ConfigFile.new()
	if cf.load(DATEI) == OK:
		return cf.get_value("anzeige", key, vorgabe)
	return vorgabe

static func cfg_schreiben(key: String, wert) -> void:
	var cf := ConfigFile.new()
	cf.load(DATEI)
	cf.set_value("anzeige", key, wert)
	cf.save(DATEI)

static func musik_an() -> bool:
	return Einstellungen.lautstaerke > 0.001

static func musik_setzen(an: bool) -> void:
	if an:
		Einstellungen.lautstaerke = clampf(float(cfg_lesen("lautstaerke_vor", 0.8)), 0.05, 1.0)
	else:
		if Einstellungen.lautstaerke > 0.001:
			cfg_schreiben("lautstaerke_vor", Einstellungen.lautstaerke)
		Einstellungen.lautstaerke = 0.0

## Schalter: [Schlüssel, deutscher Text, Zustand, Umschalten]
func _schalter() -> Array:
	return [
		["drops", "XP-Drops anzeigen", bool(cfg_lesen("drops", true)), func(): cfg_schreiben("drops", not bool(cfg_lesen("drops", true)))],
		["daecher", "Dächer immer ausblenden", Einstellungen.daecher_aus, func(): Einstellungen.daecher_aus = not Einstellungen.daecher_aus],
		["musik", "Musik", musik_an(), func(): musik_setzen(not musik_an())],
		["fx", "Kampfeffekte (Partikel)", bool(cfg_lesen("fx", true)), func(): cfg_schreiben("fx", not bool(cfg_lesen("fx", true)))],
		["wackeln", "Kamerawackeln", bool(cfg_lesen("wackeln", true)), func(): cfg_schreiben("wackeln", not bool(cfg_lesen("wackeln", true)))],
		["grafik", "Grafik", String(cfg_lesen("grafik", "scharf")) == "scharf", func(): cfg_schreiben("grafik", "fluessig" if String(cfg_lesen("grafik", "scharf")) == "scharf" else "scharf")],
	]

static func konto_name() -> String:
	var k = Spielzustand.get("konto")
	if k is Dictionary:
		var n := String(k.get("name", k.get("benutzername", "")))
		if n == "":
			n = String(k.get("email", "")).split("@")[0]
		return n
	return ""

# ── Bausteine ──
## abgeschrägte Zeile (.schalter/.weltknopf/.abmelden): 1,5 px Rand, Füllung #1f1810 → #120d08 von links nach rechts
class Zeile extends Control:
	var rand := Color("6d5632")
	var f := 6.5
	var klick := Callable()
	var gesperrt := false
	static func _poly(r: Rect2, c: float) -> PackedVector2Array:
		var p := r.position
		var s := r.size
		return PackedVector2Array([p + Vector2(c, 0), p + Vector2(s.x - c, 0), p + Vector2(s.x, c), p + Vector2(s.x, s.y - c),
			p + Vector2(s.x - c, s.y), p + Vector2(c, s.y), p + Vector2(0, s.y - c), p + Vector2(0, c)])
	func _draw() -> void:
		draw_colored_polygon(_poly(Rect2(Vector2.ZERO, size), f), rand)
		var inn := Rect2(Vector2(1.5, 1.5), size - Vector2(3, 3))
		var pts := _poly(inn, maxf(f - 1.5, 1.0))
		var cs := PackedColorArray()
		for v in pts:
			cs.append(Color("1f1810").lerp(Color("120d08"), clampf((v.x - inn.position.x) / inn.size.x, 0.0, 1.0)))
		draw_polygon(pts, cs)
	func _gui_input(e: InputEvent) -> void:
		if klick.is_valid() and not gesperrt and e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
			klick.call()

## Schalterbahn 43 × 24 mit Knopf
class Regler extends Control:
	var an := false
	func _draw() -> void:
		var r := size.y * 0.5
		var rect := Rect2(Vector2(0.75, 0.75), size - Vector2(1.5, 1.5))
		if an:
			GhBau.stadion(self, rect, Color("5fa045"), Color("2f6a22"), Color("8fcf66"), 1.0)
		else:
			GhBau.stadion(self, rect, Color("3a2e1c"), Color("3a2e1c"), Color("6d5632"), 1.2)
		var kr := 8.9
		var kx := size.x - 12.3 if an else 10.6
		draw_circle(Vector2(kx, r), kr, Color("fff3d2") if an else Color("cbb98f"))

func _ready() -> void:
	var inh := get_parent()
	if inh is Control:
		set_position(-(inh as Control).position)
	size = groesse()
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	var lf := inh.get_parent() if inh else null
	if lf is LederFenster:
		_lf = lf
		for k in lf.get_children():
			if k != inh:
				k.visible = false   # kein Leder: die Tafel zeichnet dieses Fenster selbst
		# Abdunkelung hinter dem Fenster, über dem ganzen Bild; Tippen daneben schließt
		var hud := lf.get_parent()
		if hud is Control:
			_overlay = ColorRect.new()
			_overlay.color = Color(0.03, 0.02, 0.04, 0.7)
			_overlay.size = (hud as Control).size
			_overlay.mouse_filter = Control.MOUSE_FILTER_STOP
			_overlay.gui_input.connect(func(e):
				if e is InputEventMouseButton and e.pressed:
					schliessen.emit())
			hud.add_child(_overlay)
			hud.move_child(_overlay, lf.get_index())
			tree_exiting.connect(func():
				if _overlay and is_instance_valid(_overlay):
					_overlay.queue_free())
	_bauen()

func _unhandled_key_input(e: InputEvent) -> void:
	if e is InputEventKey and e.pressed and e.keycode == KEY_ESCAPE:
		schliessen.emit()
		get_viewport().set_input_as_handled()

func _neu() -> void:
	_bauen.call_deferred()

func _bauen() -> void:
	if _wurzel and is_instance_valid(_wurzel):
		_wurzel.queue_free()
	_wurzel = Control.new()
	_wurzel.size = size
	_wurzel.mouse_filter = Control.MOUSE_FILTER_STOP
	add_child(_wurzel)
	# Tafel: Verlauf #261d12 → #16100a, Rand #c99a3c, innen im Abstand 6 eine dünne Linie
	var tafel := Control.new()
	tafel.size = size
	tafel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	tafel.draw.connect(func():
		# Füllung Zeile für Zeile (Verlauf #261d12 → #16100a), an den Ecken abgerundet
		var rr := 13.0
		var h := tafel.size.y
		for y in int(h):
			var t := (y + 0.5) / h
			var dy := rr - (y + 0.5) if y < rr else ((y + 0.5) - (h - rr) if y + 0.5 > h - rr else 0.0)
			var ins := rr - sqrt(maxf(rr * rr - dy * dy, 0.0)) if dy > 0.0 else 0.0
			tafel.draw_rect(Rect2(Vector2(ins, y), Vector2(tafel.size.x - 2.0 * ins, 1)), Color("261d12").lerp(Color("16100a"), t))
		var sb := StyleBoxFlat.new()
		sb.draw_center = false
		sb.border_color = Color("c99a3c")
		sb.set_border_width_all(1)
		sb.set_corner_radius_all(int(rr))
		tafel.draw_style_box(sb, Rect2(Vector2.ZERO, tafel.size))
		var l := StyleBoxFlat.new()
		l.draw_center = false
		l.border_color = Color(0.576, 0.416, 0.18, 0.95)
		l.set_border_width_all(1)
		l.set_corner_radius_all(10)
		tafel.draw_style_box(l, Rect2(Vector2(6, 6), tafel.size - Vector2(12, 12))))
	_wurzel.add_child(tafel)
	var t := GhBau.lbl_m(_wurzel, Tx.t("Konto löschen") if _loeschen else Tx.t("Einstellungen").to_upper(), 16.7, 26.5, GhBau.cinzel_abstand(1), 20, Color("f6e2b0"))
	t.add_theme_color_override("font_shadow_color", Color("1c120a"))
	t.add_theme_constant_override("shadow_offset_y", 2)
	GhBau.kopflinie(_wurzel, 48.3, 17.0, 675.0, 362.7)
	_schliessknopf()
	if _loeschen:
		_bau_loeschen()
		return
	# ── linke Spalte: Schalter ──
	var liste := _schalter()
	for i in liste.size():
		var e: Array = liste[i]
		var z := Zeile.new()
		z.set_position(Vector2(LX, 61.0 + i * ZP))
		z.size = Vector2(SB, ZH)
		var an: bool = e[2]
		var tun: Callable = e[3]
		z.klick = func(): tun.call(); _neu()
		_wurzel.add_child(z)
		var l := GhBau.lbl_m(z, Tx.t(e[1]), 13.0, ZH * 0.5, GhBau.inter(), 15, ROT)
		if e[0] == "grafik":
			GhBau.lbl_m(z, "scharf" if an else "flüssig", 13.0 + l.get_minimum_size().x + 7.0, ZH * 0.5, GhBau.inter600(), 13, Color("ffe08a"))
		var r := Regler.new()
		r.an = an
		r.size = Vector2(43.3, 23.8)
		r.position = Vector2(SB - 13.0 - 43.3, (ZH - 23.8) * 0.5)
		r.mouse_filter = Control.MOUSE_FILTER_IGNORE
		z.add_child(r)
	# ── rechte Spalte ──
	_sprachzeile()
	var weltz := [["Welt", "Riftmere 1", true], ["Bilder prüfen", "", true], ["Blockierte Spieler", "0", true]]
	var konto := konto_name()
	weltz.append(["Fehler melden", "" if konto != "" else Tx.t("Nur mit Konto"), konto != ""])
	for i in weltz.size():
		var w: Array = weltz[i]
		var z := Zeile.new()
		z.set_position(Vector2(RX, 135.7 + i * ZP))
		z.size = Vector2(SB, ZH)
		z.gesperrt = not w[2]
		z.mouse_filter = Control.MOUSE_FILTER_STOP
		z.modulate = Color(1, 1, 1, 1.0 if w[2] else 0.5)
		_wurzel.add_child(z)
		GhBau.lbl_m(z, Tx.t(w[0]), 13.0, ZH * 0.5, GhBau.inter(), 15, ROT)
		var wert: String = w[1]
		if wert != "":
			if i == 3:   # „Nur mit Konto“ (Fehler melden): klein, gedämpft
				GhBau.lbl_m(z, wert, 0, ZH * 0.5, GhBau.inter(), 13, GhBau.TEXT_GEDAEMPFT, SB - 13.0 - 22.0, HORIZONTAL_ALIGNMENT_RIGHT)
			else:
				GhBau.lbl_m(z, wert, 0, ZH * 0.5, GhBau.cinzel(), 14, Color("f0d48a"), SB - 13.0 - 26.0, HORIZONTAL_ALIGNMENT_RIGHT)
		var ch := Control.new()
		ch.position = Vector2(SB - 18.0, ZH * 0.5 - 6)
		ch.size = Vector2(8, 12)
		ch.mouse_filter = Control.MOUSE_FILTER_IGNORE
		ch.draw.connect(func(): ch.draw_polyline(PackedVector2Array([Vector2(1.5, 1.5), Vector2(6.0, 6.0), Vector2(1.5, 10.5)]), Color("c9a24f"), 1.8, true))
		z.add_child(ch)
	# Abmelden mit Kontoname
	var ab := Zeile.new()
	ab.set_position(Vector2(RX, 135.7 + 4 * ZP))
	ab.size = Vector2(SB, ZH)
	ab.rand = Color("c99a3c")
	ab.klick = func(): Konto.abmelden()
	_wurzel.add_child(ab)
	GhBau.lbl_m(ab, Tx.t("Abmelden") if konto != "" else Tx.t("Anmelden"), 13.0, ZH * 0.5, GhBau.cinzel_abstand(1), 15, Color("ffe7b0"))
	if konto != "":
		GhBau.lbl_m(ab, konto, 0, ZH * 0.5, GhBau.inter(), 13, GhBau.TEXT_LEISE, SB - 13.0, HORIZONTAL_ALIGNMENT_RIGHT)
	# Konto löschen: eigene, deutlich sichtbare Zeile (Apple verlangt das Löschen in der App)
	var del := Zeile.new()
	del.set_position(Vector2(RX, 135.7 + 5 * ZP))
	del.size = Vector2(SB, ZH)
	del.rand = Color("a0463c")
	del.klick = func():
		_loeschen = true
		_neu()
	_wurzel.add_child(del)
	GhBau.lbl_m(del, Tx.t("Konto löschen"), 13.0, ZH * 0.5, GhBau.cinzel_abstand(1), 15, Color("ff9a8a"))
	_fusszeile()

func _sprachzeile() -> void:
	var z := Control.new()
	z.set_position(Vector2(RX, 54.0))
	z.size = Vector2(SB, 58.3)
	z.mouse_filter = Control.MOUSE_FILTER_IGNORE
	z.draw.connect(func():
		var sb := StyleBoxFlat.new()
		sb.bg_color = Color("18110b")
		sb.border_color = Color("4a3a1c")
		sb.set_border_width_all(1)
		sb.set_corner_radius_all(10)
		z.draw_style_box(sb, Rect2(Vector2.ZERO, z.size)))
	_wurzel.add_child(z)
	var sp := Tx.t("Sprache") + ": " + ("English" if Einstellungen.sprache == "en" else "Deutsch")
	var l := Label.new()
	l.text = sp
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.position = Vector2(14, 8)
	l.size = Vector2(110, 44)
	l.add_theme_font_override("font", GhBau.inter600())
	l.add_theme_font_size_override("font_size", 15)
	l.add_theme_constant_override("line_spacing", -1)
	l.add_theme_color_override("font_color", Color("eadcb6"))
	l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	z.add_child(l)
	var k := Label.new()
	k.text = Tx.t("Im Startbildschirm änderbar.")
	k.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	k.position = Vector2(142, 8)
	k.size = Vector2(150, 44)
	k.add_theme_font_override("font", GhBau.inter600())
	k.add_theme_font_size_override("font_size", 13)
	k.add_theme_constant_override("line_spacing", -1)
	k.add_theme_color_override("font_color", GhBau.TEXT_GEDAEMPFT)
	k.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	k.mouse_filter = Control.MOUSE_FILTER_IGNORE
	z.add_child(k)

func _schliessknopf() -> void:
	var b := Control.new()
	b.set_position(Vector2(651.0 - 16.0, 30.0 - 16.0))
	b.size = Vector2(32, 32)
	b.mouse_filter = Control.MOUSE_FILTER_STOP
	b.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
	b.draw.connect(func():
		var c := Vector2(16, 16)
		b.draw_circle(c, 15.5, Color("1a140d"))
		b.draw_circle(c + Vector2(0, -0.5), 12.0, Color(0.30, 0.19, 0.15, 0.35))
		b.draw_circle(c + Vector2(0, 1.5), 12.0, Color("1a140d"))
		b.draw_arc(c, 15.0, 0.0, TAU, 64, Color(0.79, 0.60, 0.24, 0.6), 1.0, true)
		var g := Color("f6e2b0")
		b.draw_line(c + Vector2(-3.7, -3.7), c + Vector2(3.7, 3.7), g, 1.2, true)
		b.draw_line(c + Vector2(3.7, -3.7), c + Vector2(-3.7, 3.7), g, 1.2, true))
	b.gui_input.connect(func(e):
		if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
			schliessen.emit())
	_wurzel.add_child(b)

## Fußzeile: Riftmere · Datenschutz · Impressum · Konto löschen (zentriert, 12,5 px, Links hell unterstrichen)
func _fusszeile() -> void:
	var cy := 436.3
	var teile := [["Riftmere", ""], ["·", ""], [Tx.t("Datenschutz"), URL_DATENSCHUTZ], ["·", ""], [Tx.t("Impressum"), URL_IMPRESSUM]]
	var f := GhBau.inter()
	var gr := 12
	var sp := 4.0
	var breite := 0.0
	for t in teile:
		breite += f.get_string_size(t[0], HORIZONTAL_ALIGNMENT_LEFT, -1, gr).x
	breite += sp * (teile.size() - 1)
	var x := 341.0 - breite * 0.5
	for t in teile:
		var w := f.get_string_size(t[0], HORIZONTAL_ALIGNMENT_LEFT, -1, gr).x
		var link: String = t[1]
		var l := GhBau.lbl_m(_wurzel, t[0], x, cy, f, gr, Color("d9cdf5") if link != "" else Color("a8966a"))
		if link != "":
			var u := ColorRect.new()
			u.color = Color("d9cdf5")
			u.position = Vector2(0, l.size.y - 3.0)
			u.size = Vector2(w, 1)
			u.mouse_filter = Control.MOUSE_FILTER_IGNORE
			l.add_child(u)
			l.mouse_filter = Control.MOUSE_FILTER_STOP
			l.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND
			l.gui_input.connect(func(e):
				if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
					if link == "loeschen":
						_loeschen = true
						_neu()
					else:
						OS.shell_open(link))
		x += w + sp

## Konto löschen: Warnung, Passwortfeld, „Endgültig löschen“ / „Abbrechen“
func _bau_loeschen() -> void:
	var t := Label.new()
	t.text = Tx.t("Konto wirklich löschen? Dein Konto und alle deine Figuren werden endgültig gelöscht. Das kann nicht rückgängig gemacht werden.")
	t.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	t.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	t.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	t.position = Vector2(60, 70)
	t.size = Vector2(562, 90)
	t.add_theme_font_override("font", GhBau.inter())
	t.add_theme_font_size_override("font_size", 16)
	t.add_theme_color_override("font_color", ROT)
	t.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_wurzel.add_child(t)
	var pw := LineEdit.new()
	pw.secret = true
	pw.placeholder_text = Tx.t("Passwort zur Bestätigung")
	pw.position = Vector2(170, 180)
	pw.size = Vector2(342, 44)
	pw.add_theme_font_override("font", GhBau.inter())
	pw.add_theme_font_size_override("font_size", 15)
	pw.add_theme_color_override("font_color", ROT)
	pw.add_theme_color_override("font_placeholder_color", GhBau.TEXT_GEDAEMPFT)
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color("120d08")
	sb.border_color = Color("6d5632")
	sb.set_border_width_all(1)
	sb.set_corner_radius_all(4)
	sb.content_margin_left = 12
	for n in ["normal", "focus", "read_only"]:
		pw.add_theme_stylebox_override(n, sb)
	_wurzel.add_child(pw)
	var ja := Zeile.new()
	ja.set_position(Vector2(170, 245))
	ja.size = Vector2(342, ZH)
	ja.rand = Color("b8603a")
	ja.klick = func(): Netz.konto_loeschen(pw.text)
	_wurzel.add_child(ja)
	GhBau.lbl_m(ja, Tx.t("Endgültig löschen"), 0, ZH * 0.5, GhBau.cinzel_abstand(1), 15, Color("ff8a6a"), 342.0, HORIZONTAL_ALIGNMENT_CENTER)
	var nein := Zeile.new()
	nein.set_position(Vector2(170, 245 + ZP))
	nein.size = Vector2(342, ZH)
	nein.klick = func(): _loeschen = false; _neu()
	_wurzel.add_child(nein)
	GhBau.lbl_m(nein, Tx.t("Abbrechen"), 0, ZH * 0.5, GhBau.cinzel_abstand(1), 15, Color("ffe7b0"), 342.0, HORIZONTAL_ALIGNMENT_CENTER)
