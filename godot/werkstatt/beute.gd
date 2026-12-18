extends Node
## Reiter „Beute und Läden“ (Leitstelle 18.12.): Wurfchancen und Stückzahlen der Beute sowie Preise der Läden feinjustieren, mit Drop-Simulation.
## Wie der Gegner-Reiter über die Anpassungs-Schicht des Servers (S&S #709/#715): angezeigt werden die WIRKSAMEN Werte (GET /werkstatt/daten?art=beute|laeden),
## geschrieben werden nur Abweichungen { wert, ts } nach realtime/shared/anpassung/beute.json bzw. laeden.json (2 Leerzeichen); Wert = Grundwert (ts) → Eintrag gelöscht.
##   beute.json  { "<art>": { "<gegenstand>": { "chance": { wert (Prozent 0–100), ts }, "anzahl": { wert: [min, max], ts } } } }   (ändert vorhandene Würfe)
##   laeden.json { "<ladenId>": { "<gegenstand>": { "preis": { wert, ts } } } }                                                     (ändert vorhandene Waren)
## Drop-Simulation (nur Beute): POST /werkstatt/rechner/beute → je Gegenstand Chance, erwartete Stück je 1000 Kills, Median-Kills bis zum ersten Drop; jetzt gegen mit Änderung.
## Geprüft wird über POST /werkstatt/pruefen beim Prüfen und vor dem Veröffentlichen.

const Stil := preload("res://werkstatt/stil.gd")
const PYJSON := preload("res://werkstatt/quelle.gd")
const PFADE := {"beute": "realtime/shared/anpassung/beute.json", "laeden": "realtime/shared/anpassung/laeden.json"}

var w
var server
var art := "beute"                      ## "beute" | "laeden"
var werte := {"beute": {}, "laeden": {}}        ## Server: wirksame Werte je Art: id → [ {g, chance, anzahl} | {g, preis} ]
var ang_server := {"beute": {}, "laeden": {}}   ## Server: Pfad („id.g.feld“) → {ts, wert}
var anp := {"beute": {}, "laeden": {}}          ## die Dateien (bearbeitet)
var rahmen := {"beute": {}, "laeden": {}}
var sim_jetzt: Dictionary = {}
var sim_neu: Dictionary = {}
var namen: Dictionary = {}              ## Gegenstand-id → Name (netz/gegenstaende.json)
var _geladen := {"beute": false, "laeden": false}
var _sel := ""
var _ids := {"beute": [], "laeden": []}
var _seite: PanelContainer
var _liste: ItemList
var _suche: LineEdit
var _form: VBoxContainer
var _sim_inhalt: VBoxContainer
var _status: Label
var _sim_timer: Timer
var _tab_beute: Button
var _tab_laeden: Button
var _zeilen := {}

func _init(werkstatt) -> void:
	w = werkstatt

# ───────────────────────── Modell (ohne Oberfläche, wird getestet) ─────────────────────────

func daten_setzen(a: String, antwort: Dictionary) -> void:
	werte[a] = antwort.get("werte", {})
	ang_server[a] = antwort.get("angepasst", {})
	rahmen[a] = antwort.get("rahmen", {})
	var ids: Array = (werte[a] as Dictionary).keys()
	ids.sort_custom(func(x, y): return String(x).naturalnocasecmp_to(String(y)) < 0)
	_ids[a] = ids

func datei_laden(a: String) -> void:
	var t: String = w.quelle.text(PFADE[a])
	var d = JSON.parse_string(t) if t != "" else {}
	anp[a] = d if d is Dictionary else {}

func eintraege(a: String, id: String) -> Array:
	var l = (werte[a] as Dictionary).get(id, [])
	return l if l is Array else []

func _feld_name(a: String) -> Array:
	return ["chance", "anzahl"] if a == "beute" else ["preis"]

func _eintrag(a: String, id: String, g: String) -> Dictionary:
	for e in eintraege(a, id):
		if String((e as Dictionary).get("g", "")) == g:
			return e
	return {}

