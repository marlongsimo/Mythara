extends Node
## Reiter „Gegner“ (Leitstelle 18.12.): Werte der Gegner feinjustieren – Leben, Tempo, Kampfwerte (v2), Abwehr, Widerstand – ohne den TS-Code anzufassen.
## Datenfluss („Anpassungs-Schicht“, Server & Systeme #709): Die Grundwerte stehen im TS-Code des Servers; die Werkstatt zeigt die WIRKSAMEN Werte
## (GET /werkstatt/daten?art=gegner) und schreibt nur die Abweichungen nach realtime/shared/anpassung/gegner.json:
##   { "<art>": { "lp": { "wert": 120, "ts": 100 }, "v2": { "staerke": { "wert": …, "ts": … }, "abwehr": { "nah": { … } } }, "widerstand": { "nah": { … } } } }
## ts = der TS-Wert, gegen den die Abweichung geschrieben ist. Steht ein Wert wieder auf dem TS-Wert, wird der Eintrag gelöscht (leere Objekte auch).
## Geprüft wird beim Speichern und vor dem Veröffentlichen über POST /werkstatt/pruefen (Fehler blockieren, Warnungen nicht). Schreibstil: 2 Leerzeichen.

const PFAD := "realtime/shared/anpassung/gegner.json"
const ORANGE := Color(1.0, 0.75, 0.3)
## Anzeigegrenzen der Felder (der Server prüft verbindlich): [Pfad ab Art, min, max, Schritt, ganz, Beschriftung, Erklärung]
const FELDER := [
	["lp", 1.0, 1000000.0, 1.0, true, "Leben", "Lebenspunkte"],
	["tempo", 0.1, 20.0, 0.05, false, "Tempo", "Laufgeschwindigkeit in Feldern je Sekunde"],
	["v2.geschick", 0.0, 1000.0, 1.0, true, "Geschick", "Trefferwert (Kampfwert v2)"],
	["v2.staerke", 0.0, 1000.0, 1.0, true, "Stärke", "Nahkampf-Stärke"],
	["v2.fernkampf", 0.0, 1000.0, 1.0, true, "Fernkampf", "Fernkampf-Wert"],
	["v2.magie", 0.0, 1000.0, 1.0, true, "Magie", "Magie-Wert"],
	["v2.defense", 0.0, 1000.0, 1.0, true, "Verteidigung", "Verteidigungswert"],
	["v2.angriffBonus", -200.0, 1000.0, 1.0, true, "Angriffsbonus", "Zusatz auf den Angriff"],
	["v2.staerkeBonus", -200.0, 1000.0, 1.0, true, "Stärkebonus", "Zusatz auf die Stärke"],
	["v2.ticks", 1.0, 40.0, 1.0, true, "Angriffsdauer", "Takte zwischen zwei Angriffen (1 Takt = 0,5 s)"],
	["v2.abwehr.nah", -200.0, 2000.0, 1.0, false, "Abwehr nah", "Abwehr gegen Nahkampf"],
	["v2.abwehr.fern", -200.0, 2000.0, 1.0, false, "Abwehr fern", "Abwehr gegen Fernkampf"],
	["v2.abwehr.magie", -200.0, 2000.0, 1.0, false, "Abwehr Magie", "Abwehr gegen Magie"],
	["widerstand.nah", 0.0, 10.0, 0.05, false, "Widerstand nah", "Faktor auf Nahkampfschaden (1 = normal)"],
	["widerstand.fern", 0.0, 10.0, 0.05, false, "Widerstand fern", "Faktor auf Fernkampfschaden (1 = normal)"],
	["widerstand.magie", 0.0, 10.0, 0.05, false, "Widerstand Magie", "Faktor auf Magieschaden (1 = normal)"],
]

