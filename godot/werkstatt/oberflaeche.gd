extends CanvasLayer
## Oberfläche der Werkstatt (alles im Code gebaut): oben die Leiste, links Palette bzw. Werkzeuge, rechts Eigenschaften und Prüfungen, unten Meldungen.

var w   ## werkstatt.gd
var ebene: Control
var _region_wahl: OptionButton
var _regionen: Array = []
var _raster_wahl: OptionButton
var _dach_knopf: CheckButton
var _modus_knoepfe := {}
var _links: VBoxContainer
var _palette: TabContainer
var _werkzeuge: VBoxContainer
var _rechts: VBoxContainer
var _eigenschaften: VBoxContainer
var _pruef_text: RichTextLabel
var _status: Label
var _titel: Label
var _status_zeit := 0.0
var _vorlagen_liste: ItemList
var _reiter: HFlowContainer
var _links_kopf: Label
var _alt_knopf: CheckBox
var alte_zeigen := false         ## Palette: auch alte Teile (ohne neues Modell) zeigen
var _neu_ids := {}               ## ids der neuen Teile (stile.json, huellen.json, Hafen-/Brückenbaukasten)
var _filter_aktiv := false       ## nur wenn die Listen der Welt da sind (sonst alles zeigen)
var _neu_name := {}              ## id -> Name nach dem neuen Modell (stile.json), z. B. „Laubbaum 1 (Sommer)“
var _doppelt := {}               ## ids, deren neues Modell schon ein anderer Eintrag zeigt (nur einer je Modell in der Palette)
var _neu_fuellen: Array = []     ## [fuellen, suche] je Liste
var boden_knopf: CheckButton
var _sogeht: Label               ## Zeile „So geht’s“ über der Welt
var _offen_chip: Label           ## „n Änderungen noch nicht veröffentlicht“
var _st_github: Label
var _st_server: Label
var _st_aenderungen: Label
var _eigen_titel: Label
var _modul_leiste: VBoxContainer ## rechts: Eigenschaften der anderen Reiter (Leiste des Moduls)

## Reiter (Wunsch des Nutzers 15.12.: übersichtlich, mit Symbol und kurzer Erklärung, ohne Fachbegriffe)
const REITER := [
	["objekte", "🏠", "Objekte", "1", "Teil links aussuchen → in die Welt klicken. Gesetzte Teile anklicken, um sie zu ändern."],
	["wege", "〰", "Wege", "2", "„Neuer Weg“ drücken, dann Punkte in die Welt klicken. Punkte ziehen zum Verschieben."],
	["boden", "🎨", "Boden", "3", "Bodenart links wählen, dann mit der linken Maus in die Welt malen."],
	["gelaende", "⛰", "Gelände", "6", "Werkzeug links wählen (heben, senken, glätten, Wasser), dann in die Welt malen."],
	["lager", "⚔", "Lager", "4", "„Neues Lager“ drücken und in die Welt klicken. Ein Lager anklicken, um Gegner und Bereich einzustellen."],
	["npcs", "🧑", "Figuren", "5", "Figur anklicken zum Verschieben oder Drehen. Neue Bewohner: Figur links wählen, dann in die Welt klicken."],
	["skilling", "🌲", "Rohstoffe", "7", "Rohstoff unter „Neu setzen“ wählen → in die Welt klicken. Vorhandene anklicken zum Verschieben oder Löschen."],
	["haus", "🏡", "Haus", "9", "Größe, Geschosse, Dach und Anbau einstellen – das Haus erscheint in der Mitte. „Speichern und setzen“, dann in die Welt klicken."],
	["stationen", "🔨", "Stationen", "8", "Station unter „Neu setzen“ wählen → in die Welt klicken. Vorhandene anklicken zum Verschieben oder Löschen."],
	["einstellungen", "⚙", "Einstellungen", "0", "Werte der App ändern (Tippflächen, Bildfarbe, Fenster …), ohne neuen Build: ändern → Veröffentlichen → Nachladen."],
	["neuigkeiten", "📰", "Neuigkeiten", "-", "Meldungen für die Willkommensseite schreiben: Titel, Datum, Bild, Text. Veröffentlichen → Merge → erscheint auf riftmere.de (Web, Desktop, App)."],
	["gegner", "👹", "Gegner", "=", "Gegner links wählen, Werte rechts ändern (Leben, Tempo, Kampfwerte, Abwehr). Nur Abweichungen vom Grundwert werden gespeichert. Prüfen → Veröffentlichen."],
	["spawn", "🗺", "Spawn-Gebiete", "[", "Wo welche Gegner stehen: Reichweite, Stufenband je Land, Gegnerarten je Gelände. Nach dem Merge läuft gegnerplaetze.py."],
	["beute", "💰", "Beute und Läden", "]", "Wurfchancen, Stückzahlen und Ladenpreise feinjustieren, mit Drop-Simulation. Nur Abweichungen vom Grundwert werden gespeichert."],
]
const Stil := preload("res://werkstatt/stil.gd")
const BREITE_REITER := 172
const STATUS_HOEHE := 34
const BREITE_LINKS := 280
const BREITE_RECHTS := 300
const HOEHE_OBEN := 56

const KATEGORIEN := [
	["Häuser", ["gebaeude"]],
	["Bauteile", ["bauteil"]],
	["Deko", ["kleinteil", "sonderort", "wasserbau"]],
	["Hafen", ["hafen"]],
	["Natur", ["bewuchs", "fels"]],
]

func _init(werkstatt) -> void:
	w = werkstatt
	layer = 10

