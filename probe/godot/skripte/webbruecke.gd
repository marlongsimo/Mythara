extends Node
## Brücke WebView ↔ Darsteller (Rolle C): öffnet das Original-HUD in der durchsichtigen WebView (GDExtension WebAnsicht, nur iOS),
## reicht Nachrichten der Seite an den Darsteller und Kamera/Treffer zurück. Start: main.gd mit Argument `darsteller` und vorhandener Erweiterung.
## Ohne WebAnsicht (Desktop, Cloud-Test) passiert nichts; der Darsteller läuft trotzdem (Selbsttest `dtest`).

var ZIP := "res://webansicht/app.zip"     # volle App-Fassung (Anmeldung + HUD); Rückfall: Test-HUD
var SEITE := "echtzeit/index.html"

var haupt: Node
var darsteller: Node
var web: Object = null
## Vorspann (Kamerafahrt hinter Anmeldung/Willkommen): erst nach Freigabe der Vorschau durch den Nutzer auf true setzen
const VORSPANN_FREIGEGEBEN := true
const SOLO_PRUEFUNG := "(function(){try{var b=[].slice.call(document.querySelectorAll('button,div,span,a')).filter(function(e){return e.children.length===0&&/^\\s*solo\\s*$/i.test(e.textContent||'')})[0];if(!b||!window.__rmStapel)return;var r=b.getBoundingClientRect();if(r.width<2)return;var x=Math.round(r.left+r.width/2),y=Math.round(r.top+r.height/2);var t=document.elementsFromPoint(x,y)[0];if(!t||t===b||b.contains(t))return;var k=window.__rmStapel(x,y);if(window.__rmSoloK===k)return;window.__rmSoloK=k;console.warn('Etwas liegt ueber SOLO ('+x+','+y+'): '+k)}catch(e){}})()"
const MESSEN := true   # Bau 88: Messfeld der Seite einschalten (rAF-, Bild-, fs-Abstände); danach auf false
var druck := {}
var karte: Node

func starten(h: Node, d: Node) -> bool:
	haupt = h
	darsteller = d
	if not ClassDB.class_exists("WebAnsicht"):
		return false
	web = ClassDB.instantiate("WebAnsicht")
	add_child(web)
	web.connect("nachricht", _nachricht)
	if not ResourceLoader.exists(ZIP) and not FileAccess.file_exists(ZIP):
		ZIP = "res://webansicht/web.zip"
		SEITE = "echtzeit/hud.html"
	if not web.oeffnen(ZIP, SEITE):
		push_warning("WebView: %s fehlt" % ZIP)
		return false
	karte = load("res://hud/webkarte.gd").new()
	add_child(karte)
	darsteller.css = Callable(self, "_css")
	darsteller.an_seite.connect(func(js: String): web.js(js))
	darsteller.karte_an.connect(func(m: Dictionary): karte.karte_nachricht(m, float((web.groesse_punkte() as Vector2).x)))
	# Godot-HUD ausblenden: die Oberfläche kommt aus der WebView
	for c in haupt.get_children():
		if c is CanvasLayer:
			(c as CanvasLayer).visible = false
	get_tree().create_timer(2.5).timeout.connect(func():
		web.js("__darsteller.geladen({})")
		if MESSEN:
			web.js("window.__rmMessAn && window.__rmMessAn(true)"))   # Messfeld der Seite (Laufen stockt): Foto an die Brücke
	# Diagnose „Boden-Schild über dem SOLO-Knopf“: alle 3 s (höchstens 40 mal) prüfen, ob am Mittelpunkt des SOLO-Knopfs etwas anderes liegt als der Knopf;
	# wenn ja, die Stapelung (Brücke: __rmStapel) einmal je neuer Lage als console.warn ins rote Feld schreiben
	var t := Timer.new()
	t.wait_time = 3.0
	add_child(t)
	var zaehler := [0]
	t.timeout.connect(func():
		zaehler[0] += 1
		if zaehler[0] > 40 or web == null:
			t.stop()
			return
		web.js(SOLO_PRUEFUNG))
	t.start()
	return true

func _process(_dt: float) -> void:
	if web != null:
		darsteller.seite_gross = web.groesse_punkte()