## Grundwert (TS): Anpassung des Servers (deren ts), sonst der wirksame Wert (Anzahl fehlt: [1, 1])
func ts_wert(a: String, id: String, g: String, feld: String) -> Variant:
	var p := "%s.%s.%s" % [id, g, feld]
	if (ang_server[a] as Dictionary).has(p):
		return ((ang_server[a] as Dictionary)[p] as Dictionary).get("ts")
	var e := _eintrag(a, id, g)
	if feld == "anzahl":
		return e.get("anzahl", [1, 1])
	return e.get(feld)

func blatt(a: String, id: String, g: String, feld: String) -> Variant:
	var d: Variant = (anp[a] as Dictionary).get(id)
	if d is Dictionary and (d as Dictionary).get(g) is Dictionary:
		return ((d as Dictionary)[g] as Dictionary).get(feld)
	return null

func aktuell(a: String, id: String, g: String, feld: String) -> Variant:
	var b = blatt(a, id, g, feld)
	if b is Dictionary and (b as Dictionary).has("wert"):
		return b["wert"]
	return ts_wert(a, id, g, feld)

func ist_angepasst(a: String, id: String) -> bool:
	return (anp[a] as Dictionary).has(id)

static func _gleich(x: Variant, y: Variant) -> bool:
	if (x is float or x is int) and (y is float or y is int):
		return is_equal_approx(float(x), float(y))
	if x is Array and y is Array:
		if (x as Array).size() != (y as Array).size():
			return false
		for i in (x as Array).size():
			if not _gleich(x[i], y[i]):
				return false
		return true
	return x == y

func setzen(a: String, id: String, g: String, feld: String, v: Variant) -> void:
	var ts = ts_wert(a, id, g, feld)
	if _gleich(v, ts):
		_loeschen(a, id, g, feld)
		return
	var d: Dictionary = anp[a]
	if not d.has(id):
		d[id] = {}
	if not (d[id] as Dictionary).has(g):
		d[id][g] = {}
	d[id][g][feld] = {"wert": v, "ts": ts}

func _loeschen(a: String, id: String, g: String, feld: String) -> void:
	var d: Dictionary = anp[a]
	if not d.has(id) or not (d[id] as Dictionary).has(g):
		return
	(d[id][g] as Dictionary).erase(feld)
	if (d[id][g] as Dictionary).is_empty():
		(d[id] as Dictionary).erase(g)
	if (d[id] as Dictionary).is_empty():
		d.erase(id)

func datei_text(a: String) -> String:
	var d: Dictionary = anp[a]
	return "{}\n" if d.is_empty() else PYJSON.python_json(d, 2, 0) + "\n"

func speichern(a: String) -> void:
	w.quelle.schreiben(PFADE[a], datei_text(a), "Beute-Werte" if a == "beute" else "Laden-Preise")
	w.ui.titel_aktualisieren()

func pruefen(a: String) -> Dictionary:
	var r: Dictionary = await server.pruefen(a, anp[a])
	if r.get("json") is Dictionary:
		var j: Dictionary = r["json"]
		return {"ok": bool(j.get("ok", false)), "fehler": j.get("fehler", []), "warnungen": j.get("warnungen", []), "meldung": String(r.get("fehler", ""))}
	return {"ok": false, "fehler": [], "warnungen": [], "meldung": String(r.get("fehler", "Keine Antwort."))}

func name_von(g: String) -> String:
	if namen.is_empty() and FileAccess.file_exists("res://netz/gegenstaende.json"):
		var d = JSON.parse_string(FileAccess.get_file_as_string("res://netz/gegenstaende.json"))
		if d is Dictionary:
			for k in d:
				namen[k] = String((d[k] as Dictionary).get("name", k))
	return String(namen.get(g, g))

