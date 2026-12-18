extends Node
## Test (godot --headless --path godot res://ci/chat_blase_test.tscn): Sprechblase bei Chat (Bug bis Build 121, Mitschnitt 18.12.).
## Nachrichten wie vom echten Server (ci/chat_mitschnitt): {t:"chat", kanal, i:<Welt-Kennung>, von}. Held und Mitspieler stehen unter der Kampfwelt-Kennung.
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _blase(w: Node3D) -> String:
	var b := w.get_node_or_null("Sprechblase")
	return (b as Label3D).text if b != null and is_instance_valid(b) and not b.is_queued_for_deletion() else ""

func _leeren(ws: Array) -> void:
	for w in ws:
		var b = w.get_node_or_null("Sprechblase")
		if b: b.free()

func _ready() -> void:
	var haupt := Node3D.new()
	haupt.set_script(load("res://ci/spezial_haupt.gd"))
	add_child(haupt)
	var ich_w := Node3D.new(); haupt.add_child(ich_w)
	var ben_w := Node3D.new(); haupt.add_child(ben_w)
	haupt.held = {"wurzel": ich_w}
	var F = load("res://figuren/figuren.gd").new()
	add_child(F)
	F.haupt = haupt
	F.knoten["Spieler_1837"] = {"fg": {"wurzel": ben_w}}
	Spielzustand.chat_neu.connect(F._blase)
	# Stand wie im Mitschnitt: Welt „ich“ id 1 / Anna, Kampfwelt-Kennung des Helden 1836, Mitspieler Ben unter 1837
	Netz._ich = {"t": "ich", "id": 1.0, "name": "Anna"}
	Netz._held_id = 1836
	Spielzustand.spieler = {1837: {"name": "Ben"}}
	Netz._nachricht(JSON.stringify({"t": "chat", "kanal": "oeffentlich", "i": 1.0, "von": "Anna", "text": "Hallo Probe", "zeit": 1}))
	_pruef(_blase(ich_w) == "Hallo Probe", "eigene öffentliche Nachricht (Echo, i = Welt-Kennung 1): Blase über dem Helden")
	_pruef(_blase(ben_w) == "", "… und nicht über dem Mitspieler")
	_leeren([ich_w, ben_w])
	Netz._nachricht(JSON.stringify({"t": "chat", "kanal": "oeffentlich", "i": 2.0, "von": "Ben", "text": "Moin", "zeit": 2}))
	_pruef(_blase(ben_w) == "Moin" and _blase(ich_w) == "", "Mitspieler (Welt-Kennung 2, Figur unter 1837): Blase über ihm")
	_leeren([ich_w, ben_w])
	Netz._nachricht(JSON.stringify({"t": "chat", "kanal": "gruppe", "i": 2.0, "von": "Ben", "text": "Gruppe", "zeit": 3}))
	Netz._nachricht(JSON.stringify({"t": "chat", "kanal": "fluestern", "i": 2.0, "von": "Ben", "an": "Anna", "text": "leise", "zeit": 4}))
	Netz._nachricht(JSON.stringify({"t": "chat", "kanal": "system", "text": "System", "zeit": 5}))
	_pruef(_blase(ben_w) == "" and _blase(ich_w) == "", "Gruppe, Flüstern und System: keine Blase")
	# nachladbar: Gruppe dazuschalten
	var D: Dictionary = (Werte._daten() as Dictionary).duplicate(true)
	D["chat"]["blase_kanaele"] = ["oeffentlich", "gruppe"]
	Werte.setzen(D)
	Netz._nachricht(JSON.stringify({"t": "chat", "kanal": "gruppe", "i": 1.0, "von": "Anna", "text": "Gruppe an", "zeit": 6}))
	_pruef(_blase(ich_w) == "Gruppe an", "chat.blase_kanaele (nachladbar): Gruppe bekommt eine Blase")
	Werte.setzen(null)
	_leeren([ich_w])
	# unbekannter Sprecher (nicht in Sicht): keine Blase, kein Fehler
	Netz._nachricht(JSON.stringify({"t": "chat", "kanal": "oeffentlich", "i": 9.0, "von": "Fremd", "text": "?", "zeit": 7}))
	_pruef(_blase(ich_w) == "" and _blase(ben_w) == "", "fremder Sprecher außer Sicht: keine Blase")
	# lange Nachricht gekürzt
	Netz._nachricht(JSON.stringify({"t": "chat", "kanal": "oeffentlich", "i": 1.0, "von": "Anna", "text": "x".repeat(120), "zeit": 8}))
	_pruef(_blase(ich_w).length() == int(Werte.zahl("chat.blase_zeichen", 60.0)) - 1, "lange Nachricht auf chat.blase_zeichen gekürzt")
	print("CHAT_BLASE: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
