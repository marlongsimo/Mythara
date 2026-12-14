extends Node
## Machbarkeitstest „Godot-WebView“: die Godot-Welt (main.tscn, ohne Server) und darüber das ORIGINAL-HUD des Web-Spiels
## in einer durchsichtigen WKWebView (GDExtension WebAnsicht, nur iOS). Misst FPS, Speicher, Brücken-Latenz, Touch-Treffer.
## Nur auf dem Test-Zweig claude/godot-webview Startszene (project.godot) – nicht Teil des Spiels.

const ZIP := "res://webansicht/web.zip"
const SEITE := "echtzeit/hud.html"

var welt: Node
var web: Object = null            # WebAnsicht (GDExtension); per ClassDB, damit das Skript auch ohne die Bibliothek lädt
var hinweis: Label
var rtt: Array[float] = []
var ping_zeit := 0.0
var kamera_an := false
var karte_an := false
var karte_zeit := 0.0
var karte_ms: Array[float] = []
var kamera_ms: Array[float] = []
var karte_vp: SubViewport
var karte_cam: Camera3D
var karte_lesen := false
var werte_zeit := 0.0
var fps_ohne := "–"
var messlauf := ""
var mess_phase := -1
var mess_zeit := 0.0
var mess_fps: Array[float] = []
var mess_ergebnis: Array[String] = []
var falsch := 0
var welt_tipps := 0
var druck := {}                   # index -> {pos, t, bewegt}
var schilder_n := 0               # Schilder-Test: so viele Figuren-Stellen je Bild an die Seite (0 = aus)
var schild_punkte: Array[Vector3] = []
var schild_lag: Array[float] = []
var schild_godot_ms: Array[float] = []
var punkte_ctl: Control           # rote Godot-Punkte an denselben Stellen (Vergleich: hinkt das HTML hinterher?)
var punkte_pos := PackedVector2Array()
var drehen := false
var schild_seite_ms := 0.0

func _ready() -> void:
	welt = load("res://main.tscn").instantiate()
	add_child(welt)
	hinweis = Label.new()
	hinweis.position = Vector2(20, 300)
	hinweis.add_theme_font_size_override("font_size", 22)
	var cl := CanvasLayer.new()
	cl.layer = 120
	cl.add_child(hinweis)
	add_child(cl)
	if not ClassDB.class_exists("WebAnsicht"):
		hinweis.text = "WebAnsicht fehlt (GDExtension nur auf iOS gebaut) – Welt ohne HUD."
		return
	web = ClassDB.instantiate("WebAnsicht")
	add_child(web)
	web.connect("nachricht", _nachricht)
	web.connect("geladen", func(): hinweis.text = "")
	web.connect("fehler", func(t: String): hinweis.text = "WebView: " + t)
	hinweis.text = "WebView lädt …"
	var ok: bool = web.oeffnen(ZIP, SEITE)
	if not ok:
		hinweis.text = "WebView: " + ZIP + " fehlt (bauen_web.mjs)"
	_karte_bauen()
	punkte_ctl = Control.new()
	punkte_ctl.set_anchors_preset(Control.PRESET_FULL_RECT)
	punkte_ctl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	punkte_ctl.draw.connect(func():
		for p in punkte_pos:
			punkte_ctl.draw_circle(p, 3.0, Color(1, 0.1, 0.1)))
	var pl := CanvasLayer.new()
	pl.layer = 115
	pl.add_child(punkte_ctl)
	add_child(pl)

## Godot-HUD der Probe ausblenden: die Oberfläche kommt aus der WebView
func _godot_hud_aus() -> void:
	for c in welt.get_children():
		if c is CanvasLayer and c.visible:
			c.visible = false

