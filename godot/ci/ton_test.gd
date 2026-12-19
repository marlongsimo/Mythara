extends Node
## Test Ton (godot --headless --path godot res://ci/ton_test.tscn): Busse, Musikstart/-stopp, Effekte (Abstand, Wechsel), Schalter, Kampfereignis.
## Ohne Tondateien (Paket „ton“ nicht gebaut) werden die Spiel-Teile übersprungen; Exit 1 bei Fehlern.
var fehler := 0

func pruefe(ok: bool, text: String) -> void:
	print(("TON ok     " if ok else "TON FEHLER ") + text)
	if not ok:
		fehler += 1


func _regeln_testen() -> void:
	pruefe(Ton._regeln.size() == Ton.KLANG.size() + Ton.UMGEBUNG.size() + 1, "Alle Musik-, Umgebungs- und Effektregeln geladen")
	var musik := {"datei": "neu.ogg", "laut": 0.3}
	var hieb := {"dateien": ["fx/a.mp3", "cc0/b.ogg"], "ab_ms": 150, "laut": 0.5}
	var probe := {"format": 1, "musik": musik, "effekte": {"hieb": hieb, "fremd": hieb}}
	pruefe(Ton._pruefen(probe) == {"musik": musik, "hieb": hieb}, "Varianten und Musik geladen, unbekannte Ereignisse verworfen")
	for falsch in ["../ton/a.mp3", "res://fremd.ogg", "a.gd", "a.mp3/../b.ogg", 5, null]:
		musik.datei = falsch
		pruefe(Ton._pruefen(probe) == {"hieb": hieb}, "Ungültige Musik isoliert verworfen: " + str(falsch))
	musik.datei = "neu.ogg"
	for falsch in [{"laut": -1}, {"laut": 1.1}, {"laut": "0.5"}, {"dateien": []}, {"dateien": ["a.mp3", 5]}, {"ab_ms": -1}, {"ab_ms": 0.5}]:
		probe.effekte.hieb = hieb.merged(falsch, true)
		pruefe(Ton._pruefen(probe) == {"musik": musik}, "Ungültiger Effekt isoliert verworfen: " + str(falsch))
	probe.format = 2
	pruefe(Ton._pruefen(probe).is_empty(), "Unbekanntes Format verworfen")
	Ton._regeln = {"musik": musik}
	var ersatz := AudioStreamMP3.new()
	Ton._strom[Ton.MUSIK_DATEI + "#loop"] = ersatz
	var schleife := Ton._schleife("musik", Ton.MUSIK_DATEI) as AudioStreamMP3
	pruefe(schleife == ersatz, "Fehlende Datei nutzt Ersatz")
	Ton._stand = "veraltet"
	Ton._takt()
	pruefe(Ton._stand == Inhalte.version and Ton._regeln.has("hieb"), "Neue Paketversion lädt Regeln nach")

