class_name ChatBox
extends Control
## Chat oben links im Theme-Look (Original welt.ts chatAnzeigen/zeichnen, index.html .ez-chat body.leder; Maße am Handy gemessen, Bildpunkte = 3 × CSS-Punkt).
## Reiter Alle/Öffentlich/Gruppe/System filtern; ▾ klappt auf und zu (auf dem Handy standardmäßig zu); Kanalwahl Öffentlich/Gruppe (bzw. „→ Name“ beim Flüstern),
## Eingabe bis 160 Zeichen mit Enter oder ➤; Nachrichten „[HH:MM] Name: Text“ (letzte 60), Namen antippen = Spielerkarte; Handelsanfragen als blaue Zeile.
## Enter (ohne Eingabefokus) klappt den Chat auf und fokussiert die Eingabe. Nur Theme (hud/riftmere.tres). Liest Spielzustand.chat. Besitzer: HUD.
signal handel_annehmen(von: String)
signal name_angetippt(name: String)
const C := 3.0
const PAD := 36.0               ## 12 CSS-Punkte Rand im Rahmenbild
static var KASTEN := Vector2(Werte.zahl("fenster.chat.kasten_x", 284.0), Werte.zahl("fenster.chat.kasten_y", 106.0))    ## offener Kasten in CSS-Punkten (zu: 18,3 hoch)
const NAMEN := {"alle": "Alle", "oeffentlich": "Öffentlich", "gruppe": "Gruppe", "system": "System"}
var offen := false              ## Handy: standardmäßig eingeklappt
var kanal := "alle"
var anfragen: Array = []        ## offene Handelsanfragen [{von, bis}] (vom HUD gesetzt)
var _liste: RichTextLabel
var _eingabe: LineEdit
var _wahl: OptionButton
var _fluester := ""
## Melden/Blockieren an einer Chatzeile (Auftrag des Nutzers 16.12., Apple): lang drücken (ab LANG_MS) oder Rechtsklick auf die Zeile eines anderen Spielers
static var LANG_MS := Werte.ganz("fenster.chat.lang_ms", 450)
static var LANG_WEG := Werte.zahl("fenster.chat.lang_weg", 18.0)           ## so weit darf der Finger wandern, sonst ist es Schieben
var _zeilen: Array = []          ## je Absatz der Liste die Chatzeile (Dictionary) oder null (System, Handel, leer)
var _runter_zeit := 0
var _runter_pos := Vector2.ZERO
var _lang_offen := false         ## Menü per langem Druck geöffnet: das folgende Loslassen öffnet nicht noch die Spielerkarte
var _menue_p := Vector2.ZERO     ## Stelle der Zeile in HUD-Einheiten (dort öffnet das Menü)

func _ready() -> void:
	theme = Riftmere.theme()
	scale = Vector2(Riftmere.PX, Riftmere.PX)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	offen = OS.get_environment("CHAT_OFFEN") == "1"      # Testhilfe für Bildschirmfotos
	if Spielzustand.has_signal("chat_neu"):
		Spielzustand.chat_neu.connect(func(_z): neu_zeichnen())
	_bauen()

## Größe in HUD-Einheiten (für die Platzierung der Tätigkeitsanzeige u. Ä.)
func hud_groesse() -> Vector2:
	return Vector2(308.0, 130.03 if offen else 42.25) * C * Riftmere.PX

