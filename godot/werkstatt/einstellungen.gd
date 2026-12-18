extends Node
## Reiter „Einstellungen“ (Leitstelle 18.12., Wunsch des Nutzers): alle nachladbaren Werte aus godot/netz/einstellungen.json als Regler, Felder und Schalter,
## nach Gruppen geordnet, mit kurzer Erklärung je Wert und „Standard“ / „zurück“. Gespeichert wird in dieselbe Datei (eine Quelle), veröffentlicht wie die
## anderen Werkstatt-Änderungen als Pull Request; danach Nachladen, kein App-Build.
##  · Werte:      godot/netz/einstellungen.json                (Quelle der Wahrheit, hud/werte.gd liest sie)
##  · Beschreibung: godot/netz/einstellungen_texte.json         (Text, Grenzen, Einheit je Schlüssel – von Hand; Gruppennamen)
##  · Standard:   godot/netz/einstellungen_standard.json       (Art und Standardwert aus dem Code, erzeugt von ci/einstellungen_standard.py)
## Schutzgeländer: Wertebereiche (min/max aus den Beschreibungen), Farben nur als #rrggbb, Listen behalten ihre Länge, Tabellen müssen gültiges JSON sein.

const PFAD := "godot/netz/einstellungen.json"
const TEXTE := "godot/netz/einstellungen_texte.json"
const STANDARD := "godot/netz/einstellungen_standard.json"
const ALS_TEXT := ["npc.saetze", "haltung.art", "haltung.start", "haltung.waffe", "spezial.texte"]   ## Tabellen: als Text (JSON) bearbeiten
const ORANGE := Color(1.0, 0.75, 0.3)

var w
var daten: Dictionary = {}          ## aktueller Stand (wird bearbeitet)
var basis: Dictionary = {}          ## Stand beim Öffnen bzw. zuletzt veröffentlicht (für „zurück“)
var texte: Dictionary = {}
var standard: Dictionary = {}
var _basis_text := ""               ## Text der Datei beim Öffnen (veröffentlichter Stand): von ihm aus wird geschrieben, so stimmt „zurück“ Zeichen für Zeichen
var _geladen := false
var _seite: PanelContainer
var _liste: ItemList
var _inhalt: VBoxContainer
var _suche: LineEdit
var _status: Label
var _gruppe := ""
var _gruppen: Array = []            ## Schlüssel der obersten Ebene in Dateireihenfolge
var _zeilen := {}                   ## Schlüssel -> {"name": Label, "knopf_std": Button, "knopf_zurueck": Button, "lesen": Callable}

func _init(werkstatt) -> void:
	w = werkstatt

# ───────────────────────── Daten ─────────────────────────

func _json_aus(pfad: String, res: String) -> Variant:
	var t: String = w.quelle.text(pfad)
	if t == "" and FileAccess.file_exists(res):
		t = FileAccess.get_file_as_string(res)
	return JSON.parse_string(t) if t != "" else null

func _laden() -> void:
	if _geladen:
		return
	var d = _json_aus(PFAD, "res://netz/einstellungen.json")
	daten = d if d is Dictionary else {}
	# „zurück“ geht auf den veröffentlichten Stand: bei offener Änderung aus früherer Sitzung die mitgelieferte Datei, sonst die geladene
	_basis_text = FileAccess.get_file_as_string("res://netz/einstellungen.json") if (w.quelle.geaendert.has(PFAD) or w.quelle.text(PFAD) == "") else w.quelle.text(PFAD)
	var b = JSON.parse_string(_basis_text)
	basis = (b as Dictionary) if b is Dictionary else (daten.duplicate(true))
	var t = _json_aus(TEXTE, "res://netz/einstellungen_texte.json")
	texte = t if t is Dictionary else {}
	var s = _json_aus(STANDARD, "res://netz/einstellungen_standard.json")
	standard = (s as Dictionary).get("werte", {}) if s is Dictionary else {}
	_gruppen = []
	for k in daten:
		if not String(k).begins_with("_") and daten[k] is Dictionary:
			_gruppen.append(String(k))
	_geladen = true

