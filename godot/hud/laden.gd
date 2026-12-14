extends Skala
## Ladebildschirm (Vorhang) – 1:1 nach realtime/client/index.html (.vorhang, #ez-start/#ez-laden), Entwurf 2000×923.
## Vollbild laden-hg.webp, unten das Band mit abgeschrägten Ecken: Seelensplitter, „Die Waldmark erwacht“, goldener Balken, „TIPP · …“.
## Fortschritt: Spielzustand.ladefortschritt (0..1, Signal ladefortschritt_geaendert); fehlt er, läuft ein Glanz hin und her. Besitzer: HUD.

const TIPPS := ["Nach einer Pause schläft der Spielserver. Beim ersten Mal dauert das Laden deshalb bis zu einer Minute – danach geht es sofort.", "Kurz tippen läuft hin oder führt die erste Aktion aus – lange drücken (am PC Rechtsklick) zeigt alle Möglichkeiten.", "Die Farbe hinter der Stufe eines Gegners zeigt, wie gefährlich er für dich ist: grün leicht, gelb machbar, orange gefährlich, rot tödlich.", "Leuchtet der Boden unter dir, kommt gleich ein Großangriff – geh rechtzeitig aus dem Feld.", "Tippe im Skills-Fenster auf einen Skill: Unten siehst du, wie viel bis zum nächsten Level fehlt. Lange drücken öffnet das Skillbuch.", "Gelbe Ausrufezeichen auf der Minikarte führen dich zu neuen Quests.", "Reib den Wegstein im Rucksack, um an Orte zu reisen, die du schon freigeschaltet hast.", "In der Bank sortierst du durch Ziehen um. Mit Platzhaltern behält jeder Gegenstand seinen Platz.", "Beim Holzfällen und im Bergbau findest du mit etwas Glück einen kleinen Begleiter.", "Die Karte zeigt dir die ganze Welt – mit + und − zoomst du hinein und heraus."]
var _band: Control
var _balken: Control
var _fuellung: ColorRect
var _tipp: Label
var _zeit := 0.0
var _geplant := false
var _tipp_nr := 0
var _titel: Label
var _titel_text := ""

func _ready() -> void:
	entwurf_hoehe = 923.0
	super._ready()
	neu_angeordnet.connect(_neu)
	_tipp_nr = randi() % TIPPS.size()
	_neu()

func _neu() -> void:
	if _geplant:
		return
	_geplant = true
	_bauen.call_deferred()

