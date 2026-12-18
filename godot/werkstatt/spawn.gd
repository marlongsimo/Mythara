extends Node
## Reiter „Spawn-Gebiete“ (Leitstelle 18.12.): die Regeln, nach denen die Gegnerplätze der Welt entstehen – Reichweite, Sperrradien je Ortsart, Stufenband je Land
## und Altgebiet, welche Gegnerarten in welchem Gelände vorkommen (auch je Land). Quelle: realtime/welt/gegnerplaetze_regeln.json (S&S #721, 2 Leerzeichen).
## Das Skript werkzeug/welt/gegnerplaetze.py liest die Regeln und schreibt welt/gegnerplaetze.json; nach dem Merge muss es laufen (Welt-Pipeline/Welt-Rolle).
## Schutzgeländer: Stufenband von ≤ bis, nur bekannte Gegnerarten (wenn die Liste vom Server da ist), Zahlen im Rahmen; Rückgängig über „↶“ bzw. git.

const Stil := preload("res://werkstatt/stil.gd")
const PFAD := "realtime/welt/gegnerplaetze_regeln.json"
const PYJSON := preload("res://werkstatt/quelle.gd")

var w
var regeln: Dictionary = {}             ## bearbeitet
var basis: Dictionary = {}              ## Stand beim Öffnen
var bekannte_arten: Array = []          ## Ids der Gegner (vom Server, wenn der Gegner-Reiter geladen hat) – leer = keine Prüfung
var _geladen := false
var _seite: PanelContainer
var _inhalt: VBoxContainer
var _status: Label
var _zeilen := {}                       ## Pfad (Text) → Label (für „geändert“)

func _init(werkstatt) -> void:
	w = werkstatt

# ───────────────────────── Modell ─────────────────────────

func laden() -> void:
	var t: String = w.quelle.text(PFAD)
	var d = JSON.parse_string(t) if t != "" else null
	regeln = d if d is Dictionary else {}
	var b = JSON.parse_string(t) if t != "" else null
	basis = b if b is Dictionary else {}
	_geladen = true

func vorhanden() -> bool:
	return not regeln.is_empty()

static func _holen(d: Variant, pfad: Array) -> Variant:
	var cur: Variant = d
	for p in pfad:
		if cur is Dictionary and (cur as Dictionary).has(p):
			cur = cur[p]
		elif cur is Array and int(p) >= 0 and int(p) < (cur as Array).size():
			cur = cur[int(p)]
		else:
			return null
	return cur

func wert(pfad: Array) -> Variant:
	return _holen(regeln, pfad)

func setzen(pfad: Array, v: Variant) -> void:
	var cur: Variant = regeln
	for i in pfad.size() - 1:
		cur = cur[pfad[i]] if cur is Dictionary else (cur as Array)[int(pfad[i])]
	if cur is Dictionary:
		cur[pfad[pfad.size() - 1]] = v
	else:
		(cur as Array)[int(pfad[pfad.size() - 1])] = v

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
	return a == b

func geaendert(pfad: Array) -> bool:
	return not _gleich(wert(pfad), _holen(basis, pfad))

func text() -> String:
	return PYJSON.python_json(regeln, 2, 0) + "\n"

func speichern() -> void:
	w.quelle.schreiben(PFAD, text(), "Spawn-Regeln")
	w.ui.titel_aktualisieren()

## Arten-Liste „a, b, c“ → ["a","b","c"] (Leerraum weg, Doppelte weg, Reihenfolge bleibt)
static func arten_aus_text(t: String) -> Array:
	var aus: Array = []
	for a in t.split(","):
		var s := (a as String).strip_edges()
		if s != "" and not aus.has(s):
			aus.append(s)
	return aus

## Unbekannte Arten einer Liste (leer, wenn keine Artenliste vorliegt)
func unbekannte(liste: Array) -> Array:
	var aus: Array = []
	if bekannte_arten.is_empty():
		return aus
	for a in liste:
		if not bekannte_arten.has(a):
			aus.append(a)
	return aus

## Fehlertext oder "": Stufenbänder von ≤ bis, Reichweite/Wegabstand > 0
func pruefen() -> String:
	for gruppe in ["land", "alt"]:
		for k in (regeln.get(gruppe, {}) as Dictionary):
			var b = regeln[gruppe][k]
			if not (b is Array) or b.size() != 2 or float(b[0]) > float(b[1]):
				return "Stufenband „%s“: von muss kleiner oder gleich bis sein." % k
	if float(regeln.get("reichweite", 1)) <= 0 or float(regeln.get("wegabstand", 1)) <= 0:
		return "Reichweite und Wegabstand müssen größer als 0 sein."
	for g in (regeln.get("wahl", {}) as Dictionary):
		if (regeln["wahl"][g] as Array).is_empty():
			return "Gelände „%s“ braucht mindestens eine Gegnerart." % g
	return ""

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

