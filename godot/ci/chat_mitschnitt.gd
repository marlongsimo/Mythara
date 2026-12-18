extends Node
## Mitschnitt (über ci/gesamt_probe.mjs mit SZENE=res://ci/chat_mitschnitt.tscn): eigene öffentliche Chat-Nachricht gegen den echten Server.
## Zeigt, was der Server zurückschickt (Kanal, i, von) und welche Nummern die App für den Helden kennt.
func _ready() -> void:
	Konto._sitzung = {"access_token": OS.get_environment("TOKEN"), "refresh_token": "", "laeuft_ab": Time.get_unix_time_from_system() + 3600, "user_id": "00000000-0000-0000-0000-00000000a001", "anonym": false}
	Netz.server_url = "ws://127.0.0.1:8787/"
	Netz._region = OS.get_environment("REGION")
	Netz.empfangen = []
	Netz.beitreten()
	var t0 := Time.get_ticks_msec()
	while (Spielzustand.held.is_empty() or Netz._held_id < 0) and Time.get_ticks_msec() - t0 < 20000:
		await get_tree().process_frame
	await get_tree().create_timer(1.0).timeout
	var ich_welt = (Netz.empfangen as Array).filter(func(m): return m.get("t") == "ich")
	print("CHAT ich (Welt): ", ich_welt.map(func(m): return {"id": m.get("id"), "name": m.get("name")}))
	print("CHAT Netz._held_id (Kampfwelt): ", Netz._held_id, "  konto.name: ", (Spielzustand.konto as Dictionary).get("name", "") if Spielzustand.konto is Dictionary else "")
	var von := (Netz.empfangen as Array).size()
	var zeilen: Array = []
	Spielzustand.chat_neu.connect(func(z): zeilen.append(z))
	Netz.chat_senden("Hallo Probe")
	await get_tree().create_timer(2.0).timeout
	print("CHAT vom Server: ", (Netz.empfangen as Array).slice(von).filter(func(m): return m.get("t") == "chat"))
	print("CHAT in chat_neu: ", zeilen)
	get_tree().quit(0)
