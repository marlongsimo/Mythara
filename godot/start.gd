extends Node
## Start der App: Anmeldung -> Figurenwahl -> Welt (main.tscn). Besitzer: Lead. Siehe ARCHITEKTUR.md.
## Mit dem Startargument „offline“ (oder dem Knopf „Offline-Test“ bei eingeschaltetem Debug-HUD) startet die Welt ohne Server.

var _bild: Control

func _ready() -> void:
	# Start ohne Bruch (Build 2.1): zuerst das Startbild – gleiches Logo, gleiche Größe und Lage wie der iOS-Startbildschirm und der Godot-Bootsplash,
	# auf Schwarz (default_clear_color schwarz, kein grauer Blitz). Es bleibt stehen, bis Inhalte und Hintergrund bereit sind, und blendet EINMAL aus.
	# Darunter eine Statuszeile, damit langsames Laden nie wie ein stilles Hängen aussieht.
	if not "offline" in OS.get_cmdline_user_args():
		_startbild_zeigen()
		await get_tree().process_frame
		await get_tree().process_frame
	_status(Inhalte._text("Inhalte werden geprüft …", "Checking content …"))
	await _inhalte_laden()   # nachladbare Inhalte (Ressourcenpakete) vor dem ersten Bildschirm: kein neuer Build nötig, bei Fehler bleibt der letzte gute Stand
	if "offline" in OS.get_cmdline_user_args():
		_spiel.call_deferred()  # Beim Start ohne Download ist der Szenenbaum noch im Aufbau.
		return
	if Inhalte.neustart_noetig:
		var ebene := CanvasLayer.new()
		ebene.layer = 100
		add_child(ebene)
		var flaeche := ColorRect.new()
		flaeche.color = Color.BLACK
		flaeche.set_anchors_preset(Control.PRESET_FULL_RECT)
		ebene.add_child(flaeche)
		var hinweis := Label.new()
		hinweis.set_anchors_preset(Control.PRESET_FULL_RECT)
		hinweis.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		hinweis.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
		hinweis.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		hinweis.text = Inhalte._text("Bitte schließe die App vollständig und starte sie neu.\nErst dann wird die frühere Version der Inhalte geladen.", "Please close the app completely and restart it.\nThe previous content version will load on restart.")
		flaeche.add_child(hinweis)
		return
	_status(Inhalte._text("Verbindung wird geprüft …", "Checking connection …"))
	await _app_steuerung()   # Wartung / Pflicht-Update / Hinweis vom Server (hud/app_steuerung.gd); ohne Antwort geht es normal weiter
	Spielzustand.verbindung_geaendert.connect(_wechsel)
	_status(Inhalte._text("Welt wird vorbereitet …", "Preparing the world …"))
	await get_tree().process_frame   # Statuszeile zeichnen, bevor der Hintergrund (3D-Welt) lädt
	_vorspann_hinten_starten()
	_startbild_ueberblenden()
	if Spielzustand.verbindung == "angemeldet":
		_zeigen("res://hud/willkommen.tscn")   # zurück aus dem Spiel (Verbindung endgültig getrennt): Willkommen mit „Ins Spiel“
		_zustimmung_pruefen()
		if direkt_beitreten():
			Netz.beitreten()   # Weltenwechsel: gleich in die neue Welt (das Willkommen bleibt nur, bis die Verbindung steht)
	else:
		_zeigen("res://hud/anmeldung.tscn")
	if Einstellungen.debug_hud and OS.is_debug_build():   # Knopf „Offline-Test“ nur im Editor/Debug-Lauf, nicht in Release-/TestFlight-Fassungen
		var b := Button.new()
		b.text = "Offline-Test (Debug)"
		b.custom_minimum_size = Vector2(0, 56)
		b.position = Vector2(16, 16)
		b.pressed.connect(_spiel)
		var cl := CanvasLayer.new()
		cl.layer = 10
		cl.add_child(b)
		add_child(cl)

## Nach einem Weltenwechsel (fenster_welt setzt Engine-Meta „welt_wechsel“) mit vorhandenem Helden direkt beitreten; der Merker gilt einmal
static func direkt_beitreten() -> bool:
	if not Engine.has_meta("welt_wechsel"):
		return false
	Engine.remove_meta("welt_wechsel")
	return not Spielzustand.helden.is_empty() and not Spielzustand.konto.has("agb_offen")

func _zeigen(pfad: String) -> void:
	if _bild != null:
		_bild.queue_free()
	_bild = load(pfad).instantiate()
	add_child(_bild)

