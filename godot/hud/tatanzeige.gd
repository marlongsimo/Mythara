extends Control
## Tat-Anzeige oben Mitte (Live-Spiel: #ez-tat, tatZeigen/tatText in welt3d/spielwelt.ts): kurz sichtbar, was der Held gerade tut –
## „Fällen: Eiche“, „Abbauen: Kupfer“, „Sprechen: Hartwig“ … Pille mit dunklem Grund, Goldrand, Cinzel #ffe08a, 0,25 s ein-/ausblenden, 2,2 s stehen.
## Aufruf: hud.tat_zeigen(text, lv_text := "", lv_farbe := Color.WHITE) – text wie die Aktion heißt („Eiche fällen“), die Umformung macht tat_text().
## Spielzustand.tat_gezeigt(text) (falls vorhanden) löst es ebenfalls aus. Besitzer: HUD.
const ANZEIGE_S := 2.2
const MASS := 1.5
var _pille: Panel
var _label: Label
var _lv: Label
var _tween: Tween
var _moment := false

func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_to_group("dauer")
	if Spielzustand.has_signal("tat_gezeigt"):
		# Spielzustand.tat_gezeigt(text, lv_text, lv_farbe): Stelle/Figur/Objekt/Aufheben/Angriff („Angriff: Name“ + „Lvl N“ in Gefahrenfarbe)
		Spielzustand.connect("tat_gezeigt", func(t, lv = "", fb = Color.WHITE): zeigen(str(t), str(lv), fb))
	# Sammelstelle angetippt: „Eiche fällen“ oben (Web: sammeln3d.ts Hotspot-Text)
	if Spielzustand.has_signal("sammel_ziel_geaendert"):
		Spielzustand.connect("sammel_ziel_geaendert", func():
			var z = Spielzustand.get("sammel_ziel")
			if z is Dictionary and str(z.get("text", "")) != "":
				zeigen(Tx.wahl(str(z["text"]))))   # Umformung wie live: tatText → „Fällen: Eiche“

func _process(_d: float) -> void:
	# Moment-Fenster („Riss!“, „Tau!“ …): solange moment_bis läuft, einmal groß anzeigen
	var sm = Spielzustand.get("sammeln")
	var aktiv: bool = sm is Dictionary and int(sm.get("moment_bis", 0)) > Time.get_ticks_msec()
	if aktiv and not _moment:
		var b := str(sm.get("beruf", ""))
		# Moment-Wort je Beruf wie live (Netz.BERUFE kennt kein moment_knopf → feste Zuordnung): Holz Kernschlag · Berg Riss! · Kraut Tau! · Fisch Strömung lesen!
		var nb = Netz.get("BERUFE")
		var w: String = {"holz": "Kernschlag!", "berg": "Riss!", "kraut": "Tau!", "fisch": "Strömung lesen!"}.get(b, "Jetzt!")
		if nb is Dictionary and nb.has(b) and nb[b] is Dictionary and str(nb[b].get("moment_knopf", "")) != "":
			w = str(nb[b]["moment_knopf"])
		zeigen(w, "", Color.WHITE, true)
	_moment = aktiv

## „Eiche fällen“ → „Fällen: Eiche“, „Mit Hartwig sprechen“ → „Sprechen: Hartwig“ (wie tatText im Web)
static func tat_text(t: String) -> String:
	var re := RegEx.new()
	re.compile("^Mit (.+) sprechen$")
	var m := re.search(t)
	if m:
		return Tx.t("Sprechen") + ": " + m.get_string(1)
	re.compile("^(.+) (fällen|abbauen|benutzen|pflücken|untersuchen|öffnen|betreten|lesen|aufheben)$")
	m = re.search(t)
	if m:
		var v: String = m.get_string(2)
		return Tx.t(v.substr(0, 1).to_upper() + v.substr(1)) + ": " + m.get_string(1)
	return t

func zeigen(text: String, lv_text := "", lv_farbe := Color.WHITE, roh := false) -> void:
	text = Tx.wahl(text)
	if text == "":
		return
	if _pille == null:
		_bauen()
	_label.text = text if roh else tat_text(text)
	_lv.visible = lv_text != ""
	_lv.text = " " + lv_text
	_lv.add_theme_color_override("font_color", lv_farbe)
	var fnt: Font = _label.get_theme_font("font")
	var bl := fnt.get_string_size(_label.text, HORIZONTAL_ALIGNMENT_LEFT, -1, 45).x
	var bv := fnt.get_string_size(_lv.text, HORIZONTAL_ALIGNMENT_LEFT, -1, 45).x if _lv.visible else 0.0
	_label.position = Vector2(42, 12)
	_lv.position = Vector2(42 + bl, 12)
	_pille.size = Vector2(bl + bv + 84.0, 90.0)     # Innenabstand 14 CSS-Punkte (42), Höhe 30 CSS-Punkte
	var hud := get_parent() as Skala
	var nb: Rect2 = hud.nutzbar() if hud else Rect2(Vector2.ZERO, size)
	var breite := _pille.size.x * Riftmere.PX
	var x := nb.position.x + (nb.size.x - breite) * 0.5
	x = maxf(x, nb.position.x + 416.0 * 1.654 + 16.0)   # nie hinter dem Chat
	x = minf(x, nb.end.x - breite - 8.0)
	var y := nb.position.y + 10.0
	_pille.position = Vector2(x, y - 6.0)
	_pille.modulate.a = 0.0
	if _tween:
		_tween.kill()
	_tween = create_tween()
	_tween.tween_property(_pille, "modulate:a", 1.0, 0.25)
	_tween.parallel().tween_property(_pille, "position:y", y, 0.25)
	_tween.tween_interval(ANZEIGE_S - 0.25)
	_tween.tween_property(_pille, "modulate:a", 0.0, 0.25)

func _bauen() -> void:
	# Pille im Theme (TatPille/TatText, Original #ez-tat: Rand 1, Innenabstand 4/14, Radius 14 CSS-Punkte); Maße in Bildpunkten (3 × CSS)
	_pille = Panel.new()
	_pille.theme = Riftmere.theme()
	_pille.theme_type_variation = "TatPille"
	_pille.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_pille.scale = Vector2(Riftmere.PX, Riftmere.PX)
	_label = Label.new()
	_label.theme_type_variation = "TatText"
	_label.position = Vector2(42, 12)
	_lv = Label.new()
	_lv.theme_type_variation = "TatText"
	_pille.add_child(_label)
	_pille.add_child(_lv)
	add_child(_pille)