func _process(dt: float) -> void:
	if welt.get("bereit") == true:
		_godot_hud_aus()
	if web == null:
		return
	var t := Time.get_ticks_msec() / 1000.0
	if t - ping_zeit > 0.25:
		ping_zeit = t
		web.js("__bruecke.ping(%d)" % Time.get_ticks_usec())
	if kamera_an:
		_kamera_senden()
	if karte_an:
		_karte_schritt(t)
	if schilder_n > 0:
		_schilder_senden()
	if drehen and "yaw" in welt:
		welt.set("yaw", float(welt.get("yaw")) + dt * 0.6)   # Kamera dreht gleichmäßig (Nachhinken sichtbar machen)
	if t - werte_zeit > 1.0:
		werte_zeit = t
		_werte_senden()
	_messlauf_schritt(dt)

## ───────── Brücke ─────────
func _nachricht(text: String) -> void:
	var m = JSON.parse_string(text)
	if typeof(m) != TYPE_DICTIONARY:
		return
	match str(m.get("art", "")):
		"pong":
			rtt.append((Time.get_ticks_usec() - int(m["t"])) / 1000.0)
			if rtt.size() > 400:
				rtt = rtt.slice(rtt.size() - 400)
		"ping2":
			web.js("__bruecke.pong2(%s)" % str(m["t"]))
		"messlauf":
			_messlauf_starten()
		"kamera_umschalten":
			kamera_an = not kamera_an
		"karte_umschalten":
			karte_an = not karte_an
		"schilder_umschalten":
			var stufen := [0, 50, 100, 200]
			_schilder_an(stufen[(stufen.find(schilder_n) + 1) % stufen.size()])
		"schild_frame":
			# Frames zwischen „Godot hat gezeichnet/gesendet“ und „Seite hat gesetzt“ (gemeldet im nächsten Seitenbild; Rückweg abgezogen)
			var rueck := (_median(rtt) / 2.0) / (1000.0 / maxf(1.0, Engine.get_frames_per_second()))
			schild_lag.append(maxf(0.0, Engine.get_process_frames() - int(m["f"]) - rueck))
			if schild_lag.size() > 120:
				schild_lag.pop_front()
			schild_seite_ms = float(m.get("ms", 0.0))
		"falsch", "falsch_web":
			falsch += 1
		"welt_tipp":
			# Tipp, den die Seite gefangen hat, obwohl dort Welt ist: an die Welt weitergeben (wie ein normaler Tipp)
			var p := _aus_css(Vector2(float(m["x"]), float(m["y"])))
			if welt.has_method("_ziel_setzen"):
				welt.call("_ziel_setzen", p)
		"gehe":
			pass   # im Test: Godot geht schon selbst bei Tipp (main.gd); Weiterleitung würde hier Netz.gehe_zu aufrufen
		_:
			pass

func _werte_senden() -> void:
	var s := rtt.duplicate()
	s.sort()
	var med: float = s[s.size() / 2] if s.size() else 0.0
	var p95: float = s[mini(s.size() - 1, int(s.size() * 0.95))] if s.size() else 0.0
	var w := {
		"fps": Engine.get_frames_per_second(),
		"fps_ohne": fps_ohne,
		"mb": snappedf(web.app_speicher_mb(), 0.1),
		"rtt_med": snappedf(med, 0.1), "rtt_p95": snappedf(p95, 0.1),
		"kamera_ms": snappedf(_mittel(kamera_ms), 0.01), "karte_ms": snappedf(_mittel(karte_ms), 0.1),
		"treffer": web.treffer(), "flaechen": web.flaechen_anzahl(), "falsch": falsch, "welt_tipps": welt_tipps,
		"messlauf": messlauf,
		"vp": "%s Fenster %s Punkte %s" % [str(get_viewport().get_visible_rect().size), str(get_window().size), str(web.groesse_punkte())],
		"schilder": schilder_n, "schild_lag": snappedf(_median(schild_lag), 0.1), "schild_godot_ms": snappedf(_mittel(schild_godot_ms), 0.01),
	}
	web.js("__bruecke.werte(%s)" % JSON.stringify(w))

func _median(a: Array[float]) -> float:
	if a.is_empty():
		return 0.0
	var s := a.duplicate()
	s.sort()
	return s[s.size() / 2]