func sichtbar(an: bool) -> void:
	if _seite == null:
		return
	_seite.visible = an
	if an:
		if not _geladen:
			laden()
		if w.get("gegner") != null and not (w.gegner.werte as Dictionary).is_empty():
			bekannte_arten = (w.gegner.werte as Dictionary).keys()
		_aufbauen()

func _aufbauen() -> void:
	for k in _seite.get_children():
		k.queue_free()
	_zeilen.clear()
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", Stil.LUFT)
	_seite.add_child(v)
	var kopf := Stil.kopf("Spawn-Gebiete", "Wo welche Gegner stehen – die Regeln für die Gegnerplätze")
	kopf.add_child(Stil.knopf("Prüfen", _pruefen_zeigen, "", "Stufenbänder und Arten prüfen"))
	kopf.add_child(Stil.knopf("Alles zurücknehmen", _alles_zurueck))
	v.add_child(kopf)
	var rolle := ScrollContainer.new()
	rolle.size_flags_vertical = Control.SIZE_EXPAND_FILL
	rolle.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	v.add_child(rolle)
	_inhalt = VBoxContainer.new()
	_inhalt.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_inhalt.add_theme_constant_override("separation", Stil.LUFT)
	rolle.add_child(_inhalt)
	_status = Label.new()
	_status.theme_type_variation = "Leise"
	_status.autowrap_mode = TextServer.AUTOWRAP_WORD
	v.add_child(_status)
	if not vorhanden():
		_inhalt.add_child(Stil.karte("Noch keine Regeldatei", "realtime/welt/gegnerplaetze_regeln.json fehlt in deinem Stand – bitte „Aktualisieren“ (⟳) drücken oder warten, bis S&S #721 gemergt ist.")["karte"])
		return
	_status.text = "Nach dem Merge läuft werkzeug/welt/gegnerplaetze.py und schreibt die Gegnerplätze neu."
	# Allgemein
	var k1 := Stil.karte("Allgemein", "Wie weit Gegner um einen Ort herum entstehen und wie weit sie vom Weg entfernt bleiben")
	_inhalt.add_child(k1["karte"])
	_zahl_zeile(k1["inhalt"], "Reichweite", ["reichweite"], 1, 200, 1, "Felder")
	_zahl_zeile(k1["inhalt"], "Abstand zum Weg", ["wegabstand"], 1, 200, 1, "Felder")
	# Sperrradius je Ortsart
	var k2 := Stil.karte("Freier Radius um Orte", "Hier entstehen keine Gegner (je Ortsart)")
	_inhalt.add_child(k2["karte"])
	for k in (regeln.get("radius", {}) as Dictionary):
		_zahl_zeile(k2["inhalt"], String(k), ["radius", k], 0, 200, 1, "Felder")
	# Stufenbänder
	var k3 := Stil.karte("Stufenband je Land", "Gegnerstufen von … bis …")
	_inhalt.add_child(k3["karte"])
	for k in (regeln.get("land", {}) as Dictionary):
		_band_zeile(k3["inhalt"], String(k), ["land", k])
	var k4 := Stil.karte("Stufenband je Altgebiet (Waldmark-Umland)", "Gebiete der ersten Welt")
	_inhalt.add_child(k4["karte"])
	for k in (regeln.get("alt", {}) as Dictionary):
		_band_zeile(k4["inhalt"], String(k).capitalize(), ["alt", k])
	# Arten je Gelände
	var k5 := Stil.karte("Gegnerarten je Gelände", "Kandidaten (durch Komma getrennt); unbekannte Arten werden rot markiert")
	_inhalt.add_child(k5["karte"])
	for g in (regeln.get("wahl", {}) as Dictionary):
		_arten_zeile(k5["inhalt"], String(g).capitalize(), ["wahl", g])
	for land in (regeln.get("land_wahl", {}) as Dictionary):
		var kl := Stil.karte("Gegnerarten im Land: " + String(land), "Überschreibt die Kandidaten oben in diesem Land")
		_inhalt.add_child(kl["karte"])
		for g in (regeln["land_wahl"][land] as Dictionary):
			_arten_zeile(kl["inhalt"], String(g).capitalize(), ["land_wahl", land, g])
	var kinfo := Stil.karte("Weitere Regeln", "„vorhanden“, „neu“, „umbenannt“ und „gelaende“ (Geländezeichen) sind noch nicht in der Werkstatt bearbeitbar – bitte in der Datei oder über die Welt-Rolle.")
	_inhalt.add_child(kinfo["karte"])

func _name_label(text: String) -> Label:
	var l := Label.new()
	l.text = text
	l.custom_minimum_size.x = 210
	return l

func _faerben(pfad: Array) -> void:
	var key := ".".join(PackedStringArray(pfad.map(func(p): return str(p))))
	if _zeilen.has(key):
		(_zeilen[key] as Label).theme_type_variation = "Geaendert" if geaendert(pfad) else ""