func _ready() -> void:
	var thema := Stil.theme(true)   # gemeinsamer Werkstatt-Stil (werkstatt/stil.gd)
	ebene = Control.new()
	ebene.set_anchors_preset(Control.PRESET_FULL_RECT)
	ebene.mouse_filter = Control.MOUSE_FILTER_IGNORE
	ebene.theme = thema
	add_child(ebene)
	_oben_bauen()
	_reiter_bauen()
	_links_bauen()
	_rechts_bauen()
	_sogeht_bauen()
	_unten_bauen()
	_status = Label.new()
	_status.position = Vector2(BREITE_REITER + BREITE_LINKS + 16, 0)
	_status.anchor_top = 1.0
	_status.anchor_bottom = 1.0
	_status.offset_top = -62
	_status.add_theme_color_override("font_color", Color(1, 1, 0.9))
	_status.add_theme_color_override("font_outline_color", Color(0, 0, 0))
	_status.add_theme_constant_override("outline_size", 5)
	ebene.add_child(_status)
	w.einstellungen.ui_seite(ebene)
	w.neuigkeiten.ui_seite(ebene)
	w.gegner.ui_seite(ebene)
	w.spawn.ui_seite(ebene)
	w.beute.ui_seite(ebene)

func _panel(_farbe := Color(0, 0, 0, 0)) -> PanelContainer:
	var p := PanelContainer.new()
	var c := Stil.farben(true)
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(c["flaeche"].r, c["flaeche"].g, c["flaeche"].b, 0.96)
	sb.border_color = c["rand"]
	sb.set_border_width_all(1)
	sb.set_corner_radius_all(10)
	sb.set_content_margin_all(10)
	p.add_theme_stylebox_override("panel", sb)
	return p

func _knopf(text: String, f: Callable, tipp := "") -> Button:
	var b := Button.new()
	b.text = text
	b.tooltip_text = tipp
	b.focus_mode = Control.FOCUS_NONE
	b.pressed.connect(f)
	return b

# ───────────────────────── Leiste oben ─────────────────────────
func _farbknopf(text: String, f: Callable, _farbe: Color, tipp := "") -> Button:
	var b := _knopf(text, f, tipp)
	if text.contains("Veröffentlichen"):
		b.theme_type_variation = "Haupt"   # die eine Hauptaktion
	return b

func _oben_bauen() -> void:
	var p := _panel(Color(0.11, 0.13, 0.15, 1.0))
	p.set_anchors_preset(Control.PRESET_TOP_WIDE)
	p.custom_minimum_size.y = HOEHE_OBEN
	ebene.add_child(p)
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 10)
	p.add_child(h)
	_titel = Label.new()
	_titel.text = "Riftmere Werkstatt"
	_titel.add_theme_font_size_override("font_size", 18)
	h.add_child(_titel)
	_region_wahl = OptionButton.new()
	_region_wahl.focus_mode = Control.FOCUS_NONE
	_region_wahl.custom_minimum_size.x = 180
	_region_wahl.fit_to_longest_item = false
	_region_wahl.clip_text = true
	_region_wahl.item_selected.connect(func(i): w.region_laden(String(_regionen[i]["id"])))
	h.add_child(_region_wahl)
	_raster_wahl = OptionButton.new()
	_raster_wahl.focus_mode = Control.FOCUS_NONE
	_raster_wahl.tooltip_text = "Raster: worauf Teile einrasten (Taste G)"
	for t in ["Raster 2 m", "Raster 1 m", "Raster 0,5 m", "frei"]:
		_raster_wahl.add_item(t)
	_raster_wahl.item_selected.connect(func(i): w.raster = [2.0, 1.0, 0.5, 0.0][i])
	h.add_child(_raster_wahl)
	_dach_knopf = CheckButton.new()
	_dach_knopf.text = "Dächer"
	_dach_knopf.tooltip_text = "Dächer zeigen (Taste H)"
	_dach_knopf.button_pressed = true
	_dach_knopf.focus_mode = Control.FOCUS_NONE
	_dach_knopf.toggled.connect(func(an): w.daecher(an))
	h.add_child(_dach_knopf)
	var nb := CheckButton.new()
	boden_knopf = nb
	nb.text = "Neuer Boden"
	nb.tooltip_text = "Bodenbaukasten zur Ansicht (nur in der Werkstatt) – das Spiel zeigt den bisherigen Boden"
	nb.button_pressed = w.neuer_boden
	nb.focus_mode = Control.FOCUS_NONE
	nb.toggled.connect(func(an): w.boden_umschalten(an))
	h.add_child(nb)
	var luecke := Control.new()
	luecke.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	h.add_child(luecke)
	h.add_child(_knopf("↶ Zurück", w.rueckgaengig, "Rückgängig (⌘Z)"))
	h.add_child(_knopf("↷ Vor", w.wiederholen, "Wiederholen (⌘⇧Z)"))
	_offen_chip = Label.new()
	_offen_chip.add_theme_font_size_override("font_size", 14)
	var cs := StyleBoxFlat.new()
	cs.bg_color = Color(0.25, 0.19, 0.07)
	cs.border_color = Stil.farbe("geaendert")
	cs.set_border_width_all(1)
	cs.set_corner_radius_all(14)
	cs.content_margin_left = 12
	cs.content_margin_right = 12
	cs.content_margin_top = 4
	cs.content_margin_bottom = 4
	_offen_chip.add_theme_stylebox_override("normal", cs)
	_offen_chip.add_theme_color_override("font_color", Stil.farbe("geaendert"))
	_offen_chip.visible = false
	h.add_child(_offen_chip)
	h.add_child(_farbknopf("💾 Speichern", w.speichern, Color(0.18, 0.44, 0.31), "Speichert deine Änderungen auf diesem Mac (⌘S)"))
	h.add_child(_knopf("⟳", _aktualisieren, "Aktualisieren: holt den neuesten Stand der Welt aus dem Spiel"))
	h.add_child(_farbknopf("⬆ Veröffentlichen", _veroeffentlichen, Color(0.17, 0.36, 0.56), "Schickt deine Änderungen als Vorschlag ans Spiel"))

