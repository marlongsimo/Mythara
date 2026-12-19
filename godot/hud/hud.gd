extends Skala
## Spiel-HUD im Leder-Look des Live-Spiels (index.html, body.welt3d.leder), Entwurf 2000×923 wie die Web-Referenz.
## Chat oben links, Minikarte mit Leben-/Ausdauer-Röhren oben rechts, SOLO-Band und zwei Spalten Rundknöpfe rechts unten, Fenster daneben.
## Liest nur Spielzustand-Signale; Aktionen nur über Netz.* und Einstellungen.*. Besitzer: HUD.


var lernen = preload("res://hud/lernwege.gd").new()
var _lp := 0.0
var _lp_max := 1.0
var _ap := 1.0
var _ap_max := 1.0
var _karte: Control
var _balken: Control
var _zahl_ebene: Control
var _kampfart_anzeige: Control
var _kampfart_alt := ""
var _karte_ring := Color("b08a3c")
var _meldung: Label
var _meldung_zeit := 0.0
var _fenster: LederFenster
var _offen := ""
var _tat: Control
var _nord: Control
var _nord_mitte := Vector2.ZERO
var _sprint_ring: Panel
var _handel_anfragen: Array = []   # [{von, bis}] offene Handelsanfragen (im Chat angezeigt, 30 s)
var _geplant := false
var _letzte := Vector2.ZERO
const KNOEPFE := [["stil", "Kampfstil", ""], ["karte", "Karte", ""], ["quests", "Quests", ""], ["sprint", "Sprint", ""], ["rucksack", "Rucksack", "rucksack"], ["teleport", "Teleport", ""], ["ausruestung", "Ausrüstung", "ausruestung"], ["spieler", "Freunde", ""], ["skills", "Skills", "skills"], ["einstellungen", "Einstellungen", "einstellungen"]]

func _ready() -> void:
	entwurf_hoehe = 923.0
	super._ready()
	theme = Riftmere.theme()
	lernen.add_to_group("dauer")
	add_child(lernen)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	var ueber := Control.new()
	ueber.set_script(load("res://hud/ueberkopf.gd"))
	_kopfanzeige = ueber
	add_child(ueber)
	move_child(ueber, 0)
	var xp := Control.new()
	xp.set_script(load("res://hud/xpdrops.gd"))
	add_child(xp)
	_tat = Control.new()
	_tat.set_script(load("res://hud/tatanzeige.gd"))
	add_child(_tat)
	Spielzustand.held_geaendert.connect(_held)
	Kampfzeit.verbinden()   # Abmelden-Sperre im Kampf (15 s)
	Spielzustand.chat_neu.connect(func(_z): _chat_zeichnen())
	Spielzustand.meldung_neu.connect(_meldung_zeigen)
	Spielzustand.handel_geaendert.connect(_handel_geaendert)
	Spielzustand.freunde_geaendert.connect(func(): _fenster_neu("spieler"))
	# Tür/Treppe zu einem Boss-Raum (Lead: orte.gd): Spielzustand.boss_fenster_gewuenscht(instanz, ziel) → Boss-Wahl
	if Spielzustand.has_signal("boss_fenster_gewuenscht"):
		Spielzustand.connect("boss_fenster_gewuenscht", func(instanz: Dictionary, ziel: Vector2): fenster_oeffnen("bosswahl", "bosswahl", {"instanz": instanz, "ziel": ziel}))
	if Spielzustand.has_signal("menge_fragen"):       # „Benutzen auf“ / Herstellen mit Auswahl → Mengenfenster (daten: titel, ergebnisse, los)
		Spielzustand.connect("menge_fragen", func(d: Dictionary): fenster_oeffnen("menge", "menge", d))
	Spielzustand.quests_geaendert.connect(func(): _fenster_neu("quests"))
	Spielzustand.quests_geaendert.connect(_abschluss_pruefen)
	# Etappe 1, Jagdaufträge: Tafel/Meisterin → Fenster; der laufende Auftrag über das Leistensymbol „Jagdauftrag“
	Spielzustand.jagd_zeigen.connect(func(d: Dictionary): fenster_oeffnen("jagd", "jagd", d))
	Spielzustand.server_fenster.connect(_server_fenster)
	Spielzustand.etappen_geaendert.connect(func(): _neu())   # Etappe 1: Jagd-Symbol statt Karte in der Leiste
	# Etappe 2, Lichtergrotte: Fenster (Liam, Lichtkiste, Ende eines Durchgangs) und die Leiste oben während eines Durchgangs
	Spielzustand.grotte_zeigen.connect(func(): fenster_oeffnen("grotte", "grotte", {}))
	var gl := Control.new()
	gl.set_script(load("res://hud/grotte_leiste.gd"))
	add_child(gl)
	var ak := Control.new()   # Etappe 2: Knopf für die Berufsphase der Skilling-Bosse
	ak.set_script(load("res://hud/arbeitknopf.gd"))
	add_child(ak)
	resized.connect(func(): if size != _letzte: _neu())
	_neu()

var _kc_ref: Control
var _admin_taste: Button

## Quest-Abschlussfenster (abschluss.ts): sobald eine Quest „abholbereit“ ist und kein Gespräch offen ist, einmal öffnen; Okay holt den Lohn ab
var _abschluss_gezeigt := {}
var _abschluss_warten := false
func _abschluss_pruefen() -> void:
	var roh = Spielzustand.get("quests_roh")
	if not (roh is Dictionary):
		return
	for id in _abschluss_gezeigt.keys():
		if String(roh.get(id, "")) != "abholbereit":
			_abschluss_gezeigt.erase(id)
	for id in roh:
		if String(roh[id]) == "abholbereit" and not _abschluss_gezeigt.has(id):
			if _offen == "dialog":
				# nach dem Gespräch (ez-quest-abholen im Web kommt am Ende des Dialogs): kurz später erneut prüfen
				if not _abschluss_warten:
					_abschluss_warten = true
					get_tree().create_timer(0.8).timeout.connect(func():
						_abschluss_warten = false
						_abschluss_pruefen())
				return
			_abschluss_gezeigt[id] = true
			fenster_oeffnen("abschluss", "abschluss", {"id": String(id)})
			return

