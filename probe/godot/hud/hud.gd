extends Skala
## Spiel-HUD im Leder-Look des Live-Spiels (index.html, body.welt3d.leder), Entwurf 2000×923 wie die Web-Referenz.
## Chat oben links, Minikarte mit Leben-/Ausdauer-Röhren oben rechts, SOLO-Band und zwei Spalten Rundknöpfe rechts unten, Fenster daneben.
## Liest nur Spielzustand-Signale; Aktionen nur über Netz.* und Einstellungen.*. Besitzer: HUD.


var _chat_liste: RichTextLabel
var _chat_eingabe: LineEdit
var _chat_kanal := "alle"
var _chat_offen := true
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
	theme = Stil.theme()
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
	Spielzustand.chat_neu.connect(func(_z): _chat_zeichnen())
	Spielzustand.meldung_neu.connect(_meldung_zeigen)
	Spielzustand.handel_geaendert.connect(_handel_geaendert)
	Spielzustand.freunde_geaendert.connect(func(): _fenster_neu("spieler"))
	Spielzustand.quests_geaendert.connect(func(): _fenster_neu("quests"))
	resized.connect(func(): if size != _letzte: _neu())
	_neu()

func _neu() -> void:
	if _geplant or size.x < 50:
		return
	_geplant = true
	_bauen.call_deferred()

func _rechts(x: float) -> float:
	return size.x - sicher.size.x - (2000.0 - x)

