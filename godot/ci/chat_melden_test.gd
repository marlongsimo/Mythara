extends Node
## Test (godot --headless --path godot res://ci/chat_melden_test.tscn): Melden/Blockieren an einer Chatzeile (hud/chat.gd).
## Lang drücken auf die Zeile eines anderen Spielers öffnet „Melden“ + „Blockieren“; eigene Zeilen und System-Nachrichten nicht;
## das Loslassen danach öffnet nicht noch die Spielerkarte; „Melden“ zeigt die sieben Gründe.
## Mit FOTO=<datei.png> (und xvfb, ohne --headless) wird zusätzlich ein Bild des offenen Menüs gespeichert; SPRACHE=en für Englisch.

var _fehler := 0

func _pruef(ok: bool, was: String) -> void:
	print(("OK    " if ok else "FEHLER ") + was)
	if not ok:
		_fehler += 1

func _ready() -> void:
	call_deferred("_los")

func _los() -> void:
	var root := get_tree().root
	await get_tree().process_frame
	root.size = Vector2i(1266, 585)
	root.content_scale_size = Vector2i(1266, 585)
	root.content_scale_mode = Window.CONTENT_SCALE_MODE_CANVAS_ITEMS
	var sz = root.get_node("/root/Spielzustand")
	root.get_node("/root/Einstellungen").sprache = OS.get_environment("SPRACHE") if OS.get_environment("SPRACHE") != "" else "de"
	load("res://hud/test/testdaten.gd").fuellen(root, "hud")
	sz.konto = {"id": "k1", "email": "", "name": "Torvald"}
	root.get_node("/root/Konto")._sitzung = {"anonym": false, "access_token": "test", "laeuft_ab": 9.0e9}
	sz.chat_hinzufuegen({"von": "Torvald", "text": "Bin gleich da.", "zeit": 0, "kanal": "oeffentlich"})
	sz.chat_hinzufuegen({"von": "Grimbold", "text": "Verkaufe Eisenerz, billig!", "zeit": 0, "kanal": "oeffentlich"})
	var hud = load("res://hud/hud.tscn").instantiate()
	root.add_child(hud)
	for i in 3: await get_tree().process_frame
	var chat: ChatBox = hud._chatbox
	chat.offen = true
	chat._bauen()
	for i in 4: await get_tree().process_frame
	var liste: RichTextLabel = chat._liste
	var sb := liste.get_theme_stylebox("normal")
	var oben := sb.get_margin(SIDE_TOP) if sb else 0.0
	var stellen := {}
	for i in chat._zeilen.size():
		var y: float = liste.get_paragraph_offset(i) + oben + 4.0 - liste.get_v_scroll_bar().value
		var z = chat._zeilen[i]
		var wer: String = "system" if z == null else String(z.get("von", ""))
		if y > 0.0 and y < liste.size.y:
			stellen[wer] = Vector2(40.0, y)
	_pruef(stellen.has("Grimbold") and stellen.has("Torvald") and stellen.has("system"), "Zeilen sichtbar: %s" % str(stellen.keys()))
	if stellen.has("system"):
		_pruef(chat.zeile_bei(stellen["system"]).is_empty(), "System-Nachricht: kein Menü")
	if stellen.has("Torvald"):
		_pruef(chat.zeile_bei(stellen["Torvald"]).is_empty(), "eigene Zeile: kein Menü")
	if stellen.has("Grimbold"):
		_pruef(String(chat.zeile_bei(stellen["Grimbold"]).get("von", "")) == "Grimbold", "fremde Zeile erkannt")
		# lang drücken: Menü nach LANG_MS
		var runter := InputEventMouseButton.new()
		runter.button_index = MOUSE_BUTTON_LEFT
		runter.pressed = true
		runter.position = stellen["Grimbold"]
		chat._liste_eingabe(runter)
		await get_tree().create_timer(0.2).timeout
		_pruef(hud._ueber == null or not is_instance_valid(hud._ueber), "kurz gedrückt: noch kein Menü")
		await get_tree().create_timer(0.4).timeout
		var m = hud._ueber
		_pruef(m != null and is_instance_valid(m), "lang gedrückt: Menü offen")
		if m != null and is_instance_valid(m):
			var akt: Array = m.daten["gruppen"][0]["aktionen"]
			var texte: Array = akt.map(func(a): return String(a["text"]))
			_pruef(texte.size() == 2 and texte[0] == Tx.t("Melden") and texte[1] == Tx.t("Blockieren"), "Menü: %s" % str(texte))
			if OS.get_environment("FOTO") == "":
				var karte := [false]
				chat.name_angetippt.connect(func(_n): karte[0] = true)
				var hoch := runter.duplicate()
				hoch.pressed = false
				chat._liste_eingabe(hoch)
				chat._meta("name:Grimbold")
				_pruef(not karte[0], "Loslassen nach langem Druck öffnet keine Spielerkarte")
				chat._meta("name:Grimbold")
				_pruef(karte[0], "kurzer Tipp auf den Namen öffnet die Spielerkarte wieder")
				# zweiter Schritt: Gründe
				chat._melden_gruende("Grimbold", chat.zeile_bei(stellen["Grimbold"]))
				for i in 3: await get_tree().process_frame
				var m2 = hud._ueber
				_pruef(m2 != null and is_instance_valid(m2) and m2.daten["gruppen"][0]["aktionen"].size() == 7, "Melden: sieben Gründe")
				var kontext: Dictionary = root.get_node("/root/Netz")._melde_kontext("Grimbold", "Spam oder Werbung", [], chat.zeile_bei(stellen["Grimbold"]))
				_pruef(String(kontext.get("zeile", {}).get("text", "")) == "Verkaufe Eisenerz, billig!", "gemeldete Zeile geht mit")
		# Rechtsklick öffnet sofort
		if OS.get_environment("FOTO") == "":
			hud._ueber.queue_free()
			hud._ueber = null
			var rechts := InputEventMouseButton.new()
			rechts.button_index = MOUSE_BUTTON_RIGHT
			rechts.pressed = true
			rechts.position = stellen["Grimbold"]
			chat._liste_eingabe(rechts)
			_pruef(hud._ueber != null and is_instance_valid(hud._ueber), "Rechtsklick: Menü offen")
	if OS.get_environment("FOTO") != "":
		await get_tree().create_timer(0.5).timeout
		await get_tree().process_frame
		root.get_texture().get_image().save_png(OS.get_environment("FOTO"))
		print("gespeichert ", OS.get_environment("FOTO"))
	print("CHAT_MELDEN: ", "ok" if _fehler == 0 else "FEHLER")
	get_tree().quit(_fehler)