func _wechsel(v: String) -> void:
	match v:
		"angemeldet":
			_zeigen("res://hud/willkommen.tscn")
			_zustimmung_pruefen()
		"im_spiel":
			_vorspann_hinten_beenden()
			_spiel()
		"getrennt":
			_zeigen("res://hud/anmeldung.tscn")

## Neue Fassung der Nutzungsbedingungen: einmal das Fenster hud/zustimmung.gd über der Willkommensseite (Konto setzt konto.agb_offen)
func _zustimmung_pruefen() -> void:
	if not Spielzustand.konto.has("agb_offen") or get_node_or_null("Zustimmung") != null:
		return
	var cl := CanvasLayer.new()
	cl.name = "Zustimmung"
	cl.layer = 85
	var f := Control.new()
	f.set_script(load("res://hud/zustimmung.gd"))
	f.set_anchors_preset(Control.PRESET_FULL_RECT)
	f.tree_exited.connect(func(): if is_instance_valid(cl): cl.queue_free())
	cl.add_child(f)
	add_child(cl)

func _spiel() -> void:
	Inhalte.phase("welt laden (main.tscn)")
	get_tree().change_scene_to_file("res://main.tscn")

## 3D-Vorspann hinter Anmeldung und Willkommen: main.tscn schon beim Start im Hintergrund laden (Engine-Meta „vorspann_hinten“, hud/rtafel.gd zeichnet dann keinen
## eigenen Hintergrund). Bei „Ins Spiel“ wird der Hintergrund verworfen und die Welt wie bisher mit Verbindung neu geladen.
var _hinten: Node
func _vorspann_hinten_starten() -> void:
	if Engine.has_meta("darsteller") or not ResourceLoader.exists("res://hud/rtafel.gd"):
		return
	Engine.set_meta("vorspann_hinten", true)
	_hinten = load("res://main.tscn").instantiate()
	add_child(_hinten)
	move_child(_hinten, 0)

func _vorspann_hinten_beenden() -> void:
	if Engine.has_meta("vorspann_hinten"):
		Engine.remove_meta("vorspann_hinten")
	if _hinten != null:
		# Vorspann sauber beenden (Tageslicht, Bildrate zurück, Rauch/Leute weg), bevor der Hintergrund verworfen wird – sonst bliebe Engine.max_fps auf 30
		var vo = _hinten.get("vorspann_obj")
		if vo != null and vo.aktiv:
			vo.an(false)
		_hinten.queue_free()
		_hinten = null

## Startbild: Riftmere-Logo auf Schwarz wie der Bootsplash (boot_splash/fullsize=false: Bildpunkte 1:1, mittig; nur kleiner, wenn es nicht passt)
## und der iOS-Startbildschirm (Storyboard „Same as Logo“). So steht das Logo beim Wechsel an derselben Stelle in derselben Größe.
var _start_cl: CanvasLayer
var _start_bg: ColorRect
var _start_status: Label
func _startbild_zeigen() -> void:
	if _start_cl != null or not ResourceLoader.exists("res://hud/theme/riftmere-logo.png"):
		return
	_start_cl = CanvasLayer.new()
	_start_cl.layer = 90
	_start_bg = ColorRect.new()
	_start_bg.color = Color.BLACK
	_start_bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	_start_bg.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var tex: Texture2D = load("res://hud/theme/riftmere-logo.png")
	var tr := TextureRect.new()
	tr.texture = tex
	tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	tr.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var r := startbild_rechteck(tex.get_size(), get_viewport().get_visible_rect().size, get_tree().root.get_final_transform().get_scale().x)
	tr.position = r.position
	tr.size = r.size
	_start_bg.add_child(tr)
	_start_status = Label.new()
	_start_status.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_start_status.add_theme_color_override("font_color", Color(0.85, 0.75, 0.55, 0.85))
	_start_status.add_theme_font_size_override("font_size", 16)
	_start_status.position = Vector2(0, r.end.y + 12.0)
	_start_status.size = Vector2(get_viewport().get_visible_rect().size.x, 24)
	_start_status.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_start_bg.add_child(_start_status)
	_start_cl.add_child(_start_bg)
	add_child(_start_cl)

## Lage des Logos in Bildschirm-Einheiten: Bildpunkte 1:1 (sichtbare Größe = Bildpunkte / Maßstab des Fensters), mittig; passt es nicht, eingepasst
static func startbild_rechteck(bild_px: Vector2, sicht: Vector2, massstab: float) -> Rect2:
	var g := bild_px / maxf(massstab, 0.001)
	if g.x > sicht.x or g.y > sicht.y:
		var f := minf(sicht.x / g.x, sicht.y / g.y)
		g *= f
	return Rect2((sicht - g) * 0.5, g)