## Zeilen der Drop-Simulation einer Art: [{g, chance, proKill, je1000, medianKills, nur?}]
static func sim_zeilen(antwort: Variant, id: String) -> Array:
	var aus: Array = []
	if antwort is Dictionary and (antwort as Dictionary).get("arten") is Dictionary:
		var A: Dictionary = antwort["arten"]
		if A.get(id) is Dictionary:
			for z in (A[id] as Dictionary).get("eintraege", []):
				if z is Dictionary:
					aus.append(z)
	return aus

## Rechnet „jetzt“ und „mit Änderungen“ für die gewählte Art (nur Beute)
func simulation_holen() -> void:
	if art != "beute" or _sel == "" or server == null:
		return
	var id := _sel
	var r1: Dictionary = await server.rechner_beute({}, [id])
	if id != _sel:
		return
	sim_jetzt = r1.get("json", {}) if r1.get("json") is Dictionary else {}
	if (anp["beute"] as Dictionary).is_empty():
		sim_neu = sim_jetzt
	else:
		var r2: Dictionary = await server.rechner_beute(anp["beute"], [id])
		if id != _sel:
			return
		sim_neu = r2.get("json", {}) if r2.get("json") is Dictionary else {}
	_sim_zeigen(id, "" if r1.get("ok", false) else String(r1.get("fehler", "Der Rechner antwortet nicht.")))

func simulation_planen() -> void:
	if _sim_timer != null and is_inside_tree():
		_sim_timer.start()

# ───────────────────────── Oberfläche ─────────────────────────

func ui_seite(ebene: Control) -> void:
	_seite = PanelContainer.new()
	_seite.set_anchors_preset(Control.PRESET_FULL_RECT)
	_seite.offset_left = w.ui.BREITE_REITER
	_seite.offset_top = w.ui.HOEHE_OBEN
	_seite.theme_type_variation = "Seite"
	_seite.offset_bottom = -w.ui.STATUS_HOEHE
	_seite.visible = false
	ebene.add_child(_seite)
	_sim_timer = Timer.new()
	_sim_timer.one_shot = true
	_sim_timer.wait_time = 0.7
	_sim_timer.timeout.connect(func(): simulation_holen())
	add_child(_sim_timer)

func sichtbar(an: bool) -> void:
	if _seite == null:
		return
	_seite.visible = an
	if an:
		_aufbauen()
		if not _geladen[art]:
			_holen(art)

func _holen(a: String) -> void:
	_status.text = "Hole die Werte vom Server …"
	if not await server.schluessel_abfragen(_seite):
		_status.text = "Ohne Schlüssel kein Zugriff (Reiter erneut öffnen)."
		return
	var r: Dictionary = await server.daten(a)
	if not r.get("ok", false) or not (r.get("json") is Dictionary):
		_status.theme_type_variation = "Fehler"
		_status.text = String(r.get("fehler", "Fehler")) + "  (Reiter erneut öffnen zum Wiederholen)"
		return
	daten_setzen(a, r["json"])
	datei_laden(a)
	_geladen[a] = true
	_status.theme_type_variation = "Leise"
	_status.text = "%d %s. Werte ändern → Prüfen → Veröffentlichen." % [(_ids[a] as Array).size(), "Gegner mit Beute" if a == "beute" else "Läden"]
	if a == art:
		_liste_fuellen()
		if _sel == "" and not (_ids[a] as Array).is_empty():
			_waehlen(String(_ids[a][0]))