func _bauen() -> void:
	for k in get_children():
		remove_child(k)
		k.queue_free()
	size = Vector2(308.0, 130.03 if offen else 42.25) * C     # Rahmenbild des Originals (Kasten sitzt bei 7,1 / 7,1)
	var rahmen := Panel.new()
	rahmen.theme_type_variation = "ChatRahmen" if offen else "ChatRahmenZu"
	rahmen.size = size
	rahmen.mouse_filter = Control.MOUSE_FILTER_STOP
	add_child(rahmen)
	var o := Vector2(7.1, 7.1) * C            # Ursprung des Kastens im Rahmenbild
	# Reiter: y 1,0, Höhe 16,3; x 1,0 / 65,5 / 129,9 / 194,4 (Breite 61,6); Klappknopf x 258,9 (24,1)
	var i := 0
	for k in NAMEN:
		var b := Button.new()
		b.theme_type_variation = "ReiterAn" if k == kanal else "Reiter"
		b.text = Tx.t(NAMEN[k])
		b.focus_mode = Control.FOCUS_NONE
		var r := Rect2(o + Vector2(1.0 + i * 64.45, 1.0) * C, Vector2(61.6, 16.3) * C).grow(9.0)
		b.position = r.position
		b.size = r.size
		var kk: String = k
		b.pressed.connect(func(): kanal = kk; _bauen())
		add_child(b)
		i += 1
	var kl := Button.new()
	kl.theme_type_variation = "ReiterKlapp"
	kl.text = "▴" if offen else "▾"
	kl.focus_mode = Control.FOCUS_NONE
	var rk := Rect2(o + Vector2(258.9, 1.0) * C, Vector2(24.1, 16.3) * C).grow(9.0)
	kl.position = rk.position
	kl.size = rk.size
	kl.pressed.connect(func(): offen = not offen; _bauen())
	add_child(kl)
	_liste = null
	_eingabe = null
	if not offen:
		return
	# Liste (x 1,0 / y 17,2 / 282 × 59,6) – Rand 3 px im Bild, Text beginnt 8,1 / 6,7 darin
	var lb := Panel.new()
	lb.theme_type_variation = "ChatListe"
	var rl := Rect2(o + Vector2(1.0, 17.2) * C, Vector2(282.0, 59.6) * C).grow(9.0)
	lb.position = rl.position
	lb.size = rl.size
	lb.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(lb)
	_liste = RichTextLabel.new()
	_liste.theme_type_variation = "ChatText"
	_liste.bbcode_enabled = true
	_liste.scroll_following = true
	_liste.position = o + Vector2(9.1, 19.2) * C
	_liste.size = Vector2(266.0, 55.6) * C
	_liste.meta_underlined = false
	_liste.meta_clicked.connect(_meta)
	_liste.gui_input.connect(_liste_eingabe)
	add_child(_liste)
	# Eingabezeile: Kanalwahl (x 1,0 / 59,3), Eingabe (x 64,6 / 192,5), Senden (x 261,3 / 21,7); y 81,1, Höhe 23,9
	_wahl = OptionButton.new()
	_wahl.theme_type_variation = "EingabeSelect"
	var rw := Rect2(o + Vector2(1.0, 81.1) * C, Vector2(59.3, 23.9) * C).grow(9.0)
	_wahl.position = rw.position
	_wahl.size = rw.size
	_wahl.focus_mode = Control.FOCUS_NONE
	_wahl.flat = false
	_wahl.add_item(Tx.t("Öffentlich"), 0)
	_wahl.add_item(Tx.t("Gruppe"), 1)
	if _fluester != "":
		_wahl.add_item("→ " + _fluester, 2)
		_wahl.select(2)
	if _fluester == "" and String(Netz.get("chat_kanal")) == "gruppe":
		_wahl.select(1)
	_wahl.item_selected.connect(func(i: int):    # Kanal für die nächsten Nachrichten (Netz.chat_senden ohne Kanal nutzt Netz.chat_kanal)
		if i < 2 and Netz.has_method("chat_kanal_setzen"):
			Netz.call("chat_kanal_setzen", "gruppe" if i == 1 else "oeffentlich"))
	add_child(_wahl)
	var chev := Control.new()
	chev.position = rw.position + Vector2(rw.size.x - 40.0, rw.size.y * 0.5 - 18.0)
	chev.size = Vector2(26, 36)
	chev.mouse_filter = Control.MOUSE_FILTER_IGNORE
	chev.draw.connect(func():
		chev.draw_polyline(PackedVector2Array([Vector2(3, 12), Vector2(13, 3), Vector2(23, 12)]), Color("f3e1b8"), 4.0, true)
		chev.draw_polyline(PackedVector2Array([Vector2(3, 24), Vector2(13, 33), Vector2(23, 24)]), Color("f3e1b8"), 4.0, true))
	add_child(chev)
	_eingabe = LineEdit.new()
	_eingabe.theme_type_variation = "Eingabe"
	_eingabe.placeholder_text = Tx.t("Nachricht eingeben …")
	_eingabe.max_length = 160
	var re := Rect2(o + Vector2(64.6, 81.1) * C, Vector2(192.5, 23.9) * C).grow(9.0)
	_eingabe.position = re.position
	_eingabe.size = re.size
	_eingabe.text_submitted.connect(_senden)
	add_child(_eingabe)
	var sd := Button.new()
	sd.theme_type_variation = "EingabeKnopf"
	sd.text = "➤"
	sd.focus_mode = Control.FOCUS_NONE
	var rs := Rect2(o + Vector2(261.3, 81.1) * C, Vector2(21.7, 23.9) * C).grow(9.0)
	sd.position = rs.position
	sd.size = rs.size
	sd.pressed.connect(func(): _senden(_eingabe.text))
	add_child(sd)
	neu_zeichnen()