## Alle Werte unter `ziel` (Dictionary) als flache Liste [{"key": "a.b", "teile": [a, b], "wert": v}], Tabellen aus ALS_TEXT bleiben ein Wert
func _flach(ziel: Dictionary, vorn: Array, aus: Array) -> void:
	for k in ziel:
		if String(k).begins_with("_"):
			continue
		var teile := vorn.duplicate()
		teile.append(String(k))
		var key := ".".join(PackedStringArray(teile))
		var v = ziel[k]
		if v is Dictionary and not (v as Dictionary).is_empty() and not ALS_TEXT.has(key):
			_flach(v, teile, aus)
		else:
			aus.append({"key": key, "teile": teile, "wert": v})

func _holen(quelle_d: Dictionary, teile: Array) -> Variant:
	var cur: Variant = quelle_d
	for t in teile:
		if cur is Dictionary and (cur as Dictionary).has(t):
			cur = cur[t]
		else:
			return null
	return cur

func _setzen(teile: Array, v: Variant) -> void:
	var cur: Dictionary = daten
	for i in teile.size() - 1:
		cur = cur[teile[i]]
	cur[teile[teile.size() - 1]] = v

static func _gleich(a: Variant, b: Variant) -> bool:
	if (a is float or a is int) and (b is float or b is int):
		return is_equal_approx(float(a), float(b))
	if a is Array and b is Array:
		if (a as Array).size() != (b as Array).size():
			return false
		for i in (a as Array).size():
			if not _gleich(a[i], b[i]):
				return false
		return true
	if a is Dictionary and b is Dictionary:
		if (a as Dictionary).size() != (b as Dictionary).size():
			return false
		for k in a:
			if not (b as Dictionary).has(k) or not _gleich(a[k], b[k]):
				return false
		return true
	return typeof(a) == typeof(b) and a == b

func _art(key: String, v: Variant) -> String:
	var s: Dictionary = standard.get(key, {})
	if s.has("art"):
		return String(s["art"])
	return "an" if v is bool else "zahl" if (v is float or v is int) else "liste" if v is Array else "tabelle" if v is Dictionary else "wert"

func _text(key: String) -> Dictionary:
	return (texte.get("werte", {}) as Dictionary).get(key, {})

func _gruppenname(g: String) -> String:
	return String((texte.get("gruppen", {}) as Dictionary).get(g, g.capitalize()))

## Anzahl der Werte, die vom Stand beim Öffnen abweichen
func _geaendert_in(g: String) -> int:
	var flach: Array = []
	_flach(daten[g], [g], flach)
	var n := 0
	for e in flach:
		if not _gleich(e["wert"], _holen(basis, e["teile"])):
			n += 1
	return n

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
		_laden()
		_aufbauen()

func _aufbauen() -> void:
	for k in _seite.get_children():
		k.queue_free()
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 8)
	_seite.add_child(v)
	var kopf := HBoxContainer.new()
	var t := Label.new()
	t.text = "Einstellungen"
	t.add_theme_font_size_override("font_size", 20)
	kopf.add_child(t)
	_suche = LineEdit.new()
	_suche.placeholder_text = "Suchen (Name oder Beschreibung) …"
	_suche.custom_minimum_size.x = 320
	_suche.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_suche.text_changed.connect(func(_x): _inhalt_fuellen())
	kopf.add_child(_suche)
	var alle := Button.new()
	alle.text = "Alles zurücknehmen"
	alle.tooltip_text = "Alle Werte auf den Stand beim Öffnen zurück"
	alle.focus_mode = Control.FOCUS_NONE
	alle.pressed.connect(_alles_zurueck)
	kopf.add_child(alle)
	v.add_child(kopf)
	var h := Label.new()
	h.text = "Diese Werte gelten im Spiel ohne neuen App-Build: ändern → „Veröffentlichen“ (Vorschlag/PR) → nach dem Merge Nachladen. Orange = geändert. „Standard“ = Wert im Code."
	h.autowrap_mode = TextServer.AUTOWRAP_WORD
	h.add_theme_color_override("font_color", Color(0.75, 0.8, 0.86))
	v.add_child(h)
	var mitte := HSplitContainer.new()
	mitte.size_flags_vertical = Control.SIZE_EXPAND_FILL
	v.add_child(mitte)
	_liste = ItemList.new()
	_liste.custom_minimum_size.x = 250
	_liste.focus_mode = Control.FOCUS_NONE
	_liste.item_selected.connect(func(i): _gruppe = String(_gruppen[i]); _inhalt_fuellen())
	mitte.add_child(_liste)
	var rolle := ScrollContainer.new()
	rolle.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	rolle.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	mitte.add_child(rolle)
	_inhalt = VBoxContainer.new()
	_inhalt.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_inhalt.add_theme_constant_override("separation", 6)
	rolle.add_child(_inhalt)
	_status = Label.new()
	_status.add_theme_color_override("font_color", Color(0.8, 0.9, 0.7))
	v.add_child(_status)
	if _gruppe == "" and not _gruppen.is_empty():
		_gruppe = String(_gruppen[0])
	_liste_fuellen()
	_inhalt_fuellen()

