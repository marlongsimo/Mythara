extends Control
## Einstellungen wie im Live-Spiel (hud.ts menueTafel, index.html „#ez-konto .tafel.menue“): dunkle Tafel mit Goldrand mitten im Bild,
## Spiel dahinter abgedunkelt. Links sechs Schalter (XP-Drops, Dächer, Musik, Kampfeffekte, Kamerawackeln, Grafik), rechts die Sprachzeile,
## Welt, Bilder prüfen, Blockierte Spieler, Fehler melden und „Abmelden“ mit dem Kontonamen; unten Riftmere · Datenschutz · Impressum.
## Dächer/Lautstärke laufen über Einstellungen.*, die übrigen Schalter über user://hud_einstellungen.cfg (Einstellungen kennt sie noch nicht).
## Konto löschen gibt es nur im Willkommen-Bildschirm (hud/willkommen.gd). Besitzer: HUD.

signal schliessen

static func titel() -> String: return "Einstellungen"
static func frei() -> bool: return true   # Tafel mittig, Welt abgedunkelt (wie im Original)

const URL_DATENSCHUTZ := "https://riftmere.de/datenschutz.html"
const URL_IMPRESSUM := "https://riftmere.de/impressum.html"
const DATEI := "user://hud_einstellungen.cfg"
const P := 3.0                   ## Bildpunkte je CSS-Punkt (Handy quer 852×393)
const RAND := 14.0
const TAFEL := Vector2(440.2, 259.1)
const ZP := 32.65                ## Zeilenabstand (CSS-Punkte)
const SPALTE := 204.9
var _wurzel: Control
var _loeschen := false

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

# ── Aufbau (Theme-Look: hud/riftmere.tres, Varianten „Set…“; gebacken aus dem Original) ──
func _ready() -> void:
	theme = Riftmere.theme()
	var hud := GhHilfe.hud_von(self)
	position = Vector2.ZERO
	size = hud.size
	mouse_filter = Control.MOUSE_FILTER_STOP
	gui_input.connect(func(e: InputEvent):
		if e is InputEventMouseButton and e.pressed and e.button_index == MOUSE_BUTTON_LEFT:
			schliessen.emit())
	var dunkel := ColorRect.new()
	dunkel.color = Color(5.0 / 255.0, 4.0 / 255.0, 9.0 / 255.0, 0.75)
	dunkel.size = size
	dunkel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(dunkel)
	_bauen()

func _unhandled_key_input(e: InputEvent) -> void:
	if e is InputEventKey and e.pressed and e.keycode == KEY_ESCAPE:
		schliessen.emit()
		get_viewport().set_input_as_handled()

func _neu() -> void:
	_bauen.call_deferred()

func _label(variante: String, text: String, pos: Vector2, breite := 0.0, ausrichtung := HORIZONTAL_ALIGNMENT_LEFT) -> Label:
	var l := Label.new()
	l.theme_type_variation = variante
	l.text = text
	l.position = pos * P
	if breite > 0.0:
		l.size.x = breite * P
	l.horizontal_alignment = ausrichtung
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return l

## Zeile (Knopf aus dem Theme): r in CSS-Punkten relativ zur Tafel (Element ohne Schatten), das Bild hat 3 CSS-Punkte Rand
func _zeile(variante: String, r: Rect2) -> Button:
	var b := Button.new()
	b.theme_type_variation = variante
	b.focus_mode = Control.FOCUS_NONE
	b.position = (r.position - Vector2(3, 3)) * P
	b.size = (r.size + Vector2(6, 6)) * P
	return b

