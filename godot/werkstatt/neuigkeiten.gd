extends Node
## Reiter „Neuigkeiten“ (Leitstelle 18.12., Wunsch des Nutzers): Einträge der Willkommensseite selbst schreiben – Titel, Datum (Standard heute), Bild
## (eingebaut oder eigenes), Aufhänger, Artikeltext, Reihenfolge (neueste oben), Vorschau wie auf der Willkommenseite, Bearbeiten und Löschen.
## Quelle: echtzeit/neuigkeiten.json (Web, Desktop und App lesen dieselbe Datei; Format und Hinweis bleiben, unbekannte Felder wie artikelbild bleiben erhalten).
## Eigene Bilder: als NAME – Datei img/echtzeit/start/<name>.webp, im Eintrag bild: "<name>" (wie kristall, rabe …; die eingefrorene Web-Seite versteht nur Namen).
## Veröffentlichen wie die Weltänderungen (PR über github.gd, auch das Bild); dann Welt live → riftmere.de.
## Optional: Englisch (titel_en, aufhaenger_en, artikel_en); leer = deutscher Text, nichts wird geschrieben.

const PFAD := "echtzeit/neuigkeiten.json"
const BILD_ORDNER := "img/echtzeit/start/"
const EINGEBAUT := ["kristall", "rabe", "lager", "burg", "insel", "stein"]   ## Bilder der Willkommensseite (res://hud/bilder/start_<name>.webp)
const MAX_KANTE := 1024
const ORANGE := Color(1.0, 0.75, 0.3)

var w
var daten: Dictionary = {}
var _basis_text := ""
var _geladen := false
var _sel := -1                   ## Index in daten["neuigkeiten"]
var _seite: PanelContainer
var _liste: ItemList
var _form: VBoxContainer
var _status: Label
var _t_titel: LineEdit
var _t_datum: LineEdit
var _t_bild: OptionButton
var _t_aufh: LineEdit
var _t_text: TextEdit
var _t_en_titel: LineEdit
var _t_en_aufh: LineEdit
var _t_en_text: TextEdit
var _vorschau: PanelContainer
var _vor_bild: TextureRect
var _vor_titel: Label
var _vor_aufh: Label
var _vor_datum: Label
var _laden_zeile := false        ## beim Befüllen des Formulars keine Änderung melden
var _dialog: FileDialog

func _init(werkstatt) -> void:
	w = werkstatt

# ───────────────────────── Daten ─────────────────────────

func _laden() -> void:
	if _geladen:
		return
	var t: String = w.quelle.text(PFAD)
	if t == "" and FileAccess.file_exists("res://hud/daten/neuigkeiten.json"):
		t = FileAccess.get_file_as_string("res://hud/daten/neuigkeiten.json")
	var d = JSON.parse_string(t)
	daten = d if (d is Dictionary and (d as Dictionary).get("neuigkeiten") is Array) else {"hinweis": "", "neuigkeiten": [], "nachrichten": []}
	_basis_text = t
	_geladen = true

func liste() -> Array:
	return daten["neuigkeiten"]

func _speichern() -> void:
	w.quelle.schreiben(PFAD, w.quelle.formatiert(daten, _basis_text), "Neuigkeiten")
	w.ui.titel_aktualisieren()

static func absaetze(text: String) -> Array:
	var aus: Array = []
	for a in text.replace("\r", "").split("\n\n"):
		var s := (a as String).strip_edges()
		if s != "":
			aus.append(s)
	return aus

static func datum_ok(s: String) -> bool:
	var rx := RegEx.create_from_string("^(\\d{4})-(\\d{2})-(\\d{2})$")
	var m := rx.search(s)
	if m == null:
		return false
	var mo := int(m.get_string(2))
	var tg := int(m.get_string(3))
	return mo >= 1 and mo <= 12 and tg >= 1 and tg <= 31

static func name_ok(s: String) -> bool:
	return RegEx.create_from_string("^[a-z0-9][a-z0-9-]{0,40}$").search(s) != null