func _aufbauen() -> void:
	for k in _seite.get_children():
		k.queue_free()
	_zeilen.clear()
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", Stil.LUFT)
	_seite.add_child(v)
	var kopf := Stil.kopf("Beute und Läden", "Wurfchancen, Stückzahlen und Preise – gespeichert wird nur die Abweichung")
	_tab_beute = Stil.knopf("Beute", func(): _tab("beute"), "Flach")
	_tab_laeden = Stil.knopf("Läden", func(): _tab("laeden"), "Flach")
	_tab_beute.toggle_mode = true
	_tab_laeden.toggle_mode = true
	var gr := ButtonGroup.new()
	_tab_beute.button_group = gr
	_tab_laeden.button_group = gr
	_tab_beute.button_pressed = art == "beute"
	_tab_laeden.button_pressed = art == "laeden"
	kopf.add_child(_tab_beute)
	kopf.add_child(_tab_laeden)
	_suche = LineEdit.new()
	_suche.placeholder_text = "🔍  Suchen"
	_suche.custom_minimum_size.x = 200
	_suche.text_changed.connect(func(_x): _liste_fuellen())
	kopf.add_child(_suche)
	kopf.add_child(Stil.knopf("Prüfen", _pruefen_zeigen, "", "Beim Server prüfen"))
	kopf.add_child(Stil.knopf("Alle verwerfen", _alle_verwerfen, "", "Alle Anpassungen dieser Art verwerfen"))
	v.add_child(kopf)
	var mitte := HBoxContainer.new()
	mitte.add_theme_constant_override("separation", Stil.LUFT)
	mitte.size_flags_vertical = Control.SIZE_EXPAND_FILL
	v.add_child(mitte)
	_liste = ItemList.new()
	_liste.custom_minimum_size.x = 280
	_liste.focus_mode = Control.FOCUS_NONE
	_liste.item_selected.connect(func(i): _waehlen(String(_liste.get_item_metadata(i))))
	mitte.add_child(_liste)
	var rolle := ScrollContainer.new()
	rolle.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	rolle.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	mitte.add_child(rolle)
	_form = VBoxContainer.new()
	_form.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_form.add_theme_constant_override("separation", Stil.LUFT)
	rolle.add_child(_form)
	_status = Label.new()
	_status.theme_type_variation = "Leise"
	_status.autowrap_mode = TextServer.AUTOWRAP_WORD
	v.add_child(_status)
	_liste_fuellen()

func _tab(a: String) -> void:
	if a == art:
		return
	art = a
	_sel = ""
	_aufbauen()
	if not _geladen[a]:
		_holen(a)
	elif not (_ids[a] as Array).is_empty():
		_waehlen(String(_ids[a][0]))

func _liste_fuellen() -> void:
	if _liste == null:
		return
	_liste.clear()
	var such := _suche.text.strip_edges().to_lower() if _suche != null else ""
	for id in _ids[art]:
		if such != "" and not String(id).to_lower().contains(such):
			continue
		var i := _liste.add_item("%s%s" % ["● " if ist_angepasst(art, id) else "", String(id).replace("_", " ").capitalize()])
		_liste.set_item_metadata(i, id)
		if ist_angepasst(art, id):
			_liste.set_item_custom_fg_color(i, Stil.farbe("geaendert"))
		if id == _sel:
			_liste.select(i)

func _waehlen(id: String) -> void:
	_sel = id
	for k in _form.get_children():
		k.queue_free()
	_zeilen.clear()
	var liste := eintraege(art, id)
	var kopf := Stil.karte(String(id).replace("_", " ").capitalize(), "%d %s" % [liste.size(), "Beute-Einträge" if art == "beute" else "Waren"])
	_form.add_child(kopf["karte"])
	if art == "beute":
		var sk := Stil.karte("Drop-Simulation", "Wie oft etwas fällt – rechnet der Server mit den echten Regeln (Probe: viele Kills)")
		_form.add_child(sk["karte"])
		_sim_inhalt = VBoxContainer.new()
		_sim_inhalt.add_theme_constant_override("separation", 8)
		(sk["inhalt"] as VBoxContainer).add_child(_sim_inhalt)
		_sim_inhalt.add_child(Stil.leise("Rechne …", false))
		simulation_planen()
	var ek := Stil.karte("Beute" if art == "beute" else "Waren", "Chance in Prozent je Wurf" if art == "beute" else "Preis in Splittern")
	_form.add_child(ek["karte"])
	for e in liste:
		(ek["inhalt"] as VBoxContainer).add_child(_zeile(id, e))
	_liste_fuellen()