func _ready() -> void:
	await get_tree().process_frame
	_regeln_testen()
	for b in ["Musik", "Effekte", "Umgebung"]:
		pruefe(AudioServer.get_bus_index(b) >= 0, "Bus " + b)
	var da := FileAccess.file_exists("res://ton/heiligtum.mp3") or ResourceLoader.exists("res://ton/heiligtum.mp3")
	if not da:
		print("TON Dateien fehlen (python3 bauen_ton.py, Import) – Spiel-Teile übersprungen")
	else:
		Einstellungen.lautstaerke = 0.8
		Einstellungen.effekte_an = true
		Spielzustand.verbindung = "im_spiel"
		Ton._takt()
		pruefe(Ton._musik.playing, "Musik startet im Spiel")
		pruefe(absf(db_to_linear(AudioServer.get_bus_volume_db(AudioServer.get_bus_index("Musik"))) - 0.35) < 0.01, "Musik-Lautstärke 0,35 bei Standard")
		Einstellungen.lautstaerke = 0.0
		Ton._takt()
		pruefe(not Ton._musik.playing, "Musik aus, wenn der Schalter aus ist")
		Einstellungen.lautstaerke = 0.8
		Spielzustand.verbindung = "getrennt"
		Ton._takt()
		pruefe(not Ton._musik.playing, "Keine Musik außerhalb des Spiels")
		pruefe(Ton.effekt("hieb"), "Effekt Hieb spielt")
		pruefe(not Ton.effekt("hieb"), "Mindestabstand: zweiter Hieb sofort danach wird unterdrückt")
		await get_tree().create_timer(0.4).timeout
		var a := Ton.effekt("wuerfel")
		await get_tree().create_timer(0.4).timeout
		var b := Ton.effekt("wuerfel")
		pruefe(a and b and Ton.gespielt[-1]["datei"] != Ton.gespielt[-2]["datei"], "Würfel: nie zweimal dieselbe Fassung hintereinander")
		Einstellungen.effekte_an = false
		pruefe(not Ton.effekt("zauber"), "Effekte aus: still")
		Einstellungen.effekte_an = true
		var n: int = Ton.gespielt.size()
		await get_tree().create_timer(0.5).timeout
		Spielzustand.kampf_ereignis.emit({"art": "heilung", "ziel_id": 1, "wert": 3})
		pruefe(Ton.gespielt.size() == n + 1 and Ton.gespielt[-1]["name"] == "heil", "Kampfereignis Heilung spielt den Heilklang")
	pruefe(not Ton.effekt("gibtsnicht"), "Unbekannter Effektname: still")
	# alle Töne der Tabelle laden (Paket „ton“ gebaut?)
	if da and FileAccess.file_exists("res://ton/cc0/klick_1.ogg") or ResourceLoader.exists("res://ton/cc0/klick_1.ogg"):
		var fehlt: Array = []
		for k in Ton.KLANG:
			for d in Ton.KLANG[k]["d"]:
				if Ton._laden(Ton._pfad(d)) == null:
					fehlt.append(d)
		pruefe(fehlt.is_empty(), "alle Töne der Tabelle laden (fehlt: %s)" % str(fehlt))
		for k in Ton.UMGEBUNG:
			pruefe(Ton._laden(Ton._pfad(Ton.UMGEBUNG[k])) != null, "Umgebung " + k)
		# Ereignisse -> Töne
		var folge := [
			[func(): Ton._sammeln({"beruf": "holz", "tat": "hieb"}), "beil_hieb"],
			[func(): Ton._sammeln({"beruf": "berg", "tat": "hieb"}), "spitzhacke"],
			[func(): Ton._sammeln({"beruf": "berg", "tat": "erz"}), "erz"],
			[func(): Ton._sammeln({"beruf": "fisch", "tat": "start"}), "angel_aus"],
			[func(): Ton._sammeln({"beruf": "fisch", "tat": "fang"}), "fang"],
			[func(): Ton._sammeln({"beruf": "kraut", "tat": "ernte"}), "kraeuter"],
			[func(): Ton._kampf({"art": "stufe", "ich": true}), "stufenaufstieg"],
			[func(): Ton._kampf({"art": "splitter", "ich": true}), "muenzen"],
			[func(): Ton._kampf({"art": "ansage"}), "spezial_warnung"],
			[func(): Ton._kampf({"art": "bossphase"}), "boss_ansage"],
			[func(): Ton.fenster(true), "fenster_auf"],
			[func(): Ton.fenster(false), "fenster_zu"],
			[func(): Ton.effekt("teleport"), "teleport"]]
		for f in folge:
			await get_tree().create_timer(1.6).timeout   # über jedem Mindestabstand
			(f[0] as Callable).call()
			pruefe(Ton.gespielt.size() > 0 and Ton.gespielt[-1]["name"] == f[1], "Ereignis -> " + String(f[1]))
		# Boden unter dem Helden und Umgebung (Attrappe)
		var fake = load("res://ci/ton_fake.gd").new()
		Ton.haupt = fake
		pruefe(Ton._boden_art(Vector2(2.5, 5.5)) == "stein", "Boden Steinweg -> Schritt Stein")
		pruefe(Ton._boden_art(Vector2(11.5, 5.5)) == "gras", "Boden Waldboden -> Schritt Gras")
		pruefe(Ton._boden_art(Vector2(17.5, 5.5)) == "", "Wasser -> kein Schritt")
		pruefe(Ton._boden_art(Vector2(9.0, 1.0)) == "holz", "Steg -> Schritt Holz")
		Ton._umgebung_ziele(Vector2(11.5, 5.5))
		pruefe(float(Ton._umg_ziel["wald"]) > 0.9 and float(Ton._umg_ziel["wasser"]) < float(Ton._umg_ziel["wald"]), "Umgebung im Wald: Wald voll, Wasser leiser")
		Ton._umgebung_ziele(Vector2(16.5, 5.5))
		pruefe(float(Ton._umg_ziel["wasser"]) > 0.5, "Umgebung am Wasser: Wasser hörbar")
		Ton.haupt = null
		fake.gelaende_obj = null
	for stimme in Ton._stimmen:
		stimme.stop()
	await get_tree().process_frame
	await get_tree().process_frame
	print("TON Ergebnis: Fehler ", fehler)
	get_tree().quit(1 if fehler > 0 else 0)