## Fehlertext oder "" (Prüfung vor dem Veröffentlichen und im Test)
func pruefen_eintrag(n: Dictionary, alle: Array) -> String:
	if String(n.get("titel", "")).strip_edges() == "":
		return "Titel fehlt"
	if not datum_ok(String(n.get("datum", ""))):
		return "Datum bitte als JJJJ-MM-TT"
	var id := String(n.get("id", ""))
	var gleiche := 0
	for x in alle:
		if String(x.get("id", "")) == id:
			gleiche += 1
	if id == "" or gleiche > 1:
		return "Kennung doppelt oder leer"
	var b := String(n.get("bild", ""))
	if b != "" and not name_ok(b):
		return "Bildname nur a–z, 0–9 und Bindestrich"
	return ""

func neue_id(titel: String, datum: String) -> String:
	var basis := RegEx.create_from_string("[^a-z0-9]+").sub(titel.to_lower().replace("ä", "ae").replace("ö", "oe").replace("ü", "ue").replace("ß", "ss"), "-", true).trim_prefix("-").trim_suffix("-")
	basis = basis.substr(0, 24).trim_suffix("-")
	var id := "n-%s-%s" % [basis if basis != "" else "neu", datum.replace("-", "")]
	var n := 2
	var ids := {}
	for x in liste():
		ids[String(x.get("id", ""))] = true
	var probe := id
	while ids.has(probe):
		probe = "%s-%d" % [id, n]
		n += 1
	return probe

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

func _knopf(text: String, f: Callable, tipp := "") -> Button:
	var b := Button.new()
	b.text = text
	b.tooltip_text = tipp
	b.focus_mode = Control.FOCUS_NONE
	b.pressed.connect(f)
	return b

func _feld(beschriftung: String, steuer: Control, hoch := false) -> Control:
	var h := HBoxContainer.new()
	var l := Label.new()
	l.text = beschriftung
	l.custom_minimum_size.x = 110
	l.size_flags_vertical = Control.SIZE_SHRINK_BEGIN if hoch else Control.SIZE_FILL
	h.add_child(l)
	steuer.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	h.add_child(steuer)
	return h

func _aufbauen() -> void:
	for k in _seite.get_children():
		k.queue_free()
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 8)
	_seite.add_child(v)
	var kopf := HBoxContainer.new()
	var t := Label.new()
	t.text = "Neuigkeiten"
	t.add_theme_font_size_override("font_size", 20)
	kopf.add_child(t)
	var sp := Control.new()
	sp.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	kopf.add_child(sp)
	kopf.add_child(_knopf("＋ Neue Neuigkeit", _neu))
	kopf.add_child(_knopf("↑", func(): _verschieben(-1), "Nach oben (neuer)"))
	kopf.add_child(_knopf("↓", func(): _verschieben(1), "Nach unten (älter)"))
	kopf.add_child(_knopf("Löschen", _loeschen_fragen))
	kopf.add_child(_knopf("Artikel ansehen", _artikel_ansehen, "Vollbild-Ansicht wie auf der Willkommensseite"))
	v.add_child(kopf)
	var h := Label.new()
	h.text = "Neueste oben. Veröffentlichen schickt die Datei (und neue Bilder) als Vorschlag (PR); nach dem Merge erscheint es auf riftmere.de – Web, Desktop und App lesen dieselbe Datei."
	h.autowrap_mode = TextServer.AUTOWRAP_WORD
	h.add_theme_color_override("font_color", Color(0.75, 0.8, 0.86))
	v.add_child(h)
	var mitte := HSplitContainer.new()
	mitte.size_flags_vertical = Control.SIZE_EXPAND_FILL
	v.add_child(mitte)
	_liste = ItemList.new()
	_liste.custom_minimum_size.x = 340
	_liste.focus_mode = Control.FOCUS_NONE
	_liste.item_selected.connect(func(i): _waehlen(i))
	mitte.add_child(_liste)
	var rolle := ScrollContainer.new()
	rolle.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	rolle.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	mitte.add_child(rolle)
	_form = VBoxContainer.new()
	_form.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_form.add_theme_constant_override("separation", 8)
	rolle.add_child(_form)
	_formular_bauen()
	_status = Label.new()
	_status.add_theme_color_override("font_color", Color(0.8, 0.9, 0.7))
	v.add_child(_status)
	_liste_fuellen()
	_waehlen(0 if not liste().is_empty() else -1)