## Reiter links als senkrechte Leiste: Symbol und Name
func _reiter_bauen() -> void:
	var p := PanelContainer.new()
	p.theme_type_variation = "Seitenleiste"
	p.anchor_bottom = 1.0
	p.offset_top = HOEHE_OBEN
	p.offset_bottom = -STATUS_HOEHE
	p.offset_right = BREITE_REITER
	ebene.add_child(p)
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 3)
	p.add_child(v)
	var gruppe := ButtonGroup.new()
	var abschnitt := ""
	for r in REITER:
		var a := "App und Inhalte" if r[0] in ["einstellungen", "neuigkeiten", "gegner", "spawn", "beute"] else "Welt"
		if a != abschnitt:
			abschnitt = a
			var l := Label.new()
			l.text = a.to_upper()
			l.theme_type_variation = "Klein"
			l.custom_minimum_size.y = 26
			l.vertical_alignment = VERTICAL_ALIGNMENT_BOTTOM
			v.add_child(l)
		var b := Button.new()
		b.theme_type_variation = "Flach"
		b.text = "%s   %s" % [r[1], r[2]]
		b.alignment = HORIZONTAL_ALIGNMENT_LEFT
		b.tooltip_text = "%s (Taste %s)\n%s" % [r[2], r[3], r[4]]
		b.toggle_mode = true
		b.button_group = gruppe
		b.focus_mode = Control.FOCUS_NONE
		b.custom_minimum_size = Vector2(BREITE_REITER - 20, 40)
		b.pressed.connect(modus_setzen.bind(r[0]))
		_modus_knoepfe[r[0]] = b
		v.add_child(b)

## „So geht’s“-Zeile über der Welt (je Reiter ein Satz)
func _sogeht_bauen() -> void:
	var p := _panel(Color(0.16, 0.2, 0.25, 0.97))
	p.anchor_right = 1.0
	p.offset_left = BREITE_REITER + BREITE_LINKS
	p.offset_right = -BREITE_RECHTS
	p.offset_top = HOEHE_OBEN
	ebene.add_child(p)
	_sogeht = Label.new()
	_sogeht.autowrap_mode = TextServer.AUTOWRAP_WORD
	_sogeht.add_theme_color_override("font_color", Color(0.87, 0.91, 0.95))
	p.add_child(_sogeht)

## Statusleiste unten (volle Breite): Tastenhinweis links; rechts GitHub, Server-Schlüssel, offene Änderungen
func _unten_bauen() -> void:
	var p := PanelContainer.new()
	p.theme_type_variation = "Leiste"
	p.anchor_top = 1.0
	p.anchor_bottom = 1.0
	p.anchor_right = 1.0
	p.offset_top = -STATUS_HOEHE
	ebene.add_child(p)
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 18)
	p.add_child(h)
	var l := Label.new()
	l.text = "Klick wählen  ·  Ziehen verschieben  ·  R drehen  ·  T anhängen  ·  Entf löschen  ·  ⌘Z zurück  ·  rechte Maus Blick drehen"
	l.theme_type_variation = "Klein"
	l.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	l.clip_text = true
	h.add_child(l)
	_st_github = Label.new()
	_st_github.theme_type_variation = "Klein"
	h.add_child(_st_github)
	_st_server = Label.new()
	_st_server.theme_type_variation = "Klein"
	h.add_child(_st_server)
	_st_aenderungen = Label.new()
	_st_aenderungen.theme_type_variation = "Klein"
	h.add_child(_st_aenderungen)
	statusleiste_aktualisieren()

## Zustand der Verbindungen und der offenen Änderungen (nach Moduswechsel, Speichern, Veröffentlichen)
func statusleiste_aktualisieren() -> void:
	if _st_github == null:
		return
	var gh: bool = w.github != null and w.github.get("_token") != null and String(w.github.get("_token")) != ""
	_st_github.text = ("● GitHub verbunden" if gh else "○ GitHub nicht angemeldet")
	var srv: bool = w.get("server") != null and String(w.server.get("_schluessel")) != ""
	_st_server.text = ("● Server-Schlüssel gesetzt" if srv else "○ Server-Schlüssel fehlt")
	var n: int = w.quelle.geaendert.size()
	_st_aenderungen.text = ("%d offene %s" % [n, "Änderung" if n == 1 else "Änderungen"]) if n > 0 else "keine offenen Änderungen"
	_st_aenderungen.theme_type_variation = "Geaendert" if n > 0 else "Klein"

func region_geladen() -> void:
	if _regionen.is_empty():
		_regionen = w.quelle.regionen()
		for r in _regionen:
			var zusatz := ""
			if String(r.get("ebene", "")) != "":
				zusatz = " (" + String(r["ebene"]) + ")"
			_region_wahl.add_item("%s%s" % [r.get("name", r["id"]), zusatz])
	for i in _regionen.size():
		if String(_regionen[i]["id"]) == String(w.region.get("id", "")):
			_region_wahl.select(i)
	titel_aktualisieren()
	eigenschaften_zeigen()
	modus_setzen(w.modus)

func titel_aktualisieren() -> void:
	statusleiste_aktualisieren()
	var n = w.quelle.geaendert.size()
	_titel.text = "Riftmere Werkstatt" + (" •" if w.ungespeichert else "")
	if _offen_chip != null:
		_offen_chip.visible = n > 0 or w.ungespeichert
		_offen_chip.text = "Nicht gespeichert" if n == 0 else ("%d %s noch nicht veröffentlicht" % [n, "Änderung" if n == 1 else "Änderungen"])

func raster_umschalten() -> void:
	var i := (_raster_wahl.selected + 1) % 4
	_raster_wahl.select(i)
	w.raster = [2.0, 1.0, 0.5, 0.0][i]
	meldung("Raster: " + _raster_wahl.get_item_text(i))

func daecher_knopf_setzen() -> void:
	_dach_knopf.set_pressed_no_signal(w.daecher_an)

