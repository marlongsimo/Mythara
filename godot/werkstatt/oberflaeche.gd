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
var alte_zeigen := false         ## Palette: auch alte Teile (ohne neues Modell) zeigen
var _neu_ids := {}               ## ids der neuen Teile (stile.json, huellen.json, Hafen-/Brückenbaukasten)
var _filter_aktiv := false       ## nur wenn die Listen der Welt da sind (sonst alles zeigen)
var _neu_name := {}              ## id -> Name nach dem neuen Modell (stile.json), z. B. „Laubbaum 1 (Sommer)“
var _doppelt := {}               ## ids, deren neues Modell schon ein anderer Eintrag zeigt (nur einer je Modell in der Palette)
var _neu_fuellen: Array = []     ## [fuellen, suche] je Liste
var boden_knopf: CheckButton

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
	var thema := Theme.new()
	thema.default_font_size = 14
	ebene = Control.new()
	ebene.set_anchors_preset(Control.PRESET_FULL_RECT)
	ebene.mouse_filter = Control.MOUSE_FILTER_IGNORE
	ebene.theme = thema
	add_child(ebene)
	_oben_bauen()
	_links_bauen()
	_rechts_bauen()
	_status = Label.new()
	_status.position = Vector2(270, 0)
	_status.anchor_top = 1.0
	_status.anchor_bottom = 1.0
	_status.offset_top = -30
	_status.add_theme_color_override("font_color", Color(1, 1, 0.9))
	_status.add_theme_color_override("font_outline_color", Color(0, 0, 0))
	_status.add_theme_constant_override("outline_size", 5)
	ebene.add_child(_status)