## Selbstprüfung der Minikarte (Gerätefehler „Minikarte fehlt“): nach dem Aufbau Lage und Sichtbarkeit prüfen, in den Log schreiben
## („MINIKARTE …“, auch in user://hud_log.txt) und eine Lage außerhalb des Bildes zurück ins Bild schieben.
func _karte_pruefen() -> void:
	await get_tree().create_timer(1.2).timeout
	if not is_inside_tree():
		return
	var gruende: Array = []
	var vr := get_viewport().get_visible_rect()
	var pos := Vector2.ZERO
	var gr := Vector2.ZERO
	var sichtbar := false
	var erzeugt: bool = _kc_ref != null and is_instance_valid(_kc_ref)
	if not erzeugt:
		gruende.append("Knoten fehlt")
	else:
		sichtbar = _kc_ref.is_visible_in_tree()
		if not sichtbar:
			gruende.append("nicht sichtbar")
		if _karte != null and is_instance_valid(_karte):
			var r: Rect2 = _karte.get_global_transform_with_canvas() * Rect2(Vector2.ZERO, _karte.size)
			pos = r.position
			gr = r.size
			if gr.x < 8.0:
				gruende.append("Größe 0")
			if not vr.encloses(r.grow(-2.0)):
				gruende.append("außerhalb des Bildes")
				var d := Vector2.ZERO          # Rest ins Bild schieben (Container-Koordinaten)
				if r.end.x > vr.end.x: d.x = vr.end.x - r.end.x
				if r.position.x < vr.position.x: d.x = vr.position.x - r.position.x
				if r.end.y > vr.end.y: d.y = vr.end.y - r.end.y
				if r.position.y < vr.position.y: d.y = vr.position.y - r.position.y
				_kc_ref.position += d / (scale * _kc_ref.scale)
		else:
			gruende.append("Kartenknoten fehlt")
	var zeile := "MINIKARTE erzeugt=%s sichtbar=%s Position=%s Größe=%s Bild=%s HUD=%s sicher=%s Grund=%s" % [erzeugt, sichtbar, pos, gr, vr.size, size, sicher, ", ".join(gruende) if not gruende.is_empty() else "ok"]
	print(zeile)
	var f := FileAccess.open("user://hud_log.txt", FileAccess.READ_WRITE if FileAccess.file_exists("user://hud_log.txt") else FileAccess.WRITE)
	if f:
		f.seek_end()
		f.store_line(Time.get_datetime_string_from_system() + " " + zeile)

func _neu() -> void:
	if _geplant or size.x < 50:
		return
	_geplant = true
	_bauen.call_deferred()

func _rechts(x: float) -> float:
	return size.x - sicher.size.x - (2000.0 - x)

var baut := false   # true, während _bauen die alten Teile entfernt (Fenster merken sich dann ihren Zustand, z. B. das laufende Gespräch)
func _bauen() -> void:
	_geplant = false
	_letzte = size
	baut = true
	for k in get_children():
		if k.is_in_group("dauer"):
			continue
		remove_child(k)
		k.queue_free()
	baut = false
	_bau_chat()
	_bau_karte()
	_bau_leiste()
	_meldung = SStil.text(self, "", Vector2(size.x * 0.5 - 300, size.y - sicher.size.y - clampf(Werte.zahl("fenster.meldung.unten", 63.0), 32.0, 175.0)), Stil.schrift_fett(), clampi(Werte.ganz("fenster.meldung.schrift", 18), 12, 26), Color("fff0c8"), 600, HORIZONTAL_ALIGNMENT_CENTER)
	_meldung.add_theme_constant_override("outline_size", 5)
	_meldung.add_theme_color_override("font_outline_color", Color.BLACK)
	_fenster = null
	_held()
	_chat_zeichnen()
	_karte_pruefen.call_deferred()
	if _offen != "":
		var w := _offen
		_offen = ""
		_menue(w)

# ── Chat oben links ──
## Maße aus dem Original auf dem Handy (index.html, Playwright 852×393 wie iPhone quer; gemessen am 12.12.): die Oberfläche läuft dort mit
## CSS-Zoom --uz = 0,7042. Wir zeichnen in „CSS-Einheiten vor dem Zoom“; der Container wird mit S_CSS (= 923/393 · 0,7042) skaliert.
## Position der Elemente = gemessene Bildschirmpunkte / 0,7042 (Ursprung = Ecke des nutzbaren Bereichs).
const UZ := 0.7042
const S_CSS := 923.0 / 393.0 * UZ
var _chatbox: ChatBox

## Chat: eigene Klasse (hud/chat.gd) im Theme-Look; bleibt beim Neuaufbau des HUD bestehen (Gruppe „dauer“), nur die Lage wird neu gesetzt
func _bau_chat() -> void:
	if _chatbox == null or not is_instance_valid(_chatbox):
		_chatbox = ChatBox.new()
		_chatbox.add_to_group("dauer")
		_chatbox.handel_annehmen.connect(func(von): _chat_meta("handel:" + von))
		_chatbox.name_angetippt.connect(func(n): fenster_oeffnen("untersuchen", "untersuchen", {"name": String(n)}))   # Name im Chat antippen = Spielerkarte
		add_child(_chatbox)
	var css := 923.0 / 393.0
	_chatbox.position = nutzbar().position      # der Kasten sitzt im Rahmenbild bei (7,1 / 7,1) CSS-Punkten, wie im Original
	_chatbox.anfragen = _handel_anfragen