func _bauen() -> void:
	_geplant = false
	for k in get_children():
		remove_child(k)
		k.queue_free()
	var bg := SStil.hintergrund(self, "res://hud/bilder/laden_hg.webp")
	var vig := ColorRect.new()   # radial-gradient(… rgba(4,3,8,.55) 80%): sanfte Abdunklung
	vig.color = Color(0.02, 0.012, 0.03, 0.18)
	vig.size = size
	vig.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(vig)
	var b := 600.0
	var h := 118.0
	_band = Control.new()
	_band.size = Vector2(b, h)
	_band.position = Vector2((size.x - b) * 0.5, size.y - 41.0 - h)
	_band.draw.connect(_band_zeichnen)
	_band.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_band)
	# Zeile: Seelensplitter + Text
	var txt := Tx.t("Die Waldmark erwacht")
	var f := SStil.titel()
	var tb := f.get_string_size(txt + "...", HORIZONTAL_ALIGNMENT_LEFT, -1, 16).x
	var x0 := (b - (14.0 + 10.0 + tb)) * 0.5
	var spl := Control.new()
	spl.position = Vector2(x0, 14)
	spl.size = Vector2(14, 20)
	spl.draw.connect(func():
		var pts := PackedVector2Array([Vector2(7, 0), Vector2(14, 7.6), Vector2(10, 20), Vector2(4, 20), Vector2(0, 7.6)])
		var cols := PackedColorArray([Color("f4fdff"), Color("8fd8ff"), Color("1d3a6a"), Color("1d3a6a"), Color("3d7fc0")])
		spl.draw_polygon(pts, cols))
	_band.add_child(spl)
	var l := SStil.text(_band, txt, Vector2(x0 + 24, 12), f, 16, Color("ffe7b0"))
	_titel = l
	_titel_text = txt
	# Balken
	_balken = Control.new()
	_balken.position = Vector2(26, 44)
	_balken.size = Vector2(b - 52, 6)
	_balken.clip_contents = true
	_balken.draw.connect(func():
		_balken.draw_rect(Rect2(Vector2.ZERO, _balken.size), Color("120d08"))
		_balken.draw_rect(Rect2(Vector2.ZERO, _balken.size), Color("5a4528"), false, 1.0))
	_band.add_child(_balken)
	_fuellung = ColorRect.new()
	_fuellung.color = Color("c99a3c")
	_fuellung.size = Vector2(0, 6)
	_balken.add_child(_fuellung)
	# Tipp
	_tipp = Label.new()
	_tipp.position = Vector2(26, 60)
	_tipp.size = Vector2(b - 52, 50)
	_tipp.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_tipp.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_tipp.add_theme_font_override("font", load("res://hud/schrift/cormorant-garamond-latin-400-italic.woff2"))
	_tipp.add_theme_font_size_override("font_size", 17)
	_tipp.add_theme_color_override("font_color", Color("d9c79e"))
	_tipp.text = "%s · %s" % [Tx.t("Tipp").to_upper(), Tx.t(TIPPS[_tipp_nr])]
	_band.add_child(_tipp)

func _band_zeichnen() -> void:
	var b := _band.size.x
	var h := _band.size.y
	var f := 9.0
	var aussen := PackedVector2Array([Vector2(f, 0), Vector2(b - f, 0), Vector2(b, f), Vector2(b, h - f), Vector2(b - f, h), Vector2(f, h), Vector2(0, h - f), Vector2(0, f)])
	_band.draw_colored_polygon(aussen, Color("c99a3c"))
	var i := 1.5
	var innen := PackedVector2Array([Vector2(f, i), Vector2(b - f, i), Vector2(b - i, f), Vector2(b - i, h - f), Vector2(b - f, h - i), Vector2(f, h - i), Vector2(i, h - f), Vector2(i, f)])
	var oben := Color(0.149, 0.114, 0.07, 0.94)
	var unten := Color(0.086, 0.063, 0.039, 0.96)
	var cols := PackedColorArray()
	for p in innen:
		cols.append(oben.lerp(unten, p.y / h))
	_band.draw_polygon(innen, cols)

func _process(dt: float) -> void:
	_zeit += dt
	if _fuellung == null or not is_instance_valid(_fuellung):
		return
	var fp = Spielzustand.get("ladefortschritt")
	var w := _balken.size.x
	if fp == null:
		# „läuft“: ein Glanz (32 %) wandert hin und her
		var t := fmod(_zeit, 1.8) / 1.8
		_fuellung.size.x = w * 0.32
		_fuellung.position.x = lerpf(-w * 0.32, w, t)
	else:
		_fuellung.position.x = 0
		_fuellung.size.x = lerpf(_fuellung.size.x, w * clampf(float(fp), 0.0, 1.0), minf(1.0, dt * 6.0))
	if _titel and is_instance_valid(_titel):
		_titel.text = _titel_text + ".".repeat(int(_zeit * 2.5) % 4)
	# Tipp wechselt alle 8 s
	var nr := (int(_zeit / 8.0) + _tipp_start()) % TIPPS.size()
	if nr != _tipp_nr and _tipp:
		_tipp_nr = nr
		_tipp.text = "%s · %s" % [Tx.t("Tipp").to_upper(), Tx.t(TIPPS[nr])]

var _tipp_basis := -1
func _tipp_start() -> int:
	if _tipp_basis < 0:
		_tipp_basis = _tipp_nr
	return _tipp_basis