func _bauen() -> void:
	_geplant = false
	_letzte = size
	for k in get_children():
		if k.is_in_group("dauer"):
			continue
		remove_child(k)
		k.queue_free()
	_bau_chat()
	_bau_karte()
	_bau_leiste()
	_meldung = SStil.text(self, "", Vector2(size.x * 0.5 - 300, size.y - sicher.size.y - 63.0), Stil.schrift_fett(), 18, Color("fff0c8"), 600, HORIZONTAL_ALIGNMENT_CENTER)
	_meldung.add_theme_constant_override("outline_size", 5)
	_meldung.add_theme_color_override("font_outline_color", Color.BLACK)
	_fenster = null
	_held()
	_chat_zeichnen()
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
func _bau_chat() -> void:
	var _cc := Control.new()   # Chat-Container: Ursprung = links oben im nutzbaren Bereich
	_cc.position = sicher.position
	_cc.scale = Vector2(S_CSS, S_CSS)
	_cc.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(_cc)
	var bh := 156.0 if _chat_offen else 25.8   # Kastenhöhe (gemessen 106 bzw. 18,3 Punkte)
	var rahmen := ColorRect.new()
	rahmen.position = Vector2(10.0 - 6.0, 10.0 - 6.0)     # Kasten (10,10) + 6 px Ringe
	rahmen.size = Vector2(403.3 + 12.0, bh + 12.0)
	var m := LederFenster.leder_material(rahmen.size)
	m.set_shader_parameter("fuell_alpha", 0.16)
	m.set_shader_parameter("ring_farbe2", Color(0.353, 0.227, 0.118, 0.7))
	m.set_shader_parameter("naht_abstand", 5.0)   # CSS outline-offset -6
	m.set_shader_parameter("naht_alpha", 0.6)
	m.set_shader_parameter("naht_phase", 4.0)
	m.set_shader_parameter("naht_periode", 10.0)
	m.set_shader_parameter("naht_dauer", 0.62)
	rahmen.material = m
	rahmen.mouse_filter = Control.MOUSE_FILTER_STOP
	_cc.add_child(rahmen)
	var x0 := 11.5
	var namen := [["alle", "Alle"], ["oeffentlich", "Öffentlich"], ["gruppe", "Gruppe"], ["system", "System"]]
	var bx := 11.5
	for k in namen:
		var rb := Button.new()
		rb.text = Tx.t(k[1])
		rb.position = Vector2(bx, 11.5)
		rb.size = Vector2(87.5, 23.1)
		rb.focus_mode = Control.FOCUS_NONE
		var an: bool = (_chat_kanal == k[0])
		var sb := StyleBoxFlat.new()
		sb.bg_color = Color(0.541, 0.388, 0.133, 0.75) if an else Color(0.29, 0.184, 0.094, 0.55)
		sb.border_color = Color(0.11, 0.07, 0.04, 0.9)
		sb.set_border_width_all(2)
		sb.corner_radius_top_left = 8
		sb.corner_radius_top_right = 8
		sb.content_margin_left = 0
		sb.content_margin_right = 0
		for st in ["normal", "hover", "pressed", "focus"]:
			rb.add_theme_stylebox_override(st, sb)
		rb.add_theme_font_override("font", SStil.titel())
		rb.add_theme_font_size_override("font_size", 13.6)
		rb.add_theme_color_override("font_color", Color("fff3c8") if an else Color("f3e1b8"))
		rb.pressed.connect(func(): _chat_kanal = k[0]; _neu())
		_cc.add_child(rb)
		bx += 91.8
	var kl := Button.new()
	kl.text = "▲" if _chat_offen else "▼"
	kl.position = Vector2(377.7, 11.5)
	kl.size = Vector2(34.2, 23.1)
	kl.focus_mode = Control.FOCUS_NONE
	var sb2 := StyleBoxFlat.new()
	sb2.bg_color = Color(0.29, 0.184, 0.094, 0.55)
	sb2.border_color = Color(0.11, 0.07, 0.04, 0.9)
	sb2.set_border_width_all(2)
	sb2.corner_radius_top_left = 8
	sb2.corner_radius_top_right = 8
	for st in ["normal", "hover", "pressed", "focus"]:
		kl.add_theme_stylebox_override(st, sb2)
	kl.add_theme_font_size_override("font_size", 12)
	kl.add_theme_color_override("font_color", Color("f3e1b8"))
	kl.pressed.connect(func(): _chat_offen = not _chat_offen; _neu())
	_cc.add_child(kl)
	_chat_liste = null
	_chat_eingabe = null
	if not _chat_offen:
		return
	var lb := Panel.new()
	lb.position = Vector2(x0, 34.5)
	lb.size = Vector2(400.4, 89.8)
	var lsb := StyleBoxFlat.new()
	lsb.bg_color = Color(0.118, 0.07, 0.031, 0.3)
	lsb.border_color = Color(0.11, 0.07, 0.04, 0.7)
	lsb.set_border_width_all(2)
	lsb.set_corner_radius_all(8)
	lsb.shadow_color = Color(0, 0, 0, 0.0)
	lb.add_theme_stylebox_override("panel", lsb)
	_cc.add_child(lb)
	_chat_liste = RichTextLabel.new()
	_chat_liste.bbcode_enabled = true
	_chat_liste.scroll_following = true
	_chat_liste.position = Vector2(x0 + 9.4, 44.0)
	_chat_liste.size = Vector2(384.0, 76.0)
	_chat_liste.add_theme_font_override("normal_font", Stil.schrift_text())
	_chat_liste.add_theme_font_size_override("normal_font_size", 14)
	_chat_liste.add_theme_color_override("default_color", Color("fbf1d8"))
	_chat_liste.add_theme_color_override("font_shadow_color", Color(0, 0, 0, 0.9))
	_chat_liste.add_theme_constant_override("shadow_offset_x", 0)
	_chat_liste.add_theme_constant_override("shadow_offset_y", 1)
	_chat_liste.meta_underlined = false
	_chat_liste.meta_clicked.connect(_chat_meta)
	_cc.add_child(_chat_liste)
	var esb := StyleBoxFlat.new()
	esb.bg_color = Color(0.11, 0.063, 0.031, 0.55)
	esb.border_color = Color(0.11, 0.07, 0.04, 0.9)
	esb.set_border_width_all(2)
	esb.set_corner_radius_all(8)
	esb.content_margin_left = 7.0
	esb.content_margin_right = 4.0
	esb.content_margin_top = 0.0
	esb.content_margin_bottom = 0.0
	_chat_eingabe = LineEdit.new()
	_chat_eingabe.placeholder_text = Tx.t("Nachricht eingeben …")
	_chat_eingabe.position = Vector2(116.0, 131.0)
	_chat_eingabe.size = Vector2(254.0, 32.0)
	_chat_eingabe.add_theme_font_override("font", Stil.schrift_text())
	_chat_eingabe.add_theme_font_size_override("font_size", 14)
	_chat_eingabe.add_theme_stylebox_override("normal", esb)
	_chat_eingabe.add_theme_stylebox_override("focus", esb)
	_chat_eingabe.add_theme_color_override("font_color", Color("f3e1b8"))
	_chat_eingabe.add_theme_color_override("font_placeholder_color", Color(0.953, 0.882, 0.722, 0.55))
	_chat_eingabe.text_submitted.connect(_chat_senden)
	_cc.add_child(_chat_eingabe)
	var kbox := Panel.new()   # Kanal-Auswahl: Kasten wie das Eingabefeld
	kbox.position = Vector2(x0, 131.0)
	kbox.size = Vector2(98.0, 32.0)
	kbox.mouse_filter = Control.MOUSE_FILTER_IGNORE
	kbox.add_theme_stylebox_override("panel", esb)
	_cc.add_child(kbox)
	SStil.text(_cc, Tx.t("Öffentlich"), Vector2(x0 + 8.0, 131.0 + 7.0), Stil.schrift_text(), 14, Color("f3e1b8"))
	var chev := Control.new()
	chev.position = Vector2(x0 + 79.0, 131.0 + 9.0)
	chev.size = Vector2(10, 14)
	chev.mouse_filter = Control.MOUSE_FILTER_IGNORE
	chev.draw.connect(func():
		chev.draw_polyline(PackedVector2Array([Vector2(1.5, 5.0), Vector2(5.0, 1.6), Vector2(8.5, 5.0)]), Color("f3e1b8"), 1.6, true)
		chev.draw_polyline(PackedVector2Array([Vector2(1.5, 9.0), Vector2(5.0, 12.4), Vector2(8.5, 9.0)]), Color("f3e1b8"), 1.6, true))
	_cc.add_child(chev)
	var sd := Button.new()
	sd.text = "➤"
	sd.position = Vector2(376.0, 131.0)
	sd.size = Vector2(30.0, 32.0)
	sd.focus_mode = Control.FOCUS_NONE
	for st in ["normal", "hover", "pressed", "focus"]:
		sd.add_theme_stylebox_override(st, esb)
	sd.add_theme_color_override("font_color", Color("f3e1b8"))
	sd.pressed.connect(func(): _chat_senden(_chat_eingabe.text))
	_cc.add_child(sd)