# ── Minikarte, Röhren (Container: Ursprung rechts oben im nutzbaren Bereich) ──
## Runder Karten-Knopf unten am Minikarten-Ring (Nutzer 17.12., KANON 02.12. „Weltkarte unter die Minimap“), im Stil der Nordmarke.
## Tipp öffnet bzw. schließt die Weltkarte. Lage relativ zur Kartenmitte nachladbar: minikarte.karte_knopf [x, y] (CSS-Punkte vor dem Zoom).
func _karten_knopf(kc: Control, cx: float, cy: float) -> void:
	var v: Array = Werte.liste("minikarte.karte_knopf", [0.0, 84.0])
	var k := Control.new()
	k.name = "KartenKnopf"
	k.position = Vector2(cx + float(v[0]) - 17.0, cy + float(v[1]) - 17.0)
	k.size = Vector2(34, 34)
	k.mouse_filter = Control.MOUSE_FILTER_STOP
	k.tooltip_text = Tx.t("Karte")
	k.draw.connect(func():
		var c := Vector2(17, 17)
		k.draw_circle(c, 15.0, Color("1c120a"))
		k.draw_circle(c, 13.4, Color("c9a24a"))
		k.draw_circle(c + Vector2(-1.4, -1.6), 10.0, Color("e8c76a"))
		k.draw_circle(c + Vector2(-2.6, -3.0), 5.0, Color("ffe9a8"))
		# gefaltete Karte (drei Felder) mit Wegmarke
		var d := Color("2a170a")
		var pts := PackedVector2Array([Vector2(8.5, 11.5), Vector2(13.5, 9.5), Vector2(20.5, 11.5), Vector2(25.5, 9.5), Vector2(25.5, 22.5), Vector2(20.5, 24.5), Vector2(13.5, 22.5), Vector2(8.5, 24.5), Vector2(8.5, 11.5)])
		k.draw_polyline(pts, d, 1.6, true)
		k.draw_line(Vector2(13.5, 9.5), Vector2(13.5, 22.5), d, 1.2, true)
		k.draw_line(Vector2(20.5, 11.5), Vector2(20.5, 24.5), d, 1.2, true)
		k.draw_circle(Vector2(17.0, 16.0), 1.8, Color("9b2a1a")))
	k.gui_input.connect(func(e: InputEvent):
		if e is InputEventMouseButton and e.button_index == MOUSE_BUTTON_LEFT and not e.pressed:
			FZier.verbraucht()
			fenster_oeffnen("karte", "karte")
		elif e is InputEventMouseButton and e.button_index == MOUSE_BUTTON_LEFT:
			FZier.verbraucht())
	kc.add_child(k)

func _bau_karte() -> void:
	var _kc := Control.new()
	_kc.name = "Minikarte"
	_kc_ref = _kc
	_kc.position = Vector2(size.x - sicher.size.x, sicher.position.y)
	_kc.scale = Vector2(S_CSS, S_CSS)
	_kc.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_kc)
	var cx := -113.9     # Mitte der Karte (gemessen 771,1 / 80,9 Punkte) / UZ, rechts oben = 852
	var cy := 114.9
	var rund := 156.0     # .rund 110,8 Punkte
	var ringd := 1.09 * rund
	# weicher Schatten unter der Karte (0 8px 22px rgba(0,0,0,.65)) und Blau für Solo (Kampfzone)
	var ring := ColorRect.new()
	ring.size = Vector2(ringd, ringd)
	ring.position = Vector2(cx - ring.size.x * 0.5, cy - ring.size.y * 0.5)
	var rm := ShaderMaterial.new()
	rm.shader = load("res://hud/ring.gdshader")
	rm.set_shader_parameter("groesse", ring.size)
	rm.set_shader_parameter("dicke", 12.5)
	rm.set_shader_parameter("linie_abstand", 0.022 * rund)
	ring.material = rm
	ring.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_karte = Control.new()
	_karte.set_script(load("res://hud/minikarte.gd"))
	_karte.position = Vector2(cx - rund * 0.5, cy - rund * 0.5)
	_karte.size = Vector2(rund, rund)
	_karte.mouse_filter = Control.MOUSE_FILTER_STOP   # Klick auf die Karte = dorthin laufen (minikarte.gd _gui_input)
	_kc.add_child(_karte)
	_kc.add_child(ring)
	for sig in [Spielzustand.held_geaendert, Spielzustand.gegner_geaendert, Spielzustand.npc_geaendert, Spielzustand.spieler_geaendert]:
		if not sig.is_connected(_karte_neu):
			sig.connect(_karte_neu)
	# Nordmarke (Medaille: dunkler Grund, Goldrand, Zeiger oben), Mitte (803,9 / 32,8) / UZ
	var n := Control.new()
	_nord = n
	_nord_mitte = Vector2(cx, cy)
	n.position = Vector2(cx - 17.0, cy - 82.5 - 22.0)
	n.size = Vector2(34, 40)
	n.mouse_filter = Control.MOUSE_FILTER_IGNORE
	n.draw.connect(func():
		var c := Vector2(17, 22)
		n.draw_circle(c, 13.2, Color("1c120a"))
		n.draw_circle(c, 11.8, Color("c9a24a"))
		n.draw_circle(c + Vector2(-1.4, -1.6), 8.6, Color("e8c76a"))
		n.draw_circle(c + Vector2(-2.6, -3.0), 4.6, Color("ffe9a8"))
		n.draw_string(Stil.schrift_titel(), Vector2(c.x - 4.6, c.y + 4.6), "N", HORIZONTAL_ALIGNMENT_LEFT, -1, 13, Color("2a170a")))
	_kc.add_child(n)
	_karten_knopf(_kc, cx, cy)
	# Röhren links der Karte
	_balken = Control.new()
	_balken.position = Vector2(-262.0, 40.0)
	_balken.size = Vector2(80, 160)
	_balken.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_balken.draw.connect(_balken_zeichnen)
	_kc.add_child(_balken)
	_zahl_ebene = Control.new()    # Zahl über der Füllung
	_zahl_ebene.position = _balken.position
	_zahl_ebene.size = _balken.size
	_zahl_ebene.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_zahl_ebene.draw.connect(_zahl_zeichnen)
	_kc.add_child(_zahl_ebene)
	# Wirkungsschilder rechtsbündig unter dem Kartenring (wirkanzeige.ts: top = Kartenrahmen unten + 6, right = Kartenrahmen rechts)
	var wirk := Wirkanzeige.new()
	wirk.name = "Wirkungen"
	wirk.scale = Vector2(1.0 / 3.0, 1.0 / 3.0)     # Wirkanzeige rechnet in Bildpunkten (3 je CSS-Punkt)
	wirk.position = Vector2(cx + ringd * 0.5 - Wirkanzeige.MAX_BREITE / 3.0, cy + ringd * 0.5 + 6.0)
	_kc.add_child(wirk)
	# Update-Band oben mittig (updateband.ts: top 8 px)
	var ub := Updateband.new()
	ub.name = "Updateband"
	ub.scale = Vector2(Riftmere.PX, Riftmere.PX)
	ub.position.y = sicher.position.y + 8.0 * 923.0 / 393.0
	add_child(ub)
	var stl := Steinlicht.new()
	stl.name = "Steinlicht"
	add_child(stl)
	# Überblenden beim Sprung (Held wird geleert und tritt neu ein)
	var ueb := Ueberblende.new()
	ueb.name = "Ueberblende"
	add_child(ueb)
	# Admin-Taste (nur in der Admin-Welt): öffnet das Admin-Menü (Spielstand, Teleport)
	_admin_taste = Button.new()
	_admin_taste.theme_type_variation = "AdBtn"
	_admin_taste.text = "ADMIN"
	_admin_taste.focus_mode = Control.FOCUS_NONE
	_admin_taste.scale = Vector2(Riftmere.PX, Riftmere.PX)
	_admin_taste.position = Vector2(sicher.position.x + 8.0 * 923.0 / 393.0, sicher.position.y + 54.0 * 923.0 / 393.0)
	_admin_taste.visible = false
	_admin_taste.pressed.connect(func(): fenster_oeffnen("admin", "admin"))
	add_child(_admin_taste)
	var admin_uhr := Timer.new()
	admin_uhr.wait_time = 1.0
	admin_uhr.autostart = true
	admin_uhr.timeout.connect(func(): _admin_taste.visible = str(Netz.get_meta("welt_id", "beta")) == "admin" and Spielzustand.verbindung == "im_spiel")
	add_child(admin_uhr)
	# Folgen-Balken oben mittig (spielwelt.ts: top 64 px)
	var fo := Folgenband.new()
	fo.name = "Folgenband"
	fo.scale = Vector2(Riftmere.PX, Riftmere.PX)
	fo.position.y = sicher.position.y + 64.0 * 923.0 / 393.0
	add_child(fo)

