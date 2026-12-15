extends Node
## Test Ton (godot --headless --path godot res://ci/ton_test.tscn): Busse, Musikstart/-stopp, Effekte (Abstand, Wechsel), Schalter, Kampfereignis.
## Ohne Tondateien (Paket „ton“ nicht gebaut) werden die Spiel-Teile übersprungen; Exit 1 bei Fehlern.
var fehler := 0

func pruefe(ok: bool, text: String) -> void:
	print(("TON ok     " if ok else "TON FEHLER ") + text)
	if not ok:
		fehler += 1

func _ready() -> void:
	await get_tree().process_frame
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
	print("TON Ergebnis: Fehler ", fehler)
	get_tree().quit(1 if fehler > 0 else 0)