func neu_zeichnen() -> void:
	if _liste == null:
		return
	_liste.clear()
	_zeilen.clear()
	var n := 0
	var alle: Array = Spielzustand.chat
	var zeigen: Array = []
	for z in alle:
		var k := String(z.get("kanal", "oeffentlich"))
		if k == "welt":
			k = "oeffentlich"
		if kanal == "alle" or k == kanal:
			zeigen.append(z)
	for z in zeigen.slice(maxi(0, zeigen.size() - 60)):
		n += 1
		var zeit := ""
		if z.get("zeit") != null:
			var d := Time.get_datetime_dict_from_unix_time(int(float(z["zeit"]) / 1000.0))
			zeit = "[%02d:%02d] " % [d.hour, d.minute]
		var von := String(z.get("von", ""))
		var text := _esc(Tx.wahl(String(z.get("text", ""))) if String(z.get("kanal", "")) == "system" else String(z.get("text", "")))
		if String(z.get("kanal", "")) == "system":
			_liste.append_text("[i]%s%s[/i]\n" % [zeit, text])
			_zeilen.append(null)
		elif String(z.get("kanal", "")) == "markt":   # Handelskontor: Handel geschlossen (server/src/markt.ts, Kanal „markt“)
			_liste.append_text("%s[color=#ffd36a]◆ %s[/color]\n" % [zeit, text])
			_zeilen.append(null)
		elif von != "":
			_liste.append_text("%s[b][url=name:%s]%s[/url]:[/b] %s\n" % [zeit, von, _esc(von), text])
			_zeilen.append(z)
		else:
			_liste.append_text("%s%s\n" % [zeit, text])
			_zeilen.append(null)
	if kanal == "alle" or kanal == "oeffentlich":
		for a in anfragen:
			n += 1
			_zeilen.append(null)
			_liste.append_text("[url=handel:%s][color=#8fe3ff][b]%s[/b][/color][/url]\n" % [a["von"], _esc(Tx.t("{1} möchte mit dir handeln – anklicken zum Annehmen.", [a["von"]]))])
	if n == 0:
		_liste.append_text(Tx.t("Noch keine Nachrichten."))
	_ans_ende.call_deferred()

## Immer bei der neuesten Nachricht stehen (Original: liste.scrollTop = liste.scrollHeight nach jedem Zeichnen)
func _ans_ende() -> void:
	if _liste == null or not is_instance_valid(_liste):
		return
	await get_tree().process_frame
	if _liste and is_instance_valid(_liste):
		_liste.scroll_to_line(maxi(0, _liste.get_line_count() - 1))
		var bar := _liste.get_v_scroll_bar()
		bar.value = bar.max_value

static func _esc(t: String) -> String:
	return t.replace("[", "[lb]")

func _meta(m) -> void:
	if _lang_offen:
		_lang_offen = false
		return
	var s := String(m)
	if s.begins_with("handel:"):
		handel_annehmen.emit(s.substr(7))
	elif s.begins_with("name:"):
		name_angetippt.emit(s.substr(5))

## Langer Druck / Rechtsklick in der Liste → Menü für die Zeile darunter
func _liste_eingabe(e: InputEvent) -> void:
	if e is InputEventMouseButton:
		var mb := e as InputEventMouseButton
		if mb.button_index == MOUSE_BUTTON_RIGHT and mb.pressed:
			if zeilen_menue(mb.position):
				_liste.accept_event()
		elif mb.button_index == MOUSE_BUTTON_LEFT:
			if mb.pressed:
				_lang_offen = false
				_runter_zeit = Time.get_ticks_msec()
				_runter_pos = mb.position
				_lang_warten(_runter_zeit)
			else:
				_runter_zeit = 0
				if _lang_offen:
					_liste.accept_event()
	elif e is InputEventMouseMotion and _runter_zeit != 0 and (e as InputEventMouseMotion).position.distance_to(_runter_pos) > LANG_WEG:
		_runter_zeit = 0

func _lang_warten(start: int) -> void:
	await get_tree().create_timer(LANG_MS / 1000.0).timeout
	if _runter_zeit == start and _liste != null and is_instance_valid(_liste):
		_runter_zeit = 0
		_lang_offen = zeilen_menue(_runter_pos)