## Eine Werte-Röhre (body.leder .ez-werte .bal): rinne = Innenrechteck, Ringe 2 dunkel / 3 Gold / 2 dunkel, Füllung mit Lichtverlauf, Medaille oben, Raute unten
func _roehre2(c: Control, rinne: Rect2, anteil: float, oben: Color, unten: Color, symbol: String, zahl: String, med: float, stein: float) -> void:
	var gold := Color("c9a24a")
	c.draw_rect(rinne.grow(4.6), Color("1c120a"))
	c.draw_rect(rinne.grow(3.6), gold)
	c.draw_rect(rinne.grow(1.4), Color("1c120a"))
	c.draw_rect(rinne, Color("1a0d06"))
	var fm = c.get_meta("fuell_%s" % symbol) if c.has_meta("fuell_%s" % symbol) else null
	if fm == null:
		var r := ColorRect.new()
		r.mouse_filter = Control.MOUSE_FILTER_IGNORE
		var sm := ShaderMaterial.new()
		sm.shader = load("res://hud/rinne.gdshader")
		r.material = sm
		c.add_child(r)
		c.set_meta("fuell_%s" % symbol, r)
		fm = r
	var fr: ColorRect = fm
	fr.position = rinne.position
	fr.size = rinne.size
	var mat := fr.material as ShaderMaterial
	mat.set_shader_parameter("groesse", rinne.size)
	mat.set_shader_parameter("oben", oben)
	mat.set_shader_parameter("unten", unten)
	mat.set_shader_parameter("anteil", clampf(anteil, 0.0, 1.0))
	# Medaille oben
	var mp := Vector2(rinne.position.x + rinne.size.x * 0.5, rinne.position.y - 3.0)
	c.draw_circle(mp, med * 0.5 + 3.5, Color("4a2f18"))
	c.draw_circle(mp, med * 0.5 + 1.5, Color("1c120a"))
	c.draw_circle(mp, med * 0.5, Color("c9a24a"))
	c.draw_circle(mp + Vector2(-med * 0.12, -med * 0.14), med * 0.34, Color("f0d48e"))
	c.draw_texture_rect(Svg.tex(symbol, int(med * 0.64), Color("ff5a40") if symbol == "herz" else Color("ffd84a")), Rect2(mp - Vector2(med * 0.32, med * 0.32), Vector2(med * 0.64, med * 0.64)), false)
	# Raute unten
	var rp := Vector2(rinne.position.x + rinne.size.x * 0.5, rinne.position.y + rinne.size.y + 5.0)
	var fc := Color("d8433a") if symbol == "herz" else Color("e8c24a")
	var h := stein * 0.5 * 1.2
	c.draw_colored_polygon(PackedVector2Array([rp + Vector2(0, -h - 2.0), rp + Vector2(h + 2.0, 0), rp + Vector2(0, h + 2.0), rp + Vector2(-h - 2.0, 0)]), Color("1c120a"))
	c.draw_colored_polygon(PackedVector2Array([rp + Vector2(0, -h), rp + Vector2(h, 0), rp + Vector2(0, h), rp + Vector2(-h, 0)]), Color("e8c46a"))
	c.draw_colored_polygon(PackedVector2Array([rp + Vector2(0, -h + 2.0), rp + Vector2(h - 2.0, 0), rp + Vector2(0, h - 2.0), rp + Vector2(-h + 2.0, 0)]), fc)
	if zahl != "":
		_balken_zahl = zahl
		_balken_zahl_rect = rinne

var _balken_zahl := ""
var _balken_zahl_rect := Rect2()
func _zahl_zeichnen() -> void:
	if _balken_zahl == "" or _zahl_ebene == null:
		return
	var fn := Stil.schrift_titel()
	var r := _balken_zahl_rect
	_zahl_ebene.draw_string_outline(fn, Vector2(r.position.x - 10.0, r.position.y + r.size.y - 10.0), _balken_zahl, HORIZONTAL_ALIGNMENT_CENTER, r.size.x + 20.0, 12, 4, Color.BLACK)
	_zahl_ebene.draw_string(fn, Vector2(r.position.x - 10.0, r.position.y + r.size.y - 10.0), _balken_zahl, HORIZONTAL_ALIGNMENT_CENTER, r.size.x + 20.0, 12, Color("fff4e0"))