func _reg(pfad: Array, l: Label) -> void:
	_zeilen[".".join(PackedStringArray(pfad.map(func(p): return str(p))))] = l
	_faerben(pfad)

func _spin(minv: float, maxv: float, schritt: float, v: float) -> SpinBox:
	var sp := SpinBox.new()
	sp.min_value = minv
	sp.max_value = maxv
	sp.step = schritt
	sp.allow_greater = false
	sp.allow_lesser = false
	sp.custom_minimum_size.x = 110
	sp.set_value_no_signal(v)
	return sp

func _zahl_zeile(c: VBoxContainer, titel: String, pfad: Array, minv: float, maxv: float, schritt: float, einheit: String) -> void:
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 12)
	var n := _name_label(titel)
	h.add_child(n)
	var sp := _spin(minv, maxv, schritt, float(wert(pfad)))
	sp.value_changed.connect(func(x):
		setzen(pfad, int(x) if schritt >= 1.0 else x)
		_faerben(pfad)
		speichern())
	h.add_child(sp)
	var e := Stil.leise(einheit, false)
	h.add_child(e)
	c.add_child(h)
	_reg(pfad, n)

func _band_zeile(c: VBoxContainer, titel: String, pfad: Array) -> void:
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 12)
	var n := _name_label(titel)
	h.add_child(n)
	var b: Array = wert(pfad)
	var von := _spin(1, 100, 1, float(b[0]))
	var bis := _spin(1, 100, 1, float(b[1]))
	var f := func(_x):
		setzen(pfad, [int(von.value), int(bis.value)])
		_faerben(pfad)
		speichern()
		_status.text = pruefen() if pruefen() != "" else "Gespeichert (offene Änderung)."
		_status.theme_type_variation = "Fehler" if pruefen() != "" else "Leise"
	von.value_changed.connect(f)
	bis.value_changed.connect(f)
	h.add_child(Stil.leise("von", false))
	h.add_child(von)
	h.add_child(Stil.leise("bis", false))
	h.add_child(bis)
	c.add_child(h)
	_reg(pfad, n)

func _arten_zeile(c: VBoxContainer, titel: String, pfad: Array) -> void:
	var z := VBoxContainer.new()
	z.add_theme_constant_override("separation", 3)
	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 12)
	var n := _name_label(titel)
	h.add_child(n)
	var le := LineEdit.new()
	le.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	le.text = ", ".join(PackedStringArray(wert(pfad)))
	h.add_child(le)
	z.add_child(h)
	var warn := Label.new()
	warn.theme_type_variation = "Fehler"
	warn.visible = false
	z.add_child(warn)
	var pruef := func():
		var arten := arten_aus_text(le.text)
		var u := unbekannte(arten)
		warn.visible = not u.is_empty()
		warn.text = "Unbekannte Art: %s" % ", ".join(PackedStringArray(u))
		return arten
	pruef.call()
	var fertig := func(_x = ""):
		var arten: Array = pruef.call()
		if arten.is_empty():
			_status.theme_type_variation = "Fehler"
			_status.text = "Gelände „%s“ braucht mindestens eine Gegnerart." % titel
			return
		setzen(pfad, arten)
		_faerben(pfad)
		speichern()
		_status.theme_type_variation = "Leise"
		_status.text = "Gespeichert (offene Änderung)."
	le.text_submitted.connect(fertig)
	le.focus_exited.connect(fertig)
	le.text_changed.connect(func(_x): pruef.call())
	c.add_child(z)
	_reg(pfad, n)

func _pruefen_zeigen() -> void:
	var f := pruefen()
	_status.theme_type_variation = "Fehler" if f != "" else "Leise"
	var teile: PackedStringArray = []
	for g in ["wahl"]:
		for k in (regeln.get(g, {}) as Dictionary):
			var u := unbekannte(regeln[g][k])
			if not u.is_empty():
				teile.append("%s: %s" % [k, ", ".join(PackedStringArray(u))])
	for land in (regeln.get("land_wahl", {}) as Dictionary):
		for k in regeln["land_wahl"][land]:
			var u := unbekannte(regeln["land_wahl"][land][k])
			if not u.is_empty():
				teile.append("%s/%s: %s" % [land, k, ", ".join(PackedStringArray(u))])
	_status.text = (f if f != "" else "Stufenbänder in Ordnung.") + ("\nUnbekannte Arten – " + "; ".join(teile) if not teile.is_empty() else ("" if bekannte_arten.is_empty() else "\nAlle Arten bekannt."))

func _alles_zurueck() -> void:
	regeln = basis.duplicate(true)
	speichern()
	_aufbauen()
	_status.text = "Alles auf den Stand beim Öffnen zurückgesetzt."