func _formular_bauen() -> void:
	_t_titel = LineEdit.new()
	_t_titel.placeholder_text = "Überschrift"
	_t_titel.text_changed.connect(func(_x): _uebernehmen())
	_form.add_child(_feld("Titel", _t_titel))
	_t_datum = LineEdit.new()
	_t_datum.placeholder_text = "JJJJ-MM-TT"
	_t_datum.custom_minimum_size.x = 140
	_t_datum.size_flags_horizontal = Control.SIZE_SHRINK_BEGIN
	_t_datum.text_changed.connect(func(_x): _uebernehmen())
	_form.add_child(_feld("Datum", _t_datum))
	var bild_zeile := HBoxContainer.new()
	_t_bild = OptionButton.new()
	_t_bild.focus_mode = Control.FOCUS_NONE
	_t_bild.item_selected.connect(func(_i): _uebernehmen())
	bild_zeile.add_child(_t_bild)
	bild_zeile.add_child(_knopf("Eigenes Bild …", _bild_waehlen, "Bild aussuchen (PNG, JPG, WebP); wird verkleinert und als WebP gespeichert"))
	_form.add_child(_feld("Bild", bild_zeile))
	_t_aufh = LineEdit.new()
	_t_aufh.placeholder_text = "Ein Satz, der in der Liste unter dem Titel steht"
	_t_aufh.text_changed.connect(func(_x): _uebernehmen())
	_form.add_child(_feld("Aufhänger", _t_aufh))
	_t_text = TextEdit.new()
	_t_text.custom_minimum_size.y = 220
	_t_text.wrap_mode = TextEdit.LINE_WRAPPING_BOUNDARY
	_t_text.placeholder_text = "Artikeltext. Eine Leerzeile trennt die Absätze."
	_t_text.text_changed.connect(_uebernehmen)
	_form.add_child(_feld("Artikel", _t_text, true))
	_form.add_child(HSeparator.new())
	var en := Label.new()
	en.text = "English (optional – leer = deutscher Text)"
	en.add_theme_color_override("font_color", Color(0.7, 0.76, 0.84))
	_form.add_child(en)
	_t_en_titel = LineEdit.new()
	_t_en_titel.text_changed.connect(func(_x): _uebernehmen())
	_form.add_child(_feld("Title", _t_en_titel))
	_t_en_aufh = LineEdit.new()
	_t_en_aufh.text_changed.connect(func(_x): _uebernehmen())
	_form.add_child(_feld("Teaser", _t_en_aufh))
	_t_en_text = TextEdit.new()
	_t_en_text.custom_minimum_size.y = 120
	_t_en_text.wrap_mode = TextEdit.LINE_WRAPPING_BOUNDARY
	_t_en_text.text_changed.connect(_uebernehmen)
	_form.add_child(_feld("Article", _t_en_text, true))
	_form.add_child(HSeparator.new())
	# Vorschau wie die Liste der Willkommensseite
	var vl := Label.new()
	vl.text = "Vorschau in der Liste"
	vl.add_theme_color_override("font_color", Color(0.7, 0.76, 0.84))
	_form.add_child(vl)
	_vorschau = PanelContainer.new()
	var vsb := StyleBoxFlat.new()
	vsb.bg_color = Color(0.17, 0.13, 0.09)
	vsb.border_color = Color(0.55, 0.43, 0.2)
	vsb.set_border_width_all(1)
	vsb.set_corner_radius_all(6)
	vsb.set_content_margin_all(10)
	_vorschau.add_theme_stylebox_override("panel", vsb)
	var vh := HBoxContainer.new()
	vh.add_theme_constant_override("separation", 12)
	_vor_bild = TextureRect.new()
	_vor_bild.custom_minimum_size = Vector2(168, 112)
	_vor_bild.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	_vor_bild.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	vh.add_child(_vor_bild)
	var vv := VBoxContainer.new()
	vv.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_vor_titel = Label.new()
	_vor_titel.add_theme_font_size_override("font_size", 17)
	_vor_titel.add_theme_color_override("font_color", Color(1.0, 0.85, 0.5))
	_vor_titel.autowrap_mode = TextServer.AUTOWRAP_WORD
	vv.add_child(_vor_titel)
	_vor_aufh = Label.new()
	_vor_aufh.autowrap_mode = TextServer.AUTOWRAP_WORD
	vv.add_child(_vor_aufh)
	_vor_datum = Label.new()
	_vor_datum.add_theme_color_override("font_color", Color(0.65, 0.6, 0.5))
	vv.add_child(_vor_datum)
	vh.add_child(vv)
	_vorschau.add_child(vh)
	_form.add_child(_vorschau)