func _balken_zeichnen() -> void:
	# Lage der Röhren: Leben bal (675,2 / 42,1 Punkte), Ausdauer bal (697,9) – Rinne 20 × 110, 10 × 111
	_roehre2(_balken, Rect2(12.0, 22.4, 19.0, 109.3), _lp / maxf(_lp_max, 1.0), Color("e8503c"), Color("8a1a12"), "herz", str(int(_lp)), 21.0, 15.6)
	_roehre2(_balken, Rect2(42.0, 21.9, 11.5, 111.2), _ap / maxf(_ap_max, 1.0), Color("f4c850"), Color("9a6a14"), "blitz", "", 16.5, 11.4)

func _karte_neu(_a = null) -> void:
	if _zahl_ebene:
		_zahl_ebene.queue_redraw()
	if _karte:
		_karte.queue_redraw()

# ── SOLO-Band und Rundknöpfe ──
## Größenfaktoren fürs Handy (das Live-Spiel nutzt dort kleinere Entwurfsmaße relativ zur Bildhöhe): alles war „eine Nummer zu klein“
const LEISTE_MASS := 1.5    # Rundknopf-Spalten + SOLO
const CHAT_MASS := 1.5      # Chat oben links
const KARTE_MASS := 1.5     # Minikarte mit Röhren
const MENUE_MASS := 2.2     # Aktionsmenü (Zeilen ≈ 66 statt 30)
var _leiste_c: Control

func _bau_leiste() -> void:
	# Container: Ursprung = rechte untere Ecke des nutzbaren Bereichs; CSS-Einheiten (Zoom UZ), Maße aus dem Original gemessen
	_leiste_c = Control.new()
	_leiste_c.position = Vector2(size.x - sicher.size.x, size.y - sicher.size.y)
	_leiste_c.scale = Vector2(S_CSS, S_CSS)
	_leiste_c.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_leiste_c)
	_kampfart_anzeige = Control.new()
	_kampfart_anzeige.set_script(load("res://hud/kampfart.gd"))
	_kampfart_anzeige.size = Vector2(117.0, 31.1)
	_kampfart_anzeige.position = Vector2((762.5 - 852.0) / UZ, (188.7 - 393.0) / UZ)
	_leiste_c.add_child(_kampfart_anzeige)
	_kampfart_alt = ""
	_kampfart_pruefen()
	var pw := 53.6            # Säulenbreite (38,9 Punkte)
	var ph := 242.7           # Säulenhöhe (170,9 Punkte)
	var pt := (215.0 - 393.0) / UZ
	for spalte in 2:
		var px := ((763.4 if spalte == 0 else 806.0) - 852.0) / UZ
		# dunkle Spalte mit Goldbraun-Rand (index.html: linear-gradient(rgba(48,38,26,.92), rgba(26,20,13,.92)), 2 px #8a6a32, Radius 16)
		var pill := Panel.new()
		pill.position = Vector2(px, pt)
		pill.size = Vector2(pw, ph)
		pill.theme_type_variation = "LeisteSaeule"
		pill.mouse_filter = Control.MOUSE_FILTER_IGNORE
		_leiste_c.add_child(pill)
		var cx := pill.position.x + pw * 0.5
		for z in 5:
			var e: Array = knoepfe()[z * 2 + spalte]
			var cy := pt + 7.7 + 21.2 + z * 46.3
			var d := 42.3     # Knopf 29,8 Punkte
			var kr := ColorRect.new()   # Lederkreis mit Ringen 2 dunkel / 2 braun, Naht gestrichelt (outline-offset -5)
			kr.size = Vector2(d + 24.0, d + 24.0)
			kr.position = Vector2(cx, cy) - kr.size * 0.5
			var km := LederFenster.leder_material(kr.size, true)
			km.set_shader_parameter("rand_aussen", 12.0)
			km.set_shader_parameter("ring1", 2.0)
			km.set_shader_parameter("ring2", 4.0)
			km.set_shader_parameter("ring3", 4.0)
			km.set_shader_parameter("naht_abstand", 5.5)
			km.set_shader_parameter("naht_periode", 9.0)
			km.set_shader_parameter("naht_phase", 4.5)
			km.set_shader_parameter("naht_dauer", 0.5)
			km.set_shader_parameter("schatten", 0.2)
			km.set_shader_parameter("knopf", true)
			kr.material = km
			kr.mouse_filter = Control.MOUSE_FILTER_IGNORE
			_leiste_c.add_child(kr)
			var tex: Texture2D = load("res://hud/bilder/lf_%s.webp" % e[0])
			var bs := d * 0.96
			for o in [Vector2(1, 0), Vector2(-1, 0), Vector2(0, 1), Vector2(0, -1), Vector2(0, 2)]:   # dunkle Kontur + Schlagschatten (CSS drop-shadow)
				var sk := TextureRect.new()
				sk.texture = tex
				sk.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
				sk.stretch_mode = TextureRect.STRETCH_SCALE
				sk.size = Vector2(bs, bs)
				sk.position = Vector2(cx, cy) - sk.size * 0.5 + o
				sk.modulate = Color(0.11, 0.07, 0.04, 0.6 if o.y == 2.0 else 1.0)
				sk.mouse_filter = Control.MOUSE_FILTER_IGNORE
				_leiste_c.add_child(sk)
			var b := TextureButton.new()
			b.texture_normal = tex
			b.ignore_texture_size = true
			b.stretch_mode = TextureButton.STRETCH_SCALE
			b.size = Vector2(bs, bs)
			b.position = Vector2(cx, cy) - b.size * 0.5
			b.focus_mode = Control.FOCUS_NONE
			b.tooltip_text = Tx.t(e[1])
			b.pressed.connect(_menue.bind(e[0]))
			_leiste_c.add_child(b)
			if e[0] == "sprint":
				# Goldring, solange der Held rennt (Spielzustand.held.rennt)
				_sprint_ring = Panel.new()
				_sprint_ring.theme_type_variation = "SprintRing"
				_sprint_ring.size = Vector2(d + 6.0, d + 6.0)
				_sprint_ring.position = Vector2(cx, cy) - _sprint_ring.size * 0.5
				_sprint_ring.mouse_filter = Control.MOUSE_FILTER_IGNORE
				_sprint_ring.visible = bool(Spielzustand.held.get("rennt", false))
				_leiste_c.add_child(_sprint_ring)