var w
var server                              ## werkstatt/server.gd
var werte: Dictionary = {}              ## wirksame Werte je Art (Server)
var ang_server: Dictionary = {}         ## Server: Pfad → {ts, wert} der heute angewendeten Anpassungen
var anp: Dictionary = {}                ## die Datei (bearbeitet)
var _basis_text := ""
var _geladen := false
var _sel := ""                          ## Art-Id
var _ids: Array = []
var _seite: PanelContainer
var _liste: ItemList
var _suche: LineEdit
var _form: VBoxContainer
var _status: Label
var _felder := {}                       ## Feldpfad → {"name", "spin", "ts"}
var _lade_text := ""

func _init(werkstatt) -> void:
	w = werkstatt

# ───────────────────────── Modell (ohne Oberfläche, wird getestet) ─────────────────────────

func daten_setzen(antwort: Dictionary) -> void:
	werte = antwort.get("werte", {})
	ang_server = antwort.get("angepasst", {})
	_ids = werte.keys()
	_ids.sort_custom(func(a, b):
		var sa := int((werte[a] as Dictionary).get("stufe", 0))
		var sb := int((werte[b] as Dictionary).get("stufe", 0))
		return sa < sb or (sa == sb and String((werte[a] as Dictionary).get("name", a)).naturalnocasecmp_to(String((werte[b] as Dictionary).get("name", b))) < 0))

func datei_laden() -> void:
	var t: String = w.quelle.text(PFAD)
	_basis_text = t
	var d = JSON.parse_string(t) if t != "" else {}
	anp = d if d is Dictionary else {}

static func _teile(pfad: String) -> Array:
	return pfad.split(".")

## Wert im Server-Antwortbaum der Art (wirksam; fehlt: Vorgabe 0 bei v2, 1 bei widerstand)
func _wirksam(id: String, teile: Array) -> Variant:
	var cur: Variant = werte.get(id, {})
	for t in teile:
		if cur is Dictionary and (cur as Dictionary).has(t):
			cur = cur[t]
		else:
			return 1.0 if teile[0] == "widerstand" else (0.0 if teile[0] == "v2" else null)
	return cur

## TS-Wert: stand eine Anpassung auf dem Server, deren ts; sonst der wirksame Wert (er ist dann der TS-Wert)
func ts_wert(id: String, teile: Array) -> Variant:
	var p := id + "." + ".".join(PackedStringArray(teile))
	if ang_server.has(p):
		return (ang_server[p] as Dictionary).get("ts")
	return _wirksam(id, teile)

func blatt(id: String, teile: Array) -> Variant:
	var cur: Variant = anp.get(id, null)
	for t in teile:
		if cur is Dictionary and (cur as Dictionary).has(t):
			cur = cur[t]
		else:
			return null
	return cur

## Wert, der jetzt gilt (Anpassung der Datei, sonst TS)
func aktuell(id: String, teile: Array) -> Variant:
	var b = blatt(id, teile)
	if b is Dictionary and (b as Dictionary).has("wert"):
		return b["wert"]
	return ts_wert(id, teile)

func ist_angepasst(id: String) -> bool:
	return anp.has(id)

static func _gleich(a: Variant, b: Variant) -> bool:
	if (a is float or a is int) and (b is float or b is int):
		return is_equal_approx(float(a), float(b))
	return a == b

## Wert setzen: gleich dem TS-Wert → Eintrag löschen (und leere Objekte), sonst { wert, ts }
func setzen(id: String, teile: Array, v: Variant) -> void:
	var ts = ts_wert(id, teile)
	if _gleich(v, ts):
		_loeschen(id, teile)
		return
	var cur: Dictionary = anp
	if not cur.has(id):
		cur[id] = {}
	cur = cur[id]
	for i in teile.size() - 1:
		if not cur.has(teile[i]):
			cur[teile[i]] = {}
		cur = cur[teile[i]]
	var wert: Variant = int(v) if (v is float and is_equal_approx(float(v), roundf(float(v))) and _ist_ganz(teile)) else v
	cur[teile[teile.size() - 1]] = {"wert": wert, "ts": ts}

