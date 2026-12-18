extends Skala
## Fenster „Neue Inhalte“ (Nachladen, autoload/Inhalte.gd) im Stil der Anmeldung: gemalter Start-Hintergrund mit Logo, Ledertafel mit Baum-Emblem.
## Zwei Ansichten: frage(info) – Größe, WLAN-Hinweis, „Jetzt laden“ und „Später“ (ohne „Später“ bei Pflicht-Updates); laden – goldener Balken mit MB und Prozent,
## wechselnde Spieltipps. Entwurf vom Nutzer freigegeben (15.12.: „Downloadfenster sieht gut aus“). Aufruf aus start.gd. Besitzer: Godot-Spiel.
signal antwort(ja: bool)

const P := 3.0
const ZB := 0.59
const TB := 365.8
const PAD := 50.0
const X0 := 31.2
const BR := 303.5
const TIPPS := [
	"Tipp: Mit langem Druck öffnest du überall das Aktionsmenü.",
	"Tipp: Tippe auf eine Station: Dein Held läuft hin, dann öffnet sich das Fenster.",
	"Tipp: Wegsteine bringen dich schnell zurück in bekannte Orte.",
	"Tipp: Kurz auf ein angelegtes Teil tippen legt es ab.",
	"Tipp: Die Karte zeigt Händler, Stationen und Sammelstellen.",
]

var _modus := "laden"
var _info := {}
var _anteil := 0.0
var _tipp := 0
var _geplant := false
var _balken: ColorRect
var _glanz: ColorRect
var _schatten: ColorRect
var _mb: Label
var _tipp_l: Label

func _ready() -> void:
	entwurf_hoehe = 923.0
	super._ready()
	theme = Riftmere.theme()
	mouse_filter = Control.MOUSE_FILTER_STOP   # nichts dahinter antippbar
	neu_angeordnet.connect(_neu)
	_tipp = randi() % TIPPS.size()
	var t := Timer.new()
	t.wait_time = 5.0
	t.autostart = true
	t.timeout.connect(func():
		_tipp = (_tipp + 1) % TIPPS.size()
		if _tipp_l != null and is_instance_valid(_tipp_l):
			_tipp_l.text = Tx.t(TIPPS[_tipp]))
	add_child(t)
	_neu()

## Frage zeigen; die Antwort kommt über das Signal antwort (true = laden)
func frage(info: Dictionary) -> void:
	_modus = "frage"
	_info = info
	_neu()

func laden(info: Dictionary) -> void:
	_modus = "laden"
	_info = info
	_neu()

func fortschritt(anteil: float) -> void:
	_anteil = clampf(anteil, 0.0, 1.0)
	if _balken == null or not is_instance_valid(_balken):
		return
	var w := (BR - 6.0) * _anteil * P
	_balken.size.x = w
	_glanz.size.x = w
	_schatten.size.x = w
	_mb.text = _mb_text()

func _mb_text() -> String:
	var ges := float(_info.get("gesamt", 0)) / 1048576.0
	if ges <= 0.0:
		return Tx.t("Inhalte werden vorbereitet …")
	return Tx.t("{1} von {2} MB · {3} %", [_zahl(ges * _anteil), _zahl(ges), str(int(round(_anteil * 100.0)))])

static func _zahl(v: float) -> String:
	var s := "%.1f" % v
	return s if Einstellungen.sprache == "en" else s.replace(".", ",")

func _txt(v: String, t: String, r: Rect2) -> Label:
	var l := Label.new()
	l.theme_type_variation = v
	l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	l.text = t
	l.position = r.position * P
	l.size = r.size * P
	l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	return l

func _knopf(variante: String, tv: String, text: String, r: Rect2, pad: float) -> Button:
	var b := RTafel.knopf(variante, r, pad)
	b.add_child(_txt(tv, text, Rect2(Vector2(pad, pad), r.size)))
	return b

func _neu() -> void:
	if _geplant:
		return
	_geplant = true
	_bauen.call_deferred()