func _bauen() -> void:
	if _wurzel and is_instance_valid(_wurzel):
		_wurzel.queue_free()
	_wurzel = Control.new()
	_wurzel.scale = Vector2(Riftmere.PX, Riftmere.PX)
	_wurzel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_wurzel)
	var tafel := TAFEL * P
	var o := Vector2(RAND, RAND) * P
	var rahmen := Panel.new()
	rahmen.theme_type_variation = "SetRahmen"
	rahmen.size = tafel + o * 2.0
	rahmen.mouse_filter = Control.MOUSE_FILTER_STOP
	_wurzel.add_child(rahmen)
	_wurzel.position = Vector2((size.x - (tafel.x + o.x * 2.0) * Riftmere.PX) * 0.5, (size.y - (tafel.y + o.y * 2.0) * Riftmere.PX) * 0.5)
	var inh := Control.new()           # Ursprung = linke obere Ecke der Tafel
	inh.position = o
	inh.size = tafel
	inh.clip_contents = true            # wie im Original: die Fußzeile wird am Tafelrand abgeschnitten
	inh.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_wurzel.add_child(inh)
	var titel := _label("FensterTitel", Tx.t("Konto löschen") if _loeschen else Tx.t("Einstellungen").to_upper(), Vector2(10.9, 6.6))
	inh.add_child(titel)
	# Linie mit Raute unter dem Kopf
	var zl := Panel.new()
	zl.theme_type_variation = "Zierlinie"
	zl.position = Vector2(10.9, 31.6) * P - Vector2(0, 2.0)
	zl.size = Vector2(418.3 * P, 4.0)
	zl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	inh.add_child(zl)
	var ra := Control.new()
	ra.position = Vector2(10.9 + 418.3 * 0.5, 31.6) * P - Vector2(9, 9)
	ra.size = Vector2(18, 18)
	ra.mouse_filter = Control.MOUSE_FILTER_IGNORE
	ra.draw.connect(func():
		ra.draw_colored_polygon(PackedVector2Array([Vector2(9, 0), Vector2(18, 9), Vector2(9, 18), Vector2(0, 9)]), Color("e0b860"))
		ra.draw_colored_polygon(PackedVector2Array([Vector2(9, 3), Vector2(15, 9), Vector2(9, 15), Vector2(3, 9)]), Color("1c150d")))
	inh.add_child(ra)
	var x := _zeile("SetZu", Rect2(409.4, 9.5, 21.3, 21.3))
	x.text = "✕"
	x.pressed.connect(func(): schliessen.emit())
	inh.add_child(x)
	if _loeschen:
		_bau_loeschen(inh)
		return
	# ── linke Spalte: Schalter ──
	var liste := _schalter()
	for i in liste.size():
		var e: Array = liste[i]
		var an: bool = e[2]
		var tun: Callable = e[3]
		var y := 39.3 + i * ZP
		var z := _zeile("SetZeile", Rect2(10.9, y, SPALTE, 28.4))
		z.pressed.connect(func():
			tun.call()
			_neu())
		inh.add_child(z)
		var l := _label("SetText", Tx.t(e[1]), Vector2(3.0 + 8.6, 3.0 + 9.2))
		z.add_child(l)
		if e[0] == "grafik":
			var lw := l.get_theme_font("font").get_string_size(l.text, HORIZONTAL_ALIGNMENT_LEFT, -1, 28).x / P
			z.add_child(_label("SetGrafik", Tx.t("scharf") if an else Tx.t("flüssig"), Vector2(3.0 + 8.6 + lw + 5.0, 3.0 + 9.8)))
		var rg := TextureRect.new()
		rg.texture = load("res://hud/theme/es_regler_%s.png" % ("an" if an else "aus"))
		rg.position = Vector2(3.0 + 168.0 - 3.0, 3.0 + 6.4 - 3.0) * P
		rg.mouse_filter = Control.MOUSE_FILTER_IGNORE
		z.add_child(rg)
	# ── rechte Spalte ──
	var sp := Panel.new()
	sp.theme_type_variation = "SetSprache"
	sp.position = Vector2(224.4 - 3.0, 35.1 - 3.0) * P
	sp.size = Vector2(SPALTE + 6.0, 39.3 + 6.0) * P
	sp.mouse_filter = Control.MOUSE_FILTER_IGNORE
	inh.add_child(sp)
	var sl := _label("SetSpr", Tx.t("Sprache") + ": " + ("English" if Einstellungen.sprache == "en" else "Deutsch"), Vector2(3.0 + 10.9, 3.0 + 6.6), 75.7)
	sl.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	sl.size.y = 26.0 * P
	sl.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	sp.add_child(sl)
	var sk := _label("SetSprK", Tx.t("Im Startbildschirm änderbar."), Vector2(3.0 + 92.3, 3.0 + 7.6), 101.6)
	sk.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	sk.size.y = 22.0 * P
	sk.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	sp.add_child(sk)
	var weltz := [["Welt", "Riftmere 1", true], ["Bilder prüfen", "", true], ["Blockierte Spieler", "0", true]]
	var konto := konto_name()
	weltz.append(["Fehler melden", "" if konto != "" else Tx.t("Nur mit Konto"), konto != ""])
	for i in weltz.size():
		var w: Array = weltz[i]
		var z := _zeile("SetZeile", Rect2(224.4, 88.6 + i * ZP, SPALTE, 28.4))
		z.disabled = not w[2]
		inh.add_child(z)
		z.add_child(_label("SetText", Tx.t(w[0]), Vector2(3.0 + 8.5, 3.0 + 9.2)))
		var wert: String = w[1]
		if wert != "":
			var wl := _label("SetName" if i == 3 else "SetWert", wert, Vector2(3.0, 3.0 + 9.2), 183.8, HORIZONTAL_ALIGNMENT_RIGHT)
			z.add_child(wl)
		var ch := Control.new()
		ch.position = Vector2(3.0 + 190.9, 3.0 + 7.0) * P
		ch.size = Vector2(18, 44)
		ch.mouse_filter = Control.MOUSE_FILTER_IGNORE
		ch.draw.connect(func(): ch.draw_polyline(PackedVector2Array([Vector2(3, 3), Vector2(15, 22), Vector2(3, 41)]), Color("c9a24f"), 4.0, true))
		z.add_child(ch)
	# Abmelden mit Kontoname
	var ab := _zeile("SetAbmelden", Rect2(224.4, 88.6 + 4 * ZP, SPALTE, 28.4))
	ab.pressed.connect(func(): Konto.abmelden())
	inh.add_child(ab)
	ab.add_child(_label("SetAbmText", (Tx.t("Abmelden") if konto != "" else Tx.t("Anmelden")).to_upper(), Vector2(3.0 + 8.5, 3.0 + 9.0)))
	if konto != "":
		ab.add_child(_label("SetName", konto, Vector2(3.0, 3.0 + 9.8), 196.3, HORIZONTAL_ALIGNMENT_RIGHT))
	_fusszeile(inh)