static func _ist_ganz(teile: Array) -> bool:
	var p := ".".join(PackedStringArray(teile))
	for f in FELDER:
		if f[0] == p:
			return bool(f[4])
	return false

func _loeschen(id: String, teile: Array) -> void:
	var kette: Array = [anp]
	var cur: Variant = anp.get(id, null)
	if cur == null:
		return
	kette.append(cur)
	for i in teile.size() - 1:
		if not (cur is Dictionary) or not (cur as Dictionary).has(teile[i]):
			return
		cur = cur[teile[i]]
		kette.append(cur)
	if not (cur is Dictionary):
		return
	(cur as Dictionary).erase(teile[teile.size() - 1])
	# leere Objekte entfernen, von innen nach außen
	var namen: Array = [id]
	namen.append_array(teile.slice(0, teile.size() - 1))
	for i in range(kette.size() - 1, 0, -1):
		if (kette[i] as Dictionary).is_empty():
			(kette[i - 1] as Dictionary).erase(namen[i - 1])

## Text der Datei: 2 Leerzeichen, Zeilenende am Schluss (wie das Übernahme-Werkzeug von S&S)
func datei_text() -> String:
	if anp.is_empty():
		return "{}\n"
	return preload("res://werkstatt/quelle.gd").python_json(anp, 2, 0) + "\n"

func speichern() -> void:
	w.quelle.schreiben(PFAD, datei_text(), "Gegner-Werte")
	w.ui.titel_aktualisieren()

## Prüfung beim Server; liefert {ok, fehler: [{pfad, text}], warnungen, meldung}
func pruefen() -> Dictionary:
	var r: Dictionary = await server.pruefen("gegner", anp)
	if r.get("json") is Dictionary:
		var j: Dictionary = r["json"]
		return {"ok": bool(j.get("ok", false)), "fehler": j.get("fehler", []), "warnungen": j.get("warnungen", []), "meldung": String(r.get("fehler", ""))}
	return {"ok": false, "fehler": [], "warnungen": [], "meldung": String(r.get("fehler", "Keine Antwort."))}

# ───────────────────────── Oberfläche ─────────────────────────

func ui_seite(ebene: Control) -> void:
	_seite = PanelContainer.new()
	_seite.set_anchors_preset(Control.PRESET_FULL_RECT)
	_seite.offset_left = w.ui.BREITE_REITER
	_seite.offset_top = w.ui.HOEHE_OBEN
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.1, 0.11, 0.13, 1.0)
	_seite.add_theme_stylebox_override("panel", sb)
	_seite.visible = false
	ebene.add_child(_seite)

func sichtbar(an: bool) -> void:
	if _seite == null:
		return
	_seite.visible = an
	if an:
		_aufbauen()
		if not _geladen:
			_vom_server_holen()

func _vom_server_holen() -> void:
	_status.text = "Hole die Gegnerwerte vom Server …"
	if not await server.schluessel_abfragen(_seite):
		_status.text = "Ohne Schlüssel kein Zugriff auf die Gegnerwerte (Reiter erneut öffnen)."
		return
	var r: Dictionary = await server.daten("gegner")
	if not r.get("ok", false) or not (r.get("json") is Dictionary):
		_status.add_theme_color_override("font_color", Color(1.0, 0.55, 0.45))
		_status.text = String(r.get("fehler", "Fehler")) + "  (Reiter erneut öffnen zum Wiederholen)"
		return
	daten_setzen(r["json"])
	datei_laden()
	_geladen = true
	_status.add_theme_color_override("font_color", Color(0.8, 0.9, 0.7))
	_status.text = "%d Gegner. Werte ändern → Prüfen → Veröffentlichen." % _ids.size()
	_liste_fuellen()
	if _sel == "" and not _ids.is_empty():
		_waehlen(String(_ids[0]))

func _knopf(text: String, f: Callable, tipp := "") -> Button:
	var b := Button.new()
	b.text = text
	b.tooltip_text = tipp
	b.focus_mode = Control.FOCUS_NONE
	b.pressed.connect(f)
	return b