func _liste_fuellen() -> void:
	_liste.clear()
	for n in liste():
		_liste.add_item("%s  %s" % [String(n.get("datum", "")), String(n.get("titel", ""))])
	if _sel >= 0 and _sel < _liste.item_count:
		_liste.select(_sel)

func _bild_namen(aktuell: String) -> Array:
	var namen: Array = EINGEBAUT.duplicate()
	var d := DirAccess.open(w.quelle.CACHE + BILD_ORDNER)   # eigene, schon geholte oder angelegte Bilder
	if d != null:
		for f in d.get_files():
			if f.ends_with(".webp") and not namen.has(f.get_basename()) and f.get_basename() not in ["hintergrund", "hintergrund-klein", "fahrplan", "emblem", "ranken"]:
				namen.append(f.get_basename())
	for n in liste():
		var b := String(n.get("bild", ""))
		if b != "" and not namen.has(b):
			namen.append(b)
	if aktuell != "" and not namen.has(aktuell):
		namen.append(aktuell)
	return namen

func _waehlen(i: int) -> void:
	_sel = i
	if i < 0 or i >= liste().size():
		_sel = -1
		_formular_leeren()
		return
	_liste.select(i)
	var n: Dictionary = liste()[i]
	_laden_zeile = true
	_t_titel.text = String(n.get("titel", ""))
	_t_datum.text = String(n.get("datum", ""))
	_t_aufh.text = String(n.get("aufhaenger", ""))
	var absaetze_de: Array = n.get("artikel", [])
	if absaetze_de.is_empty() and String(n.get("text", "")) != "":
		absaetze_de = [String(n["text"])]
	_t_text.text = "\n\n".join(PackedStringArray(absaetze_de))
	_t_en_titel.text = String(n.get("titel_en", ""))
	_t_en_aufh.text = String(n.get("aufhaenger_en", ""))
	_t_en_text.text = "\n\n".join(PackedStringArray(n.get("artikel_en", [])))
	_bild_liste_fuellen(String(n.get("bild", "")))
	_laden_zeile = false
	_vorschau_zeigen()

func _formular_leeren() -> void:
	_laden_zeile = true
	for x in [_t_titel, _t_datum, _t_aufh, _t_en_titel, _t_en_aufh]:
		(x as LineEdit).text = ""
	_t_text.text = ""
	_t_en_text.text = ""
	_laden_zeile = false
	_vor_titel.text = ""
	_vor_aufh.text = ""
	_vor_datum.text = ""

func _bild_liste_fuellen(aktuell: String) -> void:
	_t_bild.clear()
	var namen := _bild_namen(aktuell)
	for i in namen.size():
		_t_bild.add_item(String(namen[i]) + ("" if EINGEBAUT.has(namen[i]) else " (eigenes)"))
		_t_bild.set_item_metadata(i, String(namen[i]))
		if String(namen[i]) == (aktuell if aktuell != "" else "kristall"):
			_t_bild.select(i)

func _bild_name() -> String:
	var i := _t_bild.selected
	return String(_t_bild.get_item_metadata(i)) if i >= 0 else "kristall"

