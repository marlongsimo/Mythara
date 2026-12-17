extends Node
## Mitschnitt eines echten Kampfes (ci/kampf_mitschnitt.mjs startet Server und nachgebildetes Supabase, dann diese Szene):
## Held meldet sich an, greift den nächsten Gegner an, bis zwei Gegner tot sind; gespeichert werden die rohen Zustände (Netz.mitschnitt)
## und was die App daraus macht (Spielzustand.kampf_ereignis) nach MITSCHNITT (Umgebung).
var _app: Array = []
func _ready() -> void:
	Konto._sitzung = {"access_token": OS.get_environment("TOKEN"), "refresh_token": "", "laeuft_ab": Time.get_unix_time_from_system() + 3600, "user_id": "00000000-0000-0000-0000-00000000a001", "anonym": false}
	Netz.server_url = "ws://127.0.0.1:8787/"
	Netz._region = OS.get_environment("REGION") if OS.get_environment("REGION") != "" else "waldweg"
	Netz.mitschnitt = []
	Spielzustand.kampf_ereignis.connect(func(e): _app.append({"ms": Time.get_ticks_msec(), "e": e.duplicate()}))
	Netz.beitreten()
	var t0 := Time.get_ticks_msec()
	var zuletzt := ""
	while Spielzustand.held.is_empty() and Time.get_ticks_msec() - t0 < 20000:
		await get_tree().process_frame
		var st := "%s | %s" % [Spielzustand.verbindung, str(Spielzustand.meldung)]
		if st != zuletzt:
			zuletzt = st
			print("STATUS ", st)
	print("HELD ", Spielzustand.held.get("id"), " pos ", Spielzustand.held.get("pos"), " gegner ", Spielzustand.gegner.size())
	var tote := 0
	var ende := Time.get_ticks_msec() + int(OS.get_environment("DAUER_MS") if OS.get_environment("DAUER_MS") != "" else "60000")
	var ziel := -1
	while Time.get_ticks_msec() < ende and tote < 2:
		await get_tree().create_timer(0.25).timeout
		if ziel >= 0 and (not Spielzustand.gegner.has(ziel) or Spielzustand.gegner[ziel].get("tot", false)):
			tote += 1
			print("TOT ", ziel)
			ziel = -1
		if ziel < 0:
			var best := -1
			var bd := 1e9
			var hp: Vector2 = Spielzustand.held.get("pos", Vector2.ZERO)
			for id in Spielzustand.gegner:
				var g: Dictionary = Spielzustand.gegner[id]
				if g.get("tot", false) or not g.has("pos"): continue
				var d: float = (g["pos"] as Vector2).distance_to(hp)
				if d < bd: bd = d; best = id
			if best >= 0:
				ziel = best
				print("ZIEL ", best, " ", Spielzustand.gegner[best].get("art"), " d=", bd)
				Netz.angreifen(best)
	var f := FileAccess.open(OS.get_environment("MITSCHNITT"), FileAccess.WRITE)
	f.store_string(JSON.stringify({"zone": Netz._zone, "held_id": Netz._held_id, "server": Netz.mitschnitt, "app": _app}, "", false))
	f.close()
	print("MITSCHNITT ", Netz.mitschnitt.size(), " Zustände, ", _app.size(), " App-Ereignisse")
	get_tree().quit()