func _zeile(id: String, e: Dictionary) -> Control:
	var g := String(e.get("g", ""))
	var h := VBoxContainer.new()
	h.add_theme_constant_override("separation", 2)
	var zeile := HBoxContainer.new()
	zeile.add_theme_constant_override("separation", 12)
	var n := Label.new()
	n.text = name_von(g)
	n.tooltip_text = g
	n.custom_minimum_size.x = 220
	zeile.add_child(n)
	var felder: Array = []
	var ts_l := Label.new()
	ts_l.theme_type_variation = "Leise"
	var zur := Button.new()
	zur.text = "↶"
	zur.theme_type_variation = "Flach"
	zur.focus_mode = Control.FOCUS_NONE
	zur.tooltip_text = "Zurück auf den Grundwert"
	var aendern := func():
		var geaendert_ := false
		for f in _feld_name(art):
			if not _gleich(aktuell(art, id, g, f), ts_wert(art, id, g, f)):
				geaendert_ = true
		n.theme_type_variation = "Geaendert" if geaendert_ else ""
		var t: Array = []
		for f in _feld_name(art):
			t.append(_anzeige(f, ts_wert(art, id, g, f)))
		ts_l.text = "Grundwert " + "  ".join(PackedStringArray(t))
		zur.modulate = Color(1, 1, 1, 1.0 if geaendert_ else 0.0)
		zur.disabled = not geaendert_
	if art == "beute":
		var c := _spin_fuer("chance", id, g)
		c.value_changed.connect(func(x):
			setzen(art, id, g, "chance", snappedf(x, 0.000001))
			aendern.call()
			speichern(art)
			_liste_fuellen()
			simulation_planen())
		zeile.add_child(c)
		zeile.add_child(Stil.leise("%", false))
		var an: Array = aktuell(art, id, g, "anzahl")
		var amin := _ganz_spin(float(an[0]))
		var amax := _ganz_spin(float(an[1]))
		var fa := func(_x):
			setzen(art, id, g, "anzahl", [int(amin.value), int(amax.value)])
			aendern.call()
			speichern(art)
			_liste_fuellen()
			simulation_planen()
		amin.value_changed.connect(fa)
		amax.value_changed.connect(fa)
		zeile.add_child(Stil.leise("Stück", false))
		zeile.add_child(amin)
		zeile.add_child(Stil.leise("bis", false))
		zeile.add_child(amax)
		felder = [c, amin, amax]
	else:
		var p := _ganz_spin(float(aktuell(art, id, g, "preis")), 0.0, 1000000000.0)
		p.custom_minimum_size.x = 140
		p.value_changed.connect(func(x):
			setzen(art, id, g, "preis", int(x))
			aendern.call()
			speichern(art)
			_liste_fuellen())
		zeile.add_child(p)
		zeile.add_child(Stil.leise("Splitter", false))
		felder = [p]
	zeile.add_child(ts_l)
	zur.pressed.connect(func():
		for f in _feld_name(art):
			setzen(art, id, g, f, ts_wert(art, id, g, f))
		_waehlen(id)
		speichern(art))
	zeile.add_child(zur)
	h.add_child(zeile)
	aendern.call()
	_zeilen["%s.%s" % [id, g]] = felder
	return h

func _spin_fuer(feld: String, id: String, g: String) -> SpinBox:
	var r: Dictionary = (rahmen[art] as Dictionary).get(feld, {})
	var sp := SpinBox.new()
	sp.min_value = float(r.get("min", 0.000001))
	sp.max_value = float(r.get("max", 100.0))
	sp.step = 0.001
	sp.allow_greater = false
	sp.allow_lesser = false
	sp.custom_minimum_size.x = 120
	sp.set_value_no_signal(float(aktuell(art, id, g, feld)))
	return sp