## Schilder-Test: n feste Weltpunkte um die Bildmitte (Höhe über Boden wie ein Lebensbalken)
func _schilder_an(n: int) -> void:
	schilder_n = n
	drehen = n > 0
	schild_punkte.clear()
	schild_lag.clear()
	punkte_pos = PackedVector2Array()
	if n == 0:
		web.js("__bruecke.schilder(-1,[])")
		punkte_ctl.queue_redraw()
		return
	var cam := get_viewport().get_camera_3d()
	if cam == null:
		return
	var abstand: float = float(welt.get("dist")) if "dist" in welt else 26.0
	var mitte := cam.project_position(get_viewport().get_visible_rect().size / 2.0, abstand)
	var rng := RandomNumberGenerator.new()
	rng.seed = 7
	for i in n:
		var w := rng.randf() * TAU
		var r := sqrt(rng.randf()) * 16.0
		schild_punkte.append(mitte + Vector3(cos(w) * r, 1.9, sin(w) * r))

func _schilder_senden() -> void:
	var cam := get_viewport().get_camera_3d()
	if cam == null:
		return
	var t0 := Time.get_ticks_usec()
	var z := PackedStringArray()
	punkte_pos.resize(schild_punkte.size())
	for i in schild_punkte.size():
		var p := schild_punkte[i]
		if cam.is_position_behind(p):
			z.append("-1"); z.append("-1")
			punkte_pos[i] = Vector2(-99, -99)
			continue
		var v := cam.unproject_position(p)
		punkte_pos[i] = v
		var c := _css(v)
		z.append(str(snappedf(c.x, 0.1))); z.append(str(snappedf(c.y, 0.1)))
	web.js("__bruecke.schilder(%d,[%s])" % [Engine.get_process_frames(), ",".join(z)])
	punkte_ctl.queue_redraw()
	schild_godot_ms.append((Time.get_ticks_usec() - t0) / 1000.0)
	if schild_godot_ms.size() > 120:
		schild_godot_ms.pop_front()

func _mittel(a: Array[float]) -> float:
	if a.is_empty():
		return 0.0
	var s := 0.0
	for x in a:
		s += x
	return s / a.size()

## Kamera je Bild an die Seite: Sicht-Projektion (16 Zahlen) + Größe – damit kann die Seite Schilder (Namen, Balken, Trefferzahlen) über Figuren setzen
func _kamera_senden() -> void:
	var cam := get_viewport().get_camera_3d()
	if cam == null:
		return
	var t0 := Time.get_ticks_usec()
	var pv: Projection = cam.get_camera_projection() * Projection(cam.get_camera_transform().affine_inverse())
	var z := PackedStringArray()
	for i in 4:
		for j in 4:
			z.append(str(snappedf(pv[i][j], 0.00001)))
	web.js("__bruecke.kamera([%s])" % ",".join(z))
	kamera_ms.append((Time.get_ticks_usec() - t0) / 1000.0)
	if kamera_ms.size() > 120:
		kamera_ms.pop_front()

## Minikarte: Godot zeichnet von oben (SubViewport) und schickt alle 1,2 s ein JPEG an die Seite
func _karte_bauen() -> void:
	karte_vp = SubViewport.new()
	karte_vp.size = Vector2i(200, 200)
	karte_vp.render_target_update_mode = SubViewport.UPDATE_DISABLED
	karte_vp.world_3d = get_viewport().world_3d
	karte_cam = Camera3D.new()
	karte_cam.projection = Camera3D.PROJECTION_ORTHOGONAL
	karte_cam.size = 60.0
	karte_vp.add_child(karte_cam)
	add_child(karte_vp)

func _karte_schritt(t: float) -> void:
	if karte_lesen:
		karte_lesen = false
		var t0 := Time.get_ticks_usec()
		var img := karte_vp.get_texture().get_image()
		var jpg := img.save_jpg_to_buffer(0.7)
		web.js("__bruecke.karte('data:image/jpeg;base64,%s')" % Marshalls.raw_to_base64(jpg))
		karte_ms.append((Time.get_ticks_usec() - t0) / 1000.0)
		if karte_ms.size() > 20:
			karte_ms.pop_front()
		return
	if t - karte_zeit > 1.2:
		karte_zeit = t
		var cam := get_viewport().get_camera_3d()
		if cam == null or cam == karte_cam:
			return
		var p := cam.global_position
		karte_cam.global_transform = Transform3D(Basis.looking_at(Vector3.DOWN, Vector3.FORWARD), Vector3(p.x, p.y + 120.0, p.z))
		karte_vp.render_target_update_mode = SubViewport.UPDATE_ONCE
		karte_lesen = true