func _aufbauen() -> void:
	for k in _seite.get_children():
		k.queue_free()
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 8)
	_seite.add_child(v)
	var kopf := HBoxContainer.new()
	var t := Label.new()
	t.text = "Gegner"
	t.add_theme_font_size_override("font_size", 20)
	kopf.add_child(t)
	_suche = LineEdit.new()
	_suche.placeholder_text = "Suchen (Name) …"
	_suche.custom_minimum_size.x = 260
	_suche.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_suche.text_changed.connect(func(_x): _liste_fuellen())
	kopf.add_child(_suche)
	kopf.add_child(_knopf("Prüfen", _pruefen_zeigen, "Werte beim Server prüfen (Wertebereiche, Grundwerte)"))
	kopf.add_child(_knopf("Alle Anpassungen verwerfen", _alle_verwerfen))
	v.add_child(kopf)
	var h := Label.new()
	h.text = "Orange = gegenüber dem Grundwert (TS-Code) geändert. Es wird nur die Abweichung gespeichert; steht ein Wert wieder auf dem Grundwert, verschwindet der Eintrag."
	h.autowrap_mode = TextServer.AUTOWRAP_WORD
	h.add_theme_color_override("font_color", Color(0.75, 0.8, 0.86))
	v.add_child(h)
	var mitte := HSplitContainer.new()
	mitte.size_flags_vertical = Control.SIZE_EXPAND_FILL
	v.add_child(mitte)
	_liste = ItemList.new()
	_liste.custom_minimum_size.x = 300
	_liste.focus_mode = Control.FOCUS_NONE
	_liste.item_selected.connect(func(i): _waehlen(String(_liste.get_item_metadata(i))))
	mitte.add_child(_liste)
	var rolle := ScrollContainer.new()
	rolle.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	rolle.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	mitte.add_child(rolle)
	_form = VBoxContainer.new()
	_form.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_form.add_theme_constant_override("separation", 6)
	rolle.add_child(_form)
	_status = Label.new()
	_status.add_theme_color_override("font_color", Color(0.8, 0.9, 0.7))
	_status.autowrap_mode = TextServer.AUTOWRAP_WORD
	v.add_child(_status)
	_liste_fuellen()

func _liste_fuellen() -> void:
	if _liste == null:
		return
	_liste.clear()
	var such := _suche.text.strip_edges().to_lower() if _suche != null else ""
	for id in _ids:
		var W: Dictionary = werte[id]
		var name := String(W.get("name", id))
		if such != "" and not (name.to_lower().contains(such) or String(id).to_lower().contains(such)):
			continue
		var i := _liste.add_item("%s%s  (Stufe %d)" % ["● " if ist_angepasst(id) else "", name, int(W.get("stufe", 0))])
		_liste.set_item_metadata(i, id)
		if ist_angepasst(id):
			_liste.set_item_custom_fg_color(i, ORANGE)
		if id == _sel:
			_liste.select(i)

func _waehlen(id: String) -> void:
	_sel = id
	for k in _form.get_children():
		k.queue_free()
	_felder.clear()
	if not werte.has(id):
		return
	var W: Dictionary = werte[id]
	var t := Label.new()
	t.text = "%s  (%s, Stufe %d)" % [String(W.get("name", id)), id, int(W.get("stufe", 0))]
	t.add_theme_font_size_override("font_size", 18)
	_form.add_child(t)
	var gruppe := ""
	for f in FELDER:
		var teile := _teile(f[0])
		if teile[0] == "v2" and not W.has("v2"):
			continue
		var g: String = "Leben und Tempo" if teile[0] in ["lp", "tempo"] else ("Kampfwerte (v2)" if teile[0] == "v2" and teile.size() == 2 else ("Abwehr (v2)" if teile[0] == "v2" else "Widerstand"))
		if g != gruppe:
			gruppe = g
			var gl := Label.new()
			gl.text = g
			gl.add_theme_color_override("font_color", Color(0.85, 0.85, 0.7))
			_form.add_child(HSeparator.new())
			_form.add_child(gl)
		_form.add_child(_zeile(id, f, teile))
	_liste_fuellen()