func _liste_fuellen() -> void:
	_liste.clear()
	for i in _gruppen.size():
		var g: String = _gruppen[i]
		var n := _geaendert_in(g)
		_liste.add_item(("● " if n > 0 else "") + _gruppenname(g))
		if n > 0:
			_liste.set_item_custom_fg_color(i, ORANGE)
		if g == _gruppe:
			_liste.select(i)

func _inhalt_fuellen() -> void:
	for k in _inhalt.get_children():
		k.queue_free()
	_zeilen.clear()
	if _gruppe == "" or not daten.has(_gruppe):
		return
	var such := _suche.text.strip_edges().to_lower() if _suche != null else ""
	var t := Label.new()
	t.text = _gruppenname(_gruppe)
	t.add_theme_font_size_override("font_size", 18)
	_inhalt.add_child(t)
	var hinweis := String((daten[_gruppe] as Dictionary).get("_hinweis", ""))
	if hinweis != "":
		var hl := Label.new()
		hl.text = hinweis
		hl.autowrap_mode = TextServer.AUTOWRAP_WORD
		hl.add_theme_color_override("font_color", Color(0.7, 0.76, 0.84))
		_inhalt.add_child(hl)
	var flach: Array = []
	_flach(daten[_gruppe], [_gruppe], flach)
	var letzte := ""
	for e in flach:
		var key: String = e["key"]
		var tx: Dictionary = _text(key)
		var beschr := String(tx.get("text", ""))
		if such != "" and not (key.to_lower().contains(such) or beschr.to_lower().contains(such)):
			continue
		var teile: Array = e["teile"]
		if teile.size() > 2:   # Untergruppe (z. B. fenster › laden)
			var sg := " › ".join(PackedStringArray(teile.slice(1, teile.size() - 1)))
			if sg != letzte:
				letzte = sg
				var sl := Label.new()
				sl.text = sg.capitalize()
				sl.add_theme_font_size_override("font_size", 15)
				sl.add_theme_color_override("font_color", Color(0.85, 0.85, 0.7))
				_inhalt.add_child(HSeparator.new())
				_inhalt.add_child(sl)
		_inhalt.add_child(_zeile_bauen(e, beschr, tx))
	_status.text = "%d Werte in dieser Gruppe." % flach.size()

func _zeile_bauen(e: Dictionary, beschr: String, tx: Dictionary) -> Control:
	var key: String = e["key"]
	var teile: Array = e["teile"]
	var art := _art(key, e["wert"])
	var z := VBoxContainer.new()
	var oben := HBoxContainer.new()
	oben.add_theme_constant_override("separation", 8)
	var name := Label.new()
	name.text = beschr if beschr != "" else String(teile[teile.size() - 1])
	name.autowrap_mode = TextServer.AUTOWRAP_WORD
	name.custom_minimum_size.x = 300
	name.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	name.tooltip_text = key
	oben.add_child(name)
	var lesen := Callable()
	var st := _steuerung(key, teile, art, e["wert"], tx)
	oben.add_child(st["knoten"])
	lesen = st["setzen"]
	var einheit := String(tx.get("einheit", ""))
	if einheit != "":
		var el := Label.new()
		el.text = einheit
		el.add_theme_color_override("font_color", Color(0.6, 0.65, 0.7))
		oben.add_child(el)
	var std := Button.new()
	std.text = "Standard"
	std.focus_mode = Control.FOCUS_NONE
	std.tooltip_text = "Wert im Code (Rückfall)"
	std.pressed.connect(func(): _wert_neu(key, teile, standard.get(key, {}).get("standard"), lesen, true))
	oben.add_child(std)
	var zur := Button.new()
	zur.text = "↶"
	zur.focus_mode = Control.FOCUS_NONE
	zur.tooltip_text = "Zurück auf den Stand beim Öffnen"
	zur.pressed.connect(func(): _wert_neu(key, teile, _holen(basis, teile), lesen, true))
	oben.add_child(zur)
	z.add_child(oben)
	var sub := Label.new()
	sub.text = key
	sub.add_theme_font_size_override("font_size", 11)
	sub.add_theme_color_override("font_color", Color(0.5, 0.55, 0.6))
	z.add_child(sub)
	_zeilen[key] = {"name": name, "std": std, "zur": zur}
	_zeile_faerben(key, teile)
	return z