func _kampfart_pruefen() -> void:
	if _kampfart_anzeige == null:
		return
	var art := String(Spielzustand.get("kampfart") if Spielzustand.get("kampfart") != null else "einzel")
	if art == _kampfart_alt:
		return
	_kampfart_alt = art
	_kampfart_anzeige.call("setze", art)
	_karte_neu()

func _held() -> void:
	var h := Spielzustand.held
	if h.is_empty():
		return
	_lp_max = maxf(1.0, float(h.get("lp_max", 1)))
	_lp = float(h.get("lp", 0))
	_ap_max = maxf(1.0, float(h.get("ausdauer_max", 1)))
	_ap = float(h.get("ausdauer", _ap_max))
	if _sprint_ring and is_instance_valid(_sprint_ring):
		_sprint_ring.visible = bool(h.get("rennt", false))
	if _balken:
		_balken.queue_redraw()

func _chat_zeichnen() -> void:
	if _chatbox and is_instance_valid(_chatbox):
		_chatbox.anfragen = _handel_anfragen
		_chatbox.neu_zeichnen()

func _meldung_zeigen(m: Dictionary) -> void:
	if _meldung == null or (m.get("art", "") == "fehler" and Spielzustand.verbindung != "im_spiel"):
		return
	_meldung.text = Tx.t(String(m.get("text", "")))
	_meldung.modulate.a = 1.0
	_meldung_zeit = clampf(Werte.zahl("fenster.meldung.dauer", 3.5), 1.0, 12.0)

## Fenster an einer Figur oder Station schließen sich, wenn der Held weggeht (Nutzer 17.12.): mehr als fenster.zu_weit Felder (nachladbar, 3)
## von der Stelle, an der das Fenster aufging. Eigene Fenster (Rucksack, Ausrüstung, Werte, Karte, Quests, Einstellungen …) bleiben offen.
## Welche Fenster das sind, steht nachladbar in einstellungen fenster.zu_weit_fenster (Fenster-DATEI, nicht Schlüssel: der Leisten-Reiter
## „Jagdauftrag“ hat den Schlüssel „jagd“ wie das Fenster der Jagdtafel, ist aber fenster_jagdstand und bleibt offen – Fehler 19.12.).
const ZU_WEIT_FENSTER := ["dialog", "laden", "bank", "kontor", "jagd", "grotte", "herstellen", "salon"]
var _offen_ort := Vector2.INF
static func zu_weit_fenster(datei: String) -> bool:
	return datei in Werte.liste("fenster.zu_weit_fenster", ZU_WEIT_FENSTER)
func zu_weit_pruefen() -> bool:
	if _offen_ort == Vector2.INF:
		return false
	var p = Spielzustand.held.get("pos")
	if not (p is Vector2) or (p as Vector2).distance_to(_offen_ort) <= Werte.zahl("fenster.zu_weit", 3.0):
		return false
	_offen_ort = Vector2.INF
	var f = _fenster_rf if _fenster_rf != null and is_instance_valid(_fenster_rf) else _fenster
	if _offen == "dialog" and f != null and is_instance_valid(f) and f.has_method("beenden"):
		f.call("beenden", true)   # meldet dem Server das Ende (dialogzu) und schließt
	if _offen != "":
		fenster_schliessen()
	return true

func _process(dt: float) -> void:
	zu_weit_pruefen()
	_kampfart_pruefen()
	if _nord and is_instance_valid(_nord) and _karte and "rot" in _karte:
		# Nordmarke wandert mit der Kartendrehung um den Ring (Grundstellung oben rechts wie live)
		_nord.position = _nord_mitte + Vector2(0.0, -82.5).rotated(_karte.rot) - Vector2(17.0, 22.0)
	if not _handel_anfragen.is_empty():
		var jetzt := Time.get_ticks_msec()
		var vorher := _handel_anfragen.size()
		_handel_anfragen = _handel_anfragen.filter(func(a): return a["bis"] > jetzt)
		if _handel_anfragen.size() != vorher:
			_chat_zeichnen()
	if _meldung and _meldung_zeit > 0.0:
		_meldung_zeit -= dt
		_meldung.modulate.a = clampf(_meldung_zeit, 0.0, 1.0)

# ── Fenster: jedes liegt in hud/fenster_<name>.gd (Control) mit statischen Funktionen titel(), groesse() -> Vector2 (Entwurfseinheiten),
#    optional position(hud_groesse: Vector2) -> Vector2 und Signal `zaehler(text)`. Knopf-Namen → Dateinamen siehe FENSTER_DATEI.
## Leistenknöpfe: mit Etappe 1 ersetzt „Jagdauftrag“ (Fadenkreuz) den Karten-Knopf wie im Web (rahmen.ts); die Karte öffnet dann die Minikarte
static func knoepfe() -> Array:
	if not (1 in Spielzustand.etappen):
		return KNOEPFE
	return KNOEPFE.map(func(e): return ["jagd", "Jagdauftrag", ""] if e[0] == "karte" else e)

const FENSTER_DATEI := {"rucksack": "inventar", "stil": "stil", "karte": "karte", "quests": "quests", "teleport": "teleport", "ausruestung": "ausruestung", "spieler": "spieler", "skills": "skills", "einstellungen": "einstellungen", "jagd": "jagdstand"}   # Leiste „Jagd“: Seitenfenster wie der Rucksack (17.12.); die Jagdtafel öffnet weiter fenster_jagd