func _zeile(id: String, f: Array, teile: Array) -> Control:
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 8)
	var name := Label.new()
	name.text = String(f[5])
	name.tooltip_text = String(f[6])
	name.custom_minimum_size.x = 150
	h.add_child(name)
	var sp := SpinBox.new()
	sp.min_value = float(f[1])
	sp.max_value = float(f[2])
	sp.step = float(f[3])
	sp.allow_greater = false
	sp.allow_lesser = false
	sp.custom_minimum_size.x = 130
	sp.set_value_no_signal(float(aktuell(id, teile)))
	h.add_child(sp)
	var ts := Label.new()
	ts.add_theme_color_override("font_color", Color(0.6, 0.65, 0.7))
	h.add_child(ts)
	var zur := Button.new()
	zur.text = "↶"
	zur.tooltip_text = "Zurück auf den Grundwert"
	zur.focus_mode = Control.FOCUS_NONE
	zur.pressed.connect(func():
		setzen(id, teile, ts_wert(id, teile))
		sp.set_value_no_signal(float(aktuell(id, teile)))
		_aenderung(id, teile, name, ts, zur))
	h.add_child(zur)
	var hinweis := Label.new()
	hinweis.text = String(f[6])
	hinweis.add_theme_font_size_override("font_size", 12)
	hinweis.add_theme_color_override("font_color", Color(0.5, 0.55, 0.6))
	h.add_child(hinweis)
	sp.value_changed.connect(func(x):
		setzen(id, teile, x)
		_aenderung(id, teile, name, ts, zur))
	_felder[f[0]] = {"name": name, "spin": sp, "ts": ts, "zur": zur}
	_aenderung(id, teile, name, ts, zur, false)
	return h

func _aenderung(id: String, teile: Array, name: Label, ts: Label, zur: Button, schreiben := true) -> void:
	var t = ts_wert(id, teile)
	var jetzt = aktuell(id, teile)
	var anders := not _gleich(t, jetzt)
	name.add_theme_color_override("font_color", ORANGE if anders else Color(0.92, 0.93, 0.95))
	ts.text = "Grundwert %s" % _zahl(t)
	zur.modulate = Color(1, 1, 1, 1.0 if anders else 0.0)
	zur.disabled = not anders
	if schreiben:
		speichern()
		_liste_fuellen()

static func _zahl(v: Variant) -> String:
	if v is float or v is int:
		var f := float(v)
		return str(int(f)) if is_equal_approx(f, roundf(f)) else String.num(f, 3)
	return str(v)

func _alle_verwerfen() -> void:
	anp = {}
	speichern()
	if _sel != "":
		_waehlen(_sel)
	_status.text = "Alle Anpassungen verworfen (Datei = {})."

func _pruefen_zeigen() -> void:
	_status.text = "Prüfe beim Server …"
	var r: Dictionary = await pruefen()
	var teile: PackedStringArray = []
	for f in r["fehler"]:
		teile.append("✗ %s: %s" % [String(f.get("pfad", "")), String(f.get("text", "")).get_slice(" | ", 0)])
	for f in r["warnungen"]:
		teile.append("⚠ %s: %s" % [String(f.get("pfad", "")), String(f.get("text", "")).get_slice(" | ", 0)])
	_status.add_theme_color_override("font_color", Color(0.8, 0.9, 0.7) if r["ok"] else Color(1.0, 0.55, 0.45))
	if r["meldung"] != "" and not r["ok"] and teile.is_empty():
		_status.text = r["meldung"]
	else:
		_status.text = ("Alles in Ordnung." if r["ok"] else "Fehler gefunden:") + ("\n" + "\n".join(teile) if not teile.is_empty() else "")