## Chatzeile an dieser Stelle der Liste (lokale Punkte von _liste) oder {} – nur Nachrichten anderer Spieler
func zeile_bei(pos: Vector2) -> Dictionary:
	if _liste == null:
		return {}
	var sb := _liste.get_theme_stylebox("normal")
	var y := pos.y - (sb.get_margin(SIDE_TOP) if sb else 0.0) + _liste.get_v_scroll_bar().value
	var treffer := -1
	for i in mini(_zeilen.size(), _liste.get_paragraph_count()):
		if _liste.get_paragraph_offset(i) <= y:
			treffer = i
		else:
			break
	if treffer < 0 or not (_zeilen[treffer] is Dictionary):
		return {}
	var z: Dictionary = _zeilen[treffer]
	var von := String(z.get("von", ""))
	var ich := String(Spielzustand.konto.get("name", "")) if Spielzustand.konto is Dictionary else ""
	if von == "" or von == ich or String(z.get("kanal", "")) == "system":
		return {}
	return z

## Menü „Melden“ / „Blockieren“ für die Zeile an pos öffnen. true = geöffnet.
func zeilen_menue(pos: Vector2) -> bool:
	var z := zeile_bei(pos)
	if z.is_empty():
		return false
	var hud := GhHilfe.hud_von(self)
	if hud == null:
		return false
	var name := String(z.get("von", ""))
	var karte: Dictionary = Netz.spieler_karte(name)
	var akt: Array = []
	if bool(karte.get("melden", false)):
		akt.append({"text": Tx.t("Melden"), "sym": "✉️", "tat": func(): _melden_gruende(name, z)})
	if not bool(karte.get("gast", true)):
		var blockiert := Netz.ist_blockiert(name)
		akt.append({"text": Tx.t("Blockierung aufheben") if blockiert else Tx.t("Blockieren"), "sym": "✋", "tat": func(): Netz.blockieren(name, not blockiert)})
	if akt.is_empty() and (name == "" or not Netz.kann("aktionen_alle")):
		return false
	_menue_p = (hud.get_global_transform_with_canvas().affine_inverse() * _liste.get_global_transform_with_canvas()) * pos
	var mp := _menue_p
	# Server-Einträge zum Spieler anhängen (Grundsatz 18.12., Merkmal aktionen_alle)
	FigurenMenue.ziel_anhaengen({"art": "spieler", "id": name, "name": name}, akt, func(a: Array):
		if not a.is_empty():
			hud.fenster_oeffnen("aktionsmenue", "aktionsmenue", {"x": mp.x, "y": mp.y, "gruppen": [{"kopf": name, "farbe": Color("ffffff"), "aktionen": a}]}))
	return true

## Zweiter Schritt: Grund wählen (dieselben Gründe wie die Spielerkarte); die gemeldete Zeile geht mit
func _melden_gruende(name: String, z: Dictionary) -> void:
	var hud := GhHilfe.hud_von(self)
	if hud == null:
		return
	var akt: Array = []
	for g in Netz.MELDE_GRUENDE:
		var grund: String = g
		akt.append({"text": Tx.t(grund), "sym": "⚠️", "tat": func(): Netz.spieler_melden(name, grund, "", true, Callable(), z)})
	hud.fenster_oeffnen.call_deferred("aktionsmenue", "aktionsmenue", {"x": _menue_p.x, "y": _menue_p.y, "gruppen": [{"kopf": Tx.t("%s melden – warum?") % name, "farbe": Color("ff8a6a"), "aktionen": akt}]})

func _senden(t: String) -> void:
	t = t.strip_edges()
	if t != "":
		Netz.chat_senden(t)
	if _eingabe:
		_eingabe.text = ""
		_eingabe.release_focus()

## Flüstern: nächste Nachricht geht nur an diesen Spieler (Original fluestern())
func fluestern(name: String) -> void:
	_fluester = name
	offen = true
	_bauen()
	if _eingabe:
		_eingabe.grab_focus()

func _input(e: InputEvent) -> void:
	if e is InputEventKey and e.pressed and (e as InputEventKey).keycode in [KEY_ENTER, KEY_KP_ENTER] and (_eingabe == null or not _eingabe.has_focus()):
		var fo := get_viewport().gui_get_focus_owner()
		if fo is LineEdit:
			return
		offen = true
		_bauen()
		if _eingabe:
			_eingabe.grab_focus()
		get_viewport().set_input_as_handled()