## Formular → Eintrag (nur die Felder dieses Reiters; unbekannte Felder bleiben)
func _uebernehmen() -> void:
	if _laden_zeile or _sel < 0 or _sel >= liste().size():
		return
	var n: Dictionary = liste()[_sel]
	n["titel"] = _t_titel.text
	n["datum"] = _t_datum.text
	n["bild"] = _bild_name()
	n["aufhaenger"] = _t_aufh.text
	var ab := absaetze(_t_text.text)
	n["text"] = String(ab[0]) if not ab.is_empty() else ""
	n["artikel"] = ab
	_en_setzen(n, "titel_en", _t_en_titel.text.strip_edges())
	_en_setzen(n, "aufhaenger_en", _t_en_aufh.text.strip_edges())
	var ab_en := absaetze(_t_en_text.text)
	if ab_en.is_empty():
		n.erase("artikel_en")
	else:
		n["artikel_en"] = ab_en
	var fehler := pruefen_eintrag(n, liste())
	_status.add_theme_color_override("font_color", Color(1.0, 0.55, 0.45) if fehler != "" else Color(0.8, 0.9, 0.7))
	_status.text = ("Noch nicht in Ordnung: " + fehler) if fehler != "" else "Gespeichert (offene Änderung). Zum Übernehmen: Veröffentlichen."
	if fehler == "":
		_speichern()
	_liste.set_item_text(_sel, "%s  %s" % [String(n.get("datum", "")), String(n.get("titel", ""))])
	_vorschau_zeigen()

static func _en_setzen(n: Dictionary, schluessel: String, text: String) -> void:
	if text == "":
		n.erase(schluessel)
	else:
		n[schluessel] = text

func _vorschau_zeigen() -> void:
	if _sel < 0 or _sel >= liste().size():
		return
	var n: Dictionary = liste()[_sel]
	_vor_titel.text = String(n.get("titel", ""))
	_vor_aufh.text = String(n.get("aufhaenger", "")) if String(n.get("aufhaenger", "")) != "" else String(n.get("text", "")).substr(0, 160)
	_vor_datum.text = _datum_lang(String(n.get("datum", "")))
	_vor_bild.texture = bild_textur(String(n.get("bild", "")))

static func _datum_lang(d: String) -> String:
	if not datum_ok(d):
		return d
	var t := d.split("-")
	var monate := ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"]
	return "%d. %s %s" % [int(t[2]), monate[int(t[1]) - 1], t[0]]

## Bild zu einem Namen: eingebaut (res://hud/bilder/start_<name>.webp), eigenes aus dem Zwischenspeicher, sonst Kristall
func bild_textur(name: String) -> Texture2D:
	var n := name if name != "" else "kristall"
	var p := "res://hud/bilder/start_%s.webp" % n
	if ResourceLoader.exists(p):
		return load(p)
	var roh: PackedByteArray = w.quelle.roh(BILD_ORDNER + n + ".webp")
	if not roh.is_empty():
		var img := Image.new()
		if img.load_webp_from_buffer(roh) == OK:
			return ImageTexture.create_from_image(img)
	return load("res://hud/bilder/start_kristall.webp")

# ───────────────────────── Aktionen ─────────────────────────

func _neu() -> void:
	var datum := Time.get_date_string_from_system()
	var n := {"id": neue_id("neu", datum), "datum": datum, "bild": "kristall", "titel": "Neue Neuigkeit", "aufhaenger": "", "text": "", "artikel": []}
	liste().insert(0, n)
	_sel = 0
	_liste_fuellen()
	_waehlen(0)
	if _t_titel.is_inside_tree():
		_t_titel.grab_focus()
		_t_titel.select_all()
	_uebernehmen()

func _verschieben(r: int) -> void:
	if _sel < 0:
		return
	var j := _sel + r
	if j < 0 or j >= liste().size():
		return
	var t = liste()[_sel]
	liste()[_sel] = liste()[j]
	liste()[j] = t
	_sel = j
	_speichern()
	_liste_fuellen()
	_status.text = "Reihenfolge geändert."

func _loeschen_fragen() -> void:
	if _sel < 0:
		return
	var dlg := ConfirmationDialog.new()
	dlg.title = "Löschen"
	dlg.dialog_text = "„%s“ wirklich löschen?\n(Rückgängig: nicht veröffentlichen bzw. über git.)" % String(liste()[_sel].get("titel", ""))
	dlg.ok_button_text = "Löschen"
	_seite.add_child(dlg)
	dlg.confirmed.connect(func():
		liste().remove_at(_sel)
		_sel = mini(_sel, liste().size() - 1)
		_speichern()
		_liste_fuellen()
		_waehlen(_sel)
		_status.text = "Gelöscht.")
	dlg.popup_centered()

