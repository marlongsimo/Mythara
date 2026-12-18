extends Node
## Mitschnitt (ci/gesamt_probe.mjs mit SZENE=res://ci/info_mitschnitt.tscn): Gegenstand-Info gegen den echten Server (#694).
func _ready() -> void:
	Konto._sitzung = {"access_token": OS.get_environment("TOKEN"), "refresh_token": "", "laeuft_ab": Time.get_unix_time_from_system() + 3600, "user_id": "00000000-0000-0000-0000-00000000a001", "anonym": false}
	Netz.server_url = "ws://127.0.0.1:8787/"
	Netz._region = OS.get_environment("REGION")
	Netz.beitreten()
	var t0 := Time.get_ticks_msec()
	while Spielzustand.held.is_empty() and Time.get_ticks_msec() - t0 < 20000:
		await get_tree().process_frame
	await get_tree().create_timer(1.5).timeout
	Netz.empfangen = []
	print("CHAT kann: ", Netz._kann.keys())
	print("CHAT inventar: ", str(Spielzustand.inventar.get("ausgeruestet")), " rucksack ", str(Spielzustand.inventar.get("rucksack", Spielzustand.inventar.get("roh", {}).get("rucksack"))).substr(0, 120))
	for z in [["ausruestung", "ring"], ["laden", "eiddolch"]]:
		var r = [null]
		FigurenMenue.ding_anhaengen(z[0], z[1], [{"text": "eigen"}], func(a): r[0] = a)
		var t1 := Time.get_ticks_msec()
		while r[0] == null and Time.get_ticks_msec() - t1 < 3000:
			await get_tree().process_frame
		print("CHAT Antwort: ", (Netz.empfangen as Array).filter(func(m): return m.get("t") == "aktionen").slice(-1))
		print("CHAT Menü %s/%s: %s" % [z[0], z[1], str((r[0] as Array).map(func(x): return x["text"] + " " + String(x.get("sym", ""))))])
		var fe = [null]
		var f := func(d): fe[0] = d
		Spielzustand.server_fenster.connect(f)
		if (r[0] as Array).size() > 1:
			(r[0] as Array)[-1]["tat"].call()
			var t2 := Time.get_ticks_msec()
			while fe[0] == null and Time.get_ticks_msec() - t2 < 3000:
				await get_tree().process_frame
		Spielzustand.server_fenster.disconnect(f)
		if fe[0] != null and OS.get_environment("INFO_JSON") != "":
			var fa := FileAccess.open(OS.get_environment("INFO_JSON").replace(".json", "_%s.json" % z[1]), FileAccess.WRITE)
			fa.store_string(JSON.stringify(fe[0]))
		print("CHAT Fenster: ", str(fe[0]).substr(0, 300) if fe[0] != null else "keins")
	get_tree().quit(0)
