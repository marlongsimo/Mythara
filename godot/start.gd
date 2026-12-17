extends Node
## Start der App: Anmeldung -> Figurenwahl -> Welt (main.tscn). Besitzer: Lead. Siehe ARCHITEKTUR.md.
## Mit dem Startargument „offline“ (oder dem Knopf „Offline-Test“ bei eingeschaltetem Debug-HUD) startet die Welt ohne Server.

var _bild: Control

func _ready() -> void:
	await _inhalte_laden()   # nachladbare Inhalte (Ressourcenpakete) vor dem ersten Bildschirm: kein neuer Build nötig, bei Fehler bleibt der letzte gute Stand
	if "offline" in OS.get_cmdline_user_args():
		_spiel()
		return
	Spielzustand.verbindung_geaendert.connect(_wechsel)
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

## Startbild: Riftmere-Logo auf Schwarz (wie der Boot-Splash bzw. der iOS-Startbildschirm), steht kurz und blendet dann in den Vorspann/die Anmeldung über
func _startbild_ueberblenden() -> void:
	if not ResourceLoader.exists("res://hud/theme/riftmere-logo.png"):
		return
	var cl := CanvasLayer.new()
	cl.layer = 90
	var bg := ColorRect.new()
	bg.color = Color.BLACK
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	bg.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var tr := TextureRect.new()
	tr.texture = load("res://hud/theme/riftmere-logo.png")
	tr.set_anchors_preset(Control.PRESET_FULL_RECT)
	tr.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	tr.mouse_filter = Control.MOUSE_FILTER_IGNORE
	bg.add_child(tr)
	cl.add_child(bg)
	add_child(cl)
	var tw := create_tween()
	tw.tween_interval(1.2)
	tw.tween_property(bg, "modulate:a", 0.0, 1.6)
	tw.tween_callback(cl.queue_free)

## Fenster „Neue Inhalte“ (hud/inhalte_fenster.gd, Entwurf vom Nutzer freigegeben 15.12.): ab 5 MB erst die Frage („Jetzt laden“/„Später“, bei Pflicht nur laden),
## dann der Ladebalken. Erscheint nur, wenn wirklich etwas geladen wird. Danach geht es direkt weiter (Build 106: blieb stehen, Fehlerliste B9).
var _lade_cl: CanvasLayer
var _lade_f: Control

func _inhalte_laden() -> void:
	if not Inhalte.aktiv():
		return
	Inhalte.fortschritt.connect(_lade_fortschritt)
	await Inhalte.aktualisieren(_lade_frage)
	Inhalte.fortschritt.disconnect(_lade_fortschritt)
	_lade_weg()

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
	var ja: bool = await f.antwort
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
