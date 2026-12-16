extends SceneTree
## Test mit Welt und HUD (xvfb-run godot --path godot -s res://ci/dialog_fehler_test.gd -- offline n=0; dauert ca. 3 min):
## Befunde Build 114 im Osthof: (1) Tipp auf eine Antwort lief zusätzlich als Lauf-Tipp in die Welt, (2) nach Fenna kam beim Tipp auf Udo wieder Fennas Gespräch,
## (3) Tipp auf Wenzel (steht 2,8 Felder neben Odo) wählt Wenzel.
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func Spielzustand_() -> Node:
	return root.get_node("Spielzustand")

func _initialize() -> void:
	call_deferred("_los")

func _warte(n: int) -> void:
	for i in n:
		await process_frame

func _tipp(p: Vector2) -> void:
	for gedrueckt in [true, false]:
		var e := InputEventMouseButton.new()
		e.button_index = MOUSE_BUTTON_LEFT
		e.pressed = gedrueckt
		e.position = p
		e.global_position = p
		Input.parse_input_event(e)
		await _warte(4)

func _fenster(hud: Node):
	for c in hud.find_children("*", "Control", true, false):
		if c.get_script() != null and String(c.get_script().resource_path).ends_with("fenster_dialog.gd") and c.is_inside_tree() and not c.is_queued_for_deletion():
			return c
	return null

