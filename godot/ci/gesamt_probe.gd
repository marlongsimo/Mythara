extends Node
## Gesamttest gegen den echten Server (ci/gesamt_probe.mjs startet Server, Supabase-Nachbildung und diese Szene), für Build 120.
## Prüft mit dem App-Code (Netz, FigurenMenue, AppSteuerung): Merkmale, NPC ansprechen, Aktionsmenü, Laden, Kontor, Bank, Werkbank,
## Sammelstelle, Server-Fenster (Admin-Werkzeug), Reise-Schmuck-Menü, /app.json. ALT=1: alter Server ohne Merkmale → Rückfallwege.
var fehler := 0
var alt := OS.get_environment("ALT") == "1"
func _pruef(ok: bool, was: String) -> void:
	print(("  ok  " if ok else "  FEHLER  ") + was)
	if not ok: fehler += 1

func _warte(bed: Callable, sek: float) -> bool:
	var t0 := Time.get_ticks_msec()
	while Time.get_ticks_msec() - t0 < sek * 1000.0:
		if bed.call(): return true
		await get_tree().process_frame
	return false

func _seit(von: int, t: String) -> Array:
	return (Netz.empfangen as Array).slice(von).filter(func(m): return m.get("t") == t)

func _ready() -> void:
	Konto._sitzung = {"access_token": OS.get_environment("TOKEN"), "refresh_token": "", "laeuft_ab": Time.get_unix_time_from_system() + 3600, "user_id": "00000000-0000-0000-0000-00000000a001", "anonym": false}
	Netz.server_url = "ws://127.0.0.1:8787/"
	Netz._region = OS.get_environment("REGION")
	Netz.empfangen = []
	Netz.gesendet = []
	var Z: Dictionary = JSON.parse_string(OS.get_environment("ZIELE"))
	# App-Steuerung zuerst (wie beim Start)
	var D: Dictionary = (Werte._daten() as Dictionary).duplicate(true)
	D["app"] = {"warten": 3.0, "url": "http://127.0.0.1:8787/app.json"}
	Werte.setzen(D)
	var j: Dictionary = await AppSteuerung.abrufen(self)
	if alt:
		_pruef(AppSteuerung.bewerten(j, 119, "ios")["art"] == "", "/app.json (alter Server): keine Sperre, normaler Start")
	else:
		var r: Dictionary = AppSteuerung.bewerten(j, 119, "ios")
		_pruef(r["art"] == "wartung" and "Wartung" in r["text"], "/app.json: Wartung erkannt (%s)" % str(r["text"]).replace("\n", " / "))
		var j2 := j.duplicate(true); j2.erase("wartung")
		var r2: Dictionary = AppSteuerung.bewerten(j2, 119, "ios")
		_pruef(r2["art"] == "empfohlen" and r2["store"].begins_with("https://"), "/app.json: Update-Hinweis mit Store-Link (Build 119 < empfohlen)")
		_pruef(AppSteuerung.bewerten(j2, 125, "ios")["art"] == "hinweis", "/app.json: neuer Build bekommt nur den Hinweis")
	Netz.beitreten()
	_pruef(await _warte(func(): return not Spielzustand.held.is_empty() and Spielzustand.held.has("pos"), 20.0), "angemeldet in %s, Held bei %s" % [Netz._region, str(Spielzustand.held.get("pos"))])
	await get_tree().create_timer(1.0).timeout
	if alt:
		_pruef(not Netz.kann("auftrag") and not Netz.kann("aktionen") and not Netz.kann("fenster"), "alter Server: keine neuen Merkmale")
	else:
		for k in ["auftrag", "fenster", "aktionen", "hieb_b", "fx"]:
			_pruef(Netz.kann(k), "Merkmal „%s“" % k)
	# 1) NPC ansprechen
	for npc in Z["npcs"]:
		if not Spielzustand.npcs.has(npc):
			_pruef(false, "NPC %s fehlt in Spielzustand.npcs" % npc); continue
		var von := (Netz.empfangen as Array).size()
		var dlg := [false]
		var f := func(_a = null, _b = null, _c = null): dlg[0] = true
		Spielzustand.dialog_neu.connect(f)
		var hp: Vector2 = Spielzustand.held.pos
		Netz.npc_ansprechen(npc, Main_stand(npc, hp))
		var ok := await _warte(func(): return dlg[0], 45.0)
		Spielzustand.dialog_neu.disconnect(f)
		var a := _seit(von, "auftrag")
		_pruef(ok, "%s ansprechen: Dialog kommt (%s, Weg %.1f Felder)%s" % [npc, "Auftrag " + ",".join(a.map(func(m): return m.get("phase"))) if a.size() else "ohne Auftrag", hp.distance_to(Spielzustand.held.pos), "" if a.size() or alt else " – OHNE auftrag-Meldung"])
		Spielzustand.dialog = {}
	# 2) Aktionsmenü
	var npc0: String = Z["npcs"][0]
	var ant := [null]
	Netz.aktionen_fragen([{"art": "figur", "id": npc0}], func(a): ant[0] = a)
	await _warte(func(): return ant[0] != null, 3.0)
	if alt:
		_pruef(ant[0] is Dictionary and ant[0].is_empty(), "Aktionsmenü (alter Server): eigenes Menü")
	else:
		var m = ant[0].get("figur:" + npc0) if ant[0] is Dictionary else null
		_pruef(m is Dictionary and (m.get("liste", []) as Array).size() > 0, "Aktionsmenü %s vom Server: %s" % [npc0, str(m.get("liste") if m is Dictionary else "keine Antwort")])
		if m is Dictionary and (m.get("liste", []) as Array).size() > 0:
			var g: Dictionary = FigurenMenue.server_gruppe(m, {"kopf": npc0})
			var von := (Netz.empfangen as Array).size()
			var dlg2 := [false]
			var f2 := func(_a = null, _b = null, _c = null): dlg2[0] = true
			Spielzustand.dialog_neu.connect(f2)
			g["aktionen"][0]["tat"].call()
			_pruef(await _warte(func(): return dlg2[0], 20.0), "Aktion „%s“ gewählt: Dialog kommt" % g["aktionen"][0]["text"])
			Spielzustand.dialog_neu.disconnect(f2)
	# 3) Laden, Kontor, Bank, Werkbank, Sammelstelle über den Auftrag (Server läuft hin)
	for ziel in Z["ziele"]:
		var da := [false]
		var von := (Netz.empfangen as Array).size()
		Netz.auftrag(ziel["ziel"], ziel.get("dann"), func(): da[0] = true, Vector2(ziel["stand"][0], ziel["stand"][1]) - Vector2(6400, 6400))
		var t_los := Time.get_ticks_msec()
		var ok := await _warte(func(): return da[0] or (ziel.get("ab_ok", false) and _seit(von, "auftrag").any(func(m): return m.get("phase") == "ab" and String(m.get("text", "")) != "")), 90.0)
		print("    Dauer %.1f s" % ((Time.get_ticks_msec() - t_los) / 1000.0))
		if ziel.get("erwarte", []).size() > 0:
			await _warte(func(): return (Netz.empfangen as Array).slice(von).any(func(m): return m.get("t") in ziel["erwarte"]), 6.0)
		var ab := _seit(von, "auftrag").filter(func(m): return m.get("phase") == "ab")
		var antw := (Netz.empfangen as Array).slice(von).filter(func(m): return m.get("t") in ziel.get("erwarte", [])).map(func(m): return m.get("t"))
		antw = (Netz.empfangen as Array).slice(von).filter(func(m): return m.get("t") in ziel.get("erwarte", [])).map(func(m): return m.get("t"))
		var weg := "Auftrag" if Netz.gesendet.any(func(x): return x.get("t") == "auftrag" and x.get("ziel") == ziel["ziel"]) else "selbst hingehen"
		_pruef(ok and (ziel.get("erwarte", []).is_empty() or antw.size() > 0), "%s %s (%s): %s%s%s" % [ziel["ziel"]["art"], ziel["ziel"]["id"], weg, "angekommen" if ok else "NICHT angekommen", (", Antwort " + str(antw.slice(0, 3))) if antw.size() else "", (" – ab: " + str(ab[-1].get("text"))) if ab.size() else ""])
		if not ok or (ziel.get("erwarte", []).size() > 0 and antw.is_empty()):
			print("    empfangen auftrag: ", _seit(von, "auftrag"), " held ", Spielzustand.held.get("pos"))
			print("    empfangen: ", (Netz.empfangen as Array).slice(von).map(func(m): return m.get("t")).filter(func(t): return not t in ["w", "z", "pos", "zd"]).slice(0, 25))
	# 5) Reise-Schmuck-Menü (Ring angelegt)
	var r3 := [null, ""]
	FigurenMenue.ding_fragen("ausruestung", "ring", [{"text": "Ablegen"}], [{"text": "Ablegen"}, {"text": "Reiben (eigen)"}], func(a, k): r3[0] = a; r3[1] = k)
	await _warte(func(): return r3[0] != null, 3.0)
	if alt:
		_pruef(r3[0] is Array and r3[0][-1]["text"] == "Reiben (eigen)", "Reise-Schmuck (alter Server): eigene Einträge")
	else:
		_pruef(r3[0] is Array and r3[0].size() >= 2 and "(" in r3[1], "Reise-Schmuck vom Server: %s – %s" % [r3[1], str((r3[0] as Array).map(func(x): return x["text"]) if r3[0] is Array else "–")])
	# 4) Server-Fenster über das Admin-Werkzeug (nur in der Admin-Welt)
	if not alt:
		Netz.verlassen()
		await get_tree().create_timer(1.0).timeout
		Netz.set_meta("welt_id", "admin")
		Spielzustand.held = {}
		Netz.beitreten()
		_pruef(await _warte(func(): return not Spielzustand.held.is_empty(), 20.0), "Admin-Welt betreten")
		await get_tree().create_timer(1.0).timeout
		Spielzustand.server_fenster.connect(func(d): ant[0] = d)
		ant[0] = null
		Netz._senden({"t": "admin_aktion", "id": "fenster_probe"})
		await _warte(func(): return ant[0] is Dictionary, 5.0)
		var fe = ant[0]
		_pruef(fe is Dictionary and (fe.get("teile", []) as Array).size() > 3, "Server-Fenster vom Admin-Werkzeug: %d Bausteine" % ((fe.get("teile", []) as Array).size() if fe is Dictionary else 0))
		if fe is Dictionary:
			var F: Control = load("res://hud/fenster_server.gd").new()
			F.daten = fe
			add_child(F)
			var von := (Netz.empfangen as Array).size()
			var erster := ""
			for t in fe["teile"]:
				if t.get("art") == "knopf": erster = String(t["id"]); break
				if t.get("art") == "reihe":
					for u in t.get("teile", []):
						if u.get("art") == "knopf" and erster == "": erster = String(u["id"])
			F.knopf(erster, false)
			await _warte(func(): return _seit(von, "chat").size() > 0, 5.0)
			var c := _seit(von, "chat")
			_pruef(c.size() > 0 and "Fenster:" in String(c[-1].get("text", "")), "Knopf „%s“ kommt beim Server an: %s" % [erster, str(c[-1].get("text")) if c.size() else "–"])
	print("GESAMT", " (alter Server)" if alt else "", ": ", "ok" if fehler == 0 else "FEHLER %d" % fehler)
	get_tree().quit(fehler)

## Standplatz wie die Welt ihn wählt (ohne Welt-Szene: 1,5 Felder vor der Figur Richtung Held), Godot-Felder
func Main_stand(npc: String, hp: Vector2) -> Vector2:
	var p: Vector2 = Vector2(Spielzustand.npcs[npc]["pos"])
	return p + (hp - p).normalized() * 1.5 if hp.distance_to(p) > 0.1 else p