## Orange bei Abweichung vom Öffnungsstand, Knöpfe nur wenn sie etwas bewirken
func _zeile_faerben(key: String, teile: Array) -> void:
	if not _zeilen.has(key):
		return
	var z: Dictionary = _zeilen[key]
	var jetzt = _holen(daten, teile)
	var geaendert := not _gleich(jetzt, _holen(basis, teile))
	(z["name"] as Label).add_theme_color_override("font_color", ORANGE if geaendert else Color(0.92, 0.93, 0.95))
	var s: Dictionary = standard.get(key, {})
	_knopf_zeigen(z["zur"], geaendert)
	_knopf_zeigen(z["std"], s.has("standard") and not _gleich(jetzt, s["standard"]))

## Knopf unsichtbar statt weg: die Spalten bleiben an derselben Stelle
static func _knopf_zeigen(k: Button, an: bool) -> void:
	k.modulate = Color(1, 1, 1, 1.0 if an else 0.0)
	k.disabled = not an

## Steuerelement je Art: {"knoten": Control, "setzen": Callable(wert) (Anzeige nachführen)}
func _steuerung(key: String, teile: Array, art: String, wert: Variant, tx: Dictionary) -> Dictionary:
	var min_w := float(tx.get("min", -1000000.0))
	var max_w := float(tx.get("max", 1000000.0))
	var schritt := float(tx.get("schritt", 0.0))
	if wert is bool:
		var cb := CheckButton.new()
		cb.button_pressed = wert
		cb.focus_mode = Control.FOCUS_NONE
		cb.toggled.connect(func(an): _wert_neu(key, teile, an, Callable(), false))
		return {"knoten": cb, "setzen": func(v): cb.set_pressed_no_signal(bool(v))}
	if wert is float or wert is int:
		var sp := SpinBox.new()
		var ganz := art == "ganz"
		sp.min_value = min_w
		sp.max_value = max_w
		sp.step = 1.0 if ganz else (schritt if schritt > 0.0 else (0.001 if absf(float(wert)) < 1.0 and not is_zero_approx(float(wert)) else 0.1))
		sp.allow_greater = false
		sp.allow_lesser = false
		sp.custom_minimum_size.x = 130
		sp.value = float(wert)
		sp.value_changed.connect(func(x): _wert_neu(key, teile, int(x) if ganz else snappedf(x, 0.000001), Callable(), false))
		return {"knoten": sp, "setzen": func(v): sp.set_value_no_signal(float(v))}
	if wert is String:
		var farbe := (wert as String).begins_with("#") and (wert as String).length() == 7
		if farbe:
			var cp := ColorPickerButton.new()
			cp.custom_minimum_size = Vector2(110, 30)
			cp.edit_alpha = false
			cp.color = Color(wert)
			cp.color_changed.connect(func(c): _wert_neu(key, teile, "#" + c.to_html(false), Callable(), false))
			return {"knoten": cp, "setzen": func(v): cp.color = Color(String(v))}
		var le := LineEdit.new()
		le.text = wert
		le.custom_minimum_size.x = 300
		le.text_submitted.connect(func(x): _wert_neu(key, teile, x, Callable(), false))
		le.focus_exited.connect(func(): _wert_neu(key, teile, le.text, Callable(), false))
		return {"knoten": le, "setzen": func(v): le.text = String(v)}
	if wert is Array and not (wert as Array).is_empty() and (wert as Array).all(func(x): return x is float or x is int):
		var hb := HBoxContainer.new()
		var felder: Array = []
		for i in (wert as Array).size():
			var sp := SpinBox.new()
			sp.min_value = min_w
			sp.max_value = max_w
			sp.step = schritt if schritt > 0.0 else 0.1
			sp.custom_minimum_size.x = 100
			sp.value = float(wert[i])
			sp.allow_greater = false
			sp.allow_lesser = false
			felder.append(sp)
			hb.add_child(sp)
		var lesen_alle := func():
			var arr: Array = []
			for f in felder:
				arr.append(snappedf((f as SpinBox).value, 0.000001))
			return arr
		for f in felder:
			(f as SpinBox).value_changed.connect(func(_x): _wert_neu(key, teile, lesen_alle.call(), Callable(), false))
		return {"knoten": hb, "setzen": func(v):
			for i in felder.size():
				if i < (v as Array).size():
					(felder[i] as SpinBox).set_value_no_signal(float(v[i]))}
	# Listen von Texten, Tabellen und alles andere: als Text (JSON) – geprüft beim Verlassen des Feldes
	var te := TextEdit.new()
	te.custom_minimum_size = Vector2(420, 90 if not (wert is Dictionary and not (wert as Dictionary).is_empty()) else 150)
	te.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	te.text = JSON.stringify(wert, "  ") if (wert is Dictionary or wert is Array) else str(wert)
	te.focus_exited.connect(func():
		var neu = JSON.parse_string(te.text)
		if neu == null and te.text.strip_edges() != "null":
			_status.text = "„%s“: das ist kein gültiges JSON – nichts geändert." % key
			_status.add_theme_color_override("font_color", Color(1, 0.5, 0.4))
			return
		if typeof(neu) != typeof(wert) and not (wert is Array and neu is Array):
			_status.text = "„%s“: falsche Art (erwartet %s) – nichts geändert." % [key, "Tabelle {…}" if wert is Dictionary else "Liste […]"]
			_status.add_theme_color_override("font_color", Color(1, 0.5, 0.4))
			return
		_wert_neu(key, teile, neu, Callable(), false))
	return {"knoten": te, "setzen": func(v): te.text = JSON.stringify(v, "  ") if (v is Dictionary or v is Array) else str(v)}