func _status(t: String) -> void:
	if _start_status != null and is_instance_valid(_start_status):
		_start_status.text = t

## Startbild einmal weich ausblenden (erst wenn der erste Bildschirm darunter steht)
func _startbild_ueberblenden() -> void:
	if _start_cl == null:
		return
	_status("")
	var tw := create_tween()
	tw.tween_interval(0.25)
	tw.tween_property(_start_bg, "modulate:a", 0.0, 0.8)
	tw.tween_callback(_start_cl.queue_free)
	_start_cl = null

## Fenster „Neue Inhalte“ (hud/inhalte_fenster.gd, Entwurf vom Nutzer freigegeben 15.12.): ab 5 MB erst die Frage („Jetzt laden“/„Später“, bei Pflicht nur laden),
## dann der Ladebalken. Erscheint nur, wenn wirklich etwas geladen wird. Danach geht es direkt weiter (Build 106: blieb stehen, Fehlerliste B9).
var _lade_cl: CanvasLayer
var _lade_f: Control

func _inhalte_laden() -> void:
	if not Inhalte.aktiv():
		return
	Inhalte.fortschritt.connect(_lade_fortschritt)
	Inhalte.fortschritt.connect(_lebenszeichen)
	while await _inhalte_versuch() == "nochmal":
		_status(Inhalte._text("Inhalte werden geprüft …", "Checking content …"))
	Inhalte.fortschritt.disconnect(_lade_fortschritt)
	Inhalte.fortschritt.disconnect(_lebenszeichen)
	_lade_weg()

## Zeitgrenze beim Start (Build 2.1): kommt start.zeitgrenze Sekunden lang kein Fortschritt (und wartet keine Frage auf den Spieler), erscheint
## „Die Verbindung ist gerade langsam“ mit „Erneut versuchen“ und „Ohne Update weiter“ (letzter guter Stand). Rückgabe: "" fertig, "nochmal", "weiter".
var _lebt_ms := 0
var _frage_offen := false
var _haenger_wahl := ""
var _haenger_cl: CanvasLayer
func _lebenszeichen(_a: float = 0.0, _t: String = "") -> void:
	_lebt_ms = Time.get_ticks_msec()

func _inhalte_versuch() -> String:
	var z := {"fertig": false}
	_haenger_wahl = ""
	_lebenszeichen()
	var lauf := func():
		await Inhalte.aktualisieren(_lade_frage)
		Werte.neu_laden()  # Zeitgrenze kann die Einstellungen vor dem Einhängen gelesen haben.
		z["fertig"] = true
	lauf.call()
	while not z["fertig"]:
		await get_tree().process_frame
		if _frage_offen:
			_lebenszeichen()
		elif _haenger_cl == null and _haenger_wahl == "" and Time.get_ticks_msec() - _lebt_ms > int(Werte.zahl("start.zeitgrenze", 8.0) * 1000.0):
			_haenger_zeigen()
		if _haenger_wahl != "":
			Inhalte.abbrechen()
			while not z["fertig"]:
				await get_tree().process_frame
	_haenger_weg()
	return _haenger_wahl

## Wartung: Text + „Erneut versuchen“ (fragt neu). Pflicht-Update: Text + „Zum Store“, kein Weiter. Empfohlen: „Zum Store“ / „Später“. Hinweis: Zeile im Willkommen.
func _app_steuerung() -> void:
	while true:
		var r := AppSteuerung.bewerten(await AppSteuerung.abrufen(self), Inhalte.basis_build, AppSteuerung.plattform())
		match String(r["art"]):
			"wartung":
				await _steuer_frage(r["text"], [[Inhalte._text("Erneut versuchen", "Try again"), "nochmal"]])
			"update":
				while true:
					await _steuer_frage(r["text"], [[Inhalte._text("Zum Store", "Open store"), "store"]])
					if r["store"] != "":
						OS.shell_open(r["store"])
			"empfohlen":
				var k: Array = [[Inhalte._text("Später", "Later"), "weiter"]]
				if r["store"] != "":
					k.push_front([Inhalte._text("Zum Store", "Open store"), "store"])
				if await _steuer_frage(r["text"], k) == "store":
					OS.shell_open(r["store"])
				return
			"hinweis":
				AppSteuerung.hinweis = r["text"]   # Zeile im Willkommen
				return
			_:
				return