func _ganz_spin(v: float, minv := 1.0, maxv := 1000000.0) -> SpinBox:
	var sp := SpinBox.new()
	sp.min_value = minv
	sp.max_value = maxv
	sp.step = 1.0
	sp.allow_greater = false
	sp.allow_lesser = false
	sp.custom_minimum_size.x = 80
	sp.set_value_no_signal(v)
	return sp

static func _anzeige(feld: String, v: Variant) -> String:
	if v is Array:
		return "%s–%s" % [str(int((v as Array)[0])), str(int((v as Array)[1]))]
	if v is float or v is int:
		var f := float(v)
		return ("%s %%" % String.num(f, 4)) if feld == "chance" else str(int(f))
	return str(v)

func _sim_zeigen(id: String, meldung := "") -> void:
	if _sim_inhalt == null or not is_instance_valid(_sim_inhalt) or id != _sel:
		return
	for k in _sim_inhalt.get_children():
		k.queue_free()
	var jetzt := sim_zeilen(sim_jetzt, id)
	var neu := sim_zeilen(sim_neu, id)
	if jetzt.is_empty():
		_sim_inhalt.add_child(Stil.leise(meldung if meldung != "" else "Keine Beute-Tabelle für diese Art."))
		return
	var g := GridContainer.new()
	g.columns = 6
	g.add_theme_constant_override("h_separation", 22)
	g.add_theme_constant_override("v_separation", 6)
	for t in ["Gegenstand", "Chance", "je 1000 Kills (jetzt)", "je 1000 Kills (mit Änderung)", "Erster Drop nach (Median)", "Hinweis"]:
		var h := Label.new()
		h.text = t
		h.theme_type_variation = "Klein"
		g.add_child(h)
	for i in jetzt.size():
		var a: Dictionary = jetzt[i]
		var b: Dictionary = neu[i] if i < neu.size() else a
		var geaendert_ := not _gleich(a.get("je1000"), b.get("je1000"))
		g.add_child(_zelle(name_von(String(a.get("g", "")))))
		g.add_child(_zelle("%s %%" % String.num(float(b.get("chance", 0)), 4)))
		g.add_child(_zelle(_z(a.get("je1000"))))
		var l := _zelle(_z(b.get("je1000")) + ("  ◂ geändert" if geaendert_ else ""))
		if geaendert_:
			l.theme_type_variation = "Geaendert"
		g.add_child(l)
		g.add_child(_zelle("%s Kills" % _z(b.get("medianKills")) if b.get("medianKills") != null else "–"))
		g.add_child(_zelle(String(b.get("nur", ""))))
	_sim_inhalt.add_child(g)

func _zelle(t: String) -> Label:
	var l := Label.new()
	l.text = t
	return l

static func _z(v: Variant) -> String:
	if v is float or v is int:
		var f := float(v)
		return str(int(f)) if is_equal_approx(f, roundf(f)) else String.num(f, 2)
	return "–" if v == null else str(v)

func _alle_verwerfen() -> void:
	anp[art] = {}
	speichern(art)
	if _sel != "":
		_waehlen(_sel)
	_status.text = "Alle Anpassungen verworfen (Datei = {})."

func _pruefen_zeigen() -> void:
	_status.text = "Prüfe beim Server …"
	var r: Dictionary = await pruefen(art)
	var teile: PackedStringArray = []
	for f in r["fehler"]:
		teile.append("✗ %s: %s" % [String(f.get("pfad", "")), String(f.get("text", "")).get_slice(" | ", 0)])
	for f in r["warnungen"]:
		teile.append("⚠ %s: %s" % [String(f.get("pfad", "")), String(f.get("text", "")).get_slice(" | ", 0)])
	_status.theme_type_variation = "Leise" if r["ok"] else "Fehler"
	if r["meldung"] != "" and not r["ok"] and teile.is_empty():
		_status.text = r["meldung"]
	else:
		_status.text = ("Alles in Ordnung." if r["ok"] else "Fehler gefunden:") + ("\n" + "\n".join(teile) if not teile.is_empty() else "")
