extends Control
## Einstellungen wie im Live-Spiel (hud.ts menueTafel, index.html „#ez-konto .tafel.menue“): dunkle Tafel mit Goldrand mitten im Bild,
## Spiel dahinter abgedunkelt. Links sechs Schalter (XP-Drops, Dächer, Musik, Kampfeffekte, Kamerawackeln, Grafik), rechts die Sprachzeile,
## Welt, Blockierte Spieler, Fehler melden und „Abmelden“ mit dem Kontonamen; unten Riftmere · Datenschutz · Impressum.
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
static var TAFEL := Vector2(Werte.zahl("fenster.einstellungen.tafel_x", 440.2), Werte.zahl("fenster.einstellungen.tafel_y", 259.1))
static var ZP := Werte.zahl("fenster.einstellungen.zp", 32.65)                ## Zeilenabstand (CSS-Punkte)
static var SPALTE := Werte.zahl("fenster.einstellungen.spalte", 204.9)
var _wurzel: Control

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
			FZier.verbraucht()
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

## Untersichten der Einstellungen (Welt wechseln, Blockierte Spieler): Einstellungen zu, Untertafel auf
func _unter(fenster: String) -> void:
	var hud := GhHilfe.hud_von(self)
	schliessen.emit()
	if hud != null:
		hud.fenster_oeffnen.call_deferred(fenster, fenster)

## „Fehler melden“: Einstellungen zu, das Meldefenster auf (wie im Original, wo die Tafel durch das Formular ersetzt wird)
func _fehler_melden() -> void:
	var hud := GhHilfe.hud_von(self)
	schliessen.emit()
	if hud != null:
		hud.fenster_oeffnen.call_deferred("fehler", "fehler")