func modus_setzen(m: String) -> void:
	w.modus = m
	w.platzieren_ende()
	for k in _modus_knoepfe:
		(_modus_knoepfe[k] as Button).set_pressed_no_signal(k == m)
	_palette.visible = m == "objekte"
	_reiter.visible = m == "objekte"
	_werkzeuge.visible = m != "objekte"
	for c in _werkzeuge.get_children():
		c.queue_free()
	for c in _modul_leiste.get_children():
		_modul_leiste.remove_child(c)
		c.queue_free()
	for r in REITER:
		if r[0] == m:
			_sogeht.text = "So geht’s:  " + String(r[4])
			_eigen_titel.text = "Eigenschaften" if m == "objekte" else "Ausgewählt"
	_links_kopf.visible = m == "objekte"
	if _alt_knopf != null:
		_alt_knopf.visible = m == "objekte" and _filter_aktiv
	if m == "wege":
		w.wege.ui_bauen(_werkzeuge)
	elif m == "boden":
		w.boden.ui_bauen(_werkzeuge)
	elif m == "lager":
		w.lager.ui_bauen(_werkzeuge)
	elif m == "npcs":
		w.npcs.ui_bauen(_werkzeuge)
	elif m == "gelaende":
		w.hoehe.ui_bauen(_werkzeuge)
	elif m == "skilling":
		w.skilling.ui_bauen(_werkzeuge)
	elif m == "stationen":
		w.stationen.ui_bauen(_werkzeuge)
	elif m == "haus":
		w.hausgen.ui_bauen(_werkzeuge)
	_eigenschaften.visible = m == "objekte"
	_modul_leiste.visible = m != "objekte"
	var modul = {"lager": w.lager, "npcs": w.npcs, "skilling": w.skilling, "stationen": w.stationen}.get(m)
	if modul != null and modul.get("_leiste") is Control and is_instance_valid(modul._leiste):
		var ml: Control = modul._leiste   # Eigenschaften des gewählten Dings: rechts statt verstreut
		ml.get_parent().remove_child(ml)
		_modul_leiste.add_child(ml)
	_neu_knoepfe_gross(_werkzeuge)
	w.wege.sichtbar(m == "wege")
	w.boden.sichtbar(m == "boden")
	w.lager.sichtbar(m == "lager")
	w.npcs.sichtbar(m == "npcs")
	w.hoehe.sichtbar(m == "gelaende")
	w.skilling.sichtbar(m == "skilling")
	w.stationen.sichtbar(m == "stationen")
	w.hausgen.sichtbar(m == "haus")
	w.einstellungen.sichtbar(m == "einstellungen")
	w.neuigkeiten.sichtbar(m == "neuigkeiten")
	w.gegner.sichtbar(m == "gegner")
	w.spawn.sichtbar(m == "spawn")
	w.beute.sichtbar(m == "beute")
	statusleiste_aktualisieren()

## Einheitlich: Knöpfe zum Anlegen („Neu …“, „Gleiche dazu“) groß und grün, oben in der linken Leiste
func _neu_knoepfe_gross(c: Node) -> void:
	for k in c.find_children("*", "Button", true, false):
		var b := k as Button
		if b is OptionButton or b is CheckBox or b is CheckButton:
			continue
		var t := b.text.strip_edges()
		if t.begins_with("Neu") or t.begins_with("Gleiche") or t.begins_with("+ Neu"):
			b.text = "＋ " + t.trim_prefix("+ ")
			b.custom_minimum_size.y = 44
			b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
			b.theme_type_variation = "Haupt"
			b.add_theme_font_size_override("font_size", 16)

func meldung(text: String, fehler := false) -> void:
	if _status == null:
		print("WERKSTATT ", text)
		return
	_status.text = text
	_status.add_theme_color_override("font_color", Color(1, 0.55, 0.5) if fehler else Color(1, 1, 0.9))
	_status_zeit = 8.0
	print("WERKSTATT ", text)

func _process(dt: float) -> void:
	if _status_zeit > 0.0:
		_status_zeit -= dt
		if _status_zeit <= 0.0:
			_status.text = ""

# ───────────────────────── Links: Palette ─────────────────────────
func _links_bauen() -> void:
	var p := _panel(Color(0.12, 0.14, 0.16, 1.0))
	p.anchor_bottom = 1.0
	p.offset_top = HOEHE_OBEN
	p.offset_left = BREITE_REITER
	p.offset_right = BREITE_REITER + BREITE_LINKS
	ebene.add_child(p)
	var sc := ScrollContainer.new()
	sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	p.add_child(sc)
	_links = VBoxContainer.new()
	_links.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_links.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_links.add_theme_constant_override("separation", 8)
	sc.add_child(_links)
	_links_kopf = Label.new()
	_links_kopf.text = "Was möchtest du setzen?"
	_links_kopf.modulate = Color(1, 1, 1, 0.7)
	_links.add_child(_links_kopf)
	_palette = TabContainer.new()
	_palette.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_palette.custom_minimum_size.y = 560
	_palette.tabs_visible = false
	var reiter := HFlowContainer.new()
	_reiter = reiter
	var gruppe := ButtonGroup.new()
	_links.add_child(reiter)
	_neu_bestimmen()
	var alt := CheckBox.new()
	_alt_knopf = alt
	alt.text = "Alte Teile zeigen"
	alt.tooltip_text = "Häuser ohne Stil-Hülle und alte Deko. In der Welt bleiben alte Objekte immer sichtbar und bearbeitbar."
	alt.focus_mode = Control.FOCUS_NONE
	alt.visible = _filter_aktiv
	alt.toggled.connect(func(an):
		alte_zeigen = an
		for f in _neu_fuellen:
			f[0].call(f[1].text))
	_links.add_child(alt)
	_links.add_child(_palette)
	# Baukasten-Gruppen von Welt (#499, Feld „gruppe“): eigene Reiter vor den übrigen
	var gruppen: Array = []
	for id in w.bib:
		var g := String(w.bib[id].get("gruppe", ""))
		if g != "" and not gruppen.has(g):
			gruppen.append(g)
	gruppen.sort()
	var kategorien: Array = []
	for g in gruppen:
		kategorien.append([g, [], g])
	kategorien.append_array(KATEGORIEN)
	for kat in kategorien:
		var eintraege: Array = []
		for id in w.bib:
			var g := String(w.bib[id].get("gruppe", ""))
			if kat.size() > 2:
				if g == kat[2]:
					eintraege.append(w.bib[id])
				continue
			if g != "":
				continue
			var hafen := String(id).begins_with("hafen_")
			if (hafen and kat[0] == "Hafen") or (not hafen and String(w.bib[id].get("kategorie", "")) in kat[1]):
				eintraege.append(w.bib[id])
		eintraege.sort_custom(func(a, b): return String(a.get("name", a["id"])).naturalnocasecmp_to(String(b.get("name", b["id"]))) < 0)
		_palette.add_child(_liste_bauen(kat[0], eintraege))
	_palette.add_child(_vorlagen_bauen())
	for t in []:
		var l := Label.new()
		l.name = t[0]
		l.text = t[1]
		l.autowrap_mode = TextServer.AUTOWRAP_WORD
		_palette.add_child(l)
	for i in _palette.get_child_count():
		var b := Button.new()
		b.text = _palette.get_child(i).name
		b.toggle_mode = true
		b.button_group = gruppe
		b.focus_mode = Control.FOCUS_NONE
		b.button_pressed = i == 0
		b.pressed.connect(func(): _palette.current_tab = i)
		reiter.add_child(b)
	_werkzeuge = VBoxContainer.new()
	_werkzeuge.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_werkzeuge.visible = false
	_links.add_child(_werkzeuge)