# ── Minikarte, Röhren (Container: Ursprung rechts oben im nutzbaren Bereich) ──
func _bau_karte() -> void:
	var _kc := Control.new()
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
	_karte.mouse_filter = Control.MOUSE_FILTER_IGNORE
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

## Eine Werte-Röhre (body.leder .ez-werte .bal): rinne = Innenrechteck, Ringe 2 dunkel / 3 Gold / 2 dunkel, Füllung mit Lichtverlauf, Medaille oben, Raute unten
func _roehre2(c: Control, rinne: Rect2, anteil: float, oben: Color, unten: Color, symbol: String, zahl: String, med: float, stein: float) -> void:
	var gold := Color("c9a24a")
	c.draw_rect(rinne.grow(4.6), Color("1c120a"))
	c.draw_rect(rinne.grow(3.6), gold)
	c.draw_rect(rinne.grow(1.4), Color("1c120a"))
	c.draw_rect(rinne, Color("1a0d06"))
	var fm = c.get_meta("fuell_%s" % symbol, null)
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
const FENSTER_MAX := 1.4    # größter Faktor der Standardfenster (Rucksack, Skills …), sonst Anpassung an die Bildhöhe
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
		var ps := StyleBoxFlat.new()
		ps.bg_color = Color(0.145, 0.114, 0.078, 0.92)
		ps.border_color = Color("8a6a32")
		ps.set_border_width_all(2)
		ps.set_corner_radius_all(17)
		ps.shadow_color = Color(0, 0, 0, 0.35)
		ps.shadow_size = 8
		ps.shadow_offset = Vector2(0, 6)
		pill.add_theme_stylebox_override("panel", ps)
		pill.mouse_filter = Control.MOUSE_FILTER_IGNORE
		_leiste_c.add_child(pill)
		var cx := pill.position.x + pw * 0.5
		for z in 5:
			var e: Array = KNOEPFE[z * 2 + spalte]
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
				var rs := StyleBoxFlat.new()
				rs.bg_color = Color(0, 0, 0, 0)
				rs.border_color = Color("ffd36a")
				rs.set_border_width_all(2)
				rs.set_corner_radius_all(30)
				rs.shadow_color = Color(1, 0.82, 0.4, 0.55)
				rs.shadow_size = 5
				_sprint_ring.add_theme_stylebox_override("panel", rs)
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
	if _chat_liste == null:
		return
	_chat_liste.clear()
	var n := 0
	for z in Spielzustand.chat:
		var kanal := String(z.get("kanal", "oeffentlich"))
		if kanal == "welt":
			kanal = "oeffentlich"
		if _chat_kanal != "alle" and kanal != _chat_kanal:
			continue
		n += 1
		var von := String(z.get("von", ""))
		_chat_liste.append_text(("[color=#ffd27a]%s[/color] %s\n" % [von, _esc(String(z.get("text", "")))]) if kanal != "system" else ("[color=#f0c870]%s[/color]\n" % _esc(String(z.get("text", "")))))
	if _chat_kanal == "alle" or _chat_kanal == "oeffentlich":
		for a in _handel_anfragen:
			n += 1
			_chat_liste.append_text("[url=handel:%s][color=#8fe3ff][b]%s[/b][/color][/url]\n" % [a["von"], _esc(Tx.t("{1} möchte mit dir handeln – anklicken zum Annehmen.", [a["von"]]))])
	if n == 0:
		_chat_liste.append_text(Tx.t("Noch keine Nachrichten."))

func _esc(t: String) -> String:
	return t.replace("[", "[lb]")

func _chat_senden(t: String) -> void:
	t = t.strip_edges()
	if t != "":
		Netz.chat_senden(t)
	_chat_eingabe.text = ""
	_chat_eingabe.release_focus()

