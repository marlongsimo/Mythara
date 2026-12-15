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
const KASTEN := Vector2(284.0, 106.0)    ## offener Kasten in CSS-Punkten (zu: 18,3 hoch)
const NAMEN := {"alle": "Alle", "oeffentlich": "Öffentlich", "gruppe": "Gruppe", "system": "System"}
var offen := false              ## Handy: standardmäßig eingeklappt
var kanal := "alle"
var anfragen: Array = []        ## offene Handelsanfragen [{von, bis}] (vom HUD gesetzt)
var _liste: RichTextLabel
var _eingabe: LineEdit
var _wahl: OptionButton
var _fluester := ""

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
		elif von != "":
			_liste.append_text("%s[b][url=name:%s]%s[/url]:[/b] %s\n" % [zeit, von, _esc(von), text])
		else:
			_liste.append_text("%s%s\n" % [zeit, text])
	if kanal == "alle" or kanal == "oeffentlich":
		for a in anfragen:
			n += 1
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
	var s := String(m)
	if s.begins_with("handel:"):
		handel_annehmen.emit(s.substr(7))
	elif s.begins_with("name:"):
		name_angetippt.emit(s.substr(5))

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