## ───────── Touch: was bei Godot ankommt, ist Welt. Tipp/langes Drücken an die Seite melden (CSS-Pixel) ─────────
func _css(p: Vector2) -> Vector2:
	var fenster := Vector2(get_window().size)
	var pkt: Vector2 = web.groesse_punkte()
	var px: Vector2 = get_viewport().get_final_transform() * p
	return px * (pkt.x / maxf(1.0, fenster.x))

func _aus_css(c: Vector2) -> Vector2:
	var fenster := Vector2(get_window().size)
	var pkt: Vector2 = web.groesse_punkte()
	return get_viewport().get_final_transform().affine_inverse() * (c * (fenster.x / maxf(1.0, pkt.x)))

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
				welt_tipps += 1
				var c := _css(ev.position)
				web.js("__bruecke.weltTipp(%f,%f)" % [c.x, c.y])
	elif ev is InputEventScreenDrag and druck.has(ev.index):
		var d: Dictionary = druck[ev.index]
		if (ev.position - d["pos"]).length() > 10.0:
			d["bewegt"] = true

func _physics_process(_dt: float) -> void:
	# langes Drücken (450 ms, < 10 px): nur Art und Stelle an die Seite – die Einträge baut der Original-Code (aktionsmenue.ts)
	var jetzt := Time.get_ticks_msec()
	for i in druck:
		var d: Dictionary = druck[i]
		if not d["bewegt"] and not d["lang"] and druck.size() == 1 and jetzt - int(d["t"]) >= 450:
			d["lang"] = true
			var c := _css(d["pos"])
			web.js("__bruecke.lang(%f,%f,'boden','')" % [c.x, c.y])

## ───────── Messlauf: je 6 s ohne WebView, mit WebView ruhig, mit Kamera 60 Hz, mit Kamera + Minikarte ─────────
func _messlauf_starten() -> void:
	mess_phase = 0
	mess_zeit = 0.0
	mess_fps.clear()
	mess_ergebnis.clear()
	messlauf = "läuft …"
	web.sichtbar_setzen(false)
	kamera_an = false
	karte_an = false

func _messlauf_schritt(dt: float) -> void:
	if mess_phase < 0:
		return
	mess_zeit += dt
	if mess_zeit > 1.0:   # 1 s einschwingen, dann 5 s messen
		mess_fps.append(1.0 / maxf(dt, 0.0001))
	if mess_zeit < 6.0:
		return
	var namen := ["ohne WebView", "WebView ruhig", "+Kamera 60 Hz", "+Minikarte 1,2 s", "+200 Schilder, Drehen"]
	var f := _mittel(mess_fps)
	mess_ergebnis.append("%s %.1f FPS" % [namen[mess_phase], f])
	if mess_phase == 0:
		fps_ohne = "%.1f" % f
		web.sichtbar_setzen(true)
	elif mess_phase == 1:
		kamera_an = true
	elif mess_phase == 2:
		karte_an = true
	elif mess_phase == 3:
		_schilder_an(200)
	mess_phase += 1
	mess_zeit = 0.0
	mess_fps.clear()
	messlauf = " · ".join(mess_ergebnis)
	if mess_phase > 4:
		mess_phase = -1
		kamera_an = false
		karte_an = false
		messlauf += " · Nachhinken %.1f Frames, Seite %.2f ms/Bild" % [_median(schild_lag), schild_seite_ms]
		_schilder_an(0)
		messlauf += " · Speicher %.0f MB" % web.app_speicher_mb()
		print("MESSLAUF ", messlauf)