func _liste_bauen(titel: String, eintraege: Array) -> Control:
	var v := VBoxContainer.new()
	v.name = titel
	var suche := LineEdit.new()
	suche.placeholder_text = "Suchen …"
	v.add_child(suche)
	var liste := ItemList.new()
	liste.size_flags_vertical = Control.SIZE_EXPAND_FILL
	liste.add_theme_constant_override("v_separation", 10)
	liste.add_theme_font_size_override("font_size", 15)
	liste.focus_mode = Control.FOCUS_NONE
	v.add_child(liste)
	var fuellen := func(filter: String):
		liste.clear()
		var nur_neu := _filter_aktiv and not alte_zeigen
		var zeilen: Array = []
		var zahl := {}
		for e in eintraege:
			var id := String(e["id"])
			var name := String(e.get("name", id))
			if nur_neu:
				if not _neu_ids.has(id) or _doppelt.has(id):
					continue
				name = String(_neu_name.get(id, name))
			if filter != "" and not (name.to_lower().contains(filter.to_lower()) or id.contains(filter.to_lower())):
				continue
			zeilen.append([name, e])
			zahl[name] = int(zahl.get(name, 0)) + 1
		if nur_neu:
			zeilen.sort_custom(func(x, y): return String(x[0]).naturalnocasecmp_to(String(y[0])) < 0)
		for z in zeilen:
			var e: Dictionary = z[1]
			var name: String = z[0] if int(zahl[z[0]]) == 1 else "%s · %s" % [z[0], String(e["id"])]   # gleiche Namen unterscheidbar
			var i := liste.add_item(name)
			liste.set_item_metadata(i, String(e["id"]))
			liste.set_item_tooltip(i, String(e["id"]) + ("  (Platzhalter: kein 3D-Modell)" if w.modelle != null and w.modelle.art(String(e["id"])) == "platzhalter" else ""))
	fuellen.call("")
	suche.text_changed.connect(fuellen)
	_neu_fuellen.append([fuellen, suche])
	liste.item_selected.connect(func(i): w.platzieren_beginnen(String(liste.get_item_metadata(i))); liste.deselect_all())
	return v

## Neue Teile (Wunsch des Nutzers, Variante A): Häuser mit Stil-Hülle (img/objekte3d/stil/huellen.json → plaene „Bauplan@Stil“),
## Objekte mit Modell aus den eigenen Pipelines (huellen.json → objekte, bibliothek/stile.json → objekte außer „eigen“),
## Hafen-, Brücken- und Stegbaukasten und das Modul-Set (modul_…). Fehlen die Listen (vor #433), zeigt die Palette alles.
func _neu_bestimmen() -> void:
	var h = w.quelle.json("img/objekte3d/stil/huellen.json")
	var st = w.quelle.json("realtime/welt/bibliothek/stile.json")
	if not (h is Dictionary) and not (st is Dictionary):
		return
	_filter_aktiv = true
	var eigen := {}
	if st is Dictionary:
		for id in st.get("objekte", {}):
			if String(st["objekte"][id]).begins_with("eigen"):
				eigen[id] = true
			else:
				_neu_ids[id] = true
	if h is Dictionary:
		for p in h.get("plaene", []):
			_neu_ids[String(p).get_slice("@", 0)] = true
		for id in h.get("objekte", {}):
			if not eigen.has(id):
				_neu_ids[id] = true
	for id in w.bib:
		if String(w.bib[id].get("herkunft", "")) == "riftmere_bau" or String(w.bib[id].get("gruppe", "")) != "":
			_neu_ids[id] = true   # Mauer- und Brückenbaukasten (#499)
		for pre in ["hafen_", "bruecke_holz", "steg_holz", "modul_"]:
			if String(id).begins_with(pre):
				_neu_ids[id] = true
	# Mehrere alte Kennungen zeigen dasselbe neue Modell (z. B. wald_baum1, stil_eiche_01 → nat:Laubbaum_1_Sommer):
	# in der Palette nur einer davon, benannt nach dem neuen Modell
	if st is Dictionary:
		var je_modell := {}
		var ids: Array = (st.get("objekte", {}) as Dictionary).keys()
		ids.sort_custom(func(a, b): return (String(a).begins_with("stil_") and not String(b).begins_with("stil_")) or (String(a).begins_with("stil_") == String(b).begins_with("stil_") and String(a) < String(b)))
		for id in ids:
			var m := String(st["objekte"][id])
			if m.begins_with("eigen") or not _neu_ids.has(id) or not w.bib.has(id):
				continue
			if je_modell.has(m):
				_doppelt[id] = true
			else:
				je_modell[m] = id
				_neu_name[id] = modell_name(m)

