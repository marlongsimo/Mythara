extends Node
## Test (godot --headless --path godot res://ci/jagd_test.tscn): Etappe 1 – Jagdaufträge (server/src/jagd.ts Nachrichten → Godot)
var fehler := 0
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _ready() -> void:
	Spielzustand.etappen = [1]
	var gezeigt := [{}]
	Spielzustand.jagd_zeigen.connect(func(d): gezeigt[0] = d)
	var A := {"typ": "wolf", "name": "Wolf", "soll": 12, "ist": 4, "seit": 0}
	Netz._jagd({"t": "jagd", "auftrag": A, "marken": 9, "abbruchFrei": false})
	_pruef(Spielzustand.jagd.get("auftrag", {}).get("ist") == 4 and int(Spielzustand.jagd.marken) == 9, "Stand übernommen")
	Netz._jagd({"t": "jagd", "abschuss": {"typ": "wolf", "ist": 5, "soll": 12}})
	_pruef(int(Spielzustand.jagd.auftrag.ist) == 5, "Abschuss zählt hoch")
	Netz._jagd({"t": "jagd", "angebote": [{"nr": 0, "typ": "wolf", "name": "Wolf", "stufe": 6, "n": 12, "lohn": {"splitter": 180, "marken": 3}, "regionen": []}, {"nr": 1, "typ": "mooshocker", "name": "Mooshocker", "stufe": 9, "n": 5, "lohn": {"splitter": 240, "marken": 4}, "regionen": []}, {"nr": 2, "typ": "waldgolem", "name": "Waldgolem", "stufe": 11, "n": 3, "lohn": {"splitter": 300, "marken": 5}, "regionen": []}]})
	_pruef(String(gezeigt[0].get("art", "")) == "angebote" and (gezeigt[0].angebote as Array).size() == 3, "Angebote → Fenster")
	Netz._jagd({"t": "jagd", "dialog": "schonAuftrag", "tafel": "jagdtafel_weidenhain", "auftrag": A, "kosten": 5, "genug": true, "marken": 9})
	_pruef(String(gezeigt[0].get("art", "")) == "dialog" and String(gezeigt[0].tafel) == "jagdtafel_weidenhain", "schonAuftrag → Dialog der Jagdmeisterin")
	var meld := [""]
	Spielzustand.meldung_neu.connect(func(m): meld[0] = String(m.text))
	Netz._jagd({"t": "jagd", "fertig": {"typ": "wolf", "name": "Wolf", "n": 12, "lohn": {"splitter": 180, "marken": 3}}})
	_pruef(meld[0].begins_with("Jagdauftrag erfüllt!"), "Fertig → Meldung")
	# Fenster: drei Karten, Antippen wählt
	var hud := Control.new()
	hud.set_script(load("res://ci/menue_attrappe.gd"))
	hud.size = Vector2(1997, 923)
	add_child(hud)
	var w = load("res://hud/fenster_jagd.gd").new()
	w.daten = {"art": "angebote", "angebote": [{"nr": 0, "typ": "wolf", "name": "Wolf", "stufe": 6, "n": 12, "lohn": {"splitter": 1, "marken": 1}}, {"nr": 1, "typ": "x", "name": "X", "stufe": 1, "n": 1, "lohn": {}}, {"nr": 2, "typ": "y", "name": "Y", "stufe": 1, "n": 1, "lohn": {}}]}
	hud.add_child(w)
	await get_tree().process_frame
	var karten: Array = w.find_children("*", "Button", true, false).filter(func(b): return b.has_meta("jagd_nr"))
	_pruef(karten.size() == 3, "Fenster: drei Karten")
	# Tafel in der Welt
	var gel = load("res://skripte/gelaende.gd").new()
	gel.daten(JSON.parse_string(FileAccess.get_file_as_string("res://daten/welt/welt.json")))
	var o = load("res://skripte/orte.gd").new()
	o.gel = gel
	var ia: Array = []
	for e in JSON.parse_string(FileAccess.get_file_as_string("res://daten/welt/interaktionen.json")):
		if String(e[0]) == "jagdtafel_weidenhain": ia = e
	_pruef(not ia.is_empty(), "Tafel steht in den Weltdaten")
	var anzeige := [""]
	Spielzustand.tat_gezeigt.connect(func(t, _a = "", _b = null): anzeige[0] = String(t))
	Spielzustand.held = {"pos": Vector2(float(ia[2]) + 15.0, float(ia[3]))}
	Netz._ankunft = {}
	_pruef(o._tafel_tun(ia, Spielzustand.held.pos) and anzeige[0] == Tx.t("Jagdaufträge ansehen") and not Netz._ankunft.is_empty(), "Tafel antippen: Anzeige, hinlaufen")
	Netz._ankunft = {}
	Spielzustand.etappen = []
	_pruef(not o._tafel_tun(ia, Spielzustand.held.pos), "ohne Etappe: Tafel bleibt ein Schild")
	o.free()
	# Leiste: mit Etappe 1 ersetzt „Jagdauftrag“ den Karten-Knopf (wie im Web)
	var H = load("res://hud/hud.gd")
	Spielzustand.etappen = []
	var k0: Array = H.knoepfe().map(func(e): return e[0])
	Spielzustand.etappen = [1]
	var k1: Array = H.knoepfe().map(func(e): return e[0])
	_pruef("karte" in k0 and not "jagd" in k0 and "jagd" in k1 and not "karte" in k1 and k1.find("jagd") == k0.find("karte"), "Leiste: Jagd ersetzt Karte an derselben Stelle")
	# Jagdmarken-Laden (Nutzer 16.12., Server #600)
	Netz._jagd({"t": "jagd", "laden": {"tafel": "jagdtafel_weidenhain", "marken": 24, "waren": [{"id": "haende_staerke", "name": "Handschuhe der Stärke", "preis": 20}, {"id": "haende_magie", "name": "Handschuhe der Magie", "preis": 30}]}})
	_pruef(String(gezeigt[0].get("art", "")) == "laden" and (gezeigt[0].waren as Array).size() == 2 and int(Spielzustand.jagd.marken) == 24, "Laden → Fenster mit Waren, Marken übernommen")
	var lw = load("res://hud/fenster_jagd.gd").new()
	lw.daten = gezeigt[0].duplicate()
	hud.add_child(lw)
	await get_tree().process_frame
	var wk: Array = lw.find_children("*", "Button", true, false).filter(func(b): return b.has_meta("jagd_ware"))
	_pruef(wk.size() == 2 and not wk[0].disabled and wk[1].disabled, "Laden: Kaufen nur mit genug Marken (20 ja, 30 nein)")
	var chat := [""]
	Spielzustand.chat_neu.connect(func(z): chat[0] = String(z.get("text", "")))
	Netz._jagd({"t": "jagd", "gekauft": {"id": "haende_staerke", "name": "Handschuhe der Stärke", "preis": 20}, "marken": 4})
	await get_tree().process_frame
	wk = lw.find_children("*", "Button", true, false).filter(func(b): return b.has_meta("jagd_ware"))
	_pruef(chat[0].begins_with("Gekauft: Handschuhe der Stärke (−20 Jagdmarken)") and int(lw.daten.marken) == 4 and wk.size() == 2 and wk[0].disabled, "Gekauft: Meldung, Laden zeigt 4 Marken, Kaufen gesperrt")
	# Jagdmeisterin als Figur (npc_orte.json „jagdmeisterinnen“): Antippen → zur Tafel, Laden anfragen
	var o2 = load("res://skripte/orte.gd").new()
	o2.gel = gel
	o2.interaktionen = JSON.parse_string(FileAccess.get_file_as_string("res://daten/welt/interaktionen.json"))
	var ta: Array = o2.interaktionen.filter(func(e): return String(e[0]) == "jagdtafel_weidenhain")[0]
	Spielzustand.held = {"pos": Vector2(float(ta[2]) + 15.0, float(ta[3]))}
	Spielzustand.etappen = [1]
	Netz._ankunft = {}
	o2.jagdmeisterin({"name": "Jagdmeisterin Runa Eschwald", "jagdtafel": "jagdtafel_weidenhain", "spruch": "Die Tafel ist frisch behängt.", "pos": Vector2(float(ta[2]) + 1.5, float(ta[3]))}, Spielzustand.held.pos)
	_pruef(not Netz._ankunft.is_empty() and chat[0].begins_with("Jagdmeisterin Runa Eschwald: Die Tafel"), "Jagdmeisterin antippen: Spruch, hinlaufen zum Laden")
	o2.free()
	print("JAGD: ", "ok" if fehler == 0 else "FEHLER")
	get_tree().quit(fehler)