func _messung() -> void:
	var an := Inhalte.messung_an()
	var frage := ConfirmationDialog.new()
	frage.title = Tx.wahl("Update-Messung | Update reporting")
	frage.dialog_text = Tx.wahl("Freiwillig und jederzeit hier abschaltbar. Bei gestaffelten Inhaltsupdates meldet das Spiel Plattform, Inhaltsversion, Freigabeanteil und Erfolg oder Fehler. Keine Geräte-ID oder Kontodaten. Bei der Verbindung ist die IP-Adresse für den Empfänger sichtbar. | Optional. You can turn this off here at any time. For staged content updates the game sends the platform, content version, rollout percentage and success or failure. No device ID or account data. The recipient can see your IP address when connecting.") + "\n\n" + Inhalte.mess_url
	frage.dialog_autowrap = true
	frage.ok_button_text = Tx.wahl("Ausschalten | Turn off") if an else Tx.wahl("Zustimmen und einschalten | Agree and enable")
	frage.cancel_button_text = Tx.wahl("Abbrechen | Cancel")
	frage.confirmed.connect(func():
		if not Inhalte.messung_setzen(not an):
			Spielzustand.melden(Tx.wahl("Einstellung nicht gespeichert. | Setting could not be saved."), "fehler")
		_neu())
	frage.visibility_changed.connect(func():
		if not frage.visible: frage.queue_free())
	add_child(frage)
	frage.popup_centered_clamped(Vector2i(530, 320), 0.94)
	frage.get_cancel_button().grab_focus()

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
	var titel := _label("FensterTitel", Tx.t("Einstellungen").to_upper(), Vector2(10.9, 6.6))
	inh.add_child(titel)
	var hilfe := _zeile("AdBtn", Rect2(329.0, 7.5, 68.0, 21.3))
	hilfe.text = Tx.wahl("Hilfe | Help")
	hilfe.pressed.connect(func(): _unter("hilfe"))
	inh.add_child(hilfe)
	if not Inhalte.mess_url.is_empty():
		var messung := _zeile("AdBtn", Rect2(178.0, 7.5, 143.0, 21.3))
		messung.text = Tx.wahl("Messung an | Reporting on") if Inhalte.messung_an() else Tx.wahl("Messung aus | Reporting off")
		messung.pressed.connect(_messung)
		inh.add_child(messung)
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
	Welten.lesen()
	var nblock: int = FensterBlockiert.namen().size()
	var weltz := [["Welt", Welten.name_von(Welten.wahl), true], ["Blockierte Spieler", str(nblock), true]]
	var konto := konto_name()
	weltz.append(["Fehler melden", "" if konto != "" else Tx.t("Nur mit Konto"), konto != ""])
	for i in weltz.size():
		var w: Array = weltz[i]
		var z := _zeile("SetZeile", Rect2(224.4, 39.3 + i * ZP, SPALTE, 28.4))
		z.disabled = not w[2]
		if w[0] == "Fehler melden" and w[2]:
			z.pressed.connect(_fehler_melden)
		elif w[0] == "Welt":
			z.pressed.connect(func(): _unter("welt"))
		elif w[0] == "Blockierte Spieler":
			z.pressed.connect(func(): _unter("blockiert"))
		inh.add_child(z)
		z.add_child(_label("SetText", Tx.t(w[0]), Vector2(3.0 + 8.5, 3.0 + 9.2)))
		var wert: String = w[1]
		if wert != "":
			var wl := _label("SetName" if i == 2 else "SetWert", wert, Vector2(3.0, 3.0 + 9.2), 183.8, HORIZONTAL_ALIGNMENT_RIGHT)
			z.add_child(wl)
		var ch := Control.new()
		ch.position = Vector2(3.0 + 190.9, 3.0 + 7.0) * P
		ch.size = Vector2(18, 44)
		ch.mouse_filter = Control.MOUSE_FILTER_IGNORE
		ch.draw.connect(func(): ch.draw_polyline(PackedVector2Array([Vector2(3, 3), Vector2(15, 22), Vector2(3, 41)]), Color("c9a24f"), 4.0, true))
		z.add_child(ch)
	# Abmelden mit Kontoname
	var ab := _zeile("SetAbmelden", Rect2(224.4, 39.3 + 3 * ZP, SPALTE, 28.4))
	ab.pressed.connect(func():      # im Spiel: zurück ins Willkommen (Held, Welt wählen); die echte Abmeldung vom Konto liegt im Willkommen
		var warten := Kampfzeit.warten_s() if konto != "" else 0
		if warten > 0:      # nicht im Kampf und 15 s danach: Knopf bleibt sichtbar, Meldung statt Abmelden
			Spielzustand.melden(Tx.t("Im Kampf – Abmelden in %d s möglich") % warten, "fehler")
			return
		schliessen.emit()
		if konto != "" and Netz.has_method("verlassen"):
			Netz.call("verlassen")
		else:
			Konto.abmelden())
	inh.add_child(ab)
	ab.add_child(_label("SetAbmText", (Tx.t("Abmelden") if konto != "" else Tx.t("Anmelden")).to_upper(), Vector2(3.0 + 8.5, 3.0 + 9.0)))
	if konto != "":
		ab.add_child(_label("SetName", konto, Vector2(3.0, 3.0 + 9.8), 196.3, HORIZONTAL_ALIGNMENT_RIGHT))
	# Ton getrennt einstellbar (autoload/Ton.gd): „Musik“ links, „Effekte“ und „Umgebung“ als Schalter in der rechten Spalte unter Abmelden
	var ton: Array = [["effekte_an", "Effekte", Einstellungen.effekte_an], ["umgebung_an", "Umgebung", Einstellungen.umgebung_an]]
	for i in ton.size():
		var te: Array = ton[i]
		var tan: bool = te[2]
		var tz := _zeile("SetZeile", Rect2(224.4, 39.3 + (4 + i) * ZP, SPALTE, 28.4))
		var tkey: String = te[0]
		tz.pressed.connect(func():
			Einstellungen.set(tkey, not bool(Einstellungen.get(tkey)))
			_neu())
		inh.add_child(tz)
		tz.add_child(_label("SetText", Tx.t(te[1]), Vector2(3.0 + 8.6, 3.0 + 9.2)))
		var trg := TextureRect.new()
		trg.texture = load("res://hud/theme/es_regler_%s.png" % ("an" if tan else "aus"))
		trg.position = Vector2(3.0 + 168.0 - 3.0, 3.0 + 6.4 - 3.0) * P
		trg.mouse_filter = Control.MOUSE_FILTER_IGNORE
		tz.add_child(trg)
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