var _steuer_wahl := ""
func _steuer_frage(text: String, knoepfe: Array) -> String:
	var sicht := get_viewport().get_visible_rect().size
	var cl := CanvasLayer.new()
	cl.name = "AppSteuerung"
	cl.layer = 96
	var t := Label.new()
	t.name = "Text"
	t.text = text
	t.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	t.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	t.add_theme_color_override("font_color", SStil.PERGAMENT)
	t.add_theme_font_size_override("font_size", 20)
	t.position = Vector2(sicht.x * 0.15, sicht.y - 210.0)
	t.size = Vector2(sicht.x * 0.7, 80)
	cl.add_child(t)
	var bw := 230.0
	var x := sicht.x * 0.5 - (bw * knoepfe.size() + 16.0 * (knoepfe.size() - 1)) * 0.5
	_steuer_wahl = ""
	for i in knoepfe.size():
		var b := SStil.knopf(cl, Rect2(x + i * (bw + 16.0), sicht.y - 118.0, bw, 56), String(knoepfe[i][0]), 18, i == 0)
		b.name = "Knopf_" + String(knoepfe[i][1])
		var w := String(knoepfe[i][1])
		b.pressed.connect(func(): _steuer_wahl = w)
	add_child(cl)
	while _steuer_wahl == "":
		await get_tree().process_frame
	cl.queue_free()
	return _steuer_wahl

func _haenger_zeigen() -> void:
	var sicht := get_viewport().get_visible_rect().size
	_haenger_cl = CanvasLayer.new()
	_haenger_cl.layer = 96   # über Startbild (90) und Fenster „Neue Inhalte“ (95)
	var t := Label.new()
	t.name = "Hinweis"
	t.text = Inhalte._text("Die Verbindung ist gerade langsam.", "The connection is slow right now.")
	t.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	t.add_theme_color_override("font_color", SStil.PERGAMENT)
	t.add_theme_font_size_override("font_size", 18)
	t.position = Vector2(0, sicht.y - 150.0)
	t.size = Vector2(sicht.x, 28)
	_haenger_cl.add_child(t)
	var bw := 230.0
	var y := sicht.y - 108.0
	var b1 := SStil.knopf(_haenger_cl, Rect2(sicht.x * 0.5 - bw - 8.0, y, bw, 56), Inhalte._text("Erneut versuchen", "Try again"), 18)
	b1.name = "Nochmal"
	b1.pressed.connect(func(): _haenger_wahl = "nochmal")
	var b2 := SStil.knopf(_haenger_cl, Rect2(sicht.x * 0.5 + 8.0, y, bw, 56), Inhalte._text("Ohne Update weiter", "Continue without update"), 18, false)
	b2.name = "Weiter"
	b2.pressed.connect(func(): _haenger_wahl = "weiter")
	add_child(_haenger_cl)

func _haenger_weg() -> void:
	if _haenger_cl != null:
		_haenger_cl.queue_free()
	_haenger_cl = null

func _lade_fenster() -> Control:
	if _lade_cl == null:
		_lade_cl = CanvasLayer.new()
		_lade_cl.layer = 95
		_lade_f = Control.new()
		_lade_f.set_script(load("res://hud/inhalte_fenster.gd"))
		_lade_f.set_anchors_preset(Control.PRESET_FULL_RECT)
		_lade_cl.add_child(_lade_f)
		add_child(_lade_cl)
	return _lade_f

func _lade_weg() -> void:
	if _lade_cl != null:
		_lade_cl.queue_free()
	_lade_cl = null
	_lade_f = null

## Zustimmung (Inhalte.aktualisieren ruft das nur ab 5 MB): true = laden, false = „Später“ (alter Stand, beim nächsten Start wieder gefragt)
func _lade_frage(info: Dictionary) -> bool:
	var f := _lade_fenster()
	f.frage(info)
	_frage_offen = true
	var ja: bool = await f.antwort
	_frage_offen = false
	_lebenszeichen()
	if ja:
		f.laden(info)
	return ja

func _lade_fortschritt(anteil: float, _t: String) -> void:
	if _lade_cl == null and anteil >= 1.0:
		return   # nichts geladen (nur Zwischenspeicher eingehängt): kein Fenster
	var f := _lade_fenster()
	if f.get("_modus") == "frage":
		return
	if (f.get("_info") as Dictionary).is_empty():
		f.laden({"gesamt": Inhalte.lade_gesamt})   # kleines Update ohne Frage
	f.fortschritt(anteil)