## „nat:Laubbaum_1_Sommer“ → „Laubbaum 1 (Sommer)“, „prop:zaun/Hecke_Feld_2m“ → „Hecke Feld 2m“
static func modell_name(m: String) -> String:
	var n := m.get_slice(":", 1) if m.contains(":") else m
	n = n.get_file()
	var teile := n.split("_", false)
	var jz := {"Sommer": "Sommer", "Herbst": "Herbst", "Fruehling": "Frühling", "Winter": "Winter"}
	var zusatz := ""
	if teile.size() > 1 and jz.has(teile[teile.size() - 1]):
		zusatz = " (%s)" % jz[teile[teile.size() - 1]]
		teile.remove_at(teile.size() - 1)
	return " ".join(teile).replace("CommonTree", "Steppenbaum").replace("Faesser", "Fässer").replace("Mittel", "mittel").replace("Klein", "klein").replace("Gross", "groß") + zusatz

# Haus-Vorlagen: mehrere gewählte Objekte zusammen sichern und wieder setzen (user://werkstatt/vorlagen.json)
const VORLAGEN := "user://werkstatt/vorlagen.json"
func _vorlagen_bauen() -> Control:
	var v := VBoxContainer.new()
	v.name = "Vorlagen"
	var hinweis := Label.new()
	hinweis.text = "Objekte wählen (Rahmen ziehen) und als Vorlage sichern – z. B. ein Haus aus Modulen samt Einrichtung."
	hinweis.autowrap_mode = TextServer.AUTOWRAP_WORD
	hinweis.custom_minimum_size.x = 220
	v.add_child(hinweis)
	var name := LineEdit.new()
	name.placeholder_text = "Name der Vorlage"
	v.add_child(name)
	v.add_child(_knopf("Auswahl als Vorlage sichern", func():
		if w.auswahl.is_empty() or name.text.strip_edges() == "":
			meldung("Erst Objekte wählen und einen Namen eingeben.", true)
			return
		var teile: Array = []
		var mx := 0.0; var my := 0.0
		for id in w.auswahl:
			var e: Dictionary = w.eintrag(id)
			mx += float(e["x"]); my += float(e["y"])
		mx = w.einrasten(mx / w.auswahl.size()); my = w.einrasten(my / w.auswahl.size())
		for id in w.auswahl:
			var e: Dictionary = w.eintrag(id).duplicate(true)
			e.erase("id")
			e["x"] = float(e["x"]) - mx
			e["y"] = float(e["y"]) - my
			teile.append(e)
		var alle := _vorlagen_lesen()
		alle[name.text.strip_edges()] = teile
		var f := FileAccess.open(VORLAGEN, FileAccess.WRITE)
		f.store_string(JSON.stringify(alle, " "))
		f.close()
		_vorlagen_fuellen()
		meldung("Vorlage „%s“ gesichert (%d Teile)." % [name.text.strip_edges(), teile.size()])))
	_vorlagen_liste = ItemList.new()
	_vorlagen_liste.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_vorlagen_liste.focus_mode = Control.FOCUS_NONE
	_vorlagen_liste.item_selected.connect(func(i):
		var teile: Array = _vorlagen_lesen().get(_vorlagen_liste.get_item_text(i), [])
		w.zwischenablage = teile
		meldung("Vorlage in der Zwischenablage: Mitte des Bildes anklicken und ⌘V – oder „Einfügen“ unten.")
		_vorlagen_liste.deselect_all())
	v.add_child(_vorlagen_liste)
	v.add_child(_knopf("Vorlage in Bildmitte einfügen", func():
		var p = w.boden_treffer(ebene.get_viewport_rect().size * 0.5)
		if p != null:
			w.einfuegen(Vector2(w.einrasten(p.x - w.ox), w.einrasten(p.z - w.oz)))))
	_vorlagen_fuellen()
	return v

func _vorlagen_lesen() -> Dictionary:
	if not FileAccess.file_exists(VORLAGEN):
		return {}
	var j = JSON.parse_string(FileAccess.get_file_as_string(VORLAGEN))
	return j if j is Dictionary else {}

func _vorlagen_fuellen() -> void:
	if _vorlagen_liste == null:
		return
	_vorlagen_liste.clear()
	for n in _vorlagen_lesen():
		_vorlagen_liste.add_item(n)

# ───────────────────────── Rechts: Eigenschaften und Prüfungen ─────────────────────────
func _rechts_bauen() -> void:
	var p := _panel(Color(0.12, 0.14, 0.16, 1.0))
	p.anchor_left = 1.0
	p.anchor_right = 1.0
	p.anchor_bottom = 1.0
	p.offset_left = -BREITE_RECHTS
	p.offset_top = HOEHE_OBEN
	ebene.add_child(p)
	var sc := ScrollContainer.new()
	sc.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	p.add_child(sc)
	_rechts = VBoxContainer.new()
	_rechts.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_rechts.custom_minimum_size.x = BREITE_RECHTS - 30
	_rechts.add_theme_constant_override("separation", 8)
	sc.add_child(_rechts)
	_eigen_titel = Label.new()
	_eigen_titel.text = "Eigenschaften"
	_eigen_titel.add_theme_font_size_override("font_size", 18)
	_rechts.add_child(_eigen_titel)
	_eigenschaften = VBoxContainer.new()
	_eigenschaften.add_theme_constant_override("separation", 8)
	_rechts.add_child(_eigenschaften)
	_modul_leiste = VBoxContainer.new()
	_modul_leiste.add_theme_constant_override("separation", 8)
	_modul_leiste.visible = false
	_rechts.add_child(_modul_leiste)
	_rechts.add_child(HSeparator.new())
	var t2 := Label.new()
	t2.text = "Prüfen"
	t2.add_theme_font_size_override("font_size", 16)
	_rechts.add_child(t2)
	_rechts.add_child(_knopf("Gebiet prüfen", func(): _pruefen_zeigen(w.pruefungen.alle()), "Prüft das Gebiet auf Fehler (überlappende Häuser, Abstände …)"))
	_pruef_text = RichTextLabel.new()
	_pruef_text.bbcode_enabled = true
	_pruef_text.fit_content = true
	_pruef_text.custom_minimum_size.y = 40
	_rechts.add_child(_pruef_text)