## Wert übernehmen (Prüfung, in die Datei schreiben, Anzeige nachführen). `anzeigen`: das Steuerelement mitziehen (Standard, zurück).
func _wert_neu(key: String, teile: Array, v: Variant, lesen: Callable, anzeigen: bool) -> void:
	if v == null:
		return
	var alt = _holen(daten, teile)
	# Schutz: Farben nur als #rrggbb, Listen behalten ihre Länge
	if alt is String and (alt as String).begins_with("#") and (alt as String).length() == 7:
		if not (v is String and RegEx.create_from_string("^#[0-9a-fA-F]{6}$").search(v) != null):
			_status.text = "„%s“: Farbe bitte als #rrggbb." % key
			return
	if alt is Array and v is Array and not (alt as Array).is_empty() and (alt as Array).all(func(x): return x is float or x is int) and (alt as Array).size() != (v as Array).size():
		_status.text = "„%s“: die Liste behält ihre Länge (%d Zahlen)." % [key, (alt as Array).size()]
		return
	if _gleich(alt, v):
		return
	_setzen(teile, v)
	if anzeigen and lesen.is_valid():
		lesen.call(v)
	_speichern()
	_zeile_faerben(key, teile)
	_liste_fuellen_still()
	_status.add_theme_color_override("font_color", Color(0.8, 0.9, 0.7))
	_status.text = "Geändert: %s. Zum Übernehmen im Spiel: Veröffentlichen." % key

func _liste_fuellen_still() -> void:
	if _liste == null:
		return
	for i in _gruppen.size():
		var n := _geaendert_in(_gruppen[i])
		_liste.set_item_text(i, ("● " if n > 0 else "") + _gruppenname(_gruppen[i]))
		_liste.set_item_custom_fg_color(i, ORANGE if n > 0 else Color(1, 1, 1))