func _panel(farbe := Color(0.11, 0.1, 0.09, 0.88)) -> PanelContainer:
	var p := PanelContainer.new()
	var sb := StyleBoxFlat.new()
	sb.bg_color = farbe
	sb.set_corner_radius_all(6)
	sb.set_content_margin_all(8)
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
func _oben_bauen() -> void:
	var p := _panel()
	p.set_anchors_preset(Control.PRESET_TOP_WIDE)
	ebene.add_child(p)
	var zeilen := VBoxContainer.new()
	var h := HBoxContainer.new()
	var reihe2 := HBoxContainer.new()
	reihe2.add_theme_constant_override("separation", 4)
	h.add_theme_constant_override("separation", 8)
	p.add_child(zeilen)
	zeilen.add_child(h)
	zeilen.add_child(reihe2)
	_titel = Label.new()
	_titel.text = "Riftmere Werkstatt"
	_titel.add_theme_font_size_override("font_size", 16)
	h.add_child(_titel)
	_region_wahl = OptionButton.new()
	_region_wahl.focus_mode = Control.FOCUS_NONE
	_region_wahl.custom_minimum_size.x = 190
	_region_wahl.item_selected.connect(func(i): w.region_laden(String(_regionen[i]["id"])))
	h.add_child(_region_wahl)
	for m in [["objekte", "Objekte", "1"], ["wege", "Wege", "2"], ["boden", "Boden", "3"], ["lager", "Lager", "4"], ["npcs", "NPCs", "5"], ["gelaende", "Gelände", "6"], ["skilling", "Skilling", "7"], ["stationen", "Stationen", "8"]]:
		var b := Button.new()
		b.text = m[1]
		b.tooltip_text = "Taste " + m[2]
		b.toggle_mode = true
		b.focus_mode = Control.FOCUS_NONE
		b.pressed.connect(modus_setzen.bind(m[0]))
		_modus_knoepfe[m[0]] = b
		reihe2.add_child(b)
	var rl := Label.new()
	rl.text = "Raster"
	h.add_child(rl)
	_raster_wahl = OptionButton.new()
	_raster_wahl.focus_mode = Control.FOCUS_NONE
	for t in ["2 m", "1 m", "0,5 m", "frei"]:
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
	nb.tooltip_text = "Bodenbaukasten (Texturen, weiche Übergänge) – nur in der Werkstatt, das Spiel zeigt noch den bisherigen Boden"
	nb.button_pressed = w.neuer_boden
	nb.focus_mode = Control.FOCUS_NONE
	nb.toggled.connect(func(an): w.boden_umschalten(an))
	h.add_child(nb)
	var luecke := Control.new()
	luecke.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	h.add_child(luecke)
	h.add_child(_knopf("↶", w.rueckgaengig, "Rückgängig (⌘Z)"))
	h.add_child(_knopf("↷", w.wiederholen, "Wiederholen (⌘⇧Z)"))
	h.add_child(_knopf("Speichern", w.speichern, "Speichert in die Weltdateien (⌘S)"))
	h.add_child(_knopf("Aktualisieren", _aktualisieren, "Holt den neuesten Stand der Welt aus dem Spiel-Repo"))
	h.add_child(_knopf("Veröffentlichen", _veroeffentlichen, "Schickt deine Änderungen zur Prüfung (Pull Request)"))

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
	var n = w.quelle.geaendert.size()
	_titel.text = "Riftmere Werkstatt" + (" •" if w.ungespeichert else "") + ("  [%d offen]" % n if n > 0 else "")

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
	w.wege.sichtbar(m == "wege")
	w.boden.sichtbar(m == "boden")
	w.lager.sichtbar(m == "lager")
	w.npcs.sichtbar(m == "npcs")
	w.hoehe.sichtbar(m == "gelaende")
	w.skilling.sichtbar(m == "skilling")
	w.stationen.sichtbar(m == "stationen")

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
	var p := _panel()
	p.anchor_bottom = 1.0
	p.offset_top = 92
	p.offset_bottom = -36
	p.offset_left = 6
	p.custom_minimum_size.x = 250
	ebene.add_child(p)
	_links = VBoxContainer.new()
	p.add_child(_links)
	_palette = TabContainer.new()
	_palette.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_palette.tabs_visible = false
	var reiter := HFlowContainer.new()
	_reiter = reiter
	var gruppe := ButtonGroup.new()
	_links.add_child(reiter)
	_neu_bestimmen()
	var alt := CheckBox.new()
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
	for kat in KATEGORIEN:
		var eintraege: Array = []
		for id in w.bib:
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
	var p := _panel()
	p.anchor_left = 1.0
	p.anchor_right = 1.0
	p.anchor_bottom = 1.0
	p.offset_left = -270
	p.offset_right = -6
	p.offset_top = 92
	p.offset_bottom = -36
	ebene.add_child(p)
	_rechts = VBoxContainer.new()
	p.add_child(_rechts)
	var t := Label.new()
	t.text = "Eigenschaften"
	t.add_theme_font_size_override("font_size", 16)
	_rechts.add_child(t)
	_eigenschaften = VBoxContainer.new()
	_rechts.add_child(_eigenschaften)
	_rechts.add_child(HSeparator.new())
	var t2 := Label.new()
	t2.text = "Prüfungen"
	t2.add_theme_font_size_override("font_size", 16)
	_rechts.add_child(t2)
	_rechts.add_child(_knopf("Region prüfen", func(): _pruefen_zeigen(w.pruefungen.alle())))
	_pruef_text = RichTextLabel.new()
	_pruef_text.bbcode_enabled = true
	_pruef_text.size_flags_vertical = Control.SIZE_EXPAND_FILL
	_pruef_text.fit_content = false
	_rechts.add_child(_pruef_text)
	var hilfe := Label.new()
	hilfe.text = "Maus: rechts ziehen = drehen, Mitte/Leertaste = schieben, Rad = Zoom.\nR drehen · Entf löschen · ⌘C/⌘V · ⌘Z · G Raster · F Auswahl zeigen · Alt+ziehen kopiert"
	hilfe.autowrap_mode = TextServer.AUTOWRAP_WORD
	hilfe.add_theme_font_size_override("font_size", 11)
	hilfe.modulate = Color(1, 1, 1, 0.7)
	_rechts.add_child(hilfe)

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
		l.text = "Nichts gewählt.\n%s: %d Objekte" % [w.region.get("name", ""), w.objekte.size()]
		_eigenschaften.add_child(l)
		return
	if w.auswahl.size() > 1:
		var l := Label.new()
		l.text = "%d Objekte gewählt" % w.auswahl.size()
		_eigenschaften.add_child(l)
		_eigenschaften.add_child(_knopf("Alle löschen", func(): w.loeschen(w.auswahl.duplicate())))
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
	kl.text = "%s · %s" % [e["objekt"], id]
	kl.add_theme_font_size_override("font_size", 11)
	kl.modulate = Color(1, 1, 1, 0.7)
	_eigenschaften.add_child(kl)
	var g := GridContainer.new()
	g.columns = 2
	_eigenschaften.add_child(g)
	for feld in [["x", "X (Feld)", -10000.0, 10000.0, 0.05], ["y", "Y (Feld)", -10000.0, 10000.0, 0.05], ["dreh", "Drehung °", 0.0, 359.0, 1.0], ["s", "Größe", 0.2, 5.0, 0.01]]:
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
	var dr := Label.new()
	dr.text = "%d Dreiecke" % w.modelle.dreiecke(w.knoten[id])
	dr.modulate = Color(1, 1, 1, 0.7)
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
	l.text = "Diese Dateien gehen als Vorschlag (Pull Request) an das Spiel:\n• " + "\n• ".join(PackedStringArray(w.quelle.geaendert.keys())) + "\n\nKurz beschreiben, was du gebaut hast:"
	v.add_child(l)
	var text := TextEdit.new()
	text.custom_minimum_size = Vector2(460, 90)
	v.add_child(text)
	dlg.add_child(v)
	dlg.ok_button_text = "Senden"
	ebene.add_child(dlg)
	dlg.popup_centered()
	dlg.confirmed.connect(func():
		var r: Dictionary = await w.github.veroeffentlichen(w.quelle, text.text, func(t): meldung(t))
		if r.get("ok", false):
			w.quelle.aenderungen_leeren()
			titel_aktualisieren()
			meldung("Gesendet! Vorschlag: " + String(r["url"]))
			OS.shell_open(String(r["url"]))
		else:
			meldung("Veröffentlichen ging nicht: " + String(r.get("fehler", "")), true))