var _kopfanzeige: Control
## Aktionsklick auf einen Gegner (Angreifen/Ansprechen): oben „Angreifen: Wolf“ + „Lv N“ in Gefahrenfarbe – wie live (tatZeigen mit lv, #98).
## Der Welt-Code ruft es mit der Gegner-ID und dem Aktionstext auf, z. B. hud.gegner_aktion(id, "Angreifen")
func gegner_aktion(id, verb := "Angriff") -> void:
	var g: Dictionary = Spielzustand.gegner.get(id, Spielzustand.gegner.get(str(id), {}))
	var art := str(g.get("art", ""))
	var info := Gefahr.lv(art, g)
	var lv := "Lvl %d" % int(info["stufe"]) if int(info["stufe"]) > 0 else ""
	tat_zeigen(Tx.t(verb) + ": " + Gefahr.anzeigename(art, g), lv, info["farbe"])

## „Untersuchen“ im Aktionsmenü: Chatzeile „Wolf (Lvl 5, leicht)“ – wie live (spielwelt.ts)
func gegner_untersuchen_text(id) -> String:
	var g: Dictionary = Spielzustand.gegner.get(id, Spielzustand.gegner.get(str(id), {}))
	var art := str(g.get("art", ""))
	var info := Gefahr.lv(art, g)
	return "%s (Lvl %d%s)" % [Gefahr.anzeigename(art, g), int(info["stufe"]), (", " + str(info["text"])) if str(info["text"]) != "" else ""]

func _menue(was: String) -> void:
	if was == "sprint":   # Rennen an/aus (Laufenergie): kein Fenster
		Netz.rennen(not bool(Spielzustand.held.get("rennt", false)))
		return
	if was == "teleport":   # Heimteleport wie im Web (Knopf/Taste T): direkt zum Heimort, kein Menü (das Wegstein-Menü gehört dem Wegstein-Reiben)
		Netz.heimteleport()
		return
	fenster_oeffnen(FENSTER_DATEI.get(was, was), was)

## Öffnet (oder schließt, wenn schon offen) das Fenster hud/fenster_<datei>.gd. `schluessel` unterscheidet Fenster desselben Skripts.
func fenster_oeffnen(datei: String, schluessel := "", daten = null) -> void:
	var sk := schluessel if schluessel != "" else datei
	# Überlagerungen (Aktionsmenü, Tipp) liegen über dem offenen Fenster und schließen es nicht
	if datei in UEBERLAGERUNG:
		_ueberlagerung_oeffnen(datei, daten)
		return
	if _offen == sk:
		fenster_schliessen()
		return
	fenster_schliessen(true)
	var pfad := "res://hud/fenster_%s.gd" % datei
	if not ResourceLoader.exists(pfad):
		return
	_offen = sk
	_offen_ort = Spielzustand.held.get("pos", Vector2.INF) if zu_weit_fenster(datei) and Spielzustand.held.get("pos") is Vector2 else Vector2.INF
	Ton.fenster(true)
	var skript: GDScript = load(pfad)
	var inh: Control = skript.new()
	lernen.ereignis("fenster", sk)
	if daten != null and "daten" in inh:
		inh.daten = daten
	if inh is RFenster:
		_rfenster_oeffnen(inh)
		return
	if skript.has_method("frei") and skript.call("frei"):   # Bank: eigene Platzierung, Rucksack daneben
		_fenster_rf = inh
		add_child(inh)
		if inh.has_signal("schliessen"):
			inh.connect("schliessen", fenster_schliessen)
		return
	if skript.has_method("direkt") and skript.call("direkt"):
		_direkt_oeffnen(inh)
		return
	var sz: Vector2 = skript.call("groesse") if skript.has_method("groesse") else LederFenster.STANDARD
	var titel: String = skript.call("titel") if skript.has_method("titel") else datei
	_fenster = LederFenster.new(Tx.t(titel), sz)
	var nb := nutzbar()
	var leiste_links := size.x - sicher.size.x - (852.0 - 763.4) / UZ * S_CSS - 6.0   # linke Kante der Rundknopf-Leiste
	var fw := _fenster.size.x
	var fh := _fenster.size.y
	var standard := datei in ["inventar", "skills", "ausruestung", "stil", "quests", "einstellungen"]
	if standard:   # Standardfenster so groß wie möglich (höchstens fenster.max_faktor), passend zur nutzbaren Höhe
		var w := clampf((nb.size.y - clampf(Werte.zahl("fenster.hoehenreserve", 16.0), 8.0, 64.0)) / fh, 1.0, clampf(Werte.zahl("fenster.max_faktor", 1.4), 1.0, 1.8))
		_fenster.scale = Vector2(w, w)
		fw *= w
		fh *= w
	if skript.has_method("position"):
		var pp: Vector2 = skript.call("position", size)
		if pp.x > 500.0:   # rechts angedocktes Fenster: links der Rundknopf-Leiste, im nutzbaren Bereich
			_fenster.position = Vector2(minf(pp.x - sicher.size.x, leiste_links - fw), nb.end.y - fh - clampf(Werte.zahl("fenster.unten", 6.0), 0.0, 20.0) if standard else minf(pp.y, nb.end.y - fh - 4.0))
		else:
			_fenster.position = pp
	elif sz.y > 600.0:
		_fenster.position = Vector2(leiste_links - fw, nb.end.y - fh - clampf(Werte.zahl("fenster.unten", 6.0), 0.0, 20.0))
	else:   # kleine Fenster: genau in der Mitte des nutzbaren Bereichs
		_fenster.position = Vector2(nb.position.x + (nb.size.x - fw) * 0.5, nb.position.y + (nb.size.y - fh) * 0.5)
	_fenster.geschlossen.connect(fenster_schliessen)
	add_child(_fenster)
	await get_tree().process_frame
	if _fenster == null:
		return
	inh.position = Vector2.ZERO
	inh.size = _fenster.inhalt.size
	if inh.has_signal("zaehler"):
		inh.connect("zaehler", _fenster.zaehler_setzen)   # vor add_child: manche Fenster melden den Zähler schon in _ready
	_fenster.inhalt.add_child(inh)
	if inh.has_signal("schliessen"):
		inh.connect("schliessen", fenster_schliessen)