func _los() -> void:
	await process_frame
	root.size = Vector2i(2532, 1170)
	var welt = load("res://main.tscn").instantiate()
	root.add_child(welt)
	await _warte(200)
	load("res://hud/test/testdaten.gd").fuellen(root, "hud")
	var hud = load("res://hud/hud.tscn").instantiate()
	root.add_child(hud)
	welt.hud_node = hud
	await _warte(30)
	var Main = welt.get_script()

	# (1) Durchklicken: Tipp auf eine Antwort darf den Helden nicht laufen lassen
	var d: Dictionary = load("res://hud/fenster_dialog.gd").testdaten("wahl")
	hud.fenster_oeffnen("dialog", "dialog", d)
	await _warte(30)
	var fen = _fenster(hud)
	var ziele: Array = []
	for c in fen.find_children("*", "Control", true, false):
		if (c as Control).mouse_filter == Control.MOUSE_FILTER_STOP and c.is_visible_in_tree() and c.get_signal_connection_list("gui_input").size() > 0:
			ziele.append(c)
	_pruef(ziele.size() >= 4, "vier Antworten antippbar (%d)" % ziele.size())
	welt.marker.visible = false
	welt.held["hat_ziel"] = false
	await _tipp((ziele[ziele.size() - 1] as Control).get_global_rect().get_center())
	await _warte(10)
	_pruef(not welt.marker.visible and not welt.held.get("hat_ziel", false), "Tipp auf „Auf Wiedersehen“: Held bleibt stehen")
	hud.fenster_schliessen()
	await _warte(10)
	await _tipp(Vector2(1900, 800))
	await _warte(10)
	_pruef(welt.marker.visible or welt.held.get("hat_ziel", false), "Gegenprobe: Tipp in die freie Welt läuft weiter")

	# (2) Falscher Dialog: Fenna offen, Fenster geht ohne „Auf Wiedersehen“ zu, dann spricht Udo
	var fenna := {"t": "dialog", "npc": "fenna_ried", "dialog": {"zeilen": [{"wer": "Fenna Ried", "text": "Ich bin Fenna."}], "antworten": [{"id": "x", "text": "Weiter"}]}}
	var udo := {"t": "dialog", "npc": "udo", "dialog": {"zeilen": [{"wer": "Udo", "text": "Ich bin Udo."}], "antworten": [{"id": "y", "text": "Weiter"}]}}
	Main.dialog_leiten(hud, fenna)
	await _warte(10)
	_pruef(_fenster(hud) != null and _fenster(hud).npc() == "fenna_ried", "Fennas Gespräch offen")
	hud.fenster_schliessen()   # zu ohne beenden (Tipp in die Welt, anderes Fenster …)
	await _warte(10)
	Main.dialog_leiten(hud, udo)
	await _warte(10)
	_pruef(_fenster(hud) != null and _fenster(hud).npc() == "udo", "danach Udo: Udos Gespräch (nicht Fennas)")
	# zweite Nachricht desselben Gesprächs schaltet das Fenster NICHT zu
	Main.dialog_leiten(hud, {"t": "dialog", "npc": "udo", "dialog": {"zeilen": [{"wer": "Udo", "text": "Noch was."}], "antworten": []}})
	await _warte(10)
	_pruef(_fenster(hud) != null and _fenster(hud).npc() == "udo", "zweite Nachricht von Udo: Fenster bleibt offen")
	# neues Gespräch, während das alte noch offen ist
	Main.dialog_leiten(hud, fenna)
	await _warte(10)
	_pruef(_fenster(hud) != null and _fenster(hud).npc() == "fenna_ried", "Fenna spricht, während Udos Fenster offen ist: Fennas Gespräch")
	var Fd = load("res://hud/fenster_dialog.gd")
	_pruef(String(Fd.start_daten({}, {"npc": "fenna_ried"}, {"npc": "udo"}).get("npc")) == "udo", "start_daten: laufendes Gespräch vor altem gemerkten")
	_pruef(int(Fd.start_daten({}, {"npc": "udo", "x": 1}, {"npc": "udo"}).get("x", 0)) == 1, "start_daten: gemerkter Stand desselben NPC (Neuaufbau des HUD)")

	# (3) Wenzel neben Odo: Tipp auf Wenzels Körper wählt Wenzel
	hud.fenster_schliessen()
	if not Spielzustand_().npcs.has("wenzel"):   # offline stehen nur Testfiguren da: die echten Figuren laden
		for id in Spielzustand_().npcs.keys():
			Spielzustand_().npc_entfernen(id)
		root.get_node("Netz")._npcs_setzen()
	var w: Dictionary = Spielzustand_().npcs.get("wenzel", {})
	var o: Dictionary = Spielzustand_().npcs.get("odo", {})
	_pruef(not w.is_empty() and not o.is_empty(), "Wenzel und Odo in den Figuren")
	var wp: Vector2 = w.get("pos", Vector2.ZERO)
	# Figuren-Verwalter als Platzhalter: Wurzeln an den echten Stellen (offline baut main keine festen Figuren)
	var gs := GDScript.new()
	gs.source_code = "extends Node\nvar knoten := {}\n"
	gs.reload()
	var fv: Node = gs.new()
	welt.add_child(fv)
	for id in ["wenzel", "odo"]:
		var p: Vector2 = Spielzustand_().npcs[id]["pos"]
		var n3 := Node3D.new()
		welt.add_child(n3)
		n3.position = Vector3(p.x, welt._h(p.x, p.y), p.y)
		fv.knoten["Npc_" + id] = {"fg": {"wurzel": n3}}
	welt.figuren_verwalter = fv
	welt.held["wurzel"].position = Vector3(wp.x - 4.0, welt._h(wp.x - 4.0, wp.y + 3.0), wp.y + 3.0)
	welt._kamera_setzen()
	await _warte(5)
	var k: Dictionary = welt.figuren_verwalter.knoten
	_pruef(k.has("Npc_wenzel") and k.has("Npc_odo"), "Wenzel und Odo stehen in der Welt")
	if k.has("Npc_wenzel"):
		for hoch in [0.4, 0.8, 1.1]:
			var bp: Vector2 = welt.kamera.unproject_position(k["Npc_wenzel"]["fg"]["wurzel"].position + Vector3(0, hoch, 0))
			var wer: String = welt.npc_bei_bild(bp)
			_pruef(wer == "wenzel", "Tipp auf Wenzel (Höhe %.1f m) wählt %s" % [hoch, wer])
		var stand: Vector2 = welt._npc_stand(wp, Vector2(welt.held["wurzel"].position.x, welt.held["wurzel"].position.z))
		_pruef(stand != Vector2.INF and stand.distance_to(wp) <= 2.2, "Stehplatz neben Wenzel frei (%s)" % str(stand))
	if k.has("Npc_odo"):
		var op: Vector2 = welt.kamera.unproject_position(k["Npc_odo"]["fg"]["wurzel"].position + Vector3(0, 1.0, 0))
		_pruef(welt.npc_bei_bild(op) == "odo", "Gegenprobe: Tipp auf Odo wählt Odo")
	print("DIALOG_FEHLER: ", "ok" if fehler == 0 else "FEHLER")
	quit(fehler)