func _speichern() -> void:
	w.quelle.schreiben(PFAD, _text_neu(_basis_text), "Einstellungen")
	w.ui.titel_aktualisieren()

## Zahl wie in der Datei: war sie „60.0“ geschrieben, bleibt eine ganze Zahl „75.0“
static func _zahl(v: float, mit_punkt: bool) -> String:
	var t := String.num(v, 6)
	if "." in t:
		while t.ends_with("0") and not t.ends_with(".0"):
			t = t.substr(0, t.length() - 1)
		if t.ends_with(".0") and not mit_punkt:
			t = t.substr(0, t.length() - 2)
		return t
	return t + (".0" if mit_punkt else "")

static func _inline(v: Variant, mit_punkt: bool) -> String:
	if v is float or v is int:
		return _zahl(float(v), mit_punkt)
	if v is Array:
		var t: PackedStringArray = []
		for x in v:
			t.append(_inline(x, mit_punkt))
		return "[" + ", ".join(t) + "]"
	if v is Dictionary:
		return JSON.stringify(v)
	return JSON.stringify(v)

## Die Datei wie sie war, nur die geänderten Werte ersetzt (Zeile für Zeile: Einrückung, Listen in einer Zeile und „60.0“ bleiben, der PR zeigt nur die Änderung)
func _text_neu(alt: String) -> String:
	var zeilen := alt.split("\n")
	var aus: PackedStringArray = []
	var pfad: Array = []
	var rx := RegEx.create_from_string("^( *)\"([^\"]+)\": ?(.*)$")
	var i := 0
	while i < zeilen.size():
		var z := zeilen[i]
		var m := rx.search(z)
		if m == null:
			aus.append(z)
			i += 1
			continue
		var tiefe := m.get_string(1).length()
		pfad.resize(maxi(tiefe - 1, 0))
		pfad.append(m.get_string(2))
		var rest := m.get_string(3)
		var komma := "," if rest.ends_with(",") else ""
		var sans := rest.trim_suffix(",")
		var key := ".".join(PackedStringArray(pfad))
		var block_ende := i
		var original_text := sans
		if sans == "[" or (sans == "{" and ALS_TEXT.has(key)):
			var j := i + 1
			while j < zeilen.size() and not (zeilen[j].strip_edges().trim_suffix(",") in ["]", "}"] and zeilen[j].length() - zeilen[j].strip_edges(true, false).length() == tiefe):
				j += 1
			block_ende = j
			var teile: PackedStringArray = []
			for k in range(i, j + 1):
				teile.append(zeilen[k])
			original_text = "\n".join(teile).substr(zeilen[i].find(":") + 1).strip_edges().trim_suffix(",")
		elif sans == "{":
			aus.append(z)   # Gruppe: weiter nach innen
			i += 1
			continue
		var orig = JSON.parse_string(original_text)
		var jetzt = _holen(daten, pfad)
		if jetzt == null or _gleich(orig, jetzt):
			for k in range(i, block_ende + 1):
				aus.append(zeilen[k])
		else:
			var mit_punkt := original_text.contains(".0")
			var wert_text: String
			if block_ende == i and not (jetzt is Dictionary and not (jetzt as Dictionary).is_empty()):
				wert_text = _inline(jetzt, mit_punkt)
			elif jetzt is Array and (jetzt as Array).all(func(x): return x is float or x is int):
				var el: PackedStringArray = []
				for x in jetzt:
					el.append(" ".repeat(tiefe + 1) + _zahl(float(x), mit_punkt))
				wert_text = "[\n" + ",\n".join(el) + "\n" + " ".repeat(tiefe) + "]"
			else:
				wert_text = Quelle_python(jetzt, tiefe)
			aus.append(m.get_string(1) + "\"" + m.get_string(2) + "\": " + wert_text + komma)
		i = block_ende + 1
	return "\n".join(aus)

static func Quelle_python(v: Variant, tiefe: int) -> String:
	return preload("res://werkstatt/quelle.gd").python_json(v, 1, tiefe)

func _alles_zurueck() -> void:
	daten = basis.duplicate(true)
	_speichern()
	_aufbauen()
	_status.text = "Alles auf den Stand beim Öffnen zurückgesetzt."