func _pruefen_zeigen(ergebnis: Array) -> void:
	var z: PackedStringArray = []
	for e in ergebnis:
		var farbe := "#8fd18f" if e["ok"] else ("#ffcf66" if e.get("warnung", false) else "#ff8a80")
		z.append("[color=%s]%s[/color] %s" % [farbe, "✔" if e["ok"] else "✖", e["text"]])
	_pruef_text.text = "\n".join(z)

func eigenschaften_zeigen() -> void:
	if _eigenschaften == null:
		return
	for c in _eigenschaften.get_children():
		c.queue_free()
	if w.auswahl.is_empty():
		var l := Label.new()
		l.text = "Nichts ausgewählt.\nEin Teil in der Welt anklicken.\n\n%s: %d Teile" % [w.region.get("name", ""), w.objekte.size()]
		l.autowrap_mode = TextServer.AUTOWRAP_WORD
		l.modulate = Color(1, 1, 1, 0.75)
		_eigenschaften.add_child(l)
		return
	if w.auswahl.size() > 1:
		var l := Label.new()
		l.text = "%d Objekte gewählt" % w.auswahl.size()
		_eigenschaften.add_child(l)
		_eigenschaften.add_child(_farbknopf("🗑 Alle löschen", func(): w.loeschen(w.auswahl.duplicate()), Color(0.42, 0.17, 0.17)))
		return
	var id: String = w.auswahl[0]
	var e: Dictionary = w.eintrag(id)
	if e.is_empty():
		return
	var name := Label.new()
	name.text = String(w.bib.get(String(e["objekt"]), {}).get("name", e["objekt"]))
	name.add_theme_font_size_override("font_size", 15)
	_eigenschaften.add_child(name)
	var kl := Label.new()
	kl.text = "ausgewählt · gelb umrandet"
	kl.add_theme_font_size_override("font_size", 13)
	kl.modulate = Color(1, 1, 1, 0.65)
	_eigenschaften.add_child(kl)
	var g := GridContainer.new()
	g.columns = 2
	_eigenschaften.add_child(g)
	for feld in [["dreh", "Drehung °", 0.0, 359.0, 1.0], ["s", "Größe", 0.2, 5.0, 0.01], ["x", "Lage West–Ost", -10000.0, 10000.0, 0.05], ["y", "Lage Nord–Süd", -10000.0, 10000.0, 0.05]]:
		var l := Label.new()
		l.text = feld[1]
		g.add_child(l)
		var sp := SpinBox.new()
		sp.min_value = feld[2]
		sp.max_value = feld[3]
		sp.step = feld[4]
		sp.value = float(e.get(feld[0], 1.0 if feld[0] == "s" else 0.0))
		sp.custom_minimum_size.x = 110
		var schluessel: String = feld[0]
		sp.value_changed.connect(func(v):
			var neu = w.eintrag(id).duplicate(true)
			if (schluessel == "dreh" and v == 0.0) or (schluessel == "s" and v == 1.0):
				neu.erase(schluessel)
			else:
				neu[schluessel] = v
			w.aendern([id], [neu], "Eigenschaft"))
		g.add_child(sp)
	var sp := CheckBox.new()
	sp.text = "Gespiegelt"
	sp.button_pressed = bool(e.get("spiegeln", false))
	sp.focus_mode = Control.FOCUS_NONE
	sp.toggled.connect(func(an):
		var neu = w.eintrag(id).duplicate(true)
		if an: neu["spiegeln"] = true
		else: neu.erase("spiegeln")
		w.aendern([id], [neu], "Spiegeln"))
	_eigenschaften.add_child(sp)
	var anh := HBoxContainer.new()
	var ak := _farbknopf("＋ Anhängen →", func(): w.anhaengen(), Color(0.18, 0.44, 0.31), "Kopie genau ans Ende setzen, lückenlos (Taste T)")
	ak.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	anh.add_child(ak)
	anh.add_child(_knopf("←", func(): w.anhaengen(true), "An den Anfang anhängen (Shift+T)"))
	_eigenschaften.add_child(anh)
	_eigenschaften.add_child(_knopf("⟲ 90° drehen", func(): w.drehen(90.0), "Taste R"))
	_eigenschaften.add_child(_farbknopf("🗑 Löschen", func(): w.loeschen([id]), Color(0.42, 0.17, 0.17), "Taste Entf"))
	var dr := Label.new()
	dr.text = "Details: %s · %s · %d Dreiecke" % [e["objekt"], id, w.modelle.dreiecke(w.knoten[id])]
	dr.add_theme_font_size_override("font_size", 11)
	dr.autowrap_mode = TextServer.AUTOWRAP_WORD
	dr.modulate = Color(1, 1, 1, 0.5)
	_eigenschaften.add_child(dr)

# ───────────────────────── Aktualisieren und Veröffentlichen ─────────────────────────
func _aktualisieren() -> void:
	if w.ungespeichert:
		w.speichern()
	meldung("Hole den neuesten Stand der Welt …")
	var r: Dictionary = await w.github.welt_holen(w.quelle, func(t): meldung(t))
	if r.get("ok", false):
		meldung("Aktualisiert: %d Dateien neu, %d unverändert%s." % [r["neu"], r["gleich"], (", %d eigene Änderungen behalten" % r["behalten"]) if r["behalten"] > 0 else ""])
		_regionen.clear()
		_region_wahl.clear()
		w.region_laden(String(w.region["id"]))
	else:
		meldung("Aktualisieren ging nicht: " + String(r.get("fehler", "")), true)