func _nachricht(text: String) -> void:
	var m = JSON.parse_string(text)
	if typeof(m) != TYPE_DICTIONARY:
		return
	if (m as Dictionary).has("b"):
		darsteller.nimm(m["b"])
	elif str(m.get("art", "")) == "vorspann":
		var an := bool(m.get("an", false))   # Seite zeigt Anmeldung/Willkommen (an); Wiederholungen sind ok
		if an and karte != null:
			karte.karte_nachricht({"t": "karte", "r": null}, 0.0)   # Minikarte nur im Spiel
		if VORSPANN_FREIGEGEBEN and darsteller.vorspann != null:
			_neutral(false)                      # Welt rendern (Vorspann zeigt Kamerafahrt)
			darsteller.vorspann.an(an)
			if an:
				web.js("__rmVorspannFrei(true)")   # Seite wird durchsichtig, zeigt Logo; bei jedem an:true erneut (gleicher Wert mehrfach ist ok)
		else:
			_neutral(an)   # bis zur Freigabe: nichts Eingefrorenes hinter der Seite, dunkler Grund (die Seite zeigt ihr Hintergrundbild)
	elif str(m.get("art", "")) == "spiel":
		# an:true NUR auf der Spielseite; sonst (Anmeldung, Willkommen, Heldeneditor, Rechtliches) darf keine eingefrorene Spielwelt sichtbar sein
		var im_spiel := bool(m.get("an", false))
		if im_spiel:
			_neutral(false)
		elif not (VORSPANN_FREIGEGEBEN and darsteller.vorspann != null and darsteller.vorspann.aktiv):
			_neutral(true)
	elif str(m.get("art", "")) == "welt_tipp":   # Seite hat einen Tipp gefangen, obwohl dort Welt ist: wie normalen Tipp behandeln
		if haupt.has_method("_ziel_setzen"):
			haupt.call("_ziel_setzen", _aus_css(Vector2(float(m["x"]), float(m["y"]))))

var _clear_alt := Color.BLACK
var _neutral_an := false
func _neutral(an: bool) -> void:
	if an == _neutral_an:
		return
	_neutral_an = an
	if an:
		_clear_alt = RenderingServer.get_default_clear_color()
		RenderingServer.set_default_clear_color(Color("120d08"))
	else:
		RenderingServer.set_default_clear_color(_clear_alt)
	get_viewport().disable_3d = an   # nichts rendern: spart Akku und zeigt nichts Eingefrorenes

func _css(p: Vector2) -> Vector2:
	var fenster := Vector2(get_window().size)
	var pkt: Vector2 = web.groesse_punkte()
	return (get_viewport().get_final_transform() * p) * (pkt.x / maxf(1.0, fenster.x))

func _aus_css(c: Vector2) -> Vector2:
	var fenster := Vector2(get_window().size)
	var pkt: Vector2 = web.groesse_punkte()
	return get_viewport().get_final_transform().affine_inverse() * (c * (fenster.x / maxf(1.0, pkt.x)))

## Tippen und langes Drücken, die bei Godot ankommen (alles, was nicht HUD ist)
func _input(ev: InputEvent) -> void:
	if web == null:
		return
	if ev is InputEventScreenTouch:
		if ev.pressed:
			druck[ev.index] = {"pos": ev.position, "t": Time.get_ticks_msec(), "bewegt": false, "lang": false}
		elif druck.has(ev.index):
			var d: Dictionary = druck[ev.index]
			druck.erase(ev.index)
			if not d["bewegt"] and not d["lang"] and Time.get_ticks_msec() - int(d["t"]) < 500 and druck.is_empty():
				darsteller.tipp(ev.position)
	elif ev is InputEventScreenDrag and druck.has(ev.index):
		var d: Dictionary = druck[ev.index]
		if (ev.position - d["pos"]).length() > 10.0:
			d["bewegt"] = true

func _physics_process(_dt: float) -> void:
	var jetzt := Time.get_ticks_msec()
	for i in druck:
		var d: Dictionary = druck[i]
		if not d["bewegt"] and not d["lang"] and druck.size() == 1 and jetzt - int(d["t"]) >= 450:
			d["lang"] = true
			darsteller.tipp(d["pos"], true)