## Fußzeile: Riftmere · Datenschutz · Impressum (zentriert, Links hell unterstrichen)
func _fusszeile(inh: Control) -> void:
	var teile := [["Riftmere", ""], ["·", ""], [Tx.t("Datenschutz"), URL_DATENSCHUTZ], ["·", ""], [Tx.t("Impressum"), URL_IMPRESSUM]]
	var f: Font = theme.get_font("font", "SetFuss")
	var sp := 2.8 * P
	var breite := 0.0
	for t in teile:
		breite += f.get_string_size(t[0], HORIZONTAL_ALIGNMENT_LEFT, -1, 24).x
	breite += sp * (teile.size() - 1)
	var x := TAFEL.x * P * 0.5 - breite * 0.5
	var y := 251.8 * P
	for t in teile:
		var w := f.get_string_size(t[0], HORIZONTAL_ALIGNMENT_LEFT, -1, 24).x
		var link: String = t[1]
		var l := Label.new()
		l.theme_type_variation = "SetFussLink" if link != "" else "SetFuss"
		l.text = t[0]
		l.position = Vector2(x, y)
		l.mouse_filter = Control.MOUSE_FILTER_IGNORE
		inh.add_child(l)
		if link != "":
			var u := ColorRect.new()
			u.color = Color("d9cdf5")
			u.position = Vector2(x, y + 28.0)
			u.size = Vector2(w, 2.0)
			u.mouse_filter = Control.MOUSE_FILTER_IGNORE
			inh.add_child(u)
			var b := Button.new()
			b.flat = true
			b.focus_mode = Control.FOCUS_NONE
			b.position = Vector2(x, y)
			b.size = Vector2(w, 36.0)
			b.pressed.connect(func(): OS.shell_open(link))
			inh.add_child(b)
		x += w + sp

## Konto löschen: Warnung, Passwortfeld, „Endgültig löschen“ / „Abbrechen“ (erreichbar nur über den Willkommen-Bildschirm-Fluss; hier mit denselben Bausteinen)
func _bau_loeschen(inh: Control) -> void:
	var t := _label("SetText", Tx.t("Konto wirklich löschen? Dein Konto und alle deine Figuren werden endgültig gelöscht. Das kann nicht rückgängig gemacht werden."), Vector2(40.0, 48.0), 360.0, HORIZONTAL_ALIGNMENT_CENTER)
	t.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	inh.add_child(t)
	var pw := LineEdit.new()
	pw.theme_type_variation = "Eingabe"
	pw.secret = true
	pw.placeholder_text = Tx.t("Passwort zur Bestätigung")
	pw.position = Vector2(100.0, 120.0) * P
	pw.size = Vector2(240.0, 28.0) * P
	inh.add_child(pw)
	var ja := _zeile("SetZeile", Rect2(100.0, 158.0, 240.0, 28.4))
	ja.text = Tx.t("Endgültig löschen")
	ja.pressed.connect(func(): Netz.konto_loeschen(pw.text))
	inh.add_child(ja)
	var nein := _zeile("SetAbmelden", Rect2(100.0, 158.0 + ZP, 240.0, 28.4))
	nein.text = Tx.t("Abbrechen")
	nein.pressed.connect(func():
		_loeschen = false
		_neu())
	inh.add_child(nein)