## Gespräch: ersetzt den Chat an derselben Stelle (Original: #ez-gespraech.imchat), CSS-Einheiten, der Chat ist solange verborgen
func _direkt_oeffnen(inh: Control) -> void:
	var css := 923.0 / 393.0
	inh.scale = Vector2(css, css)
	inh.position = nutzbar().position + Vector2.ONE * clampf(Werte.zahl("dialog.ursprung", 7.1), 2.0, 25.0) * css
	if _chatbox and is_instance_valid(_chatbox):
		_chatbox.visible = false
	inh.tree_exited.connect(func(): if _chatbox and is_instance_valid(_chatbox): _chatbox.visible = true)
	if inh.has_signal("schliessen"):
		inh.connect("schliessen", fenster_schliessen)
	_fenster_rf = inh
	add_child(inh)

## Fenster im Theme-Look (RFenster): sitzt rechts am Rand des nutzbaren Bereichs, 6 CSS-Punkte links der Rundknopf-Leiste, unten bündig (wie im Original)
func _rfenster_oeffnen(w: RFenster) -> void:
	var nb := nutzbar()
	var css := 923.0 / 393.0                                 # HUD-Einheiten je CSS-Punkt
	var leiste_links := nb.end.x - (852.0 - 763.4) * css      # linke Kante der linken Säule
	var koerper_rechts := leiste_links - Werte.leistenabstand() * css
	var gs := w.hud_groesse()
	var vers := w.hud_koerper_versatz()
	w.position = Vector2(koerper_rechts - w.elem.x * css - vers.x, nb.end.y - gs.y - clampf(Werte.zahl("fenster.seite_unten", 0.0), 0.0, 22.0))
	w.schliessen.connect(fenster_schliessen)
	_fenster_rf = w
	add_child(w)

var _fenster_rf: Control

## Rucksack als Beigabe neben einem freien Fenster (Bank): Theme-Fenster an der üblichen Stelle links der Leiste; geht mit dem Besitzer wieder weg
func rucksack_beigabe_oeffnen(w: RFenster) -> void:
	var nb := nutzbar()
	var css := 923.0 / 393.0
	var leiste_links := nb.end.x - (852.0 - 763.4) * css
	var gs := w.hud_groesse()
	var vers := w.hud_koerper_versatz()
	w.position = Vector2(leiste_links - Werte.leistenabstand() * css - w.elem.x * css - vers.x, nb.end.y - gs.y - clampf(Werte.zahl("fenster.seite_unten", 0.0), 0.0, 22.0))
	add_child(w)

const UEBERLAGERUNG := ["aktionsmenue", "tipp"]
var _ueber: Control

func _ueberlagerung_oeffnen(datei: String, daten) -> void:
	if _ueber and is_instance_valid(_ueber):
		_ueber.queue_free()
	_ueber = null
	var pfad := "res://hud/fenster_%s.gd" % datei
	if not ResourceLoader.exists(pfad):
		return
	var skript: GDScript = load(pfad)
	var inh: Control = skript.new()
	var d: Dictionary = (daten as Dictionary).duplicate() if daten is Dictionary else {}
	d["hud_size"] = size
	if "daten" in inh:
		inh.daten = d
	if inh.has_signal("schliessen"):
		inh.connect("schliessen", func(): if is_instance_valid(inh): inh.queue_free())
	inh.position = Vector2.ZERO
	add_child(inh)
	_ueber = inh

## Server-Fenster öffnen (gleiche id: neu aufbauen) oder auf {zu:true} schließen
func _server_fenster(d: Dictionary) -> void:
	var id := "server:" + String(d.get("id", ""))
	if bool(d.get("zu", false)):
		if _offen == id:
			fenster_schliessen()
		return
	if _offen == id:
		fenster_schliessen(true)
	fenster_oeffnen("server", id, d)

func fenster_schliessen(stumm := false) -> void:
	if _offen != "" and not stumm:
		Ton.fenster(false)
	_offen = ""
	_offen_ort = Vector2.INF
	if _fenster and is_instance_valid(_fenster):
		_fenster.queue_free()
	_fenster = null
	if _fenster_rf and is_instance_valid(_fenster_rf):
		_fenster_rf.queue_free()
	_fenster_rf = null

# ── Handel: Anfrage-Abfrage, offenes Handelsfenster ──

func _fenster_neu(schluessel: String) -> void:
	# Fenster mit Serverdaten neu aufbauen, wenn es gerade offen ist
	if _offen == schluessel:
		var d: String = FENSTER_DATEI.get(schluessel, schluessel)
		_offen = ""
		fenster_oeffnen(d, schluessel)

func _handel_geaendert() -> void:
	var h: Dictionary = Spielzustand.handel
	if h.is_empty():
		if _offen == "handel":
			fenster_schliessen()
		return
	if h.has("anfrage_von"):
		# Anfrage erscheint im Chat (anders eingefärbt, anklickbar), 30 s gültig – kein Fenster
		var von := String(h["anfrage_von"])
		_handel_anfragen = _handel_anfragen.filter(func(a): return a["von"] != von)
		_handel_anfragen.append({"von": von, "bis": Time.get_ticks_msec() + 30000})
		_chat_zeichnen()
		return
	_handel_anfragen.clear()
	_chat_zeichnen()
	if _offen == "handel":
		_fenster_neu("handel")
	else:
		fenster_oeffnen("handel", "handel")

func _chat_meta(meta) -> void:
	var m := String(meta)
	if m.begins_with("handel:"):
		var von := m.substr(7)
		_handel_anfragen = _handel_anfragen.filter(func(a): return a["von"] != von)
		Netz.handel_anfrage_annehmen(von)
		_chat_zeichnen()

## Kurz oben Mitte zeigen, was der Held tut („Eiche fällen“ → „Fällen: Eiche“); optional Gegnerlevel in Farbe
func tat_zeigen(text: String, lv_text := "", lv_farbe := Color.WHITE) -> void:
	if _tat:
		_tat.zeigen(text, lv_text, lv_farbe)