func _bauen() -> void:
	_geplant = false
	for k in get_children():
		if k is Timer:
			continue
		remove_child(k)
		k.queue_free()
	var k := entwurf_hoehe / 393.0
	var wpt := size.x / k
	var o := sicher.position / k
	var u := sicher.size / k
	SStil.hintergrund(self, "res://hud/bilder/start_hintergrund.webp")   # mit eingemaltem Riftmere-Logo oben
	var dunkel := ColorRect.new()
	dunkel.color = Color(0.03, 0.02, 0.01, 0.45)
	dunkel.size = size
	dunkel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(dunkel)
	var h_zb := 178.0
	# Tafel unter dem Logo des Hintergrunds; passt sie nicht in die Höhe, wird sie kleiner
	var zv := minf(0.6, minf((393.0 - 150.0 - 10.0 - o.y - u.y) / (h_zb / ZB + 2.0 * PAD * 0.4), 0.96 * (wpt - o.x - u.x) / (TB / ZB)))
	var zf := zv / ZB
	var c := Control.new()
	c.scale = Vector2(Riftmere.PX * zf, Riftmere.PX * zf)
	c.position = Vector2(o.x + (wpt - o.x - u.x - TB * zf) * 0.5, 150.0) * k
	c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(c)
	var rahmen := Panel.new()
	rahmen.theme_type_variation = "LgRahmen"
	rahmen.position = Vector2(-PAD, -PAD) * P
	rahmen.size = Vector2(TB + 2.0 * PAD, h_zb + 2.0 * PAD) * P
	rahmen.mouse_filter = Control.MOUSE_FILTER_IGNORE
	c.add_child(rahmen)
	_balken = null
	_tipp_l = null
	if _modus == "frage":
		c.add_child(_txt("LgH1", Tx.t("Neue Inhalte für Riftmere"), Rect2(X0, 26, BR, 16)))
		RTafel.zierlinie(c, X0 + 40, 50, BR - 80)
		var mb := _zahl(float(_info.get("gesamt", 0)) / 1048576.0)
		var zeile := Tx.t("Dieses Update ist nötig, um weiterzuspielen.") if bool(_info.get("pflicht", false)) else Tx.t("Neue Gebiete, Modelle und Verbesserungen sind bereit.")
		c.add_child(_txt("LgHinweis", zeile + "\n" + Tx.t("Größe: {1} MB · Wir empfehlen WLAN.", [mb]), Rect2(X0, 56, BR, 42)))
		var ja := _knopf("LgHaupt", "LgHauptText", Tx.t("Jetzt laden"), Rect2(X0, 106, BR, 31.9), 16.0)
		ja.pressed.connect(func(): antwort.emit(true))
		c.add_child(ja)
		if not bool(_info.get("pflicht", false)):
			var nein := _knopf("LgDunkel", "LgDunkelText", Tx.t("Später"), Rect2(X0 + BR * 0.25, 145, BR * 0.5, 26), 6.0)
			nein.pressed.connect(func(): antwort.emit(false))
			c.add_child(nein)
	else:
		c.add_child(_txt("LgH1", Tx.t("Neue Inhalte werden geladen"), Rect2(X0, 26, BR, 16)))
		RTafel.zierlinie(c, X0 + 40, 50, BR - 80)
		c.add_child(RTafel.panel("LgFeld", Rect2(X0, 78, BR, 22), 6.0))
		_balken = ColorRect.new()
		_balken.color = Color("c9962f")
		_balken.position = Vector2(X0 + 3, 81) * P
		_balken.size = Vector2(0, 16) * P
		_balken.mouse_filter = Control.MOUSE_FILTER_IGNORE
		c.add_child(_balken)
		_glanz = ColorRect.new()
		_glanz.color = Color(1, 0.92, 0.6, 0.35)
		_glanz.position = Vector2(X0 + 3, 81) * P
		_glanz.size = Vector2(0, 5) * P
		_glanz.mouse_filter = Control.MOUSE_FILTER_IGNORE
		c.add_child(_glanz)
		_schatten = ColorRect.new()
		_schatten.color = Color(0.45, 0.25, 0.05, 0.45)
		_schatten.position = Vector2(X0 + 3, 92) * P
		_schatten.size = Vector2(0, 5) * P
		_schatten.mouse_filter = Control.MOUSE_FILTER_IGNORE
		c.add_child(_schatten)
		_mb = _txt("LgHinweis", "", Rect2(X0, 104, BR, 16))
		c.add_child(_mb)
		_tipp_l = _txt("LgNameInfo", Tx.t(TIPPS[_tipp]), Rect2(X0, 128, BR, 22))
		c.add_child(_tipp_l)
		c.add_child(_txt("LgNameInfo", Tx.t("Gleich geht es direkt ins Spiel."), Rect2(X0, 150, BR, 16)))
		fortschritt(_anteil)