func _meldung_zeigen(m: Dictionary) -> void:
	if _meldung == null or (m.get("art", "") == "fehler" and Spielzustand.verbindung != "im_spiel"):
		return
	_meldung.text = Tx.t(String(m.get("text", "")))
	_meldung.modulate.a = 1.0
	_meldung_zeit = 3.5

func _process(dt: float) -> void:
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
const FENSTER_DATEI := {"rucksack": "inventar", "stil": "stil", "karte": "karte", "quests": "quests", "teleport": "teleport", "ausruestung": "ausruestung", "spieler": "spieler", "skills": "skills", "einstellungen": "einstellungen"}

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
	fenster_schliessen()
	var pfad := "res://hud/fenster_%s.gd" % datei
	if not ResourceLoader.exists(pfad):
		return
	_offen = sk
	var skript: GDScript = load(pfad)
	var inh: Control = skript.new()
	if daten != null and "daten" in inh:
		inh.daten = daten
	if inh is RFenster:
		_rfenster_oeffnen(inh)
		return
	var sz: Vector2 = skript.call("groesse") if skript.has_method("groesse") else LederFenster.STANDARD
	var titel: String = skript.call("titel") if skript.has_method("titel") else datei
	_fenster = LederFenster.new(Tx.t(titel), sz)
	var nb := nutzbar()
	var leiste_links := size.x - sicher.size.x - (852.0 - 763.4) / UZ * S_CSS - 6.0   # linke Kante der Rundknopf-Leiste
	var fw := _fenster.size.x
	var fh := _fenster.size.y
	var standard := datei in ["inventar", "skills", "ausruestung", "stil", "quests", "einstellungen"]
	if standard:   # Standardfenster so groß wie möglich (höchstens FENSTER_MAX), passend zur nutzbaren Höhe
		var w := clampf((nb.size.y - 16.0) / fh, 1.0, FENSTER_MAX)
		_fenster.scale = Vector2(w, w)
		fw *= w
		fh *= w
	if skript.has_method("position"):
		var pp: Vector2 = skript.call("position", size)
		if pp.x > 500.0:   # rechts angedocktes Fenster: links der Rundknopf-Leiste, im nutzbaren Bereich
			_fenster.position = Vector2(minf(pp.x - sicher.size.x, leiste_links - fw), nb.end.y - fh - 6.0 if standard else minf(pp.y, nb.end.y - fh - 4.0))
		else:
			_fenster.position = pp
	elif sz.y > 600.0:
		_fenster.position = Vector2(leiste_links - fw, nb.end.y - fh - 6.0)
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

## Fenster im Theme-Look (RFenster): sitzt rechts am Rand des nutzbaren Bereichs, 6 CSS-Punkte links der Rundknopf-Leiste, unten bündig (wie im Original)
func _rfenster_oeffnen(w: RFenster) -> void:
	var nb := nutzbar()
	var css := 923.0 / 393.0                                 # HUD-Einheiten je CSS-Punkt
	var leiste_links := nb.end.x - (852.0 - 763.4) * css      # linke Kante der linken Säule
	var koerper_rechts := leiste_links - 6.0 * css
	var gs := w.hud_groesse()
	var vers := w.hud_koerper_versatz()
	w.position = Vector2(koerper_rechts - w.elem.x * css - vers.x, nb.end.y - gs.y)
	w.schliessen.connect(fenster_schliessen)
	_fenster_rf = w
	add_child(w)

var _fenster_rf: RFenster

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
	if daten != null and "daten" in inh:
		inh.daten = daten
	var sz: Vector2 = skript.call("groesse") if skript.has_method("groesse") else Vector2(300, 300)
	var lf := LederFenster.new("", sz)
	var ov := Control.new()   # Überlagerung wird als Ganzes vergrößert (Daumen-tauglich)
	var mm := MENUE_MASS if datei == "aktionsmenue" else 1.0
	ov.scale = Vector2(mm, mm)
	ov.size = size / mm
	ov.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(ov)
	ov.add_child(lf)
	_ueber = ov
	if daten is Dictionary and mm != 1.0:
		daten = (daten as Dictionary).duplicate()
		daten["x"] = float(daten.get("x", size.x * 0.5)) / mm
		daten["y"] = float(daten.get("y", size.y * 0.5)) / mm
		if "daten" in inh:
			inh.daten = daten
	if inh.has_signal("schliessen"):
		inh.connect("schliessen", func(): if is_instance_valid(ov): ov.queue_free())
	await get_tree().process_frame
	if not is_instance_valid(lf):
		return
	inh.position = Vector2.ZERO
	inh.size = lf.inhalt.size
	lf.inhalt.add_child(inh)

func fenster_schliessen() -> void:
	_offen = ""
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