## Lesbarer Name einer geänderten Datei, z. B. „Waldmark – Boden“
func _datei_name(p: String) -> String:
	if p == "godot/netz/einstellungen.json":
		return "Einstellungen (App-Werte)"
	if p == "realtime/welt/gegnerplaetze_regeln.json":
		return "Spawn-Gebiete (Regeln)"
	if p == "realtime/shared/anpassung/beute.json":
		return "Beute-Werte (Anpassung)"
	if p == "realtime/shared/anpassung/laeden.json":
		return "Laden-Preise (Anpassung)"
	if p == "realtime/shared/anpassung/gegner.json":
		return "Gegner-Werte (Anpassung)"
	if p == "echtzeit/neuigkeiten.json":
		return "Neuigkeiten (Willkommensseite)"
	if p.begins_with("img/echtzeit/start/"):
		return "Neuigkeiten-Bild " + p.get_file()
	var arten := {"gelaende.txt": "Boden", "hoehen.json": "Höhen", "objekte.json": "Objekte", "spiel.json": "Figuren/Spiel"}
	if p.begins_with("realtime/welt/regionen/"):
		var teile := p.trim_prefix("realtime/welt/regionen/").split("/")
		if teile.size() == 2:
			return "%s – %s" % [teile[0].capitalize(), arten.get(teile[1], teile[1])]
	return p.get_file()

func _veroeffentlichen() -> void:
	if w.ungespeichert:
		w.speichern()
	if w.quelle.geaendert.is_empty():
		meldung("Keine Änderungen zum Veröffentlichen.")
		return
	var dlg := ConfirmationDialog.new()
	dlg.title = "Veröffentlichen"
	var v := VBoxContainer.new()
	var l := Label.new()
	l.text = "Was soll als Vorschlag (Pull Request) ans Spiel gehen?\nNur Angehakte werden gesendet, der Rest bleibt offen."
	v.add_child(l)
	# Je Datei ein Haken: Änderungen aus dieser Sitzung angehakt, ältere (frühere Sitzungen) nicht – sonst gehen Versuche von früher mit
	var haken := {}
	var alt := 0
	var liste := VBoxContainer.new()
	var pfade: Array = w.quelle.geaendert.keys()
	pfade.sort()
	for p in pfade:
		var neu: bool = w.quelle.aus_dieser_sitzung(p)
		var cb := CheckBox.new()
		cb.text = _datei_name(p) + ("" if neu else "   (frühere Sitzung)")
		cb.button_pressed = neu
		cb.focus_mode = Control.FOCUS_NONE
		liste.add_child(cb)
		haken[p] = cb
		if not neu:
			alt += 1
	var rollen := ScrollContainer.new()
	rollen.custom_minimum_size = Vector2(460, mini(260, 28 * pfade.size() + 8))
	rollen.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	rollen.add_child(liste)
	v.add_child(rollen)
	if alt > 0:
		var hl := Label.new()
		hl.text = "%d %s aus einer früheren Sitzung: bitte nur anhaken, was wirklich mit soll." % [alt, "Änderung" if alt == 1 else "Änderungen"]
		hl.add_theme_color_override("font_color", Color(1.0, 0.8, 0.4))
		hl.autowrap_mode = TextServer.AUTOWRAP_WORD
		hl.custom_minimum_size.x = 460
		v.add_child(hl)
	var l2 := Label.new()
	l2.text = "Kurz beschreiben, was du gebaut hast:"
	v.add_child(l2)
	var text := TextEdit.new()
	text.custom_minimum_size = Vector2(460, 90)
	v.add_child(text)
	dlg.add_child(v)
	dlg.ok_button_text = "Senden"
	ebene.add_child(dlg)
	dlg.popup_centered()
	dlg.confirmed.connect(func():
		var gewaehlt: Array = []
		for p in haken:
			if (haken[p] as CheckBox).button_pressed:
				gewaehlt.append(p)
		if gewaehlt.is_empty():
			meldung("Nichts angehakt – nichts gesendet.", true)
			return
		if gewaehlt.has(w.gegner.PFAD):   # Gegner-Werte: der Server prüft vor dem Senden, Fehler blockieren
			meldung("Prüfe die Gegner-Werte beim Server …")
			if not await w.server.schluessel_abfragen(ebene):
				meldung("Ohne Schlüssel kann ich die Gegner-Werte nicht prüfen – nichts gesendet.", true)
				return
			w.gegner.datei_laden()
			var pr: Dictionary = await w.gegner.pruefen()
			if not pr["ok"]:
				var z: PackedStringArray = []
				for f in pr["fehler"]:
					z.append("%s: %s" % [String(f.get("pfad", "")), String(f.get("text", "")).get_slice(" | ", 0)])
				meldung("Gegner-Werte nicht in Ordnung – nichts gesendet. " + (String(pr["meldung"]) if z.is_empty() else "; ".join(z)), true)
				return
		for art in ["beute", "laeden"]:   # Beute- und Laden-Anpassungen: der Server prüft vor dem Senden
			if gewaehlt.has(w.beute.PFADE[art]):
				meldung("Prüfe die %s beim Server …" % ("Beute-Werte" if art == "beute" else "Laden-Preise"))
				if not await w.server.schluessel_abfragen(ebene):
					meldung("Ohne Schlüssel kann ich nicht prüfen – nichts gesendet.", true)
					return
				w.beute.datei_laden(art)
				var pb: Dictionary = await w.beute.pruefen(art)
				if not pb["ok"]:
					var zb: PackedStringArray = []
					for f in pb["fehler"]:
						zb.append("%s: %s" % [String(f.get("pfad", "")), String(f.get("text", "")).get_slice(" | ", 0)])
					meldung("%s nicht in Ordnung – nichts gesendet. %s" % ["Beute-Werte" if art == "beute" else "Laden-Preise", String(pb["meldung"]) if zb.is_empty() else "; ".join(zb)], true)
					return
		var r: Dictionary = await w.github.veroeffentlichen(w.quelle, text.text, func(t): meldung(t), gewaehlt)
		if r.get("ok", false):
			w.quelle.aenderungen_leeren(gewaehlt)
			titel_aktualisieren()
			meldung("Gesendet! Vorschlag: " + String(r["url"]))
			OS.shell_open(String(r["url"]))
		else:
			meldung("Veröffentlichen ging nicht: " + String(r.get("fehler", "")), true))