func _artikel_ansehen() -> void:
	if _sel < 0:
		return
	var n: Dictionary = liste()[_sel]
	var dlg := AcceptDialog.new()
	dlg.title = "Artikel – Vorschau"
	dlg.ok_button_text = "Schließen"
	dlg.min_size = Vector2i(760, 620)
	var rolle := ScrollContainer.new()
	rolle.custom_minimum_size = Vector2(720, 540)
	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 10)
	v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	rolle.add_child(v)
	var kopf := HBoxContainer.new()
	var bild := TextureRect.new()
	bild.custom_minimum_size = Vector2(168, 140)
	bild.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	bild.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_COVERED
	bild.texture = bild_textur(String(n.get("bild", "")))
	kopf.add_child(bild)
	var tv := VBoxContainer.new()
	tv.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var t := Label.new()
	t.text = String(n.get("titel", ""))
	t.add_theme_font_size_override("font_size", 22)
	t.add_theme_color_override("font_color", Color(1.0, 0.85, 0.5))
	t.autowrap_mode = TextServer.AUTOWRAP_WORD
	tv.add_child(t)
	var d := Label.new()
	d.text = _datum_lang(String(n.get("datum", "")))
	tv.add_child(d)
	kopf.add_child(tv)
	v.add_child(kopf)
	var ab: Array = n.get("artikel", [])
	if ab.is_empty() and String(n.get("text", "")) != "":
		ab = [String(n["text"])]
	for a in ab:
		var l := Label.new()
		l.text = String(a)
		l.autowrap_mode = TextServer.AUTOWRAP_WORD
		l.add_theme_font_size_override("font_size", 16)
		v.add_child(l)
	dlg.add_child(rolle)
	_seite.add_child(dlg)
	dlg.popup_centered()

# ───────────────────────── Eigene Bilder ─────────────────────────

func _bild_waehlen() -> void:
	if _sel < 0:
		return
	if _dialog == null:
		_dialog = FileDialog.new()
		_dialog.access = FileDialog.ACCESS_FILESYSTEM
		_dialog.file_mode = FileDialog.FILE_MODE_OPEN_FILE
		_dialog.use_native_dialog = true
		_dialog.filters = PackedStringArray(["*.png, *.jpg, *.jpeg, *.webp ; Bilder"])
		_dialog.title = "Bild für die Neuigkeit"
		_dialog.file_selected.connect(bild_importieren)
		_seite.add_child(_dialog)
	_dialog.popup_centered_ratio(0.6)

## Datei → WebP (längste Kante höchstens MAX_KANTE) unter img/echtzeit/start/<name>.webp; liefert den Namen oder "" bei Fehler
func bild_importieren(datei: String) -> String:
	var img := Image.load_from_file(datei)
	if img == null or img.is_empty():
		_status.text = "Das Bild konnte nicht gelesen werden."
		return ""
	var gross := maxi(img.get_width(), img.get_height())
	if gross > MAX_KANTE:
		var f := float(MAX_KANTE) / float(gross)
		img.resize(maxi(1, int(img.get_width() * f)), maxi(1, int(img.get_height() * f)), Image.INTERPOLATE_LANCZOS)
	var name := RegEx.create_from_string("[^a-z0-9]+").sub(datei.get_file().get_basename().to_lower().replace("ä", "ae").replace("ö", "oe").replace("ü", "ue"), "-", true).trim_prefix("-").trim_suffix("-").substr(0, 30)
	if name == "" or EINGEBAUT.has(name) or name in ["hintergrund", "fahrplan", "emblem", "ranken", "stein"]:
		name = "bild-" + str(int(Time.get_unix_time_from_system()))
	var webp := img.save_webp_to_buffer(true, 0.85)
	if webp.is_empty():
		_status.text = "Das Bild konnte nicht als WebP gespeichert werden."
		return ""
	w.quelle.schreiben_roh(BILD_ORDNER + name + ".webp", webp, "Neuigkeiten-Bild " + name)
	w.ui.titel_aktualisieren()
	if _sel >= 0 and _sel < liste().size():
		_bild_liste_fuellen(name)
		_uebernehmen()
	_status.text = "Bild „%s“ gespeichert (%d KB). Wird mit veröffentlicht." % [name, webp.size() / 1024]
	return name
